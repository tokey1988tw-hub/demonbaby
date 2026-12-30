// ============================================================
// js/34-blood-altar.js — 🩸 妖魔堡血祭祭壇（獻祭裝備→妖魔之血→兌換稀有素材）
//   方案C定案：解決「一堆用不到的裝備堆在背包」的痛點，跟奇岩重鑄形成資源循環。
//   ⚠️ 跟奇岩重鑄「僅限已裝備」剛好相反：血祭轉化的設計目的就是清倉庫，故僅列背包物品，不列已裝備。
// ============================================================
'use strict';

// ---------- 一、血祭轉化數值（基於既有 getSellPrice 的定價邏輯延伸，不憑空另立一套）----------
//   妖魔之血 = (定價÷500，最低1滴) + (強化值×0.5，無條件捨去)，再依屬性詞綴/祝福/遠古/重鑄過 各疊加50%~100%。
function calcBloodSacrificeValue(item) {
  if (!item || typeof DB === 'undefined' || !DB.items) return 0;
  let d = DB.items[item.id];
  if (!d) return 0;
  let base = Math.max(1, Math.floor((d.p || 0) / 500));
  let enBonus = Math.floor((item.en || 0) * 0.5);
  let mult = 1;
  if (typeof getAttrAffix === 'function' && getAttrAffix(item.attr)) mult += 0.5;
  if (item.bless === true) mult += 0.5;
  if (item.anc) mult += 1;
  if (item.reforgeAffixes && item.reforgeAffixes.length) mult += 0.5;   // 💰 洗過奇岩重鑄詞綴的裝備：即使品階不高，也代表玩家曾投入資源，額外加成
  return Math.max(1, Math.floor((base + enBonus) * mult));
}

// 妖魔之血兌換稀有素材匯率（用戶定案）
const BLOOD_EXCHANGE_RATES = [
  { id: 'new_item_150', name: '魔法寶石', cost: 50 },
  { id: 'new_item_195', name: '精靈玉', cost: 50 },
  { id: 'mat_black_blood', name: '黑色血痕', cost: 100 },
  // ⚒️ v3.8.34 侏儒城品質升階材料一併納入兌換：定價依「現有掉落來源」與「用在升階第幾階」分級——
  //   5 圖騰本身有掉落來源(普通→優良首階用)＝最低價；4 種汙染水晶目前完全沒有掉落來源(優良→精良用)＝中價；
  //   邪惡蜥蜴之鱗有掉落來源但用在精良→完美(跟席琳結晶同階)＝比照席琳結晶；神秘水晶球無掉落來源且是完美→大師頂階材料＝僅次於遺物席琳結晶
  { id: 'new_item_145', name: '阿吐巴圖騰', cost: 80 },
  { id: 'new_item_146', name: '那魯加圖騰', cost: 80 },
  { id: 'new_item_147', name: '都達瑪拉圖騰', cost: 80 },
  { id: 'new_item_148', name: '甘地圖騰', cost: 80 },
  { id: 'new_item_149', name: '羅孚圖騰', cost: 80 },
  { id: 'new_item_228', name: '污染的精靈水晶(水)', cost: 150 },
  { id: 'new_item_229', name: '污染的精靈水晶(火)', cost: 150 },
  { id: 'new_item_230', name: '污染的精靈水晶(地)', cost: 150 },
  { id: 'new_item_231', name: '污染的精靈水晶(風)', cost: 150 },
  { id: 'new_item_232', name: '邪惡蜥蜴之鱗', cost: 500 },
  { id: 'sherine_crystal', name: '席琳結晶', cost: 500 },
  { id: 'mat_crack_core', name: '龜裂之核', cost: 500 },
  { id: 'new_item_218', name: '神秘水晶球', cost: 1500 },
  { id: 'sherine_crystal_relic', name: '遺物席琳結晶', cost: 2000 },
  // 🩸 v3.9.10 後期高階血祭兌換（10 倍高門檻定價，防止長掛過度量產；六龍素材維持副本專屬）
  { id: 'scroll_armor_b', name: '祝福的 對盔甲施法的卷軸', cost: 30000, highTier: true },
  { id: 'scroll_weapon_b', name: '祝福的 對武器施法的卷軸', cost: 50000, highTier: true },
  { id: 'item_quality_protect', name: '侏儒守護符', cost: 80000, highTier: true },
  { id: 'item_relic_protect', name: '亞丁王室護符', cost: 150000, highTier: true },
  { id: 'aden_holy_emblem', name: '亞丁聖徽', cost: 200000, highTier: true }
];

function getBloodExchangeRates() {
  if (typeof isClassicDeSherine === 'function' && isClassicDeSherine()) {
    // 🏛️ v5.3 經典模式去席琳化：將席琳結晶／遺物席琳結晶換成等價之英雄武器之魂(1000)與傳說神兵精粹(8000)
    return BLOOD_EXCHANGE_RATES.map(r => {
      if (r.id === 'sherine_crystal') return Object.assign({}, r, { id: 'mat_grade_hero_soul', name: '英雄武器之魂', cost: 1000 });
      if (r.id === 'sherine_crystal_relic') return Object.assign({}, r, { id: 'mat_grade_legend_core', name: '傳說神兵精粹', cost: 8000 });
      return r;
    });
  }
  return BLOOD_EXCHANGE_RATES;
}

