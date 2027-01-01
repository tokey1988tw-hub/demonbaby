// ============================================================
// js/36-relic-breakthrough.js — 👑 亞丁城遺物突破
//   武器類遺物 → 固定傷害%加成（一星+25%／二星+50%／三星+100%），沒有詞綴、沒有重置。
//   防具／飾品類遺物 → 隨機詞綴綁定制：首次突破從詞綴池隨機抽 1 種綁定，之後星級只針對同一條加值；可花費材料重置(100%成功)重骰。
//   全系統風險最高的機制：武器突破失敗直接摧毀裝備（不是降階，是消失）；防具失敗打回未突破；飾品失敗只清詞綴。
//   保底：角色全域累計突破失敗計數，滿 10 次時下一次突破必定成功（不分星級/不分裝備；100% 重置詞綴不消耗亦不累計保底）。
//         ⚠️ 一般天然成功不會清空計數——只有保底本身觸發的那次成功才歸零，失敗次數會持續累計、不因中途賭贏而被洗掉。
// ============================================================
'use strict';

const RELIC_STAR_LABELS = ['未突破', '★☆☆', '★★☆', '★★★'];
const RELIC_STAR_COLORS = ['#9ca3af', '#4ade80', '#60a5fa', '#fbbf24'];

// 武器類遺物：固定傷害%加成（不走詞綴系統），index = relicStar
const RELIC_WEAPON_STAR_BONUS = [0, 0.25, 0.50, 1.00];

// 詞綴池：僅供防具(12 選 1)與飾品(4 選 1，限爆擊向)使用，武器不使用詞綴系統。val 陣列 index 0~2 對應一星~三星的數值。
const RELIC_AFFIX_POOLS = {
  armor: [   // 防具遺物
    { key: 'physAtk', name: '⚔️ 物理攻擊', apply: 'physAtk', val: [15, 35, 60], text: v => `物理攻擊 +${v}` },
    { key: 'magicAtk', name: '🔮 魔法攻擊', apply: 'magicAtk', val: [8, 18, 30], text: v => `魔法攻擊 +${v}` },
    { key: 'str', name: '👑 力量', apply: 'str', val: [3, 7, 12], text: v => `力量 +${v}` },
    { key: 'dex', name: '🎯 敏捷', apply: 'dex', val: [3, 7, 12], text: v => `敏捷 +${v}` },
    { key: 'con', name: '🛡️ 體質', apply: 'con', val: [3, 7, 12], text: v => `體質 +${v}` },
    { key: 'int', name: '📘 智力', apply: 'int', val: [3, 7, 12], text: v => `智力 +${v}` },
    { key: 'wis', name: '✨ 精神', apply: 'wis', val: [3, 7, 12], text: v => `精神 +${v}` },
    { key: 'cha', name: '💫 魅力', apply: 'cha', val: [3, 7, 12], text: v => `魅力 +${v}` },
    { key: 'mpR', name: '🔷 回魔', apply: 'mpR', val: [5, 12, 20], text: v => `回魔 +${v}%` },
    { key: 'hpR', name: '❤️ 回血', apply: 'hpR', val: [5, 12, 20], text: v => `回血 +${v}%` },
    { key: 'resNone', name: '🛡️ 抗魔', apply: 'resNone', val: [5, 12, 20], text: v => `抗魔 +${v}%` },
    { key: 'atkSpdPct', name: '💨 攻擊速度', apply: 'atkSpdPct', val: [5, 12, 20], text: v => `攻擊速度 +${v}%` }
  ],
  accessory: [   // 飾品遺物（限爆擊向 4 選 1）
    { key: 'meleeCrit', name: '💥 物理爆率', apply: 'meleeCrit', val: [5, 12, 20], text: v => `物理爆擊率 +${v}%` },
    { key: 'magicCrit', name: '🔥 魔法爆率', apply: 'magicCrit', val: [5, 12, 20], text: v => `魔法爆擊率 +${v}%` },
    { key: 'meleeCritDmg', name: '🩸 物理爆傷', apply: 'meleeCritDmg', val: [30, 70, 120], text: v => `物理爆擊傷害 +${v}%` },
    { key: 'magicCritDmg', name: '🌋 魔法爆傷', apply: 'magicCritDmg', val: [30, 70, 120], text: v => `魔法爆擊傷害 +${v}%` }
  ]
};

const RELIC_BREAKTHROUGH_STEPS = [
  {   // 未突破(0) → 一星(1)
    successRate: 0.50, gold: 5000000,
    materials: [
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 5 },
      { id: 'sherine_crystal', name: '席琳結晶', count: 20 },
      { id: 'aden_holy_emblem', name: '亞丁聖徽', count: 3 }
    ]
  },
  {   // 一星(1) → 二星(2)
    successRate: 0.25, gold: 20000000,
    materials: [
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 15 },
      { id: 'sherine_crystal', name: '席琳結晶', count: 60 },
      { id: 'aden_holy_emblem', name: '亞丁聖徽', count: 10 }
    ]
  },
  {   // 二星(2) → 三星(3)
    successRate: 0.05, gold: 80000000,
    materials: [
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 40 },
      { id: 'sherine_crystal', name: '席琳結晶', count: 150 },
      { id: 'aden_holy_emblem', name: '亞丁聖徽', count: 30 }
    ]
  }
];

const RELIC_RESET_COST = { gold: 500000, materials: [{ id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 3 }] };
// 🔒 防具／飾品重置固定 100% 成功且不消耗突破保底（武器與遺物石無重置功能）
const RELIC_PITY_THRESHOLD = 10;   // 累計突破失敗滿此數，下一次突破必定成功（100% 重置不消耗保底）
const RELIC_PROTECT_ITEM_ID = 'item_relic_protect';   // 🛡️ v3.9.10 亞丁王室護符（防爆保護符）
const RELIC_PROTECT_GOLD_PRICE = 250000000;   // 亞丁祭壇金幣直購原價 2.5 億（享持城 8 折＝2 億）
let _relicUseProtect = false;

