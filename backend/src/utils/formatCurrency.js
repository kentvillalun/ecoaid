// 1234.5 -> "₱1,234.50", for messages the API sends back
export const formatCurrency = (amount) => {
  return `₱${Number(amount ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
