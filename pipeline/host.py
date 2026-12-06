"""Make the host frames: public/theme/talk/01.jpg … 40.jpg (1920×1200).

The host is YOUR character (no host is shipped with this repo). Two ways:

  1) From your own talking clip (Blender render, animation, a filmed puppet, anything you own):
       npm run host -- path/to/my-host.mp4 [--start 0] [--face-x 0.5] [--face-y 0.3] [--face-h 0.25]
     It takes 40 frames (24 fps, about 1.7 s of talking) from --start seconds, and moves/scales them so the
     face sits where the template expects it (round corner box, full-screen ending, "split" cover).
       --face-x / --face-y   where the CENTRE of the face is in your clip, as a fraction of width / height
       --face-h              how tall the face is (top of head to chin), as a fraction of the clip's height
     Frame 01 is the "resting" frame (shown when nobody talks): start your clip on a closed mouth,
     or pick another frame with --rest 12.

  2) A simple placeholder face drawn by code (so a first render works before you have a host):
       npm run host -- --placeholder

Then LOOK at the result:  .venv/bin/python pipeline/check.py host   ->  out/check-host.jpg
"""
import argparse, glob, math, os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFilter

W, H, N = 1920, 1200, 40
FACE_X, FACE_Y, FACE_H = 960, 345, 300      # where the template looks for the face, top of head to chin (see video/src/Host.tsx)
OUT = 'public/theme/talk'

def save(frames):
    os.makedirs(OUT, exist_ok=True)
    for f in glob.glob(f'{OUT}/*.jpg'): os.remove(f)
    for i, im in enumerate(frames, 1): im.convert('RGB').save(f'{OUT}/{i:02d}.jpg', quality=90)
    print(f'{len(frames)} frames -> {OUT}/  (now run: .venv/bin/python pipeline/check.py host)')

def placeholder():
    frames = []
    for i in range(N):
        im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
        for y in range(H):                                     # purple night gradient
            k = y / H; d.line([(0, y), (W, y)], fill=(int(59 - 40 * k), int(42 - 29 * k), int(110 - 74 * k)))
        d.ellipse([FACE_X - 420, FACE_Y + 230, FACE_X + 420, FACE_Y + 1100], fill=(58, 62, 82))       # body (dark, so the orange stickers stand out)
        r = 150; d.ellipse([FACE_X - r, FACE_Y - r, FACE_X + r, FACE_Y + r], fill=(253, 228, 200), outline=(29, 22, 51), width=10)
        for ex in (-62, 62):                                   # eyes, blink once per loop
            if i in (25, 26): d.line([FACE_X + ex - 22, FACE_Y - 40, FACE_X + ex + 22, FACE_Y - 40], fill=(29, 22, 51), width=9)
            else: d.ellipse([FACE_X + ex - 20, FACE_Y - 66, FACE_X + ex + 20, FACE_Y - 14], fill=(29, 22, 51))
        o = 0 if i == 0 else abs(math.sin(i * 0.9)) * 46 + 6     # frame 01 = mouth closed
        if o == 0: d.arc([FACE_X - 50, FACE_Y + 20, FACE_X + 50, FACE_Y + 80], 20, 160, fill=(29, 22, 51), width=9)
        else: d.ellipse([FACE_X - 44, FACE_Y + 50 - o / 2, FACE_X + 44, FACE_Y + 50 + o / 2], fill=(120, 30, 40), outline=(29, 22, 51), width=8)
        frames.append(im)
    save(frames)

def from_video(a):
    tmp = tempfile.mkdtemp()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a.start), '-i', a.video, '-vf', 'fps=24',
                    '-frames:v', str(N), f'{tmp}/%02d.png'], check=True)
    src = sorted(glob.glob(f'{tmp}/*.png'))
    if len(src) < N: raise SystemExit(f'only {len(src)} frames found: the clip needs at least {N / 24:.1f} s after --start')
    if a.rest: src.insert(0, src.pop(a.rest - 1))
    frames = []
    for p in src:
        im = Image.open(p).convert('RGB'); w, h = im.size
        k = FACE_H / (a.face_h * h)                            # scale so the face has the expected height
        im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
        x0, y0 = round(FACE_X - a.face_x * im.width), round(FACE_Y - a.face_y * im.height)
        bg = im.resize((W, H)).filter(ImageFilter.GaussianBlur(60))   # blurred copy fills any empty edge
        bg.paste(im, (x0, y0)); frames.append(bg)
    save(frames)

ap = argparse.ArgumentParser()
ap.add_argument('video', nargs='?'); ap.add_argument('--placeholder', action='store_true')
ap.add_argument('--start', type=float, default=0); ap.add_argument('--rest', type=int, default=0)
ap.add_argument('--face-x', type=float, default=0.5); ap.add_argument('--face-y', type=float, default=0.3)
ap.add_argument('--face-h', type=float, default=0.25)
a = ap.parse_args()
if a.placeholder: placeholder()
elif a.video: from_video(a)
else: ap.print_help()
