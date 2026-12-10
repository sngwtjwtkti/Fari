import runs from "./runs.json";
// Real Sunseeker digital-twin runs (seeds 1003–1150): desk size in metres, the sun patch, and the recorded path.
export type Run = { seed: number; w: number; h: number; sun: number[]; path: number[][] };
export const RUNS = runs as Run[];
