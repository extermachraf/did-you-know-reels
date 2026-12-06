"""Story voice + timings.  Usage: .venv/bin/python pipeline/voice.py public/stories/001-first-bug
Reads script.json and writes:
  voice.wav      the story narration
With Chatterbox the beats are spoken together in long chunks (about 55 words), so the voice keeps its flow,
its breaths and its feeling across sentences; Whisper then finds where every word and beat falls.
  timeline.json  when every beat and every word starts and ends (seconds) -> used by Remotion
"""
import json, re, sys, os
import numpy as np, soundfile as sf

SR = 24000
LEAD, GAP, TAIL = 0.15, 0.45, 0.9          # silence before the voice, between chunks (a breath), after the story
CHUNK_WORDS = 55                           # Chatterbox: max words spoken in one go

story = sys.argv[1]
S = json.load(open(os.path.join(story, 'script.json')))
pipes = {}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def kokoro(text, voice):
    from kokoro import KPipeline               # optional flat voice (pip install kokoro); Chatterbox is the default
    lang = voice['name'][0]                    # a = American, b = British
    if lang not in pipes: pipes[lang] = KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M')
    audio, words, t = [], [], 0.0
    for r in pipes[lang](text, voice=voice['name'], speed=voice.get('speed', 1.0)):
        a = r.audio.numpy() if hasattr(r.audio, 'numpy') else np.asarray(r.audio)
        for tok in (r.tokens or []):
            if not re.search(r'\w', tok.text):                     # punctuation: stick it to the word before (captions break there)
                if words and tok.text.strip(): words[-1]['w'] += tok.text.strip()
                continue
            if tok.start_ts is None: continue
            words.append({'w': tok.text, 'start': round(t + tok.start_ts, 3), 'end': round(t + (tok.end_ts or tok.start_ts + 0.2), 3)})
        audio.append(a); t += len(a) / SR
    return np.concatenate(audio), words

def align(text, wav_path):
    """Word times for a clip whose voice has no timings (Chatterbox): Whisper hears it, then the times are put on the script's own words."""
    import mlx_whisper, difflib
    r = mlx_whisper.transcribe(wav_path, path_or_hf_repo='mlx-community/whisper-small.en-mlx', word_timestamps=True)
    heard = [w for seg in r['segments'] for w in seg['words']]
    mine = text.replace('...', '... ').split()
    n = lambda s: re.sub(r'[^\w]', '', s.lower())
    sm = difflib.SequenceMatcher(a=[n(w) for w in mine], b=[n(w['word']) for w in heard], autojunk=False)
    times = [None] * len(mine)
    for a, b, size in sm.get_matching_blocks():
        for k in range(size): times[a + k] = (heard[b + k]['start'], heard[b + k]['end'])
    for i in range(len(mine)):                 # words Whisper missed or heard differently: place them between their neighbours
        if times[i] is None:
            prev = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
            nxt = next((times[j][0] for j in range(i + 1, len(mine)) if times[j]), prev + 0.3)
            times[i] = (prev, max(prev + 0.05, min(nxt, prev + 0.4)))
    return [{'w': w, 'start': round(s, 3), 'end': round(e, 3)} for w, (s, e) in zip(mine, times)]

def chatterbox_batch(texts, voice, tag):
    import subprocess, tempfile, librosa
    tmp = os.path.join(story, '.tts'); os.makedirs(tmp, exist_ok=True)
    items = [{'text': t, 'out': os.path.join(tmp, f'{tag}{i:02d}.wav')} for i, t in enumerate(texts)]
    jobs = os.path.join(tmp, f'{tag}jobs.json')
    try: old = json.load(open(jobs))
    except Exception: old = None
    # keep the takes whose text and voice settings did not change; only re-speak the changed chunks
    keep = set()
    if old and old.get('voice') == voice:
        for it, o in zip(items, old.get('items', [])):
            if o['text'] == it['text'] and o['out'] == it['out'] and os.path.exists(it['out']): keep.add(it['out'])
    todo = [it for it in items if it['out'] not in keep]
    json.dump({'voice': voice, 'items': items}, open(jobs, 'w'))
    if todo:
        part = os.path.join(tmp, f'{tag}todo.json'); json.dump({'voice': voice, 'items': todo}, open(part, 'w'))
        print(f'speaking {len(todo)} of {len(items)} chunks (the others are unchanged)')
        subprocess.run([os.path.join(ROOT, '.venv-chatterbox/bin/python'), os.path.join(ROOT, 'pipeline/tts_chatterbox.py'), part], check=True)
    else:
        print('voice unchanged: reusing the last recording')
    out = []
    for it in items:
        if it['out'] in keep:
            out.append((sf.read(it['out'], dtype='float32')[0], align(it['text'], it['out']))); continue
        a, sr = sf.read(it['out'], dtype='float32')
        if sr != SR: a = librosa.resample(a, orig_sr=sr, target_sr=SR)
        a, _ = librosa.effects.trim(a, top_db=40)               # cut silence at the ends
        a = np.pad(a, (int(0.05 * SR), int(0.05 * SR)))
        sf.write(it['out'], a, SR)
        out.append((a, align(it['text'], it['out'])))
    return out

