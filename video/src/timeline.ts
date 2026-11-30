// Single source of truth for the timeline (SHOTS), captions, and the SFX pin table.
// Everything after the turn is anchored to the BGM beat grid via beatF(n).
//
// BGM: bgm-tech-house.mp3, librosa grid fit (music-beat-sync §1):
//   BPM 123.994, t0 = 1.7266 s, T = 0.48389 s, residual p95 14 ms (machine grid).
// The BGM enters at the turn (frame B0) trimmed so that source beat 16 lands on B0.

export const FPS = 30;
export const BEAT_T = 0.48389; // s
export const SOURCE_BEAT0 = 1.9564; // s: kick phase (librosa beat_track t0 1.7266 locked to the off-beat; kick-onset fold puts kicks at +0.475T)
export const BGM_SOURCE_BEAT = 16; // source beat placed on B0
export const BGM_TRIM_F = Math.round((SOURCE_BEAT0 + BGM_SOURCE_BEAT * BEAT_T) * FPS); // 284
export const BEAT_F = BEAT_T * FPS; // 14.5167 f
export const B0 = 940; // the dutch-roll "level" hit = first BGM downbeat
export const beatF = (n: number) => Math.round(B0 + n * BEAT_F);

type Shot = { from: number; duration: number; label: string };
const S = (from: number, to: number, label: string): Shot => ({ from, duration: to - from, label });

export const SHOTS = {
  // Act 1: the real case (no music; heartbeat + hum). Whole act sits in a dutch tilt.
  call: S(0, 210, 'C1 · The call from the "CBI"'),
  court: S(210, 420, 'C2 · Fake Supreme Court hearing'),
  loss: S(420, 600, 'C3 · ₹7 crore'),
  recovery: S(600, 750, 'C4 · Police, recovery, sources'),
  national: S(750, 900, 'C5 · National scale odometer'),
  // Act 2: the turn
  turn: S(900, beatF(4), 'T · What if he had Kavach?'),
  // Act 3: product beats on the beat grid
  guard: S(beatF(4), beatF(36) - 14, 'P1 · Live Call Guard risk climb'),
  alarm: S(beatF(36) - 14, beatF(52), 'P2 · HANG UP NOW alarm (slam)'),
  card2: S(beatF(52), beatF(58), 'Card · Scam on WhatsApp? fight back'),
  decoyChat: S(beatF(58), beatF(68), 'P3a · Decoy chat'),
  decoyIntel: S(beatF(68), beatF(88), 'P3b · Intel extracted (spotlight)'),
  qrScan: S(beatF(88), beatF(100), 'P4a · QR scan sweep'),
  qrResult: S(beatF(100), beatF(116), 'P4b · QR SEND verdict'),
  xray: S(beatF(116), beatF(136), 'P5 · Link X-ray'),
  console: S(beatF(136), beatF(160), 'P6 · Fraud-ring graph + STIX'),
  proof: S(beatF(160), beatF(176), 'P7 · Business + security proof'),
  // Act 4
  outro: S(beatF(176), beatF(176) + 165, 'O · Brand lockup'),
};
export type ShotKey = keyof typeof SHOTS;
export const TOTAL = SHOTS.outro.from + SHOTS.outro.duration;

