"use client";

import { formatQty } from "@/lib/formatQty";
import { useContext, useEffect, useRef, useState } from "react";
import { Inter } from "next/font/google";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { BarangayHeaderCard } from "@/components/ui/BarangayHeaderCard";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { IconContainer } from "@/components/ui/IconContainer";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import {
  TrophyIcon,
  UserGroupIcon,
  ScaleIcon,
  ArrowUpRightIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  FunnelIcon,
} from "@heroicons/react/24/outline";
import { useFetch } from "@/hooks/useFetch";
import { AwardsSection } from "@/components/leaderboard/AwardsSection";
import { RankMedal } from "@/components/leaderboard/RankMedal";
import { countActiveAwards, ViewToggle } from "@/components/leaderboard/ViewToggle";
import { DrawerContext } from "@/app/(barangay)/BarangayLayoutClient.jsx";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { SearchInput } from "@/components/ui/SearchInput";
import { Pagination, ShowMore } from "@/components/ui/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { matches } from "@/lib/paginate";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const TYPES = ["By Kilogram", "By Piece"];
const PERIODS = [
  { key: "all", label: "All Time" },
  { key: "weekly", label: "This Week" },
  { key: "monthly", label: "This Month" },
];

const TABLE_HEADERS = ["Rank", "Resident", "Sitio", "Contribution"];

const MEDAL_CONFIG = {
  1: {
    label: "1st",
    bg: "bg-amber-50",
    border: "border-amber-300",
    medal: "bg-amber-400",
    text: "text-amber-700",
    size: "md:scale-105",
  },
  2: {
    label: "2nd",
    bg: "bg-slate-50",
    border: "border-slate-300",
    medal: "bg-slate-400",
    text: "text-slate-600",
    size: "",
  },
  3: {
    label: "3rd",
    bg: "bg-orange-50",
    border: "border-orange-300",
    medal: "bg-orange-400",
    text: "text-orange-700",
    size: "",
  },
};

