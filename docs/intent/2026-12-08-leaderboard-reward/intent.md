# Intent: Leaderboard Reward
Author: Kent (Haru). Status: approved.

## Problem

The leaderboard only shows standings. Residents contribute a lot but do not know what they would receive for being a top contributor, so a plain ranking gives them little reason to try. The panel asked for a "reward system for active participation" on the leaderboard (compliance item 9).

## Proposed outcome

- The barangay can set the reward shown on its leaderboard.
- Residents know in advance what a top contributor will receive, so the reward works as an incentive.
- The Captain or the Secretary sets the prize.
- The barangay names each award itself (for example "Best in Plastic Bottles").
- An award counts one or more materials from the barangay's own materials list.
- Staff can choose to use points for any award, even with one material. The barangay sets how many points each material is worth, decimals allowed.
- Points are required when an award mixes kg and pieces. Without points, the material's own unit is ranked.
- They are called "points", not redemption points.
- The prize is text typed by staff, shown to residents with the award.
- An award has a required start date. Staff pick 1 week, 1 month, 3 months, or their own dates. Any start date is allowed, including a past one.
- A past start date shows a warning that this can be unfair to other residents, and asks whether to continue.
- Several awards can run at the same time.
- The end date can be extended, after a confirmation, until a winner is confirmed, including after the award ended. Everything up to the new date counts. This is also how late-typed contributions are handled.
- "Run again" on an ended award pre-fills a new award with the same title, materials, points and prize, all editable. Saving creates a new award.
- Active awards are shown first; ended awards are in their own tab.
- Staff confirm the winner after an award ends. The confirmed winner is saved, so it can be audited later.
- A tie for first is shown as a tie, visible to residents, and the barangay decides the winner when confirming.
- If first place is disqualified, staff can select another resident from the ranked list, with a reason.
- A confirmed winner can be undone or changed, with a reason.
- Residents see awards and winners on the Standings page. Staff can also post an announcement about a new award or a winner.
- Residents can also see past awards and their winners.
- Awards start and end on Manila days.
- The ranking follows record edits until a winner is confirmed. After that, the saved winner stays.
- An award with no contributions ends with no winner.
- Captain, Secretary, SK and Treasurer can view awards. Only Captain and Secretary can create, extend, confirm and change them.
- An award with no contributions recorded in its dates can be edited and deleted freely.
- Once it has records, materials, points and dates are locked (only extending the end date is allowed). The title and prize can still be edited.
- An award with records can still be deleted after a confirmation, to fix a mistake made when creating it. Once a winner is confirmed, it cannot be deleted.
- A confirmation window is shown before creating an award and before confirming a winner.
- When an ended award is waiting for confirmation, staff see a modal about its winner when they open the Leaderboard page.
- One award has one winner.
- Only residents can win an award. Staff accounts are not ranked in awards.
- Banned (deactivated) residents are hidden from the award ranking. A button lets staff see when a banned resident would have won, so they are aware.
- The existing kg and pieces leaderboard stays as it is, staff included.
- Awards are independent from redemption programs. Contributions from every source count.
- Not every month has a reward. The leaderboard keeps running, and when no award is running its first place is labeled "Top Contributor" for the selected period (last 7 days, last 30 days, all time).
- At the defense the panel did not go deeper: the approach is up to the developer, but barangay staff should be able to set the rewards.

## Affected users and systems

- Residents (Standings page).
- Captain and Secretary (managing awards).
- SK and Treasurer (viewing awards).
- The leaderboard module.
- Announcements (optional post about an award or winner).

## Constraints

- Final implementation is December 10.
- SMS is not available yet, so nothing can depend on it. SMS notices about awards are planned later, with compliance item 7.
- JavaScript only. Everything decided here is included, even if time is short. The assistant writes the code and Kent reviews it.

## Open questions

None.
