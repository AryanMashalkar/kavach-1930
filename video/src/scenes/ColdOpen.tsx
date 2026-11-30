// Act 1 (real case, verified facts) + the turn.
// Camera grammar: tension-camera-moves · dutch-roll-to-level (demos/DutchRollToLevel.tsx):
// the whole "pain" act hangs at -10° with a slow ±0.8° sine drift; the turn rolls it
// level in one overshoot (-10° → +1.2° in 14f out-cubic, → 0 in 10f), scale 1.15 → 1.08.
// Odometer: data/odometer-digit-roll (demos/OdometerDigitRoll.tsx) reskinned.
import React from 'react';
import { AbsoluteFill, Easing, interpolate, interpolateColors, Sequence, useCurrentFrame } from 'remotion';
import { clamp, ease, FadeIn, Grain, PressWords, Vignette, words } from '../components';
import { FONT, MONO, T } from '../theme';
import { B0, SHOTS } from '../timeline';

export const ROLL = B0 - 7; // level-crossing of the roll lands on the first BGM downbeat
const LEVEL = ROLL + 24;

export const COLD_OPEN_DEFAULTS = {
  dateline: 'LUDHIANA · 28 AUGUST 2024',
  callHeadline: 'A call from the *“CBI”*.',
  callSub: 'The chairman of one of India’s largest textile groups is told he is a suspect in a money-laundering case.',
  courtHeadline: 'Then a *“Supreme Court”* hearing, on a Skype video call.',
  courtSub: 'An impersonator played the Chief Justice of India. A forged court order arrived on WhatsApp.',
  lossSub: 'moved to the fraudsters’ accounts in five instalments, 28–29 August 2024.',
  recovery: 'He went to the police on *30 August.*',
  caseSources: 'Case facts: Reuters · PTI (via ThePrint, Scroll) · The Tribune · Business Standard, Sep–Oct 2024',
  nationalSource: 'Source: MHA written reply, Rajya Sabha (Mar 2025), via Inc42',
  turn: 'What if he had',
};

const Sub: React.FC<{ at: number; children: React.ReactNode; size?: number; width?: number }> = ({ at, children, size = 42, width = 1200 }) => (
  <FadeIn at={at}>
    <div style={{ fontFamily: FONT, fontSize: size, fontWeight: 500, color: T.muted, lineHeight: 1.3, maxWidth: width }}>{children}</div>
  </FadeIn>
);

const Label: React.FC<{ at: number; text: string; color?: string }> = ({ at, text, color = T.accentText }) => (
  <FadeIn at={at} dy={8}>
    <div style={{ fontFamily: FONT, fontSize: 34, fontWeight: 800, letterSpacing: '0.14em', color }}>{text}</div>
  </FadeIn>
);

const OutFade: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [dur - 12, dur], [1, 0], clamp);
  const b = interpolate(f, [dur - 12, dur], [0, 6], clamp);
  // slow push-in across each beat (low-pressure rise), never perceptible as a "move", only as tension
  const push = interpolate(f, [0, dur], [1, 1.045], clamp);
  return <AbsoluteFill style={{ opacity: o, filter: b > 0.01 ? `blur(${b}px)` : undefined, transform: `scale(${push})` }}>{children}</AbsoluteFill>;
};

