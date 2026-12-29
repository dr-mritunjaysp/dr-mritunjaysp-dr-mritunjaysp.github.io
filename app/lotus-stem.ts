import { animate, spark } from "./orbit";

type Point = { x: number; y: number };

/** Where a column of free space crosses each row of footer text, nearest to the middle. */
function clearWay(footer: Element, box: DOMRect): Point[] {
  const middle = box.width / 2;
  const rows: { top: number; bottom: number; parts: Element[] }[] = [];
  for (const part of footer.querySelectorAll(".footer-columns > *")) {
    const { top, bottom } = part.getBoundingClientRect();
    const row = rows.find((other) => top < other.bottom && bottom > other.top);
    if (row) {
      row.top = Math.min(row.top, top);
      row.bottom = Math.max(row.bottom, bottom);
      row.parts.push(part);
    } else rows.push({ top, bottom, parts: [part] });
  }
  return rows.flatMap(({ top, bottom, parts }) => {
    const words: [number, number][] = [];
    for (const part of parts) {
      const range = document.createRange();
      const texts = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        range.selectNodeContents(texts.currentNode);
        for (const line of range.getClientRects()) words.push([line.left - box.left, line.right - box.left]);
      }
    }
    words.sort((a, b) => a[0] - b[0]);
    let x = middle;
    let away = Infinity;
    let free = 0;
    for (const [left, right] of [...words, [box.width, box.width] as const]) {
      const edge = Math.min(24, (left - free) / 2);
      if (left - free > 20) {
        const spot = Math.max(free + edge, Math.min(left - edge, middle));
        if (Math.abs(spot - middle) < away) {
          away = Math.abs(spot - middle);
          x = spot;
        }
      }
      free = Math.max(free, right);
    }
    return [
      { x, y: bottom - box.top },
      { x, y: top - box.top },
    ];
  });
}

/** Points about 6 px apart from the first to the last, with every corner rounded into a soft bend. */
function trace(points: Point[]): Point[] {
  const from = points[0].y;
  const to = points[points.length - 1].y;
  const count = Math.max(8, Math.round((from - to) / 6));
  let leg = 0;
  let line = Array.from({ length: count + 1 }, (_, index) => {
    const y = from + ((to - from) * index) / count;
    while (leg < points.length - 2 && y < points[leg + 1].y) leg++;
    const [a, b] = [points[leg], points[leg + 1]];
    const t = Math.min(1, Math.max(0, (a.y - y) / (a.y - b.y || 1)));
    return { x: a.x + (b.x - a.x) * t, y };
  });
  for (let pass = 0; pass < 4; pass++) {
    line = line.map(({ x, y }, index) => {
      const reach = Math.min(5, index, count - index);
      let sum = 0;
      for (let near = -reach; near <= reach; near++) sum += line[index + near].x;
      return { x: reach ? sum / (reach * 2 + 1) : x, y };
    });
  }
  return line;
}

function stroke(context: CanvasRenderingContext2D, line: Point[], width: number, color: string, shift = 0) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  line.forEach(({ x, y }, index) => (index ? context.lineTo(x + shift, y) : context.moveTo(x + shift, y)));
  context.stroke();
}

function branch(context: CanvasRenderingContext2D, line: Point[], width: number) {
  stroke(context, line, width + 2.5, "rgba(6,58,38,0.85)");
  stroke(context, line, width, "#2c9a4b");
  stroke(context, line, width * 0.42, "#6fd05f", -width * 0.14);
  stroke(context, line, Math.max(1, width * 0.14), "rgba(225,255,190,0.85)", -width * 0.26);
}

