"use client";

import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Bars3BottomLeftIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useForm } from "react-hook-form";
import * as yup from "yup";
import { yupResolver } from "@hookform/resolvers/yup";
import { useMutation } from "@/hooks/useMutation";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatCurrency } from "@/lib/formatCurrency";
import { handleUnauthorized } from "@/lib/handleUnauthorized";
import { formatQty } from "@/lib/formatQty";

const schema = yup.object().shape({
  programId: yup.string().required("Program is required"),
});

const unitLabel = (unit) => (unit === "PIECE" ? "pcs" : unit?.toLowerCase());

export const RecordTransactionModal = ({
  isTransactionModalOpen,
  setIsTransactionModalOpen,
  setTransactionRefetchCount,
  data,
  preselectedProgram,
  currentBarangayData,
}) => {
  const { makeRequest, isLoading, error, isError, errorMessageRef } =
    useMutation();
  const url = "/api/redemption/transactions";

  const filteredData = data?.filter((d) => d.isActive === true);

  const [materialRows, setMaterialRows] = useState([
    { programMaterialId: "", amount: "" },
  ]);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedResident, setSelectedResident] = useState(null);
  // set once the form passes validation; the summary confirm saves it
  const [pendingRecord, setPendingRecord] = useState(null);

  const {
    register,
    formState: { errors },
    handleSubmit,
    watch,
    setValue,
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      programId: "",
    },
    mode: "onTouched",
  });

  useEffect(() => {
    if (preselectedProgram) {
      setValue("programId", preselectedProgram.id);
    }
  }, [preselectedProgram]);

  const selectedProgramId = watch("programId");
  const selectedProgram =
    preselectedProgram ?? filteredData?.find((p) => p.id === selectedProgramId);
  const activeProgramId = selectedProgram?.id ?? "";
  const [materialRowsError, setMaterialRowsError] = useState(null);
  const [residentError, setResidentError] = useState(null);

  const validateExtras = () => {
    let hasError = false;

    if (!selectedResident) {
      setResidentError(
        searchQuery.trim()
          ? "Resident not found. Please select a registered resident from the search results"
          : "Please select a resident",
      );
      hasError = true;
    } else {
      setResidentError(null);
    }

    if (
      materialRows.length === 0 ||
      materialRows.some((row) => !row.programMaterialId || !row.amount)
    ) {
      setMaterialRowsError("Complete at least one material item");
      hasError = true;
    } else if (materialRows.some((row) => !(parseFloat(row.amount) > 0))) {
      setMaterialRowsError("Material amounts should be greater than 0");
      hasError = true;
    } else {
      setMaterialRowsError(null);
    }

    return !hasError;
  };

  const onInvalid = () => {
    validateExtras();
  };

  // the form is valid: show the summary, nothing is saved yet
  const onSubmit = (formData) => {
    if (!validateExtras()) return;
    setPendingRecord({ programId: formData.programId });
  };

  // the summary was confirmed: the only place that saves the transaction
  const handleRecord = async () => {
    if (isLoading) return;

    toast.loading("Creating transaction");

    const success = await makeRequest({
      url,
      body: {
        programId: pendingRecord.programId,
        residentId: selectedResident.id,
        items: materialRows.map((row) => ({
          ...row,
          amount: parseFloat(row.amount),
        })),
      },
    });
    setPendingRecord(null);

    if (success) {
      toast.dismiss();
      toast.success("Transaction created");
      setTransactionRefetchCount((prev) => prev + 1);
      setMaterialRows([{ programMaterialId: "", amount: "" }]);
      setSelectedResident(null);
      setSearchQuery("");
      setIsTransactionModalOpen(false);
    } else {
      toast.dismiss();
      toast.error(errorMessageRef.current ?? "Creating transaction failed");
    }
  };

  const removeRow = (index) => {
    const removed = materialRows.filter((m, i) => i !== index);
    setMaterialRows(removed);
  };

  const updateRow = (index, field, value) => {
    const updated = [...materialRows];
    updated[index][field] = value;
    setMaterialRows(updated);
  };

  const totalValue = materialRows.reduce((sum, row) => {
    const material = selectedProgram?.programMaterial.find(
      (p) => p.id === row.programMaterialId,
    );
    if (!material) {
      sum += 0;
      return sum;
    }

    return (
      sum +
      (selectedProgram?.isCashMode ? material.cashValue : material.pointValue) *
        row.amount
    );
  }, 0);

  const totalText = selectedProgram?.isCashMode
    ? formatCurrency(totalValue)
    : `${totalValue} pts`;

  // resident points are scoped to a program, so search can only run once
  // a program is selected, and results are re-fetched whenever it changes
  useEffect(() => {
    if (!searchQuery || !activeProgramId) {
      setSearchResults([]);
      return;
    }

    const timeout = setTimeout(async () => {
      const res = await fetch(
        `/api/redemption/residents/search?name=${encodeURIComponent(searchQuery)}&programId=${activeProgramId}`,
        {
          credentials: "include",
        },
      );

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      setSearchResults(data.residents ?? []);
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery, activeProgramId]);

  // a resident's points are only valid for the program they were looked
  // up under, so clear the selection whenever the program changes
  const handleProgramChange = () => {
    setSelectedResident(null);
    setSearchQuery("");
  };

  return (
    <Modal
      title={"Record Transaction"}
      isOpen={isTransactionModalOpen}
      onClose={() => setIsTransactionModalOpen(false)}
      icon={<Bars3BottomLeftIcon className="stroke-accent w-6" />}
      subtitle={"Choose program and record transaction"}
      confirmLabel={"Review"}
      confirmClassName={
        "gradient-button transition-all duration-200 ease-in-out"
      }
      buttonLabelSize="text-sm"
      onConfirm={() => handleSubmit(onSubmit, onInvalid)()}
      modalClassName="max-w-[40%]"
    >
      <div className="p-6 flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-text-primary font-medium">
              Program <span className="text-red-500">*</span>
            </label>
            {preselectedProgram ? (
              <input
                className="input mb-0"
                value={preselectedProgram.name}
                disabled
                {...register("programId")}
              />
            ) : (
              <div className="input flex items-center mb-0">
                <select
                  className="w-full outline-none"
                  defaultValue=""
                  {...register("programId", { onChange: handleProgramChange })}
                >
                  <option value="" disabled hidden>
                    Select program
                  </option>
                  {filteredData?.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {errors.programId && (
              <p className="text-xs text-red-500 text-start">
                {errors.programId?.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-text-primary font-medium">
              Resident <span className="text-red-500">*</span>
            </label>

            <div className="input flex flex-row items-center relative mb-0 gap-2">
              <input
                type="text"
                className="w-full outline-none"
                placeholder={
                  activeProgramId
                    ? "Search registered resident"
                    : "Select program first"
                }
                disabled={!activeProgramId}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  // editing the text means the earlier pick no longer matches it
                  setSelectedResident(null);
                  setResidentError(null);
                }}
              />

              {selectedResident && (
                <span className="text-xs font-medium text-accent bg-accent-light rounded-3xl py-1 px-2 text-nowrap">
                  {selectedProgram?.isCashMode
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
                          {selectedProgram?.isCashMode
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
              <p className="text-xs text-red-400">{residentError}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-text-primary font-medium">
            Material items <span className="text-red-500">*</span>
          </label>

          <div className="flex flex-col gap-3">
            {materialRows.map((material, index) => (
              <div key={index} className="new-border bg-surface rounded-xl p-4">
                <div className="flex flex-row items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-700">
                    Material {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      removeRow(index);
                      setMaterialRowsError(null);
                    }}
                    className="hover:cursor-pointer"
                    disabled={materialRows.length === 1}
                  >
                    <XMarkIcon className="w-5 stroke-gray-400" />
                  </button>
                </div>

                <div className="flex flex-row gap-3">
                  <div className="input flex items-center">
                    <select
                      className="w-full outline-none"
                      disabled={selectedProgramId === ""}
                      onChange={(e) => {
                        updateRow(index, "programMaterialId", e.target.value);
                        setMaterialRowsError(null);
                      }}
                      value={material.programMaterialId}
                    >
                      <option value="" disabled hidden>
                        {selectedProgramId === ""
                          ? "Select program first"
                          : "Select material"}
                      </option>
                      {selectedProgram?.programMaterial.map((m) => (
                        <option value={m.id} key={m.id}>
                          {m?.material?.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-row gap-2">
                    <div className="input flex-1 flex items-center gap-2 mb-0">
                      <input
                        type="number"
                        className="w-full outline-none flex-1"
                        min={0}
                        placeholder="e.g. 2"
                        onChange={(e) => {
                          updateRow(index, "amount", e.target.value);
                          setMaterialRowsError(null);
                        }}
                        value={material.amount}
                      />
                      <label className="text-sm text-nowrap">
                        {selectedProgram?.isCashMode
                          ? `₱/${selectedProgram?.programMaterial?.find((m) => m.id === material?.programMaterialId)?.material?.defaultUnit?.toLowerCase() ?? "unit"}`
                          : `pts/${selectedProgram?.programMaterial?.find((m) => m.id === material?.programMaterialId)?.material?.defaultUnit?.toLowerCase() ?? "unit"}`}
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {materialRowsError && (
            <p className="text-xs text-red-400">{materialRowsError}</p>
          )}

          <div className="min-w-full border-t  border-gray-200 mt-3 flex flex-col gap-3 pt-3">
            <div className="flex flex-row items-center justify-between">
              <label className="text-sm text-gray-700 flex">
                Estimated total
              </label>
              <p className="text-gray-700">{totalText}</p>
            </div>
            <button
              className="py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:cursor-pointer flex flex-row items-center justify-center gap-1 min-w-full"
              type="button"
              onClick={() => {
                setMaterialRows([
                  ...materialRows,
                  { programMaterialId: "", amount: "" },
                ]);
              }}
            >
              <p className="">Add row</p>
            </button>
          </div>
        </div>
      </div>
      {pendingRecord &&
        createPortal(
          <ConfirmModal
            isOpen={true}
            title={"Record this transaction?"}
            subtitle={selectedProgram?.name}
            confirmLabel={"Record"}
            isLoading={isLoading}
            onClose={() => !isLoading && setPendingRecord(null)}
            onConfirm={handleRecord}
          >
            <div className="p-6 flex flex-col gap-4 text-sm">
              <div className="flex flex-row justify-between gap-4">
                <span className="text-gray-600">Resident</span>
                <span className="font-semibold text-text-primary text-right">
                  {selectedResident?.name}
                </span>
              </div>
              <div className="rounded-lg border border-gray-200 divide-y divide-gray-200">
                {materialRows.map((row, index) => {
                  const programMaterial = selectedProgram?.programMaterial.find(
                    (p) => p.id === row.programMaterialId,
                  );
                  const unit = programMaterial?.material?.defaultUnit;

                  return (
                    <div
                      key={index}
                      className="flex flex-row justify-between gap-4 p-3"
                    >
                      <span className="text-gray-600">
                        {programMaterial?.material?.name}
                      </span>
                      <span className="font-semibold text-text-primary text-nowrap">
                        {formatQty(row.amount, unit)} {unitLabel(unit)}
                      </span>
                    </div>
                  );
                })}
                <div className="flex flex-row justify-between gap-4 p-3">
                  <span className="font-medium text-text-primary">Total</span>
                  <span className="font-semibold text-text-primary text-nowrap">
                    {totalText}
                  </span>
                </div>
              </div>
              <p className="text-gray-600">
                This adds the materials to the Material Recycling Facility
                inventory and{" "}
                {selectedProgram?.isCashMode ? "records" : "credits"}{" "}
                {totalText} for the resident. It can no longer be edited or
                deleted once the stock is sold or the balance is used.
              </p>
            </div>
          </ConfirmModal>,
          document.body,
        )}
    </Modal>
  );
};
