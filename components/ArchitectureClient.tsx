"use client";

import { GEMINI_FALLBACKS } from "@/lib/arch-info";
import { useL } from "./useL";

function Arrow({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center py-1 text-accent-text" aria-hidden>
      <svg width="20" height="26" viewBox="0 0 20 26" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 2v20M3 15l7 8 7-8" />
      </svg>
      {label && <span className="text-[0.7rem] font-bold text-muted">{label}</span>}
    </div>
  );
}

function Node({ n, title, children, tone = "default", testid }: { n?: string; title: string; children: React.ReactNode; tone?: "default" | "model" | "guard" | "ok"; testid?: string }) {
  const border = tone === "model" ? "border-accent" : tone === "guard" ? "border-safe" : tone === "ok" ? "border-scam" : "border-line";
  return (
    <div data-testid={testid} className={`card border-2 p-4 ${border}`}>
      <p className="flex items-center gap-2 font-extrabold">
        {n && <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm text-accent-ink">{n}</span>}
        {title}
      </p>
      <div className="mt-1 text-sm text-muted">{children}</div>
    </div>
  );
}

export function ArchitectureClient() {
  const L = useL();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="text-xs font-extrabold uppercase tracking-widest text-accent-text">{L("Architecture", "आर्किटेक्चर")}</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{L("One model call, verified twice, stored nowhere", "एक मॉडल कॉल, दो बार सत्यापित, कहीं संग्रहित नहीं")}</h1>
      <p className="mt-3 max-w-2xl text-muted">
        {L(
          "The AI is never trusted on its own. Every quote it returns is checked word for word against the transcript, and every identifier is masked before anything reaches your screen.",
          "AI पर अकेले भरोसा नहीं किया जाता। उसका हर उद्धरण ट्रांसक्रिप्ट से शब्दशः जाँचा जाता है, और स्क्रीन तक पहुँचने से पहले हर पहचान मास्क होती है।",
        )}
      </p>

      <section aria-labelledby="pipe-h" className="mt-10">
        <h2 id="pipe-h" className="text-2xl font-extrabold">{L("Check pipeline (/api/analyze)", "जाँच पाइपलाइन (/api/analyze)")}</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.4fr]" data-testid="arch-diagram">
          <div>
            <Node title={L("Client (browser)", "क्लाइंट (ब्राउज़र)")} testid="arch-client">
              {L("Text, audio, screenshot or sample. History and settings live only in this browser.", "टेक्स्ट, ऑडियो, स्क्रीनशॉट या सैंपल। इतिहास और सेटिंग केवल इस ब्राउज़र में।")}
            </Node>
            <Arrow label={L("POST, streamed events back (NDJSON)", "POST, स्ट्रीम इवेंट वापस (NDJSON)")} />
            <Node title={L("Route handler", "रूट हैंडलर")}>
              {L("Validates size and type, never writes the upload to disk. Holds the API key server-side only.", "आकार और प्रकार जाँचता है, अपलोड डिस्क पर नहीं लिखता। API कुंजी केवल सर्वर पर।")}
            </Node>
            <Arrow />
            <Node title={L("Mode switch", "मोड स्विच")}>
              {L("Key present and not forced to demo: live path. Otherwise, or if live fails on a built-in sample: cached demo path.", "कुंजी हो और डेमो अनिवार्य न हो: लाइव पथ। वरना, या सैंपल पर लाइव विफल हो: कैश्ड डेमो पथ।")}
            </Node>
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">{L("Six agent stages, shown live in the trace", "छह एजेंट चरण, ट्रेस में लाइव")}</p>
            <Node n="1" title={L("Intake", "इनटेक")} testid="arch-agent">
              {L("Text passes straight through. Audio or an image is transcribed by Gemini. Output: a transcript and its language.", "टेक्स्ट सीधा जाता है। ऑडियो या इमेज Gemini से ट्रांसक्राइब होती है।")}
            </Node>
            <Arrow />
            <Node n="2-5" tone="model" title={L("ONE structured Gemini call", "एक संरचित Gemini कॉल")} testid="arch-model">
              <p>{L("A single JSON-schema response carries the pattern match, authority-claim checks, risk score with evidence quotes, and the ordered actions with a bilingual complaint. The four stages below are revealed one by one as each section of the streamed JSON completes.", "एक ही JSON-स्कीमा उत्तर में पैटर्न मिलान, दावों की जाँच, प्रमाण सहित जोखिम स्कोर, और द्विभाषी शिकायत सहित कार्रवाइयाँ होती हैं। नीचे के चार चरण स्ट्रीम किए JSON के हर भाग के पूरा होने पर खुलते हैं।")}</p>
              <ol className="mt-2 grid grid-cols-2 gap-2 text-xs font-bold text-ink">
                {["2 Pattern Matcher", "3 Claim Verifier", "4 Risk Scorer", "5 Action Planner"].map((a) => (
                  <li key={a} className="rounded-lg bg-surface-2 px-2 py-1.5">{a}</li>
                ))}
              </ol>
              <p className="mt-3 font-bold text-ink">{L("Model fallback chain, tried in order:", "मॉडल फ़ॉलबैक श्रृंखला, क्रम से:")}</p>
              <ol className="mt-1 flex flex-wrap items-center gap-1 text-xs font-bold">
                {GEMINI_FALLBACKS.map((m, i) => (
                  <li key={m} className="flex items-center gap-1">
                    <code className="rounded bg-surface-2 px-1.5 py-1">{m}</code>
                    {i < GEMINI_FALLBACKS.length - 1 && <span aria-hidden>&rarr;</span>}
                  </li>
                ))}
              </ol>
              <p className="mt-1 text-xs">{L("One short retry on 429/503, a per-attempt timeout and an overall time budget.", "429/503 पर एक छोटा पुनः प्रयास, प्रति-प्रयास टाइमआउट और कुल समय सीमा।")}</p>
            </Node>
            <Arrow label={L("every quote must be verbatim", "हर उद्धरण शब्दशः होना चाहिए")} />
            <Node n="3" tone="guard" title={L("Quote verifier", "कोट वेरिफ़ायर")} testid="arch-verifier">
              {L("Each claim and evidence quote must be an exact substring of the transcript and each fact id must exist in the fact base. Fabricated quotes are dropped and counted. A SCAM verdict needs at least one verified red-flag quote.", "हर दावा और प्रमाण उद्धरण ट्रांसक्रिप्ट का ठीक वही अंश होना चाहिए और हर तथ्य-आईडी तथ्य-आधार में हो। गढ़े उद्धरण हटा दिए जाते हैं। SCAM के लिए कम से कम एक सत्यापित उद्धरण ज़रूरी।")}
            </Node>
            <Arrow />
            <Node n="6" tone="guard" title={L("PII guard", "PII गार्ड")} testid="arch-pii">
              {L("Masks the victim's Aadhaar, PAN, card and account numbers everywhere, then re-verifies quotes against the masked text. Suspect phone numbers, UPI IDs and links are kept because they are the evidence.", "पीड़ित के आधार, PAN, कार्ड और खाता नंबर हर जगह मास्क करता है, फिर मास्क्ड टेक्स्ट पर उद्धरण दोबारा जाँचता है। संदिग्ध फ़ोन, UPI ID और लिंक रखे जाते हैं क्योंकि वही प्रमाण हैं।")}
            </Node>
            <Arrow />
            <Node tone="ok" title={L("Verdict and result to the UI", "वर्डिक्ट और परिणाम UI को")} testid="arch-verdict">
              {L("Verdict is derived from the score (70+ SCAM, 30-69 SUSPICIOUS, below 30 LIKELY SAFE). A LIKELY SAFE result never carries a complaint.", "वर्डिक्ट स्कोर से निकलता है (70+ SCAM, 30-69 SUSPICIOUS, 30 से कम LIKELY SAFE)। LIKELY SAFE के साथ शिकायत कभी नहीं आती।")}
            </Node>
          </div>
        </div>
      </section>

      <section aria-labelledby="paths-h" className="mt-12">
        <h2 id="paths-h" className="text-2xl font-extrabold">{L("Other paths", "अन्य पथ")}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Node title={L("Live Guard chunk loop (/api/guard)", "लाइव गार्ड चंक लूप (/api/guard)")} testid="arch-guard">
            <ol className="list-decimal space-y-1 pl-5">
              <li>{L("Browser records a few seconds of the call.", "ब्राउज़र कॉल के कुछ सेकंड रिकॉर्ड करता है।")}</li>
              <li>{L("Each chunk plus the running transcript goes to a lightweight model first.", "हर चंक और अब तक का ट्रांसक्रिप्ट पहले हल्के मॉडल को जाता है।")}</li>
              <li>{L("A rising risk crosses a threshold and the alarm sounds.", "बढ़ता जोखिम सीमा पार करे तो अलार्म बजता है।")}</li>
              <li>{L("Dismissing the alarm stops the loop. Audio is discarded after each chunk.", "अलार्म बंद करने पर लूप रुकता है। हर चंक के बाद ऑडियो हटा दिया जाता है।")}</li>
            </ol>
          </Node>
          <Node title={L("Demo-mode path", "डेमो-मोड पथ")} testid="arch-demo">
            {L("With no key, KAVACH_DEMO_MODE=1, or when the live chain fails on a built-in sample, cached agent outputs are served. They still go through the same quote verifier and PII guard, so the demo exercises the real pipeline code. Other input shows a clear error, never a fake result.", "कुंजी न हो, KAVACH_DEMO_MODE=1 हो, या सैंपल पर लाइव श्रृंखला विफल हो, तो कैश्ड आउटपुट मिलते हैं। वे उसी वेरिफ़ायर और PII गार्ड से गुज़रते हैं। अन्य इनपुट पर स्पष्ट त्रुटि, नकली परिणाम नहीं।")}
          </Node>
          <Node title={L("API consumers (planned)", "API उपभोक्ता (योजना)")}>
            {L("The same pipeline sits behind a versioned per-check API for banks, UPI apps and telcos, and a structured feed for state cyber cells. See the business page.", "यही पाइपलाइन बैंकों, UPI ऐप और टेलीकॉम के लिए प्रति-जाँच API के पीछे है। बिज़नेस पेज देखें।")}
          </Node>
        </div>
      </section>

      <section aria-labelledby="priv-h" className="mt-12">
        <h2 id="priv-h" className="text-2xl font-extrabold">{L("Privacy and security", "गोपनीयता और सुरक्षा")}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="arch-privacy">
          {[
            L("No database. Nothing is stored server-side.", "कोई डेटाबेस नहीं। सर्वर पर कुछ संग्रहित नहीं।"),
            L("Uploads are validated in memory and never written to disk or logged.", "अपलोड मेमोरी में जाँचे जाते हैं, डिस्क पर नहीं लिखे या लॉग नहीं होते।"),
            L("History, family list and settings persist only in your browser (localStorage) and can be cleared.", "इतिहास, परिवार सूची और सेटिंग केवल आपके ब्राउज़र में रहती हैं और मिटाई जा सकती हैं।"),
            L("Victim identifiers are masked on the server before the result is sent.", "पीड़ित की पहचान परिणाम भेजने से पहले सर्वर पर मास्क होती है।"),
            L("The Gemini key is server-only and never reaches the browser bundle.", "Gemini कुंजी केवल सर्वर पर है, ब्राउज़र बंडल में नहीं जाती।"),
            L("Kavach never files a complaint for you: you review, edit and submit it yourself.", "कवच आपकी ओर से शिकायत दाखिल नहीं करता: आप खुद देखकर भेजते हैं।"),
          ].map((p) => (
            <li key={p} className="card p-4 text-sm">{p}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">{L("Note: in live mode, the text or audio you submit is sent to Google's Gemini API for processing. In demo mode nothing leaves the server.", "ध्यान दें: लाइव मोड में आपका टेक्स्ट या ऑडियो प्रोसेसिंग के लिए Google Gemini API को भेजा जाता है। डेमो मोड में कुछ सर्वर से बाहर नहीं जाता।")}</p>
      </section>

      <section aria-labelledby="stack-h" className="mt-12">
        <h2 id="stack-h" className="text-2xl font-extrabold">{L("Tech stack", "टेक स्टैक")}</h2>
        <ul className="mt-4 flex flex-wrap gap-2 text-sm font-bold" data-testid="arch-stack">
          {["Next.js (App Router)", "React", "TypeScript", "Tailwind CSS", "Google Gen AI SDK (@google/genai)", "Gemini 3.x Flash and Flash-Lite", "Web Audio and MediaRecorder", "No database", "Vercel-ready"].map((s) => (
            <li key={s} className="rounded-full border border-line bg-surface px-3 py-1.5">{s}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
