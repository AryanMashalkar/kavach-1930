"use client";

import Link from "next/link";
import { useState } from "react";
import { ALERT_OF_WEEK, NEW_PATTERNS, PULSE_UPDATED, STATES, TRENDS, type StateStat } from "@/data/pulse";
import { useLang } from "@/lib/i18n";
import { useL } from "./useL";

const TILE = 56;
const GAP = 6;
const COLS = 9;
const ROWS = 8;

/** Five-step ramp from pale to deep red, readable in both themes. */
const RAMP = ["#f8e1b8", "#f3b56a", "#e8833a", "#c9482b", "#8f1d1d"];
const rampIndex = (v: number) => Math.min(RAMP.length - 1, Math.floor(v / 20));
const fmtRs = (n: number) => `Rs ${n.toLocaleString("en-IN")}`;

export function PulseClient() {
  const L = useL();
  const { lang } = useLang();
  const [sel, setSel] = useState<StateStat | null>(STATES.find((s) => s.code === "DL") ?? null);
  const max = Math.max(...TRENDS.map((t) => t.reports));
  const nameOf = (id: string) => TRENDS.find((t) => t.id === id)?.name[lang] ?? id;
  const ranked = [...STATES].sort((a, b) => b.index - a.index);

  const W = COLS * (TILE + GAP) + GAP;
  const H = ROWS * (TILE + GAP) + GAP;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{L("National Scam Pulse", "राष्ट्रीय ठगी नब्ज़")}</h1>
        <span className="rounded-full bg-warn-soft px-2.5 py-1 text-xs font-extrabold uppercase text-warn">{L("Demo data", "डेमो डेटा")}</span>
      </div>
      <p className="mt-2 max-w-3xl text-muted">{L("What the network-effect dashboard looks like once every check feeds the playbook. Every number on this page is invented for the prototype and is not a statistic about real incidents.", "हर जाँच के प्लेबुक में जुड़ने पर नेटवर्क-इफ़ेक्ट डैशबोर्ड ऐसा दिखेगा। इस पेज का हर आँकड़ा प्रोटोटाइप के लिए गढ़ा गया है और असली घटनाओं का आँकड़ा नहीं है।")} <span className="num">{L("Updated", "अपडेट")} {PULSE_UPDATED}.</span></p>

      <section aria-labelledby="alert-h" className="mt-5 rounded-2xl border-2 border-scam bg-scam-soft p-4 sm:p-5" data-testid="alert-of-week">
        <p className="text-xs font-extrabold uppercase tracking-wider text-scam">{L("Alert of the week", "इस हफ़्ते का अलर्ट")} · {L("Demo data", "डेमो डेटा")}</p>
        <h2 id="alert-h" className="mt-1 text-xl font-extrabold">{ALERT_OF_WEEK.title[lang]}</h2>
        <p className="mt-2" lang={lang}>{ALERT_OF_WEEK.body[lang]}</p>
        <p className="mt-2 font-bold">{ALERT_OF_WEEK.advice[lang]} <span className="num font-semibold text-muted">· {ALERT_OF_WEEK.reports.toLocaleString("en-IN")} {L("reports this week", "रिपोर्ट इस हफ़्ते")}</span></p>
      </section>

      <section aria-labelledby="trend-h" className="mt-8">
        <h2 id="trend-h" className="text-2xl font-extrabold">{L("Trending scam types", "चलन में ठगी के प्रकार")}</h2>
        <ol className="mt-3 space-y-2" data-testid="trend-list">
          {TRENDS.map((t, i) => (
            <li key={t.id} className="card p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-extrabold"><span className="num mr-2 text-muted">{i + 1}.</span>{t.name[lang]}</p>
                <p className="text-sm"><span className="num font-bold">{t.reports.toLocaleString("en-IN")}</span> <span className="text-muted">{L("reports", "रिपोर्ट")}</span> <span className={`num ml-2 font-extrabold ${t.change >= 0 ? "text-scam" : "text-safe"}`}>{t.change >= 0 ? "▲" : "▼"} {Math.abs(t.change)}%</span></p>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${t.name[lang]}: ${t.reports}`}>
                <div className="h-full rounded-full bg-accent" style={{ width: `${(t.reports / max) * 100}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">{L("Average reported loss", "औसत रिपोर्ट किया गया नुकसान")}: <span className="num font-bold">{fmtRs(t.avgLossRs)}</span></p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="map-h" className="mt-8">
        <h2 id="map-h" className="text-2xl font-extrabold">{L("India heat map by state", "राज्यवार भारत हीट मैप")}</h2>
        <p className="mt-1 text-sm text-muted">{L("A tile map: one tile per state or union territory, placed in rough geographic position (north at the top), not to scale. Colour is the demo risk index, 0 to 100.", "टाइल मैप: हर राज्य या केंद्र शासित प्रदेश के लिए एक टाइल, मोटे भौगोलिक स्थान पर (उत्तर ऊपर), पैमाने के अनुसार नहीं। रंग डेमो जोखिम सूचकांक (0 से 100) है।")}</p>
        <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_16rem]">
          <div className="card p-2 sm:p-3">
            <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={L("India tile heat map", "भारत टाइल हीट मैप")} className="mx-auto h-auto w-full max-w-xl" data-testid="heat-map">
              {STATES.map((s) => {
                const x = GAP + s.col * (TILE + GAP);
                const y = GAP + s.row * (TILE + GAP);
                const selected = sel?.code === s.code;
                return (
                  <g key={s.code} transform={`translate(${x} ${y})`} tabIndex={0} role="button" aria-label={`${s.name}: ${s.index}`} aria-pressed={selected} data-testid="state-tile" data-code={s.code} onClick={() => setSel(s)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSel(s))} className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[4px]">
                    <title>{`${s.name}: ${s.index}/100`}</title>
                    <rect width={TILE} height={TILE} rx={9} fill={RAMP[rampIndex(s.index)]} stroke={selected ? "var(--text)" : "var(--accent)"} strokeWidth={selected ? 4 : 1} strokeOpacity={selected ? 1 : 0.35} />
                    <text x={TILE / 2} y={TILE / 2 - 2} textAnchor="middle" fontSize={17} fontWeight={800} fill={rampIndex(s.index) >= 3 ? "#fff" : "#1a1000"}>{s.code}</text>
                    <text x={TILE / 2} y={TILE / 2 + 15} textAnchor="middle" fontSize={13} fontWeight={700} fill={rampIndex(s.index) >= 3 ? "#fff" : "#1a1000"}>{s.index}</text>
                  </g>
                );
              })}
            </svg>
            <div className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-muted" aria-label={L("Legend", "संकेत")}>
              <span>{L("Lower", "कम")}</span>
              {RAMP.map((c) => <span key={c} className="h-3 w-8 rounded" style={{ background: c }} />)}
              <span>{L("Higher", "ज़्यादा")}</span>
            </div>
          </div>
          <div className="card h-fit p-4" data-testid="state-detail" aria-live="polite">
            {sel ? (
              <>
                <p className="text-xs font-extrabold uppercase tracking-wider text-warn">{L("Demo data", "डेमो डेटा")}</p>
                <h3 className="text-xl font-extrabold">{sel.name}</h3>
                <p className="mt-2 num text-3xl font-extrabold">{sel.index}<span className="text-base text-muted">/100</span></p>
                <p className="text-sm text-muted">{L("Demo risk index", "डेमो जोखिम सूचकांक")}</p>
                <p className="mt-3 text-sm"><b>{L("Most reported type", "सबसे ज़्यादा रिपोर्ट प्रकार")}:</b> {nameOf(sel.top)}</p>
              </>
            ) : <p className="text-muted">{L("Select a state tile.", "कोई राज्य टाइल चुनें।")}</p>}
            <h4 className="mt-4 text-sm font-extrabold uppercase tracking-wider text-muted">{L("Top 5 states", "शीर्ष 5 राज्य")}</h4>
            <ol className="mt-1 space-y-1 text-sm">
              {ranked.slice(0, 5).map((s) => <li key={s.code} className="flex justify-between gap-2"><span>{s.name}</span><span className="num font-bold">{s.index}</span></li>)}
            </ol>
          </div>
        </div>
      </section>

      <section aria-labelledby="new-h" className="mt-8">
        <h2 id="new-h" className="text-2xl font-extrabold">{L("Newest playbook patterns", "प्लेबुक के नए पैटर्न")}</h2>
        <p className="mt-1 text-sm text-muted">{L("Patterns first seen in the last few weeks. In production, repeated reports promote a pattern into the playbook that every analysis uses.", "पिछले कुछ हफ़्तों में पहली बार दिखे पैटर्न। असल में, बार-बार रिपोर्ट होने पर पैटर्न उस प्लेबुक में जुड़ जाता है जिसे हर जाँच इस्तेमाल करती है।")}</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2" data-testid="new-patterns">
          {NEW_PATTERNS.map((p) => (
            <li key={p.id} className="card p-4">
              <p className="num text-xs font-extrabold text-muted">{L("First seen", "पहली बार")} {p.firstSeen} · {p.reports.toLocaleString("en-IN")} {L("reports", "रिपोर्ट")} · <span className="text-warn">{L("Demo data", "डेमो डेटा")}</span></p>
              <h3 className="mt-1 font-extrabold">{p.title[lang]}</h3>
              <p className="mt-2 rounded-lg bg-surface-2 p-2 text-sm italic">&ldquo;{p.marker}&rdquo;</p>
              <p className="mt-2 text-xs font-bold text-muted">{L("Severity", "गंभीरता")} {"●".repeat(p.severity)}{"○".repeat(5 - p.severity)}</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-8 text-sm text-muted">{L("Want this feed in your own systems?", "यह फ़ीड अपने सिस्टम में चाहिए?")} <Link href="/developers" className="font-bold text-accent-text underline">{L("See the API", "API देखें")}</Link> · <Link href="/business" className="font-bold text-accent-text underline">{L("Business model", "बिज़नेस मॉडल")}</Link></p>
    </div>
  );
}
