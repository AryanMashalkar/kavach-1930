/**
 * SIMULATED DEMO CALL. A scripted, entirely fictional digital-arrest call: no real person, number or account.
 * The phone number below starts with a 0 after +91 so it cannot be dialled. The Live Guard sends these chunks
 * through the same /api/guard route a live microphone would use; demo mode serves the cached scores and flags.
 */
export interface SimFlag {
  quote: string;
  label_en: string;
  label_hi: string;
  why_en: string;
  why_hi: string;
}

export interface SimChunk {
  text: string;
  score: number;
  pattern_ids: string[];
  flags: SimFlag[];
}

export const SIM_INTERVAL_MS = 2600;

export const SIM_CHUNKS: SimChunk[] = [
  {
    text: "[00:02] Caller: Hello, this is Inspector Rakesh Sharma from the Narcotics Control Bureau, Delhi. Am I speaking with the owner of this Aadhaar-linked number?",
    score: 12,
    pattern_ids: [],
    flags: [],
  },
  {
    text: "[00:12] Caller: A parcel booked in your name from Mumbai was seized at customs. It contains passports, a laptop and 200 grams of MDMA. Your Aadhaar is linked to this case.",
    score: 31,
    pattern_ids: ["courier_drugs"],
    flags: [
      {
        quote: "A parcel booked in your name from Mumbai was seized at customs",
        label_en: "Fake parcel seizure story",
        label_hi: "नकली पार्सल जब्ती की कहानी",
        why_en: "Customs and police do not phone people about seized parcels. This is the standard opening to frighten you.",
        why_hi: "कस्टम या पुलिस पार्सल जब्ती के बारे में फ़ोन नहीं करती। यह डराने की आम शुरुआत है।",
      },
    ],
  },
  {
    text: "[00:26] Victim: Sir, I have not sent any parcel. I am a retired bank clerk.\n[00:33] Caller: From this moment you are under digital arrest. Do not disconnect this call and do not leave your room.",
    score: 52,
    pattern_ids: ["courier_drugs", "digital_arrest"],
    flags: [
      {
        quote: "you are under digital arrest",
        label_en: "\"Digital arrest\" does not exist",
        label_hi: "\"डिजिटल अरेस्ट\" जैसी कोई चीज़ नहीं",
        why_en: "Indian law has no digital arrest. Nobody can arrest you over a call.",
        why_hi: "भारतीय कानून में डिजिटल अरेस्ट नहीं है। कॉल पर कोई गिरफ्तार नहीं कर सकता।",
      },
      {
        quote: "Do not disconnect this call",
        label_en: "Forced to stay on the line",
        label_hi: "कॉल पर बने रहने का दबाव",
        why_en: "Keeping you on the call stops you from asking anyone for help.",
        why_hi: "कॉल पर रखने का मकसद है कि आप किसी से मदद न माँग सकें।",
      },
    ],
  },
  {
    text: "[00:45] Caller: Do not tell anyone, not even your family. If you tell anyone, we will send police to your house right now.",
    score: 68,
    pattern_ids: ["courier_drugs", "digital_arrest"],
    flags: [
      {
        quote: "If you tell anyone, we will send police to your house right now",
        label_en: "Secrecy plus a threat",
        label_hi: "गोपनीयता के साथ धमकी",
        why_en: "Real investigators never forbid you from telling your family.",
        why_hi: "असली जाँचकर्ता कभी परिवार को बताने से नहीं रोकते।",
      },
    ],
  },
  {
    text: "[00:58] Caller: To prove your innocence you must transfer your savings to the RBI safe account for verification. The money will be returned after the investigation.",
    score: 86,
    pattern_ids: ["courier_drugs", "digital_arrest"],
    flags: [
      {
        quote: "transfer your savings to the RBI safe account for verification",
        label_en: "Asks for money in a \"safe account\"",
        label_hi: "\"सेफ अकाउंट\" में पैसे की माँग",
        why_en: "Police, CBI and RBI never ask you to move money to a safe or verification account.",
        why_hi: "पुलिस, CBI और RBI कभी पैसे सेफ या वेरिफिकेशन खाते में भेजने को नहीं कहते।",
      },
    ],
  },
  {
    text: "[01:12] Caller: Note this UPI ID rbi.verify.hold@fakebank and call my senior officer on +91 00000 56789. You have thirty minutes or the arrest warrant will be issued.",
    score: 94,
    pattern_ids: ["courier_drugs", "digital_arrest"],
    flags: [
      {
        quote: "You have thirty minutes or the arrest warrant will be issued",
        label_en: "Artificial deadline",
        label_hi: "बनावटी समय-सीमा",
        why_en: "A countdown is used to stop you from thinking or calling anyone.",
        why_hi: "समय-सीमा का मकसद है कि आप सोच न पाएँ और किसी को फ़ोन न करें।",
      },
    ],
  },
  {
    text: "[01:30] Caller: Transfer it now and keep this call on. Send me the payment screenshot on WhatsApp.",
    score: 98,
    pattern_ids: ["courier_drugs", "digital_arrest"],
    flags: [
      {
        quote: "Send me the payment screenshot on WhatsApp",
        label_en: "Wants proof of payment",
        label_hi: "भुगतान का सबूत माँग रहा है",
        why_en: "Scammers ask for the screenshot to confirm the money moved and to push for more.",
        why_hi: "ठग स्क्रीनशॉट माँगते हैं ताकि पैसा गया या नहीं, यह पक्का हो और वे और माँग सकें।",
      },
    ],
  },
];

export const simTranscript = (count: number) => SIM_CHUNKS.slice(0, count).map((c) => c.text).join("\n");

/** How many scripted chunks the given rolling transcript consists of (0 if it is not the scripted call). */
export function matchSimChunks(transcript: string): number {
  const t = transcript.trim();
  for (let n = 1; n <= SIM_CHUNKS.length; n++) if (simTranscript(n) === t) return n;
  return 0;
}
