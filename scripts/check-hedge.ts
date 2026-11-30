/* Tests for the hedged model race. */
import { runHedged } from "../lib/providers/gemini-core";

let passed = 0;
async function test(name: string, fn: () => Promise<void>) {
  await fn();
  passed++;
  console.log(`  ok  ${name}`);
}
const assert = (c: unknown, m: string) => {
  if (!c) throw new Error(`FAIL: ${m}`);
};
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((res, rej) => {
    const t = setTimeout(res, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), rej(new Error("aborted"))));
  });
const budget = (ms = 5000) => Date.now() + ms;

async function main() {
  await test("fast primary wins and the backup never starts", async () => {
    const started: string[] = [];
    const r = await runHedged(["a-fast", "b-fast"], budget(), "T", async (a) => (started.push(a.model), a.model), { hedgeMs: 200, capMs: 2000 });
    await wait(300, new AbortController().signal);
    assert(r.model === "a-fast" && started.length === 1, "only primary started");
  });

  await test("slow primary is hedged and the faster backup wins; loser aborted", async () => {
    let loserAborted = false;
    const t0 = Date.now();
    const r = await runHedged(
      ["a-slow", "b-quick"],
      budget(),
      "T",
      async (a) => {
        if (a.model === "a-slow") {
          try {
            await wait(3000, a.signal);
          } catch (e) {
            loserAborted = true;
            throw e;
          }
          return "slow";
        }
        await wait(100, a.signal);
        return "quick";
      },
      { hedgeMs: 150, capMs: 4000 },
    );
    assert(r.value === "quick" && r.model === "b-quick", "backup wins");
    assert(Date.now() - t0 < 1000, "returned in about hedge + backup time");
    await wait(50, new AbortController().signal);
    assert(loserAborted, "loser aborted");
  });

  await test("primary that answers just after the hedge still wins if first", async () => {
    const r = await runHedged(
      ["a-mid", "b-late"],
      budget(),
      "T",
      async (a) => (await wait(a.model === "a-mid" ? 250 : 600, a.signal), a.model),
      { hedgeMs: 150, capMs: 4000 },
    );
    assert(r.model === "a-mid", "primary wins");
  });

  await test("progress() cancels the hedge", async () => {
    const started: string[] = [];
    const r = await runHedged(
      ["a-stream", "b-never"],
      budget(),
      "T",
      async (a) => {
        started.push(a.model);
        await wait(50, a.signal);
        a.progress();
        await wait(400, a.signal);
        return a.model;
      },
      { hedgeMs: 200, capMs: 4000 },
    );
    assert(r.model === "a-stream" && started.length === 1, "no hedge after first token");
  });

  await test("failing primary falls through immediately; invalid results are not accepted", async () => {
    const t0 = Date.now();
    const r = await runHedged(
      ["a-bad", "b-ok"],
      budget(),
      "T",
      async (a) => {
        if (a.model === "a-bad") throw new Error("Guard: malformed response");
        return "ok";
      },
      { hedgeMs: 2000, capMs: 4000 },
    );
    assert(r.model === "b-ok" && Date.now() - t0 < 500, "fell through without waiting for hedge");
  });

  await test("all attempts fail: rejects with the last error", async () => {
    let err = "";
    try {
      await runHedged(["a-x", "b-x"], budget(), "T", async () => Promise.reject(new Error("boom 503")), { hedgeMs: 100, capMs: 1000 });
    } catch (e) {
      err = (e as Error).message;
    }
    assert(/boom/.test(err), "rejects");
  });

  await test("per-attempt cap aborts a hung model and the backup answers", async () => {
    const r = await runHedged(["a-hang", "b-ok"], budget(), "T", async (a) => (a.model === "a-hang" ? (await wait(9000, a.signal), "x") : "y"), { hedgeMs: 5000, capMs: 300 });
    assert(r.value === "y", "backup answered after cap");
  });

  await test("total budget bounds the race", async () => {
    const t0 = Date.now();
    let err = "";
    try {
      await runHedged(["a-h", "b-h"], budget(600), "T", async (a) => (await wait(9000, a.signal), "x"), { hedgeMs: 100, capMs: 9000 });
    } catch (e) {
      err = (e as Error).message;
    }
    assert(err !== "" && Date.now() - t0 < 1500, "budget enforced");
  });

  console.log(`hedge: ${passed} passed`);
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
