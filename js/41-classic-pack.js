// ============================================================
// js/41-classic-pack.js — 🏜️🔥🌑 經典補完大禮包（v4.2）
//   一、風木地區子地圖【沙蟲棲息地】(sandworm_lair, Lv80～85)：
//       進入需消耗【沙蟲棲息地傳送卷軸】×1（風木地區頭目「巨蟻女皇」「巴列斯」「食人妖精王」與「沙蟲」本身掉落）
//       BOSS：新版 HD【沙蟲】，掉落沙蟲的沙袋、沙蟲寶箱、沙蟲的成長珠子。
//   二、龍之谷地區子地圖【傑羅斯巢穴】(zeros_lair, Lv88～92)：
//       進入需消耗【傑羅斯巢穴傳送卷軸】×1（龍之谷頭目「飛龍」「黑長者」「卡瑞」「思克巴女皇」「安塔瑞斯」「被侵蝕的瘋狂安塔瑞斯」、闇龍地監 4 大頭目與「傑羅斯」本身掉落）
//       BOSS：新版 HD【傑羅斯】，掉落傑羅斯的袋子、傑羅斯的靈魂、稀有直掉【傑羅斯的魔杖】。
//   三、龍之谷地區【闇龍的地監 1樓／2樓】(dark_dragon_1f, dark_dragon_2f, Lv86～96)：
//       全套 9 組新版 HD 闇龍魔物與 4 大頭目（阿吐巴王／地獄的監視者／闇龍的使臣／憤怒的炎魔）。
//   四、拉斯塔巴德地區【沉默的拉斯塔巴德・統治迴廊】(rasta_silent_hall, Lv96～102) &
//       【沉默的拉斯塔巴德・吉爾塔斯王座】(rasta_giltas_throne, Lv105～110)：
//       4 組新 HD 刺客近衛軍＋6 大團長／沉默頭目＋兩階段無縫變身 HD【吉爾塔斯・滅世真身】！
//   五、雙工匠（均支援即時分頁切換，無須關閉重開）：
//       - 奇岩城鎮「阿爾馮斯（經典神兵工匠）」：傑羅斯的魔杖＆覺醒、沙蟲珠子兌換、卷軸備援合成
//       - 長老會議廳「盧達（拉斯塔巴德聖物匠師）」：拉斯塔巴德的聖物 0～5 階、神話【吉爾塔斯變身戒指】、憑證煉化
//   ⚠️ 嚴格遵守席琳規則：所有普通世界掉落表絕不含席琳結晶／遺物席琳結晶（僅由席琳／瘋狂席琳世界引擎專屬掉落）。
// ============================================================
'use strict';

// ============================================================
// 一、聖物【拉斯塔巴德的聖物 0～5 階】數值表與地圖設定
// ============================================================
const RASTA_RELIC_TIERS = [
  { tier: 1, id: 'relic_rasta_0', ac: 1, dr: 0, hit: 2,  abnRes: 0,  globalDmgPct: 0,  domainDmgPct: 6,  domainDrPct: 4  },
  { tier: 2, id: 'relic_rasta_1', ac: 2, dr: 1, hit: 4,  abnRes: 3,  globalDmgPct: 0,  domainDmgPct: 10, domainDrPct: 6  },
  { tier: 3, id: 'relic_rasta_2', ac: 3, dr: 2, hit: 6,  abnRes: 6,  globalDmgPct: 2,  domainDmgPct: 14, domainDrPct: 8  },
  { tier: 4, id: 'relic_rasta_3', ac: 4, dr: 4, hit: 8,  abnRes: 9,  globalDmgPct: 4,  domainDmgPct: 18, domainDrPct: 10 },
  { tier: 5, id: 'relic_rasta_4', ac: 5, dr: 6, hit: 10, abnRes: 12, globalDmgPct: 6,  domainDmgPct: 22, domainDrPct: 13 },
  { tier: 6, id: 'relic_rasta_5', ac: 7, dr: 8, hit: 14, abnRes: 16, globalDmgPct: 10, domainDmgPct: 28, domainDrPct: 16 }
];

const CLASSIC_PACK_MAP_KEYS = [
  'sandworm_lair',
  'zeros_lair',
  'dark_dragon_1f',
  'dark_dragon_2f',
  'rasta_silent_hall',
  'rasta_giltas_throne'
];

const CLASSIC_PACK_AREA_BG = {
  sandworm_lair:       'assets/area/1920x1080/沙漠.webp',
  zeros_lair:          'assets/area/1920x1080/龍之谷地監深層.webp',
  dark_dragon_1f:      'assets/area/1920x1080/龍之谷地監5樓.webp',
  dark_dragon_2f:      'assets/area/1920x1080/龍之谷地監6樓.webp',
  rasta_silent_hall:   'assets/area/1920x1080/拉斯塔巴德正門.webp',
  rasta_giltas_throne: 'assets/area/1920x1080/受詛咒的黑暗妖精聖地.webp'
};

// ============================================================
// 二、地圖判定、道具輔助、聖物加成與入場檢查
// ============================================================
function isClassicPackMap(mapKey) {
  return CLASSIC_PACK_MAP_KEYS.indexOf(mapKey) >= 0;
}

// 拉斯塔巴德聖物領地加成涵蓋：新舊拉斯塔巴德全區域＋闇龍的地監 1F/2F＋傑羅斯巢穴
function isRastaOrDarkDragonMap(mapKey) {
  if (!mapKey) return false;
  if (
    mapKey === 'dark_dragon_1f' || mapKey === 'dark_dragon_2f' ||
    mapKey === 'rasta_silent_hall' || mapKey === 'rasta_giltas_throne' ||
    mapKey === 'zeros_lair' ||
    mapKey === 'dark_magic_lab' || mapKey === 'necro_training' ||
    mapKey === 'elder_room' || mapKey === 'dark_elf_sanctuary' ||
    mapKey === 'cursed_dark_elf_sanctuary' || mapKey === 'collapsed_elder_council_hall' ||
    mapKey === 'king_baranka_room' || mapKey === 'law_king_room' ||
    mapKey === 'necro_king_room' || mapKey === 'assassin_king_room'
  ) return true;
  return typeof mapKey === 'string' && mapKey.indexOf('rastabad_') === 0;
}

function cpCountItem(itemId, p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p || !Array.isArray(p.inv)) return 0;
  let sum = 0;
  for (let i = 0; i < p.inv.length; i++) {
    let it = p.inv[i];
    if (it && it.id === itemId) sum += (it.cnt || 1);
  }
  return sum;
}

function cpHasItem(itemId, qty, p) {
  return cpCountItem(itemId, p) >= (qty || 1);
}

function cpConsumeItem(itemId, qty, p) {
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

function cpHasEquippedItem(itemId, p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p || !p.eq) return false;
  for (let k in p.eq) {
    if (p.eq[k] && p.eq[k].id === itemId) return true;
  }
  return false;
}

// 取得背包中最高階【拉斯塔巴德的聖物】被動加成
function cpGetRastaRelicBonuses(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  let best = null;
  if (p && Array.isArray(p.inv)) {
    for (let i = 0; i < p.inv.length; i++) {
      let it = p.inv[i];
      if (!it || !DB.items[it.id]) continue;
      let t = DB.items[it.id].rastaRelicTier || 0;
      if (t > 0 && (!best || t > best.tier)) {
        best = RASTA_RELIC_TIERS[t - 1] || null;
      }
    }
  }
  if (!best) {
    return { tier: 0, id: null, name: '未持有', ac: 0, dr: 0, hit: 0, abnRes: 0, globalDmgPct: 0, domainDmgPct: 0, domainDrPct: 0 };
  }
  return Object.assign({ name: DB.items[best.id] ? DB.items[best.id].n : best.id }, best);
}

// 🌑 v4.7 前傳劇情進度判定（嚴謹版：顯式擊殺旗標或舊檔已收錄對應聖地頭目圖鑑卡皆認列）
function cpSanctBeatGiltas(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p) return false;
  return !!(p.sanctBeatGiltas || (p.cardDex && p.cardDex['吉爾塔斯']));
}

function cpSanctBeatDantes(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p) return false;
  return !!(p.sanctBeatDantes || (p.cardDex && p.cardDex['真‧死亡騎士 冥皇丹特斯']));
}

// 🌑 v5.0 終章特殊副本【吉爾塔斯王座】每日限挑戰 1 次（UTC+8 凌晨 00:00 重置，比照六龍副本雙軌防刷）
function cpGiltasDayKey() {
  if (typeof antharasDayKey === 'function') return antharasDayKey();
  return Math.floor((Date.now() + 8 * 3600000) / 86400000);
}

function cpGiltasDailyStorageKey(p, slotN) {
  p = p || (typeof player !== 'undefined' ? player : null);
  let slot = (slotN != null) ? String(slotN) : ((typeof currentSlot !== 'undefined' && currentSlot != null) ? String(currentSlot) : '0');
  let seed = String((p && p.enSeed) || '').trim();
  let identity = seed ? ('seed|' + seed) : ['legacy', slot, (p && p.name) || '', (p && p.cls) || ''].join('|');
  return 'fb5_giltas_throne_daily_v1_' + ((p && p.classicMode) ? 'classic_' : 'normal_') + encodeURIComponent(identity);
}

function cpGiltasDailyUsedDay(p, slotN) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p) return 0;
  let saved = Math.max(0, Math.floor(Number(p.cpGiltasDailyDay) || 0));
  let ext = 0;
  try {
    let key = cpGiltasDailyStorageKey(p, slotN);
    let raw = (typeof _lsGet === 'function') ? _lsGet(key) : (typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null);
    ext = Math.max(0, Math.floor(Number(raw) || 0));
  } catch (e) {}
  return Math.max(saved, ext);
}

function cpGiltasUsedToday(p, slotN) {
  let today = cpGiltasDayKey();
  let usedDay = cpGiltasDailyUsedDay(p, slotN);
  if (usedDay === today && p && Number(p.cpGiltasDailyDay) !== today) p.cpGiltasDailyDay = today;
  return usedDay === today;
}

function cpClaimGiltasDailyAttempt(p, slotN) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p) return false;
  let today = cpGiltasDayKey();
  if (cpGiltasUsedToday(p, slotN)) return false;
  p.cpGiltasDailyDay = today;
  try {
    let key = cpGiltasDailyStorageKey(p, slotN);
    if (typeof _lsSet === 'function') _lsSet(key, String(today));
    else if (typeof localStorage !== 'undefined') localStorage.setItem(key, String(today));
  } catch (e) {}
  return true;
}

function cpForgetGiltasDaily(role, slotN) {
  if (!role) return;
  try {
    let key = cpGiltasDailyStorageKey(role, slotN);
    if (typeof _lsRemove === 'function') _lsRemove(key);
    else if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch (e) {}
}

// 經典大禮包六圖入場資格檢查：回傳 { ok, reason, consumeScroll }
function cpCanEnterMap(mapKey, p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!isClassicPackMap(mapKey)) return { ok: true };
  if (!p) return { ok: false, reason: '角色尚未載入。' };
  let cur = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
  let lv = p.lv || 1;

  if (mapKey === 'sandworm_lair') {
    if (cur === 'sandworm_lair') return { ok: true, consumeScroll: null };
    if (!cpHasItem('item_sandworm_scroll', 1, p)) {
      return {
        ok: false,
        reason: '🔒 進入風木子地圖【沙蟲棲息地】需消耗【沙蟲棲息地傳送卷軸】×1（由風木地區頭目「巨蟻女皇」「巴列斯」「食人妖精王」或「沙蟲」掉落，亦可於奇岩「阿爾馮斯」以沙蟲成長珠子兌換）。'
      };
    }
    return { ok: true, consumeScroll: 'item_sandworm_scroll' };
  }

  if (mapKey === 'zeros_lair') {
    if (cur === 'zeros_lair') return { ok: true, consumeScroll: null };
    if (!cpHasItem('item_zeros_scroll', 1, p)) {
      return {
        ok: false,
        reason: '🔒 進入龍之谷子地圖【傑羅斯巢穴】需消耗【傑羅斯巢穴傳送卷軸】×1（由龍之谷地區頭目「飛龍」「黑長者」「卡瑞」「安塔瑞斯」、闇龍地監頭目或「傑羅斯」掉落，亦可於奇岩「阿爾馮斯」以傑羅斯的靈魂合成）。'
      };
    }
    return { ok: true, consumeScroll: 'item_zeros_scroll' };
  }

  if (mapKey === 'dark_dragon_1f') {
    if (lv < 80) return { ok: false, reason: '🔒 進入【闇龍的地監 1樓】需要角色等級達 Lv.80 以上。' };
    return { ok: true, consumeScroll: null };
  }

  if (mapKey === 'dark_dragon_2f') {
    if (lv < 85) return { ok: false, reason: '🔒 進入【闇龍的地監 2樓】需要角色等級達 Lv.85 以上。' };
    return { ok: true, consumeScroll: null };
  }

  if (mapKey === 'rasta_silent_hall') {
    let missing = [];
    if (lv < 90) missing.push('角色等級達 Lv.90');
    if (!cpSanctBeatGiltas(p)) missing.push('於受詛咒的黑暗妖精聖地擊敗【吉爾塔斯】');
    if (!cpSanctBeatDantes(p)) missing.push('於崩壞的長老會議廳擊敗【真‧死亡騎士 冥皇丹特斯】');
    if (missing.length) {
      return { ok: false, reason: `🔒 尚未達成後續章節【沉默的拉斯塔巴德・統治迴廊】解鎖條件：尚缺 ${missing.join('、')}。` };
    }
    return { ok: true, consumeScroll: null };
  }

  if (mapKey === 'rasta_giltas_throne') {
    let missing = [];
    if (lv < 90) missing.push('角色等級達 Lv.90');
    if (!cpSanctBeatGiltas(p)) missing.push('擊敗受詛咒聖地【吉爾塔斯】');
    if (!cpSanctBeatDantes(p)) missing.push('擊敗崩壞會議廳【冥皇丹特斯】');
    if (!p.cpBeatRastaCaptain) missing.push('於統治迴廊擊敗任一位沉默團長／頭目');
    if (missing.length) {
      return { ok: false, reason: `🔒 尚未達成終章 1v1【吉爾塔斯王座】解鎖條件：尚缺 ${missing.join('、')}。` };
    }
    if (cpGiltasUsedToday(p)) {
      return { ok: false, dailyLocked: true, reason: '⏳ 今日已討伐【吉爾塔斯王座】並消耗每日入場次數（每日限討伐 1 次，UTC+8 凌晨 00:00 重置）。' };
    }
    return { ok: true, consumeScroll: null };
  }

  return { ok: true, consumeScroll: null };
}

function cpTeleportBlocked(mapKey) {
  return mapKey === 'rasta_giltas_throne';
}

function cpBossSpawnChance(mapKey) {
  if (mapKey === 'sandworm_lair') return 0.02;
  if (mapKey === 'zeros_lair') return 0.02;
  if (mapKey === 'dark_dragon_1f') return 0.01;
  if (mapKey === 'dark_dragon_2f') return 0.015;
  if (mapKey === 'rasta_silent_hall') return 0.02;
  if (mapKey === 'rasta_giltas_throne') return 1.0;   // 🌑 v4.7 純 1v1 BOSS 房：必出吉爾塔斯一階
  return null;
}

