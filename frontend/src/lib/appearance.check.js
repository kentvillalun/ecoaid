// Run: node src/lib/appearance.check.js
import assert from "node:assert/strict";
import { isDark } from "./appearance.js";

assert.equal(isDark("dark", false), true);
assert.equal(isDark("light", true), false);
assert.equal(isDark("system", true), true);
assert.equal(isDark("system", false), false);
assert.equal(isDark("blue", true), true);

console.log("appearance rules ok");
