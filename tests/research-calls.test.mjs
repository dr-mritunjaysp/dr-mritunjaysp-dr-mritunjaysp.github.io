import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { nextCheck, sections, sortCalls, stateOf } from "../app/calls/model.ts";
import { moment, readSeries } from "../scripts/calls/ccf.mjs";
import { readCalendar, readComputerSociety, readComSoc, readConference } from "../scripts/calls/ieee.mjs";
import { percentOf, stageOf, stages } from "../app/calls/check.ts";
import { readGrants } from "../scripts/calls/grants-gov.mjs";
import { readAcademicJobs, sortOf } from "../scripts/calls/openings.mjs";
import { blocks } from "../scripts/calls/details.mjs";
import { day, inIndia } from "../scripts/calls/shared.mjs";
import { isChallenge, readCollections, readJournal } from "../scripts/calls/springer.mjs";
import { collect, tidy, readable, record } from "../scripts/update-research-calls.mjs";

const now = Date.parse("2027-01-10T12:00:00Z");

test("a call is green until its last moment and red after it", () => {
  const call = { kind: "issues", ends: "2027-01-12T12:00:00Z" };
  assert.deepEqual(stateOf(call, now), { state: "open", label: "Open, 2 days left" });
  assert.equal(stateOf(call, Date.parse("2027-01-12T11:00:00Z")).label, "Open, last day");
  assert.equal(stateOf(call, Date.parse("2027-01-12T12:00:01Z")).state, "closed");
  assert.equal(stateOf({ kind: "issues" }, now).state, "unknown");
});

test("open calls come first, nearest date on top", () => {
  const calls = ["2027-03-01", "2027-01-01", "2027-02-01", "2026-12-01"].map((date) => ({ kind: "issues", title: date, ends: `${date}T00:00:00Z` }));
  assert.deepEqual(sortCalls(calls, now).map((call) => call.title), ["2027-02-01", "2027-03-01", "2027-01-01", "2026-12-01"]);
});

test("dates and time zones are read", () => {
  assert.equal(day("31 January 2027"), "2027-01-31");
  assert.equal(day("Feb 5th, 2027"), "2027-02-05");
  assert.equal(day("Ongoing"), undefined);
  assert.equal(moment("2027-01-31 23:59:59", "AoE"), "2027-02-01T11:59:59.000Z");
  assert.equal(moment("2027-01-31 23:59", "UTC+5:30"), "2027-01-31T18:29:00.000Z");
  assert.equal(moment("TBD", "AoE"), undefined);
});

test("India is not found in Indiana or Indianapolis", () => {
  assert.ok(inIndia("Goa, India"));
  assert.ok(!inIndia("Indianapolis, USA"));
  assert.ok(!inIndia("Bloomington, Indiana, USA"));
});

test("a conference uses its next deadline and its CORE rank", () => {
  const series = { title: "TEST", description: "Test Conference", rank: { core: "A*" }, confs: [{ id: "test27", year: 2027, link: "https://example.org", timezone: "AoE", place: "Goa, India", date: "June 2027", timeline: [{ deadline: "2026-12-01 23:59:59" }, { deadline: "2027-02-01 23:59:59" }] }] };
  const [call] = readSeries(series, now);
  assert.equal(call.date, "2027-02-01");
  assert.deepEqual(call.groups, ["india", "astar"]);
});

