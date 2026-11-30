// Act 4: outro/outro-group-photo-launch (demos/OutroGroupPhotoLaunch.tsx), reskinned:
// one representative element per feature flies in around the Kavach-1930 wordmark,
// crane-in camera, stage light, saffron dust, sign-off hold ≥ 30f.
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { PageCam } from '../lib/PageCam';
import layout from '../layout.json';
import { clamp, Shield } from '../components';
import { FONT, T } from '../theme';
import { SHOTS } from '../timeline';

export const OUTRO_DEFAULTS = {
  tagline: 'Hang up. Report. Recover.',
  helpline: 'Helpline 1930 · cybercrime.gov.in',
  event: 'BUILD 2036 · Frontier 03: Digital Infrastructure',
};

const FLY = Easing.bezier(0.34, 1.4, 0.44, 1);
const CRANE = Easing.bezier(0.3, 0, 0.2, 1);
type El = { key: string; file: string; w: number; h: number; cx: number; cy: number; scale: number; rot: number; dx: number; dy: number; r: number; cue: number };
const ELS: El[] = [
  { key: 'alarm', file: 'alarm-core.png', w: 740, h: 710, cx: 230, cy: 260, scale: 0.34, rot: -5, dx: -520, dy: 0, r: 20, cue: 4 },
  { key: 'intel', file: 'intel-panel.png', w: 340, h: 673, cx: 1680, cy: 330, scale: 0.5, rot: 4, dx: 520, dy: 0, r: 18, cue: 7 },
  { key: 'chain', file: 'xray-chain.png', w: 694, h: 123, cx: 960, cy: 120, scale: 0.62, rot: -1.5, dx: 0, dy: -260, r: 12, cue: 10 },
  { key: 'graph', file: 'campaign-graph.png', w: 974, h: 633, cx: 1600, cy: 840, scale: 0.36, rot: -3, dx: 450, dy: 260, r: 16, cue: 13 },
  { key: 'qr', file: 'qr-sample-card.png', w: 229, h: 134, cx: 320, cy: 820, scale: 1.25, rot: 3, dx: -420, dy: 300, r: 14, cue: 16 },
  { key: 'stix', file: 'campaign-card.png', w: 490, h: 264, cx: 960, cy: 985, scale: 0.42, rot: 2, dx: 0, dy: 320, r: 14, cue: 19 },
];
const DUST = Array.from({ length: 20 }, (_, i) => ({
  x: (i * 439 + 137) % 1920, y0: (i * 613 + 271) % 1080, rise: 0.3 + (i % 5) * 0.11,
  amp: 9 + (i % 4) * 5, fr: 0.022 + (i % 3) * 0.008, ph: (i * 0.83) % (Math.PI * 2), size: 2 + (i % 3) * 0.5, op: 0.15 + ((i * 7) % 5) * 0.05,
}));
const LETTERS = 'Kavach-1930'.split('');

