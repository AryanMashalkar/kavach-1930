"use client";

import { useLang } from "@/lib/i18n";

/** Page-chrome translator for pages whose long-form copy stays in English: L(en, hi). */
export function useL() {
  const { lang } = useLang();
  return (en: string, hi: string) => (lang === "hi" ? hi : en);
}
