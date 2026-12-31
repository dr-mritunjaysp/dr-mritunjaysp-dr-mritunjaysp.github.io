"use client";

import {
  ArrowLeft, ArrowRight, Award, Banknote, BookOpen, BriefcaseBusiness, CalendarDays, ExternalLink, Globe, GraduationCap, HandCoins, Info,
  Landmark, Layers, Library, MapPin, Medal, Microscope, Newspaper, Pause, Plane, Play, School, Search, TrendingUp, Trophy, UserRoundCheck, X,
} from "lucide-react";
import { SiElsevier, SiIeee } from "react-icons/si";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { SeaHeading } from "../Sea";
import { sitePublicPath } from "../site-public-path";
import { CheckPanel } from "./CheckPanel";
import { NovaLogo } from "./NovaLogo";
import { SECTION_NAME } from "./name";
import { forRow, indiaTime, sections, sortCalls, stateOf, type Call, type Calls, type Kind } from "./model";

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

type Mark = ComponentType<{ size?: number; "aria-hidden"?: boolean | "true" }>;
const icons: Record<Kind, Mark> = { issues: Newspaper, conferences: CalendarDays, openings: GraduationCap, funding: HandCoins };
const rowIcons: Record<string, Mark> = {
  "issues/ieee": SiIeee, "issues/elsevier": SiElsevier, "issues/springer": BookOpen, "issues/other": Library,
  "conferences/india": MapPin, "conferences/astar": Trophy, "conferences/a": Medal, "conferences/b": Award, "conferences/more": Layers,
  "openings/india": MapPin, "openings/phd": GraduationCap, "openings/postdoc": Microscope, "openings/jobs": BriefcaseBusiness,
  "funding/india": MapPin, "funding/fellowships": UserRoundCheck, "funding/travel": Plane, "funding/world": Globe, "funding/us": Landmark,
};

const WEEK = 7 * 86_400_000;
const quick = [
  { id: "open", name: "Open now", fits: (call: Call, now: number) => stateOf(call, now).state === "open" },
  { id: "week", name: "Closing in 7 days", fits: (call: Call, now: number) => stateOf(call, now).state === "open" && Date.parse(call.ends!) - now < WEEK },
  { id: "india", name: "In India", fits: (call: Call) => call.groups.includes("india") },
  { id: "factor", name: "With impact factor", fits: (call: Call) => call.impactFactor !== undefined },
  { id: "top", name: "Rank A* and A", fits: (call: Call) => call.rank === "A*" || call.rank === "A" },
  { id: "closed", name: "Closed", fits: (call: Call, now: number) => stateOf(call, now).state === "closed" },
];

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
  const Org = call.kind === "issues" ? BookOpen : call.kind === "conferences" ? undefined : call.kind === "funding" ? Landmark : School;
  const facts = [call.when, call.place].filter(Boolean).join(", ");
  return (
    <a
      className={`rc-card is-${state} of-${call.kind}`}
      href={call.url}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={copy ? -1 : undefined}
    >
      <Leaf date={call.date} />
      <span className="rc-words">
        <span className="rc-state">{label}</span>
        <strong>{call.title}</strong>
        {call.org && <span className="rc-line rc-org">{Org && <Org size={15} aria-hidden="true" />}<span>{call.org}</span></span>}
        {facts && <span className="rc-line rc-facts"><MapPin size={15} aria-hidden="true" /><span>{facts}</span></span>}
        {call.amount && <span className="rc-line rc-amount"><Banknote size={15} aria-hidden="true" /><span>{call.amount}</span></span>}
        <span className="rc-tags">
          {call.impactFactor !== undefined && <em className="is-strong"><TrendingUp size={13} aria-hidden="true" />Impact factor {call.impactFactor}</em>}
          {call.rank && <em className="is-strong"><Trophy size={13} aria-hidden="true" />CORE {call.rank}</em>}
          {call.citeScore !== undefined && <em>CiteScore {call.citeScore}</em>}
          {call.publisher && <em>{call.publisher}</em>}
          {call.note && <em><Info size={13} aria-hidden="true" />{call.note}</em>}
        </span>
        {checked && <span className="rc-checked">Checked {indiaTime(checked)}</span>}
      </span>
      <ExternalLink className="rc-out" size={15} aria-label="Opens in a new tab" />
    </a>
  );
}

