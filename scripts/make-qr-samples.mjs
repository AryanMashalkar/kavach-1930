// Generates the three fictional sample QR images used by /qr (committed to public/qr-samples). Run: node scripts/make-qr-samples.mjs
import QRCode from "qrcode";
import { mkdirSync } from "node:fs";

const samples = {
  "scam-refund": "upi://pay?pa=sbi.refund.desk@okaxis&pn=SBI%20Refund%20Desk&am=4999&cu=INR&tn=KYC%20refund%20claim",
  "shop-chai": "upi://pay?pa=demo.chaiwala.0000@ybl&pn=Demo%20Chai%20Stall&cu=INR&tn=Tea",
  "link-kyc": "https://sbi-kyc-update.example-scam.test/login",
};
mkdirSync("public/qr-samples", { recursive: true });
for (const [name, text] of Object.entries(samples)) {
  await QRCode.toFile(`public/qr-samples/${name}.png`, text, { width: 360, margin: 3, errorCorrectionLevel: "M" });
  console.log("wrote", name);
}
