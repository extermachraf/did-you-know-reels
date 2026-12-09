import { BRAND } from "../brand";

// The "saga" theme: ink-and-paper storytelling with a 2D puppet host.
// Change these to make it your page. Colours: washi paper, black ink, one accent (seals, underlines, flashes).
export const SAGA = {
  name: "MY SAGA",             // series name on every cover: "MY SAGA · 001"
  handle: BRAND.handle,        // shown on the "+ FOLLOW" sticker (set it in video/src/brand.ts)
  colors: {
    paper: "#f3ead8",          // background
    paper2: "#e6d6b8",         // background edges
    ink: "#141210",            // text, ink cards, brush wipes
    accent: "#d23a22",         // seals, key words, underlines, red flash
    grey: "#5b5348",           // small text
  },
  docStamp: "REAL STUDY",      // stamp on the "doc" card (a shot can change it with "stamp")
  bpm: 96,                     // tempo of the music (pipeline/saga_beat.py), for the small camera pulse on every beat
  host: "saga/host",           // puppet layers + puppet.json (built by pipeline/puppet/prep_puppet.py)
  theme: "saga/theme",         // saga-beat.wav + sfx/ (made by setup.sh)
};
