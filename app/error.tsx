"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center" role="alert" data-testid="error-boundary">
      <h1 className="text-3xl font-extrabold">{t("e_title")}</h1>
      <p className="mt-3 text-muted">{t("e_body")}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <button type="button" onClick={reset} className="btn btn-primary">{t("e_retry")}</button>
        <Link href="/" className="btn btn-ghost">{t("e_home")}</Link>
      </div>
    </div>
  );
}
