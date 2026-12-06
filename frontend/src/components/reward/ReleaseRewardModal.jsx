"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { TruckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useFetch } from "@/hooks/useFetch";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/formatCurrency";
import { handleUnauthorized } from "@/lib/handleUnauthorized";

const emptyBeneficiary = { firstName: "", middleName: "", lastName: "" };

const beneficiaryFields = [
  { name: "firstName", placeholder: "First name" },
  { name: "middleName", placeholder: "Middle name (NA if none)" },
  { name: "lastName", placeholder: "Last name" },
];

export const ReleaseRewardModal = ({
  isOpen,
  onClose,
  handleReleasesRefetchCount,
  handleSummaryRefetchCount,
  handleItemsRefetchCount,
}) => {
  const [programId, setProgramId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedResident, setSelectedResident] = useState(null);
  const [beneficiary, setBeneficiary] = useState(emptyBeneficiary);
  const [beneficiaryError, setBeneficiaryError] = useState(null);

  const [items, setItems] = useState([{ rewardItemId: "", quantity: "" }]);

  const [programError, setProgramError] = useState(null);
  const [residentError, setResidentError] = useState(null);
  const [itemsError, setItemsError] = useState(null);

  const { data: programsData } = useFetch({ url: "/api/redemption/programs" });
  // reward items are fetched for the picked program only, and again every
  // time a program is picked, so the items and their available stock are
  // never older than the moment the program was chosen
  const { data: rewardItemsData, isLoading: isRewardItemsLoading } = useFetch({
    url: programId ? `/api/rewards?programId=${programId}` : null,
  });
  const { makeRequest, errorMessageRef, isLoading } = useMutation();
  // true while the "Release this reward?" summary is open
  const [isConfirming, setIsConfirming] = useState(false);

  const activePrograms =
    programsData?.programs?.filter((p) => p.isActive) ?? [];

  // a released reward's pointCost/quantity is a plain number either way —
  // whether it means points or pesos depends on the program it belongs to
  const isCashMode =
    activePrograms.find((p) => p.id === programId)?.isCashMode ?? false;

  // a program that is not continuous gives one reward per beneficiary,
  // so staff have to say who the reward is for
  const isOneTime =
    activePrograms.find((p) => p.id === programId)?.allowDuplicates === false;

  // reward items belong to a single program, so once a program is picked
  // only its own items can be released against it
  const rewardItems = (rewardItemsData?.rewardItems ?? []).filter(
    (item) => item.programId === programId,
  );

  // resident points are scoped per program, so search can only run once
  // a program is selected, and rewards can only be released to residents
  // who have earned points under that same program
  useEffect(() => {
    if (!searchQuery || !programId) return;

    const timeout = setTimeout(async () => {
      const res = await fetch(
        `/api/rewards/residents/search?name=${encodeURIComponent(searchQuery)}&programId=${programId}`,
        {
          credentials: "include",
        },
      );

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      setSearchResults(data.residents ?? []);
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery, programId]);

  // a previously selected resident/points and reward item picks no
  // longer apply once the program changes
  const handleProgramChange = (e) => {
    setProgramId(e.target.value);
    setSelectedResident(null);
    setSearchQuery("");
    setSearchResults([]);
    setItemsError(null);
    setItems([{ rewardItemId: "", quantity: "" }]);
    setBeneficiary(emptyBeneficiary);
    setBeneficiaryError(null);
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    // editing the text means the earlier pick no longer matches it
    setSelectedResident(null);
    if (!value) setSearchResults([]);
  };

  const resetModal = () => {
    setProgramId("");
    setSearchQuery("");
    setSearchResults([]);
    setSelectedResident(null);
    setItems([{ rewardItemId: "", quantity: "" }]);
    setProgramError(null);
    setResidentError(null);
    setItemsError(null);
    setBeneficiary(emptyBeneficiary);
    setBeneficiaryError(null);
    setIsConfirming(false);
  };

  const removeRow = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateRow = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  const totalPointCost = items.reduce((sum, row) => {
    const item = rewardItems.find((r) => r.id === row.rewardItemId);
    if (!item || !row.quantity) return sum;
    return sum + item.pointCost * row.quantity;
  }, 0);

  const onSubmit = () => {
    let hasError = false;

    if (!programId) {
      setProgramError("Select a program");
      hasError = true;
    } else {
      setProgramError(null);
    }

    if (!selectedResident) {
      setResidentError(
        searchQuery.trim() ? "Resident not found" : "Select a resident",
      );
      hasError = true;
    } else {
      setResidentError(null);
    }

    if (isOneTime && Object.values(beneficiary).some((n) => !n.trim())) {
      setBeneficiaryError(
        "Enter the beneficiary's first, middle and last name",
      );
      hasError = true;
    } else {
      setBeneficiaryError(null);
    }

    // the first row asking for more than what is left in stock
    const overStockedRow = items.find((row) => {
      const item = rewardItems.find((r) => r.id === row.rewardItemId);
      return item && row.quantity > item.available;
    });
    const overStockedItem = rewardItems.find(
      (r) => r.id === overStockedRow?.rewardItemId,
    );

    if (items.length === 0) {
      setItemsError("Add at least one item");
      hasError = true;
    } else if (
      items.some(
        (row) =>
          !row.rewardItemId ||
          !Number.isInteger(Number(row.quantity)) ||
          !(Number(row.quantity) > 0),
      )
    ) {
      setItemsError("Complete all items with a whole-number quantity above 0");
      hasError = true;
    } else if (overStockedItem) {
      setItemsError(
        overStockedItem.available > 0
          ? `Only ${overStockedItem.available} ${overStockedItem.name} left`
          : `${overStockedItem.name} is out of stock`,
      );
      hasError = true;
    } else if (selectedResident && totalPointCost > selectedResident.points) {
      // the server checks this too; saying it here tells staff why
      const format = (value) =>
        isCashMode ? formatCurrency(value) : `${value} pts`;
      setItemsError(
        `Not enough points. Needs ${format(totalPointCost)}, has ${format(selectedResident.points)}`,
      );
      hasError = true;
    } else {
      setItemsError(null);
    }

    if (hasError) return;

    setIsConfirming(true);
  };

  const handleRelease = async () => {
    if (isLoading) return;
    toast.loading("Releasing reward");

    const success = await makeRequest({
      url: "/api/rewards/release",
      body: {
        residentId: selectedResident.id,
        programId,
        ...(isOneTime ? beneficiary : {}),
        items: items.map((row) => ({
          rewardItemId: row.rewardItemId,
          quantity: parseFloat(row.quantity),
        })),
      },
    });

    if (success) {
      toast.dismiss();
      toast.success("Reward released");
      handleReleasesRefetchCount();
      handleSummaryRefetchCount();
      handleItemsRefetchCount();
      resetModal();
      onClose();
    } else {
      toast.dismiss();
      toast.error(errorMessageRef.current ?? "Releasing reward failed");
      setIsConfirming(false);
    }
  };

  if (!isOpen) return null;

  const main = createPortal(
    <Modal
      isOpen={isOpen}
      onClose={() => {
        resetModal();
        onClose();
      }}
      icon={<TruckIcon className="w-6 stroke-accent" />}
      title="Release Reward"
      subtitle="Search for a resident and release reward items"
      confirmLabel="Review"
      confirmClassName="gradient-button"
      onConfirm={onSubmit}
    >
      <div className="p-6 flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
          <div className="flex flex-col gap-1">
            <label className="label">
              Program <span className="text-red-500">*</span>
            </label>
            <div className="input flex items-center mb-0">
              <select
                className="w-full outline-none"
                value={programId}
                onChange={(e) => {
                  handleProgramChange(e);
                  setProgramError(null);
                }}
              >
                <option value="" disabled hidden>
                  Select program
                </option>
                {activePrograms.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            {programError && (
              <p className="text-xs text-red-500 text-start">{programError}</p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="label">
              Resident <span className="text-red-500">*</span>
            </label>
            <div className="input flex flex-row items-center relative mb-0 gap-2">
              <input
                type="text"
                className="w-full outline-none "
                placeholder={
                  programId
                    ? "Search registered resident"
                    : "Select program first"
                }
                disabled={!programId}
                value={searchQuery}
                onChange={(e) => {
                  handleSearchChange(e);
                  setResidentError(null);
                }}
              />

              {selectedResident && (
                <span className="text-xs font-medium text-accent bg-accent-light rounded-3xl py-1 px-2 text-nowrap ">
                  {isCashMode
                    ? formatCurrency(selectedResident.points)
                    : `${selectedResident.points} pts`}
                </span>
              )}
              {selectedResident && (
                <button
                  className=" hover:cursor-pointer"
                  type="button"
                  onClick={() => {
                    setSelectedResident(null);
                    setSearchQuery("");
                  }}
                >
                  <XMarkIcon className="w-5 stroke-gray-400" />
                </button>
              )}
              {searchQuery && !selectedResident && (
                <div className="absolute bg-surface flex flex-col w-full items-start z-40 rounded-lg new-border text-sm py-2.5 top-11.5 left-0">
                  {searchResults.length > 0 ? (
                    searchResults.map((r) => (
                      <div
                        key={r.id}
                        className="px-3.5 hover:cursor-pointer hover:bg-gray-50 w-full py-1 flex flex-row items-center justify-between"
                        onClick={() => {
                          setSelectedResident(r);
                          setSearchQuery(r.name);
                          setResidentError(null);
                        }}
                      >
                        <p className="text-text-primary">{r.name}</p>
                        <p className="text-xs text-gray-500">
                          {isCashMode
                            ? formatCurrency(r.points)
                            : `${r.points} pts`}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="px-3.5 py-1 text-gray-500">
                      No registered resident found
                    </p>
                  )}
                </div>
              )}
            </div>
            {residentError && (
              <p className="text-xs text-red-500 text-start">{residentError}</p>
            )}
          </div>
        </div>

        {isOneTime && (
          <div className="flex flex-col gap-1">
            <label className="label">
              Beneficiary <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-col gap-2">
              {beneficiaryFields.map((field) => (
                <div key={field.name} className="input mb-0">
                  <input
                    type="text"
                    className="w-full outline-none"
                    placeholder={field.placeholder}
                    value={beneficiary[field.name]}
                    onChange={(e) => {
                      setBeneficiary({
                        ...beneficiary,
                        [field.name]: e.target.value,
                      });
                      setBeneficiaryError(null);
                    }}
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-text-secondary text-start">
              This program gives one reward per beneficiary.
            </p>
            {beneficiaryError && (
              <p className="text-xs text-red-500 text-start">
                {beneficiaryError}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label className="label">
            Reward items <span className="text-red-500">*</span>
          </label>

          <div className="flex flex-col gap-3">
            {items.map((row, index) => {
              const selectedItem = rewardItems.find(
                (r) => r.id === row.rewardItemId,
              );

              return (
                <div
                  key={index}
                  className="new-border bg-surface rounded-xl p-4"
                >
                  <div className="flex flex-row items-center justify-between mb-3">
                    <span className="text-sm font-medium text-gray-700">
                      Item {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        removeRow(index);
                        setItemsError(null);
                      }}
                      className="hover:cursor-pointer"
                      disabled={items.length === 1}
                    >
                      <XMarkIcon className="w-5 stroke-gray-400" />
                    </button>
                  </div>
                  <div className="flex flex-row  gap-2">
                    <div className="input mb-2 flex items-center">
                      <select
                        className="w-full outline-none"
                        disabled={!programId}
                        onChange={(e) => {
                          updateRow(index, "rewardItemId", e.target.value);
                          setItemsError(null);
                        }}
                        value={row.rewardItemId}
                      >
                        <option value="" disabled hidden>
                          {!programId
                            ? "Select program first"
                            : isRewardItemsLoading
                              ? "Loading reward items"
                              : rewardItems.length === 0
                                ? "No reward items in this program"
                                : "Select reward item"}
                        </option>
                        {rewardItems.map((r) => (
                          <option
                            value={r.id}
                            key={r.id}
                            disabled={r.available <= 0}
                          >
                            {r.available > 0
                              ? `${r.name} (${r.available} available)`
                              : `${r.name} (out of stock)`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-row gap-2">
                      <div className="flex-1 input flex items-center gap-2">
                        <input
                          type="number"
                          className="w-full outline-none flex-1"
                          min={0}
                          placeholder="e.g. 1"
                          onChange={(e) => {
                            updateRow(index, "quantity", e.target.value);
                            setItemsError(null);
                          }}
                          value={row.quantity}
                        />
                        <label className="text-sm text-nowrap">
                          {isCashMode
                            ? `${formatCurrency(selectedItem?.pointCost ?? 0)}/item`
                            : `${selectedItem?.pointCost ?? 0} pts/item`}
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {itemsError && (
            <p className="text-xs text-red-500 text-start">{itemsError}</p>
          )}

          <div className="min-w-full border-t border-gray-200 mt-3 flex flex-col gap-3 pt-3">
            <div className="flex flex-row items-center justify-between">
              <label className="text-sm text-gray-700 flex">
                {isCashMode ? "Total Cost" : "Total Point Cost"}
              </label>
              <p className="text-gray-700 font-semibold">
                {isCashMode
                  ? formatCurrency(totalPointCost)
                  : `${totalPointCost} pts`}
              </p>
            </div>
            <button
              className="py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:cursor-pointer flex flex-row items-center justify-center gap-1 min-w-full"
              type="button"
              onClick={() =>
                setItems([...items, { rewardItemId: "", quantity: "" }])
              }
            >
              <p>Add row</p>
            </button>
          </div>
        </div>
      </div>
    </Modal>,
    document.body,
  );

  const format = (value) => (isCashMode ? formatCurrency(value) : `${value} pts`);
  const programName = activePrograms.find((p) => p.id === programId)?.name;
  const beneficiaryName = [
    beneficiary.firstName,
    beneficiary.middleName,
    beneficiary.lastName,
  ]
    .map((n) => n.trim())
    .join(" ");

  const summary =
    isConfirming &&
    createPortal(
      <ConfirmModal
        isOpen={true}
        title={"Release this reward?"}
        subtitle={`${selectedResident?.name} · ${programName}`}
        confirmLabel={"Release Reward"}
        isLoading={isLoading}
        onClose={() => !isLoading && setIsConfirming(false)}
        onConfirm={handleRelease}
      >
        <div className="p-6 flex flex-col gap-4 text-sm">
          <div className="flex flex-col gap-2">
            {items.map((row, index) => {
              const item = rewardItems.find((r) => r.id === row.rewardItemId);
              return (
                <div key={index} className="flex flex-row justify-between gap-4">
                  <span className="text-gray-600">
                    {item?.name} × {Number(row.quantity)}
                  </span>
                  <span className="font-semibold text-text-primary text-right">
                    {format((item?.pointCost ?? 0) * Number(row.quantity))}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex flex-col gap-2 border-t border-gray-200 pt-3">
            <div className="flex flex-row justify-between gap-4">
              <span className="text-gray-600">Deducting</span>
              <span className="font-semibold text-text-primary">
                {format(totalPointCost)}
              </span>
            </div>
            <div className="flex flex-row justify-between gap-4">
              <span className="text-gray-600">
                {selectedResident?.name}&apos;s balance
              </span>
              <span className="font-semibold text-text-primary">
                {format(selectedResident?.points)} →{" "}
                {format(selectedResident?.points - totalPointCost)}
              </span>
            </div>
          </div>
          {isOneTime && (
            <p className="text-gray-600">
              This reward is for {beneficiaryName}. This program gives one
              reward per beneficiary, so they can&apos;t receive another unless
              all of their releases here are deleted.
            </p>
          )}
          <p className="text-gray-600">
            The points are spent and the stock goes down right away. If it was
            a mistake, you can delete the release and both come back.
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
};
