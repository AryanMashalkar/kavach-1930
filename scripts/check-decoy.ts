/* Tests: decoy identifier extraction, reply safety filter, offline decoy. */
import { DEMO_SCRIPT } from "../data/decoy-demo";
import { checkDecoyReply } from "../lib/decoy/safety";
import { offlineDecoyTurn } from "../lib/decoy/offline";
import { extractIdentifiers, verifyIdentifiers, mergeIdentifiers, type IdType } from "../lib/decoy/extract";

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
};
const eq = (a: unknown, b: unknown, m: string) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`FAIL ${m}: got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);
};
const vals = (t: string, type: IdType) => extractIdentifiers(t).filter((i) => i.type === type).map((i) => i.value);

test("UPI ids, not emails", () => {
  eq(vals("Pay Rs 5000 to clearance@fakebank now.", "upi"), ["clearance@fakebank"], "upi");
  eq(vals("mail me at raj.k@gmail.com", "upi"), [], "email is not upi");
  eq(vals("send to scam.help@fakebank.", "upi"), ["scam.help@fakebank"], "trailing dot");
});
test("phones: +91 fictional and plain 10 digit", () => {
  eq(vals("Call back on +91 01234 56789 immediately", "phone"), ["+91 0123456789"], "fictional");
  eq(vals("whatsapp 9876543210 ya 98765-43211", "phone"), ["9876543210", "9876543211"], "plain");
});
test("accounts and IFSC are not read as phones", () => {
  const ids = extractIdentifiers("Account number 000123456789 IFSC FAKE0001234 pe bhejo");
  eq(ids.filter((i) => i.type === "account").map((i) => i.value), ["000123456789"], "account");
  eq(ids.filter((i) => i.type === "ifsc").map((i) => i.value), ["FAKE0001234"], "ifsc");
  eq(ids.filter((i) => i.type === "phone").length, 0, "no phone");
});
test("urls with scheme and bare domains; host of url not a UPI", () => {
  eq(vals("Open https://cbi-clearance.fake-gov.in/pay?id=7 to verify.", "url"), ["https://cbi-clearance.fake-gov.in/pay?id=7"], "scheme url");
  eq(vals("visit fake-gov.in/verify today", "url"), ["fake-gov.in/verify"], "bare");
  eq(vals("Download kyc-update.apk", "app"), ["kyc-update.apk"], "apk");
});
test("remote apps, officer name and officer id", () => {
  eq(vals("Install AnyDesk and tell me the code", "app"), ["AnyDesk"], "app");
  eq(vals("I am Inspector Vikram Rathore from cyber branch", "officer_name"), ["Inspector Vikram Rathore"], "name");
  eq(vals("My officer ID is MH-4821 and badge no 99231", "officer_id"), ["MH-4821", "99231"], "ids");
});
test("benign text yields nothing", () => {
  eq(extractIdentifiers("Beta, kal shaam ko aana, chai peete hain. Paise ki baat nahi hai."), [], "none");
});
test("verifyIdentifiers drops invented values; mergeIdentifiers dedupes", () => {
  const scam = "pay to clearance@fakebank or call +91 01234 56789";
  const kept = verifyIdentifiers(
    [
      { type: "upi", value: "clearance@fakebank" },
      { type: "upi", value: "invented@fakebank" },
      { type: "phone", value: "+91 01234 56789" },
    ],
    scam,
  );
  eq(kept.map((k) => k.value), ["clearance@fakebank", "+91 01234 56789"], "verified");
  eq(mergeIdentifiers(kept, [{ type: "upi", value: "Clearance@fakebank" }]).length, 2, "dedupe");
  eq(mergeIdentifiers([{ type: "officer_name", value: "Inspector Rathore" }], [{ type: "officer_name", value: "Rathore" }]).length, 1, "name subset");
});

test("safety filter blocks digits, threats, secrets and links", () => {
  for (const bad of ["My OTP is 482913 beta", "Main police ko bata dungi", "Mera number 9876543210 hai beta", "Yahan bhejo https://x.in", "Paise bhej dungi Rs 5000 abhi", "Main tumhe jail bhijwa dungi beta"]) {
    if (checkDecoyReply(bad).ok) throw new Error(`should block: ${bad}`);
  }
  if (!checkDecoyReply("Haan beta, thoda dheere bolo, mera chashma nahi mil raha.").ok) throw new Error("should allow a harmless stall");
});
test("every scripted decoy line passes the safety filter and the script reveals every identifier type", () => {
  for (const t of DEMO_SCRIPT) if (!checkDecoyReply(t.decoy).ok) throw new Error(`unsafe demo line: ${t.decoy}`);
  const types = new Set(extractIdentifiers(DEMO_SCRIPT.map((t) => t.scammer)).map((i) => i.type));
  for (const need of ["officer_name", "officer_id", "phone", "url", "app", "upi", "account", "ifsc"]) if (!types.has(need as never)) throw new Error(`demo never reveals ${need}`);
});
test("offline decoy: safe, asks for missing identifiers, never shares data", () => {
  const msgs = [{ from: "scammer" as const, text: "Pay Rs 5000 now or you will be arrested. This is the CBI." }];
  const t1 = offlineDecoyTurn(msgs);
  if (!checkDecoyReply(t1.reply_hi_en).ok) throw new Error(`unsafe offline reply: ${t1.reply_hi_en}`);
  if (t1.stall_tactic !== "ask_identity") throw new Error(`expected identity ask first, got ${t1.stall_tactic}`);
  for (let i = 0; i < 12; i++) {
    const r = offlineDecoyTurn([...msgs, ...Array.from({ length: i }, () => [{ from: "decoy" as const, text: "ok" }, { from: "scammer" as const, text: "otp bhejo, pay fee now, video call" }]).flat()]);
    if (!checkDecoyReply(r.reply_hi_en).ok) throw new Error(`unsafe offline reply at turn ${i}: ${r.reply_hi_en}`);
  }
});

console.log(`decoy extract: ${passed} passed`);
