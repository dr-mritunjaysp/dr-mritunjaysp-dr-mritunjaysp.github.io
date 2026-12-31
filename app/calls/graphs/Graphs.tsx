"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoPermissibleObjects } from "d3-geo";
import { sitePublicPath } from "../../site-public-path";
import { icons } from "../icons";
import { sections, sortCalls, stateOf, timeLeft, type Call } from "../model";
import { byCountry, byMonth, byTopic, hues, stack, type Country, type Group } from "./data";
import { globe } from "./globe";
import { months } from "./months";
import { play, type Drawing, type Live } from "./stage";
import { topics } from "./topics";

type World = { land: GeoPermissibleObjects; countries: Country[] };
type Tab = "where" | "when" | "topic";
const tabs: { id: Tab; name: string; title: string; about: string }[] = [
  { id: "where", name: "Where", title: "Where the conferences and positions are", about: "A taller beam means more of them. Drag to turn it." },
  { id: "when", name: "When", title: "How many calls close in each month", about: "Each dot is one call. Blinking dots close within seven days." },
  { id: "topic", name: "Topic", title: "What the open calls are about", about: "A larger bubble means more calls. One call can be in several." },
];
const names = Object.fromEntries(sections.map((section) => [section.kind, section.name]));
const plural = (count: number) => `${count} open call${count === 1 ? "" : "s"}`;
const FEW = 5;

