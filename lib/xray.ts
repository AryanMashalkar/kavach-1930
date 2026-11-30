/**
 * Link X-ray: safely inspects a suspicious URL and explains the risk in plain English and Hindi.
 * Pipeline: SSRF-safe fetch -> RDAP domain age + TLS facts + page reading + lookalike heuristics + brand judgement -> verdict.
 */
import { hasLiveKey } from "./config";
import { scanForInjection } from "./injection";
import { BRANDS, hostOf, lookup, registrable, type Reason } from "./lookup";
import { lookupDomainAge, type RdapInfo } from "./rdap";
import { BlockedError, resolveSafeTarget, safeFetch, type FetchedHop, type SafeFetchResult } from "./ssrf";
import { decodeBody, isTextual, readPage, type PageSignal, type PageSummary } from "./xray-page";

export type RiskLevel = "high" | "medium" | "low";
export interface Bi {
  en: string;
  hi: string;
}
export interface XrayReason extends Bi {
  weight: number;
  source: "domain" | "tls" | "page" | "chain" | "brand" | "heuristic" | "ai-guard";
}
export interface XrayHop {
  url: string;
  status: number | null;
  ip: string | null;
  blocked?: string;
}
export interface TlsReport {
  status: "ok" | "invalid" | "none" | "unavailable";
  issuer?: string;
  subject?: string;
  valid_from?: string;
  valid_to?: string;
  age_days?: number;
  days_left?: number;
  protocol?: string;
  problem?: Bi;
}
export interface BrandJudgement {
  source: "gemini" | "offline" | "demo";
  model?: string;
  impersonates: string | null;
  verdict: "phishing" | "suspicious" | "benign";
  confidence: number;
  asks_sensitive: boolean;
  urgency: boolean;
  reasons: Bi[];
}
export interface XrayReport {
  demo: boolean;
  input_url: string;
  final_url: string;
  final_domain: string;
  registrable: string;
  chain: XrayHop[];
  rdap: RdapInfo;
  tls: TlsReport;
  page: { fetched: boolean; title: string; snippet: string; content_type: string | null; bytes: number; truncated: boolean; signals: PageSignal[] } | null;
  lookalike: Reason[];
  brand: BrandJudgement;
  injection: { detected: boolean; signals: { label_en: string; label_hi: string }[] } | null;
  stopped: (Bi & { code: string }) | null;
  risk: { level: RiskLevel; score: number };
  reasons: XrayReason[];
  summary: Bi;
  fetched_at: string;
}

// ---------- brand heuristics (offline fallback and demo) ----------
const EXTRA_BRANDS = [
  { name: "amazon", domains: ["amazon.in", "amazon.com"], aliases: ["amazon"] },
  { name: "flipkart", domains: ["flipkart.com"], aliases: ["flipkart"] },
  { name: "google", domains: ["google.com", "google.co.in"], aliases: ["google pay", "gpay"] },
  { name: "whatsapp", domains: ["whatsapp.com"], aliases: ["whatsapp"] },
  { name: "microsoft", domains: ["microsoft.com"], aliases: ["microsoft"] },
];
const ALIASES: Record<string, string[]> = {
  sbi: ["state bank of india", "sbi", "yono"],
  hdfc: ["hdfc"],
  icici: ["icici"],
  axis: ["axis bank"],
  npci: ["npci", "bhim"],
  indiapost: ["india post", "speed post"],
  incometax: ["income tax"],
  uidai: ["aadhaar", "uidai"],
  rbi: ["reserve bank of india", "rbi"],
  paytm: ["paytm"],
  phonepe: ["phonepe"],
  irctc: ["irctc"],
  epfo: ["epfo", "provident fund"],
};
const KNOWN = [...BRANDS.map((b) => ({ name: b.name, domains: b.domains, aliases: ALIASES[b.name] ?? [b.name] })), ...EXTRA_BRANDS];
const ASKS = /\b(otp|one[- ]time password|cvv|upi pin|atm pin|pin number|password|card number|debit card|aadhaar|pan number|net ?banking|login|log in|sign in|verify your|kyc)\b/i;
const URGENCY = /\b(immediately|urgent|within \d+ (?:hours?|minutes?)|blocked|suspended|expire[sd]?|last chance|today only|final notice|act now|penalty)\b/i;
const FEE = /\b(?:redelivery|clearance|processing|release|customs) fee\b|\bpay (?:rs\.?|₹|inr)\s?\d/i;

