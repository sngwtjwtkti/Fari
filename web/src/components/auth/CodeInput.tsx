"use client";
import { useEffect, useRef } from "react";

// Six boxes for a six-digit code: type, paste or let the phone fill it in. Calls onDone when all six are in.
export function CodeInput({ value, onChange, onDone, disabled, error }: { value: string; onChange: (v: string) => void; onDone: (v: string) => void; disabled?: boolean; error?: boolean }) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { boxes.current[Math.min(value.length, 5)]?.focus(); }, [value.length]);
  const set = (v: string) => { const clean = v.replace(/\D/g, "").slice(0, 6); onChange(clean); if (clean.length === 6) onDone(clean); };
  return (
    <div className={`code${error ? " code-err" : ""}`} role="group" aria-label="6-digit code">
      {Array.from({ length: 6 }, (_, i) => (
        <input
          key={i}
          ref={(el) => { boxes.current[i] = el; }}
          inputMode="numeric" pattern="[0-9]*" maxLength={6} disabled={disabled}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${i + 1}`}
          className={value[i] ? "filled" : ""}
          value={value[i] ?? ""}
          onFocus={(e) => { if (i > value.length) boxes.current[value.length]?.focus(); else e.target.select(); }}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "");
            if (!d) return;
            if (d.length > 1) { set(value.slice(0, i) + d); return; }
            set((value.slice(0, i) + d + value.slice(i + 1)).slice(0, 6));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") { e.preventDefault(); const at = value[i] ? i : i - 1; if (at >= 0) onChange(value.slice(0, at)); boxes.current[Math.max(0, at)]?.focus(); }
            if (e.key === "ArrowLeft") boxes.current[Math.max(0, i - 1)]?.focus();
            if (e.key === "ArrowRight") boxes.current[Math.min(5, i + 1)]?.focus();
          }}
          onPaste={(e) => { e.preventDefault(); set(e.clipboardData.getData("text")); }}
        />
      ))}
    </div>
  );
}
