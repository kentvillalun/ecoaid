import { prisma } from "../config/db.js";
import { isValidLogoUrl } from "../utils/logoUrl.js";
import { cleanText } from "../utils/cleanInput.js";

const getTheme = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const theme = await prisma.barangay.findUnique({
      where: { id: barangayId },
      select: {
        themeAccent: true,
        name: true,
        logoUrl: true,
        hasCollectionRequests: true,
        hasRedemptionManagement: true,
        hasRewardInventory: true,
        hasLeaderboard: true,
      },
    });

    return res.status(200).json({
      message: "Fetch barangay theme successful",
      theme: {
        themeAccent: theme.themeAccent,
      },
      barangay: {
        name: theme.name,
        logoUrl: theme.logoUrl,
      },
      modules: {
        hasCollectionRequests: theme.hasCollectionRequests,
        hasRedemptionManagement: theme.hasRedemptionManagement,
        hasRewardInventory: theme.hasRewardInventory,
        hasLeaderboard: theme.hasLeaderboard,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const updateTheme = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { themeAccent } = req.body ?? {};

    const themes = [
      "FOREST_GREEN",
      "OCEAN_TEAL",
      "SUNRISE_ORANGE",
      "ROYAL_PURPLE",
      "DEEP_MAROON",
      "EARTH_BROWN",
      "SUNFLOWER_GOLD",
    ];

    if (!themes.includes(themeAccent)) {
      return res.status(400).json({ error: "Invalid theme" });
    }

    await prisma.barangay.update({
      where: { id: barangayId },
      data: {
        themeAccent,
      },
    });

    return res.status(200).json({ message: "Theme updated successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const updateLogo = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { logoUrl } = req.body ?? {};

    if (!isValidLogoUrl(logoUrl)) {
      return res.status(400).json({ error: "Invalid logo link" });
    }

    await prisma.barangay.update({
      where: { id: barangayId },
      data: { logoUrl },
    });

    return res.status(200).json({ message: "Logo updated successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const addMaterial = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { categoryId, defaultUnit } = req.body ?? {};
    const name = cleanText(req.body?.name);

    if (!name || !categoryId || !defaultUnit) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const isExist = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!isExist) {
      return res.status(400).json({ error: "Invalid category " });
    }

    const material = await prisma.material.create({
      data: {
        name,
        categoryId,
        barangayId,
        defaultUnit,
      },
    });

    return res.status(201).json({ message: "Material added", material });
  } catch (error) {
    if (error.code === "P2002") {
      return res
        .status(409)
        .json({ error: "A material with this name already exists" });
    }
    return res.status(500).json({ error: error.message });
  }
};

// The materials page needs more than the pickers do: whether a material can
// still be deleted (nothing was ever recorded against it), where it is still
// listed, and, with includeRetired, the retired ones too.
const getMaterialsForSettings = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const includeRetired = req.query.includeRetired === "true";

    const where = { barangayId };
    if (!includeRetired) where.isActive = true;

    const materials = await prisma.material.findMany({
      where,
      select: {
        id: true,
        name: true,
        defaultUnit: true,
        isActive: true,
        category: { select: { name: true } },
        programMaterial: {
          select: { program: { select: { isActive: true } } },
        },
        _count: {
          select: {
            pickupRequest: true,
            collectionItem: true,
            programMaterial: true,
            manualIntakeItems: true,
            stockTransactionLog: true,
            junkshopPriceItems: true,
            junkshopSaleItems: true,
            leaderboardAwardMaterials: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const result = materials.map((m) => {
      const { _count: usage } = m;

      return {
        id: m.id,
        name: m.name,
        defaultUnit: m.defaultUnit,
        isActive: m.isActive,
        category: m.category,
        // price list rows are not history, so they do not stop a delete
        canDelete:
          usage.pickupRequest === 0 &&
          usage.collectionItem === 0 &&
          usage.programMaterial === 0 &&
          usage.manualIntakeItems === 0 &&
          usage.stockTransactionLog === 0 &&
          usage.junkshopSaleItems === 0 &&
          usage.leaderboardAwardMaterials === 0,
        activePrograms: m.programMaterial.filter((pm) => pm.program.isActive)
          .length,
        priceLists: usage.junkshopPriceItems,
      };
    });

    return res
      .status(200)
      .json({ message: "Fetch materials successful", materials: result });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// A unit is the source of truth for every record saved with a material, so it
// is never edited. A wrong material is retired and added again. Retiring hides
// it from every picker and keeps its history. The name is freed so the
// corrected material can be added with the same name.
const retireMaterial = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { id } = req.params;

    const material = await prisma.material.findUnique({
      where: { id, barangayId },
      select: { id: true, name: true, isActive: true },
    });

    if (!material) {
      return res.status(404).json({ error: "Material not found" });
    }

    if (!material.isActive) {
      return res.status(409).json({ error: "Material is already retired" });
    }

    const stock = await prisma.stockTransactionLog.groupBy({
      where: { barangayId, materialId: id },
      by: ["transactionType"],
      _sum: { quantity: true },
    });

    const inQty =
      stock.find((s) => s.transactionType === "IN")?._sum?.quantity ?? 0;
    const outQty =
      stock.find((s) => s.transactionType === "OUT")?._sum?.quantity ?? 0;

    if (inQty - outQty > 0.0001) {
      return res.status(422).json({
        error:
          "This material still has stock. Sell it or stock it out first, then retire it.",
      });
    }

    const baseName = `${material.name} (retired)`;
    let retiredName = baseName;
    let number = 2;

    while (
      await prisma.material.findFirst({
        where: { barangayId, name: retiredName },
        select: { id: true },
      })
    ) {
      retiredName = `${baseName} ${number}`;
      number += 1;
    }

    await prisma.material.update({
      where: { id, barangayId },
      data: { isActive: false, name: retiredName },
    });

    return res.status(200).json({ message: "Material retired" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// Only a material nothing was ever recorded against can be deleted. Its price
// list rows go with it, they are not history.
const deleteMaterial = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { id } = req.params;

    const material = await prisma.material.findUnique({
      where: { id, barangayId },
      select: {
        id: true,
        _count: {
          select: {
            pickupRequest: true,
            collectionItem: true,
            programMaterial: true,
            manualIntakeItems: true,
            stockTransactionLog: true,
            junkshopSaleItems: true,
            leaderboardAwardMaterials: true,
          },
        },
      },
    });

    if (!material) {
      return res.status(404).json({ error: "Material not found" });
    }

    const isUsed = Object.values(material._count).some((count) => count > 0);

    if (isUsed) {
      return res.status(422).json({
        error:
          "This material already has records, so it can't be deleted. Retire it instead.",
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.junkshopPriceItem.deleteMany({ where: { materialId: id } });
      await tx.material.delete({ where: { id, barangayId } });
    });

    return res.status(200).json({ message: "Material deleted" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export { getTheme, updateTheme, updateLogo, addMaterial, getMaterialsForSettings, retireMaterial, deleteMaterial };
