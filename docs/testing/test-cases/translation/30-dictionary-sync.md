# Dictionary Sync Test Cases

- [Dictionary Sync Design](../../../design/translation/30-dictionary-sync.md)

## First Use Offline

- **Input** — A new installation without a network.
- **Steps** — Open a Udemy page, then the side panel.
- **Result** — The bundled words apply, the panel list is empty and no failure is shown.
- **Test** — `tests/background.test.js` → "first use offline".

## Download New Public Dictionary

- **Input** — A stored ETag and a changed server dictionary.
- **Steps** — Check.
- **Result** — Items, revision and the new ETag are saved together.
- **Test** — `tests/background.test.js` → "200 saves items".

## Unchanged Public Dictionary

- **Input** — A stored ETag that matches.
- **Steps** — Check.
- **Result** — 304; only the check time changes and tabs are not told to reload.
- **Test** — `tests/background.test.js` → "304 changes only checkedAt".

## Missing ETag

- **Input** — A 200 response without an ETag.
- **Steps** — Check twice.
- **Result** — The second check sends no If-None-Match.
- **Test** — `tests/background.test.js` → "without an ETag".

## Invalid Or Older Download

- **Input** — An invalid body, an error status or an older revision.
- **Steps** — Check.
- **Result** — The saved data is unchanged and the failure time is recorded.
- **Test** — `tests/background.test.js` → "invalid body".

## Own Word Priority

- **Input** — A saved word.
- **Steps** — Restart, download a different public value for it, then delete the word.
- **Result** — The user's value applies until deletion, then the new public value.
- **Test** — `tests/background.test.js` → "survive a restart".

## Panel Sees Only Own Words

- **Input** — A downloaded public dictionary.
- **Steps** — View, save a word, check and view.
- **Result** — Only the user's words and the sharing choice are returned.
- **Test** — `tests/background.test.js` → "nothing of the public dictionary".

## Word Equal To Public Value

- **Input** — A word saved with the public value.
- **Steps** — View, then delete it.
- **Result** — It is listed; after deletion the public value still applies.
- **Test** — `tests/background.test.js` → "stays listed".

## Own Word Equal To Public Value While Sharing

- **Input** — Sending on; a word saved with the public value, or a sent word changed to it.
- **Steps** — Add it, fire the alarm, then download a different public value.
- **Result** — It is listed with no message, nothing is sent and the user's value still applies; an earlier different value that was sent is withdrawn.
- **Test** — `tests/sharing.test.js` → "listed, not sent" and "withdraws it".

## Delete A Word

- **Input** — A saved word that is also public.
- **Steps** — Delete it.
- **Result** — The public value applies again.
- **Test** — `tests/sync-core.test.js` → "brings the public value back".

## Hidden Words Dropped

- **Input** — A saved state with a hidden word and a word with a value.
- **Steps** — Start the worker.
- **Result** — The hidden entry is gone, the public value applies and the other word stays.
- **Test** — `tests/background.test.js` → "hidden edits are dropped".

## Hidden Word Already Sent

- **Input** — Sending on, one hidden word that was sent and one that was not.
- **Steps** — Update and fire the alarm.
- **Result** — One withdraw for the sent word only.
- **Test** — `tests/sharing.test.js` → "hidden words dropped on load".

## Own Word Limit

- **Input** — 10000 own words; or 2 own words and 10000 public words.
- **Steps** — Add a word.
- **Result** — Refused only when the user's own words reach 10000.
- **Test** — `tests/sync-core.test.js` → "10,000 own words".

## Combined Limit

- **Input** — Own words and a public dictionary of 10000 words.
- **Steps** — Download.
- **Result** — The download succeeds, every own word applies and excess public words are left out.
- **Test** — `tests/sync-core.test.js` → "over 10,000".

## Daily Check

- **Input** — A successful check today, then 25 hours ago.
- **Steps** — Restart the worker and load pages.
- **Result** — No request the same day; one request once it is due.
- **Test** — `tests/background.test.js` → "daily check".

## Retry After Failure

- **Input** — A failing server.
- **Steps** — Load several pages, then open the panel and reconnect.
- **Result** — Automatic checks ask once per hour; explicit ones always ask.
- **Test** — `tests/background.test.js` → "wait an hour".

## Simultaneous Checks

- **Input** — Install, start, network return and two panel requests at once.
- **Steps** — Release one response.
- **Result** — One request and one shared result.
- **Test** — `tests/background.test.js` → "share one request".

## Page Sender

- **Input** — A message from a Udemy page.
- **Steps** — Send edit, remove, view, check or feedback.
- **Result** — FORBIDDEN and nothing changes.
- **Test** — `tests/background.test.js` → "page senders".

## Lower Version Number

- **Input** — A 3.x development install with schema 1 state, updated to 0.1.0.
- **Steps** — Fire the update event with previous version 3.1.4.
- **Result** — The state migrates by its schema and every word remains.
- **Test** — `tests/background.test.js` → "version number goes down".

## Upgrade From Version 3

- **Input** — Schema 1 with one pending, one conflicted and one local-only word, and account data.
- **Steps** — Start the worker.
- **Result** — All three values remain as edits; account data, badge and old alarm are removed.
- **Test** — `tests/background.test.js` → "migration".

