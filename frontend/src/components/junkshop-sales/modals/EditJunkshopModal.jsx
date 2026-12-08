"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Spinner } from "@/components/ui/Spinner";
import { BuildingStorefrontIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useFetch } from "@/hooks/useFetch";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

const UNIT_LABELS = { KG: "kg", GRAMS: "gram", LBS: "lbs", PIECE: "pcs" };

export function EditJunkshopModal({ junkshopId, onClose, handleRefetchCount }) {
  const { data, isError } = useFetch({
    url: `/api/junkshop-sales/junkshop/${junkshopId}`,
  });
  const { data: materialData } = useFetch({ url: "/api/material/barangay" });

  // the form starts from the saved junkshop, so wait until it is loaded
  if (!data?.junkshop) {
    return createPortal(
      <Modal
        isOpen={true}
        onClose={onClose}
        icon={<BuildingStorefrontIcon className="w-6 stroke-accent" />}
        title="Edit Junkshop"
        subtitle="Update this junkshop partner and its price listing"
        confirmLabel="Close"
        confirmClassName="gradient-button"
        onConfirm={onClose}
      >
        <div className="p-6 flex justify-center">
          {isError ? (
            <p className="text-sm text-gray-500">
              Unable to load this junkshop. Please try again.
            </p>
          ) : (
            <Spinner />
          )}
        </div>
      </Modal>,
      document.body,
    );
  }

  return (
    <EditJunkshopForm
      junkshopId={junkshopId}
      junkshop={data.junkshop}
      materials={materialData?.materials ?? []}
      onClose={onClose}
      handleRefetchCount={handleRefetchCount}
    />
  );
}

