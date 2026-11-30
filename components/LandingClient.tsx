"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AVG_LOSS_RS, formatRupees, readImpact, type Impact } from "@/lib/impact";
import { useLang } from "@/lib/i18n";
import { AGENTS } from "@/lib/types";
import { ArrowIcon, LockIcon, MicIcon, ShieldIcon, UploadIcon, ClockIcon } from "./icons";

const STATS = [
  { v: "Rs 22,845 crore", en: "lost to cyber fraud by Indians in 2024", hi: "2024 में भारतीयों ने साइबर ठगी में गँवाए", url: "https://inc42.com/buzz/indians-lost-inr-22845-cr-to-cyber-fraud-in-2024-govt", src: "Inc42" },
  { v: "+206%", en: "rise in losses over 2023 (Rs 7,465 crore)", hi: "2023 (Rs 7,465 करोड़) की तुलना में बढ़ोतरी", url: "https://scroll.in/latest/1084796/indians-lost-rs-22845-crore-to-cyber-fraud-in-2024-a-206-rise-from-previous-year-centre", src: "Scroll.in" },
  { v: "36.37 lakh", en: "financial fraud incidents reported in 2024", hi: "2024 में दर्ज वित्तीय ठगी की घटनाएँ", url: "https://www.theweek.in/wire-updates/business/2025/07/22/del23-lsq-cyber-fraud.html", src: "The Week (PTI)" },
];

