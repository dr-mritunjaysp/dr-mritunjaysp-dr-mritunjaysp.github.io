import assert from "node:assert/strict";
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
