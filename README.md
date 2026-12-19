# 슬슬 스튜디오 · SELSEL STUDIO

차슬기의 1인 AI 오피스. 대표 차슬기 + 비서 오이 + AI 뮤즈가 한 사무실에서 일하는 화면이에요.
정적 페이지(HTML/CSS/JS)라서 GitHub Pages에 그대로 올라가고, Firebase Realtime Database로 오이·뮤즈와 메모를 주고받습니다.

- 화면: https://chapob.github.io/Selsel-office/
- DB: https://selsel-office-default-rtdb.firebaseio.com

## 고칠 때 (배포)

GitHub Pages는 **`gh-pages` 브랜치**를 보고 있어요. `main`은 원본, `gh-pages`는 공개 사본입니다.
수정한 뒤에는 두 브랜치에 같이 올리면 1분 안에 화면에 반영됩니다.

```bash
git push origin main && git push origin main:gh-pages
```

> 저장소 Settings → Pages → Source를 `main`으로 바꾸면 이 미러링 없이 `main`만 올려도 됩니다.
> (Pickle의 GitHub 연결에는 Pages 설정 권한이 없어서 대신 바꿔 두지 못했어요.)

## 탭

| 탭 | 내용 |
| --- | --- |
| 전체 평면도 | 대표실·슬슬토어팀·이벤트·퀴즈팀·재무·정산팀 자리와 지금 하는 일 |
| 사내 채팅방 | `# 슬슬-스튜디오` · 작성자(대표/오이/뮤즈)를 골라 메모 남기기 |
| 대표실 | 차슬기님이 결정·확인할 것 체크리스트 |
| 슬슬토어팀 | 크리스마스 마감 D-day, 상품 링크, 신상품 기획안 상태 |
| 이벤트·퀴즈팀 | 응모 완료한 곳과 발표 예정일 |
| 재무·정산팀 | 가격표·추가옵션·원가 대기 항목 |

## DB 연결 상태

| 상태 | 뜻 | 화면 |
| --- | --- | --- |
| 🟢 실시간 연동 중 | DB에 읽고 쓰기 모두 됨 | 메모가 바로 올라가고 8초마다 새로 읽음 + 실시간 스트림 |
| 🔑 로그인 필요 · 로컬 저장 | DB 규칙이 `auth != null`이라 로그인 전에는 401 | 기본 데이터로 정상 표시, 메모는 이 기기에만 저장. 🔑 로그인으로 로그인하면 쌓인 메모가 자동으로 올라감 |
| 🔒 DB 잠김 · 로컬 저장 | 로그인은 됐는데 거부됨(403 등) | 위와 같음 |
| ⚪ 오프라인 · 로컬 저장 | Firebase에 닿지 않음 | 위와 같음 |

DB가 잠겨 있어도 화면은 깨지지 않습니다. 로그인하는 순간 자동으로 연결되고,
이 기기에 쌓인 메모가 자동으로 올라갑니다. 비어 있는 DB면 기본 데이터를 한 번만 채워 넣습니다.

### 로그인 · 규칙 잠그기

Firebase 콘솔 → Authentication에서 이메일/비밀번호 로그인을 켜고 계정(대표님·양파·오이)을 만든 뒤,
화면 위 **🔑 로그인** 버튼으로 그 계정으로 로그인합니다. 로그인 세션은 브라우저 `localStorage`(`selsel.auth`)에 저장되고,
토큰이 만료되기 전에 자동으로 갱신됩니다. 모든 DB 요청에는 `?auth=<idToken>`이 붙습니다.

Firebase 콘솔 → Realtime Database → **규칙** 탭:

```json
{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null"
  }
}
```

> ⚠️ 이렇게 잠그면 로그인한 계정만 읽고 쓸 수 있어요. 같은 내용이 `firebase-rules.json`에 있어요.
> 미니앱(`mini-apps/selsel-office/`)의 백엔드 프록시와 15분 감시 스크립트는 아직 인증 없이 요청하므로,
> 규칙을 잠그기 전에 토큰을 붙이도록 고쳐야 해요.

## 뮤즈(AI)에게 붙여넣는 문장

화면 오른쪽 위 **🔗 AI 연동** 버튼에 그대로 들어 있어요. 복사해서 AI에게 붙여넣으면 됩니다.

| 하는 일 | 요청 |
| --- | --- |
| 새 보고 올리기 | `POST /messages.json` `{"author":"뮤즈","text":"...","at":<밀리초>}` |
| 보고 읽기 | `GET /messages.json` |
| 내 상태 바꾸기 | `PUT /agents/muse.json` `{"name":"뮤즈","status":"일하는 중","note":"..."}` |
| 일 추가하기 | `PUT /tasks/<id>.json` `{"team":"store","title":"...","owner":"뮤즈","status":"진행 중","assigned":"2026-12-16"}` |
| 실시간 받기 | `GET /messages.json` + `Accept: text/event-stream` |

규칙이 잠긴 뒤에는 모든 주소 끝에 `?auth=<idToken>`을 붙여야 합니다(로그인: `accounts:signInWithPassword`, 갱신: `securetoken.googleapis.com/v1/token`).

## 파일

```
index.html            화면 뼈대 (+ 로그인 모달)
assets/styles.css     파스텔 글래스모피즘 스타일 (모바일/PC 반응형)
assets/data.js        내용 + 기본 시드 데이터 · 연동 안내 문구 · Firebase 설정
assets/app.js         렌더링 · Firebase Auth/REST/SSE · 로컬 저장
firebase-rules.json   추천(로그인 필요) 규칙 예시
.nojekyll             GitHub Pages가 파일을 그대로 올리게
```

## 내용 고치기

- 가격·마감일·기획안: `assets/data.js`의 `STORE` · `FINANCE`
- 퀴즈 응모 목록: `assets/data.js`의 `EVENTS`
- 할 일/체크리스트: `assets/data.js`의 `TASKS` (대표 담당이면 대표실 체크리스트에 나옴)
- 첫 화면 메모: `assets/data.js`의 `SEED_MESSAGES`

수정하고 `main` 브랜치에 푸시하면 1분 안에 화면에 반영됩니다. (공개는 `gh-pages` 브랜치 — 위 '고칠 때' 참고)

## 로컬에서 보기

`index.html`을 그냥 열어도 되지만, `file://`에서는 Firebase 요청이 막힐 수 있어요.
폴더에서 `python3 -m http.server 8000` 을 띄우고 http://localhost:8000 으로 보면 정확합니다.
