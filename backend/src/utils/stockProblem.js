import { prisma } from "../config/db.js";

// total kg per material, from a list of stock log rows
const sumByMaterial = (logs) => {
  const totals = {};
  logs.forEach((log) => {
    totals[log.materialId] = (totals[log.materialId] ?? 0) + log.quantity;
  });
  return totals;
};

// Editing or deleting a record removes its old stock, so first make sure none
// of it was already sold or taken out. `oldLogs` are the record's current stock
// log rows, `newLogs` what it will have afterwards (empty when deleting).
// Returns an error message, or null when the change is safe.
// shortcut: redemption.controller.js has the same check built in; it can use
// this helper later.
export const findStockProblem = async (barangayId, oldLogs, newLogs) => {
  const oldTotals = sumByMaterial(oldLogs);
  const newTotals = sumByMaterial(newLogs);

  const stockSummary = await prisma.stockTransactionLog.groupBy({
    where: { barangayId, materialId: { in: Object.keys(oldTotals) } },
    by: ["materialId", "transactionType"],
    _sum: { quantity: true },
  });

  for (const materialId of Object.keys(oldTotals)) {
    const stockIn =
      stockSummary.find(
        (s) => s.materialId === materialId && s.transactionType === "IN",
      )?._sum?.quantity ?? 0;
    const stockOut =
      stockSummary.find(
        (s) => s.materialId === materialId && s.transactionType === "OUT",
      )?._sum?.quantity ?? 0;

    const balanceAfter =
      stockIn - stockOut - oldTotals[materialId] + (newTotals[materialId] ?? 0);

    if (balanceAfter < -0.0001) {
      const material = await prisma.material.findUnique({
        where: { id: materialId },
        select: { name: true },
      });
      return `Not enough ${material.name} in stock. Some of it was already sold or removed.`;
    }
  }

  return null;
};
