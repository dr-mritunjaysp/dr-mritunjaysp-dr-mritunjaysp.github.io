"use client";

import { ArrowLeft, ArrowRight, CalendarDays, ExternalLink, GraduationCap, Newspaper, Pause, Play, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SeaHeading } from "../Sea";
import { sitePublicPath } from "../site-public-path";
import { CheckPanel } from "./CheckPanel";
import { forRow, indiaTime, sections, sortCalls, stateOf, type Call, type Calls } from "./model";

const FILE = "/data/research-calls.json";
/** The twice-daily job saves here first, so the page is fresh without rebuilding the website. */
const FRESH = `https://raw.githubusercontent.com/dr-mritunjaysp/dr-mritunjaysp-dr-mritunjaysp.github.io/main/public${FILE}`;
const PAGE = 30;

async function read(url: string): Promise<Calls> {
  const answer = await fetch(url, { cache: "no-cache", signal: AbortSignal.timeout(12_000) });
  if (!answer.ok) throw new Error(String(answer.status));
  const data = (await answer.json()) as Calls;
  if (!Array.isArray(data.items)) throw new Error("Not the list of calls");
  return data;
}

/** The newer of the two copies; either one is enough. After a check, its number asks GitHub for the new file. */
async function readCalls(check?: number): Promise<Calls> {
  const copies = await Promise.allSettled([read(check ? `${FRESH}?check=${check}` : FRESH), read(sitePublicPath(FILE))]);
  const good = copies.flatMap((copy) => (copy.status === "fulfilled" ? [copy.value] : []));
  if (!good.length) throw new Error("No copy could be read");
  return good.sort((a, b) => b.updated.localeCompare(a.updated))[0];
}

const icons = { issues: Newspaper, conferences: CalendarDays, openings: GraduationCap };

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Leaf({ date }: { date?: string }) {
  const [year, month, day] = date?.split("-") ?? [];
  return (
    <span className="rc-leaf">
      <i>{date ? months[Number(month) - 1] : "Date"}</i>
      <b>{date ? Number(day) : "?"}</b>
      <small>{year ?? "to come"}</small>
    </span>
  );
}

function Card({ call, now, copy, checked }: { call: Call; now: number; copy?: boolean; checked?: string }) {
  const { state, label } = stateOf(call, now);
  const facts = [call.when, call.place].filter(Boolean).join(", ");
  return (
    <a
      className={`rc-card is-${state}`}
      href={call.url}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={copy ? -1 : undefined}
    >
      <Leaf date={call.date} />
      <span className="rc-words">
        <span className="rc-state">{label}</span>
        <strong>{call.title}</strong>
        {call.org && <span className="rc-org">{call.org}</span>}
        {facts && <span className="rc-facts">{facts}</span>}
        <span className="rc-tags">
          {call.publisher && <em>{call.publisher}</em>}
          {call.rank && <em>CORE {call.rank}</em>}
          {call.impactFactor !== undefined && <em>Impact factor {call.impactFactor}</em>}
          {call.citeScore !== undefined && <em>CiteScore {call.citeScore}</em>}
          {call.note && <em>{call.note}</em>}
        </span>
        {checked && <span className="rc-checked">Checked {indiaTime(checked)}</span>}
      </span>
      <ExternalLink className="rc-out" size={15} aria-label="Opens in a new tab" />
    </a>
  );
}

