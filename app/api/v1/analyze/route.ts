import { findSampleById, findSampleByText, SAMPLES } from "@/data/samples";
import { checkApiKey } from "@/lib/api-keys";
import { fromAnalysis, fromTriage } from "@/lib/api-format";
import { analyze } from "@/lib/analyze-service";
import { hasLiveKey } from "@/lib/config";
import { playbook } from "@/lib/data";
import { runPipeline } from "@/lib/pipeline";
import { createDemoProvider } from "@/lib/providers/demo";
import { createLimiter } from "@/lib/rate-limit";
import { triageText } from "@/lib/triage";
import { OUT_LANGS, type AnalysisResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;
const limiter = createLimiter(RATE_LIMIT, RATE_WINDOW_MS);

const JSON_HEADERS = { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" };

function fail(status: number, code: string, message: string, extra: Record<string, string> = {}) {
  return Response.json({ error: { code, message } }, { status, headers: { ...JSON_HEADERS, ...extra } });
}

const requestId = () => `req_${Math.random().toString(36).slice(2, 10)}`;

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: { ...JSON_HEADERS, "Access-Control-Allow-Methods": "POST, GET, OPTIONS", "Access-Control-Allow-Headers": "content-type, x-kavach-key" },
  });
}

/** Self-describing endpoint info; no key needed. */
export async function GET() {
  return Response.json(
    {
      name: "Kavach-1930 analyze API",
      version: "v1",
      method: "POST",
      auth: "x-kavach-key header (sandbox keys start with demo_)",
      rate_limit: `${RATE_LIMIT} requests per ${RATE_WINDOW_MS / 1000}s per key`,
      sample_ids: SAMPLES.map((s) => s.id),
      docs: "/developers",
    },
    { headers: JSON_HEADERS },
  );
}

export async function POST(req: Request) {
  const auth = checkApiKey(req.headers.get("x-kavach-key"));
  if (!auth.ok) {
    return fail(
      401,
      auth.reason === "missing" ? "missing_api_key" : "invalid_api_key",
      auth.reason === "missing"
        ? "Send your key in the x-kavach-key header. The sandbox key is shown on /developers."
        : "That API key is not recognised. Sandbox keys start with demo_.",
      { "WWW-Authenticate": 'ApiKey realm="kavach"' },
    );
  }

  const limit = limiter.check(auth.key);
  const rateHeaders = { "X-RateLimit-Limit": String(limit.limit), "X-RateLimit-Remaining": String(limit.remaining) };
  if (!limit.ok) {
    return fail(429, "rate_limited", `Rate limit exceeded: ${RATE_LIMIT} requests per ${RATE_WINDOW_MS / 1000} seconds. Retry in ${limit.retryAfterSec}s.`, {
      ...rateHeaders,
      "Retry-After": String(limit.retryAfterSec),
    });
  }

  if (!(req.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    return fail(415, "unsupported_media_type", "Send Content-Type: application/json with a text field.", rateHeaders);
  }
  const body = (await req.json().catch(() => undefined)) as { text?: unknown; sample_id?: unknown; lang?: unknown } | null | undefined;
  if (body === undefined || body === null || typeof body !== "object" || Array.isArray(body)) {
    return fail(400, "invalid_json", "The request body is not valid JSON. Expected {\"text\": \"...\"}.", rateHeaders);
  }
  if (body.text !== undefined && typeof body.text !== "string") return fail(400, "invalid_text", "text must be a string.", rateHeaders);
  const text = typeof body.text === "string" ? body.text : "";
  const sampleId = typeof body.sample_id === "string" ? body.sample_id : undefined;
  if (sampleId && !findSampleById(sampleId)) return fail(400, "unknown_sample", `Unknown sample_id. Use one of: ${SAMPLES.map((s) => s.id).join(", ")}.`, rateHeaders);
  if (!text.trim() && !sampleId) return fail(400, "missing_text", "Provide text (a call transcript, SMS or chat) or a sample_id.", rateHeaders);
  if (text.length > 20_000) return fail(413, "text_too_long", "text must be at most 20,000 characters.", rateHeaders);
  if (body.lang !== undefined && !OUT_LANGS.some((l) => l.code === body.lang)) {
    return fail(400, "invalid_lang", `lang must be one of: ${OUT_LANGS.map((l) => l.code).join(", ")}.`, rateHeaders);
  }
  const outLang = typeof body.lang === "string" ? body.lang : "en";
  if (!sampleId && text.trim().length < 10) return fail(400, "text_too_short", "text is too short to analyse (at least 10 characters).", rateHeaders);

  const id = requestId();
  const sample = findSampleById(sampleId) ?? findSampleByText(text);
  const headers = { ...JSON_HEADERS, ...rateHeaders };

  try {
    if (!hasLiveKey()) {
      if (sample) {
        const input = { kind: "text" as const, text: sample.intake.transcript, outLang };
        const result = await runPipeline(input, createDemoProvider(sample, 0), () => {}, sample.id);
        return Response.json(fromAnalysis(result, id), { headers });
      }
      return Response.json(fromTriage(triageText(text), id, `${playbook.version} (${playbook.updated})`), { headers });
    }

    let result: AnalysisResult | null = null;
    let message = "";
    await analyze({ kind: "text", text: text || sample!.intake.transcript, sampleId: sample?.id, outLang }, (e) => {
      if (e.type === "result") result = e.data;
      if (e.type === "error") message = e.message;
    });
    if (!result) return fail(503, "ai_unavailable", message || "The AI service is busy. Please retry shortly.", { ...rateHeaders, "Retry-After": "5" });
    return Response.json(fromAnalysis(result, id), { headers });
  } catch (e) {
    console.error("[api/v1/analyze] failed:", (e as Error).message);
    return fail(500, "internal_error", "Something went wrong while analysing this input.", rateHeaders);
  }
}
