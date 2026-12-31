import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { sitePublicPath } from "../../site-public-path";
import { hues, stack } from "./data";
import { earth, REACH, type Earth } from "./earth";
import { ease, font, type Pen, type Drawing, type Live } from "./stage";

const STAY = 6200;
const several = (count: number, one: string) => (count ? `${count} ${one}${count > 1 ? "s" : ""}` : "");
const round = (angle: number) => ((angle % 360) + 540) % 360 - 180;

/** Follows a goal the way a heavy ball does: it starts softly, and stops softly. */
function heavy(value: number, speed: number, gap: number, time: number, step: number): [value: number, speed: number] {
  const pull = 2 / time;
  const part = pull * step;
  const fade = 1 / (1 + part + 0.48 * part * part + 0.235 * part * part * part);
  const change = -gap;
  const push = (speed + pull * change) * step;
  return [value + gap + (change + push) * fade, (speed - pull * push) * fade];
}

/** A turning Earth with a beam for each country. It travels by itself until someone picks a country. */
export function globe(host: HTMLElement, live: { current: Live }, land: GeoPermissibleObjects, calm: boolean, redraw: () => void): Drawing {
  const sphere = geoOrthographic().clipAngle(90);
  const net = geoGraticule10();
  let [lon, lat, last, arrived, rest] = [40, 0, 0, -STAY, 0];
  /** Degrees a second. */
  let [spin, tilt] = [0, 0];
  let goal: string | undefined;
  let grab: { lon: number; lat: number; at: number } | undefined;
  /** How strongly each country stands out, 0 to 1, so nothing jumps when the goal changes. */
  const near = new Map<string, number>();
  let sign = 0;
  /** Seconds a frame takes, and the share of the full sharpness that this device can draw smoothly. */
  let [pace, sharp] = [0.016, 1];
  let ways: { from?: string; groups?: Live["groups"]; list: { lift: number; dots: [number, number][] }[] } = { list: [] };
  let ball: Earth | undefined | null = null;
  let spots: { id: string; foot: [number, number]; tip: [number, number] }[] = [];

  /** The plain globe: until the pictures arrive, and where they cannot be shown. */
  const drawn = (pen: Pen, cx: number, cy: number, r: number) => {
    const disc = (size: number, fill: CanvasGradient) => { pen.fillStyle = fill; pen.beginPath(); pen.arc(cx, cy, size, 0, 7); pen.fill(); };
    const air = pen.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.25);
    air.addColorStop(0, "#4d9bf588");
    air.addColorStop(1, "#4d9bf500");
    disc(r * 1.25, air);
    const sea = pen.createRadialGradient(cx - r * 0.4, cy - r * 0.5, r * 0.1, cx, cy, r);
    sea.addColorStop(0, "#1f4a94");
    sea.addColorStop(1, "#0a1a47");
    disc(r, sea);
    const path = geoPath(sphere, pen);
    pen.beginPath(); path(net); pen.strokeStyle = "#8fb4ff22"; pen.lineWidth = 1; pen.stroke();
    pen.beginPath(); path(land); pen.fillStyle = "#5f86c9"; pen.fill();
  };
  /** A point above the ground on the way between two places, and whether the globe hides it. */
  const above = (spot: [number, number], lift: number, cx: number, cy: number, r: number) => {
    const [a, b, f] = [spot[0] - lon, spot[1], lat].map((part) => (part * Math.PI) / 180);
    const x = Math.cos(b) * Math.sin(a) * lift;
    const y = (Math.cos(f) * Math.sin(b) - Math.sin(f) * Math.cos(b) * Math.cos(a)) * lift;
    const deep = Math.sin(f) * Math.sin(b) + Math.cos(f) * Math.cos(b) * Math.cos(a);
    return { x: cx + x * r, y: cy - y * r, hidden: deep < 0 && Math.hypot(x, y) < 1 };
  };

  return {
    stop: () => ball?.stop(),
    height: (width) => Math.min(460, Math.max(320, width * 0.86)),
    tap(x, y) {
      const reach = (spot: (typeof spots)[number]) => Math.min(...[spot.foot, spot.tip].map((end) => Math.hypot(end[0] - x, end[1] - y)));
      const best = [...spots].sort((a, b) => reach(a) - reach(b))[0];
      if (best && reach(best) < 34) { rest = 0; live.current.pick(best.id); }
    },
    drag(x, y, mouse, phase) {
      const now = performance.now();
      if (phase === "start") { grab = { lon, lat, at: now }; [spin, tilt] = [0, 0]; }
      if (phase === "end") {
        // The Earth keeps the swing of the hand, unless the hand stood still at the end.
        if (grab && now - grab.at > 90) [spin, tilt] = [0, 0];
        grab = undefined;
        rest = now + 6000;
      }
      if (phase !== "move" || !grab) return;
      const seconds = Math.max(0.008, (now - grab.at) / 1000);
      const next = grab.lon - x * 0.35;
      spin += (Math.max(-260, Math.min(260, (next - lon) / seconds)) - spin) * 0.35;
      lon = next;
      grab.at = now;
      // A finger that goes up or down scrolls the page.
      if (mouse) lat = Math.max(-60, Math.min(60, grab.lat + y * 0.35));
    },
    draw(pen, width, height, time) {
      const { groups, picked, visit } = live.current;
      if (!groups.length) return;
      const now = performance.now();
      const step = Math.min(50, now - last) / 1000;
      last = now;
      if (picked && picked !== goal) { goal = picked; rest = 0; }
      if (!goal || !groups.some((group) => group.id === goal)) { goal = (groups.find((group) => group.id === "India") ?? groups[0]).id; arrived = now; visit(goal); }
      if (!picked && !calm && !grab && now > rest && now - arrived > STAY) {
        const tour = groups.slice(0, 10);
        goal = tour[(tour.findIndex((group) => group.id === goal) + 1) % tour.length].id;
        arrived = now;
        visit(goal);
      }
      const focus = groups.find((group) => group.id === goal)!;
      // The country sits above the middle, so its beam points up and not at the reader.
      const aim = [focus.at![0] + (calm ? 0 : 9 * Math.sin(now / 3400)), Math.max(-22, focus.at![1] - 34)];
      if (calm) [lon, lat] = aim;
      else if (!grab && now > rest) {
        [lon, spin] = heavy(lon, spin, round(aim[0] - lon), 0.95, step);
        [lat, tilt] = heavy(lat, tilt, aim[1] - lat, 0.95, step);
      } else if (!grab) {
        spin *= Math.exp(-step * 1.5);
        lon += spin * step;
      }

      const r = Math.min(width * 0.4, height * 0.37);
      const [cx, cy] = [width / 2, height * 0.56];
      sphere.scale(r).translate([cx, cy]).rotate([-lon, -lat]);
      if (ball === null) ball = earth((name) => sitePublicPath(`/media/space/${name}.webp`), redraw);
      const real = ball?.ready() ?? 0;
      const shown = calm ? (real ? 1 : 0) : Math.min(1, real / 900);
      // No star shines through the Earth, which lies on a canvas of its own below this one.
      pen.globalCompositeOperation = "destination-out";
      pen.beginPath(); pen.arc(cx, cy, r, 0, 7); pen.fill();
      pen.globalCompositeOperation = "source-over";
      if (shown < 1) { pen.globalAlpha = 1 - shown; drawn(pen, cx, cy, r); pen.globalAlpha = 1; }
      if (ball && real) {
        const side = r * REACH;
        const { canvas } = ball;
        if (canvas.parentElement !== host) host.prepend(canvas);
        canvas.style.cssText = `position:absolute;left:${cx - side}px;top:${cy - side}px;width:${side * 2}px;height:${side * 2}px;opacity:${shown};pointer-events:none`;
        pace += (step - pace) * 0.04;
        if (pace > 0.026 && sharp > 0.55) { sharp *= 0.8; pace = 0.016; }
        ball.paint(side * 2 * pen.getTransform().a * (calm ? 1 : sharp), lon, lat, calm ? 0 : time);
      }

      // Light runs from this country to the next ones.
      if (ways.from !== goal || ways.groups !== groups) {
        const start = groups.indexOf(focus);
        ways = { from: goal, groups, list: Array.from({ length: Math.min(4, groups.length - 1) }, (_, next) => {
          const end = groups[(start + next + 1) % groups.length].at!;
          const way = geoInterpolate(focus.at!, end);
          return { lift: 0.08 + 0.13 * geoDistance(focus.at!, end), dots: Array.from({ length: 49 }, (_, dot) => way(dot / 48)) };
        }) };
      }
      const begun = ease((now - arrived - 700) / 900);
      pen.lineCap = "round";
      if (!calm && begun > 0) ways.list.forEach(({ lift, dots }, turn) => {
        const head = ((now - arrived) / 2600 + turn * 0.23) % 1.45;
        let from = above(dots[0], 1, cx, cy, r);
        for (let dot = 1; dot < dots.length; dot += 1) {
          const part = dot / 48;
          const to = above(dots[dot], 1 + lift * Math.sin(part * Math.PI), cx, cy, r);
          const tail = head - part;
          const glow = tail >= 0 && tail < 0.45 ? (1 - tail / 0.45) ** 2 : 0;
          if (!from.hidden && !to.hidden) {
            pen.strokeStyle = `rgba(${170 + 85 * glow},${215 + 30 * glow},255,${(0.13 + 0.8 * glow) * begun})`;
            pen.lineWidth = 1 + 1.4 * glow;
            pen.beginPath(); pen.moveTo(from.x, from.y); pen.lineTo(to.x, to.y); pen.stroke();
          }
          from = to;
        }
      });
      pen.lineCap = "butt";

      const most = groups[0].calls.length;
      const grow = ease(time / 1600);
      spots = [];
      groups.map((group) => ({ group, far: geoDistance(group.at!, [lon, lat]) })).filter(({ far }) => far < 1.5).sort((a, b) => b.far - a.far).forEach(({ group, far }) => {
        const foot = sphere(group.at!)!;
        const at = (reach: number): [number, number] => [cx + (foot[0] - cx) * reach, cy + (foot[1] - cy) * reach];
        const wish = group.id === goal ? 1 : 0;
        const on = calm ? wish : (near.get(group.id) ?? 0) + (wish - (near.get(group.id) ?? 0)) * (1 - Math.exp(-step * 5));
        near.set(group.id, on);
        // Countries at the edge fade instead of popping in and out.
        const seen = Math.min(1, (1.5 - far) / 0.16);
        if (!calm && on > 0.05) {
          const wave = (now / 2000) % 1;
          pen.globalAlpha = (1 - wave) * 0.8 * on * seen;
          pen.strokeStyle = "#fff";
          pen.lineWidth = 1.5;
          pen.beginPath(); pen.arc(foot[0], foot[1], 4 + wave * 20, 0, 7); pen.stroke();
        }
        pen.globalAlpha = (0.85 + 0.15 * on) * seen;
        pen.lineWidth = 3.5 + 3 * on;
        let reach = 1;
        group.counts.forEach((count, kind) => {
          if (!count) return;
          const next = reach + (count / most) * 0.75 * grow;
          pen.strokeStyle = hues[stack[kind]];
          pen.beginPath(); pen.moveTo(...at(reach)); pen.lineTo(...at(next)); pen.stroke();
          reach = next;
        });
        pen.fillStyle = "#fff";
        pen.beginPath(); pen.arc(foot[0], foot[1], 1.8 + 1.9 * on, 0, 7); pen.fill();
        pen.globalAlpha = 1;
        spots.push({ id: group.id, foot, tip: at(reach) });
      });

      const mark = spots.find((spot) => spot.id === goal);
      // The label comes when its country has turned to the front.
      sign = calm ? 1 : Math.max(0, Math.min(1, sign + (mark && near.get(goal)! > 0.8 && Math.hypot(spin, tilt) < 42 ? step * 4 : -step * 9)));
      if (!mark || !sign) return;
      pen.globalAlpha = sign;
      const count = (kind: string) => focus.calls.filter((call) => call.kind === kind).length;
      const words = [several(count("conferences"), "conference"), several(count("openings"), "position")].filter(Boolean).join(", ");
      pen.font = font(600, 14);
      let wide = pen.measureText(words).width;
      pen.font = font(700, 17);
      wide = Math.max(wide, pen.measureText(focus.name).width) + 24;
      const x = Math.min(width - wide / 2 - 8, Math.max(wide / 2 + 8, mark.tip[0]));
      const y = Math.max(6, mark.tip[1] - 60);
      pen.fillStyle = "#060b20e0";
      pen.beginPath(); pen.roundRect(x - wide / 2, y, wide, 50, 10); pen.fill();
      pen.textAlign = "center";
      pen.fillStyle = "#fff";
      pen.fillText(focus.name, x, y + 21);
      pen.font = font(600, 14);
      pen.fillStyle = "#c9d5f2";
      pen.fillText(words, x, y + 40);
      pen.globalAlpha = 1;
    },
  };
}