// ---------- 一、可突破裝備清單（僅已裝備·武器/防具/飾品類遺物皆可）----------
function getRelicTargetItem() {
  if (!_relicSelectedUid || typeof player === 'undefined' || !player) return null;
  if (player.eq) {
    for (let k in player.eq) {
      let item = player.eq[k];
      if (item && (item.uid === _relicSelectedUid || item.id === _relicSelectedUid)) return item;
    }
  }
  if (typeof rsFindStoneByUid === 'function') {
    let found = rsFindStoneByUid(_relicSelectedUid);
    if (found && found.stone) return found.stone;
  }
  return null;
}
let _relicSelectedUid = null;


// 傳回 'relicstone'(50% 滿值遺物石極限覺醒 ★55%/★★62%/★★★70%)／'weapon'／'armor'／'accessory'／null
function getRelicPoolType(it) {
  if (!it || !it.id || typeof DB === 'undefined' || !DB.items) return null;
  let d = DB.items[it.id];
  if (!d || d.relic !== true) return null;
  if (d.relicStone) return ((it.relicPowerPct || 0) >= 50 || (it.relicStar || 0) > 0) ? 'relicstone' : null;
  if (d.type === 'wpn') return 'weapon';
  if (d.type === 'arm') return 'armor';
  if (d.type === 'acc') return 'accessory';
  return null;
}
function isRelicWeaponEligible(it) { return !!getRelicPoolType(it); }   // 沿用舊函式名稱供其他檔案呼叫，語意已擴大為「任何支援的遺物類型」
// 🔒 用戶定案：武器類遺物與遺物石沒有詞綴重置功能
function isRelicResetEligible(it) {
  let pt = getRelicPoolType(it);
  return pt === 'armor' || pt === 'accessory';
}

function getRelicEligibleItems() {
  if (typeof player === 'undefined' || !player) return [];
  let out = [];
  if (player.eq) {
    for (let k in player.eq) {
      let it = player.eq[k];
      if (!it) continue;
      if (getRelicPoolType(it)) out.push(Object.assign({ slotKey: k }, it));
      if (Array.isArray(it.relicStones)) {
        for (let st of it.relicStones) {
          if (st && getRelicPoolType(st)) out.push(Object.assign({ slotKey: 'socket:' + k }, st));
        }
      }
    }
  }
  if (Array.isArray(player.inv)) {
    for (let it of player.inv) {
      if (it && DB.items[it.id] && DB.items[it.id].relicStone && getRelicPoolType(it)) {
        out.push(Object.assign({ slotKey: 'bag' }, it));
      }
    }
  }
  return out;
}

function selectRelicItem(uid) {
  _relicSelectedUid = uid;
  renderRelicBreakthroughUI();
}

function toggleRelicProtect(checked) {
  _relicUseProtect = !!checked;
  renderRelicBreakthroughUI();
}

function getRelicProtectUnitPrice() {
  return (typeof shopPrice === 'function') ? shopPrice(RELIC_PROTECT_GOLD_PRICE) : RELIC_PROTECT_GOLD_PRICE;
}

function _relicMissingBoundAffix(poolType, item, star) {
  return (poolType === 'armor' || poolType === 'accessory') && (star || 0) > 0 && !findRelicAffixDef(poolType, item && item.relicAffixKey);
}

function _relicNeedsProtect(poolType, item, star) {
  if (poolType === 'relicstone') return star > 0;   // 💎 v7.0 滿值遺物石：1★+ 失敗防降星
  if (poolType === 'weapon') return true;   // 武器遺物任何星級失敗皆會爆裝，均需護符防護
  if (poolType === 'armor') return star > 0;   // 防具 0★ 失敗本來就是 0★，不浪費護符
  if (poolType === 'accessory') return !!(star > 0 && item && item.relicAffixKey);   // 飾品已有綁定詞綴時才需護符保詞綴
  return false;
}

function buyRelicProtectTalisman(qty) {
  qty = Math.max(1, Math.min(99, Math.floor(Number(qty) || 1)));
  let unit = getRelicProtectUnitPrice();
  let total = unit * qty;
  if ((player.gold || 0) < total) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`金幣不足！購買 ${qty} 張亞丁王室護符需要 ${total.toLocaleString()} 金幣。`);
    return false;
  }
  const _run = () => {
    if ((player.gold || 0) < total) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣不足，購買已取消。');
      return false;
    }
    player.gold -= total;
    let _gi = (typeof gainItem === 'function') ? gainItem(RELIC_PROTECT_ITEM_ID, qty, false, true) : null;
    if (!_gi) {
      player.gold += total;
      if (typeof alertSysMsg === 'function') alertSysMsg(`購買失敗（可能已達持有上限），已退回 ${total.toLocaleString()} 金幣。`);
      if (typeof updateUI === 'function') updateUI();
      return false;
    }
    if (typeof logSys === 'function') logSys(`<span class="text-sky-300">🛡️ 花費 ${total.toLocaleString()} 金幣購買了【亞丁王室護符】×${qty}。</span>`);
    if (typeof saveGame === 'function') saveGame();
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    renderRelicBreakthroughUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('購買亞丁王室護符', _run) : _run();
}

// 從對應詞綴池隨機挑 1 種，回傳 key（不含數值，數值依星級即時查表，見 applyRelicAffix）
function rollRelicAffixKey(poolType) {
  let pool = RELIC_AFFIX_POOLS[poolType] || [];
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)].key;
}
function findRelicAffixDef(poolType, key) {
  return (RELIC_AFFIX_POOLS[poolType] || []).find(a => a.key === key) || null;
}

