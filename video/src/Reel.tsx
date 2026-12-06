import { AbsoluteFill, Audio, Sequence, interpolate, random, staticFile, useCurrentFrame, type CalculateMetadataFunction } from "remotion";
import { Captions } from "./Captions";
import { Film } from "./Film";
import { HostCorner, HostFull } from "./Host";
import { Print } from "./Print";
import { Card, Cta, HookTitle } from "./Scenes";
import { C, F, FPS } from "./theme";
import type { ReelProps, Shot, Timeline, Word } from "./types";

// Reads public/stories/<story>/timeline.json (made by pipeline/voice.py) and sets the video length from it.
export const calcReel: CalculateMetadataFunction<ReelProps> = async ({ props }) => {
  const timeline: Timeline = await (await fetch(staticFile(`stories/${props.story}/timeline.json`))).json();
  return { durationInFrames: Math.ceil(timeline.total * FPS), props: { ...props, timeline } };
};

const sec = (s: number) => Math.round(s * FPS);
const IN = 8;              // frames a transition takes
const MUSIC = "theme/music/hidden-agenda.mp3";

const ShotView = ({ s, story, words, dur, i }: { s: Shot; story: string; words: Word[]; dur: number; i: number }) => {
  if (s.type === "host") return <>{<HostFull words={words} zoom={1.08} />}{s.cta ? <Cta {...s.cta} /> : null}</>;
  if (s.type === "card") return <Card {...s} dur={dur} />;
  return <Print {...s} story={story} dur={dur} tilt={i % 2 ? 1.6 : -1.4} />;
};

// How a shot comes in: whip (slide + motion blur, alternating sides), punch (zoom slam + flash + shake) or glitch (VHS jitter).
const Enter = ({ s, i, children }: { s: Shot; i: number; children: React.ReactNode }) => {
  const f = useCurrentFrame();
  if (i === 0 || s.fx === "none") return <AbsoluteFill>{children}</AbsoluteFill>;
  const k = interpolate(f, [0, IN], [1, 0], { extrapolateRight: "clamp" });
  const e = k * k;
  if (s.fx === "punch") {
    const shake = f < 12 ? (random(`sx${i}${f}`) - 0.5) * 34 * (1 - f / 12) : 0;
    return (
      <AbsoluteFill style={{ transform: `scale(${1 + 0.35 * e}) translate(${shake}px, ${shake * 0.6}px)` }}>
        {children}
        <AbsoluteFill style={{ background: "#fff", opacity: interpolate(f, [0, 5], [0.85, 0], { extrapolateRight: "clamp" }) }} />
      </AbsoluteFill>
    );
  }
  if (s.fx === "glitch") {
    const on = f < 12;
    const jx = on ? (random(`gx${i}${f}`) - 0.5) * 90 : 0;
    return (
      <AbsoluteFill style={{ transform: `translateX(${jx}px) skewX(${on ? jx / 12 : 0}deg)`, filter: on ? `hue-rotate(${random(`gh${f}`) * 180}deg) saturate(2) contrast(1.4)` : "none" }}>
        {children}
        {on ? <AbsoluteFill style={{ background: `repeating-linear-gradient(0deg, rgba(255,0,80,.25) 0 ${6 + (f % 5) * 6}px, rgba(0,255,200,.18) 0 ${14 + (f % 3) * 10}px, transparent 0 60px)`, mixBlendMode: "screen" }} /> : null}
      </AbsoluteFill>
    );
  }
  const dir = i % 2 ? 1 : -1;
  return <AbsoluteFill style={{ transform: `translateX(${dir * 1080 * e}px)`, filter: e > 0.02 ? `blur(${18 * e}px)` : "none" }}>{children}</AbsoluteFill>;
};

export const Reel = ({ story, timeline }: ReelProps) => {
  const f = useCurrentFrame();
  if (!timeline) return null;
  const t = f / FPS;
  const { beats, words, advert: ad } = timeline;
  const end = ad ? ad.start : timeline.total;
  const shots = beats.flatMap((b) => b.shots);
  const spans = shots.map((s, i) => ({ s, i, from: i === 0 ? 0 : s.start, to: shots[i + 1]?.start ?? end }));
  const cur = spans.find((x) => t >= x.from && t < x.to);
  const hookEnd = Math.min(3.2, shots[1]?.start ?? 3.2);   // the hook title shows until 3.2 s or until the second shot starts
  const corner = cur && cur.s.type !== "host" && !(timeline.hook && t < hookEnd) ? 1 : 0;
  return (
    <AbsoluteFill style={{ background: C.night }}>
      {spans.map(({ s, i, from, to }) => (
        <Sequence key={i} from={sec(from)} durationInFrames={Math.max(1, sec(to - from) + IN)}>
          <Enter s={s} i={i}><ShotView s={s} story={story} words={words} dur={to - from} i={i} /></Enter>
        </Sequence>
      ))}
      {t < end ? <HostCorner words={words} show={corner} /> : null}
      {t < end && !(cur && cur.s.type === "host" && cur.s.cta) ? <Captions words={words} y={1262} /> : null}
      {timeline.hook ? <Sequence durationInFrames={sec(hookEnd)}><HookTitle text={timeline.hook} dur={hookEnd} /></Sequence> : null}
      {t < end ? (
        <div style={{ position: "absolute", left: 60, top: 250, font: `400 44px/1 ${F.vhs}`, letterSpacing: "0.14em", color: C.green, textShadow: "0 0 12px rgba(125,255,176,.5)" }}>
          &#9654; PLAY &nbsp;<span style={{ color: C.cream }}>{timeline.year}</span>
        </div>
      ) : null}
      <Film />
      <Audio src={staticFile(`stories/${story}/voice.wav`)} />
      {/* music: quiet under the voice, a bit up in the gaps, fades in and out */}
      <Audio src={staticFile(MUSIC)} volume={(fr) => {
        const tt = fr / FPS;
        const fade = Math.min(1, tt / 0.8, (timeline.total - tt) / 1.5);
        const talk = words.some((w) => tt >= w.start - 0.15 && tt <= w.end + 0.3);
        return Math.max(0, fade) * (talk ? 0.09 : 0.2);
      }} />
      {/* sound effects: only the shots that ask for one (no sound on ordinary picture changes) */}
      {spans.filter(({ s }) => s.sfx).map(({ s, i, from }) => (
        <Sequence key={`s${i}`} from={sec(from)}>
          <Audio src={staticFile(`theme/sfx/${s.sfx}.wav`)} volume={s.sfx === "impact" ? 0.75 : s.sfx === "riser" ? 0.35 : 0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
