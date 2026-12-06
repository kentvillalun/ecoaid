// "1,250.5 pts": up to 2 decimals, no trailing zeros, like the rest of the app
export const formatPoints = (value) =>
  `${Number(value ?? 0).toLocaleString("en-PH", { maximumFractionDigits: 2 })} pts`;
