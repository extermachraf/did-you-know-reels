---
name: make-saga-reel
description: Make a short vertical "saga" video (Instagram Reel / TikTok / YouTube Short, about 30 s) in the ink-and-paper storytelling theme — washi paper, black ink cards, seals, pinned photo prints, a REAL STUDY / source card and YOUR 2D puppet host that talks with lip-sync. One true story per video (a study, a historic event, a real person), every fact sourced. Use when the user asks for a "saga reel", the saga / ink / puppet theme, or a Reel for a page that uses this theme.
---

# Make a saga Reel

A saga Reel tells **one real story in about 30 seconds** (85–95 words), hosted by your 2D puppet. Any niche works
(psychology, history, science, money, sport…), as long as the story is real: real people, a real place, a real year.
It ends with 4 files in `public/stories/<id>/`: `final.mp4`, `cover.jpg`, `caption.txt`, `credits.txt`.

Work **one Reel at a time**. Finish it, show the files to the user, wait for their OK before the next one.
Photos, sources, voice checks and the "never post for the user" rule are the same as in the `make-reel` skill.

## 0. Before the first saga Reel (once)
- `./setup.sh` has run. It also makes the saga music + sound effects (`public/saga/theme/`) and a **placeholder host**.
- **Page settings** in `video/src/saga/config.ts`: series `name` (on every cover), colours, `docStamp`. The handle comes
  from `video/src/brand.ts`. Ask the user for the name and handle if they are still the defaults.
- **The host**: a placeholder figure is fine for a test. For real posts the user makes their own character:
  follow [`HOST.md`](HOST.md) (Gemini / Nano Banana pieces → `npm run puppet -- host`). Then `npm run host-preview`
  and LOOK at a few frames of `out/host-preview.mp4` (every animation, with its name).
- `SUBJECTS.md` lists subjects already done. **Never repeat one.**

## 1. Pick the subject WITH the user
Propose 3 subjects in one line each, wait for their choice. A good saga subject:
- is a **real story with a twist** (a study with a surprising number, an event nobody remembers right, a myth that is wrong);
- hits the viewer **personally** ("Think everyone is looking at you?");
- is **true and checkable**: 2 good sources per fact (the original paper / official record when possible).
- Health or mental-health topics: no medical claims ("this cures…"); a small study is "a famous study", never "a law".

## 2. Research → `story.md`
Every fact with 2 sources (links), plus a **"careful"** list: myths you must NOT repeat, disputed numbers, fake quotes.

## 3. Script → `script.json` (copy `public/stories/example-saga/script.json` as the model)
Top level: `"theme": "saga"`, `"title"`, `"year"`, `"hook"` (big title for the first 3.2 s, ≤ ~4 words),
`"gap": 0.1`, `"voice"`, `"cover"`, `"beats"`.

**Simple, catchy English**: short lines, "you" language, words a 12-year-old non-native speaker gets at once.
Every line must make them want the next one. Beats:
1. **Hook** that hits the viewer personally + an open loop.
2. **Setup**: real place + year + who.
3. **Tension**: what happened next.
4. **The guess** (optional): what people expected.
5. **The truth / twist before ~15 s** (punch card with the number).
6. **Second surprise** ("And the craziest part? …").
7. **Name it + proof**: the effect / event name, a photo of the person, the doc card, the lesson in one line.
8. **Call to action**, always last, its own chunk (`"newChunk": true`): "…leave a like, and follow for more!"
   (the user may give their own signature line: use it every time).

Rules: numbers as digits ("23 percent", "1934"); `...` = dramatic pause; `keys` = words shown in the accent colour.

### Shots (each beat's `shots`; the first starts with the beat, the others on a word: `"at": "word"`)
- `{"type":"host","anim":"talk"}` — the puppet. Animations (`video/src/puppet/library.ts`):
  idle, talk, talk_calm, point_left, point_right, point_up, think, look_up, side_eye, shrug, mind_blown, shocked, laugh, zen.
  Reactions (shocked, mind_blown, laugh) get speed lines + a camera slam + shake; side_eye, look_up, zen get a close-up.
