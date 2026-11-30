"use client";

import Link from "next/link";
import { FIGURES, MARKET, SOURCES, UNIT, marketSizes, unitEconomics } from "@/data/business";
import { ArrowIcon } from "./icons";
import { Badge, SourceLink } from "./SourceLink";
import { useL } from "./useL";

const inr = (n: number, d = 0) => n.toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d });

function Section({ id, title, kicker, children }: { id: string; title: string; kicker?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-32 border-t border-line py-10 first:border-t-0">
      {kicker && <p className="text-xs font-extrabold uppercase tracking-widest text-accent-text">{kicker}</p>}
      <h2 id={`${id}-h`} className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Stat({ value, label, badge, children }: { value: string; label: string; badge: "verified" | "estimate" | "derived"; children?: React.ReactNode }) {
  return (
    <li className="card p-5" data-testid="biz-stat">
      <p className="num break-words text-3xl font-extrabold text-scam">{value}</p>
      <p className="mt-1 text-sm font-semibold">{label}</p>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
        <Badge kind={badge} /> {children}
      </p>
    </li>
  );
}

export function BusinessClient() {
  const L = useL();
  const m = marketSizes();
  const u = unitEconomics();
  const rise = Math.round(((FIGURES.loss2024Cr - FIGURES.loss2023Cr) / FIGURES.loss2023Cr) * 100);
  const daMultiple = FIGURES.da2024Cr / FIGURES.da2022Cr;
  const avgLoss = (FIGURES.loss2024Cr * 1e7) / FIGURES.incidents2024;

  const nav = [
    ["problem", L("Problem", "समस्या")],
    ["market", L("Market", "बाज़ार")],
    ["revenue", L("Revenue", "आय")],
    ["economics", L("Economics", "अर्थशास्त्र")],
    ["gtm", L("Go-to-market", "बाज़ार में उतरना")],
    ["competition", L("Competition", "प्रतिस्पर्धा")],
    ["roadmap", L("Roadmap", "रोडमैप")],
    ["indore", L("Indore pilot", "इंदौर पायलट")],
    ["regulation", L("Regulation", "नियामक")],
    ["sources", L("Sources", "स्रोत")],
  ];

  return (
    <>
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-5xl px-4 pb-12 pt-12 sm:pt-16">
          <p className="mb-4 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#ffc88a]">
            {L("Investor brief", "निवेशक संक्षेप")} &middot; BUILD 2036
          </p>
          <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {L("The trust layer between every Indian and the scam call.", "हर भारतीय और ठगी वाली कॉल के बीच भरोसे की परत।")}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-white/80 sm:text-lg">
            {L(
              "Kavach explains why a call is a scam, verifies the caller's claims against official sources, and drafts the complaint. Sold as a per-check API to banks, UPI apps and telcos, as awareness training to enterprises, and to state cyber cells.",
              "कवच बताता है कि कॉल ठगी क्यों है, कॉल करने वाले के दावों को आधिकारिक स्रोतों से जाँचता है और शिकायत का मसौदा बनाता है। बैंकों, UPI ऐप और टेलीकॉम को प्रति-जाँच API, कंपनियों को जागरूकता प्रशिक्षण और राज्य साइबर सेल को।",
            )}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/analyze" className="btn btn-primary">{L("Try the product", "प्रोडक्ट आज़माएँ")} <ArrowIcon /></Link>
            <Link href="/eval" className="btn border border-white/40 text-white hover:bg-white/10">{L("See the eval", "मूल्यांकन देखें")}</Link>
          </div>
        </div>
      </section>

      <div className="sticky top-[6.5rem] z-30 border-b border-line bg-bg/95 backdrop-blur sm:top-16">
        <nav aria-label={L("Page sections", "पेज के भाग")} className="mx-auto max-w-5xl overflow-x-auto px-3">
          <ul className="flex gap-1 whitespace-nowrap py-1">
            {nav.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="tap rounded-full px-3 text-sm font-bold text-muted hover:text-ink">{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="mx-auto max-w-5xl px-4 pb-6">
        <Section id="problem" kicker={L("The problem", "समस्या")} title={L("A national loss, growing faster than anyone can respond", "एक राष्ट्रीय नुकसान, जो प्रतिक्रिया से तेज़ बढ़ रहा है")}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Stat value={`Rs ${inr(FIGURES.loss2024Cr)} cr`} label={L("lost to cyber fraud by Indians in 2024", "2024 में साइबर ठगी से भारतीयों का नुकसान")} badge="verified">
              <SourceLink k="scroll" /> <SourceLink k="week" />
            </Stat>
            <Stat value={`+${rise}%`} label={L(`over 2023 (Rs ${inr(FIGURES.loss2023Cr)} cr)`, `2023 की तुलना में (Rs ${inr(FIGURES.loss2023Cr)} करोड़)`)} badge="derived">
              <SourceLink k="scroll" /> <SourceLink k="week" /> {L("computed from the two published years", "प्रकाशित दो वर्षों से गणना")}
            </Stat>
            <Stat value={`${inr(FIGURES.incidents2024 / 1e5, 2)} lakh`} label={L(`financial-fraud incidents reported in 2024 (${inr(FIGURES.incidents2023 / 1e5, 2)} lakh in 2023)`, `2024 में दर्ज वित्तीय ठगी की घटनाएँ (2023 में ${inr(FIGURES.incidents2023 / 1e5, 2)} लाख)`)} badge="verified">
              <SourceLink k="week" />
            </Stat>
            <Stat value={`Rs ${inr(FIGURES.da2024Cr)} cr`} label={L("lost to digital-arrest scams in 2024", "2024 में डिजिटल अरेस्ट ठगी में नुकसान")} badge="verified">
              <SourceLink k="inc42" />
            </Stat>
            <Stat value={`${daMultiple.toFixed(1)}x`} label={L(`digital-arrest losses, 2022 (Rs ${FIGURES.da2022Cr} cr) to 2024`, `डिजिटल अरेस्ट नुकसान, 2022 (Rs ${FIGURES.da2022Cr} करोड़) से 2024`)} badge="derived">
              <SourceLink k="inc42" /> {L("computed", "गणना")}
            </Stat>
            <Stat value={`Rs ${inr(avgLoss)}`} label={L("average loss per reported incident, 2024", "2024 में प्रति दर्ज घटना औसत नुकसान")} badge="derived">
              <SourceLink k="scroll" /> <SourceLink k="week" /> {L("losses divided by incidents", "नुकसान / घटनाएँ")}
            </Stat>
          </ul>
          <p className="mt-4 text-sm text-muted">
            {L(
              "Figures come from written replies of the Ministry of Home Affairs in Parliament, as reported by the linked outlets. Reported incidents understate attempts: most scam calls are never reported.",
              "आँकड़े संसद में गृह मंत्रालय के लिखित उत्तरों से हैं, जैसा कि लिंक किए गए समाचार स्रोतों ने बताया। दर्ज घटनाएँ वास्तविक प्रयासों से कम हैं।",
            )}
          </p>
        </Section>

        <Section id="market" kicker="TAM / SAM / SOM" title={L("Sized from the loss pool, with the method shown", "नुकसान के पूल से आकार, तरीका सहित")}>
          <ol className="grid gap-3 sm:grid-cols-3">
            {[
              { k: "TAM", v: m.tam, d: L(`${MARKET.capturePct}% of the Rs ${inr(m.lossPool)} cr 2024 loss pool is what fraud-prevention spend could plausibly capture.`, `2024 के Rs ${inr(m.lossPool)} करोड़ नुकसान का ${MARKET.capturePct}% जो फ्रॉड-रोकथाम खर्च में आ सकता है।`) },
              { k: "SAM", v: m.sam, d: L(`${MARKET.addressablePct}% of TAM arrives through channels (calls, UPI, SMS) that an API or state integration can screen.`, `TAM का ${MARKET.addressablePct}% जो कॉल, UPI, SMS जैसे चैनलों से आता है जिन्हें API स्क्रीन कर सकती है।`) },
              { k: "SOM", v: m.som, d: L(`${MARKET.obtainablePct}% of SAM by year 3, i.e. two to three anchor customers plus pilot state cyber cells.`, `तीसरे वर्ष तक SAM का ${MARKET.obtainablePct}%, यानी 2-3 प्रमुख ग्राहक और पायलट राज्य साइबर सेल।`) },
            ].map((x) => (
              <li key={x.k} className="card p-5" data-testid="biz-market">
                <p className="text-sm font-extrabold text-accent-text">{x.k} <Badge kind="estimate" /></p>
                <p className="num mt-1 text-3xl font-extrabold">Rs {inr(x.v, 1)} cr<span className="text-base font-bold text-muted"> / {L("year", "वर्ष")}</span></p>
                <p className="mt-2 text-sm text-muted">{x.d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted">
            {L("Base: ", "आधार: ")}
            <strong>Rs {inr(m.lossPool)} cr</strong> <SourceLink k="scroll" />. {L("The three percentages are our assumptions, not published data; change them and every result scales linearly. The pool grew 206% in one year, so a flat pool is the conservative case. India only; no export revenue is counted.", "तीनों प्रतिशत हमारे अनुमान हैं, प्रकाशित डेटा नहीं। पूल एक साल में 206% बढ़ा, इसलिए स्थिर पूल रूढ़िवादी मामला है। केवल भारत; निर्यात आय शामिल नहीं।")}
          </p>
        </Section>

        <Section id="revenue" kicker={L("Revenue", "आय")} title={L("Three revenue lines, one engine", "तीन आय स्रोत, एक इंजन")}>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { t: L("B2B per-check API", "B2B प्रति-जाँच API"), who: L("Banks, UPI apps, telcos", "बैंक, UPI ऐप, टेलीकॉम"), p: `Rs ${UNIT.priceInrPerCheck.toFixed(2)} ${L("per check, blended", "प्रति जाँच, औसत")}`, d: L("A bank or UPI app sends a suspicious message or call transcript and gets back a verdict, verified evidence quotes and a Hindi/English warning to show the customer.", "बैंक या UPI ऐप संदिग्ध संदेश या कॉल ट्रांसक्रिप्ट भेजता है और वर्डिक्ट, सत्यापित प्रमाण और ग्राहक को दिखाने के लिए चेतावनी पाता है।") },
              { t: L("Enterprise awareness training", "एंटरप्राइज़ जागरूकता प्रशिक्षण"), who: L("Employers, housing societies, senior-citizen groups", "कंपनियाँ, सोसाइटी, वरिष्ठ नागरिक समूह"), p: `Rs 150 ${L("per seat per year", "प्रति सीट प्रति वर्ष")}`, d: L("Simulated scam calls built from the same playbook the product uses, with a completion dashboard for the employer.", "उसी प्लेबुक से बने नकली ठगी कॉल, नियोक्ता के लिए प्रगति डैशबोर्ड सहित।") },
              { t: L("B2G with I4C and state cyber cells", "I4C और राज्य साइबर सेल के साथ B2G"), who: L("I4C, state and UT cyber cells", "I4C, राज्य और UT साइबर सेल"), p: `Rs 50 ${L("lakh per state per year (pilot)", "लाख प्रति राज्य प्रति वर्ष (पायलट)")}`, d: L("Structured complaint drafts that already carry suspect numbers, UPI IDs and quotes, plus anonymised scam-pattern trends for the helpline 1930 team.", "संदिग्ध नंबर, UPI ID और उद्धरण वाले संरचित शिकायत मसौदे, और 1930 टीम के लिए गुमनाम ठगी-पैटर्न रुझान।") },
            ].map((r) => (
              <article key={r.t} className="card p-5" data-testid="biz-revenue">
                <h3 className="text-lg font-extrabold">{r.t}</h3>
                <p className="mt-1 text-xs font-bold uppercase tracking-wide text-muted">{r.who}</p>
                <p className="num mt-3 text-xl font-extrabold text-accent-text">{r.p} <Badge kind="estimate" /></p>
                <p className="mt-2 text-sm text-muted">{r.d}</p>
              </article>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">{L("All prices are planning assumptions to be validated in pilots. Consumers use Kavach free; the free product is the distribution channel and data-quality flywheel.", "सभी कीमतें पायलट में जाँची जाने वाली योजना-धारणाएँ हैं। उपभोक्ता कवच मुफ़्त इस्तेमाल करते हैं।")}</p>
        </Section>

        <Section id="economics" kicker={L("Unit economics", "यूनिट इकोनॉमिक्स")} title={L("Cost per check versus price", "प्रति जाँच लागत बनाम कीमत")}>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="card p-5" data-testid="biz-unit">
              <p className="text-sm font-bold text-muted">{L("Estimated Gemini cost per check", "अनुमानित Gemini लागत प्रति जाँच")}</p>
              <p className="num mt-1 text-3xl font-extrabold">Rs {u.inr.toFixed(2)}</p>
              <p className="mt-1 text-xs text-muted">${u.usd.toFixed(4)} <Badge kind="estimate" /></p>
            </div>
            <div className="card p-5">
              <p className="text-sm font-bold text-muted">{L("Price per check", "कीमत प्रति जाँच")}</p>
              <p className="num mt-1 text-3xl font-extrabold">Rs {UNIT.priceInrPerCheck.toFixed(2)}</p>
              <p className="mt-1 text-xs text-muted"><Badge kind="estimate" /></p>
            </div>
            <div className="card p-5">
              <p className="text-sm font-bold text-muted">{L("Gross margin on model cost", "मॉडल लागत पर सकल मार्जिन")}</p>
              <p className="num mt-1 text-3xl font-extrabold text-safe">{(u.margin * 100).toFixed(0)}%</p>
              <p className="mt-1 text-xs text-muted"><Badge kind="derived" /> {L("before hosting and support", "होस्टिंग और सपोर्ट से पहले")}</p>
            </div>
          </div>
          <div className="card mt-3 overflow-x-auto p-5 text-sm">
            <p className="font-extrabold">{L("Assumptions", "धारणाएँ")}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
              <li>{L("Model:", "मॉडल:")} {UNIT.model}, ${UNIT.inputUsdPerM}/M {L("input", "इनपुट")}, ${UNIT.outputUsdPerM}/M {L("output tokens", "आउटपुट टोकन")} <SourceLink k="gemini" /> <Badge kind="verified" /></li>
              <li>{UNIT.inputTokens.toLocaleString("en-IN")} {L("input tokens (playbook, fact base, transcript) and", "इनपुट टोकन (प्लेबुक, तथ्य-आधार, ट्रांसक्रिप्ट) और")} {UNIT.outputTokens.toLocaleString("en-IN")} {L("output tokens per check", "आउटपुट टोकन प्रति जाँच")} <Badge kind="estimate" /></li>
              <li>Rs {UNIT.inrPerUsd} / USD <Badge kind="estimate" />. {L("The product makes one model call per text check, so this is the full model cost.", "टेक्स्ट जाँच में एक ही मॉडल कॉल होती है, इसलिए यही पूरी मॉडल लागत है।")}</li>
              <li>{L("Audio and screenshot intake add a transcription step and cost more; they are not modelled here.", "ऑडियो और स्क्रीनशॉट इनटेक में अतिरिक्त चरण और लागत है; यहाँ शामिल नहीं।")}</li>
            </ul>
          </div>
        </Section>

        <Section id="gtm" kicker={L("Go-to-market", "बाज़ार रणनीति")} title={L("Free for families, paid by the institutions that bear the loss", "परिवारों के लिए मुफ़्त, नुकसान उठाने वाली संस्थाओं से आय")}>
          <ol className="grid gap-3 sm:grid-cols-3">
            {[
              [L("1. Earn trust (now)", "1. भरोसा कमाएँ (अभी)"), L("Free consumer web app in Hindi and English, Family Shield sharing and Live Call Guard. Public eval and open architecture build credibility.", "हिंदी-अंग्रेज़ी में मुफ़्त वेब ऐप, फैमिली शील्ड और लाइव कॉल गार्ड। सार्वजनिक मूल्यांकन और खुला आर्किटेक्चर भरोसा बनाते हैं।")],
              [L("2. Land anchors (year 1-2)", "2. प्रमुख ग्राहक (वर्ष 1-2)"), L("Pilot the API with one UPI app or bank fraud team and one telco, paid per check, and one state cyber cell pilot via I4C.", "एक UPI ऐप या बैंक फ्रॉड टीम और एक टेलीकॉम के साथ API पायलट, और I4C के ज़रिये एक राज्य साइबर सेल पायलट।")],
              [L("3. Expand (year 3+)", "3. विस्तार (वर्ष 3+)"), L("Enterprise training through HR and society channels, more languages, then adjacent markets with the same UPI-style fraud.", "HR और सोसाइटी चैनलों से प्रशिक्षण, अधिक भाषाएँ, फिर समान ठगी वाले पड़ोसी बाज़ार।")],
            ].map(([t, d]) => (
              <li key={t as string} className="card p-5">
                <h3 className="font-extrabold">{t}</h3>
                <p className="mt-2 text-sm text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="competition" kicker={L("Competitive landscape", "प्रतिस्पर्धी परिदृश्य")} title={L("Others flag the number. Kavach explains, verifies and files.", "बाकी नंबर फ़्लैग करते हैं। कवच समझाता है, जाँचता है और शिकायत बनाता है।")}>
          <div className="card overflow-x-auto" role="region" aria-label={L("Competitor comparison table", "प्रतिस्पर्धी तुलना तालिका")} tabIndex={0}>
            <table className="w-full min-w-[640px] border-collapse text-left text-sm" data-testid="biz-compare">
              <thead>
                <tr className="border-b border-line bg-surface-2">
                  <th scope="col" className="p-3">{L("Capability", "क्षमता")}</th>
                  <th scope="col" className="p-3">Truecaller <SourceLink k="tcChecker" /> <SourceLink k="tcFamily" /></th>
                  <th scope="col" className="p-3">Sanchar Saathi <SourceLink k="sanchar" /></th>
                  <th scope="col" className="p-3 text-accent-text">Kavach-1930</th>
                </tr>
              </thead>
              <tbody>
                {[
                  [L("Checks a number or link against known reports", "नंबर या लिंक को ज्ञात रिपोर्ट से जाँचता है"), L("Yes", "हाँ"), L("Report portal", "रिपोर्ट पोर्टल"), L("Extracts them from the call", "कॉल से निकालता है")],
                  [L("Reads the whole call or chat and finds the manipulation", "पूरी कॉल या चैट पढ़कर हेरफेर पहचानता है"), L("Number, link and message checks", "नंबर, लिंक और संदेश जाँच"), L("No", "नहीं"), L("Yes, with verbatim evidence quotes", "हाँ, शब्दशः प्रमाण सहित")],
                  [L("Verifies the caller's claims against official sources", "कॉलर के दावों को आधिकारिक स्रोतों से जाँचता है"), L("No", "नहीं"), L("No", "नहीं"), L("Yes: fact base with source links", "हाँ: स्रोत लिंक वाला तथ्य-आधार")],
                  [L("Explains in Hindi for a worried parent", "चिंतित माता-पिता के लिए हिंदी में समझाता है"), L("Not a focus", "प्राथमिकता नहीं"), L("No", "नहीं"), L("Yes, EN and HI, read aloud", "हाँ, EN और HI, पढ़कर सुनाता है")],
                  [L("Drafts the 1930 / cybercrime.gov.in complaint", "1930 / cybercrime.gov.in शिकायत का मसौदा बनाता है"), L("No", "नहीं"), L("Takes reports, no drafting", "रिपोर्ट लेता है, मसौदा नहीं"), L("Yes, editable and printable", "हाँ, संपादन व प्रिंट योग्य")],
                  [L("Protects family members", "परिवार की सुरक्षा"), L("Family Protection (alerts, remote hang-up on Android)", "फैमिली प्रोटेक्शन (अलर्ट, Android पर रिमोट कॉल कटना)"), L("No", "नहीं"), L("Family Shield message sharing; no remote control", "फैमिली शील्ड संदेश साझा; रिमोट कंट्रोल नहीं")],
                ].map((row, i) => (
                  <tr key={i} className="border-b border-line last:border-0">
                    <th scope="row" className="p-3 font-bold">{row[0]}</th>
                    <td className="p-3 text-muted">{row[1]}</td>
                    <td className="p-3 text-muted">{row[2]}</td>
                    <td className="p-3 font-semibold">{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-muted">
            {L("Truecaller is the strongest incumbent and its network of caller reports is a real moat for number reputation. Kavach is complementary: reputation answers who is calling; Kavach answers whether this conversation is a scam and what to do next. Competitor columns summarise the linked public sources as of Nov 2026 and may be incomplete.", "Truecaller सबसे मज़बूत मौजूदा खिलाड़ी है और नंबर की साख में उसका नेटवर्क असली खाई है। कवच पूरक है: साख बताती है कौन कॉल कर रहा है; कवच बताता है कि बातचीत ठगी है या नहीं और आगे क्या करें। प्रतिस्पर्धी कॉलम नवंबर 2026 के सार्वजनिक स्रोतों का सार हैं।")}
          </p>
        </Section>

        <Section id="roadmap" kicker={L("Roadmap to 2036", "2036 तक रोडमैप")} title={L("From a family shield to national scam infrastructure", "फैमिली शील्ड से राष्ट्रीय ठगी-रोधी ढाँचे तक")}>
          <ol className="relative ml-2 space-y-4 border-l-2 border-line pl-5">
            {[
              ["2026", L("Kavach live: verdict, verified evidence, complaint draft, Live Call Guard, public eval.", "कवच लाइव: वर्डिक्ट, सत्यापित प्रमाण, शिकायत मसौदा, लाइव कॉल गार्ड, सार्वजनिक मूल्यांकन।")],
              ["2027", L("Ten Indian languages, share-sheet intake from WhatsApp and SMS, first paid API pilot.", "दस भारतीय भाषाएँ, WhatsApp और SMS से शेयर-शीट इनटेक, पहला भुगतान वाला API पायलट।")],
              ["2028", L("API generally available to banks and UPI apps; first state cyber cell dashboard.", "बैंकों और UPI ऐप के लिए API सामान्य रूप से उपलब्ध; पहला राज्य साइबर सेल डैशबोर्ड।")],
              ["2030", L("Telco integration for in-network warnings; coverage across most states.", "नेटवर्क में चेतावनी के लिए टेलीकॉम एकीकरण; अधिकांश राज्यों में कवरेज।")],
              ["2033", L("Expansion to markets with UPI-style rails and the same scam scripts.", "UPI जैसी प्रणाली और समान ठगी-स्क्रिप्ट वाले बाज़ारों में विस्तार।")],
              ["2036", L("Default scam-check layer inside payments and messaging in India. Ambition, not a forecast.", "भारत में भुगतान और मैसेजिंग के भीतर डिफ़ॉल्ट ठगी-जाँच परत। महत्वाकांक्षा, पूर्वानुमान नहीं।")],
            ].map(([y, d]) => (
              <li key={y as string} className="relative">
                <span className="absolute -left-[1.85rem] top-1 h-3 w-3 rounded-full bg-accent" aria-hidden />
                <p className="num font-extrabold text-accent-text">{y}</p>
                <p className="text-sm text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="indore" kicker={L("Proposed pilot", "प्रस्तावित पायलट")} title={L("Indore launch plan (proposed)", "इंदौर लॉन्च योजना (प्रस्तावित)")}>
          <p data-testid="indore-banner" className="rounded-xl border border-warn bg-warn-soft px-4 py-3 text-sm font-bold text-warn">
            {L("Proposed: no partner engaged yet. Nothing on this page claims a signed pilot, a user count or an endorsement.", "प्रस्तावित: अभी किसी भागीदार से बात नहीं हुई है। इस पन्ने पर किसी हस्ताक्षरित पायलट, उपयोगकर्ता संख्या या समर्थन का दावा नहीं है।")}
          </p>
          <p className="mt-4 max-w-3xl text-sm text-muted">
            {L("Why Indore: it is the builder's home city, so the team can run on-the-ground sessions and judge Hindi, Hinglish and local-bank scam scripts first-hand. The plan below is what we would ask for, not what exists.", "इंदौर क्यों: यह निर्माता का अपना शहर है, इसलिए टीम ज़मीन पर सत्र चला सकती है और हिंदी, हिंग्लिश व स्थानीय बैंक की ठगी-स्क्रिप्टों को सीधे परख सकती है। नीचे की योजना वह है जो हम माँगेंगे, जो मौजूद है वह नहीं।")}
          </p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2" data-testid="indore-partners">
            {[
              [L("Indore Cyber Cell (to be approached)", "इंदौर साइबर सेल (संपर्क किया जाना है)"), L("Evaluate the Fraud Console and complaint drafts on anonymised, consented cases. Kavach files nothing; officers stay in charge.", "गुमनाम, सहमति वाले केस पर फ़्रॉड कंसोल और शिकायत मसौदे परखना। कवच कुछ दर्ज नहीं करता; अधिकारी ही निर्णय लेते हैं।")],
              [L("MP Police 1930 desk (to be approached)", "एमपी पुलिस 1930 डेस्क (संपर्क किया जाना है)"), L("Test whether the structured complaint draft saves intake time, and whether Decoy intel (UPI IDs, numbers) is useful for the desk.", "देखना कि संरचित शिकायत मसौदा इनटेक का समय बचाता है या नहीं, और डिकॉय से मिली जानकारी (UPI ID, नंबर) डेस्क के काम की है या नहीं।")],
              [L("Local cooperative banks (to be approached)", "स्थानीय सहकारी बैंक (संपर्क किया जाना है)"), L("Sandbox use of the screening API on customer-reported messages in shadow mode, plus branch awareness material for senior customers.", "ग्राहकों द्वारा बताए संदेशों पर स्क्रीनिंग API का सैंडबॉक्स उपयोग (शैडो मोड), और वरिष्ठ ग्राहकों के लिए शाखा जागरूकता सामग्री।")],
              [L("Colleges for Kavach Academy (to be approached)", "कवच अकादमी के लिए कॉलेज (संपर्क किया जाना है)"), L("Student volunteers complete Academy scenarios, then run a short session with their own parents and grandparents.", "छात्र स्वयंसेवक अकादमी परिदृश्य पूरे करें, फिर अपने माता-पिता और दादा-दादी के साथ छोटा सत्र चलाएँ।")],
            ].map(([t, d]) => (
              <li key={t as string} className="card p-5">
                <p className="font-extrabold">{t}</p>
                <p className="mt-1 text-sm text-muted">{d}</p>
              </li>
            ))}
          </ul>

          <h3 className="mt-8 text-lg font-extrabold">{L("Success metrics (proposed targets, to be agreed with partners)", "सफलता के मापदंड (प्रस्तावित लक्ष्य, भागीदारों के साथ तय होंगे)")}</h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted" data-testid="indore-metrics">
            <li>{L("Verdict quality: false-positive rate on benign messages of 5 percent or less on a locally labeled set of at least 100 messages, reported with the full confusion matrix.", "वर्डिक्ट की गुणवत्ता: कम से कम 100 संदेशों के स्थानीय लेबल वाले सेट पर सुरक्षित संदेशों में गलत अलार्म 5 प्रतिशत या कम, पूरे कन्फ़्यूज़न मैट्रिक्स के साथ।")}</li>
            <li>{L("Speed: median time from pasted message to verdict under 10 seconds on real phones and networks in Indore.", "गति: इंदौर के असली फ़ोन और नेटवर्क पर संदेश चिपकाने से वर्डिक्ट तक का औसत समय 10 सेकंड से कम।")}</li>
            <li>{L("Helpline usefulness: at least half of 100 sampled complaint drafts rated usable without rewriting by a 1930 desk operator.", "हेल्पलाइन उपयोगिता: नमूने के 100 शिकायत मसौदों में से कम से कम आधे को 1930 डेस्क ऑपरेटर बिना दोबारा लिखे उपयोगी मानें।")}</li>
            <li>{L("Awareness: Scam-Proof Score improves by at least 15 points between a student's first and third Academy scenario, measured on volunteers who opt in.", "जागरूकता: सहमति देने वाले स्वयंसेवकों में पहले और तीसरे अकादमी परिदृश्य के बीच स्कोर कम से कम 15 अंक बढ़े।")}</li>
            <li>{L("Privacy: zero stored victim identifiers server-side, confirmed in a partner privacy review before any real data is used.", "निजता: सर्वर पर पीड़ित की कोई पहचान सहेजी न जाए, असली डेटा उपयोग से पहले भागीदार की निजता समीक्षा में पुष्टि।")}</li>
          </ul>

          <h3 className="mt-8 text-lg font-extrabold">{L("90-day timeline (proposed)", "90 दिन की समय-रेखा (प्रस्तावित)")}</h3>
          <ol className="relative ml-2 mt-4 space-y-4 border-l-2 border-line pl-5" data-testid="indore-timeline">
            {[
              [L("Days 1 to 30", "दिन 1 से 30"), L("Outreach and agreements. Meet the four partner types, agree what data may be used, run a privacy review, and build a locally labeled test set from fictional and consented samples.", "संपर्क और सहमति। चारों भागीदार प्रकारों से मिलना, तय करना कि कौन सा डेटा उपयोग हो सकता है, निजता समीक्षा, और काल्पनिक व सहमति वाले नमूनों से स्थानीय लेबल वाला टेस्ट सेट बनाना।")],
              [L("Days 31 to 60", "दिन 31 से 60"), L("Closed pilot. Academy sessions at two colleges, screening API in shadow mode with one cooperative bank, Console and complaint-draft review with the cyber cell and the 1930 desk.", "सीमित पायलट। दो कॉलेजों में अकादमी सत्र, एक सहकारी बैंक के साथ स्क्रीनिंग API शैडो मोड में, और साइबर सेल व 1930 डेस्क के साथ कंसोल और शिकायत मसौदे की समीक्षा।")],
              [L("Days 61 to 90", "दिन 61 से 90"), L("Measure and decide. Publish the metrics above, including misses, and decide with partners whether to extend, change or stop.", "मापना और निर्णय। ऊपर के मापदंड, गलतियों समेत, प्रकाशित करना और भागीदारों के साथ तय करना कि आगे बढ़ाना, बदलना या रोकना है।")],
            ].map(([d, t]) => (
              <li key={d as string} className="relative">
                <span className="absolute -left-[1.85rem] top-1 h-3 w-3 rounded-full bg-accent" aria-hidden />
                <p className="num font-extrabold text-accent-text">{d}</p>
                <p className="text-sm text-muted">{t}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="regulation" kicker={L("Regulatory tailwinds", "नियामक अनुकूलता")} title={L("Policy is pushing the same direction", "नीति उसी दिशा में बढ़ रही है")}>
          <div className="grid gap-3 sm:grid-cols-3">
            <article className="card p-5">
              <h3 className="font-extrabold">RBI</h3>
              <p className="mt-2 text-sm text-muted">{L("RBI's public-awareness campaign tells customers never to share OTP, PIN or CVV, and banks carry the reputational and customer-care cost of fraud. A per-check API that stops the call before the transfer fits that mandate.", "RBI का जन-जागरूकता अभियान ग्राहकों को OTP, PIN, CVV कभी साझा न करने को कहता है। ट्रांसफर से पहले कॉल रोकने वाली API इसी दिशा में है।")} <SourceLink k="rbi" /></p>
            </article>
            <article className="card p-5">
              <h3 className="font-extrabold">{L("DPDP Act privacy by design", "DPDP अधिनियम: डिज़ाइन से गोपनीयता")}</h3>
              <p className="mt-2 text-sm text-muted">{L("The DPDP Rules were notified in November 2025 with obligations phasing in over 18 months, including 72-hour breach reporting. Kavach stores nothing server-side: no database, no retained uploads, victim identifiers masked. Less personal data held means a smaller compliance surface for customers.", "DPDP नियम नवंबर 2025 में अधिसूचित हुए, दायित्व 18 महीनों में लागू होंगे, 72 घंटे में उल्लंघन सूचना सहित। कवच सर्वर पर कुछ संग्रहित नहीं करता, पीड़ित की पहचान मास्क होती है।")} <SourceLink k="dpdp" /></p>
            </article>
            <article className="card p-5">
              <h3 className="font-extrabold">I4C and helpline 1930</h3>
              <p className="mt-2 text-sm text-muted">{L("The state already runs the reporting rails: the national portal and helpline 1930. Kavach feeds them better complaints and never files on a user's behalf.", "राज्य के पास रिपोर्टिंग ढाँचा पहले से है: राष्ट्रीय पोर्टल और हेल्पलाइन 1930। कवच बेहतर शिकायतें देता है, उपयोगकर्ता की ओर से दाखिल नहीं करता।")} <SourceLink k="i4c" /> <SourceLink k="ncrp" /></p>
            </article>
          </div>
        </Section>

        <Section id="sources" kicker={L("Sources", "स्रोत")} title={L("Every figure, linked", "हर आँकड़ा, स्रोत सहित")}>
          <ol className="space-y-2 text-sm">
            {Object.values(SOURCES).map((s) => (
              <li key={s.n} id={`src-${s.n}`} className="flex gap-2">
                <span className="num font-extrabold text-accent-text">[{s.n}]</span>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="break-words underline">{s.name}</a>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-muted">
            <Badge kind="verified" /> {L("read from the linked source.", "लिंक किए गए स्रोत से पढ़ा गया।")} <Badge kind="derived" /> {L("arithmetic on verified figures.", "सत्यापित आँकड़ों पर गणना।")} <Badge kind="estimate" /> {L("our assumption, not published data.", "हमारा अनुमान, प्रकाशित डेटा नहीं।")}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/architecture" className="btn btn-ghost">{L("How it is built", "यह कैसे बना है")}</Link>
            <Link href="/eval" className="btn btn-ghost">{L("Measured accuracy", "मापी गई सटीकता")}</Link>
          </div>
        </Section>
      </div>
    </>
  );
}
