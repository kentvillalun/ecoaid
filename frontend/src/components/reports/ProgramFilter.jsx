"use client";

import { RectangleStackIcon } from "@heroicons/react/24/outline";
import { FilterDropdown } from "./FilterDropdown";
import { useFetch } from "@/hooks/useFetch";

// Every program of the barangay, active or not, so reports on a closed
// program can still be filtered. Open to every role that can see Reports.
export const ProgramFilter = ({ value, onChange }) => {
  const { data } = useFetch({ url: "/api/reports/programs" });

  const options = (data?.programs ?? []).map((p) => ({
    value: p.id,
    label: p.isActive ? p.name : `${p.name} (inactive)`,
  }));

  return (
    <FilterDropdown
      icon={<RectangleStackIcon className="w-4" />}
      allLabel="All Programs"
      options={options}
      value={value}
      onChange={onChange}
    />
  );
};
