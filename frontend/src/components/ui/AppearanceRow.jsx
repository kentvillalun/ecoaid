"use client";

import { useState } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  ComputerDesktopIcon,
  MoonIcon,
  SunIcon,
} from "@heroicons/react/24/outline";
import { useAppearance } from "./AppearanceSync";

const OPTIONS = [
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
  { value: "system", label: "System", icon: ComputerDesktopIcon },
];

// One "Appearance" row that opens into the three choices.
// `variant="card"` is for the resident Profile page, "nav" for the sidebars.
export const AppearanceRow = ({ variant = "nav" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const appearance = useAppearance();
  if (!appearance) return null;

  const { choice, choose } = appearance;
  const current = OPTIONS.find((option) => option.value === choice);
  const CurrentIcon = current?.icon ?? ComputerDesktopIcon;
  const isCard = variant === "card";

  return (
    // the mobile drawer closes on any click that reaches it, so keep ours here
    <div
      onClick={(e) => e.stopPropagation()}
      className={isCard ? "flex flex-col rounded-2xl bg-surface p-4 new-border" : "flex flex-col"}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex w-full flex-row items-center text-left hover:cursor-pointer ${
          isCard ? "gap-5" : "gap-3.5 p-2 px-3 rounded-xl hover:bg-gray-100"
        }`}
      >
        {isCard ? (
          <span className="min-w-10 min-h-10 rounded-full bg-muted-accent/15 flex items-center justify-center">
            <CurrentIcon className="w-6 h-6 text-text-primary" />
          </span>
        ) : (
          <CurrentIcon className="h-4 w-4 hidden md:block stroke-text-secondary" />
        )}
        <span className={`flex-1 ${isCard ? "font-medium text-text-primary" : "text-base text-text-secondary"}`}>
          Appearance
        </span>
        <span className="text-xs text-text-secondary">{current?.label}</span>
        <ChevronDownIcon className={`h-4 w-4 stroke-text-secondary transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* same slide as the sidebar groups; invisible keeps closed choices out of the tab order */}
      <div className={`grid transition-all duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className={`overflow-hidden transition-[visibility] duration-300 ${isOpen ? "visible" : "invisible"}`}>
          <div className={`flex flex-col gap-1 ${isCard ? "pt-2" : "pt-1"}`}>
            {OPTIONS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={choice === value}
                onClick={() => choose(value)}
                className={`flex flex-row items-center gap-3 rounded-xl py-2 pr-3 text-left text-sm hover:cursor-pointer ${
                  isCard ? "pl-15" : "pl-9"
                } ${choice === value ? "gradient-button text-white font-medium" : "text-text-secondary hover:bg-gray-100"}`}
              >
                <Icon className="h-4 w-4" />
                <span className="flex-1">{label}</span>
                {choice === value && <CheckIcon className="h-4 w-4" />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
