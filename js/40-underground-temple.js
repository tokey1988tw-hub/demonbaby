// ============================================================
// js/40-underground-temple.js — 🔥 超終局雙魔域《傲慢之塔地下神殿 × 燃燒的炎魔要塞》
//   遞進式解鎖與入場規則：
//     1. 【傲慢地下神殿・外圍祭壇】：前置需擊敗支配頂樓「邪惡的鐮刀死神」（或持有「夢幻的支配者之塔傳送符」＋通關傲慢100F）；
//        由地下神殿外進入時消耗【地下神殿移動卷軸】×1（持夢幻傳送符改扣 100 萬金幣免耗卷）。
//     2. 【傲慢地下神殿・魔神內殿】：擊敗外圍祭壇精英頭目「火焰之影的魔神」後開放，終極 BOSS 為新版 HD「火焰之影」。
//        全神殿套用【地下神殿詛咒】（最終全傷害 -18%、藥水回復 -20%、全抗性 -15%）；擊破七色「魔神之眼」可得魔族覺醒藥水或限時強力 Buff，
//        進階聖物【狂信徒的十字架 1～8 階 → 魔神的十字架 → 祝福的魔神的十字架】達 9 階起永久免疫所有詛咒並解鎖地下神殿瞬移！
//     3. 【燃燒的炎魔要塞・外域】：擊敗「火焰之影」後解鎖赫歐斯封印，全套新版 24xxx HD 炎魔軍團出沒，頭目為「炎魔・封印魔繭」。
//     4. 【燃燒的炎魔要塞・煉獄玉座】：擊碎封印魔繭後開放！終極 BOSS【炎魔】採史詩三階段無縫變身連戰：
//        ① 封印魔繭 (24432) → ② 魔紋覺醒 (24235, Lv111) → ③ 煉獄真身 (24275, Lv112)！
//   新增雙工匠（傲慢之塔 1 樓）：
//     - 「烏布尼（地下神殿聖物製作）」：卷軸合成、魔族覺醒藥水、魔神的十字架 1～10 階進階、神話盾牌【埃癸斯之盾】＆【覺醒】鍛造
//     - 「赫克托爾（燃燒的炎魔要塞工匠）」：【古代魔神四件套】與【覺醒四件套】重度稀缺鍛造、炎魔核心煉化
//   ⚠️ 嚴格遵守席琳規則：所有普通世界掉落表絕不含席琳結晶／遺物席琳結晶（僅由引擎席琳／瘋狂席琳世界專屬掉落）。
// ============================================================
'use strict';

// ============================================================
// 一、聖物【魔神的十字架 1～10 階】數值與神殿／要塞常數
// ============================================================
const UT_CROSS_TIERS = [
  { tier: 1,  id: 'relic_fanatic_cross_1',  ac: 0, dr: 0, hit: 1,  abnRes: 0,  expPct: 2,  domainDmgPct: 3,  globalDmgPct: 0, curseImmune: false },
  { tier: 2,  id: 'relic_fanatic_cross_2',  ac: 0, dr: 0, hit: 2,  abnRes: 0,  expPct: 4,  domainDmgPct: 5,  globalDmgPct: 0, curseImmune: false },
  { tier: 3,  id: 'relic_fanatic_cross_3',  ac: 0, dr: 0, hit: 3,  abnRes: 2,  expPct: 6,  domainDmgPct: 7,  globalDmgPct: 0, curseImmune: false },
  { tier: 4,  id: 'relic_fanatic_cross_4',  ac: 0, dr: 0, hit: 4,  abnRes: 4,  expPct: 8,  domainDmgPct: 9,  globalDmgPct: 0, curseImmune: false },
  { tier: 5,  id: 'relic_fanatic_cross_5',  ac: 1, dr: 0, hit: 5,  abnRes: 6,  expPct: 10, domainDmgPct: 11, globalDmgPct: 0, curseImmune: false },
  { tier: 6,  id: 'relic_fanatic_cross_6',  ac: 1, dr: 1, hit: 6,  abnRes: 7,  expPct: 11, domainDmgPct: 13, globalDmgPct: 0, curseImmune: false },
  { tier: 7,  id: 'relic_fanatic_cross_7',  ac: 2, dr: 2, hit: 7,  abnRes: 8,  expPct: 12, domainDmgPct: 14, globalDmgPct: 0, curseImmune: false },
  { tier: 8,  id: 'relic_fanatic_cross_8',  ac: 2, dr: 3, hit: 8,  abnRes: 9,  expPct: 13, domainDmgPct: 16, globalDmgPct: 0, curseImmune: false },
  { tier: 9,  id: 'relic_demon_god_cross',  ac: 3, dr: 4, hit: 10, abnRes: 12, expPct: 18, domainDmgPct: 20, globalDmgPct: 0, curseImmune: true  },
  { tier: 10, id: 'relic_demon_god_cross_b',ac: 5, dr: 6, hit: 14, abnRes: 18, expPct: 25, domainDmgPct: 28, globalDmgPct: 5, curseImmune: true  }
];

// 七色魔神之眼定義（擊破後即觸發對應強力 Buff 或掉落魔族覺醒藥水）
const UT_DEMON_EYES = [
  { id: 'ut_eye_brown',  n: '魔神之眼(魔族覺醒)', animDir: '魔神之眼_褐', color: '#d97706', weight: 28, hp: 240000, exp: 42000, buffKey: null, desc: '擊破必掉【魔族覺醒藥水】×1～2 與【魔神的憑證】×2～3！' },
  { id: 'ut_eye_red',    n: '魔神之眼(猩紅狂怒)', animDir: '魔神之眼_紅', color: '#f43f5e', weight: 12, hp: 160000, exp: 32000, buffKey: '_utEyeRedUntil',    buffName: '猩紅魔眼・嗜血狂怒', desc: '5 分鐘內最終全傷害 +15%！' },
  { id: 'ut_eye_blue',   n: '魔神之眼(冰藍庇護)', animDir: '魔神之眼_藍', color: '#38bdf8', weight: 12, hp: 160000, exp: 32000, buffKey: '_utEyeBlueUntil',   buffName: '冰藍魔眼・神盾庇護', desc: '5 分鐘內承受傷害 -12%、DR +8！' },
  { id: 'ut_eye_yellow', n: '魔神之眼(金黃狂襲)', animDir: '魔神之眼_黃', color: '#fbbf24', weight: 12, hp: 160000, exp: 32000, buffKey: '_utEyeYellowUntil', buffName: '金黃魔眼・破空狂襲', desc: '5 分鐘內全爆擊率 +10%、爆擊傷害 +25%！' },
  { id: 'ut_eye_purple', n: '魔神之眼(紫焰奧術)', animDir: '魔神之眼_紫', color: '#c084fc', weight: 12, hp: 160000, exp: 32000, buffKey: '_utEyePurpleUntil', buffName: '紫焰魔眼・奧術狂潮', desc: '5 分鐘內魔法傷害 +20%（物理亦享全傷 +10%）！' },
  { id: 'ut_eye_green',  n: '魔神之眼(翠綠虹吸)', animDir: '魔神之眼_綠', color: '#4ade80', weight: 12, hp: 160000, exp: 32000, buffKey: '_utEyeGreenUntil',  buffName: '翠綠魔眼・生命虹吸', desc: '5 分鐘內攻擊或施法 15% 回復 4% 最大 HP！' },
  { id: 'ut_eye_white',  n: '魔神之眼(銀白祝福)', animDir: '魔神之眼_白', color: '#e2e8f0', weight: 12, hp: 160000, exp: 32000, buffKey: '_utEyeWhiteUntil',  buffName: '銀白魔眼・神殿祝福', desc: '5 分鐘內經驗 +30%、擊殺額外機率追加魔神的憑證！' }
];
const UT_DEMON_EYE_BY_ID = {};
UT_DEMON_EYES.forEach(e => { UT_DEMON_EYE_BY_ID[e.id] = e; });

// 四張超終局地圖資料
const ABYSS_MAPS = [
  {
    mapId: 'ut_outer', realm: 'ut', name: '傲慢地下神殿・外圍祭壇', shortName: '地下神殿・外圍',
    lvRange: 'Lv.102～107', bg: 'assets/area/1920x1080/暗影神殿.webp',
    bossId: 'ut_boss_demon', bossIcon: 'assets/icons/monsters/地下_火焰之影.png',
    bossName: '火焰之影的魔神',
    desc: '瀰漫魔神詛咒的地下祭壇外圍，出沒全套 HD 神殿狂信軍團與七色魔神之眼。擊敗「火焰之影的魔神」可開通魔神內殿。'
  },
  {
    mapId: 'ut_inner', realm: 'ut', name: '傲慢地下神殿・魔神內殿', shortName: '地下神殿・內殿',
    lvRange: 'Lv.106～112', bg: 'assets/area/1920x1080/魔族神殿.webp',
    bossId: 'ut_boss_shadow', bossIcon: 'assets/icons/monsters/地下_火焰之影.png',
    bossName: '火焰之影 (Lv.112)',
    desc: '血之召喚者「火焰之影」坐鎮的深層內殿！高頻刷新七色魔神之眼，擊敗火焰之影可解鎖【燃燒的炎魔要塞】並爭奪神話【埃癸斯之盾】！'
  },
  {
    mapId: 'balrog_fort', realm: 'bf', name: '燃燒的炎魔要塞・外域', shortName: '炎魔要塞・外域',
    lvRange: 'Lv.107～110', bg: 'assets/area/1920x1080/火龍窟.webp',
    bossId: 'bf_boss_cocoon', bossIcon: 'assets/icons/monsters/要塞_炎魔封印魔繭.png',
    bossName: '炎魔・封印魔繭',
    desc: '突破赫歐斯魔力封印後的燃燒要塞外域！出沒全新炎魔監視者、炎魔司祭、炎魔死神與守護石，擊碎封印魔繭開啟煉獄玉座。'
  },
  {
    mapId: 'balrog_throne', realm: 'bf', name: '燃燒的炎魔要塞・煉獄玉座', shortName: '炎魔要塞・玉座',
    lvRange: 'Lv.110～112', bg: 'assets/area/1920x1080/巴拉卡斯巢穴.webp',
    bossId: 'bf_balrog_p1', bossIcon: 'assets/icons/monsters/要塞_炎魔煉獄真身.png',
    bossName: '三階段炎魔（封印魔繭→魔紋覺醒→煉獄真身）',
    desc: '全遊戲最高峰超終局戰場！玉座禁止瞬移，將直面炎魔三階段無縫變身連戰，最終擊敗【炎魔・煉獄真身】贏取【古代魔神四件套】與【炎魔的煉獄印記】！'
  }
];

// ============================================================
// 二、地點判定、解鎖條件、詛咒與聖物輔助函數
// ============================================================
function isUndergroundTempleMap(mapKey) {
  return mapKey === 'ut_outer' || mapKey === 'ut_inner';
}
function isBalrogFortressMap(mapKey) {
  return mapKey === 'balrog_fort' || mapKey === 'balrog_throne';
}
function isAbyssDomainMap(mapKey) {
  return isUndergroundTempleMap(mapKey) || isBalrogFortressMap(mapKey);
}

function utCountItem(itemId, p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p || !Array.isArray(p.inv)) return 0;
  let sum = 0;
  for (let i = 0; i < p.inv.length; i++) {
    let it = p.inv[i];
    if (it && it.id === itemId) sum += (it.cnt || 1);
  }
  return sum;
}

function utHasItem(itemId, qty, p) {
  return utCountItem(itemId, p) >= (qty || 1);
}

function utConsumeItem(itemId, qty, p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p || !Array.isArray(p.inv)) return false;
  let left = qty || 1;
  for (let i = p.inv.length - 1; i >= 0 && left > 0; i--) {
    let it = p.inv[i];
    if (!it || it.id !== itemId) continue;
    let take = Math.min(left, it.cnt || 1);
    if ((it.cnt || 1) > take) it.cnt -= take;
    else p.inv.splice(i, 1);
    left -= take;
  }
  return left === 0;
}

// 取得玩家目前持有最高階【狂信徒／魔神的十字架】加成物件（未持有回傳 tier=0）
function utGetCrossBonuses(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  let best = null;
  if (p && Array.isArray(p.inv)) {
    for (let i = 0; i < p.inv.length; i++) {
      let it = p.inv[i];
      if (!it || !DB.items[it.id]) continue;
      let t = DB.items[it.id].utCrossTier || 0;
      if (t > 0 && (!best || t > best.tier)) {
        best = UT_CROSS_TIERS[t - 1] || null;
      }
    }
  }
  if (!best) {
    return { tier: 0, id: null, name: '未持有', ac: 0, dr: 0, hit: 0, abnRes: 0, expPct: 0, domainDmgPct: 0, globalDmgPct: 0, curseImmune: false };
  }
  return Object.assign({ name: DB.items[best.id] ? DB.items[best.id].n : best.id }, best);
}

function utHasCurseImmunity(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p) return false;
  let cross = utGetCrossBonuses(p);
  if (cross.curseImmune) return true;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  if ((p._utBlessUntil || 0) > now) return true;
  return false;
}

