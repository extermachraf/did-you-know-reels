"""Draw a simple placeholder host for the saga theme, as the same green-screen pieces you would make with
Gemini / Nano Banana (head_master, mouths, eyes, poses). So a first saga render works before you have a host.

Usage: .venv/bin/python pipeline/puppet/placeholder.py [OUT_DIR]      (default out/placeholder-host)
Then:  .venv/bin/python pipeline/puppet/prep_puppet.py out/placeholder-host     -> public/saga/host/
Replace it with your own character: .claude/skills/make-saga-reel/HOST.md
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw

OUT = sys.argv[1] if len(sys.argv) > 1 else "out/placeholder-host"
GREEN, INK, SKIN, WHITE = (0, 255, 0), (20, 18, 16), (242, 210, 174), (250, 246, 236)
LIP, ROBE, SCARF = (120, 30, 30), (43, 58, 85), (210, 58, 34)
os.makedirs(f"{OUT}/pieces/poses", exist_ok=True)

EYES = [(415, 455), (609, 455)]  # centres (viewer's left, right)


def head(mouth="rest", eyes="open"):
    im = Image.new("RGB", (1024, 1024), GREEN); d = ImageDraw.Draw(im)
    d.ellipse((262, 150, 762, 600), fill=INK)                                   # hair behind
    d.rectangle((442, 690, 582, 1024), fill=SKIN); d.line((442, 690, 442, 1024), INK, 12); d.line((582, 690, 582, 1024), INK, 12)
    d.ellipse((300, 190, 724, 800), fill=SKIN, outline=INK, width=12)           # face
    d.chord((292, 150, 732, 560), 180, 360, fill=INK)                           # hair on top
    for (x, y) in EYES:
        d.line((x - 55, y - 62, x + 45, y - 52) if x < 512 else (x - 45, y - 52, x + 55, y - 62), INK, 16)   # brows
        if eyes in ("open", "side_right", "up", "half"):
            px, py = {"side_right": (22, 0), "up": (0, -16)}.get(eyes, (0, 0))
            d.ellipse((x - 46, y - 32, x + 46, y + 32), fill=WHITE, outline=INK, width=8)
            d.ellipse((x + px - 18, y + py - 18, x + px + 18, y + py + 18), fill=INK)
            if eyes == "half": d.rectangle((x - 50, y - 36, x + 50, y), fill=SKIN); d.line((x - 46, y, x + 46, y), INK, 9)
        elif eyes == "wide":
            d.ellipse((x - 54, y - 44, x + 54, y + 44), fill=WHITE, outline=INK, width=8)
            d.ellipse((x - 10, y - 10, x + 10, y + 10), fill=INK)
        elif eyes == "closed":
            d.arc((x - 46, y - 30, x + 46, y + 30), 20, 160, INK, 10)
        elif eyes == "happy":
            d.arc((x - 46, y - 20, x + 46, y + 50), 200, 340, INK, 12)
    m = {"rest": None, "A": (450, 605, 574, 705), "A_big": (425, 595, 599, 735), "E": (425, 625, 599, 675), "O": (477, 605, 547, 695),
         "U": (490, 628, 534, 672), "F": (455, 628, 569, 668), "L": (465, 626, 559, 670)}
    if mouth in ("rest", "M"):
        d.line((462, 650, 562, 650), INK, 18 if mouth == "M" else 10)
    else:
        d.ellipse(m[mouth], fill=LIP, outline=INK, width=9)
        if mouth in ("E", "F", "A_big"):
            x0, y0, x1, y1 = m[mouth]; d.rectangle((x0 + 22, y0 + 8, x1 - 22, y0 + 22), fill=WHITE)
    return im


def key(im):  # green -> transparent
    a = np.array(im.convert("RGBA"))
    a[..., 3] = np.where((a[..., 1] > 200) & (a[..., 0] < 60) & (a[..., 2] < 60), 0, 255)
    return Image.fromarray(a)


master = head()
master.save(f"{OUT}/pieces/head_master.png")
for mo in ["rest", "A", "A_big", "E", "O", "U", "M", "F", "L"]:
    head(mouth=mo).save(f"{OUT}/pieces/mouth_{mo}.png")
for ey in ["half", "closed", "side_right", "up", "wide", "happy"]:
    head(eyes=ey).save(f"{OUT}/pieces/eyes_{ey}.png")

K, HX, HY = 0.2, 78, -4                       # head size and place on every pose
small = key(master).resize((round(1024 * K),) * 2, Image.LANCZOS)
SL, SR = (88, 215), (272, 215)                # shoulders (viewer's left / right)
ARMS = {                                      # each arm: elbow, hand
    "neutral":     [((78, 320), (72, 420)), ((282, 320), (288, 420))],
    "talk":        [((78, 320), (72, 420)), ((250, 320), (205, 270))],
    "point_left":  [((50, 250), (14, 236)), ((282, 320), (288, 420))],
    "point_right": [((78, 320), (72, 420)), ((310, 250), (346, 236))],
    "point_up":    [((78, 320), (72, 420)), ((318, 170), (306, 70))],
    "think":       [((78, 320), (72, 420)), ((255, 300), (190, 228))],
    "shrug":       [((36, 300), (22, 248)), ((324, 300), (338, 248))],
    "mind_blown":  [((40, 190), (102, 96)), ((320, 190), (258, 96))],
}
for name, arms in ARMS.items():
    im = Image.new("RGBA", (360, 560), GREEN + (255,)); d = ImageDraw.Draw(im)
    d.polygon([(36, 560), (70, 205), (140, 178), (220, 178), (290, 205), (324, 560)], fill=ROBE, outline=INK, width=5)
    d.polygon([(150, 182), (180, 260), (210, 182)], fill=WHITE, outline=INK, width=3)
    im.alpha_composite(small, (HX, HY))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((128, 168, 232, 196), 12, fill=SCARF, outline=INK, width=4)
    for (sh, (el, ha)) in zip((SL, SR), arms):
        for w, c in ((34, INK), (24, ROBE)): d.line([sh, el, ha], fill=c, width=w, joint="curve")
        d.ellipse((ha[0] - 15, ha[1] - 15, ha[0] + 15, ha[1] + 15), fill=SKIN, outline=INK, width=4)
    if name in ("point_left", "point_right"):   # a pointing finger
        x, y = arms[1 if name != "point_left" else 0][1]
        tip = (x - 24, y - 4) if name == "point_left" else (x + 24, y - 4)
        d.line([(x, y), tip], fill=INK, width=12); d.line([(x, y), tip], fill=SKIN, width=6)
    if name == "point_up":                         # an open raised palm ("listen to this"), four fingers spread
        x, y = arms[1][1]
        for dx in (-12, -4, 4, 12):
            tip = (x + dx * 1.6, y - 30)
            d.line([(x + dx, y - 6), tip], fill=INK, width=10); d.line([(x + dx, y - 6), tip], fill=SKIN, width=5)
        d.ellipse((x - 17, y - 17, x + 17, y + 17), fill=SKIN, outline=INK, width=4)
    im.convert("RGB").save(f"{OUT}/pieces/poses/pose_{name}.png")   # green background: prep_puppet keys it out
print(f"placeholder host pieces -> {OUT}/pieces  (now: .venv/bin/python pipeline/puppet/prep_puppet.py {OUT})")
