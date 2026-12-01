window.AAMB = window.AAMB || {};

(function (ns) {
  function computeLeaderboardData(db) {
    const u = ns.utils;
    const rows = db.runners.map((r) => {
      const stats = u.getRunnerStats(r, db.runs);
      const bmi = u.calcBMI(r.weightKg, r.heightCm);
      return {
        runner: r,
        stats,
        bmi
      };
    });

    rows.sort((a, b) => {
      if (b.stats.approvedKm !== a.stats.approvedKm) {
        return b.stats.approvedKm - a.stats.approvedKm;
      }
      if (b.stats.approvedCount !== a.stats.approvedCount) {
        return b.stats.approvedCount - a.stats.approvedCount;
      }
      return (a.runner.bib || '').localeCompare(b.runner.bib || '');
    });

    return rows.map((row, idx) => ({
      rank: idx + 1,
      ...row
    }));
  }

  function computeTeamStandings(leaderboardRows) {
    const teamMap = new Map();
    leaderboardRows.forEach((item) => {
      const teamName = item.runner.team || 'General';
      if (!teamMap.has(teamName)) {
        teamMap.set(teamName, {
          team: teamName,
          members: 0,
          approvedKm: 0,
          pendingKm: 0,
          totalRuns: 0,
          totalCalories: 0
        });
      }
      const t = teamMap.get(teamName);
      t.members += 1;
      t.approvedKm += item.stats.approvedKm;
      t.pendingKm += item.stats.pendingKm;
      t.totalRuns += item.stats.approvedCount;
      t.totalCalories += item.stats.totalCalories;
    });

    return Array.from(teamMap.values())
      .sort((a, b) => b.approvedKm - a.approvedKm)
      .map((t, idx) => ({
        rank: idx + 1,
        avgPerMember: t.members > 0 ? t.approvedKm / t.members : 0,
        ...t
      }));
  }

  function buildReportTables(db) {
    const u = ns.utils;
    const ranked = computeLeaderboardData(db);

    const runnerHeaders = [
      'Rank', 'BIB', 'Name', 'Phone', 'Team', 'Goal_km',
      'Approved_Distance_km', 'Pending_Distance_km', 'Total_Runs',
      'Total_Time', 'Avg_Pace', 'Total_Calories',
      'Age', 'Weight_kg', 'Height_cm', 'BMI', 'BMI_Status', 'Highest_Medal'
    ];

    const runnerRows = ranked.map((item) => {
      const r = item.runner;
      const s = item.stats;
      const b = item.bmi;
      return [
        item.rank,
        r.bib || '',
        r.name || '',
        r.phone || '',
        r.team || '',
        Number(r.goalKm || 21.1),
        s.approvedKm.toFixed(2),
        s.pendingKm.toFixed(2),
        s.approvedCount,
        u.formatDuration(s.approvedSeconds),
        u.formatPace(s.avgPaceSec),
        s.totalCalories,
        r.age || '',
        r.weightKg || '',
        r.heightCm || '',
        b.formatted === '-' ? '' : b.formatted,
        b.status,
        s.currentMedal ? s.currentMedal.title : '-'
      ];
    });

    const runnerMap = new Map(db.runners.map((r) => [r.id, r]));
    const runHeaders = [
      'Run_ID', 'BIB', 'Runner_Name', 'Team', 'Activity_Type', 'Date', 'Route',
      'Distance_km', 'Duration', 'Pace', 'Calories', 'Status', 'Reject_Reason', 'Notes'
    ];

    const runRows = db.runs.map((run) => {
      const r = runnerMap.get(run.runnerId) || {};
      const paceSec = u.calcPaceSecondsPerKm(run.distanceKm, run.durationSeconds);
      const act = u.getActivityInfo(run.activityType);
      return [
        run.id,
        r.bib || '',
        r.name || '',
        r.team || '',
        act.label,
        run.date || '',
        run.route || '',
        Number(run.distanceKm || 0).toFixed(2),
        u.formatDuration(run.durationSeconds),
        u.formatPace(paceSec),
        run.calories || 0,
        run.status || '',
        run.rejectReason || '',
        run.notes || ''
      ];
    });

    const healthHeaders = [
      'BIB', 'Runner_Name', 'Team', 'Recorded_At', 'Age', 'Weight_kg',
      'Height_cm', 'BMI', 'BMI_Status', 'Weight_Change_kg', 'BMI_Change', 'Edited_By', 'Note'
    ];

    const healthRows = [];
    db.runners.forEach((r) => {
      const list = u.getHealthHistory(r);
      list.forEach((item, idx) => {
        const prev = idx > 0 ? list[idx - 1] : null;
        const wDiff = prev && item.weightKg && prev.weightKg ? (Number(item.weightKg) - Number(prev.weightKg)).toFixed(1) : '';
        const bDiff = (prev && item.bmi !== null && prev.bmi !== null) ? (Number(item.bmi) - Number(prev.bmi)).toFixed(1) : '';
        const bmiObj = u.calcBMI(item.weightKg, item.heightCm);
        healthRows.push([
          r.bib || '',
          r.name || '',
          r.team || '',
          u.formatDateTimeThai(item.recordedAt),
          item.age || '',
          item.weightKg || '',
          item.heightCm || '',
          item.bmi !== null && item.bmi !== undefined ? item.bmi : bmiObj.formatted,
          item.bmiStatus || bmiObj.status,
          wDiff,
          bDiff,
          item.editedBy === 'admin' ? 'Admin' : 'Runner',
          item.note || ''
        ]);
      });
    });

    return { runnerHeaders, runnerRows, runHeaders, runRows, healthHeaders, healthRows };
  }

  function renderLeaderboardView(db, filters, currentRunnerId) {
    const u = ns.utils;
    const esc = u.escapeHtml;
    const ranked = computeLeaderboardData(db);
    const teamStandings = computeTeamStandings(ranked);
    const teamFilter = filters.lbTeam || 'all';
    const lbMode = filters.lbMode || 'individual';
    const teams = Array.from(new Set(db.runners.map((r) => r.team || 'General'))).sort();

    const filteredRanked = teamFilter === 'all'
      ? ranked
      : ranked.filter((item) => (item.runner.team || 'General') === teamFilter);

    const top3 = filteredRanked.slice(0, 3);
    // Visual podium order: #2, #1, #3 when 3 exist
    const podiumSlots = top3.length === 3
      ? [
          { item: top3[1], cls: 'rank-2', crown: '🥈', label: 'อันดับ 2' },
          { item: top3[0], cls: 'rank-1', crown: '🥇', label: 'อันดับ 1' },
          { item: top3[2], cls: 'rank-3', crown: '🥉', label: 'อันดับ 3' }
        ]
      : top3.map((item, idx) => ({
          item,
          cls: `rank-${idx + 1}`,
          crown: idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉',
          label: `อันดับ ${idx + 1}`
        }));

    return `
      <!-- Podium Top 3 -->
      <div class="card mb-3">
        <div class="card-header">
          <div>
            <h2 class="card-title">🏆 ตารางจัดอันดับ (AAMB Virtual Run Leaderboard)</h2>
            <p class="card-subtitle">จัดอันดับจากระยะทางสะสมที่ได้รับการอนุมัติแล้ว (Approved)</p>
          </div>
          <div class="flex-center">
            <select id="lb-team-filter" class="form-control" style="width:auto; min-width:170px;">
              <option value="all">ทุกทีม</option>
              ${teams.map((t) => `<option value="${esc(t)}" ${teamFilter === t ? 'selected' : ''}>ทีม: ${esc(t)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-sm ${lbMode === 'individual' ? 'btn-primary' : 'btn-secondary'}" data-lb-mode="individual">🏃 รายบุคคล</button>
            <button type="button" class="btn btn-sm ${lbMode === 'team' ? 'btn-primary' : 'btn-secondary'}" data-lb-mode="team">👥 อันดับทีม</button>
          </div>
        </div>

        ${lbMode === 'individual' ? `
          ${podiumSlots.length > 0 ? `
            <div class="podium">
              ${podiumSlots.map((slot) => {
                const it = slot.item;
                return `
                  <div class="podium-card ${slot.cls}">
                    <div class="podium-crown">${slot.crown}</div>
                    <div class="text-xs font-bold text-muted">${slot.label} • ${esc(it.runner.bib)}</div>
                    <div style="font-size:18px; font-weight:800; margin-top:4px;">${esc(it.runner.name)}</div>
                    <div class="text-xs text-muted">${esc(it.runner.team)}</div>
                    <div class="tabular" style="font-size:28px; font-weight:800; color:var(--primary-dark); margin-top:10px;">
                      ${it.stats.approvedKm.toFixed(2)} <span style="font-size:13px;">กม.</span>
                    </div>
                    <div class="text-xs text-muted mt-1 tabular">
                      ${it.stats.approvedCount} ครั้ง • Pace ${u.formatPace(it.stats.avgPaceSec)}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>อันดับ</th>
                  <th>BIB</th>
                  <th>นักวิ่ง</th>
                  <th>ทีม</th>
                  <th>ระยะอนุมัติ</th>
                  <th>รอตรวจ</th>
                  <th>จำนวนครั้ง</th>
                  <th>เวลาสะสม</th>
                  <th>Pace เฉลี่ย</th>
                  <th>แคลอรี</th>
                  <th>เหรียญสูงสุด</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRanked.length === 0 ? `
                  <tr><td colspan="11" style="text-align:center; padding:24px;" class="text-muted">ยังไม่มีข้อมูลนักวิ่ง</td></tr>
                ` : filteredRanked.map((it) => {
                  const isMe = currentRunnerId && it.runner.id === currentRunnerId;
                  return `
                    <tr style="${isMe ? 'background:#fff7ed;' : ''}">
                      <td class="tabular font-bold">#${it.rank}</td>
                      <td><span class="badge badge-neutral tabular">${esc(it.runner.bib)}</span></td>
                      <td>
                        <strong>${esc(it.runner.name)}</strong>
                        ${isMe ? '<span class="badge badge-warning" style="margin-left:6px;">คุณ</span>' : ''}
                      </td>
                      <td>${esc(it.runner.team)}</td>
                      <td class="tabular font-bold" style="color:var(--primary-dark);">${it.stats.approvedKm.toFixed(2)} กม.</td>
                      <td class="tabular text-muted">${it.stats.pendingKm.toFixed(2)} กม.</td>
                      <td class="tabular">${it.stats.approvedCount}</td>
                      <td class="tabular">${u.formatDuration(it.stats.approvedSeconds)}</td>
                      <td class="tabular">${u.formatPace(it.stats.avgPaceSec)}</td>
                      <td class="tabular">${it.stats.totalCalories.toLocaleString()}</td>
                      <td>${it.stats.currentMedal ? `${it.stats.currentMedal.icon} ${it.stats.currentMedal.short}` : '<span class="text-xs text-muted">-</span>'}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <!-- Team Standings Table -->
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>อันดับทีม</th>
                  <th>ชื่อทีม</th>
                  <th>สมาชิก (คน)</th>
                  <th>ระยะทางรวม (อนุมัติ)</th>
                  <th>เฉลี่ยต่อคน</th>
                  <th>ระยะรอตรวจ</th>
                  <th>จำนวนครั้งรวม</th>
                  <th>แคลอรีรวม</th>
                </tr>
              </thead>
              <tbody>
                ${teamStandings.map((t) => `
                  <tr>
                    <td class="tabular font-bold">${t.rank === 1 ? '🥇 #1' : t.rank === 2 ? '🥈 #2' : t.rank === 3 ? '🥉 #3' : `#${t.rank}`}</td>
                    <td class="font-bold">${esc(t.team)}</td>
                    <td class="tabular">${t.members} คน</td>
                    <td class="tabular font-bold" style="color:var(--primary-dark);">${t.approvedKm.toFixed(2)} กม.</td>
                    <td class="tabular">${t.avgPerMember.toFixed(2)} กม./คน</td>
                    <td class="tabular text-muted">${t.pendingKm.toFixed(2)} กม.</td>
                    <td class="tabular">${t.totalRuns} ครั้ง</td>
                    <td class="tabular">${t.totalCalories.toLocaleString()} kcal</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function renderReportsSheetsView(db) {
    const esc = ns.utils.escapeHtml;
    const { runnerHeaders, runnerRows } = buildReportTables(db);
    const previewRows = runnerRows.slice(0, 8);

    return `
      <div class="grid grid-2 mb-3">
        <!-- CSV & Clipboard Copy -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">📊 ส่งออกรายงาน CSV &amp; คัดลอกวาง Google Sheets</h2>
              <p class="card-subtitle">รองรับภาษาไทยใน Excel (UTF-8 BOM) และวางลง Google Sheets ทันทีด้วย Ctrl+V</p>
            </div>
          </div>

          <div style="display:grid; gap:10px;">
            <button type="button" class="btn btn-primary" id="btn-copy-sheets-runners">
              📋 คัดลอกตารางนักวิ่ง &amp; สุขภาพ วาง Google Sheets ทันที (Ctrl+V)
            </button>
            <button type="button" class="btn btn-secondary" id="btn-download-csv-runners">
              ⬇️ ดาวน์โหลด .CSV รายงานนักวิ่ง &amp; สุขภาพ (Excel / Sheets)
            </button>
            <div style="border-top:1px solid var(--border); margin:6px 0;"></div>
            <button type="button" class="btn btn-secondary" id="btn-copy-sheets-runs">
              📋 คัดลอกตารางประวัติการวิ่งทั้งหมด (Ctrl+V)
            </button>
            <button type="button" class="btn btn-secondary" id="btn-download-csv-runs">
              ⬇️ ดาวน์โหลด .CSV ประวัติการวิ่งทั้งหมด
            </button>
            <div style="border-top:1px solid var(--border); margin:6px 0;"></div>
            <button type="button" class="btn btn-secondary" id="btn-copy-sheets-health">
              📋 คัดลอกตารางประวัติข้อมูลสุขภาพ &amp; BMI (Ctrl+V)
            </button>
            <button type="button" class="btn btn-secondary" id="btn-download-csv-health">
              ⬇️ ดาวน์โหลด .CSV ประวัติข้อมูลสุขภาพ &amp; BMI
            </button>
          </div>

          <div class="alert-box alert-info mt-3">
            <span>ℹ️</span>
            <span class="text-xs">ไฟล์ CSV และข้อมูลคัดลอกมีคอลัมน์สุขภาพครบถ้วน: <code>Age</code>, <code>Weight_kg</code>, <code>Height_cm</code>, <code>BMI</code>, <code>BMI_Status</code></span>
          </div>
        </div>

        <!-- Google Apps Script Online Sync -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">☁️ ซิงค์ข้อมูลออนไลน์ผ่าน Google Apps Script</h2>
              <p class="card-subtitle">เชื่อมต่อกับ Google Sheets ออนไลน์ด้วย Web App URL</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-view-gas-code">📜 ดูโค้ด Apps Script</button>
          </div>

          <div class="form-group">
            <label class="form-label" for="gas-webapp-url">Google Apps Script Web App URL</label>
            <input id="gas-webapp-url" class="form-control" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(db.settings.appsScriptUrl || '')}" />
            <div class="form-hint">นำ URL ที่ได้จากการ Deploy Web App (Anyone) มาวางที่นี่</div>
          </div>

          <div class="flex-center mt-3">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-save-gas-url">💾 บันทึก URL</button>
            <button type="button" class="btn btn-primary" id="btn-sync-push-sheets">⬆️ ซิงค์ขึ้น Google Sheets</button>
            <button type="button" class="btn btn-accent" id="btn-sync-pull-sheets">⬇️ ดึงข้อมูลจาก Sheets</button>
          </div>

          ${db.settings.appsScriptUrl ? `
            <div class="mt-3" style="padding:12px; background:var(--bg-subtle); border-radius:var(--radius-md); border:1px solid var(--border);">
              <div class="text-xs font-bold">🔗 ลิงก์สำหรับแจกนักวิ่ง (ส่งข้อมูลถึง Admin อัตโนมัติ):</div>
              <div class="flex-between mt-1" style="gap:8px;">
                <input id="runner-invite-url-box" class="form-control" type="text" readonly value="${esc(ns.storage.buildRunnerInviteUrl(db.settings.appsScriptUrl))}" style="font-size:12px; padding:7px 10px;" />
                <button type="button" class="btn btn-primary btn-sm" id="btn-copy-invite-url">📋 คัดลอกลิงก์</button>
              </div>
            </div>
          ` : ''}

          <div id="gas-sync-status" class="mt-3 text-xs text-muted">
            สถานะ: ${db.settings.appsScriptUrl ? 'เชื่อมต่ออัตโนมัติแล้ว (ทุกการสมัครและส่งผลวิ่งจะส่งเข้า Sheet ทันที)' : 'พร้อมใช้งาน (บันทึก URL เพื่อเปิดระบบรับข้อมูลกลางอัตโนมัติ)'}
          </div>
        </div>
      </div>

      <!-- Preview Table of Export Columns -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">👁️ ตัวอย่างข้อมูลรายงานที่จะส่งออก (Runners &amp; Health Report)</h3>
            <p class="card-subtitle">แสดงครบทั้งสถิติการวิ่งและข้อมูลสุขภาพ (Age, Weight_kg, Height_cm, BMI, BMI_Status)</p>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                ${runnerHeaders.map((h) => `<th>${esc(h)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${previewRows.length === 0 ? `
                <tr><td colspan="${runnerHeaders.length}" style="text-align:center; padding:20px;" class="text-muted">ยังไม่มีข้อมูล</td></tr>
              ` : previewRows.map((row) => `
                <tr>
                  ${row.map((cell) => `<td class="tabular" style="white-space:nowrap;">${esc(cell)}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  ns.viewsLeaderboard = {
    computeLeaderboardData,
    buildReportTables,
    renderLeaderboardView,
    renderReportsSheetsView
  };
})(window.AAMB);
