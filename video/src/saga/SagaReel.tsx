import { loadFont as mincho } from "@remotion/google-fonts/ShipporiMincho";
import { loadFont as gothic } from "@remotion/google-fonts/ZenKakuGothicNew";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, staticFile, useCurrentFrame, type CalculateMetadataFunction } from "remotion";
import { LIBRARY } from "../puppet/library";
import { Puppet, type PuppetData } from "../puppet/Puppet";
import type { Word } from "../types";
import { SAGA } from "./config";

// Saga Reel: washi paper, black ink, an accent colour for seals, and your 2D puppet host.
// Reads public/stories/<story>/timeline.json (pipeline/voice.py) and public/saga/host/puppet.json (pipeline/puppet/prep_puppet.py).
// Page name, handle and colours come from ./config.ts.

export const SF = {
  title: mincho("normal", { weights: ["800"], subsets: ["latin"] }).fontFamily,
  ui: gothic("normal", { weights: ["700", "900"], subsets: ["latin"] }).fontFamily,
};
export const SC = { ...SAGA.colors, red: SAGA.colors.accent };
// a colour of the palette with some transparency
export const fade = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const FPS = 30;
const PUP = SAGA.host;
const THEME = SAGA.theme;
export const handleTag = () => `+ ${SAGA.handle.startsWith("@") ? "" : "@"}${SAGA.handle}`;

type SShot = {
  type: "host" | "card" | "photo" | "doc"; start: number; at?: string; anim?: string; kicker?: string; big?: string; sub?: string; seal?: string; fx?: "punch" | "none";
  cta?: { step: number; send?: string; comment?: string; like?: boolean };
  src?: string; label?: string; credit?: string; zoom?: number[]; focus?: number[]; w?: number; h?: number;          // photo
  journal?: string; year?: string; title?: string; authors?: string; quote?: string; stamp?: string;                 // doc (the study / source itself)
};
type SBeat = { start: number; end: number; shots: SShot[] };
type STimeline = { title: string; hook?: string; words: Word[]; beats: SBeat[]; storyEnd: number; total: number };
export type SagaProps = { story: string; timeline?: STimeline; puppet?: PuppetData };

export const loadPuppet = async (): Promise<PuppetData> => {
  const r = await fetch(staticFile(`${PUP}/puppet.json`));
  if (!r.ok) throw new Error(`No host found at public/${PUP}/puppet.json. Run ./setup.sh (placeholder host) or build yours: see .claude/skills/make-saga-reel/HOST.md`);
  return r.json();
};

export const calcSaga: CalculateMetadataFunction<SagaProps> = async ({ props }) => {
  const timeline: STimeline = await (await fetch(staticFile(`stories/${props.story}/timeline.json`))).json();
  return { durationInFrames: Math.ceil((timeline.total + 0.6) * FPS), props: { ...props, timeline, puppet: await loadPuppet() } };
};

