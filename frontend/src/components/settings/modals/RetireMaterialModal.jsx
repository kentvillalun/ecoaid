"use client";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// A unit is never edited, because every saved record depends on it. A wrong
// material is retired and added again with the right unit.
export const RetireMaterialModal = ({
  material,
  onClose,
  handleMaterialRefetchCount,
}) => {
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const handleRetire = async () => {
    if (isLoading) return;
    toast.loading("Retiring material");

    const success = await makeRequest({
      url: `/api/settings/materials/${material.id}/retire`,
      method: "PATCH",
    });

    toast.dismiss();

    if (success) {
      toast.success("Material retired");
      handleMaterialRefetchCount();
      onClose();
    } else {
      toast.error(errorMessageRef.current ?? "Retiring material failed");
    }
  };

  const stillListed = [];
  if (material.activePrograms > 0) {
    stillListed.push(plural(material.activePrograms, "active program"));
  }
  if (material.priceLists > 0) {
    stillListed.push(plural(material.priceLists, "junkshop price list"));
  }

  return (
    <ConfirmModal
      isOpen={true}
      title={"Retire this material?"}
      subtitle={material.name}
      confirmLabel={"Retire"}
      cancelLabel={"Go Back"}
      tone={"danger"}
      isLoading={isLoading}
      onClose={() => !isLoading && onClose()}
      onConfirm={handleRetire}
    >
      <div className="p-6 flex flex-col gap-3 text-sm text-gray-600">
        <p>
          It will no longer show up when recording materials, in new programs,
          in the resident capture form or in junkshop price lists. All its
          records stay in the history.
        </p>
        <p>
          It is renamed to{" "}
          <span className="font-semibold text-text-primary">
            {material.name} (retired)
          </span>{" "}
          so the same name can be added again with the correct unit.
        </p>
        {stillListed.length > 0 && (
          <p className="text-amber-700">
            It is still listed in {stillListed.join(" and ")}. Those keep it
            until you update them.
          </p>
        )}
        <p className="text-xs text-gray-500">
          This can't be undone. A material with stock left can't be retired.
          Sell it or stock it out first.
        </p>
      </div>
    </ConfirmModal>
  );
};