function EditJunkshopForm({
  junkshopId,
  junkshop,
  materials,
  onClose,
  handleRefetchCount,
}) {
  const [name, setName] = useState(junkshop.name ?? "");
  const [description, setDescription] = useState(junkshop.description ?? "");
  const [location, setLocation] = useState(junkshop.location ?? "");
  const [isAvailable, setIsAvailable] = useState(junkshop.isAvailable);
  const [priceItems, setPriceItems] = useState(
    junkshop.priceItems.map((item) => ({
      materialId: item.material.id,
      price: String(item.price),
      unit: item.unit,
    })),
  );
  const [nameError, setNameError] = useState(null);
  const [priceItemError, setPriceItemError] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const addPriceItem = () =>
    setPriceItems((prev) => [
      ...prev,
      { materialId: "", price: "", unit: "KG" },
    ]);

  const removePriceItem = (index) =>
    setPriceItems((prev) => prev.filter((_, i) => i !== index));

  const updatePriceItem = (index, field, value) => {
    const updated = [...priceItems];
    updated[index] = { ...updated[index], [field]: value };
    setPriceItems(updated);
  };

  const trimmedName = name.trim();
  const trimmedDescription = (description ?? "").trim();
  const trimmedLocation = (location ?? "").trim();

  // what the staff are about to change that matters: availability and prices.
  // Name, description and location edits save without a summary.
  const materialNames = Object.fromEntries([
    ...materials.map((m) => [m.id, m.name]),
    ...junkshop.priceItems.map((item) => [item.material.id, item.material.name]),
  ]);
  const savedPrices = Object.fromEntries(
    junkshop.priceItems.map((item) => [item.material.id, item]),
  );
  const priceChanges = [];
  priceItems.forEach((row) => {
    const saved = savedPrices[row.materialId];
    const price = parseFloat(row.price);
    if (!saved) {
      priceChanges.push({ id: row.materialId, kind: "added", to: row });
    } else if (price !== Number(saved.price) || row.unit !== saved.unit) {
      priceChanges.push({
        id: row.materialId,
        kind: "changed",
        from: saved,
        to: row,
      });
    }
  });
  junkshop.priceItems.forEach((item) => {
    if (!priceItems.some((row) => row.materialId === item.material.id)) {
      priceChanges.push({ id: item.material.id, kind: "removed", from: item });
    }
  });
  const availabilityChanged = isAvailable !== junkshop.isAvailable;
  const needsConfirm = availabilityChanged || priceChanges.length > 0;

  const handleSubmit = () => {
    let hasError = false;

    if (!trimmedName) {
      setNameError("Junkshop name is required");
      hasError = true;
    } else {
      setNameError(null);
    }

    if (priceItems.length === 0) {
      setPriceItemError("Please add at least one price item");
      hasError = true;
    } else if (
      priceItems.some((row) => !row.materialId || !(parseFloat(row.price) > 0))
    ) {
      setPriceItemError(
        "Please complete all material rows with a price above 0",
      );
      hasError = true;
    } else {
      setPriceItemError(null);
    }

    if (hasError) return;

    if (needsConfirm) {
      setIsConfirming(true);
      return;
    }

    handleSave();
  };

  const handleSave = async () => {
    if (isLoading) return;
    toast.loading("Saving junkshop");

    const success = await makeRequest({
      method: "PATCH",
      url: `/api/junkshop-sales/junkshop/${junkshopId}`,
      body: {
        name: trimmedName,
        description: trimmedDescription,
        location: trimmedLocation,
        isAvailable,
        priceItems: priceItems.map((item) => ({
          ...item,
          price: parseFloat(item.price),
        })),
      },
    });

    toast.dismiss();

    if (success) {
      toast.success("Junkshop updated");
      onClose();
      handleRefetchCount();
    } else {
      setIsConfirming(false);
      toast.error(errorMessageRef.current ?? "Updating junkshop failed");
    }
  };

  const main = createPortal(
    <Modal
      isOpen={true}
      onClose={onClose}
      icon={<BuildingStorefrontIcon className="w-6 stroke-accent" />}
      title="Edit Junkshop"
      subtitle="Update this junkshop partner and its price listing"
      confirmLabel="Save"
      confirmClassName="gradient-button"
      onConfirm={() => handleSubmit()}
    >
      <div className="p-6 flex flex-col gap-4">
        {/* Name */}
        <div className="flex flex-col gap-1">
          <label htmlFor="editJunkshopName" className="label">
            Name <span className="text-red-500">*</span>
          </label>
          <div className="input flex items-center mb-0">
            <input
              type="text"
              id="editJunkshopName"
              className="w-full outline-none"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(null);
              }}
            />
          </div>
          {nameError && <p className="text-red-400 text-xs">{nameError}</p>}
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1">
          <label htmlFor="editJunkshopDescription" className="label">
            Description
          </label>
          <textarea
            id="editJunkshopDescription"
            className="input mb-0 max-h-none resize-none"
            rows={3}
            placeholder="Optional notes about this junkshop"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          ></textarea>
        </div>

        {/* Location */}
        <div className="flex flex-col gap-1">
          <label htmlFor="editJunkshopLocation" className="label">
            Location
          </label>
          <div className="input flex items-center mb-0">
            <input
              type="text"
              id="editJunkshopLocation"
              className="w-full outline-none"
              placeholder="Optional address or landmark"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </div>

        {/* Availability */}
        <div className="min-w-full flex flex-row items-center justify-between">
          <div className="flex flex-col gap-1">
            <p className="label text-sm">Available</p>
            <p className="text-gray-500 text-xs">
              Shown as Available or Unavailable on the junkshop list
            </p>
          </div>
          <button
            className={`flex items-start ${
              isAvailable
                ? "justify-end bg-green-500/70"
                : "justify-start bg-[#EFEFEF] dark:bg-gray-300"
            } min-w-12 p-1 rounded-full shadow-inner duration-200 transition-all ease-out`}
            role="switch"
            type="button"
            aria-checked={isAvailable}
            onClick={() => setIsAvailable(!isAvailable)}
          >
            <span className="h-5 w-5 shadow rounded-full bg-white"></span>
          </button>
        </div>

        {/* Price Items */}
        <div className="flex flex-col gap-1">
          <label className="label">
            Price Items <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-col gap-3">
            {priceItems.map((item, index) => (
              <div key={index} className="new-border bg-surface rounded-xl p-4">
                <div className="flex flex-row items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-700">
                    Material {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      removePriceItem(index);
                      setPriceItemError(null);
                    }}
                    disabled={priceItems.length <= 1}
                    className="hover:cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <XMarkIcon className="w-5 stroke-gray-400" />
                  </button>
                </div>

                <div className="input flex items-center">
                  <select
                    className="w-full outline-none"
                    value={item.materialId}
                    onChange={(e) => {
                      updatePriceItem(index, "materialId", e.target.value);
                      setPriceItemError(null);
                    }}
                  >
                    <option value="" disabled hidden>
                      Select material
                    </option>
                    {materials.map((m) => (
                      <option
                        value={m.id}
                        key={m.id}
                        disabled={priceItems.some(
                          (p, i) => i !== index && p.materialId === m.id,
                        )}
                      >
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-row gap-2">
                  <div className="input flex-1 flex items-center mb-0">
                    <input
                      type="number"
                      className="w-full outline-none flex-1"
                      min={0}
                      placeholder="Price, e.g. 15"
                      value={item.price}
                      onChange={(e) => {
                        updatePriceItem(index, "price", e.target.value);
                        setPriceItemError(null);
                      }}
                    />
                  </div>
                  <div className="input w-24 flex items-center mb-0">
                    <select
                      className="w-full outline-none"
                      value={item.unit}
                      onChange={(e) => {
                        updatePriceItem(index, "unit", e.target.value);
                        setPriceItemError(null);
                      }}
                    >
                      <option value="KG">kg</option>
                      <option value="LBS">lbs</option>
                      <option value="GRAMS">gram</option>
                      <option value="PIECE">pcs</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {priceItemError && (
            <p className="text-red-400 text-xs">{priceItemError}</p>
          )}

          <button
            type="button"
            onClick={addPriceItem}
            className="mt-3 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:cursor-pointer flex flex-row items-center justify-center gap-2 min-w-full"
          >
            <p className="text-gray-700">Add price item</p>
          </button>
        </div>
      </div>
    </Modal>,
    document.body,
  );

  const priceText = (item) => `₱${Number(item.price)}/${UNIT_LABELS[item.unit]}`;

  const summary =
    isConfirming &&
    createPortal(
      <ConfirmModal
        isOpen={true}
        title={"Save these changes?"}
        subtitle={junkshop.name}
        confirmLabel={"Save Changes"}
        cancelLabel={"Go Back"}
        isLoading={isLoading}
        onClose={() => !isLoading && setIsConfirming(false)}
        onConfirm={handleSave}
      >
        <div className="p-6 flex flex-col gap-3 text-sm">
          {availabilityChanged && (
            <div className="flex flex-col gap-1">
              <div className="flex flex-row justify-between gap-4">
                <span className="text-gray-500">Availability</span>
                <span className="font-semibold text-text-primary">
                  {junkshop.isAvailable ? "Available" : "Unavailable"} →{" "}
                  {isAvailable ? "Available" : "Unavailable"}
                </span>
              </div>
              {!isAvailable && (
                <p className="text-xs text-amber-700">
                  An unavailable junkshop is not offered when recording a sale.
                </p>
              )}
            </div>
          )}
          {priceChanges.length > 0 && (
            <div className="flex flex-col gap-1 pt-2 border-t border-gray-100 first:pt-0 first:border-t-0">
              <span className="text-gray-500">Price list</span>
              {priceChanges.map((change) => (
                <div
                  key={change.id}
                  className="flex flex-row justify-between gap-4"
                >
                  <span className="text-text-primary">
                    {materialNames[change.id] ?? "Material"}
                  </span>
                  <span className="text-text-primary tabular-nums text-right">
                    {change.kind === "added" && `New ${priceText(change.to)}`}
                    {change.kind === "removed" &&
                      `${priceText(change.from)} → removed`}
                    {change.kind === "changed" &&
                      `${priceText(change.from)} → ${priceText(change.to)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
          {priceChanges.length > 0 && (
            <p className="text-xs text-gray-500 pt-2 border-t border-gray-100">
              Sales already recorded keep the price they were sold at. The new
              prices only apply to sales recorded from now on.
            </p>
          )}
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
