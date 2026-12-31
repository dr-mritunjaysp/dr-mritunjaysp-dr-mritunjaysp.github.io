"use client";

import { useEffect, useState } from "react";
import type { Source } from "./model";

const STAY = 25_000;
const ways = [0, 45, 90, 135, 180, 225, 270, 315];
/** The rays take the colours of the gradient, all the way round. */
const inks = ["#ff9f6b", "#c878e8", "#a06bff", "#6f9dff", "#3fd8ff", "#8fb4ff", "#ff7ab8", "#ffd84d"];

/** The small star after the name. A click shows the copyright and the sources; the note leaves by itself. */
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
      <button type="button" aria-expanded={open} aria-label="Copyright and sources" title="Copyright and sources" onClick={() => setOpen(!open)}>
        <svg viewBox="-20 -20 40 40" aria-hidden="true">
          <linearGradient id="rc-star" gradientUnits="userSpaceOnUse" x1="-7" y1="-8" x2="7" y2="8">
            <stop stopColor="#ffd84d" /><stop offset=".35" stopColor="#ff7ab8" /><stop offset=".68" stopColor="#a06bff" /><stop offset="1" stopColor="#3fd8ff" />
          </linearGradient>
          {ways.map((way, place) => (
            <g key={way} transform={`rotate(${way})`}><path className={place % 2 ? "is-short" : undefined} stroke={inks[place]} d="M0 -9V-19" pathLength={10} /></g>
          ))}
          <path className="rc-core" d="M0 -9L2.5 -3.2L8.6 -2.8L3.9 1.2L5.3 7.3L0 4L-5.3 7.3L-3.9 1.2L-8.6 -2.8L-2.5 -3.2Z" />
        </svg>
      </button>
      <span className="rc-note" role="status">
        {open && (
          <span>
            <b>Copyright</b>
            <span>© 2027 Dr. Mritunjay Shall Peelam: the design, text and graphs of this page. Titles, descriptions, names and trademarks belong to their publishers and organisers. ScholarNova is not run by any of them.</span>
            <b>Sources</b>
            <span>
              {sources.map((source, number) => (
                <span key={source.id}>
                  {number > 0 && (number === sources.length - 1 ? " and " : ", ")}
                  {source.id === "hand" ? `the ${source.name}` : <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>}
                </span>
              ))}
              . The pictures of the Earth come from <a href="https://visibleearth.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA</a> and the borders of the land from <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>.
            </span>
            <b>Before you apply</b>
            <span>Dates can change, so check the official page.</span>
          </span>
        )}
      </span>
    </span>
  );
}
