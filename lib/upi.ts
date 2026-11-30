/** Reads QR payloads: UPI payment intents (upi://pay), web links, or anything else, and explains the risk. */
import type { BlocklistEntry } from "@/data/blocklist";
import { lookup, type LocalHit, type Reason } from "./lookup";

export interface UpiIntent {
  kind: "upi";
  intent: string;
  pa: string;
  pn: string;
  am: string;
  cu: string;
  tn: string;
  mode: string;
  raw: Record<string, string>;
}
export type QrPayload = UpiIntent | { kind: "url"; url: string } | { kind: "other"; text: string };

export function parseQr(text: string): QrPayload {
  const s = text.trim();
  if (/^upi:\/\//i.test(s)) {
    let u: URL;
    try {
      u = new URL(s);
    } catch {
      return { kind: "other", text: s };
    }
    const raw: Record<string, string> = {};
    u.searchParams.forEach((v, k) => (raw[k.toLowerCase()] = v));
    return { kind: "upi", intent: u.hostname.toLowerCase() || "pay", pa: (raw.pa ?? "").trim(), pn: (raw.pn ?? "").trim(), am: (raw.am ?? "").trim(), cu: (raw.cu ?? "").trim().toUpperCase(), tn: (raw.tn ?? "").trim(), mode: (raw.mode ?? "").trim(), raw };
  }
  if (/^https?:\/\//i.test(s)) return { kind: "url", url: s };
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(s)) return { kind: "url", url: `https://${s}` };
  return { kind: "other", text: s };
}

export interface UpiFlag extends Reason {
  id: "blocklist" | "amount" | "name_mismatch" | "note_words" | "collect" | "currency" | "handle" | "no_payee";
}
export interface UpiAssessment {
  level: "high" | "medium" | "low";
  score: number;
  flags: UpiFlag[];
  /** Amount to display, or null when the QR does not fix one. */
  amount: number | null;
}

const NOTE_WORDS = /\b(refund|prize|reward|lottery|lucky|winner|kyc|cashback|claim|verify|verification|government|govt|police|cbi|customs|fine|penalty|gift|offer|receive|collect|return|release|processing fee|insurance|bonus)\b/i;
const NAME_NOISE = new Set(["the", "and", "shri", "smt", "mr", "mrs", "ms", "dr", "pvt", "ltd", "store", "stores", "shop", "traders", "enterprises", "services", "official"]);
const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((t) => t.length >= 3 && !NAME_NOISE.has(t));

