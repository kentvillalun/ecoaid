// Run: node src/lib/paginate.check.js
import assert from "node:assert/strict";
import { paginate, pageNumbers, matches } from "./paginate.js";

const rows = (n) => Array.from({ length: n }, (_, i) => i + 1);

assert.deepEqual(paginate([], 1).pageRows, []);
assert.equal(paginate([], 1).from, 0);
assert.equal(paginate(undefined, 1).total, 0);
assert.equal(paginate(rows(20), 1).pageCount, 1);
assert.equal(paginate(rows(21), 1).pageCount, 2);
assert.deepEqual(paginate(rows(21), 2).pageRows, [21]);
assert.equal(paginate(rows(21), 2).shownRows.length, 21);
// a page past the end (after a delete) becomes the last page
assert.equal(paginate(rows(20), 2).page, 1);

assert.deepEqual(pageNumbers(1, 1), [1]);
assert.deepEqual(pageNumbers(4, 7), [1, "…", 3, 4, 5, "…", 7]);
assert.deepEqual(pageNumbers(2, 3), [1, 2, 3]);

assert.equal(matches("", "Ana"), true);
assert.equal(matches("  ", null), true);
assert.equal(matches("ana cruz", "Ana Reyes Cruz", undefined), true);
assert.equal(matches("0917", "Ana", "09171234567"), true);
assert.equal(matches("ben", "Ana", null), false);

console.log("pagination rules ok");
