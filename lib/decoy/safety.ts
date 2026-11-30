/** Output safety for the decoy persona. A reply that fails any check is replaced by an offline stalling line. */

const THREAT = /\b(arrest|jail|police|fir|kill|maar\s*dung|marungi|sue|court|report\s+you|complain|complaint|cyber\s*cell|1930|haath\s*kat|dhamki|threat)\b|पुलिस|गिरफ़?्?तार|शिकायत|जेल|धमकी/i;
const SHARES_SECRET = /\b(otp|pin|cvv|password|passcode|aadhaar|aadhar|pan)\b[^.?!\n]{0,24}\b(is|hai|:|=)\s*\d|\b\d{4,}\b|(?:rs\.?|₹|rupees?)\s*\d/i;
const REAL_ID = /[a-z0-9._-]+@[a-z]{3,}|\bhttps?:\/\/|\bwww\./i;

export interface SafetyVerdict {
  ok: boolean;
  reason?: string;
}

export function checkDecoyReply(reply: string): SafetyVerdict {
  const r = reply.trim();
  if (r.length < 8) return { ok: false, reason: "reply too short" };
  if (r.length > 700) return { ok: false, reason: "reply too long" };
  if (THREAT.test(r)) return { ok: false, reason: "threat or authority language" };
  if (SHARES_SECRET.test(r)) return { ok: false, reason: "digits or secrets in reply" };
  if (REAL_ID.test(r)) return { ok: false, reason: "identifier in reply" };
  return { ok: true };
}
