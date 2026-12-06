import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BRAND } from "./brand";
import { C, F, FPS } from "./theme";

// A text card: VHS kicker typed out letter by letter, one huge word that slams in, a small line. Slow push-in.
export const Card = ({ kicker, big, sub, dur }: { kicker: string; big: string; sub?: string; dur: number }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, dur * FPS], [1, 1.07]);
  const pop = interpolate(f, [4, 10], [2.2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(900px 900px at 80% 15%, rgba(122,92,200,.45), transparent 60%), radial-gradient(800px 800px at 0% 100%, rgba(232,131,58,.22), transparent 60%), ${C.night}`, justifyContent: "center", alignItems: "center" }}>
      <div style={{ transform: `scale(${z})`, textAlign: "center", padding: "0 70px", marginTop: -220 }}>
        <div style={{ font: `400 64px/1 ${F.vhs}`, letterSpacing: "0.14em", color: C.green, textShadow: "0 0 18px rgba(125,255,176,.5)" }}>{kicker.slice(0, Math.ceil((f * kicker.length) / 18))}<span style={{ opacity: Math.floor(f / 8) % 2 ? 0 : 1 }}>▌</span></div>
        <div style={{ font: `400 ${Math.min(200, Math.floor(1000 / Math.max(...big.split(" ").map((x) => x.length)) / 0.95))}px/0.95 ${F.title}`, color: C.orange, margin: "30px 0 26px", WebkitTextStroke: `10px ${C.ink}`, paintOrder: "stroke fill", textShadow: `10px 12px 0 ${C.cream}`, transform: `scale(${pop}) rotate(-3deg)` }}>{big}</div>
        {sub ? <div style={{ font: `500 46px/1.3 ${F.ui}`, color: C.dim }}>{sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};


// End call to action, drawn over the full-screen host, in 3 steps (one shot per step, no transition):
// step 1 "SEND THIS TO <send>" (sends bring new viewers), step 2 a COMMENT bubble, step 3 "+ FOLLOW".
// The newest sticker pops in; the earlier ones stay. Placed on the host's sweater, captions are hidden meanwhile.
const pop = (f: number, on: boolean) => (on ? interpolate(f, [0, 6, 10, 14], [0, 1.18, 0.95, 1], { extrapolateRight: "clamp" }) : 1);
export const Cta = ({ step, send, comment }: { step: number; send?: string; comment?: string }) => {
  const f = useCurrentFrame();
  const beat = 1 + 0.035 * Math.sin((f / FPS) * Math.PI * 2 * 1.2);      // gentle pulse on the newest sticker
  const pulse = (n: number) => (step === n ? beat : 1);
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      {step >= 1 && send ? (
        <div style={{ position: "absolute", top: 790, transform: `scale(${pop(f, step === 1) * pulse(1)}) rotate(-3deg)`, textAlign: "center", background: C.orange, border: `10px solid ${C.ink}`, borderRadius: 40, boxShadow: `14px 16px 0 ${C.ink}`, padding: "16px 50px 10px" }}>
          <div style={{ font: `400 52px/1 ${F.vhs}`, color: C.ink, letterSpacing: "0.12em" }}>SEND THIS TO</div>
          <div style={{ font: `400 104px/1 ${F.comic}`, color: C.cream, WebkitTextStroke: `6px ${C.ink}`, paintOrder: "stroke fill", letterSpacing: "0.03em" }}>{send}</div>
        </div>
      ) : null}
      {step >= 2 && comment ? (
        <div style={{ position: "absolute", top: 1040, width: 860, transform: `scale(${pop(f, step === 2) * pulse(2)}) rotate(2deg)` }}>
          <div style={{ position: "relative", background: C.cream, border: `8px solid ${C.ink}`, borderRadius: 46, boxShadow: `12px 14px 0 ${C.ink}`, padding: "22px 40px 26px", textAlign: "center" }}>
            <div style={{ font: `400 50px/1 ${F.vhs}`, color: C.orange, letterSpacing: "0.14em" }}>COMMENT</div>
            <div style={{ font: `400 76px/1.05 ${F.comic}`, color: C.ink, marginTop: 8 }}>{comment}</div>
            <div style={{ position: "absolute", left: 120, top: -44, width: 0, height: 0, borderLeft: "24px solid transparent", borderRight: "24px solid transparent", borderBottom: `44px solid ${C.ink}` }} />
          </div>
        </div>
      ) : null}
      {step >= 3 ? (
        <div style={{ position: "absolute", top: 1290, transform: `scale(${pop(f, step === 3) * pulse(3)}) rotate(-2deg)`, display: "flex", alignItems: "center", gap: 18, background: C.ink, borderRadius: 30, padding: "14px 34px", boxShadow: `10px 12px 0 rgba(0,0,0,.35)` }}>
          <div style={{ font: `400 84px/1 ${F.comic}`, color: C.orange, letterSpacing: "0.04em" }}>+ FOLLOW</div>
          <div style={{ font: `400 46px/1 ${F.vhs}`, color: C.green, letterSpacing: "0.05em" }}>{BRAND.handle}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// Big hook headline over the first shot (first ~3 s), for people who scroll with the sound off.
export const HookTitle = ({ text, dur = 3.2 }: { text: string; dur?: number }) => {
  const f = useCurrentFrame();
  const inS = interpolate(f, [0, 5, 9], [2.4, 0.92, 1], { extrapolateRight: "clamp" });
  const out = interpolate(f, [dur * FPS - 6, dur * FPS], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 330, width: 980, textAlign: "center", opacity: out, transform: `scale(${inS}) rotate(-3deg)` }}>
        <div style={{ font: `400 ${Math.min(140, Math.floor(930 / (Math.max(...text.split(" ").map((x) => x.length)) * 0.8)))}px/0.95 ${F.title}`, color: C.orange, WebkitTextStroke: `12px ${C.ink}`, paintOrder: "stroke fill", textShadow: `10px 12px 0 ${C.cream}` }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};
