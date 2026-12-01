// ========================================================
// AAMB Virtual Run & Health Challenge - Central Google Apps Script
// รองรับการส่งข้อมูลจากนักวิ่งทุกคนมาเก็บที่ส่วนกลางของ Admin แบบอัตโนมัติ
// วิธีใช้งาน:
// 1. สร้าง Google Sheet ใหม่ -> เมนู Extensions -> Apps Script
// 2. วางโค้ดนี้แทนที่ทั้งหมด แล้วกด Save
// 3. กด Deploy -> New deployment -> เลือก Type: Web app
// 4. Execute as: Me | Who has access: Anyone
// 5. คัดลอก Web App URL มาวางในหน้า "รายงาน / Sheets" หรือ "ศูนย์ Admin"
// 6. กดคัดลอก "ลิงก์สำหรับแจกนักวิ่ง" เพื่อส่งให้ผู้เข้าร่วมทุกคนใช้งาน
// ========================================================

var CHUNK_SIZE = 42000;

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = payload.action || 'syncAll';

    if (action === 'upsertRunner' && payload.runner) {
      upsertRowById_(ss, '_RunnersData', payload.runner.id, JSON.stringify(payload.runner), []);
      rebuildReportsFromStore_(ss);
      return jsonResponse_({ ok: true, action: action, db: readFullDb_(ss) });
    }

    if (action === 'deleteRunner' && payload.runnerId) {
      deleteRowById_(ss, '_RunnersData', payload.runnerId);
      deleteRunsByRunnerId_(ss, payload.runnerId);
      rebuildReportsFromStore_(ss);
      return jsonResponse_({ ok: true, action: action, db: readFullDb_(ss) });
    }

    if (action === 'upsertRun' && payload.run) {
      var runCopy = JSON.parse(JSON.stringify(payload.run));
      var img = runCopy.imageUrl || '';
      var chunks = splitString_(img, CHUNK_SIZE, 4);
      runCopy.imageUrl = img.length > CHUNK_SIZE ? '__CHUNKED__' : img;
      upsertRowById_(ss, '_RunsData', runCopy.id, JSON.stringify(runCopy), chunks);
      rebuildReportsFromStore_(ss);
      return jsonResponse_({ ok: true, action: action, db: readFullDb_(ss) });
    }

    if (action === 'deleteRun' && payload.runId) {
      deleteRowById_(ss, '_RunsData', payload.runId);
      rebuildReportsFromStore_(ss);
      return jsonResponse_({ ok: true, action: action, db: readFullDb_(ss) });
    }

    if (action === 'replaceAll' && payload.db) {
      writeFullStore_(ss, payload.db);
      if (payload.runners && payload.runs) {
        writeSheet_(ss, 'Runners_Health', getRunnerHeaders_(), payload.runners);
        writeSheet_(ss, 'Run_History', getRunHeaders_(), payload.runs);
        if (payload.healthHistory) {
          writeSheet_(ss, 'Health_History', getHealthHeaders_(), payload.healthHistory);
        }
      } else {
        rebuildReportsFromStore_(ss);
      }
      return jsonResponse_({ ok: true, action: action, db: readFullDb_(ss) });
    }

    // Legacy / manual syncAll
    if (payload.rawDb) {
      writeFullStore_(ss, payload.rawDb);
    }
    if (payload.runners && Array.isArray(payload.runners)) {
      writeSheet_(ss, 'Runners_Health', getRunnerHeaders_(), payload.runners);
    }
    if (payload.runs && Array.isArray(payload.runs)) {
      writeSheet_(ss, 'Run_History', getRunHeaders_(), payload.runs);
    }

    return jsonResponse_({
      ok: true,
      syncedAt: new Date().toISOString(),
      runnersCount: (payload.runners || []).length,
      runsCount: (payload.runs || []).length,
      db: readFullDb_(ss)
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var db = readFullDb_(ss);
    if (db.runners.length === 0 && db.runs.length === 0) {
      var legacySheet = ss.getSheetByName('_RawDB');
      if (legacySheet) {
        var legacyRaw = legacySheet.getRange('A1').getValue();
        if (legacyRaw) {
          var parsedLegacy = JSON.parse(legacyRaw);
          return jsonResponse_({ ok: true, rawDb: parsedLegacy, db: parsedLegacy });
        }
      }
    }
    return jsonResponse_({ ok: true, db: db, rawDb: db });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function getRunnerHeaders_() {
  return [
    'Rank', 'BIB', 'Name', 'Phone', 'Team', 'Goal_km',
    'Approved_Distance_km', 'Pending_Distance_km', 'Total_Runs',
    'Total_Time', 'Avg_Pace', 'Total_Calories',
    'Age', 'Weight_kg', 'Height_cm', 'BMI', 'BMI_Status', 'Highest_Medal'
  ];
}

function getRunHeaders_() {
  return [
    'Run_ID', 'BIB', 'Runner_Name', 'Team', 'Activity_Type', 'Date', 'Route',
    'Distance_km', 'Duration', 'Pace', 'Calories', 'Status', 'Reject_Reason', 'Notes'
  ];
}

function getHealthHeaders_() {
  return [
    'BIB', 'Runner_Name', 'Team', 'Recorded_At', 'Age', 'Weight_kg',
    'Height_cm', 'BMI', 'BMI_Status', 'Weight_Change_kg', 'BMI_Change', 'Edited_By', 'Note'
  ];
}

function splitString_(str, size, maxParts) {
  var parts = [];
  for (var i = 0; i < maxParts; i++) {
    var start = i * size;
    parts.push(start < str.length ? str.slice(start, start + size) : '');
  }
  return parts;
}

function ensureStoreSheet_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(['id', 'json', 'img1', 'img2', 'img3', 'img4']);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function upsertRowById_(ss, sheetName, id, jsonStr, extraCols) {
  var sheet = ensureStoreSheet_(ss, sheetName);
  var lastRow = sheet.getLastRow();
  var rowValues = [id, jsonStr].concat(extraCols || []);
  if (lastRow >= 2) {
    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.getRange(i + 2, 1, 1, rowValues.length).setValues([rowValues]);
        return;
      }
    }
  }
  sheet.appendRow(rowValues);
}

