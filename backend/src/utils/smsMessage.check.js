// node src/utils/smsMessage.check.js
import assert from "node:assert/strict";
import {
  announcementMessage,
  rewardMessage,
  showPoints,
  smsCredits,
} from "./smsMessage.js";

const reward = {
  barangay: "Beddeng Laud",
  firstName: "Liza",
  points: 250,
  program: "Balik Eskwela",
  item: "Notebook set",
  cost: 200,
};

assert.equal(
  rewardMessage(reward),
  "Brgy. Beddeng Laud: Hi Liza, you have 250 pts in Balik Eskwela. Notebook set costs 200 pts. Visit your barangay to claim it. Open EcoAid for details if you can.",
);
assert.equal(showPoints(250.456), 250.45);
assert.equal(showPoints(0.29), 0.29);

const short = announcementMessage({
  barangay: "Puro",
  title: "Collection moved",
  content: "We start at 8 AM.\nBring your sacks",
});
assert.equal(
  short,
  "Brgy. Puro: Collection moved. We start at 8 AM. Bring your sacks. Open EcoAid for more if you can.",
);

const tail = " Open EcoAid if you can, or visit your barangay for the rest.";
const long = announcementMessage({
  barangay: "Puro",
  title: "Clean-up drive!",
  content: "recyclables ".repeat(60),
});
assert.ok(long.length <= 306);
assert.ok(long.startsWith("Brgy. Puro: Clean-up drive! recyclables"));
assert.ok(long.endsWith(`recyclables...${tail}`));

const hugeTitle = announcementMessage({
  barangay: "Puro",
  title: "ñ".repeat(400),
  content: "x",
});
assert.ok(hugeTitle.length <= 306);

// a cut that lands right after a full stop must not give four dots
const dotted = announcementMessage({
  barangay: "Puro",
  title: "Notice",
  content: "Bring it. ".repeat(60),
});
assert.ok(!dotted.includes("...."));
assert.ok(dotted.endsWith(`it...${tail}`));
assert.ok(hugeTitle.endsWith(tail));

assert.equal(smsCredits("a".repeat(160)), 1);
assert.equal(smsCredits("a".repeat(161)), 2);
assert.equal(smsCredits("a".repeat(306)), 2);
assert.equal(smsCredits("a".repeat(315)), 3);
assert.equal(smsCredits("ñ".repeat(160)), 1);
assert.equal(smsCredits("a".repeat(70) + "’"), 2);

console.log("smsMessage checks passed");
