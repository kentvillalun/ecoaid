"use client";

import { formatQty } from "@/lib/formatQty";
import { useState } from "react";
import { ArchiveBoxIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { ProgramFilter } from "./ProgramFilter";
import { ReportStats } from "./ReportStats";
import { formatPoints } from "@/lib/formatPoints";
import { useFetch } from "@/hooks/useFetch";

const STOCK_HEADERS = [
  "Reward",
  "Program",
  "Category",
  "Point Cost",
  "Added",
  "Released",
  "Available",
];

const RIGHT_HEADERS = ["Point Cost", "Added", "Released", "Available"];

const categoryLabel = (category) => category.replaceAll("_", " ");

// No date range: this is the reward stock as it is right now.
export const RewardStockSection = ({ programId, setProgramId }) => {
  const [refetchCount, setRefetchCount] = useState(0);

  const { data, isLoading, isError } = useFetch({
    url: `/api/reports?type=reward-stock${programId ? `&programId=${programId}` : ""}`,
    refetchCount,
  });

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const rows = data?.rows ?? [];
  const totals = data?.totals;

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Reward Stock"
        subtitle="Reward items as of today: how many were added, released and are left"
        icon={<ArchiveBoxIcon className="w-6 stroke-accent" />}
        noButton
      />

      <div className="flex flex-row justify-end">
        <ProgramFilter value={programId} onChange={setProgramId} />
      </div>

      <ReportStats
        isLoading={isLoading}
        isError={isError}
        stats={[
          { label: "Reward items", value: totals?.items ?? 0 },
          { label: "Added", value: formatQty(totals?.quantity, "pcs") },
          { label: "Released", value: formatQty(totals?.released, "pcs") },
          { label: "Available", value: formatQty(totals?.available, "pcs") },
        ]}
      />

      {/* Desktop table */}
      <Card className="hidden md:flex md:flex-col px-8 md:gap-3 md:items-start shadow-none! new-border">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-sm border-collapse text-gray-600">
            <thead className="border-b border-border">
              <tr>
                {STOCK_HEADERS.map((h) => (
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
                  <td className="text-center" colSpan={STOCK_HEADERS.length}>
                    <Spinner className="min-h-auto! p-12!" />
                  </td>
                </tr>
              ) : isError ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={STOCK_HEADERS.length}>
                    <Error
                      handleRefetchCount={handleRefetchCount}
                      text={"Unable to get reward stock report"}
                      subtext={"Unable to get reward stock report. Please try again."}
                    />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={STOCK_HEADERS.length}>
                    <Empty
                      text={"No reward items yet"}
                      subtext={"No reward items have been added."}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((row, i) => (
                  <tr key={i} className="hover:bg-bg transition-all duration-150">
                    <td className="p-4 font-medium text-text-primary text-nowrap">
                      {row.rewardName}
                    </td>
                    <td className="p-4 text-gray-500 text-nowrap">{row.programName}</td>
                    <td className="p-4">
                      <Badge
                        label={categoryLabel(row.category)}
                        color="bg-gray-100 text-gray-600"
                      />
                    </td>
                    <td className="p-4 text-right tabular-nums text-nowrap">
                      {formatPoints(row.pointCost)}
                    </td>
                    <td className="p-4 text-right tabular-nums">
                      {formatQty(row.quantity, "pcs")}
                    </td>
                    <td className="p-4 text-right tabular-nums">
                      {formatQty(row.released, "pcs")}
                    </td>
                    <td className="p-4 text-right font-bold text-text-primary tabular-nums">
                      {formatQty(row.available, "pcs")}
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
            text={"Unable to get reward stock report"}
            subtext={"Unable to get reward stock report. Please try again."}
          />
        ) : rows.length === 0 ? (
          <Empty
            text={"No reward items yet"}
            subtext={"No reward items have been added."}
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
                    {row.rewardName}
                  </p>
                  <p className="text-xs text-gray-500">{row.programName}</p>
                </div>
                <Badge
                  label={categoryLabel(row.category)}
                  color="bg-gray-100 text-gray-600"
                />
              </div>
              <div className="grid grid-cols-4 gap-2 w-full pt-2 border-t border-gray-100">
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Cost</p>
                  <p className="text-sm text-text-primary tabular-nums">
                    {formatPoints(row.pointCost)}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Added</p>
                  <p className="text-sm text-text-primary tabular-nums">
                    {formatQty(row.quantity, "pcs")}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Released</p>
                  <p className="text-sm text-text-primary tabular-nums">
                    {formatQty(row.released, "pcs")}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Available</p>
                  <p className="text-sm font-bold text-text-primary tabular-nums">
                    {formatQty(row.available, "pcs")}
                  </p>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </section>
  );
};
