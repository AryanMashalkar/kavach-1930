/**
 * Investor-page data. Every "verified" figure was read from the linked source on 2026-11-30.
 * Anything marked kind "estimate" is our own assumption and is labelled as such on the page.
 */
export const SOURCES = {
  scroll: { n: 1, name: "Scroll.in, Lok Sabha written reply, 22 Jul 2025", url: "https://scroll.in/latest/1084796/indians-lost-rs-22845-crore-to-cyber-fraud-in-2024-a-206-rise-from-previous-year-centre" },
  week: { n: 2, name: "The Week (PTI), Lok Sabha written reply, 22 Jul 2025", url: "https://www.theweek.in/wire-updates/business/2025/07/22/del23-lsq-cyber-fraud.html" },
  inc42: { n: 3, name: "Inc42, Rajya Sabha written reply (MoS Home Affairs), Mar 2025", url: "https://inc42.com/buzz/indians-lost-inr-1935-cr-to-digital-arrest-scams-in-2024-govt" },
  gemini: { n: 4, name: "Google AI Studio, Gemini API pricing (standard paid tier)", url: "https://aistudio.google.com/docs/pricing" },
  tcChecker: { n: 5, name: "TechCrunch, Truecaller Scam Checker, 27 Sep 2026", url: "https://techcrunch.com/2026/09/27/truecaller-takes-its-scam-intelligence-to-the-open-web-as-it-looks-beyond-caller-id/" },
  tcFamily: { n: 6, name: "TechCrunch, Truecaller Family Protection, 9 Dec 2025", url: "https://www.techcrunch.com/2025/12/09/truecaller-now-lets-users-protect-households-from-scam-calls/" },
  dpdp: { n: 7, name: "Bar & Bench, DPDP Rules 2025 notified (phasing, 72-hour breach reporting)", url: "https://www.barandbench.com/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025" },
  rbi: { n: 8, name: "RBI Kehta Hai, RBI public-awareness site (never share OTP, PIN, CVV)", url: "https://rbikehtahai.rbi.org.in/" },
  i4c: { n: 9, name: "I4C (MHA), Indian Cyber Crime Coordination Centre", url: "https://i4c.mha.gov.in/" },
  ncrp: { n: 10, name: "National Cyber Crime Reporting Portal, helpline 1930", url: "https://cybercrime.gov.in/" },
  sanchar: { n: 11, name: "Sanchar Saathi (DoT): report suspected fraud communication", url: "https://sancharsaathi.gov.in/" },
} as const;

export type SourceKey = keyof typeof SOURCES;

/** Verified headline figures (rupees in crore, counts as published). */
export const FIGURES = {
  loss2024Cr: 22845.73,
  loss2023Cr: 7465.18,
  incidents2024: 3637288,
  incidents2023: 2442978,
  da2022Cr: 91.14,
  da2023Cr: 339,
  da2024Cr: 1935.51,
};

/** Market sizing. Method is shown on the page; every ratio below is an assumption. */
export const MARKET = {
  capturePct: 2, // share of fraud losses that fraud-prevention spend plausibly captures
  addressablePct: 40, // share of loss that arrives through channels an API/B2G integration can screen
  obtainablePct: 5, // share of SAM reachable by year 3 with two to three anchor customers
};

/** Unit economics. Token counts are our estimates (not measured billing data); prices are from the Gemini pricing page. */
export const UNIT = {
  model: "Gemini 3.1 Flash-Lite",
  inputUsdPerM: 0.25,
  outputUsdPerM: 1.5,
  inputTokens: 5000, // playbook + fact base + transcript
  outputTokens: 1800, // one structured JSON answer incl. bilingual complaint
  inrPerUsd: 88, // assumed FX
  priceInrPerCheck: 2.0, // assumed blended B2B price
};

export function marketSizes() {
  const lossPool = FIGURES.loss2024Cr;
  const tam = (lossPool * MARKET.capturePct) / 100;
  const sam = (tam * MARKET.addressablePct) / 100;
  const som = (sam * MARKET.obtainablePct) / 100;
  return { lossPool, tam, sam, som };
}

export function unitEconomics() {
  const usd = (UNIT.inputTokens * UNIT.inputUsdPerM + UNIT.outputTokens * UNIT.outputUsdPerM) / 1e6;
  const inr = usd * UNIT.inrPerUsd;
  const margin = 1 - inr / UNIT.priceInrPerCheck;
  return { usd, inr, margin, checksPerRupeeOfCost: UNIT.priceInrPerCheck / inr };
}
