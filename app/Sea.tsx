"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { seaPhotoCredits } from "./sea-credits";
import { startSea, type SeaKind } from "./sea-scene";
import { sitePublicPath } from "./site-public-path";

export function SeaCanvas({ kind }: { kind: SeaKind }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return startSea(ref.current, kind, (name) => sitePublicPath(`/media/sea/${name}.webp`));
  }, [kind]);

  return <canvas ref={ref} className="sea-canvas" data-sea={kind} aria-hidden="true" />;
}

export function SeaFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="site-footer" role="contentinfo">
      <svg className="sea-surface" aria-hidden="true" viewBox="0 0 1600 90" preserveAspectRatio="none">
        <path className="sea-wave is-back" d="M-200 0H1800V44C1650 66 1500 24 1320 40S1010 74 800 50 460 22 260 44-60 62-200 40Z" />
        <path className="sea-wave is-mid" d="M-200 0H1800V34C1620 12 1480 54 1290 36S980 8 780 30 470 60 250 34-70 20-200 36Z" />
        <path className="sea-wave is-front" d="M-200 0H1800V20C1640 38 1490 8 1310 20S1000 40 790 22 450 6 240 22-80 34-200 18Z" />
      </svg>
      {children}
      <div className="sea-scene" aria-hidden="true">
        <SeaCanvas kind="footer" />
        <div className="sea-floor" />
      </div>
      <div className="sea-credit">
        <p>© Copyright 2026 Dr. Mritunjay Shall Peelam. Last updated: December 29, 2026.</p>
        <details>
          <summary>Sea photo credits</summary>
          <p>
            Real photographs, cut out and relit for this scene, used under{" "}
            <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>.
          </p>
          <ul>
            {seaPhotoCredits.map((photo) => (
              <li key={photo.href}>
                {photo.subject}: <a href={photo.href}>{photo.title}</a> by {photo.author}
              </li>
            ))}
          </ul>
        </details>
      </div>
    </footer>
  );
}
