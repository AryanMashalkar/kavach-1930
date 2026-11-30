/**
 * Demo data for /pulse. Every number here is invented for the prototype to show what the network-effect
 * dashboard would look like with real traffic. None of it is a statistic about real incidents.
 */
export interface Bi {
  en: string;
  hi: string;
}
const b = (en: string, hi: string): Bi => ({ en, hi });

export const PULSE_UPDATED = "2026-11-28";

export interface Trend {
  id: string;
  name: Bi;
  reports: number;
  change: number;
  avgLossRs: number;
}
export const TRENDS: Trend[] = [
  { id: "digital_arrest", name: b("Digital arrest", "डिजिटल अरेस्ट"), reports: 4820, change: 18, avgLossRs: 410000 },
  { id: "kyc_update", name: b("KYC update link", "KYC अपडेट लिंक"), reports: 4110, change: 6, avgLossRs: 28000 },
  { id: "investment_group", name: b("Investment / stock-tip group", "निवेश / स्टॉक-टिप ग्रुप"), reports: 3560, change: 22, avgLossRs: 215000 },
  { id: "task_job", name: b("Task-job WhatsApp", "टास्क-जॉब WhatsApp"), reports: 2975, change: 31, avgLossRs: 46000 },
  { id: "upi_collect_qr", name: b("UPI collect / QR trick", "UPI कलेक्ट / QR चाल"), reports: 2680, change: -4, avgLossRs: 14000 },
  { id: "courier_drugs", name: b("Courier with drugs", "ड्रग्स वाला कूरियर"), reports: 2240, change: -9, avgLossRs: 185000 },
  { id: "fake_customer_care", name: b("Fake customer care", "फ़र्ज़ी कस्टमर केयर"), reports: 1890, change: 3, avgLossRs: 32000 },
  { id: "electricity_bill", name: b("Electricity bill cut-off", "बिजली बिल कटने की धमकी"), reports: 1420, change: 12, avgLossRs: 9000 },
];

export interface StateStat {
  code: string;
  name: string;
  col: number;
  row: number;
  /** Demo risk index 0-100 (scam reports per lakh population, scaled). */
  index: number;
  top: string;
}
/** Tile positions follow the rough geography of India (north at the top). Tile map, not to scale. */
export const STATES: StateStat[] = [
  { code: "JK", name: "Jammu and Kashmir", col: 2, row: 0, index: 28, top: "kyc_update" },
  { code: "LA", name: "Ladakh", col: 3, row: 0, index: 8, top: "kyc_update" },
  { code: "PB", name: "Punjab", col: 2, row: 1, index: 52, top: "investment_group" },
  { code: "HP", name: "Himachal Pradesh", col: 3, row: 1, index: 24, top: "kyc_update" },
  { code: "UK", name: "Uttarakhand", col: 4, row: 1, index: 34, top: "task_job" },
  { code: "CH", name: "Chandigarh", col: 1, row: 2, index: 71, top: "investment_group" },
  { code: "HR", name: "Haryana", col: 2, row: 2, index: 84, top: "digital_arrest" },
  { code: "DL", name: "Delhi", col: 3, row: 2, index: 96, top: "digital_arrest" },
  { code: "UP", name: "Uttar Pradesh", col: 4, row: 2, index: 66, top: "kyc_update" },
  { code: "BR", name: "Bihar", col: 5, row: 2, index: 44, top: "upi_collect_qr" },
  { code: "SK", name: "Sikkim", col: 6, row: 2, index: 12, top: "task_job" },
  { code: "AR", name: "Arunachal Pradesh", col: 8, row: 2, index: 9, top: "task_job" },
  { code: "RJ", name: "Rajasthan", col: 2, row: 3, index: 69, top: "upi_collect_qr" },
  { code: "MP", name: "Madhya Pradesh", col: 3, row: 3, index: 49, top: "kyc_update" },
  { code: "CG", name: "Chhattisgarh", col: 4, row: 3, index: 38, top: "task_job" },
  { code: "JH", name: "Jharkhand", col: 5, row: 3, index: 56, top: "kyc_update" },
  { code: "WB", name: "West Bengal", col: 6, row: 3, index: 58, top: "fake_customer_care" },
  { code: "AS", name: "Assam", col: 7, row: 3, index: 31, top: "task_job" },
  { code: "NL", name: "Nagaland", col: 8, row: 3, index: 7, top: "task_job" },
  { code: "GJ", name: "Gujarat", col: 1, row: 4, index: 73, top: "investment_group" },
  { code: "MH", name: "Maharashtra", col: 3, row: 4, index: 91, top: "investment_group" },
  { code: "TG", name: "Telangana", col: 4, row: 4, index: 88, top: "digital_arrest" },
  { code: "OD", name: "Odisha", col: 5, row: 4, index: 41, top: "electricity_bill" },
  { code: "ML", name: "Meghalaya", col: 7, row: 4, index: 10, top: "task_job" },
  { code: "MN", name: "Manipur", col: 8, row: 4, index: 6, top: "task_job" },
  { code: "DD", name: "Dadra, Nagar Haveli, Daman and Diu", col: 1, row: 5, index: 22, top: "kyc_update" },
  { code: "GA", name: "Goa", col: 2, row: 5, index: 47, top: "fake_customer_care" },
  { code: "KA", name: "Karnataka", col: 3, row: 5, index: 93, top: "digital_arrest" },
  { code: "AP", name: "Andhra Pradesh", col: 4, row: 5, index: 61, top: "investment_group" },
  { code: "TR", name: "Tripura", col: 7, row: 5, index: 11, top: "task_job" },
  { code: "MZ", name: "Mizoram", col: 8, row: 5, index: 5, top: "task_job" },
  { code: "LD", name: "Lakshadweep", col: 2, row: 6, index: 3, top: "kyc_update" },
  { code: "KL", name: "Kerala", col: 3, row: 6, index: 64, top: "task_job" },
  { code: "TN", name: "Tamil Nadu", col: 4, row: 6, index: 75, top: "electricity_bill" },
  { code: "PY", name: "Puducherry", col: 5, row: 6, index: 33, top: "kyc_update" },
  { code: "AN", name: "Andaman and Nicobar Islands", col: 7, row: 7, index: 4, top: "kyc_update" },
];

