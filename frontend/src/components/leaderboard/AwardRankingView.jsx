"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Empty } from "@/components/ui/Empty";
import { Error } from "@/components/ui/Error";
import { LabelValue } from "@/components/ui/LabelValue";
import { Spinner } from "@/components/ui/Spinner";
import { useFetch } from "@/hooks/useFetch";
import { formatQty } from "@/lib/formatQty";
import { AWARD_STATES, AwardDetails, byState, emptyRankingText, formatScore } from "./AwardCard";
import { RankMedal } from "./RankMedal";
import { SearchInput } from "@/components/ui/SearchInput";
import { Pagination, ShowMore } from "@/components/ui/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { matches } from "@/lib/paginate";

// "2.50 kg + 20 pcs", shown under a score in points
const contributed = (entry) =>
  [
    entry.kg > 0 && `${formatQty(entry.kg, "kg")} kg`,
    entry.pieces > 0 && `${formatQty(entry.pieces, "pcs")} pcs`,
  ]
    .filter(Boolean)
    .join(" + ");

const RankCircle = ({ rank }) => (
  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-icon-bg text-sm font-bold text-text-secondary shrink-0">
    {rank}
  </span>
);

// One tab per award, then that award's full ranking
export const AwardRankingView = ({ url, searchable }) => {
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState(searchParams.get("award"));
  const [refetchCount, setRefetchCount] = useState(0);
  const { data, isLoading, isError } = useFetch({ url, refetchCount });

  const awards = [...(data?.awards ?? [])].sort(byState);
  const award = awards.find((a) => a.id === selectedId) ?? awards[0];

  // each row carries its own rank, so searching never changes it
  const [search, setSearch] = useState("");
  const filteredRanking = (award?.ranking ?? []).filter((r) =>
    matches(search, r.name),
  );
  const pagination = usePagination(filteredRanking, `${award?.id}|${search}`);

  if (isLoading && !data) return <Spinner />;
  if (isError) {
    return (
      <Card className="shadow-none! new-border items-center justify-center">
        <Error handleRefetchCount={() => setRefetchCount((prev) => prev + 1)} />
      </Card>
    );
  }

  if (!award) {
    return (
      <Card className="shadow-none! new-border grid grid-cols-1">
        <Empty text="No awards yet" subtext="New awards will show up here." />
      </Card>
    );
  }

  const { winner, ranking } = award;
  const currentUserId = data.currentUserId;
  const hasSitio = ranking.some((r) => r.purok);
  const nameOf = (r) => (r.userId === currentUserId ? "You" : r.name);
  const searchBox = searchable && (
    <SearchInput value={search} onChange={setSearch} placeholder="Search resident" />
  );
  const noMatch = filteredRanking.length === 0 && (
    <p className="text-sm text-text-secondary text-center py-4 w-full">
      No residents match your search.
    </p>
  );

  return (
    <>
      <div className="flex flex-row gap-2 overflow-x-auto shrink-0 pb-1">
        {awards.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={a.id === award.id}
            onClick={() => setSelectedId(a.id)}
            className={`py-1.5 px-3 text-sm font-medium rounded-xl text-nowrap new-border hover:cursor-pointer transition-all ${
              a.id === award.id ? "gradient-button text-white" : "text-gray-600 bg-surface"
            }`}
          >
            {a.title}
          </button>
        ))}
      </div>

      <Card className="shadow-none! new-border flex-col! items-start! gap-3 p-5!">
        <div className="flex flex-row items-start justify-between gap-2 w-full">
          <h4 className="text-base font-semibold min-w-0 wrap-break-word">{award.title}</h4>
          <span className={`text-xs font-medium px-3 py-1 rounded-full text-nowrap ${AWARD_STATES[award.state].color}`}>
            {AWARD_STATES[award.state].label}
          </span>
        </div>
        <AwardDetails award={award} />
        {winner && (
          <div className="pt-3 border-t border-gray-100 w-full">
            <LabelValue
              name="Winner"
              value={
                <>
                  <RankMedal rank={1} />
                  {nameOf(winner)} · {formatScore(award, winner.score)}
                </>
              }
              valueClassName="flex flex-row items-center gap-2 font-semibold mt-1"
            />
            <p className="text-xs text-text-secondary mt-1">
              The ranking below follows the current records. The winner&apos;s saved score does not change.
            </p>
          </div>
        )}
      </Card>

      {ranking.length === 0 ? (
        <Card className="shadow-none! new-border grid grid-cols-1">
          <Empty text="No ranking yet" subtext={emptyRankingText(award)} />
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:flex md:flex-col px-6 py-6 md:gap-3 md:items-start shadow-none! new-border">
            {searchBox}
            <div className="w-full overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead className="border-b border-border">
                  <tr>
                    {["Rank", "Resident", hasSitio && "Sitio", award.usesPoints && "Contributed", "Score"]
                      .filter(Boolean)
                      .map((h) => (
                        <th key={h} className="font-medium text-sm text-text-secondary p-4 text-left">
                          {h}
                        </th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {pagination.pageRows.map((r) => (
                    <tr
                      key={r.userId}
                      className={`border-b border-icon-bg last:border-0 ${r.userId === currentUserId ? "bg-accent/10" : "hover:bg-bg"}`}
                    >
                      <td className="p-4">
                        <RankCircle rank={r.rank} />
                      </td>
                      <td className="p-4 font-semibold text-text-primary">{nameOf(r)}</td>
                      {hasSitio && <td className="p-4 text-text-secondary">{r.purok ?? "—"}</td>}
                      {award.usesPoints && <td className="p-4 text-text-secondary">{contributed(r)}</td>}
                      <td className="p-4 font-bold text-text-primary">{formatScore(award, r.score)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {noMatch}
            <Pagination {...pagination} />
          </Card>

          {/* Mobile Cards */}
          <div className="flex flex-col gap-2 md:hidden">
            {searchBox}
            {noMatch}
            {pagination.shownRows.map((r) => (
              <Card
                key={r.userId}
                className={`shadow-none! new-border flex-row! items-center! gap-3 ${r.userId === currentUserId ? "ring-2 ring-accent" : ""}`}
              >
                <RankCircle rank={r.rank} />
                <div className="flex flex-col flex-1 min-w-0">
                  <p className="font-semibold text-text-primary truncate">{nameOf(r)}</p>
                  {r.purok && <p className="text-xs text-text-secondary">{r.purok}</p>}
                </div>
                <div className="flex flex-col items-end shrink-0">
                  <p className="font-bold text-text-primary text-sm">{formatScore(award, r.score)}</p>
                  {award.usesPoints && <p className="text-[11px] text-text-secondary">{contributed(r)}</p>}
                </div>
              </Card>
            ))}
            <ShowMore {...pagination} />
          </div>
        </>
      )}
    </>
  );
};