// ---- C1: the call (hand-built reconstruction: an incoming video-call card) ----
const CallCard: React.FC = () => {
  const f = useCurrentFrame();
  const inT = interpolate(f, [24, 44], [0, 1], { ...clamp, easing: ease(0, 0, 0.2, 1) });
  const rings = [0, 1, 2].map((i) => {
    const p = ((f + i * 18) % 54) / 54;
    return { s: 1 + p * 0.9, o: (1 - p) * 0.5 };
  });
  return (
    <div
      style={{
        position: 'absolute', left: 330, top: 320, width: 500, height: 480, borderRadius: 36,
        background: 'linear-gradient(180deg, #13213f, #0c1630)', border: `1.5px solid ${T.border}`,
        boxShadow: '0 40px 90px rgba(0,0,0,0.5)', opacity: inT, transform: `translateY(${(1 - inT) * 30}px)`,
        fontFamily: FONT, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60, boxSizing: 'border-box',
      }}
    >
      <div style={{ position: 'relative', width: 150, height: 150 }}>
        {rings.map((r, i) => (
          <div key={i} style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `3px solid ${T.scam}`, transform: `scale(${r.s})`, opacity: r.o }} />
        ))}
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: T.scamSoft, border: `2px solid ${T.scam}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 72, fontWeight: 800, color: T.scam }}>?</div>
      </div>
      <div style={{ marginTop: 52, fontSize: 30, fontWeight: 700, letterSpacing: '0.12em', color: T.muted }}>INCOMING VIDEO CALL</div>
      <div style={{ marginTop: 14, fontSize: 46, fontWeight: 800, color: T.text }}>“CBI Officer”</div>
      <div style={{ marginTop: 12, fontSize: 27, fontWeight: 700, color: T.accentText, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>Reconstruction · not real footage</div>
    </div>
  );
};

const C1: React.FC = () => {
  const f = useCurrentFrame();
  const d = COLD_OPEN_DEFAULTS.dateline;
  const typed = d.slice(0, Math.max(0, Math.min(d.length, Math.floor((f - 14) / 1))));
  return (
    <OutFade dur={SHOTS.call.duration}>
      <div style={{ position: 'absolute', left: 330, top: 210, fontFamily: MONO, fontSize: 38, fontWeight: 700, color: T.accentText, letterSpacing: '0.08em' }}>
        {typed}
        <span style={{ opacity: f % 12 < 6 ? 1 : 0 }}>▍</span>
      </div>
      <CallCard />
      <div style={{ position: 'absolute', left: 900, top: 370, width: 820 }}>
        <PressWords words={words(COLD_OPEN_DEFAULTS.callHeadline)} start={48} size={100} align="flex-start" maxWidth={820} />
        <div style={{ height: 40 }} />
        <Sub at={92} width={800}>{COLD_OPEN_DEFAULTS.callSub}</Sub>
      </div>
    </OutFade>
  );
};

// ---- C2: the fake court ----
const Stamp: React.FC<{ at: number; label: string }> = ({ at, label }) => {
  const f = useCurrentFrame();
  const chipT = interpolate(f, [at - 26, at - 12], [0, 1], { ...clamp, easing: ease(0, 0, 0.2, 1) });
  const s = interpolate(f, [at - 6, at], [1.7, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const settle = interpolate(f, [at, at + 6], [0.96, 1], { ...clamp, easing: ease(0.34, 1.4, 0.44, 1) });
  const so = interpolate(f, [at - 6, at - 3], [0, 1], clamp);
  const strike = interpolate(f, [at, at + 8], [0, 1], { ...clamp, easing: ease(0.3, 0, 0.2, 1) });
  return (
    <div style={{ position: 'relative', opacity: chipT, transform: `translateY(${(1 - chipT) * 20}px)` }}>
      <div style={{ fontFamily: FONT, fontSize: 40, fontWeight: 700, color: T.text, padding: '22px 34px', borderRadius: 999, background: T.surface2, border: `1.5px solid ${T.border}`, position: 'relative', whiteSpace: 'nowrap' }}>
        {label}
        <div style={{ position: 'absolute', left: 26, right: 26, top: '52%', height: 4, background: T.scam, transform: `scaleX(${strike})`, transformOrigin: '0 50%', borderRadius: 2 }} />
      </div>
      <div
        style={{
          position: 'absolute', right: -24, top: -34, fontFamily: FONT, fontSize: 34, fontWeight: 800, letterSpacing: '0.12em',
          color: T.scam, border: `4px solid ${T.scam}`, borderRadius: 10, padding: '2px 14px', background: 'rgba(58,22,32,0.92)',
          opacity: so, transform: `rotate(-8deg) scale(${f < at ? s : settle})`,
        }}
      >
        FAKE
      </div>
    </div>
  );
};

const C2: React.FC = () => (
  <OutFade dur={SHOTS.court.duration}>
    <div style={{ position: 'absolute', left: 300, top: 230, width: 1440 }}>
      <PressWords words={words(COLD_OPEN_DEFAULTS.courtHeadline)} start={2} size={84} align="flex-start" maxWidth={1440} />
      <div style={{ height: 36 }} />
      <Sub at={46} width={1300} size={40}>{COLD_OPEN_DEFAULTS.courtSub}</Sub>
    </div>
    <div style={{ position: 'absolute', left: 380, top: 690, display: 'flex', gap: 44 }}>
      <Stamp at={96} label="“CBI officers”" />
      <Stamp at={118} label="“Supreme Court hearing”" />
      <Stamp at={140} label="“Court order”" />
    </div>
  </OutFade>
);

// ---- C3: ₹7 crore ----
const C3: React.FC = () => {
  const f = useCurrentFrame();
  const pulse = interpolate(f, [14, 18, 24], [1, 1.03, 1], clamp);
  return (
    <OutFade dur={SHOTS.loss.duration}>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column' }}>
        <Label at={0} text="WHAT HE WAS MADE TO PAY" />
        <div style={{ transform: `scale(${pulse})`, marginTop: 10 }}>
          <PressWords words={[{ text: '₹7' }, { text: 'crore', accent: true }]} start={2} stagger={6} size={250} accent={T.scam} />
        </div>
        <div style={{ marginTop: 20 }}>
          <Sub at={34} size={44} width={1300}>
            <span style={{ display: 'block', textAlign: 'center' }}>{COLD_OPEN_DEFAULTS.lossSub}</span>
          </Sub>
        </div>
      </AbsoluteFill>
    </OutFade>
  );
};

// ---- C4: recovery ----
const Pill: React.FC<{ at: number; text: string; color: string }> = ({ at, text, color }) => (
  <FadeIn at={at}>
    <div style={{ fontFamily: FONT, fontSize: 46, fontWeight: 800, color, padding: '20px 38px', borderRadius: 999, border: `2px solid ${color}`, background: 'rgba(15,26,51,0.9)' }}>{text}</div>
  </FadeIn>
);
const C4: React.FC = () => (
  <OutFade dur={SHOTS.recovery.duration}>
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 60 }}>
      <PressWords words={words(COLD_OPEN_DEFAULTS.recovery)} start={0} size={96} maxWidth={1400} />
      <div style={{ display: 'flex', gap: 40 }}>
        <Pill at={40} text="≈ ₹5.25 crore recovered" color={T.safe} />
        <Pill at={52} text="2 arrested" color={T.accentText} />
      </div>
      <Sub at={70} size={40}>By then, the money had already moved.</Sub>
    </AbsoluteFill>
  </OutFade>
);

// ---- C5: odometer ₹1,936 crore (digit-roll card params: 0.85 rows/f, decel 16f + 6f bounce, 7f stagger) ----
const ROW = 230, DW = 140, FS = 210, SPIN = 0.85;
const DIG = [1, 9, 3, 6];
const posAt = (f: number, i: number) => {
  const d = DIG[i];
  const s = 20 + i * 7;
  const p0 = SPIN * s;
  const Tt = Math.ceil((p0 + 6 - d) / 10) * 10 + d;
  if (f < s) return SPIN * Math.max(f, 0);
  if (f < s + 16) return interpolate(f, [s, s + 16], [p0, Tt + 0.5], { ...clamp, easing: Easing.out(Easing.cubic) });
  if (f < s + 22) return interpolate(f, [s + 16, s + 22], [Tt + 0.5, Tt], { ...clamp, easing: Easing.out(Easing.cubic) });
  return Tt;
};
const Strip: React.FC<{ pos: number; color: string; opacity?: number; dy?: number }> = ({ pos, color, opacity = 1, dy = 0 }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: DW, transform: `translateY(${-(pos % 10) * ROW + dy}px)`, opacity }}>
    {Array.from({ length: 20 }).map((_, k) => (
      <div key={k} style={{ width: DW, height: ROW, lineHeight: `${ROW}px`, textAlign: 'center', fontSize: FS, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color }}>{k % 10}</div>
    ))}
  </div>
);
const Reel: React.FC<{ f: number; i: number; color: string }> = ({ f, i, color }) => {
  const pos = posAt(f, i);
  const gate = interpolate(Math.abs(pos - posAt(f - 1, i)), [0.06, 0.5], [0, 1], clamp);
  return (
    <div style={{ position: 'relative', width: DW, height: ROW, overflow: 'hidden' }}>
      {gate > 0.001 ? (<><Strip pos={pos} color={color} opacity={0.25 * gate} dy={ROW * 0.5} /><Strip pos={pos} color={color} opacity={0.12 * gate} dy={-ROW * 0.5} /></>) : null}
      <Strip pos={pos} color={color} />
    </div>
  );
};
const Glyph: React.FC<{ ch: string; color: string; size?: number; w?: number }> = ({ ch, color, size = FS, w }) => (
  <div style={{ width: w, height: ROW, lineHeight: `${ROW}px`, textAlign: 'center', fontSize: size, fontWeight: 800, color }}>{ch}</div>
);
const C5: React.FC = () => {
  const f = useCurrentFrame();
  const ink = interpolateColors(f, [63, 67, 71], [T.text, T.scam, T.text]);
  const pulse = interpolate(f, [63, 67, 71], [1, 1.035, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const inO = interpolate(f, [0, 10], [0, 1], clamp);
  return (
    <OutFade dur={SHOTS.national.duration}>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', opacity: inO }}>
        <Label at={0} text="HE IS NOT ALONE. IN 2024, INDIANS LOST" />
        <div style={{ display: 'flex', alignItems: 'center', fontFamily: FONT, marginTop: 24, transform: `scale(${pulse})` }}>
          <Glyph ch="₹" color={ink} w={150} />
          <Reel f={f} i={0} color={ink} />
          <Glyph ch="," color={ink} w={60} />
          <Reel f={f} i={1} color={ink} />
          <Reel f={f} i={2} color={ink} />
          <Reel f={f} i={3} color={ink} />
          <Glyph ch=" crore" color={T.scam} size={150} w={520} />
        </div>
        <div style={{ marginTop: 18 }}>
          <Sub at={66} size={42} width={1300}>
            <span style={{ display: 'block', textAlign: 'center' }}>to “digital arrest” scams alone, up from ₹91 crore in 2022.</span>
          </Sub>
        </div>
      </AbsoluteFill>
    </OutFade>
  );
};

// ---- Turn card ----
const Turn: React.FC = () => {
  const f = useCurrentFrame(); // local to turn shot
  const dur = SHOTS.turn.duration;
  const out = interpolate(f, [dur - 8, dur], [1, 0], clamp);
  const kStart = ROLL - SHOTS.turn.from - 6; // "Kavach?" presses as the world levels
  const k = interpolate(f, [kStart, kStart + 9], [0, 1], { ...clamp, easing: ease(0.2, 0.75, 0.3, 1) });
  const ul = interpolate(f, [kStart + 10, kStart + 28], [0, 1], { ...clamp, easing: ease(0.3, 0, 0.2, 1) });
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', opacity: out }}>
      <div style={{ display: 'flex', alignItems: 'baseline', columnGap: '0.26em' }}>
        <PressWords words={words(COLD_OPEN_DEFAULTS.turn)} start={0} size={132} maxWidth={1100} />
        <span style={{ width: 34 }} />
        <span style={{ fontFamily: FONT, fontSize: 132, fontWeight: 800, letterSpacing: '-0.02em', color: T.accent, display: 'inline-block', opacity: k, transform: `scale(${1.28 - 0.28 * k})`, filter: `blur(${(1 - k) * 7}px)` }}>
          Kavach?
        </span>
      </div>
      <div style={{ height: 8, width: 260, marginTop: 40, borderRadius: 4, background: T.accent, transform: `scaleX(${ul})` }} />
    </AbsoluteFill>
  );
};

/** Whole act 1 + turn: absolute frames 0 → SHOTS.turn end. */
export const ColdOpen: React.FC<{ creditsTop?: boolean }> = ({ creditsTop = false }) => {
  const f = useCurrentFrame();
  const driftT = Math.min(f, ROLL);
  const driftFade = interpolate(f, [ROLL, ROLL + 6], [1, 0], clamp);
  const driftRot = Math.sin(driftT * 0.035) * 0.8 * driftFade;
  const driftY = Math.sin(driftT * 0.05) * 2 * driftFade;
  const base =
    f < ROLL ? -10 : f < ROLL + 14
      ? interpolate(f, [ROLL, ROLL + 14], [-10, 1.2], { easing: Easing.out(Easing.cubic) })
      : interpolate(f, [ROLL + 14, LEVEL], [1.2, 0], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const scale = interpolate(f, [ROLL, LEVEL], [1.15, 1.08], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  // Pain act is cold and dim; the turn warms into the product's hero-bg.
  const warm = interpolate(f, [ROLL - 4, ROLL + 20], [0, 1], clamp);
  const open = interpolate(f, [0, 24], [0, 1], clamp);
  const srcO = interpolate(f, [30, 50, SHOTS.recovery.from + SHOTS.recovery.duration - 12, SHOTS.recovery.from + SHOTS.recovery.duration], [0, 1, 1, 0], clamp);
  const natO = interpolate(f, [SHOTS.national.from + 70, SHOTS.national.from + 84, SHOTS.national.from + SHOTS.national.duration - 12, SHOTS.national.from + SHOTS.national.duration], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: '#03060f', opacity: open }}>
      <AbsoluteFill style={{ background: 'radial-gradient(1500px 900px at 50% 45%, #0d1834 0%, #050a18 70%)', opacity: 1 - warm }} />
      <AbsoluteFill style={{ background: T.heroBg, opacity: warm }} />
      <AbsoluteFill style={{ background: `radial-gradient(900px 620px at ${interpolate(f, [0, ROLL], [18, 78], clamp)}% ${interpolate(f, [0, ROLL], [20, 34], clamp)}%, rgba(90,130,230,0.16), rgba(0,0,0,0) 70%)`, opacity: 1 - warm }} />
      <AbsoluteFill style={{ background: 'radial-gradient(1000px 520px at 50% 52%, rgba(255,90,80,0.22), rgba(0,0,0,0) 70%)', opacity: interpolate(f, [SHOTS.loss.from + 10, SHOTS.loss.from + 24, SHOTS.loss.from + SHOTS.loss.duration - 6, SHOTS.loss.from + SHOTS.loss.duration + 10], [0, 1, 1, 0], clamp) }} />
      <AbsoluteFill style={{ transform: `translateY(${driftY}px) rotate(${base + driftRot}deg) scale(${scale})`, transformOrigin: '50% 50%' }}>
        <Sequence from={SHOTS.call.from} durationInFrames={SHOTS.call.duration} layout="none"><C1 /></Sequence>
        <Sequence from={SHOTS.court.from} durationInFrames={SHOTS.court.duration} layout="none"><C2 /></Sequence>
        <Sequence from={SHOTS.loss.from} durationInFrames={SHOTS.loss.duration} layout="none"><C3 /></Sequence>
        <Sequence from={SHOTS.recovery.from} durationInFrames={SHOTS.recovery.duration} layout="none"><C4 /></Sequence>
        <Sequence from={SHOTS.national.from} durationInFrames={SHOTS.national.duration} layout="none"><C5 /></Sequence>
        <Sequence from={SHOTS.turn.from} durationInFrames={SHOTS.turn.duration} layout="none"><Turn /></Sequence>
      </AbsoluteFill>
      {/* level, untilted source credits (Q11 auxiliary ≥32px) */}
      <div style={{ position: 'absolute', left: 80, ...(creditsTop ? { top: 44 } : { bottom: 54 }), fontFamily: FONT, fontSize: 34, fontWeight: 600, color: '#c9d3ea', opacity: srcO }}>{COLD_OPEN_DEFAULTS.caseSources}</div>
      <div style={{ position: 'absolute', left: 80, ...(creditsTop ? { top: 44 } : { bottom: 54 }), fontFamily: FONT, fontSize: 34, fontWeight: 600, color: '#c9d3ea', opacity: natO }}>{COLD_OPEN_DEFAULTS.nationalSource}</div>
      <Vignette strength={0.7 - 0.25 * warm} />
      <Grain opacity={0.07 - 0.03 * warm} />
    </AbsoluteFill>
  );
};