// ============================================================
// 三、註冊 23 組全新官方 HD 動畫、6 張地圖、全部怪物與嚴謹掉落表
// ============================================================
(function registerClassicPackContent() {
  if (typeof DB === 'undefined' || !DB.mobs || !DB.maps) return;

  // 1. 全 23 組官方新版 HD 動畫中繼資料（100% 對應磁碟 _s_ / _w_ 實檔）
  const CP_HD_META = [
    { dir: '經典_沙蟲',        shadow: true, weapon: false, big: true  },
    { dir: '經典_傑羅斯',      shadow: true, weapon: true,  big: true  },
    { dir: '闇龍_憤怒的炎魔',  shadow: true, weapon: false, big: true  },
    { dir: '闇龍_使臣',        shadow: true, weapon: true,  big: true  },
    { dir: '闇龍_地獄的監視者',shadow: true, weapon: true,  big: true  },
    { dir: '闇龍_阿吐巴王',    shadow: true, weapon: true,  big: true  },
    { dir: '闇龍_看守犬',      shadow: true, weapon: true,  big: false },
    { dir: '闇龍_惡魔高崙',    shadow: true, weapon: true,  big: false },
    { dir: '闇龍_惡魔司祭',    shadow: true, weapon: true,  big: false },
    { dir: '闇龍_守護兵',      shadow: true, weapon: true,  big: false },
    { dir: '闇龍_爪牙',        shadow: true, weapon: true,  big: false },
    { dir: '拉洞_吉爾塔斯一階',shadow: true, weapon: false, big: true  },
    { dir: '拉洞_吉爾塔斯真身',shadow: true, weapon: true,  big: true  },
    { dir: '拉洞_可利波斯',    shadow: true, weapon: true,  big: true  },
    { dir: '拉洞_凱特',        shadow: true, weapon: true,  big: true  },
    { dir: '拉洞_布雷哲',      shadow: true, weapon: true,  big: true  },
    { dir: '拉洞_沉默咒術師',  shadow: true, weapon: true,  big: true  },
    { dir: '拉洞_沉默執行者',  shadow: true, weapon: true,  big: true  },
    { dir: '拉洞_沉默處刑者',  shadow: true, weapon: true,  big: true  },
    { dir: '拉洞_魂騎士',      shadow: true, weapon: true,  big: false },
    { dir: '拉洞_血刺客',      shadow: true, weapon: false, big: false },
    { dir: '拉洞_恐怖之夜',    shadow: true, weapon: false, big: false },
    { dir: '拉洞_近衛隊',      shadow: true, weapon: false, big: false }
  ];
  const META_BY_DIR = {};
  CP_HD_META.forEach(m => { META_BY_DIR[m.dir] = m; });

  function bindAnim(displayName, dirName, forceBig) {
    let meta = META_BY_DIR[dirName];
    if (typeof MOB_ANIM_NAMES !== 'undefined') MOB_ANIM_NAMES.add(displayName);
    if (typeof MOB_ANIM_ALIAS !== 'undefined' && dirName !== displayName) MOB_ANIM_ALIAS[displayName] = dirName;
    if (meta && meta.shadow && typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined') MOB_ANIM_SPRITE_SHADOW.add(displayName);
    if (meta && meta.weapon && typeof MOB_ANIM_WEAPON_FX !== 'undefined') MOB_ANIM_WEAPON_FX.add(displayName);
    if ((forceBig || (meta && meta.big)) && typeof MOB_ANIM_BIG !== 'undefined') MOB_ANIM_BIG.add(displayName);
  }

  // 2. 定義全部經典大禮包怪物（沙蟲棲息地、傑羅斯巢穴、闇龍地監 1F/2F、沉默拉斯塔巴德、兩階段吉爾塔斯）
  const CP_MOBS = [
    // --- 🏜️ 沙蟲棲息地 (Lv80～85) ---
    {
      id: 'cp_sw_scorpion', n: '砂塵毒蠍', dir: '毒蠍', img: 'assets/anim/毒蠍/idle_0.png',
      lv: 80, hp: 16500, ac: -74, dr: 12, mr: 175, exp: 9200, gold: [3200, 5800],
      atkSpd: 1.45, dmg: [4, 72], db: 135, hit: 82, e: 'earth', race: '昆蟲',
      mag: { skn: '砂毒針刺', cd: 62, chance: 0.42, dmg: [6, 26], db: 200, ele: 'earth', sec: { type: 'poison', tick: 3, d: 110, dur: 12, pbase: 220 } }
    },
    {
      id: 'cp_sw_lizard', n: '荒漠邪惡蜥蜴', dir: '邪惡蜥蜴', img: 'assets/anim/邪惡蜥蜴/idle_0.png',
      lv: 81, hp: 18000, ac: -75, dr: 12, mr: 180, exp: 9800, gold: [3500, 6200],
      atkSpd: 1.40, dmg: [4, 76], db: 145, hit: 84, e: 'earth', race: '野獸',
      mag: { skn: '烈沙吐息', cd: 60, chance: 0.44, dmg: [6, 28], db: 220, ele: 'earth', sec: { type: 'slow', pbase: 225, dur: 10 } }
    },
    {
      id: 'cp_sw_ant', n: '沙漠巨螯兵蟻', dir: '巨大突擊螞蟻', img: 'assets/anim/巨大突擊螞蟻/idle_0.png',
      lv: 82, hp: 19500, ac: -78, dr: 12, mr: 182, exp: 10500, gold: [3800, 6800],
      atkSpd: 1.35, dmg: [4, 82], db: 155, hit: 86, e: 'earth', race: '昆蟲',
      mag: { skn: '巨螯碎甲', cd: 58, chance: 0.45, dmg: [7, 30], db: 235, ele: 'none', sec: { type: 'armorBreak', pbase: 230, dur: 10 } }
    },
    {
      id: 'cp_sw_griffon', n: '流沙魔龍鷹', dir: '格利芬', img: 'assets/anim/格利芬/idle_0.png',
      lv: 83, hp: 21000, ac: -79, dr: 12, mr: 190, exp: 11200, gold: [4200, 7400],
      atkSpd: 1.32, dmg: [4, 86], db: 162, hit: 88, e: 'wind', race: '野獸',
      mag: { skn: '砂暴龍捲', cd: 56, chance: 0.46, dmg: [7, 32], db: 250, ele: 'wind', sec: { type: 'bleed', tick: 3, d: 130, dur: 10, pbase: 232 } }
    },
    {
      id: 'cp_sandworm', n: '沙蟲', dir: '經典_沙蟲',
      lv: 85, hp: 260000, ac: -92, dr: 28, mr: 245, exp: 95000, gold: [85000, 145000],
      atkSpd: 1.25, dmg: [5, 145], db: 295, hit: 104, e: 'earth', race: '昆蟲', hard: true, boss: true, cpSandwormBoss: true,
      mag:  { skn: '大漠流沙吞噬', cd: 48, chance: 0.62, dmg: [10, 50], db: 520, ele: 'earth', sec: { type: 'slow', pbase: 265, dur: 12 } },
      mag2: { skn: '沙暴裂地震盪', cd: 76, chance: 0.55, dmg: [9, 46],  db: 460, ele: 'earth', sec: { type: 'stun', pbase: 258, dur: 3 } }
    },

    // --- 🔥 傑羅斯巢穴 (Lv88～92) ---
    {
      id: 'cp_zr_wyvern', n: '烈焰飛龍衛兵', dir: '飛龍', img: 'assets/anim/飛龍/idle_0.png',
      lv: 88, hp: 28000, ac: -84, dr: 18, mr: 210, exp: 14500, gold: [5000, 8800],
      atkSpd: 1.35, dmg: [4, 98], db: 190, hit: 95, e: 'fire', race: '龍族',
      mag: { skn: '龍焰噴射', cd: 58, chance: 0.46, dmg: [8, 34], db: 300, ele: 'fire', sec: { type: 'burn', tick: 3, d: 160, dur: 12, pbase: 248 } }
    },
    {
      id: 'cp_zr_elder', n: '赤瞳黑長者', dir: '黑長者', img: 'assets/anim/黑長者/idle_0.png',
      lv: 89, hp: 29500, ac: -85, dr: 18, mr: 230, exp: 15200, gold: [5400, 9400],
      atkSpd: 1.38, dmg: [4, 96], db: 195, hit: 96, e: 'wind', race: '惡魔', magic: true,
      mag: { skn: '赤焰召喚雷擊', cd: 54, chance: 0.52, dmg: [8, 38], db: 335, ele: 'wind', sec: { type: 'silence', pbase: 255 } }
    },
    {
      id: 'cp_zr_succubus', n: '傑羅斯魔魅女皇', dir: '思克巴女皇', img: 'assets/anim/思克巴女皇/idle_0.png',
      lv: 90, hp: 31500, ac: -86, dr: 18, mr: 235, exp: 16000, gold: [5800, 10000],
      atkSpd: 1.32, dmg: [4, 102], db: 205, hit: 98, e: 'fire', race: '惡魔', magic: true,
      mag: { skn: '紅蓮魅影炎爆', cd: 54, chance: 0.50, dmg: [8, 38], db: 345, ele: 'fire', sec: { type: 'armorBreak', pbase: 258, dur: 12 } }
    },
    {
      id: 'cp_zr_priest', n: '惡魔的司祭(赤焰)', dir: '闇龍_惡魔司祭',
      lv: 90, hp: 33000, ac: -87, dr: 18, mr: 238, exp: 16500, gold: [6000, 10500],
      atkSpd: 1.34, dmg: [4, 104], db: 210, hit: 99, e: 'fire', race: '惡魔', magic: true,
      mag: { skn: '炎獄星晶彈', cd: 52, chance: 0.50, dmg: [9, 40], db: 360, ele: 'fire', sec: { type: 'burn', tick: 3, d: 185, dur: 12, pbase: 262 } }
    },
    {
      id: 'cp_zeros', n: '傑羅斯', dir: '經典_傑羅斯',
      lv: 92, hp: 420000, ac: -100, dr: 44, mr: 295, exp: 135000, gold: [120000, 195000],
      atkSpd: 1.18, dmg: [5, 178], db: 365, hit: 114, e: 'fire', race: '惡魔', magic: true, hard: true, boss: true, cpZerosBoss: true,
      mag:  { skn: '傑羅斯赤炎審判', cd: 46, chance: 0.66, dmg: [12, 58], db: 680, ele: 'fire', sec: { type: 'burn', tick: 3, d: 280, dur: 14, pbase: 288 } },
      mag2: { skn: '星晶破滅火環',   cd: 74, chance: 0.56, dmg: [11, 54], db: 620, ele: 'fire', sec: { type: 'paralyze', pbase: 285 } }
    },

    // --- 🐉 闇龍的地監 1樓 & 2樓 (Lv86～96) ---
    {
      id: 'cp_dd_hound', n: '惡魔的看守犬', dir: '闇龍_看守犬',
      lv: 86, hp: 25500, ac: -82, dr: 24, hard: true, mr: 205, exp: 13200, gold: [4600, 8200],
      atkSpd: 1.25, dmg: [4, 92], db: 180, hit: 92, e: 'fire', race: '惡魔',
      mag: { skn: '冥犬撕咬', cd: 58, chance: 0.45, dmg: [7, 34], db: 280, ele: 'none', sec: { type: 'bleed', tick: 3, d: 150, dur: 12, pbase: 245 } }
    },
    {
      id: 'cp_dd_golem', n: '惡魔的高崙', dir: '闇龍_惡魔高崙',
      lv: 87, hp: 31000, ac: -88, dr: 28, hard: true, mr: 215, exp: 14400, gold: [5000, 9000],
      atkSpd: 1.48, dmg: [5, 100], db: 195, hit: 94, e: 'earth', race: '怪物',
      mag: { skn: '魔岩重擊', cd: 60, chance: 0.45, dmg: [8, 36], db: 300, ele: 'earth', sec: { type: 'stone', pbase: 248 } }
    },
    {
      id: 'cp_dd_priest', n: '惡魔的司祭', dir: '闇龍_惡魔司祭',
      lv: 88, hp: 28500, ac: -84, dr: 24, hard: true, mr: 232, exp: 15000, gold: [5200, 9400],
      atkSpd: 1.36, dmg: [4, 96], db: 192, hit: 96, e: 'wind', race: '惡魔', magic: true,
      mag: { skn: '闇龍咒雷', cd: 54, chance: 0.50, dmg: [8, 38], db: 330, ele: 'wind', sec: { type: 'silence', pbase: 255 } }
    },
    {
      id: 'cp_dd_guard', n: '惡魔的守護兵', dir: '闇龍_守護兵',
      lv: 89, hp: 34000, ac: -89, dr: 26, hard: true, mr: 225, exp: 16200, gold: [5800, 10400],
      atkSpd: 1.30, dmg: [5, 108], db: 214, hit: 99, e: 'none', race: '惡魔',
      mag: { skn: '闇鋼破甲刺', cd: 54, chance: 0.48, dmg: [8, 40], db: 345, ele: 'none', sec: { type: 'armorBreak', pbase: 260, dur: 12 } }
    },
    {
      id: 'cp_dd_minion', n: '哈爾巴斯的爪牙', dir: '闇龍_爪牙',
      lv: 92, hp: 41000, ac: -93, dr: 30, hard: true, mr: 245, exp: 19200, gold: [7000, 12500],
      atkSpd: 1.24, dmg: [5, 120], db: 242, hit: 104, e: 'fire', race: '龍族',
      mag: { skn: '闇龍蝕焰爪', cd: 50, chance: 0.52, dmg: [9, 44], db: 390, ele: 'fire', sec: { type: 'burn', tick: 3, d: 210, dur: 12, pbase: 272 } }
    },
    {
      id: 'cp_dd_boss_atuba', n: '阿吐巴王', dir: '闇龍_阿吐巴王',
      lv: 90, hp: 380000, ac: -96, dr: 48, mr: 265, exp: 108000, gold: [95000, 160000],
      atkSpd: 1.25, dmg: [5, 162], db: 330, hit: 108, e: 'earth', race: '妖魔', hard: true, boss: true,
      mag:  { skn: '阿吐巴震地戰斧', cd: 48, chance: 0.60, dmg: [11, 52], db: 560, ele: 'earth', sec: { type: 'stun', pbase: 274, dur: 3 } },
      mag2: { skn: '闇咒咆哮',       cd: 76, chance: 0.52, dmg: [10, 48], db: 500, ele: 'none',  sec: { type: 'armorBreak', pbase: 274, dur: 12 } }
    },
    {
      id: 'cp_dd_boss_watcher', n: '地獄的監視者', dir: '闇龍_地獄的監視者',
      lv: 91, hp: 410000, ac: -98, dr: 52, mr: 275, exp: 118000, gold: [105000, 175000],
      atkSpd: 1.22, dmg: [5, 170], db: 348, hit: 111, e: 'fire', race: '惡魔', hard: true, boss: true,
      mag:  { skn: '煉獄鎖鏈審判', cd: 46, chance: 0.62, dmg: [11, 56], db: 610, ele: 'fire', sec: { type: 'paralyze', pbase: 280 } },
      mag2: { skn: '冥眼灼熱射線', cd: 74, chance: 0.54, dmg: [11, 52], db: 560, ele: 'fire', sec: { type: 'burn', tick: 3, d: 240, dur: 14, pbase: 282 } }
    },
    {
      id: 'cp_dd_boss_envoy', n: '闇龍的使臣', dir: '闇龍_使臣',
      lv: 94, hp: 450000, ac: -104, dr: 55, mr: 300, exp: 148000, gold: [130000, 215000],
      atkSpd: 1.18, dmg: [5, 188], db: 392, hit: 118, e: 'fire', race: '龍族', hard: true, boss: true,
      mag:  { skn: '哈爾巴斯闇翼斬', cd: 45, chance: 0.64, dmg: [12, 62], db: 720, ele: 'fire', sec: { type: 'armorBreak', pbase: 295, dur: 14 } },
      mag2: { skn: '闇龍絕望波',     cd: 72, chance: 0.56, dmg: [12, 58], db: 660, ele: 'none', sec: { type: 'bleed', tick: 3, d: 300, dur: 14, pbase: 296 } }
    },
    {
      id: 'cp_dd_boss_balrog', n: '憤怒的炎魔', dir: '闇龍_憤怒的炎魔',
      lv: 96, hp: 480000, ac: -108, dr: 58, mr: 318, exp: 175000, gold: [155000, 250000],
      atkSpd: 1.15, dmg: [6, 204], db: 425, hit: 122, e: 'fire', race: '惡魔', hard: true, boss: true,
      mag:  { skn: '憤怒煉獄爆炎', cd: 44, chance: 0.66, dmg: [13, 66], db: 790, ele: 'fire', sec: { type: 'burn', tick: 3, d: 340, dur: 14, pbase: 304 } },
      mag2: { skn: '灼熱恐懼震怒', cd: 70, chance: 0.58, dmg: [12, 60], db: 710, ele: 'none', sec: { type: 'stun', pbase: 302, dur: 3 } }
    },

    // --- 🌑 沉默的拉斯塔巴德・統治迴廊 (Lv96～102) ---
    {
      id: 'cp_rs_assassin', n: '血刺客', dir: '拉洞_血刺客',
      lv: 96, hp: 52000, ac: -97, dr: 36, hard: true, mr: 255, exp: 22500, gold: [8000, 14500],
      atkSpd: 1.15, dmg: [5, 132], db: 268, hit: 112, e: 'none', race: '黑暗妖精',
      mag: { skn: '血影雙殺', cd: 50, chance: 0.50, dmg: [9, 44], db: 410, ele: 'none', sec: { type: 'bleed', tick: 3, d: 240, dur: 12, pbase: 288 } }
    },
    {
      id: 'cp_rs_knight', n: '魂騎士', dir: '拉洞_魂騎士',
      lv: 97, hp: 58000, ac: -99, dr: 38, hard: true, mr: 262, exp: 24200, gold: [8600, 15500],
      atkSpd: 1.24, dmg: [5, 138], db: 280, hit: 114, e: 'none', race: '不死族',
      mag: { skn: '幽魂斷劍斬', cd: 52, chance: 0.50, dmg: [9, 46], db: 430, ele: 'none', sec: { type: 'armorBreak', pbase: 292, dur: 12 } }
    },
    {
      id: 'cp_rs_night', n: '恐怖之夜', dir: '拉洞_恐怖之夜',
      lv: 98, hp: 61000, ac: -101, dr: 38, hard: true, mr: 275, exp: 25500, gold: [9200, 16500],
      atkSpd: 1.22, dmg: [5, 142], db: 292, hit: 116, e: 'water', race: '惡魔', magic: true,
      mag: { skn: '暗夜恐懼裂魂', cd: 50, chance: 0.52, dmg: [10, 48], db: 455, ele: 'water', sec: { type: 'freeze', pbase: 296 } }
    },
    {
      id: 'cp_rs_guard', n: '拉斯塔巴德近衛隊', dir: '拉洞_近衛隊',
      lv: 99, hp: 65000, ac: -103, dr: 40, hard: true, mr: 278, exp: 26800, gold: [9600, 17500],
      atkSpd: 1.20, dmg: [5, 146], db: 304, hit: 118, e: 'none', race: '黑暗妖精',
      mag: { skn: '近衛槍陣突刺', cd: 50, chance: 0.52, dmg: [10, 50], db: 470, ele: 'none', sec: { type: 'stun', pbase: 298, dur: 3 } }
    },
    // 6 大團長與沉默頭目（擊敗任一位即解鎖【吉爾塔斯王座】！）
    {
      id: 'cp_rs_boss_helio', n: '冥法團長・可利波斯', dir: '拉洞_可利波斯',
      lv: 100, hp: 780000, ac: -112, dr: 74, mr: 335, exp: 170000, gold: [150000, 240000],
      atkSpd: 1.20, dmg: [5, 198], db: 420, hit: 126, e: 'wind', race: '黑暗妖精', magic: true, hard: true, boss: true, cpRastaCaptain: true,
      mag:  { skn: '冥法大黑雷', cd: 46, chance: 0.64, dmg: [13, 66], db: 800, ele: 'wind', sec: { type: 'silence', pbase: 312 } },
      mag2: { skn: '暗黑咒縛陣', cd: 74, chance: 0.55, dmg: [12, 60], db: 720, ele: 'none', sec: { type: 'paralyze', pbase: 310 } }
    },
    {
      id: 'cp_rs_boss_kate', n: '親衛隊長・凱特', dir: '拉洞_凱特',
      lv: 100, hp: 810000, ac: -114, dr: 76, mr: 320, exp: 172000, gold: [150000, 240000],
      atkSpd: 1.15, dmg: [6, 206], db: 435, hit: 128, e: 'none', race: '黑暗妖精', hard: true, boss: true, cpRastaCaptain: true,
      mag:  { skn: '親衛閃光連斬', cd: 46, chance: 0.62, dmg: [13, 66], db: 810, ele: 'none', sec: { type: 'armorBreak', pbase: 314, dur: 14 } },
      mag2: { skn: '王庭斷罪衝鋒', cd: 74, chance: 0.55, dmg: [12, 62], db: 740, ele: 'none', sec: { type: 'stun', pbase: 312, dur: 3 } }
    },
    {
      id: 'cp_rs_boss_brez', n: '暗殺團長・布雷哲', dir: '拉洞_布雷哲',
      lv: 100, hp: 760000, ac: -112, dr: 74, mr: 325, exp: 170000, gold: [150000, 240000],
      atkSpd: 1.08, dmg: [6, 210], db: 440, hit: 130, e: 'none', race: '黑暗妖精', hard: true, boss: true, cpRastaCaptain: true,
      mag:  { skn: '影刃必殺破甲', cd: 44, chance: 0.65, dmg: [13, 68], db: 820, ele: 'none', sec: { type: 'bleed', tick: 3, d: 360, dur: 14, pbase: 316 } },
      mag2: { skn: '暗殺劇毒霧',   cd: 72, chance: 0.56, dmg: [12, 60], db: 730, ele: 'earth', sec: { type: 'poison', tick: 3, d: 320, dur: 14, pbase: 315 } }
    },
    {
      id: 'cp_rs_boss_caster', n: '沉默的咒術師', dir: '拉洞_沉默咒術師',
      lv: 101, hp: 840000, ac: -114, dr: 78, mr: 345, exp: 185000, gold: [165000, 260000],
      atkSpd: 1.18, dmg: [5, 208], db: 445, hit: 130, e: 'water', race: '黑暗妖精', magic: true, hard: true, boss: true, cpRastaCaptain: true,
      mag:  { skn: '沉默冰封星爆', cd: 45, chance: 0.65, dmg: [14, 70], db: 850, ele: 'water', sec: { type: 'freeze', pbase: 318 } },
      mag2: { skn: '禁忌法陣崩解', cd: 72, chance: 0.56, dmg: [13, 64], db: 770, ele: 'wind',  sec: { type: 'silence', pbase: 318 } }
    },
    {
      id: 'cp_rs_boss_enforcer', n: '沉默的執行者', dir: '拉洞_沉默執行者',
      lv: 101, hp: 890000, ac: -116, dr: 80, mr: 335, exp: 190000, gold: [170000, 270000],
      atkSpd: 1.14, dmg: [6, 218], db: 462, hit: 132, e: 'fire', race: '黑暗妖精', hard: true, boss: true, cpRastaCaptain: true,
      mag:  { skn: '沉默處決烈斬', cd: 44, chance: 0.65, dmg: [14, 72], db: 870, ele: 'fire', sec: { type: 'armorBreak', pbase: 320, dur: 14 } },
      mag2: { skn: '深淵鐵腕鎮壓', cd: 72, chance: 0.56, dmg: [13, 66], db: 790, ele: 'none', sec: { type: 'stun', pbase: 318, dur: 3 } }
    },
    {
      id: 'cp_rs_boss_exec', n: '沉默的處刑者', dir: '拉洞_沉默處刑者',
      lv: 102, hp: 950000, ac: -118, dr: 84, mr: 342, exp: 205000, gold: [185000, 290000],
      atkSpd: 1.12, dmg: [6, 226], db: 480, hit: 134, e: 'fire', race: '黑暗妖精', hard: true, boss: true, cpRastaCaptain: true,
      mag:  { skn: '斷頭台死刑斬', cd: 44, chance: 0.66, dmg: [15, 74], db: 910, ele: 'fire', sec: { type: 'bleed', tick: 3, d: 400, dur: 14, pbase: 324 } },
      mag2: { skn: '血紅寂滅震波', cd: 70, chance: 0.58, dmg: [14, 68], db: 830, ele: 'none', sec: { type: 'paralyze', pbase: 322 } }
    },

    // --- 👑 吉爾塔斯王座（純 1v1 特殊副本・每日限挑戰 1 次）：兩階段無縫變身 HD 吉爾塔斯 (Lv106 → Lv112) ---
    //     v4.7→v5.0 終章強化：二階滅世真身全維度遠超聖地吉爾塔斯（HP 195萬 / AC-134 / MR405 / 25%滅世狂暴+30% / 10秒預警血壁反射 / 每秒2%場地吸血 / 全階段NPC台詞）
    {
      id: 'cp_giltas_p1', n: '吉爾塔斯・深淵覺醒(一階)', dir: '拉洞_吉爾塔斯一階',
      lv: 106, hp: 1150000, ac: -120, dr: 95, mr: 355, exp: 210000, gold: [185000, 290000],
      atkSpd: 1.16, dmg: [6, 240], db: 515, hit: 136, e: 'fire', race: '惡魔', hard: true, boss: true, giltasPhase: 1, giltasNextId: 'cp_giltas_p2',
      mag:  { skn: '一階・深淵暗焰審判', cd: 44, chance: 0.66, dmg: [15, 76], db: 980, ele: 'fire', sec: { type: 'burn', tick: 3, d: 420, dur: 14, pbase: 330 } },
      mag2: { skn: '一階・異界裂隙禁錮', cd: 70, chance: 0.58, dmg: [14, 70], db: 900, ele: 'none', sec: { type: 'paralyze', pbase: 328 } },
      mag3: { skn: '一階・深淵沙塵沉默', cd: 95, chance: 0.35, type: 'silence', pbase: 360 }
    },
    {
      id: 'cp_giltas_p2', n: '吉爾塔斯・滅世真身(最終)', dir: '拉洞_吉爾塔斯真身',
      lv: 112, hp: 2600000, ac: -134, dr: 105, mr: 405, exp: 460000, gold: [420000, 680000],
      atkSpd: 1.04, dmg: [6, 310], db: 660, hit: 150, e: 'fire', race: '惡魔', hard: true, boss: true, giltasPhase: 2, giltasFinal: true,
      rageHpPct: 0.25, rageHitMult: 1.30, rageDmgMult: 1.30,
      mag:  { skn: '最終・吉爾塔斯滅世黑雷', cd: 38, chance: 0.74, dmg: [19, 96], db: 1420, ele: 'wind', alwaysHit: true, sec: { type: 'armorBreak', pbase: 355, dur: 15 } },
      mag2: { skn: '最終・異界神罰焚天',     cd: 60, chance: 0.66, dmg: [18, 90], db: 1280, ele: 'fire', alwaysHit: true, sec: { type: 'burn', tick: 3, d: 650, dur: 16, pbase: 355 } },
      mag3: { skn: '最終・滅世毒瘴風暴',     cd: 90, chance: 0.48, dmg: [14, 72], db: 960,  ele: 'none', sec: { type: 'poison', tick: 3, d: 550, dur: 18, pbase: 365 } },
      mag4: { skn: '最終・深淵血壁空間',     cd: 140, chance: 0.65, type: 'reflectwall', dur: 10, warnSec: 10, startReady: true }
    }
  ];

  // 註冊全部怪物與動畫
  CP_MOBS.forEach(m => {
    DB.mobs[m.id] = {
      n: m.n,
      img: m.img || `assets/icons/monsters/${m.dir}.png`,
      lv: m.lv, s: m.boss ? 'L' : 'M', beh: '主動', race: m.race || '惡魔', e: m.e || 'fire',
      hp: m.hp, ac: m.ac, dr: m.dr || 0, mr: m.mr, exp: m.exp, goldMin: m.gold[0], goldMax: m.gold[1],
      atkSpd: m.atkSpd, dmg: m.dmg, db: m.db, hit: m.hit,
      magic: !!m.magic, hard: !!m.hard, boss: !!m.boss,
      cpSandwormBoss: !!m.cpSandwormBoss,
      cpZerosBoss: !!m.cpZerosBoss,
      cpRastaCaptain: !!m.cpRastaCaptain,
      giltasPhase: m.giltasPhase || 0,
      giltasNextId: m.giltasNextId || null,
      giltasFinal: !!m.giltasFinal,
      rageHpPct: m.rageHpPct || undefined,
      rageHitMult: m.rageHitMult || undefined,
      rageDmgMult: m.rageDmgMult || undefined,
      noHpCurve: true, noDmgCurve: true,
      mag: m.mag || undefined, mag2: m.mag2 || undefined,
      mag3: m.mag3 || undefined, mag4: m.mag4 || undefined
    };
    bindAnim(m.n, m.dir, !!m.boss);
  });

  // 3. 註冊 6 張新地圖出怪池與背景（v4.7 吉爾塔斯王座改為純 1v1 單王決戰房，只出 cp_giltas_p1 → 無縫變身 cp_giltas_p2）
  DB.maps['sandworm_lair']       = ['cp_sw_scorpion', 'cp_sw_lizard', 'cp_sw_ant', 'cp_sw_griffon', 'cp_sandworm'];
  DB.maps['zeros_lair']          = ['cp_zr_wyvern', 'cp_zr_elder', 'cp_zr_succubus', 'cp_zr_priest', 'cp_zeros'];
  DB.maps['dark_dragon_1f']      = ['cp_dd_hound', 'cp_dd_golem', 'cp_dd_priest', 'cp_dd_guard', 'cp_dd_boss_atuba', 'cp_dd_boss_watcher'];
  DB.maps['dark_dragon_2f']      = ['cp_dd_priest', 'cp_dd_guard', 'cp_dd_minion', 'cp_dd_golem', 'cp_dd_boss_envoy', 'cp_dd_boss_balrog'];
  DB.maps['rasta_silent_hall']   = ['cp_rs_assassin', 'cp_rs_knight', 'cp_rs_night', 'cp_rs_guard', 'cp_rs_boss_helio', 'cp_rs_boss_kate', 'cp_rs_boss_brez', 'cp_rs_boss_caster', 'cp_rs_boss_enforcer', 'cp_rs_boss_exec'];
  DB.maps['rasta_giltas_throne'] = ['cp_giltas_p1'];

  if (typeof SPECIAL_AREA_BG !== 'undefined') {
    for (let mk in CLASSIC_PACK_AREA_BG) SPECIAL_AREA_BG[mk] = CLASSIC_PACK_AREA_BG[mk];
  }

  // 4. 嚴謹掉落表（⚠️ 一律以 mob.n 為鍵，且絕不含任何 sherine_crystal / sherine_crystal_relic）
  if (typeof MOB_DROPS !== 'undefined') {
    const setDropsById = (mid, arr) => {
      if (DB.mobs[mid] && DB.mobs[mid].n) MOB_DROPS[DB.mobs[mid].n] = arr;
    };
    const injectDrop = (mobName, itemId, rate) => {
      if (!MOB_DROPS[mobName]) return;
      if (!MOB_DROPS[mobName].some(x => x[0] === itemId)) {
        MOB_DROPS[mobName].push([itemId, rate]);
      }
    };

    // 🏜️ 沙蟲棲息地小怪 & BOSS 沙蟲
    ['cp_sw_scorpion', 'cp_sw_lizard', 'cp_sw_ant', 'cp_sw_griffon'].forEach(id => {
      setDropsById(id, [
        ['mat_sandworm_orb', 14],
        ['item_sandworm_bag', 3.5],
        ['item_sandworm_scroll', 3.0],
        ['panacea_white', 2.0],
        ['scroll_weapon_b', 1.5],
        ['scroll_armor_b', 1.5]
      ]);
    });
    setDropsById('cp_sandworm', [
      ['item_sandworm_box', 100],
      ['item_sandworm_bag', 75],
      ['mat_sandworm_orb', 100],
      ['item_sandworm_scroll', 35],
      ['panacea_white', 20],
      ['scroll_weapon_b', 22],
      ['scroll_armor_b', 22],
      ['item_quality_protect', 12]
    ]);

    // 🔥 傑羅斯巢穴小怪 & BOSS 傑羅斯
    ['cp_zr_wyvern', 'cp_zr_elder', 'cp_zr_succubus', 'cp_zr_priest'].forEach(id => {
      setDropsById(id, [
        ['mat_zeros_soul', 11],
        ['item_zeros_bag', 3.0],
        ['item_zeros_scroll', 1.8],
        ['mat_halpas_obsession', 4.5],
        ['scroll_weapon_b', 1.8],
        ['scroll_armor_b', 1.8]
      ]);
    });
    setDropsById('cp_zeros', [
      ['item_zeros_bag', 100],
      ['mat_zeros_soul', 100],
      ['item_zeros_scroll', 32],
      ['panacea_white', 22],
      ['scroll_weapon_b', 25],
      ['scroll_armor_b', 25],
      ['item_quality_protect', 15],
      ['wpn_zeros_wand', 1.2]
    ]);

    // 🐉 闇龍的地監 1F / 2F 小怪與 4 大頭目
    ['cp_dd_hound', 'cp_dd_golem', 'cp_dd_priest', 'cp_dd_guard'].forEach(id => {
      setDropsById(id, [
        ['mat_halpas_obsession', 3.5],
        ['mat_halpas_scale', 2.5],
        ['mat_halpas_claw', 2.0],
        ['mat_black_blood', 10],
        ['mat_rasta_token', 2.5],
        ['scroll_weapon_b', 1.6],
        ['scroll_armor_b', 1.6]
      ]);
    });
    setDropsById('cp_dd_minion', [
      ['mat_halpas_obsession', 5],
      ['mat_halpas_scale', 3.5],
      ['mat_halpas_claw', 3.0],
      ['mat_halpas_essence', 2.0],
      ['mat_rasta_token', 4.5],
      ['mat_blackmithril_plate', 2.2],
      ['scroll_weapon_b', 2.0],
      ['scroll_armor_b', 2.0]
    ]);
    setDropsById('cp_dd_boss_atuba', [
      ['item_zeros_scroll', 18],
      ['mat_halpas_obsession', 75],
      ['mat_halpas_scale', 38],
      ['mat_halpas_claw', 32],
      ['mat_rasta_token', 25],
      ['panacea_white', 18],
      ['item_quality_protect', 12]
    ]);
    setDropsById('cp_dd_boss_watcher', [
      ['item_zeros_scroll', 24],
      ['mat_halpas_obsession', 85],
      ['mat_halpas_scale', 45],
      ['mat_halpas_claw', 40],
      ['mat_rasta_token', 35],
      ['mat_blackmithril_plate', 20],
      ['item_quality_protect', 15]
    ]);
    setDropsById('cp_dd_boss_envoy', [
      ['item_zeros_scroll', 30],
      ['mat_halpas_obsession', 100],
      ['mat_halpas_scale', 60],
      ['mat_halpas_essence', 25],
      ['mat_halpas_heart', 6],
      ['mat_rasta_token', 50],
      ['item_quality_protect', 18],
      ['item_relic_protect', 10]
    ]);
    setDropsById('cp_dd_boss_balrog', [
      ['item_zeros_scroll', 38],
      ['mat_halpas_obsession', 100],
      ['mat_flame_heart', 35],
      ['mat_halpas_essence', 35],
      ['mat_halpas_heart', 10],
      ['mat_rasta_token', 65],
      ['item_relic_protect', 14]
    ]);

    // 🌑 沉默的拉斯塔巴德小怪、6 團長與兩階段吉爾塔斯
    ['cp_rs_assassin', 'cp_rs_knight', 'cp_rs_night', 'cp_rs_guard'].forEach(id => {
      setDropsById(id, [
        ['mat_rasta_token', 9.0],
        ['mat_black_blood', 12],
        ['mat_holy_relic', 4.0],
        ['mat_blackmithril_plate', 2.8],
        ['mat_awaken_remnant', 1.0],
        ['scroll_weapon_b', 2.0],
        ['scroll_armor_b', 2.0]
      ]);
    });
    ['cp_rs_boss_helio', 'cp_rs_boss_kate', 'cp_rs_boss_brez', 'cp_rs_boss_caster', 'cp_rs_boss_enforcer', 'cp_rs_boss_exec'].forEach(id => {
      setDropsById(id, [
        ['mat_rasta_token', 100],
        ['mat_awaken_remnant', 38],
        ['mat_blackmithril_plate', 26],
        ['mat_holy_relic', 30],
        ['item_giltas_seal', 12],
        ['item_quality_protect', 18],
        ['item_relic_protect', 10]
      ]);
    });
    setDropsById('cp_giltas_p1', [
      ['mat_rasta_token', 100],
      ['item_giltas_seal', 25]
    ]);
    setDropsById('cp_giltas_p2', [
      ['mat_giltas_thought', 100],
      ['mat_rasta_token', 100],
      ['item_giltas_seal', 45],
      ['mat_awaken_remnant', 70],
      ['mat_reaper_breath', 35],
      ['item_relic_protect', 25],
      ['ring_giltas_morph', 0.12],
      ['wpn_giltas_sword', 0.50],
      ['wpn_giltas_wand', 0.50],
      ['wpn_mythic_einhasad', 0.02],
      ['wpn_mythic_grankain', 0.02],
      ['wpn_mythic_shilen', 0.02],
      ['wpn_mythic_sayha', 0.02],
      ['wpn_mythic_eva', 0.02],
      ['wpn_mythic_maphr', 0.02],
      ['wpn_mythic_paagrio', 0.02],
      ['wpn_mythic_aurakia', 0.02],
      ['wpn_mythic_dantes', 0.02],
      ['wpn_mythic_theia', 0.02]
    ]);

    // ⭐ 關鍵規則：將【沙蟲棲息地傳送卷軸】注入風木地區頭目與沙漠怪物；將【傑羅斯巢穴傳送卷軸】注入龍之谷地區頭目！
    injectDrop('巨蟻女皇', 'item_sandworm_scroll', 30);
    injectDrop('巴列斯',   'item_sandworm_scroll', 28);
    injectDrop('食人妖精王', 'item_sandworm_scroll', 12);
    injectDrop('巨大兵蟻', 'item_sandworm_scroll', 3);
    injectDrop('巨蟻',     'item_sandworm_scroll', 2.5);
    injectDrop('毒蠍',     'item_sandworm_scroll', 3);
    injectDrop('邪惡蜥蜴', 'item_sandworm_scroll', 3);

    injectDrop('飛龍',             'item_zeros_scroll', 18);
    injectDrop('黑長者',           'item_zeros_scroll', 28);
    injectDrop('卡瑞',             'item_zeros_scroll', 22);
    injectDrop('思克巴女皇',       'item_zeros_scroll', 8);
    injectDrop('安塔瑞斯',         'item_zeros_scroll', 55);
    injectDrop('被侵蝕的瘋狂安塔瑞斯', 'item_zeros_scroll', 60);
  }
})();

// ============================================================
// 四、經典寶袋／寶箱開啟（支援單次與批次開啟）
// ============================================================
const CP_SKILLBOOK_POOL = [
  'bk_counter_barrier', 'bk_elf_stormshot', 'bk_elf_flamesoul', 'bk_dark_armorbreak',
  'bk_dragon_awaken_baraka', 'mem_avatar', 'bk_disintegrate', 'bk_meteor'
];

function _cpPickRandomSkillbook() {
  let valid = CP_SKILLBOOK_POOL.filter(id => typeof DB !== 'undefined' && DB.items && DB.items[id]);
  if (!valid.length) return 'panacea_white';
  return valid[Math.floor(Math.random() * valid.length)];
}

function openSandwormBag(item, count) {
  if (!item || !player) return false;
  let qty = Math.max(1, Math.min(count || 1, item.cnt || 1));
  item.cnt = (item.cnt || 1) - qty;
  if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);

  let totalGold = 0;
  let loot = {};
  const addLoot = (id, n) => { if (!n || !DB.items[id]) return; loot[id] = (loot[id] || 0) + n; };

  for (let i = 0; i < qty; i++) {
    totalGold += 1500000 + Math.floor(Math.random() * 2500001);
    addLoot('mat_sandworm_orb', 1 + Math.floor(Math.random() * 2));
    if (Math.random() < 0.22) addLoot('scroll_weapon_b', 1);
    if (Math.random() < 0.22) addLoot('scroll_armor_b', 1);
    if (Math.random() < 0.18) addLoot('panacea_white', 1);
    if (Math.random() < 0.14) addLoot('item_sandworm_scroll', 1);
    if (Math.random() < 0.08) addLoot('item_quality_protect', 1);
    if (Math.random() < 0.12) addLoot(_cpPickRandomSkillbook(), 1);
  }
  player.gold = (player.gold || 0) + totalGold;
  let parts = [`金幣 ${totalGold.toLocaleString()}`];
  for (let id in loot) {
    gainItem(id, loot[id], true, true);
    parts.push(`${DB.items[id].n}×${loot[id]}`);
  }
  logSys(`<span class="text-amber-300 font-bold">🏜️ 開啟了【沙蟲的沙袋】×${qty}！獲得：${parts.join('、')}！</span>`);
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  return true;
}