// 地下神殿詛咒是否正影響玩家
function utIsCurseActive(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  let cur = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
  if (!isUndergroundTempleMap(cur)) return false;
  return !utHasCurseImmunity(p);
}

// 是否已滿足地下神殿前置：擊敗支配頂樓死神 或 持有夢幻傳送符（且傲慢 100F 已通關）
function utHasReaperUnlock(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p) return false;
  if (p.domBeatReaper) return true;
  if (p.domBossKills && ((p.domBossKills['11'] || 0) > 0 || (p.domBossKills[11] || 0) > 0)) return true;
  let dream = (typeof domHasDreamTalisman === 'function') ? domHasDreamTalisman(p) : utHasItem('item_dom_dream_talisman', 1, p);
  let prideOk = (typeof isPrideTowerCleared === 'function') ? isPrideTowerCleared(p) : !!p.prideCleared;
  return !!(dream && prideOk);
}

// 遞進式入場檢查：回傳 { ok, reason, consumeScroll, consumeGold }
function utCanEnterMap(mapKey, p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!isAbyssDomainMap(mapKey)) return { ok: true };
  if (!p) return { ok: false, reason: '角色尚未載入。' };

  let cur = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
  let alreadyInUt = isUndergroundTempleMap(cur);
  let dream = (typeof domHasDreamTalisman === 'function') ? domHasDreamTalisman(p) : utHasItem('item_dom_dream_talisman', 1, p);

  if (mapKey === 'ut_outer' || mapKey === 'ut_inner') {
    if (!utHasReaperUnlock(p)) {
      return { ok: false, reason: '🔒 需先擊敗【支配之塔 頂樓・邪惡的鐮刀死神】（或持有「夢幻的支配者之塔傳送符」並通關傲慢 100F）方能開啟地下神殿裂縫！' };
    }
    if (mapKey === 'ut_inner' && !p.utBeatOuterBoss) {
      return { ok: false, reason: '🔒 需先於【傲慢地下神殿・外圍祭壇】擊敗「火焰之影的魔神」一次，才能踏入魔神內殿！' };
    }
    // 僅從地下神殿外部進入時收費（內外殿互切免重複扣卷／金幣）
    if (!alreadyInUt) {
      if (dream) {
        if ((p.gold || 0) < 1000000) {
          return { ok: false, reason: '🔒 持有夢幻傳送符可透過支配裂痕免卷進入地下神殿，但需支付 1,000,000 金幣通行費（目前金幣不足）。' };
        }
        return { ok: true, consumeScroll: false, consumeGold: 1000000 };
      }
      if (!utHasItem('item_ut_scroll', 1, p)) {
        return { ok: false, reason: '🔒 進入傲慢之塔地下神殿需消耗【地下神殿移動卷軸】×1（可向傲慢 1F「烏布尼」以撕裂的神殿移動碎片合成，或持夢幻傳送符支付 100 萬金幣進入）。' };
      }
      return { ok: true, consumeScroll: true, consumeGold: 0 };
    }
    return { ok: true, consumeScroll: false, consumeGold: 0 };
  }

  if (mapKey === 'balrog_fort') {
    if (!p.utBeatShadow) {
      return { ok: false, reason: '🔒 赫歐斯的封印尚未解除！需先於【傲慢地下神殿・魔神內殿】擊敗終極頭目「火焰之影」一次，方可進入燃燒的炎魔要塞！' };
    }
    return { ok: true, consumeScroll: false, consumeGold: 0 };
  }

  if (mapKey === 'balrog_throne') {
    if (!p.utBeatShadow) {
      return { ok: false, reason: '🔒 需先擊敗地下神殿「火焰之影」解鎖燃燒的炎魔要塞！' };
    }
    if (!p.bfBeatCocoon) {
      return { ok: false, reason: '🔒 需先於【燃燒的炎魔要塞・外域】擊碎「炎魔・封印魔繭」一次，才能開啟通往煉獄玉座的封印之門！' };
    }
    return { ok: true, consumeScroll: false, consumeGold: 0 };
  }

  return { ok: true };
}

function utTeleportBlocked(mapKey) {
  if (!isAbyssDomainMap(mapKey)) return false;
  if (mapKey === 'balrog_throne') return true; // 三階段炎魔煉獄玉座永久禁止瞬移
  if (isUndergroundTempleMap(mapKey)) {
    let dream = (typeof domHasDreamTalisman === 'function') ? domHasDreamTalisman(player) : utHasItem('item_dom_dream_talisman', 1, player);
    let cross = utGetCrossBonuses(player);
    return !(dream || cross.curseImmune);
  }
  return false;
}

function utBossSpawnChance(mapKey) {
  if (mapKey === 'ut_outer') return 0.01;
  if (mapKey === 'ut_inner') return 0.015;
  if (mapKey === 'balrog_fort') return 0.015;
  if (mapKey === 'balrog_throne') return 0.03;
  return null;
}

// ============================================================
// 三、使用【魔族覺醒藥水】
// ============================================================
function useDemonAwakenPotion(item) {
  if (!item || !player) return false;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  player._utBlessUntil = now + 6000; // 10 分鐘 (10 ticks/sec)
  item.cnt = (item.cnt || 1) - 1;
  if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);
  logSys('<span class="text-amber-300 font-bold">🧪 飲用了【魔族覺醒藥水】！獲得 10 分鐘【魔神的祝福】：免疫地下神殿所有詛咒、對神殿／要塞頭目傷害 +12%、受怪傷害 -10%！</span>');
  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  return true;
}

