# Dictionary Sync

## Requirements

- The public dictionary is managed only by the developer on the website. The extension downloads it and cannot change it.
- There is no account, sign-in, upload or conflict handling.
- Translation works on first use and offline with the bundled words.
- Each user can add, change and hide words. These local edits stay on the PC and always take priority over the public value.
- A download replaces the public dictionary only and never changes local edits. An older public revision is refused.
- A local value equal to the public value is not stored as an edit. If a later public change makes a stored edit equal to it, the edit is kept, so the user's value stays when the public value changes again.
- A change of the public dictionary is detected with the server's ETag.
- The public dictionary is checked at install or update, browser start, once a day, when the side panel opens, when the network returns and on the manual button. A Udemy page load causes no request if a check succeeded within the last day.
- A failed check keeps the saved or bundled dictionary in use. Automatic checks wait an hour before trying again.
- The side panel shows the last check time and its result, marks words that differ from the public dictionary, filters the user's edits and can return a word to the public value.
- Preserve original word, optional meaning and exact semantics. Terms and meanings are limited to 200 characters and the applied dictionary to 10000 terms. If a download makes public words plus edits exceed 10000, the download still succeeds, every edit stays and applies, and the excess public words are not applied.
- Upgrading from 3.x keeps every word the user had typed, including unsent, conflicted and local-only words.
- A saved dictionary that cannot be read is left unchanged.

## Related Documents

- Design: [Dictionary Sync](../../design/translation/30-dictionary-sync.md)
- [Dictionary Sync Test Cases](../../testing/test-cases/translation/30-dictionary-sync.md)
- Guide: [Dictionary Editor](../../guides/10-dictionary-editor.md)

## Example Scenario

- Input: The public value of course is 강좌 and the user sets 과정.
- Steps: The developer changes the public value to 수업 and the extension downloads it.
- Expected result: The user still sees 과정, marked as edited, and can return to 수업.