function openSandwormBox(item, count) {
  if (!item || !player) return false;
  let qty = Math.max(1, Math.min(count || 1, item.cnt || 1));
  item.cnt = (item.cnt || 1) - qty;
  if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);

  let totalGold = 0;
  let loot = {};
  const addLoot = (id, n) => { if (!n || !DB.items[id]) return; loot[id] = (loot[id] || 0) + n; };

  for (let i = 0; i < qty; i++) {
    totalGold += 2500000 + Math.floor(Math.random() * 3500001);
    addLoot('item_sandworm_bag', 1 + Math.floor(Math.random() * 2));
    addLoot('mat_sandworm_orb', 2 + Math.floor(Math.random() * 3));
    if (Math.random() < 0.28) addLoot('panacea_white', 1);
    if (Math.random() < 0.25) addLoot('item_quality_protect', 1);
    if (Math.random() < 0.22) addLoot('item_sandworm_scroll', 1);
    if (Math.random() < 0.12) addLoot('item_relic_protect', 1);
  }
  player.gold = (player.gold || 0) + totalGold;
  let parts = [`金幣 ${totalGold.toLocaleString()}`];
  for (let id in loot) {
    gainItem(id, loot[id], true, true);
    parts.push(`${DB.items[id].n}×${loot[id]}`);
  }
  logSys(`<span class="text-yellow-300 font-bold">🎁 開啟了【沙蟲寶箱】×${qty}！獲得：${parts.join('、')}！</span>`);
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  return true;
}

function openZerosBag(item, count) {
  if (!item || !player) return false;
  let qty = Math.max(1, Math.min(count || 1, item.cnt || 1));
  item.cnt = (item.cnt || 1) - qty;
  if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);

  let totalGold = 0;
  let loot = {};
  const addLoot = (id, n) => { if (!n || !DB.items[id]) return; loot[id] = (loot[id] || 0) + n; };

  for (let i = 0; i < qty; i++) {
    totalGold += 2000000 + Math.floor(Math.random() * 3000001);
    addLoot('mat_zeros_soul', 1 + Math.floor(Math.random() * 2));
    if (Math.random() < 0.24) addLoot('scroll_weapon_b', 1);
    if (Math.random() < 0.24) addLoot('scroll_armor_b', 1);
    if (Math.random() < 0.22) addLoot('panacea_white', 1);
    if (Math.random() < 0.16) addLoot('item_zeros_scroll', 1);
    if (Math.random() < 0.12) addLoot('item_quality_protect', 1);
    if (Math.random() < 0.06) addLoot('item_relic_protect', 1);
    if (Math.random() < 0.015) addLoot('wpn_zeros_wand', 1);
  }
  player.gold = (player.gold || 0) + totalGold;
  let parts = [`金幣 ${totalGold.toLocaleString()}`];
  for (let id in loot) {
    gainItem(id, loot[id], true, true);
    parts.push(`${DB.items[id].n}×${loot[id]}`);
  }
  logSys(`<span class="text-fuchsia-300 font-bold">🔥 開啟了【傑羅斯的袋子】×${qty}！獲得：${parts.join('、')}！</span>`);
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  return true;
}

