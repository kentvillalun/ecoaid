"use client";

// same switch as the toggles in the Create Program modal
export const ToggleRow = ({ label, description, isOn, onToggle, disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={isOn}
    disabled={disabled}
    onClick={onToggle}
    className="flex flex-row items-center justify-between gap-3 rounded-lg border border-border bg-surface p-3 w-full text-left hover:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
  >
    <div className="flex flex-col gap-0.5">
      <p className="text-sm font-medium text-text-primary">{label}</p>
      <p className="text-xs text-text-secondary">{description}</p>
    </div>
    <div
      className={`w-11 h-6 rounded-full relative shrink-0 transition-colors ${isOn ? "gradient-button" : "bg-gray-200"}`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white absolute top-0.5 shadow-sm transition-all ${isOn ? "left-5" : "left-0.5"}`}
      />
    </div>
  </button>
);
