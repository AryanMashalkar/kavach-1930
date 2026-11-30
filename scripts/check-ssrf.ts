/* Tests for the SSRF guard behind Link X-ray. */
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { BlockedError, isBlockedIp, nodeRequester, parseLooseIPv4, resolveSafeTarget, safeFetch, type RawResponse, type Requester } from "../lib/ssrf";

let n = 0;
const t = async (name: string, fn: () => void | Promise<void>) => {
  try {
    await fn();
    n++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${(e as Error).stack}`);
    process.exit(1);
  }
};
const code = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e instanceof BlockedError ? e.code : `other:${(e as Error).message}`;
  }
  return "allowed";
};
const publicResolver = async () => ["93.184.216.34"];

async function main() {
  await t("private, loopback, link-local and metadata IPv4 are blocked", () => {
    for (const ip of ["127.0.0.1", "127.255.255.254", "10.0.0.5", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.100.100.200", "100.64.0.1", "0.0.0.0", "192.0.0.192", "224.0.0.1", "255.255.255.255", "198.18.0.1"]) assert.equal(isBlockedIp(ip), true, ip);
    for (const ip of ["8.8.8.8", "93.184.216.34", "172.32.0.1", "1.1.1.1", "100.128.0.1"]) assert.equal(isBlockedIp(ip), false, ip);
  });
  await t("IPv6 loopback, unspecified, link-local, unique-local and mapped addresses are blocked", () => {
    for (const ip of ["::1", "::", "0:0:0:0:0:0:0:1", "fe80::1", "fc00::1", "fd00:ec2::254", "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:169.254.169.254", "64:ff9b::7f00:1", "2002:7f00:1::", "ff02::1", "2001:db8::1", "[::1]"]) assert.equal(isBlockedIp(ip), true, ip);
    for (const ip of ["2606:4700:4700::1111", "2a00:1450:4001:81b::200e"]) assert.equal(isBlockedIp(ip), false, ip);
  });
  await t("odd IPv4 encodings parse to the real address", () => {
    assert.deepEqual(parseLooseIPv4("0x7f.0.0.1"), [127, 0, 0, 1]);
    assert.deepEqual(parseLooseIPv4("2130706433"), [127, 0, 0, 1]);
    assert.deepEqual(parseLooseIPv4("017700000001"), [127, 0, 0, 1]);
    assert.deepEqual(parseLooseIPv4("0177.0.0.1"), [127, 0, 0, 1]);
    assert.deepEqual(parseLooseIPv4("127.1"), [127, 0, 0, 1]);
    assert.deepEqual(parseLooseIPv4("0xa9fea9fe"), [169, 254, 169, 254]);
    assert.equal(parseLooseIPv4("example.com"), null);
  });
  await t("encoded loopback URLs are refused before any request", async () => {
    for (const u of ["http://0x7f.0.0.1/", "http://2130706433/", "http://017700000001/", "http://127.1/", "http://0177.0.0.1/", "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://[::ffff:7f00:1]/", "http://0xa9fea9fe/latest/meta-data/", "http://169.254.169.254/latest/meta-data/", "http://100.100.100.200/", "http://[fd00:ec2::254]/", "http://10.1.2.3/", "http://192.168.0.1:8080/"]) {
      assert.equal(await code(resolveSafeTarget(u, publicResolver)), "private_ip", u);
    }
  });
  await t("local and internal host names are refused", async () => {
    for (const u of ["http://localhost/", "http://localhost./", "http://foo.localhost/", "http://metadata.google.internal/", "http://router.local/", "http://intranet/"]) assert.equal(await code(resolveSafeTarget(u, publicResolver)), "private_ip", u);
  });
  await t("only http and https, no credentials, only web ports", async () => {
    for (const u of ["file:///etc/passwd", "ftp://example.com/", "gopher://example.com/", "javascript:alert(1)", "data:text/html,hi"]) assert.equal(await code(resolveSafeTarget(u, publicResolver)), "bad_scheme", u);
    assert.equal(await code(resolveSafeTarget("http://user:pw@example.com/", publicResolver)), "credentials");
    assert.equal(await code(resolveSafeTarget("http://example.com:22/", publicResolver)), "bad_port");
    assert.equal(await code(resolveSafeTarget("http://example.com:6379/", publicResolver)), "bad_port");
    assert.equal(await code(resolveSafeTarget("not a url", publicResolver)), "bad_url");
  });
  await t("a name that resolves to a private address is refused, even if one record is public", async () => {
    assert.equal(await code(resolveSafeTarget("http://rebind.example.com/", async () => ["10.0.0.7"])), "private_ip");
    assert.equal(await code(resolveSafeTarget("http://rebind.example.com/", async () => ["93.184.216.34", "127.0.0.1"])), "private_ip");
    assert.equal(await code(resolveSafeTarget("http://rebind.example.com/", async () => ["::1"])), "private_ip");
    assert.equal(await code(resolveSafeTarget("http://gone.example.com/", async () => { throw new Error("ENOTFOUND"); })), "unresolvable");
  });
  await t("a public name is accepted and pinned to its vetted address", async () => {
    const r = await resolveSafeTarget("https://example.com/path?q=1", publicResolver);
    assert.equal(r.address, "93.184.216.34");
    assert.equal(r.family, 4);
  });

  const page = (status: number, headers: Record<string, string> = {}, body = ""): RawResponse => ({ status, headers, body: Buffer.from(body), truncated: false, tls: null });
  const scripted = (map: Record<string, RawResponse>, seen: string[] = []): Requester => async (target) => {
    seen.push(target.url.href);
    const r = map[target.url.href];
    if (!r) throw new Error("unexpected " + target.url.href);
    return r;
  };

  await t("a redirect to a private IP stops the chain and is never requested", async () => {
    const seen: string[] = [];
    const r = await safeFetch("http://a.example.com/", { resolver: publicResolver, requester: scripted({ "http://a.example.com/": page(302, { location: "http://169.254.169.254/latest/meta-data/" }) }, seen) });
    assert.equal(r.stoppedBy?.code, "private_ip");
    assert.deepEqual(seen, ["http://a.example.com/"]);
    assert.equal(r.chain.at(-1)?.blocked?.code, "private_ip");
  });
  await t("a redirect to a name that resolves privately, to file:, or to an encoded loopback is blocked", async () => {
    const resolver = async (h: string) => (h === "evil.example.com" ? ["192.168.1.9"] : ["93.184.216.34"]);
    for (const [loc, want] of [["http://evil.example.com/", "private_ip"], ["file:///etc/passwd", "bad_scheme"], ["http://0x7f.1/", "private_ip"], ["http://[::1]/", "private_ip"], ["http://example.com:22/", "bad_port"]] as const) {
      const r = await safeFetch("http://a.example.com/", { resolver, requester: scripted({ "http://a.example.com/": page(301, { location: loc }) }) });
      assert.equal(r.stoppedBy?.code, want, loc);
    }
  });
  await t("every hop is re-resolved and relative redirects work", async () => {
    const resolved: string[] = [];
    const r = await safeFetch("http://a.example.com/x", {
      resolver: async (h) => (resolved.push(h), ["93.184.216.34"]),
      requester: scripted({
        "http://a.example.com/x": page(302, { location: "/y" }),
        "http://a.example.com/y": page(301, { location: "https://b.example.net/z" }),
        "https://b.example.net/z": page(200, { "content-type": "text/html" }, "<html>ok</html>"),
      }),
    });
    assert.deepEqual(resolved, ["a.example.com", "a.example.com", "b.example.net"]);
    assert.equal(r.finalUrl, "https://b.example.net/z");
    assert.equal(r.chain.length, 3);
    assert.equal(r.body.toString(), "<html>ok</html>");
    assert.equal(r.stoppedBy, undefined);
  });
  await t("at most 5 redirects are followed", async () => {
    const seen: string[] = [];
    const map: Record<string, RawResponse> = {};
    for (let i = 0; i < 20; i++) map[`http://r${i}.example.com/`] = page(302, { location: `http://r${i + 1}.example.com/` });
    const r = await safeFetch("http://r0.example.com/", { resolver: publicResolver, requester: scripted(map, seen) });
    assert.equal(r.stoppedBy?.code, "too_many_redirects");
    assert.equal(seen.length, 6);
  });

  // Real requester against a local test server (test-only: the guard itself is bypassed by calling nodeRequester directly).
  const server = http.createServer((req, res) => {
    if (req.url === "/big") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end(Buffer.alloc(3 * 1024 * 1024, 97));
    } else if (req.url === "/hang") {
      /* never answers */
    } else {
      res.writeHead(200, { "content-type": "text/plain", "x-saw-cookie": String(req.headers.cookie ?? "none"), "x-encoding": String(req.headers["accept-encoding"]), "x-host": String(req.headers.host) });
      res.end("hello");
    }
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as AddressInfo).port;
  const target = (path: string) => ({ url: new URL(`http://pinned.example.test:${port}${path}`), address: "127.0.0.1", family: 4 as const });
  await t("the real requester connects to the pinned address, sends no cookies and asks for identity encoding", async () => {
    const r = await nodeRequester(target("/"), { accept: "text/html", timeoutMs: 3000, maxBytes: 1_048_576 });
    assert.equal(r.body.toString(), "hello");
    assert.equal(r.headers["x-saw-cookie"], "none");
    assert.equal(r.headers["x-encoding"], "identity");
    assert.equal(r.headers["x-host"], `pinned.example.test:${port}`);
  });
  await t("the body is capped at the limit and flagged truncated", async () => {
    const r = await nodeRequester(target("/big"), { accept: "*/*", timeoutMs: 5000, maxBytes: 1_048_576 });
    assert.equal(r.truncated, true);
    assert.equal(r.body.length, 1_048_576);
  });
  await t("a silent server hits the request timeout", async () => {
    assert.equal(await code(nodeRequester(target("/hang"), { accept: "*/*", timeoutMs: 300, maxBytes: 1000 })), "timeout");
  });
  server.close();
  server.closeAllConnections();
  console.log(`ssrf: ${n} tests passed`);
}
main();
