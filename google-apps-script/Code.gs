// ========================================================
// AAMB Virtual Run & Health Challenge - Google Apps Script
// วิธีใช้งาน:
// 1. สร้าง Google Sheet ใหม่ -> เมนู Extensions -> Apps Script
// 2. วางโค้ดนี้แทนที่ทั้งหมด แล้วกด Save
// 3. กด Deploy -> New deployment -> เลือก Type: Web app
// 4. Execute as: Me | Who has access: Anyone
// 5. คัดลอก Web App URL มาวางในหน้า "รายงาน / Sheets" ของแอป
// ========================================================

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (payload.runners && Array.isArray(payload.runners)) {
      writeSheet_(ss, 'Runners_Health', [
        'Rank', 'BIB', 'Name', 'Phone', 'Team', 'Goal_km',
        'Approved_Distance_km', 'Pending_Distance_km', 'Total_Runs',
        'Total_Time', 'Avg_Pace', 'Total_Calories',
        'Age', 'Weight_kg', 'Height_cm', 'BMI', 'BMI_Status', 'Highest_Medal'
      ], payload.runners);
    }

    if (payload.runs && Array.isArray(payload.runs)) {
      writeSheet_(ss, 'Run_History', [
        'Run_ID', 'BIB', 'Runner_Name', 'Team', 'Activity_Type', 'Date', 'Route',
        'Distance_km', 'Duration', 'Pace', 'Calories', 'Status', 'Reject_Reason', 'Notes'
      ], payload.runs);
    }

    if (payload.rawDb) {
      writeRawDb_(ss, payload.rawDb);
    }

    return jsonResponse_({
      ok: true,
      syncedAt: new Date().toISOString(),
      runnersCount: (payload.runners || []).length,
      runsCount: (payload.runs || []).length
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function doGet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('_RawDB');
    if (!sheet) {
      return jsonResponse_({ ok: false, error: 'ยังไม่มีข้อมูล _RawDB ใน Sheet กรุณากด Sync ขึ้นก่อน' });
    }
    var rawJson = sheet.getRange('A1').getValue();
    return jsonResponse_({ ok: true, rawDb: JSON.parse(rawJson) });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function writeSheet_(ss, name, headers, rows) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  sheet.clearContents();
  var values = [headers].concat(rows);
  sheet.getRange(1, 1, values.length, headers.length).setValues(values);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0f172a').setFontColor('#ffffff');
  sheet.setFrozenRows(1);
}

function writeRawDb_(ss, rawDb) {
  var sheet = ss.getSheetByName('_RawDB') || ss.insertSheet('_RawDB');
  sheet.clearContents();
  sheet.getRange('A1').setValue(JSON.stringify(rawDb));
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
