# Firestore 보안 규칙 제안 (현재 적용하지 않음)

현재 프로젝트 `qr-attendance-kurt`의 Firestore 규칙은 아래처럼 **모두 공개** 상태입니다 (2026-12-01 확인).

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

이 상태에서는 로그인하지 않은 사람도 `users`(이름·이메일·role)와 `attendance`(출근·퇴근 시각) 를 읽고 고칠 수 있습니다.
아래 규칙은 앱을 그대로 동작시키면서 그 구멍을 막는 **제안**입니다. 적용은 Firebase Console > Firestore > 규칙에서 직접 하거나
`firebase deploy --only firestore:rules` 로 배포하세요. (적용 전 규칙 플레이그라운드에서 확인 권장)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // 사용자 문서: 로그인한 사용자만 읽기, 본인 문서만 만들고 수정(role 변경 금지)
    match /users/{userId} {
      allow read: if request.auth != null;
      allow create: if request.auth.uid == userId;
      allow update: if request.auth.uid == userId
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['role']);
      allow delete: if false;
    }

    // 근태 기록: 로그인한 사용자만 읽기, 본인 uid 로만 새 기록 생성, 수정/삭제는 금지
    match /attendance/{docId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null
        && request.resource.data.uid == request.auth.uid;
      allow update, delete: if false;
    }
  }
}
```

앱 요구사항과의 관계:
- 직원 스캔은 `where("uid","==",본인 uid)` 조회 + 본인 uid 문서 생성만 하므로 위 규칙으로 동작합니다.
- 관리자 QR 화면은 `users` 문서 읽기만 하므로 영향 없습니다.
- 앱에서 근태 기록을 수정·삭제하는 기능은 없습니다(관리자 수정은 콘솔/시트에서).
