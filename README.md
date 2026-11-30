# Kavach-1930

**An AI shield for Indian families against "digital arrest" and UPI scams: paste or upload a suspicious call, chat or screenshot and get a verdict, the exact sentences that give the scam away, a Hindi and English explanation, and a complaint draft for helpline 1930.**

Live demo: https://kavach-1930.vercel.app

## The problem

Indians lost Rs 22,845 crore to cyber fraud in 2024, up about 206% on 2023, across 36.37 lakh reported financial-fraud incidents (Ministry of Home Affairs replies in Parliament, as reported by [Scroll](https://scroll.in/latest/1084796/indians-lost-rs-22845-crore-to-cyber-fraud-in-2024-a-206-rise-from-previous-year-centre) and [The Week](https://www.theweek.in/wire-updates/business/2025/07/22/del23-lsq-cyber-fraud.html)). "Digital arrest" scams alone went from Rs 91 crore in 2022 to Rs 1,935 crore in 2024 ([Inc42](https://inc42.com/buzz/indians-lost-inr-1935-cr-to-digital-arrest-scams-in-2024-govt)). Victims are told to stay on a video call, tell no one, and move money to a "safe account". Existing tools flag a phone number; they do not explain the manipulation, check the caller's claims, or help the victim report.

## Screenshots

| Check result | Landing | Investor page |
|---|---|---|
| ![Analyze result](docs/screenshots/analyze-result-mobile.png) | ![Home](docs/screenshots/home-mobile.png) | ![Business](docs/screenshots/business-mobile.png) |

| Suspect Lookup | Kavach Academy | Fraud-team Console |
|---|---|---|
| ![Lookup](docs/screenshots/lookup-desktop.png) | ![Academy](docs/screenshots/academy-desktop.png) | ![Console](docs/screenshots/console-desktop.png) |

| Scam Pulse | Developers (API docs) |
|---|---|
| ![Pulse](docs/screenshots/pulse-desktop.png) | ![Developers](docs/screenshots/developers-desktop.png) |

More in [docs/screenshots](docs/screenshots): Live Guard, Rescue, Architecture, Eval (mobile and desktop).

## Features

- **Check a call or message** (`/analyze`): upload audio or a screenshot, record, or paste. A risk score and verdict, matched scam patterns, authority claims checked against a cited fact base, and ordered next steps. Every evidence quote is verified word for word against the transcript; fabricated quotes are dropped.
- **Complaint draft**: editable, bilingual, printable or PDF, ready for 1930 / cybercrime.gov.in. Kavach never files anything on your behalf.
- **Live Call Guard** (`/guard`): listens in short chunks during a call and sounds an alarm as risk rises.
- **Golden-hour Rescue** (`/rescue`): if money was already sent, a time-boxed checklist for the first hour.
- **Family Shield and read-aloud**: share a warning with relatives; explanations can be read out for non-readers.
- **Kavach Decoy** (`/decoy`): an AI scam-baiting agent for WhatsApp/SMS scams. Paste the scammer's messages; "Kamla Devi ji", a polite, slow, confused 68-year-old from Indore, writes Hinglish replies that stall the scammer and make them reveal their UPI ID, number, link, app and officer ID. An "Intel extracted" panel collects these live, with a scammer-time-wasted counter and one-click add to the Lookup blocklist and a complaint draft. It never shares data, OTPs or money, and you copy and send each reply yourself. "Watch a demo" plays a scripted fictional scammer with no key.
- **Suspect Lookup** (`/lookup`): paste a phone number, UPI ID or link and get a heuristic risk read with bilingual reasons, plus a match against a clearly labelled demo community blocklist and your own past analyses.
- **Kavach Academy** (`/academy`): a safe scam simulator with six branching scenarios, coaching on every choice, a Scam-Proof Score, badges and a shareable certificate (unlocked after the first finished scenario). Progress stays on your device.
- **Link X-ray** (`/xray`, also reachable from `/lookup` and the QR scanner): the server opens a suspicious link safely (http/https only, public addresses only on every redirect hop, 5 redirects, 5 s, 1 MB, no cookies, no scripts) and shows the redirect chain, domain age from RDAP, TLS issuer and age, page title and text, look-alike signals, and a Gemini brand-impersonation judgement (offline rules when there is no key). Three cached fictional demo reports are labelled demo.
- **QR / UPI Scanner** (`/qr`): camera (jsQR) or image upload, decodes `upi://pay` intents and says in big English and Hindi that scanning will SEND money FROM your account; flags prefilled amounts, name/handle mismatch, blocklisted handles and bait words in the note; one-click blocklist and complaint note; web-link QR codes hand off to Link X-ray. Three sample QR images work without a camera.
- **Security** (`/security`): threat model, OWASP Top 10 for LLM Applications mapping with file references, SSRF protections, privacy by design, rate limiting, decoy safety filter, disclosure placeholder. Prompt-injection pre-scan and normaliser in `lib/injection.ts`; eight adversarial cases are a separate group on `/eval`.
- **Fraud-ring graph and exports** (`/console`): cases that share a UPI ID, phone, domain or app name are clustered into campaigns, shown as an interactive network graph and campaign cards, and exported as a STIX 2.1 bundle or CSV (demo data).
- **Fraud-team Console** (`/console`): a triage view for bank and cyber-cell analysts over seeded fictional cases, with verdicts and verbatim evidence.
- **Scam Pulse** (`/pulse`): a state-by-state tile map and trend view of scam types (illustrative demo data).
- **Public API** (`POST /api/v1/analyze`, docs at `/developers`): send the key in the `x-kavach-key` header. The public sandbox key `demo_kavach_sandbox_2036` reaches a rate-limited demo API.
- **PWA with share target**: installable, works offline for the shell, and on Android you can share text from WhatsApp or SMS straight into the Paste tab.
- **Six output languages** for verdict explanations, with Hindi and English for the full interface; light and dark themes; mobile-first.
- **Investor brief** (`/business`), **architecture** (`/architecture`) and **evaluation** (`/eval`) pages.

## Architecture

Intake, then one structured Gemini call (with a model fallback chain), then a quote verifier, then a PII guard, then the verdict. Live Guard has its own chunk loop, and demo mode serves cached agent outputs through the same verifier and guard. Nothing is stored server-side. Full diagram and privacy notes: run the app and open [`/architecture`](http://localhost:3000/architecture).

## Evaluation

`npm run eval` scores 60 labeled, fictional transcripts (40 scams across all 12 playbook types, 20 benign including hard negatives such as a genuine bank fraud-alert call, a delivery OTP, a police callback and family urgency) and writes `data/eval-results.json`, rendered at `/eval` with a confusion matrix, filters and a per-case table. Each case carries a `basis`: the public advisory type and URL it is modelled on (I4C/MHA via PIB, RBI consumer awareness, DoT/TRAI, CERT-In guidance, police advisories), plus whether the page was fetched or only confirmed through a search excerpt. The transcripts are original scripts, not copies of advisory text.

Earlier live run on the first 24 cases (mode: **live**, model `gemini-3.1-flash-lite`): 23 were scored, all 23 correct, 1 timed out. The committed results file may predate the 60-case set; `/eval` lists newer cases as "not yet run" until `npm run eval -- --live` is re-run with a key. Treat all of this as early validation on a small, synthetic set, not a claim of real-world accuracy.

The offline baseline (`npm run eval` without `--live`) is a deterministic keyword-rules classifier written by the same author as the first 24 cases. On the 60-case set it scores 83.3% accuracy (recall 75.0%, no false positives; 10 of 40 scams missed), which is a useful reminder that keyword rules do not generalize; run it to reproduce. Both modes overwrite the results file (set `EVAL_OUT` to write elsewhere).

## Business model

Free for families (the distribution channel). Revenue from a per-check API for banks, UPI apps and telcos (assumed Rs 2 per check against roughly Rs 0.35 of estimated Gemini cost, about 83% gross margin before hosting), enterprise awareness training, and B2G with I4C and state cyber cells. Market sizing, every cited figure and every labeled estimate are on [`/business`](http://localhost:3000/business).

## How to run

```bash
npm install
cp .env.example .env.local     # optional
npm run dev                    # http://localhost:3000
```

With no key the app runs in demo mode and works out of the box on the built-in fictional samples.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Enables live mode (server-side only). |
| `GEMINI_MODEL` | Preferred model; `gemini-3.1-flash-lite` is recommended. Fallbacks: `gemini-3.5-flash`, `gemini-3.1-flash-lite`. |
| `KAVACH_DEMO_MODE` | `1` forces demo mode even when a key is present. |

```bash
npm run build && npm start     # production
npm run test                   # quote verification, PII guard, fact base and samples through the pipeline, lookup heuristics, console triage, Academy scoring, Pulse data (3 scripts)
npm run eval                   # offline eval; add -- --live for Gemini
npm run smoke                  # one live Gemini pipeline run (needs a key)
npm run smoke:timing           # 3 live checks with median and max latency
npm run smoke:decoy            # live decoy turns (needs a key)
```

Deploy: import the repo into Vercel, set `GEMINI_API_KEY` and `GEMINI_MODEL`, deploy.

## Privacy

No database. Uploads are validated in memory and never written to disk or logged. History and settings stay in your browser. Victim Aadhaar, PAN, card and account numbers are masked on the server; suspect numbers, UPI IDs and links are kept because they are evidence. In live mode your input is sent to Google's Gemini API for processing; in demo mode nothing leaves the server. The API key is never sent to the browser.

## BUILD 2036, Frontier 03

Built solo for BUILD 2036 (TiE Global Summit 2026), Frontier 03. All sample calls, numbers and accounts are fictional; helpline 1930 is real. Kavach is a prototype and not a substitute for reporting to the police or your bank.
