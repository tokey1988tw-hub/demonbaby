/* =========================================================================
   放置天堂：神話開端 — 2027 新年限定黑市禮物箱系統 (v4.65.26)
   - 活動期間：2027/01/01 00:00:00 ～ 2027/01/03 23:59:59（本機時間）
   - 全帳號單次鎖定（localStorage: myth_event_newyear_2027_gift_v1，自動納入 FullBackup）
   - 未領取期間常駐「黑市出現新年禮物」可點擊廣播橫幅，點選直達潘朵拉黑市
   - 黑市置頂獨立「0 元新年禮物」專屬卡片（不佔輪換槽），領取後全帳號立即隱藏
   - 道具欄「新年禮物盒子」開啟必定獲得【傳說】職業技能自選箱 (item_r_skillbox_legend)
   ========================================================================= */
(function (global) {
  if (!global || global.NewYearGiftEvent) return;

  const STORAGE_KEY = 'myth_event_newyear_2027_gift_v1';
  const BOX_ITEM_ID = 'item_newyear_2027_gift_box';
  const REWARD_ITEM_ID = 'item_r_skillbox_legend';
  const EVENT_YEAR = 2027;
  const EVENT_MONTH = 1;
  const EVENT_START_DAY = 1;
  const EVENT_END_DAY = 3;

  // 一、註冊「新年禮物盒子」道具定義（不可販賣、不可自動販賣、不進黑市隨機池與收購單）
  function registerNewYearGiftItem() {
    if (typeof DB === 'undefined' || !DB || !DB.items) return;
    if (!DB.items[BOX_ITEM_ID]) {
      DB.items[BOX_ITEM_ID] = {
        type: 'misc',
        eff: 'newyear_gift_box',
        n: '新年禮物盒子',
        c: 'text-amber-300',
        p: 0,
        gachaWeight: 0,
        noSell: true,
        noJunk: true,
        eventLimited: true,
        img: 'assets/icons/items/新年禮物盒子.png',
        d: '【2027 新年限定】1/1～1/3 潘朵拉黑市 0 元免費領取。在道具欄點擊開啟，必定獲得「【傳說】職業技能自選箱」×1（全帳號僅限領取與開啟一次）。'
      };
    }
  }

  function _getNow() {
    if (global.__NEWYEAR_TEST_NOW__) {
      const d = global.__NEWYEAR_TEST_NOW__ instanceof Date
        ? global.__NEWYEAR_TEST_NOW__
        : new Date(global.__NEWYEAR_TEST_NOW__);
      if (!isNaN(d.getTime())) return d;
    }
    return new Date();
  }

  function isEventActive() {
    const now = _getNow();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    return y === EVENT_YEAR && m === EVENT_MONTH && d >= EVENT_START_DAY && d <= EVENT_END_DAY;
  }

  function getState() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { version: 1, claimedAt: null, claimedBy: null, openedAt: null, openedBy: null };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return { version: 1, claimedAt: null, claimedBy: null, openedAt: null, openedBy: null };
      }
      return {
        version: 1,
        claimedAt: parsed.claimedAt || null,
        claimedBy: parsed.claimedBy || null,
        openedAt: parsed.openedAt || null,
        openedBy: parsed.openedBy || null
      };
    } catch (e) {
      return { version: 1, claimedAt: null, claimedBy: null, openedAt: null, openedBy: null };
    }
  }

  function setState(patch) {
    try {
      if (!global.localStorage) return null;
      const cur = getState();
      const next = Object.assign({}, cur, patch || {}, { version: 1 });
      const raw = JSON.stringify(next);
      global.localStorage.setItem(STORAGE_KEY, raw);
      const verifyRaw = global.localStorage.getItem(STORAGE_KEY);
      if (!verifyRaw) return null;
      const verified = JSON.parse(verifyRaw);
      if (!verified || typeof verified !== 'object') return null;
      return verified;
    } catch (e) {
      return null;
    }
  }

  function isClaimed() {
    const st = getState();
    return !!(st.claimedAt || st.openedAt);
  }

  function isOpened() {
    const st = getState();
    return !!st.openedAt;
  }

  function isInGame() {
    try {
      const gs = document.getElementById('game-screen');
      if (!gs || gs.classList.contains('hidden')) return false;
      if (typeof player === 'undefined' || !player || !player.cls) return false;
      return true;
    } catch (e) {
      return false;
    }
  }

  function shouldShowOffer() {
    return isEventActive() && !isClaimed();
  }

  function _getPlayerLabel() {
    try {
      if (typeof player !== 'undefined' && player) {
        return String(player.name || player.cls || '冒險者').trim() || '冒險者';
      }
    } catch (e) {}
    return '冒險者';
  }

  // 二、常駐「黑市出現新年禮物」可點擊廣播橫幅
  function _ensureStyles() {
    if (document.getElementById('newyear-gift-styles')) return;
    const style = document.createElement('style');
    style.id = 'newyear-gift-styles';
    style.textContent = `
      #newyear-gift-banner {
        position: fixed;
        left: 50%;
        transform: translateX(-50%);
        z-index: 45;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 6px 16px;
        border-radius: 9999px;
        background: linear-gradient(90deg, rgba(127, 29, 29, 0.96) 0%, rgba(180, 83, 9, 0.96) 50%, rgba(127, 29, 29, 0.96) 100%);
        border: 2px solid #fde047;
        color: #fef9c3;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.02em;
        box-shadow: 0 0 18px rgba(251, 191, 36, 0.6), 0 4px 12px rgba(0, 0, 0, 0.55);
        cursor: pointer;
        pointer-events: auto;
        max-width: min(94vw, 520px);
        text-align: center;
        line-height: 1.3;
        transition: transform 0.15s ease, filter 0.15s ease;
        animation: newyearBannerPulse 2.2s ease-in-out infinite;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }
      #newyear-gift-banner:hover {
        filter: brightness(1.12);
        transform: translateX(-50%) scale(1.02);
      }
      #newyear-gift-banner:active {
        transform: translateX(-50%) scale(0.98);
      }
      body.ui-mobile #newyear-gift-banner {
        font-size: 12px;
        padding: 5px 12px;
        max-width: calc(100vw - 16px);
        white-space: normal;
        overflow: visible;
      }
      @keyframes newyearBannerPulse {
        0%, 100% { box-shadow: 0 0 14px rgba(251, 191, 36, 0.45), 0 4px 12px rgba(0, 0, 0, 0.55); }
        50% { box-shadow: 0 0 26px rgba(253, 224, 71, 0.9), 0 4px 16px rgba(185, 28, 28, 0.55); }
      }
      .newyear-shop-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 14px;
        margin-bottom: 10px;
        border-radius: 10px;
        background: linear-gradient(135deg, rgba(127, 29, 29, 0.92) 0%, rgba(146, 64, 14, 0.9) 100%);
        border: 2px solid #facc15;
        box-shadow: 0 0 16px rgba(250, 204, 21, 0.32);
        color: #f8fafc;
      }
      .newyear-shop-icon {
        width: 48px;
        height: 48px;
        flex: 0 0 48px;
        border-radius: 8px;
        background: rgba(15, 23, 42, 0.68);
        border: 1px solid rgba(253, 224, 71, 0.72);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 4px;
      }
      .newyear-shop-icon img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .newyear-shop-info {
        flex: 1;
        min-width: 0;
      }
      .newyear-shop-title {
        font-size: 14px;
        font-weight: 800;
        color: #fef08a;
        line-height: 1.25;
      }
      .newyear-shop-desc {
        font-size: 12px;
        color: #f1f5f9;
        margin-top: 3px;
        line-height: 1.35;
      }
      .newyear-shop-action {
        flex: 0 0 auto;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 4px;
      }
      .newyear-shop-price {
        font-size: 14px;
        font-weight: 900;
        color: #4ade80;
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
      }
      .newyear-shop-btn {
        padding: 7px 14px;
        min-height: 40px;
        border-radius: 8px;
        border: 1px solid #fef08a;
        background: linear-gradient(180deg, #facc15 0%, #eab308 100%);
        color: #1c1917;
        font-size: 13px;
        font-weight: 900;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
      }
      .newyear-shop-btn:hover {
        filter: brightness(1.08);
      }
      body.ui-mobile .newyear-shop-card {
        padding: 10px;
        gap: 10px;
      }
      body.ui-mobile .newyear-shop-icon {
        width: 44px;
        height: 44px;
        flex: 0 0 44px;
      }
      body.ui-mobile .newyear-shop-title {
        font-size: 13px;
      }
      body.ui-mobile .newyear-shop-desc {
        font-size: 11px;
      }
      body.ui-mobile .newyear-shop-btn {
        padding: 7px 10px;
        font-size: 12px;
      }
      #newyear-open-modal {
        position: fixed;
        inset: 0;
        z-index: 10200;
        background: rgba(2, 6, 23, 0.78);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .newyear-modal-card {
        width: min(400px, 94vw);
        border-radius: 16px;
        background: linear-gradient(160deg, #450a0a 0%, #0f172a 55%, #78350f 100%);
        border: 2px solid #facc15;
        box-shadow: 0 0 32px rgba(250, 204, 21, 0.38), 0 18px 48px rgba(0, 0, 0, 0.8);
        padding: 22px 20px;
        text-align: center;
        color: #f8fafc;
      }
      .newyear-modal-reward {
        margin: 14px auto;
        padding: 12px;
        border-radius: 12px;
        background: rgba(15, 23, 42, 0.78);
        border: 1px solid rgba(251, 191, 36, 0.75);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
      }
      .newyear-modal-reward img {
        width: 42px;
        height: 42px;
        object-fit: contain;
      }
      .newyear-modal-close {
        margin-top: 8px;
        min-height: 40px;
        padding: 9px 26px;
        border-radius: 10px;
        border: 1px solid #fef08a;
        background: linear-gradient(180deg, #facc15 0%, #ca8a04 100%);
        color: #1c1917;
        font-size: 14px;
        font-weight: 900;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  function _escAttr(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  let _bannerRaf = 0;
  let _storyTarget = null;
  const _storyRO = (typeof ResizeObserver === 'function')
    ? new ResizeObserver(function () { _scheduleRenderBanner(); })
    : null;

  function _watchStoryBar() {
    if (!_storyRO) return;
    const el = document.getElementById('story-tracker-bar');
    if (el === _storyTarget) return;
    _storyRO.disconnect();
    _storyTarget = el;
    if (el) _storyRO.observe(el);
  }

  function _scheduleRenderBanner() {
    if (_bannerRaf) return;
    const raf = (typeof requestAnimationFrame === 'function')
      ? requestAnimationFrame
      : function (fn) { return setTimeout(fn, 16); };
    _bannerRaf = raf(function () {
      _bannerRaf = 0;
      renderBanner();
    });
  }

  function _isElVisible(el) {
    if (!el || typeof el.getClientRects !== 'function') return false;
    if (el.getClientRects().length === 0) return false;
    const cs = global.getComputedStyle ? global.getComputedStyle(el) : null;
    return !cs || (cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0);
  }

  function _computeBannerTopPx() {
    let topPx = 6;
    try {
      const isMob = !!(document.body && document.body.classList.contains('ui-mobile'));
      if (isMob) {
        const topHud = document.getElementById('mobile-top-hud') || document.getElementById('mobile-vitals');
        if (_isElVisible(topHud)) {
          const r = topHud.getBoundingClientRect();
          if (r.height > 0 && r.bottom > 0) {
            topPx = Math.max(topPx, Math.ceil(r.bottom) + 8);
          }
        }
        ['mobile-battle-subbar', 'mobile-sub-bar'].forEach(function (id) {
          const bar = document.getElementById(id);
          if (_isElVisible(bar)) {
            const sr = bar.getBoundingClientRect();
            if (sr.height > 0 && sr.bottom > 0 && sr.top < 260) {
              topPx = Math.max(topPx, Math.ceil(sr.bottom) + 8);
            }
          }
        });
      }
      const storyBar = document.getElementById('story-tracker-bar');
      if (_isElVisible(storyBar)) {
        const sr = storyBar.getBoundingClientRect();
        if (sr.height > 0 && sr.bottom > 0 && sr.top < 260) {
          topPx = Math.max(topPx, Math.ceil(sr.bottom) + 8);
        }
      }
      const panBanner = document.getElementById('pandora-banner');
      if (_isElVisible(panBanner)) {
        const pr = panBanner.getBoundingClientRect();
        if (pr.height > 0 && pr.bottom > 0) {
          topPx = Math.max(topPx, Math.ceil(pr.bottom) + 8);
        }
      }
      const xmasBanner = document.getElementById('xmas-gift-banner');
      if (_isElVisible(xmasBanner)) {
        const xr = xmasBanner.getBoundingClientRect();
        if (xr.height > 0 && xr.bottom > 0) {
          topPx = Math.max(topPx, Math.ceil(xr.bottom) + 8);
        }
      }
    } catch (e) {}
    return topPx;
  }

  function renderBanner() {
    try {
      _watchStoryBar();
      const el = document.getElementById('newyear-gift-banner');
      if (!shouldShowOffer() || !isInGame()) {
        if (el) el.remove();
        return;
      }
      _ensureStyles();
      let banner = el;
      if (!banner) {
        banner = document.createElement('button');
        banner.type = 'button';
        banner.id = 'newyear-gift-banner';
        banner.setAttribute('aria-label', '黑市出現新年禮物，點擊前往黑市免費領取');
        banner.innerHTML = '<span>🎆</span><span>黑市出現新年禮物！點此領取</span><span>🎁</span>';
        banner.addEventListener('click', function () {
          goToMarket();
        });
        document.body.appendChild(banner);
      }
      banner.style.top = _computeBannerTopPx() + 'px';
    } catch (e) {}
  }

  function goToMarket() {
    try {
      if (typeof openPandoraShortcut === 'function') {
        openPandoraShortcut();
      }
      if (typeof pandoraMobSetTab === 'function' && document.body && document.body.classList.contains('ui-mobile')) {
        pandoraMobSetTab('shop');
      }
      setTimeout(function () {
        const card = document.getElementById('newyear-gift-shop-card');
        if (card && typeof card.scrollIntoView === 'function') {
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 60);
    } catch (e) {}
  }

  // 三、潘朵拉黑市 0 元新年禮物置頂卡片 HTML
  function getMarketCardHTML() {
    if (!shouldShowOffer()) return '';
    registerNewYearGiftItem();
    _ensureStyles();
    const d = (typeof DB !== 'undefined' && DB.items) ? DB.items[BOX_ITEM_ID] : null;
    const iconUrl = (d && typeof getIconUrl === 'function')
      ? getIconUrl(d)
      : 'assets/icons/items/新年禮物盒子.png';
    const safeIconUrl = _escAttr(iconUrl || 'assets/icons/items/新年禮物盒子.png');
    return `
      <div id="newyear-gift-shop-card" class="newyear-shop-card">
        <div class="newyear-shop-icon">
          <img src="${safeIconUrl}" onerror="this.onerror=null;this.src='assets/icons/items/聖誕禮物盒子.png';" alt="新年禮物盒子">
        </div>
        <div class="newyear-shop-info">
          <div class="newyear-shop-title">🎆 黑市出現新年禮物：新年禮物盒子</div>
          <div class="newyear-shop-desc">1/1～1/3 2027 新年限定・開啟必定獲得 <b class="text-amber-300">【傳說】職業技能自選箱</b>（每帳號限領 1 次）</div>
        </div>
        <div class="newyear-shop-action">
          <div class="newyear-shop-price">0 金幣</div>
          <button type="button" class="newyear-shop-btn" onclick="this.disabled=true;if(!NewYearGiftEvent.claimFromMarket())this.disabled=false;">🎁 免費購買</button>
        </div>
      </div>
    `;
  }

  let _claimPending = false;

  // 四、黑市 0 元購買邏輯（含連點防抖與跨分頁防刷）
  function claimFromMarket() {
    if (_claimPending) return false;
    _claimPending = true;
    try {
      registerNewYearGiftItem();
      if (!isEventActive()) {
        if (typeof logSys === 'function') logSys('<span class="text-amber-300">🎆 2027 新年禮物領取活動（1/1～1/3）已結束或尚未開始。</span>');
        refreshAllUI();
        return false;
      }
      if (isClaimed()) {
        if (typeof logSys === 'function') logSys('<span class="text-amber-300">⛔ 此帳號已領取過 2027 新年禮物，無法重複購買。</span>');
        refreshAllUI();
        return false;
      }
      if (typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return false;

      const nowTs = Date.now();
      const who = _getPlayerLabel();
      const claimToken = nowTs + '_' + Math.random().toString(36).slice(2, 8);
      const written = setState({ claimedAt: nowTs, claimedBy: who, claimToken: claimToken });
      if (!written || written.claimedAt !== nowTs || written.claimToken !== claimToken) {
        if (typeof logSys === 'function') logSys('<span class="text-rose-300">領取狀態寫入失敗或已由其他分頁領取，本次未重複發放。</span>');
        refreshAllUI();
        return false;
      }

      if (typeof gainItem === 'function') {
        gainItem(BOX_ITEM_ID, 1);
      } else {
        player.inv.push({ uid: 'ny2027_' + nowTs, id: BOX_ITEM_ID, cnt: 1 });
      }

      if (typeof logSys === 'function') {
        logSys('<span class="text-yellow-300 font-bold">🎆 新年快樂！</span>你以 <span class="text-emerald-300 font-bold">0 金幣</span> 在潘朵拉黑市購得 <span class="text-amber-300 font-bold">新年禮物盒子</span> ×1！請至道具欄點擊開啟，必定獲得 <span class="text-amber-300 font-bold">【傳說】職業技能自選箱</span>。');
      }

      refreshAllUI();
      try { if (typeof renderTabs === 'function') renderTabs(); } catch (e) {}
      try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
      try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
      return true;
    } finally {
      _claimPending = false;
    }
  }

  // 五、道具欄開啟「新年禮物盒子」→ 必定獲得【傳說】職業技能自選箱
  function _showOpenModal(rewardItem) {
    _ensureStyles();
    const old = document.getElementById('newyear-open-modal');
    if (old) old.remove();
    const iconUrl = (rewardItem && typeof getIconUrl === 'function')
      ? getIconUrl(rewardItem)
      : 'assets/icons/items/侵蝕的裂痕箱.png';
    const rewardName = (rewardItem && rewardItem.n) ? rewardItem.n : '【傳說】職業技能自選箱';

    const overlay = document.createElement('div');
    overlay.id = 'newyear-open-modal';
    overlay.innerHTML = `
      <div class="newyear-modal-card" role="dialog" aria-modal="true">
        <div style="font-size:26px;line-height:1;">🎆✨🎁✨🎆</div>
        <h3 style="margin:10px 0 4px;font-size:19px;font-weight:900;color:#fef08a;">2027 新年快樂！禮物已開啟</h3>
        <p style="font-size:12.5px;color:#cbd5e1;margin:0;">你打開了「新年禮物盒子」，必定獲得：</p>
        <div class="newyear-modal-reward">
          <img src="${iconUrl}" onerror="this.src='https://placehold.co/42x42/1e293b/ffffff?text=?';" alt="">
          <div style="text-align:left;">
            <div class="text-amber-300 font-bold" style="font-size:15px;">${rewardName} ×1</div>
            <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">已放入道具欄，點擊即可任選 1 本傳說階級職業技能書</div>
          </div>
        </div>
        <button type="button" class="newyear-modal-close" id="newyear-modal-ok">收下禮物</button>
      </div>
    `;
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
    const okBtn = document.getElementById('newyear-modal-ok');
    if (okBtn) okBtn.addEventListener('click', function () { overlay.remove(); });
  }

  function openBox(item) {
    registerNewYearGiftItem();
    if (!item || typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return false;

    const liveIdx = player.inv.findIndex(function (i) { return i && i.uid === item.uid && i.id === BOX_ITEM_ID; });
    if (liveIdx < 0 || (player.inv[liveIdx].cnt || 0) <= 0) return false;

    if (!isClaimed()) {
      if (typeof logSys === 'function') {
        logSys('<span class="text-amber-300">⛔ 尚未透過黑市領取 2027 新年禮物，無法開啟。</span>');
      }
      return false;
    }
    if (isOpened()) {
      if (typeof logSys === 'function') {
        logSys('<span class="text-amber-300">⛔ 此帳號已開啟過 2027 新年禮物盒子，每名玩家僅限開啟一次。</span>');
      }
      refreshAllUI();
      return false;
    }

    const rewardDef = (typeof DB !== 'undefined' && DB.items) ? DB.items[REWARD_ITEM_ID] : null;
    if (!rewardDef) {
      if (typeof logSys === 'function') {
        logSys('<span class="text-rose-400">開啟失敗：找不到【傳說】職業技能自選箱定義，請重新整理頁面後再試。</span>');
      }
      return false;
    }

    const nowTs = Date.now();
    const who = _getPlayerLabel();
    const cur = getState();
    const openWritten = setState({
      claimedAt: cur.claimedAt || nowTs,
      claimedBy: cur.claimedBy || who,
      openedAt: nowTs,
      openedBy: who,
      claimVerified: !!(cur.claimedAt)
    });
    if (!openWritten || openWritten.openedAt !== nowTs) {
      if (typeof logSys === 'function') {
        logSys('<span class="text-rose-300">開啟狀態寫入失敗，請確認瀏覽器未阻擋 localStorage。</span>');
      }
      return false;
    }

    const liveItem = player.inv[liveIdx];
    liveItem.cnt = (liveItem.cnt || 1) - 1;
    if (liveItem.cnt <= 0) {
      player.inv = player.inv.filter(function (i) { return i && i.uid !== item.uid; });
    }

    if (typeof gainItem === 'function') {
      gainItem(REWARD_ITEM_ID, 1);
    }

    if (typeof logSys === 'function') {
      logSys('<span class="text-yellow-300 font-bold">🎁 開啟新年禮物盒子！</span>獲得 <span class="text-amber-300 font-bold">' + rewardDef.n + '</span> ×1！');
    }

    try {
      const im = document.getElementById('item-modal');
      if (im && !im.classList.contains('hidden') && typeof closeModal === 'function') closeModal();
    } catch (e) {}

    _showOpenModal(rewardDef);
    refreshAllUI();
    try { if (typeof renderTabs === 'function') renderTabs(); } catch (e) {}
    try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
    try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
    return true;
  }

  function refreshAllUI() {
    renderBanner();
    try {
      const content = document.getElementById('interaction-content');
      if (content && content.querySelector('#pandora-msg') && typeof pandoraRenderMarket === 'function') {
        pandoraRenderMarket(content);
      }
    } catch (e) {}
  }

  // 六、自動初始化：註冊道具、監聽遊戲進出與多分頁同步、跨日自動更新
  function init() {
    registerNewYearGiftItem();
    renderBanner();

    global.addEventListener('storage', function (ev) {
      if (ev && ev.key === STORAGE_KEY) {
        refreshAllUI();
      }
    });

    const bindObserver = function () {
      const gs = document.getElementById('game-screen');
      if (gs && typeof MutationObserver === 'function') {
        const obs = new MutationObserver(function () {
          _scheduleRenderBanner();
          setTimeout(_scheduleRenderBanner, 250);
        });
        obs.observe(gs, { attributes: true, attributeFilter: ['class'] });
      }
      if (document.body && typeof MutationObserver === 'function') {
        const bObs = new MutationObserver(function () {
          _scheduleRenderBanner();
        });
        bObs.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-mob-nav'] });
      }
      _scheduleRenderBanner();
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindObserver, { once: true });
    } else {
      bindObserver();
    }

    global.addEventListener('resize', function () {
      renderBanner();
    });

    // 每 30 秒輕量檢查（跨 1/1 00:00 或 1/4 00:00 自動切換）
    global.NewYearGiftEvent._intervalId = setInterval(function () {
      renderBanner();
    }, 30000);
  }

  global.NewYearGiftEvent = {
    STORAGE_KEY: STORAGE_KEY,
    BOX_ITEM_ID: BOX_ITEM_ID,
    REWARD_ITEM_ID: REWARD_ITEM_ID,
    isEventActive: isEventActive,
    getState: getState,
    isClaimed: isClaimed,
    isOpened: isOpened,
    shouldShowOffer: shouldShowOffer,
    renderBanner: renderBanner,
    goToMarket: goToMarket,
    getMarketCardHTML: getMarketCardHTML,
    claimFromMarket: claimFromMarket,
    openBox: openBox,
    refreshAllUI: refreshAllUI
  };

  init();
})(typeof window !== 'undefined' ? window : globalThis);
