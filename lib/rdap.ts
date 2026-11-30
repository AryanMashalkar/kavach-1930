/** Domain registration age through RDAP: the IANA bootstrap file first, rdap.org as the fallback. Every failure is reported, never thrown. */
import { safeFetch, type FetchOptions } from "./ssrf";
import { registrable, tldOf } from "./lookup";

export interface RdapInfo {
  status: "ok" | "unavailable";
  domain: string;
  registered?: string;
  expires?: string;
  age_days?: number;
  registrar?: string;
  source?: string;
  reason_en?: string;
  reason_hi?: string;
}

interface Bootstrap {
  services: [string[], string[]][];
}
let bootstrapCache: { at: number; data: Bootstrap } | null = null;
const BOOTSTRAP_TTL = 24 * 3600_000;

async function getJson(url: string, opts: FetchOptions): Promise<unknown | null> {
  const r = await safeFetch(url, { ...opts, accept: "application/rdap+json, application/json;q=0.9", maxBytes: 1_048_576, maxRedirects: 3, perRequestMs: 4_000, totalMs: 6_000 });
  if (r.status !== 200 || r.stoppedBy) return null;
  try {
    return JSON.parse(r.body.toString("utf8"));
  } catch {
    return null;
  }
}

async function serversFor(tld: string, opts: FetchOptions): Promise<string[]> {
  if (!bootstrapCache || Date.now() - bootstrapCache.at > BOOTSTRAP_TTL) {
    const data = (await getJson("https://data.iana.org/rdap/dns.json", opts)) as Bootstrap | null;
    if (data && Array.isArray(data.services)) bootstrapCache = { at: Date.now(), data };
  }
  const hit = bootstrapCache?.data.services.find(([tlds]) => tlds.includes(tld));
  return (hit?.[1] ?? []).filter((u) => u.startsWith("https://"));
}

const fail = (domain: string, en: string, hi: string): RdapInfo => ({ status: "unavailable", domain, reason_en: en, reason_hi: hi });

/** Parses an RDAP domain object into age and registrar. Exported for tests. */
export function parseRdap(domain: string, json: unknown, now = Date.now()): RdapInfo | null {
  const j = json as { events?: { eventAction?: string; eventDate?: string }[]; entities?: { roles?: string[]; vcardArray?: [string, [string, unknown, unknown, unknown][]] }[] } | null;
  if (!j || !Array.isArray(j.events)) return null;
  const when = (action: string) => j.events!.find((e) => e.eventAction === action)?.eventDate;
  const reg = when("registration");
  const exp = when("expiration");
  const regMs = reg ? Date.parse(reg) : NaN;
  if (!Number.isFinite(regMs)) return null;
  const registrarEntity = j.entities?.find((e) => e.roles?.includes("registrar"));
  const fn = registrarEntity?.vcardArray?.[1]?.find((p) => p[0] === "fn")?.[3];
  return {
    status: "ok",
    domain,
    registered: new Date(regMs).toISOString(),
    expires: exp && Number.isFinite(Date.parse(exp)) ? new Date(exp).toISOString() : undefined,
    age_days: Math.max(0, Math.floor((now - regMs) / 86_400_000)),
    registrar: typeof fn === "string" ? fn : undefined,
  };
}

export async function lookupDomainAge(host: string, opts: FetchOptions = {}): Promise<RdapInfo> {
  const domain = registrable(host);
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":")) return fail(domain, "Domain age does not apply to a raw IP address.", "कच्चे IP पते पर डोमेन की उम्र लागू नहीं होती।");
  try {
    const servers = await serversFor(tldOf(domain), opts);
    const urls = [...servers.map((s) => `${s.replace(/\/?$/, "/")}domain/${domain}`), `https://rdap.org/domain/${domain}`];
    for (const url of urls.slice(0, 2)) {
      const info = parseRdap(domain, await getJson(url, opts));
      if (info) return { ...info, source: new URL(url).host };
    }
    return fail(domain, `No registration record was found for ${domain} (the registry may not publish one).`, `${domain} का पंजीकरण रिकॉर्ड नहीं मिला (रजिस्ट्री शायद प्रकाशित नहीं करती)।`);
  } catch {
    return fail(domain, "The registration lookup (RDAP) failed, so the domain age is unknown.", "पंजीकरण जाँच (RDAP) विफल रही, इसलिए डोमेन की उम्र अज्ञात है।");
  }
}