test("publisher pages are read", () => {
  const [issue, meeting] = readComputerSociety(
    '<div aria-label="Call For Paper Card"><p>Magazine - IEEE Micro </p><a href="/digital-library/x/cfp-a">CFP: Special Issue on Chips &amp; AI</a><p>Submissions Due: 3 June 2027</p></div>' +
    '<div aria-label="Call For Paper Card"><p>Conference</p><a href="/conferences/cfp-b">Call for Submissions: IEEE ABC</a><p>Conference dates: 8-11 June 2027 | Goa, India</p><p>Submissions Due: 25 January 2027</p></div>' +
    '<div aria-label="Call For Paper Card"><p>Journal - X</p><a href="/c">General</a><p>Submissions Due: Ongoing</p></div>');
  assert.deepEqual([issue.title, issue.org, issue.date], ["Chips & AI", "IEEE Micro", "2027-06-03"]);
  assert.deepEqual([meeting.title, meeting.place, meeting.groups[0]], ["IEEE ABC", "Goa, India", "india"]);
  const row = (date) => `<tr class="table__row"><td><a href="/publications/magazines/ieee-network/cfp/x" hreflang="en">V2X</a></td><td class="views-field-field-manuscript-submission-date-1">${date}</td></tr>`;
  assert.equal(readComSoc(row('<time datetime="2027-05-15T12:00:00Z">15 May 2027</time>'))[0].org, "IEEE Network");
  assert.equal(readComSoc(row("Closed")).length, 0);
  const [collection] = readCollections('<article class="app-card-collection"><a class="app-card-collection__heading-link" href="/collections/abc" >Edge AI</a><dl><dt>Submission deadline</dt> <dd>26 February 2027</dd></dl></article>');
  assert.deepEqual([collection.title, collection.date], ["Edge AI", "2027-02-26"]);
  assert.deepEqual(readJournal('<title>Home | Cluster Computing | Springer</title><dd data-test="impact-factor-value"><b>5.5 (2025)</b></dd>'), { org: "Cluster Computing", impactFactor: 5.5, impactYear: 2025 });
  const [job] = readAcademicJobs('<h3 class="x1"><a>Some University</a></h3><ol><li>[<a href="/ajo/jobs/12">P</a>] <span id="j12">Postdoctoral Fellow</span> (deadline 2027/02/01 11:59PM)</li></ol>');
  assert.deepEqual([job.groups[0], job.date], ["postdoc", "2027-02-01"]);
  assert.equal(sortOf("PhD admission 2027"), "phd");
  assert.equal(sortOf("Assistant Professor (PhD required)"), "jobs");
});

test("conferences of the Communications Society come from its calendar and their own pages", () => {
  const event = (start, name) => `{"id":"1","start":"${start}","end":"2027-07-30","title":"X","url":"\\/conferences-events\\/${name}","textColor":"#fff"}`;
  assert.deepEqual(readCalendar(`[${event("2020-01-01", "old")},${event("2027-07-26", "new")}]`, now), ["/conferences-events/new"]);
  const html = (deadline) => `<script type="application/ld+json">{"@graph":[{"@type":"Event","name":"IEEE World Forum on IoT 2027","startDate":"2027-07-26T00:00:00-04:00","endDate":"2027-07-29T23:59:00-04:00","location":{"url":"https://example.org/","address":{"addressLocality":"Calgary","addressCountry":"Canada"}}}]}</script><main>View all Conferences <h1>IEEE WF-IoT 2027: IEEE World Forum</h1>${deadline}</main>`;
  const call = readConference(html("Call for Technical Papers Deadline <b>1 March 2027</b>"), "/conferences-events/new");
  assert.deepEqual([call.title, call.org, call.place, call.when, call.date], ["IEEE WF-IoT 2027", "IEEE World Forum on IoT", "Calgary, Canada", "26-29 July 2027", "2027-03-01"]);
  assert.equal(readConference(html(""), "/conferences-events/new"), undefined);
});

test("a source that fails or comes back empty keeps its earlier entries", async () => {
  const known = Array.from({ length: 6 }, (_, number) => ({ id: `x${number}`, source: "x" }));
  const earlier = { items: known, sources: [{ id: "x", checked: "2027-01-01T00:00:00.000Z" }] };
  for (const read of [async () => { throw new Error("HTTP 403"); }, async () => []]) {
    const { items, report } = await collect(earlier, now, [{ id: "x", name: "X", url: "", read }]);
    assert.equal(items.length, 6);
    assert.deepEqual([report[0].ok, report[0].checked], [false, "2027-01-01T00:00:00.000Z"]);
  }
});

