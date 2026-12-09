# Reels studio

This repo makes short, true, fact-checked story videos (Reels / Shorts / TikTok, 25–35 s) with real archive photos,
an excited AI voice, word-by-word captions and a talking host.

- To make a video, follow the skill: `.claude/skills/make-reel/SKILL.md` (also runs when the user says "make a reel").
- Second theme, "saga" (ink-and-paper storytelling with a 2D puppet host): `.claude/skills/make-saga-reel/SKILL.md`.
  A story uses it when its script.json has `"theme": "saga"`; `npm run render` picks the right template.
- First time? Check that `./setup.sh` ran (`.venv`, `.venv-chatterbox`, `node_modules` exist) and that a host exists in
  `public/theme/talk/` — if not, see step 0 of the skill.
- `SUBJECTS.md` = subjects already done. Never repeat one; add a line after each finished video.
- Any subject is fine; every fact needs 2 good sources. Only free-licence photos (PD, CC0, CC BY, CC BY-SA).
- Use `.venv/bin/python` for the pipeline scripts (system python has no Pillow/Whisper).
- Never play audio out loud, never post or schedule for the user, never commit secrets (.env, .mcp.json).
