"use client";

import { formatQty } from "@/lib/formatQty";
import { formatFullName } from "@/lib/formatFullName";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { BarangayHeaderCard } from "@/components/ui/BarangayHeaderCard";
import { Card } from "@/components/ui/Card";
import { MaterialTag } from "@/components/ui/MaterialTag";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DeleteIntakeModal } from "@/components/manual-intake/DeleteIntakeModal";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { DropdownFilter } from "@/components/ui/DropdownFilter";
import { useFetch } from "@/hooks/useFetch";
import { formatDate } from "@/lib/formatDate";
import {
  Bars3BottomLeftIcon,
  InboxArrowDownIcon,
  PencilSquareIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

import { Inter } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation } from "@/hooks/useMutation";
import { handleUnauthorized } from "@/lib/handleUnauthorized";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/Spinner";
import { Error } from "@/components/ui/Error";
import { Empty } from "@/components/ui/Empty";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { HoverPortal } from "@/components/ui/HoverReveal";
import { SearchInput } from "@/components/ui/SearchInput";
import { Pagination, ShowMore } from "@/components/ui/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { matches } from "@/lib/paginate";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const TABLE_HEADERS = [
  "Resident Name",
  "Sitio",
  "Materials",
  "Intake Date",
  "Action",
];

function ResidentNameCell({ name, isRegistered = true }) {
  return (
    <div className="flex flex-row items-center gap-2 flex-wrap">
      <p className="font-semibold text-text-primary text-nowrap">{name}</p>
      {!isRegistered && (
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 text-nowrap">
          No Account
        </span>
      )}
    </div>
  );
}

const emptyRow = () => ({ materialId: "", amount: "", unit: "" });

// the keys match the row fields, so a field name can also be its error key
const emptyRowErrors = () => ({ materialId: null, amount: null, unit: null });

const validateAmount = (amount, unit) => {
  const text = String(amount ?? "").trim();
  if (!text) return "Enter an amount";

  const value = Number(text);
  if (!Number.isFinite(value) || value <= 0) {
    return "Enter an amount greater than 0";
  }
  if (unit === "PIECE" && !Number.isInteger(value)) {
    return "Pieces must be a whole number";
  }
  return null;
};

