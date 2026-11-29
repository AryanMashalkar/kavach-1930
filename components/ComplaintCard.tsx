"use client";

import { useState } from "react";
import type { AnalysisResult, Lang } from "@/lib/types";
import { CheckIcon, CopyIcon } from "./icons";

const LABELS: Record<Lang, Record<"when" | "mode" | "suspects" | "amount" | "narrative", string>> = {
  en: { when: "Incident date and time", mode: "Mode of contact", suspects: "Suspect numbers, UPI IDs and links", amount: "Amount lost", narrative: "Narrative" },
  hi: { when: "घटना की तारीख और समय", mode: "संपर्क का माध्यम", suspects: "संदिग्ध नंबर, UPI ID और लिंक", amount: "खोई हुई राशि", narrative: "विवरण" },
};
const NONE: Record<Lang, string> = { en: "None found in the input", hi: "इनपुट में कोई नहीं मिला" };

export function buildComplaintText(r: AnalysisResult, lang: Lang): string {
  const c = r.complaint![lang];
  const L = LABELS[lang];
  const suspects = [...r.suspects.phones, ...r.suspects.upi_ids, ...r.suspects.urls].join(", ") || NONE[lang];
  return [
    `${L.when}: ${c.incident_datetime}`,
    `${L.mode}: ${c.mode_of_contact}`,
    `${L.suspects}: ${suspects}`,
    `${L.amount}: ${c.amount_lost}`,
    `${L.narrative}: ${c.narrative}`,
  ].join("\n\n");
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function ComplaintCard({ r }: { r: AnalysisResult }) {
  const [lang, setLang] = useState<Lang>("en");
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");

  if (!r.complaint) {
    return (
      <section aria-label="Complaint draft" className="card p-4 sm:p-5">
        <h2 className="text-lg font-extrabold">Complaint draft</h2>
        <p className="mt-2 text-sm text-muted">No complaint is needed because this does not look like a scam.</p>
      </section>
    );
  }

  const c = r.complaint[lang];
  const L = LABELS[lang];
  const suspects = [...r.suspects.phones, ...r.suspects.upi_ids, ...r.suspects.urls];
  const rows: [string, React.ReactNode][] = [
    [L.when, c.incident_datetime],
    [L.mode, c.mode_of_contact],
    [L.suspects, suspects.length ? <span className="break-all">{suspects.join(", ")}</span> : NONE[lang]],
    [L.amount, c.amount_lost],
    [L.narrative, c.narrative],
  ];

  const onCopy = async () => {
    const ok = await copyText(buildComplaintText(r, lang));
    setCopied(ok ? "ok" : "fail");
    setTimeout(() => setCopied("idle"), 2500);
  };

  return (
    <section aria-label="Complaint draft" className="card p-4 sm:p-5">
      <h2 className="text-lg font-extrabold">Complaint draft for cybercrime.gov.in</h2>
      <p data-testid="never-files" className="mt-2 rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
        Kavach never files a complaint on your behalf. Review this draft, then submit it yourself at{" "}
        <a className="underline" href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">cybercrime.gov.in</a> or call 1930.
      </p>

      <div role="tablist" aria-label="Complaint language" className="mt-4 inline-grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
        {(["en", "hi"] as Lang[]).map((l) => (
          <button
            key={l}
            role="tab"
            type="button"
            aria-selected={lang === l}
            onClick={() => setLang(l)}
            lang={l}
            className={`min-h-11 min-w-24 rounded-xl px-4 text-sm font-bold ${lang === l ? "bg-surface text-ink shadow" : "text-muted"}`}
          >
            {l === "en" ? "English" : "हिन्दी"}
          </button>
        ))}
      </div>

      <dl data-testid="complaint" lang={lang} className="mt-4 space-y-3">
        {rows.map(([label, value], i) => (
          <div key={i} className="rounded-xl border border-line p-3">
            <dt className="text-xs font-extrabold uppercase tracking-wider text-muted">{i + 1}. {label}</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onCopy} className="btn btn-primary" data-testid="copy-complaint">
          {copied === "ok" ? <CheckIcon width={18} height={18} /> : <CopyIcon width={18} height={18} />}
          {copied === "ok" ? "Copied" : "Copy complaint"}
        </button>
        <span role="status" aria-live="polite" className="text-sm font-semibold text-safe">
          {copied === "ok" && "Complaint copied to your clipboard."}
          {copied === "fail" && <span className="text-scam">Could not copy. Select the text and copy it manually.</span>}
        </span>
      </div>
    </section>
  );
}
