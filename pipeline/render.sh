#!/bin/sh
# Render one story to final.mp4 with loudness levelled for Instagram (-14 LUFS).
# Usage: npm run render -- example-ok   (the folder name inside public/stories)
mkdir -p out
set -e
S=public/stories/$1
npx remotion render video/src/index.ts Reel out/raw.mp4 --props="{\"story\":\"$1\"}" --codec=h264 --crf=18 --log=error
ffmpeg -v error -y -i out/raw.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -movflags +faststart $S/final.mp4
# the cover image (layout from the "cover" block in script.json)
npx remotion still video/src/index.ts Cover out/cover.png --props="{\"story\":\"$1\"}" --log=error
ffmpeg -v error -y -i out/cover.png -q:v 2 $S/cover.jpg
echo "done -> $S/final.mp4 + $S/cover.jpg"
