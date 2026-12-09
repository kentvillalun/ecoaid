// node src/utils/cleanInput.check.js
import assert from "node:assert/strict";
import {
  cleanText,
  cleanParagraph,
  cleanName,
  cleanMiddleName,
  cleanPhone,
  isPhone,
} from "./cleanInput.js";

assert.equal(cleanText("  a   b\tc\nd "), "a b c d");
assert.equal(cleanText("a  b"), "a b");
assert.equal(cleanText(undefined), "");
assert.equal(cleanText(null), "");
assert.equal(cleanText("   "), "");

assert.equal(cleanName("juan DELA  cruz"), "Juan Dela Cruz");
assert.equal(cleanName("mary-ann"), "Mary-Ann");
assert.equal(cleanName("o'brien"), "O'Brien");
assert.equal(cleanName(""), "");

assert.equal(cleanMiddleName("n/a"), "NA");
assert.equal(cleanMiddleName(" None "), "NA");
assert.equal(cleanMiddleName("santos  reyes"), "Santos Reyes");

assert.equal(cleanParagraph("a  b\n\n\n\nc \n"), "a b\n\nc");
assert.equal(cleanParagraph("\n\n  hi \r\n there  "), "hi\nthere");
assert.equal(cleanParagraph("  \n "), "");

assert.equal(cleanPhone("0917 123-4567"), "09171234567");
assert.equal(cleanPhone(undefined), "");
assert.equal(cleanPhone("+63 917 123-4567"), "09171234567");
assert.equal(cleanPhone("639171234567"), "09171234567");
assert.equal(isPhone("09171234567"), true);
assert.equal(isPhone("0917123456"), false);
assert.equal(isPhone("08171234567"), false);
assert.equal(isPhone("0917123456a"), false);

console.log("cleanInput checks passed");