// ---------- 二、可獻祭裝備清單（支援堆疊裝備自訂複數獻祭數量）----------
let _bloodSelectedQty = {};   // uid -> 欲獻祭數量（正整數；不在物件內或 <= 0 代表未勾選）
let _bloodExchangeQty = 1;
let _bloodExchangeMaxMode = false;
let _bloodAltarTab = 'sacrifice';   // 'sacrifice' | 'furnace'（第 2 分頁：♻️ 廢棄材料熔煉爐）

function setBloodAltarTab(tab) {
  if (tab === 'sacrifice' || tab === 'furnace') _bloodAltarTab = tab;
  renderBloodAltarUI();
}

function _bloodItemMaxCnt(it) {
  return Math.max(1, Math.floor(Number(it && it.cnt) || 1));
}

function _bloodSelectedCountFor(it) {
  if (!it || !it.uid) return 0;
  let raw = Math.floor(Number(_bloodSelectedQty[it.uid]) || 0);
  if (raw <= 0) return 0;
  return Math.min(_bloodItemMaxCnt(it), raw);
}

function _bloodFormatItemName(it) {
  let d = (typeof DB !== 'undefined' && DB.items && DB.items[it.id]) || {};
  let parts = [];
  if (it.en) parts.push((it.en > 0 ? '+' : '') + it.en);
  if (it.bless === true) parts.push('祝福的');
  else if (it.bless === 'cursed') parts.push('詛咒的');
  if (it.anc) parts.push('遠古');
  if (it.attr && typeof getAttrAffix === 'function') {
    let aff = getAttrAffix(it.attr);
    if (aff && aff.n) parts.push(aff.n);
  }
  parts.push(d.n || it.id);
  return parts.join(' ');
}

function getBloodSacrificeEligibleItems() {
  if (typeof player === 'undefined' || !player || !player.inv) return [];
  return player.inv.filter(it => {
    if (!it || !it.id) return false;
    if (it.lock) return false;   // 🔒 鎖定物品不可獻祭，防止手滑誤獻祭重要裝備
    let d = DB.items[it.id];
    if (!d || (d.type !== 'wpn' && d.type !== 'arm' && d.type !== 'acc')) return false;
    if (d.noJunk || d.relic) return false;   // 遺物與收藏冊禁售品：不可獻祭（比照廢品系統 noJunk 規則）
    return true;
  });
}

function toggleBloodSacrificeItem(uid) {
  let it = getBloodSacrificeEligibleItems().find(x => x.uid === uid);
  if (!it) {
    delete _bloodSelectedQty[uid];
    renderBloodAltarUI();
    return;
  }
  if (_bloodSelectedCountFor(it) > 0) delete _bloodSelectedQty[uid];
  else _bloodSelectedQty[uid] = _bloodItemMaxCnt(it);
  renderBloodAltarUI();
}

function _bloodSyncLivePreview(items) {
  let totalPieces = 0, totalStacks = 0, totalBlood = 0;
  items.forEach(it => {
    let q = _bloodSelectedCountFor(it);
    let unit = calcBloodSacrificeValue(it);
    let maxCnt = _bloodItemMaxCnt(it);
    if (q > 0) {
      totalPieces += q;
      totalStacks += 1;
      totalBlood += unit * q;
    }
    let row = document.getElementById('blood-row-' + it.uid);
    if (row) {
      row.style.borderColor = q > 0 ? '#dc2626' : '#374151';
      row.style.background = q > 0 ? 'rgba(127,29,29,0.35)' : 'rgba(31,41,55,0.5)';
    }
    let chk = document.getElementById('blood-chk-' + it.uid);
    if (chk) chk.textContent = q > 0 ? '☑' : '☐';
    let valEl = document.getElementById('blood-val-' + it.uid);
    if (valEl) {
      let showBlood = q > 0 ? (unit * q) : (unit * maxCnt);
      valEl.textContent = '🩸 ' + showBlood.toLocaleString();
    }
  });
  let cntEl = document.getElementById('blood-preview-count');
  if (cntEl) cntEl.textContent = totalPieces > 0 ? `已選 ${totalPieces} 件（${totalStacks} 項），可獲得：` : '已選 0 件，可獲得：';
  let bloodEl = document.getElementById('blood-preview-total');
  if (bloodEl) bloodEl.textContent = '🩸 ' + totalBlood.toLocaleString();
  let btn = document.getElementById('blood-btn-sacrifice');
  if (btn) {
    btn.disabled = totalPieces <= 0;
    btn.style.cursor = totalPieces > 0 ? 'pointer' : 'not-allowed';
    btn.style.background = totalPieces > 0 ? 'linear-gradient(135deg, #b91c1c, #7f1d1d)' : '#374151';
    btn.style.borderColor = totalPieces > 0 ? '#fca5a5' : '#4b5563';
    btn.textContent = totalPieces > 0 ? `⚡ 獻祭（${totalPieces} 件）` : '⚡ 獻祭';
  }
}

