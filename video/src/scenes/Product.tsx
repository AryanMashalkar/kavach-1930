// Act 3: real Kavach screens (2x captures from the running app in demo mode).
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { PageCam, CamKey } from '../lib/PageCam';
import layout from '../layout.json';
import { clamp, ease, FadeIn, Grain, PressWords, Vignette, words } from '../components';
import { FONT, T } from '../theme';
import { SHOTS } from '../timeline';

const L = layout as unknown as Record<string, { pageH: number; boxes: Record<string, { x: number; y: number; w: number; h: number }> }>;
const PUSH = Easing.bezier(0.33, 0, 0.15, 1);
const k = (frame: number, cx: number, cy: number, zoom: number, rotX = 0, rotY = 0, rotZ = 0, persp = 1400): CamKey => ({ frame, cx, cy, zoom, rotX, rotY, rotZ, persp });

const ShotFade: React.FC<{ dur: number; inF?: number; outF?: number; children: React.ReactNode }> = ({ dur, inF = 8, outF = 8, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, inF, dur - outF, dur], [0, 1, 1, 0], clamp);
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

// ---------- P1 Live Call Guard: risk climbs (7 sampled real states, crossfaded) ----------
const GUARD_STEPS = 8; // 0–6 sampled live, 7 = final 86/100 state (composited onto the pre-alarm layout)
export const GuardClimb: React.FC = () => {
  const f = useCurrentFrame();
  const dur = SHOTS.guard.duration;
  const keys = [
    k(0, 960, 560, 1.0, 10), k(36, 960, 540, 1.0, 0),
    k(190, 650, 520, 1.6, 0), k(236, 650, 520, 1.62, 0),
    k(290, 1060, 545, 1.3, 0), k(360, 1060, 550, 1.3, 0),
    k(402, 680, 500, 1.6, 0), k(dur, 670, 500, 1.72, 0),
  ];
  return (
    <ShotFade dur={dur} outF={2}>
      {Array.from({ length: GUARD_STEPS }).map((_, i) => {
        const at = 20 + i * 52;
        const o = i === 0 ? 1 : interpolate(f, [at, at + 8], [0, 1], clamp);
        if (o <= 0) return null;
        return (
          <AbsoluteFill key={i} style={{ opacity: o }}>
            <PageCam src={i === 7 ? 'textures/guard-step-7c.png' : `textures/guard-step-${i}.png`} pageH={1080} keys={keys} ease={PUSH} />
          </AbsoluteFill>
        );
      })}
      <Vignette strength={0.45} />
    </ShotFade>
  );
};

