"use client";

import { useState } from "react";
import { FIELD_KEYS, complaintText, fieldLabel, type ComplaintFields, type ComplaintSet } from "@/lib/complaint";
import { DICT, useLang } from "@/lib/i18n";
import { downloadComplaintPdf } from "@/lib/pdf";
import type { Lang } from "@/lib/types";
import { CheckIcon, CopyIcon, DownloadIcon, PrinterIcon } from "./icons";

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

interface Props {
  /** Generated draft in both languages. When a base value changes (for example Rescue amount) that field resets. */
  base: ComplaintSet;
  title?: string;
  filenameBase?: string;
}

/** Editable cybercrime.gov.in complaint: EN/HI switch, Copy, Download PDF, Print. Never submits anything. */
export function ComplaintView({ base, title, filenameBase = "kavach-complaint" }: Props) {
  const { t, lang: uiLang } = useLang();
  const [lang, setLang] = useState<Lang>(uiLang);
  // Edits remember which generated value they were made on, so a regenerated field replaces a stale edit.
  const [edits, setEdits] = useState<Record<string, { base: string; value: string }>>({});
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const [pdf, setPdf] = useState<"idle" | "busy" | "fail">("idle");

  const valueOf = (l: Lang, key: keyof ComplaintFields) => {
    const generated = base[l][key];
    const edit = edits[`${l}.${key}`];
    return edit && edit.base === generated ? edit.value : generated;
  };
  const current: ComplaintFields = {
    when: valueOf(lang, "when"),
    mode: valueOf(lang, "mode"),
    suspects: valueOf(lang, "suspects"),
    amount: valueOf(lang, "amount"),
    narrative: valueOf(lang, "narrative"),
  };

  const onCopy = async () => {
    const ok = await copyText(complaintText(current, lang));
    setCopied(ok ? "ok" : "fail");
    setTimeout(() => setCopied("idle"), 2500);
  };
  const onPdf = async () => {
    setPdf("busy");
    try {
      await downloadComplaintPdf(current, lang, `${filenameBase}-${lang}.pdf`);
      setPdf("idle");
    } catch {
      setPdf("fail");
    }
  };

  return (
    <section aria-label="Complaint draft" data-testid="complaint-section" className="card p-4 sm:p-5">
      <h2 className="text-lg font-extrabold">{title ?? t("c_title")}</h2>

      <p data-testid="never-files" className="no-print mt-2 rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
        <span className="font-extrabold">{t("c_notice")}</span> {t("c_notice2")}{" "}
        <a className="tap underline" href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">cybercrime.gov.in</a> {t("c_or_call")}
      </p>
      <p data-testid="print-notice" className="print-only print-notice">
        AI-drafted, review before filing; Kavach never submits. {lang === "hi" && DICT.c_notice.hi}
      </p>

      <div role="tablist" aria-label={t("c_lang")} className="no-print mt-4 inline-grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
        {(["en", "hi"] as Lang[]).map((l) => (
          <button
            key={l}
            role="tab"
            type="button"
            aria-selected={lang === l}
            onClick={() => setLang(l)}
            lang={l}
            data-testid={`complaint-lang-${l}`}
            className={`min-h-11 min-w-24 rounded-xl px-4 text-sm font-bold ${lang === l ? "bg-surface text-ink shadow" : "text-muted"}`}
          >
            {l === "en" ? "English" : "हिन्दी"}
          </button>
        ))}
      </div>
      <p className="no-print mt-2 text-xs text-muted">{t("c_edit_hint")}</p>

      <div data-testid="complaint" lang={lang} className="mt-3 space-y-3">
        {FIELD_KEYS.map((key, i) => {
          const value = current[key];
          return (
            <div key={`${lang}-${key}`} className="rounded-xl border border-line p-3 print-field">
              <label htmlFor={`cf-${key}`} className="text-xs font-extrabold uppercase tracking-wider text-muted">
                {i + 1}. {fieldLabel(key, lang)}
              </label>
              <textarea
                id={`cf-${key}`}
                data-testid={`complaint-field-${key}`}
                value={value}
                onChange={(e) => setEdits((prev) => ({ ...prev, [`${lang}.${key}`]: { base: base[lang][key], value: e.target.value } }))}
                rows={key === "narrative" ? 6 : 2}
                className="no-print field-auto mt-1 w-full resize-y rounded-lg border border-transparent bg-bg p-2 text-base text-ink focus:border-accent"
              />
              <p className="print-only mt-1 whitespace-pre-wrap break-words">{value}</p>
            </div>
          );
        })}
      </div>

      <div className="no-print mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onCopy} className="btn btn-primary" data-testid="copy-complaint">
          {copied === "ok" ? <CheckIcon width={18} height={18} /> : <CopyIcon width={18} height={18} />}
          {copied === "ok" ? t("c_copied") : t("c_copy")}
        </button>
        <button type="button" onClick={onPdf} disabled={pdf === "busy"} className="btn btn-ghost" data-testid="download-pdf">
          <DownloadIcon width={18} height={18} /> {pdf === "busy" ? t("c_pdf_busy") : t("c_pdf")}
        </button>
        <button type="button" onClick={() => window.print()} className="btn btn-ghost" data-testid="print-complaint">
          <PrinterIcon width={18} height={18} /> {t("c_print")}
        </button>
        <span role="status" aria-live="polite" className="text-sm font-semibold text-safe">
          {copied === "ok" && t("c_copied_msg")}
          {copied === "fail" && <span className="text-scam">{t("c_copy_fail")}</span>}
          {pdf === "fail" && <span className="text-scam">{t("c_pdf_fail")}</span>}
        </span>
      </div>
    </section>
  );
}
