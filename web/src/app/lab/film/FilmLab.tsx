"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Film, type FilmApi } from "@/components/three/Film";
import "@/components/clips/clips.css";

// Internal: renders one scene at fixed times so frames can be checked. ?id=lamp&t=1,3,5
export function FilmLab() {
  const q = useSearchParams();
  const id = q.get("id") || "lamp";
  const times = (q.get("t") || "1,3,5").split(",").map(Number);
  const film = useRef<FilmApi>(null);
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    const i = setInterval(() => { film.current?.draw(id, times[k] ?? 0); }, 300);
    return () => clearInterval(i);
  }, [id, k, times]);
  return (
    <main style={{ padding: 20 }}>
      <div ref={box} id="shot" style={{ position: "relative", width: 640, height: 640, borderRadius: 40, overflow: "hidden" }}>
        <Film ref={film} ids={[id]} onBg={(bg) => { if (box.current) box.current.style.background = bg; }} />
      </div>
      <button id="next" onClick={() => setK((x) => x + 1)}>next</button>
    </main>
  );
}
