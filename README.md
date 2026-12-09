# Did You Know Reels

<p align="center"><img src="docs/demo.gif" width="300" alt="Demo: ask Claude for a reel, get a finished video"><br><sub>One sentence in Claude Code → a finished 34-second Reel (example render, with my own Blender host — yours goes there; no host is included).</sub></p>

📖 **[Read the full story: how it works, step by step, with screenshots](docs/blog/README.md)**

**A Claude Code skill for one niche: "did you know?" Reels.** Short, true history stories about everyday things (a word, an object, a famous place), told with real archive photos, an excited AI voice and your own talking host. You pick a subject. Claude researches it, checks every fact in 2 sources, finds free-licence photos, writes the script, makes the voice, and renders a 30-second vertical video, with a cover and a ready caption.

> Not for every kind of video: talking-head tips, product ads, memes or tutorials need a different recipe.

Every video follows the same recipe: hook title, twist before 15 s, a second surprise, and a "send → comment → follow" ending.

```
you:    make a reel about where the word "OK" comes from
Claude: researches 2+ sources per fact → finds Wikimedia photos → checks each photo
        → writes the script → voice → checks the voice with Whisper → renders
        → checks every frame → writes the caption + credits
out:    public/stories/001-ok/final.mp4 · cover.jpg · caption.txt
```

