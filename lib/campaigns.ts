/**
 * Fraud-ring clustering for the Console: cases that share an identifier (UPI ID, phone, domain, app name) belong to one campaign.
 * Union-find over shared indicators, then a deterministic force layout for the network graph.
 */
import { hostOf } from "./lookup";
import { extractSuspects } from "./pii";

export type IndicatorType = "upi" | "phone" | "domain" | "app";

export interface CampaignCaseInput {
  id: string;
  channel: string;
  received: string;
  title: string;
  text: string;
  verdict: string;
  patternName?: string | null;
}

export interface CaseIndicators {
  upi: string[];
  phone: string[];
  domain: string[];
  /** Full URLs, kept for STIX url indicators. */
  url: string[];
  app: string[];
}

export interface Indicator {
  key: string;
  type: IndicatorType;
  value: string;
  caseIds: string[];
}

export interface Campaign {
  id: string;
  name: string;
  caseIds: string[];
  indicators: Indicator[];
  urls: string[];
  amountInr: number;
  firstSeen: string;
  lastSeen: string;
}

const APP_RE = /\b(AnyDesk|TeamViewer|QuickSupport|AirDroid|RustDesk|[A-Za-z0-9_-]{3,}\.apk)\b/gi;
const AMOUNT_RE = /(?:Rs\.?|₹|INR)\s?([\d,]+(?:\.\d+)?)/gi;

const natPhone = (raw: string) => {
  const d = raw.replace(/\D/g, "");
  return d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
};

export function indicatorsOf(text: string): CaseIndicators {
  const s = extractSuspects(text);
  const domains = s.urls.map((u) => hostOf(u)).filter(Boolean);
  const apps = [...new Set((text.match(APP_RE) ?? []).map((a) => a.replace(/^anydesk$/i, "AnyDesk").replace(/^teamviewer$/i, "TeamViewer").replace(/^quicksupport$/i, "QuickSupport")))];
  return {
    upi: [...new Set(s.upi_ids.map((u) => u.toLowerCase()))],
    phone: [...new Set(s.phones.map((p) => p.trim()))],
    domain: [...new Set(domains)],
    url: s.urls,
    app: apps,
  };
}

/** Largest rupee amount named in the text (a proxy for money at risk in that case). */
export function amountAtRisk(text: string): number {
  let max = 0;
  for (const m of text.matchAll(AMOUNT_RE)) max = Math.max(max, Number(m[1].replace(/,/g, "")) || 0);
  return max;
}

export function buildCampaigns(cases: CampaignCaseInput[]): { campaigns: Campaign[]; byCase: Map<string, CaseIndicators> } {
  const live = cases.filter((c) => c.verdict !== "LIKELY SAFE");
  const byCase = new Map(live.map((c) => [c.id, indicatorsOf(c.text)]));
  const parent = new Map(live.map((c) => [c.id, c.id]));
  const find = (x: string): string => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x)!)), parent.get(x)!));

  const index = new Map<string, Indicator>();
  for (const c of live) {
    const ind = byCase.get(c.id)!;
    const keyed: [IndicatorType, string, string][] = [
      ...ind.upi.map((v) => ["upi", `upi:${v}`, v] as [IndicatorType, string, string]),
      ...ind.phone.map((v) => ["phone", `phone:${natPhone(v)}`, v] as [IndicatorType, string, string]),
      ...ind.domain.map((v) => ["domain", `domain:${v}`, v] as [IndicatorType, string, string]),
      ...ind.app.map((v) => ["app", `app:${v.toLowerCase()}`, v] as [IndicatorType, string, string]),
    ];
    for (const [type, key, value] of keyed) {
      const cur = index.get(key) ?? { key, type, value, caseIds: [] };
      cur.caseIds.push(c.id);
      index.set(key, cur);
    }
  }
  for (const ind of index.values()) for (const id of ind.caseIds.slice(1)) parent.set(find(id), find(ind.caseIds[0]));

  const groups = new Map<string, string[]>();
  for (const c of live) groups.set(find(c.id), [...(groups.get(find(c.id)) ?? []), c.id]);

  const campaigns: Campaign[] = [];
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    const members = ids.map((id) => live.find((c) => c.id === id)!);
    const times = members.map((m) => m.received).sort((a, b) => Date.parse(a) - Date.parse(b));
    const inds = [...index.values()].filter((i) => i.caseIds.some((id) => ids.includes(id)));
    const names = new Map<string, number>();
    for (const m of members) if (m.patternName) names.set(m.patternName, (names.get(m.patternName) ?? 0) + 1);
    const top = [...names.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    campaigns.push({
      id: "",
      name: top ?? "Linked cases",
      caseIds: ids.sort(),
      indicators: inds.sort((a, b) => b.caseIds.length - a.caseIds.length || a.type.localeCompare(b.type)),
      urls: [...new Set(ids.flatMap((id) => byCase.get(id)!.url))],
      amountInr: members.reduce((s, m) => s + amountAtRisk(m.text), 0),
      firstSeen: times[0],
      lastSeen: times[times.length - 1],
    });
  }
  campaigns.sort((a, b) => b.caseIds.length - a.caseIds.length || b.amountInr - a.amountInr);
  campaigns.forEach((c, i) => (c.id = `CMP-${i + 1}`));
  return { campaigns, byCase };
}