function onBloodSacrificeQtyInput(uid, rawVal) {
  let items = getBloodSacrificeEligibleItems();
  let it = items.find(x => x.uid === uid);
  if (!it) return;
  let maxCnt = _bloodItemMaxCnt(it);
  let n = Math.floor(Number(rawVal));
  if (!Number.isFinite(n) || n <= 0) delete _bloodSelectedQty[uid];
  else _bloodSelectedQty[uid] = Math.min(maxCnt, n);
  _bloodSyncLivePreview(items);
}

function setBloodSacrificeQty(uid, rawVal) {
  let it = getBloodSacrificeEligibleItems().find(x => x.uid === uid);
  if (!it) { delete _bloodSelectedQty[uid]; renderBloodAltarUI(); return; }
  let maxCnt = _bloodItemMaxCnt(it);
  let n = Math.floor(Number(rawVal));
  if (!Number.isFinite(n) || n <= 0) delete _bloodSelectedQty[uid];
  else _bloodSelectedQty[uid] = Math.min(maxCnt, n);
  renderBloodAltarUI();
}

function adjustBloodSacrificeQty(uid, delta) {
  let it = getBloodSacrificeEligibleItems().find(x => x.uid === uid);
  if (!it) return;
  let maxCnt = _bloodItemMaxCnt(it);
  let cur = _bloodSelectedCountFor(it);
  let next = cur + Math.floor(Number(delta) || 0);
  if (next <= 0) delete _bloodSelectedQty[uid];
  else _bloodSelectedQty[uid] = Math.min(maxCnt, next);
  renderBloodAltarUI();
}

function bloodSacrificeSelectAll(checked) {
  _bloodSelectedQty = {};
  if (checked) getBloodSacrificeEligibleItems().forEach(it => { _bloodSelectedQty[it.uid] = _bloodItemMaxCnt(it); });
  renderBloodAltarUI();
}

function bloodSacrificeSelectFilter(mode) {
  _bloodSelectedQty = {};
  if (mode === 'none') { renderBloodAltarUI(); return 0; }
  let items = getBloodSacrificeEligibleItems();
  let matched = 0;
  items.forEach(it => {
    let d = (typeof DB !== 'undefined' && DB.items && DB.items[it.id]) || {};
    let hit = false;
    if (mode === 'all') {
      hit = true;
    } else if (mode === 'unenhanced') {
      hit = (Number(it.en) || 0) === 0;
    } else if (mode === 'normal') {
      hit = !d.legend && !d.mythic && !it.anc && it.bless !== true;
    }
    if (hit) {
      _bloodSelectedQty[it.uid] = _bloodItemMaxCnt(it);
      matched++;
    }
  });
  renderBloodAltarUI();
  return matched;
}

function setBloodExchangeQty(rawVal) {
  let n = Math.floor(Number(rawVal));
  _bloodExchangeMaxMode = false;
  _bloodExchangeQty = Number.isFinite(n) ? Math.max(1, Math.min(999, n)) : 1;
  renderBloodAltarUI();
}

function setBloodExchangeMaxMode(enabled) {
  _bloodExchangeMaxMode = !!enabled;
  renderBloodAltarUI();
}

// ---------- 三、執行獻祭（依輸入數量精準扣除並發放「單件所得 × 獻祭數量」妖魔之血）----------
function executeBloodSacrifice() {
  if (typeof runItemTransaction === 'function' && (typeof _itemTransaction === 'undefined' || !_itemTransaction)) {
    return runItemTransaction('妖魔堡血祭獻祭', () => executeBloodSacrifice());
  }
  let eligible = getBloodSacrificeEligibleItems();
  let plan = [];
  let totalBlood = 0;
  let totalPieces = 0;
  eligible.forEach(it => {
    let qty = _bloodSelectedCountFor(it);
    if (qty <= 0) return;
    let unit = calcBloodSacrificeValue(it);
    let maxCnt = _bloodItemMaxCnt(it);
    let clampedQty = Math.min(maxCnt, qty);
    totalBlood += unit * clampedQty;
    totalPieces += clampedQty;
    plan.push({ item: it, qty: clampedQty, maxCnt: maxCnt });
  });
  if (!plan.length || totalPieces <= 0) {
    if (typeof alertSysMsg === 'function') alertSysMsg('請先選擇要獻祭的裝備與數量！');
    return false;
  }
  let removeUids = new Set();
  plan.forEach(row => {
    if (row.maxCnt > row.qty) {
      row.item.cnt = row.maxCnt - row.qty;
    } else {
      removeUids.add(row.item.uid);
    }
  });
  if (removeUids.size) {
    player.inv = player.inv.filter(it => !removeUids.has(it.uid));
  }
  _bloodSelectedQty = {};
  let gained = gainItem('demon_blood', totalBlood, false, true);
  if (!gained) {
    if (typeof _itemTransactionAbort === 'function' && _itemTransaction) _itemTransactionAbort('妖魔之血發放失敗');
    return false;
  }
  if (typeof logSys === 'function') {
    logSys(`<span class="text-red-400 font-bold">🩸 獻祭了 ${totalPieces} 件裝備（${plan.length} 項），獲得 ${totalBlood.toLocaleString()} 滴妖魔之血。</span>`);
  }
  if (typeof saveGame === 'function') saveGame();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  renderBloodAltarUI();
  return true;
}