## What you get
- **A Claude Code skill**, [`make-reel`](.claude/skills/make-reel/SKILL.md). It is the full recipe: story beats, shot rules, cover styles, caption format and a quality checklist that Claude runs every time.
- **A pipeline**, in `pipeline/`. It covers photo search and download with licence tracking, the AI voice (Chatterbox, with pitch-steady takes), word timings (Whisper), quality-check contact sheets and credits.
- **A video template**, in `video/`, built with [Remotion](https://remotion.dev). It has old-print photos with Ken Burns zoom, word-by-word comic captions, text cards, punch and glitch transitions, a talking host, music ducking, sound effects, 4 cover styles and loudness at -14 LUFS.
- **An example story**, in `public/stories/example-ok/`, so your first render works in minutes.

Every shot of the example Reel, plus its cover (the sheet Claude checks before showing you a video):

![Storyboard of the example Reel](docs/storyboard.jpg)

## Two themes
| Theme | Look | Host | Skill |
|-------|------|------|-------|
| **Retro** (default) | VHS / old-print photos, comic captions, orange | a talking clip of your character | [`make-reel`](.claude/skills/make-reel/SKILL.md) |
| **Saga** (new) | washi paper, black ink cards, seals, pinned photo prints, a "REAL STUDY" source card, ink-brush wipes, camera slams | your **2D puppet** with lip-sync, blinking and 14 animations | [`make-saga-reel`](.claude/skills/make-saga-reel/SKILL.md) |

The **saga** theme tells one real story in ~30 s (a study, an event, a real person; any niche) and ends on
"like + follow". Its music and sound effects are made by code (no licences). A story uses it when its `script.json`
has `"theme": "saga"`; `npm run render` picks the right template. Try it:
```bash
npm run voice -- public/stories/example-saga
npm run render -- example-saga
```
Setup draws a simple **placeholder puppet** so this works at once. Make your own character with Gemini / Nano Banana
(character sheet → head on green → mouth sheet → eyes grid → pose sheets), then build it:
`npm run puppet -- host` and check it with `npm run host-preview`. Full guide: [HOST.md](.claude/skills/make-saga-reel/HOST.md).
Page name, handle and colours: `video/src/saga/config.ts`.


Works on **macOS, Linux and Windows (through WSL)**, with [Claude Code](https://claude.com/claude-code).

| Computer | Speed | Notes |
|----------|-------|-------|
| Mac with Apple Silicon (M1 or newer) | ⚡ fast | tested; Whisper runs on MLX, voice on the Apple GPU |
| Linux / Windows with an NVIDIA GPU | ⚡ fast | voice + Whisper on CUDA (not tested yet: please open an issue if something breaks) |
| Any other computer (CPU only, Intel Mac) | 🐢 slow | works, but the voice is much slower on a CPU |

- macOS: [Homebrew](https://brew.sh) (setup installs ffmpeg, node, uv with it)
- Linux / WSL: install `ffmpeg`, Node 18+ and [uv](https://docs.astral.sh/uv/) first (setup tells you the commands)
- About 6 GB of free disk space for the models

## Install
```bash
git clone https://github.com/extermachraf/did-you-know-reels.git
cd did-you-know-reels
./setup.sh
```
Setup installs ffmpeg, node and uv. It creates two Python environments and draws a **placeholder host**.

Test it with the example:
```bash
npm run voice -- public/stories/example-ok
npm run render -- example-ok
open public/stories/example-ok/final.mp4
```
The first voice run downloads the Chatterbox and Whisper models, which takes a few minutes.

**Windows:** install [WSL](https://learn.microsoft.com/windows/wsl/install) (Ubuntu), then run all commands inside it.

## Your host (important)
**No host character is included.** The host is the face of your channel, so it should be yours. Make it from any talking clip you own: a Blender render, a 2D animation, a puppet you filmed, and so on.

```bash
npm run host -- my-host.mp4 --face-x 0.5 --face-y 0.3 --face-h 0.25
.venv/bin/python pipeline/check.py host      # look at out/check-host.jpg
```
- The clip needs about 2 seconds of the character talking.
- `--face-x` and `--face-y` give where the **centre of the face** is in your clip, as fractions of the width and height.
- `--face-h` gives how tall the face is from the top of the head to the chin, as a fraction of the clip's height.
- The first frame is the **resting** frame, shown when nobody talks. Start the clip with the mouth closed, or pick another frame with `--rest 12`.

The script takes 40 frames and scales and moves them so the face fits the round corner box, the full-screen ending and the "split" cover. Your frames are git-ignored, so they never get pushed by mistake.

Also put your handle in `video/src/brand.ts`. It appears on the "+ FOLLOW" sticker.

## Make a video
Open Claude Code in the folder and ask:
```
make a reel
```
Claude follows the skill:
1. It proposes 3 subjects and waits for your pick.
2. It researches, with sources written in `story.md`.
3. It writes `script.json`.
4. It finds and checks the photos.
5. It makes the voice and compares it with what Whisper hears.
6. It renders and looks at every frame.
7. It writes `caption.txt` with sources and credits.

You get `final.mp4`, `cover.jpg` and `caption.txt` to post yourself. **The skill never posts for you.**

### Commands (if you drive it by hand)
| Step | Command |
|------|---------|
| Search photos | `.venv/bin/python pipeline/search_images.py "subject" "person"` |
| Download photos and licences | `.venv/bin/python pipeline/fetch_images.py $S $S/images.json` |
| Check photos | `.venv/bin/python pipeline/check.py photos $S`, then look at `out/check-photos.jpg` |
| Voice and timings | `npm run voice -- $S` |
| Check voice | `.venv/bin/python pipeline/check.py voice $S` |
| Render | `npm run render -- <id>` |
| Check frames | `.venv/bin/python pipeline/check.py frames $S`, then look at `out/check-frames.jpg` |
| Credits | `.venv/bin/python pipeline/credits.py $S` |
| Build your saga puppet | `npm run puppet -- host`, then `npm run host-preview` |
| Live preview | `npm run studio` |

`$S` is the story folder, for example `public/stories/001-my-story`.

## Customize
- **Colours and fonts:** `video/src/theme.ts`
- **Saga theme:** page name, colours, doc stamp and tempo in `video/src/saga/config.ts`; the beat in `pipeline/saga_beat.py`; animations in `video/src/puppet/library.ts`
- **Your handle:** `video/src/brand.ts`
- **Voice:** the `"voice"` block in `script.json` (exaggeration and cfg), plus `TARGET` pitch in `pipeline/tts_chatterbox.py`
- **Music:** replace `public/theme/music/hidden-agenda.mp3`, and update the credit line in `pipeline/credits.py`
- **The recipe itself:** `.claude/skills/make-reel/SKILL.md`. Change the length, the story shape or the rules there, and Claude follows the new version.

## Rules built into the skill
- Every fact needs **2 good sources**, and myths are listed as "don't say".
- Only **free-licence photos** are used (PD, CC0, CC BY, CC BY-SA), with credits in every caption. No logos, no children, no private people.
- Claude checks the photos, the voice and the frames on every video before showing it to you.

## Licences
The code is MIT. The music (Kevin MacLeod, CC BY 4.0), the photos, Remotion and the other parts keep their own licences: see [CREDITS.md](CREDITS.md). **Remotion is free for individuals and small teams (up to 3 people).** Bigger companies need a Remotion company licence.
