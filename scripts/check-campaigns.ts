/* Tests for fraud-ring clustering, the graph layout and the STIX 2.1 / CSV exports. */
import assert from "node:assert/strict";
import { CONSOLE_CASES } from "../data/console-cases";
import { buildCampaigns, amountAtRisk, layoutGraph } from "../lib/campaigns";
import { buildCsv, buildStixBundle, patternString } from "../lib/stix";
import { triageText } from "../lib/triage";

let n = 0;
const t = async (name: string, fn: () => void | Promise<void>) => {
  try {
    await fn();
    n++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.error(`FAIL ${name}\n${(e as Error).stack}`);
    process.exit(1);
  }
};

const input = CONSOLE_CASES.map((c) => {
  const tr = triageText(c.text);
  return { id: c.id, channel: c.channel, received: c.received, title: c.title, text: c.text, verdict: tr.verdict, patternName: tr.pattern_name_en };
});
const { campaigns, byCase } = buildCampaigns(input);

async function main() {
  await t("at least two multi-case campaigns exist in the seeded data", () => {
    assert.ok(campaigns.length >= 2, `got ${campaigns.length}`);
    assert.ok(campaigns.every((c) => c.caseIds.length >= 2));
    const sets = campaigns.map((c) => c.caseIds.join(","));
    assert.ok(sets.includes("KC-1002,KC-1012,KC-1013"), sets.join(" | "));
    assert.ok(sets.includes("KC-1009,KC-1014,KC-1015"), sets.join(" | "));
    assert.ok(sets.includes("KC-1007,KC-1016"), sets.join(" | "));
  });
  await t("a campaign lists its shared indicators, amount at risk, first and last seen", () => {
    const kyc = campaigns.find((c) => c.caseIds.includes("KC-1012"))!;
    assert.ok(kyc.indicators.some((i) => i.type === "domain" && i.value === "sbi-kyc-update.example.in" && i.caseIds.length === 3));
    assert.ok(kyc.indicators.some((i) => i.type === "upi" && i.value === "sbi.kyc.helpdesk@fakebank" && i.caseIds.length === 2));
    assert.equal(kyc.amountInr, 1000 + 5000);
    assert.ok(Date.parse(kyc.firstSeen) < Date.parse(kyc.lastSeen));
    assert.equal(amountAtRisk("Pay Rs 1,250 and ₹300"), 1250);
  });
  await t("benign cases never join a campaign", () => {
    const ids = new Set(campaigns.flatMap((c) => c.caseIds));
    for (const id of ["KC-1005", "KC-1008", "KC-1011"]) assert.ok(!ids.has(id), id);
  });
  await t("graph layout is deterministic and keeps every node inside the canvas", () => {
    const a = layoutGraph(campaigns);
    const b = layoutGraph(campaigns);
    assert.deepEqual(a.nodes.map((x) => [x.id, Math.round(x.x), Math.round(x.y)]), b.nodes.map((x) => [x.id, Math.round(x.x), Math.round(x.y)]));
    for (const nd of a.nodes) assert.ok(nd.x >= 0 && nd.x <= 800 && nd.y >= 0 && nd.y <= 520 && Number.isFinite(nd.x), nd.id);
    const ids = new Set(a.nodes.map((x) => x.id));
    for (const e of a.edges) assert.ok(ids.has(e.from) && ids.has(e.to));
  });

  const cases = input.map(({ id, channel, received, title }) => ({ id, channel, received, title }));
  const bundle = (await buildStixBundle(campaigns, cases, byCase, new Date("2026-11-30T10:00:00Z"))) as { type: string; id: string; objects: Record<string, unknown>[] };
  await t("STIX bundle has valid ids, required properties and resolvable references", () => {
    assert.equal(bundle.type, "bundle");
    assert.match(bundle.id, /^bundle--[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const ids = new Set<string>();
    for (const o of bundle.objects) {
      const id = o.id as string;
      assert.match(id, new RegExp(`^${o.type as string}--[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`), id);
      assert.ok(!ids.has(id), `duplicate ${id}`);
      ids.add(id);
      assert.equal(o.spec_version, "2.1");
    }
    for (const o of bundle.objects) {
      for (const k of ["source_ref", "target_ref", "created_by_ref"]) if (o[k]) assert.ok(ids.has(o[k] as string), `${k} ${o[k]}`);
      for (const r of (o.object_refs as string[]) ?? []) assert.ok(ids.has(r), r);
    }
    const types = new Set(bundle.objects.map((o) => o.type));
    for (const ty of ["identity", "campaign", "indicator", "observed-data", "relationship", "url", "domain-name", "x-upi-id", "x-phone-number", "software"]) assert.ok(types.has(ty), ty);
  });
  await t("indicators carry valid STIX patterns for url, domain, UPI, phone and software", () => {
    const pats = bundle.objects.filter((o) => o.type === "indicator").map((o) => o.pattern as string);
    const shape = /^\[(url|domain-name|x-upi-id|x-phone-number|software):(value|name) = '(?:[^'\\]|\\.)*'\]$/;
    for (const p of pats) assert.match(p, shape);
    assert.ok(pats.includes("[domain-name:value = 'sbi-kyc-update.example.in']"));
    assert.ok(pats.includes("[x-upi-id:value = 'refund.desk@fakebank']"));
    assert.ok(pats.some((p) => p.startsWith("[url:value = 'http://sbi-kyc-update.example.in/verify")));
    assert.ok(pats.includes("[software:name = 'AnyDesk']"));
    for (const o of bundle.objects.filter((x) => x.type === "indicator")) {
      for (const k of ["created", "modified", "pattern", "pattern_type", "valid_from"]) assert.ok(o[k], k);
      assert.equal(o.pattern_type, "stix");
    }
    assert.equal(patternString("it's a\\b"), "'it\\'s a\\\\b'");
  });
  await t("timestamps are RFC 3339 UTC", () => {
    for (const o of bundle.objects) for (const k of ["created", "modified", "first_seen", "last_seen", "first_observed", "valid_from"]) if (o[k]) assert.match(o[k] as string, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
  });
  await t("CSV has a header, one row per case indicator, and neutralises formulas", () => {
    const amounts = new Map(input.map((c) => [c.id, amountAtRisk(c.text)]));
    const csv = buildCsv(campaigns, cases, byCase, amounts);
    const lines = csv.trim().split("\r\n");
    assert.equal(lines[0], "campaign_id,campaign_name,case_id,channel,received,case_title,indicator_type,indicator_value,case_amount_at_risk_inr");
    assert.ok(lines.length > 10);
    assert.ok(lines.some((l) => l.includes("sbi.kyc.helpdesk@fakebank")));
    const evil = buildCsv(campaigns, [{ id: "KC-1002", channel: "SMS", received: "2026-11-29T09:40:00+05:30", title: "=HYPERLINK(1)" }], byCase, amounts);
    assert.ok(evil.includes("'=HYPERLINK(1)"));
  });
  console.log(`campaigns: ${n} tests passed`);
}
main();
