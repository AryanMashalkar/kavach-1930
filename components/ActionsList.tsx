import type { ActionItem } from "@/lib/types";

const LABELS = ["Do this now", "Next", "Then", "Then", "Then", "Then"];

export function ActionsList({ actions, safe }: { actions: ActionItem[]; safe: boolean }) {
  return (
    <section aria-label="Do this now" className="card p-4 sm:p-5">
      <h2 className="text-lg font-extrabold">{safe ? "What to do" : "Do this now"}</h2>
      <ol data-testid="actions" className="mt-3 space-y-3">
        {actions.map((a, i) => (
          <li key={i} className="flex gap-3">
            <span className="num flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent font-extrabold text-accent-ink">{i + 1}</span>
            <div className="min-w-0">
              {!safe && i < 2 && <p className="text-xs font-extrabold uppercase tracking-wider text-scam">{LABELS[i]}</p>}
              <p className="font-bold">{a.title_en}</p>
              <p lang="hi" className="text-muted">{a.title_hi}</p>
              <p className="mt-1 text-sm text-muted">{a.detail_en}</p>
              <p lang="hi" className="text-sm text-muted">{a.detail_hi}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
