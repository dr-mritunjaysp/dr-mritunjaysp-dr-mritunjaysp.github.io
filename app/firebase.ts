import type { ScholarSnapshot } from "./scholar-data";

/**
 * Firebase visitor counter (portfolio-6a1b9): one all-time total, the same on every device.
 * A browser adds 1 on its first visit only; page loads, return visits and clicks add nothing.
 * Also reads the newest Google Scholar numbers.
 */

// ─── Firebase SDK (imported at module level so they can be tree-shaken) ─────

let firebaseInitialized = false;
let db: ReturnType<typeof import("firebase/database").getDatabase> | null = null;
let visitorsRef: ReturnType<typeof import("firebase/database").ref> | null = null;

const firebaseConfig = {
  apiKey: "AIzaSyDaV2ARQU9EwLKo3mN02VoIiwm4w7jksOo",
  authDomain: "portfolio-6a1b9.firebaseapp.com",
  databaseURL: "https://portfolio-6a1b9-default-rtdb.firebaseio.com",
  projectId: "portfolio-6a1b9",
  appId: "1:604162259556:web:9388758fb2a3c61d977d71",
};

/** "pending" from the first visit until Firebase has added this browser, then "counted". */
const VISITOR_KEY = "visitor-counter:unique-visitor";
/** The Firebase library leaves this behind in browsers that visited, and were counted, before VISITOR_KEY existed. */
const EARLIER_VISIT_KEY = "firebase:host:portfolio-6a1b9-default-rtdb.firebaseio.com";

// ─── Helpers ────────────────────────────────────────────────────────────────

function parseCounterValue(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  if (typeof value === "string") {
    const n = Number(value);
    if (Number.isFinite(n)) return Math.max(0, Math.floor(n));
  }
  if (value && typeof value === "object" && "count" in value) {
    return parseCounterValue((value as { count: unknown }).count);
  }
  return 0;
}

type VisitorState = "pending" | "counted";

/** Whether this browser still has to be counted. Null when it keeps no storage, as a return visit could not be told apart. */
export function readVisitorState(storage: Pick<Storage, "getItem" | "setItem">): VisitorState | null {
  try {
    const saved = storage.getItem(VISITOR_KEY);
    if (saved === "counted" || saved === "pending") return saved;
    const state = storage.getItem(EARLIER_VISIT_KEY) ? "counted" : "pending";
    storage.setItem(VISITOR_KEY, state);
    return storage.getItem(VISITOR_KEY) === state ? state : null;
  } catch {
    return null;
  }
}

/** The total after one more visitor. The first one carries the old total of views and clicks over. */
export function addVisitor(current: unknown, oldTotal: number): number {
  return (current == null ? oldTotal : parseCounterValue(current)) + 1;
}

// ─── Initializer ────────────────────────────────────────────────────────────

async function initFirebase() {
  if (firebaseInitialized) return;
  firebaseInitialized = true;

  try {
    const { getApps, getApp, initializeApp } = await import("firebase/app");
    const { getDatabase, ref } = await import("firebase/database");

    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    db = getDatabase(app);
    visitorsRef = ref(db, "visitor-counter/site-unique-visitors");
  } catch (e) {
    console.warn("Firebase init failed:", e);
  }
}

// ─── Public API ─────────────────────────────────────────────────────────────

export interface VisitorCounterCallbacks {
  onTotal: (total: number) => void;
}

/** The updater reads Google Scholar about once an hour; open pages look for its result more often. */
const SCHOLAR_CHECK_INTERVAL_MS = 10 * 60 * 1000;
const SCHOLAR_SNAPSHOT_URL =
  "https://raw.githubusercontent.com/dr-mritunjaysp/" +
  "dr-mritunjaysp-dr-mritunjaysp.github.io/main/public/data/google-scholar.json";
const SCHOLAR_CURRENT_URL =
  "https://portfolio-6a1b9-default-rtdb.firebaseio.com/visitor-counter/scholar-metrics/current.json";

const isCount = (value: unknown) => Number.isInteger(value) && Number(value) >= 0;

/** Returns the usable parts of a record, or null when its totals are not numbers. */
function cleanSnapshot(value: unknown): Partial<ScholarSnapshot> | null {
  if (!value || typeof value !== "object") return null;
  const { total_citations, h_index, i10_index, fetched_at, papers, citations_per_year, since, history } =
    value as Partial<ScholarSnapshot>;
  const at = Date.parse(String(fetched_at));
  if (![total_citations, h_index, i10_index].every(isCount) || !(at <= Date.now() + 10 * 60 * 1000)) return null;
  return {
    total_citations,
    h_index,
    i10_index,
    fetched_at,
    ...(Array.isArray(papers) && papers.length >= 10 && papers.every((paper) => typeof paper?.title === "string" && isCount(paper.citations))
      ? { papers }
      : {}),
    ...(Array.isArray(citations_per_year) && citations_per_year.length && citations_per_year.every((bar) => isCount(bar?.year) && isCount(bar?.citations))
      ? { citations_per_year }
      : {}),
    ...(since && [since.year, since.total_citations, since.h_index, since.i10_index].every(isCount) ? { since } : {}),
    ...(Array.isArray(history) && history.length && history.every((reading) => isCount(reading?.citations) && !Number.isNaN(Date.parse(reading.date)))
      ? { history }
      : {}),
  };
}

