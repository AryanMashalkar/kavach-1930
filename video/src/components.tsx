import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { FONT, T } from './theme';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const ease = (a: number, b: number, c: number, d: number) => Easing.bezier(a, b, c, d);

/** Lower-third narration: Q11 sizes (58px main, 36px sub), scrim for contrast. */
export const LowerThird: React.FC<{ text: string; sub?: string; dur: number }> = ({ text, sub, dur }) => {
  const f = useCurrentFrame();
  const inT = interpolate(f, [0, 14], [0, 1], { ...clamp, easing: ease(0, 0, 0.2, 1) });
  const out = interpolate(f, [dur - 10, dur], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, height: 400,
          background: 'linear-gradient(180deg, rgba(8,15,32,0) 0%, rgba(8,15,32,0.9) 38%, rgba(8,15,32,0.97) 100%)',
          opacity: Math.min(inT, out),
        }}
      />
      <div
        style={{
          position: 'absolute', left: 120, bottom: 86, right: 120, fontFamily: FONT,
          opacity: inT * out, transform: `translateY(${(1 - inT) * 18}px)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div style={{ width: 8, height: 62, borderRadius: 4, background: T.accent }} />
          <div style={{ fontSize: 58, fontWeight: 800, color: T.text, letterSpacing: '-0.015em', lineHeight: 1.1 }}>{text}</div>
        </div>
        {sub ? (
          <div style={{ marginTop: 14, marginLeft: 30, fontSize: 36, fontWeight: 500, color: T.muted, lineHeight: 1.25 }}>{sub}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** Deterministic film grain (seed steps every 2 frames). */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.06 }) => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 2) % 12;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity, mixBlendMode: 'overlay' }}>
      <svg width="1920" height="1080">
        <filter id={`g${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1920" height="1080" filter={`url(#g${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      background: `radial-gradient(1400px 900px at 50% 48%, rgba(0,0,0,0) 50%, rgba(2,5,14,${strength}) 100%)`,
    }}
  />
);

/** paper-title-card press-in words (delay 4+i*4, 9f, scale 1.28→1, blur 7→0). */
export const PressWords: React.FC<{
  words: { text: string; accent?: boolean; color?: string }[];
  start?: number; size: number; weight?: number; color?: string; accent?: string; stagger?: number; italicAccent?: boolean;
  align?: 'center' | 'flex-start'; lineHeight?: number; maxWidth?: number;
}> = ({ words, start = 0, size, weight = 800, color = T.text, accent = T.accent, stagger = 4, italicAccent = false, align = 'center', lineHeight = 1.12, maxWidth = 1600 }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: FONT, fontSize: size, fontWeight: weight, lineHeight, color, letterSpacing: '-0.02em',
        display: 'flex', flexWrap: 'wrap', justifyContent: align, columnGap: '0.26em', maxWidth,
      }}
    >
      {words.map((w, i) => {
        const d = start + 4 + i * stagger;
        const t = interpolate(f, [d, d + 9], [0, 1], { ...clamp, easing: ease(0.2, 0.75, 0.3, 1) });
        return (
          <span
            key={i}
            style={{
              display: 'inline-block', opacity: t, transform: `scale(${1.28 - 0.28 * t})`, filter: `blur(${(1 - t) * 7}px)`,
              color: w.color ?? (w.accent ? accent : undefined), fontStyle: w.accent && italicAccent ? 'italic' : 'normal',
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** "*...*" marks accent spans; may cover several words and carry trailing punctuation. */
export const words = (s: string) => {
  let on = false;
  return s.split(' ').map((tok) => {
    let accent = on;
    let text = tok;
    if (text.startsWith('*')) { text = text.slice(1); accent = true; on = true; }
    const close = text.indexOf('*');
    if (close >= 0) { text = text.slice(0, close) + text.slice(close + 1); on = false; }
    return { text, accent };
  });
};

export const FadeIn: React.FC<{ at: number; dur?: number; dy?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, dur = 14, dy = 16, children, style }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [at, at + dur], [0, 1], { ...clamp, easing: ease(0, 0, 0.2, 1) });
  return <div style={{ opacity: t, transform: `translateY(${(1 - t) * dy}px)`, ...style }}>{children}</div>;
};

/** Shield mark: exact paths from app/icon.svg (filled saffron shield, navy tick). */
export const Shield: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="5 3.5 22 23.5">
    <path d="M16 5l9 3.4v7.1c0 5-3.6 9-9 10-5.4-1-9-5-9-10V8.4L16 5z" fill={T.accent} />
    <path d="M12 15.5l3 3 5-6" fill="none" stroke={T.navy} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Burned-in VO subtitle: bottom-centre, product font, white on a semi-opaque navy plate (≥40 px). */
export const Subtitle: React.FC<{ lines: string[]; dur: number }> = ({ lines, dur }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 4, dur - 4, dur], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 56 }}>
      <div
        style={{
          opacity: o, fontFamily: FONT, fontSize: 44, fontWeight: 600, lineHeight: 1.28, color: '#ffffff', textAlign: 'center',
          background: 'rgba(5,10,24,0.78)', padding: '12px 30px 14px', borderRadius: 14, maxWidth: 1500,
          boxShadow: '0 8px 30px rgba(0,0,0,0.35)', textShadow: '0 1px 2px rgba(0,0,0,0.6)',
        }}
      >
        {lines.map((l, i) => <div key={i} style={{ whiteSpace: 'nowrap' }}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
};
