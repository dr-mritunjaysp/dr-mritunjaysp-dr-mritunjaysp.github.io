"use client";

import { Bookmark, CalendarPlus, CheckCheck, ChevronLeft, ChevronRight, ExternalLink, EyeOff, Mail, MailOpen, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SeaBanner } from "../Sea";
import { sitePublicPath } from "../site-public-path";
import { CheckPanel } from "./CheckPanel";
import { icons } from "./icons";
import { leafDay, meritOf, sections, sortCalls, stateOf, timeLeft, type Call, type Calls, type Details, type Kind } from "./model";
import { SECTION_NAME } from "./name";
import { NovaEmblem } from "./NovaLogo";
import { nameOf, Reader, toCalendar } from "./Reader";
import { hiddenCalls, readCallIds, savedCalls } from "./saved";
import { weight } from "./sky";
import { Sky } from "./SkyView";
import { SourceNote } from "./SourceNote";

/** The twice-daily job saves here first, so the page is fresh without rebuilding the website. */
const FRESH = "https://raw.githubusercontent.com/dr-mritunjaysp/dr-mritunjaysp-dr-mritunjaysp.github.io/main/public";
const LIST = "/data/research-calls.json";
const DETAILS = "/data/research-details.json";

async function read<T>(url: string): Promise<T> {
  const answer = await fetch(url, { cache: "no-cache", signal: AbortSignal.timeout(12_000) });
  if (!answer.ok) throw new Error(String(answer.status));
  return (await answer.json()) as T;
}

const both = async <T,>(file: string, mark = "") =>
  (await Promise.allSettled([read<T>(FRESH + file + mark), read<T>(sitePublicPath(file))])).flatMap((copy) => (copy.status === "fulfilled" ? [copy.value] : []));

/** The newer of the two copies; either one is enough. After a check, its number asks GitHub for the new file. */
async function readCalls(check?: number): Promise<Calls> {
  const good = (await both<Calls>(LIST, check ? `?check=${check}` : "")).filter((copy) => Array.isArray(copy.items));
  if (!good.length) throw new Error("No copy could be read");
  return good.sort((a, b) => b.updated.localeCompare(a.updated))[0];
}

const WEEK = 7 * 86_400_000;
const isOpen = (call: Call, now: number) => stateOf(call, now).state === "open";
type Rule = { id: string; name: string; for?: Kind; fits: (call: Call, now: number, isRead: boolean) => boolean };
const rules: Rule[] = [
  { id: "week", name: "Closing this week", fits: (call, now) => isOpen(call, now) && Date.parse(call.ends!) - now < WEEK },
  { id: "factor", name: "High impact factor", for: "issues", fits: (call) => (call.impactFactor ?? 0) >= 5 },
  { id: "unread", name: "Unread", fits: (_call, _now, isRead) => !isRead },
];

/** "Dehradun, India" from a longer address. */
const placeOf = (call: Call) => (call.place && /, India\b/.test(call.place) ? `${call.place.replace(/, India.*/, "").split(", ").at(-1)}, India` : call.place);
const under = (call: Call) => (call.kind === "conferences" ? placeOf(call) ?? call.org : call.org ?? call.publisher);
const short = (call: Call) => (call.date ? leafDay(call.date) : "No date");

/** The columns of a list, by what it holds. */
const columns: Record<Kind | "mixed", { heads: string[]; cells: (call: Call) => (string | number | undefined)[] }> = {
  issues: { heads: ["Topic", "Journal", "Publisher", "Impact factor"], cells: (call) => [call.org, call.publisher, call.impactFactor] },
  conferences: { heads: ["Conference", "Place", "Held on", "Rank"], cells: (call) => [placeOf(call), call.when, call.rank] },
  openings: { heads: ["Position", "Institution", "Place", ""], cells: (call) => [call.org, placeOf(call)] },
  funding: { heads: ["Grant", "Offered by", "Amount", ""], cells: (call) => [call.org, call.amount] },
  mixed: { heads: ["Topic", "Journal, place or institution", "Kind", "Impact or rank"], cells: (call) => [under(call), nameOf(call), call.impactFactor ?? call.rank] },
};

