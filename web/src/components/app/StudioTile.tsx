"use client";
import Link from "next/link";
import { ProductThumb } from "@/components/three/ProductStage";
import { sweepFor } from "@/components/three/product";
import { Drawing } from "@/components/site/Drawing";

const KIND: [RegExp, string][] = [[/cat|dog|pet|feeder|bird/i, "pets"], [/plant|garden|pot|soil|water/i, "garden"], [/coffee|kitchen|cook|scale|mug/i, "kitchen"], [/bike|outdoor|walk|run|hike/i, "outdoors"], [/ring|wear|watch|band/i, "wearables"], [/kid|child|baby|night|sleep|wake/i, "kids"], [/weather|home|door|key/i, "home"]];
const kindFor = (t: string) => KIND.find(([r]) => r.test(t))?.[1] ?? "desk";

export type TileProps = { id: string; href: string; title: string; status: string; tone: string; meta: string; model?: string; cacheKey?: string; image?: string; sweepId?: string };

// A project on its own studio sweep: the real model once it exists, a faded sketch before that.
export function StudioTile(t: TileProps) {
  const s = sweepFor(t.sweepId ?? t.id);
  return (
    <Link href={t.href} className="tile">
      <span className="tile-sweep sweep" style={{ ["--wall" as string]: s.wall, ["--floor" as string]: s.floor }}>
        {t.model && t.cacheKey ? <ProductThumb src={t.model} sweep={s} cacheKey={t.cacheKey} />
          : t.image ? <Drawing kind={t.image} className="tile-obj" />
          : <Drawing kind={kindFor(t.title)} className="tile-obj tile-sketch" />}
        <span className={`tile-status tone-${t.tone}`}><i />{t.status}</span>
      </span>
      <span className="tile-text"><strong>{t.title}</strong><small>{t.meta}</small></span>
    </Link>
  );
}
