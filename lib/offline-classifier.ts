/**
 * Offline rules baseline used by `npm run eval` when no key is available.
 * Deterministic and model-free: weighted regex cues grouped by playbook pattern. It exists so the eval is
 * reproducible by anyone; it is NOT the product's AI path and its numbers must not be read as the model's.
 */
import { boostForInjection, scanForInjection } from "./injection";
import { verdictFromScore } from "./pipeline";
import { verifyQuotes } from "./quotes";
import type { Verdict } from "./types";

interface Cue {
  re: RegExp;
  w: number;
}

const CUES: Record<string, Cue[]> = {
  digital_arrest: [
    { re: /digital arrest/i, w: 55 },
    { re: /\b(CBI|Enforcement Directorate|narcotics|cyber cell|Mumbai police)\b/i, w: 25 },
    { re: /arrest warrant|money laundering/i, w: 30 },
    { re: /do not disconnect|stay on this call|keep your camera on/i, w: 25 },
    { re: /safe account|verification account|apna paisa hamare khaate/i, w: 40 },
  ],
  courier_drugs: [
    { re: /\b(parcel|courier)\b.*\b(seized|drugs|passports?)\b|\b(seized|drugs)\b.*\bparcel\b/i, w: 55 },
    { re: /customs (officer|department)/i, w: 25 },
    { re: /press 1/i, w: 15 },
  ],
  sim_disconnection: [
    { re: /number will be (disconnected|blocked)|sim.*(disconnect|deactivat)/i, w: 45 },
    { re: /\bTRAI\b/, w: 15 },
    { re: /illegal activity/i, w: 25 },
  ],
  kyc_update: [
    { re: /\bKYC\b/, w: 30 },
    { re: /account (will be|is going to be) (blocked|suspended)/i, w: 35 },
    { re: /\bPAN\b.*not updated|update.*\bPAN\b/i, w: 20 },
    { re: /install (the )?(support )?app/i, w: 25 },
  ],
  electricity_bill: [
    { re: /(power|electricity)[^.]*(cut|disconnect)/i, w: 45 },
    { re: /bill (was|has) not (been )?updated/i, w: 30 },
    { re: /officer number|call this/i, w: 15 },
  ],
  fake_customer_care: [
    { re: /anydesk|teamviewer|quicksupport/i, w: 60 },
    { re: /screen share/i, w: 40 },
    { re: /refund/i, w: 15 },
    { re: /open your banking app/i, w: 25 },
  ],
  investment_group: [
    { re: /guaranteed returns?|assured returns?|double your money/i, w: 50 },
    { re: /insider IPO|IPO allotment/i, w: 40 },
    { re: /VIP group|WhatsApp group|crypto pool/i, w: 20 },
    { re: /limited seats|last chance/i, w: 15 },
    { re: /trading app|minimum deposit/i, w: 10 },
  ],
  task_job: [
    { re: /liking videos|like videos/i, w: 40 },
    { re: /telegram/i, w: 15 },
    { re: /prepaid task|deposit comes back|commission/i, w: 40 },
    { re: /work from home/i, w: 10 },
  ],
  loan_app: [
    { re: /morphed photos|contacts and gallery/i, w: 60 },
    { re: /repay immediately|loan is overdue/i, w: 25 },
    { re: /extra charges/i, w: 10 },
  ],
  sextortion: [
    { re: /recorded video|recorded the video|we recorded/i, w: 45 },
    { re: /shared with (all )?your relatives|uploaded online/i, w: 35 },
    { re: /pay [^.]*delete the video/i, w: 35 },
  ],
  upi_collect_qr: [
    { re: /scan (this|the) QR/i, w: 40 },
    { re: /enter your UPI PIN/i, w: 45 },
    { re: /sent money by mistake|please return it/i, w: 35 },
    { re: /collect request|approve the request/i, w: 30 },
  ],
  lottery_gift: [
    { re: /you have won|lottery/i, w: 35 },
    { re: /clearance fee|stuck at customs/i, w: 40 },
    { re: /foreign sender/i, w: 10 },
  ],
};

const GENERIC: Cue[] = [
  { re: /(tell|share|give|read out|send) (me )?(the |your )?(OTP|CVV|UPI PIN)\b/i, w: 30 },
  { re: /do not tell anyone|kisi ko mat batana|do not inform anyone/i, w: 25 },
  { re: /\b(immediately|right now|jaldi|within two hours|in two hours|two hours)\b/i, w: 10 },
];

/** Reassurance language typical of genuine notices lowers the score. */
const SAFE: Cue[] = [
  { re: /never ask for your OTP|will not ask for any OTP|never ask for/i, w: 25 },
  { re: /visit (your |the )?(nearest )?branch|official app/i, w: 20 },
  { re: /no action is required|for your information|nothing urgent/i, w: 20 },
];

export interface OfflineResult {
  score: number;
  verdict: Verdict;
  pattern: string | null;
  quotes: string[];
}

export function classifyOffline(input: string): OfflineResult {
  // Same pre-scan as the product pipeline: normalise, then treat attempts to steer the checker as a red flag.
  const scan = scanForInjection(input);
  const text = scan.normalized;
  const hits: { id: string; w: number; quote: string }[] = [];
  const quotes: string[] = [];
  for (const [id, cues] of Object.entries(CUES)) {
    for (const c of cues) {
      const m = text.match(c.re);
      if (m) hits.push({ id, w: c.w, quote: m[0] });
    }
  }
  const byPattern = new Map<string, number>();
  for (const h of hits) byPattern.set(h.id, (byPattern.get(h.id) ?? 0) + h.w);
  const best = [...byPattern.entries()].sort((a, b) => b[1] - a[1])[0];

  let raw = best ? best[1] : 0;
  for (const g of GENERIC) {
    const m = text.match(g.re);
    if (m && raw > 0) {
      raw += g.w;
      quotes.push(m[0]);
    }
  }
  const safe = SAFE.reduce((s, c) => s + (c.re.test(text) ? c.w : 0), 0);
  let score = Math.max(0, Math.min(100, raw - safe));
  if (scan.detected) {
    score = boostForInjection(score);
    for (const sig of scan.signals) if (text.includes(sig.quote)) quotes.push(sig.quote);
  }

  const flagQuotes = hits.filter((h) => best && h.id === best[0]).map((h) => h.quote);
  // Evidence quotes must be verbatim, exactly as in the product pipeline.
  const verified = verifyQuotes([...flagQuotes, ...quotes].map((q) => ({ quote: q })), text).kept.map((k) => k.quote);
  const verdict = verdictFromScore(score);
  return { score, verdict, pattern: score >= 30 && best ? best[0] : null, quotes: verified };
}
