"use client";

import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SaveButton } from "./CallCard";
import { icons } from "./icons";
import { leafDay, sections, type Call, type Kind } from "./model";
import { across, chart, ticks, type Field, type Star } from "./sky";

const inks: Record<Kind, string> = { issues: "130,182,255", conferences: "200,168,255", openings: "110,220,232", funding: "255,184,112" };
const kinds = sections.map((item) => item.kind);

/** One glowing star for each colour, painted once and stamped many times. */
function stamp(ink: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const pen = canvas.getContext("2d")!;
  const glow = pen.createRadialGradient(48, 48, 0, 48, 48, 48);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.16, "rgba(255,255,255,.95)");
  glow.addColorStop(0.27, `rgba(${ink},.85)`);
  glow.addColorStop(0.48, `rgba(${ink},.14)`);
  glow.addColorStop(1, `rgba(${ink},0)`);
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 96, 96);
  return canvas;
}

function Countdown({ ends }: { ends: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(clock);
  }, []);
  const left = Math.max(0, Math.floor((Date.parse(ends) - now) / 1000));
  const parts = [[Math.floor(left / 86_400), "days"], [Math.floor(left / 3600) % 24, "hours"], [Math.floor(left / 60) % 60, "min"], [left % 60, "sec"]] as const;
  return (
    <p className="rc-countdown" aria-hidden="true">
      {parts.map(([value, name]) => <span key={name}><b>{String(value).padStart(2, "0")}</b>{name}</span>)}
    </p>
  );
}

