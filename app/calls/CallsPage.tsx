"use client";

import { ArrowLeft, ArrowRight, Bookmark, CalendarPlus, Compass, Layers, Pause, Play, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SeaBanner } from "../Sea";
import { sitePublicPath } from "../site-public-path";
import { CheckPanel } from "./CheckPanel";
import { Sky } from "./SkyView";
import { CallCard, CallLine } from "./CallCard";
import { NovaEmblem } from "./NovaLogo";
import { icons, rowIcons, type Mark } from "./icons";
import { calendarFile, useSaved } from "./saved";
import { SECTION_NAME } from "./name";
import { forRow, sections, sortCalls, stateOf, type Call, type Calls } from "./model";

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

const WEEK = 7 * 86_400_000;
const quick = [
  { id: "open", name: "Open now", fits: (call: Call, now: number) => stateOf(call, now).state === "open" },
  { id: "week", name: "Closing in 7 days", fits: (call: Call, now: number) => stateOf(call, now).state === "open" && Date.parse(call.ends!) - now < WEEK },
  { id: "india", name: "In India", fits: (call: Call) => call.groups.includes("india") },
  { id: "factor", name: "With impact factor", fits: (call: Call) => call.impactFactor !== undefined },
  { id: "top", name: "Rank A* and A", fits: (call: Call) => call.rank === "A*" || call.rank === "A" },
  { id: "closed", name: "Closed", fits: (call: Call, now: number) => stateOf(call, now).state === "closed" },
];