// ---------- 二、執行突破 ----------
function executeRelicBreakthrough() {
  let item = getRelicTargetItem();
  if (!item) { if (typeof alertSysMsg === 'function') alertSysMsg('請先選擇要突破的遺物！'); return false; }
  let poolType = getRelicPoolType(item);
  if (!poolType) { if (typeof alertSysMsg === 'function') alertSysMsg('此裝備無法突破！僅武器、防具、飾品類遺物可進行遺物突破。'); return false; }
  let star = item.relicStar || 0;
  if (star >= RELIC_BREAKTHROUGH_STEPS.length) { if (typeof alertSysMsg === 'function') alertSysMsg('此遺物已達最高星級「★★★」，無法再突破！'); return false; }
  // 🔒 v4.63.0 (N-2 方案 A)：已失去詞綴的飾品／防具遺物須先重置重新綁定詞綴，才可繼續突破（杜絕零風險免護符白嫖升星）
  if (_relicMissingBoundAffix(poolType, item, star)) {
    let lockMsg = '此遺物目前尚未綁定詞綴，請先使用下方「🔄 重置詞綴（100% 成功）」重新綁定詞綴後，再繼續突破！';
    if (typeof alertSysMsg === 'function') alertSysMsg(lockMsg);
    else if (typeof logSys === 'function') logSys(`<span class="text-amber-300 font-bold">🔒 ${lockMsg}</span>`);
    return false;
  }
  let step = RELIC_BREAKTHROUGH_STEPS[star];

  if (!player.relicPityCounter) player.relicPityCounter = 0;
  let forcedSuccess = player.relicPityCounter >= RELIC_PITY_THRESHOLD;
  let needsProt = _relicNeedsProtect(poolType, item, star);
  let wantProtect = !!_relicUseProtect && !forcedSuccess && needsProt;

  if ((player.gold || 0) < step.gold) { if (typeof alertSysMsg === 'function') alertSysMsg('金幣不足！需要 ' + step.gold.toLocaleString() + ' 金幣。'); return false; }
  let stepMats = (typeof classicResolveReqList === 'function') ? classicResolveReqList(step.materials) : step.materials;
  for (let mat of stepMats) {
    let have = (typeof countPlayerItem === 'function') ? countPlayerItem(mat.id) : 0;
    if (have < mat.count) { if (typeof alertSysMsg === 'function') alertSysMsg('材料不足！缺少 ' + mat.name + ' ×' + mat.count + '（目前持有：' + have + '）。'); return false; }
  }
  if (wantProtect) {
    let haveProt = (typeof countPlayerItem === 'function') ? countPlayerItem(RELIC_PROTECT_ITEM_ID) : 0;
    if (haveProt < 1) {
      if (typeof alertSysMsg === 'function') alertSysMsg('【亞丁王室護符】不足！請先購買、血祭兌換或取消勾選安全突破模式。');
      return false;
    }
  }

  const _run = () => {
    // 🛡️ 鎖內重驗（M-1）：防止非同步排隊雙擊在武器已碎、星級已變或飾品詞綴消散後以舊狀態繞過 N-2／重複扣料
    if (getRelicTargetItem() !== item || (item.relicStar || 0) !== star ||
        _relicMissingBoundAffix(poolType, item, star) ||
        ((player.relicPityCounter || 0) >= RELIC_PITY_THRESHOLD) !== forcedSuccess) return false;
    // 🔒 v4.63.0 (N-3)：全數包入 runItemTransaction，任一扣料或儲存失敗即完整回滾金幣、倉庫、裝備與保底
    if ((player.gold || 0) < step.gold) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣不足，遺物突破已取消。');
      return false;
    }
    player.gold -= step.gold;
    for (let mat of stepMats) {
      if (typeof consumePlayerItem !== 'function' || !consumePlayerItem(mat.id, mat.count)) {
        if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('材料扣除失敗，遺物突破已取消。');
        return false;
      }
    }
    if (wantProtect && (typeof consumePlayerItem !== 'function' || !consumePlayerItem(RELIC_PROTECT_ITEM_ID, 1))) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('護符扣除失敗，遺物突破已取消。');
      return false;
    }

    let target = item;
    if (poolType === 'relicstone' && (item.cnt || 1) > 1) {
      target = Object.assign({}, item, {
        uid: (typeof uid === 'function' ? uid() : ('rs_bt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6))),
        cnt: 1
      });
      delete target.relicStones;
      item.cnt -= 1;
      player.inv.push(target);
      let selNew = () => { _relicSelectedUid = target.uid; };
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(selNew, [], true)) selNew();
    }

    let itemName = (typeof DB !== 'undefined' && DB.items[target.id] && DB.items[target.id].n) || target.id;
    let success = forcedSuccess || (Math.random() < step.successRate);

    if (success) {
      target.relicStar = star + 1;
      if (forcedSuccess) player.relicPityCounter = 0;   // 🔒 只有保底本身觸發的成功才歸零；一般天然成功不清空計數(失敗次數持續累計，不會被中途賭贏一次洗掉)
      let bonusText;
      if (poolType === 'relicstone') {
        let _nxtPct = (typeof RELIC_STONE_STAR_PCTS !== 'undefined' && RELIC_STONE_STAR_PCTS[star + 1]) || (50 + (star + 1) * 6);
        bonusText = `遺物石效能上限突破至 ${_nxtPct}%！`;
      } else if (poolType === 'weapon') {
        bonusText = `武器傷害 +${Math.round(RELIC_WEAPON_STAR_BONUS[star + 1] * 100)}%`;
      } else {
        if (star === 0) target.relicAffixKey = rollRelicAffixKey(poolType);   // 🎲 首次突破(未突破→一星)才隨機綁定詞綴，之後二/三星沿用同一條只加值
        let affDef = findRelicAffixDef(poolType, target.relicAffixKey);
        bonusText = `綁定詞綴：${affDef ? affDef.name : '（詞綴解析失敗）'}`;
      }
      let msg = forcedSuccess
        ? `👑 保底發動！${itemName} 必定突破成功，晉升為【${RELIC_STAR_LABELS[star + 1]}】！${bonusText}（本次免耗王室護符）`
        : `👑 突破成功！${itemName} 晉升為【${RELIC_STAR_LABELS[star + 1]}】！${bonusText}`;
      if (typeof logSys === 'function') logSys(`<span style="color:${RELIC_STAR_COLORS[star + 1]};font-weight:bold;">${msg}</span>`);
    } else {
      player.relicPityCounter += 1;
      if (wantProtect) {
        if (poolType === 'relicstone') {
          if (typeof logSys === 'function') logSys(`<span class="text-sky-300 font-bold">🛡️ 安全突破發動！${itemName} 維持【${RELIC_STAR_LABELS[star]}】不降星。（累計失敗 ${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}）</span>`);
        } else if (poolType === 'weapon') {
          // 🛡️ v3.9.10 安全突破模式：武器遺物絕不銷毀！改為降 1 星（0★ 維持 0★）
          let newStar = Math.max(0, star - 1);
          target.relicStar = newStar;
          if (typeof logSys === 'function') logSys(`<span class="text-sky-300 font-bold">🛡️ 安全突破發動！${itemName} 逃過粉碎命運，保留裝備並變為【${RELIC_STAR_LABELS[newStar]}】。（累計失敗 ${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}，滿 ${RELIC_PITY_THRESHOLD} 次保底必成功）</span>`);
        } else if (poolType === 'armor') {
          // 🛡️ v3.9.10 安全突破模式：防具遺物不歸零，降 1 星但保底 1★ 並保留既有詞綴
          let newStar = star > 0 ? Math.max(1, star - 1) : 0;
          target.relicStar = newStar;
          if (typeof logSys === 'function') logSys(`<span class="text-sky-300 font-bold">🛡️ 安全突破發動！${itemName} 未被打回未突破，星級維持【${RELIC_STAR_LABELS[newStar]}】並保留綁定詞綴。（累計失敗 ${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}）</span>`);
        } else {
          // 🛡️ v3.9.10 安全突破模式：飾品遺物星級與既有詞綴雙重保留
          if (typeof logSys === 'function') logSys(`<span class="text-sky-300 font-bold">🛡️ 安全突破發動！${itemName} 星級【${RELIC_STAR_LABELS[star]}】與綁定詞綴全數保留。（累計失敗 ${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}）</span>`);
        }
      } else if (poolType === 'relicstone') {
        let newStar = Math.max(0, star - 1);
        target.relicStar = newStar;
        if (typeof logSys === 'function') logSys(`<span class="text-amber-400 font-bold">💥 突破失敗……${itemName} 保留 50% 本體未損毀，突破星級變為【${RELIC_STAR_LABELS[newStar]}】。（累計失敗 ${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}）</span>`);
      } else if (poolType === 'weapon') {
        // 🔒 用戶定案：一般模式武器類遺物失敗會直接消失（不是降星，是徹底損毀）
        if (typeof rsRecoverStonesOnDestroy === 'function') rsRecoverStonesOnDestroy(target, '突破保石');
        let slotKey = null;
        for (let k in player.eq) { if (player.eq[k] === target) { slotKey = k; break; } }
        if (slotKey) delete player.eq[slotKey];
        // 🛡️ 延後至交易提交成功才清空選取，避免儲存失敗回滾時失去原武器選取狀態
        let clearSel = () => { _relicSelectedUid = null; };
        if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(clearSel, [], true)) clearSel();
        if (typeof logSys === 'function') logSys(`<span class="text-red-500 font-bold">💥 突破失敗……${itemName} 在儀式中徹底粉碎，永遠消失了。（累計失敗 ${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}，滿 ${RELIC_PITY_THRESHOLD} 次保底必成功）</span>`);
      } else if (poolType === 'armor') {
        // 🔒 用戶定案：一般模式防具類遺物失敗不會摧毀裝備，但星級與綁定詞綴都會消失，打回未突破(0星)
        target.relicStar = 0;
        target.relicAffixKey = null;
        if (typeof logSys === 'function') logSys(`<span class="text-red-500 font-bold">💥 突破失敗……${itemName} 沒有損毀，但星級與綁定詞綴全部消散，打回【未突破】。（累計失敗 ${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}，滿 ${RELIC_PITY_THRESHOLD} 次保底必成功）</span>`);
      } else {
        // 🔒 用戶定案：一般模式飾品類遺物失敗不會摧毀裝備，只有綁定詞綴消失，星級保留
        target.relicAffixKey = null;
        if (typeof logSys === 'function') logSys(`<span class="text-red-500 font-bold">💥 突破失敗……${itemName} 沒有損毀，但綁定的詞綴消散了，變回未綁定狀態（星級維持【${RELIC_STAR_LABELS[star]}】，請先用重置 100% 重新綁定詞綴後才可繼續突破）。（累計失敗 ${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}，滿 ${RELIC_PITY_THRESHOLD} 次保底必成功）</span>`);
      }
    }
    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof renderTabs === 'function') renderTabs();
    if (typeof updateUI === 'function') updateUI();
    renderRelicBreakthroughUI();
    return success;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('遺物突破', _run) : _run();
}

