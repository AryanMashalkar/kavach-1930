/**
 * SSRF-safe URL fetching for Link X-ray.
 * - http/https only, no credentials in the URL, only ports 80, 443, 8080, 8443
 * - hostnames are resolved and EVERY address must be public; the connection is pinned to the checked address
 *   (no second DNS lookup), which defeats DNS rebinding
 * - IP literals in any encoding (decimal, hex, octal, short forms, IPv6, IPv4-mapped IPv6) are normalised first
 * - redirects are followed by hand (max 5) and every hop goes through the same checks
 * - 5 s per request, 12 s overall, 1 MB body cap, no cookies, no decompression, no JavaScript execution
 */
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import type { PeerCertificate } from "node:tls";

export class BlockedError extends Error {
  constructor(public code: "bad_scheme" | "bad_port" | "credentials" | "private_ip" | "unresolvable" | "bad_url" | "too_many_redirects" | "timeout" | "fetch_failed", message: string) {
    super(message);
  }
}

// ---------- IP classification ----------
/** Parses any inet_aton style IPv4 text (decimal, 0x hex, 0 octal, 1 to 4 parts). Returns 4 bytes or null. */
export function parseLooseIPv4(host: string): number[] | null {
  if (!/^[0-9a-fx.]+$/i.test(host) || host.startsWith(".") || host.endsWith(".") || host.includes("..")) return null;
  const parts = host.split(".");
  if (parts.length > 4) return null;
  const nums: number[] = [];
  for (const p of parts) {
    let v: number;
    if (/^0x[0-9a-f]*$/i.test(p)) v = p.length === 2 ? NaN : parseInt(p, 16);
    else if (/^0[0-7]+$/.test(p)) v = parseInt(p, 8);
    else if (/^(0|[1-9][0-9]*)$/.test(p)) v = parseInt(p, 10);
    else return null;
    if (!Number.isFinite(v)) return null;
    nums.push(v);
  }
  const last = nums[nums.length - 1];
  const head = nums.slice(0, -1);
  if (head.some((n) => n > 255)) return null;
  if (last >= 256 ** (4 - head.length)) return null;
  const bytes = [...head];
  for (let i = 4 - head.length - 1; i >= 0; i--) bytes.push(Math.floor(last / 256 ** i) % 256);
  return bytes.length === 4 ? bytes : null;
}

function blockedV4(b: number[]): boolean {
  const [a, c, d] = b;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && c >= 64 && c <= 127) return true; // CGNAT, includes 100.100.100.200 (cloud metadata)
  if (a === 169 && c === 254) return true; // link-local, includes 169.254.169.254
  if (a === 172 && c >= 16 && c <= 31) return true;
  if (a === 192 && c === 0 && d === 0) return true; // 192.0.0.0/24 (192.0.0.192 metadata)
  if (a === 192 && c === 0 && d === 2) return true;
  if (a === 192 && c === 88 && d === 99) return true;
  if (a === 192 && c === 168) return true;
  if (a === 198 && (c === 18 || c === 19)) return true;
  if (a === 198 && c === 51 && d === 100) return true;
  if (a === 203 && c === 0 && d === 113) return true;
  if (a >= 224) return true; // multicast, reserved, broadcast
  return false;
}

/** Expands an IPv6 address into 8 16-bit groups (handles :: and a trailing dotted IPv4). */
export function parseIPv6(addr: string): number[] | null {
  let s = addr.toLowerCase().split("%")[0];
  if (!net.isIPv6(s)) return null;
  const v4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (v4) {
    const b = v4[1].split(".").map(Number);
    s = s.slice(0, -v4[1].length) + ((b[0] << 8) | b[1]).toString(16) + ":" + ((b[2] << 8) | b[3]).toString(16);
  }
  const [head, tail] = s.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined && tail ? tail.split(":") : [];
  const fill = s.includes("::") ? new Array(8 - h.length - t.length).fill("0") : [];
  const groups = [...h, ...fill, ...t].map((g) => parseInt(g || "0", 16));
  return groups.length === 8 && groups.every((g) => g >= 0 && g <= 0xffff) ? groups : null;
}

