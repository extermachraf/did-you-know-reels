"""Code-made energetic beat for the saga theme: boom-bap hip-hop drums at ~96 BPM with a plucked
shamisen/koto riff on a Japanese scale, a bass line, open hats and a taiko hit every 4 bars
(lo-fi hip-hop with a Japanese colour). No outside samples, no licence issues.
Change the riff, the scale or the tempo below to give your page its own sound.

Usage: .venv/bin/python pipeline/saga_beat.py public/saga/theme/saga-beat.wav 75 [bpm] [seed]
(make it longer than your longest Reel; if you change bpm, also set bpm in video/src/saga/config.ts)
"""
import os, sys
import numpy as np
import soundfile as sf

SR = 44100
out, secs = sys.argv[1], float(sys.argv[2])
BPM = float(sys.argv[3]) if len(sys.argv) > 3 else 96
rng = np.random.default_rng(int(sys.argv[4]) if len(sys.argv) > 4 else 11)
N = int(SR * secs)
mix = np.zeros(N)
beat = 60 / BPM
s16 = beat / 4

def put(y, t, g=1.0):
    s = int(t * SR)
    if s >= N: return
    e = min(N, s + len(y)); mix[s:e] += y[: e - s] * g

def pluck(freq, dur=0.9, bright=0.9, decay=0.994):
    """Karplus-Strong: bright + short = shamisen-like."""
    n = int(SR * dur); p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p) * bright
    y = np.zeros(n)
    for i in range(n):
        y[i] = buf[i % p]
        buf[i % p] = decay * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    att = np.minimum(1, np.arange(n) / (SR * 0.002))
    return y * att * np.exp(-np.linspace(0, 4.5, n))

def kick():
    n = int(SR * 0.4); x = np.arange(n) / SR
    body = np.sin(2 * np.pi * (48 + 110 * np.exp(-x * 30)) * x) * np.exp(-x * 7)
    click = rng.uniform(-1, 1, n) * np.exp(-x * 300) * 0.3
    return np.tanh((body + click) * 1.8) * 0.8

def snare():
    n = int(SR * 0.3); x = np.arange(n) / SR
    noise = np.convolve(rng.uniform(-1, 1, n), [0.5, -0.5], "same") * np.exp(-x * 16)
    tone = np.sin(2 * np.pi * 190 * x) * np.exp(-x * 30)
    return (noise * 0.55 + tone * 0.4)

def hat(open_=False):
    n = int(SR * (0.18 if open_ else 0.05)); x = np.arange(n) / SR
    nz = rng.uniform(-1, 1, n)
    nz = nz - np.convolve(nz, np.ones(3) / 3, "same")      # high-pass-ish
    return nz * np.exp(-x * (18 if open_ else 80)) * 0.22

def taiko():
    n = int(SR * 1.2); x = np.arange(n) / SR
    body = np.sin(2 * np.pi * (70 + 40 * np.exp(-x * 12)) * x) * np.exp(-x * 4)
    skin = np.convolve(rng.uniform(-1, 1, n), np.ones(30) / 30, "same") * np.exp(-x * 25)
    return np.tanh((body + skin * 1.5) * 1.5) * 0.9

def bass(freq, dur):
    n = int(SR * dur); x = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * x) + 0.3 * np.sin(2 * np.pi * freq * 2 * x)
    return np.tanh(y * 1.3) * np.exp(-x * 2.5) * 0.45

K, S, H, HO, T = kick(), snare(), hat(), hat(True), taiko()
# In scale on E: E F A B C (Japanese miyako-bushi)
root = 164.81
semis = [0, 1, 5, 7, 8, 12, 13, 17, 19]
note = lambda i, octave=1: root * octave * 2 ** (semis[i] / 12)
riff = [(0, 0), (3, 2), (4, 3), (3, 4), (5, 6), (4, 7), (3, 10), (2, 11), (3, 12), (1, 14)]   # (scale degree, 16th step) per bar
riff_b = [(5, 0), (6, 2), (5, 3), (4, 4), (3, 6), (4, 8), (2, 10), (1, 11), (0, 12), (2, 14)]
cache = {}
def pl(i, octave):
    k = (i, octave)
    if k not in cache: cache[k] = pluck(note(i, octave))
    return cache[k]

bar = 4 * beat
nbars = int(secs / bar) + 1
for b in range(nbars):
    t0 = b * bar
    # drums: boom-bap with swing on the 16ths
    for st in range(16):
        t = t0 + st * s16 + (0.018 if st % 2 else 0)
        if st in (0, 7, 10): put(K, t)
        if st in (4, 12): put(S, t, 0.9)
        if st % 2 == 0: put(HO if st == 14 else H, t, 0.8 if st % 4 else 1.0)
    if b % 4 == 0: put(T, t0, 0.8)
    # bass on root / fourth
    put(bass(root / 2, beat * 1.5), t0, 1.0)
    put(bass(root / 2 * 2 ** (5 / 12), beat * 1.2), t0 + beat * 2.5, 0.9)
    # riff (A A B A pattern), with a fill every 8 bars
    pat = riff_b if b % 4 == 2 else riff
    for deg, st in pat:
        put(pl(deg, 2), t0 + st * s16 + (0.012 if st % 2 else 0), 0.32)
    if b % 8 == 7:
        for k_ in range(4): put(pl(8 - k_, 2), t0 + (12 + k_) * s16, 0.3)

# glue: soft saturation, slight low-pass, fades, normalize
mix = np.tanh(mix * 0.9)
mix = np.convolve(mix, [0.25, 0.5, 0.25], "same")
f = int(SR * 1.0)
mix[:f] *= np.linspace(0, 1, f); mix[-int(SR * 2):] *= np.linspace(1, 0, int(SR * 2))
mix = mix / np.max(np.abs(mix)) * 0.8
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
sf.write(out, np.stack([mix, mix], 1).astype(np.float32), SR)
print("wrote", out, f"{secs:.1f}s at {BPM:.0f} BPM")
