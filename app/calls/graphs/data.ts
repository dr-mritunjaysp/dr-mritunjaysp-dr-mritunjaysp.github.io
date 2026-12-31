import type { Call, Kind } from "../model";

/** Colours of the four kinds on the night card; neighbours in `stack` stay apart for colour-blind readers. */
export const hues: Record<Kind, string> = { issues: "#4d9bf5", funding: "#e0722f", conferences: "#a06bdc", openings: "#16a37a" };
export const stack: Kind[] = ["issues", "funding", "conferences", "openings"];

/** One country, month or topic with its calls, and how many there are of each kind in `stack`. */
export type Group = { id: string; name: string; short: string; calls: Call[]; counts: number[]; at?: [number, number] };
export type Country = [name: string, longitude: number, latitude: number];

const group = (id: string, name: string, short: string, calls: Call[], at?: [number, number]): Group => ({
  id, name, short, calls, at, counts: stack.map((kind) => calls.filter((call) => call.kind === kind).length),
});

/** Places as the sources print them, where the name of the country is short or missing. */
const spellings: [RegExp, string][] = [
  [/\bUSA?\b|\bU\.S\.|United States|California|Florida|New York|Texas|Massachusetts/, "USA"],
  [/\bUK\b|\bGB\b|England|Scotland|Wales\b/, "United Kingdom"],
  [/Hong Kong/, "Hong Kong"], [/Maca[uo]/, "Macau"], [/Korea/, "South Korea"], [/\bUAE\b|Emirates/, "United Arab Emirates"],
  [/Czech/, "Czechia"], [/Türkiye|Turkiye/, "Turkey"], [/Viet ?nam/, "Vietnam"],
];
const codes: Record<string, string> = {
  CN: "China", DK: "Denmark", DE: "Germany", AT: "Austria", LU: "Luxembourg", CA: "Canada", IT: "Italy", FR: "France", ES: "Spain", SE: "Sweden", NO: "Norway", FI: "Finland",
  NL: "Netherlands", BE: "Belgium", CH: "Switzerland", IE: "Ireland", PT: "Portugal", PL: "Poland", CZ: "Czechia", JP: "Japan", KR: "South Korea", AU: "Australia", IN: "India", SG: "Singapore", SA: "Saudi Arabia",
};

export function countryOf(call: Pick<Call, "kind" | "groups" | "place">, countries: Country[]): string | undefined {
  // Grants are open to people of a country, they are not held in it.
  if (call.kind !== "conferences" && call.kind !== "openings") return undefined;
  if (call.groups.includes("india")) return "India";
  const place = call.place ?? "";
  const known = spellings.find(([sign]) => sign.test(place));
  if (known) return known[1];
  const code = codes[/(?:^|[(,]\s*)([A-Z]{2})\)?$/.exec(place)?.[1] ?? ""];
  return code ?? countries.find(([name]) => new RegExp(`(^|[^\\p{L}])${name}([^\\p{L}]|$)`, "u").test(place))?.[0];
}

/** Countries with open conferences or positions, the most first. */
export function byCountry(calls: Call[], countries: Country[]): Group[] {
  const found = new Map<string, Call[]>();
  for (const call of calls) {
    const name = countryOf(call, countries);
    if (name) found.set(name, [...(found.get(name) ?? []), call]);
  }
  return [...found].flatMap(([name, list]) => {
    const spot = countries.find((country) => country[0] === name);
    return spot ? [group(name, name, name, list, [spot[1], spot[2]])] : [];
  }).sort((a, b) => b.calls.length - a.calls.length || a.name.localeCompare(b.name));
}

/** The next twelve months. A call that is still open after its printed day counts in this month. */
export function byMonth(calls: Call[], now: number): Group[] {
  const today = new Date(now + 5.5 * 3_600_000);
  return Array.from({ length: 12 }, (_, step) => {
    const month = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + step, 1));
    const id = month.toISOString().slice(0, 7);
    const list = calls.filter((call) => {
      const own = call.ends && (call.date ?? call.ends).slice(0, 7);
      return own && (step ? own === id : own <= id);
    });
    const name = (form: "long" | "short") => month.toLocaleDateString("en-GB", { month: form, timeZone: "UTC" });
    return group(id, `${name("long")} ${month.getUTCFullYear()}`, name("short").slice(0, 3), list.sort((a, b) => stack.indexOf(a.kind) - stack.indexOf(b.kind)));
  });
}

const topics: [short: string, name: string, words: RegExp][] = [
  ["AI", "AI and machine learning", /\bAI\b|artificial intell|machine learning|deep learning|neural|language model|LLM|generative|agentic|learning|NeurIPS|ICML|AAAI|IJCAI/i],
  ["Networks", "Networks and IoT", /network|wireless|IoT|internet of|communicat|5G|6G|antenna|mobile|satellite|spectrum/i],
  ["Security", "Security and privacy", /secur|privacy|crypto|trust|attack|blockchain|cyber|forensic/i],
  ["Health", "Health and biology", /health|medic|\bbio|clinical|cancer|disease|brain|patient/i],
  ["Robots", "Robots and vehicles", /robot|vehic|autonomous|drone|UAV|driving|transport/i],
  ["Vision", "Vision and graphics", /vision|image|video|visual|graphic|3D|multimedia|remote sensing/i],
  ["Data", "Data and cloud", /\bdata|cloud|\bedge\b|distributed|storage/i],
  ["Energy", "Energy and climate", /energy|power|climate|sustainab|\bgreen|\bgrid|environment/i],
  ["Software", "Software and systems", /software|program|system|computer architecture|hardware|\bchip|circuit|embedded/i],
  ["People", "People and learning", /human|education|social|societ|interaction|\buser|ethic|language/i],
  ["Theory", "Quantum and theory", /quantum|theor|algorithm|mathem|logic\b|optimi[sz]/i],
];

/** Topics found from the words of a title, the largest first. A call can be in more than one. */
export function byTopic(calls: Call[]): Group[] {
  return topics.map(([short, name, words]) =>
    group(short, name, short, calls.filter((call) => words.test(call.kind === "openings" ? call.title : `${call.title} ${call.org ?? ""}`))),
  ).filter((topic) => topic.calls.length).sort((a, b) => b.calls.length - a.calls.length);
}
