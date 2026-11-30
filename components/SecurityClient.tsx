"use client";

import Link from "next/link";
import { useL } from "./useL";

interface Bi {
  en: string;
  hi: string;
}
const b = (en: string, hi: string): Bi => ({ en, hi });

const ASSETS: Bi[] = [
  b("What people paste or upload: call transcripts, chats, screenshots, audio. The most sensitive asset.", "लोग जो चिपकाते या अपलोड करते हैं: कॉल ट्रांसक्रिप्ट, चैट, स्क्रीनशॉट, ऑडियो। सबसे संवेदनशील संपत्ति।"),
  b("Suspect identifiers (phones, UPI IDs, links) and the blocklist kept in the user's own browser.", "संदिग्ध पहचान (फ़ोन, UPI ID, लिंक) और उपयोगकर्ता के अपने ब्राउज़र में रखी ब्लॉकलिस्ट।"),
  b("The Gemini API key (server environment only) and the cost it can generate.", "Gemini API कुंजी (सिर्फ़ सर्वर परिवेश में) और उससे हो सकने वाला खर्च।"),
  b("Trust in the verdict: a wrong SAFE can cost someone their savings.", "फ़ैसले पर भरोसा: ग़लत SAFE किसी की जमा-पूँजी छीन सकता है।"),
];
const ADVERSARIES: Bi[] = [
  b("A scammer who writes the message knowing an AI may read it: prompt injection, hidden characters, look-alike letters, encoded text, a scam split across messages.", "ठग जो जानता है कि संदेश कोई AI पढ़ सकता है: प्रॉम्प्ट इंजेक्शन, छिपे अक्षर, मिलते-जुलते अक्षर, एन्कोडेड पाठ, कई संदेशों में बँटी ठगी।"),
  b("The owner of a link or web page being inspected: may aim the server at internal addresses (SSRF), serve huge or endless bodies, or put instructions for the AI in the page text.", "जाँचे जा रहे लिंक या पन्ने का मालिक: सर्वर को आंतरिक पतों (SSRF) की ओर मोड़ सकता है, विशाल या अंतहीन सामग्री दे सकता है, या पन्ने में AI के लिए निर्देश छिपा सकता है।"),
  b("An abusive client that hammers the endpoints to burn model quota.", "दुरुपयोग करने वाला क्लाइंट जो मॉडल कोटा खत्म करने के लिए एंडपॉइंट पर बाढ़ लाता है।"),
  b("A curious third party looking for stored personal data.", "जिज्ञासु तीसरा पक्ष जो संग्रहित निजी डेटा खोजता है।"),
];
const SURFACES: Bi[] = [
  b("Text, audio and image input on /analyze, /guard and POST /api/v1/analyze.", "/analyze, /guard और POST /api/v1/analyze पर पाठ, ऑडियो और छवि इनपुट।"),
  b("URLs on /xray and in /lookup (the server makes outbound requests).", "/xray और /lookup में URL (सर्वर बाहर अनुरोध भेजता है)।"),
  b("QR payloads on /qr (decoded in the browser, never fetched).", "/qr पर QR पेलोड (ब्राउज़र में डिकोड, कभी खोले नहीं जाते)।"),
  b("Scammer chat pasted into /decoy.", "/decoy में चिपकाई गई ठग की चैट।"),
  b("Fetched page text, which goes to the brand-judgement prompt.", "खोले गए पन्ने का पाठ, जो ब्रांड-आकलन प्रॉम्प्ट में जाता है।"),
];