const isOfficialHost = (host: string, domains: string[]) => domains.some((d) => host === d || host.endsWith(`.${d}`));
const wordIn = (hay: string, w: string) => new RegExp(`(?:^|[^a-z])${w.replace(/\s+/g, "\\s+")}(?:[^a-z]|$)`, "i").test(hay);

export function offlineBrandJudgement(host: string, title: string, text: string): BrandJudgement {
  const hay = `${title} ${text}`;
  let found: { name: string; inTitle: boolean; count: number; official: boolean } | null = null;
  for (const b of KNOWN) {
    const inTitle = b.aliases.some((a) => wordIn(title, a));
    const count = b.aliases.reduce((n, a) => n + (hay.toLowerCase().split(a).length - 1), 0);
    if (!inTitle && count < 2) continue;
    const official = isOfficialHost(host, b.domains);
    if (!found || (!official && (found.official || count > found.count))) found = { name: b.name, inTitle, count, official };
  }
  const asks = ASKS.test(hay);
  const urgency = URGENCY.test(hay) || FEE.test(hay);
  const reasons: Bi[] = [];
  if (found && !found.official) {
    const B = found.name.toUpperCase();
    reasons.push({ en: `The page presents itself as ${B}, but it is served from ${host}, which is not a ${B} domain.`, hi: `पन्ना खुद को ${B} बताता है, पर यह ${host} से आ रहा है जो ${B} का डोमेन नहीं है।` });
    if (asks) reasons.push({ en: "It asks for login, OTP, PIN, card or KYC details.", hi: "यह लॉगिन, OTP, PIN, कार्ड या KYC की जानकारी माँगता है।" });
    if (urgency) reasons.push({ en: "It uses pressure words such as blocked, urgent or a fee deadline.", hi: "यह ब्लॉक, तुरंत या शुल्क की समय-सीमा जैसे दबाव वाले शब्द इस्तेमाल करता है।" });
    const confidence = Math.min(0.95, 0.55 + (found.inTitle ? 0.1 : 0) + (asks ? 0.15 : 0) + (urgency ? 0.1 : 0));
    return { source: "offline", impersonates: B, verdict: asks || urgency ? "phishing" : "suspicious", confidence, asks_sensitive: asks, urgency, reasons };
  }
  if (found?.official) reasons.push({ en: `The page is on a genuine ${found.name.toUpperCase()} domain.`, hi: `पन्ना ${found.name.toUpperCase()} के असली डोमेन पर है।` });
  else reasons.push({ en: "The page text does not imitate a known bank, government body or courier.", hi: "पन्ने का लिखा हुआ किसी जाने-पहचाने बैंक, सरकारी संस्था या कूरियर की नक़ल नहीं करता।" });
  return { source: "offline", impersonates: null, verdict: asks && urgency ? "suspicious" : "benign", confidence: 0.5, asks_sensitive: asks, urgency, reasons };
}

// ---------- TLS / chain helpers ----------
const TLS_PROBLEMS: Record<string, Bi> = {
  CERT_HAS_EXPIRED: { en: "The security certificate has expired.", hi: "सुरक्षा प्रमाणपत्र की अवधि समाप्त हो चुकी है।" },
  ERR_TLS_CERT_ALTNAME_INVALID: { en: "The security certificate is for a different website name.", hi: "सुरक्षा प्रमाणपत्र किसी दूसरे वेबसाइट नाम का है।" },
  DEPTH_ZERO_SELF_SIGNED_CERT: { en: "The certificate is self-signed, not issued by a trusted authority.", hi: "प्रमाणपत्र ख़ुद का बनाया हुआ है, किसी भरोसेमंद संस्था का जारी नहीं।" },
  SELF_SIGNED_CERT_IN_CHAIN: { en: "The certificate is self-signed, not issued by a trusted authority.", hi: "प्रमाणपत्र ख़ुद का बनाया हुआ है, किसी भरोसेमंद संस्था का जारी नहीं।" },
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: { en: "The certificate was not issued by a trusted authority.", hi: "प्रमाणपत्र किसी भरोसेमंद संस्था ने जारी नहीं किया।" },
};

