# Architecture Overview

## Files

- manifest.json injects dictionary-bridge.js into ISOLATED and dictionary-terms.js, dictionary.js, translator.js, content.js and caption.js into MAIN on Udemy.
- sync-core.js owns the persistent dictionary state: the public layer, the user's words, validation and migration. background.js owns downloads, mutations, feedback and tab notifications, and imports dictionary-terms.js and dictionary.js for the bundled words.
- sharing.js sends changed words to the developer after agreement; background.js loads it.
- editor/index.html and editor/app.js are the side panel for the user's words and feedback. editor/term-files.js supplies shared validation and legacy conversion helpers.
- translator.js owns the English quiz translator and the on-device models used for other caption languages. dictionary.js protects and restores English terms. content.js and caption.js render quizzes and captions.
- tools/build-dictionary.js and the dictionary branch workflow remain legacy migration utilities; the extension no longer invokes the native helper.

## Dictionary Sync

The worker downloads the public dictionary when its ETag changed and stores it in trusted chrome.storage.local beside the user's words. There is no account. After the user agrees, the user's words are also sent to the developer. The side panel receives the user's words only. The isolated bridge gives the page effective terms only. See [Dictionary Sync](../design/translation/30-dictionary-sync.md).

```mermaid
flowchart LR
    E[Side panel] --> W[Service worker]
    A[Public dictionary API] -->|Download| W
    E -->|Feedback| W -->|Feedback| A
    W -->|Changed words after agreement| A
    W --> L[Public layer and the user's words]
    L --> B[Isolated data only bridge]
    B --> T[MAIN matcher and translator]
```

## Translation Flow

Translation uses the saved dictionary, or the bundled words before the first download. Chrome model availability is a separate requirement. Word changes reconfigure matching and clear cached translations. Quiz and caption text is never sent to the server.

## Caption Flow

caption.js detects the source language and uses sentences.js to map a caption track or transcript back to the displayed sentence. See [Live Caption](../design/caption/10-live-caption.md).

## Example Scenario

- Input: A new installation opens a quiz while the server is unavailable.
- Steps: The worker provides the bundled words through the bridge and the page uses the Chrome model.
- Expected result: Translation works and the dictionary is downloaded at a later check.