// ---------- 二之二、執行重置（重骰詞綴種類，星級/數值不受影響·僅限防具/飾品）----------
function executeRelicReset() {
  let item = getRelicTargetItem();
  if (!item) { if (typeof alertSysMsg === 'function') alertSysMsg('請先選擇要重置的遺物！'); return false; }
  if (!isRelicResetEligible(item)) { if (typeof alertSysMsg === 'function') alertSysMsg('武器類遺物沒有重置功能！僅防具、飾品類遺物可以重置詞綴。'); return false; }
  let poolType = getRelicPoolType(item);
  if (!item.relicStar) { if (typeof alertSysMsg === 'function') alertSysMsg('此遺物尚未突破，沒有詞綴可以重置！'); return false; }

  if ((player.gold || 0) < RELIC_RESET_COST.gold) { if (typeof alertSysMsg === 'function') alertSysMsg('金幣不足！需要 ' + RELIC_RESET_COST.gold.toLocaleString() + ' 金幣。'); return false; }
  let resetMats = (typeof classicResolveReqList === 'function') ? classicResolveReqList(RELIC_RESET_COST.materials) : RELIC_RESET_COST.materials;
  for (let mat of resetMats) {
    let have = (typeof countPlayerItem === 'function') ? countPlayerItem(mat.id) : 0;
    if (have < mat.count) { if (typeof alertSysMsg === 'function') alertSysMsg('材料不足！缺少 ' + mat.name + ' ×' + mat.count + '（目前持有：' + have + '）。'); return false; }
  }

  const _run = () => {
    // 🛡️ 鎖內重驗（M-1）：確認目標遺物與星級仍有效
    if (getRelicTargetItem() !== item || !item.relicStar || !isRelicResetEligible(item)) return false;
    // 🔒 v4.63.0 (N-3)：包入 runItemTransaction，扣料或儲存失敗即完整回滾
    if ((player.gold || 0) < RELIC_RESET_COST.gold) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣不足，詞綴重置已取消。');
      return false;
    }
    player.gold -= RELIC_RESET_COST.gold;
    for (let mat of resetMats) {
      if (typeof consumePlayerItem !== 'function' || !consumePlayerItem(mat.id, mat.count)) {
        if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('材料扣除失敗，詞綴重置已取消。');
        return false;
      }
    }

    let itemName = (typeof DB !== 'undefined' && DB.items[item.id] && DB.items[item.id].n) || item.id;
    // 🔒 v4.62.8 (N-1)：詞綴重置固定 100% 成功，不消耗亦不改動突破保底計數 (relicPityCounter)
    item.relicAffixKey = rollRelicAffixKey(poolType);
    let affDef = findRelicAffixDef(poolType, item.relicAffixKey);
    let msg = `🔄 重置成功！${itemName} 新詞綴：${affDef ? affDef.name : '（解析失敗）'}`;
    if (typeof logSys === 'function') logSys(`<span style="color:${RELIC_STAR_COLORS[item.relicStar]};font-weight:bold;">${msg}</span>`);
    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof renderTabs === 'function') renderTabs();
    if (typeof updateUI === 'function') updateUI();
    renderRelicBreakthroughUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('遺物詞綴重置', _run) : _run();
}

