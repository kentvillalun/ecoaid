import { prisma } from "../config/db.js";
import { formatFullName } from "../utils/formatFullName.js";
import { getFundBalance } from "../utils/fundBalance.js";
import { formatCurrency } from "../utils/formatCurrency.js";
import { cleanParagraph, cleanText } from "../utils/cleanInput.js";

const addExpense = async (req, res) => {
  try {
    const { role, barangayId, id } = req.user;
    const { programId, amount } = req.body ?? {};
    const description = cleanParagraph(req.body?.description);
    const name = cleanText(req.body?.name);

    if (!programId || !amount || !description || !name) {
      return res.status(404).json({ error: "Required fields are missing" });
    }

    // the fund can't go below zero, money that was never earned can't be spent
    const fundBalance = await getFundBalance(barangayId);
    if (amount > fundBalance + 0.005) {
      return res.status(422).json({
        error: `Not enough funds. The fund balance is ${formatCurrency(Math.max(fundBalance, 0))}.`,
      });
    }

    const user = await prisma.user.findUnique({
      where: { id, barangayId },
      select: {
        firstName: true,
        middleName: true,
        lastName: true,
      },
    });

    await prisma.programExpense.create({
      data: {
        userId: id,
        programId,
        barangayId,
        name,
        amount,
        description,
        performedBy: formatFullName(user),
        performedByRole: role,
      },
    });

    return res.status(201).json({ message: "Expense successfully added" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// Void an expense added by mistake. It stays in history, marked voided, and
// no longer counts against the program funds.
const voidExpense = async (req, res) => {
  try {
    const { id: expenseId } = req.params;
    const { reason } = req.body ?? {};
    const { id, barangayId } = req.user;

    const trimmedReason =
      typeof reason === "string" ? cleanParagraph(reason) : "";
    if (!trimmedReason) {
      return res.status(422).json({ error: "A reason is required" });
    }

    const expense = await prisma.programExpense.findUnique({
      where: { id: expenseId, barangayId },
      select: { voidedAt: true },
    });

    if (!expense) {
      return res.status(404).json({ error: "Expense not found" });
    }

    if (expense.voidedAt) {
      return res.status(409).json({ error: "This expense is already voided" });
    }

    const user = await prisma.user.findUnique({
      where: { id, barangayId },
      select: { firstName: true, middleName: true, lastName: true },
    });

    await prisma.programExpense.update({
      where: { id: expenseId, barangayId },
      data: {
        voidedAt: new Date(),
        voidedBy: formatFullName(user),
        voidReason: trimmedReason,
      },
    });

    return res.status(200).json({ message: "Expense voided successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getExpenses = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const expenses = await prisma.programExpense.findMany({
      where: { barangayId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        program: {
          select: {
            name: true,
          },
        },
        name: true,
        amount: true,
        description: true,
        performedBy: true,
        performedByRole: true,
        voidedAt: true,
        voidedBy: true,
        voidReason: true,
      },
    });

    return res
      .status(200)
      .json({ message: "Fetching expeses successful", expenses });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getProgramFundSummary = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const totalExpenses = await prisma.programExpense.aggregate({
      where: { barangayId, voidedAt: null },
      _sum: { amount: true },
    });

    const sales = await prisma.junkshopSaleItem.findMany({
      where: {
        junkshopSale: {
          voidedAt: null,
          junkshop: {
            barangayId,
          },
        },
      },
      select: {
        cost: true,
        quantity: true,
      },
    });

    const totalIncome = sales.reduce((total, current) => {
      return total + current.cost * current.quantity;
    }, 0);

    const program = await prisma.program.findMany({
      where: { barangayId },
      select: {
        id: true,
        name: true,
        allotedBudget: true,
        expenses: {
          where: { voidedAt: null },
          select: {
            amount: true,
          },
        },
      },
    });

    const programBreakdown = program.map((p) => {
      const totalSpent = p.expenses.reduce((total, current) => {
        return total + current.amount;
      }, 0);

      return {
        id: p.id,
        name: p.name,
        allotedBudget: p.allotedBudget,
        totalSpent,
        remaining: p.allotedBudget - totalSpent,
      };
    });

    return res.status(200).json({
      message: "Fetch program fund summary success",
      totalExpenses: totalExpenses._sum.amount ?? 0,
      totalIncome,
      programBreakdown,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getTransactionLogs = async (req, res) => {
  try {
    const { barangayId } = req.user;

    const expenses = await prisma.programExpense.findMany({
      where: { barangayId },
      select: {
        id: true,
        name: true,
        description: true,
        program: {
          select: {
            name: true,
          },
        },
        amount: true,
        performedBy: true,
        performedByRole: true,
        createdAt: true,
        voidedAt: true,
        voidedBy: true,
        voidReason: true,
      },
      orderBy: {
        createdAt: "desc"
      }
    });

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
            name: true,
          },
        },
        saleItems: {
          select: {
            quantity: true,
            cost: true,
          },
        },
        performedBy: true,
        performedByRole: true,
        createdAt: true,
        voidedAt: true,
        voidedBy: true,
        voidReason: true,
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    const transactions = [
      ...expenses.map((e) => ({ ...e, type: "expense" })),
      ...sales.map((s) => {
        const { saleItems, ...rest } = s;
        return {
          ...rest,
          type: "income",
          name: "Junkshop Sale",
          totalAmount: s.saleItems.reduce((total, current) => {
            return total + current.cost * current.quantity;
          }, 0),
        };
      }),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res
      .status(200)
      .json({ message: "Fetch transaction logs successful", transactions });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export { addExpense, voidExpense, getExpenses, getProgramFundSummary, getTransactionLogs };
