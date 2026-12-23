# Dictionary Design

## Placeholder Substitution
- Input: Source English text
- Output: Korean translation with registered spellings for case-insensitive terms kept in English and configured meanings for translated terms.
- Code: `dictionary.js` → `protect()`, `restore()`; `translator.js` → `translateWithDictionary()`, `translate()` (used by the quiz and the captions)
- Data: effective persisted terms from the isolated bridge after initial synchronization; see [Dictionary Sync](30-dictionary-sync.md). Bundled rows remain for legacy conversion and matching tests, not as a substitute for initialization.
- Spec: [Dictionary](../../specs/translation/20-dictionary.md#requirements)
- Architecture: [Overview](../../architecture/10-overview.md#translation-flow)

Steps:
1. `protect()` replaces each term with `[[n]]` and retains its source text, display spelling, and optional meaning.
2. The translator translates the text with placeholders
3. `restore()` puts back the meaning or display spelling. Extra brackets the translator adds (`[[[0]]`) are absorbed.
4. If a placeholder is missing, translate the plain source and normalize the spelling of recognized English terms still present in the result.

```mermaid
flowchart LR
    A[Source] --> B[protect]
    B --> C[translate]
    C --> D{restore ok?}
    D -- Yes --> E[Result with English terms]
    D -- No --> F[translate plain source]
```

Representative scenario:
- Input: "Launch an EC2 instance in a private subnet with an IAM role."
- Steps: `protect()` → "Launch an [[0]] [[1]] in a [[2]] with an [[3]]." → translate → `restore()`
- Result: "private subnet에서 EC2 instance를 IAM role과 함께 시작합니다."
- [Dictionary Spelling Test Cases](../../testing/test-cases/translation/20-dictionary.md)

## Placeholder Format
`[[n]]` was chosen after testing on Chrome 157: it survived 15 tokens in a long text. `X0X` and `ZQ0ZQ` were lowercased, and `⟦n⟧` was corrupted. Source text that already contains `[[n]]` is translated without the dictionary.

## Rows and Configuration
- `configure(rows)` rebuilds the matcher from `[{ word, meaning?, exact? }]`. Called without arguments, it uses the bundled list (`bundledRows()`)
- `normalizeRows()` trims words and merges duplicates: `exact` is kept if any duplicate has it, and a meaning is kept if any duplicate has one
- Row lookup prefers an exact spelling, then a unique case-insensitive spelling. Plurals can also match a registered base word. Ambiguous matches keep the source unless a specific row matches.
- Acronyms (no lowercase letters) always match case-sensitively

## Matching
- One regex for all terms, sorted longest first
- Case-insensitive terms use the inline `(?i:...)` modifier (Chrome 125+; the extension requires 138+)
- Terms marked `exact` and acronyms match only with the exact casing
- Boundaries: no letter, digit, or `_` on either side; spaces in a term match any whitespace
- A trailing `s`/`es` is matched after a term ending in a letter

## Data Format Version 2
Legacy migration input dictionary.json has this format. The server wraps equivalent term values in revisioned items; the local matcher still consumes the term array:
```json
{ "version": 2, "terms": [ { "word": "Claude", "exact": true }, { "word": "private subnet", "meaning": "프라이빗 서브넷" }, { "word": "Lambda" } ] }
```
The bundled list in `dictionary-terms.js` was converted to this format once (1,597 entries in the bundled lists became 1,583 rows after merging duplicates). A comparison of 7 sample sentences showed identical output for the bundled list and the converted file.

## Term File Layout
`dictionary-terms.js` has `caseSensitive` (product names that are ordinary words in lowercase) and `groups` (`claude`, `awsServices`, `awsConcepts`, `ccarF`, `general`). These remain for legacy conversion and matching tests; runtime translation waits for initialized persisted terms. Avoid everyday English words such as "object", "request", "continue", or "summary", which would stay untranslated everywhere. Add inflected forms that are not plurals explicitly ("deterministically").

## Known Limits
Korean particles are chosen by the translator for the placeholder, so after restoring they may not match the English word's pronunciation (e.g. "Claude extended thinking를"). For terms with a meaning the meaning replaces the placeholder, so a particle the translator attached to the placeholder (e.g. "은/는") stays after the meaning and may read unnaturally when the meaning ends in a different sound.
