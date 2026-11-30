"use client";

import { useMemo, useState } from "react";
import { amountAtRisk, buildCampaigns, layoutGraph, type Campaign, type IndicatorType } from "@/lib/campaigns";
import { buildCsv, buildStixBundle } from "@/lib/stix";
import { useLang } from "@/lib/i18n";
import type { TriagedCase } from "./ConsoleClient";
import { useL } from "./useL";

const KIND_COLOR: Record<"case" | IndicatorType, string> = { case: "#16a34a", upi: "#f59e0b", phone: "#0ea5e9", domain: "#8b5cf6", app: "#ec4899" };
const W = 800;
const H = 520;

const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function download(name: string, mime: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CampaignPanel({ cases, onOpenCase }: { cases: TriagedCase[]; onOpenCase: (id: string, el: HTMLElement) => void }) {
  const L = useL();
  const { lang } = useLang();
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [exported, setExported] = useState("");

  const { campaigns, byCase } = useMemo(
    () => buildCampaigns(cases.map((c) => ({ id: c.id, channel: c.channel, received: c.received, title: c.title, text: c.text, verdict: c.triage.verdict, patternName: c.triage.pattern_name_en }))),
    [cases],
  );
  const graph = useMemo(() => layoutGraph(campaigns, W, H), [campaigns]);
  const active = hover ?? selected;
  const linked = new Set(campaigns.flatMap((c) => c.caseIds));
  const nameOf = (c: Campaign) => (lang === "hi" ? cases.find((x) => x.id === c.caseIds[0])?.triage.pattern_name_hi ?? c.name : c.name);
  const kindLabel: Record<"case" | IndicatorType, string> = { case: L("Case", "केस"), upi: L("UPI ID", "UPI ID"), phone: L("Phone", "फ़ोन"), domain: L("Domain", "डोमेन"), app: L("App", "ऐप") };

  const exportInput = cases.map((c) => ({ id: c.id, channel: c.channel, received: c.received, title: c.title }));
  const doStix = async () => {
    const bundle = await buildStixBundle(campaigns, exportInput, byCase);
    download("kavach-campaigns.stix.json", "application/stix+json", JSON.stringify(bundle, null, 2));
    setExported(L("STIX 2.1 bundle downloaded.", "STIX 2.1 बंडल डाउनलोड हुआ।"));
  };
  const doCsv = () => {
    download("kavach-campaigns.csv", "text/csv;charset=utf-8", buildCsv(campaigns, exportInput, byCase, new Map(cases.map((c) => [c.id, amountAtRisk(c.text)]))));
    setExported(L("CSV downloaded.", "CSV डाउनलोड हुआ।"));
  };

  const dim = (campaign: string) => (active && active !== campaign ? 0.15 : 1);

  return (
    <section className="mt-8" aria-labelledby="camp-h" data-testid="campaigns">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="camp-h" className="text-2xl font-extrabold">{L("Fraud rings and campaigns", "फ़्रॉड रिंग और अभियान")}</h2>
        <span className="rounded-full bg-warn-soft px-2.5 py-1 text-xs font-extrabold uppercase text-warn">{L("Demo data", "डेमो डेटा")}</span>
      </div>
      <p className="mt-1 max-w-3xl text-muted">{L("Cases that share a UPI ID, phone number, domain or app name are grouped into one campaign, so an analyst can block the whole ring at once instead of case by case.", "जिन केसों में UPI ID, फ़ोन नंबर, डोमेन या ऐप का नाम एक जैसा है, उन्हें एक अभियान में जोड़ा जाता है, ताकि विश्लेषक केस-दर-केस की जगह पूरी रिंग एक साथ रोक सके।")}</p>

      {campaigns.length === 0 ? (
        <p className="mt-3 card p-4 text-muted">{L("No cases share identifiers yet.", "अभी किसी केस में पहचान साझा नहीं है।")}</p>
      ) : (
        <>
          <div className="mt-4 card overflow-x-auto p-2" role="region" aria-label={L("Network graph of linked cases", "जुड़े केसों का नेटवर्क ग्राफ़")} tabIndex={0}>
            <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[560px]" role="img" aria-label={L(`Network graph: ${campaigns.length} campaigns linking ${linked.size} cases through shared identifiers`, `नेटवर्क ग्राफ़: साझा पहचान से ${linked.size} केस जोड़ते ${campaigns.length} अभियान`)} data-testid="campaign-graph">
              {graph.edges.map((e, i) => {
                const a = graph.nodes.find((n) => n.id === e.from)!;
                const b = graph.nodes.find((n) => n.id === e.to)!;
                return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="currentColor" strokeWidth={active === e.campaign ? 2 : 1} className="text-line" opacity={dim(e.campaign) * (active === e.campaign ? 1 : 0.8)} />;
              })}
              {graph.nodes.map((n) => {
                const isCase = n.kind === "case";
                const r = isCase ? 13 : 9;
                const max = active === n.campaign ? 32 : 15;
                const label = isCase ? n.label : n.label.length > max ? `${n.label.slice(0, max - 1)}...` : n.label;
                return (
                  <g
                    key={n.id}
                    data-testid="graph-node"
                    data-kind={n.kind}
                    data-campaign={n.campaign}
                    role="button"
                    tabIndex={0}
                    aria-label={`${kindLabel[n.kind]} ${n.label}, ${n.campaign}`}
                    opacity={dim(n.campaign)}
                    className="cursor-pointer outline-none"
                    onMouseEnter={() => setHover(n.campaign)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(n.campaign)}
                    onBlur={() => setHover(null)}
                    onClick={() => setSelected((s) => (s === n.campaign ? null : n.campaign))}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected((s) => (s === n.campaign ? null : n.campaign)); } }}
                  >
                    <title>{`${kindLabel[n.kind]}: ${n.label} (${n.campaign})`}</title>
                    <circle cx={n.x} cy={n.y} r={r} fill={KIND_COLOR[n.kind]} stroke={active === n.campaign ? "currentColor" : "transparent"} strokeWidth={2.5} className="text-ink" />
                    <text x={n.x} y={n.y + r + 12} textAnchor="middle" fontSize={isCase ? 12 : 10.5} fontWeight={isCase ? 800 : 600} fill="currentColor" className="text-ink">{label}</text>
                  </g>
                );
              })}
              {campaigns.map((c) => {
                const pts = graph.nodes.filter((n) => n.campaign === c.id);
                const x = pts.reduce((s, p) => s + p.x, 0) / pts.length;
                const y = Math.min(...pts.map((p) => p.y)) - 24;
                return <text key={c.id} x={x} y={Math.max(14, y)} textAnchor="middle" fontSize={13} fontWeight={800} fill="currentColor" className="text-muted" opacity={dim(c.id)}>{c.id}</text>;
              })}
            </svg>
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-muted" aria-label={L("Legend", "संकेत")}>
            {(["case", "upi", "phone", "domain", "app"] as const).map((k) => (
              <li key={k} className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full" style={{ background: KIND_COLOR[k] }} />{kindLabel[k]}</li>
            ))}
            <li>{L("Hover or click a node to highlight its campaign.", "किसी नोड पर होवर या क्लिक करके उसका अभियान उभारें।")}</li>
          </ul>

          <ul className="mt-4 grid gap-3 md:grid-cols-2" data-testid="campaign-cards">
            {campaigns.map((c) => (
              <li key={c.id}>
                <div
                  data-testid="campaign-card"
                  data-campaign={c.id}
                  data-active={active === c.id}
                  onMouseEnter={() => setHover(c.id)}
                  onMouseLeave={() => setHover(null)}
                  className={`card h-full p-4 ${active === c.id ? "border-2 border-accent" : ""}`}
                >
                  <button type="button" aria-pressed={selected === c.id} onClick={() => setSelected((s) => (s === c.id ? null : c.id))} className="tap w-full text-left">
                    <span className="num text-xs font-extrabold uppercase tracking-wider text-muted">{c.id}</span>
                    <span className="block text-lg font-extrabold">{nameOf(c)}</span>
                  </button>
                  <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                    <div><dt className="text-xs font-bold text-muted">{L("Cases", "केस")}</dt><dd className="num text-xl font-extrabold" data-testid="camp-cases">{c.caseIds.length}</dd></div>
                    <div><dt className="text-xs font-bold text-muted">{L("At risk", "जोखिम में")}</dt><dd className="num text-xl font-extrabold" data-testid="camp-amount">{inr(c.amountInr)}</dd></div>
                    <div><dt className="text-xs font-bold text-muted">{L("Indicators", "संकेतक")}</dt><dd className="num text-xl font-extrabold">{c.indicators.length}</dd></div>
                  </dl>
                  <p className="mt-2 text-xs text-muted">{L("First seen", "पहली बार")} {fmt(c.firstSeen)} · {L("Last seen", "आख़िरी बार")} {fmt(c.lastSeen)} IST</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {c.indicators.map((i) => (
                      <li key={i.key} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-xs font-bold">
                        <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: KIND_COLOR[i.type] }} />
                        <span className="break-all font-mono">{i.value}</span>
                        <span className="num text-muted">×{i.caseIds.length}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {c.caseIds.map((id) => (
                      <li key={id}><button type="button" className="chip num" onClick={(e) => onOpenCase(id, e.currentTarget)}>{id}</button></li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={L("Export", "निर्यात")}>
            <button type="button" data-testid="export-stix" className="btn btn-primary" onClick={() => void doStix()}>{L("Export STIX 2.1 bundle", "STIX 2.1 बंडल निर्यात करें")}</button>
            <button type="button" data-testid="export-csv" className="btn btn-ghost" onClick={doCsv}>{L("Export CSV", "CSV निर्यात करें")}</button>
            <span role="status" className="text-sm font-bold text-accent-text" data-testid="export-status">{exported}</span>
          </div>
          <p className="mt-2 text-xs text-muted">{L("STIX uses standard types for URLs, domains and software, and custom x-upi-id and x-phone-number types for UPI IDs and phone numbers. Demo data is fictional.", "STIX में URL, डोमेन और सॉफ़्टवेयर के मानक प्रकार हैं, और UPI ID व फ़ोन नंबर के लिए कस्टम x-upi-id और x-phone-number प्रकार। डेमो डेटा काल्पनिक है।")}</p>
        </>
      )}
    </section>
  );
}
