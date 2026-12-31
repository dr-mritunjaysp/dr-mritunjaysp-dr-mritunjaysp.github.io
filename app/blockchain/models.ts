/** The rules behind the simulations. No drawing here, so each one can be tested alone. */

/** A repeatable source of random numbers, so the first picture is the same on every computer. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Picks a place in the list, with a chance in proportion to its weight. -1 when all weights are zero. */
export function pickWeighted(weights: number[], random: () => number): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return -1;
  let left = random() * total;
  for (let i = 0; i < weights.length; i += 1) {
    left -= weights[i];
    if (left < 0) return i;
  }
  return weights.length - 1;
}

/* ---------- Gossip network ---------- */

export type Net = { nodes: { x: number; y: number }[]; links: { a: number; b: number; ms: number }[] };

/** Time at which each node first hears the message, and from whom. Offline nodes neither hear nor pass on. */
export function gossip(net: Net, from: number, offline: Set<number>) {
  const at = net.nodes.map(() => Infinity);
  const via = net.nodes.map(() => -1);
  const done = new Set<number>();
  if (!offline.has(from)) at[from] = 0;
  for (;;) {
    let next = -1;
    at.forEach((time, node) => {
      if (!done.has(node) && time < Infinity && (next < 0 || time < at[next])) next = node;
    });
    if (next < 0) return { at, via };
    done.add(next);
    for (const { a, b, ms } of net.links) {
      if (a !== next && b !== next) continue;
      const other = a === next ? b : a;
      if (offline.has(other) || at[next] + ms >= at[other]) continue;
      at[other] = at[next] + ms;
      via[other] = next;
    }
  }
}

/* ---------- Proof of work ---------- */

export type Epoch = { hashrate: number; difficulty: number; minutes: number };

/** Difficulty rule in the style of Bitcoin: each period, scale by target time / real time, at most 4 times either way. */
export function retarget(hashrates: number[], targetMinutes = 10): Epoch[] {
  let difficulty = hashrates[0];
  return hashrates.map((hashrate) => {
    const minutes = (targetMinutes * difficulty) / hashrate;
    const epoch = { hashrate, difficulty, minutes };
    difficulty *= Math.min(4, Math.max(0.25, targetMinutes / minutes));
    return epoch;
  });
}

/**
 * Chance that an attacker with share q of the hash power undoes a payment with z confirmations.
 * Exact count of attacker blocks (negative binomial), with the catch-up rule (q/p)^gap.
 */
export function attackChance(q: number, z: number): number {
  const p = 1 - q;
  if (q >= p) return 1;
  let safe = 0;
  let ways = 1; // C(m + z - 1, m)
  for (let m = 0; m <= z; m += 1) {
    if (m > 0) ways = (ways * (m + z - 1)) / m;
    if (z === 0) ways = m === 0 ? 1 : 0;
    safe += ways * p ** z * q ** m * (1 - (q / p) ** (z - m));
  }
  return Math.min(1, Math.max(0, 1 - safe));
}

/** One race. Positive lead: the honest chain is ahead. The attacker wins on reaching a tie. */
export function attackRace(q: number, z: number, random: () => number, giveUp = 60) {
  const steps: { honest: number; attacker: number }[] = [{ honest: 0, attacker: 0 }];
  let honest = 0;
  let attacker = 0;
  for (;;) {
    if (honest >= z && attacker >= honest) return { steps, won: true };
    if (honest - attacker >= giveUp) return { steps, won: false };
    if (honest + attacker > 5000) return { steps, won: false };
    if (random() < q) attacker += 1;
    else honest += 1;
    steps.push({ honest, attacker });
  }
}

/* ---------- Byzantine agreement ---------- */

export function pbft(n: number, silent: Set<number>, view: number) {
  const f = Math.floor((n - 1) / 3);
  const quorum = Math.ceil((n + f + 1) / 2);
  const primary = view % n;
  const honest = n - silent.size;
  const primaryOk = !silent.has(primary);
  return { f, quorum, primary, honest, primaryOk, decided: primaryOk && honest >= quorum };
}

/* ---------- Fees ---------- */

/** Next base fee (EIP-1559): up or down by at most one eighth, by how far the block was from its half-full target. */
export const nextBaseFee = (base: number, fullness: number) => base * (1 + (Math.min(1, Math.max(0, fullness)) - 0.5) / 0.5 / 8);

/** How full the block gets: people leave when the fee is above what they will pay. */
export const blockFullness = (demand: number, base: number, comfortable = 20) =>
  Math.min(1, Math.max(0, demand * Math.sqrt(comfortable / base)));

