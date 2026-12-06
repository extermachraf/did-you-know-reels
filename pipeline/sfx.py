"""Sound effects made by code (no samples, no licences): writes public/theme/sfx/*.wav
whoosh (transition), impact (big moment), click (relay), type (typewriter key), shutter (photo), ding (key word),
riser (tension before a reveal), scratch (record scratch for a twist), pop (small text pop)."""
import numpy as np, soundfile as sf, os
SR = 44100; out = 'public/theme/sfx'; os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(3)
t = lambda d: np.arange(int(d * SR)) / SR
def norm(x, peak=0.9): return (x / (np.abs(x).max() + 1e-9) * peak).astype(np.float32)
def lowpass(x, a):                      # simple one-pole low-pass, a in 0..1 (per-sample array or float)
    y = np.zeros_like(x); p = 0.0; a = np.broadcast_to(a, x.shape)
    for i in range(len(x)): p += a[i] * (x[i] - p); y[i] = p
    return y
def env(n, att, rel): e = np.ones(n); A = int(att * SR); R = int(rel * SR); e[:A] = np.linspace(0, 1, A); e[-R:] *= np.linspace(1, 0, R) ** 2; return e

# whoosh: noise swept low -> high -> low
x = rng.standard_normal(int(0.55 * SR)); k = np.sin(np.linspace(0, np.pi, len(x)))
w = lowpass(x, 0.02 + 0.35 * k ** 2) * k ** 1.5
sf.write(f'{out}/whoosh.wav', norm(np.stack([w, np.roll(w, 300)], 1), 0.7), SR)
# impact: sub drop + noise burst
d = t(1.2); f = 90 * np.exp(-d * 3) + 38
boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-d * 3.2)
burst = lowpass(rng.standard_normal(len(d)), 0.15) * np.exp(-d * 22)
sf.write(f'{out}/impact.wav', norm(boom + 0.6 * burst, 0.95), SR)
# click: relay clack (two short metallic ticks)
d = t(0.09); tick = (np.sin(2 * np.pi * 3100 * d) + 0.6 * np.sin(2 * np.pi * 5200 * d)) * np.exp(-d * 160) + 0.4 * rng.standard_normal(len(d)) * np.exp(-d * 300)
c = np.zeros(int(0.12 * SR)); c[:len(tick)] += tick; c[int(0.03 * SR):int(0.03 * SR) + len(tick)] += 0.5 * tick
sf.write(f'{out}/click.wav', norm(c, 0.6), SR)
cc = np.zeros(int(0.75 * SR))
for k, at in enumerate([0, 0.22, 0.41, 0.6]): cc[int(at * SR):int(at * SR) + len(c)] += c * (1 - 0.15 * k)
sf.write(f'{out}/clicks.wav', norm(cc, 0.6), SR)
# type: typewriter key
d = t(0.07); key = 0.7 * rng.standard_normal(len(d)) * np.exp(-d * 120) + np.sin(2 * np.pi * 1800 * d) * np.exp(-d * 90)
tk = lowpass(key, 0.5); sf.write(f'{out}/type1.wav', norm(tk, 0.5), SR)
ty = np.zeros(int(0.9 * SR))
for at in np.cumsum(rng.uniform(0.07, 0.13, 8)): ty[int(at * SR):int(at * SR) + len(tk)] += tk * rng.uniform(0.6, 1)
ty[int(0.85 * SR) - int(0.3 * SR):][:len(bell := np.sin(2 * np.pi * 2400 * t(0.3)) * np.exp(-t(0.3) * 12))] += 0.3 * bell
sf.write(f'{out}/type.wav', norm(ty, 0.5), SR)
# shutter: two clacks with a little whirr
s = np.zeros(int(0.25 * SR)); s[:len(key)] += key; s[int(0.11 * SR):int(0.11 * SR) + len(key)] += 0.8 * key
s += 0.08 * np.sin(2 * np.pi * 900 * t(0.25)) * env(len(s), 0.02, 0.1)
sf.write(f'{out}/shutter.wav', norm(s, 0.55), SR)
# ding: bell
d = t(1.3); bell = sum(a * np.sin(2 * np.pi * 1320 * m * d) * np.exp(-d * (2.5 + m)) for m, a in [(1, 1), (2.76, .4), (5.4, .2), (8.9, .08)])
sf.write(f'{out}/ding.wav', norm(bell, 0.45), SR)
# riser: rising noise + tone, 1.5 s
d = t(1.5); r = lowpass(rng.standard_normal(len(d)), 0.02 + 0.4 * (d / 1.5) ** 2) * (d / 1.5) ** 2
r += 0.3 * np.sin(2 * np.pi * np.cumsum(200 + 900 * (d / 1.5) ** 2) / SR) * (d / 1.5) ** 3
sf.write(f'{out}/riser.wav', norm(r, 0.6), SR)
# scratch: record scratch (pitched noise wobble)
d = t(0.45); wob = np.sin(2 * np.pi * 9 * d)
sc = lowpass(rng.standard_normal(len(d)), 0.08 + 0.25 * np.abs(wob)) * env(len(d), 0.01, 0.1)
sc += 0.5 * np.sin(2 * np.pi * np.cumsum(300 + 250 * wob) / SR) * env(len(d), 0.01, 0.1)
sf.write(f'{out}/scratch.wav', norm(sc, 0.7), SR)
# pop
d = t(0.12); pop = np.sin(2 * np.pi * np.cumsum(900 * np.exp(-d * 30) + 300) / SR) * np.exp(-d * 40)
sf.write(f'{out}/pop.wav', norm(pop, 0.5), SR)
print(sorted(os.listdir(out)))
