import type { ScholarSnapshot } from "./scholar-data";

/**
 * Firebase visitor counter — mirrors the reference site (portfolio-6a1b9)
 * Tracks combined views + clicks against Firebase Realtime Database.
 * Also reads the newest Google Scholar numbers.
 */

// ─── Firebase SDK (imported at module level so they can be tree-shaken) ─────

let firebaseInitialized = false;
let db: ReturnType<typeof import("firebase/database").getDatabase> | null = null;
let viewsRef: ReturnType<typeof import("firebase/database").ref> | null = null;
let clicksRef: ReturnType<typeof import("firebase/database").ref> | null = null;

const firebaseConfig = {
  apiKey: "AIzaSyDaV2ARQU9EwLKo3mN02VoIiwm4w7jksOo",
  authDomain: "portfolio-6a1b9.firebaseapp.com",
  databaseURL: "https://portfolio-6a1b9-default-rtdb.firebaseio.com",
  projectId: "portfolio-6a1b9",
  appId: "1:604162259556:web:9388758fb2a3c61d977d71",
};

// Storage keys (matching reference site)
const PENDING_VIEWS_KEY = "visitor-counter:pending-views:site-total";
const PENDING_CLICKS_KEY = "visitor-counter:pending-clicks:site-total";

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

function getPending(key: string): number {
  try {
    return parseCounterValue(window.localStorage.getItem(key));
  } catch {
    return 0;
  }
}

function setPending(key: string, count: number) {
  try {
    const safe = parseCounterValue(count);
    if (safe <= 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, String(safe));
  } catch {
    // ignore
  }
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
    viewsRef = ref(db, "visitor-counter/site-total-views");
    clicksRef = ref(db, "visitor-counter/site-total-clicks");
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

let latestViews = 14280;
let latestClicks = 570;
let hasQueuedView = false;
let flushingViews = false;
let flushingClicks = false;

const activeCounterSubscribers = new Set<(total: number) => void>();

function computeTotal() {
  return latestViews + latestClicks + getPending(PENDING_VIEWS_KEY) + getPending(PENDING_CLICKS_KEY);
}

function broadcastTotal() {
  const total = computeTotal();
  activeCounterSubscribers.forEach((fn) => fn(total));
}

export function subscribeVisitorCounter(cb: VisitorCounterCallbacks): () => void {
  if (typeof window === "undefined") return () => {};

  activeCounterSubscribers.add(cb.onTotal);
  cb.onTotal(computeTotal());

  let unsubViews: (() => void) | undefined;
  let unsubClicks: (() => void) | undefined;
  let destroyed = false;

  const flushViews = async () => {
    if (flushingViews || !viewsRef) return;
    const delta = getPending(PENDING_VIEWS_KEY);
    if (delta <= 0) return;
    flushingViews = true;
    try {
      const { runTransaction } = await import("firebase/database");
      const result = await runTransaction(viewsRef, (cur) => ({
        count: Math.max(14280, parseCounterValue(cur) + delta),
        updated_at: new Date().toISOString(),
      }));
      if (result.snapshot.exists()) {
        latestViews = Math.max(14280, parseCounterValue(result.snapshot.val()));
      }
      setPending(PENDING_VIEWS_KEY, Math.max(0, getPending(PENDING_VIEWS_KEY) - delta));
      broadcastTotal();
    } catch {
      // keep pending for next sync
    } finally {
      flushingViews = false;
      if (getPending(PENDING_VIEWS_KEY) > 0) setTimeout(flushViews, 800);
    }
  };

  const flushClicks = async () => {
    if (flushingClicks || !clicksRef) return;
    const delta = getPending(PENDING_CLICKS_KEY);
    if (delta <= 0) return;
    flushingClicks = true;
    try {
      const { runTransaction } = await import("firebase/database");
      const result = await runTransaction(clicksRef, (cur) => ({
        count: Math.max(570, parseCounterValue(cur) + delta),
        updated_at: new Date().toISOString(),
      }));
      if (result.snapshot.exists()) {
        latestClicks = Math.max(570, parseCounterValue(result.snapshot.val()));
      }
      setPending(PENDING_CLICKS_KEY, Math.max(0, getPending(PENDING_CLICKS_KEY) - delta));
      broadcastTotal();
    } catch {
      // keep pending for next sync
    } finally {
      flushingClicks = false;
      if (getPending(PENDING_CLICKS_KEY) > 0) setTimeout(flushClicks, 800);
    }
  };

  const queueView = () => {
    if (hasQueuedView) return;
    hasQueuedView = true;
    setPending(PENDING_VIEWS_KEY, getPending(PENDING_VIEWS_KEY) + 1);
    broadcastTotal();
    void flushViews();
  };

  const queueClick = (e: MouseEvent) => {
    if (!e.isTrusted) return;
    setPending(PENDING_CLICKS_KEY, getPending(PENDING_CLICKS_KEY) + 1);
    broadcastTotal();
    void flushClicks();
  };

  const onVisibility = () => {
    if (document.visibilityState !== "visible") return;
    if (getPending(PENDING_VIEWS_KEY) > 0) void flushViews();
    if (getPending(PENDING_CLICKS_KEY) > 0) void flushClicks();
  };

  const onOnline = () => {
    if (getPending(PENDING_VIEWS_KEY) > 0) void flushViews();
    if (getPending(PENDING_CLICKS_KEY) > 0) void flushClicks();
  };

  // Flush any leftover pending counts from previous sessions
  if (getPending(PENDING_VIEWS_KEY) > 0) void flushViews();
  if (getPending(PENDING_CLICKS_KEY) > 0) void flushClicks();

  // Immediate REST fetch for instantaneous synchronized count across all devices
  fetch("https://portfolio-6a1b9-default-rtdb.firebaseio.com/visitor-counter/site-total-views.json")
    .then((res) => res.json())
    .then((d) => {
      if (!destroyed && d) {
        latestViews = Math.max(14280, parseCounterValue(d));
        broadcastTotal();
      }
    })
    .catch(() => {});

  fetch("https://portfolio-6a1b9-default-rtdb.firebaseio.com/visitor-counter/site-total-clicks.json")
    .then((res) => res.json())
    .then((d) => {
      if (!destroyed && d) {
        latestClicks = Math.max(570, parseCounterValue(d));
        broadcastTotal();
      }
    })
    .catch(() => {});

  // Start Firebase
  initFirebase().then(async () => {
    if (destroyed) return;
    if (!viewsRef || !clicksRef) return;

    try {
      const { onValue } = await import("firebase/database");

      unsubViews = onValue(
        viewsRef,
        (snap) => {
          if (snap.exists()) {
            latestViews = Math.max(14280, parseCounterValue(snap.val()));
            broadcastTotal();
          }
        },
        () => {}
      );

      unsubClicks = onValue(
        clicksRef,
        (snap) => {
          if (snap.exists()) {
            latestClicks = parseCounterValue(snap.val());
            broadcastTotal();
          }
        },
        () => {}
      );

      queueView();
    } catch (e) {
      console.warn("Firebase subscribe error:", e);
    }
  });

  document.addEventListener("click", queueClick, { passive: true, capture: true });
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", onOnline);

  return () => {
    destroyed = true;
    activeCounterSubscribers.delete(cb.onTotal);
    unsubViews?.();
    unsubClicks?.();
    document.removeEventListener("click", queueClick, true);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("online", onOnline);
  };
}
