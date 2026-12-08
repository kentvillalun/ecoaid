import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { pageNumbers } from "@/lib/paginate";

const BOX = "min-w-8 h-8 rounded-xl flex items-center justify-center text-xs";

// Numbered footer for the desktop table. Takes what usePagination returns.
export const Pagination = ({
  page,
  pageCount,
  total,
  from,
  to,
  setPage,
  fillClass = "gradient-button",
}) => {
  if (pageCount <= 1) return null;

  const arrow = `${BOX} ${fillClass} text-white cursor-pointer disabled:opacity-40 disabled:cursor-default`;

  return (
    <div className="w-full flex flex-row flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
      <p className="text-xs text-text-secondary">
        Showing {from}–{to} of {total}
      </p>
      <nav aria-label="Pagination" className="flex flex-row items-center gap-1">
        <button
          type="button"
          aria-label="Previous page"
          className={arrow}
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeftIcon className="w-4" />
        </button>
        {pageNumbers(page, pageCount).map((n, index) =>
          n === "…" ? (
            <span key={`gap-${index}`} className="px-1 text-text-secondary">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              aria-current={n === page ? "page" : undefined}
              className={`${BOX} cursor-pointer ${n === page ? `${fillClass} text-white font-medium` : "text-text-primary hover:bg-bg"}`}
              onClick={() => setPage(n)}
            >
              {n}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Next page"
          className={arrow}
          disabled={page === pageCount}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRightIcon className="w-4" />
        </button>
      </nav>
    </div>
  );
};

// "Show more" for the mobile card list
export const ShowMore = ({
  page,
  pageCount,
  total,
  to,
  setPage,
  fillClass = "gradient-button",
}) => {
  if (pageCount <= 1) return null;

  return (
    <div className="flex flex-col items-center gap-2">
      {page < pageCount && (
        <button
          type="button"
          className={`${fillClass} w-full py-3 rounded-xl text-sm font-medium text-white cursor-pointer`}
          onClick={() => setPage(page + 1)}
        >
          Show more
        </button>
      )}
      <p className="text-xs text-text-secondary">
        {to} of {total} shown
      </p>
    </div>
  );
};
