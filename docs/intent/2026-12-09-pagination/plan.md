# Pagination and search: implementation plan

Spec: [spec.md](spec.md). Status: approved December 9, 2026. All screens built. Some checks in Task 5 are still open.

**Goal:** numbered pages on larger screens, "Show more" on mobile, and search on the long staff and admin tables.

**How:** one pure helper, one hook, one footer component and the existing search box. Each screen already has a separate table (desktop) and card list (mobile), so the table maps `pageRows` and the cards map `shownRows`.

**Rules:** one folder, no worktrees or subagents. No commits unless Kent asks, no Claude trailers. Keep each file's line endings. Do not touch Reports, the sidebar or the backend.

**Watch for:**
- A tab count, filter count or total computed from one page instead of the whole list.
- A ticked collection request lost when the page or search changes.
- A leaderboard rank that changes while searching.
- A search crashing on an empty field (no phone, no middle name).
- An empty last page after a delete.

All paths are under `frontend/src/`.

## Task 1: shared pieces

- [x] `lib/paginate.js`:
  - `PAGE_SIZE = 20`
  - `paginate(rows = [], page, size = PAGE_SIZE)` returns `{ page, pageCount, from, to, total, pageRows, shownRows }`, with `page` kept between 1 and `pageCount`.
  - `pageNumbers(page, pageCount)` returns the first, last, current and its neighbors, with `"…"` for gaps.
  - `matches(query, ...values)`: true when the trimmed query is empty or found in any value, ignoring case and empty values.
- [x] `lib/paginate.check.js`: assert an empty list, 20 and 21 rows, a page past the end, `pageNumbers(4, 7)`, and `matches` with a missing value. Run: `node src/lib/paginate.check.js`.
- [x] `hooks/usePagination.js`: `usePagination(rows, resetKey)` holds the page number, goes back to 1 when `resetKey` changes, and returns the result of `paginate` plus `setPage`.
- [x] `components/ui/Pagination.jsx`: the numbered footer (`hidden md:flex`) and "Show more" (`md:hidden`). Renders nothing for one page. `gradient-button`, or `gradient-button-admin` for admin. Real buttons with labels on the arrows.
- [x] `components/ui/SearchInput.jsx`: take `value`, `onChange`, `placeholder`; remove `md:hidden`.

## Task 2: Residents, then stop

- [x] `app/(barangay)/residents/page.jsx`: search name and phone, combined with the sitio filter. Counts and the flagged card keep using the full list.
- [x] Check on the demo database, desktop and mobile. Set `PAGE_SIZE` to 3 while testing if the list is short, then put 20 back.
- [x] **Kent looks before the rest.**

## Task 3: other staff screens

- [x] `collection-requests/page.jsx` and `components/requests/RequestTable.jsx`
- [x] `manual-intake/page.jsx`
- [x] `mrf-inventory/page.jsx` (stock movements)
- [x] `program-funds/page.jsx` (programs and transactions)
- [x] `junkshop-sales/page.jsx` (sales history)
- [x] `reward-inventory/page.jsx` (items and releases)
- [x] `redemption/programs/[id]/page.jsx` and `components/redemption/TransactionTable.jsx`
- [x] `announcements/page.jsx`
- [x] `leaderboard/page.jsx` and `components/leaderboard/AwardRankingView.jsx`
- [x] Check each: counts unchanged, search, page change, empty result.

## Task 4: Super Admin and residents

- [x] `components/admin/barangay-accounts/BarangayTable.jsx` and its page.
- [x] Resident "Show more": `requests`, `updates`, `notifications`, `programs/history`, `standings`.

## Task 5: test and record

- [x] `npm run build` passes; the changed files lint clean (older lint errors remain in other files).
- [ ] Desktop, 390px mobile, dark mode, one other color preset, resizing mid-list, and every "Watch for" line. Still open: light mode, another preset, resizing mid-list, a real phone, ticked requests across pages (the demo database has no approved requests).
- [x] Update `docs/compliance-matrix.md` section 4, `docs/current-progress.md` and `docs/PROGRESS.md`.
