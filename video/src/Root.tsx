import { Composition, Still } from "remotion";
import { Cover, calcCover } from "./Cover";
import { Reel, calcReel } from "./Reel";
import { CLIP, HostPreview, calcPreview } from "./puppet/HostPreview";
import { LIBRARY } from "./puppet/library";
import { SagaCover, calcSagaCover } from "./saga/SagaCover";
import { SagaReel, calcSaga } from "./saga/SagaReel";

// One Instagram Reel: 1080×1920, 30 fps. Pick the story with the "story" prop (folder name in public/stories).
// Two themes:
//   "Reel" + "Cover"          retro "did you know?" (default)
//   "SagaReel" + "SagaCover"  ink-and-paper storytelling with a 2D puppet host (script.json has "theme": "saga")
// "HostPreview" plays every puppet animation, to check your saga host.
export const Root = () => (
  <>
    <Composition id="Reel" component={Reel} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ story: "example-ok" }} calculateMetadata={calcReel} />
    <Still id="Cover" component={Cover} width={1080} height={1920} defaultProps={{ story: "example-ok" }} calculateMetadata={calcCover} />
    <Composition id="SagaReel" component={SagaReel} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ story: "example-saga" }} calculateMetadata={calcSaga} />
    <Still id="SagaCover" component={SagaCover} width={1080} height={1920} defaultProps={{ story: "example-saga" }} calculateMetadata={calcSagaCover} />
    <Composition id="HostPreview" component={HostPreview} width={1080} height={1920} fps={30} durationInFrames={CLIP * Object.keys(LIBRARY).length} calculateMetadata={calcPreview} />
  </>
);