// ---------- 三、渲染 UI ----------
function renderRelicBreakthroughUI(targetContainer) {
  if (typeof _deferItemTransactionEffect === 'function' && _deferItemTransactionEffect(renderRelicBreakthroughUI, arguments)) return;
  let cont = targetContainer || document.getElementById('interaction-content') || document.getElementById('town-interaction-container');
  if (!cont) return;
  if (typeof player === 'undefined' || !player) return;
  if (!player.relicPityCounter) player.relicPityCounter = 0;

  let items = getRelicEligibleItems();
  if (!_relicSelectedUid && items.length > 0) _relicSelectedUid = items[0].uid || items[0].id;
  let selectedItem = getRelicTargetItem();
  let pity = Math.min(RELIC_PITY_THRESHOLD, player.relicPityCounter || 0);
  let pityReady = (player.relicPityCounter || 0) >= RELIC_PITY_THRESHOLD;
  let pityPct = Math.round((pity / RELIC_PITY_THRESHOLD) * 100);
  let haveProt = (typeof countPlayerItem === 'function') ? countPlayerItem(RELIC_PROTECT_ITEM_ID) : 0;
  let protPrice = getRelicProtectUnitPrice();

  let pityBarHtml = `
    <div style="background:rgba(15,23,42,0.75);border:1px solid ${pityReady ? '#f59e0b' : '#334155'};border-radius:6px;padding:8px 10px;margin:8px 0;">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:4px;">
        <span style="color:${pityReady ? '#fde047' : '#cbd5e1'};font-weight:bold;">🔥 突破保底進度：${player.relicPityCounter}/${RELIC_PITY_THRESHOLD}</span>
        <span style="color:${pityReady ? '#4ade80' : '#94a3b8'};font-size:11px;">${pityReady ? '✨ 下次突破 100% 必定成功（自動免耗王室護符）' : '自然成功不歸零，累計失敗 10 次必成'}</span>
      </div>
      <div style="height:7px;background:#1e293b;border-radius:99px;overflow:hidden;">
        <div style="width:${pityPct}%;height:100%;background:${pityReady ? 'linear-gradient(90deg,#f59e0b,#fde047)' : 'linear-gradient(90deg,#ef4444,#f59e0b)'};transition:width .2s;"></div>
      </div>
    </div>
  `;

  let itemListHtml = items.length ? items.map(it => {
    let d = (typeof DB !== 'undefined' && DB.items[it.id]) || {};
    let star = it.relicStar || 0;
    let isSel = (it.uid === _relicSelectedUid || it.id === _relicSelectedUid);
    return `
      <div onclick="selectRelicItem('${it.uid || it.id}')" style="padding:6px 8px;border-radius:4px;cursor:pointer;border:1px solid ${isSel ? '#f59e0b' : '#374151'};background:${isSel ? 'rgba(245,158,11,0.18)' : 'rgba(31,41,55,0.5)'};margin-bottom:4px;">
        <div style="font-size:13px;color:#d1d5db;">${d.n || it.id}</div>
        <div style="font-size:11px;color:${RELIC_STAR_COLORS[star]};font-weight:bold;">${RELIC_STAR_LABELS[star]}</div>
      </div>
    `;
  }).join('') : '<div style="color:#6b7280;font-size:13px;padding:12px;text-align:center;">身上沒有裝備武器、防具或飾品類遺物。</div>';

  let detailHtml;
  if (selectedItem && getRelicPoolType(selectedItem)) {
    let poolType = getRelicPoolType(selectedItem);
    let sd = (typeof DB !== 'undefined' && DB.items[selectedItem.id]) || {};
    let star = selectedItem.relicStar || 0;
    let isMax = star >= RELIC_BREAKTHROUGH_STEPS.length;
    let isStoneSel = (poolType === 'relicstone');
    let isWeaponSel = (poolType === 'weapon');
    let isArmorSel = (poolType === 'armor');
    let missingAffix = _relicMissingBoundAffix(poolType, selectedItem, star);
    let needsProt = _relicNeedsProtect(poolType, selectedItem, star);
    let willUseProt = _relicUseProtect && !pityReady && needsProt;
    let affLine;
    if (isStoneSel) {
      let curStonePct = (typeof RELIC_STONE_STAR_PCTS !== 'undefined' && RELIC_STONE_STAR_PCTS[star]) || ([50, 55, 62, 70][star] || 50);
      affLine = star === 0
        ? `<div style="font-size:12px;color:#6b7280;margin-top:4px;">滿值 50% 遺物石極限覺醒：突破成功可解放更高效能上限（★55%／★★62%／★★★70%）。</div>`
        : `<div style="font-size:13px;color:#4ade80;margin-top:4px;">遺物石效能上限：<b>${curStonePct}%</b></div>`;
    } else if (isWeaponSel) {
      affLine = star === 0
        ? `<div style="font-size:12px;color:#6b7280;margin-top:4px;">尚未突破，突破成功時固定獲得對應星級的武器傷害加成。</div>`
        : `<div style="font-size:13px;color:#4ade80;margin-top:4px;">武器傷害加成：<b>+${Math.round(RELIC_WEAPON_STAR_BONUS[star] * 100)}%</b></div>`;
    } else {
      let affDef = star > 0 ? findRelicAffixDef(poolType, selectedItem.relicAffixKey) : null;
      affLine = star === 0
        ? `<div style="font-size:12px;color:#6b7280;margin-top:4px;">尚未突破，突破成功時將從詞綴池隨機綁定 1 種效果。</div>`
        : (affDef
            ? `<div style="font-size:13px;color:#4ade80;margin-top:4px;">綁定詞綴：<b>${affDef.name}</b>（${affDef.text(affDef.val[star - 1])}）</div>`
            : `<div style="font-size:13px;color:#f87171;margin-top:4px;">⚠️ 尚未綁定詞綴，請先使用下方「重置詞綴」重新綁定後再繼續突破。</div>`);
    }
    let riskLine;
    if (willUseProt) {
      riskLine = isStoneSel
        ? `🛡️ 安全突破模式：失敗時本體不損毀，並維持目前星級不降星。`
        : isWeaponSel
          ? `🛡️ 安全突破模式：失敗時武器<b>絕不損毀</b>，保留裝備並降 1 星（0★ 維持 0★）。`
          : isArmorSel
            ? `🛡️ 安全突破模式：失敗時不打回 0★，星級降 1 星（最低保底 ★☆☆）且保留綁定詞綴。`
            : `🛡️ 安全突破模式：失敗時星級與既有綁定詞綴全數保留。`;
    } else {
      riskLine = isStoneSel
        ? `一般模式失敗保留 50% 本體不損毀，但突破星級降 1 星（0★ 維持 0★）。`
        : isWeaponSel
          ? `⚠️ 一般模式突破失敗，此遺物將<b>直接消失</b>（可勾選下方亞丁王室護符防爆）。`
          : isArmorSel
            ? `一般模式失敗不會損毀裝備，但星級與綁定詞綴會全數消失並打回未突破。`
            : `一般模式失敗不會損毀裝備，但綁定的詞綴會消失（星級維持不變，需先重置綁回詞綴後才可再突破）。`;
    }
    let riskBg = willUseProt ? 'rgba(12,74,110,0.35)' : 'rgba(127,29,29,0.25)';
    let riskBorder = willUseProt ? '#38bdf8' : '#dc2626';
    let riskColor = willUseProt ? '#bae6fd' : '#fca5a5';
    detailHtml = `
      <div style="font-size:15px;font-weight:bold;color:#fde047;border-bottom:1px solid #4b5563;padding-bottom:6px;margin-bottom:8px;">
        ${sd.n || selectedItem.id}
      </div>
      <div style="margin-bottom:6px;">
        <span style="font-size:13px;color:#9ca3af;">目前星級：</span>
        <span style="font-size:16px;font-weight:bold;color:${RELIC_STAR_COLORS[star]};">${RELIC_STAR_LABELS[star]}</span>
        ${!isMax ? `<span style="font-size:13px;color:#6b7280;"> → </span><span style="font-size:16px;font-weight:bold;color:${RELIC_STAR_COLORS[star + 1]};">${RELIC_STAR_LABELS[star + 1]}</span>` : ''}
      </div>
      ${affLine}
      ${pityBarHtml}
      <div style="background:${riskBg};border:1px solid ${riskBorder};border-radius:6px;padding:8px;margin-bottom:8px;font-size:12px;color:${riskColor};">
        ${riskLine}${isRelicResetEligible(selectedItem) ? ' 重置固定 100% 成功。' : ''}
      </div>
    `;
    if (isMax) {
      detailHtml += `<div style="color:#fbbf24;font-size:13px;padding:10px;background:rgba(251,191,36,0.1);border-radius:6px;">✨ 此遺物已達最高星級「★★★」，無法再突破。</div>`;
    } else if (missingAffix) {
      detailHtml += `
        <div style="color:#fcd34d;font-size:12.5px;padding:10px 12px;background:rgba(120,53,15,0.38);border:1px solid #f59e0b;border-radius:6px;line-height:1.5;">
          🔒 <b>此遺物目前處於未綁定詞綴狀態，暫無法繼續突破。</b><br/>
          請先點擊下方「🔄 重置詞綴（100% 成功）」重新綁定詞綴後，即可解鎖下一星級突破。
        </div>
        <button type="button" disabled style="width:100%;margin-top:8px;padding:10px;border-radius:6px;cursor:not-allowed;background:#374151;border:1px solid #4b5563;color:#9ca3af;font-weight:bold;font-size:13px;">
          🔒 請先重置重新綁定詞綴後再突破
        </button>
      `;
    } else {
      let step = RELIC_BREAKTHROUGH_STEPS[star];
      let stepMats = (typeof classicResolveReqList === 'function') ? classicResolveReqList(step.materials) : step.materials;
      let matHtml = stepMats.map(mat => {
        let have = (typeof countPlayerItem === 'function') ? countPlayerItem(mat.id) : 0;
        let ok = have >= mat.count;
        return `<span style="color:${ok ? '#34d399' : '#f87171'};margin-right:10px;display:inline-block;margin-bottom:2px;">${mat.name} ${have}/${mat.count}</span>`;
      }).join('');
      let protNote = pityReady
        ? '（目前保底必成，本次自動免耗王室護符）'
        : (!needsProt ? '（目前星級／狀態失敗無額外損失，自動免耗王室護符）' : '（每次嘗試消耗 1 張：武器防爆改降 1 星／防具保底 1★ 留詞綴／飾品留詞綴／遺物石不降星）');
      let btnBg = pityReady
        ? 'linear-gradient(135deg, #d97706, #92400e)'
        : (willUseProt ? 'linear-gradient(135deg, #0369a1, #1e3a8a)' : 'linear-gradient(135deg, #7c2d12, #450a0a)');
      let btnBorder = pityReady ? '#fde047' : (willUseProt ? '#7dd3fc' : '#fca5a5');
      let btnText = pityReady
        ? '✨ 發動保底・100% 必定突破'
        : (willUseProt ? '🛡️ 安全突破（亞丁王室護符防爆）' : '👑 賭上一切，開始突破');
      detailHtml += `
        <div style="background:rgba(20,18,25,0.8);border:1px solid #4b5563;border-radius:6px;padding:10px;">
          <div style="font-size:12px;color:#d1d5db;margin-bottom:4px;">成功率：<span style="color:#fbbf24;font-weight:bold;">${pityReady ? '100%' : (step.successRate * 100).toFixed(0) + '%'}</span></div>
          <div style="font-size:12px;color:#d1d5db;margin-bottom:4px;">金幣消耗：<span style="color:#fde047;font-weight:bold;">${step.gold.toLocaleString()}</span>（持有：${(player.gold || 0).toLocaleString()}）</div>
          <div style="font-size:12px;margin-top:6px;">${matHtml}</div>
        </div>
        <div style="background:rgba(15,23,42,0.75);border:1px solid ${willUseProt ? '#38bdf8' : '#475569'};border-radius:6px;padding:8px 10px;margin-top:8px;">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#e2e8f0;cursor:pointer;">
            <input type="checkbox" ${_relicUseProtect ? 'checked' : ''} onchange="toggleRelicProtect(this.checked)">
            <span>🛡️ 啟用【安全突破模式】（亞丁王室護符 ×1） <b style="color:${haveProt > 0 ? '#34d399' : '#f87171'};">（持有 ${haveProt} 張）</b></span>
          </label>
          <div style="font-size:11px;color:#94a3b8;margin-top:3px;">${protNote}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:6px;padding-top:6px;border-top:1px solid #334155;">
            <span style="font-size:11px;color:#cbd5e1;">祭壇直購：<b style="color:#fde047;">${protPrice.toLocaleString()}</b> 金幣／張（或妖魔堡血祭 150,000 滴）</span>
            <div style="display:flex;gap:4px;">
              <button type="button" onclick="buyRelicProtectTalisman(1)" style="padding:2px 8px;border-radius:4px;font-size:11px;font-weight:bold;cursor:pointer;border:1px solid #0284c7;background:#0c4a6e;color:#bae6fd;">買 ×1</button>
              <button type="button" onclick="buyRelicProtectTalisman(5)" style="padding:2px 8px;border-radius:4px;font-size:11px;font-weight:bold;cursor:pointer;border:1px solid #0284c7;background:#0c4a6e;color:#bae6fd;">買 ×5</button>
            </div>
          </div>
        </div>
        <button onclick="executeRelicBreakthrough()" style="width:100%;margin-top:10px;padding:10px;border-radius:6px;cursor:pointer;background:${btnBg};border:1px solid ${btnBorder};color:#fff;font-weight:bold;font-size:14px;">
          ${btnText}
        </button>
      `;
    }
    if (star > 0 && isRelicResetEligible(selectedItem)) {
      let resetMats = (typeof classicResolveReqList === 'function') ? classicResolveReqList(RELIC_RESET_COST.materials) : RELIC_RESET_COST.materials;
      let rMatHtml = resetMats.map(mat => {
        let have = (typeof countPlayerItem === 'function') ? countPlayerItem(mat.id) : 0;
        let ok = have >= mat.count;
        return `<span style="color:${ok ? '#34d399' : '#f87171'};margin-right:10px;">${mat.name} ${have}/${mat.count}</span>`;
      }).join('');
      detailHtml += `
        <div style="background:rgba(20,18,25,0.8);border:1px solid #4b5563;border-radius:6px;padding:10px;margin-top:10px;">
          <div style="font-size:12px;font-weight:bold;color:#93c5fd;margin-bottom:4px;">🔄 重置詞綴（星級不變，只重骰種類·固定 100% 成功）</div>
          <div style="font-size:12px;color:#d1d5db;margin-bottom:4px;">金幣：<span style="color:#fde047;">${RELIC_RESET_COST.gold.toLocaleString()}</span></div>
          <div style="font-size:12px;margin-bottom:8px;">${rMatHtml}</div>
          <button onclick="executeRelicReset()" style="width:100%;padding:8px;border-radius:6px;cursor:pointer;background:#1e3a8a;border:1px solid #93c5fd;color:#fff;font-weight:bold;font-size:13px;">
            🔄 重置詞綴
          </button>
        </div>
      `;
    } else if (star > 0 && isWeaponSel) {
      detailHtml += `<div style="font-size:11px;color:#6b7280;margin-top:10px;padding:8px;background:rgba(31,41,55,0.5);border-radius:6px;">⚠️ 武器類遺物沒有重置功能，傷害加成為固定值，請謹慎突破。</div>`;
    }
  } else {
    detailHtml = `${pityBarHtml}<div style="color:#9ca3af;font-size:13px;">請從左側列表選擇欲突破的武器、防具或飾品類遺物。</div>`;
  }

  let html = `
  <div style="max-width:900px;margin:0 auto;font-family:inherit;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div>
        <div style="font-size:20px;font-weight:bold;color:#fbbf24;">👑 亞丁遺物祭壇</div>
        <div style="font-size:12px;color:#9ca3af;margin-top:2px;">遺物突破：★☆☆→★★☆→★★★ · 可啟用【亞丁王室護符】安全突破防爆 · 累計失敗 10 次保底必成</div>
      </div>
      <button onclick="closeNpcInteraction()" style="background:#374151;border:none;color:#d1d5db;padding:4px 10px;border-radius:4px;cursor:pointer;">✕ 關閉</button>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:12px;">
      <div style="background:rgba(20,18,25,0.8);border:1px solid #4b5563;border-radius:6px;padding:10px;">
        <div style="font-size:13px;font-weight:bold;color:#fbbf24;margin-bottom:8px;">選擇要突破的遺物 (${items.length})</div>
        <div style="max-height:420px;overflow-y:auto;">${itemListHtml}</div>
      </div>
      <div style="background:rgba(20,18,25,0.8);border:1px solid #4b5563;border-radius:6px;padding:12px;">
        ${detailHtml}
      </div>
    </div>
  </div>
  `;

  cont.innerHTML = html;
  cont.classList.remove('hidden');
}

