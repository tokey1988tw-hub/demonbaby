// ============================================================
// js/53-material-furnace.js — 🔥 鍛造爐火 × ♻️ 廢棄材料熔煉爐（第一波 MVP）
//   • 獨立角色能源：player.furnace = { version:1, fuel(0..100000), essence, starterGranted, keepDefault, locked }
//   • 數學閉環白名單：僅收錄「非任何配方產物、非商店販售、非兌換產出」之純葉節點材料（爐火:精粹 = 5:1）
//   • 雙重防套利：純葉節點白名單 ＋ 硬性黑名單 ＋ runItemTransaction 原子交易（失敗整筆回滾爐火／精粹／背包）
//   • 與妖魔堡血祭祭壇整合為第 2 分頁（[🩸 裝備獻祭] / [♻️ 材料熔煉]），兼顧桌機雙欄與 390×844 手機單欄
// ============================================================
'use strict';

const FURNACE_FUEL_CAP = 100000;
const FURNACE_FUEL_PER_ESSENCE = 5;

const FURNACE_TIERS_META = [
  { key: 't1',  label: 'T1 新手雜材',         essence: 1,  defaultOn: true,  color: '#cbd5e1' },
  { key: 't1p', label: 'T1+ 基礎礦與妖森原料', essence: 2,  defaultOn: true,  color: '#86efac' },
  { key: 't2',  label: 'T2 基礎寶石與自然原材', essence: 3,  defaultOn: true,  color: '#60a5fa' },
  { key: 't2p', label: 'T2+ 稀有原礦與元素石', essence: 4,  defaultOn: true,  color: '#38bdf8' },
  { key: 't2h', label: 'T2++ 品質寶石與黑米',  essence: 6,  defaultOn: false, color: '#c084fc' },
  { key: 't3',  label: 'T3 高品質寶石與地監稀材', essence: 12, defaultOn: false, color: '#fbbf24' }
];

// 🛡️ 純葉節點白名單（經 P0 全服 58 條配方掃描驗證：0 配方產物、0 商店材料、0 兌換產出）
//   每項固定 fuel = essence * 5，確保精粹產速上限完全由進度區爐火控制
const FURNACE_MELT_TABLE = Object.freeze({
  // T1 (v=1, fuel=5)
  new_item_179:           { tier: 't1',  essence: 1,  fuel: 5,  name: '皮革' },
  mat_silverore:          { tier: 't1',  essence: 1,  fuel: 5,  name: '銀礦石' },
  new_item_183:           { tier: 't1',  essence: 1,  fuel: 5,  name: '骨頭碎片' },
  new_item_212:           { tier: 't1',  essence: 1,  fuel: 5,  name: '不死族的骨頭' },
  mat_steel_chunk:        { tier: 't1',  essence: 1,  fuel: 5,  name: '鋼鐵塊' },
  // T1+ (v=2, fuel=10)
  new_item_180:           { tier: 't1p', essence: 2,  fuel: 10, name: '金屬塊' },
  new_item_163:           { tier: 't1p', essence: 2,  fuel: 10, name: '潘的鬃毛' },
  new_item_166:           { tier: 't1p', essence: 2,  fuel: 10, name: '蘑菇汁' },
  // T2 (v=3, fuel=15)
  new_item_151:           { tier: 't2',  essence: 3,  fuel: 15, name: '鑽石' },
  new_item_154:           { tier: 't2',  essence: 3,  fuel: 15, name: '綠寶石' },
  new_item_157:           { tier: 't2',  essence: 3,  fuel: 15, name: '紅寶石' },
  new_item_160:           { tier: 't2',  essence: 3,  fuel: 15, name: '藍寶石' },
  new_item_237:           { tier: 't2',  essence: 3,  fuel: 15, name: '安特的樹枝' },
  mat_chimera_snake:      { tier: 't2',  essence: 3,  fuel: 15, name: '奇美拉之皮(蛇)' },
  mat_chimera_dragon:     { tier: 't2',  essence: 3,  fuel: 15, name: '奇美拉之皮(龍)' },
  mat_chimera_goat:       { tier: 't2',  essence: 3,  fuel: 15, name: '奇美拉之皮(山羊)' },
  mat_chimera_lion:       { tier: 't2',  essence: 3,  fuel: 15, name: '奇美拉之皮(獅子)' },
  // T2+ (v=4, fuel=20)
  new_item_164:           { tier: 't2p', essence: 4,  fuel: 20, name: '粗糙的米索莉塊' },
  new_item_165:           { tier: 't2p', essence: 4,  fuel: 20, name: '元素石' },
  // T2++ (v=6, fuel=30，預設不勾)
  mat_black_mithril:      { tier: 't2h', essence: 6,  fuel: 30, name: '黑色米索莉' },
  new_item_152:           { tier: 't2h', essence: 6,  fuel: 30, name: '品質鑽石' },
  new_item_155:           { tier: 't2h', essence: 6,  fuel: 30, name: '品質綠寶石' },
  new_item_158:           { tier: 't2h', essence: 6,  fuel: 30, name: '品質紅寶石' },
  new_item_161:           { tier: 't2h', essence: 6,  fuel: 30, name: '品質藍寶石' },
  // T3 (v=12, fuel=60，預設不勾)
  new_item_153:           { tier: 't3',  essence: 12, fuel: 60, name: '高品質鑽石' },
  new_item_156:           { tier: 't3',  essence: 12, fuel: 60, name: '高品質綠寶石' },
  new_item_159:           { tier: 't3',  essence: 12, fuel: 60, name: '高品質紅寶石' },
  new_item_162:           { tier: 't3',  essence: 12, fuel: 60, name: '高品質藍寶石' },
  mat_black_powder:       { tier: 't3',  essence: 12, fuel: 60, name: '黑魔法粉' },
  new_item_194:           { tier: 't3',  essence: 12, fuel: 60, name: '阿西塔基奧的灰燼' },
  new_item_221:           { tier: 't3',  essence: 12, fuel: 60, name: '光明的鱗片' },
  new_item_mermaid_scale: { tier: 't3',  essence: 12, fuel: 60, name: '人魚之鱗' },
  mat_youkai_soul:        { tier: 't3',  essence: 12, fuel: 60, name: '封印的妖怪之魂' }
});

// 🚫 雙重保險硬性黑名單（商店貨、20倍派生品、配方產物、四龍副材、高價關鍵素材）
const FURNACE_HARD_BLACKLIST = new Set([
  // 商店材料
  'new_item_150', 'new_item_195', 'new_item_187', 'new_item_188', 'new_item_189',
  // 20 倍派生與其他配方產物
  'new_item_168', 'new_item_169', 'new_item_170', 'new_item_171', 'new_item_172',
  'new_item_173', 'new_item_174', 'new_item_175', 'new_item_176', 'new_item_177',
  'new_item_178', 'new_item_181', 'new_item_182', 'new_item_elfwing',
  'mat_silver', 'mat_silver_plate', 'mat_blackmithril_plate',
  'mat_cursed_leather_earth', 'mat_cursed_leather_water', 'mat_cursed_leather_wind', 'mat_cursed_leather_fire',
  // 四龍 20 副材（保留給第三波專屬鍛造）
  'mat_antharas_bone', 'mat_antharas_blood', 'mat_antharas_flesh', 'mat_antharas_fang', 'mat_antharas_eye',
  'mat_fafurion_bone', 'mat_fafurion_blood', 'mat_fafurion_flesh', 'mat_fafurion_fang', 'mat_fafurion_eye',
  'mat_lindvior_bone', 'mat_lindvior_blood', 'mat_lindvior_flesh', 'mat_lindvior_fang', 'mat_lindvior_eye',
  'mat_valakas_bone', 'mat_valakas_blood', 'mat_valakas_flesh', 'mat_valakas_fang', 'mat_valakas_eye',
  // 遺忘系列與稀缺高價素材
  'item_forgotten_sword', 'item_forgotten_greatsword', 'item_forgotten_xbow',
  'item_forgotten_scale', 'item_forgotten_leather', 'item_forgotten_robe', 'item_forgotten_plate',
  'mat_golem_heart', 'mat_dragon_heart', 'mat_icequeen_heart', 'new_phoenix_heart',
  'mat_halpas_heart', 'mat_aurakia_soul', 'mat_soulstone_shard',
  // 精粹兌換產出（禁止回熔）
  'new_item_232', 'new_item_145', 'new_item_146', 'new_item_147', 'new_item_148', 'new_item_149',
  'new_item_228', 'new_item_229', 'new_item_230', 'new_item_231',
  'mat_black_blood', 'sherine_crystal', 'sherine_crystal_relic', 'new_item_218', 'mat_crack_core',
  'mat_grade_hero_soul', 'mat_grade_legend_core',
  // 第三波：四龍淬鍊產物與客盧亞高階催化劑（不可熔、不可賣、不可過熱雙倍）
  'mat_dragon_essence_antharas', 'mat_dragon_essence_fafurion', 'mat_dragon_essence_lindvior', 'mat_dragon_essence_valakas',
  'item_dragonward_antharas', 'item_dragonward_fafurion', 'item_dragonward_lindvior', 'item_dragonward_valakas',
  'item_dragon_flux', 'item_catalyst_stable', 'item_catalyst_mythic'
]);

