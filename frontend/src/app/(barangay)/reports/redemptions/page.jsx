"use client";

import { ReportPageShell } from "@/components/reports/ReportPageShell";
import { RedemptionsSection } from "@/components/reports/RedemptionsSection";
import { useReportFilters } from "@/components/reports/ReportFiltersContext";

export default function RedemptionsReportPage() {
  const {
    redemptionDateRange: dateRange,
    setRedemptionDateRange: setDateRange,
    redemptionProgramId: programId,
    setRedemptionProgramId: setProgramId,
  } = useReportFilters();

  return (
    <ReportPageShell
      fileName="Redemptions_Report.xlsx"
      exportBody={{
        redemption: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          programId,
        },
      }}
    >
      <RedemptionsSection
        dateRange={dateRange}
        setDateRange={setDateRange}
        programId={programId}
        setProgramId={setProgramId}
      />
    </ReportPageShell>
  );
}
