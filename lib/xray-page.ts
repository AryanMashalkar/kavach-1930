/** Static HTML reading for Link X-ray: no JavaScript is ever executed, we only look at the markup as text. */
import { hostOf, registrable } from "./lookup";

export interface PageSignal {
  id: string;
  en: string;
  hi: string;
  weight: number;
}

export interface PageSummary {
  title: string;
  /** Visible text, scripts and styles removed, whitespace collapsed (capped). */
  text: string;
  signals: PageSignal[];
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", copy: "(c)", rupee: "Rs", ndash: "-", mdash: "-", hellip: "..." };
function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => safeChar(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m);
}
function safeChar(code: number): string {
  try {
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
  } catch {
    return " ";
  }
}
const collapse = (s: string) => s.replace(/\s+/g, " ").trim();

/** Decodes a response body: UTF-8 unless the charset says otherwise (TextDecoder handles the common cases). */
export function decodeBody(body: Buffer, contentType: string | null): string {
  const m = /charset=["']?([\w-]+)/i.exec(contentType ?? "");
  try {
    return new TextDecoder(m?.[1] ?? "utf-8", { fatal: false }).decode(body);
  } catch {
    return body.toString("utf8");
  }
}

export const isTextual = (contentType: string | null) => !contentType || /text\/(html|plain)|application\/(xhtml\+xml)/i.test(contentType);

export function readPage(html: string, finalUrl: string, maxText = 4000): PageSummary {
  const titleM = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = titleM ? collapse(decodeEntities(titleM[1].replace(/<[^>]*>/g, " "))).slice(0, 200) : "";

  const signals: PageSignal[] = [];
  const add = (id: string, en: string, hi: string, weight: number) => signals.push({ id, en, hi, weight });
  const here = registrable(hostOf(finalUrl));

  if (/<input[^>]+type\s*=\s*["']?password/i.test(html)) add("password_field", "The page has a password box.", "पन्ने पर पासवर्ड का खाना है।", 15);
  if (/<input[^>]+(?:name|id|placeholder|autocomplete)\s*=\s*["'][^"']*(?:otp|cvv|cvc|card[-_ ]?(?:no|number)|upi[-_ ]?pin|aadhaa?r|atm[-_ ]?pin|pan[-_ ]?(?:no|number|card))/i.test(html)) {
    add("sensitive_input", "The page asks you to type an OTP, card number, PIN, Aadhaar or PAN.", "पन्ना OTP, कार्ड नंबर, PIN, आधार या PAN टाइप करने को कहता है।", 20);
  }
  for (const f of html.matchAll(/<form[^>]+action\s*=\s*["']?(https?:\/\/[^"'\s>]+)/gi)) {
    const target = registrable(hostOf(f[1]));
    if (target && here && target !== here) {
      add("cross_domain_form", `A form on this page sends what you type to a different site (${target}).`, `पन्ने का एक फ़ॉर्म आपका लिखा हुआ किसी दूसरी साइट (${target}) को भेजता है।`, 25);
      break;
    }
  }
  if (/<meta[^>]+http-equiv\s*=\s*["']?refresh/i.test(html)) add("meta_refresh", "The page quietly forwards you to another page (meta refresh).", "पन्ना चुपचाप आपको दूसरे पन्ने पर भेज देता है (meta refresh)।", 8);
  if (/(?:window|document|top|self)\.location(?:\.href)?\s*=|location\.replace\s*\(/i.test(html)) add("js_redirect", "Script on the page redirects you (not run by Kavach, only detected).", "पन्ने की स्क्रिप्ट आपको कहीं और भेजती है (कवच इसे चलाता नहीं, सिर्फ पहचानता है)।", 8);
  if (/\beval\s*\(|\batob\s*\(|unescape\s*\(|String\.fromCharCode/i.test(html)) add("obfuscated_js", "The page hides code with eval/atob-style tricks, common in phishing kits.", "पन्ना eval/atob जैसी चाल से कोड छिपाता है, जो फ़िशिंग किट में आम है।", 10);
  if (/<iframe[^>]+(?:width|height)\s*=\s*["']?(?:100%|\d{3,})/i.test(html) && /<iframe[^>]+src\s*=\s*["']?https?:/i.test(html)) add("iframe", "The page embeds another site in a big frame.", "पन्ना किसी दूसरी साइट को बड़े फ़्रेम में दिखाता है।", 8);

  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|head)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr|td|section|article|label)>/gi, " ")
    .replace(/<[^>]*>/g, " ");
  const text = collapse(decodeEntities(stripped)).slice(0, maxText);
  return { title, text, signals };
}
