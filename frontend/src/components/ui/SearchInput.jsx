import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";

const DEBOUNCE_MS = 300;

export const SearchInput = ({
  value,
  onChange,
  placeholder = "Search",
  children, // the list's filter dropdown, if it has one
  className = ""
}) => {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);

  // the desktop and mobile boxes share one value, so follow changes from the other
  if (lastValue !== value) {
    setLastValue(value);
    setText(value);
  }

  // report the text once typing pauses
  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => onChange(text), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <div className={`w-full flex flex-col-reverse md:flex-row md:flex-wrap md:items-center gap-3 ${className}`}>
      <div className="w-full md:flex-1 md:min-w-48 flex flex-row items-center gap-2 px-3 h-10 rounded-xl bg-surface border border-border focus-within:border-accent transition-all">
        <MagnifyingGlassIcon className="w-4 shrink-0 stroke-text-secondary" />
        <input
          type="search"
          className="w-full outline-none bg-transparent text-sm text-text-primary"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
      </div>
      {children}
    </div>
  );
};
