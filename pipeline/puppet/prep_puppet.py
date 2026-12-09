"""Turn your host pieces into puppet layers for the saga theme.

Usage: .venv/bin/python pipeline/puppet/prep_puppet.py HOST_DIR [OUT_DIR]
  HOST_DIR = your host folder (default layout: host/), it needs:
               pieces/head_master.png          the head alone, front view, on flat green (#00FF00), square
               pieces/mouth_*.png              same head, only the mouth changed (same size as the master)
               pieces/eyes_*.png|webp          same head, only the eyes changed
               pieces/poses/pose_*.png         body poses with a head, transparent background (cut_figures.py)
             optional puppet_config.json (see CONFIG below)
  OUT_DIR  = where the layers go (default public/saga/host, where the template looks)

Writes:
  head/base.png              master head, green removed, neck faded out
  head/<variant>.png         only the pixels that differ from the master (mouths, eyes)
  poses/<pose>.png           body poses, with the pose's own head erased under the animated one
  puppet.json                pose sizes + where the head sits on each pose
  check_heads.png            every pose with the master head laid on top: LOOK at it
"""
import json, sys
from pathlib import Path
import cv2, numpy as np

HOST = Path(sys.argv[1])
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "public/saga/host")
P = HOST / "pieces"
(OUT / "head").mkdir(parents=True, exist_ok=True)
(OUT / "poses").mkdir(parents=True, exist_ok=True)

# puppet_config.json (all optional). Rows/columns are FRACTIONS of the master head's height/width.
CONFIG = {
    "neckFade": [0.787, 0.816],  # master rows: head fully kept above, gone below (clothes / scarf on the pose cover the rest)
    "chin": 0.78,                # below this row the pose keeps its own neck + clothes (not erased)
    "headScale": [0.10, 0.24],   # size of the head on a pose, as a fraction of the master's size (search range)
    "eraseGrow": 9,              # px: how much wider than the head we erase the pose's own head
    "ponytail": None,            # hair that hangs lower than the neck on one side: {"side": "right", "from": 0.586, "to": 0.918}
    "noFaceOverlay": [],         # poses that keep their own drawn face (hands on the face: think, mind_blown...)
}
if (HOST / "puppet_config.json").exists(): CONFIG.update(json.load(open(HOST / "puppet_config.json")))


def key(img):
    b, g, r = [img[..., i].astype(int) for i in range(3)]
    alpha = 1 - np.clip((g - np.maximum(r, b) - 40) / 60.0, 0, 1)
    # choke the edge by ~2 px so no light green-screen fringe is left around the hair
    alpha = np.minimum(alpha, cv2.erode(alpha.astype(np.float32), np.ones((5, 5), np.uint8)))
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 0.8)
    d = img.copy().astype(int)
    d[..., 1] = np.minimum(d[..., 1], np.maximum(d[..., 0], d[..., 2]) + 10)
    return d.astype(np.uint8), alpha


def save_rgba(path, rgb, alpha):
    cv2.imwrite(str(path), np.dstack([rgb, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)]))


M = cv2.imread(str(P / "head_master.png"))
if M is None: sys.exit(f"missing {P / 'head_master.png'} (see .claude/skills/make-saga-reel/HOST.md)")
MH, MW = M.shape[:2]
Mrgb, Ma = key(M)
rows = np.arange(MH)[:, None]
cols = np.arange(MW)[None, :]
n0, n1 = (int(f * MH) for f in CONFIG["neckFade"])
neck = np.clip((n1 - rows) / max(1, n1 - n0), 0, 1)
PT = CONFIG.get("ponytail")
if PT:
    # the ponytail keeps going lower than the neck, so it covers the pose's own ponytail
    c0 = PT.get("from", 0.586) * MW
    side = np.clip((cols - c0) / 60.0, 0, 1) if PT.get("side", "right") == "right" else np.clip((c0 - cols) / 60.0, 0, 1)
    hair = cv2.GaussianBlur((cv2.cvtColor(M, cv2.COLOR_BGR2GRAY) < 95).astype(np.float32), (0, 0), 1.5)
    neck = np.maximum(neck, side * hair * np.clip((PT.get("to", 0.918) * MH - rows) / 50.0, 0, 1))
