import { analyze } from "@/lib/analyze-service";
import {
  AUDIO_EXTS,
  AUDIO_TYPES,
  IMAGE_EXTS,
  IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  type PipelineInput,
  type StreamEvent,
} from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const ext = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

function bad(message: string, status = 400) {
  const body: StreamEvent = { type: "error", code: "invalid_input", message };
  return new Response(JSON.stringify(body) + "\n", { status, headers: { "Content-Type": "application/x-ndjson" } });
}

async function parseInput(req: Request): Promise<PipelineInput | Response> {
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return bad("No file was received.");
    if (file.size > MAX_UPLOAD_BYTES) return bad("This file is larger than 15 MB. Please choose a smaller one.", 413);
    const e = ext(file.name);
    const isAudio = AUDIO_TYPES.includes(file.type) || AUDIO_EXTS.includes(e);
    const isImage = IMAGE_TYPES.includes(file.type) || IMAGE_EXTS.includes(e);
    if (!isAudio && !isImage) return bad("Unsupported file type. Use mp3, m4a, wav, ogg or webm audio, or a png/jpg/webp screenshot.", 415);
    const mimeType = file.type || (isAudio ? `audio/${e === "m4a" ? "mp4" : e}` : `image/${e === "jpg" ? "jpeg" : e}`);
    return { kind: isAudio ? "audio" : "image", mimeType: mimeType.replace("video/webm", "audio/webm"), data: Buffer.from(await file.arrayBuffer()), fileName: file.name };
  }
  const body = (await req.json().catch(() => null)) as { text?: unknown; sampleId?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text : "";
  const sampleId = typeof body?.sampleId === "string" ? body.sampleId : undefined;
  if (!text.trim() && !sampleId) return bad("Paste some text or choose a sample first.");
  if (text.length > 20_000) return bad("That text is too long. Please paste up to 20,000 characters.", 413);
  return { kind: "text", text, sampleId };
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
