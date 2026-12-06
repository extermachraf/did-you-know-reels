import { Img, staticFile, useCurrentFrame } from "remotion";
import { FPS } from "./theme";
import type { Word } from "./types";

// The host. YOUR character: 40 frames in public/theme/talk/01.jpg … 40.jpg (1920×1200), made from your own
// talking clip by `npm run host -- my-host.mp4` (see pipeline/host.py). The talk loop (24 fps) plays only while
// a word is being spoken; otherwise the host rests on frame 01 (mouth closed).
const talking = (t: number, words: Word[]) => words.some((w) => t >= w.start - 0.04 && t <= w.end + 0.1);
export const hostFrame = (t: number, words: Word[]) => (talking(t, words) ? (Math.floor(t * 24) % 40) + 1 : 1);
const src = (n: number) => staticFile(`theme/talk/${String(n).padStart(2, "0")}.jpg`);

// Full screen: the 1920×1200 clip scaled to 1920 px high, centred on him.
export const HostFull = ({ words, zoom = 1 }: { words: Word[]; zoom?: number }) => {
  const t = useCurrentFrame() / FPS;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <Img src={src(hostFrame(t, words))} style={{ position: "absolute", height: 1920, width: 3072, left: -996, top: 0, transform: `scale(${zoom})`, transformOrigin: "50% 30%" }} />
    </div>
  );
};

// Small round box with his face, used while photos and cards are on screen.
export const HostCorner = ({ words, show }: { words: Word[]; show: number }) => {
  const t = useCurrentFrame() / FPS;
  const D = 250;
  return (
    <div style={{ position: "absolute", right: 56, top: 250, width: D, height: D, borderRadius: "50%", overflow: "hidden", border: "8px solid #fdf4ec", boxShadow: "8px 8px 0 #1d1633", background: "#2b2350", opacity: show, transform: `scale(${0.6 + 0.4 * show})` }}>
      <Img src={src(hostFrame(t, words))} style={{ position: "absolute", height: 900, width: 1440, left: D / 2 - 720, top: D / 2 - 250 }} />
    </div>
  );
};
