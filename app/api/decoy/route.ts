import { hasLiveKey } from "@/lib/config";
import { decoyTurn } from "@/lib/decoy/service";
import type { DecoyMessage } from "@/lib/decoy/types";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

const MAX_MESSAGES = 40;
const MAX_CHARS = 4000;
const headers = { "Cache-Control": "no-store" };

export function GET() {
  return Response.json({ mode: hasLiveKey() ? "live" : "demo" }, { headers });
}

/** Body: { messages: [{ from: "scammer" | "decoy", text }] }, last item from the scammer. Returns the next decoy reply and identifiers. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { messages?: unknown } | null;
  const raw = Array.isArray(body?.messages) ? body!.messages : null;
  if (!raw || raw.length === 0 || raw.length > MAX_MESSAGES) return Response.json({ error: "Send between 1 and 40 messages." }, { status: 400, headers });
  const messages: DecoyMessage[] = [];
  for (const m of raw as { from?: unknown; text?: unknown }[]) {
    if ((m?.from !== "scammer" && m?.from !== "decoy") || typeof m.text !== "string") return Response.json({ error: "Each message needs from and text." }, { status: 400, headers });
    const text = m.text.trim().slice(0, MAX_CHARS);
    if (text) messages.push({ from: m.from, text });
  }
  if (messages.length === 0 || messages[messages.length - 1].from !== "scammer") return Response.json({ error: "Paste the scammer's latest message first." }, { status: 400, headers });
  return Response.json(await decoyTurn(messages), { headers });
}
