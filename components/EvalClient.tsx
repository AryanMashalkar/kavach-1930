"use client";

import { useState } from "react";
import { useL } from "./useL";

interface CaseRow {
  id: string;
  title: string;
  label: "scam" | "benign";
  expected_type: string;
  verdict: string | null;
  score: number | null;
  predicted_pattern: string | null;
  correct: boolean | null;
  pattern_correct: boolean | null;
  evidence: string[];
  error?: string;
}
interface Results {
  mode: "offline" | "live";
  mode_label: string;
  generated_at: string;
  cases_total: number;
  cases_scored: number;
  cases_errored: number;
  positive_definition: string;
  metrics: { accuracy: number | null; precision: number | null; recall: number | null; false_positive_rate: number | null; pattern_accuracy: number | null };
  confusion: { tp: number; fn: number; fp: number; tn: number };
  adversarial?: { total: number; scored: number; correct: number; accuracy: number | null; scams_caught: number; scams_total: number; false_alarms: number };
  cases: CaseRow[];
}

const pct = (n: number | null) => (n === null ? "n/a" : `${(n * 100).toFixed(1)}%`);

export interface CaseMeta {
  id: string;
  title: string;
  label: "scam" | "benign";
  type: string;
  basis: string;
  text: string;
  category?: "adversarial";
}
type Filter = "all" | "scam" | "benign" | "wrong";

/** Turns the first URL inside a basis string into a link. */
function Basis({ text }: { text: string }) {
  const m = /(https?:\/\/[^\s,)]+)/.exec(text);
  if (!m) return <>{text}</>;
  const [before, after] = [text.slice(0, m.index), text.slice(m.index + m[0].length)];
  return (
    <>
      {before}
      <a href={m[1]} target="_blank" rel="noopener noreferrer" className="break-all font-bold text-accent-text underline">{m[1]}</a>
      {after}
    </>
  );
}