function deleteRowById_(ss, sheetName, id) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return;
  var ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(id)) {
      sheet.deleteRow(i + 2);
    }
  }
}

function deleteRunsByRunnerId_(ss, runnerId) {
  var sheet = ss.getSheetByName('_RunsData');
  if (!sheet || sheet.getLastRow() < 2) return;
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  for (var i = rows.length - 1; i >= 0; i--) {
    try {
      var obj = JSON.parse(rows[i][1]);
      if (obj && obj.runnerId === runnerId) {
        sheet.deleteRow(i + 2);
      }
    } catch (e) {}
  }
}

function writeFullStore_(ss, db) {
  var rSheet = ensureStoreSheet_(ss, '_RunnersData');
  if (rSheet.getLastRow() >= 2) {
    rSheet.getRange(2, 1, rSheet.getLastRow() - 1, 6).clearContent();
  }
  var runners = db.runners || [];
  if (runners.length > 0) {
    var rRows = runners.map(function (r) { return [r.id, JSON.stringify(r), '', '', '', '']; });
    rSheet.getRange(2, 1, rRows.length, 6).setValues(rRows);
  }

  var runSheet = ensureStoreSheet_(ss, '_RunsData');
  if (runSheet.getLastRow() >= 2) {
    runSheet.getRange(2, 1, runSheet.getLastRow() - 1, 6).clearContent();
  }
  var runs = db.runs || [];
  if (runs.length > 0) {
    var runRows = runs.map(function (rn) {
      var copy = JSON.parse(JSON.stringify(rn));
      var img = copy.imageUrl || '';
      var chunks = splitString_(img, CHUNK_SIZE, 4);
      copy.imageUrl = img.length > CHUNK_SIZE ? '__CHUNKED__' : img;
      return [copy.id, JSON.stringify(copy)].concat(chunks);
    });
    runSheet.getRange(2, 1, runRows.length, 6).setValues(runRows);
  }
}

function readFullDb_(ss) {
  var runners = [];
  var rSheet = ss.getSheetByName('_RunnersData');
  if (rSheet && rSheet.getLastRow() >= 2) {
    var rVals = rSheet.getRange(2, 1, rSheet.getLastRow() - 1, 2).getValues();
    rVals.forEach(function (row) {
      if (row[0] && row[1]) {
        try { runners.push(JSON.parse(row[1])); } catch (e) {}
      }
    });
  }

  var runs = [];
  var runSheet = ss.getSheetByName('_RunsData');
  if (runSheet && runSheet.getLastRow() >= 2) {
    var runVals = runSheet.getRange(2, 1, runSheet.getLastRow() - 1, 6).getValues();
    runVals.forEach(function (row) {
      if (row[0] && row[1]) {
        try {
          var obj = JSON.parse(row[1]);
          if (obj.imageUrl === '__CHUNKED__') {
            obj.imageUrl = String(row[2] || '') + String(row[3] || '') + String(row[4] || '') + String(row[5] || '');
          }
          runs.push(obj);
        } catch (e) {}
      }
    });
  }

  return { runners: runners, runs: runs };
}

