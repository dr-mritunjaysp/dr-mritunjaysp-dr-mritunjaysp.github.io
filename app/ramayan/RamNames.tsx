"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { beat, drawName, type SmokeKind } from "./smoke";

type Name = { x: number; y: number; wide: number; phase: number; age: number };

const never = () => () => undefined;

/** राम over the whole Ramayan page: the names leave the footer end of the screen and rise to the header, dissolving on the way. */
export function RamNames() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ready = useSyncExternalStore(never, () => true, () => false);

  useEffect(() => {
    const sheet = canvas.current;
    const context = sheet?.getContext("2d");
    if (!ready || !sheet || !context) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let names: Name[] = [];
    let frame = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    let scroll = window.scrollY;
    let lane = Math.random();
    let looked = 0;
    let player: DOMRect | undefined;
    let heading: DOMRect | undefined;
    let water: DOMRect | undefined;

    const fit = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      width = document.documentElement.clientWidth;
      height = window.innerHeight;
      sheet.style.width = `${width}px`;
      sheet.style.height = `${height}px`;
      sheet.width = Math.round(width * scale);
      sheet.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    };
    const add = (y: number, power: number) => {
      // Steps of the golden ratio spread the names evenly over the width
      lane = (lane + 0.618 + Math.random() * 0.06) % 1;
      const wide = Math.max(84, Math.min(158, width * 0.125)) * (0.75 + Math.random() * 0.45 + power * 0.15);
      names.push({ x: width * (0.06 + lane * 0.88), y, wide, phase: Math.random() * Math.PI * 2, age: 0 });
    };
    const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();

    const draw = (stamp: number) => {
      frame = requestAnimationFrame(draw);
      const now = stamp / 1000;
      // Thirty pictures a second are enough for smoke and spare the battery
      if (now - last < 0.03) return;
      const dt = Math.min(0.1, now - last);
      last = now;
      const moved = window.scrollY - scroll;
      scroll = window.scrollY;
      const playing = now - beat.at < 1.2;
      // Far enough apart that two never read as one line
      const gap = height * 0.17;
      // On a beat while the music plays, otherwise slowly by itself
      if (names.length < 8 && names.every((name) => name.y < height + 26 - gap) && (!playing || now - beat.at < 0.12)) {
        add(height + 26, playing ? beat.power : 0);
      }
      context.clearRect(0, 0, width, height);
      const speed = height / 10;
      const pulse = playing ? beat.power * Math.exp(-(now - beat.at) * 3) : 0;
      names = names.filter((name) => {
        name.age += dt;
        // The page takes them along a little when it is scrolled; those carried off one end come back at the other
        if (moved) {
          const span = height - 4;
          const to = name.y - moved * 0.4;
          name.y = 30 + ((((to - 30) % span) + span) % span);
          // One that would come back beside another stays away
          if (Math.abs(name.y - to) > 1 && names.some((other) => other !== name && Math.abs(other.y - name.y) < gap)) return false;
        }
        name.y -= speed * dt;
        return name.y > 30;
      });

      // Asking where things are makes the browser lay out the page: only after a scroll, and now and then
      if (moved || now - looked > 0.6) {
        looked = now;
        player = box(".rm-player");
        heading = box(".sea-banner");
        water = box(".site-footer .sea-surface");
      }
      const dark = document.documentElement.dataset.theme === "dark";
      const paint = (kind: SmokeKind, top: number, bottom: number, strength: number) => {
        if (bottom <= 0 || top >= height || bottom <= top) return;
        context.save();
        context.beginPath();
        context.rect(0, top, width, bottom - top);
        context.clip();
        // The player has its own names, so these pass behind it
        if (player && player.bottom > 0 && player.top < height) {
          context.beginPath();
          context.rect(0, 0, width, height);
          context.roundRect?.(player.left, player.top, player.width, player.height, 18);
          context.clip("evenodd");
        }
        names.forEach((name) => {
          if (name.y < top - 160 || name.y > bottom + 160) return;
          const u = Math.max(0, Math.min(1, 1 - (name.y - 30) / (height - 30)));
          const melt = Math.max(0, (u - 0.25) / 0.75);
          const shown = Math.min(1, u * 9) * (1 - melt) ** 0.8;
          const x = name.x + Math.sin(name.age * 0.55 + name.phase) * 16 * (0.3 + u);
          drawName(context, kind, x, name.y, name.wide * (1 + u * 0.55), melt, strength * shown * (1 + pulse * 0.5));
        });
        context.restore();
      };
      const sky = heading ? heading.bottom : 0;
      const sea = water ? water.top + water.height * 0.5 : height;
      if (dark) paint("pale", 0, height, 0.3);
      else {
        paint("pale", 0, Math.min(sky, height), 0.42);
        paint("deep", Math.max(0, sky), Math.min(sea, height), 0.3);
        paint("pale", Math.max(0, sea), height, 0.42);
      }
    };

    const start = () => {
      cancelAnimationFrame(frame);
      fit();
      if (calm.matches) return;
      if (!names.length) for (let i = 0; i < 4; i += 1) add(height * (0.35 + i * 0.2), 0);
      frame = requestAnimationFrame(draw);
    };
    start();
    window.addEventListener("resize", fit);
    calm.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
      calm.removeEventListener("change", start);
    };
  }, [ready]);

  return ready ? createPortal(<canvas ref={canvas} className="ram-names" aria-hidden="true" />, document.body) : null;
}
