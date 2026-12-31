import type { Call, Kind } from "./model";

const DAY = 86_400_000;
/** The sky reaches one year ahead; near dates get more room. */
export const REACH = 365;
export const ticks = [
  { days: 0, name: "Today" }, { days: 7, name: "1 week" }, { days: 30, name: "1 month" },
  { days: 90, name: "3 months" }, { days: 180, name: "6 months" }, { days: 365, name: "1 year" },
];
export const across = (days: number) => Math.sqrt(Math.min(1, Math.max(0, days) / REACH));

export type Star = { call: Call; x: number; y: number; r: number };
export type Lane = { kind: Kind; top: number; height: number };
export type Field = { stars: Star[]; lanes: Lane[]; left: number; right: number; bottom: number };

/** A steady number between 0 and 1 for each name, so a star keeps its place between visits. */
function steady(name: string, salt: number) {
  let sum = 2166136261 ^ salt;
  for (let place = 0; place < name.length; place += 1) sum = Math.imul(sum ^ name.charCodeAt(place), 16777619);
  sum = Math.imul(sum ^ (sum >>> 15), 2246822507);
  return ((sum ^ (sum >>> 13)) >>> 0) / 4294967296;
}

/** 0 for an unranked call up to 1 for a leading one. */
export function weight(call: Call) {
  if (call.impactFactor !== undefined) return Math.min(1, call.impactFactor / 15);
  if (call.rank) return { "A*": 1, A: 0.7, B: 0.4 }[call.rank] ?? 0.2;
  return call.kind === "funding" ? 0.45 : 0.25;
}

/** Puts every open call in the lane of its kind, further right the later it closes, and away from its neighbours. */
export function chart(calls: Call[], kinds: Kind[], now: number, width: number, height: number): Field {
  const small = width < 700;
  const left = small ? 14 : 190;
  const right = width - (small ? 14 : 34);
  const bottom = height - 30;
  const shown = calls.filter((call) => call.ends && Date.parse(call.ends) > now && Date.parse(call.ends) - now < REACH * DAY);
  const shares = kinds.map((kind) => 3.5 + Math.sqrt(shown.filter((call) => call.kind === kind).length));
  const all = shares.reduce((sum, share) => sum + share, 0);
  let top = 8;
  const lanes = kinds.map((kind, place) => {
    const lane = { kind, top, height: ((bottom - 14) * shares[place]) / all };
    top += lane.height;
    return lane;
  });
  const stars = lanes.flatMap((lane) => {
    const placed: Star[] = [];
    const from = lane.top + (small ? 26 : 10);
    const room = lane.height - (small ? 32 : 20);
    for (const call of shown.filter((item) => item.kind === lane.kind)) {
      const r = (small ? 1.7 : 2.1) + weight(call) * (small ? 2.6 : 3.6);
      const x = left + across((Date.parse(call.ends!) - now) / DAY + steady(call.id, 1) * 0.9) * (right - left);
      let best = { y: from, gap: -1 };
      for (let go = 0; go < 14; go += 1) {
        const y = from + steady(call.id, go + 2) * room;
        const gap = placed.reduce((least, star) => Math.min(least, Math.hypot(star.x - x, star.y - y) - star.r - r), 60);
        if (gap > best.gap) best = { y, gap };
      }
      placed.push({ call, x, y: best.y, r });
    }
    return placed;
  });
  return { stars, lanes, left, right, bottom };
}
