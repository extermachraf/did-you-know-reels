import { loadFont as dela } from "@remotion/google-fonts/DelaGothicOne";
import { loadFont as bangers } from "@remotion/google-fonts/Bangers";
import { loadFont as vt } from "@remotion/google-fonts/VT323";
import { loadFont as grotesk } from "@remotion/google-fonts/SpaceGrotesk";

// Palette and fonts (retro night + orange). Change them here to restyle every Reel.
export const C = { night: "#120d24", ink: "#1d1633", cream: "#fdf4ec", paper: "#fffaf2", orange: "#e8833a", lamp: "#ffd08f", dim: "#c9bce6", green: "#7dffb0", red: "#ff4a36", blue: "#17245c" };
export const F = {
  title: dela().fontFamily,
  comic: bangers().fontFamily,
  vhs: vt().fontFamily,
  ui: grotesk("normal", { weights: ["500", "700"], subsets: ["latin"] }).fontFamily,
};
export const FPS = 30;
