/* =========================================================================
   放置天堂：神話開端 — 🛡️ 獨立啟動修復層 ＋ IndexedDB 影子存檔雙槽輪替 (recovery-boot.js)
   v4.61.00 強化版：
   1. 零相依、排在 <head> 最前方載入：捕獲同步錯誤、資源 404（capture）與未處理 Promise 例外。
   2. 真正的雙槽輪替（Slot A / Slot B）：
      - 每次寫入前從 IndexedDB 讀取既有雙槽，固定覆寫「空白、校驗失敗或時間較舊」的那一槽
      - 跨重整依然保住最新與前一版；角色存檔與共用倉庫各自獨立輪替
      - 寫入完成後讀回驗證校驗碼，並處理 tx.onabort
   3. 安全還原防護：
      - 還原前驗證 lsKey 白名單與 FNV-1a 校驗碼
      - 自動將現有 localStorage 備份至獨立的 pre_restore_<key>（不佔 A/B 槽）
      - 還原當下立即凍結 saveGame 防止 pagehide/beforeunload 把記憶體舊資料蓋回
   ========================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.SaveShadow) return;

  var IDB_NAME = 'myth_lineage_shadow_v1';
  var IDB_STORE = 'shadows';
  var IDB_VERSION = 1;
  var THROTTLE_MS = 25000;
  var ALLOWED_KEY_RE = /^(lineage_idle_save_(?:[1-9]|1[0-2])|lineage_idle_warehouse(?:_classic)?)$/;

  var _bootErrors = [];
  var _lastWriteTs = {};
  var _lastWriteLv = {};
  var _writeQueues = {};
  var _dbPromise = null;
  var _emergencyBtnShown = false;
  var _userDismissed = false;

  function _fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  function _openDb() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('瀏覽器不支援 IndexedDB'));
        return;
      }
      try {
        var req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'id' });
          }
        };
        req.onsuccess = function () {
          var db = req.result;
          db.onclose = function () { _dbPromise = null; };
          db.onversionchange = function () {
            try { db.close(); } catch (e) {}
            _dbPromise = null;
          };
          resolve(db);
        };
        req.onerror = function () { _dbPromise = null; reject(req.error || new Error('IDB 開啟失敗')); };
      } catch (e) {
        _dbPromise = null;
        reject(e);
      }
    });
    return _dbPromise;
  }

  function _idbPutVerified(record) {
    return _openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error || new Error('IDB 寫入失敗')); };
        tx.onabort = function () { reject(tx.error || new Error('IDB 交易中止（可能空間不足）')); };
      });
    }).then(function () {
      return _idbGet(record.id).then(function (readBack) {
        if (!readBack || readBack.checksum !== record.checksum || readBack.raw !== record.raw) {
          throw new Error('IDB 讀回驗證失敗');
        }
        return true;
      });
    });
  }

  function _idbGetAll() {
    return _openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(IDB_STORE, 'readonly');
        var req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error || new Error('IDB 讀取失敗')); };
      });
    });
  }

  function _idbGet(id) {
    return _openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(IDB_STORE, 'readonly');
        var req = tx.objectStore(IDB_STORE).get(id);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { reject(req.error || new Error('IDB 讀取失敗')); };
      });
    });
  }

  function _enqueueWrite(prefix, jobFn) {
    var prev = _writeQueues[prefix] || Promise.resolve();
    var next = prev.catch(function () {}).then(jobFn);
    _writeQueues[prefix] = next;
    return next;
  }

  // 從 IDB 讀取既有雙槽：若最新有效槽與 raw 完全相同回傳 -1（跳過避免 A/B 同值），否則挑「空、校驗無效或時間較舊」的一槽
  function _pickTargetRing(prefix, raw) {
    return Promise.all([_idbGet(prefix + '_r0'), _idbGet(prefix + '_r1')]).then(function (pair) {
      var r0 = pair[0], r1 = pair[1];
      var v0 = !!(r0 && typeof r0.raw === 'string' && _fnv1a(r0.raw) === r0.checksum);
      var v1 = !!(r1 && typeof r1.raw === 'string' && _fnv1a(r1.raw) === r1.checksum);
      if (typeof raw === 'string') {
        var latest = null;
        if (v0 && v1) latest = (r0.savedAt || 0) >= (r1.savedAt || 0) ? r0 : r1;
        else if (v0) latest = r0;
        else if (v1) latest = r1;
        if (latest && latest.raw === raw) return -1;
      }
      if (!v0) return 0;
      if (!v1) return 1;
      return (r0.savedAt || 0) <= (r1.savedAt || 0) ? 0 : 1;
    });
  }

  function _recordWarehouse(wk, now) {
    try {
      var wRaw = localStorage.getItem(wk);
      if (!wRaw || wRaw.length <= 8) return Promise.resolve(false);
      var prefix = 'wh_' + wk;
      return _enqueueWrite(prefix, function () {
        return _pickTargetRing(prefix, wRaw).then(function (ring) {
          if (ring < 0) return false;
          return _idbPutVerified({
            id: prefix + '_r' + ring,
            kind: 'warehouse',
            lsKey: wk,
            ring: ring,
            savedAt: now,
            checksum: _fnv1a(wRaw),
            bytes: wRaw.length * 2,
            name: wk.indexOf('classic') !== -1 ? '經典模式共用倉庫' : '一般模式共用倉庫',
            raw: wRaw
          });
        });
      });
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function recordSlot(slotNo, meta, force) {
    try {
      var n = Number(slotNo);
      if (!n || n < 1 || n > 12) return Promise.resolve(false);
      var lsKey = 'lineage_idle_save_' + n;
      var raw = localStorage.getItem(lsKey);
      if (!raw || raw.length < 16) return Promise.resolve(false);

      var now = Date.now();
      var lv = (meta && Number(meta.lv)) || 0;
      var lvChanged = lv > 0 && _lastWriteLv[n] && lv !== _lastWriteLv[n];
      if (!force && !lvChanged && _lastWriteTs[n] && (now - _lastWriteTs[n] < THROTTLE_MS)) {
        return Promise.resolve(false);
      }

      var prefix = 'slot_' + n;
      return _enqueueWrite(prefix, function () {
        return _pickTargetRing(prefix, raw).then(function (ring) {
          if (ring < 0) {
            _lastWriteTs[n] = now;
            if (lv > 0) _lastWriteLv[n] = lv;
            return Promise.all([
              _recordWarehouse('lineage_idle_warehouse', now).catch(function () { return false; }),
              _recordWarehouse('lineage_idle_warehouse_classic', now).catch(function () { return false; })
            ]).then(function () { return false; });
          }
          var rec = {
            id: prefix + '_r' + ring,
            kind: 'slot',
            slot: n,
            ring: ring,
            lsKey: lsKey,
            savedAt: now,
            checksum: _fnv1a(raw),
            bytes: raw.length * 2,
            name: (meta && meta.name) ? String(meta.name).slice(0, 24) : '',
            cls: (meta && meta.cls) ? String(meta.cls).slice(0, 24) : '',
            lv: lv,
            gold: (meta && Number(meta.gold)) || 0,
            raw: raw
          };
          return _idbPutVerified(rec).then(function () {
            // 寫入成功並讀回驗證後才更新節流時間
            _lastWriteTs[n] = now;
            if (lv > 0) _lastWriteLv[n] = lv;
            return Promise.all([
              _recordWarehouse('lineage_idle_warehouse', now).catch(function () { return false; }),
              _recordWarehouse('lineage_idle_warehouse_classic', now).catch(function () { return false; })
            ]).then(function () { return true; });
          });
        });
      }).catch(function () { return false; });
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  function listShadows() {
    return _idbGetAll().then(function (rows) {
      return rows.map(function (r) {
        var valid = !!(r && typeof r.raw === 'string' && r.raw.length > 0 && _fnv1a(r.raw) === r.checksum);
        return {
          id: r.id,
          kind: r.kind || 'slot',
          slot: r.slot || 0,
          ring: r.ring || 0,
          lsKey: r.lsKey || '',
          savedAt: r.savedAt || 0,
          checksum: r.checksum || '',
          bytes: r.bytes || 0,
          name: r.name || '',
          cls: r.cls || '',
          lv: r.lv || 0,
          gold: r.gold || 0,
          valid: valid
        };
      }).sort(function (a, b) { return b.savedAt - a.savedAt; });
    });
  }

  // 安全還原：白名單檢查 → 校驗碼檢查 → 備份現有 localStorage 至 pre_restore_* → 寫入並凍結 saveGame
  function restoreShadow(id) {
    return _idbGet(id).then(function (rec) {
      if (!rec || typeof rec.raw !== 'string' || !rec.lsKey) {
        throw new Error('找不到指定影子存檔');
      }
      if (!ALLOWED_KEY_RE.test(rec.lsKey)) {
        throw new Error('存檔鍵名不在允許白名單內：' + rec.lsKey);
      }
      if (_fnv1a(rec.raw) !== rec.checksum) {
        throw new Error('影子存檔校驗碼不符（資料已損毀），已中止還原');
      }
      var curRaw = localStorage.getItem(rec.lsKey);
      var preBackupJob = Promise.resolve(false);
      if (curRaw && curRaw.length > 0 && curRaw !== rec.raw) {
        preBackupJob = _idbPutVerified({
          id: 'pre_restore_' + rec.lsKey,
          kind: 'pre_restore',
          slot: rec.slot || 0,
          ring: -1,
          lsKey: rec.lsKey,
          savedAt: Date.now(),
          checksum: _fnv1a(curRaw),
          bytes: curRaw.length * 2,
          name: '還原前自動備份 (' + rec.lsKey + ')',
          raw: curRaw
        });
      }
      return preBackupJob.then(function () {
        // 凍結主程式 saveGame，防止重整瞬間的 beforeunload/pagehide 把記憶體舊資料蓋回；若寫入失敗須還原
        var origSaveGame = typeof window.saveGame === 'function' ? window.saveGame : null;
        try {
          window.__rbRestoring = true;
          if (origSaveGame) {
            window.saveGame = function () { return false; };
          }
          localStorage.setItem(rec.lsKey, rec.raw);
          var verify = localStorage.getItem(rec.lsKey);
          if (verify !== rec.raw) {
            throw new Error('寫入 localStorage 驗證失敗，可能儲存空間不足');
          }
          return { ok: true, lsKey: rec.lsKey, slot: rec.slot, savedAt: rec.savedAt };
        } catch (err) {
          try {
            window.__rbRestoring = false;
            if (origSaveGame) window.saveGame = origSaveGame;
          } catch (e2) {}
          throw err;
        }
      });
    });
  }

  function exportRawEmergencyJson() {
    var out = {
      format: 'myth-lineage-full-backup',
      v: 1,
      exportedAt: new Date().toISOString(),
      entries: {}
    };
    var count = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k) continue;
        if (/^(lineage_idle_|fb5_|myth_|idle_lineage_|wh_|card|equip_book|misc_book|relic_book|clan|pet)/i.test(k)) {
          out.entries[k] = localStorage.getItem(k);
          count++;
        }
      }
    } catch (e) {}
    if (!count) {
      alert('目前瀏覽器 localStorage 內沒有偵測到遊戲存檔。');
      return false;
    }
    var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '放置天堂_緊急備份_' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    return true;
  }

  function safeClearCachesOnly() {
    var jobs = [];
    try {
      if ('caches' in window) {
        jobs.push(caches.keys().then(function (ks) {
          return Promise.all(ks.map(function (k) { return caches.delete(k); }));
        }));
      }
      if ('serviceWorker' in navigator) {
        jobs.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (r) { return r.unregister(); }));
        }));
      }
    } catch (e) {}
    return Promise.all(jobs).catch(function (err) {
      alert('部分快取清理失敗（' + (err && err.message ? err.message : '未知錯誤') + '），仍將嘗試重新整理。');
    }).then(function () {
      location.href = location.pathname;
    });
  }

  function _esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function _fmtTime(ts) {
    if (!ts) return '-';
    var d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
      + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }

  function openRecoveryConsole() {
    var existing = document.getElementById('rb-recovery-modal');
    if (existing) existing.remove();

    var wrap = document.createElement('div');
    wrap.id = 'rb-recovery-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483640;background:rgba(2,6,23,0.92);display:flex;align-items:center;justify-content:center;padding:calc(14px + env(safe-area-inset-top, 0px)) 14px calc(14px + env(safe-area-inset-bottom, 0px));font-family:"Microsoft JhengHei",system-ui,sans-serif;color:#e2e8f0;';
    wrap.innerHTML =
      '<div style="width:100%;max-width:680px;max-height:90vh;max-height:90dvh;display:flex;flex-direction:column;background:#0f172a;border:2px solid #f59e0b;border-radius:14px;overflow:hidden;box-shadow:0 12px 48px rgba(0,0,0,0.85);">'
      + '<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:linear-gradient(90deg,#1e293b,#3b2208);border-bottom:1px solid #334155;">'
      + '<div style="font-size:16px;font-weight:800;color:#fde68a;">🛡️ 啟動修復與影子存檔控制台</div>'
      + '<button id="rb-close-btn" type="button" style="background:#334155;color:#f8fafc;border:1px solid #64748b;border-radius:7px;padding:7px 14px;min-height:38px;font-weight:700;cursor:pointer;">✕ 關閉</button>'
      + '</div>'
      + '<div style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;font-size:13px;line-height:1.5;">'
      + '<div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px 12px;">'
      + '<div style="font-weight:700;color:#93c5fd;margin-bottom:6px;">⚡ 緊急工具（不動現有存檔；匯出檔相容「完整備份」還原）</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;">'
      + '<button id="rb-export-raw" type="button" style="background:#0369a1;color:#fff;border:1px solid #38bdf8;border-radius:8px;padding:9px 14px;min-height:42px;font-weight:700;cursor:pointer;">💾 緊急匯出全部本機存檔</button>'
      + '<button id="rb-clear-cache" type="button" style="background:#7c2d12;color:#ffedd5;border:1px solid #f97316;border-radius:8px;padding:9px 14px;min-height:42px;font-weight:700;cursor:pointer;">🔄 安全清快取並重整（保留存檔）</button>'
      + '</div></div>'
      + (_bootErrors.length ? '<div style="background:#450a0a;border:1px solid #ef4444;border-radius:10px;padding:10px 12px;"><div style="font-weight:700;color:#fca5a5;margin-bottom:4px;">⚠️ 偵測到啟動錯誤 (' + _bootErrors.length + ')</div><div style="font-size:11.5px;color:#fecaca;word-break:break-all;">' + _bootErrors.slice(0, 5).map(_esc).join('<br>') + '</div></div>' : '')
      + '<div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:10px 12px;">'
      + '<div style="font-weight:700;color:#fde68a;margin-bottom:6px;">📦 IndexedDB 雙槽輪替影子存檔（還原前自動建立 pre_restore 備份）</div>'
      + '<div id="rb-shadow-list" style="color:#94a3b8;">⏳ 正在讀取影子存檔...</div>'
      + '</div>'
      + '</div></div>';

    document.body.appendChild(wrap);
    document.getElementById('rb-close-btn').onclick = function () { wrap.remove(); };
    document.getElementById('rb-export-raw').onclick = exportRawEmergencyJson;
    document.getElementById('rb-clear-cache').onclick = function () {
      if (confirm('只清除程式與網頁快取，不會刪除任何角色存檔。確定執行？')) safeClearCachesOnly();
    };

    listShadows().then(function (rows) {
      var box = document.getElementById('rb-shadow-list');
      if (!box) return;
      if (!rows.length) {
        box.innerHTML = '<div style="color:#94a3b8;">目前尚無影子存檔快照（進入遊戲自動存檔後將自動建立雙槽備份）。</div>';
        return;
      }
      box.innerHTML = rows.map(function (r) {
        var title = r.kind === 'pre_restore'
          ? ('🧯 ' + _esc(r.name))
          : (r.kind === 'warehouse'
            ? ('🏦 ' + _esc(r.name) + '（' + (r.ring === 0 ? '槽A' : '槽B') + '）')
            : ('⚔️ 存檔格 #' + r.slot + '（' + (r.ring === 0 ? '槽A' : '槽B') + '）' + (r.name ? ' · ' + _esc(r.name) : '') + (r.lv ? ' Lv.' + r.lv : '')));
        var statusBadge = r.valid
          ? '<span style="color:#4ade80;font-weight:700;">✅ 校驗通過</span>'
          : '<span style="color:#f87171;font-weight:700;">❌ 校驗異常</span>';
        return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid #334155;">'
          + '<div style="min-width:0;flex:1 1 220px;"><div style="font-weight:700;color:#f8fafc;">' + title + '</div>'
          + '<div style="font-size:11.5px;color:#94a3b8;">時間：' + _fmtTime(r.savedAt) + ' ｜ ' + statusBadge + ' ｜ ' + (r.bytes / 1024).toFixed(1) + ' KB ｜ #' + _esc(r.checksum) + '</div></div>'
          + (r.valid ? '<button type="button" data-rb-restore="' + _esc(r.id) + '" style="background:#15803d;color:#fff;border:1px solid #4ade80;border-radius:8px;padding:9px 14px;min-height:42px;font-size:12.5px;font-weight:700;cursor:pointer;">還原此快照</button>' : '')
          + '</div>';
      }).join('');
      Array.prototype.forEach.call(box.querySelectorAll('[data-rb-restore]'), function (btn) {
        btn.onclick = function () {
          var sid = btn.getAttribute('data-rb-restore');
          if (!confirm('確定要將此影子快照還原至本機存檔？（系統會先自動備份現有存檔至 pre_restore，還原後重新載入）')) return;
          restoreShadow(sid).then(function () {
            alert('✅ 影子存檔還原成功！即將重新載入遊戲。');
            location.href = location.pathname;
          }).catch(function (err) {
            alert('❌ 還原失敗：' + (err && err.message ? err.message : String(err)));
          });
        };
      });
    }).catch(function (err) {
      var box = document.getElementById('rb-shadow-list');
      if (box) box.innerHTML = '<div style="color:#f87171;">❌ 讀取 IndexedDB 影子存檔失敗：' + _esc(err && err.message ? err.message : String(err)) + '（無痕模式或儲存空間受限時可能發生）</div>';
    });
  }

  var _bootHealthy = false;

  function _isCoreBooted() {
    try {
      if (window.__mythBootComplete === true) return true;
      var hasDb = typeof DB !== 'undefined' && !!DB && typeof DB.items === 'object' && !!DB.items;
      var hasSave = typeof saveGame === 'function';
      var hasTail = !!window.FullBackup;
      return hasDb && hasSave && hasTail;
    } catch (e) {
      return false;
    }
  }

  function _hideEmergencyButton(byUser) {
    if (byUser) _userDismissed = true;
    var el = document.getElementById('rb-emergency-fab');
    if (el) el.remove();
    _emergencyBtnShown = false;
  }

  function _markBootHealthyIfReady() {
    if (_isCoreBooted()) {
      _bootHealthy = true;
      _hideEmergencyButton(false);
    }
  }

  function _showEmergencyButton() {
    if (_userDismissed || _emergencyBtnShown || !document.body || _bootHealthy || _isCoreBooted()) return;
    _emergencyBtnShown = true;
    var wrap = document.createElement('div');
    wrap.id = 'rb-emergency-fab';
    wrap.style.cssText = 'position:fixed;right:10px;bottom:78px;bottom:calc(78px + env(safe-area-inset-bottom, 0px));z-index:2147483630;display:inline-flex;align-items:center;gap:6px;max-width:calc(100vw - 20px);background:#991b1b;color:#fef2f2;border:2px solid #f59e0b;border-radius:999px;padding:4px 6px 4px 12px;box-shadow:0 4px 18px rgba(0,0,0,0.6);font-family:"Microsoft JhengHei",system-ui,sans-serif;';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '🛡️ 緊急存檔救援';
    btn.style.cssText = 'background:transparent;color:#fef2f2;border:none;padding:6px 4px;min-height:36px;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;';
    btn.onclick = openRecoveryConsole;

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.title = '隱藏此提示';
    closeBtn.setAttribute('aria-label', '關閉緊急存檔救援按鈕');
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = 'background:rgba(15,23,42,0.55);color:#fde68a;border:1px solid rgba(251,191,36,0.55);border-radius:999px;width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;cursor:pointer;flex-shrink:0;';
    closeBtn.onclick = function () { _hideEmergencyButton(true); };

    wrap.appendChild(btn);
    wrap.appendChild(closeBtn);
    document.body.appendChild(wrap);
  }

  function _recordBootError(msg) {
    if (_bootErrors.length < 30) _bootErrors.push(String(msg || 'Unknown boot error'));
    if (_bootHealthy || _isCoreBooted()) {
      _bootHealthy = true;
      return;
    }
    if (document.body) _showEmergencyButton();
    else document.addEventListener('DOMContentLoaded', _showEmergencyButton, { once: true });
  }

  document.addEventListener('DOMContentLoaded', _markBootHealthyIfReady, { once: true });
  window.addEventListener('load', _markBootHealthyIfReady, { once: true });

  // Capture 模式僅攔截 <script> 載入失敗與真正的未捕獲 JS 執行期錯誤，忽略圖片/音效等一般資源錯誤
  window.addEventListener('error', function (ev) {
    if (!ev) return;
    if (ev.target && ev.target !== window) {
      if (ev.target.tagName === 'SCRIPT') {
        _recordBootError('Script load failed: ' + (ev.target.src || 'unknown'));
      }
      return;
    }
    _recordBootError(ev.message || 'Unknown script error');
  }, true);

  window.addEventListener('unhandledrejection', function (ev) {
    if (_bootHealthy || _isCoreBooted()) return;
    var reason = ev && ev.reason;
    _recordBootError('Promise rejection: ' + (reason && reason.message ? reason.message : String(reason)));
  });

  if (/[?&]recovery=1(?:&|$)/.test(location.search || '')) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', openRecoveryConsole, { once: true });
    } else {
      openRecoveryConsole();
    }
  }

  window.SaveShadow = {
    recordSlot: recordSlot,
    listShadows: listShadows,
    restoreShadow: restoreShadow,
    exportRawEmergencyJson: exportRawEmergencyJson,
    safeClearCachesOnly: safeClearCachesOnly,
    openRecoveryConsole: openRecoveryConsole,
    markBootComplete: function () { window.__mythBootComplete = true; _markBootHealthyIfReady(); },
    getBootErrors: function () { return _bootErrors.slice(); }
  };
  window.openRecoveryConsole = openRecoveryConsole;
})();
