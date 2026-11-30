"use client";

import Link from "next/link";
import jsQR from "jsqr";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BlocklistEntry } from "@/data/blocklist";
import { readSuspects, addSuspects } from "@/lib/suspects-store";
import { assessUpi, complaintNote, parseQr, sendExplanation, type QrPayload, type UpiAssessment, type UpiIntent } from "@/lib/upi";
import { useLang } from "@/lib/i18n";
import { useL } from "./useL";

const STYLE = {
  high: { badge: "bg-scam-soft text-scam", border: "border-scam" },
  medium: { badge: "bg-warn-soft text-warn", border: "border-warn" },
  low: { badge: "bg-safe-soft text-safe", border: "border-safe" },
} as const;

const SAMPLES = [
  { id: "scam-refund", en: "Refund QR with a prefilled amount", hi: "पहले से भरी रकम वाला रिफ़ंड QR" },
  { id: "shop-chai", en: "Ordinary shop QR", hi: "सामान्य दुकान का QR" },
  { id: "link-kyc", en: "QR that hides a web link", hi: "वेब लिंक छिपाने वाला QR" },
];

/** Runs jsQR on an image, trying the full size first and a smaller copy as a second attempt. */
function decodeImage(img: HTMLImageElement | ImageBitmap): string | null {
  const w = "naturalWidth" in img ? img.naturalWidth : img.width;
  const h = "naturalHeight" in img ? img.naturalHeight : img.height;
  for (const maxSide of [1600, 700]) {
    const k = Math.min(1, maxSide / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * k));
    const ch = Math.max(1, Math.round(h * k));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, cw, ch);
    const data = ctx.getImageData(0, 0, cw, ch);
    const code = jsQR(data.data, cw, ch, { inversionAttempts: "attemptBoth" });
    if (code?.data) return code.data;
  }
  return null;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("image"));
    img.src = src;
  });

