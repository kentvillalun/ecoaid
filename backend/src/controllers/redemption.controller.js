import { prisma } from "../config/db.js";
import { formatFullName } from "../utils/formatFullName.js";
import { convertToKg } from "../utils/covertToKg.js";
import { getResidentProgramBalance } from "../utils/residentPoints.js";
import { cleanParagraph, cleanText } from "../utils/cleanInput.js";

// every material in a request has to belong to the requesting barangay,
// otherwise a program could be built from another barangay's materials
const materialsBelongToBarangay = async (materialIds, barangayId) => {
  const uniqueIds = [...new Set(materialIds)];

  const count = await prisma.material.count({
    where: { id: { in: uniqueIds }, barangayId },
  });

  return count === uniqueIds.length;
};

// the program's materials fill the dropdown when editing a transaction
const programWithMaterials = {
  include: {
    programMaterial: {
      select: {
        id: true,
        material: { select: { name: true, defaultUnit: true } },
      },
    },
  },
};

const createProgram = async (req, res) => {
  try {
    let {
      name,
      allotedBudget,
      programMaterial,
      description,
      isCashMode,
      announce,
      allowDuplicates,
    } = req.body ?? {};

    const { barangayId, id: userId, role } = req.user;

    name = cleanText(name);
    description = cleanParagraph(description);

    if (!name || !allotedBudget || !programMaterial || !description) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (allowDuplicates !== undefined && typeof allowDuplicates !== "boolean") {
      return res.status(400).json({ error: "Invalid redemption type" });
    }

    if (!Array.isArray(programMaterial) || programMaterial.length === 0) {
      return res
        .status(400)
        .json({ error: "A program needs at least one material" });
    }

    const ownsMaterials = await materialsBelongToBarangay(
      programMaterial.map((pm) => pm.materialId),
      barangayId,
    );

    if (!ownsMaterials) {
      return res.status(404).json({ error: "Material not found" });
    }

    // only roles allowed to post announcements manually may auto-announce;
    // TREASURER can create programs but announcing is silently skipped
    const shouldAnnounce =
      announce === true && ["CAPTAIN", "SECRETARY", "SK"].includes(role);

    let announcementData = null;

    if (shouldAnnounce) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
        },
      });

      const materials = await prisma.material.findMany({
        where: {
          barangayId,
          id: { in: programMaterial.map((pm) => pm.materialId) },
        },
        select: {
          id: true,
          name: true,
          defaultUnit: true,
        },
      });

      const materialLines = programMaterial
        .map((pm) => {
          const material = materials.find((m) => m.id === pm.materialId);
          if (!material) return null;

          const unit = material.defaultUnit.toLowerCase();
          return isCashMode
            ? `• ${material.name} - ₱${pm.cashValue}/${unit}`
            : `• ${material.name} - ${pm.pointValue} pts/${unit}`;
        })
        .filter(Boolean);

      announcementData = {
        barangayId,
        userId,
        title: `${name}`,
        content: `${description}\n\nAccepted materials:\n${materialLines.join("\n")}`,
        category: "EVENT",
        performedBy: formatFullName(user),
        performedByRole: role,
      };
    }

    const record = await prisma.$transaction(async (tx) => {
      const program = await tx.program.create({
        data: {
          barangayId,
          name,
          allotedBudget,
          description,
          isCashMode,
          programMaterial: {
            createMany: {
              data: programMaterial,
            },
          },
          allowDuplicates,
        },
      });

      if (announcementData) {
        await tx.announcement.create({ data: announcementData });
      }

      return program;
    });

    return res
      .status(201)
      .json({ message: "Program created", record, announced: shouldAnnounce });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getPrograms = async (req, res) => {
  try {
    const barangayId = req.user.barangayId;

    const programs = await prisma.program.findMany({
      where: { barangayId },
      include: {
        programMaterial: {
          include: {
            material: {
              select: {
                defaultUnit: true,
                name: true,
                category: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return res
      .status(200)
      .json({ message: "Fetching requests successful", programs });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getProgram = async (req, res) => {
  try {
    const { id } = req.params;
    const barangayId = req.user.barangayId;

    const program = await prisma.program.findUnique({
      where: { id, barangayId },
      include: {
        programMaterial: {
          include: {
            material: {
              select: {
                name: true,
                defaultUnit: true,
                category: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
        redemptionTransaction: {
          include: {
            redemptionTransactionItem: {
              include: {
                programMaterial: {
                  select: {
                    material: {
                      select: {
                        name: true,
                        defaultUnit: true,
                        category: {
                          select: {
                            name: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!program) {
      return res.status(404).json({ error: "Program does not exist" });
    }

    return res.status(200).json({
      message: "Fetching successful",
      program,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const updateProgram = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      allotedBudget,
      description,
      maxPoints,
      isActive,
      materials,
      isCashMode,
      allowDuplicates,
    } = req.body ?? {};
    const { barangayId } = req.user;

    const program = await prisma.program.findUnique({
      where: { id, barangayId },
      select: {
        isCashMode: true,
        allowDuplicates: true,
        _count: {
          select: { redemptionTransaction: true, rewardReleases: true },
        },
      },
    });

    if (!program) {
      return res.status(404).json({ error: "Program not found" });
    }

    const data = {};
    if (name !== undefined) data.name = cleanText(name);
    if (data.name === "") {
      return res.status(400).json({ error: "Program name cannot be empty" });
    }
    if (allotedBudget !== undefined) data.allotedBudget = allotedBudget;
    if (description !== undefined) {
      data.description = cleanParagraph(description);
    }
    if (maxPoints !== undefined) data.maxPoints = maxPoints;
    if (isActive !== undefined) data.isActive = isActive;

    const isAllowDuplicatesChanging =
      typeof allowDuplicates === "boolean" && allowDuplicates !== program.allowDuplicates;

    if (isAllowDuplicatesChanging) {
      if (program._count.rewardReleases > 0) {
        return res.status(400).json({ error: "Cannot change duplication configuration: the program has released rewards already"})
      }

      data.allowDuplicates = allowDuplicates
    }
    // existing transactions store their values as points or as pesos, so the
    // mode can only change while the program has no transactions
    const isModeChanging =
      typeof isCashMode === "boolean" && isCashMode !== program.isCashMode;

    if (isModeChanging) {
      if (program._count.redemptionTransaction > 0) {
        return res.status(400).json({
          error:
            "Cannot change the redemption mode: the program already has transactions",
        });
      }

      // the old values are for the other mode, so new ones are required
      if (!materials) {
        return res.status(400).json({
          error:
            "Material values are required when changing the redemption mode",
        });
      }

      data.isCashMode = isCashMode;
    }

    const effectiveIsCashMode = isModeChanging
      ? isCashMode
      : program.isCashMode;

    const operations = [
      prisma.program.update({
        where: { id, barangayId },
        data,
      }),
    ];

    if (materials) {
      if (!Array.isArray(materials) || materials.length === 0) {
        return res
          .status(400)
          .json({ error: "A program needs at least one material" });
      }

      const values = materials.map((m) =>
        parseFloat(m.pointValue ?? m.cashValue),
      );
      if (values.some((v) => !Number.isFinite(v))) {
        return res.status(400).json({ error: "Invalid material value" });
      }

      const ownsMaterials = await materialsBelongToBarangay(
        materials.map((m) => m.materialId),
        barangayId,
      );

      if (!ownsMaterials) {
        return res.status(404).json({ error: "Material not found" });
      }

      const removed = await prisma.programMaterial.findMany({
        where: {
          programId: id,
          materialId: { notIn: materials.map((m) => m.materialId) },
        },
        select: {
          id: true,
          material: { select: { name: true } },
          _count: { select: { redemptionTransactionItem: true } },
        },
      });

      const inUse = removed.filter(
        (r) => r._count.redemptionTransactionItem > 0,
      );
      if (inUse.length > 0) {
        return res.status(400).json({
          error: `Cannot remove ${inUse
            .map((r) => r.material.name)
            .join(", ")}: already used in transactions`,
        });
      }

      const valueField = effectiveIsCashMode ? "cashValue" : "pointValue";
      const otherField = effectiveIsCashMode ? "pointValue" : "cashValue";

      operations.push(
        prisma.programMaterial.deleteMany({
          where: { id: { in: removed.map((r) => r.id) } },
        }),
        ...materials.map(({ materialId }, index) =>
          prisma.programMaterial.upsert({
            where: {
              programId_materialId: {
                programId: id,
                materialId,
              },
            },
            update: { [valueField]: values[index], [otherField]: null },
            create: { programId: id, materialId, [valueField]: values[index] },
          }),
        ),
      );
    }

    // all-or-nothing: a failed removal can't leave the program half-updated
    await prisma.$transaction(operations);

    return res.status(200).json({ message: "Update successful" });
  } catch (error) {
    // anything reaching here is unexpected, so it is a server error
    return res.status(500).json({ error: error.message });
  }
};

const createTransaction = async (req, res) => {
  try {
    const { programId, items, residentId } = req.body ?? {};

    const { barangayId, id } = req.user;

    if (!programId || !items || !residentId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const program = await prisma.program.findUnique({
      where: { id: programId, barangayId },
      select: { isActive: true, isCashMode: true },
    });

    if (!program) {
      return res.status(404).json({ error: "Program not found" });
    }

    if (!program.isActive) {
      return res.status(400).json({ error: "Program is inactive" });
    }

    const collector = await prisma.user.findUnique({
      where: { barangayId, id },
      select: {
        firstName: true,
        middleName: true,
        lastName: true,
      },
    });

    const resident = await prisma.user.findUnique({
      where: { barangayId, id: residentId, role: "RESIDENT" },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
      },
    });

    if (!resident) {
      return res.status(404).json({ error: "Resident not found" });
    }

    const materials = await Promise.all(
      items.map((i) =>
        prisma.programMaterial.findUnique({
          where: {
            id: i.programMaterialId,
            programId,
            program: {
              barangayId,
            },
          },
          select: {
            pointValue: true,
            cashValue: true,
            materialId: true,
            material: {
              select: {
                defaultUnit: true,
              },
            },
          },
        }),
      ),
    );

    if (materials.some((m) => m === null)) {
      return res.status(404).json({ error: "Program material not found" });
    }

    const transaction = await prisma.$transaction(async (tx) => {
      const transaction = await tx.redemptionTransaction.create({
        data: {
          programId,
          residentId: resident.id,
          collectorName: formatFullName(collector),
          residentName: formatFullName(resident),
          redemptionTransactionItem: {
            createMany: {
              data: items.map((item, index) => ({
                programMaterialId: item.programMaterialId,
                amount: item.amount,
                currentValue: program.isCashMode
                  ? materials[index].cashValue
                  : materials[index].pointValue,
              })),
            },
          },
        },
      });

      // taking part in a redemption counts as being active, just like a
      // completed pickup or intake, so the resident can see programs and points
      await tx.user.update({
        where: { id: resident.id },
        data: { isVerified: true },
      });

      await tx.stockTransactionLog.createMany({
        data: items.map((item, index) => ({
          barangayId,
          userId: resident.id,
          redemptionTransactionId: transaction.id,
          source: "REDEMPTION",
          transactionType: "IN",
          materialId: materials[index].materialId,
          unit:
            materials[index].material.defaultUnit === "PIECE" ? "PIECE" : "KG",
          quantity: convertToKg(
            item.amount,
            materials[index].material.defaultUnit,
          ),
        })),
      });

      return transaction;
    });

    return res.status(201).json({
      message: "Transaction Created",
      transaction,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getTransactions = async (req, res) => {
  try {
    const barangayId = req.user.barangayId;

    const transactions = await prisma.redemptionTransaction.findMany({
      where: {
        program: {
          barangayId,
        },
      },
      include: {
        program: programWithMaterials,
        redemptionTransactionItem: {
          include: {
            programMaterial: {
              select: {
                material: {
                  select: {
                    name: true,
                    defaultUnit: true,
                    category: {
                      select: {
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      message: "Fetching trasactions successful",
      transactions,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getTransaction = async (req, res) => {
  try {
    const barangayId = req.user.barangayId;
    const { id } = req.params;

    const transaction = await prisma.redemptionTransaction.findUnique({
      where: {
        id,
        program: {
          barangayId,
        },
      },
      include: {
        program: programWithMaterials,
        redemptionTransactionItem: {
          include: {
            programMaterial: {
              select: {
                pointValue: true,
                cashValue: true,
                material: {
                  select: {
                    name: true,
                    defaultUnit: true,
                    category: {
                      select: {
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    return res
      .status(200)
      .json({ message: "Fetch transaciton successful", transaction });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const searchResident = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { name, programId } = req.query;

    if (!programId) {
      return res.status(400).json({ error: "Program is required" });
    }

    // "juan dela" should match first name "Juan" + last name "Dela Cruz",
    // so every typed word must match the first, middle or last name
    const words = (name ?? "").trim().split(/\s+/).filter(Boolean);

    const residents = await prisma.user.findMany({
      where: {
        barangayId,
        role: "RESIDENT",
        AND: words.map((word) => ({
          OR: [
            { firstName: { contains: word, mode: "insensitive" } },
            { middleName: { contains: word, mode: "insensitive" } },
            { lastName: { contains: word, mode: "insensitive" } },
          ],
        })),
      },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
      },
      take: 10,
    });

    // points shown here are scoped to the selected program
    const residentsWithPoints = await Promise.all(
      residents.map(async (resident) => ({
        id: resident.id,
        name: formatFullName(resident),
        points: await getResidentProgramBalance(resident.id, programId),
      })),
    );

    return res.status(200).json({
      message: "Searching residents successful",
      residents: residentsWithPoints,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// The resident's own points in each program they can still use
const getMyPoints = async (req, res) => {
  try {
    const { barangayId, id } = req.user;

    const barangay = await prisma.barangay.findUnique({
      where: { id: barangayId },
      select: { hasRedemptionManagement: true },
    });

    if (!barangay?.hasRedemptionManagement) {
      return res.status(200).json({
        message: "Redemption is not enabled for this barangay",
        enabled: false,
        programs: [],
      });
    }

    // active programs, plus ended ones the resident has taken part in
    // (they may still have points left to spend)
    const programs = await prisma.program.findMany({
      where: {
        barangayId,
        OR: [
          { isActive: true },
          { redemptionTransaction: { some: { residentId: id } } },
        ],
      },
      select: {
        id: true,
        name: true,
        isCashMode: true,
        isActive: true,
      },
    });

    const programsWithPoints = await Promise.all(
      programs.map(async (program) => {
        const lastTransaction = await prisma.redemptionTransaction.findFirst({
          where: { residentId: id, programId: program.id },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        });

        return {
          ...program,
          points: await getResidentProgramBalance(id, program.id),
          lastActivityAt: lastTransaction?.createdAt ?? null,
        };
      }),
    );

    // an ended program only matters while there are points left to spend;
    // the program the resident used most recently comes first
    const myPrograms = programsWithPoints
      .filter((program) => program.isActive || program.points > 0)
      .sort(
        (a, b) =>
          new Date(b.lastActivityAt ?? 0) - new Date(a.lastActivityAt ?? 0),
      );

    return res.status(200).json({
      message: "Fetching points successful",
      enabled: true,
      programs: myPrograms,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// The resident's own redemption history: what they brought (transactions) and
// what they claimed (reward releases), newest first, across all programs
const getMyHistory = async (req, res) => {
  try {
    const { barangayId, id } = req.user;

    const barangay = await prisma.barangay.findUnique({
      where: { id: barangayId },
      select: { hasRedemptionManagement: true },
    });

    if (!barangay?.hasRedemptionManagement) {
      return res.status(200).json({
        message: "Redemption is not enabled for this barangay",
        enabled: false,
        entries: [],
      });
    }

    const transactions = await prisma.redemptionTransaction.findMany({
      where: { residentId: id, program: { barangayId } },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        createdAt: true,
        program: { select: { id: true, name: true, isCashMode: true } },
        redemptionTransactionItem: {
          select: {
            amount: true,
            currentValue: true,
            programMaterial: {
              select: {
                material: { select: { name: true, defaultUnit: true } },
              },
            },
          },
        },
      },
    });

    const releases = await prisma.rewardRelease.findMany({
      where: { residentId: id, barangayId },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        createdAt: true,
        quantity: true,
        program: { select: { id: true, name: true, isCashMode: true } },
        rewardItem: { select: { name: true, pointCost: true } },
        beneficiary: {
          select: { firstName: true, middleName: true, lastName: true },
        },
      },
    });

    const earned = transactions.map((t) => ({
      id: t.id,
      type: "EARNED",
      date: t.createdAt,
      program: t.program,
      materials: t.redemptionTransactionItem.map((item) => ({
        name: item.programMaterial.material.name,
        unit: item.programMaterial.material.defaultUnit,
        amount: item.amount,
      })),
      points: t.redemptionTransactionItem.reduce(
        (total, item) => total + item.amount * item.currentValue,
        0,
      ),
    }));

    const claimed = releases.map((r) => ({
      id: r.id,
      type: "CLAIMED",
      date: r.createdAt,
      program: r.program,
      reward: r.rewardItem.name,
      quantity: r.quantity,
      beneficiary: r.beneficiary,
      points: r.quantity * r.rewardItem.pointCost,
    }));

    const entries = [...earned, ...claimed].sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );

    return res.status(200).json({
      message: "Fetching history successful",
      enabled: true,
      entries,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getResidentPrograms = async (req, res) => {
  try {
    const { barangayId, id } = req.user;

    const barangay = await prisma.barangay.findUnique({
      where: { id: barangayId },
      select: {
        hasRedemptionManagement: true,
      },
    });

    if (!barangay?.hasRedemptionManagement) {
      return res.status(200).json({
        message: "Redemption management is disabled",
        enabled: false,
        programs: [],
      });
    }

    const programs = await prisma.program.findMany({
      where: { barangayId, isActive: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        description: true,
        isCashMode: true,
        createdAt: true,
        programMaterial: {
          select: {
            id: true,
            pointValue: true,
            cashValue: true,
            material: {
              select: {
                name: true,
                defaultUnit: true,
                category: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
        rewardItems: {
          select: {
            id: true,
            name: true,
            category: true,
            pointCost: true,
            quantity: true,
            rewardReleases: {
              select: {
                quantity: true,
              },
            },
          },
        },
      },
    });

    // quantity is the total ever stocked, so what is left is quantity minus
    // everything already released (same as the reward inventory). Rewards
    // that ran out stay in the list so residents see "0 left".
    const withAvailableRewards = (rewardItems) =>
      rewardItems.map((r) => {
        const totalReleases = r.rewardReleases.reduce((total, current) => {
          return total + current.quantity;
        }, 0);

        return {
          id: r.id,
          name: r.name,
          category: r.category,
          pointCost: r.pointCost,
          available: r.quantity - totalReleases,
        };
      });

    // the resident's own points in each program (computed, never stored)
    const programsWithPoints = await Promise.all(
      programs.map(async (program) => ({
        ...program,
        rewardItems: withAvailableRewards(program.rewardItems),
        myPoints: await getResidentProgramBalance(id, program.id),
      })),
    );

    return res.status(200).json({
      message: "Fetching programs successful",
      enabled: true,
      programs: programsWithPoints,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// total kg per material, from a list of stock log rows
const sumByMaterial = (logs) => {
  const totals = {};
  logs.forEach((log) => {
    totals[log.materialId] = (totals[log.materialId] ?? 0) + log.quantity;
  });
  return totals;
};

// Editing or deleting a transaction removes its old stock and points, so first
// make sure nothing already used them. Returns an error message, or null if
// the change is safe. `newLogs` and `newItems` are what the transaction will
// look like afterwards (empty lists when it is being deleted).
const findProblemWithChange = async (
  barangayId,
  transaction,
  newLogs,
  newItems,
) => {
  const oldTotals = sumByMaterial(transaction.stockTransactionLog);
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

  if (transaction.residentId) {
    const oldPoints = transaction.redemptionTransactionItem.reduce(
      (total, item) => total + item.amount * item.currentValue,
      0,
    );
    const newPoints = newItems.reduce(
      (total, item) => total + item.amount * item.currentValue,
      0,
    );
    const balance = await getResidentProgramBalance(
      transaction.residentId,
      transaction.programId,
    );

    if (balance - oldPoints + newPoints < -0.0001) {
      return "The resident already used these points on a reward.";
    }
  }

  return null;
};

const transactionWithStock = (id, barangayId) => {
  return prisma.redemptionTransaction.findUnique({
    where: { id, program: { barangayId } },
    include: {
      program: { select: { isCashMode: true } },
      redemptionTransactionItem: true,
      stockTransactionLog: true,
    },
  });
};

// Fix the materials or amounts of a transaction. The resident and program stay.
const updateTransaction = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { id } = req.params;
    const { items } = req.body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Add at least one item" });
    }

    if (items.some((item) => !(item.amount > 0))) {
      return res.status(400).json({ error: "Amount must be more than 0" });
    }

    const transaction = await transactionWithStock(id, barangayId);

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    const materials = await Promise.all(
      items.map((i) =>
        prisma.programMaterial.findUnique({
          where: { id: i.programMaterialId, programId: transaction.programId },
          select: {
            pointValue: true,
            cashValue: true,
            materialId: true,
            material: { select: { defaultUnit: true } },
          },
        }),
      ),
    );

    if (materials.some((m) => m === null)) {
      return res.status(404).json({ error: "Program material not found" });
    }

    // a line that was already in the transaction keeps its old rate,
    // only newly added materials use the program's current rate
    const newItems = items.map((item, index) => {
      const oldItem = transaction.redemptionTransactionItem.find(
        (o) => o.programMaterialId === item.programMaterialId,
      );
      const currentRate = transaction.program.isCashMode
        ? materials[index].cashValue
        : materials[index].pointValue;

      return {
        transactionId: id,
        programMaterialId: item.programMaterialId,
        amount: item.amount,
        currentValue: oldItem ? oldItem.currentValue : currentRate,
      };
    });

    // the new rows keep the original date so reports stay on the right day
    const newLogs = items.map((item, index) => ({
      barangayId,
      userId: transaction.residentId,
      redemptionTransactionId: id,
      source: "REDEMPTION",
      transactionType: "IN",
      materialId: materials[index].materialId,
      unit: materials[index].material.defaultUnit === "PIECE" ? "PIECE" : "KG",
      quantity: convertToKg(item.amount, materials[index].material.defaultUnit),
      createdAt: transaction.createdAt,
    }));

    const problem = await findProblemWithChange(
      barangayId,
      transaction,
      newLogs,
      newItems,
    );

    if (problem) {
      return res.status(400).json({ error: problem });
    }

    await prisma.$transaction([
      prisma.stockTransactionLog.deleteMany({
        where: { redemptionTransactionId: id },
      }),
      prisma.redemptionTransactionItem.deleteMany({
        where: { transactionId: id },
      }),
      prisma.redemptionTransactionItem.createMany({ data: newItems }),
      prisma.stockTransactionLog.createMany({ data: newLogs }),
    ]);

    return res.status(200).json({ message: "Transaction updated" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// Remove a transaction, for example when it was given to the wrong resident.
const deleteTransaction = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { id } = req.params;

    const transaction = await transactionWithStock(id, barangayId);

    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    const problem = await findProblemWithChange(
      barangayId,
      transaction,
      [],
      [],
    );

    if (problem) {
      return res.status(400).json({ error: problem });
    }

    await prisma.$transaction([
      prisma.stockTransactionLog.deleteMany({
        where: { redemptionTransactionId: id },
      }),
      prisma.redemptionTransactionItem.deleteMany({
        where: { transactionId: id },
      }),
      prisma.redemptionTransaction.delete({ where: { id } }),
    ]);

    return res.status(200).json({ message: "Transaction deleted" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export {
  createProgram,
  getResidentPrograms,
  getMyPoints,
  getMyHistory,
  getPrograms,
  getProgram,
  createTransaction,
  getTransactions,
  updateProgram,
  getTransaction,
  searchResident,
  updateTransaction,
  deleteTransaction,
};
