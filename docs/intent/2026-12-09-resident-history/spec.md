# Spec: beneficiary in the resident's redemption history
Intent: [intent.md](intent.md). Status: approved December 9, 2026.

## 1. Backend

`getMyHistory` in `backend/src/controllers/redemption.controller.js`:

- The release query also selects `beneficiary: { select: { firstName, middleName, lastName } }` (same shape as the reward releases list in `reward-inventory.controller.js`).
- Each "CLAIMED" entry gets `beneficiary` (the object, or `null`). "EARNED" entries are unchanged.
- The query is already scoped to the caller (`residentId: id, barangayId`); nothing about scope changes. No schema change.

## 2. Frontend

- The page uses `formatFullName` from `frontend/src/lib/formatFullName.js`, which already skips an "NA" middle name (the input-cleaning review fix). The barangay reward page uses it too, replacing its local `formatBeneficiary`; its look does not change.
- `programs/history/page.jsx`: a CLAIMED card with a `beneficiary` gets a footer row under the reward and points lines:

```
[Claimed]                       Dec 8, 2026
2 × Rice 1kg                        -30 pts
Plastic for Rice
-------------------------------------------
Beneficiary                  Juan Dela Cruz
```

- The footer uses the same classes as the materials footer on a "Brought" card (top divider, `text-sm`, label gray-600, value gray-500, dark mode follows the existing gray remap). The value is `truncate` so a long name does not break the row.
- No beneficiary (null): no footer, card unchanged.

## 3. Rules and limits

- Releases without a beneficiary (continuous programs, made before item 6) show no row.
- The name is shown as saved (already cleaned when it was recorded).
- After this, limit 3 of item 6 in the compliance matrix is closed.

## 4. Test plan

- On `ecoaid_demo` (never Neon): a resident with a one-time-program release that has a beneficiary, one without; open History in the browser, light and dark, 390px wide; check the barangay reward screen still shows its beneficiary lines.
- Lint and build.
