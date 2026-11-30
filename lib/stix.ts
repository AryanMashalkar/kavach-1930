/**
 * STIX 2.1 bundle and CSV export of Console campaigns.
 * Ids are deterministic UUIDv5 values (STIX allows v5 for deterministic ids) so re-exporting gives the same ids.
 * UPI IDs and phone numbers have no standard STIX cyber-observable type, so they use custom `x-` types:
 * [x-upi-id:value = '...'] and [x-phone-number:value = '...'].
 */
import type { Campaign, CaseIndicators, IndicatorType } from "./campaigns";

const NAMESPACE = "00abedb4-aa42-466c-9c01-fed23315a9b7"; // STIX-recommended namespace for deterministic ids

export interface ExportCase {
  id: string;
  channel: string;
  received: string;
  title: string;
}

export async function uuid5(name: string, ns = NAMESPACE): Promise<string> {
  const nsBytes = Uint8Array.from(ns.replace(/-/g, "").match(/../g)!.map((h) => parseInt(h, 16)));
  const nameBytes = new TextEncoder().encode(name);
  const data = new Uint8Array(nsBytes.length + nameBytes.length);
  data.set(nsBytes);
  data.set(nameBytes, nsBytes.length);
  const h = new Uint8Array(await crypto.subtle.digest("SHA-1", data)).slice(0, 16);
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const hex = [...h].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Escapes a value for a STIX pattern string literal. */
export const patternString = (v: string) => `'${v.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

const PATTERN_OF: Record<IndicatorType | "url", (v: string) => string> = {
  url: (v) => `[url:value = ${patternString(v)}]`,
  domain: (v) => `[domain-name:value = ${patternString(v)}]`,
  upi: (v) => `[x-upi-id:value = ${patternString(v)}]`,
  phone: (v) => `[x-phone-number:value = ${patternString(v)}]`,
  app: (v) => `[software:name = ${patternString(v)}]`,
};
const SCO_TYPE: Record<IndicatorType | "url", string> = { url: "url", domain: "domain-name", upi: "x-upi-id", phone: "x-phone-number", app: "software" };
const NAME_OF: Record<IndicatorType | "url", string> = { url: "Phishing URL", domain: "Scam domain", upi: "Mule UPI ID", phone: "Scam phone number", app: "Remote-access / malicious app" };

const ts = (iso: string) => new Date(iso).toISOString();

type Obj = Record<string, unknown>;

export async function buildStixBundle(campaigns: Campaign[], cases: ExportCase[], caseIndicators: Map<string, CaseIndicators>, now = new Date()): Promise<Obj> {
  const stamp = now.toISOString();
  const objects: Obj[] = [];
  const identityId = `identity--${await uuid5("kavach-1930-console-demo")}`;
  objects.push({
    type: "identity", spec_version: "2.1", id: identityId, created: stamp, modified: stamp,
    name: "Kavach-1930 Fraud Console (demo data)", identity_class: "system",
    description: "Export from the Kavach-1930 demo console. Every case, number, handle and domain is fictional.",
  });

  const scoIds = new Map<string, string>();
  const sco = async (kind: IndicatorType | "url", value: string): Promise<string> => {
    const key = `${kind}:${value}`;
    if (scoIds.has(key)) return scoIds.get(key)!;
    const id = `${SCO_TYPE[kind]}--${await uuid5(key)}`;
    scoIds.set(key, id);
    objects.push(kind === "app" ? { type: "software", spec_version: "2.1", id, name: value } : { type: SCO_TYPE[kind], spec_version: "2.1", id, value });
    return id;
  };

  const indicatorIds = new Set<string>();
  for (const c of campaigns) {
    const campaignId = `campaign--${await uuid5(`campaign:${c.id}:${c.caseIds.join(",")}`)}`;
    objects.push({
      type: "campaign", spec_version: "2.1", id: campaignId, created: stamp, modified: stamp, created_by_ref: identityId,
      name: `${c.id}: ${c.name}`, description: `${c.caseIds.length} linked cases (${c.caseIds.join(", ")}) sharing identifiers. Fictional demo data.`,
      first_seen: ts(c.firstSeen), last_seen: ts(c.lastSeen),
      x_kavach_case_ids: c.caseIds, x_kavach_amount_at_risk_inr: c.amountInr,
    });
    const items: [IndicatorType | "url", string][] = [...c.indicators.map((i) => [i.type, i.value] as [IndicatorType, string]), ...c.urls.map((u) => ["url", u] as ["url", string])];
    for (const [kind, value] of items) {
      const indId = `indicator--${await uuid5(`indicator:${kind}:${value}`)}`;
      await sco(kind, value);
      if (!indicatorIds.has(indId)) {
        indicatorIds.add(indId);
        objects.push({
          type: "indicator", spec_version: "2.1", id: indId, created: stamp, modified: stamp, created_by_ref: identityId,
          name: `${NAME_OF[kind]}: ${value}`, description: "Shared by multiple fictional demo cases.", indicator_types: ["malicious-activity"],
          pattern: PATTERN_OF[kind](value), pattern_type: "stix", pattern_version: "2.1", valid_from: ts(c.firstSeen), confidence: 70,
          x_kavach_campaign_id: c.id,
        });
      }
      objects.push({
        type: "relationship", spec_version: "2.1", id: `relationship--${await uuid5(`rel:${indId}:${campaignId}`)}`, created: stamp, modified: stamp, created_by_ref: identityId,
        relationship_type: "indicates", source_ref: indId, target_ref: campaignId,
      });
    }
    for (const caseId of c.caseIds) {
      const meta = cases.find((x) => x.id === caseId);
      const ind = caseIndicators.get(caseId);
      if (!meta || !ind) continue;
      const refs: string[] = [];
      for (const kind of ["upi", "phone", "domain", "app", "url"] as const) for (const v of ind[kind]) refs.push(await sco(kind, v));
      if (refs.length === 0) continue;
      objects.push({
        type: "observed-data", spec_version: "2.1", id: `observed-data--${await uuid5(`observed:${caseId}`)}`, created: stamp, modified: stamp, created_by_ref: identityId,
        first_observed: ts(meta.received), last_observed: ts(meta.received), number_observed: 1, object_refs: [...new Set(refs)],
        x_kavach_case_id: caseId, x_kavach_channel: meta.channel, x_kavach_title: meta.title,
      });
    }
  }
  return { type: "bundle", id: `bundle--${await uuid5(`bundle:${campaigns.map((c) => c.caseIds.join("+")).join("|")}:${stamp}`)}`, objects };
}

const csvCell = (v: string | number) => {
  let s = String(v);
  // Neutralise spreadsheet formulas.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function buildCsv(campaigns: Campaign[], cases: ExportCase[], caseIndicators: Map<string, CaseIndicators>, amounts: Map<string, number>): string {
  const rows = [["campaign_id", "campaign_name", "case_id", "channel", "received", "case_title", "indicator_type", "indicator_value", "case_amount_at_risk_inr"]];
  for (const c of campaigns) {
    for (const caseId of c.caseIds) {
      const meta = cases.find((x) => x.id === caseId);
      const ind = caseIndicators.get(caseId);
      if (!meta || !ind) continue;
      for (const kind of ["upi", "phone", "domain", "app"] as const) {
        for (const v of ind[kind]) rows.push([c.id, c.name, caseId, meta.channel, ts(meta.received), meta.title, kind, v, String(amounts.get(caseId) ?? 0)]);
      }
    }
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
