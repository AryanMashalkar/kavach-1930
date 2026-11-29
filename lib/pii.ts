import type { Suspects } from "./types";

const AADHAAR = /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b|\b\d{12}\b/g;
const PAN = /\b[A-Z]{5}\d{4}[A-Z]\b/g;
const CARD = /\b\d{4}[\s-]\d{4}[\s-]\d{4}[\s-]\d{4}\b/g;
const ACCOUNT = /\b\d{9,18}\b/g;
const VICTIM_ACCOUNT_CONTEXT = /\b(my|your|our|savings|salary|current)\b[^.\n]{0,25}\b(a\/c|account|acct)\b[^.\n]{0,25}$/i;
const SUSPECT_ACCOUNT_CONTEXT = /\b(safe|verification|rbi|their|beneficiary|transfer to|deposit (in|into)|send to)\b/i;

export interface MaskResult {
  text: string;
  count: number;
}

/** Masks the victim's Aadhaar / PAN / card / account numbers. Suspect phones, UPI IDs and URLs are left alone. */
export function maskPii(input: string): MaskResult {
  let count = 0;
  const bump = (mask: string) => {
    count += 1;
    return mask;
  };
  let out = input.replace(CARD, () => bump("XXXX XXXX XXXX XXXX"));
  out = out.replace(AADHAAR, () => bump("XXXX XXXX XXXX"));
  out = out.replace(PAN, () => bump("XXXXXXXXXX"));
  out = out.replace(ACCOUNT, (match, offset: number, whole: string) => {
    const before = whole.slice(Math.max(0, offset - 60), offset);
    if (SUSPECT_ACCOUNT_CONTEXT.test(before.slice(-30))) return match;
    return VICTIM_ACCOUNT_CONTEXT.test(before) ? bump("XXXXXXXXXX") : match;
  });
  return { text: out, count };
}

// Dialable mobiles, plus the fictional non-dialable "+91 0xxxx xxxxx" numbers used by every sample.
const PHONE = /(?<![\w@])(?:\+91[\s-]?0\d{4}[\s-]?\d{5}|(?:\+91[\s-]?)?[6-9][0-9X]{9})(?!\w)/g;
const UPI = /\b[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}\b/g;
const URL_RE = /\bhttps?:\/\/[^\s)>\]"']+|\b(?:[a-z0-9-]+\.)+(?:in|com|net|org|co|xyz|top|info|link|example)(?:\/[^\s)>\]"']*)?/gi;

const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.replace(/[.,;:]+$/, "")))];

/** Extracts suspect identifiers from the RAW transcript (before masking). */
export function extractSuspects(raw: string): Suspects {
  const upi_ids = uniq(raw.match(UPI) ?? []);
  const withoutUpi = raw.replace(UPI, " ");
  const urls = uniq(withoutUpi.match(URL_RE) ?? []).filter((u) => !/^\d/.test(u));
  const phones = uniq(raw.match(PHONE) ?? []);
  return { phones, upi_ids, urls };
}
