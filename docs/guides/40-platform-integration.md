# Platform Integration

## Server Contract

The client uses two public routes of https://api.jace-s.com/udemy-translator. The developer manages the public dictionary on the website's admin screen.

- `GET /dictionary` returns `{version:2, revision, items:[{word, revision, value|null}]}` with an ETag, and 304 for a matching `If-None-Match`. The ETag is opaque and may be weak.
- `POST /feedback` with `{content, userPassword}` works without sign-in.

A request with `Cache-Control: no-cache` gets 200 even when the ETag matches, so the client sends `Cache-Control: max-age=0`.

## Extension ID

The manifest key derives mmmljckioegeobbebbmildgebfjfbbdo. A POST carries the extension origin, so the API's `UDEMY_TRANSLATOR_EXTENSION_IDS` must contain the installed ID, including a different store item ID. On 2026-12-24 a GET with the `chrome-extension://mmmljckioegeobbebbmildgebfjfbbdo` origin header returned 403, while the extension's own GET, which Chrome sends without that header, succeeded. Confirm feedback from an installed extension before release.

## Verification

Node tests run the worker with a fake server. On 2026-12-24 the release archive in Playwright Chromium downloaded revision 1637 from the live server and received 304 on the next check. Real Chrome installation, Udemy pages, the translation model and feedback submission were not exercised.

## Example Scenario

- Input: A stored ETag and an unchanged public dictionary.
- Steps: The client checks.
- Expected result: 304 and no dictionary download.

- Design: [Dictionary Sync](../design/translation/30-dictionary-sync.md)
- [Dictionary Sync Test Cases](../testing/test-cases/translation/30-dictionary-sync.md)