// ---------- 四、妖魔之血兌換（支援複數數量與一鍵最大兌換）----------
function executeBloodExchange(matId, forcedQty) {
  if (typeof runItemTransaction === 'function' && (typeof _itemTransaction === 'undefined' || !_itemTransaction)) {
    return runItemTransaction('妖魔之血兌換', () => executeBloodExchange(matId, forcedQty));
  }
  let rate = getBloodExchangeRates().find(r => r.id === matId);
  if (!rate || typeof DB === 'undefined' || !DB.items || !DB.items[rate.id]) {
    if (typeof alertSysMsg === 'function') alertSysMsg('找不到對應的兌換道具定義！');
    return false;
  }
  let have = (typeof countPlayerItem === 'function') ? countPlayerItem('demon_blood') : 0;
  let maxAffordable = Math.floor(have / rate.cost);
  let qty = forcedQty !== undefined
    ? Math.max(1, Math.min(999, Math.floor(Number(forcedQty) || 1)))
    : (_bloodExchangeMaxMode ? maxAffordable : Math.max(1, Math.min(999, Math.floor(Number(_bloodExchangeQty) || 1))));
  if (qty <= 0 || maxAffordable <= 0) {
    if (typeof alertSysMsg === 'function') alertSysMsg('妖魔之血不足！每份需要 ' + rate.cost.toLocaleString() + ' 滴（目前持有：' + have.toLocaleString() + '）。');
    return false;
  }
  let totalCost = rate.cost * qty;
  if (have < totalCost) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`妖魔之血不足！兌換 ${qty} 個需要 ${totalCost.toLocaleString()} 滴（目前持有：${have.toLocaleString()}）。`);
    return false;
  }
  if (typeof consumePlayerItem === 'function') {
    let consumed = consumePlayerItem('demon_blood', totalCost);
    if (consumed === false) {
      if (typeof _itemTransactionAbort === 'function' && _itemTransaction) _itemTransactionAbort('妖魔之血扣除失敗');
      return false;
    }
  }
  let gained = gainItem(rate.id, qty, false, true);
  if (!gained) {
    if (typeof _itemTransactionAbort === 'function' && _itemTransaction) _itemTransactionAbort('兌換素材發放失敗');
    return false;
  }
  if (typeof logSys === 'function') logSys(`<span class="text-red-400">用 ${totalCost.toLocaleString()} 滴妖魔之血兌換了 ${qty} 個【${rate.name}】。</span>`);
  if (typeof saveGame === 'function') saveGame();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  renderBloodAltarUI();
  return true;
}

