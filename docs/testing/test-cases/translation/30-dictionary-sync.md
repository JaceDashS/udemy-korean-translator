# Dictionary Sync Test Cases

- [Dictionary Sync Design](../../../design/translation/30-dictionary-sync.md)

## First Use Offline

- **Input** — A new installation without a network.
- **Steps** — Open a Udemy page, then the side panel.
- **Result** — The bundled words apply and the panel calmly says it could not check.
- **Test** — `tests/background.test.js` → "first use offline".

## Download New Public Dictionary

- **Input** — A stored ETag and a changed server dictionary.
- **Steps** — Check.
- **Result** — Items, revision and the new ETag are saved together and the counts are reported.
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
- **Result** — The saved data is unchanged and the check reports failure.
- **Test** — `tests/background.test.js` → "invalid body".

## Local Edit Priority

- **Input** — A local value for a word.
- **Steps** — Restart, then download a different public value for it.
- **Result** — The local value applies; returning to the public value shows the new one.
- **Test** — `tests/background.test.js` → "survive a restart".

## Edit Equal To Public Value

- **Input** — A value equal to the public one, or a later download that makes an edit equal.
- **Steps** — Save the value; or download.
- **Result** — A new equal value is not stored. A stored edit is kept and stays applied after the public value changes again.
- **Test** — `tests/sync-core.test.js` → "equal to the public value".

## Combined Limit

- **Input** — Local words and a public dictionary of 10000 words.
- **Steps** — Download.
- **Result** — The download succeeds, every edit applies, excess public words are omitted and no new word can be added.
- **Test** — `tests/sync-core.test.js` → "over 10,000".

## Daily Check

- **Input** — A successful check today, then 25 hours ago.
- **Steps** — Restart the worker and load pages.
- **Result** — No request the same day; one request once it is due.
- **Test** — `tests/background.test.js` → "daily check".

## Retry After Failure

- **Input** — A failing server.
- **Steps** — Load several pages, then press the button and reconnect.
- **Result** — Automatic checks ask once per hour; explicit ones always ask.
- **Test** — `tests/background.test.js` → "wait an hour".

## Simultaneous Checks

- **Input** — Install, start, network return and two panel requests at once.
- **Steps** — Release one response.
- **Result** — One request and one shared result.
- **Test** — `tests/background.test.js` → "share one request".

## Page Sender

- **Input** — A message from a Udemy page.
- **Steps** — Send edit, revert, view, check or feedback.
- **Result** — FORBIDDEN and nothing changes.
- **Test** — `tests/background.test.js` → "page senders".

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

## Side Panel Editing

- **Input** — A downloaded dictionary in the side panel at 320 and 480 pixels wide.
- **Steps** — Change a meaning, hide a word, add a word, filter the edits, revert, delete, check, and restart the browser.
- **Result** — Marks and the filter follow each step, the check reports 이미 최신입니다, the edit survives the restart and the page does not scroll sideways.
- **Verification** — The unpacked release archive in Playwright Chromium, 2026-12-24.

## Resize the Dictionary Panel

- **Input** — A narrow panel with enough terms to overflow the table.
- **Steps** — Open the panel at full height, reduce its height below the controls and minimum table height, then focus the question mark.
- **Result** — The table scrolls on its own at full height. A short panel can scroll to reach the minimum-height table. The question mark opens help without shifting the controls.
