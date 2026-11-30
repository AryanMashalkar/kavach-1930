import { SEED_BLOCKLIST, SPAM_SERIES, type BlocklistEntry } from "@/data/blocklist";

export type IdType = "phone" | "upi" | "url" | "unknown";
export type Risk = "high" | "medium" | "low" | "unknown";

export interface Reason {
  en: string;
  hi: string;
  /** Where the reason comes from: a seeded demo report, the user's own analyses, or a built-in heuristic. */
  source: "community" | "yours" | "heuristic";
  weight: number;
}

export interface LookupResult {
  type: IdType;
  input: string;
  normalized: string;
  risk: Risk;
  score: number;
  reasons: Reason[];
}

export interface LocalHit {
  value: string;
  type: "phone" | "upi" | "url";
  verdict: string;
}

// ---------- brands ----------
interface Brand {
  name: string;
  /** Registrable domains that really belong to the brand. */
  domains: string[];
}
export const BRANDS: Brand[] = [
  { name: "sbi", domains: ["sbi.co.in", "onlinesbi.sbi", "sbi.bank.in", "sbicard.com", "sbiyono.sbi"] },
  { name: "hdfc", domains: ["hdfcbank.com", "hdfc.com", "hdfcbank.bank.in"] },
  { name: "icici", domains: ["icicibank.com", "icici.bank.in", "icicidirect.com"] },
  { name: "axis", domains: ["axisbank.com", "axis.bank.in"] },
  { name: "npci", domains: ["npci.org.in", "bhimupi.org.in"] },
  { name: "indiapost", domains: ["indiapost.gov.in", "ccc.cept.gov.in"] },
  { name: "incometax", domains: ["incometax.gov.in", "incometaxindia.gov.in"] },
  { name: "uidai", domains: ["uidai.gov.in"] },
  { name: "rbi", domains: ["rbi.org.in", "rbi.gov.in"] },
  { name: "paytm", domains: ["paytm.com"] },
  { name: "phonepe", domains: ["phonepe.com"] },
  { name: "irctc", domains: ["irctc.co.in"] },
  { name: "epfo", domains: ["epfindia.gov.in", "epfo.gov.in"] },
];
const ACTION_WORDS = ["kyc", "update", "verify", "verification", "refund", "reward", "claim", "login", "secure", "alert", "blocked", "suspend", "redelivery", "pan", "aadhaar", "support", "helpdesk", "customer-care", "customercare"];
export const RISKY_TLDS = ["xyz", "top", "click", "link", "icu", "vip", "buzz", "cyou", "shop", "live", "work", "site", "online", "support", "monster", "rest", "cfd", "sbs", "lol", "bond", "pw", "tk", "ml", "ga", "cf", "gq", "zip", "mov"];
const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "cutt.ly", "is.gd", "rb.gy", "shorturl.at", "goo.gl", "tiny.cc", "wa.me"];
const TWO_PART_TLDS = ["co.in", "org.in", "gov.in", "net.in", "ac.in", "nic.in", "bank.in", "co.uk", "com.au"];

// ---------- helpers ----------
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Undoes common look-alike character swaps (0 for o, 1 for l, rn for m ...). */
export function deLeet(s: string): string {
  return s.replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/5/g, "s").replace(/\$/g, "s");
}

