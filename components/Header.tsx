"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang, type Key } from "@/lib/i18n";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const NAV: { href: string; key: Key }[] = [
  { href: "/", key: "nav_home" },
  { href: "/analyze", key: "nav_analyze" },
  { href: "/guard", key: "nav_guard" },
  { href: "/rescue", key: "nav_rescue" },
  { href: "/business", key: "nav_business" },
];

export function Header() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLang();
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-2 px-3 sm:h-16 sm:flex-nowrap sm:px-4">
        <Link href="/" className="flex min-h-12 items-center gap-2 sm:min-h-11" aria-label="Kavach-1930 home">
          <LogoMark size={32} />
          <span className="text-base font-extrabold tracking-tight sm:text-lg">
            Kavach<span className="text-accent-text">-1930</span>
          </span>
        </Link>
        <div className="order-2 flex items-center gap-1 sm:order-3">
          <button
            type="button"
            data-testid="lang-toggle"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            aria-label={t("lang_toggle_label")}
            lang={lang === "en" ? "hi" : "en"}
            className="inline-flex min-h-11 items-center rounded-full border border-line px-3.5 text-sm font-extrabold text-accent-text hover:border-accent"
          >
            {t("lang_toggle")}
          </button>
          <ThemeToggle />
        </div>
        <nav aria-label="Main" className="order-3 grid w-full grid-cols-5 gap-1 pb-2 sm:order-2 sm:flex sm:w-auto sm:items-center sm:pb-0">
          {NAV.map((n) => {
            const active = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center justify-center rounded-full px-1.5 text-center text-[0.8rem] font-bold leading-tight sm:px-3.5 sm:text-sm ${active ? "bg-surface-2 text-ink" : "text-muted hover:text-ink"}`}
              >
                {t(n.key)}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