// ============================================================
// 五、戰鬥觸發特效：【傑羅斯的魔杖】＆【覺醒】、【吉爾塔斯變身戒指】
// ============================================================
function cpOnAttackProc(target) {
  if (!player || !target || target.curHp <= 0 || target._dead) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  // 1. 傑羅斯的魔杖 / 傑羅斯的魔杖(覺醒)
  let wpn = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
  if (wpn && wpn.zerosWandEff) {
    let isAw = wpn.zerosWandEff === 'awakened';
    let chance = isAw ? 0.24 : 0.18;
    let cd = isAw ? 35 : 40;
    if (now >= (player._zerosWandCd || 0) && Math.random() < chance) {
      player._zerosWandCd = now + cd;
      let intVal = (player.d && player.d.int) ? player.d.int : (player.int || 12);
      let md = (player.d && player.d.magicDmg) ? player.d.magicDmg : 0;
      if (isAw) {
        let aoeDmg = Math.max(420, Math.round(380 + intVal * 10 + md * 4.0));
        let mpHeal = Math.max(1, Math.floor((player.mmp || 1) * 0.04));
        player.mp = Math.min(player.mmp || 1, (player.mp || 0) + mpHeal);
        let hits = 0;
        let toKill = [];
        if (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) {
          mapState.mobs.forEach((m, i) => {
            if (!m || m.curHp <= 0 || m._dead) return;
            m.curHp = Math.max(0, m.curHp - aoeDmg);
            hits++;
            if (typeof _dpsAdd === 'function') _dpsAdd('player', aoeDmg);
            if (m.curHp <= 0) toKill.push(i);
          });
        }
        if (!state.ff && hits > 0) {
          logCombat(`<span class="font-bold" style="color:#fde047;text-shadow:0 0 8px #b45309;">🔥【傑羅斯的魔杖(覺醒)・星焰審判】</span>天降赤炎星陣轟擊全場 ${hits} 名敵人各 <b>${aoeDmg}</b> 點烈焰真傷，並回復 ${mpHeal} MP！`, 'player-special');
        }
        toKill.forEach(i => { if (typeof killMob === 'function' && mapState.mobs[i]) killMob(i); });
      } else {
        let fireDmg = Math.max(220, Math.round(200 + intVal * 6 + md * 2.5));
        target.curHp = Math.max(0, target.curHp - fireDmg);
        if (typeof _dpsAdd === 'function') _dpsAdd('player', fireDmg);
        if (!state.ff) {
          logCombat(`<span class="font-bold" style="color:#fb923c;text-shadow:0 0 8px #9a3412;">🔥【傑羅斯的魔杖・傑羅斯爆炎】</span>赤炎轟擊 <span class="${getMobColor(target.lv)}">${target.n}</span> 造成 <b>${fireDmg}</b> 點火焰真傷！`, 'player-special');
        }
        if (target.curHp <= 0 && typeof killMob === 'function') {
          let ti = mapState.mobs.indexOf(target);
          if (ti >= 0) killMob(ti);
        }
      }
    }
  }

  // 2. 神話【吉爾塔斯變身戒指】：攻擊或施法 14% 機率召喚深淵黑焰裁決（300% 無視防禦暗黑雷焰重擊，CD 4.5 秒）
  if (target.curHp > 0 && !target._dead && cpHasEquippedItem('ring_giltas_morph', player)) {
    if (now >= (player._giltasRingCd || 0) && Math.random() < 0.14) {
      player._giltasRingCd = now + 45;
      let basePow = 220 + (player.d.extraDmg || 0) * 2.4 + (player.d.meleeDmg || 0) + (player.d.rangedDmg || 0) + (player.d.magicDmg || 0) * 1.8;
      let abyssDmg = Math.max(380, Math.round(basePow * 3.0));
      target.curHp = Math.max(0, target.curHp - abyssDmg);
      if (typeof _dpsAdd === 'function') _dpsAdd('player', abyssDmg);
      if (!state.ff) {
        logCombat(`<span class="font-bold" style="color:#e879f9;text-shadow:0 0 10px #6b21a8;">💍【吉爾塔斯變身戒指・深淵黑焰裁決】</span>召喚異界破壞神暗黑雷焰貫穿 <span class="${getMobColor(target.lv)}">${target.n}</span>，造成 <b>${abyssDmg}</b> 點無視防禦真傷！`, 'player-special');
      }
      if (target.curHp <= 0 && typeof killMob === 'function') {
        let ti = mapState.mobs.indexOf(target);
        if (ti >= 0) killMob(ti);
      }
    }
  }
}

// ============================================================
// 六、擊殺事件、團長解鎖與兩階段吉爾塔斯無縫變身
// ============================================================
function onClassicPackMobKill(mob, slotIdx) {
  if (!mob || !player) return;

  // 0. 🌑 v4.7 前傳劇情進度：擊殺受詛咒聖地【吉爾塔斯】與崩壞會議廳【真‧死亡騎士 冥皇丹特斯】
  if (mob.n === '吉爾塔斯') {
    if (!player.sanctBeatGiltas) {
      player.sanctBeatGiltas = true;
      if (cpSanctBeatDantes(player)) {
        logSys('<span class="text-fuchsia-300 font-bold">🌑【前傳雙王通關】你已擊敗聖地吉爾塔斯與冥皇丹特斯！達 Lv.90 後可於長老會議廳向『真．冥皇丹特斯』開啟後續故事傳送地圖【沉默的拉斯塔巴德・統治迴廊】！</span>');
      } else {
        logSys('<span class="text-amber-300 font-bold">🌑【前傳進度 1/2】你擊敗了受詛咒聖地的【吉爾塔斯】！將【吉爾塔斯的封印】交給長老會議廳的『真．冥皇丹特斯』討伐崩壞會議廳冥皇後，即可開啟後續章節【沉默的拉斯塔巴德】！</span>');
      }
    }
    return;
  }
  if (mob.n === '真‧死亡騎士 冥皇丹特斯') {
    if (!player.sanctBeatDantes) {
      player.sanctBeatDantes = true;
      if (cpSanctBeatGiltas(player)) {
        logSys('<span class="text-fuchsia-300 font-bold">🌑【前傳雙王通關】你已平息崩壞會議廳的冥皇丹特斯並擊敗聖地吉爾塔斯！達 Lv.90 後可於長老會議廳向『真．冥皇丹特斯』開啟後續故事傳送地圖【沉默的拉斯塔巴德・統治迴廊】！</span>');
      } else {
        logSys('<span class="text-amber-300 font-bold">🌑【前傳進度 1/2】你擊敗了【真‧死亡騎士 冥皇丹特斯】！尚需於受詛咒的黑暗妖精聖地擊敗【吉爾塔斯】，即可開啟後續章節【沉默的拉斯塔巴德】！</span>');
      }
    }
    return;
  }

  // 1. 擊殺沙蟲
  if (mob.cpSandwormBoss) {
    player.cpBeatSandworm = (player.cpBeatSandworm || 0) + 1;
    let extraOrb = 1 + Math.floor(Math.random() * 2);
    gainItem('mat_sandworm_orb', extraOrb, true, true);
    logSys(`<span class="text-amber-300 font-bold">🏜️【沙漠大王・沙蟲討伐成功（累計 ${player.cpBeatSandworm} 次）】額外奪得【沙蟲的成長珠子】×${extraOrb}！</span>`);
    return;
  }

  // 2. 擊殺傑羅斯
  if (mob.cpZerosBoss) {
    player.cpBeatZeros = (player.cpBeatZeros || 0) + 1;
    let extraSoul = 1 + Math.floor(Math.random() * 2);
    gainItem('mat_zeros_soul', extraSoul, true, true);
    logSys(`<span class="text-fuchsia-300 font-bold">🔥【龍之谷名王・傑羅斯討伐成功（累計 ${player.cpBeatZeros} 次）】額外奪得【傑羅斯的靈魂】×${extraSoul}！</span>`);
    return;
  }

  // 3. 擊殺沉默拉斯塔巴德 6 大團長／沉默頭目 → 解鎖終章 1v1 吉爾塔斯王座！
  if (mob.cpRastaCaptain) {
    let extraTok = 2 + Math.floor(Math.random() * 3);
    gainItem('mat_rasta_token', extraTok, true, true);
    if (!player.cpBeatRastaCaptain) {
      player.cpBeatRastaCaptain = true;
      logSys('<span class="text-fuchsia-300 font-bold">🌑【終章 1v1・吉爾塔斯王座已解鎖】你已擊敗沉默統治團長！返回長老會議廳向『真．冥皇丹特斯』即可傳送踏入純 1v1 終章【吉爾塔斯王座】，直面兩階段【吉爾塔斯・滅世真身】！</span>');
      if (typeof showAbyssBanner === 'function') {
        showAbyssBanner('吉爾塔斯深淵王座・封印開啟！', '🌑 返回長老會議廳開啟終章 1v1 決戰 🌑', '#c084fc');
      }
      if (typeof populateMapSelect === 'function' && document.getElementById('map-category')) {
        populateMapSelect(document.getElementById('map-category').value);
      }
    } else {
      logCombat(`<span class="text-fuchsia-300 font-bold">🌑 擊敗【${mob.n}】！額外獲得【拉斯塔巴德的憑證】×${extraTok}！</span>`, 'sys');
    }
    return;
  }

  // 4. 兩階段無縫變身 HD 吉爾塔斯
  if (mob.giltasPhase === 1 && mob.giltasNextId) {
    state._giltasPhaseSpawn = {
      nextId: mob.giltasNextId,
      slotIdx: slotIdx
    };
    return;
  }

  if (mob.giltasFinal) {
    cpClearGiltasDomain(true);
    if (typeof mapState !== 'undefined' && mapState) mapState._giltasThroneCleared = true;
    // 🌑 v5.0.2 僅於真正擊殺二階滅世真身後才消耗今日入場次數（戰敗／撤退不扣次，可重新挑戰）
    cpClaimGiltasDailyAttempt(player);
    player.cpBeatGiltas = (player.cpBeatGiltas || 0) + 1;
    let extraTok = 4 + Math.floor(Math.random() * 3);
    let _allowThought = (typeof isWorldDropAllowed !== 'function') || isWorldDropAllowed('mat_giltas_thought', !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(player && player.classicMode));
    let thoughtMsg = '';
    if (_allowThought) {
      let extraThought = 1 + Math.floor(Math.random() * 2);
      gainItem('mat_giltas_thought', extraThought, true, true);
      thoughtMsg = `【吉爾塔斯的思念】×${extraThought}、`;
    } else {
      thoughtMsg = '（開啟🔥瘋狂席琳可獲得神話關鍵材料【吉爾塔斯的思念】）';
    }
    gainItem('mat_rasta_token', extraTok, true, true);
    // 🌑 v5.0 吉爾塔斯最終死亡瘋狂吶喊（無法接受被螻蟻殺死）＋ 6 秒後自動送返長老會議廳結束本日特殊副本
    cpGiltasSpeak(mob, 'p2_death');
    if (typeof state !== 'undefined' && state) state._giltasExitAt = (state.ticks || 0) + 60;
    if (typeof saveGame === 'function') { try { saveGame(); } catch (e) {} }
    logSys(`<span class="text-fuchsia-300 font-bold">👑【新版 HD 吉爾塔斯・滅世真身討伐成功（累計 ${player.cpBeatGiltas} 次）】額外奪得${thoughtMsg}【拉斯塔巴德的憑證】×${extraTok}！（已消耗今日入場次數，6 秒後返回長老會議廳）</span>`);
    if (typeof showAbyssBanner === 'function') {
      showAbyssBanner('吉爾塔斯・滅世真身 討伐成功！', `👑 第 ${player.cpBeatGiltas} 次 征 服 沉 默 王 座 👑`, '#e879f9');
    }
  }
}

// ============================================================
// 六之二、v4.8→v4.9 終章二階【吉爾塔斯・滅世真身】異界主場系統＋全戰場動態法術特效引擎
//   1. 降臨開場即刻施放【最終・深淵血壁空間】（近／遠／魔反射 10 秒＋血壁結界光環，免等首次 CD）
//   2. 異界主場 5 大領域洗牌輪替：火／水／風／地 四大屬性場地持續損血 ＋ 場地獻祭吸血補血
//   3. 傷害鑑定詠唱系統（DPS Check・v4.22）：
//      - 詠唱檢定固定 30 秒（300 ticks）、未達標暴走領域固定 20 秒（200 ticks）
//      - 門檻依神話時代隊伍戰力＋最大生命等比縮放（22% / 26% / 30% / 35%），並於跨血線時即時觸發下一輪詠唱
//      - 五大領域各自具備獨立負面機制，且 20 秒暴走期間吉爾塔斯本體傷害 +20%、攻速 +15%
//      - 詠唱期間播吉爾塔斯施法動作＋旋轉異界法陣＋聚能粒子＋頂部即時傷害鑑定條
//      - 未達標展開瞬間播全屏閃光＋衝擊波＋大橫幅，展開期間每秒連發官方天堂 R 法術動畫特效
// ============================================================
const GILTAS_DOMAINS = [
  {
    key: 'fire',  name: '煉獄焚天焦土',     ele: 'fire',  eleLabel: '火',       icon: '🔥', color: '#fb923c', colorB: '#dc2626', bgCls: 'giltas-dom-fire',  stageCls: 'gds-fire',  baseDmg: 1800, hpPct: 0.03, isBloodSacrifice: false,
    fxDesc: '藥水與治療 -30% ＋ 每秒火傷 3% HP（機率灼燒）',
    fxList: [
      { dir: '流星雨', prefix: '762-0',  n: 20, fps: 16, blend: 'screen', scale: 1.50 },
      { dir: '火風暴', prefix: '1819-0', n: 14, fps: 14, blend: 'screen', scale: 1.30 }
    ]
  },
  {
    key: 'water', name: '深淵極凍寒潮',     ele: 'water', eleLabel: '水',       icon: '❄️', color: '#38bdf8', colorB: '#1d4ed8', bgCls: 'giltas-dom-water', stageCls: 'gds-water', baseDmg: 1800, hpPct: 0.03, isBloodSacrifice: false,
    fxDesc: '我方攻速 -18% ＋ 每秒水傷 3% HP（機率短凍）',
    fxList: [
      { dir: '冰雪暴',   prefix: '757-0',  n: 23, fps: 16, blend: 'screen', scale: 1.40 },
      { dir: '冰雪颶風', prefix: '3933-0', n: 31, fps: 18, blend: 'screen', scale: 1.35 }
    ]
  },
  {
    key: 'wind',  name: '滅世黑雷風暴',     ele: 'wind',  eleLabel: '風',       icon: '🌪️', color: '#a78bfa', colorB: '#6d28d9', bgCls: 'giltas-dom-wind',  stageCls: 'gds-wind',  baseDmg: 1800, hpPct: 0.03, isBloodSacrifice: false,
    fxDesc: '每秒抽乾 3% MP ＋ 風傷 3% HP（機率沉默）',
    fxList: [
      { dir: '審判落雷', prefix: 'jl',     n: 12, fps: 15, blend: 'screen', scale: 1.50 },
      { dir: '雷霆風暴', prefix: '3924-0', n: 13, fps: 15, blend: 'screen', scale: 1.30 },
      { dir: '龍捲風',   prefix: '758-0',  n: 20, fps: 16, blend: 'normal', scale: 1.20 }
    ]
  },
  {
    key: 'earth', name: '異界崩裂岩陣',     ele: 'earth', eleLabel: '地',       icon: '⛰️', color: '#facc15', colorB: '#b45309', bgCls: 'giltas-dom-earth', stageCls: 'gds-earth', baseDmg: 1800, hpPct: 0.03, isBloodSacrifice: false,
    fxDesc: '我方 AC+15、DR-20% ＋ 王 DR+20 ＋ 地傷 3% HP',
    fxList: [
      { dir: '震裂術',   prefix: '1812-0', n: 16, fps: 15, blend: 'screen', scale: 1.35 },
      { dir: '大地崩裂', prefix: 'dk',     n: 9,  fps: 14, blend: 'screen', scale: 1.35 },
      { dir: '地裂術',   prefix: '129-1',  n: 10, fps: 14, blend: 'normal', scale: 1.20 }
    ]
  },
  {
    key: 'blood', name: '深淵血祭獻祭領域', ele: 'blood', eleLabel: '獻祭吸血', icon: '🩸', color: '#fb7185', colorB: '#9f1239', bgCls: 'giltas-dom-blood', stageCls: 'gds-blood', baseDmg: 1350, hpPct: 0.02, isBloodSacrifice: true,
    fxDesc: '全團易傷 +15% ＋ 獻祭吸血（王每秒回 2% HP）',
    fxList: [
      { dir: '劍士血魂', prefix: 'fc',     n: 12, fps: 15, blend: 'screen', scale: 1.50 },
      { dir: '魔力奪取', prefix: '2171-0', n: 9,  fps: 14, blend: 'screen', scale: 1.25 }
    ]
  }
];

// ---------- v4.22 吉爾塔斯 20 秒暴走領域共用狀態查詢（單一事實來源）----------
function cpGetGiltasActiveDomain() {
  if (typeof mapState === 'undefined' || !mapState || mapState.current !== 'rasta_giltas_throne') return null;
  if (typeof state === 'undefined' || !state || !state._giltasDomain) return null;
  let ds = state._giltasDomain;
  return (ds.phase === 'active' && ds.domain) ? ds.domain : null;
}
function _cpIsThronePartyMember(ent) {
  if (!ent || typeof player === 'undefined' || !player) return false;
  if (ent === player) return true;
  if (Array.isArray(player.allies) && player.allies.includes(ent)) return true;
  if (ent._owner === player || (typeof petsOutList === 'function' && petsOutList().includes(ent))) return true;
  return false;
}
function cpGiltasFireHealMult(target) {
  let dom = cpGetGiltasActiveDomain();
  if (!dom || dom.key !== 'fire') return 1;
  return (!target || _cpIsThronePartyMember(target)) ? 0.70 : 1;
}
function cpGiltasWaterAtkSpdMult(ent) {
  let dom = cpGetGiltasActiveDomain();
  if (!dom || dom.key !== 'water') return 1;
  return (!ent || _cpIsThronePartyMember(ent)) ? 0.82 : 1;
}
function cpGiltasEarthDebuffActive(ent) {
  let dom = cpGetGiltasActiveDomain();
  if (!dom || dom.key !== 'earth') return false;
  return !ent || _cpIsThronePartyMember(ent);
}
function cpGiltasBloodVulnMult(ent) {
  let dom = cpGetGiltasActiveDomain();
  if (!dom || dom.key !== 'blood') return 1;
  return (!ent || _cpIsThronePartyMember(ent)) ? 1.15 : 1;
}
function cpGiltasDomainBossDmgMult(mob) {
  if (!mob || !mob.giltasFinal) return 1;
  return cpGetGiltasActiveDomain() ? 1.20 : 1;
}
function cpGiltasDomainBossAtkSpdMult(mob) {
  if (!mob || !mob.giltasFinal) return 1;
  return cpGetGiltasActiveDomain() ? 1.15 : 1;
}
function _cpClearGiltasEarthDrBonus() {
  if (typeof mapState === 'undefined' || !mapState || !Array.isArray(mapState.mobs)) return;
  for (let m of mapState.mobs) {
    if (m && m._giltasEarthDrBonus) {
      m.dr = Math.max(0, (Number(m.dr) || 0) - m._giltasEarthDrBonus);
      m._giltasEarthDrBonus = 0;
    }
  }
}
const GILTAS_DOMAIN_BG_CLASSES = GILTAS_DOMAINS.map(d => d.bgCls);
const _cpDomainVfxCleanups = new Set();

function _cpDomainVfxMute() {
  if (typeof window !== 'undefined' && window.__vfxOff) return true;
  if (typeof state !== 'undefined' && state && state.ff) return true;
  if (typeof document === 'undefined' || document.hidden) return true;
  return false;
}

function _cpClearDomainVfxNodes() {
  for (let fn of Array.from(_cpDomainVfxCleanups)) { try { fn(); } catch (e) {} }
  _cpDomainVfxCleanups.clear();
  if (typeof document !== 'undefined') {
    let st = document.getElementById('giltas-domain-stage');
    if (st) st.remove();
  }
}

function _cpDomainPlayFxSprite(fxCfg, xPx, yPx, baseSizePx) {
  try {
    if (_cpDomainVfxMute() || !fxCfg || typeof _vfxLayer !== 'function') return;
    let layer = _vfxLayer();
    if (!layer || layer.childElementCount > 140) return;
    let frames = (typeof _preloadFxFrames === 'function')
      ? _preloadFxFrames(fxCfg.dir, fxCfg.prefix, fxCfg.n)
      : null;
    if (!frames || !frames.length) return;
    let el = document.createElement('img');
    el.alt = '';
    el.draggable = false;
    let sz = Math.round((baseSizePx || 140) * (fxCfg.scale || 1));
    el.style.cssText = 'position:absolute;left:' + Math.round(xPx) + 'px;top:' + Math.round(yPx) + 'px;width:' + sz + 'px;height:' + sz + 'px;object-fit:contain;transform:translate(-50%,-55%);pointer-events:none;z-index:4;image-rendering:pixelated;'
      + (fxCfg.blend === 'screen' ? 'mix-blend-mode:screen;' : '');
    el.src = frames[0].src;
    layer.appendChild(el);
    let idx = 0, alive = true, iv = null;
    let cleanup = () => {
      if (!alive) return;
      alive = false;
      if (iv) clearInterval(iv);
      _cpDomainVfxCleanups.delete(cleanup);
      if (el.parentNode) el.remove();
    };
    _cpDomainVfxCleanups.add(cleanup);
    let stepMs = Math.max(35, Math.round(1000 / (fxCfg.fps || 15)));
    iv = setInterval(() => {
      idx++;
      if (!alive || idx >= frames.length || !el.parentNode) { cleanup(); return; }
      el.src = frames[idx].src;
    }, stepMs);
  } catch (e) {}
}

