"use client";

import { useState } from "react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

// Void a money record (a sale or an expense) that was recorded by mistake.
// The record stays in history marked as voided, so the reason is required.
// children says what the void will undo, url is the PATCH endpoint.
export const VoidModal = ({
  title,
  subtitle,
  url,
  successMessage,
  onClose,
  onVoided,
  children,
}) => {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(null);
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const handleVoid = async () => {
    if (isLoading) return;

    if (reason.trim() === "") {
      setReasonError("Reason is required");
      return;
    }

    toast.loading("Voiding");

    const success = await makeRequest({
      url,
      method: "PATCH",
      body: { reason: reason.trim() },
    });

    toast.dismiss();

    if (success) {
      toast.success(successMessage);
      onVoided();
      onClose();
    } else {
      toast.error(errorMessageRef.current ?? "Voiding failed. Please try again");
    }
  };

  return (
    <ConfirmModal
      isOpen={true}
      title={title}
      subtitle={subtitle}
      confirmLabel={"Void"}
      tone={"danger"}
      isLoading={isLoading}
      onClose={() => !isLoading && onClose()}
      onConfirm={handleVoid}
    >
      <div className="p-6 flex flex-col gap-4 text-sm">
        <div className="text-gray-600 flex flex-col gap-2">{children}</div>
        <div className="flex flex-col gap-1">
          <label htmlFor="voidReason" className="label">
            Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            id="voidReason"
            className="input"
            rows={3}
            placeholder="Why is this being voided?"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setReasonError(null);
            }}
          ></textarea>
          {reasonError && <p className="text-xs text-red-500">{reasonError}</p>}
        </div>
      </div>
    </ConfirmModal>
  );
};
