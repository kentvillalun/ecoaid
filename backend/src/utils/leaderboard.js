import { prisma } from "../config/db.js";
import { formatFullName } from "./formatFullName.js";
import { getManilaRange, toManilaDay } from "./reportHelpers.js";
import { getAwardState, ledgerUnit, rankAward } from "./awardRules.js";

const timeFrameDays = {
  weekly: 7,
  monthly: 30,
};

export const getRankedLeaderboard = async (barangayId, unit, timeFrame) => {
  const where = {
    barangayId,
    transactionType: "IN",
    userId: { not: null },
    unit,
  };

  const days = timeFrameDays[timeFrame]

  if (days) {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)
    where.createdAt = { gte: cutoffDate }
  }

  const grouped = await prisma.stockTransactionLog.groupBy({
    by: ["userId"],
    where,
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
  });

  const users = await prisma.user.findMany({
    where: { id: { in: grouped.map((g) => g.userId) } },
    select: { id: true, firstName: true, middleName: true, lastName: true, purok: true },
  });

  return grouped.map((entry, index) => {
    const user = users.find((u) => u.id === entry.userId);
    return {
      rank: index + 1,
      userId: user.id,
      name: formatFullName(user),
      purok: user.purok,
      total: entry._sum.quantity,
    };
  });
};

// The barangay's awards with their rankings. Every award handler reads through
// this, so a single award looks the same as the list. `filter` narrows it, for
// example { id }.
// shortcut: two queries per award, batch them if a barangay ever has hundreds.
export const getBarangayAwards = async (barangayId, filter = {}) => {
  const awards = await prisma.leaderboardAward.findMany({
    where: { ...filter, barangayId },
    include: {
      materials: {
        include: {
          material: {
            select: {
              name: true,
              defaultUnit: true,
              category: { select: { name: true } },
            },
          },
        },
      },
      // only the latest winner row matters: it is the current state
      winners: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: [{ endDate: "desc" }, { createdAt: "desc" }],
  });

  const today = toManilaDay(new Date());

  return Promise.all(
    awards.map(async (award) => {
      // @db.Date columns come back as midnight UTC, so this is the stored day
      const startDate = award.startDate.toISOString().slice(0, 10);
      const endDate = award.endDate.toISOString().slice(0, 10);

      const materials = award.materials.map((m) => ({
        materialId: m.materialId,
        name: m.material.name,
        category: m.material.category?.name,
        unit: ledgerUnit(m.material.defaultUnit),
        pointValue: m.pointValue,
      }));

      // what each resident contributed of the award's materials
      const grouped = await prisma.stockTransactionLog.groupBy({
        by: ["userId", "materialId", "unit"],
        where: {
          barangayId,
          transactionType: "IN",
          materialId: { in: materials.map((m) => m.materialId) },
          createdAt: getManilaRange(startDate, endDate),
          user: { role: "RESIDENT" },
        },
        _sum: { quantity: true },
      });

      const rows = grouped.map((g) => ({ ...g, quantity: g._sum.quantity ?? 0 }));

      const users = await prisma.user.findMany({
        where: { id: { in: rows.map((r) => r.userId) }, barangayId },
        select: {
          id: true,
          isActive: true,
          purok: true,
          firstName: true,
          middleName: true,
          lastName: true,
        },
      });

      const findUser = (id) => users.find((u) => u.id === id);
      const withUser = (entry) => ({
        ...entry,
        name: formatFullName(findUser(entry.userId)),
        purok: findUser(entry.userId).purok,
      });

      // deactivated residents are left out of the ranking
      const everyone = rankAward(rows, materials);
      const ranking = rankAward(
        rows.filter((r) => findUser(r.userId).isActive),
        materials,
      );

      // staff can still see a deactivated resident who would have been first
      const topScore = ranking[0]?.score ?? 0;
      const bannedLeaders = everyone.filter(
        (e) => !findUser(e.userId).isActive && e.score >= topScore,
      );

      // the latest history row: none yet, a winner, or an undo (no resident)
      const latest = award.winners[0];
      let winnerState = "NONE";
      if (latest) winnerState = latest.residentName ? "CONFIRMED" : "UNDONE";

      const winner =
        winnerState === "CONFIRMED"
          ? {
              userId: latest.residentId,
              name: latest.residentName,
              score: latest.score,
              prize: latest.prize,
              reason: latest.reason,
              confirmedBy: latest.performedBy,
            }
          : null;

      return {
        id: award.id,
        title: award.title,
        prize: award.prize,
        startDate,
        endDate,
        usesPoints: materials.some((m) => m.pointValue !== null),
        materials,
        state: getAwardState({
          startDate,
          endDate,
          today,
          hasRanked: ranking.length > 0,
          hasWinner: winnerState === "CONFIRMED",
        }),
        hasRecords: everyone.length > 0,
        winnerState,
        winner,
        ranking: ranking.map(withUser),
        bannedLeaders: bannedLeaders.map(withUser),
      };
    }),
  );
};
