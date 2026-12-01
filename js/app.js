window.AAMB = window.AAMB || {};

(function (ns) {
  const u = ns.utils;
  const st = ns.storage;

  const state = {
    db: st.loadDB(),
    session: st.loadSession(), // { role: 'runner' | 'admin' | null, runnerId: string | null }
    authMode: 'login',         // 'login' | 'register' | 'admin'
    activeTab: 'dashboard',    // 'dashboard' | 'submit' | 'history' | 'leaderboard' | 'reports' | 'admin-verify' | 'admin-runners'
    editingRunId: null,
    syncMode: 'local-only',    // 'local-server' | 'google-sheets' | 'local-only'
    isSyncing: false,
    lastSyncAt: null,
    filters: {
      historyStatus: 'all',
      historySearch: '',
      adminVerifyStatus: 'pending',
      adminRunnerSearch: '',
      adminTeamFilter: 'all',
      lbTeam: 'all',
      lbMode: 'individual'
    }
  };

  function getCurrentRunner() {
    if (!state.session.runnerId) return null;
    return state.db.runners.find((r) => r.id === state.session.runnerId) || null;
  }

  function isAdmin() {
    return state.session.role === 'admin';
  }

  function persist() {
    st.saveDB(state.db);
  }

  function persistSession() {
    st.saveSession(state.session);
  }

  function applyCentralDb(centralDb) {
    if (!centralDb || !Array.isArray(centralDb.runners) || !Array.isArray(centralDb.runs)) return;
    const savedGasUrl = state.db.settings.appsScriptUrl || '';
    state.db = {
      runners: centralDb.runners,
      runs: centralDb.runs,
      settings: Object.assign(
        { eventName: 'AAMB Virtual Run & Health Challenge', appsScriptUrl: savedGasUrl },
        centralDb.settings || {},
        savedGasUrl ? { appsScriptUrl: savedGasUrl } : {}
      )
    };
    state.lastSyncAt = new Date().toISOString();
    persist();
  }

  async function syncAction(payload, { silent = false } = {}) {
    const gasUrl = (state.db.settings.appsScriptUrl || '').trim();
    if (state.syncMode === 'local-server') {
      try {
        state.isSyncing = true;
        const resp = await fetch('/api/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await resp.json();
        if (data && data.ok && data.db) {
          applyCentralDb(data.db);
        } else if (!silent && data && data.error) {
          u.showToast(`ซิงค์ข้อมูลกลางไม่สำเร็จ: ${data.error}`, 'warning');
        }
      } catch (err) {
        if (!silent) u.showToast('ไม่สามารถส่งข้อมูลไปเซิร์ฟเวอร์กลางได้ (บันทึกในเครื่องแล้ว)', 'warning');
      } finally {
        state.isSyncing = false;
      }
      return;
    }

    if (gasUrl) {
      try {
        state.isSyncing = true;
        const resp = await fetch(gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
        const data = await resp.json();
        if (data && data.ok && data.db) {
          applyCentralDb(data.db);
        } else if (!silent && data && data.error) {
          u.showToast(`ส่งข้อมูลเข้า Google Sheet ไม่สำเร็จ: ${data.error}`, 'warning');
        }
      } catch (err) {
        if (!silent) u.showToast('ส่งข้อมูลเข้า Google Sheet ไม่สำเร็จ (บันทึกในเครื่องไว้แล้ว)', 'warning');
      } finally {
        state.isSyncing = false;
      }
    }
  }

  async function refreshFromCentral(silent = false) {
    const gasUrl = (state.db.settings.appsScriptUrl || '').trim();
    if (state.syncMode === 'local-server') {
      try {
        const resp = await fetch('/api/db', { cache: 'no-store' });
        const data = await resp.json();
        if (data && data.ok && data.initialized && data.db) {
          applyCentralDb(data.db);
          if (!silent) u.showToast('อัปเดตข้อมูลล่าสุดจากเซิร์ฟเวอร์กลางแล้ว', 'success');
          safeRenderIfIdle();
        }
      } catch {
        if (!silent) u.showToast('ไม่สามารถดึงข้อมูลจากเซิร์ฟเวอร์กลางได้', 'error');
      }
      return;
    }

    if (gasUrl) {
      try {
        const resp = await fetch(gasUrl);
        const data = await resp.json();
        const remoteDb = data && (data.db || data.rawDb);
        if (data && data.ok && remoteDb) {
          applyCentralDb(remoteDb);
          if (!silent) u.showToast('ดึงข้อมูลล่าสุดจากศูนย์กลาง Google Sheets แล้ว', 'success');
          safeRenderIfIdle();
        }
      } catch {
        if (!silent) u.showToast('ไม่สามารถดึงข้อมูลจาก Google Sheets ได้', 'error');
      }
    }
  }

  function safeRenderIfIdle() {
    const modalOpen = document.getElementById('modal-root')?.innerHTML.trim();
    const lightboxOpen = document.getElementById('lightbox-root')?.innerHTML.trim();
    const activeTag = document.activeElement?.tagName;
    if (modalOpen || lightboxOpen || activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
      return;
    }
    render();
  }

  async function initCentralSync() {
    const urlApi = st.getApiParamFromUrl();
    if (urlApi) {
      state.db.settings.appsScriptUrl = urlApi;
      persist();
    }

    const hasLocalServer = await st.detectLocalServer();
    if (hasLocalServer) {
      state.syncMode = 'local-server';
      try {
        const resp = await fetch('/api/db', { cache: 'no-store' });
        const data = await resp.json();
        if (data && data.ok) {
          if (data.initialized && data.db) {
            applyCentralDb(data.db);
          } else {
            await syncAction({ action: 'initIfEmpty', db: state.db }, { silent: true });
          }
        }
      } catch {}
      render();
      return;
    }

    if (state.db.settings.appsScriptUrl) {
      state.syncMode = 'google-sheets';
      render();
      try {
        const resp = await fetch(state.db.settings.appsScriptUrl);
        const data = await resp.json();
        const remoteDb = data && (data.db || data.rawDb);
        if (data && data.ok && remoteDb && Array.isArray(remoteDb.runners)) {
          if (remoteDb.runners.length > 0 || remoteDb.runs.length > 0) {
            applyCentralDb(remoteDb);
            safeRenderIfIdle();
          }
        }
      } catch {}
    } else {
      state.syncMode = 'local-only';
    }
  }

  function ensureValidView() {
    const runner = getCurrentRunner();
    if (!runner && !isAdmin()) {
      state.session = { role: null, runnerId: null };
      return;
    }
    if (isAdmin()) {
      const adminAllowed = ['admin-verify', 'admin-runners', 'leaderboard', 'reports'];
      if (!adminAllowed.includes(state.activeTab)) {
        state.activeTab = 'admin-verify';
      }
    } else {
      const runnerAllowed = ['dashboard', 'submit', 'history', 'leaderboard', 'reports'];
      if (!runnerAllowed.includes(state.activeTab)) {
        state.activeTab = 'dashboard';
      }
    }
  }

  function render(preserveFocusId = null) {
    ensureValidView();
    const root = document.getElementById('app');
    const runner = getCurrentRunner();

    // Restore focus metadata if re-rendering during search typing
    let selStart = null;
    let selEnd = null;
    if (preserveFocusId) {
      const activeEl = document.getElementById(preserveFocusId);
      if (activeEl && typeof activeEl.selectionStart === 'number') {
        selStart = activeEl.selectionStart;
        selEnd = activeEl.selectionEnd;
      }
    }

    if (!runner && !isAdmin()) {
      root.innerHTML = ns.viewsAuth.renderAuthPage(state);
      bindAuthEvents();
      return;
    }

    const pendingCount = state.db.runs.filter((r) => r.status === 'pending').length;

    const tabs = isAdmin()
      ? [
          { id: 'admin-verify', label: '🛡️ ตรวจผล & อนุมัติ', badge: pendingCount > 0 ? pendingCount : null },
          { id: 'admin-runners', label: '👥 จัดการนักวิ่ง & สุขภาพ' },
          { id: 'leaderboard', label: '🏆 Leaderboard' },
          { id: 'reports', label: '📊 รายงาน / Sheets' }
        ]
      : [
          { id: 'dashboard', label: '📊 Dashboard' },
          { id: 'submit', label: state.editingRunId ? '✏️ แก้ไขผลวิ่ง' : '🏃 ส่งผลการวิ่ง' },
          { id: 'history', label: '📜 ประวัติการวิ่ง' },
          { id: 'leaderboard', label: '🏆 Leaderboard' },
          { id: 'reports', label: '📊 รายงาน / Sheets' }
        ];

    let viewHtml = '';
    if (state.activeTab === 'dashboard' && runner) {
      viewHtml = ns.viewsRunner.renderRunnerDashboard(runner, state.db);
    } else if (state.activeTab === 'submit' && runner) {
      const editingRun = state.editingRunId
        ? state.db.runs.find((r) => r.id === state.editingRunId && r.runnerId === runner.id) || null
        : null;
      viewHtml = ns.viewsRunner.renderSubmitRunView(runner, editingRun);
    } else if (state.activeTab === 'history' && runner) {
      viewHtml = ns.viewsRunner.renderRunHistoryView(runner, state.db, state.filters);
    } else if (state.activeTab === 'leaderboard') {
      viewHtml = ns.viewsLeaderboard.renderLeaderboardView(state.db, state.filters, runner ? runner.id : null);
    } else if (state.activeTab === 'reports') {
      viewHtml = ns.viewsLeaderboard.renderReportsSheetsView(state.db);
    } else if (state.activeTab === 'admin-verify' && isAdmin()) {
      viewHtml = ns.viewsAdmin.renderAdminVerificationView(state.db, state.filters, { syncMode: state.syncMode });
    } else if (state.activeTab === 'admin-runners' && isAdmin()) {
      viewHtml = ns.viewsAdmin.renderAdminRunnersView(state.db, state.filters);
    }

    const syncPillLabel = state.syncMode === 'local-server'
      ? '🟢 เซิร์ฟเวอร์กลาง'
      : state.syncMode === 'google-sheets'
      ? '☁️ ซิงค์ Sheets'
      : '💾 ในเครื่อง';

    root.innerHTML = `
      <div class="app-shell">
        <header class="topbar">
          <div class="topbar-inner">
            <div class="brand">
              <div class="brand-logo">AA</div>
              <div>
                <div class="brand-title">AAMB Virtual Run &amp; Health Challenge</div>
                <div class="brand-sub">${isAdmin() ? 'โหมดผู้ดูแลระบบ (Admin Verification & Management)' : 'ระบบบันทึกผลการวิ่งและติดตามสุขภาพ'}</div>
              </div>
            </div>
            <div class="topbar-actions">
              <span class="badge" style="background:rgba(255,255,255,0.12); color:#e2e8f0; font-size:11.5px;">${syncPillLabel}</span>
              ${state.syncMode !== 'local-only' ? `<button type="button" class="btn btn-outline-light btn-sm" id="btn-top-refresh" title="ดึงข้อมูลล่าสุดจากศูนย์กลาง">🔄</button>` : ''}
              ${isAdmin() ? `
                <span class="admin-badge-top">🛡️ ผู้ดูแลระบบ (Admin)</span>
                ${runner ? `<button type="button" class="btn btn-outline-light btn-sm" id="btn-switch-to-runner">กลับหน้านักวิ่ง (${u.escapeHtml(runner.name)})</button>` : ''}
              ` : `
                <div class="user-pill">
                  <span class="bib-tag tabular">${u.escapeHtml(runner.bib)}</span>
                  <span><strong>${u.escapeHtml(runner.name)}</strong> <span style="color:#94a3b8;">(${u.escapeHtml(runner.team)})</span></span>
                </div>
                <button type="button" class="btn btn-outline-light btn-sm" id="btn-top-admin">🛡️ โหมด Admin</button>
              `}
              <button type="button" class="btn btn-outline-light btn-sm" id="btn-logout">ออกจากระบบ</button>
            </div>
          </div>
        </header>

        <nav class="nav-bar" aria-label="เมนูหลัก">
          <div class="nav-inner">
            ${tabs.map((t) => `
              <button type="button" class="nav-tab ${state.activeTab === t.id ? 'active' : ''}" data-nav="${t.id}">
                <span>${t.label}</span>
                ${t.badge ? `<span class="nav-badge tabular">${t.badge}</span>` : ''}
              </button>
            `).join('')}
          </div>
        </nav>

        <main class="main-content">
          ${viewHtml}
        </main>
      </div>
    `;

    bindShellEvents();
    bindViewEvents();

    if (preserveFocusId) {
      const el = document.getElementById(preserveFocusId);
      if (el) {
        el.focus();
        if (selStart !== null && typeof el.setSelectionRange === 'function') {
          el.setSelectionRange(selStart, selEnd);
        }
      }
    }
  }

  // ==================== Auth Bindings ====================
  function bindAuthEvents() {
    document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.authMode = btn.getAttribute('data-auth-tab');
        render();
      });
    });

    document.querySelectorAll('[data-quick-phone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const phone = btn.getAttribute('data-quick-phone');
        loginByPhone(phone);
      });
    });

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const phone = document.getElementById('login-phone').value;
        loginByPhone(phone);
      });
    }

    const regForm = document.getElementById('register-form');
    if (regForm) {
      ns.viewsAuth.bindProfileFields('reg');
      regForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = ns.viewsAuth.readProfileFields('reg', false);
        if (!data.name || data.phone.length < 9) {
          u.showToast('กรุณากรอกชื่อ-นามสกุล และเบอร์โทรศัพท์ให้ถูกต้อง (อย่างน้อย 9 หลัก)', 'error');
          return;
        }
        const dup = state.db.runners.find((r) => u.normalizePhone(r.phone) === data.phone);
        if (dup) {
          u.showToast('เบอร์โทรศัพท์นี้ลงทะเบียนไว้แล้ว กรุณาเข้าสู่ระบบแทน', 'warning');
          return;
        }
        if (!data.age || !data.weightKg || !data.heightCm) {
          u.showToast('กรุณากรอกอายุ น้ำหนัก และส่วนสูงให้ครบถ้วน', 'error');
          return;
        }

        const newRunner = {
          id: st.genId('runr'),
          bib: st.nextBib(state.db.runners),
          name: data.name,
          phone: data.phone,
          team: data.team,
          goalKm: data.goalKm,
          age: data.age,
          weightKg: data.weightKg,
          heightCm: data.heightCm,
          createdAt: new Date().toISOString(),
          healthHistory: []
        };
        u.recordHealthEdit(newRunner, null, { editedBy: 'runner', note: 'ลงทะเบียนเริ่มต้น', force: true });
        state.db.runners.push(newRunner);
        persist();
        state.session = { role: 'runner', runnerId: newRunner.id };
        persistSession();
        state.activeTab = 'dashboard';
        u.showToast(`ลงทะเบียนสำเร็จ! หมายเลข BIB ของคุณคือ ${newRunner.bib}`, 'success');
        syncAction({ action: 'upsertRunner', runner: newRunner });
        render();
      });
    }

    const adminForm = document.getElementById('admin-login-form');
    if (adminForm) {
      adminForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const pin = document.getElementById('admin-pin').value.trim();
        if (pin !== st.ADMIN_PIN) {
          u.showToast('รหัส PIN ผู้ดูแลระบบไม่ถูกต้อง', 'error');
          return;
        }
        state.session.role = 'admin';
        persistSession();
        state.activeTab = 'admin-verify';
        u.showToast('เข้าสู่โหมดผู้ดูแลระบบแล้ว', 'success');
        render();
      });
    }
  }

  function loginByPhone(rawPhone) {
    const phone = u.normalizePhone(rawPhone);
    const runner = state.db.runners.find((r) => u.normalizePhone(r.phone) === phone);
    if (!runner) {
      u.showToast('ไม่พบเบอร์โทรศัพท์นี้ในระบบ กรุณาลงทะเบียนใหม่', 'error');
      return;
    }
    state.session = { role: 'runner', runnerId: runner.id };
    persistSession();
    state.activeTab = 'dashboard';
    u.showToast(`ยินดีต้อนรับ ${runner.name} (${runner.bib})`, 'success');
    render();
  }

  // ==================== Shell Bindings ====================
  function bindShellEvents() {
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-nav');
        if (target !== 'submit') {
          state.editingRunId = null;
        }
        state.activeTab = target;
        render();
      });
    });

    const btnTopRefresh = document.getElementById('btn-top-refresh');
    if (btnTopRefresh) {
      btnTopRefresh.addEventListener('click', () => refreshFromCentral(false));
    }

    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', () => {
        state.session = { role: null, runnerId: null };
        state.editingRunId = null;
        state.authMode = 'login';
        st.clearSession();
        u.showToast('ออกจากระบบแล้ว', 'info');
        render();
      });
    }

    const btnTopAdmin = document.getElementById('btn-top-admin');
    if (btnTopAdmin) {
      btnTopAdmin.addEventListener('click', openAdminPinModal);
    }

    const btnSwitchRunner = document.getElementById('btn-switch-to-runner');
    if (btnSwitchRunner) {
      btnSwitchRunner.addEventListener('click', () => {
        state.session.role = 'runner';
        persistSession();
        state.activeTab = 'dashboard';
        render();
      });
    }

    // Lightbox triggers across any view
    document.querySelectorAll('[data-lightbox-src]').forEach((img) => {
      img.addEventListener('click', () => {
        u.openLightbox(img.getAttribute('data-lightbox-src'), u.escapeHtml(img.getAttribute('data-lightbox-cap') || ''));
      });
    });
  }

  function openAdminPinModal() {
    u.openModal(`
      <h3 style="margin:0 0 6px;">🛡️ เข้าสู่โหมดผู้ดูแลระบบ (Admin)</h3>
      <p class="text-sm text-muted" style="margin:0 0 16px;">กรอกรหัส PIN เพื่อเข้าสู่ศูนย์ตรวจผลและจัดการนักวิ่ง</p>
      <form id="modal-admin-pin-form">
        <div class="form-group">
          <label class="form-label" for="modal-admin-pin-input">Admin PIN</label>
          <input id="modal-admin-pin-input" class="form-control tabular" type="password" required placeholder="กรอกรหัส PIN (admin22022)" autofocus />
        </div>
        <div class="flex-between mt-3">
          <button type="button" class="btn btn-secondary" id="modal-cancel-btn">ยกเลิก</button>
          <button type="submit" class="btn btn-primary">ยืนยันเข้าสู่โหมด Admin</button>
        </div>
      </form>
    `);
    document.getElementById('modal-cancel-btn').addEventListener('click', u.closeModal);
    document.getElementById('modal-admin-pin-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const pin = document.getElementById('modal-admin-pin-input').value.trim();
      if (pin !== st.ADMIN_PIN) {
        u.showToast('รหัส PIN ไม่ถูกต้อง', 'error');
        return;
      }
      u.closeModal();
      state.session.role = 'admin';
      persistSession();
      state.activeTab = 'admin-verify';
      u.showToast('เข้าสู่โหมดผู้ดูแลระบบแล้ว', 'success');
      render();
    });
  }

  // ==================== View-Specific Bindings ====================
  function bindViewEvents() {
    if (state.activeTab === 'dashboard') bindDashboardEvents();
    else if (state.activeTab === 'submit') bindSubmitRunEvents();
    else if (state.activeTab === 'history') bindHistoryEvents();
    else if (state.activeTab === 'leaderboard') bindLeaderboardEvents();
    else if (state.activeTab === 'reports') bindReportsEvents();
    else if (state.activeTab === 'admin-verify') bindAdminVerifyEvents();
    else if (state.activeTab === 'admin-runners') bindAdminRunnersEvents();
  }

  // --- Dashboard ---
  function bindDashboardEvents() {
    const runner = getCurrentRunner();
    if (!runner) return;

    document.querySelectorAll('[data-quick-goal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        runner.goalKm = Number(btn.getAttribute('data-quick-goal'));
        persist();
        syncAction({ action: 'upsertRunner', runner });
        u.showToast(`อัปเดตเป้าหมายเป็น ${runner.goalKm} กม. แล้ว`, 'success');
        render();
      });
    });

    const btnGoal = document.getElementById('btn-change-goal');
    if (btnGoal) {
      btnGoal.addEventListener('click', () => openGoalModal(runner));
    }

    const btnEditProfile = document.getElementById('btn-edit-profile');
    if (btnEditProfile) {
      btnEditProfile.addEventListener('click', () => openRunnerEditModal(runner, false));
    }

    const btnLogHealthNow = document.getElementById('btn-log-health-now');
    if (btnLogHealthNow) {
      btnLogHealthNow.addEventListener('click', () => openRunnerEditModal(runner, false));
    }

    const btnViewAllHealth = document.getElementById('btn-view-all-health-history');
    if (btnViewAllHealth) {
      btnViewAllHealth.addEventListener('click', () => openHealthHistoryModal(runner));
    }
  }

  function openHealthHistoryModal(runner) {
    u.openModal(`
      <h3 style="margin:0 0 6px;">📈 ประวัติข้อมูลสุขภาพ &amp; ค่า BMI — ${u.escapeHtml(runner.name)} (${u.escapeHtml(runner.bib)})</h3>
      <p class="text-sm text-muted" style="margin:0 0 14px;">บันทึกอายุ น้ำหนัก ส่วนสูง และค่า BMI ทุกครั้งที่มีการแก้ไขข้อมูล</p>
      ${u.renderHealthHistoryTableHtml(runner, 0)}
      <div class="flex-between mt-3">
        <span class="text-xs text-muted">ทั้งหมด ${u.getHealthHistory(runner).length} รายการ</span>
        <button type="button" class="btn btn-secondary" id="hlth-modal-close">ปิดหน้าต่าง</button>
      </div>
    `, true);
    document.getElementById('hlth-modal-close').addEventListener('click', u.closeModal);
  }

  function openGoalModal(runner) {
    u.openModal(`
      <h3 style="margin:0 0 6px;">🎯 ปรับเป้าหมายระยะทางส่วนตัว</h3>
      <p class="text-sm text-muted" style="margin:0 0 16px;">เลือกระยะมาตรฐาน หรือกำหนดระยะทางด้วยตนเอง (กม.)</p>
      <form id="goal-modal-form">
        <div class="form-group">
          <label class="form-label" for="goal-modal-input">เป้าหมายระยะทาง (กม.)</label>
          <input id="goal-modal-input" class="form-control tabular" type="number" step="0.1" min="1" max="5000" required value="${u.escapeHtml(runner.goalKm || 21.1)}" />
        </div>
        <div class="flex-between mt-3">
          <button type="button" class="btn btn-secondary" id="goal-modal-cancel">ยกเลิก</button>
          <button type="submit" class="btn btn-primary">บันทึกเป้าหมาย</button>
        </div>
      </form>
    `);
    document.getElementById('goal-modal-cancel').addEventListener('click', u.closeModal);
    document.getElementById('goal-modal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = Number(document.getElementById('goal-modal-input').value);
      if (!val || val < 1) {
        u.showToast('กรุณาระบุระยะทางอย่างน้อย 1 กม.', 'error');
        return;
      }
      runner.goalKm = val;
      persist();
      syncAction({ action: 'upsertRunner', runner });
      u.closeModal();
      u.showToast(`อัปเดตเป้าหมายเป็น ${val} กม. แล้ว`, 'success');
      render();
    });
  }

  function openRunnerEditModal(runner, isAdminEdit, isNewRunner = false) {
    const prefix = 'modal-prof';
    u.openModal(`
      <h3 style="margin:0 0 6px;">${isNewRunner ? '➕ เพิ่มนักวิ่งใหม่' : isAdminEdit ? `✏️ แก้ไขข้อมูลนักวิ่ง (${u.escapeHtml(runner.bib)})` : '✏️ แก้ไขข้อมูลส่วนตัว & สุขภาพ'}</h3>
      <p class="text-sm text-muted" style="margin:0 0 16px;">ข้อมูลน้ำหนักและส่วนสูงจะคำนวณค่า BMI แบบเรียลไทม์ และใช้วิเคราะห์การเผาผลาญแคลอรี</p>
      <form id="modal-profile-form">
        ${ns.viewsAuth.renderProfileFieldsHtml(runner, { isAdminEdit, isRegister: isNewRunner, prefix })}
        <div class="flex-between mt-3">
          <button type="button" class="btn btn-secondary" id="modal-prof-cancel">ยกเลิก</button>
          <button type="submit" class="btn btn-primary">💾 บันทึกข้อมูล</button>
        </div>
      </form>
    `, true);

    ns.viewsAuth.bindProfileFields(prefix);
    document.getElementById('modal-prof-cancel').addEventListener('click', u.closeModal);
    document.getElementById('modal-profile-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = ns.viewsAuth.readProfileFields(prefix, isAdminEdit);
      if (!data.name || data.phone.length < 9) {
        u.showToast('กรุณากรอกชื่อและเบอร์โทรศัพท์ให้ถูกต้อง (อย่างน้อย 9 หลัก)', 'error');
        return;
      }
      const dup = state.db.runners.find((r) => u.normalizePhone(r.phone) === data.phone && r.id !== runner.id);
      if (dup) {
        u.showToast(`เบอร์โทรนี้ซ้ำกับนักวิ่ง ${dup.name} (${dup.bib})`, 'error');
        return;
      }
      if (!data.age || !data.weightKg || !data.heightCm) {
        u.showToast('กรุณากรอกอายุ น้ำหนัก และส่วนสูงให้ครบถ้วน', 'error');
        return;
      }

      let targetRunner = runner;
      let healthRecorded = false;
      if (isNewRunner) {
        const created = {
          id: st.genId('runr'),
          bib: data.bib || st.nextBib(state.db.runners),
          name: data.name,
          phone: data.phone,
          team: data.team,
          goalKm: data.goalKm,
          age: data.age,
          weightKg: data.weightKg,
          heightCm: data.heightCm,
          createdAt: new Date().toISOString(),
          healthHistory: []
        };
        u.recordHealthEdit(created, null, {
          editedBy: isAdminEdit ? 'admin' : 'runner',
          note: 'ลงทะเบียนเริ่มต้น',
          force: true
        });
        state.db.runners.push(created);
        targetRunner = created;
        u.showToast(`เพิ่มนักวิ่ง ${created.name} (${created.bib}) เรียบร้อย`, 'success');
      } else {
        const prevHealth = {
          age: runner.age,
          weightKg: runner.weightKg,
          heightCm: runner.heightCm
        };
        runner.name = data.name;
        runner.phone = data.phone;
        runner.team = data.team;
        runner.goalKm = data.goalKm;
        runner.age = data.age;
        runner.weightKg = data.weightKg;
        runner.heightCm = data.heightCm;
        if (isAdminEdit && data.bib) {
          runner.bib = data.bib;
        }
        healthRecorded = u.recordHealthEdit(runner, prevHealth, {
          editedBy: isAdminEdit ? 'admin' : 'runner',
          note: isAdminEdit ? 'แอดมินแก้ไขข้อมูลสุขภาพ' : 'นักวิ่งอัปเดตข้อมูลสุขภาพ'
        });
        u.showToast(
          healthRecorded
            ? 'บันทึกข้อมูลส่วนตัวและเพิ่มประวัติสุขภาพ & BMI เรียบร้อยแล้ว'
            : 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว',
          'success'
        );
      }

      persist();
      syncAction({ action: 'upsertRunner', runner: targetRunner });
      u.closeModal();
      render();
    });
  }

  // --- Submit Run ---
  function bindSubmitRunEvents() {
    const runner = getCurrentRunner();
    if (!runner) return;

    const distEl = document.getElementById('run-distance');
    const hEl = document.getElementById('run-hours');
    const mEl = document.getElementById('run-mins');
    const sEl = document.getElementById('run-secs');
    const paceValEl = document.getElementById('calc-pace-val');
    const calValEl = document.getElementById('calc-cal-val');
    const paceWarnEl = document.getElementById('calc-pace-warn');
    const activityRadios = document.querySelectorAll('input[name="activityType"]');

    const getActivityType = () => {
      const checked = document.querySelector('input[name="activityType"]:checked');
      return checked && checked.value === 'walk' ? 'walk' : 'run';
    };

    const getDurationSec = () => {
      const h = Math.max(0, Number(hEl.value) || 0);
      const m = Math.max(0, Number(mEl.value) || 0);
      const s = Math.max(0, Number(sEl.value) || 0);
      return h * 3600 + m * 60 + s;
    };

    const updateLiveCalc = () => {
      const dist = Number(distEl.value) || 0;
      const durSec = getDurationSec();
      const actType = getActivityType();
      const paceSec = u.calcPaceSecondsPerKm(dist, durSec);
      const cal = u.calcCalories(dist, durSec, runner.weightKg, actType);
      paceValEl.textContent = u.formatPace(paceSec);
      calValEl.textContent = cal.toLocaleString();
      paceWarnEl.style.display = u.isPaceSuspicious(paceSec) ? 'flex' : 'none';
    };

    [distEl, hEl, mEl, sEl].forEach((el) => el.addEventListener('input', updateLiveCalc));
    activityRadios.forEach((radio) => radio.addEventListener('change', updateLiveCalc));
    updateLiveCalc();

    // Proof Tabs
    const tabUpload = document.getElementById('tab-proof-upload');
    const tabUrl = document.getElementById('tab-proof-url');
    const uploadPanel = document.getElementById('proof-upload-panel');
    const urlPanel = document.getElementById('proof-url-panel');
    const finalInput = document.getElementById('run-image-final');
    const previewWrap = document.getElementById('proof-preview-wrap');
    const previewImg = document.getElementById('proof-preview-img');
    const urlInput = document.getElementById('run-image-url-input');
    const fileInput = document.getElementById('run-image-file');
    const compressInfo = document.getElementById('upload-compress-info');

    const setPreview = (src) => {
      finalInput.value = src || '';
      if (src) {
        previewImg.src = src;
        previewWrap.style.display = 'flex';
      } else {
        previewImg.src = '';
        previewWrap.style.display = 'none';
      }
    };

    tabUpload.addEventListener('click', () => {
      tabUpload.className = 'btn btn-sm btn-primary';
      tabUrl.className = 'btn btn-sm btn-secondary';
      uploadPanel.style.display = 'block';
      urlPanel.style.display = 'none';
    });

    tabUrl.addEventListener('click', () => {
      tabUrl.className = 'btn btn-sm btn-primary';
      tabUpload.className = 'btn btn-sm btn-secondary';
      uploadPanel.style.display = 'none';
      urlPanel.style.display = 'block';
    });

    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      try {
        compressInfo.textContent = 'กำลังย่อขนาดภาพอัตโนมัติ...';
        const res = await u.compressImageFile(file, 1000, 0.72);
        setPreview(res.dataUrl);
        compressInfo.textContent = `ย่อขนาดสำเร็จ (${res.width}×${res.height}px • ลดจาก ${res.originalSizeKB} KB เหลือ ${res.compressedSizeKB} KB)`;
        u.showToast('อัปโหลดและย่อขนาดรูปภาพเรียบร้อย', 'success');
      } catch (err) {
        u.showToast(err.message || 'ไม่สามารถประมวลผลรูปภาพได้', 'error');
        compressInfo.textContent = 'เกิดข้อผิดพลาดในการอ่านไฟล์รูป';
      }
    });

    urlInput.addEventListener('input', () => {
      const val = urlInput.value.trim();
      setPreview(val);
    });

    previewImg.addEventListener('click', () => {
      if (finalInput.value) u.openLightbox(finalInput.value, 'ตัวอย่างหลักฐานการวิ่ง');
    });

    document.getElementById('btn-clear-proof').addEventListener('click', () => {
      fileInput.value = '';
      urlInput.value = '';
      setPreview('');
    });

    const cancelEditBtn = document.getElementById('btn-cancel-edit-run');
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener('click', () => {
        state.editingRunId = null;
        state.activeTab = 'history';
        render();
      });
    }

    document.getElementById('submit-run-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const date = document.getElementById('run-date').value;
      const route = document.getElementById('run-route').value.trim();
      const distanceKm = Number(distEl.value);
      const durationSeconds = getDurationSec();
      const imageUrl = finalInput.value.trim();
      const notes = document.getElementById('run-notes').value.trim();

      if (!date || !route || !distanceKm || distanceKm <= 0) {
        u.showToast('กรุณากรอกวันที่ เส้นทาง และระยะทางให้ครบถ้วน', 'error');
        return;
      }
      if (durationSeconds <= 0) {
        u.showToast('กรุณาระบุเวลาที่ใช้ในการวิ่งให้มากกว่า 0 วินาที', 'error');
        return;
      }
      if (!imageUrl) {
        u.showToast('กรุณาแนบหลักฐานรูปภาพ (อัปโหลดไฟล์หรือวาง URL)', 'warning');
        return;
      }

      const activityType = getActivityType();
      const calories = u.calcCalories(distanceKm, durationSeconds, runner.weightKg, activityType);
      const editId = e.target.getAttribute('data-edit-id');

      let savedRun = null;
      if (editId) {
        const existing = state.db.runs.find((r) => r.id === editId && r.runnerId === runner.id);
        if (existing) {
          existing.activityType = activityType;
          existing.date = date;
          existing.route = route;
          existing.distanceKm = distanceKm;
          existing.durationSeconds = durationSeconds;
          existing.calories = calories;
          existing.imageUrl = imageUrl;
          existing.notes = notes;
          existing.status = 'pending';
          existing.rejectReason = '';
          existing.updatedAt = new Date().toISOString();
          savedRun = existing;
          u.showToast('บันทึกการแก้ไขและส่งตรวจสอบใหม่แล้ว', 'success');
        }
        state.editingRunId = null;
      } else {
        savedRun = {
          id: st.genId('run'),
          runnerId: runner.id,
          activityType,
          date,
          route,
          distanceKm,
          durationSeconds,
          calories,
          imageUrl,
          notes,
          status: 'pending',
          rejectReason: '',
          createdAt: new Date().toISOString()
        };
        state.db.runs.push(savedRun);
        u.showToast(`ส่งผล${u.getActivityInfo(activityType).label}สำเร็จ! สถานะ: รอตรวจสอบ (Pending)`, 'success');
      }

      persist();
      if (savedRun) {
        syncAction({ action: 'upsertRunner', runner }, { silent: true })
          .then(() => syncAction({ action: 'upsertRun', run: savedRun }));
      }
      state.activeTab = 'history';
      render();
    });
  }

  // --- Run History ---
  function bindHistoryEvents() {
    const runner = getCurrentRunner();
    if (!runner) return;

    document.querySelectorAll('[data-history-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.historyStatus = btn.getAttribute('data-history-status');
        render();
      });
    });

    const searchInput = document.getElementById('history-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.filters.historySearch = searchInput.value;
        render('history-search-input');
      });
    }

    document.querySelectorAll('[data-edit-run]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.editingRunId = btn.getAttribute('data-edit-run');
        state.activeTab = 'submit';
        render();
      });
    });

    document.querySelectorAll('[data-delete-run]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-run');
        const run = state.db.runs.find((r) => r.id === id && r.runnerId === runner.id);
        if (!run) return;
        if (!confirm(`ต้องการลบรายการวิ่ง "${run.route}" (${Number(run.distanceKm).toFixed(2)} กม.) ใช่หรือไม่?`)) return;
        state.db.runs = state.db.runs.filter((r) => r.id !== id);
        persist();
        syncAction({ action: 'deleteRun', runId: id });
        u.showToast('ลบรายการวิ่งเรียบร้อยแล้ว', 'info');
        render();
      });
    });

    // Export runner JSON
    const btnExpJson = document.getElementById('btn-export-my-json');
    if (btnExpJson) {
      btnExpJson.addEventListener('click', () => {
        const myRuns = state.db.runs.filter((r) => r.runnerId === runner.id);
        const payload = {
          exportedAt: new Date().toISOString(),
          app: 'AAMB Virtual Run',
          runner,
          runs: myRuns
        };
        u.downloadFile(`aamb-runs-${runner.bib}.json`, JSON.stringify(payload, null, 2), 'application/json');
        u.showToast('สำรองข้อมูล JSON เรียบร้อย', 'success');
      });
    }

    // Export runner CSV
    const btnExpCsv = document.getElementById('btn-export-my-csv');
    if (btnExpCsv) {
      btnExpCsv.addEventListener('click', () => {
        const myRuns = state.db.runs.filter((r) => r.runnerId === runner.id);
        const headers = ['BIB', 'Runner', 'Activity_Type', 'Date', 'Route', 'Distance_km', 'Duration', 'Pace', 'Calories', 'Status', 'Reject_Reason', 'Notes'];
        const rows = myRuns.map((r) => [
          runner.bib,
          runner.name,
          u.getActivityInfo(r.activityType).label,
          r.date,
          r.route,
          Number(r.distanceKm).toFixed(2),
          u.formatDuration(r.durationSeconds),
          u.formatPace(u.calcPaceSecondsPerKm(r.distanceKm, r.durationSeconds)),
          r.calories || 0,
          r.status,
          r.rejectReason || '',
          r.notes || ''
        ]);
        const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(u.csvEscape).join(',')).join('\r\n');
        u.downloadFile(`aamb-history-${runner.bib}.csv`, csv, 'text/csv;charset=utf-8;');
        u.showToast('ดาวน์โหลด CSV เรียบร้อย', 'success');
      });
    }

    // Import JSON
    const impInput = document.getElementById('input-import-my-json');
    if (impInput) {
      impInput.addEventListener('change', async () => {
        const file = impInput.files && impInput.files[0];
        if (!file) return;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          const incomingRuns = Array.isArray(parsed) ? parsed : Array.isArray(parsed.runs) ? parsed.runs : null;
          if (!incomingRuns) throw new Error('รูปแบบไฟล์ JSON ไม่ถูกต้อง');

          let added = 0;
          const importedList = [];
          const existingIds = new Set(state.db.runs.map((r) => r.id));
          incomingRuns.forEach((item) => {
            if (!item || !item.distanceKm || !item.date) return;
            const id = item.id && !existingIds.has(item.id) ? item.id : st.genId('run');
            const actType = item.activityType === 'walk' ? 'walk' : 'run';
            existingIds.add(id);
            const runObj = {
              id,
              runnerId: runner.id,
              activityType: actType,
              date: item.date,
              route: String(item.route || 'นำเข้าจากไฟล์'),
              distanceKm: Number(item.distanceKm) || 0,
              durationSeconds: Number(item.durationSeconds) || 0,
              calories: Number(item.calories) || u.calcCalories(item.distanceKm, item.durationSeconds, runner.weightKg, actType),
              imageUrl: item.imageUrl || '',
              notes: item.notes || '',
              status: ['approved', 'pending', 'rejected'].includes(item.status) ? item.status : 'pending',
              rejectReason: item.rejectReason || '',
              createdAt: item.createdAt || new Date().toISOString()
            };
            state.db.runs.push(runObj);
            importedList.push(runObj);
            added += 1;
          });
          persist();
          if (state.syncMode === 'local-server') {
            syncAction({ action: 'mergeData', data: { runners: [runner], runs: importedList } });
          } else if (state.db.settings.appsScriptUrl) {
            importedList.forEach((rn) => syncAction({ action: 'upsertRun', run: rn }, { silent: true }));
          }
          u.showToast(`นำเข้าข้อมูลวิ่งสำเร็จ ${added} รายการ`, 'success');
          render();
        } catch (err) {
          u.showToast(err.message || 'ไม่สามารถนำเข้าไฟล์ JSON ได้', 'error');
        }
      });
    }
  }

  // --- Admin Verification ---
  function bindAdminVerifyEvents() {
    const btnRefresh = document.getElementById('btn-admin-refresh-central');
    if (btnRefresh) {
      btnRefresh.addEventListener('click', () => refreshFromCentral(false));
    }

    const btnCopyInvite = document.getElementById('btn-admin-copy-invite');
    if (btnCopyInvite) {
      btnCopyInvite.addEventListener('click', async () => {
        const inviteUrl = st.buildRunnerInviteUrl(state.db.settings.appsScriptUrl);
        if (!inviteUrl) return;
        await copyTextToClipboard(inviteUrl);
        u.showToast('คัดลอกลิงก์สำหรับแจกนักวิ่งแล้ว! ส่งลิงก์นี้ให้ทุกคนใช้งานได้เลย', 'success');
      });
    }

    const mergeInput = document.getElementById('input-admin-merge-json');
    if (mergeInput) {
      mergeInput.addEventListener('change', async () => {
        const files = Array.from(mergeInput.files || []);
        if (files.length === 0) return;
        let totalRunners = 0;
        let totalRuns = 0;
        try {
          for (const file of files) {
            const parsed = JSON.parse(await file.text());
            const res = st.mergeIncomingData(state.db, parsed);
            state.db = res.db;
            totalRunners += res.addedRunners;
            totalRuns += res.addedRuns;
          }
          persist();
          if (state.syncMode === 'local-server') {
            await syncAction({ action: 'replaceAll', db: state.db });
          } else if (state.db.settings.appsScriptUrl) {
            const { runnerRows, runRows } = ns.viewsLeaderboard.buildReportTables(state.db);
            await syncAction({ action: 'replaceAll', db: state.db, runners: runnerRows, runs: runRows });
          }
          u.showToast(`รวมข้อมูลจากไฟล์สำเร็จ (เพิ่มนักวิ่ง ${totalRunners} คน, ผลวิ่ง ${totalRuns} รายการ)`, 'success');
          render();
        } catch (err) {
          u.showToast(err.message || 'ไม่สามารถอ่านไฟล์ JSON ที่นำเข้าได้', 'error');
        }
      });
    }

    document.querySelectorAll('[data-admin-verify-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.adminVerifyStatus = btn.getAttribute('data-admin-verify-status');
        render();
      });
    });

    document.querySelectorAll('[data-admin-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-admin-approve');
        const run = state.db.runs.find((r) => r.id === id);
        if (!run) return;
        run.status = 'approved';
        run.rejectReason = '';
        run.reviewedAt = new Date().toISOString();
        persist();
        syncAction({ action: 'upsertRun', run });
        u.showToast('อนุมัติผลการวิ่งเรียบร้อยแล้ว', 'success');
        render();
      });
    });

    document.querySelectorAll('[data-admin-reject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-admin-reject');
        const run = state.db.runs.find((r) => r.id === id);
        if (!run) return;
        openRejectModal(run);
      });
    });
  }

  function openRejectModal(run) {
    const presets = [
      'Pace เร็วผิดปกติ (< 2:30 นาที/กม.) กรุณาตรวจสอบข้อมูล',
      'ภาพหลักฐานไม่ชัดเจน หรือไม่เห็นตัวเลขระยะทาง/เวลา',
      'ข้อมูลระยะทางไม่ตรงกับภาพหลักฐาน',
      'ส่งซ้ำกับรายการก่อนหน้า'
    ];
    u.openModal(`
      <h3 style="margin:0 0 6px;">❌ ปฏิเสธผลการวิ่ง</h3>
      <p class="text-sm text-muted" style="margin:0 0 12px;">ระบุเหตุผลให้นักวิ่งทราบเพื่อแก้ไขและส่งใหม่ (${u.escapeHtml(run.route)} • ${Number(run.distanceKm).toFixed(2)} กม.)</p>
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
        ${presets.map((p) => `<button type="button" class="quick-runner-chip" data-reject-preset="${u.escapeHtml(p)}">${u.escapeHtml(p)}</button>`).join('')}
      </div>
      <form id="reject-reason-form">
        <div class="form-group">
          <label class="form-label" for="reject-reason-input">เหตุผลในการปฏิเสธ *</label>
          <textarea id="reject-reason-input" class="form-control" rows="3" required placeholder="พิมพ์เหตุผล..."></textarea>
        </div>
        <div class="flex-between mt-3">
          <button type="button" class="btn btn-secondary" id="reject-cancel-btn">ยกเลิก</button>
          <button type="submit" class="btn btn-danger">ยืนยันปฏิเสธรายการ</button>
        </div>
      </form>
    `);

    document.querySelectorAll('[data-reject-preset]').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.getElementById('reject-reason-input').value = chip.getAttribute('data-reject-preset');
      });
    });
    document.getElementById('reject-cancel-btn').addEventListener('click', u.closeModal);
    document.getElementById('reject-reason-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const reason = document.getElementById('reject-reason-input').value.trim();
      if (!reason) {
        u.showToast('กรุณาระบุเหตุผลในการปฏิเสธ', 'error');
        return;
      }
      run.status = 'rejected';
      run.rejectReason = reason;
      run.reviewedAt = new Date().toISOString();
      persist();
      syncAction({ action: 'upsertRun', run });
      u.closeModal();
      u.showToast('ปฏิเสธรายการพร้อมแจ้งเหตุผลแล้ว', 'info');
      render();
    });
  }

  // --- Admin Runners ---
  function bindAdminRunnersEvents() {
    const teamSel = document.getElementById('admin-team-filter');
    if (teamSel) {
      teamSel.addEventListener('change', () => {
        state.filters.adminTeamFilter = teamSel.value;
        render();
      });
    }

    const searchInput = document.getElementById('admin-runner-search');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.filters.adminRunnerSearch = searchInput.value;
        render('admin-runner-search');
      });
    }

    const btnAdd = document.getElementById('btn-admin-add-runner');
    if (btnAdd) {
      btnAdd.addEventListener('click', () => {
        openRunnerEditModal({
          bib: st.nextBib(state.db.runners),
          team: 'Team Wellness',
          goalKm: 21.1
        }, true, true);
      });
    }

    document.querySelectorAll('[data-admin-health-history]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-admin-health-history');
        const runner = state.db.runners.find((r) => r.id === id);
        if (runner) openHealthHistoryModal(runner);
      });
    });

    document.querySelectorAll('[data-admin-edit-runner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-admin-edit-runner');
        const runner = state.db.runners.find((r) => r.id === id);
        if (runner) openRunnerEditModal(runner, true, false);
      });
    });

    document.querySelectorAll('[data-admin-delete-runner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-admin-delete-runner');
        const runner = state.db.runners.find((r) => r.id === id);
        if (!runner) return;
        if (!confirm(`ต้องการลบบัญชีนักวิ่ง "${runner.name}" (${runner.bib}) และประวัติการวิ่งทั้งหมดของคนนี้ใช่หรือไม่?`)) return;
        state.db.runners = state.db.runners.filter((r) => r.id !== id);
        state.db.runs = state.db.runs.filter((r) => r.runnerId !== id);
        if (state.session.runnerId === id) state.session.runnerId = null;
        persist();
        persistSession();
        syncAction({ action: 'deleteRunner', runnerId: id });
        u.showToast(`ลบนักวิ่ง ${runner.name} เรียบร้อย`, 'info');
        render();
      });
    });

    // Full DB Export/Import/Reset
    const btnFullExp = document.getElementById('btn-admin-export-full-json');
    if (btnFullExp) {
      btnFullExp.addEventListener('click', () => {
        u.downloadFile(`aamb-full-backup-${u.todayISO()}.json`, JSON.stringify(state.db, null, 2), 'application/json');
        u.showToast('ดาวน์โหลดฐานข้อมูลทั้งหมด (JSON) แล้ว', 'success');
      });
    }

    const inpFullImp = document.getElementById('input-admin-import-full-json');
    if (inpFullImp) {
      inpFullImp.addEventListener('change', async () => {
        const file = inpFullImp.files && inpFullImp.files[0];
        if (!file) return;
        try {
          const parsed = JSON.parse(await file.text());
          if (!Array.isArray(parsed.runners) || !Array.isArray(parsed.runs)) {
            throw new Error('ไฟล์สำรองฐานข้อมูลต้องมี runners และ runs');
          }
          if (!confirm(`ยืนยันแทนที่ข้อมูลทั้งหมดด้วยไฟล์สำรอง (${parsed.runners.length} นักวิ่ง, ${parsed.runs.length} รายการวิ่ง)?`)) return;
          state.db = {
            runners: parsed.runners,
            runs: parsed.runs,
            settings: Object.assign({ eventName: 'AAMB Virtual Run & Health Challenge', appsScriptUrl: '' }, parsed.settings || {})
          };
          persist();
          syncAction({ action: 'replaceAll', db: state.db });
          u.showToast('กู้คืนฐานข้อมูลทั้งหมดสำเร็จ', 'success');
          render();
        } catch (err) {
          u.showToast(err.message || 'นำเข้าไฟล์ไม่สำเร็จ', 'error');
        }
      });
    }

    const btnReset = document.getElementById('btn-admin-reset-sample');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        if (!confirm('โหลดข้อมูลตัวอย่างเริ่มต้นใหม่ทั้งหมด? ข้อมูลปัจจุบันจะถูกแทนที่')) return;
        state.db = st.resetToSampleData();
        syncAction({ action: 'replaceAll', db: state.db });
        u.showToast('โหลดข้อมูลตัวอย่างเรียบร้อย', 'info');
        render();
      });
    }

    const btnClear = document.getElementById('btn-admin-clear-all');
    if (btnClear) {
      btnClear.addEventListener('click', () => {
        if (!confirm('⚠️ ยืนยันล้างข้อมูลนักวิ่งและผลการวิ่งทั้งหมดเพื่อเริ่มกิจกรรมจริง?')) return;
        state.db = st.clearAllData();
        state.session = { role: 'admin', runnerId: null };
        persistSession();
        syncAction({ action: 'replaceAll', db: state.db });
        u.showToast('ล้างข้อมูลทั้งหมดเรียบร้อย พร้อมรับสมัครนักวิ่งจริง', 'warning');
        render();
      });
    }
  }

  // --- Leaderboard ---
  function bindLeaderboardEvents() {
    const sel = document.getElementById('lb-team-filter');
    if (sel) {
      sel.addEventListener('change', () => {
        state.filters.lbTeam = sel.value;
        render();
      });
    }
    document.querySelectorAll('[data-lb-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.lbMode = btn.getAttribute('data-lb-mode');
        render();
      });
    });
  }

  // --- Reports & Google Sheets ---
  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  function bindReportsEvents() {
    const { runnerHeaders, runnerRows, runHeaders, runRows, healthHeaders, healthRows } = ns.viewsLeaderboard.buildReportTables(state.db);

    const toCsv = (headers, rows) =>
      '\uFEFF' + [headers, ...rows].map((row) => row.map(u.csvEscape).join(',')).join('\r\n');

    const toTsv = (headers, rows) =>
      [headers, ...rows]
        .map((row) => row.map((cell) => String(cell ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t'))
        .join('\n');

    document.getElementById('btn-download-csv-runners').addEventListener('click', () => {
      u.downloadFile(`aamb-runners-health-${u.todayISO()}.csv`, toCsv(runnerHeaders, runnerRows), 'text/csv;charset=utf-8;');
      u.showToast('ดาวน์โหลด CSV นักวิ่ง & สุขภาพเรียบร้อย', 'success');
    });

    document.getElementById('btn-download-csv-runs').addEventListener('click', () => {
      u.downloadFile(`aamb-all-runs-${u.todayISO()}.csv`, toCsv(runHeaders, runRows), 'text/csv;charset=utf-8;');
      u.showToast('ดาวน์โหลด CSV ประวัติการวิ่งทั้งหมดเรียบร้อย', 'success');
    });

    document.getElementById('btn-download-csv-health').addEventListener('click', () => {
      u.downloadFile(`aamb-health-history-${u.todayISO()}.csv`, toCsv(healthHeaders, healthRows), 'text/csv;charset=utf-8;');
      u.showToast('ดาวน์โหลด CSV ประวัติข้อมูลสุขภาพ & BMI เรียบร้อย', 'success');
    });

    document.getElementById('btn-copy-sheets-runners').addEventListener('click', async () => {
      try {
        await copyTextToClipboard(toTsv(runnerHeaders, runnerRows));
        u.showToast('คัดลอกตารางนักวิ่ง & สุขภาพแล้ว! เปิด Google Sheets แล้วกด Ctrl+V ได้เลย', 'success');
      } catch {
        u.showToast('ไม่สามารถคัดลอกอัตโนมัติได้', 'error');
      }
    });

    document.getElementById('btn-copy-sheets-runs').addEventListener('click', async () => {
      try {
        await copyTextToClipboard(toTsv(runHeaders, runRows));
        u.showToast('คัดลอกตารางประวัติการวิ่งแล้ว! กด Ctrl+V ลง Google Sheets ได้เลย', 'success');
      } catch {
        u.showToast('ไม่สามารถคัดลอกอัตโนมัติได้', 'error');
      }
    });

    document.getElementById('btn-copy-sheets-health').addEventListener('click', async () => {
      try {
        await copyTextToClipboard(toTsv(healthHeaders, healthRows));
        u.showToast('คัดลอกตารางประวัติสุขภาพ & BMI แล้ว! กด Ctrl+V ลง Google Sheets ได้เลย', 'success');
      } catch {
        u.showToast('ไม่สามารถคัดลอกอัตโนมัติได้', 'error');
      }
    });

    const urlInput = document.getElementById('gas-webapp-url');
    const statusEl = document.getElementById('gas-sync-status');

    document.getElementById('btn-save-gas-url').addEventListener('click', () => {
      const url = urlInput.value.trim();
      state.db.settings.appsScriptUrl = url;
      if (state.syncMode !== 'local-server') {
        state.syncMode = url ? 'google-sheets' : 'local-only';
      }
      persist();
      u.showToast('บันทึก Google Apps Script Web App URL แล้ว', 'success');
      render();
    });

    const btnCopyInvite = document.getElementById('btn-copy-invite-url');
    if (btnCopyInvite) {
      btnCopyInvite.addEventListener('click', async () => {
        const inviteUrl = document.getElementById('runner-invite-url-box').value;
        await copyTextToClipboard(inviteUrl);
        u.showToast('คัดลอกลิงก์สำหรับแจกนักวิ่งแล้ว! ทุกคนที่เปิดลิงก์นี้จะส่งข้อมูลถึง Admin อัตโนมัติ', 'success');
      });
    }

    document.getElementById('btn-view-gas-code').addEventListener('click', () => {
      u.openModal(`
        <h3 style="margin:0 0 6px;">📜 โค้ด Google Apps Script (Code.gs)</h3>
        <p class="text-sm text-muted" style="margin:0 0 12px;">คัดลอกโค้ดนี้ไปวางใน Google Sheet → Extensions → Apps Script แล้ว Deploy เป็น Web App (Anyone)</p>
        <div class="code-block" id="gas-code-pre">${u.escapeHtml(st.APPS_SCRIPT_CODE)}</div>
        <div class="flex-between mt-3">
          <button type="button" class="btn btn-secondary" id="gas-modal-close">ปิด</button>
          <button type="button" class="btn btn-primary" id="gas-modal-copy">📋 คัดลอกโค้ดทั้งหมด</button>
        </div>
      `, true);
      document.getElementById('gas-modal-close').addEventListener('click', u.closeModal);
      document.getElementById('gas-modal-copy').addEventListener('click', async () => {
        await copyTextToClipboard(st.APPS_SCRIPT_CODE);
        u.showToast('คัดลอกโค้ด Google Apps Script แล้ว', 'success');
      });
    });

    document.getElementById('btn-sync-push-sheets').addEventListener('click', async () => {
      const url = urlInput.value.trim();
      if (!url) {
        u.showToast('กรุณากรอก Google Apps Script Web App URL ก่อนซิงค์', 'warning');
        return;
      }
      state.db.settings.appsScriptUrl = url;
      if (state.syncMode !== 'local-server') {
        state.syncMode = 'google-sheets';
      }
      persist();
      statusEl.textContent = 'กำลังส่งข้อมูลขึ้น Google Sheets...';

      try {
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'replaceAll',
            runners: runnerRows,
            runs: runRows,
            healthHistory: healthRows,
            db: { runners: state.db.runners, runs: state.db.runs }
          })
        });
        const data = await resp.json();
        if (!data.ok) throw new Error(data.error || 'ซิงค์ไม่สำเร็จ');
        statusEl.textContent = `ซิงค์ขึ้น Google Sheets สำเร็จล่าสุด: ${new Date().toLocaleTimeString('th-TH')} (${state.db.runners.length} นักวิ่ง, ${state.db.runs.length} รายการ)`;
        u.showToast('ซิงค์ข้อมูลขึ้น Google Sheets สำเร็จ!', 'success');
      } catch (err) {
        statusEl.textContent = `เกิดข้อผิดพลาด: ${err.message}`;
        u.showToast(`ซิงค์ไม่สำเร็จ: ${err.message}`, 'error');
      }
    });

    document.getElementById('btn-sync-pull-sheets').addEventListener('click', async () => {
      const url = urlInput.value.trim();
      if (!url) {
        u.showToast('กรุณากรอก Google Apps Script Web App URL ก่อนดึงข้อมูล', 'warning');
        return;
      }
      state.db.settings.appsScriptUrl = url;
      if (state.syncMode !== 'local-server') {
        state.syncMode = 'google-sheets';
      }
      persist();
      statusEl.textContent = 'กำลังดึงข้อมูลจาก Google Sheets...';

      try {
        const resp = await fetch(url);
        const data = await resp.json();
        const remoteDb = data && (data.db || data.rawDb);
        if (!data.ok || !remoteDb) throw new Error(data.error || 'ไม่พบข้อมูลใน Google Sheets');
        applyCentralDb(remoteDb);
        u.showToast(`ดึงข้อมูลจาก Google Sheets สำเร็จ (${state.db.runners.length} นักวิ่ง)`, 'success');
        render();
      } catch (err) {
        statusEl.textContent = `เกิดข้อผิดพลาด: ${err.message}`;
        u.showToast(`ดึงข้อมูลไม่สำเร็จ: ${err.message}`, 'error');
      }
    });
  }

  // Boot app
  document.addEventListener('DOMContentLoaded', () => {
    render();
    initCentralSync();
    setInterval(() => {
      if (state.syncMode !== 'local-only' && ['admin-verify', 'admin-runners', 'leaderboard'].includes(state.activeTab)) {
        refreshFromCentral(true);
      }
    }, 15000);
  });
})(window.AAMB);
