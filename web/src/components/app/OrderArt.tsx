"use client";
import { ProductThumb } from "@/components/three/ProductStage";
import { sweepFor } from "@/components/three/product";
import { Drawing } from "@/components/site/Drawing";

export function OrderArt({ id, model, cacheKey }: { id: string; model?: string; cacheKey?: string }) {
  const s = sweepFor(id);
  return (
    <span className="orow-art sweep" style={{ ["--wall" as string]: s.wall, ["--floor" as string]: s.floor }}>
      {model && cacheKey ? <ProductThumb src={model} sweep={s} cacheKey={cacheKey} /> : <Drawing kind="desk" className="tile-obj" />}
    </span>
  );
}
