"use client";

import { useLang } from "@/lib/i18n";
import { AGENTS } from "@/lib/types";
import type { Steps } from "@/hooks/useAnalyze";
import { CheckIcon } from "./icons";

export function AgentStepper({ steps }: { steps: Steps }) {
  const { t } = useLang();
  return (
    <section aria-label="Agent trace" className="card p-4 sm:p-5">
      <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted">{t("trace")}</h2>
      <ol className="mt-3 space-y-1">
        {AGENTS.map((a, i) => {
          const s = steps[a.id];
          return (
            <li
              key={a.id}
              data-agent={a.id}
              data-status={s.status}
              aria-current={s.status === "active" ? "step" : undefined}
              className="flex items-start gap-3 rounded-xl px-2 py-2.5"
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-extrabold ${
                  s.status === "done" ? "border-safe bg-safe-soft text-safe" : s.status === "active" ? "border-accent text-accent-text" : "border-line text-muted"
                }`}
              >
                {s.status === "done" ? (
                  <CheckIcon width={16} height={16} />
                ) : s.status === "active" ? (
                  <span className="spin block h-4 w-4 rounded-full border-2 border-accent border-t-transparent" />
                ) : (
                  <span className="num">{i + 1}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={`font-bold ${s.status === "pending" ? "text-muted" : ""}`}>{a.name}</p>
                  {s.status === "done" && s.ms !== undefined && <span className="num text-xs text-muted">{(s.ms / 1000).toFixed(1)}s</span>}
                  {s.status === "active" && <span className="text-xs font-semibold text-accent-text">{t("working")}</span>}
                </div>
                <p className="text-sm text-muted">{s.status === "done" ? s.summary : a.blurb}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
