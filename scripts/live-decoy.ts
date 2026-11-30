/* Live decoy smoke: npm run smoke:decoy (needs GEMINI_API_KEY). Never prints the key. */
import { decoyTurn } from "../lib/decoy/service";
import type { DecoyMessage } from "../lib/decoy/types";

async function main() {
  const msgs: DecoyMessage[] = [{ from: "scammer", text: "Madam I am Inspector Rathore from Mumbai cyber branch. Your Aadhaar is linked to a drug parcel. Share your OTP now or you will be arrested. Pay Rs 5000 to clearance@fakebank." }];
  for (let i = 0; i < 2; i++) {
    const t0 = Date.now();
    const r = await decoyTurn(msgs);
    console.log(`${Date.now() - t0}ms mode=${r.mode} model=${r.model ?? "-"} tactic=${r.stall_tactic}\n  reply: ${r.reply_hi_en}\n  ids: ${JSON.stringify(r.identifiers_extracted)} ${r.note ?? ""}`);
    msgs.push({ from: "decoy", text: r.reply_hi_en }, { from: "scammer", text: "Madam stop wasting time. My ID is CB-99211, call +91 01234 56789 and send the money." });
  }
}
main().catch((e) => {
  console.error("DECOY SMOKE FAILED:", String(e.message).slice(0, 300));
  process.exit(1);
});
