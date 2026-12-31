"use client";

import { Bookmark } from "lucide-react";
import { icons } from "./icons";
import { indiaTime, leafDay, stateOf, type Call } from "./model";
import { toggleSaved, useSaved } from "./saved";

export function SaveButton({ call, copy }: { call: Call; copy?: boolean }) {
  const kept = useSaved().includes(call.id);
  return (
    <button
      type="button"
      className="rc-save"
      aria-pressed={kept}
      aria-label={`${kept ? "Saved" : "Save"}: ${call.title}`}
      title={kept ? "Remove from Saved" : "Keep in Saved"}
      tabIndex={copy ? -1 : undefined}
      onClick={() => toggleSaved(call.id)}
    >
      <Bookmark size={17} aria-hidden="true" />{kept ? "Saved" : "Save"}
    </button>
  );
}

const left = (label: string) => label.replace("Open, ", "").replace(/^\w/, (sign) => sign.toUpperCase());

/** What sets a call apart: its impact factor, its rank or the money. */
function Merit({ call }: { call: Call }) {
  if (call.impactFactor !== undefined) return <span className="rc-merit"><b>{call.impactFactor}</b> impact factor</span>;
  if (call.rank) return <span className="rc-merit"><b>{call.rank}</b> CORE rank</span>;
  if (call.amount) return <span className="rc-merit">{call.amount}</span>;
  if (call.citeScore !== undefined) return <span className="rc-merit"><b>{call.citeScore}</b> CiteScore</span>;
  return null;
}

function Link({ call, copy }: { call: Call; copy?: boolean }) {
  return <a href={call.url} target="_blank" rel="noopener noreferrer" tabIndex={copy ? -1 : undefined}>{call.title}</a>;
}

const facts = (call: Call) => [call.when, call.place].filter(Boolean).join(", ");

/** One call in a moving row. */
export function CallCard({ call, now, copy }: { call: Call; now: number; copy?: boolean }) {
  const { state, label } = stateOf(call, now);
  const Icon = icons[call.kind];
  return (
    <article className={`rc-card is-${state} of-${call.kind}`}>
      <p className="rc-card-org"><Icon size={17} aria-hidden="true" /><span>{call.kind === "conferences" ? (call.rank ? `Conference, CORE ${call.rank}` : "Conference") : call.org ?? call.publisher ?? facts(call)}</span></p>
      <SaveButton call={call} copy={copy} />
      <div>
        <h4><Link call={call} copy={copy} /></h4>
        {call.kind === "conferences" && call.org && <p className="rc-card-full">{call.org}</p>}
      </div>
      <p className="rc-card-facts">{(call.org || call.publisher) && facts(call) ? facts(call) : <Merit call={call} />}</p>
      <p className="rc-card-end">
        <b>{call.date ? leafDay(call.date) : call.note ?? "Date to come"}</b>
        <span className="rc-pill">{left(label)}</span>
      </p>
    </article>
  );
}

/** One call in a list, with everything known about it. */
export function CallLine({ call, now, checked, brief }: { call: Call; now: number; checked?: string; brief?: boolean }) {
  const { state, label } = stateOf(call, now);
  const [day, month, year] = call.date ? leafDay(call.date).split(" ") : [];
  const publisher = call.org?.startsWith(call.publisher ?? " ") ? undefined : call.publisher;
  const more = [facts(call), publisher, call.note, checked && `Checked ${indiaTime(checked)}`].filter(Boolean).join(". ");
  return (
    <article className={`rc-line is-${state} of-${call.kind}`}>
      <p className="rc-day">{day ? <><b>{day}</b>{month}{state === "closed" && <small>{year}</small>}</> : <small>No date</small>}</p>
      <div>
        <h4><Link call={call} /></h4>
        {call.org && <p className="rc-line-org">{call.org}</p>}
        {!brief && more && <p>{more}</p>}
      </div>
      <p className="rc-line-end"><span className="rc-pill">{left(label)}</span><Merit call={call} /></p>
      <SaveButton call={call} />
    </article>
  );
}