export function tlsReport(finalUrl: string, hop: FetchedHop | undefined, now = Date.now()): TlsReport {
  if (!finalUrl.startsWith("https:")) return { status: "none" };
  const t = hop?.tls;
  if (!t) return { status: "unavailable" };
  const from = t.validFrom ? Date.parse(t.validFrom) : NaN;
  const to = t.validTo ? Date.parse(t.validTo) : NaN;
  const base: TlsReport = {
    status: t.authorized ? "ok" : "invalid",
    issuer: t.issuer ?? undefined,
    subject: t.subject ?? undefined,
    valid_from: t.validFrom ?? undefined,
    valid_to: t.validTo ?? undefined,
    age_days: Number.isFinite(from) ? Math.max(0, Math.floor((now - from) / 86_400_000)) : undefined,
    days_left: Number.isFinite(to) ? Math.floor((to - now) / 86_400_000) : undefined,
    protocol: t.protocol ?? undefined,
  };
  if (!t.authorized) {
    base.problem = TLS_PROBLEMS[t.authorizationError ?? ""] ?? { en: `The certificate could not be verified (${t.authorizationError ?? "unknown reason"}).`, hi: `प्रमाणपत्र की पुष्टि नहीं हो सकी (${t.authorizationError ?? "अज्ञात कारण"})।` };
  }
  return base;
}

const STOP_TEXT: Record<string, Bi> = {
  bad_scheme: { en: "Only http and https links can be inspected.", hi: "सिर्फ़ http और https लिंक जाँचे जा सकते हैं।" },
  bad_port: { en: "That port is not inspected (only 80, 443, 8080, 8443).", hi: "वह पोर्ट नहीं जाँचा जाता (सिर्फ़ 80, 443, 8080, 8443)।" },
  credentials: { en: "Links with a user name or password inside are not inspected.", hi: "जिन लिंक में यूज़र नाम या पासवर्ड हो, वे नहीं जाँचे जाते।" },
  private_ip: { en: "The link (or a redirect) points to a private or internal network, so Kavach refused to fetch it. Links that aim at internal addresses are themselves suspicious.", hi: "लिंक (या उसका रीडायरेक्ट) निजी या आंतरिक नेटवर्क की ओर जाता है, इसलिए कवच ने उसे खोलने से मना किया। आंतरिक पतों की ओर इशारा करने वाले लिंक खुद संदिग्ध होते हैं।" },
  unresolvable: { en: "The domain does not exist right now (mistyped or already taken down). Do not retry it elsewhere.", hi: "डोमेन अभी मौजूद नहीं है (गलत लिखा गया या हटाया जा चुका)। इसे कहीं और न आज़माएँ।" },
  bad_url: { en: "That is not a valid web address.", hi: "यह वैध वेब पता नहीं है।" },
  too_many_redirects: { en: "The link bounces through more than 5 redirects, a common way to hide the real destination.", hi: "लिंक 5 से ज़्यादा रीडायरेक्ट से गुज़रता है, जो असली मंज़िल छिपाने का आम तरीका है।" },
  timeout: { en: "The site did not answer in time.", hi: "साइट समय पर जवाब नहीं दे सकी।" },
  fetch_failed: { en: "The site could not be reached.", hi: "साइट तक पहुँचा नहीं जा सका।" },
};

// ---------- assembly ----------
export interface AssembleInput {
  inputUrl: string;
  finalUrl: string;
  chain: XrayHop[];
  rdap: RdapInfo;
  tls: TlsReport;
  page: XrayReport["page"];
  brand: BrandJudgement;
  injection: XrayReport["injection"];
  stopped: XrayReport["stopped"];
  demo: boolean;
  now?: number;
}