/** A round lotus leaf lying on the water. */
function leaf(context: CanvasRenderingContext2D, { x, y }: Point, size: number, side: number) {
  context.save();
  context.translate(x, y);
  context.scale(side, 0.34);
  const green = context.createRadialGradient(-size * 0.2, -size * 0.3, size * 0.1, 0, 0, size);
  green.addColorStop(0, "#8fe070");
  green.addColorStop(0.55, "#38a552");
  green.addColorStop(1, "#13663a");
  context.fillStyle = green;
  context.strokeStyle = "#c9f59a";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, 0);
  context.arc(0, 0, size, 0.32, Math.PI * 2 - 0.12);
  context.closePath();
  context.fill();
  context.stroke();
  context.lineWidth = 1.4;
  context.strokeStyle = "rgba(214,250,170,0.6)";
  context.beginPath();
  for (let angle = 0.9; angle < 6; angle += 0.62) {
    context.moveTo(0, 0);
    context.lineTo(Math.cos(angle) * size * 0.88, Math.sin(angle) * size * 0.88);
  }
  context.stroke();
  context.restore();
}

/** Light climbing a line: "head" is how far it has come, from 0 to 1. */
function climb(context: CanvasRenderingContext2D, line: Point[], head: number, width: number, clock: number) {
  const last = line.length - 1;
  const at = head * last;
  const tail = last * 0.32;
  for (let index = Math.max(1, Math.ceil(at - tail)); index <= Math.min(last, at); index++) {
    const strength = (1 - (at - index) / tail) ** 1.6;
    const part = [line[index - 1], line[index]];
    stroke(context, part, width * 3.2, `rgba(120,255,150,${0.16 * strength})`);
    stroke(context, part, width * 1.25, `rgba(190,255,140,${0.6 * strength})`);
    stroke(context, part, width * 0.5, `rgba(255,255,235,${strength})`);
  }
  if (at > last) return;
  const tip = line[Math.floor(at)];
  spark(context, tip.x, tip.y, width * 5.5, "170,255,130", 1);
  // Two thin flashes of lightning wind round the stem behind the head.
  for (const side of [-1, 1]) {
    const flash: Point[] = [];
    for (let index = Math.max(0, Math.floor(at - tail * 0.55)); index <= at; index += 2) {
      const wild = Math.sin(index * 12.9 + Math.floor(clock * 16) * 7.3 + side) * Math.cos(index * 4.1 + side * 2);
      flash.push({ x: line[index].x + side * width * 0.55 + wild * width * 1.15, y: line[index].y });
    }
    flash.push(tip);
    stroke(context, flash, 1.3, "rgba(235,255,205,0.85)");
  }
}

const RISE = 3.4;