/** The first entries of a column: near dates, well-known names and not the same journal twice. */
function front(calls: Call[], kind: Kind, now: number): Call[] {
  const had = new Set<string | undefined>();
  const open = calls.filter((call) => call.kind === kind && isOpen(call, now) && Date.parse(call.ends!) - now > 2 * 86_400_000);
  const good = open.filter((call) => (kind === "issues" ? call.impactFactor : kind === "conferences" ? /^A/.test(call.rank ?? "") || call.groups.includes("india") : true));
  return [...good, ...open].filter((call) => !had.has(call.org) && had.add(call.org)).slice(0, 5);
}

type RowDoes = { open: (call: Call) => void; pick: (call: Call) => void; save: (call: Call) => void; read: (call: Call) => void; hide: (call: Call) => void };

type Mail = { call: Call; now: number; isRead: boolean; saved: boolean; does: RowDoes };

function Save({ call, saved, does }: Pick<Mail, "call" | "saved" | "does">) {
  return <button type="button" className="sn-keep" aria-pressed={saved} aria-label={`${saved ? "Saved" : "Save"}: ${call.title}`} onClick={() => does.save(call)}><Bookmark size={19} aria-hidden="true" /></button>;
}

function Title({ call, isRead, does }: Pick<Mail, "call" | "isRead" | "does">) {
  return <button type="button" className="sn-title" onClick={() => does.open(call)}>{!isRead && <em>Unread: </em>}<span>{call.title}</span></button>;
}

/** One entry of a column on the first page. */
function Item({ call, now, isRead, saved, does }: Mail) {
  const merit = call.kind === "openings" ? undefined : meritOf(call);
  return (
    <li className={`is-${stateOf(call, now).state}${isRead ? " is-read" : ""}`}>
      <Title call={call} isRead={isRead} does={does} />
      <Save call={call} saved={saved} does={does} />
      <p>{under(call)}</p>
      <div><b>{short(call).replace(/ 20\d\d$/, "")}</b><span className="sn-left">{timeLeft(call, now)}</span>{merit && <i>{merit.replace("CORE rank", "Rank")}</i>}</div>
    </li>
  );
}

/** One line of a list. On a touch screen it is pulled right to save it and left to hide it. */
function Row({ call, now, isRead, saved, does, picked, kind }: Mail & { picked?: boolean; kind: Kind | "mixed" }) {
  const { state } = stateOf(call, now);
  const from = useRef<{ x: number; y: number; go: boolean } | undefined>(undefined);
  const [pull, setPull] = useState(0);
  const cells = columns[kind].cells(call);
  const merit = meritOf(call);
  const [day, year] = [short(call).replace(/ 20\d\d$/, ""), call.date?.slice(0, 4)];
  return (
    <li
      className={`sn-row of-${call.kind} is-${state}${isRead ? " is-read" : ""}${picked ? " is-picked" : ""}${pull ? (pull > 0 ? " is-saving" : " is-hiding") : ""}`}
      onTouchStart={(event) => { from.current = { x: event.touches[0].clientX, y: event.touches[0].clientY, go: false }; }}
      onTouchMove={(event) => {
        const start = from.current;
        if (!start) return;
        const [x, y] = [event.touches[0].clientX - start.x, event.touches[0].clientY - start.y];
        if (!start.go && Math.abs(y) > 10) from.current = undefined;
        else if (start.go || Math.abs(x) > 14) { start.go = true; setPull(Math.max(-130, Math.min(130, x))); }
      }}
      onTouchEnd={() => {
        if (pull > 90) does.save(call);
        if (pull < -90) does.hide(call);
        from.current = undefined;
        setPull(0);
      }}
      onTouchCancel={() => { from.current = undefined; setPull(0); }}
    >
      <span className="sn-under" aria-hidden="true"><Bookmark size={20} /><EyeOff size={20} /></span>
      <div className="sn-line" style={pull ? { transform: `translateX(${pull}px)`, transition: "none" } : undefined}>
        {picked !== undefined && <label className="sn-tick"><input type="checkbox" checked={picked} aria-label={`Select: ${call.title}`} onChange={() => does.pick(call)} /></label>}
        <b className="sn-date">{day}{year && <span> {year}</span>}</b>
        <span className="sn-left">{call.date || call.opens ? timeLeft(call, now) : "Open"}</span>
        <div className="sn-topic">
          {kind === "mixed" && <small>{nameOf(call)}</small>}
          <Title call={call} isRead={isRead} does={does} />
          {call.kind === "conferences" && <p>{call.org}</p>}
        </div>
        {cells.map((cell, at) => <span key={at} className={`sn-cell of-${at}`}>{cell}</span>)}
        <p className="sn-org">{under(call)}</p>
        {merit && <p className="sn-merit">{merit.replace("CORE rank", "Rank")}</p>}
        <Save call={call} saved={saved} does={does} />
        <span className="sn-quick">
          <button type="button" title={isRead ? "Mark as unread" : "Mark as read"} aria-label={isRead ? "Mark as unread" : "Mark as read"} onClick={() => does.read(call)}>{isRead ? <Mail size={18} aria-hidden="true" /> : <MailOpen size={18} aria-hidden="true" />}</button>
          <button type="button" title="Hide" aria-label="Hide" onClick={() => does.hide(call)}><EyeOff size={18} aria-hidden="true" /></button>
          <a href={call.url} target="_blank" rel="noopener noreferrer" title="Open the official page" aria-label="Open the official page"><ExternalLink size={18} aria-hidden="true" /></a>
        </span>
      </div>
    </li>
  );
}