export const Outro: React.FC<{ dur?: number }> = ({ dur = SHOTS.outro.duration }) => {
  const frame = useCurrentFrame();
  const blur = interpolate(frame, [0, 24], [0, 14], { ...clamp, easing: Easing.bezier(0.4, 0, 0.4, 1) });
  const rule = interpolate(frame, [58, 70], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0, 0.2, 1) });
  const tag = interpolate(frame, [68, 80], [0, 1], clamp);
  const help = interpolate(frame, [76, 88], [0, 1], clamp);
  const fadeOut = interpolate(frame, [dur - 12, dur], [1, 0], clamp);
  const recede = interpolate(frame, [42, 50], [0, 1], clamp);
  const craneT = interpolate(frame, [0, 40], [0, 1], { ...clamp, easing: CRANE });
  const pushT = interpolate(frame, [40, dur], [0, 1], clamp);
  const camScale = 1.06 - 0.06 * craneT + 0.035 * pushT;
  const camTilt = 4 * (1 - craneT);
  const sweepX = interpolate(frame, [2, 14], [-700, 2020], { ...clamp, easing: Easing.bezier(0.4, 0, 0.6, 1) });
  const sweepO = interpolate(frame, [2, 5, 11, 14], [0, 0.12, 0.12, 0], clamp);
  const stage = interpolate(frame, [42, 50, 58], [0, 0.5, 0.28], clamp);
  const ruleExt = interpolate(frame, [58, 66], [0, 1], { ...clamp, easing: Easing.bezier(0.3, 0, 0.2, 1) });
  const ruleExtFade = interpolate(frame, [66, 72], [1, 0], clamp);
  const spacing = interpolate(frame, [62, 66], [-0.02, -0.005], { ...clamp, easing: Easing.bezier(0.3, 0, 0.2, 1) });
  const shieldT = interpolate(frame, [36, 46], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.75, 0.3, 1) });
  return (
    <AbsoluteFill style={{ opacity: fadeOut, background: T.bg }}>
      <AbsoluteFill style={{ transform: `perspective(1400px) rotateX(${camTilt}deg) scale(${camScale})`, transformOrigin: '50% 45%' }}>
        <PageCam src="textures/home.png" pageH={(layout as { home: { pageH: number } }).home.pageH} keys={[{ frame: 0, cx: 960, cy: 540, zoom: 0.8 }]} blur={blur} />
        <AbsoluteFill style={{ background: 'radial-gradient(1200px 800px at 50% 48%, rgba(8,15,32,0.88), rgba(8,15,32,0.7) 60%, rgba(8,15,32,0.55))' }} />
        <AbsoluteFill>
          {ELS.map((el) => {
            if (frame < el.cue) return null;
            const t = interpolate(frame, [el.cue, el.cue + 12], [0, 1], { ...clamp, easing: FLY });
            const op = interpolate(frame, [el.cue, el.cue + 3], [0, 1], clamp);
            const x = el.dx * (1 - t), y = el.dy * (1 - t);
            const rot = el.rot * (2 - t);
            const sc = el.scale * (1.12 - 0.12 * t);
            const air = Math.max(0, 1 - t);
            const linT = interpolate(frame, [el.cue, el.cue + 12], [0, 1], clamp);
            const glow = interpolate(frame, [el.cue + 12, el.cue + 18], [0.35, 0], clamp);
            const showGlow = frame >= el.cue + 12 && frame < el.cue + 18;
            const gr = el.w * el.scale * 0.5;
            const box: React.CSSProperties = { position: 'absolute', left: el.cx - el.w / 2, top: el.cy - el.h / 2, width: el.w, height: el.h, transformOrigin: 'center center', borderRadius: el.r, overflow: 'hidden' };
            return (
              <div key={el.key}>
                {linT > 0.05 && linT < 0.95 ? (
                  <div style={{ ...box, transform: `translate(${x + el.dx * 0.08}px, ${y + el.dy * 0.08}px) rotate(${rot}deg) scale(${sc})`, opacity: 0.2 * (1 - linT), filter: 'blur(8px)' }}>
                    <Img src={staticFile(`textures/${el.file}`)} style={{ width: el.w, height: el.h }} />
                  </div>
                ) : null}
                <div style={{ ...box, transform: `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${sc})`, opacity: op * (1 - 0.18 * recede), filter: `saturate(${1 - 0.1 * recede})`, boxShadow: `0 ${10 + 26 * air}px ${24 + 46 * air}px rgba(0,0,0,${0.4 + 0.15 * air}), 0 0 0 1.5px ${T.border}` }}>
                  <Img src={staticFile(`textures/${el.file}`)} style={{ width: el.w, height: el.h }} />
                </div>
                {showGlow ? <div style={{ position: 'absolute', left: el.cx - gr, top: el.cy - gr, width: gr * 2, height: gr * 2, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,153,51,0.8), rgba(255,153,51,0) 70%)', opacity: glow, mixBlendMode: 'screen' }} /> : null}
              </div>
            );
          })}
        </AbsoluteFill>
      </AbsoluteFill>
      <AbsoluteFill>
        {DUST.map((d, i) => (
          <div key={i} style={{ position: 'absolute', left: d.x + Math.sin(frame * d.fr + d.ph) * d.amp, top: (((d.y0 - frame * d.rise) % 1080) + 1080) % 1080, width: d.size, height: d.size, borderRadius: '50%', background: '#ffc98a', opacity: d.op }} />
        ))}
      </AbsoluteFill>
      {sweepO > 0 ? (
        <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: sweepX - 300, width: 600, background: 'linear-gradient(90deg, rgba(255,220,180,0), rgba(255,220,180,1) 50%, rgba(255,220,180,0))', opacity: sweepO }} />
        </AbsoluteFill>
      ) : null}
      {stage > 0 ? <AbsoluteFill style={{ background: 'radial-gradient(760px 380px at 960px 470px, rgba(255,170,90,0.42), rgba(255,153,51,0.12) 55%, rgba(255,153,51,0) 75%)', opacity: stage }} /> : null}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', fontFamily: FONT }}>
        <div style={{ textAlign: 'center', marginTop: -60, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
            <div style={{ opacity: shieldT, transform: `scale(${1.35 - 0.35 * shieldT})`, filter: `blur(${(1 - shieldT) * 8}px)` }}><Shield size={130} /></div>
            <div style={{ fontSize: 150, fontWeight: 800, letterSpacing: `${spacing}em`, display: 'flex', color: T.text }}>
              {LETTERS.map((ch, i) => {
                const d = Math.round(42 + i * 1.8);
                const t = interpolate(frame, [d, d + 8], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.75, 0.3, 1) });
                return <span key={i} style={{ opacity: t, transform: `translateY(${(1 - t) * 28}px) scale(${1.35 - 0.35 * t})`, filter: `blur(${(1 - t) * 8}px)`, display: 'inline-block', color: i >= 6 ? T.accent : T.text }}>{ch}</span>;
              })}
            </div>
          </div>
          <div style={{ position: 'relative', height: 6, width: 760, marginTop: 26 }}>
            <div style={{ position: 'absolute', inset: 0, background: T.accent, borderRadius: 3, transform: `scaleX(${rule})` }} />
            <div style={{ position: 'absolute', top: 2, height: 2, right: '100%', width: 190 * ruleExt, background: T.accent, opacity: ruleExtFade }} />
            <div style={{ position: 'absolute', top: 2, height: 2, left: '100%', width: 190 * ruleExt, background: T.accent, opacity: ruleExtFade }} />
          </div>
          <div style={{ marginTop: 34, fontSize: 70, fontWeight: 800, color: T.text, opacity: tag, transform: `translateY(${(1 - tag) * 12}px)`, letterSpacing: '-0.01em' }}>{OUTRO_DEFAULTS.tagline}</div>
          <div style={{ marginTop: 18, fontSize: 48, fontWeight: 700, color: T.accentText, opacity: help }}>{OUTRO_DEFAULTS.helpline}</div>
          <div style={{ marginTop: 18, fontSize: 34, fontWeight: 600, color: T.muted, opacity: help, letterSpacing: '0.04em' }}>{OUTRO_DEFAULTS.event}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
