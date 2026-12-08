"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { toast } from "sonner";
import { PlusIcon, TrophyIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Error } from "@/components/ui/Error";
import { Spinner } from "@/components/ui/Spinner";
import { useFetch } from "@/hooks/useFetch";
import { useMutation } from "@/hooks/useMutation";
import { getEndDate, manilaToday } from "@/lib/awardDates";
import { formatReportDate } from "@/lib/formatReportDate";
import { unitLabel } from "../AwardCard";
import { ToggleRow } from "../ToggleRow";

const DURATIONS = [
  { key: "week", label: "1 week" },
  { key: "month", label: "1 month" },
  { key: "quarter", label: "3 months" },
  { key: "custom", label: "Custom" },
];

const schema = yup.object({
  title: yup.string().trim().required("Title is required"),
  prize: yup.string().trim().required("Prize is required"),
  startDate: yup.string().required("Start date is required"),
  endDate: yup
    .string()
    .required("End date is required")
    .test("after-start", "The end date can't be before the start date", function (value) {
      return !value || value >= this.parent.startDate;
    }),
});

const chipClass = (isActive) =>
  `text-xs px-3 py-1.5 rounded-lg font-medium border hover:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
    isActive ? "gradient-button text-white border-transparent" : "bg-surface text-text-secondary border-border"
  }`;

// iPhone Safari draws date inputs wider than w-full unless its native styling is off
const dateClass = "input mb-0 min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left";

const FieldError = ({ message }) =>
  message ? <p className="text-xs text-red-500 text-start">{message}</p> : null;

