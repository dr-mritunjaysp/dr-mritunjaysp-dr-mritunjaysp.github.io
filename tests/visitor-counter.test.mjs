import assert from "node:assert/strict";
import test from "node:test";
import { addVisitor, readVisitorState } from "../app/firebase.ts";

const storage = (saved = {}) => {
  const items = new Map(Object.entries(saved));
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
};

test("a browser is counted on its first visit and never again", () => {
  const first = storage();
  assert.equal(readVisitorState(first), "pending");
  assert.equal(readVisitorState(first), "pending", "it stays pending until Firebase has added it");
  assert.equal(readVisitorState(storage({ "visitor-counter:unique-visitor": "counted" })), "counted");
});

test("a browser from before this counter is already in the total", () => {
  const earlier = storage({ "firebase:host:portfolio-6a1b9-default-rtdb.firebaseio.com": '"s-usc1c-nss-1.firebaseio.com"' });
  assert.equal(readVisitorState(earlier), "counted");
});

test("a browser without storage is not counted, as its return visits would count again", () => {
  const blocked = { getItem: () => null, setItem: () => { throw new Error("blocked"); } };
  assert.equal(readVisitorState(blocked), null);
});

test("the first visitor carries the old total over and later ones add one", () => {
  assert.equal(addVisitor(null, 15000), 15001);
  assert.equal(addVisitor({ count: 15001 }, 15000), 15002);
});
