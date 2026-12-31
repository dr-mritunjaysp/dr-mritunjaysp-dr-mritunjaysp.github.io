/**
 * The cryptography behind the lessons, written out so students can read it.
 * SHA-256 follows FIPS 180-4; signatures are ECDSA on the secp256k1 curve.
 * It is for teaching: it is not hardened, so never use it to hold real money.
 */

const K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74,
  0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d,
  0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e,
  0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5,
  0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const W = new Int32Array(64);
const encoder = new TextEncoder();

/** SHA-256 of a text, as 64 hexadecimal digits. */
export function sha256(text: string): string {
  const input = encoder.encode(text);
  const blocks = ((input.length + 8) >> 6) + 1;
  const bytes = new Uint8Array(blocks * 64);
  bytes.set(input);
  bytes[input.length] = 0x80;
  const view = new DataView(bytes.buffer);
  view.setUint32(bytes.length - 8, Math.floor(input.length / 0x20000000));
  view.setUint32(bytes.length - 4, input.length << 3);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85 | 0, h2 = 0x3c6ef372, h3 = 0xa54ff53a | 0;
  let h4 = 0x510e527f, h5 = 0x9b05688c | 0, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  for (let start = 0; start < bytes.length; start += 64) {
    for (let i = 0; i < 16; i += 1) W[i] = view.getInt32(start + i * 4);
    for (let i = 16; i < 64; i += 1) {
      const x = W[i - 15], y = W[i - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((word) => (word >>> 0).toString(16).padStart(8, "0")).join("");
}

/** The 256 bits of a hash as a string of 0 and 1. */
export const toBits = (hash: string) => [...hash].map((digit) => parseInt(digit, 16).toString(2).padStart(4, "0")).join("");

/* ---------- Blocks ---------- */

export type Block = { n: number; nonce: number; data: string; prev: string };

export const GENESIS_PREV = "0".repeat(64);
export const hashBlock = (block: Block) => sha256(`${block.n}|${block.nonce}|${block.prev}|${block.data}`);
export const meets = (hash: string, zeros: number) => hash.startsWith("0".repeat(zeros));

/** Tries nonces from 0 until the hash starts with enough zeros. */
export function mineNow(block: Block, zeros: number): Block {
  for (let nonce = 0; ; nonce += 1) {
    const candidate = { ...block, nonce };
    if (meets(hashBlock(candidate), zeros)) return candidate;
  }
}

/** Builds a mined chain from the data of each block. */
export function buildChain(data: string[], zeros: number): Block[] {
  const chain: Block[] = [];
  let prev = GENESIS_PREV;
  data.forEach((text, index) => {
    const block = mineNow({ n: index + 1, nonce: 0, data: text, prev }, zeros);
    chain.push(block);
    prev = hashBlock(block);
  });
  return chain;
}

/** Changes one block and passes the new hashes down the chain. Nonces stay, so later blocks break. */
export function editChain(chain: Block[], index: number, change: Partial<Block>): Block[] {
  const next = chain.map((block, place) => (place === index ? { ...block, ...change } : { ...block }));
  for (let i = Math.max(1, index); i < next.length; i += 1) next[i].prev = hashBlock(next[i - 1]);
  return next;
}

/* ---------- Merkle tree ---------- */

/** All levels of the tree, from the leaves up to the root. An odd last hash is paired with itself. */
export function merkleLevels(items: string[]): string[][] {
  const levels = [items.map((item) => sha256(item))];
  while (levels[levels.length - 1].length > 1) {
    const below = levels[levels.length - 1];
    const level: string[] = [];
    for (let i = 0; i < below.length; i += 2) level.push(sha256(below[i] + (below[i + 1] ?? below[i])));
    levels.push(level);
  }
  return levels;
}

export type ProofStep = { hash: string; side: "left" | "right" };

export function merkleProof(levels: string[][], index: number): ProofStep[] {
  const proof: ProofStep[] = [];
  let place = index;
  for (const level of levels.slice(0, -1)) {
    const sibling = place ^ 1;
    proof.push({ hash: level[sibling] ?? level[place], side: sibling < place ? "left" : "right" });
    place >>= 1;
  }
  return proof;
}

export const followProof = (item: string, proof: ProofStep[]) =>
  proof.reduce((hash, step) => sha256(step.side === "left" ? step.hash + hash : hash + step.hash), sha256(item));

/* ---------- ECDSA on secp256k1 ---------- */

const big = (value: string | number) => BigInt(value);
const ZERO = big(0), ONE = big(1), TWO = big(2), THREE = big(3), SEVEN = big(7);
const P = big("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f");
const N = big("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141");
type Point = [bigint, bigint] | null;
const G: Point = [
  big("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
  big("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8"),
];

const mod = (value: bigint, base: bigint) => ((value % base) + base) % base;

function inverse(value: bigint, base: bigint): bigint {
  let [a, b, x, y] = [mod(value, base), base, ONE, ZERO];
  while (a > ONE) {
    const q = b / a;
    [a, b, x, y] = [b - q * a, a, y - q * x, x];
  }
  return mod(x, base);
}

function add(a: Point, b: Point): Point {
  if (!a) return b;
  if (!b) return a;
  if (a[0] === b[0] && mod(a[1] + b[1], P) === ZERO) return null;
  const slope =
    a[0] === b[0] ? THREE * a[0] * a[0] * inverse(TWO * a[1], P) : (b[1] - a[1]) * inverse(b[0] - a[0], P);
  const x = mod(slope * slope - a[0] - b[0], P);
  return [x, mod(slope * (a[0] - x) - a[1], P)];
}

function multiply(point: Point, times: bigint): Point {
  let result: Point = null;
  for (let base = point, left = times; left > ZERO; left >>= ONE) {
    if (left & ONE) result = add(result, base);
    base = add(base, base);
  }
  return result;
}

const hex = (value: bigint) => value.toString(16).padStart(64, "0");
const fromHex = (text: string) => (/^[0-9a-f]+$/i.test(text) ? big(`0x${text}`) : ZERO);

export type Keys = { secret: string; publicKey: string };

function randomScalar(): bigint {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const value = fromHex([...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join(""));
    if (value > ZERO && value < N) return value;
  }
}

/** The public key of a private key: 04, then x and y. */
export function publicKeyOf(secret: string): string {
  const scalar = mod(fromHex(secret), N);
  const point = scalar === ZERO ? null : multiply(G, scalar);
  return point ? `04${hex(point[0])}${hex(point[1])}` : "";
}

export function makeKeys(): Keys {
  const secret = hex(randomScalar());
  return { secret, publicKey: publicKeyOf(secret) };
}

export function sign(message: string, secret: string): string {
  const z = mod(fromHex(sha256(message)), N);
  const d = mod(fromHex(secret), N);
  for (;;) {
    const k = randomScalar();
    const point = multiply(G, k) as [bigint, bigint];
    const r = mod(point[0], N);
    let s = mod(inverse(k, N) * (z + r * d), N);
    if (r === ZERO || s === ZERO) continue;
    if (s > N / TWO) s = N - s;
    return hex(r) + hex(s);
  }
}

export function verify(message: string, signature: string, publicKey: string): boolean {
  if (!/^[0-9a-f]{128}$/i.test(signature) || !/^04[0-9a-f]{128}$/i.test(publicKey)) return false;
  const r = fromHex(signature.slice(0, 64)), s = fromHex(signature.slice(64));
  const x = fromHex(publicKey.slice(2, 66)), y = fromHex(publicKey.slice(66));
  if (r <= ZERO || r >= N || s <= ZERO || s >= N || x >= P || y >= P) return false;
  if (mod(y * y - x * x * x - SEVEN, P) !== ZERO) return false;
  const z = mod(fromHex(sha256(message)), N);
  const w = inverse(s, N);
  const point = add(multiply(G, mod(z * w, N)), multiply([x, y], mod(r * w, N)));
  return point !== null && mod(point[0], N) === r;
}

/** A short classroom address: the last 40 digits of the hash of the public key. Real chains use their own rules. */
export const addressOf = (publicKey: string) => `0x${sha256(publicKey).slice(-40)}`;

/* ---------- SHA-256, one round at a time ---------- */

export type ShaRound = { before: number[]; after: number[]; S1: number; ch: number; k: number; w: number; t1: number; S0: number; maj: number; t2: number };

/** Every step of SHA-256 for a text of at most 55 bytes, which fits into one block of 512 bits. */
export function shaSteps(text: string) {
  const input = encoder.encode(text).slice(0, 55);
  const bytes = new Uint8Array(64);
  bytes.set(input);
  bytes[input.length] = 0x80;
  const view = new DataView(bytes.buffer);
  view.setUint32(60, input.length * 8);
  const turn = (x: number, by: number) => (x >>> by) | (x << (32 - by));
  const words = Array.from({ length: 16 }, (_, i) => view.getUint32(i * 4));
  for (let i = 16; i < 64; i += 1) {
    const x = words[i - 15], y = words[i - 2];
    words.push((words[i - 16] + (turn(x, 7) ^ turn(x, 18) ^ (x >>> 3)) + words[i - 7] + (turn(y, 17) ^ turn(y, 19) ^ (y >>> 10))) >>> 0);
  }
  const start = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const rounds: ShaRound[] = [];
  let now = start;
  for (let i = 0; i < 64; i += 1) {
    const [a, b, c, d, e, f, g, h] = now;
    const S1 = (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) >>> 0;
    const ch = ((e & f) ^ (~e & g)) >>> 0;
    const k = K[i] >>> 0;
    const t1 = (h + S1 + ch + k + words[i]) >>> 0;
    const S0 = (turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) >>> 0;
    const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
    const t2 = (S0 + maj) >>> 0;
    const after = [(t1 + t2) >>> 0, a, b, c, (d + t1) >>> 0, e, f, g];
    rounds.push({ before: now, after, S1, ch, k, w: words[i], t1, S0, maj, t2 });
    now = after;
  }
  return { length: input.length, words, start, rounds, digest: start.map((word, i) => (word + now[i]) >>> 0) };
}
