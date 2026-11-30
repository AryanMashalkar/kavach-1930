"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAnalyze } from "@/hooks/useAnalyze";
import { useLang } from "@/lib/i18n";
import { OUT_LANGS, outLangName, isLocalOutLang } from "@/lib/types";
import { useL } from "./useL";
import { AgentStepper } from "./AgentStepper";
import { InputPanel } from "./InputPanel";
import { ChatIcon, LockIcon, PhoneIcon } from "./icons";
import { Results } from "./Results";

export interface SampleMeta {
  id: string;
  label_en: string;
  label_hi: string;
  blurb_en: string;
  kind: "call" | "chat";
}

interface Props {
  samples: SampleMeta[];
  playbookVersion: string;
  playbookUpdated: string;
}

export function AnalyzeClient({ samples, playbookVersion, playbookUpdated }: Props) {
  const { t, lang } = useLang();
  const { phase, steps, result, error, notice, runId, run, reset } = useAnalyze();
  const L = useL();
  const [activeSample, setActiveSample] = useState<string | null>(null);
  const [outLang, setOutLang] = useState("en");
  const [sharedText, setSharedText] = useState<string | undefined>();
  const [shareNote, setShareNote] = useState<string | null>(null);
  const traceRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const busy = phase === "running";

  useEffect(() => {
    let saved = "en";
    try {
      saved = localStorage.getItem("kavach-outlang") ?? "en";
      if (OUT_LANGS.some((l) => l.code === saved)) setOutLang(saved);
      else saved = "en";
    } catch {}
    const q = new URLSearchParams(window.location.search);
    const shared = q.get("shared");
    if (shared) setSharedText(shared.slice(0, 20000));
    if (q.get("share") === "file_unsupported") setShareNote("file_unsupported");
    if (q.get("share") === "file") {
      (async () => {
        try {
          const cache = await caches.open("kavach-share");
          const res = await cache.match("/shared-media");
          if (!res) return;
          const blob = await res.blob();
          const name = res.headers.get("x-file-name") || "shared-screenshot.png";
          await cache.delete("/shared-media");
          setShareNote("file_loaded");
          run({ file: blob, fileName: name, outLang: saved });
        } catch {}
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickLang = (code: string) => {
    setOutLang(code);
    try { localStorage.setItem("kavach-outlang", code); } catch {}
  };

  useEffect(() => {
    if (runId > 0) traceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [runId]);

  useEffect(() => {
    if (phase === "done") resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [phase]);

  const runSample = useCallback(
    (id: string) => {
      setActiveSample(id);
      run({ sampleId: id, outLang });
    },
    [run, outLang],
  );
  const onFile = useCallback(
    (file: File | Blob, fileName: string) => {
      setActiveSample(null);
      run({ file, fileName, outLang });
    },
    [run, outLang],
  );
  const onText = useCallback(
    (text: string) => {
      setActiveSample(null);
      run({ text, outLang });
    },
    [run, outLang],
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("an_title")}</h1>
      <p lang={lang === "en" ? "hi" : "en"} className="mt-1 text-lg font-semibold text-accent-text">{t("an_sub")}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        <span data-testid="playbook-version" className="num">
          {t("playbook", { v: playbookVersion, d: playbookUpdated })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LockIcon width={14} height={14} /> {t("privacy_short")}
        </span>
      </div>

      {shareNote && (
        <p role="status" className="mt-4 rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
          {shareNote === "file_loaded"
            ? L("Screenshot received from Share. Analysing it now.", "शेयर से स्क्रीनशॉट मिला। अभी जाँच रहे हैं।")
            : L("The shared image could not be passed on. Install Kavach to your home screen and share again, or upload it below.", "साझा की गई तस्वीर आगे नहीं भेजी जा सकी। कवच को होम स्क्रीन पर इंस्टॉल करके फिर साझा करें, या नीचे अपलोड करें।")}
        </p>
      )}
      {sharedText && (
        <p role="status" className="mt-4 rounded-xl bg-safe-soft p-3 text-sm font-semibold text-safe">
          {L("Shared text loaded below. Review it and press Analyze.", "साझा किया गया टेक्स्ट नीचे लोड है। देखें और जाँचें दबाएँ।")}
        </p>
      )}
      <div className="mt-5">
        <InputPanel busy={busy} onFile={onFile} onText={onText} initialText={sharedText} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label htmlFor="out-lang" className="text-sm font-extrabold">{L("Explanation language", "समझाने की भाषा")}</label>
        <select
          id="out-lang"
          data-testid="out-lang"
          value={outLang}
          onChange={(e) => pickLang(e.target.value)}
          disabled={busy}
          className="min-h-11 rounded-xl border border-line bg-surface px-3 text-sm font-bold"
        >
          {OUT_LANGS.map((l) => (
            <option key={l.code} value={l.code}>{l.native}{l.code !== "en" && l.code !== "hi" ? ` (${l.name})` : ""}</option>
          ))}
        </select>
        {isLocalOutLang(outLang) && (
          <p data-testid="out-lang-note" className="w-full text-sm text-muted">
            {L(`${outLangName(outLang)} explanations are written by the live AI. In demo mode you will see English and Hindi plus a note.`, `${outLangName(outLang)} में समझाना लाइव AI से होता है। डेमो मोड में अंग्रेज़ी और हिंदी दिखेगी, साथ में एक सूचना।`)}
          </p>
        )}
      </div>

      <section aria-label="Samples" className="mt-5">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted">{t("try_sample")}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {samples.map((s) => (
            <button
              key={s.id}
              type="button"
              data-testid="sample-chip"
              data-sample={s.id}
              aria-pressed={activeSample === s.id}
              disabled={busy}
              onClick={() => runSample(s.id)}
              title={s.blurb_en}
              className="chip"
            >
              {s.kind === "call" ? <PhoneIcon width={16} height={16} /> : <ChatIcon width={16} height={16} />}
              {lang === "hi" ? s.label_hi : s.label_en}
            </button>
          ))}
        </div>
      </section>

      <div ref={traceRef} className="mt-6 scroll-mt-20 space-y-4" aria-live="polite">
        {notice && (
          <p role="status" className="rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
            {notice}
          </p>
        )}
        {phase !== "idle" && <AgentStepper steps={steps} />}

        {phase === "error" && error && (
          <section role="alert" data-testid="error-panel" className="card border-warn p-4 sm:p-5">
            <h2 className="text-lg font-extrabold text-warn">{t("err_title")}</h2>
            <p className="mt-2">{error}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" className="btn btn-primary" onClick={() => runSample(samples[0].id)}>
                {t("try_a_sample")}
              </button>
              <button type="button" className="btn btn-ghost" onClick={reset}>
                {t("dismiss")}
              </button>
            </div>
          </section>
        )}

        {phase === "done" && result && (
          <div ref={resultsRef} className="scroll-mt-20">
            <Results key={runId} r={result} />
          </div>
        )}
      </div>
    </div>
  );
}
