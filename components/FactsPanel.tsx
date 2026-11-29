import type { AnalysisResult } from "@/lib/types";
import { LinkIcon } from "./icons";

export function FactsPanel({ r }: { r: AnalysisResult }) {
  if (r.facts.length === 0) return null;
  return (
    <section aria-label="Facts that debunk the claims" className="card p-4 sm:p-5">
      <h2 className="text-lg font-extrabold">{r.verdict === "LIKELY SAFE" ? "Facts that back this up" : "What is actually true"}</h2>
      <ul className="mt-3 space-y-3">
        {r.facts.map((f) => (
          <li key={f.id} data-testid="fact" className="rounded-xl border border-line p-3 text-sm">
            <p className="font-bold">{f.fact_en}</p>
            <p lang="hi" className="mt-1 text-muted">{f.fact_hi}</p>
            <a href={f.source_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-bold text-accent-text underline">
              <LinkIcon width={16} height={16} /> Source: {f.source_name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