export function QrClient({ blocklist }: { blocklist: BlocklistEntry[] }) {
  const L = useL();
  const { lang } = useLang();
  const [text, setText] = useState<string | null>(null);
  const [via, setVia] = useState("");
  const [msg, setMsg] = useState("");
  const [camOn, setCamOn] = useState(false);
  const [paste, setPaste] = useState("");
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamOn(false);
  }, []);
  useEffect(() => stopCamera, [stopCamera]);

  const show = (value: string, source: string) => {
    setText(value);
    setVia(source);
    setMsg("");
    setSaved(false);
    setDraft(null);
    setCopied(false);
  };

  async function startCamera() {
    setMsg("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setMsg(L("This browser cannot open the camera here (it needs https). Use Upload a photo instead.", "यह ब्राउज़र यहाँ कैमरा नहीं खोल सकता (https चाहिए)। इसके बजाय फ़ोटो अपलोड करें।"));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      streamRef.current = stream;
      setCamOn(true);
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      const canvas = document.createElement("canvas");
      let last = 0;
      const tick = (now: number) => {
        if (!streamRef.current) return;
        if (now - last > 120 && v.videoWidth > 0) {
          last = now;
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
          ctx.drawImage(v, 0, 0);
          const d = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(d.data, d.width, d.height, { inversionAttempts: "dontInvert" });
          if (code?.data) {
            stopCamera();
            show(code.data, L("camera", "कैमरा"));
            return;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (e) {
      stopCamera();
      const name = (e as DOMException).name;
      setMsg(name === "NotAllowedError" ? L("Camera permission was denied. Allow it in the browser, or use Upload a photo.", "कैमरे की अनुमति नहीं मिली। ब्राउज़र में अनुमति दें, या फ़ोटो अपलोड करें।") : L("No camera could be opened. Use Upload a photo instead.", "कोई कैमरा नहीं खुल सका। इसके बजाय फ़ोटो अपलोड करें।"));
    }
  }

  async function fromSrc(src: string, source: string) {
    try {
      const code = decodeImage(await loadImage(src));
      if (code) show(code, source);
      else {
        setText(null);
        setMsg(L("No QR code was found in that image. Try a sharper, straight-on photo with the whole code in view.", "उस छवि में QR कोड नहीं मिला। पूरे कोड वाली, सीधी और साफ़ फ़ोटो आज़माएँ।"));
      }
    } catch {
      setMsg(L("That file could not be read as an image.", "उस फ़ाइल को छवि की तरह नहीं पढ़ा जा सका।"));
    }
  }

  function onFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMsg(L("Please choose an image file (photo or screenshot).", "कृपया छवि फ़ाइल (फ़ोटो या स्क्रीनशॉट) चुनें।"));
      return;
    }
    const url = URL.createObjectURL(file);
    void fromSrc(url, L("uploaded image", "अपलोड की गई छवि")).finally(() => URL.revokeObjectURL(url));
  }

  const payload: QrPayload | null = text ? parseQr(text) : null;
  const assessment: UpiAssessment | null = payload?.kind === "upi" ? assessUpi(payload, blocklist, readSuspects().map((s) => ({ value: s.value, type: s.type, verdict: s.verdict }))) : null;
  const upi = payload?.kind === "upi" ? (payload as UpiIntent) : null;
  const note = upi && assessment ? complaintNote(upi, assessment) : null;
  const levelLabel = { high: L("High risk: do not pay", "ज़्यादा जोखिम: भुगतान न करें"), medium: L("Be careful", "सावधान रहें"), low: L("No red flags found", "कोई लाल झंडा नहीं मिला") };
  const tx = (b: { en: string; hi: string }) => (lang === "hi" ? b.hi : b.en);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{L("QR / UPI Scanner", "QR / UPI स्कैनर")}</h1>
      <p className="mt-2 text-muted">{L("Scan a QR code BEFORE you pay. Kavach reads it here in your browser (the image never leaves your phone) and tells you what it would really do.", "भुगतान से पहले QR कोड स्कैन करें। कवच उसे यहीं आपके ब्राउज़र में पढ़ता है (छवि आपके फ़ोन से बाहर नहीं जाती) और बताता है कि वह असल में क्या करेगा।")}</p>

      <section className="mt-5 card p-4" aria-label={L("Scan input", "स्कैन इनपुट")}>
        <div className="flex flex-wrap gap-2">
          {camOn ? (
            <button type="button" data-testid="qr-stop" className="btn btn-danger" onClick={stopCamera}>{L("Stop camera", "कैमरा बंद करें")}</button>
          ) : (
            <button type="button" data-testid="qr-camera" className="btn btn-primary" onClick={() => void startCamera()}>{L("Scan with camera", "कैमरे से स्कैन करें")}</button>
          )}
          <label className="btn btn-ghost cursor-pointer">
            {L("Upload a photo", "फ़ोटो अपलोड करें")}
            <input type="file" accept="image/*" data-testid="qr-file" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        <div className={camOn ? "mt-3" : "hidden"}>
          <video ref={videoRef} muted playsInline className="aspect-square w-full max-w-sm rounded-xl bg-black object-cover" aria-label={L("Camera preview", "कैमरा पूर्वावलोकन")} />
          <p className="mt-2 text-sm text-muted" role="status">{L("Point the camera at the QR code. It scans by itself.", "कैमरा QR कोड की ओर रखें। यह अपने-आप स्कैन होगा।")}</p>
        </div>
        {msg && <p role="alert" data-testid="qr-msg" className="mt-3 text-sm font-bold text-scam">{msg}</p>}

        <div className="mt-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{L("No camera? Try a sample QR (fictional)", "कैमरा नहीं है? नमूना QR आज़माएँ (काल्पनिक)")}</p>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {SAMPLES.map((s) => (
              <li key={s.id}>
                <button type="button" data-testid={`qr-sample-${s.id}`} onClick={() => void fromSrc(`/qr-samples/${s.id}.png`, L("sample image", "नमूना छवि"))} className="card flex h-full w-full flex-col items-center gap-1 p-2 text-center text-xs font-bold hover:border-accent">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/qr-samples/${s.id}.png`} alt="" width={96} height={96} className="h-20 w-20 rounded bg-white sm:h-24 sm:w-24" />
                  {tx(s)}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); if (paste.trim()) show(paste.trim(), L("pasted text", "चिपकाया गया पाठ")); }}>
          <label htmlFor="qr-paste" className="text-sm font-extrabold">{L("Or paste what the QR contains", "या QR में जो लिखा है वह चिपकाएँ")}</label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input id="qr-paste" data-testid="qr-paste" value={paste} onChange={(e) => setPaste(e.target.value)} autoComplete="off" spellCheck={false} placeholder="upi://pay?pa=scam@fakebank&pn=Prize%20Desk&am=2500" className="min-h-12 w-full rounded-xl border border-line bg-bg px-3 text-base" />
            <button type="submit" className="btn btn-ghost shrink-0">{L("Explain", "समझाएँ")}</button>
          </div>
        </form>
      </section>

      {payload && (
        <section aria-live="polite" data-testid="qr-result" data-kind={payload.kind} data-risk={assessment?.level ?? ""} className={`mt-5 card border-2 p-4 sm:p-5 ${assessment ? STYLE[assessment.level].border : "border-line"}`}>
          <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{L("Read from", "स्रोत")}: {via}</p>

          {upi && assessment && (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${STYLE[assessment.level].badge}`} data-testid="qr-verdict">{levelLabel[assessment.level]}</span>
                <span className="num text-sm font-bold text-muted">{L("Risk score", "जोखिम स्कोर")} {assessment.score}/100</span>
              </div>
              <div className="mt-3 rounded-2xl bg-scam-soft p-4" data-testid="qr-explain">
                <p lang="en" className="text-xl font-extrabold leading-snug text-ink sm:text-2xl">{sendExplanation(upi, assessment.amount).en}</p>
                <p lang="hi" className="mt-3 text-xl font-extrabold leading-snug text-ink sm:text-2xl">{sendExplanation(upi, assessment.amount).hi}</p>
              </div>

              {assessment.flags.length > 0 ? (
                <>
                  <h2 className="mt-5 text-lg font-extrabold">{L("Warning signs", "चेतावनी के संकेत")}</h2>
                  <ul className="mt-2 space-y-2" data-testid="qr-flags">
                    {assessment.flags.map((f, i) => (
                      <li key={i} data-flag={f.id} className="rounded-xl bg-surface-2 p-3" lang={lang}>{tx(f)}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mt-4 text-sm text-muted">{L("No warning signs in the code itself. Always check that the name shown by your UPI app is the person or shop you mean to pay.", "कोड में कोई चेतावनी संकेत नहीं। हमेशा देखें कि आपके UPI ऐप में दिखा नाम वही व्यक्ति या दुकान है जिसे आप भुगतान करना चाहते हैं।")}</p>
              )}

              <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2" data-testid="qr-fields">
                {([
                  [L("Payee ID (pa)", "पाने वाले की ID (pa)"), upi.pa],
                  [L("Payee name (pn)", "नाम (pn)"), upi.pn],
                  [L("Amount (am)", "रकम (am)"), upi.am ? `₹${upi.am}` : ""],
                  [L("Currency (cu)", "मुद्रा (cu)"), upi.cu],
                  [L("Note (tn)", "नोट (tn)"), upi.tn],
                  [L("Mode", "मोड"), upi.mode],
                  [L("Type", "प्रकार"), upi.intent],
                ] as [string, string][]).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-surface-2 p-3">
                    <dt className="text-xs font-extrabold uppercase tracking-wider text-muted">{k}</dt>
                    <dd className="mt-0.5 break-all font-mono">{v || <span className="text-muted">-</span>}</dd>
                  </div>
                ))}
              </dl>

              {assessment.level !== "low" && upi.pa && (
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" data-testid="qr-blocklist" disabled={saved} className="btn btn-primary" onClick={() => { addSuspects([{ type: "upi", value: upi.pa }]); setSaved(true); }}>
                    {saved ? L("Added to your blocklist", "आपकी ब्लॉकलिस्ट में जुड़ गया") : L("Add to my blocklist", "मेरी ब्लॉकलिस्ट में जोड़ें")}
                  </button>
                  <button type="button" data-testid="qr-complaint" className="btn btn-ghost" onClick={() => setDraft(note ? `${note.en}\n\n${note.hi}` : "")}>{L("Add to complaint", "शिकायत में जोड़ें")}</button>
                  <Link href={`/lookup?q=${encodeURIComponent(upi.pa)}`} className="btn btn-ghost">{L("Open in Suspect Lookup", "संदिग्ध जाँच में खोलें")}</Link>
                </div>
              )}
              {draft !== null && (
                <div className="mt-4" data-testid="qr-draft">
                  <label htmlFor="qr-draft-text" className="text-sm font-extrabold">{L("Complaint note (edit, copy, then paste on cybercrime.gov.in)", "शिकायत नोट (बदलें, कॉपी करें, फिर cybercrime.gov.in पर चिपकाएँ)")}</label>
                  <textarea id="qr-draft-text" value={draft} onChange={(e) => setDraft(e.target.value)} rows={7} className="mt-2 w-full rounded-xl border border-line bg-bg p-3 text-sm" />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-primary" onClick={() => { void navigator.clipboard?.writeText(draft).then(() => setCopied(true)); }}>{copied ? L("Copied", "कॉपी हो गया") : L("Copy", "कॉपी करें")}</button>
                    <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">{L("Open cybercrime.gov.in", "cybercrime.gov.in खोलें")}</a>
                  </div>
                </div>
              )}
            </>
          )}

          {payload.kind === "url" && (
            <>
              <h2 className="mt-2 text-xl font-extrabold">{L("This QR contains a web link, not a payment", "इस QR में वेब लिंक है, भुगतान नहीं")}</h2>
              <p className="mt-2 break-all rounded-xl bg-surface-2 p-3 font-mono text-sm" data-testid="qr-url">{payload.url}</p>
              <p className="mt-2 text-muted">{L("QR codes on posters, parcels and messages are a common way to send you to a fake site. Do not open it directly. Let Link X-ray open it safely on our server first.", "पोस्टर, पार्सल और संदेशों पर लगे QR अक्सर नक़ली साइट पर भेजने का तरीका होते हैं। इसे सीधे न खोलें। पहले लिंक एक्स-रे को हमारे सर्वर पर इसे सुरक्षित खोलने दें।")}</p>
              <Link href={`/xray?u=${encodeURIComponent(payload.url)}`} data-testid="qr-xray" className="btn btn-primary mt-3">{L("Check it with Link X-ray", "लिंक एक्स-रे से जाँचें")}</Link>
            </>
          )}

          {payload.kind === "other" && (
            <>
              <h2 className="mt-2 text-xl font-extrabold">{L("This QR is not a payment or a web link", "यह QR न भुगतान है, न वेब लिंक")}</h2>
              <p className="mt-2 break-all rounded-xl bg-surface-2 p-3 font-mono text-sm">{payload.text}</p>
              <p className="mt-2 text-sm text-muted">{L("Kavach shows the text only. Do not follow instructions inside it from a stranger.", "कवच सिर्फ़ लिखा हुआ दिखाता है। किसी अजनबी के निर्देश न मानें।")}</p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
