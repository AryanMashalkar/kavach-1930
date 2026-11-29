/**
 * CACHED DEMO DATA. Fictional scenarios only: no real people, numbers or accounts.
 * Each sample stores the raw transcript and the raw outputs of every agent. These are served
 * only in Demo mode (no key, or Gemini failed). The server still runs quote verification,
 * verdict derivation, PII masking and suspect extraction over them at request time.
 */
import type { ActionItem, ActionOut, IntakeOut, PatternOut, ScoreOut, VerifyOut } from "@/lib/types";

export interface Sample {
  id: string;
  label_en: string;
  label_hi: string;
  blurb_en: string;
  kind: "call" | "chat";
  intake: IntakeOut;
  pattern: PatternOut;
  verify: VerifyOut;
  score: ScoreOut;
  action: ActionOut;
}

const hangUp: ActionItem = {
  title_en: "Hang up now. Do not call back or keep the video on.",
  title_hi: "अभी कॉल काट दें। वापस कॉल न करें, वीडियो कॉल चालू न रखें।",
  detail_en: "Real agencies do not run investigations over a call. Staying on the line is how the scammer keeps control.",
  detail_hi: "असली एजेंसियाँ कॉल पर जाँच नहीं करतीं। लाइन पर बने रहना ही ठग को आप पर नियंत्रण देता है।",
};
const noTransfer: ActionItem = {
  title_en: "Do not transfer money, share OTP, UPI PIN or install any app.",
  title_hi: "पैसे न भेजें, OTP या UPI PIN न बताएँ, कोई ऐप इंस्टॉल न करें।",
  detail_en: "No genuine officer, bank or company needs these to 'verify' or 'clear' anything.",
  detail_hi: "कोई असली अधिकारी, बैंक या कंपनी कुछ 'वेरिफाई' या 'क्लियर' करने के लिए इनकी माँग नहीं करती।",
};
const call1930: ActionItem = {
  title_en: "Call 1930 (cyber-fraud helpline) and report it on cybercrime.gov.in.",
  title_hi: "1930 (साइबर फ्रॉड हेल्पलाइन) पर कॉल करें और cybercrime.gov.in पर शिकायत दर्ज करें।",
  detail_en: "If any money has moved, call within the first hour (the golden hour) so it can be frozen.",
  detail_hi: "अगर पैसा निकल चुका है तो पहले घंटे (गोल्डन आवर) में कॉल करें ताकि उसे फ्रीज़ कराया जा सके।",
};
const saveEvidence: ActionItem = {
  title_en: "Save the evidence: screenshots, call log, chat export, payment receipts.",
  title_hi: "सबूत सहेजें: स्क्रीनशॉट, कॉल लॉग, चैट एक्सपोर्ट, भुगतान की रसीदें।",
  detail_en: "Do not delete the chat or block the number until the complaint is filed.",
  detail_hi: "शिकायत दर्ज होने तक चैट डिलीट न करें और नंबर ब्लॉक न करें।",
};
const tellFamily: ActionItem = {
  title_en: "Tell a family member or friend what happened.",
  title_hi: "परिवार के किसी सदस्य या मित्र को बताएँ कि क्या हुआ।",
  detail_en: "Scammers rely on isolation and secrecy. Telling someone breaks their hold immediately.",
  detail_hi: "ठग अकेलेपन और गोपनीयता का सहारा लेते हैं। किसी को बताते ही उनकी पकड़ टूट जाती है।",
};
const blockUpi: ActionItem = {
  title_en: "If you shared a PIN or paid, call your bank's fraud line and block the card / UPI in your app.",
  title_hi: "अगर PIN बताया या भुगतान किया है तो बैंक की फ्रॉड लाइन पर कॉल करें और ऐप में कार्ड / UPI ब्लॉक करें।",
  detail_en: "Use the number printed on your card or inside the official bank app, never one the caller gave.",
  detail_hi: "कार्ड पर छपा या आधिकारिक बैंक ऐप का नंबर इस्तेमाल करें, कॉल करने वाले का दिया नंबर कभी नहीं।",
};