// ---------- 五、渲染 UI ----------
function renderBloodAltarUI(targetContainer) {
  if (typeof _deferItemTransactionEffect === 'function' && _deferItemTransactionEffect(renderBloodAltarUI, [targetContainer])) return;
  let cont = targetContainer || document.getElementById('interaction-content') || document.getElementById('town-interaction-container');
  if (!cont) return;
  if (typeof player === 'undefined' || !player) return;

  let items = getBloodSacrificeEligibleItems();
  let selectedRows = [];
  let totalPieces = 0;
  let previewBlood = 0;
  items.forEach(it => {
    let q = _bloodSelectedCountFor(it);
    if (q > 0) {
      let unit = calcBloodSacrificeValue(it);
      selectedRows.push({ item: it, qty: q, unit: unit });
      totalPieces += q;
      previewBlood += unit * q;
    }
  });
  let haveBlood = (typeof countPlayerItem === 'function') ? countPlayerItem('demon_blood') : 0;
  let allChecked = items.length > 0 && items.every(it => _bloodSelectedCountFor(it) === _bloodItemMaxCnt(it));

  let itemListHtml = items.length ? items.map(it => {
    let maxCnt = _bloodItemMaxCnt(it);
    let selQty = _bloodSelectedCountFor(it);
    let checked = selQty > 0;
    let unitVal = calcBloodSacrificeValue(it);
    let showBlood = checked ? (unitVal * selQty) : (unitVal * maxCnt);
    let label = _bloodFormatItemName(it);
    let qtyCtrl = maxCnt > 1 ? `
      <div onclick="event.stopPropagation()" style="display:flex;align-items:center;gap:3px;flex-shrink:0;">
        <button type="button" onclick="adjustBloodSacrificeQty('${it.uid}', -1)" style="width:22px;height:22px;border-radius:3px;border:1px solid #4b5563;background:#1f2937;color:#e5e7eb;font-size:12px;font-weight:bold;cursor:pointer;line-height:1;">-</button>
        <input type="number" min="0" max="${maxCnt}" value="${selQty}" title="輸入要獻祭的數量（最多 ${maxCnt}）"
          oninput="onBloodSacrificeQtyInput('${it.uid}', this.value)"
          onchange="setBloodSacrificeQty('${it.uid}', this.value)"
          style="width:46px;height:22px;padding:0 4px;text-align:center;border-radius:3px;border:1px solid ${checked ? '#ef4444' : '#4b5563'};background:#111827;color:#f9fafb;font-size:12px;outline:none;">
        <button type="button" onclick="adjustBloodSacrificeQty('${it.uid}', 1)" style="width:22px;height:22px;border-radius:3px;border:1px solid #4b5563;background:#1f2937;color:#e5e7eb;font-size:12px;font-weight:bold;cursor:pointer;line-height:1;">+</button>
        <button type="button" onclick="setBloodSacrificeQty('${it.uid}', ${maxCnt})" style="height:22px;padding:0 5px;border-radius:3px;border:1px solid #7f1d1d;background:rgba(127,29,29,0.55);color:#fecaca;font-size:11px;cursor:pointer;">全</button>
      </div>` : '';
    return `
      <div id="blood-row-${it.uid}" onclick="toggleBloodSacrificeItem('${it.uid}')" style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;border-radius:4px;cursor:pointer;border:1px solid ${checked ? '#dc2626' : '#374151'};background:${checked ? 'rgba(127,29,29,0.35)' : 'rgba(31,41,55,0.5)'};margin-bottom:4px;">
        <div style="min-width:0;flex:1 1 auto;">
          <div style="font-size:13px;color:${checked ? '#fca5a5' : '#d1d5db'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            <span id="blood-chk-${it.uid}">${checked ? '☑' : '☐'}</span> ${label}${maxCnt > 1 ? ` <span style="color:#9ca3af;">×${maxCnt}</span>` : ''}
          </div>
          ${maxCnt > 1 ? `<div style="font-size:11px;color:#9ca3af;margin-top:1px;">單件 🩸${unitVal.toLocaleString()}</div>` : ''}
        </div>
        ${qtyCtrl}
        <span id="blood-val-${it.uid}" style="font-size:12px;color:#f87171;font-weight:bold;flex-shrink:0;min-width:54px;text-align:right;">🩸 ${showBlood.toLocaleString()}</span>
      </div>
    `;
  }).join('') : '<div style="color:#6b7280;font-size:13px;padding:12px;text-align:center;">背包裡沒有可獻祭的武器／防具／飾品（鎖定與遺物不列入）。</div>';

  let exchangeHtml = getBloodExchangeRates().map(r => {
    let maxBuy = Math.floor(haveBlood / r.cost);
    let qty = _bloodExchangeMaxMode ? maxBuy : _bloodExchangeQty;
    let totalCost = r.cost * Math.max(1, qty);
    let ok = qty >= 1 && haveBlood >= totalCost;
    let qtyBadge = _bloodExchangeMaxMode
      ? (maxBuy > 0 ? ` ×${maxBuy}` : ' ×0')
      : (qty > 1 ? ` ×${qty}` : '');
    let costText = _bloodExchangeMaxMode && maxBuy <= 0 ? `單份 🩸 ${r.cost.toLocaleString()}` : `🩸 ${totalCost.toLocaleString()}`;
    let borderCol = ok ? (r.highTier ? '#f59e0b' : '#dc2626') : '#4b5563';
    let bgCol = ok ? (r.highTier ? 'rgba(120,53,15,0.45)' : 'rgba(127,29,29,0.4)') : 'rgba(31,41,55,0.5)';
    let txtCol = ok ? (r.highTier ? '#fde68a' : '#fca5a5') : '#6b7280';
    return `
      <button type="button" onclick="executeBloodExchange('${r.id}')" ${ok ? '' : 'disabled'} style="padding:8px 6px;border-radius:6px;cursor:${ok ? 'pointer' : 'not-allowed'};border:1px solid ${borderCol};background:${bgCol};color:${txtCol};text-align:center;">
        <div style="font-size:12px;font-weight:bold;line-height:1.25;">${r.highTier ? '★ ' : ''}${r.name}${qtyBadge}</div>
        <div style="font-size:11px;margin-top:2px;">${costText}</div>
      </button>
    `;
  }).join('');

  let qBtnStyle = active => `padding:2px 7px;border-radius:4px;font-size:11px;font-weight:bold;cursor:pointer;border:1px solid ${active ? '#ef4444' : '#4b5563'};background:${active ? 'rgba(185,28,28,0.65)' : '#1f2937'};color:${active ? '#fecaca' : '#cbd5e1'};`;
  let fBtnStyle = 'padding:2px 7px;border-radius:4px;font-size:11px;cursor:pointer;border:1px solid #4b5563;background:#1f2937;color:#e5e7eb;';

  let hasFurnace = (typeof renderMaterialFurnaceTabHTML === 'function');
  let curFuel = (typeof getFurnaceFuel === 'function') ? getFurnaceFuel() : 0;
  let tabBtnStyle = (active, color) => `flex:1;min-height:42px;padding:8px 10px;border-radius:6px;cursor:pointer;font-size:13.5px;font-weight:bold;border:1px solid ${active ? color : '#4b5563'};background:${active ? (color === '#f59e0b' ? 'linear-gradient(135deg,rgba(180,83,9,0.75),rgba(120,53,15,0.88))' : 'linear-gradient(135deg,rgba(185,28,28,0.75),rgba(127,29,29,0.88))') : 'rgba(31,41,55,0.75)'};color:${active ? '#fff' : '#cbd5e1'};`;
  let topTabsHtml = hasFurnace ? `
    <div style="display:flex;gap:8px;margin-bottom:10px;">
      <button type="button" onclick="setBloodAltarTab('sacrifice')" style="${tabBtnStyle(_bloodAltarTab === 'sacrifice', '#ef4444')}">🩸 裝備獻祭（🩸 ${haveBlood.toLocaleString()}）</button>
      <button type="button" onclick="setBloodAltarTab('furnace')" style="${tabBtnStyle(_bloodAltarTab === 'furnace', '#f59e0b')}">♻️ 材料熔煉（🔥 ${curFuel.toLocaleString()}）</button>
    </div>` : '';

  let html = `
  <div style="max-width:920px;margin:0 auto;font-family:inherit;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
      <div style="min-width:0;">
        <div style="font-size:20px;font-weight:bold;color:${_bloodAltarTab === 'furnace' && hasFurnace ? '#fbbf24' : '#f87171'};">${_bloodAltarTab === 'furnace' && hasFurnace ? '♻️ 血祭祭壇 · 材料熔煉爐' : '🩸 血祭祭壇'}</div>
        <div style="font-size:12px;color:#9ca3af;margin-top:2px;">${_bloodAltarTab === 'furnace' && hasFurnace ? '消耗打怪累積的鍛造爐火，將過時廢棄材料熔煉為鍛造精粹，兌換重鑄與品質升階素材' : '獻祭不需要的武器／防具／飾品（堆疊裝可自訂輸入獻祭數量），換取妖魔之血兌換稀有素材與高階護符'}</div>
      </div>
      <button onclick="closeNpcInteraction()" style="background:#374151;border:none;color:#d1d5db;padding:6px 12px;min-height:36px;border-radius:4px;cursor:pointer;flex-shrink:0;">✕ 關閉</button>
    </div>
    ${topTabsHtml}
    ${(_bloodAltarTab === 'furnace' && hasFurnace) ? renderMaterialFurnaceTabHTML() : `
    <div class="ba-layout">
      <div style="background:rgba(20,18,25,0.8);border:1px solid #4b5563;border-radius:6px;padding:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span style="font-size:13px;font-weight:bold;color:#fca5a5;">選擇要獻祭的裝備 (${items.length})</span>
          <label style="font-size:12px;color:#9ca3af;cursor:pointer;">
            <input type="checkbox" ${allChecked ? 'checked' : ''} onchange="bloodSacrificeSelectAll(this.checked)"> 全選（全數量）
          </label>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;">
          <button type="button" onclick="bloodSacrificeSelectFilter('unenhanced')" style="${fBtnStyle}">+0 未強化</button>
          <button type="button" onclick="bloodSacrificeSelectFilter('normal')" style="${fBtnStyle}">一般裝（排除傳說/神話/祝福/遠古）</button>
          <button type="button" onclick="bloodSacrificeSelectFilter('all')" style="${fBtnStyle}">全選</button>
          <button type="button" onclick="bloodSacrificeSelectFilter('none')" style="${fBtnStyle}color:#fca5a5;border-color:#7f1d1d;">清空</button>
        </div>
        <div style="max-height:340px;overflow-y:auto;">${itemListHtml}</div>
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="background:rgba(20,18,25,0.8);border:1px solid #dc2626;border-radius:6px;padding:10px;">
          <div id="blood-preview-count" style="font-size:13px;color:#d1d5db;">${totalPieces > 0 ? `已選 ${totalPieces} 件（${selectedRows.length} 項），可獲得：` : '已選 0 件，可獲得：'}</div>
          <div id="blood-preview-total" style="font-size:22px;font-weight:bold;color:#f87171;margin:4px 0;">🩸 ${previewBlood.toLocaleString()}</div>
          <button id="blood-btn-sacrifice" onclick="executeBloodSacrifice()" ${totalPieces > 0 ? '' : 'disabled'} style="width:100%;padding:10px;border-radius:6px;cursor:${totalPieces > 0 ? 'pointer' : 'not-allowed'};background:${totalPieces > 0 ? 'linear-gradient(135deg, #b91c1c, #7f1d1d)' : '#374151'};border:1px solid ${totalPieces > 0 ? '#fca5a5' : '#4b5563'};color:#fff;font-weight:bold;font-size:14px;">
            ${totalPieces > 0 ? `⚡ 獻祭（${totalPieces} 件）` : '⚡ 獻祭'}
          </button>
          <div style="font-size:11px;color:#9ca3af;margin-top:6px;">目前持有妖魔之血：🩸 ${haveBlood.toLocaleString()}</div>
        </div>

        <div style="background:rgba(20,18,25,0.8);border:1px solid #4b5563;border-radius:6px;padding:10px;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">
            <span style="font-size:13px;font-weight:bold;color:#fca5a5;">妖魔之血兌換</span>
            <div style="display:flex;align-items:center;gap:4px;">
              <span style="font-size:11px;color:#9ca3af;">數量</span>
              <input type="number" min="1" max="999" value="${_bloodExchangeQty}"
                onchange="setBloodExchangeQty(this.value)"
                style="width:48px;height:22px;padding:0 4px;text-align:center;border-radius:4px;border:1px solid ${_bloodExchangeMaxMode ? '#4b5563' : '#ef4444'};background:#111827;color:#f9fafb;font-size:12px;outline:none;">
              <button type="button" onclick="setBloodExchangeQty(1)" style="${qBtnStyle(!_bloodExchangeMaxMode && _bloodExchangeQty === 1)}">×1</button>
              <button type="button" onclick="setBloodExchangeQty(5)" style="${qBtnStyle(!_bloodExchangeMaxMode && _bloodExchangeQty === 5)}">×5</button>
              <button type="button" onclick="setBloodExchangeQty(10)" style="${qBtnStyle(!_bloodExchangeMaxMode && _bloodExchangeQty === 10)}">×10</button>
              <button type="button" onclick="setBloodExchangeMaxMode(true)" style="${qBtnStyle(_bloodExchangeMaxMode)}">最大</button>
            </div>
          </div>
          <div class="ba-ex-grid" style="max-height:260px;overflow-y:auto;">${exchangeHtml}</div>
        </div>
      </div>
    </div>
    `}
  </div>
  `;

  let _prevScroll = cont.scrollTop || 0;
  cont.innerHTML = html;
  cont.classList.remove('hidden');
  if (_prevScroll > 0) cont.scrollTop = _prevScroll;
}

