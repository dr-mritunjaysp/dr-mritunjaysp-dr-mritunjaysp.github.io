import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash, createVerify, createPublicKey } from "node:crypto";
import test from "node:test";
import * as c from "../app/blockchain/crypto.ts";
import * as m from "../app/blockchain/models.ts";

test("SHA-256 agrees with Node for many lengths and scripts", () => {
  for (const text of ["", "abc", "नमस्ते 🙏", ...Array.from({ length: 140 }, (_, i) => "x".repeat(i))]) {
    assert.equal(c.sha256(text), createHash("sha256").update(text).digest("hex"));
  }
});

test("signatures verify here and in Node's own library, and fail when changed", () => {
  const keys = c.makeKeys();
  const signature = c.sign("pay 5", keys.secret);
  assert.ok(c.verify("pay 5", signature, keys.publicKey));
  assert.ok(!c.verify("pay 50", signature, keys.publicKey));
  assert.ok(!c.verify("pay 5", signature, c.makeKeys().publicKey));
  const url = (hex) => Buffer.from(hex, "hex").toString("base64url");
  const key = createPublicKey({
    format: "jwk",
    key: { kty: "EC", crv: "secp256k1", x: url(keys.publicKey.slice(2, 66)), y: url(keys.publicKey.slice(66)) },
  });
  assert.ok(createVerify("sha256").update("pay 5").verify({ key, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "hex")));
});

test("editing a block breaks it and every later block", () => {
  const chain = c.buildChain(["a", "b", "c", "d"], 2);
  assert.ok(chain.every((block) => c.meets(c.hashBlock(block), 2)));
  const broken = c.editChain(chain, 1, { data: "changed" });
  assert.ok(c.meets(c.hashBlock(broken[0]), 2));
  assert.equal(broken[2].prev, c.hashBlock(broken[1]));
  assert.notEqual(broken[3].prev, chain[3].prev);
});

test("Merkle proofs reach the root for even and odd counts", () => {
  for (const count of [1, 3, 4, 5, 8]) {
    const items = Array.from({ length: count }, (_, i) => `tx ${i}`);
    const levels = c.merkleLevels(items);
    items.forEach((item, i) => {
      assert.equal(c.followProof(item, c.merkleProof(levels, i)), levels.at(-1)[0]);
      assert.notEqual(c.followProof(`${item}!`, c.merkleProof(levels, i)), levels.at(-1)[0]);
    });
  }
});

test("the attack formula agrees with simulated races", () => {
  assert.equal(m.attackChance(0.5, 6), 1);
  assert.equal(m.attackChance(0.3, 0), 1);
  const random = m.seeded(5);
  for (const [q, z] of [[0.1, 2], [0.3, 3], [0.4, 6]]) {
    let wins = 0;
    for (let i = 0; i < 20000; i += 1) if (m.attackRace(q, z, random).won) wins += 1;
    assert.ok(Math.abs(wins / 20000 - m.attackChance(q, z)) < 0.012, `${q} ${z}: ${wins / 20000} vs ${m.attackChance(q, z)}`);
  }
});

test("other models follow their rules", () => {
  const epochs = m.retarget([100, 100, 200, 200]);
  assert.deepEqual(epochs.map((e) => e.minutes), [10, 10, 5, 10]);
  assert.equal(m.pbft(4, new Set([3]), 0).decided, true);
  assert.equal(m.pbft(4, new Set([2, 3]), 0).decided, false);
  assert.equal(m.pbft(7, new Set([5, 6]), 0).quorum, 5);
  assert.equal(m.nextBaseFee(80, 1), 90);
  assert.equal(m.nextBaseFee(80, 0), 70);
  const trade = m.swap(100, 100, 10, 0);
  assert.ok(Math.abs(trade.x * trade.y - 10000) < 1e-6);
  assert.equal(m.powMod(4, 1019, 2039), 1);
  for (let i = 1; i < 200; i += 7) { const r = m.schnorr(i, i * 3, i * 5); assert.equal(r.left, r.right); }
  const random = m.seeded(1);
  assert.equal(m.bb84(500, false, random).filter((p) => p.error).length, 0);
  const spied = m.bb84(20000, true, random).filter((p) => p.kept);
  assert.ok(Math.abs(spied.filter((p) => p.error).length / spied.length - 0.25) < 0.02);
});