async function readJson(url: string): Promise<unknown> {
  try {
    const response = await fetch(url, { cache: "no-store", headers: { Accept: "application/json" } });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/**
 * Puts the newest reading over the older ones, so a number may also go down when Google Scholar corrects it.
 * The Firebase record can be written by anyone, so it counts only when it is close to the file kept on GitHub.
 */
export function mergeSnapshots(base: ScholarSnapshot, saved: unknown, current: unknown): ScholarSnapshot {
  const time = (snapshot: Partial<ScholarSnapshot>) => Date.parse(snapshot.fetched_at ?? "") || 0;
  let result = base;
  const file = cleanSnapshot(saved);
  if (file && time(file) >= time(result)) result = { ...result, ...file };
  const live = cleanSnapshot(current);
  if (live && time(live) > time(result)) {
    const ratio = (live.total_citations ?? 0) / result.total_citations;
    if (ratio > 0.9 && ratio < 1.25) result = { ...result, ...live };
  }
  return result;
}

/** Calls back with the newest numbers now, every ten minutes and when the reader returns to the page. */
export function subscribeScholarSnapshot(base: ScholarSnapshot, cb: (snapshot: ScholarSnapshot) => void): () => void {
  let latest = base;
  let checkedAt = 0;
  let destroyed = false;
  const check = async () => {
    if (document.visibilityState !== "visible" || Date.now() - checkedAt < 60_000) return;
    checkedAt = Date.now();
    const minute = Math.floor(checkedAt / 60_000);
    const [saved, current] = await Promise.all([
      readJson(`${SCHOLAR_SNAPSHOT_URL}?v=${minute}`),
      readJson(SCHOLAR_CURRENT_URL),
    ]);
    if (destroyed) return;
    const next = mergeSnapshots(latest, saved, current);
    if (next !== latest) cb((latest = next));
  };
  void check();
  const timer = window.setInterval(check, SCHOLAR_CHECK_INTERVAL_MS);
  document.addEventListener("visibilitychange", check);
  return () => {
    destroyed = true;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", check);
  };
}

const COUNTER_URL = "https://portfolio-6a1b9-default-rtdb.firebaseio.com/visitor-counter";

let latestTotal: number | null = null;
let countingVisitor = false;

const activeCounterSubscribers = new Set<(total: number) => void>();

function publishTotal(total: number) {
  latestTotal = total;
  activeCounterSubscribers.forEach((fn) => fn(total));
}

/** The total of views and clicks from before visitors were counted once each; null when it cannot be read. */
async function readOldTotal(): Promise<number | null> {
  const [views, clicks] = await Promise.all([
    readJson(`${COUNTER_URL}/site-total-views.json`),
    readJson(`${COUNTER_URL}/site-total-clicks.json`),
  ]);
  return views && clicks ? parseCounterValue(views) + parseCounterValue(clicks) : null;
}

/** Two tabs opened together must not both add this browser. */
async function countVisitor() {
  if (navigator.locks) await navigator.locks.request(VISITOR_KEY, addThisBrowser);
  else await addThisBrowser();
}

/** Adds this browser to the total, once. Without a connection it stays pending for the next try. */
async function addThisBrowser() {
  if (countingVisitor || !visitorsRef || readVisitorState(window.localStorage) !== "pending") return;
  countingVisitor = true;
  try {
    const { get, runTransaction } = await import("firebase/database");
    const started = (await get(visitorsRef)).exists();
    const oldTotal = started ? 0 : await readOldTotal();
    if (oldTotal === null) return;
    const result = await runTransaction(visitorsRef, (current) =>
      // The library first calls this with an empty local copy; the server then sends the real one.
      ({ count: addVisitor(current, oldTotal), updated_at: new Date().toISOString() }),
    );
    if (result.committed) {
      window.localStorage.setItem(VISITOR_KEY, "counted");
      publishTotal(parseCounterValue(result.snapshot.val()));
    }
  } catch {
    // stays pending
  } finally {
    countingVisitor = false;
  }
}

export function subscribeVisitorCounter(cb: VisitorCounterCallbacks): () => void {
  if (typeof window === "undefined") return () => {};

  let destroyed = false;
  let unsubscribe: (() => void) | undefined;

  activeCounterSubscribers.add(cb.onTotal);
  if (latestTotal !== null) cb.onTotal(latestTotal);

  // Before Firebase starts, because Firebase itself leaves EARLIER_VISIT_KEY.
  try {
    readVisitorState(window.localStorage);
  } catch {
    // the browser blocks storage
  }

  // A plain request shows the total sooner than the live connection does.
  void (async () => {
    const current = await readJson(`${COUNTER_URL}/site-unique-visitors.json`);
    const total = current ? parseCounterValue(current) : await readOldTotal();
    if (!destroyed && latestTotal === null && total !== null) publishTotal(total);
  })();

  void initFirebase().then(async () => {
    if (destroyed || !visitorsRef) return;
    try {
      const { onValue } = await import("firebase/database");
      if (destroyed) return;
      unsubscribe = onValue(
        visitorsRef,
        (snap) => {
          if (snap.exists()) publishTotal(parseCounterValue(snap.val()));
        },
        () => {},
      );
      await countVisitor();
    } catch (e) {
      console.warn("Firebase subscribe error:", e);
    }
  });

  const retry = () => {
    if (document.visibilityState === "visible") void countVisitor();
  };
  document.addEventListener("visibilitychange", retry);
  window.addEventListener("online", retry);

  return () => {
    destroyed = true;
    activeCounterSubscribers.delete(cb.onTotal);
    unsubscribe?.();
    document.removeEventListener("visibilitychange", retry);
    window.removeEventListener("online", retry);
  };
}
