"use client";
import { useEffect, useRef, useState } from "react";

// What happens after "Make it", told with Sunseeker's real numbers. The line fills once, when it scrolls into view.
const STAGES = [
  { name: "Concept", what: "A plan in plain words, what it assumed, and a price range", read: "12 cm pot, normal desk" },
  { name: "Mechanical", what: "Every part modelled in real CAD, sized to fit together", read: "Body, tank and bezel" },
  { name: "Circuit", what: "Real parts you can buy, wired and checked against design rules", read: "7 of 7 rules pass" },
  { name: "Firmware", what: "The code that will ship, written for this exact circuit", read: "ESP32-S3, sleeps at 136 µA" },
  { name: "Proof", what: "Strength, fit, battery and behaviour, tested in simulation", read: "8 of 8 checks pass" },
  { name: "Making", what: "Parts priced from real suppliers and a build sheet for the factory", read: "$231.84 in parts" },
];

export function Pipeline() {
  const ref = useRef<HTMLOListElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: .35 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <ol ref={ref} className={`pipe${on ? " pipe-on" : ""}`}>
      {STAGES.map((s, i) => (
        <li key={s.name} style={{ "--i": i } as React.CSSProperties}>
          <span className="pipe-dot" aria-hidden="true" />
          <span className="pipe-n num">{String(i + 1).padStart(2, "0")}</span>
          <h3>{s.name}</h3>
          <p>{s.what}</p>
          <span className="pipe-read num">{s.read}</span>
        </li>
      ))}
    </ol>
  );
}
