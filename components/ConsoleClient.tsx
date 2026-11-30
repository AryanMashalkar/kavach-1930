"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ConsoleCase } from "@/data/console-cases";
import type { TriageResult } from "@/lib/triage";
import type { Verdict } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { ApiSandbox } from "./ApiSandbox";
import { CampaignPanel } from "./CampaignPanel";
import { TranscriptView } from "./TranscriptView";
import { XIcon } from "./icons";
import { useL } from "./useL";

export type TriagedCase = ConsoleCase & { triage: TriageResult };
type Decision = "approved" | "escalated" | "false_positive";
const KEY = "kavach-console-decisions";

const VERDICT_STYLE: Record<Verdict, string> = {
  SCAM: "bg-scam-soft text-scam",
  SUSPICIOUS: "bg-warn-soft text-warn",
  "LIKELY SAFE": "bg-safe-soft text-safe",
};

export function ConsoleClient({ cases }: { cases: TriagedCase[] }) {
  const L = useL();
  const { lang } = useLang();
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [ready, setReady] = useState(false);
  const [verdictF, setVerdictF] = useState<"all" | Verdict>("all");
  const [typeF, setTypeF] = useState("all");
  const [statusF, setStatusF] = useState<"all" | "open" | Decision>("all");
  const [sort, setSort] = useState<"score_desc" | "score_asc" | "newest">("score_desc");
  const [openId, setOpenId] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      if (v && typeof v === "object") setDecisions(v);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem(KEY, JSON.stringify(decisions)); } catch {}
  }, [decisions, ready]);

  const types = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of cases) if (c.triage.pattern_id) m.set(c.triage.pattern_id, lang === "hi" ? c.triage.pattern_name_hi! : c.triage.pattern_name_en!);
    return [...m.entries()];
  }, [cases, lang]);

  const rows = useMemo(() => {
    const f = cases.filter((c) =>
      (verdictF === "all" || c.triage.verdict === verdictF) &&
      (typeF === "all" || (typeF === "none" ? !c.triage.pattern_id : c.triage.pattern_id === typeF)) &&
      (statusF === "all" || (statusF === "open" ? !decisions[c.id] : decisions[c.id] === statusF)),
    );
    return f.sort((a, b) => (sort === "score_desc" ? b.triage.score - a.triage.score : sort === "score_asc" ? a.triage.score - b.triage.score : b.received.localeCompare(a.received)));
  }, [cases, verdictF, typeF, statusF, sort, decisions]);

  const stats = {
    total: cases.length,
    open: cases.filter((c) => !decisions[c.id]).length,
    approved: cases.filter((c) => decisions[c.id] === "approved").length,
    escalated: cases.filter((c) => decisions[c.id] === "escalated").length,
    fp: cases.filter((c) => decisions[c.id] === "false_positive").length,
  };

  const open = cases.find((c) => c.id === openId) ?? null;
  const openCase = (id: string, el: HTMLElement) => {
    lastFocus.current = el;
    setOpenId(id);
  };
  const closeDrawer = () => {
    setOpenId(null);
    lastFocus.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const decide = (id: string, d: Decision) => setDecisions((cur) => ({ ...cur, [id]: d }));
  const undo = (id: string) => setDecisions((cur) => { const n = { ...cur }; delete n[id]; return n; });

  const dLabel: Record<Decision, string> = {
    approved: L("Confirmed scam", "ठगी पुष्ट"),
    escalated: L("Escalated", "आगे भेजा"),
    false_positive: L("False positive", "ग़लत अलर्ट"),
  };
  const vLabel: Record<Verdict, string> = { SCAM: L("Scam", "ठगी"), SUSPICIOUS: L("Suspicious", "संदिग्ध"), "LIKELY SAFE": L("Likely safe", "संभवतः सुरक्षित") };
  const sel = "min-h-11 rounded-xl border border-line bg-surface px-3 text-sm font-bold";

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{L("Fraud-team Console", "फ़्रॉड-टीम कंसोल")}</h1>
        <span className="rounded-full bg-warn-soft px-2.5 py-1 text-xs font-extrabold uppercase text-warn">{L("Demo data", "डेमो डेटा")}</span>
      </div>
      <p className="mt-2 max-w-3xl text-muted">{L("What a bank analyst would see: flagged calls and messages, triaged automatically in demo mode by Kavach's rules pipeline with verified evidence. All sixteen cases and customers are fictional.", "बैंक विश्लेषक को ऐसा दिखेगा: फ़्लैग की गई कॉल और संदेश, जिन्हें डेमो मोड में कवच की नियम-आधारित प्रक्रिया ने सत्यापित सबूत के साथ अपने-आप छाँटा। सभी सोलह मामले और ग्राहक काल्पनिक हैं।")}</p>

      <section aria-label={L("Queue statistics", "कतार के आँकड़े")} className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5" data-testid="console-stats">
        {([
          [L("Total", "कुल"), stats.total, "total"],
          [L("Open", "खुले"), stats.open, "open"],
          [L("Confirmed", "पुष्ट"), stats.approved, "approved"],
          [L("Escalated", "आगे भेजे"), stats.escalated, "escalated"],
          [L("False positives", "ग़लत अलर्ट"), stats.fp, "fp"],
        ] as const).map(([label, n, id]) => (
          <div key={id} className="card p-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{label}</p>
            <p data-testid={`stat-${id}`} className="num text-2xl font-extrabold">{n}</p>
          </div>
        ))}
      </section>

      <CampaignPanel cases={cases} onOpenCase={openCase} />

      <section aria-label={L("Filters", "फ़िल्टर")} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm font-bold">{L("Verdict", "फ़ैसला")}<br />
          <select data-testid="filter-verdict" className={sel} value={verdictF} onChange={(e) => setVerdictF(e.target.value as typeof verdictF)}>
            <option value="all">{L("All", "सभी")}</option><option value="SCAM">{vLabel.SCAM}</option><option value="SUSPICIOUS">{vLabel.SUSPICIOUS}</option><option value="LIKELY SAFE">{vLabel["LIKELY SAFE"]}</option>
          </select>
        </label>
        <label className="text-sm font-bold">{L("Scam type", "ठगी का प्रकार")}<br />
          <select data-testid="filter-type" className={sel} value={typeF} onChange={(e) => setTypeF(e.target.value)}>
            <option value="all">{L("All", "सभी")}</option>
            {types.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            <option value="none">{L("No pattern", "कोई पैटर्न नहीं")}</option>
          </select>
        </label>
        <label className="text-sm font-bold">{L("Status", "स्थिति")}<br />
          <select data-testid="filter-status" className={sel} value={statusF} onChange={(e) => setStatusF(e.target.value as typeof statusF)}>
            <option value="all">{L("All", "सभी")}</option><option value="open">{L("Open", "खुले")}</option>
            <option value="approved">{dLabel.approved}</option><option value="escalated">{dLabel.escalated}</option><option value="false_positive">{dLabel.false_positive}</option>
          </select>
        </label>
        <label className="text-sm font-bold">{L("Sort", "क्रम")}<br />
          <select data-testid="sort" className={sel} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="score_desc">{L("Highest risk first", "सबसे ज़्यादा जोखिम पहले")}</option><option value="score_asc">{L("Lowest risk first", "सबसे कम जोखिम पहले")}</option><option value="newest">{L("Newest first", "सबसे नया पहले")}</option>
          </select>
        </label>
      </section>

      <section aria-label={L("Case queue", "केस कतार")} className="mt-4">
        {rows.length === 0 ? (
          <p className="card p-6 text-center text-muted" data-testid="empty-queue">{L("No cases match these filters.", "इन फ़िल्टरों से कोई केस मेल नहीं खाता।")}</p>
        ) : (
          <ul className="space-y-2" data-testid="case-list">
            {rows.map((c) => (
              <li key={c.id}>
                <button type="button" data-testid="case-row" data-case={c.id} onClick={(e) => openCase(c.id, e.currentTarget)} className="card flex w-full flex-wrap items-center gap-x-4 gap-y-2 p-3 text-left hover:border-accent sm:p-4">
                  <span className="num w-16 shrink-0 text-sm font-extrabold text-muted">{c.id}</span>
                  <span className="min-w-0 flex-1 basis-48">
                    <span className="block font-extrabold">{c.title}</span>
                    <span className="block text-sm text-muted">{c.channel} · {c.triage.pattern_id ? (lang === "hi" ? c.triage.pattern_name_hi : c.triage.pattern_name_en) : L("No pattern", "कोई पैटर्न नहीं")}</span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${VERDICT_STYLE[c.triage.verdict]}`}>{vLabel[c.triage.verdict]}</span>
                  <span className="num w-14 text-right text-lg font-extrabold">{c.triage.score}</span>
                  <span className="w-28 text-right text-xs font-extrabold uppercase tracking-wider text-accent-text">{decisions[c.id] ? dLabel[decisions[c.id]] : L("Open", "खुला")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="int-h">
        <h2 id="int-h" className="text-2xl font-extrabold">{L("Integrate in minutes", "मिनटों में जोड़ें")}</h2>
        <p className="mt-1 text-muted">{L("The same pipeline is one API call away. Full reference on the", "यही प्रक्रिया बस एक API कॉल दूर है। पूरा संदर्भ")} <Link href="/developers" className="font-bold text-accent-text underline">{L("developers page", "डेवलपर पेज")}</Link>{L(".", " पर।")}</p>
        <div className="mt-3"><ApiSandbox /></div>
      </section>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={closeDrawer}>
          <aside role="dialog" aria-modal="true" aria-labelledby="drawer-h" data-testid="case-drawer" onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-xl overflow-y-auto bg-bg p-4 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="num text-sm font-extrabold text-muted">{open.id} · {open.channel}</p>
                <h2 id="drawer-h" className="text-xl font-extrabold">{open.title}</h2>
                <p className="text-sm text-muted">{open.customer} <span className="rounded bg-warn-soft px-1.5 py-0.5 text-[0.7rem] font-extrabold uppercase text-warn">{L("Demo data", "डेमो डेटा")}</span></p>
              </div>
              <button ref={closeRef} type="button" onClick={closeDrawer} aria-label={L("Close", "बंद करें")} className="tap rounded-full border border-line p-2"><XIcon width={20} height={20} /></button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${VERDICT_STYLE[open.triage.verdict]}`}>{vLabel[open.triage.verdict]}</span>
              <span className="num text-lg font-extrabold">{open.triage.score}/100</span>
              <span className="text-sm text-muted">{L("Confidence", "विश्वास")} {Math.round(open.triage.confidence * 100)}%</span>
            </div>
            <p className="mt-2" lang={lang}>{lang === "hi" ? open.triage.summary_hi : open.triage.summary_en}</p>

            <div className="mt-4">
              <TranscriptView transcript={open.text} evidence={open.triage.evidence} activeIndex={null} />
            </div>

            <h3 className="mt-4 text-lg font-extrabold">{L("Evidence (verified quotes)", "सबूत (सत्यापित उद्धरण)")}</h3>
            {open.triage.evidence.length === 0 ? <p className="mt-1 text-sm text-muted">{L("No scam evidence found.", "ठगी का कोई सबूत नहीं मिला।")}</p> : (
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {open.triage.evidence.map((e, i) => <li key={i}>&ldquo;{e.quote}&rdquo;</li>)}
              </ul>
            )}

            {(open.triage.suspects.phones.length + open.triage.suspects.urls.length + open.triage.suspects.upi_ids.length > 0) && (
              <>
                <h3 className="mt-4 text-lg font-extrabold">{L("Suspect identifiers", "संदिग्ध पहचान")}</h3>
                <ul className="mt-1 flex flex-wrap gap-2">
                  {[...open.triage.suspects.phones, ...open.triage.suspects.upi_ids, ...open.triage.suspects.urls].map((s) => (
                    <li key={s}><Link href={`/lookup?q=${encodeURIComponent(s)}`} className="chip font-mono">{s}</Link></li>
                  ))}
                </ul>
              </>
            )}

            <h3 className="mt-4 text-lg font-extrabold">{L("Recommended actions", "सुझाई गई कार्रवाई")}</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {open.triage.actions.map((a, i) => <li key={i}><b>{lang === "hi" ? a.title_hi : a.title_en}</b> <span className="text-muted">{lang === "hi" ? a.detail_hi : a.detail_en}</span></li>)}
            </ul>

            <div className="sticky bottom-0 -mx-4 mt-6 border-t border-line bg-bg px-4 py-3 sm:-mx-6 sm:px-6">
              {decisions[open.id] ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p data-testid="decision-label" className="font-extrabold text-accent-text">{L("Decision", "निर्णय")}: {dLabel[decisions[open.id]]}</p>
                  <button type="button" className="btn btn-ghost" onClick={() => undo(open.id)}>{L("Reopen case", "केस फिर खोलें")}</button>
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-3">
                  <button type="button" data-testid="act-approve" className="btn btn-primary" onClick={() => decide(open.id, "approved")}>{L("Approve (confirm scam)", "मंज़ूर (ठगी पुष्ट)")}</button>
                  <button type="button" data-testid="act-escalate" className="btn btn-danger" onClick={() => decide(open.id, "escalated")}>{L("Escalate", "आगे भेजें")}</button>
                  <button type="button" data-testid="act-fp" className="btn btn-ghost" onClick={() => decide(open.id, "false_positive")}>{L("False positive", "ग़लत अलर्ट")}</button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
