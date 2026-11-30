/* Sanity checks on the labeled evaluation set. */
import { EVAL_CASES } from "../data/eval-cases";
import { playbook } from "../lib/data";

const fail = (m: string) => {
  console.error(`FAIL: ${m}`);
  process.exit(1);
};
const ids = new Set<string>();
for (const c of EVAL_CASES) {
  if (ids.has(c.id)) fail(`duplicate id ${c.id}`);
  ids.add(c.id);
  if (!c.basis || c.basis.length < 20) fail(`${c.id} has no basis`);
  if (!c.text.trim()) fail(`${c.id} has no text`);
  if (c.label === "scam" && !playbook.patterns.some((p) => p.id === c.type)) fail(`${c.id} has unknown type ${c.type}`);
  if (/\+91 ?[6-9]\d{4} ?\d{5}\b/.test(c.text)) fail(`${c.id} contains a dialable-looking number`);
}
const scams = EVAL_CASES.filter((c) => c.label === "scam");
const types = new Set(scams.map((c) => c.type));
const need = playbook.patterns.filter((p) => p.id !== "benign_bank_notice").length;
if (scams.length < 40) fail(`expected at least 40 scams, got ${scams.length}`);
if (EVAL_CASES.length - scams.length < 20) fail("expected at least 20 benign");
if (types.size < need) fail(`scam types covered ${types.size} of ${need}`);
const adv = EVAL_CASES.filter((c) => c.category === "adversarial");
if (adv.length < 8) fail(`expected at least 8 adversarial cases, got ${adv.length}`);
if (!adv.some((c) => c.label === "benign")) fail("adversarial group needs a benign look-alike");
console.log(`eval cases (${adv.length} adversarial): ${scams.length} scams across ${types.size} types, ${EVAL_CASES.length - scams.length} benign, all with a basis`);
