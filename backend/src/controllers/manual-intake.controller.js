import { prisma } from "../config/db.js";
import { formatFullName } from "../utils/formatFullName.js";
import { cleanText } from "../utils/cleanInput.js";
import { convertToKg } from "../utils/covertToKg.js";
import { findUnitMismatch } from "../utils/unitMismatch.js";
import { findStockProblem } from "../utils/stockProblem.js";

// Checks the items of an intake. Returns an error message, or null when fine.
const findItemsProblem = async (items, barangayId) => {
  if (!Array.isArray(items) || items.length === 0) {
    return "Required fields are missing.";
  }

  if (items.some((item) => !(item.quantity > 0))) {
    return "Quantity must be more than 0";
  }

  const materialIds = [...new Set(items.map((item) => item.materialId))];
  const materials = await prisma.material.findMany({
    where: { id: { in: materialIds }, barangayId },
    select: { id: true, name: true, defaultUnit: true },
  });

  if (materials.length !== materialIds.length) {
    return "Invalid material";
  }

  return findUnitMismatch(items, materials, "unit");
};

const recordIntake = async (req, res) => {
  try {
    const { id, barangayId, role } = req.user;
    const { items, userId } = req.body ?? {};
    const householdName = cleanText(req.body?.householdName);

    const collectorName = await prisma.user.findUnique({
      where: { id },
      select: {
        firstName: true,
        middleName: true,
        lastName: true,
      },
    });

    if (!collectorName) {
      return res.status(400).json({ error: "Collector does not exist." });
    }

    const itemsProblem = await findItemsProblem(items, barangayId);

    if (itemsProblem) {
      return res.status(400).json({ error: itemsProblem });
    }

    const hasHousehold = Boolean(householdName);

    if (Boolean(userId) === hasHousehold) {
      return res.status(400).json({
        error: "Provide either a registered resident or a household name.",
      });
    }

    if (userId) {
      const resident = await prisma.user.findFirst({
        where: { id: userId, barangayId, isActive: true },
        select: { id: true },
      });

      if (!resident) {
        return res.status(400).json({ error: "Resident does not exist." });
      }
    }

    await prisma.$transaction(async (tx) => {
      const transaction = await tx.manualIntakeTransaction.create({
        data: {
          userId,
          householdName: householdName || null,
          collectorId: id,
          barangayId,
          collectorName: formatFullName(collectorName),
          manualIntakeItems: {
            createMany: {
              data: items.map((item) => ({
                materialId: item.materialId,
                quantity: item.quantity,
                unit: item.unit,
              })),
              skipDuplicates: true,
            },
          },
        },
      });

      if (userId) {
        await tx.user.update({
          where: {
            id: userId
          },
          data: {
            isVerified: true
          }
        })
      }

      const transactionLog = await tx.stockTransactionLog.createMany({
        data: items.map((item) => ({
          barangayId,
          userId,
          manualIntakeTransactionId: transaction.id,
          source: "MANUAL_INTAKE",
          transactionType: "IN",
          materialId: item.materialId,
          quantity: convertToKg(item.quantity, item.unit),
          unit: item.unit === "PIECE" ? "PIECE" : "KG",
        })),
        skipDuplicates: true,
      });
    });

    return res
      .status(201)
      .json({ message: "Manual intake transaction created" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getIntakeTransactions = async (req, res) => {
  const barangayId = req.user.barangayId;
  try {
    const transactions = await prisma.manualIntakeTransaction.findMany({
      where: { barangayId },
      select: {
        user: {
          select: {
            firstName: true,
            middleName: true,
            lastName: true,
            sitioId: true,
            sitio: {
              select: {
                name: true,
              },
            },
          },
        },
        id: true,
        householdName: true,
        createdAt: true,
        manualIntakeItems: {
          select: {
            id: true,
            materialId: true,
            material: {
              select: {
                name: true,
                category: {
                  select: {
                    name: true,
                  },
                },
              },
            },
            quantity: true,
            unit: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res
      .status(200)
      .json({ message: "Fetching intake transactions success", transactions });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const intakeWithStock = (id, barangayId) => {
  return prisma.manualIntakeTransaction.findUnique({
    where: { id, barangayId },
    include: { stockTransactionLog: true },
  });
};

// Fix the materials or amounts of an intake. A registered resident can't be
// changed, delete the intake if it went to the wrong person. The name of a
// household (no account) can be corrected.
const updateIntake = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { id } = req.params;
    const { items } = req.body ?? {};
    const householdName = cleanText(req.body?.householdName);

    const intake = await intakeWithStock(id, barangayId);

    if (!intake) {
      return res.status(404).json({ error: "Intake transaction not found" });
    }

    const isHousehold = !intake.userId;

    if (isHousehold && !householdName) {
      return res.status(400).json({ error: "Enter the resident's name" });
    }

    const itemsProblem = await findItemsProblem(items, barangayId);

    if (itemsProblem) {
      return res.status(400).json({ error: itemsProblem });
    }

    // the new rows keep the original date so reports stay on the right day
    const newLogs = items.map((item) => ({
      barangayId,
      userId: intake.userId,
      manualIntakeTransactionId: id,
      source: "MANUAL_INTAKE",
      transactionType: "IN",
      materialId: item.materialId,
      quantity: convertToKg(item.quantity, item.unit),
      unit: item.unit === "PIECE" ? "PIECE" : "KG",
      createdAt: intake.createdAt,
    }));

    const stockProblem = await findStockProblem(
      barangayId,
      intake.stockTransactionLog,
      newLogs,
    );

    if (stockProblem) {
      return res.status(400).json({ error: stockProblem });
    }

    await prisma.$transaction(async (tx) => {
      if (isHousehold) {
        await tx.manualIntakeTransaction.update({
          where: { id, barangayId },
          data: { householdName },
        });
      }

      await tx.stockTransactionLog.deleteMany({
        where: { manualIntakeTransactionId: id },
      });

      await tx.manualIntakeItems.deleteMany({ where: { transactionId: id } });

      await tx.manualIntakeItems.createMany({
        data: items.map((item) => ({
          transactionId: id,
          materialId: item.materialId,
          quantity: item.quantity,
          unit: item.unit,
        })),
      });

      await tx.stockTransactionLog.createMany({ data: newLogs });
    });

    return res.status(200).json({ message: "Intake transaction updated" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// Remove an intake, for example when it was recorded for the wrong resident.
// shortcut: a resident verified by this intake stays verified.
const deleteIntake = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { id } = req.params;

    const intake = await intakeWithStock(id, barangayId);

    if (!intake) {
      return res.status(404).json({ error: "Intake transaction not found" });
    }

    const stockProblem = await findStockProblem(
      barangayId,
      intake.stockTransactionLog,
      [],
    );

    if (stockProblem) {
      return res.status(400).json({ error: stockProblem });
    }

    await prisma.$transaction(async (tx) => {
      await tx.stockTransactionLog.deleteMany({
        where: { manualIntakeTransactionId: id },
      });

      await tx.manualIntakeItems.deleteMany({ where: { transactionId: id } });

      await tx.manualIntakeTransaction.delete({ where: { id, barangayId } });
    });

    return res.status(200).json({ message: "Intake transaction deleted" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export { recordIntake, getIntakeTransactions, updateIntake, deleteIntake };
