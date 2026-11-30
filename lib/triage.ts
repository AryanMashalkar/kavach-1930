import { getPattern } from "./data";
import { classifyOffline } from "./offline-classifier";
import { extractSuspects, maskPii } from "./pii";
import type { Evidence, Suspects, Verdict } from "./types";

export interface TriageResult {
  verdict: Verdict;
  score: number;
  confidence: number;
  pattern_id: string | null;
  pattern_name_en: string | null;
  pattern_name_hi: string | null;
  evidence: Evidence[];
  suspects: Suspects;
  actions: { title_en: string; title_hi: string; detail_en: string; detail_hi: string }[];
  summary_en: string;
  summary_hi: string;
  engine: "offline-rules";
}

const SCAM_ACTIONS: TriageResult["actions"] = [
  { title_en: "Stop engaging and hang up", title_hi: "बात रोकें और कॉल काटें", detail_en: "No genuine agency arrests or collects money over a call or chat.", detail_hi: "कोई असली एजेंसी कॉल या चैट पर गिरफ़्तारी या पैसे की माँग नहीं करती।" },
  { title_en: "Do not transfer money or share OTPs", title_hi: "पैसे न भेजें, OTP न बताएँ", detail_en: "Block the sender and do not click any link.", detail_hi: "भेजने वाले को ब्लॉक करें और कोई लिंक न खोलें।" },
  { title_en: "Call 1930 within the golden hour if money was sent", title_hi: "पैसे गए हों तो गोल्डन आवर में 1930 पर कॉल करें", detail_en: "Early reports let banks freeze the money.", detail_hi: "जल्दी रिपोर्ट से बैंक पैसा फ्रीज़ कर सकते हैं।" },
  { title_en: "Save the evidence and file at cybercrime.gov.in", title_hi: "सबूत सहेजें और cybercrime.gov.in पर शिकायत करें", detail_en: "Keep screenshots, numbers and UPI IDs.", detail_hi: "स्क्रीनशॉट, नंबर और UPI ID रखें।" },
];
const SUSPICIOUS_ACTIONS: TriageResult["actions"] = [
  { title_en: "Verify through the official app or number", title_hi: "आधिकारिक ऐप या नंबर से पुष्टि करें", detail_en: "Do not use the contact details given in the message.", detail_hi: "संदेश में दिए संपर्क का इस्तेमाल न करें।" },
  { title_en: "Do not click links or share OTPs until verified", title_hi: "पुष्टि तक लिंक न खोलें, OTP न बताएँ", detail_en: "Ask a family member to look at it too.", detail_hi: "परिवार के किसी सदस्य को भी दिखाएँ।" },
];
const SAFE_ACTIONS: TriageResult["actions"] = [
  { title_en: "No urgent action needed", title_hi: "तुरंत कुछ करने की ज़रूरत नहीं", detail_en: "Still never share OTPs or PINs with anyone.", detail_hi: "फिर भी OTP या PIN किसी को न बताएँ।" },
];

/**
 * Offline demo-mode triage: the deterministic rules baseline (same one used by /eval), so batch screening
 * works with no AI key. Evidence quotes are verbatim substrings of the input (verified by the classifier).
 */
export function triageText(text: string): TriageResult {
  const r = classifyOffline(text);
  const pattern = r.pattern && r.pattern !== "benign_bank_notice" ? getPattern(r.pattern) : undefined;
  const flag = r.verdict !== "LIKELY SAFE";
  const evidence: Evidence[] = r.quotes.slice(0, 5).map((q) => ({
    quote: q,
    kind: flag ? "flag" : "safe",
    why_en: flag ? `Matches the "${pattern?.name_en ?? "scam"}" playbook.` : "Reassuring wording found.",
    why_hi: flag ? `"${pattern?.name_hi ?? "ठगी"}" प्लेबुक से मेल खाता है।` : "भरोसेमंद शब्द मिले।",
    fact_id: null,
  }));
  const suspects = extractSuspects(text);
  const name_en = pattern?.name_en ?? null;
  const summary_en = r.verdict === "SCAM" ? `Strong match with the ${name_en ?? "scam"} playbook. Treat as a scam.` : r.verdict === "SUSPICIOUS" ? `Partial match with the ${name_en ?? "scam"} playbook. Verify before acting.` : "No scam pattern found.";
  const summary_hi = r.verdict === "SCAM" ? `${pattern?.name_hi ?? "ठगी"} प्लेबुक से मज़बूत मेल। इसे ठगी मानें।` : r.verdict === "SUSPICIOUS" ? `${pattern?.name_hi ?? "ठगी"} प्लेबुक से आंशिक मेल। कदम उठाने से पहले पुष्टि करें।` : "कोई ठगी पैटर्न नहीं मिला।";
  return {
    verdict: r.verdict,
    score: r.score,
    confidence: r.verdict === "SCAM" ? 0.8 : r.verdict === "SUSPICIOUS" ? 0.6 : 0.7,
    pattern_id: pattern?.id ?? null,
    pattern_name_en: name_en,
    pattern_name_hi: pattern?.name_hi ?? null,
    evidence,
    suspects,
    actions: r.verdict === "SCAM" ? SCAM_ACTIONS : r.verdict === "SUSPICIOUS" ? SUSPICIOUS_ACTIONS : SAFE_ACTIONS,
    summary_en: maskPii(summary_en).text,
    summary_hi: maskPii(summary_hi).text,
    engine: "offline-rules",
  };
}
