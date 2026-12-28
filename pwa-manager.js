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

  const PWA_VERSION = 'v4.63.13';
  const WAKELOCK_KEY = 'myth_pwa_wakelock';
  const RELOAD_GUARD_KEY = 'myth_pwa_sw_reloaded_at';
  const BOOT_AT = Date.now();
  const IS_WIKI = /\/wiki(\/|$)/i.test(location.pathname || '');

  let _reg = null;
  let _waitingWorker = null;
  let _updateReady = false;
  let _applyingUpdate = false;
  let _acceptedUpdate = false;
  let _controllerReloaded = false;
  let _reloadReason = null; // 'boot' | 'manual' | 'force'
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

  // ---------- 4. 統一安全存檔沖刷（flushSave）與 Service Worker 安全更新 ----------
  function _isSlotStolen() {
    try {
      return typeof window.ownsSlot === 'function' && typeof currentSlot !== 'undefined' && currentSlot && !window.ownsSlot(currentSlot);
    } catch (e) { return false; }
  }

  function _saveNowSync() {
    if (_isSlotStolen()) return 'stale_skip';
    if (typeof _itemTransaction !== 'undefined' && _itemTransaction) return 'busy';
    if (!_isInActiveGame()) return 'ok';
    // 死亡期間 saveGame 刻意略過寫入（保留最後存活存檔），不視為存檔失敗
    if (typeof player !== 'undefined' && player && player.dead) return 'ok';
    try {
      if (typeof _petRosterDirty !== 'undefined' && _petRosterDirty && typeof petRosterSave === 'function') {
        if (petRosterSave() === false) return 'fail';
      }
      if (typeof saveGame === 'function') {
        if (saveGame() === false) return 'fail';
      }
      return 'ok';
    } catch (e) {
      return 'fail';
    }
  }

  async function flushSave() {
    const syncRes = _saveNowSync();
    if (syncRes === 'stale_skip') return { ok: true, reason: 'stale_skip' };
    if (syncRes === 'busy') return { ok: false, reason: 'in_transaction' };
    if (syncRes === 'fail') return { ok: false, reason: 'save_error' };
    if (!_isInActiveGame() || (typeof player !== 'undefined' && player && player.dead)) {
      return { ok: true, reason: 'not_in_game' };
    }

    // 等待 IndexedDB 影子存檔完成寫入（最多 800ms，絕不卡死重載流程）
    try {
      if (window.SaveShadow && typeof window.SaveShadow.recordSlot === 'function' && typeof currentSlot !== 'undefined' && currentSlot && typeof player !== 'undefined' && player) {
        await Promise.race([
          Promise.resolve(window.SaveShadow.recordSlot(currentSlot, {
            name: player.name,
            cls: player.cls,
            lv: player.lv,
            gold: player.gold
          })).catch(() => {}),
          new Promise((r) => setTimeout(r, 800))
        ]);
      }
    } catch (e) {}
    return { ok: true };
  }

  function _getLiveWaitingWorker() {
    if (_reg && _reg.waiting && _reg.waiting.state === 'installed') {
      _waitingWorker = _reg.waiting;
      return _waitingWorker;
    }
    if (_waitingWorker && _waitingWorker.state === 'installed') {
      return _waitingWorker;
    }
    _waitingWorker = null;
    if (_updateReady) {
      _updateReady = false;
      refreshUI();
    }
    return null;
  }

  function _buildCacheBustUrl() {
    try {
      const u = new URL(location.href);
      u.searchParams.set('_upd', String(Date.now()));
      return u.href;
    } catch (e) {
      const base = (location.href || './index.html').split('#')[0].split('?')[0];
      return base + '?_upd=' + Date.now();
    }
  }

  function _abortReload() {
    _acceptedUpdate = false;
    _applyingUpdate = false;
    _reloadReason = null;
  }

  function _commitReload(busyTries) {
    if (_controllerReloaded || !_acceptedUpdate) return;
    // boot 靜默更新在 await 期間若玩家已進遊戲，立即放棄重載，絕不打斷遊玩
    if (_reloadReason === 'boot' && _isInActiveGame()) {
      _abortReload();
      return;
    }
    const r = _saveNowSync();
    if (r === 'busy') {
      const n = (busyTries || 0) + 1;
      if (n <= 15) {
        setTimeout(() => _commitReload(n), 300);
        return;
      }
      _abortReload();
      if (_reloadReason !== 'boot' && typeof alert === 'function') {
        alert('目前交易或分解尚未結束，已取消重載。請稍後再手動套用更新。');
      }
      return;
    }
    if (r === 'fail') {
      const reason = _reloadReason;
      _abortReload();
      if (reason !== 'boot' && typeof alert === 'function') {
        alert('重載前最終存檔失敗，已取消更新。請先手動存檔或匯出備份！');
      }
      return;
    }
    _controllerReloaded = true;
    // 🔧 v4.61.23 使用帶 _upd 時間戳的 location.replace 穿透 GitHub Pages 10 分鐘 HTTP 快取與瀏覽器 disk cache
    try {
      location.replace(_buildCacheBustUrl());
    } catch (e) {
      location.reload();
    }
  }

  function _waitActivatedFallback(worker, tries) {
    if (_controllerReloaded || !_acceptedUpdate) return;
    const isManual = (_reloadReason === 'manual' || _reloadReason === 'force');
    if (!worker) {
      if (isManual) _commitReload(0);
      else _abortReload();
      return;
    }
    if (worker.state === 'activated') {
      _commitReload(0);
      return;
    }
    // 🔧 v4.61.23 手動更新若 worker 已變 redundant 或逾時（最多等 5 秒），改為強制帶參數重整，絕不靜默無反應
    if (worker.state === 'redundant' || (tries || 0) >= (isManual ? 5 : 15)) {
      if (isManual) _commitReload(0);
      else _abortReload();
      return;
    }
    setTimeout(() => _waitActivatedFallback(worker, (tries || 0) + 1), 1000);
  }

  async function _applyWaitingUpdate(reason) {
    const worker = _getLiveWaitingWorker();
    if (!worker || _applyingUpdate) return false;
    if (reason === 'boot' && !_safeCanAutoReload()) return false;
    _applyingUpdate = true;
    _reloadReason = reason;

    const saved = await flushSave();
    if (!saved.ok) {
      _abortReload();
      if (reason !== 'boot') {
        const msg = saved.reason === 'in_transaction'
          ? '目前正在進行交易或分解結算，請稍候完成後再套用更新。'
          : '更新前自動存檔失敗，已取消重載。請先手動存檔或匯出備份！';
        if (typeof alert === 'function') alert(msg);
      }
      return false;
    }
    if (reason === 'boot' && _isInActiveGame()) {
      _abortReload();
      return false;
    }

    _waitingWorker = worker;
    _acceptedUpdate = true;
    _markAutoReload();
    if (reason === 'manual' && typeof logSys === 'function') {
      try { logSys('<span class="text-sky-300 font-bold">✨ 已完成安全存檔，正在切換至最新版本…</span>'); } catch (e) {}
    }
    try {
      worker.postMessage({ type: 'SKIP_WAITING' });
    } catch (e) {
      if (reason === 'manual' || reason === 'force') {
        _commitReload(0);
        return true;
      }
      _abortReload();
      return false;
    }
    // 僅在 worker 確實進入 activated 狀態時才 fallback 重載；手動更新最多 5 秒兜底強制重載
    setTimeout(() => _waitActivatedFallback(worker, 0), 1500);
    return true;
  }

  async function applyPendingUpdate(skipConfirm) {
    const worker = _getLiveWaitingWorker();
    if (!worker) return false;
    if (!skipConfirm && typeof confirm === 'function') {
      const ok = confirm('偵測到新版本已就緒！\n將先自動安全存檔再重新載入最新版（絕不刪除存檔、免重抓既有圖檔），是否立即更新？');
      if (!ok) return false;
    }
    return _applyWaitingUpdate('manual');
  }

  function _handleWaitingWorker(worker) {
    if (!worker) return;
    _waitingWorker = worker;
    _updateReady = true;
    refreshUI();

    // 若尚未進入遊戲（登入頁）或剛開 Wiki，直接靜默安全切換至新版；遊戲／戰鬥中絕不自動重整打斷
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
      try { logSys('<span class="text-sky-300 font-bold">✨ 偵測到新版本已就緒：</span>不會自動重整中斷掛機，您可隨時於「更多 → 有新版・點此更新」安全套用最新版。'); } catch (e) {}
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

  async function forceCheckAndResetCache(skipConfirm) {
    if (_applyingUpdate) return false;
    // 若新版 Service Worker 已就緒，優先走輕量安全切換（不清空 10,000 筆圖檔快取）
    const existingWaiting = _getLiveWaitingWorker();
    if (existingWaiting) {
      return applyPendingUpdate(!!skipConfirm);
    }

    const ok = skipConfirm
      ? true
      : (typeof confirm === 'function'
        ? confirm('確定要清除程式快取並重新載入最新版嗎？\n（僅清除程式與殼層快取，保留已快取的圖檔／圖示與您的角色存檔）')
        : true);
    if (!ok) return false;

    _applyingUpdate = true;
    _reloadReason = 'force';

    const saved = await flushSave();
    if (!saved.ok) {
      _abortReload();
      const msg = saved.reason === 'in_transaction'
        ? '目前正在進行交易或分解結算，請稍候完成後再重整。'
        : '清快取前自動存檔失敗，已取消操作。請先手動存檔或匯出備份！';
      if (typeof alert === 'function') alert(msg);
      return false;
    }

    if (typeof logSys === 'function') {
      try { logSys('<span class="text-sky-300 font-bold">🔄 已完成安全存檔，正在清除舊程式快取並重新載入最新版（保留圖檔與圖示快取）…</span>'); } catch (e) {}
    }

    try {
      if (_reg && _reg.active) {
        await new Promise((resolve) => {
          const ch = new MessageChannel();
          const t = setTimeout(resolve, 1500);
          ch.port1.onmessage = () => { clearTimeout(t); resolve(); };
          try { _reg.active.postMessage({ type: 'CLEAR_CODE_CACHES' }, [ch.port2]); }
          catch (e) { clearTimeout(t); resolve(); }
        });
      }
      if (typeof caches !== 'undefined' && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith('myth-lineage-shell-') || k.startsWith('myth-lineage-code-'))
            .map((k) => caches.delete(k))
        );
      }
      if (_reg) {
        await _reg.update().catch(() => {});
        // 🔧 v4.61.23 若新 SW 剛開始安裝（installing），最多等 4 秒待其進入 installed；否則解除舊 SW 讓下一頁乾淨抓新版
        if (!_reg.waiting && _reg.installing) {
          await new Promise((resolve) => {
            const nw = _reg.installing;
            if (!nw) { resolve(); return; }
            const t = setTimeout(resolve, 4000);
            const onState = () => {
              if (nw.state === 'installed' || nw.state === 'activated' || nw.state === 'redundant') {
                clearTimeout(t);
                nw.removeEventListener('statechange', onState);
                resolve();
              }
            };
            nw.addEventListener('statechange', onState);
          });
        }
        const w = _getLiveWaitingWorker();
        if (w) {
          _waitingWorker = w;
          _acceptedUpdate = true;
          _markAutoReload();
          try {
            w.postMessage({ type: 'SKIP_WAITING' });
            setTimeout(() => _waitActivatedFallback(w, 0), 1500);
            return true;
          } catch (e) {}
        }
        // 舊 SW 若無法直接切換，先 unregister 避免重載時又被舊 SW 攔截吐舊殼層
        try { await _reg.unregister(); _reg = null; } catch (e) {}
      }
    } catch (e) {}
    _acceptedUpdate = true;
    _commitReload(0);
    return true;
  }

  async function initServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const proto = location.protocol || '';
    const host = location.hostname || '';
    const allowed = proto === 'https:' || host === 'localhost' || host === '127.0.0.1';
    if (!allowed) return;

    const swUrl = new URL(IS_WIKI ? '../sw.js' : './sw.js', location.href).href;
    const scopeUrl = new URL(IS_WIKI ? '../' : './', location.href).href;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (_controllerReloaded || !_acceptedUpdate) return;
      _commitReload(0);
    });

    try {
      const reg = await navigator.serviceWorker.register(swUrl, { scope: scopeUrl, updateViaCache: 'none' });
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
        ? '｜✨ 新版本已就緒（點上方「有新版・點此更新」安全套用）'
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
    isUpdateReady: () => !!_getLiveWaitingWorker(),
    toggleWakeLock,
    setAfkDimActive,
    syncWakeLock,
    getStorageStatus,
    triggerInstall,
    onReturnToTown,
    flushSave,
    applyPendingUpdate,
    checkForUpdate,
    forceCheckAndResetCache,
    refreshUI
  };
})();
