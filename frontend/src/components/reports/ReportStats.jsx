"use client";

import { Card } from "@/components/ui/Card";

// Small summary cards above a report table. stats: [{ label, value, note }]
// value is already formatted; it shows "—" while loading or on error.
const DESKTOP_COLUMNS = {
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
};

export const ReportStats = ({ stats, isLoading, isError }) => (
  <div className={`grid grid-cols-2 gap-3 ${DESKTOP_COLUMNS[stats.length] ?? "md:grid-cols-4"}`}>
    {stats.map((stat) => (
      <Card
        key={stat.label}
        className="shadow-none! new-border flex-col! items-start! gap-1"
      >
        <p className="text-xs font-medium text-text-secondary">{stat.label}</p>
        <p
          className={`text-lg md:text-xl font-bold tabular-nums ${stat.color ?? "text-text-primary"}`}
        >
          {isLoading || isError ? "—" : stat.value}
        </p>
        {stat.note && <p className="text-xs text-gray-400">{stat.note}</p>}
      </Card>
    ))}
  </div>
);