// ============================================================
// ✨ 第二波：過熱鍛造白名單（非裝備類僅開放 6 項不可熔中間板材，15% 雙倍產出）
// ============================================================
const FURNACE_OVERHEAT_MAT_ALLOW = Object.freeze({
  mat_cursed_leather_earth: { fuel: 80,  bonusChance: 0.15, name: '詛咒的皮革(地)' },
  mat_cursed_leather_water: { fuel: 80,  bonusChance: 0.15, name: '詛咒的皮革(水)' },
  mat_cursed_leather_wind:  { fuel: 80,  bonusChance: 0.15, name: '詛咒的皮革(風)' },
  mat_cursed_leather_fire:  { fuel: 80,  bonusChance: 0.15, name: '詛咒的皮革(火)' },
  mat_silver_plate:         { fuel: 150, bonusChance: 0.15, name: '銀金屬板' },
  mat_blackmithril_plate:   { fuel: 600, bonusChance: 0.15, name: '黑色米索莉金屬板' }
});

function getOverheatCraftProfile(itemId) {
  if (!itemId || typeof DB === 'undefined' || !DB || !DB.items) return null;
  let d = DB.items[itemId];
  if (!d) return null;
  // 非裝備類：僅限白名單 6 項不可熔中間板材（徹底排除寶箱／鑰匙／萬能藥／支配符／秘笈／四龍產物／可熔材料）
  if (Object.prototype.hasOwnProperty.call(FURNACE_OVERHEAT_MAT_ALLOW, itemId)) {
    let cfg = FURNACE_OVERHEAT_MAT_ALLOW[itemId];
    return { kind: 'mat', fuelPerUnit: cfg.fuel, bonusChance: cfg.bonusChance, label: '15% 雙倍產出' };
  }
  // 裝備類：限武器（非箭矢）／防具／飾品，且排除寵物白板裝與遺物
  let isEquip = (d.type === 'wpn' && !d.isArrow) || d.type === 'arm' || d.type === 'acc';
  if (!isEquip) return null;
  if (d.relic || d.relicBaseId !== undefined) return null;
  if (d.slot === 'petwpn' || d.slot === 'petarm') return null;

  // 依品階顏色分檔定價（白/綠 200、藍 600、紫/金/紅 1500）
  let fuelPerUnit = 200;
  let grade = (d.type === 'wpn' && typeof getWeaponGrade === 'function') ? getWeaponGrade(itemId) : null;
  if (grade) {
    if (grade === 'hero' || grade === 'legend' || grade === 'mythic') fuelPerUnit = 1500;
    else if (grade === 'rare') fuelPerUnit = 600;
    else fuelPerUnit = 200;
  } else {
    if (d.mythic || d.legend) fuelPerUnit = 1500;
    else if ((d.p || 0) >= 100000) fuelPerUnit = 600;
    else fuelPerUnit = 200;
  }
  return {
    kind: 'equip',
    fuelPerUnit: fuelPerUnit,
    blessRate: 0.15,
    fluxBlessRate: 0.20,
    qualityChance: 0.15,
    fluxQualityChance: 0.20,
    label: '祝福 15% ＋ 15% 初始【優良】'
  };
}

// ============================================================
// 🐉 第三波：四龍 20 副材專屬道具（9 項）＋ 客盧亞高階催化劑（2 項）
//   全數 p: 0、noJunk: true、gachaWeight: 0、列於硬性黑名單（0 賣店／0 回熔套利）
// ============================================================
(function registerFurnaceWave3Items() {
  if (typeof DB === 'undefined' || !DB || !DB.items) return;
  const defs = {
    mat_dragon_essence_antharas: {
      n: '安塔瑞斯的龍骸精粹', type: 'etc', p: 0, noUse: true, noJunk: true, gachaWeight: 0,
      c: 'text-amber-300', img: 'assets/icons/items/地龍鱗.png',
      d: '【四龍淬鍊】融合地龍安塔瑞斯之骨、血、肉、牙、眼與鍛造爐火凝煉的精粹。可用於煉製地龍守護藥水、龍焰助燃材或神話共鳴催化劑。'
    },
    mat_dragon_essence_fafurion: {
      n: '法利昂的龍骸精粹', type: 'etc', p: 0, noUse: true, noJunk: true, gachaWeight: 0,
      c: 'text-sky-300', img: 'assets/icons/items/水龍鱗.png',
      d: '【四龍淬鍊】融合水龍法利昂之骨、血、肉、牙、眼與鍛造爐火凝煉的精粹。可用於煉製水龍守護藥水、龍焰助燃材或神話共鳴催化劑。'
    },
    mat_dragon_essence_lindvior: {
      n: '林德拜爾的龍骸精粹', type: 'etc', p: 0, noUse: true, noJunk: true, gachaWeight: 0,
      c: 'text-emerald-300', img: 'assets/icons/items/光龍的精粹.png',
      d: '【四龍淬鍊】融合風龍林德拜爾之骨、血、肉、牙、眼與鍛造爐火凝煉的精粹。可用於煉製風龍守護藥水、龍焰助燃材或神話共鳴催化劑。'
    },
    mat_dragon_essence_valakas: {
      n: '巴拉卡斯的龍骸精粹', type: 'etc', p: 0, noUse: true, noJunk: true, gachaWeight: 0,
      c: 'text-rose-300', img: 'assets/icons/items/火龍鱗.png',
      d: '【四龍淬鍊】融合火龍巴拉卡斯之骨、血、肉、牙、眼與鍛造爐火凝煉的精粹。可用於煉製火龍守護藥水、龍焰助燃材或神話共鳴催化劑。'
    },
    item_dragonward_antharas: {
      n: '地龍守護藥水', type: 'pot', eff: 'dragonward', wardEle: 'earth', wardBonus: 10, wardDur: 1800,
      p: 0, noJunk: true, gachaWeight: 0, c: 'text-amber-300', img: 'assets/icons/items/翡翠藥水.png',
      d: '【四龍護佑】飲用後地屬性抗性 +10，持續 30 分鐘。四龍守護藥水同時僅能生效一種，重複飲用刷新時間。'
    },
    item_dragonward_fafurion: {
      n: '水龍守護藥水', type: 'pot', eff: 'dragonward', wardEle: 'water', wardBonus: 10, wardDur: 1800,
      p: 0, noJunk: true, gachaWeight: 0, c: 'text-sky-300', img: 'assets/icons/items/藍色藥水.png',
      d: '【四龍護佑】飲用後水屬性抗性 +10，持續 30 分鐘。四龍守護藥水同時僅能生效一種，重複飲用刷新時間。'
    },
    item_dragonward_lindvior: {
      n: '風龍守護藥水', type: 'pot', eff: 'dragonward', wardEle: 'wind', wardBonus: 10, wardDur: 1800,
      p: 0, noJunk: true, gachaWeight: 0, c: 'text-emerald-300', img: 'assets/icons/items/白色藥水.png',
      d: '【四龍護佑】飲用後風屬性抗性 +10，持續 30 分鐘。四龍守護藥水同時僅能生效一種，重複飲用刷新時間。'
    },
    item_dragonward_valakas: {
      n: '火龍守護藥水', type: 'pot', eff: 'dragonward', wardEle: 'fire', wardBonus: 10, wardDur: 1800,
      p: 0, noJunk: true, gachaWeight: 0, c: 'text-rose-300', img: 'assets/icons/items/紅色藥水.png',
      d: '【四龍護佑】飲用後火屬性抗性 +10，持續 30 分鐘。四龍守護藥水同時僅能生效一種，重複飲用刷新時間。'
    },
    item_dragon_flux: {
      n: '龍焰助燃材', type: 'etc', p: 0, noUse: true, noJunk: true, gachaWeight: 0,
      c: 'c-legend', img: 'assets/icons/items/闇龍的執念.png',
      d: '【過熱鍛造專材】匯聚四龍精粹與熾烈爐火的秘製助燃材。村莊工坊「過熱鍛造裝備」時勾選投入 1 個，祝福與初始【優良】機率再提升至 20%！'
    },
    item_catalyst_stable: {
      n: '侏儒穩定催化劑', type: 'etc', p: 0, noUse: true, noJunk: true, gachaWeight: 0,
      c: 'text-amber-300', img: 'assets/icons/items/淨化藥水.png',
      d: '【品質升階催化劑】僅限侏儒鍛造壇「完美→大師（3→4）」升階時可選投入 ×1，成功率由 25% 提升至 30%（成敗皆消耗；保底必成時自動免耗）。'
    },
    item_catalyst_mythic: {
      n: '神話共鳴催化劑', type: 'etc', p: 0, noUse: true, noJunk: true, gachaWeight: 0,
      c: 'text-fuchsia-300', img: 'assets/icons/items/冰之結晶.png',
      d: '【奇岩重鑄催化劑】僅限奇岩黑市重鑄所「T3 神話重鑄」單次重鑄時可選投入 ×1，神話詞綴機率由 22% 提升至 25%（紫 35%→32%，不動創世 3% 與保底）。'
    }
  };
  for (let id in defs) {
    if (!DB.items[id]) DB.items[id] = defs[id];
  }
})();

