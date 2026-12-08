"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { GiftIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Empty } from "@/components/ui/Empty";
import { Error } from "@/components/ui/Error";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Spinner } from "@/components/ui/Spinner";
import { StatusChip } from "@/components/ui/StatusChip";
import { useMutation } from "@/hooks/useMutation";
import { ACTIVE_STATES, AwardCard, byState, formatScore } from "./AwardCard";
import { AwardFormModal } from "./modals/AwardFormModal";
import { WinnerModal } from "./modals/WinnerModal";

// each tab's key lists the award states it shows
const TABS = [
  { key: ACTIVE_STATES, label: "Active" },
  { key: ["WAITING", "NO_WINNER", "CONFIRMED"], label: "Ended" },
];

// The page owns the fetch (`data`, `isLoading`, `isError`, `onChange`) because
// it also needs to know whether an award is running.
export const AwardsSection = ({ data, isLoading, isError, onChange, isStaff, canManage, onShowAwards }) => {
  const [tab, setTab] = useState(TABS[0].key);
  // the open dialog: { type, award }
  const [dialog, setDialog] = useState(null);
  const [isReminderClosed, setIsReminderClosed] = useState(false);
  const { makeRequest, errorMessageRef, isLoading: isDeleting } = useMutation();

  const awards = data?.awards ?? [];
  const waiting = awards.filter((a) => a.state === "WAITING");
  const shown = awards.filter((award) => tab.includes(award.state)).sort(byState);
  const isActiveTab = tab === TABS[0].key;

  const openDialog = (type, award) => {
    // the reminder is for opening the page, not for an award that starts waiting after an action
    setIsReminderClosed(true);
    setDialog({ type, award });
  };
  const closeDialog = () => setDialog(null);

  const handleDelete = async () => {
    if (isDeleting) return;

    const success = await makeRequest({
      url: `/api/leaderboard/awards/${dialog.award.id}`,
      method: "DELETE",
    });

    if (success) {
      toast.success("Award deleted");
      closeDialog();
      onChange();
    } else {
      toast.error(errorMessageRef.current ?? "Deleting the award failed");
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader
        title="Awards"
        subtitle="Prizes for top contributors"
        icon={<GiftIcon className="w-6 stroke-accent" />}
        noButton={!canManage}
        buttonLabel="Create Award"
        onAction={() => openDialog("create")}
      />

      <StatusChip
        STATUS_TABS={TABS}
        currentTab={tab}
        setCurrentTab={setTab}
        data={awards}
        getItemValue={(award) => award.state}
      />

      {isLoading && !data ? (
        <Spinner />
      ) : isError ? (
        <Card className="shadow-none! new-border justify-center">
          <Error handleRefetchCount={onChange} />
        </Card>
      ) : shown.length === 0 ? (
        <Card className="shadow-none! new-border grid grid-cols-1">
          <Empty
            text={isActiveTab ? "No active awards" : "No ended awards"}
            subtext={isActiveTab ? "New awards will show up here." : "Finished awards and their winners show up here."}
            className="p-6!"
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {shown.map((award) => (
            <AwardCard
              key={award.id}
              award={award}
              isStaff={isStaff}
              currentUserId={data.currentUserId}
              actions={canManage ? openDialog : null}
              rankingHref={`${isStaff ? "/leaderboard" : "/standings"}/awards?award=${award.id}`}
            />
          ))}
        </div>
      )}

      {["create", "edit", "rerun"].includes(dialog?.type) && (
        <AwardFormModal mode={dialog.type} award={dialog.award} onClose={closeDialog} onSaved={onChange} />
      )}

      {["confirm", "undo"].includes(dialog?.type) && (
        <WinnerModal mode={dialog.type} award={dialog.award} onClose={closeDialog} onSaved={onChange} />
      )}

      {dialog?.type === "delete" &&
        createPortal(
          <ConfirmModal
            isOpen={true}
            title="Delete this award?"
            subtitle={dialog.award.title}
            confirmLabel="Delete"
            tone="danger"
            isLoading={isDeleting}
            onClose={() => !isDeleting && closeDialog()}
            onConfirm={handleDelete}
          >
            <p className="p-6 text-sm text-gray-600">
              {dialog.award.hasRecords
                ? "Residents have already contributed to this award. Its ranking disappears for everyone. Their recorded contributions are not deleted."
                : "Nobody has contributed to this award yet."}{" "}
              This can&apos;t be undone.
            </p>
          </ConfirmModal>,
          document.body,
        )}

      {canManage &&
        !dialog &&
        !isReminderClosed &&
        waiting.length > 0 &&
        createPortal(
          <ConfirmModal
            isOpen={true}
            title="Awards waiting for a winner"
            subtitle="These have ended and need to be confirmed"
            confirmLabel="Show them"
            cancelLabel="Later"
            onClose={() => setIsReminderClosed(true)}
            onConfirm={() => {
              setTab(TABS[1].key);
              onShowAwards();
              setIsReminderClosed(true);
            }}
          >
            <ul className="p-6 flex flex-col gap-3 text-sm">
              {waiting.map((a) => {
                const leaders = a.ranking.filter((r) => r.rank === 1);
                return (
                  <li key={a.id}>
                    <p className="font-semibold text-text-primary">{a.title}</p>
                    <p className="text-gray-600">
                      {leaders.map((r) => r.name).join(", ")} {leaders.length > 1 ? "are tied for first" : "ranks first"} with{" "}
                      {formatScore(a, leaders[0].score)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </ConfirmModal>,
          document.body,
        )}
    </section>
  );
};
