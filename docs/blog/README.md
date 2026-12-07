# Did You Know Reels: one sentence in, a fact-checked short video out

*By Achraf El Kouch · December 2026 · the code is open source: [did-you-know-reels](https://github.com/extermachraf/did-you-know-reels)*

<p align="center"><img src="../demo.gif" width="300" alt="From one sentence in Claude Code to a finished Reel"></p>

**Did You Know Reels** is a project I built with **Claude Code**. It makes short "did you know?" videos (Instagram Reels, YouTube Shorts, TikTok): where the word **OK** comes from, why jeans have a **tiny pocket**, why **Big Ben** is not the name of the tower. Each video is about 30 seconds long, uses real old photos, and every fact is checked.

Making one of these by hand takes hours. You have to research, check sources, find photos you are allowed to use, write a script, record a voice, edit and add subtitles. This project does all of it. You type one sentence, and a little later you get the video, the cover and the caption.

This post shows how easy it is to use, and what happens behind the scenes.

---

## The big picture

![The 9 steps, from one sentence to a finished Reel](00-flow.png)

**You don't do these 9 steps. Claude does them.** You only do two things: install it once, and ask for a video.

---

## How to use it

### 1. Install it (one time)

```bash
git clone https://github.com/extermachraf/did-you-know-reels.git
cd did-you-know-reels
./setup.sh
```

That's it. The setup installs everything for you.

### 2. Ask for a video

Open Claude Code in the folder and type:

```
make a reel
```

Claude suggests 3 subjects, you pick one, and it starts working:

<p align="center"><img src="01-claude-code.png" width="360" alt="Claude Code making a reel"></p>

### 3. Get your video

You get 3 files, ready to post:

| File | What it is |
|------|-----------|
| `final.mp4` | the video (about 30 seconds) |
| `cover.jpg` | the cover image |
| `caption.txt` | the caption, with sources and photo credits |

---

## What Claude does for you (behind the scenes)

You don't have to do any of this. But it's what makes the videos good, so here is a quick look.

**It checks the facts.** Every fact needs 2 good sources (encyclopedias, museums, serious newspapers). If a number has only one source, it is left out.

**It checks every photo.** The photos come from Wikimedia Commons, with free licences only. Claude puts them all on one sheet and looks at them, because file names can lie: a file called "Levi Strauss" was once a different man with the same name.

![All the photos of one story on one sheet](02-photos.jpg)

**It listens to the voice.** The AI voice sometimes says a wrong word. Claude "listens" with Whisper and compares:

```
SCRIPT: ... what's in your tiny pocket?
HEARD:  ... what's in her tiny pocket
```

"Your" became "her", so Claude fixed it and made that part again.

**It checks every frame.** After the video is made, Claude looks at one picture of every shot, plus the cover:

![One frame per shot, plus the cover](../storyboard.jpg)

**It makes the cover too**, in 4 styles:

![The 4 cover styles](03-covers.jpg)

**It uses your own host.** The talking character is yours. One command turns any short talking clip into the host (mine is a character I made in Blender):

![The host in the corner and full screen](04-host.jpg)

```bash
npm run host -- my-host.mp4
```

---

## Try it

It's free and open source, and it works on Mac, Linux and Windows (WSL).

👉 **[github.com/extermachraf/did-you-know-reels](https://github.com/extermachraf/did-you-know-reels)**

A ⭐ helps a lot. Ideas and questions are welcome in the issues.

---

*Made with [Claude Code](https://claude.com/claude-code), [Remotion](https://remotion.dev), [Chatterbox](https://github.com/resemble-ai/chatterbox), [Whisper](https://github.com/openai/whisper), [Wikimedia Commons](https://commons.wikimedia.org) and Blender. Music: "Hidden Agenda" by Kevin MacLeod (CC BY 4.0).*
