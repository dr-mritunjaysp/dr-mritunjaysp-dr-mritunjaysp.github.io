"use client";

import { useEffect, useRef } from "react";
import { drawName } from "./smoke";

const between = (from: number, to: number, at: number) => Math.max(0, Math.min(1, (at - from) / (to - from)));
const smooth = (u: number) => u * u * (3 - 2 * u);

/** One round in seconds: Hanuman Ji says राम, the word reaches Lord Ram and turns into smoke, and the blessing light answers it. */
const round = 9;
const motes = Array.from({ length: 18 }, (_, i) => ({ at: (i * 0.618) % 1, side: ((i * 0.37) % 1) * 2 - 1, size: 0.6 + ((i * 7) % 5) * 0.2 }));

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
    const [hand, heart, mouth, head] = ["hand", "heart", "mouth", "head"].map(spot);
    const [half, open] = scene.querySelectorAll<HTMLElement>(".ram-mouth");
    if (!hand || !heart || !mouth || !head || !half || !open) return;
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
      const to = place(head);
      const lips = place(mouth);
      const goal = place(heart);
      const unit = hand.parentElement?.offsetHeight ?? 300;
      const dark = document.documentElement.dataset.theme === "dark";
      const t = now % round;

      // रा opens the mouth, म closes it
      half.style.opacity = t > 0.15 && t < 1.25 ? "1" : "0";
      open.style.opacity = t > 0.3 && t < 0.95 ? "1" : "0";

      // The blessing: always a soft light, and full strength as the answer to the word
      const reach = now < round ? smooth(between(4.6, 5.8, t)) : 1;
      const answer = smooth(between(4.6, 5.8, t)) * (1 - smooth(between(7.6, 9, t)));
      // Across the song list it nearly rests between two answers
      const rest = Math.hypot(to.x - from.x, to.y - from.y) > unit * 1.6 ? 0.12 : 0.42;
      const power = (rest + (1 - rest) * answer) * between(0, 0.05, reach);
      if (power > 0) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const length = Math.hypot(dx, dy);
        context.save();
        context.translate(from.x, from.y);
        context.rotate(Math.atan2(dy, dx));
        context.globalCompositeOperation = dark ? "lighter" : "source-over";
        const end = length * reach;
        const tone = dark ? "255, 206, 110" : "255, 196, 64";
        const core = dark ? "255, 244, 214" : "255, 250, 226";
        // Long beams over the song list stay lighter, so that the list can be read
        const calmDown = Math.max(0.55, Math.min(1, (unit * 1.5) / length));
        const cone = (near: number, far: number, colour: string, strength: number) => {
          const fill = context.createLinearGradient(0, 0, end, 0);
          fill.addColorStop(0, `rgba(${colour}, 0)`);
          fill.addColorStop(Math.min(0.2, (unit * 0.07) / Math.max(end, 1)), `rgba(${colour}, ${strength})`);
          fill.addColorStop(0.5, `rgba(${colour}, ${strength * 0.72 * calmDown})`);
          fill.addColorStop(1, `rgba(${colour}, ${reach < 1 ? 0 : strength * 0.8})`);
          context.fillStyle = fill;
          context.beginPath();
          context.moveTo(0, -near);
          context.quadraticCurveTo(end * 0.5, -near - (far - near) * 0.35, end, -far);
          context.quadraticCurveTo(end + far * 0.7, 0, end, far);
          context.quadraticCurveTo(end * 0.5, near + (far - near) * 0.35, 0, near);
          context.fill();
        };
        for (let i = 10; i > 0; i -= 1) cone(unit * 0.0045 * i, unit * 0.0115 * i, tone, (dark ? 0.055 : 0.085) * power);
        for (let i = 4; i > 0; i -= 1) cone(unit * 0.002 * i, unit * 0.006 * i, core, (dark ? 0.16 : 0.3) * power);
        // Threads of light that wave along the beam
        for (let i = 0; i < 4; i += 1) {
          context.beginPath();
          for (let s = 0; s <= 40; s += 1) {
            const u = s / 40;
            const y = Math.sin(u * (7 + i) - now * (2.2 + i * 0.3) + i * 1.7) * unit * (0.012 + 0.045 * u) * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.02));
            context.lineTo(u * end, y);
          }
          context.strokeStyle = `rgba(${i % 2 ? core : tone}, ${0.38 * power * calmDown})`;
          context.lineWidth = Math.max(0.8, unit * 0.0035);
          context.stroke();
        }
        motes.forEach((mote) => {
          const u = (mote.at + (now * unit * 0.55) / Math.max(length, unit)) % 1;
          if (u > reach) return;
          const r = mote.size * unit * 0.0052;
          const y = mote.side * unit * (0.02 + 0.075 * u);
          const light = context.createRadialGradient(u * length, y, 0, u * length, y, r * 3);
          light.addColorStop(0, `rgba(${core}, ${power})`);
          light.addColorStop(0.35, `rgba(${tone}, ${0.8 * power})`);
          light.addColorStop(1, `rgba(${tone}, 0)`);
          context.fillStyle = light;
          context.fillRect(u * length - r * 3, y - r * 3, r * 6, r * 6);
        });
        context.restore();

        // Where it leaves the palm and where it touches Hanuman Ji
        const glow = (x: number, y: number, size: number, strength: number) => {
          const light = context.createRadialGradient(x, y, 0, x, y, size);
          light.addColorStop(0, `rgba(${core}, ${strength})`);
          light.addColorStop(0.3, `rgba(${tone}, ${strength * 0.55})`);
          light.addColorStop(1, `rgba(${tone}, 0)`);
          context.save();
          context.globalCompositeOperation = dark ? "lighter" : "source-over";
          context.fillStyle = light;
          context.fillRect(x - size, y - size, size * 2, size * 2);
          context.restore();
        };
        glow(from.x, from.y, unit * 0.1, 0.6 * power);
        const touch = between(0.92, 1, reach) * power;
        glow(to.x, to.y, unit * (0.2 + 0.02 * Math.sin(now * 3)), (dark ? 0.34 : 0.5) * touch);
      }

      // The word
      const gone = between(4.3, 6.9, t);
      if (t > 0.3 && gone < 1) {
        const grow = smooth(between(0.3, 1.5, t));
        const way = smooth(between(0.75, 4.5, t));
        const size = Math.max(unit * 0.115, 22) * (0.25 + 0.75 * grow);
        const start = lips.x - size * 0.95 * grow;
        const x = start + (goal.x - start) * way;
        const y = lips.y + (goal.y - lips.y) * way - Math.sin(Math.PI * way) * unit * 0.05 - gone * unit * 0.07;
        context.save();
        context.shadowColor = dark ? "rgba(255, 196, 92, 0.9)" : "rgba(58, 30, 96, 0.85)";
        context.shadowBlur = size * (dark ? 0.35 : 0.22) * scale;
        const solid = Math.min(1, (t - 0.3) * 4) * (1 - between(0, 0.1, gone));
        if (solid > 0) {
          context.globalAlpha = solid;
          context.font = `${size}px ${family}`;
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillStyle = "#fff";
          context.fillText("राम", x, y);
          // Once more, for a firm edge on a light sky
          context.fillText("राम", x, y);
        }
        if (gone > 0) drawName(context, "white", x, y, (size * 260) / 78 * (1 + gone * 0.4), gone, Math.min(1, gone * 10) * (1 - gone) ** 0.75);
        context.restore();
      }
    };

    const draw = (stamp: number) => {
      frame = requestAnimationFrame(draw);
      if (stamp - last < 24) return;
      clock += Math.min(0.1, (stamp - last) / 1000);
      last = stamp;
      paint(clock);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (!seen) return;
      // Without movement: the light has arrived and the word stands before the mouth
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
