"use client";

import { formatQty } from "@/lib/formatQty";
import { useEffect, useState } from "react";
import { Inter } from "next/font/google";
import { Page } from "@/components/layout/Page";
import { PageContent } from "@/components/layout/PageContent";
import { BarangayTopBar } from "@/components/navigation/BarangayTopBar";
import { BarangayHeaderCard } from "@/components/ui/BarangayHeaderCard";
import { Card } from "@/components/ui/Card";
import { IconContainer } from "@/components/ui/IconContainer";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { MaterialTag } from "@/components/ui/MaterialTag";
import { DropdownFilter } from "@/components/ui/DropdownFilter";
import {
  ArchiveBoxIcon,
  Bars3BottomLeftIcon,
  ArrowUpTrayIcon,
  ArrowsUpDownIcon,
  ChevronDownIcon,
  PencilSquareIcon,
  ScaleIcon,
  CubeIcon,
  ArrowUpRightIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import { useFetch } from "@/hooks/useFetch";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { Error } from "@/components/ui/Error";
import { Spinner } from "@/components/ui/Spinner";
import { formatDate } from "@/lib/formatDate";
import { Empty } from "@/components/ui/Empty";
import { createPortal } from "react-dom";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { DeleteStockOutModal } from "@/components/mrf-inventory/DeleteStockOutModal";
import { toast } from "sonner";
import { useMutation } from "@/hooks/useMutation";
import { SearchInput } from "@/components/ui/SearchInput";
import { Pagination, ShowMore } from "@/components/ui/Pagination";
import { usePagination } from "@/hooks/usePagination";
import { matches } from "@/lib/paginate";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// ─── Style Maps ───────────────────────────────────────────────────────────────

const CATEGORY_STYLES = {
  Plastics: {
    headerBg: "bg-blue-50",
    divider: "border-blue-100",
    dot: "bg-blue-400",
    text: "text-blue-700",
  },
  Papers: {
    headerBg: "bg-yellow-50",
    divider: "border-yellow-100",
    dot: "bg-yellow-400",
    text: "text-yellow-700",
  },
  Metals: {
    headerBg: "bg-gray-50",
    divider: "border-gray-200",
    dot: "bg-gray-400",
    text: "text-gray-600",
  },
  Glass: {
    headerBg: "bg-cyan-50",
    divider: "border-cyan-100",
    dot: "bg-cyan-400",
    text: "text-cyan-700",
  },
  default: {
    headerBg: "bg-icon-bg",
    divider: "border-border",
    dot: "bg-muted-accent",
    text: "text-text-secondary",
  },
};

const TABLE_HEADERS = [
  "Material",
  "Quantity",
  "Current Total",
  "Source",
  "Date",
  "Action",
];

// stock in / stock out is decided by the source, so one dropdown covers both:
// the first three are the whole direction, the rest are one source each
const MOVEMENT_OPTIONS = [
  { key: "ALL", label: "All movements" },
  { key: "IN", label: "All stock in" },
  { key: "OUT", label: "All stock out" },
  { key: "COLLECTION_REQUEST", label: "Collection Request", divider: true },
  { key: "MANUAL_INTAKE", label: "Manual Intake" },
  { key: "REDEMPTION", label: "Redemption" },
  { key: "JUNKSHOP_SALES", label: "Junkshop Sales" },
  { key: "MANUAL_ADJUSTMENT", label: "Manual Adjustment" },
];

const VIEW_OPTIONS = [
  { key: "log", label: "Stock Movements" },
  { key: "overview", label: "Category Overview" },
];

const KG_TO_LBS = 2.20462;

function applyUnit(quantity, unit, displayUnit) {
  if (unit === "PIECE")
    return { qty: formatQty(quantity, "PIECE"), label: "pcs" };
  if (displayUnit === "lbs")
    return { qty: formatQty(quantity * KG_TO_LBS, "lbs"), label: "lbs" };
  return { qty: formatQty(quantity, "kg"), label: "kg" };
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function UnitToggle({ value, onChange }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-xs font-medium text-gray-400 tracking-wide uppercase">
        Unit
      </span>
      <div className="flex flex-row bg-surface new-border rounded-xl p-0.5 gap-0.5">
        {["kg", "lbs"].map((u) => (
          <button
            key={u}
            onClick={() => onChange(u)}
            className={`
              text-xs px-4 py-1.5 rounded-[9px] font-semibold
              transition-all duration-200 hover:cursor-pointer
              ${
                value === u
                  ? "gradient-button text-white"
                  : "text-gray-400 hover:text-gray-600"
              }
            `}
          >
            {u}
          </button>
        ))}
      </div>
      <span className="text-xs text-gray-300 hidden sm:block select-none">
        weight materials only
      </span>
    </div>
  );
}

function ViewToggle({ value, onChange }) {
  return (
    <div className="flex flex-row bg-surface new-border rounded-xl p-0.5 gap-0.5">
      {VIEW_OPTIONS.map((opt) => (
        <button
          key={opt.key}
          onClick={() => onChange(opt.key)}
          className={`
            text-xs px-4 py-1.5 rounded-[9px] font-semibold text-nowrap
            transition-all duration-200 hover:cursor-pointer
            ${
              value === opt.key
                ? "gradient-button text-white"
                : "text-gray-400 hover:text-gray-600"
            }
          `}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function CategoryCard({ cat, displayUnit }) {
  const styles = CATEGORY_STYLES[cat.name] ?? CATEGORY_STYLES.default;

  // a material with stock in both units has two rows but is still one material
  const materialCount = new Set(cat.materials.map((m) => m.materialId)).size;

  const totalKg = cat.materials
    .filter((m) => m.unit === "KG")
    .reduce((s, m) => s + m.balance, 0);
  const totalPcs = cat.materials
    .filter((m) => m.unit === "PIECE")
    .reduce((s, m) => s + m.balance, 0);

  const summaryParts = [];
  if (totalKg > 0) {
    const { qty, label } = applyUnit(totalKg, "kg", displayUnit);
    summaryParts.push(`${qty} ${label}`);
  }
  if (totalPcs > 0) summaryParts.push(`${totalPcs} pcs`);

  return (
    <Card className="shadow-none! new-border flex-col! items-start! gap-0! p-0! overflow-hidden">
      {/* Header band */}
      <div
        className={`
          flex flex-row items-center justify-between w-full
          px-5 py-3.5 ${styles.headerBg} border-b ${styles.divider}
        `}
      >
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full shrink-0 ${styles.dot}`} />
          <h4 className={`font-semibold text-sm ${styles.text}`}>{cat.name}</h4>
          <span className="text-xs text-gray-400 font-normal">
            {materialCount === 0
              ? "No materials yet"
              : `${materialCount} ${materialCount !== 1 ? "materials" : "material"}`}
          </span>
        </div>
        <span className={`text-xs font-semibold ${styles.text}`}>
          {summaryParts.join(" · ")}
        </span>
      </div>

      {/* Material rows */}
      <div className="flex flex-col w-full divide-y divide-gray-50 px-5">
        {cat.materials.length === 0 ? (
          <span>There are no materials being stored for this category yet</span>
        ) : (
          cat.materials.map((m) => {
            const { qty, label } = applyUnit(m?.balance, m?.unit, displayUnit);
            return (
              <div
                key={`${m?.materialId}_${m?.unit}`}
                className="flex items-center justify-between py-3.5"
              >
                <span className="text-sm text-text-primary font-medium">
                  {m?.materialName}
                </span>
                <span className="text-sm font-bold text-text-primary tabular-nums">
                  {qty}
                  <span className="text-xs font-normal text-gray-400 ml-1">
                    {label}
                  </span>
                </span>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const EMPTY_ERRORS = { material: null, quantity: null };

export default function MaterialStockPage() {
  const [displayUnit, setDisplayUnit] = useState("kg");
  const [activeView, setActiveView] = useState("log");
  const [materialFilter, setMaterialFilter] = useState("ALL");
  const [movementFilter, setMovementFilter] = useState("ALL");
  const [showMovementDropdown, setShowMovementDropdown] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest("[data-movement-menu]"))
        setShowMovementDropdown(false);
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  const [refetchCount, setRefetchCount] = useState(0);
  const { data, isLoading, isError } = useFetch({
    url: "/api/mrf-inventory/",
    refetchCount,
  });

  const [transactionRefetchCount, setTransactionRefetchCount] = useState(0);
  const {
    data: transactionLogsData,
    isLoading: isTransactionLogsLoading,
    isError: isTransactionLogsError,
  } = useFetch({
    url: "/api/mrf-inventory/transaction-logs",
    refetchCount: transactionRefetchCount,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  // stock is kept per material and unit, so a stock out picks one of those
  // buckets, e.g. "<materialId>_PIECE"
  const [selectedStockKey, setSelectedStockKey] = useState("");
  // the input holds the raw string, it is converted to a number on submit
  const [quantity, setQuantity] = useState("");
  const [errors, setErrors] = useState(EMPTY_ERRORS);
  // true while the "Record this stock out?" summary is open
  const [isConfirming, setIsConfirming] = useState(false);
  const {
    makeRequest,
    errorMessageRef,
    isLoading: isSubmitting,
  } = useMutation();

  // the stock out being edited or deleted, null when none. Edit reuses the
  // record modal, only the amount can change.
  const [editingStockOut, setEditingStockOut] = useState(null);
  const [deletingStockOut, setDeletingStockOut] = useState(null);

  const pickedMaterial = data?.enrichedResults?.find(
    (e) =>
      `${e.materialId}_${e.unit}` ===
      (editingStockOut
        ? `${editingStockOut.materialId}_${editingStockOut.unit}`
        : selectedStockKey),
  );

  // when editing, the stock out itself can be raised up to the balance plus its
  // own amount, and the material may have no stock left
  const selectedMaterial = editingStockOut
    ? {
        materialId: editingStockOut.materialId,
        materialName: editingStockOut.material?.name,
        unit: editingStockOut.unit,
        balance: (pickedMaterial?.balance ?? 0) + editingStockOut.quantity,
      }
    : pickedMaterial;

  // only manual stock outs can be fixed here, the other movements belong to
  // their own modules
  const canFix = (row) =>
    row.source === "MANUAL_ADJUSTMENT" && row.transactionType === "OUT";

  const openEdit = (row) => {
    setEditingStockOut(row);
    setQuantity(String(row.quantity));
    setErrors(EMPTY_ERRORS);
    setIsModalOpen(true);
  };

  const handleRefetchCount = () => setRefetchCount((prev) => prev + 1);

  const handleTransactionRefetchCount = () =>
    setTransactionRefetchCount((prev) => prev + 1);

  const categorizedMaterials = data?.enrichedResults?.reduce((acc, item) => {
    const key = item.category;

    if (!acc[key]) {
      acc[key] = { name: key, materials: [] };
    }
    acc[key].materials.push(item);

    return acc;
  }, {});

  const results = Object.values(categorizedMaterials ?? {});

  const hasStock = (data?.enrichedResults?.length ?? 0) > 0;

  // Flat list of materials currently tracked in stock, mirroring the
  // "All Programs" / "All" filter pattern used in Redemption Management and
  // Junkshop Sales, rather than the nested category/subcategory structure.
  const materialFilterOptions = hasStock
    ? [
        {
          value: "ALL",
          label: "All materials",
          count: transactionLogsData?.transactionLogs?.length ?? 0,
        },
        // one option per material, even when it has stock in two units
        ...[
          ...new Map(
            data.enrichedResults.map((m) => [m.materialId, m]),
          ).values(),
        ].map((m) => ({
          value: m.materialId,
          label: m.materialName,
          count:
            transactionLogsData?.transactionLogs?.filter(
              (r) => r.materialId === m.materialId,
            ).length ?? 0,
        })),
      ]
    : [{ value: "ALL", label: "No materials in stock yet", disabled: true }];

  // the material and movement filters work together, the movement counts
  // follow the chosen material
  const materialLogs = transactionLogsData?.transactionLogs?.filter(
    (row) => materialFilter === "ALL" || row.materialId === materialFilter,
  );

  const isInMovement = (row, key) =>
    key === "ALL" || row.transactionType === key || row.source === key;

  const movementCount = (key) =>
    materialLogs?.filter((row) => isInMovement(row, key)).length ?? 0;

  const [search, setSearch] = useState("");

  const filteredTransactionLogs = materialLogs
    ?.filter((row) => isInMovement(row, movementFilter))
    .filter((row) => matches(search, row.material?.name));

  const pagination = usePagination(
    filteredTransactionLogs,
    `${materialFilter}|${movementFilter}|${search}`,
  );

  const searchBox = (
    <SearchInput
      value={search}
      onChange={setSearch}
      placeholder="Search material"
      className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-2"
    >
      <div className="grid grid-cols-2 items-center gap-2 w-full order-first md:order-last">
        <DropdownFilter
          className="w-full"
          options={materialFilterOptions}
          value={materialFilter}
          onChange={setMaterialFilter}
        />

        {/* Movement Filter — select */}
        <div className="relative" data-movement-menu>
          <button
            onClick={() => setShowMovementDropdown((v) => !v)}
            className="flex items-center gap-1.5 text-sm px-3 h-10 justify-between rounded-xl border bg-surface text-gray-600 border-border text-nowrap hover:cursor-pointer w-full"
          >
            <div className="flex flex-row gap-1.5">
              <ArrowsUpDownIcon className="w-4" />
              {MOVEMENT_OPTIONS.find((o) => o.key === movementFilter)?.label} (
              {movementCount(movementFilter)})
            </div>
            <ChevronDownIcon className="w-3.5" />
          </button>
          {showMovementDropdown && (
            <div className="absolute left-0 md:left-auto md:right-0 top-10 z-40 flex flex-col items-start w-52 bg-surface rounded-lg new-border text-sm py-2">
              {MOVEMENT_OPTIONS.map((o) => (
                <div key={o.key} className="w-full">
                  {o.divider && (
                    <div className="border-t border-gray-100 my-1" />
                  )}
                  <div
                    onClick={() => {
                      setMovementFilter(o.key);
                      setShowMovementDropdown(false);
                    }}
                    className={`px-3.5 py-1.5 w-full hover:cursor-pointer hover:bg-gray-50 ${
                      movementFilter === o.key
                        ? "text-accent font-semibold"
                        : "text-gray-600"
                    }`}
                  >
                    {o.label} ({movementCount(o.key)})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SearchInput>
  );

  const stockUnit = selectedMaterial?.unit === "PIECE" ? "pcs" : "kg";

  const ALL_MATERIALS = data?.enrichedResults;
  const TOTAL_WEIGHT_KG = ALL_MATERIALS?.filter((m) => m?.unit === "KG").reduce(
    (s, m) => s + m?.balance,
    0,
  );
  const TOTAL_PCS = ALL_MATERIALS?.filter((m) => m?.unit === "PIECE").reduce(
    (s, m) => s + m?.balance,
    0,
  );

  const totalWeightDisplay =
    displayUnit === "lbs"
      ? `${formatQty(TOTAL_WEIGHT_KG * KG_TO_LBS, "lbs")} lbs`
      : `${formatQty(TOTAL_WEIGHT_KG, "kg")} kg`;

  // checks the form, then opens the summary. handleStockOut does the saving.
  const onSubmit = () => {
    if (isSubmitting) return;

    const value = Number(quantity);
    const isPiece = selectedMaterial?.unit === "PIECE";
    const noun = isPiece ? "quantity" : "amount";

    let quantityError = null;
    if (!String(quantity).trim()) {
      quantityError = `Enter the ${noun} to deduct`;
    } else if (!Number.isFinite(value) || value <= 0) {
      quantityError = `Enter a ${noun} greater than 0`;
    } else if (isPiece && !Number.isInteger(value)) {
      quantityError = "Pieces must be a whole number";
    } else if (
      selectedMaterial &&
      Number(value.toFixed(3)) > Number(selectedMaterial.balance.toFixed(3))
    ) {
      // the server rejects this too, but the user can fix it without a trip
      quantityError = `Only ${formatQty(isPiece ? selectedMaterial.balance : Math.floor(selectedMaterial.balance * 100) / 100, isPiece ? "PIECE" : "kg")} ${isPiece ? "pcs" : "kg"} in stock`;
    }

    const nextErrors = {
      material: selectedMaterial ? null : "Select a material",
      quantity: quantityError,
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    if (editingStockOut) handleSave();
    else setIsConfirming(true);
  };

  const handleSave = async () => {
    if (isSubmitting) return;

    toast.loading("Updating stock out transaction");

    const success = await makeRequest({
      url: `/api/mrf-inventory/transaction-logs/out/${editingStockOut.id}`,
      method: "PATCH",
      body: { quantity: Number(quantity) },
    });

    toast.dismiss();

    if (success) {
      toast.success("Stock out transaction updated");
      handleTransactionRefetchCount();
      handleRefetchCount();
      resetModal();
    } else {
      toast.error(
        errorMessageRef.current ?? "Updating stock out transaction failed",
      );
    }
  };

  const handleStockOut = async () => {
    if (isSubmitting) return;

    toast.loading("Creating stock out transaction");

    const success = await makeRequest({
      url: "/api/mrf-inventory/transaction-logs/out",
      body: {
        materialId: selectedMaterial.materialId,
        quantity: Number(quantity),
        unit: selectedMaterial?.unit === "PIECE" ? "PIECE" : "KG",
      },
    });

    toast.dismiss();

    if (success) {
      toast.success("Stock out transaction created");
      handleTransactionRefetchCount();
      handleRefetchCount();
      resetModal();
    } else {
      setIsConfirming(false);
      toast.error(
        errorMessageRef.current ?? "Creating stock out transaction failed",
      );
    }
  };

  const resetModal = () => {
    setEditingStockOut(null);
    setIsConfirming(false);
    setSelectedStockKey("");
    setQuantity("");
    setErrors(EMPTY_ERRORS);
    setIsModalOpen(false);
  };

  return (
    <Page className="bg-bg!">
      <BarangayTopBar title="Material Recycling Facility Inventory" />
      <PageContent className="md:pl-70! md:p-6 md:gap-7">
        {/* Header */}
        <BarangayHeaderCard
          title="Material Recycling Facility Inventory"
          subtitle="Overview of collected recyclable materials"
        />

        {isModalOpen &&
          createPortal(
            <Modal
              isOpen={isModalOpen}
              onClose={resetModal}
              icon={
                editingStockOut ? (
                  <PencilSquareIcon className="w-6 stroke-accent" />
                ) : (
                  <ArrowUpTrayIcon className="w-6 stroke-accent" />
                )
              }
              title={editingStockOut ? "Edit stock out" : "Record stock out"}
              subtitle={
                editingStockOut
                  ? "Fix the amount. To change the material, delete it and record again."
                  : "Please input details for your stock out transaction"
              }
              confirmLabel={editingStockOut ? "Save Changes" : "Review"}
              confirmClassName={"gradient-button"}
              modalClassName={"lg:min-w-[40%] lg:max-w-[40%]"}
              onConfirm={() => onSubmit()}
            >
              <div className="p-6 grid grid-cols-1 md:grid-cols-[1fr_8rem_5rem] items-start gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="materialId" className="label">
                    Material <span className="text-red-500">*</span>
                  </label>
                  {editingStockOut ? (
                    <input
                      type="text"
                      className="input disabled:bg-gray-100"
                      id="materialId"
                      value={editingStockOut.material?.name ?? ""}
                      disabled
                    />
                  ) : (
                    <div className="input">
                      <select
                        id="materialId"
                        className="w-full outline-none"
                        value={selectedStockKey}
                        onChange={(e) => {
                          setSelectedStockKey(e.target.value);
                          // the stock limit and unit depend on the material
                          setErrors(EMPTY_ERRORS);
                        }}
                      >
                        <option value="" className="" disabled hidden>
                          Select material
                        </option>
                        {data?.enrichedResults?.map((e) => {
                          const key = `${e?.materialId}_${e?.unit}`;
                          // a material with stock in both units shows which one
                          const hasTwoUnits =
                            data.enrichedResults.filter(
                              (r) => r.materialId === e.materialId,
                            ).length > 1;

                          return (
                            <option value={key} className="" key={key}>
                              {e?.materialName}
                              {hasTwoUnits
                                ? ` (${e.unit === "PIECE" ? "pcs" : "kg"})`
                                : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
                  {errors.material && (
                    <p className="text-xs text-red-400">{errors.material}</p>
                  )}
                </div>

                {/* amount and unit join the same row as the material */}
                <div className="contents">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="quantity" className="label">
                      {selectedMaterial?.unit === "PIECE"
                        ? "Quantity"
                        : "Amount"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      className="input"
                      id="quantity"
                      placeholder={
                        selectedMaterial?.unit === "PIECE" ? "Qty" : "Amount"
                      }
                      value={quantity}
                      onChange={(e) => {
                        setQuantity(e.target.value);
                        setErrors((prev) => ({ ...prev, quantity: null }));
                      }}
                      min={0}
                    />
                    {errors.quantity && (
                      <p className="text-xs text-red-400">{errors.quantity}</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="unit" className="label">
                      Unit
                    </label>
                    <input
                      type="text"
                      className="input disabled:bg-gray-100 lowercase"
                      id="unit"
                      value={
                        selectedMaterial?.unit === "PIECE" ? "PIECE" : "KG"
                      }
                      disabled
                    />
                  </div>
                </div>
              </div>
            </Modal>,
            document.body,
          )}

        {isConfirming &&
          createPortal(
            <ConfirmModal
              isOpen={true}
              title={"Record this stock out?"}
              subtitle={selectedMaterial?.materialName}
              confirmLabel={"Record stock out"}
              tone={"danger"}
              isLoading={isSubmitting}
              onClose={() => !isSubmitting && setIsConfirming(false)}
              onConfirm={handleStockOut}
            >
              <div className="p-6 flex flex-col gap-4 text-sm">
                <div className="flex flex-col gap-2">
                  <div className="flex flex-row justify-between gap-4">
                    <span className="text-gray-600">Deducting</span>
                    <span className="font-semibold text-text-primary">
                      {formatQty(Number(quantity), stockUnit)} {stockUnit}
                    </span>
                  </div>
                  <div className="flex flex-row justify-between gap-4">
                    <span className="text-gray-600">Stock</span>
                    <span className="font-semibold text-text-primary">
                      {formatQty(selectedMaterial?.balance, stockUnit)} →{" "}
                      {formatQty(
                        selectedMaterial?.balance - Number(quantity),
                        stockUnit,
                      )}{" "}
                      {stockUnit}
                    </span>
                  </div>
                </div>
                <p className="text-gray-600">
                  This removes the stock from the Material Recycling Facility
                  inventory. You can still edit or delete it later.
                </p>
              </div>
            </ConfirmModal>,
            document.body,
          )}

        {deletingStockOut && (
          <DeleteStockOutModal
            stockOut={deletingStockOut}
            onClose={() => setDeletingStockOut(null)}
            onDeleted={() => {
              handleTransactionRefetchCount();
              handleRefetchCount();
            }}
          />
        )}

        <section className="grid grid-cols-2 gap-3">
          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Total Weight
            </p>

            <div className="flex flex-col items-start gap-1">
              <p className="md:text-2xl font-bold text-text-primary text-lg">
                {isLoading ? (
                  <Skeleton width={150} />
                ) : isError ? (
                  <span className="text-gray-400 ">Unable to load</span>
                ) : (
                  <span className="">{totalWeightDisplay}</span>
                )}
              </p>
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-2">
                <ScaleIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium">All categories</p>
              </div>
            </div>
          </Card>

          <Card className="shadow-none! new-border flex flex-col items-start gap-3">
            <p className="text-xs font-medium text-text-secondary">
              Total Pieces
            </p>

            <div className="flex flex-col items-start gap-1">
              <p className="md:text-2xl font-bold text-text-primary text-lg">
                {isLoading ? (
                  <Skeleton width={150} />
                ) : isError ? (
                  <span className="text-gray-400">Unable to load</span>
                ) : (
                  <span className="">{TOTAL_PCS} pcs</span>
                )}
              </p>
              <div className="flex flex-row items-center w-auto bg-accent/10 px-3 py-1 rounded-xl text-xs gap-2">
                <CubeIcon className="w-3 stroke-accent" />
                <p className="text-accent font-medium">Piece-based</p>
              </div>
            </div>
          </Card>
        </section>
        <div className="flex flex-row items-center justify-between flex-wrap gap-3">
          <ViewToggle value={activeView} onChange={setActiveView} />
          <UnitToggle value={displayUnit} onChange={setDisplayUnit} />
        </div>

        {activeView === "overview" && (
          <>
            <section className="flex flex-col gap-3">
              <SectionHeader
                title="Category Overview"
                subtitle="Recyclable materials grouped by category"
                icon={<ArchiveBoxIcon className="w-6 stroke-accent" />}
                noButton
              />

              {isLoading ? (
                <Spinner className="p-10! min-h-auto!" />
              ) : isError ? (
                <Error
                  subtext={
                    "Unable to get the stock overview for every category. Please try again."
                  }
                  handleRefetchCount={handleRefetchCount}
                />
              ) : results.length === 0 ? (
                <Empty
                  text={"No categories yet"}
                  subtext={"No recyclable materials have been recorded yet."}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {results.map((cat) => (
                    <CategoryCard
                      key={cat.name}
                      cat={cat}
                      displayUnit={displayUnit}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeView === "log" && (
          <>
            <section className="flex flex-col gap-3">
              <SectionHeader
                title="Stock Movements"
                subtitle="History of all stock movements"
                icon={<Bars3BottomLeftIcon className="w-6 stroke-accent" />}
                buttonLabel="Stock Out"
                buttonIcon={<ArrowUpTrayIcon className="w-5 hidden md:flex" />}
                onAction={() => setIsModalOpen((prev) => !prev)}
              />

              {/* Desktop table */}
              <Card
                className={`${inter.className} hidden md:flex md:flex-col px-8 py-6 md:gap-3 md:items-start shadow-none! new-border`}
              >
                {searchBox}
                <div className="w-full overflow-x-auto">
                  <table className="w-full text-sm border-collapse text-gray-600 overflow-x-auto">
                    <thead className="border-b border-border">
                      <tr>
                        {TABLE_HEADERS.map((h) => (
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
                      {isTransactionLogsLoading ? (
                        <tr className="max-w-md">
                          <td
                            className="text-center"
                            colSpan={TABLE_HEADERS.length}
                          >
                            <Spinner className="min-h-auto! p-12!" />
                          </td>
                        </tr>
                      ) : isTransactionLogsError ? (
                        <tr className="max-w-md">
                          <td
                            className="text-center"
                            colSpan={TABLE_HEADERS.length}
                          >
                            <Error
                              handleRefetchCount={handleTransactionRefetchCount}
                              text={"Unable to get transaction logs"}
                              subtext={
                                "Unable to get stock transaction logs. Please try again."
                              }
                            />
                          </td>
                        </tr>
                      ) : transactionLogsData?.transactionLogs?.length === 0 ? (
                        <tr className="max-w-md">
                          <td
                            className="text-center"
                            colSpan={TABLE_HEADERS.length}
                          >
                            <Empty
                              text={"No transaction logs yet"}
                              subtext={
                                "No stock transaction logs yet. You can add by making transaction in (Pickup Request, Manual Intake, Redemption modules, or just press the stock out button to reduce "
                              }
                            />
                          </td>
                        </tr>
                      ) : filteredTransactionLogs?.length === 0 ? (
                        <tr className="max-w-md">
                          <td
                            className="text-center"
                            colSpan={TABLE_HEADERS.length}
                          >
                            <Empty
                              text={"No stock movements found"}
                              subtext={
                                search.trim()
                                  ? "No stock movements match your search."
                                  : "No stock movements match the selected filters."
                              }
                            />
                          </td>
                        </tr>
                      ) : (
                        pagination.pageRows.map((row) => {
                          const { qty, label } = applyUnit(
                            row.quantity,
                            row.unit,
                            displayUnit,
                          );
                          const { qty: totalQty, label: totalLabel } =
                            applyUnit(row.currentTotal, row.unit, displayUnit);
                          return (
                            <tr
                              key={row.id}
                              className="text-start hover:bg-bg transition-all duration-150"
                            >
                              <td className="p-4">
                                <MaterialTag
                                  textOnly={true}
                                  type={row?.material?.category?.name}
                                  materialName={row?.material?.name}
                                />
                              </td>
                              <td className="p-4 font-semibold text-text-primary tabular-nums">
                                {qty}
                                <span className="text-xs font-normal text-gray-400 ml-1">
                                  {label}
                                </span>
                              </td>
                              <td className="p-4 font-semibold text-text-primary tabular-nums">
                                {totalQty}
                                <span className="text-xs font-normal text-gray-400 ml-1">
                                  {totalLabel}
                                </span>
                              </td>
                              <td className="p-4 text-gray-500 text-nowrap flex flex-row gap-1 items-center ">
                                <p className=" capitalize">
                                  {row.source
                                    .split("_")
                                    .join(" ")
                                    .toLowerCase()}
                                </p>
                                <div
                                  className={`capitalize font-semibold rounded-2xl text-xs px-2.5 py-0.5  ${row.transactionType === "IN" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"} flex flex-row gap-1`}
                                >
                                  <p className="">
                                    {row.transactionType === "IN"
                                      ? "Stock in"
                                      : "Stock out"}
                                  </p>
                                </div>
                              </td>
                              <td className="p-4 text-nowrap text-gray-400 text-xs">
                                {formatDate(row.createdAt)}
                              </td>
                              <td className="p-4">
                                {canFix(row) && (
                                  <div className="flex items-center justify-start gap-4 text-sm">
                                    <button
                                      className="text-gray-500 hover:underline hover:cursor-pointer"
                                      onClick={() => openEdit(row)}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      className="text-red-500 hover:underline hover:cursor-pointer"
                                      onClick={() => setDeletingStockOut(row)}
                                    >
                                      Delete
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination {...pagination} />
              </Card>

              {/* Mobile cards */}
              <div className="flex md:hidden flex-col gap-3">
                {searchBox}
                {isTransactionLogsLoading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <Card
                      key={index}
                      className="flex flex-col items-start gap-3 shadow-none! new-border"
                    >
                      <div className="flex flex-row items-center justify-between w-full">
                        <Skeleton width={168} />
                        <Skeleton width={100} />
                      </div>
                      <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                        <Skeleton width={155} />
                        <Skeleton width={80} />
                      </div>
                    </Card>
                  ))
                ) : isTransactionLogsError ? (
                  <Error
                    handleRefetchCount={handleTransactionRefetchCount}
                    text={"Unable to get transaction logs"}
                    subtext={
                      "Unable to get stock transaction logs. Please try again."
                    }
                  />
                ) : transactionLogsData?.transactionLogs?.length === 0 ? (
                  <Empty
                    text={"No transaction logs yet"}
                    subtext={
                      "No stock transaction logs yet. You can add by making transaction in (Pickup Request, Manual Intake, Redemption modules, or just press the stock out button to reduce "
                    }
                  />
                ) : filteredTransactionLogs?.length === 0 ? (
                  <Empty
                    text={"No stock movements found"}
                    subtext={
                      search.trim()
                        ? "No stock movements match your search."
                        : "No stock movements match the selected filters."
                    }
                  />
                ) : (
                  pagination.shownRows.map((row) => {
                    const { qty, label } = applyUnit(
                      row.quantity,
                      row.unit,
                      displayUnit,
                    );
                    const { qty: totalQty, label: totalLabel } = applyUnit(
                      row.currentTotal,
                      row.unit,
                      displayUnit,
                    );
                    return (
                      <Card
                        key={row.id}
                        className="flex flex-col items-start gap-3 shadow-none! new-border"
                      >
                        <div className="flex flex-row items-center justify-between w-full">
                          <MaterialTag
                            type={row?.material?.category?.name}
                            materialName={row?.material?.name}
                          />
                          <div className="flex flex-row gap-1 items-center">
                            <span className="text-xs text-gray-500 capitalize">
                              {row.source.split("_").join(" ").toLowerCase()}
                            </span>
                            <div
                              className={`capitalize font-medium rounded-2xl text-xs px-2.5 py-0.5  ${row.transactionType === "IN" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"} flex flex-row gap-1`}
                            >
                              <p className="">
                                {row.transactionType === "IN"
                                  ? "Stock in"
                                  : "Stock out"}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-row items-center justify-between w-full pt-2 border-t border-gray-100">
                          <p className="text-xs text-gray-400">
                            {formatDate(row.createdAt)}
                          </p>
                          <p className="text-sm font-bold text-text-primary tabular-nums">
                            {qty}
                            <span className="text-xs font-normal text-gray-400 ml-1">
                              {label}
                            </span>
                          </p>
                        </div>
                        <div className="flex flex-row items-center justify-between w-full">
                          <p className="text-xs text-gray-400">Current total</p>
                          <p className="text-xs font-semibold text-text-primary tabular-nums">
                            {totalQty}
                            <span className="text-xs font-normal text-gray-400 ml-1">
                              {totalLabel}
                            </span>
                          </p>
                        </div>
                        {canFix(row) && (
                          <div className="flex flex-row items-center justify-end gap-4 w-full text-sm">
                            <button
                              className="text-gray-500 hover:cursor-pointer"
                              onClick={() => openEdit(row)}
                            >
                              Edit
                            </button>
                            <button
                              className="text-red-500 hover:cursor-pointer"
                              onClick={() => setDeletingStockOut(row)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </Card>
                    );
                  })
                )}
                <ShowMore {...pagination} />
              </div>
            </section>
          </>
        )}
      </PageContent>
    </Page>
  );
}
