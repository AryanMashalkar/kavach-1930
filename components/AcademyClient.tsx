"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { POINTS, SCENARIOS, levelFor, maxPoints, type Choice, type Scenario } from "@/data/academy";
import { scoreFromProgress, type Progress } from "@/lib/academy-score";
import { useLang } from "@/lib/i18n";
import { Certificate } from "./Certificate";
import { useL } from "./useL";

const KEY = "kavach-academy";
const QUALITY_STYLE = {
  best: "border-safe bg-safe-soft text-safe",
  risky: "border-warn bg-warn-soft text-warn",
  bad: "border-scam bg-scam-soft text-scam",
} as const;

interface Saved { progress: Progress; name: string }

export function AcademyClient() {
  const L = useL();
  const { lang } = useLang();
  const [saved, setSaved] = useState<Saved>({ progress: {}, name: "" });
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState<Scenario | null>(null);
  const [certHint, setCertHint] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Saved> | null;
      if (v && typeof v === "object") setSaved({ progress: v.progress && typeof v.progress === "object" ? v.progress : {}, name: typeof v.name === "string" ? v.name : "" });
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
  }, [saved, ready]);

  const overall = useMemo(() => scoreFromProgress(saved.progress), [saved.progress]);
  const level = levelFor(overall.score);

  const finish = (s: Scenario, pts: number) =>
    setSaved((cur) => ({ ...cur, progress: { ...cur.progress, [s.id]: Math.max(pts, cur.progress[s.id] ?? 0) } }));

  if (active) return <Play scenario={active} onFinish={(pts) => finish(active, pts)} onExit={() => setActive(null)} />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{L("Kavach Academy", "कवच अकादमी")}</h1>
      <p className="mt-2 max-w-2xl text-muted">{L("A safe scam simulator. Play six realistic conversations, pick your replies, and get coached on every choice. Nobody can lose money here.", "ठगी का सुरक्षित सिमुलेटर। छह असली जैसी बातचीत खेलें, अपने जवाब चुनें और हर चुनाव पर सीख पाएँ। यहाँ कोई पैसे नहीं खो सकता।")}</p>

      <section aria-label={L("Your score", "आपका स्कोर")} className="mt-5 card flex flex-wrap items-center gap-4 p-4 sm:p-5">
        <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-accent">
          <span data-testid="academy-score" className="num text-3xl font-extrabold">{overall.completed ? overall.score : "–"}</span>
          <span className="text-[0.65rem] font-bold uppercase text-muted">/ 100</span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold">{L("Scam-Proof Score", "स्कैम-प्रूफ़ स्कोर")}</h2>
          <p className="text-muted">{overall.completed ? <>{L("Badge", "बैज")}: <b data-testid="academy-level" className="text-ink">{level.name[lang]}</b> · {L(`${overall.completed} of ${overall.total} scenarios played`, `${overall.total} में से ${overall.completed} परिदृश्य खेले`)}</> : L("Play a scenario to earn your first score. Your progress is saved on this device.", "पहला स्कोर पाने के लिए कोई परिदृश्य खेलें। आपकी प्रगति इसी डिवाइस पर सहेजी जाती है।")}</p>
        </div>
        <div className="flex flex-col items-start gap-1">
          {overall.completed ? (
            <a href="#certificate" className="btn btn-primary">{L("Get my certificate", "मेरा प्रमाणपत्र पाएँ")}</a>
          ) : (
            <>
              <button type="button" className="btn btn-ghost" data-testid="cert-locked" onClick={() => { setCertHint(true); document.getElementById("certificate")?.scrollIntoView({ behavior: "smooth" }); }}>{L("Get my certificate", "मेरा प्रमाणपत्र पाएँ")}</button>
              {certHint && <p role="status" className="text-sm font-bold text-warn">{L("Finish a scenario first", "पहले एक परिदृश्य पूरा करें")}</p>}
            </>
          )}
        </div>
      </section>

      <section aria-label={L("Scenarios", "परिदृश्य")} className="mt-6 grid gap-3 sm:grid-cols-2">
        {SCENARIOS.map((s) => {
          const pts = saved.progress[s.id];
          const done = typeof pts === "number";
          return (
            <article key={s.id} data-testid="scenario-card" className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-extrabold">{s.title[lang]}</h3>
                {done && <span className="num shrink-0 rounded-full bg-safe-soft px-2.5 py-1 text-xs font-extrabold text-safe">{Math.round((pts / maxPoints(s)) * 100)}%</span>}
              </div>
              <p className="mt-1 flex-1 text-sm text-muted">{s.blurb[lang]}</p>
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-muted">{s.channel} · {L(`${s.steps.length} steps`, `${s.steps.length} चरण`)}</p>
              <button type="button" data-testid="start-scenario" data-scenario={s.id} className="btn btn-primary mt-3" onClick={() => setActive(s)}>
                {done ? L("Play again", "फिर खेलें") : L("Start", "शुरू करें")}
              </button>
            </article>
          );
        })}
      </section>

      <section id="certificate" aria-labelledby="cert-h" className="mt-10 scroll-mt-20">
        <h2 id="cert-h" className="text-2xl font-extrabold">{L("Your certificate", "आपका प्रमाणपत्र")}</h2>
        {overall.completed === 0 ? (
          <p className="mt-2 text-muted">{L("Finish at least one scenario to unlock your shareable certificate.", "शेयर करने लायक प्रमाणपत्र पाने के लिए कम से कम एक परिदृश्य पूरा करें।")}</p>
        ) : (
          <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_20rem]">
            <Certificate name={saved.name} score={overall.score} completed={overall.completed} />
            <div className="card h-fit p-4">
              <label htmlFor="cert-name" className="text-sm font-extrabold">{L("Name on the certificate", "प्रमाणपत्र पर नाम")}</label>
              <input id="cert-name" data-testid="cert-name" value={saved.name} maxLength={40} onChange={(e) => setSaved((c) => ({ ...c, name: e.target.value }))} placeholder={L("Type your name", "अपना नाम लिखें")} className="mt-2 min-h-12 w-full rounded-xl border border-line bg-bg px-3 text-base" />
              <p className="mt-3 text-sm text-muted">{L("The score is the average across scenarios you have played, keeping your best attempt each. Play all six for the full badge.", "स्कोर आपके खेले हुए परिदृश्यों का औसत है, हर एक में आपकी सबसे अच्छी कोशिश गिनी जाती है। पूरा बैज पाने के लिए सभी छह खेलें।")}</p>
            </div>
          </div>
        )}
      </section>

      <section className="mt-10 card p-4 sm:p-5">
        <h2 className="text-lg font-extrabold">{L("For banks, employers and schools", "बैंकों, नियोक्ताओं और स्कूलों के लिए")}</h2>
        <p className="mt-1 text-muted">{L("Academy runs as a white-label awareness-training module: your branding, your scenarios, completion reports per employee or customer, delivered in Hindi and English today and other Indian languages next. This page is the working demo.", "अकादमी व्हाइट-लेबल जागरूकता प्रशिक्षण मॉड्यूल की तरह चलती है: आपकी ब्रांडिंग, आपके परिदृश्य, हर कर्मचारी या ग्राहक की पूर्णता रिपोर्ट, आज हिंदी और अंग्रेज़ी में और आगे अन्य भारतीय भाषाओं में। यह पेज काम करने वाला डेमो है।")}</p>
      </section>
    </div>
  );
}

