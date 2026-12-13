# SMS Notices Implementation Plan

> **For agentic workers:** follow the steps in order; steps use checkbox (`- [ ]`) syntax.

**Goal:** Staff press a button to text residents about a reward or an announcement, and can look back at every send.

**Spec:** `spec.md` in this folder (intent: `intent.md`).

**Architecture:** One `SmsBroadcast` table, one `/sms` router that builds the message and the recipients on the server, a shared confirm modal used from two pages, and a history page.

## Global Constraints

- JavaScript only, Prisma only, every query scoped to `req.user.barangayId`.
- Who may send and see history: `CAPTAIN`, `SECRETARY`, `SK`.
- Recipients: role `RESIDENT`, `isActive`, `isVerified`, phone passing `isPhone`.
- No real SMS in development: `SMS_DRY_RUN=true` in `backend/.env` before any code calls `sendSms`.
- Nothing is committed unless Kent asks. No branch unless Kent says so.
- Migration runs on local `ecoaid_demo` only; check `DATABASE_URL` first.

## Review Focus

- Double press or two staff sending the same item: one send, the second is refused.
- A resident whose points are exactly the item's cost: included.
- Item out of stock, inactive program, or an item or announcement of another barangay: refused by the server, not only hidden.
- Semaphore down or answering with an error object: counted as failed, the record still finishes.
- Long title or names with `ñ`: shortened text stays within 320 characters and cuts at a whole word.

## Task 1: Message text

**Files:** create `backend/src/utils/smsMessage.js`, `backend/src/utils/smsMessage.check.js`.

**Produces:**
- `rewardMessage({ barangay, firstName, points, program, item, cost }) -> string`
- `announcementMessage({ barangay, title, content }) -> string` (at most 320 characters)
- `smsCredits(message) -> number` (`Math.ceil(message.length / 160)`)

- [ ] Write the check script (assert, like `cleanInput.check.js`): exact reward text from the spec; points `250.456` shows `250.45`; short announcement keeps all content and ends `Open EcoAid for more if you can.`; long one is `<= 320`, ends `Open EcoAid if you can, or visit your barangay for the rest.`, no half word; a title long enough to leave no room for content still returns `<= 320`; credits 160 → 1, 161 → 2.
- [ ] Run `node src/utils/smsMessage.check.js`: fails. Write the functions. Run again: passes.

## Task 2: Table

**Files:** `backend/prisma/schema.prisma`, new migration.

- [ ] Add `enum SmsKind { REWARD ANNOUNCEMENT }` and `model SmsBroadcast` with the spec's fields (`targetId String @db.Uuid`, no relation; `finishedAt DateTime?`; counts default 0), relation to `Barangay`, `@@index([barangayId, createdAt])`.
- [ ] `npx prisma migrate dev --name add_sms_broadcast` on `ecoaid_demo`, then `npx prisma generate`.

## Task 3: Sending and endpoints

**Files:** `backend/.env` (add `SMS_DRY_RUN=true` first), `backend/src/utils/sms.js`, create `backend/src/controllers/sms.controller.js`, `backend/src/routes/sms.route.js`, mount `/sms` in `server.js`.

**Produces:**
- `sendSms(numbers: string[], message) -> Promise<{ sent, failed }>` in `sms.js`. Dry run (flag or no key) logs and counts all as sent. Posts to `/api/v4/messages`; a non-OK response, a non-array body or a thrown request counts the whole call as failed; entries with status `Failed` count as failed. Never throws. `sendOtp` unchanged.
- `GET /sms/preview?kind&targetId` → `{ message, recipientCount, credits, lastSent: { createdAt, recipientCount } | null }`
- `POST /sms/send` `{ kind, targetId }` → `202`
- `GET /sms/history` → `{ broadcasts }`, each with `status` `SENDING`, `SENT` or `INTERRUPTED`

- [ ] One function builds `{ title, template, recipients: [{ phone, message }] }` for a kind and target; preview and send both use it, so they cannot disagree.
- [ ] Reward: item and program belong to the barangay, program active, available above 0, module `hasRewardInventory` on. Points: one query for the program's redemption items and one for its releases, summed per resident with the `getResidentProgramBalance` formula; keep `points >= pointCost`.
- [ ] Send: `400` if no recipients, or a record for this kind and target has `finishedAt: null` and is under 30 minutes old. Create the record, answer `202`, then send without awaiting: announcements in groups of 1,000; rewards one call each, 600 ms apart. Save `sentCount`, `failedCount`, `finishedAt`; log any error.
- [ ] Routes: `authenticateBarangay`, `requireRoles(["CAPTAIN", "SECRETARY", "SK"])` on all three.
- [ ] Check with a temporary server on port 5002: preview counts against hand-counted balances on `ecoaid_demo`; Treasurer gets 403; a random target id gets 404; second send while unfinished gets 400; console shows the dry-run messages.

## Task 4: Buttons and confirm window

**Files:** create `frontend/src/components/sms/SmsConfirmModal.jsx`; modify `app/(barangay)/reward-inventory/page.jsx`, `components/announcements/AnnouncementDetailModal.jsx`.

**Produces:** `<SmsConfirmModal kind targetId onClose onSent />`, built like `DeleteRewardItemModal` on `ConfirmModal`, `useFetch` (preview) and `useMutation` (send).

- [ ] Modal: loading and error states of the preview, the sample message, "To N residents", "About N credits", a warning with the last send, Send disabled when N is 0, server's error in the toast.
- [ ] Reward page: "Text residents" on the desktop row and the phone card when the role is allowed and `available > 0`; "Texted {date} · N residents" from `/api/sms/history` (empty url for other roles).
- [ ] Announcement details: "Send as SMS" and the last send line. Delete stays as it is.

## Task 5: History page

**Files:** create `app/(barangay)/sms-history/page.jsx`; modify `lib/roles.js`, `components/navigation/Sidebar.jsx` (Community group).

- [ ] Follow the Announcements page: table on desktop, cards on phones, `usePagination`, loading, error and empty states. Columns: date, about (title and kind), message, sent by, residents, failed, status.

## Task 6: Privacy text, docs, final check

**Files:** `frontend/src/lib/privacyContent.js` (the spec's sentence and a new last-updated date), `docs/business-rules.md` (new section), `docs/module-boundaries.md`, `docs/compliance-matrix.md` (item 7), `docs/PROGRESS.md`, `docs/current-progress.md`, `CLAUDE.md` (route list, model).

- [ ] Browser check at desktop and 390px on `ecoaid_demo`: both buttons, confirm window, history, Treasurer sees neither.
- [ ] `npm run lint` and `npm run build` in `frontend/`.
- [ ] Kent: one real long send to his own number, then compare the Semaphore balance with the estimate.
- [ ] Production, by Kent: `npx prisma migrate deploy` before the new backend runs; do not set `SMS_DRY_RUN` there.