export function assembleReport(i: AssembleInput): XrayReport {
  const host = hostOf(i.finalUrl);
  const reg = registrable(host);
  const startHost = hostOf(i.inputUrl);
  const reasons: XrayReason[] = [];
  const add = (source: XrayReason["source"], en: string, hi: string, weight: number) => reasons.push({ source, en, hi, weight });

  // Lookalike heuristics (shared with Suspect Lookup) on the final address and the address the user was given.
  const finalLook = lookup(i.finalUrl);
  const startLook = startHost !== host ? lookup(i.inputUrl) : null;
  const look = [...finalLook.reasons, ...(startLook?.reasons.filter((r) => r.weight > 0).map((r) => ({ ...r, en: `Original link: ${r.en}`, hi: `मूल लिंक: ${r.hi}` })) ?? [])];
  const official = finalLook.reasons.some((r) => r.weight < 0);
  for (const r of look) if (r.weight !== 0) add("heuristic", r.en, r.hi, r.weight);

  // Domain age
  if (i.rdap.status === "ok" && i.rdap.age_days !== undefined && !official) {
    const d = i.rdap.age_days;
    const w = d < 7 ? 45 : d < 30 ? 35 : d < 90 ? 20 : d < 365 ? 8 : d >= 1825 ? -10 : 0;
    add("domain", `The domain ${reg} was registered ${d} day${d === 1 ? "" : "s"} ago.${w >= 20 ? " Scam sites are usually weeks old." : ""}`, `डोमेन ${reg} ${d} दिन पहले पंजीकृत हुआ।${w >= 20 ? " ठगी की साइटें आमतौर पर कुछ हफ़्ते पुरानी होती हैं।" : ""}`, w);
  }
  // TLS
  if (i.tls.status === "invalid" && i.tls.problem) add("tls", i.tls.problem.en, i.tls.problem.hi, 25);
  if (i.tls.status === "ok" && i.tls.age_days !== undefined && i.tls.age_days < 7 && !official) add("tls", `The security certificate was issued only ${i.tls.age_days} day${i.tls.age_days === 1 ? "" : "s"} ago.`, `सुरक्षा प्रमाणपत्र सिर्फ़ ${i.tls.age_days} दिन पहले जारी हुआ।`, 8);
  // Redirect chain
  const hosts = new Set(i.chain.map((h) => registrable(hostOf(h.url))));
  if (hosts.size >= 3) add("chain", `The link passes through ${hosts.size} different sites before the final page.`, `अंतिम पन्ने तक पहुँचने से पहले लिंक ${hosts.size} अलग साइटों से गुज़रता है।`, 15);
  else if (hosts.size === 2 && i.chain.length > 1) add("chain", `The link is forwarded from ${registrable(startHost)} to ${reg}.`, `लिंक ${registrable(startHost)} से ${reg} पर भेजा जाता है।`, 5);
  if (i.stopped?.code === "too_many_redirects") add("chain", i.stopped.en, i.stopped.hi, 25);
  if (i.stopped?.code === "private_ip") add("chain", i.stopped.en, i.stopped.hi, 40);
  // Page
  for (const s of i.page?.signals ?? []) if (!official || s.id === "cross_domain_form") add("page", s.en, s.hi, s.weight);
  // Brand
  const b = i.brand;
  if (b.impersonates && b.verdict !== "benign") {
    add("brand", `Brand impersonation (${b.source === "gemini" ? "AI judgement" : "rule-based check"}): looks like ${b.impersonates} but is not on its real domain.`, `ब्रांड की नक़ल (${b.source === "gemini" ? "AI का आकलन" : "नियम-आधारित जाँच"}): ${b.impersonates} जैसा दिखता है पर उसके असली डोमेन पर नहीं है।`, Math.round(25 + 35 * b.confidence) + (b.verdict === "phishing" ? 10 : 0));
    for (const r of b.reasons.slice(0, 2)) add("brand", r.en, r.hi, 0);
  }
  if (i.injection?.detected) add("ai-guard", "The page contains text aimed at fooling AI scam checkers.", "पन्ने में AI ठगी-जाँचकर्ताओं को बहकाने वाला लिखा हुआ है।", 30);

  // Score: strongest signal dominates, the rest add diminishing weight (same shape as Suspect Lookup).
  const positive = reasons.filter((r) => r.weight > 0).map((r) => r.weight).sort((a, b) => b - a);
  let score = positive.length ? positive[0] + positive.slice(1).reduce((s, w) => s + w * 0.5, 0) : 0;
  score += reasons.filter((r) => r.weight < 0).reduce((s, r) => s + r.weight, 0);
  if (b.verdict === "phishing" && b.impersonates && !official) score = Math.max(score, 75);
  score = Math.max(0, Math.min(100, Math.round(score)));
  const level: RiskLevel = score >= 60 ? "high" : score >= 30 ? "medium" : "low";
  reasons.sort((a, b2) => b2.weight - a.weight);
  if (reasons.filter((r) => r.weight > 0).length === 0) add("heuristic", "No scam signs were found. That does not prove the site is safe, so never enter a password, OTP or card on a link you were sent.", "ठगी के संकेत नहीं मिले। इसका मतलब यह नहीं कि साइट सुरक्षित है, इसलिए भेजे गए लिंक पर कभी पासवर्ड, OTP या कार्ड न डालें।", 0);

  const summary: Bi =
    level === "high"
      ? { en: `High risk. Do not open, log in or pay. Report it on 1930 or cybercrime.gov.in.`, hi: "ज़्यादा जोखिम। न खोलें, न लॉगिन करें, न भुगतान करें। 1930 या cybercrime.gov.in पर रिपोर्ट करें।" }
      : level === "medium"
        ? { en: "Be careful. Several warning signs. Do not enter passwords, OTPs or card details; open the real site by typing its address yourself.", hi: "सावधान रहें। कई चेतावनी संकेत हैं। पासवर्ड, OTP या कार्ड की जानकारी न डालें; असली साइट का पता खुद टाइप करके खोलें।" }
        : { en: "No red flags found in this check. A clean result is not a guarantee: if anyone is pressing you to pay, call 1930.", hi: "इस जाँच में कोई लाल झंडा नहीं मिला। साफ़ नतीजा गारंटी नहीं है: कोई पैसे के लिए दबाव डाले तो 1930 पर कॉल करें।" };

  return {
    demo: i.demo,
    input_url: i.inputUrl,
    final_url: i.finalUrl,
    final_domain: host,
    registrable: reg,
    chain: i.chain,
    rdap: i.rdap,
    tls: i.tls,
    page: i.page,
    lookalike: look,
    brand: i.brand,
    injection: i.injection,
    stopped: i.stopped,
    risk: { level, score },
    reasons,
    summary,
    fetched_at: new Date(i.now ?? Date.now()).toISOString(),
  };
}