/** Calls that a reader of this one may want: the same journal or place first, then shared words of the title. */
function similar(call: Call, all: Call[], now: number): Call[] {
  const plain = new Set(["with", "from", "special", "issue", "international", "conference", "ieee", "advances", "based", "systems", "applications", "research", "position", "2027", "2026", "their", "next", "generation"]);
  const words = (text: string) => new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 3 && !plain.has(word)));
  const mine = words(`${call.title} ${call.kind === "conferences" ? call.org : ""}`);
  return all
    .filter((item) => item.id !== call.id && item.kind === call.kind && isOpen(item, now))
    .map((item) => ({ item, near: [...words(`${item.title} ${item.kind === "conferences" ? item.org : ""}`)].filter((word) => mine.has(word)).length * 2 + (item.org === call.org ? 1 : 0) }))
    .filter(({ near }) => near > 0)
    .sort((a, b) => b.near - a.near)
    .slice(0, 4)
    .map(({ item }) => item);
}

type Place = { folder: string; group?: string; shown?: string };
const parse = (hash: string): Place => {
  const parts = hash.replace(/^#/, "").split("/").filter(Boolean);
  const last = parts.at(-1)?.startsWith("~") ? decodeURIComponent(parts.pop()!.slice(1)) : undefined;
  return { folder: parts[0] ?? "discover", group: parts[1], shown: last };
};

/**
 * Four columns, one for each thing a visitor may look for, then a table for each. A call opens inside the page.
 * It is a list of special issues, conferences, openings and funding. The address after the # sign names the folder,
 * the group in it and, after ~, the opened call, so the back button of a phone returns to the list.
 */
export function CallsPage() {
  const [data, setData] = useState<Calls | "failed">();
  const [details, setDetails] = useState<Record<string, Details> | "none">();
  const [now, setNow] = useState(0);
  const [place, setPlace] = useState<Place>({ folder: "discover" });
  const [words, setWords] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [order, setOrder] = useState("date");
  const [first, setFirst] = useState(0);
  const [size, setSize] = useState(25);
  const [picked, setPicked] = useState<string[]>([]);
  const [told, setTold] = useState<{ text: string; undo?: () => void }>();
  const saved = new Set(savedCalls.use());
  const seen = new Set(readCallIds.use());
  const hidden = new Set(hiddenCalls.use());
  const list = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLElement>(null);
  const scrolled = useRef(0);
  const inside = useRef(false);
  const asked = useRef(false);

  useEffect(() => {
    let here = true;
    const follow = () => {
      setPlace((old) => {
        const next = parse(window.location.hash);
        if (next.folder !== old.folder || next.group !== old.group) { setFirst(0); setPicked([]); }
        return next;
      });
    };
    readCalls().then(
      (calls) => { if (here) { setNow(Date.now()); setData(calls); } },
      () => here && setData("failed"),
    );
    // Labels turn red by themselves while the page stays open.
    const clock = window.setInterval(() => setNow(Date.now()), 60_000);
    const start = window.setTimeout(() => {
      if (window.innerWidth < 700) setSize(12);
    }, 0);
    follow();
    window.addEventListener("hashchange", follow);
    return () => {
      here = false;
      window.clearInterval(clock);
      window.clearTimeout(start);
      window.removeEventListener("hashchange", follow);
    };
  }, []);

  // The details are a larger file, so it is loaded with the first opened call.
  useEffect(() => {
    if (!place.shown || asked.current) return;
    asked.current = true;
    both<Record<string, Details>>(DETAILS).then((copies) => setDetails(copies.length ? Object.assign({}, ...copies.reverse()) : "none"));
  }, [place.shown]);

  useEffect(() => {
    if (!told) return;
    const leave = window.setTimeout(() => setTold(undefined), 7000);
    return () => window.clearTimeout(leave);
  }, [told]);

  /** Loads the newest saved list and gives back when it was made. */
  const refresh = useCallback(async (check: number) => {
    const calls = await readCalls(check);
    setNow(Date.now());
    setData(calls);
    asked.current = false;
    return calls.updated;
  }, []);

  const ready = data && data !== "failed" ? data : undefined;
  const sorted = useMemo(() => sortCalls(ready?.items ?? [], now), [ready, now]);
  const section = sections.find((item) => item.kind === place.folder);
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  // Words in the search look through everything, whatever page was open.
  const view = wanted.length ? "search" : section ? section.kind : ["saved", "hidden"].includes(place.folder) ? place.folder : "home";
  const group = place.group;
  const kind = view === section?.kind ? section.kind : "mixed";

  const visible = sorted.filter((call) => !hidden.has(call.id));
  const current = visible.filter((call) => stateOf(call, now).state !== "closed");
  const inView = (call: Call) => {
    if (view === "hidden") return hidden.has(call.id);
    if (hidden.has(call.id)) return false;
    if (view === "saved") return saved.has(call.id);
    if (view === "search") {
      const text = [call.title, call.org, call.publisher, call.place, call.note, call.when, call.rank && `core ${call.rank}`].join(" ").toLowerCase();
      return wanted.every((word) => text.includes(word));
    }
    const closed = stateOf(call, now).state === "closed";
    return call.kind === view && closed === (group === "closed") && (!group || group === "closed" || call.groups.includes(group));
  };
  const found = view === "home" ? [] : sorted.filter((call) => inView(call) && rules.every((rule) => !chosen.includes(rule.id) || rule.fits(call, now, seen.has(call.id) && call.id !== place.shown)));
  if (order === "merit") found.sort((a, b) => Number(isOpen(b, now)) - Number(isOpen(a, now)) || (b.impactFactor ?? weight(b) * 15) - (a.impactFactor ?? weight(a) * 15));
  if (order === "name") found.sort((a, b) => a.title.localeCompare(b.title));
  const start = Math.min(first, Math.max(0, Math.floor((found.length - 1) / size) * size));
  const rows = found.slice(start, start + size);
  const shown = place.shown ? sorted.find((call) => call.id === place.shown) : undefined;
  const at = shown ? found.findIndex((call) => call.id === shown.id) : -1;
  // In a list, the graph below lights only the stars of that list.
  const lit = view === "home" ? undefined : new Set(found.map((call) => call.id));
  const total = (id: Kind) => current.filter((call) => call.kind === id).length;
  const address = [section?.kind ?? (view === "search" ? "discover" : place.folder), group].filter(Boolean).join("/");
  const open = (call: Call) => {
    if (!place.shown) scrolled.current = window.scrollY;
    readCallIds.set([call.id], true);
    const next = `#${address}/~${encodeURIComponent(call.id)}`;
    if (place.shown) {
      window.history.replaceState(null, "", next);
      setPlace(parse(next));
    } else {
      inside.current = true;
      window.location.assign(next);
    }
  };
  const back = () => {
    if (inside.current) window.history.back();
    else window.location.assign(`#${address}`);
    inside.current = false;
  };

  // The opened call takes the place of the list; going back returns to the same line.
  const showing = Boolean(shown);
  useEffect(() => {
    if (showing) window.scrollTo({ top: 0, behavior: "instant" });
    else if (scrolled.current) window.scrollTo({ top: scrolled.current, behavior: "instant" });
  }, [showing, place.shown]);
  // A direct link to a call also counts as opened.
  const direct = shown && !seen.has(shown.id) ? shown.id : undefined;
  const lately = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (direct && lately.current !== direct) readCallIds.set([direct], true);
    lately.current = place.shown;
  }, [direct, place.shown]);

  const count = (ids: string[]) => (ids.length === 1 ? "1 call" : `${ids.length} calls`);
  const act = (keep: typeof savedCalls, had: Set<string>, ids: string[], on: boolean, text: string) => {
    const changed = ids.filter((id) => had.has(id) !== on);
    keep.set(ids, on);
    setPicked([]);
    setTold({ text, undo: () => { keep.set(changed, !on); setTold(undefined); } });
  };
  const save = (ids: string[], on: boolean) => act(savedCalls, saved, ids, on, on ? `${count(ids)} saved` : `${count(ids)} taken out of Saved`);
  const mark = (ids: string[], on: boolean) => act(readCallIds, seen, ids, on, `${count(ids)} marked as ${on ? "read" : "unread"}`);
  const hide = (ids: string[], on: boolean) => act(hiddenCalls, hidden, ids, on, on ? `${count(ids)} hidden` : `${count(ids)} shown again`);
  const does: RowDoes = {
    open,
    pick: (call) => setPicked(picked.includes(call.id) ? picked.filter((id) => id !== call.id) : [...picked, call.id]),
    save: (call) => save([call.id], !saved.has(call.id)),
    read: (call) => mark([call.id], !seen.has(call.id)),
    hide: (call) => hide([call.id], !hidden.has(call.id)),
  };
  const turn = (next: number) => {
    setFirst(next);
    setPicked([]);
    list.current?.scrollIntoView({ block: "start" });
  };
  // The keys of an inbox: j and k move, u goes back, s saves, e hides.
  const keys = useRef<(event: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    keys.current = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]"))) return;
      const step = { j: 1, k: -1 }[event.key];
      if (step) {
        const next = found[at < 0 ? start : at + step];
        if (next) open(next);
      } else if (shown && (event.key === "u" || event.key === "Escape")) back();
      else if (shown && event.key === "s") does.save(shown);
      else if (shown && event.key === "e") { hide([shown.id], true); back(); }
      else if (event.key === "/") { event.preventDefault(); page.current?.querySelector<HTMLInputElement>(".sn-search input")?.focus(); }
    };
  });
  useEffect(() => {
    const press = (event: KeyboardEvent) => keys.current(event);
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  const all = rows.length > 0 && rows.every((call) => picked.includes(call.id));
  const pager = (
    <div className="sn-pager">
      <span>{found.length ? `${start + 1}-${Math.min(start + size, found.length)} of ${found.length}` : "0"}</span>
      <button type="button" aria-label="Newer page" disabled={start === 0} onClick={() => turn(start - size)}><ChevronLeft size={20} aria-hidden="true" /></button>
      <button type="button" aria-label="Next page" disabled={start + size >= found.length} onClick={() => turn(start + size)}><ChevronRight size={20} aria-hidden="true" /></button>
    </div>
  );

  const chip = (name: string, to: string, here: boolean) => <a key={to} href={`#${to}`} aria-current={here ? "page" : undefined}>{name}</a>;
  const mail = (call: Call): Mail => ({ call, now, isRead: seen.has(call.id), saved: saved.has(call.id), does });
  const noun = view === section?.kind ? section.noun : "calls";

  return (
    <section className="page-section rc-page sn" ref={page}>
      {!shown && (
        <div className="sn-galaxy">
          <SeaBanner />
          <NovaEmblem />
          <div>
            <h1><a href="#discover" onClick={() => setWords("")}>{SECTION_NAME}</a><SourceNote sources={ready?.sources ?? []} /></h1>
            <p>Find your next call, conference, position or grant in computing.</p>
          </div>
        </div>
      )}
      <header className="sn-top">
        <label className="sn-search">
          <Search size={20} aria-hidden="true" />
          <input type="search" placeholder="Search by topic, journal, conference or place" aria-label="Search all calls" value={words} onChange={(event) => { setWords(event.target.value); setFirst(0); setPicked([]); if (shown) back(); }} />
          {words && <button type="button" onClick={() => setWords("")} aria-label="Clear the search"><X size={18} aria-hidden="true" /></button>}
        </label>
        <a className="sn-saved" href="#saved" onClick={() => setWords("")} aria-current={view === "saved" ? "page" : undefined}><Bookmark size={19} aria-hidden="true" /> Saved{saved.size > 0 && ` (${saved.size})`}</a>
        {data !== "failed" && <CheckPanel data={ready} now={now} setUp={place.folder === "owner"} onNew={refresh} />}
      </header>
      {data === "failed" && <p className="sn-empty" role="alert">The list could not be loaded. Check your connection and reload the page.</p>}

      {!shown && view === "home" && (
        <>
          <h2 className="sn-ask">What are you looking for?</h2>
          <div className="sn-columns">
            {sections.map((item) => {
              const Icon = icons[item.kind];
              return (
                <section key={item.kind} className={`of-${item.kind}`} aria-label={item.goal}>
                  <a className="sn-door" href={`#${item.kind}`}>
                    <Icon size={27} aria-hidden="true" />
                    <b>{item.goal}</b>
                    <span>{ready ? `${total(item.kind)} ${item.noun} open` : "Loading"}</span>
                  </a>
                  {ready ? <ul>{front(visible, item.kind, now).map((call) => <Item key={call.id} {...mail(call)} />)}</ul> : <div className="sn-ghosts" aria-hidden="true">{[1, 2, 3, 4, 5].map((ghost) => <i key={ghost} />)}</div>}
                  {ready && <a className="sn-all" href={`#${item.kind}`}>See all {total(item.kind)}</a>}
                </section>
              );
            })}
          </div>
          {ready && (
            <div className="sn-soon">
              <h2 className="sn-ask">Closing soon</h2>
              <ul>{sortCalls(sections.flatMap((item) => front(visible, item.kind, now).slice(0, 2)), now).map((call) => <Row key={call.id} {...mail(call)} kind="mixed" />)}</ul>
            </div>
          )}
        </>
      )}

      {!shown && view !== "home" && (
        <div className="sn-list" ref={list}>
          <nav className="sn-tabs" aria-label="What are you looking for?">
            {sections.map((item) => {
              const Icon = icons[item.kind];
              return <a key={item.kind} className={`of-${item.kind}`} href={`#${item.kind}`} onClick={() => setWords("")} aria-current={view === item.kind ? "page" : undefined}><Icon size={21} aria-hidden="true" /><span>{item.goal}</span>{ready && <small>{total(item.kind)}</small>}</a>;
            })}
          </nav>
          <div className="sn-chips">
            {view === section?.kind && (
              <>
                {chip("All", section.kind, !group)}
                {section.rows.filter((row) => current.some((call) => call.kind === section.kind && call.groups.includes(row.id))).map((row) => chip(row.name, `${section.kind}/${row.id}`, group === row.id))}
              </>
            )}
            {(view === "saved" || view === "hidden") && <>{chip("Saved", "saved", view === "saved")}{chip("Hidden", "hidden", view === "hidden")}</>}
            {rules.filter((rule) => !rule.for || rule.for === view).map((rule) => <button key={rule.id} type="button" aria-pressed={chosen.includes(rule.id)} onClick={() => { setFirst(0); setChosen(chosen.includes(rule.id) ? chosen.filter((id) => id !== rule.id) : [...chosen, rule.id]); }}>{rule.name}</button>)}
            {view === section?.kind && chip("Closed", `${section.kind}/closed`, group === "closed")}
          </div>
          <div className="sn-bar">
            <label className="sn-tick"><input type="checkbox" aria-label="Select this page" checked={all} disabled={!rows.length} onChange={() => setPicked(all ? [] : rows.map((call) => call.id))} /></label>
            {picked.length > 0 ? (
              <>
                <b>{picked.length} selected</b>
                <button type="button" aria-label="Mark as read" onClick={() => mark(picked, true)}><MailOpen size={19} aria-hidden="true" /><span>Read</span></button>
                <button type="button" aria-label="Mark as unread" onClick={() => mark(picked, false)}><Mail size={19} aria-hidden="true" /><span>Unread</span></button>
                <button type="button" aria-label={view === "saved" ? "Take out of Saved" : "Save"} onClick={() => save(picked, view !== "saved")}><Bookmark size={19} aria-hidden="true" /><span>{view === "saved" ? "Remove" : "Save"}</span></button>
                <button type="button" aria-label={view === "hidden" ? "Show again" : "Hide"} onClick={() => hide(picked, view !== "hidden")}><EyeOff size={19} aria-hidden="true" /><span>{view === "hidden" ? "Show again" : "Hide"}</span></button>
              </>
            ) : (
              <>
                {view === "saved" && found.some((call) => call.date)
                  ? <button type="button" aria-label="Add dates to calendar" onClick={() => toCalendar(found)}><CalendarPlus size={18} aria-hidden="true" /><span>Add dates to calendar</span></button>
                  : <button type="button" aria-label="Mark all as read" disabled={!found.some((call) => !seen.has(call.id))} onClick={() => mark(found.map((call) => call.id), true)}><CheckCheck size={19} aria-hidden="true" /><span>Mark all as read</span></button>}
                <label className="sn-sort">
                  <span>{found.length} {found.length === 1 ? noun.replace(/s$/, "") : noun},</span>
                  <select aria-label="Order of the list" value={order} onChange={(event) => { setOrder(event.target.value); setFirst(0); }}>
                    <option value="date">earliest date first</option>
                    <option value="merit">highest impact or rank first</option>
                    <option value="name">A to Z</option>
                  </select>
                </label>
              </>
            )}
          </div>

          {!data && <div className="sn-ghosts" aria-hidden="true">{Array.from({ length: 9 }, (_, item) => <i key={item} />)}</div>}
          {rows.length > 0 && (
            <div className={`sn-table for-${kind}`}>
              <p className="sn-heads" aria-hidden="true"><span /><span>Last date</span><span>Time left</span>{columns[kind].heads.map((head, at) => <span key={at}>{head}</span>)}<span /></p>
              <ul>{rows.map((call) => <Row key={call.id} {...mail(call)} picked={picked.includes(call.id)} kind={kind} />)}</ul>
            </div>
          )}
          {ready && !found.length && (
            <p className="sn-empty">
              {wanted.length > 0 || chosen.length > 0 ? "Nothing matches. Try fewer words or filters." : view === "saved" ? "Nothing saved yet. Press the bookmark beside a call to keep it here. Saved calls stay in this browser." : view === "hidden" ? "Calls that you hide come here." : "Nothing here now."}
              {(wanted.length > 0 || chosen.length > 0) && <button type="button" onClick={() => { setWords(""); setChosen([]); }}>Clear search and filters</button>}
            </p>
          )}
          {found.length > size && pager}
        </div>
      )}

      {!shown && (
        <section className="sn-graph" aria-label="All open calls by closing date">
        <header>
          <h2>All open calls by closing date</h2>
          <p>Each star is one call. <span>Point at it to see it.</span><span>Tap one to see it.</span></p>
        </header>
        {ready && <Sky calls={visible} lit={lit} now={now} onOpen={open} />}
      </section>
      )}

      {shown && (
        <Reader
          key={shown.id}
          call={shown}
          now={now}
          details={details && details !== "none" ? details[shown.id] : undefined}
          waiting={!details}
          saved={saved.has(shown.id)}
          hidden={hidden.has(shown.id)}
          source={ready?.sources.find((item) => item.id === shown.source)}
          like={similar(shown, sorted, now)}
          before={at > 0 ? found[at - 1] : undefined}
          after={at >= 0 ? found[at + 1] : undefined}
          does={{
            onBack: back,
            onSave: () => does.save(shown),
            onUnread: () => { back(); mark([shown.id], false); },
            onHide: () => { back(); does.hide(shown); },
            onGo: open,
          }}
        />
      )}

      <div className="sn-told" role="status">{told && <p>{told.text}{told.undo && <button type="button" onClick={told.undo}>Undo</button>}</p>}</div>
    </section>
  );
}