save_rgba(OUT / "head/base.png", Mrgb, Ma * neck)
Mg = cv2.cvtColor(M, cv2.COLOR_BGR2GRAY).astype(int)

variants = sorted([p for p in P.glob("mouth_*.png")] + [p for p in P.glob("eyes_*") if p.suffix in (".png", ".webp") and "sheet" not in p.name and "grid" not in p.name])
names = []
for p in variants:
    V = cv2.imread(str(p))
    if V.shape != M.shape:
        print("skip (not the same size as head_master)", p.name); continue
    Vrgb, Va = key(V)
    diff = (np.abs(cv2.cvtColor(V, cv2.COLOR_BGR2GRAY).astype(int) - Mg) > 22).astype(np.uint8)
    diff = cv2.morphologyEx(diff, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    region = cv2.dilate(diff, np.ones((15, 15), np.uint8)).astype(np.float32)
    region = cv2.GaussianBlur(region, (0, 0), 4)
    save_rgba(OUT / f"head/{p.stem}.png", Vrgb, np.minimum(region, Va) * neck)
    names.append(p.stem)
print("head layers:", ", ".join(names))

# ---- find the head on each pose
CHIN = int(CONFIG["chin"] * MH)
tmask_full = (Ma > 0.5).astype(np.uint8)
tmask_full[int(0.80 * MH):] = 0
Mgray = cv2.cvtColor(Mrgb, cv2.COLOR_BGR2GRAY)
poses = {}
checks = []
for p in sorted((P / "poses").glob("pose_*.png")):
    A = cv2.imread(str(p), cv2.IMREAD_UNCHANGED)
    if A.shape[2] == 3:  # no alpha: treat green as transparent
        rgb, al = key(A); A = np.dstack([rgb, (al * 255).astype(np.uint8)])
    h, w = A.shape[:2]
    rgb = A[..., :3].copy(); al = A[..., 3:] / 255.0
    flat = (rgb * al + np.array([0, 255, 0]) * (1 - al)).astype(np.uint8)
    G = cv2.cvtColor(flat, cv2.COLOR_BGR2GRAY)
    G = cv2.copyMakeBorder(G, 40, 0, 40, 40, cv2.BORDER_CONSTANT, value=150)
    best = (-1, None)
    for k in np.arange(CONFIG["headScale"][0], CONFIG["headScale"][1], 0.0025):
        T = cv2.resize(Mgray, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        Tm = cv2.resize(tmask_full * 255, None, fx=k, fy=k, interpolation=cv2.INTER_NEAREST)
        if T.shape[0] >= G.shape[0] * 0.6 or T.shape[1] >= G.shape[1]: break
        r = cv2.matchTemplate(G[: int(G.shape[0] * 0.6)], T, cv2.TM_CCOEFF_NORMED, mask=Tm)
        r[~np.isfinite(r)] = -1
        _, mv, _, ml = cv2.minMaxLoc(r)
        if mv > best[0]: best = (mv, (k, ml[0] - 40, ml[1] - 40))
    if best[1] is None: print("skip (head not found)", p.name); continue
    score, (k, x, y) = best
    poses[p.stem] = {"file": f"poses/{p.name}", "w": w, "h": h, "head": {"x": int(x), "y": int(y), "k": round(float(k), 4)}, "score": round(float(score), 3)}
    if p.stem in CONFIG.get("noFaceOverlay", []): poses[p.stem]["faceOverlay"] = False
    print(f"{p.stem}: head k={k:.4f} at {x},{y} score {score:.3f}" + ("   <- low: check this pose" if score < 0.8 else ""))
    # erase the pose's own drawn head under the animated head, so no second head shows
    # when the animated one tilts or bobs (keep everything below the chin: neck + clothes)
    if poses[p.stem].get("faceOverlay", True):
        hm = ((Ma > 0.25) & (rows < CHIN)).astype(np.uint8)
        hm = cv2.resize(hm * 255, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        hm = cv2.dilate((hm > 40).astype(np.uint8), np.ones((CONFIG["eraseGrow"],) * 2, np.uint8))
        full = np.zeros((h, w), np.uint8)
        X0, Y0 = int(x), int(y)
        ys0, xs0 = max(0, Y0), max(0, X0)
        ys1, xs1 = min(h, Y0 + hm.shape[0]), min(w, X0 + hm.shape[1])
        full[ys0:ys1, xs0:xs1] = hm[ys0 - Y0:ys1 - Y0, xs0 - X0:xs1 - X0]
        # the grown mask must not reach below the chin, or a gap opens where the animated neck fades out
        full[max(0, int(Y0 + CHIN * k)):] = 0
        if PT:
            # the pose's ponytail can stick out further than the animated head: above the chin,
            # also erase dark hair pixels up to ~25 px on the ponytail side
            grow = np.zeros((h, w), np.uint8)
            for d in range(1, 26):
                if PT.get("side", "right") == "right": grow[:, d:] = np.maximum(grow[:, d:], full[:, :-d])
                else: grow[:, :-d] = np.maximum(grow[:, :-d], full[:, d:])
            dark = (cv2.cvtColor(A[..., :3], cv2.COLOR_BGR2GRAY) < 130) & (A[..., 2] < 150)  # hair + its soft edge, not red clothes
            full = np.maximum(full, (grow.astype(bool) & dark).astype(np.uint8))
        soft = cv2.GaussianBlur(full.astype(np.float32), (0, 0), 1.0)
        A = A.copy(); A[..., 3] = (A[..., 3] * (1 - np.clip(soft, 0, 1))).astype(np.uint8)
        poses[p.stem]["erased"] = True
    cv2.imwrite(str(OUT / "poses" / p.name), A)
    # check image: pose + master head on top, upscaled 2x
    S = 2
    big = cv2.resize(flat, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
    hk = k * S
    Hr = cv2.resize(Mrgb, None, fx=hk, fy=hk, interpolation=cv2.INTER_AREA)
    Ha = cv2.resize((Ma * neck).astype(np.float32), None, fx=hk, fy=hk, interpolation=cv2.INTER_AREA)[..., None]
    X, Y = int(x * S), int(y * S)
    y0, x0 = max(0, Y), max(0, X)
    y1, x1 = min(big.shape[0], Y + Hr.shape[0]), min(big.shape[1], X + Hr.shape[1])
    sub = big[y0:y1, x0:x1].astype(float)
    hr = Hr[y0 - Y:y1 - Y, x0 - X:x1 - X]; ha = Ha[y0 - Y:y1 - Y, x0 - X:x1 - X]
    big[y0:y1, x0:x1] = (sub * (1 - ha) + hr * ha).astype(np.uint8)
    checks.append(big[: int(big.shape[0] * 0.5)])

if not poses: sys.exit(f"no poses found in {P / 'poses'} (pose_*.png)")
json.dump({"headSize": [MW, MH], "heads": names, "poses": poses}, open(OUT / "puppet.json", "w"), indent=1)
Hh = max(c.shape[0] for c in checks)
checks = [cv2.copyMakeBorder(c, 0, Hh - c.shape[0], 4, 4, cv2.BORDER_CONSTANT, value=(255, 255, 255)) for c in checks]
cv2.imwrite(str(OUT / "check_heads.png"), np.hstack(checks))
print(f"-> {OUT}/puppet.json · LOOK at {OUT}/check_heads.png (the head must sit exactly on every pose)")
