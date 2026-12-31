"use client";

import { MousePointer2, Play, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Step } from "./tours";

let stopOther: (() => void) | null = null;

const textOf = (element: Element) =>
  (element.getAttribute("aria-label") ?? (element as HTMLInputElement).labels?.[0]?.textContent ?? element.textContent ?? "").replace(/\s+/g, " ").trim();

/** The control that a step names, or undefined while it is missing. */
function find(root: HTMLElement, step: Step): HTMLElement | undefined {
  const kind = step.press ? "button, [role=button]" : step.slide ? "input[type=range]" : step.pick ? "select" : "input:not([type=range]), textarea";
  const name = step.press ?? step.slide?.[0] ?? step.pick?.[0] ?? step.type?.[0] ?? "";
  return [...root.querySelectorAll<HTMLElement>(kind)].filter((element) => !element.closest(".bc-tour, .bc-watch") && textOf(element).startsWith(name))[step.nth ?? 0];
}

/** Sets a value in the way that a hand on the control would, so that React hears of it. */
function fill(element: HTMLElement, value: string) {
  const type = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement : element instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(type.prototype, "value")?.set?.call(element, value);
  element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
}

const inView = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.top >= 80 && box.bottom <= window.innerHeight - 120;
};

/** Plays a demo by itself: moves a hand to the real controls, uses them and says what happens. A touch of the visitor ends it. */
export function Tour({ root, steps, onReset }: { root: RefObject<HTMLElement | null>; steps: Step[]; onReset?: () => void }) {
  const [at, setAt] = useState(-1);
  const [hand, setHand] = useState<{ x: number; y: number; down: boolean } | null>(null);
  const run = useRef(0);
  const on = at >= 0;

  const stop = useCallback(() => {
    run.current += 1;
    setAt(-1);
    setHand(null);
  }, []);
  useEffect(() => () => void (run.current += 1), []);
  useEffect(() => {
    const box = root.current;
    if (!on || !box) return;
    const touch = (event: Event) => {
      if (event.isTrusted && !(event.target as Element).closest(".bc-tour")) stop();
    };
    box.addEventListener("pointerdown", touch);
    box.addEventListener("keydown", touch);
    return () => {
      box.removeEventListener("pointerdown", touch);
      box.removeEventListener("keydown", touch);
    };
  }, [on, root, stop]);

  const start = async () => {
    stopOther?.();
    stopOther = stop;
    const mine = (run.current += 1);
    const alive = () => run.current === mine && root.current !== null;
    const rest = (ms: number) => new Promise((done) => window.setTimeout(done, ms));
    onReset?.();
    for (let index = 0; index < steps.length; index += 1) {
      const step = steps[index];
      const acts = step.press || step.slide || step.type || step.pick;
      setAt(index);
      if (!acts) {
        const view = root.current?.querySelector("svg.bc-svg, .bc-block, .bc-hash, .bc-math, .bc-stats");
        if (view && !inView(view)) view.scrollIntoView({ block: "center", behavior: "smooth" });
      } else {
        await rest(500);
        let target: HTMLElement | undefined;
        // A button may be off while the demo is still mining: wait for it, but not for ever.
        for (let tries = 0; alive() && tries < 100; tries += 1) {
          target = find(root.current!, step);
          if (target && !(target as HTMLButtonElement).disabled) break;
          await rest(200);
        }
        if (!alive()) return;
        if (!target || (target as HTMLButtonElement).disabled) console.warn("Demo step without a control:", step.say);
        else {
          if (!inView(target)) {
            target.scrollIntoView({ block: "center", behavior: "smooth" });
            await rest(600);
          }
          if (!alive()) return;
          const place = (down: boolean) => {
            const box = target!.getBoundingClientRect();
            const base = root.current!.getBoundingClientRect();
            let share = 0.5;
            if (step.slide && target instanceof HTMLInputElement) share = (Number(target.value) - Number(target.min)) / (Number(target.max) - Number(target.min) || 1);
            setHand({ x: box.left - base.left + box.width * share, y: box.top - base.top + box.height * 0.6, down });
          };
          place(false);
          await rest(800);
          if (!alive()) return;
          place(true);
          if (step.press) target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          else if (step.pick) fill(target, step.pick[1]);
          else if (step.type) {
            const text = step.type[1];
            const whole = (target as HTMLInputElement).type === "number";
            for (let size = whole ? text.length : 1; size <= text.length; size += 1) {
              if (!alive()) return;
              fill(target, text.slice(0, size));
              await rest(45);
            }
          } else if (step.slide && target instanceof HTMLInputElement) {
            const from = Number(target.value);
            const grain = Number(target.step) || 1;
            for (let part = 1; part <= 14; part += 1) {
              if (!alive()) return;
              const value = part === 14 ? step.slide[1] : from + ((step.slide[1] - from) * part) / 14;
              fill(target, String(Number((Math.round(value / grain) * grain).toFixed(4))));
              place(true);
              await rest(55);
            }
          }
          await rest(350);
          if (!alive()) return;
          setHand((old) => old && { ...old, down: false });
          // On a small screen the drawing may lie above or below the control that was just used.
          const view = root.current?.querySelector("svg.bc-svg");
          if (view && !inView(view) && (step.wait ?? 0) >= 800) {
            setHand(null);
            view.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        }
      }
      await rest(Math.max(2600, step.say.length * 52) + (step.wait ?? 0));
      if (!alive()) return;
    }
    stop();
  };

  return (
    <>
      <button type="button" className="bc-watch" onClick={() => (on ? stop() : void start())}>
        {on ? <Square size={15} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} {on ? "Stop" : "Watch how it works"}
      </button>
      {hand && <MousePointer2 className={`bc-hand${hand.down ? " is-down" : ""}`} style={{ left: hand.x, top: hand.y }} size={26} aria-hidden="true" />}
      {on && (
        <div className="bc-tour" role="status">
          <span>{at + 1} of {steps.length}</span>
          <p>{steps[at].say}</p>
          <button type="button" onClick={stop}>Stop</button>
          <i key={at} style={{ width: `${((at + 1) / steps.length) * 100}%` }} aria-hidden="true" />
        </div>
      )}
    </>
  );
}
