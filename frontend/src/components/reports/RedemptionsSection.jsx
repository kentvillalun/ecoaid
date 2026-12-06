"use client";

import { formatQty } from "@/lib/formatQty";
import { useState } from "react";
import { GiftIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MaterialTag } from "@/components/ui/MaterialTag";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { DateRangePicker } from "./DateRangePicker";
import { ProgramFilter } from "./ProgramFilter";
import { ReportStats } from "./ReportStats";
import { formatReportDate } from "@/lib/formatReportDate";
import { formatCurrency } from "@/lib/formatCurrency";
import { formatPoints } from "@/lib/formatPoints";
import { useFetch } from "@/hooks/useFetch";

const REDEMPTION_HEADERS = [
  "Date",
  "Resident",
  "Program",
  "Materials",
  "Quantity",
  "Earned",
  "Collector",
];

// One report can mix points-mode and cash-mode programs, so each row is
// formatted by its own program's mode.
const formatEarned = (value, isCashMode) =>
  isCashMode ? formatCurrency(value) : formatPoints(value);

const formatMaterialAmount = (m) => `${formatQty(m.amount, m.unit)}${m.unit === "PIECE" ? "pcs" : m.unit}`;

// Desktop table: materials and their quantities are two separate columns, so
// each list renders one line per material with matching spacing to stay aligned.
const MaterialsList = ({ materials }) => (
  <div className="flex flex-col gap-1.5">
    {materials?.map((m, idx) => (
      <div key={idx} className="h-5.5 flex items-center">
        <MaterialTag materialName={m.name} type={m.category} textOnly />
      </div>
    ))}
  </div>
);

const QuantityList = ({ materials }) => (
  <div className="flex flex-col gap-1.5">
    {materials?.map((m, idx) => (
      <div
        key={idx}
        className="h-5.5 flex items-center text-xs text-gray-500 tabular-nums lowercase"
      >
        {formatMaterialAmount(m)}
      </div>
    ))}
  </div>
);

// Mobile card: material name on the left, quantity on the right, per line.
const MobileMaterialsList = ({ materials }) => (
  <div className="flex flex-col gap-1.5 w-full">
    {materials?.map((m, idx) => (
      <div key={idx} className="flex items-center justify-between gap-2">
        <MaterialTag materialName={m.name} type={m.category} textOnly />
        <span className="text-xs text-gray-500 tabular-nums lowercase">
          {formatMaterialAmount(m)}
        </span>
      </div>
    ))}
  </div>
);

export const RedemptionsSection = ({ dateRange, setDateRange, programId, setProgramId }) => {
  const [refetchCount, setRefetchCount] = useState(0);

  // a date box is empty for a moment while it is being typed in; don't ask then
  const hasDates = Boolean(dateRange.startDate && dateRange.endDate);

  const { data, isLoading, isError } = useFetch({
    url: hasDates ? `/api/reports?type=redemption&startDate=${dateRange.startDate}&endDate=${dateRange.endDate}${programId ? `&programId=${programId}` : ""}` : "",
    refetchCount,
  });

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const rows = data?.rows ?? [];
  const totals = data?.totals;

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Redemptions"
        subtitle="Materials residents brought to a redemption program and what they earned"
        icon={<GiftIcon className="w-6 stroke-accent" />}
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
          { label: "Transactions", value: totals?.transactions ?? 0 },
          {
            label: "Points earned",
            value: formatPoints(totals?.pointsEarned),
            note: "Points-mode programs",
          },
          {
            label: "Cash paid out",
            value: formatCurrency(totals?.cashPaid),
            note: "Cash-mode programs",
          },
        ]}
      />

      {/* Desktop table */}
      <Card className="hidden md:flex md:flex-col px-8 md:gap-3 md:items-start shadow-none! new-border">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-sm border-collapse text-gray-600">
            <thead className="border-b border-border">
              <tr>
                {REDEMPTION_HEADERS.map((h) => (
                  <th
                    key={h}
                    className={`font-medium p-4 text-nowrap ${h === "Earned" ? "text-right" : "text-start"}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={REDEMPTION_HEADERS.length}>
                    <Spinner className="min-h-auto! p-12!" />
                  </td>
                </tr>
              ) : isError ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={REDEMPTION_HEADERS.length}>
                    <Error
                      handleRefetchCount={handleRefetchCount}
                      text={"Unable to get redemptions report"}
                      subtext={"Unable to get redemptions report. Please try again."}
                    />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={REDEMPTION_HEADERS.length}>
                    <Empty
                      text={"No redemptions yet"}
                      subtext={"No redemption records for this date range."}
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
                    <td className="p-4 text-gray-500 text-nowrap">{row.programName}</td>
                    <td className="p-4">
                      <MaterialsList materials={row.materials} />
                    </td>
                    <td className="p-4">
                      <QuantityList materials={row.materials} />
                    </td>
                    <td className="p-4 text-right font-semibold text-text-primary tabular-nums text-nowrap">
                      {formatEarned(row.earned, row.isCashMode)}
                    </td>
                    <td className="p-4 text-gray-500 text-nowrap">{row.collectorName}</td>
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
            text={"Unable to get redemptions report"}
            subtext={"Unable to get redemptions report. Please try again."}
          />
        ) : rows.length === 0 ? (
          <Empty
            text={"No redemptions yet"}
            subtext={"No redemption records for this date range."}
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
                  {formatEarned(row.earned, row.isCashMode)}
                </p>
              </div>

              <MobileMaterialsList materials={row.materials} />

              <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100 gap-2">
                <p className="text-xs text-gray-500">Collector: {row.collectorName}</p>
                <p className="text-xs text-gray-400 text-nowrap">
                  {formatReportDate(row.date)}
                </p>
              </div>
            </Card>
          ))
        )}
      </div>
    </section>
  );
};
