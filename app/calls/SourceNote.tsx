"use client";

import { useEffect, useState } from "react";
import type { Source } from "./model";

const STAY = 12_000;

/** The * after the tagline. A click shows where the information comes from; the note leaves by itself. */
export function SourceNote({ sources }: { sources: Source[] }) {
  const [open, setOpen] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!open || held) return;
    const leave = window.setTimeout(() => setOpen(false), STAY);
    return () => window.clearTimeout(leave);
  }, [open, held]);

  if (!sources.length) return null;
  return (
    <span
      className={held ? "rc-source is-held" : "rc-source"}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(event) => event.target instanceof HTMLAnchorElement && setHeld(true)}
      onBlur={() => setHeld(false)}
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
    >
      <button type="button" aria-expanded={open} aria-label="Where the information comes from" onClick={() => setOpen(!open)}>*</button>
      <span className="rc-note" role="status">
        {open && (
          <span>
            Collected from{" "}
            {sources.map((source, number) => (
              <span key={source.id}>
                {number > 0 && (number === sources.length - 1 ? " and " : ", ")}
                {source.id === "hand" ? `the ${source.name}` : <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>}
              </span>
            ))}
            . Dates can change, so check the official page before you submit or apply.
          </span>
        )}
      </span>
    </span>
  );
}
