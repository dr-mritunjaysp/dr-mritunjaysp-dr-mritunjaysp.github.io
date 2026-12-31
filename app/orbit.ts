/**
 * Two drawings of light on a plain 2D canvas: the turning globe behind the
 * portrait, and the co-author network in space. Both stop when off screen and
 * draw one still picture for people who ask for less motion.
 */
import { sound } from "./sound-level";

type Frame = (context: CanvasRenderingContext2D, width: number, height: number, clock: number) => void;

function animate(canvas: HTMLCanvasElement, frame: Frame) {
  const context = canvas.getContext("2d");
  if (!context) return () => {};
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let request = 0;
  let visible = false;
  let last = 0;
  let clock = 4;
  const draw = () => {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);
    frame(context, width, height, clock);
    canvas.dataset.ready = "true";
  };
  const tick = (now: number) => {
    request = 0;
    if (!visible) return;
    clock += Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    draw();
    request = requestAnimationFrame(tick);
  };
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) return;
    if (still) draw();
    else if (!request) {
      last = performance.now();
      request = requestAnimationFrame(tick);
    }
  });
  watch.observe(canvas);
  const resize = new ResizeObserver(() => still && draw());
  resize.observe(canvas);
  return () => {
    visible = false;
    cancelAnimationFrame(request);
    watch.disconnect();
    resize.disconnect();
  };
}

/** Evenly spread points on a ball of radius 1. */
function ball(count: number) {
  return Array.from({ length: count }, (_, index) => {
    const y = 1 - (2 * (index + 0.5)) / count;
    const ring = Math.sqrt(1 - y * y);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    return [ring * Math.cos(angle), y, ring * Math.sin(angle)] as const;
  });
}

function turn([x, y, z]: readonly [number, number, number], around: number, tilt: number) {
  const x1 = x * Math.cos(around) + z * Math.sin(around);
  const z1 = z * Math.cos(around) - x * Math.sin(around);
  return [x1, y * Math.cos(tilt) - z1 * Math.sin(tilt), y * Math.sin(tilt) + z1 * Math.cos(tilt)] as const;
}

function spark(context: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, strength: number) {
  const light = context.createRadialGradient(x, y, 0, x, y, size);
  light.addColorStop(0, `rgba(255,255,255,${strength})`);
  light.addColorStop(0.25, `rgba(${color},${strength * 0.75})`);
  light.addColorStop(1, `rgba(${color},0)`);
  context.fillStyle = light;
  context.fillRect(x - size, y - size, size * 2, size * 2);
}

