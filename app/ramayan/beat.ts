/** Animation that follows the music: lightning on the progress bar, and light, rings and notes that leave the player on each beat.
 *  The beats were measured beforehand and come with the song, so the sound itself stays untouched and phones keep playing when locked.
 *  A file holds 4 bytes for each tenth of a second: loudness of six pitch bands (4 bits each), then the beat in each half of it. */

type Views = { shell: HTMLElement; aura: HTMLCanvasElement; rings: HTMLCanvasElement; bolt: HTMLCanvasElement };
type Ring = { age: number; power: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; note?: string; turn: number };
export type BeatHandle = { song(data: Uint8Array | null): void; playing(on: boolean): void; stop(): void };

const TAU = Math.PI * 2;
const notes = ["♪", "♫", "♩", "♬"];
/** Room around the player for the light, in CSS pixels */
const ROOM = { top: 46, bottom: 38, side: 120 };

export function startBeats({ shell, aura, rings, bolt }: Views, audio: HTMLAudioElement): BeatHandle | null {
  const contexts = [aura, rings, bolt].map((canvas) => canvas.getContext("2d"));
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
  let boltAge = 1;
  let paths: number[][][] = [];
  let ringList: Ring[] = [];
  let sparks: Spark[] = [];
  const bands = new Float32Array(6);
  const size = { w: 0, h: 0, side: 0, cw: 0, ch: 0, bw: 0, bh: 0, px: 0, py: 0, scale: 1 };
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
    fit(aura, out, box.width + size.side * 2, box.height + ROOM.top + ROOM.bottom, Math.min(size.scale, 1.5));
    const area = rings.getBoundingClientRect();
    size.cw = area.width;
    size.ch = area.height;
    fit(rings, ring, size.cw, size.ch, size.scale);
    if (button) {
      const place = button.getBoundingClientRect();
      size.px = place.left + place.width / 2 - area.left;
      size.py = place.top + place.height / 2 - area.top;
    }
    const bar = bolt.getBoundingClientRect();
    size.bw = bar.width;
    size.bh = bar.height;
    fit(bolt, line, size.bw, size.bh, size.scale);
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

  /** One jagged path from the start of the bar to the thumb. */
  const strike = (length: number, reach: number) => {
    const points: number[][] = [];
    const count = Math.max(2, Math.round(length / 11));
    let y = 0;
    for (let i = 0; i <= count; i += 1) {
      const u = i / count;
      const ends = Math.min(1, u * count * 0.35, (1 - u) * count * 0.35);
      y = y * 0.35 + (Math.random() * 2 - 1) * reach;
      // Bend softly before the edge of the canvas, so the tips are never cut
      const room = size.bh / 2 - 6;
      points.push([u * length + (i && i < count ? (Math.random() - 0.5) * 8 : 0), room * Math.tanh((y * ends) / room)]);
    }
    return points;
  };

  const trace = (context: CanvasRenderingContext2D, points: number[][], x: number, y: number) => {
    context.beginPath();
    points.forEach(([px, py], i) => (i ? context.lineTo(x + px, y + py) : context.moveTo(x + px, y + py)));
  };

  const drawBolt = (now: number, dt: number) => {
    line.clearRect(0, 0, size.bw, size.bh);
    if (glow < 0.01 || !seek) return;
    const share = Number(seek.value) / Number(seek.max || 1);
    const start = 1;
    const end = 8 + share * (size.bw - 16);
    const length = end - start;
    const mid = size.bh / 2;
    if (length < 4) return;
    boltAge += dt;
    if (boltAge > 0.07 || !paths.length) {
      boltAge = 0;
      const reach = 5 + pulse * 13;
      paths = [strike(length, reach), strike(length, reach * 1.25)];
      // Forks that leave the bar, more of them on a strong beat
      const forks = Math.round((length / 220) * (0.6 + pulse * 3));
      for (let i = 0; i < forks; i += 1) {
        const from = paths[0][Math.floor(Math.random() * paths[0].length)];
        const way = Math.random() < 0.5 ? -1 : 1;
        const fork = [from];
        for (let k = 1; k < 4; k += 1) fork.push([from[0] + k * (5 + Math.random() * 7), Math.max(4 - mid, Math.min(mid - 4, from[1] + way * k * (2 + Math.random() * 4)))]);
        paths.push(fork.filter(([x]) => x < length));
      }
    }
    line.globalCompositeOperation = "lighter";
    line.lineJoin = "round";
    line.lineCap = "round";
    paths.forEach((points, i) => {
      const colours = i === 1 ? ["#3f7bff", "#6fb8ff", "#d8ecff"] : i ? ["#6a5cff", "#9fc8ff", "#ffffff"] : ["#ff8a1f", "#ffc65c", "#fffbe8"];
      const thick = i > 1 ? 0.6 : 1;
      trace(line, points, start, mid);
      ([[9, 0.16], [3.6, 0.42], [1.3, 0.95]] as const).forEach(([width, alpha], layer) => {
        line.lineWidth = width * thick * (1 + pulse * 0.35);
        line.globalAlpha = glow * alpha * (i > 1 ? 0.75 : 1);
        line.strokeStyle = colours[layer];
        line.stroke();
      });
    });
    // A charge that keeps running to the thumb
    for (let i = 0; i < 2; i += 1) {
      const u = (now * 0.55 + i * 0.5) % 1;
      const x = start + u * length;
      const wide = Math.min(46, length * 0.4);
      const light = line.createLinearGradient(x - wide, 0, x, 0);
      light.addColorStop(0, "rgba(255,255,255,0)");
      light.addColorStop(1, "rgba(255,255,255,0.95)");
      line.globalAlpha = glow * Math.min(1, (1 - u) * 6);
      line.fillStyle = light;
      line.fillRect(Math.max(start, x - wide), mid - 2, Math.min(wide, x - start), 4);
    }
    // Charged light around the thumb
    const radius = Math.min(mid, 15 + pulse * 11);
    const ball = line.createRadialGradient(end, mid, 0, end, mid, radius);
    ball.addColorStop(0, "rgba(255,255,255,0.95)");
    ball.addColorStop(0.4, "rgba(150,205,255,0.6)");
    ball.addColorStop(1, "rgba(90,130,255,0)");
    line.globalAlpha = glow * (0.6 + pulse * 0.4);
    line.fillStyle = ball;
    line.fillRect(end - radius, mid - radius, radius * 2, radius * 2);
    line.globalAlpha = 1;
    line.globalCompositeOperation = "source-over";
  };

  const drawRings = (dt: number) => {
    ring.clearRect(0, 0, size.cw, size.ch);
    ringList = ringList.filter((item) => (item.age += dt) < 1.5);
    if (!ringList.length && glow < 0.01) return;
    const far = Math.max(size.cw * 0.55, size.ch * 0.8);
    ring.globalCompositeOperation = "lighter";
    ringList.forEach(({ age, power }) => {
      const u = age / 1.5;
      const radius = 31 + (far - 31) * (1 - (1 - u) ** 1.8);
      ring.globalAlpha = glow * (1 - u) ** 2 * (0.25 + power * 0.5);
      ring.lineWidth = 2 + power * 7 * (1 - u);
      ring.strokeStyle = "#f39a2b";
      ring.beginPath();
      ring.arc(size.px, size.py, radius, 0, TAU);
      ring.stroke();
      ring.lineWidth = 1.2;
      ring.strokeStyle = "#ffe9bd";
      ring.stroke();
    });
    // Rays of the six pitch bands around the play button
    const count = 48;
    ring.lineCap = "round";
    ring.lineWidth = 2.4;
    ring.strokeStyle = "#ffc65c";
    ring.globalAlpha = glow * 0.85;
    ring.beginPath();
    for (let i = 0; i < count; i += 1) {
      const fold = Math.abs(((i / count) * 2 + 1) % 2 - 1) * 5.99;
      const level = bands[Math.floor(fold)];
      const angle = (i / count) * TAU + Math.PI / 2;
      const from = 34 + pulse * 3;
      const to = from + 1 + level * level * 13 + pulse * 5 * (i % 2);
      ring.moveTo(size.px + Math.cos(angle) * from, size.py + Math.sin(angle) * from);
      ring.lineTo(size.px + Math.cos(angle) * to, size.py + Math.sin(angle) * to);
    }
    ring.stroke();
    ring.globalAlpha = 1;
    ring.globalCompositeOperation = "source-over";
  };

  const drawAura = (now: number, dt: number) => {
    const full = size.w + size.side * 2;
    out.clearRect(0, 0, full, size.h + ROOM.top + ROOM.bottom);
    if (glow < 0.01 && !sparks.length) return;
    const left = size.side;
    const top = ROOM.top;
    const right = left + size.w;
    const bottom = top + size.h;
    // Bars that stand on every edge of the player: low notes in the middle, high notes at the corners
    const gap = size.w < 600 ? 7 : 10;
    const edges: [number, number, number, number, number][] = [
      [left, top, size.w, 0, ROOM.top - 6],
      [left, bottom, size.w, 0, ROOM.bottom - 6],
      [left, top, 0, size.h, Math.min(size.side - 2, 60)],
      [right, top, 0, size.h, Math.min(size.side - 2, 60)],
    ];
    out.lineCap = "round";
    out.lineWidth = gap * 0.42;
    edges.forEach(([x, y, w, h, room], edge) => {
      if (room < 4) return;
      const sign = edge % 2 ? 1 : -1;
      const flat = w > 0;
      const light = flat ? out.createLinearGradient(0, y, 0, y + sign * room) : out.createLinearGradient(x, 0, x + sign * room, 0);
      light.addColorStop(0, "rgba(243,126,30,0.95)");
      light.addColorStop(0.55, "rgba(255,178,62,0.75)");
      light.addColorStop(1, "rgba(120,150,255,0.15)");
      out.strokeStyle = light;
      out.globalAlpha = glow * (0.72 + pulse * 0.28);
      out.beginPath();
      const total = flat ? w : h;
      const count = Math.floor((total - 40) / gap);
      const offset = (total - count * gap) / 2;
      for (let i = 0; i <= count; i += 1) {
        const u = Math.abs((i / count) * 2 - 1);
        const spot = u * 5;
        const low = Math.floor(spot);
        const level = bands[low] + (bands[Math.min(5, low + 1)] - bands[low]) * (spot - low);
        const wave = 0.62 + 0.38 * Math.sin(i * 1.7 + now * 5 + edge) * Math.sin(i * 0.43 - now * 2.3);
        const tall = Math.min(room, room * (level * level * 0.72 * wave + pulse * 0.6 * (0.6 + 0.4 * wave)));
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
      out.stroke();
    });
    // Notes and sparks thrown out by the beat
    sparks = sparks.filter((item) => (item.age += dt) < item.life);
    sparks.forEach((item) => {
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      const u = item.age / item.life;
      // Fade before the edge of the canvas, so nothing is cut off
      const edge = Math.min(item.x, full - item.x, item.y, size.h + ROOM.top + ROOM.bottom - item.y);
      out.globalAlpha = Math.max(0, Math.min(1, u * 8) * (1 - u) * Math.min(1, edge / 16));
      if (item.note) {
        out.save();
        out.translate(item.x, item.y);
        out.rotate(item.turn * Math.sin(item.age * 3));
        out.font = `${item.size}px "Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols 2", sans-serif`;
        out.textAlign = "center";
        out.textBaseline = "middle";
        out.fillStyle = "#ee8a1c";
        out.fillText(item.note, 0, 0);
        out.restore();
      } else {
        out.fillStyle = "#ffab35";
        out.beginPath();
        out.arc(item.x, item.y, item.size * (1 - u * 0.6), 0, TAU);
        out.fill();
      }
    });
    out.globalAlpha = 1;
  };

  const throwOut = (power: number) => {
    const wide = size.side > 40;
    const amount = Math.round(2 + power * (wide ? 7 : 5));
    for (let i = 0; i < amount && sparks.length < 90; i += 1) {
      const sides = wide && Math.random() < 0.6;
      const way = Math.random() < 0.5 ? -1 : 1;
      const speed = 28 + Math.random() * 50 * (0.5 + power);
      const note = Math.random() < 0.34 ? notes[Math.floor(Math.random() * notes.length)] : undefined;
      sparks.push({
        x: sides ? size.side + (way > 0 ? size.w : 0) : size.side + Math.random() * size.w,
        y: sides ? ROOM.top + Math.random() * size.h : ROOM.top + (way > 0 ? size.h : 0),
        vx: sides ? way * speed : (Math.random() - 0.5) * 30,
        vy: sides ? -10 - Math.random() * 26 : way * speed * 0.6,
        age: 0,
        life: 0.9 + Math.random() * 0.9,
        size: note ? 15 + Math.random() * 10 + power * 5 : 1.4 + Math.random() * 2.2,
        note,
        turn: (Math.random() - 0.5) * 0.9,
      });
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
      bands[band] += (goal - bands[band]) * Math.min(1, dt * (goal > bands[band] ? 22 : 8));
    }
    pulse *= Math.exp(-dt * 6.5);
    const half = Math.floor(time * 20);
    if (live && half > step && half - step < 8) {
      let power = 0;
      for (let k = step + 1; k <= half; k += 1) power = Math.max(power, beatAt(k));
      if (power) {
        pulse = Math.max(pulse, power);
        if (power > 0.4) boltAge = 1;
        if (power > 0.42 && ringList.every(({ age }) => age > 0.2)) ringList.push({ age: 0, power });
        if (power > 0.5) throwOut(power);
      }
    }
    if (half > step || half < step - 8) step = half;
  };

  const draw = (now = last, dt = 0) => {
    drawBolt(now, dt);
    drawRings(dt);
    if (!document.fullscreenElement) drawAura(now, dt);
    button?.style.setProperty("--beat", (glow * pulse).toFixed(3));
  };

  const run = (stamp: number) => {
    const now = stamp / 1000;
    const dt = Math.min(0.1, Math.max(0, now - last));
    last = now;
    listen(now, dt);
    draw(now, dt);
    if (on || glow > 0.01 || sparks.length) frame = requestAnimationFrame(run);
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
    },
    playing(next) {
      on = next;
      if (next) wake();
    },
    stop() {
      cancelAnimationFrame(frame);
      watch.disconnect();
    },
  };
}
