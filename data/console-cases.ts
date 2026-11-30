/**
 * Demo data for /console: fictional flagged calls and messages a bank's fraud team might receive.
 * All names, numbers and links are invented (non-dialable 0xxxx numbers, reserved .example domains).
 */
export interface ConsoleCase {
  id: string;
  channel: "Call transcript" | "SMS" | "WhatsApp" | "Email";
  received: string;
  customer: string;
  title: string;
  text: string;
}

export const CONSOLE_CASES: ConsoleCase[] = [
  {
    id: "KC-1001", channel: "Call transcript", received: "2026-11-29T09:12:00+05:30", customer: "Customer A. Sharma (fictional)", title: "Customer called after an 'officer' demanded a safe-account transfer",
    text: `[00:01] Caller: This is Inspector Rao from the CBI cyber cell. You are under digital arrest. Do not disconnect the video call.
[00:12] Caller: Do not tell anyone, not even your family, or you will be arrested immediately.
[00:25] Caller: To prove your innocence, transfer your savings to the RBI safe account for verification.`,
  },
  {
    id: "KC-1002", channel: "SMS", received: "2026-11-29T09:40:00+05:30", customer: "Customer R. Menon (fictional)", title: "KYC link SMS forwarded by customer",
    text: `Dear customer, your account will be blocked today. Update KYC immediately: click the link http://sbi-kyc-update.example.in/verify to avoid suspension.`,
  },
  {
    id: "KC-1003", channel: "Call transcript", received: "2026-11-29T10:05:00+05:30", customer: "Customer P. Iyer (fictional)", title: "Courier-parcel customs threat",
    text: `[00:01] Caller: This is the customs department. A parcel in your name was seized at the airport with drugs and fake passports.
[00:14] Caller: Press 1 to talk to the customs officer. Otherwise the case will be transferred to the police and you will be arrested today.`,
  },
  {
    id: "KC-1004", channel: "WhatsApp", received: "2026-11-29T10:31:00+05:30", customer: "Customer S. Khan (fictional)", title: "Task-job prepaid deposit chat",
    text: `Recruiter: Part-time job, like videos and earn Rs 3,000 daily. Join the Telegram group for premium tasks.
Recruiter: Today's task needs a prepaid deposit of Rs 10,000 and you will get Rs 14,000 back in 20 minutes. Do not tell anyone.`,
  },
  {
    id: "KC-1005", channel: "Call transcript", received: "2026-11-29T11:02:00+05:30", customer: "Customer D. Joshi (fictional)", title: "Genuine card alert call from the bank",
    text: `[00:01] Agent: Good morning, this is a service call from your bank's card team. We noticed a Rs 4,500 purchase at a retail store and just wanted to confirm it was you.
[00:09] Customer: Yes, that was me.
[00:12] Agent: Thank you. For your information, no action is required. We will never ask for your OTP or PIN. You can also visit your nearest branch or use the official app for any query.`,
  },
  {
    id: "KC-1006", channel: "WhatsApp", received: "2026-11-29T11:30:00+05:30", customer: "Customer V. Rao (fictional)", title: "Stock-tip group promising guaranteed returns",
    text: `Admin: Welcome to the VIP group. Our expert gives guaranteed returns of 300 percent in 10 days with insider IPO allotment tips.
Admin: Limited seats. Transfer Rs 50,000 as minimum deposit to open your institutional account today.`,
  },
  {
    id: "KC-1007", channel: "SMS", received: "2026-11-29T12:10:00+05:30", customer: "Customer N. Das (fictional)", title: "Electricity disconnection warning",
    text: `Your electricity connection will be disconnected tonight at 9:30 PM because the previous month bill was not updated. Call the officer on +91 00000 31422 immediately.`,
  },
  {
    id: "KC-1008", channel: "SMS", received: "2026-11-29T12:44:00+05:30", customer: "Customer L. Gupta (fictional)", title: "Routine delivery update",
    text: `Your order from the online store is out for delivery today and will reach you between 4 PM and 7 PM. Track it in the official app. No action is required.`,
  },
  {
    id: "KC-1009", channel: "Call transcript", received: "2026-11-29T13:20:00+05:30", customer: "Customer T. Nair (fictional)", title: "Fake customer-care refund call",
    text: `[00:01] Caller: I am calling from the bank customer care. A refund of Rs 8,000 is pending in your account.
[00:10] Caller: Please install AnyDesk for a screen share and read me the OTP right now so that we can process the refund.`,
  },
  {
    id: "KC-1010", channel: "Call transcript", received: "2026-11-29T14:05:00+05:30", customer: "Customer M. Bose (fictional)", title: "SIM disconnection threat in TRAI's name",
    text: `[00:01] Automated voice: This is a message from TRAI. Your number will be disconnected in two hours because of illegal activity registered on your SIM.
[00:09] Automated voice: Press 9 to speak to a TRAI officer immediately.`,
  },
  {
    id: "KC-1011", channel: "WhatsApp", received: "2026-11-29T14:41:00+05:30", customer: "Customer K. Pillai (fictional)", title: "Friend asking about a family function",
    text: `Cousin: Hi! Are you coming for the family function on Sunday? Mom says lunch at 1. Let me know how many people so we can plan.`,
  },
  {
    id: "KC-1012", channel: "SMS", received: "2026-11-29T15:10:00+05:30", customer: "Customer H. Reddy (fictional)", title: "Second KYC link SMS, same site as KC-1002",
    text: `Dear customer, your SBI KYC has expired and your account will be blocked tonight. Update KYC immediately at http://sbi-kyc-update.example.in/verify?ref=7 or pay a verification fee of Rs 1,000 to sbi.kyc.helpdesk@fakebank.`,
  },
  {
    id: "KC-1013", channel: "WhatsApp", received: "2026-11-29T15:48:00+05:30", customer: "Customer G. Fernandes (fictional)", title: "KYC 'officer' on WhatsApp pushes the same link and UPI ID",
    text: `Officer: Your account will be suspended. Complete KYC at http://sbi-kyc-update.example.in/verify and, if the page fails, send Rs 5,000 to sbi.kyc.helpdesk@fakebank to keep the account active.
Officer: Call me on +91 00000 77012 if you have doubts. Do not tell anyone.`,
  },
  {
    id: "KC-1014", channel: "Call transcript", received: "2026-11-29T16:20:00+05:30", customer: "Customer B. Kulkarni (fictional)", title: "Refund call: AnyDesk and a refund UPI ID",
    text: `[00:01] Caller: This is customer care. A refund of Rs 12,000 is pending in your account.
[00:09] Caller: Install AnyDesk for a screen share. Then send Rs 1 to refund.desk@fakebank to verify and I will credit the refund.`,
  },
  {
    id: "KC-1015", channel: "Call transcript", received: "2026-11-29T16:55:00+05:30", customer: "Customer J. Thomas (fictional)", title: "Another refund call, same AnyDesk and UPI ID",
    text: `[00:01] Caller: Sir, a refund of Rs 7,500 is pending from your bank. Open your banking app and install AnyDesk so I can help with the screen share.
[00:12] Caller: Please verify by sending Rs 1 to refund.desk@fakebank. Read me the OTP right now.`,
  },
  {
    id: "KC-1016", channel: "SMS", received: "2026-11-29T17:30:00+05:30", customer: "Customer F. Ali (fictional)", title: "Second electricity disconnection SMS, same officer number as KC-1007",
    text: `Your electricity connection will be disconnected tonight because the previous month bill was not updated (Rs 1,860 pending). Call the officer on +91 00000 31422 immediately.`,
  },
];
