# Handoff — fixb9, 2026-12-23

## 0 · State
- `work/fixb9` from `work/artbatch3` @ `8e15505a`; the base `redesign/frontend` @ `24323996` (docsb6) is merged in. DECISIONS #2786–#2788 · L433 · no packet. `work/artbatch4` was not on GitHub at the look before the smoke (14:23 UTC), so the tree of `281a7db1` did not hold it. **Since the follow-up it does: § 6.**
- Numbers: `smoke test CLEAN — 8407 pass` on `58dadf4d` (2026-12-23 14:24–15:33 UTC; after it only records) (8395 + 12 new rows, none retired) · CSH `pass=1336 fail=0` · the `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0. Cloud: Node 22.24.0, .NET SDK 10.0.116, `../Ixian-Core` @ `097341a`.
- Size: app C# +0 (65,832), switches 67, `src/**` +3 code lines and +6 comment lines. `chat.html` 1,013.71 → 1,014.45 KB (limit 1,015).
- **This branch is the ONE pull request of the whole train (#2789); `work/artbatch4` gets none.**

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| A contact in a group gets no request button from a photo or file row (payment and app rows open no sheet) | `src/shells/chat.html` `openMember` | #2786 |
| The row you read stays when older messages load | `src/shells/chat.html` `requestOlder` | #2787 |
| Pins | `scripts/pins-fixb9/` (`a-member-sheet`, `b-older-anchor`, `breaks.mjs`), one line in `smoke-test.mjs` | #2788 |

## 2 · What stays (the R4 list: read before you change this code)
- `openMember`: kick and ban for bot rooms only · the request for a member who is not a contact, in a bot room too (#623) · the latch `requestedMembers` · the blind guard · View profile for a contact.
- `requestOlder`: `olderAnchorOffset` and the 3 s deadline (the old transport) · the 8 s guard and its retry pill · the anchor that a page in flight took (`held`) · at the top the loading row stands above the view, as before.

## 3 · Seen, not changed
- **Bot rooms:** the shell never asks for the member list there (#619, up to 500 members), so the avatar of a photo row of a contact still offers the request. A fix needs C# (a relation on every row) or another source on the page.
- The toast "Contact request sent" shows as soon as the button is tapped; for an address that is a contact, C# sends nothing and shows its own alert.
- The member list is read one time per open: a contact made or removed meanwhile shows at the next open.
- The height difference stands also in `src/components/lazy-history.js` (`keepPosition`); the chat shell passes `keepPosition: false`, so it does not run there.
- For 3 s after the request, `applyOlderAnchor` puts the oldest row back on every render that adds a row and on the first that does not: a reader who scrolls on while a peer message arrives before the answer is moved back. Older than this batch; found by a reader, not run.

## 4 · Not checked
WebKit (the iPhone cards I-MEMBER and I-OLDER) · a real WebView of the app (the walk) · the px numbers are headless Chromium 159.

## 5 · Review and walk
`docs/review-brief-fixb9.md` § 3 · `docs/walk-fixb9.md` (10 cards of both batches, 3 Apple cards for later).

## 6 · The train (follow-up, ruling 2757, #2789)
- Merged in: `work/artbatch4` @ `8308296e` (`e7063a0f`), then `redesign/frontend` @ `ea7f12e3`, pull request 53 (`ba328050`). No source conflict; a clean build changes no built file.
- Numbers of the merged tree: `smoke test CLEAN — 8411 pass` on `0aa36121` (21:20–22:26 UTC; after it only records) (8395 + 4 + 12) · CSH `pass=1336 fail=0` · all gates · 23 + 10 breaks red for their own reason.
- `chat.html` has 567 characters left under its limit, `index.html` 0.05 KB: the next batch that adds to one of them needs room first.
