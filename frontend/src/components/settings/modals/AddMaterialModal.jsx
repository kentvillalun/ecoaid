"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { CubeIcon } from "@heroicons/react/24/outline";
import { useFetch } from "@/hooks/useFetch";
import { toast } from "sonner";
import { useMutation } from "@/hooks/useMutation";

const UNIT_LABELS = { KG: "kg", LBS: "lbs", GRAMS: "gram", PIECE: "pcs" };

export function AddMaterialModal({
  isOpen,
  onClose,
  setIsModalOpen,
  handleMaterialRefetchCount,
}) {
  const { data } = useFetch({ url: "/api/material/categories/barangay" });
  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [categoryError, setCategoryError] = useState(null);
  const [nameError, setNameError] = useState(null);
  const [unitError, setUnitError] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  if (!isOpen) return null;

  const resetModal = () => {
    setCategory("");
    setName("");
    setUnit("");
    setCategoryError(null);
    setNameError(null);
    setUnitError(null);
    setIsConfirming(false);
    setIsModalOpen(false);
  };

  const trimmedName = name.trim();

  const categoryName = data?.categories?.find((c) => c.id === category)?.name;

  // checks the form, then asks for a confirmation before anything is saved
  const handleSubmit = () => {
    let hasError = false;

    if (!category || category === "") {
      setCategoryError("Category is required");
      hasError = true;
    } else {
      setCategoryError(null);
    }

    if (!trimmedName) {
      setNameError("Name is required");
      hasError = true;
    } else {
      setNameError(null);
    }

    if (!unit || unit === "") {
      setUnitError("Unit is required");
      hasError = true;
    } else {
      setUnitError(null);
    }

    if (hasError) return;

    setIsConfirming(true);
  };

  const handleAdd = async () => {
    if (isLoading) return;
    toast.loading("Adding material");

    const success = await makeRequest({
      url: "/api/settings/materials",
      body: {
        categoryId: category,
        name: trimmedName,
        defaultUnit: unit,
      },
    });

    if (success) {
      toast.dismiss();
      toast.success("Material added successfully");
      resetModal();
      handleMaterialRefetchCount();
    } else {
      toast.dismiss();
      setIsConfirming(false);
      toast.error(
        errorMessageRef.current ?? "Adding material failed. Please try again.",
      );
    }
  };

  const main = createPortal(
    <Modal
      isOpen={isOpen}
      onClose={() => {
        resetModal();
      }}
      icon={<CubeIcon className="w-6 stroke-accent" />}
      title="Add Material"
      subtitle="Register a new recyclable material for your barangay"
      confirmLabel="Review"
      confirmClassName="gradient-button"
      onConfirm={() => handleSubmit()}
    >
      <div className="p-6 flex flex-col gap-4">
        {/* Category */}
        <div className="flex flex-col gap-1">
          <label htmlFor="materialCategory" className="label">
            Category <span className="text-red-500">*</span>
          </label>
          <div className="input flex items-center mb-0">
            <select
              id="materialCategory"
              className="w-full outline-none"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setCategoryError(null)
              }}
            >
              <option value="" disabled hidden>
                Select category
              </option>
              {data?.categories?.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {categoryError && (
            <p className="text-error text-xs">{categoryError}</p>
          )}
        </div>

        {/* Name */}
        <div className="flex flex-col gap-1">
          <label htmlFor="materialName" className="label">
            Material name <span className="text-red-500">*</span>
          </label>
          <div className="input flex items-center mb-0">
            <input
              type="text"
              id="materialName"
              className="w-full outline-none"
              placeholder="e.g. Aluminum Cans"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setNameError(null)
              }}
            />
          </div>
          {nameError && <p className="text-error text-xs">{nameError}</p>}
        </div>

        {/* Unit */}
        <div className="flex flex-col gap-1">
          <label htmlFor="materialUnit" className="label">
            Default unit <span className="text-red-500">*</span>
          </label>
          <div className="input flex items-center mb-0">
            <select
              id="materialUnit"
              className="w-full outline-none"
              value={unit}
              onChange={(e) => {
                setUnit(e.target.value)
                setUnitError(null)
              }}
            >
              <option value="" disabled hidden>
                Select unit
              </option>
              <option value={"KG"}>kg</option>
              <option value={"LBS"}>lbs</option>
              <option value={"GRAMS"}>gram</option>
              <option value={"PIECE"}>pcs</option>
            </select>
          </div>
          {unitError && <p className="text-error text-xs">{unitError}</p>}
        </div>
      </div>
    </Modal>,
    document.body,
  );

  const summary =
    isConfirming &&
    createPortal(
      <ConfirmModal
        isOpen={true}
        title={"Add this material?"}
        subtitle={"Check the details before adding"}
        confirmLabel={"Add Material"}
        cancelLabel={"Go Back"}
        isLoading={isLoading}
        onClose={() => !isLoading && setIsConfirming(false)}
        onConfirm={handleAdd}
      >
        <div className="p-6 flex flex-col gap-3 text-sm">
          <div className="flex flex-row justify-between gap-4">
            <span className="text-gray-500">Material</span>
            <span className="font-semibold text-text-primary text-right">
              {trimmedName}
            </span>
          </div>
          <div className="flex flex-row justify-between gap-4">
            <span className="text-gray-500">Category</span>
            <span className="text-text-primary text-right">{categoryName}</span>
          </div>
          <div className="flex flex-row justify-between gap-4">
            <span className="text-gray-500">Unit</span>
            <span className="text-text-primary text-right">
              {UNIT_LABELS[unit]}
            </span>
          </div>
          <p className="text-xs text-gray-500 pt-2 border-t border-gray-100">
            The name and unit can't be edited later, because saved records
            depend on them. If something is wrong, retire the material and add
            it again. A material with no records can also be deleted.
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
