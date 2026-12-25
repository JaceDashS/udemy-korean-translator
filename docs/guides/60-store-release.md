# Store Release

먼저 실제 Chrome에서 시험하고, 그다음 스토어에 올립니다. 붙여 넣을 글은 [Store Listing](50-store-listing.md)에 있습니다.

## Before Testing

1. `python tools/build-release.py`를 실행합니다.
2. `dist/korean-translator-for-udemy-0.1.0.zip`을 새 폴더에 풉니다.
3. `chrome://extensions`에서 개발자 모드를 켜고 그 폴더를 불러옵니다. 업데이트 시험(아래 마지막 항목)을 하려면 이 단계 전에 먼저 읽으세요.

피드백과 번역 품질 개선 돕기는 서버가 배포되어 있고 확장 ID가 등록되어 있어야 성공합니다. 요청 결과는 `chrome://extensions`의 서비스 워커 링크를 눌러 Network 탭에서 봅니다.

## Test List

### Quiz Translation

- **Input** — 영어 퀴즈가 있는 Udemy 강의.
- **Steps** — 퀴즈를 열고 페이지를 한 번 클릭한 뒤 기다립니다. 답을 확인합니다. 창 너비도 바꿔 봅니다.
- **Result** — 문제, 보기, 해설이 옆 또는 아래에 한국어로 나오고 원문과 답 선택이 그대로 동작합니다.

### Lecture Captions

- **Input** — 영어 자막이 있는 강의.
- **Steps** — 자막을 켜고 재생합니다. 원문 함께 보기를 켜고, 한국어 CC 끄기와 시작을 눌러 봅니다. 앞뒤로 이동합니다.
- **Result** — 재생 위치에 맞는 한국어 자막이 나오고 버튼대로 바뀝니다.

### Korean Source Captions

- **Input** — Udemy 자막이 "한국어 [자동]"인 강의, 원문 함께 보기는 켜 둔 상태.
- **Steps** — 재생하며 원문 함께 보기 위에 마우스를 올린 뒤, Udemy 자막을 영어로 바꿉니다. 새로고침하지 않습니다.
- **Result** — 한국어 자막에서는 칸이 흐리게 비활성화되고 "이미 한국어 자막이 설정되어 있습니다. 영어 자막으로 바꾸면 원문을 함께 볼 수 있습니다."가 보입니다. 영어 자막이 두 번 지나가면 칸이 켜진 상태로 돌아오고 원문이 함께 나옵니다. 전체 화면과 좁은 창에서도 안내가 잘리지 않습니다.

### First Use Offline

- **Input** — 확장 프로그램을 지운 상태, 인터넷 끊김.
- **Steps** — 푼 폴더를 다시 불러오고 사이드 패널을 엽니다.
- **Result** — "아직 추가한 단어가 없습니다" 안내와 빈 목록이 보이고 오류나 확인 상태는 나오지 않습니다. Udemy 페이지는 인터넷 없이 열 수 없으므로 번역의 오프라인 동작은 여기서 확인하지 않습니다.

### Edit A Word

- **Input** — 열려 있는 퀴즈에 나오는 단어 하나(예: cache).
- **Steps** — 사이드 패널에서 그 단어를 뜻과 함께 추가하고, 뜻을 고쳐 Enter를 누른 뒤 퀴즈를 새로고침합니다.
- **Result** — 목록에 그 단어가 있고 번역에 고친 뜻이 쓰입니다. Chrome을 다시 켜도 남습니다.

### Delete A Word

- **Input** — 기본 용어에도 있는 단어를 내 뜻으로 추가한 상태(예: cache).
- **Steps** — 삭제를 누르고 퀴즈를 새로고침합니다.
- **Result** — 목록에서 사라지고 기본 처리(영어 표기 유지)가 다시 적용됩니다.

### Only My Words

- **Input** — 새로 불러온 확장 프로그램.
- **Steps** — 패널을 열어 cache를 검색하고, cache를 추가한 뒤 다시 검색합니다.
- **Result** — 추가 전에는 검색 결과가 없고, 추가 후에는 내가 추가한 것만 보입니다. 기본 용어의 목록, 개수, 확인 시각은 어디에도 없습니다.

### Sharing Yes

- **Input** — 아직 대답하지 않은 상태에서 단어 하나를 추가함.
- **Steps** — "번역의 품질을 높이는 데 도움을 주시겠어요?" 상자에서 보내기를 누르고 1~2분 기다립니다.
- **Result** — 상자가 다시 나오지 않고 `suggestions` 요청이 200입니다. 화면에 다른 메시지는 없습니다.

