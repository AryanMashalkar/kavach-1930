"use client";

import { SAMPLES } from "@/data/samples";
import { OUT_LANGS } from "@/lib/types";
import { ApiSandbox } from "./ApiSandbox";
import { useL } from "./useL";

const ERRORS: [number, string, string][] = [
  [400, "invalid_json / missing_text / text_too_short / invalid_lang / unknown_sample", "The body is not valid JSON, has no text, is too short, or has an unsupported lang or sample_id."],
  [401, "missing_api_key / invalid_api_key", "The x-kavach-key header is absent or not recognised."],
  [413, "text_too_long", "text is longer than 20,000 characters."],
  [415, "unsupported_media_type", "Content-Type must be application/json."],
  [429, "rate_limited", "More than 10 requests in 60 seconds for this key. See the Retry-After header."],
  [503, "ai_unavailable", "Live mode only: the AI service did not respond. Retry shortly."],
];

export function DevelopersClient({ sampleResponse }: { sampleResponse: string }) {
  const L = useL();
  const th = "p-3 text-xs uppercase tracking-wider text-muted";
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{L("Kavach API", "कवच API")}</h1>
      <p className="mt-2 max-w-2xl text-muted">{L("Screen a flagged call transcript, SMS or chat with one JSON request. You get the verdict, risk score, matched scam patterns, verified evidence quotes, recommended actions and the suspect identifiers found, in English and Hindi.", "संदिग्ध कॉल ट्रांसक्रिप्ट, SMS या चैट को एक JSON अनुरोध से जाँचें। आपको फ़ैसला, जोखिम स्कोर, मिले ठगी पैटर्न, सत्यापित सबूत, सुझाई कार्रवाई और मिली संदिग्ध पहचान, अंग्रेज़ी और हिंदी में मिलती है।")}</p>

      <section className="mt-6" aria-labelledby="ep-h">
        <h2 id="ep-h" className="text-xl font-extrabold">{L("Endpoint", "एंडपॉइंट")}</h2>
        <p className="mt-2"><code className="rounded bg-surface-2 px-2 py-1 font-mono text-sm font-bold">POST /api/v1/analyze</code></p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>{L("Auth: send the key in the x-kavach-key header. Sandbox keys start with demo_.", "प्रमाणीकरण: कुंजी x-kavach-key हेडर में भेजें। सैंडबॉक्स कुंजियाँ demo_ से शुरू होती हैं।")}</li>
          <li>{L("Rate limit: 10 requests per 60 seconds per key. Headers X-RateLimit-Limit and X-RateLimit-Remaining are returned, and Retry-After on 429.", "दर-सीमा: प्रति कुंजी 60 सेकंड में 10 अनुरोध। X-RateLimit-Limit और X-RateLimit-Remaining हेडर मिलते हैं, और 429 पर Retry-After।")}</li>
          <li>{L("Demo mode (no AI key on the server): built-in sample ids return the cached full pipeline result, and free text is screened by the offline rules engine. Both carry demo: true. With a Gemini key the live pipeline runs.", "डेमो मोड (सर्वर पर AI कुंजी नहीं): बिल्ट-इन नमूना id कैश्ड पूरा नतीजा देते हैं और खुला टेक्स्ट ऑफ़लाइन नियम-इंजन से जाँचा जाता है। दोनों में demo: true होता है। Gemini कुंजी के साथ लाइव प्रक्रिया चलती है।")}</li>
        </ul>
      </section>

      <section className="mt-6" aria-labelledby="req-h">
        <h2 id="req-h" className="text-xl font-extrabold">{L("Request body (JSON)", "अनुरोध बॉडी (JSON)")}</h2>
        <div className="mt-2 overflow-x-auto card">
          <table className="w-full min-w-[30rem] text-left text-sm">
            <thead><tr><th className={th}>{L("Field", "फ़ील्ड")}</th><th className={th}>{L("Type", "प्रकार")}</th><th className={th}>{L("Description", "विवरण")}</th></tr></thead>
            <tbody>
              <tr className="border-t border-line"><td className="p-3 font-mono font-bold">text</td><td className="p-3">string</td><td className="p-3">{L("Call transcript, SMS or chat, 10 to 20,000 characters. Required unless sample_id is sent.", "कॉल ट्रांसक्रिप्ट, SMS या चैट, 10 से 20,000 अक्षर। sample_id न हो तो ज़रूरी।")}</td></tr>
              <tr className="border-t border-line"><td className="p-3 font-mono font-bold">sample_id</td><td className="p-3">string</td><td className="p-3">{L("Optional. One of:", "वैकल्पिक। इनमें से एक:")} {SAMPLES.map((s) => s.id).join(", ")}.</td></tr>
              <tr className="border-t border-line"><td className="p-3 font-mono font-bold">lang</td><td className="p-3">string</td><td className="p-3">{L("Optional output language:", "वैकल्पिक आउटपुट भाषा:")} {OUT_LANGS.map((l) => l.code).join(", ")}. {L("en and hi are always returned; mr, ta, te, bn are added in live mode as local.", "en और hi हमेशा मिलते हैं; mr, ta, te, bn लाइव मोड में local के रूप में जुड़ते हैं।")}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-6" aria-labelledby="res-h">
        <h2 id="res-h" className="text-xl font-extrabold">{L("Example response (200)", "उदाहरण उत्तर (200)")}</h2>
        <pre data-testid="sample-response" className="mt-2 max-h-96 overflow-auto rounded-xl bg-surface p-3 text-xs leading-relaxed"><code>{sampleResponse}</code></pre>
        <p className="mt-2 text-sm text-muted">{L("verdict is SCAM (score 70 and above), SUSPICIOUS (30 to 69) or LIKELY SAFE. Every evidence quote is a verbatim substring of your input.", "verdict SCAM (स्कोर 70 और ऊपर), SUSPICIOUS (30 से 69) या LIKELY SAFE होता है। हर सबूत-उद्धरण आपके इनपुट का शब्दशः हिस्सा है।")}</p>
      </section>

      <section className="mt-6" aria-labelledby="err-h">
        <h2 id="err-h" className="text-xl font-extrabold">{L("Errors", "त्रुटियाँ")}</h2>
        <p className="mt-1 text-sm text-muted">{L("All errors are JSON:", "सभी त्रुटियाँ JSON में हैं:")} <code className="font-mono">{`{"error": {"code": "...", "message": "..."}}`}</code></p>
        <div className="mt-2 overflow-x-auto card">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead><tr><th className={th}>HTTP</th><th className={th}>code</th><th className={th}>{L("Meaning", "अर्थ")}</th></tr></thead>
            <tbody>
              {ERRORS.map(([s, c, m]) => (
                <tr key={s} className="border-t border-line"><td className="num p-3 font-extrabold">{s}</td><td className="p-3 font-mono text-xs font-bold">{c}</td><td className="p-3">{m}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="sb-h">
        <h2 id="sb-h" className="sr-only">Sandbox</h2>
        <ApiSandbox />
      </section>
    </div>
  );
}