// 🐉 客盧亞第 3 分頁：四龍副材 9 條配方 ＋ 高階催化劑 2 條配方（共 11 條）
const DRAGON_FUEL_RECIPES = [
  // A. 四龍骸精粹（消耗四龍 20 種副材 + 500 爐火）
  {
    id: 'df_essence_antharas', cat: 'dragon', result: 'mat_dragon_essence_antharas', yield: 1, fuelCost: 500, gold: 0,
    req: [
      { id: 'mat_antharas_bone', cnt: 1 }, { id: 'mat_antharas_blood', cnt: 1 },
      { id: 'mat_antharas_flesh', cnt: 1 }, { id: 'mat_antharas_fang', cnt: 1 }, { id: 'mat_antharas_eye', cnt: 1 }
    ],
    note: '地龍五副材各 1 ＋ 爐火 500'
  },
  {
    id: 'df_essence_fafurion', cat: 'dragon', result: 'mat_dragon_essence_fafurion', yield: 1, fuelCost: 500, gold: 0,
    req: [
      { id: 'mat_fafurion_bone', cnt: 1 }, { id: 'mat_fafurion_blood', cnt: 1 },
      { id: 'mat_fafurion_flesh', cnt: 1 }, { id: 'mat_fafurion_fang', cnt: 1 }, { id: 'mat_fafurion_eye', cnt: 1 }
    ],
    note: '水龍五副材各 1 ＋ 爐火 500'
  },
  {
    id: 'df_essence_lindvior', cat: 'dragon', result: 'mat_dragon_essence_lindvior', yield: 1, fuelCost: 500, gold: 0,
    req: [
      { id: 'mat_lindvior_bone', cnt: 1 }, { id: 'mat_lindvior_blood', cnt: 1 },
      { id: 'mat_lindvior_flesh', cnt: 1 }, { id: 'mat_lindvior_fang', cnt: 1 }, { id: 'mat_lindvior_eye', cnt: 1 }
    ],
    note: '風龍五副材各 1 ＋ 爐火 500'
  },
  {
    id: 'df_essence_valakas', cat: 'dragon', result: 'mat_dragon_essence_valakas', yield: 1, fuelCost: 500, gold: 0,
    req: [
      { id: 'mat_valakas_bone', cnt: 1 }, { id: 'mat_valakas_blood', cnt: 1 },
      { id: 'mat_valakas_flesh', cnt: 1 }, { id: 'mat_valakas_fang', cnt: 1 }, { id: 'mat_valakas_eye', cnt: 1 }
    ],
    note: '火龍五副材各 1 ＋ 爐火 500'
  },
  // B. 四龍魂守護藥水（對應龍骸精粹×1 + 500 爐火）
  {
    id: 'df_ward_antharas', cat: 'ward', result: 'item_dragonward_antharas', yield: 1, fuelCost: 500, gold: 0,
    req: [{ id: 'mat_dragon_essence_antharas', cnt: 1 }],
    note: '地抗 +10（30 分鐘，四龍護佑互斥）'
  },
  {
    id: 'df_ward_fafurion', cat: 'ward', result: 'item_dragonward_fafurion', yield: 1, fuelCost: 500, gold: 0,
    req: [{ id: 'mat_dragon_essence_fafurion', cnt: 1 }],
    note: '水抗 +10（30 分鐘，四龍護佑互斥）'
  },
  {
    id: 'df_ward_lindvior', cat: 'ward', result: 'item_dragonward_lindvior', yield: 1, fuelCost: 500, gold: 0,
    req: [{ id: 'mat_dragon_essence_lindvior', cnt: 1 }],
    note: '風抗 +10（30 分鐘，四龍護佑互斥）'
  },
  {
    id: 'df_ward_valakas', cat: 'ward', result: 'item_dragonward_valakas', yield: 1, fuelCost: 500, gold: 0,
    req: [{ id: 'mat_dragon_essence_valakas', cnt: 1 }],
    note: '火抗 +10（30 分鐘，四龍護佑互斥）'
  },
  // C. 龍焰助燃材（四龍骸精粹各 1 + 3,000 爐火）
  {
    id: 'df_dragon_flux', cat: 'catalyst', result: 'item_dragon_flux', yield: 1, fuelCost: 3000, gold: 0,
    req: [
      { id: 'mat_dragon_essence_antharas', cnt: 1 }, { id: 'mat_dragon_essence_fafurion', cnt: 1 },
      { id: 'mat_dragon_essence_lindvior', cnt: 1 }, { id: 'mat_dragon_essence_valakas', cnt: 1 }
    ],
    note: '過熱鍛造裝備時額外 +5% 祝福與優良率（達 20%）'
  },
  // D. 客盧亞高階催化劑（改善機率，絕不替代必要素材、不上精粹兌換所）
  {
    id: 'df_catalyst_stable', cat: 'catalyst', result: 'item_catalyst_stable', yield: 1, fuelCost: 4000, gold: 5000000,
    req: [
      { id: 'mat_grade_hero_soul', cnt: 2 },
      { id: 'mat_blackmithril_plate', cnt: 2 }
    ],
    note: '大師品質升階（3→4）成功率 25% → 30%（成敗皆耗）'
  },
  {
    id: 'df_catalyst_mythic', cat: 'catalyst', result: 'item_catalyst_mythic', yield: 1, fuelCost: 2500, gold: 2000000,
    req: [
      { id: 'mat_grade_hero_soul', cnt: 1 },
      { anyOf: ['mat_dragon_essence_antharas', 'mat_dragon_essence_fafurion', 'mat_dragon_essence_lindvior', 'mat_dragon_essence_valakas'], cnt: 1, label: '任一龍骸精粹' }
    ],
    note: '奇岩 T3 神話重鑄單抽神話率 22% → 25%（成敗皆耗）'
  }
];

function useDragonWardPotion(item) {
  if (!item || typeof player === 'undefined' || !player || !DB || !DB.items) return false;
  let d = DB.items[item.id];
  if (!d || d.eff !== 'dragonward' || !d.wardEle) return false;
  if (!player.buffs) player.buffs = {};
  const wardKeys = ['dragonward_earth', 'dragonward_water', 'dragonward_wind', 'dragonward_fire'];
  const eleLabels = { earth: '地屬性抗性', water: '水屬性抗性', wind: '風屬性抗性', fire: '火屬性抗性' };
  const targetKey = 'dragonward_' + d.wardEle;
  const dur = Math.max(60, Math.floor(Number(d.wardDur) || 1800));
  const bonus = Math.max(1, Math.floor(Number(d.wardBonus) || 10));
  const idx = Array.isArray(player.inv)
    ? player.inv.findIndex(i => i && i.uid === item.uid && i.id === item.id)
    : -1;
  if (idx < 0) return false;
  item = player.inv[idx];
  const have = Math.floor(Number(item.cnt == null ? 1 : item.cnt));
  if (!(have >= 1)) return false;
  // 四龍護佑同時僅能存在一種；同種重複飲用刷新時間
  wardKeys.forEach(k => { player.buffs[k] = 0; });
  player.buffs[targetKey] = dur;
  item.cnt = have - 1;
  if (item.cnt <= 0) player.inv.splice(idx, 1);
  if (typeof logSys === 'function') {
    logSys(`<span class="${d.c || 'text-amber-300'} font-bold">🐉 飲用了【${d.n}】！</span>獲得 ${Math.round(dur / 60)} 分鐘 ${eleLabels[d.wardEle] || '屬性抗性'} +${bonus}（四龍護佑互斥）。`);
  }
  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  let m = (typeof document !== 'undefined') ? document.getElementById('item-modal') : null;
  if (m && !m.classList.contains('hidden') && typeof closeModal === 'function') closeModal();
  return true;
}

function _dfCountReq(q) {
  if (!q) return 0;
  if (q.anyOf && Array.isArray(q.anyOf)) {
    return q.anyOf.reduce((s, aid) => s + ((typeof invCountId === 'function') ? invCountId(aid) : ((typeof countPlayerItem === 'function') ? countPlayerItem(aid) : 0)), 0);
  }
  if (typeof invCountId === 'function') return invCountId(q.id);
  return (typeof countPlayerItem === 'function') ? countPlayerItem(q.id) : 0;
}