export default function ManualIntakePage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showHousehold, setShowHousehold] = useState(false);

  const [materialRows, setMaterialRows] = useState([emptyRow()]);

  // rowErrors runs parallel to materialRows, whoError covers the resident /
  // household section
  const [rowErrors, setRowErrors] = useState([emptyRowErrors()]);
  const [whoError, setWhoError] = useState(null);

  // the intake being edited or deleted, null when none. Edit reuses the record
  // modal, only the materials and amounts can change.
  const [editingIntake, setEditingIntake] = useState(null);
  const [deletingIntake, setDeletingIntake] = useState(null);
  // true while the "Record this intake?" summary is open
  const [isConfirming, setIsConfirming] = useState(false);

  const clearRowError = (index, field) => {
    setRowErrors((prev) =>
      prev.map((errors, i) =>
        i === index ? { ...errors, [field]: null } : errors,
      ),
    );
  };

  // the two lists are parallel, so a row leaves both. The last row stays.
  const removeRow = (index) => {
    if (materialRows.length === 1) return;
    setMaterialRows(materialRows.filter((_, i) => i !== index));
    setRowErrors(rowErrors.filter((_, i) => i !== index));
  };

  const updateRow = (index, field, value) => {
    setMaterialRows(
      materialRows.map((row, i) =>
        i === index ? { ...row, [field]: value } : row,
      ),
    );
    clearRowError(index, field);
  };

  // picking a material fills in the unit the barangay set for it, so the same
  // material is recorded in the same unit every time (still editable)
  const handleMaterialChange = (index, materialId) => {
    const defaultUnit = data?.materials?.find(
      (m) => m.id === materialId,
    )?.defaultUnit;

    const updated = [...materialRows];
    updated[index] = {
      ...updated[index],
      materialId,
      unit: defaultUnit ?? updated[index].unit,
    };
    setMaterialRows(updated);

    clearRowError(index, "materialId");
    if (defaultUnit) clearRowError(index, "unit");
  };

  const [name, setName] = useState("");
  const [residentsList, setResidentsList] = useState([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [IsSearchError, setIsSearchError] = useState(false);
  const [searchError, setSearchError] = useState("");
  const timer = useRef(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedResident, setSelectedResident] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);
  const [materialRefetchCount, setMaterialRefetchCount] = useState(0);
  const { data } = useFetch({
    url: "/api/material/barangay",
    refetchCount: materialRefetchCount,
  });
  const { makeRequest, errorMessageRef, isLoading: isSubmitting } = useMutation();
  const [householdName, setHouseholdName] = useState("");
  const [transactionsRefetchCount, setTransactionsRefetchCount] = useState(0);
  const {
    data: transactionsData,
    isLoading,
    isError,
  } = useFetch({
    url: "/api/manual-intake/",
    refetchCount: transactionsRefetchCount,
  });

  const [sitioFilter, setSitioFilter] = useState("ALL");
  const { data: sitioData } = useFetch({ url: "/api/barangay/sitio" });

  const allTransactions = transactionsData?.transactions;

  // Hide the Sitio column and filter when none of the residents has a sitio
  const hasSitio = allTransactions?.some((t) => t.user?.sitioId);
  const tableHeaders = TABLE_HEADERS.filter((h) => h !== "Sitio" || hasSitio);

  // household entries and staff have no sitio, so they get their own option
  const sitioFilterOptions = [
    { value: "ALL", label: "All sitios", count: allTransactions?.length ?? 0 },
    ...(sitioData?.sitios ?? []).map((s) => ({
      value: s.id,
      label: s.name,
      count:
        allTransactions?.filter((t) => t.user?.sitioId === s.id).length ?? 0,
    })),
    {
      value: "NONE",
      label: "No sitio (household / staff)",
      count: allTransactions?.filter((t) => !t.user?.sitioId).length ?? 0,
    },
  ];

  const [search, setSearch] = useState("");

  const filteredTransactions = allTransactions
    ?.filter((t) => {
      if (sitioFilter === "ALL") return true;
      if (sitioFilter === "NONE") return !t.user?.sitioId;
      return t.user?.sitioId === sitioFilter;
    })
    .filter((t) =>
      matches(
        search,
        t.user ? formatFullName(t.user) : t.householdName,
        ...(t.manualIntakeItems?.map((m) => m.material?.name) ?? []),
      ),
    );

  const pagination = usePagination(
    filteredTransactions,
    `${sitioFilter}|${search}`,
  );

  const emptySubtext = search.trim()
    ? "No intake transactions match your search."
    : sitioFilter === "ALL"
      ? "There are no intake transactions yet. Please tap the record intake button to make a trasaction."
      : "No intake transactions match the selected sitio.";

  const searchBox = (filterId) => (
    <SearchInput
      value={search}
      onChange={setSearch}
      placeholder="Search name or material"
    >
      {hasSitio && (
        <DropdownFilter
          id={filterId}
          className="shrink-0"
          options={sitioFilterOptions}
          value={sitioFilter}
          onChange={setSitioFilter}
        />
      )}
    </SearchInput>
  );

  const handleTransactionRefetchCount = () =>
    setTransactionsRefetchCount((prev) => prev + 1);

  const getName = (intake) =>
    intake.user ? formatFullName(intake.user) : intake.householdName;

  const openEdit = (intake) => {
    setEditingIntake(intake);
    setHouseholdName(intake.householdName ?? "");
    setMaterialRows(
      intake.manualIntakeItems.map((item) => ({
        materialId: item.materialId,
        amount: String(item.quantity),
        unit: item.unit,
      })),
    );
    setRowErrors(intake.manualIntakeItems.map(() => emptyRowErrors()));
    setIsModalOpen(true);
  };

  // checks the form, then asks for a confirmation (record) or saves (edit)
  const onSubmit = () => {
    if (isSubmitting) return;

    let nextWhoError = null;
    if (editingIntake) {
      // a registered resident can't change, a household name can
      if (!editingIntake.user && !householdName.trim()) {
        nextWhoError = "Enter the resident's name";
      }
    } else {
      if (showHousehold && !householdName.trim()) {
        nextWhoError = "Enter the resident's name";
      } else if (!showHousehold && !selectedResident) {
        nextWhoError = "Search and select a resident or staff";
      }
    }

    // check every row at once so the user sees all the problems in one go
    const nextRowErrors = materialRows.map((row) => ({
      materialId: row.materialId ? null : "Select a material",
      amount: validateAmount(row.amount, row.unit),
      unit: row.unit ? null : "Select a unit",
    }));

    setWhoError(nextWhoError);
    setRowErrors(nextRowErrors);

    const hasRowError = nextRowErrors.some((errors) =>
      Object.values(errors).some(Boolean),
    );
    if (nextWhoError || hasRowError) return;

    if (editingIntake) handleSave();
    else setIsConfirming(true);
  };

  const items = () =>
    materialRows.map((row) => ({
      materialId: row.materialId,
      quantity: Number(row.amount),
      unit: row.unit,
    }));

  const handleRecord = async () => {
    if (isSubmitting) return;

    toast.loading("Creating intake transaction");

    const success = await makeRequest({
      url: "/api/manual-intake/",
      body: {
        userId: showHousehold ? undefined : selectedResident?.id,
        householdName: showHousehold ? householdName.trim() : undefined,
        items: items(),
      },
    });

    toast.dismiss();

    if (success) {
      toast.success("Intake transaction created");
      handleTransactionRefetchCount();
      resetModal();
    } else {
      setIsConfirming(false);
      toast.error(
        errorMessageRef.current ?? "Creating intake transaction failed",
      );
    }
  };

  const handleSave = async () => {
    if (isSubmitting) return;

    toast.loading("Updating intake transaction");

    const success = await makeRequest({
      url: `/api/manual-intake/${editingIntake.id}`,
      method: "PATCH",
      body: {
        items: items(),
        householdName: editingIntake.user ? undefined : householdName.trim(),
      },
    });

    toast.dismiss();

    if (success) {
      toast.success("Intake transaction updated");
      handleTransactionRefetchCount();
      resetModal();
    } else {
      toast.error(
        errorMessageRef.current ?? "Updating intake transaction failed",
      );
    }
  };

  const resetModal = () => {
    setEditingIntake(null);
    setIsConfirming(false);
    setName("");
    setResidentsList([]);
    setIsSearchLoading(false);
    setIsSearchError(false);
    setSearchError("");
    setShowDropdown(false);
    setSelectedResident(null);
    setSearchTerm("");
    setMaterialRows([emptyRow()]);
    setRowErrors([emptyRowErrors()]);
    setWhoError(null);
    setShowHousehold(false);
    setHouseholdName("");
    setIsModalOpen(false);
  };

  const clearResidentSearch = () => {
    setSearchTerm("");
    setSelectedResident(null);
    setResidentsList([]);
    setShowDropdown(false);
  };

  const searchResidents = async (name) => {
    try {
      setIsSearchLoading(true);
      setIsSearchError(false);

      const response = await fetch(`/api/resident/search?name=${name.trim()}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok) {
        setSearchError("There is a problem searching residents");
        setIsSearchError(true);
        if (response.status === 401) handleUnauthorized();
        return;
      }

      setIsSearchLoading(false);
      setResidentsList(result.users);

      setShowDropdown(true);
      return true;
    } catch (error) {
      setIsSearchError(true);
      setSearchError("Fetching failed");
      return false;
    } finally {
      setIsSearchLoading(false);
    }
  };

  useEffect(() => {
    const handler = (e) => {
      if (!dropdownRef?.current?.contains(e.target)) setShowDropdown(false);
    };

    document.addEventListener("mousedown", handler);

    return () => {
      document.removeEventListener("mousedown", handler);
    };
  }, []);

  return (
    <Page className="bg-bg!">
      <BarangayTopBar title="Manual Pickup" />
      <PageContent className="md:pl-70! md:p-6 md:gap-7">
        <BarangayHeaderCard
          title="Manual Pickup"
          subtitle="Record recyclable material contributions from all sources"
        />

        {isModalOpen &&
          createPortal(
            <Modal
              isOpen={isModalOpen}
              onClose={() => {
                resetModal();
                setIsModalOpen(false);
              }}
              icon={
                editingIntake ? (
                  <PencilSquareIcon className="w-6 stroke-accent" />
                ) : (
                  <InboxArrowDownIcon className="w-6 stroke-accent" />
                )
              }
              title={editingIntake ? "Edit Intake" : "Record Intake"}
              subtitle={
                editingIntake
                  ? "Fix the materials or amounts. A registered resident can't be changed."
                  : "Record collected materials for a resident or household."
              }
              confirmLabel={editingIntake ? "Save Changes" : "Review"}
              confirmClassName={"gradient-button"}
              onConfirm={() => onSubmit()}
            >
              <div className="flex flex-col gap-3 p-6">
                {editingIntake?.user && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="editResident" className="label">
                      Resident
                    </label>
                    <input
                      type="text"
                      className="input mb-0 disabled:bg-gray-100"
                      id="editResident"
                      value={getName(editingIntake)}
                      disabled
                    />
                  </div>
                )}

                {editingIntake && !editingIntake.user && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="editHousehold" className="label">
                      Household / Resident name{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className="input mb-0"
                      id="editHousehold"
                      value={householdName}
                      onChange={(e) => {
                        setHouseholdName(e.target.value);
                        setWhoError(null);
                      }}
                    />
                    {whoError && (
                      <p className="text-xs text-red-400 px-2">{whoError}</p>
                    )}
                  </div>
                )}

                {!editingIntake && (
                  <div className="flex flex-row gap-1 items-center justify-start text-sm flex-wrap">
                    <button
                      className={`py-1.5 px-3 rounded-full new-border ${!showHousehold ? "gradient-button text-white" : "bg-surface text-gray-600"} transition-all ease-in-out duration-200`}
                      type="button"
                      onClick={() => {
                        setShowHousehold(false);
                        setHouseholdName("");
                        setWhoError(null);
                      }}
                    >
                      Registered resident
                    </button>
                    <button
                      className={`py-1.5 px-3 rounded-full new-border ${showHousehold ? "gradient-button text-white" : "bg-surface text-gray-600"} transition-all ease-in-out duration-200`}
                      type="button"
                      onClick={() => {
                        setShowHousehold(true);
                        clearResidentSearch();
                        setWhoError(null);
                      }}
                    >
                      Not registered
                    </button>
                  </div>
                )}

                {!editingIntake && !showHousehold && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="searchResident" className="label">
                      Resident <span className="text-red-500">*</span>
                    </label>
                    <div className="input flex flex-row relative mb-0">
                      <input
                        type="text"
                        className="w-full outline-none"
                        id="searchResident"
                        placeholder="Search and select resident or staff name"
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setWhoError(null);
                          if (!e.target.value) {
                            setShowDropdown(false);
                            setResidentsList([]);
                          } else {
                            if (selectedResident !== null)
                              setSelectedResident(null);
                            clearTimeout(timer.current);
                            timer.current = setTimeout(() => {
                              searchResidents(e.target.value);
                            }, 500);
                          }
                        }}
                        value={searchTerm}
                        onFocus={() => {
                          if (residentsList.length > 0 || searchTerm)
                            setShowDropdown(true);
                        }}
                      />
                      {selectedResident !== null && (
                        <button
                          className="hover:cursor-pointer"
                          type="button"
                          onClick={clearResidentSearch}
                        >
                          <XMarkIcon className="w-5 stroke-gray-400" />
                        </button>
                      )}
                      {showDropdown && (
                        <div
                          className="absolute bg-surface flex flex-col w-full items-start z-40 rounded-lg new-border text-sm py-2.5 top-11.5 right-0"
                          ref={dropdownRef}
                        >
                          {residentsList.length === 0 ? (
                            <div className="px-3.5 w-full py-1">
                              No residents or staff found. If they have no
                              account yet, choose &quot;Not registered&quot;
                              above.
                            </div>
                          ) : (
                            residentsList.map((r) => (
                              <div
                                className="px-3.5 hover:cursor-pointer hover:bg-gray-50 w-full py-1"
                                key={r.id}
                                onClick={() => {
                                  setSelectedResident({
                                    id: r.id,
                                    displayName: formatFullName(r),
                                  });
                                  setSearchTerm(formatFullName(r));
                                  setShowDropdown(false);
                                  setWhoError(null);
                                }}
                              >
                                <p className="">
                                  {formatFullName(r)}
                                  {r.role !== "RESIDENT" && (
                                    <span className="ml-2 text-xs text-gray-400 uppercase">
                                      {r.role.toLowerCase()}
                                    </span>
                                  )}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                    {whoError && (
                      <p className="text-xs text-red-400 px-2">{whoError}</p>
                    )}
                  </div>
                )}

                {!editingIntake && showHousehold && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="household" className="label">
                      Household / Resident name{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className="input mb-0"
                      id="household"
                      placeholder="Input resident name"
                      value={householdName}
                      onChange={(e) => {
                        setHouseholdName(e.target.value);
                        setWhoError(null);
                      }}
                    />
                    {whoError && (
                      <p className="text-xs text-red-400 px-2">{whoError}</p>
                    )}
                    <p className="text-xs text-text-secondary">
                      For residents without an account. This record won&apos;t
                      be linked to an account or earn points.
                    </p>
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label htmlFor="" className="label">
                    Materials <span className="text-red-500">*</span>
                  </label>

                  <div className="flex flex-col gap-3">
                    {materialRows.map((material, index) => (
                      <div
                        key={index}
                        className="new-border bg-surface rounded-xl p-4"
                      >
                        <div className="flex flex-row items-center justify-between mb-3">
                          <span className="text-sm font-medium text-gray-700">
                            Material {index + 1}
                          </span>
                          <button
                            type="button"
                            className="hover:cursor-pointer"
                            disabled={materialRows.length === 1}
                            onClick={() => {
                              removeRow(index);
                            }}
                          >
                            <XMarkIcon className="w-5 stroke-gray-400" />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          <div className="flex flex-col gap-2 max-sm:col-span-2">
                            <div className="input mb-0">
                              <select
                                className="w-full outline-none"
                                onChange={(e) =>
                                  handleMaterialChange(index, e.target.value)
                                }
                                value={material.materialId}
                              >
                                <option value="" disabled hidden>
                                  Select material
                                </option>
                                {data?.materials?.map((m) => (
                                  <option value={m.id} className="" key={m.id}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            {rowErrors[index]?.materialId && (
                              <p className="text-xs text-red-400">
                                {rowErrors[index].materialId}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-col gap-2">
                            <div className="input mb-0">
                              <input
                                type="number"
                                className="outline-none w-full"
                                placeholder="Amount, e.g. 20"
                                min={0}
                                value={material.amount}
                                onChange={(e) => {
                                  updateRow(index, "amount", e.target.value);
                                }}
                              />
                            </div>
                            {rowErrors[index]?.amount && (
                              <p className="text-xs text-red-400">
                                {rowErrors[index].amount}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col w-full gap-2">
                            <div className="input mb-0">
                              <select
                                className="w-full outline-none"
                                onChange={(e) => {
                                  updateRow(index, "unit", e.target.value);
                                }}
                                value={material.unit}
                              >
                                <option value="" disabled hidden>
                                  e.g. kg
                                </option>
                                <option value={"KG"}>kg</option>
                                <option value={"LBS"}>lbs</option>
                                <option value={"GRAMS"}>grams</option>
                                <option value={"PIECE"}>piece</option>
                              </select>
                            </div>
                            {rowErrors[index]?.unit && (
                              <p className="text-xs text-red-400">
                                {rowErrors[index].unit}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <button
                  className="flex flex-row items-center justify-center text-base py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:cursor-pointer gap-2 mt-3"
                  type="button"
                  onClick={() => {
                    setMaterialRows([...materialRows, emptyRow()]);
                    setRowErrors([...rowErrors, emptyRowErrors()]);
                  }}
                >
                  <p className="text-gray-700">Add material</p>
                </button>
              </div>
            </Modal>,
            document.body,
          )}

        {isConfirming &&
          createPortal(
            <ConfirmModal
              isOpen={true}
              title={"Record this intake?"}
              subtitle={
                showHousehold ? householdName.trim() : selectedResident?.displayName
              }
              confirmLabel={"Record"}
              isLoading={isSubmitting}
              onClose={() => !isSubmitting && setIsConfirming(false)}
              onConfirm={handleRecord}
            >
              <div className="p-6 flex flex-col gap-4 text-sm">
                <div className="flex flex-col gap-2">
                  {materialRows.map((row, index) => (
                    <div
                      key={index}
                      className="flex flex-row justify-between gap-4"
                    >
                      <span className="text-gray-600">
                        {data?.materials?.find((m) => m.id === row.materialId)
                          ?.name ?? "Material"}
                      </span>
                      <span className="font-semibold text-text-primary text-right lowercase">
                        {formatQty(Number(row.amount), row.unit)}{" "}
                        {row.unit === "PIECE" ? "pcs" : row.unit}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-gray-600">
                  This adds the materials to the Material Recycling Facility
                  inventory. You can still edit or delete the record later,
                  unless the stock was already sold or removed.
                </p>
              </div>
            </ConfirmModal>,
            document.body,
          )}

        {deletingIntake && (
          <DeleteIntakeModal
            intake={deletingIntake}
            name={getName(deletingIntake)}
            onClose={() => setDeletingIntake(null)}
            onDeleted={handleTransactionRefetchCount}
          />
        )}

        <section className="flex flex-col gap-3">
          <SectionHeader
            title="Intake History"
            subtitle="All recorded manual intake entries"
            icon={<Bars3BottomLeftIcon className="w-6 stroke-accent" />}
            buttonLabel="Record Intake"
            onAction={() => {
              setIsModalOpen(true);
            }}
          />

          {/* Desktop table */}

          <Card
            className={`${inter.className} hidden md:flex md:flex-col px-8 py-6 md:gap-3 md:items-start shadow-none! new-border`}
          >
            {searchBox("sitioFilter")}
            <div className="w-full overflow-x-auto">
              <table className="w-full text-sm border-collapse text-gray-600 overflow-x-auto">
                <thead className="border-b border-border">
                  <tr>
                    {tableHeaders.map((h) => (
                      <th
                        key={h}
                        className="font-medium text-start p-4 text-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isLoading ? (
                    <tr className="max-w-md">
                      <td className="text-center" colSpan={5}>
                        <Spinner />
                      </td>
                    </tr>
                  ) : isError ? (
                    <tr className="max-w-md">
                      <td className="text-center" colSpan={5}>
                        <Error
                          handleRefetchCount={handleTransactionRefetchCount}
                          text={"Unable to get your intake transactions"}
                        />
                      </td>
                    </tr>
                  ) : filteredTransactions?.length === 0 ? (
                    <tr className="max-w-md">
                      <td className="text-center" colSpan={5}>
                        <Empty text={"No items"} subtext={emptySubtext} />
                      </td>
                    </tr>
                  ) : (
                    pagination.pageRows.map((row) => (
                      <tr
                        key={row.id}
                        className="text-start hover:bg-bg transition-all transform"
                      >
                        <td className="p-4">
                          {row.user ? (
                            <ResidentNameCell name={formatFullName(row?.user)} />
                          ) : (
                            <ResidentNameCell
                              name={row?.householdName}
                              isRegistered={false}
                            />
                          )}
                        </td>
                        {hasSitio && (
                          <td className="p-4 text-nowrap">
                            {row?.user?.sitio?.name ?? "—"}
                          </td>
                        )}
                        <td className="p-4">
                          <HoverPortal
                            content={
                              <>
                                <p className="text-xs font-semibold text-gray-500 mb-2">
                                  Materials & Quantity
                                </p>
                                <div className="flex flex-col gap-1">
                                  {row?.manualIntakeItems?.map((m) => (
                                    <div
                                      key={m?.id}
                                      className="flex items-center justify-between gap-6"
                                    >
                                      <MaterialTag
                                        type={m?.material?.category?.name}
                                        materialName={m?.material?.name}
                                        textOnly
                                      />
                                      <span className="text-xs text-gray-500 text-nowrap lowercase">
                                        {formatQty(m?.quantity, m?.unit)}{" "}
                                        {m?.unit === "PIECE" ? "pcs" : m?.unit}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </>
                            }
                          >
                            {row?.manualIntakeItems?.map((m) => (
                              <MaterialTag
                                key={m.id}
                                type={m?.material?.category?.name}
                                materialName={m?.material?.name}
                              />
                            ))}
                          </HoverPortal>
                        </td>
                        <td className="p-4 text-nowrap">
                          {formatDate(row.createdAt)}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-start gap-4">
                            <button
                              className="text-gray-500 hover:underline hover:cursor-pointer"
                              onClick={() => openEdit(row)}
                            >
                              Edit
                            </button>
                            <button
                              className="text-red-500 hover:underline hover:cursor-pointer"
                              onClick={() => setDeletingIntake(row)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination {...pagination} />
          </Card>

          {/* Mobile cards */}
          <div className="flex md:hidden flex-col gap-2">
            {searchBox("sitioFilterMobile")}
            {isLoading ? (
              Array.from({ length: 1 }).map((_, index) => (
                <Card
                  className="flex flex-col items-start gap-3 shadow-none! new-border"
                  key={index}
                >
                  <div className="flex flex-col gap-0.5 w-full">
                    <div className="flex flex-row items-center gap-2 flex-wrap">
                      <Skeleton width={200} />
                      <Skeleton width={115} />
                    </div>
                    <Skeleton width={80} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 mt-1.5 w-full">
                      {Array.from({ length: 2 }).map((_, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between gap-2"
                        >
                          <Skeleton width={130} />
                          <Skeleton width={60} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <Skeleton width={175} />
                    <Skeleton width={95} />
                  </div>
                </Card>
              ))
            ) : isError ? (
              <Error handleRefetchCount={handleTransactionRefetchCount} />
            ) : filteredTransactions?.length === 0 ? (
              <Empty text={"No items"} subtext={emptySubtext} />
            ) : (
              pagination.shownRows.map((row) => (
                <Card
                  key={row.id}
                  className="flex flex-col items-start gap-3 shadow-none! new-border"
                >
                  <div className="flex flex-col gap-0.5 w-full">
                    <div className="flex flex-row items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-text-primary">
                        {row?.user
                          ? formatFullName(row?.user)
                          : row?.householdName}
                      </h3>
                      {!row?.user && (
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                          No Account
                        </span>
                      )}
                    </div>
                    {hasSitio && (
                      <p className="text-sm text-gray-500">
                        Sitio: {row?.user?.sitio?.name ?? "—"}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 mt-1.5 w-full">
                      {row?.manualIntakeItems?.map((m) => (
                        <div
                          key={m?.id}
                          className="flex items-center justify-between gap-2"
                        >
                          <MaterialTag
                            type={m?.material?.category?.name}
                            materialName={m?.material?.name}
                            textOnly
                          />
                          <span className="text-xs text-gray-500 text-nowrap lowercase">
                            {formatQty(m?.quantity, m?.unit)}{" "}
                            {m?.unit === "PIECE" ? "pcs" : m?.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-400">
                      {formatDate(row?.createdAt)}
                    </p>
                    <p className="text-xs text-gray-500 font-medium">
                      {row?.manualIntakeItems?.length}{" "}
                      {row?.manualIntakeItems?.length === 1
                        ? "material"
                        : "materials"}
                    </p>
                  </div>
                  <div className="flex flex-row items-center justify-end gap-4 w-full text-sm">
                    <button
                      className="text-gray-500 hover:cursor-pointer"
                      onClick={() => openEdit(row)}
                    >
                      Edit
                    </button>
                    <button
                      className="text-red-500 hover:cursor-pointer"
                      onClick={() => setDeletingIntake(row)}
                    >
                      Delete
                    </button>
                  </div>
                </Card>
              ))
            )}
            <ShowMore {...pagination} />
          </div>
        </section>
      </PageContent>
    </Page>
  );
}