// Lower-third narration (Q11: ≥56px effective height). Frames relative to shot start.
export const CAPTIONS: { shot: ShotKey; at: number; dur: number; text: string; sub?: string }[] = [
  { shot: 'guard', at: 20, dur: 200, text: 'Live Call Guard listens on speaker.', sub: 'A simulated scam call: every scam line pushes the risk up.' },
  { shot: 'guard', at: 236, dur: 190, text: 'It names each red flag as it happens.', sub: 'Fake CBI officer · “digital arrest” · “don’t hang up, tell no one”.' },
  { shot: 'alarm', at: 64, dur: 160, text: 'Then the alarm: HANG UP NOW. यह फ्रॉड है।', sub: 'Full screen, in Hindi and English, before a rupee moves.' },
  { shot: 'decoyChat', at: 12, dur: 160, text: 'Kavach Decoy keeps the scammer talking.', sub: 'You copy each reply and send it. Fictional demo.' },
  { shot: 'decoyIntel', at: 140, dur: 140, text: 'It pulls out his name, officer ID, number and link.', sub: 'One tap adds them to the blocklist and the 1930 complaint.' },
  { shot: 'qrResult', at: 14, dur: 210, text: 'A "refund" QR code SENDS your money.', sub: 'Kavach says so in English and Hindi before you pay.' },
  { shot: 'xray', at: 14, dur: 270, text: 'Link X-ray follows the redirect chain.', sub: 'This look-alike SBI domain is 3 days old (demo).' },
  { shot: 'console', at: 14, dur: 320, text: 'For banks: scams linked into fraud rings.', sub: 'Shared UPI IDs, numbers and domains. STIX 2.1 export.' },
  { shot: 'proof', at: 10, dur: 100, text: 'A per-check API for banks, UPI apps and telcos.', sub: '₹2 per check against ≈₹0.35 model cost (our estimates).' },
  { shot: 'proof', at: 118, dur: 108, text: 'Built to resist prompt injection.', sub: 'Mapped to the OWASP Top 10 for LLM Applications.' },
];

// ---- SFX pin table (sound-design §4.1/§4.5/§4.6) ----
// OUTPUT_AUDIO_OFFSET_F is the AAC-priming estimate from sound-design §4.6
// (Remotion 4.x + AAC 48 kHz). Not re-measured on this machine (see DESIGN_SPEC).
export const OUTPUT_AUDIO_OFFSET_F = 1.28;
// Measured RMS-envelope peak lag of each file (frames @30fps, librosa, 2026-11-30).
// Beds (keyboard, tech hum) are window-trimmed and intentionally not peak-aligned.
const PEAK_F: Record<string, number> = {
  'bass-hit-short.mp3': 3, 'click-camera.mp3': 6, 'data-scan.mp3': 16, 'glitch-static-electric.mp3': 3,
  'heartbeat-single.mp3': 1, 'impact-deep-whoosh.mp3': 17, 'impact-movie-epic.mp3': 43, 'riser-cine.mp3': 35,
  'sparkle.mp3': 44, 'swoosh-quick.mp3': 8, 'swoosh-slow.mp3': 64, 'transition-snap.mp3': 3, 'transition-soft.mp3': 13,
  'typewriter-hit-hard.mp3': 1, 'typewriter-hit-soft.mp3': 4, 'whoosh-big.mp3': 22, 'whoosh-fast.mp3': 22,
};
export const SFX_PEAK_F = PEAK_F;
export const sfxFrom = (targetPeakF: number, src: string) =>
  Math.max(0, Math.round(targetPeakF - (PEAK_F[src] ?? 0) - OUTPUT_AUDIO_OFFSET_F));

export type Sfx = { from: number; src: string; volume: number; dur?: number; note: string };
const at = (shot: ShotKey, off: number) => SHOTS[shot].from + off;

const heartbeats: Sfx[] = Array.from({ length: 26 }, (_, i) => ({
  from: sfxFrom(12 + i * 34, 'heartbeat-single.mp3'),
  src: 'heartbeat-single.mp3',
  // swells into the ₹7 crore beat, then recedes under the odometer
  volume: [0.18, 0.2, 0.22, 0.24, 0.26, 0.28, 0.3, 0.32, 0.34, 0.36, 0.38, 0.42, 0.46, 0.5, 0.46, 0.42, 0.38, 0.34, 0.3, 0.27, 0.24, 0.22, 0.2, 0.18, 0.16, 0.14][i],
  note: 'act 1 pulse',
}));

