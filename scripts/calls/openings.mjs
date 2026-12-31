import { day, DAY, download, endOf, inIndia, page, pause, words } from "./shared.mjs";

/** PhD, postdoc or job, from the words of the title. */
export function sortOf(title) {
  if (/post[- ]?doc/i.test(title)) return "postdoc";
  if (/\bph\.?\s?d\b|\bdoctora(?:l|nd|te)|\bstudentship/i.test(title) && !/professor|faculty|lecturer/i.test(title)) return "phd";
  return "jobs";
}

const AJO = "https://academicjobsonline.org";

/** Computer science posts on AcademicJobsOnline, grouped there by institution. */
export function readAcademicJobs(html) {
  return html.split('<h3 class="x1">').slice(1).flatMap((block) => {
    const [head, list = ""] = block.split("</h3>");
    const org = words(head).replace(/ ,/g, ",");
    return list.split("<li>").slice(1).flatMap((item) => {
      const job = /<a href="(\/ajo\/jobs\/(\d+))"/.exec(item);
      const title = words(/<span id="j\d+"[^>]*>([\s\S]*?)<\/span>/.exec(item)?.[1]);
      if (!job || !title) return [];
      const date = /deadline (\d{4})\/(\d{2})\/(\d{2})/.exec(item)?.slice(1).join("-");
      return [{ id: `ajo-${job[2]}`, kind: "openings", groups: [...(inIndia(org) ? ["india"] : []), sortOf(title)], title, org, date, ends: endOf(date), url: AJO + job[1] }];
    });
  });
}

export const academicJobs = async () => readAcademicJobs(await page(`${AJO}/ajo/cs`));

const NATURE = "https://www.nature.com";

export function readNature(html, group) {
  return html.split(/<li\s+class="lister__item\s/).slice(1).flatMap((item) => {
    const job = /<a\s+href="\s*(\/naturecareers\/job\/(\d+)\/[^"?\s]*)[^"]*"[^>]*>([\s\S]*?)<\/a>/.exec(item);
    const fact = (name) => words(new RegExp(`lister__meta-item--${name}">([\\s\\S]*?)</li>`).exec(item)?.[1]);
    if (!job) return [];
    const place = fact("location");
    const title = words(job[3]);
    return [{ id: `nature-${job[2]}`, kind: "openings", groups: [...(inIndia(place) || /\(IN\)/.test(place) ? ["india"] : []), /professor|lecturer|faculty position/i.test(title) ? "jobs" : group], title, org: fact("recruiter"), place, url: NATURE + job[1] }];
  });
}

/** Computing posts on Nature Careers. The closing date is on the page of each post, read once for a new post. */
export async function natureCareers(_now, known = []) {
  const seen = new Map(known.map((call) => [call.id, call]));
  const found = new Map();
  for (const [name, group] of [["phd-position", "phd"], ["postdoctoral", "postdoc"], ["faculty", "jobs"]]) {
    for (const call of readNature(await page(`${NATURE}/naturecareers/jobs/computing/${name}/`), group)) if (!found.has(call.id)) found.set(call.id, call);
    await pause(1000);
  }
  for (const call of found.values()) {
    const before = seen.get(call.id);
    if (before?.date) Object.assign(call, { date: before.date, ends: before.ends });
    else {
      call.date = closing(await page(call.url));
      call.ends = endOf(call.date);
      await pause(700);
    }
  }
  return [...found.values()];
}

export const closing = (html) => day(words(/Closing date<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/.exec(html)?.[1]));

/** IndiaBioscience publishes this feed for reuse; it covers life science, and data and computing posts beside it. */
export function readIndiaBioscience(xml, now) {
  return xml.split("<entry>").slice(1).flatMap((entry) => {
    const title = words(/<title>([\s\S]*?)<\/title>/.exec(entry)?.[1]);
    const url = /<link[^>]*href="([^"]+)"/.exec(entry)?.[1];
    const [org, city] = [/<h3>([\s\S]*?)<\/h3>/, /<h4>([\s\S]*?)<\/h4>/].map((part) => words(part.exec(entry)?.[1]));
    const ends = /class="red bold"[\s\S]*?datetime="([^"]+)"/.exec(entry)?.[1];
    const published = Date.parse(/<published>([^<]+)/.exec(entry)?.[1] ?? "");
    if (!title || !/^https:\/\/indiabioscience\.org\//.test(url ?? "") || (!ends && published < now - 60 * DAY)) return [];
    return [{
      id: `ibs-${url.split("/").slice(-3).join("-")}`,
      kind: "openings",
      groups: ["india", sortOf(title)],
      title,
      org,
      place: city ? `${city}, India` : "India",
      ...(ends && { date: ends.slice(0, 10), ends: new Date(ends).toISOString() }),
      url,
    }];
  });
}

/** Its grants feed: only what is open to engineers or computing, because most of it is for biology alone. */
export function readIndiaBioscienceGrants(xml, now) {
  return xml.split("<entry>").slice(1).flatMap((entry) => {
    const title = words(/<title>([\s\S]*?)<\/title>/.exec(entry)?.[1]);
    const url = /<link[^>]*href="([^"]+)"/.exec(entry)?.[1];
    const type = /<dt>Type<\/dt><dd>([^<]*)/.exec(entry)?.[1] ?? "";
    const ends = /class="red bold"[\s\S]*?datetime="([^"]+)"/.exec(entry)?.[1];
    if (!title || !/^https:\/\/indiabioscience\.org\//.test(url ?? "") || !ends || Date.parse(ends) < now - 60 * DAY) return [];
    if (!/\bengineer|\bcomput(?:er|ing|ational)|artificial intelligence|\bdata science/i.test(words(entry))) return [];
    return [{
      id: `ibs-grant-${url.split("/").at(-1)}`,
      kind: "funding",
      groups: [/travel/i.test(type) ? "travel" : /fellowship/i.test(type) ? "fellowships" : "india"],
      title,
      org: "Listed by IndiaBioscience",
      date: ends.slice(0, 10),
      ends: new Date(ends).toISOString(),
      url,
    }];
  });
}

export async function indiaBioscience(now) {
  const jobs = readIndiaBioscience(await (await download("https://indiabioscience.org/jobs/feed")).text(), now);
  await pause(2000);
  return [...jobs, ...readIndiaBioscienceGrants(await (await download("https://indiabioscience.org/grants/feed")).text(), now)];
}
