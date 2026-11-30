"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEMO_SCRIPT } from "@/data/decoy-demo";
import { BLOCKLISTABLE, extractIdentifiers, mergeIdentifiers, type IdType, type Identifier } from "@/lib/decoy/extract";
import { TACTIC_LABEL, type DecoyTurn, type Tactic } from "@/lib/decoy/types";
import { addSuspects } from "@/lib/suspects-store";
import { useL } from "./useL";

interface ChatItem {
  id: number;
  from: "scammer" | "decoy";
  text: string;
  tactic?: Tactic;
  note?: string;
  source?: "live" | "demo";
}

const TYPE_LABEL: Record<IdType, { en: string; hi: string }> = {
  phone: { en: "Phone number", hi: "फ़ोन नंबर" },
  upi: { en: "UPI ID", hi: "UPI ID" },
  url: { en: "Link", hi: "लिंक" },
  account: { en: "Bank account", hi: "बैंक खाता" },
  ifsc: { en: "IFSC", hi: "IFSC" },
  app: { en: "App", hi: "ऐप" },
  officer_name: { en: "Officer name", hi: "अधिकारी का नाम" },
  officer_id: { en: "Officer ID", hi: "अधिकारी की आईडी" },
  case_ref: { en: "Case reference", hi: "केस संदर्भ" },
};

const idKey = (i: Identifier) => `${i.type}:${i.value.toLowerCase()}`;
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

