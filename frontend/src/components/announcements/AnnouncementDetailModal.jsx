"use client";

import { createPortal } from "react-dom";
import { MegaphoneIcon, TrashIcon } from "@heroicons/react/24/outline";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/formatDate";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";
import { useContext, useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { DrawerContext } from "@/app/(barangay)/BarangayLayoutClient";
import { SmsConfirmModal } from "@/components/sms/SmsConfirmModal";
import { SMS_ROLES, lastSentText } from "@/lib/sms";

const CATEGORY_COLORS = {
  EVENT: "bg-blue-50 text-blue-700",
  REMINDER: "bg-yellow-50 text-yellow-700",
  GENERAL: "bg-gray-100 text-gray-600",
  NOTICE: "bg-purple-50 text-purple-700",
  ALERT: "bg-red-50 text-red-700",
};

const CATEGORY_LABELS = {
  EVENT: "Event",
  REMINDER: "Reminder",
  GENERAL: "General",
  NOTICE: "Notice",
  ALERT: "Alert",
};

export function AnnouncementDetailModal({
  isOpen,
  onClose,
  announcement,
  handleRefetchCount,
  setIsDetailModalOpen,
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  const { makeRequest, errorMessageRef, isLoading } = useMutation();
  const [isTexting, setIsTexting] = useState(false);
  const { role } = useContext(DrawerContext);
  const canSendSms = SMS_ROLES.includes(role);
  const [smsRefetchCount, setSmsRefetchCount] = useState(0);
  const { data: smsData } = useFetch({
    url: isOpen && canSendSms ? "/api/sms/history" : "",
    refetchCount: smsRefetchCount,
  });
  const lastSms = smsData?.broadcasts.find(
    (b) => b.targetId === announcement?.id,
  );

  if (!isOpen) return null;

  const handleDelete = async () => {
    if (isLoading) return;
    toast.loading("Deleting announcement");
    const success = await makeRequest({
      url: `/api/announcements/${announcement.id}`,
      method: "DELETE",
    });

    if (success) {
      toast.dismiss();
      toast.success("Announcement deleted");
      handleRefetchCount();
      setIsConfirming(false);
      setIsDetailModalOpen(false);
    } else {
      toast.dismiss();
      setIsConfirming(false);
      toast.error(errorMessageRef.current ?? "Announcement deletion failed");
    }
  };

  const main = createPortal(
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      icon={<MegaphoneIcon className="w-6 stroke-accent" />}
      title="Announcement Details"
      subtitle="View announcement information"
      cancelLabel="Close"
      confirmLabel="Delete"
      confirmClassName="gradient-button-red"
      onConfirm={() => setIsConfirming(true)}
    >
      <div className="p-6 flex flex-col gap-4">
        {/* Title */}
        <div className="flex flex-col gap-1">
          <label className="label">Title</label>
          <div className="outline-1 py-2.5 px-3.5 outline-gray-300 rounded-lg transition-colors min-h-11 bg-gray-50 cursor-default flex flex-row items-center gap-2">
            <p className="text-sm font-semibold text-text-primary">
              {announcement?.title}
            </p>
            <Badge
              label={CATEGORY_LABELS[announcement?.category]}
              color={CATEGORY_COLORS[announcement?.category]}
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-1">
          <label className="label">Content</label>
          <textarea
            className="input mb-0 max-h-none bg-gray-50 cursor-default resize-none"
            rows={5}
            readOnly
            value={announcement?.content || ""}
          ></textarea>
        </div>

        {/* Posted By + Role + Date */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1">
            <label className="label">Posted By</label>
            <input
              type="text"
              className="input mb-0 bg-gray-50 cursor-default "
              readOnly
              value={announcement?.performedBy || ""}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="label">Role</label>
            <input
              type="text"
              className="input mb-0 bg-gray-50 cursor-default capitalize"
              readOnly
              value={announcement?.performedByRole.toLowerCase() || ""}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="label">Date Created</label>
            <input
              type="text"
              className="input mb-0 bg-gray-50 cursor-default"
              readOnly
              value={formatDate(announcement?.createdAt)}
            />
          </div>
        </div>

        {canSendSms && (
          <div className="flex flex-row items-center justify-between gap-3">
            <p className="text-xs text-gray-400">
              {lastSms ? lastSentText(lastSms) : "Not sent as SMS yet"}
            </p>
            <button
              type="button"
              className="gradient-button text-sm font-medium px-4 py-2 rounded-lg cursor-pointer"
              onClick={() => setIsTexting(true)}
            >
              Send as SMS
            </button>
          </div>
        )}
      </div>
    </Modal>,
    document.body,
  );

  const summary =
    isConfirming &&
    createPortal(
      <ConfirmModal
        isOpen={true}
        title={"Delete this announcement?"}
        subtitle={"This action cannot be undone"}
        confirmLabel={"Delete"}
        cancelLabel={"Go Back"}
        tone={"danger"}
        isLoading={isLoading}
        onClose={() => !isLoading && setIsConfirming(false)}
        onConfirm={handleDelete}
      >
        <div className="p-6 flex flex-col gap-3">
          <p className="text-sm text-gray-600">
            Residents will no longer see{" "}
            <span className="font-semibold text-text-primary">
              {announcement?.title}
            </span>
            . It can't be brought back, you would have to post it again.
          </p>
        </div>
      </ConfirmModal>,
      document.body,
    );

  return (
    <>
      {main}
      {summary}
      {isTexting && (
        <SmsConfirmModal
          kind="ANNOUNCEMENT"
          targetId={announcement.id}
          onClose={() => setIsTexting(false)}
          onSent={() => setSmsRefetchCount((prev) => prev + 1)}
        />
      )}
    </>
  );
}
