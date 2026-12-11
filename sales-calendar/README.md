# 아맞다 매출달력 — Firebase Hosting 배포본

`https://lazysalesman-74609.web.app` 에 올리는 정적 사이트입니다.

- `hosting/index.html` 하나짜리 앱 (외부 빌드 도구 없음)
- **이 저장소에는 매출 실데이터가 없습니다.** 로그인 전에는 로그인 화면만 보이고,
  모든 금액은 Google 로그인 후 Firestore `stores/{storeId}/daily/{YYYY-MM-DD}` 에서만 읽습니다.
- 빌드 원본: 워크스페이스 `work/build_hosting.py` (스타일은 `work/app_template.html` 에서 그대로 가져옴)

## 배포

Firebase Console → Cloud Shell:

```
git clone https://github.com/Thekurtkim/amatda-sales-calendar
cd amatda-sales-calendar
firebase deploy --only hosting --project lazysalesman-74609
```

배포 후 주소: https://lazysalesman-74609.web.app

> 이 폴더는 Firebase Hosting 배포용 패키지입니다. Cloud Shell에서
> `cd sales-calendar && firebase deploy --only hosting,firestore:rules --project lazysalesman-74609`
> 로 배포합니다.