function _cpDomainFloatText(xPx, yPx, text, color, fontSize) {
  try {
    if (_cpDomainVfxMute() || typeof _vfxLayer !== 'function') return;
    let layer = _vfxLayer();
    if (!layer || layer.childElementCount > 140) return;
    let t = document.createElement('div');
    t.style.cssText = 'position:absolute;left:' + Math.round(xPx) + 'px;top:' + Math.round(yPx) + 'px;transform:translate(-50%,-50%);font-weight:900;font-size:' + (fontSize || 17) + 'px;color:' + (color || '#fff') + ';text-shadow:0 0 8px ' + (color || '#000') + ',0 2px 4px #000;white-space:nowrap;pointer-events:none;z-index:8;';
    t.textContent = text;
    layer.appendChild(t);
    if (typeof t.animate === 'function') {
      let anim = t.animate([
        { transform: 'translate(-50%,-50%) scale(0.85)', opacity: 0 },
        { transform: 'translate(-50%,-75%) scale(1.12)', opacity: 1, offset: 0.2 },
        { transform: 'translate(-50%,-135%) scale(0.98)', opacity: 0 }
      ], { duration: 950, easing: 'ease-out' });
      anim.onfinish = () => { if (t.parentNode) t.remove(); };
    } else {
      setTimeout(() => { if (t.parentNode) t.remove(); }, 950);
    }
  } catch (e) {}
}

function cpVfxBloodWallOpen(mob, kind) {
  try {
    if (mob && typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'skill');
    if (_cpDomainVfxMute() || typeof _vfxLayer !== 'function') return;
    let bv = document.getElementById('battle-view');
    let br = bv && bv.getBoundingClientRect();
    if (!br || br.width === 0) return;
    let layer = _vfxLayer();
    let cx = br.left + br.width / 2, cy = br.top + br.height * 0.52;
    for (let i = 0; i < 2; i++) {
      let ring = document.createElement('div');
      ring.style.cssText = 'position:absolute;left:' + cx + 'px;top:' + cy + 'px;width:54px;height:54px;border-radius:50%;transform:translate(-50%,-50%);border:4px solid #f43f5e;box-shadow:0 0 22px #f43f5e,inset 0 0 14px #9f1239;pointer-events:none;';
      layer.appendChild(ring);
      if (typeof ring.animate === 'function') {
        ring.animate([
          { transform: 'translate(-50%,-50%) scale(0.4)', opacity: 0.95 },
          { transform: 'translate(-50%,-50%) scale(' + (4.5 + i * 2) + ')', opacity: 0 }
        ], { duration: 750 + i * 160, delay: i * 110, easing: 'ease-out' }).onfinish = () => ring.remove();
      } else {
        setTimeout(() => ring.remove(), 900);
      }
    }
    let kLbl = { melee: '近距離反射', ranged: '遠距離反射', magic: '魔法反射' }[kind] || '反射啟動';
    _cpDomainFloatText(cx, br.top + br.height * 0.28, '🩸 深淵血壁空間（' + kLbl + '）', '#fda4af', 18);
  } catch (e) {}
}

function cpVfxReflectCountdownPulse(mob, sec, kindLabel, isStart) {
  try {
    if (mob && isStart && typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'skill');
    if (_cpDomainVfxMute() || typeof _vfxLayer !== 'function') return;
    let bv = document.getElementById('battle-view');
    let br = bv && bv.getBoundingClientRect();
    if (!br || br.width === 0) return;
    let cx = br.left + br.width / 2;
    let txt = isStart
      ? ('⚠️ 血壁預警 ' + sec + 's：即將' + kindLabel + '反射！')
      : ('⏳ 反射倒數 ' + sec + '！（' + kindLabel + '反射）');
    _cpDomainFloatText(cx, br.top + br.height * 0.28, txt, isStart ? '#fbbf24' : '#f87171', isStart ? 17 : 20);
  } catch (e) {}
}

// ============================================================
// 六之三、v5.0 吉爾塔斯 NPC 語言演出系統（一階嘲諷／二階咆哮／五屬性領域喊話／25%滅世狂暴／死亡瘋狂吶喊）
// ============================================================
const GILTAS_DIALOGUES = {
  p1_open: {
    tone: 'mock',
    speaker: '吉爾塔斯・深淵覺醒',
    portrait: 'assets/icons/monsters/拉洞_吉爾塔斯一階.png',
    durTicks: 55,
    text: '「哼……區區異界的卑微螻蟻，竟敢憑這點微末之力闖入吾之王座？你們對深淵的真正恐懼一無所知，真是可笑至極的無知！」'
  },
  p2_open: {
    tone: 'roar',
    speaker: '吉爾塔斯・滅世真身',
    portrait: 'assets/icons/monsters/拉洞_吉爾塔斯真身.png',
    durTicks: 60,
    text: '「吼啊啊啊——！！竟敢傷及吾之軀殼……卑賤的螻蟻，你們徹底惹怒了異界之王！我要將你們連同這片污穢的大地一同化為灰燼！！」'
  },
  domain_cast: {
    fire:  '「愚蠢的螻蟻！感受異界煉獄的業火凝聚吧——看你們能否撐過火之領域的審判！」',
    water: '「異界深淵的極寒正在降臨……連靈魂都將凍結，螻蟻們！」',
    wind:  '「狂風與滅世黑雷聽吾號令！撕裂這群不知死活的螻蟻！」',
    earth: '「大地在異界之王的腳下顫抖！承受地脈崩毀的怒火吧！」',
    blood: '「獻出你們卑微的鮮血吧！這片異界主場將榨乾你們每一滴生命！」'
  },
  domain_unleash: {
    fire:  '「哈哈哈！讓你們徹底見識【火屬性・煉獄焚天焦土】場地魔法的厲害！在焦熱業火中化為灰燼吧！」',
    water: '「跪倒在冰霜之前吧！讓你們知道【水屬性・深淵極凍寒潮】場地魔法的厲害，連骨髓都徹底凍結吧！」',
    wind:  '「無處可逃！讓你們知道【風屬性・滅世黑雷風暴】場地魔法的厲害，在雷暴中粉身碎骨吧！」',
    earth: '「碾碎你們！讓你們見識【地屬性・異界崩裂岩陣】場地魔法的厲害，葬身於崩裂碎岩之中吧！」',
    blood: '「多麼甜美的祭品！讓你們知道【深淵血祭獻祭】場地魔法的厲害——你們的生命將每秒化為吾重生的血肉！」'
  },
  p2_rage: {
    tone: 'rage',
    speaker: '吉爾塔斯・滅世狂暴',
    portrait: 'assets/icons/monsters/拉洞_吉爾塔斯真身.png',
    durTicks: 65,
    text: '「不可能……竟敢把吾逼到如此境地！！吼啊啊啊——異界之王的滅世之怒已徹底解放！就算燃盡深淵，吾也誓要毀滅你們這群螻蟻的世界，絕不留下一粒塵埃！！」'
  },
  p2_death: {
    tone: 'death',
    speaker: '吉爾塔斯・崩潰嘶吼',
    portrait: 'assets/icons/monsters/拉洞_吉爾塔斯真身.png',
    durTicks: 75,
    text: '「不……不可能！！這絕對不可能！！吾乃統御異界的破壞之王吉爾塔斯……怎麼可能會死在你們這群卑微螻蟻的手裡！？啊啊啊啊啊——我不甘心！！這絕不是結束——！！！」'
  }
};

function cpClearGiltasSpeech() {
  if (typeof state !== 'undefined' && state) {
    state._giltasSpeech = null;
  }
  if (typeof document !== 'undefined') {
    let sp = document.getElementById('giltas-npc-speech');
    if (sp) sp.remove();
  }
}

function cpRenderGiltasSpeech() {
  if (typeof document === 'undefined' || (typeof state !== 'undefined' && state && state.ff)) return;
  let spData = (typeof state !== 'undefined' && state) ? state._giltasSpeech : null;
  let nowT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  let el = document.getElementById('giltas-npc-speech');
  if (!spData || nowT > spData.until) {
    if (spData && nowT > spData.until && typeof state !== 'undefined' && state) state._giltasSpeech = null;
    if (el) el.remove();
    return;
  }
  let bv = document.getElementById('battle-view');
  let host = (bv && !bv.classList.contains('hidden')) ? bv : (spData.persist ? (document.getElementById('app-stage') || document.body) : null);
  if (!host) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'giltas-npc-speech';
    host.appendChild(el);
  } else if (el.parentNode !== host) {
    host.appendChild(el);
  }
  let nextCls = 'giltas-npc-speech tone-' + (spData.tone || 'roar') + (host !== bv ? ' is-floating-global' : '');
  if (el.className !== nextCls || el.dataset?.seq !== String(spData.seq)) {
    el.className = nextCls;
    if (el.dataset) el.dataset.seq = String(spData.seq);
    el.innerHTML = `
      <img class="gns-portrait" src="${spData.portrait}" alt="${spData.speaker}" onerror="this.style.display='none'">
      <div class="gns-body">
        <div class="gns-speaker">${spData.badge || '👑'} ${spData.speaker}</div>
        <div class="gns-text">${spData.text}</div>
      </div>
    `;
  }
}

function cpGiltasSpeak(mob, eventKey, dom) {
  let cfg = GILTAS_DIALOGUES[eventKey];
  if (!cfg) return null;
  let text = '', tone = 'roar', speaker = (mob && mob.n) || '吉爾塔斯', portrait = 'assets/icons/monsters/拉洞_吉爾塔斯真身.png', durTicks = 55, badge = '👑';
  if (eventKey === 'domain_cast' || eventKey === 'domain_unleash') {
    let dk = (dom && dom.key) || 'fire';
    text = cfg[dk] || cfg.fire;
    tone = 'domain';
    speaker = '吉爾塔斯・異界主場';
    badge = (dom && dom.icon) || '⚡';
    durTicks = eventKey === 'domain_unleash' ? 58 : 44;
  } else {
    text = cfg.text;
    tone = cfg.tone || 'roar';
    speaker = cfg.speaker || speaker;
    portrait = cfg.portrait || portrait;
    durTicks = cfg.durTicks || 55;
    badge = tone === 'mock' ? '👁️' : (tone === 'rage' ? '🔥' : (tone === 'death' ? '💀' : '⚡'));
  }
  let logColors = {
    mock: '#c084fc',
    roar: '#f43f5e',
    domain: (dom && dom.color) || '#fb923c',
    rage: '#ef4444',
    death: '#fda4af'
  };
  let col = logColors[tone] || '#e879f9';
  if (typeof logCombat === 'function') {
    logCombat(`<span class="font-bold" style="color:${col};text-shadow:0 0 8px ${col};">🗣️【${speaker}】${text}</span>`, 'enemy');
  }
  if (typeof state !== 'undefined' && state) {
    state._giltasSpeechSeq = (state._giltasSpeechSeq || 0) + 1;
    state._giltasSpeech = {
      seq: state._giltasSpeechSeq,
      eventKey: eventKey,
      tone: tone,
      badge: badge,
      speaker: speaker,
      portrait: portrait,
      text: text,
      persist: eventKey === 'p2_death',
      until: (state.ticks || 0) + durTicks
    };
  }
  cpRenderGiltasSpeech();
  return text;
}

function cpOnGiltasPhase1Spawn(mob) {
  if (!mob || mob._p1Spoken) return;
  mob._p1Spoken = true;
  cpGiltasSpeak(mob, 'p1_open');
}

function cpVfxDomainCastPulse(mob, dom, isStart) {
  try {
    if (mob && typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'skill');
    if (_cpDomainVfxMute() || !dom || typeof _vfxLayer !== 'function') return;
    let bv = document.getElementById('battle-view');
    let br = bv && bv.getBoundingClientRect();
    if (!br || br.width === 0) return;
    let layer = _vfxLayer();
    if (layer.childElementCount > 130) return;
    let cx = br.left + br.width / 2, cy = br.top + br.height * 0.54;
    if (isStart) {
      let ring = document.createElement('div');
      ring.style.cssText = 'position:absolute;left:' + cx + 'px;top:' + cy + 'px;width:48px;height:48px;border-radius:50%;transform:translate(-50%,-50%);border:4px solid ' + dom.color + ';box-shadow:0 0 24px ' + dom.color + ';pointer-events:none;';
      layer.appendChild(ring);
      if (typeof ring.animate === 'function') {
        ring.animate([
          { transform: 'translate(-50%,-50%) scale(4.2)', opacity: 0.15 },
          { transform: 'translate(-50%,-50%) scale(0.5)', opacity: 0.95 }
        ], { duration: 680, easing: 'ease-in' }).onfinish = () => ring.remove();
      } else { setTimeout(() => ring.remove(), 700); }
      _cpDomainFloatText(cx, br.top + br.height * 0.30, '⚡ 異界詠唱：' + dom.icon + ' ' + dom.name, dom.color, 19);
    }
    // 6 道異界聚能粒子自四面八方向吉爾塔斯匯聚
    for (let i = 0; i < 6; i++) {
      let sp = document.createElement('div');
      let ang = (Math.PI * 2 * i / 6) + Math.random() * 0.45;
      let dist = 95 + Math.random() * Math.min(180, br.width * 0.25);
      let sx = cx + Math.cos(ang) * dist, sy = cy + Math.sin(ang) * (dist * 0.55);
      let sz = 6 + Math.random() * 5;
      sp.style.cssText = 'position:absolute;left:' + Math.round(sx) + 'px;top:' + Math.round(sy) + 'px;width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:' + dom.color + ';box-shadow:0 0 12px ' + dom.color + ',0 0 22px ' + dom.colorB + ';pointer-events:none;';
      layer.appendChild(sp);
      if (typeof sp.animate === 'function') {
        sp.animate([
          { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 0.95 },
          { transform: 'translate(calc(-50% + ' + Math.round(cx - sx) + 'px),calc(-50% + ' + Math.round(cy - sy) + 'px)) scale(0.25)', opacity: 0 }
        ], { duration: 520 + Math.random() * 180, easing: 'ease-in' }).onfinish = () => sp.remove();
      } else { setTimeout(() => sp.remove(), 650); }
    }
  } catch (e) {}
}

function cpVfxDomainCastBreak(mob, dom, backlash) {
  try {
    if (_cpDomainVfxMute() || !dom || typeof _vfxLayer !== 'function') return;
    let bv = document.getElementById('battle-view');
    let br = bv && bv.getBoundingClientRect();
    if (!br || br.width === 0) return;
    let layer = _vfxLayer();
    let cx = br.left + br.width / 2, cy = br.top + br.height * 0.50;
    let ring = document.createElement('div');
    ring.style.cssText = 'position:absolute;left:' + cx + 'px;top:' + cy + 'px;width:50px;height:50px;border-radius:50%;transform:translate(-50%,-50%);border:5px solid #34d399;box-shadow:0 0 28px #34d399,inset 0 0 16px #fde047;pointer-events:none;';
    layer.appendChild(ring);
    if (typeof ring.animate === 'function') {
      ring.animate([
        { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 1 },
        { transform: 'translate(-50%,-50%) scale(6.5)', opacity: 0 }
      ], { duration: 720, easing: 'ease-out' }).onfinish = () => ring.remove();
    } else { setTimeout(() => ring.remove(), 750); }
    for (let i = 0; i < 14; i++) {
      let sp = document.createElement('div');
      let ang = (Math.PI * 2 * i / 14) + Math.random() * 0.25;
      let dist = 70 + Math.random() * 140;
      sp.style.cssText = 'position:absolute;left:' + cx + 'px;top:' + cy + 'px;width:7px;height:7px;border-radius:50%;background:' + (i % 2 ? '#6ee7b7' : '#fde047') + ';box-shadow:0 0 10px #34d399;pointer-events:none;';
      layer.appendChild(sp);
      if (typeof sp.animate === 'function') {
        sp.animate([
          { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1 },
          { transform: 'translate(calc(-50% + ' + Math.round(Math.cos(ang) * dist) + 'px),calc(-50% + ' + Math.round(Math.sin(ang) * dist) + 'px)) scale(0.2)', opacity: 0 }
        ], { duration: 640, easing: 'ease-out' }).onfinish = () => sp.remove();
      } else { setTimeout(() => sp.remove(), 660); }
    }
    _cpDomainFloatText(cx, br.top + br.height * 0.30, '✨ 詠唱打斷・反噬 -' + backlash.toLocaleString() + '!', '#6ee7b7', 21);
  } catch (e) {}
}

function cpVfxDomainUnleash(mob, dom) {
  try {
    if (mob && typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'skill');
    if (typeof vfxCastShake === 'function') vfxCastShake();
    if (_cpDomainVfxMute() || !dom || typeof _vfxLayer !== 'function') return;
    let bv = document.getElementById('battle-view');
    let br = bv && bv.getBoundingClientRect();
    if (!br || br.width === 0) return;
    let layer = _vfxLayer();
    let cx = br.left + br.width / 2, cy = br.top + br.height * 0.54;
    let boxCss = 'position:absolute;left:' + br.left + 'px;top:' + br.top + 'px;width:' + br.width + 'px;height:' + br.height + 'px;pointer-events:none;border-radius:6px;';
    // 1) 全戰場屬性大閃光
    let flash = document.createElement('div');
    flash.style.cssText = boxCss + 'mix-blend-mode:screen;background:radial-gradient(circle at 50% 55%, #ffffff 0%, ' + dom.color + 'cc 28%, ' + dom.colorB + '88 60%, transparent 85%);';
    layer.appendChild(flash);
    if (typeof flash.animate === 'function') {
      flash.animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.14 }, { opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = () => flash.remove();
    } else { setTimeout(() => flash.remove(), 960); }
    // 2) 三重衝擊波環
    for (let i = 0; i < 3; i++) {
      let ring = document.createElement('div');
      ring.style.cssText = 'position:absolute;left:' + cx + 'px;top:' + cy + 'px;width:44px;height:44px;border-radius:50%;transform:translate(-50%,-50%);border:5px solid ' + dom.color + ';box-shadow:0 0 26px ' + dom.color + ';pointer-events:none;';
      layer.appendChild(ring);
      if (typeof ring.animate === 'function') {
        ring.animate([
          { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 0.95 },
          { transform: 'translate(-50%,-50%) scale(' + (7 + i * 3.5) + ')', opacity: 0 }
        ], { duration: 760 + i * 140, delay: i * 95, easing: 'ease-out' }).onfinish = () => ring.remove();
      } else { setTimeout(() => ring.remove(), 1000); }
    }
    // 3) 戰場中央大字名條橫幅
    let banner = document.createElement('div');
    banner.className = 'vfx-boss-banner';
    banner.style.left = cx + 'px';
    banner.style.top = (br.top + br.height * 0.34) + 'px';
    banner.style.color = dom.color;
    banner.style.textShadow = '0 0 12px ' + dom.color + ', 0 0 28px ' + dom.colorB + ', 0 2px 6px #000';
    banner.innerHTML = '<div class="vfx-boss-sub">' + (dom.isBloodSacrifice ? '🩸 異 界 血 祭 展 開 🩸' : (dom.icon + ' 異 界 領 域 展 開 ' + dom.icon)) + '</div><div class="vfx-boss-name">' + dom.name + '</div>';
    layer.appendChild(banner);
    if (typeof banner.animate === 'function') {
      banner.animate([
        { opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)' },
        { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.18 },
        { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.78 },
        { opacity: 0, transform: 'translate(-50%,-50%) scale(1.08)' }
      ], { duration: 1650, easing: 'ease-out' }).onfinish = () => banner.remove();
    } else { setTimeout(() => banner.remove(), 1650); }
    // 4) 立即於戰場左／中／右爆發 3 道官方天堂 R 序列幀法術特效
    if (Array.isArray(dom.fxList) && dom.fxList.length) {
      [0.24, 0.50, 0.76].forEach((xr, k) => {
        let fx = dom.fxList[k % dom.fxList.length];
        _cpDomainPlayFxSprite(fx, br.left + br.width * xr, br.top + br.height * (0.48 + (k === 1 ? 0.08 : 0)), Math.round(br.height * 0.55));
      });
    }
  } catch (e) {}
}

