import { analyze } from "@/lib/analyze-service";
import { validateUpload } from "@/lib/upload";
import { MAX_UPLOAD_BYTES, OUT_LANGS, type PipelineInput, type StreamEvent } from "@/lib/types";

const cleanLang = (v: unknown) => (typeof v === "string" && OUT_LANGS.some((l) => l.code === v) ? v : undefined);

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Validation failures are plain JSON with a 4xx status (never a 500), shaped like a stream error event. */
function bad(message: string, status: 400 | 413 | 415 = 400) {
  const body: StreamEvent & { error: string } = { type: "error", code: "invalid_input", message, error: message };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function parseInput(req: Request): Promise<PipelineInput | Response> {
  const contentType = (req.headers.get("content-type") ?? "").toLowerCase();

  if (contentType.includes("multipart/form-data")) {
    // Reject oversized bodies from the declared length before reading them (multipart adds small overhead).
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_UPLOAD_BYTES + 64 * 1024) return bad("This file is larger than 15 MB. Please choose a smaller one.", 413);
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return bad("The upload could not be read. Please try again with an audio file or screenshot.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) return bad("No file was received.");
    const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());
    const check = validateUpload({ name: file.name, type: file.type, size: file.size }, head);
    if (!check.ok) return bad(check.message!, check.status as 400 | 413 | 415);
    return { kind: check.kind!, mimeType: check.mimeType!, data: Buffer.from(await file.arrayBuffer()), fileName: file.name, outLang: cleanLang(form.get("outLang")) };
  }

  if (!contentType.includes("application/json")) {
    return bad("Unsupported request. Send JSON with text or a sample id, or a multipart upload with an audio file or screenshot.", 415);
  }
  const body = (await req.json().catch(() => null)) as { text?: unknown; sampleId?: unknown; outLang?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text : "";
  const sampleId = typeof body?.sampleId === "string" ? body.sampleId : undefined;
  if (!text.trim() && !sampleId) return bad("Paste some text or choose a sample first.");
  if (text.length > 20_000) return bad("That text is too long. Please paste up to 20,000 characters.", 413);
  return { kind: "text", text, sampleId, outLang: cleanLang(body?.outLang) };
}

export async function POST(req: Request) {
  const input = await parseInput(req);
  if (input instanceof Response) return input;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: StreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      await analyze(input, emit);
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
