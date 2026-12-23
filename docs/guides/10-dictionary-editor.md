# Dictionary Editor

## Public Dictionary

The dictionary works right away with the bundled words. The extension downloads the public dictionary by itself; 최신 확인 checks at once. The status line shows the last check time and 이미 최신입니다 or the number of added, changed and removed words. When the server cannot be reached, the saved words stay in use.

The dictionary table fills the space beneath the controls. If the panel is too short to fit the controls and the table's minimum height, scroll the panel to reach them. Hover over or focus the question mark for term, matching and paste instructions.

## Local Editing

Add a word and optional meaning. Empty meaning preserves English. Commit cell edits with Enter or by leaving the cell; changes are saved on this PC and apply at once. Your values take priority over the public dictionary.

- 내가 수정함 marks a public word you changed; 내가 추가함 marks a word of your own.
- 숨기기 stops applying a public word. 삭제 removes a word you added.
- 내 수정만 lists only your edits, including hidden words.
- 공용 값으로 되돌리기 drops your edit of a word.

## Sending Changed Words

After your first change the panel asks once whether to send changed words to the developer. 보내기 sends words already changed and later changes; 안 함 sends nothing. Change the choice any time under 고친 단어 보내기. Turning it off also asks the server to delete what was sent. See [Data Handling](30-data-handling.md).

## Developer And Feedback

Select 개발자에 대해 to open the developer introduction in a new tab. Select 피드백 to write and send feedback in a popup within the side panel. No account is needed; set a password to edit or delete the comment later. Feedback appears in the site's public comments with the app name. To suggest a word for the public dictionary, send it as feedback. If sending fails, the draft stays in the popup.

## Example Scenario

- Input: Your course translation is 과정 while the public value is 강좌.
- Steps: Change the meaning, later select 공용 값으로 되돌리기.
- Expected result: 과정 applies on this PC until you return to 강좌.

- Design: [Dictionary Sync](../design/translation/30-dictionary-sync.md)
- Privacy: [Data Handling](30-data-handling.md)
