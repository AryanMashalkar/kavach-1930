// Kavach-1930 visual tokens, extracted from app/globals.css ([data-theme="dark"]),
// the .hero-bg gradient and the computed alarm overlay colour (guard-alarm.png).
import { staticFile } from 'remotion';

export const T = {
  bg: '#080f20',
  surface: '#0f1a33',
  surface2: '#162446',
  border: '#243560',
  text: '#edf1fb',
  muted: '#a9b6d3',
  navy: '#0b1b3f',
  accent: '#ff9933', // saffron
  accentText: '#ffad5c',
  accentInk: '#1a1000',
  scam: '#ff7b72',
  scamSoft: '#3a1620',
  alarm: '#b21010', // full-screen alarm overlay (sampled)
  safe: '#4fe0a0',
  warn: '#ffc857',
  radius: 18,
  // .hero-bg from globals.css, scaled to 1920x1080
  heroBg:
    'radial-gradient(1700px 760px at 85% -10%, rgb(255 153 51 / 0.20), transparent 60%),' +
    'radial-gradient(1300px 720px at -10% 10%, rgb(52 90 200 / 0.26), transparent 60%),' +
    'linear-gradient(180deg, #0b1b3f 0%, #080f20 100%)',
};

export const FONT = '"Manrope Variable", "Noto Sans Devanagari Variable", ui-sans-serif, system-ui, sans-serif';
export const FONT_HI = '"Noto Sans Devanagari Variable", "Manrope Variable", sans-serif';
export const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

// Motion personality: "professional trust" preset (fintech / civic infrastructure),
// main duration ~21f, no overshoot on fades; landings that should bounce use y1>1.
export const EASE = {
  enter: [0, 0, 0.2, 1] as const,
  press: [0.2, 0.75, 0.3, 1] as const,
  push: [0.33, 0, 0.15, 1] as const,
};

export const fontFaces = () => `
@font-face { font-family: "Manrope Variable"; font-weight: 200 800; font-display: block;
  src: url(${staticFile('fonts/manrope-latin-wght-normal.woff2')}) format("woff2"); }
@font-face { font-family: "Noto Sans Devanagari Variable"; font-weight: 100 900; font-display: block;
  src: url(${staticFile('fonts/noto-sans-devanagari-devanagari-wght-normal.woff2')}) format("woff2");
  unicode-range: U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF; }
`;
