import { extractIdentifiers, type Identifier } from "./extract";
import type { DecoyMessage, DecoyTurn, Tactic } from "./types";

/** Kamla Devi ji's stalling lines. None contains a digit, a threat, or any real detail. */
const FILLERS = [
  "Haan beta, haan... ek minute ruko, mera chashma kahin rakh diya hai, dhoondh rahi hoon.",
  "Arre beta, thoda dheere bolo na, kaan mein machine lagayi hai, awaaz kat kat ke aa rahi hai.",
  "Achha achha, samajh rahi hoon... par ye sab mere pallay nahi pad raha beta, thoda aaram se samjhao.",
  "Hello? Hello? Haan, ab sunayi diya. Beta tum kaun bol rahe ho, phir se batao zara.",
  "Ruko beta, chai gir gayi hai, saaf kar ke aati hoon. Phone mat kaatna, theek hai?",
];

interface Ask {
  tactic: Tactic;
  needs: Identifier["type"][];
  text: string;
}

/** Questions that make a scammer volunteer identifiers, in the order we want them. */
const ASKS: Ask[] = [
  { tactic: "ask_identity", needs: ["officer_name"], text: "Beta, tumhara poora naam kya hai? Main ek copy mein likh leti hoon, meri beti kehti hai har baat likh ke rakhna. Spelling bhi bata dena." },
  { tactic: "ask_identity", needs: ["officer_id"], text: "Tumhari officer ID ya badge number kya hai beta? Pen mil gaya hai, dheere dheere likhungi, ek ek akshar bolna." },
  { tactic: "ask_callback", needs: ["phone"], text: "Agar line kat gayi to main wapas kaise phone karoon? Apna seedha number likh ke bhej do beta, main diary mein likh leti hoon." },
  { tactic: "ask_app_or_link", needs: ["app", "url"], text: "Ye sab karne ke liye kaun sa app ya link kholna padega beta? Mere phone mein bahut kam cheezein aati hain, naam likh ke bhejo, main dekhti hoon." },
  { tactic: "ask_payment_details", needs: ["upi", "account"], text: "Achha, agar kuch bharna hi hai to kahan bharna hoga beta? UPI ID ya khata number likh ke bhejo, main apne bete se pooch ke dekhti hoon, wo bank mein kaam karta hai." },
  { tactic: "ask_spelling", needs: ["url"], text: "Beta, wo link thoda zor se aur ek ek akshar karke bolo ya likh do, mere haath kaanpte hain, galat dab jaata hai." },
];

const CUES: { re: RegExp; tactic: Tactic; text: string }[] = [
  { re: /\botp\b|ओटीपी|\bcode\b|\bpin\b/i, tactic: "confused_tech", text: "Beta, ye O T P kya hota hai? Mere phone pe to kuch aaya hi nahi, shayad network slow hai. Tum pehle ye bata do ki tum kis office se bol rahe ho." },
  { re: /video\s*call|camera|skype|zoom|वीडियो/i, tactic: "confused_tech", text: "Video call? Beta mere phone ka camera wala button toot gaya hai, naati ne bola tha haath mat lagana. Tum seedha bata do kaun ho aur kahan se bol rahe ho." },
  { re: /\b(pay|transfer|send|deposit|fee|fine|amount|paisa|paise|rupee|rs\.?)\b|भुगतान|जुर्माना|पैसे/i, tactic: "family_delay", text: "Paise ka kaam to mera beta Gopal dekhta hai beta, wo shaam ko aayega. Tum bas ye bata do paisa kahan bhejna hai, wo aate hi dekhega." },
  { re: /arrest|warrant|cbi|police|court|custody|गिरफ़?्?तार|वारंट/i, tactic: "hearing_trouble", text: "Haay Ram, kya bol rahe ho beta, mujhe theek se sunayi nahi diya. Thoda zor se aur dheere dheere phir se bolo, aur apna naam bhi batao." },
];

/** Offline reply: reacts to the scammer's latest message and asks for the first identifier still missing. */
export function offlineDecoyTurn(messages: DecoyMessage[]): DecoyTurn {
  const scammerText = messages.filter((m) => m.from === "scammer").map((m) => m.text);
  const last = scammerText[scammerText.length - 1] ?? "";
  const known = extractIdentifiers(scammerText);
  const have = new Set(known.map((k) => k.type));
  const decoyTurns = messages.filter((m) => m.from === "decoy").length;
  const filler = FILLERS[decoyTurns % FILLERS.length];

  const missing = ASKS.find((a) => !a.needs.some((n) => have.has(n)));
  let body: { tactic: Tactic; text: string };
  if (missing && decoyTurns % 2 === 0) body = missing;
  else {
    const cue = CUES.find((c) => c.re.test(last));
    body = cue ?? missing ?? { tactic: "ask_repeat", text: "Beta, ek baar aur shuru se samjhao, main kuch samajh nahi payi. Dheere dheere bolna." };
  }
  const opener = decoyTurns === 0 ? "" : `${filler} `;
  return { mode: "demo", reply_hi_en: `${opener}${body.text}`.trim(), stall_tactic: body.tactic, identifiers_extracted: known };
}
