import { Composition, Still } from "remotion";
import { Cover, calcCover } from "./Cover";
import { Reel, calcReel } from "./Reel";

// One Instagram Reel: 1080×1920, 30 fps. Pick the story with the "story" prop (folder name in public/stories).
// "Cover" is the Reel's cover image; its layout comes from the "cover" block in script.json.
export const Root = () => (
  <>
    <Composition id="Reel" component={Reel} width={1080} height={1920} fps={30} durationInFrames={300} defaultProps={{ story: "example-ok" }} calculateMetadata={calcReel} />
    <Still id="Cover" component={Cover} width={1080} height={1920} defaultProps={{ story: "example-ok" }} calculateMetadata={calcCover} />
  </>
);
