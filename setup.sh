#!/bin/sh
# One-time setup. Needs: macOS on Apple Silicon (M1+), Homebrew. Takes ~10 min the first time (downloads ~3 GB of models later, on first voice run).
set -e
cd "$(dirname "$0")"
say() { printf '\n\033[1m%s\033[0m\n' "$1"; }

[ "$(uname -s)" = "Darwin" ] && [ "$(uname -m)" = "arm64" ] || { echo "This project needs macOS on Apple Silicon (Whisper runs on MLX)."; exit 1; }
command -v brew >/dev/null || { echo "Install Homebrew first: https://brew.sh"; exit 1; }

say "1/5 Tools (ffmpeg, node, uv)"
for t in ffmpeg node uv; do command -v $t >/dev/null || brew install $t; done

say "2/5 Video template (npm)"
npm ci --no-audit --no-fund

say "3/5 Python env for tools + Whisper (.venv)"
uv venv --python 3.11 .venv
uv pip install --python .venv/bin/python -r requirements.txt

say "4/5 Python env for the voice, Chatterbox (.venv-chatterbox)"
uv venv --python 3.11 .venv-chatterbox
uv pip install --python .venv-chatterbox/bin/python -r requirements-chatterbox.txt

say "5/5 Sound effects + host"
.venv/bin/python pipeline/sfx.py >/dev/null
if [ ! -f public/theme/talk/01.jpg ]; then
  .venv/bin/python pipeline/host.py --placeholder
  echo "A placeholder host was drawn. Make your own from a clip:  npm run host -- my-host.mp4"
fi

say "Done. Test it:  npm run voice -- public/stories/example-ok  &&  npm run render -- example-ok"
