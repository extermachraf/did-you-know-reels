---
name: make-reel
description: Make a short vertical video (Instagram Reel / TikTok / YouTube Short, 25–35 s) that tells one true, fact-checked "did you know?" story with real archive photos, an excited AI voice, word-by-word captions, a talking host, a cover image and a ready caption. Use when the user asks for a Reel, a Short, a story video, or "the next video".
---

# Make a Reel

One Reel = one true, surprising story about something people use or say every day, told in 25–35 seconds.
It ends with 3 files in `public/stories/<id>/`: `final.mp4`, `cover.jpg`, `caption.txt`.

This is the default **retro** theme. For the ink-and-paper **saga** theme with a 2D puppet host, use the
`make-saga-reel` skill instead (`.claude/skills/make-saga-reel/SKILL.md`).

Work **one Reel at a time**. Finish it, show the 3 files to the user, and wait for their OK before the next one.

## 0. Before the first Reel (once)
- `./setup.sh` has run (it creates `.venv`, `.venv-chatterbox`, `node_modules` and the sound effects).
- A host exists in `public/theme/talk/01.jpg … 40.jpg`. If not: `npm run host -- --placeholder`,
  and tell the user they can make their own from a clip: `npm run host -- my-host.mp4 --face-y 0.3 --face-h 0.25`
  (see `pipeline/host.py`). Then `.venv/bin/python pipeline/check.py host` and LOOK at `out/check-host.jpg`.
- `video/src/brand.ts` has the user's handle (shown on the "+ FOLLOW" sticker). Ask for it if it is still `@your_handle`.
- `SUBJECTS.md` lists the subjects already done. **Never repeat one.**

## 1. Pick the subject WITH the user
Propose 3 subjects in one line each, wait for their choice. A good subject:
- is about something everyone knows (a word, an object, a habit, a famous place), so viewers feel "wait, really?";
- has **one mind-changing fact** a viewer can repeat to a friend in one sentence;
- is **true and checkable**: 2 good sources for every fact (encyclopedias, museums, official sites, serious press);
- makes people want to **send it** to a friend ("send this to a friend who…") — sends are the strongest growth signal;
- can be about any subject (health, money, law, science, food, places…), as long as every fact is sourced; it never targets a private person.

## 2. Research → `story.md`
Create `public/stories/<nnn-name>/story.md`: every fact with its 2 sources (links), plus a **"careful"** list:
disputed numbers, myths you must NOT repeat, quotes that may be fake. Never present a guess as a fact.

## 3. Script → `script.json` (copy `public/stories/example-ok/script.json` as the model)
Shape (about 100–120 words, 6–7 beats):
1. **Open on the real thing**: "Look at this…" + the mystery in one line. Set `"hook": "SHORT TITLE?!"` (max ~5 words) — a big title over the first 3 s for people watching without sound.
2–3. The setup: where, when, who. Short lines.
4. **The twist before ~15 s**: "But here's the twist!" + the mind-changing fact.
5. The result.
6. **Second surprise**: "And the craziest part? …" (sourced too).
7. Call to action, spoken exactly like: "Now you know! Send this to <a friend type>... comment: <easy one-word game>? And follow for more!"

Writing rules:
- **Simple English**: short sentences, one idea each, everyday words. Past tense for the story.
- `...` = dramatic pause, `!`/`?` = energy. Numbers as digits, but write tricky numbers/prices **in words** for the voice.
- `keys` per beat: names, dates, numbers (shown in yellow in the captions).
- `voice` stays `{"engine": "chatterbox", "ref": null, "exaggeration": 0.85, "cfg": 0.35}` unless the user asks otherwise.

