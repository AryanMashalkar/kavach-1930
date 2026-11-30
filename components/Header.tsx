"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLang, type Key } from "@/lib/i18n";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { useL } from "./useL";

const NAV: { href: string; key: Key }[] = [
  { href: "/", key: "nav_home" },
  { href: "/analyze", key: "nav_analyze" },
  { href: "/guard", key: "nav_guard" },
  { href: "/rescue", key: "nav_rescue" },
];

const DECOY = { href: "/decoy", en: "Decoy", hi: "डिकॉय" };

const MORE: { href: string; en: string; hi: string; d_en: string; d_hi: string }[] = [
  { href: "/decoy", en: "Kavach Decoy", hi: "कवच डिकॉय", d_en: "AI scam-baiting: waste a scammer's time", d_hi: "AI ठग-उलझाव: ठग का समय बर्बाद करें" },
  { href: "/xray", en: "Link X-ray", hi: "लिंक एक्स-रे", d_en: "Safely inspect a suspicious link", d_hi: "संदिग्ध लिंक को सुरक्षित जाँचें" },
  { href: "/qr", en: "QR / UPI Scanner", hi: "QR / UPI स्कैनर", d_en: "Know what a QR will do before you pay", d_hi: "भुगतान से पहले जानें QR क्या करेगा" },
  { href: "/lookup", en: "Suspect Lookup", hi: "संदिग्ध जाँच", d_en: "Check a number, UPI ID or link", d_hi: "नंबर, UPI ID या लिंक जाँचें" },
  { href: "/academy", en: "Academy", hi: "अकादमी", d_en: "Scam simulator and certificate", d_hi: "ठगी सिमुलेटर और प्रमाणपत्र" },
  { href: "/pulse", en: "Scam Pulse", hi: "ठगी नब्ज़", d_en: "Trends and state heat map", d_hi: "चलन और राज्यवार हीट मैप" },
  { href: "/console", en: "Fraud Console", hi: "फ़्रॉड कंसोल", d_en: "For bank analysts", d_hi: "बैंक विश्लेषकों के लिए" },
  { href: "/developers", en: "API for developers", hi: "डेवलपर API", d_en: "Screen messages with one call", d_hi: "एक कॉल से संदेश जाँचें" },
  { href: "/business", en: "Business", hi: "व्यवसाय", d_en: "Market, model and roadmap", d_hi: "बाज़ार, मॉडल और रोडमैप" },
  { href: "/architecture", en: "Architecture", hi: "आर्किटेक्चर", d_en: "How the agents work", d_hi: "एजेंट कैसे काम करते हैं" },
  { href: "/eval", en: "Evaluation", hi: "मूल्यांकन", d_en: "Measured accuracy", d_hi: "मापी गई सटीकता" },
  { href: "/security", en: "Security", hi: "सुरक्षा", d_en: "Threat model and OWASP LLM mapping", d_hi: "ख़तरे का मॉडल और OWASP LLM मानचित्रण" },
];

export function Header() {
  const pathname = usePathname();
  const { lang, setLang, t } = useLang();
  const L = useL();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const moreActive = MORE.some((m) => pathname === m.href);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const item = (active: boolean) =>
    `inline-flex min-h-11 items-center justify-center rounded-full px-1.5 text-center text-[0.8rem] font-bold leading-tight sm:px-3.5 sm:text-sm ${active ? "bg-surface-2 text-ink" : "text-muted hover:text-ink"}`;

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
              <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={item(active)}>
                {t(n.key)}
              </Link>
            );
          })}
          <Link href={DECOY.href} aria-current={pathname === DECOY.href ? "page" : undefined} className={item(pathname === DECOY.href).replace("inline-flex", "hidden sm:inline-flex")}>
            {L(DECOY.en, DECOY.hi)}
          </Link>
          <div ref={wrapRef} className="contents">
            <button
              type="button"
              data-testid="more-menu"
              aria-expanded={open}
              aria-controls="more-panel"
              aria-haspopup="true"
              onClick={() => setOpen((v) => !v)}
              className={`${item(moreActive || open)} gap-1`}
            >
              {L("More", "और")}
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={open ? "rotate-180" : ""}><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            {open && (
              <div id="more-panel" data-testid="more-panel" className="absolute inset-x-3 top-full z-50 mt-1 rounded-2xl border border-line bg-surface p-2 shadow-2xl sm:inset-x-auto sm:right-4 sm:w-80">
                <ul>
                  {MORE.map((m) => (
                    <li key={m.href}>
                      <Link href={m.href} aria-current={pathname === m.href ? "page" : undefined} className="flex min-h-12 flex-col justify-center rounded-xl px-3 py-1.5 hover:bg-surface-2">
                        <span className="text-sm font-extrabold">{L(m.en, m.hi)}</span>
                        <span className="text-xs text-muted">{L(m.d_en, m.d_hi)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
