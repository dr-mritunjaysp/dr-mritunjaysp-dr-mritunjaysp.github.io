/** The daily list of calls, conferences and openings, as scripts/update-research-calls.mjs writes it. */
export type Kind = "issues" | "conferences" | "openings" | "funding";

export type Call = {
  id: string;
  kind: Kind;
  /** Rows of the page this call belongs to. */
  groups: string[];
  title: string;
  /** Journal, full conference name or institution. */
  org?: string;
  publisher?: string;
  impactFactor?: number;
  citeScore?: number;
  /** CORE rank of a conference. */
  rank?: string;
  place?: string;
  /** When the conference takes place, or when the post starts, as printed. */
  when?: string;
  /** Last date as printed on the source, YYYY-MM-DD. */
  date?: string;
  /** The moment after which the call is closed. */
  ends?: string;
  /** Money offered, as printed. */
  amount?: string;
  /** The day applications start, YYYY-MM-DD, when that is still to come. */
  opens?: string;
  note?: string;
  url: string;
  source: string;
};

export type Source = { id: string; name: string; url: string; ok: boolean; checked: string; count: number };
/** One check: when it ended, what it read and how many entries were new. */
export type Check = { at: string; read: string[]; failed: string[]; added: number };
export type Calls = { updated: string; checks?: Check[]; sources: Source[]; items: Call[] };

export const sections: { kind: Kind; name: string; rows: { id: string; name: string }[] }[] = [
  {
    kind: "issues",
    name: "Special issues",
    rows: [
      { id: "ieee", name: "IEEE" },
      { id: "elsevier", name: "Elsevier" },
      { id: "springer", name: "Springer" },
      { id: "other", name: "Other publishers" },
    ],
  },
  {
    kind: "conferences",
    name: "Conferences",
    rows: [
      { id: "india", name: "In India" },
      { id: "astar", name: "Rank A*" },
      { id: "a", name: "Rank A" },
      { id: "b", name: "Rank B" },
      { id: "more", name: "Rank C and unranked" },
    ],
  },
  {
    kind: "openings",
    name: "PhD, postdoc and jobs",
    rows: [
      { id: "india", name: "In India" },
      { id: "phd", name: "PhD admissions" },
      { id: "postdoc", name: "Postdoc positions" },
      { id: "jobs", name: "Faculty and research jobs" },
    ],
  },
  {
    kind: "funding",
    name: "Funding",
    rows: [
      { id: "india", name: "Grants in India" },
      { id: "fellowships", name: "Fellowships" },
      { id: "travel", name: "Travel grants" },
      { id: "world", name: "International grants" },
      { id: "us", name: "United States agencies" },
    ],
  },
];

const DAY = 86_400_000;

export const leafDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export type State = { state: "open" | "closed" | "unknown"; label: string };

export function stateOf(call: Pick<Call, "ends" | "kind" | "opens">, now: number): State {
  if (call.opens && Date.parse(call.opens) > now) return { state: "unknown", label: `Opens ${leafDay(call.opens)}` };
  if (!call.ends) return { state: "unknown", label: call.kind === "openings" || call.kind === "funding" ? "No last date given" : "Date not announced" };
  const left = Date.parse(call.ends) - now;
  if (left < 0) return { state: "closed", label: "Closed" };
  const days = Math.floor(left / DAY);
  return { state: "open", label: days < 1 ? "Open, last day" : days === 1 ? "Open, 1 day left" : `Open, ${days} days left` };
}

const order = { open: 0, unknown: 1, closed: 2 };

/** Open calls first, the nearest date on top; then those without a date; then closed ones, latest first. */
export function sortCalls(calls: Call[], now: number): Call[] {
  return [...calls].sort((a, b) => {
    const one = stateOf(a, now).state;
    const two = stateOf(b, now).state;
    if (one !== two) return order[one] - order[two];
    const gap = Date.parse(a.ends ?? "9999-01-01") - Date.parse(b.ends ?? "9999-01-01");
    return (one === "closed" ? -gap : gap) || a.title.localeCompare(b.title);
  });
}

/** Cards for a moving row: mostly open calls, with one of the latest closed ones after every four. */
export function forRow(sorted: Call[], now: number, most = 18): Call[] {
  const closed = sorted.filter((call) => stateOf(call, now).state === "closed");
  const live = sorted.filter((call) => stateOf(call, now).state !== "closed");
  const keep = Math.min(closed.length, Math.max(3, most - live.length));
  const shown = live.slice(0, most - keep);
  return [...shown.flatMap((call, place) => ((place + 1) % 4 ? [call] : [call, ...closed.slice((place + 1) / 4 - 1, (place + 1) / 4)])), ...closed.slice(Math.floor(shown.length / 4), keep)];
}

const HOUR = 3_600_000;
const INDIA = 5.5 * HOUR;
/** Minutes after midnight in India at which a check starts, as in the GitHub workflow. */
const checkTimes = [6 * 60 + 7, 23 * 60 + 7];

export function nextCheck(now: number): number {
  const midnight = Math.floor((now + INDIA) / DAY) * DAY - INDIA;
  return [...checkTimes, checkTimes[0] + 24 * 60].map((minutes) => midnight + minutes * 60_000).find((time) => time > now)!;
}

/** "31 Dec 2026, 8:23 pm", in India time. A day without an hour stays a day. */
export const indiaTime = (time: string | number) =>
  new Date(time).toLocaleString("en-IN", {
    dateStyle: "medium",
    ...(String(time).endsWith("T00:00:00.000Z") ? {} : { timeStyle: "short" }),
    timeZone: "Asia/Kolkata",
  });
