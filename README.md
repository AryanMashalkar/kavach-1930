# Kavach-1930

**An AI shield for Indian families against "digital arrest" and UPI scams: paste or upload a suspicious call, chat or screenshot and get a verdict, the exact sentences that give the scam away, a Hindi and English explanation, and a complaint draft for helpline 1930.**

Live demo: <add Vercel URL>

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
- **Suspect Lookup** (`/lookup`): paste a phone number, UPI ID or link and get a heuristic risk read with bilingual reasons, plus a match against a clearly labelled demo community blocklist and your own past analyses.
- **Kavach Academy** (`/academy`): a safe scam simulator with six branching scenarios, coaching on every choice, a Scam-Proof Score, badges and a shareable certificate (unlocked after the first finished scenario). Progress stays on your device.
- **Fraud-team Console** (`/console`): a triage view for bank and cyber-cell analysts over seeded fictional cases, with verdicts and verbatim evidence.
- **Scam Pulse** (`/pulse`): a state-by-state tile map and trend view of scam types (illustrative demo data).
- **Public API** (`POST /api/v1/analyze`, docs at `/developers`): send the key in the `x-kavach-key` header. The public sandbox key `demo_kavach_sandbox_2036` reaches a rate-limited demo API.
- **PWA with share target**: installable, works offline for the shell, and on Android you can share text from WhatsApp or SMS straight into the Paste tab.
- **Six output languages** for verdict explanations, with Hindi and English for the full interface; light and dark themes; mobile-first.
- **Investor brief** (`/business`), **architecture** (`/architecture`) and **evaluation** (`/eval`) pages.

## Architecture

Intake, then one structured Gemini call (with a model fallback chain), then a quote verifier, then a PII guard, then the verdict. Live Guard has its own chunk loop, and demo mode serves cached agent outputs through the same verifier and guard. Nothing is stored server-side. Full diagram and privacy notes: run the app and open [`/architecture`](http://localhost:3000/architecture).

## Evaluation

`npm run eval` scores 24 labeled, fictional transcripts (17 scams across 12 scam types, 7 benign bank, delivery, family, clinic and utility messages) and writes `data/eval-results.json`, rendered at `/eval` with a confusion matrix and a per-case table.

Live run (mode: **live**, model `gemini-3.1-flash-lite`): 23 of the 24 cases were scored, and all 23 were classified correctly; 1 case timed out and is not counted. Treat this as early validation on a small, synthetic, in-distribution set of fictional cases, not a claim of real-world accuracy. Results are in `data/eval-results.json` and rendered at `/eval`.

The offline baseline (`npm run eval` without `--live`) is a deterministic keyword-rules classifier whose rules and cases were written by the same author, so its perfect score only sanity-checks the harness. Run `npm run eval -- --live` with a key to reproduce the live run; it overwrites the results file. A larger held-out set is the next step.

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
```

Deploy: import the repo into Vercel, set `GEMINI_API_KEY` and `GEMINI_MODEL`, deploy.

## Privacy

No database. Uploads are validated in memory and never written to disk or logged. History and settings stay in your browser. Victim Aadhaar, PAN, card and account numbers are masked on the server; suspect numbers, UPI IDs and links are kept because they are evidence. In live mode your input is sent to Google's Gemini API for processing; in demo mode nothing leaves the server. The API key is never sent to the browser.

## BUILD 2036, Frontier 03

Built solo for BUILD 2036 (TiE Global Summit 2026), Frontier 03. All sample calls, numbers and accounts are fictional; helpline 1930 is real. Kavach is a prototype and not a substitute for reporting to the police or your bank.
