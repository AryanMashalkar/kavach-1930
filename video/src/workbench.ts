// Motion-workbench manifest (references/workbench.md §2–3). Single source: timeline.ts / Main.tsx.
import { Main, CARD2_TEXT, sfxDuration } from './Main';
import { CAPTIONS, SFX, SHOTS, TOTAL, B0 } from './timeline';
import { ColdOpen } from './scenes/ColdOpen';
import { AlarmSlam, Console, DecoyChat, DecoyIntel, GuardClimb, Proof, QrResult, QrScan, TitleCard, Xray } from './scenes/Product';
import { Outro } from './scenes/Outro';
import { LowerThird } from './components';

const shot = (id: keyof typeof SHOTS, component: unknown, extra: Record<string, unknown> = {}) => ({
  id, label: SHOTS[id].label, from: SHOTS[id].from, duration: SHOTS[id].duration, component, ...extra,
});

export const WORKBENCH = {
  name: 'Kavach-1930 · case-study film',
  fps: 30, width: 1920, height: 1080,
  total: TOTAL,
  background: '#080f20',
  shots: [
    { id: 'coldopen', label: 'Act 1 + turn (dutch roll)', from: 0, duration: SHOTS.turn.from + SHOTS.turn.duration, component: ColdOpen },
    shot('guard', GuardClimb),
    shot('alarm', AlarmSlam),
    shot('card2', TitleCard, {
      props: { text: CARD2_TEXT, dur: SHOTS.card2.duration },
      schema: [{ type: 'textarea', key: 'text', label: 'Text (*word* = saffron)', default: CARD2_TEXT }],
      durationProp: 'dur', cardId: 'title-card', cardName: 'Title card',
    }),
    shot('decoyChat', DecoyChat),
    shot('decoyIntel', DecoyIntel),
    shot('qrScan', QrScan),
    shot('qrResult', QrResult),
    shot('xray', Xray),
    shot('console', Console),
    shot('proof', Proof),
    shot('outro', Outro),
  ],
  transitions: [],
  captions: CAPTIONS.map((c, i) => ({
    id: `cap${i}`, label: c.text, from: SHOTS[c.shot].from + c.at, duration: c.dur, component: LowerThird,
    props: { text: c.text, sub: c.sub ?? '', dur: c.dur },
    schema: [
      { type: 'text', key: 'text', label: 'Caption', default: '' },
      { type: 'text', key: 'sub', label: 'Sub line', default: '' },
    ],
    durationProp: 'dur', cardId: 'lower-third', cardName: 'Lower third',
  })),
  overlays: [],
  sfx: SFX.map((s) => ({ from: s.from, duration: sfxDuration(s), src: `audio/${s.src}`, volume: s.volume })),
  bgm: [{ from: B0 - 1, duration: TOTAL - (B0 - 1), src: 'audio/bgm-tech-house.mp3', volume: 0.34 }],
  order: ['transitions', 'captions', 'overlays'],
  original: Main,
};
