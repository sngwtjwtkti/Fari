export type Role = "user" | "fari";
export type Message = { id: string; role: Role; kind: string; body: string; data?: Record<string, unknown>; created_at?: string };
export type Check = { name: string; plain: string; result: string; pass: boolean; detail?: string };
export type Part = { name: string; qty: number; unit: string; source?: string; url?: string };
export type Stage = "concept" | "designing" | "checking" | "ready" | "ordered";
export type ProjectView = {
  id: string; title: string; brief: string; stage: Stage;
  priceLow?: number; priceHigh?: number; price?: number; priceNote?: string;
  images: { src: string; alt: string }[]; model?: string;
  checks: Check[]; parts: Part[]; messages: Message[]; buildSheet?: string;
};
