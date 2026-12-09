import { AbsoluteFill, random, staticFile, type CalculateMetadataFunction } from "remotion";
import { LIBRARY } from "../puppet/library";
import { Puppet, type PuppetData } from "../puppet/Puppet";
import { SAGA } from "./config";
import { Paper, SC, SF, fade, loadPuppet } from "./SagaReel";

// Saga cover: 2-line hook on top, the full host in a POSE (use a different one on every cover), a seal with the key number.
// Layout comes from the "cover" block in the story's script.json: {"lines": ["ALL EYES", "ON YOU?"], "seal": "23%", "anim": "shocked"}.
// anim = any animation name from puppet/library.ts (shocked, think, laugh, point_up, side_eye, mind_blown, shrug, zen...).
type CoverBlock = { lines: string[]; seal: string; anim?: string; bg?: "enso" | "lines" };
export type SagaCoverProps = { story: string; cover?: CoverBlock; puppet?: PuppetData };

export const calcSagaCover: CalculateMetadataFunction<SagaCoverProps> = async ({ props }) => {
  const script = await (await fetch(staticFile(`stories/${props.story}/script.json`))).json();
  return { props: { ...props, cover: props.cover ?? script.cover, puppet: props.puppet ?? (await loadPuppet()) } };
};

const Lines = () => (
  <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
    {Array.from({ length: 70 }, (_, i) => {
      const a = (i / 70) * Math.PI * 2;
      const r0 = 380 + random(`c${i}`) * 180, w = 6 + random(`cw${i}`) * 18;
      const cx = 540, cy = 1100;
      const x1 = cx + Math.cos(a) * r0, y1 = cy + Math.sin(a) * r0, x2 = cx + Math.cos(a) * 1700, y2 = cy + Math.sin(a) * 1700;
      const n = { x: -Math.sin(a) * w, y: Math.cos(a) * w };
      return <polygon key={i} points={`${x1},${y1} ${x2 + n.x},${y2 + n.y} ${x2 - n.x},${y2 - n.y}`} fill={i % 7 === 0 ? SC.red : SC.ink} opacity={i % 7 === 0 ? 0.75 : 0.5} />;
    })}
  </svg>
);

export const SagaCover = ({ story, cover, puppet }: SagaCoverProps) => {
  if (!cover || !puppet) return null;
  const { lines, seal, anim = "side_eye", bg } = cover;
  const no = story.match(/^\d+/)?.[0];
  const spec = { ...(LIBRARY[anim] ?? LIBRARY.idle), enter: "none" as const, blink: false, talk: false, motion: "breathe" as const };
  const back = bg ?? (["shocked", "mind_blown", "laugh"].includes(anim) ? "lines" : "enso");
  return (
    <AbsoluteFill>
      <Paper enso={0} />
      {back === "lines" ? <Lines /> : (
        <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
          <filter id="cb"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="5" /><feDisplacementMap in="SourceGraphic" scale="30" /></filter>
          <circle cx="540" cy="1150" r="450" fill="none" stroke={SC.red} strokeWidth="80" strokeDasharray="2600 300" strokeLinecap="round" filter="url(#cb)" transform="rotate(-60 540 1150)" />
        </svg>
      )}
      <AbsoluteFill>
        <Puppet data={puppet} base={SAGA.host} spec={spec} scale={2.45} seed="cover" />
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 190, left: 50, right: 50, textAlign: "center" }}>
        <div style={{ font: `900 44px/1 ${SF.ui}`, color: SC.red, letterSpacing: "0.3em", marginBottom: 26 }}>{SAGA.name}{no ? ` · ${no}` : ""}</div>
        {lines.map((l, i) => (
          <div key={i} style={{ whiteSpace: "nowrap", font: `800 ${Math.min(i === 0 ? 112 : 128, Math.floor(1250 / Math.max(l.length, 1)))}px/1.12 ${SF.title}`, color: i === 0 ? SC.ink : SC.paper, background: i === 0 ? "transparent" : SC.ink, display: "inline-block", padding: i === 0 ? 0 : "0 30px 10px", margin: "6px 0", transform: `rotate(${i ? -2 : 0}deg)` }}>{l}</div>
        ))}
      </div>
      <div style={{ position: "absolute", right: 50, top: 640, width: 220, height: 220, background: SC.red, borderRadius: 18, transform: "rotate(-9deg)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `inset 0 0 0 10px ${fade(SC.paper, 0.85)}` }}>
        <div style={{ whiteSpace: "nowrap", font: `800 ${Math.min(100, Math.floor(196 / (Math.max(seal.length, 1) * 0.72)))}px/1 ${SF.title}`, color: SC.paper }}>{seal}</div>
      </div>
    </AbsoluteFill>
  );
};
