"""Quality checks.  Run with the project venv:  .venv/bin/python pipeline/check.py <step> public/stories/<id>
  photos  -> out/check-photos.jpg : contact sheet of assets/ with file names (LOOK at it: is each key the right picture?)
  voice   -> prints SCRIPT vs HEARD for every chunk (Whisper large). Fix misreads by rewording, then re-run voice.
  host    -> out/check-host.jpg : how your host looks in the corner box, full screen and talking (no story needed)
  frames  -> out/check-frames.jpg : one frame per shot (+ cover next to it) and the loudness of final.mp4 (want -14 LUFS)
"""
import glob, json, os, subprocess, sys
from PIL import Image, ImageDraw

step, S = sys.argv[1], (sys.argv[2].rstrip('/') if len(sys.argv) > 2 else '')
os.makedirs('out', exist_ok=True)

def sheet(ims, cols, path, names=None):
    w, h = ims[0].size
    out = Image.new('RGB', (cols * w, ((len(ims) + cols - 1) // cols) * h), 'white')
    for i, im in enumerate(ims):
        out.paste(im, ((i % cols) * w, (i // cols) * h))
        if names:
            d = ImageDraw.Draw(out); x, y = (i % cols) * w + 6, (i // cols) * h + 6
            d.rectangle([x - 4, y - 4, x + 8 * len(names[i]) + 4, y + 16], fill='black'); d.text((x, y), names[i], fill='yellow')
    out.save(path); print('->', path)

if step == 'photos':
    fs = sorted(glob.glob(f'{S}/assets/*.jpg')); ims = []
    for f in fs:
        im = Image.open(f).convert('RGB'); im.thumbnail((360, 360))
        c = Image.new('RGB', (360, 360), 'white'); c.paste(im, (0, 0)); ims.append(c)
    sheet(ims, 4, 'out/check-photos.jpg', [os.path.basename(f) for f in fs])

elif step == 'host':
    fr = [Image.open(f'public/theme/talk/{n:02d}.jpg').convert('RGB') for n in (1, 10, 20)]
    def corner(im):                                         # same crop as HostCorner in video/src/Host.tsx
        c = im.resize((1440, 900)).crop((720 - 125, 250 - 125, 720 + 125, 250 + 125)).resize((480, 480))
        m = Image.new('L', c.size, 0); ImageDraw.Draw(m).ellipse([0, 0, 479, 479], fill=255)
        out = Image.new('RGB', (480, 853), (18, 13, 36)); out.paste(c, (0, 180), m); return out
    full = lambda im: im.resize((3072, 1920)).crop((996, 0, 996 + 1080, 1920)).resize((480, 853))   # HostFull
    sheet([corner(fr[0]), full(fr[0]), full(fr[1]), full(fr[2])], 4, 'out/check-host.jpg', ['corner (rest)', 'full (frame 01, mouth closed)', 'talking 10', 'talking 20'])
    print('The face must fill the round corner box, and frame 01 must have the mouth closed.')

elif step == 'voice':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import stt
    for it in json.load(open(f'{S}/.tts/chunkjobs.json'))['items']:
        r = stt.transcribe(it['out'], 'large')
        print('SCRIPT:', it['text']); print('HEARD: ', r['text'].strip()); print()

elif step == 'frames':
    t = json.load(open(f'{S}/timeline.json')); ims = []; names = []
    for bi, b in enumerate(t['beats']):
        for si, s in enumerate(b['shots']):
            p = f'out/_f{len(ims):02d}.jpg'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(s['start'] + 0.7), '-i', f'{S}/final.mp4', '-frames:v', '1', '-vf', 'scale=270:480', p], check=True)
            ims.append(Image.open(p).convert('RGB')); names.append(f'b{bi}s{si}'); os.remove(p)
            nxt = b['shots'][si + 1]['start'] if si + 1 < len(b['shots']) else (t['beats'][bi + 1]['start'] if bi + 1 < len(t['beats']) else t['total'])
            if nxt - s["start"] < 0.6: print(f'  ! beat {bi} shot {si} is on screen only {nxt - s["start"]:.2f}s (move its "at" word earlier)')
    cov = Image.open(f'{S}/cover.jpg').convert('RGB').resize((270, 480)); ims.append(cov); names.append('COVER')
    sheet(ims, 8, 'out/check-frames.jpg', names)
    r = subprocess.run(['ffmpeg', '-nostats', '-i', f'{S}/final.mp4', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    lufs = [l for l in r.splitlines() if l.strip().startswith('I:')]
    print('duration', t['total'], 's · loudness', lufs[-1].strip() if lufs else '?', '(want about -14 LUFS)')
