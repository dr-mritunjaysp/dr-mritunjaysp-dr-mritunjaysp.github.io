/** Animation that follows the music: the progress line is the loudness of the song itself, with a light running along it,
 *  and on each beat rings, notes and small balloons leave the player and float slowly upward.
 *  The beats were measured beforehand and come with the song, so the sound itself stays untouched and phones keep playing when locked.
 *  A file holds 4 bytes for each tenth of a second: loudness of six pitch bands (4 bits each), then the beat in each half of it. */

type Views = { shell: HTMLElement; aura: HTMLCanvasElement; rings: HTMLCanvasElement; line: HTMLCanvasElement };
type Ring = { age: number; power: number };
type Floater = { x: number; y: number; rise: number; sway: number; phase: number; age: number; life: number; size: number; tone: number; note?: string };
type Smoke = { x: number; y: number; rise: number; phase: number; age: number; life: number; wide: number };
export type BeatHandle = { song(data: Uint8Array | null): void; playing(on: boolean): void; refresh(): void; stop(): void };

const TAU = Math.PI * 2;
const notes = ["♪", "♫", "♩", "♬"];
/** Room around the player for the light, in CSS pixels. Balloons need more of it above. */
const ROOM = { top: 230, bottom: 38, side: 120 };
const BARS = 40;

/** Violet, blue and mint, as on the citation chart of the Home page; deeper on the white page so they stay visible. */
const night = [[109, 125, 255], [76, 195, 255], [125, 255, 224]];
const day = [[104, 84, 255], [24, 150, 245], [10, 190, 160]];
const tint = (palette: number[][], place: number, alpha = 1) => {
  // Runs to the end of the palette and back, so moving colours have no seam
  const turn = Math.abs((((place % 1) + 1) % 1) * 2 - 1) * (palette.length - 1);
  const low = Math.min(palette.length - 2, Math.floor(turn));
  const mixed = palette[low].map((value, i) => Math.round(value + (palette[low + 1][i] - value) * (turn - low)));
  return `rgba(${mixed.join(",")},${alpha})`;
};

