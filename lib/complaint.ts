import { DICT } from "./i18n";
import type { RescueContext } from "./rescue-context";
import type { AnalysisResult, ComplaintDraft, Lang, Suspects } from "./types";

export const FIELD_KEYS = ["when", "mode", "suspects", "amount", "narrative"] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];
export type ComplaintFields = Record<FieldKey, string>;
export type ComplaintSet = Record<Lang, ComplaintFields>;

const LABEL_KEY = { when: "f_when", mode: "f_mode", suspects: "f_suspects", amount: "f_amount", narrative: "f_narrative" } as const;
export const fieldLabel = (key: FieldKey, lang: Lang) => DICT[LABEL_KEY[key]][lang];

export const suspectsText = (s: Suspects, lang: Lang) => [...s.phones, ...s.upi_ids, ...s.urls].join(", ") || DICT.f_none[lang];

export function fromAnalysis(r: AnalysisResult): ComplaintSet | null {
  if (!r.complaint) return null;
  const make = (c: ComplaintDraft, lang: Lang): ComplaintFields => ({
    when: c.incident_datetime,
    mode: c.mode_of_contact,
    suspects: suspectsText(r.suspects, lang),
    amount: c.amount_lost,
    narrative: c.narrative,
  });
  return { en: make(r.complaint.en, "en"), hi: make(r.complaint.hi, "hi") };
}

/** "2026-11-30T14:05" becomes "2026-11-30 14:05". */
export const readableTime = (local: string) => local.replace("T", " ");

/** Complaint for Rescue mode, rebuilt from the entered amount and transfer time. */
export function buildRescueComplaint(ctx: RescueContext | null, amount: string, time: string): ComplaintSet {
  const digits = amount.replace(/[^\d]/g, "");
  const when = readableTime(time);
  const suspects = ctx?.suspects ?? { phones: [], upi_ids: [], urls: [] };
  const pattern = ctx?.patterns.length ? ctx.patterns : null;
  const amountEn = digits ? `Rs ${digits} transferred by me at ${when}` : "Amount to be filled by the complainant";
  const amountHi = digits ? `Rs ${digits} मेरे द्वारा ${when} पर ट्रांसफर किए गए` : "राशि शिकायतकर्ता द्वारा भरी जाएगी";
  const base = ctx?.complaint;
  const modeEn = base?.en.mode_of_contact ?? (ctx?.source === "guard" ? "Phone call (scam detected live by Kavach Call Guard)" : "Phone call or message from a suspected scammer");
  const modeHi = base?.hi.mode_of_contact ?? (ctx?.source === "guard" ? "फ़ोन कॉल (कवच कॉल गार्ड ने लाइव ठगी पकड़ी)" : "संदिग्ध ठग का फ़ोन कॉल या मैसेज");
  const storyEn = base?.en.narrative ?? `I received a call from a person who matched a known scam${pattern ? ` (${pattern.map((p) => p.name_en).join(", ")})` : ""}. Believing it was genuine, I followed the caller's instructions.`;
  const storyHi = base?.hi.narrative ?? `मुझे एक व्यक्ति का कॉल आया जो जानी-पहचानी ठगी से मेल खाता था${pattern ? ` (${pattern.map((p) => p.name_hi).join(", ")})` : ""}। उसे असली मानकर मैंने उसके निर्देशों का पालन किया।`;
  const updateEn = digits
    ? ` I have already transferred Rs ${digits} at ${when}. I realised it was a scam and am reporting within the golden hour. Please freeze the receiving account or UPI ID and investigate the identifiers listed.`
    : " I have already transferred money and am reporting within the golden hour. Please freeze the receiving account and investigate.";
  const updateHi = digits
    ? ` मैं Rs ${digits} ${when} पर पहले ही ट्रांसफर कर चुका/चुकी हूँ। मुझे समझ आया कि यह ठगी है और मैं गोल्डन आवर में रिपोर्ट कर रहा/रही हूँ। कृपया पाने वाला खाता या UPI ID फ्रीज़ करें और दिए गए पहचानकर्ताओं की जाँच करें।`
    : " मैं पैसे पहले ही ट्रांसफर कर चुका/चुकी हूँ और गोल्डन आवर में रिपोर्ट कर रहा/रही हूँ। कृपया पाने वाला खाता फ्रीज़ करें और जाँच करें।";
  return {
    en: { when, mode: modeEn, suspects: suspectsText(suspects, "en"), amount: amountEn, narrative: storyEn + updateEn },
    hi: { when, mode: modeHi, suspects: suspectsText(suspects, "hi"), amount: amountHi, narrative: storyHi + updateHi },
  };
}

export function complaintText(fields: ComplaintFields, lang: Lang): string {
  return FIELD_KEYS.map((k) => `${fieldLabel(k, lang)}: ${fields[k]}`).join("\n\n");
}
