import { SOURCES, type SourceKey } from "@/data/business";

export function SourceLink({ k }: { k: SourceKey }) {
  const s = SOURCES[k];
  return (
    <a href={s.url} target="_blank" rel="noopener noreferrer" title={s.name} aria-label={`Source ${s.n}: ${s.name}`} className="tap align-baseline text-xs font-bold text-accent-text underline">
      [{s.n}]
    </a>
  );
}

export function Badge({ kind }: { kind: "verified" | "estimate" | "derived" }) {
  const cls = kind === "verified" ? "bg-safe-soft text-safe" : kind === "derived" ? "bg-surface-2 text-ink" : "bg-warn-soft text-warn";
  return <span className={`rounded-full px-2 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-wide ${cls}`}>{kind}</span>;
}
