"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAnalyze } from "@/hooks/useAnalyze";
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
  const { phase, steps, result, error, notice, runId, run, reset } = useAnalyze();
  const [activeSample, setActiveSample] = useState<string | null>(null);
  const traceRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const busy = phase === "running";

  useEffect(() => {
    if (runId > 0) traceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [runId]);

  useEffect(() => {
    if (phase === "done") resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [phase]);

  const runSample = useCallback(
    (id: string) => {
      setActiveSample(id);
      run({ sampleId: id });
    },
    [run],
  );
  const onFile = useCallback(
    (file: File | Blob, fileName: string) => {
      setActiveSample(null);
      run({ file, fileName });
    },
    [run],
  );
  const onText = useCallback(
    (text: string) => {
      setActiveSample(null);
      run({ text });
    },
    [run],
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Check a call or message</h1>
      <p lang="hi" className="mt-1 text-lg font-semibold text-accent-text">संदिग्ध कॉल या मैसेज जाँचें</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        <span data-testid="playbook-version" className="num">
          Playbook v{playbookVersion} &middot; updated {playbookUpdated}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LockIcon width={14} height={14} /> Nothing you upload is stored.
        </span>
      </div>

      <div className="mt-5">
        <InputPanel busy={busy} onFile={onFile} onText={onText} />
      </div>

      <section aria-label="Samples" className="mt-5">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted">Try a sample (all fictional)</h2>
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
              {s.label_en}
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
            <h2 className="text-lg font-extrabold text-warn">We could not analyse that</h2>
            <p className="mt-2">{error}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" className="btn btn-primary" onClick={() => runSample(samples[0].id)}>
                Try a sample
              </button>
              <button type="button" className="btn btn-ghost" onClick={reset}>
                Dismiss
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
