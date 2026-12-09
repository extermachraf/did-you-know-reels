import { Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Word } from "../types";

// 2D puppet host: a body pose (still image) + a head made of layers
// (base head, one mouth layer, one eyes layer). Built by pipeline/puppet/prep_puppet.py into public/saga/host/.

export type PuppetData = {
  headSize: [number, number];
  heads: string[];
  poses: Record<string, { file: string; w: number; h: number; head: { x: number; y: number; k: number }; faceOverlay?: boolean }>;
};

export type Motion = "breathe" | "bounce" | "shake" | "sway" | "nod" | "jump";

export type AnimSpec = {
  pose: string;            // pose_neutral, pose_talk...
  eyes?: string;           // eyes_side_right, eyes_happy... (none = open eyes + blinking)
  mouth?: string;          // fixed mouth (mouth_A_big...). Ignored while talking unless lockMouth
  lockMouth?: boolean;
  talk?: boolean;          // lip-sync to words
  motion?: Motion;
  enter?: "pop" | "none";
  blink?: boolean;         // default true when eyes not set
};

// ---------- lip-sync: letters of the spoken word -> mouth shapes
const VIS: Record<string, string> = {
  a: "mouth_A", i: "mouth_E", e: "mouth_E", o: "mouth_O", u: "mouth_U", w: "mouth_U", q: "mouth_U", y: "mouth_E",
  m: "mouth_M", b: "mouth_M", p: "mouth_M", f: "mouth_F", v: "mouth_F",
  l: "mouth_L", n: "mouth_L", t: "mouth_L", d: "mouth_L", s: "mouth_L", z: "mouth_L", c: "mouth_L",
  k: "mouth_A", g: "mouth_A", h: "mouth_A", r: "mouth_O", j: "mouth_L", x: "mouth_L",
};
export const mouthAt = (t0: number, words: Word[]): string | null => {
  const t = Math.floor(t0 * 10) / 10 + 0.001; // hold each shape ~3 frames so it reads, no jitter
  const w = words.find((w) => t >= w.start && t < w.end);
  if (!w) {
    // short gaps between words: keep a soft half-open mouth instead of snapping shut
    const prev = [...words].reverse().find((x) => x.end <= t);
    const next = words.find((x) => x.start > t);
    if (prev && next && next.start - prev.end < 0.12) return "mouth_L";
    return null;
  }
  const letters = w.w.toLowerCase().replace(/[^a-z]/g, "") || "a";
  // drop doubled letters and silent-ish endings so shapes last long enough to read (>= ~2 frames)
  // drop doubled letters; keep at most ~1 shape per 0.1 s of the word
  let seq = letters.replace(/(.)\1+/g, "$1");
  const maxShapes = Math.max(1, Math.round((w.end - w.start) / 0.1));
  if (seq.length > maxShapes) seq = Array.from({ length: maxShapes }, (_, i) => seq[Math.floor((i * seq.length) / maxShapes)]).join("");
  const i = Math.min(seq.length - 1, Math.floor(((t - w.start) / (w.end - w.start)) * seq.length));
  return VIS[seq[i]] ?? "mouth_A";
};
export const isTalking = (t: number, words: Word[]) => words.some((w) => t >= w.start - 0.05 && t <= w.end + 0.08);

// ---------- blinking: every 2.5–5 s, 6 frames (half, closed, half)
const blinkEyes = (frame: number, fps: number, seed: string): string | null => {
  let start = Math.round(fps * (0.6 + random(seed) * 1.5));
  let n = 0;
  while (start <= frame) {
    const d = frame - start;
    if (d < 6) return d < 2 || d >= 4 ? "eyes_half" : "eyes_closed";
    start += Math.round(fps * (2.5 + random(`${seed}${n++}`) * 2.5));
  }
  return null;
};

export const Puppet = ({
  data, base, spec, words = [], scale = 2.35, seed = "host", from = 0,
}: {
  data: PuppetData; base: string; spec: AnimSpec; words?: Word[]; scale?: number; seed?: string; from?: number;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - from;
  const t = frame / fps;
  const pose = data.poses[spec.pose];
  if (!pose) return null;
  const W = pose.w * scale, H = pose.h * scale;
  const talking = !!spec.talk && isTalking(t, words);

  // --- body motion
  const breath = Math.sin(local / fps * Math.PI * 0.7) * 0.006;
  let tx = 0, ty = 0, rot = 0, sc = 1;
  const m = spec.motion ?? "breathe";
  if (m === "bounce") ty = -Math.abs(Math.sin(local / fps * Math.PI * 3.2)) * 18;
  if (m === "shake") tx = Math.sin(local * 2.1) * 7 * Math.max(0.25, 1 - local / (fps * 0.8));
  if (m === "sway") rot = Math.sin(local / fps * Math.PI * 0.6) * 1.2;
  if (m === "jump") { const j = spring({ frame: local, fps, config: { damping: 9, stiffness: 180 } }); ty = -40 * (1 - j); sc = 1 + 0.05 * (1 - j); }
  if (spec.enter !== "none") {
    const p = spring({ frame: local, fps, config: { damping: 12, stiffness: 220 } });
    sc *= interpolate(p, [0, 1], [0.94, 1]);
    ty += interpolate(p, [0, 1], [26, 0]);
  }

  // --- head layers
  const eyes = spec.eyes ?? (spec.blink === false ? null : blinkEyes(local, fps, seed));
  const mouth = spec.lockMouth ? spec.mouth : talking ? mouthAt(t, words) : spec.mouth ?? null;
  const k = pose.head.k * scale;
  const hw = data.headSize[0] * k, hh = data.headSize[1] * k;
  // small head bob while talking (rotate around the neck)
  const bob = talking ? Math.sin(t * 7.3) * 0.8 + Math.sin(t * 3.1) * 0.4 : m === "nod" ? Math.sin(local / fps * Math.PI * 1.4) * 2 : 0;
  const headY = talking ? Math.abs(Math.sin(t * 7.3)) * -2.5 : 0;
  const layer = (name: string | null | undefined) =>
    name ? <Img src={staticFile(`${base}/head/${name}.png`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} /> : null;

  return (
    <div style={{ position: "absolute", width: W, height: H, left: `calc(50% - ${W / 2}px)`, bottom: 0, transformOrigin: "50% 100%", transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sc}, ${sc * (1 + breath)})` }}>
      <Img src={staticFile(`${base}/${pose.file}`)} style={{ position: "absolute", inset: 0, width: W, height: H }} />
      {pose.faceOverlay === false ? null : (
        <div style={{ position: "absolute", left: pose.head.x * scale, top: pose.head.y * scale, width: hw, height: hh, transformOrigin: "50% 82%", transform: `translateY(${headY}px) rotate(${bob}deg)` }}>
          {layer("base")}
          {layer(mouth)}
          {layer(eyes)}
        </div>
      )}
    </div>
  );
};