export function LandingClient() {
  const { t, lang } = useLang();
  const [impact, setImpact] = useState<Impact | null>(null);
  useEffect(() => setImpact(readImpact()), []);
  const hiTitle = lang === "hi";

  const steps = [
    { icon: <UploadIcon width={26} height={26} />, t: t("how1_t"), d: t("how1_d") },
    { icon: <ShieldIcon width={26} height={26} />, t: t("how2_t"), d: t("how2_d") },
    { icon: <ClockIcon width={26} height={26} />, t: t("how3_t"), d: t("how3_d") },
  ];

  return (
    <>
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-12 sm:pt-20">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#ffc88a]">
            <ShieldIcon width={16} height={16} /> {t("hero_badge")}
          </p>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            {t("hero_title_a")} <span className="text-[#ffad5c]">{t("hero_title_b")}</span> {t("hero_title_c")}
          </h1>
          {!hiTitle && (
            <p lang="hi" className="mt-3 max-w-2xl text-xl font-semibold text-[#ffd6ad]">
              {t("hero_sub")}
            </p>
          )}
          <p className="mt-5 max-w-xl text-base text-white/80 sm:text-lg">{t("hero_body")}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/analyze" data-testid="cta-analyze" className="btn btn-primary text-lg">
              {t("cta_check")} <ArrowIcon />
            </Link>
            <Link href="/guard" data-testid="cta-guard" className="btn border border-white/40 text-lg text-white hover:bg-white/10">
              <MicIcon /> {t("cta_guard")}
            </Link>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-white/70">
            <LockIcon width={16} height={16} /> {t("privacy_short")}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-12" aria-labelledby="decoy-h">
        <div data-testid="decoy-card" className="overflow-hidden rounded-3xl border border-line bg-[#0b141a] p-6 text-[#e9edef] shadow-xl sm:p-8">
          <span className="rounded-full bg-[#25d366] px-2.5 py-0.5 text-xs font-extrabold text-[#0b141a]">{lang === "hi" ? "नया" : "New"}</span>
          <h2 id="decoy-h" className="mt-3 text-2xl font-extrabold tracking-tight">{lang === "hi" ? "कवच डिकॉय: ठग को उसी के खेल में उलझाएँ" : "Kavach Decoy: waste the scammer's time"}</h2>
          <p className="mt-2 max-w-3xl text-sm text-[#aebac1]">
            {lang === "hi"
              ? "कमला देवी जी, इंदौर की एक धीमी और उलझी हुई 68 वर्षीय दादी, ठग को घंटों बातों में रखती हैं और उससे उसकी UPI ID, नंबर और लिंक उगलवाती हैं। आप हर जवाब खुद भेजते हैं; कवच कभी पैसा, OTP या निजी जानकारी नहीं देता।"
              : "Kamla Devi ji, a slow, confused 68-year-old from Indore, keeps a scammer typing while he reveals his UPI ID, number and link. You send every reply yourself; Kavach never shares money, OTPs or personal data."}
          </p>
          <Link href="/decoy" className="btn mt-4 bg-[#25d366] font-extrabold text-[#0b141a] hover:bg-[#3ee27b]">{lang === "hi" ? "डेमो देखें" : "Watch a demo"} <ArrowIcon /></Link>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-4 pt-12" aria-labelledby="sec-h" data-testid="security-toolkit">
        <p className="text-xs font-extrabold uppercase tracking-widest text-accent-text">{lang === "hi" ? "सुरक्षा टूलकिट" : "Security toolkit"}</p>
        <h2 id="sec-h" className="mt-1 text-2xl font-extrabold tracking-tight">{lang === "hi" ? "भुगतान या क्लिक से पहले जाँचें, और जानें कवच ख़ुद कितना सुरक्षित है" : "Check before you pay or click, and see how Kavach defends itself"}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { href: "/xray", t: lang === "hi" ? "लिंक एक्स-रे" : "Link X-ray", d: lang === "hi" ? "संदिग्ध लिंक सुरक्षित खोलें: रीडायरेक्ट, डोमेन की उम्र, प्रमाणपत्र, ब्रांड की नक़ल।" : "Open a suspicious link safely: redirects, domain age, certificate, brand impersonation." },
            { href: "/qr", t: lang === "hi" ? "QR / UPI स्कैनर" : "QR / UPI Scanner", d: lang === "hi" ? "स्कैन से पहले जानें कि QR आपके खाते से कितना भेजेगा, और किसे।" : "Know how much a QR will send from your account, and to whom, before you scan." },
            { href: "/security", t: lang === "hi" ? "सुरक्षा" : "Security", d: lang === "hi" ? "ख़तरे का मॉडल, OWASP LLM मानचित्रण, SSRF सुरक्षा, गोपनीयता।" : "Threat model, OWASP LLM mapping, SSRF protections, privacy by design." },
          ].map((x) => (
            <li key={x.href}>
              <Link href={x.href} className="card block h-full p-4 hover:border-accent">
                <span className="text-lg font-extrabold">{x.t}</span>
                <span className="mt-1 block text-sm text-muted">{x.d}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12" aria-labelledby="stats-h">
        <h2 id="stats-h" className="text-2xl font-extrabold tracking-tight">{t("stats_title")}</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {STATS.map((s) => (
            <li key={s.v} data-testid="stat" className="card p-5">
              <p className="num text-3xl font-extrabold text-scam">{s.v}</p>
              <p className="mt-1 text-sm font-semibold">{lang === "hi" ? s.hi : s.en}</p>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="tap mt-1 text-xs font-bold text-accent-text underline">
                {t("stat_source")}: {s.src}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">{t("stats_note")}</p>
      </section>

      <section className="bg-surface-2/60 py-12" aria-labelledby="how-h">
        <div className="mx-auto max-w-5xl px-4">
          <h2 id="how-h" className="text-2xl font-extrabold tracking-tight">{t("how_title")}</h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={i} className="card p-5">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-ink">{s.icon}</span>
                <p className="mt-3 font-extrabold"><span className="num text-accent-text">{i + 1}.</span> {s.t}</p>
                <p className="mt-1 text-sm text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/analyze" className="btn btn-primary">{t("cta_check")} <ArrowIcon /></Link>
            <Link href="/guard" className="btn btn-ghost">{t("teaser_guard_cta")}</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card p-5">
            <h2 className="text-xl font-extrabold">{t("teaser_guard_t")}</h2>
            <p className="mt-2 text-sm text-muted">{t("teaser_guard_d")}</p>
          </div>
          <div className="card p-5">
            <h2 className="flex flex-wrap items-center gap-2 text-xl font-extrabold">
              {t("teaser_api_t")}
              <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-bold text-warn">{t("teaser_api_badge")}</span>
            </h2>
            <p className="mt-2 text-sm text-muted">{t("teaser_api_d")}</p>
            <div className="mt-1 flex flex-wrap gap-x-3">
              <Link href="/developers" className="tap text-sm font-bold text-accent-text underline">{lang === "hi" ? "API देखें" : "See the API"}</Link>
              <Link href="/console" className="tap text-sm font-bold text-accent-text underline">{lang === "hi" ? "फ़्रॉड कंसोल" : "Fraud console"}</Link>
              <Link href="/business" className="tap text-sm font-bold text-accent-text underline">{lang === "hi" ? "निवेशक पेज देखें" : "See the business case"}</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-12" aria-labelledby="impact-h">
        <div className="card p-5" data-testid="impact">
          <h2 id="impact-h" className="text-xl font-extrabold">{t("impact_title")}</h2>
          <dl className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm font-bold text-muted">{t("impact_checks")}</dt>
              <dd data-testid="impact-checks" className="num text-3xl font-extrabold">{impact?.checks ?? 0}</dd>
            </div>
            <div>
              <dt className="text-sm font-bold text-muted">{t("impact_scams")}</dt>
              <dd data-testid="impact-scams" className="num text-3xl font-extrabold text-scam">{impact?.scams ?? 0}</dd>
            </div>
            <div>
              <dt className="text-sm font-bold text-muted">{t("impact_rupees")}</dt>
              <dd data-testid="impact-rupees" className="num text-3xl font-extrabold text-safe">{formatRupees((impact?.scams ?? 0) * AVG_LOSS_RS)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">{t("impact_note", { n: formatRupees(AVG_LOSS_RS) })}</p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-12">
        <h2 className="text-2xl font-extrabold tracking-tight">{t("agents_title")}</h2>
        <p className="mt-2 max-w-2xl text-muted">{t("agents_body")}</p>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2">
          {AGENTS.map((a, i) => (
            <li key={a.id} className="card flex items-start gap-3 p-4">
              <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-extrabold text-accent-ink">{i + 1}</span>
              <div>
                <p className="font-bold">{a.name}</p>
                <p className="text-sm text-muted">{a.blurb}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-14">
        <div className="card p-5">
          <h2 className="text-xl font-extrabold">{t("privacy_title")}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>{t("privacy_1")}</li>
            <li>{t("privacy_2")}</li>
            <li>{t("privacy_3")}</li>
          </ul>
        </div>
      </section>
    </>
  );
}
