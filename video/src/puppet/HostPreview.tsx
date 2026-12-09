import { AbsoluteFill, Sequence, useCurrentFrame, type CalculateMetadataFunction } from "remotion";
import { SAGA } from "../saga/config";
import { SC, loadPuppet } from "../saga/SagaReel";
import type { Word } from "../types";
import { LIBRARY } from "./library";
import { Puppet, type PuppetData } from "./Puppet";

// Every animation of the library, 3 s each, with its name: render it to check your host.
//   npx remotion render video/src/index.ts HostPreview out/host-preview.mp4
export const CLIP = 90; // frames per animation in the preview (3 s)
type PreviewProps = { puppet?: PuppetData };
export const calcPreview: CalculateMetadataFunction<PreviewProps> = async () => ({ props: { puppet: await loadPuppet() } });

// fake words so the talking animations move their mouth in the preview
const SENTENCE = "Your brain is lying to you right now and you do not even notice it";
const fakeWords = (offset: number): Word[] => {
  const ws = SENTENCE.split(" ");
  let t = offset + 0.3;
  return ws.map((w) => { const d = 0.09 + w.length * 0.045; const o = { w, start: t, end: t + d }; t += d + 0.03; return o; });
};

const Label = ({ i, name, note }: { i: number; name: string; note: string }) => (
  <div style={{ position: "absolute", top: 120, left: 0, right: 0, textAlign: "center", fontFamily: "Georgia, serif" }}>
    <div style={{ fontSize: 40, color: SC.red, letterSpacing: 6 }}>{String(i + 1).padStart(2, "0")}</div>
    <div style={{ fontSize: 86, color: SC.ink, fontWeight: 700 }}>{name}</div>
    <div style={{ fontSize: 40, color: SC.grey, marginTop: 8 }}>{note}</div>
  </div>
);

const Paper = () => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, ${SC.paper} 0%, ${SC.paper2} 100%)` }}>
    <div style={{ position: "absolute", width: 900, height: 900, left: 90, top: 640, borderRadius: "50%", border: `70px solid ${SC.red}`, opacity: 0.85, filter: "blur(1px)" }} />
  </AbsoluteFill>
);

export const HostPreview = ({ puppet }: PreviewProps) => {
  const names = Object.keys(LIBRARY);
  if (!puppet) return null;
  return (
    <AbsoluteFill>
      <Paper />
      {names.map((name, i) => {
        const from = i * CLIP;
        return (
          <Sequence key={name} from={from} durationInFrames={CLIP}>
            <Clip data={puppet} name={name} i={i} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

const Clip = ({ data, name, i }: { data: PuppetData; name: string; i: number }) => {
  useCurrentFrame();
  const spec = LIBRARY[name];
  return (
    <AbsoluteFill>
      <Puppet data={data} base={SAGA.host} spec={spec} words={spec.talk ? fakeWords(0) : []} seed={name} from={0} />
      <Label i={i} name={name} note={spec.note} />
    </AbsoluteFill>
  );
};