// Global expose
if (typeof window !== 'undefined') {
  window.renderRelicBreakthroughUI = renderRelicBreakthroughUI;
  window.executeRelicBreakthrough = executeRelicBreakthrough;
  window.executeRelicReset = executeRelicReset;
  window.selectRelicItem = selectRelicItem;
  window.toggleRelicProtect = toggleRelicProtect;
  window.buyRelicProtectTalisman = buyRelicProtectTalisman;
  window.getRelicProtectUnitPrice = getRelicProtectUnitPrice;
  window.getRelicTargetItem = getRelicTargetItem;
  window.getRelicPoolType = getRelicPoolType;
  window.findRelicAffixDef = findRelicAffixDef;
  window.RELIC_AFFIX_POOLS = RELIC_AFFIX_POOLS;
  window.RELIC_STAR_LABELS = RELIC_STAR_LABELS;
  window.RELIC_STAR_COLORS = RELIC_STAR_COLORS;
  window.RELIC_PITY_THRESHOLD = RELIC_PITY_THRESHOLD;
}


// ============================================================
// 🏰 亞丁城攻城戰 (Aden Castle Siege) 地圖資料與出怪池 (DB.maps & DB.mobs 注入)
// ============================================================
(function initAdenCastleSiegeData() {
  function ensureAdenCastleData() {
    if (typeof DB === 'undefined') return;
    if (!DB.maps) DB.maps = {};
    if (!DB.mobs) DB.mobs = {};
    if (!DB.towns) DB.towns = {};

    // 1. 亞丁城攻城守軍與建築 (完整 siege 結構，比照前幾座城的規格)
    if (!DB.mobs['aden_gate']) {
      DB.mobs['aden_gate'] = {
        n: '亞丁城門', lv: 1, s: 'L', hp: 75000, curHp: 75000,
        ac: 15, mr: 0, dr: 10, atkSpd: 2, dmg: [0, 0], db: 0, hit: 0,
        beh: '被動', race: '建築', boss: true, siegeEnemy: true,
        siege: { fixed: true, hp: 75000, ac: 15, mr: 0, dr: 10 },
        spr: '241', exp: 13000, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['aden_tower']) {
      DB.mobs['aden_tower'] = {
        n: '亞丁守護塔', lv: 1, s: 'L', hp: 65000, curHp: 65000,
        ac: 15, mr: 0, dr: 14, atkSpd: 2, dmg: [0, 0], db: 0, hit: 0,
        beh: '被動', race: '建築', boss: true, siegeEnemy: true,
        siege: { fixed: true, hpPerLv: 650, hp: 65000, ac: 15, mr: 0, dr: 14 },
        spr: '240', exp: 65000, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['aden_guard']) {
      DB.mobs['aden_guard'] = {
        n: '亞丁城守衛', lv: 65, s: 'S', hp: 4600, curHp: 4600,
        ac: -28, mr: 34, atkSpd: 1.0, dmg: [1, 13], db: 62, hit: 40,
        beh: '主動', race: '人形', siegeEnemy: true,
        siege: { hpC: 62, acBase: -28, mrBase: 34, dmgSides: 13, hitBase: 13 },
        spr: '1254', exp: 4400, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['aden_knight']) {
      DB.mobs['aden_knight'] = {
        n: '亞丁聖騎士', lv: 65, s: 'S', hp: 4000, curHp: 4000,
        ac: -24, mr: 30, atkSpd: 0.85, dmg: [1, 17], db: 64, hit: 38,
        beh: '主動', race: '人形', siegeEnemy: true,
        siege: { hpC: 56, acBase: -24, mrBase: 30, dmgSides: 17, hitBase: 15 },
        spr: '1256', exp: 4300, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['aden_mage']) {
      DB.mobs['aden_mage'] = {
        n: '亞丁宮廷法師', lv: 65, s: 'S', hp: 2900, curHp: 2900,
        ac: -16, mr: 48, atkSpd: 1.3, dmg: [1, 15], db: 58, hit: 34,
        beh: '主動', magic: true, race: '人形', siegeEnemy: true,
        siege: { hpC: 40, acBase: -16, mrBase: 48, dmgSides: 15, hitBase: 12 },
        spr: '1278', exp: 4600, goldMin: 0, goldMax: 0
      };
    }

    // 2. 出怪池注入 (強制寫入)
    DB.maps['aden_outer'] = ['aden_guard', 'aden_knight', 'aden_mage', 'aden_gate'];
    DB.maps['aden_inner'] = ['aden_guard', 'aden_knight', 'aden_mage', 'aden_tower'];

    // 3. 亞丁城堡內殿城鎮資料 (攻城獲勝後開放)
    if (!DB.towns['town_aden_castle']) {
      DB.towns['town_aden_castle'] = {
        id: 'town_aden_castle',
        n: '亞丁城',
        title: '亞丁城內殿',
        npcs: [
          { id: 'npc_relic_master', n: '突破大師 · 賽菈', title: '遺物突破祭壇', type: 'craft', spr: '3227' },
          { id: 'npc_wh_aden_castle', n: '巴血', title: '倉庫', type: 'warehouse', spr: '1307' },
          { id: 'npc_aden_guard_captain', n: '亞丁城守衛隊長', title: '城堡護衛', type: 'castleguard', spr: '3858' },
          { id: 'npc_esti', n: '依詩蒂', title: '血盟管理', type: 'pledge', spr: '3227' },
          { id: 'npc_hert', n: '赫特', title: '魔物追蹤', type: 'quest', spr: '1049' }
        ]
      };
    }

    // 4. 動畫別名支援
    if (typeof MOB_ANIM_NAMES !== 'undefined') {
      ['亞丁城守衛', '亞丁聖騎士', '亞丁宮廷法師', '亞丁城門', '亞丁守護塔'].forEach(n => MOB_ANIM_NAMES.add(n));
    }
    if (typeof MOB_ANIM_ALIAS !== 'undefined') {
      MOB_ANIM_ALIAS['亞丁城守衛'] = '玩家男騎士';
      MOB_ANIM_ALIAS['亞丁聖騎士'] = '玩家男戰士';
      MOB_ANIM_ALIAS['亞丁宮廷法師'] = '玩家男法師';
      MOB_ANIM_ALIAS['亞丁城門'] = '肯特城門';
      MOB_ANIM_ALIAS['亞丁守護塔'] = '肯特守護塔';
    }
    if (typeof MOB_ANIM_BAKED_SHADOW !== 'undefined') {
      MOB_ANIM_BAKED_SHADOW.add('亞丁城門');
    }

    // 5. 背景備份
    if (typeof SPECIAL_AREA_BG !== 'undefined') {
      SPECIAL_AREA_BG['aden_outer'] = 'assets/area/1920x1080/肯特外門區.webp';
      SPECIAL_AREA_BG['aden_inner'] = 'assets/area/1920x1080/肯特內城.webp';
      SPECIAL_AREA_BG['town_aden_castle'] = 'assets/area/1920x1080/風木內城.webp';
    }
  }

  // 立即執行 (同步)，不等待 DOMContentLoaded
  ensureAdenCastleData();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureAdenCastleData);
  }
  window.ensureAdenCastleData = ensureAdenCastleData;
})();
