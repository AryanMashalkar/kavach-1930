// Gemini TTS per VO segment -> public/audio/vo/<id>.wav, durations -> src/vo-durations.json.
// Run from the video/ folder:  node scripts/tts.mjs          (all segments)
//                              node scripts/tts.mjs v03 v15  (re-generate some)
// The API key is read from ../.env.local inside this process only; it is never printed or written.
import fs from 'node:fs';
import path from 'node:path';

const env = fs.readFileSync(path.resolve('../.env.local'), 'utf8');
const KEY = (env.match(/^\s*GEMINI_API_KEY\s*=\s*"?([^"\r\n]+)"?/m) || [])[1];
if (!KEY) { console.log('GEMINI_API_KEY not found in ../.env.local'); process.exit(1); }
const MODELS = (process.env.TTS_MODELS || 'gemini-2.5-flash-preview-tts').split(',');
const VOICE = process.env.VOICE || 'Charon';
const STYLE = process.env.VO_STYLE || 'Say in a deep, tense, suspenseful true-crime documentary narrator voice: ';
const segs = JSON.parse(fs.readFileSync('src/vo-script.json', 'utf8'));
const only = process.argv.slice(2);
const durFile = 'src/vo-durations.json';
const durs = fs.existsSync(durFile) ? JSON.parse(fs.readFileSync(durFile, 'utf8')) : {};
fs.mkdirSync('public/audio/vo', { recursive: true });

const wav = (pcm, sr = 24000) => {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
};
const redact = (t) => t.split(KEY).join('***');

async function tts(text) {
  for (const m of MODELS) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
          body: JSON.stringify({
            contents: [{ parts: [{ text: STYLE + text }] }],
            generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
          }),
        });
        if (!r.ok) {
          console.log(`  ${m} HTTP ${r.status} ${redact((await r.text()).slice(0, 160))}`);
          if (r.status === 404 || r.status === 400) break;
          await new Promise((s) => setTimeout(s, 8000 * (attempt + 1)));
          continue;
        }
        const j = await r.json();
        const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
        if (!part) { console.log(`  ${m} returned no audio`); continue; }
        return { pcm: Buffer.from(part.inlineData.data, 'base64'), model: m };
      } catch (e) { console.log(`  ${m} error ${redact(String(e.message)).slice(0, 120)}`); }
    }
  }
  return null;
}

const todo = segs.filter((s) => !only.length || only.includes(s.id));
for (let i = 0; i < todo.length; i += 1) {
  await Promise.all(todo.slice(i, i + 1).map(async (s) => {
    const out = await tts(s.say);
    if (!out) { console.log(`FAIL ${s.id}`); return; }
    fs.writeFileSync(`public/audio/vo/${s.id}.wav`, wav(out.pcm));
    durs[s.id] = out.pcm.length / 2 / 24000;
    console.log(`${s.id} ${durs[s.id].toFixed(2)} s  (${out.model}, voice ${VOICE})`);
  }));
}
fs.writeFileSync(durFile, JSON.stringify(durs, null, 1));
console.log('done; durations in', durFile);
