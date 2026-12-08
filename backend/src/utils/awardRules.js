// Rules of the leaderboard awards, with no database access, so they can be
// checked on their own: node src/utils/awardRules.check.js
import { isValidReportDate } from "./reportHelpers.js";

// the ledger only holds KG and PIECE (grams and lbs are saved as kg)
export const ledgerUnit = (defaultUnit) =>
  defaultUnit === "PIECE" ? "PIECE" : "KG";

// so 0.1 + 0.2 ties with 0.3
const round = (number) => Math.round(number * 100) / 100;

// rows: { userId, materialId, unit, quantity }
// materials: { materialId, unit, pointValue }
// A material with no point value counts its plain quantity.
export const rankAward = (rows, materials) => {
  const totals = {};

  for (const row of rows) {
    const material = materials.find((m) => m.materialId === row.materialId);
    if (!material || material.unit !== row.unit) continue;

    totals[row.userId] ??= { userId: row.userId, score: 0, kg: 0, pieces: 0 };
    const total = totals[row.userId];

    total.score += row.quantity * (material.pointValue ?? 1);
    if (row.unit === "PIECE") total.pieces += row.quantity;
    else total.kg += row.quantity;
  }

  const sorted = Object.values(totals)
    .map((t) => ({
      userId: t.userId,
      score: round(t.score),
      kg: round(t.kg),
      pieces: round(t.pieces),
    }))
    .sort((a, b) => b.score - a.score);

  // tied scores share a rank, and the next rank is skipped: 1, 1, 3
  return sorted.map((entry) => ({
    ...entry,
    rank: sorted.findIndex((other) => other.score === entry.score) + 1,
  }));
};

// every date here is a "YYYY-MM-DD" Manila day, so they compare as text
export const getAwardState = ({
  startDate,
  endDate,
  today,
  hasRanked,
  hasWinner,
}) => {
  if (hasWinner) return "CONFIRMED";
  if (today < startDate) return "UPCOMING";
  if (today <= endDate) return "RUNNING";
  return hasRanked ? "WAITING" : "NO_WINNER";
};

// Returns what is wrong with the form, or null. `materials` are the barangay's
// own. `keptIds` are the materials the award already has: those stay allowed
// after being retired.
export const checkAwardInput = (input, materials, keptIds = []) => {
  const { title, prize, startDate, endDate } = input;

  if (typeof title !== "string" || !title.trim()) return "Title is required";
  if (typeof prize !== "string" || !prize.trim()) return "Prize is required";

  if (!isValidReportDate(startDate) || !isValidReportDate(endDate)) {
    return "Start and end dates are required";
  }

  if (endDate < startDate) {
    return "The end date can't be before the start date";
  }

  if (!Array.isArray(input.materials) || input.materials.length === 0) {
    return "Pick at least one material";
  }

  const ids = input.materials.map((m) => m?.materialId);

  if (new Set(ids).size !== ids.length) {
    return "A material can only be picked once";
  }

  const picked = ids.map((id) => materials.find((m) => m.id === id));

  if (picked.some((m) => !m || (!m.isActive && !keptIds.includes(m.id)))) {
    return "One of the materials is not available";
  }

  const points = input.materials
    .map((m) => m.pointValue)
    .filter((value) => value !== null && value !== undefined);

  if (points.length === 0) {
    const units = new Set(picked.map((m) => ledgerUnit(m.defaultUnit)));
    return units.size > 1 ? "Kg and pieces together need points" : null;
  }

  if (points.length !== input.materials.length) {
    return "Give every material a point value, or none";
  }

  if (points.some((value) => !(Number.isFinite(value) && value > 0))) {
    return "Point values must be greater than 0";
  }

  return null;
};

const materialKey = (materials) =>
  materials
    .map((m) => `${m.materialId}:${m.pointValue ?? ""}`)
    .sort()
    .join("|");

// What an edit may not change. `existing.winnerState` is NONE, CONFIRMED or UNDONE.
export const findLockedChange = (existing, next) => {
  const { hasRecords, winnerState } = existing;
  if (winnerState === "NONE" && !hasRecords) return null;

  if (
    next.startDate !== existing.startDate ||
    materialKey(next.materials) !== materialKey(existing.materials)
  ) {
    return "Materials, points and the start date are locked once the award has records";
  }

  // the winner's record keeps the prize, so editing it would show nowhere
  if (winnerState === "CONFIRMED" && next.prize.trim() !== existing.prize) {
    return "A winner is confirmed, so the prize can't change";
  }

  if (winnerState === "CONFIRMED" && next.endDate !== existing.endDate) {
    return "A winner is confirmed, so the end date can't change";
  }

  if (next.endDate < existing.endDate) {
    return "The end date can only be moved later";
  }

  return null;
};
