import type { Identifier } from "./extract";

export interface DecoyMessage {
  from: "scammer" | "decoy";
  text: string;
}

export const TACTICS = ["confused_tech", "ask_repeat", "ask_identity", "ask_callback", "ask_payment_details", "ask_app_or_link", "hearing_trouble", "family_delay", "ask_spelling"] as const;
export type Tactic = (typeof TACTICS)[number];

export const TACTIC_LABEL: Record<Tactic, { en: string; hi: string }> = {
  confused_tech: { en: "Confused by technology", hi: "तकनीक में उलझन" },
  ask_repeat: { en: "Ask them to repeat", hi: "दोबारा बोलने को कहना" },
  ask_identity: { en: "Ask for name and ID", hi: "नाम और आईडी पूछना" },
  ask_callback: { en: "Ask for a callback number", hi: "कॉलबैक नंबर पूछना" },
  ask_payment_details: { en: "Ask where to pay", hi: "भुगतान का ब्योरा पूछना" },
  ask_app_or_link: { en: "Ask which app or link", hi: "कौन सा ऐप या लिंक पूछना" },
  hearing_trouble: { en: "Hearing trouble", hi: "कम सुनाई देना" },
  family_delay: { en: "Wait for family", hi: "परिवार का इंतज़ार" },
  ask_spelling: { en: "Ask to spell it out", hi: "स्पेलिंग बताने को कहना" },
};

export interface DecoyTurn {
  mode: "live" | "demo";
  /** Hinglish reply in Kamla Devi ji's voice, for the user to copy and send by hand. */
  reply_hi_en: string;
  stall_tactic: Tactic;
  identifiers_extracted: Identifier[];
  model?: string;
  /** Present when the live model was unavailable or its output failed the safety check. */
  note?: string;
}
