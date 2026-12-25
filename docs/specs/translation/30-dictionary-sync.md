# Dictionary Sync

## Requirements

- The public dictionary is managed only by the developer on the website. The extension downloads it and cannot change it.
- There is no account, sign-in, upload or conflict handling. The user's words reach the developer only after the agreement below.
- Translation works on first use and offline with the bundled words.
- Each user can add, change and delete their own words. They are kept on the PC and always take priority over the public value. Removing one brings the public value back. Hiding a public word is not possible.
- A download replaces the public dictionary only and never changes the user's words. An older public revision is refused.
- Every word the user saves is stored and listed, also when it equals the public value. Such a word is listed like any other, shows no message, is not sent, and stays the user's value when the public value changes. If a different value of it was sent before, that one is withdrawn.
- A change of the public dictionary is detected with the server's ETag.
- The public dictionary is checked at install or update, browser start, once a day, when the side panel opens and when the network returns. A Udemy page load causes no request if a check succeeded within the last day.
- A check is silent. A failed one keeps the saved or bundled dictionary in use, and automatic checks wait an hour before trying again.
- The side panel shows and returns the user's words and the sharing choice only: no public word, meaning, count, revision, difference or check result. Adding a word that is also public gives no hint of it, and duplicates are checked among the user's words only.
- The panel shows a short message for an empty list and for a search without a match, and page controls only above 50 words.
- Preserve original word, optional meaning and exact semantics. Terms and meanings are limited to 200 characters. A user can save 10000 words, whatever the public dictionary holds; the applied dictionary is limited to 10000 terms, the user's words first.
- Moving a 3.x development install to 0.1.0 keeps every word the user had typed. Hidden words of an earlier build are dropped, and one already sent is withdrawn if sending is on.
- A saved dictionary that cannot be read is left unchanged.

## Sending Changed Words

- The default is off and unanswered. Before agreement nothing is queued or sent and no client ID exists.
- With at least one own word and no answer, the side panel asks once in an inline box with 보내기 and 안 함, equally visible and neither preselected. Closing the panel is not an answer. After an answer the box never returns.
- A permanent setting shows and changes the choice. It asks whether the user wants to help improve the translation quality; the setting is named 번역 품질 개선 돕기. The box and the setting state what is sent: word, meaning, exact flag and a random number not linked to an account; words already changed and later changes; that the developer reads them and may publish them; that it can be turned off; and a link to the privacy policy.
- Only those fields are sent. A word equal to the public value is not sent; a sent word that was removed or made equal is withdrawn.
- Changes are grouped for about a minute. Offline or refused words wait and are sent later without a loop. Nothing about sending is shown, and editing and translation never wait for it.
- Turning it off stops sending, empties the waiting list and asks the server to delete what was sent. That request is kept until it succeeds. A new agreement uses a new client ID.
- Udemy pages cannot read or change the choice, client ID or waiting list.

## Related Documents

- Design: [Dictionary Sync](../../design/translation/30-dictionary-sync.md)
- [Dictionary Sync Test Cases](../../testing/test-cases/translation/30-dictionary-sync.md)
- Guide: [Dictionary Editor](../../guides/10-dictionary-editor.md)

## Example Scenario

- Input: The public value of course is 강좌 and the user saves 과정.
- Steps: The developer changes the public value to 수업, the extension downloads it, and the user later deletes the word.
- Expected result: 과정 applies until the deletion, then 수업.
