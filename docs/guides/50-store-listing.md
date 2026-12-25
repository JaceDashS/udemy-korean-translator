# Store Listing

Chrome Web Store 대시보드에 붙여 넣을 글과 고를 파일입니다. 순서는 [Store Release](60-store-release.md)를 따릅니다. 대시보드 항목 이름은 Google의 안내 문서(2026-12-24 확인) 기준이며, 화면의 이름이 다르면 뜻이 같은 항목에 넣으세요.

## Package And Files

| 항목 | 파일 또는 값 |
| --- | --- |
| 업로드할 ZIP | `dist/korean-translator-for-udemy-0.1.0-store.zip` (`python tools/build-release.py`) |
| Store icon (128x128) | `icons/icon128.png` |
| Screenshots (1280x800, 이 순서) | `store/screenshot-1-quiz.png`, `store/screenshot-2-explanation.png`, `store/screenshot-3-captions.png`, `store/screenshot-4-dictionary.png`, `store/screenshot-5-sharing.png` |
| Small promo tile (440x280) | `store/promo-small-440x280.png` |
| Marquee promo tile | 없음 |

스크린샷은 직접 만든 예제 강의 화면에서 실제 확장 프로그램과 Chrome 내장 번역기로 찍었습니다. 4번과 5번은 페이지와 사이드 패널 화면을 옆으로 이어 붙인 것입니다.

## Store Listing Tab

| 항목 | 값 |
| --- | --- |
| Name | `Korean Translator for Udemy` (ZIP의 manifest에서 자동 입력) |
| Summary | 아래 Summary (ZIP의 manifest에서 자동 입력) |
| Category | Education |
| Language | 한국어 |
| Homepage URL | `https://github.com/JaceDashS/udemy-korean-translator` |
| Support URL | `https://github.com/JaceDashS/udemy-korean-translator/issues` |
| YouTube video (선택) | `https://youtu.be/C3tflCTwY8k` |

패키지에 `_locales`가 없어 스토어 설명은 한 언어로만 올립니다. 한국어를 넣으세요. 영어 글은 참고용입니다.

### Summary

```
Udemy 퀴즈와 영상 자막을 내 컴퓨터에서 한국어로 번역합니다. 용어의 뜻을 직접 정할 수 있는 비공식 도구입니다.
```

English:

```
Translates Udemy quizzes and lecture captions into Korean on your computer. An unofficial tool that lets you choose what terms mean.
```

### Detailed Description

```
Udemy의 영어 퀴즈와 강의 자막을 한국어로 보여 줍니다.

이 확장 프로그램은 비공식 도구이며 Udemy가 만들었거나 보증한 것이 아닙니다.

■ 퀴즈와 연습 시험
문제와 보기 옆이나 아래에 한국어 번역을 표시합니다. 채점 뒤의 해설도 번역합니다. 영어 원문은 그대로 남습니다.

■ 강의 자막
강의 영상의 자막을 켜면 한국어 자막을 표시합니다. "원문 함께 보기"로 영어와 한국어를 함께 볼 수 있습니다.

■ 내 단어 리스트
개발 용어는 기본 용어가 자동으로 적용되어 영어로 남습니다. 확장 프로그램 아이콘을 누르면 사이드 패널에서 내 단어를 추가, 수정, 삭제해 영어로 두거나 원하는 뜻으로 바꿀 수 있습니다. 내 뜻은 기본 용어보다 항상 우선합니다.

■ 개인정보
퀴즈와 자막 번역은 Chrome에 내장된 번역기가 내 컴퓨터에서 처리합니다. 문제와 자막 내용은 서버로 보내지 않습니다. 계정과 로그인이 없습니다.
번역 품질 개선 돕기는 처음에는 꺼져 있습니다. 동의한 경우에만 내 단어의 단어, 뜻, 대소문자 구분, 계정과 연결되지 않는 임의 번호를 개발자에게 보내며, 개발자가 읽고 모든 사용자의 번역에 쓰도록 공개할 수 있습니다. 언제든 끌 수 있습니다.

■ 필요한 것
- 컴퓨터용 Chrome 138 이상
- 처음 한 번 Chrome 번역 모델 내려받기(인터넷 필요). 번역이 나오지 않으면 페이지를 한 번 클릭하고 잠시 기다려 주세요.

■ 알려진 제한
- Udemy 화면이 바뀌면 번역이 동작하지 않을 수 있습니다.
- 모든 퀴즈 형식을 확인하지는 않았습니다.
- 영상 자체의 전체 화면에서는 원래 자막이 보일 수 있습니다.
- 기계 번역이므로 틀리거나 어색한 문장이 있을 수 있습니다.
```

