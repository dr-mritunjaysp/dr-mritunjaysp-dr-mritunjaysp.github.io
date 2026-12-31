import { hues } from "./data";
import { font, type Drawing, type Live } from "./stage";

const WEEK = 7 * 86_400_000;

/** Every call is a dot that falls into the month in which it closes. */
export function months(live: { current: Live }, calm: boolean): Drawing {
  const edge = (width: number) => (width < 600 ? 2 : 14);
  let wide = 1;
  return {
    height: (width) => (width < 600 ? 360 : 380),
    tap(x) {
      const group = live.current.groups[Math.min(11, Math.max(0, Math.floor((x - edge(wide)) / ((wide - edge(wide) * 2) / 12))))];
      if (group) live.current.pick(group.id);
    },
    draw(pen, width, height, time) {
      wide = width;
      const { groups, picked, now } = live.current;
      const small = width < 600;
      const pad = edge(width);
      const room = (width - pad * 2) / 12;
      const [base, top] = [height - 34, 44];
      const most = Math.max(1, ...groups.map((group) => group.calls.length));
      let [size, across] = [14, 1];
      for (; size > 3; size -= 0.25) {
        across = Math.floor((room - 6) / size);
        if (across > 0 && Math.ceil(most / across) * size <= base - top) break;
      }
      const sweep = (time / 420) % 26;
      pen.textAlign = "center";
      groups.forEach((group, place) => {
        const middle = pad + (place + 0.5) * room;
        const on = group.id === picked;
        if (on) { pen.fillStyle = "#ffffff14"; pen.beginPath(); pen.roundRect(middle - room / 2 + 1, 4, room - 2, height - 8, 8); pen.fill(); }
        let [landed, high] = [0, 0];
        group.calls.forEach((call, turn) => {
          const row = Math.floor(turn / across);
          const part = Math.min(1, (time - place * 110 - turn * 16) / 800);
          if (part <= 0) return;
          const rest = base - size * (row + 0.5);
          // The last quarter of the way is a small bounce.
          const fall = part < 0.75 ? (part / 0.75) ** 2 : 1 - Math.sin(((part - 0.75) / 0.25) * Math.PI) * 0.05;
          const x = middle + ((turn % across) - (across - 1) / 2) * size;
          const y = -10 + (rest + 10) * fall;
          const dot = (r: number) => { pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill(); };
          pen.fillStyle = hues[call.kind];
          dot(size / 2 - 0.7);
          if (part < 1) return;
          landed += 1;
          high = Math.max(high, row + 1);
          const soon = Date.parse(call.ends!) - now < WEEK;
          const shine = calm ? (soon ? 1 : 0) : soon ? 0.35 + 0.65 * Math.abs(Math.sin(time / 380 + turn)) : 0.25 * Math.max(0, 1 - Math.abs(sweep - place - row * 0.05) * 1.1);
          if (!shine) return;
          pen.globalAlpha = shine;
          pen.fillStyle = "#fff";
          dot((size / 2 - 0.7) * (soon ? 0.5 : 1));
          pen.globalAlpha = 1;
        });
        pen.fillStyle = "#fff";
        pen.font = font(700, small ? 13 : 16);
        if (landed) pen.fillText(String(landed), middle, base - high * size - 8);
        pen.fillStyle = on ? "#fff" : "#c9d5f2";
        pen.font = font(600, small ? 12 : 14);
        pen.fillText(group.short, middle, height - 12);
      });
      pen.fillStyle = "#8fa6d8";
      pen.fillRect(pad, base + 1, width - pad * 2, 1);
    },
  };
}
