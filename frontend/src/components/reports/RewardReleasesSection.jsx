"use client";

import { formatQty } from "@/lib/formatQty";
import { useState } from "react";
import { ClipboardDocumentCheckIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { DateRangePicker } from "./DateRangePicker";
import { ProgramFilter } from "./ProgramFilter";
import { ReportStats } from "./ReportStats";
import { formatReportDate } from "@/lib/formatReportDate";
import { formatPoints } from "@/lib/formatPoints";
import { useFetch } from "@/hooks/useFetch";

const RELEASE_HEADERS = [
  "Date",
  "Resident",
  "Beneficiary",
  "Program",
  "Reward",
  "Qty",
  "Points Spent",
  "Released By",
];

const RIGHT_HEADERS = ["Qty", "Points Spent"];

// Only one-time programs name a beneficiary; in a continuous program the
// resident is the one who received it.
const BeneficiaryText = ({ name }) =>
  name ? (
    <span className="text-text-primary">{name}</span>
  ) : (
    <span className="text-gray-400">—</span>
  );

const ReleasedByCell = ({ row }) => (
  <div className="flex flex-col">
    <p className="text-text-primary font-medium">{row.releasedBy}</p>
    <p className="text-xs text-gray-400 capitalize">
      {row.releasedByRole.toLowerCase()}
    </p>
  </div>
);

export const RewardReleasesSection = ({ dateRange, setDateRange, programId, setProgramId }) => {
  const [refetchCount, setRefetchCount] = useState(0);

  // a date box is empty for a moment while it is being typed in; don't ask then
  const hasDates = Boolean(dateRange.startDate && dateRange.endDate);

  const { data, isLoading, isError } = useFetch({
    url: hasDates ? `/api/reports?type=reward-releases&startDate=${dateRange.startDate}&endDate=${dateRange.endDate}${programId ? `&programId=${programId}` : ""}` : "",
    refetchCount,
  });

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const rows = data?.rows ?? [];
  const totals = data?.totals;

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Rewards Released"
        subtitle="Rewards given out, who received them and the points they cost"
        icon={<ClipboardDocumentCheckIcon className="w-6 stroke-accent" />}
        noButton
      />

      <div className="flex flex-row flex-wrap items-end md:items-center justify-between gap-2">
        <DateRangePicker
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          mode={dateRange.mode}
          onChange={setDateRange}
        />
        <ProgramFilter value={programId} onChange={setProgramId} />
      </div>

      <ReportStats
        isLoading={isLoading}
        isError={isError}
        stats={[
          { label: "Releases", value: totals?.releases ?? 0 },
          { label: "Items released", value: formatQty(totals?.itemsReleased, "pcs") },
          { label: "Points spent", value: formatPoints(totals?.pointsSpent) },
          {
            label: "Unspent points",
            value: formatPoints(totals?.unspentPoints),
            note: "Still held by residents today",
          },
        ]}
      />

      {/* Desktop table */}
      <Card className="hidden md:flex md:flex-col px-8 md:gap-3 md:items-start shadow-none! new-border">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-sm border-collapse text-gray-600">
            <thead className="border-b border-border">
              <tr>
                {RELEASE_HEADERS.map((h) => (
                  <th
                    key={h}
                    className={`font-medium p-4 text-nowrap ${RIGHT_HEADERS.includes(h) ? "text-right" : "text-start"}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={RELEASE_HEADERS.length}>
                    <Spinner className="min-h-auto! p-12!" />
                  </td>
                </tr>
              ) : isError ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={RELEASE_HEADERS.length}>
                    <Error
                      handleRefetchCount={handleRefetchCount}
                      text={"Unable to get rewards released report"}
                      subtext={"Unable to get rewards released report. Please try again."}
                    />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={RELEASE_HEADERS.length}>
                    <Empty
                      text={"No rewards released yet"}
                      subtext={"No reward releases for this date range."}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((row, i) => (
                  <tr key={i} className="hover:bg-bg transition-all duration-150">
                    <td className="p-4 text-nowrap text-gray-400 text-xs">
                      {formatReportDate(row.date)}
                    </td>
                    <td className="p-4 font-medium text-text-primary text-nowrap">
                      {row.residentName}
                    </td>
                    <td className="p-4 text-nowrap">
                      <BeneficiaryText name={row.beneficiaryName} />
                    </td>
                    <td className="p-4 text-gray-500 text-nowrap">{row.programName}</td>
                    <td className="p-4 text-text-primary text-nowrap">{row.rewardName}</td>
                    <td className="p-4 text-right tabular-nums">
                      {formatQty(row.quantity, "pcs")}
                    </td>
                    <td className="p-4 text-right font-semibold text-text-primary tabular-nums text-nowrap">
                      {formatPoints(row.pointsSpent)}
                    </td>
                    <td className="p-4 text-nowrap">
                      <ReleasedByCell row={row} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobile cards */}
      <div className="flex md:hidden flex-col gap-2">
        {isLoading ? (
          <Card className="shadow-none! new-border flex-col! items-start! gap-3">
            <Spinner className="min-h-auto! p-8! w-full" />
          </Card>
        ) : isError ? (
          <Error
            handleRefetchCount={handleRefetchCount}
            text={"Unable to get rewards released report"}
            subtext={"Unable to get rewards released report. Please try again."}
          />
        ) : rows.length === 0 ? (
          <Empty
            text={"No rewards released yet"}
            subtext={"No reward releases for this date range."}
          />
        ) : (
          rows.map((row, i) => (
            <Card
              key={i}
              className="shadow-none! new-border flex-col! items-start! gap-3"
            >
              <div className="flex flex-row items-start justify-between w-full gap-2">
                <div className="flex flex-col">
                  <p className="text-sm font-semibold text-text-primary">
                    {row.residentName}
                  </p>
                  <p className="text-xs text-gray-500">{row.programName}</p>
                </div>
                <p className="text-sm font-bold text-text-primary tabular-nums text-nowrap">
                  {formatPoints(row.pointsSpent)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 w-full">
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Reward</p>
                  <p className="text-sm text-text-primary">
                    {formatQty(row.quantity, "pcs")}× {row.rewardName}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Beneficiary</p>
                  <p className="text-sm">
                    <BeneficiaryText name={row.beneficiaryName} />
                  </p>
                </div>
              </div>

              <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100 text-sm">
                <ReleasedByCell row={row} />
                <p className="text-xs text-gray-400">{formatReportDate(row.date)}</p>
              </div>
            </Card>
          ))
        )}
      </div>
    </section>
  );
};
