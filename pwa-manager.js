/* =========================================================================
   放置天堂：神話開端 — PWA 強化管理模組 (v4.40-pwa-enhance)
   功能：
   1. Service Worker 註冊＋背景偵測新版（戰鬥中絕不打斷；下次進遊戲／回村安全自動更新）
   2. 持久化存檔保護（navigator.storage.persist）與狀態顯示
   3. 掛機防螢幕休眠（Screen Wake Lock API：預設關閉，可手動開啟，並於黑屏省電掛機時自動聯動）
   4. Android / 桌機一鍵安裝提示按鈕（beforeinstallprompt）
   5. 一鍵檢查更新／重置程式快取（只清 SW 快取，絕不動 localStorage 存檔）
   ========================================================================= */
(function () {
  if (typeof window === 'undefined' || window.PwaManager) return;

  const PWA_VERSION = 'v4.57-relic-tier-subaffix';
  const WAKELOCK_KEY = 'myth_pwa_wakelock';
  const RELOAD_GUARD_KEY = 'myth_pwa_sw_reloaded_at';
  const BOOT_AT = Date.now();
  const IS_WIKI = /\/wiki(\/|$)/i.test(location.pathname || '');

  let _reg = null;
  let _waitingWorker = null;
  let _updateReady = false;
  let _applyingUpdate = false;
  let _notifiedUpdateInGame = false;
  let _lastUpdateCheckAt = 0;

  let _deferredInstallPrompt = null;
  let _persistSupported = !!(navigator.storage && typeof navigator.storage.persist === 'function');
  let _persisted = false;

  let _wakeSupported = !!(navigator.wakeLock && typeof navigator.wakeLock.request === 'function');
  let _wakeSentinel = null;
  let _afkDimActive = false;

  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  function isWakeLockUserEnabled() {
    try { return localStorage.getItem(WAKELOCK_KEY) === '1'; } catch (e) { return false; }
  }

  function _shouldHoldWakeLock() {
    return isWakeLockUserEnabled() || _afkDimActive;
  }

  function _isInActiveGame() {
    if (IS_WIKI) return false;
    const gs = document.getElementById('game-screen');
    return !!(gs && !gs.classList.contains('hidden') && typeof player !== 'undefined' && player && player.cls);
  }

  function _isInTown() {
    try {
      return typeof mapState !== 'undefined' && mapState && String(mapState.current || '').startsWith('town_');
    } catch (e) { return false; }
  }

  function _safeCanAutoReload() {
    try {
      const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
      return (Date.now() - last) > 15000;
    } catch (e) { return true; }
  }

  function _markAutoReload() {
    try { sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now())); } catch (e) {}
  }

  // ---------- 1. Wake Lock 防休眠 ----------
  async function _acquireWakeLock() {
    if (!_wakeSupported || document.visibilityState !== 'visible') return false;
    if (_wakeSentinel) return true;
    try {
      const s = await navigator.wakeLock.request('screen');
      _wakeSentinel = s;
      s.addEventListener('release', () => {
        if (_wakeSentinel === s) _wakeSentinel = null;
        refreshUI();
      });
      refreshUI();
      return true;
    } catch (e) {
      refreshUI();
      return false;
    }
  }

  async function _releaseWakeLock() {
    if (!_wakeSentinel) { refreshUI(); return; }
    const s = _wakeSentinel;
    _wakeSentinel = null;
    try { await s.release(); } catch (e) {}
    refreshUI();
  }

  async function syncWakeLock() {
    if (_shouldHoldWakeLock()) {
      await _acquireWakeLock();
    } else {
      await _releaseWakeLock();
    }
  }

  function toggleWakeLock(forceVal) {
    if (!_wakeSupported) {
      if (typeof logSys === 'function') {
        logSys('<span class="text-amber-300">☀️ 目前瀏覽器不支援螢幕防休眠（Wake Lock API）。</span>');
      }
      refreshUI();
      return false;
    }
    const next = typeof forceVal === 'boolean' ? forceVal : !isWakeLockUserEnabled();
    try { localStorage.setItem(WAKELOCK_KEY, next ? '1' : '0'); } catch (e) {}
    syncWakeLock();
    if (typeof logSys === 'function') {
      logSys(next
        ? '<span class="text-emerald-300 font-bold">☀️ 掛機防休眠已開啟：</span>掛機期間將防止螢幕自動鎖定（切出分頁自動釋放、切回自動續鎖）。'
        : '<span class="text-slate-300">☀️ 掛機防休眠已關閉（開啟黑屏省電掛機時仍會自動防鎖屏）。</span>');
    }
    refreshUI();
    return next;
  }

  function setAfkDimActive(active) {
    _afkDimActive = !!active;
    syncWakeLock();
  }

  // ---------- 2. 持久化存檔保護 ----------
  async function initPersistentStorage() {
    if (!_persistSupported) { refreshUI(); return false; }
    try {
      const already = typeof navigator.storage.persisted === 'function'
        ? await navigator.storage.persisted()
        : false;
      if (already) {
        _persisted = true;
      } else {
        _persisted = !!(await navigator.storage.persist());
      }
    } catch (e) {
      _persisted = false;
    }
    refreshUI();
    return _persisted;
  }

  function getStorageStatus() {
    if (!_persistSupported) {
      return { supported: false, persisted: false, label: '🛡️ 存檔保護：一般模式（建議定期匯出備份）' };
    }
    if (_persisted) {
      return { supported: true, persisted: true, label: '🛡️ 存檔保護：已啟用持久化（降低系統誤清風險）' };
    }
    return {
      supported: true,
      persisted: false,
      label: isStandalone()
        ? '🛡️ 存檔保護：系統管理中（建議定期匯出備份）'
        : '🛡️ 存檔保護：未鎖定（加入主畫面可強化防清快取）'
    };
  }

  // ---------- 3. Android / 桌機一鍵安裝 ----------
  function _setupInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      _deferredInstallPrompt = e;
      refreshUI();
    });
    window.addEventListener('appinstalled', () => {
      _deferredInstallPrompt = null;
      refreshUI();
    });
  }

  async function triggerInstall() {
    if (!_deferredInstallPrompt) return false;
    const evt = _deferredInstallPrompt;
    _deferredInstallPrompt = null;
    try {
      await evt.prompt();
      const res = await evt.userChoice;
      refreshUI();
      return !!(res && res.outcome === 'accepted');
    } catch (e) {
      refreshUI();
      return false;
    }
  }

  // ---------- 4. Service Worker 註冊與靜默安全更新 ----------
  function _applyWaitingUpdate(reason) {
    if (!_waitingWorker || _applyingUpdate || !_safeCanAutoReload()) return false;
    _applyingUpdate = true;
    _markAutoReload();
    try {
      if (_isInActiveGame() && typeof saveGame === 'function') saveGame();
    } catch (e) {}
    if (reason === 'town' && typeof logSys === 'function') {
      try { logSys('<span class="text-sky-300 font-bold">✨ 偵測到新版本，已安全存檔並自動切換至最新版…</span>'); } catch (e) {}
    }
    try {
      _waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } catch (e) {
      _applyingUpdate = false;
      return false;
    }
    return true;
  }

  function _handleWaitingWorker(worker) {
    if (!worker) return;
    _waitingWorker = worker;
    _updateReady = true;
    refreshUI();

    // 2.B：若尚未進入遊戲（登入頁）或剛開 Wiki，直接靜默安全切換至新版；戰鬥中絕不打斷
    if (!_isInActiveGame()) {
      _applyWaitingUpdate('boot');
    }
  }

  function onReturnToTown() {
    // 🛡️ v4.55 絕不在遊戲中（含自動回村／死亡復活回村）自動 location.reload() 踢回「開始遊戲」畫面；
    //    僅於系統日誌溫和提示一次，由玩家自行決定於下次重開或設定頁手動套用新版。
    if (!_updateReady || !_waitingWorker) return false;
    if ((Date.now() - BOOT_AT) < 5000) return false;
    if (!_isInTown()) return false;
    if (!_notifiedUpdateInGame && typeof logSys === 'function') {
      _notifiedUpdateInGame = true;
      try { logSys('<span class="text-sky-300 font-bold">✨ 偵測到新版本已就緒：</span>不會自動重整中斷掛機，您可隨時重新整理或於「設定」手動套用最新版。'); } catch (e) {}
    }
    return false;
  }

  async function checkForUpdate(silent) {
    if (!_reg) {
      if (!silent && typeof logSys === 'function') {
        logSys('<span class="text-slate-300">🔄 目前環境未啟用離線快取（例如本機檔案模式）。</span>');
      }
      return false;
    }
    const now = Date.now();
    if (silent && (now - _lastUpdateCheckAt) < 10 * 60 * 1000) return false;
    _lastUpdateCheckAt = now;
    try {
      await _reg.update();
      if (_reg.waiting) {
        _handleWaitingWorker(_reg.waiting);
        return true;
      }
    } catch (e) {}
    return false;
  }

  async function forceCheckAndResetCache() {
    const ok = typeof confirm === 'function'
      ? confirm('確定要清除程式快取並重新載入最新版嗎？\n（只會清除程式與圖示快取，絕對不會刪除您的角色存檔）')
      : true;
    if (!ok) return;

    try {
      if (_isInActiveGame() && typeof saveGame === 'function') saveGame();
    } catch (e) {}

    try {
      if (_reg && _reg.active) {
        await new Promise((resolve) => {
          const ch = new MessageChannel();
          const t = setTimeout(resolve, 1500);
          ch.port1.onmessage = () => { clearTimeout(t); resolve(); };
          try { _reg.active.postMessage({ type: 'CLEAR_CACHES' }, [ch.port2]); }
          catch (e) { clearTimeout(t); resolve(); }
        });
      }
      if (typeof caches !== 'undefined' && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k.startsWith('myth-lineage-')).map((k) => caches.delete(k)));
      }
      if (_reg) {
        await _reg.update().catch(() => {});
        if (_reg.waiting) {
          _waitingWorker = _reg.waiting;
          _markAutoReload();
          _reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          setTimeout(() => location.reload(), 600);
          return;
        }
      }
    } catch (e) {}
    location.reload();
  }

  async function initServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const proto = location.protocol || '';
    const host = location.hostname || '';
    const allowed = proto === 'https:' || host === 'localhost' || host === '127.0.0.1';
    if (!allowed) return;

    const swUrl = new URL(IS_WIKI ? '../sw.js' : './sw.js', location.href).href;
    const scopeUrl = new URL(IS_WIKI ? '../' : './', location.href).href;

    let controllerReloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (controllerReloaded) return;
      if (!_applyingUpdate) return;
      controllerReloaded = true;
      location.reload();
    });

    try {
      const reg = await navigator.serviceWorker.register(swUrl, { scope: scopeUrl });
      _reg = reg;

      if (reg.waiting && navigator.serviceWorker.controller) {
        _handleWaitingWorker(reg.waiting);
      }

      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            _handleWaitingWorker(nw);
          }
        });
      });

      refreshUI();
    } catch (e) {}
  }

  // ---------- 5. UI 狀態同步 ----------
  function refreshUI() {
    // 登入頁 Android / 桌機安裝按鈕
    const instBtn = document.getElementById('btn-pwa-install');
    if (instBtn) {
      const show = !!(_deferredInstallPrompt && !isStandalone());
      instBtn.classList.toggle('hidden', !show);
    }

    // 手機「更多」面板：防休眠按鈕
    const wlBtn = document.getElementById('btn-mob-wakelock');
    if (wlBtn) {
      if (!_wakeSupported) {
        wlBtn.textContent = '☀️ 防休眠：不支援';
        wlBtn.disabled = true;
        wlBtn.style.opacity = '0.55';
      } else {
        const userOn = isWakeLockUserEnabled();
        const activeNow = !!_wakeSentinel;
        wlBtn.disabled = false;
        wlBtn.style.opacity = '';
        if (userOn) wlBtn.textContent = activeNow ? '☀️ 防休眠：開' : '☀️ 防休眠：待命';
        else if (_afkDimActive && activeNow) wlBtn.textContent = '☀️ 防休眠：黑屏聯動';
        else wlBtn.textContent = '☀️ 防休眠：關';
      }
    }

    // 手機「更多」面板：檢查更新按鈕
    const updBtn = document.getElementById('btn-mob-pwa-update');
    if (updBtn) {
      updBtn.textContent = _updateReady ? '✨ 有新版・點此更新' : '🔄 檢查更新/清快取';
      updBtn.style.borderColor = _updateReady ? '#f59e0b' : '';
      updBtn.style.color = _updateReady ? '#fde68a' : '';
    }

    // 存檔保護狀態列
    const stEl = document.getElementById('mob-pwa-status');
    if (stEl) {
      const st = getStorageStatus();
      const swTxt = _updateReady
        ? '｜✨ 新版本已就緒（下次進安全區自動更新）'
        : (_reg ? '｜📶 離線快取就緒' : '');
      stEl.textContent = st.label + swTxt;
    }
  }

  // ---------- 啟動掛鉤 ----------
  _setupInstallPrompt();

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncWakeLock();
      checkForUpdate(true);
    } else if (_wakeSentinel) {
      _releaseWakeLock();
    }
  });

  function boot() {
    initPersistentStorage();
    initServiceWorker();
    syncWakeLock();
    refreshUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.PwaManager = {
    version: PWA_VERSION,
    isStandalone,
    isWakeLockSupported: () => _wakeSupported,
    isWakeLockEnabled: isWakeLockUserEnabled,
    isWakeLockActive: () => !!_wakeSentinel,
    isUpdateReady: () => _updateReady,
    toggleWakeLock,
    setAfkDimActive,
    syncWakeLock,
    getStorageStatus,
    triggerInstall,
    onReturnToTown,
    checkForUpdate,
    forceCheckAndResetCache,
    refreshUI
  };
})();
