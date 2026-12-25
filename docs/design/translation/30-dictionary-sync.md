# Dictionary Sync Design

- Spec: [Dictionary Sync](../../specs/translation/30-dictionary-sync.md)
- Architecture: [Overview](../../architecture/10-overview.md)
- [Dictionary Sync Test Cases](../../testing/test-cases/translation/30-dictionary-sync.md)

## Persistent State

- Input: Version 2 snapshots with revision and items containing word, revision and value or null; the user's words.
- Output: The effective dictionary for the page and the side panel.
- Code: `sync-core.js`, exposed as `DictionarySync` or CommonJS: `initial`, `load`, `validateSnapshot`, `publicTerms`, `download`, `effective`, `edit`, `remove`, `dropHidden`.
- State schema 2 in `chrome.storage.local` key `dictionaryState`: `{schema, initialized, etag, revision, items, edits, downloadedAt, checkedAt}`. `edits` holds the user's words as `{word, value}`.
- The public layer is `items`, or the bundled rows of `dictionary-terms.js` while nothing was downloaded. The effective dictionary is the public layer overlaid by `edits`.
- `edit` takes a term and stores it even when it equals the public value; `remove` drops it. Adding a 10001st own word is refused whatever the public dictionary holds.
- `download` validates the snapshot, refuses an older revision, and replaces the public layer. It never touches `edits`.
- Over 10000 combined terms, `effective` returns the user's words first, then public words up to the limit.

## Migration

`load` converts schema 1, deciding by the state schema only and never by the extension version: every draft of any mode becomes an edit with the same value, public items and revision are kept and the ETag is empty, so the next check downloads everything. The worker then removes `translatorAuth` and `translatorConnection` from session storage and clears the badge. The old `dictionary-upload` alarm is cleared. Edits with `value: null` (hidden words, from schema 2 or schema 1) are dropped on load with `dropHidden`; the worker passes each to `sharing.changed()`, which withdraws a sent one, before saving the state. Any other shape throws `INVALID_LOCAL_STATE` and storage is not written.

## Checking

- Code: `background.js` → `check()`, `checkIfDue()`.
- `GET https://api.jace-s.com/udemy-translator/dictionary` with `credentials: "omit"`, `cache: "no-store"` and a 10 second timeout. With a stored ETag it sends `If-None-Match` and `Cache-Control: max-age=0`. Without the second header Chrome adds `Cache-Control: no-cache` and the server answers 200 instead of 304.
- 304 changes `checkedAt` only. 200 saves items, revision and ETag together after validation; a missing ETag stores none. An invalid body or status changes nothing.
- Tabs are notified only when the effective dictionary changed.
- Simultaneous checks share one request.
- Install, update, browser start, side panel open and network return always check. An hourly alarm and page reads check only when `checkedAt` is over a day old. A failure stores `checkFailedAt`, and those automatic checks then wait an hour.

```mermaid
flowchart TD
    T[Trigger] --> D{Automatic check not due?}
    D -- Yes --> Z[Do nothing]
    D -- No --> R[GET with ETag]
    R -- 304 --> C[Update checkedAt]
    R -- 200 --> V{Valid and not older?}
    V -- Yes --> S[Save public layer and ETag]
    V -- No --> F[Keep data and record failure]
    R -- Error --> F
```

## Page Bridge And Side Panel

- Page messages can only `read`. `edit`, `remove`, `check`, `view`, `sharing` and `feedback` are accepted from the extension's `editor/` pages only.
- `dictionary-bridge.js` (ISOLATED) answers the page's read request, reads again on worker notifications and marks the read after the network returns.
- `translator.js` (MAIN) waits up to 3 seconds for the bridge, then translates with the bundled words.
- `view` returns `{mine, sharing}`: the user's terms and the sharing choice, nothing from the public layer. `check` returns the same after checking; the panel ignores its failure.
- `editor/app.js` lists `mine` with one 삭제 button per row (`remove`), checks duplicates among `mine` only, and hides the pager for up to 50 words. It does not redraw the table while a cell has the cursor.
- Permissions: `sidePanel`, `storage`, `unlimitedStorage` (the public layer plus the user's words can pass the default 10 MB only near the limits), `alarms`, the API host and the Udemy hosts.

## Sending Changed Words

- Input: The choice, the user's words and public values.
- Output: `POST /suggestions` and `POST /suggestions/forget`.
- Code: `sharing.js` → `DictionarySharing.create()`: `choose`, `changed`, `flush`; `background.js` wires it to the dictionary and `fetch`.
- State in `chrome.storage.local` key `sharing`: `{choice, clientId, used, counter, pending:[{word, rev, held?}], sent, forget, waitUntil}`.
- `choose("on")` creates the client ID and queues every edited word; `choose("off")` queues a delete for a client ID that was used.
- Only words are queued. The item is built when sending: `value` for a saved word, `withdraw` when it was removed or equals the public value. A reverted word that was never in `sent` is dropped.
- `rev` changes with every edit, so a success removes only what was actually sent.
- One request at a time, deletes first, at most 50 items and 12 KB per request.
- Triggers: alarm `dictionary-share` one minute after a change, the hourly alarm, browser start, install or update, and network return (worker, Udemy page or side panel).

| Answer | Handling |
| --- | --- |
| 200 | Sent and rejected words leave the list |
| Network error | Keep; next trigger |
| 429 | Keep; wait `Retry-After` (1 minute to 1 day, 1 hour if absent) |
| 403, 5xx, unreadable 200 | Keep; wait 1 hour |
| 400, 413 | Halve the batch; a single refused word is held until it changes; after 3 held words wait 1 hour |
| 400 on a delete | Keep the delete and continue; try again in a later run |

## Representative Scenario

- Input: Stored ETag `W/"v1"` and a local value for course.
- Steps: The server answers 200 with a new value for course and ETag `W/"v2"`.
- Expected result: The public layer and ETag are replaced, the user's value still applies and the panel shows nothing about the download.
