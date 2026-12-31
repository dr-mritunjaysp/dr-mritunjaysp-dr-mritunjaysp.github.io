import type { Group } from "./data";

export type Pen = CanvasRenderingContext2D;
export type Drawing = {
  height: (width: number) => number;
  /** `time` counts from the moment the graph was first seen. */
  draw: (pen: Pen, width: number, height: number, time: number) => void;
  tap: (x: number, y: number) => void;
  stop?: () => void;
  /** Turning by hand: the way since the finger or mouse went down. */
  drag?: (x: number, y: number, mouse: boolean, phase: "start" | "move" | "end") => void;
};

export const font = (weight: number, size: number) => `${weight} ${size}px "Fedra Sans Std", "Segoe UI", sans-serif`;
export const ease = (part: number) => 1 - (1 - Math.min(1, Math.max(0, part))) ** 3;

const stars = Array.from({ length: 100 }, (_, place) => [(place * 0.61803) % 1, (place * 0.7548) % 1, (place * 0.5698) % 1]);
function sky(pen: Pen, width: number, height: number, time: number) {
  pen.fillStyle = "#cfe0ff";
  for (const [x, y, own] of stars) {
    pen.globalAlpha = 0.1 + 0.28 * Math.abs(Math.sin(time / 2200 + own * 9));
    pen.fillRect(x * width, y * height, 1 + own, 1 + own);
  }
  pen.globalAlpha = 1;
}

/** Runs a drawing on a canvas, only while it is on the screen. Without motion it draws the finished picture. */
export function play(canvas: HTMLCanvasElement, drawing: Drawing, calm: boolean) {
  const pen = canvas.getContext("2d")!;
  let [width, height, scale, frame, began, last] = [0, 0, 1, 0, 0, 0];
  let seen = false;
  const paint = (time: number) => {
    frame = 0;
    if (!width) return;
    if (!calm && seen) frame = requestAnimationFrame(paint);
    if (!calm && time - last < 24 && began) return;
    last = time;
    began ||= time;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, width, height);
    sky(pen, width, height, calm ? 0 : time);
    drawing.draw(pen, width, height, calm ? 1e6 : time - began);
  };
  const redraw = () => { frame ||= requestAnimationFrame(paint); };
  const fit = new ResizeObserver(() => {
    if (canvas.clientWidth === width) return;
    width = canvas.clientWidth;
    height = drawing.height(width);
    scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    began = began && 1;
    redraw();
  });
  fit.observe(canvas);
  const eye = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) redraw(); }, { threshold: 0.12 });
  eye.observe(canvas);

  let from: { x: number; y: number; moved: boolean } | undefined;
  const down = (event: PointerEvent) => {
    from = { x: event.clientX, y: event.clientY, moved: false };
    canvas.setPointerCapture(event.pointerId);
    drawing.drag?.(0, 0, event.pointerType === "mouse", "start");
  };
  const move = (event: PointerEvent) => {
    if (!from) return;
    const [x, y] = [event.clientX - from.x, event.clientY - from.y];
    from.moved ||= Math.hypot(x, y) > 8;
    drawing.drag?.(x, y, event.pointerType === "mouse", "move");
    redraw();
  };
  const end = (event: PointerEvent) => {
    if (!from) return;
    const tapped = event.type === "pointerup" && !from.moved;
    from = undefined;
    drawing.drag?.(0, 0, false, "end");
    if (!tapped) return;
    const box = canvas.getBoundingClientRect();
    drawing.tap(event.clientX - box.left, event.clientY - box.top);
    redraw();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  const stop = () => {
    drawing.stop?.();
    cancelAnimationFrame(frame);
    fit.disconnect();
    eye.disconnect();
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", end);
    canvas.removeEventListener("pointercancel", end);
  };
  return { redraw, stop };
}

/** What a drawing reads on every frame, kept up to date by the page. */
export type Live = { groups: Group[]; picked?: string; now: number; pick: (id: string) => void; visit: (id: string) => void };