function executeDragonFuelCraft(idx, rawQty) {
  if (_furnaceBusy) return false;
  if (typeof runItemTransaction !== 'function' || typeof consumeMaterialById !== 'function' || typeof consumeAnyOf !== 'function') {
    if (typeof alertSysMsg === 'function') alertSysMsg('系統尚未就緒，暫時無法執行龍骸淬鍊。');
    return false;
  }
  let r = DRAGON_FUEL_RECIPES[idx];
  if (!r || !DB || !DB.items || !DB.items[r.result]) return false;
  const _nQty = rawQty === undefined ? 1 : Number(rawQty);
  if (!Number.isInteger(_nQty) || _nQty < 1) {
    if (typeof alertSysMsg === 'function') alertSysMsg('請輸入正整數數量。');
    return false;
  }
  let qty = Math.min(99, _nQty);
  let needFuel = (r.fuelCost || 0) * qty;
  let needGold = (r.gold || 0) * qty;
  if (getFurnaceFuel(player) < needFuel) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`🔥 爐火不足！需要 🔥 ${needFuel.toLocaleString()}（目前持有：🔥 ${getFurnaceFuel(player).toLocaleString()}）。`);
    return false;
  }
  if ((player.gold || 0) < needGold) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`金幣不足！需要 ${needGold.toLocaleString()} 金幣。`);
    return false;
  }
  for (let q of r.req) {
    let have = _dfCountReq(q);
    let need = q.cnt * qty;
    if (have < need) {
      let label = q.label || (DB.items[q.id] && DB.items[q.id].n) || q.id;
      if (typeof alertSysMsg === 'function') alertSysMsg(`材料不足！缺少 ${label} ×${need}（目前持有：${have}）。`);
      return false;
    }
  }

  const ownerSeed = (player && (player.enSeed || player.name || player.cls)) || '';
  _furnaceBusy = true;
  const done = () => {
    _furnaceBusy = false;
    // 🛡️ P1-7：僅在客盧亞「龍骸淬鍊」分頁仍開啟時重繪，避免非同步完成覆蓋其他 NPC 畫面
    if (typeof renderUniversalCraft === 'function' && typeof _keluyaCraftTab !== 'undefined' && _keluyaCraftTab === 'dragon_fuel') {
      let modal = document.getElementById('town-interaction-container');
      let c = document.getElementById('interaction-content');
      if (modal && !modal.classList.contains('hidden') && c && c.querySelector('[id^="df-qty-"]')) {
        let prevScroll = c.scrollTop || 0;
        renderUniversalCraft(c, 'npc_keluya');
        if (prevScroll > 0) c.scrollTop = prevScroll;
      }
    }
  };
  const _run = () => {
    let curSeed = (player && (player.enSeed || player.name || player.cls)) || '';
    if (curSeed !== ownerSeed) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('角色狀態已變更，淬鍊已取消。');
      return false;
    }
    if ((player.gold || 0) < needGold) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣不足，淬鍊已取消。');
      return false;
    }
    if (!consumeFurnaceFuel(needFuel, player)) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('爐火不足，淬鍊已取消。');
      return false;
    }
    player.gold -= needGold;
    // 🛡️ P0-4：鎖內前後差額嚴格驗料，任何材料不足或扣除異常立即整筆回滾；anyOf 優先從持有最多者扣除（P1-6）
    for (let q of r.req) {
      let need = q.cnt * qty;
      let before = _dfCountReq(q);
      if (before < need) {
        if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('材料不足，淬鍊已回滾。');
        return false;
      }
      if (q.anyOf) {
        let sortedIds = q.anyOf.slice().sort((a, b) => ((typeof invCountId === 'function' ? invCountId(b) : 0) - (typeof invCountId === 'function' ? invCountId(a) : 0)));
        consumeAnyOf(sortedIds, need, 0);
      } else {
        consumeMaterialById(q.id, need, 0);
      }
      let after = _dfCountReq(q);
      if (before - after !== need) {
        if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('材料扣除驗證失敗，淬鍊已回滾。');
        return false;
      }
    }
    let totalOut = (r.yield || 1) * qty;
    let gained = (typeof gainItem === 'function') ? gainItem(r.result, totalOut, false, true) : null;
    if (!gained) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('背包空間不足或達持有上限，淬鍊已回滾。');
      return false;
    }
    if (typeof playSfx === 'function') {
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
        try { playSfx('enchant'); } catch (e) {}
      }
    }
    if (typeof logSys === 'function') {
      logSys(`<span class="text-amber-300 font-bold">🔥【龍骸淬鍊】</span>消耗 🔥 爐火 ${needFuel.toLocaleString()}${needGold > 0 ? ` 與 ${needGold.toLocaleString()} 金幣` : ''}，成功煉製 <span class="${DB.items[r.result].c || 'text-amber-200'} font-bold">${DB.items[r.result].n} ×${totalOut}</span>！`);
    }
    if (typeof saveGame === 'function') saveGame();
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    return true;
  };
  try {
    const res = runItemTransaction('龍骸淬鍊', _run);
    if (res && typeof res.then === 'function') return res.finally(done);
    done();
    return res;
  } catch (e) { done(); throw e; }
}

function renderKeluyaDragonFuelHTML() {
  let fuel = getFurnaceFuel(player);
  let fuelPct = Math.min(100, Math.round((fuel / FURNACE_FUEL_CAP) * 100));
  let sections = [
    { key: 'dragon',   title: '🐉 四龍骸精粹（消耗四龍 20 種副材 ＋ 🔥 爐火）', color: '#fbbf24' },
    { key: 'ward',     title: '🧪 龍魂守護藥水（對應屬性抗性 +10，30 分鐘互斥）', color: '#38bdf8' },
    { key: 'catalyst', title: '✨ 龍焰助燃材與高階機率催化劑（不替代必要強化材料）', color: '#e879f9' }
  ];
  let html = `
    <div style="background:rgba(20,18,28,0.88);border:1px solid #b45309;border-radius:6px;padding:10px;margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px;">
        <span style="font-size:13px;font-weight:bold;color:#fdba74;">🔥 目前鍛造爐火：<b style="color:#fde047;">${fuel.toLocaleString()}</b> / ${FURNACE_FUEL_CAP.toLocaleString()}</span>
        <span style="font-size:11.5px;color:#94a3b8;">四龍副材專屬出口・催化劑僅改善機率不替代素材</span>
      </div>
      <div style="height:6px;background:#1f2937;border-radius:999px;overflow:hidden;border:1px solid #374151;">
        <div style="width:${fuelPct}%;height:100%;background:linear-gradient(90deg,#ea580c,#f59e0b,#fde047);"></div>
      </div>
    </div>
  `;
  sections.forEach(sec => {
    html += `<div style="font-size:13px;font-weight:bold;color:${sec.color};margin:10px 0 6px 2px;">${sec.title}</div>`;
    DRAGON_FUEL_RECIPES.forEach((r, idx) => {
      if (r.cat !== sec.key) return;
      let resItem = DB.items[r.result] || { n: r.result };
      let imgUrl = (typeof getIconUrl === 'function') ? getIconUrl(resItem) : (resItem.img || '');
      let matsOk = r.req.every(q => _dfCountReq(q) >= q.cnt);
      let fuelOk = fuel >= (r.fuelCost || 0);
      let goldOk = (player.gold || 0) >= (r.gold || 0);
      let canMake = matsOk && fuelOk && goldOk;
      let reqTags = r.req.map(q => {
        let hv = _dfCountReq(q);
        let nm = q.label || (DB.items[q.id] && DB.items[q.id].n) || q.id;
        return `<span style="color:${hv >= q.cnt ? '#86efac' : '#f87171'};font-size:11.5px;">${nm} ${hv}/${q.cnt}</span>`;
      });
      reqTags.push(`<span style="color:${fuelOk ? '#fdba74' : '#f87171'};font-size:11.5px;">🔥 爐火 ${r.fuelCost.toLocaleString()}</span>`);
      if (r.gold > 0) reqTags.push(`<span style="color:${goldOk ? '#fde047' : '#f87171'};font-size:11.5px;">💰 ${r.gold.toLocaleString()}</span>`);
      html += `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:rgba(30,41,59,0.72);border:1px solid ${canMake ? '#d97706' : '#334155'};border-radius:6px;padding:9px 10px;margin-bottom:7px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 220px;">
            <div style="width:42px;height:42px;background:#0f172a;border:1px solid #475569;border-radius:5px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <img src="${imgUrl}" onerror="this.style.display='none';" style="width:34px;height:34px;object-fit:contain;">
            </div>
            <div style="min-width:0;flex:1;">
              <div style="font-size:13.5px;font-weight:bold;" class="${resItem.c || 'text-amber-200'}">${resItem.n}</div>
              <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${r.note}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">${reqTags.join('')}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
            <input type="number" min="1" max="99" value="1" id="df-qty-${idx}" style="width:52px;height:40px;text-align:center;border-radius:5px;border:1px solid #475569;background:#0f172a;color:#fff;font-size:16px;">
            <button type="button" onclick="executeDragonFuelCraft(${idx}, document.getElementById('df-qty-${idx}') ? document.getElementById('df-qty-${idx}').value : 1)" ${canMake ? '' : 'disabled'} style="min-height:40px;padding:6px 14px;border-radius:5px;cursor:${canMake ? 'pointer' : 'not-allowed'};background:${canMake ? 'linear-gradient(135deg,#d97706,#b45309)' : '#374151'};border:1px solid ${canMake ? '#fde68a' : '#4b5563'};color:#fff;font-weight:bold;font-size:13px;">🔥 淬鍊</button>
          </div>
        </div>
      `;
    });
  });
  return html;
}

// ◆ 鍛造精粹兌換清單（已移除 99 金魔法寶石陷阱；第一版不開放遺物席琳結晶）
const FURNACE_EXCHANGE_LIST = [
  { id: 'new_item_232',    name: '邪惡蜥蜴之鱗',       cost: 100 },
  { id: 'new_item_145',    name: '阿吐巴圖騰',         cost: 150 },
  { id: 'new_item_146',    name: '那魯加圖騰',         cost: 150 },
  { id: 'new_item_147',    name: '都達瑪拉圖騰',       cost: 150 },
  { id: 'new_item_148',    name: '甘地圖騰',           cost: 150 },
  { id: 'new_item_149',    name: '羅孚圖騰',           cost: 150 },
  { id: 'new_item_228',    name: '污染的精靈水晶(水)', cost: 200 },
  { id: 'new_item_229',    name: '污染的精靈水晶(火)', cost: 200 },
  { id: 'new_item_230',    name: '污染的精靈水晶(地)', cost: 200 },
  { id: 'new_item_231',    name: '污染的精靈水晶(風)', cost: 200 },
  { id: 'mat_black_blood', name: '黑色血痕',           cost: 300 },
  { id: 'sherine_crystal', name: '席琳結晶',           cost: 500 },
  { id: 'new_item_218',    name: '神秘水晶球',         cost: 800 },
  { id: 'mat_crack_core',  name: '龜裂之核',           cost: 1500 }
];

