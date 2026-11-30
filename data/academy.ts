/**
 * Kavach Academy scenarios. All people, numbers and links are fictional.
 * Each step shows what the scammer says, then three possible replies. Every reply gets instant coaching.
 */
export interface Bi {
  en: string;
  hi: string;
}
const b = (en: string, hi: string): Bi => ({ en, hi });

export type Quality = "best" | "risky" | "bad";
export interface Choice {
  text: Bi;
  quality: Quality;
  coach: Bi;
}
export interface Step {
  /** Messages from the scammer, shown as chat bubbles. */
  says: Bi[];
  /** The red flag the learner should notice in this step. */
  flag: Bi;
  choices: Choice[];
}
export interface Scenario {
  id: string;
  title: Bi;
  channel: "call" | "sms" | "whatsapp" | "video";
  who: Bi;
  blurb: Bi;
  steps: Step[];
}

export const POINTS: Record<Quality, number> = { best: 10, risky: 4, bad: 0 };

export const SCENARIOS: Scenario[] = [
  {
    id: "digital-arrest",
    title: b("Digital arrest video call", "डिजिटल अरेस्ट वीडियो कॉल"),
    channel: "video",
    who: b("Inspector Rao (CBI)", "इंस्पेक्टर राव (CBI)"),
    blurb: b("A uniformed 'officer' says you are under digital arrest.", "वर्दी में एक 'अधिकारी' कहता है कि आप डिजिटल अरेस्ट में हैं।"),
    steps: [
      {
        says: [b("This is Inspector Rao, CBI Cyber Cell. A money-laundering case is registered against your Aadhaar.", "मैं इंस्पेक्टर राव, CBI साइबर सेल। आपके आधार पर मनी-लॉन्ड्रिंग का केस दर्ज है।"), b("You are under digital arrest. Do not disconnect this video call.", "आप डिजिटल अरेस्ट में हैं। यह वीडियो कॉल मत काटिए।")],
        flag: b("'Digital arrest' does not exist in Indian law. No agency arrests anyone over a video call.", "भारतीय कानून में 'डिजिटल अरेस्ट' जैसा कुछ नहीं है। कोई एजेंसी वीडियो कॉल पर गिरफ़्तारी नहीं करती।"),
        choices: [
          { text: b("Hang up and call my son.", "कॉल काटूँ और बेटे को फ़ोन करूँ।"), quality: "best", coach: b("Right. Ending the call breaks the pressure. Telling family at once is the strongest defence, because scammers need you isolated.", "सही। कॉल काटने से दबाव टूटता है। परिवार को तुरंत बताना सबसे मज़बूत बचाव है, क्योंकि ठग चाहते हैं कि आप अकेले रहें।") },
          { text: b("Ask him to show his ID card on camera.", "उससे कैमरे पर पहचान पत्र दिखाने को कहूँ।"), quality: "risky", coach: b("Risky. Fake ID cards are easy to print, and staying on the call lets him keep control. Hang up instead.", "जोखिम भरा। नकली ID कार्ड आसानी से बनते हैं और कॉल पर रहने से उसका नियंत्रण बना रहता है। कॉल काट दें।") },
          { text: b("Stay on the call and explain I did nothing wrong.", "कॉल पर रहूँ और समझाऊँ कि मैंने कुछ गलत नहीं किया।"), quality: "bad", coach: b("Unsafe. Arguing keeps you on the line, which is exactly what the scam needs. The more you talk, the more details he collects.", "असुरक्षित। बहस से आप लाइन पर बने रहते हैं, ठगी यही चाहती है। जितना बोलेंगे, उतनी जानकारी वह जुटाएगा।") },
        ],
      },
      {
        says: [b("Tell no one, not even your family, or the arrest will be immediate. This case is confidential.", "किसी को मत बताइए, परिवार को भी नहीं, वरना तुरंत गिरफ़्तारी होगी। यह केस गोपनीय है।")],
        flag: b("Secrecy demands are the scammer's isolation tactic. Real police never forbid you from telling family or a lawyer.", "गोपनीयता की माँग ठग का आपको अलग-थलग करने का तरीका है। असली पुलिस आपको परिवार या वकील को बताने से कभी नहीं रोकती।"),
        choices: [
          { text: b("Tell my family and a neighbour right now.", "अभी परिवार और पड़ोसी को बता दूँ।"), quality: "best", coach: b("Correct. A second pair of eyes usually spots the scam in seconds.", "सही। दूसरा व्यक्ति अक्सर कुछ ही सेकंड में ठगी पकड़ लेता है।") },
          { text: b("Follow his instructions but stay calm.", "शांत रहकर उसके निर्देश मानूँ।"), quality: "bad", coach: b("Unsafe. Calm is good, but obeying lets the scammer lead you step by step towards payment.", "असुरक्षित। शांत रहना अच्छा है, पर निर्देश मानने से ठग आपको कदम-कदम पर भुगतान की ओर ले जाता है।") },
          { text: b("Search online for the CBI number and call it.", "CBI का नंबर ऑनलाइन खोजकर कॉल करूँ।"), quality: "risky", coach: b("Better, but do it after hanging up and with family beside you. Do not stay on his call while checking.", "ठीक है, पर पहले कॉल काटें और परिवार को साथ रखें। उसकी कॉल पर रहते हुए जाँच न करें।") },
        ],
      },
      {
        says: [b("To prove your innocence, transfer your savings to the RBI safe account for verification. It will be returned.", "बेगुनाही साबित करने के लिए जाँच हेतु अपनी बचत RBI सेफ़ अकाउंट में भेजिए। पैसा लौटा दिया जाएगा।")],
        flag: b("There is no 'RBI safe account'. RBI never asks anyone to move money for verification.", "'RBI सेफ़ अकाउंट' जैसा कुछ नहीं होता। RBI जाँच के लिए पैसे भेजने को कभी नहीं कहता।"),
        choices: [
          { text: b("Refuse, hang up and call 1930.", "मना करूँ, कॉल काटूँ और 1930 पर कॉल करूँ।"), quality: "best", coach: b("Exactly. 1930 is the national cyber-fraud helpline, and quick reporting can freeze money.", "बिल्कुल। 1930 राष्ट्रीय साइबर-ठगी हेल्पलाइन है और जल्दी रिपोर्ट से पैसा फ्रीज़ हो सकता है।") },
          { text: b("Send a small amount first to test.", "पहले परख के लिए थोड़ी रकम भेजूँ।"), quality: "bad", coach: b("Unsafe. Any payment confirms you will pay, and the demands will grow.", "असुरक्षित। कोई भी भुगतान बताता है कि आप पैसे देंगे, और माँगें बढ़ती जाएँगी।") },
          { text: b("Ask for the account in writing.", "खाता नंबर लिखित में माँगूँ।"), quality: "risky", coach: b("Risky. Written details make the scam look official. The right answer to any 'safe account' is no.", "जोखिम भरा। लिखित विवरण ठगी को आधिकारिक दिखाते हैं। किसी भी 'सेफ़ अकाउंट' का सही जवाब है: नहीं।") },
        ],
      },
    ],
  },
  {
    id: "kyc-link",
    title: b("Bank KYC link SMS", "बैंक KYC लिंक SMS"),
    channel: "sms",
    who: b("SBI-ALERT (unknown sender)", "SBI-ALERT (अनजान भेजने वाला)"),
    blurb: b("An urgent SMS says your account will be blocked today.", "एक ज़रूरी SMS कहता है कि आपका खाता आज ब्लॉक हो जाएगा।"),
    steps: [
      {
        says: [b("Dear customer, your SBI account will be blocked today. Update KYC now: http://sbi-kyc-update.example.in/verify", "प्रिय ग्राहक, आपका SBI खाता आज ब्लॉक हो जाएगा। अभी KYC अपडेट करें: http://sbi-kyc-update.example.in/verify")],
        flag: b("Urgency plus a link on a look-alike domain. The real SBI site is sbi.co.in.", "जल्दबाज़ी और नक़ली मिलते-जुलते डोमेन का लिंक। असली SBI साइट sbi.co.in है।"),
        choices: [
          { text: b("Open the SBI app myself and check for any notice.", "खुद SBI ऐप खोलकर देखूँ कि कोई सूचना है या नहीं।"), quality: "best", coach: b("Perfect. Always go to your bank through its own app or the number on your card, never through a message link.", "बिल्कुल सही। बैंक तक हमेशा उसके अपने ऐप या कार्ड पर छपे नंबर से जाएँ, मैसेज के लिंक से कभी नहीं।") },
          { text: b("Tap the link, it only opens a page.", "लिंक दबाऊँ, बस पेज ही तो खुलेगा।"), quality: "bad", coach: b("Unsafe. Phishing pages look exactly like the bank and capture what you type.", "असुरक्षित। फ़िशिंग पेज बिल्कुल बैंक जैसे दिखते हैं और आप जो टाइप करते हैं वह चुरा लेते हैं।") },
          { text: b("Reply STOP to the SMS.", "SMS का जवाब STOP लिखकर दूँ।"), quality: "risky", coach: b("Not helpful. Replying confirms your number is active. Ignore and report instead.", "फ़ायदेमंद नहीं। जवाब देने से आपका नंबर सक्रिय साबित होता है। अनदेखा करें और रिपोर्ट करें।") },
        ],
      },
      {
        says: [b("(You opened the link anyway.) Enter your card number, expiry, CVV and the OTP you will receive to complete KYC.", "(आपने लिंक खोल लिया।) KYC पूरा करने के लिए कार्ड नंबर, एक्सपायरी, CVV और आने वाला OTP भरें।")],
        flag: b("No bank asks for CVV or OTP to 'update KYC'. OTP is only for approving your own payment.", "कोई बैंक KYC के लिए CVV या OTP नहीं माँगता। OTP सिर्फ़ आपके अपने भुगतान को मंज़ूर करने के लिए होता है।"),
        choices: [
          { text: b("Close the page and enter nothing.", "पेज बंद करूँ और कुछ न भरूँ।"), quality: "best", coach: b("Good save. Nothing entered means nothing lost. Delete the SMS and report it.", "अच्छा बचाव। कुछ नहीं भरा तो कुछ नहीं गया। SMS हटाएँ और रिपोर्ट करें।") },
          { text: b("Enter the card number but not the OTP.", "कार्ड नंबर भरूँ पर OTP नहीं।"), quality: "bad", coach: b("Unsafe. Card details alone can be misused. If you did this, block the card immediately.", "असुरक्षित। सिर्फ़ कार्ड विवरण का भी दुरुपयोग हो सकता है। ऐसा हो गया हो तो कार्ड तुरंत ब्लॉक करें।") },
          { text: b("Enter everything, the page looks official.", "सब कुछ भर दूँ, पेज आधिकारिक लगता है।"), quality: "bad", coach: b("Unsafe. Looking official is the whole trick. The OTP would let them move your money.", "असुरक्षित। आधिकारिक दिखना ही पूरी चाल है। OTP से वे आपका पैसा निकाल सकते हैं।") },
        ],
      },
      {
        says: [b("Your account is now restricted. Call our officer on +91 00000 77012 within 10 minutes to restore it.", "आपका खाता अब प्रतिबंधित है। बहाल करने के लिए 10 मिनट में +91 00000 77012 पर अधिकारी को कॉल करें।")],
        flag: b("A fresh deadline and a new number to call. Real banks do not set 10-minute deadlines.", "नई समय-सीमा और कॉल करने के लिए नया नंबर। असली बैंक 10 मिनट की समय-सीमा नहीं देते।"),
        choices: [
          { text: b("Call the number printed on my debit card instead.", "इसकी जगह डेबिट कार्ड पर छपे नंबर पर कॉल करूँ।"), quality: "best", coach: b("Right. The number on your card is the only one you can trust.", "सही। आपके कार्ड पर छपा नंबर ही भरोसेमंद है।") },
          { text: b("Call the number given, I want my account back.", "दिए नंबर पर कॉल करूँ, मुझे खाता वापस चाहिए।"), quality: "bad", coach: b("Unsafe. That is the scammer's own line, ready to ask for more details.", "असुरक्षित। वह ठग की अपनी लाइन है, जो और जानकारी माँगेगी।") },
          { text: b("Wait ten minutes and see what happens.", "दस मिनट रुककर देखूँ क्या होता है।"), quality: "risky", coach: b("Waiting is harmless, but verify through the bank's real channel rather than guessing.", "रुकना नुकसानदेह नहीं, पर अंदाज़े की जगह बैंक के असली माध्यम से पुष्टि करें।") },
        ],
      },
    ],
  },
  {
    id: "courier-drugs",
    title: b("Courier with drugs call", "ड्रग्स वाला कूरियर कॉल"),
    channel: "call",
    who: b("'FedEx / Customs' (automated)", "'FedEx / कस्टम्स' (ऑटोमैटिक)"),
    blurb: b("A recorded voice says a parcel in your name was seized.", "रिकॉर्डेड आवाज़ कहती है कि आपके नाम का पार्सल पकड़ा गया।"),
    steps: [
      {
        says: [b("This is a courier notice. A parcel in your name with drugs and fake passports was seized. Press 1 to speak to customs.", "यह कूरियर सूचना है। आपके नाम का पार्सल ड्रग्स और नकली पासपोर्ट सहित पकड़ा गया। कस्टम्स से बात करने के लिए 1 दबाइए।")],
        flag: b("A robo-call that jumps straight to a serious crime and asks you to press a key.", "रोबो-कॉल जो सीधे गंभीर अपराध बताकर कोई बटन दबाने को कहती है।"),
        choices: [
          { text: b("Hang up. I did not send any parcel.", "कॉल काट दूँ। मैंने कोई पार्सल नहीं भेजा।"), quality: "best", coach: b("Correct. You cannot be dealing with a parcel you never sent. Pressing 1 connects you to the scammer.", "सही। जो पार्सल आपने भेजा ही नहीं, उससे आपका कोई लेना-देना नहीं। 1 दबाने से आप ठग से जुड़ जाते।") },
          { text: b("Press 1 just to find out what this is.", "बस जानने के लिए 1 दबाऊँ।"), quality: "bad", coach: b("Unsafe. Pressing 1 puts a live fraudster on the line, who is trained to frighten you.", "असुरक्षित। 1 दबाने से जीता-जागता ठग लाइन पर आ जाता है, जो डराने में माहिर होता है।") },
          { text: b("Say 'wrong number' and wait.", "'गलत नंबर' बोलकर इंतज़ार करूँ।"), quality: "risky", coach: b("Talking to a robo-call does nothing. Just hang up.", "रोबो-कॉल से बात करने का कोई फ़ायदा नहीं। बस कॉल काट दें।") },
        ],
      },
      {
        says: [b("(You pressed 1.) I am customs officer Mehta. Your Aadhaar is on the parcel. This will be transferred to the police and you will be arrested today.", "(आपने 1 दबाया।) मैं कस्टम्स अधिकारी मेहता हूँ। पार्सल पर आपका आधार है। केस पुलिस को जाएगा और आज ही गिरफ़्तारी होगी।")],
        flag: b("Threat of same-day arrest. Real cases run through written notices and courts, not phone calls.", "उसी दिन गिरफ़्तारी की धमकी। असली मामले लिखित नोटिस और अदालत से चलते हैं, फ़ोन कॉल से नहीं।"),
        choices: [
          { text: b("Say I will visit the customs office in person and hang up.", "कहूँ कि कस्टम्स दफ़्तर खुद जाऊँगा और कॉल काटूँ।"), quality: "best", coach: b("Good. Scammers hate in-person checks because they cannot pass them.", "अच्छा। ठग खुद जाकर जाँच से घबराते हैं क्योंकि वे उसमें टिक नहीं सकते।") },
          { text: b("Beg him not to arrest me.", "उससे गिरफ़्तार न करने की विनती करूँ।"), quality: "bad", coach: b("Unsafe. Fear is the tool. Showing fear tells him the scam is working.", "असुरक्षित। डर ही हथियार है। डर दिखाने से उसे पता चलता है कि ठगी चल रही है।") },
          { text: b("Ask for his employee number.", "उसका कर्मचारी नंबर माँगूँ।"), quality: "risky", coach: b("He will invent one. Verification must come from outside the call.", "वह कोई भी नंबर गढ़ लेगा। पुष्टि कॉल के बाहर से होनी चाहिए।") },
        ],
      },
      {
        says: [b("To clear your name, pay Rs 38,000 as a security deposit to this account. It is refundable after verification.", "नाम साफ़ करने के लिए इस खाते में Rs 38,000 सिक्योरिटी डिपॉज़िट भेजिए। जाँच के बाद वापस होगा।")],
        flag: b("Any 'refundable deposit' demanded by phone is a payment scam. Government agencies never take money to clear a name.", "फ़ोन पर माँगा गया कोई भी 'वापसी योग्य डिपॉज़िट' ठगी है। सरकारी एजेंसी नाम साफ़ करने के लिए पैसे नहीं लेती।"),
        choices: [
          { text: b("Refuse and report it at 1930.", "मना करूँ और 1930 पर रिपोर्ट करूँ।"), quality: "best", coach: b("Right. Report even if you lost nothing: it helps block the numbers.", "सही। कुछ न गया हो तब भी रिपोर्ट करें: इससे नंबर ब्लॉक करने में मदद मिलती है।") },
          { text: b("Pay half now and the rest later.", "आधा अभी दूँ, बाकी बाद में।"), quality: "bad", coach: b("Unsafe. Every payment is lost and the demands never end.", "असुरक्षित। हर भुगतान डूबता है और माँगें कभी ख़त्म नहीं होतीं।") },
          { text: b("Ask my bank to reverse it after paying.", "भुगतान के बाद बैंक से वापस करवा लूँगा।"), quality: "risky", coach: b("Reversals are not guaranteed. Prevention is the only safe plan.", "वापसी की कोई गारंटी नहीं। रोकथाम ही एकमात्र सुरक्षित तरीका है।") },
        ],
      },
    ],
  },
  {
    id: "task-job",
    title: b("WhatsApp task-job offer", "WhatsApp टास्क-जॉब ऑफ़र"),
    channel: "whatsapp",
    who: b("'Priya, HR' (+62 unknown)", "'प्रिया, HR' (+62 अनजान)"),
    blurb: b("Easy money for liking videos, then a 'prepaid task'.", "वीडियो लाइक करने पर आसान कमाई, फिर 'प्रीपेड टास्क'।"),
    steps: [
      {
        says: [b("Hi! Part-time job: like YouTube videos, earn Rs 3,000 a day. No experience needed. Interested?", "नमस्ते! पार्ट-टाइम काम: YouTube वीडियो लाइक करें, रोज़ Rs 3,000 कमाएँ। अनुभव नहीं चाहिए। रुचि है?")],
        flag: b("An unsolicited job from a foreign number paying far too much for trivial work.", "विदेशी नंबर से बिना माँगा जॉब ऑफ़र, छोटे काम के लिए बहुत ज़्यादा पैसा।"),
        choices: [
          { text: b("Not interested. Block and report the number.", "रुचि नहीं। नंबर ब्लॉक और रिपोर्ट करूँ।"), quality: "best", coach: b("Right. Real employers do not recruit by cold WhatsApp message at those rates.", "सही। असली नियोक्ता इन दरों पर अचानक WhatsApp संदेश से भर्ती नहीं करते।") },
          { text: b("Ask for more details, no harm in asking.", "और जानकारी माँगूँ, पूछने में क्या हर्ज़।"), quality: "risky", coach: b("Risky. A reply marks you as a live target and the pitch gets stronger.", "जोखिम भरा। जवाब देने से आप सक्रिय निशाना बन जाते हैं और पेशकश और ज़ोरदार हो जाती है।") },
          { text: b("Say yes. Extra income would help.", "हाँ कह दूँ। अतिरिक्त आय काम आएगी।"), quality: "bad", coach: b("Unsafe. This is the entry point of the task scam. The first payout is bait.", "असुरक्षित। यह टास्क-ठगी का प्रवेश द्वार है। पहला भुगतान चारा है।") },
        ],
      },
      {
        says: [b("Great! You earned Rs 150 for the first tasks, sent to your UPI. Now join our Telegram group for bigger tasks.", "बढ़िया! पहले टास्क के लिए Rs 150 आपके UPI में भेजे। अब बड़े टास्क के लिए हमारे Telegram ग्रुप से जुड़ें।")],
        flag: b("A small real payout builds trust. Moving you to Telegram takes you away from WhatsApp's safety tools.", "छोटा असली भुगतान भरोसा बनाता है। Telegram पर ले जाना आपको WhatsApp के सुरक्षा साधनों से दूर करता है।"),
        choices: [
          { text: b("Keep the Rs 150, stop replying and report.", "Rs 150 रखूँ, जवाब देना बंद करूँ और रिपोर्ट करूँ।"), quality: "best", coach: b("Smart. The small payout costs them little; it is how they hook people.", "समझदारी। छोटा भुगतान उनके लिए मामूली है; इसी से वे लोगों को फँसाते हैं।") },
          { text: b("Join the group to see what it is.", "ग्रुप में जुड़कर देखूँ क्या है।"), quality: "risky", coach: b("Risky. Inside, fake members show fake profits to pressure you.", "जोखिम भरा। अंदर नक़ली सदस्य नक़ली मुनाफ़ा दिखाकर दबाव बनाते हैं।") },
          { text: b("Join and start the bigger tasks.", "जुड़ूँ और बड़े टास्क शुरू करूँ।"), quality: "bad", coach: b("Unsafe. The bigger tasks require you to pay first.", "असुरक्षित। बड़े टास्क में पहले आपको पैसे देने पड़ते हैं।") },
        ],
      },
      {
        says: [b("Today's premium task needs a prepaid deposit of Rs 10,000. You will get Rs 14,000 back in 20 minutes. Do not tell anyone, it is confidential.", "आज के प्रीमियम टास्क के लिए Rs 10,000 प्रीपेड जमा करना होगा। 20 मिनट में Rs 14,000 वापस मिलेंगे। किसी को न बताएँ।")],
        flag: b("Pay first, earn later. A job never makes you pay to work.", "पहले पैसे दो, बाद में कमाओ। नौकरी में काम करने के लिए पैसे नहीं देने पड़ते।"),
        choices: [
          { text: b("No. A real job never asks me to pay.", "नहीं। असली नौकरी पैसे नहीं माँगती।"), quality: "best", coach: b("Exactly. The 'return' never arrives, and more 'fees' follow.", "बिल्कुल। 'वापसी' कभी नहीं आती और और 'फ़ीस' माँगी जाती है।") },
          { text: b("Pay Rs 1,000 only, as a test.", "टेस्ट के लिए सिर्फ़ Rs 1,000 दूँ।"), quality: "bad", coach: b("Unsafe. Even a test payment is lost, and it marks you as willing.", "असुरक्षित। टेस्ट भुगतान भी डूबता है और आप 'तैयार' के रूप में चिह्नित हो जाते हैं।") },
          { text: b("Ask a friend whether it is genuine.", "दोस्त से पूछूँ कि असली है या नहीं।"), quality: "risky", coach: b("Asking someone is the right instinct; just do it before any payment, and the answer will be no.", "किसी से पूछना सही आदत है; बस भुगतान से पहले पूछें, और जवाब 'नहीं' होगा।") },
        ],
      },
    ],
  },
  {
    id: "upi-qr",
    title: b("UPI 'receive money' QR", "UPI 'पैसे पाने' वाला QR"),
    channel: "whatsapp",
    who: b("'Buyer Amit' (online marketplace)", "'ख़रीदार अमित' (ऑनलाइन मार्केट)"),
    blurb: b("A buyer wants to pay you and sends a QR to scan.", "एक ख़रीदार आपको भुगतान करना चाहता है और स्कैन के लिए QR भेजता है।"),
    steps: [
      {
        says: [b("I will buy your sofa for Rs 12,000. I cannot do cash, I will pay by UPI. I sent you a payment QR, please scan it to receive.", "मैं आपका सोफ़ा Rs 12,000 में ख़रीदूँगा। कैश नहीं, UPI से दूँगा। मैंने भुगतान QR भेजा है, पाने के लिए स्कैन करें।")],
        flag: b("You never scan a QR or enter your PIN to RECEIVE money. A QR only sends money out.", "पैसे पाने के लिए आप QR स्कैन या PIN नहीं डालते। QR सिर्फ़ पैसे बाहर भेजता है।"),
        choices: [
          { text: b("Tell him receiving needs no scan, and ask him to pay my UPI ID.", "बताऊँ कि पाने के लिए स्कैन नहीं करना पड़ता, वह मेरे UPI ID पर भेजे।"), quality: "best", coach: b("Correct. You share your UPI ID, he pays, and you never enter a PIN to receive.", "सही। आप अपना UPI ID देते हैं, वह भुगतान करता है, और पाने के लिए PIN कभी नहीं डालना पड़ता।") },
          { text: b("Scan the QR but do not enter the PIN.", "QR स्कैन करूँ पर PIN न डालूँ।"), quality: "risky", coach: b("Risky. Scanning opens a payment request screen and a slip can cost you. Do not scan at all.", "जोखिम भरा। स्कैन से भुगतान स्क्रीन खुलती है और एक चूक भारी पड़ सकती है। स्कैन बिल्कुल न करें।") },
          { text: b("Scan it and enter my PIN, it must be how it works.", "स्कैन कर PIN डालूँ, शायद ऐसे ही होता होगा।"), quality: "bad", coach: b("Unsafe. Entering a PIN approves a payment OUT of your account.", "असुरक्षित। PIN डालना आपके खाते से पैसे बाहर भेजने को मंज़ूरी है।") },
        ],
      },
      {
        says: [b("It shows an error. Try again. Enter your PIN so the Rs 12,000 can credit. I am waiting.", "एरर दिख रहा है। फिर कोशिश करें। Rs 12,000 क्रेडिट होने के लिए PIN डालें। मैं इंतज़ार कर रहा हूँ।")],
        flag: b("Pushing you to retry and enter the PIN again. Pressure plus 'it will credit' is the hook.", "बार-बार कोशिश और PIN डालने का दबाव। दबाव और 'क्रेडिट हो जाएगा' ही जाल है।"),
        choices: [
          { text: b("Stop. Block him. I will not enter any PIN.", "बस। उसे ब्लॉक करूँ। कोई PIN नहीं डालूँगा।"), quality: "best", coach: b("Right. A genuine buyer pays; he never needs your PIN.", "सही। असली ख़रीदार भुगतान करता है; उसे आपके PIN की ज़रूरत नहीं।") },
          { text: b("Try one more time carefully.", "एक बार और ध्यान से कोशिश करूँ।"), quality: "bad", coach: b("Unsafe. Each attempt can be a real debit.", "असुरक्षित। हर कोशिश असली डेबिट हो सकती है।") },
          { text: b("Ask him to send a smaller amount first.", "उससे पहले छोटी रकम भेजने को कहूँ।"), quality: "risky", coach: b("It will not change the trick. Give him only your UPI ID.", "इससे चाल नहीं बदलती। उसे बस अपना UPI ID दें।") },
        ],
      },
      {
        says: [b("You have been debited Rs 12,000 by mistake. Send it back to me immediately or I will report you.", "ग़लती से आपके खाते से Rs 12,000 कट गए। तुरंत वापस भेजिए वरना मैं शिकायत करूँगा।")],
        flag: b("A role reversal and a threat. Check your own bank app: money out means the scan did it.", "भूमिका बदलकर धमकी। अपने बैंक ऐप में देखें: पैसा बाहर गया तो स्कैन से ही गया।"),
        choices: [
          { text: b("Check my bank app, then call 1930 and my bank.", "बैंक ऐप देखूँ, फिर 1930 और बैंक को कॉल करूँ।"), quality: "best", coach: b("Right. Reporting within the golden hour gives the best chance to freeze the money.", "सही। गोल्डन आवर में रिपोर्ट से पैसा फ्रीज़ होने की सबसे अच्छी संभावना है।") },
          { text: b("Send the amount to him, I do not want trouble.", "रकम उसे भेज दूँ, मुझे झंझट नहीं चाहिए।"), quality: "bad", coach: b("Unsafe. That is giving the scammer more. Report instead.", "असुरक्षित। इससे ठग को और मिलता है। रिपोर्ट करें।") },
          { text: b("Argue with him in chat.", "चैट में उससे बहस करूँ।"), quality: "risky", coach: b("It wastes the golden hour. Act first: bank and 1930.", "इससे गोल्डन आवर बर्बाद होता है। पहले कदम उठाएँ: बैंक और 1930।") },
        ],
      },
    ],
  },
  {
    id: "sextortion",
    title: b("Video-call blackmail", "वीडियो कॉल पर ब्लैकमेल"),
    channel: "video",
    who: b("'Neha' (friend request)", "'नेहा' (फ़्रेंड रिक्वेस्ट)"),
    blurb: b("An unknown woman video-calls, then threatens to share a recording.", "अनजान महिला वीडियो कॉल करती है और रिकॉर्डिंग फैलाने की धमकी देती है।"),
    steps: [
      {
        says: [b("Hi, I saw your profile. Can we video chat? Please accept.", "हाय, मैंने आपकी प्रोफ़ाइल देखी। वीडियो चैट कर सकते हैं? कृपया स्वीकार करें।")],
        flag: b("A stranger pushing a quick video call is how blackmail starts.", "अनजान का तुरंत वीडियो कॉल पर ज़ोर देना ब्लैकमेल की शुरुआत है।"),
        choices: [
          { text: b("Decline and ignore the request.", "मना करूँ और रिक्वेस्ट अनदेखा करूँ।"), quality: "best", coach: b("Right. Never video-call strangers who contact you first.", "सही। जिसने पहले संपर्क किया उस अनजान से वीडियो कॉल कभी न करें।") },
          { text: b("Accept but keep my camera off.", "स्वीकार करूँ पर कैमरा बंद रखूँ।"), quality: "risky", coach: b("Risky. Your screen can still be recorded and used as a hook.", "जोखिम भरा। आपकी स्क्रीन भी रिकॉर्ड हो सकती है और फँसाने के काम आ सकती है।") },
          { text: b("Accept with the camera on.", "कैमरा चालू करके स्वीकार करूँ।"), quality: "bad", coach: b("Unsafe. Your face is now in a recording the scammer controls.", "असुरक्षित। आपका चेहरा अब ठग के नियंत्रण की रिकॉर्डिंग में है।") },
        ],
      },
      {
        says: [b("(After the call) I recorded everything. Pay Rs 25,000 or I will send this video to all your contacts and post it online.", "(कॉल के बाद) मैंने सब रिकॉर्ड कर लिया। Rs 25,000 दो वरना यह वीडियो आपके सभी कॉन्टैक्ट्स को भेजूँगी और ऑनलाइन डालूँगी।")],
        flag: b("Shame is the weapon. Paying never ends it; they come back for more.", "शर्म ही हथियार है। भुगतान से यह कभी नहीं रुकता; वे और पैसे माँगने लौटते हैं।"),
        choices: [
          { text: b("Do not pay. Save the chat and call 1930.", "पैसे न दूँ। चैट सहेजूँ और 1930 पर कॉल करूँ।"), quality: "best", coach: b("Right. You are the victim of a crime, not at fault. Reporting early protects you.", "सही। आप अपराध के शिकार हैं, दोषी नहीं। जल्दी रिपोर्ट आपकी रक्षा करती है।") },
          { text: b("Pay once to make it go away.", "एक बार देकर मामला ख़त्म करूँ।"), quality: "bad", coach: b("Unsafe. The demands almost never stop after one payment.", "असुरक्षित। एक भुगतान के बाद माँगें लगभग कभी नहीं रुकतीं।") },
          { text: b("Beg her to delete it.", "उससे वीडियो हटाने की विनती करूँ।"), quality: "bad", coach: b("Unsafe. Pleading shows she has power over you.", "असुरक्षित। विनती से दिखता है कि उसका आप पर बस चल रहा है।") },
        ],
      },
      {
        says: [b("A 'police officer' now calls: a complaint has been filed against you. Pay Rs 15,000 to close the case quietly.", "अब 'पुलिस अधिकारी' कॉल करता है: आपके ख़िलाफ़ शिकायत दर्ज है। मामला चुपचाप बंद करने के लिए Rs 15,000 दें।")],
        flag: b("The blackmailers now pose as police to squeeze more. No officer closes a case for cash.", "ब्लैकमेलर अब पुलिस बनकर और पैसे वसूलना चाहते हैं। कोई अधिकारी पैसे लेकर केस बंद नहीं करता।"),
        choices: [
          { text: b("Hang up, block, and report on cybercrime.gov.in.", "कॉल काटूँ, ब्लॉक करूँ और cybercrime.gov.in पर रिपोर्ट करूँ।"), quality: "best", coach: b("Right. Also tighten privacy settings and tell someone you trust.", "सही। प्राइवेसी सेटिंग भी कड़ी करें और किसी भरोसेमंद को बताएँ।") },
          { text: b("Pay to avoid a police case.", "पुलिस केस से बचने के लिए पैसे दूँ।"), quality: "bad", coach: b("Unsafe. Real police never collect money over a call.", "असुरक्षित। असली पुलिस कॉल पर पैसे नहीं लेती।") },
          { text: b("Ask which police station he is calling from.", "पूछूँ कि वह किस थाने से बोल रहा है।"), quality: "risky", coach: b("He will name one. Verify by visiting the station in person, not by phone.", "वह कोई नाम बता देगा। फ़ोन से नहीं, थाने जाकर पुष्टि करें।") },
        ],
      },
    ],
  },
];

export interface Level {
  min: number;
  name: Bi;
  emoji?: never;
}
/** Badge levels by Scam-Proof Score (0-100). */
export const LEVELS: Level[] = [
  { min: 90, name: b("Kavach Guardian", "कवच संरक्षक") },
  { min: 70, name: b("Scam Spotter", "ठगी पहचानने वाला") },
  { min: 40, name: b("Alert Learner", "सजग विद्यार्थी") },
  { min: 0, name: b("Beginner", "शुरुआती") },
];
export const levelFor = (score: number) => LEVELS.find((l) => score >= l.min)!;

export const maxPoints = (s: Scenario) => s.steps.length * POINTS.best;
