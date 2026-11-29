"use client";

import { useLang } from "@/lib/i18n";
import type { Evidence } from "@/lib/types";

interface Props {
  transcript: string;
  evidence: Evidence[];
  activeIndex: number | null;
}

/** Splits the transcript into plain and highlighted segments. Quotes are verified substrings, so each is found. */
function segment(transcript: string, evidence: Evidence[]) {
  const spans = evidence
    .map((e, index) => ({ index, start: transcript.indexOf(e.quote), end: 0, kind: e.kind }))
    .map((s) => ({ ...s, end: s.start + evidence[s.index].quote.length }))
    .filter((s) => s.start >= 0)
    .sort((a, b) => a.start - b.start);
  const out: { text: string; mark?: { index: number; kind: Evidence["kind"] } }[] = [];
  let cursor = 0;
  for (const s of spans) {
    if (s.start < cursor) continue;
    if (s.start > cursor) out.push({ text: transcript.slice(cursor, s.start) });
    out.push({ text: transcript.slice(s.start, s.end), mark: { index: s.index, kind: s.kind } });
    cursor = s.end;
  }
  if (cursor < transcript.length) out.push({ text: transcript.slice(cursor) });
  return out;
}

export function TranscriptView({ transcript, evidence, activeIndex }: Props) {
  const parts = segment(transcript, evidence);
  const { t } = useLang();
  return (
    <section aria-label="Transcript" className="card p-4 sm:p-5">
      <h2 className="text-lg font-extrabold">{t("transcript")}</h2>
      <p className="mt-1 text-sm text-muted">{t("transcript_hint")}</p>
      <div data-testid="transcript" className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-bg p-3 text-[0.95rem] leading-7">
        {parts.map((p, i) =>
          p.mark ? (
            <mark
              key={i}
              id={`quote-${p.mark.index}`}
              tabIndex={-1}
              className="quote"
              data-testid="quote-mark"
              data-kind={p.mark.kind}
              data-active={activeIndex === p.mark.index}
            >
              {p.text}
            </mark>
          ) : (
            <span key={i}>{p.text}</span>
          ),
        )}
      </div>
    </section>
  );
}
