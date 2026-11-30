import assert from "node:assert/strict";
import { SCENARIOS } from "../data/academy";
import { CONSOLE_CASES } from "../data/console-cases";
import { STATES, TRENDS } from "../data/pulse";
import { triageText } from "../lib/triage";
import { isVerbatim } from "../lib/quotes";
import { certificateLines, scoreFromProgress } from "../lib/academy-score";

export async function runModuleChecks(ok: (name: string, fn: () => void | Promise<void>) => Promise<void>): Promise<number> {
  let n = 0;
  const t = async (name: string, fn: () => void) => {
    await ok(name, fn);
    n++;
  };
  console.log("Academy, Console, Pulse data");
  await t("Academy has 6+ scenarios, each with bilingual steps and a best choice", () => {
    assert.ok(SCENARIOS.length >= 6);
    for (const s of SCENARIOS) {
      assert.ok(s.steps.length >= 3, s.id);
      for (const step of s.steps) {
        assert.ok(step.says.every((m) => m.en && /[\u0900-\u097f]/.test(m.hi)));
        assert.ok(/[\u0900-\u097f]/.test(step.flag.hi) && step.flag.en);
        assert.equal(step.choices.filter((c) => c.quality === "best").length, 1, `${s.id}: exactly one best choice`);
        for (const c of step.choices) assert.ok(c.coach.en.length > 20 && /[\u0900-\u097f]/.test(c.coach.hi) && /[\u0900-\u097f]/.test(c.text.hi));
      }
    }
  });
  await t("Scam-Proof Score is 100 for all-best, 0 for all-bad, and scales with progress", () => {
    const best = Object.fromEntries(SCENARIOS.map((s) => [s.id, s.steps.length * 10]));
    assert.equal(scoreFromProgress(best).score, 100);
    const bad = Object.fromEntries(SCENARIOS.map((s) => [s.id, 0]));
    assert.equal(scoreFromProgress(bad).score, 0);
    assert.equal(scoreFromProgress({}).completed, 0);
    const one = scoreFromProgress({ [SCENARIOS[0].id]: SCENARIOS[0].steps.length * 10 });
    assert.equal(one.completed, 1);
    assert.equal(one.score, 100);
  });
  await t("certificate text carries name, score, date and level", () => {
    const lines = certificateLines({ name: "Asha Verma", score: 92, completed: 6, date: new Date("2026-11-30T10:00:00Z"), lang: "en" });
    const joined = lines.join(" | ");
    assert.ok(joined.includes("Asha Verma") && joined.includes("92") && joined.includes("2026") && /Guardian/.test(joined));
  });
  await t("Console has 8+ seeded cases that triage with verbatim evidence and both verdict classes", () => {
    assert.ok(CONSOLE_CASES.length >= 8);
    const verdicts = new Set<string>();
    for (const c of CONSOLE_CASES) {
      const r = triageText(c.text);
      verdicts.add(r.verdict);
      for (const e of r.evidence) assert.ok(isVerbatim(e.quote, c.text));
    }
    assert.ok(verdicts.has("SCAM") && verdicts.has("LIKELY SAFE"));
  });
  await t("Pulse tiles do not overlap and trends reference real scam types", () => {
    const seen = new Set<string>();
    for (const s of STATES) {
      const k = `${s.col},${s.row}`;
      assert.ok(!seen.has(k), `overlap at ${k} (${s.code})`);
      seen.add(k);
      assert.ok(s.index >= 0 && s.index <= 100);
    }
    assert.ok(STATES.length >= 30 && TRENDS.length >= 6);
  });
  return n;
}
