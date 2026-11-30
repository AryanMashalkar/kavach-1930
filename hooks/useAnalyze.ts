"use client";

import { useCallback, useRef, useState } from "react";
import { recordCheck } from "@/lib/impact";
import { saveSuspects } from "@/lib/suspects-store";
import type { AgentId, AnalysisResult, StreamEvent } from "@/lib/types";

export interface StepState {
  status: "pending" | "active" | "done";
  ms?: number;
  summary?: string;
}
export type Steps = Record<AgentId, StepState>;
export type Payload = ({ sampleId: string } | { text: string } | { file: File | Blob; fileName: string }) & { outLang?: string };

const IDLE: Steps = {
  intake: { status: "pending" },
  pattern: { status: "pending" },
  verifier: { status: "pending" },
  scorer: { status: "pending" },
  action: { status: "pending" },
  pii: { status: "pending" },
};

export function useAnalyze() {
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "error">("idle");
  const [steps, setSteps] = useState<Steps>(IDLE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setPhase("idle");
    setSteps(IDLE);
    setResult(null);
    setError(null);
    setNotice(null);
  }, []);

  const handleEvent = useCallback((e: StreamEvent) => {
    if (e.type === "step") {
      setSteps((s) => ({
        ...s,
        [e.agent]: e.status === "start" ? { status: "active" } : { status: "done", ms: e.ms, summary: e.summary },
      }));
    } else if (e.type === "fallback") {
      setSteps(IDLE);
      setNotice(e.reason);
    } else if (e.type === "result") {
      setResult(e.data);
      recordCheck(e.data.verdict);
      saveSuspects(e.data);
      setPhase("done");
    } else if (e.type === "error") {
      setError(e.message);
      setPhase("error");
    }
  }, []);

  const run = useCallback(
    async (payload: Payload) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setSteps(IDLE);
      setResult(null);
      setError(null);
      setNotice(null);
      setPhase("running");
      setRunId((n) => n + 1);

      try {
        let init: RequestInit;
        if ("file" in payload) {
          const form = new FormData();
          form.append("file", payload.file, payload.fileName);
          if (payload.outLang) form.append("outLang", payload.outLang);
          init = { method: "POST", body: form };
        } else {
          init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) };
        }
        const res = await fetch("/api/analyze", { ...init, signal: controller.signal });
        if (!res.body) throw new Error("No response from the server.");
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let finished = false;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const evt = JSON.parse(line) as StreamEvent;
            if (evt.type === "result" || evt.type === "error") finished = true;
            if (!controller.signal.aborted) handleEvent(evt);
          }
        }
        if (!finished && !controller.signal.aborted) {
          setError("The analysis ended unexpectedly. Please try again.");
          setPhase("error");
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error && err.message ? "Could not reach the analysis service. Check your connection and try again." : "Something went wrong.");
        setPhase("error");
      }
    },
    [handleEvent],
  );

  return { phase, steps, result, error, notice, runId, run, reset };
}
