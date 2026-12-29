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
      <div className="sea-surface" aria-hidden="true">
        <SeaCanvas kind="waves" />
      </div>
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
