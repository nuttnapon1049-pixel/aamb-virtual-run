window.AAMB = window.AAMB || {};

(function (ns) {
  const STORAGE_KEY = 'aamb_virtual_run_db_v1';
  const SESSION_KEY = 'aamb_virtual_run_session_v1';
  const ADMIN_PIN = 'admin22022';

  function buildSeedData() {
    const u = ns.utils;
    const runners = [
      {
        id: 'runr_001',
        bib: 'AAMB-001',
        name: 'กิตติพงศ์ ใจดี',
        phone: '0812345678',
        team: 'Team Cardio',
        goalKm: 42.195,
        age: 31,
        weightKg: 66,
        heightCm: 173,
        createdAt: '2026-11-01T08:00:00Z',
        healthHistory: [
          {
            id: 'hlth_seed_1a',
            recordedAt: '2026-11-01T08:00:00Z',
            age: 31,
            weightKg: 69.5,
            heightCm: 173,
            bmi: 23.2,
            bmiStatus: 'น้ำหนักเกิน',
            editedBy: 'runner',
            note: 'ลงทะเบียนเริ่มต้น'
          },
          {
            id: 'hlth_seed_1b',
            recordedAt: '2026-11-15T09:30:00Z',
            age: 31,
            weightKg: 67.8,
            heightCm: 173,
            bmi: 22.7,
            bmiStatus: 'ปกติ',
            editedBy: 'runner',
            note: 'แก้ไขข้อมูลสุขภาพ'
          },
          {
            id: 'hlth_seed_1c',
            recordedAt: '2026-11-25T18:10:00Z',
            age: 31,
            weightKg: 66,
            heightCm: 173,
            bmi: 22.1,
            bmiStatus: 'ปกติ',
            editedBy: 'runner',
            note: 'แก้ไขข้อมูลสุขภาพ'
          }
        ]
      },
      {
        id: 'runr_002',
        bib: 'AAMB-002',
        name: 'ณัฐธิดา สุขสันต์',
        phone: '0898765432',
        team: 'Team Wellness',
        goalKm: 21.1,
        age: 27,
        weightKg: 53,
        heightCm: 162,
        createdAt: '2026-11-02T09:15:00Z'
      },
      {
        id: 'runr_003',
        bib: 'AAMB-003',
        name: 'ธนากร พลังบวก',
        phone: '0855551111',
        team: 'Team Alpha',
        goalKm: 100,
        age: 35,
        weightKg: 76,
        heightCm: 175,
        createdAt: '2026-11-03T10:30:00Z'
      },
      {
        id: 'runr_004',
        bib: 'AAMB-004',
        name: 'ปิยะนุช รักษ์สุขภาพ',
        phone: '0822223333',
        team: 'Team Wellness',
        goalKm: 10,
        age: 29,
        weightKg: 47,
        heightCm: 161,
        createdAt: '2026-11-04T11:00:00Z'
      },
      {
        id: 'runr_005',
        bib: 'AAMB-005',
        name: 'ศุภชัย วิ่งสู้ฟัด',
        phone: '0867778888',
        team: 'Team Alpha',
        goalKm: 42.195,
        age: 40,
        weightKg: 84,
        heightCm: 172,
        createdAt: '2026-11-05T07:45:00Z'
      }
    ];

    const runs = [
      {
        id: 'run_101',
        runnerId: 'runr_001',
        date: '2026-11-18',
        route: 'สวนลุมพินี 4 รอบ',
        distanceKm: 10.2,
        durationSeconds: 3420,
        calories: u.calcCalories(10.2, 3420, 66),
        imageUrl: u.createSvgPlaceholder('10.20 KM', '57:00 | Pace 5:35 /km'),
        notes: 'อากาศดีมากช่วงเช้า',
        status: 'approved',
        rejectReason: '',
        createdAt: '2026-11-18T07:10:00Z'
      },
      {
        id: 'run_102',
        runnerId: 'runr_001',
        date: '2026-11-22',
        route: 'สวนเบญจกิติ',
        distanceKm: 5.3,
        durationSeconds: 1710,
        calories: u.calcCalories(5.3, 1710, 66),
        imageUrl: u.createSvgPlaceholder('5.30 KM', '28:30 | Pace 5:23 /km'),
        notes: 'วิ่งซ้อม Tempo เบาๆ',
        status: 'approved',
        rejectReason: '',
        createdAt: '2026-11-22T17:45:00Z'
      },
      {
        id: 'run_103',
        runnerId: 'runr_001',
        date: '2026-11-25',
        route: 'ลู่วิ่งฟิตเนส',
        distanceKm: 4.5,
        durationSeconds: 1500,
        calories: u.calcCalories(4.5, 1500, 66),
        imageUrl: u.createSvgPlaceholder('4.50 KM', '25:00 | Pace 5:33 /km'),
        notes: 'รอแอดมินตรวจสอบ',
        status: 'pending',
        rejectReason: '',
        createdAt: '2026-11-25T19:00:00Z'
      },
      {
        id: 'run_201',
        runnerId: 'runr_002',
        date: '2026-11-19',
        route: 'สวนรถไฟ (วชิรเบญจทัศ)',
        distanceKm: 12.5,
        durationSeconds: 4650,
        calories: u.calcCalories(12.5, 4650, 53),
        imageUrl: u.createSvgPlaceholder('12.50 KM', '1:17:30 | Pace 6:12 /km'),
        notes: 'Long run สุดสัปดาห์',
        status: 'approved',
        rejectReason: '',
        createdAt: '2026-11-19T08:00:00Z'
      },
      {
        id: 'run_202',
        runnerId: 'runr_002',
        date: '2026-11-24',
        route: 'รอบหมู่บ้าน',
        distanceKm: 6.0,
        durationSeconds: 2220,
        calories: u.calcCalories(6.0, 2220, 53),
        imageUrl: u.createSvgPlaceholder('6.00 KM', '37:00 | Pace 6:10 /km'),
        notes: '',
        status: 'pending',
        rejectReason: '',
        createdAt: '2026-11-24T18:20:00Z'
      },
      {
        id: 'run_301',
        runnerId: 'runr_003',
        date: '2026-11-15',
        route: 'สนามกีฬาแห่งชาติ',
        distanceKm: 25.0,
        durationSeconds: 8750,
        calories: u.calcCalories(25.0, 8750, 76),
        imageUrl: u.createSvgPlaceholder('25.00 KM', '2:25:50 | Pace 5:50 /km'),
        notes: 'ซ้อมระยะไกล',
        status: 'approved',
        rejectReason: '',
        createdAt: '2026-11-15T06:30:00Z'
      },
      {
        id: 'run_302',
        runnerId: 'runr_003',
        date: '2026-11-21',
        route: 'พุทธมณฑล',
        distanceKm: 21.2,
        durationSeconds: 7420,
        calories: u.calcCalories(21.2, 7420, 76),
        imageUrl: u.createSvgPlaceholder('21.20 KM', '2:03:40 | Pace 5:50 /km'),
        notes: 'ผ่านระยะ Full Marathon สะสมแล้ว',
        status: 'approved',
        rejectReason: '',
        createdAt: '2026-11-21T07:00:00Z'
      },
      {
        id: 'run_401',
        runnerId: 'runr_004',
        activityType: 'walk',
        date: '2026-11-20',
        route: 'สวนหลวง ร.9',
        distanceKm: 7.4,
        durationSeconds: 3060,
        calories: u.calcCalories(7.4, 3060, 47, 'walk'),
        imageUrl: u.createSvgPlaceholder('7.40 KM', '51:00 | Pace 6:53 /km'),
        notes: 'เดินออกกำลังกายสบายๆ',
        status: 'approved',
        rejectReason: '',
        createdAt: '2026-11-20T17:30:00Z'
      },
      {
        id: 'run_501',
        runnerId: 'runr_005',
        date: '2026-11-23',
        route: 'ถนนเลียบด่วน',
        distanceKm: 10.0,
        durationSeconds: 1200,
        calories: u.calcCalories(10.0, 1200, 84),
        imageUrl: u.createSvgPlaceholder('10.00 KM', '20:00 | Pace 2:00 /km (!?)'),
        notes: 'ลืมปิดนาฬิกาตอนขี่มอเตอร์ไซค์หรือเปล่า?',
        status: 'pending',
        rejectReason: '',
        createdAt: '2026-11-23T18:50:00Z'
      },
      {
        id: 'run_502',
        runnerId: 'runr_005',
        date: '2026-11-17',
        route: 'สวนสาธารณะใกล้บ้าน',
        distanceKm: 5.0,
        durationSeconds: 2100,
        calories: u.calcCalories(5.0, 2100, 84),
        imageUrl: u.createSvgPlaceholder('5.00 KM', '35:00 | Pace 7:00 /km'),
        notes: 'ภาพถ่ายไม่เห็นระยะทาง',
        status: 'rejected',
        rejectReason: 'ภาพหลักฐานไม่เห็นตัวเลขระยะทางและเวลา กรุณาส่งใหม่อีกครั้ง',
        createdAt: '2026-11-17T18:10:00Z'
      }
    ];

    return {
      runners,
      runs,
      settings: {
        eventName: 'AAMB Virtual Run & Health Challenge',
        appsScriptUrl: ''
      }
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = buildSeedData();
        saveDB(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      return {
        runners: Array.isArray(parsed.runners) ? parsed.runners : [],
        runs: Array.isArray(parsed.runs) ? parsed.runs : [],
        settings: Object.assign({ eventName: 'AAMB Virtual Run & Health Challenge', appsScriptUrl: '' }, parsed.settings || {})
      };
    } catch (err) {
      console.error('Failed to load DB:', err);
      const seed = buildSeedData();
      saveDB(seed);
      return seed;
    }
  }

  function saveDB(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return { role: null, runnerId: null };
      return JSON.parse(raw);
    } catch {
      return { role: null, runnerId: null };
    }
  }

  function saveSession(session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function nextBib(runners) {
    let maxNum = 0;
    runners.forEach((r) => {
      const m = String(r.bib || '').match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    });
    return `AAMB-${String(maxNum + 1).padStart(3, '0')}`;
  }

  function genId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function resetToSampleData() {
    const seed = buildSeedData();
    saveDB(seed);
    return seed;
  }

  function clearAllData() {
    const empty = {
      runners: [],
      runs: [],
      settings: { eventName: 'AAMB Virtual Run & Health Challenge', appsScriptUrl: '' }
    };
    saveDB(empty);
    clearSession();
    return empty;
  }

  const APPS_SCRIPT_CODE = `// ========================================================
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
}`;

  async function detectLocalServer() {
    if (window.location.protocol === 'file:') return false;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1400);
      const resp = await fetch('/api/ping', { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) return false;
      const data = await resp.json();
      return !!(data && data.ok && data.mode === 'local-server');
    } catch {
      return false;
    }
  }

  function getApiParamFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get('api') || params.get('sync') || '').trim();
    } catch {
      return '';
    }
  }

  function buildRunnerInviteUrl(appsScriptUrl) {
    if (!appsScriptUrl) return '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('api', appsScriptUrl.trim());
      return url.toString();
    } catch {
      return '';
    }
  }

  function mergeIncomingData(db, incoming) {
    const runners = [...db.runners];
    const runs = [...db.runs];
    const incRunners = Array.isArray(incoming.runners)
      ? incoming.runners
      : (incoming.runner ? [incoming.runner] : []);
    const incRuns = Array.isArray(incoming.runs) ? incoming.runs : [];

    let addedRunners = 0;
    let addedRuns = 0;

    incRunners.forEach((r) => {
      if (!r || !r.id) return;
      const exists = runners.find((x) => x.id === r.id || (r.phone && x.phone === r.phone));
      if (!exists) {
        runners.push(r);
        addedRunners += 1;
      }
    });

    const runIds = new Set(runs.map((x) => x.id));
    incRuns.forEach((rn) => {
      if (!rn || !rn.id) return;
      if (!runIds.has(rn.id)) {
        runs.push(rn);
        runIds.add(rn.id);
        addedRuns += 1;
      }
    });

    return {
      db: {
        ...db,
        runners,
        runs
      },
      addedRunners,
      addedRuns
    };
  }

  ns.storage = {
    ADMIN_PIN,
    loadDB,
    saveDB,
    loadSession,
    saveSession,
    clearSession,
    nextBib,
    genId,
    resetToSampleData,
    clearAllData,
    detectLocalServer,
    getApiParamFromUrl,
    buildRunnerInviteUrl,
    mergeIncomingData,
    APPS_SCRIPT_CODE
  };
})(window.AAMB);