export const SFX: Sfx[] = [
  ...heartbeats,
  { from: 0, src: 'tech-hum-futuristic.mp3', volume: 0.22, dur: 180, note: 'act 1 room tone' },
  { from: 175, src: 'tech-hum-futuristic.mp3', volume: 0.22, dur: 180, note: 'act 1 room tone' },
  { from: 350, src: 'tech-hum-futuristic.mp3', volume: 0.22, dur: 180, note: 'act 1 room tone' },
  { from: 525, src: 'tech-hum-futuristic.mp3', volume: 0.22, dur: 180, note: 'act 1 room tone' },
  { from: 700, src: 'tech-hum-futuristic.mp3', volume: 0.2, dur: 190, note: 'act 1 room tone' },
  { from: sfxFrom(at('call', 14), 'keyboard.mp3'), src: 'keyboard.mp3', volume: 0.45, dur: 24, note: 'dateline types in' },
  { from: sfxFrom(at('call', 52), 'swoosh-quick.mp3'), src: 'swoosh-quick.mp3', volume: 0.3, note: 'headline presses in' },
  { from: sfxFrom(at('court', 4), 'swoosh-quick.mp3'), src: 'swoosh-quick.mp3', volume: 0.3, note: 'court headline' },
  { from: sfxFrom(at('court', 96), 'typewriter-hit-hard.mp3'), src: 'typewriter-hit-hard.mp3', volume: 0.55, note: 'FAKE stamp 1' },
  { from: sfxFrom(at('court', 118), 'typewriter-hit-soft.mp3'), src: 'typewriter-hit-soft.mp3', volume: 0.5, note: 'FAKE stamp 2' },
  { from: sfxFrom(at('court', 140), 'typewriter-hit-hard.mp3'), src: 'typewriter-hit-hard.mp3', volume: 0.45, note: 'FAKE stamp 3' },
  { from: sfxFrom(at('loss', 14), 'bass-hit-short.mp3'), src: 'bass-hit-short.mp3', volume: 0.38, note: '₹7 crore lands' },
  { from: sfxFrom(at('recovery', 6), 'swoosh-quick.mp3'), src: 'swoosh-quick.mp3', volume: 0.25, note: 'recovery line' },
  { from: sfxFrom(at('national', 42), 'typewriter-hit-soft.mp3'), src: 'typewriter-hit-soft.mp3', volume: 0.4, note: 'digit lock 1' },
  { from: sfxFrom(at('national', 49), 'typewriter-hit-hard.mp3'), src: 'typewriter-hit-hard.mp3', volume: 0.36, note: 'digit lock 2' },
  { from: sfxFrom(at('national', 56), 'typewriter-hit-soft.mp3'), src: 'typewriter-hit-soft.mp3', volume: 0.33, note: 'digit lock 3' },
  { from: sfxFrom(at('national', 63), 'bass-hit-short.mp3'), src: 'bass-hit-short.mp3', volume: 0.45, note: 'final digit + pulse' },
  { from: sfxFrom(B0 + 1, 'whoosh-big.mp3'), src: 'whoosh-big.mp3', volume: 0.45, note: 'roll to level, pre-swell' },
  { from: sfxFrom(B0, 'transition-snap.mp3'), src: 'transition-snap.mp3', volume: 0.5, note: 'world levels on the downbeat' },
  { from: sfxFrom(at('guard', 0), 'transition-soft.mp3'), src: 'transition-soft.mp3', volume: 0.4, note: 'into Live Guard' },
  { from: sfxFrom(at('guard', 262), 'whoosh-fast.mp3'), src: 'whoosh-fast.mp3', volume: 0.3, note: 'pan to red flags' },
  { from: sfxFrom(at('alarm', 4), 'glitch-static-electric.mp3'), src: 'glitch-static-electric.mp3', volume: 0.28, note: 'alarm about to fire' },
  { from: sfxFrom(at('alarm', 14), 'bass-hit-short.mp3'), src: 'bass-hit-short.mp3', volume: 0.24, note: 'SLAM transient: card lands (peak on landing frame)' },
  { from: sfxFrom(at('alarm', 14), 'impact-movie-epic.mp3'), src: 'impact-movie-epic.mp3', volume: 0.26, note: 'SLAM swell: builds through the red flood, peaks on the landing' },
  { from: sfxFrom(at('card2', 2), 'swoosh-quick.mp3'), src: 'swoosh-quick.mp3', volume: 0.3, note: 'title card' },
  { from: sfxFrom(at('decoyChat', 0), 'transition-soft.mp3'), src: 'transition-soft.mp3', volume: 0.35, note: 'into Decoy' },
  { from: sfxFrom(at('decoyChat', 60), 'keyboard.mp3'), src: 'keyboard.mp3', volume: 0.35, dur: 44, note: 'decoy reply being written' },
  { from: sfxFrom(at('decoyIntel', 42), 'whoosh-big.mp3'), src: 'whoosh-big.mp3', volume: 0.35, note: 'spotlight push-in + card rises' },
  { from: sfxFrom(at('decoyIntel', 66), 'sparkle.mp3'), src: 'sparkle.mp3', volume: 0.3, dur: 70, note: 'perimeter beam lap 1' },
  { from: sfxFrom(at('decoyIntel', 130), 'transition-snap.mp3'), src: 'transition-snap.mp3', volume: 0.4, note: 'card reseats' },
  { from: sfxFrom(at('qrScan', 8), 'whoosh-fast.mp3'), src: 'whoosh-fast.mp3', volume: 0.3, note: 'QR card pops in' },
  { from: sfxFrom(at('qrScan', 40), 'data-scan.mp3'), src: 'data-scan.mp3', volume: 0.35, note: 'scan sweep' },
  { from: sfxFrom(at('qrScan', 96), 'data-scan.mp3'), src: 'data-scan.mp3', volume: 0.28, note: 'scan sweep (return)' },
  { from: sfxFrom(at('qrResult', 30), 'click-camera.mp3'), src: 'click-camera.mp3', volume: 0.55, note: 'verdict revealed' },
  { from: sfxFrom(at('xray', 10), 'whoosh-fast.mp3'), src: 'whoosh-fast.mp3', volume: 0.3, note: 'into X-ray' },
  { from: sfxFrom(at('xray', 148), 'swoosh-slow.mp3'), src: 'swoosh-slow.mp3', volume: 0.28, dur: 84, note: 'glide down to redirect chain' },
  { from: sfxFrom(at('console', 28), 'whoosh-big.mp3'), src: 'whoosh-big.mp3', volume: 0.35, note: 'crane onto fraud-ring graph' },
  { from: sfxFrom(at('console', 250), 'click-camera.mp3'), src: 'click-camera.mp3', volume: 0.5, note: 'STIX export button' },
  { from: sfxFrom(at('proof', 4), 'swoosh-quick.mp3'), src: 'swoosh-quick.mp3', volume: 0.3, note: 'into /business' },
  { from: sfxFrom(at('proof', 112), 'whoosh-fast.mp3'), src: 'whoosh-fast.mp3', volume: 0.35, note: 'whip pan to /security' },
  { from: sfxFrom(at('outro', 51), 'riser-cine.mp3'), src: 'riser-cine.mp3', volume: 0.26, dur: 46, note: 'outro riser: crests into the wordmark stamp' },
  { from: sfxFrom(at('outro', 51), 'impact-deep-whoosh.mp3'), src: 'impact-deep-whoosh.mp3', volume: 0.3, note: 'wordmark stamp (loudest SFX)' },
  { from: sfxFrom(at('outro', 72), 'sparkle.mp3'), src: 'sparkle.mp3', volume: 0.3, dur: 80, note: 'sign-off sparkle' },
];
