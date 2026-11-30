import { hasLiveKey } from "@/lib/config";
import { createLimiter } from "@/lib/rate-limit";
import { DEMO_EXAMPLES, inspectUrl, normalizeInput } from "@/lib/xray";

export const runtime = "nodejs";
export const maxDuration = 45;
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };
const limiter = createLimiter(20, 60_000);
const INPUT_ERRORS = new Set(["bad_scheme", "bad_port", "credentials", "bad_url"]);

export function GET() {
  return Response.json({ mode: hasLiveKey() ? "live" : "demo", examples: DEMO_EXAMPLES }, { headers });
}

/** Body: { url }. Returns an XrayReport. Real lookups of user-entered links are allowed in both modes; only the AI judgement differs. */
export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const limit = limiter.check(`xray:${ip}`);
  if (!limit.ok) return Response.json({ error: `Too many link checks. Try again in ${limit.retryAfterSec} seconds.` }, { status: 429, headers: { ...headers, "Retry-After": String(limit.retryAfterSec) } });

  const body = (await req.json().catch(() => null)) as { url?: unknown } | null;
  const raw = typeof body?.url === "string" ? body.url : "";
  const url = normalizeInput(raw);
  if (!url) return Response.json({ error: "Enter a web link such as https://example.com/page (no spaces, up to 2,048 characters)." }, { status: 400, headers });
  try {
    const report = await inspectUrl(url);
    if (report.stopped && report.chain.length <= 1 && INPUT_ERRORS.has(report.stopped.code)) return Response.json({ error: report.stopped.en, code: report.stopped.code }, { status: 400, headers });
    return Response.json(report, { headers });
  } catch (e) {
    console.error("[xray] failed:", (e as Error).message);
    return Response.json({ error: "Something went wrong while inspecting this link. Please try again." }, { status: 500, headers });
  }
}