// Global expose
if (typeof window !== 'undefined') {
  window.renderBloodAltarUI = renderBloodAltarUI;
  window.setBloodAltarTab = setBloodAltarTab;
  window.executeBloodSacrifice = executeBloodSacrifice;
  window.executeBloodExchange = executeBloodExchange;
  window.toggleBloodSacrificeItem = toggleBloodSacrificeItem;
  window.onBloodSacrificeQtyInput = onBloodSacrificeQtyInput;
  window.setBloodSacrificeQty = setBloodSacrificeQty;
  window.adjustBloodSacrificeQty = adjustBloodSacrificeQty;
  window.bloodSacrificeSelectAll = bloodSacrificeSelectAll;
  window.bloodSacrificeSelectFilter = bloodSacrificeSelectFilter;
  window.setBloodExchangeQty = setBloodExchangeQty;
  window.setBloodExchangeMaxMode = setBloodExchangeMaxMode;
  window.calcBloodSacrificeValue = calcBloodSacrificeValue;
}


// ============================================================
// 🏰 妖魔堡攻城戰 (Orc Fortress Siege) 地圖資料與出怪池 (DB.maps & DB.mobs 注入)
// ============================================================
(function initOrcFortressSiegeData() {
  function ensureOrcFortressData() {
    if (typeof DB === 'undefined') return;
    if (!DB.maps) DB.maps = {};
    if (!DB.mobs) DB.mobs = {};
    if (!DB.towns) DB.towns = {};

    // 1. 妖魔堡攻城守軍與建築 (完整 siege 結構，比照奇岩城的規格)
    if (!DB.mobs['orc_gate']) {
      DB.mobs['orc_gate'] = {
        n: '妖魔堡門', lv: 1, s: 'L', hp: 65000, curHp: 65000,
        ac: 12, mr: 0, dr: 7, atkSpd: 2, dmg: [0, 0], db: 0, hit: 0,
        beh: '被動', race: '建築', boss: true, siegeEnemy: true,
        siege: { fixed: true, hp: 65000, ac: 12, mr: 0, dr: 7 },
        spr: '241', exp: 11000, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['orc_tower']) {
      DB.mobs['orc_tower'] = {
        n: '妖魔堡守護塔', lv: 1, s: 'L', hp: 55000, curHp: 55000,
        ac: 12, mr: 0, dr: 11, atkSpd: 2, dmg: [0, 0], db: 0, hit: 0,
        beh: '被動', race: '建築', boss: true, siegeEnemy: true,
        siege: { fixed: true, hpPerLv: 550, hp: 55000, ac: 12, mr: 0, dr: 11 },
        spr: '240', exp: 55000, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['orc_guard']) {
      DB.mobs['orc_guard'] = {
        n: '妖魔堡守衛', lv: 60, s: 'S', hp: 3300, curHp: 3300,
        ac: -22, mr: 32, atkSpd: 1.0, dmg: [1, 14], db: 60, hit: 38,
        beh: '主動', race: '妖魔', siegeEnemy: true,
        siege: { hpC: 48, acBase: -22, mrBase: 32, dmgSides: 14, hitBase: 12 },
        spr: '1254', exp: 3800, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['orc_berserker']) {
      DB.mobs['orc_berserker'] = {
        n: '狂暴獸人', lv: 60, s: 'S', hp: 2600, curHp: 2600,
        ac: -18, mr: 28, atkSpd: 0.8, dmg: [1, 18], db: 65, hit: 42,
        beh: '主動', race: '妖魔', siegeEnemy: true,
        siege: { hpC: 38, acBase: -18, mrBase: 28, dmgSides: 18, hitBase: 17 },
        spr: '1256', exp: 3500, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['orc_shaman']) {
      DB.mobs['orc_shaman'] = {
        n: '妖魔堡薩滿', lv: 60, s: 'S', hp: 2100, curHp: 2100,
        ac: -12, mr: 52, atkSpd: 1.2, dmg: [1, 16], db: 58, hit: 32,
        beh: '主動', magic: true, race: '妖魔', siegeEnemy: true,
        siege: { hpC: 32, acBase: -12, mrBase: 52, dmgSides: 16, hitBase: 12 },
        spr: '1278', exp: 4000, goldMin: 0, goldMax: 0
      };
    }

    // 2. 出怪池注入 (強制寫入)
    DB.maps['orc_outer'] = ['orc_guard', 'orc_berserker', 'orc_shaman', 'orc_gate'];
    DB.maps['orc_inner'] = ['orc_guard', 'orc_berserker', 'orc_shaman', 'orc_tower'];

    // 3. 妖魔堡城堡內殿城鎮資料 (攻城獲勝後開放)
    if (!DB.towns['town_orc_castle']) {
      DB.towns['town_orc_castle'] = {
        id: 'town_orc_castle',
        n: '妖魔堡',
        title: '妖魔堡內殿',
        npcs: [
          { id: 'npc_blood_priestess', n: '血祭祭司 · 卡蓮', title: '血祭祭壇', type: 'craft', spr: '3227' },
          { id: 'npc_wh_orc_castle', n: '巴血', title: '倉庫', type: 'warehouse', spr: '1307' },
          { id: 'npc_orc_guard_captain', n: '妖魔堡守衛隊長', title: '城堡護衛', type: 'castleguard', spr: '3858' },
          { id: 'npc_esti', n: '依詩蒂', title: '血盟管理', type: 'pledge', spr: '3227' },
          { id: 'npc_hert', n: '赫特', title: '魔物追蹤', type: 'quest', spr: '1049' }
        ]
      };
    }

    // 4. 動畫別名支援
    if (typeof MOB_ANIM_NAMES !== 'undefined') {
      ['妖魔堡守衛', '狂暴獸人', '妖魔堡薩滿', '妖魔堡門', '妖魔堡守護塔'].forEach(n => MOB_ANIM_NAMES.add(n));
    }
    if (typeof MOB_ANIM_ALIAS !== 'undefined') {
      MOB_ANIM_ALIAS['妖魔堡守衛'] = '玩家男騎士';
      MOB_ANIM_ALIAS['狂暴獸人'] = '玩家男戰士';
      MOB_ANIM_ALIAS['妖魔堡薩滿'] = '玩家男法師';
      MOB_ANIM_ALIAS['妖魔堡門'] = '肯特城門';
      MOB_ANIM_ALIAS['妖魔堡守護塔'] = '肯特守護塔';
    }
    if (typeof MOB_ANIM_BAKED_SHADOW !== 'undefined') {
      MOB_ANIM_BAKED_SHADOW.add('妖魔堡門');
    }

    // 5. 背景備份
    if (typeof SPECIAL_AREA_BG !== 'undefined') {
      SPECIAL_AREA_BG['orc_outer'] = 'assets/area/1920x1080/風木外門區.webp';
      SPECIAL_AREA_BG['orc_inner'] = 'assets/area/1920x1080/風木內城.webp';
      SPECIAL_AREA_BG['town_orc_castle'] = 'assets/area/1920x1080/風木內城.webp';
    }
  }

  // 立即執行 (同步)，不等待 DOMContentLoaded
  ensureOrcFortressData();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureOrcFortressData);
  }
  window.ensureOrcFortressData = ensureOrcFortressData;
})();
