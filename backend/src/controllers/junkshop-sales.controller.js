import { prisma } from "../config/db.js";
import { formatFullName } from "../utils/formatFullName.js";
import { cleanParagraph, cleanText } from "../utils/cleanInput.js";
import { convertToKg } from "../utils/covertToKg.js";
import { getFundBalance } from "../utils/fundBalance.js";
import { formatCurrency } from "../utils/formatCurrency.js";

const recordSale = async (req, res) => {
  try {
    const { junkshopId, items } = req.body ?? {};
    const { id, barangayId, role } = req.user;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        firstName: true,
        middleName: true,
        lastName: true,
      },
    });

    const current = await prisma.junkshopPriceItem.findMany({
      where: {
        junkshopId,
        materialId: { in: items.map((item) => item.materialId) },
      },
      select: {
        materialId: true,
        price: true,
        unit: true,
      },
    });

    const missingItems = items.filter((item) => {
      return !current.some((c) => c.materialId === item.materialId);
    });

    if (missingItems.length > 0) {
      return res.status(400).json({
        error: "Items are missing",
        missingMaterials: missingItems.map(
          (item) => `This material with this ${item.materialId} does not exist`,
        ),
      });
    }

    const saleItems = items.map((item) => {
      const matchedPrice = current.find(
        (c) => c.materialId === item.materialId,
      );

      return {
        materialId: item.materialId,
        quantity: item.quantity,
        cost: matchedPrice.price,
        unit: matchedPrice.unit,
      };
    });

    const stockSummary = await prisma.stockTransactionLog.groupBy({
      where: {
        barangayId,
        materialId: { in: items.map((item) => item.materialId) },
      },
      by: ["materialId", "transactionType"],
      _sum: { quantity: true },
    });

    const insufficientItems = saleItems.filter((item) => {
      const inQty =
        stockSummary.find(
          (s) => s.materialId === item.materialId && s.transactionType === "IN",
        )?._sum?.quantity ?? 0;
      const outQty =
        stockSummary.find(
          (s) => s.materialId === item.materialId && s.transactionType === "OUT",
        )?._sum?.quantity ?? 0;
      const currentBalance = inQty - outQty;

      return convertToKg(item.quantity, item.unit) > currentBalance;
    });

    if (insufficientItems.length > 0) {
      return res.status(400).json({
        error: "Current balance is not enough for deduction",
        insufficientMaterials: insufficientItems.map((item) => item.materialId),
      });
    }

    await prisma.$transaction(async (tx) => {
      const sale = await tx.junkshopSale.create({
        data: {
          junkshopId,
          userId: id,
          performedBy: formatFullName(user),
          performedByRole: role,
          saleItems: {
            createMany: {
              data: saleItems.map((item) => ({
                materialId: item.materialId,
                quantity: item.quantity,
                cost: item.cost,
                unit: item.unit,
              })),
            },
          },
        },
      });

      const transactionLog = await tx.stockTransactionLog.createMany({
        data: items.map((item) => ({
          barangayId,
          junkshopSalesId: sale.id,
          performedBy: formatFullName(user),
          source: "JUNKSHOP_SALES",
          transactionType: "OUT",
          materialId: item.materialId,
          quantity: convertToKg(item.quantity, item.unit),
          unit: item.unit === "PIECE" ? "PIECE" : "KG",
        })),
      });
    });

    return res.status(200).json({ message: "Sale created successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// Void a sale made by mistake. The sale stays in history, marked voided, and
// its stock out rows are removed so the stock goes back.
const voidSale = async (req, res) => {
  try {
    const { id: saleId } = req.params;
    const { reason } = req.body ?? {};
    const { id, barangayId } = req.user;

    const trimmedReason =
      typeof reason === "string" ? cleanParagraph(reason) : "";
    if (!trimmedReason) {
      return res.status(422).json({ error: "A reason is required" });
    }

    const sale = await prisma.junkshopSale.findUnique({
      where: { id: saleId, junkshop: { barangayId } },
      select: {
        voidedAt: true,
        saleItems: { select: { cost: true, quantity: true } },
      },
    });

    if (!sale) {
      return res.status(404).json({ error: "Sale not found" });
    }

    if (sale.voidedAt) {
      return res.status(409).json({ error: "This sale is already voided" });
    }

    // taking this income away can't leave the fund below zero
    const saleTotal = sale.saleItems.reduce(
      (total, item) => total + item.cost * item.quantity,
      0,
    );
    const fundBalance = await getFundBalance(barangayId);
    if (fundBalance - saleTotal < -0.005) {
      return res.status(422).json({
        error: `Can't void this sale. ${formatCurrency(saleTotal)} of it was already spent, and the fund balance is ${formatCurrency(Math.max(fundBalance, 0))}.`,
      });
    }

    const user = await prisma.user.findUnique({
      where: { id, barangayId },
      select: { firstName: true, middleName: true, lastName: true },
    });

    await prisma.$transaction(async (tx) => {
      await tx.junkshopSale.update({
        where: { id: saleId },
        data: {
          voidedAt: new Date(),
          voidedBy: formatFullName(user),
          voidReason: trimmedReason,
        },
      });

      await tx.stockTransactionLog.deleteMany({
        where: { junkshopSalesId: saleId, barangayId },
      });
    });

    return res.status(200).json({ message: "Sale voided successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getJunkshopSales = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const sales = await prisma.junkshopSale.findMany({
      where: {
        junkshop: {
          barangayId,
        },
      },
      select: {
        id: true,
        junkshop: {
          select: {
            id: true,
            name: true,
          },
        },
        performedBy: true,
        performedByRole: true,
        createdAt: true,
        voidedAt: true,
        voidedBy: true,
        voidReason: true,
        saleItems: {
          select: {
            id: true,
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
            cost: true,
            unit: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    const enrichedSales = sales.map((sale) => {
      const totalAmount = sale.saleItems.reduce((accumulator, currentItem) => {
        return accumulator + currentItem.cost * currentItem.quantity;
      }, 0);

      return { ...sale, totalAmount };
    });

    return res
      .status(200)
      .json({ message: "Fetching sale history successful", enrichedSales });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getJunkshopWithPrices = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const junkshops = await prisma.junkshop.findMany({
      where: {
        barangayId,
      },
      select: {
        id: true,
        name: true,
        isAvailable: true,
        priceItems: {
          select: {
            material: {
              select: {
                id: true,
                name: true,
                category: {
                  select: {
                    name: true,
                  },
                },
              },
            },
            price: true,
            unit: true,
          },
        },
      },
    });

    return res
      .status(200)
      .json({ message: "Fetching junkshop with prices success", junkshops });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const addJunkshop = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { description, location, priceItems } = req.body ?? {};
    const name = cleanText(req.body?.name);

    if (!name) return res.status(400).json({ error: "Name is required" });

    await prisma.junkshop.create({
      data: {
        barangayId,
        name,
        description: cleanParagraph(description) || null,
        location: cleanText(location) || null,
        priceItems: {
          createMany: {
            data: priceItems.map((item) => ({
              materialId: item.materialId,
              price: item.price,
              unit: item.unit,
            })),
          },
        },
      },
    });

    return res
      .status(201)
      .json({ message: "Successfully created a junkshop record" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const updateJunkshop = async (req, res) => {
  try {
    const { junkshopId } = req.params;
    const { barangayId } = req.user;
    const { name, description, location, isAvailable, priceItems } =
      req.body ?? {};

    if (!name?.trim()) {
      return res.status(400).json({ error: "Junkshop name is required" });
    }

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({ error: "Missing availability" });
    }

    const validUnits = ["KG", "GRAMS", "LBS", "PIECE"];

    if (
      !Array.isArray(priceItems) ||
      priceItems.length === 0 ||
      priceItems.some(
        (item) =>
          !item.materialId ||
          !(item.price > 0) ||
          !validUnits.includes(item.unit),
      )
    ) {
      return res.status(400).json({
        error: "Every price item needs a material, a price above 0 and a unit",
      });
    }

    const materialIds = priceItems.map((item) => item.materialId);

    if (new Set(materialIds).size !== materialIds.length) {
      return res
        .status(400)
        .json({ error: "A material can only be listed once" });
    }

    const junkshop = await prisma.junkshop.findUnique({
      where: { id: junkshopId, barangayId },
      select: { id: true },
    });

    if (!junkshop) {
      return res.status(404).json({ error: "Junkshop do not exist" });
    }

    const ownMaterials = await prisma.material.count({
      where: { id: { in: materialIds }, barangayId },
    });

    if (ownMaterials !== materialIds.length) {
      return res.status(400).json({ error: "Invalid material" });
    }

    await prisma.$transaction(async (tx) => {
      await tx.junkshop.update({
        where: { id: junkshopId, barangayId },
        data: {
          name: cleanText(name),
          description: cleanParagraph(description) || null,
          location: cleanText(location) || null,
          isAvailable,
        },
      });

      // past sales keep their own cost, so the price list can be changed freely
      await tx.junkshopPriceItem.deleteMany({
        where: { junkshopId, materialId: { notIn: materialIds } },
      });

      for (const item of priceItems) {
        await tx.junkshopPriceItem.upsert({
          where: {
            junkshopId_materialId: { junkshopId, materialId: item.materialId },
          },
          update: { price: item.price, unit: item.unit },
          create: {
            junkshopId,
            materialId: item.materialId,
            price: item.price,
            unit: item.unit,
          },
        });
      }
    });

    return res.status(200).json({ message: "Junkshop updated" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getJunkshopDetails = async (req, res) => {
  try {
    const { junkshopId } = req.params;
    const { barangayId } = req.user;

    const junkshop = await prisma.junkshop.findUnique({
      where: { id: junkshopId, barangayId },
      select: {
        name: true,
        description: true,
        location: true,
        isAvailable: true,
        createdAt: true,
        priceItems: {
          select: {
            id: true,
            material: {
              select: {
                id: true,
                name: true,
                category: {
                  select: {
                    name: true,
                  },
                },
              },
            },
            unit: true,
            price: true,
          },
        },
      },
    });

    if (!junkshop) {
      return res.status(404).json({ error: "Junkshop do not exist" });
    }

    return res
      .status(200)
      .json({ message: "Fetching junkshop details successful", junkshop });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getJunkshops = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const junkshops = await prisma.junkshop.findMany({
      where: { barangayId },
      select: {
        id: true,
        name: true,
        location: true,
        isAvailable: true,
      },
    });

    return res.status(200).json({ message: "Fetching junkshops successful", junkshops });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export {
  recordSale,
  voidSale,
  getJunkshopSales,
  getJunkshopWithPrices,
  addJunkshop,
  updateJunkshop,
  getJunkshopDetails,
  getJunkshops
};
