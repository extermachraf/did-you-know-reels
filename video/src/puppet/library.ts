import type { AnimSpec } from "./Puppet";

// The host's ready-made animations. A saga script names one per shot: { "type": "host", "anim": "point_up" }.
// Each one needs the pose / eyes / mouth layers it names (see .claude/skills/make-saga-reel/HOST.md).
export const LIBRARY: Record<string, AnimSpec & { note: string }> = {
  idle:        { pose: "pose_neutral", motion: "breathe", note: "standing, breathing, blinking" },
  talk:        { pose: "pose_talk", talk: true, note: "explaining, hand open, lip-sync" },
  talk_calm:   { pose: "pose_neutral", talk: true, note: "talking, arms down" },
  point_left:  { pose: "pose_point_left", talk: true, note: "points at something on the left" },
  point_right: { pose: "pose_point_right", talk: true, note: "points at something on the right" },
  point_up:    { pose: "pose_point_up", talk: true, note: "\"listen to this\"" },
  think:       { pose: "pose_think", motion: "sway", note: "hand on chin, thinking" },
  look_up:     { pose: "pose_neutral", eyes: "eyes_up", motion: "sway", note: "thinking, eyes up" },
  side_eye:    { pose: "pose_neutral", eyes: "eyes_side_right", motion: "breathe", note: "sly side glance" },
  shrug:       { pose: "pose_shrug", motion: "bounce", talk: true, note: "\"who knows?\"" },
  mind_blown:  { pose: "pose_mind_blown", motion: "shake", note: "mind exploding" },
  shocked:     { pose: "pose_neutral", eyes: "eyes_wide", mouth: "mouth_O", lockMouth: true, motion: "jump", note: "\"wait... what?\"" },
  laugh:       { pose: "pose_neutral", eyes: "eyes_happy", mouth: "mouth_A_big", lockMouth: true, motion: "bounce", note: "laughing" },
  zen:         { pose: "pose_neutral", eyes: "eyes_closed", motion: "nod", note: "calm, eyes closed" },
};