function Row({ name, icon: Icon, href, calls, now, back }: { name: string; icon: Mark; href: string; calls: Call[]; now: number; back: boolean }) {
  const cards = forRow(calls, now);
  const open = calls.filter((call) => stateOf(call, now).state === "open").length;
  // A short row is repeated so that the loop has no gap on wide screens.
  const loop = cards.length ? Array.from({ length: Math.ceil(7 / cards.length) }, () => cards).flat() : [];
  return (
    <section className={`rc-row of-${href.slice(1).split("/")[0]}`}>
      <header>
        <Icon size={24} aria-hidden="true" />
        <h3>{name}</h3>
        <p>{open} open now</p>
        <a className="rc-all" href={href}>
          See all {calls.length} <ArrowRight size={16} aria-hidden="true" />
        </a>
      </header>
      <div className="rc-window">
        <div className={`rc-belt ${back ? "is-back" : ""}`} style={{ animationDuration: `${loop.length * 8}s` }}>
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy || undefined}>
              {loop.map((call, place) => (
                <li key={place} aria-hidden={copy || place >= cards.length || undefined}>
                  <CallCard call={call} now={now} copy={copy || place >= cards.length} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The calls of a list under the month in which they close. */
function List({ calls, now, name, back, checked, saved }: { calls: Call[]; now: number; name: string; back?: string; checked: Map<string, string>; saved?: boolean }) {
  const [most, setMost] = useState(PAGE);
  const months: { name: string; calls: Call[] }[] = [];
  for (const call of calls.slice(0, most)) {
    const { state } = stateOf(call, now);
    const month = state === "closed" ? "Closed" : call.date ? new Date(call.date).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : "No date given";
    if (months.at(-1)?.name === month) months.at(-1)!.calls.push(call);
    else months.push({ name: month, calls: [call] });
  }
  const toCalendar = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([calendarFile(calls, new Date())], { type: "text/calendar" }));
    link.download = "scholarnova-dates.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  };
  return (
    <section className="rc-full">
      {back && <a className="rc-back" href={back}><ArrowLeft size={16} aria-hidden="true" /> Back to all rows</a>}
      <header>
        <h2>{name}</h2>
        <p role="status">{calls.length} {calls.length === 1 ? "entry" : "entries"}</p>
        {saved && calls.some((call) => call.date) && (
          <button type="button" onClick={toCalendar}><CalendarPlus size={17} aria-hidden="true" /> Add the dates to my calendar</button>
        )}
      </header>
      {months.map((month, place) => (
        <section className="rc-month" key={`${month.name} ${place}`}>
          <h3>{month.name}</h3>
          <div>{month.calls.map((call) => <CallLine key={call.id} call={call} now={now} checked={checked.get(call.source)} />)}</div>
        </section>
      ))}
      {calls.length === 0 && (
        <p className="rc-empty">{saved ? "Nothing saved yet. Press Save on any call and it appears here. Your saved calls stay in this browser." : "Nothing matches. Try fewer words or fewer choices."}</p>
      )}
      {calls.length > most && (
        <button className="rc-more" type="button" onClick={() => setMost(most + PAGE)}>Show {Math.min(PAGE, calls.length - most)} more</button>
      )}
    </section>
  );
}

const picks = [
  { kind: "conferences", id: "india", name: "Conferences in India" },
  { kind: "issues", id: "ieee", name: "IEEE special issues" },
  { kind: "openings", id: "india", name: "PhD, postdoc and jobs in India" },
  { kind: "conferences", id: "astar", name: "Rank A* conferences" },
  { kind: "funding", id: "fellowships", name: "Fellowships" },
];

/** Special issues, conferences, openings and funding. The address after the # sign names the tab and the open list. */
export function CallsPage() {
  const [data, setData] = useState<Calls | "failed">();
  const [now, setNow] = useState(0);
  const [place, setPlace] = useState<string[]>([]);
  const [still, setStill] = useState(false);
  const [words, setWords] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const bar = useRef<HTMLDivElement>(null);
  const saved = useSaved();

  useEffect(() => {
    let here = true;
    const follow = () => {
      const next = window.location.hash.slice(1).split("/");
      setPlace(next);
      if (next[0]) (next[0] === "owner" ? document.querySelector(".rc-check") : bar.current)?.scrollIntoView({ block: next[0] === "owner" ? "center" : "start" });
    };
    readCalls().then(
      (calls) => {
        if (!here) return;
        setNow(Date.now());
        setData(calls);
        // The page has its full height only now, so a direct link lands again.
        if (window.location.hash && window.scrollY > 0) window.setTimeout(follow, 60);
      },
      () => here && setData("failed"),
    );
    // Labels turn red by themselves while the page stays open.
    const clock = window.setInterval(() => setNow(Date.now()), 60_000);
    follow();
    window.addEventListener("hashchange", follow);
    return () => {
      here = false;
      window.clearInterval(clock);
      window.removeEventListener("hashchange", follow);
    };
  }, []);

  const refresh = useCallback((check: number) => {
    readCalls(check).then((calls) => { setNow(Date.now()); setData(calls); }, () => undefined);
  }, []);
  const ready = data && data !== "failed" ? data : undefined;
  const section = sections.find((item) => item.kind === place[0]);
  const row = section?.rows.find((item) => item.id === place[1]);
  const mine = place[0] === "saved";
  const looking = Boolean(words.trim()) || chosen.length > 0;

  const sorted = useMemo(() => sortCalls(ready?.items ?? [], now), [ready, now]);
  const found = useMemo(() => {
    const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
    const rules = quick.filter((item) => chosen.includes(item.id));
    return sorted.filter((call) => {
      if (!rules.every((rule) => rule.fits(call, now))) return false;
      const text = [call.title, call.org, call.publisher, call.place, call.note, call.when, call.rank && `core ${call.rank}`].join(" ").toLowerCase();
      return wanted.every((word) => text.includes(word));
    });
  }, [sorted, words, chosen, now]);
  const lit = useMemo(() => {
    const only = sections.find((item) => item.kind === place[0])?.kind;
    return looking || only ? new Set(found.filter((call) => !only || call.kind === only).map((call) => call.id)) : undefined;
  }, [looking, found, place]);

  const isOpen = (call: Call) => stateOf(call, now).state === "open";
  const inRow = (kind: string, id: string) => found.filter((call) => call.kind === kind && call.groups.includes(id));
  const results = mine ? found.filter((call) => saved.includes(call.id)) : row ? inRow(section!.kind, row.id) : section ? found.filter((call) => call.kind === section.kind) : found;
  // One call of each kind for each day, so that a busy day does not fill the list.
  const days = new Set<string>();
  const soon = sorted.filter((call) => isOpen(call) && !days.has(`${call.kind} ${call.date}`) && days.add(`${call.kind} ${call.date}`)).slice(0, 6);
  // One call for each journal, so that one busy journal does not fill the list.
  const journals = new Set<string | undefined>();
  const leading = sorted
    .filter((call) => call.impactFactor !== undefined && isOpen(call))
    .sort((a, b) => b.impactFactor! - a.impactFactor!)
    .filter((call) => !journals.has(call.org) && journals.add(call.org)).slice(0, 6);
  const checked = new Map(ready?.sources.map((source) => [source.id, source.checked]));
  const clear = () => { setWords(""); setChosen([]); };
  const look = (value: string) => {
    if (!looking && value && bar.current && bar.current.getBoundingClientRect().top > 200) bar.current.scrollIntoView({ block: "start" });
    setWords(value);
  };
  const tabs = [
    { id: "discover", name: "Discover", icon: Compass as Mark, on: !section && !mine, count: looking ? found.length : undefined },
    ...sections.map((item) => ({ id: item.kind as string, name: item.name, icon: icons[item.kind], on: item === section, count: ready && found.filter((call) => call.kind === item.kind && (looking || isOpen(call))).length })),
    { id: "saved", name: "Saved", icon: Bookmark as Mark, on: mine, count: saved.length || undefined },
  ];
  const mover = (
    <button type="button" className="rc-mover" onClick={() => setStill(!still)}>
      {still ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
      {still ? "Move rows" : "Stop rows"}
    </button>
  );

  return (
    <section className="page-section rc-page">
      <div className="page-intro tool-heading rc-hero">
        <SeaBanner />
        <NovaEmblem />
        <div>
          <h1 className="page-intro-title">{SECTION_NAME}</h1>
          <p>
            Find your next call, conference, position or grant in computing.
            <a className="rc-to-star" href="#sources" aria-label="Where the information comes from" onClick={(event) => { event.preventDefault(); document.querySelector(".rc-star")?.scrollIntoView({ block: "center" }); }}>*</a>
          </p>
        </div>
      </div>
      <div className="rc-night">
        <Sky calls={sorted} lit={lit} now={now} />
        <p className="rc-legend">Each star is an open call. The further right it is, the more time you have. Bigger stars have a higher impact factor or rank.</p>
        {data !== "failed" && <CheckPanel data={ready} now={now} setUp={place[0] === "owner"} onNew={refresh} />}
      </div>

      <div className="rc-bar" ref={bar}>
        <nav aria-label="Kinds of calls">
          {tabs.map(({ id, name, icon: Icon, on, count }) => (
            <a key={id} className={`of-${id}`} href={`#${id}`} aria-current={on ? "true" : undefined}>
              <Icon size={19} aria-hidden="true" />{name}{count !== undefined && <small>{count}</small>}
            </a>
          ))}
        </nav>
        <label>
          <Search size={20} aria-hidden="true" />
          <input type="search" placeholder="Topic, journal, place" aria-label="Search all entries" value={words} onChange={(event) => look(event.target.value)} />
          {looking && <button type="button" onClick={clear} aria-label="Clear the search"><X size={18} aria-hidden="true" /></button>}
        </label>
      </div>
      <div className="rc-quick" role="group" aria-label="Quick choices">
        {quick.map((item) => (
          <button key={item.id} type="button" className={`is-${item.id}`} aria-pressed={chosen.includes(item.id)} onClick={() => setChosen(chosen.includes(item.id) ? chosen.filter((id) => id !== item.id) : [...chosen, item.id])}>
            {item.name}
          </button>
        ))}
      </div>

      {data === "failed" && <p className="rc-empty" role="alert">The list could not be loaded. Check your connection and reload the page.</p>}
      {!data && <div className="rc-ghosts" aria-hidden="true">{Array.from({ length: 6 }, (_, item) => <i key={item} />)}</div>}
      {ready && (
        <>
          {row || looking || mine ? (
            <List
              key={`${place.join("/")} ${words} ${chosen.join()}`}
              calls={results}
              now={now}
              name={mine ? "Saved" : row ? `${section!.name}: ${row.name}` : section ? `Search in ${section.name}` : "Search results"}
              back={row && `#${section!.kind}`}
              checked={checked}
              saved={mine && !looking}
            />
          ) : section ? (
            <div className={still ? "rc-rows is-still" : "rc-rows"} key={section.kind}>
              {mover}
              {section.rows.map((item, number) => {
                const calls = inRow(section.kind, item.id);
                return calls.length > 0 && (
                  <Row key={item.id} name={item.name} icon={rowIcons[`${section.kind}/${item.id}`] ?? Layers} href={`#${section.kind}/${item.id}`} calls={calls} now={now} back={number % 2 === 1} />
                );
              })}
            </div>
          ) : (
            <div className={still ? "rc-rows is-still" : "rc-rows"}>
              <div className="rc-two">
                <section>
                  <h2>Closing soon</h2>
                  {soon.map((call) => <CallLine key={call.id} call={call} now={now} brief />)}
                </section>
                <section>
                  <h2>Highest impact factor</h2>
                  {leading.map((call) => <CallLine key={call.id} call={call} now={now} brief />)}
                </section>
              </div>
              {mover}
              {picks.map((item, number) => {
                const calls = inRow(item.kind, item.id);
                return calls.length > 0 && (
                  <Row key={item.name} name={item.name} icon={rowIcons[`${item.kind}/${item.id}`]} href={`#${item.kind}/${item.id}`} calls={calls} now={now} back={number % 2 === 1} />
                );
              })}
            </div>
          )}
          <p className="rc-star">
            <b aria-hidden="true">*</b> Collected from{" "}
            {ready.sources.map((source, number) => (
              <span key={source.id}>
                {number > 0 && (number === ready.sources.length - 1 ? " and " : ", ")}
                {source.id === "hand" ? `the ${source.name}` : <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>}
              </span>
            ))}
            . Dates can change, so check the official page before you submit or apply.
          </p>
        </>
      )}
    </section>
  );
}
