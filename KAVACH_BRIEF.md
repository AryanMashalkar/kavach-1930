# Kavach-1930: product brief

**Hackathon:** BUILD 2036 (TiE Global Summit 2026), Frontier 03: Digital Infrastructure (trust layers, AI-resilient cybersecurity).
**Deadline:** prototype submission by Mon 30 Nov 2026, 23:59 IST. A solo builder has about 24 hours. Every sprint must leave a deployable app. Sprint order = priority order, so if time runs out the earlier sprints still make a winning submission.
**Submission needs:** a public GitHub repo, a working live demo link, an architecture write-up and an impact case.

## One-liner
An AI shield for Indian families against "digital arrest" and UPI scams. You give it a suspicious call recording, WhatsApp chat, screenshot or SMS. In under 20 seconds it returns a risk verdict, shows the exact sentences that give the scam away, explains it in Hindi or English, and drafts a ready-to-file complaint for helpline 1930 / cybercrime.gov.in.

## Users
1. A worried citizen, or their child checking for elderly parents. Mobile-first, Hindi-first.
2. B2B: banks, UPI apps and telcos call `/api/v1/analyze` to screen flagged transactions and calls. This is the business model for the pitch.

## Stack (fixed)
- Next.js (App Router) + TypeScript + Tailwind, one repo, deployed on **Vercel**.
- AI: **Google Gemini** through the `@google/genai` SDK, called only from server route handlers. The key lives in env `GEMINI_API_KEY`. The model comes from env `GEMINI_MODEL`, defaulting to the newest available Flash model. Gemini handles audio transcription, image reading and reasoning.
- Use structured JSON output (response schema) for every agent step.
- No database. Nothing the user uploads is stored (a privacy promise shown in the UI).