function getFurnaceExchangeList() {
  if (typeof isClassicDeSherine === 'function' && isClassicDeSherine()) {
    return FURNACE_EXCHANGE_LIST.map(r => {
      if (r.id === 'sherine_crystal') {
        return { id: 'mat_grade_hero_soul', name: '英雄武器之魂', cost: 1000 };
      }
      return r;
    });
  }
  return FURNACE_EXCHANGE_LIST;
}

// ---------- 一、爐火存檔正規化與一次性舊檔遷移啟動包 ----------
function _furnaceStarterFuelForLv(lv) {
  lv = Math.max(1, Math.floor(Number(lv) || 1));
  if (lv >= 85) return 10000;
  if (lv >= 65) return 6000;
  if (lv >= 45) return 3000;
  return 0;
}

function ensureFurnaceState(p, opts) {
  let target = p || (typeof player !== 'undefined' ? player : null);
  if (!target || typeof target !== 'object') return null;
  opts = opts || {};
  let existed = !!(target.furnace && typeof target.furnace === 'object');
  if (!existed) {
    target.furnace = {
      version: 1,
      fuel: 0,
      essence: 0,
      starterGranted: !!opts.isNewChar,
      keepDefault: 50,
      locked: []
    };
  }
  let f = target.furnace;
  f.version = 1;
  let fin = (v, dft) => (typeof v === 'number' && Number.isFinite(v)) ? v : dft;
  f.fuel = Math.max(0, Math.min(FURNACE_FUEL_CAP, Math.floor(fin(Number(f.fuel), 0))));
  f.essence = Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(fin(Number(f.essence), 0))));
  f.keepDefault = Math.max(0, Math.min(99999, Math.floor(fin(Number(f.keepDefault), 50))));
  if (!Array.isArray(f.locked)) f.locked = [];
  else f.locked = Array.from(new Set(f.locked.filter(id => typeof id === 'string' && id.length > 0)));
  if (typeof f.starterGranted !== 'boolean') f.starterGranted = false;
  if (opts.isNewChar) f.starterGranted = true;

  // 🎁 舊存檔遷移一次性發放啟動爐火（新建角色不發，防多開刷共用倉庫）
  if (opts.allowStarterGrant && !f.starterGranted) {
    let grant = _furnaceStarterFuelForLv(target.lv);
    if (grant > 0) {
      f.fuel = Math.min(FURNACE_FUEL_CAP, f.fuel + grant);
    }
    f.starterGranted = true;
  }
  return f;
}

function getFurnaceFuel(p) {
  let f = ensureFurnaceState(p);
  return f ? f.fuel : 0;
}

function getFurnaceEssence(p) {
  let f = ensureFurnaceState(p);
  return f ? f.essence : 0;
}

function addFurnaceFuel(amount, p) {
  let f = ensureFurnaceState(p);
  if (!f) return 0;
  const _an = Number(amount);
  let add = Number.isFinite(_an) ? Math.max(0, Math.floor(_an)) : 0;
  if (add <= 0) return 0;
  let before = f.fuel;
  f.fuel = Math.min(FURNACE_FUEL_CAP, f.fuel + add);
  return f.fuel - before;
}

function consumeFurnaceFuel(amount, p) {
  let f = ensureFurnaceState(p);
  if (!f) return false;
  let need = Math.max(0, Math.floor(Number(amount) || 0));
  if (need <= 0) return true;
  if (f.fuel < need) return false;
  f.fuel -= need;
  return true;
}

// ---------- 二、擊殺與離線爐火產出（固定值，掛在單一擊殺獎勵入口）----------
function calcMobFurnaceFuel(mob) {
  if (!mob) return 0;
  if (mob.race === '建築' || mob.siegeEnemy) return 0;
  let lv = Math.max(1, Math.floor(Number(mob.lv) || 1));
  let isBoss = !!(mob.boss || mob.isBoss || mob.raidBoss);
  if (isBoss) {
    if (lv >= 85) return 250;
    if (lv >= 65) return 160;
    if (lv >= 45) return 100;
    if (lv >= 30) return 60;
    return 30;
  }
  let base = 1;
  if (lv >= 85) base = 7;
  else if (lv >= 65) base = 5;
  else if (lv >= 45) base = 3;
  else if (lv >= 30) base = 2;
  let isElite = !!(mob.elite || mob._elite || mob.isElite || (Array.isArray(mob.affixes) && mob.affixes.length > 0));
  return isElite ? (base * 3) : base;
}

function furnaceOnMobKill(mob) {
  if (typeof player === 'undefined' || !player || !player.cls) return 0;
  let gain = calcMobFurnaceFuel(mob);
  if (gain <= 0) return 0;
  return addFurnaceFuel(gain, player);
}

function furnaceOnOfflineBatch(mobPlan, bossRows, opts) {
  if (typeof player === 'undefined' || !player || !player.cls) return 0;
  opts = opts || {};
  let raw = 0;
  if (Array.isArray(mobPlan)) {
    for (let i = 0; i < mobPlan.length; i++) {
      let row = mobPlan[i];
      if (!row || !row.mob || !(row.kills > 0)) continue;
      let mObj = row.mob;
      if (!mObj.lv && mObj.id && typeof DB !== 'undefined' && DB.mobs && DB.mobs[mObj.id]) {
        mObj = Object.assign({}, DB.mobs[mObj.id], mObj);
      }
      let per = calcMobFurnaceFuel(mObj);
      if (per > 0) raw += per * Math.floor(row.kills);
    }
  }
  if (Array.isArray(bossRows)) {
    for (let i = 0; i < bossRows.length; i++) {
      let row = bossRows[i];
      let bObj = row && (row.boss || row.mob);
      let bKills = row ? Math.floor(Number(row.kills) || 0) : 0;
      if (!bObj || bKills <= 0) continue;
      if (!bObj.lv && bObj.id && typeof DB !== 'undefined' && DB.mobs && DB.mobs[bObj.id]) {
        bObj = Object.assign({}, DB.mobs[bObj.id], bObj);
      }
      let per = calcMobFurnaceFuel(Object.assign({}, bObj, { boss: true }));
      if (per > 0) raw += per * bKills;
    }
  }
  if (raw <= 0) return 0;
  // 離線結算整批取 50% 後再 floor（背景補跑 catchupFormat 維持 100%）
  let finalGain = opts.isOffline ? Math.floor(raw * 0.5) : Math.floor(raw);
  return addFurnaceFuel(finalGain, player);
}

// ---------- 三、熔煉 UI 狀態與安全運算 ----------
let _furnaceSubTab = 'melt';       // 'melt' | 'exchange'
let _furnaceExpandedTiers = {};    // tierKey -> boolean
let _furnaceTiersEnabled = { t1: true, t1p: true, t2: true, t2p: true, t2h: false, t3: false };
let _furnaceUiSeed = null;         // 切角色時自動重置 UI 暫存分級勾選
let _furnaceExchangeQty = 1;
let _furnaceExchangeMaxMode = false;
let _furnaceBusy = false;

function _syncFurnaceUiOwner() {
  let seed = (typeof player !== 'undefined' && player) ? (player.enSeed || player.name || player.cls || '') : '';
  if (_furnaceUiSeed !== null && _furnaceUiSeed !== seed) {
    _furnaceTiersEnabled = { t1: true, t1p: true, t2: true, t2p: true, t2h: false, t3: false };
    _furnaceExpandedTiers = {};
    _furnaceExchangeQty = 1;
    _furnaceExchangeMaxMode = false;
  }
  _furnaceUiSeed = seed;
}

function _furnaceTx(label, fn) {
  const done = () => {
    _furnaceBusy = false;
    if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
  };
  if (typeof runItemTransaction !== 'function') {
    if (typeof alertSysMsg === 'function') alertSysMsg('系統尚未就緒。');
    done();
    return false;
  }
  try {
    const res = runItemTransaction(label, fn);
    if (res && typeof res.then === 'function') return res.finally(done);
    done();
    return res;
  } catch (e) {
    done();
    throw e;
  }
}

function isFurnaceMeltableId(id) {
  if (!id || FURNACE_HARD_BLACKLIST.has(id)) return false;
  return Object.prototype.hasOwnProperty.call(FURNACE_MELT_TABLE, id);
}

