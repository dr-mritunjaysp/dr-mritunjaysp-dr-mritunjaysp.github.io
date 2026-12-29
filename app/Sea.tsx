"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { seaPhotoCredits } from "./sea-credits";
import { startSea, type SeaKind } from "./sea-scene";
import { sitePublicPath } from "./site-public-path";
import { RamScene } from "./ramayan/RamScene";

export function SeaCanvas({ kind, graph, label }: { kind: SeaKind; graph?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return startSea(ref.current, kind, (name) => sitePublicPath(`/media/sea/${name}.webp`));
  }, [kind]);

  return <canvas ref={ref} className="sea-canvas" data-sea={kind} data-graph={graph} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} />;
}

/** The moving sea behind a page heading. It goes first inside the heading. */
export function SeaBanner() {
  return (
    <span className="sea-banner" aria-hidden="true">
      <SeaCanvas kind="banner" />
    </span>
  );
}

/** The heading of a tool page. */
export function SeaHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="page-intro tool-heading">
      <SeaBanner />
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-intro-title">{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}

/** Sunrise over the open sea, with Krishna playing the flute on a lotus. */
function KrishnaScene() {
  return (
    <div className="krishna-scene">
      <div className="krishna-rays" aria-hidden="true" />
      <img
        className="lotus-leaves"
        src={sitePublicPath("/media/lotus-leaves.webp")}
        alt=""
        width={1000}
        height={160}
      />
      <div className="krishna-float">
        <svg className="lotus-stem" viewBox="0 0 40 200" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="stem-green">
              <stop offset="0" stopColor="#3f7f2c" />
              <stop offset=".35" stopColor="#c4e88a" />
              <stop offset=".6" stopColor="#7fbb4c" />
              <stop offset="1" stopColor="#2c6424" />
            </linearGradient>
          </defs>
          <path d="M8 0C10 60 15 90 12 200H29C31 100 29 60 33 0Z" fill="url(#stem-green)" />
          <path d="m11 62-6-4 7 10ZM30 44l6-5-6 11ZM13 104l-7-4 7 10ZM30 88l6-5-6 11Z" fill="#3c7a2b" />
        </svg>
        <span className="krishna-halo" aria-hidden="true" />
        <img
          src={sitePublicPath("/media/krishna-flute.webp")}
          alt="Lord Krishna playing the flute, seated on a lotus in the middle of the ocean"
          width={640}
          height={863}
        />
      </div>
      <div className="krishna-notes" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <i key={index} />
        ))}
      </div>
    </div>
  );
}

export function SeaFooter({ children, krishna = false, ramayan = false }: { children: ReactNode; krishna?: boolean; ramayan?: boolean }) {
  return (
    <footer className={`site-footer${krishna ? " has-krishna" : ""}${ramayan ? " has-ram" : ""}`} role="contentinfo">
      {krishna && <KrishnaScene />}
      {ramayan && <RamScene />}
      <div className="sea-surface" aria-hidden="true">
        <SeaCanvas kind="waves" />
      </div>
      {children}
      <div className="sea-scene" aria-hidden="true">
        <SeaCanvas kind="footer" />
        <div className="sea-floor" />
      </div>
      <div className="sea-credit">
        <p>
          © Copyright 2026 <strong>Dr. Mritunjay Shall Peelam</strong>
          <span>Last updated: December 29, 2026</span>
        </p>
        <a className="back-to-top" href="#top" aria-label="Back to top" title="Back to top">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
          </svg>
        </a>
      </div>
    </footer>
  );
}

/** The photographers' licence asks for this list, so it must stay on a page that visitors can reach. */
export function SeaPhotoCredits() {
  return (
    <details className="photo-credits">
      <summary>Photographs in the sea animation</summary>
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
  );
}
