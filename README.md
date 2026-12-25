# Korean Translator for Udemy

Udemy를 한국어로 보여 주는 Chrome 확장 프로그램입니다.

- **퀴즈와 시험**: 영어 문제와 보기 옆에 한국어 번역이 나옵니다.
- **강의 영상**: 영어 자막이 한국어 자막으로 바뀝니다.

번역은 내 컴퓨터 안에서 이루어집니다. Chrome 번역 모델 다운로드가 끝나면 인터넷 없이도 사용할 수 있습니다. 계정이나 로그인, 별도 도우미 프로그램은 필요 없습니다.

<p align="center"><img src="docs/images/readme/quiz.png" width="860" alt="퀴즈 문제와 보기 오른쪽에 같은 줄로 한국어 번역이 나온 화면"></p>

**①** 원래 영어 문제와 보기 · **②** 한국어 번역 (그림의 강의 내용은 흐리게 처리했습니다)

---

## Requirements

- 컴퓨터용 **Chrome** 브라우저 (최신 버전)
- **Udemy** 계정과 수강 중인 강의
- 번역 모델을 처음 내려받고 새 기본 용어를 받기 위한 인터넷 연결

> Chrome이 최신인지 확인하려면: Chrome 오른쪽 위 **⋮** → **도움말** → **Chrome 정보**를 누르세요. 업데이트가 있으면 자동으로 설치됩니다.

---

## Installation

### Download Files

<p align="center"><img src="docs/images/readme/github-code.png" width="420" alt="GitHub에서 Code 버튼과 Download ZIP을 표시한 화면"></p>

1. 이 페이지 위쪽의 초록색 **Code** 버튼을 누릅니다. **①**
2. 아래에 나오는 **Download ZIP**을 누릅니다. **②**
3. 내려받은 ZIP 파일을 마우스 오른쪽 버튼으로 누르고 **압축 풀기**(모두 압축 풀기)를 선택합니다.
4. 압축을 푼 폴더를 찾기 쉬운 곳(예: 문서 폴더)으로 옮겨 둡니다.

> ⚠️ 이 폴더는 **지우거나 옮기지 마세요.** 지우면 확장 프로그램이 사라집니다.

### Load Into Chrome

<p align="center"><img src="docs/images/readme/extensions-buttons.png" width="720" alt="Chrome 확장 프로그램 화면 위쪽의 Load unpacked 버튼과 Developer mode 스위치를 표시한 화면"></p>

1. Chrome 주소창에 `chrome://extensions` 를 입력하고 Enter를 누릅니다.
2. 오른쪽 위 **개발자 모드**(Developer mode) 스위치를 켭니다. **①**
3. 왼쪽 위에 생긴 **압축해제된 확장 프로그램을 로드합니다**(Load unpacked) 버튼을 누릅니다. **②**
4. 1단계에서 압축을 푼 폴더를 선택하고 **폴더 선택**을 누릅니다.

<p align="center"><img src="docs/images/readme/extensions-card.png" width="620" alt="확장 프로그램 목록에 Korean Translator for Udemy 카드가 추가된 화면"></p>

5. 목록에 **Korean Translator for Udemy** 카드가 보이고, 오른쪽 아래 스위치가 켜져 있으면 설치 끝입니다. **③**

> Chrome이 영어로 되어 있으면 버튼 이름이 괄호 안의 영어로 보입니다.
> "개발자 모드"라는 이름이 낯설어도 괜찮습니다. 웹 스토어가 아닌 곳에서 받은 확장 프로그램을 추가할 때 켜는 스위치입니다.

---

## Usage

### Quizzes And Exams

Udemy에서 퀴즈나 연습 시험을 열기만 하면 됩니다. 문제와 보기 오른쪽에 한국어 번역이 나옵니다(맨 위 그림).

- 창이 좁으면 번역이 각 문장 **바로 아래**에 나옵니다.
- 시험을 제출한 뒤의 **결과 화면**(정답, 해설)도 번역됩니다.

> 💡 **처음 한 번은** 번역 준비에 1~2분이 걸릴 수 있습니다. 번역이 나오지 않으면 페이지 아무 곳이나 **한 번 클릭**하고 잠시 기다려 주세요.

### Lecture Captions

<p align="center"><img src="docs/images/readme/caption.png" width="720" alt="강의 영상 아래에 한국어 자막이 나오고 오른쪽 위에 한국어 CC 끄기 버튼이 있는 화면"></p>

