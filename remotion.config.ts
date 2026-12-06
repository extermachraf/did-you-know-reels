import { Config } from "@remotion/cli/config";
import { existsSync } from "node:fs";

// Use the Mac's Chrome when it exists (Remotion's own headless shell crashed here).
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
if (existsSync(chrome)) Config.setBrowserExecutable(chrome);
Config.setVideoImageFormat("jpeg");
