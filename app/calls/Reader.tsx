"use client";

import { ArrowLeft, Bookmark, CalendarPlus, Check, ChevronLeft, ChevronRight, ExternalLink, EyeOff, Link2, Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { icons } from "./icons";
import { indiaTime, leafDay, sections, stateOf, timeLeft, type Call, type Details, type Source } from "./model";
import { calendarFile } from "./saved";

export const nameOf = (call: Call) => sections.find((item) => item.kind === call.kind)!.name;

/** Gives the closing dates of some calls as a calendar file. */
export function toCalendar(calls: Call[]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([calendarFile(calls, new Date())], { type: "text/calendar" }));
  link.download = "scholarnova-dates.ics";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

const iso = /^\d{4}-\d{2}-\d{2}$/;

/** Everything known about one call, in one list of names and values. */
function factsOf(call: Call, details?: Details): [string, string][] {
  const journal = call.kind === "issues";
  const own: [string, string | undefined][] = [
    [journal ? "Journal" : call.kind === "conferences" ? "Full name" : call.kind === "openings" ? "Institution" : "Offered by", call.org],
    ["Publisher", call.publisher],
    ["Impact factor", call.impactFactor === undefined ? undefined : `${call.impactFactor}${call.impactYear ? ` (${call.impactYear})` : ""}`],
    ["CiteScore", call.citeScore?.toString()],
    ["Conference rank", call.rank && `CORE ${call.rank}${{ "A*": ", the highest rank", A: ", excellent", B: ", good" }[call.rank] ?? ""}`],
    ["Held on", call.when],
    ["Place", call.place],
    ["Amount", call.amount],
    ["Opens on", call.opens && leafDay(call.opens)],
    ["Note", call.note],
  ];
  return [...own.filter((fact): fact is [string, string] => Boolean(fact[1])), ...(details?.facts ?? [])];
}

type Does = {
  onBack: () => void;
  onSave: () => void;
  onUnread: () => void;
  onHide: () => void;
  onGo: (call: Call) => void;
};

/** One call, opened inside the page. */
export function Reader({ call, now, details, waiting, saved, hidden, source, like, before, after, does }: {
  call: Call; now: number; details?: Details; waiting: boolean; saved: boolean; hidden: boolean; source?: Source; like: Call[]; before?: Call; after?: Call; does: Does;
}) {
  const [copied, setCopied] = useState(false);
  const top = useRef<HTMLHeadingElement>(null);
  const Icon = icons[call.kind];
  const { state } = stateOf(call, now);
  const dates = (details?.dates?.length ? details.dates : call.dates) ?? [];
  const today = new Date(now).toISOString().slice(0, 10);

  // A reader of the screen starts at the title of the opened call.
  useEffect(() => { top.current?.focus({ preventScroll: true }); }, [call.id]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(call.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy the address", call.url);
    }
  };

  return (
    <article className={`sn-reader of-${call.kind} is-${state}`} aria-label={call.title}>
      <div className="sn-tools">
        <button type="button" className="sn-back" onClick={does.onBack}><ArrowLeft size={20} aria-hidden="true" /><span>Back to the list</span></button>
        <button type="button" aria-pressed={saved} onClick={does.onSave}><Bookmark size={18} aria-hidden="true" /><span>{saved ? "Saved" : "Save"}</span></button>
        <button type="button" onClick={does.onUnread}><Mail size={18} aria-hidden="true" /><span>Mark unread</span></button>
        <button type="button" onClick={does.onHide}><EyeOff size={18} aria-hidden="true" /><span>{hidden ? "Show again" : "Hide"}</span></button>
        <i />
        <button type="button" disabled={!before} aria-label="Previous call" onClick={() => before && does.onGo(before)}><ChevronLeft size={20} aria-hidden="true" /></button>
        <button type="button" disabled={!after} aria-label="Next call" onClick={() => after && does.onGo(after)}><ChevronRight size={20} aria-hidden="true" /></button>
      </div>

      <div className="sn-letter">
        <p className="sn-kind"><Icon size={17} aria-hidden="true" />{nameOf(call)}</p>
        <h2 ref={top} tabIndex={-1}>{call.title}</h2>
        <div className="sn-side">
        <div className="sn-last">
          <p><small>Last date</small><b>{call.date ? leafDay(call.date) : "Not given"}</b></p>
          <span className="sn-left">{timeLeft(call, now)}</span>
        </div>
        <div className="sn-go">
          <a href={call.url} target="_blank" rel="noopener noreferrer">Open the official page <ExternalLink size={17} aria-hidden="true" /></a>
          {call.date && state === "open" && <button type="button" onClick={() => toCalendar([call])}><CalendarPlus size={17} aria-hidden="true" /> Add to calendar</button>}
          <button type="button" onClick={copy}>{copied ? <Check size={17} aria-hidden="true" /> : <Link2 size={17} aria-hidden="true" />} {copied ? "Copied" : "Copy link"}</button>
        </div>

        <dl>
          {factsOf(call, details).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>

        {dates.length > 0 && (
          <section>
            <h3>Important dates</h3>
            <ul className="sn-dates">
              {dates.map(([name, date], place) => (
                <li key={place} className={iso.test(date) && date < today ? "is-over" : undefined}><span>{name}</span><b>{iso.test(date) ? leafDay(date) : date}</b></li>
              ))}
            </ul>
          </section>
        )}
        </div>

        <div className="sn-body">
        {(details?.text.length || call.about) ? (
          <section className="sn-text">
            <h3>{call.kind === "openings" ? "About the position" : call.kind === "funding" ? "About the funding" : "About this call"}</h3>
            {call.about && <p>{call.about}</p>}
            {details?.text.map((part, place) => part[0] === "l"
              ? <ul key={place}>{part[1].map((item, line) => <li key={line}>{item}</li>)}</ul>
              : part[0] === "h" ? <h4 key={place}>{part[1]}</h4> : <p key={place}>{part[1]}</p>)}
            {details?.more && <p><a href={call.url} target="_blank" rel="noopener noreferrer">Read the rest on the official page</a></p>}
          </section>
        ) : waiting ? <div className="sn-wait" aria-hidden="true"><i /><i /><i /></div> : (
          <p className="sn-none">The topics, the rules and the way to submit are on the official page.</p>
        )}

        {like.length > 0 && (
          <section>
            <h3>More like this</h3>
            <ul className="sn-like">
              {like.map((item) => (
                <li key={item.id}><button type="button" onClick={() => does.onGo(item)}><b>{item.title}</b><span>{[item.org, timeLeft(item, now)].filter(Boolean).join(", ")}</span></button></li>
              ))}
            </ul>
          </section>
        )}
        {source && <p className="sn-from">From {source.id === "hand" ? "the official page" : source.name}, checked {indiaTime(source.checked)}. Dates can change, so look at the official page before you submit or apply.</p>}
        </div>
      </div>
    </article>
  );
}