// mode "create", "edit" (changes `award`) or "rerun" (a new one copied from it)
export const AwardFormModal = ({ mode, award, onClose, onSaved }) => {
  const isEdit = mode === "edit";
  // the server enforces the same locks
  const isLocked = isEdit && (award.hasRecords || award.winnerState !== "NONE");
  const isConfirmed = isEdit && award.winnerState === "CONFIRMED";
  const today = manilaToday();

  const [refetchCount, setRefetchCount] = useState(0);
  const { data, isError } = useFetch({ url: "/api/material/barangay", refetchCount });
  const { makeRequest, errorMessageRef, isLoading } = useMutation();

  const [duration, setDuration] = useState(isEdit ? "custom" : "month");
  const [selected, setSelected] = useState(() =>
    Object.fromEntries(
      (award?.materials ?? []).map((m) => [m.materialId, m.pointValue ?? ""]),
    ),
  );
  const [usePoints, setUsePoints] = useState(award?.usesPoints ?? false);
  const [materialError, setMaterialError] = useState(null);
  const [announce, setAnnounce] = useState(false);
  // the request body waiting for confirmation
  const [pending, setPending] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    mode: "onTouched",
    defaultValues: {
      title: award?.title ?? "",
      prize: award?.prize ?? "",
      // "run again" starts with empty dates, so they are chosen on purpose
      startDate: isEdit ? award.startDate : mode === "rerun" ? "" : today,
      endDate: isEdit ? award.endDate : mode === "rerun" ? "" : getEndDate(today, "month"),
    },
  });

  // active materials, plus (when editing) any the award has that were retired
  const active = data?.materials ?? [];
  const retired = isEdit
    ? award.materials
        .filter((m) => !active.some((a) => a.id === m.materialId))
        .map((m) => ({
          id: m.materialId,
          name: m.name,
          defaultUnit: m.unit,
          category: { name: "Retired" },
        }))
    : [];
  const materials = data ? [...active, ...retired] : [];

  const picked = materials.filter((m) => m.id in selected);
  const isMixed = new Set(picked.map((m) => unitLabel(m.defaultUnit))).size > 1;
  const withPoints = usePoints || isMixed;

  // grouped like the Create Program modal; a locked award only lists its own
  const materialsByCategory = (isLocked ? picked : materials).reduce((acc, material) => {
    const categoryName = material.category?.name ?? "Uncategorized";
    if (!acc[categoryName]) acc[categoryName] = [];
    acc[categoryName].push(material);
    return acc;
  }, {});

  const fillEndDate = (start, key) => {
    if (start && key !== "custom") setValue("endDate", getEndDate(start, key), { shouldValidate: true });
  };

  const chooseDuration = (key) => {
    setDuration(key);
    fillEndDate(getValues("startDate"), key);
  };

  const toggleMaterial = (id) => {
    setMaterialError(null);
    setSelected((prev) => {
      const next = { ...prev };
      if (id in next) delete next[id];
      else next[id] = "";
      return next;
    });
  };

  // the whole card toggles the material, like in the Create Program modal
  const renderMaterialCard = (material) => {
    const isChecked = material.id in selected;
    const unit = unitLabel(material.defaultUnit);

    return (
      <div
        key={material.id}
        className={`flex flex-col gap-2 rounded-lg border p-3 bg-surface transition-colors ${
          isChecked ? "border-accent" : "border-border hover:border-accent/40"
        }`}
      >
        <button
          type="button"
          aria-pressed={isChecked}
          disabled={isLocked}
          onClick={() => toggleMaterial(material.id)}
          className="flex flex-row items-center justify-between gap-2 text-left hover:cursor-pointer disabled:cursor-default"
        >
          <span className={`text-sm ${isChecked ? "text-accent font-medium" : "text-text-primary"}`}>
            {material.name} <span className="text-xs text-text-secondary">({unit})</span>
          </span>
          {!isLocked &&
            (isChecked ? (
              <XMarkIcon className="w-4 h-4 stroke-accent shrink-0" />
            ) : (
              <PlusIcon className="w-4 h-4 stroke-text-secondary shrink-0" />
            ))}
        </button>

        {isChecked && withPoints && (
          <div className="flex flex-row items-center gap-2">
            <input
              type="number"
              min="0"
              step="any"
              aria-label={`Points per ${unit} of ${material.name}`}
              placeholder="0"
              className="input mb-0 w-full"
              readOnly={isLocked}
              value={selected[material.id]}
              onChange={(e) => {
                setMaterialError(null);
                setSelected((prev) => ({ ...prev, [material.id]: e.target.value }));
              }}
            />
            <span className="text-xs text-accent text-nowrap">pts/{unit}</span>
          </div>
        )}
      </div>
    );
  };

  const review = (values) => {
    if (!data) return setMaterialError("The materials have not loaded yet");
    if (picked.length === 0) return setMaterialError("Pick at least one material");
    if (withPoints && picked.some((m) => !(Number(selected[m.id]) > 0))) {
      return setMaterialError("Give every picked material points above 0");
    }

    setPending({
      ...values,
      materials: picked.map((m) => ({
        materialId: m.id,
        pointValue: withPoints ? Number(selected[m.id]) : null,
      })),
      announce: !isEdit && announce,
    });
  };

  const save = async () => {
    if (isLoading) return;

    toast.loading("Saving award");
    const success = await makeRequest({
      url: isEdit ? `/api/leaderboard/awards/${award.id}` : "/api/leaderboard/awards",
      method: isEdit ? "PATCH" : "POST",
      body: pending,
    });
    toast.dismiss();

    if (success) {
      toast.success(isEdit ? "Award updated" : "Award created");
      onSaved();
      onClose();
    } else {
      setPending(null);
      toast.error(errorMessageRef.current ?? "Saving the award failed");
    }
  };

  const isPastStart = pending && pending.startDate < today && (!isEdit || pending.startDate !== award.startDate);
  const isExtending = pending && isEdit && pending.endDate > award.endDate && isLocked;

  return createPortal(
    <>
      <Modal
        isOpen={true}
        onClose={onClose}
        icon={<TrophyIcon className="w-6 stroke-accent" />}
        title={isEdit ? "Edit Award" : "Create Award"}
        subtitle="Residents see the prize and the materials that count"
        confirmLabel={isEdit ? "Save Changes" : "Create Award"}
        confirmClassName="gradient-button transition-all duration-200 ease-in-out"
        onConfirm={() => handleSubmit(review)()}
      >
        <div className="p-6 flex flex-col gap-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="awardTitle" className="text-text-primary font-medium">
                Title <span className="text-red-500">*</span>
              </label>
              <input id="awardTitle" className="input mb-0" placeholder="e.g. Best in Plastic Bottles" {...register("title")} />
              <FieldError message={errors.title?.message} />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="awardPrize" className="text-text-primary font-medium">
                Prize <span className="text-red-500">*</span>
              </label>
              <input id="awardPrize" className="input mb-0" placeholder="e.g. 5 kg of rice" readOnly={isConfirmed} {...register("prize")} />
              <FieldError message={errors.prize?.message} />
            </div>
          </div>

          {isLocked && (
            <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-700">
              {isConfirmed
                ? "A winner is confirmed. Only the title can be changed."
                : "This award has records. Materials, points and the start date are locked; the end date can only be moved later."}
            </p>
          )}

          <div className="flex flex-col gap-2">
            <div>
              <p className="text-text-primary font-medium">Duration</p>
              <p className="text-text-primary text-sm">Only contributions made within these dates are counted.</p>
            </div>
            <div className="flex flex-row flex-wrap gap-2">
              {DURATIONS.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  className={chipClass(duration === d.key)}
                  disabled={isLocked}
                  onClick={() => chooseDuration(d.key)}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="awardStart" className="text-text-primary font-medium">
                  Start date <span className="text-red-500">*</span>
                </label>
                <input
                  id="awardStart"
                  type="date"
                  className={dateClass}
                  readOnly={isLocked}
                  {...register("startDate", { onChange: (e) => fillEndDate(e.target.value, duration) })}
                />
                <FieldError message={errors.startDate?.message} />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="awardEnd" className="text-text-primary font-medium">
                  End date <span className="text-red-500">*</span>
                </label>
                <input
                  id="awardEnd"
                  type="date"
                  className={dateClass}
                  min={isLocked ? award.endDate : undefined}
                  readOnly={isConfirmed || (!isLocked && duration !== "custom")}
                  {...register("endDate")}
                />
                <FieldError message={errors.endDate?.message} />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div>
              <p className="text-text-primary font-medium">
                Materials that count <span className="text-red-500">*</span>
              </p>
              <p className="text-text-primary text-sm">
                Select the materials you want residents to contribute for this award.
              </p>
            </div>

            <ToggleRow
              label="Use points"
              description={
                isMixed
                  ? "Needed because you picked both kg and pieces materials. Set the points for each one."
                  : "Turn this on to rank contributions by points. Off, they are ranked by total kg or pieces."
              }
              isOn={withPoints}
              disabled={isLocked || isMixed}
              onToggle={() => setUsePoints((prev) => !prev)}
            />

            {isError ? (
              <Error handleRefetchCount={() => setRefetchCount((prev) => prev + 1)} />
            ) : (
              !data && <Spinner />
            )}

            <div className="flex flex-col gap-4">
              {Object.entries(materialsByCategory).map(([categoryName, items]) => (
                <div className="flex flex-col gap-2" key={categoryName}>
                  <p className="text-text-primary capitalize">{categoryName}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-2">
                    {items.map(renderMaterialCard)}
                  </div>
                </div>
              ))}
            </div>
            <FieldError message={materialError} />
          </div>

          {!isEdit && (
            <ToggleRow
              label="Announce to residents"
              description="Turn this on to post an announcement so residents know about this award."
              isOn={announce}
              onToggle={() => setAnnounce((prev) => !prev)}
            />
          )}
        </div>
      </Modal>

      {pending && (
        <ConfirmModal
          isOpen={true}
          title={isEdit ? "Save these changes?" : "Create this award?"}
          subtitle="Check the details before saving"
          confirmLabel={isEdit ? "Save" : "Create"}
          isLoading={isLoading}
          onClose={() => !isLoading && setPending(null)}
          onConfirm={save}
        >
          <div className="p-6 flex flex-col gap-3 text-sm text-gray-600">
            <p className="font-bold text-text-primary">{pending.title.trim()}</p>
            <p>Prize: {pending.prize.trim()}</p>
            <p>
              {formatReportDate(pending.startDate)} to {formatReportDate(pending.endDate)}
            </p>
            <ul className="list-disc pl-5">
              {picked.map((m) => (
                <li key={m.id}>
                  {m.name}
                  {withPoints && `: ${selected[m.id]} pts per ${unitLabel(m.defaultUnit)}`}
                </li>
              ))}
            </ul>
            {isPastStart && (
              <p className="rounded-lg bg-red-50 p-3 text-red-600">
                The start date has already passed. Contributions made before residents knew about this
                award will count, which may be unfair to other residents.
              </p>
            )}
            {isExtending && (
              <p className="rounded-lg bg-yellow-50 p-3 text-yellow-700">
                Everything contributed up to the new end date will count, for every resident.
              </p>
            )}
            {!isLocked && (
              <p className="text-xs">
                Once a resident contributes one of these materials within the dates, the materials,
                points and start date can no longer be changed.
              </p>
            )}
            {pending.announce && <p className="text-xs">An announcement will be posted to residents.</p>}
          </div>
        </ConfirmModal>
      )}
    </>,
    document.body,
  );
};
