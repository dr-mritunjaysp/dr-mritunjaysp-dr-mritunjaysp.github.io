export const DAY = 86_400_000;

export const AGENT = "Mozilla/5.0 (compatible; ResearchCallsReader/1.0; reads twice a day)";

export async function download(url) {
  const answer = await fetch(url, { headers: { "user-agent": AGENT }, signal: AbortSignal.timeout(60_000) });
  if (!answer.ok) throw new Error(`HTTP ${answer.status} from ${new URL(url).host}`);
  return answer;
}

export const page = async (url) => (await download(url)).text();

export const pause = (ms) => new Promise((done) => setTimeout(done, ms));

const names = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", pound: "£" };

/** Words of a piece of HTML, without tags. */
export const words = (html = "") =>
  html
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, ten, hex, name) =>
      ten ? String.fromCodePoint(Number(ten)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : (names[name.toLowerCase()] ?? all))
    .replace(/\s+/g, " ")
    .trim();

const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "31 January 2027", "Jan 31, 2027" or "2027-01-31" as "2027-01-31". */
export function day(text = "") {
  const iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(text);
  if (iso) return iso[0];
  const one = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3})[a-z]*\.?,?\s+(20\d{2})\b/i.exec(text);
  const two = /\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/i.exec(text);
  const [number, name, year] = one ? [one[1], one[2], one[3]] : two ? [two[2], two[1], two[3]] : [];
  const month = months.indexOf(String(name).toLowerCase()) + 1;
  return month ? `${year}-${String(month).padStart(2, "0")}-${number.padStart(2, "0")}` : undefined;
}

/** A date without an hour stays open until that day has ended everywhere. */
export const endOf = (date) => (date ? new Date(Date.parse(`${date}T23:59:59Z`) + DAY / 2).toISOString() : undefined);

export const inIndia = (place = "") =>
  /\b(india|new delhi|delhi|mumbai|bengaluru|bangalore|hyderabad|chennai|kolkata|pune|goa|dehradun|jaipur|kochi|bhubaneswar)\b/i.test(place) &&
  !/\bindiana?polis\b/i.test(place);
