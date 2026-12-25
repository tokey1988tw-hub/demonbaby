/* =========================================================================
   放置天堂：神話開端 — 聖誕限定黑市禮物箱系統 (v4.61.04)
   - 活動期間：2026/12/25 00:00:00 ～ 2026/12/27 23:59:59（本機時間）
   - 全帳號單次鎖定（localStorage: myth_event_xmas_gift_v1，自動納入 FullBackup）
   - 未領取期間常駐「黑市出現聖誕禮物」可點擊廣播橫幅，點選直達潘朵拉黑市
   - 黑市置頂獨立「0 元聖誕禮物」專屬卡片（不佔輪換槽），領取後全帳號立即隱藏
   - 道具欄「聖誕禮物盒子」開啟必定獲得【英雄】職業技能自選箱 (item_r_skillbox_hero)
   ========================================================================= */
(function (global) {
  if (!global || global.XmasGiftEvent) return;

  const STORAGE_KEY = 'myth_event_xmas_gift_v1';
  const BOX_ITEM_ID = 'item_xmas_gift_box';
  const REWARD_ITEM_ID = 'item_r_skillbox_hero';
  const EVENT_YEAR = 2026;
  const EVENT_MONTH = 12;
  const EVENT_START_DAY = 25;
  const EVENT_END_DAY = 27;

  // 一、註冊「聖誕禮物盒子」道具定義（不可販賣、不可自動販賣、不進黑市隨機池與收購單）
  function registerXmasGiftItem() {
    if (typeof DB === 'undefined' || !DB || !DB.items) return;
    if (!DB.items[BOX_ITEM_ID]) {
      DB.items[BOX_ITEM_ID] = {
        type: 'misc',
        eff: 'xmas_gift_box',
        n: '聖誕禮物盒子',
        c: 'text-rose-300',
        p: 0,
        gachaWeight: 0,
        noSell: true,
        noJunk: true,
        eventLimited: true,
        img: 'assets/icons/items/聖誕禮物盒子.png',
        d: '【聖誕限定】12/25～12/27 潘朵拉黑市 0 元免費領取。在道具欄點擊開啟，必定獲得「【英雄】職業技能自選箱」×1（全帳號僅限領取與開啟一次）。'
      };
    }
  }

  function _getNow() {
    if (global.__XMAS_TEST_NOW__) {
      const d = global.__XMAS_TEST_NOW__ instanceof Date
        ? global.__XMAS_TEST_NOW__
        : new Date(global.__XMAS_TEST_NOW__);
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

  // 二、常駐「黑市出現聖誕禮物」可點擊廣播橫幅
  function _ensureStyles() {
    if (document.getElementById('xmas-gift-styles')) return;
    const style = document.createElement('style');
    style.id = 'xmas-gift-styles';
    style.textContent = `
      #xmas-gift-banner {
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
        background: linear-gradient(90deg, rgba(153, 27, 27, 0.96) 0%, rgba(22, 101, 52, 0.96) 50%, rgba(153, 27, 27, 0.96) 100%);
        border: 2px solid #fde047;
        color: #fef9c3;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.02em;
        box-shadow: 0 0 18px rgba(250, 204, 21, 0.55), 0 4px 12px rgba(0, 0, 0, 0.55);
        cursor: pointer;
        pointer-events: auto;
        max-width: min(94vw, 520px);
        text-align: center;
        line-height: 1.3;
        transition: transform 0.15s ease, filter 0.15s ease;
        animation: xmasBannerPulse 2.2s ease-in-out infinite;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }
      #xmas-gift-banner:hover {
        filter: brightness(1.12);
        transform: translateX(-50%) scale(1.02);
      }
      #xmas-gift-banner:active {
        transform: translateX(-50%) scale(0.98);
      }
      body.ui-mobile #xmas-gift-banner {
        font-size: 12px;
        padding: 5px 12px;
        max-width: calc(100vw - 16px);
        white-space: normal;
        overflow: visible;
      }
      @keyframes xmasBannerPulse {
        0%, 100% { box-shadow: 0 0 14px rgba(250, 204, 21, 0.45), 0 4px 12px rgba(0, 0, 0, 0.55); }
        50% { box-shadow: 0 0 24px rgba(253, 224, 71, 0.85), 0 4px 16px rgba(220, 38, 38, 0.5); }
      }
      .xmas-shop-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 14px;
        margin-bottom: 10px;
        border-radius: 10px;
        background: linear-gradient(135deg, rgba(127, 29, 29, 0.9) 0%, rgba(20, 83, 45, 0.88) 100%);
        border: 2px solid #facc15;
        box-shadow: 0 0 16px rgba(250, 204, 21, 0.28);
        color: #f8fafc;
      }
      .xmas-shop-icon {
        width: 48px;
        height: 48px;
        flex: 0 0 48px;
        border-radius: 8px;
        background: rgba(15, 23, 42, 0.65);
        border: 1px solid rgba(253, 224, 71, 0.65);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 4px;
      }
      .xmas-shop-icon img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .xmas-shop-info {
        flex: 1;
        min-width: 0;
      }
      .xmas-shop-title {
        font-size: 14px;
        font-weight: 800;
        color: #fef08a;
        line-height: 1.25;
      }
      .xmas-shop-desc {
        font-size: 12px;
        color: #e2e8f0;
        margin-top: 3px;
        line-height: 1.35;
      }
      .xmas-shop-action {
        flex: 0 0 auto;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 4px;
      }
      .xmas-shop-price {
        font-size: 14px;
        font-weight: 900;
        color: #4ade80;
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
      }
      .xmas-shop-btn {
        padding: 7px 14px;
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
      .xmas-shop-btn:hover {
        filter: brightness(1.08);
      }
      body.ui-mobile .xmas-shop-card {
        padding: 10px;
        gap: 10px;
      }
      body.ui-mobile .xmas-shop-icon {
        width: 44px;
        height: 44px;
        flex: 0 0 44px;
      }
      body.ui-mobile .xmas-shop-title {
        font-size: 13px;
      }
      body.ui-mobile .xmas-shop-desc {
        font-size: 11px;
      }
      body.ui-mobile .xmas-shop-btn {
        padding: 7px 10px;
        font-size: 12px;
      }
      #xmas-open-modal {
        position: fixed;
        inset: 0;
        z-index: 10200;
        background: rgba(2, 6, 23, 0.78);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .xmas-modal-card {
        width: min(400px, 94vw);
        border-radius: 16px;
        background: linear-gradient(160deg, #450a0a 0%, #0f172a 55%, #052e16 100%);
        border: 2px solid #facc15;
        box-shadow: 0 0 32px rgba(250, 204, 21, 0.35), 0 18px 48px rgba(0, 0, 0, 0.8);
        padding: 22px 20px;
        text-align: center;
        color: #f8fafc;
      }
      .xmas-modal-reward {
        margin: 14px auto;
        padding: 12px;
        border-radius: 12px;
        background: rgba(15, 23, 42, 0.78);
        border: 1px solid rgba(192, 132, 252, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
      }
      .xmas-modal-reward img {
        width: 42px;
        height: 42px;
        object-fit: contain;
      }
      .xmas-modal-close {
        margin-top: 8px;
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
        // 避開手機版子分頁列（#mobile-battle-subbar / #mobile-sub-bar）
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
      // 雙端（手機與純電腦版）皆避開主線劇情追蹤條（#story-tracker-bar），避免壓到章節標題與「晉見特羅斯／典籍」按鈕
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
    } catch (e) {}
    return topPx;
  }

  function renderBanner() {
    try {
      _watchStoryBar();
      const el = document.getElementById('xmas-gift-banner');
      if (!shouldShowOffer() || !isInGame()) {
        if (el) el.remove();
        return;
      }
      _ensureStyles();
      let banner = el;
      if (!banner) {
        banner = document.createElement('button');
        banner.type = 'button';
        banner.id = 'xmas-gift-banner';
        banner.setAttribute('aria-label', '黑市出現聖誕禮物，點擊前往黑市免費領取');
        banner.innerHTML = '<span>🎄</span><span>黑市出現聖誕禮物！點此領取</span><span>🎁</span>';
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
        const card = document.getElementById('xmas-gift-shop-card');
        if (card && typeof card.scrollIntoView === 'function') {
          card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 60);
    } catch (e) {}
  }

  // 三、潘朵拉黑市 0 元聖誕禮物置頂卡片 HTML
  function getMarketCardHTML() {
    if (!shouldShowOffer()) return '';
    registerXmasGiftItem();
    _ensureStyles();
    const d = (typeof DB !== 'undefined' && DB.items) ? DB.items[BOX_ITEM_ID] : null;
    const iconUrl = (d && typeof getIconUrl === 'function')
      ? getIconUrl(d)
      : 'assets/icons/items/聖誕禮物盒子.png';
    const safeIconUrl = _escAttr(iconUrl || 'assets/icons/items/聖誕禮物盒子.png');
    return `
      <div id="xmas-gift-shop-card" class="xmas-shop-card">
        <div class="xmas-shop-icon">
          <img src="${safeIconUrl}" onerror="this.src='https://placehold.co/48x48/7f1d1d/fef08a?text=🎁';" alt="聖誕禮物盒子">
        </div>
        <div class="xmas-shop-info">
          <div class="xmas-shop-title">🎄 黑市出現聖誕禮物：聖誕禮物盒子</div>
          <div class="xmas-shop-desc">12/25～12/27 聖誕限定・開啟必定獲得 <b class="text-purple-300">【英雄】職業技能自選箱</b>（每帳號限領 1 次）</div>
        </div>
        <div class="xmas-shop-action">
          <div class="xmas-shop-price">0 金幣</div>
          <button type="button" class="xmas-shop-btn" onclick="this.disabled=true;if(!XmasGiftEvent.claimFromMarket())this.disabled=false;">🎁 免費購買</button>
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
      registerXmasGiftItem();
      if (!isEventActive()) {
        if (typeof logSys === 'function') logSys('<span class="text-amber-300">🎄 聖誕禮物領取活動（12/25～12/27）已結束。</span>');
        refreshAllUI();
        return false;
      }
      if (isClaimed()) {
        if (typeof logSys === 'function') logSys('<span class="text-amber-300">⛔ 此帳號已領取過聖誕禮物，無法重複購買。</span>');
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
        player.inv.push({ uid: 'xmas_' + nowTs, id: BOX_ITEM_ID, cnt: 1 });
      }

      if (typeof logSys === 'function') {
        logSys('<span class="text-yellow-300 font-bold">🎄 聖誕快樂！</span>你以 <span class="text-emerald-300 font-bold">0 金幣</span> 在潘朵拉黑市購得 <span class="text-rose-300 font-bold">聖誕禮物盒子</span> ×1！請至道具欄點擊開啟，必定獲得 <span class="text-purple-300 font-bold">【英雄】職業技能自選箱</span>。');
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

  // 五、道具欄開啟「聖誕禮物盒子」→ 必定獲得【英雄】職業技能自選箱
  function _showOpenModal(rewardItem) {
    _ensureStyles();
    const old = document.getElementById('xmas-open-modal');
    if (old) old.remove();
    const iconUrl = (rewardItem && typeof getIconUrl === 'function')
      ? getIconUrl(rewardItem)
      : 'assets/icons/items/侵蝕的裂痕箱.png';
    const rewardName = (rewardItem && rewardItem.n) ? rewardItem.n : '【英雄】職業技能自選箱';

    const overlay = document.createElement('div');
    overlay.id = 'xmas-open-modal';
    overlay.innerHTML = `
      <div class="xmas-modal-card" role="dialog" aria-modal="true">
        <div style="font-size:26px;line-height:1;">🎄✨🎁✨🎄</div>
        <h3 style="margin:10px 0 4px;font-size:19px;font-weight:900;color:#fef08a;">聖誕快樂！禮物已開啟</h3>
        <p style="font-size:12.5px;color:#cbd5e1;margin:0;">你打開了「聖誕禮物盒子」，必定獲得：</p>
        <div class="xmas-modal-reward">
          <img src="${iconUrl}" onerror="this.src='https://placehold.co/42x42/1e293b/ffffff?text=?';" alt="">
          <div style="text-align:left;">
            <div class="text-purple-300 font-bold" style="font-size:15px;">${rewardName} ×1</div>
            <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">已放入道具欄，點擊即可任選 1 本英雄階級職業技能書</div>
          </div>
        </div>
        <button type="button" class="xmas-modal-close" id="xmas-modal-ok">收下禮物</button>
      </div>
    `;
    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
    const okBtn = document.getElementById('xmas-modal-ok');
    if (okBtn) okBtn.addEventListener('click', function () { overlay.remove(); });
  }

  function openBox(item) {
    registerXmasGiftItem();
    if (!item || typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return false;

    const liveIdx = player.inv.findIndex(function (i) { return i && i.uid === item.uid && i.id === BOX_ITEM_ID; });
    if (liveIdx < 0 || (player.inv[liveIdx].cnt || 0) <= 0) return false;

    // 雙重保險：必須經由黑市合法領取且帳號尚未開啟過
    if (!isClaimed()) {
      if (typeof logSys === 'function') {
        logSys('<span class="text-amber-300">⛔ 尚未透過黑市領取聖誕禮物，無法開啟。</span>');
      }
      return false;
    }
    if (isOpened()) {
      if (typeof logSys === 'function') {
        logSys('<span class="text-amber-300">⛔ 此帳號已開啟過聖誕禮物盒子，每名玩家僅限開啟一次。</span>');
      }
      refreshAllUI();
      return false;
    }

    const rewardDef = (typeof DB !== 'undefined' && DB.items) ? DB.items[REWARD_ITEM_ID] : null;
    if (!rewardDef) {
      if (typeof logSys === 'function') {
        logSys('<span class="text-rose-400">開啟失敗：找不到【英雄】職業技能自選箱定義，請重新整理頁面後再試。</span>');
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

    // 扣除盒子並必定給予【英雄】職業技能自選箱
    const liveItem = player.inv[liveIdx];
    liveItem.cnt = (liveItem.cnt || 1) - 1;
    if (liveItem.cnt <= 0) {
      player.inv = player.inv.filter(function (i) { return i && i.uid !== item.uid; });
    }

    if (typeof gainItem === 'function') {
      gainItem(REWARD_ITEM_ID, 1);
    }

    if (typeof logSys === 'function') {
      logSys('<span class="text-yellow-300 font-bold">🎁 開啟聖誕禮物盒子！</span>獲得 <span class="text-purple-300 font-bold">' + rewardDef.n + '</span> ×1！');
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
    registerXmasGiftItem();
    renderBanner();

    // 監聽其他分頁領取/開啟，立即同步關閉廣播與黑市卡片
    global.addEventListener('storage', function (ev) {
      if (ev && ev.key === STORAGE_KEY) {
        refreshAllUI();
      }
    });

    // 監聽 #game-screen 與 body 手機導覽狀態切換（進遊戲／切頁／展開劇情列即時重算高度，以 rAF 合併避免重複重繪）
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

    // 每 30 秒輕量檢查（跨 12/25 00:00 或 12/28 00:00 自動切換）
    global.XmasGiftEvent._intervalId = setInterval(function () {
      renderBanner();
    }, 30000);
  }

  global.XmasGiftEvent = {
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
