# Spec: SMS notices to residents, sent by staff
Status: draft, December 13, 2026. Intent: `intent.md` in this folder.

## What staff see

| Place | Change |
|---|---|
| Reward Inventory, reward item row (card on phones) | "Text residents" button. Under it, "Texted Dec 13 · 18 residents" once sent |
| Announcements, "View details" window | "Send as SMS" button, with the last send or "Not sent as SMS yet" |
| Confirm window (both) | The message, number of residents, estimated credits, a warning if already sent, Cancel and Send |
| New page "SMS history" under Community | Date, what was sent, message, sent by, residents reached, failed, status. Newest first, paginated |

- Captain, Secretary and SK only. Others do not see the buttons or the page.
- "Text residents" also needs the barangay's reward inventory module, an item in stock and an active program.

## Who receives

Residents of the sender's barangay who are active, verified and have a valid `09xxxxxxxxx` number.

For a reward item, also: their points in that item's program are at least the item's point cost. Points use the same formula as `getResidentProgramBalance`, read in two queries for all residents rather than two per resident.

If nobody qualifies, the confirm window says so and Send is not offered.

## Messages

Reward (personal to each resident):

> Brgy. {barangay}: Hi {firstName}, you have {points} pts in {program}. {item} costs {cost} pts. Visit your barangay to claim it. Open EcoAid for details if you can.

Announcement (the same for everyone), when it fits:

> Brgy. {barangay}: {title}. {content} Open EcoAid for more if you can.

When it is too long, it is shortened at a whole word:

> Brgy. {barangay}: {title}. {start of content}... Open EcoAid if you can, or visit your barangay for the rest.

- Opening the app is always offered as optional ("if you can"), because some residents have no internet.
- An announcement text is at most 306 characters (2 credits). The confirm window shows the shortened text before anyone sends it.

- Staff cannot edit the text.
- Credits are estimated per resident: 1 up to 160 characters, then `ceil(length / 153)`. With characters outside the basic SMS alphabet (emoji, curly quotes; ñ is inside it) it is 1 up to 70, then `ceil(length / 67)`.
- Every message starts with "Brgy.", so none starts with "TEST", which Semaphore silently drops.

## Sending

- Semaphore `POST /api/v4/messages`: up to 1,000 numbers per call, 120 calls per minute.
- Announcements go in batches of 1,000 numbers. Reward messages differ per resident, so one call each, spaced to stay under the limit.
- The server saves the record as "Sending", answers right away, then sends in the background and fills in the sent and failed counts. A large reward send therefore does not time out.
- "Sent" means Semaphore accepted the message, not that the phone received it.
- A second send of the same item or announcement is refused while one is still sending.
- A record still "Sending" after 30 minutes is shown as "Interrupted" (the server restarted). Staff decide whether to send again.
- **No real messages in development:** with `SMS_DRY_RUN=true` or no API key, the server logs the message instead of sending. `backend/.env` gets `SMS_DRY_RUN=true`. Production does not set it.

## Data

One new table, `SmsBroadcast`, so one migration:

`id`, `barangayId`, `kind` (REWARD or ANNOUNCEMENT), `targetId` (the reward item or announcement), `title`, `message` (for rewards, the text with placeholders), `recipientCount`, `sentCount`, `failedCount`, `finishedAt`, `performedBy`, `performedByRole`, `createdAt`.

`targetId` is not a database relation, so deleting a reward item or an announcement still works and its history stays. The history shows how many residents were texted, not which ones.

## Endpoints (`/sms`, all scoped to the caller's barangay)

| Route | Does |
|---|---|
| `GET /sms/preview?kind=&targetId=` | Message, recipient count, estimated credits, last send |
| `POST /sms/send` | Rechecks everything, saves the record, starts sending |
| `GET /sms/history` | The records, newest first |

The server never takes the message or the recipients from the browser.

## Privacy Policy

The Semaphore line in section 5 becomes: "Semaphore delivers one-time codes and barangay notices to your mobile number by SMS. Notices are announcements and rewards you can claim; a reward notice includes your first name and points. These notices cannot be turned off in the app; ask your barangay if you have concerns." The last-updated date changes.

## Checks

- A small assert script for the message text and the credit estimate.
- On `ecoaid_demo` with dry run: preview counts against hand-checked balances; banned, unverified and other-barangay residents excluded; wrong role refused; history and repeat warning.
- One real send to your own number before relying on it: confirms delivery and how many credits a long message really uses (Semaphore's page does not say).

## Not included

Automatic or scheduled sends, replies, opt-out switch, editing the text, delivery receipts, showing the credit balance, retrying failed messages.