export function startGlobe(canvas: HTMLCanvasElement) {
  const dust = ball(2200).map((point, index) => ({
    point,
    // Most of the dust lies on the globe; some drifts just above it.
    lift: index % 5 ? 1 : 1 + ((index * 37) % 100) / 420,
    phase: (index * 1.7) % 6.28,
  }));
  // With the microphone on, the sound in the room moves the globe (see sound-level.ts). At 0 it turns as always.
  let before = 0;
  let extra = 0;
  let rings: { age: number; power: number }[] = [];
  return animate(canvas, (context, width, height, clock) => {
    const cx = width / 2;
    const cy = height / 2;
    const { level, bands } = sound;
    const passed = Math.max(0, clock - before);
    before = clock;
    extra += passed * level * 1.6;
    const radius = Math.min(width, height) * 0.4 * (1 + level * 0.035);
    /** How far the sound pushes the edge out at an angle; low tones at the bottom, high ones at the top. */
    const push = (angle: number) => {
      if (level < 0.01) return 0;
      const at = Math.abs(Math.atan2(Math.cos(angle), Math.sin(angle)) / Math.PI) * (bands.length - 1);
      const low = Math.floor(at);
      const tone = bands[low] + (bands[Math.min(bands.length - 1, low + 1)] - bands[low]) * (at - low);
      return tone * (0.11 + 0.05 * Math.sin(angle * 9 + clock * 5)) + level * 0.012 * Math.sin(angle * 5 - clock * 7);
    };
    const edge = (size: number) => {
      context.beginPath();
      if (level < 0.01) context.arc(cx, cy, size, 0, Math.PI * 2);
      else
        for (let step = 0; step <= 180; step++) {
          const angle = (step / 180) * Math.PI * 2;
          const far = size * (1 + push(angle));
          context.lineTo(cx + Math.cos(angle) * far, cy + Math.sin(angle) * far);
        }
    };

    const air = context.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius * 1.25);
    air.addColorStop(0, `rgba(${150 - level * 60},${90 + level * 80},255,${0.62 + level * 0.3})`);
    air.addColorStop(0.35, `rgba(${120 - level * 40},${80 + level * 80},250,${0.2 + level * 0.32})`);
    air.addColorStop(1, "rgba(120,80,245,0)");
    context.fillStyle = air;
    context.fillRect(0, 0, width, height);

    edge(radius);
    const body = context.createRadialGradient(cx, cy + radius * 0.25, radius * 0.2, cx, cy, radius);
    body.addColorStop(0, "#0a0a1e");
    body.addColorStop(0.8, "#120b2e");
    body.addColorStop(1, "#3a1f7d");
    context.fillStyle = body;
    context.fill();

    context.globalCompositeOperation = "lighter";
    for (const { point, lift, phase } of dust) {
      const [x, y, z] = turn(point, clock * 0.16 + extra, 0.42);
      if (z < -0.12 && lift === 1) continue;
      const side = 1 - Math.abs(z);
      const shine = (0.34 + 0.66 * side * side + level * 0.4) * (0.6 + 0.4 * Math.sin(clock * 1.8 + phase));
      context.fillStyle = `rgba(${side > 0.7 ? "214,190,255" : "150,130,255"},${shine})`;
      const size = (z > 0.3 ? 1.7 : 1.35) * (1 + level * 0.7);
      const far = radius * lift * (1 + level * 0.09 * (1 + Math.sin(phase * 3 + clock * 9)));
      context.fillRect(cx + x * far, cy + y * far, size, size);
    }

    // The bright edge of the globe; its strongest part travels round slowly.
    const head = -Math.PI / 2 + clock * 0.35 + extra * 1.5;
    const rim = context.createConicGradient(head - Math.PI, cx, cy);
    rim.addColorStop(0, "rgba(150,95,255,0.35)");
    rim.addColorStop(0.3, "rgba(170,120,255,0.75)");
    rim.addColorStop(0.5, "rgba(255,255,255,1)");
    rim.addColorStop(0.7, "rgba(170,120,255,0.75)");
    rim.addColorStop(1, "rgba(150,95,255,0.35)");
    context.strokeStyle = rim;
    for (const [line, alpha] of [[16, 0.1], [8, 0.22], [4.5, 0.4], [2.2, 1]]) {
      context.globalAlpha = alpha;
      context.lineWidth = line * (1 + level * 0.8);
      edge(radius);
      context.stroke();
    }
    context.globalAlpha = 1;

    // A loud sound sends a ring of light outwards.
    rings = rings.filter((ring) => (ring.age += passed * 1.3) < 1);
    if (level > 0.3 && !rings.some((ring) => ring.age < 0.3)) rings.push({ age: 0, power: level });
    for (const { age, power } of rings) {
      context.strokeStyle = `rgba(130,215,255,${(1 - age) * power * 0.8})`;
      context.lineWidth = 2.4 * (1 - age) + 0.4;
      context.beginPath();
      context.arc(cx, cy, radius * (1 + age * 0.2), 0, Math.PI * 2);
      context.stroke();
    }

    // Messages of light that cross the globe on their own paths.
    for (let path = 0; path < 6; path++) {
      const lean = path * 1.05;
      const speed = 0.42 + (path % 3) * 0.13;
      for (let step = 0; step < 16; step++) {
        const at = clock * speed + path * 2.1 - step * 0.035;
        const flat = [Math.cos(at), Math.sin(at) * Math.cos(lean), Math.sin(at) * Math.sin(lean)] as const;
        const [x, y, z] = turn(flat, 0.4, 0.42);
        if (z < 0) continue;
        const px = cx + x * radius * 1.02;
        const py = cy + y * radius * 1.02;
        if (step) {
          context.fillStyle = `rgba(150,190,255,${0.5 * (1 - step / 16)})`;
          context.fillRect(px - 0.8, py - 0.8, 1.6, 1.6);
        } else spark(context, px, py, 11, "120,140,255", 0.95);
      }
    }
    context.globalCompositeOperation = "source-over";
  });
}

export type NetworkData = {
  nodes: { name: string; papers: number }[];
  edges: { a: number; b: number; papers: number }[];
};

