"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { addSuspects } from "@/lib/suspects-store";
import { useLang } from "@/lib/i18n";
import type { RiskLevel, XrayReport } from "@/lib/xray";
import { useL } from "./useL";

const RISK_STYLE: Record<RiskLevel, { badge: string; border: string }> = {
  high: { badge: "bg-scam-soft text-scam", border: "border-scam" },
  medium: { badge: "bg-warn-soft text-warn", border: "border-warn" },
  low: { badge: "bg-safe-soft text-safe", border: "border-safe" },
};

interface Example {
  url: string;
  label: { en: string; hi: string };
}

const fmtDate = (iso?: string) => (iso ? new Date(iso).toISOString().slice(0, 10) : "-");

export function XrayClient({ examples }: { examples: Example[] }) {
  const L = useL();
  const { lang } = useLang();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<XrayReport | null>(null);
  const [mode, setMode] = useState<"live" | "demo" | null>(null);
  const [saved, setSaved] = useState(false);
  const resultRef = useRef<HTMLElement>(null);

  useEffect(() => {
    fetch("/api/xray").then((r) => r.json()).then((j) => setMode(j.mode)).catch(() => {});
    const q = new URLSearchParams(window.location.search).get("u");
    if (q) {
      setValue(q);
      void run(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(v: string) {
    const url = v.trim();
    if (url.length < 4) {
      setError(L("Paste a web link first.", "पहले वेब लिंक चिपकाएँ।"));
      return;
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^https?:\/\//i.test(url)) {
      setReport(null);
      setError(L("Only http and https links can be inspected.", "सिर्फ़ http और https लिंक जाँचे जा सकते हैं।"));
      return;
    }
    setError("");
    setBusy(true);
    setReport(null);
    setSaved(false);
    try {
      const res = await fetch("/api/xray", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const j = await res.json();
      if (!res.ok) setError(j.error ?? L("Could not inspect this link.", "इस लिंक की जाँच नहीं हो सकी।"));
      else {
        setReport(j as XrayReport);
        setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      }
    } catch {
      setError(L("The check could not be completed. Check your connection and try again.", "जाँच पूरी नहीं हो सकी। कनेक्शन देखकर फिर कोशिश करें।"));
    } finally {
      setBusy(false);
    }
  }

  const tx = (b: { en: string; hi: string }) => (lang === "hi" ? b.hi : b.en);
  const riskLabel: Record<RiskLevel, string> = { high: L("High risk", "ज़्यादा जोखिम"), medium: L("Be careful", "सावधान रहें"), low: L("No red flags found", "कोई लाल झंडा नहीं मिला") };
  const srcLabel: Record<string, string> = {
    domain: L("Domain age", "डोमेन की उम्र"), tls: L("Security certificate", "सुरक्षा प्रमाणपत्र"), page: L("Page content", "पन्ने की सामग्री"), chain: L("Redirects", "रीडायरेक्ट"),
    brand: L("Brand check", "ब्रांड जाँच"), heuristic: L("Address check", "पते की जाँच"), "ai-guard": L("AI-trick guard", "AI-चाल रक्षक"),
  };
  const brandSrc = report ? { gemini: L(`Gemini judgement${report.brand.model ? ` (${report.brand.model})` : ""}`, "Gemini का आकलन"), offline: L("Rule-based check (offline fallback)", "नियम-आधारित जाँच (ऑफ़लाइन विकल्प)"), demo: L("Cached demo judgement", "सहेजा हुआ डेमो आकलन") }[report.brand.source] : "";
  const tlsText = (r: XrayReport) => {
    const t = r.tls;
    if (t.status === "none") return L("No encryption: the link is plain http.", "कोई एन्क्रिप्शन नहीं: लिंक सादा http है।");
    if (t.status === "unavailable") return L("Certificate details were not available.", "प्रमाणपत्र का ब्योरा उपलब्ध नहीं था।");
    return t.status === "ok" ? L("Certificate is valid.", "प्रमाणपत्र वैध है।") : t.problem ? tx(t.problem) : "";
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{L("Link X-ray", "लिंक एक्स-रे")}</h1>
        {mode && <span data-testid="xray-mode" className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-extrabold uppercase text-muted">{mode === "live" ? L("Live AI", "लाइव AI") : L("Demo mode", "डेमो मोड")}</span>}
      </div>
      <p className="mt-2 text-muted">{L("Paste a suspicious link. Kavach opens it safely on our server, never on your phone: it follows the redirects, checks how old the domain is, reads the certificate and the page text, and tells you whether it is pretending to be a bank or a government site.", "संदिग्ध लिंक चिपकाएँ। कवच उसे आपके फ़ोन पर नहीं, हमारे सर्वर पर सुरक्षित तरीके से खोलता है: रीडायरेक्ट देखता है, डोमेन की उम्र जाँचता है, प्रमाणपत्र और पन्ने का लिखा पढ़ता है, और बताता है कि वह बैंक या सरकारी साइट बनने का नाटक तो नहीं कर रहा।")}</p>

      <form className="mt-5 card p-4" onSubmit={(e) => { e.preventDefault(); void run(value); }}>
        <label htmlFor="xray-input" className="text-sm font-extrabold">{L("Web link", "वेब लिंक")}</label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input id="xray-input" data-testid="xray-input" value={value} onChange={(e) => setValue(e.target.value)} inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://sbi-kyc-update.example-scam.test" className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 text-base" />
          <button type="submit" data-testid="xray-submit" disabled={busy} className="btn btn-primary shrink-0">{busy ? L("Inspecting...", "जाँच जारी...") : L("X-ray this link", "लिंक की जाँच करें")}</button>
        </div>
        {error && <p role="alert" data-testid="xray-error" className="mt-2 text-sm font-bold text-scam">{error}</p>}
        <div className="mt-3 flex flex-wrap gap-2" aria-label={L("Examples", "उदाहरण")}>
          <span className="w-full text-xs font-extrabold uppercase tracking-wider text-muted">{L("Try an example (cached demo reports, fictional sites)", "उदाहरण आज़माएँ (सहेजी डेमो रिपोर्ट, काल्पनिक साइटें)")}</span>
          {examples.map((ex) => (
            <button key={ex.url} type="button" data-testid="xray-example" className="chip" onClick={() => { setValue(ex.url); void run(ex.url); }}>{tx(ex.label)}</button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{L("Safe by design: only http/https, public internet addresses only (private and internal addresses are refused on every redirect), 5 redirects, 5 s and 1 MB limits, no cookies, no scripts run. Your link is not stored.", "सुरक्षित डिज़ाइन: सिर्फ़ http/https, सिर्फ़ सार्वजनिक इंटरनेट पते (हर रीडायरेक्ट पर निजी और आंतरिक पते अस्वीकार), 5 रीडायरेक्ट, 5 सेकंड और 1 MB की सीमा, कोई कुकी नहीं, कोई स्क्रिप्ट नहीं चलती। आपका लिंक सहेजा नहीं जाता।")}</p>
      </form>

      {busy && <p role="status" data-testid="xray-busy" className="mt-5 card p-4 font-bold">{L("Opening the link safely and checking it. This can take up to about 30 seconds.", "लिंक सुरक्षित तरीके से खोलकर जाँचा जा रहा है। इसमें लगभग 30 सेकंड तक लग सकते हैं।")}</p>}

      {report && (
        <section ref={resultRef} aria-live="polite" data-testid="xray-report" data-risk={report.risk.level} className={`mt-5 card border-2 p-4 sm:p-5 ${RISK_STYLE[report.risk.level].border}`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${RISK_STYLE[report.risk.level].badge}`} data-testid="xray-verdict">{riskLabel[report.risk.level]}</span>
            <span className="num text-sm font-bold text-muted">{L("Risk score", "जोखिम स्कोर")} {report.risk.score}/100</span>
            {report.demo && <span data-testid="xray-demo-badge" className="rounded-full bg-warn-soft px-2.5 py-1 text-xs font-extrabold uppercase text-warn">{L("Demo report: fictional site, cached", "डेमो रिपोर्ट: काल्पनिक साइट, सहेजी हुई")}</span>}
          </div>
          <p className="mt-3 text-lg font-bold" lang={lang}>{tx(report.summary)}</p>
          <p className="mt-1 break-all font-mono text-sm text-muted">{report.input_url}</p>

          <h2 className="mt-5 text-lg font-extrabold">{L("Why", "क्यों")}</h2>
          <ul className="mt-2 space-y-2" data-testid="xray-reasons">
            {report.reasons.filter((r) => r.weight !== 0 || r.source === "heuristic" || r.source === "brand").map((r, i) => (
              <li key={i} className="rounded-xl bg-surface-2 p-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-accent-text">{srcLabel[r.source]}</span>
                <p className="mt-1" lang={lang}>{tx(r)}</p>
              </li>
            ))}
          </ul>

          <h2 className="mt-5 text-lg font-extrabold">{L("Where the link really goes", "लिंक असल में कहाँ जाता है")}</h2>
          <ol className="mt-2 space-y-1.5" data-testid="xray-chain">
            {report.chain.map((h, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-2 rounded-lg bg-surface-2 px-3 py-2 text-sm">
                <span className="num font-extrabold text-muted">{i + 1}.</span>
                <span className="min-w-0 flex-1 break-all font-mono">{h.url}</span>
                <span className={`num text-xs font-extrabold ${h.blocked ? "text-scam" : "text-muted"}`}>{h.blocked ? L("refused", "अस्वीकृत") : h.status ?? "-"}</span>
              </li>
            ))}
          </ol>
          {report.stopped && <p className="mt-2 text-sm font-bold text-warn" data-testid="xray-stopped" lang={lang}>{tx(report.stopped)}</p>}
          <p className="mt-2 text-sm"><span className="font-bold">{L("Final domain:", "अंतिम डोमेन:")}</span> <span className="break-all font-mono" data-testid="xray-final-domain">{report.final_domain}</span></p>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-surface-2 p-3" data-testid="xray-rdap">
              <dt className="text-xs font-extrabold uppercase tracking-wider text-muted">{L("Domain registration (RDAP)", "डोमेन पंजीकरण (RDAP)")}</dt>
              <dd className="mt-1 text-sm">
                {report.rdap.status === "ok" ? (
                  <>
                    <b className="num text-base">{report.rdap.age_days} {L("days old", "दिन पुराना")}</b><br />
                    {L("Registered", "पंजीकृत")} {fmtDate(report.rdap.registered)}{report.rdap.expires ? `, ${L("expires", "समाप्ति")} ${fmtDate(report.rdap.expires)}` : ""}<br />
                    {report.rdap.registrar ? `${L("Registrar", "रजिस्ट्रार")}: ${report.rdap.registrar}` : ""}
                  </>
                ) : (
                  <span className="text-muted">{report.rdap.reason_en ? (lang === "hi" ? report.rdap.reason_hi : report.rdap.reason_en) : L("Unavailable", "उपलब्ध नहीं")}</span>
                )}
              </dd>
            </div>
            <div className="rounded-xl bg-surface-2 p-3" data-testid="xray-tls">
              <dt className="text-xs font-extrabold uppercase tracking-wider text-muted">{L("Security certificate (TLS)", "सुरक्षा प्रमाणपत्र (TLS)")}</dt>
              <dd className="mt-1 text-sm">
                <b>{tlsText(report)}</b>
                {report.tls.issuer && <><br />{L("Issuer", "जारीकर्ता")}: {report.tls.issuer}</>}
                {report.tls.age_days !== undefined && <><br />{L("Issued", "जारी")} {report.tls.age_days} {L("days ago", "दिन पहले")}{report.tls.days_left !== undefined ? `, ${report.tls.days_left} ${L("days left", "दिन शेष")}` : ""}</>}
              </dd>
            </div>
          </dl>

          {report.page && (
            <div className="mt-5 rounded-xl bg-surface-2 p-3" data-testid="xray-page">
              <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{L("Page text (read, never run)", "पन्ने का लिखा हुआ (पढ़ा गया, चलाया नहीं)")}</p>
              {report.page.title && <p className="mt-1 font-bold">{report.page.title}</p>}
              <p className="mt-1 break-words text-sm text-muted">{report.page.snippet || L("No readable text on this page.", "इस पन्ने पर पढ़ने लायक लिखा हुआ नहीं।")}</p>
            </div>
          )}

          <div className="mt-5 rounded-xl bg-surface-2 p-3" data-testid="xray-brand">
            <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{L("Brand-impersonation judgement", "ब्रांड-नक़ल का आकलन")} · {brandSrc}</p>
            <p className="mt-1 font-bold">{report.brand.impersonates ? L(`Pretends to be ${report.brand.impersonates}`, `${report.brand.impersonates} होने का नाटक करता है`) : L("Does not imitate a known brand", "किसी जाने-पहचाने ब्रांड की नक़ल नहीं")}</p>
            <ul className="mt-1 list-disc pl-5 text-sm text-muted">{report.brand.reasons.map((r, i) => <li key={i} lang={lang}>{tx(r)}</li>)}</ul>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {report.risk.level !== "low" && (
              <button type="button" data-testid="xray-blocklist" className="btn btn-primary" disabled={saved} onClick={() => { addSuspects([{ type: "url", value: report.final_url }]); setSaved(true); }}>
                {saved ? L("Added to your blocklist", "आपकी ब्लॉकलिस्ट में जुड़ गया") : L("Add to my blocklist", "मेरी ब्लॉकलिस्ट में जोड़ें")}
              </button>
            )}
            <Link href={`/lookup?q=${encodeURIComponent(report.final_url)}`} className="btn btn-ghost">{L("Open in Suspect Lookup", "संदिग्ध जाँच में खोलें")}</Link>
            <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">{L("Report on cybercrime.gov.in", "cybercrime.gov.in पर रिपोर्ट करें")}</a>
          </div>
          <p className="mt-3 text-xs text-muted">{L("Checked", "जाँचा गया")} {new Date(report.fetched_at).toLocaleString()}. {L("A clean result is not a guarantee. If someone is pressing you to pay, call 1930.", "साफ़ नतीजा गारंटी नहीं है। कोई पैसे के लिए दबाव डाले तो 1930 पर कॉल करें।")}</p>
        </section>
      )}
    </div>
  );
}
