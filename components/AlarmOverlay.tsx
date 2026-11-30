"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useLang } from "@/lib/i18n";
import { saveRescueContext } from "@/lib/rescue-context";
import { ShieldAlertIcon, XIcon } from "./icons";

interface Props {
  score: number;
  patterns: { name_en: string; name_hi: string }[];
  onDismiss: () => void;
}

/** Cinematic full-screen HANG UP NOW alarm. Escape, the close button or either action dismisses it. */
export function AlarmOverlay({ score, patterns, onDismiss }: Props) {
  const { t, lang } = useLang();
  const hungRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    hungRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDismiss();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onDismiss]);

  const toRescue = () => {
    saveRescueContext({ source: "guard", patterns, suspects: { phones: [], upi_ids: [], urls: [] }, complaint: null });
    onDismiss();
  };

  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="alarm-title" data-testid="alarm-overlay" className="alarm-overlay fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-y-auto p-6 text-center text-white">
      <button type="button" onClick={onDismiss} aria-label={t("a_close")} data-testid="alarm-close" className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 hover:bg-white/30">
        <XIcon width={26} height={26} />
      </button>
      <ShieldAlertIcon width={84} height={84} className="alarm-pop" />
      <h1 id="alarm-title" className="alarm-pop alarm-shake mt-4 text-5xl font-black leading-none tracking-tight sm:text-8xl">
        {t("a_hang")}
      </h1>
      <p lang="hi" className="alarm-pop mt-3 text-4xl font-extrabold sm:text-6xl">
        {t("a_fraud")}
      </p>
      <p className="num mt-5 text-xl font-bold">
        {t("a_risk")}: {score}/100
      </p>
      <p className="mt-1 max-w-xl text-lg font-semibold">
        {t("a_why")}
        {patterns.length > 0 && <>: {patterns.map((p) => (lang === "hi" ? p.name_hi : p.name_en)).join(", ")}</>}
      </p>
      <p className="mt-4 max-w-xl text-base text-white/90">{t("a_hint")}</p>
      <div className="mt-8 flex w-full max-w-md flex-col gap-3">
        <button ref={hungRef} type="button" onClick={onDismiss} data-testid="alarm-hung" className="btn btn-danger btn-lg">
          {t("a_hung")}
        </button>
        <Link href="/rescue" onClick={toRescue} data-testid="alarm-sent" className="btn btn-lg border border-white/70 text-white hover:bg-white/15">
          {t("a_sent")}
        </Link>
      </div>
    </div>
  );
}
