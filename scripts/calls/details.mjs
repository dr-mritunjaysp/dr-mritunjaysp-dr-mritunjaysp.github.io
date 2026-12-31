import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { AGENT, page, pause, words } from "./shared.mjs";
import { isChallenge } from "./springer.mjs";

const run = promisify(execFile);
/** The page shows the beginning of a call and links to the official page for the rest. */
const LENGTH = 1500;
const PARAGRAPH = 700;

/** Words without the gaps that tags leave before commas and stops. */
const tidy = (html) => words(html).replace(/&\s?amp;/g, "&").replace(/\s+([,.;:)])/g, "$1").replace(/\(\s+/g, "(");

/** Headings, paragraphs and lists of a piece of HTML, in order: ["h", text], ["p", text] or ["l", [items]]. */
export function blocks(html, length = LENGTH) {
  const clean = html
    .replace(/<(script|style|svg|nav|form|button)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<(h[1-6]|p|li|div|ul|ol|tr)\b[^>]*>/gi, "\u0001$1\u0002")
    .replace(/<\/(h[1-6]|p|li|div|ul|ol|tr)>/gi, "\u0001p\u0002");
  const found = [];
  let used = 0;
  let cut = false;
  for (const part of clean.split("\u0001")) {
    const [tag, body = ""] = part.includes("\u0002") ? part.split("\u0002") : ["p", part];
    for (const line of body.split(/\n\s*\n|\n(?=\s*[-•*]\s)/)) {
      const bullet = tag.toLowerCase() === "li" || /^\s*[-•*]\s/.test(line);
      const text = tidy(line).replace(/^[-•*]\s+/, "");
      // A tag that was cut in the middle, or nothing.
      if (text.length < 2 || /^<\w/.test(text)) continue;
      if (used > length) return { text: found, more: true };
      const room = Math.min(PARAGRAPH, length - used + 200);
      const short = text.length > room ? `${text.slice(0, room).replace(/\s+\S*$/, "")} …` : text;
      used += short.length;
      if (/^h/i.test(tag)) found.push(["h", short]);
      else if (bullet && found.at(-1)?.[0] === "l") found.at(-1)[1].push(short);
      else found.push(bullet ? ["l", [short]] : ["p", short]);
      if (short !== text) cut = true;
    }
  }
  while (found.at(-1)?.[0] === "h") found.pop();
  return cut ? { text: found, more: true } : { text: found };
}

const between = (html, from, ...ends) => {
  const start = html.search(from);
  if (start < 0) return "";
  const rest = html.slice(start).replace(from, "");
  const stop = ends.map((end) => rest.search(end)).filter((place) => place >= 0);
  return stop.length ? rest.slice(0, Math.min(...stop)) : rest;
};

const pairs = (rows) => rows.map(([name, value]) => [tidy(name).replace(/:$/, ""), tidy(value).replace(/\s*\(more\.\.\.\)/, "")]).filter(([name, value]) => name && value && !/^not (?:available|specified)$/i.test(value));
/** Blocks, and the list of topics when it stands further down than the text goes. */
function withTopics(html) {
  const short = blocks(html);
  if (!short.more || short.text.some(([kind]) => kind === "l")) return short;
  const all = blocks(html, 20_000).text;
  const from = all.findIndex(([kind, text]) => kind !== "l" && /topics|areas of interest|include, but/i.test(text));
  const list = from >= 0 && all.slice(from, from + 6).find(([kind]) => kind === "l");
  return list ? { ...short, text: [...short.text, ["h", "Topics"], ["l", list[1].slice(0, 16)]] } : short;
}

const main = (html) => html.slice(Math.max(0, html.indexOf("<main")));

/** "Submissions Due: 1 March 2027" in lines or sentences as [name, date]. */
export function dated(html) {
  const text = html.replace(/<br\s*\/?>|<\/(?:p|li|div|tr)>/gi, "\n").split("\n").map((line) => words(line)).filter(Boolean).join("\n");
  return [...text.matchAll(/([A-Z][^:\n]{3,60}?)\s*:\s*((?:\d{1,2}(?:st|nd|rd|th)?\s+)?[A-Z][a-z]+(?:\/[A-Z][a-z]+)?\.?(?:\s+\d{1,2}(?:st|nd|rd|th)?,?)?\s+20\d\d)/g)].map(([, name, date]) => [name.trim(), date]);
}

export const readers = {
  "ieee-cs": (html) => {
    const body = between(main(html), /<h1[^>]*>[\s\S]*?<\/h1>/, /<footer/, /Get the latest news and technology trends/);
    const heading = /<h\d[^>]*>(?:(?!<\/h\d>)[\s\S])*?Important Dates[\s\S]*?<\/h\d>/i;
    const start = body.search(heading);
    const rest = start < 0 ? body : body.slice(start).replace(heading, "");
    const line = /<(p|li)\b[^>]*>(?:(?!<\/?(?:p|li)\b)[\s\S])*?(?:Due|Publication|Notification|Deadline|Reviews?|Revisions?)[^<:]{0,40}:(?:(?!<\/?(?:p|li)\b)[\s\S])*?20\d\d(?:(?!<\/?(?:p|li)\b)[\s\S])*?<\/\1>/gi;
    return { dates: dated((rest.match(line) ?? []).join("\n")), ...withTopics(rest.replace(line, "")) };
  },
  comsoc: (html) => {
    const body = between(main(html), /<h1[^>]*>[\s\S]*?<\/h1>/, /<footer|Footer Menu/);
    const dates = between(body, /<h\d[^>]*>\s*Important Dates[\s\S]*?<\/h\d>/i, /<h\d/);
    if (!dates) return { text: [] };
    const scope = body.slice(body.search(/Important Dates/i)).replace(/^[\s\S]*?<\/h\d>/, "").replace(dates, "");
    return { dates: dated(dates), ...withTopics(scope) };
  },
  springer: (html) => withTopics(between(main(html), /Submission deadline[\s\S]*?(?=<p)/, /<h2[^>]*>\s*(?:Participating journal|Articles)/, /Participating journal/)),
  ajo: (html) => {
    const facts = pairs([...html.matchAll(/<b>\s*(Position Type|Position Location|Subject Areas?|Salary[^:<]{0,20}|Starting Date|Position Start Date)\s*:\s*<\/b>(?:&nbsp;)?\s*<\/div>\s*<div[^>]*>([\s\S]*?)<\/div>/g)].map((fact) => [fact[1], fact[2].replace(/\[<a[^>]*>map<\/a>\]/, "").replace(/\s*,\s*/g, ", ")]));
    return { facts, ...blocks(between(html, /<h3[^>]*>\s*Position Description\s*<\/h3>/, /<h3|Application Materials Required|<footer/)) };
  },
  nature: (html) => ({
    facts: pairs([...main(html).matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((fact) => [fact[1], fact[2]])).filter(([name]) => !/employer|closing date|location/i.test(name)),
    ...blocks(between(main(html), /<h2[^>]*>\s*Job Details\s*<\/h2>/i, /<h2|Apply on website/)),
  }),
  ibs: (html) => blocks(between(html, /<h4[^>]*>\s*(?:Profile|Description|About)\s*<\/h4>/i, /Related Content/)),
};

/** What Grants.gov tells about one opportunity. */
export function readOpportunity(answer) {
  const about = answer?.data?.synopsis ?? answer?.data?.forecast ?? {};
  const money = (value) => (Number(value) > 0 ? `$${Number(value).toLocaleString("en-US")}` : "");
  return {
    facts: pairs([
      ["Number", answer?.data?.opportunityNumber ?? ""],
      ["Largest award", money(about.awardCeiling)],
      ["Smallest award", money(about.awardFloor)],
      ["Total funding", money(about.estimatedFunding)],
      ["Who may apply", (about.applicantTypes ?? []).map((type) => type.description).join("; ")],
    ]),
    ...blocks(about.synopsisDesc ?? about.forecastDesc ?? ""),
  };
}

async function grant(call) {
  const answer = await fetch("https://api.grants.gov/v1/api/fetchOpportunity", {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": AGENT },
    body: JSON.stringify({ opportunityId: Number(call.id.split("-").at(-1)) }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!answer.ok) throw new Error(`HTTP ${answer.status} from api.grants.gov`);
  return readOpportunity(await answer.json());
}

async function springerPage(url) {
  const html = (await run("curl", ["-sSfL", "--max-time", "60", "-b", "", "-A", AGENT, url], { maxBuffer: 20_000_000 })).stdout;
  if (isChallenge(html)) throw Object.assign(new Error("Springer asks this computer to prove it is a browser"), { stop: true });
  return html;
}

/** Seconds between two pages of one website; AcademicJobsOnline asks for five. */
const rest = { ajo: 5000, springer: 2000, nature: 1500, ibs: 2000, "grants-gov": 500 };

/** Reads the official page of each call that has no details yet, one website beside the other. */
export async function addDetails(items, known, { limit = 40, skip = [], stopAt = Infinity } = {}) {
  const details = Object.fromEntries(items.filter((call) => known[call.id]).map((call) => [call.id, known[call.id]]));
  const missing = items.filter((call) => !details[call.id] && !skip.includes(call.source) && (readers[call.source] || call.source === "grants-gov") && !(call.source === "comsoc" && call.kind === "conferences"));
  await Promise.all([...new Set(missing.map((call) => call.source))].map(async (source) => {
    let failed = 0;
    for (const call of missing.filter((item) => item.source === source).slice(0, limit)) {
      if (Date.now() > stopAt) return;
      try {
        const found = source === "grants-gov" ? await grant(call) : readers[source](source === "springer" ? await springerPage(call.url) : await page(call.url));
        for (const part of ["facts", "dates"]) if (!found[part]?.length) delete found[part];
        if (found.text.length || found.facts || found.dates) details[call.id] = found;
        failed = 0;
      } catch (error) {
        console.warn(`${call.id}: ${(error.stderr || error.message).trim().split("\n").at(-1)}`);
        failed += 1;
        if (error.stop || failed === 3) return;
      }
      await pause(rest[source] ?? 1000);
    }
  }));
  return details;
}
