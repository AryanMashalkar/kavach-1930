"use client";

import { useEffect, useState } from "react";
import { SANDBOX_API_KEY } from "@/lib/api-keys";
import { useL } from "./useL";

const SAMPLE_TEXT = "This is Inspector Rao from the CBI cyber cell. You are under digital arrest. Do not tell anyone. Transfer your savings to the RBI safe account for verification now.";

export function ApiSandbox() {
  const L = useL();
  const [origin, setOrigin] = useState("https://YOUR-KAVACH-HOST");
  const [text, setText] = useState(SAMPLE_TEXT);
  const [out, setOut] = useState<{ status: number; body: string; remaining: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<"key" | "curl" | null>(null);
  useEffect(() => setOrigin(window.location.origin), []);

  const curl = `curl -X POST ${origin}/api/v1/analyze \\
  -H "x-kavach-key: ${SANDBOX_API_KEY}" \\
  -H "Content-Type: application/json" \\
  -d '{"text": "${text.replace(/\s+/g, " ").replace(/'/g, "").replace(/"/g, '\\"').slice(0, 160)}", "lang": "en"}'`;

  const copy = async (what: "key" | "curl", v: string) => {
    try { await navigator.clipboard.writeText(v); setCopied(what); setTimeout(() => setCopied(null), 1500); } catch {}
  };

  const tryIt = async () => {
    setBusy(true);
    setOut(null);
    try {
      const res = await fetch("/api/v1/analyze", { method: "POST", headers: { "Content-Type": "application/json", "x-kavach-key": SANDBOX_API_KEY }, body: JSON.stringify({ text }) });
      const j = await res.json().catch(() => ({ error: { code: "bad_response", message: "Response was not JSON" } }));
      setOut({ status: res.status, body: JSON.stringify(j, null, 2), remaining: res.headers.get("x-ratelimit-remaining") });
    } catch {
      setOut({ status: 0, body: "Network error", remaining: null });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card p-4 sm:p-5" data-testid="api-sandbox">
      <h3 className="text-lg font-extrabold">{L("Sandbox API key", "सैंडबॉक्स API कुंजी")}</h3>
      <p className="mt-1 text-sm text-muted">{L("A public demo key for testing only. It reaches the rate-limited demo API (10 requests per minute) and is never billed.", "केवल परीक्षण के लिए सार्वजनिक डेमो कुंजी। यह दर-सीमित डेमो API तक पहुँचती है (प्रति मिनट 10 अनुरोध) और कभी बिल नहीं होती।")}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <code data-testid="api-key" className="min-w-0 flex-1 break-all rounded-xl bg-bg px-3 py-3 font-mono text-sm font-bold">{SANDBOX_API_KEY}</code>
        <button type="button" className="btn btn-ghost" onClick={() => copy("key", SANDBOX_API_KEY)}>{copied === "key" ? L("Copied", "कॉपी हुआ") : L("Copy key", "कुंजी कॉपी करें")}</button>
      </div>

      <h3 className="mt-5 text-lg font-extrabold">{L("Try it", "आज़माएँ")}</h3>
      <label htmlFor="api-text" className="mt-1 block text-sm font-bold text-muted">{L("Message or call transcript to screen", "जाँचने के लिए संदेश या कॉल ट्रांसक्रिप्ट")}</label>
      <textarea id="api-text" data-testid="api-text" value={text} onChange={(e) => setText(e.target.value)} rows={4} className="mt-1 w-full rounded-xl border border-line bg-bg p-3 text-sm" />
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <button type="button" data-testid="api-try" disabled={busy || text.trim().length < 10} className="btn btn-primary" onClick={tryIt}>{busy ? L("Calling…", "कॉल हो रही है…") : L("Send request", "अनुरोध भेजें")}</button>
        <button type="button" className="btn btn-ghost" onClick={() => copy("curl", curl)}>{copied === "curl" ? L("Copied", "कॉपी हुआ") : L("Copy curl", "curl कॉपी करें")}</button>
      </div>
      <pre className="mt-3 overflow-x-auto rounded-xl bg-bg p-3 text-xs leading-relaxed" data-testid="api-curl"><code>{curl}</code></pre>
      {out && (
        <div className="mt-3" data-testid="api-response">
          <p className="text-sm font-bold">HTTP <span data-testid="api-status" className={out.status === 200 ? "text-safe" : "text-scam"}>{out.status}</span>{out.remaining !== null && <span className="ml-3 text-muted">X-RateLimit-Remaining: {out.remaining}</span>}</p>
          <pre className="mt-1 max-h-80 overflow-auto rounded-xl bg-bg p-3 text-xs leading-relaxed"><code>{out.body}</code></pre>
        </div>
      )}
    </div>
  );
}