export function detectType(raw: string): IdType {
  const s = raw.trim();
  if (!s) return "unknown";
  if (/^https?:\/\//i.test(s)) return "url";
  if (/^[^\s@/]{2,}@[a-z][a-z0-9.-]*$/i.test(s) && !s.includes("/") ) return "upi";
  const digits = s.replace(/[\s\-().+]/g, "");
  if (/^\d{6,15}$/.test(digits) && !/[a-z]/i.test(s)) return "phone";
  if (/^[a-z0-9\u00a1-\uffff.-]+\.[a-z\u00a1-\uffff]{2,}(\/.*)?$/i.test(s) || s.includes("/")) return "url";
  return "unknown";
}

export function hostOf(raw: string): string {
  let s = raw.trim().replace(/^[a-z]+:\/\//i, "");
  s = s.split(/[/?#]/)[0].replace(/^[^@]*@/, "").replace(/:\d+$/, "").toLowerCase().replace(/\[\.\]/g, ".").replace(/\.$/, "");
  return s;
}

export function registrable(host: string): string {
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const last2 = parts.slice(-2).join(".");
  return TWO_PART_TLDS.includes(last2) ? parts.slice(-3).join(".") : last2;
}
export const tldOf = (host: string) => host.split(".").pop() ?? "";

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (raw.trim().startsWith("+")) return `+${digits}`;
  return digits;
}
/** National significant digits for Indian numbers (drops +91 / 91 / leading 0), used for blocklist matching. */
const national = (raw: string) => {
  const d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return d.slice(2);
  if (d.length === 11 && d.startsWith("0")) return d.slice(1);
  if (d.length === 15 && d.startsWith("910")) return d.slice(3);
  if (d.length === 13 && d.startsWith("910")) return d.slice(3);
  return d;
};

function same(a: BlocklistEntry | LocalHit, type: IdType, input: string): boolean {
  if (a.type !== type) return false;
  if (type === "phone") return national(a.value) === national(input);
  if (type === "upi") return a.value.toLowerCase() === input.trim().toLowerCase();
  return hostOf(a.value) === hostOf(input);
}

// ---------- heuristics ----------
function urlReasons(input: string): Reason[] {
  const out: Reason[] = [];
  const add = (en: string, hi: string, weight: number) => out.push({ en, hi, source: "heuristic", weight });
  const host = hostOf(input);
  if (!host) return out;
  const reg = registrable(host);
  const official = BRANDS.find((b) => b.domains.some((d) => host === d || host.endsWith(`.${d}`)));
  const brandHits = new Set<string>();

  if (official) {
    add(`This is an official ${official.name.toUpperCase()} domain (${reg}). Still, only trust it if you typed it yourself.`, `यह ${official.name.toUpperCase()} का आधिकारिक डोमेन (${reg}) है। फिर भी इसे तभी मानें जब आपने खुद टाइप किया हो।`, -40);
    return out;
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) add("The link uses a raw IP address instead of a name. Banks and government sites never do this.", "लिंक नाम की जगह सीधा IP पता इस्तेमाल करता है। बैंक और सरकारी साइटें ऐसा कभी नहीं करतीं।", 45);
  if (host.split(".").some((l) => l.startsWith("xn--")) ) add("The domain uses punycode (xn--), a trick to imitate well-known names with look-alike letters.", "डोमेन में punycode (xn--) है, जो मिलते-जुलते अक्षरों से जाने-पहचाने नाम की नक़ल करने की चाल है।", 55);
  if (/[^\x00-\x7f]/.test(host)) add("The domain contains non-English look-alike characters (homoglyphs).", "डोमेन में अंग्रेज़ी से मिलते-जुलते अन्य लिपि के अक्षर (होमोग्लिफ़) हैं।", 55);
  if (SHORTENERS.includes(reg)) add("This is a shortened link, so the real destination is hidden. Do not open it from an unknown sender.", "यह छोटा किया हुआ लिंक है, असली पता छिपा है। अनजान भेजने वाले का लिंक न खोलें।", 30);

  const tld = tldOf(host);
  if (RISKY_TLDS.includes(tld)) add(`The ending ".${tld}" is a cheap, newly popular domain type that scammers use a lot. Banks use .co.in, .com, .bank.in or .gov.in.`, `अंत में ".${tld}" सस्ता और नया चलन वाला डोमेन प्रकार है जिसे ठग खूब इस्तेमाल करते हैं। बैंक .co.in, .com, .bank.in या .gov.in इस्तेमाल करते हैं।`, 25);

  const labels = host.split(".");
  const nameLabels = labels.slice(0, -1);
  const words = nameLabels.flatMap((l) => deLeet(l).split(/[-_]/)).filter(Boolean);
  const joined = deLeet(nameLabels.join("-"));
  for (const b of BRANDS) {
    if (joined.includes(b.name)) brandHits.add(b.name);
    else {
      // typo-squats: a word within edit distance 1-2 of the brand (hdfcbnak, icicl)
      for (const w of words) {
        if (w.length >= 4 && Math.abs(w.length - b.name.length) <= 2 && editDistance(w, b.name) <= (b.name.length >= 6 ? 2 : 1) && w !== b.name) brandHits.add(b.name);
      }
    }
  }
  const hasAction = ACTION_WORDS.find((w) => host.includes(w));
  for (const b of brandHits) {
    const exactish = joined.includes(b);
    const real = BRANDS.find((x) => x.name === b)!.domains[0];
    if (exactish) add(`The name "${b.toUpperCase()}" appears inside ${reg}, but the real site is ${real}. Look-alike domains are how phishing works.`, `${reg} के भीतर "${b.toUpperCase()}" नाम है, पर असली साइट ${real} है। फ़िशिंग ऐसे ही मिलते-जुलते डोमेन से होती है।`, 55);
    else add(`The name is one or two letters away from "${b.toUpperCase()}" (a typo-squat). The real site is ${real}.`, `नाम "${b.toUpperCase()}" से एक-दो अक्षर ही अलग है (वर्तनी की नक़ल)। असली साइट ${real} है।`, 55);
    if (hasAction) add(`Brand name combined with "${hasAction}" is the classic KYC / refund phishing pattern.`, `ब्रांड के नाम के साथ "${hasAction}" होना KYC / रिफ़ंड फ़िशिंग का आम तरीका है।`, 25);
  }
  if (!brandHits.size && hasAction) add(`The address pushes an action word ("${hasAction}"). Real institutions do not send you to a separate "${hasAction}" domain.`, `पते में "${hasAction}" जैसा शब्द है। असली संस्थाएँ आपको अलग "${hasAction}" डोमेन पर नहीं भेजतीं।`, 20);
  if ((host.match(/-/g) ?? []).length >= 3) add("The domain has many hyphens, typical of throw-away scam sites.", "डोमेन में कई हाइफ़न हैं, जो चलताऊ ठगी साइटों की पहचान है।", 15);
  if (labels.length >= 5) add("The address has many sub-parts, a way to hide the real domain at the end.", "पते में कई हिस्से हैं, जो असली डोमेन को अंत में छिपाने का तरीका है।", 15);
  if (/^http:\/\//i.test(input.trim())) add("The link is not encrypted (http, not https).", "लिंक एन्क्रिप्टेड नहीं है (https की जगह http)।", 10);
  if (out.length === 0) add("No look-alike, risky-ending or brand-impersonation signs found in this address. That does not prove it is safe.", "इस पते में नक़ल, जोखिम भरे अंत या ब्रांड की नक़ल के संकेत नहीं मिले। इसका मतलब यह नहीं कि यह सुरक्षित है।", 0);
  return out;
}

const UPI_PSPS = ["ybl", "ibl", "axl", "okaxis", "okhdfcbank", "okicici", "oksbi", "paytm", "apl", "upi", "sbi", "hdfcbank", "icici", "axisbank", "pnb", "boi", "cnrb", "fbl", "idfcbank", "kotak", "yesbank", "indus", "federal", "rbl", "jupiter", "slice", "fam", "airtel", "postbank", "ikwik", "freecharge", "jio", "yapl", "waicici", "wahdfcbank", "waaxis", "wasbi"];
const UPI_SCAM_WORDS = ["helpdesk", "help-desk", "support", "refund", "care", "customercare", "kyc", "reward", "lottery", "winner", "prize", "cashback", "verify", "verification", "safe", "safeaccount", "police", "cbi", "customs", "officer", "tax", "claim", "lucky"];

function upiReasons(input: string): Reason[] {
  const out: Reason[] = [];
  const add = (en: string, hi: string, weight: number) => out.push({ en, hi, source: "heuristic", weight });
  const [handleRaw, pspRaw = ""] = input.trim().toLowerCase().split("@");
  const handle = handleRaw ?? "";
  const psp = pspRaw;
  const flat = deLeet(handle.replace(/[._-]/g, ""));

  const brand = BRANDS.find((b) => flat.includes(b.name)) ?? (/(police|cbi|customs|ed|court|government|govt)/.test(flat) && /(police|cbi|customs|court|govt|government)/.test(flat) ? { name: "an authority" } : undefined);
  if (brand) add(`The handle imitates ${brand.name === "an authority" ? "an authority" : brand.name.toUpperCase()}. Real banks and agencies never collect money through a personal UPI ID.`, `यह हैंडल ${brand.name === "an authority" ? "किसी सरकारी एजेंसी" : brand.name.toUpperCase()} की नक़ल करता है। असली बैंक और एजेंसियाँ निजी UPI ID से पैसे नहीं लेतीं।`, 55);
  const word = UPI_SCAM_WORDS.find((w) => flat.includes(w.replace(/-/g, "")));
  if (word) add(`The handle contains "${word}", the kind of word used to look official or tempting.`, `हैंडल में "${word}" जैसा शब्द है, जो आधिकारिक या लुभावना दिखाने के लिए इस्तेमाल होता है।`, 30);
  const digits = (handle.match(/\d/g) ?? []).length;
  const longRandom = handle.length >= 12 && !/[aeiou]{1}/.test(handle.replace(/[^a-z]/g, "").slice(0, 6)) ;
  const consonantRun = /[bcdfghjklmnpqrstvwxyz]{5,}/.test(handle);
  if ((digits >= 6 && digits / Math.max(1, handle.length) > 0.5 && !/^\d{10}$/.test(handle)) || consonantRun || longRandom) add("The handle looks like random characters, typical of throw-away accounts.", "हैंडल बेतरतीब अक्षरों जैसा दिखता है, जो चलताऊ खातों की पहचान है।", 30);
  if (psp && !UPI_PSPS.includes(psp)) add(`"@${psp}" is not a bank or app handle we recognise. Check the exact spelling before paying.`, `"@${psp}" कोई पहचाना हुआ बैंक या ऐप हैंडल नहीं है। पैसे भेजने से पहले सही वर्तनी जाँचें।`, 35);
  if (/^\d{10}$/.test(handle)) add("The handle is a plain 10-digit mobile number, which is normal for personal UPI. Confirm the name shown before paying.", "हैंडल सादा 10 अंकों का मोबाइल नंबर है, जो निजी UPI में सामान्य है। पैसे भेजने से पहले दिखने वाला नाम जाँचें।", 0);
  if (out.length === 0) add("No impersonation or random-string signs found in this handle. Always confirm the name shown before paying, and never pay to 'receive' money.", "इस हैंडल में नक़ल या बेतरतीब अक्षरों के संकेत नहीं मिले। पैसे भेजने से पहले दिखने वाला नाम जाँचें, और पैसे 'पाने' के लिए कभी भुगतान न करें।", 0);
  return out;
}

const INTL_LOOKALIKE = ["+92", "+880", "+84", "+62", "+60", "+63", "+212", "+234", "+254", "+855", "+95"];
function phoneReasons(input: string): Reason[] {
  const out: Reason[] = [];
  const add = (en: string, hi: string, weight: number) => out.push({ en, hi, source: "heuristic", weight });
  const norm = normalizePhone(input);
  const digits = norm.replace(/\D/g, "");
  const nat = national(input);

  if (norm.startsWith("+") && !norm.startsWith("+91")) {
    const prefix = INTL_LOOKALIKE.find((p) => norm.startsWith(p));
    if (prefix) add(`The number starts with ${prefix}, a foreign country code. Foreign numbers on WhatsApp posing as Indian officers, banks or recruiters are a common scam source.`, `नंबर ${prefix} से शुरू होता है, जो विदेशी कोड है। भारतीय अधिकारी, बैंक या भर्ती वाले बनकर WhatsApp पर आने वाले विदेशी नंबर ठगी का आम स्रोत हैं।`, 55);
    else add(`The number starts with ${norm.slice(0, 3)}, which is not India (+91). Be careful if the caller claims to be Indian police, a bank or a courier.`, `नंबर ${norm.slice(0, 3)} से शुरू होता है, जो भारत (+91) नहीं है। कॉल करने वाला भारतीय पुलिस, बैंक या कूरियर होने का दावा करे तो सावधान रहें।`, 40);
  } else if (nat.length === 10) {
    if (!/^[6-9]/.test(nat)) add("Indian mobile numbers start with 6, 7, 8 or 9. This number does not, so it is not an ordinary mobile.", "भारतीय मोबाइल नंबर 6, 7, 8 या 9 से शुरू होते हैं। यह नंबर ऐसा नहीं है, इसलिए यह सामान्य मोबाइल नहीं है।", 35);
  } else if (digits.length >= 6) {
    add(`This number has ${nat.length} digits. Indian mobile numbers have 10, so it may be spoofed, a landline, or not Indian.`, `इस नंबर में ${nat.length} अंक हैं। भारतीय मोबाइल नंबर में 10 होते हैं, इसलिए यह नक़ली, लैंडलाइन या गैर-भारतीय हो सकता है।`, 25);
  }
  for (const s of SPAM_SERIES) {
    if (nat.startsWith(s.prefix)) add(`${s.note} (series ${s.prefix}…). Demo data.`, `${s.note_hi} (सीरीज़ ${s.prefix}…)। डेमो डेटा।`, s.prefix === "140" ? 35 : 45);
  }
  if (/^(\d)\1{5,}/.test(nat.slice(-8)) || /0123456789|1234567890|9876543210/.test(nat)) add("The digits form an obvious pattern (repeats or a sequence), common in fake or bulk numbers.", "अंकों में साफ़ पैटर्न (दोहराव या क्रम) है, जो नक़ली या बल्क नंबरों में आम है।", 25);
  if (/^1800|^1860/.test(nat)) add("1800 / 1860 are toll-free and helpline-style numbers. Scammers also spoof them, so do not trust a caller only because of the number.", "1800 / 1860 टोल-फ़्री और हेल्पलाइन जैसे नंबर हैं। ठग इन्हें नक़ली भी दिखाते हैं, इसलिए सिर्फ़ नंबर देखकर भरोसा न करें।", 10);
  if (out.length === 0) add("No risky pattern found in this number. A normal-looking number can still be a scammer: judge what they ask for, not who they say they are.", "इस नंबर में जोखिम भरा पैटर्न नहीं मिला। सामान्य दिखता नंबर भी ठग का हो सकता है: देखें कि वे क्या माँग रहे हैं, न कि वे कौन होने का दावा करते हैं।", 0);
  return out;
}

export interface LookupSources {
  community?: BlocklistEntry[];
  mine?: LocalHit[];
}

/** Checks an identifier against the community blocklist, the user's own analyses and built-in heuristics. */
export function lookup(rawInput: string, src: LookupSources = {}): LookupResult {
  const input = rawInput.trim();
  const type = detectType(input);
  const community = src.community ?? SEED_BLOCKLIST;
  const mine = src.mine ?? [];
  const reasons: Reason[] = [];

  if (type === "unknown") {
    return {
      type, input, normalized: input, risk: "unknown", score: 0,
      reasons: [{ en: "This does not look like a phone number, UPI ID (name@bank) or web link. Check the spelling and try again.", hi: "यह फ़ोन नंबर, UPI ID (नाम@बैंक) या वेब लिंक जैसा नहीं दिखता। वर्तनी जाँचकर दोबारा कोशिश करें।", source: "heuristic", weight: 0 }],
    };
  }

  for (const c of community) {
    if (same(c, type, input)) {
      reasons.push({ en: `Reported ${c.reports} times in the community blocklist as: ${c.category} (first seen ${c.first_seen}). Demo data.`, hi: `सामुदायिक ब्लॉकलिस्ट में ${c.reports} बार रिपोर्ट: ${c.category_hi} (पहली बार ${c.first_seen})। डेमो डेटा।`, source: "community", weight: 90 });
    }
  }
  for (const m of mine) {
    if (same(m, type, input)) {
      reasons.push({ en: `This appeared as a suspect identifier in one of your own analyses on this device (verdict: ${m.verdict}).`, hi: `यह इस डिवाइस पर आपकी अपनी एक जाँच में संदिग्ध पहचान के रूप में आया था (फ़ैसला: ${m.verdict})।`, source: "yours", weight: 80 });
    }
  }
  const heur = type === "url" ? urlReasons(input) : type === "upi" ? upiReasons(input) : phoneReasons(input);
  reasons.push(...heur);

  const positive = reasons.filter((r) => r.weight > 0).map((r) => r.weight).sort((a, b) => b - a);
  // Strongest signal dominates; extra signals add a diminishing amount.
  let score = positive.length ? positive[0] + positive.slice(1).reduce((s, w) => s + w * 0.35, 0) : 0;
  score += reasons.filter((r) => r.weight < 0).reduce((s, r) => s + r.weight, 0);
  score = Math.max(0, Math.min(100, Math.round(score)));
  const risk: Risk = score >= 60 ? "high" : score >= 25 ? "medium" : "low";
  const normalized = type === "phone" ? normalizePhone(input) : type === "url" ? hostOf(input) : input.toLowerCase();
  return { type, input, normalized, risk, score, reasons };
}
