"""Runs inside .venv-chatterbox (called by voice.py).  Usage: tts_chatterbox.py jobs.json
jobs.json = {"voice": {...}, "items": [{"text": "...", "out": "path.wav"}, ...]}

Steady voice: the default Chatterbox voice drifts a little from take to take (some chunks come out lower or higher,
so one Reel can sound like two voices). Same model and settings, but each chunk is tried with a few seeds and we keep
the take whose pitch is closest to the target (median about 170 Hz). Change TARGET if you use another voice."""
import os; os.environ.setdefault("TQDM_DISABLE", "1")     # no progress bars in the logs
import json, sys, torch, torchaudio as ta, numpy as np, librosa
from chatterbox.tts import ChatterboxTTS

TARGET, OK = 170.0, 8.0                    # Hz: aim, and how far a take may be from it before we try another seed
SEEDS = [7, 11, 23, 42, 99, 123, 5, 13, 31, 77]   # 7 = the seed every past take used

def pitch(wav, sr):
    y = librosa.resample(wav.cpu().numpy().squeeze(), orig_sr=sr, target_sr=16000)
    f0, _, _ = librosa.pyin(y, fmin=70, fmax=500, sr=16000)
    f0 = f0[~np.isnan(f0)]
    return float(np.median(f0)) if len(f0) else 0.0

J = json.load(open(sys.argv[1])); v = J["voice"]
dev = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"   # NVIDIA, Apple, or CPU (slow)
m = ChatterboxTTS.from_pretrained(device=dev)
kw = dict(exaggeration=v.get("exaggeration", 0.85), cfg_weight=v.get("cfg", 0.35))
if v.get("ref"): kw["audio_prompt_path"] = v["ref"]
# with a reference voice clip ("ref": a few seconds of clean speech you have the right to use), aim at the
# reference's own pitch instead of the default voice's; or set "target" (Hz) yourself
if "target" in v: TARGET = float(v["target"])
elif v.get("ref"):
    r, rsr = ta.load(v["ref"]); TARGET = pitch(r.mean(0, keepdim=True), rsr) or TARGET
    print(f"  target pitch from reference: {TARGET:.0f} Hz", flush=True)
for it in J["items"]:
    best = None
    for seed in ([v["seed"]] if "seed" in v else SEEDS):
        torch.manual_seed(seed)
        wav = m.generate(it["text"], **kw)
        p = pitch(wav, m.sr)
        print(f"  seed {seed}: pitch {p:.0f} Hz", flush=True)
        if best is None or abs(p - TARGET) < abs(best[1] - TARGET): best = (wav, p, seed)
        if abs(p - TARGET) <= OK: break
    ta.save(it["out"], best[0].cpu(), m.sr); print(f"ok {it['out']} (seed {best[2]}, {best[1]:.0f} Hz)", flush=True)
