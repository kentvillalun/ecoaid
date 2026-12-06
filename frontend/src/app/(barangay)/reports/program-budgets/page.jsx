"use client";

import { ReportPageShell } from "@/components/reports/ReportPageShell";
import { ProgramBudgetsSection } from "@/components/reports/ProgramBudgetsSection";
import { useReportFilters } from "@/components/reports/ReportFiltersContext";

export default function ProgramBudgetsReportPage() {
  const { budgetsDateRange: dateRange, setBudgetsDateRange: setDateRange } =
    useReportFilters();

  return (
    <ReportPageShell
      fileName="Program_Budgets_Report.xlsx"
      exportBody={{
        programBudgets: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        },
      }}
    >
      <ProgramBudgetsSection dateRange={dateRange} setDateRange={setDateRange} />
    </ReportPageShell>
  );
}
