"use client";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

// Delete a reward item added by mistake. Only items nobody received can be
// deleted, the server refuses the rest.
export const DeleteRewardItemModal = ({ item, onClose, onDeleted }) => {
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const handleDelete = async () => {
    if (isLoading) return;
    toast.loading("Deleting reward item");

    const success = await makeRequest({
      url: `/api/rewards/${item.id}`,
      method: "DELETE",
    });

    toast.dismiss();

    if (success) {
      toast.success("Reward item deleted");
      onDeleted();
      onClose();
    } else {
      toast.error(errorMessageRef.current ?? "Deleting reward item failed");
    }
  };

  return (
    <ConfirmModal
      isOpen={true}
      title={"Delete Reward Item"}
      subtitle={"This action cannot be undone"}
      confirmLabel={"Delete"}
      tone={"danger"}
      isLoading={isLoading}
      onClose={() => !isLoading && onClose()}
      onConfirm={handleDelete}
    >
      <div className="p-6">
        <p className="text-gray-600 text-sm">
          Delete {item.name} from {item.programName}? It was never released to
          a resident, so nothing else is affected. If you only got the quantity
          or the name wrong, use Edit instead.
        </p>
      </div>
    </ConfirmModal>
  );
};
