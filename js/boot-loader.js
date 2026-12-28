/* =========================================================================
   放置天堂：神話開端 — 前置啟動讀取與版本驗證畫面 (v4.63.12)
   1. 打開網頁即顯示全螢幕封面讀取畫面（assets/ui/boot-cover.jpg）
   2. 5 階段流程：初始化 → 存檔讀寫檢測 → 核心腳本驗證 → 線上版本檢查與自動更新（60s 防循環）→ 等待登入背景就緒淡出
   3. 異常應對：捕獲 <script> 載入失敗、12s 防卡死 watchdog、私密/受限模式提示、安全修復入口
   4. 絕不觸碰或刪除任何角色存檔，更新僅清程式快取並保留圖片快取
   ========================================================================= */
(function () {
  // 🔧 v4.61.23 清理強制更新後殘留在網址列的 ?_upd= / ?upd= 臨時參數，保持網址乾淨
  try {
    if (typeof URL === 'function' && typeof history !== 'undefined' && history.replaceState) {
      var _cu = new URL(location.href);
      if (_cu.searchParams.has('_upd') || _cu.searchParams.has('upd')) {
        _cu.searchParams.delete('_upd');
        _cu.searchParams.delete('upd');
        history.replaceState(null, '', _cu.pathname + _cu.search + _cu.hash);
      }
    }
  } catch (e) {}

  var AUTO_UPD_GUARD_KEY = 'myth_boot_auto_upd_guard';
  var AUTO_UPD_GUARD_MS = 60000;
  var VERSION_CHECK_TIMEOUT_MS = 2500;
  var LOGIN_BG_WAIT_MS = 1500;
  var MIN_COVER_DISPLAY_MS = 650;

  var _bootStart = Date.now();
  var _finished = false;
  var _failedScripts = [];
  var _watchdogTimer = null;
  var _overlay = null;
  var _bar = null;
  var _stageText = null;
  var _actions = null;
  var _warnBox = null;
  var _bannerShown = false;

  function _els() {
    if (!_overlay) {
      _overlay = document.getElementById('boot-progress-overlay');
      _bar = document.getElementById('boot-progress-bar');
      _stageText = document.getElementById('boot-progress-stage');
      _actions = document.getElementById('boot-progress-actions');
      _warnBox = document.getElementById('boot-progress-warn');
    }
    return !!_overlay;
  }

  function _showOverlay() {
    if (_finished || !_els()) return;
    _overlay.classList.remove('bp-done');
    _overlay.classList.add('bp-visible');
  }

  function setStage(pct, text) {
    if (!_els()) return;
    var clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    if (_bar) _bar.style.width = clamped + '%';
    if (_stageText && text) _stageText.textContent = text;
  }

  function showWarning(msg, showRepairButtons) {
    if (!_els()) return;
    _showOverlay();
    if (_warnBox) {
      _warnBox.textContent = msg;
      _warnBox.style.display = 'block';
    }
    if (showRepairButtons && _actions) {
      _actions.style.display = 'flex';
    }
  }

  function _dismiss() {
    if (_finished) return;
    _finished = true;
    if (_watchdogTimer) { clearTimeout(_watchdogTimer); _watchdogTimer = null; }
    if (_els()) {
      var ov = _overlay;
      ov.classList.remove('bp-visible');
      setTimeout(function () {
        if (ov) ov.classList.add('bp-done');
      }, 360);
    }
  }

  function _checkStorageHealth() {
    try {
      var probeKey = '__myth_boot_probe__';
      localStorage.setItem(probeKey, '1');
      var ok = localStorage.getItem(probeKey) === '1';
      localStorage.removeItem(probeKey);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function _normalizeVer(v) {
    return String(v || '').trim().replace(/-神話開端$/, '').replace(/^v/i, '');
  }

  function _isNewerVersion(remoteV, localV) {
    var r = _normalizeVer(remoteV).split('.').map(function (n) { return parseInt(n, 10) || 0; });
    var l = _normalizeVer(localV).split('.').map(function (n) { return parseInt(n, 10) || 0; });
    var len = Math.max(r.length, l.length);
    for (var i = 0; i < len; i++) {
      var rv = r[i] || 0, lv = l[i] || 0;
      if (rv > lv) return true;
      if (rv < lv) return false;
    }
    return false;
  }

  function _wasAutoUpdateAttemptedRecently(normRemoteVer) {
    try {
      if (typeof sessionStorage === 'undefined') return false;
      var raw = sessionStorage.getItem(AUTO_UPD_GUARD_KEY);
      if (!raw) return false;
      var rec = JSON.parse(raw);
      return !!(rec && rec.ver === normRemoteVer && (Date.now() - Number(rec.ts || 0)) < AUTO_UPD_GUARD_MS);
    } catch (e) {
      return false;
    }
  }

  function _markAutoUpdateAttempt(normRemoteVer) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(AUTO_UPD_GUARD_KEY, JSON.stringify({ ver: normRemoteVer, ts: Date.now() }));
      }
    } catch (e) {}
  }

  function _showUpdateBanner(remoteLabel, remoteNotes) {
    if (_bannerShown) return;
    _bannerShown = true;
    var box = document.createElement('div');
    box.id = 'boot-update-banner';
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:10400;max-width:92vw;width:420px;background:rgba(15,23,42,0.96);border:1px solid rgba(251,191,36,0.55);border-radius:10px;padding:10px 12px;color:#f8fafc;box-shadow:0 12px 32px rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;';

    var textWrap = document.createElement('div');
    textWrap.style.cssText = 'min-width:0;line-height:1.45;';
    var titleEl = document.createElement('div');
    titleEl.style.cssText = 'color:#fcd34d;font-weight:700;';
    titleEl.textContent = '✨ 偵測到新版本：' + remoteLabel;
    textWrap.appendChild(titleEl);
    if (remoteNotes) {
      var noteEl = document.createElement('div');
      noteEl.style.cssText = 'color:#cbd5e1;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      noteEl.textContent = remoteNotes;
      textWrap.appendChild(noteEl);
    }

    var btnWrap = document.createElement('div');
    btnWrap.style.cssText = 'display:flex;gap:6px;flex-shrink:0;';

    var btnNow = document.createElement('button');
    btnNow.type = 'button';
    btnNow.textContent = '立即更新';
    btnNow.style.cssText = 'min-height:36px;padding:0 10px;border-radius:6px;border:1px solid #34d399;background:#065f46;color:#ecfdf5;font-weight:700;font-size:12px;cursor:pointer;';
    btnNow.onclick = function () {
      // 🔒 若在交易／分解中先阻止重載；有 PwaManager.applyPendingUpdate 優先走輕量安全存檔切換
      if (typeof _itemTransaction !== 'undefined' && _itemTransaction) {
        alert('目前正在進行交易或分解結算，請稍候完成後再套用更新。');
        return;
      }
      btnNow.disabled = true;
      btnNow.textContent = '更新中…';
      var resetBtn = function () { btnNow.disabled = false; btnNow.textContent = '立即更新'; };
      var fallbackReload = function () {
        // 僅在角色已載入且存活時才存檔（死亡期間 saveGame 刻意略過寫入，不視為失敗）；若存檔失敗則中止更新，避免遺失進度
        if (typeof player !== 'undefined' && player && player.cls && !player.dead && typeof saveGame === 'function') {
          try {
            var sr = saveGame();
            if (sr === false) {
              resetBtn();
              alert('更新前自動存檔失敗，已取消立即更新。請先手動存檔或匯出備份後再重整。');
              return;
            }
          } catch (e) {
            resetBtn();
            alert('更新前自動存檔失敗，已取消立即更新。請先手動存檔或匯出備份後再重整。');
            return;
          }
        }
        try {
          var u = new URL(location.href);
          u.searchParams.set('_upd', String(Date.now()));
          location.replace(u.href);
        } catch (e) {
          location.replace('./index.html?_upd=' + Date.now());
        }
      };

      (async function () {
        try {
          if (window.PwaManager && typeof window.PwaManager.isUpdateReady === 'function' && window.PwaManager.isUpdateReady() && typeof window.PwaManager.applyPendingUpdate === 'function') {
            var applied = await window.PwaManager.applyPendingUpdate(true);
            if (applied) return;
          }
          if (window.PwaManager && typeof window.PwaManager.forceCheckAndResetCache === 'function') {
            var forced = await window.PwaManager.forceCheckAndResetCache(true);
            if (forced) return;
          }
        } catch (e) {}
        fallbackReload();
      })();
    };

    var btnLater = document.createElement('button');
    btnLater.type = 'button';
    btnLater.textContent = '稍後';
    btnLater.style.cssText = 'min-height:36px;padding:0 10px;border-radius:6px;border:1px solid #64748b;background:#334155;color:#e2e8f0;font-size:12px;cursor:pointer;';
    btnLater.onclick = function () { box.remove(); };

    btnWrap.appendChild(btnNow);
    btnWrap.appendChild(btnLater);
    box.appendChild(textWrap);
    box.appendChild(btnWrap);
    (document.body || document.documentElement).appendChild(box);
  }

  async function _fetchRemoteVersion(timeoutMs) {
    if (typeof fetch !== 'function') return null;
    // 僅在 http/https 且非離線狀態下檢查（避開 file:// 誤報）
    if (!/^https?:$/.test(location.protocol)) return null;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeoutMs || VERSION_CHECK_TIMEOUT_MS);
    try {
      var res = await fetch('./version.json?t=' + Date.now(), {
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res || !res.ok) return null;
      var info = await res.json();
      return (info && info.version) ? info : null;
    } catch (e) {
      return null;
    } finally {
      clearTimeout(t);
    }
  }

  async function _executePreLoginUpdate(remoteLabel) {
    setStage(88, '✨ 發現新版本 ' + remoteLabel + '，正在自動更新…');
    try {
      if (window.PwaManager && typeof window.PwaManager.isUpdateReady === 'function' && window.PwaManager.isUpdateReady() && typeof window.PwaManager.applyPendingUpdate === 'function') {
        var applied = await window.PwaManager.applyPendingUpdate(true);
        if (applied) return true;
      }
      if (window.PwaManager && typeof window.PwaManager.forceCheckAndResetCache === 'function') {
        var forced = await window.PwaManager.forceCheckAndResetCache(true);
        if (forced) return true;
      }
    } catch (e) {}
    try {
      var u = new URL(location.href);
      u.searchParams.set('_upd', String(Date.now()));
      location.replace(u.href);
    } catch (e) {
      location.replace('./index.html?_upd=' + Date.now());
    }
    return true;
  }

  function _waitForLoginBackground(maxWaitMs) {
    return new Promise(function (resolve) {
      var img = document.getElementById('login-bg-image');
      if (!img || img.complete) {
        resolve();
        return;
      }
      var settled = false;
      var done = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (img.removeEventListener) {
          img.removeEventListener('load', done);
          img.removeEventListener('error', done);
        }
        resolve();
      };
      var timer = setTimeout(done, maxWaitMs || LOGIN_BG_WAIT_MS);
      if (img.addEventListener) {
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      }
    });
  }

  function _checkRemoteVersionBackground() {
    var localVer = (typeof GAME_VERSION !== 'undefined') ? _normalizeVer(GAME_VERSION) : '';
    if (!localVer) return;
    _fetchRemoteVersion(3000).then(function (info) {
      if (info && _isNewerVersion(info.version, localVer)) {
        _showUpdateBanner(info.label || info.version, info.notes || '');
      }
    });
  }

  // 僅捕獲「同源遊戲腳本」載入失敗（避免廣告攔截器封鎖第三方統計腳本如 gtag.js 而卡住登入畫面）
  window.addEventListener('error', function (ev) {
    var tgt = ev && ev.target;
    if (tgt && tgt.tagName === 'SCRIPT' && tgt.src) {
      try {
        var sUrl = new URL(tgt.src, location.href);
        if (sUrl.origin !== location.origin) return;
        var name = sUrl.pathname.split('/').pop();
        if (name && _failedScripts.indexOf(name) === -1) {
          _failedScripts.push(name);
        }
      } catch (e) { return; }
      if (!_finished && _failedScripts.indexOf('00-data.js') !== -1) {
        showWarning('關鍵核心腳本載入失敗（' + _failedScripts.slice(0, 3).join('、') + '）。請重試或進入安全修復。', true);
      }
    }
  }, true);

  // 12 秒防卡死保險
  _watchdogTimer = setTimeout(function () {
    if (!_finished) {
      showWarning('載入時間較長（超過 12 秒），你可以先略過等待或前往安全修復（保留存檔）。', true);
    }
  }, 12000);

  async function _runBootChecks() {
    setStage(30, '② 檢查存檔讀寫與瀏覽器權限…');
    var storageOk = _checkStorageHealth();
    if (!storageOk) {
      // 不阻塞進入遊戲，僅顯示警告提醒
      setTimeout(function () {
        var w = document.createElement('div');
        w.style.cssText = 'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:10350;max-width:92vw;background:rgba(120,53,15,0.95);border:1px solid #f59e0b;color:#fef3c7;border-radius:8px;padding:8px 12px;font-size:12px;text-align:center;';
        w.textContent = '⚠️ 目前瀏覽器可能為無痕或限制儲存模式，關閉視窗後進度可能無法保留，建議手動匯出存檔。';
        (document.body || document.documentElement).appendChild(w);
        setTimeout(function () { w.remove(); }, 9000);
      }, 400);
    }

    setStage(55, '③ 驗證遊戲核心資料…');
    var coreOk = false;
    try {
      coreOk = (typeof DB !== 'undefined' && DB && DB.items) && (typeof GAME_VERSION !== 'undefined');
    } catch (e) {
      coreOk = false;
    }
    if (!coreOk || _failedScripts.length > 0) {
      if (_watchdogTimer) { clearTimeout(_watchdogTimer); _watchdogTimer = null; }
      var detail = _failedScripts.length > 0
        ? ('部分遊戲腳本載入失敗（' + _failedScripts.slice(0, 3).join('、') + '）。')
        : '遊戲核心資料尚未完整載入。';
      showWarning(detail + '可能是快取異常或網路中斷，請點擊下方安全修復（不會刪除存檔）。', true);
      setTimeout(_checkRemoteVersionBackground, 400);
      return;
    }

    // ④ 前置線上版本檢查（逾時 2.5 秒自動略過，離線或 file:// 自動跳過）
    setStage(72, '④ 檢查線上最新版本…');
    var localVer = _normalizeVer(GAME_VERSION);
    var remoteInfo = await _fetchRemoteVersion(VERSION_CHECK_TIMEOUT_MS);
    if (remoteInfo && _isNewerVersion(remoteInfo.version, localVer)) {
      var normRemote = _normalizeVer(remoteInfo.version);
      var remoteLabel = remoteInfo.label || remoteInfo.version;
      if (!_finished && !_wasAutoUpdateAttemptedRecently(normRemote)) {
        _markAutoUpdateAttempt(normRemote);
        await _executePreLoginUpdate(remoteLabel);
        return;
      }
      // 60 秒內已嘗試更新仍為舊版（或使用者已點略過），改以非阻塞橫幅提示避免無限重整
      _showUpdateBanner(remoteLabel, remoteInfo.notes || '');
    }

    if (_finished) return;

    // ⑤ 等待登入背景就緒並平滑淡出
    setStage(90, '⑤ 載入登入畫面…');
    await _waitForLoginBackground(LOGIN_BG_WAIT_MS);
    if (_finished) return;

    var remaining = MIN_COVER_DISPLAY_MS - (Date.now() - _bootStart);
    if (remaining > 0) {
      await new Promise(function (resolve) { setTimeout(resolve, remaining); });
    }
    if (_finished) return;

    setStage(100, '準備完成！');
    setTimeout(_dismiss, 140);
  }

  // Stage 1 立即顯示全螢幕封面讀取畫面
  _showOverlay();
  setStage(15, '① 初始化啟動環境…');
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _runBootChecks);
  } else {
    _runBootChecks();
  }

  // 🖼️ 全域圖示自癒重試（捕獲階段攔截重試期間的 inline onerror，避免瞬斷永久隱藏；恢復連線補試一次）
  (function initIconSelfHeal() {
    if (typeof document === 'undefined' || !document.addEventListener || typeof WeakMap === 'undefined') return;
    var DELAYS = [600, 2500];
    var state = new WeakMap();
    function isIconImg(el) {
      if (!el || el.tagName !== 'IMG') return false;
      var s = el.getAttribute('src') || el.src || '';
      return s.indexOf('assets/icons/') !== -1;
    }
    function restoreSnap(snap) {
      if (!Array.isArray(snap)) return;
      for (var i = 0; i < snap.length; i++) {
        var el = snap[i][0], orig = snap[i][1];
        if (!el || !el.isConnected) continue;
        if (orig == null) el.removeAttribute('style');
        else el.setAttribute('style', orig);
      }
    }
    document.addEventListener('error', function (e) {
      var img = e && e.target;
      if (!isIconImg(img)) return;
      var curSrc = img.src || '';
      var s = state.get(img);
      if (!s || s.src !== curSrc) {
        s = { src: curSrc, tries: 0, snap: null, retriedOnline: false };
        state.set(img, s);
      }
      if (s.tries < DELAYS.length) {
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        var delay = DELAYS[s.tries++] + Math.floor(Math.random() * 400);
        setTimeout(function () {
          if (!img.isConnected || img.src !== s.src) return;
          var attrSrc = img.getAttribute('src');
          if (!attrSrc) return;
          try { img.loading = 'eager'; } catch (err) {}
          img.setAttribute('src', attrSrc);
        }, delay);
      } else {
        // 放行給原本 inline onerror 前，快照 img 與父層原始 style 供恢復連線時還原
        try { img.setAttribute('data-icon-failed', '1'); } catch (err) {}
        if (!s.snap) {
          var targets = img.parentElement ? [img, img.parentElement] : [img];
          s.snap = targets.map(function (el) { return [el, el.getAttribute('style')]; });
        }
      }
    }, true);

    document.addEventListener('load', function (e) {
      var img = e && e.target;
      if (!isIconImg(img)) return;
      var s = state.get(img);
      if (!s) return;
      if (s.snap) restoreSnap(s.snap);
      try { img.removeAttribute('data-icon-failed'); } catch (err) {}
      state.delete(img);
    }, true);

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('online', function () {
        try {
          var failed = document.querySelectorAll('img[data-icon-failed="1"]');
          for (var i = 0; i < failed.length; i++) {
            var img = failed[i];
            if (!img || !img.isConnected) continue;
            var s = state.get(img);
            if (!s || s.retriedOnline) continue;
            s.retriedOnline = true;
            s.tries = DELAYS.length - 1;   // 恢復連線給予一次補試機會（成功由 load 還原樣式）
            try { img.removeAttribute('data-icon-failed'); } catch (err) {}
            var attrSrc = img.getAttribute('src');
            if (attrSrc) {
              try { img.loading = 'eager'; } catch (err) {}
              img.setAttribute('src', attrSrc);
            }
          }
        } catch (err) {}
      });
    }
  })();

  window.BootProgress = {
    setStage: setStage,
    done: _dismiss,
    showRepair: function (reason) {
      location.href = './safe-repair.html' + (reason ? ('?reason=' + encodeURIComponent(reason)) : '');
    }
  };
})();