## Core pipeline (a visible multi-agent trace; the UI streams each step live)
1. **Intake agent** normalises the input: audio (upload, plus in-browser mic recording via MediaRecorder; mp3/m4a/wav/ogg/webm, ≤15 MB), image (screenshot), or pasted text. Audio becomes a timestamped transcript with speakers. Images become extracted text. Languages: Hindi, English and Hinglish.
2. **Pattern agent** matches the transcript against a curated, versioned **scam playbook** (`data/playbook.json`) covering at least: digital arrest (fake CBI/ED/police/customs on video call), courier/FedEx parcel with drugs, TRAI/DoT SIM disconnection, KYC/PAN update links, electricity bill disconnection, fake customer care, stock/IPO WhatsApp investment groups, part-time "task" jobs, loan-app harassment, sextortion, UPI collect request / "scan QR to receive money", lottery/customs gift. Each pattern has id, name_en, name_hi, typical script markers, the ask (money, OTP, app install, screen share) and severity.
3. **Claim-verifier agent** checks every authority claim against a fact base (`data/facts.json`), for example: "No Indian law has 'digital arrest'", "Police/CBI never ask you to transfer money to a 'safe/RBI account'", "Banks never ask for OTP/PIN", "You never need to enter a UPI PIN to receive money", "TRAI does not disconnect numbers by phone call". Each fact has a source citation (official government or RBI advisory URL).
4. **Risk scorer** returns a 0–100 score and a verdict (SCAM / SUSPICIOUS / LIKELY SAFE) with confidence, the matched pattern(s), and **evidence quotes**. The server must verify that every quote is a verbatim substring of the transcript and drop any that are not, so the result has no hallucinated evidence. The UI highlights the quotes inside the transcript.
5. **Action agent** writes an urgency-ordered "do this now" list (hang up, don't transfer, call 1930 within the golden hour, block card/UPI, save evidence). It also writes an **auto-drafted complaint** (English + Hindi) in cybercrime.gov.in field order: incident date/time, mode, suspect numbers/UPI IDs/URLs extracted from the input, amount lost if any, and a narrative. The complaint can be copied, downloaded as PDF or printed. The agent never submits anything itself.
6. **PII guard** masks the victim's Aadhaar/PAN/card/account numbers in all output but keeps the suspect's identifiers.

## Must-have UX
- Landing page: punchy hero, India cyber-fraud impact stats (cited), how it works in 3 steps, big "Check a call / message" CTA, B2B API section.
- Analyze page: drag-and-drop plus mic record plus paste, a live agent-trace stepper, verdict card (colour-coded), highlighted transcript, red flags explained, actions and complaint.
- "Explain to my parents": a Hindi read-aloud of the verdict via browser speechSynthesis (hi-IN).
- A language toggle (हिंदी / English) for the whole UI.
- **Demo samples**: one-click synthetic cases. At least: digital-arrest call transcript, courier-drugs call, UPI "receive money" QR chat, a stock-tip WhatsApp chat, and **one genuine benign bank call** that must come out LIKELY SAFE (to show low false positives). All sample content is clearly fictional (no real names/numbers; use 98XXXXXX00-style placeholders).
- **Demo mode fallback**: if the key is missing or Gemini errors or times out, sample cases still return cached results so the live demo never breaks. Any other input then gets a clear error.
- Mobile-first, accessible (WCAG AA contrast), fast.

## Trust and proof (judges love this)
- `/eval` page plus `npm run eval`: a labeled test set of ≥20 synthetic transcripts (scam types plus benign) and a report of accuracy, precision, recall and false-positive rate, with a committed results JSON.
- `/architecture` page: a diagram of the agent pipeline and data flow, and privacy notes.
- `/api/v1/analyze` JSON API, documented on the page with a curl example.

## GOD-TIER ADDITIONS (judges are TiE investors: show a venture-scale company, not a hackathon toy)

These are the "whoa" features. Build them to the same no-stub standard. Anything simulated must be clearly labeled "demo data" in the UI, because honesty is part of the trust story.

1. **Live Call Guard (the hero demo).** The user puts a suspicious call on speaker and taps "Guard this call". The mic streams in ~8 s chunks and the rolling transcript is analysed continuously. A live **risk meter** climbs in real time as red flags appear, each flag popping in with its quote. At or above the SCAM threshold the screen goes full-screen red with "HANG UP NOW — यह फ्रॉड है", vibrates (navigator.vibrate) and plays an alert tone. For the stage, a "Simulate live scam call" button plays a scripted fictional scam (browser TTS or pre-chunked transcript) through the same live pipeline, so it works in demo mode without a key or mic.
2. **Family Shield.** After a SCAM or SUSPICIOUS verdict there is a one-tap "Alert my family" button. It opens a wa.me / SMS share link with a pre-filled bilingual warning and the verdict summary. A trusted contact can be saved in localStorage.
3. **Golden-Hour Rescue mode.** If the user says money was already sent, a live countdown shows time since the transfer against the 1930 golden hour. It gives step-by-step freeze actions (call 1930, bank fraud line, block UPI via app), a filled complaint, and an evidence checklist. This is the most emotional moment of the demo.
4. **Suspect Lookup / Threat Intel.** Paste any phone number, UPI ID or URL. It checks a community blocklist (seeded demo data plus items extracted from the user's analyses this session, kept in localStorage) and runs heuristics: lookalike-domain detection (e.g. sbi-kyc-update[.]in vs sbi.co.in, punycode, new-TLD risk), suspicious UPI handle patterns, and number-series heuristics. It returns a risk explanation.
5. **Scam Simulator (Kavach Academy).** Gamified training for elders and employees: 6+ interactive simulated scam scenarios (chat-style, Hindi/English). The user picks responses and gets instant coaching, then a final "Scam-Proof Score" with a shareable certificate card. It doubles as a B2B product for banks and corporates (awareness training).
6. **Threat dashboard (/pulse).** A national scam-pulse view: trending scam types, a heat map of India by state, and the newest playbook patterns. All of it is seeded demo data, clearly labeled. It shows the network-effect data moat investors look for.
7. **/business page (the investor pitch inside the product).** Problem size with cited figures (India cyber-fraud losses, NCRP/I4C complaint volumes), TAM/SAM/SOM, three revenue lines (B2B API per-check pricing for banks/UPI apps/telcos, enterprise awareness training, B2G with I4C/state cyber cells), unit economics (Gemini cost per check vs price), go-to-market, competitive landscape (Truecaller etc. and why Kavach differs: explains *why*, verifies claims, drafts the complaint), roadmap to 2036, and a regulatory tailwind section (RBI, DPDP Act compliance by design).
8. **Fraud-team console (/console).** A B2B demo: a bank analyst view with a batch queue of flagged calls/messages (seeded demo cases), each auto-triaged by the pipeline with verdict, score and evidence, plus an approve/escalate workflow. A sample API key is shown with a curl example against `/api/v1/analyze`.
9. **Multilingual output.** Analysis output in English, Hindi, Marathi, Tamil, Telugu, Bengali (Gemini writes it; demo-mode samples ship at least EN and HI). The UI chrome toggles EN/HI.
10. **PWA.** Installable, with an app icon and offline shell. An Android **share target**, so a user can share a screenshot or text straight from WhatsApp into Kavach.
11. **Impact counter.** On the landing page: checks run and estimated ₹ protected, computed from this browser's analyses and labeled as such.

Design bar: a premium, trustworthy product feel (think a fintech security brand: deep navy and saffron accents, crisp typography, motion on the risk meter, dark mode). Not a template look. It must be flawless on a phone screen, because judges will open the link on phones.

## Out of scope
User accounts, a database, real 1930 filing or integration, native mobile apps.

## Deliverables beyond code
README with problem, demo link, screenshots, architecture, eval results, how to run, and the impact case. An `.env.example`. A `vercel.json` if needed.
