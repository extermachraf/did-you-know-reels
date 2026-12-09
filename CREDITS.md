# Credits and third-party licences

The MIT licence covers the code in this repo. These parts keep their own licences:

| Part | Licence | What you must do |
|------|---------|------------------|
| Music: "Hidden Agenda" by Kevin MacLeod (incompetech.com) — `public/theme/music/hidden-agenda.mp3` | CC BY 4.0 | Credit it in every caption (`credits.py` does it) |
| Saga theme music + sound effects (`public/saga/theme/`) | Made by code (`pipeline/saga_beat.py`, `pipeline/saga_sfx.py`), no licence needed | — |
| Example photos in `public/stories/example-ok/assets/` and `public/stories/example-saga/assets/` (Wikimedia Commons) | Each one's own (PD / CC BY / CC BY-SA), listed in `assets/credits.json` | Keep the credits |
| Photos you download with `fetch_images.py` | Each one's own; only PD, CC0, CC BY, CC BY-SA are accepted | Credit them (`credits.py`) |
| Sound effects in `public/theme/sfx/` | Made by code (`pipeline/sfx.py`), no licence needed | — |
| [Remotion](https://www.remotion.dev/license) (video engine) | Remotion licence | Free for individuals and companies of up to 3 people; bigger companies need a company licence |
| [Chatterbox](https://github.com/resemble-ai/chatterbox) (voice) | MIT | Its audio carries an inaudible watermark |
| Whisper via [mlx-whisper](https://github.com/ml-explore/mlx-examples) (Mac) or [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (Linux / Windows) | MIT | — |
| Fonts (Dela Gothic One, Bangers, VT323, Space Grotesk; saga: Shippori Mincho, Zen Kaku Gothic New) | SIL Open Font Licence | — |

No host character is included: the host is yours (see `pipeline/host.py`; for the saga theme, `.claude/skills/make-saga-reel/HOST.md`). The saga placeholder host is drawn by code (`pipeline/puppet/placeholder.py`).