// 統計背包內（排除已上鎖物品）每種可熔材料的總數量
function getFurnaceBagMeltableCounts() {
  let counts = Object.create(null);
  if (typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return counts;
  for (let i = 0; i < player.inv.length; i++) {
    let it = player.inv[i];
    if (!it || !it.id || it.lock) continue;
    if (!isFurnaceMeltableId(it.id)) continue;
    let c = Math.max(0, Math.floor(Number(it.cnt == null ? 1 : it.cnt) || 0));
    if (c > 0) counts[it.id] = (counts[it.id] || 0) + c;
  }
  return counts;
}

// 計算本次批次熔煉計畫（依 T1 → T3 順序，爐火不足自動做部分熔煉）
function computeFurnaceMeltPlan() {
  let f = ensureFurnaceState();
  if (!f) return { rows: [], totalItems: 0, totalEssence: 0, totalFuel: 0, fuelShortfall: false, byTier: {} };
  let lockedSet = new Set(f.locked || []);
  let keep = Math.max(0, f.keepDefault || 0);
  let bagCounts = getFurnaceBagMeltableCounts();
  let fuelLeft = f.fuel;
  let rows = [];
  let byTier = {};
  let totalItems = 0, totalEssence = 0, totalFuel = 0;
  let fuelShortfall = false;

  for (let ti = 0; ti < FURNACE_TIERS_META.length; ti++) {
    let tMeta = FURNACE_TIERS_META[ti];
    let enabled = !!_furnaceTiersEnabled[tMeta.key];
    let tierSummary = { heldKinds: 0, heldQty: 0, eligibleQty: 0, meltQty: 0, meltEssence: 0, meltFuel: 0, items: [] };
    for (let id in FURNACE_MELT_TABLE) {
      if (!Object.prototype.hasOwnProperty.call(FURNACE_MELT_TABLE, id)) continue;
      let spec = FURNACE_MELT_TABLE[id];
      if (spec.tier !== tMeta.key) continue;
      let have = bagCounts[id] || 0;
      if (have <= 0) continue;
      let isLocked = lockedSet.has(id);
      let d = (typeof DB !== 'undefined' && DB.items && DB.items[id]) || {};
      let dispName = d.n || spec.name || id;
      let eligible = (!isLocked && enabled) ? Math.max(0, have - keep) : 0;
      let actualMelt = 0;
      if (eligible > 0) {
        let maxByFuel = Math.floor(fuelLeft / spec.fuel);
        actualMelt = Math.min(eligible, maxByFuel);
        if (actualMelt < eligible) fuelShortfall = true;
        if (actualMelt > 0) {
          let eGain = actualMelt * spec.essence;
          let fCost = actualMelt * spec.fuel;
          fuelLeft -= fCost;
          totalItems += actualMelt;
          totalEssence += eGain;
          totalFuel += fCost;
          tierSummary.meltQty += actualMelt;
          tierSummary.meltEssence += eGain;
          tierSummary.meltFuel += fCost;
          rows.push({ id, name: dispName, qty: actualMelt, essence: eGain, fuel: fCost, unitEssence: spec.essence, unitFuel: spec.fuel });
        }
      }
      tierSummary.heldKinds++;
      tierSummary.heldQty += have;
      tierSummary.eligibleQty += eligible;
      tierSummary.items.push({ id, name: dispName, have, eligible, meltQty: actualMelt, locked: isLocked, essence: spec.essence, fuel: spec.fuel });
    }
    byTier[tMeta.key] = tierSummary;
  }
  return { rows, totalItems, totalEssence, totalFuel, fuelShortfall, byTier };
}

function _consumeBagItemNonLocked(itemId, qty) {
  let rem = Math.max(0, Math.floor(Number(qty) || 0));
  if (rem <= 0) return true;
  if (!player || !Array.isArray(player.inv)) return false;
  for (let i = player.inv.length - 1; i >= 0 && rem > 0; i--) {
    let it = player.inv[i];
    if (!it || it.id !== itemId || it.lock) continue;
    let cur = Math.max(0, Math.floor(Number(it.cnt == null ? 1 : it.cnt) || 0));
    if (cur <= 0) continue;
    let take = Math.min(cur, rem);
    cur -= take;
    rem -= take;
    if (cur <= 0) player.inv.splice(i, 1);
    else it.cnt = cur;
  }
  return rem === 0;
}

function executeFurnaceBatchMelt() {
  if (_furnaceBusy) return false;
  _syncFurnaceUiOwner();
  let plan = computeFurnaceMeltPlan();
  if (plan.totalItems <= 0 || plan.totalEssence <= 0) {
    if (typeof alertSysMsg === 'function') {
      let msg = plan.fuelShortfall
        ? '🔥 爐火不足！請前往進度區狩獵怪物或頭目累積爐火後再熔煉。'
        : '目前沒有符合條件的可熔煉材料（請檢查勾選分級、鎖定狀態或安全保留數量）。';
      alertSysMsg(msg);
    }
    return false;
  }
  let previewLines = plan.rows.slice(0, 8).map(r => `• ${r.name} ×${r.qty.toLocaleString()} → ◆${r.essence.toLocaleString()}（🔥${r.fuel.toLocaleString()}）`);
  if (plan.rows.length > 8) previewLines.push(`…另含 ${plan.rows.length - 8} 項材料`);
  let confirmMsg = `確定要熔煉以下 ${plan.rows.length} 種（共 ${plan.totalItems.toLocaleString()} 個）背包材料嗎？\n`
    + previewLines.join('\n')
    + `\n\n總消耗：🔥 爐火 ${plan.totalFuel.toLocaleString()}\n總獲得：◆ 鍛造精粹 +${plan.totalEssence.toLocaleString()}`
    + (plan.fuelShortfall ? '\n（註：因爐火不足，已依 T1→T3 優先順序做部分熔煉）' : '')
    + '\n\n⚠️ 此操作不可復原！';
  if (typeof confirm === 'function' && !confirm(confirmMsg)) return false;

  // 🛡️ P0-1：鎖定玩家實際確認過的清單與角色身分，禁止在非同步取鎖前因打怪掉料／增火而多熔！
  const confirmed = plan.rows.map(r => Object.assign({}, r));
  const confirmedTotals = { totalItems: plan.totalItems, totalEssence: plan.totalEssence, totalFuel: plan.totalFuel };
  const ownerSeed = (player && (player.enSeed || player.name || player.cls)) || '';

  _furnaceBusy = true;
  return _furnaceTx('廢棄材料熔煉', () => {
    let curSeed = (player && (player.enSeed || player.name || player.cls)) || '';
    let st = ensureFurnaceState(player);
    let counts = getFurnaceBagMeltableCounts();
    let lockedSet = new Set((st && st.locked) || []);
    let stale = !st || curSeed !== ownerSeed || confirmed.some(r =>
      !isFurnaceMeltableId(r.id) || lockedSet.has(r.id) || ((counts[r.id] || 0) - st.keepDefault < r.qty)
    );
    if (stale) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('背包、角色或保護設定已變更，請重新確認熔煉。');
      return false;
    }
    if (!consumeFurnaceFuel(confirmedTotals.totalFuel, player)) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('爐火不足，熔煉已取消。');
      return false;
    }
    for (let i = 0; i < confirmed.length; i++) {
      let r = confirmed[i];
      if (!_consumeBagItemNonLocked(r.id, r.qty)) {
        if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort(`扣除材料 ${r.name} 失敗，熔煉已回滾。`);
        return false;
      }
    }
    st.essence = Math.min(Number.MAX_SAFE_INTEGER, st.essence + confirmedTotals.totalEssence);

    if (typeof playSfx === 'function') {
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
        try { playSfx('enchant'); } catch (e) {}
      }
    }
    if (typeof logSys === 'function') {
      logSys(`<span class="text-amber-300 font-bold">♻️【材料熔煉爐】</span>熔煉 ${confirmed.length} 種（共 ${confirmedTotals.totalItems.toLocaleString()} 個）材料，消耗 🔥 爐火 ${confirmedTotals.totalFuel.toLocaleString()}，獲得 <span class="text-cyan-300 font-bold">◆ 鍛造精粹 +${confirmedTotals.totalEssence.toLocaleString()}</span>（現有 ◆ ${st.essence.toLocaleString()}）。`);
    }
    if (typeof saveGame === 'function') saveGame();
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    return true;
  });
}

function executeFurnaceExchange(itemId) {
  if (_furnaceBusy) return false;
  _syncFurnaceUiOwner();
  // 🛡️ 經典模式硬擋：即使直接呼叫也禁止兌換席琳結晶
  if (itemId === 'sherine_crystal' && typeof isClassicDeSherine === 'function' && isClassicDeSherine()) {
    if (typeof alertSysMsg === 'function') alertSysMsg('經典模式無法兌換席琳結晶，請改換英雄武器之魂！');
    return false;
  }
  let list = getFurnaceExchangeList();
  let rate = list.find(r => r.id === itemId);
  if (!rate) {
    if (typeof alertSysMsg === 'function') alertSysMsg('此道具不在鍛造精粹兌換清單中！');
    return false;
  }
  let haveEss = getFurnaceEssence(player);
  let qty = _furnaceExchangeMaxMode ? Math.floor(haveEss / rate.cost) : _furnaceExchangeQty;
  qty = Math.max(0, Math.min(999, Math.floor(Number(qty) || 0)));
  let totalCost = rate.cost * qty;
  if (qty <= 0 || haveEss < totalCost) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`鍛造精粹不足！需要 ◆ ${(rate.cost * Math.max(1, qty)).toLocaleString()}（目前持有：◆ ${haveEss.toLocaleString()}）。`);
    return false;
  }
  // 🛡️ P1-8：「最大」模式或大額兌換二次確認，防止手滑花光所有精粹
  if (qty > 1 && typeof confirm === 'function') {
    if (!confirm(`確定消耗 ◆ ${totalCost.toLocaleString()} 精粹，一次兌換【${rate.name}】×${qty} 嗎？`)) return false;
  }

  // 🛡️ P0-1：鎖定按下當下確認的 qty 與角色身分，交易內不再重算「最大」
  const lockedQty = qty;
  const lockedCost = totalCost;
  const ownerSeed = (player && (player.enSeed || player.name || player.cls)) || '';

  _furnaceBusy = true;
  return _furnaceTx('鍛造精粹兌換', () => {
    let curSeed = (player && (player.enSeed || player.name || player.cls)) || '';
    let f = ensureFurnaceState(player);
    if (!f || curSeed !== ownerSeed || f.essence < lockedCost) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('鍛造精粹或角色狀態已變更，兌換已取消。');
      return false;
    }
    f.essence -= lockedCost;
    let gained = (typeof gainItem === 'function') ? gainItem(rate.id, lockedQty, false, true) : null;
    if (!gained) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('背包空間不足或達持有上限，兌換已取消並退回精粹。');
      return false;
    }
    if (typeof playSfx === 'function') {
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
        try { playSfx('enchant'); } catch (e) {}
      }
    }
    if (typeof logSys === 'function') {
      logSys(`<span class="text-cyan-300 font-bold">◆【鍛造精粹兌換】</span>消耗 ◆ ${lockedCost.toLocaleString()} 精粹，兌換獲得 <span class="text-amber-300 font-bold">${rate.name} ×${lockedQty}</span>。`);
    }
    if (typeof saveGame === 'function') saveGame();
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    return true;
  });
}

