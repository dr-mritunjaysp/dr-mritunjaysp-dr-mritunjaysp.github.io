import { geoDistance, geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { hues, stack } from "./data";
import { ease, font, type Drawing, type Live } from "./stage";

const STAY = 4200;
const several = (count: number, one: string) => (count ? `${count} ${one}${count > 1 ? "s" : ""}` : "");

/** A turning globe with a beam for each country. It travels by itself until someone picks a country. */
export function globe(live: { current: Live }, land: GeoPermissibleObjects, calm: boolean): Drawing {
  const sphere = geoOrthographic().clipAngle(90);
  const net = geoGraticule10();
  let [lon, lat, last, arrived, rest] = [10, 0, 0, -STAY, 0];
  let goal: string | undefined;
  let grab: { lon: number; lat: number } | undefined;
  let spots: { id: string; foot: [number, number]; tip: [number, number] }[] = [];

  return {
    height: (width) => Math.min(460, Math.max(320, width * 0.86)),
    tap(x, y) {
      const reach = (spot: (typeof spots)[number]) => Math.min(...[spot.foot, spot.tip].map((end) => Math.hypot(end[0] - x, end[1] - y)));
      const near = [...spots].sort((a, b) => reach(a) - reach(b))[0];
      if (near && reach(near) < 34) { rest = 0; live.current.pick(near.id); }
    },
    drag(x, y, mouse, phase) {
      if (phase === "start") grab = { lon, lat };
      if (phase === "end") { grab = undefined; rest = performance.now() + 8000; }
      if (phase !== "move" || !grab) return;
      lon = grab.lon - x * 0.35;
      // A finger that goes up or down scrolls the page.
      if (mouse) lat = Math.max(-60, Math.min(60, grab.lat + y * 0.35));
    },
    draw(pen, width, height, time) {
      const { groups, picked, visit } = live.current;
      if (!groups.length) return;
      const now = performance.now();
      const step = Math.min(60, now - last);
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
      if (!grab && (calm || now > rest)) {
        const go = calm ? 1 : 1 - Math.exp(-step / 520);
        const gap = ((focus.at![0] + (calm ? 0 : 14 * Math.sin(now / 3000)) - lon) % 360 + 540) % 360 - 180;
        lon += gap * go;
        // The country sits above the middle, so its beam points up and not at the reader.
        lat += (Math.max(-22, focus.at![1] - 36) - lat) * go;
      }

      const r = Math.min(width * 0.4, height * 0.37);
      const [cx, cy] = [width / 2, height * 0.56];
      const disc = (size: number, fill: CanvasGradient) => { pen.fillStyle = fill; pen.beginPath(); pen.arc(cx, cy, size, 0, 7); pen.fill(); };
      const air = pen.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.25);
      air.addColorStop(0, "#4d9bf588");
      air.addColorStop(1, "#4d9bf500");
      disc(r * 1.25, air);
      const sea = pen.createRadialGradient(cx - r * 0.4, cy - r * 0.5, r * 0.1, cx, cy, r);
      sea.addColorStop(0, "#1f4a94");
      sea.addColorStop(1, "#0a1a47");
      disc(r, sea);
      sphere.scale(r).translate([cx, cy]).rotate([-lon, -lat]);
      const path = geoPath(sphere, pen);
      pen.beginPath(); path(net); pen.strokeStyle = "#8fb4ff22"; pen.lineWidth = 1; pen.stroke();
      pen.beginPath(); path(land); pen.fillStyle = "#5f86c9"; pen.fill();

      const most = groups[0].calls.length;
      const grow = ease(time / 1600);
      spots = [];
      groups.map((group, place) => ({ group, place, far: geoDistance(group.at!, [lon, lat]) })).filter(({ far }) => far < 1.5).sort((a, b) => b.far - a.far).forEach(({ group, place }) => {
        const foot = sphere(group.at!)!;
        const at = (reach: number): [number, number] => [cx + (foot[0] - cx) * reach, cy + (foot[1] - cy) * reach];
        const on = group.id === goal;
        if (!calm) {
          const wave = (now / 1600 + place * 0.37) % 1;
          pen.globalAlpha = (1 - wave) * (on ? 0.8 : 0.25);
          pen.strokeStyle = "#fff";
          pen.lineWidth = 1.5;
          pen.beginPath(); pen.arc(foot[0], foot[1], 3 + wave * (on ? 20 : 9), 0, 7); pen.stroke();
        }
        pen.globalAlpha = on ? 1 : 0.88;
        pen.lineWidth = on ? 7 : 5;
        let reach = 1;
        group.counts.forEach((count, kind) => {
          if (!count) return;
          const next = reach + (count / most) * 0.75 * grow;
          pen.strokeStyle = hues[stack[kind]];
          pen.beginPath(); pen.moveTo(...at(reach)); pen.lineTo(...at(next)); pen.stroke();
          reach = next;
        });
        pen.fillStyle = "#fff";
        pen.beginPath(); pen.arc(foot[0], foot[1], on ? 3.5 : 2, 0, 7); pen.fill();
        pen.globalAlpha = 1;
        spots.push({ id: group.id, foot, tip: at(reach) });
      });

      const mark = spots.find((spot) => spot.id === goal);
      if (!mark) return;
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
    },
  };
}
