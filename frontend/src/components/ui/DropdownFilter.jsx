// Filter dropdown for open-ended, growing entities (junkshops, programs, etc.)
// where a fixed tab/pill list (see StatusChip) doesn't scale.
export const DropdownFilter = ({
  options,
  value,
  onChange,
  className = "",
  label = "Filter", // for screen readers; the options say what it filters
}) => {
  return (
    <div className={`flex flex-row items-center gap-2 ${className}`}>
      <div className="bg-surface new-border rounded-xl px-3 h-10 flex items-center text-sm text-gray-600 outline-none hover:cursor-pointer w-full">
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="outline-none h-full w-full"
          disabled={options?.length === 1 && options[0]?.disabled}
        >
          {options?.map((opt) => (
            <option value={opt.value} key={opt.value} disabled={opt.disabled}>
              {opt.label}
              {typeof opt.count === "number" && !opt.disabled
                ? ` (${opt.count})`
                : ""}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
