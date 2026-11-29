"use client";

import { useEffect, useState } from "react";

/** Counts up to the score, shifting colour through the green/amber/red bands. */
export function useCountUp(target: number, duration = 1300) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setValue(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export const bandColor = (v: number) => (v >= 70 ? "var(--scam)" : v >= 30 ? "var(--warn)" : "var(--safe)");

export function RiskMeter({ score }: { score: number }) {
  const value = useCountUp(score);
  const color = bandColor(value);
  return (
    <div>
      <div className="flex items-end gap-2">
        <span data-testid="risk-score" className="num text-6xl font-extrabold leading-none" style={{ color }}>
          {value}
        </span>
        <span className="num pb-1 text-lg font-bold text-muted">/ 100</span>
      </div>
      <div
        role="meter"
        aria-label="Risk score"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        className="relative mt-3 h-3 w-full overflow-hidden rounded-full"
        style={{ background: "linear-gradient(90deg, var(--safe) 0 30%, var(--warn) 30% 70%, var(--scam) 70% 100%)", opacity: 0.35 }}
      />
      <div className="relative -mt-3 h-3 w-full overflow-hidden rounded-full">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: color, transition: "background 0.2s" }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs font-semibold text-muted">
        <span>Safe</span>
        <span>Suspicious</span>
        <span>Scam</span>
      </div>
    </div>
  );
}
