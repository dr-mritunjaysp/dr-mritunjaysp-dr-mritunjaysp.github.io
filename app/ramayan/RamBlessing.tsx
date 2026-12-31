"use client";

import { useEffect, useRef } from "react";
import { drawName } from "./smoke";

const between = (from: number, to: number, at: number) => Math.max(0, Math.min(1, (at - from) / (to - from)));
const smooth = (u: number) => u * u * (3 - 2 * u);

/** One round in seconds: Hanuman Ji says राम, the word reaches Lord Ram and turns into smoke, and a round white light from his palm goes into Hanuman Ji's chest. */
const round = 10;

/** The white राम from Hanuman Ji's mouth and the light from Lord Ram's blessing hand, drawn over the whole scene. */
export function RamBlessing() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const sheet = canvas.current;
    const scene = sheet?.parentElement;
    const context = sheet?.getContext("2d");
    if (!sheet || !scene || !context) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const spot = (name: string) => scene.querySelector<HTMLElement>(`.ram-spot.is-${name}`);
    const [hand, heart, mouth, chest] = ["hand", "heart", "mouth", "chest"].map(spot);
    const [half, open] = scene.querySelectorAll<HTMLElement>(".ram-mouth");
    if (!hand || !heart || !mouth || !chest || !half || !open) return;
    const family = getComputedStyle(mouth).fontFamily;
    let frame = 0;
    let last = 0;
    let clock = 0;
    let seen = false;

    const paint = (now: number) => {
      const area = sheet.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const wide = Math.round(area.width * scale);
      const tall = Math.round(area.height * scale);
      if (sheet.width !== wide || sheet.height !== tall) Object.assign(sheet, { width: wide, height: tall });
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, area.width, area.height);
      const place = (element: HTMLElement) => {
        const box = element.getBoundingClientRect();
        return { x: box.left - area.left, y: box.top - area.top };
      };
      const from = place(hand);
      const to = place(chest);
      const lips = place(mouth);
      const goal = place(heart);
      const unit = hand.parentElement?.offsetHeight ?? 300;
      const dark = document.documentElement.dataset.theme === "dark";
      const t = now % round;

      // रा opens the mouth, म closes it
      half.style.opacity = t > 0.15 && t < 1.25 ? "1" : "0";
      open.style.opacity = t > 0.3 && t < 0.95 ? "1" : "0";

      // The blessing: a round white light grows in the palm, goes to the chest and is taken in there
      const size = Math.max(unit * 0.046, 9);
      const grown = smooth(between(4.9, 5.8, t));
      const taken = between(8, 9.6, t);
      const route = (at: number) => {
        const u = smooth(between(5.7, 8.1, at));
        return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u - Math.sin(Math.PI * u) * unit * 0.06 };
      };
      const light = (x: number, y: number, radius: number, colour: string, stops: [number, number][]) => {
        const fill = context.createRadialGradient(x, y, 0, x, y, radius);
        stops.forEach(([at, strength]) => fill.addColorStop(at, `rgba(${colour}, ${strength})`));
        context.fillStyle = fill;
        context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      };
      if (grown > 0 && taken < 1) {
        const ball = route(t);
        const left = 1 - smooth(between(0, 0.45, taken));
        const r = size * grown * (0.35 + 0.65 * left) * (1 + 0.05 * Math.sin(now * 9));
        context.save();
        // On a light sky white needs a darker edge around it
        if (!dark) light(ball.x, ball.y, r * 3.1, "72, 92, 190", [[0, 0.5 * left], [0.34, 0.46 * left], [0.6, 0.12 * left], [1, 0]]);
        // The light it leaves behind on its way
        for (let i = 14; i > 0; i -= 1) {
          const past = route(t - i * 0.045);
          light(past.x, past.y, r * (1.7 - i * 0.07), "255, 255, 255", [[0, 0.3 * (1 - i / 15) * left], [1, 0]]);
        }
        light(ball.x, ball.y, r * 4.4, "255, 255, 255", [[0, 0.85 * left], [0.24, 0.5 * left], [0.55, 0.14 * left], [1, 0]]);
        // Fine rays that turn slowly
        context.translate(ball.x, ball.y);
        context.rotate(now * 0.5);
        for (let i = 0; i < 12; i += 1) {
          const far = r * (i % 2 ? 1.7 : 2.3) * (1 + 0.12 * Math.sin(now * 5 + i * 2));
          const ray = context.createLinearGradient(0, 0, far, 0);
          ray.addColorStop(0.2, `rgba(255, 255, 255, ${0.85 * left})`);
          ray.addColorStop(1, "rgba(255, 255, 255, 0)");
          context.fillStyle = ray;
          context.beginPath();
          context.moveTo(0, -r * 0.13);
          context.lineTo(far, 0);
          context.lineTo(0, r * 0.13);
          context.fill();
          context.rotate(Math.PI / 6);
        }
        context.setTransform(scale, 0, 0, scale, 0, 0);
        light(ball.x, ball.y, r, "255, 255, 255", [[0, left], [0.82, left], [1, 0]]);
        // Taken in: the chest shines from within and grows calm again
        if (taken > 0) {
          const shine = smooth(between(0, 0.35, taken)) * (1 - smooth(between(0.35, 1, taken)));
          light(to.x, to.y, unit * (0.09 + 0.13 * smooth(taken)), "255, 255, 255", [[0, 0.9 * shine], [0.35, 0.5 * shine], [1, 0]]);
        }
        context.restore();
      }

      // The word
      const gone = between(4.3, 6.9, t);
      if (t > 0.3 && gone < 1) {
        const grow = smooth(between(0.3, 1.5, t));
        const way = smooth(between(0.75, 4.5, t));
        const letter = Math.max(unit * 0.115, 22) * (0.25 + 0.75 * grow);
        const start = lips.x - letter * 0.95 * grow;
        const x = start + (goal.x - start) * way;
        const y = lips.y + (goal.y - lips.y) * way - Math.sin(Math.PI * way) * unit * 0.05 - gone * unit * 0.07;
        context.save();
        context.shadowColor = dark ? "rgba(255, 196, 92, 0.9)" : "rgba(58, 30, 96, 0.85)";
        context.shadowBlur = letter * (dark ? 0.35 : 0.22) * scale;
        const solid = Math.min(1, (t - 0.3) * 4) * (1 - between(0, 0.1, gone));
        if (solid > 0) {
          context.globalAlpha = solid;
          context.font = `${letter}px ${family}`;
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillStyle = "#fff";
          context.fillText("राम", x, y);
          // Once more, for a firm edge on a light sky
          context.fillText("राम", x, y);
        }
        if (gone > 0) drawName(context, "white", x, y, (letter * 260) / 78 * (1 + gone * 0.4), gone, Math.min(1, gone * 10) * (1 - gone) ** 0.75);
        context.restore();
      }
    };

    const draw = (stamp: number) => {
      frame = requestAnimationFrame(draw);
      if (stamp - last < 24) return;
      clock += Math.min(0.5, (stamp - last) / 1000);
      last = stamp;
      paint(clock);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (!seen) return;
      // Without movement: the word stands before the mouth
      if (calm.matches) paint(round + 1.6);
      else frame = requestAnimationFrame(draw);
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      start();
    });
    watch.observe(scene);
    window.addEventListener("resize", start);
    calm.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("resize", start);
      calm.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={canvas} className="ram-blessing-light" aria-hidden="true" />;
}
