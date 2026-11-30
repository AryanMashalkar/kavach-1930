"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRecorder } from "@/hooks/useRecorder";
import { useLang, type Key } from "@/lib/i18n";
import { AUDIO_EXTS, IMAGE_EXTS, MAX_UPLOAD_BYTES } from "@/lib/types";
import { MicIcon, PasteIcon, StopIcon, UploadIcon } from "./icons";

type Tab = "upload" | "record" | "paste";
const TABS: { id: Tab; label: Key; Icon: typeof MicIcon }[] = [
  { id: "upload", label: "tab_upload", Icon: UploadIcon },
  { id: "record", label: "tab_record", Icon: MicIcon },
  { id: "paste", label: "tab_paste", Icon: PasteIcon },
];
const ACCEPT = [...AUDIO_EXTS, ...IMAGE_EXTS].map((e) => `.${e}`).join(",");
const mb = (b: number) => (b / (1024 * 1024)).toFixed(1);

export function validateFile(file: { name: string; size: number }): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (![...AUDIO_EXTS, ...IMAGE_EXTS].includes(ext)) {
    return `"${file.name}" is not a supported file type. Use mp3, m4a, wav, ogg or webm audio, or a png, jpg or webp screenshot.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `"${file.name}" is ${mb(file.size)} MB. The limit is 15 MB, please choose a smaller file.`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  return null;
}

interface Props {
  busy: boolean;
  onFile: (file: File | Blob, fileName: string) => void;
  onText: (text: string) => void;
  /** Text shared into the app (Android share target); opens the Paste tab pre-filled. */
  initialText?: string;
}

export function InputPanel({ busy, onFile, onText, initialText }: Props) {
  const { t } = useLang();
  const [tab, setTab] = useState<Tab>("upload");
  const [text, setText] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialText) {
      setText(initialText);
      setTab("paste");
    }
  }, [initialText]);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      const problem = validateFile(file);
      setFileError(problem);
      if (!problem) onFile(file, file.name);
      if (inputRef.current) inputRef.current.value = "";
    },
    [onFile],
  );

  const handleRecorded = useCallback(
    (blob: Blob, name: string) => {
      if (blob.size > MAX_UPLOAD_BYTES) return;
      onFile(blob, name);
    },
    [onFile],
  );
  const recorder = useRecorder(handleRecorded);

  const submitText = () => {
    if (text.trim().length < 5) {
      setPasteError("Paste the message or call transcript first (at least a few words).");
      return;
    }
    setPasteError(null);
    onText(text);
  };

  const mm = String(Math.floor(recorder.seconds / 60)).padStart(2, "0");
  const ss = String(recorder.seconds % 60).padStart(2, "0");

  return (
    <div className="card p-4 sm:p-5">
      <div role="tablist" aria-label={t("input_mode")} className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            role="tab"
            type="button"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => setTab(id)}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl text-sm font-bold ${tab === id ? "bg-surface text-ink shadow" : "text-muted hover:text-ink"}`}
          >
            <Icon width={18} height={18} /> {t(label)}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === "upload" && (
          <div role="tabpanel" id="panel-upload" aria-labelledby="tab-upload">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center ${dragging ? "border-accent bg-surface-2" : "border-line"}`}
            >
              <UploadIcon width={28} height={28} className="text-accent-text" />
              <span className="font-bold">{t("drop_text")}</span>
              <span className="text-sm text-muted">{t("drop_sub")}</span>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                data-testid="file-input"
                aria-label="Upload a call recording or screenshot"
                className="sr-only"
                disabled={busy}
                onChange={(e) => handleFiles(e.target.files)}
              />
            </label>
            {fileError && (
              <p role="alert" className="mt-3 rounded-xl bg-scam-soft p-3 text-sm font-semibold text-scam">
                {fileError}
              </p>
            )}
          </div>
        )}

        {tab === "record" && (
          <div role="tabpanel" id="panel-record" aria-labelledby="tab-record" className="flex flex-col items-center gap-3 py-4 text-center">
            {recorder.state === "recording" ? (
              <>
                <p className="num flex items-center gap-2 text-3xl font-extrabold" aria-live="polite">
                  <span className="pulse-ring inline-block h-3.5 w-3.5 rounded-full bg-scam" /> {t("rec_now")} {mm}:{ss}
                </p>
                <button type="button" onClick={recorder.stop} className="btn btn-primary w-full sm:w-auto">
                  <StopIcon width={18} height={18} /> {t("rec_stop")}
                </button>
              </>
            ) : (
              <>
                <p className="text-sm text-muted">{t("rec_hint")}</p>
                <button type="button" onClick={recorder.start} disabled={busy || recorder.state === "requesting"} className="btn btn-primary w-full sm:w-auto">
                  <MicIcon width={18} height={18} /> {recorder.state === "requesting" ? t("rec_wait") : t("rec_start")}
                </button>
              </>
            )}
            {recorder.message && (
              <p role="alert" className="w-full rounded-xl bg-warn-soft p-3 text-sm font-semibold text-warn">
                {recorder.message}
              </p>
            )}
          </div>
        )}

        {tab === "paste" && (
          <div role="tabpanel" id="panel-paste" aria-labelledby="tab-paste">
            <label htmlFor="paste-text" className="sr-only">
              Paste a suspicious message or call transcript
            </label>
            <textarea
              id="paste-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder={t("paste_ph")}
              className="w-full resize-y rounded-2xl border border-line bg-bg p-3 text-base text-ink placeholder:text-muted"
            />
            {pasteError && (
              <p role="alert" className="mt-2 text-sm font-semibold text-scam">
                {pasteError}
              </p>
            )}
            <button type="button" onClick={submitText} disabled={busy} className="btn btn-primary mt-3 w-full">
              {t("paste_btn")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