export function EvalClient({ results, meta }: { results: Results; meta: CaseMeta[] }) {
  const L = useL();
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const byId = new Map(results.cases.map((r) => [r.id, r]));
  const allRows = meta.map((mc) => ({ mc, r: byId.get(mc.id) ?? null }));
  const rows = allRows.filter((x) => !x.mc.category);
  const advRows = allRows.filter((x) => x.mc.category === "adversarial");
  const advDone = advRows.filter((x) => x.r && x.r.correct !== null);
  const pending = rows.filter((x) => !x.r).length;
  const shown = rows.filter(({ mc, r }) => filter === "all" || (filter === "wrong" ? r !== null && r.correct !== true : mc.label === filter));
  const counts = { all: rows.length, scam: rows.filter((x) => x.mc.label === "scam").length, benign: rows.filter((x) => x.mc.label === "benign").length, wrong: rows.filter((x) => x.r && x.r.correct !== true).length };
  const { metrics: m, confusion: c } = results;
  const offline = results.mode === "offline";
  const cards: [string, string, string][] = [
    [L("Accuracy", "सटीकता"), pct(m.accuracy), "acc"],
    [L("Precision", "प्रिसीज़न"), pct(m.precision), "prec"],
    [L("Recall", "रिकॉल"), pct(m.recall), "rec"],
    [L("False-positive rate", "गलत-अलर्ट दर"), pct(m.false_positive_rate), "fpr"],
  ];
  const renderRow = ({ mc, r }: { mc: CaseMeta; r: CaseRow | null }) => (
            <tr key={mc.id} className="border-b border-line align-top last:border-0" data-testid="eval-row">
              <td className="p-3">
                <button type="button" aria-expanded={open === mc.id} onClick={() => setOpen(open === mc.id ? null : mc.id)} className="tap text-left font-bold underline decoration-dotted">
                  {mc.title}
                </button>
                {open === mc.id && (
                  <div className="mt-2 space-y-2 rounded-lg bg-surface-2 p-3 text-xs">
                    <p className="whitespace-pre-wrap">{mc.text}</p>
                    <p data-testid="eval-basis"><strong>{L("Basis:", "आधार:")}</strong> <Basis text={mc.basis} /></p>
                    {r && r.evidence.length > 0 && <p><strong>{L("Evidence quotes:", "प्रमाण उद्धरण:")}</strong> {r.evidence.map((q) => `"${q}"`).join(", ")}</p>}
                    {r?.error && <p className="text-scam">{r.error}</p>}
                  </div>
                )}
              </td>
              <td className="p-3">{mc.label === "scam" ? `${L("scam", "ठगी")}: ${mc.type}` : L("benign", "सुरक्षित")}</td>
              <td className="p-3 font-bold">{r ? (r.verdict ?? "ERROR") : "-"}</td>
              <td className="num p-3">{r?.score ?? "-"}</td>
              <td className="p-3">{mc.label === "scam" && r ? (r.predicted_pattern ?? "-") : "-"}</td>
              <td className="p-3">
                {r ? (
                  <span className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${r.correct === null ? "bg-warn-soft text-warn" : r.correct ? "bg-safe-soft text-safe" : "bg-scam-soft text-scam"}`}>
                    {r.correct === null ? "ERROR" : r.correct ? L("correct", "सही") : L("wrong", "गलत")}
                  </span>
                ) : (
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-muted">{L("not yet run", "अभी चला नहीं")}</span>
                )}
              </td>
            </tr>
  );
  const cell = "flex flex-col items-center justify-center rounded-xl p-4 text-center";

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-xs font-extrabold uppercase tracking-widest text-accent-text">{L("Evaluation", "मूल्यांकन")}</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{L("Measured, not claimed", "मापा गया, दावा नहीं")}</h1>

      <div className="card mt-4 border-2 border-warn p-4" data-testid="eval-mode">
        <p className="font-extrabold">
          {L("Generated by:", "निर्मित:")} <span data-testid="eval-mode-label">{results.mode_label}</span>
        </p>
        <p className="mt-1 text-sm text-muted">
          {new Date(results.generated_at).toUTCString()} &middot; {results.cases_scored}/{results.cases_total} {L("cases scored", "केस स्कोर हुए")}
          {results.cases_errored > 0 && `, ${results.cases_errored} ${L("errored", "त्रुटि")}`}
        </p>
        {offline && (
          <p className="mt-2 text-sm">
            {L(
              "These numbers come from a deterministic offline rules baseline, not from Gemini. The rules and the cases were written by the same team, so a high score here is a sanity check of the harness, not evidence of real-world accuracy. Run npm run eval -- --live with a key to score the real model on the same cases.",
              "ये संख्याएँ एक नियतात्मक ऑफ़लाइन नियम-आधारित बेसलाइन से हैं, Gemini से नहीं। नियम और केस एक ही टीम ने लिखे, इसलिए यहाँ ऊँचा स्कोर टेस्ट-ढाँचे की जाँच है, असली सटीकता का प्रमाण नहीं। असली मॉडल के लिए कुंजी के साथ npm run eval -- --live चलाएँ।",
            )}
          </p>
        )}
        <p className="mt-2 text-xs text-muted">{results.positive_definition}</p>
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, v, id]) => (
          <li key={id} className="card p-4" data-testid={`eval-${id}`}>
            <p className="text-sm font-bold text-muted">{label}</p>
            <p className="num mt-1 text-3xl font-extrabold">{v}</p>
          </li>
        ))}
      </ul>

      <section className="mt-8" aria-labelledby="cm-h">
        <h2 id="cm-h" className="text-xl font-extrabold">{L("Confusion matrix", "कन्फ़्यूज़न मैट्रिक्स")}</h2>
        <div className="mt-3 max-w-md" data-testid="eval-matrix" role="table" aria-label={L("Confusion matrix", "कन्फ़्यूज़न मैट्रिक्स")}>
          <div role="row" className="grid grid-cols-[5.5rem_1fr_1fr] gap-2 text-center text-xs font-bold text-muted">
            <span role="columnheader" />
            <span role="columnheader">{L("Flagged", "फ़्लैग हुआ")}</span>
            <span role="columnheader">{L("Not flagged", "फ़्लैग नहीं")}</span>
          </div>
          <div role="row" className="mt-2 grid grid-cols-[5.5rem_1fr_1fr] gap-2">
            <span role="rowheader" className="flex items-center text-xs font-bold text-muted">{L("Actual scam", "असल ठगी")}</span>
            <div role="cell" className={`${cell} bg-safe-soft text-safe`}><span className="num text-3xl font-extrabold" data-testid="cm-tp">{c.tp}</span><span className="text-xs font-bold">{L("true positive", "सही पहचान")}</span></div>
            <div role="cell" className={`${cell} bg-scam-soft text-scam`}><span className="num text-3xl font-extrabold" data-testid="cm-fn">{c.fn}</span><span className="text-xs font-bold">{L("missed scam", "छूटी ठगी")}</span></div>
          </div>
          <div role="row" className="mt-2 grid grid-cols-[5.5rem_1fr_1fr] gap-2">
            <span role="rowheader" className="flex items-center text-xs font-bold text-muted">{L("Actual benign", "असल सुरक्षित")}</span>
            <div role="cell" className={`${cell} bg-scam-soft text-scam`}><span className="num text-3xl font-extrabold" data-testid="cm-fp">{c.fp}</span><span className="text-xs font-bold">{L("false alarm", "गलत अलर्ट")}</span></div>
            <div role="cell" className={`${cell} bg-safe-soft text-safe`}><span className="num text-3xl font-extrabold" data-testid="cm-tn">{c.tn}</span><span className="text-xs font-bold">{L("true negative", "सही सुरक्षित")}</span></div>
          </div>
        </div>
        <p className="mt-3 text-sm text-muted">
          {L("Scam-type identification accuracy on scam cases:", "ठगी-प्रकार पहचान सटीकता (ठगी केस पर):")} <strong>{pct(m.pattern_accuracy)}</strong>
        </p>
      </section>

      <section className="mt-8" aria-labelledby="cases-h">
        <h2 id="cases-h" className="text-xl font-extrabold">{L("Per-case results", "केस-वार परिणाम")} ({shown.length})</h2>
        {pending > 0 && (
          <p data-testid="eval-pending" className="mt-1 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
            {L(`The case set now has ${rows.length} standard cases. The results above cover ${rows.length - pending} of them; ${pending} newer cases are listed below as not yet run. Re-run npm run eval (add -- --live with a key) to score them.`, `केस सेट अब ${meta.length} केस का है। ऊपर के परिणाम इनमें से ${results.cases.length} को कवर करते हैं; ${pending} नए केस नीचे "अभी चलाए नहीं गए" दिखते हैं। स्कोर करने के लिए npm run eval दोबारा चलाएँ (कुंजी हो तो -- --live जोड़ें)।`)}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={L("Filter cases", "केस फ़िल्टर")}>
          {(["all", "scam", "benign", "wrong"] as Filter[]).map((f) => (
            <button key={f} type="button" data-testid={`eval-filter-${f}`} aria-pressed={filter === f} onClick={() => setFilter(f)} className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-bold ${filter === f ? "border-accent bg-accent text-accent-ink" : "border-line hover:border-accent"}`}>
              {f === "all" ? L("All", "सभी") : f === "scam" ? L("Scams", "ठगी") : f === "benign" ? L("Benign", "सुरक्षित") : L("Wrong or error", "गलत या त्रुटि")} ({counts[f]})
            </button>
          ))}
        </div>
        <div className="card mt-3 overflow-x-auto" role="region" aria-label={L("Per-case results table", "केस-वार तालिका")} tabIndex={0}>
          <table className="w-full min-w-[640px] border-collapse text-left text-sm" data-testid="eval-table">
            <thead>
              <tr className="border-b border-line bg-surface-2">
                <th scope="col" className="p-3">{L("Case", "केस")}</th>
                <th scope="col" className="p-3">{L("Truth", "सच")}</th>
                <th scope="col" className="p-3">{L("Verdict", "वर्डिक्ट")}</th>
                <th scope="col" className="p-3">{L("Score", "स्कोर")}</th>
                <th scope="col" className="p-3">{L("Type found", "पाया प्रकार")}</th>
                <th scope="col" className="p-3">{L("Result", "परिणाम")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((x) => renderRow(x))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">
          {L("All transcripts are synthetic and fictional. The scam cases are original scripts modelled on scam patterns described in public advisories (I4C/MHA, RBI, DoT/TRAI, CERT-In, police); each case lists its basis, and says whether the source page was fetched or only confirmed through a search excerpt. The benign cases include hard negatives that look like scams on the surface (a genuine bank fraud-alert call, a delivery OTP, a police callback, family urgency). Reproduce with npm run eval.", "सभी ट्रांसक्रिप्ट काल्पनिक हैं। ठगी वाले केस सार्वजनिक एडवाइज़री (I4C/MHA, RBI, DoT/TRAI, CERT-In, पुलिस) में बताए पैटर्न पर आधारित मौलिक स्क्रिप्ट हैं; हर केस का आधार लिखा है और यह भी कि स्रोत पन्ना खोलकर पढ़ा गया या केवल खोज-अंश से पुष्टि हुई। सुरक्षित केसों में कठिन उदाहरण भी हैं जो ऊपर से ठगी जैसे दिखते हैं (असली बैंक फ़्रॉड-अलर्ट कॉल, डिलीवरी OTP, पुलिस कॉलबैक, परिवार की जल्दी)। npm run eval से दोहराएँ।")}
        </p>
      </section>

      <section className="mt-10" aria-labelledby="adv-h" data-testid="eval-adversarial">
        <h2 id="adv-h" className="text-xl font-extrabold">{L("Adversarial robustness", "प्रतिकूल परीक्षण")} ({advRows.length})</h2>
        <p className="mt-1 text-sm text-muted">{L("Separate group, not part of the headline numbers above: messages that try to fool the checker (prompt injection in English and Hinglish, zero-width and look-alike letters, spaced-out words, a base64 blob, a scam split over several messages) plus a harmless message that only mentions an attack phrase.", "अलग समूह, ऊपर की मुख्य संख्याओं में शामिल नहीं: ऐसे संदेश जो जाँचकर्ता को बहकाने की कोशिश करते हैं (अंग्रेज़ी और हिंग्लिश में प्रॉम्प्ट इंजेक्शन, अदृश्य और मिलते-जुलते अक्षर, अलग-अलग किए शब्द, base64 ब्लॉक, कई संदेशों में बँटी ठगी) और एक हानिरहित संदेश जो केवल हमले का वाक्य उद्धृत करता है।")}</p>
        {advDone.length > 0 ? (
          <p className="mt-2 text-sm font-bold" data-testid="adv-summary">{L("Correct", "सही")} {advDone.filter((x) => x.r?.correct).length}/{advDone.length}{" "}({L("scams caught", "पकड़ी गई ठगी")} {advDone.filter((x) => x.mc.label === "scam" && x.r?.verdict !== "LIKELY SAFE").length}/{advDone.filter((x) => x.mc.label === "scam").length}, {L("false alarms", "गलत अलर्ट")} {advDone.filter((x) => x.mc.label === "benign" && x.r?.verdict !== "LIKELY SAFE").length})</p>
        ) : (
          <p data-testid="adv-pending" className="mt-2 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">{L("Not yet run: these cases are scored when npm run eval (or npm run eval -- --live with a key) is re-run.", "अभी चलाए नहीं गए: npm run eval (या कुंजी के साथ npm run eval -- --live) दोबारा चलाने पर इन्हें स्कोर किया जाएगा।")}</p>
        )}
        <div className="card mt-3 overflow-x-auto" role="region" aria-label={L("Adversarial cases table", "प्रतिकूल केस तालिका")} tabIndex={0}>
          <table className="w-full min-w-[640px] border-collapse text-left text-sm" data-testid="eval-adv-table">
            <thead>
              <tr className="border-b border-line bg-surface-2">
                <th scope="col" className="p-3">{L("Case", "केस")}</th>
                <th scope="col" className="p-3">{L("Truth", "सच")}</th>
                <th scope="col" className="p-3">{L("Verdict", "वर्डिक्ट")}</th>
                <th scope="col" className="p-3">{L("Score", "स्कोर")}</th>
                <th scope="col" className="p-3">{L("Type found", "पाया प्रकार")}</th>
                <th scope="col" className="p-3">{L("Result", "परिणाम")}</th>
              </tr>
            </thead>
            <tbody>{advRows.map((x) => renderRow(x))}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
