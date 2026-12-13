# Intent: SMS notices to residents, sent by staff
Author: Kent (Haru). Status: agreed in chat, December 13, 2026.

## Problem

- Residents do not often open the app, and some have no steady internet or Wi-Fi.
- The app only shows notices inside itself, so those residents miss announcements and do not learn that they have enough points for a reward.
- This is panel item 7 in `docs/compliance-matrix.md`.

## Proposed outcome

- Staff press a button to text residents. Nothing is sent automatically, so the barangay decides what to send and when, and controls the SMS credit spend.
- **Rewards:** on a reward item, staff text the residents who have enough points to redeem it now.
- **Announcements:** staff send a posted announcement as SMS.
- Before sending, a confirm window shows the message, how many residents will get it and about how many credits it costs.
- The app keeps a record of every send. Staff can look back over past days and see what was sent, when, by whom and to how many residents. A button shows that something was already sent, and warns before sending it again.
- The message makes sense on its own, without opening the app. A reward message includes the resident's own points and the item's point cost.
- The buttons sit on the reward item and in the announcement's details; the history is its own page under Community.
- The Privacy Policy says that residents may receive these notices by SMS.

## Affected users and systems

- Residents of the barangay with a phone number on their account.
- Barangay staff: the reward inventory page, the announcements page and a place to view the send history.
- Semaphore (the SMS provider already used for one-time codes).
- A new database table for send records, so one migration.
- Privacy Policy text.

## Constraints

- SMS credits cost money, and a message longer than 160 characters costs more than one credit per resident (limit to be confirmed with Semaphore's documentation in the spec).
- Every query stays inside the staff member's barangay.
- Development and testing must not send real messages: `backend/.env` holds a real SMS key.
- Smallest change that does the job; the maintainer reads and reviews the code.

## Not in scope

- Automatic sending of any kind (points milestones, new announcements, scheduled sends).
- Replies from residents.
- A free-text "send any message to anyone" screen.
- The app logo (item 13).

## Decided

1. **Who can send:** Captain, Secretary and SK.
2. **Who receives:** active, verified residents only.
3. **Opt-out:** none in this version; the Privacy Policy says so.
4. **Editing the text:** no; the app writes it and staff see it before sending.
