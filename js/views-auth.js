window.AAMB = window.AAMB || {};

(function (ns) {
  function renderBmiPreviewHtml(weightKg, heightCm, prefix = 'bmi-preview') {
    const bmi = ns.utils.calcBMI(weightKg, heightCm);
    const esc = ns.utils.escapeHtml;
    return `
      <div id="${prefix}-box" style="background: var(--bg-subtle); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 14px; margin-top: 6px;">
        <div class="flex-between">
          <div>
            <div class="text-xs text-muted font-bold">ค่า BMI แบบเรียลไทม์ (Live Preview)</div>
            <div style="display:flex; align-items:baseline; gap:10px; margin-top:4px;">
              <span id="${prefix}-val" class="tabular" style="font-size:28px; font-weight:800; color:${bmi.color};">${esc(bmi.formatted)}</span>
              <span id="${prefix}-badge" class="badge ${bmi.badgeClass}">${esc(bmi.status)}</span>
            </div>
            <div id="${prefix}-detail" class="text-xs text-muted" style="margin-top:2px;">${esc(bmi.detail)}</div>
          </div>
          <div class="text-xs text-muted" style="text-align:right;">
            <div>เกณฑ์เอเชีย / กรมอนามัย</div>
            <div>ปกติ: 18.5 – 22.9</div>
          </div>
        </div>
        <div class="bmi-scale-wrap" style="margin-top:12px;">
          <div class="bmi-scale-bar">
            <div class="bmi-seg"></div>
            <div class="bmi-seg"></div>
            <div class="bmi-seg"></div>
            <div class="bmi-seg"></div>
            <div id="${prefix}-marker" class="bmi-marker" style="left:${bmi.markerPercent}%; opacity:${bmi.value ? 1 : 0.25};"></div>
          </div>
          <div class="bmi-scale-labels">
            <span>ผอม</span>
            <span>ปกติ</span>
            <span>น้ำหนักเกิน</span>
            <span>อ้วน</span>
          </div>
        </div>
      </div>
    `;
  }

  function bindBmiPreview(weightInputId, heightInputId, prefix = 'bmi-preview') {
    const wEl = document.getElementById(weightInputId);
    const hEl = document.getElementById(heightInputId);
    if (!wEl || !hEl) return;

    const update = () => {
      const bmi = ns.utils.calcBMI(wEl.value, hEl.value);
      const valEl = document.getElementById(`${prefix}-val`);
      const badgeEl = document.getElementById(`${prefix}-badge`);
      const detailEl = document.getElementById(`${prefix}-detail`);
      const markerEl = document.getElementById(`${prefix}-marker`);
      if (valEl) {
        valEl.textContent = bmi.formatted;
        valEl.style.color = bmi.color;
      }
      if (badgeEl) {
        badgeEl.className = `badge ${bmi.badgeClass}`;
        badgeEl.textContent = bmi.status;
      }
      if (detailEl) detailEl.textContent = bmi.detail;
      if (markerEl) {
        markerEl.style.left = `${bmi.markerPercent}%`;
        markerEl.style.opacity = bmi.value ? '1' : '0.25';
      }
    };

    wEl.addEventListener('input', update);
    hEl.addEventListener('input', update);
  }

  function renderGoalSelectOptions(currentGoal) {
    const presets = [10, 21.1, 42.195, 100];
    const g = Number(currentGoal) || 21.1;
    const isCustom = !presets.includes(g);
    return `
      <option value="10" ${g === 10 ? 'selected' : ''}>10K (10 กม.)</option>
      <option value="21.1" ${g === 21.1 ? 'selected' : ''}>21.1K Half Marathon (21.1 กม.)</option>
      <option value="42.195" ${g === 42.195 ? 'selected' : ''}>42.195K Full Marathon (42.195 กม.)</option>
      <option value="100" ${g === 100 ? 'selected' : ''}>100K Ultra Challenge (100 กม.)</option>
      <option value="custom" ${isCustom ? 'selected' : ''}>กำหนดระยะทางเอง (Custom)</option>
    `;
  }

  function renderProfileFieldsHtml(runner = {}, options = {}) {
    const esc = ns.utils.escapeHtml;
    const isAdminEdit = !!options.isAdminEdit;
    const isRegister = !!options.isRegister;
    const prefix = options.prefix || 'prof';
    const presets = [10, 21.1, 42.195, 100];
    const goalVal = Number(runner.goalKm) || 21.1;
    const isCustomGoal = !presets.includes(goalVal);

    return `
      <div class="grid grid-2" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="${prefix}-name">ชื่อ-นามสกุล *</label>
          <input id="${prefix}-name" class="form-control" type="text" required placeholder="เช่น กิตติพงศ์ ใจดี" value="${esc(runner.name || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="${prefix}-phone">เบอร์โทรศัพท์ (ใช้เข้าสู่ระบบ) *</label>
          <input id="${prefix}-phone" class="form-control tabular" type="tel" required placeholder="เช่น 0812345678" value="${esc(runner.phone || '')}" ${!isRegister && !isAdminEdit ? '' : ''} />
        </div>
      </div>

      <div class="grid grid-2 mt-2" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="${prefix}-team">ทีม / แผนก</label>
          <input id="${prefix}-team" class="form-control" type="text" list="aamb-team-list" placeholder="เช่น Team Alpha" value="${esc(runner.team || 'Team Wellness')}" />
          <datalist id="aamb-team-list">
            <option value="Team Alpha"></option>
            <option value="Team Wellness"></option>
            <option value="Team Cardio"></option>
            <option value="Team Runner"></option>
          </datalist>
        </div>
        ${isAdminEdit ? `
        <div class="form-group">
          <label class="form-label" for="${prefix}-bib">หมายเลข BIB</label>
          <input id="${prefix}-bib" class="form-control tabular" type="text" placeholder="AAMB-001" value="${esc(runner.bib || '')}" />
        </div>` : `
        <div class="form-group">
          <label class="form-label" for="${prefix}-goal-preset">เป้าหมายระยะทาง</label>
          <select id="${prefix}-goal-preset" class="form-control">
            ${renderGoalSelectOptions(goalVal)}
          </select>
        </div>`}
      </div>

      ${isAdminEdit ? `
      <div class="grid grid-2 mt-2" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="${prefix}-goal-preset">เป้าหมายระยะทาง</label>
          <select id="${prefix}-goal-preset" class="form-control">
            ${renderGoalSelectOptions(goalVal)}
          </select>
        </div>
        <div class="form-group" id="${prefix}-custom-goal-wrap" style="display:${isCustomGoal ? 'flex' : 'none'};">
          <label class="form-label" for="${prefix}-goal-custom">ระยะทางเป้าหมาย (กม.)</label>
          <input id="${prefix}-goal-custom" class="form-control tabular" type="number" step="0.1" min="1" value="${esc(goalVal)}" />
        </div>
      </div>` : `
      <div class="form-group mt-2" id="${prefix}-custom-goal-wrap" style="display:${isCustomGoal ? 'flex' : 'none'};">
        <label class="form-label" for="${prefix}-goal-custom">ระบุระยะทางเป้าหมายเอง (กม.)</label>
        <input id="${prefix}-goal-custom" class="form-control tabular" type="number" step="0.1" min="1" value="${esc(goalVal)}" />
      </div>`}

      <div class="grid grid-3 mt-2" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="${prefix}-age">อายุ (ปี) *</label>
          <input id="${prefix}-age" class="form-control tabular" type="number" min="5" max="110" required placeholder="30" value="${esc(runner.age || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="${prefix}-weight">น้ำหนัก (กก.) *</label>
          <input id="${prefix}-weight" class="form-control tabular" type="number" step="0.1" min="20" max="250" required placeholder="65" value="${esc(runner.weightKg || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="${prefix}-height">ส่วนสูง (ซม.) *</label>
          <input id="${prefix}-height" class="form-control tabular" type="number" step="0.1" min="80" max="250" required placeholder="170" value="${esc(runner.heightCm || '')}" />
        </div>
      </div>

      ${renderBmiPreviewHtml(runner.weightKg, runner.heightCm, `${prefix}-bmi`)}
    `;
  }

  function bindProfileFields(prefix = 'prof') {
    bindBmiPreview(`${prefix}-weight`, `${prefix}-height`, `${prefix}-bmi`);
    const sel = document.getElementById(`${prefix}-goal-preset`);
    const customWrap = document.getElementById(`${prefix}-custom-goal-wrap`);
    if (sel && customWrap) {
      sel.addEventListener('change', () => {
        customWrap.style.display = sel.value === 'custom' ? 'flex' : 'none';
      });
    }
  }

  function readProfileFields(prefix = 'prof', includeBib = false) {
    const name = document.getElementById(`${prefix}-name`).value.trim();
    const phoneRaw = document.getElementById(`${prefix}-phone`).value.trim();
    const phone = ns.utils.normalizePhone(phoneRaw);
    const team = document.getElementById(`${prefix}-team`).value.trim() || 'General';
    const sel = document.getElementById(`${prefix}-goal-preset`).value;
    const customVal = Number(document.getElementById(`${prefix}-goal-custom`)?.value || 21.1);
    const goalKm = sel === 'custom' ? Math.max(1, customVal || 21.1) : Number(sel);
    const age = Number(document.getElementById(`${prefix}-age`).value);
    const weightKg = Number(document.getElementById(`${prefix}-weight`).value);
    const heightCm = Number(document.getElementById(`${prefix}-height`).value);

    const result = { name, phone, team, goalKm, age, weightKg, heightCm };
    if (includeBib) {
      result.bib = document.getElementById(`${prefix}-bib`)?.value.trim() || '';
    }
    return result;
  }

  function renderAuthPage(state, actions) {
    const esc = ns.utils.escapeHtml;
    const authMode = state.authMode || 'login';
    const sampleRunners = state.db.runners.slice(0, 5);

    return `
      <div class="auth-page">
        <div class="auth-container">
          <div class="auth-hero">
            <div>
              <div class="flex-center" style="gap:12px;">
                <div class="brand-logo" style="width:48px; height:48px; font-size:20px;">AA</div>
                <div>
                  <div style="font-size:12px; text-transform:uppercase; letter-spacing:0.08em; color:#fdba74; font-weight:700;">Virtual Run &amp; Health</div>
                  <h1 style="margin:0; font-size:24px; line-height:1.2;">AAMB Virtual Run &amp; Health Challenge</h1>
                </div>
              </div>
              <p style="color:#cbd5e1; margin-top:16px; font-size:14.5px;">
                ระบบกิจกรรมวิ่งสะสมระยะทางและดูแลสุขภาพกำลังพล กองพันซ่อมบำรุงเครื่องบินทหารบก ส่งผลการวิ่งพร้อมหลักฐาน คำนวณ Pace, แคลอรีตามน้ำหนักจริง และติดตามค่า BMI แบบเรียลไทม์
              </p>
              <div style="display:grid; gap:10px; margin-top:22px;">
                <div style="background:rgba(255,255,255,0.07); padding:12px 14px; border-radius:12px; font-size:13px;">
                  🏅 <strong>สะสมระยะทางพิชิตเหรียญ:</strong> 10K / 21.1K / 42.195K / 100K
                </div>
                <div style="background:rgba(255,255,255,0.07); padding:12px 14px; border-radius:12px; font-size:13px;">
                  ❤️ <strong>ข้อมูลสุขภาพ &amp; BMI:</strong> คำนวณ BMI และแคลอรีจากการวิ่งอย่างแม่นยำ
                </div>
                <div style="background:rgba(255,255,255,0.07); padding:12px 14px; border-radius:12px; font-size:13px;">
                  📊 <strong>Leaderboard &amp; Google Sheets:</strong> อันดับทีม พีเดียม และซิงค์ชีทออนไลน์
                </div>
              </div>
            </div>

            <div style="margin-top:24px; padding-top:16px; border-top:1px solid rgba(255,255,255,0.12); font-size:12px; color:#94a3b8;">
              <div>นักวิ่งลงทะเบียนแล้ว ${state.db.runners.length} คน • ผลการวิ่งทั้งหมด ${state.db.runs.length} รายการ</div>
              <div style="margin-top:6px; color:${state.syncMode === 'local-only' ? '#fcd34d' : '#86efac'}; font-weight:600;">
                ${state.syncMode === 'local-server'
                  ? '🟢 เชื่อมต่อเซิร์ฟเวอร์กลางแล้ว (ข้อมูลส่งถึง Admin อัตโนมัติ)'
                  : state.syncMode === 'google-sheets'
                  ? '☁️ เชื่อมต่อระบบกลาง Google Sheets แล้ว (ส่งถึง Admin อัตโนมัติ)'
                  : '💾 โหมดใช้งานเฉพาะเครื่อง (ตั้งค่าเซิร์ฟเวอร์กลางหรือ Google Sheets ได้ในหน้า Admin)'}
              </div>
            </div>
          </div>

          <div class="auth-card">
            <div class="auth-tabs">
              <button type="button" class="auth-tab ${authMode === 'login' ? 'active' : ''}" data-auth-tab="login">เข้าสู่ระบบนักวิ่ง</button>
              <button type="button" class="auth-tab ${authMode === 'register' ? 'active' : ''}" data-auth-tab="register">ลงทะเบียนใหม่</button>
              <button type="button" class="auth-tab ${authMode === 'admin' ? 'active' : ''}" data-auth-tab="admin">ผู้ดูแลระบบ</button>
            </div>

            ${authMode === 'login' ? `
              <form id="login-form">
                <h2 style="margin:0 0 6px; font-size:20px;">เข้าสู่ระบบด้วยเบอร์โทรศัพท์</h2>
                <p class="text-sm text-muted" style="margin:0 0 18px;">กรอกเบอร์โทรศัพท์ที่ลงทะเบียนไว้เพื่อดูสถิติและส่งผลการวิ่งของคุณ</p>

                <div class="form-group">
                  <label class="form-label" for="login-phone">เบอร์โทรศัพท์</label>
                  <input id="login-phone" class="form-control tabular" type="tel" required placeholder="เช่น 0812345678" autofocus />
                </div>

                <button type="submit" class="btn btn-primary btn-lg mt-3" style="width:100%;">เข้าสู่ระบบนักวิ่ง</button>

                ${sampleRunners.length > 0 ? `
                  <div class="mt-4" style="padding-top:16px; border-top:1px solid var(--border);">
                    <div class="text-xs text-muted font-bold mb-2">บัญชีตัวอย่างในระบบ (คลิกเพื่อทดลองเข้าใช้งานทันที):</div>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                      ${sampleRunners.map((r) => `
                        <button type="button" class="quick-runner-chip" data-quick-phone="${esc(r.phone)}">
                          <span>🏃 ${esc(r.name)}</span>
                          <span class="text-muted tabular">${esc(r.phone)}</span>
                        </button>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
              </form>
            ` : ''}

            ${authMode === 'register' ? `
              <form id="register-form">
                <h2 style="margin:0 0 6px; font-size:20px;">ลงทะเบียนนักวิ่งใหม่</h2>
                <p class="text-sm text-muted" style="margin:0 0 16px;">กรอกข้อมูลส่วนตัวและข้อมูลสุขภาพเพื่อคำนวณ BMI และแคลอรี</p>
                ${renderProfileFieldsHtml({ goalKm: 21.1, team: 'Team Wellness' }, { isRegister: true, prefix: 'reg' })}
                <button type="submit" class="btn btn-primary btn-lg mt-3" style="width:100%;">สมัครเข้าร่วมกิจกรรม</button>
              </form>
            ` : ''}

            ${authMode === 'admin' ? `
              <form id="admin-login-form">
                <h2 style="margin:0 0 6px; font-size:20px;">โหมดผู้ดูแลระบบ (Admin)</h2>
                <p class="text-sm text-muted" style="margin:0 0 18px;">สำหรับคณะผู้จัดงานในการตรวจสอบอนุมัติผลวิ่ง จัดการ BIB และออกรายงาน Sheet</p>

                <div class="form-group">
                  <label class="form-label" for="admin-pin">รหัส PIN ผู้ดูแลระบบ</label>
                  <input id="admin-pin" class="form-control tabular" type="password" required placeholder="กรอก Admin PIN" />
                  <div class="form-hint">รหัส PIN : <code></code></div> 
                </div>

                <button type="submit" class="btn btn-primary btn-lg mt-3" style="width:100%;">เข้าสู่ระบบผู้ดูแล (Admin Dashboard)</button>
              </form>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  ns.viewsAuth = {
    renderAuthPage,
    renderProfileFieldsHtml,
    bindProfileFields,
    readProfileFields
  };
})(window.AAMB);