// ---------- graph ----------
export interface GNode {
  id: string;
  kind: "case" | IndicatorType;
  label: string;
  campaign: string;
  x: number;
  y: number;
}
export interface GEdge {
  from: string;
  to: string;
  campaign: string;
}

/** Deterministic layout: each campaign gets its own centre on a ring, then springs and repulsion pull nodes into a readable cluster. */
export function layoutGraph(campaigns: Campaign[], width = 800, height = 520): { nodes: GNode[]; edges: GEdge[] } {
  const nodes: GNode[] = [];
  const edges: GEdge[] = [];
  const centres = campaigns.map((_, i) => {
    if (campaigns.length === 1) return { x: width / 2, y: height / 2 };
    const a = (i / campaigns.length) * Math.PI * 2 - Math.PI / 2;
    return { x: width / 2 + Math.cos(a) * width * 0.27, y: height / 2 + Math.sin(a) * height * 0.28 };
  });
  campaigns.forEach((c, ci) => {
    const members: GNode[] = [];
    const ring = [...c.caseIds.map((id) => ({ id: `case:${id}`, kind: "case" as const, label: id })), ...c.indicators.map((i) => ({ id: `ind:${i.key}`, kind: i.type, label: i.value }))];
    ring.forEach((n, k) => {
      const a = (k / ring.length) * Math.PI * 2;
      const r = n.kind === "case" ? 55 : 100;
      members.push({ ...n, campaign: c.id, x: centres[ci].x + Math.cos(a) * r, y: centres[ci].y + Math.sin(a) * r });
    });
    for (const i of c.indicators) for (const id of i.caseIds) if (c.caseIds.includes(id)) edges.push({ from: `case:${id}`, to: `ind:${i.key}`, campaign: c.id });
    // Force iterations inside the campaign.
    const byId = new Map(members.map((m) => [m.id, m]));
    const links = edges.filter((e) => e.campaign === c.id);
    for (let step = 0; step < 220; step++) {
      const cool = 1 - step / 220;
      for (const a of members) for (const b of members) {
        if (a === b) continue;
        const dx = a.x - b.x || 0.01;
        const dy = a.y - b.y || 0.01;
        const d2 = Math.max(dx * dx + dy * dy, 25);
        const f = (36000 / d2) * cool;
        const d = Math.sqrt(d2);
        a.x += (dx / d) * f;
        a.y += (dy / d) * f;
      }
      for (const e of links) {
        const a = byId.get(e.from)!;
        const b = byId.get(e.to)!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - 125) * 0.05 * cool;
        a.x += (dx / d) * f;
        a.y += (dy / d) * f;
        b.x -= (dx / d) * f;
        b.y -= (dy / d) * f;
      }
      for (const m of members) {
        m.x += (centres[ci].x - m.x) * 0.008;
        m.y += (centres[ci].y - m.y) * 0.008;
      }
    }
    for (const m of members) {
      m.x = Math.min(width - 24, Math.max(24, m.x));
      m.y = Math.min(height - 24, Math.max(24, m.y));
    }
    nodes.push(...members);
  });
  return { nodes, edges };
}
