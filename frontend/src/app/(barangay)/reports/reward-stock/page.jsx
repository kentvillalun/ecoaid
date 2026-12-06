"use client";

import { ReportPageShell } from "@/components/reports/ReportPageShell";
import { RewardStockSection } from "@/components/reports/RewardStockSection";
import { useReportFilters } from "@/components/reports/ReportFiltersContext";

export default function RewardStockReportPage() {
  const { stockProgramId: programId, setStockProgramId: setProgramId } =
    useReportFilters();

  return (
    <ReportPageShell
      fileName="Reward_Stock_Report.xlsx"
      exportBody={{ rewardStock: { programId } }}
    >
      <RewardStockSection programId={programId} setProgramId={setProgramId} />
    </ReportPageShell>
  );
}