interface Owasp {
  id: string;
  name: string;
  en: string;
  hi: string;
  files: string[];
}
const OWASP: Owasp[] = [
  { id: "LLM01", name: "Prompt Injection", en: "Every untrusted text is normalised (NFKC, invisible characters stripped, look-alike letters mapped, spaced-out and leet words rejoined) and scanned for injection phrases in English, Hinglish and Hindi, and for base64 blobs, before analysis. A hit is itself a red flag: it adds an evidence quote and raises the score to at least SUSPICIOUS. Prompts wrap untrusted text in <untrusted_*> tags (a fake closing tag is defused) and the system prompt says everything inside is data. Eight adversarial cases are scored as a separate group on /eval. Limit: rules are heuristic and a novel phrasing can slip past; a harmless mention in an awareness context is deliberately not flagged.", hi: "हर अविश्वसनीय पाठ को विश्लेषण से पहले सामान्य किया जाता है (NFKC, अदृश्य अक्षर हटाना, मिलते-जुलते अक्षर बदलना, अलग-अलग किए शब्द जोड़ना) और अंग्रेज़ी, हिंग्लिश व हिंदी में इंजेक्शन वाक्यों और base64 ब्लॉक के लिए जाँचा जाता है। कोई मेल मिलना अपने आप में लाल झंडा है: सबूत जुड़ता है और स्कोर कम से कम SUSPICIOUS हो जाता है। प्रॉम्प्ट अविश्वसनीय पाठ को <untrusted_*> टैग में रखते हैं (नकली समापन टैग निष्क्रिय किया जाता है) और सिस्टम प्रॉम्प्ट कहता है कि भीतर का सब डेटा है। आठ प्रतिकूल केस /eval पर अलग समूह में स्कोर होते हैं। सीमा: नियम अनुमानी हैं और नया शब्द-विन्यास निकल सकता है; जागरूकता संदर्भ में सिर्फ़ ज़िक्र जानबूझकर फ़्लैग नहीं होता।", files: ["lib/injection.ts", "lib/pipeline.ts", "lib/providers/gemini.ts", "lib/providers/gemini-guard.ts", "lib/providers/gemini-xray.ts", "lib/decoy/service.ts", "scripts/check-injection.ts"] },
  { id: "LLM02", name: "Sensitive Information Disclosure", en: "Victim identifiers (phone numbers, Aadhaar, PAN, card and account numbers) are masked in the transcript, evidence, summaries, complaint and actions before anything is returned. Suspect identifiers are kept on purpose, because they are what the user reports. Nothing the user submits is written to a database or log.", hi: "पीड़ित की पहचान (फ़ोन, आधार, PAN, कार्ड और खाता नंबर) लौटाने से पहले ट्रांसक्रिप्ट, सबूत, सारांश, शिकायत और कार्रवाई में छिपा दी जाती है। संदिग्ध की पहचान जानबूझकर रखी जाती है क्योंकि उपयोगकर्ता वही रिपोर्ट करता है। उपयोगकर्ता का सबमिट किया कुछ भी डेटाबेस या लॉग में नहीं लिखा जाता।", files: ["lib/pii.ts", "lib/pipeline.ts", "lib/guard-service.ts"] },
  { id: "LLM03", name: "Supply Chain", en: "Few dependencies, locked by package-lock.json. The model is a managed API (no weights are hosted or downloaded). Limit: no automated dependency audit runs in CI.", hi: "कम निर्भरताएँ, package-lock.json से बंद। मॉडल प्रबंधित API है (कोई वज़न होस्ट या डाउनलोड नहीं होता)। सीमा: CI में स्वचालित निर्भरता ऑडिट नहीं चलता।", files: ["package.json", "package-lock.json"] },
  { id: "LLM05", name: "Improper Output Handling", en: "Model output is requested as schema-constrained JSON and rendered as escaped React text, never as HTML. Quotes must be verbatim substrings of the input or they are dropped. Decoy replies pass a safety filter. The X-ray brand judgement is validated and cannot call a genuine brand domain fake. CSV exports neutralise spreadsheet formulas.", hi: "मॉडल का आउटपुट स्कीमा-बद्ध JSON में माँगा जाता है और escaped React पाठ के रूप में दिखता है, HTML के रूप में कभी नहीं। उद्धरण इनपुट के हू-ब-हू अंश होने चाहिए वरना हटा दिए जाते हैं। डिकॉय के उत्तर सुरक्षा फ़िल्टर से गुज़रते हैं। X-ray का ब्रांड आकलन जाँचा जाता है और असली ब्रांड डोमेन को नक़ली नहीं कह सकता। CSV निर्यात स्प्रेडशीट सूत्र निष्क्रिय करता है।", files: ["lib/quotes.ts", "lib/decoy/safety.ts", "lib/xray.ts", "lib/stix.ts"] },
  { id: "LLM06", name: "Excessive Agency", en: "The models have no tools that act in the world. They return JSON. The model never chooses which URL to fetch: the server fetches only what the user typed, through the SSRF guard. The Decoy only drafts text; a human copies and sends it.", hi: "मॉडल के पास दुनिया में कुछ करने वाले टूल नहीं हैं। वे JSON लौटाते हैं। कौन-सा URL खोलना है यह मॉडल कभी नहीं चुनता: सर्वर सिर्फ़ वही खोलता है जो उपयोगकर्ता ने लिखा, SSRF रक्षक से गुज़रकर। डिकॉय केवल पाठ का मसौदा बनाता है; इंसान कॉपी करके भेजता है।", files: ["lib/ssrf.ts", "lib/xray.ts", "lib/decoy/service.ts"] },
  { id: "LLM07", name: "System Prompt Leakage", en: "System prompts hold no secrets: only the public scam playbook and fact base. The API key lives only in the server environment and is never placed in a prompt. The prompts also tell the model not to reveal them.", hi: "सिस्टम प्रॉम्प्ट में कोई गोपनीय बात नहीं: सिर्फ़ सार्वजनिक ठगी प्लेबुक और तथ्य-आधार। API कुंजी सिर्फ़ सर्वर परिवेश में है और प्रॉम्प्ट में कभी नहीं रखी जाती। प्रॉम्प्ट मॉडल से उन्हें उजागर न करने को भी कहते हैं।", files: ["lib/providers/gemini-core.ts", "lib/config.ts"] },
  { id: "LLM09", name: "Misinformation", en: "A SCAM verdict (70 and above) needs at least one verified red-flag quote, otherwise the score is capped. Every quote shown is checked against the input. The /eval page reports measured accuracy, labels offline-baseline numbers as such, and shows misses.", hi: "SCAM फ़ैसले (70 या अधिक) के लिए कम से कम एक सत्यापित लाल-झंडा उद्धरण ज़रूरी है, वरना स्कोर सीमित हो जाता है। दिखाया गया हर उद्धरण इनपुट से मिलाया जाता है। /eval पेज मापी हुई सटीकता बताता है, ऑफ़लाइन-बेसलाइन संख्याओं को वैसा ही लिखता है और चूक दिखाता है।", files: ["lib/pipeline.ts", "lib/quotes.ts", "components/EvalClient.tsx"] },
  { id: "LLM10", name: "Unbounded Consumption", en: "Input caps (20,000 characters for text, 15 MB for uploads, 40 messages of 4,000 characters for the Decoy), output-token caps on the Guard, Decoy and X-ray calls, per-attempt and total time budgets, and in-memory rate limits on /api/v1/analyze (10 per minute) and /api/xray (20 per minute) per client. Limits: the limiter is per server instance, and /api/analyze, /api/guard and /api/decoy have size and time caps but no rate limiter. Hedged requests can run two models at once on slow calls.", hi: "इनपुट सीमाएँ (पाठ के लिए 20,000 अक्षर, अपलोड के लिए 15 MB, डिकॉय के लिए 4,000 अक्षरों के 40 संदेश), गार्ड, डिकॉय और X-ray कॉल पर आउटपुट-टोकन सीमा, प्रति-प्रयास और कुल समय-सीमा, और /api/v1/analyze (10 प्रति मिनट) व /api/xray (20 प्रति मिनट) पर प्रति क्लाइंट इन-मेमोरी दर-सीमा। सीमाएँ: लिमिटर प्रति सर्वर इंस्टेंस है, और /api/analyze, /api/guard व /api/decoy पर आकार और समय की सीमा है पर दर-सीमा नहीं। धीमी कॉल पर hedged अनुरोध एक साथ दो मॉडल चला सकते हैं।", files: ["app/api/analyze/route.ts", "app/api/decoy/route.ts", "app/api/v1/analyze/route.ts", "app/api/xray/route.ts", "lib/rate-limit.ts", "lib/config.ts"] },
];
const NOT_APPLICABLE = b("Not applicable: LLM04 Data and Model Poisoning (nothing is trained or fine-tuned here) and LLM08 Vector and Embedding Weaknesses (no vector store or retrieval index).", "लागू नहीं: LLM04 डेटा और मॉडल पॉइज़निंग (यहाँ कुछ प्रशिक्षित या फ़ाइन-ट्यून नहीं होता) और LLM08 वेक्टर और एम्बेडिंग कमज़ोरियाँ (कोई वेक्टर स्टोर या रिट्रीवल इंडेक्स नहीं)।");

