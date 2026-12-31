"use client";

import { useEffect, useRef, useState } from "react";
import { indiaTime, nextCheck, type Calls } from "./model";

const API = "https://api.github.com/repos/dr-mritunjaysp/dr-mritunjaysp-dr-mritunjaysp.github.io/actions";
/** GitHub answers 60 questions an hour for each visitor, so a quiet page asks rarely. */
const QUIET = 5 * 60_000;
const BUSY = 8_000;

type Progress = { step: string; done: number; of: number };
type Step = { name: string; status: string };

const ask = async (path: string) => {
  const answer = await fetch(API + path, { signal: AbortSignal.timeout(10_000) });
  if (!answer.ok) throw new Error(String(answer.status));
  return answer.json();
};

/** The check that is running on GitHub at this moment, if there is one. */
function useRunningCheck(onEnd: (run: number) => void) {
  const [progress, setProgress] = useState<Progress>();
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  }, [onEnd]);
  useEffect(() => {
    let timer = 0;
    let here = true;
    let watched: number | undefined;
    const look = async () => {
      let wait = QUIET;
      try {
        if (!document.hidden) {
          const [run] = (await ask("/workflows/update-research-calls.yml/runs?per_page=1")).workflow_runs ?? [];
          if (run && run.status !== "completed") {
            watched = run.id;
            wait = BUSY;
            const [job] = (await ask(`/runs/${run.id}/jobs`)).jobs ?? [];
            const steps: Step[] = job?.steps ?? [];
            const active = steps.find((step) => step.status === "in_progress")?.name;
            if (here) {
              setProgress({
                step: active && /^(Reading|Saving)/.test(active) ? active : "Getting ready",
                done: steps.filter((step) => step.status === "completed").length,
                of: Math.max(steps.length, 1),
              });
            }
          } else if (here) {
            setProgress(undefined);
            if (watched && watched === run?.id) end.current(watched);
            watched = undefined;
          }
        }
      } catch {
        // Without an answer from GitHub the page simply shows the times.
        if (here) setProgress(undefined);
      }
      if (here) timer = window.setTimeout(look, wait);
    };
    const back = () => {
      if (document.hidden || watched) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(look, 1000);
    };
    look();
    document.addEventListener("visibilitychange", back);
    return () => {
      here = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);
  return progress;
}

/** When the last checks were made, when the next one is due, and a bar while one is running. */
export function CheckPanel({ data, now, onNew }: { data?: Calls; now: number; onNew: (run: number) => void }) {
  const progress = useRunningCheck(onNew);
  const checks = data?.checks ?? [];
  const busy = !data || progress;
  return (
    <div className={busy ? "rc-check is-busy" : "rc-check"}>
      <div className="rc-check-now">
        <span className="rc-pulse" aria-hidden="true" />
        <p role="status">
          {!data ? <strong>Loading the latest list</strong>
            : progress ? <><strong>Checking now</strong> {progress.step}</>
            : <><strong>Last checked</strong> {indiaTime(data.updated)}</>}
        </p>
        {data && (
          <p className="rc-next">
            {progress ? `Step ${Math.min(progress.done + 1, progress.of)} of ${progress.of}` : `Next check after ${indiaTime(nextCheck(now)).split(", ").at(-1)}, India time`}
          </p>
        )}
      </div>
      {busy && (
        <div
          className={progress ? "rc-progress" : "rc-progress is-loading"}
          role="progressbar"
          aria-label={progress ? "Progress of the check" : "Loading the list"}
          aria-valuemin={0}
          aria-valuemax={progress ? progress.of : undefined}
          aria-valuenow={progress ? progress.done : undefined}
        >
          <i style={progress && { width: `${Math.max(4, (progress.done / progress.of) * 100)}%` }} />
        </div>
      )}
      {checks.length > 0 && (
        <details>
          <summary>Record of checks</summary>
          <ol>
            {checks.map((check) => (
              <li key={check.at}>
                <time dateTime={check.at}>{indiaTime(check.at)}</time>
                <span>{check.added === 0 ? "No new entries" : check.added === 1 ? "1 new entry" : `${check.added} new entries`}</span>
                <span>
                  Read {check.read.join(", ")}
                  {check.failed.length > 0 && <em>. Could not read {check.failed.join(", ")}</em>}
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
