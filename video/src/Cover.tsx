import { AbsoluteFill, Img, staticFile, type CalculateMetadataFunction } from "remotion";
import { C, F } from "./theme";

// The Reel's cover image (thumbnail). Same branding every time, but 4 different layouts to rotate:
//   print  — tilted old print + huge title          vhs   — full-bleed photo with VHS screen text
//   split  — the host next to the photo              rays  — comic sun-rays, photo in a round badge
// Everything important stays inside the middle 1080×1440 (the part the profile grid shows).
export type CoverSpec = { pixel?: boolean; style: "print" | "vhs" | "split" | "rays"; photo: string; focus?: number[]; zoom?: number; hook: string; kicker: string; label: string; year: string; accent?: string };
type Props = { story: string; style?: CoverSpec["style"]; spec?: CoverSpec };

export const calcCover: CalculateMetadataFunction<Props> = async ({ props }) => {
  const s = await (await fetch(staticFile(`stories/${props.story}/script.json`))).json();
  return { props: { ...props, spec: { year: s.year, ...s.cover, style: props.style ?? s.cover.style } } };
};

const stroke = (w: number, c = C.ink) => ({ WebkitTextStroke: `${w}px ${c}`, paintOrder: "stroke fill" as const });
const Grain = () => <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,.04) 0 2px, transparent 2px 5px), radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.55))" }} />;
const Photo = ({ src, focus = [50, 50], zoom = 1, style, pixel }: { src: string; focus?: number[]; zoom?: number; style?: React.CSSProperties; pixel?: boolean }) => (
  <div style={{ overflow: "hidden", ...style }}>
    <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${focus[0]}% ${focus[1]}%`, transform: `scale(${zoom})`, transformOrigin: `${focus[0]}% ${focus[1]}%`, filter: "sepia(.3) contrast(1.12)", imageRendering: pixel ? "pixelated" : "auto" }} />
  </div>
);
const Label = ({ text, rot, style }: { text: string; rot: number; style?: React.CSSProperties }) => (
  <div style={{ position: "absolute", background: C.orange, color: C.paper, border: `6px solid ${C.ink}`, boxShadow: `9px 9px 0 ${C.ink}`, font: `400 64px/1 ${F.comic}`, letterSpacing: "0.04em", padding: "14px 24px 10px", transform: `rotate(${rot}deg)`, whiteSpace: "nowrap", ...style }}>{text}</div>
);
const Play = ({ year, style }: { year: string; style?: React.CSSProperties }) => (
  <div style={{ position: "absolute", font: `400 58px/1 ${F.vhs}`, letterSpacing: "0.14em", color: C.green, textShadow: "0 0 16px rgba(125,255,176,.6)", ...style }}>&#9654; PLAY <span style={{ color: C.cream }}>{year}</span></div>
);
const HostFace = ({ size, style }: { size: number; style?: React.CSSProperties }) => (
  <div style={{ position: "absolute", width: size, height: size, borderRadius: "50%", overflow: "hidden", border: `9px solid ${C.cream}`, boxShadow: `10px 10px 0 ${C.ink}`, background: "#2b2350", ...style }}>
    <Img src={staticFile("theme/talk/01.jpg")} style={{ position: "absolute", height: size * 3.6, width: size * 5.76, left: size / 2 - size * 2.88, top: size / 2 - size }} />
  </div>
);

export const Cover = ({ story, spec }: Props) => {
  if (!spec) return null;
  const src = staticFile(`stories/${story}/${spec.photo}`);
  const words = spec.hook.split(" ");
  // title size shrinks for long words, so nothing runs off the image
  const fit = (max: number, perChar: number) => Math.min(max, Math.floor(980 / Math.max(...words.map((w) => w.length)) / perChar));
  if (spec.style === "vhs") return (
    <AbsoluteFill style={{ background: C.night }}>
      <Photo src={src} pixel={spec.pixel} focus={spec.focus} zoom={spec.zoom} style={{ position: "absolute", inset: 0 }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(18,13,36,.95) 0%, rgba(18,13,36,.85) 32%, transparent 48%, transparent 72%, rgba(18,13,36,.9) 92%)" }} />
      <Play year={spec.year} style={{ left: 70, top: 270 }} />
      <div style={{ position: "absolute", right: 70, top: 270, font: `400 58px/1 ${F.vhs}`, color: C.cream, letterSpacing: "0.1em" }}>SP 0:00:47</div>
      <div style={{ position: "absolute", left: 50, right: 50, top: 370, font: `400 ${fit(170, 0.55)}px/0.9 ${F.comic}`, color: C.cream, ...stroke(14), textShadow: `10px 12px 0 ${C.ink}`, transform: "rotate(-3deg)" }}>
        {words.map((w, i) => <span key={i} style={{ color: i === words.length - 1 ? C.orange : C.cream }}>{w} </span>)}
      </div>
      <Label text={spec.label} rot={4} style={{ right: 60, top: 1300 }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 1560, font: `400 54px/1 ${F.vhs}`, letterSpacing: "0.2em", color: C.green }}>{spec.kicker}</div>
      <Grain />
    </AbsoluteFill>
  );
  if (spec.style === "split") return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, #3b2a6e, ${C.night} 60%)` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, textAlign: "center", font: `400 54px/1 ${F.vhs}`, letterSpacing: "0.2em", color: C.green }}>{spec.kicker}</div>
      <div style={{ position: "absolute", left: 40, right: 40, top: 330, textAlign: "center", font: `400 ${fit(150, 0.98)}px/0.95 ${F.title}`, color: C.orange, ...stroke(12), textShadow: `9px 11px 0 ${C.cream}` }}>{spec.hook}</div>
      <div style={{ position: "absolute", right: 50, top: 830, width: 620, height: 760, background: "#f4ecdc", padding: 18, transform: "rotate(3deg)", boxShadow: "0 30px 60px rgba(0,0,0,.6)" }}>
        <Photo src={src} pixel={spec.pixel} focus={spec.focus} zoom={spec.zoom} style={{ width: "100%", height: "100%" }} />
      </div>
      <HostFace size={420} style={{ left: 40, top: 1030 }} />
      <Label text={spec.label} rot={-5} style={{ right: 120, top: 1560 }} />
      <Grain />
    </AbsoluteFill>
  );
  if (spec.style === "rays") return (
    <AbsoluteFill style={{ background: C.orange, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -1460, top: -1500, width: 4000, height: 4000, background: `repeating-conic-gradient(#f4a35c 0 7deg, ${C.orange} 7deg 14deg)` }} />
      <div style={{ position: "absolute", left: 140, top: 300, width: 800, height: 800, borderRadius: "50%", border: `16px solid ${C.ink}`, boxShadow: `14px 14px 0 ${C.ink}`, overflow: "hidden", background: C.cream }}>
        <Photo src={src} pixel={spec.pixel} focus={spec.focus} zoom={spec.zoom} style={{ width: "100%", height: "100%" }} />
      </div>
      <div style={{ position: "absolute", left: 40, right: 40, top: 1150, textAlign: "center", font: `400 ${fit(180, 0.55)}px/0.88 ${F.comic}`, color: C.cream, ...stroke(16), textShadow: `12px 14px 0 ${C.ink}`, transform: "rotate(-4deg)" }}>{spec.hook}</div>
      <Label text={spec.label} rot={-8} style={{ left: 70, top: 290, background: C.ink, color: C.lamp, borderColor: C.cream, boxShadow: `9px 9px 0 ${C.cream}` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1560, textAlign: "center", font: `400 58px/1 ${F.vhs}`, letterSpacing: "0.2em", color: C.ink }}>{spec.kicker}</div>
    </AbsoluteFill>
  );
  // print (default)
  return (
    <AbsoluteFill style={{ background: `radial-gradient(900px 900px at 80% 10%, rgba(122,92,200,.5), transparent 60%), radial-gradient(800px 800px at 0% 100%, rgba(232,131,58,.25), transparent 60%), ${C.night}` }}>
      <Play year={spec.year} style={{ left: 70, top: 270 }} />
      <div style={{ position: "absolute", left: 90, top: 380, width: 900, height: 760, background: "#f4ecdc", padding: 20, transform: "rotate(-3deg)", boxShadow: "0 35px 70px rgba(0,0,0,.65)" }}>
        <Photo src={src} pixel={spec.pixel} focus={spec.focus} zoom={spec.zoom} style={{ width: "100%", height: "100%" }} />
      </div>
      <Label text={spec.label} rot={5} style={{ right: 50, top: 330 }} />
      <div style={{ position: "absolute", left: 50, right: 50, top: 1190, font: `400 56px/1 ${F.vhs}`, letterSpacing: "0.2em", color: C.green }}>{spec.kicker}</div>
      <div style={{ position: "absolute", left: 40, right: 40, top: 1260, font: `400 ${fit(150, 0.98)}px/0.95 ${F.title}`, color: C.orange, ...stroke(12), textShadow: `9px 11px 0 ${C.cream}` }}>{spec.hook}</div>
      <Grain />
    </AbsoluteFill>
  );
};