/* ---------- Constant product market ---------- */

export function swap(x: number, y: number, amountIn: number, fee = 0.003) {
  const usable = amountIn * (1 - fee);
  const out = (y * usable) / (x + usable);
  const spot = y / x;
  const paid = amountIn > 0 ? out / amountIn : spot;
  return { out, spot, paid, x: x + amountIn, y: y - out, impact: 1 - paid / spot };
}

/* ---------- Schnorr identification with small numbers ---------- */

export const GROUP = { p: 2039, q: 1019, g: 4 };

export function powMod(base: number, exponent: number, modulus: number): number {
  let result = 1;
  let value = base % modulus;
  for (let left = exponent; left > 0; left = Math.floor(left / 2)) {
    if (left % 2 === 1) result = (result * value) % modulus;
    value = (value * value) % modulus;
  }
  return result;
}

export function schnorr(x: number, r: number, c: number) {
  const { p, q, g } = GROUP;
  const y = powMod(g, x, p);
  const t = powMod(g, r, p);
  const s = (r + c * x) % q;
  return { y, t, s, left: powMod(g, s, p), right: (t * powMod(y, c, p)) % p };
}

/* ---------- BB84 key exchange ---------- */

export type Photon = { bit: number; aliceBase: number; eveBase: number; bobBase: number; bobBit: number; kept: boolean; error: boolean };

export function bb84(count: number, eve: boolean, random: () => number): Photon[] {
  const coin = () => (random() < 0.5 ? 0 : 1);
  return Array.from({ length: count }, () => {
    const bit = coin();
    const aliceBase = coin();
    const eveBase = coin();
    const bobBase = coin();
    let base = aliceBase;
    let value = bit;
    const eveGuess = coin();
    const bobGuess = coin();
    if (eve) {
      if (eveBase !== base) value = eveGuess;
      base = eveBase;
    }
    const bobBit = bobBase === base ? value : bobGuess;
    const kept = aliceBase === bobBase;
    return { bit, aliceBase, eveBase, bobBase, bobBit, kept, error: kept && bobBit !== bit };
  });
}

/* ---------- A curve small enough to draw: y² = x³ + 7 modulo 67, with 79 points ---------- */

export type Dot = [number, number] | null;
export const CURVE = { p: 67, n: 79, G: [2, 22] as [number, number] };

export const wrap = (value: number, base: number) => ((value % base) + base) % base;

/** The number that gives 1 when multiplied by the value. The base must be prime. */
export const inverseOf = (value: number, base: number) => powMod(wrap(value, base), base - 2, base);

/** The slope used to add two points, or null when the line is vertical. */
export function slopeOf(a: [number, number], b: [number, number]): number | null {
  const { p } = CURVE;
  if (a[0] === b[0] && (a[1] + b[1]) % p === 0) return null;
  return a[0] === b[0] ? wrap(3 * a[0] * a[0] * inverseOf(2 * a[1], p), p) : wrap((b[1] - a[1]) * inverseOf(b[0] - a[0], p), p);
}

export function addDots(a: Dot, b: Dot): Dot {
  if (!a) return b;
  if (!b) return a;
  const { p } = CURVE;
  const slope = slopeOf(a, b);
  if (slope === null) return null;
  const x = wrap(slope * slope - a[0] - b[0], p);
  return [x, wrap(slope * (a[0] - x) - a[1], p)];
}

export function timesDot(times: number, dot: Dot): Dot {
  let result: Dot = null;
  for (let left = times, base = dot; left > 0; left = Math.floor(left / 2)) {
    if (left % 2) result = addDots(result, base);
    base = addDots(base, base);
  }
  return result;
}

export const curveDots = (): [number, number][] =>
  Array.from({ length: CURVE.n - 1 }, (_, index) => timesDot(index + 1, CURVE.G) as [number, number]);

export function smallSign(z: number, d: number, k: number) {
  const { n, G } = CURVE;
  const R = timesDot(k, G) as [number, number];
  const r = R[0] % n;
  return { R, r, s: wrap(inverseOf(k, n) * wrap(z + r * d, n), n) };
}

export function smallCheck(z: number, r: number, s: number, Q: Dot) {
  const { n, G } = CURVE;
  const w = inverseOf(s, n);
  const u1 = wrap(z * w, n);
  const u2 = wrap(r * w, n);
  const point = addDots(timesDot(u1, G), timesDot(u2, Q));
  return { w, u1, u2, point, ok: s !== 0 && point !== null && point[0] % n === r };
}

