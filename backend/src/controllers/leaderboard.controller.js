import { prisma } from "../config/db.js";
import { formatFullName } from "../utils/formatFullName.js";
import { cleanParagraph, cleanText } from "../utils/cleanInput.js";
import { getBarangayAwards, getRankedLeaderboard } from "../utils/leaderboard.js";
import { checkAwardInput, findLockedChange } from "../utils/awardRules.js";
import { toManilaDay } from "../utils/reportHelpers.js";

const getLeaderboardStats = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { timeFrame } = req.query

    const [weightLeaderboard, pieceLeaderboard] = await Promise.all([
      getRankedLeaderboard(barangayId, "KG", timeFrame),
      getRankedLeaderboard(barangayId, "PIECE", timeFrame),
    ]);

    return res.status(200).json({
      message: "Fetch leaderboard stats successful",
      weightLeaderboard,
      pieceLeaderboard,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getResidentLeaderboardStats = async (req, res) => {
  try {
    const { barangayId, id } = req.user;
    const { timeFrame } = req.query;

    const [weightLeaderboard, pieceLeaderboard] = await Promise.all([
      getRankedLeaderboard(barangayId, "KG", timeFrame),
      getRankedLeaderboard(barangayId, "PIECE", timeFrame),
    ]);

    return res.status(200).json({
      message: "Fetch resident leaderboard stats successful",
      weightLeaderboard,
      pieceLeaderboard,
      currentUserId: id,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getAwards = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const awards = await getBarangayAwards(barangayId);

    return res.status(200).json({ message: "Fetch awards successful", awards });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getResidentAwards = async (req, res) => {
  try {
    const { barangayId, id } = req.user;

    const allAwards = await getBarangayAwards(barangayId);

    // residents get no reasons, no staff names and no deactivated residents
    const awards = allAwards.map(({ bannedLeaders, winner, ...award }) => ({
      ...award,
      winner: winner && {
        userId: winner.userId,
        name: winner.name,
        score: winner.score,
        prize: winner.prize,
      },
    }));

    return res.status(200).json({
      message: "Fetch resident awards successful",
      awards,
      currentUserId: id,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const createAward = async (req, res) => {
  try {
    const { barangayId, id, role } = req.user;
    const { startDate, endDate, materials, announce } = req.body ?? {};
    const title = cleanText(req.body?.title);
    const prize = cleanText(req.body?.prize);

    const barangayMaterials = await prisma.material.findMany({
      where: { barangayId },
      select: { id: true, name: true, defaultUnit: true, isActive: true },
    });

    const inputError = checkAwardInput(req.body ?? {}, barangayMaterials);
    if (inputError) {
      return res.status(400).json({ error: inputError });
    }

    let announcementData = null;

    if (announce === true) {
      const user = await prisma.user.findUnique({
        where: { id },
        select: { firstName: true, middleName: true, lastName: true },
      });

      const materialLines = materials.map((m) => {
        const { name } = barangayMaterials.find((x) => x.id === m.materialId);
        return m.pointValue ? `• ${name} - ${m.pointValue} pts` : `• ${name}`;
      });

      // "2026-12-09" as "Dec 9, 2026"
      const formatDay = (day) =>
        new Date(day).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        });

      announcementData = {
        barangayId,
        userId: id,
        title,
        content: `Prize: ${prize}\nFrom ${formatDay(startDate)} to ${formatDay(endDate)}\n\nMaterials that count:\n${materialLines.join("\n")}`,
        category: "EVENT",
        performedBy: formatFullName(user),
        performedByRole: role,
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.leaderboardAward.create({
        data: {
          barangayId,
          title,
          prize,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          materials: {
            create: materials.map((m) => ({
              materialId: m.materialId,
              pointValue: m.pointValue ?? null,
            })),
          },
        },
      });

      if (announcementData) {
        await tx.announcement.create({ data: announcementData });
      }
    });

    return res.status(201).json({ message: "Award created" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const updateAward = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { title, prize, startDate, endDate, materials } = req.body ?? {};

    const [award] = await getBarangayAwards(barangayId, { id: req.params.id });
    if (!award) {
      return res.status(404).json({ error: "Award not found" });
    }

    const barangayMaterials = await prisma.material.findMany({
      where: { barangayId },
      select: { id: true, name: true, defaultUnit: true, isActive: true },
    });

    // materials the award already has stay allowed after being retired
    const inputError = checkAwardInput(
      req.body ?? {},
      barangayMaterials,
      award.materials.map((m) => m.materialId),
    );
    if (inputError) {
      return res.status(400).json({ error: inputError });
    }

    const lockedError = findLockedChange(award, req.body);
    if (lockedError) {
      return res.status(422).json({ error: lockedError });
    }

    await prisma.leaderboardAward.update({
      where: { id: award.id, barangayId },
      data: {
        title: cleanText(title),
        prize: cleanText(prize),
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        // locked materials were checked to be the same, so replacing is safe
        materials: {
          deleteMany: {},
          create: materials.map((m) => ({
            materialId: m.materialId,
            pointValue: m.pointValue ?? null,
          })),
        },
      },
    });

    return res.status(200).json({ message: "Award updated" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const deleteAward = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const [award] = await getBarangayAwards(barangayId, { id: req.params.id });
    if (!award) {
      return res.status(404).json({ error: "Award not found" });
    }

    // deleting would also erase the record of who won
    if (award.winnerState !== "NONE") {
      return res
        .status(422)
        .json({ error: "This award has had a winner, so it can't be deleted" });
    }

    await prisma.leaderboardAward.delete({
      where: { id: award.id, barangayId },
    });

    return res.status(200).json({ message: "Award deleted" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// Confirm the winner, or change it. Both add a history row.
const setAwardWinner = async (req, res) => {
  try {
    const { barangayId, id, role } = req.user;
    const { residentId, reason, announce } = req.body ?? {};
    const trimmedReason =
      typeof reason === "string" ? cleanParagraph(reason) : "";

    const [award] = await getBarangayAwards(barangayId, { id: req.params.id });
    if (!award) {
      return res.status(404).json({ error: "Award not found" });
    }

    if (toManilaDay(new Date()) <= award.endDate) {
      return res
        .status(422)
        .json({ error: "The winner can be confirmed after the award ends" });
    }

    const entry = award.ranking.find((r) => r.userId === residentId);
    if (!entry) {
      return res
        .status(422)
        .json({ error: "That resident is not in this award's ranking" });
    }

    if (award.winner?.userId === residentId) {
      return res
        .status(422)
        .json({ error: "That resident is already the winner" });
    }

    // changing a winner, or skipping first place, has to be explained
    if ((award.winner || entry.rank !== 1) && !trimmedReason) {
      return res.status(400).json({ error: "A reason is required" });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: { firstName: true, middleName: true, lastName: true },
    });

    await prisma.$transaction(async (tx) => {
      await tx.leaderboardAwardWinner.create({
        data: {
          awardId: award.id,
          residentId,
          residentName: entry.name,
          score: entry.score,
          prize: award.prize,
          reason: trimmedReason || null,
          performedBy: formatFullName(user),
          performedByRole: role,
        },
      });

      if (announce === true) {
        await tx.announcement.create({
          data: {
            barangayId,
            userId: id,
            title: `Winner: ${award.title}`,
            content: `Congratulations to ${entry.name}!\nPrize: ${award.prize}`,
            category: "EVENT",
            performedBy: formatFullName(user),
            performedByRole: role,
          },
        });
      }
    });

    return res.status(200).json({ message: "Winner saved" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// Adds a history row with no resident, so the earlier winner is still on record
const undoAwardWinner = async (req, res) => {
  try {
    const { barangayId, id, role } = req.user;
    const { reason } = req.body ?? {};

    const trimmedReason =
      typeof reason === "string" ? cleanParagraph(reason) : "";
    if (!trimmedReason) {
      return res.status(400).json({ error: "A reason is required" });
    }

    const [award] = await getBarangayAwards(barangayId, { id: req.params.id });
    if (!award) {
      return res.status(404).json({ error: "Award not found" });
    }

    if (!award.winner) {
      return res.status(422).json({ error: "This award has no winner to undo" });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: { firstName: true, middleName: true, lastName: true },
    });

    await prisma.leaderboardAwardWinner.create({
      data: {
        awardId: award.id,
        reason: trimmedReason,
        performedBy: formatFullName(user),
        performedByRole: role,
      },
    });

    return res.status(200).json({ message: "Winner removed" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export {
  getLeaderboardStats,
  getResidentLeaderboardStats,
  getAwards,
  getResidentAwards,
  createAward,
  updateAward,
  deleteAward,
  setAwardWinner,
  undoAwardWinner,
};