// ---------- P2 Alarm: effects/slam-entrance-moves · score-slam (demos/ScoreSlam.tsx) ----------
const h = (n: number) => { const s = Math.sin(n * 127.3) * 43758.5453; return s - Math.floor(s); };
export const AlarmSlam: React.FC = () => {
  const frame = useCurrentFrame();
  const IMPACT = 14;
  const CX = 960, CY = 470, CW = 740, CH = 710, SC = 1.06;
  const slamScale = frame < IMPACT
    ? interpolate(frame, [8, IMPACT], [2.5, 0.97], { ...clamp, easing: Easing.in(Easing.quad) })
    : interpolate(frame, [IMPACT, 22], [0.97, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const slamRot = interpolate(frame, [8, IMPACT], [5, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  const slamY = interpolate(frame, [8, IMPACT], [-80, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  const cardOp = interpolate(frame, [8, 11], [0, 1], clamp);
  let sx = 0, sy = 0;
  if (frame >= IMPACT && frame < IMPACT + 5) {
    const amp = 18 * Math.exp(-(frame - IMPACT) * 0.9);
    sx = amp * (h(frame * 7 + 1) * 2 - 1); sy = amp * (h(frame * 13 + 2) * 2 - 1);
  }
  const ringT = interpolate(frame, [IMPACT, IMPACT + 14], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const ringD = interpolate(ringT, [0, 1], [60, 1100]);
  const ringLin = interpolate(frame, [IMPACT, IMPACT + 14], [0, 1], clamp);
  const ringOp = interpolate(ringLin, [0, 0.65, 1], [0.75, 0.55, 0]);
  const dustT = interpolate(frame, [IMPACT, IMPACT + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const dustLin = interpolate(frame, [IMPACT, IMPACT + 16], [0, 1], clamp);
  const redIn = interpolate(frame, [0, 10], [0, 1], clamp);
  const hold = interpolate(frame, [22, SHOTS.alarm.duration], [1, 1.04], clamp);
  // the alarm "breathes" like the app's flashing overlay (slow, not strobing)
  const breathe = 0.5 + 0.5 * Math.sin(Math.max(0, frame - 22) * 0.16);
  return (
    <AbsoluteFill style={{ background: T.bg, overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
        <Img src={staticFile('textures/guard-step-6.png')} style={{ position: 'absolute', width: 1920, height: 1080, filter: 'blur(8px)', opacity: 1 - redIn * 0.6 }} />
        <AbsoluteFill style={{ background: T.alarm, opacity: redIn * 0.94 }} />
        <AbsoluteFill style={{ background: 'radial-gradient(900px 640px at 50% 44%, rgba(255,120,100,0.35), rgba(0,0,0,0) 70%)', opacity: frame >= IMPACT ? 0.5 + 0.5 * breathe : 0 }} />
        {frame >= IMPACT && frame < IMPACT + 16 && Array.from({ length: 8 }).map((_, i) => {
          const ang = (i / 8) * Math.PI * 2 + (h(i + 3) - 0.5) * 0.7;
          const dist = 220 + h(i + 11) * 220;
          const size = 18 + h(i + 23) * 12;
          const s = size * (1 - 0.75 * dustLin);
          return <div key={i} style={{ position: 'absolute', left: CX + Math.cos(ang) * dist * dustT - s / 2, top: CY + CH * SC / 2 - 20 + Math.sin(ang) * dist * dustT + 90 * dustT * dustT - s / 2, width: s, height: s, background: '#fff', opacity: interpolate(dustLin, [0, 0.75, 1], [0.9, 0.7, 0]), borderRadius: 2 }} />;
        })}
        {frame >= IMPACT && frame < IMPACT + 14 ? (
          <div style={{ position: 'absolute', left: CX - ringD / 2, top: CY - ringD / 2, width: ringD, height: ringD, borderRadius: '50%', border: '6px solid #fff', opacity: ringOp, boxSizing: 'border-box' }} />
        ) : null}
        {frame >= 8 ? (
          <div style={{ position: 'absolute', left: CX - CW / 2, top: CY - CH / 2, width: CW, height: CH, opacity: cardOp, transform: `translateY(${slamY}px) rotate(${slamRot}deg) scale(${slamScale * SC * hold})` }}>
            <Img src={staticFile('textures/alarm-core.png')} style={{ width: CW, height: CH }} />
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- breathing title card (paper-title-card, reskinned to Kavach navy) ----------
export const TitleCard: React.FC<{ text: string; dur: number }> = ({ text, dur }) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [dur - 8, dur], [1, 0], clamp);
  const ul = interpolate(f, [16, 34], [0, 1], { ...clamp, easing: ease(0.3, 0, 0.2, 1) });
  return (
    <AbsoluteFill style={{ background: T.heroBg, justifyContent: 'center', alignItems: 'center', flexDirection: 'column', opacity: out }}>
      <PressWords words={words(text)} size={116} />
      <div style={{ height: 8, width: 220, marginTop: 38, borderRadius: 4, background: T.accent, transform: `scaleX(${ul})` }} />
      <Grain opacity={0.04} />
    </AbsoluteFill>
  );
};

// ---------- P3a Decoy chat ----------
export const DecoyChat: React.FC = () => {
  const dur = SHOTS.decoyChat.duration;
  return (
    <ShotFade dur={dur} outF={6}>
      <PageCam src="textures/decoy-mid.png" pageH={1080} ease={PUSH} keys={[k(0, 760, 560, 1.45, 6), k(40, 760, 600, 1.6, 0), k(dur, 790, 690, 1.68, 0)]} />
      <Vignette strength={0.45} />
    </ShotFade>
  );
};

// ---------- P3b Intel extracted: opening/spotlight-hero-card (demos/SpotlightHeroCard.tsx) ----------
export const DecoyIntel: React.FC = () => {
  const frame = useCurrentFrame();
  const dur = SHOTS.decoyIntel.duration;
  const P = L.decoy;
  const CARD = P.boxes['intel-panel'];
  const MCX = CARD.x + CARD.w / 2, MCY = CARD.y + CARD.h / 2, R = 18;
  const keys = [
    k(0, 960, 700, 0.86, 0, 0, 0, 1200), k(32, 960, 700, 0.86, 0, 0, 0, 1200),
    k(48, MCX - 70, MCY, 1.3, 6, 24, 1.5, 1200), k(138, MCX - 70, MCY, 1.32, 6, 24, 1.5, 1200),
    k(176, MCX - 10, CARD.y + 320, 1.85, 0, 4, 0, 1200), k(dur, MCX - 10, CARD.y + 320, 1.92, 0, 2, 0, 1200),
  ];
  const macroIn = interpolate(frame, [0, 8], [0, 1], { ...clamp, easing: ease(0.3, 0, 0.2, 1) });
  const spotE = Easing.bezier(0.4, 0, 0.3, 1);
  // straight-on view: card centre sits at ((MCX-960)*0.86+960, (MCY-700)*0.86+540) = (1240, 551) → (64.6%, 51%)
  const spotX = interpolate(frame, [4, 8, 16, 22, 28, 48], [30, 30, 48, 40, 64.6, 58], { ...clamp, easing: spotE });
  const spotY = interpolate(frame, [4, 8, 16, 22, 28, 48], [32, 32, 46, 62, 51, 50], { ...clamp, easing: spotE });
  const spotOn = interpolate(frame, [2, 10], [0, 1], clamp);
  const poolBase = interpolate(frame, [22, 32, 48], [620, 420, 400], { ...clamp, easing: spotE });
  const pp = interpolate(frame, [32, 36, 41], [0, 0.06, 0], clamp);
  const vign = interpolate(frame, [22, 32, 48], [0.3, 0.55, 0.62], clamp);
  const rise = interpolate(frame, [48, 58], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 1.25, 0.3, 1) });
  const reseat = interpolate(frame, [112, 130], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.3, 1.05) });
  const lift = rise * (1 - reseat);
  const bob = Math.sin(((frame - 58) / 40) * Math.PI * 2) * 4 * lift;
  const z = 110 * lift + bob;
  const press = interpolate(frame, [126, 129, 130], [1, 0.997, 1], clamp);
  const shadow = `0 ${8 * lift}px ${10 + 12 * lift}px rgba(0,0,0,${0.35 * lift}), 0 ${46 * lift}px ${90 * lift}px rgba(0,0,0,${0.45 * lift})`;
  const slotVis = Math.min(1, rise * 2) * (1 - reseat);
  const landPulse = interpolate(frame, [126, 130, 134], [0, 1, 0], clamp);
  const slotEdge = Math.min(1, 0.4 * (1 - reseat)) + landPulse * 0.6;
  const b1 = interpolate(frame, [60, 74], [0, 1], clamp);
  const b1On = frame >= 59 && frame <= 75;
  const b2 = interpolate(frame, [80, 100], [0, 1], { ...clamp, easing: Easing.bezier(0.4, 0, 0.4, 1) });
  const b2On = frame >= 79 && frame <= 101;
  const trail = interpolate(frame, [100, 112], [0.35, 0], clamp);
  const bw = CARD.w + 6, bh = CARD.h + 6;
  const noteIn = interpolate(frame, [60, 70], [0, 1], { ...clamp, easing: ease(0.2, 0.75, 0.3, 1) });
  const noteOut = interpolate(frame, [116, 126], [1, 0], clamp);
  const noteVis = noteIn * noteOut;
  const noteZ = 92 + Math.sin(((frame - 60) / 44) * Math.PI * 2) * 3;
  const hl = interpolate(frame, [74, 86], [0, 1], { ...clamp, easing: ease(0.3, 0, 0.2, 1) });
  return (
    <ShotFade dur={dur} inF={1} outF={8}>
      <AbsoluteFill style={{ opacity: macroIn }}>
        <PageCam src="textures/decoy.png" pageH={P.pageH} keys={keys} ease={Easing.bezier(0.35, 0, 0.2, 1)}>
          <div style={{ transformStyle: 'preserve-3d' }}>
            {slotVis > 0.02 ? (
              <div style={{ position: 'absolute', left: CARD.x - 2, top: CARD.y - 2, width: CARD.w + 4, height: CARD.h + 4, background: T.surface, borderRadius: R, opacity: slotVis, boxShadow: `inset 0 0 26px rgba(255,153,51,${0.14 * slotEdge})` }}>
                <div style={{ position: 'absolute', inset: 0, borderRadius: R, border: `1.5px solid ${T.accent}`, opacity: slotEdge }} />
              </div>
            ) : null}
            <div style={{ position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, transform: `translateZ(${z}px) scale(${press})`, transformStyle: 'preserve-3d' }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: R, overflow: 'hidden', boxShadow: frame >= 130 ? 'none' : shadow }}>
                <Img src={staticFile('textures/intel-panel.png')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg, rgba(255,255,255,0.10), transparent 40%)', opacity: lift }} />
              </div>
              <div style={{ position: 'absolute', inset: 0, borderRadius: R, boxShadow: `inset 0 0 0 1px rgba(255,214,170,${0.6 * lift})` }} />
              {(b1On || b2On) && lift > 0.4 ? (
                <svg width={bw} height={bh} viewBox={`0 0 ${bw} ${bh}`} style={{ position: 'absolute', left: -3, top: -3, overflow: 'visible', opacity: b1On ? 1 : 0.62, filter: `drop-shadow(0 0 6px ${T.accent}) drop-shadow(0 0 18px rgba(255,200,140,0.55))` }}>
                  <rect x={2} y={2} width={bw - 4} height={bh - 4} rx={R} fill="none" stroke={T.accent} strokeWidth={b1On ? 5 : 3.5} strokeLinecap="round" pathLength={1} strokeDasharray="0.14 1" strokeDashoffset={-(b1On ? b1 : b2)} />
                  <rect x={2} y={2} width={bw - 4} height={bh - 4} rx={R} fill="none" stroke="rgba(255,240,220,0.98)" strokeWidth={b1On ? 2.5 : 1.75} strokeLinecap="round" pathLength={1} strokeDasharray="0.14 1" strokeDashoffset={-(b1On ? b1 : b2)} />
                </svg>
              ) : null}
              {trail > 0.01 ? <div style={{ position: 'absolute', inset: -3, borderRadius: R + 3, border: `1.5px solid ${T.accent}`, opacity: trail }} /> : null}
            </div>
          </div>
          {frame >= 60 && frame <= 130 ? (
            <div style={{ position: 'absolute', left: CARD.x - 430, top: MCY - 130, width: 390, padding: '18px 22px', borderRadius: 16, background: 'rgba(8,15,32,0.88)', border: `1px solid ${T.border}`, transform: `translateZ(${noteZ}px) translateY(${(1 - noteIn) * 26}px)`, opacity: noteVis, filter: `blur(${(1 - noteIn) * 4}px)`, fontFamily: FONT }}>
              <div style={{ fontSize: 50, fontWeight: 800, color: T.text, lineHeight: 1.15, letterSpacing: '-0.015em' }}>The scammer’s details,</div>
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <div style={{ position: 'absolute', left: -6, top: '14%', bottom: '4%', width: `calc(${hl} * (100% + 12px))`, background: T.accent, borderRadius: 6 }} />
                <div style={{ position: 'relative', fontSize: 50, fontWeight: 800, color: hl > 0.5 ? T.accentInk : T.text, lineHeight: 1.15 }}>extracted.</div>
              </div>
            </div>
          ) : null}
        </PageCam>
        <AbsoluteFill style={{ background: `radial-gradient(${poolBase * (1 + pp)}px ${poolBase * 0.8 * (1 + pp)}px at ${spotX}% ${spotY}%, rgba(255,214,160,0.16), rgba(255,214,160,0.04) 45%, rgba(2,5,14,${vign * spotOn * (1 - interpolate(frame, [130, 170], [0, 0.7], clamp))}) 100%)`, opacity: spotOn }} />
      </AbsoluteFill>
    </ShotFade>
  );
};

// ---------- P4a QR scan: effects/scan-bracket-sweep (demos/ScanBracketSweep.tsx) ----------
// Re-derived for a 595×348 doc: line 5px, trail 164px, bracket arm 68 (< short edge/4), 16px inward drop.
export const QrScan: React.FC = () => {
  const frame = useCurrentFrame();
  const dur = SHOTS.qrScan.duration;
  const t = Math.min(1, frame / 150);
  const seg = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
  const inOutSin = (x: number) => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, x))) / 2;
  const DW = 595, DH = 348, INK = T.accent;
  const dp = outCubic(seg(0, 0.11));
  const sp = seg(0.17, 0.95);
  const raw = sp * 5;
  const pi = Math.min(4, Math.floor(raw));
  const local = Math.min(1, Math.max(0, (raw - pi) / 0.88));
  const dir = pi % 2 === 0 ? 1 : -1;
  const y = dir > 0 ? inOutSin(local) * DH : DH - inOutSin(local) * DH;
  const clipOp = seg(0.16, 0.2) * (1 - seg(0.93, 0.99));
  const bp = outCubic(seg(0.08, 0.17));
  const CS = 68, CB = `5px solid ${INK}`;
  const corners: { pos: React.CSSProperties; dx: number; dy: number }[] = [
    { pos: { left: -14, top: -14, borderLeft: CB, borderTop: CB }, dx: 1, dy: 1 },
    { pos: { right: -14, top: -14, borderRight: CB, borderTop: CB }, dx: -1, dy: 1 },
    { pos: { right: -14, bottom: -14, borderRight: CB, borderBottom: CB }, dx: -1, dy: -1 },
    { pos: { left: -14, bottom: -14, borderLeft: CB, borderBottom: CB }, dx: 1, dy: -1 },
  ];
  const lbl = interpolate(frame, [30, 44], [0, 1], clamp);
  return (
    <ShotFade dur={dur} outF={6}>
      <AbsoluteFill style={{ background: T.heroBg }} />
      <div style={{ position: 'absolute', left: 960 - DW / 2, top: 470 - DH / 2, width: DW, height: DH }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', transform: `scale(${0.86 + 0.14 * dp})`, opacity: Math.min(1, dp * 3), boxShadow: '0 30px 80px rgba(0,0,0,0.5)' }}>
          <Img src={staticFile('textures/qr-sample-card.png')} style={{ width: DW, height: DH }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', opacity: clipOp }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0, transform: `translateY(${y.toFixed(2)}px)` }}>
            <div style={{ position: 'absolute', left: 0, right: 0, height: 164, top: dir > 0 ? -164 : 5, background: dir > 0 ? 'linear-gradient(180deg,rgba(255,153,51,0),rgba(255,153,51,.38))' : 'linear-gradient(180deg,rgba(255,153,51,.38),rgba(255,153,51,0))' }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 5, background: INK }} />
          </div>
        </div>
        {corners.map((c, i) => (
          <div key={i} style={{ position: 'absolute', width: CS, height: CS, ...c.pos, opacity: bp, transform: `translate(${(1 - bp) * -16 * c.dx}px, ${(1 - bp) * -16 * c.dy}px)` }} />
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 760, textAlign: 'center', fontFamily: FONT, opacity: lbl }}>
        <div style={{ fontSize: 58, fontWeight: 800, color: T.text }}>“Scan this to receive your refund.”</div>
        <div style={{ marginTop: 14, fontSize: 36, fontWeight: 600, color: T.muted }}>QR / UPI Scanner reads the payment intent first. Sample code, fictional.</div>
      </div>
      <Grain opacity={0.04} />
    </ShotFade>
  );
};

// ---------- P4b QR verdict ----------
export const QrResult: React.FC = () => {
  const dur = SHOTS.qrResult.duration;
  return (
    <ShotFade dur={dur} inF={4}>
      <PageCam src="textures/qr.png" pageH={L.qr.pageH} ease={PUSH} keys={[k(0, 960, 760, 1.05, 12), k(30, 948, 850, 1.5, 0), k(dur, 948, 850, 1.56, 0)]} />
      <Vignette strength={0.4} />
    </ShotFade>
  );
};

// ---------- P5 Link X-ray ----------
export const Xray: React.FC = () => {
  const f = useCurrentFrame();
  const dur = SHOTS.xray.duration;
  const P = L.xray;
  const rd = P.boxes['xray-rdap'];
  const ring = interpolate(f, [176, 190], [0, 1], { ...clamp, easing: ease(0, 0, 0.2, 1) });
  return (
    <ShotFade dur={dur}>
      <PageCam src="textures/xray.png" pageH={P.pageH} ease={PUSH} keys={[k(0, 960, 720, 1.2, 10), k(30, 960, 760, 1.32, 0), k(118, 960, 790, 1.36, 0), k(170, 960, 1925, 1.4, 0), k(dur, 900, 1960, 1.5, 0)]}>
        <div style={{ position: 'absolute', left: rd.x - 8, top: rd.y - 8, width: rd.w + 16, height: rd.h + 16, borderRadius: 16, border: `3px solid ${T.accent}`, opacity: ring, transform: `scale(${1.06 - 0.06 * ring})`, boxShadow: `0 0 24px rgba(255,153,51,${0.35 * ring})` }} />
      </PageCam>
      <Vignette strength={0.4} />
    </ShotFade>
  );
};

// ---------- P6 Console: fraud-ring graph + STIX ----------
export const Console: React.FC = () => {
  const f = useCurrentFrame();
  const dur = SHOTS.console.duration;
  const P = L.console;
  const sx = P.boxes['export-stix'];
  const pulse = interpolate(f, [246, 252, 270], [0, 1, 0], clamp);
  return (
    <ShotFade dur={dur}>
      <PageCam src="textures/console.png" pageH={P.pageH} ease={PUSH} keys={[k(0, 960, 700, 0.95, 30, 0, 0, 1400), k(64, 960, 760, 1.28, 0), k(210, 960, 760, 1.36, 0), k(250, 760, 1560, 1.3, 0), k(dur, 780, 1560, 1.36, 0)]}>
        <div style={{ position: 'absolute', left: sx.x - 6, top: sx.y - 6, width: sx.w + 12, height: sx.h + 12, borderRadius: 14, border: `3px solid ${T.accent}`, opacity: interpolate(f, [240, 252], [0, 1], clamp), boxShadow: `0 0 ${10 + 30 * pulse}px rgba(255,153,51,${0.3 + 0.4 * pulse})` }} />
      </PageCam>
      <Vignette strength={0.4} />
    </ShotFade>
  );
};

// ---------- P7 Proof: /business unit economics, whip to /security OWASP LLM (sequential, readable) ----------
const Tag: React.FC<{ text: string; at: number }> = ({ text, at }) => (
  <div style={{ position: 'absolute', left: 110, top: 80 }}>
    <FadeIn at={at}>
      <div style={{ fontFamily: FONT, fontSize: 36, fontWeight: 800, letterSpacing: '0.12em', color: T.accentText, background: 'rgba(8,15,32,0.9)', padding: '10px 22px', borderRadius: 12, border: `1px solid ${T.border}` }}>{text}</div>
    </FadeIn>
  </div>
);
export const PROOF_SPLIT = 112;
export const Proof: React.FC = () => {
  const f = useCurrentFrame();
  const dur = SHOTS.proof.duration;
  const W = PROOF_SPLIT;
  const whip = interpolate(f, [W - 6, W + 6], [0, 1], { ...clamp, easing: ease(0.6, 0, 0.4, 1) });
  const blurA = interpolate(f, [W - 6, W], [0, 18], clamp);
  const blurB = interpolate(f, [W, W + 8], [18, 0], clamp);
  return (
    <ShotFade dur={dur} inF={6}>
      <AbsoluteFill style={{ background: T.bg }} />
      {f < W + 6 ? (
        <AbsoluteFill style={{ transform: `translateX(${-whip * 1920}px)`, filter: blurA > 0.1 ? `blur(${blurA}px)` : undefined }}>
          <PageCam src="textures/business.png" pageH={L.business.pageH} ease={PUSH} keys={[k(0, 960, 2150, 1.45, 8), k(26, 960, 2190, 1.6, 0), k(W, 960, 2196, 1.66, 0)]} />
          <Tag text="/BUSINESS · B2B API" at={8} />
        </AbsoluteFill>
      ) : null}
      {f >= W - 6 ? (
        <AbsoluteFill style={{ transform: `translateX(${(1 - whip) * 1920}px)`, filter: blurB > 0.1 ? `blur(${blurB}px)` : undefined }}>
          <PageCam src="textures/security.png" pageH={L.security.pageH} ease={PUSH} keys={[k(W, 960, 1160, 1.42, 0), k(dur, 960, 1200, 1.5, 0)]} frame={f} />
          <Tag text="/SECURITY · OWASP LLM TOP 10" at={W + 6} />
        </AbsoluteFill>
      ) : null}
      <Vignette strength={0.38} />
    </ShotFade>
  );
};
