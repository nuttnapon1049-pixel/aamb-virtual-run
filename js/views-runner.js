window.AAMB = window.AAMB || {};

(function (ns) {
  function renderRunnerDashboard(runner, db) {
    const u = ns.utils;
    const esc = u.escapeHtml;
    const stats = u.getRunnerStats(runner, db.runs);
    const bmi = u.calcBMI(runner.weightKg, runner.heightCm);
    const goalKm = Math.max(1, Number(runner.goalKm) || 21.1);
    const approvedPct = Math.min(100, (stats.approvedKm / goalKm) * 100);
    const totalWithPendingPct = Math.min(100, ((stats.approvedKm + stats.pendingKm) / goalKm) * 100);
    const remainingGoalKm = Math.max(0, goalKm - stats.approvedKm);
    const estKcalPerKm = Math.round(1.036 * (Number(runner.weightKg) || 65));
    const healthHistory = u.getHealthHistory(runner);
    const latestHealth = healthHistory.length >= 1 ? healthHistory[healthHistory.length - 1] : null;
    const prevHealth = healthHistory.length >= 2 ? healthHistory[healthHistory.length - 2] : null;
    const weightTrend = (latestHealth && prevHealth) ? Number((latestHealth.weightKg - prevHealth.weightKg).toFixed(1)) : null;
    const bmiTrend = (latestHealth && prevHealth && latestHealth.bmi !== null && prevHealth.bmi !== null)
      ? Number((latestHealth.bmi - prevHealth.bmi).toFixed(1))
      : null;

    return `
      <!-- Next Medal Motivation Banner -->
      <div class="motivation-banner">
        <div style="flex:1; min-width:260px;">
          <div style="font-size:12px; text-transform:uppercase; letter-spacing:0.06em; color:#fdba74; font-weight:700;">
            เส้นทางสู่เป้าหมาย &amp; เหรียญรางวัลถัดไป
          </div>
          <div style="font-size:21px; font-weight:800; margin-top:4px; line-height:1.3;">
            ${esc(stats.bannerText)}
          </div>
          <div class="medal-chip-row">
            ${u.MEDAL_TIERS.map((tier) => {
              const unlocked = stats.approvedKm >= tier.km;
              return `<span class="medal-chip ${unlocked ? 'unlocked' : ''}">${tier.icon} ${tier.short} ${unlocked ? '✓' : ''}</span>`;
            }).join('')}
          </div>
        </div>
        <div style="display:flex; gap:10px; align-items:center;">
          <button type="button" class="btn btn-primary" data-nav="submit">🏃 ส่งผลการวิ่งใหม่</button>
        </div>
      </div>

      <!-- 6 Overview Stat Cards -->
      <div class="grid grid-6 mb-3">
        <div class="stat-card highlight">
          <div class="stat-label"><span>ระยะทางอนุมัติแล้ว</span><span>✅</span></div>
          <div class="stat-value tabular" style="color:var(--primary-dark);">${stats.approvedKm.toFixed(2)} <span style="font-size:14px; font-weight:600;">กม.</span></div>
          <div class="stat-sub">นับอันดับ Leaderboard</div>
        </div>

        <div class="stat-card">
          <div class="stat-label"><span>รอตรวจสอบ</span><span>⏳</span></div>
          <div class="stat-value tabular" style="color:var(--warning-dark);">${stats.pendingKm.toFixed(2)} <span style="font-size:14px; font-weight:600;">กม.</span></div>
          <div class="stat-sub">${stats.pendingCount} รายการรออนุมัติ</div>
        </div>

        <div class="stat-card">
          <div class="stat-label"><span>จำนวนครั้งที่วิ่ง</span><span>👟</span></div>
          <div class="stat-value tabular">${stats.approvedCount} <span style="font-size:14px; font-weight:600;">ครั้ง</span></div>
          <div class="stat-sub">ทั้งหมด ${stats.totalRuns} รายการ</div>
        </div>

        <div class="stat-card">
          <div class="stat-label"><span>เวลาสะสม</span><span>⏱️</span></div>
          <div class="stat-value tabular" style="font-size:22px;">${u.formatDuration(stats.approvedSeconds)}</div>
          <div class="stat-sub">${u.formatDurationThai(stats.approvedSeconds)}</div>
        </div>

        <div class="stat-card">
          <div class="stat-label"><span>Pace เฉลี่ยรวม</span><span>⚡</span></div>
          <div class="stat-value tabular">${u.formatPace(stats.avgPaceSec)} <span style="font-size:13px; font-weight:600;">น./กม.</span></div>
          <div class="stat-sub">คำนวณจากผลที่อนุมัติ</div>
        </div>

        <div class="stat-card">
          <div class="stat-label"><span>แคลอรีสะสม</span><span>🔥</span></div>
          <div class="stat-value tabular">${stats.totalCalories.toLocaleString()} <span style="font-size:13px; font-weight:600;">kcal</span></div>
          <div class="stat-sub">อิงน้ำหนัก ${Number(runner.weightKg) || 65} กก.</div>
        </div>
      </div>

      <div class="grid grid-2">
        <!-- Personal Goal Progress Bar Card -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">🎯 ความคืบหน้าเป้าหมายส่วนตัว</h3>
              <p class="card-subtitle">เลือกหรือปรับเป้าหมายระยะทางสะสมของคุณได้ตลอดเวลา</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-change-goal">ปรับเป้าหมาย</button>
          </div>

          <div class="flex-between mb-2">
            <div>
              <span style="font-size:28px; font-weight:800;" class="tabular">${approvedPct.toFixed(1)}%</span>
              <span class="text-sm text-muted">ของเป้าหมาย ${goalKm} กม.</span>
            </div>
            <div class="text-sm font-bold" style="color:var(--primary-dark);">
              ${remainingGoalKm > 0 ? `เหลืออีก ${remainingGoalKm.toFixed(2)} กม.` : '🎉 บรรลุเป้าหมายแล้ว!'}
            </div>
          </div>

          <div class="progress-track" title="อนุมัติแล้ว ${stats.approvedKm.toFixed(2)} กม. / รอตรวจ ${stats.pendingKm.toFixed(2)} กม.">
            <div class="progress-fill-pending" style="width:${totalWithPendingPct.toFixed(1)}%;"></div>
            <div class="progress-fill-approved" style="width:${approvedPct.toFixed(1)}%;"></div>
          </div>

          <div class="flex-between mt-2 text-xs text-muted">
            <span>🟠 อนุมัติแล้ว: <strong>${stats.approvedKm.toFixed(2)} กม.</strong></span>
            <span>🟡 รอตรวจสอบ: <strong>${stats.pendingKm.toFixed(2)} กม.</strong></span>
            <span>🏁 เป้าหมาย: <strong>${goalKm} กม.</strong></span>
          </div>

          <div class="mt-3" style="padding-top:14px; border-top:1px solid var(--border); display:flex; gap:8px; flex-wrap:wrap;">
            ${[10, 21.1, 42.195, 100].map((preset) => `
              <button type="button" class="btn btn-sm ${Number(runner.goalKm) === preset ? 'btn-primary' : 'btn-secondary'}" data-quick-goal="${preset}">
                ${preset === 21.1 ? '21.1K' : preset === 42.195 ? '42.195K' : `${preset}K`}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Health & BMI Card (#8) -->
        <div class="card bmi-card">
          <div class="card-header">
            <div>
              <h3 class="card-title">❤️ ข้อมูลสุขภาพ &amp; ค่า BMI</h3>
              <p class="card-subtitle">นำน้ำหนักจริงมาคำนวณการเผาผลาญแคลอรีในการวิ่ง</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-edit-profile">✏️ แก้ไขข้อมูลส่วนตัว</button>
          </div>

          <div class="bmi-hero">
            <div class="bmi-big tabular" style="color:${bmi.color};">${esc(bmi.formatted)}</div>
            <div>
              <span class="badge ${bmi.badgeClass}" style="font-size:13px; padding:5px 12px;">${esc(bmi.status)}</span>
              <div class="text-xs text-muted mt-1">${esc(bmi.detail)}</div>
            </div>
          </div>

          <div class="bmi-scale-wrap">
            <div class="bmi-scale-bar">
              <div class="bmi-seg"></div>
              <div class="bmi-seg"></div>
              <div class="bmi-seg"></div>
              <div class="bmi-seg"></div>
              <div class="bmi-marker" style="left:${bmi.markerPercent}%; opacity:${bmi.value ? 1 : 0.25};"></div>
            </div>
            <div class="bmi-scale-labels">
              <span>ผอม (&lt;18.5)</span>
              <span>ปกติ (18.5-22.9)</span>
              <span>น้ำหนักเกิน (23-24.9)</span>
              <span>อ้วน (25+)</span>
            </div>
          </div>

          <div class="bmi-metrics-row">
            <div class="bmi-metric-box">
              <div class="val tabular">${runner.age ? esc(runner.age) : '-'}</div>
              <div class="lbl">อายุ (ปี)</div>
            </div>
            <div class="bmi-metric-box">
              <div class="val tabular">${runner.weightKg ? esc(runner.weightKg) : '-'}</div>
              <div class="lbl">น้ำหนัก (กก.)</div>
            </div>
            <div class="bmi-metric-box">
              <div class="val tabular">${runner.heightCm ? esc(runner.heightCm) : '-'}</div>
              <div class="lbl">ส่วนสูง (ซม.)</div>
            </div>
          </div>

          <div class="alert-box alert-info mt-3" style="padding:10px 12px;">
            <span>🔥</span>
            <span class="text-xs">ใช้น้ำหนักตัวจริง <strong>${Number(runner.weightKg) || 65} กก.</strong> คำนวณการเผาผลาญ (~${estKcalPerKm} kcal/กม. ตามความเร็ว)</span>
          </div>
          ${(weightTrend !== null && (weightTrend !== 0 || bmiTrend !== 0)) ? `
            <div class="alert-box ${weightTrend <= 0 ? 'alert-success' : 'alert-warning'} mt-2" style="padding:9px 12px;">
              <span>📈</span>
              <span class="text-xs">
                เทียบจากครั้งก่อน: น้ำหนัก <strong>${weightTrend > 0 ? '+' : ''}${weightTrend} กก.</strong>
                ${bmiTrend !== null ? ` • BMI <strong>${bmiTrend > 0 ? '+' : ''}${bmiTrend}</strong>` : ''}
              </span>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Health & BMI History Card -->
      <div class="card mt-3">
        <div class="card-header">
          <div>
            <h3 class="card-title">📈 ประวัติข้อมูลสุขภาพ &amp; ค่า BMI (${healthHistory.length} รายการ)</h3>
            <p class="card-subtitle">ระบบจะบันทึกประวัติ อายุ น้ำหนัก ส่วนสูง และค่า BMI ให้อัตโนมัติทุกครั้งที่มีการแก้ไขข้อมูล</p>
          </div>
          <div class="flex-center">
            ${healthHistory.length > 5 ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-view-all-health-history">ดูทั้งหมด (${healthHistory.length})</button>` : ''}
            <button type="button" class="btn btn-primary btn-sm" id="btn-log-health-now">✏️ อัปเดตข้อมูลสุขภาพ</button>
          </div>
        </div>
        ${u.renderHealthHistoryTableHtml(runner, 5)}
      </div>
    `;
  }

  function renderSubmitRunView(runner, editingRun = null) {
    const u = ns.utils;
    const esc = u.escapeHtml;
    const isEdit = !!editingRun;
    const dur = editingRun ? Number(editingRun.durationSeconds) || 0 : 1800;
    const h = Math.floor(dur / 3600);
    const m = Math.floor((dur % 3600) / 60);
    const s = dur % 60;
    const dist = editingRun ? editingRun.distanceKm : 5;
    const activityType = editingRun && editingRun.activityType === 'walk' ? 'walk' : 'run';
    const imgUrl = editingRun ? editingRun.imageUrl : '';
    const isDataImg = imgUrl && imgUrl.startsWith('data:');

    return `
      <div class="card" style="max-width:780px; margin:0 auto;">
        <div class="card-header">
          <div>
            <h2 class="card-title">${isEdit ? '✏️ แก้ไขผลการออกกำลังกาย' : '🏃 ส่งผลการวิ่ง / เดิน พร้อมหลักฐาน'}</h2>
            <p class="card-subtitle">
              ${isEdit
                ? 'การแก้ไขรายการจะส่งกลับเข้าคิวรอตรวจสอบ (Pending) เพื่อให้แอดมินยืนยันใหม่'
                : 'รายการที่ส่งใหม่จะเข้าสู่สถานะ รอตรวจสอบ (Pending) จนกว่าแอดมินจะอนุมัติ'}
            </p>
          </div>
          ${isEdit ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-cancel-edit-run">ยกเลิกการแก้ไข</button>` : ''}
        </div>

        <form id="submit-run-form" data-edit-id="${isEdit ? esc(editingRun.id) : ''}">
          <div class="form-group mb-3">
            <label class="form-label">ประเภทการออกกำลังกาย *</label>
            <div class="activity-type-grid">
              <label class="activity-option">
                <input type="radio" name="activityType" value="run" ${activityType === 'run' ? 'checked' : ''} />
                <div class="activity-option-icon">🏃</div>
                <div>
                  <div class="activity-option-title">1. แข่งวิ่ง</div>
                  <div class="activity-option-sub">Running / Jogging</div>
                </div>
              </label>
              <label class="activity-option">
                <input type="radio" name="activityType" value="walk" ${activityType === 'walk' ? 'checked' : ''} />
                <div class="activity-option-icon">🚶</div>
                <div>
                  <div class="activity-option-title">2. แข่งเดิน</div>
                  <div class="activity-option-sub">Walking / Brisk Walk</div>
                </div>
              </label>
            </div>
          </div>

          <div class="grid grid-2" style="gap:14px;">
            <div class="form-group">
              <label class="form-label" for="run-date">วันที่ออกกำลังกาย *</label>
              <input id="run-date" class="form-control" type="date" required value="${esc(editingRun ? editingRun.date : u.todayISO())}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="run-route">เส้นทาง / สถานที่ *</label>
              <input id="run-route" class="form-control" type="text" required placeholder="เช่น สวนลุมพินี, ลู่วิ่ง, รอบหมู่บ้าน" value="${esc(editingRun ? editingRun.route : '')}" />
            </div>
          </div>

          <div class="grid grid-2 mt-2" style="gap:14px;">
            <div class="form-group">
              <label class="form-label" for="run-distance">ระยะทาง (กิโลเมตร) *</label>
              <input id="run-distance" class="form-control tabular" type="number" step="0.01" min="0.1" max="500" required value="${esc(dist)}" />
            </div>
            <div class="form-group">
              <label class="form-label">เวลาที่ใช้ (ชั่วโมง : นาที : วินาที) *</label>
              <div class="time-triple">
                <div class="time-box">
                  <input id="run-hours" class="form-control tabular" type="number" min="0" max="99" value="${h}" />
                  <span>ชม.</span>
                </div>
                <div class="time-box">
                  <input id="run-mins" class="form-control tabular" type="number" min="0" max="59" value="${m}" />
                  <span>น.</span>
                </div>
                <div class="time-box">
                  <input id="run-secs" class="form-control tabular" type="number" min="0" max="59" value="${s}" />
                  <span>วิ.</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Real-time Pace & Calorie Calculation Box -->
          <div id="live-run-calc" style="background:var(--bg-subtle); border:1px solid var(--border); border-radius:var(--radius-md); padding:14px; margin-top:14px;">
            <div class="grid grid-2" style="gap:12px;">
              <div>
                <div class="text-xs text-muted font-bold">Pace เฉลี่ย (คำนวณอัตโนมัติ)</div>
                <div class="tabular" style="font-size:24px; font-weight:800; color:var(--text-main);">
                  <span id="calc-pace-val">--:--</span> <span style="font-size:13px; font-weight:600; color:var(--text-muted);">นาที/กม.</span>
                </div>
              </div>
              <div>
                <div class="text-xs text-muted font-bold">แคลอรีที่เผาผลาญ (น้ำหนัก ${Number(runner.weightKg) || 65} กก.)</div>
                <div class="tabular" style="font-size:24px; font-weight:800; color:var(--primary-dark);">
                  <span id="calc-cal-val">0</span> <span style="font-size:13px; font-weight:600; color:var(--text-muted);">kcal</span>
                </div>
              </div>
            </div>
            <div id="calc-pace-warn" class="alert-box alert-warning mt-2" style="display:none; padding:8px 12px;">
              <span>⚠️</span>
              <span>Pace เร็วกว่า 2:30 นาที/กม. — ระบบแอดมินจะแสดงเครื่องหมายแจ้งเตือนเพื่อตรวจสอบเป็นพิเศษ</span>
            </div>
          </div>

          <!-- Evidence Image Upload / URL -->
          <div class="form-group mt-3">
            <label class="form-label">หลักฐานภาพถ่าย (หน้าจอนาฬิกา / แอปวิ่ง) *</label>
            <div style="display:flex; gap:8px; margin-bottom:8px;">
              <button type="button" class="btn btn-sm btn-primary" id="tab-proof-upload">📤 อัปโหลดไฟล์รูป (ย่อขนาดอัตโนมัติ)</button>
              <button type="button" class="btn btn-sm btn-secondary" id="tab-proof-url">🔗 วาง URL รูปภาพ</button>
            </div>

            <div id="proof-upload-panel">
              <input id="run-image-file" class="form-control" type="file" accept="image/*" />
              <div id="upload-compress-info" class="form-hint mt-1">รองรับ JPG, PNG, WebP — ระบบจะย่อขนาดภาพอัตโนมัติเพื่อให้บันทึกและเปิดดูได้รวดเร็ว</div>
            </div>

            <div id="proof-url-panel" style="display:none;">
              <input id="run-image-url-input" class="form-control" type="url" placeholder="https://example.com/run-proof.jpg" value="${!isDataImg ? esc(imgUrl) : ''}" />
            </div>

            <input type="hidden" id="run-image-final" value="${esc(imgUrl)}" />

            <div id="proof-preview-wrap" class="mt-2" style="display:${imgUrl ? 'flex' : 'none'}; align-items:center; gap:14px; background:#f8fafc; padding:10px; border-radius:10px; border:1px dashed var(--border);">
              <img id="proof-preview-img" src="${esc(imgUrl)}" alt="ตัวอย่างหลักฐาน" style="width:96px; height:96px; object-fit:cover; border-radius:8px; cursor:zoom-in;" />
              <div>
                <div class="text-sm font-bold">ภาพหลักฐานพร้อมส่ง</div>
                <div class="text-xs text-muted">คลิกที่รูปเพื่อขยายดูขนาดเต็ม</div>
                <button type="button" class="btn btn-danger-soft btn-sm mt-1" id="btn-clear-proof">ลบรูปออก</button>
              </div>
            </div>
          </div>

          <div class="form-group mt-3">
            <label class="form-label" for="run-notes">บันทึกเพิ่มเติม (ไม่บังคับ)</label>
            <textarea id="run-notes" class="form-control" rows="2" placeholder="เช่น ความรู้สึกหลังวิ่ง สภาพอากาศ">${esc(editingRun ? editingRun.notes || '' : '')}</textarea>
          </div>

          <div class="flex-between mt-4">
            <span class="text-xs text-muted">สถานะเริ่มต้น: <strong>รอตรวจสอบ (Pending)</strong></span>
            <button type="submit" class="btn btn-primary btn-lg">${isEdit ? '💾 บันทึกการแก้ไข' : '🚀 ส่งผลการวิ่ง'}</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderRunHistoryView(runner, db, filters) {
    const u = ns.utils;
    const esc = u.escapeHtml;
    const statusFilter = filters.historyStatus || 'all';
    const search = (filters.historySearch || '').trim().toLowerCase();

    const myRuns = db.runs
      .filter((r) => r.runnerId === runner.id)
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));

    const filtered = myRuns.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (search) {
        const actLabel = u.getActivityInfo(r.activityType).label;
        const hay = `${actLabel} ${r.route} ${r.date} ${r.notes || ''} ${r.rejectReason || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const statusBadge = (st) => {
      if (st === 'approved') return '<span class="badge badge-success">✅ อนุมัติแล้ว</span>';
      if (st === 'rejected') return '<span class="badge badge-danger">❌ ปฏิเสธ</span>';
      return '<span class="badge badge-warning">⏳ รอตรวจสอบ</span>';
    };

    return `
      <div class="card mb-3">
        <div class="card-header">
          <div>
            <h2 class="card-title">📜 ประวัติการวิ่ง &amp; ระบบสำรองข้อมูล</h2>
            <p class="card-subtitle">กรองสถานะ ค้นหา ขยายดูภาพหลักฐาน แก้ไข/ลบ และส่งออก-นำเข้าไฟล์ JSON / CSV</p>
          </div>
          <div class="flex-center">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-export-my-csv">📄 Export CSV</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-export-my-json">📤 Export JSON (ส่งให้ Admin / สำรอง)</button>
            <label class="btn btn-accent btn-sm" style="cursor:pointer;">
              📥 Import JSON
              <input type="file" id="input-import-my-json" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="flex-between mb-3">
          <div class="flex-center">
            ${[
              { key: 'all', label: `ทั้งหมด (${myRuns.length})` },
              { key: 'approved', label: `อนุมัติ (${myRuns.filter((r) => r.status === 'approved').length})` },
              { key: 'pending', label: `รอตรวจ (${myRuns.filter((r) => r.status === 'pending').length})` },
              { key: 'rejected', label: `ปฏิเสธ (${myRuns.filter((r) => r.status === 'rejected').length})` }
            ].map((t) => `
              <button type="button" class="btn btn-sm ${statusFilter === t.key ? 'btn-primary' : 'btn-secondary'}" data-history-status="${t.key}">
                ${t.label}
              </button>
            `).join('')}
          </div>

          <div style="min-width:240px; flex:1; max-width:340px;">
            <input id="history-search-input" class="form-control" type="search" placeholder="🔍 ค้นหาเส้นทาง, วันที่, หมายเหตุ..." value="${esc(filters.historySearch || '')}" />
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div style="text-align:center; padding:36px 16px; color:var(--text-muted);">
            <div style="font-size:36px;">🏃‍♂️</div>
            <div class="font-bold mt-1">ไม่พบรายการประวัติการวิ่งที่ตรงกับเงื่อนไข</div>
            <button type="button" class="btn btn-primary btn-sm mt-2" data-nav="submit">+ ส่งผลการวิ่งรายการแรก</button>
          </div>
        ` : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>หลักฐาน</th>
                  <th>วันที่</th>
                  <th>เส้นทาง / รายละเอียด</th>
                  <th>ระยะทาง</th>
                  <th>เวลา</th>
                  <th>Pace</th>
                  <th>แคลอรี</th>
                  <th>สถานะ</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map((r) => {
                  const paceSec = u.calcPaceSecondsPerKm(r.distanceKm, r.durationSeconds);
                  const suspicious = u.isPaceSuspicious(paceSec);
                  const act = u.getActivityInfo(r.activityType);
                  return `
                    <tr>
                      <td>
                        ${r.imageUrl
                          ? `<img src="${esc(r.imageUrl)}" class="proof-thumb" data-lightbox-src="${esc(r.imageUrl)}" data-lightbox-cap="${esc(act.label)} • ${esc(r.route)} • ${Number(r.distanceKm).toFixed(2)} กม. (${u.formatDuration(r.durationSeconds)})" alt="หลักฐาน" />`
                          : '<span class="text-xs text-muted">ไม่มีรูป</span>'}
                      </td>
                      <td class="tabular" style="white-space:nowrap;">${u.formatDateThai(r.date)}</td>
                      <td>
                        <div class="flex-center" style="gap:6px;">
                          <span class="badge ${act.badgeClass}">${act.icon} ${esc(act.label)}</span>
                          <span class="font-bold">${esc(r.route)}</span>
                        </div>
                        ${r.notes ? `<div class="text-xs text-muted">${esc(r.notes)}</div>` : ''}
                        ${r.status === 'rejected' && r.rejectReason ? `<div class="text-xs" style="color:var(--danger-dark); margin-top:3px;"><strong>เหตุผลที่ปฏิเสธ:</strong> ${esc(r.rejectReason)}</div>` : ''}
                      </td>
                      <td class="tabular font-bold">${Number(r.distanceKm).toFixed(2)} กม.</td>
                      <td class="tabular">${u.formatDuration(r.durationSeconds)}</td>
                      <td class="tabular">
                        ${u.formatPace(paceSec)}
                        ${suspicious ? '<div class="text-xs" style="color:var(--danger-dark); font-weight:700;">⚠️ &lt; 2:30</div>' : ''}
                      </td>
                      <td class="tabular">${Number(r.calories || 0).toLocaleString()} kcal</td>
                      <td>${statusBadge(r.status)}</td>
                      <td>
                        <div class="flex-center" style="gap:6px; flex-wrap:nowrap;">
                          <button type="button" class="btn btn-secondary btn-sm" data-edit-run="${esc(r.id)}" title="แก้ไข">✏️</button>
                          <button type="button" class="btn btn-danger-soft btn-sm" data-delete-run="${esc(r.id)}" title="ลบ">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  ns.viewsRunner = {
    renderRunnerDashboard,
    renderSubmitRunView,
    renderRunHistoryView
  };
})(window.AAMB);
