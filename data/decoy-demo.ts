import type { Tactic } from "@/lib/decoy/types";

/** A fully fictional "digital arrest" scammer bot and Kamla Devi ji, scripted for the no-key demo. Every identifier is fake and non-dialable. */
export interface DemoTurn {
  scammer: string;
  decoy: string;
  tactic: Tactic;
  /** Simulated minutes this exchange keeps the scammer busy (shown as a simulated clock in the demo). */
  minutes: number;
}

export const DEMO_SCRIPT: DemoTurn[] = [
  {
    scammer: "Namaste. I am calling from the Mumbai Cyber Crime branch. A parcel booked in your name has drugs and your Aadhaar is linked. You are under digital arrest. Do not disconnect.",
    decoy: "Haan ji namaste beta... parcel? Mainne to kal sirf sabzi mangwayi thi. Tum kaun bol rahe ho beta, apna naam bata do na, main copy mein likh leti hoon.",
    tactic: "ask_identity",
    minutes: 3,
  },
  {
    scammer: "Madam, I am Inspector Vikram Rathore. Listen carefully, this is serious. You must cooperate or a warrant will be issued today.",
    decoy: "Achha achha, Inspector Vikram... Rathore ka spelling kya hota hai beta, R se na? Aur tumhari officer ID kya hai? Pen mil gaya hai, dheere dheere likhungi.",
    tactic: "ask_spelling",
    minutes: 4,
  },
  {
    scammer: "My officer ID is CB-48213. Madam, you are wasting time. Join the video call on Skype and keep your camera on.",
    decoy: "Video call? Haay beta, mere phone ka camera wala button toot gaya hai, naati ne haath lagane se mana kiya tha. Aur ye skype kya hota hai? Line kat gayi to main tumhe kaise phone karoon, apna seedha number likh do.",
    tactic: "ask_callback",
    minutes: 5,
  },
  {
    scammer: "Call me on +91 01234 56789 if the call drops. Madam, to verify your account you must install the app QuickSupport and tell me the code.",
    decoy: "Likh liya beta, +91 wala number. Ab ye app kahan se aata hai? Play Store mein likhoon kya, ya koi link bhejoge? Mere bete ne bola tha kuch bhi dabana mat, to pehle uska naam theek se likh ke bhejo.",
    tactic: "ask_app_or_link",
    minutes: 4,
  },
  {
    scammer: "Download from https://cbi-clearance.fake-gov.in/support and open it. Quickly madam, the arrest team is on the way.",
    decoy: "Arre beta, thoda dheere bolo, kaan ki machine mein awaaz kat rahi hai. Link bahut lamba hai, mere haath kaanpte hain. Ek baar phir likh ke bhejo? Aur chai gir gayi hai, ruko ek minute.",
    tactic: "hearing_trouble",
    minutes: 6,
  },
  {
    scammer: "Madam, forget the link. To clear your name you must deposit a refundable security amount of Rs 49,000 today.",
    decoy: "Paise ka kaam to mera beta Gopal dekhta hai beta, wo shaam ko aayega. Tum bas ye bata do ki paisa kahan bhejna hai, UPI ID ya khata number, wo aate hi dekh lega.",
    tactic: "ask_payment_details",
    minutes: 5,
  },
  {
    scammer: "Pay to UPI clearance@fakebank. Or transfer to account number 000123456789 IFSC FAKE0001234. Send the screenshot immediately.",
    decoy: "Achha, clearance... kya? Aise to mujhe samajh nahi aata beta. Ek baar poora naam khata dharak ka bata do, jis ke naam pe account hai, bete ko bolna padega na. Aur ye sab tum kis office se kar rahe ho?",
    tactic: "ask_identity",
    minutes: 6,
  },
  {
    scammer: "The account holder name is Sunrise Facility Services. Madam, no more delays. Are you at your bank now?",
    decoy: "Bank? Beta mere ghutne mein dard hai, bank door hai. Gopal aayega to uski gaadi mein chalungi. Tab tak ek cheez batao, tumhara supervisor ka naam kya hai? Wo bhi likh leti hoon.",
    tactic: "family_delay",
    minutes: 7,
  },
  {
    scammer: "Fine. Take your time, madam. My senior Officer Deshmukh will call you also. Please stay online and do not tell anyone.",
    decoy: "Theek hai beta, main yahin hoon. Par ek baat batao, ye sab kisi ko batana mana kyun hai? Mere bete ko to batana padega na, wo har baat poochhta hai. Phir se samjhao zara.",
    tactic: "ask_repeat",
    minutes: 6,
  },
];
