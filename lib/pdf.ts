import { DICT } from "./i18n";
import { FIELD_KEYS, fieldLabel, type ComplaintFields } from "./complaint";
import type { Lang } from "./types";

/**
 * Client-side PDF of the complaint, no server involved. Pages are drawn on a canvas so the browser's own text
 * shaping renders Devanagari correctly (conjuncts and matras), then embedded as JPEG pages in a minimal PDF.
 */
const PAGE_W = 1190; // A4 at 144 dpi
const PAGE_H = 1684;
const MARGIN = 96;
const FONT = '"Noto Sans Devanagari Variable", "Manrope Variable", sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/(\s+)/)) {
      const test = line + word;
      if (ctx.measureText(test).width <= maxWidth || !line.trim()) {
        line = test;
        // A single token wider than the line (a long URL) is broken by characters.
        while (ctx.measureText(line).width > maxWidth && line.length > 1) {
          let cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut--;
          lines.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      } else {
        lines.push(line.trimEnd());
        line = word.trimStart();
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

function drawPages(fields: ComplaintFields, lang: Lang): HTMLCanvasElement[] {
  const pages: HTMLCanvasElement[] = [];
  let canvas!: HTMLCanvasElement;
  let ctx!: CanvasRenderingContext2D;
  let y = 0;
  const contentW = PAGE_W - MARGIN * 2;

  const newPage = () => {
    canvas = document.createElement("canvas");
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.fillStyle = "#000000";
    ctx.textBaseline = "alphabetic";
    pages.push(canvas);
    y = MARGIN;
  };
  const ensure = (h: number) => {
    if (y + h > PAGE_H - MARGIN) newPage();
  };

  newPage();
  ctx.font = `700 44px ${FONT}`;
  for (const l of wrap(ctx, DICT.c_title[lang], contentW)) {
    ctx.fillText(l, MARGIN, y + 44);
    y += 62;
  }
  y += 6;

  ctx.font = `700 28px ${FONT}`;
  const notice = wrap(ctx, DICT.c_notice[lang], contentW - 40);
  const boxH = notice.length * 42 + 28;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#000";
  ctx.strokeRect(MARGIN, y, contentW, boxH);
  notice.forEach((l, i) => ctx.fillText(l, MARGIN + 20, y + 20 + 30 + i * 42));
  y += boxH + 40;

  FIELD_KEYS.forEach((key, i) => {
    ctx.font = `700 26px ${FONT}`;
    ensure(48 + 42);
    ctx.fillText(`${i + 1}. ${fieldLabel(key, lang)}`, MARGIN, y + 26);
    y += 46;
    ctx.font = `400 30px ${FONT}`;
    for (const l of wrap(ctx, fields[key] || "-", contentW)) {
      ensure(46);
      ctx.fillText(l, MARGIN, y + 30);
      y += 46;
    }
    y += 26;
  });

  ctx.font = `400 22px ${FONT}`;
  ctx.fillStyle = "#444";
  ctx.fillText("cybercrime.gov.in  |  1930", MARGIN, PAGE_H - MARGIN / 2);
  return pages;
}

const enc = new TextEncoder();
const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

function buildPdf(jpegs: Uint8Array[]): Blob {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let size = 0;
  const push = (data: Uint8Array | string) => {
    const bytes = typeof data === "string" ? enc.encode(data) : data;
    chunks.push(bytes);
    size += bytes.length;
  };
  const obj = (n: number, body: () => void) => {
    offsets[n] = size;
    push(`${n} 0 obj\n`);
    body();
    push("\nendobj\n");
  };

  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const pageCount = jpegs.length;
  // Object ids: 1 catalog, 2 pages, then (image, content, page) per page.
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  const kids = jpegs.map((_, i) => `${5 + i * 3} 0 R`).join(" ");
  obj(2, () => push(`<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`));
  jpegs.forEach((jpeg, i) => {
    const img = 3 + i * 3;
    const content = 4 + i * 3;
    const page = 5 + i * 3;
    obj(img, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${PAGE_W} /Height ${PAGE_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
      push(jpeg);
      push("\nendstream");
    });
    const stream = "q 595 0 0 842 0 0 cm /Im0 Do Q";
    obj(content, () => push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`));
    obj(page, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${img} 0 R >> >> /Contents ${content} 0 R >>`));
  });

  const total = 3 + pageCount * 3;
  const xref = size;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let n = 1; n < total; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

export async function createComplaintPdf(fields: ComplaintFields, lang: Lang): Promise<Blob> {
  // Make sure the Devanagari and Latin faces are loaded before drawing, otherwise the canvas falls back to boxes.
  await Promise.all([
    document.fonts.load(`700 30px ${FONT}`, "अआइ कष्ट"),
    document.fonts.load(`400 30px ${FONT}`, "अआइ कष्ट"),
    document.fonts.load(`700 30px ${FONT}`, "Abc"),
    document.fonts.load(`400 30px ${FONT}`, "Abc"),
  ]);
  await document.fonts.ready;
  const jpegs = drawPages(fields, lang).map((c) => b64ToBytes(c.toDataURL("image/jpeg", 0.92).split(",")[1]));
  return buildPdf(jpegs);
}

export async function downloadComplaintPdf(fields: ComplaintFields, lang: Lang, filename: string): Promise<number> {
  const blob = await createComplaintPdf(fields, lang);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return blob.size;
}
