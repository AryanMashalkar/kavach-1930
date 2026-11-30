"""Generate the voiceover with Microsoft neural voices (edge-tts).

Usage (from video/):  python scripts/tts_edge.py [v01 v02 ...]
Writes public/audio/vo/<id>.wav (24 kHz mono, silence-trimmed) and src/vo-durations.json,
the same outputs scripts/tts.mjs produced, so the composition and make-srt.ts are unchanged.
Devanagari runs are spoken by a native Hindi voice and joined to the English audio.
"""
import asyncio, json, os, re, subprocess, sys, tempfile, wave, array

EN_VOICE = os.environ.get("VO_VOICE", "en-IN-PrabhatNeural")
HI_VOICE = os.environ.get("VO_HI_VOICE", "hi-IN-MadhurNeural")
RATE = os.environ.get("VO_RATE", "-6%")    # slightly slower: deliberate, true-crime pacing
PITCH = os.environ.get("VO_PITCH", "-7Hz")  # lower: darker, more serious
SR = 24000
GAP = int(0.12 * SR)  # pause between an English and a Hindi run

import edge_tts

segs = json.load(open("src/vo-script.json", encoding="utf-8"))
only = sys.argv[1:]
dur_file = "src/vo-durations.json"
durs = json.load(open(dur_file, encoding="utf-8")) if os.path.exists(dur_file) else {}
os.makedirs("public/audio/vo", exist_ok=True)
FFMPEG = ["npx", "remotion", "ffmpeg"]


def runs(text):
    """Split text into (voice, chunk) runs: Devanagari to the Hindi voice, the rest to English."""
    out = []
    for part in re.split(r"([ऀ-ॿ][ऀ-ॿ\s।,.!?]*)", text):
        if part.strip():
            out.append((HI_VOICE if re.search(r"[ऀ-ॿ]", part) else EN_VOICE, part.strip()))
    return out


def to_pcm(mp3):
    wav_path = mp3[:-4] + ".wav"
    subprocess.run(FFMPEG + ["-y", "-loglevel", "error", "-i", mp3, "-ar", str(SR), "-ac", "1", "-sample_fmt", "s16", wav_path],
                   check=True, shell=(os.name == "nt"))
    with wave.open(wav_path) as w:
        return array.array("h", w.readframes(w.getnframes()))


def trim(pcm, thresh=600, pad=int(0.06 * SR)):
    idx = [i for i in range(0, len(pcm), 240) if max(abs(x) for x in pcm[i:i + 240]) > thresh]
    if not idx:
        return pcm
    return pcm[max(0, idx[0] - pad): min(len(pcm), idx[-1] + 240 + pad)]


async def synth(voice, text, path):
    await edge_tts.Communicate(text, voice, rate=RATE, pitch=PITCH).save(path)


async def main():
    tmp = tempfile.mkdtemp()
    for s in segs:
        if only and s["id"] not in only:
            continue
        pcm = array.array("h")
        for k, (voice, chunk) in enumerate(runs(s["say"])):
            mp3 = os.path.join(tmp, f"{s['id']}_{k}.mp3")
            for attempt in range(3):
                try:
                    await synth(voice, chunk, mp3)
                    break
                except Exception as e:  # network hiccup: retry
                    print(f"  retry {s['id']}: {e}")
                    await asyncio.sleep(2)
            part = trim(to_pcm(mp3))
            if len(pcm):
                pcm.extend([0] * GAP)
            pcm.extend(part)
        out_pcm = pcm.tobytes()
        if os.environ.get("VO_FX") == "1":  # tense crime-documentary treatment (scripts/vo_fx.py)
            import numpy as np
            from vo_fx import fx
            out_pcm = fx(np.frombuffer(out_pcm, np.int16), SR).tobytes()
        with wave.open(f"public/audio/vo/{s['id']}.wav", "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out_pcm)
        durs[s["id"]] = len(pcm) / SR
        print(f"{s['id']} {durs[s['id']]:.2f} s  ({EN_VOICE})")
    json.dump(durs, open(dur_file, "w", encoding="utf-8"), indent=1)
    print("done; durations in", dur_file)


asyncio.run(main())
