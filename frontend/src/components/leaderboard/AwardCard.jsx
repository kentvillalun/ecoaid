"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { LabelValue } from "@/components/ui/LabelValue";
import { MaterialTag } from "@/components/ui/MaterialTag";
import { formatQty } from "@/lib/formatQty";
import { formatReportDate } from "@/lib/formatReportDate";
import { RankMedal } from "./RankMedal";

// `order` is how awards are listed: what needs attention first
export const AWARD_STATES = {
  RUNNING: { label: "Running", color: "bg-green-100 text-green-700", order: 1 },
  WAITING: { label: "Waiting for winner", color: "bg-yellow-100 text-yellow-700", order: 2 },
  UPCOMING: { label: "Upcoming", color: "bg-blue-100 text-blue-700", order: 3 },
  CONFIRMED: { label: "Winner confirmed", color: "bg-purple-100 text-purple-700", order: 4 },
  NO_WINNER: { label: "No winner", color: "bg-gray-100 text-gray-600", order: 5 },
};

export const ACTIVE_STATES = ["UPCOMING", "RUNNING"];

export const byState = (a, b) => AWARD_STATES[a.state].order - AWARD_STATES[b.state].order;

export const unitLabel = (unit) => (unit === "PIECE" ? "pcs" : "kg");

// points, or the one unit every material shares
export const formatScore = (award, score) => {
  if (award.usesPoints) return `${formatQty(score)} pts`;

  const unit = unitLabel(award.materials[0]?.unit);
  return `${formatQty(score, unit)} ${unit}`;
};

export const emptyRankingText = (award) => {
  if (award.state === "UPCOMING") {
    return `No rankings yet because this award has not started. It starts on ${formatReportDate(award.startDate)}.`;
  }
  if (award.state === "RUNNING") return "No contributions yet.";
  return award.hasRecords
    ? "No eligible resident, so there is no winner."
    : "Nobody contributed, so there is no winner.";
};

// the details shared by the card and the full ranking page
export const AwardDetails = ({ award }) => (
  <>
    <div className="grid grid-cols-2 gap-y-2 w-full">
      <LabelValue name="Prize" value={award.winner?.prize ?? award.prize} valueClassName="font-semibold break-words" />
      <LabelValue
        name="Duration"
        value={`${formatReportDate(award.startDate)} to ${formatReportDate(award.endDate)}`}
      />
    </div>

    <div className="flex flex-row flex-wrap gap-1 pt-3 border-t border-gray-100 w-full">
      {award.materials.map((m) => (
        <MaterialTag
          key={m.materialId}
          type={m.category}
          materialName={m.name}
          points={m.pointValue === null ? null : `${m.pointValue} pts/${unitLabel(m.unit)}`}
        />
      ))}
    </div>
  </>
);

const buttonClass =
  "px-3 py-1.5 text-xs font-medium rounded-lg border hover:cursor-pointer";
const plainButton = `${buttonClass} border-gray-200 text-accent hover:bg-gray-100`;
const dangerButton = `${buttonClass} border-red-200 text-red-600 hover:bg-red-50`;

// `actions` is set only for the roles that manage awards
export const AwardCard = ({ award, isStaff, currentUserId, actions, rankingHref }) => {
  const [showBanned, setShowBanned] = useState(false);

  const { state, winner, ranking } = award;
  const hasEnded = ["WAITING", "NO_WINNER", "CONFIRMED"].includes(state);

  // a preview: the top 3, plus the resident's own row when it is lower
  const preview = ranking.filter((r, index) => index < 3 || r.userId === currentUserId);

  return (
    <Card className="shadow-none! new-border flex-col! items-start! gap-3 p-5!">
      <div className="flex flex-row items-start justify-between gap-2 w-full">
        <h4 className="text-base font-semibold min-w-0 wrap-break-word">{award.title}</h4>
        <span className={`text-xs font-medium px-3 py-1 rounded-full text-nowrap ${AWARD_STATES[state].color}`}>
          {AWARD_STATES[state].label}
        </span>
      </div>

      <AwardDetails award={award} />

      {/* flex-1 pushes what follows to the bottom, so cards in a row line up */}
      <div className="flex flex-col flex-1 gap-2 pt-3 border-t border-gray-100 w-full">
        {/* tall enough for the top 3, so a winner or an empty ranking takes the same room */}
        <div className="flex flex-col gap-2 min-h-25">
          {winner ? (
            <>
              <LabelValue
                name="Winner"
                value={
                  <>
                    <RankMedal rank={1} />
                    {winner.userId === currentUserId ? "You" : winner.name} · {formatScore(award, winner.score)}
                  </>
                }
                valueClassName="flex flex-row items-center gap-2 font-semibold mt-1"
              />
              {isStaff && (
                <p className="text-xs text-text-secondary">
                  Confirmed by {winner.confirmedBy}
                  {winner.reason && `. Reason: ${winner.reason}`}
                </p>
              )}
            </>
          ) : ranking.length === 0 ? (
            <p className="m-auto text-center text-sm text-text-secondary">{emptyRankingText(award)}</p>
          ) : (
            preview.map((r) => (
              <div key={r.userId} className="flex flex-row items-center gap-3">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-icon-bg text-xs font-bold text-text-secondary shrink-0">
                  {r.rank}
                </span>
                <p className="flex-1 min-w-0 truncate text-sm font-semibold text-text-primary">
                  {r.userId === currentUserId ? "You" : r.name}
                </p>
                <p className="text-sm font-bold text-text-primary shrink-0">
                  {formatScore(award, r.score)}
                </p>
              </div>
            ))
          )}
        </div>

        {ranking.length > 0 && (
          <Link href={rankingHref} className={`${plainButton} text-center py-2! mt-auto`}>
            View full ranking ({ranking.length})
          </Link>
        )}
      </div>

      {award.bannedLeaders?.length > 0 && !winner && (
        <div className="flex flex-col items-start gap-1 w-full">
          <button type="button" className={dangerButton} onClick={() => setShowBanned((v) => !v)}>
            {showBanned ? "Hide banned residents" : "Banned residents"}
          </button>
          {showBanned && (
            <div className="text-xs text-text-secondary">
              {award.bannedLeaders.map((r) => (
                <p key={r.userId}>
                  {r.name} would be first with {formatScore(award, r.score)}.
                </p>
              ))}
              <p>Banned residents can&apos;t win. Lift the ban first if this is a mistake.</p>
            </div>
          )}
        </div>
      )}

      {actions && (
        <div className="flex flex-row flex-wrap justify-end gap-2 pt-3 border-t border-gray-100 w-full">
          {state === "WAITING" && (
            <button
              type="button"
              className={`${buttonClass} border-transparent text-white gradient-button`}
              onClick={() => actions("confirm", award)}
            >
              Confirm winner
            </button>
          )}
          {winner && (
            <>
              <button type="button" className={plainButton} onClick={() => actions("confirm", award)}>
                Change winner
              </button>
              <button type="button" className={plainButton} onClick={() => actions("undo", award)}>
                Undo winner
              </button>
            </>
          )}
          <button type="button" className={plainButton} onClick={() => actions("edit", award)}>
            {award.winnerState === "CONFIRMED" ? "Edit" : "Edit / Extend"}
          </button>
          {hasEnded && (
            <button type="button" className={plainButton} onClick={() => actions("rerun", award)}>
              Run again
            </button>
          )}
          {award.winnerState === "NONE" && (
            <button type="button" className={dangerButton} onClick={() => actions("delete", award)}>
              Delete
            </button>
          )}
        </div>
      )}
    </Card>
  );
};
