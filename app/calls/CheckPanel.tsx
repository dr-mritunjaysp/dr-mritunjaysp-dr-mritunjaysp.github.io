"use client";

import { CalendarDays, Check, FileText, GraduationCap, HandCoins, History, Newspaper, PackageOpen, RefreshCw, Save, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { percentOf, stages, useCheck, type Running } from "./check";
import { indiaTime, nextCheck, type Calls } from "./model";

const icons = { ready: PackageOpen, issues: Newspaper, conferences: CalendarDays, openings: GraduationCap, funding: HandCoins, details: FileText, save: Save };
const ROUND = 2 * Math.PI * 34;
const workflowPage = "https://github.com/dr-mritunjaysp/dr-mritunjaysp-dr-mritunjaysp.github.io/actions/workflows/update-research-calls.yml";

const left = (time: number) => {
  const minutes = Math.max(1, Math.round(time / 60_000));
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(" ");
};

function Dial({ value, children }: { value: number; children: React.ReactNode }) {
  return (
    <div className="rc-dial">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="34" />
        <circle cx="40" cy="40" r="34" strokeDasharray={ROUND} strokeDashoffset={ROUND * (1 - value / 100)} />
      </svg>
      <span>{children}</span>
    </div>
  );
}

/** The live part: a dial that fills without jumps and one station for each part of the check. */
function Live({ running }: { running?: Running }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(clock);
  }, []);
  const value = running ? percentOf(running, now) : 0;
  const seconds = running ? Math.max(0, Math.floor((now - running.began) / 1000)) : 0;
  const stage = running?.stage ?? 0;
  return (
    <>
      <div className="rc-check-top">
        <Dial value={value}><b>{Math.round(value)}</b>%</Dial>
        <div>
          <p className="rc-check-title" role="status">{running ? stages[stage].step || "Getting ready" : "Starting the check"}</p>
          <p className="rc-next">{running ? `Running for ${seconds} seconds, usually about two minutes` : "GitHub is preparing a computer for it"}</p>
        </div>
      </div>
      <ol className="rc-stations" role="progressbar" aria-label="Progress of the check" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
        {stages.map((item, place) => {
          const Icon = icons[item.id];
          const state = !running || place > stage ? "later" : place < stage ? "over" : "now";
          return (
            <li key={item.id} className={`is-${state}`}>
              <span className="rc-station">{state === "over" ? <Check size={20} aria-hidden="true" /> : <Icon size={20} aria-hidden="true" />}</span>
              <span>{item.name}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function OwnerKey({ keep, owner }: { keep: (value: string) => void; owner: boolean }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="rc-owner"
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) keep(value.trim());
        setValue("");
      }}
    >
      <p><strong>Owner only.</strong> {owner ? "This browser has a key, so the Refresh button also starts a real check." : "Save a GitHub key here once and the Refresh button in this browser will also start a real check."}</p>
      {owner ? (
        <button type="button" onClick={() => keep("")}>Remove the key</button>
      ) : (
        <>
          <p>
            Create a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">fine-grained token</a>, choose only this website&apos;s repository, and allow only Actions, read and write. The key stays in this browser and goes only to GitHub.
          </p>
          <label>
            <span>GitHub key</span>
            <input type="password" autoComplete="off" value={value} onChange={(event) => setValue(event.target.value)} />
          </label>
          <button type="submit">Save the key</button>
          <a href={workflowPage} target="_blank" rel="noopener noreferrer">Start a check on GitHub instead</a>
        </>
      )}
    </form>
  );
}

/** When the last check was made and the next one is due, and a live view while one is running. */
export function CheckPanel({ data, now, setUp, onNew }: { data?: Calls; now: number; setUp: boolean; onNew: (run: number) => Promise<string> }) {
  const ended = useCallback((run: number) => { onNew(run).catch(() => undefined); }, [onNew]);
  const { phase, running, owner, start, keep, problem } = useCheck(ended);
  const [loading, setLoading] = useState<"" | "busy" | "same" | "newer" | "failed">("");
  const reload = async () => {
    setLoading("busy");
    try {
      // The short wait lets the turning arrow be seen when the answer is instant.
      const [made] = await Promise.all([onNew(Date.now()), new Promise((done) => window.setTimeout(done, 700))]);
      setLoading(made === data?.updated ? "same" : "newer");
    } catch {
      setLoading("failed");
    }
  };
  const [open, setOpen] = useState(false);
  const checks = data?.checks ?? [];
  const live = phase === "running" || phase === "asked";
  const added = checks[0]?.added ?? 0;
  const news = added === 0 ? "No new entries" : added === 1 ? "1 new entry" : `${added} new entries`;
  return (
    <section className={live ? "rc-check is-live" : "rc-check"} aria-label="Checks">
      {live ? (
        <Live key={phase} running={running} />
      ) : (
        <div className="rc-check-top">
          <Dial value={phase === "failed" ? 0 : 100}>
            {phase === "failed" ? <TriangleAlert size={26} aria-hidden="true" /> : <Check size={28} aria-hidden="true" />}
          </Dial>
          <div>
            <p className="rc-check-title" role="status">
              {!data ? "Loading the list" : loading === "busy" ? "Loading the newest list" : loading === "failed" ? "The newest list could not be loaded. Try again in a minute" : phase === "done" ? `Check complete. ${news}` : phase === "failed" ? "The check did not finish" : `${loading === "same" ? "You have the newest list. " : loading === "newer" ? "A newer list is loaded. " : ""}Last checked ${indiaTime(data.updated)}`}
            </p>
            {data && (
              <p className="rc-next">
                {phase === "failed" ? "The earlier entries are still here. " : phase === "quiet" && checks.length > 0 ? `${news}. ` : ""}
                Next check in {left(nextCheck(now) - now)}, after {indiaTime(nextCheck(now)).split(", ").at(-1)} India time
              </p>
            )}
          </div>
          <div className="rc-check-buttons">
            <button type="button" className={loading === "busy" ? "is-main is-busy" : "is-main"} disabled={!data || loading === "busy"} onClick={owner ? start : reload}>
              <RefreshCw size={16} aria-hidden="true" /> {owner ? "Refresh and check" : "Refresh"}
            </button>
            {checks.length > 0 && (
              <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><History size={16} aria-hidden="true" /> Record of checks</button>
            )}
          </div>
        </div>
      )}
      {problem && <p className="rc-problem" role="alert">{problem}</p>}
      {setUp && !live && <OwnerKey keep={keep} owner={owner} />}
      {open && !live && (
        <ol className="rc-record">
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
      )}
    </section>
  );
}
