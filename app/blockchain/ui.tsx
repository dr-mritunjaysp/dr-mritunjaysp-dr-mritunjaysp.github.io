"use client";

import { Check, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { hashBlock, meets, type Block } from "./crypto";
import { Tour } from "./Tour";
import { TOURS } from "./tours";

/** A working model the reader can use. */
export function Demo({ title, hint, onReset, children }: { title: string; hint: ReactNode; onReset?: () => void; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const tour = TOURS[title];
  return (
    <section className="bc-demo" aria-label={title} ref={root}>
      <header>
        <div>
          <span className="bc-demo-mark">Live demo</span>
          <h3>{title}</h3>
        </div>
        {onReset && (
          <button type="button" className="bc-quiet" onClick={onReset}>
            <RotateCcw size={15} aria-hidden="true" /> Reset
          </button>
        )}
      </header>
      <p className="bc-hint">{hint}</p>
      {tour && <Tour root={root} steps={tour} onReset={onReset} />}
      {children}
    </section>
  );
}

/** A drawing with its caption. */
export function Figure({ caption, wide, children }: { caption: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <figure className={`bc-figure${wide ? " is-wide" : ""}`}>
      {children}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** Steps that follow one another: side by side on a computer, one below the other on a phone. */
export function Flow({ steps, loop }: { steps: { title: string; text: ReactNode }[]; loop?: string }) {
  return (
    <div className="bc-flow-wrap">
      <ol className="bc-flow" style={{ "--steps": steps.length } as React.CSSProperties}>
        {steps.map((step, index) => (
          <li key={step.title} style={{ "--i": index } as React.CSSProperties}>
            <b>{index + 1}</b>
            <strong>{step.title}</strong>
            <span>{step.text}</span>
          </li>
        ))}
      </ol>
      {loop && <p className="bc-flow-loop">{loop}</p>}
    </div>
  );
}

export function Table({ head, rows, caption }: { head: string[]; rows: ReactNode[][]; caption?: string }) {
  return (
    <div className="bc-table" tabIndex={0} role="region" aria-label={caption ?? head.join(", ")}>
      <table>
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col">{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, place) => (place === 0 ? <th key={place} scope="row">{cell}</th> : <td key={place}>{cell}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Program text with a copy button; motion.ts does the copying. */
export function Code({ label, text, active }: { label: string; text: string; active?: number[] }) {
  const box = useRef<HTMLPreElement>(null);
  const first = active?.[0];
  useEffect(() => {
    // Bring the marked lines into view inside the box, without moving the page.
    const line = first ? box.current?.querySelectorAll<HTMLElement>("code > span")[first - 1] : null;
    if (line && box.current) box.current.scrollTo({ top: line.offsetTop - box.current.offsetTop - 40, behavior: "smooth" });
  }, [first]);
  return (
    <div className="bc-code">
      <div>
        <span>{label}</span>
        <button type="button" className="bc-quiet" data-copy={text}>
          <span>Copy</span>
        </button>
      </div>
      <pre ref={box} tabIndex={0} aria-label={label}>
        <code>
          {text.split("\n").map((line, index) => (
            <span key={index} className={active?.includes(index + 1) ? "is-active" : undefined}>
              {line || " "}
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/** Sixteen small bars drawn from a hash. Equal hashes give equal bars, so a match is seen at a glance. */
export function Print({ hash }: { hash: string }) {
  const hue = Math.round((parseInt(hash.slice(-3), 16) / 4096) * 360);
  return (
    <svg className="bc-print" viewBox="0 0 64 16" aria-hidden="true" style={{ color: `hsl(${hue} 62% var(--print-light))` }}>
      {Array.from({ length: 16 }, (_, index) => {
        const height = 2 + (parseInt(hash.slice(-35 + index * 2, -34 + index * 2), 16) / 15) * 14;
        return <rect key={index} x={index * 4} y={16 - height} width={3} height={height} rx={0.8} fill="currentColor" />;
      })}
    </svg>
  );
}

/** A hash with its bars. The leading zeros that mining looks for are marked. */
export function Hash({ value, label, short }: { value: string; label?: string; short?: boolean }) {
  const zeros = value.match(/^0*/)?.[0] ?? "";
  const rest = value.slice(zeros.length);
  return (
    <div className="bc-hash">
      {label && <span className="bc-label">{label}</span>}
      <div title={value}>
        <Print hash={value} />
        <code>
          {short && zeros.length > 12 ? (
            <>0000…0000</>
          ) : (
            <>
              <mark>{zeros}</mark>
              {short ? `${rest.slice(0, 8 - Math.min(5, zeros.length))}…${value.slice(-4)}` : rest}
            </>
          )}
        </code>
      </div>
    </div>
  );
}

export function Status({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return (
    <span className={`bc-status ${ok ? "is-ok" : "is-bad"}`}>
      {ok ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
      {ok ? yes : no}
    </span>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  show,
  onChange,
  dot,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  show?: string;
  onChange: (value: number) => void;
  dot?: string;
}) {
  const id = useId();
  return (
    <div className="bc-slider">
      <label htmlFor={id}>
        {dot && <i style={{ background: dot }} aria-hidden="true" />}
        {label}
      </label>
      <output htmlFor={id}>{show ?? value}</output>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={(event) => onChange(Number(event.target.value))} />
    </div>
  );
}

export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (value: T) => void }) {
  return (
    <div className="bc-choice" role="group" aria-label={label}>
      <span className="bc-label">{label}</span>
      <div>
        {options.map(([key, text]) => (
          <button type="button" key={key} aria-pressed={key === value} onClick={() => onChange(key)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="bc-stats">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Notes of what happened, newest first. */
export function Log({ lines, empty }: { lines: string[]; empty: string }) {
  return (
    <ol className="bc-log" aria-live="polite">
      {lines.length === 0 && <li>{empty}</li>}
      {lines.map((line, index) => (
        <li key={lines.length - index}>{line}</li>
      ))}
    </ol>
  );
}

/** Mines in small slices, so the page keeps answering while it searches. */
export function useMiner() {
  const [state, setState] = useState<{ id: string; tries: number; rate: number } | null>(null);
  const run = useRef(0);
  useEffect(() => () => void (run.current += 1), []);

  const stop = useCallback(() => {
    run.current += 1;
    setState(null);
  }, []);

  const mine = useCallback((id: string, block: Block, zeros: number, done: (mined: Block, tries: number, ms: number) => void) => {
    const mineRun = (run.current += 1);
    const started = performance.now();
    let nonce = 0;
    setState({ id, tries: 0, rate: 0 });
    const slice = () => {
      if (run.current !== mineRun) return;
      const sliceStart = performance.now();
      while (performance.now() - sliceStart < 24) {
        for (let i = 0; i < 100; i += 1, nonce += 1) {
          const candidate = { ...block, nonce };
          if (meets(hashBlock(candidate), zeros)) {
            setState(null);
            done(candidate, nonce + 1, performance.now() - started);
            return;
          }
        }
      }
      setState({ id, tries: nonce, rate: nonce / (performance.now() - started) });
      window.setTimeout(slice, 0);
    };
    window.setTimeout(slice, 30);
  }, []);

  return { state, mine, stop };
}

/** Calls the step function again and again while it is on. */
export function useBeat(on: boolean, ms: number, step: () => void) {
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    if (!on) return;
    const timer = window.setInterval(() => latest.current(), ms);
    return () => window.clearInterval(timer);
  }, [on, ms]);
}

/** A clock from 0 to `length` that starts on play and moves on every frame. */
export function useClock(length: number, speed: number) {
  const [time, setTime] = useState(-1);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (!run) return;
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const next = Math.min(length, Math.max(0, now - started) * speed);
      setTime(next);
      if (next < length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, length, speed]);
  return {
    time,
    play: () => setRun((value) => value + 1),
    clear: () => {
      setRun(0);
      setTime(-1);
    },
  };
}

export const number = (value: number, digits = 0) => value.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });
export const percent = (value: number, digits = 1) => `${number(value * 100, digits)}%`;
export const SERIES = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)"];
