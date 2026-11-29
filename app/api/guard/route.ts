import { analyzeGuardChunk } from "@/lib/guard-service";
import { validateUpload } from "@/lib/upload";
import { MAX_GUARD_CHUNK_BYTES } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

const MAX_TRANSCRIPT_CHARS = 20_000;

function bad(message: string, status: 400 | 413 | 415 = 400) {
  return Response.json({ type: "error", code: "invalid_input", message, error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Live Call Guard chunk analysis. Accepts the rolling transcript so far (JSON `{ transcript }`),
 * or multipart with an `audio` chunk plus the `transcript` so far. Returns score, flags and patterns.
 */
export async function POST(req: Request) {
  const contentType = (req.headers.get("content-type") ?? "").toLowerCase();
  let transcript = "";
  let audio: { mimeType: string; data: Buffer } | undefined;

  if (contentType.includes("multipart/form-data")) {
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_GUARD_CHUNK_BYTES + 64 * 1024) return bad("This audio chunk is too large.", 413);
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return bad("The audio chunk could not be read.");
    }
    transcript = String(form.get("transcript") ?? "");
    const file = form.get("audio");
    if (file instanceof File) {
      const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());
      const check = validateUpload({ name: file.name || "chunk.webm", type: file.type, size: file.size }, head, MAX_GUARD_CHUNK_BYTES);
      if (!check.ok || check.kind !== "audio") return bad(check.message ?? "Only audio chunks are accepted.", (check.status ?? 415) as 400 | 413 | 415);
      audio = { mimeType: check.mimeType!, data: Buffer.from(await file.arrayBuffer()) };
    }
  } else if (contentType.includes("application/json")) {
    const body = (await req.json().catch(() => null)) as { transcript?: unknown } | null;
    transcript = typeof body?.transcript === "string" ? body.transcript : "";
  } else {
    return bad("Send JSON with a transcript, or multipart with an audio chunk.", 415);
  }

  if (transcript.length > MAX_TRANSCRIPT_CHARS) return bad("The rolling transcript is too long.", 413);
  if (!transcript.trim() && !audio) return bad("Send a transcript or an audio chunk.");

  const result = await analyzeGuardChunk({ transcript, audio });
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
