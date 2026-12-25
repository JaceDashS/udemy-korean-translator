# Data Handling

## Local Processing

Quiz and caption text is processed by Chrome on the device and is never sent to the server. The downloaded basic terms and your words are saved on the device. Your words leave it only if you turn 번역 품질 개선 돕기 on. There is no account and the extension reads no website login.

## What Leaves The PC

These are the only requests to api.jace-s.com.

| Request | When | Content |
| --- | --- | --- |
| `GET /udemy-translator/dictionary` | Install or update, browser start, daily, side panel open, network return | No user data. It carries the version tag (ETag) of the terms already saved and no cookies or credentials |
| `POST /udemy-translator/feedback` | Only when you press 보내기 in the feedback popup | The text and the comment password you typed |
| `POST /udemy-translator/suggestions` | Only after you agree: about a minute after a change, later if it could not be sent | A random client ID and, per changed word, the word with its meaning and exact flag, or that it is withdrawn |
| `POST /udemy-translator/suggestions/forget` | When you turn sending off after something was sent | The client ID |

As with any web request, the server receives the IP address and browser headers, and its request logging applies. Chrome itself downloads the translation models. 개발자에 대해 opens a website in a new tab.

Feedback becomes a public comment with the app name. The server stores the comment password as a hash and the extension clears the password field when the popup closes.

## Changed Words

Sending is off until you answer 보내기 in the side panel or turn 번역 품질 개선 돕기 on. Words saved before and after that are both sent; a word identical to the basic term is not. The developer reads them and may publish them for everyone's translation. No account, course or page address, browsing data, or version or device detail is in the body. The client ID is created when you agree and a new one after each new agreement. The server stores only its SHA-256 hash and does not store the IP address with a suggestion. Turning it off stops sending at once and asks the server to delete what was sent; offline, that request waits. Removing the extension removes the client ID, so turn sending off first if you want the sent words deleted. Privacy policy: https://jace-s.com/udemy-translator/privacy

## Example Scenario

- Input: A user changes a meaning, answers 안 함 and sends no feedback.
- Steps: The extension checks for newer basic terms the next day.
- Expected result: Only the dictionary request is sent; the changed meaning stays on the PC.

- Guide: [Dictionary Editor](10-dictionary-editor.md)
