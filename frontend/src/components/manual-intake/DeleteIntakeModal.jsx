"use client";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

// Delete an intake, for example when it was recorded for the wrong resident.
export const DeleteIntakeModal = ({ intake, name, onClose, onDeleted }) => {
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const handleDelete = async () => {
    if (isLoading) return;
    toast.loading("Deleting intake transaction");

    const success = await makeRequest({
      url: `/api/manual-intake/${intake.id}`,
      method: "DELETE",
    });

    toast.dismiss();

    if (success) {
      toast.success("Intake transaction deleted");
      onDeleted();
      onClose();
    } else {
      toast.error(
        errorMessageRef.current ?? "Deleting intake transaction failed",
      );
    }
  };

  return (
    <ConfirmModal
      isOpen={true}
      title={"Delete Intake"}
      subtitle={"This action cannot be undone"}
      confirmLabel={"Delete"}
      tone={"danger"}
      isLoading={isLoading}
      onClose={() => !isLoading && onClose()}
      onConfirm={handleDelete}
    >
      <div className="p-6">
        <p className="text-gray-600 text-sm">
          Delete this intake for {name}? The materials will be removed from the
          inventory. Use this when the intake was recorded for the wrong
          person. If you only got an amount wrong, use Edit instead.
        </p>
      </div>
    </ConfirmModal>
  );
};
