// gold, silver and bronze rings
const RINGS = {
  1: "from-[#FDE68A] to-[#D97706]",
  2: "from-[#F1F5F9] to-[#94A3B8]",
  3: "from-[#FED7AA] to-[#C2652A]",
};

const SIZES = {
  sm: "w-6 h-6 p-0.5 text-[11px]",
  md: "w-10 h-10 p-[3px] text-base",
  lg: "w-14 h-14 p-1 text-2xl",
};

// for ranks 1 to 3; the center follows the barangay's theme
export const RankMedal = ({ rank, size = "sm" }) => (
  <span
    role="img"
    aria-label={`Rank ${rank}`}
    className={`inline-flex shrink-0 rounded-full bg-linear-to-br ${RINGS[rank]} ${SIZES[size]}`}
  >
    <span className="flex w-full h-full items-center justify-center rounded-full bg-linear-to-b from-accent-hover to-accent-dark font-bold leading-none text-white">
      {rank}
    </span>
  </span>
);