English:

```
Shows Udemy's English quizzes and lecture captions in Korean.

This is an unofficial tool. It is not made or endorsed by Udemy.

Quizzes and practice tests: a Korean translation appears beside or below each question and answer, including explanations after checking. The English original stays.

Lecture captions: turn on the video captions to see Korean captions, optionally together with the original line.

Your words: basic developer terms stay in English automatically. Open the side panel from the toolbar icon to add, change or delete your own words, keeping them in English or giving them the meaning you choose. Your words always win over the basic terms.

Privacy: Chrome's built-in translator processes quizzes and captions on your computer; their text is not sent to a server. There is no account. Helping improve the translation is off by default. Only if you agree, your words, meanings, case flags and a random number not linked to an account are sent to the developer, who reads them and may publish them for everyone's translation. You can turn it off at any time.

Requirements: desktop Chrome 138 or later, and a one-time download of Chrome's translation model (needs a connection). If nothing appears, click the page once and wait.

Limits: a change to Udemy's pages can break translation; not every quiz type has been checked; native video fullscreen can show the original captions; machine translation can be wrong or awkward.
```

### Video Note

영상은 28초이며 이전 버전에서 녹화했습니다. 아래 내용은 데모 저장소의 원본 렌더(28초)로 확인했고, YouTube에 올라간 영상 화면과 직접 비교하지는 않았습니다.

- 퀴즈 번역과 자막 번역만 보이고, 내 단어 리스트 사이드 패널, 단어 추가, 번역 품질 개선 돕기는 나오지 않습니다.
- 녹화 때는 용어가 비어 있어 `cache`가 `캐시`로 번역됩니다. 0.1.0의 기본 용어에서는 `cache`가 영어로 남습니다.
- 자막 버튼(한국어 CC 끄기, 원문 함께 보기)과 번역 위치는 현재와 같습니다.

선택 항목이므로 비워 두어도 됩니다.

## Privacy Practices Tab

### Single Purpose

```
Translate Udemy quizzes and lecture captions into Korean on the user's device, with a list of the user's own words that controls how technical terms are translated.
```

한국어 뜻: Udemy 퀴즈와 강의 자막을 기기에서 한국어로 번역하며, 용어 번역 방식을 정하는 내 단어 리스트를 편집할 수 있습니다.

### Permission Justifications

`sidePanel`

```
The toolbar icon opens the editor for the user's own words in the side panel.
```

`storage`

```
Saves the downloaded basic terms, the user's own words, the choice about helping improve the translation and words waiting to be sent.
```

`unlimitedStorage`

```
The user can save up to 10,000 words with a word and a meaning of up to 200 characters each, stored beside the downloaded basic terms, which together can exceed the default 10 MB quota.
```

`alarms`

```
Checks once a day for newer basic terms and, only if the user agreed, sends the user's waiting words about a minute after an edit.
```

Host permission `https://api.jace-s.com/*`

```
The developer's server. Downloads the basic terms (JSON data), sends feedback the user submits, and, only after consent, sends changed words and the request to delete them.
```

Host permission `https://www.udemy.com/*`

```
Content scripts read quiz text and captions on Udemy to translate them on the device and show the translation on the page. Open Udemy tabs are told when the terms change.
```

Host permission `https://udemy.com/*`

```
The same content scripts on Udemy addresses without www.
```

### Remote Code

`No, I am not using remote code`

```
All code is in the package. The downloaded term list is JSON data (words and meanings) that is matched as text and never executed.
```

### Data Usage