// ============================================================
// 四、註冊 4 張地圖、26 組高清動畫、全部怪物與嚴謹掉落表
// ============================================================
(function registerUndergroundTempleAndBalrogFortress() {
  if (typeof DB === 'undefined' || !DB.mobs || !DB.maps) return;

  // 1. 註冊 26 組全新官方 HD 動畫路徑、影子層、發光層與巨型尺寸
  const HD_SPRITE_META = [
    { dir: '地下_火焰之影',        shadow: true,  weapon: false, big: true },
    { dir: '地下_火焰之影的魔咒',  shadow: true,  weapon: true,  big: false },
    { dir: '地下_火焰之影的監視者',shadow: true,  weapon: true,  big: false },
    { dir: '地下_神殿的巫女',      shadow: true,  weapon: true,  big: false },
    { dir: '地下_神殿的祭司長',    shadow: true,  weapon: true,  big: false },
    { dir: '地下_神殿的召喚師',    shadow: true,  weapon: true,  big: false },
    { dir: '地下_神殿的武官',      shadow: true,  weapon: true,  big: false },
    { dir: '地下_神殿的神官',      shadow: true,  weapon: true,  big: false },
    { dir: '地下_神殿的長者',      shadow: true,  weapon: true,  big: false },
    { dir: '魔神之眼_紫',          shadow: false, weapon: false, big: true },
    { dir: '魔神之眼_白',          shadow: false, weapon: false, big: true },
    { dir: '魔神之眼_黃',          shadow: false, weapon: false, big: true },
    { dir: '魔神之眼_藍',          shadow: false, weapon: false, big: true },
    { dir: '魔神之眼_綠',          shadow: false, weapon: false, big: true },
    { dir: '魔神之眼_紅',          shadow: false, weapon: false, big: true },
    { dir: '魔神之眼_褐',          shadow: false, weapon: false, big: true },
    { dir: '要塞_炎魔封印魔繭',    shadow: true,  weapon: true,  big: true },
    { dir: '要塞_炎魔魔紋覺醒',    shadow: true,  weapon: true,  big: true },
    { dir: '要塞_炎魔煉獄真身',    shadow: true,  weapon: true,  big: true },
    { dir: '要塞_炎魔的守護石藍',  shadow: false, weapon: false, big: true },
    { dir: '要塞_炎魔的守護石裂',  shadow: false, weapon: false, big: true },
    { dir: '要塞_炎魔的監視者戰斧',shadow: true,  weapon: true,  big: false },
    { dir: '要塞_炎魔的監視者狼魔',shadow: true,  weapon: true,  big: false },
    { dir: '要塞_炎魔的司祭金',    shadow: true,  weapon: true,  big: false },
    { dir: '要塞_炎魔的司祭暗',    shadow: true,  weapon: false, big: false },
    { dir: '要塞_炎魔的死神',      shadow: true,  weapon: true,  big: false }
  ];
  const META_BY_DIR = {};
  HD_SPRITE_META.forEach(m => { META_BY_DIR[m.dir] = m; });

  function bindAnim(displayName, dirName, forceBig) {
    let meta = META_BY_DIR[dirName];
    if (typeof MOB_ANIM_NAMES !== 'undefined') MOB_ANIM_NAMES.add(displayName);
    if (typeof MOB_ANIM_ALIAS !== 'undefined' && dirName !== displayName) MOB_ANIM_ALIAS[displayName] = dirName;
    if (meta && meta.shadow && typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined') MOB_ANIM_SPRITE_SHADOW.add(displayName);
    if (meta && meta.weapon && typeof MOB_ANIM_WEAPON_FX !== 'undefined') MOB_ANIM_WEAPON_FX.add(displayName);
    if ((forceBig || (meta && meta.big)) && typeof MOB_ANIM_BIG !== 'undefined') MOB_ANIM_BIG.add(displayName);
  }

  // 2. 定義全部地下神殿＆炎魔要塞怪物與頭目（數值銜接支配頂樓 Lv103 之後）
  const NEW_MOBS = [
    // --- 傲慢地下神殿・外圍祭壇小怪 (Lv102~105) ---
    {
      id: 'ut_mob_maiden', n: '神殿的巫女', dir: '地下_神殿的巫女', lv: 102, hp: 68000, ac: -102, dr: 48, hard: true, mr: 270, exp: 28000, gold: [9000, 16000],
      atkSpd: 1.4, dmg: [5, 138], db: 300, hit: 118, e: 'water', race: '惡魔', magic: true,
      mag: { skn: '暗黑咒縛', cd: 58, chance: 0.48, dmg: [9, 44], db: 440, ele: 'water', sec: { type: 'slow', pbase: 300, dur: 12 } }
    },
    {
      id: 'ut_mob_guard', n: '神殿的武官', dir: '地下_神殿的武官', lv: 103, hp: 74000, ac: -105, dr: 50, hard: true, mr: 265, exp: 29500, gold: [9500, 17000],
      atkSpd: 1.3, dmg: [5, 146], db: 318, hit: 120, e: 'none', race: '惡魔',
      mag: { skn: '魔神斬擊', cd: 56, chance: 0.45, dmg: [9, 46], db: 455, ele: 'none', sec: { type: 'armorBreak', pbase: 300, dur: 10 } }
    },
    {
      id: 'ut_mob_priest', n: '神殿的神官', dir: '地下_神殿的神官', lv: 103, hp: 71000, ac: -103, dr: 48, hard: true, mr: 282, exp: 29000, gold: [9500, 17000],
      atkSpd: 1.4, dmg: [5, 140], db: 308, hit: 119, e: 'wind', race: '惡魔', magic: true,
      mag: { skn: '狂信神罰雷', cd: 54, chance: 0.50, dmg: [9, 46], db: 470, ele: 'wind', sec: { type: 'silence', pbase: 302 } }
    },
    {
      id: 'ut_mob_summoner', n: '神殿的召喚師', dir: '地下_神殿的召喚師', lv: 104, hp: 72500, ac: -104, dr: 50, hard: true, mr: 288, exp: 30500, gold: [10000, 18000],
      atkSpd: 1.38, dmg: [5, 144], db: 315, hit: 121, e: 'water', race: '惡魔', magic: true,
      mag: { skn: '深淵魂爆', cd: 55, chance: 0.50, dmg: [10, 48], db: 485, ele: 'water', sec: { type: 'freeze', pbase: 302 } }
    },
    {
      id: 'ut_mob_archpriest', n: '神殿的祭司長', dir: '地下_神殿的祭司長', lv: 104, hp: 76000, ac: -105, dr: 52, hard: true, mr: 292, exp: 31500, gold: [10500, 19000],
      atkSpd: 1.35, dmg: [5, 148], db: 325, hit: 121, e: 'fire', race: '惡魔', magic: true,
      mag: { skn: '血焰審判', cd: 54, chance: 0.50, dmg: [10, 50], db: 500, ele: 'fire', sec: { type: 'burn', tick: 3, d: 280, dur: 12, pbase: 305 } }
    },
    {
      id: 'ut_mob_elder', n: '神殿的長者', dir: '地下_神殿的長者', lv: 105, hp: 82000, ac: -108, dr: 54, hard: true, mr: 295, exp: 33500, gold: [11500, 21000],
      atkSpd: 1.3, dmg: [5, 156], db: 342, hit: 123, e: 'none', race: '惡魔',
      mag: { skn: '煉獄魔紋爆', cd: 52, chance: 0.52, dmg: [10, 52], db: 520, ele: 'none', sec: { type: 'bleed', tick: 3, d: 300, dur: 12, pbase: 306 } }
    },
    // --- 傲慢地下神殿・魔神內殿精銳小怪 (Lv106~107) ---
    {
      id: 'ut_mob_curse', n: '火焰之影的魔咒', dir: '地下_火焰之影的魔咒', lv: 106, hp: 88000, ac: -110, dr: 52, hard: true, mr: 302, exp: 36500, gold: [13000, 23000],
      atkSpd: 1.25, dmg: [5, 166], db: 360, hit: 125, e: 'fire', race: '惡魔',
      mag: { skn: '影焰裂斬', cd: 50, chance: 0.52, dmg: [11, 54], db: 560, ele: 'fire', sec: { type: 'armorBreak', pbase: 310, dur: 12 } }
    },
    {
      id: 'ut_mob_watcher', n: '火焰之影的監視者', dir: '地下_火焰之影的監視者', lv: 107, hp: 92000, ac: -111, dr: 54, hard: true, mr: 312, exp: 38000, gold: [14000, 25000],
      atkSpd: 1.28, dmg: [5, 170], db: 372, hit: 126, e: 'wind', race: '惡魔', magic: true,
      mag: { skn: '赤瞳凝視死光', cd: 48, chance: 0.55, dmg: [11, 56], db: 590, ele: 'wind', sec: { type: 'stone', pbase: 312 } }
    },
    // --- 地下神殿 精英頭目 & 終極頭目「火焰之影」 ---
    {
      id: 'ut_boss_demon', n: '火焰之影的魔神', dir: '地下_火焰之影', lv: 107, hp: 1100000, ac: -116, dr: 98, mr: 340, exp: 145000, gold: [130000, 210000],
      atkSpd: 1.18, dmg: [5, 210], db: 455, hit: 130, e: 'fire', race: '惡魔', hard: true, boss: true, utOuterBoss: true,
      mag:  { skn: '魔神影焰柱', cd: 46, chance: 0.62, dmg: [13, 66], db: 820, ele: 'fire', sec: { type: 'burn', tick: 3, d: 380, dur: 14, pbase: 320 } },
      mag2: { skn: '狂信者枷鎖', cd: 78, chance: 0.52, dmg: [11, 58], db: 740, ele: 'none', sec: { type: 'paralyze', pbase: 318 } }
    },
    {
      id: 'ut_boss_shadow', n: '火焰之影', dir: '地下_火焰之影', lv: 112, hp: 1850000, ac: -124, dr: 112, mr: 370, exp: 260000, gold: [240000, 380000],
      atkSpd: 1.12, dmg: [6, 248], db: 530, hit: 138, e: 'fire', race: '惡魔', hard: true, boss: true, utShadowBoss: true,
      mag:  { skn: '血之召喚・深淵影爆', cd: 44, chance: 0.68, dmg: [16, 80], db: 1080, ele: 'fire', sec: { type: 'armorBreak', pbase: 332, dur: 15 } },
      mag2: { skn: '魔神審判領域',       cd: 72, chance: 0.60, dmg: [14, 72], db: 960,  ele: 'none', sec: { type: 'bleed', tick: 3, d: 460, dur: 15, pbase: 335 } }
    },
    // --- 燃燒的炎魔要塞・外域小怪 (Lv107~109) ---
    {
      id: 'bf_mob_axe', n: '炎魔的監視者(戰斧)', dir: '要塞_炎魔的監視者戰斧', lv: 107, hp: 96000, ac: -112, dr: 58, hard: true, mr: 300, exp: 40000, gold: [15000, 27000],
      atkSpd: 1.25, dmg: [5, 178], db: 388, hit: 128, e: 'fire', race: '惡魔',
      mag: { skn: '焦熱戰斧裂地', cd: 50, chance: 0.50, dmg: [11, 58], db: 610, ele: 'fire', sec: { type: 'stun', pbase: 314, dur: 3 } }
    },
    {
      id: 'bf_mob_wolf', n: '炎魔的監視者(狼魔)', dir: '要塞_炎魔的監視者狼魔', lv: 107, hp: 94000, ac: -111, dr: 56, hard: true, mr: 298, exp: 39500, gold: [15000, 26500],
      atkSpd: 1.18, dmg: [5, 174], db: 382, hit: 129, e: 'fire', race: '惡魔',
      mag: { skn: '魔獸碎骨鎚擊', cd: 48, chance: 0.50, dmg: [11, 56], db: 600, ele: 'none', sec: { type: 'bleed', tick: 3, d: 340, dur: 12, pbase: 314 } }
    },
    {
      id: 'bf_mob_priest_gold', n: '炎魔的司祭(炎紋)', dir: '要塞_炎魔的司祭金', lv: 108, hp: 98000, ac: -113, dr: 56, hard: true, mr: 320, exp: 42000, gold: [16000, 29000],
      atkSpd: 1.3, dmg: [5, 176], db: 392, hit: 130, e: 'fire', race: '惡魔', magic: true,
      mag: { skn: '煉獄炎紋彈', cd: 46, chance: 0.55, dmg: [12, 62], db: 650, ele: 'fire', sec: { type: 'burn', tick: 3, d: 360, dur: 14, pbase: 318 } }
    },
    {
      id: 'bf_mob_priest_dark', n: '炎魔的司祭(闇紋)', dir: '要塞_炎魔的司祭暗', lv: 108, hp: 102000, ac: -114, dr: 58, hard: true, mr: 325, exp: 43500, gold: [16500, 30000],
      atkSpd: 1.28, dmg: [5, 182], db: 405, hit: 131, e: 'wind', race: '惡魔', magic: true,
      mag: { skn: '暗獄魔咒雷', cd: 46, chance: 0.55, dmg: [12, 64], db: 675, ele: 'wind', sec: { type: 'silence', pbase: 320 } }
    },
    {
      id: 'bf_mob_reaper', n: '炎魔的死神', dir: '要塞_炎魔的死神', lv: 109, hp: 112000, ac: -116, dr: 60, hard: true, mr: 332, exp: 47000, gold: [18500, 33000],
      atkSpd: 1.18, dmg: [6, 196], db: 432, hit: 133, e: 'fire', race: '惡魔',
      mag: { skn: '紅蓮死魂斬', cd: 46, chance: 0.56, dmg: [13, 68], db: 720, ele: 'fire', sec: { type: 'armorBreak', pbase: 324, dur: 14 } }
    },
    {
      id: 'bf_mob_stone_blue', n: '炎魔的守護石(魔力)', dir: '要塞_炎魔的守護石藍', lv: 108, hp: 108000, ac: -115, dr: 62, hard: true, mr: 335, exp: 44000, gold: [17000, 30000],
      atkSpd: 1.45, dmg: [5, 168], db: 375, hit: 128, e: 'water', race: '怪物', magic: true,
      mag: { skn: '守護石寒爆衝擊', cd: 52, chance: 0.52, dmg: [12, 60], db: 640, ele: 'water', sec: { type: 'freeze', pbase: 320 } }
    },
    {
      id: 'bf_mob_stone_crack', n: '炎魔的守護石(裂紋)', dir: '要塞_炎魔的守護石裂', lv: 109, hp: 115000, ac: -117, dr: 62, hard: true, mr: 340, exp: 46500, gold: [18000, 32000],
      atkSpd: 1.4, dmg: [5, 178], db: 395, hit: 130, e: 'earth', race: '怪物', magic: true,
      mag: { skn: '魔石共鳴震波', cd: 50, chance: 0.54, dmg: [13, 64], db: 685, ele: 'earth', sec: { type: 'stone', pbase: 322 } }
    },
    // --- 燃燒的炎魔要塞・外域頭目「炎魔・封印魔繭」 ---
    {
      id: 'bf_boss_cocoon', n: '炎魔・封印魔繭', dir: '要塞_炎魔封印魔繭', lv: 109, hp: 1200000, ac: -118, dr: 105, mr: 345, exp: 165000, gold: [150000, 240000],
      atkSpd: 1.25, dmg: [5, 220], db: 475, hit: 133, e: 'fire', race: '惡魔', hard: true, boss: true, bfOuterCocoon: true,
      mag:  { skn: '魔繭脈動炎爆', cd: 46, chance: 0.64, dmg: [14, 70], db: 880, ele: 'fire', sec: { type: 'burn', tick: 3, d: 420, dur: 14, pbase: 325 } },
      mag2: { skn: '赫歐斯火環',   cd: 76, chance: 0.55, dmg: [12, 62], db: 790, ele: 'fire', sec: { type: 'slow', pbase: 325, dur: 12 } }
    },
    // --- 燃燒的炎魔要塞・煉獄玉座：三階段連戰終極 BOSS「炎魔」 ---
    {
      id: 'bf_balrog_p1', n: '炎魔・封印魔繭(一階)', dir: '要塞_炎魔封印魔繭', lv: 109, hp: 1150000, ac: -118, dr: 115, mr: 350, exp: 120000, gold: [100000, 160000],
      atkSpd: 1.22, dmg: [5, 224], db: 485, hit: 134, e: 'fire', race: '惡魔', hard: true, boss: true, balrogPhase: 1, balrogNextId: 'bf_balrog_p2',
      mag:  { skn: '一階・魔繭業火震盪', cd: 45, chance: 0.65, dmg: [14, 72], db: 920, ele: 'fire', sec: { type: 'burn', tick: 3, d: 420, dur: 14, pbase: 326 } }
    },
    {
      id: 'bf_balrog_p2', n: '炎魔・魔紋覺醒(二階)', dir: '要塞_炎魔魔紋覺醒', lv: 111, hp: 2200000, ac: -125, dr: 125, mr: 375, exp: 240000, gold: [220000, 340000],
      atkSpd: 1.12, dmg: [6, 265], db: 565, hit: 140, e: 'fire', race: '惡魔', hard: true, boss: true, balrogPhase: 2, balrogNextId: 'bf_balrog_p3',
      mag:  { skn: '二階・炎魔煉獄雙翼斬', cd: 42, chance: 0.68, dmg: [16, 84], db: 1150, ele: 'fire', sec: { type: 'armorBreak', pbase: 336, dur: 15 } },
      mag2: { skn: '二階・破滅魔紋火雨',   cd: 68, chance: 0.60, dmg: [15, 76], db: 1020, ele: 'fire', sec: { type: 'bleed', tick: 3, d: 500, dur: 15, pbase: 336 } }
    },
    {
      id: 'bf_balrog_p3', n: '炎魔・煉獄真身(最終)', dir: '要塞_炎魔煉獄真身', lv: 112, hp: 3400000, ac: -132, dr: 138, mr: 400, exp: 420000, gold: [400000, 650000],
      atkSpd: 1.05, dmg: [6, 305], db: 650, hit: 148, e: 'fire', race: '惡魔', hard: true, boss: true, balrogPhase: 3, balrogFinal: true,
      mag:  { skn: '最終・煉獄業火焚天', cd: 40, chance: 0.72, dmg: [19, 96], db: 1380, ele: 'fire', sec: { type: 'burn', tick: 3, d: 620, dur: 16, pbase: 348 } },
      mag2: { skn: '最終・魔神滅世震怒', cd: 64, chance: 0.65, dmg: [17, 88], db: 1240, ele: 'none', sec: { type: 'stun', pbase: 342, dur: 3 } }
    }
  ];

  // 註冊七色魔神之眼為可擊破特殊魔物（不帶 boss:true 避免卡住正常頭目判定，但高血量＋專屬擊破獎勵）
  UT_DEMON_EYES.forEach(eye => {
    DB.mobs[eye.id] = {
      n: eye.n, img: `assets/icons/monsters/${eye.animDir}.png`,
      lv: 105, s: 'L', beh: '被動', race: '怪物', e: 'none',
      hp: eye.hp, ac: -100, mr: 260, exp: eye.exp, goldMin: 25000, goldMax: 45000,
      atkSpd: 2.2, dmg: [4, 95], db: 190, hit: 115,
      utDemonEye: true, utEyeId: eye.id, noHpCurve: true, noDmgCurve: true,
      mag: { skn: '魔神凝視衝擊', cd: 65, chance: 0.45, dmg: [8, 38], db: 380, ele: 'none' }
    };
    bindAnim(eye.n, eye.animDir, true);
    if (typeof MOB_DROPS !== 'undefined') {
      MOB_DROPS[eye.n] = eye.id === 'ut_eye_brown'
        ? [['item_demon_awaken_potion', 100], ['mat_demon_god_token', 100], ['mat_torn_temple_shard', 45]]
        : [['mat_demon_god_token', 100], ['mat_torn_temple_shard', 30], ['item_demon_awaken_potion', 18]];
    }
  });

  // 註冊一般與頭目怪物
  NEW_MOBS.forEach(m => {
    DB.mobs[m.id] = {
      n: m.n, img: `assets/icons/monsters/${m.dir}.png`,
      lv: m.lv, s: m.boss ? 'L' : 'M', beh: '主動', race: m.race || '惡魔', e: m.e || 'fire',
      hp: m.hp, ac: m.ac, dr: m.dr || 0, mr: m.mr, exp: m.exp, goldMin: m.gold[0], goldMax: m.gold[1],
      atkSpd: m.atkSpd, dmg: m.dmg, db: m.db, hit: m.hit,
      magic: !!m.magic, hard: !!m.hard, boss: !!m.boss,
      utOuterBoss: !!m.utOuterBoss, utShadowBoss: !!m.utShadowBoss,
      bfOuterCocoon: !!m.bfOuterCocoon, balrogPhase: m.balrogPhase || 0,
      balrogNextId: m.balrogNextId || null, balrogFinal: !!m.balrogFinal,
      noHpCurve: true, noDmgCurve: true,
      mag: m.mag || undefined, mag2: m.mag2 || undefined
    };
    bindAnim(m.n, m.dir, !!m.boss);
  });

  // 3. 註冊四張地圖的出怪池與背景圖
  DB.maps['ut_outer'] = ['ut_mob_maiden', 'ut_mob_guard', 'ut_mob_priest', 'ut_mob_summoner', 'ut_mob_archpriest', 'ut_mob_elder', 'ut_boss_demon'];
  DB.maps['ut_inner'] = ['ut_mob_curse', 'ut_mob_watcher', 'ut_mob_archpriest', 'ut_mob_elder', 'ut_mob_summoner', 'ut_boss_shadow'];
  DB.maps['balrog_fort'] = ['bf_mob_axe', 'bf_mob_wolf', 'bf_mob_priest_gold', 'bf_mob_priest_dark', 'bf_mob_reaper', 'bf_mob_stone_blue', 'bf_mob_stone_crack', 'bf_boss_cocoon'];
  DB.maps['balrog_throne'] = ['bf_mob_reaper', 'bf_mob_priest_dark', 'bf_mob_stone_crack', 'bf_mob_axe', 'bf_balrog_p1'];

  if (typeof SPECIAL_AREA_BG !== 'undefined') {
    ABYSS_MAPS.forEach(cfg => { SPECIAL_AREA_BG[cfg.mapId] = cfg.bg; });
  }

  // 4. 嚴謹掉落表（⚠️ MOB_DROPS 一律以怪物名稱 mob.n 為鍵，且嚴格不含任何 sherine_crystal / sherine_crystal_relic）
  if (typeof MOB_DROPS !== 'undefined') {
    const setDropsById = (mid, arr) => {
      if (DB.mobs[mid] && DB.mobs[mid].n) MOB_DROPS[DB.mobs[mid].n] = arr;
    };
    // 地下神殿外圍小怪
    ['ut_mob_maiden', 'ut_mob_guard', 'ut_mob_priest', 'ut_mob_summoner', 'ut_mob_archpriest', 'ut_mob_elder'].forEach(id => {
      setDropsById(id, [
        ['mat_demon_god_token', 6.5],
        ['mat_torn_temple_shard', 12],
        ['item_ut_scroll', 1.8],
        ['mat_faded_awaken_remnant', 10],
        ['mat_black_blood', 12],
        ['scroll_weapon_b', 1.6],
        ['scroll_armor_b', 1.6]
      ]);
    });
    // 地下神殿內殿精銳小怪
    ['ut_mob_curse', 'ut_mob_watcher'].forEach(id => {
      setDropsById(id, [
        ['mat_demon_god_token', 9.5],
        ['mat_torn_temple_shard', 15],
        ['item_ut_scroll', 3.0],
        ['item_demon_awaken_potion', 2.2],
        ['mat_awaken_remnant', 1.2],
        ['mat_blackmithril_plate', 2.0],
        ['scroll_weapon_b', 2.2],
        ['scroll_armor_b', 2.2]
      ]);
    });
    // 外圍頭目：火焰之影的魔神
    setDropsById('ut_boss_demon', [
      ['mat_demon_god_token', 100],
      ['item_ut_scroll', 40],
      ['item_demon_awaken_potion', 35],
      ['mat_awaken_remnant', 45],
      ['mat_blackmithril_plate', 25],
      ['item_quality_protect', 16],
      ['shield_aegis', 0.25],
      ['wpn_holycrystal_wand', 0.15]
    ]);
    // 地下神殿終極 BOSS：火焰之影 (Lv112)
    setDropsById('ut_boss_shadow', [
      ['mat_demon_god_token', 100],
      ['item_ut_scroll', 60],
      ['item_demon_awaken_potion', 50],
      ['mat_awaken_remnant', 75],
      ['mat_reaper_breath', 35],
      ['item_relic_protect', 20],
      ['shield_aegis', 1.2],
      ['wpn_holycrystal_wand', 0.45],
      ['wpn_hyperion_despair', 0.45],
      ['wpn_mythic_eva', 0.28],
      ['wpn_mythic_theia', 0.28]
    ]);
    // 炎魔要塞小怪
    ['bf_mob_axe', 'bf_mob_wolf', 'bf_mob_priest_gold', 'bf_mob_priest_dark', 'bf_mob_reaper'].forEach(id => {
      setDropsById(id, [
        ['mat_balrog_fort_shard', 9.5],
        ['mat_demon_god_token', 8.0],
        ['mat_flame_heart', 2.5],
        ['mat_awaken_remnant', 1.5],
        ['mat_blackmithril_plate', 2.5],
        ['scroll_weapon_b', 2.4],
        ['scroll_armor_b', 2.4]
      ]);
    });
    ['bf_mob_stone_blue', 'bf_mob_stone_crack'].forEach(id => {
      setDropsById(id, [
        ['mat_balrog_fort_shard', 20],
        ['mat_demon_god_token', 14],
        ['mat_flame_heart', 5.0],
        ['mat_holy_relic', 4.0],
        ['item_quality_protect', 3.0]
      ]);
    });
    // 炎魔要塞外域頭目：炎魔・封印魔繭
    setDropsById('bf_boss_cocoon', [
      ['mat_balrog_fort_shard', 100],
      ['mat_demon_god_token', 80],
      ['mat_flame_heart', 35],
      ['mat_awaken_remnant', 55],
      ['item_quality_protect', 20],
      ['clk_flame_blood', 1.5]
    ]);
    // 煉獄玉座三階段炎魔（一階 → 二階 → 三階真身遞增！）
    setDropsById('bf_balrog_p1', [
      ['mat_balrog_fort_shard', 100],
      ['mat_demon_god_token', 60]
    ]);
    setDropsById('bf_balrog_p2', [
      ['mat_balrog_fort_shard', 100],
      ['mat_balrog_inferno_mark', 45],
      ['mat_demon_god_token', 100],
      ['mat_flame_heart', 50],
      ['mat_awaken_remnant', 65]
    ]);
    setDropsById('bf_balrog_p3', [
      ['mat_balrog_inferno_mark', 100],
      ['mat_balrog_fort_shard', 100],
      ['mat_demon_god_token', 100],
      ['mat_flame_heart', 85],
      ['mat_reaper_breath', 45],
      ['item_relic_protect', 28],
      ['shin_ancient_demon', 0.85],
      ['clk_ancient_demon', 0.85],
      ['bts_ancient_demon', 0.85],
      ['glv_ancient_demon', 0.85],
      ['shield_aegis', 0.75],
      ['wpn_mythic_eva', 0.40],
      ['wpn_mythic_theia', 0.40]
    ]);

    // 聯動正版《天堂R》設定：在支配之塔 1F～10F 與頂樓注入「撕裂的神殿移動碎片」與「地下神殿移動卷軸」掉落（鍵名為怪物名稱）
    if (typeof DOMINANCE_FLOORS !== 'undefined' && Array.isArray(DOMINANCE_FLOORS)) {
      DOMINANCE_FLOORS.forEach(cfg => {
        cfg.mobs.forEach(m => {
          if (MOB_DROPS[m.n] && !MOB_DROPS[m.n].some(x => x[0] === 'mat_torn_temple_shard')) {
            MOB_DROPS[m.n].push(['mat_torn_temple_shard', cfg.isTop ? 6.0 : Number((2.5 + cfg.floor * 0.25).toFixed(2))]);
          }
        });
        if (MOB_DROPS[cfg.bossName]) {
          if (!MOB_DROPS[cfg.bossName].some(x => x[0] === 'mat_torn_temple_shard')) MOB_DROPS[cfg.bossName].push(['mat_torn_temple_shard', 30]);
          if (cfg.floor >= 10 && !MOB_DROPS[cfg.bossName].some(x => x[0] === 'item_ut_scroll')) MOB_DROPS[cfg.bossName].push(['item_ut_scroll', cfg.isTop ? 30 : 15]);
        }
        if (MOB_DROPS[cfg.awakenName]) {
          if (!MOB_DROPS[cfg.awakenName].some(x => x[0] === 'mat_torn_temple_shard')) MOB_DROPS[cfg.awakenName].push(['mat_torn_temple_shard', 55]);
          if (cfg.floor >= 9 && !MOB_DROPS[cfg.awakenName].some(x => x[0] === 'item_ut_scroll')) MOB_DROPS[cfg.awakenName].push(['item_ut_scroll', cfg.isTop ? 55 : 28]);
        }
      });
    }
  }
})();

// ============================================================
// 五、戰鬥事件：七色魔神之眼隨機出怪、擊殺解鎖與三階段炎魔變身！
// ============================================================
function utPickRandomDemonEyeId() {
  let total = UT_DEMON_EYES.reduce((s, e) => s + e.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < UT_DEMON_EYES.length; i++) {
    r -= UT_DEMON_EYES[i].weight;
    if (r <= 0) return UT_DEMON_EYES[i].id;
  }
  return UT_DEMON_EYES[0].id;
}

// 於 spawnMob 一般小怪階段呼叫：地下神殿 12%（外圍）/ 18%（內殿）機率刷出隨機七色魔神之眼（場上同時最多 1 顆）
function utMaybeRollDemonEye(mapKey) {
  if (!isUndergroundTempleMap(mapKey)) return null;
  if (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs) && mapState.mobs.some(m => m && m.utDemonEye && !m._dead)) return null;
  let rate = (mapKey === 'ut_inner') ? 0.18 : 0.12;
  if (Math.random() < rate) return utPickRandomDemonEyeId();
  return null;
}

