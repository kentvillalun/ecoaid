"use client";

import { useState } from "react";
import { Inter } from "next/font/google";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { BarangayHeaderCard } from "@/components/ui/BarangayHeaderCard";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import { Pagination, ShowMore } from "@/components/ui/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { useFetch } from "@/hooks/useFetch";
import { formatDate } from "@/lib/formatDate";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const KIND_LABELS = { REWARD: "Reward", ANNOUNCEMENT: "Announcement" };
const KIND_COLORS = {
  REWARD: "bg-yellow-50 text-yellow-700",
  ANNOUNCEMENT: "bg-blue-50 text-blue-700",
};
const STATUS_LABELS = {
  SENDING: "Sending",
  SENT: "Done",
  INTERRUPTED: "Interrupted",
};
const STATUS_COLORS = {
  SENDING: "bg-gray-100 text-gray-600",
  SENT: "bg-green-50 text-green-700",
  INTERRUPTED: "bg-red-50 text-red-700",
};

const TABLE_HEADERS = [
  "Date",
  "About",
  "Message",
  "Sent by",
  "Residents",
  "Failed",
  "Status",
];

export default function SmsHistoryPage() {
  const [refetchCount, setRefetchCount] = useState(0);
  const { data, isLoading, isError } = useFetch({
    url: "/api/sms/history",
    refetchCount,
  });
  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const broadcasts = data?.broadcasts;
  const pagination = usePagination(broadcasts, "");

  const emptyState = (
    <Empty
      text="No texts sent yet"
      subtext="Texts sent from rewards and announcements show up here."
    />
  );

  return (
    <Page className="bg-bg!">
      <BarangayTopBar title="SMS history" />
      <PageContent className="md:pl-70! md:p-6 md:gap-7">
        <BarangayHeaderCard
          title="SMS history"
          subtitle="Texts sent to residents"
        />

        {/* Desktop table */}
        <Card
          className={`${inter.className} hidden md:flex md:flex-col px-8 py-6 md:gap-3 md:items-start shadow-none! new-border`}
        >
          <div className="w-full overflow-x-auto">
            <table className="w-full text-sm border-collapse text-gray-600">
              <thead className="border-b border-border">
                <tr>
                  {TABLE_HEADERS.map((h) => (
                    <th
                      key={h}
                      className="font-medium text-start p-4 text-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={TABLE_HEADERS.length}>
                      <Spinner />
                    </td>
                  </tr>
                ) : isError ? (
                  <tr>
                    <td colSpan={TABLE_HEADERS.length}>
                      <Error handleRefetchCount={handleRefetchCount} />
                    </td>
                  </tr>
                ) : broadcasts?.length === 0 ? (
                  <tr>
                    <td colSpan={TABLE_HEADERS.length}>{emptyState}</td>
                  </tr>
                ) : (
                  pagination.pageRows.map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="p-4 text-nowrap text-gray-400 text-xs">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-text-primary">
                          {item.title}
                        </p>
                        <Badge
                          label={KIND_LABELS[item.kind]}
                          color={KIND_COLORS[item.kind]}
                        />
                      </td>
                      <td className="p-4 min-w-60 max-w-sm">{item.message}</td>
                      <td className="p-4 text-nowrap">
                        <p className="font-semibold text-text-primary">
                          {item.performedBy}
                        </p>
                        <p className="text-xs text-gray-400 capitalize">
                          {item.performedByRole.toLowerCase()}
                        </p>
                      </td>
                      <td className="p-4 tabular-nums">{item.recipientCount}</td>
                      <td className="p-4 tabular-nums">{item.failedCount}</td>
                      <td className="p-4">
                        <Badge
                          label={STATUS_LABELS[item.status]}
                          color={STATUS_COLORS[item.status]}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination {...pagination} />
        </Card>

        {/* Mobile cards */}
        <div className="flex md:hidden flex-col gap-3">
          {isLoading ? (
            <Spinner />
          ) : isError ? (
            <Error handleRefetchCount={handleRefetchCount} />
          ) : broadcasts?.length === 0 ? (
            emptyState
          ) : (
            pagination.shownRows.map((item) => (
              <Card
                key={item.id}
                className="flex flex-col items-start gap-2 shadow-none! new-border"
              >
                <div className="flex flex-row items-start justify-between w-full gap-2">
                  <p className="text-sm font-bold text-text-primary">
                    {item.title}
                  </p>
                  <Badge
                    label={KIND_LABELS[item.kind]}
                    color={KIND_COLORS[item.kind]}
                  />
                </div>
                <p className="text-xs text-gray-600 wrap-break-word">
                  {item.message}
                </p>
                <p className="text-xs text-text-primary">
                  {item.recipientCount} residents, {item.failedCount} failed
                </p>
                <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-400">
                    {item.performedBy} · {formatDate(item.createdAt)}
                  </p>
                  <Badge
                    label={STATUS_LABELS[item.status]}
                    color={STATUS_COLORS[item.status]}
                  />
                </div>
              </Card>
            ))
          )}
          <ShowMore {...pagination} />
        </div>
      </PageContent>
    </Page>
  );
}
