"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { GiftIcon } from "@heroicons/react/24/outline";
import { useFetch } from "@/hooks/useFetch";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";

const MOCK_PROGRAMS = [
  { id: "p1", name: "Sitio Clean-Up Drive" },
  { id: "p2", name: "Community Buyback Rewards" },
  { id: "p3", name: "School Support Program" },
  { id: "p4", name: "Senior Citizen Assistance" },
];

const CATEGORY_OPTIONS = [
  { value: "MEDICINE", label: "Medicine" },
  { value: "GOODS", label: "Goods" },
  { value: "SCHOOL_SUPPLIES", label: "School Supplies" },
  { value: "SERVICES", label: "Services" },
  { value: "OTHERS", label: "Others" },
];

export const AddRewardItemModal = ({
  isOpen,
  setIsModalOpen,
  handleRewardItemsRefetchCount,
  handleSummaryRefetchCount,
  // set when an existing item is being fixed. The page gives the modal a new
  // key for each item, so these start filled in.
  editingItem = null,
}) => {
  const [programId, setProgramId] = useState(editingItem?.programId ?? "");
  const [name, setName] = useState(editingItem?.name ?? "");
  const [category, setCategory] = useState(editingItem?.category ?? "");
  const [quantity, setQuantity] = useState(
    editingItem ? String(editingItem.quantity) : "",
  );
  const [pointCost, setPointCost] = useState(
    editingItem ? String(editingItem.pointCost) : "",
  );
  const [nameError, setNameError] = useState(null);
  const [quantityError, setQuantityError] = useState(null);
  const [pointCostError, setPointCostError] = useState(null);
  const [programError, setProgramError] = useState(null);
  const [categoryError, setCategoryError] = useState(null);

  const { data: programData } = useFetch({ url: "/api/redemption/programs" });
  const { makeRequest, errorMessageRef } = useMutation();

  // once a resident received this item, its point cost is locked and the
  // quantity can't go below what was released
  const released = editingItem?.released ?? 0;

  const activePrograms = programData?.programs?.filter(
    (p) => p?.isActive === true,
  );

  const resetModal = () => {
    setProgramId("");
    setName("");
    setCategory("");
    setQuantity("");
    setPointCost("");
    setNameError(null);
    setQuantityError(null);
    setPointCostError(null);
    setProgramError(null);
    setCategoryError(null);
  };

  const trimmedName = name.trim();

  const onSubmit = async () => {
    let hasError = false;

    if (programId === "" || programId === null) {
      setProgramError("Program is required");
      hasError = true;
    } else {
      setProgramError(null);
    }

    if (trimmedName === "" || trimmedName === null) {
      setNameError("Name is required");
      hasError = true;
    } else {
      setNameError(null);
    }

    if (category === "" || category === null) {
      setCategoryError("Category is required");
      hasError = true;
    } else {
      setCategoryError(null);
    }

    const quantityNumber = Number(quantity);
    if (quantity <= 0 || !Number.isInteger(quantityNumber)) {
      setQuantityError("Quantity must be a whole number greater than 0");
      hasError = true;
    } else if (quantityNumber < released) {
      setQuantityError(`Can't be lower than ${released}, already released`);
      hasError = true;
    } else {
      setQuantityError(null);
    }

    if (pointCost <= 0 || pointCost === null) {
      setPointCostError("Point cost must be greater than 0");
      hasError = true;
    } else {
      setPointCostError(null);
    }

    if (hasError) return;

    toast.loading(editingItem ? "Saving changes" : "Adding reward item");

    const success = await makeRequest({
      url: editingItem ? `/api/rewards/${editingItem.id}` : "/api/rewards",
      method: editingItem ? "PATCH" : "POST",
      body: {
        programId,
        name: trimmedName,
        category,
        quantity: parseFloat(quantity),
        pointCost: parseFloat(pointCost),
      },
    });

    if (success) {
      toast.dismiss();
      toast.success(
        editingItem ? "Reward item updated" : "Reward item successfully added",
      );
      resetModal();
      setIsModalOpen(false);
      handleRewardItemsRefetchCount();
      handleSummaryRefetchCount();
    } else {
      toast.dismiss();
      toast.error(
        errorMessageRef.current ??
          (editingItem
            ? "Saving changes failed. Please try again."
            : "Adding reward item failed. Please try again."),
      );
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setIsModalOpen(false);
        resetModal();
      }}
      icon={<GiftIcon className="w-6 stroke-accent" />}
      title={editingItem ? "Edit Reward Item" : "Add Reward Item"}
      subtitle={
        editingItem
          ? "Fix the details of this reward item"
          : "Add a new reward item to stock"
      }
      confirmLabel={editingItem ? "Save Changes" : "Add Item"}
      confirmClassName="gradient-button"
      onConfirm={onSubmit}
    >
      <div className="p-6 flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="programId" className="label">
            Program <span className="text-red-500">*</span>
          </label>
          {editingItem ? (
            <input
              type="text"
              id="programId"
              className="input mb-0 disabled:bg-gray-100"
              value={editingItem.programName}
              disabled
            />
          ) : (
            <div className="input">
              <select
                id="programId"
                className="w-full outline-none"
                value={programId}
                onChange={(e) => {
                  setProgramId(e.target.value);
                  setProgramError(null);
                }}
              >
                <option value="" disabled hidden>
                  Select program
                </option>
                {activePrograms?.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {programError && (
            <p className="text-xs text-red-500">{programError}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="name" className="label">
              Reward Item Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              className="input"
              placeholder="Input reward item name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(null);
              }}
            />
            {nameError && <p className="text-xs text-red-500">{nameError}</p>}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="category" className="label">
              Category <span className="text-red-500">*</span>
            </label>
            <div className="input">
              <select
                id="category"
                className="w-full outline-none"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setCategoryError(null);
                }}
              >
                <option value="" disabled hidden>
                  Select category
                </option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option value={c.value} key={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            {categoryError && (
              <p className="text-xs text-red-500">{categoryError}</p>
            )}
          </div>
        </div>

        <div className="flex flex-row gap-3">
          <div className="flex flex-col gap-1 flex-1">
            <label htmlFor="quantity" className="label">
              Quantity <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              id="quantity"
              className="input"
              placeholder="e.g. 50"
              min={released}
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value);
                setQuantityError(null);
              }}
            />
            {quantityError && (
              <p className="text-xs text-red-500">{quantityError}</p>
            )}
            {released > 0 && !quantityError && (
              <p className="text-xs text-gray-500">
                At least {released}, already released
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1 flex-1">
            <label htmlFor="pointCost" className="label">
              Point Cost <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              id="pointCost"
              className="input"
              placeholder="e.g. 100"
              min={0}
              disabled={released > 0}
              value={pointCost}
              onChange={(e) => {
                setPointCost(e.target.value);
                setPointCostError(null);
              }}
            />
            {pointCostError && (
              <p className="text-xs text-red-500">{pointCostError}</p>
            )}
            {released > 0 && (
              <p className="text-xs text-gray-500">
                Locked, it was already released at this cost
              </p>
            )}
          </div>
        </div>
      </div>
    </Modal>,
    document.body,
  );
};