function showAbyssBanner(title, sub, borderColor) {
  if (typeof document === 'undefined' || (typeof state !== 'undefined' && state.ff)) return;
  try {
    let old = document.getElementById('abyss-event-banner');
    if (old) old.remove();
    let el = document.createElement('div');
    el.id = 'abyss-event-banner';
    el.style.cssText = `position:fixed;top:16%;left:50%;transform:translateX(-50%);z-index:9999;pointer-events:none;padding:12px 26px;border-radius:12px;background:linear-gradient(135deg,rgba(45,8,18,0.96),rgba(120,20,25,0.94));border:2px solid ${borderColor || '#fb7185'};box-shadow:0 0 28px rgba(244,63,94,0.65);text-align:center;`;
    el.innerHTML = `<div style="font-size:12px;letter-spacing:3px;color:#fde68a;font-weight:700;">${sub}</div><div style="font-size:20px;font-weight:900;color:#fff;text-shadow:0 0 12px ${borderColor || '#fb7185'};margin-top:3px;">${title}</div>`;
    document.body.appendChild(el);
    setTimeout(() => { if (el && el.parentNode) el.remove(); }, 3400);
  } catch (e) {}
}

// 怪物擊殺結算（由 js/05-kill-progression.js 呼叫）
function onAbyssMobKill(mob, slotIdx) {
  if (!mob || !player) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  // 1. 支配之塔頂樓死神通關標記（解鎖地下神殿遞進門檻）
  if (mob.domBoss && mob.domFloor === 11 && !player.domBeatReaper) {
    player.domBeatReaper = true;
    logSys('<span class="text-amber-300 font-bold">🔥【傲慢之塔地下神殿已解鎖】你已擊敗支配頂樓鐮刀死神！現在可持【地下神殿移動卷軸】（或夢幻傳送符＋100萬金幣）踏入傲慢地下神殿！</span>');
    if (typeof populateMapSelect === 'function' && document.getElementById('map-category')) {
      populateMapSelect(document.getElementById('map-category').value);
    }
  }

  // 2. 銀白魔眼祝福額外加碼魔神的憑證
  if (isAbyssDomainMap(mapState.current) && (player._utEyeWhiteUntil || 0) > now && Math.random() < 0.14) {
    gainItem('mat_demon_god_token', 1, true, true);
    if (!state.ff) logCombat('<span class="text-slate-200 font-bold">✨【銀白魔眼・神殿祝福】</span>額外發掘了【魔神的憑證】×1！', 'sys');
  }

  // 3. 七色魔神之眼擊破獎勵
  if (mob.utDemonEye && mob.utEyeId && UT_DEMON_EYE_BY_ID[mob.utEyeId]) {
    let eye = UT_DEMON_EYE_BY_ID[mob.utEyeId];
    if (eye.id === 'ut_eye_brown') {
      let extraToken = 1 + Math.floor(Math.random() * 2); // 額外 1~2（加上 MOB_DROPS 100% ×1 共 2~3 個）
      gainItem('mat_demon_god_token', extraToken, true, true);
      if (Math.random() < 0.45) gainItem('item_demon_awaken_potion', 1, true, true);
      logCombat(`<span class="font-bold" style="color:${eye.color};">👁️ 擊碎【${eye.n}】！魔族覺醒精華湧出，額外獲得【魔神的憑證】×${extraToken}（飲用魔族覺醒藥水可免疫地下神殿所有詛咒）！</span>`, 'sys');
    } else if (eye.buffKey) {
      player[eye.buffKey] = now + 3000; // 5 分鐘
      if (Math.random() < 0.50) gainItem('mat_demon_god_token', 1, true, true);
      logCombat(`<span class="font-bold" style="color:${eye.color};">👁️ 擊碎【${eye.n}】！獲得 5 分鐘【${eye.buffName}】——${eye.desc}</span>`, 'sys');
      if (typeof calcStats === 'function') calcStats();
    }
    return;
  }

  // 4. 地下神殿・外圍頭目「火焰之影的魔神」
  if (mob.utOuterBoss) {
    let bonusTok = 1 + Math.floor(Math.random() * 3);
    gainItem('mat_demon_god_token', bonusTok, true, true);
    if (!player.utBeatOuterBoss) {
      player.utBeatOuterBoss = true;
      logSys('<span class="text-fuchsia-300 font-bold">🔥【傲慢地下神殿・魔神內殿已開放】你已擊倒「火焰之影的魔神」！終極頭目「火焰之影」正在內殿深處等待挑戰！</span>');
      if (typeof populateMapSelect === 'function' && document.getElementById('map-category')) {
        populateMapSelect(document.getElementById('map-category').value);
      }
    }
    return;
  }

  // 5. 地下神殿・終極頭目「火焰之影」
  if (mob.utShadowBoss) {
    let bonusTok = 4 + Math.floor(Math.random() * 4); // 加上掉落表共 5~8 憑證
    gainItem('mat_demon_god_token', bonusTok, true, true);
    if (!player.utBeatShadow) {
      player.utBeatShadow = true;
      logSys('<span class="text-rose-300 font-bold">🌋【燃燒的炎魔要塞已解鎖】你成功斬殺血之召喚者「火焰之影」！赫歐斯的魔力封印轟然碎裂，通往炎魔要塞的大門已敞開！</span>');
      showAbyssBanner('燃燒的炎魔要塞・封印解除！', '🔥 斬 殺 火 焰 之 影 🔥', '#f97316');
      if (typeof populateMapSelect === 'function' && document.getElementById('map-category')) {
        populateMapSelect(document.getElementById('map-category').value);
      }
    } else {
      logCombat(`<span class="text-rose-300 font-bold">🔥 擊敗【火焰之影】！額外戰利品：【魔神的憑證】×${bonusTok}！</span>`, 'sys');
    }
    return;
  }

  // 6. 炎魔要塞・外域頭目「炎魔・封印魔繭」
  if (mob.bfOuterCocoon) {
    let bonusSh = 2 + Math.floor(Math.random() * 3);
    gainItem('mat_balrog_fort_shard', bonusSh, true, true);
    if (!player.bfBeatCocoon) {
      player.bfBeatCocoon = true;
      logSys('<span class="text-orange-300 font-bold">🌋【炎魔要塞・煉獄玉座已開放】封印魔繭已然碎裂！現在可踏入煉獄玉座直面【炎魔・三階段真身連戰】！</span>');
      if (typeof populateMapSelect === 'function' && document.getElementById('map-category')) {
        populateMapSelect(document.getElementById('map-category').value);
      }
    }
    return;
  }

  // 7. 煉獄玉座・炎魔三階段無縫變身連戰！
  if (mob.balrogPhase === 1 || mob.balrogPhase === 2) {
    state._balrogPhaseSpawn = {
      nextId: mob.balrogNextId,
      nextPhase: mob.balrogPhase + 1,
      slotIdx: slotIdx
    };
    return;
  }
  if (mob.balrogFinal) {
    player.bfBeatBalrog = (player.bfBeatBalrog || 0) + 1;
    let extraMark = 1 + Math.floor(Math.random() * 2); // 加上 100% 必掉 1 個共 2~3 個煉獄印記！
    let extraShard = 4 + Math.floor(Math.random() * 5);
    gainItem('mat_balrog_inferno_mark', extraMark, true, true);
    gainItem('mat_balrog_fort_shard', extraShard, true, true);
    logSys(`<span class="text-amber-300 font-bold">👑【三階段炎魔討伐成功（累計 ${player.bfBeatBalrog} 次）】煉獄真身崩滅！額外獲得【炎魔的煉獄印記】×${extraMark}、【炎魔要塞碎片】×${extraShard}！</span>`);
    showAbyssBanner('炎魔・煉獄真身 討伐成功！', `👑 第 ${player.bfBeatBalrog} 次 稱 霸 煉 獄 玉 座 👑`, '#fbbf24');
  }
}