## Unreadable State

- **Input** — A saved state of an unknown schema.
- **Steps** — Read, edit and check.
- **Result** — Errors are returned and storage is not written; pages use bundled words.
- **Test** — `tests/background.test.js` → "unreadable".

## Guest Feedback

- **Input** — Content and a password of at most 72 bytes.
- **Steps** — Send; then receive RATE_LIMITED.
- **Result** — A POST without credentials; the draft stays on failure.
- **Test** — `tests/background.test.js` → "feedback".

## Nothing Before Agreement

- **Input** — No answer, then 안 함.
- **Steps** — Edit words and fire every trigger.
- **Result** — No POST and no client ID.
- **Test** — `tests/sharing.test.js` → "before the answer".

## Earlier Edits After Agreement

- **Input** — Two saved words.
- **Steps** — Agree and fire the alarm.
- **Result** — One request with only clientId and items.
- **Test** — `tests/sharing.test.js` → "earlier edits".

## Offline Then Online

- **Input** — A waiting word without a network.
- **Steps** — Reconnect.
- **Result** — The word is sent from the worker, a page or the panel trigger.
- **Test** — `tests/sharing.test.js` → "network returns".

## Restart With Waiting Words

- **Input** — A waiting word.
- **Steps** — Restart the worker and browser.
- **Result** — It is sent with the same client ID.
- **Test** — `tests/sharing.test.js` → "survive a worker restart".

## Change During Request

- **Input** — A request in flight.
- **Steps** — Edit the same word.
- **Result** — The new value is sent next.
- **Test** — `tests/sharing.test.js` → "being sent goes out next".

## Revert Before And After Sending

- **Input** — Edits reverted before and after they were sent.
- **Steps** — Fire the alarm.
- **Result** — Nothing for unsent words; withdraw for sent words.
- **Test** — `tests/sharing.test.js` → "reverting needs no request".

## Equal To Public After Download

- **Input** — An edit that a download made equal.
- **Steps** — Agree and fire.
- **Result** — Nothing is sent.
- **Test** — `tests/sharing.test.js` → "download made equal".

## Batches

- **Input** — 120 words, or 40 very long Korean words.
- **Steps** — Fire the alarm.
- **Result** — At most 50 items and 12 KB per request and every word sent.
- **Test** — `tests/sharing.test.js` → "batches".

## Rejected Item

- **Input** — A response naming a rejected word.
- **Steps** — Fire twice.
- **Result** — One request; the word is not repeated.
- **Test** — `tests/sharing.test.js` → "rejected item".

## Server Refusal

- **Input** — 403, 429, 500 or 503.
- **Steps** — Fire every trigger, then let the wait pass.
- **Result** — Words stay, one request until the wait ends.
- **Test** — `tests/sharing.test.js` → "keeps the words and waits".

## Malformed Or Too Large

- **Input** — 400 or 413 for one word or for every request.
- **Steps** — Fire the alarm.
- **Result** — Others are sent and the refused word is held; a run stops after 3 held words.
- **Test** — `tests/sharing.test.js` → "splits the batch".

## Turn Off And On Again

- **Input** — Sent words, then off without a network.
- **Steps** — Agree again and reconnect.
- **Result** — The old client is deleted first; the new one has a new ID.
- **Test** — `tests/sharing.test.js` → "turning it off deletes".

## Turn Off During Request

- **Input** — A request in flight.
- **Steps** — Turn off.
- **Result** — The delete follows that request.
- **Test** — `tests/sharing.test.js` → "during a request asks to delete".

## Editing While Sending Hangs

- **Input** — A request that never answers.
- **Steps** — Edit a word.
- **Result** — The edit succeeds at once.
- **Test** — `tests/sharing.test.js` → "never delays editing".

## Page Cannot Change Choice

- **Input** — An agreed user.
- **Steps** — Send sharing from a Udemy page.
- **Result** — FORBIDDEN and nothing about sharing in a read.
- **Test** — `tests/sharing.test.js` → "neither see nor change".

## Agreement Box And Setting

- **Input** — The side panel at 320 and 480 pixels with a fake server.
- **Steps** — Add a word, reopen the panel, answer 안 함 or 보내기, then use the setting.
- **Result** — The box appears after the first edit and survives reopening, never returns after an answer, the setting shows the choice, the one-minute alarm sends and turning off sends the delete.
- **Verification** — The unpacked release archive in Playwright Chromium, 2026-12-24.

## Side Panel Editing

- **Input** — A downloaded dictionary in the side panel at 320 and 480 pixels wide.
- **Steps** — Open the empty panel, add, change and delete words, search with and without a match, open the help, add more than 50 words.
- **Result** — Only own words are listed, the messages and pager follow each step and the page does not scroll sideways.
- **Verification** — The unpacked release archive in installed Chrome 159, 2026-12-25.

## Resize the Dictionary Panel

- **Input** — A narrow panel with enough terms to overflow the table.
- **Steps** — Open the panel at full height, reduce its height below the controls and minimum table height, then focus the question mark.
- **Result** — The table scrolls on its own at full height. A short panel can scroll to reach the minimum-height table. The question mark opens help without shifting the controls.
