# Dictionary Sync

## Requirements

- The public dictionary is managed only by the developer on the website. The extension downloads it and cannot change it.
- There is no account, sign-in, upload or conflict handling. Changed words reach the developer only after the agreement below.
- Translation works on first use and offline with the bundled words.
- Each user can add, change and hide words. These local edits are kept on the PC and always take priority over the public value.
- A download replaces the public dictionary only and never changes local edits. An older public revision is refused.
- A local value equal to the public value is not stored as an edit. If a later public change makes a stored edit equal to it, the edit is kept, so the user's value stays when the public value changes again.
- A change of the public dictionary is detected with the server's ETag.
- The public dictionary is checked at install or update, browser start, once a day, when the side panel opens, when the network returns and on the manual button. A Udemy page load causes no request if a check succeeded within the last day.
- A failed check keeps the saved or bundled dictionary in use. Automatic checks wait an hour before trying again.
- The side panel shows the last check time and its result, marks words that differ from the public dictionary, filters the user's edits and can return a word to the public value.
- Preserve original word, optional meaning and exact semantics. Terms and meanings are limited to 200 characters and the applied dictionary to 10000 terms. If a download makes public words plus edits exceed 10000, the download still succeeds, every edit stays and applies, and the excess public words are not applied.
- Moving a 3.x development install to 0.1.0 keeps every word the user had typed, including unsent, conflicted and local-only words.
- A saved dictionary that cannot be read is left unchanged.

## Sending Changed Words

- The default is off and unanswered. Before agreement nothing is queued or sent and no client ID exists.
- With at least one local edit and no answer, the side panel asks once in an inline box with 보내기 and 안 함, equally visible and neither preselected. Closing the panel is not an answer. After an answer the box never returns.
- A permanent setting shows and changes the choice. The box and the setting state what is sent: word, meaning, exact flag and a random number not linked to an account; words already changed and later changes; that the developer reads them and may publish them; that it can be turned off; and a link to the privacy policy.
- Only those fields are sent. A hidden word is sent as null, and a word returned to the public value is withdrawn.
- Changes are grouped for about a minute. Offline or refused words wait and are sent later without a loop. Nothing about sending is shown, and editing and translation never wait for it.
- Turning it off stops sending, empties the waiting list and asks the server to delete what was sent. That request is kept until it succeeds. A new agreement uses a new client ID.
- Udemy pages cannot read or change the choice, client ID or waiting list.

## Related Documents

- Design: [Dictionary Sync](../../design/translation/30-dictionary-sync.md)
- [Dictionary Sync Test Cases](../../testing/test-cases/translation/30-dictionary-sync.md)
- Guide: [Dictionary Editor](../../guides/10-dictionary-editor.md)

## Example Scenario

- Input: The public value of course is 강좌 and the user sets 과정.
- Steps: The developer changes the public value to 수업 and the extension downloads it.
- Expected result: The user still sees 과정, marked as edited, and can return to 수업.