function Row({ name, href, calls, now, back }: { name: string; href: string; calls: Call[]; now: number; back: boolean }) {
  const cards = forRow(calls, now);
  const open = calls.filter((call) => stateOf(call, now).state === "open").length;
  // A short row is repeated so that the loop has no gap on wide screens.
  const loop = cards.length ? Array.from({ length: Math.ceil(7 / cards.length) }, () => cards).flat() : [];
  return (
    <section className="rc-row">
      <header>
        <h3>{name}</h3>
        <p>{open} open now</p>
        <a className="rc-all" href={href}>
          See all {calls.length} <ArrowRight size={16} aria-hidden="true" />
        </a>
      </header>
      <div className="rc-window">
        <div className={`rc-belt ${back ? "is-back" : ""}`} style={{ animationDuration: `${loop.length * 7}s` }}>
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy || undefined}>
              {loop.map((call, place) => (
                <li key={place} aria-hidden={copy || place >= cards.length || undefined}>
                  <Card call={call} now={now} copy={copy || place >= cards.length} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

function FullList({ calls, now, name, back, checked }: { calls: Call[]; now: number; name: string; back: string; checked: Map<string, string> }) {
  const [words, setWords] = useState("");
  const [show, setShow] = useState<"all" | "open" | "closed">("all");
  const [most, setMost] = useState(PAGE);
  const found = useMemo(() => {
    const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
    return calls.filter((call) => {
      if (show !== "all" && stateOf(call, now).state !== show) return false;
      const text = [call.title, call.org, call.publisher, call.place, call.note, call.when].join(" ").toLowerCase();
      return wanted.every((word) => text.includes(word));
    });
  }, [calls, now, show, words]);
  return (
    <section className="rc-full">
      <a className="rc-back" href={back}>
        <ArrowLeft size={16} aria-hidden="true" /> Back to all rows
      </a>
      <h2>{name}</h2>
      <div className="rc-tools">
        <label>
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search by topic, name or place"
            aria-label={`Search in ${name}`}
            value={words}
            onChange={(event) => {
              setWords(event.target.value);
              setMost(PAGE);
            }}
          />
        </label>
        <div role="group" aria-label="Which calls to show">
          {(["all", "open", "closed"] as const).map((value) => (
            <button key={value} type="button" aria-pressed={show === value} onClick={() => { setShow(value); setMost(PAGE); }}>
              {{ all: "All", open: "Open", closed: "Closed" }[value]}
            </button>
          ))}
        </div>
      </div>
      <p className="rc-count" role="status">{found.length} of {calls.length}, nearest date first</p>
      <ul className="rc-grid">
        {found.slice(0, most).map((call) => (
          <li key={call.id}><Card call={call} now={now} checked={checked.get(call.source)} /></li>
        ))}
      </ul>
      {found.length === 0 && <p className="rc-empty">Nothing matches. Try fewer words, or choose All.</p>}
      {found.length > most && (
        <button className="rc-more" type="button" onClick={() => setMost(most + PAGE)}>Show {Math.min(PAGE, found.length - most)} more</button>
      )}
    </section>
  );
}

/** Special issues, conferences and openings. The address after the # sign names the tab and the open list. */
export function CallsPage() {
  const [data, setData] = useState<Calls | "failed">();
  const [now, setNow] = useState(0);
  const [place, setPlace] = useState<string[]>([]);
  const [still, setStill] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let here = true;
    readCalls().then(
      (calls) => here && (setNow(Date.now()), setData(calls)),
      () => here && setData("failed"),
    );
    // Labels turn red by themselves while the page stays open.
    const clock = window.setInterval(() => setNow(Date.now()), 60_000);
    const follow = () => setPlace(window.location.hash.slice(1).split("/"));
    const change = () => {
      follow();
      top.current?.scrollIntoView({ block: "start" });
    };
    follow();
    window.addEventListener("hashchange", change);
    return () => {
      here = false;
      window.clearInterval(clock);
      window.removeEventListener("hashchange", change);
    };
  }, []);

  const refresh = useCallback((check: number) => {
    readCalls(check).then((calls) => setData(calls), () => undefined);
  }, []);
  const ready = data && data !== "failed" ? data : undefined;
  const openIn = (kind: string) => ready?.items.filter((call) => call.kind === kind && stateOf(call, now).state === "open").length;
  const section = sections.find((item) => item.kind === place[0]) ?? sections[0];
  const row = section.rows.find((item) => item.id === place[1]);
  const calls = data && data !== "failed" ? sortCalls(data.items.filter((call) => call.kind === section.kind), now) : [];
  const inRow = (id: string) => calls.filter((call) => call.groups.includes(id));

  return (
    <section className="page-section rc-page">
      <SeaHeading eyebrow="Updated twice a day" title="Research calls">
        Journal special issues, conferences, and PhD, postdoc and faculty openings in computing. Every card links to the call itself.<a className="rc-to-star" href="#sources" aria-label="Where the information comes from" onClick={(event) => { event.preventDefault(); document.querySelector(".rc-star")?.scrollIntoView({ block: "center" }); }}>*</a>
      </SeaHeading>
      {data !== "failed" && <CheckPanel data={ready} now={now} onNew={refresh} />}
      <div className="rc-bar" ref={top}>
        <nav aria-label="Kinds of calls">
          {sections.map((item) => {
            const Icon = icons[item.kind];
            return (
              <a key={item.kind} href={`#${item.kind}`} aria-current={item === section ? "true" : undefined}>
                <Icon size={24} aria-hidden="true" />
                <span>
                  <strong>{item.name}</strong>
                  <small>{ready ? `${openIn(item.kind)} open now` : "Loading"}</small>
                </span>
              </a>
            );
          })}
        </nav>
        <p className="rc-key">
          <span className="is-open">Open</span>
          <span className="is-closed">Closed</span>
          {!row && (
            <button type="button" onClick={() => setStill(!still)}>
              {still ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              {still ? "Move rows" : "Stop rows"}
            </button>
          )}
        </p>
      </div>
      {data === "failed" && <p className="rc-empty" role="alert">The list could not be loaded. Check your connection and reload the page.</p>}
      {data && data !== "failed" && (
        <>
          {row ? (
            <FullList key={`${section.kind}/${row.id}`} calls={inRow(row.id)} now={now} name={`${section.name}: ${row.name}`} back={`#${section.kind}`} checked={new Map(data.sources.map((source) => [source.id, source.checked]))} />
          ) : (
            <div className={still ? "rc-rows is-still" : "rc-rows"} key={section.kind}>
              {section.rows.map((item, number) => {
                const found = inRow(item.id);
                return found.length > 0 && (
                  <Row key={item.id} name={item.name} href={`#${section.kind}/${item.id}`} calls={found} now={now} back={number % 2 === 1} />
                );
              })}
            </div>
          )}
          <p className="rc-star">
            <b aria-hidden="true">*</b> The information on this page is collected from{" "}
            {data.sources.map((source, place) => (
              <span key={source.id}>
                {place > 0 && (place === data.sources.length - 1 ? " and " : ", ")}
                {source.id === "hand" ? `the ${source.name}` : <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>}
              </span>
            ))}
            . Organisers often change dates, so please check the official page before you submit or apply.
          </p>
        </>
      )}
    </section>
  );
}