def speak_all(texts, voice, tag):
    if voice.get('engine', 'kokoro') == 'chatterbox': return chatterbox_batch(texts, voice, tag)
    return [kokoro(t, voice) for t in texts]

norm = lambda s: re.sub(r'[^\w]', '', s.lower())
def mark_keys(words, keys):
    toks = [norm(w['w']) for w in words]
    for k in keys:
        kk = [norm(x) for x in k.split()]
        for i in range(len(toks) - len(kk) + 1):
            if toks[i:i + len(kk)] == kk:
                for j in range(i, i + len(kk)): words[j]['key'] = True

split = lambda text: text.replace('...', '... ').split()
B = S['beats']
if S['voice'].get('engine') == 'chatterbox':     # group beats into chunks
    chunks, cur, n = [], [], 0
    for i, b in enumerate(B):
        k = len(split(b['text']))
        if cur and (n + k > CHUNK_WORDS or b.get('newChunk')): chunks.append(cur); cur, n = [], 0
        cur.append(i); n += k
    chunks.append(cur)
else:
    chunks = [[i] for i in range(len(B))]
spoken = speak_all([' '.join(B[i]['text'] for i in c) for c in chunks], S['voice'], 'chunk')

out, beats, allw, t = [np.zeros(int(LEAD * SR), np.float32)], [], [], LEAD
for c, (a, w) in zip(chunks, spoken):
    k = 0
    for i in c:                                   # hand the chunk's words back to their beats
        n = len(split(B[i]['text'])) if len(c) > 1 else len(w)
        bw = w[k:k + n]; k += n
        mark_keys(bw, B[i].get('keys', []))
        for x in bw: x['start'] = round(x['start'] + t, 3); x['end'] = round(x['end'] + t, 3); x['beat'] = i
        start = t if i == c[0] else bw[0]['start'] - 0.12
        shots = []
        for j, sh in enumerate(B[i].get('shots') or [B[i]['show']]):   # a beat shows one or more shots; "at" = the word where a shot starts
            sh = dict(sh)
            if sh.get('type') == 'photo':
                f = os.path.join(story, sh['src'])
                if not os.path.exists(f): sh['missing'] = True
                else:                                  # image size, so the template can frame it like a print
                    import subprocess
                    wh = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().split(',')
                    sh['w'], sh['h'] = int(wh[0]), int(wh[1])
            if j == 0: sh['start'] = round(start, 3)
            else:
                hit = next((x for x in bw if norm(x['w']) == norm(sh.get('at', '')) and x['start'] > shots[-1]['start']), None)
                if not hit: print('  ! word not found for shot:', sh.get('at'), 'in beat', i); continue
                sh['start'] = round(hit['start'] - 0.06, 3)
            shots.append(sh)
        beats.append({'start': round(start, 3), 'end': round(bw[-1]['end'] if bw else t, 3), 'shots': shots})
        allw += bw
    out.append(a.astype(np.float32)); t += len(a) / SR
    out.append(np.zeros(int(GAP * SR), np.float32)); t += GAP
story_end = t - GAP + TAIL
voice = np.concatenate(out)[:int(story_end * SR)]
voice = np.pad(voice, (0, max(0, int(story_end * SR) - len(voice))))
sf.write(os.path.join(story, 'voice.wav'), voice, SR)

tl = {'title': S['title'], 'year': S['year'], 'hook': S.get('hook'), 'words': allw, 'beats': beats, 'storyEnd': round(story_end, 3), 'advert': None, 'total': round(story_end, 3)}
json.dump(tl, open(os.path.join(story, 'timeline.json'), 'w'), indent=1, ensure_ascii=False)
print(f"{len(chunks)} chunks · story {story_end:.1f}s · total {tl['total']:.1f}s · {len(allw)} words")
