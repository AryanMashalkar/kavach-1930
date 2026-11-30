import React from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, interpolate, Sequence, staticFile } from 'remotion';
import { ColdOpen } from './scenes/ColdOpen';
import { AlarmSlam, Console, DecoyChat, DecoyIntel, GuardClimb, Proof, QrResult, QrScan, TitleCard, Xray } from './scenes/Product';
import { Outro } from './scenes/Outro';
import { LowerThird } from './components';
import { T } from './theme';
import { B0, BGM_TRIM_F, CAPTIONS, OUTPUT_AUDIO_OFFSET_F, SFX, SHOTS, TOTAL } from './timeline';
import { BGM_DUCK, CUES, SFX_DUCK, speechAmount, VO, VO_GAIN, VO_TOTAL } from './vo';
import { Subtitle } from './components';

// Fonts: the product's own Manrope + Noto Sans Devanagari (copied from the app's @fontsource packages).
const FONT_FILES: [string, string, string][] = [
  ['Manrope Variable', 'fonts/manrope-latin-wght-normal.woff2', '200 800'],
  ['Noto Sans Devanagari Variable', 'fonts/noto-sans-devanagari-devanagari-wght-normal.woff2', '100 900'],
];
const useFonts = () => {
  const [handle] = React.useState(() => delayRender('kavach-fonts', { timeoutInMilliseconds: 60000 }));
  React.useEffect(() => {
    let done = false;
    const finish = () => { if (!done) { done = true; continueRender(handle); } };
    const faces = FONT_FILES.map(([fam, file, weight]) => new FontFace(fam, `url(${staticFile(file)}) format("woff2")`, { weight }));
    Promise.all(faces.map((f) => f.load().then((ff) => { document.fonts.add(ff); })))
      .then(finish, finish);
    const t = setTimeout(finish, 15000);
    return () => clearTimeout(t);
  }, [handle]);
};

export const CARD2_TEXT = 'Scam on WhatsApp? Kavach helps you *fight back.*';
export const sfxDuration = (s: { dur?: number }) => s.dur ?? 90;
const BGM_FROM = Math.round(B0 - OUTPUT_AUDIO_OFFSET_F);
// Master levels: +3.2 dB over v1 (review item 9), checked for peak ≤ -1 dBFS on the render.
export const BGM_VOL = 0.52;
export const SFX_GAIN = 1.2;

export const Main: React.FC<{ bgm?: boolean; vo?: boolean }> = ({ bgm = true, vo = false }) => {
  useFonts();
  const total = vo ? VO_TOTAL : TOTAL;
  const duck = (absF: number, depth: number) => (vo ? 1 - (1 - depth) * speechAmount(absF) : 1);
  return (
  <AbsoluteFill style={{ background: T.bg }}>
    <Sequence from={0} durationInFrames={SHOTS.turn.from + SHOTS.turn.duration}><ColdOpen creditsTop={vo} /></Sequence>
    <Sequence from={SHOTS.guard.from} durationInFrames={SHOTS.guard.duration}><GuardClimb /></Sequence>
    <Sequence from={SHOTS.alarm.from} durationInFrames={SHOTS.alarm.duration}><AlarmSlam /></Sequence>
    <Sequence from={SHOTS.card2.from} durationInFrames={SHOTS.card2.duration}><TitleCard text={CARD2_TEXT} dur={SHOTS.card2.duration} /></Sequence>
    <Sequence from={SHOTS.decoyChat.from} durationInFrames={SHOTS.decoyChat.duration}><DecoyChat /></Sequence>
    <Sequence from={SHOTS.decoyIntel.from} durationInFrames={SHOTS.decoyIntel.duration}><DecoyIntel /></Sequence>
    <Sequence from={SHOTS.qrScan.from} durationInFrames={SHOTS.qrScan.duration}><QrScan /></Sequence>
    <Sequence from={SHOTS.qrResult.from} durationInFrames={SHOTS.qrResult.duration}><QrResult /></Sequence>
    <Sequence from={SHOTS.xray.from} durationInFrames={SHOTS.xray.duration}><Xray /></Sequence>
    <Sequence from={SHOTS.console.from} durationInFrames={SHOTS.console.duration}><Console /></Sequence>
    <Sequence from={SHOTS.proof.from} durationInFrames={SHOTS.proof.duration}><Proof /></Sequence>
    <Sequence from={SHOTS.outro.from} durationInFrames={total - SHOTS.outro.from}><Outro dur={total - SHOTS.outro.from} /></Sequence>

    {vo ? CUES.map((c, i) => (
      <Sequence key={`cue${i}`} from={c.from} durationInFrames={c.to - c.from}>
        <Subtitle lines={c.lines} dur={c.to - c.from} />
      </Sequence>
    )) : null}
    {vo ? VO.filter((s) => s.hasAudio).map((s) => (
      <Sequence key={s.id} from={Math.max(0, Math.round(s.from - OUTPUT_AUDIO_OFFSET_F))} durationInFrames={s.dur + 6}>
        <Audio src={staticFile(`audio/vo/${s.id}.wav`)} volume={VO_GAIN} />
      </Sequence>
    )) : null}
    {!vo && CAPTIONS.map((c, i) => (
      <Sequence key={i} from={SHOTS[c.shot].from + c.at} durationInFrames={c.dur}>
        <LowerThird text={c.text} sub={c.sub} dur={c.dur} />
      </Sequence>
    ))}

    {bgm ? (
      <Sequence from={BGM_FROM} durationInFrames={total - BGM_FROM}>
        <Audio
          src={staticFile('audio/bgm-tech-house.mp3')}
          trimBefore={BGM_TRIM_F}
          volume={(f) => interpolate(f, [0, 18, total - BGM_FROM - 60, total - BGM_FROM], [0, BGM_VOL, BGM_VOL, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) * duck(f + BGM_FROM, BGM_DUCK)}
        />
      </Sequence>
    ) : null}
    {SFX.map((s, i) => (
      <Sequence key={`sfx${i}`} from={s.from} durationInFrames={sfxDuration(s)}>
        <Audio src={staticFile(`audio/${s.src}`)} volume={(f) => s.volume * SFX_GAIN * duck(s.from + f, SFX_DUCK)} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
};
