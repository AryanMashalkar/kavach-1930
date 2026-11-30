"use client";

import { useEffect, useMemo, useState } from "react";
import { buildRescueComplaint } from "@/lib/complaint";
import { useLang, type Key } from "@/lib/i18n";
import { loadRescueContext, loadRescueState, saveRescueState, toLocalInput, type RescueContext, type RescueState } from "@/lib/rescue-context";
import { ComplaintView } from "./ComplaintView";
import { CheckIcon, ClockIcon, PhoneIcon } from "./icons";

const GOLDEN_MS = 60 * 60 * 1000;
const STEPS: { id: string; t: Key; d: Key }[] = [
  { id: "s1", t: "r_s1", d: "r_s1d" },
  { id: "s2", t: "r_s2", d: "r_s2d" },
  { id: "s3", t: "r_s3", d: "r_s3d" },
  { id: "s4", t: "r_s4", d: "r_s4d" },
];
const EVIDENCE: Key[] = ["r_e1", "r_e2", "r_e3", "r_e4", "r_e5"];

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

export function RescueClient() {
  const { t, lang } = useLang();
  const [state, setState] = useState<RescueState | null>(null);
  const [ctx, setCtx] = useState<RescueContext | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setState(loadRescueState());
    setCtx(loadRescueContext());
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const update = (patch: Partial<RescueState>) =>
    setState((s) => {
      if (!s) return s;
      const next = { ...s, ...patch };
      saveRescueState(next);
      return next;
    });
  const toggle = (id: string) => update({ ticks: { ...(state?.ticks ?? {}), [id]: !state?.ticks[id] } });

  const complaint = useMemo(() => (state ? buildRescueComplaint(ctx, state.amount, state.time) : null), [ctx, state]);

  if (!state || !complaint) {
    return <div className="mx-auto max-w-3xl px-4 py-10 text-muted">{t("working")}</div>;
  }

  const sentAt = new Date(state.time).getTime();
  const valid = Number.isFinite(sentAt);
  const elapsed = valid ? Math.max(0, now - sentAt) : 0;
  const left = GOLDEN_MS - elapsed;
  const over = valid && left <= 0;
  const pct = valid ? Math.min(100, (elapsed / GOLDEN_MS) * 100) : 0;
  const color = over ? "var(--scam)" : left < 15 * 60 * 1000 ? "var(--scam)" : left < 30 * 60 * 1000 ? "var(--warn)" : "var(--safe)";
  const done = STEPS.filter((s) => state.ticks[s.id]).length;
  const patternNames = ctx?.patterns.map((p) => (lang === "hi" ? p.name_hi : p.name_en)).join(", ");

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("r_title")}</h1>
      <p className="mt-2 text-muted">{t("r_sub")}</p>
      {patternNames && <p className="mt-1 text-sm font-semibold text-accent-text">{t("r_context", { p: patternNames })}</p>}

      <section className="card mt-5 p-5" aria-label={t("r_left")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold">
            {t("r_amount")}
            <input
              type="text"
              inputMode="numeric"
              data-testid="rescue-amount"
              value={state.amount}
              onChange={(e) => update({ amount: e.target.value.replace(/[^\d,]/g, "") })}
              placeholder="25000"
              className="mt-1 min-h-12 w-full rounded-xl border border-line bg-surface px-3 text-base font-semibold"
            />
          </label>
          <div>
            <label className="block text-sm font-bold">
              {t("r_time")}
              <input
                type="datetime-local"
                data-testid="rescue-time"
                value={state.time}
                max={toLocalInput(new Date())}
                onChange={(e) => e.target.value && update({ time: e.target.value })}
                className="mt-1 min-h-12 w-full rounded-xl border border-line bg-surface px-3 text-base font-semibold"
              />
            </label>
            <button type="button" onClick={() => update({ time: toLocalInput(new Date()) })} className="tap mt-1 text-sm font-bold text-accent-text underline">
              {t("r_now")}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-bold text-muted">
              <ClockIcon width={16} height={16} /> {t("r_since")}
            </p>
            <p data-testid="rescue-elapsed" className="num text-3xl font-extrabold">
              {clock(elapsed)}
            </p>
          </div>
          <div>
            <p className="text-sm font-bold text-muted">{t("r_left")}</p>
            <p data-testid="rescue-left" className="num text-4xl font-extrabold" style={{ color }}>
              {clock(Math.max(0, left))}
            </p>
          </div>
        </div>
        <div role="progressbar" aria-label={t("r_progress")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} className="mt-4 h-3 w-full overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color, transition: "width 1s linear" }} />
        </div>
        {over && (
          <p role="status" data-testid="rescue-over" className="mt-3 rounded-xl bg-scam-soft p-3 font-bold text-scam">
            {t("r_over")}
          </p>
        )}
        <a href="tel:1930" data-testid="rescue-call" className="btn btn-primary btn-lg mt-5 w-full">
          <PhoneIcon width={22} height={22} /> {t("r_call1930")}
        </a>
      </section>

      <section className="card mt-5 p-5" aria-label={t("r_freeze")}>
        <h2 className="text-lg font-extrabold">{t("r_freeze")}</h2>
        <p data-testid="rescue-done-count" className="mt-1 text-sm font-semibold text-muted">
          {t("r_done_count", { a: done, b: STEPS.length })}
        </p>
        <ol className="mt-3 space-y-3">
          {STEPS.map((s, i) => {
            const on = !!state.ticks[s.id];
            return (
              <li key={s.id}>
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${on ? "border-safe bg-safe-soft" : "border-line"}`}>
                  <input type="checkbox" checked={on} onChange={() => toggle(s.id)} data-testid={`step-${s.id}`} className="sr-only" />
                  <span aria-hidden="true" className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 font-extrabold ${on ? "border-safe bg-safe text-white" : "border-line"}`}>
                    {on ? <CheckIcon width={16} height={16} /> : i + 1}
                  </span>
                  <span>
                    <span className={`block font-bold ${on ? "line-through opacity-70" : ""}`}>{t(s.t)}</span>
                    <span className="block text-sm text-muted">{t(s.d)}</span>
                  </span>
                </label>
                {s.id === "s4" && (
                  <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="tap ml-10 text-sm font-bold text-accent-text underline">
                    {t("r_open_portal")}
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card mt-5 p-5" aria-label={t("r_evidence")}>
        <h2 className="text-lg font-extrabold">{t("r_evidence")}</h2>
        <ul className="mt-3 space-y-2">
          {EVIDENCE.map((k) => {
            const on = !!state.ticks[k];
            return (
              <li key={k}>
                <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
                  <input type="checkbox" checked={on} onChange={() => toggle(k)} data-testid={`ev-${k}`} className="mt-1 h-5 w-5 accent-[#ff9933]" />
                  <span className={on ? "line-through opacity-70" : ""}>{t(k)}</span>
                </label>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted">{t("r_saved")}</p>
      </section>

      <section className="mt-5" aria-label={t("r_complaint")}>
        <ComplaintView base={complaint} title={t("r_complaint")} filenameBase="kavach-rescue-complaint" />
      </section>
    </div>
  );
}
