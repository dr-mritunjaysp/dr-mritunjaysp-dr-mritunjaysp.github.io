import { day, endOf, inIndia, page, pause, words } from "./shared.mjs";

const SOCIETY = "https://www.computer.org";
const COMSOC = "https://www.comsoc.org";

const issueTitle = (text) =>
  text
    .replace(/^(?:cfp|call for papers|call for submissions)\s*:?\s*/i, "")
    .replace(/^special (?:issue|section) on (?:on )?/i, "")
    .trim();

/** Magazines, journals and conferences on the calls page of the IEEE Computer Society. */
export function readComputerSociety(html) {
  const cards = html.split('<div aria-label="Call For Paper Card"').slice(1);
  return cards.flatMap((card) => {
    const link = /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(card);
    const label = words(/<p[^>]*>([\s\S]*?)<\/p>/.exec(card)?.[1]);
    const date = day(words(card).split("Submissions Due:").at(-1));
    // Standing calls without a last date are not special issues.
    if (!link || !date) return [];
    const title = words(link[2]);
    const call = { id: `ieee-cs-${link[1].split("/").at(-1)}`, publisher: "IEEE", date, ends: endOf(date), url: new URL(link[1], SOCIETY).href };
    if (/^conference/i.test(label)) {
      if (!/call for submissions/i.test(title)) return [];
      const text = words(card);
      const [, when, place] = /Conference dates:\s*([^|]{4,40}?)\s*\|\s*([\p{L} .,'-]{3,60}?(?:India|USA|China|Japan|Vietnam|Italy|Spain|Cyprus|Canada|Iceland|Kingdom|Arabia|D\.C\.|Florida))/u.exec(text) ?? [];
      return [{ ...call, kind: "conferences", groups: [inIndia(place) ? "india" : "more"], title: issueTitle(title), org: "IEEE Computer Society", when, place }];
    }
    return [{ ...call, kind: "issues", groups: ["ieee"], title: issueTitle(title), org: label.replace(/^(?:magazine|journal)\s*-\s*/i, "").replace(/^ALL$/, "IEEE Computer Society") }];
  });
}

export const computerSociety = async () => readComputerSociety(await page(`${SOCIETY}/publications/author-resources/calls-for-papers`));

/** Names behind the short addresses on comsoc.org. */
const titles = {
  "ieee-communications-magazine": "IEEE Communications Magazine",
  "ieee-network": "IEEE Network",
  "ieee-wireless-communications": "IEEE Wireless Communications",
  "ieee-communications-standards-magazine": "IEEE Communications Standards Magazine",
  "ieee-internet-things-magazine": "IEEE Internet of Things Magazine",
  "ieee-jsac": "IEEE Journal on Selected Areas in Communications",
  "ieee-lnet": "IEEE Networking Letters",
  "ieee-ojcoms": "IEEE Open Journal of the Communications Society",
  "ieee-tccn": "IEEE Transactions on Cognitive Communications and Networking",
  "ieee-tgcn": "IEEE Transactions on Green Communications and Networking",
  "ieee-tmbmc": "IEEE Transactions on Molecular, Biological, and Multi-Scale Communications",
  "ieee-tmlcn": "IEEE Transactions on Machine Learning in Communications and Networking",
  "ieee-tnse": "IEEE Transactions on Network Science and Engineering",
  "ieee-tnsm": "IEEE Transactions on Network and Service Management",
  "ieee-comst": "IEEE Communications Surveys & Tutorials",
};

/** The table of special issues of one journal or magazine of the IEEE Communications Society. */
export function readComSoc(html) {
  return html.split('<tr class="table__row">').slice(1).flatMap((row) => {
    const link = /<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(row);
    const date = /manuscript-submission-date[\s\S]*?<time datetime="(\d{4}-\d{2}-\d{2})/.exec(row)?.[1];
    if (!link || !date) return [];
    const org = titles[link[1].split("/")[3]] ?? "IEEE Communications Society";
    return [{
      id: `comsoc-${link[1].split("/").slice(-3).join("-")}`,
      kind: "issues",
      groups: ["ieee"],
      title: issueTitle(words(link[2])),
      org,
      publisher: "IEEE",
      date,
      ends: endOf(date),
      url: new URL(link[1], COMSOC).href,
    }];
  });
}

/** Conferences on the calendar of comsoc.org that have not begun yet; past ones only fill the calendar. */
export function readCalendar(html, now) {
  const events = [...html.matchAll(/"start":"(\d{4}-\d{2}-\d{2})"(?:(?!"start":).)*?"url":"(\\?\/conferences-events[^"]+)"/g)];
  return [...new Set(events.filter(([, start]) => Date.parse(start) > now).map(([, , url]) => url.replaceAll("\\/", "/")))];
}

/** The page of one conference. Without a last date for papers it is not a call. */
export function readConference(html, url) {
  const text = words(html.slice(html.indexOf("<main")).replace(/<(script|style)[\s\S]*?<\/\1>/g, ""));
  const date = day(/Call for (?:Technical )?Papers Deadline\s*([^:]{6,30}?20\d\d)/i.exec(text)?.[1]);
  let event;
  try {
    event = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1])["@graph"].find((part) => part["@type"] === "Event");
  } catch { /* told below */ }
  if (!event?.name || !date) return undefined;
  const { addressLocality, addressRegion, addressCountry } = event.location?.address ?? {};
  const place = [addressLocality, addressRegion, addressCountry].filter(Boolean).join(", ") || undefined;
  const short = /View all Conferences\s+([^:]{3,40}20\d\d)\s*:/.exec(text)?.[1];
  const site = event.location?.url;
  return {
    id: `comsoc-${url.split("/").at(-1)}`,
    kind: "conferences",
    groups: [inIndia(place) ? "india" : "more"],
    title: short ?? words(event.name),
    org: words(event.name).replace(/\s+20\d\d$/, ""),
    publisher: "IEEE",
    place,
    when: between(event.startDate, event.endDate),
    date,
    ends: endOf(date),
    about: words(event.description) || undefined,
    url: /^https?:/.test(site ?? "") ? site : new URL(url, COMSOC).href,
  };
}

/** "26-29 July 2027" from two dates. */
function between(from = "", to = from) {
  const [a, b] = [from, to || from].map((date) => date.slice(0, 10).split("-").map(Number));
  if (!a[2]) return undefined;
  const month = (number) => new Date(Date.UTC(2000, number - 1)).toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
  if (a.join() === b.join()) return `${a[2]} ${month(a[1])} ${a[0]}`;
  return a[1] === b[1] ? `${a[2]}-${b[2]} ${month(a[1])} ${a[0]}` : `${a[2]} ${month(a[1])} - ${b[2]} ${month(b[1])} ${b[0]}`;
}

export async function comSocConferences(now) {
  const list = readCalendar(await page(`${COMSOC}/conferences-events/calendar`), now);
  const calls = [];
  for (const url of list) {
    await pause(700);
    const call = readConference(await page(`${COMSOC}${url}`), url);
    if (call) calls.push(call);
  }
  return calls;
}

export async function comSoc(now = Date.now()) {
  const start = await page(`${COMSOC}/publications/journals`);
  const lists = [...new Set([...start.matchAll(/href="(\/publications\/(?:journals|magazines)\/[a-z0-9-]+\/(?:cfp|call-for-papers))"/g)].map((match) => match[1]))];
  if (!lists.length) throw new Error("No journals found on comsoc.org");
  const calls = [];
  for (const list of lists) {
    calls.push(...readComSoc(await page(COMSOC + list)));
    await pause(1500);
  }
  return [...calls, ...await comSocConferences(now)];
}
