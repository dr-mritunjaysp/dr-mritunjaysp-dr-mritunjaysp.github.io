import { AGENT, endOf, words } from "./shared.mjs";

const computing = /comput|cyber|software|artificial intelligence|\bAI\b|machine learning|data science|quantum|robot|network|wireless|semiconductor|information technolog|autonom|blockchain|digital/i;
const agencies = /^(?:NSF|DOE|DOD|HQ|FA|ONR|W911|NIST|DOC|NASA|DHS|DOT|ED)/i;

const iso = (date = "") => /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date)?.slice(1).reduce((all, part, place) => (place < 2 ? `${all}-${part}` : `${part}${all}`), "");

/** Computing opportunities from the answer of the public search service of Grants.gov. */
export function readGrants(answer) {
  return (answer?.data?.oppHits ?? []).flatMap((hit) => {
    const title = words(hit.title);
    if (!computing.test(title) || !agencies.test(hit.agencyCode ?? hit.agency ?? "")) return [];
    // A date decades away stands for "no closing date".
    const given = iso(hit.closeDate);
    const date = given < `${new Date().getFullYear() + 5}` ? given : "";
    return [{
      id: `grants-gov-${hit.id}`,
      kind: "funding",
      groups: ["us"],
      title,
      org: words(hit.agency ?? hit.agencyName ?? hit.agencyCode),
      ...(date && { date, ends: endOf(date) }),
      note: "Check who may apply",
      url: `https://www.grants.gov/search-results-detail/${hit.id}`,
    }];
  });
}

/** Grants.gov offers this service for programs like this one, without a key. */
export async function grantsGov() {
  const answer = await fetch("https://api.grants.gov/v1/api/search2", {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": AGENT },
    body: JSON.stringify({ rows: 1000, oppStatuses: "posted", fundingCategories: "ST" }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!answer.ok) throw new Error(`HTTP ${answer.status} from api.grants.gov`);
  return readGrants(await answer.json());
}