test("the round by round SHA-256 ends in the same hash", () => {
  for (const text of ["", "abc", "x".repeat(55)]) {
    const { digest } = c.shaSteps(text);
    assert.equal(digest.map((word) => word.toString(16).padStart(8, "0")).join(""), c.sha256(text));
  }
});

test("the small curve has 79 points, and small signatures pass, fail and leak as the lesson says", () => {
  const dots = m.curveDots();
  assert.equal(new Set(dots.map(String)).size, 78);
  assert.ok(dots.every(([x, y]) => (y * y - x ** 3 - 7) % 67 === 0));
  assert.equal(m.timesDot(79, m.CURVE.G), null);
  let leaks = 0;
  for (let d = 1; d < 79; d += 7) {
    const Q = m.timesDot(d, m.CURVE.G);
    for (let k = 1; k < 79; k += 5) {
      for (let z = 0; z < 79; z += 11) {
        const { r, s } = m.smallSign(z, d, k);
        if (!r || !s) continue;
        assert.ok(m.smallCheck(z, r, s, Q).ok);
        const other = m.smallSign((z + 3) % 79, d, k);
        if (!other.s) continue;
        assert.deepEqual(m.stealKey(z, s, (z + 3) % 79, other.s, r), { k, d });
        leaks += 1;
      }
    }
  }
  assert.ok(leaks > 500);
});

test("the tiny machine computes, counts gas and stops endless loops", () => {
  const sum = m.runStack(m.PROGRAMS.sum, 30000);
  assert.equal(sum.end, "done");
  assert.equal(sum.frames.at(-1).stored, 35);
  assert.equal(30000 - sum.frames.at(-1).gas, 22120);
  assert.equal(m.runStack(m.PROGRAMS.sum, 15000).frames.at(-1).stored, null);
  const loop = m.runStack(m.PROGRAMS.loop, 120);
  assert.equal(loop.end, "dry");
  assert.equal(loop.frames.length, 32);
});

test("any four of eight pieces give the word back", () => {
  const word = [72, 69, 76, 80];
  const all = Array.from({ length: 8 }, (_, i) => [i + 1, m.through(word.map((y, x) => [x + 1, y]), i + 1, 97)]);
  assert.deepEqual(all.slice(0, 4).map(([, y]) => y), word);
  for (let mask = 0; mask < 256; mask += 1) {
    const left = all.filter((_, i) => mask & (1 << i));
    if (left.length === 4) assert.deepEqual(word.map((_, i) => m.through(left, i + 1, 97)), word);
  }
});

test("pool loss is never positive and symmetric; the exact attack table is right", () => {
  assert.ok(Math.abs(m.poolLoss(2) + 0.0572) < 1e-4);
  assert.ok(Math.abs(m.poolLoss(0.2) - m.poolLoss(5)) < 1e-12);
  assert.ok(m.attackChance(0.2, 8) < 0.01 && m.attackChance(0.2, 7) > 0.01);
});

test("in Cosmos each validator proposes exactly in proportion to its power", () => {
  const power = [40, 25, 15, 12, 8];
  const turns = power.map(() => 0);
  let priority = power.map(() => 0);
  for (let round = 0; round < 100; round += 1) {
    const next = m.nextProposer(priority, power);
    turns[next.proposer] += 1;
    priority = next.priority;
    assert.equal(priority.reduce((a, b) => a + b), 0);
    assert.ok(Math.min(...priority) > -100);
  }
  assert.deepEqual(turns, power);
  assert.deepEqual(priority, power.map(() => 0));
});

test("every formula in the maths texts has been prepared, every box is closed and every lesson has maths", async () => {
  const { formulasIn } = await import("../app/blockchain/markup.ts");
  const ready = JSON.parse(readFileSync(new URL("../app/blockchain/formulas.json", import.meta.url), "utf8"));
  const texts = {};
  for (const name of ["foundations", "building", "agreement", "programs", "use"]) Object.assign(texts, (await import(`../app/blockchain/maths/${name}.ts`))[name]);
  assert.equal(Object.keys(texts).length, 27);
  for (const [id, text] of Object.entries(texts)) {
    for (const { key } of formulasIn(text)) assert.ok(ready[key], `${id}: run scripts/blockchain-formulas.mjs for ${key}`);
    assert.equal(text.match(/^\[\/\]$/gm)?.length ?? 0, text.match(/^\[(proof|logic|example|try) .+\]$/gm)?.length ?? 0, id);
  }
});
