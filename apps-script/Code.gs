/**
 * QR 근태관리 시스템 - Google Sheets 수신 웹앱 (Apps Script)
 *
 * 스프레드시트: QR Attendance kurt_sheet
 *   ID: 1ophDpZ_4wLerE6se9e6EY17yUgRYzFcHFmnpCEGNXcQ
 *   탭: 전체누적기록
 *   컬럼: 날짜 | 요일 | 식별고유값 | 이름 | 권한/역할 | 로그인시간(출근) | 로그아웃시간 | 근무형태 | 상태 | 근무분 | 이메일
 *
 * 프론트엔드(public/index.html)가 출근/퇴근 성공 시 아래 JSON을 POST 로 보낸다.
 *   { action: "checkIn"|"checkOut", dateKey, weekday, uid, name, role, email,
 *     checkInTime, checkOutTime, workMinutes, status }
 *
 * 배포: 배포 > 새 배포 > 유형 "웹 앱"
 *   - 설명: QR attendance webhook
 *   - 다음 사용자로 실행: 나(me)
 *   - 액세스 권한: 모든 사용자
 */

var SHEET_ID = '1ophDpZ_4wLerE6se9e6EY17yUgRYzFcHFmnpCEGNXcQ';
var SHEET_NAME = '전체누적기록';
var HEADERS = ['날짜', '요일', '식별고유값', '이름', '권한/역할', '로그인시간(출근)', '로그아웃시간', '근무형태', '상태', '근무분', '이메일'];

function doGet() {
  return json_({ ok: true, message: 'QR attendance webhook is running', time: new Date().toISOString() });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    if (!e || !e.postData || !e.postData.contents) throw new Error('no payload');
    var data = JSON.parse(e.postData.contents);
    var sheet = getSheet_();

    var action = String(data.action || data.type || '').trim();
    if (action === 'checkOut' || action === '퇴근') {
      upsertCheckOut_(sheet, data);
    } else {
      appendCheckIn_(sheet, data);
    }
    return json_({ ok: true, action: action, dateKey: data.dateKey || '' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  var firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  var hasHeader = String(firstRow[0] || '').trim() !== '';
  if (!hasHeader) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function appendCheckIn_(sheet, d) {
  var row = sheet.getLastRow() + 1;
  sheet.getRange(row, 1).setNumberFormat('@').setValue(String(d.dateKey || ''));
  sheet.getRange(row, 2).setValue(String(d.weekday || ''));
  sheet.getRange(row, 3).setValue(String(d.uid || ''));
  sheet.getRange(row, 4).setValue(String(d.name || ''));
  sheet.getRange(row, 5).setValue(String(d.role || ''));
  sheet.getRange(row, 6).setNumberFormat('@').setValue(String(d.checkInTime || ''));
  sheet.getRange(row, 7).setNumberFormat('@').setValue('');
  sheet.getRange(row, 8).setValue('정상');
  sheet.getRange(row, 9).setValue('출근');
  sheet.getRange(row, 10).setValue('');
  sheet.getRange(row, 11).setValue(String(d.email || ''));
}

function upsertCheckOut_(sheet, d) {
  var lastRow = sheet.getLastRow();
  var targetRow = -1;
  var fallbackRow = -1;

  if (lastRow >= 2) {
    var values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    var wantDate = String(d.dateKey || '');
    var wantEmail = String(d.email || '').trim();
    var wantUid = String(d.uid || '').trim();

    for (var i = values.length - 1; i >= 0; i--) {
      var rowDate = normalizeDate_(values[i][0]);
      if (rowDate !== wantDate) continue;

      var rowEmail = String(values[i][10] || '').trim();
      var rowUid = String(values[i][2] || '').trim();
      var sameParson = (wantEmail && rowEmail && rowEmail === wantEmail) || (wantUid && rowUid && rowUid === wantUid);
      if (!sameParson) continue;

      var rowNum = i + 2;
      if (!String(values[i][6] || '').trim() && targetRow === -1) { targetRow = rowNum; }
      if (fallbackRow === -1) { fallbackRow = rowNum; }
    }
  }

  var workMinutes = (d.workMinutes === '' || d.workMinutes === null || d.workMinutes === undefined)
    ? ''
    : Number(d.workMinutes);

  if (targetRow !== -1 || fallbackRow !== -1) {
    var row = (targetRow !== -1) ? targetRow : fallbackRow;
    sheet.getRange(row, 7).setNumberFormat('@').setValue(String(d.checkOutTime || ''));
    sheet.getRange(row, 9).setValue('퇴근완료');
    sheet.getRange(row, 10).setValue(workMinutes);
    return;
  }

  // 짝이 되는 출근 행이 없으면 퇴근만 따로 기록한다.
  var newRow = sheet.getLastRow() + 1;
  sheet.getRange(newRow, 1).setNumberFormat('@').setValue(String(d.dateKey || ''));
  sheet.getRange(newRow, 2).setValue(String(d.weekday || ''));
  sheet.getRange(newRow, 3).setValue(String(d.uid || ''));
  sheet.getRange(newRow, 4).setValue(String(d.name || ''));
  sheet.getRange(newRow, 5).setValue(String(d.role || ''));
  sheet.getRange(newRow, 6).setNumberFormat('@').setValue(String(d.checkInTime || ''));
  sheet.getRange(newRow, 7).setNumberFormat('@').setValue(String(d.checkOutTime || ''));
  sheet.getRange(newRow, 8).setValue('정상');
  sheet.getRange(newRow, 9).setValue('퇴근완료');
  sheet.getRange(newRow, 10).setValue(workMinutes);
  sheet.getRange(newRow, 11).setValue(String(d.email || ''));
}

function normalizeDate_(value) {
  if (!value) return '';
  if (Object.prototype.toString.call(value) === '[object Date]') {
    return Utilities.formatDate(value, 'Asia/Seoul', 'yyyy-MM-dd');
  }
  return String(value).trim();
}
