// =========================================================================
// 📱 v2.0 放置天堂(神話開端) 手機版 × 電腦版雙 UI 共存外掛引擎（方案 B：精簡直覺村莊大廳 + 全螢幕分頁）
//   ・單一程式碼庫與單一存檔格式，自動偵測手機寬度（≤900px）或手動隨時切換「📱手機版 / 🖥️電腦版」
//   ・電腦版 UI 0 改動；手機版採固定 100dvh 精簡單手操作（村莊以 NPC 選項區塊取代擁擠小地圖、非戰況頁全螢幕顯示）
// =========================================================================
'use strict';

(function () {
  const MODE_KEY = 'lineage_idle_ui_mode_v1';       // 'auto' | 'mobile' | 'desktop'
  const POWERSAVE_KEY = 'lineage_idle_mob_ps_v1';   // '1' | '0'
  const BAGVIEW_KEY = 'lineage_idle_mob_baglist_v1'; // '1' (清單) | '0' (格線)
  const MOBILE_V2_KEY = 'myth_mobile_v2';            // '0' = 緊急退回舊版手機 CSS 基座

  // 🛡️ Phase 2+3 執行期緊急回退開關與共用行動端核心工具（網址加 ?mobile_v2=0 可即時停用，?mobile_v2=1 恢復）
  (function initMobileV2Core() {
    let qsVal = null;
    let storedVal = null;
    try { qsVal = new URLSearchParams(location.search || '').get('mobile_v2'); } catch (e) {}
    try { storedVal = localStorage.getItem(MOBILE_V2_KEY); } catch (e) {}
    if (qsVal === '0' || qsVal === '1') {
      storedVal = qsVal; // 即使 localStorage 配額已滿（QuotaExceededError），當次仍優先以網址參數生效
      try { localStorage.setItem(MOBILE_V2_KEY, qsVal); } catch (e) {}
    }
    try {
      document.documentElement.classList.toggle('mobile-v2-off', storedVal === '0');
    } catch (e) {}

    const modalStack = [];
    let modalObs = null;

    function isEnabled() {
      return typeof document !== 'undefined' && !document.documentElement.classList.contains('mobile-v2-off');
    }

    function isShown(el) {
      if (!el || typeof el.getClientRects !== 'function') return false;
      if (el.getClientRects().length === 0) return false;
      const cs = getComputedStyle(el);
      return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0;
    }

    function syncKeyboard() {
      if (typeof document === 'undefined') return;
      if (!isEnabled()) {
        document.documentElement.style.setProperty('--kb', '0px');
        return;
      }
      const vv = window.visualViewport;
      if (!vv) return;
      const kb = vv.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty('--kb', kb + 'px');
    }

    function _refreshModalObserver() {
      if (typeof MutationObserver !== 'function') return;
      if (modalObs) { modalObs.disconnect(); modalObs = null; }
      if (modalStack.length === 0) return;
      // 同時監看 class 與 style（syncModals 僅於 zIndex 實質變更時寫入，避免自我觸發循環）
      modalObs = new MutationObserver(() => { syncModals(); });
      modalStack.forEach((el) => {
        if (el && el.isConnected) modalObs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
      });
      if (document.body) modalObs.observe(document.body, { childList: true });
    }

    function syncModals() {
      const enabled = isEnabled();
      const supportsInert = typeof HTMLElement !== 'undefined' && ('inert' in HTMLElement.prototype);
      let pruned = false;
      for (let i = modalStack.length - 1; i >= 0; i--) {
        const el = modalStack[i];
        const hiddenByDisplay = !!(el && el.isConnected && getComputedStyle(el).display === 'none');
        if (!el || !el.isConnected || el.classList.contains('hidden') || hiddenByDisplay) {
          if (el && supportsInert) el.inert = false;
          modalStack.splice(i, 1);
          pruned = true;
        }
      }
      modalStack.forEach((el, i) => {
        const z = String(10250 + i * 10);
        if (enabled && el.style.zIndex !== z) el.style.zIndex = z;
        if (supportsInert) el.inert = enabled && (i !== modalStack.length - 1);
      });
      const stage = document.getElementById('app-stage');
      if (stage && supportsInert) stage.inert = enabled && (modalStack.length > 0);
      if (pruned || modalStack.length === 0) _refreshModalObserver();
    }

    function pushModal(el) {
      if (!el) return;
      if (isEnabled() && document.body && el.parentElement !== document.body) {
        document.body.appendChild(el);
      }
      const idx = modalStack.indexOf(el);
      if (idx >= 0) modalStack.splice(idx, 1);
      modalStack.push(el);
      syncModals();
      _refreshModalObserver();
    }

    function popModal(el) {
      if (!el) return;
      const idx = modalStack.indexOf(el);
      if (idx >= 0) modalStack.splice(idx, 1);
      if (typeof HTMLElement !== 'undefined' && ('inert' in HTMLElement.prototype)) {
        el.inert = false;
      }
      syncModals();
      _refreshModalObserver();
    }

    function lockOverlayTouch(overlay, scrollSelector) {
      if (!overlay || overlay.dataset.mTouchLocked === '1') return;
      overlay.dataset.mTouchLocked = '1';
      const sel = scrollSelector || '.m-scroll';
      overlay.addEventListener('touchmove', function (e) {
        if (!isEnabled() || !e.cancelable) return;
        if (window.visualViewport && window.visualViewport.scale > 1.01) return; // 雙指放大後允許單指平移
        if (e.touches && e.touches.length > 1) return; // 保留雙指縮放
        const sc = e.target && typeof e.target.closest === 'function' ? e.target.closest(sel) : null;
        if (!sc || sc.scrollHeight <= sc.clientHeight) e.preventDefault();
      }, { passive: false });
    }

    function bindSearch(input, onSearch, opts) {
      if (!input || typeof onSearch !== 'function') return function () {};
      const cfg = opts || {};
      const delay = typeof cfg.delay === 'number' ? cfg.delay : 200;
      const maxChars = typeof cfg.maxChars === 'number' ? cfg.maxChars : 30;
      const ac = typeof AbortController === 'function' ? new AbortController() : null;
      const evOpt = ac ? { signal: ac.signal } : undefined;
      let composing = false;
      let timer = 0;
      let last = String(input.value || '').trim();

      const run = () => {
        clearTimeout(timer);
        if (composing) return;
        const q = String(input.value || '').trim();
        if (q !== last) { last = q; onSearch(q); }
      };
      const schedule = () => {
        clearTimeout(timer);
        timer = setTimeout(run, delay);
      };
      const clamp = () => {
        if (maxChars <= 0) return;
        const chars = Array.from(String(input.value || ''));
        if (chars.length > maxChars) input.value = chars.slice(0, maxChars).join('');
      };

      const onCompStart = () => { composing = true; clearTimeout(timer); };
      const onCompEnd = () => { composing = false; clamp(); schedule(); };
      const onInput = (e) => {
        if (composing || (e && e.isComposing)) return;
        clamp();
        schedule();
      };
      const onKeyDown = (e) => {
        if (!e || e.key !== 'Enter' || composing || e.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        run();
      };

      input.addEventListener('compositionstart', onCompStart, evOpt);
      input.addEventListener('compositionend', onCompEnd, evOpt);
      input.addEventListener('input', onInput, evOpt);
      input.addEventListener('keydown', onKeyDown, evOpt);

      return function unbind() {
        clearTimeout(timer);
        if (ac) ac.abort();
        else {
          input.removeEventListener('compositionstart', onCompStart);
          input.removeEventListener('compositionend', onCompEnd);
          input.removeEventListener('input', onInput);
          input.removeEventListener('keydown', onKeyDown);
        }
      };
    }

    if (typeof window !== 'undefined' && window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncKeyboard);
      window.visualViewport.addEventListener('scroll', syncKeyboard);
      syncKeyboard();
    }

    window.MobileV2 = {
      isEnabled,
      isShown,
      syncKeyboard,
      pushModal,
      popModal,
      lockOverlayTouch,
      bindSearch
    };

    window.setMobileV2Enabled = function (enabled) {
      const off = !enabled;
      if (off && typeof window.closeLineageRSkillBox === 'function') {
        try { window.closeLineageRSkillBox(); } catch (e) {}
      }
      try { localStorage.setItem(MOBILE_V2_KEY, off ? '0' : '1'); } catch (e) {}
      document.documentElement.classList.toggle('mobile-v2-off', off);
      syncKeyboard();
      syncModals();
      return !off;
    };
  })();

  const _mState = {
    overrideMode: null,    // 使用者手動點擊切換時優先於網址 ?ui= 參數
    nav: 'battle',         // 'battle' | 'bag' | 'char' | 'map' | 'more'
    battleSub: 'stage',    // 'stage' | 'npc' | 'combat' | 'sys' | 'world' | 'squad'
    shownLogView: null,    // 剛切入的日誌分頁（切入當下自動解鎖並捲底，避免鎖定殘留看起來沒新訊息）
    bagSub: 'weapons',     // 'weapons' | 'armors' | 'items'
    charSub: 'stats',      // 'stats' | 'equip' | 'skill'
    moreSub: 'automation', // 'automation' | 'clan' | 'pvp' | 'audit'
    npcCat: 'all',         // 'all' | 'core' | 'craft' | 'special'
    lastTownName: '',
    stageCollapsed: false,
    showLogFilters: false,
    inTown: false,
    built: false,
    modeInitialized: false,
    lastNpcSig: '',
    lastMapSig: '',
    lastMapKey: '',
    lastSkillBarSig: '',
    activeSkillIds: []
  };

  function mobGetUiPref() {
    if (_mState.overrideMode) return _mState.overrideMode;
    try {
      const qs = new URLSearchParams(location.search || '');
      const u = qs.get('ui');
      if (u === 'mobile' || u === 'desktop' || u === 'auto') return u;
    } catch (e) {}
    try {
      const s = localStorage.getItem(MODE_KEY);
      if (s === 'mobile' || s === 'desktop' || s === 'auto') return s;
    } catch (e) {}
    return 'auto';
  }

  function mobShouldUseMobile() {
    const pref = mobGetUiPref();
    if (pref === 'mobile') return true;
    if (pref === 'desktop') return false;
    const w = window.innerWidth || 1280;
    const coarse = (typeof window.matchMedia === 'function') && window.matchMedia('(pointer: coarse)').matches;
    return w <= 900 || (coarse && w <= 1024);
  }

  function mobSetUiMode(mode) {
    if (!['auto', 'mobile', 'desktop'].includes(mode)) mode = 'auto';
    _mState.overrideMode = mode;
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) {}
    try {
      const url = new URL(location.href);
      if (url.searchParams.has('ui')) {
        if (mode === 'auto') url.searchParams.delete('ui');
        else url.searchParams.set('ui', mode);
        history.replaceState(null, '', url.toString());
      }
    } catch (e) {}
    mobApplyUiMode();
  }

  function mobToggleUiMode() {
    const currentlyMobile = document.body && document.body.classList.contains('ui-mobile');
    mobSetUiMode(currentlyMobile ? 'desktop' : 'mobile');
  }

  function mobIsPowerSave() {
    try { return localStorage.getItem(POWERSAVE_KEY) === '1'; } catch (e) { return false; }
  }

  const AFK_DIM_MS = 60 * 1000;
  let _psLastTouchAt = Date.now();
  let _psTimer = null;
  let _psTick = 0;

  function _psInGame() {
    const gs = document.getElementById('game-screen');
    return !!(gs && !gs.classList.contains('hidden') && typeof player !== 'undefined' && player && player.cls);
  }

  function _psTouch() {
    _psLastTouchAt = Date.now();
  }

  function _psUpdateDimInfo() {
    const box = document.getElementById('mob-afk-dim');
    if (!box || box.classList.contains('hidden')) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const tEl = document.getElementById('mob-afk-time');
    if (tEl) tEl.textContent = `${hh}:${mm}`;
    const sEl = document.getElementById('mob-afk-stat');
    if (sEl && typeof player !== 'undefined' && player) {
      const mhp = Math.max(1, Math.floor(player.mhp || 1));
      const mmp = Math.max(1, Math.floor(player.mmp || 1));
      const hpPct = Math.round(Math.max(0, player.hp || 0) / mhp * 100);
      const mpPct = Math.round(Math.max(0, player.mp || 0) / mmp * 100);
      const g = Math.floor(Number(player.gold) || 0);
      const gTxt = g >= 1e8 ? (g / 1e8).toFixed(2) + '億' : (g >= 1e4 ? Math.floor(g / 1e4) + '萬' : g.toLocaleString());
      sEl.textContent = `Lv.${player.lv || 1} ｜ HP ${hpPct}% ｜ MP ${mpPct}% ｜ 💰 ${gTxt}`;
    }
    const mEl = document.getElementById('mob-afk-map');
    if (mEl) {
      const mk = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : '';
      const mn = (typeof DB !== 'undefined' && DB.towns && DB.towns[mk] && DB.towns[mk].n)
        || (mk ? _resolveMapDisplayName(mk) : '')
        || document.getElementById('mob-stage-map-name')?.textContent
        || '亞丁大陸';
      mEl.textContent = `📍 ${mn}（背景掛機運作中）`;
    }
    // 防 OLED 烙印：每 30 秒輕微平移數像素
    _psTick++;
    const inner = document.getElementById('mob-afk-inner');
    if (inner && _psTick % 30 === 0) {
      const ox = Math.floor((Math.random() - 0.5) * 18);
      const oy = Math.floor((Math.random() - 0.5) * 28);
      inner.style.transform = `translate(${ox}px, ${oy}px)`;
    }
  }

  function _ensureAfkDimOverlay() {
    if (document.getElementById('mob-afk-dim')) return;
    const ov = document.createElement('div');
    ov.id = 'mob-afk-dim';
    ov.className = 'hidden';
    ov.setAttribute('aria-label', '黑屏省電掛機模式');
    ov.innerHTML = `
      <div id="mob-afk-inner" class="mob-afk-inner">
        <div class="mob-afk-tag">🌙 黑屏省電掛機中</div>
        <div id="mob-afk-time" class="mob-afk-time">--:--</div>
        <div id="mob-afk-stat" class="mob-afk-stat">Lv.1 ｜ HP 100% ｜ MP 100%</div>
        <div id="mob-afk-map" class="mob-afk-map">📍 亞丁大陸</div>
        <div class="mob-afk-tip">戰鬥、喝水、拾取與自動販賣皆照常運作</div>
        <div class="mob-afk-unlock-wrap">
          <input id="mob-afk-slider" type="range" min="0" max="100" value="0" aria-label="滑動解鎖" />
          <div class="mob-afk-slider-txt">⟶ 向右滑動解鎖畫面</div>
        </div>
        <button type="button" class="mob-afk-dblbtn" ondblclick="mobExitAfkDim()">或連點兩下此鈕解鎖</button>
      </div>
    `;
    document.body.appendChild(ov);
    const slider = ov.querySelector('#mob-afk-slider');
    if (slider) {
      const onSlide = () => {
        if (Number(slider.value) >= 85) { slider.value = '0'; mobExitAfkDim(); }
      };
      const onEnd = () => {
        if (Number(slider.value) < 85) slider.value = '0';
        // 🎵 P1-2：iOS Safari 在 touchend／pointerup 媒體手勢授權最可靠，解鎖後補呼叫一次確保續播
        if (!(typeof isAfkDimmed === 'function' && isAfkDimmed()) && typeof bgmResumeFromAfkDim === 'function') {
          try { bgmResumeFromAfkDim(); } catch (e) {}
        }
      };
      slider.addEventListener('input', onSlide);
      slider.addEventListener('change', onEnd);
      slider.addEventListener('touchend', onEnd, { passive: true });
      slider.addEventListener('pointerup', onEnd, { passive: true });
    }
  }

  function mobEnterAfkDim() {
    if (!document.body || !document.body.classList.contains('ui-mobile') || !_psInGame()) return;
    _ensureAfkDimOverlay();
    const ov = document.getElementById('mob-afk-dim');
    if (!ov) return;
    ov.classList.remove('hidden');
    document.body.classList.add('mob-ps-dimmed');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    try { if (typeof bgmPauseForAfkDim === 'function') bgmPauseForAfkDim(); } catch (e) {}
    try { if (window.PwaManager && typeof window.PwaManager.setAfkDimActive === 'function') window.PwaManager.setAfkDimActive(true); } catch (e) {}
    _psUpdateDimInfo();
  }

  function mobExitAfkDim() {
    const ov = document.getElementById('mob-afk-dim');
    if (ov) ov.classList.add('hidden');
    const wasDimmed = !!(document.body && document.body.classList.contains('mob-ps-dimmed'));
    if (document.body) document.body.classList.remove('mob-ps-dimmed');
    try { if (window.PwaManager && typeof window.PwaManager.setAfkDimActive === 'function') window.PwaManager.setAfkDimActive(false); } catch (e) {}
    _psTouch();
    if (!wasDimmed) return; // 🛡️ P2-5：原本就未處於黑屏時不打斷進行中動作與重繪
    _lastMobSyncedMapKey = '';
    // 🛡️ P2-4：各喚醒復原步驟各自獨立 try/catch，避免單一步驟例外阻斷後續重繪
    try {
      if (typeof window._syncVfxBaselinesAfterDim === 'function') {
        window._syncVfxBaselinesAfterDim();
      } else if (typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs)) {
        mapState.mobs.forEach(m => { if (m) m._vfxHp = m.curHp; });
      }
    } catch (e) {}
    try { if (typeof bgmResumeFromAfkDim === 'function') bgmResumeFromAfkDim(); } catch (e) {}
    try { if (typeof renderMobs === 'function') renderMobs(); } catch (e) {}
    try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
    try { if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    // 🛡️ P1-1：若黑屏期間發生旋轉／resize，裝備面板可能錯過尺寸重算，解鎖後補算一次嵌入式版面高度與寬度
    try {
      if (_mState.nav === 'char' && _mState.charSub === 'equip' && typeof setEquipmentPanelEmbedded === 'function') {
        setEquipmentPanelEmbedded(true);
      }
    } catch (e) {}
    // 🛡️ P2-3：黑屏期間 #app-stage display:none 使自動捲底無效，解鎖後對未手動鎖定的日誌補捲到底部（走 _scrollLogImmediate 套用程式捲動保護窗防誤鎖）
    try {
      const _scrollBottomIfUnlocked = (kind, id, locked) => {
        if (locked) return;
        const el = document.getElementById(id);
        if (!el) return;
        if (typeof _scrollLogImmediate === 'function') _scrollLogImmediate(kind, el);
        else el.scrollTop = el.scrollHeight;
      };
      _scrollBottomIfUnlocked('combat', 'combat-log', typeof _combatLogLocked !== 'undefined' && _combatLogLocked);
      _scrollBottomIfUnlocked('sys', 'sys-log', typeof _sysLogLocked !== 'undefined' && _sysLogLocked);
      _scrollBottomIfUnlocked('world', 'world-log', typeof _worldLogLocked !== 'undefined' && _worldLogLocked);
    } catch (e) {}
  }

  function _startAfkDimWatcher() {
    if (_psTimer) return;
    ['touchstart', 'pointerdown', 'keydown', 'scroll'].forEach(ev => {
      document.addEventListener(ev, () => {
        if (!document.body || !document.body.classList.contains('mob-ps-dimmed')) _psTouch();
      }, { passive: true, capture: true });
    });
    _psTimer = setInterval(() => {
      if (!document.body || !document.body.classList.contains('ui-mobile')) {
        if (document.body && document.body.classList.contains('mob-ps-dimmed')) mobExitAfkDim();
        return;
      }
      if (!mobIsPowerSave() || !_psInGame()) {
        if (document.body.classList.contains('mob-ps-dimmed')) mobExitAfkDim();
        return;
      }
      if (document.body.classList.contains('mob-ps-dimmed')) {
        _psUpdateDimInfo();
      } else if (Date.now() - _psLastTouchAt >= AFK_DIM_MS) {
        mobEnterAfkDim();
      }
    }, 1000);
  }

  function mobTogglePowerSave() {
    const next = !mobIsPowerSave();
    try { localStorage.setItem(POWERSAVE_KEY, next ? '1' : '0'); } catch (e) {}
    if (document.body) document.body.classList.toggle('mob-powersave', next);
    _psTouch();
    if (!next) mobExitAfkDim();
    else {
      _startAfkDimWatcher();
      if (typeof logSys === 'function') {
        logSys('<span class="text-emerald-300 font-bold">🔋 省電模式已開啟：</span>已停用粒子／光暈／神話掃光／毛玻璃；閒置 <b>60 秒</b>無操作將自動進入黑屏省電掛機（凍結動畫與音樂，戰鬥與掉落照常運作），向右滑動即可解鎖。');
      }
    }
    _refreshModeButtons();
  }

  function mobIsBagListMode() {
    try { return localStorage.getItem(BAGVIEW_KEY) === '1'; } catch (e) { return false; }
  }

  function mobToggleBagView() {
    const next = !mobIsBagListMode();
    try { localStorage.setItem(BAGVIEW_KEY, next ? '1' : '0'); } catch (e) {}
    if (document.body) document.body.classList.toggle('mob-bag-list', next);
    const btn = document.getElementById('mob-btn-bag-view');
    if (btn) btn.textContent = next ? '⊞' : '☰';
  }

  function mobApplyUiMode() {
    if (typeof document === 'undefined' || !document.body) return;
    const pref = mobGetUiPref();
    const isMob = mobShouldUseMobile();
    const prevMob = document.body.classList.contains('ui-mobile');
    const mobLayoutChanged = _mState.modeInitialized && prevMob !== isMob;
    _mState.modeInitialized = true;

    document.body.classList.toggle('ui-mobile', isMob);
    document.body.classList.toggle('ui-desktop', !isMob && pref === 'desktop');
    document.body.classList.toggle('mob-powersave', mobIsPowerSave());
    document.body.classList.toggle('mob-bag-list', isMob && mobIsBagListMode());
    if (!isMob) {
      document.body.classList.remove('mob-battle-paused', 'mob-stage-collapsed');
      try { if (typeof _mobAnimApply === 'function') _mobAnimApply(); } catch (e) {}
      try { if (typeof _allySpritesApply === 'function') _allySpritesApply(); } catch (e) {}
      try { if (typeof _playerMorphApply === 'function') _playerMorphApply(); } catch (e) {}
    } else {
      document.body.classList.remove('mob-stage-collapsed');
      _ensureMobileShell();
      _applyMobileNavState();
      _syncMobileHud();
      _syncMobileNpcGrid(true);
      _syncMobileMapList(true);
      _syncMobileBattleStage();
      _syncMobileSkillBar(true);
    }
    // 🛡️ Android 軟鍵盤彈出會觸發 window.resize；僅在手機／電腦版版型真正切換時才重繪倉庫與潘朵拉，避免 innerHTML 砍掉焦點輸入框導致鍵盤秒收
    if (mobLayoutChanged) {
      if (typeof renderTabs === 'function') { try { renderTabs(); } catch (e) {} }
      if (typeof warehouseWindowIsOpen === 'function' && warehouseWindowIsOpen() && typeof renderWarehouseNPC === 'function') {
        try { renderWarehouseNPC(document.getElementById('warehouse-window-content')); } catch (e) {}
      }
      const tic = document.getElementById('town-interaction-container');
      if (tic && !tic.classList.contains('hidden') && typeof pandoraRenderMarket === 'function') {
        const npcNm = document.getElementById('interaction-npc-name');
        if (npcNm && /潘朵拉/.test(npcNm.textContent || '')) {
          try { pandoraRenderMarket(document.getElementById('interaction-content')); } catch (e) {}
        }
      }
    }
    _refreshModeButtons();
  }

  function _refreshModeButtons() {
    const isMob = document.body && document.body.classList.contains('ui-mobile');
    const lbl = isMob ? '🖥️ 切換電腦版 UI' : '📱 切換手機版 UI';
    ['btn-login-ui-mode', 'btn-set-ui-mode'].forEach(id => {
      const b = document.getElementById(id);
      if (b) b.textContent = lbl;
    });
    const psBtn = document.getElementById('btn-mob-powersave');
    const psOn = mobIsPowerSave();
    if (psBtn) psBtn.textContent = psOn ? '🔋 省電：開' : '🔋 省電：關';
    const psNote = document.getElementById('mob-powersave-note');
    if (psNote) psNote.classList.toggle('hidden', !psOn);
    try { if (window.PwaManager && typeof window.PwaManager.refreshUI === 'function') window.PwaManager.refreshUI(); } catch (e) {}
  }

  // ---------- 1. 建構手機版殼層 DOM（不破壞任何既有節點 ID） ----------
  function _ensureMobileShell() {
    if (_mState.built) return;
    const gs = document.getElementById('game-screen');
    const colCenter = document.getElementById('col-center');
    const colRight = document.getElementById('col-right');
    const mapPanel = document.getElementById('map-view-panel');
    const logRow = document.getElementById('log-row');
    if (!gs || !colCenter || !colRight || !mapPanel) return;
    _mState.built = true;

    // (a) 頂部常駐精簡 HUD
    const hud = document.createElement('div');
    hud.id = 'mobile-top-hud';
    hud.innerHTML = `
      <div class="mhud-row-top">
        <div class="mhud-ident">
          <span class="mhud-lv" id="mhud-lv">Lv.1</span>
          <span class="mhud-name" id="mhud-name">冒險者</span>
          <span class="mhud-gold" id="mhud-gold">💰 0</span>
        </div>
        <div class="mhud-actions">
          <button type="button" id="mhud-btn-rev" class="mhud-btn is-rev hidden" onclick="revive()">復活</button>
          <button type="button" id="mhud-btn-tp" class="mhud-btn is-tp hidden" onclick="playerTeleport()">瞬移</button>
          <button type="button" id="mhud-btn-hunt" class="mhud-btn is-hunt hidden" onclick="mobQuickLeaveTown()">出村</button>
          <button type="button" id="mhud-btn-town" class="mhud-btn is-town" onclick="returnToTown()">回村</button>
        </div>
      </div>
      <div class="mhud-bars">
        <div class="mhud-bar-wrap"><div id="mhud-hp-fill" class="mhud-bar-fill" style="background:linear-gradient(90deg,#b91c1c,#ef4444);width:100%;"></div><span id="mhud-hp-txt" class="mhud-bar-txt">HP 0/0</span></div>
        <div class="mhud-bar-wrap"><div id="mhud-mp-fill" class="mhud-bar-fill" style="background:linear-gradient(90deg,#1d4ed8,#3b82f6);width:100%;"></div><span id="mhud-mp-txt" class="mhud-bar-txt">MP 0/0</span></div>
        <div class="mhud-def-chips" aria-label="防禦與魔防">
          <span class="mhud-def-chip is-ac" title="防禦力 AC">AC <b id="mhud-ac">10</b></span>
          <span class="mhud-def-chip is-mr" title="魔法防禦 MR">MR <b id="mhud-mr">0</b></span>
        </div>
      </div>
      <div class="mhud-exp-track"><div id="mhud-exp-fill" class="mhud-exp-fill" style="width:0%;"></div></div>
    `;
    gs.insertBefore(hud, gs.firstChild);

    // (b) 沉浸式戰場浮動覆蓋層（地圖名膠囊 + 收合鈕 + 底部鎖定目標／BOSS 大血條）
    if (!document.getElementById('mob-stage-overlay')) {
      const ov = document.createElement('div');
      ov.id = 'mob-stage-overlay';
      ov.innerHTML = `
        <div class="mob-stage-toprow">
          <button type="button" id="mob-stage-map-pill" class="mob-stage-map-pill" onclick="mobSetNav('map')">
            <span>🗺️</span><span id="mob-stage-map-name">冒險地圖</span><span class="mob-stage-map-chev">▾</span>
          </button>
          <div class="mob-stage-right-pills">
            <span id="mob-stage-alert" class="mob-stage-alert hidden"></span>
            <button type="button" id="mob-stage-fold-btn" class="mob-stage-fold-btn mob-stage-tp-btn" onclick="playerTeleport()">✨ 瞬移</button>
          </div>
        </div>
        <div id="mob-target-hud" class="is-idle">
          <div class="mob-tgt-top">
            <div class="mob-tgt-left">
              <span id="mob-tgt-boss" class="mob-tgt-boss-tag hidden">👑 BOSS</span>
              <span id="mob-tgt-lv" class="mob-tgt-lv"></span>
              <span id="mob-tgt-name" class="mob-tgt-name">搜尋目標中...</span>
            </div>
            <div id="mob-tgt-badges" class="mob-tgt-badges"></div>
          </div>
          <div id="mob-tgt-hs-slot" class="mob-tgt-hs-slot"></div>
          <div class="mob-tgt-bar">
            <div id="mob-tgt-fill" class="mob-tgt-fill" style="width:0%;"></div>
            <span id="mob-tgt-hp-txt" class="mob-tgt-hp-txt">—</span>
          </div>
        </div>
      `;
      mapPanel.appendChild(ov);
    }

    // (b-2) 單手快捷主動技能與戰鬥操作列（緊貼戰場下方，拇指直覺點擊施放）
    const skillBar = document.createElement('div');
    skillBar.id = 'mob-battle-skillbar';
    skillBar.innerHTML = `
      <div class="mob-qbar-fixed">
        <button type="button" id="mob-qslot-pot" class="mob-qslot is-pot" onclick="mobQuickDrinkPot()">
          <span class="mob-qslot-emoji">🧪</span>
          <span class="mob-qslot-badge" id="mob-qpot-cnt">0</span>
          <span class="mob-qslot-lbl" id="mob-qpot-lbl">藥水</span>
        </button>
        <button type="button" id="mob-qslot-poly" class="mob-qslot is-poly" onclick="mobQuickPoly()">
          <span class="mob-qslot-emoji">🎭</span>
          <span class="mob-qslot-badge" id="mob-qpoly-cnt">0</span>
          <span class="mob-qslot-lbl" id="mob-qpoly-lbl">變身</span>
        </button>
      </div>
      <div id="mob-qslot-skills"></div>
    `;
    colCenter.insertBefore(skillBar, logRow);

    // (c) 精簡戰況／村莊子分頁列（5 顆等寬：野外=戰場/戰報/系統/世界/隊伍；城鎮=村莊NPC/戰報/系統/世界/隊伍）
    const bSubBar = document.createElement('div');
    bSubBar.id = 'mobile-battle-subbar';
    bSubBar.innerHTML = `
      <button type="button" class="mob-subpill is-npc-tab hidden" data-bsub="npc" onclick="mobSetBattleSub('npc')">🏡 村莊NPC</button>
      <button type="button" class="mob-subpill active" data-bsub="stage" onclick="mobSetBattleSub('stage')">⚔️ 戰場</button>
      <button type="button" class="mob-subpill" data-bsub="combat" onclick="mobSetBattleSub('combat')">戰報</button>
      <button type="button" class="mob-subpill" data-bsub="sys" onclick="mobSetBattleSub('sys')">系統</button>
      <button type="button" class="mob-subpill" data-bsub="world" onclick="mobSetBattleSub('world')">世界</button>
      <button type="button" class="mob-subpill" data-bsub="squad" onclick="mobSetBattleSub('squad')">🤝 隊伍</button>
    `;
    colCenter.insertBefore(bSubBar, logRow);

    // (c-2) 滿版覆蓋頁上方精簡背景戰鬥狀態條（含隊伍「⚙ 技能設定」／戰報「⚙ 篩選」切換鈕）
    const bgBar = document.createElement('div');
    bgBar.id = 'mob-bg-battle-bar';
    bgBar.className = 'hidden';
    bgBar.innerHTML = `
      <span id="mob-bg-battle-txt">⚔️ 背景戰鬥運作中・動畫已暫停省電</span>
      <div class="mob-bg-battle-acts">
        <button type="button" id="mob-btn-log-filters" class="mob-bg-act-btn hidden" onclick="mobToggleLogFilters()">⚙ 篩選</button>
        <button type="button" id="mob-btn-squad-skill-toggle" class="mob-bg-act-btn hidden" onclick="mobToggleSquadSkillTab()">⚙ 技能設定</button>
        <button type="button" id="mob-btn-back-stage" class="mob-bg-act-btn is-stage hidden" onclick="mobSetBattleSub('stage')">⚔️ 回戰場</button>
      </div>
    `;
    colCenter.insertBefore(bgBar, logRow);

    // (d) 方案 B：精簡直覺村莊大廳（橫幅 + 智慧分類篩選 + 2 欄大按鈕 NPC 卡片）
    const npcPanel = document.createElement('div');
    npcPanel.id = 'mobile-npc-panel';
    npcPanel.className = 'hidden';
    npcPanel.innerHTML = `
      <div id="mob-town-banner" class="mob-town-banner">
        <div class="mob-town-meta">
          <div id="mob-npc-town-title" class="mob-town-title">🏡 城鎮</div>
          <div class="mob-town-sub">
            <span class="mob-town-safe">安全區</span>
            <span id="mob-npc-count">0 位 NPC</span>
          </div>
        </div>
        <button type="button" class="mob-town-hunt-btn" onclick="mobSetNav('map')">⚔️ 出村移動</button>
      </div>
      <div id="mobile-npc-cats" class="hidden"></div>
      <div id="mobile-npc-grid"></div>
    `;
    colCenter.insertBefore(npcPanel, logRow);

    // (e) 右欄上方加入手機子分頁列（背包／角色／更多共用）＋ 更多捷徑列
    const morePanel = document.createElement('div');
    morePanel.id = 'mobile-more-panel';
    morePanel.innerHTML = `
      <button type="button" class="mob-more-btn" onclick="openCollectionPanel()">📦 4大圖鑑</button>
      <button type="button" class="mob-more-btn" onclick="openAutoSellRules()">💰 自動販賣</button>
      <button type="button" class="mob-more-btn" onclick="openPandoraShortcut()">🏴 潘朵拉黑市</button>
      <button type="button" class="mob-more-btn" onclick="mobOpenMorphPreview()">🦋 變身預覽</button>
      <a class="mob-more-btn" href="wiki/index.html" target="_blank" rel="noopener" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center;">📖 百科全書</a>
      <button type="button" class="mob-more-btn" id="btn-mob-powersave" onclick="mobTogglePowerSave()">🔋 省電：關</button>
      <button type="button" class="mob-more-btn" id="btn-mob-wakelock" onclick="window.PwaManager && window.PwaManager.toggleWakeLock()">☀️ 防休眠：關</button>
      <button type="button" class="mob-more-btn" id="btn-mob-pwa-update" onclick="window.PwaManager && window.PwaManager.forceCheckAndResetCache()">🔄 更新/清快取</button>
      <button type="button" class="mob-more-btn" id="btn-mob-full-backup" onclick="window.openFullBackupModal && window.openFullBackupModal()">📦 全帳號備份</button>
      <button type="button" class="mob-more-btn" onclick="mobToggleUiMode()">🖥️ 電腦版UI</button>
      <div id="mob-pwa-status" style="grid-column:1/-1;font-size:11px;color:#94a3b8;text-align:center;padding:4px 8px;border-radius:7px;background:rgba(15,23,42,0.75);border:1px solid rgba(51,65,85,0.6);line-height:1.4;">🛡️ 存檔保護：檢測中…</div>
      <div id="mob-powersave-note" class="mob-powersave-note hidden">
        <span>🔋 <b>省電模式開啟中</b>：已停用粒子／光暈／神話掃光與毛玻璃；閒置 <b>60 秒</b>未觸碰螢幕將自動進入<b>黑屏省電掛機</b>（戰鬥、喝水、掉落照常運作），黑屏時向右滑動即可解鎖。</span>
        <button type="button" class="mob-ps-dimnow" onclick="mobEnterAfkDim()">🌙 立即黑屏</button>
      </div>
    `;
    colRight.insertBefore(morePanel, colRight.firstChild);

    const subBar = document.createElement('div');
    subBar.id = 'mobile-sub-bar';
    colRight.insertBefore(subBar, morePanel.nextSibling);

    // (f) 獨立「🗺️ 地圖」全功能面板（動態鏡像 #map-category 地區分類與 #map-select 目的地清單）
    const mapPanelMob = document.createElement('div');
    mapPanelMob.id = 'mobile-map-panel';
    mapPanelMob.innerHTML = `
      <div class="mob-map-quickbar">
        <button type="button" class="mhud-btn is-town" style="padding:7px 4px;" onclick="returnToTown();mobSetNav('battle')">🏘️ 回村</button>
        <button type="button" class="mhud-btn is-tp" style="padding:7px 4px;" onclick="playerTeleport()">✨ 瞬移</button>
        <button type="button" class="mhud-btn" style="padding:7px 4px;border-color:#d97706;color:#fde68a;" onclick="openPandoraShortcut()">🏴 黑市</button>
        <button type="button" class="mhud-btn" style="padding:7px 4px;border-color:#ef4444;color:#fecaca;" onclick="revive()">💖 復活</button>
      </div>
      <div id="mobile-map-cats" class="mob-map-catbar"></div>
      <div id="mobile-map-list"></div>
    `;
    gs.appendChild(mapPanelMob);

    // (g) 底部固定 5 大拇指導覽列
    const nav = document.createElement('nav');
    nav.id = 'mobile-bottom-nav';
    nav.setAttribute('aria-label', '手機主導覽');
    nav.innerHTML = `
      <button type="button" class="mob-nav-btn active" data-nav="battle" onclick="mobSetNav('battle')">
        <span id="mob-nav-battle-ico" class="mnav-ico">⚔️</span><span id="mob-nav-battle-lbl">戰況</span>
        <span id="mob-nav-npc-badge" class="mob-nav-badge hidden"></span>
      </button>
      <button type="button" class="mob-nav-btn" data-nav="bag" onclick="mobSetNav('bag')">
        <span class="mnav-ico">🎒</span><span>背包</span>
      </button>
      <button type="button" class="mob-nav-btn" data-nav="char" onclick="mobSetNav('char')">
        <span class="mnav-ico">🛡️</span><span>角色</span>
      </button>
      <button type="button" class="mob-nav-btn" data-nav="map" onclick="mobSetNav('map')">
        <span class="mnav-ico">🗺️</span><span>地圖</span>
      </button>
      <button type="button" class="mob-nav-btn" data-nav="more" onclick="mobSetNav('more')">
        <span class="mnav-ico">☰</span><span>更多</span>
      </button>
    `;
    gs.appendChild(nav);

    // (h) 觸控詳情底部抽屜（取代桌機 hover tooltip）+ 隊伍空狀態卡（避免無傭兵時點「🤝 隊伍」顯示全黑空白）
    const tipSheet = document.createElement('div');
    tipSheet.id = 'mobile-tip-sheet';
    tipSheet.className = 'hidden';
    document.body.appendChild(tipSheet);

    const colLeft = document.getElementById('col-left');
    if (colLeft && !document.getElementById('mob-squad-empty')) {
      const sqEmpty = document.createElement('div');
      sqEmpty.id = 'mob-squad-empty';
      sqEmpty.innerHTML = `
        <div style="font-size:28px;line-height:1;">🤝</div>
        <div style="font-weight:800;font-size:14px;color:#fef3c7;">目前尚未招募傭兵或夥伴</div>
        <div style="font-size:12px;color:#94a3b8;">前往村莊找「傭兵公會」招募其他角色並肩作戰，或習得召喚／寵物技能後，這裡會顯示完整隊伍狀態與技能設定。</div>
        <button type="button" class="mhud-btn is-town" style="padding:7px 14px;font-size:12px;" onclick="if(document.body.classList.contains('mob-in-town')){mobSetBattleSub('npc');}else{returnToTown();mobSetBattleSub('npc');}">🏡 前往村莊找傭兵公會</button>
      `;
      colLeft.appendChild(sqEmpty);
    }

    // (i) 監聽 #town-npc-map 變化自動更新方案 A NPC 選項方塊區
    const townMap = document.getElementById('town-npc-map');
    if (townMap && typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(() => _syncMobileNpcGrid(true));
      mo.observe(townMap, { childList: true });
    }

    // (j) 手機觸控詳情底部抽屜：點擊非按鈕型 .tip-host（技能圖示／商店商品／製作材料成品／圖鑑／倉庫實例）開啟資訊欄
    document.addEventListener('click', function (ev) {
      if (!document.body.classList.contains('ui-mobile')) return;
      const sheet = document.getElementById('mobile-tip-sheet');
      const target = ev.target;
      if (sheet && !sheet.classList.contains('hidden')) {
        if (sheet.contains(target)) return;
        sheet.classList.add('hidden');
      }
      if (!target || !target.closest) return;
      // 不干擾按鈕、輸入框、下拉選單等互動元件（如商店購買按鈕／數量框）
      if (target.closest('button, input, select, textarea, a, label')) return;

      const skHost = target.closest('.classic-skill-cell[data-tip-skill]');
      if (skHost) {
        const sid = skHost.getAttribute('data-tip-skill');
        if (sid) { _showMobileSkillTip(sid); return; }
      }

      const tipHost = target.closest('.tip-host');
      if (!tipHost || tipHost.classList.contains('list-item')) return;

      const tSkill = tipHost.getAttribute('data-tip-skill');
      if (tSkill) { _showMobileSkillTip(tSkill); return; }

      const tUid = tipHost.getAttribute('data-tip-uid');
      if (tUid) {
        _showMobileItemTipByUid(tUid, tipHost.getAttribute('data-tip-src') || 'inv');
        return;
      }

      const tId = tipHost.getAttribute('data-tip-id');
      if (tId) {
        _showMobileItemTipById(tId, tipHost.hasAttribute('data-tip-craft'));
        return;
      }

      // 舊式製作／NPC 商店純圖示 .tip-host：依 img src 反查 itemId
      const ic = document.getElementById('interaction-content');
      if (ic && ic.contains(tipHost)) {
        const img = tipHost.querySelector('img');
        const src = img ? img.getAttribute('src') : null;
        const resolvedId = src ? _resolveMobTipItemIdBySrc(src) : null;
        if (resolvedId) _showMobileItemTipById(resolvedId, false);
      }
    }, true);
  }

  let _mobIcon2IdMap = null;
  function _resolveMobTipItemIdBySrc(src) {
    if (!src || typeof DB === 'undefined' || !DB || !DB.items) return null;
    if (!_mobIcon2IdMap) {
      _mobIcon2IdMap = Object.create(null);
      for (const id in DB.items) {
        const u = (typeof getIconUrl === 'function') ? getIconUrl(DB.items[id]) : null;
        if (u && !_mobIcon2IdMap[u]) _mobIcon2IdMap[u] = id;
      }
    }
    return _mobIcon2IdMap[src] || null;
  }

  function _showMobileItemTipSheet(titleHtml, bodyHtml) {
    const sheet = document.getElementById('mobile-tip-sheet');
    if (!sheet) return;
    sheet.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;border-bottom:1px solid #334155;padding-bottom:6px;">
        <div style="font-weight:800;font-size:15px;min-width:0;word-break:break-word;">${titleHtml}</div>
        <button type="button" class="mhud-btn shrink-0" onclick="document.getElementById('mobile-tip-sheet').classList.add('hidden')">✕ 關閉</button>
      </div>
      <div style="line-height:1.55;color:#cbd5e1;font-size:12px;">${bodyHtml}</div>
    `;
    sheet.classList.remove('hidden');
  }

  function _showMobileItemTipById(id, isCraft) {
    if (!id || typeof DB === 'undefined' || !DB || !DB.items || !DB.items[id]) return;
    const d = DB.items[id];
    const colorCls = (typeof getItemColor === 'function') ? getItemColor({ id }) : 'text-slate-100';
    if (isCraft && typeof buildItemDescHTML === 'function') {
      const it = { id, uid: 'mob-tip', cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: false };
      const title = `<span class="${colorCls}">${typeof getItemFullName === 'function' ? getItemFullName(it) : d.n}</span>`;
      _showMobileItemTipSheet(title, buildItemDescHTML(it));
      return;
    }
    if (typeof window.buildItemTipHTML === 'function') {
      const raw = window.buildItemTipHTML(id, false);
      const title = `<span class="text-cyan-300">📦 物品資訊</span>`;
      _showMobileItemTipSheet(title, raw);
      return;
    }
    _showMobileItemTipSheet(`<span class="${colorCls}">${d.n || id}</span>`, d.d || '（無詳細說明）');
  }

  function _showMobileItemTipByUid(uidv, src) {
    if (!uidv || typeof player === 'undefined' || !player) return;
    let it = null;
    try {
      if (src === 'wh' && typeof loadWarehouse === 'function') {
        const w = loadWarehouse();
        it = ((w && w.items) || []).find(x => x && x.uid === uidv) || null;
      } else if (src === 'eq' && player.eq) {
        for (const k in player.eq) { if (player.eq[k] && player.eq[k].uid === uidv) { it = player.eq[k]; break; } }
      } else {
        it = (player.inv || []).find(x => x && x.uid === uidv) || null;
      }
    } catch (e) {}
    if (!it) return;
    const colorCls = (typeof getItemColor === 'function') ? getItemColor(it) : 'text-slate-100';
    const title = `<span class="${colorCls}">${typeof getItemFullName === 'function' ? getItemFullName(it) : it.id}</span>`;
    const body = (typeof buildItemDescHTML === 'function') ? buildItemDescHTML(it) : '';
    _showMobileItemTipSheet(title, body || '（無詳細說明）');
  }

  function _showMobileSkillTip(skillId) {
    const sheet = document.getElementById('mobile-tip-sheet');
    if (!sheet || typeof DB === 'undefined' || !DB.skills || !DB.skills[skillId]) return;
    const sk = DB.skills[skillId];
    const learned = (typeof player !== 'undefined' && player && Array.isArray(player.skills)) && player.skills.includes(skillId);
    const desc = (typeof sk.desc === 'string' && sk.desc) || (typeof sk.d === 'string' && sk.d) || '（無詳細說明）';
    const mpTxt = sk.mp ? `MP ${sk.mp}` : '無耗魔／被動';
    const dispGrade = (typeof getSkillDisplayGrade === 'function') ? getSkillDisplayGrade(skillId) : (sk.grade || '');
    const bookTier = (typeof getSkillBookTier === 'function') ? getSkillBookTier(skillId) : (sk.tier || 0);
    const isGeneral = (sk.reqM !== undefined && sk.tier !== undefined && !sk.lrSkill);
    const tierTxt = bookTier ? `${isGeneral ? '共通' : '職業'}第 ${bookTier} 級 · ` : '';
    const gradeTxt = dispGrade ? `[${dispGrade}] ` : '';
    const eleZhMap = { fire:'火', water:'水', earth:'地', wind:'風' };
    const isGrantedTip = !!(player.grantedSkills && player.grantedSkills.includes(skillId));
    const eleBlocked = !isGrantedTip && ((sk.reqEle && player.elfEle !== sk.reqEle) || (sk.reqEleAny && !player.elfEle));
    const eleLockBadge = eleBlocked
      ? `<span style="font-size:11px;padding:3px 7px;border-radius:6px;background:rgba(120,53,15,0.65);border:1px solid #f59e0b;color:#fde68a;font-weight:700;">🔒 ${sk.reqEle ? ('需轉為' + (eleZhMap[sk.reqEle] || sk.reqEle) + '屬性') : '需先選擇精靈屬性'}</span>`
      : '';
    const canCastBtn = (learned && !sk.passive && sk.type !== 'passive' && !_mState.inTown)
      ? (eleBlocked
          ? eleLockBadge
          : `<button type="button" class="mhud-btn" style="background:linear-gradient(135deg,#0369a1,#1d4ed8);border-color:#60a5fa;color:#fff;font-weight:800;" onclick="document.getElementById('mobile-tip-sheet').classList.add('hidden');mobQuickCastSkill('${skillId}')">✨ 立即施放</button>`)
      : (learned && eleBlocked ? eleLockBadge : '');
    sheet.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;border-bottom:1px solid #334155;padding-bottom:6px;">
        <div style="font-weight:800;font-size:15px;color:#fde68a;">${gradeTxt}${sk.n} <span style="font-size:11px;color:${learned ? '#4ade80' : '#94a3b8'};">(${learned ? '已習得' : '未習得'})</span></div>
        <div style="display:flex;align-items:center;gap:5px;">
          ${canCastBtn}
          <button type="button" class="mhud-btn" onclick="document.getElementById('mobile-tip-sheet').classList.add('hidden')">✕ 關閉</button>
        </div>
      </div>
      <div style="font-size:11px;color:#93c5fd;margin-bottom:6px;">${tierTxt}${mpTxt}${sk.reqEle ? ' · 屬性：' + ({ fire:'火', water:'水', earth:'地', wind:'風' }[sk.reqEle] || sk.reqEle) : ''}</div>
      <div style="line-height:1.5;color:#cbd5e1;">${desc}</div>
    `;
    sheet.classList.remove('hidden');
  }

  // ---------- 2. 導覽切換邏輯 ----------
  function mobToggleStage() {
    // 戰場收合已由「戰場｜戰報｜系統｜世界｜隊伍」滿版分頁取代，右上角已改為瞬移按鈕
    _mState.stageCollapsed = false;
    document.body.classList.remove('mob-stage-collapsed');
  }

  function mobToggleLogFilters(force) {
    _mState.showLogFilters = (typeof force === 'boolean') ? force : !_mState.showLogFilters;
    document.body.classList.toggle('mob-show-log-filters', _mState.showLogFilters);
  }

  function _mobCloseFloatingOverlays(keepNpc) {
    try { if (typeof setEquipmentPanelEmbedded === 'function') setEquipmentPanelEmbedded(false); } catch (e) {}
    try { if (typeof closeEquipmentWindow === 'function') closeEquipmentWindow(); } catch (e) {}
    try {
      const ew = document.getElementById('equipment-window');
      if (ew) { ew.classList.add('hidden'); ew.setAttribute('aria-hidden', 'true'); }
      const host = document.getElementById('tab-content-panel');
      if (host) { host.classList.remove('equipment-panel-host'); host.style.removeProperty('--equipment-panel-height'); }
    } catch (e) {}
    try { if (typeof closeWarehouseWindow === 'function') closeWarehouseWindow(); } catch (e) {}
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    if (!keepNpc) {
      try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    }
  }

  function mobSetNav(nav) {
    if (!['battle', 'bag', 'char', 'map', 'more'].includes(nav)) nav = 'battle';
    _mobCloseFloatingOverlays(nav === 'battle');
    _mState.nav = nav;
    _applyMobileNavState();
    try { if (window.XmasGiftEvent && typeof window.XmasGiftEvent.renderBanner === 'function') window.XmasGiftEvent.renderBanner(); } catch (e) {}
    try { if (window.NewYearGiftEvent && typeof window.NewYearGiftEvent.renderBanner === 'function') window.NewYearGiftEvent.renderBanner(); } catch (e) {}
  }

  function mobToggleSquadSkillTab() {
    if (typeof switchSquadTab !== 'function') return;
    const el = document.getElementById('squad-tab-skill');
    const isSkill = !!el && !el.classList.contains('hidden');
    switchSquadTab(isSkill ? 'team' : 'skill');
  }

  function _mobSyncSquadTabBtn(tab) {
    const btn = document.getElementById('mob-btn-squad-skill-toggle');
    if (!btn) return;
    const isSkill = (tab === 'skill');
    btn.textContent = isSkill ? '👥 返回隊伍' : '⚙ 技能設定';
    btn.classList.toggle('active', isSkill);
  }
  window.mobToggleSquadSkillTab = mobToggleSquadSkillTab;
  window._mobSyncSquadTabBtn = _mobSyncSquadTabBtn;

  function mobSetBattleSub(sub) {
    if (!['stage', 'npc', 'combat', 'sys', 'world', 'squad'].includes(sub)) sub = _mState.inTown ? 'npc' : 'stage';
    _mState.battleSub = sub;
    _applyMobileNavState();
  }

  function _renderRightSubBar(items, activeKey, onClickFnName) {
    const bar = document.getElementById('mobile-sub-bar');
    if (!bar) return;
    bar.innerHTML = items.map(it =>
      `<button type="button" class="mob-subpill${activeKey === it.k ? ' active' : ''}" onclick="${onClickFnName}('${it.k}')">${it.label}</button>`
    ).join('');
  }

  function mobSetBagSub(k) {
    _mState.bagSub = k;
    _applyMobileNavState();
  }

  function mobSetCharSub(k) {
    if (k !== 'equip') _mobCloseFloatingOverlays(true);
    _mState.charSub = k;
    _applyMobileNavState();
  }

  function mobSetMoreSub(k) {
    _mState.moreSub = k;
    _applyMobileNavState();
  }

  function _callSwitchTab(tabKey) {
    try {
      if (typeof switchTab === 'function') {
        const bar = document.querySelector('#col-right > .tab-bar');
        let btn = null;
        if (bar) {
          btn = Array.from(bar.querySelectorAll('button')).find(b => {
            const oc = b.getAttribute('onclick') || '';
            return oc.includes("switchTab('" + tabKey + "'") || oc.includes('switchTab("' + tabKey + '"');
          }) || null;
        }
        const safeBtn = btn || { parentElement: { children: [] }, classList: { add() {}, remove() {} } };
        switchTab(tabKey, safeBtn);
      }
      if (tabKey === 'audit' && typeof saveGame === 'function') saveGame();
    } catch (e) {}
  }

  function _applyMobileNavState() {
    if (!document.body || !document.body.classList.contains('ui-mobile')) return;
    document.body.setAttribute('data-mob-nav', _mState.nav);
    document.body.setAttribute('data-mob-bsub', _mState.battleSub);

    document.querySelectorAll('#mobile-bottom-nav .mob-nav-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-nav') === _mState.nav);
    });
    const navBadge = document.getElementById('mob-nav-npc-badge');
    if (navBadge) navBadge.classList.toggle('hidden', !_mState.inTown || _mState.nav === 'battle' || !navBadge.textContent);

    if (_mState.nav === 'battle') {
      const npcTabBtn = document.querySelector('#mobile-battle-subbar [data-bsub="npc"]');
      const stageTabBtn = document.querySelector('#mobile-battle-subbar [data-bsub="stage"]');
      if (npcTabBtn) npcTabBtn.classList.toggle('hidden', !_mState.inTown);
      if (stageTabBtn) stageTabBtn.classList.toggle('hidden', _mState.inTown);
      if (_mState.inTown && _mState.battleSub === 'stage') _mState.battleSub = 'npc';
      if (!_mState.inTown && _mState.battleSub === 'npc') _mState.battleSub = 'stage';
      document.body.setAttribute('data-mob-bsub', _mState.battleSub);

      document.querySelectorAll('#mobile-battle-subbar .mob-subpill[data-bsub]').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-bsub') === _mState.battleSub);
      });

      const isCoverPage = (_mState.battleSub === 'combat' || _mState.battleSub === 'sys' || _mState.battleSub === 'world' || _mState.battleSub === 'squad');
      const bgBar = document.getElementById('mob-bg-battle-bar');
      const bgTxt = document.getElementById('mob-bg-battle-txt');
      const gearBtn = document.getElementById('mob-btn-log-filters');
      const sqSkillBtn = document.getElementById('mob-btn-squad-skill-toggle');
      const backStageBtn = document.getElementById('mob-btn-back-stage');
      if (bgBar) bgBar.classList.toggle('hidden', !isCoverPage);
      if (bgTxt) bgTxt.textContent = _formatMobBgBattleTxt();
      if (gearBtn) gearBtn.classList.toggle('hidden', _mState.battleSub !== 'combat');
      if (sqSkillBtn) {
        const hasAllies = !!(typeof player !== 'undefined' && player && Array.isArray(player.allies) && player.allies.some(Boolean));
        sqSkillBtn.classList.toggle('hidden', _mState.battleSub !== 'squad' || !hasAllies);
        const sqEl = document.getElementById('squad-tab-skill');
        const isSkill = !!sqEl && !sqEl.classList.contains('hidden');
        _mobSyncSquadTabBtn(isSkill ? 'skill' : 'team');
      }
      if (backStageBtn) backStageBtn.classList.toggle('hidden', _mState.inTown || _mState.battleSub === 'squad');

      const npcPanel = document.getElementById('mobile-npc-panel');
      const logRow = document.getElementById('log-row');
      const combatPanel = document.getElementById('combat-log-panel');
      const worldPanel = document.getElementById('syslog-panel');

      if (npcPanel) npcPanel.classList.toggle('hidden', _mState.battleSub !== 'npc');
      const showLogs = (_mState.battleSub === 'combat' || _mState.battleSub === 'sys' || _mState.battleSub === 'world');
      if (logRow) logRow.classList.toggle('mob-hide', !showLogs);
      if (combatPanel) combatPanel.classList.toggle('mob-hide', !(_mState.battleSub === 'combat' || _mState.battleSub === 'sys'));
      if (worldPanel) worldPanel.classList.toggle('mob-hide', _mState.battleSub !== 'world');

      if (_mState.battleSub === 'combat' && typeof switchLogTab === 'function') { try { switchLogTab('combat'); } catch (e) {} }
      if (_mState.battleSub === 'sys' && typeof switchLogTab === 'function') { try { switchLogTab('sys'); } catch (e) {} }
      if (_mState.battleSub !== _mState.shownLogView) {
        _mState.shownLogView = _mState.battleSub;
        if (_mState.battleSub === 'combat' && typeof combatLogToBottom === 'function') { try { combatLogToBottom(); } catch (e) {} }
        else if (_mState.battleSub === 'sys' && typeof sysLogToBottom === 'function') { try { sysLogToBottom(); } catch (e) {} }
        else if (_mState.battleSub === 'world' && typeof worldLogToBottom === 'function') { try { worldLogToBottom(); } catch (e) {} }
      }
      if (_mState.battleSub === 'npc') _syncMobileNpcGrid(true);
      if (_mState.battleSub === 'squad') _syncMobileSquadEmpty();
    } else if (_mState.nav === 'bag') {
      _mState.shownLogView = null;
      _renderRightSubBar([
        { k: 'weapons', label: '⚔️ 武器' },
        { k: 'armors',  label: '🛡️ 防具' },
        { k: 'items',   label: '🧪 道具' }
      ], _mState.bagSub, 'mobSetBagSub');
      const bar = document.getElementById('mobile-sub-bar');
      if (bar) {
        const isList = mobIsBagListMode();
        const vBtn = document.createElement('button');
        vBtn.type = 'button';
        vBtn.id = 'mob-btn-bag-view';
        vBtn.className = 'mob-subpill mob-bag-view-btn';
        vBtn.title = '切換格線／詳細清單檢視';
        vBtn.textContent = isList ? '⊞' : '☰';
        vBtn.onclick = mobToggleBagView;
        bar.appendChild(vBtn);
      }
      _callSwitchTab(_mState.bagSub);
    } else if (_mState.nav === 'char') {
      _mState.shownLogView = null;
      _renderRightSubBar([
        { k: 'stats', label: '📊 能力' },
        { k: 'equip', label: '🛡️ 裝備' },
        { k: 'skill', label: '✨ 技能' }
      ], _mState.charSub, 'mobSetCharSub');
      _callSwitchTab(_mState.charSub);
    } else if (_mState.nav === 'map') {
      _mState.shownLogView = null;
      _syncMobileMapList(true);
    } else if (_mState.nav === 'more') {
      _mState.shownLogView = null;
      _renderRightSubBar([
        { k: 'automation', label: '⚙️ 設定/掛機' },
        { k: 'clan',       label: '🏰 血盟' },
        { k: 'pvp',        label: '⚔️ 社交' },
        { k: 'audit',      label: '💾 存檔/統計' }
      ], _mState.moreSub, 'mobSetMoreSub');
      _callSwitchTab(_mState.moreSub);
      _refreshModeButtons();
    }

    // 🔋 只要不在「野外戰場」頁，就暫停戰場所有動畫圖／特效以省電（後台戰鬥／掉寶／經驗照常運作）
    const _wantStagePause = (_mState.nav !== 'battle') || (!_mState.inTown && _mState.battleSub !== 'stage');
    const _wasPaused = document.body.classList.contains('mob-battle-paused');
    document.body.classList.toggle('mob-battle-paused', _wantStagePause);
    if (_wantStagePause && !_wasPaused) {
      try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); else if (typeof _vfxCvClear === 'function') _vfxCvClear(false); } catch (e) {}
    } else if (_wasPaused && !_wantStagePause) {
      try { if (typeof _syncVfxBaselinesAfterDim === 'function') _syncVfxBaselinesAfterDim(); } catch (e) {}
      try { if (typeof renderMobs === 'function') renderMobs(); } catch (e) {}
      try { if (typeof _mobAnimApply === 'function') _mobAnimApply(); } catch (e) {}
      try { if (typeof _allySpritesApply === 'function') _allySpritesApply(); } catch (e) {}
      try { if (typeof _playerMorphApply === 'function') _playerMorphApply(); } catch (e) {}
      try { _syncMobileBattleStage(); } catch (e) {}
    }
  }

  // ---------- 3. 方案 B：精簡直覺村莊 NPC 選項面板（優先排序 + 智慧分類 + 橫幅） ----------
  function _classifyNpc(name, title, isWander, isStory) {
    const t = title || '';
    const txt = (name || '') + ' ' + t;
    if (isStory) return { cat: 'core', prio: -10 };
    if (isWander) return { cat: 'core', prio: 25 };
    if (/倉庫/.test(txt)) return { cat: 'core', prio: 0 };
    if (/雜貨|道具|藥水/.test(txt)) return { cat: 'core', prio: 5 };
    if (/製作|鍛造|工匠|合成|強化|精鍊/.test(t)) return { cat: 'craft', prio: 40 };
    if (/魔法|精靈|技能|學習|導師/.test(txt)) return { cat: 'core', prio: 10 };
    if (/武器|防具|商人|商店|飾品|治療|神官|恢復/.test(txt)) return { cat: 'core', prio: 15 };
    if (/塔|裂痕|裂縫|入口|試煉|協力|傭兵|血盟|活動|傳送|盧達|丹特斯|赫克托爾|米米|遺物/.test(txt)) {
      return { cat: 'special', prio: 20 };
    }
    if (/製作|鍛造|工匠|合成|強化|精鍊/.test(txt)) return { cat: 'craft', prio: 40 };
    return { cat: 'core', prio: 30 };
  }

  function mobSetNpcCat(cat) {
    _mState.npcCat = cat || 'all';
    _syncMobileNpcGrid(true);
  }

  function _syncMobileNpcGrid(force) {
    if (!document.body || !document.body.classList.contains('ui-mobile')) return;
    const townView = document.getElementById('town-view');
    const townMap = document.getElementById('town-npc-map');
    const grid = document.getElementById('mobile-npc-grid');
    if (!grid) return;

    const nowInTown = !!(townView && !townView.classList.contains('hidden'));
    const enteredTown = nowInTown && !_mState.inTown;
    const leftTown = !nowInTown && _mState.inTown;
    _mState.inTown = nowInTown;
    document.body.classList.toggle('mob-in-town', nowInTown);

    // 情境化底部第一格與頂部 HUD（村莊顯示「🏡 村莊」與「出村」，野外顯示「⚔️ 戰況」與「回村」）
    const navIco = document.getElementById('mob-nav-battle-ico');
    const navLbl = document.getElementById('mob-nav-battle-lbl');
    if (navIco) navIco.textContent = nowInTown ? '🏡' : '⚔️';
    if (navLbl) navLbl.textContent = nowInTown ? '村莊' : '戰況';
    const mTownBtn = document.getElementById('mhud-btn-town');
    const mHuntBtn = document.getElementById('mhud-btn-hunt');
    if (mTownBtn) mTownBtn.classList.toggle('hidden', nowInTown);
    if (mHuntBtn) mHuntBtn.classList.toggle('hidden', !nowInTown);

    if (enteredTown) {
      _mState.battleSub = 'npc';
      if (_mState.nav === 'battle') _applyMobileNavState();
    } else if (leftTown) {
      if (_mState.battleSub === 'npc') _mState.battleSub = 'stage';
      if (_mState.nav === 'battle') _applyMobileNavState();
    }

    const badge = document.getElementById('mob-nav-npc-badge');
    if (!nowInTown || !townMap) {
      if (badge) badge.classList.add('hidden');
      return;
    }

    const nodes = Array.from(townMap.querySelectorAll('.town-npc'));
    const townNameEl = document.getElementById('town-name');
    const townName = (townNameEl && townNameEl.textContent) || '城鎮';
    if (townName !== _mState.lastTownName) {
      _mState.lastTownName = townName;
      _mState.npcCat = 'all';
    }

    if (badge) {
      badge.textContent = String(nodes.length);
      badge.classList.toggle('hidden', nodes.length === 0 || _mState.nav === 'battle');
    }

    const sig = townName + '|' + _mState.npcCat + '|' + nodes.map(n => (n.querySelector('.tn-name')?.textContent || '') + ':' + (n.querySelector('.tn-title')?.textContent || '')).join(',');
    if (!force && sig === _mState.lastNpcSig) return;
    _mState.lastNpcSig = sig;

    // 同步村莊橫幅標題、人數與柔和背景圖
    const titleEl = document.getElementById('mob-npc-town-title');
    if (titleEl) titleEl.textContent = `🏡 ${townName}`;
    const cntEl = document.getElementById('mob-npc-count');
    if (cntEl) cntEl.textContent = `${nodes.length} 位 NPC`;
    const banner = document.getElementById('mob-town-banner');
    if (banner && townMap) {
      const bg = townMap.style.backgroundImage || '';
      if (bg) banner.style.backgroundImage = bg;
    }

    // 解析並分類／排序 NPC（主線特羅斯王子永遠置頂第 1 格，常用功能接續置頂）
    const entries = nodes.map((origNode, idx) => {
      const name = (origNode.querySelector('.tn-name')?.textContent || 'NPC').trim();
      const title = (origNode.querySelector('.tn-title')?.textContent || '').replace(/^\[|\]$/g, '').trim();
      const bodyImg = origNode.querySelector('img.tn-body');
      const imgSrc = bodyImg ? bodyImg.getAttribute('src') : '';
      const imgFlt = bodyImg && bodyImg.style && bodyImg.style.filter ? bodyImg.style.filter : '';
      const isWander = origNode.classList.contains('wandering-player');
      const isStory = origNode.classList.contains('story-tros-npc');
      const cls = _classifyNpc(name, title, isWander, isStory);
      return { origNode, idx, name, title, imgSrc, imgFlt, isWander, isStory, cat: cls.cat, prio: cls.prio };
    });
    entries.sort((a, b) => (a.prio - b.prio) || (a.idx - b.idx));

    // 智慧分類篩選列（超過 4 位 NPC 且跨多個分類時顯示）
    const catBar = document.getElementById('mobile-npc-cats');
    if (catBar) {
      const counts = { all: entries.length, core: 0, special: 0, craft: 0 };
      entries.forEach(e => { if (counts[e.cat] !== undefined) counts[e.cat]++; });
      const activeCats = ['core', 'special', 'craft'].filter(k => counts[k] > 0);
      if (entries.length > 4 && activeCats.length >= 2) {
        if (_mState.npcCat !== 'all' && !counts[_mState.npcCat]) _mState.npcCat = 'all';
        const defs = [
          { k: 'all',     label: `全部 (${counts.all})` },
          { k: 'core',    label: `📦 常用 (${counts.core})` },
          { k: 'special', label: `✨ 特殊 (${counts.special})` },
          { k: 'craft',   label: `🔨 製作 (${counts.craft})` }
        ].filter(d => d.k === 'all' || counts[d.k] > 0);
        catBar.innerHTML = defs.map(d =>
          `<button type="button" class="mob-npccat-pill${_mState.npcCat === d.k ? ' active' : ''}" onclick="mobSetNpcCat('${d.k}')">${d.label}</button>`
        ).join('');
        catBar.classList.remove('hidden');
      } else {
        catBar.classList.add('hidden');
        _mState.npcCat = 'all';
      }
    }

    const visibleEntries = _mState.npcCat === 'all' ? entries : entries.filter(e => e.cat === _mState.npcCat);
    grid.innerHTML = '';
    visibleEntries.forEach(e => {
      const card = document.createElement('button');
      card.type = 'button';
      const tone = e.isStory ? ' is-story' : (e.isWander ? ' is-wander' : (e.cat === 'special' ? ' is-special' : (e.cat === 'core' ? ' is-core' : '')));
      card.className = 'mob-npc-card' + tone;
      card.innerHTML = `
        <div class="mob-npc-thumb">${e.imgSrc ? `<img src="${e.imgSrc}" style="${e.imgFlt ? 'filter:' + e.imgFlt : ''}" alt="">` : '👤'}</div>
        <div class="mob-npc-info">
          <div class="mob-npc-name">${e.isStory ? '<span class="mob-npc-story-tag">👑 主線</span> ' : ''}${e.name}</div>
          <div class="mob-npc-title">${e.title || (e.isWander ? '玩家收購' : '城鎮居民')}</div>
        </div>
      `;
      card.onclick = () => {
        try { e.origNode.click(); } catch (err) {}
      };
      grid.appendChild(card);
    });
  }

  // ---------- 4. 同步「🗺️ 地圖」地區分類與目的地清單 ----------
  function mobChooseMapCat(cat) {
    const sel = document.getElementById('map-category');
    if (sel) {
      sel.value = cat;
      if (typeof populateMapSelect === 'function') {
        try { populateMapSelect(cat); } catch (e) {}
      } else if (typeof onMapCategoryChange === 'function') {
        try { onMapCategoryChange(); } catch (e) {}
      }
    }
    _syncMobileMapList(true);
  }

  function _syncMobileMapList(force) {
    const catSel = document.getElementById('map-category');
    const mapSel = document.getElementById('map-select');
    const catHost = document.getElementById('mobile-map-cats');
    const listEl = document.getElementById('mobile-map-list');
    if (!catSel || !mapSel || !listEl) return;

    if (typeof rebuildMapCategoryOptions === 'function' && (!catSel.options || catSel.options.length <= 4)) {
      try {
        const curMap = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : null;
        if (curMap && typeof setMapSelectors === 'function') setMapSelectors(curMap);
        else rebuildMapCategoryOptions();
      } catch (e) {}
    }

    const catOpts = Array.from(catSel.options || []);
    const curCat = catSel.value || (catOpts[0] ? catOpts[0].value : '');
    if (mapSel.options.length === 0 && curCat && typeof populateMapSelect === 'function') {
      try { populateMapSelect(curCat); } catch (e) {}
    }

    const opts = Array.from(mapSel.options || []);
    const sig = curCat + '|' + catOpts.map(o => o.value).join(',') + '|' + mapSel.value + '|' + opts.map(o => o.value + ':' + o.disabled).join('|');
    if (!force && sig === _mState.lastMapSig) return;
    _mState.lastMapSig = sig;

    if (catHost) {
      catHost.innerHTML = '';
      catOpts.forEach(opt => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mob-subpill' + (opt.value === curCat ? ' active' : '');
        btn.setAttribute('data-mcat', opt.value);
        btn.textContent = opt.textContent || opt.value;
        btn.onclick = () => mobChooseMapCat(opt.value);
        catHost.appendChild(btn);
      });
    }

    listEl.innerHTML = '';
    const activeMapKey = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : mapSel.value;
    const bossSet = (typeof PURE_BOSS_MAPS !== 'undefined' && Array.isArray(PURE_BOSS_MAPS)) ? new Set(PURE_BOSS_MAPS) : new Set();
    opts.forEach(opt => {
      const v = opt.value || '';
      const isTownOpt = v.startsWith('town_');
      const isBossOpt = !isTownOpt && (bossSet.has(v) || (typeof KING_ROOMS !== 'undefined' && !!KING_ROOMS[v]) || /_lair$|_room$|_temple$|_altar$|_throne$|_top$/.test(v));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mob-map-item'
        + (v === activeMapKey ? ' active' : '')
        + (opt.disabled ? ' is-disabled' : '')
        + (isTownOpt ? ' is-town' : (isBossOpt ? ' is-boss' : ''));
      btn.disabled = !!opt.disabled;
      const tag = opt.disabled ? '🔒' : (isTownOpt ? '安全區' : (isBossOpt ? '👑頭目' : ''));
      btn.innerHTML = `<span>${opt.textContent || v}</span>${tag ? `<span class="mob-map-tag">${tag}</span>` : ''}`;
      btn.onclick = () => {
        if (opt.disabled) return;
        mapSel.value = opt.value;
        if (typeof changeMap === 'function') { try { changeMap(); } catch (e) {} }
        _syncMobileMapList(true);
        _syncMobileNpcGrid(true);
        _syncMobileBattleStage();
        _syncMobileSkillBar(true);
        mobSetNav('battle');
      };
      listEl.appendChild(btn);
    });
  }

  // ---------- 4-b. 右上角「出村」一鍵回到回村前最後有效戰鬥地圖 ----------
  function _mobResolveQuickLeaveTarget() {
    if (typeof player === 'undefined' || !player) {
      return { ok: false, reason: '角色尚未載入，請從地圖選單選擇目的地。' };
    }
    const tgt = player.lastBattleMap;
    if (!tgt || typeof tgt !== 'string' || tgt.startsWith('town_')) {
      return { ok: false, reason: '尚無回村前的戰鬥地圖紀錄，已開啟地圖選單。' };
    }
    const dispName = _resolveMapDisplayName(tgt);

    // 1. 隱藏狩獵區域（象牙塔研究室／封印室、巨蟻女皇棲息地）→ 允許直接重進
    if (typeof isHiddenArea === 'function' && isHiddenArea(tgt)) {
      return { ok: true, mapKey: tgt, hidden: true, name: dispName };
    }

    // 2. 需由 NPC 進入的副本／專屬戰場 → 排除快速出村
    if (tgt === 'rift_battle') {
      return { ok: false, reason: '時空裂痕戰場須由【時空裂痕入口】NPC 進入，已開啟地圖選單。' };
    }
    if (tgt === 'oblivion_travel' || tgt === 'oblivion_island') {
      return { ok: false, reason: '遺忘之島須至海音找『依斯巴』搭船前往，已開啟地圖選單。' };
    }
    if (tgt === 'arena_pvp') {
      return { ok: false, reason: '決鬥競技場須由古魯丁村莊找『鬥技場管理者』進入，已開啟地圖選單。' };
    }
    if (tgt === 'story_boss_arena') {
      return { ok: false, reason: '主線劇情戰場須由劇情 NPC 觸發進入，已開啟地圖選單。' };
    }
    if (typeof ANTHARAS_AREA_NAMES !== 'undefined' && ANTHARAS_AREA_NAMES && ANTHARAS_AREA_NAMES[tgt]) {
      return { ok: false, reason: `「${ANTHARAS_AREA_NAMES[tgt]}」屬於 NPC 副本，須由對應入口 NPC 進入，已開啟地圖選單。` };
    }
    if (typeof SANCTUARY_MAP_NAMES !== 'undefined' && SANCTUARY_MAP_NAMES && SANCTUARY_MAP_NAMES[tgt]) {
      return { ok: false, reason: `「${SANCTUARY_MAP_NAMES[tgt]}」須由【長老會議廳】找『真．冥皇丹特斯』進入，已開啟地圖選單。` };
    }
    if (typeof isDominanceMap === 'function' && isDominanceMap(tgt)) {
      return { ok: false, reason: `「${dispName}」須由【傲慢之塔 1 樓】與『支配者的裂痕』對話進入，已開啟地圖選單。` };
    }
    if (typeof isAbyssDomainMap === 'function' && isAbyssDomainMap(tgt)) {
      return { ok: false, reason: `「${dispName}」須由【傲慢之塔 1 樓】與『地下神殿・炎魔裂縫』對話進入，已開啟地圖選單。` };
    }

    // 3. 需消耗道具才能進入的特殊地圖 → 排除快速出村（避免誤扣鑰匙／卷軸）
    if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS && KING_ROOMS[tgt]) {
      return { ok: false, reason: `「${KING_ROOMS[tgt].name || dispName}」需消耗鑰匙進入，請從地圖選單手動選擇。` };
    }
    if (tgt === 'sandworm_lair' || tgt === 'zeros_lair') {
      return { ok: false, reason: `「${dispName}」需消耗傳送卷軸進入，請從地圖選單手動選擇。` };
    }
    const def = (typeof mapEntryOf === 'function') ? mapEntryOf(tgt) : null;
    if (def && def.needKey) {
      return { ok: false, reason: `「${dispName}」需消耗道具進入，請從地圖選單手動選擇。` };
    }

    // 4. 傲慢之塔：僅持有對應傳送符／支配符（不消耗）之 11F 以上樓層區間允許直接返回
    if (tgt.startsWith('pride_')) {
      const mt = /^pride_(\d+)_\d+$/.exec(tgt);
      const tier = mt ? parseInt(mt[1], 10) : 0;
      if (tier >= 11 && typeof DB !== 'undefined' && DB.maps && DB.maps[tgt] && typeof prideHasTalisman === 'function' && prideHasTalisman(tier, ['pass', 'dom'])) {
        return { ok: true, mapKey: tgt, hidden: false, name: dispName };
      }
      return { ok: false, reason: `「${dispName}」未持有對應傳送符／支配符，請從地圖選單或傲慢之塔 1 樓進入。` };
    }

    // 5. 攻城／城堡限定與一般地圖資格檢查
    if (typeof SIEGE_OUTER_INNER !== 'undefined' && Array.isArray(SIEGE_OUTER_INNER) && SIEGE_OUTER_INNER.includes(tgt) && !(player.siege && player.siege.active)) {
      return { ok: false, reason: '攻城戰已結束，無法返回原本的攻城區，已開啟地圖選單。' };
    }
    if (typeof CASTLE_EXTRA !== 'undefined' && Array.isArray(CASTLE_EXTRA) && CASTLE_EXTRA.includes(tgt) && (typeof castleOwnsCity !== 'function' || !castleOwnsCity('windwood'))) {
      return { ok: false, reason: '目前未持有風木城，無法返回風木地監，已開啟地圖選單。' };
    }
    if (typeof DB === 'undefined' || !DB.maps || !DB.maps[tgt]) {
      return { ok: false, reason: '上一張戰鬥地圖目前無法前往，已開啟地圖選單。' };
    }
    if (def && typeof mapOptDisabled === 'function' && mapOptDisabled(def)) {
      return { ok: false, reason: `尚未滿足進入「${dispName}」的條件，已開啟地圖選單。` };
    }

    return { ok: true, mapKey: tgt, hidden: false, name: dispName };
  }

  function mobQuickLeaveTown() {
    if (typeof storyIsCutsceneLocked === 'function' && storyIsCutsceneLocked()) return;
    if (typeof player !== 'undefined' && player && player.statuses &&
        (player.statuses.stone > 0 || player.statuses.paralyze > 0 || player.statuses.freeze > 0 || player.statuses.stun > 0 || player.statuses.sleep > 0)) {
      if (typeof logSys === 'function') logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法出村。');
      return;
    }

    const res = _mobResolveQuickLeaveTarget();
    if (!res.ok) {
      if (res.reason && typeof logSys === 'function') {
        logSys(`<span class="text-amber-300">${res.reason}</span>`);
      }
      mobSetNav('map');
      return;
    }

    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(res.mapKey)) {
      return;
    }

    if (res.hidden && typeof enterHiddenArea === 'function') {
      try { enterHiddenArea(res.mapKey); } catch (e) {}
      _syncMobileMapList(true);
      _syncMobileNpcGrid(true);
      _syncMobileBattleStage();
      _syncMobileSkillBar(true);
      mobSetNav('battle');
      return;
    }

    if (typeof setMapSelectors === 'function') {
      try { setMapSelectors(res.mapKey); } catch (e) {}
    }
    const mapSel = document.getElementById('map-select');
    if (!mapSel || mapSel.value !== res.mapKey) {
      if (typeof syncMapSelectors === 'function') { try { syncMapSelectors(); } catch (e) {} }
      if (typeof logSys === 'function') {
        logSys(`<span class="text-amber-300">「${res.name || res.mapKey}」目前無法直接前往，已開啟地圖選單。</span>`);
      }
      mobSetNav('map');
      return;
    }

    if (typeof changeMap === 'function') {
      try { changeMap(); } catch (e) {}
    }
    const nowMap = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
    _syncMobileMapList(true);
    _syncMobileNpcGrid(true);
    _syncMobileBattleStage();
    _syncMobileSkillBar(true);
    if (nowMap && !nowMap.startsWith('town_')) {
      mobSetNav('battle');
    } else {
      mobSetNav('map');
    }
  }

  function _syncMobileSquadEmpty() {
    const sp = document.getElementById('squad-panel');
    const emp = document.getElementById('mob-squad-empty');
    if (!emp) return;
    const spVisible = !!(sp && sp.style.display !== 'none' && !sp.classList.contains('hidden'));
    emp.classList.toggle('hidden', spVisible);
  }

  // ---------- 5. 同步頂部常駐 HUD 數值 ----------
  function _syncMobileHud() {
    if (!document.body || !document.body.classList.contains('ui-mobile') || typeof player === 'undefined' || !player) return;
    const lvEl = document.getElementById('mhud-lv');
    const nameEl = document.getElementById('mhud-name');
    const goldEl = document.getElementById('mhud-gold');
    const hpF = document.getElementById('mhud-hp-fill');
    const hpT = document.getElementById('mhud-hp-txt');
    const mpF = document.getElementById('mhud-mp-fill');
    const mpT = document.getElementById('mhud-mp-txt');
    const acEl = document.getElementById('mhud-ac');
    const mrEl = document.getElementById('mhud-mr');
    const expF = document.getElementById('mhud-exp-fill');

    if (lvEl) lvEl.textContent = 'Lv.' + (player.lv || 1);
    if (nameEl) nameEl.textContent = player.name || (document.getElementById('st-classname')?.textContent || '冒險者');
    if (goldEl) {
      const g = Math.floor(Number(player.gold) || 0);
      goldEl.textContent = '💰 ' + (g >= 1e8 ? (g / 1e8).toFixed(2) + '億' : (g >= 1e4 ? Math.floor(g / 1e4) + '萬' : g.toLocaleString()));
    }
    const mhp = Math.max(1, Math.floor(player.mhp || 1)), hp = Math.max(0, Math.floor(player.hp || 0));
    const mmp = Math.max(1, Math.floor(player.mmp || 1)), mp = Math.max(0, Math.floor(player.mp || 0));
    if (hpF) hpF.style.width = Math.min(100, (hp / mhp) * 100) + '%';
    if (hpT) hpT.textContent = `HP ${hp}/${mhp}`;
    if (mpF) mpF.style.width = Math.min(100, (mp / mmp) * 100) + '%';
    if (mpT) mpT.textContent = `MP ${mp}/${mmp}`;
    if (acEl) {
      const acVal = (player.d && player.d.ac != null) ? player.d.ac : (document.getElementById('st-ac')?.textContent || '10');
      acEl.textContent = String(acVal);
    }
    if (mrEl) {
      const mrVal = (player.d && player.d.mr != null) ? player.d.mr : (document.getElementById('st-mr')?.textContent || '0');
      mrEl.textContent = String(mrVal);
    }
    if (expF) {
      const barExp = document.getElementById('bar-exp');
      if (barExp && barExp.style.width) expF.style.width = barExp.style.width;
    }

    // 同步復活／瞬移按鈕顯示（在村莊內時隱藏瞬移改由「出村」取代）
    const origRev = document.getElementById('btn-revive');
    const mRev = document.getElementById('mhud-btn-rev');
    if (origRev && mRev) mRev.classList.toggle('hidden', origRev.classList.contains('hidden'));
    const origTp = document.getElementById('btn-teleport');
    const mTp = document.getElementById('mhud-btn-tp');
    const hideTp = _mState.inTown || (origTp ? origTp.classList.contains('hidden') : false);
    if (origTp && mTp) mTp.classList.toggle('hidden', hideTp);
    const stageTp = document.getElementById('mob-stage-fold-btn');
    if (stageTp) stageTp.classList.toggle('hidden', hideTp);

    // 偵測繞過 changeMap() 的特殊副本／塔樓／裂痕切圖，即時刷新手機狀態並切回戰場
    const curMapKey = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : '';
    if (curMapKey && curMapKey !== _mState.lastMapKey) {
      const prevKey = _mState.lastMapKey;
      _mState.lastMapKey = curMapKey;
      _syncMobileNpcGrid(true);
      _syncMobileMapList(true);
      if (prevKey && prevKey.startsWith('town_') && !curMapKey.startsWith('town_')) {
        _mState.battleSub = 'stage';
        mobSetNav('battle');
      }
    }
    _syncMobileSquadEmpty();
    const _bgPaused = document.body.classList.contains('mob-battle-paused');
    if (_bgPaused) {
      const bgTxt = document.getElementById('mob-bg-battle-txt');
      if (bgTxt) {
        const nextTxt = _formatMobBgBattleTxt();
        if (bgTxt.textContent !== nextTxt) bgTxt.textContent = nextTxt;
      }
    } else {
      _syncMobileBattleStage();
    }
    _syncMobileSkillBar(false);
  }

  function _formatMobBgBattleTxt() {
    if (_mState.inTown) return '🏡 城鎮安全區';
    let t = null;
    if (typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs)) {
      const cand = mapState.mobs[mapState.targetIdx];
      if (cand && !cand._dead && (cand.curHp || 0) > 0) t = cand;
      else t = mapState.mobs.find(m => m && !m._dead && (m.curHp || 0) > 0) || null;
    }
    if (!t) return '⚔️ 背景戰鬥中・搜尋目標...（動畫已暫停）';
    const pct = Math.max(0, Math.min(100, Math.round(((t.curHp || 0) / Math.max(1, t.hp || 1)) * 100)));
    return `⚔️ 背景激戰中・${t.n} ${pct}%（動畫已暫停）`;
  }

  // ---------- 5-b. 沉浸式戰場浮動地圖名（全 300+ 地圖完整中文解析）+ 鎖定目標／BOSS 大血條 ----------
  const _MOB_ST_LABELS = {
    freeze: '冰', stun: '暈', shock: '暈', stone: '石', sleep: '眠', paralyze: '麻',
    bind: '縛', poison: '毒', blind: '盲', silence: '沉', magicseal: '封',
    weaken: '弱', disease: '疾', vacuum: '空', broken: '損', slow: '緩', slowAtk: '緩',
    mrhalf: '破魔', fragile: '脆', shatter: '裂', armorbreak: '破甲', confuse: '亂',
    panic: '慌', guardbreak: '破防', terror: '恐', doom: '死', muddywater: '濁',
    strawCurse: '咒', bleed: '血', burn: '灼', trauma: '傷', web: '網', curse: '咒'
  };
  const _SPECIAL_MAP_NAMES = {
    rift_battle: '時空裂痕戰場',
    arena_pvp: '決鬥競技場',
    windwood_dungeon: '風木地監',
    aden_ken_stage_1: '反王的逆襲・第一關',
    aden_ken_stage_2: '反王的逆襲・第二關',
    aden_ken_stage_3: '反王的逆襲・第三關',
    aden_ken_stage_4: '反王的逆襲・最終決戰',
    aq_raid_1: '巨蟻女皇討伐・外巢',
    aq_raid_2: '巨蟻女皇討伐・中層',
    aq_raid_3: '巨蟻女皇討伐・深巢',
    aq_raid_lair: '巨蟻女皇・黃金王座',
    sandworm_lair: '沙蟲棲息地',
    zeros_lair: '傑羅斯巢穴',
    dark_dragon_1f: '闇龍的地監 1樓',
    dark_dragon_2f: '闇龍的地監 2樓',
    ut_outer: '傲慢地下神殿・外圍祭壇',
    ut_inner: '傲慢地下神殿・魔神內殿',
    balrog_fort: '燃燒的炎魔要塞・外域',
    balrog_throne: '燃燒的炎魔要塞・煉獄玉座',
    rasta_silent_hall: '沉默的拉斯塔巴德・統治迴廊',
    rasta_giltas_throne: '沉默的拉斯塔巴德・吉爾塔斯王座',
    dom_top: '支配之塔・頂樓死神祭壇',
    seals_1f: '七封印墓園 1F・烈士墓園',
    seals_2f: '七封印墓園 2F・異端者地下墓穴',
    seals_3f: '七封印墓園 3F・朝聖者廟宇',
    seals_4f: '七封印墓園 4F・災星墓園',
    seals_5f: '七封印墓園 5F・魔導封印陵',
    seals_6f: '七封印墓園 6F・聖者與罪人迴廊',
    seals_7f: '七封印墓園 7F・使徒廟宇前廳'
  };

  function _resolveMapDisplayName(curKey) {
    if (!curKey) return '冒險地圖';
    if (_SPECIAL_MAP_NAMES[curKey]) return _SPECIAL_MAP_NAMES[curKey];
    const pf = /^pride_f(\d+)$/.exec(curKey);
    if (pf) return `傲慢之塔 ${pf[1]} 樓`;
    const df = /^dom_f(\d+)$/.exec(curKey);
    if (df) return `支配之塔 ${df[1]} 樓`;
    try {
      if (typeof SIEGE_CITY !== 'undefined' && SIEGE_CITY) {
        for (const k of Object.keys(SIEGE_CITY)) {
          const c = SIEGE_CITY[k];
          if (c.outer === curKey) return c.outerName;
          if (c.inner === curKey) return c.innerName;
          if (c.castle === curKey) return c.castleName;
        }
      }
      if (typeof HIDDEN_AREA_BG !== 'undefined' && HIDDEN_AREA_BG[curKey]) return HIDDEN_AREA_BG[curKey];
      if (typeof ANTHARAS_AREA_NAMES !== 'undefined' && ANTHARAS_AREA_NAMES[curKey]) return ANTHARAS_AREA_NAMES[curKey];
      if (typeof mapDisplayName === 'function') {
        const mdn = mapDisplayName(curKey);
        if (mdn) return mdn;
      }
      if (typeof MAP_CATEGORIES !== 'undefined' && MAP_CATEGORIES) {
        for (const k of Object.keys(MAP_CATEGORIES)) {
          const hit = (MAP_CATEGORIES[k] || []).find(x => x && x.v === curKey);
          if (hit && hit.t) return hit.t;
        }
      }
      if (typeof MAP_REGIONS !== 'undefined' && Array.isArray(MAP_REGIONS)) {
        for (const r of MAP_REGIONS) {
          const hit = (r && r.maps || []).find(x => x && x.v === curKey);
          if (hit && hit.t) return hit.t;
        }
      }
    } catch (e) {}
    const sel = document.getElementById('map-select');
    if (sel) {
      const opt = Array.from(sel.options || []).find(o => o.value === curKey) || (sel.selectedOptions && sel.selectedOptions[0]);
      if (opt && opt.textContent) return opt.textContent.replace(/\s*[（(].*?[)）]\s*/g, '').trim() || opt.textContent.trim();
    }
    return curKey;
  }

  function _syncMobileBattleStage() {
    if (!document.body || !document.body.classList.contains('ui-mobile') || _mState.inTown) return;

    // (1) 地圖名稱膠囊（全地圖中文解析）
    const nameEl = document.getElementById('mob-stage-map-name');
    if (nameEl) {
      const curKey = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : '';
      const mapLabel = _resolveMapDisplayName(curKey);
      if (nameEl.textContent !== mapLabel) nameEl.textContent = mapLabel;
    }

    // (2) 攻城／樓層提示
    const alertEl = document.getElementById('mob-stage-alert');
    if (alertEl) {
      const siege = document.getElementById('siege-timer');
      const pride = document.getElementById('pride-floor-indicator');
      let txt = '';
      if (siege && !siege.classList.contains('hidden') && siege.textContent.trim()) txt = siege.textContent.trim();
      else if (pride && !pride.classList.contains('hidden') && pride.textContent.trim()) txt = pride.textContent.trim();
      alertEl.textContent = txt;
      alertEl.classList.toggle('hidden', !txt);
    }

    // (3) 鎖定目標／BOSS 獨立大血條
    const hud = document.getElementById('mob-target-hud');
    if (!hud) return;
    let t = null;
    if (typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs)) {
      const cand = mapState.mobs[mapState.targetIdx];
      if (cand && !cand._dead && (cand.curHp || 0) > 0) t = cand;
      else t = mapState.mobs.find(m => m && !m._dead && (m.curHp || 0) > 0) || null;
    }

    const bossTag = document.getElementById('mob-tgt-boss');
    const lvEl = document.getElementById('mob-tgt-lv');
    const tName = document.getElementById('mob-tgt-name');
    const badgesEl = document.getElementById('mob-tgt-badges');
    const fillEl = document.getElementById('mob-tgt-fill');
    const hpTxt = document.getElementById('mob-tgt-hp-txt');
    const hsSlot = document.getElementById('mob-tgt-hs-slot');

    if (!t) {
      hud.classList.add('is-idle');
      hud.classList.remove('is-boss');
      if (bossTag) bossTag.classList.add('hidden');
      if (lvEl) lvEl.textContent = '';
      if (tName) tName.textContent = '搜尋目標中...';
      if (badgesEl && badgesEl.dataset.sig !== '') { badgesEl.innerHTML = ''; badgesEl.dataset.sig = ''; }
      if (hsSlot && hsSlot.dataset.sig !== '') { hsSlot.innerHTML = ''; hsSlot.dataset.sig = ''; }
      if (fillEl) fillEl.style.width = '0%';
      if (hpTxt) hpTxt.textContent = '等待怪物出現';
      return;
    }

    if (hsSlot) {
      const hsHtml = (typeof renderMobTargetHudHardSkin === 'function') ? renderMobTargetHudHardSkin(t) : '';
      if (hsSlot.dataset.sig !== hsHtml) {
        hsSlot.innerHTML = hsHtml;
        hsSlot.dataset.sig = hsHtml;
      }
    }

    hud.classList.remove('is-idle');
    const isBoss = !!(t.boss || t.isBoss);
    hud.classList.toggle('is-boss', isBoss);
    if (bossTag) bossTag.classList.toggle('hidden', !isBoss);
    if (lvEl) lvEl.textContent = t.lv ? `Lv.${t.lv}` : '';
    if (tName) tName.textContent = t.n || t.name || '怪物';

    const maxHp = Math.max(1, Math.floor(t.hp || t.maxHp || 1));
    const curHp = Math.max(0, Math.floor(t.curHp || 0));
    const pct = Math.min(100, Math.max(0, (curHp / maxHp) * 100));
    if (fillEl) fillEl.style.width = pct.toFixed(1) + '%';
    if (hpTxt) hpTxt.textContent = `${curHp.toLocaleString()} / ${maxHp.toLocaleString()} (${Math.ceil(pct)}%)`;

    if (badgesEl) {
      const sts = [];
      const stObj = (t.st && typeof t.st === 'object') ? t.st : (t.statuses && typeof t.statuses === 'object' ? t.statuses : null);
      if (stObj) {
        Object.keys(_MOB_ST_LABELS).forEach(k => {
          if ((stObj[k] || 0) > 0 && sts.length < 4) {
            const lb = _MOB_ST_LABELS[k];
            if (!sts.includes(lb)) sts.push(lb);
          }
        });
      }
      const sigSt = sts.join('|');
      if (badgesEl.dataset.sig !== sigSt) {
        badgesEl.innerHTML = sts.map(s => `<span class="mob-tgt-st">${s}</span>`).join('');
        badgesEl.dataset.sig = sigSt;
      }
    }
  }

  // ---------- 5-c. 單手快捷主動技能與藥水／變身操作列 ----------
  function _findQuickPotItem() {
    if (typeof player === 'undefined' || !player || !Array.isArray(player.inv) || typeof DB === 'undefined' || !DB.items) return null;
    const selPot = document.getElementById('set-pot');
    const prefId = (selPot && selPot.value) || (player.config && player.config.setPot) || '';
    if (prefId) {
      const pref = player.inv.find(i => i && i.id === prefId && (i.cnt || 0) > 0);
      if (pref) return pref;
    }
    let best = null, bestHeal = -1;
    player.inv.forEach(i => {
      if (!i || (i.cnt || 0) <= 0) return;
      const d = DB.items[i.id];
      const isHpPot = d && d.type === 'pot' && !d.eff && (d.val || d.valMax || d.valMin || d.heal || d.hp);
      if (isHpPot) {
        const val = Number(d.valMax || d.val || d.heal || d.hp || d.valMin || 0);
        if (val > bestHeal) { bestHeal = val; best = i; }
      }
    });
    return best;
  }

  function _findQuickPolyItem() {
    if (typeof player === 'undefined' || !player || !Array.isArray(player.inv) || typeof DB === 'undefined' || !DB.items) return null;
    return player.inv.find(i => {
      if (!i || (i.cnt || 0) <= 0) return false;
      const d = DB.items[i.id];
      return d && d.eff === 'poly';
    }) || null;
  }

  function mobQuickDrinkPot() {
    const it = _findQuickPotItem();
    if (!it) {
      if (typeof logSys === 'function') logSys('背包中沒有可用的體力藥水。');
      return;
    }
    if (typeof useItem === 'function') {
      try { useItem(it.uid, false); } catch (e) {}
    }
    _syncMobileSkillBar(true);
  }

  function mobQuickPoly() {
    const it = _findQuickPolyItem();
    if (it && typeof useItem === 'function') {
      try { useItem(it.uid, false); } catch (e) {}
      _syncMobileSkillBar(true);
      return;
    }
    mobOpenMorphPreview();
  }

  function mobOpenMorphPreview() {
    const it = _findQuickPolyItem();
    if (typeof lrOpenVisualPolySelect === 'function') {
      try { lrOpenVisualPolySelect(it ? it.uid : ''); } catch (e) {}
      return;
    }
    if (it && typeof openPolySelect === 'function') {
      try { openPolySelect(it.uid); } catch (e) {}
      return;
    }
    mobSetBagSub('items');
    mobSetNav('bag');
  }

  function _calcSkillActualMpCost(sk) {
    if (!sk || !sk.mp) return 0;
    if (typeof player === 'undefined' || !player) return sk.mp || 0;
    let cost = (player.d && typeof player.d.getMpCost === 'function') ? player.d.getMpCost(sk.mp, sk.tier) : sk.mp;
    try {
      if (player._setIllusion3 && typeof isSupportSkill === 'function' && isSupportSkill(sk)) cost = Math.max(1, Math.ceil(cost / 2));
      if (cost > 0 && player.cls === 'elf' && typeof hasMastery === 'function' && hasMastery('e_magic') && sk.ele && sk.ele !== 'none' && sk.ele === player.elfEle) cost = Math.max(1, Math.ceil(cost * 0.5));
      if ((sk.n === '加速術' || sk.n === '強力加速術') && typeof playerHasWindHelm === 'function' && playerHasWindHelm()) cost = 0;
      if (sk.n === '寒冰氣息' && ((player.eq && player.eq.wpn && DB.items[player.eq.wpn.id] && DB.items[player.eq.wpn.id].freeChill) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'freeChill')))) cost = 0;
      if (sk.throwAxe && typeof hasMastery === 'function' && hasMastery('k_dualaxe')) cost = 0;
      if (sk.callAllies && typeof hasMastery === 'function' && hasMastery('k_royal_pledge')) cost = Math.ceil(cost / 2);
      if (cost > 0 && typeof lrMpCostMult === 'function') cost = Math.max(1, Math.ceil(cost * lrMpCostMult(player, sk)));
      if (cost > 0 && typeof rsGetSkillMpSavePct === 'function') {
        const rsMs = rsGetSkillMpSavePct(player);
        if (rsMs > 0) cost = Math.max(1, Math.ceil(cost * (1 - rsMs / 100)));
      }
    } catch (e) {}
    return Math.max(0, Math.floor(cost || 0));
  }

  let _mobToastTimer = null;
  function _showMobSkillToast(msg, tone) {
    let el = document.getElementById('mob-skill-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mob-skill-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.dataset.tone = tone || 'info';
    el.classList.add('show');
    if (_mobToastTimer) clearTimeout(_mobToastTimer);
    _mobToastTimer = setTimeout(() => { el.classList.remove('show'); }, 1800);
  }

  function _drainMobQueuedSkill() {
    const qid = _mState.queuedSkillId;
    if (!qid || _mState.inTown || typeof player === 'undefined' || !player || player.dead) {
      if (_mState.queuedSkillId && (_mState.inTown || (player && player.dead))) _mState.queuedSkillId = '';
      return;
    }
    const sk = (typeof DB !== 'undefined' && DB.skills) ? DB.skills[qid] : null;
    if (!sk) { _mState.queuedSkillId = ''; return; }
    const cds = player.cds || {};
    if (sk.type === 'atk' && typeof getSkillCdLeft === 'function') {
      const indCd = getSkillCdLeft(player, qid);
      if (indCd > 0) {
        _mState.queuedSkillId = '';
        _showMobSkillToast(`⏳ 【${sk.n}】冷卻中（剩 ${(indCd / 10).toFixed(1)} 秒）`, 'warn');
        return;
      }
    }
    if (sk.type === 'atk' && (cds.atkSk || 0) > 0) return;
    if (sk.type === 'heal' && ((cds.healSk || 0) > 0 || ((cds.healSkillCds && cds.healSkillCds[qid]) || 0) > 0)) return;
    if (sk.type === 'convert' && (cds.convertSk || 0) > 0) return;
    _mState.queuedSkillId = '';
    if (typeof castSkill === 'function') {
      window._mobManualCastNow = true;
      try {
        const ok = castSkill(qid);
        if (ok) _showMobSkillToast(`✨ 施放【${sk.n}】`, 'ok');
      } catch (e) {}
      finally { window._mobManualCastNow = false; }
    }
  }

  function mobQuickCastSkill(skId) {
    if (!skId || typeof DB === 'undefined' || !DB.skills || !DB.skills[skId]) return;
    if (typeof player === 'undefined' || !player) return;
    if (player.dead) { _showMobSkillToast('☠️ 角色已死亡，請先復活。', 'warn'); return; }
    const sk = DB.skills[skId];
    const cost = _calcSkillActualMpCost(sk);
    const curMp = Math.floor(player.mp || 0);

    // 若重複點擊已預約技能→取消預約
    if (_mState.queuedSkillId === skId) {
      _mState.queuedSkillId = '';
      _showMobSkillToast(`已取消預約【${sk.n}】`, 'info');
      _syncMobileSkillBar(false);
      return;
    }

    // 事前清楚回報常見阻擋原因（絕不無聲失敗）
    if (typeof inAbsBarrier === 'function' && inAbsBarrier()) {
      _showMobSkillToast('🛡️ 絕對屏障期間無法行動。', 'warn');
      return;
    }
    const isGrantedCast = !!(player.grantedSkills && player.grantedSkills.includes(skId));
    if (!isGrantedCast && sk.reqEle && player.elfEle !== sk.reqEle) {
      const eleZh = ({ fire:'火', water:'水', earth:'地', wind:'風' }[sk.reqEle] || sk.reqEle);
      _showMobSkillToast(`🔒 需先轉換為【${eleZh}屬性】才可施放【${sk.n}】。`, 'warn');
      return;
    }
    if (!isGrantedCast && sk.reqEleAny && !player.elfEle) {
      _showMobSkillToast(`🔒 需先選擇精靈屬性才可施放【${sk.n}】。`, 'warn');
      return;
    }
    if (player.statuses && (player.statuses.silence > 0 || player.statuses.magicseal > 0)) {
      _showMobSkillToast('🤐 沉默／魔法封印中，無法施法。', 'warn');
      return;
    }
    if (cost > 0 && curMp < cost) {
      _showMobSkillToast(`⚡ MP 不足（需 ${cost} / 目前 ${curMp}）`, 'warn');
      return;
    }
    if (sk.hpCost && (player.hp || 0) <= sk.hpCost + 5) {
      _showMobSkillToast(`❤️ HP 不足，無法施放【${sk.n}】`, 'warn');
      return;
    }
    if (sk.reqJustice && typeof pvpIsJustice === 'function' && !pvpIsJustice()) {
      _showMobSkillToast(`⚖️ 【${sk.n}】需正義性向 ≥ 1000`, 'warn');
      return;
    }

    try {
      if (sk.type === 'manual' && typeof manualCast === 'function') {
        const mcd = (player.manualCd && player.manualCd[skId]) || 0;
        if (mcd > 0) {
          _showMobSkillToast(`⏳ 【${sk.n}】冷卻中（剩 ${(mcd / 10).toFixed(1)} 秒）`, 'warn');
        } else {
          manualCast(skId);
          _showMobSkillToast(`✨ 觸發【${sk.n}】`, 'ok');
        }
      } else if (typeof castSkill === 'function') {
        const cds = player.cds || {};
        // ⏱️ v4.65.5 先檢獨立冷卻（含群組鎖），冷卻中直接提示秒數而不誤預約
        if (sk.type === 'atk' && typeof getSkillCdLeft === 'function') {
          const indLeft = getSkillCdLeft(player, skId);
          if (indLeft > 0) {
            _showMobSkillToast(`⏳ 【${sk.n}】冷卻中（剩 ${(indLeft / 10).toFixed(1)} 秒）`, 'warn');
            _syncMobileSkillBar(false);
            return;
          }
        }
        // 自動戰鬥期間攻擊／治癒／轉換共用施法間隔常 > 0：直接預約並於冷卻歸零瞬間優先施放！
        const onSharedCd = (sk.type === 'atk' && (cds.atkSk || 0) > 0)
          || (sk.type === 'heal' && (cds.healSk || 0) > 0 && !((cds.healSkillCds && cds.healSkillCds[skId]) > 0))
          || (sk.type === 'convert' && (cds.convertSk || 0) > 0);
        if (onSharedCd) {
          _mState.queuedSkillId = skId;
          _showMobSkillToast(`⏳ 已預約【${sk.n}】，冷卻結束立即施放`, 'info');
          _syncMobileSkillBar(false);
          return;
        }
        window._mobManualCastNow = true;
        let ok = false;
        try { ok = !!castSkill(skId); } finally { window._mobManualCastNow = false; }
        if (ok) {
          _showMobSkillToast(`✨ 施放【${sk.n}】`, 'ok');
        } else {
          // 診斷並提示具體無法施放原因
          const bCd = (cds.buffSkillCds && cds.buffSkillCds[skId]) || 0;
          const hCd = (cds.healSkillCds && cds.healSkillCds[skId]) || 0;
          if (bCd > 0) _showMobSkillToast(`⏳ 【${sk.n}】冷卻中（剩 ${(bCd / 10).toFixed(1)} 秒）`, 'warn');
          else if (hCd > 0) _showMobSkillToast(`⏳ 【${sk.n}】冷卻中（剩 ${(hCd / 10).toFixed(1)} 秒）`, 'warn');
          else if (sk.noRefresh && player.buffs && (player.buffs[skId] || 0) > 0) _showMobSkillToast(`✅ 【${sk.n}】效果持續中（剩 ${Math.ceil(player.buffs[skId])} 秒）`, 'info');
          else if (sk.type === 'atk' && typeof getTarget === 'function' && !getTarget()) _showMobSkillToast('🎯 目前沒有可攻擊的目標。', 'warn');
          else if (sk.reqWpn === 'w2h') _showMobSkillToast(`⚔️ 【${sk.n}】須裝備雙手武器。`, 'warn');
          else if (sk.reqWpnMelee) _showMobSkillToast(`⚔️ 【${sk.n}】須裝備近距離武器。`, 'warn');
          else if (sk.reqWpnBlunt) _showMobSkillToast(`🪓 【${sk.n}】須裝備斧／鈍器。`, 'warn');
          else if (sk.reqShield) _showMobSkillToast(`🛡️ 【${sk.n}】須裝備盾牌或武士刀。`, 'warn');
          else if (sk.costItem) _showMobSkillToast(`📦 施法材料不足（${(DB.items[sk.costItem.id] || {}).n || '材料'}）`, 'warn');
          else _showMobSkillToast(`ℹ️ 目前無法施放【${sk.n}】（請確認目標／條件）`, 'warn');
        }
      }
    } catch (e) {}
    _syncMobileSkillBar(false);
  }

  function _getLearnedActiveSkills() {
    if (typeof player === 'undefined' || !player || typeof DB === 'undefined' || !DB.skills) return [];
    const seen = new Set();
    const list = [];
    const granted = Array.isArray(player.grantedSkills) ? player.grantedSkills : [];
    const raw = [...(Array.isArray(player.skills) ? player.skills : []), ...granted];
    const selAtk = document.getElementById('sel-atk-skill');
    const selAtk2 = document.getElementById('sel-atk-skill-2');
    const selAtk3 = document.getElementById('sel-atk-skill-3');
    const atkPref = selAtk ? selAtk.value : '';
    const atkPref2 = selAtk2 ? selAtk2.value : '';
    const atkPref3 = selAtk3 ? selAtk3.value : '';
    const gRankMap = (typeof SKILL_GRADE_ORDER !== 'undefined') ? SKILL_GRADE_ORDER : { '一般':1, '高級':2, '稀有':3, '英雄':4, '傳說':5, '神話':6, '唯一':7 };

    raw.forEach(id => {
      if (!id || seen.has(id)) return;
      const sk = DB.skills[id];
      if (!sk || sk.passive || sk.type === 'passive' || sk.procOnly) return;
      if (sk.reqEle && player.elfEle !== sk.reqEle) return;
      if (sk.reqEleAny && !player.elfEle) return;
      const isGranted = granted.includes(id);
      if (!isGranted && typeof skillReqLv === 'function') {
        const req = skillReqLv(sk, id);
        if (req === undefined || (player.lv || 1) < req) return;
      }
      seen.add(id);
      let prio = 30;
      if (id === atkPref) prio = 0;
      else if (id === atkPref2) prio = 1;
      else if (id === atkPref3) prio = 2;
      else if (sk.type === 'atk') prio = 5;
      else if (id === 'sk_abs_barrier') prio = 8;
      else if (sk.type === 'heal' || sk.type === 'convert') prio = 12;
      else if (sk.type === 'buff' || sk.type === 'summon') prio = 16;
      else if (sk.type === 'manual') prio = 24;
      const grade = (typeof getSkillDisplayGrade === 'function') ? getSkillDisplayGrade(id) : (sk.grade || '一般');
      const gRank = gRankMap[grade] || 1;
      const bTier = (typeof getSkillBookTier === 'function') ? getSkillBookTier(id, player.cls) : (sk.tier || 1);
      list.push({ id, sk, prio, grade, gRank, bTier });
    });
    list.sort((a, b) => (a.prio - b.prio) || (b.gRank - a.gRank) || (b.bTier - a.bTier));
    return list.slice(0, 28);
  }

  function _syncMobileSkillBar(force) {
    if (!document.body || !document.body.classList.contains('ui-mobile') || _mState.inTown) return;
    if (typeof player === 'undefined' || !player || typeof DB === 'undefined') return;

    // (1) 藥水快捷格
    const potBtn = document.getElementById('mob-qslot-pot');
    const potIt = _findQuickPotItem();
    if (potBtn) {
      const potCnt = potIt ? (potIt.cnt || 0) : 0;
      const potD = potIt ? DB.items[potIt.id] : null;
      const potIco = (potD && typeof getIconUrl === 'function') ? getIconUrl(potD) : '';
      potBtn.classList.toggle('is-dim', !potIt);
      const sigPot = (potIt ? potIt.id : '') + ':' + potCnt;
      if (force || potBtn.dataset.sig !== sigPot) {
        potBtn.dataset.sig = sigPot;
        const shortName = potD ? (potD.n || '藥水').replace(/體力恢復劑|藥水/g, '').slice(0, 4) || '藥水' : '無藥水';
        potBtn.innerHTML = `
          ${potIco ? `<img class="mob-qslot-ico" src="${potIco}" onerror="this.style.display='none';" alt="">` : '<span class="mob-qslot-emoji">🧪</span>'}
          <span class="mob-qslot-badge">${potCnt > 999 ? '999+' : potCnt}</span>
          <span class="mob-qslot-lbl">${shortName}</span>
        `;
      }
    }

    // (2) 變身快捷格
    const polyBtn = document.getElementById('mob-qslot-poly');
    const polyIt = _findQuickPolyItem();
    if (polyBtn) {
      const polyActive = !!(player.poly && (player.poly.t || 0) > 0);
      const polyCnt = polyIt ? (polyIt.cnt || 0) : 0;
      const polyD = polyIt ? DB.items[polyIt.id] : null;
      const polyIco = (polyD && typeof getIconUrl === 'function') ? getIconUrl(polyD) : '';
      const polyMin = polyActive ? Math.max(1, Math.ceil((player.poly.t || 0) / 600)) : 0;
      polyBtn.classList.toggle('is-buff-on', polyActive);
      polyBtn.classList.toggle('is-dim', !polyActive && !polyIt);
      const sigPoly = (polyActive ? (player.poly.n || 'on') + ':' + polyMin : 'off') + '|' + (polyIt ? polyIt.id : '') + ':' + polyCnt;
      if (force || polyBtn.dataset.sig !== sigPoly) {
        polyBtn.dataset.sig = sigPoly;
        const lbl = polyActive ? String(player.poly.n || '變身中').replace(/^【.*?】/, '').slice(0, 4) : (polyIt ? '變身' : '無變卷');
        const badge = polyActive ? `${polyMin}m` : String(polyCnt > 99 ? '99+' : polyCnt);
        polyBtn.innerHTML = `
          ${polyIco ? `<img class="mob-qslot-ico" src="${polyIco}" onerror="this.style.display='none';" alt="">` : '<span class="mob-qslot-emoji">🎭</span>'}
          <span class="mob-qslot-badge">${badge}</span>
          <span class="mob-qslot-lbl">${lbl}</span>
        `;
      }
    }

    // (3) 主動技能快捷列（結構只在技能清單變動時重繪；冷卻／增益狀態逐幀原地更新）
    const dock = document.getElementById('mob-qslot-skills');
    if (!dock) return;
    const skills = _getLearnedActiveSkills();
    const skillSig = skills.map(x => x.id).join(',');
    if (force || skillSig !== _mState.lastSkillBarSig) {
      _mState.lastSkillBarSig = skillSig;
      _mState.activeSkillIds = skills.map(x => x.id);
      if (!skills.length) {
        dock.innerHTML = `<button type="button" class="mob-qslot-empty" onclick="mobSetCharSub('skill');mobSetNav('char')">✨ 尚無主動技能 · 點此查看技能書</button>`;
        return;
      }
      const gradeColors = { '高級': '#4ade80', '稀有': '#60a5fa', '英雄': '#f87171', '傳說': '#c084fc', '神話': '#facc15', '唯一': '#fb923c' };
      dock.innerHTML = skills.map(({ id, sk, grade }) => {
        const ico = (typeof getIconUrl === 'function') ? getIconUrl(sk, true) : '';
        const gc = grade && gradeColors[grade] ? `border-color:${gradeColors[grade]};` : '';
        const shortN = (sk.n || id).replace(/：.*$/, '').slice(0, 4);
        const realCost = _calcSkillActualMpCost(sk);
        const mpTxt = realCost > 0 ? `${realCost}` : '';
        return `
          <button type="button" class="mob-qslot" data-qsk="${id}" style="${gc}" onclick="mobQuickCastSkill('${id}')" title="${sk.n}">
            ${ico ? `<img class="mob-qslot-ico" src="${ico}" onerror="this.style.display='none';" alt="">` : '<span class="mob-qslot-emoji">✨</span>'}
            <span class="mob-qslot-badge${mpTxt ? '' : ' hidden'}">${mpTxt}</span>
            <span class="mob-qslot-lbl">${shortN}</span>
            <span class="mob-qslot-cd hidden"></span>
          </button>
        `;
      }).join('');
    }

    // 執行已預約的快捷技能（攻擊／治癒冷卻歸零瞬間優先施放）
    _drainMobQueuedSkill();

    // 原地更新每個技能格的實際 MP 消耗、冷卻遮罩、預約狀態、Buff 綠框
    if (_mState.activeSkillIds.length) {
      const cds = player.cds || {};
      dock.querySelectorAll('.mob-qslot[data-qsk]').forEach(btn => {
        const id = btn.getAttribute('data-qsk');
        const sk = DB.skills[id];
        if (!sk) return;
        const realCost = _calcSkillActualMpCost(sk);
        const badgeEl = btn.querySelector('.mob-qslot-badge');
        if (badgeEl) {
          if (realCost > 0) {
            badgeEl.textContent = String(realCost);
            badgeEl.classList.remove('hidden');
          } else {
            badgeEl.classList.add('hidden');
          }
        }
        let cdTicks = 0;
        if (sk.type === 'manual') cdTicks = (player.manualCd && player.manualCd[id]) || 0;
        else if (sk.type === 'buff') cdTicks = (cds.buffSkillCds && cds.buffSkillCds[id]) || 0;
        else if (sk.type === 'heal') cdTicks = Math.max((cds.healSkillCds && cds.healSkillCds[id]) || 0, (cds.healSk || 0) > 6 ? (cds.healSk || 0) : 0);
        else if (sk.type === 'atk' && typeof getSkillCdLeft === 'function') cdTicks = getSkillCdLeft(player, id);
        const buffOn = !!(player.buffs && (player.buffs[id] || 0) > 0);
        const isQueued = (_mState.queuedSkillId === id);
        const noMp = !!(realCost > 0 && (player.mp || 0) < realCost);
        btn.classList.toggle('is-buff-on', buffOn && !isQueued);
        btn.classList.toggle('is-queued', isQueued);
        btn.classList.toggle('is-no-mp', noMp && cdTicks <= 0);
        btn.classList.remove('is-dim');
        const cdEl = btn.querySelector('.mob-qslot-cd');
        if (cdEl) {
          if (isQueued) {
            cdEl.textContent = '預約';
            cdEl.classList.remove('hidden');
          } else if (cdTicks > 0) {
            cdEl.textContent = (cdTicks / 10).toFixed(cdTicks >= 100 ? 0 : 1) + 's';
            cdEl.classList.remove('hidden');
          } else {
            cdEl.textContent = '';
            cdEl.classList.add('hidden');
          }
        }
      });
    }
  }

  // ---------- 6. 在登入主選單與設定頁注入「📱/🖥️ UI 模式切換鈕」 ----------
  function _injectModeSwitchButtons() {
    const mainMenu = document.getElementById('main-menu');
    if (mainMenu && !document.getElementById('btn-login-ui-mode')) {
      const btn = document.createElement('button');
      btn.id = 'btn-login-ui-mode';
      btn.type = 'button';
      btn.className = 'btn text-base w-72 py-2.5 bg-cyan-900 hover:bg-cyan-800 border-cyan-500';
      btn.onclick = mobToggleUiMode;
      mainMenu.appendChild(btn);
    }
    const autoTab = document.getElementById('tab-automation');
    const topRow = autoTab && autoTab.querySelector('.flex.flex-wrap');
    if (topRow && !document.getElementById('btn-set-ui-mode')) {
      const btn = document.createElement('button');
      btn.id = 'btn-set-ui-mode';
      btn.type = 'button';
      btn.className = 'ui-mode-pill-btn';
      btn.onclick = mobToggleUiMode;
      topRow.appendChild(btn);
    }
    _refreshModeButtons();
  }

  // ---------- 7. 安全掛鉤（v4.63.3 P-1 + N-6：廢除繞過合併閘的外層 updateUI/renderMobs/applyAreaBackground 包裝，改走單一渲染後出口） ----------
  let _lastMobSyncedMapKey = '';
  function _mobRenderSuppressed() {
    if (!document.body || !document.body.classList.contains('ui-mobile')) return true;
    if (typeof state !== 'undefined' && state && state.ff) return true;
    if (typeof catchupActive === 'function' && catchupActive()) return true;
    if (typeof isAfkDimmed === 'function' && isAfkDimmed()) return true;
    return false;
  }

  function _onMobilePostUpdateUI() {
    if (_mobRenderSuppressed()) return;
    try {
      _syncMobileHud();
      const mk = (typeof mapState !== 'undefined' && mapState && mapState.current) ? String(mapState.current) : '';
      if (mk !== _lastMobSyncedMapKey) {
        _lastMobSyncedMapKey = mk;
        _syncMobileNpcGrid(false);
        _syncMobileBattleStage();
        _syncMobileSkillBar(false);
      } else if (_mState.inTown) {
        _syncMobileNpcGrid(false);
      }
    } catch (e) {}
  }

  function _onMobilePostRenderMobs() {
    if (_mobRenderSuppressed()) return;
    try { _syncMobileBattleStage(); } catch (e) {}
  }

  function _onMobileMapBgApplied(curMap) {
    if (_mobRenderSuppressed()) return;
    const mk = String(curMap || '');
    if (mk === _lastMobSyncedMapKey) return;
    _lastMobSyncedMapKey = mk;
    try {
      _syncMobileNpcGrid(false);
      _syncMobileBattleStage();
      _syncMobileSkillBar(false);
    } catch (e) {}
  }

  function _hookGameApis() {
    window._onMobilePostUpdateUI = _onMobilePostUpdateUI;
    window._onMobilePostRenderMobs = _onMobilePostRenderMobs;
    window._onMobileMapBgApplied = _onMobileMapBgApplied;

    if (typeof window.renderTownNPCMap === 'function' && !window.renderTownNPCMap._mobWrapped) {
      const orig = window.renderTownNPCMap;
      window.renderTownNPCMap = function () {
        const res = orig.apply(this, arguments);
        if (!_mobRenderSuppressed()) {
          try { _syncMobileNpcGrid(true); } catch (e) {}
        }
        return res;
      };
      window.renderTownNPCMap._mobWrapped = true;
    }
    if (typeof window.changeMap === 'function' && !window.changeMap._mobWrapped) {
      const orig = window.changeMap;
      window.changeMap = function () {
        const res = orig.apply(this, arguments);
        if (!_mobRenderSuppressed()) {
          try {
            _lastMobSyncedMapKey = (typeof mapState !== 'undefined' && mapState && mapState.current) ? String(mapState.current) : '';
            _syncMobileNpcGrid(true);
            _syncMobileMapList(true);
            _syncMobileBattleStage();
            _syncMobileSkillBar(true);
          } catch (e) {}
        }
        return res;
      };
      window.changeMap._mobWrapped = true;
    }
    ['startGame', 'loadGame'].forEach(fnName => {
      if (typeof window[fnName] === 'function' && !window[fnName]._mobWrapped) {
        const orig = window[fnName];
        window[fnName] = function () {
          const res = orig.apply(this, arguments);
          try {
            _lastMobSyncedMapKey = '';
            mobApplyUiMode();
            if (window.XmasGiftEvent && typeof window.XmasGiftEvent.renderBanner === 'function') {
              window.XmasGiftEvent.renderBanner();
              setTimeout(() => { try { window.XmasGiftEvent.renderBanner(); } catch (e) {} }, 250);
            }
            if (window.NewYearGiftEvent && typeof window.NewYearGiftEvent.renderBanner === 'function') {
              window.NewYearGiftEvent.renderBanner();
              setTimeout(() => { try { window.NewYearGiftEvent.renderBanner(); } catch (e) {} }, 250);
            }
          } catch (e) {}
          return res;
        };
        window[fnName]._mobWrapped = true;
      }
    });
  }

  // 匯出全域 API
  window.mobGetUiPref = mobGetUiPref;
  window.mobSetUiMode = mobSetUiMode;
  window.mobToggleUiMode = mobToggleUiMode;
  window.mobApplyUiMode = mobApplyUiMode;
  window.mobTogglePowerSave = mobTogglePowerSave;
  window.mobEnterAfkDim = mobEnterAfkDim;
  window.mobExitAfkDim = mobExitAfkDim;
  _startAfkDimWatcher();
  window.mobToggleBagView = mobToggleBagView;
  window.mobToggleStage = mobToggleStage;
  window.mobToggleLogFilters = mobToggleLogFilters;
  window.mobQuickDrinkPot = mobQuickDrinkPot;
  window.mobQuickPoly = mobQuickPoly;
  window.mobOpenMorphPreview = mobOpenMorphPreview;
  window.mobQuickCastSkill = mobQuickCastSkill;
  window.mobSetNav = mobSetNav;
  window.mobSetBattleSub = mobSetBattleSub;
  window.mobSetBagSub = mobSetBagSub;
  window.mobSetCharSub = mobSetCharSub;
  window.mobSetMoreSub = mobSetMoreSub;
  window.mobSetNpcCat = mobSetNpcCat;
  window.mobChooseMapCat = mobChooseMapCat;
  window.mobQuickLeaveTown = mobQuickLeaveTown;

  // ---------- 🛡️ v4.41 S4：手機返回鍵／iOS 側滑防誤退 PWA 攔截 ----------
  let _backGuardWired = false;
  function _armMobileBackGuard(tag) {
    try {
      if (!window.history || typeof window.history.pushState !== 'function') return;
      if (window.history.state && window.history.state._mythBackGuard === tag) return;
      window.history.pushState({ _mythBackGuard: tag }, '');
    } catch (e) {}
  }
  function _setupMobileBackNavGuard() {
    if (_backGuardWired || typeof window === 'undefined') return;
    _backGuardWired = true;
    ['openLoadSelect', 'loadCreateSelected', 'loadGame'].forEach(fnName => {
      if (typeof window[fnName] === 'function' && !window[fnName]._mobBackWrapped) {
        const orig = window[fnName];
        window[fnName] = function () {
          const res = orig.apply(this, arguments);
          _armMobileBackGuard(fnName);
          return res;
        };
        window[fnName]._mobBackWrapped = true;
      }
    });
    window.addEventListener('popstate', () => {
      // 1. 優先關閉開啟中的彈窗
      const baM = document.getElementById('boss-avoid-modal');
      if (baM && !baM.classList.contains('hidden')) {
        if (typeof window.closeBossAvoidModal === 'function') window.closeBossAvoidModal();
        else baM.classList.add('hidden');
        _armMobileBackGuard('game'); return;
      }
      const bkM = document.getElementById('full-backup-modal');
      if (bkM && !bkM.classList.contains('hidden')) {
        if (typeof window.closeFullBackupModal === 'function') window.closeFullBackupModal();
        else bkM.classList.add('hidden');
        _armMobileBackGuard('overlay'); return;
      }
      const iosM = document.getElementById('ios-install-modal');
      if (iosM && !iosM.classList.contains('hidden')) { iosM.classList.add('hidden'); _armMobileBackGuard('overlay'); return; }
      const itemM = document.getElementById('item-modal');
      if (itemM && !itemM.classList.contains('hidden')) {
        if (typeof window.closeModal === 'function') window.closeModal();
        else itemM.classList.add('hidden');
        _armMobileBackGuard('game'); return;
      }
      const polyM = document.getElementById('poly-modal');
      if (polyM && !polyM.classList.contains('hidden')) {
        if (typeof window.closePolyModal === 'function') window.closePolyModal();
        else polyM.classList.add('hidden');
        _armMobileBackGuard('game'); return;
      }
      const osirisM = document.getElementById('osiris-box-modal');
      if (osirisM && !osirisM.classList.contains('hidden')) { osirisM.classList.add('hidden'); _armMobileBackGuard('game'); return; }
      const whW = document.getElementById('warehouse-window');
      if (whW && !whW.classList.contains('hidden')) {
        if (typeof window.closeWarehouseWindow === 'function') window.closeWarehouseWindow();
        else whW.classList.add('hidden');
        _armMobileBackGuard('game'); return;
      }
      const townBox = document.getElementById('town-interaction-container');
      if (townBox && !townBox.classList.contains('hidden')) {
        if (typeof window.closeNpcInteraction === 'function') window.closeNpcInteraction();
        else townBox.classList.add('hidden');
        _armMobileBackGuard('game'); return;
      }
      // 2. 登入流程：創角頁 → 選角頁 → 首頁主選單（避免直接跳出網站／關閉 PWA）
      const gs = document.getElementById('game-screen');
      const inGame = !!(gs && !gs.classList.contains('hidden'));
      if (!inGame) {
        const createP = document.getElementById('creation-panel');
        if (createP && !createP.classList.contains('hidden')) {
          if (typeof window.openLoadSelect === 'function') window.openLoadSelect();
          else { createP.classList.add('hidden'); const mm = document.getElementById('main-menu'); if (mm) mm.classList.remove('hidden'); }
          return;
        }
        const loadP = document.getElementById('load-select-panel');
        if (loadP && !loadP.classList.contains('hidden')) {
          if (typeof window.loadBackToMenu === 'function') window.loadBackToMenu();
          else { loadP.classList.add('hidden'); const mm = document.getElementById('main-menu'); if (mm) mm.classList.remove('hidden'); }
          return;
        }
        return;
      }
      // 3. 遊戲內：先切回「⚔️ 戰況」，並重新佈防避免誤退 PWA
      if (document.body && document.body.classList.contains('ui-mobile') && _mState.nav !== 'battle') {
        mobSetNav('battle');
        _armMobileBackGuard('game');
      } else if (document.body && document.body.classList.contains('ui-mobile')) {
        _armMobileBackGuard('game');
      }
    });
  }

  window.mobToggleHardSkinTip = function (ev) {
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    const old = document.getElementById('mob-hs-tip-modal');
    if (old) { old.remove(); return; }
    let t = null;
    if (typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs)) {
      const cand = mapState.mobs[mapState.targetIdx];
      if (cand && !cand._dead && (cand.curHp || 0) > 0) t = cand;
      else t = mapState.mobs.find(m => m && !m._dead && (m.curHp || 0) > 0) || null;
    }
    if (!t || typeof getMobHardSkinView !== 'function' || typeof buildHardSkinTooltipText !== 'function') return;
    const v = getMobHardSkinView(t);
    if (!v) return;
    const lines = buildHardSkinTooltipText(t).split('\n').map(l => `<div>${l}</div>`).join('');
    const modal = document.createElement('div');
    modal.id = 'mob-hs-tip-modal';
    modal.onclick = () => modal.remove();
    modal.innerHTML = `<div class="mob-hs-tip-card" style="--hs-b:${v.meta.border};" onclick="event.stopPropagation()">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(148,163,184,0.28);">
        <span style="display:inline-flex;align-items:center;gap:6px;font-weight:900;font-size:14px;color:${v.meta.text};">${hardSkinIconSVG(v.meta, 16, v.stacks > 0)} ${t.n || '目標'}</span>
        <button type="button" onclick="document.getElementById('mob-hs-tip-modal').remove()" style="min-height:32px;min-width:32px;border-radius:6px;background:#1e293b;color:#cbd5e1;border:1px solid #475569;font-weight:800;">✕</button>
      </div>
      ${lines}
    </div>`;
    document.body.appendChild(modal);
  };

  function _bootMobileUi() {
    _injectModeSwitchButtons();
    _hookGameApis();
    _setupMobileBackNavGuard();
    if (!_mState.potChangeWired && typeof document !== 'undefined') {
      _mState.potChangeWired = true;
      document.addEventListener('change', (ev) => {
        if (ev && ev.target && ev.target.id === 'set-pot') _syncMobileSkillBar(true);
      });
    }
    mobApplyUiMode();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', () => {
      // 🛡️ 僅於自動模式且「是否為手機版型」實際改變時重套，避免 Android 軟鍵盤或網址列縮放高度誤觸發重繪
      if (mobGetUiPref() !== 'auto') return;
      const curMob = !!(document.body && document.body.classList.contains('ui-mobile'));
      if (!_mState.modeInitialized || mobShouldUseMobile() !== curMob) mobApplyUiMode();
    });
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bootMobileUi);
      else _bootMobileUi();
      window.addEventListener('load', () => { _hookGameApis(); mobApplyUiMode(); });
    }
  }
})();
