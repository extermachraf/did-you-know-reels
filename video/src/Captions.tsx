import { interpolate, useCurrentFrame } from "remotion";
import { C, F, FPS } from "./theme";
import type { Word } from "./types";

// Word-by-word captions: the words are shown in small groups (max 3, broken at punctuation);
// numbers use the title font (Bangers' 7 looks like a 1);
// the word being said pops in orange, key words (names, dates, numbers) stay yellow.
const groups = (words: Word[]) => {
  const out: Word[][] = []; let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const brk = cur.length >= 3 || /[.,!?…:;]$/.test(w.w) || !next || next.beat !== w.beat || next.start - w.end > 0.35;
    if (brk) { out.push(cur); cur = []; }
  });
  return out;
};
export const Captions = ({ words, y = 1290 }: { words: Word[]; y?: number }) => {
  const t = useCurrentFrame() / FPS;
  const g = groups(words).find((g, i, all) => t >= g[0].start - 0.05 && t < (all[i + 1]?.[0].start ?? g[g.length - 1].end + 0.4) - 0.05 && t < g[g.length - 1].end + 0.6);
  if (!g) return null;
  return (
    <div style={{ position: "absolute", left: 90, right: 150, top: y, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 26px" }}>
      {g.map((w, i) => {
        const on = t >= w.start - 0.03;
        const now = on && t < w.end + 0.05;
        const s = interpolate(t, [w.start - 0.03, w.start + 0.09], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <span key={i} style={{ font: /\d/.test(w.w) ? `400 92px/1.2 ${F.title}` : `400 112px/1.05 ${F.comic}`, letterSpacing: "0.03em", textTransform: "uppercase", color: now ? C.orange : w.key ? C.lamp : C.cream, WebkitTextStroke: `9px ${C.ink}`, paintOrder: "stroke fill", textShadow: `6px 7px 0 ${C.ink}`, opacity: on ? 1 : 0, transform: `scale(${on ? s : 0.6}) rotate(${now ? -3 : 0}deg)`, display: "inline-block" }}>
            {w.w.replace(/[.,!?…:;]+$/, "")}
          </span>
        );
      })}
    </div>
  );
};
