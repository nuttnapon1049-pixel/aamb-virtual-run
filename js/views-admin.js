window.AAMB = window.AAMB || {};

(function (ns) {
  function renderAdminVerificationView(db, filters, syncInfo = {}) {
    const u = ns.utils;
    const esc = u.escapeHtml;
    const statusFilter = filters.adminVerifyStatus || 'pending';
    const runnerMap = new Map(db.runners.map((r) => [r.id, r]));
    const syncMode = syncInfo.syncMode || 'local-only';
    const hasCentral = syncMode === 'local-server' || syncMode === 'google-sheets';

    const sortedRuns = [...db.runs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const pendingCount = db.runs.filter((r) => r.status === 'pending').length;
    const anomalousCount = db.runs.filter((r) => {
      const pace = u.calcPaceSecondsPerKm(r.distanceKm, r.durationSeconds);
      return u.isPaceSuspicious(pace);
    }).length;

    const filtered = sortedRuns.filter((r) => {
      if (statusFilter === 'suspicious') {
        return u.isPaceSuspicious(u.calcPaceSecondsPerKm(r.distanceKm, r.durationSeconds));
      }
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });

    const statusBadge = (st) => {
      if (st === 'approved') return '<span class="badge badge-success">✅ อนุมัติแล้ว</span>';
      if (st === 'rejected') return '<span class="badge badge-danger">❌ ปฏิเสธ</span>';
      return '<span class="badge badge-warning">⏳ รอตรวจสอบ</span>';
    };

    return `
      <div class="grid grid-4 mb-3">
        <div class="stat-card highlight">
          <div class="stat-label"><span>คิวรอตรวจสอบ</span><span>⏳</span></div>
          <div class="stat-value tabular" style="color:var(--warning-dark);">${pendingCount}</div>
          <div class="stat-sub">รายการรอแอดมินอนุมัติ</div>
        </div>
        <div class="stat-card">
          <div class="stat-label"><span>แจ้งเตือน Pace ผิดปกติ</span><span>🚨</span></div>
          <div class="stat-value tabular" style="color:var(--danger-dark);">${anomalousCount}</div>
          <div class="stat-sub">Pace เร็วกว่า 2:30 น./กม.</div>
        </div>
        <div class="stat-card">
          <div class="stat-label"><span>อนุมัติแล้วทั้งหมด</span><span>✅</span></div>
          <div class="stat-value tabular" style="color:var(--success-dark);">${db.runs.filter((r) => r.status === 'approved').length}</div>
          <div class="stat-sub">รายการผ่านการตรวจสอบ</div>
        </div>
        <div class="stat-card">
          <div class="stat-label"><span>นักวิ่งทั้งหมด</span><span>👥</span></div>
          <div class="stat-value tabular">${db.runners.length}</div>
          <div class="stat-sub">บัญชีผู้สมัครในระบบ</div>
        </div>
      </div>

      <div class="card mb-3" style="padding:14px 18px; border-color:${hasCentral ? '#a7f3d0' : '#fde68a'}; background:${hasCentral ? '#f0fdf4' : '#fffbeb'};">
        <div class="flex-between">
          <div style="font-size:13px;">
            <strong>${syncMode === 'local-server' ? '🟢 เชื่อมต่อเซิร์ฟเวอร์กลาง (Local Server) แล้ว' : syncMode === 'google-sheets' ? '☁️ เชื่อมต่อศูนย์กลาง Google Sheets อัตโนมัติแล้ว' : '⚠️ ยังไม่ได้เชื่อมต่อฐานข้อมูลกลาง (กำลังเก็บเฉพาะในเครื่องนี้)'}</strong>
            <div class="text-xs text-muted" style="margin-top:2px;">
              ${syncMode === 'local-server'
                ? 'นักวิ่งทุกคนในวง Wi-Fi / เซิร์ฟเวอร์นี้จะส่งข้อมูลมาเก็บที่ Admin โดยตรง (data/aamb-db.json)'
                : syncMode === 'google-sheets'
                ? 'นักวิ่งทุกคนที่เปิดผ่านลิงก์เชิญจะส่งข้อมูลเข้า Google Sheet ของ Admin โดยตรง'
                : 'แนะนำให้เปิดผ่าน start-server.bat (LAN/Wi-Fi) หรือตั้งค่า Google Apps Script URL ในแท็บ "รายงาน / Sheets" แล้วคัดลอกลิงก์แจกนักวิ่ง'}
            </div>
          </div>
          <div class="flex-center">
            ${hasCentral ? `<button type="button" class="btn btn-primary btn-sm" id="btn-admin-refresh-central">🔄 ดึงข้อมูลล่าสุดจากนักวิ่ง</button>` : ''}
            ${db.settings.appsScriptUrl ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-admin-copy-invite">🔗 คัดลอกลิงก์แจกนักวิ่ง</button>` : ''}
            <label class="btn btn-accent btn-sm" style="cursor:pointer;">
              📥 รวมไฟล์ส่งจากนักวิ่ง (Merge JSON)
              <input type="file" id="input-admin-merge-json" accept=".json,application/json" multiple style="display:none;" />
            </label>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">🛡️ ศูนย์ตรวจผลและอนุมัติ (Verification Queue)</h2>
            <p class="card-subtitle">คลิกรูปหลักฐานเพื่อขยายเต็มจอ ระบบจะแจ้งเตือนอัตโนมัติหาก Pace เร็วกว่า 2:30 นาที/กม.</p>
          </div>
        </div>

        <div class="flex-center mb-3">
          ${[
            { key: 'pending', label: `⏳ รอตรวจสอบ (${pendingCount})` },
            { key: 'suspicious', label: `🚨 Pace ผิดปกติ (${anomalousCount})` },
            { key: 'approved', label: `✅ อนุมัติแล้ว (${db.runs.filter((r) => r.status === 'approved').length})` },
            { key: 'rejected', label: `❌ ปฏิเสธแล้ว (${db.runs.filter((r) => r.status === 'rejected').length})` },
            { key: 'all', label: `ทั้งหมด (${db.runs.length})` }
          ].map((t) => `
            <button type="button" class="btn btn-sm ${statusFilter === t.key ? 'btn-primary' : 'btn-secondary'}" data-admin-verify-status="${t.key}">
              ${t.label}
            </button>
          `).join('')}
        </div>

        ${filtered.length === 0 ? `
          <div style="text-align:center; padding:38px 16px; color:var(--text-muted);">
            <div style="font-size:36px;">🎉</div>
            <div class="font-bold mt-1">ไม่มีรายการในหมวดนี้</div>
          </div>
        ` : `
          <div class="grid" style="gap:14px;">
            ${filtered.map((r) => {
              const runner = runnerMap.get(r.runnerId) || { name: 'ไม่ทราบชื่อ', bib: '-', team: '-' };
              const paceSec = u.calcPaceSecondsPerKm(r.distanceKm, r.durationSeconds);
              const suspicious = u.isPaceSuspicious(paceSec);
              const act = u.getActivityInfo(r.activityType);
              return `
                <div class="card" style="padding:16px; border-color:${suspicious ? '#fca5a5' : 'var(--border)'}; background:${suspicious ? '#fffafa' : '#fff'};">
                  ${suspicious ? `
                    <div class="alert-box alert-danger mb-2" style="padding:8px 12px;">
                      <span>🚨</span>
                      <div><strong>แจ้งเตือนอัตโนมัติ:</strong> Pace เฉลี่ย <strong>${u.formatPace(paceSec)} นาที/กม.</strong> เร็วผิดปกติ (&lt; 2:30 นาที/กม.) กรุณาตรวจสอบหลักฐานอย่างละเอียด!</div>
                    </div>
                  ` : ''}

                  <div style="display:flex; gap:16px; align-items:flex-start; flex-wrap:wrap;">
                    <div>
                      ${r.imageUrl
                        ? `<img src="${esc(r.imageUrl)}" class="proof-thumb" style="width:92px; height:92px;" data-lightbox-src="${esc(r.imageUrl)}" data-lightbox-cap="${esc(runner.bib)} ${esc(runner.name)} • ${esc(act.label)} • ${Number(r.distanceKm).toFixed(2)} กม." alt="หลักฐาน" />`
                        : '<div style="width:92px; height:92px; background:var(--bg-subtle); border-radius:8px; display:grid; place-items:center; font-size:12px; color:var(--text-muted);">ไม่มีรูป</div>'}
                    </div>

                    <div style="flex:1; min-width:240px;">
                      <div class="flex-between">
                        <div class="flex-center">
                          <span class="badge badge-neutral tabular">${esc(runner.bib)}</span>
                          <strong>${esc(runner.name)}</strong>
                          <span class="text-xs text-muted">• ${esc(runner.team)}</span>
                          <span class="badge ${act.badgeClass}">${act.icon} ${esc(act.label)}</span>
                        </div>
                        ${statusBadge(r.status)}
                      </div>

                      <div class="mt-2 text-sm">
                        <strong>📍 ${esc(r.route)}</strong>
                        <span class="text-muted"> • 📅 ${u.formatDateThai(r.date)}</span>
                      </div>

                      <div class="flex-center mt-2 tabular" style="gap:16px; font-size:13.5px;">
                        <span>📏 ระยะทาง: <strong>${Number(r.distanceKm).toFixed(2)} กม.</strong></span>
                        <span>⏱️ เวลา: <strong>${u.formatDuration(r.durationSeconds)}</strong></span>
                        <span style="color:${suspicious ? 'var(--danger-dark)' : 'inherit'};">⚡ Pace: <strong>${u.formatPace(paceSec)} น./กม.</strong></span>
                        <span>🔥 <strong>${Number(r.calories || 0).toLocaleString()} kcal</strong></span>
                      </div>

                      ${r.notes ? `<div class="text-xs text-muted mt-1">💬 หมายเหตุ: ${esc(r.notes)}</div>` : ''}
                      ${r.status === 'rejected' && r.rejectReason ? `<div class="text-xs mt-1" style="color:var(--danger-dark);">❌ <strong>เหตุผลที่ปฏิเสธ:</strong> ${esc(r.rejectReason)}</div>` : ''}
                    </div>

                    <div class="flex-center" style="gap:8px; align-self:center;">
                      ${r.status !== 'approved' ? `<button type="button" class="btn btn-success btn-sm" data-admin-approve="${esc(r.id)}">✅ อนุมัติ</button>` : ''}
                      ${r.status !== 'rejected' ? `<button type="button" class="btn btn-danger btn-sm" data-admin-reject="${esc(r.id)}">❌ ปฏิเสธ</button>` : ''}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  }

  function renderAdminRunnersView(db, filters) {
    const u = ns.utils;
    const esc = u.escapeHtml;
    const search = (filters.adminRunnerSearch || '').trim().toLowerCase();
    const teamFilter = filters.adminTeamFilter || 'all';
    const teams = Array.from(new Set(db.runners.map((r) => r.team || 'General'))).sort();

    const filteredRunners = db.runners.filter((r) => {
      if (teamFilter !== 'all' && (r.team || 'General') !== teamFilter) return false;
      if (search) {
        const hay = `${r.bib} ${r.name} ${r.phone} ${r.team}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    return `
      <div class="card mb-3">
        <div class="card-header">
          <div>
            <h2 class="card-title">👥 จัดการนักวิ่ง, หมายเลข BIB, ทีม &amp; ข้อมูลสุขภาพ</h2>
            <p class="card-subtitle">แอดมินสามารถดูและแก้ไข BIB, ทีม, อายุ, น้ำหนัก, ส่วนสูง ของนักวิ่งทุกคนได้</p>
          </div>
          <div class="flex-center">
            <button type="button" class="btn btn-primary btn-sm" id="btn-admin-add-runner">+ เพิ่มนักวิ่งใหม่</button>
          </div>
        </div>

        <div class="flex-between mb-3">
          <div class="flex-center">
            <select id="admin-team-filter" class="form-control" style="width:auto; min-width:180px;">
              <option value="all">ทุกทีม (${db.runners.length} คน)</option>
              ${teams.map((t) => `<option value="${esc(t)}" ${teamFilter === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          </div>
          <div style="min-width:240px; flex:1; max-width:360px;">
            <input id="admin-runner-search" class="form-control" type="search" placeholder="🔍 ค้นหาชื่อ, BIB, เบอร์โทร, ทีม..." value="${esc(filters.adminRunnerSearch || '')}" />
          </div>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>BIB</th>
                <th>ชื่อ-นามสกุล</th>
                <th>เบอร์โทร</th>
                <th>ทีม</th>
                <th>อายุ</th>
                <th>น้ำหนัก (กก.)</th>
                <th>ส่วนสูง (ซม.)</th>
                <th>BMI</th>
                <th>เกณฑ์สุขภาพ</th>
                <th>ระยะอนุมัติ / เป้าหมาย</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              ${filteredRunners.length === 0 ? `
                <tr><td colspan="11" style="text-align:center; padding:24px;" class="text-muted">ไม่พบข้อมูลนักวิ่ง</td></tr>
              ` : filteredRunners.map((r) => {
                const stats = u.getRunnerStats(r, db.runs);
                const bmi = u.calcBMI(r.weightKg, r.heightCm);
                return `
                  <tr>
                    <td><span class="badge badge-neutral tabular">${esc(r.bib)}</span></td>
                    <td class="font-bold">${esc(r.name)}</td>
                    <td class="tabular">${esc(u.formatPhone(r.phone))}</td>
                    <td>${esc(r.team || '-')}</td>
                    <td class="tabular">${r.age || '-'}</td>
                    <td class="tabular">${r.weightKg || '-'}</td>
                    <td class="tabular">${r.heightCm || '-'}</td>
                    <td class="tabular font-bold" style="color:${bmi.color};">${esc(bmi.formatted)}</td>
                    <td><span class="badge ${bmi.badgeClass}">${esc(bmi.status)}</span></td>
                    <td class="tabular"><strong>${stats.approvedKm.toFixed(2)}</strong> / ${Number(r.goalKm || 21.1)} กม.</td>
                    <td>
                      <div class="flex-center" style="gap:6px; flex-wrap:nowrap;">
                        <button type="button" class="btn btn-secondary btn-sm" data-admin-health-history="${esc(r.id)}" title="ประวัติสุขภาพ & BMI">📈 (${u.getHealthHistory(r).length})</button>
                        <button type="button" class="btn btn-secondary btn-sm" data-admin-edit-runner="${esc(r.id)}">✏️ แก้ไข</button>
                        <button type="button" class="btn btn-danger-soft btn-sm" data-admin-delete-runner="${esc(r.id)}">🗑️</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Full System Backup / Reset Tools -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">🗄️ สำรองข้อมูลทั้งระบบ &amp; เครื่องมือผู้จัดงาน</h3>
            <p class="card-subtitle">สำรองฐานข้อมูลทั้งหมด (นักวิ่งทุกคน + ผลการวิ่งทั้งหมด) หรือรีเซ็ตข้อมูลทดสอบก่อนเริ่มกิจกรรมจริง</p>
          </div>
        </div>
        <div class="flex-center">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-admin-export-full-json">💾 Export Full Database (JSON)</button>
          <label class="btn btn-accent btn-sm" style="cursor:pointer;">
            📥 Import Full Database (JSON)
            <input type="file" id="input-admin-import-full-json" accept=".json,application/json" style="display:none;" />
          </label>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-admin-reset-sample">🔄 โหลดข้อมูลตัวอย่างใหม่</button>
          <button type="button" class="btn btn-danger-soft btn-sm" id="btn-admin-clear-all">⚠️ ล้างข้อมูลทั้งหมด (เริ่มงานจริง)</button>
        </div>
      </div>
    `;
  }

  ns.viewsAdmin = {
    renderAdminVerificationView,
    renderAdminRunnersView
  };
})(window.AAMB);