function cpVfxDomainActivePulse(mob, dom, pDmg, allyHits, healAmt, pulseCount) {
  try {
    if (_cpDomainVfxMute() || !dom || typeof _vfxLayer !== 'function') return;
    let bv = document.getElementById('battle-view');
    let br = bv && bv.getBoundingClientRect();
    if (!br || br.width === 0) return;
    let layer = _vfxLayer();
    let cx = br.left + br.width / 2, cy = br.top + br.height * 0.50;
    if (pulseCount % 3 === 1 && typeof vfxCastShake === 'function') vfxCastShake();
    if (pulseCount % 2 === 1 && mob && typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'skill');

    // 每秒於戰場 2 處連發官方天堂 R 法術序列幀動畫
    if (Array.isArray(dom.fxList) && dom.fxList.length) {
      for (let k = 0; k < 2; k++) {
        let fx = dom.fxList[(pulseCount + k) % dom.fxList.length];
        let xFrac = dom.isBloodSacrifice && k === 0 ? 0.50 : (0.18 + Math.random() * 0.64);
        let yFrac = dom.isBloodSacrifice && k === 0 ? 0.55 : (0.46 + Math.random() * 0.34);
        _cpDomainPlayFxSprite(fx, br.left + br.width * xFrac, br.top + br.height * yFrac, Math.round(br.height * 0.50));
      }
    }

    // 依屬性產生鮮明環境粒子／獻祭吸血彈飛回吉爾塔斯本體
    if (layer.childElementCount < 130) {
      let nP = dom.isBloodSacrifice ? 8 : 7;
      for (let i = 0; i < nP; i++) {
        let p = document.createElement('div');
        let sz = 6 + Math.random() * 5;
        if (dom.isBloodSacrifice) {
          let sx = br.left + br.width * (0.20 + Math.random() * 0.60);
          let sy = br.top + br.height * (0.84 + Math.random() * 0.10);
          p.style.cssText = 'position:absolute;left:' + Math.round(sx) + 'px;top:' + Math.round(sy) + 'px;width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:#fb7185;box-shadow:0 0 12px #f43f5e,0 0 22px #be123c;pointer-events:none;z-index:6;';
          layer.appendChild(p);
          if (typeof p.animate === 'function') {
            p.animate([
              { transform: 'translate(-50%,-50%) scale(1.25)', opacity: 0.95 },
              { transform: 'translate(calc(-50% + ' + Math.round(cx - sx) + 'px),calc(-50% + ' + Math.round(cy - sy) + 'px)) scale(0.4)', opacity: 0.15 }
            ], { duration: 680 + Math.random() * 220, delay: i * 45, easing: 'ease-in' }).onfinish = () => p.remove();
          } else { setTimeout(() => p.remove(), 900); }
        } else {
          let sx = br.left + br.width * (0.10 + Math.random() * 0.80);
          let sy = dom.ele === 'fire' || dom.ele === 'earth'
            ? (br.top + br.height * (0.78 + Math.random() * 0.16))
            : (br.top + br.height * (0.14 + Math.random() * 0.24));
          let dy = (dom.ele === 'fire' || dom.ele === 'earth') ? -(70 + Math.random() * 110) : (85 + Math.random() * 120);
          let dx = dom.ele === 'wind' ? ((Math.random() - 0.5) * 160) : ((Math.random() - 0.5) * 55);
          p.style.cssText = 'position:absolute;left:' + Math.round(sx) + 'px;top:' + Math.round(sy) + 'px;width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:' + dom.color + ';box-shadow:0 0 10px ' + dom.color + ';pointer-events:none;z-index:6;';
          layer.appendChild(p);
          if (typeof p.animate === 'function') {
            p.animate([
              { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 0.92 },
              { transform: 'translate(calc(-50% + ' + Math.round(dx) + 'px),calc(-50% + ' + Math.round(dy) + 'px)) scale(0.2)', opacity: 0 }
            ], { duration: 720 + Math.random() * 220, easing: 'ease-out' }).onfinish = () => p.remove();
          } else { setTimeout(() => p.remove(), 950); }
        }
      }
    }

    // 底部玩家／隊伍區場地損血飄字＋血祭時吉爾塔斯頭頂回血飄字
    if (pDmg > 0) {
      _cpDomainFloatText(cx + (Math.random() - 0.5) * 90, br.top + br.height * 0.82, dom.icon + ' -' + pDmg + (allyHits ? ' (全隊)' : ''), dom.color, 16);
    }
    if (dom.isBloodSacrifice && healAmt > 0) {
      _cpDomainFloatText(cx, br.top + br.height * 0.36, '🩸 獻祭回血 +' + healAmt.toLocaleString() + ' HP', '#fda4af', 18);
    }
  } catch (e) {}
}

// v4.22 依吉爾塔斯二階當前血量比例＋隊伍規模計算「傷害鑑定詠唱參數」：
//   ・詠唱檢定時間固定 30.0 秒（300 ticks）
//   ・未達標時暴走領域持續時間固定 20.0 秒（200 ticks）
//   ・傷害門檻依 mob.hp × 隊伍規模縮放（22% / 26% / 30% / 35% × partyScale）
function cpGiltasDomainProfile(mob) {
  let maxHp = Math.max(1, (mob && mob.hp) || 2600000);
  let curHp = Math.max(0, (mob && mob.curHp != null) ? mob.curHp : maxHp);
  let hpRatio = Math.min(1, curHp / maxHp);
  let allyCnt = (typeof player !== 'undefined' && player && Array.isArray(player.allies))
    ? player.allies.filter(a => a && !a._downed && (a.curHp || 0) > 0).length
    : 0;
  let partyScale = 1 + 0.35 * allyCnt;
  if (hpRatio >= 0.70) {
    return { tier: 1, castTicks: 300, durTicks: 200, idleCd: 50, reqDmg: Math.round(maxHp * 0.22 * partyScale) };
  }
  if (hpRatio >= 0.45) {
    return { tier: 2, castTicks: 300, durTicks: 200, idleCd: 45, reqDmg: Math.round(maxHp * 0.26 * partyScale) };
  }
  if (hpRatio >= 0.25) {
    return { tier: 3, castTicks: 300, durTicks: 200, idleCd: 40, reqDmg: Math.round(maxHp * 0.30 * partyScale) };
  }
  return   { tier: 4, castTicks: 300, durTicks: 200, idleCd: 35, reqDmg: Math.round(maxHp * 0.35 * partyScale) };
}

function cpClearGiltasDomain(keepDeathSpeech) {
  let wasActive = !!(typeof state !== 'undefined' && state && state._giltasDomain && state._giltasDomain.phase === 'active');
  if (typeof state !== 'undefined' && state) state._giltasDomain = null;
  _cpClearGiltasEarthDrBonus();
  _cpClearDomainVfxNodes();
  if (wasActive && typeof recomputeStats === 'function') { try { recomputeStats(); } catch (e) {} }
  if (!keepDeathSpeech) cpClearGiltasSpeech();
  cpUpdateReflectWallHud();
  cpUpdateGiltasDomainHud();
}

function cpInitGiltasDomain(mob) {
  if (!mob || typeof state === 'undefined' || !state) return null;
  _cpClearDomainVfxNodes();
  state._giltasDomain = {
    mobUid: mob.uid,
    phase: 'idle',
    cooldown: 18,             // 二階降臨 1.8 秒後立即開啟首輪異界詠唱（避開開場名條重疊且不空等）
    domain: null,
    castTotal: 0,
    castLeft: 0,
    castVfxTick: 0,
    reqDmg: 0,
    dealtDmg: 0,
    durTotal: 0,
    durLeft: 0,
    pulseTick: 0,
    pulseCount: 0,
    lastHp: mob.curHp,
    lastTier: 1,
    bag: [],
    bloodPriorityDone: false,
    lastDomainKey: null,
    breakBannerUntil: 0,
    breakBannerText: ''
  };
  cpUpdateGiltasDomainHud();
  return state._giltasDomain;
}

function cpPickNextGiltasDomain(ds, mob) {
  let hpRatio = (mob && mob.hp > 0) ? (mob.curHp / mob.hp) : 1;
  // 血量首次跌破 50% 時優先召喚【深淵血祭獻祭領域】，確保實戰必體驗獻祭吸血考驗
  if (hpRatio < 0.50 && !ds.bloodPriorityDone && ds.lastDomainKey !== 'blood') {
    ds.bloodPriorityDone = true;
    ds.bag = (ds.bag || []).filter(k => k !== 'blood');
    ds.lastDomainKey = 'blood';
    return GILTAS_DOMAINS.find(d => d.key === 'blood');
  }
  if (!Array.isArray(ds.bag) || ds.bag.length === 0) {
    let keys = GILTAS_DOMAINS.map(d => d.key);
    for (let i = keys.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      let tmp = keys[i]; keys[i] = keys[j]; keys[j] = tmp;
    }
    if (ds.lastDomainKey && keys[0] === ds.lastDomainKey && keys.length > 1) {
      let tmp = keys[0]; keys[0] = keys[keys.length - 1]; keys[keys.length - 1] = tmp;
    }
    ds.bag = keys;
  }
  let nextKey = ds.bag.shift();
  if (nextKey === 'blood') ds.bloodPriorityDone = true;
  ds.lastDomainKey = nextKey;
  return GILTAS_DOMAINS.find(d => d.key === nextKey) || GILTAS_DOMAINS[0];
}

function cpCalcDomainTickDmg(target, dom, mob, isMainPlayer) {
  if (!target || !dom) return 0;
  if (target.buffs && target.buffs.sk_abs_barrier > 0) return 0;   // 絕對屏障可抵擋本跳場地傷害
  let d = target.d || {};
  let rawRes = 0;
  if (dom.ele === 'fire')       rawRes = d.resFire || 0;
  else if (dom.ele === 'water') rawRes = d.resWater || 0;
  else if (dom.ele === 'wind')  rawRes = d.resWind || 0;
  else if (dom.ele === 'earth') rawRes = d.resEarth || 0;
  else                          rawRes = ((d.resFire || 0) + (d.resWater || 0) + (d.resWind || 0) + (d.resEarth || 0)) / 4;

  let effRes = (typeof effResistPct === 'function') ? effResistPct(rawRes) : Math.max(0, Math.min(85, rawRes));
  let resFactor = Math.max(0.25, Math.min(1, 1 - effRes / 100));   // v4.22 異界主場穿透底線 25%
  let mrVal = (d.mr || 0) + (isMainPlayer && typeof stoneEssenceMr === 'function' ? stoneEssenceMr() : 0);
  let mrFactor = (typeof mrMult === 'function') ? mrMult(mrVal) : Math.max(0.25, 1 - mrVal / 500);
  let tMhp = Math.max(0, Number(target.mhp) || 0);
  let hpBleed = Math.floor(tMhp * (dom.hpPct || (dom.isBloodSacrifice ? 0.02 : 0.03)));

  let dmg = Math.floor((dom.baseDmg + hpBleed) * resFactor * mrFactor) - Math.floor((d.dr || 0) * 0.4);
  if (mob && mob._sherine) dmg = Math.floor(dmg * (mob._sherineMad ? 2.2 : 1.6));
  if (target.buffs && target.buffs.sk_holy_barrier > 0) dmg = Math.floor(dmg * 0.7);
  if (isMainPlayer && typeof bossRelicDmgTakenMult === 'function') dmg = Math.floor(dmg * bossRelicDmgTakenMult(target));
  if (typeof raceDrMult === 'function' && mob) dmg = Math.floor(dmg * raceDrMult(target, mob));
  if (typeof mobRageDmgMult === 'function' && mob) dmg = Math.floor(dmg * mobRageDmgMult(mob));
  let floorDmg = Math.max(180, Math.round(180 * ((mob && mob._sherine) ? (mob._sherineMad ? 1.8 : 1.4) : 1)));
  return Math.max(floorDmg, dmg);
}

function cpApplyGiltasDomainPulse(ds, mob) {
  let dom = ds.domain;
  if (!dom || !mob || mob.curHp <= 0 || mob._dead) return;
  ds.pulseCount = (ds.pulseCount || 0) + 1;
  let totalDrained = 0;
  let pDmg = 0;
  let allyHits = 0;

  if (player && !player.dead) {
    pDmg = cpCalcDomainTickDmg(player, dom, mob, true);
    if (pDmg > 0) {
      let actual = Math.min(player.hp, pDmg);
      player.hp -= pDmg;
      totalDrained += actual;
    }
    // v4.22 五大領域專屬負面效果（絕對屏障內免疫）
    if (!(player.buffs && player.buffs.sk_abs_barrier > 0)) {
      let pst = player.statuses || (player.statuses = {});
      let pd = player.d || {};
      if (dom.key === 'fire' && !pd.immBurn && Math.random() < 0.35) {
        pst.burn = Math.max(pst.burn || 0, 30);
        pst.burnDmg = Math.max(pst.burnDmg || 0, 350);
        pst.burnTick = pst.burnTick || 10;
      } else if (dom.key === 'water' && !pd.immFreeze && Math.random() < 0.20) {
        pst.freeze = Math.max(pst.freeze || 0, 10);
      } else if (dom.key === 'wind') {
        let mpDrain = Math.floor((player.mmp || 0) * 0.03);
        if (mpDrain > 0) player.mp = Math.max(0, (player.mp || 0) - mpDrain);
        if (!pd.immSilence && Math.random() < 0.18) pst.silence = Math.max(pst.silence || 0, 20);
      }
    }
  }

  let allies = (player && Array.isArray(player.allies)) ? player.allies : [];
  let allyDownedAny = false;
  for (let i = 0; i < allies.length; i++) {
    let a = allies[i];
    if (!a || a._downed || (a.curHp || 0) <= 0) continue;
    let aDmg = cpCalcDomainTickDmg(a, dom, mob, false);
    if (aDmg > 0) {
      let actual = Math.min(a.curHp, aDmg);
      a.curHp -= aDmg;
      totalDrained += actual;
      allyHits++;
      if (!(a.buffs && a.buffs.sk_abs_barrier > 0) && a.curHp > 0) {
        let ast = a.statuses || (a.statuses = {});
        let ad = a.d || {};
        if (dom.key === 'fire' && !ad.immBurn && Math.random() < 0.35) {
          ast.burn = Math.max(ast.burn || 0, 30);
          ast.burnDmg = Math.max(ast.burnDmg || 0, 350);
          ast.burnTick = ast.burnTick || 10;
        } else if (dom.key === 'water' && !ad.immFreeze && Math.random() < 0.20) {
          ast.freeze = Math.max(ast.freeze || 0, 10);
        } else if (dom.key === 'wind' && !ad.immSilence && Math.random() < 0.18) {
          ast.silence = Math.max(ast.silence || 0, 20);
        }
      }
      if (a.curHp <= 0) {
        a.curHp = 0;
        a._downed = true;
        a._reviveCd = 150;
        allyDownedAny = true;
        if (!state.ff) {
          logCombat(`<span class="text-amber-400 font-bold">協力傭兵 ${a._allyName} 在【${dom.name}】中倒下了！</span>`, 'enemy');
        }
      }
    }
  }
  if (allyDownedAny && !state.ff && typeof renderSquadPanel === 'function') {
    try { renderSquadPanel(); } catch (e) {}
  }

  let healAmt = 0;
  if (dom.isBloodSacrifice && mob.curHp > 0 && !mob._dead) {
    // 🩸 v5.0 場地獻祭吸血固定每秒回復吉爾塔斯 2% 最大血量
    healAmt = Math.max(1, Math.round(mob.hp * 0.02));
    mob.curHp = Math.min(mob.hp, mob.curHp + healAmt);
    ds.lastHp = mob.curHp;   // 防止 Boss 自身回血影響下輪傷害差值判定
  }

  if (!state.ff && (ds.pulseCount === 1 || ds.pulseCount % 2 === 0)) {
    if (dom.isBloodSacrifice) {
      logCombat(`<span class="font-bold" style="color:${dom.color};">🩸【${dom.name}】</span>獻祭吸血奪取全隊 <b>${totalDrained.toLocaleString()}</b> 生命（你 -${pDmg}${allyHits ? `・傭兵 ${allyHits} 人受創` : ''}），吉爾塔斯每秒回復 2% 最大生命 <b class="text-rose-300">+${healAmt.toLocaleString()} HP</b>！`, 'enemy');
    } else {
      logCombat(`<span class="font-bold" style="color:${dom.color};">${dom.icon}【${dom.name}（${dom.eleLabel}屬性）】</span>異界場地持續灼蝕，你受到 <b>${pDmg}</b> 點${dom.eleLabel}屬性場地傷害${allyHits ? `（另有 ${allyHits} 名傭兵承受場地傷害）` : ''}！`, 'enemy');
    }
  }

  if (!state.ff) {
    cpVfxDomainActivePulse(mob, dom, pDmg, allyHits, healAmt, ds.pulseCount);
    if (healAmt > 0 && typeof renderMobs === 'function') renderMobs();
    if (typeof updateUI === 'function') updateUI();
  }

  if (player && !player.dead && player.hp <= 0 && typeof killPlayer === 'function') {
    killPlayer();
  }
}

