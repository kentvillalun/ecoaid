"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { TrophyIcon } from "@heroicons/react/24/outline";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMutation } from "@/hooks/useMutation";
import { formatScore } from "../AwardCard";
import { ToggleRow } from "../ToggleRow";

const ReasonField = ({ value, onChange, error }) => (
  <div className="flex flex-col gap-1">
    <label htmlFor="winnerReason" className="text-text-primary font-medium">
      Reason <span className="text-red-500">*</span>
    </label>
    <textarea
      id="winnerReason"
      className="input mb-0 max-h-none"
      placeholder="Input the reason here"
      rows={3}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    ></textarea>
    {error && <p className="text-xs text-red-500">{error}</p>}
  </div>
);

// mode "confirm" picks (or changes) the winner, "undo" removes it
export const WinnerModal = ({ mode, award, onClose, onSaved }) => {
  const isUndo = mode === "undo";
  const isChange = !isUndo && award.winnerState === "CONFIRMED";
  const leaders = award.ranking.filter((r) => r.rank === 1);

  // a tie is the barangay's call, so nobody is preselected
  const [residentId, setResidentId] = useState(
    !isChange && leaders.length === 1 ? leaders[0].userId : "",
  );
  const [reason, setReason] = useState("");
  const [error, setError] = useState(null);
  const [announce, setAnnounce] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const chosen = award.ranking.find((r) => r.userId === residentId);
  const needsReason = isUndo || isChange || (chosen && chosen.rank !== 1);

  const changeReason = (value) => {
    setReason(value);
    setError(null);
  };

  const save = async () => {
    if (isLoading) return;
    if (isUndo && !reason.trim()) return setError("Reason is required");

    toast.loading("Saving");
    const success = await makeRequest({
      url: `/api/leaderboard/awards/${award.id}/winner`,
      method: isUndo ? "DELETE" : "PUT",
      body: isUndo ? { reason } : { residentId, reason: needsReason ? reason : "", announce },
    });
    toast.dismiss();

    if (success) {
      toast.success(isUndo ? "Winner removed" : "Winner saved");
      onSaved();
      onClose();
    } else {
      setIsConfirming(false);
      toast.error(errorMessageRef.current ?? "Saving failed. Please try again");
    }
  };

  const review = () => {
    if (!chosen) return setError("Pick a resident");
    if (needsReason && !reason.trim()) {
      // focusing also scrolls the field and its message into view
      document.getElementById("winnerReason").focus();
      return setError("Reason is required");
    }
    setIsConfirming(true);
  };

  if (isUndo) {
    return createPortal(
      <ConfirmModal
        isOpen={true}
        title="Undo this winner?"
        subtitle={award.title}
        confirmLabel="Undo winner"
        tone="danger"
        isLoading={isLoading}
        onClose={() => !isLoading && onClose()}
        onConfirm={save}
      >
        <div className="p-6 flex flex-col gap-4 text-sm">
          <p className="text-gray-600">
            {award.winner.name} will no longer be shown as the winner. The record that they were is
            kept.
          </p>
          <ReasonField value={reason} onChange={changeReason} error={error} />
        </div>
      </ConfirmModal>,
      document.body,
    );
  }

  return createPortal(
    <>
      <Modal
        isOpen={true}
        onClose={onClose}
        icon={<TrophyIcon className="w-6 stroke-accent" />}
        title={isChange ? "Change Winner" : "Confirm Winner"}
        subtitle={award.title}
        confirmLabel="Review"
        confirmClassName="gradient-button"
        onConfirm={review}
      >
        <div className="p-6 flex flex-col gap-3 text-sm">
          {leaders.length > 1 && (
            <p className="rounded-lg bg-yellow-50 p-3 text-yellow-700">
              {leaders.length} residents are tied for first. The barangay decides who wins.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <div>
              <p className="text-text-primary font-medium">
                Winner <span className="text-red-500">*</span>
              </p>
              <p className="text-text-primary text-sm">Select the resident who receives the prize.</p>
            </div>
            {/* radio cards, like the redemption mode cards in Create Program.
                The list scrolls on its own so the fields below stay in view. */}
            <div className="flex flex-col gap-2 max-h-52 overflow-y-auto p-0.5">
              {award.ranking.map((r) => {
                const isCurrent = r.userId === award.winner?.userId;
                return (
                  <label
                    key={r.userId}
                    className={`relative flex flex-row items-center gap-3 rounded-lg border bg-surface p-3 shrink-0 focus-within:outline-2 focus-within:outline-accent ${
                      residentId === r.userId ? "border-accent text-accent" : "border-border text-text-primary"
                    } ${isCurrent ? "opacity-60" : "cursor-pointer"}`}
                  >
                    <input
                      type="radio"
                      name="winner"
                      className="sr-only"
                      disabled={isCurrent}
                      checked={residentId === r.userId}
                      onChange={() => {
                        setResidentId(r.userId);
                        setError(null);
                      }}
                    />
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-icon-bg text-xs font-bold text-text-secondary shrink-0">
                      {r.rank}
                    </span>
                    <span className="flex-1 min-w-0 truncate font-medium">
                      {r.name}
                      {isCurrent && <span className="text-xs font-normal"> (current winner)</span>}
                    </span>
                    <span className="font-bold shrink-0">{formatScore(award, r.score)}</span>
                  </label>
                );
              })}
            </div>
          </div>
          {needsReason ? (
            <ReasonField value={reason} onChange={changeReason} error={error} />
          ) : (
            error && <p className="text-xs text-red-500">{error}</p>
          )}
          <ToggleRow
            label="Announce the winner"
            description="Turn this on to post an announcement so residents know who won."
            isOn={announce}
            onToggle={() => setAnnounce((prev) => !prev)}
          />
        </div>
      </Modal>

      {isConfirming && (
        <ConfirmModal
          isOpen={true}
          title="Save this winner?"
          subtitle={award.title}
          confirmLabel="Confirm winner"
          isLoading={isLoading}
          onClose={() => !isLoading && setIsConfirming(false)}
          onConfirm={save}
        >
          <div className="p-6 flex flex-col gap-2 text-sm text-gray-600">
            <p className="font-bold text-text-primary">{chosen.name}</p>
            <p>
              Rank {chosen.rank} with {formatScore(award, chosen.score)}
            </p>
            <p>Prize: {award.prize}</p>
            {announce && <p className="text-xs">An announcement will be posted to residents.</p>}
          </div>
        </ConfirmModal>
      )}
    </>,
    document.body,
  );
};