// 於 killMob 清算尾端立即喚出炎魔第二階段／第三階段（比照支配塔覺醒頭目連戰！）
function utSpawnPendingBalrogPhase() {
  if (!state._balrogPhaseSpawn) return;
  let info = state._balrogPhaseSpawn;
  state._balrogPhaseSpawn = null;
  if (mapState.current !== 'balrog_throne') return;
  let base = DB.mobs[info.nextId];
  if (!base) return;
  let idx = (info.slotIdx >= 0 && info.slotIdx < mapState.mobs.length && !mapState.mobs[info.slotIdx])
    ? info.slotIdx
    : mapState.mobs.findIndex(x => !x);
  if (idx < 0) idx = 1;
  let nextMob = {
    ...base, curHp: base.hp, uid: uid(),
    _born: (typeof _mobBornSeq !== 'undefined' ? ++_mobBornSeq : Date.now()),
    _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus()
  };
  mapState.mobs[idx] = nextMob;
  if (mapState.spawnAt) mapState.spawnAt[idx] = null;
  if (typeof applySherineBuff === 'function') { try { applySherineBuff(idx); } catch (e) {} }
  if (nextMob.hard && typeof initHardSkin === 'function') initHardSkin(nextMob);
  if (typeof egOnMobSpawn === 'function') egOnMobSpawn(nextMob, mapState.current);

  let isFinal = info.nextPhase === 3;
  let msg = isFinal
    ? '<span class="text-orange-400 font-bold">🌋 煉獄玉座崩裂！魔紋炎魔徹底解放本源，化身超巨大熔岩真身【炎魔・煉獄真身(最終)】降臨！</span>'
    : '<span class="text-rose-400 font-bold">🔥 封印魔繭轟然炸碎！暗紅魔紋雙翼破繭而出——【炎魔・魔紋覺醒(二階)】降臨戰場！</span>';
  logCombat(msg, 'enemy');
  if (!state.ff) {
    try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {}
    try { if (typeof vfxBossEntrance === 'function') vfxBossEntrance(nextMob, { sub: isFinal ? '🌋 最 終 階 段 ・ 真 身 降 臨 🌋' : '🔥 第 二 階 段 ・ 魔 紋 覺 醒 🔥', name: nextMob.n }); } catch (e) {}
    showAbyssBanner(nextMob.n, isFinal ? '🌋 炎 魔 三 階 ・ 煉 獄 真 身 🌋' : '🔥 炎 魔 二 階 ・ 魔 紋 覺 醒 🔥', isFinal ? '#f97316' : '#f43f5e');
    if (typeof renderMobs === 'function') renderMobs();
    if (typeof updateUI === 'function') updateUI();
  }
}

// ============================================================
// 六、裝備戰鬥效果：埃癸斯之盾【神盾庇護】、古代魔神4件【煉獄業火】、翠綠魔眼虹吸
// ============================================================
function utArmorOnHurt(mob, dmg) {
  if (!player || player.dead || !(dmg > 0) || !player.eq || !player.eq.shield) return;
  let sd = DB.items[player.eq.shield.id];
  if (!sd || !sd.aegisShieldEff) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  let isAw = sd.aegisShieldEff === 'awakened';
  let chance = isAw ? 0.24 : 0.18;
  let cd = isAw ? 60 : 70;
  if (now >= (player._aegisShieldCd || 0) && Math.random() < chance) {
    player._aegisShieldCd = now + cd;
    player._aegisWardUntil = now + 50; // 5 秒神盾庇護減傷
    let refDmg = Math.round((isAw ? 340 : 220) + (player.lv || 1) * (isAw ? 6 : 4));
    let healTxt = '';
    if (isAw) {
      let h = Math.max(1, Math.floor((player.mhp || 1) * 0.04));
      player.hp = Math.min(player.mhp, (player.hp || 0) + h);
      healTxt = `並回復 ${h} HP`;
    }
    if (mob && mob.curHp > 0 && !mob._dead) {
      mob.curHp = Math.max(0, mob.curHp - refDmg);
      if (typeof _dpsAdd === 'function') _dpsAdd('player', refDmg);
      if (!state.ff) logCombat(`<span class="font-bold" style="color:#fde047;text-shadow:0 0 8px #a16207;">🛡️【${sd.n}・${isAw ? '覺醒神盾庇護' : '神盾庇護'}】</span>啟動 5 秒減傷 -${isAw ? 25 : 20}%，反震 <span class="${getMobColor(mob.lv)}">${mob.n}</span> <b>${refDmg}</b> 點神聖真傷${healTxt}！`, 'player-special');
      if (mob.curHp <= 0 && typeof killMob === 'function') {
        let ti = mapState.mobs.indexOf(mob);
        if (ti >= 0) killMob(ti);
      }
    }
  }
}

function utOnAttackProc(target) {
  if (!player || !target || target.curHp <= 0 || target._dead) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  // 1. 古代魔神 4 件套裝【煉獄業火】：14% 機率造成 260% 烈焰真傷並附 6 秒業火灼燒（CD 4 秒）
  if (player._ancientDemonSet4 && now >= (player._ancientDemonCd || 0) && Math.random() < 0.14) {
    player._ancientDemonCd = now + 40;
    let basePow = 180 + (player.d.extraDmg || 0) * 2.2 + (player.d.meleeDmg || 0) + (player.d.rangedDmg || 0) + (player.d.magicDmg || 0) * 1.6;
    let fireDmg = Math.max(280, Math.round(basePow * 2.6));
    target.curHp = Math.max(0, target.curHp - fireDmg);
    if (typeof _dpsAdd === 'function') _dpsAdd('player', fireDmg);
    if (target.curHp > 0) {
      target._burnDot = { left: 60, dmg: Math.max(60, Math.floor(fireDmg * 0.25)), tick: 10 };
    }
    if (!state.ff) logCombat(`<span class="font-bold" style="color:#fb923c;text-shadow:0 0 8px #9a3412;">🔥【古代魔神套裝・煉獄業火】</span>業火焚燒 <span class="${getMobColor(target.lv)}">${target.n}</span>，造成 <b>${fireDmg}</b> 點烈焰真傷並持續點燃 6 秒！`, 'player-special');
    if (target.curHp <= 0 && typeof killMob === 'function') {
      let ti = mapState.mobs.indexOf(target);
      if (ti >= 0) killMob(ti);
    }
  }

  // 2. 翠綠魔眼【生命虹吸】：15% 回復 4% 最大 HP（CD 3 秒）
  if ((player._utEyeGreenUntil || 0) > now && now >= (player._utEyeGreenCd || 0) && Math.random() < 0.15) {
    player._utEyeGreenCd = now + 30;
    let gh = Math.max(1, Math.floor((player.mhp || 1) * 0.04));
    player.hp = Math.min(player.mhp, (player.hp || 0) + gh);
    if (!state.ff) logCombat(`<span class="text-emerald-300 font-bold">👁️【翠綠魔眼・生命虹吸】</span>汲取生命精華，回復 ${gh} HP！`, 'heal');
  }
}

// ============================================================
// 七、快速入場與【地下神殿 × 炎魔要塞】裂縫總覽面板（由傲慢 1 樓 NPC 觸發；不列於右上角快速傳送下拉）
// ============================================================
function enterAbyssDomainMap(mapKey) {
  let chk = utCanEnterMap(mapKey, player);
  if (!chk.ok) {
    if (typeof alertSysMsg === 'function') alertSysMsg(chk.reason);
    else logSys(`<span class="text-red-400 font-bold">${chk.reason}</span>`);
    return false;
  }
  if (typeof closeNpcInteraction === 'function') { try { closeNpcInteraction(); } catch (e) {} }
  let sel = (typeof document !== 'undefined') ? document.getElementById('map-select') : null;
  if (sel) {
    let hasOpt = sel.options && Array.prototype.some.call(sel.options, o => o && o.value === mapKey);
    if (!hasOpt) {
      let o = document.createElement('option');
      let cfg = (typeof ABYSS_MAPS !== 'undefined' && Array.isArray(ABYSS_MAPS)) ? ABYSS_MAPS.find(c => c.mapId === mapKey) : null;
      o.value = mapKey;
      o.textContent = (cfg && cfg.name) || mapKey;
      sel.appendChild(o);
    }
    sel.value = mapKey;
  }
  if (typeof changeMap === 'function') changeMap(false);
  if (typeof updatePrideFloorIndicator === 'function') updatePrideFloorIndicator();
  return true;
}

