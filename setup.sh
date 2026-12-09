#!/bin/sh
# One-time setup. Works on macOS (Apple Silicon or Intel), Linux, and Windows through WSL (Ubuntu).
# Takes ~10 min the first time; the voice and Whisper models download on the first voice run (~3 GB).
set -e
cd "$(dirname "$0")"
say() { printf '\n\033[1m%s\033[0m\n' "$1"; }
OS=$(uname -s)

say "1/5 Tools (ffmpeg, node, uv)"
missing=""
for t in ffmpeg node uv; do command -v $t >/dev/null || missing="$missing $t"; done
if [ -n "$missing" ]; then
  if [ "$OS" = "Darwin" ]; then
    command -v brew >/dev/null || { echo "Install Homebrew first: https://brew.sh"; exit 1; }
    brew install $missing
  else
    echo "Please install:$missing"
    echo "  Ubuntu / WSL:  sudo apt install -y ffmpeg nodejs npm   (Node 18 or newer)"
    echo "  uv:            curl -LsSf https://astral.sh/uv/install.sh | sh"
    echo "Then run ./setup.sh again."
    exit 1
  fi
fi

say "2/5 Video template (npm)"
npm ci --no-audit --no-fund
if [ "$OS" = "Linux" ]; then
  echo "Linux: Remotion's browser needs a few system libraries. If rendering fails, run:"
  echo "  sudo apt install -y libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 libxrandr2 libxkbcommon-dev libxfixes3 libxcomposite1 libxdamage1 libatk-bridge2.0-0 libcups2"
fi

say "3/5 Python env for tools + Whisper (.venv)"
uv venv --python 3.11 .venv
uv pip install --python .venv/bin/python -r requirements.txt

say "4/5 Python env for the voice, Chatterbox (.venv-chatterbox)"
uv venv --python 3.11 .venv-chatterbox
uv pip install --python .venv-chatterbox/bin/python -r requirements-chatterbox.txt

say "5/5 Sound effects, music + hosts"
.venv/bin/python pipeline/sfx.py >/dev/null
# saga theme: code-made beat + sound effects
.venv/bin/python pipeline/saga_beat.py public/saga/theme/saga-beat.wav 75 >/dev/null
.venv/bin/python pipeline/saga_sfx.py public/saga/theme/sfx >/dev/null
if [ ! -f public/saga/host/puppet.json ]; then
  .venv/bin/python pipeline/puppet/placeholder.py >/dev/null
  .venv/bin/python pipeline/puppet/prep_puppet.py out/placeholder-host >/dev/null
  echo "A placeholder saga host was drawn. Make your own: .claude/skills/make-saga-reel/HOST.md"
fi
if [ ! -f public/theme/talk/01.jpg ]; then
  .venv/bin/python pipeline/host.py --placeholder
  echo "A placeholder host was drawn. Make your own from a clip:  npm run host -- my-host.mp4"
fi

say "Done. Test it:  npm run voice -- public/stories/example-ok  &&  npm run render -- example-ok"
echo "Saga theme:     npm run voice -- public/stories/example-saga  &&  npm run render -- example-saga"