function Play({ scenario, onFinish, onExit }: { scenario: Scenario; onFinish: (pts: number) => void; onExit: () => void }) {
  const L = useL();
  const { lang } = useLang();
  const [stepIdx, setStepIdx] = useState(0);
  const [picks, setPicks] = useState<Choice[]>([]);
  const [finished, setFinished] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const step = scenario.steps[stepIdx];
  const picked = picks[stepIdx] ?? null;
  const points = picks.reduce((sum, c) => sum + POINTS[c.quality], 0);
  // The chat is derived from the picks so a language switch or replay can never duplicate messages.
  const log: { who: "them" | "me"; text: string }[] = [];
  for (let i = 0; i <= stepIdx; i++) {
    for (const m of scenario.steps[i].says) log.push({ who: "them", text: m[lang] });
    if (picks[i]) log.push({ who: "me", text: picks[i].text[lang] });
  }
  const total = maxPoints(scenario);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "end" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, picks.length, finished]);

  const choose = (c: Choice) => {
    if (picked) return;
    setPicks((cur) => [...cur, c]);
  };
  const next = () => {
    if (stepIdx + 1 < scenario.steps.length) {
      setStepIdx(stepIdx + 1);
    } else {
      setFinished(true);
      onFinish(points);
    }
  };

  const pct = Math.round((points / total) * 100);
  const q = { best: L("Safe reply", "सुरक्षित जवाब"), risky: L("Risky reply", "जोखिम भरा जवाब"), bad: L("Unsafe reply", "असुरक्षित जवाब") };

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 sm:py-8">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn btn-ghost" onClick={onExit}>{L("Back", "वापस")}</button>
        <p className="num text-sm font-bold text-muted" data-testid="step-counter">{finished ? L("Done", "पूरा") : L(`Step ${stepIdx + 1} of ${scenario.steps.length}`, `चरण ${stepIdx + 1} / ${scenario.steps.length}`)}</p>
      </div>
      <h1 className="mt-3 text-2xl font-extrabold">{scenario.title[lang]}</h1>
      <p className="text-sm text-muted">{L("Simulation. You are chatting with", "सिमुलेशन। आप बात कर रहे हैं")} <b className="text-ink">{scenario.who[lang]}</b></p>

      <div className="mt-4 space-y-2 rounded-2xl border border-line bg-surface-2 p-3 sm:p-4" aria-live="polite" data-testid="chat-log">
        {log.map((m, i) => (
          <div key={i} className={`flex ${m.who === "me" ? "justify-end" : "justify-start"}`}>
            <p className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[0.95rem] leading-snug ${m.who === "me" ? "bg-accent text-accent-ink" : "bg-surface"}`} lang={lang}>{m.text}</p>
          </div>
        ))}
        {picked && (
          <div data-testid="coach" data-quality={picked.quality} className={`rounded-2xl border-2 p-3 text-sm ${QUALITY_STYLE[picked.quality]}`}>
            <p className="font-extrabold">{q[picked.quality]} · {POINTS[picked.quality]}/{POINTS.best}</p>
            <p className="mt-1 text-ink" lang={lang}>{picked.coach[lang]}</p>
            <p className="mt-2 text-ink"><b>{L("Red flag to spot: ", "पहचानने लायक लाल झंडा: ")}</b>{step.flag[lang]}</p>
          </div>
        )}
        {finished && (
          <div data-testid="scenario-result" className="rounded-2xl border-2 border-accent bg-surface p-4 text-center">
            <p className="text-sm font-bold text-muted">{L("Scenario score", "परिदृश्य स्कोर")}</p>
            <p className="num text-4xl font-extrabold" data-testid="scenario-score">{pct}%</p>
            <p className="mt-1 text-muted">{pct >= 90 ? L("Excellent. You would not have been fooled.", "बहुत बढ़िया। आप धोखा नहीं खाते।") : pct >= 60 ? L("Good, with a few risky moments. Replay to perfect it.", "अच्छा, कुछ जोखिम भरे पल रहे। सुधारने के लिए फिर खेलें।") : L("This one caught you out, which is why we practise. Replay and watch the red flags.", "इसने आपको चकमा दिया, इसीलिए हम अभ्यास करते हैं। फिर खेलें और लाल झंडों पर ध्यान दें।")}</p>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {!picked && !finished && (
        <div className="mt-4 space-y-2" role="group" aria-label={L("Choose your reply", "अपना जवाब चुनें")}>
          {step.choices.map((c, i) => (
            <button key={i} type="button" data-testid="choice" onClick={() => choose(c)} className="w-full rounded-2xl border border-line bg-surface p-3.5 text-left font-bold hover:border-accent" lang={lang}>{c.text[lang]}</button>
          ))}
        </div>
      )}
      {picked && !finished && (
        <button type="button" data-testid="next-step" onClick={next} className="btn btn-primary mt-4 w-full">{stepIdx + 1 < scenario.steps.length ? L("Next message", "अगला संदेश") : L("See my result", "मेरा नतीजा देखें")}</button>
      )}
      {finished && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="button" className="btn btn-primary" onClick={onExit} data-testid="back-to-academy">{L("Back to Academy and certificate", "अकादमी और प्रमाणपत्र पर वापस")}</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setStepIdx(0); setPicks([]); setFinished(false); }}>{L("Replay", "फिर खेलें")}</button>
        </div>
      )}
    </div>
  );
}
