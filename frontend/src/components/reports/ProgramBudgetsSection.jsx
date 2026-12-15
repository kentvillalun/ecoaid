"use client";

import { useState } from "react";
import { CalculatorIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { DateRangePicker } from "./DateRangePicker";
import { ReportStats } from "./ReportStats";
import { formatCurrency } from "@/lib/formatCurrency";
import { useFetch } from "@/hooks/useFetch";

const BUDGET_HEADERS = [
  "Program",
  "Status",
  "Budget",
  "Spent This Period",
  "Spent To Date",
  "Remaining",
];

const MONEY_HEADERS = ["Budget", "Spent This Period", "Spent To Date", "Remaining"];

const StatusBadge = ({ isActive }) => (
  <Badge
    label={isActive ? "Active" : "Inactive"}
    color={isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}
  />
);

// Only "spent this period" follows the date range. The budget is for the
// whole program, so spent to date and remaining count every expense up to now.
export const ProgramBudgetsSection = ({ dateRange, setDateRange }) => {
  const [refetchCount, setRefetchCount] = useState(0);

  // a date box is empty for a moment while it is being typed in; don't ask then
  const hasDates = Boolean(dateRange.startDate && dateRange.endDate);

  const { data, isLoading, isError } = useFetch({
    url: hasDates ? `/api/reports?type=program-budgets&startDate=${dateRange.startDate}&endDate=${dateRange.endDate}` : "",
    refetchCount,
  });

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const rows = data?.rows ?? [];
  const totals = data?.totals;

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Program Budgets"
        subtitle="Each program's allotted budget, what was spent and what is left"
        icon={<CalculatorIcon className="w-6 stroke-accent" />}
        noButton
      />

      <DateRangePicker
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
        mode={dateRange.mode}
        onChange={setDateRange}
      />

      <ReportStats
        isLoading={isLoading}
        isError={isError}
        className="md:grid-cols-2 lg:grid-cols-4"
        stats={[
          { label: "Total budget", value: formatCurrency(totals?.budget) },
          {
            label: "Spent this period",
            value: formatCurrency(totals?.spentInPeriod),
            color: "text-red-600",
          },
          {
            label: "Spent to date",
            value: formatCurrency(totals?.spentToDate),
            note: "All expenses up to today",
          },
          {
            label: "Remaining",
            value: formatCurrency(totals?.remaining),
            color: (totals?.remaining ?? 0) >= 0 ? "text-green-600" : "text-red-600",
          },
        ]}
      />

      {/* Desktop table */}
      <Card className="hidden md:flex md:flex-col px-8 md:gap-3 md:items-start shadow-none! new-border">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-sm border-collapse text-gray-600">
            <thead className="border-b border-border">
              <tr>
                {BUDGET_HEADERS.map((h) => (
                  <th
                    key={h}
                    className={`font-medium p-4 text-nowrap ${MONEY_HEADERS.includes(h) ? "text-right" : "text-start"}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={BUDGET_HEADERS.length}>
                    <Spinner className="min-h-auto! p-12!" />
                  </td>
                </tr>
              ) : isError ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={BUDGET_HEADERS.length}>
                    <Error
                      handleRefetchCount={handleRefetchCount}
                      text={"Unable to get program budgets report"}
                      subtext={"Unable to get program budgets report. Please try again."}
                    />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={BUDGET_HEADERS.length}>
                    <Empty
                      text={"No programs yet"}
                      subtext={"No redemption programs have been created."}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((row, i) => (
                  <tr key={i} className="hover:bg-bg transition-all duration-150">
                    <td className="p-4 font-medium text-text-primary text-nowrap">
                      {row.programName}
                    </td>
                    <td className="p-4">
                      <StatusBadge isActive={row.isActive} />
                    </td>
                    <td className="p-4 text-right tabular-nums text-nowrap">
                      {formatCurrency(row.budget)}
                    </td>
                    <td className="p-4 text-right tabular-nums text-nowrap text-red-600">
                      {formatCurrency(row.spentInPeriod)}
                    </td>
                    <td className="p-4 text-right tabular-nums text-nowrap">
                      {formatCurrency(row.spentToDate)}
                    </td>
                    <td
                      className={`p-4 text-right font-bold tabular-nums text-nowrap ${row.remaining >= 0 ? "text-green-600" : "text-red-600"}`}
                    >
                      {formatCurrency(row.remaining)}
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
            text={"Unable to get program budgets report"}
            subtext={"Unable to get program budgets report. Please try again."}
          />
        ) : rows.length === 0 ? (
          <Empty
            text={"No programs yet"}
            subtext={"No redemption programs have been created."}
          />
        ) : (
          rows.map((row, i) => (
            <Card
              key={i}
              className="shadow-none! new-border flex-col! items-start! gap-3"
            >
              <div className="flex flex-row items-center justify-between w-full gap-2">
                <p className="text-sm font-semibold text-text-primary">
                  {row.programName}
                </p>
                <StatusBadge isActive={row.isActive} />
              </div>
              <div className="grid grid-cols-2 gap-2 w-full pt-2 border-t border-gray-100">
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Budget</p>
                  <p className="text-sm text-text-primary tabular-nums">
                    {formatCurrency(row.budget)}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Spent this period</p>
                  <p className="text-sm text-red-600 tabular-nums">
                    {formatCurrency(row.spentInPeriod)}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Spent to date</p>
                  <p className="text-sm text-text-primary tabular-nums">
                    {formatCurrency(row.spentToDate)}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Remaining</p>
                  <p
                    className={`text-sm font-bold tabular-nums ${row.remaining >= 0 ? "text-green-600" : "text-red-600"}`}
                  >
                    {formatCurrency(row.remaining)}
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
