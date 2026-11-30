/* Tests for the QR / UPI scanner: decodes the committed sample images with jsQR, parses UPI intents and scores them. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { SEED_BLOCKLIST } from "../data/blocklist";
import { assessUpi, parseQr, sendExplanation, type UpiIntent } from "../lib/upi";

let n = 0;
const t = (name: string, fn: () => void) => {
  try {
    fn();
    n++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${(e as Error).stack}`);
    process.exit(1);
  }
};
const decode = (file: string) => {
  const png = PNG.sync.read(readFileSync(`public/qr-samples/${file}.png`));
  return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data ?? null;
};

t("the three sample images decode to their payloads", () => {
  assert.match(decode("scam-refund") ?? "", /^upi:\/\/pay\?pa=sbi\.refund\.desk@okaxis/);
  assert.match(decode("shop-chai") ?? "", /^upi:\/\/pay\?pa=demo\.chaiwala\.0000@ybl/);
  assert.match(decode("link-kyc") ?? "", /^https:\/\/sbi-kyc-update\.example-scam\.test/);
});
t("UPI intents are parsed into pa, pn, am, cu, tn and mode", () => {
  const p = parseQr("upi://pay?pa=a.b@ybl&pn=A%20B&am=10.50&cu=inr&tn=Hello%20there&mode=02") as UpiIntent;
  assert.deepEqual([p.kind, p.intent, p.pa, p.pn, p.am, p.cu, p.tn, p.mode], ["upi", "pay", "a.b@ybl", "A B", "10.50", "INR", "Hello there", "02"]);
  assert.equal(parseQr("https://example.com/x").kind, "url");
  assert.equal(parseQr("example.com/x").kind, "url");
  assert.equal(parseQr("WIFI:S:home;T:WPA;P:pw;;").kind, "other");
});
t("the scam sample is high risk with blocklist, amount, name/handle and note flags where they apply", () => {
  const p = parseQr(decode("scam-refund")!) as UpiIntent;
  const a = assessUpi(p, SEED_BLOCKLIST);
  assert.equal(a.level, "high");
  assert.equal(a.amount, 4999);
  const ids = a.flags.map((f) => f.id);
  for (const id of ["blocklist", "amount", "note_words"]) assert.ok(ids.includes(id as never), id);
});
t("the shop sample is low risk", () => assert.equal(assessUpi(parseQr(decode("shop-chai")!) as UpiIntent, SEED_BLOCKLIST).level, "low"));
t("payee name that does not match the handle is flagged", () => {
  const a = assessUpi(parseQr("upi://pay?pa=rk8812x@ybl&pn=State%20Bank%20Refund&cu=INR") as UpiIntent, []);
  assert.ok(a.flags.some((f) => f.id === "name_mismatch"));
});
t("collect and mandate intents are flagged", () => assert.ok(assessUpi(parseQr("upi://collect?pa=x.y@ybl&pn=X%20Y&am=500") as UpiIntent, []).flags.some((f) => f.id === "collect")));
t("the explanation says SEND, FROM your account, the payee and the receive rule, in English and Hindi", () => {
  const p = parseQr("upi://pay?pa=scam@fakebank&pn=Prize%20Desk&am=2500&cu=INR") as UpiIntent;
  const e = sendExplanation(p, 2500);
  assert.match(e.en, /SEND ₹2,500 FROM your account to Prize Desk \(scam@fakebank\)/);
  assert.match(e.en, /never need to scan or enter your PIN to RECEIVE money/);
  assert.match(e.hi, /₹2,500/);
  assert.match(e.hi, /PIN/);
});
console.log(`qr: ${n} tests passed`);
