"use client";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

// Delete a stock out, for example when it was recorded by mistake. The stock
// goes back to the inventory.
export const DeleteStockOutModal = ({ stockOut, onClose, onDeleted }) => {
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const handleDelete = async () => {
    if (isLoading) return;
    toast.loading("Deleting stock out transaction");

    const success = await makeRequest({
      url: `/api/mrf-inventory/transaction-logs/out/${stockOut.id}`,
      method: "DELETE",
    });

    toast.dismiss();

    if (success) {
      toast.success("Stock out transaction deleted");
      onDeleted();
      onClose();
    } else {
      toast.error(
        errorMessageRef.current ?? "Deleting stock out transaction failed",
      );
    }
  };

  return (
    <ConfirmModal
      isOpen={true}
      title={"Delete Stock Out"}
      subtitle={"This action cannot be undone"}
      confirmLabel={"Delete"}
      tone={"danger"}
      isLoading={isLoading}
      onClose={() => !isLoading && onClose()}
      onConfirm={handleDelete}
    >
      <div className="p-6">
        <p className="text-gray-600 text-sm">
          Delete this stock out of {stockOut.material?.name}? The stock will be
          added back to the inventory. If you only got the amount wrong, use
          Edit instead.
        </p>
      </div>
    </ConfirmModal>
  );
};
