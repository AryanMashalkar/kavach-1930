"use client";

import { useCountUp, bandColor } from "./RiskMeter";

const ARC = Math.PI * 80;

/** Animated semicircle gauge: arc fill and needle ease to the score, colour shifts green/amber/red. */
export function RiskGauge({ score, label }: { score: number; label: string }) {
  const shown = useCountUp(score, 900);
  const color = bandColor(score);
  const angle = -90 + (Math.min(100, Math.max(0, score)) / 100) * 180;
  return (
    <div className={`relative mx-auto w-full max-w-xs ${score >= 70 ? "glow-red" : ""}`} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} data-testid="guard-gauge" data-score={score}>
      <svg viewBox="0 0 200 118" className="w-full" aria-hidden="true">
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--border)" strokeWidth="16" strokeLinecap="round" />
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={color} strokeWidth="16" strokeLinecap="round" strokeDasharray={ARC} strokeDashoffset={ARC * (1 - score / 100)} className="gauge-arc" />
        <g className="gauge-needle" style={{ transform: `rotate(${angle}deg)` }}>
          <line x1="100" y1="100" x2="100" y2="34" stroke="var(--text)" strokeWidth="4" strokeLinecap="round" />
        </g>
        <circle cx="100" cy="100" r="8" fill="var(--text)" />
      </svg>
      <div className="-mt-6 text-center">
        <span data-testid="guard-score" className="num text-5xl font-extrabold leading-none" style={{ color }}>
          {shown}
        </span>
        <span className="num text-lg font-bold text-muted"> / 100</span>
      </div>
    </div>
  );
}
