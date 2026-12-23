# Dictionary Sync Test Cases

- [Dictionary Sync Design](../../../design/translation/30-dictionary-sync.md)

## Upload Selected Revisions

- **Input** — Multiple unsent edits and an authorized uploader.
- **Steps** — Select a revision for upload and edit that word again before submission.
- **Result** — The previous selection does not upload the new revision. Unchecked words stay local.
- **Test** — `tests/sync-core.test.js`.

## Resize the Dictionary Panel

- **Input** — A narrow panel with enough terms to overflow the table.
- **Steps** — Open the panel at full height, reduce its height below the controls and minimum table height, then focus the question mark.
- **Result** — The table scrolls on its own at full height. A short panel can scroll to reach the minimum-height table. The question mark opens help without shifting the controls.

## Request Review After a Conflict

- **Input** — A local edit differs from a newer public value.
- **Steps** — Fetch the current public word and request review.
- **Result** — The local value remains effective and the current public value stays in the server layer.
- **Test** — `tests/sync-core.test.js`.

## Open Developer Information Or Give Feedback

- **Input** — A dictionary side panel with an existing search and a visitor draft.
- **Steps** — Check that the developer link opens a separate tab. Open Feedback, enter an edit password and send with a simulated network failure, then retry. Repeat with a connected account.
- **Result** — Feedback stays inside the side panel. A failure retains the draft, success closes the popup and the dictionary search remains. Connected accounts see their username in place of the password field.
- **Verification** — An isolated Chrome fixture exercised the editor at 360 × 700, 280 × 620 and 360 × 200 with mocked feedback responses.
