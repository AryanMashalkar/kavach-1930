"use client";

import { useEffect, useRef, useState } from "react";
import { certificateLines } from "@/lib/academy-score";
import { useL } from "./useL";
import { useLang } from "@/lib/i18n";
import { DownloadIcon } from "./icons";

const W = 1200;
const H = 800;

async function draw(canvas: HTMLCanvasElement, lines: string[], lang: "en" | "hi") {
  try {
    await Promise.all([document.fonts.load('800 56px "Manrope Variable"'), document.fonts.load('800 56px "Noto Sans Devanagari Variable"')]);
  } catch {}
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const font = '"Manrope Variable","Noto Sans Devanagari Variable",system-ui,sans-serif';
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#0b1b3f");
  g.addColorStop(1, "#142a5e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#ff9933";
  ctx.lineWidth = 10;
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 50, W - 100, H - 100);

  // shield mark
  ctx.fillStyle = "#ff9933";
  ctx.beginPath();
  ctx.moveTo(W / 2, 80);
  ctx.lineTo(W / 2 + 46, 98);
  ctx.lineTo(W / 2 + 46, 150);
  ctx.quadraticCurveTo(W / 2 + 46, 190, W / 2, 210);
  ctx.quadraticCurveTo(W / 2 - 46, 190, W / 2 - 46, 150);
  ctx.lineTo(W / 2 - 46, 98);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#0b1b3f";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 18, 148);
  ctx.lineTo(W / 2 - 4, 164);
  ctx.lineTo(W / 2 + 22, 130);
  ctx.stroke();

  ctx.textAlign = "center";
  const [title, certifies, name, line, badge, meta] = lines;
  ctx.fillStyle = "#ffad5c";
  ctx.font = `800 54px ${font}`;
  ctx.fillText(title, W / 2, 300);
  ctx.fillStyle = "#a9b6d3";
  ctx.font = `600 28px ${font}`;
  ctx.fillText(certifies, W / 2, 360);
  ctx.fillStyle = "#ffffff";
  let size = 78;
  ctx.font = `800 ${size}px ${font}`;
  while (ctx.measureText(name).width > W - 200 && size > 30) {
    size -= 4;
    ctx.font = `800 ${size}px ${font}`;
  }
  ctx.fillText(name, W / 2, 460);
  ctx.fillStyle = "#edf1fb";
  ctx.font = `600 30px ${font}`;
  ctx.fillText(line, W / 2, 530);
  ctx.fillStyle = "#4fe0a0";
  ctx.font = `800 44px ${font}`;
  ctx.fillText(badge, W / 2, 610);
  ctx.fillStyle = "#a9b6d3";
  ctx.font = `600 24px ${font}`;
  ctx.fillText(meta, W / 2, 665);
  ctx.fillStyle = "#6f7fa6";
  ctx.font = `600 20px ${font}`;
  ctx.fillText(lang === "hi" ? "कवच-1930 · BUILD 2036 प्रोटोटाइप · Academy का डेमो" : "Kavach-1930 · BUILD 2036 prototype · Academy demo certificate", W / 2, 730);
}

export function Certificate({ name, score, completed }: { name: string; score: number; completed: number }) {
  const L = useL();
  const { lang } = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  const [date] = useState(() => new Date());
  const displayName = name.trim() || L("Your name", "आपका नाम");

  useEffect(() => {
    if (!ref.current) return;
    draw(ref.current, certificateLines({ name: displayName, score, completed, date, lang }), lang);
  }, [displayName, score, completed, date, lang]);

  const download = () => {
    ref.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kavach-scam-proof-certificate.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, "image/png");
  };

  const share = async () => {
    const blob = await new Promise<Blob | null>((res) => ref.current?.toBlob(res, "image/png"));
    if (!blob) return;
    const file = new File([blob], "kavach-certificate.png", { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: "Kavach Scam-Proof Certificate", text: `I scored ${score}/100 in Kavach Academy.` });
      } catch {}
    } else {
      download();
    }
  };

  return (
    <div>
      <canvas ref={ref} width={W} height={H} data-testid="certificate-canvas" role="img" aria-label={L(`Certificate for ${displayName}, score ${score} out of 100`, `${displayName} का प्रमाणपत्र, स्कोर 100 में से ${score}`)} className="w-full rounded-2xl border border-line" />
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button type="button" data-testid="cert-download" onClick={download} className="btn btn-primary"><DownloadIcon width={18} height={18} /> {L("Download PNG", "PNG डाउनलोड करें")}</button>
        <button type="button" onClick={share} className="btn btn-ghost">{L("Share", "शेयर करें")}</button>
      </div>
    </div>
  );
}
