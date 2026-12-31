/** राम that rises and dissolves like smoke, for the player and for the whole page. */
export type Smoke = { x: number; y: number; rise: number; phase: number; age: number; life: number; wide: number };
export type SmokeKind = "pale" | "deep" | "white";

/** The last beat of the music, set by the player; the names on the page follow it. */
export const beat = { power: 0, at: 0 };

/** राम turning into smoke, in steps. Each step is worked out once, when it is first needed, and then reused. */
const plume = { w: 260, h: 250, steps: 18 };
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
export const smokeStep = (kind: SmokeKind, step: number) => {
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
    pen.fillText("राम", w / 2, h * 0.62);
    const drawn = pen.getImageData(0, 0, w, h).data;
    letters = Float32Array.from({ length: w * h }, (_, i) => drawn[i * 4 + 3]);
    pen.clearRect(0, 0, w, h);
  }
  const u = step / (plume.steps - 1);
  const mist = spread(letters, Math.round(u ** 1.2 * 8));
  const image = pen.createImageData(w, h);
  const tones = (kind === "white" ? [[255, 255, 255], [255, 255, 255], [255, 255, 255]] : kind === "pale" ? [[222, 226, 255], [255, 255, 255], [214, 255, 246]] : [[104, 84, 255], [24, 150, 245], [10, 190, 160]]);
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

const renew = () => {
  letters = null;
  steps.clear();
};
if (typeof document !== "undefined") {
  document.fonts
    ?.load('78px "Tiro Devanagari Hindi"', "राम")
    .then(renew)
    .catch(() => undefined);
}

/** Draws one name; u runs from 0 (just written) to 1 (gone). */
export const drawName = (context: CanvasRenderingContext2D, kind: SmokeKind, x: number, y: number, wide: number, u: number, strength: number) => {
  const h = (wide * plume.h) / plume.w;
  const stage = Math.max(0, Math.min(plume.steps - 1.001, u * (plume.steps - 1)));
  const near = Math.floor(stage);
  ([[near, 1 - (stage - near)], [near + 1, stage - near]] as const).forEach(([step, part]) => {
    const picture = part > 0.02 && smokeStep(kind, step);
    if (!picture) return;
    context.globalAlpha = Math.max(0, Math.min(1, strength * part));
    context.drawImage(picture, x - wide / 2, y - h * 0.62, wide, h);
  });
};

/** Moves and draws a list of names, and returns those still in the air. */
export const drawSmoke = (context: CanvasRenderingContext2D, list: Smoke[], kind: SmokeKind, strength: number, dt: number, width: number) =>
  list.filter((item) => {
    item.age += dt;
    const u = item.age / item.life;
    if (u >= 1) return false;
    item.y -= item.rise * (1 - u * 0.35) * dt;
    if (item.y < 0) return false;
    const w = item.wide * (1.25 + u * 0.75);
    const x = Math.max(w * 0.34, Math.min(width - w * 0.34, item.x + Math.sin(item.age * 0.8 + item.phase) * 12 * u));
    drawName(context, kind, x, item.y, w, u * 1.12, strength * Math.min(1, item.age * 1.5) * (1 - u) ** 1.1 * Math.min(1, item.y / 60));
    return true;
  });
