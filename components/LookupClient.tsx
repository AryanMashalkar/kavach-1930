"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { BlocklistEntry } from "@/data/blocklist";
import { lookup, type LookupResult, type Risk } from "@/lib/lookup";
import { readSuspects, SUSPECTS_KEY, type LocalSuspect } from "@/lib/suspects-store";
import { useLang } from "@/lib/i18n";
import { useL } from "./useL";

const RISK_STYLE: Record<Risk, string> = {
  high: "bg-scam-soft text-scam border-scam",
  medium: "bg-warn-soft text-warn border-warn",
  low: "bg-safe-soft text-safe border-safe",
  unknown: "bg-surface-2 text-muted border-line",
};

const EXAMPLES = ["sbi-kyc-update.example.in", "hdfcbnak-login.xyz", "sbi.refund@ybl", "+92 300 1234567", "+91 00000 55501", "https://www.sbi.co.in"];

export function LookupClient({ blocklist }: { blocklist: BlocklistEntry[] }) {
  const L = useL();
  const { lang } = useLang();
  const [value, setValue] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [mine, setMine] = useState<LocalSuspect[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const own = readSuspects();
    setMine(own);
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) {
      setValue(q);
      setResult(lookup(q, { community: blocklist, mine: own }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = (v: string) => {
    if (v.trim().length < 3) {
      setError(L("Enter a phone number, UPI ID or link first.", "पहले फ़ोन नंबर, UPI ID या लिंक डालें।"));
      setResult(null);
      return;
    }
    setError("");
    setResult(lookup(v, { community: blocklist, mine: readSuspects() }));
  };

  const clearMine = () => {
    try { localStorage.removeItem(SUSPECTS_KEY); } catch {}
    setMine([]);
    setResult(null);
  };

  const riskLabel: Record<Risk, string> = {
    high: L("High risk", "ज़्यादा जोखिम"),
    medium: L("Be careful", "सावधान रहें"),
    low: L("No red flags found", "कोई लाल झंडा नहीं मिला"),
    unknown: L("Not recognised", "पहचाना नहीं गया"),
  };
  const typeLabel = { phone: L("Phone number", "फ़ोन नंबर"), upi: L("UPI ID", "UPI ID"), url: L("Web link", "वेब लिंक"), unknown: L("Unknown", "अज्ञात") };
  const sourceLabel = {
    community: L("Community report (Demo data)", "सामुदायिक रिपोर्ट (डेमो डेटा)"),
    yours: L("From your analyses", "आपकी जाँचों से"),
    heuristic: L("Kavach check", "कवच की जाँच"),
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{L("Suspect Lookup", "संदिग्ध की जाँच")}</h1>
      <p className="mt-2 text-muted">{L("Paste a phone number, UPI ID or link. Check before you call back, pay or click.", "फ़ोन नंबर, UPI ID या लिंक चिपकाएँ। वापस कॉल करने, भुगतान करने या क्लिक करने से पहले जाँचें।")}</p>

      <form className="mt-5 card p-4" onSubmit={(e) => { e.preventDefault(); run(value); }}>
        <label htmlFor="lookup-input" className="text-sm font-extrabold">{L("Number, UPI ID or link", "नंबर, UPI ID या लिंक")}</label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="lookup-input"
            data-testid="lookup-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="sbi-kyc-update.in  /  name@upi  /  +91 98xxx xxxxx"
            className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 text-base"
          />
          <button type="submit" data-testid="lookup-submit" className="btn btn-primary shrink-0">{L("Check", "जाँचें")}</button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm font-bold text-scam">{error}</p>}
        <div className="mt-3 flex flex-wrap gap-2" aria-label={L("Examples", "उदाहरण")}>
          <span className="w-full text-xs font-extrabold uppercase tracking-wider text-muted">{L("Try an example (fictional)", "उदाहरण आज़माएँ (काल्पनिक)")}</span>
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="chip" onClick={() => { setValue(ex); run(ex); }}>{ex}</button>
          ))}
        </div>
      </form>

      {result && (
        <section aria-live="polite" data-testid="lookup-result" data-risk={result.risk} className={`mt-5 card border-2 p-4 sm:p-5 ${RISK_STYLE[result.risk].split(" ").filter((c) => c.startsWith("border")).join(" ")}`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${RISK_STYLE[result.risk].split(" ").filter((c) => !c.startsWith("border")).join(" ")}`}>{riskLabel[result.risk]}</span>
            <span className="text-sm font-bold text-muted">{typeLabel[result.type]}</span>
            {result.type !== "unknown" && <span className="num text-sm font-bold text-muted">{L("Risk score", "जोखिम स्कोर")} {result.score}/100</span>}
          </div>
          <p className="mt-2 break-all font-mono text-sm text-muted">{result.input}</p>
          {result.type === "url" && (
            <Link href={`/xray?u=${encodeURIComponent(result.input)}`} data-testid="lookup-xray" className="btn btn-primary mt-3">{L("X-ray this link: follow redirects, domain age, certificate", "इस लिंक का एक्स-रे: रीडायरेक्ट, डोमेन की उम्र, प्रमाणपत्र")}</Link>
          )}
          <h2 className="mt-4 text-lg font-extrabold">{L("Why", "क्यों")}</h2>
          <ul className="mt-2 space-y-3">
            {result.reasons.map((r, i) => (
              <li key={i} className="rounded-xl bg-surface-2 p-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-accent-text">{sourceLabel[r.source]}</span>
                <p className="mt-1" lang={lang}>{lang === "hi" ? r.hi : r.en}</p>
              </li>
            ))}
          </ul>
          {result.risk !== "unknown" && (
            <p className="mt-4 text-sm text-muted">{L("A clean result is not a guarantee. If someone is pressing you to pay, call 1930.", "साफ़ नतीजा गारंटी नहीं है। कोई पैसे के लिए दबाव डाले तो 1930 पर कॉल करें।")}</p>
          )}
        </section>
      )}

      <section className="mt-8" aria-labelledby="mine-h">
        <div className="flex items-center justify-between gap-2">
          <h2 id="mine-h" className="text-lg font-extrabold">{L("From your analyses on this device", "इस डिवाइस पर आपकी जाँचों से")}</h2>
          {mine.length > 0 && <button type="button" className="btn btn-ghost" onClick={clearMine}>{L("Clear", "साफ़ करें")}</button>}
        </div>
        {mine.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{L("Nothing yet. When you analyse a scam call or chat, the suspect numbers, UPI IDs and links it contains are saved here, only in this browser.", "अभी कुछ नहीं। जब आप किसी ठगी वाली कॉल या चैट की जाँच करेंगे, उसके संदिग्ध नंबर, UPI ID और लिंक सिर्फ़ इस ब्राउज़र में यहाँ सहेजे जाएँगे।")}</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2" data-testid="mine-list">
            {mine.map((m) => (
              <li key={`${m.type}-${m.value}`}><button type="button" className="chip" onClick={() => { setValue(m.value); run(m.value); }}>{m.value}</button></li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8" aria-labelledby="bl-h">
        <h2 id="bl-h" className="text-lg font-extrabold">{L("Community blocklist", "सामुदायिक ब्लॉकलिस्ट")} <span className="ml-1 rounded-full bg-warn-soft px-2 py-0.5 text-xs font-extrabold uppercase text-warn">{L("Demo data", "डेमो डेटा")}</span></h2>
        <p className="mt-1 text-sm text-muted">{L("Seeded, fictional reports that show how every check by every user makes the next check smarter.", "काल्पनिक रिपोर्टें जो दिखाती हैं कि हर उपयोगकर्ता की हर जाँच अगली जाँच को और समझदार बनाती है।")}</p>
        <div className="mt-3 overflow-x-auto card">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr><th className="p-3">{L("Identifier", "पहचान")}</th><th className="p-3">{L("Category", "श्रेणी")}</th><th className="p-3">{L("Reports", "रिपोर्ट")}</th></tr>
            </thead>
            <tbody>
              {blocklist.map((b) => (
                <tr key={b.value} className="border-t border-line">
                  <td className="p-3"><button type="button" className="break-all text-left font-mono font-bold text-accent-text underline" onClick={() => { setValue(b.value); run(b.value); }}>{b.value}</button></td>
                  <td className="p-3">{lang === "hi" ? b.category_hi : b.category}</td>
                  <td className="num p-3">{b.reports}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
