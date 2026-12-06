export type Word = { w: string; start: number; end: number; beat?: number; key?: boolean };
export type Show =
  | { type: "host"; cta?: { step: number; send?: string; comment?: string } }
  | { type: "card"; kicker: string; big: string; sub?: string }
  | { type: "photo"; src: string; alt?: string; credit?: string; missing?: boolean; zoom?: number[]; focus?: number[]; pixel?: boolean };
export type Shot = Show & { start: number; at?: string; fx?: "punch" | "glitch" | "none"; sfx?: string; label?: string; w?: number; h?: number };
export type Beat = { start: number; end: number; shots: Shot[] };
export type Advert = { turn: string; title: string; line: string; sticker: string; call: string; start: number; voiceAt: number; end: number; words: Word[] };
export type Timeline = { title: string; year: string; hook?: string; words: Word[]; beats: Beat[]; storyEnd: number; advert: Advert | null; total: number };
export type ReelProps = { story: string; timeline?: Timeline };
