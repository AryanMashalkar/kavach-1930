# Hack2skill form: copy-paste

## Challenges
Digital Infrastructure

## Prototype Brief
Kavach-1930 is an AI shield for Indian families against "digital arrest" and UPI scams. Give it a call recording, a live call on speaker, a WhatsApp chat, a screenshot, a link or a QR code. In seconds it returns a SCAM / SUSPICIOUS / SAFE verdict with a 0-100 risk score, the exact sentences that give the scam away (verified word-for-word, so there is no hallucinated evidence), a Hindi/English explanation, and an auto-drafted complaint for 1930 / cybercrime.gov.in. Live Call Guard flashes a full-screen "HANG UP NOW / यह फ्रॉड है" alarm mid-call. Kavach Decoy keeps scammers talking while extracting their UPI IDs, numbers and links. The QR scanner shows when a code will SEND money, and Link X-ray checks redirects and domain age. Golden-Hour Rescue guides victims who already paid. For banks there is a public API and a fraud-team console with a fraud-ring graph and STIX 2.1 export. Live Gemini eval: 56/56 scored cases correct, 0 false alarms.

## What is the tech stack being used in your solution?
Next.js (App Router) + React + TypeScript + Tailwind CSS, installable PWA with service worker and Android share target. AI: Google Gemini via @google/genai (gemini-3.1-flash-lite primary) with structured JSON output and a hedged multi-model race with timeouts; Web Speech API for Hindi read-aloud. Trust and security layer: verbatim quote verifier, PII masking, prompt-injection detector with zero-width/homoglyph normalisation, SSRF-safe URL fetcher with DNS pinning, RDAP domain-age lookup, TLS inspection, rate limiting. Interop: REST API (/api/v1/analyze), STIX 2.1 and CSV export, jsQR, PDF complaint export. Quality: 150+ automated checks, Playwright browser tests, and a live eval harness of 68 advisory-modelled cases including adversarial attacks. Deployed on Vercel serverless; no database, nothing stored.

## GitHub Public Repository Link
https://github.com/<your-username>/kavach-1930

## Demo Video Link
https://youtu.be/<your-video-id>

## Deployed Link
https://<your-app>.vercel.app

---

# YouTube

## Title (≤100 chars)
₹7 Crore Lost to a Fake "Supreme Court" Call: Kavach-1930, AI That Stops Digital Arrest Scams

## Description
In August 2024, fraudsters posing as CBI officers staged a fake "Supreme Court" hearing over Skype and took ₹7 crore from an Indian industrialist. In 2024, Indians lost over ₹1,900 crore to "digital arrest" scams.

Kavach-1930 is an AI shield that would have said one thing: HANG UP. यह फ्रॉड है।

What it does:
• Live Call Guard: risk meter + full-screen HANG UP alarm during a scam call
• Kavach Decoy: keeps scammers talking while extracting their details
• QR / UPI Scanner: shows when a QR will SEND money from you
• Link X-ray: redirects, domain age, look-alike bank sites
• Golden-Hour Rescue + auto-drafted 1930 complaint
• For banks: API, fraud-ring graph, STIX 2.1 export

Built for BUILD 2036, the official hackathon of the 11th TiE Global Summit 2026 (Frontier 03: Digital Infrastructure).

Live demo: https://<your-app>.vercel.app
Code: https://github.com/<your-username>/kavach-1930

Case sources: Reuters, PTI (via ThePrint, Scroll), The Tribune, Business Standard (Sep–Oct 2024). National figure: MHA reply in Rajya Sabha, via Inc42.
Scam happening to you? Call 1930 or report at cybercrime.gov.in.

#BUILD2036 #TiEGlobalSummit2026 #DigitalArrest #CyberSecurity #AI #Hack2skill

## Tags
digital arrest, cyber fraud India, UPI scam, AI scam detector, 1930 helpline, BUILD 2036, TiE Global Summit, Hack2skill, cybersecurity, Gemini AI