function renderAbyssEntrance(container) {
  if (!container) return;
  let reaperOk = utHasReaperUnlock(player);
  let hasDream = (typeof domHasDreamTalisman === 'function') ? domHasDreamTalisman(player) : utHasItem('item_dom_dream_talisman', 1, player);
  let cross = utGetCrossBonuses(player);
  let scrollCnt = utCountItem('item_ut_scroll');
  let shardCnt = utCountItem('mat_torn_temple_shard');
  let tokCnt = utCountItem('mat_demon_god_token');
  let potCnt = utCountItem('item_demon_awaken_potion');
  let fortShCnt = utCountItem('mat_balrog_fort_shard');
  let markCnt = utCountItem('mat_balrog_inferno_mark');

  let crossBadge = cross.tier > 0
    ? `<span class="text-amber-300 font-bold">${cross.name}（${cross.curseImmune ? '✨ 永久免疫地下神殿詛咒＋可瞬移' : `神殿/要塞增傷 +${cross.domainDmgPct}%`}）</span>`
    : '<span class="text-rose-300">尚未擁有聖物（向「烏布尼」製作狂信徒的十字架）</span>';

  let cards = ABYSS_MAPS.map(cfg => {
    let chk = utCanEnterMap(cfg.mapId, player);
    let badge = '';
    if (cfg.mapId === 'ut_outer') {
      badge = reaperOk
        ? (hasDream ? '<span class="text-amber-300">✨ 夢幻符免卷（扣 100 萬金幣）</span>' : `<span class="${scrollCnt > 0 ? 'text-emerald-300' : 'text-rose-300'}">需 地下神殿移動卷軸 ×1（持有 ${scrollCnt}）</span>`)
        : '<span class="text-rose-300">🔒 需先擊敗支配頂樓死神（或持夢幻符）</span>';
    } else if (cfg.mapId === 'ut_inner') {
      badge = player.utBeatOuterBoss
        ? '<span class="text-emerald-300">✅ 已破外圍魔神</span>' + (hasDream ? ' · 夢幻符 100萬金' : ` · 卷軸 ${scrollCnt}`)
        : '<span class="text-rose-300">🔒 需先擊敗外圍祭壇「火焰之影的魔神」</span>';
    } else if (cfg.mapId === 'balrog_fort') {
      badge = player.utBeatShadow
        ? '<span class="text-emerald-300">✅ 已斬殺火焰之影・赫歐斯封印已解</span>'
        : '<span class="text-rose-300">🔒 需先擊敗魔神內殿「火焰之影」</span>';
    } else if (cfg.mapId === 'balrog_throne') {
      badge = (player.utBeatShadow && player.bfBeatCocoon)
        ? `<span class="text-orange-300">🔥 玉座已開（已討伐真身 ${player.bfBeatBalrog || 0} 次・禁止瞬移）</span>`
        : '<span class="text-rose-300">🔒 需先於炎魔要塞外域擊碎「炎魔・封印魔繭」</span>';
    }

    let isBf = cfg.realm === 'bf';
    let btn = chk.ok
      ? `<button type="button" onclick="enterAbyssDomainMap('${cfg.mapId}')" class="btn px-3 py-1.5 text-xs font-bold shrink-0 ${isBf ? 'bg-orange-800 hover:bg-orange-700 border-orange-400 text-amber-100' : 'bg-rose-900 hover:bg-rose-800 border-rose-500 text-white'}">進入</button>`
      : `<button type="button" disabled class="btn px-3 py-1.5 text-xs bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed shrink-0">未解鎖</button>`;

    return `
      <div class="flex items-center justify-between gap-3 p-2.5 rounded-lg border ${chk.ok ? (isBf ? 'border-orange-500/60 bg-orange-950/30' : 'border-rose-600/50 bg-slate-900/85') : 'border-slate-800 bg-slate-950/60 opacity-75'}">
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="${cfg.bossIcon}" class="w-12 h-12 object-contain rounded bg-slate-950/90 border border-slate-700 shrink-0" alt="${cfg.bossName}">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-bold text-sm ${isBf ? 'text-orange-300' : 'text-rose-300'}">${cfg.name}</span>
              <span class="text-[11px] text-amber-300">${cfg.lvRange}</span>
            </div>
            <div class="text-[11px] text-slate-200 mt-0.5">頭目：<b>${cfg.bossName}</b></div>
            <div class="text-[10px] text-slate-400 mt-0.5 leading-snug">${cfg.desc}</div>
            <div class="text-[11px] mt-1">${badge}</div>
          </div>
        </div>
        ${btn}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="flex flex-col gap-2.5 text-sm">
      <div class="p-2.5 rounded-lg border border-rose-500/50 bg-gradient-to-r from-slate-950 via-rose-950/45 to-orange-950/40 text-xs flex flex-col gap-1">
        <div class="font-bold text-amber-300 text-sm">🔥 傲慢之塔地下神殿 × 燃燒的炎魔要塞</div>
        <div class="text-slate-300">目前聖物狀態：${crossBadge}</div>
        <div class="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-300 mt-0.5">
          <span>移動卷軸 <b class="text-amber-300">${scrollCnt}</b></span>
          <span>移動碎片 <b class="text-amber-200">${shardCnt}</b></span>
          <span>魔神憑證 <b class="text-rose-300">${tokCnt}</b></span>
          <span>覺醒藥水 <b class="text-yellow-300">${potCnt}</b></span>
          <span>要塞碎片 <b class="text-red-300">${fortShCnt}</b></span>
          <span>煉獄印記 <b class="text-orange-300">${markCnt}</b></span>
        </div>
      </div>
      <div class="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">${cards}</div>
    </div>
  `;
}

// ============================================================
// 八、NPC 1：「烏布尼（地下神殿聖物製作）」即時分頁鍛造介面
// ============================================================
const UBUNI_RECIPES = [
  // --- Tab 1: 卷軸與覺醒藥水 ---
  {
    tab: 'scroll', id: 'item_ut_scroll', cnt: 1, tag: '地下神殿門票', gold: 5000000, batchAll: true,
    req: [{ id: 'mat_torn_temple_shard', cnt: 20 }],
    desc: '將 20 張【撕裂的神殿移動碎片】拼合為 1 張【地下神殿移動卷軸】。'
  },
  {
    tab: 'scroll', id: 'item_ut_scroll', cnt: 1, tag: '殘渣速製', gold: 12000000,
    req: [{ id: 'mat_awaken_remnant', cnt: 5 }, { id: 'mat_black_blood', cnt: 30 }],
    desc: '以支配之塔【覺醒的殘渣】直接編織地下神殿空間卷軸。'
  },
  {
    tab: 'scroll', id: 'item_demon_awaken_potion', cnt: 1, tag: '解咒靈藥', gold: 3000000, batchAll: true,
    req: [{ id: 'mat_demon_god_token', cnt: 4 }, { id: 'mat_torn_temple_shard', cnt: 5 }],
    desc: '飲用後 10 分鐘內免疫地下神殿所有詛咒，對神殿／要塞頭目增傷 +12%！'
  },
  // --- Tab 2: 聖物【狂信徒的十字架 1～8 階 → 魔神的十字架 → 祝福的魔神的十字架】 ---
  {
    tab: 'cross', id: 'relic_fanatic_cross_1', cnt: 1, tag: '聖物 1 階', gold: 10000000,
    req: [{ id: 'mat_demon_god_token', cnt: 15 }, { id: 'mat_awaken_remnant', cnt: 10 }],
    desc: '鑄造 1 階聖物（背包持有即生效）：全命中+1、神殿/支配/要塞對怪最終傷害 +3%、經驗 +2%。'
  },
  {
    tab: 'cross', id: 'relic_fanatic_cross_2', cnt: 1, tag: '聖物 2 階', gold: 15000000,
    req: [{ id: 'relic_fanatic_cross_1', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 25 }, { id: 'mat_awaken_remnant', cnt: 15 }],
    desc: '進階 2 階聖物：全命中+2、神殿/支配/要塞最終傷害 +5%、經驗 +4%。'
  },
  {
    tab: 'cross', id: 'relic_fanatic_cross_3', cnt: 1, tag: '聖物 3 階', gold: 25000000,
    req: [{ id: 'relic_fanatic_cross_2', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 40 }, { id: 'mat_awaken_remnant', cnt: 20 }, { id: 'sherine_crystal', cnt: 15 }],
    desc: '進階 3 階聖物：全命中+3、異常抗性+2%、神殿/支配/要塞最終傷害 +7%、經驗 +6%。'
  },
  {
    tab: 'cross', id: 'relic_fanatic_cross_4', cnt: 1, tag: '聖物 4 階', gold: 35000000,
    req: [{ id: 'relic_fanatic_cross_3', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 60 }, { id: 'mat_awaken_remnant', cnt: 30 }, { id: 'sherine_crystal', cnt: 25 }],
    desc: '進階 4 階聖物：全命中+4、異常抗性+4%、神殿/支配/要塞最終傷害 +9%、經驗 +8%。'
  },
  {
    tab: 'cross', id: 'relic_fanatic_cross_5', cnt: 1, tag: '聖物 5 階', gold: 50000000,
    req: [{ id: 'relic_fanatic_cross_4', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 85 }, { id: 'mat_awaken_remnant', cnt: 45 }, { id: 'sherine_crystal_relic', cnt: 20 }],
    desc: '進階 5 階聖物：AC-1、全命中+5、異常抗性+6%、神殿/支配/要塞最終傷害 +11%、經驗 +10%。'
  },
  {
    tab: 'cross', id: 'relic_fanatic_cross_6', cnt: 1, tag: '聖物 6 階', gold: 70000000,
    req: [{ id: 'relic_fanatic_cross_5', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 110 }, { id: 'mat_awaken_remnant', cnt: 60 }, { id: 'sherine_crystal_relic', cnt: 35 }],
    desc: '進階 6 階聖物：AC-1、DR+1、全命中+6、異常抗性+7%、神殿/支配/要塞最終傷害 +13%、經驗 +11%。'
  },
  {
    tab: 'cross', id: 'relic_fanatic_cross_7', cnt: 1, tag: '聖物 7 階', gold: 100000000,
    req: [{ id: 'relic_fanatic_cross_6', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 140 }, { id: 'mat_awaken_remnant', cnt: 80 }, { id: 'mat_reaper_breath', cnt: 15 }, { id: 'sherine_crystal_relic', cnt: 50 }],
    desc: '進階 7 階聖物：AC-2、DR+2、全命中+7、異常抗性+8%、神殿/支配/要塞最終傷害 +14%、經驗 +12%。'
  },
  {
    tab: 'cross', id: 'relic_fanatic_cross_8', cnt: 1, tag: '聖物 8 階', gold: 150000000,
    req: [{ id: 'relic_fanatic_cross_7', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 180 }, { id: 'mat_awaken_remnant', cnt: 100 }, { id: 'mat_reaper_breath', cnt: 25 }, { id: 'sherine_crystal_relic', cnt: 70 }, { id: 'aden_holy_emblem', cnt: 10 }],
    desc: '進階 8 階聖物：AC-2、DR+3、全命中+8、異常抗性+9%、神殿/支配/要塞最終傷害 +16%、經驗 +13%。'
  },
  {
    tab: 'cross', id: 'relic_demon_god_cross', cnt: 1, tag: '傳說 9 階・永久解咒', gold: 300000000,
    req: [{ id: 'relic_fanatic_cross_8', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 260 }, { id: 'mat_awaken_remnant', cnt: 150 }, { id: 'mat_reaper_breath', cnt: 45 }, { id: 'sherine_crystal_relic', cnt: 100 }, { id: 'aden_holy_emblem', cnt: 20 }, { id: 'mat_holy_relic', cnt: 40 }],
    desc: '✨ 昇華為【魔神的十字架】！永久免疫地下神殿所有詛咒＋地下神殿自由瞬移！AC-3、DR+4、全命中+10、異常抗性+12%、神殿/支配/要塞最終傷害 +20%、經驗 +18%。'
  },
  {
    tab: 'cross', id: 'relic_demon_god_cross_b', cnt: 1, tag: '神話 10 階・至高聖物', gold: 800000000,
    req: [{ id: 'relic_demon_god_cross', cnt: 1 }, { id: 'mat_demon_god_token', cnt: 400 }, { id: 'mat_balrog_inferno_mark', cnt: 40 }, { id: 'mat_balrog_fort_shard', cnt: 250 }, { id: 'mat_reaper_breath', cnt: 80 }, { id: 'sherine_crystal_relic', cnt: 160 }, { id: 'aden_holy_emblem', cnt: 40 }, { id: 'mat_halpas_heart', cnt: 5 }],
    desc: '👑 終極神話聖物【祝福的魔神的十字架】！永久解咒＋自由瞬移！AC-5、DR+6、全命中+14、異常抗性+18%、常駐全傷+5%、神殿/支配/要塞最終傷害再+28%、經驗+25%！'
  },
  // --- Tab 3: 神話盾牌【埃癸斯之盾】與【覺醒】 ---
  {
    tab: 'shield', id: 'shield_aegis', cnt: 1, tag: '神話盾牌', gold: 450000000,
    req: [
      { id: 'mat_demon_god_token', cnt: 260 },
      { id: 'mat_awaken_remnant', cnt: 180 },
      { id: 'mat_reaper_breath', cnt: 50 },
      { id: 'sherine_crystal_relic', cnt: 110 },
      { id: 'aden_holy_emblem', cnt: 25 },
      { id: 'mat_antharas_heart', cnt: 5 },
      { id: 'mat_fafurion_heart', cnt: 5 },
      { id: 'mat_blackmithril_plate', cnt: 45 }
    ],
    desc: '首件神話級盾牌！AC-10、DR+6、MR+15、HP+350、常駐受傷害-8%、【神盾庇護】受擊啟動 5 秒減傷 -20% 並反震神聖真傷。'
  },
  {
    tab: 'shield', id: 'shield_aegis_awaken', cnt: 1, tag: '覺醒神話盾牌', gold: 1000000000,
    req: [
      { id: 'shield_aegis', cnt: 1 },
      { id: 'mat_balrog_inferno_mark', cnt: 50 },
      { id: 'mat_balrog_fort_shard', cnt: 260 },
      { id: 'mat_demon_god_token', cnt: 320 },
      { id: 'mat_reaper_breath', cnt: 80 },
      { id: 'sherine_crystal_relic', cnt: 160 },
      { id: 'aden_holy_emblem', cnt: 45 },
      { id: 'mat_halpas_heart', cnt: 6 },
      { id: 'mat_aurakia_essence', cnt: 35 }
    ],
    desc: '將【埃癸斯之盾】覺醒重鑄！AC-13、DR+10、MR+25、HP+550、全傷+6%、常駐受傷害-12%、【覺醒神盾庇護】減傷 -25%＋高額神聖反震＋回復 4% HP！'
  }
];

let _ubuniUiTab = 'scroll';
let _ubuniContainerEl = null;

function _ubuniTargetContainer() {
  if (_ubuniContainerEl && _ubuniContainerEl.isConnected !== false) return _ubuniContainerEl;
  if (typeof document === 'undefined') return null;
  return document.getElementById('interaction-content') || document.getElementById('npc-interaction-content');
}

function _utReq(rec) {
  return (typeof classicResolveReqList === 'function') ? classicResolveReqList(rec.req) : rec.req;
}

function ubuniCanCraft(rec) {
  if (!rec || !DB.items[rec.id]) return { ok: false, reason: '配方無效' };
  if ((player.gold || 0) < (rec.gold || 0)) return { ok: false, reason: '金幣不足' };
  for (let r of _utReq(rec)) {
    if (!utHasItem(r.id, r.cnt, player)) return { ok: false, reason: `缺少 ${DB.items[r.id] ? DB.items[r.id].n : r.id}` };
  }
  return { ok: true };
}

function ubuniCraft(idx, craftAll = false) {
  let rec = UBUNI_RECIPES[idx];
  if (!rec) return false;
  let reqs = _utReq(rec);
  let times = 1;
  if (craftAll && rec.batchAll) {
    let maxT = Infinity;
    for (let r of reqs) maxT = Math.min(maxT, Math.floor(utCountItem(r.id) / r.cnt));
    if (rec.gold > 0) maxT = Math.min(maxT, Math.floor((player.gold || 0) / rec.gold));
    times = Math.max(0, maxT);
    if (times <= 0) { logSys('<span class="text-red-400">材料或金幣不足，無法合成。</span>'); return false; }
  } else {
    let chk = ubuniCanCraft(rec);
    if (!chk.ok) { logSys(`<span class="text-red-400">無法製作【${DB.items[rec.id].n}】：${chk.reason}。</span>`); return false; }
  }
  if (rec.gold > 0) player.gold -= rec.gold * times;
  reqs.forEach(r => utConsumeItem(r.id, r.cnt * times));
  gainItem(rec.id, (rec.cnt || 1) * times, true, true);
  logSys(`<span class="text-amber-300 font-bold">✝️【烏布尼・神殿聖物鑄造】成功製作了【${DB.items[rec.id].n}】×${(rec.cnt || 1) * times}！</span>`);
  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  let box = _ubuniTargetContainer();
  if (box) renderUbuniCraftUI(box);
  return true;
}

function setUbuniTab(tab) {
  _ubuniUiTab = tab;
  let box = _ubuniTargetContainer();
  if (box) renderUbuniCraftUI(box);
}

function _renderRecipeCardsHtml(recipes, activeTab, canFn, craftFnName, accentBtnCls, tagCls) {
  return recipes.map((rec, idx) => {
    if (rec.tab !== activeTab) return '';
    let itemDef = DB.items[rec.id];
    if (!itemDef) return '';
    let chk = canFn(rec);
    let iconUrl = (typeof getIconUrl === 'function') ? getIconUrl(itemDef) : '';
    let reqChips = _utReq(rec).map(r => {
      let have = utCountItem(r.id);
      let ok = have >= r.cnt;
      let nm = DB.items[r.id] ? DB.items[r.id].n : r.id;
      return `<span class="inline-block px-1.5 py-0.5 rounded border ${ok ? 'border-emerald-600/60 bg-emerald-950/50 text-emerald-300' : 'border-rose-700/60 bg-rose-950/40 text-rose-300'}">${nm} ${have}/${r.cnt}</span>`;
    });
    if (rec.gold > 0) {
      let gOk = (player.gold || 0) >= rec.gold;
      reqChips.push(`<span class="inline-block px-1.5 py-0.5 rounded border ${gOk ? 'border-amber-600/60 bg-amber-950/50 text-amber-300' : 'border-rose-700/60 bg-rose-950/40 text-rose-300'}">金幣 ${rec.gold.toLocaleString()}</span>`);
    }
    let batchBtn = (rec.batchAll && chk.ok)
      ? `<button type="button" onclick="${craftFnName}(${idx}, true)" class="btn px-2.5 py-1 text-xs bg-amber-800 hover:bg-amber-700 border-amber-400 text-amber-100 font-bold">全部製作</button>`
      : '';
    return `
      <div class="flex items-start justify-between gap-3 p-2.5 rounded-lg border border-slate-700/80 bg-slate-900/85">
        <div class="flex items-start gap-2.5 min-w-0">
          ${iconUrl ? `<img src="${iconUrl}" class="w-11 h-11 object-contain rounded bg-slate-950/90 border border-slate-700 shrink-0 mt-0.5">` : ''}
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-bold text-sm ${itemDef.mythic ? 'c-mythic' : (itemDef.legend ? 'text-amber-300' : 'text-slate-100')}">${itemDef.n}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded border ${tagCls}">${rec.tag}</span>
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">${rec.desc}</div>
            <div class="text-[11px] flex flex-wrap gap-1 mt-1.5">${reqChips.join('')}</div>
          </div>
        </div>
        <div class="flex flex-col gap-1 shrink-0 mt-0.5">
          <button type="button" onclick="${craftFnName}(${idx}, false)" ${chk.ok ? '' : 'disabled'} class="btn px-3 py-1.5 text-xs font-bold ${chk.ok ? accentBtnCls : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'}">製作</button>
          ${batchBtn}
        </div>
      </div>
    `;
  }).join('');
}

function renderUbuniCraftUI(container) {
  if (container) _ubuniContainerEl = container;
  let target = container || _ubuniTargetContainer();
  if (!target) return;
  let cross = utGetCrossBonuses(player);
  let tabBtn = (k, label) => {
    let act = _ubuniUiTab === k;
    return `<button type="button" onclick="setUbuniTab('${k}')" class="btn px-3 py-1.5 text-xs font-bold ${act ? 'bg-rose-800 border-rose-400 text-white' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'}">${label}</button>`;
  };
  let listHtml = _renderRecipeCardsHtml(
    UBUNI_RECIPES, _ubuniUiTab, ubuniCanCraft, 'ubuniCraft',
    'bg-rose-800 hover:bg-rose-700 border-rose-400 text-white',
    'bg-rose-950 border-rose-600/50 text-rose-200'
  );
  target.innerHTML = `
    <div class="flex flex-col gap-3 p-1 text-sm">
      <div class="p-3 rounded-lg border border-rose-600/50 bg-gradient-to-r from-slate-900 via-rose-950/50 to-slate-900">
        <div class="font-bold text-rose-200 text-base">✝️ 烏布尼 — 地下神殿聖物與神盾製作</div>
        <div class="text-xs text-slate-300 mt-1">「沒有魔神的十字架或魔族覺醒藥水，任何凡人都將被地下神殿的詛咒吞噬。集齊憑證，我將為你鑄造免疫詛咒的聖物與埃癸斯神盾！」</div>
        <div class="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs">
          <span>當前聖物：<b class="text-amber-300">${cross.name}</b></span>
          <span>移動碎片：<b class="text-amber-200">${utCountItem('mat_torn_temple_shard')}</b></span>
          <span>魔神憑證：<b class="text-rose-300">${utCountItem('mat_demon_god_token')}</b></span>
          <span>煉獄印記：<b class="text-orange-300">${utCountItem('mat_balrog_inferno_mark')}</b></span>
          ${(typeof isClassicDeSherine === 'function' && isClassicDeSherine()) ? `<span>傳說精粹：<b class="text-amber-300">${utCountItem('mat_grade_legend_core')}</b></span>` : `<span>遺物結晶：<b class="text-violet-300">${utCountItem('sherine_crystal_relic')}</b></span>`}
          <span>金幣：<b class="text-amber-300">${(player.gold || 0).toLocaleString()}</b></span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        ${tabBtn('scroll', '📜 移動卷軸／解咒藥水')}
        ${tabBtn('cross', '✝️ 聖物：魔神的十字架')}
        ${tabBtn('shield', '🛡️ 神話盾牌：埃癸斯之盾')}
      </div>
      <div class="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">${listHtml}</div>
    </div>
  `;
}

// ============================================================
// 九、NPC 2：「赫克托爾（燃燒的炎魔要塞工匠）」即時分頁鍛造介面
// ============================================================
const HEKTOR_RECIPES = [
  // --- Tab 1: 古代魔神四件套神話防具 ---
  {
    tab: 'armor', id: 'shin_ancient_demon', cnt: 1, tag: '神話脛甲', gold: 450000000,
    req: [
      { id: 'mat_balrog_fort_shard', cnt: 240 },
      { id: 'mat_balrog_inferno_mark', cnt: 20 },
      { id: 'mat_demon_god_token', cnt: 200 },
      { id: 'mat_flame_heart', cnt: 15 },
      { id: 'sherine_crystal_relic', cnt: 110 },
      { id: 'aden_holy_emblem', cnt: 25 },
      { id: 'mat_antharas_heart', cnt: 5 },
      { id: 'mat_blackmithril_plate', cnt: 45 }
    ],
    desc: '【古代魔神套裝】AC-9、HP+300、DR+4、全傷害+5、無視硬皮 4%（2件/4件觸發強大套裝共鳴與煉獄業火）。'
  },
  {
    tab: 'armor', id: 'clk_ancient_demon', cnt: 1, tag: '神話斗篷', gold: 450000000,
    req: [
      { id: 'mat_balrog_fort_shard', cnt: 240 },
      { id: 'mat_balrog_inferno_mark', cnt: 20 },
      { id: 'mat_demon_god_token', cnt: 200 },
      { id: 'mat_flame_heart', cnt: 15 },
      { id: 'sherine_crystal_relic', cnt: 110 },
      { id: 'aden_holy_emblem', cnt: 25 },
      { id: 'mat_lindvior_heart', cnt: 5 },
      { id: 'mat_blackmithril_plate', cnt: 45 }
    ],
    desc: '【古代魔神套裝】AC-9、MR+25、DR+5、HP+250、MP+200、MP回復+12、全異常抗性+12%。'
  },
  {
    tab: 'armor', id: 'bts_ancient_demon', cnt: 1, tag: '神話長靴', gold: 450000000,
    req: [
      { id: 'mat_balrog_fort_shard', cnt: 240 },
      { id: 'mat_balrog_inferno_mark', cnt: 20 },
      { id: 'mat_demon_god_token', cnt: 200 },
      { id: 'mat_flame_heart', cnt: 15 },
      { id: 'sherine_crystal_relic', cnt: 110 },
      { id: 'aden_holy_emblem', cnt: 25 },
      { id: 'mat_fafurion_heart', cnt: 5 },
      { id: 'mat_blackmithril_plate', cnt: 45 }
    ],
    desc: '【古代魔神套裝】AC-8、攻速+10%、全命中+6、HP+240、DR+3。'
  },
  {
    tab: 'armor', id: 'glv_ancient_demon', cnt: 1, tag: '神話手套', gold: 450000000,
    req: [
      { id: 'mat_balrog_fort_shard', cnt: 240 },
      { id: 'mat_balrog_inferno_mark', cnt: 20 },
      { id: 'mat_demon_god_token', cnt: 200 },
      { id: 'mat_flame_heart', cnt: 15 },
      { id: 'sherine_crystal_relic', cnt: 110 },
      { id: 'aden_holy_emblem', cnt: 25 },
      { id: 'mat_valakas_heart', cnt: 5 },
      { id: 'mat_blackmithril_plate', cnt: 45 }
    ],
    desc: '【古代魔神套裝】AC-8、全傷害+6、全爆擊率+6%、全爆擊傷害+18%。'
  },
  // --- Tab 2: 古代魔神（覺醒）四件套昇華 ---
  {
    tab: 'awaken', id: 'shin_ancient_demon_awaken', cnt: 1, tag: '覺醒神話脛甲', gold: 900000000,
    req: [
      { id: 'shin_ancient_demon', cnt: 1 },
      { id: 'mat_balrog_inferno_mark', cnt: 45 },
      { id: 'mat_balrog_fort_shard', cnt: 280 },
      { id: 'mat_reaper_breath', cnt: 70 },
      { id: 'sherine_crystal_relic', cnt: 150 },
      { id: 'aden_holy_emblem', cnt: 40 },
      { id: 'mat_halpas_heart', cnt: 5 },
      { id: 'mat_halpas_essence', cnt: 30 }
    ],
    desc: '覺醒昇華！AC-12、HP+500、DR+7、全傷害+9、無視硬皮 8%、最終全傷害+5%（計入古代魔神套裝）。'
  },
  {
    tab: 'awaken', id: 'clk_ancient_demon_awaken', cnt: 1, tag: '覺醒神話斗篷', gold: 900000000,
    req: [
      { id: 'clk_ancient_demon', cnt: 1 },
      { id: 'mat_balrog_inferno_mark', cnt: 45 },
      { id: 'mat_balrog_fort_shard', cnt: 280 },
      { id: 'mat_reaper_breath', cnt: 70 },
      { id: 'sherine_crystal_relic', cnt: 150 },
      { id: 'aden_holy_emblem', cnt: 40 },
      { id: 'mat_halpas_heart', cnt: 5 },
      { id: 'mat_aurakia_essence', cnt: 30 }
    ],
    desc: '覺醒昇華！AC-12、MR+38、DR+8、HP+420、MP+320、MP回復+20、異常抗性+20%、最終全傷害+5%。'
  },
  {
    tab: 'awaken', id: 'bts_ancient_demon_awaken', cnt: 1, tag: '覺醒神話長靴', gold: 900000000,
    req: [
      { id: 'bts_ancient_demon', cnt: 1 },
      { id: 'mat_balrog_inferno_mark', cnt: 45 },
      { id: 'mat_balrog_fort_shard', cnt: 280 },
      { id: 'mat_reaper_breath', cnt: 70 },
      { id: 'sherine_crystal_relic', cnt: 150 },
      { id: 'aden_holy_emblem', cnt: 40 },
      { id: 'mat_halpas_heart', cnt: 5 },
      { id: 'mat_halpas_obsession', cnt: 30 }
    ],
    desc: '覺醒昇華！AC-11、攻速+16%、全命中+10、HP+400、DR+6、最終全傷害+5%。'
  },
  {
    tab: 'awaken', id: 'glv_ancient_demon_awaken', cnt: 1, tag: '覺醒神話手套', gold: 900000000,
    req: [
      { id: 'glv_ancient_demon', cnt: 1 },
      { id: 'mat_balrog_inferno_mark', cnt: 45 },
      { id: 'mat_balrog_fort_shard', cnt: 280 },
      { id: 'mat_reaper_breath', cnt: 70 },
      { id: 'sherine_crystal_relic', cnt: 150 },
      { id: 'aden_holy_emblem', cnt: 40 },
      { id: 'mat_halpas_heart', cnt: 5 },
      { id: 'mat_ken_soul_crystal', cnt: 25 }
    ],
    desc: '覺醒昇華！AC-11、全傷害+10、全爆擊率+10%、全爆擊傷害+30%、最終全傷害+5%。'
  },
  // --- Tab 3: 炎魔核心煉化／技能箱 ---
  {
    tab: 'exchange', id: 'mat_balrog_inferno_mark', cnt: 1, tag: '碎片提煉', gold: 15000000, batchAll: true,
    req: [{ id: 'mat_balrog_fort_shard', cnt: 30 }, { id: 'mat_flame_heart', cnt: 2 }],
    desc: '將 30 個【炎魔要塞碎片】與 2 顆【炎魔之心】在煉獄熔爐中壓縮提煉為 1 個【炎魔的煉獄印記】。'
  },
  {
    tab: 'exchange', id: 'mat_balrog_inferno_mark', cnt: 3, tag: '血光斗篷昇華', gold: 25000000,
    req: [{ id: 'clk_flame_blood', cnt: 1 }, { id: 'mat_balrog_fort_shard', cnt: 20 }],
    desc: '將舊時代【炎魔的血光斗篷】投入爐火昇華熔解，直接換取 3 個【炎魔的煉獄印記】！'
  }
];

let _hektorUiTab = 'armor';
let _hektorContainerEl = null;

function _hektorTargetContainer() {
  if (_hektorContainerEl && _hektorContainerEl.isConnected !== false) return _hektorContainerEl;
  if (typeof document === 'undefined') return null;
  return document.getElementById('interaction-content') || document.getElementById('npc-interaction-content');
}

function hektorCanCraft(rec) {
  if (!rec || !DB.items[rec.id]) return { ok: false, reason: '配方無效' };
  if ((player.gold || 0) < (rec.gold || 0)) return { ok: false, reason: '金幣不足' };
  for (let r of _utReq(rec)) {
    if (!utHasItem(r.id, r.cnt, player)) return { ok: false, reason: `缺少 ${DB.items[r.id] ? DB.items[r.id].n : r.id}` };
  }
  return { ok: true };
}

function hektorCraft(idx, craftAll = false) {
  let rec = HEKTOR_RECIPES[idx];
  if (!rec) return false;
  let reqs = _utReq(rec);
  let times = 1;
  if (craftAll && rec.batchAll) {
    let maxT = Infinity;
    for (let r of reqs) maxT = Math.min(maxT, Math.floor(utCountItem(r.id) / r.cnt));
    if (rec.gold > 0) maxT = Math.min(maxT, Math.floor((player.gold || 0) / rec.gold));
    times = Math.max(0, maxT);
    if (times <= 0) { logSys('<span class="text-red-400">材料或金幣不足，無法煉化。</span>'); return false; }
  } else {
    let chk = hektorCanCraft(rec);
    if (!chk.ok) { logSys(`<span class="text-red-400">無法鍛造【${DB.items[rec.id].n}】：${chk.reason}。</span>`); return false; }
  }
  if (rec.gold > 0) player.gold -= rec.gold * times;
  reqs.forEach(r => utConsumeItem(r.id, r.cnt * times));
  gainItem(rec.id, (rec.cnt || 1) * times, true, true);
  logSys(`<span class="text-orange-300 font-bold">🔨【赫克托爾・炎魔熔爐】成功鍛造了【${DB.items[rec.id].n}】×${(rec.cnt || 1) * times}！</span>`);
  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  let box = _hektorTargetContainer();
  if (box) renderHektorCraftUI(box);
  return true;
}

function setHektorTab(tab) {
  _hektorUiTab = tab;
  let box = _hektorTargetContainer();
  if (box) renderHektorCraftUI(box);
}

function renderHektorCraftUI(container) {
  if (container) _hektorContainerEl = container;
  let target = container || _hektorTargetContainer();
  if (!target) return;
  let tabBtn = (k, label) => {
    let act = _hektorUiTab === k;
    return `<button type="button" onclick="setHektorTab('${k}')" class="btn px-3 py-1.5 text-xs font-bold ${act ? 'bg-orange-800 border-orange-400 text-white' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'}">${label}</button>`;
  };
  let listHtml = _renderRecipeCardsHtml(
    HEKTOR_RECIPES, _hektorUiTab, hektorCanCraft, 'hektorCraft',
    'bg-orange-800 hover:bg-orange-700 border-orange-400 text-white',
    'bg-orange-950 border-orange-600/50 text-orange-200'
  );
  target.innerHTML = `
    <div class="flex flex-col gap-3 p-1 text-sm">
      <div class="p-3 rounded-lg border border-orange-600/50 bg-gradient-to-r from-slate-900 via-orange-950/50 to-slate-900">
        <div class="font-bold text-orange-200 text-base">🌋 赫克托爾 — 燃燒的炎魔要塞熔爐</div>
        <div class="text-xs text-slate-300 mt-1">「唯有踏破三階段炎魔真身的強者，才配披上【古代魔神四件套】！準備好海量要塞碎片、煉獄印記、${(typeof isClassicDeSherine === 'function' && isClassicDeSherine()) ? '傳說神兵精粹' : '遺物席琳結晶'}與龍神之心吧！」</div>
        <div class="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs">
          <span>要塞碎片：<b class="text-red-300">${utCountItem('mat_balrog_fort_shard')}</b></span>
          <span>煉獄印記：<b class="text-orange-300">${utCountItem('mat_balrog_inferno_mark')}</b></span>
          <span>魔神憑證：<b class="text-rose-300">${utCountItem('mat_demon_god_token')}</b></span>
          <span>炎魔之心：<b class="text-amber-300">${utCountItem('mat_flame_heart')}</b></span>
          ${(typeof isClassicDeSherine === 'function' && isClassicDeSherine()) ? `<span>傳說精粹：<b class="text-amber-300">${utCountItem('mat_grade_legend_core')}</b></span>` : `<span>遺物結晶：<b class="text-violet-300">${utCountItem('sherine_crystal_relic')}</b></span>`}
          <span>金幣：<b class="text-amber-300">${(player.gold || 0).toLocaleString()}</b></span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        ${tabBtn('armor', '🛡️ 古代魔神四件套')}
        ${tabBtn('awaken', '🔥 古代魔神(覺醒)昇華')}
        ${tabBtn('exchange', '⚗️ 核心煉化／技能箱')}
      </div>
      <div class="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">${listHtml}</div>
    </div>
  `;
}

// ============================================================
// 十、戰鬥中地下神殿詛咒／魔神之眼狀態摘要條（供 UI 顯示）
// ============================================================
function utGetStatusBadgesHtml() {
  if (!player || typeof mapState === 'undefined') return '';
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  let badges = [];
  if (isUndergroundTempleMap(mapState.current)) {
    if (utHasCurseImmunity(player)) {
      let rem = Math.max(0, Math.ceil(((player._utBlessUntil || 0) - now) / 10));
      let cross = utGetCrossBonuses(player);
      badges.push(`<span class="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/70 text-emerald-300 text-[10px] font-bold">✝️ 詛咒免疫${cross.curseImmune ? '(十字架)' : `(祝福 ${rem}s)`}</span>`);
    } else {
      badges.push(`<span class="px-1.5 py-0.5 rounded bg-rose-950/95 border border-rose-500 text-rose-300 text-[10px] font-bold">☠️ 地下神殿詛咒（傷-18%/藥-20%/抗-15%）</span>`);
    }
  }
  const eyeTimers = [
    ['_utEyeRedUntil',    '👁️紅眼+15%傷', '#f43f5e'],
    ['_utEyeBlueUntil',   '👁️藍眼-12%傷', '#38bdf8'],
    ['_utEyeYellowUntil', '👁️黃眼爆擊+',  '#fbbf24'],
    ['_utEyePurpleUntil', '👁️紫眼奧術+',  '#c084fc'],
    ['_utEyeGreenUntil',  '👁️綠眼吸血',   '#4ade80'],
    ['_utEyeWhiteUntil',  '👁️白眼+30%EXP','#e2e8f0']
  ];
  eyeTimers.forEach(([k, lbl, col]) => {
    if ((player[k] || 0) > now) {
      let s = Math.ceil((player[k] - now) / 10);
      badges.push(`<span class="px-1.5 py-0.5 rounded bg-slate-900/90 border text-[10px] font-bold" style="color:${col};border-color:${col}88;">${lbl} ${s}s</span>`);
    }
  });
  // 🔥 v5.2.6 地下神殿／炎魔要塞移除右上角快速傳送後，於圖內已破外圍頭目時提供免費深入下一區按鈕（免回村重扣卷軸）
  if (mapState.current === 'ut_outer' && player.utBeatOuterBoss) {
    badges.push(`<button type="button" onclick="enterAbyssDomainMap('ut_inner')" style="pointer-events:auto;" class="px-2 py-0.5 rounded bg-rose-800 hover:bg-rose-700 border border-rose-400 text-rose-100 text-[10px] font-bold cursor-pointer shadow">🔥 深入魔神內殿 →</button>`);
  } else if (mapState.current === 'balrog_fort' && player.utBeatShadow && player.bfBeatCocoon) {
    badges.push(`<button type="button" onclick="enterAbyssDomainMap('balrog_throne')" style="pointer-events:auto;" class="px-2 py-0.5 rounded bg-orange-800 hover:bg-orange-700 border border-orange-400 text-amber-100 text-[10px] font-bold cursor-pointer shadow">🌋 深入煉獄玉座 →</button>`);
  }
  return badges.join(' ');
}

let _utHudLastHtml = '';
function utSyncBattleHud() {
  if (typeof document === 'undefined') return;
  let bv = document.getElementById('battle-view');
  if (!bv) return;
  let html = utGetStatusBadgesHtml();
  let bar = document.getElementById('ut-domain-hud');
  if (!html) {
    if (bar && !bar.classList.contains('hidden')) { bar.classList.add('hidden'); bar.innerHTML = ''; _utHudLastHtml = ''; }
    return;
  }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'ut-domain-hud';
    bar.style.cssText = 'position:absolute;top:6px;left:50%;transform:translateX(-50%);z-index:26;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;pointer-events:none;max-width:94%;';
    bv.appendChild(bar);
  }
  if (bar.classList.contains('hidden')) bar.classList.remove('hidden');
  if (html !== _utHudLastHtml) {
    bar.innerHTML = html;
    _utHudLastHtml = html;
  }
}