### Sharing No

- **Input** — 확장 프로그램을 지우고 다시 불러온 뒤 단어 하나를 추가함.
- **Steps** — 안 함을 누르고 2분 기다립니다. 패널을 닫았다 엽니다.
- **Result** — `suggestions` 요청이 없고 상자가 다시 나오지 않으며 설정은 꺼짐입니다.

### Sharing Off

- **Input** — 보내기를 골라 단어가 전송된 상태.
- **Steps** — "번역 품질 개선 돕기: 켜짐"을 열고 끄기를 누릅니다.
- **Result** — `suggestions/forget` 요청이 200이고 설정은 꺼짐입니다. 인터넷이 끊겨 있으면 다시 연결된 뒤 전송됩니다.

### Feedback

- **Input** — 시험용 문장과 비밀번호.
- **Steps** — 피드백을 눌러 보냅니다.
- **Result** — 보냈다는 안내가 나오고 사이트 댓글에 보입니다. 시험 댓글은 그 비밀번호로 지웁니다. 403이면 서버에 확장 ID가 등록되지 않은 것입니다.

### Update From Older Version

- **Input** — 이전 개발 버전(3.x)을 불러온 폴더, 직접 추가하거나 고친 단어 몇 개.
- **Steps** — 그 단어들을 적어 둡니다. 같은 폴더에 0.1.0 파일을 덮어쓰고 확장 프로그램 카드의 새로고침을 누릅니다.
- **Result** — 버전이 0.1.0으로 보이고 적어 둔 단어가 모두 내 단어 리스트에 남아 있습니다. 숨겼던 단어는 사라지고 기본 처리가 다시 적용됩니다. 로그인과 업로드 화면은 없습니다.

스토어에서 설치한 것은 ID가 다른 별도 확장 프로그램이라 개발 설치본의 단어가 옮겨지지 않습니다. 둘을 함께 켜면 같은 페이지에서 서로 간섭하므로 하나는 끄세요.

## Release Steps

표의 "사용자"는 사용자만 할 수 있는 일입니다.

| 순서 | 할 일 | 누가 |
| --- | --- | --- |
| 1 | Chrome Web Store 개발자 계정 등록: 일회성 등록비 결제, 개발자 정책 동의, Google 계정 2단계 인증 | 사용자 |
| 2 | 위 시험을 마치고 `python tools/build-release.py`로 ZIP을 새로 만들기 | 사용자 또는 개발 에이전트 |
| 3 | 대시보드에서 Add new item, `…-store.zip` 업로드(초안 상태, 제출하지 않음) | 사용자 |
| 4 | 항목 ID를 복사해 개발 에이전트에게 전달 | 사용자 |
| 5 | 서버 설정 `UDEMY_TRANSLATOR_EXTENSION_IDS`에 ID 추가 후 배포 | 개발 에이전트 |
| 6 | 개인정보처리방침 주소가 열리는지 확인 | 사용자 |
| 7 | Store listing, Privacy, Distribution, Test instructions 탭 입력 | 사용자 |
| 8 | Submit for review, 자동 게시는 해제 | 사용자 |
| 9 | 검토 통과 후 30일 안에 게시 | 사용자 |
| 10 | 스토어에서 설치해 피드백과 번역 품질 개선 돕기를 다시 시험(Unlisted라면 시험 후 Public으로 변경) | 사용자 |

## Align The Extension ID

스토어 ZIP에는 `key`가 없어 스토어가 새 ID를 정합니다. 개발 설치본도 같은 ID를 쓰려면 다음과 같이 합니다.

1. 대시보드의 항목에서 Package 탭을 열고 `View public key`를 누릅니다.
2. `-----BEGIN PUBLIC KEY-----`와 `-----END PUBLIC KEY-----` 사이의 글을 복사해 줄바꿈을 없앱니다.
3. `manifest.json`의 `"key"` 값을 그 글로 바꾸고 다시 불러옵니다.
4. `chrome://extensions`의 ID가 항목 ID와 같은지 확인합니다.

ID를 바꾸면 Chrome은 개발 설치본을 새 확장 프로그램으로 보므로 저장된 수정 단어가 이어지지 않습니다.

## Example Scenario

- **Input** — 처음 올리는 0.1.0 스토어 ZIP.
- **Steps** — 초안 업로드, ID 전달, 서버 등록, 항목 입력, 제출, 게시.
- **Result** — 스토어 설치본에서 피드백과 번역 품질 개선 돕기 전송이 성공합니다.

- Listing: [Store Listing](50-store-listing.md)
- Server: [Platform Integration](40-platform-integration.md)