const SSRF: Bi[] = [
  b("Only http and https. No user name or password in the link. Only ports 80, 443, 8080 and 8443.", "सिर्फ़ http और https। लिंक में यूज़र नाम या पासवर्ड नहीं। सिर्फ़ पोर्ट 80, 443, 8080 और 8443।"),
  b("The host name is resolved and EVERY returned address must be public. Loopback, private, link-local, carrier-grade NAT, multicast and cloud-metadata addresses (169.254.169.254, 100.100.100.200, 192.0.0.192, fd00:ec2::254) are refused, for IPv4 and IPv6 including IPv4-mapped, NAT64 and 6to4 forms.", "होस्ट नाम का पता निकाला जाता है और लौटे हर पते का सार्वजनिक होना ज़रूरी है। लूपबैक, निजी, लिंक-लोकल, कैरियर-ग्रेड NAT, मल्टीकास्ट और क्लाउड-मेटाडेटा पते (169.254.169.254, 100.100.100.200, 192.0.0.192, fd00:ec2::254) IPv4 और IPv6 दोनों में अस्वीकार, IPv4-मैप्ड, NAT64 और 6to4 रूप समेत।"),
  b("Odd IP spellings are decoded first: 0x7f.0.0.1, 2130706433, 017700000001, 127.1, [::1], [::ffff:127.0.0.1].", "अजीब IP लिखावट पहले डिकोड होती है: 0x7f.0.0.1, 2130706433, 017700000001, 127.1, [::1], [::ffff:127.0.0.1]।"),
  b("The connection is pinned to the checked address (the socket never does its own DNS lookup), which defeats DNS rebinding.", "कनेक्शन जाँचे गए पते पर ही बँधा रहता है (सॉकेट अपना DNS लुकअप नहीं करता), जिससे DNS रीबाइंडिंग नाकाम होती है।"),
  b("Redirects are followed by hand, at most 5, and every hop repeats all checks. A redirect to a private address or a file: link stops the chain and is reported.", "रीडायरेक्ट हाथ से, अधिकतम 5, और हर पड़ाव पर सारी जाँच दोहराई जाती है। निजी पते या file: लिंक पर रीडायरेक्ट श्रृंखला रोक देता है और रिपोर्ट होता है।"),
  b("5 seconds per request (12 overall), 1 MB body cap, no decompression, no cookies sent or stored, and no JavaScript is executed: the page is only read as text.", "प्रति अनुरोध 5 सेकंड (कुल 12), 1 MB सामग्री सीमा, कोई डीकंप्रेशन नहीं, कोई कुकी न भेजी न रखी जाती, और कोई JavaScript नहीं चलती: पन्ना सिर्फ़ पाठ की तरह पढ़ा जाता है।"),
  b("Limit: TLS certificates are inspected but not required to be valid, so that broken certificates can be reported. The page is untrusted data either way.", "सीमा: TLS प्रमाणपत्र जाँचे जाते हैं पर वैध होना अनिवार्य नहीं, ताकि टूटे प्रमाणपत्र रिपोर्ट हो सकें। पन्ना दोनों हाल में अविश्वसनीय डेटा है।"),
];

