import { prisma } from "../config/db.js";
import { formatFullName } from "./formatFullName.js";
import { convertToKg } from "./covertToKg.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

export const isValidReportDate = (date) =>
  typeof date === "string" &&
  DATE_REGEX.test(date) &&
  !Number.isNaN(new Date(`${date}T00:00:00+08:00`).getTime());

// Report dates are Manila days. "2026-12-07" means 00:00 to 24:00 Manila
// time, not UTC, otherwise anything recorded before 08:00 lands a day early.
export const getManilaRange = (startDate, endDate) => {
  const lt = new Date(`${endDate}T00:00:00+08:00`);
  lt.setUTCDate(lt.getUTCDate() + 1);

  return { gte: new Date(`${startDate}T00:00:00+08:00`), lt };
};

// "YYYY-MM-DD" of the Manila day a timestamp falls on
export const toManilaDay = (date) =>
  new Date(date.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);

const nameSelect = { firstName: true, middleName: true, lastName: true };

// Every material of the barangay, for the report's material filter. Not limited
// to materials in stock, and not tied to the Inventory page's roles.
export const getReportMaterials = async (barangayId) => {
  const materials = await prisma.material.findMany({
    where: { barangayId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return { materials };
};

// Every program of the barangay, active or not, for the program filter.
// /redemption/programs is closed to COLLECTOR, so reports have their own.
export const getReportPrograms = async (barangayId) => {
  const programs = await prisma.program.findMany({
    where: { barangayId },
    select: { id: true, name: true, isActive: true },
    orderBy: { name: "asc" },
  });

  return { programs };
};

// Stock card: one row per material, unit and day, with the balance before
// and after that day's movement.
export const getMrfInventoryReport = async (
  barangayId,
  startDate,
  endDate,
  materialId,
) => {
  const range = getManilaRange(startDate, endDate);

  // balance of every material before the range starts
  const before = await prisma.stockTransactionLog.groupBy({
    where: {
      barangayId,
      createdAt: { lt: range.gte },
      ...(materialId && { materialId }),
    },
    by: ["materialId", "unit", "transactionType"],
    _sum: { quantity: true },
  });

  const balances = before.reduce((acc, row) => {
    const key = `${row.materialId}_${row.unit}`;
    const quantity = row._sum.quantity ?? 0;
    acc[key] = (acc[key] ?? 0) + (row.transactionType === "IN" ? quantity : -quantity);
    return acc;
  }, {});

  const logs = await prisma.stockTransactionLog.findMany({
    where: {
      barangayId,
      createdAt: range,
      ...(materialId && { materialId }),
    },
    select: {
      materialId: true,
      createdAt: true,
      transactionType: true,
      quantity: true,
      unit: true,
      material: {
        select: {
          name: true,
          category: { select: { name: true } },
        },
      },
    },
  });

  // kg and pieces of one material are kept apart, they cannot be added
  const days = logs.reduce((acc, log) => {
    const date = toManilaDay(log.createdAt);
    const key = `${log.materialId}_${log.unit}_${date}`;

    if (!acc[key]) {
      acc[key] = {
        balanceKey: `${log.materialId}_${log.unit}`,
        date,
        material: log.material.name,
        category: log.material.category.name,
        unit: log.unit,
        quantityIn: 0,
        quantityOut: 0,
      };
    }

    if (log.transactionType === "IN") {
      acc[key].quantityIn += log.quantity;
    } else {
      acc[key].quantityOut += log.quantity;
    }

    return acc;
  }, {});

  const sorted = Object.values(days).sort(
    (a, b) =>
      a.material.localeCompare(b.material) ||
      a.unit.localeCompare(b.unit) ||
      a.date.localeCompare(b.date),
  );

  // each day opens with the previous day's closing balance
  const rows = sorted.map((day) => {
    const opening = balances[day.balanceKey] ?? 0;
    const closing = opening + day.quantityIn - day.quantityOut;
    balances[day.balanceKey] = closing;

    return {
      date: day.date,
      material: day.material,
      category: day.category,
      unit: day.unit,
      opening,
      quantityIn: day.quantityIn,
      quantityOut: day.quantityOut,
      closing,
    };
  });

  return { rows, totals: null };
};

export const getCollectionIntakeReport = async (
  barangayId,
  startDate,
  endDate,
) => {
  const range = getManilaRange(startDate, endDate);

  const userSelect = {
    ...nameSelect,
    sitio: { select: { name: true } },
  };

  const materialSelect = {
    name: true,
    category: { select: { name: true } },
  };

  const requests = await prisma.pickupRequests.findMany({
    where: {
      barangayId,
      collectedAt: range,
      status: "COLLECTED",
    },
    select: {
      user: { select: userSelect },
      collectedAt: true,
      collectionItems: {
        select: {
          material: { select: materialSelect },
          actualUnit: true,
          actualValue: true,
        },
      },
    },
  });

  const manualIntakes = await prisma.manualIntakeTransaction.findMany({
    where: {
      barangayId,
      createdAt: range,
    },
    select: {
      user: { select: userSelect },
      householdName: true,
      collectorName: true,
      createdAt: true,
      manualIntakeItems: {
        select: {
          material: { select: materialSelect },
          unit: true,
          quantity: true,
        },
      },
    },
  });

  // the collect endpoint does not save who collected an app request
  const mappedRequests = requests.map((r) => ({
    residentName: formatFullName(r.user),
    isRegistered: true,
    sitio: r.user.sitio?.name ?? null,
    date: r.collectedAt,
    channel: "App Request",
    collector: null,
    materials: r.collectionItems.map((item) => ({
      name: item.material.name,
      category: item.material.category.name,
      unit: item.actualUnit,
      quantity: item.actualValue,
    })),
  }));

  const mappedManualIntakes = manualIntakes.map((intake) => ({
    residentName: intake.user
      ? formatFullName(intake.user)
      : intake.householdName,
    isRegistered: Boolean(intake.user),
    sitio: intake.user?.sitio?.name ?? null,
    date: intake.createdAt,
    channel: "Manual Intake",
    collector: intake.collectorName,
    materials: intake.manualIntakeItems.map((item) => ({
      name: item.material.name,
      category: item.material.category.name,
      unit: item.unit,
      quantity: item.quantity,
    })),
  }));

  const rows = [...mappedRequests, ...mappedManualIntakes]
    .sort((a, b) => a.date - b.date)
    .map((row) => ({ ...row, date: toManilaDay(row.date) }));

  const totals = rows.reduce(
    (acc, row) => {
      row.materials.forEach((m) => {
        if (m.unit === "PIECE") {
          acc.pieces += m.quantity;
        } else {
          acc.weightKg += convertToKg(m.quantity, m.unit);
        }
      });
      return acc;
    },
    { records: rows.length, weightKg: 0, pieces: 0 },
  );

  return { rows, totals };
};

// One row per redemption transaction (what residents earned)
export const getRedemptionReport = async (
  barangayId,
  startDate,
  endDate,
  programId,
) => {
  const transactions = await prisma.redemptionTransaction.findMany({
    where: {
      program: { barangayId },
      createdAt: getManilaRange(startDate, endDate),
      ...(programId && { programId }),
    },
    select: {
      residentName: true,
      collectorName: true,
      createdAt: true,
      program: {
        select: { name: true, isCashMode: true },
      },
      redemptionTransactionItem: {
        select: {
          programMaterial: {
            select: {
              material: {
                select: {
                  name: true,
                  defaultUnit: true,
                  category: { select: { name: true } },
                },
              },
            },
          },
          amount: true,
          currentValue: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const rows = transactions.map((t) => ({
    date: toManilaDay(t.createdAt),
    residentName: t.residentName,
    programName: t.program.name,
    isCashMode: t.program.isCashMode,
    collectorName: t.collectorName,
    materials: t.redemptionTransactionItem.map((item) => ({
      name: item.programMaterial.material.name,
      category: item.programMaterial.material.category.name,
      unit: item.programMaterial.material.defaultUnit,
      amount: item.amount,
    })),
    earned: t.redemptionTransactionItem.reduce(
      (total, item) => total + item.amount * item.currentValue,
      0,
    ),
  }));

  const totals = rows.reduce(
    (acc, row) => {
      if (row.isCashMode) {
        acc.cashPaid += row.earned;
      } else {
        acc.pointsEarned += row.earned;
      }
      return acc;
    },
    { transactions: rows.length, pointsEarned: 0, cashPaid: 0 },
  );

  return { rows, totals };
};

// One row per reward release (what residents spent)
export const getRewardReleaseReport = async (
  barangayId,
  startDate,
  endDate,
  programId,
) => {
  const releases = await prisma.rewardRelease.findMany({
    where: {
      barangayId,
      createdAt: getManilaRange(startDate, endDate),
      ...(programId && { programId }),
    },
    select: {
      residentName: true,
      quantity: true,
      performedBy: true,
      performedByRole: true,
      createdAt: true,
      program: { select: { name: true } },
      beneficiary: { select: nameSelect },
      rewardItem: {
        select: { name: true, category: true, pointCost: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const rows = releases.map((r) => ({
    date: toManilaDay(r.createdAt),
    residentName: r.residentName,
    beneficiaryName: r.beneficiary ? formatFullName(r.beneficiary) : null,
    programName: r.program.name,
    rewardName: r.rewardItem.name,
    category: r.rewardItem.category,
    quantity: r.quantity,
    pointsSpent: r.quantity * r.rewardItem.pointCost,
    releasedBy: r.performedBy,
    releasedByRole: r.performedByRole,
  }));

  // points residents still hold right now, not limited to the date range
  const earnedItems = await prisma.redemptionTransactionItem.findMany({
    where: {
      redemptionTransaction: {
        program: { barangayId, isCashMode: false },
        ...(programId && { programId }),
      },
    },
    select: { amount: true, currentValue: true },
  });

  const allReleases = await prisma.rewardRelease.findMany({
    where: { barangayId, ...(programId && { programId }) },
    select: { quantity: true, rewardItem: { select: { pointCost: true } } },
  });

  const allEarned = earnedItems.reduce(
    (total, item) => total + item.amount * item.currentValue,
    0,
  );
  const allSpent = allReleases.reduce(
    (total, r) => total + r.quantity * r.rewardItem.pointCost,
    0,
  );

  const totals = {
    releases: rows.length,
    itemsReleased: rows.reduce((total, row) => total + row.quantity, 0),
    pointsSpent: rows.reduce((total, row) => total + row.pointsSpent, 0),
    unspentPoints: allEarned - allSpent,
  };

  return { rows, totals };
};

// Reward items as they are right now (no date range)
export const getRewardStockReport = async (barangayId, programId) => {
  const items = await prisma.rewardItem.findMany({
    where: { barangayId, ...(programId && { programId }) },
    select: {
      name: true,
      category: true,
      pointCost: true,
      quantity: true,
      program: { select: { name: true } },
      rewardReleases: { select: { quantity: true } },
    },
  });

  const rows = items
    .map((item) => {
      const released = item.rewardReleases.reduce(
        (total, r) => total + r.quantity,
        0,
      );

      return {
        rewardName: item.name,
        programName: item.program.name,
        category: item.category,
        pointCost: item.pointCost,
        quantity: item.quantity,
        released,
        available: item.quantity - released,
      };
    })
    .sort(
      (a, b) =>
        a.programName.localeCompare(b.programName) ||
        a.rewardName.localeCompare(b.rewardName),
    );

  const totals = rows.reduce(
    (acc, row) => {
      acc.quantity += row.quantity;
      acc.released += row.released;
      acc.available += row.available;
      return acc;
    },
    { items: rows.length, quantity: 0, released: 0, available: 0 },
  );

  return { rows, totals };
};

// Income minus expenses before a date. Voided records don't count, the same
// rule as utils/fundBalance.js.
const getFundBalanceBefore = async (barangayId, date) => {
  const saleItems = await prisma.junkshopSaleItem.findMany({
    where: {
      junkshopSale: {
        voidedAt: null,
        junkshop: { barangayId },
        createdAt: { lt: date },
      },
    },
    select: { cost: true, quantity: true },
  });

  const expenses = await prisma.programExpense.aggregate({
    where: { barangayId, voidedAt: null, createdAt: { lt: date } },
    _sum: { amount: true },
  });

  const income = saleItems.reduce(
    (total, item) => total + item.cost * item.quantity,
    0,
  );

  return income - (expenses._sum.amount ?? 0);
};

export const getProgramFundsReport = async (barangayId, startDate, endDate) => {
  const range = getManilaRange(startDate, endDate);

  const sales = await prisma.junkshopSale.findMany({
    where: {
      voidedAt: null,
      junkshop: { barangayId },
      createdAt: range,
    },
    select: {
      junkshop: { select: { name: true } },
      createdAt: true,
      performedBy: true,
      performedByRole: true,
      saleItems: {
        select: {
          material: {
            select: {
              name: true,
              category: { select: { name: true } },
            },
          },
          quantity: true,
          cost: true,
          unit: true,
        },
      },
    },
  });

  const expenses = await prisma.programExpense.findMany({
    where: {
      barangayId,
      voidedAt: null,
      createdAt: range,
    },
    select: {
      name: true,
      amount: true,
      description: true,
      performedBy: true,
      performedByRole: true,
      createdAt: true,
      program: { select: { name: true } },
    },
  });

  const mappedSales = sales.map((sale) => ({
    type: "income",
    name: sale.junkshop.name,
    description: `Sold to: ${sale.junkshop.name}`,
    program: "—",
    amount: sale.saleItems.reduce(
      (total, item) => total + item.cost * item.quantity,
      0,
    ),
    materials: sale.saleItems.map((item) => ({
      name: item.material.name,
      category: item.material.category.name,
      unit: item.unit,
      quantity: item.quantity,
      cost: item.cost,
    })),
    performedBy: sale.performedBy,
    performedByRole: sale.performedByRole,
    date: sale.createdAt,
  }));

  const mappedExpenses = expenses.map((e) => ({
    type: "expense",
    name: e.name,
    description: e.description,
    program: e.program.name,
    amount: e.amount,
    materials: [],
    performedBy: e.performedBy,
    performedByRole: e.performedByRole,
    date: e.createdAt,
  }));

  const rows = [...mappedSales, ...mappedExpenses]
    .sort((a, b) => a.date - b.date)
    .map((row) => ({ ...row, date: toManilaDay(row.date) }));

  const totalIncome = mappedSales.reduce((total, row) => total + row.amount, 0);
  const totalExpense = mappedExpenses.reduce(
    (total, row) => total + row.amount,
    0,
  );
  const net = totalIncome - totalExpense;
  const openingBalance = await getFundBalanceBefore(barangayId, range.gte);

  const totals = {
    openingBalance,
    totalIncome,
    totalExpense,
    net,
    closingBalance: openingBalance + net,
  };

  return { rows, totals };
};

// Budget use per program. "Spent this period" follows the range; "spent to
// date" and "remaining" count every expense up to now, like the Program
// Funds page.
export const getProgramBudgetReport = async (barangayId, startDate, endDate) => {
  const range = getManilaRange(startDate, endDate);

  const programs = await prisma.program.findMany({
    where: { barangayId },
    select: {
      name: true,
      isActive: true,
      allotedBudget: true,
      expenses: {
        where: { voidedAt: null },
        select: { amount: true, createdAt: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const rows = programs.map((p) => {
    const spentToDate = p.expenses.reduce((total, e) => total + e.amount, 0);
    const spentInPeriod = p.expenses
      .filter((e) => e.createdAt >= range.gte && e.createdAt < range.lt)
      .reduce((total, e) => total + e.amount, 0);

    return {
      programName: p.name,
      isActive: p.isActive,
      budget: p.allotedBudget,
      spentInPeriod,
      spentToDate,
      remaining: p.allotedBudget - spentToDate,
    };
  });

  const totals = rows.reduce(
    (acc, row) => {
      acc.budget += row.budget;
      acc.spentInPeriod += row.spentInPeriod;
      acc.spentToDate += row.spentToDate;
      acc.remaining += row.remaining;
      return acc;
    },
    { budget: 0, spentInPeriod: 0, spentToDate: 0, remaining: 0 },
  );

  return { rows, totals };
};