export function DecoyClient() {
  const L = useL();
  const [mode, setMode] = useState<"live" | "demo" | null>(null);
  const [items, setItems] = useState<ChatItem[]>([]);
  const [apiIds, setApiIds] = useState<Identifier[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [demoRunning, setDemoRunning] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [simMinutes, setSimMinutes] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<Set<string>>(new Set());
  const [drafted, setDrafted] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState("");
  const idRef = useRef(1);
  const cancelDemo = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/decoy").then((r) => r.json()).then((d) => setMode(d.mode)).catch(() => setMode("demo"));
  }, []);
  useEffect(() => {
    if (startedAt === null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [items, busy]);
  useEffect(() => () => void (cancelDemo.current = true), []);

  const scammerTexts = useMemo(() => items.filter((i) => i.from === "scammer").map((i) => i.text), [items]);
  const intel = useMemo(() => mergeIdentifiers(extractIdentifiers(scammerTexts), apiIds), [scammerTexts, apiIds]);
  const wastedSeconds = isDemo ? simMinutes * 60 : startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;

  const push = useCallback((item: Omit<ChatItem, "id">) => setItems((p) => [...p, { ...item, id: idRef.current++ }]), []);

  function reset() {
    cancelDemo.current = true;
    setItems([]);
    setApiIds([]);
    setInput("");
    setError("");
    setBusy(false);
    setDemoRunning(false);
    setIsDemo(false);
    setSimMinutes(0);
    setStartedAt(null);
    setBlocked(new Set());
    setDrafted(new Set());
    setDraft("");
  }

  async function send() {
    const text = input.trim();
    if (!text || busy || demoRunning) return;
    setError("");
    const history = [...items, { from: "scammer" as const, text }].map((m) => ({ from: m.from, text: m.text }));
    push({ from: "scammer", text });
    setInput("");
    setStartedAt((s) => s ?? Date.now());
    setBusy(true);
    try {
      const res = await fetch("/api/decoy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history }) });
      const data = (await res.json()) as DecoyTurn & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setApiIds(data.identifiers_extracted ?? []);
      push({ from: "decoy", text: data.reply_hi_en, tactic: data.stall_tactic, note: data.note, source: data.mode });
    } catch (e) {
      setError(L("Could not get a reply. Please try again.", "जवाब नहीं मिल सका। कृपया दोबारा कोशिश करें.") + ` (${String((e as Error).message).slice(0, 80)})`);
      setItems((p) => p.slice(0, -1));
      setInput(text);
    } finally {
      setBusy(false);
    }
  }

  async function watchDemo() {
    reset();
    await wait(30);
    cancelDemo.current = false;
    setIsDemo(true);
    setDemoRunning(true);
    setStartedAt(Date.now());
    for (const turn of DEMO_SCRIPT) {
      if (cancelDemo.current) return;
      push({ from: "scammer", text: turn.scammer });
      await wait(1500);
      if (cancelDemo.current) return;
      setBusy(true);
      await wait(1600);
      if (cancelDemo.current) return;
      setBusy(false);
      push({ from: "decoy", text: turn.decoy, tactic: turn.tactic, source: "demo" });
      setSimMinutes((m) => m + turn.minutes);
      await wait(900);
    }
    setDemoRunning(false);
  }

  function stopDemo() {
    cancelDemo.current = true;
    setBusy(false);
    setDemoRunning(false);
  }

  async function copy(key: string, text: string) {
    await copyText(text);
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
  }

  const lineFor = (i: Identifier) => `- ${L(TYPE_LABEL[i.type].en, TYPE_LABEL[i.type].hi)}: ${i.value}`;
  function addToDraft(ids: Identifier[]) {
    const fresh = ids.filter((i) => !drafted.has(idKey(i)));
    if (!fresh.length) return;
    setDraft((d) => {
      const head = d || L(
        "Complaint draft (for helpline 1930 / cybercrime.gov.in). I received scam messages on WhatsApp/SMS and kept the scammer talking without sharing any data or money. Identifiers the scammer revealed:",
        "शिकायत का मसौदा (हेल्पलाइन 1930 / cybercrime.gov.in के लिए)। मुझे WhatsApp/SMS पर ठगी के संदेश मिले। मैंने कोई जानकारी या पैसा दिए बिना ठग को बातों में उलझाए रखा। ठग ने ये पहचान-विवरण बताए:",
      );
      return `${head}\n${fresh.map(lineFor).join("\n")}`;
    });
    setDrafted((s) => new Set([...s, ...fresh.map(idKey)]));
  }
  function addToBlocklist(ids: Identifier[]) {
    const ok = ids.filter((i) => BLOCKLISTABLE.includes(i.type));
    if (!ok.length) return;
    addSuspects(ok.map((i) => ({ type: i.type as "phone" | "upi" | "url", value: i.value })));
    setBlocked((s) => new Set([...s, ...ok.map(idKey)]));
  }
  const addAll = () => {
    addToBlocklist(intel);
    addToDraft(intel);
  };

  const btnSm = "inline-flex min-h-9 items-center rounded-full border border-line px-3 text-xs font-bold hover:border-accent disabled:opacity-50";

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">{L("Kavach Decoy", "कवच डिकॉय")}</h1>
        <span className="rounded-full bg-warn-soft px-2.5 py-0.5 text-xs font-bold text-warn">{L("New", "नया")}</span>
        {mode && (
          <span data-testid="decoy-mode" className="rounded-full border border-line px-2.5 py-0.5 text-xs font-bold text-muted">
            {mode === "live" ? L("Live AI", "लाइव AI") : L("Demo mode: scripted stalling lines", "डेमो मोड: पहले से लिखे जवाब")}
          </span>
        )}
      </div>
      <p className="mt-2 max-w-3xl text-muted">
        {L(
          "Got a scam message on WhatsApp or SMS? Paste it here. Kamla Devi ji, a slow, polite, confused 68-year-old from Indore, writes the replies that keep the scammer busy and make them reveal their UPI ID, number and link.",
          "WhatsApp या SMS पर ठगी का संदेश मिला? यहाँ चिपकाएँ। इंदौर की 68 वर्षीय, धीमी, विनम्र और उलझी हुई कमला देवी जी ऐसे जवाब लिखती हैं जो ठग को उलझाए रखते हैं और उससे उसकी UPI ID, नंबर और लिंक उगलवाते हैं।",
        )}
      </p>

      <div data-testid="decoy-ethics" className="mt-4 rounded-2xl border border-line bg-surface-2 p-4 text-sm">
        <p className="font-extrabold">{L("How this stays safe", "यह सुरक्षित कैसे रहता है")}</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted">
          <li>{L("The decoy never sends money, an OTP or any real personal data, and never threatens anyone.", "डिकॉय कभी पैसा, OTP या कोई असली निजी जानकारी नहीं भेजता और किसी को धमकाता नहीं।")}</li>
          <li>{L("You stay in control: Kavach never sends anything. You copy each suggested reply and send it yourself.", "नियंत्रण आपके पास है: कवच कुछ नहीं भेजता। हर सुझाया जवाब आप कॉपी करके खुद भेजते हैं।")}</li>
          <li>
            {L("Lost money, or being pressured right now? Stop chatting and report via 1930 (", "पैसे गँवा दिए, या अभी दबाव में हैं? चैट रोकें और 1930 पर रिपोर्ट करें (")}
            <Link href="/rescue" className="font-bold text-accent-text underline">{L("Rescue steps", "बचाव के कदम")}</Link>).
          </li>
        </ul>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* Chat */}
        <section aria-label={L("Chat with the scammer", "ठग के साथ चैट")} className="overflow-hidden rounded-3xl border border-line bg-[#0b141a] text-[#e9edef] shadow-2xl">
          <div className="flex items-center gap-3 bg-[#202c33] px-4 py-3">
            <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#6a7175] text-lg font-extrabold">क</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold">{L("Kamla Devi ji (decoy)", "कमला देवी जी (डिकॉय)")}</p>
              <p className="truncate text-xs text-[#8696a0]">{busy ? L("typing…", "लिख रही हैं…") : L("Indore, 68, slow typist", "इंदौर, 68 वर्ष, धीरे टाइप करती हैं")}</p>
            </div>
            <div className="text-right" data-testid="wasted-chip">
              <p className="num text-lg font-extrabold leading-none text-[#25d366]" aria-live="off">{mmss(wastedSeconds)}</p>
              <p className="text-[0.65rem] text-[#8696a0]">{L("scammer time wasted", "ठग का बर्बाद समय")}{isDemo ? ` ${L("(simulated)", "(अनुमानित)")}` : ""}</p>
            </div>
          </div>

          <div ref={scrollRef} data-testid="chat-log" className="h-[26rem] space-y-3 overflow-y-auto bg-[radial-gradient(circle_at_20%_10%,#10202a,transparent_60%)] px-3 py-4 sm:px-5">
            {items.length === 0 && (
              <div className="mx-auto mt-10 max-w-sm rounded-2xl bg-[#182229] p-4 text-center text-sm text-[#8696a0]">
                <p className="font-bold text-[#e9edef]">{L("No chat yet", "अभी कोई चैट नहीं")}</p>
                <p className="mt-1">{L("Paste the scammer's message below, or press Watch a demo to see Kamla Devi ji at work. Sample content is fictional.", "ठग का संदेश नीचे चिपकाएँ, या कमला देवी जी को काम करते देखने के लिए 'डेमो देखें' दबाएँ। नमूना सामग्री काल्पनिक है।")}</p>
              </div>
            )}
            {items.map((m) => (
              <div key={m.id} data-testid={m.from === "scammer" ? "msg-scammer" : "msg-decoy"} className={`flex ${m.from === "scammer" ? "justify-start" : "justify-end"}`}>
                <div className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow ${m.from === "scammer" ? "rounded-tl-sm bg-[#202c33]" : "rounded-tr-sm bg-[#005c4b]"}`}>
                  <p className="mb-0.5 text-[0.65rem] font-extrabold uppercase tracking-wide text-[#8696a0]">
                    {m.from === "scammer" ? L("Scammer", "ठग") : L("Suggested reply: you send it", "सुझाया जवाब: आप भेजें")}
                  </p>
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  {m.from === "decoy" && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {m.tactic && <span className="rounded-full bg-black/25 px-2 py-0.5 text-[0.65rem] font-bold">{L(TACTIC_LABEL[m.tactic].en, TACTIC_LABEL[m.tactic].hi)}</span>}
                      <button type="button" onClick={() => copy(`m${m.id}`, m.text)} data-testid="copy-reply" className="inline-flex min-h-9 items-center rounded-full bg-white/10 px-3 text-xs font-bold hover:bg-white/20">
                        {copied === `m${m.id}` ? L("Copied", "कॉपी हो गया") : L("Copy reply", "जवाब कॉपी करें")}
                      </button>
                    </div>
                  )}
                  {m.note && <p className="mt-1.5 text-[0.7rem] text-[#f5c26b]">{m.note}</p>}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-end" data-testid="typing">
                <div className="flex gap-1 rounded-2xl rounded-tr-sm bg-[#005c4b] px-4 py-3" aria-label={L("Kamla Devi ji is typing", "कमला देवी जी लिख रही हैं")}>
                  {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-white/70" style={{ animationDelay: `${i * 150}ms` }} />)}
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#202c33] p-3">
            {error && <p role="alert" className="mb-2 rounded-lg bg-red-950/60 px-3 py-2 text-xs text-red-200">{error}</p>}
            <label htmlFor="scam-input" className="sr-only">{L("Paste the scammer's message", "ठग का संदेश चिपकाएँ")}</label>
            <textarea
              id="scam-input"
              data-testid="scam-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={demoRunning}
              rows={3}
              maxLength={4000}
              placeholder={L("Paste the scammer's latest message here…", "ठग का ताज़ा संदेश यहाँ चिपकाएँ…")}
              className="w-full resize-none rounded-xl border border-transparent bg-[#2a3942] px-3 py-2 text-sm text-[#e9edef] placeholder:text-[#8696a0] focus:border-[#25d366] focus:outline-none disabled:opacity-50"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" data-testid="get-reply" onClick={send} disabled={!input.trim() || busy || demoRunning} className="inline-flex min-h-11 items-center rounded-full bg-[#25d366] px-5 text-sm font-extrabold text-[#0b141a] disabled:opacity-50">
                {busy && !demoRunning ? L("Thinking…", "सोच रही हैं…") : L("Get Kamla ji's reply", "कमला जी का जवाब पाएँ")}
              </button>
              {demoRunning ? (
                <button type="button" onClick={stopDemo} data-testid="stop-demo" className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-4 text-sm font-bold">{L("Stop demo", "डेमो रोकें")}</button>
              ) : (
                <button type="button" onClick={watchDemo} data-testid="watch-demo" className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-4 text-sm font-bold hover:bg-white/10">{L("Watch a demo", "डेमो देखें")}</button>
              )}
              {items.length > 0 && <button type="button" onClick={reset} data-testid="reset-chat" className="inline-flex min-h-11 items-center px-3 text-sm font-bold text-[#8696a0] underline">{L("Start over", "फिर से शुरू करें")}</button>}
            </div>
            {isDemo && <p className="mt-2 text-[0.7rem] text-[#8696a0]">{L("Demo: a fictional scammer bot and the decoy talk automatically. All names, numbers and accounts are made up.", "डेमो: एक काल्पनिक ठग बॉट और डिकॉय अपने आप बात करते हैं। सारे नाम, नंबर और खाते काल्पनिक हैं।")}</p>}
          </div>
        </section>

        {/* Intel */}
        <aside aria-label={L("Intel extracted", "निकाली गई जानकारी")} className="space-y-4">
          <div className="card p-4" data-testid="intel-panel">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">{L("Intel extracted", "निकाली गई जानकारी")}</h2>
              <span data-testid="intel-count" className="num rounded-full bg-accent px-2.5 py-0.5 text-xs font-extrabold text-accent-ink">{intel.length}</span>
            </div>
            {intel.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{L("Nothing yet. Identifiers the scammer reveals (UPI ID, phone, link, account, app, officer name and ID) appear here as they are typed.", "अभी कुछ नहीं। ठग जो पहचान-विवरण बताएगा (UPI ID, फ़ोन, लिंक, खाता, ऐप, अधिकारी का नाम और आईडी) वे यहाँ दिखेंगे।")}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {intel.map((i) => {
                  const k = idKey(i);
                  const canBlock = BLOCKLISTABLE.includes(i.type);
                  return (
                    <li key={k} data-testid="intel-item" className="rounded-xl border border-line p-2.5">
                      <p className="text-[0.7rem] font-extrabold uppercase tracking-wide text-muted">{L(TYPE_LABEL[i.type].en, TYPE_LABEL[i.type].hi)}</p>
                      <p className="break-all text-sm font-bold">{i.value}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {canBlock && (
                          <button type="button" className={btnSm} onClick={() => addToBlocklist([i])} disabled={blocked.has(k)}>
                            {blocked.has(k) ? L("On blocklist", "ब्लॉकलिस्ट में है") : L("Blocklist", "ब्लॉकलिस्ट")}
                          </button>
                        )}
                        <button type="button" className={btnSm} onClick={() => addToDraft([i])} disabled={drafted.has(k)}>
                          {drafted.has(k) ? L("In complaint", "शिकायत में है") : L("Add to complaint", "शिकायत में जोड़ें")}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <button type="button" data-testid="add-all" onClick={addAll} disabled={intel.length === 0} className="btn btn-primary mt-3 w-full disabled:opacity-50">
              {L("Add all to blocklist and complaint", "सब कुछ ब्लॉकलिस्ट और शिकायत में जोड़ें")}
            </button>
            {blocked.size > 0 && (
              <p data-testid="blocklist-note" className="mt-2 text-xs text-muted">
                {L("Saved on this device. ", "इसी डिवाइस पर सहेजा गया। ")}
                <Link href="/lookup" className="font-bold text-accent-text underline">{L("Open Suspect Lookup", "संदिग्ध जाँच खोलें")}</Link>
              </p>
            )}
          </div>

          <div className="card p-4" data-testid="complaint-draft">
            <h2 className="text-lg font-extrabold">{L("Complaint draft", "शिकायत का मसौदा")}</h2>
            <label htmlFor="draft" className="sr-only">{L("Complaint draft text", "शिकायत का मसौदा")}</label>
            <textarea id="draft" value={draft} onChange={(e) => setDraft(e.target.value)} rows={6} placeholder={L("Added identifiers appear here. You can edit the text.", "जोड़ी गई पहचानें यहाँ दिखेंगी। आप इसे बदल सकते हैं।")} className="mt-2 w-full rounded-xl border border-line bg-surface p-2 text-sm" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className={btnSm} disabled={!draft} onClick={() => copy("draft", draft)}>{copied === "draft" ? L("Copied", "कॉपी हो गया") : L("Copy draft", "मसौदा कॉपी करें")}</button>
              <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="tap text-xs font-bold text-accent-text underline">{L("File at cybercrime.gov.in", "cybercrime.gov.in पर दर्ज करें")}</a>
            </div>
            <p className="mt-2 text-xs text-muted">{L("Kavach files nothing for you. Helpline: 1930.", "कवच आपकी ओर से कुछ दर्ज नहीं करता। हेल्पलाइन: 1930।")}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