function Row({ name, icon: Icon, href, calls, now, back }: { name: string; icon: Mark; href: string; calls: Call[]; now: number; back: boolean }) {
  const cards = forRow(calls, now);
  const open = calls.filter((call) => stateOf(call, now).state === "open").length;
  // A short row is repeated so that the loop has no gap on wide screens.
  const loop = cards.length ? Array.from({ length: Math.ceil(7 / cards.length) }, () => cards).flat() : [];
  return (
    <section className="rc-row">
      <header>
        <span className="rc-badge"><Icon size={20} aria-hidden="true" /></span>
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

/** Everything that fits the search, the quick choices and the open list. */
function Results({ calls, now, name, back, checked, clear }: { calls: Call[]; now: number; name: string; back?: string; checked: Map<string, string>; clear?: () => void }) {
  const [most, setMost] = useState(PAGE);
  return (
    <section className="rc-full">
      {back && (
        <a className="rc-back" href={back}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to all rows
        </a>
      )}
      <h2>{name}</h2>
      <p className="rc-count" role="status">{calls.length} {calls.length === 1 ? "entry" : "entries"}, nearest date first</p>
      <ul className="rc-grid">
        {calls.slice(0, most).map((call) => (
          <li key={call.id}><Card call={call} now={now} checked={checked.get(call.source)} /></li>
        ))}
      </ul>
      {calls.length === 0 && <p className="rc-empty">Nothing matches. Try fewer words or fewer choices.</p>}
      {calls.length > most && (
        <button className="rc-more" type="button" onClick={() => setMost(most + PAGE)}>Show {Math.min(PAGE, calls.length - most)} more</button>
      )}
      {clear && <button className="rc-more" type="button" onClick={clear}><X size={16} aria-hidden="true" /> Clear the search</button>}
    </section>
  );
}

/** Special issues, conferences, openings and funding. The address after the # sign names the tab and the open list. */
export function CallsPage() {
  const [data, setData] = useState<Calls | "failed">();
  const [now, setNow] = useState(0);
  const [place, setPlace] = useState<string[]>([]);
  const [still, setStill] = useState(false);
  const [words, setWords] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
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
    readCalls(check).then((calls) => { setNow(Date.now()); setData(calls); }, () => undefined);
  }, []);
  const ready = data && data !== "failed" ? data : undefined;
  const section = sections.find((item) => item.kind === place[0]);
  const shown = section ?? sections[0];
  const row = section?.rows.find((item) => item.id === place[1]);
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
  // A search covers every kind of call; an open list keeps it inside that list.
  const pool = looking ? found : sorted;
  const inRow = (id: string) => pool.filter((call) => call.kind === shown.kind && call.groups.includes(id));
  const [onlyKind, setOnlyKind] = useState<Kind>();
  const results = onlyKind ? found.filter((call) => call.kind === onlyKind) : found;
  const count = (kind: Kind) => (looking && !row ? found : sorted).filter((call) => call.kind === kind && (looking || stateOf(call, now).state === "open")).length;
  const checked = new Map(ready?.sources.map((source) => [source.id, source.checked]));
  const clear = () => { setWords(""); setChosen([]); setOnlyKind(undefined); };

  return (
    <section className="page-section rc-page">
      <SeaHeading eyebrow="Updated twice a day" title={<span className="nova-name"><NovaLogo size={58} />{SECTION_NAME}</span>}>
        Special issues, conferences, PhD and postdoc places, jobs and research funding in computing. Every card links to the call itself.<a className="rc-to-star" href="#sources" aria-label="Where the information comes from" onClick={(event) => { event.preventDefault(); document.querySelector(".rc-star")?.scrollIntoView({ block: "center" }); }}>*</a>
      </SeaHeading>
      <div className="rc-find">
        <label>
          <Search size={22} aria-hidden="true" />
          <input
            type="search"
            placeholder={ready ? `Search ${ready.items.length} entries by topic, name or place` : "Search by topic, name or place"}
            aria-label="Search all entries"
            value={words}
            onChange={(event) => setWords(event.target.value)}
          />
          {looking && <button type="button" onClick={clear} aria-label="Clear the search"><X size={18} aria-hidden="true" /></button>}
        </label>
        <div role="group" aria-label="Quick choices">
          {quick.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === "closed" ? "is-closed" : item.id === "open" ? "is-open" : undefined}
              aria-pressed={chosen.includes(item.id)}
              onClick={() => setChosen(chosen.includes(item.id) ? chosen.filter((id) => id !== item.id) : [...chosen, item.id])}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <nav className="rc-kinds" aria-label="Kinds of calls" ref={top}>
        {sections.map((item) => {
          const Icon = icons[item.kind];
          const on = looking && !row ? item.kind === onlyKind : item === shown;
          return (
            <a
              key={item.kind}
              className={`of-${item.kind}`}
              href={`#${item.kind}`}
              aria-current={on ? "true" : undefined}
              onClick={(event) => {
                if (!looking || row) return;
                event.preventDefault();
                setOnlyKind(on ? undefined : item.kind);
              }}
            >
              <span className="rc-badge"><Icon size={26} aria-hidden="true" /></span>
              <span>
                <strong>{item.name}</strong>
                <small>{!ready ? "Loading" : looking && !row ? `${count(item.kind)} found` : `${count(item.kind)} open now`}</small>
              </span>
            </a>
          );
        })}
      </nav>
      {data !== "failed" && <CheckPanel data={ready} now={now} setUp={place[0] === "owner"} onNew={refresh} />}
      {data === "failed" && <p className="rc-empty" role="alert">The list could not be loaded. Check your connection and reload the page.</p>}
      {!data && (
        <div className="rc-ghosts" aria-hidden="true">{Array.from({ length: 6 }, (_, item) => <i key={item} />)}</div>
      )}
      {ready && (
        <>
          {row || looking ? (
            <Results
              key={`${place.join("/")} ${words} ${chosen.join()} ${onlyKind}`}
              calls={row ? inRow(row.id) : results}
              now={now}
              name={row ? `${shown.name}: ${row.name}` : "Search results"}
              back={row && `#${shown.kind}`}
              checked={checked}
              clear={looking ? clear : undefined}
            />
          ) : (
            <div className={`rc-rows of-${shown.kind}${still ? " is-still" : ""}`} key={shown.kind}>
              <p className="rc-key">
                <span className="is-open">Open</span>
                <span className="is-closed">Closed</span>
                <button type="button" onClick={() => setStill(!still)}>
                  {still ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
                  {still ? "Move rows" : "Stop rows"}
                </button>
              </p>
              {shown.rows.map((item, number) => {
                const calls = inRow(item.id);
                return calls.length > 0 && (
                  <Row key={item.id} name={item.name} icon={rowIcons[`${shown.kind}/${item.id}`] ?? Layers} href={`#${shown.kind}/${item.id}`} calls={calls} now={now} back={number % 2 === 1} />
                );
              })}
            </div>
          )}
          <p className="rc-star">
            <b aria-hidden="true">*</b> The information on this page is collected from{" "}
            {ready.sources.map((source, number) => (
              <span key={source.id}>
                {number > 0 && (number === ready.sources.length - 1 ? " and " : ", ")}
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
