"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { formatCurrency } from "@/lib/formatCurrency";
import { ShoppingBagIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { toast } from "sonner";
import { useMutation } from "@/hooks/useMutation";

export function RecordSaleModal({
  isOpen,
  setIsModalOpen,
  preselectedJunkshopId = "",
  junkshops,
  setPreselectedJunkshop,
  setSalesRefetchCount,
}) {
  const [items, setItems] = useState([
    { materialId: "", quantity: "", unit: "KG" },
  ]);
  const { makeRequest, isLoading, errorMessageRef } = useMutation();
  // true while the "Record this sale?" summary is open
  const [isConfirming, setIsConfirming] = useState(false);
  // Error messages
  const [junkshopError, setJunkshopError] = useState(null);
  const [materialItemError, setMaterialItemError] = useState(null);

  const addItem = () =>
    setItems((prev) => [...prev, { materialId: "", quantity: "", unit: "KG" }]);
  const removeItem = (index) =>
    setItems((prev) => prev.filter((_, i) => i !== index));

  const updateRow = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  if (!isOpen) return null;

  const resetModal = () => {
    setPreselectedJunkshop("");
    setItems([{ materialId: "", quantity: "", unit: "KG" }]);
    setJunkshopError(null);
    setMaterialItemError(null);
    setIsConfirming(false);
  };

  const selectedJunkshop = junkshops?.find(
    (shop) => shop.id === preselectedJunkshopId,
  );

  // price per unit the junkshop pays for a material, same as the sale will use
  const priceOf = (materialId) =>
    selectedJunkshop?.priceItems?.find((p) => p.material.id === materialId);

  const total = items.reduce(
    (sum, row) => sum + (priceOf(row.materialId)?.price ?? 0) * parseFloat(row.quantity),
    0,
  );

  const handleSubmit = () => {
    let hasError = false;

    if (!preselectedJunkshopId || preselectedJunkshopId === "") {
      setJunkshopError("Junkshop is required");
      hasError = true;
    } else {
      setJunkshopError(null);
    }

    if (items.length === 0) {
      setMaterialItemError("Please complete at least one material item");
      hasError = true;
    } else if (
      items.some(
        (row) =>
          !row.materialId || !row.unit || !(parseFloat(row.quantity) > 0),
      )
    ) {
      setMaterialItemError(
        "Please complete all material items with a quantity above 0",
      );
      hasError = true;
    } else {
      setMaterialItemError(null);
    }

    if (hasError) return;

    setIsConfirming(true);
  };

  const handleRecord = async () => {
    if (isLoading) return;
    toast.loading("Recording sale");

    const success = await makeRequest({
      url: `/api/junkshop-sales`,
      body: {
        junkshopId: preselectedJunkshopId,
        items: items.map((item) => ({
          ...item,
          quantity: parseFloat(item.quantity),
        })),
      },
    });

    if (success) {
      toast.dismiss();
      toast.success("Sale recorded");
      setSalesRefetchCount((prev) => prev + 1);
      resetModal();
      setIsModalOpen(false);
    } else {
      toast.dismiss();
      toast.error(errorMessageRef.current ?? "Recording sale failed");
      setIsConfirming(false);
    }
  };

  const main = createPortal(
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setIsModalOpen(false);
        resetModal();
      }}
      icon={<ShoppingBagIcon className="w-6 stroke-accent" />}
      title="Record Sale"
      subtitle="Log a junkshop sale transaction"
      confirmLabel="Review"
      confirmClassName="gradient-button"
      onConfirm={() => handleSubmit()}
      modalClassName="max-w-[40%]"
    >
      <div className="p-6 flex flex-col gap-4">
        {/* Junkshop select */}
        <div className="flex flex-col gap-1">
          <label className="label">
            Junkshop <span className="text-red-500">*</span>
          </label>
          <div className="input flex items-center mb-0">
            <select
              className="w-full outline-none"
              defaultValue={preselectedJunkshopId ?? ""}
              onChange={(e) => {
                setPreselectedJunkshop(e.target.value);
                setJunkshopError(null);
              }}
            >
              <option value="" disabled hidden>
                Select junkshop
              </option>
              {junkshops.map((shop) => (
                <option key={shop.id} value={shop.id}>
                  {shop.name}
                </option>
              ))}
            </select>
          </div>
          {junkshopError && (
            <p className="text-xs text-red-400">{junkshopError}</p>
          )}
        </div>

        {/* Dynamic item rows */}
        <div className="flex flex-col gap-1">
          <label className="label">
            Materials sold <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-col gap-3">
            {items.map((_, index) => (
              <div key={index} className="new-border bg-surface rounded-xl p-4">
                <div className="flex flex-row items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-700">
                    Material {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      removeItem(index);
                      setMaterialItemError(null);
                    }}
                    disabled={items.length <= 1}
                    className="hover:cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <XMarkIcon className="w-5 stroke-gray-400" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {/* Material select */}
                  <div className="input flex items-center mb-0">
                    <select
                      className="w-full outline-none"
                      defaultValue=""
                      onChange={(e) => {
                        updateRow(index, "materialId", e.target.value);
                        setMaterialItemError(null);
                      }}
                      disabled={preselectedJunkshopId === ""}
                    >
                      <option value="" disabled hidden>
                        {preselectedJunkshopId === ""
                          ? "Please select a junkshop first"
                          : "Select material"}
                      </option>
                      {selectedJunkshop?.priceItems?.map((item) => (
                        <option value={item.material.id} key={item.material.id}>
                          {item.material.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quantity + Unit */}

                  <div className="input flex items-center mb-0">
                    <input
                      type="number"
                      className="w-full outline-none flex-1"
                      min={0}
                      placeholder="e.g. 5"
                      onChange={(e) => {
                        updateRow(index, "quantity", e.target.value);
                        setMaterialItemError(null);
                      }}
                    />
                  </div>
                  <div className="input flex items-center mb-0 w-full">
                    <select
                      className="w-full outline-none"
                      defaultValue="KG"
                      onChange={(e) => {
                        updateRow(index, "unit", e.target.value);
                        setMaterialItemError(null);
                      }}
                    >
                      <option value="KG">kg</option>
                      <option value="PIECE">pcs</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {materialItemError && (
            <p className="text-xs text-red-400">{materialItemError}</p>
          )}

          <button
            type="button"
            onClick={addItem}
            className="mt-1 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:cursor-pointer flex flex-row items-center justify-center gap-2 min-w-full"
          >
            <p className="text-gray-700">Add material</p>
          </button>
        </div>
      </div>
    </Modal>,
    document.body,
  );
  const summary = isConfirming &&
    createPortal(
      <ConfirmModal
        isOpen={true}
        title={"Record this sale?"}
        subtitle={selectedJunkshop?.name}
        confirmLabel={"Record Sale"}
        isLoading={isLoading}
        onClose={() => !isLoading && setIsConfirming(false)}
        onConfirm={handleRecord}
      >
        <div className="p-6 flex flex-col gap-4 text-sm">
          <div className="flex flex-col gap-2">
            {items.map((row, index) => (
              <div key={index} className="flex flex-row justify-between gap-4">
                <span className="text-gray-600">
                  {priceOf(row.materialId)?.material.name}
                </span>
                <span className="font-semibold text-text-primary text-right">
                  {parseFloat(row.quantity)} {row.unit === "PIECE" ? "pcs" : "kg"}
                  {" · "}
                  {formatCurrency(
                    (priceOf(row.materialId)?.price ?? 0) * parseFloat(row.quantity),
                  )}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-row justify-between gap-4 border-t border-gray-200 pt-3">
            <span className="text-gray-600">Total</span>
            <span className="font-semibold text-text-primary">
              {formatCurrency(total)}
            </span>
          </div>
          <p className="text-gray-600">
            These materials will be taken out of the inventory. If the sale was
            recorded by mistake, you can void it later and the stock goes back.
          </p>
        </div>
      </ConfirmModal>,
      document.body,
    );

  return (
    <>
      {main}
      {summary}
    </>
  );
}