1. 강의 영상의 **자막(CC)** 을 켭니다. 확장 프로그램이 자막 언어를 자동으로 감지합니다.
2. 대본을 먼저 읽을 수 있으면 문장을 미리 번역합니다. 실시간 자막만 있으면 조각을 모아 **한국어 자막**을 표시합니다. **①**
3. 영상 오른쪽 위의 **한국어 CC 끄기** 버튼을 누르면 원래 자막으로 돌아갑니다. **②**
   다시 누르면(**한국어 CC 시작**) 한국어 자막이 켜집니다. 끈 상태는 다음 강의에서도 유지됩니다.
4. **원문 함께 보기**를 켜면 위에 원문, 아래에 한국어 번역이 나옵니다. 기본값은 한국어만 표시합니다. Udemy 자막이 한국어이면 이 칸은 꺼져 있고, 영어 자막으로 바꾸면 다시 켤 수 있습니다.

> 영상을 **전체 화면**으로 키우면 영어 자막이 그대로 나올 수 있습니다. 이때는 전체 화면을 끄면 한국어 자막이 다시 보입니다.

---

## Dictionary

"EC2", "private subnet" 같은 용어를 영어로 유지하거나 원하는 뜻으로 바꿀 수 있습니다. 기본 용어는 자동으로 적용되며 여기에는 보이지 않습니다. 같은 단어를 추가하면 내 뜻이 우선합니다.

<p align="center"><img src="docs/images/readme/side-panel.png" width="480" alt="Chrome 툴바의 확장 아이콘과, 직접 추가한 단어만 보이는 내 단어 리스트 패널"></p>

1. Chrome 오른쪽 위의 확장 프로그램 아이콘을 누르면 **내 단어 리스트**가 열립니다. **①**
   (아이콘이 안 보이면 퍼즐 모양 🧩 을 누르고 **Korean Translator for Udemy** 옆의 핀 📌 을 눌러 고정하세요.)
2. 단어와 선택적인 뜻을 입력하고 **추가**를 누릅니다. **②** 뜻을 비우면 영어 그대로 사용합니다. 셀을 고치면 Enter를 누르거나 셀에서 나갈 때 저장됩니다.
3. 내 단어를 없애려면 **삭제**를 누릅니다. **③** 기본 용어에 있는 단어였다면 기본 뜻이 다시 적용됩니다.
4. 처음 단어를 추가하면, 번역의 품질을 높이는 데 도움을 줄지 한 번 묻습니다. **보내기**를 고른 경우에만 단어, 뜻, 대소문자 구분과 계정에 연결되지 않는 임의 번호가 개발자에게 전송되며, 개발자가 읽고 모든 사용자의 번역에 쓰도록 공개할 수 있습니다. **번역 품질 개선 돕기**에서 언제든 끌 수 있고, 끄면 보낸 내용의 삭제를 요청합니다. ([개인정보처리방침](https://jace-s.com/udemy-translator/privacy))

### Example Scenario

- Input: course의 기본 뜻은 강좌이고, 내 단어 리스트에 과정을 추가했습니다.
- Steps: 번역을 본 뒤 내 단어 리스트에서 course를 삭제합니다.
- Expected result: 삭제 전에는 과정, 삭제 후에는 강좌가 적용됩니다.

자세한 사용법은 [Dictionary Editor](docs/guides/10-dictionary-editor.md), 데이터 처리는 [Data Handling](docs/guides/30-data-handling.md)을 참고하세요.

---

## Troubleshooting

| 증상 | 해결 방법 |
| --- | --- |
| 번역이 전혀 나오지 않아요 | Udemy 페이지를 **새로고침**하세요. 그래도 안 되면 페이지를 한 번 클릭하고 1~2분 기다리세요. Chrome이 최신 버전인지도 확인하세요. |
| 영상에 한국어 자막이 안 나와요 | 영상 자막(CC)이 **영어로 켜져 있는지** 확인하세요. 오른쪽 위 버튼이 **한국어 CC 시작**이면 한 번 누르세요. |
| 확장 프로그램이 사라졌어요 | 1단계에서 압축을 푼 폴더를 지우거나 옮기지 않았는지 확인하고, 2단계를 다시 해 주세요. |

---

## Updating

1. 1단계처럼 ZIP을 다시 내려받아, 기존 폴더에 **덮어쓰기**로 압축을 풉니다.
2. `chrome://extensions` 에서 **Korean Translator for Udemy** 카드의 새로고침 버튼(↻, 위 ③ 그림의 스위치 왼쪽)을 누릅니다.
3. 열려 있던 Udemy 페이지를 새로고침합니다.

---

개발과 관련된 내용은 [개발 안내](docs/guides/20-development.md), [스토어 등록 자료](docs/guides/50-store-listing.md), [시험과 출시 절차](docs/guides/60-store-release.md)와 [문서 목록](docs/00-index.md)을 참고하세요.
