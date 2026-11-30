"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useGuard } from "@/hooks/useGuard";
import { useLang } from "@/lib/i18n";
import type { GuardFlag } from "@/lib/guard-types";
import { AlarmOverlay } from "./AlarmOverlay";
import { MicIcon, PhoneIcon, StopIcon, WarnIcon } from "./icons";
import { RiskGauge } from "./RiskGauge";

function Highlighted({ text, flags }: { text: string; flags: GuardFlag[] }) {
  const ranges = flags
    .map((f) => ({ start: text.indexOf(f.quote), len: f.quote.length }))
    .filter((r) => r.start >= 0)
    .sort((a, b) => a.start - b.start);
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const r of ranges) {
    if (r.start < at) continue;
    out.push(text.slice(at, r.start));
    out.push(
      <mark key={r.start} className="quote">
        {text.slice(r.start, r.start + r.len)}
      </mark>,
    );
    at = r.start + r.len;
  }
  out.push(text.slice(at));
  return <>{out}</>;
}

export function GuardClient() {
  const { t, lang } = useLang();
  const g = useGuard();
  const endRef = useRef<HTMLDivElement>(null);
  const running = g.mode === "sim" || g.mode === "mic";
  const score = g.data?.score ?? 0;
  const verdict = g.data?.verdict;
  const verdictColor = verdict === "SCAM" ? "text-scam" : verdict === "SUSPICIOUS" ? "text-warn" : "text-safe";

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [g.data?.transcript]);

  const micMsg = g.micProblem === "denied" ? t("g_denied") : g.micProblem ? t("g_nomic") : null;
  const statusText = g.mode === "sim" ? t("g_simulating") : g.mode === "mic" ? t("g_listening") : g.mode === "ended" ? t("g_done") : t("g_idle");
  const lines = (g.data?.transcript ?? "").split("\n").filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      {g.alarm && <AlarmOverlay score={score} patterns={g.data?.patterns ?? []} onDismiss={g.dismissAlarm} />}

      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("g_title")}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t("g_sub")}</p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {running ? (
          <button type="button" onClick={g.stop} data-testid="guard-stop" className="btn btn-ghost">
            <StopIcon width={18} height={18} /> {t("g_stop")}
          </button>
        ) : (
          <>
            <button type="button" onClick={g.startSim} data-testid="guard-sim" className="btn btn-primary">
              <PhoneIcon width={18} height={18} /> {t("g_sim")}
            </button>
            <button type="button" onClick={g.startMic} data-testid="guard-mic" className="btn btn-ghost">
              <MicIcon width={18} height={18} /> {t("g_start")}
            </button>
          </>
        )}
        <span data-testid="guard-status" className="inline-flex items-center gap-2 text-sm font-bold text-muted" role="status">
          {running && <span className="live-dot inline-block h-2.5 w-2.5 rounded-full bg-scam" />}
          {statusText}
          {g.chunkCount > 0 && (
            <span className="num font-semibold">
              {" "}
              · {g.chunkCount} {t("g_chunks")}
            </span>
          )}
        </span>
      </div>
      {g.mode === "sim" && <p className="mt-2 text-sm text-muted">{t("g_sim_note")}</p>}
      {g.mode === "mic" && <p className="mt-2 text-sm text-muted">{t("g_mic_note")}</p>}

      {micMsg && (
        <p role="alert" data-testid="guard-mic-error" className="mt-4 rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
          {micMsg} {t("g_nomic_hint")}
        </p>
      )}
      {g.serviceError && (
        <p role="status" className="mt-4 rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
          {t("g_error")}
        </p>
      )}
      {g.note && (
        <p role="status" data-testid="guard-note" className="mt-4 rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
          {g.note}
        </p>
      )}
      {g.alarmShown && !g.alarm && (
        <div data-testid="guard-after-alarm" className="mt-4 flex flex-col gap-2 rounded-xl bg-scam-soft p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-bold text-scam">{t("g_hung")}</p>
          <Link href="/rescue" className="btn btn-primary">
            {t("a_sent")}
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-2" aria-label={t("g_meter")}>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted">{t("g_meter")}</h2>
          <div className="mt-3">
            <RiskGauge score={score} label={t("g_meter")} />
          </div>
          <p data-testid="guard-verdict" className={`mt-3 text-center text-xl font-extrabold ${verdict ? verdictColor : "text-muted"}`}>
            {verdict ?? "-"}
          </p>
          <p className="mt-3 text-center text-sm text-muted">
            {t("g_pattern")}:{" "}
            <span className="font-bold text-ink">
              {g.data?.patterns.length ? g.data.patterns.map((p) => (lang === "hi" ? p.name_hi : p.name_en)).join(", ") : t("g_pattern_none")}
            </span>
          </p>
        </section>

        <section className="card p-5 lg:col-span-3" aria-label={t("g_flags")}>
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-muted">
            {t("g_flags")}
            <span data-testid="guard-flag-count" className="num rounded-full bg-scam-soft px-2 py-0.5 text-scam">
              {g.flags.length}
            </span>
          </h2>
          {g.flags.length === 0 ? (
            <p className="mt-3 text-muted">{t("g_flags_empty")}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {g.flags.map((f) => (
                <li key={f.quote} data-testid="guard-flag" className="flag-in rounded-xl border border-line bg-scam-soft p-3">
                  <p className="flex items-center gap-2 font-extrabold text-scam">
                    <WarnIcon width={18} height={18} /> {lang === "hi" ? f.label_hi : f.label_en}
                  </p>
                  <blockquote className="mt-1 border-l-4 border-accent pl-3 text-sm font-semibold italic">&ldquo;{f.quote}&rdquo;</blockquote>
                  <p className="mt-1 text-sm text-muted">{lang === "hi" ? f.why_hi : f.why_en}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card mt-5 p-5" aria-label={t("g_transcript")}>
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted">{t("g_transcript")}</h2>
        <div data-testid="guard-transcript" className="mt-3 max-h-72 space-y-2 overflow-y-auto text-sm leading-relaxed">
          {lines.length === 0 ? (
            <p className="text-muted">{t("g_transcript_empty")}</p>
          ) : (
            lines.map((l, i) => (
              <p key={i} className="line-in">
                <Highlighted text={l} flags={g.flags} />
              </p>
            ))
          )}
          <div ref={endRef} />
        </div>
      </section>
    </div>
  );
}