/** Two signatures with the same k give away k, and then the private key. */
export function stealKey(z1: number, s1: number, z2: number, s2: number, r: number) {
  const { n } = CURVE;
  const k = wrap(wrap(z1 - z2, n) * inverseOf(s1 - s2, n), n);
  return { k, d: wrap(wrap(s1 * k - z1, n) * inverseOf(r, n), n) };
}

/* ---------- A tiny virtual machine ---------- */

export type Op = { at: number; name: string; value?: number; gas: number };
export type Frame = { op: number; stack: number[]; gas: number; stored: number | null; note: string };

/** Runs a program step by step. Prices are those of Ethereum before the upgrade planned for January 2027. */
export function runStack(program: Op[], limit: number, most = 200): { frames: Frame[]; end: "done" | "dry" } {
  const frames: Frame[] = [{ op: 0, stack: [], gas: limit, stored: null, note: "Ready. The stack is empty." }];
  let stack: number[] = [];
  let gas = limit;
  let stored: number | null = null;
  let at = 0;
  while (frames.length < most) {
    const op = program[at];
    if (op.name === "STOP") {
      frames.push({ op: at, stack, gas, stored, note: "STOP: the program has ended, and the new state is kept." });
      return { frames, end: "done" };
    }
    if (gas < op.gas) {
      frames.push({ op: at, stack: [], gas: 0, stored: null, note: `${op.name} costs ${op.gas.toLocaleString("en-US")} gas, but only ${gas.toLocaleString("en-US")} is left. All changes are undone.` });
      return { frames, end: "dry" };
    }
    gas -= op.gas;
    let note = "";
    let next = at + 1;
    const [top = 0, under = 0] = [stack[stack.length - 1], stack[stack.length - 2]];
    if (op.name === "PUSH1") {
      stack = [...stack, op.value ?? 0];
      note = `PUSH1 ${op.value}: put ${op.value} on top.`;
    } else if (op.name === "ADD" || op.name === "MUL") {
      const result = op.name === "ADD" ? top + under : top * under;
      stack = [...stack.slice(0, -2), result];
      note = `${op.name}: take ${top} and ${under}, put back ${result}.`;
    } else if (op.name === "SSTORE") {
      stored = under;
      stack = stack.slice(0, -2);
      note = `SSTORE: write ${under} into storage slot ${top}. Every node keeps it from now on, so it is dear.`;
    } else if (op.name === "JUMPDEST") {
      note = "JUMPDEST: a mark where a jump may land.";
    } else if (op.name === "JUMP") {
      next = program.findIndex((other) => other.at === top);
      stack = stack.slice(0, -1);
      note = "JUMP: go back to the start.";
    }
    frames.push({ op: next, stack, gas, stored, note });
    at = next;
  }
  return { frames, end: "done" };
}

/* ---------- Pool owner against holder ---------- */

/** Value of a pool share compared with holding, when the price has changed by the factor r. Zero or less. */
export const poolLoss = (r: number) => (2 * Math.sqrt(r)) / (1 + r) - 1;

/* ---------- Pieces of a polynomial ---------- */

/** The value at x of the polynomial through the given points, modulo a prime. */
export function through(points: [number, number][], x: number, p: number): number {
  let sum = 0;
  points.forEach(([xi, yi], i) => {
    let top = 1;
    let bottom = 1;
    points.forEach(([xj], j) => {
      if (i === j) return;
      top = wrap(top * (x - xj), p);
      bottom = wrap(bottom * (xi - xj), p);
    });
    sum = wrap(sum + yi * top * inverseOf(bottom, p), p);
  });
  return sum;
}

/* ---------- Cosmos ---------- */

/** One step of the rule that picks the proposer: all gain their power, the first in the queue pays the total. */
export function nextProposer(priority: number[], power: number[]) {
  const raised = priority.map((value, index) => value + power[index]);
  const proposer = raised.indexOf(Math.max(...raised));
  const total = power.reduce((sum, value) => sum + value, 0);
  return { proposer, raised, priority: raised.map((value, index) => (index === proposer ? value - total : value)) };
}

const push = (at: number, value: number): Op => ({ at, name: "PUSH1", value, gas: 3 });
export const PROGRAMS: Record<"sum" | "loop", Op[]> = {
  sum: [push(0, 4), push(2, 3), { at: 4, name: "ADD", gas: 3 }, push(5, 5), { at: 7, name: "MUL", gas: 5 }, push(8, 0), { at: 10, name: "SSTORE", gas: 22100 }, { at: 11, name: "STOP", gas: 0 }],
  loop: [{ at: 0, name: "JUMPDEST", gas: 1 }, push(1, 0), { at: 3, name: "JUMP", gas: 8 }],
};
