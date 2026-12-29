import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  buildFirebaseScholarUpdate,
  parseGoogleScholarProfileHtml,
  writeSnapshotIfChanged,
  parseCitationsPerYear,
  parseSerpApiProfile,
  fetchSerpApiSnapshot,
} from "../scripts/update-google-scholar.mjs";

const profileHtml = `
  <table id="gsc_rsb_st">
    <tr><td class="gsc_rsb_std">640</td><td class="gsc_rsb_std">620</td></tr>
    <tr><td class="gsc_rsb_std">14</td><td class="gsc_rsb_std">14</td></tr>
    <tr><td class="gsc_rsb_std">17</td><td class="gsc_rsb_std">17</td></tr>
  </table>
  <table><tbody>
    ${Array.from({ length: 10 }, (_, index) => `
      <tr class="gsc_a_tr">
        <td class="gsc_a_t"><a class="gsc_a_at" href="/citations?citation_for_view=MdGRPEIAAAAJ:id${index}">Paper ${index}</a></td>
        <td class="gsc_a_c"><a class="gsc_a_ac" href="https://scholar.google.com/scholar?cites=${index}">${81 - index}</a></td>
        <td class="gsc_a_y"><span>2026</span></td>
      </tr>`).join("")}
  </tbody></table>`;

test("parses aggregate and individual Google Scholar citations", () => {
  const snapshot = parseGoogleScholarProfileHtml(
    profileHtml,
    "2026-09-12T00:00:00.000Z",
  );

  assert.equal(snapshot.total_citations, 640);
  assert.equal(snapshot.h_index, 14);
  assert.equal(snapshot.i10_index, 17);
  assert.equal(snapshot.papers.length, 10);
  assert.equal(snapshot.papers[0].citations, 81);
  assert.match(snapshot.papers[0].scholar_url, /citation_for_view=MdGRPEIAAAAJ:id0/);
});

test("does not rewrite the snapshot when only the fetch time changes", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "scholar-sync-"));
  const output = path.join(directory, "google-scholar.json");
  const first = parseGoogleScholarProfileHtml(profileHtml, "2026-09-12T00:00:00.000Z");
  const second = { ...first, fetched_at: "2026-09-12T01:00:00.000Z" };

  assert.equal(await writeSnapshotIfChanged(first, output), true);
  assert.equal(await writeSnapshotIfChanged(second, output), false);
  assert.equal(JSON.parse(await readFile(output, "utf8")).fetched_at, first.fetched_at);
});

test("publishes aggregate and individual citations in one Firebase update", () => {
  const snapshot = parseGoogleScholarProfileHtml(profileHtml);
  const update = buildFirebaseScholarUpdate(snapshot);

  assert.equal(update["scholar-metrics"].current.total_citations, 640);
  assert.equal(update["scholar-metrics"].current.h_index, 14);
  assert.equal(update["scholar-metrics"].current.i10_index, 17);
  assert.equal(update["publication-citations"].length, 10);
  assert.equal(update["publication-citations"][0].citations, 81);
});

test("runs the Scholar updater hourly and serves the shared live snapshot", async () => {
  const [workflow, firebaseClient, snapshot] = await Promise.all([
    readFile(new URL("../.github/workflows/update-google-scholar.yml", import.meta.url), "utf8"),
    readFile(new URL("../app/firebase.ts", import.meta.url), "utf8"),
    readFile(new URL("../public/data/google-scholar.json", import.meta.url), "utf8").then(JSON.parse),
  ]);

  assert.match(workflow, /cron:\s*"17 \* \* \* \*"/);
  assert.match(workflow, /node scripts\/update-google-scholar\.mjs --firebase/);
  assert.match(firebaseClient, /raw\.githubusercontent\.com/);
  assert.match(firebaseClient, /SCHOLAR_CHECK_INTERVAL_MS = 10 \* 60 \* 1000/);
  // The updater changes these numbers, so only the first verified reading is a floor.
  assert.ok(snapshot.total_citations >= 640);
  assert.ok(snapshot.h_index >= 14);
  assert.ok(snapshot.i10_index >= 17);
  assert.ok(snapshot.papers.length >= 21);
});

