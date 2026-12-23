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
