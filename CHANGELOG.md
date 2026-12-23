# Changelog

## Version 0.1.0

Numbering restarts here for the first Chrome Web Store release; 3.x and earlier were development versions.

- The extension now downloads the developer's public dictionary and keeps your own edits on the PC. Your edits always take priority. Sign-in, upload and conflict handling were removed.
- Translation works on first use and offline with the bundled words.
- A changed public dictionary is detected by its ETag, at install, browser start, daily, when the side panel opens and on demand.
- The side panel marks your edits, filters them, hides public words and returns a word to the public value.
- Upgrading keeps every word typed in a 3.x development install, including unsent and local-only ones.
- After one agreement, changed words are sent privately to the developer to improve the public dictionary. It is off by default, can be turned off any time, and turning it off asks the server to delete what was sent.

## Version 3.1.4

- Simplify caption controls to the Korean captions toggle and the original-text option. Source language detection runs automatically.
- Remove caption diagnostics and development-only quiz controls and traces from the extension runtime.

## Version 3.1.3

- Caption translation looks ahead using the selected track or loaded transcript and keeps the translation visible across the corresponding cues. Live captions without punctuation fall back to a length limit at cue boundaries.
- Captions can use multiple source languages. Automatic detection and a manual language selector share the English quiz translator where applicable.
- Opt-in caption diagnostics show timings and sentence IDs in the extension without including transcript or translation text.
- Dictionary uploads use explicit word selection. A conflicting upload fetches the current public value and can request manager review while retaining the local edit.
- English automatic captions were verified in a 151-second Udemy playback. A single translation stayed visible across four consecutive transcript cues, and playback recovered from a brief switch to live cue mode. Other source languages were tested with simulated Chrome translation models.

[Build and verification](docs/guides/20-development.md#build-a-release)