// ---------- input handling ----------
/** Adds https:// to bare domains. Returns null when the text is not a plausible web address. */
export function normalizeInput(raw: string): string | null {
  const s = raw.trim();
  if (!s || s.length > 2048 || /\s/.test(s)) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https?:\/\//i.test(s)) return s; // keep other schemes so the guard can explain the refusal
  const withScheme = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    new URL(withScheme);
    return withScheme;
  } catch {
    return null;
  }
}

export interface InspectOptions {
  /** Force the offline brand check (demo mode or no key). */
  offlineBrand?: boolean;
}

export async function inspectUrl(input: string, opts: InspectOptions = {}): Promise<XrayReport> {
  const demo = demoReportFor(input);
  if (demo) return demo;

  // Fail fast with a clear message on a blocked first hop (the fetch would also stop there).
  const fetched: SafeFetchResult = await safeFetch(input);
  const chain: XrayHop[] = fetched.chain.map((h) => ({ url: h.url, status: h.status, ip: h.ip, ...(h.blocked ? { blocked: h.blocked.message } : {}) }));
  const stopped = fetched.stoppedBy ? { code: fetched.stoppedBy.code, ...(STOP_TEXT[fetched.stoppedBy.code] ?? { en: fetched.stoppedBy.message, hi: fetched.stoppedBy.message }) } : null;
  // The last reachable URL (a blocked hop is shown in the chain but is not the final page).
  const lastGood = [...fetched.chain].reverse().find((h) => !h.blocked) ?? fetched.chain[0];
  const finalUrl = fetched.stoppedBy?.code === "private_ip" || fetched.stoppedBy?.code === "bad_scheme" || fetched.stoppedBy?.code === "bad_port" ? (lastGood?.url ?? input) : fetched.finalUrl;
  const finalHop = [...fetched.chain].reverse().find((h) => h.url === finalUrl);

  let pageData: PageSummary | null = null;
  let page: XrayReport["page"] = null;
  if (fetched.body.length > 0 && isTextual(fetched.contentType)) {
    pageData = readPage(decodeBody(fetched.body, fetched.contentType), finalUrl);
    page = { fetched: true, title: pageData.title, snippet: pageData.text.slice(0, 600), content_type: fetched.contentType, bytes: fetched.body.length, truncated: fetched.truncated, signals: pageData.signals };
  } else if (fetched.status !== null) {
    page = { fetched: true, title: "", snippet: "", content_type: fetched.contentType, bytes: fetched.body.length, truncated: fetched.truncated, signals: [] };
  }

  const host = hostOf(finalUrl);
  const injectionScan = pageData ? scanForInjection(`${pageData.title}\n${pageData.text}`) : null;
  const injection = injectionScan?.detected ? { detected: true, signals: injectionScan.signals.map((s) => ({ label_en: s.label_en, label_hi: s.label_hi })) } : null;
  const cleanTitle = injectionScan ? scanForInjection(pageData!.title).normalized : "";
  const cleanText = injectionScan ? scanForInjection(pageData!.text).normalized : "";

  const [rdap, brand] = await Promise.all([
    lookupDomainAge(host),
    pageData ? judgeBrand(host, cleanTitle, cleanText, opts.offlineBrand ?? !hasLiveKey()) : Promise.resolve(offlineBrandJudgement(host, "", "")),
  ]);

  return assembleReport({ inputUrl: input, finalUrl, chain, rdap, tls: tlsReport(finalUrl, finalHop), page, brand, injection, stopped, demo: false });
}