function cpGiltasDomainTick() {
  if (typeof mapState === 'undefined' || !mapState || typeof state === 'undefined' || !state) return;
  cpUpdateReflectWallHud();
  cpRenderGiltasSpeech();

  // 🌑 v5.0 每日特殊副本通關後 6 秒自動傳送回長老會議廳（若重整時已通關則 1 秒後補送返）
  if (mapState.current === 'rasta_giltas_throne' && mapState._giltasThroneCleared && state._giltasExitAt == null) {
    state._giltasExitAt = (state.ticks || 0) + 10;
  }
  if (mapState.current === 'rasta_giltas_throne' && state._giltasExitAt != null && (state.ticks || 0) >= state._giltasExitAt) {
    state._giltasExitAt = null;
    logSys('<span class="text-fuchsia-300 font-bold">🌑【吉爾塔斯王座】今日終章特殊副本挑戰已結束，深淵裂縫逐漸閉合，自動返回【長老會議廳】……</span>');
    if (typeof setMapSelectors === 'function') setMapSelectors('town_elder_council');
    if (typeof changeMap === 'function') changeMap(true);
    if (typeof saveGame === 'function') saveGame();
    return;
  }

  if (mapState.current !== 'rasta_giltas_throne' || !player || player.dead) {
    if (state._giltasDomain) cpClearGiltasDomain();
    return;
  }
  let bossIdx = -1;
  let mob = null;
  if (Array.isArray(mapState.mobs)) {
    for (let i = 0; i < mapState.mobs.length; i++) {
      let m = mapState.mobs[i];
      if (m && m.giltasFinal && m.curHp > 0 && !m._dead) { bossIdx = i; mob = m; break; }
    }
  }
  if (!mob) {
    if (state._giltasDomain) cpClearGiltasDomain(!!mapState._giltasThroneCleared);
    return;
  }

  // 🔥 v5.0 二階血量跌破 25% 狂暴化咆哮：異界之王毀滅螻蟻世界的決心
  if (!mob._giltasRageRoared && mob.hp > 0 && mob.curHp < mob.hp * 0.25) {
    mob._giltasRageRoared = true;
    cpGiltasSpeak(mob, 'p2_rage');
    if (!state.ff) {
      if (typeof _mobAnimTrigger === 'function') { try { _mobAnimTrigger(mob, 'skill'); } catch (e) {} }
      if (typeof vfxCastShake === 'function') { try { vfxCastShake(); } catch (e) {} }
    }
  }

  let ds = state._giltasDomain;
  if (!ds || ds.mobUid !== mob.uid) {
    ds = cpInitGiltasDomain(mob);
  }
  let dmgDelta = Math.max(0, (ds.lastHp != null ? ds.lastHp : mob.curHp) - mob.curHp);
  ds.lastHp = mob.curHp;

  if (ds.phase === 'idle') {
    let curProf = cpGiltasDomainProfile(mob);
    // 血量壓過新階段門檻（70% / 45% / 25%）→ 立即壓縮冷卻至 0.5 秒快速展開下一輪詠唱
    if (curProf.tier > (ds.lastTier || 1)) {
      ds.lastTier = curProf.tier;
      ds.cooldown = Math.min(ds.cooldown, 5);
    }
    ds.cooldown--;
    if (ds.cooldown <= 0) {
      let prof = curProf;
      let dom = cpPickNextGiltasDomain(ds, mob);
      ds.phase = 'casting';
      ds.domain = dom;
      ds.castTotal = prof.castTicks;
      ds.castLeft = prof.castTicks;
      ds.castVfxTick = 6;
      ds.lastTier = prof.tier;
      ds.reqDmg = prof.reqDmg;
      ds.dealtDmg = 0;
      ds.durTotal = prof.durTicks;
      ds.durLeft = 0;
      ds.pulseTick = 0;
      ds.pulseCount = 0;
      cpGiltasSpeak(mob, 'domain_cast', dom);
      if (!state.ff) {
        let castSec = (prof.castTicks / 10).toFixed(1).replace(/\.0$/, '');
        let durSec = Math.round(prof.durTicks / 10);
        cpVfxDomainCastPulse(mob, dom, true);
        logCombat(`<span class="font-bold" style="color:${dom.color};">⚡【異界詠唱・傷害鑑定】</span>吉爾塔斯開始詠唱 <b>${dom.icon} ${dom.name}（${dom.eleLabel}）</b>！請於 <b>${castSec} 秒</b>內造成 <b>${prof.reqDmg.toLocaleString()}</b> 點傷害以打斷詠唱，否則將展開 <b>${durSec} 秒</b>全場持續領域！`, 'enemy');
      }
    }
  } else if (ds.phase === 'casting') {
    ds.dealtDmg += dmgDelta;
    if (ds.dealtDmg >= ds.reqDmg) {
      // ✅ 短時間傷害達標 → 打斷異界詠唱＋反噬破防！
      let dom = ds.domain;
      let dealt = Math.round(ds.dealtDmg);
      let req = ds.reqDmg;
      let prof = cpGiltasDomainProfile(mob);
      let backlash = Math.round(mob.hp * 0.015);
      mob.curHp = Math.max(0, mob.curHp - backlash);
      mob._atkCd = Math.max(mob._atkCd || 0, 20);   // 2 秒反噬硬直
      ds.lastHp = mob.curHp;
      ds.lastTier = prof.tier;
      ds.phase = 'idle';
      ds.cooldown = prof.idleCd;
      ds.domain = null;
      ds.castLeft = 0;
      ds.breakBannerUntil = (state.ticks || 0) + 25;
      ds.breakBannerText = `✨【傷害鑑定達標】成功打斷【${dom.name}】！深淵反噬造成 ${backlash.toLocaleString()} 真傷`;
      if (!state.ff) {
        cpVfxDomainCastBreak(mob, dom, backlash);
        logCombat(`<span class="font-bold text-emerald-300">✨【傷害鑑定達標・詠唱瓦解】</span>短時間輸出 <b>${dealt.toLocaleString()} / ${req.toLocaleString()}</b> 突破門檻，成功打斷 <b>${dom.icon} ${dom.name}</b> 並引發深淵反噬，重創吉爾塔斯 <b>${backlash.toLocaleString()}</b> 傷害！`, 'player-special');
      }
      if (mob.curHp <= 0 && !mob._dead && typeof killMob === 'function') {
        killMob(bossIdx);
        return;
      }
    } else {
      ds.castLeft--;
      ds.castVfxTick = (ds.castVfxTick || 6) - 1;
      if (ds.castVfxTick <= 0 && ds.castLeft > 0) {
        ds.castVfxTick = 6;   // 每 0.6 秒續播聚能粒子與施法動作
        if (!state.ff) cpVfxDomainCastPulse(mob, ds.domain, false);
      }
      if (ds.castLeft <= 0) {
        // 💀 詠唱結束未達標 → 正式展開 20 秒暴走全場持續領域！
        let dom = ds.domain;
        let durSec = Math.round(ds.durTotal / 10);
        ds.phase = 'active';
        ds.durLeft = ds.durTotal;
        ds.pulseTick = 1;
        ds.pulseCount = 0;
        _cpClearGiltasEarthDrBonus();
        if (dom.key === 'earth') {
          mob._giltasEarthDrBonus = 20;
          mob.dr = (Number(mob.dr) || 0) + 20;
        }
        if (typeof recomputeStats === 'function') { try { recomputeStats(); } catch (e) {} }
        cpGiltasSpeak(mob, 'domain_unleash', dom);
        if (!state.ff) {
          cpVfxDomainUnleash(mob, dom);
          logCombat(`<span class="font-bold" style="color:${dom.color};text-shadow:0 0 8px ${dom.color};">${dom.icon}【傷害鑑定未達標・暴走領域展開】</span>輸出不足（${Math.round(ds.dealtDmg).toLocaleString()} / ${ds.reqDmg.toLocaleString()}）！<b>${dom.name}（${dom.eleLabel}）</b>全面展開，持續 <b>${durSec} 秒</b>（王傷害 +20%・攻速 +15%｜${dom.fxDesc || ''}）！`, 'enemy');
        }
      }
    }
  } else if (ds.phase === 'active') {
    ds.pulseTick--;
    if (ds.pulseTick <= 0) {
      ds.pulseTick = 10;   // 每 1.0 秒（10 ticks）結算一次場地持續效果
      cpApplyGiltasDomainPulse(ds, mob);
      if (player.dead) return;
    }
    ds.durLeft--;
    if (ds.durLeft <= 0) {
      let dom = ds.domain;
      let prof = cpGiltasDomainProfile(mob);
      ds.phase = 'idle';
      ds.cooldown = prof.idleCd;
      ds.lastTier = prof.tier;
      ds.domain = null;
      _cpClearGiltasEarthDrBonus();
      if (typeof recomputeStats === 'function') { try { recomputeStats(); } catch (e) {} }
      if (!state.ff && dom) {
        logCombat(`<span class="text-slate-300">🌑【暴走領域消散】${dom.icon} ${dom.name} 的場地魔力暫時退散了。</span>`, 'sys');
      }
    }
  }

  cpUpdateGiltasDomainHud();
}

function cpLayoutGiltasHuds() {
  if (typeof document === 'undefined') return;
  let sb = document.getElementById('status-icon-bar');
  let sbH = 0;
  if (sb) {
    sbH = sb.offsetHeight || (typeof sb.getBoundingClientRect === 'function' ? sb.getBoundingClientRect().height : 0) || 0;
  }
  let baseTop = sbH > 0 ? Math.min(136, Math.max(46, Math.ceil(10 + sbH + 8))) : 12;
  let rEl = document.getElementById('giltas-reflect-hud');
  let dEl = document.getElementById('giltas-domain-hud');
  let curTop = baseTop;
  if (rEl && rEl.style) {
    rEl.style.top = curTop + 'px';
    let rH = rEl.offsetHeight || (typeof rEl.getBoundingClientRect === 'function' ? rEl.getBoundingClientRect().height : 0) || 40;
    curTop = Math.min(188, curTop + Math.ceil(rH) + 6);
  }
  if (dEl && dEl.style) {
    dEl.style.top = curTop + 'px';
  }
}

function cpUpdateReflectWallHud() {
  if (typeof document === 'undefined' || (typeof state !== 'undefined' && state && state.ff)) return;
  let bv = document.getElementById('battle-view');
  if (!bv) return;
  let nowT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  let mobs = (typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs)) ? mapState.mobs : [];
  let inBattle = !bv.classList.contains('hidden') && typeof player !== 'undefined' && player && !player.dead;
  let warnMob = null, activeMob = null;
  if (inBattle) {
    for (let i = 0; i < mobs.length; i++) {
      let m = mobs[i];
      if (!m || m.curHp <= 0 || m._dead) continue;
      if (m._reflectWallWarn && nowT < m._reflectWallWarn.activateTick) { warnMob = m; break; }
      if (m._reflectWall && !m._reflectWall.block && nowT <= m._reflectWall.until) { activeMob = m; }
    }
  }
  let el = document.getElementById('giltas-reflect-hud');
  if (!warnMob && !activeMob) {
    if (el) el.remove();
    cpLayoutGiltasHuds();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'giltas-reflect-hud';
    if (typeof el.setAttribute === 'function') el.setAttribute('aria-live', 'polite');
    bv.appendChild(el);
  }
  if (warnMob) {
    let w = warnMob._reflectWallWarn;
    let leftTicks = Math.max(0, w.activateTick - nowT);
    let leftSec = (leftTicks / 10).toFixed(1);
    let pct = Math.max(0, Math.min(100, Math.round((leftTicks / Math.max(1, w.warnTicks || 100)) * 100)));
    let kLbl = { melee: '近距離反射', ranged: '遠距離反射', magic: '魔法反射' }[w.kind] || '反射';
    let urgent = leftTicks <= 30;
    el.className = 'giltas-reflect-hud is-warn' + (urgent ? ' is-urgent' : '');
    el.innerHTML = `
      <div class="grh-head">
        <span>⚠️ 血壁預警倒數｜即將展開 <b class="text-rose-300">${kLbl}</b></span>
        <span class="grh-timer">⏳ ${leftSec}s</span>
      </div>
      <div class="grh-bar-wrap"><div class="grh-bar-fill" style="width:${pct}%;"></div></div>
    `;
  } else {
    let rw = activeMob._reflectWall;
    let leftTicks = Math.max(0, rw.until - nowT);
    let leftSec = (leftTicks / 10).toFixed(1);
    let pct = Math.max(0, Math.min(100, Math.round((leftTicks / 100) * 100)));
    let kLbl = { melee: '近距離反射', ranged: '遠距離反射', magic: '魔法反射' }[rw.kind] || '反射';
    el.className = 'giltas-reflect-hud is-active';
    el.innerHTML = `
      <div class="grh-head">
        <span>🩸 深淵血壁啟動｜<b class="text-rose-200">${kLbl}</b>生效中（攻擊將反彈）</span>
        <span class="grh-timer">⏱ ${leftSec}s</span>
      </div>
      <div class="grh-bar-wrap"><div class="grh-bar-fill" style="width:${pct}%;"></div></div>
    `;
  }
  cpLayoutGiltasHuds();
}

function cpUpdateGiltasDomainHud() {
  if (typeof document === 'undefined' || (typeof state !== 'undefined' && state && state.ff)) return;
  let bv = document.getElementById('battle-view');
  if (!bv) return;
  let ds = (typeof state !== 'undefined' && state) ? state._giltasDomain : null;
  let inThrone = (typeof mapState !== 'undefined' && mapState && mapState.current === 'rasta_giltas_throne')
    && !bv.classList.contains('hidden');

  // 清除並依需要套用場地氛圍邊框光暈
  GILTAS_DOMAIN_BG_CLASSES.forEach(c => bv.classList.remove(c));
  let showBreak = !!(inThrone && ds && ds.breakBannerUntil > (state.ticks || 0));
  let showCast = !!(inThrone && ds && ds.phase === 'casting' && ds.domain);
  let showActive = !!(inThrone && ds && ds.phase === 'active' && ds.domain);

  if (showActive && ds.domain.bgCls) bv.classList.add(ds.domain.bgCls);

  // 戰場內嵌半透明魔法結界層（#giltas-domain-stage）：詠唱時顯示旋轉魔法陣、展開時全場屬性光幕覆蓋！
  let stEl = document.getElementById('giltas-domain-stage');
  if (!showCast && !showActive) {
    if (stEl) stEl.remove();
  } else {
    if (!stEl) {
      stEl = document.createElement('div');
      stEl.id = 'giltas-domain-stage';
      if (bv.firstChild && typeof bv.insertBefore === 'function') bv.insertBefore(stEl, bv.firstChild);
      else bv.appendChild(stEl);
    }
    let dom = ds.domain;
    let nextCls = showActive
      ? ('giltas-domain-stage is-active ' + (dom.stageCls || ''))
      : ('giltas-domain-stage is-casting ' + (dom.stageCls || ''));
    if (stEl.className !== nextCls) {
      stEl.className = nextCls;
      stEl.innerHTML = showActive
        ? '<div class="gds-veil"></div><div class="gds-ring gds-ring-active"></div><div class="gds-border-glow"></div>'
        : '<div class="gds-veil is-cast-veil"></div><div class="gds-ring gds-ring-cast"></div>';
    }
  }

  let el = document.getElementById('giltas-domain-hud');
  if (!showCast && !showActive && !showBreak) {
    if (el) el.remove();
    cpLayoutGiltasHuds();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'giltas-domain-hud';
    if (typeof el.setAttribute === 'function') el.setAttribute('aria-live', 'polite');
    bv.appendChild(el);
  }

  if (showCast) {
    let dom = ds.domain;
    let pct = Math.min(100, Math.round((ds.dealtDmg / Math.max(1, ds.reqDmg)) * 100));
    let leftSec = (Math.max(0, ds.castLeft) / 10).toFixed(1);
    let durSec = Math.round(ds.durTotal / 10);
    el.className = 'giltas-domain-hud is-casting';
    el.innerHTML = `
      <div class="gdh-head">
        <span style="color:${dom.color};">⚡ 傷害鑑定詠唱｜${dom.icon} ${dom.name}（${dom.eleLabel}）</span>
        <span class="gdh-timer">⏳ ${leftSec}s</span>
      </div>
      <div class="gdh-bar-wrap"><div class="gdh-bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#a855f7,${pct >= 70 ? '#34d399' : dom.color});"></div></div>
      <div class="gdh-sub">短時間傷害：<b>${Math.round(ds.dealtDmg).toLocaleString()}</b> / ${ds.reqDmg.toLocaleString()} (${pct}%) ・ 未達標將展開 ${durSec} 秒全場領域</div>
    `;
  } else if (showActive) {
    let dom = ds.domain;
    let pct = Math.max(0, Math.min(100, Math.round((ds.durLeft / Math.max(1, ds.durTotal)) * 100)));
    let leftSec = (Math.max(0, ds.durLeft) / 10).toFixed(1);
    el.className = `giltas-domain-hud is-active ${dom.bgCls}`;
    el.innerHTML = `
      <div class="gdh-head">
        <span style="color:${dom.color};">${dom.icon} 暴走領域展開中：${dom.name}（${dom.eleLabel}）</span>
        <span class="gdh-timer">⏱ ${leftSec}s</span>
      </div>
      <div class="gdh-bar-wrap"><div class="gdh-bar-fill" style="width:${pct}%;background:${dom.color};"></div></div>
      <div class="gdh-sub">🔥 <b>王傷害+20%・攻速+15%</b> ｜ ${dom.fxDesc || `每秒造成${dom.eleLabel}屬性場地傷害`}</div>
    `;
  } else if (showBreak) {
    el.className = 'giltas-domain-hud is-break';
    el.innerHTML = `<div class="gdh-head" style="justify-content:center;color:#6ee7b7;">${ds.breakBannerText}</div>`;
  }
  cpLayoutGiltasHuds();
}

function cpSpawnPendingGiltasPhase() {
  if (!state._giltasPhaseSpawn) return;
  let info = state._giltasPhaseSpawn;
  state._giltasPhaseSpawn = null;
  if (mapState.current !== 'rasta_giltas_throne') return;
  let base = DB.mobs[info.nextId];
  if (!base) return;
  let idx = (info.slotIdx >= 0 && info.slotIdx < mapState.mobs.length && !mapState.mobs[info.slotIdx])
    ? info.slotIdx
    : mapState.mobs.findIndex(x => !x);
  if (idx < 0) idx = 1;
  let nextMob = {
    ...base, curHp: base.hp, uid: uid(),
    _born: (typeof _mobBornSeq !== 'undefined' ? ++_mobBornSeq : Date.now()),
    _bornMs: Date.now(), _magCd: {}, _magStarted: {}, justHit: false, st: newMobStatus()
  };
  mapState.mobs[idx] = nextMob;
  if (mapState.spawnAt) mapState.spawnAt[idx] = null;
  if (typeof applySherineBuff === 'function') { try { applySherineBuff(idx); } catch (e) {} }
  if (nextMob.hard && typeof initHardSkin === 'function') initHardSkin(nextMob);
  if (typeof egOnMobSpawn === 'function') egOnMobSpawn(nextMob, mapState.current);

  logCombat('<span class="text-fuchsia-400 font-bold">🌑 異界裂隙全面崩壞！深淵破壞神徹底解放雙翼與毀滅聖劍——【吉爾塔斯・滅世真身(最終)】降臨王座！</span>', 'enemy');
  // 🗣️ v5.0 二階登場 NPC 台詞：惹怒了異界之王，對螻蟻咆哮！
  cpGiltasSpeak(nextMob, 'p2_open');

  // 🛡️ v5.0 二階開場即刻啟動【最終・深淵血壁空間】10 秒倒數預警（不空等首輪 CD，同時給予玩家 10 秒充裕反應時間）
  if (nextMob.mag4 && nextMob.mag4.type === 'reflectwall') {
    nextMob._magStarted.mag4 = true;
    if (typeof startMobReflectWallWarn === 'function') {
      startMobReflectWallWarn(nextMob, nextMob.mag4, true);
    }
  }

  // 🌑 v4.8→v5.0 啟動二階異界主場領域系統
  cpInitGiltasDomain(nextMob);
  cpUpdateReflectWallHud();

  if (!state.ff) {
    try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {}
    try { if (typeof vfxBossEntrance === 'function') vfxBossEntrance(nextMob, { sub: '🌑 最 終 型 態 ・ 滅 世 真 身 🌑', name: nextMob.n }); } catch (e) {}
    if (typeof renderMobs === 'function') renderMobs();
    if (typeof updateUI === 'function') updateUI();
  }
}

// ============================================================
// 七、共用即時分頁卡片渲染輔助（確保即時切換免關重開）
// ============================================================
function _cpReq(rec) {
  return (typeof classicResolveReqList === 'function') ? classicResolveReqList(rec.req) : rec.req;
}