function blockedV6(g: number[]): boolean {
  const v4of = (hi: number, lo: number) => [hi >> 8, hi & 255, lo >> 8, lo & 255];
  if (g.every((x) => x === 0)) return true; // ::
  if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return true; // ::1
  if (g.slice(0, 5).every((x) => x === 0) && (g[5] === 0xffff || g[5] === 0)) return blockedV4(v4of(g[6], g[7])); // ::ffff:a.b.c.d and ::a.b.c.d
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return blockedV4(v4of(g[6], g[7])); // NAT64
  if (g[0] === 0x2002) return blockedV4(v4of(g[1], g[2])); // 6to4
  if (g[0] === 0x2001 && g[1] === 0) return true; // Teredo
  if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local, includes fd00:ec2::254 (AWS metadata)
  if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((g[0] & 0xffc0) === 0xfec0) return true; // fec0::/10 site-local
  if ((g[0] & 0xff00) === 0xff00) return true; // multicast
  if (g[0] === 0x2001 && g[1] === 0xdb8) return true; // documentation
  if (g[0] === 0x100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true; // discard prefix
  return false;
}

/** True when the address is private, loopback, link-local, metadata, multicast or otherwise not a public host. Unknown formats are blocked. */
export function isBlockedIp(ip: string): boolean {
  const host = ip.replace(/^\[|\]$/g, "");
  const v4 = net.isIPv4(host) ? host.split(".").map(Number) : parseLooseIPv4(host);
  if (v4) return blockedV4(v4);
  const v6 = parseIPv6(host);
  if (v6) return blockedV6(v6);
  return true;
}

const BLOCKED_NAME = /(^|\.)(localhost|local|internal|localdomain|home|lan|intranet|corp|private)$/i;
const ALLOWED_PORTS = new Set([80, 443, 8080, 8443]);

export type Resolver = (host: string) => Promise<string[]>;
export const defaultResolver: Resolver = async (host) => {
  const all = await dns.promises.lookup(host, { all: true, verbatim: true });
  return all.map((a) => a.address);
};

export interface SafeTarget {
  url: URL;
  /** The vetted address the connection must use. */
  address: string;
  family: 4 | 6;
}

/** Validates one URL (scheme, credentials, port, host) and resolves it to a vetted public address. */
export async function resolveSafeTarget(raw: string | URL, resolver: Resolver = defaultResolver): Promise<SafeTarget> {
  let url: URL;
  try {
    url = raw instanceof URL ? raw : new URL(raw);
  } catch {
    throw new BlockedError("bad_url", "That does not look like a valid web address.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new BlockedError("bad_scheme", `Only http and https links can be inspected (got ${url.protocol.replace(":", "")}).`);
  if (url.username || url.password) throw new BlockedError("credentials", "Links with a user name or password in the address are not inspected.");
  const port = url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80;
  if (!ALLOWED_PORTS.has(port)) throw new BlockedError("bad_port", `Port ${port} is not inspected. Only 80, 443, 8080 and 8443 are allowed.`);

  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!host) throw new BlockedError("bad_url", "That address has no host name.");
  const literal = net.isIP(host) ? host : parseLooseIPv4(host) ? host : null;
  if (literal) {
    if (isBlockedIp(literal)) throw new BlockedError("private_ip", "That address points to a private, loopback or internal network, so Kavach will not fetch it.");
    const v4 = net.isIPv4(literal) ? literal : parseLooseIPv4(literal)!.join(".");
    return { url, address: net.isIPv6(literal) ? literal : v4, family: net.isIPv6(literal) ? 6 : 4 };
  }
  if (BLOCKED_NAME.test(host) || !host.includes(".")) throw new BlockedError("private_ip", "That host name is internal or local, so Kavach will not fetch it.");

  let addrs: string[];
  try {
    addrs = await resolver(host);
  } catch {
    throw new BlockedError("unresolvable", "That domain does not resolve to an address (it may be taken down or mistyped).");
  }
  if (addrs.length === 0) throw new BlockedError("unresolvable", "That domain does not resolve to an address.");
  // Every record must be public: one private record is enough to refuse (rebinding and split-horizon tricks).
  if (addrs.some(isBlockedIp)) throw new BlockedError("private_ip", "That domain resolves to a private or internal address, so Kavach will not fetch it.");
  const address = addrs[0];
  return { url, address, family: net.isIPv6(address) ? 6 : 4 };
}

// ---------- fetching ----------
export interface TlsInfo {
  authorized: boolean;
  authorizationError: string | null;
  protocol: string | null;
  validFrom: string | null;
  validTo: string | null;
  issuer: string | null;
  subject: string | null;
  altNames: string | null;
}

export interface FetchedHop {
  url: string;
  status: number | null;
  ip: string | null;
  location: string | null;
  tls: TlsInfo | null;
  /** Set when this hop was refused by the SSRF guard instead of fetched. */
  blocked?: { code: string; message: string };
}

export interface SafeFetchResult {
  chain: FetchedHop[];
  finalUrl: string;
  status: number | null;
  contentType: string | null;
  body: Buffer;
  truncated: boolean;
  /** Present when the chain stopped early (blocked hop, too many redirects, network error). */
  stoppedBy?: { code: string; message: string };
}

export interface FetchOptions {
  maxRedirects?: number;
  perRequestMs?: number;
  totalMs?: number;
  maxBytes?: number;
  accept?: string;
  resolver?: Resolver;
  /** Injected for tests; performs one pinned request. */
  requester?: Requester;
}

export interface RawResponse {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: Buffer;
  truncated: boolean;
  tls: TlsInfo | null;
}
export type Requester = (target: SafeTarget, opts: { accept: string; timeoutMs: number; maxBytes: number }) => Promise<RawResponse>;

const certName = (c: { O?: string | string[]; CN?: string | string[] } | undefined): string | null => {
  if (!c) return null;
  const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return pick(c.O) ?? pick(c.CN) ?? null;
};

function tlsInfoOf(socket: import("node:tls").TLSSocket): TlsInfo | null {
  try {
    const cert: PeerCertificate = socket.getPeerCertificate();
    if (!cert || !cert.valid_from) return { authorized: socket.authorized, authorizationError: socket.authorizationError ? String(socket.authorizationError) : null, protocol: socket.getProtocol(), validFrom: null, validTo: null, issuer: null, subject: null, altNames: null };
    return {
      authorized: socket.authorized,
      authorizationError: socket.authorizationError ? String(socket.authorizationError) : null,
      protocol: socket.getProtocol(),
      validFrom: new Date(cert.valid_from).toISOString(),
      validTo: new Date(cert.valid_to).toISOString(),
      issuer: certName(cert.issuer as never),
      subject: (Array.isArray(cert.subject?.CN) ? cert.subject.CN[0] : cert.subject?.CN) ?? null,
      altNames: cert.subjectaltname ?? null,
    };
  } catch {
    return null;
  }
}

/** One real request, connected to the vetted address only (custom lookup), without cookies and without decompression. */
export const nodeRequester: Requester = (target, { accept, timeoutMs, maxBytes }) =>
  new Promise((resolve, reject) => {
    const { url, address, family } = target;
    const isTls = url.protocol === "https:";
    const lib = isTls ? https : http;
    const req = lib.request(
      {
        protocol: url.protocol,
        hostname: url.hostname.replace(/^\[|\]$/g, ""),
        port: url.port ? Number(url.port) : isTls ? 443 : 80,
        path: `${url.pathname}${url.search}`,
        method: "GET",
        agent: false,
        timeout: timeoutMs,
        headers: { "User-Agent": "Kavach-1930-LinkXray/1.0 (+safety inspection; no cookies)", Accept: accept, "Accept-Encoding": "identity", Connection: "close" },
        // Pin: never let the socket do its own DNS lookup.
        lookup: ((_h: string, o: { all?: boolean }, cb: (err: Error | null, addr: unknown, fam?: number) => void) => (o?.all ? cb(null, [{ address, family }]) : cb(null, address, family))) as never,
        ...(isTls ? { rejectUnauthorized: false, servername: net.isIP(url.hostname) ? undefined : url.hostname } : {}),
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        let truncated = false;
        const tls = isTls ? tlsInfoOf(res.socket as import("node:tls").TLSSocket) : null;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > maxBytes) {
            chunks.push(c.subarray(0, c.length - (size - maxBytes)));
            truncated = true;
            req.destroy();
            resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks), truncated, tls });
            return;
          }
          chunks.push(c);
        });
        res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks), truncated, tls }));
        res.on("error", (e) => (truncated ? undefined : reject(e)));
      },
    );
    req.on("timeout", () => req.destroy(new BlockedError("timeout", "The site did not answer within 5 seconds.")));
    req.on("error", (e) => reject(e));
    req.end();
  });