export function assessUpi(p: UpiIntent, community: BlocklistEntry[], mine: LocalHit[] = []): UpiAssessment {
  const flags: UpiFlag[] = [];
  const add = (id: UpiFlag["id"], en: string, hi: string, weight: number, source: Reason["source"] = "heuristic") => flags.push({ id, en, hi, weight, source });
  const amount = p.am && Number.isFinite(Number(p.am)) && Number(p.am) > 0 ? Number(p.am) : null;

  if (!p.pa) add("no_payee", "This QR has no payee ID (pa). It is not a normal UPI payment code.", "इस QR में पाने वाले की ID (pa) नहीं है। यह सामान्य UPI भुगतान कोड नहीं है।", 40);
  else {
    const l = lookup(p.pa, { community, mine });
    for (const r of l.reasons) {
      if (r.source === "community" || r.source === "yours") add("blocklist", r.en, r.hi, r.weight, r.source);
      else if (r.weight > 0) add("handle", r.en, r.hi, r.weight);
    }
  }
  if (amount !== null) add("amount", `The amount is already filled in (₹${amount.toLocaleString("en-IN")}). A code you scan to RECEIVE money never has an amount. Genuine shop QR codes can, so confirm you are standing at that shop.`, `रकम पहले से भरी है (₹${amount.toLocaleString("en-IN")})। पैसे पाने वाला कोड कभी रकम के साथ नहीं आता। असली दुकान के QR में रकम हो सकती है, इसलिए पक्का करें कि आप उसी दुकान पर हैं।`, 30);
  if (p.pa && p.pn) {
    const local = p.pa.split("@")[0];
    const isPhone = /^\d{8,}$/.test(local);
    const nameT = tokens(p.pn);
    const handleFlat = local.toLowerCase().replace(/[^a-z0-9]/g, "");
    const shared = nameT.some((t) => handleFlat.includes(t) || (t.length >= 4 && handleFlat.length >= 4 && tokens(local).some((h) => h.startsWith(t.slice(0, 4)))));
    if (!isPhone && nameT.length > 0 && !shared) add("name_mismatch", `The payee name "${p.pn}" does not match the handle "${p.pa}". Scammers show a trusted-looking name over an unrelated account.`, `पाने वाले का नाम "${p.pn}" हैंडल "${p.pa}" से मेल नहीं खाता। ठग भरोसेमंद नाम के पीछे असंबंधित खाता दिखाते हैं।`, 35);
  }
  if (p.tn && NOTE_WORDS.test(p.tn)) add("note_words", `The payment note says "${p.tn}". Words like refund, prize, KYC or claim are how scammers justify taking your money.`, `भुगतान नोट में "${p.tn}" लिखा है। रिफ़ंड, इनाम, KYC या क्लेम जैसे शब्द ठग पैसे लेने का बहाना बनाने में इस्तेमाल करते हैं।`, 40);
  if (p.intent === "collect" || p.intent === "mandate") add("collect", `This is a "${p.intent}" request (auto-debit or money request), not a plain payment.`, `यह "${p.intent}" अनुरोध (ऑटो-डेबिट या पैसे की माँग) है, सादा भुगतान नहीं।`, 45);
  if (p.cu && p.cu !== "INR") add("currency", `The currency is ${p.cu}, not INR.`, `मुद्रा ${p.cu} है, INR नहीं।`, 30);

  const positive = flags.filter((f) => f.weight > 0).map((f) => f.weight).sort((a, b) => b - a);
  let score = positive.length ? positive[0] + positive.slice(1).reduce((s, w) => s + w * 0.4, 0) : 0;
  score = Math.min(100, Math.round(score));
  // Several independent warning signs together are serious even when none is decisive alone.
  const level = score >= 60 ? "high" : score >= 25 ? "medium" : "low";
  return { level, score, flags: flags.filter((f) => f.weight > 0).sort((a, b) => b.weight - a.weight), amount };
}

/** The big plain-language explanation shown above every UPI result. */
export function sendExplanation(p: UpiIntent, amount: number | null): { en: string; hi: string } {
  const to = p.pn ? `${p.pn} (${p.pa || "unknown ID"})` : p.pa || "an unknown ID";
  const amt = amount !== null ? `₹${amount.toLocaleString("en-IN")}` : "money (you will choose the amount)";
  const amtHi = amount !== null ? `₹${amount.toLocaleString("en-IN")}` : "पैसे (रकम आप चुनेंगे)";
  return {
    en: `Scanning this will SEND ${amt} FROM your account to ${to}. You never need to scan or enter your PIN to RECEIVE money.`,
    hi: `इसे स्कैन करने पर आपके खाते से ${amtHi}, ${to} को भेजे जाएँगे। पैसे पाने के लिए आपको कभी स्कैन करने या PIN डालने की ज़रूरत नहीं होती।`,
  };
}

export function complaintNote(p: UpiIntent, a: UpiAssessment): { en: string; hi: string } {
  const flagsEn = a.flags.slice(0, 3).map((f) => f.en).join(" ");
  const flagsHi = a.flags.slice(0, 3).map((f) => f.hi).join(" ");
  return {
    en: `I received a UPI QR code asking me to pay ${a.amount !== null ? `₹${a.amount}` : "money"} to the UPI ID ${p.pa}${p.pn ? ` (name shown: ${p.pn})` : ""}${p.tn ? `, note: "${p.tn}"` : ""}. I did not pay. Kavach-1930 flagged it: ${flagsEn}`,
    hi: `मुझे एक UPI QR कोड मिला जिसमें UPI ID ${p.pa}${p.pn ? ` (दिखाया गया नाम: ${p.pn})` : ""} को ${a.amount !== null ? `₹${a.amount}` : "पैसे"} भेजने को कहा गया${p.tn ? `, नोट: "${p.tn}"` : ""}। मैंने भुगतान नहीं किया। कवच-1930 ने इसे चिह्नित किया: ${flagsHi}`,
  };
}
