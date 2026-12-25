# Glossary

## Quiz
- Definition: One Udemy practice test question with its answer choices, as found on the page
- Code: `extractQuiz()` returns `{ number, question, answers, nodes }`
- Avoid: "test", "exam" when referring to a single question

## Caption
- Definition: A cue from a Udemy lecture and the resulting Korean text displayed over the video.
- Code: `caption.js`, `sentences.js`.

## Card
- Definition: The Udemy DOM element that wraps one answer choice, including its radio/checkbox control and feedback text
- Code: `cardOf()`, `quiz.nodes.cards`
- Avoid: "option element"

## Translator
- Definition: A Chrome on-device Translator API instance for a source language and Korean output.
- Code: `translator.js` → `start()`, `translate()`; `window.__udemyKoreanTranslator`
- Note: The quiz and English captions share the English model. Other caption languages use their own model when available.

## Dictionary
- Definition: The list of developer terms kept in English in translations
- Code: `dictionary-terms.js`, `dictionary.js` → `protect()`, `restore()`, `configure()`
- Avoid: "glossary" for this feature (the glossary is this document)

## Term
- Definition: One row of the dictionary: an English word, an optional Korean meaning, and an optional case-sensitive flag
- Code: `configure()`, `normalizeRows()` in `dictionary.js`; `terms` in `dictionary.json`
- Avoid: "pair", "entry" (use "term")

## Meaning
- Definition: The Korean text that replaces a term in the translation. A term without a meaning stays in English
- Code: `meaningFor()`, `restore()` in `dictionary.js`
- Avoid: "translation" for this text

## Dictionary Branch
- Definition: Legacy source branch retained for migration and older releases; the extension does not read it.
- Code: `tools/build-dictionary.js`.

## Editor
- Definition: The side panel that edits the user's words and sends feedback.
- Code: `editor/index.html`, `editor/app.js`
- Avoid: "admin page"

## Term File
- Definition: The file of one dictionary term on the `dictionary` branch, `terms/<slug>-<hash>.json`. `dictionary.json` is built from all term files
- Code: `fileName()`, `fileContent()` in `editor/term-files.js`; `tools/build-dictionary.js`

## Public Dictionary
- Definition: The dictionary the developer manages on the website. The extension only downloads it. Bundled words stand in until the first download.
- Code: `items` and `publicTerms()` in `sync-core.js`.
- Avoid: "server dictionary", "shared dictionary". Never named or shown in the UI; in user text say "basic terms", in Korean "기본 용어"

## My Words
- Definition: The words the user added or changed. The only words the side panel lists. They always take priority over the public dictionary.
- Code: `edits` in `sync-core.js`, `edit()`, `remove()`.
- Korean UI: "내 단어 리스트" for the panel and the list
- Avoid: "local edit", "draft", "overlay"; in Korean UI text "단어장" or "공용 단어장" (use "내 단어 리스트" for the panel and the list, "내 단어" for the user's words, "기본 용어" for the automatic terms, "저장된 단어" in messages)

## Suggestion
- Definition: A changed word sent privately to the developer after the user agreed, to improve the translation. It is never a public comment.
- Code: `sharing.js`, `POST /udemy-translator/suggestions`; in Korean "번역 품질 개선 돕기"
- Avoid: "upload", "feedback"

## Client ID
- Definition: The random UUID created at agreement that groups one user's suggestions. It is new after each agreement and not linked to an account.
- Code: `clientId` in `sharing.js`

## Local Dictionary
- Definition: The effective dictionary on this PC: the public dictionary with the user's words applied.
- Code: `effective()` in `sync-core.js`.

## Placeholder
- Definition: A `[[n]]` token that replaces a dictionary term during translation
- Code: `PLACEHOLDER` in `dictionary.js`

## Side Layout
- Definition: Inline translations floating in the empty space to the right of the quiz
- Code: `showSideTranslations()`, `.uqt-side-layer`
- Avoid: "sidebar" (that is Udemy's curriculum panel)

## Column Shift
- Definition: Overriding the horizontal margins of Udemy's centered quiz column so the original and its side translation are centered together
- Code: `shiftForSide()`, `centeredColumn()`, `restoreShift()`

## Inline Translation
- Definition: Korean text inserted into the Udemy page directly under the original question or answer
- Code: `showInlineTranslations()`, `data-udemy-quiz-inline`
- Avoid: "panel" (the panel UI was removed)
