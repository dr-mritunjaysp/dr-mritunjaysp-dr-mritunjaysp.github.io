"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const WORKFLOW = "update-research-calls.yml";
const API = "https://api.github.com/repos/dr-mritunjaysp/dr-mritunjaysp-dr-mritunjaysp.github.io/actions";
const KEY = "research-check-key";
/** GitHub answers 60 questions an hour for a visitor, so a quiet page asks rarely. */
const QUIET = 5 * 60_000;
const BUSY = 6_000;

/** The parts of a check, with the seconds each usually takes. The names are those of the GitHub workflow. */
export const stages = [
  { id: "ready", name: "Getting ready", step: "", seconds: 28 },
  { id: "issues", name: "Special issues", step: "Reading IEEE special issues", seconds: 24 },
  { id: "conferences", name: "Conferences", step: "Reading conference dates", seconds: 2 },
  { id: "openings", name: "PhD and jobs", step: "Reading PhD, postdoc and job openings", seconds: 9 },
  { id: "funding", name: "Funding", step: "Reading research funding", seconds: 2 },
  { id: "details", name: "Details", step: "Reading the details of new calls", seconds: 20 },
  { id: "save", name: "Saving", step: "Saving the list", seconds: 3 },
] as const;

type Step = { name: string; status: string; started_at?: string | null };
export type Running = { stage: number; since: number; began: number };
export type Phase = "quiet" | "asked" | "running" | "done" | "failed";

/** Which part is running, from the steps that GitHub reports. */
export function stageOf(steps: Step[]): { stage: number; since?: number } {
  for (let stage = stages.length - 1; stage > 0; stage -= 1) {
    const step = steps.find((item) => item.name === stages[stage].step);
    if (step && step.status !== "queued" && step.status !== "pending") {
      const over = step.status === "completed";
      return { stage: Math.min(stage + (over ? 1 : 0), stages.length - 1), since: over ? undefined : Date.parse(step.started_at ?? "") || undefined };
    }
  }
  return { stage: 0 };
}

const total = stages.reduce((sum, item) => sum + item.seconds, 0);

/** 0 to 100. Inside a part the value follows its usual time and waits before the end of the part. */
export function percentOf({ stage, since }: Running, now: number): number {
  const before = stages.slice(0, stage).reduce((sum, item) => sum + item.seconds, 0);
  const { seconds } = stages[stage];
  const inside = 1 - Math.exp((-1.6 * Math.max(0, now - since)) / 1000 / seconds);
  return Math.min(99, ((before + seconds * inside) / total) * 100);
}

const saved = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

async function ask(path: string, key: string, init?: RequestInit) {
  const answer = await fetch(API + path, {
    ...init,
    cache: "no-store",
    headers: { accept: "application/vnd.github+json", ...(key && { authorization: `Bearer ${key}` }) },
    signal: AbortSignal.timeout(10_000),
  });
  if (!answer.ok) throw new Error(String(answer.status));
  return answer.status === 204 ? undefined : answer.json();
}

/** Follows the check on GitHub, and starts one for the owner, whose key stays in the owner's browser. */
export function useCheck(onEnd: (run: number) => void) {
  const [phase, setPhase] = useState<Phase>("quiet");
  const [running, setRunning] = useState<Running>();
  const [key, setKey] = useState("");
  const [problem, setProblem] = useState("");
  const end = useRef(onEnd);
  const again = useRef<(soon: number) => void>(() => undefined);
  const asked = useRef(0);

  useEffect(() => {
    end.current = onEnd;
  }, [onEnd]);

  useEffect(() => {
    let timer = 0;
    let here = true;
    let watched: number | undefined;
    const look = async () => {
      let wait = QUIET;
      const mine = saved();
      const waiting = Date.now() - asked.current < 60_000;
      try {
        if (!document.hidden || watched) {
          const [run] = (await ask(`/workflows/${WORKFLOW}/runs?per_page=1`, mine)).workflow_runs ?? [];
          if (!here) return;
          if (run && run.status !== "completed") {
            watched = run.id;
            asked.current = 0;
            wait = mine ? 2_500 : BUSY;
            const [job] = (await ask(`/runs/${run.id}/jobs`, mine)).jobs ?? [];
            const found = stageOf(job?.steps ?? []);
            const began = Date.parse(run.run_started_at ?? "") || Date.now();
            if (!here) return;
            setPhase("running");
            setRunning((last) => ({
              ...found,
              began,
              since: found.since ?? (last?.stage === found.stage ? last.since : found.stage ? Date.now() : began),
            }));
          } else if (watched && watched === run?.id) {
            const good = run.conclusion === "success";
            setPhase(good ? "done" : "failed");
            setRunning(undefined);
            if (good) end.current(run.id);
            watched = undefined;
            wait = 15_000;
          } else if (waiting) {
            wait = 2_500;
          } else {
            asked.current = 0;
            setPhase("quiet");
          }
        }
      } catch {
        // Without an answer from GitHub the page simply shows the times.
        if (watched || waiting) wait = 20_000;
        else if (here) setPhase("quiet");
      }
      if (here) timer = window.setTimeout(look, wait);
    };
    again.current = (soon) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(look, soon);
    };
    const back = () => {
      if (!document.hidden && !watched) again.current(1000);
    };
    again.current(0);
    const own = window.setTimeout(() => setKey(saved()), 0);
    document.addEventListener("visibilitychange", back);
    return () => {
      here = false;
      window.clearTimeout(timer);
      window.clearTimeout(own);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);

  const start = useCallback(async () => {
    setProblem("");
    setPhase("asked");
    asked.current = Date.now();
    try {
      await ask(`/workflows/${WORKFLOW}/dispatches`, saved(), { method: "POST", body: JSON.stringify({ ref: "main" }) });
      again.current(3000);
    } catch (error) {
      asked.current = 0;
      setPhase("quiet");
      const code = error instanceof Error ? error.message : "";
      setProblem(
        /^40[134]$/.test(code)
          ? "GitHub did not accept the key. It may have expired, or it may not allow Actions for this repository."
          : "GitHub did not answer. Try again in a minute.",
      );
    }
  }, []);

  const keep = useCallback((value: string) => {
    try {
      if (value) window.localStorage.setItem(KEY, value);
      else window.localStorage.removeItem(KEY);
      setKey(value);
      setProblem("");
    } catch {
      setProblem("This browser does not allow the page to remember the key.");
    }
  }, []);

  return { phase, running, owner: Boolean(key), start, keep, problem };
}