export default function LeaderboardPage() {
  const [type, setType] = useState("By Kilogram");
  const [period, setPeriod] = useState("all");
  const [showPeriodDropdown, setShowPeriodDropdown] = useState(false);
  const periodDropdownRef = useRef(null);

  const [refetchCount, setRefetchCount] = useState(0);
  const { data, isLoading, isError } = useFetch({
    url: `/api/leaderboard?timeFrame=${period}`,
    refetchCount,
  });

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const { role } = useContext(DrawerContext);
  const [awardRefetchCount, setAwardRefetchCount] = useState(0);
  const awards = useFetch({
    url: "/api/leaderboard/awards",
    refetchCount: awardRefetchCount,
  });
  // opens on Awards when one is active; nothing opens until we know
  const [pickedView, setView] = useState(null);
  const activeCount = countActiveAwards(awards.data?.awards);
  const defaultView = activeCount > 0 ? "awards" : "rankings";
  const view = pickedView ?? (awards.data || awards.isError ? defaultView : null);
  // with no running award, first place on the board gets a generic title
  const showTopLabel = awards.data && !awards.data.awards.some((a) => a.state === "RUNNING");

  const unitLabel = type === "By Kilogram" ? "kg" : "pcs";
  const leaderboard =
    type === "By Kilogram" ? data?.weightLeaderboard : data?.pieceLeaderboard;

  const topThree = leaderboard?.slice(0, 3);
  const rest = leaderboard?.slice(3);

  // each row carries its own rank, so searching never changes it
  const [search, setSearch] = useState("");
  const filteredRest = rest?.filter((r) => matches(search, r.name));
  const pagination = usePagination(filteredRest, `${type}|${period}|${search}`);

  const emptyRankings = search.trim()
    ? { text: "No residents found", subtext: "No ranks 4 and beyond match your search." }
    : { text: "No more rankings", subtext: "There are no residents beyond the top 3 yet." };

  const searchBox = (
    <SearchInput value={search} onChange={setSearch} placeholder="Search resident" />
  );

  const podiumOrder = topThree ? [topThree[1], topThree[0], topThree[2]] : [];

  useEffect(() => {
    const handler = (e) => {
      if (!periodDropdownRef?.current?.contains(e.target))
        setShowPeriodDropdown(false);
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Hide the Sitio column when none of the residents has a sitio
  const hasSitio = leaderboard?.some((r) => r.purok);
  const tableHeaders = TABLE_HEADERS.filter((h) => h !== "Sitio" || hasSitio);

  return (
    <Page className="bg-bg!">
      <BarangayTopBar title="Leaderboard" />
      <PageContent className="md:pl-70! md:p-6 md:gap-7">
        <BarangayHeaderCard
          title="Leaderboard"
          subtitle="Top residents by recyclable contributions"
        />

        <ViewToggle value={view} onChange={setView} awardCount={activeCount} />
        {!view && <Spinner />}

        {/* hidden, not removed, so its filter and reminder keep their state */}
        <div className={view === "awards" ? "contents" : "hidden"}>
          <AwardsSection
            data={awards.data}
            isLoading={awards.isLoading}
            isError={awards.isError}
            onChange={() => {
              setView("awards"); // stay here even if the last active award is gone
              setAwardRefetchCount((prev) => prev + 1);
            }}
            isStaff
            canManage={["CAPTAIN", "SECRETARY"].includes(role)}
            onShowAwards={() => setView("awards")}
          />
        </div>

        {view === "rankings" && (
          <>
            {/* Summary Cards */}
            <section className="grid grid-rows-2 lg:grid-cols-2 lg:grid-rows-1 gap-3">
              <Card className="shadow-none! new-border flex flex-col items-start gap-3">
                <p className="text-xs font-medium text-text-secondary">
                  Total Participants
                </p>
                <div className="flex flex-col items-start gap-1">
                  {isLoading ? (
                    <Skeleton width={40} />
                  ) : isError ? (
                    <p className="font-bold text-text-primary text-sm">
                      Data not available
                    </p>
                  ) : (
                    <p className="md:text-2xl font-bold text-text-primary text-lg">
                      {leaderboard?.length ?? 0}
                    </p>
                  )}
                  <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                    <UserGroupIcon className="w-3 stroke-accent" />
                    <p className="text-accent font-medium">Active residents</p>
                  </div>
                </div>
              </Card>

              <Card className="shadow-none! new-border flex flex-col items-start gap-3">
                <p className="text-xs font-medium text-text-secondary">
                  Top Contribution
                </p>
                <div className="flex flex-col items-start gap-1">
                  {isLoading ? (
                    <Skeleton width={40} />
                  ) : isError ? (
                    <p className="font-bold text-text-primary text-sm">
                      Data not available
                    </p>
                  ) : (
                    <p className="md:text-2xl font-bold text-text-primary text-lg">
                      {topThree?.[0] ? `${formatQty(topThree[0].total, unitLabel)} ${unitLabel}` : "—"}
                    </p>
                  )}
                  <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-1">
                    <ScaleIcon className="w-3 stroke-accent" />
                    <p className="text-accent font-medium">
                      {isLoading || isError
                        ? "—"
                        : (topThree?.[0]?.name?.split(" ")[0] ?? "No top contributor yet")}
                    </p>
                  </div>
                </div>
              </Card>
            </section>

            {/* Period Filter + Podium */}
            <section className="flex flex-col gap-3">
              <SectionHeader
                title="Rankings"
                subtitle="Residents ranked by total recyclable contribution"
                icon={<TrophyIcon className="w-6 stroke-accent" />}
                noButton={true}
              />

              {/* Type + Period Filters */}
              <div className="flex flex-row gap-2 items-center justify-between flex-wrap">
                {/* Type Filter */}
                <div className="flex flex-row gap-2 items-center flex-wrap">
                  <div className="flex flex-row text-gray-600 text-sm items-center justify-center gap-1">
                    <FunnelIcon className="w-4" />
                    <p>Filter:</p>
                  </div>
                  {TYPES.map((t) => (
                    <button
                      key={t}
                      onClick={() => setType(t)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all duration-150 border hover:cursor-pointer ${
                        type === t
                          ? "gradient-button text-white border-transparent"
                          : "bg-surface text-text-secondary border-border hover:border-border"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {/* Period Filter — select */}
                <div className="relative" ref={periodDropdownRef}>
                  <button
                    onClick={() => setShowPeriodDropdown((v) => !v)}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium border bg-surface text-text-secondary border-border hover:cursor-pointer"
                  >
                    <CalendarDaysIcon className="w-4" />
                    {PERIODS.find((p) => p.key === period)?.label}
                    <ChevronDownIcon className="w-3.5" />
                  </button>
                  {showPeriodDropdown && (
                    <div className="absolute right-0 top-9 z-40 flex flex-col items-start w-36 bg-surface rounded-lg new-border text-xs py-2">
                      {PERIODS.map((p) => (
                        <div
                          key={p.key}
                          onClick={() => {
                            setPeriod(p.key);
                            setShowPeriodDropdown(false);
                          }}
                          className={`px-3.5 py-1.5 w-full hover:cursor-pointer hover:bg-gray-50 ${
                            period === p.key
                              ? "text-accent font-semibold"
                              : "text-text-secondary"
                          }`}
                        >
                          {p.label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Top 3 Podium */}
              {isLoading ? (
                <div className="grid grid-cols-3 gap-4 md:gap-6 mt-1">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <Card
                      key={index}
                      className="shadow-none! new-border flex-col! items-center! gap-2 py-6! px-3!"
                    >
                      <Skeleton circle width={28} height={28} />
                      <Skeleton width={80} />
                      <Skeleton width={50} />
                      <Skeleton width={60} />
                    </Card>
                  ))}
                </div>
              ) : isError ? (
                <Card className="shadow-none! new-border justify-center">
                  <Error handleRefetchCount={handleRefetchCount} />
                </Card>
              ) : !topThree || topThree.length === 0 ? (
                <Card className="shadow-none! new-border grid grid-cols-1">
                  <Empty
                    text="No rankings yet"
                    subtext="No residents have logged contributions for this filter yet."
                  />
                </Card>
              ) : (
                <div
                  className={`grid gap-4 md:gap-6 mt-1 ${
                    topThree.length === 1
                      ? "grid-cols-1"
                      : topThree.length === 2
                        ? "grid-cols-2"
                        : "grid-cols-3"
                  }`}
                >
                  {podiumOrder.filter(Boolean).map((resident) => {
                    const config = MEDAL_CONFIG[resident.rank];
                    return (
                      <Card
                        key={resident.rank}
                        className={`shadow-none! border! ${config.border} ${config.bg} flex-col! items-center! gap-2 py-6! px-3! ${
                          topThree.length === 1 ? "" : config.size
                        } transition-transform`}
                      >
                        <RankMedal rank={resident.rank} size={resident.rank === 1 ? "lg" : "md"} />
                        <div className="flex flex-col items-center gap-0.5 text-center">
                          <p className="font-bold text-text-primary text-sm leading-tight">
                            {resident.name}
                          </p>
                          {resident.purok && (
                            <p className="text-xs text-text-secondary">
                              {resident.purok}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <span
                            className={`text-xs font-bold px-3 py-1 rounded-full ${config.bg} ${config.text} border ${config.border}`}
                          >
                            {config.label} Place
                          </span>
                          {resident.rank === 1 && showTopLabel && (
                            <p className="text-xs font-semibold text-amber-700">Top Contributor</p>
                          )}
                          <p className="text-xs text-text-secondary font-medium">
                            {formatQty(resident.total, unitLabel)} {unitLabel}
                          </p>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Ranks 4+ Table */}
            <section className="flex flex-col gap-3">
              <SectionHeader
                title="Full Rankings"
                subtitle="Rank 4 and beyond"
                icon={<UserGroupIcon className="w-6 stroke-accent" />}
                noButton={true}
              />

              {/* Desktop Table */}
              <Card
                className={`${inter.className} hidden md:flex md:flex-col px-6 py-6 md:gap-3 md:items-start shadow-none! new-border`}
              >
                {searchBox}
                <div className="w-full overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead className="border-b border-border">
                      <tr>
                        {tableHeaders.map((h) => (
                          <th
                            key={h}
                            className="font-medium text-sm text-text-secondary p-4 text-left"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr>
                          <td colSpan={tableHeaders.length}>
                            <Spinner />
                          </td>
                        </tr>
                      ) : isError ? (
                        <tr>
                          <td colSpan={tableHeaders.length}>
                            <Error handleRefetchCount={handleRefetchCount} />
                          </td>
                        </tr>
                      ) : !filteredRest || filteredRest.length === 0 ? (
                        <tr>
                          <td colSpan={tableHeaders.length}>
                            <Empty {...emptyRankings} />
                          </td>
                        </tr>
                      ) : (
                        pagination.pageRows.map((r) => (
                          <tr
                            key={r.rank}
                            className="hover:bg-bg transition-all border-b border-icon-bg last:border-0"
                          >
                            <td className="p-4">
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-icon-bg text-xs font-bold text-text-secondary">
                                {r.rank}
                              </span>
                            </td>
                            <td className="p-4">
                              <p className="font-semibold text-text-primary">
                                {r.name}
                              </p>
                            </td>
                            {hasSitio && (
                              <td className="p-4">
                                <p className="text-text-secondary text-sm">
                                  {r.purok ?? "—"}
                                </p>
                              </td>
                            )}
                            <td className="p-4">
                              <p className="font-bold text-text-primary">
                                {formatQty(r.total, unitLabel)} {unitLabel}
                              </p>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination {...pagination} />
              </Card>

              {/* Mobile Cards */}
              <div className="flex flex-col gap-2 md:hidden">
                {searchBox}
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, index) => (
                    <Card
                      key={index}
                      className="shadow-none! new-border flex-row! items-center! gap-3"
                    >
                      <Skeleton circle width={32} height={32} />
                      <div className="flex flex-col flex-1 gap-1">
                        <Skeleton width={120} />
                        <Skeleton width={80} />
                      </div>
                      <Skeleton width={50} />
                    </Card>
                  ))
                ) : isError ? (
                  <Error handleRefetchCount={handleRefetchCount} />
                ) : !filteredRest || filteredRest.length === 0 ? (
                  <Empty {...emptyRankings} />
                ) : (
                  pagination.shownRows.map((r) => (
                    <Card
                      key={r.rank}
                      className="shadow-none! new-border flex-row! items-center! gap-3"
                    >
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-icon-bg text-sm font-bold text-text-secondary shrink-0">
                        {r.rank}
                      </span>
                      <div className="flex flex-col flex-1 min-w-0">
                        <p className="font-semibold text-text-primary truncate">
                          {r.name}
                        </p>
                        {r.purok && (
                          <p className="text-xs text-text-secondary">{r.purok}</p>
                        )}
                      </div>
                      <div className="flex flex-col items-end shrink-0">
                        <p className="font-bold text-text-primary text-sm">
                          {formatQty(r.total, unitLabel)} {unitLabel}
                        </p>
                      </div>
                    </Card>
                  ))
                )}
                <ShowMore {...pagination} />
              </div>
            </section>
          </>
        )}
      </PageContent>
    </Page>
  );
}
