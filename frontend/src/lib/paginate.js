// Pagination and search rules for lists that are already fully loaded
export const PAGE_SIZE = 20;

// pageRows is one page (tables), shownRows is everything up to it ("Show more" on mobile)
export const paginate = (rows = [], page = 1, size = PAGE_SIZE) => {
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(page, 1), pageCount);
  const start = (current - 1) * size;
  const end = Math.min(start + size, total);

  return {
    page: current,
    pageCount,
    total,
    from: total ? start + 1 : 0,
    to: end,
    pageRows: rows.slice(start, end),
    shownRows: rows.slice(0, end),
  };
};

// first, last, current and its neighbors; "…" marks a gap
export const pageNumbers = (page, pageCount) => {
  const numbers = [];
  for (let n = 1; n <= pageCount; n++) {
    if (n !== 1 && n !== pageCount && Math.abs(n - page) > 1) continue;
    if (numbers.length && n - numbers.at(-1) > 1) numbers.push("…");
    numbers.push(n);
  }
  return numbers;
};

// every typed word must appear somewhere in the values
export const matches = (query, ...values) => {
  const text = values.filter(Boolean).join(" ").toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};