수집(기기 밖으로 전송)하는 항목을 고릅니다. 애매한 항목은 빠뜨리는 것보다 선택하는 쪽으로 제안합니다. 최종 판단은 사용자가 합니다.

| 항목 | 선택 | 이유 |
| --- | --- | --- |
| Personally identifiable information | 선택 | 동의한 사용자의 임의 번호(clientId)를 보냅니다. 계정, 이름, 이메일은 보내지 않지만 Google은 식별 번호를 이 항목에 넣습니다 |
| Health information | 안 함 | 해당 없음 |
| Financial and payment information | 안 함 | 해당 없음 |
| Authentication information | 선택 | 피드백을 보낼 때 입력한 댓글 수정·삭제용 비밀번호를 보냅니다 |
| Personal communications | 안 함 | 피드백은 공개 댓글이며 이메일이나 메시지를 읽지 않습니다 |
| Location | 안 함 | 위치를 수집하지 않습니다. 모든 웹 요청처럼 IP 주소는 서버 접속 기록에 남지만, 확장 프로그램 요청으로는 IP의 지역을 조회하지 않습니다 |
| Web history | 안 함 | 주소나 방문 기록을 보내지 않습니다 |
| User activity | 안 함 | 클릭, 키 입력, 사용 행동을 추적하지 않습니다 |
| Website content | 선택 | 사용자가 추가하거나 고친 단어와 뜻은 강의 화면에서 옮긴 글일 수 있습니다. 퀴즈와 자막 내용 자체는 보내지 않습니다 |

### Certifications

사용자가 직접 읽고 확인해야 합니다. 현재 동작 기준으로는 모두 사실입니다.

- 승인된 용도 밖에서 사용자 데이터를 제3자에게 팔거나 넘기지 않습니다.
- 단일 목적과 무관한 용도로 사용자 데이터를 쓰거나 넘기지 않습니다.
- 신용 평가나 대출 목적으로 사용자 데이터를 쓰거나 넘기지 않습니다.

### Privacy Policy

```
https://jace-s.com/udemy-translator/privacy
```

2026-12-24에 이 주소는 404였습니다. 제출 전에 페이지가 열려야 하며 다음 내용이 있어야 합니다.

- 페이지의 글을 기기에서 처리한다는 점, 서버로 보내는 데이터(기본 용어 요청, 피드백, 사용자의 단어, 삭제 요청)와 보관 방식
- 확장 프로그램을 지우면 임의 번호도 사라지므로 보낸 내용을 지우려면 먼저 보내기를 꺼야 한다는 점
- Google의 Limited Use 문구. 예: `The use of information received from this extension adheres to the Chrome Web Store User Data Policy, including the Limited Use requirements.`

## Distribution Tab

| 선택 | 뜻 |
| --- | --- |
| Unlisted (권장) | 검색에 나오지 않고 주소를 아는 사람만 설치합니다. 실제 설치본을 시험한 뒤 Public으로 바꿉니다. 바꿀 때 다시 검토를 받을 수 있습니다 |
| Public | 바로 누구나 검색해 설치합니다. 시험하지 않은 설치본이 공개됩니다 |
| Private | 지정한 테스터만 설치합니다. 테스터 Google 계정을 등록해야 합니다 |

지역은 전체(All regions)를 권장합니다. 무료 항목입니다. 권장은 관례에 따른 것이며 선택은 사용자가 합니다.

제출 창에서는 검토 후 자동 게시 선택을 해제합니다(deferred publishing). 검토가 끝난 뒤 30일 안에 직접 게시해야 합니다.

## Test Instructions Tab

선택 항목입니다. 확장 프로그램 자체에는 계정이 필요 없습니다.

```
No account is needed for the extension.
1. Click the toolbar icon. The side panel opens with an empty list of your own words. Add any word; after the first one it asks once whether you want to help improve the translation (answer 안 함 to send nothing).
2. To see translation, sign in to Udemy, open any free course (filter search results by Free) and play a lecture with English captions, or open a quiz if the course has one.
3. Click the page once so Chrome can download its translation model, then wait a minute or two. Korean captions appear over the video; quiz translations appear beside or below each question.
Requires desktop Chrome 138 or later with the built-in Translator API.
```
