"use client";

import { isLocalOutLang, outLangName, type AnalysisResult } from "@/lib/types";
import { useL } from "./useL";

/** Shows the live-AI explanation in MR/TA/TE/BN, or an honest "live mode only" note in demo mode. */
export function LocalOutputCard({ r }: { r: AnalysisResult }) {
  const L = useL();
  if (!isLocalOutLang(r.output_lang)) return null;
  const name = outLangName(r.output_lang)!;

  if (!r.local) {
    return (
      <section data-testid="local-note" aria-label={name} className="card border-warn p-4 text-sm">
        <p className="font-extrabold text-warn">
          {r.mode === "demo"
            ? L(`${name} is available in live mode`, `${name} लाइव मोड में उपलब्ध है`)
            : L(`${name} explanation was not returned`, `${name} में स्पष्टीकरण नहीं मिला`)}
        </p>
        <p className="mt-1 text-muted">
          {r.mode === "demo"
            ? L(`Demo mode ships English and Hindi only. Add a Gemini key to get explanations in ${name}. The English and Hindi results are shown below.`, `डेमो मोड में केवल अंग्रेज़ी और हिंदी हैं। ${name} के लिए Gemini कुंजी जोड़ें। अंग्रेज़ी और हिंदी नतीजे नीचे दिखाए गए हैं।`)
            : L("The live AI did not include it this time. The English and Hindi results are shown below.", "लाइव AI ने इस बार इसे शामिल नहीं किया। अंग्रेज़ी और हिंदी नतीजे नीचे दिखाए गए हैं।")}
        </p>
      </section>
    );
  }

  return (
    <section data-testid="local-output" aria-label={name} className="card p-4 sm:p-5">
      <h2 className="text-lg font-extrabold">{L(`In ${name}`, `${name} में`)}</h2>
      <p className="mt-2 leading-relaxed">{r.local.summary}</p>
      {r.local.actions.length > 0 && (
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          {r.local.actions.map((a, i) => (
            <li key={i}>
              <span className="font-bold">{a.title}</span>
              {a.detail ? <span className="text-muted">: {a.detail}</span> : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
