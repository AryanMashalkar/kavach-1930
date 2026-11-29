import { AUDIO_EXTS, AUDIO_TYPES, IMAGE_EXTS, IMAGE_TYPES, MAX_UPLOAD_BYTES } from "./types";

export interface UploadCheck {
  ok: boolean;
  status?: 400 | 413 | 415;
  message?: string;
  kind?: "audio" | "image";
  mimeType?: string;
}

const ext = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
const GENERIC_TYPES = ["", "application/octet-stream"];
const UNSUPPORTED = "Unsupported file type. Use mp3, m4a, wav, ogg or webm audio, or a png/jpg/webp screenshot.";

/** True when the first bytes are plain text or a known non-media container (exe, elf, pdf, zip, html). */
export function looksLikeNonMedia(head: Uint8Array): boolean {
  if (head.length === 0) return true;
  const sig = String.fromCharCode(...head.slice(0, 4));
  if (sig.startsWith("MZ") || sig.startsWith("\x7fELF") || sig.startsWith("%PDF") || sig.startsWith("PK") || sig.startsWith("#!")) return true;
  const sample = head.slice(0, 512);
  return sample.every((b) => b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126));
}

/**
 * Server-side validation of an uploaded audio or image file, independent of any client checks.
 * Checks size, declared type, extension and the actual leading bytes.
 */
export function validateUpload(file: { name: string; type: string; size: number }, head: Uint8Array, maxBytes = MAX_UPLOAD_BYTES): UploadCheck {
  if (file.size === 0) return { ok: false, status: 400, message: "The file is empty. Please choose a recording or screenshot." };
  if (file.size > maxBytes) {
    return { ok: false, status: 413, message: `This file is larger than ${Math.round(maxBytes / 1024 / 1024)} MB. Please choose a smaller one.` };
  }
  const e = ext(file.name);
  const type = file.type.toLowerCase().split(";")[0].trim();
  const declaredAudio = AUDIO_TYPES.includes(type);
  const declaredImage = IMAGE_TYPES.includes(type);
  const generic = GENERIC_TYPES.includes(type);
  if (!declaredAudio && !declaredImage && !(generic && (AUDIO_EXTS.includes(e) || IMAGE_EXTS.includes(e)))) {
    return { ok: false, status: 415, message: UNSUPPORTED };
  }
  if (looksLikeNonMedia(head)) {
    return { ok: false, status: 415, message: "That file does not look like a real audio recording or image. Please choose an mp3, m4a, wav, ogg, webm, png, jpg or webp file." };
  }
  const isAudio = declaredAudio || (generic && AUDIO_EXTS.includes(e));
  const mimeType = (type && !generic ? type : isAudio ? `audio/${e === "m4a" ? "mp4" : e}` : `image/${e === "jpg" ? "jpeg" : e}`).replace("video/webm", "audio/webm");
  return { ok: true, kind: isAudio ? "audio" : "image", mimeType };
}
