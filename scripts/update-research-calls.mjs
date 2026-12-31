/**
 * Writes public/data/research-calls.json for the page /research-calls. Run twice a day by GitHub.
 * Name sources to read only those: node scripts/update-research-calls.mjs ieee-cs comsoc
 * A source that cannot be read keeps its earlier entries, so one refusal never empties the page.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { conferences } from "./calls/ccf.mjs";
import { comSoc, computerSociety } from "./calls/ieee.mjs";
import { grantsGov } from "./calls/grants-gov.mjs";
import { academicJobs, indiaBioscience, natureCareers } from "./calls/openings.mjs";
import { DAY, endOf } from "./calls/shared.mjs";
import { springer } from "./calls/springer.mjs";

const FILE = new URL("../public/data/research-calls.json", import.meta.url);
const local = (name) => JSON.parse(readFileSync(new URL(`./calls/${name}`, import.meta.url), "utf8"));

const readers = [
  { id: "ieee-cs", name: "IEEE Computer Society", url: "https://www.computer.org/publications/author-resources/calls-for-papers", read: computerSociety },
  { id: "comsoc", name: "IEEE Communications Society", url: "https://www.comsoc.org/publications/journals", read: comSoc },
  { id: "springer", name: "Springer journals", url: "https://link.springer.com/", read: springer },
  { id: "ccf", name: "CCF Deadlines (conference dates and CORE ranks)", url: "https://github.com/ccfddl/ccf-deadlines", read: conferences },
  { id: "ajo", name: "AcademicJobsOnline", url: "https://academicjobsonline.org/ajo/cs", read: academicJobs },
  { id: "nature", name: "Nature Careers", url: "https://www.nature.com/naturecareers/jobs/computing/", read: natureCareers },
  { id: "ibs", name: "IndiaBioscience", url: "https://indiabioscience.org/jobs", read: indiaBioscience },
  { id: "grants-gov", name: "Grants.gov", url: "https://www.grants.gov/", read: grantsGov },
];

const acronym = (title) => title.toLowerCase().replace(/\b(?:ieee|acm|ifip|cvf|20\d\d)\b|[^a-z0-9]/g, "");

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

/** Springer asks GitHub for a browser check, and Grants.gov is read only there. What a run skips stays as the other run left it. */
export const readable = (onGitHub, sources = readers) => sources.filter((source) => source.id !== (onGitHub ? "springer" : "grants-gov"));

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

/** Adds one line to the record of checks. The parts of one GitHub run share a line. */
export function record(checks = [], { at, run, report, added }) {
  const read = report.filter((source) => source.ok).map((source) => source.name);
  const failed = report.filter((source) => !source.ok).map((source) => source.name);
  const [last, ...rest] = checks;
  const line = run && last?.run === run
    ? { ...last, at, read: [...last.read, ...read], failed: [...last.failed, ...failed], added: last.added + added }
    : { at, ...(run && { run }), read, failed, added };
  return [line, ...(line.run && last?.run === run ? rest : checks)].slice(0, 12);
}

async function main(wanted) {
  const now = Date.now();
  let earlier = { items: [], sources: [] };
  try {
    earlier = JSON.parse(readFileSync(FILE, "utf8"));
  } catch {
    console.log("No earlier list; starting a new one.");
  }
  const sourcesNow = wanted.length ? readers.filter(({ id }) => wanted.includes(id)) : readable(Boolean(process.env.GITHUB_ACTIONS));
  if (wanted.some((id) => !readers.some((reader) => reader.id === id))) throw new Error(`Unknown source among: ${wanted.join(", ")}`);
  const { items, report } = await collect(earlier, now, sourcesNow);
  if (!wanted.length && !report.some((source) => source.ok)) throw new Error("No source could be read; the list is left as it was.");
  const read = [...report];
  for (const source of earlier.sources.filter(({ id }) => readers.some((reader) => reader.id === id) && !sourcesNow.some((reader) => reader.id === id))) {
    items.push(...earlier.items.filter((call) => call.source === source.id));
    report.push({ ...source, name: readers.find(({ id }) => id === source.id).name });
  }
  const hand = local("checked-by-hand.json");
  const { factors } = local("ieee-impact-factors.json");
  const all = tidy([...items, ...hand.items.map((call) => ({ ...call, ends: endOf(call.date), source: call.groups.includes("elsevier") ? "elsevier" : "hand" }))], now)
    .map((call) => (factors[call.org] ? { ...call, impactFactor: factors[call.org] } : call));
  report.push(
    { id: "elsevier", name: "Elsevier", url: "https://www.sciencedirect.com/browse/calls-for-papers?subject=computer-science", ok: true, checked: new Date(hand.checked.elsevier).toISOString() },
    { id: "hand", name: "official pages of conferences, institutes and funding agencies", url: "https://dr-mritunjaysp.com/research-calls/#conferences/india", ok: true, checked: new Date(hand.checked.india).toISOString() },
  );
  const order = [...readers.map((reader) => reader.id), "elsevier", "hand"];
  const sources = report
    .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    .map((source) => ({ ...source, count: all.filter((call) => call.source === source.id).length }));
  const before = new Set(earlier.items.map((call) => call.id));
  const checks = record(earlier.checks, {
    at: new Date().toISOString(),
    run: process.env.GITHUB_RUN_ID,
    report: read,
    added: all.filter((call) => !before.has(call.id)).length,
  });
  writeFileSync(FILE, `${JSON.stringify({ updated: new Date(now).toISOString(), checks, sources, items: all }, null, 1)}\n`);
  for (const source of sources) console.log(`${source.ok ? "read  " : "FAILED"} ${source.count} ${source.name}`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).at(-1))) await main(process.argv.slice(2));