/** The lotus stem from the sea bed to the flower under Krishna, with light running up it. */
export function startStem(canvas: HTMLCanvasElement) {
  const footer = canvas.closest("footer");
  const flower = footer?.querySelector(".krishna-float img");
  const floor = footer?.querySelector(".sea-floor");
  if (!footer || !flower || !floor) return () => {};
  let way: Point[] = [];
  let bed = 0;
  let measured = -1;
  return animate(canvas, (context, width, height, clock) => {
    const box = canvas.getBoundingClientRect();
    if (measured < 0 || clock - measured > 1.5) {
      way = clearWay(footer, box);
      bed = floor.getBoundingClientRect().top - box.top + 14;
      measured = clock;
    }
    const lotus = flower.getBoundingClientRect();
    const thick = width < 500 ? 7 : 10;
    const top = { x: lotus.left + lotus.width * 0.5 - box.left, y: lotus.bottom - box.top - lotus.height * 0.03 };
    const water = top.y + (width < 500 ? 34 : 44);
    const middle = width / 2;
    const sway = (y: number) => Math.sin(clock * 0.8 + y * 0.012) * 3.2;

    const low = way[0] ?? { x: middle, y: bed };
    const points = [{ x: low.x + (middle - low.x) * 0.35 - 16, y: bed }, ...way, top].sort((a, b) => b.y - a.y);
    const line = trace(points).map(({ x, y }) => ({ x: x + sway(y) * Math.min(1, Math.max(0, Math.min(bed - y, y - water) / 50)), y }));

    context.lineCap = "round";
    context.lineJoin = "round";
    // Leaves float on both sides and hang on thin branches of the same stem.
    const spread = Math.min(width * 0.36, 190);
    const pads = [
      { x: middle - spread, y: water - 6 + Math.sin(clock * 1.1) * 3, size: spread * 0.36, side: 1 },
      { x: middle + spread * 0.92, y: water + 2 + Math.sin(clock * 1.1 + 2) * 3, size: spread * 0.29, side: -1 },
    ];
    const joint = line.reduce((best, point) => (Math.abs(point.y - water - 40) < Math.abs(best.y - water - 40) ? point : best), line[0]);
    const arms = pads.map((pad) =>
      Array.from({ length: 25 }, (_, step) => {
        const t = step / 24;
        const bend = { x: joint.x + (pad.x - joint.x) * 0.75, y: joint.y + 4 };
        return {
          x: (1 - t) ** 2 * joint.x + 2 * t * (1 - t) * bend.x + t * t * pad.x,
          y: (1 - t) ** 2 * joint.y + 2 * t * (1 - t) * bend.y + t * t * pad.y,
        };
      }),
    );
    arms.forEach((arm) => branch(context, arm, thick * 0.42));
    branch(context, line, thick);
    // Small thorns, as on a real lotus stem.
    context.fillStyle = "#1c7a3c";
    line.forEach(({ x, y }, index) => {
      if (index % 6 !== 3) return;
      const side = index % 2 ? 1 : -1;
      context.beginPath();
      context.moveTo(x + side * thick * 0.5, y - 3);
      context.lineTo(x + side * (thick * 0.5 + 4), y - 2);
      context.lineTo(x + side * thick * 0.5, y + 2);
      context.fill();
    });
    pads.forEach((pad) => leaf(context, pad, pad.size, pad.side));
    // Green sepals hold the flower.
    for (const side of [-1, -0.4, 0.4, 1]) {
      context.fillStyle = Math.abs(side) === 1 ? "#1f8442" : "#48b254";
      context.beginPath();
      context.moveTo(top.x - thick * 0.5, top.y + thick);
      context.quadraticCurveTo(top.x + side * thick * 2.6, top.y + thick * 0.9, top.x + side * thick * 3.4, top.y - thick * (1.3 - Math.abs(side) * 0.4));
      context.quadraticCurveTo(top.x + side * thick, top.y - thick * 0.1, top.x + thick * 0.5, top.y + thick);
      context.fill();
    }

    const turn = (clock / RISE) % 1;
    for (const start of [0, 0.5]) {
      const head = ((turn + start) % 1) * 1.45;
      climb(context, line, head, thick, clock);
      const reach = line.indexOf(joint) / (line.length - 1);
      if (head > reach) arms.forEach((arm) => climb(context, arm, (head - reach) * 3.2, thick * 0.4, clock));
      // The flower lights up when the light arrives.
      const bloom = head > 0.97 ? Math.max(0, 1 - (head - 0.97) / 0.42) : 0;
      if (bloom) {
        spark(context, top.x, top.y - lotus.height * 0.08, lotus.width * 0.62, "255,214,150", bloom * 0.55);
        spark(context, top.x, top.y, lotus.width * 0.2, "190,255,150", bloom * 0.8);
      }
    }
    // Drops of light leave the stem and rise with it.
    for (let index = 0; index < 16; index++) {
      const t = (clock * (0.05 + (index % 4) * 0.012) + index * 0.137) % 1;
      const from = line[Math.floor(t * (line.length - 1))];
      const x = from.x + Math.sin(clock * 0.7 + index * 2.1) * (12 + (index % 5) * 7);
      if (from.y > water) spark(context, x, from.y, 5, "160,255,170", 0.75 * Math.sin(t * Math.PI));
    }
  });
}
