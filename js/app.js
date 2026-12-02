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