export function startNetwork(canvas: HTMLCanvasElement) {
  const { nodes, edges } = JSON.parse(canvas.dataset.graph ?? "{}") as NetworkData;
  const total = nodes[0].papers;
  const places = ball(nodes.length - 1);
  // People with more shared papers sit closer to the centre.
  const points = nodes.map((node, index) => {
    if (!index) return [0, 0, 0] as const;
    const far = 1 - 0.42 * Math.sqrt(node.papers / total);
    const [x, y, z] = places[index - 1];
    return [x * far, y * far, z * far] as const;
  });
  const stars = ball(150).map(([x, y], index) => ({ x: (x + 1) / 2, y: (y + 1) / 2, phase: index * 2.4 }));
  const colors = ["120,200,255", "150,150,255", "110,235,225", "200,150,255"];
  const ranked = nodes.map((_, index) => index).sort((a, b) => (a && b ? nodes[b].papers - nodes[a].papers : a - b));
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shown = nodes.map(() => 0);
  const above = nodes.map(() => 0);
  const family = getComputedStyle(canvas).fontFamily;
  let spin = 0;
  let lean = 0.18;
  let held: { x: number; y: number } | null = null;
  let active = -1;
  let screen: { x: number; y: number; z: number; size: number }[] = [];
  let before = 0;

  const down = (event: PointerEvent) => {
    held = { x: event.clientX, y: event.clientY };
  };
  const move = (event: PointerEvent) => {
    if (held) {
      spin += (event.clientX - held.x) * 0.006;
      lean = Math.max(-0.9, Math.min(0.9, lean + (event.clientY - held.y) * 0.004));
      held = { x: event.clientX, y: event.clientY };
    }
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    active = -1;
    let nearest = 26;
    screen.forEach((node, index) => {
      const away = Math.hypot(node.x - x, node.y - y) - node.size * 0.6 - node.z * 4;
      if (away < nearest && away < 12) {
        nearest = away;
        active = index;
      }
    });
    if (active < 0) canvas.removeAttribute("data-tip");
    else {
      const { name, papers } = nodes[active];
      canvas.dataset.tip = `${papers} ${papers === 1 ? "paper" : "papers"}${active ? " together" : ""}|${name}`;
    }
    canvas.style.cursor = held ? "grabbing" : "grab";
  };
  const leave = () => {
    active = -1;
    canvas.removeAttribute("data-tip");
  };
  const up = () => {
    held = null;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", leave);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);

  const stop = animate(canvas, (context, width, height, clock) => {
    if (!held && active < 0) spin += Math.max(0, clock - before) * 0.13;
    before = clock;
    const cx = width / 2;
    const cy = height / 2 - 6;
    const narrow = width < 620;
    const rx = width * (narrow ? 0.41 : 0.42);
    const ry = height * 0.45;
    const joined = new Set<number>([active]);
    if (active >= 0) edges.forEach(({ a, b }) => (a === active ? joined.add(b) : b === active && joined.add(a)));

    for (const star of stars) {
      context.fillStyle = `rgba(190,215,255,${0.12 + 0.16 * Math.sin(clock + star.phase) ** 2})`;
      context.fillRect(star.x * width, star.y * height, 1.4, 1.4);
    }
    screen = points.map((point, index) => {
      const [x, y, z] = turn(point, spin, lean);
      const depth = 1 / (1.75 - z * 0.55);
      const size = (index ? 5 + Math.sqrt(nodes[index].papers) * 3.4 : 25) * depth * 1.75 * (narrow ? 0.8 : 1);
      return { x: cx + x * rx * depth * 1.75, y: cy + y * ry * depth * 1.75, z, size };
    });

    context.globalCompositeOperation = "lighter";
    edges.forEach(({ a, b, papers }, index) => {
      const from = screen[a];
      const to = screen[b];
      const own = !a || !b;
      const on = active >= 0 && (a === active || b === active);
      const near = 0.5 + 0.25 * (from.z + to.z);
      const alpha = active >= 0 ? (on ? 0.9 : 0.05) : own ? 0.24 + 0.3 * near : 0.05 + 0.09 * near;
      // Lines bow outwards a little, so that the ball reads as round.
      const bend = own ? 0 : 0.16;
      const mx = (from.x + to.x) / 2 + ((from.x + to.x) / 2 - cx) * bend;
      const my = (from.y + to.y) / 2 + ((from.y + to.y) / 2 - cy) * bend;
      context.strokeStyle = `rgba(${own ? "125,195,255" : "150,140,255"},${alpha})`;
      context.lineWidth = own ? 0.8 + Math.sqrt(papers) * 0.5 : 0.8;
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.quadraticCurveTo(mx, my, to.x, to.y);
      context.stroke();
      if (!own && !on) return;
      const travel = (clock * (0.22 + (index % 5) * 0.035) + index * 0.37) % 1;
      const [start, end] = a === 0 ? [from, to] : b === 0 ? [to, from] : [from, to];
      const left = 1 - travel;
      const px = left * left * start.x + 2 * left * travel * mx + travel * travel * end.x;
      const py = left * left * start.y + 2 * left * travel * my + travel * travel * end.y;
      spark(context, px, py, 7, "130,210,255", Math.sin(travel * Math.PI) * (on || active < 0 ? 0.95 : 0.1));
    });
    context.globalCompositeOperation = "source-over";

    const order = screen.map((_, index) => index).sort((a, b) => screen[a].z - screen[b].z);
    for (const index of order) {
      const node = screen[index];
      const color = index ? colors[index % colors.length] : "150,120,255";
      const seen = active < 0 || joined.has(index) ? 1 : 0.18;
      const front = index ? 0.5 + 0.5 * ((node.z + 1) / 2) : 1;
      const beat = 1 + 0.07 * Math.sin(clock * 1.6 + index);
      context.globalAlpha = seen * front;
      context.globalCompositeOperation = "lighter";
      const halo = context.createRadialGradient(node.x, node.y, node.size * 0.4, node.x, node.y, node.size * 2.3 * beat);
      halo.addColorStop(0, `rgba(${color},0.55)`);
      halo.addColorStop(1, `rgba(${color},0)`);
      context.fillStyle = halo;
      context.beginPath();
      context.arc(node.x, node.y, node.size * 2.3 * beat, 0, Math.PI * 2);
      context.fill();
      context.globalCompositeOperation = "source-over";
      const face = context.createRadialGradient(
        node.x - node.size * 0.35, node.y - node.size * 0.4, node.size * 0.1, node.x, node.y, node.size,
      );
      face.addColorStop(0, "#ffffff");
      face.addColorStop(0.4, `rgb(${color})`);
      face.addColorStop(1, `rgb(${color.split(",").map((part) => Math.round(Number(part) * 0.45)).join(",")})`);
      context.fillStyle = face;
      context.beginPath();
      context.arc(node.x, node.y, node.size, 0, Math.PI * 2);
      context.fill();
    }

    // Names are placed after the circles, most shared papers first; one that would cover another waits.
    context.textAlign = "center";
    context.textBaseline = "top";
    context.lineWidth = 4;
    const taken: number[][] = [];
    for (const index of ranked) {
      const node = screen[index];
      const { name, papers } = nodes[index];
      const wanted = !index || index === active || (active >= 0 ? joined.has(index) : papers > 3 || node.z > (narrow ? 0.4 : -0.2));
      context.font = `${index ? 600 : 700} ${index ? 13 : 15}px ${family}`;
      const half = context.measureText(name).width / 2 + 5;
      const x = Math.max(half, Math.min(width - half, node.x));
      const spots = [node.y + node.size + 5, node.y - node.size - 21];
      const y = wanted
        ? spots.find((top) => taken.every(([l, t, r, b]) => x + half < l || x - half > r || top + 17 < t || top > b))
        : undefined;
      if (y !== undefined) {
        taken.push([x - half, y, x + half, y + 17]);
        above[index] += ((y === spots[0] ? 0 : 1) - above[index]) * (shown[index] < 0.05 ? 1 : 0.15);
      }
      shown[index] += ((y === undefined ? 0 : 1) - shown[index]) * (still ? 1 : 0.12);
      if (shown[index] < 0.03) continue;
      const top = spots[0] + (spots[1] - spots[0]) * above[index];
      context.globalAlpha = shown[index] * (index && index !== active ? Math.min(1, 0.8 + 0.3 * node.z) : 1);
      context.strokeStyle = "rgba(7,12,34,0.85)";
      context.strokeText(name, x, top);
      context.fillStyle = "#eef5ff";
      context.fillText(name, x, top);
    }
    context.globalAlpha = 1;
  });
  return () => {
    stop();
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerleave", leave);
  };
}
