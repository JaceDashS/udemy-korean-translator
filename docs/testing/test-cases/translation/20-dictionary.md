# Dictionary Spelling Test Cases

- [Dictionary Design](../../../design/translation/20-dictionary.md)

## Use the Registered Spelling

- **Input** — The source contains `SYSOPS`. The dictionary contains `SysOps` without a meaning and matches it case-insensitively.
- **Steps** — Protect the source term, translate the sentence, then restore it.
- **Result** — The translation displays `SysOps`. A separate exact row for `SYSOPS` takes priority for that spelling.
- **Test** — `tests/dictionary.test.js`.
