# 아이폰 Safari 로그인 오류(`missing initial state`) 원인과 해결

작성 2026-12-01 · 대상: `qr.imkurtkim.com` / `imkurtkim.com` (Firebase Hosting + Firebase Auth 구글 로그인)

## 1. 증상
- 아이폰 Safari에서 `https://qr.imkurtkim.com` 접속 후 「Google 계정으로 로그인」을 누르면
  로그인이 끝나지 않고 콘솔에 아래 오류가 남음.

```
missing initial state ... storage-partitioned browser environment
```

## 2. 원인 (두 가지가 겹친 문제)
1. **authDomain이 우리 도메인이 아니었음**
   `firebaseConfig.authDomain`이 `qr-attendance-kurt.firebaseapp.com`으로 고정되어 있었다.
   사파리는 로그인 처리를 그 도메인(=다른 사이트)의 저장소에서 하는데,
   iOS Safari의 ITP(사이트 간 추적 방지)는 이런 **서드파티 저장소를 파티션으로 분리**한다.
2. **그래서 리디렉션 상태를 잃어버림**
   `signInWithRedirect`는 "지금 로그인 중"이라는 상태(initial state)를 저장해 두고,
   구글 로그인에서 돌아온 뒤 그 값을 읽어 검증한다. 저장소가 분리되면 복귀 시 값을 못 읽어
   `missing initial state`로 로그인이 취소된다. (데스크톱 크롬에서는 재현되지 않음)

## 3. 해결
### 3-1. 코드: authDomain을 접속한 호스트로 동적 지정 (`public/index.html`)
```js
const SAME_ORIGIN_AUTH_HOSTS = ["qr.imkurtkim.com", "imkurtkim.com"];
const useSameOriginAuthDomain = SAME_ORIGIN_AUTH_HOSTS.indexOf(location.hostname) !== -1;

const firebaseConfig = {
  apiKey: "...",
  authDomain: useSameOriginAuthDomain ? location.hostname : "qr-attendance-kurt.firebaseapp.com",
  ...
};
```
→ 우리 도메인에서 로그인하면 인증 처리도 같은 도메인(`https://qr.imkurtkim.com/__/auth/handler`)에서
일어나므로 **퍼스트파티 저장소**를 쓰게 되고, 상태가 사라지지 않는다.

### 3-2. Firebase Auth «승인된 도메인»
Authentication → 설정 → 승인된 도메인에 `imkurtkim.com`, `qr.imkurtkim.com`이 **Custom**으로 등록되어 있어야 한다.

### 3-3. Google Cloud OAuth 클라이언트 «승인된 리디렉션 URI»
`Web client (auto created by Google Service)` 클라이언트에 아래 두 줄을 추가해야 한다.
(없으면 구글 로그인 화면에서 `redirect_uri_mismatch`로 막힌다.)
```
https://qr.imkurtkim.com/__/auth/handler
https://imkurtkim.com/__/auth/handler
```
같은 화면의 «승인된 JavaScript 원본»에도 `https://qr.imkurtkim.com`, `https://imkurtkim.com`을 넣어 두면 안전하다.
※ 설정 반영에 몇 분~몇 시간 걸릴 수 있다는 안내가 뜬다.

### 3-4. 로그인 실패를 화면에 보여 주기 (`getRedirectResult`)
`getRedirectResult(auth)`를 호출하고, 실패 시 원인별 한국어 안내를 `#login-error` 박스에 표시하도록 했다.
- `missing initial state` → "로그인 정보를 이어받지 못했습니다. 한 번 더 눌러 주세요 (+ 사파리 사이트 간 추적 방지 끄기 안내)"
- `auth/web-storage-unsupported` → 시크릿 모드 안내
- `auth/unauthorized-domain` → 승인 도메인 누락 안내
- `auth/network-request-failed` → 네트워크 안내
- 카카오톡 등 **인앱 브라우저**로 열린 경우 → "Safari로 열기" 안내 (구글은 인앱 브라우저 로그인을 차단)

팝업 로그인은 클릭 이벤트 안에서 **동기적으로** 호출해 팝업 차단을 최소화하고,
차단·미지원(`auth/popup-blocked`, `auth/operation-not-supported-in-this-environment`,
`auth/internal-error` 등)일 때만 `signInWithRedirect`로 자동 전환한다.

## 4. 검증 (2026-12-01)
| 항목 | 결과 |
|---|---|
| `https://qr.imkurtkim.com/` | 200, 배포본 md5 = 레포 `public/index.html`과 동일 |
| `https://imkurtkim.com/`, `https://qr-attendance-kurt.web.app/` | 위와 동일 (같은 파일) |
| `curl -sI https://qr.imkurtkim.com/__/auth/handler` | 200 (`text/html`), 본문은 Firebase 인증 핸들러(우리 앱 아님) |
| `https://imkurtkim.com/__/auth/handler` | 200 |
| 실제 구글 로그인(커스텀 도메인, 팝업) | 관리자 화면(⚙️ 최고 관리자, 오늘 QR) 정상 표시 → OAuth 리디렉션 URI 인증 통과 확인 |
| OAuth 클라이언트 저장값 | 리디렉션 URI 3개(파이어베이스 기본 + 커스텀 2개), JS 원본 5개 확인 |
| iPhone Safari 실기기 재현 테스트 | **미실시** (직접 확인 필요) |

## 5. 강의용 체크포인트
- [ ] 커스텀 도메인을 붙였다면 `authDomain`도 커스텀 도메인인지 (파이어베이스 기본값 그대로면 iOS에서 터짐)
- [ ] Firebase 승인된 도메인 + OAuth 리디렉션 URI 두 곳을 **모두** 등록했는지
- [ ] `/__/auth/handler`가 우리 앱(index.html rewrite)이 아니라 인증 핸들러를 서빙하는지
- [ ] 팝업 실패 시 리디렉션 폴백이 있는지, 복귀 후 `getRedirectResult`로 오류를 사용자에게 보여 주는지
- [ ] 인앱 브라우저(카톡·인스타) 진입은 구글이 원천 차단한다는 점 → "Safari로 열기" 안내
- [ ] 테스트는 **반드시 아이폰 Safari 실기기**로 (크롬 데스크톱은 통과해도 아이폰에서 실패)