function rebuildReportsFromStore_(ss) {
  var db = readFullDb_(ss);
  var runnerMap = {};
  db.runners.forEach(function (r) { runnerMap[r.id] = r; });

  var statsById = {};
  db.runners.forEach(function (r) {
    statsById[r.id] = { approvedKm: 0, pendingKm: 0, approvedCount: 0, approvedSec: 0, calories: 0 };
  });

  db.runs.forEach(function (run) {
    var st = statsById[run.runnerId];
    if (!st) return;
    if (run.status === 'approved') {
      st.approvedKm += Number(run.distanceKm) || 0;
      st.approvedCount += 1;
      st.approvedSec += Number(run.durationSeconds) || 0;
      st.calories += Number(run.calories) || 0;
    } else if (run.status === 'pending') {
      st.pendingKm += Number(run.distanceKm) || 0;
    }
  });

  var ranked = db.runners.map(function (r) {
    return { r: r, st: statsById[r.id] };
  }).sort(function (a, b) {
    if (b.st.approvedKm !== a.st.approvedKm) return b.st.approvedKm - a.st.approvedKm;
    return b.st.approvedCount - a.st.approvedCount;
  });

  var runnerRows = ranked.map(function (item, idx) {
    var r = item.r;
    var s = item.st;
    var pace = (s.approvedKm > 0 && s.approvedSec > 0) ? formatPace_(s.approvedSec / s.approvedKm) : '--:--';
    var bmi = calcBmi_(r.weightKg, r.heightCm);
    return [
      idx + 1, r.bib || '', r.name || '', r.phone || '', r.team || '', Number(r.goalKm || 21.1),
      s.approvedKm.toFixed(2), s.pendingKm.toFixed(2), s.approvedCount,
      formatDuration_(s.approvedSec), pace, s.calories,
      r.age || '', r.weightKg || '', r.heightCm || '', bmi.val, bmi.status, getMedal_(s.approvedKm)
    ];
  });

  var runRows = db.runs.map(function (run) {
    var r = runnerMap[run.runnerId] || {};
    var pace = (run.distanceKm > 0 && run.durationSeconds > 0) ? formatPace_(run.durationSeconds / run.distanceKm) : '--:--';
    return [
      run.id, r.bib || '', r.name || '', r.team || '',
      run.activityType === 'walk' ? 'แข่งเดิน' : 'แข่งวิ่ง',
      run.date || '', run.route || '', Number(run.distanceKm || 0).toFixed(2),
      formatDuration_(run.durationSeconds), pace, run.calories || 0,
      run.status || '', run.rejectReason || '', run.notes || ''
    ];
  });

  var healthRows = [];
  db.runners.forEach(function (r) {
    var list = Array.isArray(r.healthHistory) ? r.healthHistory : [];
    list.sort(function (a, b) { return String(a.recordedAt || '').localeCompare(String(b.recordedAt || '')); });
    list.forEach(function (item, idx) {
      var prev = idx > 0 ? list[idx - 1] : null;
      var wDiff = prev ? (Number(item.weightKg) - Number(prev.weightKg)).toFixed(1) : '';
      var bDiff = (prev && item.bmi !== null && prev.bmi !== null) ? (Number(item.bmi) - Number(prev.bmi)).toFixed(1) : '';
      var bmiObj = calcBmi_(item.weightKg, item.heightCm);
      healthRows.push([
        r.bib || '', r.name || '', r.team || '', item.recordedAt || '',
        item.age || '', item.weightKg || '', item.heightCm || '',
        item.bmi !== undefined && item.bmi !== null ? item.bmi : bmiObj.val,
        item.bmiStatus || bmiObj.status, wDiff, bDiff,
        item.editedBy || 'runner', item.note || ''
      ]);
    });
  });

  writeSheet_(ss, 'Runners_Health', getRunnerHeaders_(), runnerRows);
  writeSheet_(ss, 'Run_History', getRunHeaders_(), runRows);
  writeSheet_(ss, 'Health_History', getHealthHeaders_(), healthRows);
}

function formatDuration_(sec) {
  sec = Math.max(0, Math.round(Number(sec) || 0));
  var h = Math.floor(sec / 3600);
  var m = Math.floor((sec % 3600) / 60);
  var s = sec % 60;
  return ('0' + h).slice(-2) + ':' + ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
}

function formatPace_(secPerKm) {
  var r = Math.round(secPerKm);
  var m = Math.floor(r / 60);
  var s = r % 60;
  return m + ':' + ('0' + s).slice(-2);
}

function calcBmi_(w, h) {
  w = Number(w); h = Number(h);
  if (!w || !h) return { val: '', status: 'ยังไม่ระบุ' };
  var bmi = w / Math.pow(h / 100, 2);
  var st = bmi < 18.5 ? 'ผอม' : bmi < 23 ? 'ปกติ' : bmi < 25 ? 'น้ำหนักเกิน' : 'อ้วน';
  return { val: bmi.toFixed(1), status: st };
}

function getMedal_(km) {
  if (km >= 100) return '100K Ultra Legend';
  if (km >= 42.195) return '42.195K Full Marathon';
  if (km >= 21.1) return '21.1K Half Marathon';
  if (km >= 10) return '10K Finisher';
  return '-';
}

function writeSheet_(ss, name, headers, rows) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  sheet.clearContents();
  var values = [headers].concat(rows);
  sheet.getRange(1, 1, values.length, headers.length).setValues(values);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0f172a').setFontColor('#ffffff');
  sheet.setFrozenRows(1);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