async function judgeBrand(host: string, title: string, text: string, offline: boolean): Promise<BrandJudgement> {
  const fallback = offlineBrandJudgement(host, title, text);
  if (offline) return fallback;
  try {
    const { judgeBrandLive } = await import("./providers/gemini-xray");
    const { out, model } = await judgeBrandLive(host, title, text);
    let impersonates = typeof out.impersonates_brand === "string" && out.impersonates_brand.trim() ? out.impersonates_brand.trim().slice(0, 40) : null;
    // A model slip must not call a genuine brand domain a fake.
    const real = KNOWN.find((b) => impersonates && b.aliases.concat(b.name).some((a) => impersonates!.toLowerCase().includes(a)));
    if (real && isOfficialHost(host, real.domains)) impersonates = null;
    const verdict = impersonates ? out.verdict : out.verdict === "phishing" && !out.asks_for_sensitive_info ? "suspicious" : out.verdict;
    const strs = (a: unknown) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === "string").slice(0, 3) : []);
    const en = strs(out.reasons_en);
    const hi = strs(out.reasons_hi);
    return {
      source: "gemini",
      model,
      impersonates,
      verdict: ["phishing", "suspicious", "benign"].includes(verdict) ? verdict : "suspicious",
      confidence: Math.min(1, Math.max(0, Number(out.confidence) || 0)),
      asks_sensitive: !!out.asks_for_sensitive_info,
      urgency: !!out.urgency_pressure,
      reasons: en.map((e, k) => ({ en: e, hi: hi[k] ?? e })),
    };
  } catch (e) {
    console.error("[xray] live brand judgement failed, using offline rules:", (e as Error).message);
    return fallback;
  }
}

// ---------- cached demo reports (fictional) ----------
export interface DemoExample {
  url: string;
  label: Bi;
}
export const DEMO_EXAMPLES: DemoExample[] = [
  { url: "https://short-link.example-scam.test/a1", label: { en: "Fake SBI KYC page behind a short link", hi: "छोटे लिंक के पीछे नक़ली SBI KYC पन्ना" } },
  { url: "http://india-post-redelivery.example-scam.test/track", label: { en: "Fake India Post redelivery fee", hi: "नक़ली इंडिया पोस्ट रीडिलीवरी शुल्क" } },
  { url: "https://notice.example-bank.test/fraud-awareness", label: { en: "Genuine-looking bank awareness page (low risk)", hi: "असली जैसा बैंक जागरूकता पन्ना (कम जोखिम)" } },
];

const DAY = 86_400_000;
const iso = (now: number, daysAgo: number) => new Date(now - daysAgo * DAY).toISOString();

