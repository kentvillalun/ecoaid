import { prisma } from "../config/db.js";

// The money the barangay has right now: junkshop sales minus program
// expenses. Voided sales and expenses don't count.
export const getFundBalance = async (barangayId) => {
  const sales = await prisma.junkshopSaleItem.findMany({
    where: { junkshopSale: { voidedAt: null, junkshop: { barangayId } } },
    select: { cost: true, quantity: true },
  });

  const expenses = await prisma.programExpense.aggregate({
    where: { barangayId, voidedAt: null },
    _sum: { amount: true },
  });

  const income = sales.reduce((total, item) => total + item.cost * item.quantity, 0);

  return income - (expenses._sum.amount ?? 0);
};
