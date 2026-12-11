# 아맞다 매출달력 — Firebase Hosting 배포본

`https://lazysalesman-74609.web.app` 에 올리는 정적 사이트입니다.

- `hosting/index.html` 하나짜리 앱 (외부 빌드 도구 없음)
- **이 저장소에는 매출 실데이터가 없습니다.** 로그인 전에는 로그인 화면만 보이고,
  모든 금액은 Google 로그인 후 Firestore 에서만 읽습니다.
  - 일자별 매출: `stores/{storeCode}/daily/{YYYY-MM-DD}`
  - 입금 예정: `stores/{storeCode}/meta/upcoming` (`{ upcoming: {...}, ownerUid, updatedAt }`)
- 빌드 원본: 워크스페이스 `work/build_hosting.py` (스타일은 `work/app_template.html` 에서 그대로 가져옴)

## 배포

Firebase Console → Cloud Shell:

```
git clone https://github.com/Thekurtkim/Qr
cd Qr/sales-calendar
firebase deploy --only hosting --project lazysalesman-74609
```

배포 후 주소: https://lazysalesman-74609.web.app

## 백업 JSON(app_data.json)을 올리면

앱의 **[백업 JSON 불러오기]** 는 `days` 를 `daily` 문서로, `upcoming` 을 `meta/upcoming` 문서로
함께 저장합니다. 저장 뒤 자동 재조회에서 `meta/upcoming` 을 다시 읽어 달력의 입금 예정 칸을 채웁니다.
