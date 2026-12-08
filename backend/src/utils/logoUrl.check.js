// node src/utils/logoUrl.check.js
import assert from "node:assert/strict";
import { isValidLogoUrl } from "./logoUrl.js";

assert.equal(isValidLogoUrl(null), true);
assert.equal(isValidLogoUrl("https://res.cloudinary.com/demo/image/upload/sample.jpg"), true);

for (const bad of [
  undefined,
  "",
  42,
  "http://res.cloudinary.com/demo/x.jpg",
  "https://res.cloudinary.com.example.com/x.jpg",
  `https://res.cloudinary.com/${"a".repeat(500)}`,
]) {
  assert.equal(isValidLogoUrl(bad), false, String(bad));
}

console.log("logo link rules ok");
