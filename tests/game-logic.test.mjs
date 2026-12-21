import assert from "node:assert/strict";
import test from "node:test";
import { rankFor, scoreWithCombo, sortLeaderboard } from "../game-logic.mjs";

for (let combo = 1; combo <= 8; combo += 1) {
  test(`scores pickups with a ×${combo} combo multiplier`, () => {
    assert.equal(scoreWithCombo(100, combo), 100 * combo);
  });
}

test("rankFor applies the B threshold at 2400 points", () => {
  assert.equal(rankFor(2399), "C");
  assert.equal(rankFor(2400), "B");
});

test("rankFor applies the A threshold at 3800 points", () => {
  assert.equal(rankFor(3799), "B");
  assert.equal(rankFor(3800), "A");
});

test("rankFor applies the S threshold at 5200 points", () => {
  assert.equal(rankFor(5199), "A");
  assert.equal(rankFor(5200), "S");
});

test("rankFor applies the S+ threshold at 7000 points", () => {
  assert.equal(rankFor(6999), "S");
  assert.equal(rankFor(7000), "S+");
});

test("sortLeaderboard orders scores from highest to lowest", () => {
  const rows = [
    { name: "LOW", score: 1200 },
    { name: "HIGH", score: 5400 },
    { name: "MID", score: 3000 },
  ];

  assert.deepEqual(sortLeaderboard(rows).map((row) => row.name), ["HIGH", "MID", "LOW"]);
});