export const SAMPLES: Sample[] = [
  {
    id: "digital-arrest",
    label_en: "Digital-arrest call",
    label_hi: "डिजिटल अरेस्ट कॉल",
    blurb_en: "Fake CBI officer on a video call demands a transfer to a 'safe account'.",
    kind: "call",
    intake: {
      language: "English",
      transcript: [
        "[00:02] Caller: This is Inspector Arjun Verma from the CBI narcotics cell. A parcel booked in your name was seized at Mumbai customs with 140 grams of MDMA and three passports.",
        "[00:19] Victim: Sir, I have not sent any parcel. I think there is a mistake.",
        "[00:26] Caller: Your Aadhaar 4000 1111 2222 is linked to this case. From now you are under digital arrest. Do not disconnect the video call and do not leave your room.",
        "[00:41] Victim: Digital arrest? What does that mean, sir?",
        "[00:47] Caller: It means you cannot talk to anyone, not even your family. If you tell anyone, we will send the police to your house immediately.",
        "[01:05] Victim: Please, I am a retired teacher. What should I do?",
        "[01:12] Caller: To prove your innocence, transfer your savings to the RBI safe account for verification. The money will be returned after the investigation.",
        "[01:30] Caller: Note this UPI ID: rbi.safe.hold@fakebank and call my senior officer on +91 00000 12345 for the next steps. Do it in the next thirty minutes or the arrest warrant will be issued.",
        "[01:52] Victim: I have six lakh rupees in my savings account 50100234567890 at the bank.",
        "[02:05] Caller: Transfer all of it now. Keep the video call on, send me the payment screenshot on WhatsApp and fill the clearance form at https://cbi-case-verify.example.in today.",
      ].join("\n"),
    },
    pattern: { pattern_ids: ["digital_arrest", "courier_drugs"] },
    verify: {
      claims: [
        { quote: "you are under digital arrest", fact_id: "no_digital_arrest" },
        { quote: "transfer your savings to the RBI safe account for verification", fact_id: "no_safe_account" },
        { quote: "A parcel booked in your name was seized at Mumbai customs with 140 grams of MDMA", fact_id: "customs_no_courier_calls" },
      ],
    },
    score: {
      score: 97,
      confidence: 0.97,
      summary_en: "This is a classic 'digital arrest' scam. A fake CBI officer isolates the victim, invents a drug-parcel case and demands money in a 'safe account'. No such legal process exists.",
      summary_hi: "यह 'डिजिटल अरेस्ट' घोटाले का क्लासिक मामला है। नकली CBI अधिकारी पीड़ित को अलग-थलग करता है, ड्रग-पार्सल का झूठा केस बनाता है और 'सेफ अकाउंट' में पैसे माँगता है। ऐसी कोई कानूनी प्रक्रिया होती ही नहीं।",
      evidence: [
        { kind: "flag", quote: "you are under digital arrest", fact_id: "no_digital_arrest", why_en: "'Digital arrest' does not exist in Indian law. Nobody can arrest you over a call.", why_hi: "भारतीय कानून में 'डिजिटल अरेस्ट' जैसी कोई चीज़ नहीं है। कॉल पर कोई गिरफ्तार नहीं कर सकता।" },
        { kind: "flag", quote: "Do not disconnect the video call", fact_id: "no_digital_arrest", why_en: "Forcing you to stay on camera is a control tactic so you cannot check with anyone.", why_hi: "कैमरे पर बने रहने का दबाव एक नियंत्रण तरीका है ताकि आप किसी से पूछ न सकें।" },
        { kind: "flag", quote: "If you tell anyone, we will send the police to your house immediately", fact_id: null, why_en: "Secrecy plus a threat. Real investigators never forbid you from telling your family.", why_hi: "गोपनीयता के साथ धमकी। असली जाँचकर्ता कभी आपको परिवार को बताने से नहीं रोकते।" },
        { kind: "flag", quote: "transfer your savings to the RBI safe account for verification", fact_id: "no_safe_account", why_en: "Police, CBI and RBI never ask you to move money to a 'safe' or 'verification' account.", why_hi: "पुलिस, CBI और RBI कभी पैसे 'सेफ' या 'वेरिफिकेशन' खाते में भेजने को नहीं कहते।" },
        { kind: "flag", quote: "Do it in the next thirty minutes or the arrest warrant will be issued", fact_id: null, why_en: "Artificial deadline to stop you from thinking or calling anyone.", why_hi: "सोचने या किसी को फ़ोन करने से रोकने के लिए बनावटी समय-सीमा।" },
        { kind: "flag", quote: "A parcel booked in your name was seized at Mumbai customs with 140 grams of MDMA", fact_id: "customs_no_courier_calls", why_en: "The drug-parcel story is the standard opening to frighten you.", why_hi: "ड्रग-पार्सल की कहानी आपको डराने के लिए ठगों की आम शुरुआत है।" },
      ],
    },
    action: {
      actions: [hangUp, noTransfer, call1930, saveEvidence, tellFamily],
      complaint: {
        en: {
          incident_datetime: "Date of call to be confirmed by the complainant; call lasted about 2 minutes (video call, evening)",
          mode_of_contact: "Video call (impersonating a CBI narcotics officer), with follow-up instructions over WhatsApp",
          amount_lost: "Rs 0 (no transfer made). Caller demanded transfer of about Rs 6,00,000 to a 'RBI safe account'.",
          narrative: "I received a video call from a person claiming to be Inspector Arjun Verma of the CBI narcotics cell. He alleged that a parcel in my name with drugs and passports was seized and that my Aadhaar was linked to the case. He declared that I was under 'digital arrest', told me not to disconnect the call or tell my family, and demanded that I transfer my savings to an 'RBI safe account' for verification within thirty minutes. He shared a UPI ID, a phone number and a web link for a 'clearance form'. I did not transfer any money and request that the identifiers be investigated and blocked.",
        },
        hi: {
          incident_datetime: "कॉल की तारीख शिकायतकर्ता द्वारा भरी जाएगी; वीडियो कॉल लगभग 2 मिनट चली (शाम का समय)",
          mode_of_contact: "वीडियो कॉल (CBI नारकोटिक्स अधिकारी बनकर), आगे के निर्देश व्हाट्सएप पर",
          amount_lost: "Rs 0 (कोई ट्रांसफर नहीं किया)। कॉल करने वाले ने 'RBI सेफ अकाउंट' में लगभग Rs 6,00,000 भेजने को कहा।",
          narrative: "मुझे एक व्यक्ति का वीडियो कॉल आया जिसने खुद को CBI नारकोटिक्स सेल का इंस्पेक्टर अर्जुन वर्मा बताया। उसने कहा कि मेरे नाम का एक पार्सल ड्रग्स और पासपोर्ट के साथ पकड़ा गया है और मेरा आधार इस केस से जुड़ा है। उसने मुझे 'डिजिटल अरेस्ट' घोषित किया, कॉल न काटने और परिवार को न बताने को कहा, और तीस मिनट में 'RBI सेफ अकाउंट' में मेरी बचत ट्रांसफर करने की माँग की। उसने एक UPI ID, फ़ोन नंबर और 'क्लियरेंस फ़ॉर्म' के लिए वेब लिंक दिया। मैंने कोई पैसा नहीं भेजा; कृपया इन पहचानकर्ताओं की जाँच कर इन्हें ब्लॉक करें।",
        },
      },
    },
  },
  {
    id: "courier-drugs",
    label_en: "Courier-drugs call",
    label_hi: "कूरियर ड्रग्स कॉल",
    blurb_en: "Automated 'FedEx' call, then a fake customs officer, claims a drug parcel.",
    kind: "call",
    intake: {
      language: "English",
      transcript: [
        "[00:00] Recorded voice: This is the Global Express courier service. A parcel in your name has been held. Press 1 to speak to the customer support executive.",
        "[00:09] Caller: Hello, I am calling from the Global Express security desk. Your parcel from Taiwan was intercepted. It contains 5 passports, 3 credit cards and 200 grams of illegal drugs.",
        "[00:24] Victim: But I have not ordered anything from abroad.",
        "[00:30] Caller: Someone has used your identity. A case has been registered and I am connecting you to the customs officer. If you cut the call, the case will be transferred to the police and your bank accounts will be frozen.",
        "[00:48] Caller (customs): I am Officer Rohan Desai. To clear your name you must pay a refundable security deposit of Rs 45,000 into the verification account.",
        "[01:03] Victim: How do I pay?",
        "[01:07] Caller (customs): Pay to UPI ID customs.clear.dept@fakebank. Do not tell anyone, this is a confidential matter. Call me back on +91 00000 23456 once done and I will release the file.",
      ].join("\n"),
    },
    pattern: { pattern_ids: ["courier_drugs", "digital_arrest"] },
    verify: {
      claims: [
        { quote: "pay a refundable security deposit of Rs 45,000 into the verification account", fact_id: "no_safe_account" },
        { quote: "It contains 5 passports, 3 credit cards and 200 grams of illegal drugs", fact_id: "customs_no_courier_calls" },
      ],
    },
    score: {
      score: 94,
      confidence: 0.95,
      summary_en: "A courier-parcel scam. An automated 'courier' call hands you to a fake customs officer who threatens a police case and demands a 'refundable deposit'. Genuine customs never settle cases over the phone.",
      summary_hi: "यह कूरियर-पार्सल घोटाला है। एक स्वचालित 'कूरियर' कॉल आपको नकली कस्टम अधिकारी से जोड़ती है जो पुलिस केस की धमकी देकर 'रिफंडेबल डिपॉज़िट' माँगता है। असली कस्टम फोन पर मामले नहीं निपटाता।",
      evidence: [
        { kind: "flag", quote: "Press 1 to speak to the customer support executive", fact_id: null, why_en: "Automated 'press 1' hook is the usual first step of a parcel scam.", why_hi: "स्वचालित 'प्रेस 1' संदेश पार्सल घोटाले का आम पहला कदम है।" },
        { kind: "flag", quote: "It contains 5 passports, 3 credit cards and 200 grams of illegal drugs", fact_id: "customs_no_courier_calls", why_en: "An invented illegal-parcel story to scare you into obeying.", why_hi: "आपको डराकर आज्ञा मनवाने के लिए गढ़ी गई अवैध पार्सल की कहानी।" },
        { kind: "flag", quote: "If you cut the call, the case will be transferred to the police and your bank accounts will be frozen", fact_id: null, why_en: "Threat meant to keep you on the line.", why_hi: "आपको लाइन पर बनाए रखने के लिए दी गई धमकी।" },
        { kind: "flag", quote: "pay a refundable security deposit of Rs 45,000 into the verification account", fact_id: "no_safe_account", why_en: "No agency asks for a 'deposit' to clear your name.", why_hi: "कोई एजेंसी आपका नाम 'क्लियर' करने के लिए 'डिपॉज़िट' नहीं माँगती।" },
        { kind: "flag", quote: "Do not tell anyone, this is a confidential matter", fact_id: null, why_en: "Secrecy is a hallmark of scams.", why_hi: "गोपनीयता की माँग ठगी की पहचान है।" },
      ],
    },
    action: {
      actions: [hangUp, noTransfer, call1930, saveEvidence, tellFamily],
      complaint: {
        en: {
          incident_datetime: "Date of call to be confirmed by the complainant; call lasted about 1 minute 10 seconds",
          mode_of_contact: "Phone call: automated courier message followed by a person posing as a customs officer",
          amount_lost: "Rs 0 (no payment made). Demand: Rs 45,000 'refundable security deposit'.",
          narrative: "I received an automated call from a so-called courier firm saying a parcel in my name containing passports, cards and drugs was intercepted. I was connected to a person who first threatened a police case and bank freeze, then to another posing as customs Officer Rohan Desai who demanded a Rs 45,000 deposit to a UPI ID and told me to keep it confidential. I did not pay and request that the identifiers be investigated and blocked.",
        },
        hi: {
          incident_datetime: "कॉल की तारीख शिकायतकर्ता द्वारा भरी जाएगी; कॉल लगभग 1 मिनट 10 सेकंड चली",
          mode_of_contact: "फ़ोन कॉल: स्वचालित कूरियर संदेश के बाद कस्टम अधिकारी बना व्यक्ति",
          amount_lost: "Rs 0 (कोई भुगतान नहीं किया)। माँग: Rs 45,000 'रिफंडेबल सिक्योरिटी डिपॉज़िट'।",
          narrative: "मुझे एक कथित कूरियर कंपनी की स्वचालित कॉल आई कि मेरे नाम का पार्सल पकड़ा गया है जिसमें पासपोर्ट, कार्ड और ड्रग्स हैं। मुझे एक व्यक्ति से जोड़ा गया जिसने पुलिस केस और बैंक फ्रीज़ की धमकी दी, फिर कस्टम अधिकारी रोहन देसाई बनकर दूसरे व्यक्ति ने UPI ID पर Rs 45,000 जमा करने को कहा और इसे गोपनीय रखने को कहा। मैंने भुगतान नहीं किया; कृपया पहचानकर्ताओं की जाँच कर इन्हें ब्लॉक करें।",
        },
      },
    },
  },
  {
    id: "upi-qr",
    label_en: "UPI 'receive money' QR chat",
    label_hi: "UPI 'पैसे पाएँ' QR चैट",
    blurb_en: "A buyer on a resale app asks you to scan a QR and enter your PIN to 'receive' payment.",
    kind: "chat",
    intake: {
      language: "Hinglish",
      transcript: [
        "[10:41] Buyer: Hello bhai, I want to buy your sofa for Rs 12,000. Sending advance now.",
        "[10:42] You: Okay, thanks. Please send it on my UPI.",
        "[10:44] Buyer: Payment is not going through. Scan this QR to receive money. Link: https://pay-receive-now.example.in/qr/88231",
        "[10:46] You: I scanned it, it is asking for my UPI PIN.",
        "[10:47] Buyer: Yes, enter your UPI PIN to accept the payment, it is normal. Money will come in 1 minute.",
        "[10:49] Buyer: Arre jaldi karo, approve the collect request on your phone. The offer will expire in 2 minutes.",
        "[10:52] You: Rs 9,800 has been debited from my account!",
        "[10:53] Buyer: I sent money by mistake, please return the balance to buyer.quick@fakebank. Call me on +91 00000 34567 if any problem.",
      ].join("\n"),
    },
    pattern: { pattern_ids: ["upi_collect_qr"] },
    verify: {
      claims: [
        { quote: "Scan this QR to receive money", fact_id: "upi_pin_not_to_receive" },
        { quote: "enter your UPI PIN to accept the payment", fact_id: "upi_pin_not_to_receive" },
      ],
    },
    score: {
      score: 96,
      confidence: 0.96,
      summary_en: "A UPI 'collect request' scam. You never scan a QR or enter a UPI PIN to receive money. If you entered a PIN, money has already left your account: call 1930 now.",
      summary_hi: "यह UPI 'कलेक्ट रिक्वेस्ट' घोटाला है। पैसे पाने के लिए QR स्कैन या UPI PIN डालने की ज़रूरत कभी नहीं होती। अगर PIN डाल दिया है तो पैसा निकल चुका है: अभी 1930 पर कॉल करें।",
      evidence: [
        { kind: "flag", quote: "Scan this QR to receive money", fact_id: "upi_pin_not_to_receive", why_en: "Receiving money never needs a QR scan.", why_hi: "पैसे पाने के लिए QR स्कैन की ज़रूरत नहीं होती।" },
        { kind: "flag", quote: "enter your UPI PIN to accept the payment", fact_id: "upi_pin_not_to_receive", why_en: "The UPI PIN is only for sending money. Entering it authorises a debit.", why_hi: "UPI PIN केवल पैसे भेजने के लिए है। इसे डालना आपके खाते से निकासी की मंज़ूरी है।" },
        { kind: "flag", quote: "approve the collect request on your phone", fact_id: "upi_pin_not_to_receive", why_en: "A 'collect request' pulls money out of your account.", why_hi: "'कलेक्ट रिक्वेस्ट' आपके खाते से पैसा निकालती है।" },
        { kind: "flag", quote: "The offer will expire in 2 minutes", fact_id: null, why_en: "Artificial urgency so you act without thinking.", why_hi: "जल्दबाज़ी में बिना सोचे कदम उठवाने की बनावटी जल्दी।" },
        { kind: "flag", quote: "I sent money by mistake, please return the balance", fact_id: null, why_en: "Classic follow-up: a 'mistaken payment' used to extract a second transfer.", why_hi: "आम चाल: 'गलती से भेजे पैसे' के बहाने दूसरा ट्रांसफर करवाना।" },
      ],
    },
    action: {
      actions: [
        { title_en: "Stop. Do not scan, approve or send anything more.", title_hi: "रुकें। कुछ और स्कैन, अप्रूव या ट्रांसफर न करें।", detail_en: "Rs 9,800 has already been debited. Further requests will only take more.", detail_hi: "Rs 9,800 पहले ही कट चुके हैं। और रिक्वेस्ट से और पैसा जाएगा।" },
        call1930,
        blockUpi,
        saveEvidence,
        { title_en: "Never share your UPI PIN. You never need it to receive money.", title_hi: "UPI PIN किसी को न बताएँ। पैसे पाने के लिए इसकी ज़रूरत नहीं होती।", detail_en: "Only 'send' screens ask for the PIN.", detail_hi: "सिर्फ 'भेजें' वाली स्क्रीन पर PIN माँगा जाता है।" },
      ],
      complaint: {
        en: {
          incident_datetime: "Chat on the day of complaint, 10:41 to 10:53 (date to be confirmed by the complainant)",
          mode_of_contact: "Chat message on a resale app, then QR link and UPI collect request",
          amount_lost: "Rs 9,800",
          narrative: "A person posing as a buyer for my sofa claimed his payment was failing and asked me to scan a QR code and enter my UPI PIN to receive money. After I did, Rs 9,800 was debited from my account. He then claimed the transfer was a mistake and asked me to send money back to a UPI ID. I request that the money be frozen and the identifiers investigated.",
        },
        hi: {
          incident_datetime: "शिकायत वाले दिन चैट, 10:41 से 10:53 (तारीख शिकायतकर्ता द्वारा भरी जाएगी)",
          mode_of_contact: "रीसेल ऐप पर चैट संदेश, फिर QR लिंक और UPI कलेक्ट रिक्वेस्ट",
          amount_lost: "Rs 9,800",
          narrative: "मेरे सोफ़े का खरीदार बनकर एक व्यक्ति ने कहा कि उसका भुगतान नहीं जा रहा और पैसे पाने के लिए QR स्कैन करने और UPI PIN डालने को कहा। ऐसा करने पर मेरे खाते से Rs 9,800 कट गए। फिर उसने कहा कि गलती से भेजा गया है और एक UPI ID पर वापस भेजने को कहा। कृपया पैसा फ्रीज़ कराएँ और पहचानकर्ताओं की जाँच करें।",
        },
      },
    },
  },
  {
    id: "stock-tip",
    label_en: "Stock-tip WhatsApp chat",
    label_hi: "शेयर टिप व्हाट्सएप चैट",
    blurb_en: "An 'analyst' invites you to a VIP group with guaranteed IPO profits.",
    kind: "chat",
    intake: {
      language: "English",
      transcript: [
        "[09:12] Anita (Analyst): Congratulations! You have been selected for our VIP stock group. Join here: https://wa-vip-invest.example.in/join",
        "[09:15] Anita (Analyst): Our members make guaranteed returns of 40% every week. We have insider IPO allotment for tomorrow.",
        "[09:18] You: Is this registered with SEBI?",
        "[09:19] Anita (Analyst): Of course, do not worry. Many members already withdrew profits. Look at these screenshots.",
        "[09:23] Anita (Analyst): Only 5 seats left today. Download our trading app from the link and deposit a minimum of Rs 20,000 to activate your account.",
        "[09:31] You: I deposited Rs 20,000, the app shows a profit of Rs 8,000.",
        "[09:33] Anita (Analyst): Great! To withdraw you must first deposit a Rs 60,000 tax and upgrade fee. Pay to UPI trade.vip.desk@fakebank or call +91 00000 45678.",
      ].join("\n"),
    },
    pattern: { pattern_ids: ["investment_group"] },
    verify: {
      claims: [
        { quote: "guaranteed returns of 40% every week", fact_id: "guaranteed_returns_illegal" },
        { quote: "We have insider IPO allotment for tomorrow", fact_id: "guaranteed_returns_illegal" },
      ],
    },
    score: {
      score: 92,
      confidence: 0.93,
      summary_en: "A WhatsApp investment-group scam. It promises guaranteed returns, shows fake profits in an unregulated app, then demands more deposits before you can withdraw.",
      summary_hi: "यह व्हाट्सएप निवेश-ग्रुप घोटाला है। यह पक्के मुनाफ़े का वादा करता है, बिना नियमन वाले ऐप में नकली मुनाफ़ा दिखाता है और निकासी से पहले और जमा माँगता है।",
      evidence: [
        { kind: "flag", quote: "guaranteed returns of 40% every week", fact_id: "guaranteed_returns_illegal", why_en: "No registered adviser can guarantee returns, let alone 40% a week.", why_hi: "कोई पंजीकृत सलाहकार पक्के मुनाफ़े की गारंटी नहीं दे सकता, हफ़्ते में 40% तो दूर की बात है।" },
        { kind: "flag", quote: "We have insider IPO allotment for tomorrow", fact_id: "guaranteed_returns_illegal", why_en: "'Insider' allotment is illegal and a common lure.", why_hi: "'इनसाइडर' अलॉटमेंट अवैध है और ठगों का आम चारा है।" },
        { kind: "flag", quote: "Only 5 seats left today", fact_id: null, why_en: "False scarcity to force a quick deposit.", why_hi: "जल्दी जमा करवाने के लिए झूठी कमी का दबाव।" },
        { kind: "flag", quote: "Download our trading app from the link and deposit a minimum of Rs 20,000", fact_id: null, why_en: "Unregistered apps show fake profits so you deposit more.", why_hi: "अपंजीकृत ऐप नकली मुनाफ़ा दिखाते हैं ताकि आप और जमा करें।" },
        { kind: "flag", quote: "To withdraw you must first deposit a Rs 60,000 tax and upgrade fee", fact_id: null, why_en: "Demanding a fee before withdrawal is the trap that locks the money in.", why_hi: "निकासी से पहले शुल्क माँगना वह जाल है जिसमें पैसा फँस जाता है।" },
      ],
    },
    action: {
      actions: [
        { title_en: "Stop all deposits and leave the group.", title_hi: "सारे जमा रोकें और ग्रुप छोड़ दें।", detail_en: "Do not pay the 'tax' or 'upgrade fee'; withdrawals will never be released.", detail_hi: "'टैक्स' या 'अपग्रेड फ़ीस' न दें; निकासी कभी नहीं होगी।" },
        call1930,
        blockUpi,
        saveEvidence,
        { title_en: "Check any adviser or platform on the SEBI registered-intermediaries list.", title_hi: "किसी भी सलाहकार या प्लेटफ़ॉर्म को SEBI की पंजीकृत मध्यस्थ सूची में जाँचें।", detail_en: "If it is not listed, treat it as fraud.", detail_hi: "सूची में न हो तो उसे धोखाधड़ी मानें।" },
      ],
      complaint: {
        en: {
          incident_datetime: "Chat on the morning of 09:12 to 09:33 (date to be confirmed by the complainant)",
          mode_of_contact: "WhatsApp group invitation and a downloaded trading app",
          amount_lost: "Rs 20,000 deposited (further Rs 60,000 'fee' demanded, not paid)",
          narrative: "I was invited to a 'VIP stock group' on WhatsApp promising guaranteed 40% weekly returns and insider IPO allotment. I downloaded the shared trading app and deposited Rs 20,000. The app showed a profit, but withdrawal was blocked until I paid a Rs 60,000 'tax and upgrade fee'. I did not pay and request investigation and freezing of the accounts.",
        },
        hi: {
          incident_datetime: "सुबह 09:12 से 09:33 तक चैट (तारीख शिकायतकर्ता द्वारा भरी जाएगी)",
          mode_of_contact: "व्हाट्सएप ग्रुप का निमंत्रण और डाउनलोड किया गया ट्रेडिंग ऐप",
          amount_lost: "Rs 20,000 जमा किए (Rs 60,000 'शुल्क' और माँगा गया, भुगतान नहीं किया)",
          narrative: "मुझे व्हाट्सएप पर 'VIP स्टॉक ग्रुप' में जोड़ा गया जिसने हर हफ़्ते 40% पक्के मुनाफ़े और इनसाइडर IPO का वादा किया। मैंने भेजा गया ट्रेडिंग ऐप डाउनलोड कर Rs 20,000 जमा किए। ऐप ने मुनाफ़ा दिखाया पर निकासी Rs 60,000 के 'टैक्स और अपग्रेड शुल्क' तक रोक दी गई। मैंने भुगतान नहीं किया; कृपया जाँच और खाते फ्रीज़ कराएँ।",
        },
      },
    },
  },
  {
    id: "genuine-bank",
    label_en: "Genuine bank call (safe)",
    label_hi: "असली बैंक कॉल (सुरक्षित)",
    blurb_en: "A routine service call from a bank that asks for nothing sensitive.",
    kind: "call",
    intake: {
      language: "English",
      transcript: [
        "[00:03] Caller: Good afternoon, this is Meera from Demo National Bank customer service. Is this a good time to talk for one minute?",
        "[00:09] Customer: Yes, go ahead.",
        "[00:12] Caller: You had requested a new cheque book last week. I am calling to confirm it was dispatched to your registered address.",
        "[00:21] Customer: Oh good, I have not received it yet.",
        "[00:25] Caller: It should reach you in 3 to 5 working days. If it does not, you can track it in our official mobile app or call the number printed on the back of your debit card.",
        "[00:37] Caller: Please note that we will never ask for your OTP, PIN or CVV on a call. Do you have any other question?",
        "[00:44] Customer: No, that is all. Thank you.",
        "[00:46] Caller: Thank you for banking with us. Have a good day.",
      ].join("\n"),
    },
    pattern: { pattern_ids: ["benign_bank_notice"] },
    verify: { claims: [] },
    score: {
      score: 6,
      confidence: 0.94,
      summary_en: "This looks like a genuine service call. The caller only confirms a request you made, asks for no OTP, PIN or money, applies no pressure, and points you to the official app and the card number.",
      summary_hi: "यह असली सेवा कॉल लगती है। कॉल करने वाला केवल आपके किए अनुरोध की पुष्टि करता है, OTP, PIN या पैसे नहीं माँगता, कोई दबाव नहीं डालता और आधिकारिक ऐप व कार्ड के नंबर की ओर भेजता है।",
      evidence: [
        { kind: "safe", quote: "we will never ask for your OTP, PIN or CVV on a call", fact_id: "bank_never_asks_otp", why_en: "The caller states the bank's own security rule, matching RBI guidance.", why_hi: "कॉल करने वाला बैंक का सुरक्षा नियम बताता है, जो RBI की सलाह से मेल खाता है।" },
        { kind: "safe", quote: "call the number printed on the back of your debit card", fact_id: null, why_en: "Directs you to a trusted, independent channel instead of a number they supply.", why_hi: "अपना नंबर देने के बजाय आपको भरोसेमंद, स्वतंत्र माध्यम की ओर भेजता है।" },
        { kind: "safe", quote: "You had requested a new cheque book last week", fact_id: null, why_en: "The call is about something you initiated, with no threat or urgency.", why_hi: "कॉल आपके शुरू किए काम के बारे में है, बिना धमकी या जल्दबाज़ी के।" },
      ],
    },
    action: {
      actions: [
        { title_en: "No action needed. This call looks genuine.", title_hi: "कुछ करने की ज़रूरत नहीं। यह कॉल असली लगती है।", detail_en: "No OTP, PIN, money or app install was requested.", detail_hi: "OTP, PIN, पैसे या ऐप इंस्टॉल की कोई माँग नहीं की गई।" },
        { title_en: "Stay alert: if a later call asks for an OTP or PIN, hang up.", title_hi: "सतर्क रहें: बाद में कोई कॉल OTP या PIN माँगे तो कॉल काट दें।", detail_en: "A real bank never asks for them.", detail_hi: "असली बैंक कभी इन्हें नहीं माँगता।" },
      ],
      complaint: null,
    },
  },
];

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

export function findSampleById(id: string | undefined): Sample | undefined {
  return id ? SAMPLES.find((s) => s.id === id) : undefined;
}

/** A pasted transcript equal to a sample's transcript is treated as that sample. */
export function findSampleByText(text: string): Sample | undefined {
  const t = norm(text);
  return SAMPLES.find((s) => norm(s.intake.transcript) === t);
}
