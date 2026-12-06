// Report tables show a date only (no time) — the reporting grain is always
// "which day". The backend sends each date as its Manila day ("2026-12-07"),
// so it is shown as that calendar day in any browser timezone.
export const formatReportDate = (dateString) => {
  const isDayOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateString);

  return new Date(isDayOnly ? `${dateString}T00:00:00Z` : dateString).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: isDayOnly ? "UTC" : "Asia/Manila",
    },
  );
};