/** The calls of the page above as a globe, as months or as topics. Any part can be opened. */
export function Graphs({ calls, everything, now, onOpen }: { calls: Call[]; /** Shown where the list has nothing for a graph. */ everything: Call[]; now: number; onOpen: (call: Call) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World>();
  const [wish, setWish] = useState<Tab>("where");
  const [picks, setPicks] = useState<Partial<Record<Tab, string>>>({});
  const [visited, setVisited] = useState<string>();
  const [count, setCount] = useState(FEW);

  // A file with a steady address, so a page that stayed open through an update of the site still finds it.
  useEffect(() => {
    let [gone, again] = [false, 0];
    const load = (go: number) => fetch(sitePublicPath("/data/world.json"))
      .then((answer) => { if (!answer.ok) throw new Error(String(answer.status)); return answer.json(); })
      .then((file: World) => { if (!gone) setWorld(file); })
      .catch(() => { if (!gone && go < 5) again = window.setTimeout(() => load(go + 1), go * 2000); });
    load(1);
    return () => { gone = true; window.clearTimeout(again); };
  }, []);

  // The page passes a new list on every render; only its content matters here.
  const sign = calls.map((call) => call.id).join(" ");
  const hour = Math.floor(now / 3_600_000) * 3_600_000;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const open = useMemo(() => calls.filter((call) => stateOf(call, now).state !== "closed"), [sign, hour]);
  const whole = everything.map((call) => call.id).join(" ");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const site = useMemo(() => everything.filter((call) => stateOf(call, now).state !== "closed"), [whole, hour]);
  const all = useMemo(() => {
    const [own, base] = [world ? byCountry(open, world.countries) : [], open.length ? open : site];
    return { wide: !own.length, where: own.length || !world ? own : byCountry(site, world.countries), when: byMonth(base, hour), topic: byTopic(base) };
  }, [open, site, world, hour]);
  const tab = wish;
  const groups: Group[] = all[tab];
  const first = tab === "where" ? undefined : groups.find((group) => group.calls.length)?.id;
  const picked = groups.some((group) => group.id === picks[tab]) ? picks[tab] : first;
  const chosen = groups.find((group) => group.id === picked);
  const pick = (id: string) => { setPicks((old) => ({ ...old, [tab]: id })); setCount(FEW); };

  const live = useRef<Live>({ groups, picked, now, pick, visit: setVisited });
  const redraw = useRef<() => void>(() => undefined);
  useEffect(() => {
    live.current = { groups, picked, now, pick, visit: setVisited };
    redraw.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, picked, now, tab]);
  useEffect(() => {
    if (!canvas.current || (tab === "where" && !world)) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const drawing: Drawing = tab === "where" ? globe(canvas.current.parentElement!, live, world!.land, calm, () => show.redraw()) : tab === "when" ? months(live, calm) : topics(live, calm);
    const show = play(canvas.current, drawing, calm);
    redraw.current = () => calm && show.redraw();
    return () => { redraw.current = () => undefined; show.stop(); };
  }, [tab, world]);

  if (!site.length) return null;
  const view = tabs.find((item) => item.id === tab)!;
  const kinds = stack.filter((kind) => groups.some((group) => group.calls.some((call) => call.kind === kind)));
  const listed = chosen ? sortCalls(chosen.calls, now) : [];
  const most = all.where[0]?.calls.length ?? 1;
  const inGraph = groups.reduce((sum, group) => sum + group.calls.length, 0);
  const note = tab === "where" ? `${inGraph} conferences and positions name a country.${all.wide ? " The calls of this list have no country, so the globe shows the whole page." : ""}` : tab === "when" ? `${inGraph} of ${(open.length || site.length)} calls are here. The others have no closing date or close later.` : "";

  return (
    <section className="sn-graph" aria-label="Graphs of the open calls">
      <header>
        <div role="group" aria-label="Choose a graph" className="sn-views">
          {tabs.map((item) => (
            <button key={item.id} type="button" aria-pressed={item.id === tab} onClick={() => { setWish(item.id); setCount(FEW); }}>{item.name}</button>
          ))}
        </div>
        <div>
          <h2>{view.title}</h2>
          <p>{view.about}</p>
        </div>
      </header>
      <ul className="sn-key">{kinds.map((kind) => <li key={kind} style={{ "--dot": hues[kind] } as React.CSSProperties}>{names[kind]}</li>)}</ul>
      <div className={`sn-stage for-${tab}`}>
        <div key={tab} className="sn-screen"><canvas ref={canvas} role="img" aria-label={`${view.title}. ${tab === "where" ? "The buttons beside it hold the same numbers." : groups.map((group) => `${group.name}: ${group.calls.length}`).join(", ")}`} /></div>
        {tab === "where" && (
          <ol className="sn-rank">
            {all.where.slice(0, 8).map((group) => (
              <li key={group.id}>
                <button type="button" aria-pressed={group.id === picked} className={!picked && group.id === visited ? "is-visited" : undefined} onClick={() => pick(group.id)}>
                  <span>{group.name}</span>
                  <i aria-hidden="true">{group.counts.map((part, place) => part > 0 && <b key={stack[place]} style={{ width: `${(part / most) * 100}%`, background: hues[stack[place]] }} />)}</i>
                  <em>{group.calls.length}</em>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      {tab !== "where" && (
        <label className="sn-pick">
          <span>{tab === "when" ? "Month" : "Topic"}</span>
          <select value={picked ?? ""} onChange={(event) => pick(event.target.value)}>
            {groups.map((group) => <option key={group.id} value={group.id} disabled={!group.calls.length}>{group.name} ({group.calls.length})</option>)}
          </select>
        </label>
      )}
      <div className="sn-found" aria-live="polite">
        {chosen ? (
          <>
            <h3>{chosen.name}: {plural(chosen.calls.length)}</h3>
            <ul>
              {listed.slice(0, count).map((call) => {
                const Icon = icons[call.kind];
                return (
                  <li key={call.id}>
                    <button type="button" onClick={() => onOpen(call)}>
                      <i style={{ color: `color-mix(in srgb, ${hues[call.kind]} 70%, #fff)` }}><Icon size={17} aria-hidden="true" /></i>
                      <span>{call.title}</span>
                      <small>{timeLeft(call, now)}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
            {listed.length > count && <button type="button" className="sn-more" onClick={() => setCount(count + 10)}>Show more</button>}
          </>
        ) : <p>Tap a country to see its calls.</p>}
        {note && <p>{note}</p>}
      </div>
    </section>
  );
}
