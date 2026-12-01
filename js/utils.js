window.AAMB = window.AAMB || {};

(function (ns) {
  const MEDAL_TIERS = [
    { km: 10, short: '10K', icon: '🏅', title: '10K Finisher' },
    { km: 21.1, short: '21.1K', icon: '🥈', title: '21.1K Half Marathon' },
    { km: 42.195, short: '42.195K', icon: '🥇', title: '42.195K Full Marathon' },
    { km: 100, short: '100K', icon: '🏆', title: '100K Ultra Legend' }
  ];

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizePhone(raw) {
    return String(raw || '').replace(/[^\d]/g, '');
  }

  function formatPhone(phone) {
    const d = normalizePhone(phone);
    if (d.length === 10) {
      return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
    }
    if (d.length === 9) {
      return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`;
    }
    return phone || '-';
  }

  function todayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateThai(iso) {
    if (!iso) return '-';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const y = Number(parts[0]) + 543;
    const m = months[Number(parts[1]) - 1] || parts[1];
    const d = Number(parts[2]);
    return `${d} ${m} ${y}`;
  }

  function formatDuration(totalSeconds) {
    const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function formatDurationThai(totalSeconds) {
    const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h} ชม. ${m} นาที`;
    if (m > 0) return `${m} นาที ${s} วิ.`;
    return `${s} วินาที`;
  }

  function calcPaceSecondsPerKm(distanceKm, durationSeconds) {
    const d = Number(distanceKm) || 0;
    const t = Number(durationSeconds) || 0;
    if (d <= 0 || t <= 0) return 0;
    return t / d;
  }

  function formatPace(paceSecPerKm) {
    if (!paceSecPerKm || !isFinite(paceSecPerKm) || paceSecPerKm <= 0) return '--:--';
    const rounded = Math.round(paceSecPerKm);
    const mins = Math.floor(rounded / 60);
    const secs = rounded % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function isPaceSuspicious(paceSecPerKm) {
    // Flag pace faster than 2:30 min/km (< 150 sec/km)
    return paceSecPerKm > 0 && paceSecPerKm < 150;
  }

  const ACTIVITY_TYPES = {
    run: { key: 'run', label: 'แข่งวิ่ง', icon: '🏃', badgeClass: 'badge-info' },
    walk: { key: 'walk', label: 'แข่งเดิน', icon: '🚶', badgeClass: 'badge-success' }
  };

  function getActivityInfo(type) {
    return ACTIVITY_TYPES[type] || ACTIVITY_TYPES.run;
  }

  function calcCalories(distanceKm, durationSeconds, weightKg, activityType = 'run') {
    const d = Number(distanceKm) || 0;
    const t = Number(durationSeconds) || 0;
    const w = Number(weightKg) > 0 ? Number(weightKg) : 65;
    if (d <= 0) return 0;

    if (activityType === 'walk') {
      if (t <= 0) {
        return Math.round(0.75 * w * d);
      }
      const hours = t / 3600;
      const speedKmh = d / hours;
      // Walking expenditure: ~0.68-0.90 kcal/kg/km scaled smoothly with walking speed
      const kcalPerKgKm = Math.min(0.90, Math.max(0.68, 0.55 + speedKmh * 0.045));
      return Math.round(kcalPerKgKm * w * d);
    }

    if (t <= 0) {
      return Math.round(1.036 * w * d);
    }
    const hours = t / 3600;
    const speedKmh = d / hours;
    // Continuous ACSM-aligned expenditure: ~0.75-1.036 kcal/kg/km for slow jog, ~1.036 kcal/kg/km for running
    const kcalPerKgKm = speedKmh < 7.0
      ? Math.min(1.036, Math.max(0.65, 0.55 + speedKmh * 0.07))
      : 1.036;
    return Math.round(kcalPerKgKm * w * d);
  }

  function calcBMI(weightKg, heightCm) {
    const w = Number(weightKg);
    const h = Number(heightCm);
    if (!w || !h || w <= 0 || h <= 0) {
      return {
        value: null,
        formatted: '-',
        status: 'ยังไม่ระบุ',
        detail: 'กรุณากรอกน้ำหนักและส่วนสูง',
        badgeClass: 'badge-neutral',
        color: '#64748b',
        markerPercent: 32
      };
    }
    const hM = h / 100;
    const bmi = w / (hM * hM);
    const rounded = Math.round(bmi * 10) / 10;

    let status = 'ปกติ';
    let detail = 'สมส่วน สุขภาพดี';
    let badgeClass = 'badge-success';
    let color = '#10b981';

    if (bmi < 18.5) {
      status = 'ผอม';
      detail = 'น้ำหนักน้อยกว่าเกณฑ์';
      badgeClass = 'badge-info';
      color = '#0284c7';
    } else if (bmi < 23.0) {
      status = 'ปกติ';
      detail = 'สมส่วน (เกณฑ์เอเชีย)';
      badgeClass = 'badge-success';
      color = '#10b981';
    } else if (bmi < 25.0) {
      status = 'น้ำหนักเกิน';
      detail = 'ท้วม / เริ่มเกินเกณฑ์';
      badgeClass = 'badge-warning';
      color = '#d97706';
    } else if (bmi < 30.0) {
      status = 'อ้วน';
      detail = 'อ้วนระดับ 1';
      badgeClass = 'badge-danger';
      color = '#ef4444';
    } else {
      status = 'อ้วน';
      detail = 'อ้วนระดับ 2 (ควรดูแลใกล้ชิด)';
      badgeClass = 'badge-danger';
      color = '#dc2626';
    }

    // Piecewise linear position on 4-zone bar:
    // Zone 1 (0..20%): 14..18.5
    // Zone 2 (20..44%): 18.5..23
    // Zone 3 (44..58%): 23..25
    // Zone 4 (58..100%): 25..35
    let markerPercent = 0;
    if (bmi <= 14) markerPercent = 2;
    else if (bmi < 18.5) markerPercent = ((bmi - 14) / 4.5) * 20;
    else if (bmi < 23.0) markerPercent = 20 + ((bmi - 18.5) / 4.5) * 24;
    else if (bmi < 25.0) markerPercent = 44 + ((bmi - 23.0) / 2.0) * 14;
    else if (bmi < 35.0) markerPercent = 58 + ((bmi - 25.0) / 10.0) * 42;
    else markerPercent = 98;

    return {
      value: rounded,
      formatted: rounded.toFixed(1),
      status,
      detail,
      badgeClass,
      color,
      markerPercent: Math.max(2, Math.min(98, markerPercent))
    };
  }

  function getRunnerStats(runner, allRuns) {
    const myRuns = allRuns.filter((r) => r.runnerId === runner.id);
    const approved = myRuns.filter((r) => r.status === 'approved');
    const pending = myRuns.filter((r) => r.status === 'pending');
    const rejected = myRuns.filter((r) => r.status === 'rejected');

    const approvedKm = approved.reduce((s, r) => s + (Number(r.distanceKm) || 0), 0);
    const pendingKm = pending.reduce((s, r) => s + (Number(r.distanceKm) || 0), 0);
    const approvedSeconds = approved.reduce((s, r) => s + (Number(r.durationSeconds) || 0), 0);
    const totalCalories = approved.reduce((s, r) => s + (Number(r.calories) || 0), 0);
    const avgPaceSec = calcPaceSecondsPerKm(approvedKm, approvedSeconds);

    // Medal calculation
    let currentMedal = null;
    let nextMedal = MEDAL_TIERS[0];
    for (let i = 0; i < MEDAL_TIERS.length; i++) {
      if (approvedKm >= MEDAL_TIERS[i].km) {
        currentMedal = MEDAL_TIERS[i];
        nextMedal = MEDAL_TIERS[i + 1] || null;
      } else {
        nextMedal = MEDAL_TIERS[i];
        break;
      }
    }

    let bannerText = '';
    if (!currentMedal && nextMedal) {
      const rem = Math.max(0, nextMedal.km - approvedKm).toFixed(2);
      bannerText = `🏃 เริ่มต้นพิชิตระยะทาง (อีก ${rem} กม. ถึง ${nextMedal.icon} ${nextMedal.short})`;
    } else if (currentMedal && nextMedal) {
      const rem = Math.max(0, nextMedal.km - approvedKm).toFixed(2);
      bannerText = `${currentMedal.icon} ${currentMedal.title} (อีก ${rem} กม. ถึง ${nextMedal.short})`;
    } else if (currentMedal && !nextMedal) {
      bannerText = `${currentMedal.icon} ${currentMedal.title} — พิชิตครบทุกระดับแล้ว! (${approvedKm.toFixed(2)} กม.)`;
    }

    return {
      totalRuns: myRuns.length,
      approvedCount: approved.length,
      pendingCount: pending.length,
      rejectedCount: rejected.length,
      approvedKm,
      pendingKm,
      approvedSeconds,
      totalCalories,
      avgPaceSec,
      currentMedal,
      nextMedal,
      bannerText
    };
  }

  function compressImageFile(file, maxDim = 1000, quality = 0.72) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('กรุณาเลือกไฟล์รูปภาพที่ถูกต้อง'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error('ไฟล์รูปภาพเสียหายหรือเปิดไม่ได้'));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve({
            dataUrl,
            width: w,
            height: h,
            originalSizeKB: Math.round(file.size / 1024),
            compressedSizeKB: Math.round((dataUrl.length * 0.75) / 1024)
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3400);
  }

  function openModal(html, wide = false) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-panel ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
          ${html}
        </div>
      </div>
    `;
    const backdrop = document.getElementById('modal-backdrop');
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  function openLightbox(imageSrc, captionHtml = '') {
    const root = document.getElementById('lightbox-root');
    if (!root || !imageSrc) return;
    root.innerHTML = `
      <div class="lightbox-backdrop" id="lightbox-backdrop">
        <div style="display:flex; justify-content:flex-end; width:100%; max-width:960px; margin-bottom:10px;">
          <button type="button" class="btn btn-secondary btn-sm" id="lightbox-close-btn">✕ ปิดหน้าต่าง</button>
        </div>
        <img src="${escapeHtml(imageSrc)}" alt="หลักฐานการวิ่ง" class="lightbox-img" />
        ${captionHtml ? `<div style="color:#e2e8f0; margin-top:12px; font-size:13px; text-align:center;">${captionHtml}</div>` : ''}
      </div>
    `;
    const backdrop = document.getElementById('lightbox-backdrop');
    const closeBtn = document.getElementById('lightbox-close-btn');
    closeBtn.addEventListener('click', closeLightbox);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeLightbox();
    });
  }

  function closeLightbox() {
    const root = document.getElementById('lightbox-root');
    if (root) root.innerHTML = '';
  }

  function csvEscape(val) {
    const s = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function createSvgPlaceholder(title, subtitle) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="380" viewBox="0 0 600 380">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="100%" stop-color="#ea580c"/>
        </linearGradient>
      </defs>
      <rect width="600" height="380" fill="url(#g)" rx="16"/>
      <text x="40" y="75" fill="#fed7aa" font-family="sans-serif" font-size="20" font-weight="bold">AAMB VIRTUAL RUN PROOF</text>
      <text x="40" y="165" fill="#ffffff" font-family="sans-serif" font-size="44" font-weight="bold">${title}</text>
      <text x="40" y="220" fill="#e2e8f0" font-family="sans-serif" font-size="24">${subtitle}</text>
      <path d="M40 310 Q 150 250, 260 295 T 470 265 T 560 285" fill="none" stroke="#fb923c" stroke-width="6" stroke-linecap="round"/>
      <circle cx="40" cy="310" r="7" fill="#10b981"/>
      <circle cx="560" cy="285" r="7" fill="#ef4444"/>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  ns.utils = {
    MEDAL_TIERS,
    ACTIVITY_TYPES,
    getActivityInfo,
    escapeHtml,
    normalizePhone,
    formatPhone,
    todayISO,
    formatDateThai,
    formatDuration,
    formatDurationThai,
    calcPaceSecondsPerKm,
    formatPace,
    isPaceSuspicious,
    calcCalories,
    calcBMI,
    getRunnerStats,
    compressImageFile,
    showToast,
    openModal,
    closeModal,
    openLightbox,
    closeLightbox,
    csvEscape,
    downloadFile,
    createSvgPlaceholder
  };
})(window.AAMB);
