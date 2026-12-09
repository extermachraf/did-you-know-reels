# Make your own saga host (2D puppet) with Gemini / Nano Banana

The saga theme animates a **2D puppet**: a body pose (one still image per pose) plus a head made of layers
(a base head, one mouth, one pair of eyes). The template swaps mouths in time with the voice, blinks, and moves the body.
No host is shipped with this repo: the host is the face of your page, so it should be yours.

You make the pieces with an image model (Gemini / Nano Banana works well), then two scripts cut and line them up.
Total time: about an hour, mostly picking the best takes.

```
host/
  character-sheet.png          1. your character (reference for every other prompt)
  pieces/
    head_master.png            2. the head alone, front view, on green
    mouth_*.png                3. same head, only the mouth changed (made from a mouth sheet)
    eyes_*.png                 4. same head, only the eyes changed (made from an eyes grid)
    poses/pose_*.png           5. body poses (cut from pose sheets)
  puppet_config.json           optional tuning
```
`host/` and the built layers (`public/saga/host/`) are git-ignored: your character never gets pushed by mistake.

## Rules for every prompt
- Upload the character sheet (and, from step 3 on, `head_master.png`) with the prompt.
- Background: **flat pure green `#00FF00`**, no shadow, no gradient (the scripts cut it out). So: no green in the character.
- Bold outlines + flat cel shading cut much cleaner than soft painting.
- Generate 2–3 times, keep the best, download full size.
- Write down one "identity line" for your character (hair, clothes, one detail like a scar or a pin, and which side it is on)
  and paste it in every prompt, so the character stays the same.

## 1. Character sheet
Describe your character in your own words, or start from this:
```
Original character design sheet for a short-video host: [WHO — e.g. a young detective with a messy brown bob,
round glasses, a mustard trench coat and a red scarf]. Front view, full body, standing, plus a close-up of the face.
Hand-drawn anime style, bold black ink outlines, flat two-tone cel shading. Plain white background. No text.
```
Make it **original**: never a copy of an existing anime, game or brand character.

## 2. Master head → `pieces/head_master.png`
```
Using the attached character sheet as the exact reference, draw ONLY the head and neck of this character, front view,
facing the viewer, looking straight at the camera. [IDENTITY LINE]
Expression: calm and neutral, mouth closed in a relaxed line, eyes fully open.
Cut cleanly at the base of the neck with a straight horizontal line. No clothes, no shoulders.
Square 1:1 image, head centered, filling about 70% of the height.
Background: flat solid pure green (#00FF00), no shadow, no gradient.
Same hand-drawn style: bold black ink outlines, flat cel shading. No text, no watermark.
```
Everything else is built on this head. Save it as a **PNG, 1024×1024** (resize if needed).

## 3. Mouth sheet → `pieces/mouth_*.png`
Upload `head_master.png`:
```
Make a 3×3 grid of 9 copies of the attached head, each on its own with green space between them.
Keep EVERYTHING the same in every copy: same head, size, angle, hair, eyes, lines, green background.
Change ONLY the mouth, in this order (left to right, top to bottom):
1 closed relaxed · 2 wide open "AH" · 3 very wide open, laughing · 4 wide sideways "EE", teeth visible ·
5 round open "OH" · 6 small round, lips pushed forward "OO" · 7 lips pressed together "M" ·
8 top teeth on the lower lip "F" · 9 slightly open, tongue tip behind the top teeth "L".
```
Then paste each mouth onto the master, lined up automatically:
```bash
.venv/bin/python pipeline/puppet/patch_from_sheet.py host/pieces/head_master.png mouth_sheet.png host/pieces \
  mouth_rest,mouth_A,mouth_A_big,mouth_E,mouth_O,mouth_U,mouth_M,mouth_F,mouth_L --region mouth --preview out/check-mouths.png
```
LOOK at `out/check-mouths.png`. If a patch misses the mouth, pass `--box x0,y0,x1,y1` (where the mouth is on your master, in pixels).
You can also make each mouth as a single edit of the master ("Edit the attached image. Keep everything exactly the same.
Change ONLY the mouth: …") and save it straight as `mouth_A.png` etc. (same 1024×1024 size).

## 4. Eyes grid → `pieces/eyes_*.png`
Same as step 3, a 3×2 grid, changing ONLY the eyes:
`1 half-closed (mid-blink) · 2 fully closed, calm curves · 3 looking to the viewer's right, sly · 4 looking up, thinking ·
5 wide open, small pupils, shocked · 6 happy closed arcs (laughing)`
```bash
.venv/bin/python pipeline/puppet/patch_from_sheet.py host/pieces/head_master.png eyes_grid.png host/pieces \
  eyes_half,eyes_closed,eyes_side_right,eyes_up,eyes_wide,eyes_happy --region eyes --preview out/check-eyes.png
```
(If the eyebrows change too, try `--region eyesfull`.)

## 5. Pose sheets → `pieces/poses/pose_*.png`
Upload the character sheet + `head_master.png`, 4 poses per sheet (2 sheets):
```
Using the attached images as the exact reference for this character ([IDENTITY LINE]), draw 4 copies of the character side by side,
each from the knees up, front view, head straight, neutral face looking at the camera, the SAME size and the same head height
in all 4, with green space between them. Poses, left to right: [POSE 1], [POSE 2], [POSE 3], [POSE 4].
Background: flat solid pure green (#00FF00), no shadow. Same style: bold black ink outlines, flat cel shading. No text.
```
Sheet 1: arms relaxed at the sides · one hand raised at chest height, palm open, explaining · pointing to the viewer's left ·
pointing to the viewer's right. Sheet 2: pointing up with one finger · hand on the chin, thinking · shrugging, palms up ·
both hands at the temples, mind blown.
```bash
.venv/bin/python pipeline/puppet/cut_figures.py poses_1.png host/pieces/poses pose_neutral,pose_talk,pose_point_left,pose_point_right --preview out/check-poses1.png
.venv/bin/python pipeline/puppet/cut_figures.py poses_2.png host/pieces/poses pose_point_up,pose_think,pose_shrug,pose_mind_blown --preview out/check-poses2.png
```
These 8 poses are the ones `video/src/puppet/library.ts` uses. Add more (wave, thumbs up, bow…) by saving another
`pose_<name>.png` and adding a line to the library.

## 6. Build the puppet
```bash
npm run puppet -- host                     # -> public/saga/host/ (layers + puppet.json)
npm run host-preview                       # -> out/host-preview.mp4: every animation, 3 s each, with its name
```
LOOK at `public/saga/host/check_heads.png`: the master head must sit exactly on the head of every pose (each pose prints
a match score; below ~0.8, redo that pose). Then look at a few frames of the preview: no second head, no green edges,
the mouth moves when talking.

### `host/puppet_config.json` (optional)
```json
{ "noFaceOverlay": ["pose_think", "pose_mind_blown"], "ponytail": {"side": "right", "from": 0.59, "to": 0.92} }
```
- `noFaceOverlay`: poses where a hand touches the face. They keep their own drawn face (no blinking / lip-sync), so the
  hand is not hidden behind the animated head.
- `ponytail`: long hair hanging below the neck on one side (fractions of the master's width / height): keeps it on the
  animated head and erases the pose's own copy.
- `neckFade` `[0.787, 0.816]`: where the animated neck fades out (fractions of the master's height). Move it if a seam shows.
- `chin` `0.78`, `headScale` `[0.10, 0.24]`, `eraseGrow` `9`: rarely needed.
