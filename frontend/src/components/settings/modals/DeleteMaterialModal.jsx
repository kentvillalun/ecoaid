"use client";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

// Only a material nothing was ever recorded against can be deleted. The server
// refuses the rest, so use Retire for those.
export const DeleteMaterialModal = ({
  material,
  onClose,
  handleMaterialRefetchCount,
}) => {
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const handleDelete = async () => {
    if (isLoading) return;
    toast.loading("Deleting material");

    const success = await makeRequest({
      url: `/api/settings/materials/${material.id}`,
      method: "DELETE",
    });

    toast.dismiss();

    if (success) {
      toast.success("Material deleted");
      handleMaterialRefetchCount();
      onClose();
    } else {
      toast.error(errorMessageRef.current ?? "Deleting material failed");
    }
  };

  return (
    <ConfirmModal
      isOpen={true}
      title={"Delete this material?"}
      subtitle={"This action cannot be undone"}
      confirmLabel={"Delete"}
      cancelLabel={"Go Back"}
      tone={"danger"}
      isLoading={isLoading}
      onClose={() => !isLoading && onClose()}
      onConfirm={handleDelete}
    >
      <div className="p-6 flex flex-col gap-3 text-sm text-gray-600">
        <p>
          <span className="font-semibold text-text-primary">
            {material.name}
          </span>{" "}
          was never used in any record, so deleting it removes nothing from the
          history.
        </p>
        {material.priceLists > 0 && (
          <p className="text-amber-700">
            It will also be removed from {material.priceLists} junkshop price{" "}
            {material.priceLists === 1 ? "list" : "lists"}.
          </p>
        )}
      </div>
    </ConfirmModal>
  );
};
