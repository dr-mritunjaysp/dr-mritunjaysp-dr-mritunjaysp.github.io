import { forceCollide, forceSimulation, forceX, forceY, type Simulation, type SimulationNodeDatum } from "d3-force";
import type { Group } from "./data";
import { hues, stack } from "./data";
import { ease, font, type Drawing, type Live } from "./stage";

type Bubble = SimulationNodeDatum & { x: number; y: number; vx: number; vy: number; r: number; group: Group };

/** Topics as floating bubbles; the ring shows the share of each kind of call. */
export function topics(live: { current: Live }, calm: boolean): Drawing {
  let made: { groups: Group[]; width: number; bubbles: Bubble[]; forces: Simulation<Bubble, undefined> } | undefined;

  const step = (width: number, height: number) => {
    made!.forces.tick();
    for (const bubble of made!.bubbles) {
      bubble.x = Math.max(bubble.r + 4, Math.min(width - bubble.r - 4, bubble.x));
      bubble.y = Math.max(bubble.r + 4, Math.min(height - bubble.r - 4, bubble.y));
    }
  };
  const lay = (groups: Group[], width: number, height: number) => {
    const small = width < 600;
    const all = groups.reduce((sum, group) => sum + group.calls.length, 0);
    const unit = Math.sqrt((width * height * (0.46)) / Math.PI / all);
    const bubbles: Bubble[] = groups.map((group, place) => {
      const [turn, out] = [place * 2.4, Math.sqrt(place / groups.length)];
      const r = Math.min(height * 0.27, Math.max(small ? 32 : 40, Math.sqrt(group.calls.length) * unit));
      return { group, r, x: width / 2 + Math.cos(turn) * width * 0.3 * out, y: height / 2 + Math.sin(turn) * height * 0.35 * out, vx: 0, vy: 0 };
    });
    const forces = forceSimulation(bubbles).stop().alphaDecay(0).velocityDecay(0.35)
      .force("x", forceX(width / 2).strength(small ? 0.02 : 0.006))
      .force("y", forceY(height / 2).strength(small ? 0.012 : 0.03))
      .force("apart", forceCollide<Bubble>((bubble) => bubble.r + 4).strength(0.9).iterations(4));
    made = { groups, width, bubbles, forces };
    for (let turn = 0; turn < 220; turn += 1) step(width, height);
  };

  return {
    height: (width) => (width < 600 ? 410 : 420),
    tap(x, y) {
      const bubble = made?.bubbles.find((item) => Math.hypot(item.x - x, item.y - y) < item.r);
      if (bubble) live.current.pick(bubble.group.id);
    },
    draw(pen, width, height, time) {
      const { groups, picked } = live.current;
      if (!groups.length) return;
      if (made?.groups !== groups || made.width !== width) lay(groups, width, height);
      const { bubbles } = made!;
      if (!calm) {
        bubbles.forEach((bubble, place) => {
          bubble.vx += Math.sin(time / 1700 + place * 2) * 0.05;
          bubble.vy += Math.cos(time / 1500 + place * 3) * 0.05;
        });
        step(width, height);
      }
      pen.textAlign = "center";
      bubbles.forEach(({ x, y, r: full, group }, place) => {
        const part = ease((time - place * 90) / 900);
        const r = full * part;
        if (r < 6) return;
        const on = group.id === picked;
        const fill = pen.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
        fill.addColorStop(0, on ? "#4166bd" : "#2b468f");
        fill.addColorStop(1, on ? "#24418c" : "#142357");
        pen.fillStyle = fill;
        pen.beginPath(); pen.arc(x, y, r - 3, 0, 7); pen.fill();
        let from = -Math.PI / 2 + (calm ? 0 : (time / 9000) * (place % 2 ? 1 : -1));
        pen.lineWidth = on ? 8 : 6;
        const parts = group.counts.filter(Boolean).length;
        group.counts.forEach((count, kind) => {
          if (!count) return;
          const to = from + (count / group.calls.length) * Math.PI * 2;
          const gap = parts > 1 ? 1 / r : 0;
          pen.strokeStyle = hues[stack[kind]];
          pen.beginPath(); pen.arc(x, y, r - 4, from + gap, Math.max(from + gap + 0.01, to - gap)); pen.stroke();
          from = to;
        });
        if (part < 0.7) return;
        const [big, less] = [Math.min(34, Math.max(16, r * 0.42)), Math.min(18, Math.max(12, r * 0.24))];
        pen.font = font(700, big);
        pen.fillStyle = "#fff";
        pen.fillText(String(Math.round(group.calls.length * part)), x, y + big * 0.1);
        pen.font = font(600, less);
        pen.fillStyle = "#dbe5ff";
        pen.fillText(group.short, x, y + big * 0.1 + less * 1.15);
      });
    },
  };
}