Shots (in each beat's `shots` list; the first shot starts with the beat, the others start on a word with `"at": "word"`):
- `photo`: `src`, `credit`, `label` (orange sticker, short, CAPITALS), `zoom: [from, to]` (`[1, 1.3]` in, `[1.5, 1]` out), `focus: [x%, y%]`.
- `card`: `kicker` (small typed line), `big` (huge word), `sub`.
- `host`: the full-screen host. Use it only for the ending, with the 3 CTA stickers, `"fx": "none"`:
  `{"type":"host","fx":"none","cta":{"step":1,"send":"A FRIEND WHO…"}}` (at the beat start),
  `{"type":"host","at":"comment:","fx":"none","cta":{"step":2,"send":"…","comment":"ONE-WORD GAME?"}}`,
  `{"type":"host","at":"follow","fx":"none","cta":{"step":3,"send":"…","comment":"…"}}`.
- `fx`: `"punch"` on big moments, `"glitch"` once at most. Default is a whip slide.
- `sfx` only on key moments: `impact` (reveal), `scratch` (twist), `type` (date cards), `shutter` (a document), `ding`, `riser`, `pop`, `clicks`.
- Change picture every 1–3 s. Every shot must stay on screen **≥ 0.6 s**: never use the LAST word of a beat as `at`, and the `at` word must come after the previous shot's word.
- **No label on a shot that starts in the first 3.2 s** (the hook title covers it).

Cover (`"cover"` in script.json): `{"style": "print|vhs|split|rays", "photo": "assets/x.jpg", "focus": [50,50], "zoom": 1, "hook": "…", "kicker": "TRUE STORY · PLACE YEAR", "label": "…"}`.
Rotate styles (never the same twice in a row): vhs → print → split → rays. Keep the kicker short (one line).

## 4. Photos
```bash
S=public/stories/<nnn-name>
.venv/bin/python pipeline/search_images.py "subject" "person" "place"   # Wikimedia Commons search
# write $S/images.json as {"key": "Exact File name.jpg"}
.venv/bin/python pipeline/fetch_images.py $S $S/images.json             # downloads + licences -> assets/credits.json
.venv/bin/python pipeline/check.py photos $S                            # LOOK at out/check-photos.jpg
```
- Allowed licences only: Public domain, CC0, CC BY, CC BY-SA, "No restrictions" (the script skips NC/ND).
- **Check every photo shows what its key says.** File names lie: a "Levi Strauss.jpg" can be a modern man with the same name. Look at the sheet.
- Label honestly when a photo is not the exact thing: "(replica)", "(not his)", "1960s model".
- No big brand logos, no photos of children, no private people.
- If Commons rate-limits (HTTP 429 / "rate limited"), wait a minute and run again; downloaded files are kept.

## 5. Voice
```bash
npm run voice -- $S                                # voice.wav + timeline.json; must print NO "! word not found"
.venv/bin/python pipeline/check.py voice $S        # SCRIPT vs HEARD (Whisper)
```
- Read SCRIPT vs HEARD line by line. Punctuation changes are fine; **changed words are not** → reword the script and run `npm run voice` again (only changed chunks are re-spoken).
- Known fixes: "coffee pot" → "pot of coffee", prices in words, avoid two numbers in a row.
- Target length: 25–35 s (printed by the voice step).
- **Never play audio out loud** on the user's machine; Whisper is how you "listen".

## 6. Render and check
```bash
npm run render -- <nnn-name>                       # final.mp4 (-14 LUFS) + cover.jpg
.venv/bin/python pipeline/check.py frames $S       # LOOK at out/check-frames.jpg + read the warnings
.venv/bin/python pipeline/credits.py $S            # credits.txt
```
In the frames sheet check: every shot shows the right thing, zoom lands on the detail you name, text fits,
nothing hides behind the host circle or the captions, the cover's hook is readable. Fix and re-render.

## 7. Caption → `caption.txt` (max 2,200 characters)
1. Hook line + 1–2 emoji. 2. The story in 2–3 short paragraphs (with the twist). 3. "The craziest part? …"
4. The same comment game as the video + "Send this to…". 5. `Sources: …` 6. The full `credits.txt` (music + every photo).
7. 5–8 hashtags: broad first (#didyouknow #history #funfacts), then 2–3 for the story.

## 8. Deliver
Show the user `final.mp4`, `cover.jpg`, `caption.txt`, with 3–5 lines: the story, the twist, anything you left out and why.
Add a line to `SUBJECTS.md`. **Never post, log in, or schedule for the user**: they post it themselves.

## Quality checklist (all of it, every Reel)
- [ ] 2 sources per fact; "careful" notes in story.md
- [ ] photo sheet looked at; every key is the right picture; licences OK; credits complete
- [ ] SCRIPT vs HEARD has no changed words
- [ ] no "! word not found", no "on screen only" warnings
- [ ] frames sheet + cover looked at
- [ ] 25–35 s, about -14 LUFS
- [ ] subject not in SUBJECTS.md before; new line added