// ---------- 四、UI 互動控制與雙欄／手機 390×844 渲染 ----------
function setFurnaceSubTab(tab) {
  if (tab === 'melt' || tab === 'exchange') _furnaceSubTab = tab;
  if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
}
function toggleFurnaceTierEnable(tierKey) {
  _furnaceTiersEnabled[tierKey] = !_furnaceTiersEnabled[tierKey];
  if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
}
function toggleFurnaceTierExpand(tierKey) {
  _furnaceExpandedTiers[tierKey] = !_furnaceExpandedTiers[tierKey];
  if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
}
function toggleFurnaceItemLock(itemId) {
  let f = ensureFurnaceState(player);
  if (!f || !isFurnaceMeltableId(itemId)) return;
  let idx = f.locked.indexOf(itemId);
  if (idx >= 0) f.locked.splice(idx, 1);
  else f.locked.push(itemId);
  if (typeof saveGame === 'function') saveGame();
  if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
}
function setFurnaceKeepDefault(val) {
  let f = ensureFurnaceState(player);
  if (!f) return;
  // 🛡️ P1-3：清空輸入框或無效數值不可自動歸 0（防止意外把保留量清空後全熔）
  const _kNum = Number(val);
  if (val === null || val === undefined || String(val).trim() === '' || !Number.isInteger(_kNum) || _kNum < 0) {
    if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
    return;
  }
  let n = Math.min(99999, _kNum);
  f.keepDefault = n;
  if (typeof saveGame === 'function') saveGame();
  if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
}
function setFurnaceExchangeQty(val) {
  let n = Math.max(1, Math.min(999, Math.floor(Number(val) || 1)));
  _furnaceExchangeMaxMode = false;
  _furnaceExchangeQty = n;
  if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
}
function setFurnaceExchangeMaxMode(on) {
  _furnaceExchangeMaxMode = !!on;
  if (typeof renderBloodAltarUI === 'function') renderBloodAltarUI();
}

