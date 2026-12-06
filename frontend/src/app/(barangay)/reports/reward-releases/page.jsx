"use client";

import { ReportPageShell } from "@/components/reports/ReportPageShell";
import { RewardReleasesSection } from "@/components/reports/RewardReleasesSection";
import { useReportFilters } from "@/components/reports/ReportFiltersContext";

export default function RewardReleasesReportPage() {
  const {
    releasesDateRange: dateRange,
    setReleasesDateRange: setDateRange,
    releasesProgramId: programId,
    setReleasesProgramId: setProgramId,
  } = useReportFilters();

  return (
    <ReportPageShell
      fileName="Rewards_Released_Report.xlsx"
      exportBody={{
        rewardReleases: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          programId,
        },
      }}
    >
      <RewardReleasesSection
        dateRange={dateRange}
        setDateRange={setDateRange}
        programId={programId}
        setProgramId={setProgramId}
      />
    </ReportPageShell>
  );
}
