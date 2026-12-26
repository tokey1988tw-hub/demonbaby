/* =========================================================================
   放置天堂：神話開端 — 輕量啟動進度條與故障應對 (v4.61.09)
   1. 300ms 快速通道：快取命中秒開時完全不閃屏
   2. 5 階段流程：殼層 → 存檔讀寫檢測 → 核心腳本驗證 → 3s 版本檢查 → 完成淡出
   3. 異常應對：捕獲 <script> 載入失敗、12s 防卡死 watchdog、私密/受限模式提示、安全修復入口
   4. 絕不阻塞「開始遊戲」與絕不觸碰或刪除任何角色存檔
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

  var _bootStart = Date.now();
  var _finished = false;
  var _failedScripts = [];
  var _revealTimer = null;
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
    if (_revealTimer) { clearTimeout(_revealTimer); _revealTimer = null; }
    if (_watchdogTimer) { clearTimeout(_watchdogTimer); _watchdogTimer = null; }
    if (_els()) {
      _overlay.classList.remove('bp-visible');
      _overlay.classList.add('bp-done');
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

  function _checkRemoteVersionBackground() {
    if (typeof fetch !== 'function') return;
    // 僅在 http/https 下檢查（避開 file:// 誤報）
    if (!/^https?:$/.test(location.protocol)) return;
    var localVer = (typeof GAME_VERSION !== 'undefined') ? _normalizeVer(GAME_VERSION) : '';
    if (!localVer) return;

    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 3000);
    fetch('./version.json?t=' + Date.now(), {
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!res || !res.ok) return null;
      return res.json();
    }).then(function (info) {
      if (!info || !info.version) return;
      if (_isNewerVersion(info.version, localVer)) {
        _showUpdateBanner(info.label || info.version, info.notes || '');
      }
    }).catch(function () {
    }).finally(function () {
      clearTimeout(t);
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

  // 300ms 快速通道：快取命中立即完成時不顯示進度條
  _revealTimer = setTimeout(function () {
    if (!_finished) _showOverlay();
  }, 300);

  // 12 秒防卡死保險
  _watchdogTimer = setTimeout(function () {
    if (!_finished) {
      showWarning('載入時間較長（超過 12 秒），你可以先略過等待或前往安全修復（保留存檔）。', true);
    }
  }, 12000);

  function _runBootChecks() {
    setStage(35, '② 檢查存檔讀寫與瀏覽器權限…');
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

    setStage(65, '③ 驗證遊戲核心資料…');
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

    setStage(85, '④ 準備遊戲畫面（背景檢查更新中）…');
    setStage(100, '⑤ 準備完成！');
    if (_revealTimer) { clearTimeout(_revealTimer); _revealTimer = null; }
    var elapsed = Date.now() - _bootStart;
    if (elapsed <= 300) {
      _dismiss();
    } else {
      setTimeout(_dismiss, 180);
    }

    // 背景非阻塞檢查線上最新版（3 秒逾時即略過）
    setTimeout(_checkRemoteVersionBackground, 600);
  }

  // Stage 1 立即顯示狀態（若 >300ms 才淡入）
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
