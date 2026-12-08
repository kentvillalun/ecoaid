"use client";

import { ACTIVE_STATES } from "./AwardCard";

const VIEW_OPTIONS = [
  {
    key: "rankings",
    label: "Rankings",
    intro: "See who has contributed the most recyclables, by weight or by pieces.",
  },
  {
    key: "awards",
    label: "Awards",
    intro: "Each award gives a prize to the top contributor of its materials within its dates.",
  },
];

export const countActiveAwards = (awards = []) =>
  awards.filter((a) => ACTIVE_STATES.includes(a.state)).length;

// same switch as the one on the inventory page, with a line about the open view
export const ViewToggle = ({ value, onChange, awardCount }) => (
  <div className="flex flex-col gap-2 py-2">
    <div className="flex flex-row w-full md:w-80 bg-surface new-border rounded-xl p-1 gap-1">
      {VIEW_OPTIONS.map((opt) => (
        <button
          key={opt.key}
          type="button"
          aria-pressed={value === opt.key}
          onClick={() => onChange(opt.key)}
          className={`flex-1 text-sm px-4 py-2.5 rounded-[9px] font-semibold text-nowrap transition-all duration-200 hover:cursor-pointer ${
            value === opt.key ? "gradient-button text-white" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          {opt.label}
          {opt.key === "awards" && awardCount > 0 && ` (${awardCount})`}
        </button>
      ))}
    </div>
    <p className="text-xs text-text-secondary">
      {VIEW_OPTIONS.find((opt) => opt.key === value)?.intro}
    </p>
  </div>
);