function renderMaterialFurnaceTabHTML() {
  _syncFurnaceUiOwner();
  let f = ensureFurnaceState(player);
  let fuel = f ? f.fuel : 0;
  let ess = f ? f.essence : 0;
  let keep = f ? f.keepDefault : 50;
  let fuelPct = Math.min(100, Math.round((fuel / FURNACE_FUEL_CAP) * 100));
  let plan = computeFurnaceMeltPlan();

  let subTabBtn = (key, label) => {
    let act = _furnaceSubTab === key;
    return `<button type="button" onclick="setFurnaceSubTab('${key}')" style="flex:1;min-height:40px;padding:7px 10px;border-radius:6px;cursor:pointer;font-size:13px;font-weight:bold;border:1px solid ${act ? '#f59e0b' : '#4b5563'};background:${act ? 'linear-gradient(135deg,rgba(180,83,9,0.75),rgba(120,53,15,0.85))' : 'rgba(31,41,55,0.75)'};color:${act ? '#fef3c7' : '#cbd5e1'};">${label}</button>`;
  };

  let headerBar = `
    <div style="background:rgba(20,18,28,0.88);border:1px solid #b45309;border-radius:6px;padding:10px;margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
        <div style="font-size:13px;font-weight:bold;color:#fdba74;">🔥 鍛造爐火：<span style="color:#fde047;">${fuel.toLocaleString()}</span> / ${FURNACE_FUEL_CAP.toLocaleString()}</div>
        <div style="font-size:13px;font-weight:bold;color:#67e8f9;">◆ 鍛造精粹：<span style="color:#a5f3fc;">${ess.toLocaleString()}</span></div>
      </div>
      <div style="height:6px;background:#1f2937;border-radius:999px;overflow:hidden;border:1px solid #374151;margin-bottom:6px;">
        <div style="width:${fuelPct}%;height:100%;background:linear-gradient(90deg,#ea580c,#f59e0b,#fde047);"></div>
      </div>
      <div style="font-size:11px;color:#9ca3af;line-height:1.4;">擊殺怪物／頭目（含離線掛機）自動累積爐火；熔煉過時葉節點材料固定消耗 <b>5 爐火 ＝ 1 精粹</b>（商店品、配方產物與已鎖定／倉庫物品自動保護不熔）。</div>
    </div>
    <div style="display:flex;gap:8px;margin-bottom:10px;">
      ${subTabBtn('melt', `♻️ 批次熔煉（可熔 ${plan.totalItems.toLocaleString()}）`)}
      ${subTabBtn('exchange', `◆ 精粹兌換所（◆ ${ess.toLocaleString()}）`)}
    </div>
  `;

  if (_furnaceSubTab === 'exchange') {
    let qBtnStyle = active => `min-height:40px;padding:4px 10px;border-radius:4px;font-size:12.5px;font-weight:bold;cursor:pointer;border:1px solid ${active ? '#06b6d4' : '#4b5563'};background:${active ? 'rgba(8,145,178,0.55)' : '#1f2937'};color:${active ? '#cffafe' : '#cbd5e1'};`;
    let exCards = getFurnaceExchangeList().map(r => {
      let maxBuy = Math.min(999, Math.floor(ess / r.cost));
      let qty = _furnaceExchangeMaxMode ? maxBuy : _furnaceExchangeQty;
      let totalCost = r.cost * Math.max(1, qty);
      let canBuy = qty >= 1 && ess >= totalCost;
      let qtyTxt = _furnaceExchangeMaxMode ? (maxBuy > 0 ? ` ×${maxBuy}` : ' ×0') : (qty > 1 ? ` ×${qty}` : '');
      let costTxt = _furnaceExchangeMaxMode && maxBuy <= 0 ? `單份 ◆ ${r.cost.toLocaleString()}` : `◆ ${totalCost.toLocaleString()}`;
      return `
        <button type="button" onclick="executeFurnaceExchange('${r.id}')" ${canBuy ? '' : 'disabled'} style="min-height:54px;padding:8px 6px;border-radius:6px;cursor:${canBuy ? 'pointer' : 'not-allowed'};border:1px solid ${canBuy ? '#06b6d4' : '#374151'};background:${canBuy ? 'rgba(14,116,144,0.35)' : 'rgba(17,24,39,0.65)'};color:${canBuy ? '#cffafe' : '#64748b'};text-align:center;">
          <div style="font-size:12px;font-weight:bold;line-height:1.3;">${r.name}${qtyTxt}</div>
          <div style="font-size:11px;margin-top:3px;color:${canBuy ? '#fde68a' : '#64748b'};">${costTxt}</div>
        </button>
      `;
    }).join('');

    return `
      ${headerBar}
      <div style="background:rgba(20,18,25,0.85);border:1px solid #4b5563;border-radius:6px;padding:10px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:10px;">
          <span style="font-size:13px;font-weight:bold;color:#67e8f9;">◆ 鍛造精粹兌換（單向換取重鑄／升階材料）</span>
          <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
            <span style="font-size:11px;color:#9ca3af;">數量</span>
            <input type="number" min="1" max="999" value="${_furnaceExchangeQty}" onchange="setFurnaceExchangeQty(this.value)"
              style="width:60px;height:40px;padding:0 4px;text-align:center;border-radius:4px;border:1px solid ${_furnaceExchangeMaxMode ? '#4b5563' : '#06b6d4'};background:#111827;color:#f9fafb;font-size:16px;">
            <button type="button" onclick="setFurnaceExchangeQty(1)" style="${qBtnStyle(!_furnaceExchangeMaxMode && _furnaceExchangeQty === 1)}">×1</button>
            <button type="button" onclick="setFurnaceExchangeQty(5)" style="${qBtnStyle(!_furnaceExchangeMaxMode && _furnaceExchangeQty === 5)}">×5</button>
            <button type="button" onclick="setFurnaceExchangeQty(10)" style="${qBtnStyle(!_furnaceExchangeMaxMode && _furnaceExchangeQty === 10)}">×10</button>
            <button type="button" onclick="setFurnaceExchangeMaxMode(true)" style="${qBtnStyle(_furnaceExchangeMaxMode)}">最大</button>
          </div>
        </div>
        <div class="fn-ex-grid">${exCards}</div>
      </div>
    `;
  }

  // ♻️ 批次熔煉分頁
  let keepBtn = (v, label) => {
    let act = keep === v;
    return `<button type="button" onclick="setFurnaceKeepDefault(${v})" style="min-height:40px;padding:4px 11px;border-radius:4px;font-size:12.5px;font-weight:bold;cursor:pointer;border:1px solid ${act ? '#f59e0b' : '#4b5563'};background:${act ? 'rgba(180,83,9,0.6)' : '#1f2937'};color:${act ? '#fef3c7' : '#cbd5e1'};">${label}</button>`;
  };

  let tiersHtml = FURNACE_TIERS_META.map(tMeta => {
    let ts = plan.byTier[tMeta.key] || { heldKinds: 0, heldQty: 0, meltQty: 0, meltEssence: 0, items: [] };
    let enabled = !!_furnaceTiersEnabled[tMeta.key];
    let expanded = !!_furnaceExpandedTiers[tMeta.key];
    let itemsHtml = '';
    if (expanded) {
      if (ts.items.length === 0) {
        itemsHtml = `<div style="font-size:12px;color:#6b7280;padding:8px 10px;">目前背包中沒有此分級的可熔材料。</div>`;
      } else {
        itemsHtml = `<div style="border-top:1px solid #374151;padding:6px 8px;display:flex;flex-direction:column;gap:5px;">` + ts.items.map(it => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 7px;border-radius:4px;background:rgba(15,23,42,0.72);border:1px solid ${it.locked ? '#78350f' : '#334155'};">
            <div style="min-width:0;flex:1;">
              <div style="font-size:12.5px;color:${it.locked ? '#94a3b8' : '#f1f5f9'};font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${it.locked ? '🔒 ' : ''}${it.name} <span style="color:#9ca3af;font-weight:normal;">×${it.have.toLocaleString()}</span></div>
              <div style="font-size:11px;color:#94a3b8;">單個 ◆${it.essence}（🔥${it.fuel}）${it.meltQty > 0 ? ` ｜ <span style="color:#67e8f9;">本次熔 ${it.meltQty.toLocaleString()} → ◆${(it.meltQty * it.essence).toLocaleString()}</span>` : (it.locked ? ' ｜ 已鎖定保護' : ` ｜ 保留 ${keep} 後不熔`)}</div>
            </div>
            <button type="button" onclick="toggleFurnaceItemLock('${it.id}')" style="min-height:40px;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:12px;font-weight:bold;flex-shrink:0;border:1px solid ${it.locked ? '#f59e0b' : '#475569'};background:${it.locked ? 'rgba(120,53,15,0.7)' : '#1e293b'};color:${it.locked ? '#fde68a' : '#cbd5e1'};">${it.locked ? '🔒 已鎖定' : '🔓 鎖定'}</button>
          </div>
        `).join('') + `</div>`;
      }
    }
    return `
      <div style="background:rgba(20,18,28,0.85);border:1px solid ${enabled ? '#64748b' : '#374151'};border-radius:6px;overflow:hidden;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:8px 10px;">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;min-width:0;flex:1;min-height:40px;">
            <input type="checkbox" ${enabled ? 'checked' : ''} onchange="toggleFurnaceTierEnable('${tMeta.key}')" style="width:18px;height:18px;accent-color:#f59e0b;flex-shrink:0;">
            <div style="min-width:0;">
              <div style="font-size:13px;font-weight:bold;color:${tMeta.color};">${tMeta.label} <span style="font-size:11px;color:#9ca3af;font-weight:normal;">(◆${tMeta.essence}/個)</span></div>
              <div style="font-size:11px;color:#94a3b8;">持有 ${ts.heldKinds} 種（${ts.heldQty.toLocaleString()} 個）${ts.meltQty > 0 ? ` ｜ <span style="color:#67e8f9;font-weight:bold;">+◆${ts.meltEssence.toLocaleString()}</span>` : ''}</div>
            </div>
          </label>
          <button type="button" onclick="toggleFurnaceTierExpand('${tMeta.key}')" style="min-height:40px;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:12px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;flex-shrink:0;">${expanded ? '▾ 收合' : '▸ 明細'}</button>
        </div>
        ${itemsHtml}
      </div>
    `;
  }).join('');

  let canMelt = plan.totalItems > 0 && plan.totalEssence > 0;
  return `
    ${headerBar}
    <div style="background:rgba(20,18,28,0.85);border:1px solid #4b5563;border-radius:6px;padding:9px 10px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
      <div>
        <span style="font-size:12.5px;font-weight:bold;color:#fde68a;">🛡️ 每種材料安全保留數量：</span>
        <div style="font-size:11px;color:#9ca3af;margin-top:2px;">部分基礎材料仍可用於製作，建議保留適量或展開明細點擊 🔒 鎖定。</div>
      </div>
      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
        ${keepBtn(0, '0')}
        ${keepBtn(50, '50')}
        ${keepBtn(200, '200')}
        <input type="number" min="0" max="99999" value="${keep}" onchange="setFurnaceKeepDefault(this.value)"
          style="width:74px;height:40px;padding:0 5px;text-align:center;border-radius:4px;border:1px solid #6b7280;background:#111827;color:#f9fafb;font-size:16px;">
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">${tiersHtml}</div>

    <div style="background:rgba(15,23,42,0.95);border:1px solid ${canMelt ? '#f59e0b' : '#475569'};border-radius:6px;padding:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
      <div style="font-size:12.5px;color:#e2e8f0;line-height:1.5;">
        <div>本次可熔：<b style="color:#fde047;">${plan.totalItems.toLocaleString()}</b> 個（${plan.rows.length} 種） → 獲得 <b style="color:#67e8f9;">◆ ${plan.totalEssence.toLocaleString()} 精粹</b></div>
        <div style="font-size:11.5px;color:#94a3b8;">消耗 🔥 爐火 <b style="color:#fdba74;">${plan.totalFuel.toLocaleString()}</b>${plan.fuelShortfall ? ' <span style="color:#f87171;">（爐火不足，已依 T1→T3 優先部分熔煉）</span>' : ''}</div>
      </div>
      <button type="button" onclick="executeFurnaceBatchMelt()" ${canMelt ? '' : 'disabled'} style="min-height:44px;padding:10px 18px;border-radius:6px;cursor:${canMelt ? 'pointer' : 'not-allowed'};background:${canMelt ? 'linear-gradient(135deg,#d97706,#b45309)' : '#374151'};border:1px solid ${canMelt ? '#fde68a' : '#4b5563'};color:#fff;font-weight:bold;font-size:14px;">
        🔥 確認批次熔煉
      </button>
    </div>
  `;
}

if (typeof window !== 'undefined') {
  window.FURNACE_FUEL_CAP = FURNACE_FUEL_CAP;
  window.FURNACE_FUEL_PER_ESSENCE = FURNACE_FUEL_PER_ESSENCE;
  window.FURNACE_MELT_TABLE = FURNACE_MELT_TABLE;
  window.FURNACE_HARD_BLACKLIST = FURNACE_HARD_BLACKLIST;
  window.FURNACE_EXCHANGE_LIST = FURNACE_EXCHANGE_LIST;
  window.FURNACE_OVERHEAT_MAT_ALLOW = FURNACE_OVERHEAT_MAT_ALLOW;
  window.DRAGON_FUEL_RECIPES = DRAGON_FUEL_RECIPES;
  window.getOverheatCraftProfile = getOverheatCraftProfile;
  window.useDragonWardPotion = useDragonWardPotion;
  window.executeDragonFuelCraft = executeDragonFuelCraft;
  window.renderKeluyaDragonFuelHTML = renderKeluyaDragonFuelHTML;
  window.getFurnaceExchangeList = getFurnaceExchangeList;
  window.ensureFurnaceState = ensureFurnaceState;
  window.getFurnaceFuel = getFurnaceFuel;
  window.getFurnaceEssence = getFurnaceEssence;
  window.addFurnaceFuel = addFurnaceFuel;
  window.consumeFurnaceFuel = consumeFurnaceFuel;
  window.calcMobFurnaceFuel = calcMobFurnaceFuel;
  window.furnaceOnMobKill = furnaceOnMobKill;
  window.furnaceOnOfflineBatch = furnaceOnOfflineBatch;
  window.isFurnaceMeltableId = isFurnaceMeltableId;
  window.computeFurnaceMeltPlan = computeFurnaceMeltPlan;
  window.executeFurnaceBatchMelt = executeFurnaceBatchMelt;
  window.executeFurnaceExchange = executeFurnaceExchange;
  window.setFurnaceSubTab = setFurnaceSubTab;
  window.toggleFurnaceTierEnable = toggleFurnaceTierEnable;
  window.toggleFurnaceTierExpand = toggleFurnaceTierExpand;
  window.toggleFurnaceItemLock = toggleFurnaceItemLock;
  window.setFurnaceKeepDefault = setFurnaceKeepDefault;
  window.setFurnaceExchangeQty = setFurnaceExchangeQty;
  window.setFurnaceExchangeMaxMode = setFurnaceExchangeMaxMode;
  window.renderMaterialFurnaceTabHTML = renderMaterialFurnaceTabHTML;
}