- `{"type":"photo","src":"assets/x.jpg","label":"SHORT CAPS LABEL","credit":"Author · Licence","zoom":[1,1.15],"focus":[50,35]}`
  — a real photo pinned like a print. Labels ≤ ~20 letters. The host talks small in the corner.
- `{"type":"card","kicker":"THE TRUTH","big":"23%","sub":"really noticed","seal":"真","fx":"punch"}` — ink card.
  `fx:"punch"` = accent flash + shake + taiko hit (use it on the big numbers, 1–2 per Reel). `seal` = 1–2 characters.
- `{"type":"doc","journal":"…","year":"…","title":"…","authors":"…","quote":"≤ 15 words","stamp":"REAL STUDY"}`
  — the source as a page (our own layout, never a screenshot). `stamp` defaults to `docStamp` in the config
  ("REAL STUDY"); use e.g. "REAL NEWSPAPER" / "COURT RECORD" for other niches. Only quote words that are really in the source.
- CTA: `{"type":"host","anim":"point_up","at":"leave","cta":{"step":1,"like":true}}`, then
  `{"type":"host","anim":"point_up","at":"follow","cta":{"step":2,"like":true}}`.
- Change picture every 1.5–3 s; every shot ≥ 0.6 s on screen; never use a beat's LAST word as `at`.
- Aim for **3–4 real photos** per Reel (place, people, the researcher, the object).

### Cover (`"cover"` in script.json)
`{"lines": ["ALL EYES", "ON YOU?"], "seal": "23%", "anim": "shocked"}` — 2 short lines (the second in an ink box),
a seal with the key number, and the **full host in a pose** (any animation name).
**Use a different pose on every cover** so the grid never repeats. Optional `"bg": "lines" | "enso"`.

## 4. Photos — exactly as in `make-reel` step 4 (`search_images.py` → `images.json` → `fetch_images.py` → `check.py photos`, LOOK).

## 5. Voice
```bash
S=public/stories/<id>
npm run voice -- $S                        # voice.wav + timeline.json; must print NO "! word not found"
.venv/bin/python pipeline/check.py voice $S
```
- Default voice block: `{"engine":"chatterbox","ref":null,"exaggeration":0.7,"cfg":0.4}` — storytelling with feeling,
  a bit calmer than the retro theme.
- **Your own voice character**: set `"ref"` to a clean 5–15 s WAV of a voice you have the right to use. The take whose pitch
  is closest to the reference is kept (or set `"target"` in Hz). Add `"seed": 7` to lock one take once the user likes it.
- The user judges every new voice by ear. Never play audio out loud; Whisper is how you "listen".

## 6. Render and check
```bash
npm run render -- <id>                       # SagaReel + SagaCover (picked by "theme": "saga"), -14 LUFS
.venv/bin/python pipeline/check.py frames $S # LOOK at out/check-frames.jpg
.venv/bin/python pipeline/credits.py $S      # credits.txt
```
Check in the frames: nothing cut off (labels, big card text, hook), captions on one line, the host never covers a
label, **no second head** on any pose, the cover's lines fit. Fix and re-render.

Music (`public/saga/theme/saga-beat.wav`, code-made, ducked under the voice) and sound effects (taiko on punch cards,
blade "shing" on shocked / mind_blown, brush swish on ink wipes, pop on CTA stickers) are automatic.

## 7. Caption → `caption.txt`
Hook line + emoji · 3–4 short lines of the story with the numbers · the lesson · the CTA line ("…leave a like ❤️ and
follow <handle> for more") · `Source:` line · photo credits (from `credits.txt`) · 8–12 hashtags: broad niche tags first,
then 3–4 topic tags.

## 8. Deliver
Show `final.mp4`, `cover.jpg`, `caption.txt` with 3–5 lines (the story, the twist, what you left out and why).
Add a line to `SUBJECTS.md`. **Never post, log in, or schedule for the user.**

## Quality checklist (every Reel)
- [ ] 2 sources per fact, numbers match the source; "careful" list in story.md
- [ ] photos looked at, licences OK, credits complete
- [ ] SCRIPT vs HEARD: no changed words; no "! word not found"
- [ ] twist before ~15 s; total ~30 s
- [ ] frames sheet + cover looked at (no cut text, no second head, cover pose not used before)
- [ ] about -14 LUFS; subject added to SUBJECTS.md
