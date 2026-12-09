"""Code-made sound effects for the saga theme (no outside samples).
Usage: .venv/bin/python pipeline/saga_sfx.py public/saga/theme/sfx   ->  taiko.wav, shing.wav, swish.wav, pop.wav
"""
import sys, os
import numpy as np
import soundfile as sf

SR = 44100
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(5)

def save(name, y):
    y = y / np.max(np.abs(y)) * 0.9
    sf.write(os.path.join(out, name), y.astype(np.float32), SR)

# taiko: deep drum hit
n = int(SR * 1.3); x = np.arange(n) / SR
body = np.sin(2 * np.pi * (62 + 50 * np.exp(-x * 14)) * x) * np.exp(-x * 3.5)
skin = np.convolve(rng.uniform(-1, 1, n), np.ones(25) / 25, "same") * np.exp(-x * 22)
save("taiko.wav", np.tanh((body + skin * 1.8) * 1.6))

# shing: sword drawn (metallic ring + scrape)
n = int(SR * 1.1); x = np.arange(n) / SR
ring = sum(np.sin(2 * np.pi * f * x + p) * a for f, a, p in [(2350, 1, 0), (3710, .6, 1), (5230, .4, 2), (7900, .25, 3)])
ring *= np.exp(-x * 3.2) * np.minimum(1, x / 0.03)
scrape = rng.uniform(-1, 1, n); scrape -= np.convolve(scrape, np.ones(4) / 4, "same")
scrape *= np.exp(-((x - 0.05) / 0.05) ** 2) * 0.8
save("shing.wav", ring * 0.6 + scrape)

# swish: brush / blade sweep (noise band that rises then falls)
n = int(SR * 0.45); x = np.arange(n) / SR
nz = rng.uniform(-1, 1, n)
env = np.exp(-((x - 0.17) / 0.09) ** 2)
k = np.clip((4 + 30 * env).astype(int), 2, 40)
cs = np.concatenate([[0], np.cumsum(nz)])
lp = (cs[np.minimum(np.arange(n) + k, n)] - cs[np.arange(n)]) / k
save("swish.wav", (nz - lp) * env * 0.7)

# pop: soft wooden block (for stickers)
n = int(SR * 0.25); x = np.arange(n) / SR
save("pop.wav", np.sin(2 * np.pi * (820 - 300 * x) * x) * np.exp(-x * 28))
print("sfx in", out)
