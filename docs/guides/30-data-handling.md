# Data Handling

## Local Processing

Quiz and caption text is processed by Chrome on the device and is never sent to the dictionary server. The downloaded dictionary and your edits are saved on the device only. There is no account and the extension reads no website login.

## What Leaves The PC

Only two requests go to api.jace-s.com.

| Request | When | Content |
| --- | --- | --- |
| `GET /udemy-translator/dictionary` | Install or update, browser start, daily, side panel open, network return, 최신 확인 | No user data. It carries the version tag (ETag) of the dictionary already saved and no cookies or credentials |
| `POST /udemy-translator/feedback` | Only when you press 보내기 in the feedback popup | The text and the comment password you typed |

As with any web request, the server receives the IP address and browser headers, and its request logging applies. Chrome itself downloads the translation models. 개발자에 대해 opens a website in a new tab.

Feedback becomes a public comment with the app name. The server stores the comment password as a hash and the extension clears the password field when the popup closes. Your local words are never uploaded.

## Example Scenario

- Input: A user changes a meaning and does not send feedback.
- Steps: The extension checks the public dictionary the next day.
- Expected result: Only the dictionary request is sent; the changed meaning stays on the PC.

- Guide: [Dictionary Editor](10-dictionary-editor.md)
