# Kavach-1930

An AI shield for Indian families against "digital arrest" and UPI scams. Give it a suspicious call recording, chat, screenshot or SMS: it returns a risk verdict, the exact sentences that give the scam away (verified word for word against the transcript), a Hindi and English explanation, and a complaint draft for helpline 1930 / cybercrime.gov.in. Kavach never files anything on your behalf.

Built for BUILD 2036 (TiE Global Summit 2026). This README is a stub; the full write-up (architecture, eval, impact case) lands in later sprints.

## Run

```bash
npm install
cp .env.example .env.local     # optional: add GEMINI_API_KEY for live mode
npm run dev                     # http://localhost:3000
# or a production build
npm run build && npm start
```

## Modes

- **Live mode**: `GEMINI_API_KEY` set. Every agent step calls Gemini (`@google/genai`) with structured JSON output. Models are tried in order: `GEMINI_MODEL`, `gemini-3.5-flash`, `gemini-3.1-flash-lite`, with one short retry on 429/503. If all fail, built-in samples fall back to cached results; other input gets a clear error.
- **Demo mode**: no key, or `KAVACH_DEMO_MODE=1` (forces demo even when a key exists). The five fictional samples return cached agent outputs, still run through quote verification and the PII guard. Other input shows a friendly error.

## Checks

```bash
npm run test    # quote verification (incl. fabricated quote), PII guard, data files, all 5 samples
npm run smoke   # one live Gemini pipeline run (needs a key in .env.local)
```

## Layout

- `data/playbook.json`, `data/facts.json`: versioned scam playbook and cited fact base
- `data/samples.ts`: fictional samples with cached demo results (demo data only)
- `lib/pipeline.ts`: the six-agent pipeline; `lib/providers/`: demo and Gemini backends
- `app/api/analyze`: streaming (NDJSON) endpoint used by `/analyze`
