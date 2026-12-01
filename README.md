# 맘스터치 왕십리점 QR 근태관리 시스템

Firebase Hosting(https://imkurtkim.com , https://qr.imkurtkim.com)에서 서비스되는 QR 출퇴근 근태관리 웹앱입니다.

## 구성
- `public/index.html` — 프론트엔드 전체 (Firebase Auth 구글 로그인, Firestore `attendance` 저장, 월간 고정 QR 생성/인쇄용 PNG 저장/스캔, Google Sheets 전송)
- `apps-script/Code.gs` — Google Sheets(`QR Attendance kurt_sheet` / `전체누적기록`) 수신용 Apps Script 웹앱
- `firebase.json`, `.firebaserc` — Firebase Hosting 설정 (project: `qr-attendance-kurt`)
- `.github/workflows/firebase-hosting-merge.yml` — main 브랜치 push 시 Firebase Hosting 자동 배포 (secrets.FIREBASE_SERVICE_ACCOUNT 필요)

## 동작 규칙 (KST 기준)
1. 관리자 화면의 QR = `https://qr.imkurtkim.com/?scan=ATTENDANCE_VALID:qr-attendance-kurt:YYYY-MM` — **월간 고정 QR**(KST 기준 그 달 내내 같은 QR, 달이 바뀔 때만 자동 갱신). 관리자 화면의 「🖨️ 인쇄용 QR 이미지 저장」 버튼으로 흰 여백 포함 PNG(`qr-YYYY-MM.png`)를 받아 인쇄·거치한다.
1-1. 검증은 3번째 값이 이번 달(`YYYY-MM`)이면 통과, 기존 일일 QR(`YYYY-MM-DD`)은 **오늘 날짜일 때만** 통과(하위 호환). 그 밖(지난 달·다른 날짜)은 만료 안내와 함께 거부.
2. 직원은 폰 기본 카메라로 매장 QR을 찍어 들어오면(`?scan=` 자동 처리) 로그인·실명 등록 직후 바로 출퇴근이 처리됨. 앱 안의 웹 카메라 버튼은 「카메라 직접 열기(대체용)」 링크로만 남김
3. 직원 화면 상단에 오늘 상태 카드 표시 — 미출근 / 출근 완료(시각) / 근무 완료(출근·퇴근·총 N분)
4. 하루 기준(KST) 첫 스캔 = 출근, 5분 이내 재스캔 = 무시, 5분 이후 재스캔 = 퇴근(근무분 계산), 이후 = 완료 안내
5. 출근/퇴근 성공 시 Apps Script 웹앱으로 POST → `전체누적기록` 탭에 실시간 기록

## 로그인 (아이폰 Safari)
- `public/index.html`은 접속 호스트가 `qr.imkurtkim.com`·`imkurtkim.com`이면 `authDomain`도 같은 호스트로 지정합니다. iOS Safari의 저장소 분리 때문에 파이어베이스 기본 도메인을 그대로 쓰면 `missing initial state` 오류가 납니다.
- 위 커스텀 도메인의 `/__/auth/handler`가 구글 OAuth 리디렉션 URI로 등록되어 있어야 합니다.
- 자세한 원인·조치·검증 절차: [`docs/ios-safari-login-fix.md`](docs/ios-safari-login-fix.md)

## 월간 고정 QR (강의 메모)
- 일일 QR → 월간 고정 QR로 바꾼 이유, 두 방식의 비교표와 구현 체크포인트: [`docs/monthly-qr.md`](docs/monthly-qr.md)

## 배포
```bash
firebase deploy --only hosting --project qr-attendance-kurt
```

## 배포된 리소스
- Apps Script 프로젝트: `QR Attendance Webhook (kurt)` (스프레드시트에 컨테이너 바인딩, 소유 kimyongje@gmail.com)
- 웹 앱 URL: https://script.google.com/macros/s/AKfycbwbX0P22_d0orZlvAiNqzOOw7ONv89KmD2lAhxFiqQLZgKF3ytiRR6gf1RpN-4ETgFXKg/exec
  - 배포 ID: `AKfycbwbX0P22_d0orZlvAiNqzOOw7ONv89KmD2lAhxFiqQLZgKF3ytiRR6gf1RpN-4ETgFXKg`
  - 실행: kimyongje@gmail.com, 액세스: 모든 사용자
  - 코드 수정 후에는 `배포 > 배포 관리 > 수정 > 버전: 새 버전` 으로 재배포해야 반영됩니다.

## GitHub Actions 자동 배포 파일
GitHub App 권한(workflows) 제한으로 `.github/workflows/` 경로에는 push할 수 없어, 워크플로 파일을 `docs/firebase-hosting-merge.yml` 로 보관했습니다.
자동 배포를 켜려면 이 파일을 `.github/workflows/firebase-hosting-merge.yml` 로 옮겨 커밋하고, 저장소 Settings > Secrets에 `FIREBASE_SERVICE_ACCOUNT`(Firebase 서비스 계정 키 JSON)를 추가하면 됩니다.
