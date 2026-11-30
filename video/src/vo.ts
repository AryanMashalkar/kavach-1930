// Voice-over placement, subtitle cues and ducking. Pure data (no remotion import) so
// scripts/make-srt.ts can import it too.
import script from './vo-script.json';
import durations from './vo-durations.json';
import { SHOTS, ShotKey, TOTAL } from './timeline';

export const FPS = 30;
const GAP_F = 6; // minimum silence between VO lines
const LEAD_OUT_F = 8; // subtitle stays a beat after the voice ends

type Seg = { id: string; shot: ShotKey; at: number; say: string; sub: string };
const DUR = durations as Record<string, number>;
const estimate = (s: Seg) => s.say.split(/\s+/).length / 2.55; // s, only until real audio exists

export type VoSeg = Seg & { from: number; dur: number; hasAudio: boolean };
export const VO: VoSeg[] = [];
{
  let prevEnd = 0;
  for (const s of script as Seg[]) {
    const want = SHOTS[s.shot].from + s.at;
    const from = Math.max(want, prevEnd + GAP_F);
    const sec = DUR[s.id] ?? estimate(s);
    const dur = Math.ceil(sec * FPS);
    VO.push({ ...s, from, dur, hasAudio: DUR[s.id] !== undefined });
    prevEnd = from + dur;
  }
}
export const VO_END = VO[VO.length - 1].from + VO[VO.length - 1].dur;
// The VO cut may need the closing lockup held a little longer than the original film.
export const VO_TOTAL = Math.max(TOTAL, VO_END + 40);

// ---- subtitle cues: ≤2 lines of ≤42 chars, timed by character share of the measured clip ----
const MAX = 42;
const greedy = (words: string[], width: number) => {
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > width) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
};
/** Balanced wrap: same line count as a greedy 42-char wrap, but even line lengths. */
const wrap = (text: string): string[] => {
  const words = text.split(' ');
  const n = greedy(words, MAX).length;
  for (let w = Math.ceil(text.length / n); w <= MAX; w++) {
    const l = greedy(words, w);
    if (l.length <= n && l.every((x) => x.length <= MAX)) return l;
  }
  return greedy(words, MAX);
};
/** Sentences longer than two lines are split at a comma near the middle. */
const phrases = (sen: string): string[] => {
  if (sen.length <= MAX * 2) return [sen];
  const parts = sen.split(/(?<=,)\s/);
  if (parts.length < 2) return [sen];
  let best = 1, bestD = 1e9, acc = 0;
  for (let i = 0; i < parts.length - 1; i++) { acc += parts[i].length + 1; const d = Math.abs(acc - sen.length / 2); if (d < bestD) { bestD = d; best = i + 1; } }
  return [...phrases(parts.slice(0, best).join(' ')), ...phrases(parts.slice(best).join(' '))];
};
export type Cue = { from: number; to: number; lines: string[] };
export const CUES: Cue[] = [];
for (const s of VO) {
  // sentence-ish chunks, then pack into 2-line cues
  const sentences = s.sub.split(/(?<=[.?!।][”"]?)\s+/).map((x) => x.trim()).filter(Boolean).flatMap(phrases);
  const cues: string[][] = [];
  let buf: string[] = [];
  for (const sen of sentences) {
    const last = buf[buf.length - 1];
    if (last !== undefined && (last + ' ' + sen).length <= MAX) { buf[buf.length - 1] = last + ' ' + sen; continue; }
    const lines = wrap(sen);
    if (buf.length + lines.length <= 2) buf.push(...lines);
    else {
      if (buf.length) cues.push(buf);
      // a long sentence becomes several 2-line cues
      for (let i = 0; i < lines.length; i += 2) {
        const chunk = lines.slice(i, i + 2);
        if (i + 2 >= lines.length) buf = chunk; else cues.push(chunk);
      }
      continue;
    }
  }
  if (buf.length) cues.push(buf);
  // merge short single-line neighbours where both fit on one 2-line cue
  const total = cues.reduce((a, c) => a + c.join(' ').length, 0);
  let t = s.from;
  cues.forEach((c, i) => {
    const share = c.join(' ').length / total;
    const end = i === cues.length - 1 ? s.from + s.dur + LEAD_OUT_F : Math.round(t + share * s.dur);
    CUES.push({ from: Math.round(t), to: end, lines: c });
    t = end;
  });
}

// ---- ducking: 1 during speech, ramps of 7 f ----
const RAMP = 7;
export const speechAmount = (absF: number) => {
  let a = 0;
  for (const s of VO) {
    const v = Math.min(1, Math.max(0, (absF - (s.from - RAMP)) / RAMP), Math.max(0, (s.from + s.dur + RAMP - absF) / RAMP));
    if (v > a) a = v;
  }
  return Math.min(1, a);
};
export const BGM_DUCK = 0.33; // −9.6 dB under speech
export const SFX_DUCK = 0.75; // −2.5 dB under speech
export const VO_GAIN = 1.0;

const tc = (f: number) => {
  const ms = Math.round((f / FPS) * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
};
export const toSrt = () => CUES.map((c, i) => `${i + 1}\n${tc(c.from)} --> ${tc(c.to)}\n${c.lines.join('\n')}\n`).join('\n');