const PRIVACY: Bi[] = [
  b("No accounts and no database: nothing you submit is stored on our servers. History, the blocklist and console decisions stay in your browser's local storage, and the Clear buttons remove them.", "कोई खाता नहीं और कोई डेटाबेस नहीं: आपका सबमिट किया कुछ भी हमारे सर्वर पर संग्रहित नहीं होता। इतिहास, ब्लॉकलिस्ट और कंसोल निर्णय आपके ब्राउज़र की लोकल स्टोरेज में रहते हैं, और साफ़ करें बटन उन्हें हटा देते हैं।"),
  b("In live mode the text (or audio, or image) you submit is sent to Google's Gemini API to be analysed. That is a third-party processor. In demo mode nothing leaves the server for a model.", "लाइव मोड में आपका सबमिट किया पाठ (या ऑडियो, या छवि) विश्लेषण के लिए Google के Gemini API को भेजा जाता है। यह तीसरे पक्ष का प्रोसेसर है। डेमो मोड में मॉडल के लिए कुछ सर्वर से बाहर नहीं जाता।"),
  b("Victim identifiers are masked in everything returned. The QR scanner decodes in your browser; the image never leaves your device.", "लौटाई गई हर चीज़ में पीड़ित की पहचान छिपी होती है। QR स्कैनर आपके ब्राउज़र में डिकोड करता है; छवि आपके डिवाइस से बाहर नहीं जाती।"),
  b("Link X-ray sends the link you typed to the sites it inspects and to the public RDAP registries (data.iana.org, rdap.org and the registry's server) to read domain age. Those requests carry no cookies and no personal data.", "लिंक एक्स-रे आपका लिखा लिंक उन साइटों को भेजता है जिन्हें वह जाँचता है और डोमेन की उम्र पढ़ने के लिए सार्वजनिक RDAP रजिस्ट्रियों (data.iana.org, rdap.org और रजिस्ट्री के सर्वर) को। इन अनुरोधों में कोई कुकी या निजी डेटा नहीं होता।"),
  b("DPDP Act 2023 alignment, in spirit: data minimisation (only what is needed to answer), purpose limitation (used only to produce the verdict), no retention on our side, and a plain-language notice of the third-party processor above. This describes design intent. It is not a legal compliance certification and has not been reviewed by counsel.", "DPDP अधिनियम 2023 से तालमेल, भावना में: डेटा न्यूनतमीकरण (जवाब देने भर का), उद्देश्य सीमा (सिर्फ़ फ़ैसला बनाने में), हमारी ओर से कोई प्रतिधारण नहीं, और ऊपर के तीसरे पक्ष प्रोसेसर की सरल भाषा में सूचना। यह डिज़ाइन का इरादा बताता है। यह कानूनी अनुपालन प्रमाणन नहीं है और किसी वकील ने इसकी समीक्षा नहीं की।"),
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10" aria-labelledby={id} data-testid={`sec-${id}`}>
      <h2 id={id} className="text-2xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

export function SecurityClient() {
  const L = useL();
  const bi = (x: Bi) => L(x.en, x.hi);
  const list = (items: Bi[]) => (
    <ul className="mt-2 list-disc space-y-1.5 pl-5">
      {items.map((x, i) => <li key={i}>{bi(x)}</li>)}
    </ul>
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <p className="text-xs font-extrabold uppercase tracking-widest text-accent-text">{L("Security", "सुरक्षा")}</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{L("How Kavach defends itself", "कवच अपनी रक्षा कैसे करता है")}</h1>
      <p className="mt-2 max-w-3xl text-muted">{L("A scam-checking tool is a target: scammers will try to fool it, and a link checker can be turned against the server running it. This page states the threat model and what the code really does about it. It lists only protections that exist in this repository, with the files to read, and says plainly where the limits are.", "ठगी जाँचने वाला टूल निशाना होता है: ठग उसे बहकाने की कोशिश करेंगे, और लिंक-चेकर को उसे चलाने वाले सर्वर के खिलाफ़ मोड़ा जा सकता है। यह पन्ना ख़तरे का मॉडल और कोड असल में क्या करता है, बताता है। इसमें सिर्फ़ वही सुरक्षा है जो इस रिपॉज़िटरी में मौजूद है, पढ़ने के लिए फ़ाइलों के साथ, और सीमाएँ साफ़ लिखी हैं।")}</p>
      <nav aria-label={L("Toolkit", "टूलकिट")} className="mt-4 flex flex-wrap gap-2">
        <Link href="/xray" className="chip">{L("Link X-ray", "लिंक एक्स-रे")}</Link>
        <Link href="/qr" className="chip">{L("QR / UPI Scanner", "QR / UPI स्कैनर")}</Link>
        <Link href="/eval" className="chip">{L("Adversarial results on /eval", "/eval पर प्रतिकूल परिणाम")}</Link>
      </nav>

      <Section id="threat" title={L("Threat model", "ख़तरे का मॉडल")}>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <div className="card p-4"><h3 className="font-extrabold">{L("Assets", "संपत्तियाँ")}</h3>{list(ASSETS)}</div>
          <div className="card p-4"><h3 className="font-extrabold">{L("Adversaries", "विरोधी")}</h3>{list(ADVERSARIES)}</div>
          <div className="card p-4"><h3 className="font-extrabold">{L("Attack surfaces", "हमले की सतहें")}</h3>{list(SURFACES)}</div>
        </div>
      </Section>

      <Section id="owasp" title={L("OWASP Top 10 for LLM Applications (2025)", "LLM एप्लिकेशन के लिए OWASP टॉप 10 (2025)")}>
        <p className="mt-1 text-sm text-muted">{L("Only the items that apply to this app. Reference: ", "सिर्फ़ वही बिंदु जो इस ऐप पर लागू हैं। संदर्भ: ")}<a className="font-bold text-accent-text underline" href="https://genai.owasp.org/llm-top-10/" target="_blank" rel="noopener noreferrer">genai.owasp.org/llm-top-10</a></p>
        <ul className="mt-3 space-y-3" data-testid="owasp-list">
          {OWASP.map((o) => (
            <li key={o.id} className="card p-4" data-testid="owasp-item">
              <p className="font-extrabold"><span className="num text-accent-text">{o.id}</span> {o.name}</p>
              <p className="mt-1">{L(o.en, o.hi)}</p>
              <p className="mt-2 flex flex-wrap gap-1.5 text-xs">{o.files.map((f) => <code key={f} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">{f}</code>)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">{bi(NOT_APPLICABLE)}</p>
      </Section>

      <Section id="ssrf" title={L("SSRF protections (Link X-ray)", "SSRF सुरक्षा (लिंक एक्स-रे)")}>
        {list(SSRF)}
        <p className="mt-2 flex flex-wrap gap-1.5 text-xs"><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">lib/ssrf.ts</code><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">scripts/check-ssrf.ts</code><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">lib/xray-page.ts</code></p>
      </Section>

      <Section id="privacy" title={L("Privacy by design", "डिज़ाइन में गोपनीयता")}>
        {list(PRIVACY)}
        <p className="mt-2 flex flex-wrap gap-1.5 text-xs"><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">lib/pii.ts</code><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">lib/suspects-store.ts</code></p>
      </Section>

      <Section id="limits" title={L("Rate limiting and the decoy safety filter", "दर-सीमा और डिकॉय सुरक्षा फ़िल्टर")}>
        {list([
          b("Rate limiting: a sliding-window limiter allows 10 requests a minute per client on the public API and 20 on Link X-ray, and answers 429 with Retry-After. It is in memory, per server instance; a production deployment would use a shared store.", "दर-सीमा: स्लाइडिंग-विंडो लिमिटर सार्वजनिक API पर प्रति क्लाइंट 10 अनुरोध प्रति मिनट और लिंक एक्स-रे पर 20 देता है, और Retry-After के साथ 429 लौटाता है। यह इन-मेमोरी और प्रति सर्वर इंस्टेंस है; उत्पादन में साझा स्टोर लगेगा।"),
          b("Decoy safety filter: every live decoy reply is checked on the server. A reply with digits, links or UPI IDs, secrets, or threat and authority language is thrown away and replaced by a safe scripted stalling line, with a visible note. The persona never sends money, codes or personal data, and a human sends every message.", "डिकॉय सुरक्षा फ़िल्टर: हर लाइव डिकॉय उत्तर सर्वर पर जाँचा जाता है। अंक, लिंक या UPI ID, गोपनीय जानकारी, या धमकी व अधिकार की भाषा वाला उत्तर हटाकर सुरक्षित तैयार टालने वाली पंक्ति से बदला जाता है, दिखाई देने वाले नोट के साथ। पर्सोना कभी पैसे, कोड या निजी डेटा नहीं भेजता, और हर संदेश इंसान भेजता है।"),
        ])}
        <p className="mt-2 flex flex-wrap gap-1.5 text-xs"><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">lib/rate-limit.ts</code><code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">lib/decoy/safety.ts</code></p>
      </Section>

      <Section id="disclosure" title={L("Responsible disclosure", "ज़िम्मेदार प्रकटीकरण")}>
        <p className="mt-2">{L("Found a vulnerability? Please report it privately before making it public, with steps to reproduce. We will acknowledge it and work on a fix.", "कोई कमज़ोरी मिली? कृपया उसे सार्वजनिक करने से पहले निजी तौर पर बताएँ, दोहराने के चरणों के साथ। हम पावती देंगे और सुधार पर काम करेंगे।")}</p>
        <p className="mt-3 card p-4 font-mono font-bold" data-testid="disclosure-email">security@&lt;your-domain&gt;</p>
        <p className="mt-2 text-xs text-muted">{L("Placeholder: the project owner fills in the real address before launch. No response-time promise is made yet.", "स्थानधारक: परियोजना स्वामी लॉन्च से पहले असली पता भरेंगे। अभी प्रतिक्रिया-समय का कोई वादा नहीं किया गया है।")}</p>
      </Section>
    </div>
  );
}
