/* =========================================================================
   放置天堂：神話開端 — S3 全帳號完整備份＆5MB 存檔空間檢視 (v4.42-qol-wave2)
   1. 一鍵打包本機全部角色格（1~12）、共用倉庫、四大圖鑑、寵物、血盟、傭兵帳本與設定偏好
   2. 一鍵還原（驗證格式＋清單確認＋寫入失敗 100% 自動回滾）
   3. localStorage 容量分析（UTF-16 位元組 vs 5MB 配額），達 75% 自動亮起警告條
   4. 支援一鍵清理舊版修復備份快照（fb5_repair_backup_*），絕不動正式角色存檔
   ========================================================================= */
(function () {
  if (typeof window === 'undefined' || window.FullBackup) return;

  const BACKUP_FORMAT = 'myth-lineage-full-backup';
  const BACKUP_VERSION = 1;
  const QUOTA_BYTES = 5 * 1024 * 1024; // 瀏覽器典型 5MB localStorage 上限
  const WARN_RATIO = 0.75;             // 達 75% (約 3.75MB) 自動警示

  const EXTRA_KEYS = new Set([
    'lineage_vfx_off',
    'lineage_vfx_num_off',
    'inventorySortMode'
  ]);
  const EXCLUDE_EXACT = new Set([
    'fb5_active_role_sessions_v1',
    'fb5_clan_state_v1_lock',
    'fb5_merc_exp_ledger_lock',
    '__fs_migrated_v1',
    'lineage_idle_offline_v1_max_seen_ts',
    'lineage_idle_item_transaction',
    'myth_boot_auto_upd_guard'
  ]);

  function _isGameStorageKey(k) {
    if (!k || typeof k !== 'string') return false;
    if (EXCLUDE_EXACT.has(k)) return false;
    if (/^myth_slot_owner_/i.test(k)) return false;
    if (/_lock$/i.test(k)) return false;
    if (/^fb5_repair_backup_/i.test(k)) return false; // 修復暫存快照不打包進備份檔（可在空間工具單獨清理）
    if (k === 'lineage_wh_grid_v1' || EXTRA_KEYS.has(k)) return true;
    return /^(lineage_idle_|fb5_|myth_|idle_lineage_|wh_|card|equip_book|misc_book|relic_book|clan|pet)/i.test(k);
  }

  function _classifyKey(k) {
    if (/^fb5_repair_backup_/i.test(k)) return 'repairBak';
    if (/^lineage_idle_save_/i.test(k)) return 'slots';
    if (/warehouse|^wh_/i.test(k)) return 'warehouse';
    if (/(book|dex|card)/i.test(k)) return 'books';
    if (/(clan|pet|merc|pandora|clear_day|throne_daily)/i.test(k)) return 'social';
    return 'other';
  }

  function _utf16Bytes(str) {
    return (typeof str === 'string' ? str.length : 0) * 2;
  }

  function fmtBytes(bytes) {
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return bytes + ' B';
  }

  function analyzeStorageUsage() {
    const buckets = {
      slots:     { label: '角色存檔（1~12 格）', bytes: 0, count: 0 },
      warehouse: { label: '共用倉庫',            bytes: 0, count: 0 },
      books:     { label: '四大圖鑑／收集冊',    bytes: 0, count: 0 },
      social:    { label: '血盟／寵物／傭兵／活動', bytes: 0, count: 0 },
      repairBak: { label: '舊修復快照（可清）',  bytes: 0, count: 0 },
      other:     { label: '系統設定與其他',      bytes: 0, count: 0 }
    };
    let totalBytes = 0;
    let totalKeys = 0;
    let plaintextCount = 0;
    let plaintextBytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        const v = localStorage.getItem(k) || '';
        const sz = _utf16Bytes(k) + _utf16Bytes(v);
        totalBytes += sz;
        totalKeys++;
        const b = buckets[_classifyKey(k)] || buckets.other;
        b.bytes += sz;
        b.count++;
        if (typeof _isLzManagedStorageKey === 'function' && _isLzManagedStorageKey(k) && v.length >= 1024 && v.slice(0, 4) !== 'LZ1:') {
          plaintextCount++;
          plaintextBytes += sz;
        }
      }
    } catch (e) {}
    const ratio = totalBytes / QUOTA_BYTES;
    return {
      totalBytes,
      totalKeys,
      plaintextCount,
      plaintextBytes,
      quotaBytes: QUOTA_BYTES,
      ratio,
      pct: Math.min(100, Math.round(ratio * 1000) / 10),
      warn: ratio >= WARN_RATIO,
      danger: ratio >= 0.90,
      buckets
    };
  }

  function collectFullBackupObject() {
    try { if (typeof saveGame === 'function' && typeof player !== 'undefined' && player && player.cls) saveGame(); } catch (e) {}
    const entries = {};
    let slotCount = 0;
    let whCount = 0;
    let totalKeys = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!_isGameStorageKey(k)) continue;
        const v = localStorage.getItem(k);
        if (v == null) continue;
        entries[k] = v;
        totalKeys++;
        if (/^lineage_idle_save_\d+$/i.test(k)) slotCount++;
        else if (/warehouse/i.test(k)) whCount++;
      }
    } catch (e) {}
    return {
      format: BACKUP_FORMAT,
      v: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      gameVersion: (typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : 'v4.42'),
      stats: { totalKeys, slotCount, whCount },
      entries
    };
  }

  function exportFullBackup() {
    if (typeof _FS !== 'undefined' && _FS) {
      alert('此安裝版使用獨立檔案儲存，暫不支援瀏覽器全帳號匯出。');
      return false;
    }
    const data = collectFullBackupObject();
    if (!data.stats.totalKeys) {
      alert('目前沒有找到任何可備份的遊戲資料。');
      return false;
    }
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
    const filename = `神話放置天堂_全帳號完整備份_${stamp}.json`;
    const json = JSON.stringify(data);
    try {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {}
      }, 400);
      if (typeof logSys === 'function') {
        logSys(`<span class="text-emerald-300 font-bold">📦 全帳號完整備份已匯出：</span>共 ${data.stats.slotCount} 個角色存檔、${data.stats.totalKeys} 項資料（${fmtBytes(_utf16Bytes(json) / 2)}）。`);
      }
      return true;
    } catch (e) {
      alert('匯出備份檔失敗：' + (e && e.message ? e.message : String(e)));
      return false;
    }
  }

  function _findBadBackupEntry(entries, keys) {
    for (const k of keys) {
      const isSlot = /^lineage_idle_save_\d+$/.test(k);
      const isWh = /^lineage_idle_warehouse(?:_classic)?$/.test(k);
      if (!isSlot && !isWh) continue;
      try {
        let s = entries[k];
        if (s.startsWith('LZ1:')) {
          if (typeof LZString === 'undefined' || typeof LZString.decompressFromUTF16 !== 'function') return k;
          s = LZString.decompressFromUTF16(s.slice(4));
        }
        if (!s) return k;
        if (typeof _saveUnwrap === 'function') {
          const unwrapped = _saveUnwrap(s);
          if (unwrapped && unwrapped.signed && !unwrapped.ok) return k;
          if (unwrapped && typeof unwrapped.payload === 'string') s = unwrapped.payload;
        }
        const d = JSON.parse(s);
        if (!d || typeof d !== 'object') return k;
        if (isSlot && typeof _validatePortableSave === 'function') _validatePortableSave(d);
      } catch (e) {
        return k;
      }
    }
    return null;
  }

  function restoreFullBackupFromJson(rawText) {
    if (typeof _FS !== 'undefined' && _FS) {
      return { ok: false, error: '此安裝版使用獨立檔案儲存，暫不支援瀏覽器全帳號還原。' };
    }
    try {
      if (localStorage.getItem('lineage_idle_item_transaction') != null) {
        return { ok: false, error: '偵測到未完成的物品交易，請先重新載入頁面完成復原後再還原備份。' };
      }
    } catch (e) {}
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      return { ok: false, error: '備份檔不是有效的 JSON 格式。' };
    }
    if (!parsed || parsed.format !== BACKUP_FORMAT || !parsed.entries || typeof parsed.entries !== 'object') {
      return { ok: false, error: '此檔案不是「神話放置天堂」的全帳號完整備份檔。\n（若為單一角色存檔，請改用選角畫面的「匯入進度」）' };
    }
    const keys = Object.keys(parsed.entries).filter((k) => _isGameStorageKey(k) && typeof parsed.entries[k] === 'string');
    if (!keys.length) {
      return { ok: false, error: '備份檔內沒有有效的遊戲資料條目。' };
    }
    const badKey = _findBadBackupEntry(parsed.entries, keys);
    if (badKey) {
      return { ok: false, error: `備份檔核心資料損毀或校驗未通過（${badKey}），已取消還原，現有存檔完全未變更。` };
    }
    const slotCnt = keys.filter((k) => /^lineage_idle_save_\d+$/i.test(k)).length;
    const when = parsed.exportedAt ? String(parsed.exportedAt).replace('T', ' ').slice(0, 19) : '未知時間';
    const ok = typeof confirm === 'function'
      ? confirm(`確定要還原這份「全帳號完整備份」嗎？\n\n• 匯出時間：${when}\n• 包含角色存檔：${slotCnt} 格\n• 包含總資料條目：${keys.length} 項（含倉庫、四大圖鑑、血盟、寵物與設定）\n\n⚠️ 本操作將覆蓋此瀏覽器目前的全部角色與倉庫進度，還原完成後將自動重新載入頁面。`)
      : true;
    if (!ok) return { ok: false, cancelled: true };

    // 完整記憶體快照以支援 100% 失敗回滾
    const beforeMap = new Map();
    const existingGameKeys = [];
    let mutated = false;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        if (_isGameStorageKey(k)) {
          existingGameKeys.push(k);
          beforeMap.set(k, localStorage.getItem(k));
        }
      }
      if (typeof _lzWorkerRev !== 'undefined' && _lzWorkerRev) {
        new Set([...existingGameKeys, ...keys]).forEach((k) => { _lzWorkerRev[k] = (_lzWorkerRev[k] || 0) + 1; });
      }
      mutated = true;
      // 先清除舊角色／舊資料鍵，避免已刪除角色復活
      for (const k of existingGameKeys) localStorage.removeItem(k);
      for (const k of keys) localStorage.setItem(k, parsed.entries[k]);
      window.__fb5RestoreLock = true;
      try { if (typeof _lzDecodeCache !== 'undefined' && _lzDecodeCache && _lzDecodeCache.clear) _lzDecodeCache.clear(); } catch (e) {}
      return { ok: true, slotCnt, totalKeys: keys.length };
    } catch (e) {
      // 寫入失敗（如配額不足）：逐鍵嘗試回滾，並誠實回報無法回滾的鍵
      const failed = [];
      if (mutated) {
        for (const k of keys) { try { localStorage.removeItem(k); } catch (e2) {} }
        beforeMap.forEach((v, k) => {
          try { if (v != null) localStorage.setItem(k, v); } catch (e2) { failed.push(k); }
        });
      }
      return {
        ok: false,
        error: failed.length
          ? '還原失敗，以下資料未能自動回滾：' + failed.join(', ')
          : '還原失敗（可能是瀏覽器儲存空間不足），已自動回滾保持原存檔不變：' + (e && e.message ? e.message : String(e))
      };
    }
  }

  function triggerImportFullBackup() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = restoreFullBackupFromJson(String(reader.result || ''));
        if (res.cancelled) return;
        if (!res.ok) {
          alert('⚠️ ' + (res.error || '還原失敗'));
          return;
        }
        alert(`✅ 全帳號完整備份還原成功！\n已恢復 ${res.slotCnt} 個角色存檔與 ${res.totalKeys} 項資料，即將重新載入頁面。`);
        location.reload();
      };
      reader.onerror = () => alert('讀取備份檔失敗。');
      reader.readAsText(f, 'utf-8');
    };
    inp.click();
  }

  function cleanRepairBackups() {
    const targets = [];
    let freed = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && /^fb5_repair_backup_/i.test(k)) {
          const v = localStorage.getItem(k) || '';
          targets.push(k);
          freed += _utf16Bytes(k) + _utf16Bytes(v);
        }
      }
      if (!targets.length) {
        alert('目前沒有可清理的舊版修復快照。');
        return 0;
      }
      if (typeof confirm === 'function' && !confirm(`確定要清理 ${targets.length} 筆舊版修復備份快照（可釋放約 ${fmtBytes(freed)}）嗎？\n（只會清除修復工具留下的舊快照，絕不動正式角色與倉庫存檔）`)) {
        return 0;
      }
      targets.forEach((k) => localStorage.removeItem(k));
      clearIdbRepairBackups().catch(() => {});
    } catch (e) {}
    renderQuotaBanners();
    renderFullBackupModalBody();
    if (typeof logSys === 'function') {
      logSys(`<span class="text-emerald-300">🧹 已清理 ${targets.length} 筆舊修復快照，釋放約 ${fmtBytes(freed)} 存檔空間。</span>`);
    }
    return freed;
  }

  function _ensureBackupModal() {
    let m = document.getElementById('full-backup-modal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'full-backup-modal';
    m.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    m.style.cssText = 'z-index:9990;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);padding-top:calc(12px + env(safe-area-inset-top,0px));padding-bottom:calc(12px + env(safe-area-inset-bottom,0px));';
    m.onclick = (e) => { if (e.target === m) closeFullBackupModal(); };
    m.innerHTML = `
      <div class="w-full rounded-xl border border-amber-500/60 bg-slate-900 text-slate-100 shadow-2xl flex flex-col overflow-hidden" style="max-width:32rem;max-height:88dvh;">
        <div class="flex items-center justify-between px-4 py-3 border-b border-slate-700" style="background:rgba(2,6,23,0.9);">
          <div class="font-bold text-amber-300 text-base">📦 全帳號完整備份 ＆ 存檔空間檢視</div>
          <button type="button" onclick="closeFullBackupModal()" class="btn px-3 py-1 text-xs bg-slate-800 border-slate-600 text-slate-200">關閉</button>
        </div>
        <div id="full-backup-modal-body" class="p-4 overflow-y-auto flex flex-col gap-3 text-sm"></div>
      </div>`;
    document.body.appendChild(m);
    return m;
  }

  function renderFullBackupModalBody() {
    const body = document.getElementById('full-backup-modal-body');
    if (!body) return;
    const u = analyzeStorageUsage();
    const barColor = u.danger ? '#ef4444' : (u.warn ? '#f59e0b' : '#22c55e');
    const statusText = u.danger
      ? '⚠️ 空間嚴重逼近上限！請立即匯出全帳號備份並清理舊修復快照。'
      : (u.warn ? '⚠️ 存檔空間已超過 75%，建議先匯出完整備份並適度整理倉庫／快照。' : '✅ 存檔空間充裕。');

    const rows = Object.keys(u.buckets).map((k) => {
      const b = u.buckets[k];
      const pct = Math.min(100, Math.round((b.bytes / u.quotaBytes) * 1000) / 10);
      return `<div class="flex items-center justify-between text-xs py-1 border-b border-slate-800">
        <span class="text-slate-300">${b.label} <span class="text-slate-500">(${b.count} 項)</span></span>
        <span class="font-mono text-sky-300">${fmtBytes(b.bytes)} <span class="text-slate-500">(${pct}%)</span></span>
      </div>`;
    }).join('');

    body.innerHTML = `
      <div class="rounded-lg border border-slate-700 bg-slate-950/70 p-3 flex flex-col gap-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-slate-200">本機存檔總用量（對照 5 MB 配額）</span>
          <span class="font-bold font-mono" style="color:${barColor};">${fmtBytes(u.totalBytes)} / 5.00 MB (${u.pct}%)</span>
        </div>
        <div class="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
          <div style="width:${u.pct}%;height:100%;background:${barColor};transition:width .25s;"></div>
        </div>
        <div class="text-xs" style="color:${u.warn ? '#fcd34d' : '#86efac'};">${statusText}</div>
        <div class="mt-1">${rows}</div>
        ${u.buckets.repairBak.count > 0 ? `<button type="button" onclick="window.FullBackup.cleanRepairBackups()" class="btn mt-1 py-1.5 text-xs bg-amber-950/80 border-amber-600/70 text-amber-200 font-bold">🧹 清理舊修復快照（可釋放 ${fmtBytes(u.buckets.repairBak.bytes)}）</button>` : ''}
      </div>

      <div class="rounded-lg border border-sky-700/60 bg-sky-950/25 p-3 flex flex-col gap-2">
        <div class="font-bold text-sky-300 text-sm">一次打包全部進度（換手機／重灌最方便）</div>
        <div class="text-xs text-slate-300 leading-relaxed">
          單次匯出即可包含<b>全部 1~12 格角色、共用倉庫、四大圖鑑、血盟、寵物、傭兵待領帳本與系統設定</b>，不需逐格匯出。還原失敗會 100% 自動回滾，絕不破壞現有進度。
        </div>
        <div class="grid grid-cols-2 gap-2 mt-1">
          <button type="button" onclick="window.FullBackup.exportFullBackup()" class="btn py-2.5 text-sm font-bold bg-emerald-900/85 hover:bg-emerald-800 border-emerald-500 text-emerald-100">📥 匯出全帳號備份</button>
          <button type="button" onclick="window.FullBackup.triggerImportFullBackup()" class="btn py-2.5 text-sm font-bold bg-amber-900/85 hover:bg-amber-800 border-amber-500 text-amber-100">📤 還原全帳號備份</button>
        </div>
      </div>`;
  }

  function openFullBackupModal() {
    const m = _ensureBackupModal();
    renderFullBackupModalBody();
    m.classList.remove('hidden');
  }

  function closeFullBackupModal() {
    const m = document.getElementById('full-backup-modal');
    if (m) m.classList.add('hidden');
  }

  function renderQuotaBanners() {
    const u = analyzeStorageUsage();
    ['quota-warn-load', 'quota-warn-set'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (!u.warn) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
      }
      el.classList.remove('hidden');
      el.innerHTML = `<span>⚠️ 存檔空間已用 <b>${u.pct}%</b>（${fmtBytes(u.totalBytes)} / 5MB），建議立即備份並清理舊快照</span><button type="button" onclick="openFullBackupModal()" class="btn px-2 py-0.5 text-xs bg-amber-900 border-amber-500 text-amber-100 shrink-0">查看 / 備份</button>`;
    });
  }

  // 🚀 v4.63.11 (Phase 1)：冷備份（舊修復快照 fb5_repair_backup_* 與遺留角色舊備份 lineage_idle_save_<n>_bak）
  //    驗證回讀完全一致後安全卸載至 IndexedDB，釋放 localStorage 5MB 配額；絕不碰正式主存與寵物同步 _bak。
  const COLD_IDB_NAME = 'myth_lineage_cold_backups_v1';
  const COLD_IDB_STORE = 'cold_backups';
  function _isOffloadableColdBackupKey(k) {
    if (!k || typeof k !== 'string') return false;
    return /^fb5_repair_backup_/i.test(k) || /^lineage_idle_save_\d+_bak$/i.test(k);
  }
  function _openColdBackupDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined' || !indexedDB || typeof indexedDB.open !== 'function') {
        reject(new Error('indexedDB unavailable'));
        return;
      }
      let req;
      try { req = indexedDB.open(COLD_IDB_NAME, 1); } catch (e) { reject(e); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(COLD_IDB_STORE)) {
          db.createObjectStore(COLD_IDB_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('open failed'));
    });
  }
  function _idbPutAndVerify(db, key, value) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(COLD_IDB_STORE, 'readwrite');
      const store = tx.objectStore(COLD_IDB_STORE);
      let recKey = key;
      const gReq = store.get(key);
      gReq.onsuccess = () => {
        const existing = gReq.result;
        if (existing && existing.value === value) return; // 已有完全相同的副本，免重複覆寫
        if (existing) {
          recKey = key + '@' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        }
        store.put({ key: recKey, srcKey: key, value, savedAt: Date.now() });
      };
      gReq.onerror = () => reject(gReq.error || new Error('pre-get failed'));
      tx.oncomplete = () => {
        const rtx = db.transaction(COLD_IDB_STORE, 'readonly');
        const rreq = rtx.objectStore(COLD_IDB_STORE).get(recKey);
        rreq.onsuccess = () => {
          const rec = rreq.result;
          resolve(!!(rec && rec.key === recKey && rec.value === value));
        };
        rreq.onerror = () => reject(rreq.error || new Error('verify read failed'));
      };
      tx.onerror = () => reject(tx.error || new Error('put tx failed'));
      tx.onabort = () => reject(tx.error || new Error('put tx aborted'));
    });
  }
  async function restoreColdBackup(recKey) {
    if (!recKey || typeof recKey !== 'string') return { ok: false, error: 'invalid key' };
    let db = null;
    try {
      db = await _openColdBackupDb();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(COLD_IDB_STORE, 'readonly');
        const req = tx.objectStore(COLD_IDB_STORE).get(recKey);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error('get failed'));
      });
      if (!rec || typeof rec.value !== 'string') return { ok: false, error: 'not found' };
      const targetKey = rec.srcKey || rec.key;
      if (!_isOffloadableColdBackupKey(targetKey)) return { ok: false, error: 'disallowed target key' };
      localStorage.setItem(targetKey, rec.value);
      return { ok: true, targetKey, bytes: _utf16Bytes(rec.value) };
    } catch (e) {
      return { ok: false, error: String(e) };
    } finally {
      if (db && typeof db.close === 'function') { try { db.close(); } catch (e) {} }
    }
  }
  async function clearIdbRepairBackups() {
    let db = null;
    try {
      db = await _openColdBackupDb();
      const all = await new Promise((resolve, reject) => {
        const tx = db.transaction(COLD_IDB_STORE, 'readonly');
        const req = tx.objectStore(COLD_IDB_STORE).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => reject(req.error || new Error('getAll failed'));
      });
      const toDel = all.filter(r => r && /^fb5_repair_backup_/i.test(r.srcKey || r.key || ''));
      if (!toDel.length) return 0;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(COLD_IDB_STORE, 'readwrite');
        const store = tx.objectStore(COLD_IDB_STORE);
        toDel.forEach(r => store.delete(r.key));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('delete failed'));
      });
      return toDel.length;
    } catch (e) {
      return 0;
    } finally {
      if (db && typeof db.close === 'function') { try { db.close(); } catch (e) {} }
    }
  }
  async function offloadColdBackups() {
    if (typeof _FS !== 'undefined' && _FS) return { ok: true, moved: 0, freedBytes: 0, skipped: 'fs' };
    if (typeof catchupActive === 'function' && catchupActive()) return { ok: true, moved: 0, freedBytes: 0, skipped: 'catchup' };
    if (typeof localStorage === 'undefined') return { ok: false, moved: 0, freedBytes: 0, skipped: 'no-ls' };
    const candidates = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (_isOffloadableColdBackupKey(k)) candidates.push(k);
      }
    } catch (e) {
      return { ok: false, moved: 0, freedBytes: 0, error: String(e) };
    }
    if (!candidates.length) return { ok: true, moved: 0, freedBytes: 0 };
    let db = null;
    let moved = 0;
    let freedBytes = 0;
    try {
      db = await _openColdBackupDb();
      for (const k of candidates) {
        const val = localStorage.getItem(k);
        if (val == null) continue;
        const verified = await _idbPutAndVerify(db, k, val);
        if (verified && localStorage.getItem(k) === val) {
          localStorage.removeItem(k);
          moved++;
          freedBytes += _utf16Bytes(k) + _utf16Bytes(val);
        }
      }
      if (moved > 0 && window._storageTelemetry) {
        window._storageTelemetry.coldOffloadedCount += moved;
      }
      if (moved > 0) {
        try { renderQuotaBanners(); } catch (e) {}
      }
      return { ok: true, moved, freedBytes };
    } catch (e) {
      return { ok: false, moved, freedBytes, error: String(e) };
    } finally {
      if (db && typeof db.close === 'function') { try { db.close(); } catch (e) {} }
    }
  }
  async function listColdBackups() {
    let db = null;
    try {
      db = await _openColdBackupDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(COLD_IDB_STORE, 'readonly');
        const req = tx.objectStore(COLD_IDB_STORE).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => reject(req.error || new Error('getAll failed'));
      });
    } catch (e) {
      return [];
    } finally {
      if (db && typeof db.close === 'function') { try { db.close(); } catch (e) {} }
    }
  }
  function getStorageTelemetry() {
    const usage = analyzeStorageUsage();
    return {
      usage,
      counters: window._storageTelemetry ? Object.assign({}, window._storageTelemetry) : {}
    };
  }

  window.openFullBackupModal = openFullBackupModal;
  window.closeFullBackupModal = closeFullBackupModal;
  window.FullBackup = {
    analyzeStorageUsage,
    collectFullBackupObject,
    exportFullBackup,
    restoreFullBackupFromJson,
    triggerImportFullBackup,
    cleanRepairBackups,
    offloadColdBackups,
    listColdBackups,
    restoreColdBackup,
    clearIdbRepairBackups,
    getStorageTelemetry,
    openFullBackupModal,
    closeFullBackupModal,
    renderQuotaBanners,
    fmtBytes
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
      try { renderQuotaBanners(); } catch (e) {}
      setTimeout(() => {
        if (typeof catchupActive === 'function' && catchupActive()) return;
        offloadColdBackups().catch(() => {});
      }, 6000);
    });
  }
})();