// ---------- background
export const Paper = ({ enso = 1 }: { enso?: number }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, ${SC.paper} 0%, ${SC.paper2} 100%)` }}>
    <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, opacity: 0.35, mixBlendMode: "multiply" }}>
      <filter id="fiber"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.04" numOctaves="2" seed="3" /><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.28  0 0 0 0.55 0" /></filter>
      <rect width="1080" height="1920" filter="url(#fiber)" />
    </svg>
    {enso ? <Enso /> : null}
  </AbsoluteFill>
);
const Enso = () => (
  <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
    <filter id="brush"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="8" /><feDisplacementMap in="SourceGraphic" scale="26" /></filter>
    <circle cx="540" cy="1080" r="430" fill="none" stroke={SC.red} strokeWidth="62" strokeDasharray="2500 300" strokeLinecap="round" opacity="0.82" filter="url(#brush)" transform="rotate(-70 540 1080)" />
  </svg>
);

// ---------- ink brush wipe (covers the cut between two different shots)
const InkWipe = ({ dir }: { dir: number }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, 14], [-1900, 1900]) * dir;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
        <filter id="wipe"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.08" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="90" /></filter>
        <g transform={`translate(${x} 0) skewX(-14)`} filter="url(#wipe)">
          <rect x="-200" y="-200" width="1480" height="2320" fill={SC.ink} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------- energy: camera moves on host shots + anime speed lines on reactions
const REACT = new Set(["shocked", "mind_blown", "laugh"]);
const REACT_SFX = new Set(["shocked", "mind_blown"]);
const CLOSE = new Set(["shocked", "mind_blown", "laugh", "side_eye", "look_up", "zen"]);
const BEAT = 60 / SAGA.bpm; // music tempo, for a small pulse on every beat
const Camera = ({ anim, dur, cta, children }: { anim: string; dur: number; cta: boolean; children: React.ReactNode }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  let s = 1, ox = 50, oy = 60, sx = 0, sy = 0;
  if (cta) {
    s = 1;
  } else if (CLOSE.has(anim)) {
    // slam into a close-up on the face, then keep drifting in
    const slam = interpolate(f, [0, 6], [1.9, 1.5], { extrapolateRight: "clamp" });
    s = slam + 0.06 * (f / dur);
    ox = 50; oy = 32;
    if (REACT.has(anim) && f < 10) { sx = (random(`cx${f}`) - 0.5) * 26 * (1 - f / 10); sy = (random(`cy${f}`) - 0.5) * 18 * (1 - f / 10); }
  } else {
    s = interpolate(f, [0, 5], [1.12, 1.0], { extrapolateRight: "clamp" }) + 0.07 * (f / dur);
  }
  const ph = (t % BEAT) / BEAT;
  s *= 1 + 0.01 * Math.exp(-ph * 6);   // tiny bump on each beat
  return <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${s})`, transformOrigin: `${ox}% ${oy}%` }}>{children}</AbsoluteFill>;
};
const SpeedLines = () => {
  const f = useCurrentFrame();
  const lines = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2 + random(`a${i}${Math.floor(f / 2)}`) * 0.05;
    const r0 = 330 + random(`r${i}${Math.floor(f / 2)}`) * 160;
    const w = 6 + random(`w${i}`) * 16;
    return { a, r0, w, red: i % 7 === 0 };
  });
  return (
    <AbsoluteFill>
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, opacity: interpolate(f, [0, 3], [0, 1], { extrapolateRight: "clamp" }) }}>
        {lines.map((l, i) => {
          const cx = 540, cy = 820;
          const x1 = cx + Math.cos(l.a) * l.r0, y1 = cy + Math.sin(l.a) * l.r0;
          const x2 = cx + Math.cos(l.a) * 1500, y2 = cy + Math.sin(l.a) * 1500;
          const n = { x: -Math.sin(l.a) * l.w, y: Math.cos(l.a) * l.w };
          return <polygon key={i} points={`${x1},${y1} ${x2 + n.x},${y2 + n.y} ${x2 - n.x},${y2 - n.y}`} fill={l.red ? SC.red : SC.ink} opacity={l.red ? 0.75 : 0.55} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

// ---------- the host, full size or small in the corner
const HostView = ({ data, anim, words, small }: { data: PuppetData; anim: string; words: Word[]; small?: boolean }) => {
  const spec = LIBRARY[anim] ?? LIBRARY.talk;
  // shots are Sequences: the puppet needs absolute time for lip-sync, so shift words back by the shot start
  return (
    <AbsoluteFill style={small ? { transform: "translate(290px, 150px) scale(0.6)", transformOrigin: "50% 100%" } : undefined}>
      <Puppet data={data} base={PUP} spec={spec} words={words} seed={anim} />
    </AbsoluteFill>
  );
};

// ---------- ink card
const Seal = ({ text, delay = 8 }: { text: string; delay?: number }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [delay, delay + 5], [2.4, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const o = interpolate(f, [delay, delay + 2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", right: 70, top: 400, width: 150, height: 150, background: SC.red, borderRadius: 14, transform: `scale(${s}) rotate(-8deg)`, opacity: o * 0.92, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `inset 0 0 0 8px ${fade(SC.paper, 0.85)}` }}>
      <div style={{ font: `800 ${text.length > 1 ? 66 : 96}px/1 ${SF.title}`, color: SC.paper, writingMode: "vertical-rl" }}>{text}</div>
    </div>
  );
};
const Card = ({ kicker, big, sub, seal, punch }: { kicker?: string; big?: string; sub?: string; seal?: string; punch?: boolean }) => {
  const f = useCurrentFrame();
  const longest = Math.max(...(big ?? "").split(" ").map((w) => w.length), 1);
  const text = big ?? "";
  const short = text.length <= 8;                       // numbers like "3 MIN", "46%": one line, sized to fit
  const size = short ? Math.min(260, Math.floor(1400 / Math.max(text.length, 1))) : Math.min(300, Math.floor(1120 / longest), Math.floor(3000 / Math.max(text.length, 1)));
  const pop = interpolate(f, [0, 7], [punch ? 1.5 : 1.12, 1], { extrapolateRight: "clamp" });
  const shake = punch && f < 10 ? (random(`k${f}`) - 0.5) * 30 * (1 - f / 10) : 0;
  const stroke = interpolate(f, [4, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ transform: `translate(${shake}px, ${shake * 0.5}px)` }}>
      <div style={{ position: "absolute", top: 600, left: 60, right: 60, textAlign: "center" }}>
        <div style={{ font: `900 46px/1 ${SF.ui}`, color: SC.red, letterSpacing: "0.22em" }}>{kicker}</div>
        <div style={{ font: `800 ${size}px/1.02 ${SF.title}`, color: SC.ink, margin: "34px 0 10px", transform: `scale(${pop})` }}>{short ? <span style={{ whiteSpace: "nowrap" }}>{text}</span> : text.split(" ").map((w, i) => <span key={i} style={{ whiteSpace: "nowrap", display: "inline-block", margin: "0 0.12em" }}>{w}</span>)}</div>
        <svg width="760" height="60" viewBox="0 0 760 60" style={{ display: "block", margin: "0 auto" }}>
          <filter id="ul"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="2" /><feDisplacementMap in="SourceGraphic" scale="14" /></filter>
          <path d="M20 36 C 220 14, 520 52, 740 24" stroke={SC.red} strokeWidth="16" fill="none" strokeLinecap="round" strokeDasharray="800" strokeDashoffset={800 * (1 - stroke)} filter="url(#ul)" />
        </svg>
        {sub ? <div style={{ font: `700 50px/1.25 ${SF.ui}`, color: SC.grey, marginTop: 18 }}>{sub}</div> : null}
      </div>
      {seal ? <Seal text={seal} /> : null}
      {punch ? <AbsoluteFill style={{ background: SC.red, opacity: interpolate(f, [0, 5], [0.45, 0], { extrapolateRight: "clamp" }) }} /> : null}
    </AbsoluteFill>
  );
};

// ---------- real photo, shown as a print pinned on the paper (label tag + credit)
const PhotoPrint = ({ url, w = 1600, h = 1000, label, credit, zoom = [1, 1.12], focus = [50, 50], dur, tilt }: { url: string; w?: number; h?: number; label?: string; credit?: string; zoom?: number[]; focus?: number[]; dur: number; tilt: number }) => {
  const f = useCurrentFrame();
  const maxW = 900, maxH = 620;
  const r = Math.min(maxW / w, maxH / h);
  const W = Math.round(w * r), H = Math.round(h * r);
  const z = interpolate(f, [0, dur], [zoom[0], zoom[1]], { extrapolateRight: "clamp" });
  const drop = interpolate(f, [0, 8], [1.08, 1], { extrapolateRight: "clamp" });
  const lab = interpolate(f, [6, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: (1080 - W) / 2 - 18, top: 540, width: W + 36, padding: 18, paddingBottom: 54, background: "#fbf7ee", boxShadow: "0 18px 40px rgba(40,30,20,.35)", transform: `rotate(${tilt}deg) scale(${drop})` }}>
        <div style={{ width: W, height: H, overflow: "hidden", background: "#222" }}>
          <Img src={url} style={{ width: W, height: H, objectFit: "cover", transform: `scale(${z})`, transformOrigin: `${focus[0]}% ${focus[1]}%`, filter: "sepia(.18) contrast(1.05)" }} />
        </div>
        {credit ? <div style={{ position: "absolute", left: 22, bottom: 14, font: `700 22px/1 ${SF.ui}`, color: SC.grey }}>{credit}</div> : null}
        {/* red tape corner */}
        <div style={{ position: "absolute", right: -30, top: -18, width: 150, height: 44, background: fade(SC.red, 0.82), transform: "rotate(28deg)" }} />
      </div>
      {label ? (
        <div style={{ position: "absolute", top: 478, left: (1080 - W) / 2 - 30, opacity: lab, transform: `translateY(${(1 - lab) * -16}px) rotate(-3deg)` }}>
          <span style={{ font: `900 42px/1 ${SF.ui}`, color: SC.paper, background: SC.red, padding: "12px 24px", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{label}</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------- the study itself, as a journal page (our own layout of the reference, not a copy of the paper)
const Doc = ({ journal, year, title, authors, quote, stamp }: { journal?: string; year?: string; title?: string; authors?: string; quote?: string; stamp?: string }) => {
  const f = useCurrentFrame();
  const slide = interpolate(f, [0, 9], [180, 0], { extrapolateRight: "clamp" });
  const hl = interpolate(f, [12, 26], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, right: 110, top: 520, padding: "46px 54px 60px", background: "#fdfaf3", boxShadow: "0 22px 50px rgba(40,30,20,.35)", transform: `translateY(${slide}px) rotate(-1.5deg)` }}>
        <div style={{ font: `700 26px/1.3 ${SF.ui}`, color: SC.grey, letterSpacing: "0.06em", borderBottom: `3px solid ${SC.ink}`, paddingBottom: 12 }}>{journal} · {year}</div>
        <div style={{ font: `800 50px/1.15 ${SF.title}`, color: SC.ink, margin: "26px 0 16px" }}>{title}</div>
        <div style={{ font: `700 30px/1.3 ${SF.ui}`, color: SC.grey }}>{authors}</div>
        {[0, 1, 2, 3].map((i) => <div key={i} style={{ height: 14, background: "#ddd3bf", margin: "20px 0 0", width: `${[100, 94, 98, 70][i]}%` }} />)}
        {quote ? (
          <div style={{ marginTop: 26, font: `700 36px/1.35 ${SF.ui}`, color: SC.ink, backgroundImage: `linear-gradient(transparent 55%, ${fade(SC.red, 0.35)} 55%)`, backgroundSize: `${hl}% 100%`, backgroundRepeat: "no-repeat", display: "inline" }}>“{quote}”</div>
        ) : null}
      </div>
      <div style={{ position: "absolute", right: 90, top: 470, transform: "rotate(10deg)", font: `900 40px/1 ${SF.ui}`, color: SC.red, border: `6px solid ${SC.red}`, padding: "10px 18px", opacity: interpolate(f, [8, 11], [0, 0.9], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>{stamp ?? SAGA.docStamp}</div>
    </AbsoluteFill>
  );
};

// ---------- captions (2–4 words at a time, key words in red)
const groups = (words: Word[]) => {
  const out: Word[][] = []; let cur: Word[] = [];
  for (const w of words) {
    // keep each caption on one line: max 3 words and ~20 letters
    if (cur.length && cur.map((x) => x.w).join(" ").length + w.w.length + 1 > 20) { out.push(cur); cur = []; }
    cur.push(w);
    if (cur.length >= 3 || /[.?!,…]$/.test(w.w)) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out;
};
const Captions = ({ words, t }: { words: Word[]; t: number }) => {
  const g = groups(words).find((g) => t >= g[0].start - 0.05 && t <= g[g.length - 1].end + 0.25);
  if (!g) return null;
  const f = Math.round((t - g[0].start) * FPS);
  const s = interpolate(f, [0, 4], [0.9, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 330, left: 60, right: 60, textAlign: "center", transform: `scale(${s})` }}>
      <span style={{ font: `900 76px/1.15 ${SF.ui}`, color: SC.ink, background: fade(SC.paper, 0.82), padding: "6px 22px", borderRadius: 12, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>
        {g.map((w, i) => (
          <span key={i} style={{ color: w.key ? SC.red : t >= w.start ? SC.ink : fade(SC.ink, 0.45) }}>{w.w.replace(/\.\.\.$/, "…")} </span>
        ))}
      </span>
    </div>
  );
};

// ---------- hook title + call to action
const Hook = ({ text }: { text: string }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 4, 86, 96], [0, 1, 1, 0], { extrapolateRight: "clamp" });
  const s = interpolate(f, [0, 6], [1.3, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 250, left: 50, right: 50, textAlign: "center", opacity: o, transform: `scale(${s}) rotate(-2deg)` }}>
      <span style={{ font: `800 112px/1.32 ${SF.title}`, color: SC.paper, background: SC.ink, padding: "4px 34px 10px", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{text}</span>
    </div>
  );
};
const CtaSaga = ({ step, send, comment, like }: { step: number; send?: string; comment?: string; like?: boolean }) => {
  const f = useCurrentFrame();
  const pop = (on: boolean) => (on ? interpolate(f, [0, 6, 10], [0, 1.15, 1], { extrapolateRight: "clamp" }) : 1);
  const tag = (top: number, rot: number, on: boolean, kicker: string, big: string) => (
    <div style={{ position: "absolute", top, left: 80, right: 80, textAlign: "center", transform: `scale(${pop(on)}) rotate(${rot}deg)` }}>
      <div style={{ display: "inline-block", background: SC.paper, border: `8px solid ${SC.ink}`, boxShadow: `12px 12px 0 ${SC.red}`, padding: "14px 40px 18px" }}>
        <div style={{ font: `900 40px/1 ${SF.ui}`, color: SC.red, letterSpacing: "0.2em" }}>{kicker}</div>
        <div style={{ font: `800 62px/1.08 ${SF.title}`, color: SC.ink, marginTop: 8 }}>{big}</div>
      </div>
    </div>
  );
  if (like) {
    // like ending: a seal with a heart (LIKE), then FOLLOW
    const beat = 1 + 0.05 * Math.sin((f / FPS) * Math.PI * 2 * 1.6);
    return (
      <AbsoluteFill>
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${pop(step === 1) * (step === 1 ? beat : 1)}) rotate(-4deg)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 26, background: SC.red, padding: "18px 44px 20px 30px", boxShadow: `12px 12px 0 ${SC.ink}`, border: `6px solid ${SC.paper}`, outline: `6px solid ${SC.red}` }}>
            <svg width="96" height="88" viewBox="0 0 24 22"><path d="M12 21s-9-5.6-9-12.1C3 5.3 5.6 3 8.4 3c1.7 0 3 .9 3.6 2.2C12.6 3.9 13.9 3 15.6 3 18.4 3 21 5.3 21 8.9 21 15.4 12 21 12 21z" fill={SC.paper} /></svg>
            <div style={{ font: `800 92px/1 ${SF.title}`, color: SC.paper }}>LIKE</div>
          </div>
        </div>
        {step >= 2 ? tag(1500, -1, step === 2, "FOLLOW", handleTag()) : null}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      {step >= 1 && send ? tag(110, -2, step === 1, "SEND THIS TO", send) : null}
      {step >= 2 && comment ? tag(372, 2, step === 2, "COMMENT", comment) : null}
      {step >= 3 ? tag(1500, -1, step === 3, "FOLLOW", handleTag()) : null}
    </AbsoluteFill>
  );
};

// ---------- the Reel
export const SagaReel = ({ story, timeline, puppet }: SagaProps) => {
  const frame = useCurrentFrame();
  if (!timeline || !puppet) return null;
  const t = frame / FPS;
  const shots = timeline.beats.flatMap((b) => b.shots);
  const end = timeline.total + 0.6;
  const ctaOn = shots.some((s) => s.cta && t >= s.start);
  const hookOn = !!timeline.hook && t < 3.2;
  return (
    <AbsoluteFill style={{ background: SC.paper }}>
      <Paper enso={0} />
      {shots.map((s, i) => {
        const from = Math.round(s.start * FPS);
        const to = Math.round((shots[i + 1]?.start ?? end) * FPS);
        const words = timeline.words.map((w) => ({ ...w, start: w.start - s.start, end: w.end - s.start }));
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)}>
            {s.type === "host" ? (
              <>
                {REACT.has(s.anim ?? "") ? <SpeedLines /> : <Enso />}
                <Camera anim={s.anim ?? "talk"} dur={Math.max(1, to - from)} cta={!!s.cta}>
                  <HostView data={puppet} anim={s.anim ?? "talk"} words={words} />
                </Camera>
                {s.cta ? <CtaSaga {...s.cta} /> : null}
              </>
            ) : (
              <>
                {s.type === "photo" ? (
                  <PhotoPrint url={staticFile(`stories/${story}/${s.src}`)} w={s.w} h={s.h} label={s.label} credit={s.credit} zoom={s.zoom} focus={s.focus} dur={Math.max(1, to - from)} tilt={i % 2 ? 1.4 : -1.2} />
                ) : s.type === "doc" ? (
                  <Doc journal={s.journal} year={s.year} title={s.title} authors={s.authors} quote={s.quote} stamp={s.stamp} />
                ) : (
                  <Card kicker={s.kicker} big={s.big} sub={s.sub} seal={s.seal} punch={s.fx === "punch"} />
                )}
                <HostView data={puppet} anim="talk_calm" words={words} small />
              </>
            )}
          </Sequence>
        );
      })}
      {/* ink wipe when the kind of shot changes (host <-> card) */}
      {shots.map((s, i) => (i > 0 && s.type !== shots[i - 1].type && s.fx !== "punch" ? (
        <Sequence key={`w${i}`} from={Math.round(s.start * FPS) - 7} durationInFrames={15}><InkWipe dir={i % 2 ? 1 : -1} /></Sequence>
      ) : null))}
      {!ctaOn && !hookOn ? <Captions words={timeline.words} t={t} /> : null}
      {timeline.hook ? <Sequence durationInFrames={Math.round(3.2 * FPS)}><Hook text={timeline.hook} /></Sequence> : null}
      <Audio src={staticFile(`stories/${story}/voice.wav`)} />
      {/* music ducks under the voice and comes up in the gaps */}
      <Audio src={staticFile(`${THEME}/saga-beat.wav`)} volume={(f) => {
        const tt = f / FPS;
        const talk = timeline.words.some((w) => tt >= w.start - 0.15 && tt <= w.end + 0.2);
        return (talk ? 0.09 : 0.22) * interpolate(f, [0, 10, (end - 1.2) * FPS, end * FPS], [0, 1, 1, 0], { extrapolateRight: "clamp" });
      }} />
      {/* sound effects: taiko on big numbers, blade "shing" on reactions, brush swish on wipes, pop on stickers */}
      {shots.map((s, i) => {
        const at = Math.round(s.start * FPS);
        const sfx = s.fx === "punch" ? ["taiko", 0.55] : REACT_SFX.has(s.anim ?? "") && s.type === "host" ? ["shing", 0.32] : s.cta ? ["pop", 0.5] : null;
        const wipe = i > 0 && s.type !== shots[i - 1].type && s.fx !== "punch";
        return (
          <Sequence key={`s${i}`} from={Math.max(0, at - (wipe ? 7 : 0))} durationInFrames={45}>
            {wipe ? <Audio src={staticFile(`${THEME}/sfx/swish.wav`)} volume={0.35} /> : null}
            {sfx ? <Sequence from={wipe ? 7 : 0}><Audio src={staticFile(`${THEME}/sfx/${sfx[0]}.wav`)} volume={sfx[1] as number} /></Sequence> : null}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
