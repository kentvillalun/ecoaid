# Pagination and search: spec (2026-12-09)

Status: approved December 9, 2026.

## Why

Long lists are hard to scroll, even on desktop. This makes them easier to browse. It is not about loading speed.

## Decisions

- All in the browser: pages still load the full list. No backend, schema or API change.
- 20 rows per batch.
- Medium screens and up: numbered pages (`Showing 21–40 of 134`). Arrows and the current page are filled with the barangay color; other numbers have no outline. A disabled arrow is faded.
- Mobile: a filled "Show more" button that reveals the next 20 already-loaded rows.
- Both views share one page number, so resizing the window loses nothing.
- Search sits on the table's card, and also works on mobile. A table's filter sits beside it (above it on mobile), is the same height, and has no label or icon. Tabs stay above the card and keep their "Filter:" label.
- A wide table scrolls sideways on its own; the search and page controls stay put.
- Search waits for a 300 ms pause in typing before filtering.
- Searching or changing a filter goes back to page 1.
- No controls when a list has 20 rows or fewer. The search box always shows.
- Reports are left out.

## Rules that must not break

- Tab counts, filter counts and totals still count the whole list, never one page.
- Collection Requests: ticked rows stay ticked across pages and searches, and the batch button shows the full count.
- Leaderboard: searching never changes a rank.
- After a delete empties the last page, show the new last page.
- Works in dark mode and every color preset.

## Where

Staff and admin (pages, "Show more" and search):

| Screen | List | Search by |
|---|---|---|
| Residents | residents | name, phone |
| Collection Requests | requests | resident name |
| Manual Intake | history | name, material |
| MRF Inventory | stock movements | material |
| Program Funds | programs; transactions | name or description |
| Junkshop Sales | sales history | junkshop, material |
| Rewards | reward items; releases | item, resident |
| Redemption | program transactions | resident |
| Announcements | announcements | title |
| Leaderboard | rankings and award rankings | name |
| Super Admin | barangay accounts | barangay name |

Resident app ("Show more" only, no search): requests, updates, notifications, program history, standings.

Left out because they are short or only a preview: dashboard tables, settings materials and junkshops, price comparison, staff accounts, tables inside windows.

## Related

[intent.md](intent.md) for why, [plan.md](plan.md) for how and in what order.