/** Fetches a URL, following up to maxRedirects hops, re-checking every hop with the SSRF guard. Never throws for a blocked or failed hop: see stoppedBy. */
export async function safeFetch(startUrl: string, o: FetchOptions = {}): Promise<SafeFetchResult> {
  const maxRedirects = o.maxRedirects ?? 5;
  const perRequestMs = o.perRequestMs ?? 5_000;
  const totalMs = o.totalMs ?? 12_000;
  const maxBytes = o.maxBytes ?? 1_048_576;
  const requester = o.requester ?? nodeRequester;
  const started = Date.now();
  const chain: FetchedHop[] = [];
  let current = startUrl;
  const empty = Buffer.alloc(0);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    let target: SafeTarget;
    try {
      target = await resolveSafeTarget(current, o.resolver);
    } catch (e) {
      const b = e instanceof BlockedError ? e : new BlockedError("bad_url", "Invalid address.");
      chain.push({ url: current, status: null, ip: null, location: null, tls: null, blocked: { code: b.code, message: b.message } });
      return { chain, finalUrl: current, status: null, contentType: null, body: empty, truncated: false, stoppedBy: { code: b.code, message: b.message } };
    }
    const remaining = totalMs - (Date.now() - started);
    if (remaining <= 0) return { chain, finalUrl: current, status: null, contentType: null, body: empty, truncated: false, stoppedBy: { code: "timeout", message: "Inspection ran out of time." } };
    let res: RawResponse;
    try {
      res = await requester(target, { accept: o.accept ?? "text/html,application/xhtml+xml,text/plain;q=0.8,*/*;q=0.5", timeoutMs: Math.min(perRequestMs, remaining), maxBytes });
    } catch (e) {
      const code = e instanceof BlockedError ? e.code : "fetch_failed";
      const message = e instanceof BlockedError ? e.message : `The site could not be reached (${(e as NodeJS.ErrnoException).code ?? "network error"}).`;
      chain.push({ url: target.url.href, status: null, ip: target.address, location: null, tls: null });
      return { chain, finalUrl: target.url.href, status: null, contentType: null, body: empty, truncated: false, stoppedBy: { code, message } };
    }
    const location = typeof res.headers.location === "string" ? res.headers.location : null;
    chain.push({ url: target.url.href, status: res.status, ip: target.address, location, tls: res.tls });
    if (res.status >= 300 && res.status < 400 && location) {
      try {
        current = new URL(location, target.url).href;
      } catch {
        return { chain, finalUrl: target.url.href, status: res.status, contentType: null, body: empty, truncated: false, stoppedBy: { code: "bad_url", message: "The site redirected to an invalid address." } };
      }
      continue;
    }
    const ct = typeof res.headers["content-type"] === "string" ? res.headers["content-type"] : null;
    return { chain, finalUrl: target.url.href, status: res.status, contentType: ct, body: res.body, truncated: res.truncated };
  }
  return { chain, finalUrl: current, status: null, contentType: null, body: empty, truncated: false, stoppedBy: { code: "too_many_redirects", message: `More than ${maxRedirects} redirects: this is a common sign of a hiding or tracking chain.` } };
}
