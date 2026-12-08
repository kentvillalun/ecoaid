import { useState } from "react";
import { paginate } from "@/lib/paginate";

// resetKey: pass the search and filters, so changing them goes back to page 1
export const usePagination = (rows, resetKey) => {
  const [page, setPage] = useState(1);
  const [lastKey, setLastKey] = useState(resetKey);

  if (lastKey !== resetKey) {
    setLastKey(resetKey);
    setPage(1);
  }

  return { ...paginate(rows, page), setPage };
};