/** Every open call as a star. Pointing at one, or the arrows, shows it beside the sky. */
export function Sky({ calls, lit, now }: { calls: Call[]; lit?: Set<string>; now: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [picked, setPicked] = useState<string>();
  const [touched, setTouched] = useState(false);
  // The places need no change every minute, only when the list or the window does.
  const day = Math.floor(now / 3_600_000) * 3_600_000;
  const field: Field | undefined = useMemo(
    () => (size.width ? chart(calls, kinds, Math.max(day, now - 3_600_000), size.width, size.height) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calls, day, size],
  );
  const order = useMemo(() => {
    const list = (field?.stars ?? []).filter((star) => !lit || lit.has(star.call.id)).map((star) => star.call);
    return list.sort((a, b) => Date.parse(a.ends!) - Date.parse(b.ends!));
  }, [field, lit]);
  const at = Math.max(0, order.findIndex((call) => call.id === picked));
  const call = order[at];
  const live = useRef({ field, lit, focus: call?.id });
  const redraw = useRef<() => void>(() => undefined);

  useEffect(() => {
    live.current = { field, lit, focus: call?.id };
    redraw.current();
  }, [field, lit, call?.id]);

  useEffect(() => {
    const box = canvas.current!.parentElement!;
    const watch = new ResizeObserver(() => setSize((old) => (old.width === box.clientWidth && old.height === box.clientHeight ? old : { width: box.clientWidth, height: box.clientHeight })));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // Until someone touches the sky, it walks through the calls that close first.
  useEffect(() => {
    if (touched || order.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const walk = window.setInterval(() => !document.hidden && setPicked(order[(at + 1) % Math.min(12, order.length)].id), 6000);
    return () => window.clearInterval(walk);
  }, [touched, order, at]);

  useEffect(() => {
    const surface = canvas.current!;
    const pen = surface.getContext("2d");
    if (!pen) return;
    const stamps = Object.fromEntries(kinds.map((kind) => [kind, stamp(inks[kind])]));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let began = 0;
    let frame = 0;
    let last = 0;
    let seen = true;
    const draw = (time: number) => {
      const { field: sky, lit: on, focus } = live.current;
      if (!sky) return;
      began ||= time;
      const box = surface.parentElement!;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      const [wide, high] = [box.clientWidth, box.clientHeight];
      if (surface.width !== Math.round(wide * scale) || surface.height !== Math.round(high * scale)) {
        surface.width = Math.round(wide * scale);
        surface.height = Math.round(high * scale);
      }
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, wide, high);
      const line = (x: number, ink: string, from = 0) => { pen.fillStyle = ink; pen.fillRect(x, from, 1, sky.bottom - from); };
      ticks.forEach(({ days }) => line(sky.left + across(days) * (sky.right - sky.left), days ? "rgba(150,180,255,.13)" : "rgba(255,201,77,.6)"));
      let focused: Star | undefined;
      const heart = { x: sky.left, y: sky.bottom / 2 };
      sky.stars.forEach((star, place) => {
        // The burst: on arrival the stars fly out from today to their dates.
        const part = calm ? 1 : Math.min(1, Math.max(0, (time - began - (place % 40) * 14) / 1500));
        const go = 1 - (1 - part) ** 4;
        const x = heart.x + (star.x - heart.x) * go;
        const y = heart.y + (star.y - heart.y) * go;
        const bright = on && !on.has(star.call.id) ? 0.12 : calm ? 0.9 : 0.87 + 0.13 * Math.sin(time / 900 + place * 2.4);
        if (star.call.id === focus) focused = { ...star, x, y };
        const reach = star.r * 3.7;
        pen.globalAlpha = bright * Math.min(1, part * 3);
        pen.drawImage(stamps[star.call.kind], x - reach, y - reach, reach * 2, reach * 2);
        if (star.r > 5.6) {
          pen.fillStyle = `rgba(${inks[star.call.kind]},.5)`;
          pen.fillRect(x - reach * 0.8, y - 0.5, reach * 1.6, 1);
          pen.fillRect(x - 0.5, y - reach * 0.8, 1, reach * 1.6);
        }
      });
      pen.globalAlpha = 1;
      if (focused) {
        line(focused.x, "rgba(255,214,110,.5)", focused.y + focused.r + 7);
        pen.strokeStyle = "#ffd66e";
        pen.lineWidth = 2;
        pen.beginPath();
        pen.arc(focused.x, focused.y, focused.r + 7 + (calm ? 0 : Math.sin(time / 300) * 1.5), 0, 7);
        pen.stroke();
      }
    };
    const loop = (time: number) => {
      frame = requestAnimationFrame(loop);
      if (time - last < 32) return;
      last = time;
      draw(time);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (calm) draw(1);
      else if (seen) frame = requestAnimationFrame(loop);
    };
    redraw.current = () => calm && draw(1);
    const eye = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; play(); });
    eye.observe(surface);
    play();
    return () => { cancelAnimationFrame(frame); eye.disconnect(); };
  }, []);

  const near = (event: React.PointerEvent | React.MouseEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    let best: { star?: Star; gap: number } = { gap: 26 };
    for (const star of field?.stars ?? []) {
      const gap = Math.hypot(star.x - x, star.y - y) - star.r;
      if (gap < best.gap && (!lit || lit.has(star.call.id))) best = { star, gap };
    }
    return best.star?.call;
  };
  const pick = (next?: Call) => { if (next) { setTouched(true); setPicked(next.id); } };
  const Icon = call && icons[call.kind];

  return (
    <div className="rc-sky">
      <div className="rc-chart">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`${field?.stars.length ?? 0} open calls drawn as stars by closing date. The lists below hold the same calls.`}
          onPointerMove={(event) => event.pointerType === "mouse" && pick(near(event))}
          onClick={(event) => pick(near(event))}
        />
        {field?.lanes.map((lane) => {
          const LaneIcon = icons[lane.kind];
          return (
            <a key={lane.kind} className={`rc-lane of-${lane.kind}`} href={`#${lane.kind}`} style={{ top: lane.top, height: size.width < 700 ? undefined : lane.height }}>
              <LaneIcon size={18} aria-hidden="true" />
              <span>{sections.find((item) => item.kind === lane.kind)!.name}</span>
            </a>
          );
        })}
        {field && ticks.map(({ days, name }) => (
          <span key={days} className={`rc-tick of-${days}`} style={{ left: field.left + across(days) * (field.right - field.left) }}>{name}</span>
        ))}
      </div>
      <div className={`rc-focus of-${call?.kind ?? "issues"}`}>
        {call && Icon ? (
          <>
            <p className="rc-focus-top"><Icon size={18} aria-hidden="true" />{lit || touched ? "Selected star" : "Closing soon"}<SaveButton call={call} /></p>
            <h2>{call.title}</h2>
            {call.org && <p className="rc-focus-org">{call.org}</p>}
            <Countdown ends={call.ends!} />
            <p className="rc-focus-date">Closes {leafDay(call.date ?? call.ends!.slice(0, 10))}{call.impactFactor !== undefined && `, impact factor ${call.impactFactor}`}{call.rank && `, CORE rank ${call.rank}`}</p>
            <div className="rc-focus-buttons">
              <a href={call.url} target="_blank" rel="noopener noreferrer">Official page <ExternalLink size={16} aria-hidden="true" /></a>
              <button type="button" aria-label="The star that closes before this one" onClick={() => pick(order[(at - 1 + order.length) % order.length])}><ArrowLeft size={18} aria-hidden="true" /></button>
              <button type="button" aria-label="The star that closes after this one" onClick={() => pick(order[(at + 1) % order.length])}><ArrowRight size={18} aria-hidden="true" /></button>
            </div>
          </>
        ) : (
          <p className="rc-focus-org">{lit ? "No open call matches. Closed ones may be in the list below." : "Loading the sky"}</p>
        )}
      </div>
    </div>
  );
}
