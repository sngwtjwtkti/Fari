"use client";
import { useState } from "react";
import { CATEGORIES } from "@/lib/content/ideas";
import { Drawing } from "@/components/site/Drawing";
import { IdeaButton } from "./PromptBox";

// Category explorer: pick where the thing lives, see what Fari handles for it and ideas to start from.
export function Explorer() {
  const [at, setAt] = useState(0);
  const c = CATEGORIES[at];
  return (
    <div className="xp">
      <div className="xp-tabs" role="tablist" aria-label="Kinds of things">
        {CATEGORIES.map((k, i) => (
          <button key={k.slug} role="tab" id={`xp-${k.slug}`} aria-selected={i === at} aria-controls="xp-panel" onClick={() => setAt(i)}>
            {k.name}<span className="num">{k.ideas.length}</span>
          </button>
        ))}
      </div>
      <div className="xp-panel" id="xp-panel" role="tabpanel" aria-labelledby={`xp-${c.slug}`} key={c.slug}>
        <div className="xp-sheet">
          <Drawing kind={c.slug} className="xp-drw" />
          <div className="xp-handles">
            <p>What Fari handles for {c.name.toLowerCase()}</p>
            <ul>{c.handles.map((h) => <li key={h}>{h}</li>)}</ul>
          </div>
        </div>
        <div className="xp-ideas">
          <h3 className="display-n">{c.name}</h3>
          <p className="xp-blurb">{c.blurb}</p>
          <ul>
            {c.ideas.map((t) => (
              <li key={t}><IdeaButton text={t} className="xp-idea"><span>{t}</span><span className="xp-use">Use this</span></IdeaButton></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
