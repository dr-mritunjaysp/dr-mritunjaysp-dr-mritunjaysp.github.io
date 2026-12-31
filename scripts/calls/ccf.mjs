import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import yaml from "js-yaml";
import { download, DAY, inIndia } from "./shared.mjs";

/** "2027-01-31 23:59:59" in "UTC-12", "AoE" or "UTC+5:30" as a moment. */
export function moment(text, zone = "UTC-12") {
  const [, date, time = "23:59:59"] = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}(?::\d{2})?))?/.exec(text) ?? [];
  if (!date) return undefined;
  const [, sign, hours, minutes = "0"] = /^(?:UTC|GMT)?([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(zone) ?? [];
  const shift = zone === "AoE" ? -720 : sign ? (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes)) : 0;
  const at = Date.parse(`${date}T${time.length === 5 ? `${time}:00` : time}Z`);
  return Number.isNaN(at) ? undefined : new Date(at - shift * 60_000).toISOString();
}

const rows = { "A*": "astar", A: "a", B: "b" };

/** Every date of an edition by name, when it has more than one. */
function steps({ timeline = [] }) {
  const all = timeline.flatMap((step, place) => {
    const round = step.comment ?? (timeline.length > 1 ? `Round ${place + 1}` : "");
    const name = (what) => (round ? `${what} (${round})` : what);
    return [["Abstract", step.abstract_deadline], ["Paper", step.deadline]]
      .map(([what, date]) => [name(what), /^\d{4}-\d{2}-\d{2}/.exec(String(date ?? ""))?.[0]])
      .filter(([, date]) => date);
  });
  return all.length > 1 ? all : undefined;
}

/** One entry for each yearly edition whose date is ahead, or passed in the last 60 days, or whose meeting is still to come. */
export function readSeries(series, now) {
  return (series.confs ?? []).flatMap((edition) => {
    const dates = (edition.timeline ?? [])
      .map((step) => ({ text: String(step.deadline ?? ""), note: step.comment, ends: moment(String(step.deadline ?? ""), edition.timezone) }))
      .filter((step) => step.ends)
      .sort((a, b) => a.ends.localeCompare(b.ends));
    const next = dates.find((step) => Date.parse(step.ends) >= now) ?? dates.at(-1);
    const year = new Date(now).getUTCFullYear();
    if (next ? Date.parse(next.ends) < now - 60 * DAY : edition.year <= year) return [];
    if (!/^https?:\/\//.test(edition.link ?? "")) return [];
    const rank = ["A*", "A", "B", "C"].includes(series.rank?.core) ? series.rank.core : undefined;
    const place = /^(tbd|tba)$/i.test(edition.place ?? "") ? undefined : edition.place;
    return [{
      id: `ccf-${edition.id}`,
      kind: "conferences",
      groups: [...(inIndia(place) ? ["india"] : []), rows[rank] ?? "more"],
      title: `${series.title} ${edition.year}`,
      org: series.description,
      rank,
      place,
      when: /^(tbd|tba)$/i.test(edition.date ?? "") ? undefined : edition.date,
      date: next?.text.slice(0, 10),
      ends: next?.ends,
      dates: steps(edition),
      url: edition.link,
    }];
  });
}

/** The open list of computing conferences kept by the CCF Deadlines project (MIT licence). */
export async function conferences(now) {
  const folder = mkdtempSync(path.join(tmpdir(), "ccf-"));
  try {
    const file = path.join(folder, "list.tar.gz");
    writeFileSync(file, Buffer.from(await (await download("https://codeload.github.com/ccfddl/ccf-deadlines/tar.gz/refs/heads/main")).arrayBuffer()));
    execFileSync("tar", ["xzf", file, "-C", folder, "--strip-components=1", "--wildcards", "*/conference/*"]);
    const root = path.join(folder, "conference");
    return readdirSync(root, { recursive: true })
      .filter((name) => /\.ya?ml$/.test(name) && !name.endsWith("types.yml"))
      .flatMap((name) => yaml.load(readFileSync(path.join(root, name), "utf8")) ?? [])
      .flatMap((series) => readSeries(series, now));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
