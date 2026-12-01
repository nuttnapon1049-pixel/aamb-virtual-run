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
        createdAt: '2026-11-01T08:00:00Z'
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
}`;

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
    APPS_SCRIPT_CODE
  };
})(window.AAMB);
