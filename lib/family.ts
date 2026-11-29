import type { Suspects, Verdict } from "./types";

const KEY = "kavach-trusted-contact";

/** Accepts 10-digit Indian mobiles typed as 98xxxxxxxx, 0 98xxxxxxxx, 91 98xxxxxxxx or +91 98xxxxxxxx. Returns digits with 91 prefix. */
export function normalizeContact(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
  return /^\d{10}$/.test(ten) ? `91${ten}` : null;
}

export const loadContact = (): string => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
export const saveContact = (digits: string) => {
  try {
    if (digits) localStorage.setItem(KEY, digits);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
};

const VERDICT_HI: Record<Verdict, string> = { SCAM: "यह ठगी है", SUSPICIOUS: "संदिग्ध", "LIKELY SAFE": "शायद सुरक्षित" };

export interface ShieldInfo {
  verdict: Verdict;
  score: number;
  summary_en: string;
  summary_hi: string;
  suspects: Suspects;
}

/** Bilingual warning text carrying the verdict, the summary and the suspect identifiers. */
export function buildShieldMessage(i: ShieldInfo): string {
  const ids = [...i.suspects.phones, ...i.suspects.upi_ids, ...i.suspects.urls].slice(0, 4).join(", ");
  return [
    `Kavach-1930 ALERT: I just checked a call/message and it was flagged ${i.verdict} (risk ${i.score}/100).`,
    i.summary_en,
    ids ? `Do not trust: ${ids}` : "",
    "Do NOT send money or share OTP/PIN. Real police never ask for money on a call. Cyber-fraud helpline: 1930.",
    "",
    `Kavach-1930 चेतावनी: मैंने अभी एक कॉल/मैसेज जाँचा, नतीजा: ${VERDICT_HI[i.verdict]} (${i.verdict}), जोखिम ${i.score}/100।`,
    i.summary_hi,
    "पैसे न भेजें, OTP या PIN न बताएँ। असली पुलिस कॉल पर पैसे नहीं माँगती। साइबर फ्रॉड हेल्पलाइन: 1930।",
  ]
    .filter((l, idx, arr) => l !== "" || (idx > 0 && arr[idx - 1] !== ""))
    .join("\n");
}

export const whatsappLink = (message: string, contact: string) => `https://wa.me/${contact}?text=${encodeURIComponent(message)}`;
export const smsLink = (message: string, contact: string) => `sms:${contact ? `+${contact}` : ""}?body=${encodeURIComponent(message)}`;
