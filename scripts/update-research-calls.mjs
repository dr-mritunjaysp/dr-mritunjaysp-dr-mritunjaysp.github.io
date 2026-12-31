/**
 * Writes public/data/research-calls.json for the page /research-calls. Run twice a day by GitHub.
 * A source that cannot be read keeps its earlier entries, so one refusal never empties the page.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { conferences } from "./calls/ccf.mjs";
import { comSoc, computerSociety } from "./calls/ieee.mjs";
import { academicJobs, indiaBioscience, natureCareers } from "./calls/openings.mjs";
import { DAY, endOf } from "./calls/shared.mjs";
import { springer } from "./calls/springer.mjs";

const FILE = new URL("../public/data/research-calls.json", import.meta.url);
const local = (name) => JSON.parse(readFileSync(new URL(`./calls/${name}`, import.meta.url), "utf8"));

const readers = [
  { id: "ieee-cs", name: "IEEE Computer Society calls for papers", url: "https://www.computer.org/publications/author-resources/calls-for-papers", read: computerSociety },
  { id: "comsoc", name: "IEEE Communications Society calls for papers", url: "https://www.comsoc.org/publications/journals", read: comSoc },
  { id: "springer", name: "Springer computing journals", url: "https://link.springer.com/", read: springer },
  { id: "ccf", name: "CCF Deadlines, with CORE ranks", url: "https://github.com/ccfddl/ccf-deadlines", read: conferences },
  { id: "ajo", name: "AcademicJobsOnline, computer science", url: "https://academicjobsonline.org/ajo/cs", read: academicJobs },
  { id: "nature", name: "Nature Careers, computing", url: "https://www.nature.com/naturecareers/jobs/computing/", read: natureCareers },
  { id: "ibs", name: "IndiaBioscience jobs", url: "https://indiabioscience.org/jobs", read: indiaBioscience },
];

const acronym = (title) => title.toLowerCase().replace(/\b(?:ieee|acm|cvf|20\d\d)\b|[^a-z0-9]/g, "");

/** Drops calls that ended over 60 days ago and conferences listed twice; the ranked entry stays. */
export function tidy(items, now) {
  const recent = items.filter((call) => !call.ends || Date.parse(call.ends) > now - 60 * DAY);
  const kept = new Map();
  const rate = (call) => (call.rank ? 2 : 0) + (call.source === "hand" ? 1 : 0);
  for (const call of [...recent].sort((a, b) => rate(b) - rate(a))) {
    const key = call.kind === "conferences" ? `${acronym(call.title)}-${/20\d\d/.exec(call.title + (call.when ?? ""))?.[0]}` : call.id;
    if (!kept.has(key)) kept.set(key, call);
  }
  return [...kept.values()].sort((a, b) => a.id.localeCompare(b.id));
}

/** On GitHub, where Springer asks for a browser check, its entries stay as the last run elsewhere left them. */
export const readable = (onGitHub, sources = readers) => (onGitHub ? sources.filter((source) => source.id !== "springer") : sources);

export async function collect(earlier, now, sources = readers) {
  const items = [];
  const report = [];
  await Promise.all(sources.map(async ({ id, name, url, read }) => {
    const known = earlier.items.filter((call) => call.source === id);
    const before = earlier.sources.find((source) => source.id === id);
    try {
      const found = (await read(now, known)).map((call) => ({ ...call, source: id }));
      if (!found.length && known.length > 5) throw new Error("the page has changed: nothing was found");
      items.push(...found);
      report.push({ id, name, url, ok: true, checked: new Date(now).toISOString() });
    } catch (error) {
      console.warn(`${name}: ${error.message}`);
      items.push(...known);
      report.push({ id, name, url, ok: false, checked: before?.checked ?? new Date(now).toISOString() });
    }
  }));
  return { items, report };
}

async function main() {
  const now = Date.now();
  let earlier = { items: [], sources: [] };
  try {
    earlier = JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    console.log("No earlier list; starting a new one.");
  }
  const sourcesNow = readable(Boolean(process.env.GITHUB_ACTIONS));
  const { items, report } = await collect(earlier, now, sourcesNow);
  if (!report.some((source) => source.ok)) throw new Error("No source could be read; the list is left as it was.");
  for (const source of earlier.sources.filter(({ id }) => readers.some((reader) => reader.id === id) && !sourcesNow.some((reader) => reader.id === id))) {
    items.push(...earlier.items.filter((call) => call.source === source.id));
    report.push(source);
  }
  const hand = local("checked-by-hand.json");
  const { factors } = local("ieee-impact-factors.json");
  const all = tidy([...items, ...hand.items.map((call) => ({ ...call, ends: endOf(call.date), source: call.groups.includes("elsevier") ? "elsevier" : "hand" }))], now)
    .map((call) => (factors[call.org] ? { ...call, impactFactor: factors[call.org] } : call));
  report.push(
    { id: "elsevier", name: "Elsevier special issues, checked by hand", url: "https://www.sciencedirect.com/browse/calls-for-papers?subject=computer-science", ok: true, checked: `${hand.checked.elsevier}T00:00:00.000Z` },
    { id: "hand", name: "Indian conferences and openings, from their official pages", url: "https://dr-mritunjaysp.com/research-calls/#conferences/india", ok: true, checked: `${hand.checked.india}T00:00:00.000Z` },
  );
  const order = [...readers.map((reader) => reader.id), "elsevier", "hand"];
  const sources = report
    .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    .map((source) => ({ ...source, count: all.filter((call) => call.source === source.id).length }));
  writeFileSync(FILE, `${JSON.stringify({ updated: new Date(now).toISOString(), sources, items: all }, null, 1)}\n`);
  for (const source of sources) console.log(`${source.ok ? "read  " : "FAILED"} ${source.count} ${source.name}`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).at(-1))) await main();