test("keeps one citation reading per day for the growth graph", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "scholar-sync-"));
  const output = path.join(directory, "google-scholar.json");
  const first = parseGoogleScholarProfileHtml(profileHtml, "2026-09-12T00:00:00.000Z");
  const total = first.total_citations;

  await writeSnapshotIfChanged(first, output);
  await writeSnapshotIfChanged({ ...first, total_citations: total + 1, fetched_at: "2026-09-12T05:00:00.000Z" }, output);
  await writeSnapshotIfChanged({ ...first, total_citations: total + 2, fetched_at: "2026-09-13T05:00:00.000Z" }, output);

  const { history } = JSON.parse(await readFile(output, "utf8"));
  assert.deepEqual(
    history.map(({ date, citations }) => [date, citations]),
    [
      ["2026-09-12", total + 1],
      ["2026-09-13", total + 2],
    ],
  );
});

test("reads citations per year as Google Scholar draws them, with empty years as zero", () => {
  const html = `<div class="gsc_md_hist_b">
    <span class="gsc_g_t" style="right:72px">2024</span><span class="gsc_g_t" style="right:40px">2025</span><span class="gsc_g_t" style="right:8px">2026</span>
    <a href="javascript:void(0)" class="gsc_g_a" style="right:77px;height:12px;z-index:3"><span class="gsc_g_al">45</span></a>
    <a href="javascript:void(0)" class="gsc_g_a" style="right:13px;height:90px;z-index:1"><span class="gsc_g_al">395</span></a>
  </div>`;
  assert.deepEqual(parseCitationsPerYear(html), [
    { year: 2024, citations: 45 },
    { year: 2025, citations: 0 },
    { year: 2026, citations: 395 },
  ]);
});

const serpApiProfile = {
  articles: Array.from({ length: 10 }, (_, index) => ({
    title: `Paper ${index}`,
    link: `https://scholar.google.com/citations?citation_for_view=MdGRPEIAAAAJ:id${index}`,
    year: "2026",
    cited_by: index === 9 ? { value: null } : { value: 81 - index, link: `https://scholar.google.com/scholar?cites=${index}` },
  })),
  cited_by: {
    table: [
      { citations: { all: 772, since_2021: 769 } },
      { h_index: { all: 16, since_2021: 15 } },
      { i10_index: { all: 17, since_2021: 14 } },
    ],
    graph: [{ year: 2025, citations: 292 }, { year: 2026, citations: 395 }],
  },
};

test("reads the same numbers through SerpApi", () => {
  const snapshot = parseSerpApiProfile(serpApiProfile);
  assert.deepEqual([snapshot.total_citations, snapshot.h_index, snapshot.i10_index], [772, 16, 17]);
  assert.deepEqual(snapshot.since, { year: 2021, total_citations: 769, h_index: 15, i10_index: 14 });
  assert.deepEqual(snapshot.citations_per_year, serpApiProfile.cited_by.graph);
  assert.equal(snapshot.papers[9].citations, 0);
  const repeated = { ...serpApiProfile, articles: [...serpApiProfile.articles, { title: "PAPER 0:", cited_by: { value: 2 } }] };
  assert.deepEqual(parseSerpApiProfile(repeated).papers, snapshot.papers);
  assert.throws(() => parseSerpApiProfile({ error: "none" }), /incomplete/);
});

test("never shows the SerpApi key in an error", async () => {
  await assert.rejects(
    fetchSerpApiSnapshot("private-key", async () => ({ ok: false, status: 401 })),
    (error) => /HTTP 401/.test(error.message) && !error.message.includes("private-key"),
  );
});

test("saves an unchanged reading once a week so that the schedule stays on", async () => {
  const output = path.join(await mkdtemp(path.join(os.tmpdir(), "scholar-sync-")), "google-scholar.json");
  const first = parseGoogleScholarProfileHtml(profileHtml, "2026-09-12T00:00:00.000Z");
  assert.equal(await writeSnapshotIfChanged(first, output), true);
  assert.equal(await writeSnapshotIfChanged({ ...first, fetched_at: "2026-09-18T00:00:00.000Z" }, output), false);
  assert.equal(await writeSnapshotIfChanged({ ...first, fetched_at: "2026-09-19T01:00:00.000Z" }, output), true);
});
