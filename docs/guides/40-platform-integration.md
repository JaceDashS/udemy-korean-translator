# Platform Integration

## Server Contract

The client uses these public routes of https://api.jace-s.com/udemy-translator. The developer manages the public dictionary on the website's admin screen.

- `GET /dictionary` returns `{version:2, revision, items:[{word, revision, value|null}]}` with an ETag, and 304 for a matching `If-None-Match`. The ETag is opaque and may be weak.
- `POST /feedback` with `{content, userPassword}` works without sign-in.
- `POST /suggestions` with `{clientId, items}`: 1 to 50 items, each word once, at most 16 KB. An item is `{word, value}` or `{word, withdraw: true}`; the server also accepts a `null` value, which this client no longer sends. The newest item of a client for a word replaces the earlier one. `200 {accepted, rejected}`; 400 `INVALID_SUGGESTIONS`, 403, 413, 429 with `Retry-After`, 503 `SUGGESTIONS_FULL`.
- `POST /suggestions/forget` with `{clientId}` deletes everything of that client and answers `200 {ok:true}`.

The suggestion routes are built on the platform separately from this client and were not exercised against a server.

A request with `Cache-Control: no-cache` gets 200 even when the ETag matches, so the client sends `Cache-Control: max-age=0`.

## Extension ID

The manifest key derives mmmljckioegeobbebbmildgebfjfbbdo. The store ZIP has no key, so the store item has its own ID, jmjcapglmeojdlkjjidlcmgiflkhiddd; see [Store Release](60-store-release.md#align-the-extension-id). A POST carries the extension origin, so the API's `UDEMY_TRANSLATOR_EXTENSION_IDS` must contain the installed ID, including a different store item ID. Production did not list this ID on 2026-12-24; it is added at deployment. On 2026-12-24 a GET with the `chrome-extension://mmmljckioegeobbebbmildgebfjfbbdo` origin header returned 403, while the extension's own GET, which Chrome sends without that header, succeeded. Confirm feedback and suggestions from an installed extension before release.

## Verification

Node tests run the worker with a fake server. On 2026-12-24 the release archive in Playwright Chromium downloaded revision 1637 from the live server and received 304 on the next check. Suggestions were answered by a local fake. Real Chrome installation, Udemy pages, the translation model, feedback and suggestion submission were not exercised.

## Example Scenario

- Input: A stored ETag and an unchanged public dictionary.
- Steps: The client checks.
- Expected result: 304 and no dictionary download.

- Design: [Dictionary Sync](../design/translation/30-dictionary-sync.md)
- [Dictionary Sync Test Cases](../testing/test-cases/translation/30-dictionary-sync.md)
