"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SIM_CHUNKS, SIM_INTERVAL_MS, simTranscript } from "@/data/simcall";
import { GUARD_MIN_ALARM_SCORE, type GuardFlag, type GuardResponse } from "@/lib/guard-types";

export type GuardMode = "idle" | "sim" | "mic" | "ended";
export const MIC_CHUNK_MS = 8000;

export type MicProblem = "unsupported" | "denied" | "nomic" | "failed" | null;

async function postChunk(body: { transcript: string } | FormData, signal: AbortSignal): Promise<GuardResponse> {
  const isForm = body instanceof FormData;
  const res = await fetch("/api/guard", {
    method: "POST",
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`guard ${res.status}`);
  return (await res.json()) as GuardResponse;
}

/** Plays a repeating two-tone siren with WebAudio. Returns a stop function. Silent no-op when audio is unavailable. */
export function startAlarmTone(): () => void {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return () => {};
    const ctx = new Ctx();
    void ctx.resume().catch(() => {});
    const gain = ctx.createGain();
    gain.gain.value = 0.18;
    gain.connect(ctx.destination);
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.connect(gain);
    osc.start();
    let high = true;
    const flip = () => {
      osc.frequency.setValueAtTime(high ? 960 : 640, ctx.currentTime);
      high = !high;
    };
    flip();
    const timer = setInterval(flip, 380);
    return () => {
      clearInterval(timer);
      try {
        osc.stop();
        void ctx.close();
      } catch {
        /* already closed */
      }
    };
  } catch {
    return () => {};
  }
}

export function useGuard() {
  const [mode, setMode] = useState<GuardMode>("idle");
  const [chunkCount, setChunkCount] = useState(0);
  const [data, setData] = useState<GuardResponse | null>(null);
  const [alarm, setAlarm] = useState(false);
  const [alarmShown, setAlarmShown] = useState(false);
  const [micProblem, setMicProblem] = useState<MicProblem>(null);
  const [serviceError, setServiceError] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const runRef = useRef(0);
  const alarmFired = useRef(false);
  const stopToneRef = useRef<(() => void) | null>(null);
  const transcriptRef = useRef("");

  const stopTone = useCallback(() => {
    stopToneRef.current?.();
    stopToneRef.current = null;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(0);
  }, []);

  const fireAlarm = useCallback(() => {
    if (alarmFired.current) return;
    alarmFired.current = true;
    setAlarm(true);
    setAlarmShown(true);
    try {
      if ("vibrate" in navigator) navigator.vibrate([400, 150, 400, 150, 800]);
    } catch {
      /* vibration not available */
    }
    stopToneRef.current = startAlarmTone();
  }, []);

  const applyResponse = useCallback(
    (r: GuardResponse) => {
      setData(r);
      setNote(r.note ?? null);
      setServiceError(false);
      transcriptRef.current = r.transcript;
      if (r.score >= GUARD_MIN_ALARM_SCORE && r.verdict === "SCAM") fireAlarm();
    },
    [fireAlarm],
  );

  const releaseMic = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const stop = useCallback(() => {
    runRef.current += 1;
    abortRef.current?.abort();
    releaseMic();
    setMode((m) => (m === "sim" || m === "mic" ? "ended" : m));
  }, [releaseMic]);

  // Dismissing the alarm (close, Escape, "I hung up") also ends the call guard,
  // so no further chunks are analysed after the user has acted.
  const dismissAlarm = useCallback(() => {
    stop();
    stopTone();
    setAlarm(false);
  }, [stop, stopTone]);

  const reset = useCallback(() => {
    stop();
    stopTone();
    alarmFired.current = false;
    transcriptRef.current = "";
    setMode("idle");
    setData(null);
    setChunkCount(0);
    setAlarm(false);
    setAlarmShown(false);
    setMicProblem(null);
    setServiceError(false);
    setNote(null);
  }, [stop, stopTone]);

  const startSim = useCallback(async () => {
    reset();
    const myRun = runRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    setMode("sim");
    for (let i = 1; i <= SIM_CHUNKS.length; i++) {
      if (runRef.current !== myRun) return;
      try {
        const r = await postChunk({ transcript: simTranscript(i) }, controller.signal);
        if (runRef.current !== myRun) return;
        setChunkCount(i);
        applyResponse(r);
      } catch {
        if (runRef.current !== myRun) return;
        setServiceError(true);
      }
      if (i < SIM_CHUNKS.length) await new Promise((res) => setTimeout(res, SIM_INTERVAL_MS));
    }
    if (runRef.current === myRun) setMode("ended");
  }, [reset, applyResponse]);

  const recordOne = useCallback((stream: MediaStream, ms: number) => {
    return new Promise<Blob | null>((resolve) => {
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size > 0 && parts.push(e.data);
      rec.onstop = () => resolve(parts.length ? new Blob(parts, { type: rec.mimeType || "audio/webm" }) : null);
      rec.onerror = () => resolve(null);
      rec.start();
      setTimeout(() => rec.state === "recording" && rec.stop(), ms);
    });
  }, []);

  const startMic = useCallback(async () => {
    reset();
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicProblem("unsupported");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = (err as DOMException)?.name;
      setMicProblem(name === "NotAllowedError" || name === "SecurityError" ? "denied" : name === "NotFoundError" ? "nomic" : "failed");
      return;
    }
    streamRef.current = stream;
    const myRun = runRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    setMode("mic");
    let n = 0;
    while (runRef.current === myRun) {
      const blob = await recordOne(stream, MIC_CHUNK_MS);
      if (runRef.current !== myRun) return;
      if (!blob) continue;
      const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
      const form = new FormData();
      form.append("audio", blob, `chunk.${ext}`);
      form.append("transcript", transcriptRef.current);
      try {
        const r = await postChunk(form, controller.signal);
        if (runRef.current !== myRun) return;
        n += 1;
        setChunkCount(n);
        applyResponse(r);
      } catch {
        if (runRef.current !== myRun) return;
        setServiceError(true);
      }
    }
  }, [reset, recordOne, applyResponse]);

  useEffect(
    () => () => {
      runRef.current += 1;
      abortRef.current?.abort();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      stopToneRef.current?.();
    },
    [],
  );

  const flags: GuardFlag[] = data?.flags ?? [];
  return { mode, chunkCount, data, flags, alarm, alarmShown, micProblem, serviceError, note, startSim, startMic, stop, reset, dismissAlarm };
}
