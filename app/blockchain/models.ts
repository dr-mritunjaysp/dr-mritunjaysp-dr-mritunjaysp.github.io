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
