import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, F, FPS } from "./theme";

// An archive photo shown like an old print: white border, slight tilt, drop shadow, over a blurred copy of itself.
// Inside the print the camera zooms in or out towards a focus point (Ken Burns).  zoom: [from, to], focus: [x%, y%].
// An optional orange label sticker pops in on the corner.
export const Print = ({ src, story, w = 1600, h = 1000, zoom = [1, 1.25], focus = [50, 50], label, credit, dur, tilt, missing, pixel }: {
  pixel?: boolean; src: string; story: string; w?: number; h?: number; zoom?: number[]; focus?: number[]; label?: string; credit?: string; dur: number; tilt: number; missing?: boolean;
}) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, dur * FPS], [0, 1], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const z = zoom[0] + (zoom[1] - zoom[0]) * p;
  // when zoomed in, slide the focus point towards the middle of the print (but never show the photo's edge)
  const shift = (f0: number) => Math.max(100 - f0 - (100 - f0) * z, Math.min(f0 * z - f0, (50 - f0) * (1 - 1 / Math.max(z, 1))));
  const tx = shift(focus[0]), ty = shift(focus[1]);
  const url = staticFile(`stories/${story}/${src}`);
  // fit the print inside 940 × 800 px (below the PLAY line and the host's round box), keeping the photo's shape
  const k = Math.min(940 / w, 800 / h);
  const pw = Math.round(w * k), ph = Math.round(h * k);
  const lab = interpolate(f, [5, 11], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(2.5)) });
  if (missing) return <AbsoluteFill style={{ background: C.night, color: C.lamp, font: `400 60px/1.2 ${F.vhs}`, justifyContent: "center", alignItems: "center" }}>MISSING PHOTO {src}</AbsoluteFill>;
  return (
    <AbsoluteFill style={{ background: "#14100c", overflow: "hidden" }}>
      <Img src={url} style={{ position: "absolute", inset: -100, width: "calc(100% + 200px)", height: "calc(100% + 200px)", objectFit: "cover", filter: "blur(45px) brightness(.4) sepia(.5)", transform: `scale(${1.05 + 0.08 * p})` }} />
      <div style={{ position: "absolute", left: (1080 - pw) / 2 - 16, top: 390 + (800 - ph) / 2 - 16, width: pw + 32, height: ph + 32, background: "#f4ecdc", padding: 16, boxShadow: "0 30px 60px rgba(0,0,0,.6), 0 0 0 2px rgba(0,0,0,.25)", transform: `rotate(${tilt}deg)` }}>
        <div style={{ width: pw, height: ph, overflow: "hidden", background: "#222" }}>
          <Img src={url} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `translate(${tx}%, ${ty}%) scale(${z})`, transformOrigin: `${focus[0]}% ${focus[1]}%`, filter: "sepia(.28) contrast(1.12) brightness(.97)", imageRendering: pixel ? "pixelated" : "auto" }} />
        </div>
        {label ? (
          <div style={{ position: "absolute", left: -18, top: -34, background: C.orange, color: C.paper, border: `5px solid ${C.ink}`, boxShadow: `7px 7px 0 ${C.ink}`, font: `400 ${label && label.length > 18 ? 40 : label && label.length > 13 ? 46 : 54}px/1 ${F.comic}`, letterSpacing: "0.04em", padding: "12px 20px 8px", maxWidth: 1000 - Math.max(0, (1080 - pw) / 2 - 16), transform: `rotate(${-tilt * 2 - 3}deg) scale(${lab})`, transformOrigin: "0 100%", whiteSpace: "nowrap" }}>{label}</div>
        ) : null}
      </div>
      {credit ? <div style={{ position: "absolute", left: 60, right: 60, top: 1212, font: `400 28px/1.1 ${F.vhs}`, color: C.cream, opacity: 0.65, letterSpacing: "0.05em", textAlign: "center" }}>{credit}</div> : null}
    </AbsoluteFill>
  );
};
