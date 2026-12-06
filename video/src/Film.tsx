import { AbsoluteFill, random, useCurrentFrame } from "remotion";

// Old-film feel on top of everything: moving grain, scanlines, a soft vignette, a little flicker.
export const Film = () => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 2);
  const flick = 0.03 + random(`fl${seed}`) * 0.04;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, opacity: 0.13, mixBlendMode: "overlay" }}>
        <filter id={`g${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed % 97} /></filter>
        <rect width="100%" height="100%" filter={`url(#g${seed})`} />
      </svg>
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 2px, transparent 2px 5px)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,.55) 100%)" }} />
      <AbsoluteFill style={{ background: "#fff", opacity: flick * 0.4 }} />
    </AbsoluteFill>
  );
};
