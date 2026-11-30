/**
 * Demo data: a seeded "community blocklist". Every identifier is fictional (reserved .example domains,
 * non-dialable 0xxxx numbers, invented UPI handles). Report counts are invented to show the network effect.
 */
export interface BlocklistEntry {
  value: string;
  type: "phone" | "upi" | "url";
  category: string;
  category_hi: string;
  reports: number;
  first_seen: string;
}

export const SEED_BLOCKLIST: BlocklistEntry[] = [
  { value: "+91 00000 55501", type: "phone", category: "Digital arrest (fake ED officer)", category_hi: "डिजिटल अरेस्ट (फ़र्ज़ी ED अधिकारी)", reports: 214, first_seen: "2026-09-02" },
  { value: "+91 00000 44420", type: "phone", category: "Courier-drugs call", category_hi: "कूरियर-ड्रग्स कॉल", reports: 167, first_seen: "2026-08-19" },
  { value: "+91 00000 77012", type: "phone", category: "Fake bank customer care", category_hi: "फ़र्ज़ी बैंक कस्टमर केयर", reports: 92, first_seen: "2026-10-05" },
  { value: "+91 00000 12345", type: "phone", category: "Task-job WhatsApp recruiter", category_hi: "टास्क-जॉब WhatsApp भर्ती", reports: 58, first_seen: "2026-10-21" },
  { value: "rbi.safe.account@ybl", type: "upi", category: "Fake 'RBI safe account'", category_hi: "फ़र्ज़ी 'RBI सेफ़ अकाउंट'", reports: 131, first_seen: "2026-09-11" },
  { value: "sbi.refund.desk@okaxis", type: "upi", category: "Refund scam", category_hi: "रिफ़ंड ठगी", reports: 77, first_seen: "2026-10-01" },
  { value: "lucky.draw.winner@paytm", type: "upi", category: "Lottery / prize collect request", category_hi: "लॉटरी / इनाम कलेक्ट रिक्वेस्ट", reports: 44, first_seen: "2026-10-14" },
  { value: "sbi-kyc-update.example.in", type: "url", category: "KYC phishing (SBI lookalike)", category_hi: "KYC फ़िशिंग (SBI जैसा)", reports: 305, first_seen: "2026-09-25" },
  { value: "bank-kyc-update.example.in", type: "url", category: "KYC phishing", category_hi: "KYC फ़िशिंग", reports: 188, first_seen: "2026-09-30" },
  { value: "india-post-redelivery.example.top", type: "url", category: "Fake parcel redelivery fee", category_hi: "फ़र्ज़ी पार्सल रीडिलीवरी शुल्क", reports: 121, first_seen: "2026-11-03" },
  { value: "incometax-refund-claim.example.xyz", type: "url", category: "Fake income-tax refund", category_hi: "फ़र्ज़ी इनकम-टैक्स रिफ़ंड", reports: 96, first_seen: "2026-11-08" },
  { value: "free-electricity-bill.example.com", type: "url", category: "Electricity disconnection scam", category_hi: "बिजली कनेक्शन कटने की ठगी", reports: 63, first_seen: "2026-10-27" },
];

/** Demo data: number series that community reports flag as mass-spam (prefix of the 10 national digits). */
export const SPAM_SERIES: { prefix: string; note: string; note_hi: string }[] = [
  { prefix: "00000", note: "Fictional series used by every Kavach demo sample and flagged in the demo community reports", note_hi: "काल्पनिक सीरीज़ जो हर कवच डेमो नमूने में है और डेमो सामुदायिक रिपोर्टों में चिह्नित है" },
  { prefix: "140", note: "140-series numbers are telemarketing lines and are often used for unsolicited sales and scam calls", note_hi: "140-सीरीज़ नंबर टेलीमार्केटिंग लाइनें हैं और अक्सर अनचाहे सेल्स व ठगी कॉल में इस्तेमाल होते हैं" },
];
