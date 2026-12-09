"""Cut each cell of a Gemini / Nano Banana 'parts sheet' (a grid of the same head on green, only the mouth or
the eyes change) and paste its feature onto the master head, aligned automatically. Writes one full-size head
per cell (mouth_A.png, eyes_up.png...), ready for prep_puppet.py.

Usage:
  .venv/bin/python pipeline/puppet/patch_from_sheet.py host/pieces/head_master.png SHEET host/pieces \
      name1,name2,... --region mouth|eyes|eyesfull [--preview out/check-mouths.png]
  Cells are read left-to-right, top-to-bottom; give exactly one name per cell.
  --box x0,y0,x1,y1   where the feature is on YOUR master head (pixels). The default boxes were tuned on one
                      front-view head; if the pasted patch misses the mouth/eyes, set --box.
  --rect              paste a rectangle instead of a soft ellipse;  --feather N  softer/harder edge
"""
import argparse, sys
from pathlib import Path
import cv2, numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("master"); ap.add_argument("sheet"); ap.add_argument("outdir"); ap.add_argument("names")
ap.add_argument("--region", default="mouth")
ap.add_argument("--preview")
ap.add_argument("--box", help="x0,y0,x1,y1 in master pixels (overrides region box)")
ap.add_argument("--feather", type=float, default=6)
ap.add_argument("--rect", action="store_true")
ap.add_argument("--smax", type=float, default=2.6)
a = ap.parse_args()
names = a.names.split(",")

M = cv2.imread(a.master)                       # BGR
S = cv2.imread(a.sheet)
def greenmask(img):
    b, g, r = [img[..., i].astype(int) for i in range(3)]
    return (g > 170) & (r < 130) & (b < 130)

# ---- find cells
gs = greenmask(S)
def runs(idx):
    out, s, p = [], idx[0], idx[0]
    for x in idx[1:]:
        if x != p + 1: out.append((s, p)); s = x
        p = x
    out.append((s, p)); return [r for r in out if r[1] - r[0] > 40]
cols = runs(np.where((~gs).sum(0) > 20)[0]); rows = runs(np.where((~gs).sum(1) > 20)[0])
cells = [(x0, y0, x1, y1) for (y0, y1) in rows for (x0, x1) in cols]
if len(cells) != len(names):
    sys.exit(f"found {len(cells)} cells, expected {len(names)}")

# ---- feature box in master (fraction of head) : where the feature lives
gm = greenmask(M)
ys, xs = np.where(~gm)
hx0, hx1, hy0, hy1 = xs.min(), xs.max(), ys.min(), ys.max()
H = hy1 - hy0; W = hx1 - hx0
if a.region == "mouth":
    fy0, fy1, fx0, fx1 = 0.635, 0.775, 0.36, 0.64   # tuned on head_master
else:
    fy0, fy1, fx0, fx1 = 0.40, 0.56, 0.24, 0.76
box = (int(hx0 + fx0 * W), int(hy0 + fy0 * H), int(hx0 + fx1 * W), int(hy0 + fy1 * H))
if a.box: box = tuple(int(v) for v in a.box.split(','))
PAD = 400
Mpad = cv2.copyMakeBorder(M, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(0, 255, 0))

Mg = cv2.cvtColor(Mpad, cv2.COLOR_BGR2GRAY)
out = Path(a.outdir); out.mkdir(parents=True, exist_ok=True)
previews = []
for (x0, y0, x1, y1), name in zip(cells, names):
    C = S[y0:y1 + 1, x0:x1 + 1]
    Cg = cv2.cvtColor(C, cv2.COLOR_BGR2GRAY)
    cmask = (~greenmask(C)).astype(np.uint8)
    # hide the changing feature from the matcher (center band of the cell)
    h, w = Cg.shape
    if a.region == "mouth":
        cmask[int(h * 0.30):int(h * 0.75), int(w * 0.25):int(w * 0.75)] = 0
    elif a.region == "eyesfull":
        cmask[int(h * 0.36):int(h * 0.60), :] = 0
        cmask[int(h * 0.62):int(h * 0.78), int(w * 0.3):int(w * 0.7)] = 0
    else:
        cmask[int(h * 0.30):int(h * 0.72), :] = 0
    best = (-1, None)
    cy, cx = np.where(cmask0 := (~greenmask(C)))
    s0 = (hy1 - hy0) / (cy.max() - cy.min() + 1)
    lo, hi = (s0 * 0.92, s0 * 1.08) if a.region == "eyesfull" else (1.0, a.smax)
    for s in np.arange(lo, hi, 0.01):
        T = cv2.resize(Cg, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
        Tm = cv2.resize(cmask * 255, None, fx=s, fy=s, interpolation=cv2.INTER_NEAREST)
        if T.shape[0] >= Mg.shape[0] or T.shape[1] >= Mg.shape[1]: break
        r = cv2.matchTemplate(Mg, T, cv2.TM_CCORR_NORMED, mask=Tm)
        r[~np.isfinite(r)] = -1
        _, mv, _, ml = cv2.minMaxLoc(r)
        if mv > best[0]: best = (mv, (s, ml))
    score, (s, (ox, oy)) = best
    Cs = cv2.resize(C, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
    # place scaled cell onto a canvas the size of the master
    canvas = Mpad.copy()
    ch, cw = Cs.shape[:2]
    canvas[oy:oy + ch, ox:ox + cw] = Cs
    canvas = canvas[PAD:-PAD, PAD:-PAD]
    ox -= PAD; oy -= PAD
    # skin colour match inside the box ring
    bx0, by0, bx1, by1 = box
    feather = np.zeros(M.shape[:2], np.float32)
    if a.rect:
        feather[by0:by1, bx0:bx1] = 1
    else:
        cv2.ellipse(feather, ((bx0 + bx1) // 2, (by0 + by1) // 2), ((bx1 - bx0) // 2, (by1 - by0) // 2), 0, 0, 360, 1, -1)
    feather = cv2.GaussianBlur(feather, (0, 0), a.feather)
    # compare skin only (ignore ink lines / mouth) inside the blended area
    lumM = cv2.cvtColor(M, cv2.COLOR_BGR2GRAY); lumC = cv2.cvtColor(canvas, cv2.COLOR_BGR2GRAY)
    skin = (feather > 0.05) & (lumM > 140) & (lumC > 140)
    diff = np.median(M[skin].astype(float), 0) - np.median(canvas[skin].astype(float), 0)
    canvas = np.clip(canvas.astype(float) + diff * (feather[..., None] > 0), 0, 255)
    res = (M * (1 - feather[..., None]) + canvas * feather[..., None]).astype(np.uint8)
    cv2.imwrite(str(out / f"{name}.png"), res)
    print(f"{name}: match {score:.3f} scale {s:.2f} at {ox},{oy}")
    previews.append(cv2.resize(res[box[1] - 120:box[3] + 80, box[0] - 120:box[2] + 120], None, fx=0.6, fy=0.6))

if a.preview:
    hmax = max(p.shape[0] for p in previews)
    row = [cv2.copyMakeBorder(p, 0, hmax - p.shape[0], 4, 4, cv2.BORDER_CONSTANT, value=(255, 255, 255)) for p in previews]
    half = (len(row) + 1) // 2
    top = np.hstack(row[:half]); bot = np.hstack(row[half:] + [np.full_like(row[0], 255)] * (half - len(row[half:])))
    cv2.imwrite(a.preview, np.vstack([top, bot]))