export const ALERT_OF_WEEK = {
  title: b("Fake 'e-challan' SMS with a payment link", "'ई-चालान' का नक़ली SMS और भुगतान लिंक"),
  body: b(
    "Messages claim you owe a traffic fine and push a link that imitates a government payment page. Reports jumped this week across Delhi, Maharashtra and Karnataka. Real e-challans are checked only on the official Parivahan site you open yourself.",
    "संदेश कहते हैं कि आप पर ट्रैफ़िक जुर्माना बाकी है और सरकारी भुगतान पेज जैसा लिंक भेजते हैं। इस हफ़्ते दिल्ली, महाराष्ट्र और कर्नाटक में रिपोर्टें बढ़ीं। असली ई-चालान सिर्फ़ आधिकारिक परिवहन साइट पर देखें, जिसे आप खुद खोलें।",
  ),
  reports: 1260,
  advice: b("Never pay a fine from an SMS link. Open the official site yourself.", "SMS के लिंक से जुर्माना कभी न भरें। आधिकारिक साइट खुद खोलें।"),
};

export interface NewPattern {
  id: string;
  firstSeen: string;
  title: Bi;
  marker: string;
  reports: number;
  severity: number;
}
export const NEW_PATTERNS: NewPattern[] = [
  { id: "np1", firstSeen: "2026-11-26", title: b("Fake e-challan payment link", "नक़ली ई-चालान भुगतान लिंक"), marker: "You have an unpaid traffic challan. Pay today to avoid court notice.", reports: 1260, severity: 3 },
  { id: "np2", firstSeen: "2026-11-22", title: b("'Digital arrest' with a fake court hearing on video", "वीडियो पर नक़ली अदालत सुनवाई वाला 'डिजिटल अरेस्ट'"), marker: "The judge will hear your case on this video call.", reports: 410, severity: 5 },
  { id: "np3", firstSeen: "2026-11-19", title: b("Cloned-voice 'relative in trouble' call", "क्लोन आवाज़ में 'रिश्तेदार मुसीबत में' कॉल"), marker: "It is me, I had an accident, send money to this number now.", reports: 188, severity: 4 },
  { id: "np4", firstSeen: "2026-11-14", title: b("Fake pension life-certificate update", "नक़ली पेंशन जीवन-प्रमाण अपडेट"), marker: "Your pension will stop. Update your life certificate with this link.", reports: 342, severity: 3 },
  { id: "np5", firstSeen: "2026-11-09", title: b("Festival-sale 'gift voucher' QR", "त्योहार सेल का 'गिफ़्ट वाउचर' QR"), marker: "Scan this QR to receive your Diwali cashback.", reports: 605, severity: 3 },
];