function demoInputs(url: string, now: number): AssembleInput | null {
  const common = { demo: true, injection: null, stopped: null, now };
  if (url === DEMO_EXAMPLES[0].url) {
    const finalUrl = "https://sbi-kyc-update.example-scam.test/login";
    const title = "SBI Net Banking - KYC Update Required";
    const text = "State Bank of India. Your account will be blocked today. Update KYC immediately: enter your user name, password and OTP to continue. Last chance.";
    return {
      ...common,
      inputUrl: url,
      finalUrl,
      chain: [{ url, status: 302, ip: "203.0.113.10" }, { url: "https://track.example-scam.test/r?c=sbi", status: 302, ip: "203.0.113.11" }, { url: finalUrl, status: 200, ip: "203.0.113.12" }],
      rdap: { status: "ok", domain: "example-scam.test", registered: iso(now, 3), expires: iso(now, -362), age_days: 3, registrar: "Fictional Registrar Ltd", source: "demo" },
      tls: { status: "ok", issuer: "Fictional DV CA", subject: "sbi-kyc-update.example-scam.test", valid_from: iso(now, 2), valid_to: iso(now, -88), age_days: 2, days_left: 88, protocol: "TLSv1.3" },
      page: { fetched: true, title, snippet: text, content_type: "text/html", bytes: 14210, truncated: false, signals: [{ id: "password_field", en: "The page has a password box.", hi: "पन्ने पर पासवर्ड का खाना है।", weight: 15 }, { id: "sensitive_input", en: "The page asks you to type an OTP, card number, PIN, Aadhaar or PAN.", hi: "पन्ना OTP, कार्ड नंबर, PIN, आधार या PAN टाइप करने को कहता है।", weight: 20 }, { id: "cross_domain_form", en: "A form on this page sends what you type to a different site (collector-example.test).", hi: "पन्ने का एक फ़ॉर्म आपका लिखा हुआ किसी दूसरी साइट (collector-example.test) को भेजता है।", weight: 25 }] },
      brand: { ...offlineBrandJudgement(hostOf(finalUrl), title, text), source: "demo" },
    };
  }
  if (url === DEMO_EXAMPLES[1].url) {
    const title = "India Post - Redelivery of your parcel";
    const text = "India Post speed post. Your parcel could not be delivered. Pay a redelivery fee of Rs 25 within 2 hours or the parcel will be returned. Enter your card number and OTP.";
    return {
      ...common,
      inputUrl: url,
      finalUrl: url,
      chain: [{ url, status: 200, ip: "203.0.113.20" }],
      rdap: { status: "ok", domain: "example-scam.test", registered: iso(now, 11), age_days: 11, registrar: "Fictional Registrar Ltd", source: "demo" },
      tls: { status: "none" },
      page: { fetched: true, title, snippet: text, content_type: "text/html", bytes: 6120, truncated: false, signals: [{ id: "sensitive_input", en: "The page asks you to type an OTP, card number, PIN, Aadhaar or PAN.", hi: "पन्ना OTP, कार्ड नंबर, PIN, आधार या PAN टाइप करने को कहता है।", weight: 20 }, { id: "meta_refresh", en: "The page quietly forwards you to another page (meta refresh).", hi: "पन्ना चुपचाप आपको दूसरे पन्ने पर भेज देता है (meta refresh)।", weight: 8 }] },
      brand: { ...offlineBrandJudgement(hostOf(url), title, text), source: "demo" },
    };
  }
  if (url === DEMO_EXAMPLES[2].url) {
    const title = "Fraud awareness - Example Bank";
    const text = "Example Bank fraud awareness. We will never ask for your OTP, PIN or password by phone, SMS or email. If in doubt, visit your nearest branch or use the official app. No action is required.";
    return {
      ...common,
      inputUrl: url,
      finalUrl: url,
      chain: [{ url, status: 200, ip: "203.0.113.30" }],
      rdap: { status: "ok", domain: "example-bank.test", registered: iso(now, 3650), expires: iso(now, -400), age_days: 3650, registrar: "Fictional Registrar Ltd", source: "demo" },
      tls: { status: "ok", issuer: "Fictional OV CA", subject: "notice.example-bank.test", valid_from: iso(now, 60), valid_to: iso(now, -305), age_days: 60, days_left: 305, protocol: "TLSv1.3" },
      page: { fetched: true, title, snippet: text, content_type: "text/html", bytes: 9033, truncated: false, signals: [] },
      brand: { source: "demo", impersonates: null, verdict: "benign", confidence: 0.9, asks_sensitive: false, urgency: false, reasons: [{ en: "The page is on its own domain and only warns readers never to share secrets.", hi: "पन्ना अपने ही डोमेन पर है और पाठकों को सिर्फ़ गोपनीय जानकारी न देने की चेतावनी देता है।" }] },
    };
  }
  return null;
}

export function demoReportFor(input: string, now = Date.now()): XrayReport | null {
  const key = DEMO_EXAMPLES.find((e) => e.url.toLowerCase() === input.trim().toLowerCase())?.url;
  const inputs = key ? demoInputs(key, now) : null;
  return inputs ? assembleReport(inputs) : null;
}

export { BlockedError, resolveSafeTarget };
