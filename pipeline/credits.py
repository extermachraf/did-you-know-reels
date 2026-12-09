"""Writes <story>/credits.txt (music + every photo used) for the caption.  Usage: .venv/bin/python pipeline/credits.py public/stories/<id>"""
import json, sys
st = sys.argv[1]; c = json.load(open(f'{st}/assets/credits.json')); d = json.load(open(f'{st}/script.json'))
used = sorted({s['src'].split('/')[-1].rsplit('.', 1)[0] for b in d['beats'] for s in b.get('shots', []) if s.get('type') == 'photo'} | {d.get('cover', {}).get('photo', '/x.').split('/')[-1].rsplit('.', 1)[0]} - {'x'})
music = 'Music: made by code (saga theme), no licence needed' if d.get('theme') == 'saga' else 'Music: "Hidden Agenda" by Kevin MacLeod (incompetech.com), CC BY 4.0'
lines = [music, 'Photos (Wikimedia Commons):']
for k in [k for k in used if k in c]:   # images made by code (no credit needed) are skipped
    x = c[k]; a = x['author'] if x['author'] and 'Unknown' not in x['author'] else 'unknown author'
    name = x['file'].rsplit('.', 1)[0]
    lines.append(f"- {name[:70]}: {a[:60]}, {x['license']}")
open(f'{st}/credits.txt', 'w').write('\n'.join(lines) + '\n'); print('\n'.join(lines))
