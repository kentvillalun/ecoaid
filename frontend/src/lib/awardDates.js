// Award dates are Manila days as "YYYY-MM-DD" text.

export const manilaToday = () =>
  new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);

// The last day of an award that starts on `start`. 1 week is 7 days; a month
// preset ends the day before the same date that many months later, or on the
// last day of that month when it has no such date (Jan 31 gives Feb 28).
export const getEndDate = (start, duration) => {
  const date = new Date(`${start}T00:00:00Z`);

  if (duration === "week") {
    date.setUTCDate(date.getUTCDate() + 6);
  } else {
    const day = date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth() + (duration === "month" ? 1 : 3), 1);

    const lastDay = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
    ).getUTCDate();

    date.setUTCDate(day > lastDay ? lastDay : day - 1);
  }

  return date.toISOString().slice(0, 10);
};
