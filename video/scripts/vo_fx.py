"""Tense crime-documentary treatment for a mono 16-bit WAV: low-end weight, compression, short room echo, normalise.
Usage: python scripts/vo_fx.py in.wav out.wav"""
import sys, wave, numpy as np
def fx(x, sr):
    x = x.astype(np.float64) / 32768.0
    # low-shelf weight: add a smoothed low-passed copy (~150 Hz one-pole)
    a = np.exp(-2 * np.pi * 150 / sr); lp = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc = (1 - a) * v + a * acc; lp[i] = acc
    x = x + 0.6 * lp
    # compression: envelope follower + 4:1 above -22 dBFS, then makeup
    env = np.abs(x); att, rel = np.exp(-1 / (0.005 * sr)), np.exp(-1 / (0.12 * sr)); e = 0.0; g = np.ones_like(x)
    thr = 10 ** (-22 / 20)
    for i, v in enumerate(env):
        e = att * e + (1 - att) * v if v > e else rel * e + (1 - rel) * v
        if e > thr: g[i] = (thr * (e / thr) ** 0.25) / e
    x = x * g
    # short room echo (45 ms, 0.18) plus a softer second tap (95 ms, 0.08)
    for d, k in ((0.045, 0.18), (0.095, 0.08)):
        n = int(d * sr); y = x.copy(); y[n:] += k * x[:-n]; x = y
    x = x / (np.max(np.abs(x)) + 1e-9) * 10 ** (-1.5 / 20)
    return (x * 32767).astype(np.int16)
if __name__ == "__main__":
    with wave.open(sys.argv[1]) as w: sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    with wave.open(sys.argv[2], "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(fx(x, sr).tobytes())