export function startBeats({ shell, aura, rings, line: curve }: Views, audio: HTMLAudioElement): BeatHandle | null {
  const contexts = [aura, rings, curve].map((canvas) => canvas.getContext("2d"));
  const [out, ring, line] = contexts;
  if (!out || !ring || !line) return null;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const button = shell.querySelector<HTMLElement>(".rm-play");
  const seek = shell.querySelector<HTMLInputElement>(".rm-seek input");

  let data: Uint8Array | null = null;
  let on = false;
  let frame = 0;
  let last = 0;
  let step = -1;
  let pulse = 0;
  let glow = 0;
  /** Falls more slowly than the pulse: the bars sink back gently */
  let swell = 0;
  let shape: number[] = [];
  let ringList: Ring[] = [];
  let inside: Floater[] = [];
  let outside: Floater[] = [];
  let smokeIn: Smoke[] = [];
  let smokeOut: Smoke[] = [];
  let puff = 0;
  const bands = new Float32Array(6);
  const size = { w: 0, h: 0, side: 0, cw: 0, ch: 0, bw: 0, bh: 0, px: 0, py: 0, stage: 0, scale: 1 };
  // Phones move the clock of the sound in jumps: count on from the last jump.
  const heard = { at: 0, since: 0 };

  const fit = (canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, w: number, h: number, scale: number) => {
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    context.setTransform(scale, 0, 0, scale, 0, 0);
  };

  const measure = () => {
    const box = shell.getBoundingClientRect();
    size.scale = Math.min(window.devicePixelRatio || 1, 2);
    size.side = Math.max(0, Math.min(ROOM.side, Math.floor(box.left), Math.floor(document.documentElement.clientWidth - box.right)));
    size.w = box.width;
    size.h = box.height;
    // On phones the player is a little wider than the column it stands in
    const base = aura.parentElement?.getBoundingClientRect() ?? box;
    aura.style.left = `${box.left - base.left - size.side}px`;
    aura.style.width = `${box.width + size.side * 2}px`;
    aura.style.top = `${box.top - base.top - ROOM.top}px`;
    aura.style.height = `${box.height + ROOM.top + ROOM.bottom}px`;
    fit(aura, out, box.width + size.side * 2, box.height + ROOM.top + ROOM.bottom, Math.min(size.scale, 1.25));
    const area = rings.getBoundingClientRect();
    size.cw = area.width;
    size.ch = area.height;
    fit(rings, ring, size.cw, size.ch, size.scale);
    if (button) {
      const place = button.getBoundingClientRect();
      size.px = place.left + place.width / 2 - area.left;
      size.py = place.top + place.height / 2 - area.top;
    }
    size.stage = shell.querySelector<HTMLElement>(".rm-stage")?.offsetHeight ?? size.ch * 0.7;
    const bar = curve.getBoundingClientRect();
    size.bw = bar.width;
    size.bh = bar.height;
    fit(curve, line, size.bw, size.bh, size.scale);
    trace();
    draw();
  };

  const value = (tenth: number, band: number) => {
    if (!data) return 0;
    const byte = data[Math.min(tenth * 4, data.length - 4) + (band >> 1)] ?? 0;
    return (band & 1 ? byte & 15 : byte >> 4) / 15;
  };
  const beatAt = (half: number) => {
    const byte = data?.[(half >> 1) * 4 + 3] ?? 0;
    return (half & 1 ? byte & 15 : byte >> 4) / 15;
  };

  const palette = () => (document.documentElement.dataset.theme === "dark" ? night : day);
  const across = (context: CanvasRenderingContext2D, colours: number[][], from: number, to: number, shift: number, alpha = 1) => {
    const gradient = context.createLinearGradient(from, 0, to, 0);
    for (let i = 0; i <= 8; i += 1) gradient.addColorStop(i / 8, tint(colours, 0.5 + (i / 8) * 0.5 + shift, alpha));
    return gradient;
  };

  /** The line of the whole song: its loudness, smoothed into calm hills. */
  const trace = () => {
    const count = Math.max(8, Math.round(size.bw / 7));
    if (!data || data.length < 400) {
      shape = Array.from({ length: count + 1 }, () => 0.2);
      return;
    }
    const tenths = data.length / 4;
    const raw = Array.from({ length: count + 1 }, (_, i) => {
      const from = Math.floor((Math.max(0, i - 0.5) / count) * (tenths - 1));
      const to = Math.max(from + 1, Math.floor((Math.min(count, i + 0.5) / count) * (tenths - 1)));
      const jump = Math.max(1, Math.floor((to - from) / 40));
      let sum = 0;
      let seen = 0;
      for (let k = from; k < to; k += jump) {
        for (let band = 0; band < 6; band += 1) sum += value(k, band);
        seen += 6;
      }
      return sum / seen;
    });
    const calmed = raw.map((_, i) => {
      let sum = 0;
      let weight = 0;
      for (let k = -4; k <= 4; k += 1) {
        const w = Math.exp((-k * k) / 6);
        sum += raw[Math.max(0, Math.min(count, i + k))] * w;
        weight += w;
      }
      return sum / weight;
    });
    const low = Math.min(...calmed);
    const high = Math.max(...calmed);
    shape = calmed.map((level) => (level - low) / Math.max(0.05, high - low));
  };

  const drawLine = (now: number) => {
    const { bw, bh } = size;
    line.clearRect(0, 0, bw, bh);
    if (!seek || !shape.length || bw < 20) return;
    const max = Number(seek.max || 1);
    const share = Math.max(0, Math.min(1, (on && audio.readyState > 2 && !audio.seeking ? audio.currentTime : Number(seek.value)) / max));
    const ready = Math.max(share, (parseFloat(seek.style.getPropertyValue("--ready")) || 0) / 100);
    const pad = 8;
    const wide = bw - pad * 2;
    const base = bh - 9;
    const rise = bh - 22;
    const count = shape.length - 1;
    const at = (u: number) => {
      const spot = Math.max(0, Math.min(count, u * count));
      const i = Math.min(count - 1, Math.floor(spot));
      return base - rise * (shape[i] + (shape[i + 1] - shape[i]) * (spot - i));
    };
    const path = (from: number, to: number) => {
      line.moveTo(pad + from * wide, at(from));
      for (let i = Math.ceil(from * count + 0.01); i < to * count; i += 1) line.lineTo(pad + (i / count) * wide, at(i / count));
      line.lineTo(pad + to * wide, at(to));
    };
    const end = pad + share * wide;
    const height = at(share);
    line.lineJoin = "round";
    line.lineCap = "round";
    // The part still to come
    ([[share, ready, 0.42], [ready, 1, 0.22]] as const).forEach(([from, to, alpha]) => {
      if (to <= from) return;
      line.beginPath();
      path(from, to);
      line.lineWidth = 2;
      line.strokeStyle = `rgba(255,255,255,${alpha})`;
      line.stroke();
    });
    // The part heard: soft colour below, the line above it
    if (share > 0.001) {
      line.beginPath();
      path(0, share);
      line.lineTo(end, bh);
      line.lineTo(pad, bh);
      line.closePath();
      const fill = line.createLinearGradient(0, base - rise, 0, bh);
      fill.addColorStop(0, "rgba(76,195,255,0.4)");
      fill.addColorStop(1, "rgba(109,125,255,0)");
      line.fillStyle = fill;
      line.fill();
      const colour = line.createLinearGradient(pad, 0, end, 0);
      colour.addColorStop(0, "#6d7dff");
      colour.addColorStop(0.55, "#4cc3ff");
      colour.addColorStop(1, "#7dffe0");
      line.beginPath();
      path(0, share);
      line.lineWidth = 3;
      line.strokeStyle = colour;
      line.stroke();
      // White light that runs along the line to the dot
      const head = ((now / 4.2) % 1) * 1.35;
      const tail = 0.24;
      if (glow > 0.01) {
        const from = Math.max(0, head - tail) * share;
        const to = Math.min(1, head) * share;
        if (to > from) {
          const left = pad + (head - tail) * share * wide;
          const right = pad + head * share * wide;
          ([[9, 0.2, "125,255,224"], [4.4, 1, "255,255,255"]] as const).forEach(([width, alpha, rgb]) => {
            const light = line.createLinearGradient(left, 0, Math.max(left + 1, right), 0);
            light.addColorStop(0, `rgba(${rgb},0)`);
            light.addColorStop(0.75, `rgba(${rgb},${alpha * glow})`);
            light.addColorStop(0.92, `rgba(${rgb},${alpha * glow})`);
            light.addColorStop(1, `rgba(${rgb},0)`);
            line.beginPath();
            path(from, to);
            line.lineWidth = width;
            line.strokeStyle = light;
            line.stroke();
          });
        }
        // Small stars that light up as it passes
        for (let i = 1; i < 6; i += 1) {
          const u = i / 6;
          const since = head - u;
          if (since < 0 || since > 0.4) continue;
          const x = pad + u * share * wide;
          const y = at(u * share);
          line.globalAlpha = glow * (1 - since / 0.4);
          const star = line.createRadialGradient(x, y, 0, x, y, 9);
          star.addColorStop(0, "#ffffff");
          star.addColorStop(0.32, "rgba(255,255,255,0.95)");
          star.addColorStop(0.42, "rgba(76,195,255,0.6)");
          star.addColorStop(1, "rgba(76,195,255,0)");
          line.fillStyle = star;
          line.fillRect(x - 9, y - 9, 18, 18);
          line.globalAlpha = 1;
        }
      }
    }
    // The dot where the song is now, brighter on a beat
    const radius = Math.min(16 + pulse * 5, 21);
    const halo = line.createRadialGradient(end, height, 0, end, height, radius);
    halo.addColorStop(0, "rgba(125,255,224,0.85)");
    halo.addColorStop(0.45, "rgba(125,255,224,0.3)");
    halo.addColorStop(1, "rgba(76,195,255,0)");
    line.fillStyle = halo;
    line.globalAlpha = 0.6 + pulse * 0.4;
    line.fillRect(end - radius, height - radius, radius * 2, radius * 2);
    line.globalAlpha = 1;
    line.fillStyle = "#7dffe0";
    line.beginPath();
    line.arc(end, height, 6.5, 0, TAU);
    line.fill();
  };

  /** Balloons, notes and soft lights drift upward, sway a little and fade out gradually. */
  const drawFloaters = (context: CanvasRenderingContext2D, list: Floater[], colours: number[][], dt: number, width: number) =>
    list.filter((item) => {
      item.age += dt;
      item.y -= item.rise * dt;
      const u = item.age / item.life;
      const x = item.x + Math.sin(item.age * 1.1 + item.phase) * item.sway;
      const edge = Math.min(x, width - x, item.y);
      if (u >= 1 || edge < 2) return false;
      context.globalAlpha = Math.max(0, Math.min(1, item.age * 1.6) * (1 - u) ** 1.25 * Math.min(1, edge / 46)) * 0.92;
      const { size: s } = item;
      context.save();
      context.translate(x, item.y);
      context.rotate(Math.cos(item.age * 1.1 + item.phase) * 0.16);
      if (item.note) {
        const ink = context.createLinearGradient(-s / 2, s / 2, s / 2, -s / 2);
        ink.addColorStop(0, tint(colours, item.tone));
        ink.addColorStop(1, tint(colours, item.tone + 0.3));
        context.font = `${s * 1.5}px "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", sans-serif`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = ink;
        context.fillText(item.note, 0, 0);
      } else {
        const skin = context.createLinearGradient(-s * 0.7, -s * 0.8, s * 0.6, s);
        skin.addColorStop(0, tint(colours, item.tone + 0.28, 0.95));
        skin.addColorStop(1, tint(colours, item.tone, 0.8));
        context.strokeStyle = tint(colours, item.tone, 0.7);
        context.lineWidth = 1.1;
        context.beginPath();
        context.moveTo(0, s * 1.12);
        const bend = Math.sin(item.age * 2 + item.phase) * s * 0.3;
        context.bezierCurveTo(bend, s * 1.6, -bend, s * 2, bend * 0.6, s * 2.5);
        context.stroke();
        context.fillStyle = skin;
        context.beginPath();
        context.moveTo(0, s * 1.02);
        context.bezierCurveTo(-s * 0.5, s * 0.85, -s * 0.86, s * 0.3, -s * 0.86, -s * 0.16);
        context.bezierCurveTo(-s * 0.86, -s * 0.68, -s * 0.48, -s, 0, -s);
        context.bezierCurveTo(s * 0.48, -s, s * 0.86, -s * 0.68, s * 0.86, -s * 0.16);
        context.bezierCurveTo(s * 0.86, s * 0.3, s * 0.5, s * 0.85, 0, s * 1.02);
        context.fill();
        context.beginPath();
        context.moveTo(0, s * 0.96);
        context.lineTo(-s * 0.15, s * 1.18);
        context.lineTo(s * 0.15, s * 1.18);
        context.fill();
        context.fillStyle = "rgba(255,255,255,0.6)";
        context.beginPath();
        context.ellipse(-s * 0.36, -s * 0.46, s * 0.13, s * 0.25, 0.5, 0, TAU);
        context.fill();
      }
      context.restore();
      return true;
    });

  /** राम राम turning into smoke, in steps. Each step is worked out once, when it is first needed, and then reused. */
  const plume = { w: 420, h: 250, steps: 18 };
  const steps = new Map<string, HTMLCanvasElement>();
  let letters: Float32Array | null = null;
  const spread = (source: Float32Array, radius: number) => {
    const { w, h } = plume;
    let from = source;
    if (radius < 1) return from;
    for (let pass = 0; pass < 4; pass += 1) {
      const flat = pass % 2 === 0;
      const to = new Float32Array(from.length);
      const [lines, length, along, next] = flat ? [h, w, 1, w] : [w, h, w, 1];
      for (let a = 0; a < lines; a += 1) {
        let sum = 0;
        for (let k = 0; k < Math.min(radius, length); k += 1) sum += from[a * next + k * along];
        for (let k = 0; k < length; k += 1) {
          if (k + radius < length) sum += from[a * next + (k + radius) * along];
          if (k - radius - 1 >= 0) sum -= from[a * next + (k - radius - 1) * along];
          to[a * next + k * along] = sum / (radius * 2 + 1);
        }
      }
      from = to;
    }
    return from;
  };
  const smokeStep = (kind: "pale" | "deep", step: number) => {
    const key = `${kind}${step}`;
    const kept = steps.get(key);
    if (kept) return kept;
    const { w, h } = plume;
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const pen = canvas.getContext("2d");
    if (!pen) return null;
    if (!letters) {
      pen.font = '78px "Tiro Devanagari Hindi", "Noto Serif Devanagari", "Nirmala UI", "Kohinoor Devanagari", serif';
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillText("राम राम", w / 2, h * 0.62);
      const drawn = pen.getImageData(0, 0, w, h).data;
      letters = Float32Array.from({ length: w * h }, (_, i) => drawn[i * 4 + 3]);
      pen.clearRect(0, 0, w, h);
    }
    const u = step / (plume.steps - 1);
    const mist = spread(letters, Math.round(u ** 1.2 * 8));
    const image = pen.createImageData(w, h);
    const tones = (kind === "pale" ? [[222, 226, 255], [255, 255, 255], [214, 255, 246]] : [[104, 84, 255], [24, 150, 245], [10, 190, 160]]);
    const flow = u ** 1.4 * 30;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        // Curling air: the upper part is carried furthest
        const lift = 1.25 - (y / h) * 0.6;
        const sx = x + flow * lift * (Math.sin(y * 0.034 + u * 3.1) * 0.75 + Math.sin(y * 0.071 - u * 4 + x * 0.017) * 0.42);
        const sy = y + flow * lift * (Math.sin(x * 0.031 + u * 2.6) * 0.45 + Math.sin(x * 0.067 + y * 0.03 - u * 3) * 0.3 + 0.55);
        if (sx < 0 || sy < 0 || sx >= w - 1 || sy >= h - 1) continue;
        const cx = Math.floor(sx);
        const cy = Math.floor(sy);
        const fx = sx - cx;
        const fy = sy - cy;
        const k = cy * w + cx;
        const alpha = (mist[k] * (1 - fx) + mist[k + 1] * fx) * (1 - fy) + (mist[k + w] * (1 - fx) + mist[k + w + 1] * fx) * fy;
        if (alpha < 0.5) continue;
        // Thin patches open in the cloud as it goes
        const thin = 0.5 + 0.5 * Math.sin(x * 0.045 + Math.sin(y * 0.05) * 2 + u * 2) * Math.sin(y * 0.062 - x * 0.021 + u);
        const tone = (x / w) * 1.999;
        const low = Math.floor(tone);
        const at = (y * w + x) * 4;
        for (let c = 0; c < 3; c += 1) image.data[at + c] = tones[low][c] + (tones[low + 1][c] - tones[low][c]) * (tone - low);
        image.data[at + 3] = Math.min(255, alpha * (1 + u * 1.1) * (1 - u * 0.75 * thin));
      }
    }
    pen.putImageData(image, 0, 0);
    steps.set(key, canvas);
    return canvas;
  };
  document.fonts
    ?.load('78px "Tiro Devanagari Hindi"', "राम")
    .then(() => {
      letters = null;
      steps.clear();
    })
    .catch(() => undefined);

  /** राम राम rises, widens, wavers and dissolves like smoke. */
  const drawSmoke = (context: CanvasRenderingContext2D, list: Smoke[], kind: "pale" | "deep", strength: number, dt: number, width: number) => {
    return list.filter((item) => {
      item.age += dt;
      const u = item.age / item.life;
      if (u >= 1) return false;
      item.y -= item.rise * (1 - u * 0.35) * dt;
      if (item.y < 0) return false;
      const w = item.wide * (1.25 + u * 0.75);
      const h = (w * plume.h) / plume.w;
      const x = Math.max(w * 0.34, Math.min(width - w * 0.34, item.x + Math.sin(item.age * 0.8 + item.phase) * 12 * u));
      const shown = strength * Math.min(1, item.age * 1.5) * (1 - u) ** 1.1 * Math.min(1, item.y / 60);
      const stage = Math.min(plume.steps - 1.001, u * 1.12 * (plume.steps - 1));
      const near = Math.floor(stage);
      ([[near, 1 - (stage - near)], [near + 1, stage - near]] as const).forEach(([step, part]) => {
        const picture = part > 0.02 && smokeStep(kind, step);
        if (!picture) return;
        context.globalAlpha = Math.max(0, shown * part);
        context.drawImage(picture, x - w / 2, item.y - h * 0.62, w, h);
      });
      return true;
    });
  };

  const drawRings = (now: number, dt: number) => {
    ring.clearRect(0, 0, size.cw, size.ch);
    ringList = ringList.filter((item) => (item.age += dt) < 3.4);
    if (!ringList.length && !inside.length && !smokeIn.length && glow < 0.01) return;
    const far = Math.max(size.cw * 0.42, size.ch * 0.5);
    ringList.forEach(({ age, power }) => {
      // Each ring opens and rises like a bubble while it fades
      const u = age / 3.4;
      const open = 1 - (1 - u) ** 2;
      const radius = 31 + (far - 31) * open;
      const y = size.py - u * u * size.ch * 0.3;
      ring.strokeStyle = across(ring, night, size.px - radius, size.px + radius, now * 0.05);
      ring.globalAlpha = (1 - u) ** 2 * (0.22 + power * 0.3);
      ring.lineWidth = 2 + power * 6 * (1 - u);
      ring.beginPath();
      ring.arc(size.px, y, radius, 0, TAU);
      ring.stroke();
      ring.globalAlpha *= 1.5;
      ring.lineWidth = 1.2;
      ring.stroke();
    });
    // Rays of the six pitch bands around the play button
    const count = 48;
    ring.lineCap = "round";
    ring.lineWidth = 2.4;
    ring.strokeStyle = across(ring, night, size.px - 50, size.px + 50, now * 0.08);
    ring.globalAlpha = glow * 0.95;
    ring.beginPath();
    for (let i = 0; i < count; i += 1) {
      const fold = Math.abs(((i / count) * 2 + 1) % 2 - 1) * 5.99;
      const level = bands[Math.floor(fold)];
      const angle = (i / count) * TAU + Math.PI / 2;
      const from = 34 + pulse * 3;
      const to = from + 1 + level * level * 13 + swell * 5 * (i % 2);
      ring.moveTo(size.px + Math.cos(angle) * from, size.py + Math.sin(angle) * from);
      ring.lineTo(size.px + Math.cos(angle) * to, size.py + Math.sin(angle) * to);
    }
    ring.stroke();
    inside = drawFloaters(ring, inside, night, dt, size.cw);
    smokeIn = drawSmoke(ring, smokeIn, "pale", 0.62, dt, size.cw);
    ring.globalAlpha = 1;
  };

  const drawAura = (now: number, dt: number) => {
    const full = size.w + size.side * 2;
    out.clearRect(0, 0, full, size.h + ROOM.top + ROOM.bottom);
    if (glow < 0.01 && !outside.length && !smokeOut.length) return;
    const colours = palette();
    const left = size.side;
    const top = ROOM.top;
    const right = left + size.w;
    const bottom = top + size.h;
    // Bars that stand on every edge of the player: low notes in the middle, high notes at the corners
    const gap = size.w < 600 ? 7 : 10;
    const edges: [number, number, number, number, number][] = [
      [left, top, size.w, 0, BARS],
      [left, bottom, size.w, 0, ROOM.bottom - 6],
      [left, top, 0, size.h, Math.min(size.side - 2, 60)],
      [right, top, 0, size.h, Math.min(size.side - 2, 60)],
    ];
    out.lineCap = "round";
    out.lineWidth = gap * 0.42;
    out.strokeStyle = across(out, colours, 0, full, now * 0.05);
    out.globalAlpha = glow * (0.75 + swell * 0.25);
    out.beginPath();
    edges.forEach(([x, y, w, h, room], edge) => {
      if (room < 4) return;
      const sign = edge % 2 ? 1 : -1;
      const flat = w > 0;
      const total = flat ? w : h;
      const count = Math.floor((total - 40) / gap);
      const offset = (total - count * gap) / 2;
      for (let i = 0; i <= count; i += 1) {
        const u = Math.abs((i / count) * 2 - 1);
        const spot = u * 5;
        const low = Math.floor(spot);
        const level = bands[low] + (bands[Math.min(5, low + 1)] - bands[low]) * (spot - low);
        const wave = 0.62 + 0.38 * Math.sin(i * 1.7 + now * 2.4 + edge) * Math.sin(i * 0.43 - now * 1.3);
        const tall = Math.min(room, room * (level * level * 0.72 * wave + swell * 0.5 * (0.35 + 0.65 * wave)));
        if (tall < 1.5) continue;
        const along = offset + i * gap;
        if (flat) {
          out.moveTo(x + along, y - sign * 4);
          out.lineTo(x + along, y + sign * tall);
        } else {
          out.moveTo(x - sign * 4, y + along);
          out.lineTo(x + sign * tall, y + along);
        }
      }
    });
    out.stroke();
    outside = drawFloaters(out, outside, colours, dt, full);
    smokeOut = drawSmoke(out, smokeOut, colours === night ? "pale" : "deep", colours === night ? 0.5 : 0.6, dt, full);
    out.globalAlpha = 1;
  };

  /** One breath of राम राम: over the picture, and in turn above or beside the player. */
  const breathe = (power: number, now: number) => {
    if (now - puff < 0.42) return;
    puff = now;
    const phase = Math.random() * TAU;
    const wide = Math.max(92, Math.min(190, size.cw * 0.17)) * (0.85 + power * 0.3);
    // It starts above the captions, so they stay easy to read. Spread over the width without landing on the one before
    const last = smokeIn.length ? smokeIn[smokeIn.length - 1].x / size.cw : 0.2;
    const place = (last + 0.28 + Math.random() * 0.3) % 1;
    smokeIn.push({ x: size.cw * (0.1 + place * 0.8), y: size.stage * 0.68, rise: size.stage * 0.13, phase, age: 0, life: 5.2, wide });
    if (smokeOut.length > 6 || Math.random() < 0.35) return;
    if (size.side > 90 && Math.random() < 0.65) {
      const way = Math.random() < 0.5 ? 0 : 1;
      smokeOut.push({ x: way ? size.side + size.w + size.side * 0.55 : size.side * 0.45, y: ROOM.top + size.h * (0.3 + Math.random() * 0.6), rise: 48, phase, age: 0, life: 5.2, wide: 82 });
    } else {
      smokeOut.push({ x: size.side + size.w * (0.12 + Math.random() * 0.76), y: ROOM.top - 6, rise: 32, phase, age: 0, life: 4.8, wide: wide * 0.85 });
    }
  };

  const release = (power: number) => {
    const wide = size.side > 40;
    const make = (x: number, y: number, rise: number, life: number): Floater => ({
      x,
      y,
      rise: rise * (0.8 + Math.random() * 0.5),
      sway: 5 + Math.random() * 10,
      phase: Math.random() * TAU,
      age: 0,
      life: life * (0.8 + Math.random() * 0.4),
      size: 8 + Math.random() * 6 + power * 4,
      tone: Math.random(),
      note: Math.random() < 0.42 ? notes[Math.floor(Math.random() * notes.length)] : undefined,
    });
    // From the play button, up over the picture
    if (inside.length < 10) {
      const amount = power > 0.75 ? 2 : 1;
      for (let i = 0; i < amount; i += 1) {
        inside.push(make(size.px + (Math.random() - 0.5) * size.cw * 0.8, size.ch - 150 - Math.random() * 50, size.ch * 0.085, 6));
      }
    }
    // From the edges of the player
    const amount = Math.round(1 + power * 2);
    for (let i = 0; i < amount && outside.length < (wide ? 34 : 14); i += 1) {
      const side = wide && Math.random() < 0.6;
      const way = Math.random() < 0.5 ? 0 : 1;
      outside.push(
        side
          ? make(size.side + way * size.w + (way ? 1 : -1) * (24 + Math.random() * (size.side - 64)), ROOM.top + size.h * (0.25 + Math.random() * 0.7), 46, 6.5)
          : make(size.side + size.w * (0.04 + Math.random() * 0.92), ROOM.top + 14, 34, 5.5),
      );
    }
  };

  const listen = (now: number, dt: number) => {
    const at = audio.currentTime;
    if (at !== heard.at) {
      heard.at = at;
      heard.since = now;
    }
    const time = at + Math.min(0.3, now - heard.since) * audio.playbackRate;
    const live = on && data !== null && audio.readyState > 2;
    glow += ((on ? 1 : 0) - glow) * Math.min(1, dt * 5);
    const tenth = Math.max(0, Math.floor(time * 10));
    for (let band = 0; band < 6; band += 1) {
      const goal = live ? value(tenth, band) : 0;
      bands[band] += (goal - bands[band]) * Math.min(1, dt * (goal > bands[band] ? 16 : 3));
    }
    pulse *= Math.exp(-dt * 4.5);
    swell *= Math.exp(-dt * 1.7);
    const half = Math.floor(time * 20);
    if (live && half > step && half - step < 8) {
      let power = 0;
      for (let k = step + 1; k <= half; k += 1) power = Math.max(power, beatAt(k));
      if (power) {
        pulse = Math.max(pulse, power);
        swell = Math.max(swell, power);
        if (power > 0.42 && ringList.every(({ age }) => age > 0.9)) ringList.push({ age: 0, power });
        if (power > 0.55) release(power);
        breathe(power, now);
      }
    }
    if (half > step || half < step - 8) step = half;
  };

  const draw = (now = last, dt = 0) => {
    drawLine(now);
    drawRings(now, dt);
    if (!document.fullscreenElement) drawAura(now, dt);
    button?.style.setProperty("--beat", (glow * pulse).toFixed(3));
  };

  const run = (stamp: number) => {
    const now = stamp / 1000;
    const dt = Math.min(0.1, Math.max(0, now - last));
    last = now;
    listen(now, dt);
    draw(now, dt);
    if (on || glow > 0.01 || inside.length || outside.length || smokeIn.length || smokeOut.length) frame = requestAnimationFrame(run);
    else {
      frame = 0;
      glow = 0;
      ringList = [];
      draw(now, 0);
    }
  };
  const wake = () => {
    if (frame || calm.matches) return;
    last = performance.now() / 1000;
    frame = requestAnimationFrame(run);
  };

  const watch = new ResizeObserver(measure);
  watch.observe(shell);
  watch.observe(document.documentElement);

  return {
    song(next) {
      data = next;
      step = -1;
      trace();
      if (!frame) draw();
    },
    playing(next) {
      on = next;
      if (next) wake();
    },
    refresh() {
      if (!frame) draw();
    },
    stop() {
      cancelAnimationFrame(frame);
      watch.disconnect();
    },
  };
}
