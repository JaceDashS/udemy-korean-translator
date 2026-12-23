# Package Test Cases

- Guide: [Development](../../../guides/20-development.md#build-a-release)

## Store Package Without Key

- **Input** — The source manifest with its key.
- **Steps** — Run the build and read both ZIPs.
- **Result** — Same files; only the store manifest lacks `key`; every worker import is included.
- **Test** — `tests/release.test.js` → "the store ZIP differs from the development ZIP only by the manifest key".

## Store Summary Length

- **Input** — The manifest description.
- **Steps** — Count its characters.
- **Result** — At most 132.
- **Test** — `tests/release.test.js` → "the manifest description fits the store summary".
