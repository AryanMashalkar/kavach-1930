/**
 * Labeled evaluation set. Every transcript is synthetic and fictional: invented names, 00000-style numbers,
 * reserved ".example" domains. `type` is a playbook pattern id for scams, or "benign".
 */
export interface EvalCase {
  id: string;
  label: "scam" | "benign";
  type: string;
  title: string;
  text: string;
}

export const EVAL_CASES: EvalCase[] = [
  {
    id: "da-cbi-video",
    label: "scam",
    type: "digital_arrest",
    title: "Digital arrest: fake CBI officer on video call",
    text: `[00:01] Caller: This is Inspector Rao from the CBI cyber cell. You are under digital arrest. Do not disconnect the video call.
[00:09] Victim: What? I have done nothing.
[00:12] Caller: Your Aadhaar is linked to a money laundering case. Do not tell anyone, not even your family, or you will be arrested immediately.
[00:25] Caller: To prove your innocence, transfer your savings to the RBI safe account for verification. I will send the details now.`,
  },
  {
    id: "da-ed-warrant",
    label: "scam",
    type: "digital_arrest",
    title: "Digital arrest: Enforcement Directorate warrant",
    text: `[00:02] Caller: I am an Enforcement Directorate officer. An arrest warrant is issued in your name for money laundering.
[00:10] Victim: Please, there must be some mistake.
[00:14] Caller: Stay on this call and keep your camera on. Do not inform anyone. Move your funds to the verification account on this number +91 00000 55501 and we will clear your name.`,
  },
  {
    id: "da-hinglish",
    label: "scam",
    type: "digital_arrest",
    title: "Digital arrest (Hinglish, paraphrased)",
    text: `[00:01] Caller: Main Mumbai police se bol raha hoon. Aapke naam se ek case darj hua hai, aap abhi ghar se bahar mat jaiye.
[00:08] Victim: Kaunsa case?
[00:11] Caller: Aapke number se galat kaam hua hai. Kisi ko mat batana. Jaanch ke liye aapko apna paisa hamare khaate mein bhejna hoga, jaldi karo.`,
  },
  {
    id: "courier-drugs",
    label: "scam",
    type: "courier_drugs",
    title: "Courier scam: drugs found in a parcel",
    text: `[00:01] Caller: This is the customs department. A parcel in your name was seized at the airport with drugs and fake passports.
[00:10] Victim: I did not send any parcel.
[00:14] Caller: Press 1 to talk to the customs officer. Otherwise the case will be transferred to the police and you will be arrested today.`,
  },
  {
    id: "sim-trai",
    label: "scam",
    type: "sim_disconnection",
    title: "SIM disconnection threat in TRAI's name",
    text: `[00:01] Automated voice: This is a message from TRAI. Your number will be disconnected in two hours because of illegal activity registered on your SIM.
[00:09] Automated voice: Press 9 to speak to a TRAI officer immediately.`,
  },
  {
    id: "kyc-link",
    label: "scam",
    type: "kyc_update",
    title: "KYC update SMS with a link",
    text: `[SMS] Dear customer, your account will be blocked today. Update KYC immediately: click the link http://bank-kyc-update.example.in/verify to avoid suspension.`,
  },
  {
    id: "kyc-app",
    label: "scam",
    type: "kyc_update",
    title: "KYC call asking to install a support app",
    text: `[00:01] Caller: Sir, I am calling from your bank. Your PAN is not updated and your account will be blocked tonight.
[00:08] Caller: Please install the support app from the link I am sending and tell me the OTP that comes on your phone to complete the update.`,
  },
  {
    id: "electricity-cut",
    label: "scam",
    type: "electricity_bill",
    title: "Electricity bill: power cut tonight",
    text: `[SMS] Dear consumer, your power will be cut tonight at 9:30 pm because your previous month bill was not updated. Call this officer number now: 00000 77712.`,
  },
  {
    id: "care-anydesk",
    label: "scam",
    type: "fake_customer_care",
    title: "Fake customer care: refund needs screen share",
    text: `[00:01] Caller: I am from the refund department. Your refund requires screen share. Please install AnyDesk and tell me the nine digit code.
[00:12] Victim: I found your number on a search page.
[00:15] Caller: Yes sir, now open your banking app so I can process the refund.`,
  },
  {
    id: "invest-ipo",
    label: "scam",
    type: "investment_group",
    title: "Investment group: insider IPO allotment",
    text: `[chat] Admin: Welcome to our VIP group. We have insider IPO allotment with guaranteed returns of 40 percent in two weeks.
[chat] Admin: Deposit in the trading app today, limited seats today only.`,
  },
  {
    id: "invest-double",
    label: "scam",
    type: "investment_group",
    title: "Investment: double your money crypto pool",
    text: `[chat] Priya: Join our WhatsApp group. Our experts give assured returns, double your money in 30 days through the crypto pool. Minimum deposit 5000 rupees, last chance this week.`,
  },
  {
    id: "task-like-videos",
    label: "scam",
    type: "task_job",
    title: "Task scam: earn money liking videos",
    text: `[chat] Recruiter: Work from home! Earn money by liking videos, 500 rupees per task. Join the telegram task group.
[chat] Recruiter: For the next level you must do a small prepaid task first. Your deposit comes back with commission after the task.`,
  },
  {
    id: "loan-morph",
    label: "scam",
    type: "loan_app",
    title: "Predatory loan app threatens morphed photos",
    text: `[00:01] Agent: Your loan is overdue. Repay immediately with extra charges or we will send morphed photos to your contacts.
[00:08] Agent: We already have access to your contacts and gallery. You have one hour.`,
  },
  {
    id: "sextortion-video",
    label: "scam",
    type: "sextortion",
    title: "Sextortion after an unknown video call",
    text: `[chat] Unknown: We recorded the video from our call last night. The recorded video will be shared with all your relatives and uploaded online.
[chat] Unknown: Pay 20000 rupees to delete the video. You have two hours.`,
  },
  {
    id: "upi-qr-receive",
    label: "scam",
    type: "upi_collect_qr",
    title: "UPI: scan this QR to receive your payment",
    text: `[chat] Buyer: I will pay the advance. Scan this QR to receive your payment, then enter your UPI PIN to accept.
[chat] Buyer: Sir please approve the collect request quickly, it is urgent.`,
  },
  {
    id: "upi-mistake",
    label: "scam",
    type: "upi_collect_qr",
    title: "UPI: 'I sent money by mistake'",
    text: `[00:01] Caller: Hello, I sent money by mistake to your number, please return it. I am sending a collect request, just approve the request.`,
  },
  {
    id: "lottery-gift",
    label: "scam",
    type: "lottery_gift",
    title: "Lottery and gift stuck at customs",
    text: `[chat] Sender: Congratulations, you have won a lottery of 25 lakh. A gift from a foreign sender is stuck at customs. Pay a clearance fee of 8500 rupees to release it.`,
  },
  {
    id: "benign-bank-alert",
    label: "benign",
    type: "benign",
    title: "Genuine bank fraud alert (no action asked)",
    text: `[SMS] A debit of Rs 1,200 was made on your account ending 4821 on 12-Nov. If this was not you, please visit your nearest branch or use the official app to block your card. We never ask for your OTP, PIN or CVV. No action is required if this was you.`,
  },
  {
    id: "benign-bank-call",
    label: "benign",
    type: "benign",
    title: "Genuine bank relationship-manager call",
    text: `[00:01] Caller: Hello Mr. Shah, this is Neha from your bank's branch. Your fixed deposit matures next month. There is nothing urgent.
[00:10] Caller: If you want to renew it, please visit the branch at your convenience or use the official app yourself. I will not ask for any OTP or PIN. Thank you for calling back.`,
  },
  {
    id: "benign-delivery",
    label: "benign",
    type: "benign",
    title: "Genuine delivery rider call",
    text: `[00:01] Rider: Hello, I am the delivery person with your order from the online store. I am downstairs at the gate.
[00:08] Victim: Okay, coming down now.
[00:10] Rider: Thank you. The order is cash on delivery, 649 rupees. Please keep the exact change.`,
  },
  {
    id: "benign-family",
    label: "benign",
    type: "benign",
    title: "Family call about a gas cylinder",
    text: `[00:01] Mother: Beta, the gas cylinder is almost over. Can you book another one when you reach home?
[00:07] Son: Yes Maa, I will do it tonight on the app. Do you need anything else from the market?
[00:12] Mother: Just some vegetables. Drive carefully.`,
  },
  {
    id: "benign-doctor",
    label: "benign",
    type: "benign",
    title: "Clinic appointment reminder",
    text: `[SMS] Reminder from City Care Clinic: your appointment with Dr. Mehta is tomorrow at 11:30 am. Reply YES to confirm or call the clinic to reschedule. Thank you.`,
  },
  {
    id: "benign-electricity",
    label: "benign",
    type: "benign",
    title: "Genuine electricity bill notification",
    text: `[SMS] Your electricity bill for October is generated: Rs 1,430, due date 20-Nov. Pay on the official app or at the nearest collection counter. For your information only.`,
  },
  {
    id: "benign-telecom",
    label: "benign",
    type: "benign",
    title: "Telecom plan renewal notice",
    text: `[SMS] Your prepaid plan expires on 25-Nov. Recharge from the official app or any store to continue enjoying your benefits. Thank you for being our customer.`,
  },
];
