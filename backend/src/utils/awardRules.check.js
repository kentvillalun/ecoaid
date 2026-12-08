// node src/utils/awardRules.check.js
import assert from "node:assert/strict";
import {
  checkAwardInput,
  findLockedChange,
  getAwardState,
  rankAward,
} from "./awardRules.js";

const can = { materialId: "can", unit: "KG", pointValue: null };

// 0.1 + 0.2 ties with 0.3, ranks go 1, 1, 3, and a row in another unit is ignored
const ranking = rankAward(
  [
    { userId: "a", materialId: "can", unit: "KG", quantity: 0.1 },
    { userId: "a", materialId: "can", unit: "KG", quantity: 0.2 },
    { userId: "b", materialId: "can", unit: "KG", quantity: 0.3 },
    { userId: "c", materialId: "can", unit: "KG", quantity: 0.2 },
    { userId: "c", materialId: "can", unit: "PIECE", quantity: 50 },
  ],
  [can],
);
assert.deepEqual(ranking.map((r) => r.rank), [1, 1, 3]);
assert.equal(ranking[2].score, 0.2);

// points combine kg and pieces
const mixed = rankAward(
  [
    { userId: "a", materialId: "can", unit: "KG", quantity: 150 },
    { userId: "a", materialId: "pet", unit: "PIECE", quantity: 30 },
  ],
  [
    { materialId: "can", unit: "KG", pointValue: 10 },
    { materialId: "pet", unit: "PIECE", pointValue: 1 },
  ],
);
assert.deepEqual(mixed[0], { userId: "a", score: 1530, kg: 150, pieces: 30, rank: 1 });

const dates = { startDate: "2026-12-01", endDate: "2026-12-31" };
const state = (today, hasRanked = true, hasWinner = false) =>
  getAwardState({ ...dates, today, hasRanked, hasWinner });

assert.equal(state("2026-11-30"), "UPCOMING");
assert.equal(state("2026-12-31"), "RUNNING");
assert.equal(state("2027-01-01"), "WAITING");
assert.equal(state("2027-01-01", false), "NO_WINNER");
assert.equal(state("2027-01-01", true, true), "CONFIRMED");

const materials = [
  { id: "can", defaultUnit: "KG", isActive: true },
  { id: "pet", defaultUnit: "PIECE", isActive: true },
  { id: "old", defaultUnit: "KG", isActive: false },
];
const input = (items, extra) => ({
  title: "Best",
  prize: "Rice",
  ...dates,
  materials: items,
  ...extra,
});

assert.equal(checkAwardInput(input([{ materialId: "can" }]), materials), null);
assert.match(checkAwardInput(input([{ materialId: "can" }, { materialId: "pet" }]), materials), /need points/);
assert.match(
  checkAwardInput(input([{ materialId: "can", pointValue: 2 }, { materialId: "pet", pointValue: null }]), materials),
  /every material/,
);
assert.match(checkAwardInput(input([{ materialId: "can", pointValue: 0 }]), materials), /greater than 0/);
assert.match(checkAwardInput(input([{ materialId: "can" }, { materialId: "can" }]), materials), /only be picked once/);
assert.match(checkAwardInput(input([{ materialId: "can" }], { endDate: "2026-11-30" }), materials), /before the start/);
assert.match(checkAwardInput(input([{ materialId: "old" }]), materials), /not available/);
assert.equal(checkAwardInput(input([{ materialId: "old" }]), materials, ["old"]), null);

const existing = input([{ materialId: "can", pointValue: null }]);
const locked = (next, winnerState = "NONE", hasRecords = true) =>
  findLockedChange({ ...existing, hasRecords, winnerState }, { ...existing, ...next });

assert.equal(locked({ materials: [{ materialId: "pet" }] }, "NONE", false), null);
assert.match(locked({ materials: [{ materialId: "pet" }] }), /locked/);
assert.match(locked({ startDate: "2026-12-02" }), /locked/);
assert.equal(locked({ endDate: "2027-01-05", title: "New" }), null);
assert.match(locked({ endDate: "2026-12-30" }), /moved later/);
assert.match(locked({ endDate: "2027-01-05" }, "CONFIRMED"), /winner is confirmed/);
assert.equal(locked({ title: "New" }, "CONFIRMED"), null);
assert.match(locked({ prize: "Fan" }, "CONFIRMED"), /prize can't change/);
assert.equal(locked({ prize: "Fan" }, "UNDONE"), null);

console.log("awardRules: all checks passed");
