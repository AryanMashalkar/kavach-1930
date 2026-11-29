"use client";

import { useLang } from "@/lib/i18n";

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="no-print mx-auto max-w-5xl px-4 py-10 text-sm text-muted">
      <p>
        {t("footer")}{" "}
        <a className="tap font-bold text-accent-text underline" href="tel:1930">1930</a>.
      </p>
    </footer>
  );
}