function _cpRenderRecipeCards(recipes, activeTab, canFn, craftFnName, accentBtnCls, tagCls) {
  let isClassic = (typeof isClassicDeSherine === 'function' && isClassicDeSherine());
  return recipes.map((rec, idx) => {
    if (rec.tab !== activeTab) return '';
    let itemDef = DB.items[rec.id];
    if (!itemDef) return '';
    let chk = canFn(rec);
    let iconUrl = (typeof getIconUrl === 'function') ? getIconUrl(itemDef) : '';
    let reqChips = _cpReq(rec).map(r => {
      let have = cpCountItem(r.id);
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
    let tagText = isClassic ? String(rec.tag || '').replace(/・席琳世界/g, '・經典鍛造') : rec.tag;
    let descText = isClassic ? String(rec.desc || '').replace(/【席琳結晶】/g, '【英雄武器之魂】') : rec.desc;
    return `
      <div class="flex items-start justify-between gap-3 p-2.5 rounded-lg border border-slate-700/80 bg-slate-900/85">
        <div class="flex items-start gap-2.5 min-w-0">
          ${iconUrl ? `<img src="${iconUrl}" class="w-11 h-11 object-contain rounded bg-slate-950/90 border border-slate-700 shrink-0 mt-0.5">` : ''}
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-bold text-sm ${itemDef.mythic ? 'c-mythic' : (itemDef.legend ? 'text-amber-300' : 'text-slate-100')}">${itemDef.n}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded border ${tagCls}">${tagText}</span>
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">${descText}</div>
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

// ============================================================
// 八、NPC 1：奇岩城鎮「阿爾馮斯（經典神兵工匠）」即時分頁鍛造介面
// ============================================================
const ALFONS_RECIPES = [
  // --- Tab 1: 傑羅斯傳說與覺醒魔杖 ---
  {
    tab: 'zeros', id: 'wpn_zeros_wand', cnt: 1, tag: '傳說法杖・席琳世界', gold: 80000000,
    req: [
      { id: 'wpn_icequeen_wand', cnt: 1 },
      { id: 'wpn_demon_scythe', cnt: 1 },
      { id: 'sherine_crystal', cnt: 25 },
      { id: 'mat_zeros_soul', cnt: 30 },
      { id: 'mat_blackmithril_plate', cnt: 25 },
      { id: 'mat_holy_relic', cnt: 20 }
    ],
    desc: '【傳說・金】以正版經典核心融合【冰之女王魔杖】、【惡魔鐮刀】、【席琳結晶】與【傑羅斯的靈魂】鍛造！INT+2、魔攻+4、魔傷+10、魔命+8、魔爆+8%、攻擊/施法 18% 觸發【傑羅斯爆炎】！'
  },
  {
    tab: 'zeros', id: 'wpn_zeros_wand_awaken', cnt: 1, tag: '覺醒神話法杖', gold: 650000000,
    req: [
      { id: 'wpn_zeros_wand', cnt: 1 },
      { id: 'mat_zeros_soul', cnt: 90 },
      { id: 'mat_awaken_remnant', cnt: 120 },
      { id: 'mat_reaper_breath', cnt: 45 },
      { id: 'mat_balrog_inferno_mark', cnt: 25 },
      { id: 'sherine_crystal_relic', cnt: 120 },
      { id: 'aden_holy_emblem', cnt: 30 },
      { id: 'mat_valakas_heart', cnt: 4 }
    ],
    desc: '將【傑羅斯的魔杖】注入赤焰煉獄昇華為神話終極法杖！INT+4、WIS+2、魔攻+7、魔傷+16、魔爆+14%、無視魔抗 12%、最終全傷+8%、24% 轟出全場【覺醒・星焰審判】並回 4% MP！'
  },
  // --- Tab 2: 沙蟲成長珠子兌換 ---
  {
    tab: 'sandworm', id: 'item_sandworm_box', cnt: 1, tag: '沙蟲寶箱兌換', gold: 5000000, batchAll: true,
    req: [{ id: 'mat_sandworm_orb', cnt: 10 }],
    desc: '以 10 顆【沙蟲的成長珠子】兌換 1 個【沙蟲寶箱】（內含沙蟲沙袋、金幣、防爆護符與技能書）。'
  },
  {
    tab: 'sandworm', id: 'panacea_white', cnt: 1, tag: '成長靈藥', gold: 2000000, batchAll: true,
    req: [{ id: 'mat_sandworm_orb', cnt: 6 }],
    desc: '提煉 6 顆【沙蟲的成長珠子】為 1 瓶【純白的萬能藥】！'
  },
  {
    tab: 'sandworm', id: 'item_quality_protect', cnt: 1, tag: '防爆守護', gold: 10000000, batchAll: true,
    req: [{ id: 'mat_sandworm_orb', cnt: 15 }, { id: 'mat_zeros_soul', cnt: 5 }],
    desc: '以沙漠與赤焰結晶鍛造 1 張【侏儒守護符】。'
  },
  // --- Tab 3: 傳送卷軸備援合成 ---
  {
    tab: 'scroll', id: 'item_sandworm_scroll', cnt: 1, tag: '風木子圖門票', gold: 1500000, batchAll: true,
    req: [{ id: 'mat_sandworm_orb', cnt: 3 }, { id: 'mat_black_blood', cnt: 15 }],
    desc: '備援合成：以沙蟲成長珠子重製【沙蟲棲息地傳送卷軸】×1（一般亦可由巨蟻女皇／巴列斯／食人妖精王直接掉落）。'
  },
  {
    tab: 'scroll', id: 'item_zeros_scroll', cnt: 1, tag: '龍谷子圖門票', gold: 2500000, batchAll: true,
    req: [{ id: 'mat_zeros_soul', cnt: 3 }, { id: 'mat_halpas_obsession', cnt: 10 }],
    desc: '備援合成：以傑羅斯的靈魂重製【傑羅斯巢穴傳送卷軸】×1（一般亦可由飛龍／黑長者／卡瑞／安塔瑞斯／闇龍地監頭目直接掉落）。'
  }
];

let _alfonsUiTab = 'zeros';
let _alfonsContainerEl = null;

function _alfonsTargetContainer() {
  if (_alfonsContainerEl && _alfonsContainerEl.isConnected !== false) return _alfonsContainerEl;
  if (typeof document === 'undefined') return null;
  return document.getElementById('interaction-content') || document.getElementById('npc-interaction-content');
}

function alfonsCanCraft(rec) {
  if (!rec || !DB.items[rec.id]) return { ok: false, reason: '配方無效' };
  if ((player.gold || 0) < (rec.gold || 0)) return { ok: false, reason: '金幣不足' };
  for (let r of _cpReq(rec)) {
    if (!cpHasItem(r.id, r.cnt, player)) return { ok: false, reason: `缺少 ${DB.items[r.id] ? DB.items[r.id].n : r.id}` };
  }
  return { ok: true };
}

function alfonsCraft(idx, craftAll = false) {
  let rec = ALFONS_RECIPES[idx];
  if (!rec) return false;
  let reqs = _cpReq(rec);
  let times = 1;
  if (craftAll && rec.batchAll) {
    let maxT = Infinity;
    for (let r of reqs) maxT = Math.min(maxT, Math.floor(cpCountItem(r.id) / r.cnt));
    if (rec.gold > 0) maxT = Math.min(maxT, Math.floor((player.gold || 0) / rec.gold));
    times = Math.max(0, maxT);
    if (times <= 0) { logSys('<span class="text-red-400">材料或金幣不足，無法製作。</span>'); return false; }
  } else {
    let chk = alfonsCanCraft(rec);
    if (!chk.ok) { logSys(`<span class="text-red-400">無法製作【${DB.items[rec.id].n}】：${chk.reason}。</span>`); return false; }
  }
  if (rec.gold > 0) player.gold -= rec.gold * times;
  reqs.forEach(r => cpConsumeItem(r.id, r.cnt * times));
  gainItem(rec.id, (rec.cnt || 1) * times, true, true);
  logSys(`<span class="text-amber-300 font-bold">⚒️【阿爾馮斯・經典神兵工坊】成功製作了【${DB.items[rec.id].n}】×${(rec.cnt || 1) * times}！</span>`);
  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  let box = _alfonsTargetContainer();
  if (box) renderAlfonsCraftUI(box);
  return true;
}

function setAlfonsTab(tab) {
  _alfonsUiTab = tab;
  let box = _alfonsTargetContainer();
  if (box) renderAlfonsCraftUI(box);
}

function renderAlfonsCraftUI(container) {
  if (container) _alfonsContainerEl = container;
  let target = container || _alfonsTargetContainer();
  if (!target) return;
  let tabBtn = (k, label) => {
    let act = _alfonsUiTab === k;
    return `<button type="button" onclick="setAlfonsTab('${k}')" class="btn px-3 py-1.5 text-xs font-bold ${act ? 'bg-amber-800 border-amber-400 text-white' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'}">${label}</button>`;
  };
  let listHtml = _cpRenderRecipeCards(
    ALFONS_RECIPES, _alfonsUiTab, alfonsCanCraft, 'alfonsCraft',
    'bg-amber-800 hover:bg-amber-700 border-amber-400 text-white',
    'bg-amber-950 border-amber-600/50 text-amber-200'
  );
  target.innerHTML = `
    <div class="flex flex-col gap-3 p-1 text-sm">
      <div class="p-3 rounded-lg border border-amber-600/50 bg-gradient-to-r from-slate-900 via-amber-950/45 to-slate-900">
        <div class="font-bold text-amber-200 text-base">⚒️ 阿爾馮斯 — 經典神兵與沙蟲／傑羅斯工坊</div>
        <div class="text-xs text-slate-300 mt-1">「擊敗風木與龍之谷頭目奪取傳送卷軸，挑戰沙蟲與傑羅斯！只要集齊傑羅斯的靈魂與沙蟲珠子，我能為你鑄造法師至寶【傑羅斯的魔杖】與【覺醒】版本！」</div>
        <div class="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs">
          <span>沙蟲卷軸：<b class="text-amber-300">${cpCountItem('item_sandworm_scroll')}</b></span>
          <span>沙蟲珠子：<b class="text-red-300">${cpCountItem('mat_sandworm_orb')}</b></span>
          <span>傑羅斯卷軸：<b class="text-sky-300">${cpCountItem('item_zeros_scroll')}</b></span>
          <span>傑羅斯靈魂：<b class="text-cyan-300">${cpCountItem('mat_zeros_soul')}</b></span>
          ${(typeof isClassicDeSherine === 'function' && isClassicDeSherine()) ? `<span>傳說精粹：<b class="text-amber-300">${cpCountItem('mat_grade_legend_core')}</b></span>` : `<span>遺物結晶：<b class="text-violet-300">${cpCountItem('sherine_crystal_relic')}</b></span>`}
          <span>金幣：<b class="text-amber-300">${(player.gold || 0).toLocaleString()}</b></span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        ${tabBtn('zeros', '🪄 傑羅斯的魔杖／覺醒')}
        ${tabBtn('sandworm', '🏜️ 沙蟲成長珠子兌換')}
        ${tabBtn('scroll', '📜 傳送卷軸備援合成')}
      </div>
      <div class="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">${listHtml}</div>
    </div>
  `;
}

// ============================================================
// 九、NPC 2：長老會議廳「盧達（拉斯塔巴德聖物匠師）」即時分頁鍛造介面
// ============================================================
const LUDA_RECIPES = [
  // --- Tab 1: 聖物【拉斯塔巴德的聖物 0～5 階】 ---
  {
    tab: 'relic', id: 'relic_rasta_0', cnt: 1, tag: '聖物・基礎', gold: 15000000,
    req: [
      { id: 'mat_rasta_token', cnt: 25 },
      { id: 'mat_halpas_obsession', cnt: 20 }
    ],
    desc: '鑄造基礎聖物（背包持有即生效，取最高階）：AC-1、全命中+2、對拉斯塔巴德／闇龍地監敵人最終傷害 +6%、受傷害 -4%。'
  },
  {
    tab: 'relic', id: 'relic_rasta_1', cnt: 1, tag: '聖物 1 階', gold: 30000000,
    req: [
      { id: 'relic_rasta_0', cnt: 1 },
      { id: 'mat_rasta_token', cnt: 50 },
      { id: 'mat_halpas_obsession', cnt: 35 },
      { id: 'sherine_crystal', cnt: 20 }
    ],
    desc: '進階 1 階聖物：AC-2、DR+1、全命中+4、全異常抗性+3%、拉斯塔巴德／闇龍地監最終傷害 +10%、受傷害 -6%。'
  },
  {
    tab: 'relic', id: 'relic_rasta_2', cnt: 1, tag: '聖物 2 階', gold: 60000000,
    req: [
      { id: 'relic_rasta_1', cnt: 1 },
      { id: 'mat_rasta_token', cnt: 90 },
      { id: 'mat_awaken_remnant', cnt: 35 },
      { id: 'sherine_crystal', cnt: 40 },
      { id: 'mat_blackmithril_plate', cnt: 20 }
    ],
    desc: '進階 2 階聖物：AC-3、DR+2、全命中+6、全異常抗性+6%、常駐全傷害+2%、拉斯塔巴德／闇龍地監傷害 +14%、受傷害 -8%。'
  },
  {
    tab: 'relic', id: 'relic_rasta_3', cnt: 1, tag: '聖物 3 階', gold: 120000000,
    req: [
      { id: 'relic_rasta_2', cnt: 1 },
      { id: 'mat_rasta_token', cnt: 150 },
      { id: 'mat_giltas_thought', cnt: 10 },
      { id: 'mat_awaken_remnant', cnt: 65 },
      { id: 'sherine_crystal_relic', cnt: 45 },
      { id: 'aden_holy_emblem', cnt: 12 }
    ],
    desc: '進階 3 階聖物：AC-4、DR+4、全命中+8、全異常抗性+9%、常駐全傷害+4%、拉斯塔巴德／闇龍地監傷害 +18%、受傷害 -10%。'
  },
  {
    tab: 'relic', id: 'relic_rasta_4', cnt: 1, tag: '傳說聖物 4 階', gold: 280000000,
    req: [
      { id: 'relic_rasta_3', cnt: 1 },
      { id: 'mat_rasta_token', cnt: 240 },
      { id: 'mat_giltas_thought', cnt: 25 },
      { id: 'mat_awaken_remnant', cnt: 120 },
      { id: 'mat_reaper_breath', cnt: 35 },
      { id: 'sherine_crystal_relic', cnt: 90 },
      { id: 'aden_holy_emblem', cnt: 24 }
    ],
    desc: '昇華傳說 4 階聖物！AC-5、DR+6、全命中+10、全異常抗性+12%、常駐全傷害+6%、拉斯塔巴德／闇龍地監傷害 +22%、受傷害 -13%。'
  },
  {
    tab: 'relic', id: 'relic_rasta_5', cnt: 1, tag: '神話至高聖物 5 階', gold: 750000000,
    req: [
      { id: 'relic_rasta_4', cnt: 1 },
      { id: 'mat_rasta_token', cnt: 380 },
      { id: 'mat_giltas_thought', cnt: 55 },
      { id: 'mat_awaken_remnant', cnt: 200 },
      { id: 'mat_reaper_breath', cnt: 75 },
      { id: 'sherine_crystal_relic', cnt: 160 },
      { id: 'aden_holy_emblem', cnt: 40 },
      { id: 'mat_halpas_heart', cnt: 6 }
    ],
    desc: '👑 終極神話 5 階聖物！AC-7、DR+8、全命中+14、全異常抗性+16%、常駐全傷害+10%、對拉斯塔巴德／闇龍地監敵人最終傷害再 +28%、受傷害 -16%！'
  },
  // --- Tab 2: 神話【吉爾塔斯變身戒指】 ---
  {
    tab: 'ring', id: 'ring_giltas_morph', cnt: 1, tag: '唯一終極魔戒', minLv: 95, gold: 1800000000,
    req: [
      { id: 'ring_dom_morph', cnt: 1 },
      { id: 'mat_giltas_thought', cnt: 120 },
      { id: 'mat_rasta_token', cnt: 600 },
      { id: 'item_giltas_seal', cnt: 30 },
      { id: 'mat_awaken_remnant', cnt: 300 },
      { id: 'mat_reaper_breath', cnt: 120 },
      { id: 'sherine_crystal_relic', cnt: 250 },
      { id: 'aden_holy_emblem', cnt: 60 },
      { id: 'mat_halpas_heart', cnt: 12 },
      { id: 'mat_aurakia_soul', cnt: 12 }
    ],
    desc: '👑 需達 Lv.95 並獻祭【變身支配戒指】與六龍／吉爾塔斯終局聖材鑄造的唯一終極魔戒！AC-5、全六維+3、攻速+18%、異常抗性+18%、最終全傷害+14%、無視硬皮 8%、無視魔抗 10%，觸發【深淵黑焰裁決】300% 無視防禦暗黑雷焰重擊，並解鎖唯一級【異界破壞神・吉爾塔斯】變身！'
  },
  // --- Tab 3: 憑證煉化與技能箱 ---
  {
    tab: 'exchange', id: 'mat_giltas_thought', cnt: 1, tag: '憑證提煉', gold: 15000000, batchAll: true,
    req: [{ id: 'mat_rasta_token', cnt: 35 }, { id: 'mat_halpas_obsession', cnt: 15 }],
    desc: '將 35 個【拉斯塔巴德的憑證】與 15 個【闇龍的執念】凝鍊成 1 顆【吉爾塔斯的思念】。'
  },
  {
    tab: 'exchange', id: 'mat_giltas_thought', cnt: 2, tag: '舊封印昇華', gold: 20000000, batchAll: true,
    req: [{ id: 'item_giltas_seal', cnt: 1 }, { id: 'mat_rasta_token', cnt: 20 }],
    desc: '將舊版【吉爾塔斯的封印】投入深淵祭壇重鑄，直接昇華換取 2 顆【吉爾塔斯的思念】！'
  }
];

let _ludaUiTab = 'relic';
let _ludaContainerEl = null;

function _ludaTargetContainer() {
  if (_ludaContainerEl && _ludaContainerEl.isConnected !== false) return _ludaContainerEl;
  if (typeof document === 'undefined') return null;
  return document.getElementById('interaction-content') || document.getElementById('npc-interaction-content');
}

function ludaCanCraft(rec) {
  if (!rec || !DB.items[rec.id]) return { ok: false, reason: '配方無效' };
  if (rec.minLv && (player.lv || 1) < rec.minLv) return { ok: false, reason: `需角色達 Lv.${rec.minLv}` };
  if ((player.gold || 0) < (rec.gold || 0)) return { ok: false, reason: '金幣不足' };
  for (let r of _cpReq(rec)) {
    if (!cpHasItem(r.id, r.cnt, player)) return { ok: false, reason: `缺少 ${DB.items[r.id] ? DB.items[r.id].n : r.id}` };
  }
  return { ok: true };
}

function ludaCraft(idx, craftAll = false) {
  let rec = LUDA_RECIPES[idx];
  if (!rec) return false;
  let reqs = _cpReq(rec);
  let times = 1;
  if (craftAll && rec.batchAll) {
    let maxT = Infinity;
    for (let r of reqs) maxT = Math.min(maxT, Math.floor(cpCountItem(r.id) / r.cnt));
    if (rec.gold > 0) maxT = Math.min(maxT, Math.floor((player.gold || 0) / rec.gold));
    times = Math.max(0, maxT);
    if (times <= 0) { logSys('<span class="text-red-400">材料或金幣不足，無法鍛造。</span>'); return false; }
  } else {
    let chk = ludaCanCraft(rec);
    if (!chk.ok) { logSys(`<span class="text-red-400">無法鍛造【${DB.items[rec.id].n}】：${chk.reason}。</span>`); return false; }
  }
  if (rec.gold > 0) player.gold -= rec.gold * times;
  reqs.forEach(r => cpConsumeItem(r.id, r.cnt * times));
  gainItem(rec.id, (rec.cnt || 1) * times, true, true);
  logSys(`<span class="text-fuchsia-300 font-bold">🌑【盧達・拉斯塔巴德聖物坊】成功鍛造了【${DB.items[rec.id].n}】×${(rec.cnt || 1) * times}！</span>`);
  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  let box = _ludaTargetContainer();
  if (box) renderLudaCraftUI(box);
  return true;
}

function setLudaTab(tab) {
  _ludaUiTab = tab;
  let box = _ludaTargetContainer();
  if (box) renderLudaCraftUI(box);
}

function renderLudaCraftUI(container) {
  if (container) _ludaContainerEl = container;
  let target = container || _ludaTargetContainer();
  if (!target) return;
  let relic = cpGetRastaRelicBonuses(player);
  let tabBtn = (k, label) => {
    let act = _ludaUiTab === k;
    return `<button type="button" onclick="setLudaTab('${k}')" class="btn px-3 py-1.5 text-xs font-bold ${act ? 'bg-fuchsia-800 border-fuchsia-400 text-white' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'}">${label}</button>`;
  };
  let listHtml = _cpRenderRecipeCards(
    LUDA_RECIPES, _ludaUiTab, ludaCanCraft, 'ludaCraft',
    'bg-fuchsia-800 hover:bg-fuchsia-700 border-fuchsia-400 text-white',
    'bg-fuchsia-950 border-fuchsia-600/50 text-fuchsia-200'
  );
  target.innerHTML = `
    <div class="flex flex-col gap-3 p-1 text-sm">
      <div class="p-3 rounded-lg border border-fuchsia-600/50 bg-gradient-to-r from-slate-900 via-fuchsia-950/50 to-slate-900">
        <div class="font-bold text-fuchsia-200 text-base">🌑 盧達 — 沉默拉斯塔巴德聖物與吉爾塔斯魔戒坊</div>
        <div class="text-xs text-slate-300 mt-1">「完成前傳聖地試煉後，請找同廳『真．冥皇丹特斯』開啟後續故事傳送——征服【沉默的拉斯塔巴德・統治迴廊】的六大團長，踏入純 1v1【吉爾塔斯王座】擊敗滅世真身，將憑證與思念交給我鑄造神話聖物與【吉爾塔斯變身戒指】！」</div>
        <div class="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs">
          <span>當前聖物：<b class="text-amber-300">${relic.name}</b></span>
          <span>拉洞憑證：<b class="text-amber-300">${cpCountItem('mat_rasta_token')}</b></span>
          <span>吉爾塔斯思念：<b class="text-fuchsia-300">${cpCountItem('mat_giltas_thought')}</b></span>
          <span>吉爾塔斯封印：<b class="text-purple-300">${cpCountItem('item_giltas_seal')}</b></span>
          ${(typeof isClassicDeSherine === 'function' && isClassicDeSherine()) ? `<span>傳說精粹：<b class="text-amber-300">${cpCountItem('mat_grade_legend_core')}</b></span>` : `<span>遺物結晶：<b class="text-violet-300">${cpCountItem('sherine_crystal_relic')}</b></span>`}
          <span>金幣：<b class="text-amber-300">${(player.gold || 0).toLocaleString()}</b></span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        ${tabBtn('relic', '🏺 拉斯塔巴德的聖物 0～5階')}
        ${tabBtn('ring', '💍 神話：吉爾塔斯變身戒指')}
        ${tabBtn('exchange', '⚗️ 憑證提煉／技能箱')}
      </div>
      <div class="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">${listHtml}</div>
    </div>
  `;
}
