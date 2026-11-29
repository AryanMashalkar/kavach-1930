"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { SpeakerIcon, StopIcon } from "./icons";

/** Reads the Hindi explanation aloud with the browser voice (hi-IN). Never throws; shows a fallback message when unsupported. */
export function ExplainParents({ text }: { text: string }) {
  const { t } = useLang();
  const [state, setState] = useState<"idle" | "speaking" | "unsupported" | "novoice">("idle");
  const active = useRef(false);

  useEffect(
    () => () => {
      try {
        if (active.current) window.speechSynthesis?.cancel();
      } catch {
        /* ignore */
      }
    },
    [],
  );

  const stop = () => {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* ignore */
    }
    active.current = false;
    setState((s) => (s === "speaking" ? "idle" : s));
  };

  const speak = () => {
    try {
      const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
      if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
        setState("unsupported");
        return;
      }
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "hi-IN";
      u.rate = 0.9;
      const voices = synth.getVoices?.() ?? [];
      const hindi = voices.find((v) => v.lang?.toLowerCase().startsWith("hi"));
      if (hindi) u.voice = hindi;
      u.onend = () => {
        active.current = false;
        setState("idle");
      };
      u.onerror = () => {
        active.current = false;
        setState("idle");
      };
      active.current = true;
      synth.speak(u);
      setState(voices.length > 0 && !hindi ? "novoice" : "speaking");
    } catch {
      setState("unsupported");
    }
  };

  const speaking = state === "speaking" || state === "novoice";
  return (
    <div data-testid="explain-parents">
      <button type="button" onClick={speaking ? stop : speak} className="btn btn-ghost" data-testid="explain-btn">
        {speaking ? <StopIcon width={18} height={18} /> : <SpeakerIcon width={18} height={18} />}
        <span lang={speaking ? undefined : "hi"}>{speaking ? t("explain_stop") : t("explain_parents")}</span>
      </button>
      {(state === "novoice" || state === "unsupported") && (
        <div role="status" data-testid="explain-fallback" className="mt-2 rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
          {state === "novoice" ? t("explain_nov") : t("explain_unsup")}
        </div>
      )}
      {state !== "idle" && (
        <div className="mt-2 rounded-xl border border-line bg-bg p-3 text-sm">
          <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{t("explain_text_title")}</p>
          <p lang="hi" className="mt-1">{text}</p>
        </div>
      )}
    </div>
  );
}