test("old calls leave the list and a conference is listed once", () => {
  const kept = tidy([
    { id: "a", kind: "conferences", title: "IEEE ICME 2027", source: "ieee-cs", ends: "2027-01-11T00:00:00Z" },
    { id: "b", kind: "conferences", title: "ICME 2027", rank: "A", source: "ccf", ends: "2027-01-11T00:00:00Z" },
    { id: "c", kind: "issues", title: "Old", source: "ccf", ends: "2026-10-01T00:00:00Z" },
  ], now);
  assert.deepEqual(kept.map((call) => call.id), ["b"]);
});

test("the saved list fits the page", () => {
  const { items, sources } = JSON.parse(readFileSync(new URL("../public/data/research-calls.json", import.meta.url), "utf8"));
  assert.ok(items.length > 200 && sources.length > 5);
  assert.equal(new Set(items.map((call) => call.id)).size, items.length);
  for (const call of items) {
    const rows = sections.find((section) => section.kind === call.kind)?.rows.map((row) => row.id);
    assert.ok(call.groups.length && call.groups.every((group) => rows?.includes(group)), call.id);
    assert.match(call.url, /^https?:\/\//);
    assert.ok(call.title, call.id);
  }
});

test("a Springer browser check is recognised, not read as an empty list", () => {
  assert.equal(isChallenge("<html><head><title>Client Challenge</title>"), true);
  assert.equal(isChallenge("<title>Home | Cluster Computing | Springer Nature Link</title>"), false);
});

test("GitHub leaves Springer to the other run", () => {
  const sources = [{ id: "springer" }, { id: "ccf" }, { id: "grants-gov" }];
  assert.deepEqual(readable(true, sources), [{ id: "ccf" }, { id: "grants-gov" }]);
  assert.equal(readable(false, sources).length, 2);
});

test("each check leaves one line, and the parts of one run share it", () => {
  const part = (name, ok, added, run) => ({ at: "2027-01-01T00:37:00.000Z", run, report: [{ name, ok }], added });
  const one = record([], part("IEEE", true, 2, "7"));
  const two = record(one, part("Conferences", false, 1, "7"));
  assert.deepEqual(two, [{ at: "2027-01-01T00:37:00.000Z", run: "7", read: ["IEEE"], failed: ["Conferences"], added: 3 }]);
  assert.equal(record(two, part("Springer", true, 0)).length, 2);
  assert.equal(record(two, part("IEEE", true, 0, "8")).length, 2);
});

test("the next check is at 06:07 or 23:07 in India", () => {
  const next = (time) => new Date(nextCheck(Date.parse(time))).toISOString();
  assert.equal(next("2026-12-31T15:00:00Z"), "2026-12-31T17:37:00.000Z");
  assert.equal(next("2026-12-31T18:00:00Z"), "2027-01-01T00:37:00.000Z");
  assert.equal(next("2026-12-31T20:00:00Z"), "2027-01-01T00:37:00.000Z");
});

test("the live view follows the steps of the GitHub workflow", () => {
  const workflow = readFileSync(new URL("../.github/workflows/update-research-calls.yml", import.meta.url), "utf8");
  for (const { step } of stages) if (step) assert.ok(workflow.includes(`- name: ${step}\n`), step);
  const steps = (...states) => stages.slice(1).map(({ step }, place) => ({ name: step, status: states[place] ?? "pending" }));
  assert.equal(stageOf([]).stage, 0);
  assert.equal(stageOf(steps("in_progress")).stage, 1);
  assert.equal(stageOf(steps("completed", "completed")).stage, 3);
  let last = 0;
  for (let stage = 0; stage < stages.length; stage += 1) {
    for (const passed of [0, 5, 60]) {
      const value = percentOf({ stage, since: 0, began: 0 }, passed * 1000);
      assert.ok(value >= last && value <= 99);
      last = value;
    }
  }
});

test("a call that has not started yet is neither open nor closed", () => {
  const call = { kind: "funding", opens: "2027-03-01", ends: "2027-05-01T12:00:00.000Z" };
  assert.deepEqual(stateOf(call, now), { state: "unknown", label: "Opens 1 Mar 2027" });
  assert.equal(stateOf(call, Date.parse("2027-03-02T00:00:00Z")).state, "open");
});

test("Grants.gov answers are read", () => {
  const hit = { id: 7, title: "Cyber Infrastructure &amp; Security", agencyCode: "NSF", agency: "U.S. National Science Foundation", closeDate: "02/03/2027" };
  const [call, ...more] = readGrants({ data: { oppHits: [hit, { ...hit, title: "Soil science" }] } });
  assert.equal(more.length, 0);
  assert.deepEqual([call.date, call.title, call.url], ["2027-02-03", "Cyber Infrastructure & Security", "https://www.grants.gov/search-results-detail/7"]);
});

test("the graphs put open calls in their country, month and topic", async () => {
  const { byCountry, byMonth, byTopic } = await import("../app/calls/graphs/data.ts");
  const { countries } = JSON.parse(readFileSync(new URL("../app/calls/graphs/world.json", import.meta.url), "utf8"));
  const start = Date.parse("2027-01-01T00:00:00Z");
  const call = (id, kind, days, place, groups = []) => ({ id, kind, groups, place, title: `${id} for secure networks`, url: "", source: "", ends: new Date(start + days * 86_400_000).toISOString() });
  const calls = [
    call("a", "conferences", 2, "Hanoi, Vietnam"), call("b", "openings", 40, "Beijing (CN)"), call("c", "conferences", 3, "Kochi", ["india"]), call("d", "conferences", 9, "Atlanta, Georgia, USA"),
    call("e", "issues", 400), call("f", "issues", -1), call("g", "funding", 5, "Paris, France"), call("h", "conferences", 5, "Lagos, Nigeria"), call("i", "conferences", 5, "Singapore"), call("j", "conferences", 5, "Online"),
  ].filter((item) => stateOf(item, start).state !== "closed");
  assert.deepEqual(byCountry(calls, countries).map((group) => group.name), ["China", "India", "Nigeria", "Singapore", "USA", "Vietnam"]);
  const months = byMonth(calls, start);
  assert.equal(months.length, 12);
  assert.deepEqual([months[0].name, months[0].calls.length, months[1].calls.map((item) => item.id)], ["January 2027", 7, ["b"]]);
  assert.equal(byTopic(calls).find((group) => group.id === "Security").calls.length, 9);
});

test("a visitor's list becomes a calendar file with whole days", async () => {
  const { calendarFile } = await import("../app/calls/saved.ts");
  const title = "Edge, cloud; and a very long title that does not fit on one line of the calendar format";
  const file = calendarFile([{ id: "a", kind: "issues", groups: [], title, url: "https://example.org", source: "x", date: "2027-01-31" }, { id: "b", title: "No date" }], new Date("2027-01-01T10:00:00Z"));
  assert.match(file, /DTSTART;VALUE=DATE:20270131\r\nDTEND;VALUE=DATE:20270201/);
  assert.match(file.replace(/\r\n /g, ""), /SUMMARY:Closes: Edge\\, cloud\\; and/);
  assert.equal(file.match(/BEGIN:VEVENT/g).length, 1);
  assert.ok(file.split("\r\n").every((line) => line.length <= 75));
});

test("the text of an official page becomes headings, paragraphs and lists", () => {
  assert.deepEqual(blocks('<h2>Scope</h2><p>Secure <b>networks</b></p><ul><li>5G</li><li>6G</li></ul><script>x()</script><h3>End</h3>'), {
    text: [["h", "Scope"], ["p", "Secure networks"], ["l", ["5G", "6G"]]],
  });
  assert.equal(blocks(`<p>${"word ".repeat(2000)}</p>`).more, true);
});
