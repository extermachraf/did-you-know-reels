"""Cut every figure out of a green-screen sheet into transparent PNGs.

Usage: .venv/bin/python pipeline/puppet/cut_figures.py SHEET host/pieces/poses pose_neutral,pose_talk,... [--preview PNG]
Figures are taken left-to-right, top-to-bottom. Green edges are de-spilled.
"""
import argparse
from pathlib import Path
import cv2, numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("sheet"); ap.add_argument("outdir"); ap.add_argument("names")
ap.add_argument("--preview")
a = ap.parse_args()
names = a.names.split(",")

S = cv2.imread(a.sheet)
b, g, r = [S[..., i].astype(int) for i in range(3)]
# soft key: how "green" each pixel is
greenness = np.clip((g - np.maximum(r, b) - 40) / 60.0, 0, 1)
alpha = (1 - greenness)
fg = (alpha > 0.5).astype(np.uint8)
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
big = [i for i in range(1, n) if st[i, 4] > 5000]
big.sort(key=lambda i: (st[i, 1] // 200, st[i, 0]))
if len(big) != len(names):
    raise SystemExit(f"found {len(big)} figures, expected {len(names)}")

# de-spill: pull green down to the max of red/blue
D = S.copy().astype(int)
D[..., 1] = np.minimum(D[..., 1], np.maximum(D[..., 0], D[..., 2]) + 10)
out = Path(a.outdir); out.mkdir(parents=True, exist_ok=True)
tiles = []
for i, name in zip(big, names):
    x, y, w, h = st[i, :4]
    pad = 6
    x0, y0, x1, y1 = max(0, x - pad), max(0, y - pad), min(S.shape[1], x + w + pad), min(S.shape[0], y + h + pad)
    keep = cv2.dilate((lab == i).astype(np.uint8), np.ones((5, 5), np.uint8))[y0:y1, x0:x1]
    al = (alpha[y0:y1, x0:x1] * keep * 255).astype(np.uint8)
    rgba = np.dstack([D[y0:y1, x0:x1].astype(np.uint8), al])
    cv2.imwrite(str(out / f"{name}.png"), rgba)
    bg = np.full((y1 - y0, x1 - x0, 3), (205, 225, 235), np.uint8)
    f = al[..., None] / 255.0
    tiles.append((bg * (1 - f) + rgba[..., :3] * f).astype(np.uint8))
    print(name, "size", x1 - x0, "x", y1 - y0)

if a.preview:
    H = max(t.shape[0] for t in tiles)
    tiles = [cv2.copyMakeBorder(t, 0, H - t.shape[0], 6, 6, cv2.BORDER_CONSTANT, value=(255, 255, 255)) for t in tiles]
    cv2.imwrite(a.preview, np.hstack(tiles))
