/** Pulls scammer identifiers out of pasted scam messages. Pure and deterministic: runs in the browser and on the server. */

export type IdType = "phone" | "upi" | "url" | "account" | "ifsc" | "app" | "officer_name" | "officer_id" | "case_ref";

export interface Identifier {
  type: IdType;
  value: string;
}

export const ID_TYPES: IdType[] = ["officer_name", "officer_id", "phone", "upi", "account", "ifsc", "url", "app", "case_ref"];
/** Types that Suspect Lookup understands (so they can go on the local blocklist). */
export const BLOCKLISTABLE: IdType[] = ["phone", "upi", "url"];

const REMOTE_APPS = ["anydesk", "teamviewer", "quicksupport", "rustdesk", "ultraviewer", "airdroid", "alpemix", "aweray"];

/** Replaces matched ranges with spaces so later passes do not double-count them. */
function blank(text: string, re: RegExp, onMatch: (m: RegExpExecArray) => void): string {
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = g.exec(text)) !== null) {
    if (m[0].length === 0) {
      g.lastIndex++;
      continue;
    }
    onMatch(m);
    out += text.slice(last, m.index) + " ".repeat(m[0].length);
    last = m.index + m[0].length;
  }
  return out + text.slice(last);
}

const trimTail = (s: string) => s.replace(/[.,;:!?)\]'"”’]+$/g, "");

export function extractIdentifiers(texts: string | string[]): Identifier[] {
  const found: Identifier[] = [];
  const seen = new Set<string>();
  const add = (type: IdType, raw: string) => {
    const value = raw.trim();
    if (!value) return;
    const key = `${type}:${value.toLowerCase().replace(/\s+/g, "")}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push({ type, value });
  };

  let text = Array.isArray(texts) ? texts.join("\n") : texts;

  // URLs with a scheme or www first, so their hosts are not read as bare domains or UPI handles.
  text = blank(text, /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi, (m) => add("url", trimTail(m[0])));

  // UPI handles: name@bank, where the part after @ has no dot (that would be an email).
  text = blank(text, /\b[a-z0-9][a-z0-9._-]{1,}@[a-z][a-z0-9]{2,}(?![a-z0-9]|\.[a-z])/gi, (m) => add("upi", m[0].toLowerCase()));

  // Emails are not identifiers we track; blank them so their domain is not read as a link.
  text = text.replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g, (s) => " ".repeat(s.length));

  // Bare domains (fake-gov.in/pay) and .apk file names.
  text = blank(text, /\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|in|co|xyz|top|link|app|site|online|net|org|info|click|cc|me|ly|shop|vip)(?:\/[^\s<>"'`]*)?(?![a-z0-9])/gi, (m) => add("url", trimTail(m[0])));
  text = blank(text, /\b[\w.-]+\.apk\b/gi, (m) => add("app", m[0]));

  // IFSC.
  text = blank(text, /\b[A-Z]{4}0[A-Z0-9]{6}\b/g, (m) => add("ifsc", m[0]));

  // Bank account numbers: 9 to 18 digits near an account keyword.
  text = blank(text, /(?:a\/c|acc(?:oun)?t|खाता|khata)\s*(?:no\.?|number|num|नंबर)?\s*(?:is|:|-|=)?\s*(\d[\d ]{7,20}\d)/gi, (m) => {
    const digits = m[1].replace(/\s/g, "");
    if (digits.length >= 9 && digits.length <= 18) add("account", digits);
  });

  // Remote-access and other named apps.
  for (const app of REMOTE_APPS) {
    const re = new RegExp(`\\b${app}\\b`, "i");
    const m = re.exec(text);
    if (m) add("app", m[0]);
  }
  text = blank(text, /\b(?:app|application|ऐप)\s+(?:called|named|नाम)\s+["“']?([A-Z][A-Za-z0-9]+(?: [A-Z][A-Za-z0-9]+)?)/g, (m) => add("app", m[1]));

  // Officer ID / badge / employee numbers, and case references.
  text = blank(text, /\b(?:officer|badge|employee|staff|emp|police)\s*(?:id|no\.?|number)\s*(?:is|:|-|#)?\s*([A-Z]{0,5}[-/]?\d{3,10}(?:[-/][A-Z0-9]+)*)/gi, (m) => add("officer_id", m[1]));
  text = blank(text, /\b(?:case|fir|file|reference|ref)\s*(?:id|no\.?|number)?\s*(?:is|:|-|#)?\s*((?:[A-Z]{2,6}[-/])?\d{4,}(?:[-/][A-Z0-9]+)*)/gi, (m) => add("case_ref", m[1]));

  // Officer names after a rank or title.
  text = blank(text, /\b(?:Sub[- ]?Inspector|Inspector|Officer|DCP|ACP|SP|IPS|Agent|Commissioner|Superintendent)\s+([A-Z][a-z]{2,}(?:\s[A-Z][a-z]{2,})?)/g, (m) => add("officer_name", `${m[0].split(/\s+/)[0]} ${m[1]}`.replace(/^Sub-?Inspector\b/i, "Sub-Inspector")));

  // Phone numbers last, so digits belonging to accounts, IDs and URLs are already blanked.
  text = blank(text, /(\+\s?91[\s-]?|\b91[\s-]|\b0091[\s-]?|\b0)?\(?(\d[\d\s-]{8,12}\d)\b/g, (m) => {
    const hasCountry = /91/.test(m[1] ?? "");
    const digits = m[2].replace(/[\s-]/g, "");
    if (digits.length === 10 && (hasCountry || /[6-9]/.test(digits[0]) || m[1] === "0")) {
      add("phone", hasCountry ? `+91 ${digits}` : digits);
    } else if (digits.length === 11 && digits.startsWith("0") && hasCountry) {
      add("phone", `+91 ${digits}`);
    }
  });

  return found.sort((a, b) => ID_TYPES.indexOf(a.type) - ID_TYPES.indexOf(b.type));
}

/** Union of identifier lists with duplicates (case and spacing insensitive) removed. */
export function mergeIdentifiers(...lists: Identifier[][]): Identifier[] {
  const out: Identifier[] = [];
  const seen = new Set<string>();
  for (const l of lists)
    for (const id of l) {
      const key = `${id.type}:${id.value.toLowerCase().replace(/[\s+-]/g, "")}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(id);
      }
    }
  // "Rathore" is redundant next to "Inspector Rathore".
  const names = out.filter((i) => i.type === "officer_name").map((i) => i.value.toLowerCase());
  return out
    .filter((i) => i.type !== "officer_name" || !names.some((n) => n !== i.value.toLowerCase() && n.includes(i.value.toLowerCase())))
    .sort((a, b) => ID_TYPES.indexOf(a.type) - ID_TYPES.indexOf(b.type));
}

/** Keeps only model-reported identifiers whose value really appears in the scammer's messages. */
export function verifyIdentifiers(candidates: Identifier[], scammerText: string): Identifier[] {
  const norm = (s: string) => s.toLowerCase().replace(/[\s+-]/g, "");
  const hay = norm(scammerText);
  return candidates.filter((c) => ID_TYPES.includes(c.type) && typeof c.value === "string" && c.value.length > 2 && hay.includes(norm(c.value)));
}
