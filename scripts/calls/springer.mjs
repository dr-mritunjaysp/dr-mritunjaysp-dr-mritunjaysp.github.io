import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { AGENT, day, endOf, pause, words } from "./shared.mjs";

const run = promisify(execFile);
const HOST = "https://link.springer.com";

/** Springer computing journals, by the number in their address. */
export const journals = [
  10586, 12083, 11276, 11277, 11042, 500, 521, 10462, 10207, 11227, 607, 10922, 11235, 13677, 42979, 10489, 12652, 10115,
  10994, 11263, 40747, 41870, 11128, 42484, 10796, 10664, 10723, 12243, 42400, 11036, 43926, 44163, 10791, 11280, 40537,
  43681, 12530, 10618, 12559, 10844,
];

/** Springer sets a cookie before it shows a page, which fetch() cannot keep; curl can. */
const page = async (path) => {
  const html = (await run("curl", ["-sSfL", "--max-time", "60", "-b", "", "-A", AGENT, HOST + path], { maxBuffer: 20_000_000 })).stdout;
  if (isChallenge(html)) throw new Challenge("Springer asks this computer to prove it is a browser, so its pages were not read");
  return html;
};

class Challenge extends Error {}

/** Springer shows this page to some networks, GitHub's among them. It is respected: reading stops at once. */
export const isChallenge = (html) => /<title>\s*Client Challenge/i.test(html);

export function readCollections(html) {
  return html.split('<article class="app-card-collection">').slice(1).flatMap((card) => {
    const link = /<a class="app-card-collection__heading-link" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(card);
    const facts = Object.fromEntries([...card.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((fact) => [words(fact[1]), words(fact[2])]));
    const date = day(facts["Submission deadline"]);
    if (!link || !date || /by invit|invite only/i.test(words(link[2]))) return [];
    return [{
      id: `springer-${link[1].split("/").at(-1)}`,
      kind: "issues",
      groups: ["springer"],
      title: words(link[2]).replace(/^\d+\s*-\s*(?=track)/i, "").replace(/^(?:s\.?i\.?|special issue)\s*(?:on|:|-)\s*/i, ""),
      publisher: "Springer",
      date,
      ends: endOf(date),
      url: new URL(link[1], HOST).href,
    }];
  });
}

/** The journal's name and the impact factor that Springer prints on its page. */
export function readJournal(html) {
  const value = words(/data-test="impact-factor-value">([\s\S]*?)<\/dd>/.exec(html)?.[1]);
  const [, factor, year] = /^([\d.]+)\s*\((\d{4})\)/.exec(value) ?? [];
  const name = words(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1]).replace(/^Home\s*\|\s*/, "").replace(/\s*\|.*$/, "");
  return { org: name, ...(factor && { impactFactor: Number(factor), impactYear: Number(year) }) };
}

/** Reads every journal; one that fails is tried again alone and slowly, then keeps the calls known before. */
export async function springer(_now, known = []) {
  const calls = [];
  const lane = async (left, failed, rest) => {
    for (let journal = left.shift(); journal; journal = left.shift()) {
      try {
        const found = readCollections(await page(`/journal/${journal}/collections?filter=Open`));
        await pause(rest);
        if (!found.length) continue;
        const about = readJournal(await page(`/journal/${journal}`));
        calls.push(...found.map((call) => ({ ...call, ...about, journal })));
        await pause(rest);
      } catch (error) {
        if (error instanceof Challenge) {
          left.length = 0;
          throw error;
        }
        failed.push(journal);
        console.warn(`Springer journal ${journal}: ${(error.stderr || error.message).trim().split("\n").at(-1)}`);
        await pause(5 * rest);
      }
    }
  };
  const all = [...journals];
  const again = [];
  await Promise.all([lane(all, again, 2000), lane(all, again, 2000)]);
  if (again.length) await pause(10_000);
  const lost = [];
  await lane(again, lost, 2000);
  if (lost.length > journals.length / 4) throw new Error(`${lost.length} of ${journals.length} Springer journals could not be read`);
  return [...calls, ...known.filter((call) => lost.includes(call.journal))];
}
