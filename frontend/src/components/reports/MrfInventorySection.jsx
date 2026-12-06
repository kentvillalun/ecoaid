"use client";

import { formatQty } from "@/lib/formatQty";
import { useState } from "react";
import { CubeIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MaterialTag } from "@/components/ui/MaterialTag";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { DateRangePicker } from "./DateRangePicker";
import { FilterDropdown } from "./FilterDropdown";
import { formatReportDate } from "@/lib/formatReportDate";
import { useFetch } from "@/hooks/useFetch";

// Stock card: what was on hand when the day opened, what came in, what went
// out, and what was left. The next day of the same material opens with this
// day's closing.
const MATERIAL_STOCK_HEADERS = [
  "Date",
  "Material",
  "Opening",
  "In",
  "Out",
  "Closing",
];

const QTY_HEADERS = ["Opening", "In", "Out", "Closing"];

// the stock ledger keeps weight in kg and counts in pieces
const formatStock = (value, unit) =>
  `${formatQty(value, unit)} ${unit === "PIECE" ? "pcs" : "kg"}`;

export const MrfInventorySection = ({
  dateRange,
  setDateRange,
  materialId,
  setMaterialId,
}) => {
  const [refetchCount, setRefetchCount] = useState(0);

  // a date box is empty for a moment while it is being typed in; don't ask then
  const hasDates = Boolean(dateRange.startDate && dateRange.endDate);

  const { data, isLoading, isError } = useFetch({
    url: hasDates ? `/api/reports?type=mrf-inventory&startDate=${dateRange.startDate}&endDate=${dateRange.endDate}${materialId ? `&materialId=${materialId}` : ""}` : "",
    refetchCount,
  });

  // Every material of the barangay (not just those in stock), already sorted
  // A to Z by the backend. Open to every role that can see Reports.
  const { data: materialsData } = useFetch({ url: "/api/reports/materials" });
  const materialOptions = (materialsData?.materials ?? []).map((m) => ({
    value: m.id,
    label: m.name,
  }));

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const rows = data?.rows ?? [];

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Material Recycling Facility Inventory"
        subtitle="Stock on hand per material: opening, in, out and closing for each day with movement"
        icon={<CubeIcon className="w-6 stroke-accent" />}
        noButton
      />

      <div className="flex flex-row flex-wrap items-end md:items-center justify-between gap-2">
        <DateRangePicker
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          mode={dateRange.mode}
          onChange={setDateRange}
        />
        <FilterDropdown
          icon={<CubeIcon className="w-4" />}
          allLabel="All materials"
          options={materialOptions}
          value={materialId}
          onChange={setMaterialId}
        />
      </div>

      {/* Desktop table */}
      <Card className="hidden md:flex md:flex-col px-8 md:gap-3 md:items-start shadow-none! new-border">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-sm border-collapse text-gray-600">
            <thead className="border-b border-border">
              <tr>
                {MATERIAL_STOCK_HEADERS.map((h) => (
                  <th
                    key={h}
                    className={`font-medium p-4 text-nowrap ${QTY_HEADERS.includes(h) ? "text-right" : "text-start"}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={MATERIAL_STOCK_HEADERS.length}>
                    <Spinner className="min-h-auto! p-12!" />
                  </td>
                </tr>
              ) : isError ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={MATERIAL_STOCK_HEADERS.length}>
                    <Error
                      handleRefetchCount={handleRefetchCount}
                      text={"Unable to get material stock report"}
                      subtext={"Unable to get material stock report. Please try again."}
                    />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr className="max-w-md">
                  <td className="text-center" colSpan={MATERIAL_STOCK_HEADERS.length}>
                    <Empty
                      text={"No stock movement yet"}
                      subtext={"No material transactions recorded for this date range."}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((row, i) => (
                  <tr
                    key={`${row.material}-${row.unit}-${row.date}-${i}`}
                    className="hover:bg-bg transition-all duration-150"
                  >
                    <td className="p-4 text-nowrap text-gray-400 text-xs">
                      {formatReportDate(row.date)}
                    </td>
                    <td className="p-4">
                      <MaterialTag
                        materialName={row.material}
                        type={row.category}
                        textOnly
                      />
                    </td>
                    <td className="p-4 text-right tabular-nums text-nowrap">
                      {formatStock(row.opening, row.unit)}
                    </td>
                    <td className="p-4 text-right text-green-600 font-medium tabular-nums text-nowrap">
                      {formatStock(row.quantityIn, row.unit)}
                    </td>
                    <td className="p-4 text-right text-red-600 font-medium tabular-nums text-nowrap">
                      {formatStock(row.quantityOut, row.unit)}
                    </td>
                    <td className="p-4 text-right font-bold text-text-primary tabular-nums text-nowrap">
                      {formatStock(row.closing, row.unit)}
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
            text={"Unable to get material stock report"}
            subtext={"Unable to get material stock report. Please try again."}
          />
        ) : rows.length === 0 ? (
          <Empty
            text={"No stock movement yet"}
            subtext={"No material transactions recorded for this date range."}
          />
        ) : (
          rows.map((row, i) => (
            <Card
              key={`${row.material}-${row.unit}-${row.date}-${i}`}
              className="shadow-none! new-border flex-col! items-start! gap-3"
            >
              <div className="flex flex-row items-center justify-between w-full">
                <MaterialTag materialName={row.material} type={row.category} textOnly />
                <p className="text-xs text-gray-400">{formatReportDate(row.date)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full pt-2 border-t border-gray-100">
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Opening</p>
                  <p className="text-sm font-semibold text-text-primary tabular-nums">
                    {formatStock(row.opening, row.unit)}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Closing</p>
                  <p className="text-sm font-bold text-text-primary tabular-nums">
                    {formatStock(row.closing, row.unit)}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">In</p>
                  <p className="text-sm font-semibold text-green-600 tabular-nums">
                    {formatStock(row.quantityIn, row.unit)}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="text-xs text-gray-400">Out</p>
                  <p className="text-sm font-semibold text-red-600 tabular-nums">
                    {formatStock(row.quantityOut, row.unit)}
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
