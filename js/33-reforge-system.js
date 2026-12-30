// ============================================================
// js/33-reforge-system.js — 💰 奇岩黑市重鑄所 2.0（神話時代詞綴系統 v4.4）
//   • 七階品階：一般(白)→罕見(綠)→稀有(藍)→英雄(紫)→傳說(金)→神話(紅)→創世(炫金)
//   • 四檔重鑄＋保底機制：新增【🌟 創世神話・太初重鑄】與 10 抽神話／創世保底
//   • 神話裝備 4 槽解放：神話裝備天生解鎖第 4 條「🌟 神話共鳴槽」（最多鎖 3 條）
//   • 詞綴品階共鳴：單件 3 條神話+ 詞綴全數 +10%；3 條創世或 4 條神話+ 全數 +20%
//   • 智慧武器定向：物理近戰／遠程射手／魔導法術／全系自由（法武不歪物理！）
//   • 全池 33 種神話時代詞綴（武器 16 / 防具 9 / 飾品 8），100% 向下相容並支援舊詞綴免費同步升級
// ============================================================
'use strict';

// 🌈 v4.4 七階品階系統（單一真相：33 本檔 UI、02 數值引擎與 10-ui-tabs.js 裝備 tooltip 共用）
const REFORGE_TIER_ORDER = ['genesis', 'mythic', 'gold', 'purple', 'blue', 'green', 'white'];
const REFORGE_TIER_META = {
  genesis: { label: '創世', badge: '【創世·炫金】', color: '#f472b6', border: '#f472b6', bg: 'rgba(131,24,67,0.38)' },
  mythic:  { label: '神話', badge: '【神話·紅】',   color: '#ef4444', border: '#ef4444', bg: 'rgba(127,29,29,0.30)' },
  gold:    { label: '傳說', badge: '【傳說·金】',   color: '#fbbf24', border: '#fbbf24', bg: 'rgba(120,53,15,0.26)' },
  purple:  { label: '英雄', badge: '【英雄·紫】',   color: '#c084fc', border: '#c084fc', bg: 'rgba(88,28,135,0.25)' },
  blue:    { label: '稀有', badge: '【稀有·藍】',   color: '#60a5fa', border: '#60a5fa', bg: 'rgba(30,58,138,0.25)' },
  green:   { label: '罕見', badge: '【罕見·綠】',   color: '#4ade80', border: '#4ade80', bg: 'rgba(20,83,45,0.22)' },
  white:   { label: '一般', badge: '【一般·白】',   color: '#e5e7eb', border: '#9ca3af', bg: 'rgba(31,41,55,0.35)' }
};

const REFORGE_TIERS = {
  tier1: {
    id: 'tier1',
    name: '初級重鑄',
    shortDesc: '新手過渡',
    color: '#e5e7eb',
    gold: 50000,
    materials: [
      { id: 'new_item_150', name: '魔法寶石', count: 5, altId: 'mat_rough_stone', altName: '原石碎片', altCount: 10 },
      { id: 'new_item_195', name: '精靈玉', count: 3 }
    ],
    probs: { white: 0.55, green: 0.34, blue: 0.09, purple: 0.02 },
    pityKey: null, pityMax: 0, pityTier: null
  },
  tier2: {
    id: 'tier2',
    name: '席琳血祭重鑄',
    shortDesc: '中期進階',
    color: '#60a5fa',
    gold: 300000,
    materials: [
      { id: 'sherine_crystal', name: '席琳結晶', count: 20 },
      { id: 'mat_black_blood', name: '黑色血痕', count: 50 }
    ],
    probs: { green: 0.40, blue: 0.38, purple: 0.19, gold: 0.03 },
    pityKey: null, pityMax: 0, pityTier: null
  },
  tier3: {
    id: 'tier3',
    name: '瘋狂席琳·神話重鑄',
    shortDesc: '10抽必出神話+',
    color: '#ef4444',
    gold: 1500000,
    materials: [
      { id: 'sherine_crystal', name: '席琳結晶', count: 50 },
      { id: 'mat_crack_core', name: '龜裂之核', count: 150 },
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 10 }
    ],
    probs: { purple: 0.35, gold: 0.40, mythic: 0.22, genesis: 0.03 },
    pityKey: 'tier3', pityMax: 10, pityTier: 'mythic'
  },
  tier4: {
    id: 'tier4',
    name: '🌟 創世神話·太初重鑄',
    shortDesc: '剔除紫下·10抽必出創世',
    color: '#f472b6',
    gold: 15000000,
    materials: [
      { id: 'sherine_crystal', name: '席琳結晶', count: 120 },
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 25 },
      { id: 'mat_black_blood', name: '黑色血痕', count: 250 }
    ],
    probs: { gold: 0.35, mythic: 0.48, genesis: 0.17 },
    pityKey: 'tier4', pityMax: 10, pityTier: 'genesis'
  }
};

const REFORGE_WEAPON_FOCUS_META = {
  melee:  { label: '⚔️ 物理近戰', desc: '只抽近戰物理＋共通詞綴（排除魔導與純遠程）', color: '#f97316' },
  ranged: { label: '🏹 遠程射手', desc: '只抽遠程物理＋共通詞綴（排除魔導與純近戰）', color: '#38bdf8' },
  magic:  { label: '🔮 魔導法術', desc: '只抽魔導法術＋共通詞綴（絕不歪出物理詞綴）', color: '#c084fc' },
  all:    { label: '🌌 全系自由', desc: '開放全部 16 種武器詞綴（適合雙修魔劍流派）', color: '#fde047' }
};

// 💎 v4.4 神話時代全詞綴池（武器 16 種／防具 9 種／飾品 8 種，全數具備 7 階數值）
const REFORGE_AFFIX_POOLS = {
  weapon: [
    // === 物理系（近戰／遠程共通與專精） ===
    {
      key: 'physDmgBonus', name: '💥 巨力狂瀾', type: 'weapon', focus: 'phys',
      white:   { val: 8,   text: '物理傷害 +8' },
      green:   { val: 16,  text: '物理傷害 +16' },
      blue:    { val: 30,  text: '物理傷害 +30' },
      purple:  { val: 65,  text: '物理傷害 +65' },
      gold:    { val: 140, text: '物理傷害 +140' },
      mythic:  { val: 280, text: '物理傷害 +280' },
      genesis: { val: 450, text: '物理傷害 +450' }
    },
    {
      key: 'physDmgPct', name: '🔥 物理終極增幅', type: 'weapon', focus: 'phys',
      white:   { val: 5,   text: '物理總傷害 +5%' },
      green:   { val: 10,  text: '物理總傷害 +10%' },
      blue:    { val: 18,  text: '物理總傷害 +18%' },
      purple:  { val: 38,  text: '物理總傷害 +38%' },
      gold:    { val: 75,  text: '物理總傷害 +75%' },
      mythic:  { val: 130, text: '物理總傷害 +130%' },
      genesis: { val: 200, text: '物理總傷害 +200%' }
    },
    {
      key: 'strScaleDmg', name: '👑 力拔山河', type: 'weapon', focus: 'melee',
      white:   { coef: 0.2,  text: '附加 [力量 × 0.2] 近戰傷害' },
      green:   { coef: 0.35, text: '附加 [力量 × 0.35] 近戰傷害' },
      blue:    { coef: 0.7,  text: '附加 [力量 × 0.7] 近戰傷害' },
      purple:  { coef: 1.3,  text: '附加 [力量 × 1.3] 近戰傷害' },
      gold:    { coef: 2.2,  text: '附加 [力量 × 2.2] 近戰傷害' },
      mythic:  { coef: 3.6,  text: '附加 [力量 × 3.6] 近戰傷害' },
      genesis: { coef: 5.2,  text: '附加 [力量 × 5.2] 近戰傷害' }
    },
    {
      key: 'dexScaleDmg', name: '🎯 極速穿心', type: 'weapon', focus: 'ranged',
      white:   { coef: 0.2,  text: '附加 [敏捷 × 0.2] 遠程傷害' },
      green:   { coef: 0.35, text: '附加 [敏捷 × 0.35] 遠程傷害' },
      blue:    { coef: 0.7,  text: '附加 [敏捷 × 0.7] 遠程傷害' },
      purple:  { coef: 1.3,  text: '附加 [敏捷 × 1.3] 遠程傷害' },
      gold:    { coef: 2.2,  text: '附加 [敏捷 × 2.2] 遠程傷害' },
      mythic:  { coef: 3.6,  text: '附加 [敏捷 × 3.6] 遠程傷害' },
      genesis: { coef: 5.2,  text: '附加 [敏捷 × 5.2] 遠程傷害' }
    },
    {
      key: 'physCritRate', name: '💀 屠戮之眼', type: 'weapon', focus: 'phys',
      white:   { val: 3,  text: '物理爆擊率 +3%' },
      green:   { val: 5,  text: '物理爆擊率 +5%' },
      blue:    { val: 8,  text: '物理爆擊率 +8%' },
      purple:  { val: 14, text: '物理爆擊率 +14%' },
      gold:    { val: 22, text: '物理爆擊率 +22%' },
      mythic:  { val: 35, text: '物理爆擊率 +35%' },
      genesis: { val: 50, text: '物理爆擊率 +50%' }
    },
    {
      key: 'physCritDmg', name: '🩸 崩天裂地', type: 'weapon', focus: 'phys',
      white:   { val: 15,  text: '物理爆擊傷害 +15%' },
      green:   { val: 30,  text: '物理爆擊傷害 +30%' },
      blue:    { val: 55,  text: '物理爆擊傷害 +55%' },
      purple:  { val: 110, text: '物理爆擊傷害 +110%' },
      gold:    { val: 200, text: '物理爆擊傷害 +200%' },
      mythic:  { val: 360, text: '物理爆擊傷害 +360%' },
      genesis: { val: 550, text: '物理爆擊傷害 +550%' }
    },
    {
      key: 'trueDmgPierce', name: '🗡️ 開天闢地', type: 'weapon', focus: 'phys',
      white:   { val: 2,  pierce: 4,  val2: 0, text: '常駐硬皮穿透 +4，命中 +2' },
      green:   { val: 3,  pierce: 7,  val2: 0, text: '常駐硬皮穿透 +7，命中 +3' },
      blue:    { val: 4,  pierce: 10, val2: 0, text: '常駐硬皮穿透 +10，命中 +4' },
      purple:  { val: 5,  pierce: 14, val2: 0, text: '常駐硬皮穿透 +14，命中 +5' },
      gold:    { val: 6,  pierce: 18, val2: 0, text: '常駐硬皮穿透 +18，命中 +6' },
      mythic:  { val: 8,  pierce: 23, val2: 3, text: '常駐硬皮穿透 +23，命中 +8，最終傷害 +3%' },
      genesis: { val: 10, pierce: 28, val2: 5, text: '常駐硬皮穿透 +28，命中 +10，最終傷害 +5%' }
    },
    {
      key: 'sunderStrike', name: '🔨 裂甲碎鋒', type: 'weapon', focus: 'phys',
      white:   { chance: 20, stacks: 1, cap: 4, icdTicks: 15, dmgPct: 2,  text: '命中 20% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +2%' },
      green:   { chance: 25, stacks: 1, cap: 4, icdTicks: 15, dmgPct: 3,  text: '命中 25% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +3%' },
      blue:    { chance: 30, stacks: 1, cap: 4, icdTicks: 13, dmgPct: 4,  text: '命中 30% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +4%' },
      purple:  { chance: 40, stacks: 1, cap: 4, icdTicks: 12, dmgPct: 5,  text: '命中 40% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +5%' },
      gold:    { chance: 50, stacks: 1, cap: 4, icdTicks: 10, dmgPct: 7,  text: '命中 50% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +7%' },
      mythic:  { chance: 60, stacks: 1, cap: 5, icdTicks: 10, dmgPct: 9,  text: '命中 60% 施加 1 層碎甲（上限擴至 5），對碎甲目標物傷 +9%' },
      genesis: { chance: 60, stacks: 2, cap: 6, icdTicks: 10, dmgPct: 12, text: '命中 60% 施加 2 層碎甲（上限擴至 6），對碎甲目標物傷 +12%' }
    },
    {
      key: 'comboRate', name: '🌪️ 狂風連斬', type: 'weapon', focus: 'phys',
      white:   { val: 4,  val2: 3,  text: '物理爆擊率 +4%，攻擊速度 +3%' },
      green:   { val: 7,  val2: 5,  text: '物理爆擊率 +7%，攻擊速度 +5%' },
      blue:    { val: 11, val2: 8,  text: '物理爆擊率 +11%，攻擊速度 +8%' },
      purple:  { val: 16, val2: 12, text: '物理爆擊率 +16%，攻擊速度 +12%' },
      gold:    { val: 22, val2: 17, text: '物理爆擊率 +22%，攻擊速度 +17%' },
      mythic:  { val: 30, val2: 24, text: '物理爆擊率 +30%，攻擊速度 +24%' },
      genesis: { val: 40, val2: 34, text: '物理爆擊率 +40%，攻擊速度 +34%' }
    },

    // === 魔導法術系（專為法師／幻術士／魔導武器打造，與物理並駕齊驅！） ===
    {
      key: 'magicDmg', name: '🔮 魔導奔流', type: 'weapon', focus: 'magic',
      white:   { val: 4,   text: '魔法傷害 +4' },
      green:   { val: 9,   text: '魔法傷害 +9' },
      blue:    { val: 18,  text: '魔法傷害 +18' },
      purple:  { val: 38,  text: '魔法傷害 +38' },
      gold:    { val: 75,  text: '魔法傷害 +75' },
      mythic:  { val: 140, text: '魔法傷害 +140' },
      genesis: { val: 240, text: '魔法傷害 +240' }
    },
    {
      key: 'magicDmgPct', name: '🌌 奧術終極增幅', type: 'weapon', focus: 'magic',
      white:   { val: 5,   text: '魔法總傷害 +5%' },
      green:   { val: 10,  text: '魔法總傷害 +10%' },
      blue:    { val: 18,  text: '魔法總傷害 +18%' },
      purple:  { val: 38,  text: '魔法總傷害 +38%' },
      gold:    { val: 75,  text: '魔法總傷害 +75%' },
      mythic:  { val: 130, text: '魔法總傷害 +130%' },
      genesis: { val: 200, text: '魔法總傷害 +200%' }
    },
    {
      key: 'intScaleMagic', name: '🧠 賢者之瞳', type: 'weapon', focus: 'magic',
      white:   { coef: 0.3, val2: 1,  text: '附加 [智力 × 0.3] 魔傷，SP +1' },
      green:   { coef: 0.6, val2: 2,  text: '附加 [智力 × 0.6] 魔傷，SP +2' },
      blue:    { coef: 1.0, val2: 3,  text: '附加 [智力 × 1.0] 魔傷，SP +3' },
      purple:  { coef: 1.8, val2: 5,  text: '附加 [智力 × 1.8] 魔傷，SP +5' },
      gold:    { coef: 3.0, val2: 9,  text: '附加 [智力 × 3.0] 魔傷，SP +9' },
      mythic:  { coef: 4.8, val2: 15, text: '附加 [智力 × 4.8] 魔傷，SP +15' },
      genesis: { coef: 7.0, val2: 24, text: '附加 [智力 × 7.0] 魔傷，SP +24' }
    },
    {
      key: 'magicCritRate', name: '⚡ 秘法爆裂', type: 'weapon', focus: 'magic',
      white:   { val: 3,  text: '魔法爆擊率 +3%' },
      green:   { val: 5,  text: '魔法爆擊率 +5%' },
      blue:    { val: 8,  text: '魔法爆擊率 +8%' },
      purple:  { val: 14, text: '魔法爆擊率 +14%' },
      gold:    { val: 22, text: '魔法爆擊率 +22%' },
      mythic:  { val: 35, text: '魔法爆擊率 +35%' },
      genesis: { val: 50, text: '魔法爆擊率 +50%' }
    },
    {
      key: 'magicCritDmg', name: '☄️ 星隕審判', type: 'weapon', focus: 'magic',
      white:   { val: 15,  text: '魔法爆擊傷害 +15%' },
      green:   { val: 30,  text: '魔法爆擊傷害 +30%' },
      blue:    { val: 55,  text: '魔法爆擊傷害 +55%' },
      purple:  { val: 110, text: '魔法爆擊傷害 +110%' },
      gold:    { val: 200, text: '魔法爆擊傷害 +200%' },
      mythic:  { val: 360, text: '魔法爆擊傷害 +360%' },
      genesis: { val: 550, text: '魔法爆擊傷害 +550%' }
    },
    {
      key: 'magicPierce', name: '💠 虛空破魔', type: 'weapon', focus: 'magic',
      white:   { val: 3,  pierce: 4,  text: '無視魔抗 +4%，魔法命中 +3' },
      green:   { val: 6,  pierce: 8,  text: '無視魔抗 +8%，魔法命中 +6' },
      blue:    { val: 10, pierce: 14, text: '無視魔抗 +14%，魔法命中 +10' },
      purple:  { val: 18, pierce: 22, text: '無視魔抗 +22%，魔法命中 +18' },
      gold:    { val: 30, pierce: 32, text: '無視魔抗 +32%，魔法命中 +30' },
      mythic:  { val: 45, pierce: 45, text: '無視魔抗 +45%，魔法命中 +45' },
      genesis: { val: 65, pierce: 60, text: '無視魔抗 +60%，魔法命中 +65' }
    },

    // === 全職業共通神話詞綴 ===
    {
      key: 'bossSlayer', name: '👑 弒神威壓', type: 'weapon', focus: 'all',
      white:   { val: 4,  text: '對頭目最終傷害 +4%' },
      green:   { val: 8,  text: '對頭目最終傷害 +8%' },
      blue:    { val: 14, text: '對頭目最終傷害 +14%' },
      purple:  { val: 22, text: '對頭目最終傷害 +22%' },
      gold:    { val: 35, text: '對頭目最終傷害 +35%' },
      mythic:  { val: 55, text: '對頭目最終傷害 +55%' },
      genesis: { val: 85, text: '對頭目最終傷害 +85%' }
    },
    {
      key: 'vampPct', name: '🩸 嗜血獠牙', type: 'weapon', focus: 'all',
      white:   { val: 0.5, text: '物理／魔法命中吸血 +0.5%' },
      green:   { val: 1.0, text: '物理／魔法命中吸血 +1.0%' },
      blue:    { val: 1.8, text: '物理／魔法命中吸血 +1.8%' },
      purple:  { val: 3.0, text: '物理／魔法命中吸血 +3.0%' },
      gold:    { val: 4.5, text: '物理／魔法命中吸血 +4.5%' },
      mythic:  { val: 6.5, text: '物理／魔法命中吸血 +6.5%' },
      genesis: { val: 9.0, text: '物理／魔法命中吸血 +9.0%' }
    }
  ],

  armor: [
    {
      key: 'dr', name: '🛡️ 銅牆鐵壁', type: 'armor',
      white:   { val: 2,  text: '傷害減免 DR +2' },
      green:   { val: 4,  text: '傷害減免 DR +4' },
      blue:    { val: 7,  text: '傷害減免 DR +7' },
      purple:  { val: 12, text: '傷害減免 DR +12' },
      gold:    { val: 20, text: '傷害減免 DR +20' },
      mythic:  { val: 32, text: '傷害減免 DR +32' },
      genesis: { val: 50, text: '傷害減免 DR +50' }
    },
    {
      key: 'ac', name: '🏰 堅韌守護', type: 'armor',
      white:   { val: 2,  text: '防禦力 AC -2' },
      green:   { val: 4,  text: '防禦力 AC -4' },
      blue:    { val: 7,  text: '防禦力 AC -7' },
      purple:  { val: 11, text: '防禦力 AC -11' },
      gold:    { val: 16, text: '防禦力 AC -16' },
      mythic:  { val: 25, text: '防禦力 AC -25' },
      genesis: { val: 38, text: '防禦力 AC -38' }
    },
    {
      key: 'drPct', name: '💠 神聖壁壘', type: 'armor',
      white:   { val: 1,  text: '最終承受傷害減少 +1%' },
      green:   { val: 2,  text: '最終承受傷害減少 +2%' },
      blue:    { val: 3,  text: '最終承受傷害減少 +3%' },
      purple:  { val: 5,  text: '最終承受傷害減少 +5%' },
      gold:    { val: 7,  text: '最終承受傷害減少 +7%' },
      mythic:  { val: 10, text: '最終承受傷害減少 +10%' },
      genesis: { val: 15, text: '最終承受傷害減少 +15%' }
    },
    {
      key: 'magicDr', name: '✨ 抗魔結界', type: 'armor',
      white:   { val: 3,  val2: 4,   text: '魔防 MR +4，無屬性魔傷減免 +3%' },
      green:   { val: 5,  val2: 8,   text: '魔防 MR +8，無屬性魔傷減免 +5%' },
      blue:    { val: 8,  val2: 15,  text: '魔防 MR +15，無屬性魔傷減免 +8%' },
      purple:  { val: 12, val2: 25,  text: '魔防 MR +25，無屬性魔傷減免 +12%' },
      gold:    { val: 18, val2: 40,  text: '魔防 MR +40，無屬性魔傷減免 +18%' },
      mythic:  { val: 26, val2: 65,  text: '魔防 MR +65，無屬性魔傷減免 +26%' },
      genesis: { val: 36, val2: 100, text: '魔防 MR +100，無屬性魔傷減免 +36%' }
    },
    {
      key: 'allElemRes', name: '🌈 元素庇護', type: 'armor',
      white:   { val: 3,  text: '地／水／火／風四屬性抗性全 +3' },
      green:   { val: 6,  text: '地／水／火／風四屬性抗性全 +6' },
      blue:    { val: 11, text: '地／水／火／風四屬性抗性全 +11' },
      purple:  { val: 18, text: '地／水／火／風四屬性抗性全 +18' },
      gold:    { val: 28, text: '地／水／火／風四屬性抗性全 +28' },
      mythic:  { val: 42, text: '地／水／火／風四屬性抗性全 +42' },
      genesis: { val: 60, text: '地／水／火／風四屬性抗性全 +60' }
    },
    {
      key: 'er', name: '💨 幻影迷蹤', type: 'armor',
      white:   { val: 2,  text: '閃避率 ER +2%' },
      green:   { val: 4,  text: '閃避率 ER +4%' },
      blue:    { val: 7,  text: '閃避率 ER +7%' },
      purple:  { val: 11, text: '閃避率 ER +11%' },
      gold:    { val: 16, text: '閃避率 ER +16%' },
      mythic:  { val: 24, text: '閃避率 ER +24%' },
      genesis: { val: 35, text: '閃避率 ER +35%' }
    },
    {
      key: 'mhp', name: '💖 氣血蓬勃', type: 'armor',
      white:   { val: 100,  text: '最大生命 HP +100' },
      green:   { val: 220,  text: '最大生命 HP +220' },
      blue:    { val: 450,  text: '最大生命 HP +450' },
      purple:  { val: 900,  text: '最大生命 HP +900' },
      gold:    { val: 1800, text: '最大生命 HP +1,800' },
      mythic:  { val: 3500, text: '最大生命 HP +3,500' },
      genesis: { val: 6000, text: '最大生命 HP +6,000' }
    },
    {
      key: 'stunResist', name: '🗿 磐石意志', type: 'armor',
      white:   { val: 3,  text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+3%' },
      green:   { val: 6,  text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+6%' },
      blue:    { val: 10, text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+10%' },
      purple:  { val: 16, text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+16%' },
      gold:    { val: 24, text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+24%' },
      mythic:  { val: 35, text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+35%' },
      genesis: { val: 50, text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+50%' }
    },
    {
      key: 'hasteFlow', name: '⚡ 神速律動', type: 'armor',
      white:   { val: 2,  val2: 1,  text: '攻擊速度 +2%，移動速度 +1%' },
      green:   { val: 4,  val2: 2,  text: '攻擊速度 +4%，移動速度 +2%' },
      blue:    { val: 7,  val2: 3,  text: '攻擊速度 +7%，移動速度 +3%' },
      purple:  { val: 11, val2: 5,  text: '攻擊速度 +11%，移動速度 +5%' },
      gold:    { val: 16, val2: 7,  text: '攻擊速度 +16%，移動速度 +7%' },
      mythic:  { val: 24, val2: 10, text: '攻擊速度 +24%，移動速度 +10%' },
      genesis: { val: 35, val2: 15, text: '攻擊速度 +35%，移動速度 +15%' }
    }
  ],

  accessory: [
    {
      key: 'bossSlayerAcc', name: '👑 霸主制裁', type: 'accessory',
      white:   { val: 3,  text: '對頭目最終傷害 +3%' },
      green:   { val: 6,  text: '對頭目最終傷害 +6%' },
      blue:    { val: 10, text: '對頭目最終傷害 +10%' },
      purple:  { val: 16, text: '對頭目最終傷害 +16%' },
      gold:    { val: 25, text: '對頭目最終傷害 +25%' },
      mythic:  { val: 38, text: '對頭目最終傷害 +38%' },
      genesis: { val: 55, text: '對頭目最終傷害 +55%' }
    },
    {
      key: 'allDmgPct', name: '🔥 神話全能增幅', type: 'accessory',
      white:   { val: 2,  text: '物理與魔法最終傷害 +2%' },
      green:   { val: 4,  text: '物理與魔法最終傷害 +4%' },
      blue:    { val: 8,  text: '物理與魔法最終傷害 +8%' },
      purple:  { val: 14, text: '物理與魔法最終傷害 +14%' },
      gold:    { val: 22, text: '物理與魔法最終傷害 +22%' },
      mythic:  { val: 34, text: '物理與魔法最終傷害 +34%' },
      genesis: { val: 50, text: '物理與魔法最終傷害 +50%' }
    },
    {
      key: 'dualCrit', name: '💎 雙極爆擊', type: 'accessory',
      white:   { val: 2,  val2: 10,  text: '物／魔爆擊率 +2%，物／魔爆傷 +10%' },
      green:   { val: 4,  val2: 20,  text: '物／魔爆擊率 +4%，物／魔爆傷 +20%' },
      blue:    { val: 6,  val2: 35,  text: '物／魔爆擊率 +6%，物／魔爆傷 +35%' },
      purple:  { val: 10, val2: 60,  text: '物／魔爆擊率 +10%，物／魔爆傷 +60%' },
      gold:    { val: 15, val2: 100, text: '物／魔爆擊率 +15%，物／魔爆傷 +100%' },
      mythic:  { val: 22, val2: 160, text: '物／魔爆擊率 +22%，物／魔爆傷 +160%' },
      genesis: { val: 32, val2: 250, text: '物／魔爆擊率 +32%，物／魔爆傷 +250%' }
    },
    {
      key: 'allStats', name: '🌟 全能神啟', type: 'accessory',
      white:   { val: 1,  text: '全六維屬性 +1' },
      green:   { val: 2,  text: '全六維屬性 +2' },
      blue:    { val: 4,  text: '全六維屬性 +4' },
      purple:  { val: 7,  text: '全六維屬性 +7' },
      gold:    { val: 11, text: '全六維屬性 +11' },
      mythic:  { val: 18, text: '全六維屬性 +18' },
      genesis: { val: 28, text: '全六維屬性 +28' }
    },
    {
      key: 'mpFlow', name: '💧 魔源湧動', type: 'accessory',
      white:   { val: 60,   val2: 4,   val3: 0,  text: '最大 MP +60，自然回魔 +4' },
      green:   { val: 140,  val2: 8,   val3: 0,  text: '最大 MP +140，自然回魔 +8' },
      blue:    { val: 280,  val2: 15,  val3: 0,  text: '最大 MP +280，自然回魔 +15' },
      purple:  { val: 550,  val2: 26,  val3: 4,  text: '最大 MP +550，自然回魔 +26，技能耗魔 -4%' },
      gold:    { val: 1100, val2: 42,  val3: 7,  text: '最大 MP +1,100，自然回魔 +42，技能耗魔 -7%' },
      mythic:  { val: 2000, val2: 65,  val3: 11, text: '最大 MP +2,000，自然回魔 +65，技能耗魔 -11%' },
      genesis: { val: 3500, val2: 100, val3: 18, text: '最大 MP +3,500，自然回魔 +100，技能耗魔 -18%' }
    },
    {
      key: 'goldDrop', name: '💰 黃金律法', type: 'accessory',
      white:   { val: 10,  text: '金幣掉落 +10%' },
      green:   { val: 20,  text: '金幣掉落 +20%' },
      blue:    { val: 35,  text: '金幣掉落 +35%' },
      purple:  { val: 55,  text: '金幣掉落 +55%' },
      gold:    { val: 80,  text: '金幣掉落 +80%' },
      mythic:  { val: 120, text: '金幣掉落 +120%' },
      genesis: { val: 180, text: '金幣掉落 +180%' }
    },
    {
      key: 'expGain', name: '📜 天道眷顧', type: 'accessory',
      white:   { val: 5,  text: '經驗值獲得 +5%' },
      green:   { val: 10, text: '經驗值獲得 +10%' },
      blue:    { val: 18, text: '經驗值獲得 +18%' },
      purple:  { val: 28, text: '經驗值獲得 +28%' },
      gold:    { val: 40, text: '經驗值獲得 +40%' },
      mythic:  { val: 60, text: '經驗值獲得 +60%' },
      genesis: { val: 90, text: '經驗值獲得 +90%' }
    },
    {
      key: 'dropRate', name: '🍀 尋寶秘術', type: 'accessory',
      white:   { val: 5,   text: '掉寶率提升 +5%' },
      green:   { val: 10,  text: '掉寶率提升 +10%' },
      blue:    { val: 18,  text: '掉寶率提升 +18%' },
      purple:  { val: 30,  text: '掉寶率提升 +30%' },
      gold:    { val: 45,  text: '掉寶率提升 +45%' },
      mythic:  { val: 70,  text: '掉寶率提升 +70%' },
      genesis: { val: 110, text: '掉寶率提升 +110%' }
    }
  ]
};

let _reforgeSelectedUid = null;
let _reforgeSelectedTier = 'tier3';
let _reforgePreferredTier = 'tier3';
let _reforgeLockedIndices = {};
let _reforgeWeaponFocus = null;     // 'melee' | 'ranged' | 'magic' | 'all' | null(auto)
let _reforgeShowCodex = false;      // 📖 詞綴圖鑑折疊切換
const REFORGE_CATALYST_ITEM_ID = 'item_catalyst_mythic';   // 🧪 第三波：神話共鳴催化劑（僅限 T3 單次重鑄，神話 22%→25% / 紫 35%→32%）
let _reforgeUseCatalyst = false;

function toggleReforgeCatalyst(checked) {
  _reforgeUseCatalyst = !!checked;
  renderReforgeMasterUI();
}

// 🌟 v4.4 神話裝備解鎖第 4 槽；⚔️ v5.1 非遺物武器依天堂R 階級限制槽數（白1/綠2/藍紫金3/紅4；遺物與防具飾品維持原規則）
function getReforgeMaxSlots(item) {
  if (!item) return 3;
  if (typeof getWeaponGradeReforgeMaxSlots === 'function') {
    let gradeCap = getWeaponGradeReforgeMaxSlots(item);
    if (gradeCap !== null && gradeCap !== undefined) return gradeCap;
  }
  let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
  return d.mythic ? 4 : 3;
}

// 🛡️ 方案 A：非遺物武器依階級限制重鑄檔位上限（白/綠=T2、藍=T3、紫/金/紅與遺物/防具/飾品=T4；既有詞綴保留不倒扣）
const _REFORGE_TIER_NUM = { tier1: 1, tier2: 2, tier3: 3, tier4: 4 };
function _reforgeTierNumber(tierKey) {
  return Object.prototype.hasOwnProperty.call(_REFORGE_TIER_NUM, tierKey) ? _REFORGE_TIER_NUM[tierKey] : 4;
}
function getReforgeMaxTier(item) {
  if (!item) return 4;
  if (typeof getWeaponGradeMaxReforgeTier === 'function') {
    let cap = Number(getWeaponGradeMaxReforgeTier(item));
    if (Number.isFinite(cap) && cap >= 1 && cap <= 4) return Math.floor(cap);
  }
  return 4;
}
function isReforgeTierAllowedForItem(item, tierKey) {
  return _reforgeTierNumber(tierKey) <= getReforgeMaxTier(item);
}
function _reforgeTierRequiredGradeLabel(tierKey) {
  let num = _reforgeTierNumber(tierKey);
  if (num >= 4) return '【英雄・紫】以上武器';
  if (num === 3) return '【稀有・藍】以上武器';
  return '';
}
function _reforgeTierBlockedReason(item, tierKey) {
  let maxTier = getReforgeMaxTier(item);
  let maxCfg = REFORGE_TIERS['tier' + maxTier] || REFORGE_TIERS.tier2;
  let gm = (typeof getWeaponGradeMeta === 'function') ? getWeaponGradeMeta(item) : null;
  let reqLabel = _reforgeTierRequiredGradeLabel(tierKey);
  let gradeTxt = gm ? gm.badge : '此武器';
  return `此 ${gradeTxt} 最高僅開放至【${_reforgeTierDisplayName(maxCfg)}】（T${maxTier}）！${reqLabel ? `改用 ${reqLabel} 即可解鎖此重鑄檔位（防具／飾品／遺物皆全開放，既有詞綴與 +15 強化上限不受影響）。` : ''}`;
}
function _clampSelectedReforgeTierForItem(item) {
  if (!item) return;
  let maxTier = getReforgeMaxTier(item);
  let targetNum = Math.min(_reforgeTierNumber(_reforgePreferredTier), maxTier);
  let nextKey = 'tier' + targetNum;
  if (REFORGE_TIERS[nextKey]) _reforgeSelectedTier = nextKey;
}

// 🔥 v4.4 詞綴品階共鳴判定（單一真相：02 數值引擎、33 重鑄 UI、10 說明欄共用）
function getReforgeResonance(affixes) {
  if (!Array.isArray(affixes) || affixes.length < 3) return { level: 0, bonusPct: 0, label: '', color: '' };
  let mythicPlus = 0, genesisCnt = 0;
  for (let i = 0; i < affixes.length; i++) {
    let a = affixes[i];
    if (!a || !a.tier) continue;
    if (a.tier === 'genesis') { genesisCnt++; mythicPlus++; }
    else if (a.tier === 'mythic') { mythicPlus++; }
  }
  if (genesisCnt >= 3 || mythicPlus >= 4) {
    return { level: 2, bonusPct: 20, label: '🌈 創世共鳴（本裝全詞綴效用 +20%）', color: '#f472b6' };
  }
  if (mythicPlus >= 3) {
    return { level: 1, bonusPct: 10, label: '🔥 神話共鳴（本裝全詞綴效用 +10%）', color: '#f87171' };
  }
  return { level: 0, bonusPct: 0, label: '', color: '' };
}

// 🧭 v4.4 智慧武器定向偵測（依武器屬性自動選魔導／遠程／近戰）
function _detectDefaultWeaponFocus(item) {
  if (!item) return 'melee';
  let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
  if (d.isWand || d.qigu || d.isStaff || (d.mdmg > 0 && !(d.dmgBonus > 0)) || (d.req && /^(mage|illusion|,)+$/.test(String(d.req))) || /魔杖|手杖|法杖|奇古獸|誓約|厄運|絕望/.test(d.n || '')) {
    return 'magic';
  }
  if (d.isBow || d.ranged || d.isGauntlet) return 'ranged';
  return 'melee';
}

function _getActiveWeaponFocus(item) {
  if (_reforgeWeaponFocus && REFORGE_WEAPON_FOCUS_META[_reforgeWeaponFocus]) return _reforgeWeaponFocus;
  return _detectDefaultWeaponFocus(item);
}

function _getFilteredAffixPool(itemType, item) {
  let pool = REFORGE_AFFIX_POOLS[itemType] || [];
  if (itemType !== 'weapon') return pool;
  let focus = _getActiveWeaponFocus(item);
  if (focus === 'all') return pool;
  return pool.filter(p => {
    if (p.focus === 'all') return true;
    if (focus === 'magic') return p.focus === 'magic';
    if (focus === 'ranged') return p.focus === 'ranged' || p.focus === 'phys';
    return p.focus === 'melee' || p.focus === 'phys';
  });
}

// 🔒 詞綴鎖定消耗倍率：鎖 1 條 ×2、鎖 2 條 ×4、神話 4 槽鎖 3 條 ×8（1 槽白武上限 0 條）
function _reforgeLockMultiplier(item) {
  let maxLocks = Math.max(0, getReforgeMaxSlots(item || getReforgeTargetItem()) - 1);
  let numLocks = Math.min(maxLocks, Object.keys(_reforgeLockedIndices).filter(k => _reforgeLockedIndices[k]).length);
  return Math.pow(2, numLocks);
}

function getReforgeTargetItem() {
  if (!_reforgeSelectedUid || typeof player === 'undefined' || !player) return null;
  if (player.eq) {
    for (let k in player.eq) {
      let item = player.eq[k];
      if (item && (item.uid === _reforgeSelectedUid || item.id === _reforgeSelectedUid)) return item;
    }
  }
  return null;
}

const REFORGE_EXCLUDED_SLOTS = {
  doll: 1, eye: 1, totem: 1, petarm: 1, petwpn: 1,
  rem_blood: 1, rem_bone: 1, rem_claw: 1, rem_eye: 1, rem_fang: 1, rem_flesh: 1, rem_heart: 1, rem_scale: 1
};
function getItemReforgeType(item) {
  if (!item) return null;
  if ((item.cnt || 1) > 1) return null;
  let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
  if (d.isArrow) return null;
  if (d.slot && REFORGE_EXCLUDED_SLOTS[d.slot]) return null;
  if (d.type === 'wpn') return 'weapon';
  if (d.type === 'arm') return 'armor';
  if (d.type === 'acc') return 'accessory';
  return null;
}

// ⬆️ v4.4 舊存檔詞綴查表與免費同步強化（把 v3.8 舊版詞綴免費升級至神話時代同品階數值！）
function _findAffixDefByKey(key) {
  for (let cat of ['weapon', 'armor', 'accessory']) {
    let found = (REFORGE_AFFIX_POOLS[cat] || []).find(a => a.key === key);
    if (found) return found;
  }
  return null;
}

function _isAffixLegacyOutdated(aff) {
  if (!aff || !aff.key || !aff.tier) return false;
  let def = _findAffixDefByKey(aff.key);
  if (!def) return false;
  let td = def[aff.tier];
  if (!td) return false;
  if ((td.val || 0) > (aff.val || 0)) return true;
  if ((td.val2 || 0) > (aff.val2 || 0)) return true;
  if ((td.val3 || 0) > (aff.val3 || 0)) return true;
  if ((td.coef || 0) > (aff.coef || 0)) return true;
  if ((td.pierce || 0) > (aff.pierce || 0)) return true;
  if (td.text && aff.text !== td.text) return true;
  return false;
}

function countLegacyReforgeItems() {
  if (typeof player === 'undefined' || !player || !player.eq) return 0;
  let cnt = 0;
  for (let k in player.eq) {
    let it = player.eq[k];
    if (!it || !Array.isArray(it.reforgeAffixes)) continue;
    if (it.reforgeAffixes.some(_isAffixLegacyOutdated)) cnt++;
  }
  return cnt;
}

function upgradeLegacyReforgeAffixes() {
  if (typeof player === 'undefined' || !player || !player.eq) return 0;
  let upgradedItems = 0, upgradedAffs = 0;
  for (let k in player.eq) {
    let it = player.eq[k];
    if (!it || !Array.isArray(it.reforgeAffixes)) continue;
    let touched = false;
    it.reforgeAffixes.forEach(aff => {
      if (!_isAffixLegacyOutdated(aff)) return;
      let def = _findAffixDefByKey(aff.key);
      let td = def && def[aff.tier];
      if (!td) return;
      aff.name = def.name;
      aff.val = td.val || 0;
      aff.val2 = td.val2 || 0;
      aff.val3 = td.val3 || 0;
      aff.coef = td.coef || 0;
      aff.pierce = td.pierce || 0;
      aff.text = td.text;
      touched = true;
      upgradedAffs++;
    });
    if (touched) upgradedItems++;
  }
  if (upgradedItems > 0) {
    try { if (typeof playSfx === 'function') playSfx('enchant'); } catch (e) {}
    if (typeof logSys === 'function') {
      logSys(`<span class="text-amber-300 font-bold">⬆️【神話重鑄同步】</span>已免費將身上 <b>${upgradedItems}</b> 件裝備共 <b>${upgradedAffs}</b> 條舊版詞綴升級為神話時代數值！`);
    }
    if (typeof calcStats === 'function') calcStats();
    if (typeof updateUI === 'function') updateUI();
    if (typeof saveGame === 'function') saveGame();
    renderReforgeMasterUI();
  }
  return upgradedItems;
}

// 💰 材料讀取/扣除（背包優先、不足自動查倉庫，鎖定物品不列入）
function countPlayerItem(itemId, altId) {
  let count = 0;
  if (player && player.inv) {
    player.inv.forEach(i => {
      if (!i || i.lock) return;
      if (i.id === itemId || (altId && i.id === altId)) count += (Number(i.cnt) || 1);
    });
  }
  if (typeof whCountId === 'function') {
    count += whCountId(itemId);
    if (altId) count += whCountId(altId);
  }
  return count;
}

function consumePlayerItem(itemId, count, altId) {
  if (!player || !Number.isFinite(count) || count <= 0) return false;
  let remaining = count;
  function consumeFromInv(id) {
    if (remaining <= 0 || !player.inv) return;
    let stacks = player.inv.filter(i => i && i.id === id && !i.lock);
    stacks.sort((a, b) => (((a.en || 0) * 100) + (a.anc ? 10 : 0) + (a.bless ? 10 : 0) + (a.attr ? 10 : 0) + (a.seteff ? 50 : 0)) - (((b.en || 0) * 100) + (b.anc ? 10 : 0) + (b.bless ? 10 : 0) + (b.attr ? 10 : 0) + (b.seteff ? 50 : 0)));
    let gone = new Set();
    for (let st of stacks) {
      if (remaining <= 0) break;
      let c = (st.cnt == null) ? 1 : Number(st.cnt);
      if (!Number.isFinite(c) || c <= 0) continue;
      let d = Math.min(c, remaining);
      st.cnt = c - d;
      remaining -= d;
      if (st.cnt <= 0) gone.add(st.uid);
    }
    if (gone.size) player.inv = player.inv.filter(i => !(i && gone.has(i.uid)));
  }
  function consumeFromWh(id) {
    if (remaining <= 0 || typeof whConsumeId !== 'function') return;
    let whAvail = (typeof whCountId === 'function') ? Math.max(0, Number(whCountId(id)) || 0) : remaining;
    let whTake = Math.min(remaining, whAvail);
    if (whTake <= 0) return;
    let taken = whConsumeId(id, whTake);
    if (taken < whTake && typeof _itemTransaction !== 'undefined' && _itemTransaction && typeof _itemTransactionAbort === 'function') {
      _itemTransactionAbort('倉庫材料扣除失敗，操作已取消。');
    }
    remaining -= taken;
  }
  consumeFromInv(itemId);
  consumeFromWh(itemId);
  if (remaining > 0 && altId) {
    consumeFromInv(altId);
    consumeFromWh(altId);
  }
  if (remaining > 0) {
    if (typeof _itemTransaction !== 'undefined' && _itemTransaction && typeof _itemTransactionAbort === 'function') {
      _itemTransactionAbort('材料不足或扣除失敗，操作已取消。');
    }
    return false;
  }
  return true;
}

function rollReforgeAffixTier(cfg) {
  let r = Math.random();
  let cum = 0;
  let lastValid = 'white';
  for (let i = 0; i < REFORGE_TIER_ORDER.length; i++) {
    let t = REFORGE_TIER_ORDER[i];
    let p = cfg.probs[t] || 0;
    if (p > 0) {
      lastValid = t;
      cum += p;
      if (r < cum) return t;
    }
  }
  return lastValid;
}

// 🔥 保底計數器（存於 player._reforgePity，存檔持久保留）
function _getReforgePity(pityKey) {
  if (!pityKey || typeof player === 'undefined' || !player) return 0;
  if (!player._reforgePity || typeof player._reforgePity !== 'object') player._reforgePity = {};
  return Math.max(0, Math.floor(Number(player._reforgePity[pityKey]) || 0));
}

function _setReforgePity(pityKey, val) {
  if (!pityKey || typeof player === 'undefined' || !player) return;
  if (!player._reforgePity || typeof player._reforgePity !== 'object') player._reforgePity = {};
  player._reforgePity[pityKey] = Math.max(0, Math.floor(Number(val) || 0));
}

// 💰 新舊對比暫存區 & 自動連洗設定
let _reforgePending = null;   // { uid, newAffixes, rollsCount, hitTarget, targetTier, tierKey, pityTriggered }
let _reforgeAutoTargetTier = 'mythic';
let _reforgeAutoMaxRolls = 20;

const _REFORGE_TIER_RANK = { white: 0, green: 1, blue: 2, purple: 3, gold: 4, mythic: 5, genesis: 6 };

function _reforgeTierRank(tier) {
  return Object.prototype.hasOwnProperty.call(_REFORGE_TIER_RANK, tier) ? _REFORGE_TIER_RANK[tier] : 0;
}

function _reforgeCanTierRollTarget(tierCfg, targetTier) {
  if (!tierCfg || !tierCfg.probs) return false;
  let needRank = _reforgeTierRank(targetTier);
  return Object.keys(tierCfg.probs).some(k => (tierCfg.probs[k] || 0) > 0 && _reforgeTierRank(k) >= needRank);
}

function _reforgeHitTarget(affixes, targetTier) {
  let needRank = _reforgeTierRank(targetTier);
  for (let i = 0; i < (affixes || []).length; i++) {
    if (_reforgeLockedIndices[i]) continue;
    if (affixes[i] && _reforgeTierRank(affixes[i].tier) >= needRank) return true;
  }
  return false;
}

function _reforgeTierMaterials(tierCfg) {
  return (typeof classicResolveReqList === 'function') ? classicResolveReqList(tierCfg.materials) : tierCfg.materials;
}

function _reforgeTierDisplayName(tierCfg) {
  if (!tierCfg) return '';
  if (typeof isClassicDeSherine === 'function' && isClassicDeSherine()) {
    if (tierCfg.id === 'tier2') return '高階英雄重鑄';
    if (tierCfg.id === 'tier3') return '終極傳說·神話重鑄';
  }
  return tierCfg.name;
}

function _reforgeCheckResources(tierCfg, costMultiplier) {
  let requiredGold = tierCfg.gold * costMultiplier;
  if ((player.gold || 0) < requiredGold) {
    return { ok: false, error: '金幣不足！需要 ' + requiredGold.toLocaleString() + ' 金幣。' };
  }
  for (let mat of _reforgeTierMaterials(tierCfg)) {
    let have = countPlayerItem(mat.id, mat.altId);
    let need = mat.count * costMultiplier;
    if (have < need) {
      return { ok: false, error: '材料不足！缺少 ' + mat.name + ' ×' + need + '（目前持有：' + have + '）。' };
    }
  }
  return { ok: true, gold: requiredGold };
}

function _reforgeDeductResources(tierCfg, costMultiplier, rollsCount) {
  let runs = Math.max(1, Math.floor(Number(rollsCount) || 1));
  let requiredGold = tierCfg.gold * costMultiplier * runs;
  if ((player.gold || 0) < requiredGold) {
    if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣不足，重鑄已取消。');
    return 0;
  }
  player.gold -= requiredGold;
  for (let mat of _reforgeTierMaterials(tierCfg)) {
    let need = mat.count * costMultiplier * runs;
    if (!consumePlayerItem(mat.id, need, mat.altId)) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('材料扣除失敗，重鑄已取消。');
      return 0;
    }
  }
  return requiredGold;
}

function _reforgeCalcMaxAffordableRolls(tierCfg, costMultiplier, maxRolls) {
  let limit = Math.max(0, Math.floor(Number(maxRolls) || 0));
  if (limit <= 0) return 0;
  let goldPerRoll = tierCfg.gold * costMultiplier;
  if (goldPerRoll > 0) {
    limit = Math.min(limit, Math.floor((player.gold || 0) / goldPerRoll));
  }
  for (let mat of _reforgeTierMaterials(tierCfg)) {
    let needPerRoll = mat.count * costMultiplier;
    if (needPerRoll > 0) {
      let have = countPlayerItem(mat.id, mat.altId);
      limit = Math.min(limit, Math.floor(have / needPerRoll));
    }
  }
  return Math.max(0, limit);
}

function _buildAffixObj(chosen, rolledTier) {
  let tierData = chosen[rolledTier] || chosen.white;
  return {
    key: chosen.key,
    name: chosen.name,
    tier: rolledTier,
    val: tierData.val || 0,
    val2: tierData.val2 || 0,
    val3: tierData.val3 || 0,
    coef: tierData.coef || 0,
    pierce: tierData.pierce || 0,
    text: tierData.text
  };
}

function _reforgeRollCandidate(item, itemType, tierCfg) {
  let pool = _getFilteredAffixPool(itemType, item);
  let existing = Array.isArray(item.reforgeAffixes) ? item.reforgeAffixes : [];
  let maxSlots = getReforgeMaxSlots(item);
  let newAffixes = [];
  let usedKeys = new Set();
  let unlockedIndices = [];

  // 先登記所有鎖定格的 key，防止未鎖定格洗出重複詞綴
  for (let i = 0; i < maxSlots; i++) {
    if (_reforgeLockedIndices[i] && existing[i]) usedKeys.add(existing[i].key);
  }

  for (let i = 0; i < maxSlots; i++) {
    if (_reforgeLockedIndices[i] && existing[i]) {
      newAffixes.push(Object.assign({}, existing[i]));
    } else {
      unlockedIndices.push(i);
      let available = pool.filter(p => !usedKeys.has(p.key));
      if (!available.length) available = pool;
      let chosen = available[Math.floor(Math.random() * available.length)];
      usedKeys.add(chosen.key);
      let rolledTier = rollReforgeAffixTier(tierCfg);
      newAffixes.push(_buildAffixObj(chosen, rolledTier));
    }
  }

  // 🔥 保底機制判定（tier3 每 10 抽必出神話+；tier4 每 10 抽必出創世）
  let pityTriggered = false;
  if (tierCfg.pityKey && tierCfg.pityMax > 0 && tierCfg.pityTier && unlockedIndices.length > 0) {
    let pityRank = _reforgeTierRank(tierCfg.pityTier);
    let alreadyHit = unlockedIndices.some(idx => newAffixes[idx] && _reforgeTierRank(newAffixes[idx].tier) >= pityRank);
    if (alreadyHit) {
      _setReforgePity(tierCfg.pityKey, 0);
    } else {
      let nextPity = _getReforgePity(tierCfg.pityKey) + 1;
      if (nextPity >= tierCfg.pityMax) {
        // 觸發保底：從未鎖定格隨機挑 1 格直接晉升為保底品階
        let pickSlot = unlockedIndices[Math.floor(Math.random() * unlockedIndices.length)];
        let curAff = newAffixes[pickSlot];
        let def = _findAffixDefByKey(curAff.key);
        if (def) newAffixes[pickSlot] = _buildAffixObj(def, tierCfg.pityTier);
        _setReforgePity(tierCfg.pityKey, 0);
        pityTriggered = true;
      } else {
        _setReforgePity(tierCfg.pityKey, nextPity);
      }
    }
  }

  newAffixes._pityTriggered = pityTriggered;
  return newAffixes;
}

// 💾 v4.63.0 (N-4)：待確認重鑄結果改存 player.reforgePending（隨存檔與交易快照同步持久化／回滾）
function _getReforgePendingRaw() {
  if (typeof player === 'undefined' || !player) return null;
  let p = player.reforgePending;
  if (!p || typeof p !== 'object' || !p.uid || !Array.isArray(p.newAffixes) || p.newAffixes.length === 0) return null;
  return p;
}

function _setReforgePending(pendingObj) {
  _reforgePending = pendingObj || null;
  if (typeof player === 'undefined' || !player) return;
  if (pendingObj) player.reforgePending = pendingObj;
  else delete player.reforgePending;
}

function _reforgePendingHasRare(pending) {
  if (!pending || !Array.isArray(pending.newAffixes)) return false;
  let locked = (pending.lockedIndices && typeof pending.lockedIndices === 'object') ? pending.lockedIndices : {};
  let rareMin = _reforgeTierRank('mythic');
  for (let i = 0; i < pending.newAffixes.length; i++) {
    if (locked[i]) continue;
    let a = pending.newAffixes[i];
    if (a && _reforgeTierRank(a.tier) >= rareMin) return true;
  }
  return false;
}

function _confirmOverwriteRarePending(currentItemUid) {
  let curPending = _getReforgePendingRaw();
  if (!curPending || !_reforgePendingHasRare(curPending)) return true;
  if (typeof confirm !== 'function') return true;
  let sameItem = curPending.uid === currentItemUid;
  let msg = sameItem
    ? '此裝備尚有未套用的【神話／創世】待確認重鑄詞綴！\n繼續重鑄將會覆蓋並遺失該次結果，確定要繼續嗎？'
    : '另一件裝備（含已卸下裝備）尚有未套用的【神話／創世】待確認重鑄詞綴！\n繼續重鑄將會覆蓋並遺失該次結果，確定要繼續嗎？';
  return !!confirm(msg);
}

function getReforgePending(targetItem) {
  let item = targetItem || getReforgeTargetItem();
  let p = _getReforgePendingRaw();
  _reforgePending = p;
  if (!p || !item) return null;
  let uid = item.uid || item.id;
  if (p.uid !== uid) return null;
  if (p.itemId && p.itemId !== item.id) return null;
  return p;
}

function applyPendingReforge() {
  let item = getReforgeTargetItem();
  let pending = getReforgePending(item);
  if (!item || !pending) return false;
  // 🛡️ P1-4：低階武器若原本帶有舊存檔保留的高階詞綴（神話／創世）或舊保留槽，覆蓋前二次確認避免再也洗不回來
  let oldAffs = Array.isArray(item.reforgeAffixes) ? item.reforgeAffixes : [];
  let maxTier = getReforgeMaxTier(item);
  let rareMin = _reforgeTierRank('mythic');
  let losingIrreplaceableRare = maxTier < 3 && oldAffs.some((oa, idx) => {
    if (!oa || _reforgeTierRank(oa.tier) < rareMin) return false;
    let na = pending.newAffixes[idx];
    return !na || na.key !== oa.key || _reforgeTierRank(na.tier) < _reforgeTierRank(oa.tier);
  });
  if (losingIrreplaceableRare && typeof confirm === 'function') {
    if (!confirm('此低階武器目前保留有舊版【神話／創世】詞綴，套用新結果後將覆蓋且此武器階級無法再抽回神話／創世詞綴。\n確定要套用新詞綴嗎？')) return false;
  }
  const _run = () => {
    if (getReforgeTargetItem() !== item || _getReforgePendingRaw() !== pending) return false;
    item.reforgeAffixes = pending.newAffixes.map(a => Object.assign({}, a));
    _setReforgePending(null);
    if (typeof playSfx === 'function') {
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
        try { playSfx('enchant'); } catch (e) {}
      }
    }
    if (typeof logSys === 'function') {
      let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
      let full = (item.en ? '+' + item.en + ' ' : '') + (d.n || item.id);
      let res = getReforgeResonance(item.reforgeAffixes);
      logSys('<span class="text-emerald-300 font-bold">✅【奇岩黑市重鑄所】</span>已套用【' + full + '】的新詞綴！' + (res.level > 0 ? ` <span style="color:${res.color};font-weight:bold;">${res.label}</span>` : ''));
    }
    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    renderReforgeMasterUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('套用重鑄詞綴', _run) : _run();
}

function discardPendingReforge() {
  let pending = getReforgePending();
  if (!pending) return false;
  if (_reforgePendingHasRare(pending) && typeof confirm === 'function') {
    if (!confirm('待確認結果包含【神話／創世】詞綴，確定要放棄並保留原詞綴嗎？')) return false;
  }
  const _run = () => {
    if (_getReforgePendingRaw() !== pending) return false;
    _setReforgePending(null);
    if (typeof logSys === 'function') {
      logSys('<span class="text-slate-300">↩【奇岩黑市重鑄所】已放棄新詞綴，保留原有詞綴不變。</span>');
    }
    if (typeof saveGame === 'function') saveGame();
    renderReforgeMasterUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('放棄待確認詞綴', _run) : _run();
}

function setReforgeAutoTarget(tierKey) {
  if (REFORGE_TIER_META[tierKey]) _reforgeAutoTargetTier = tierKey;
  renderReforgeMasterUI();
}

function setReforgeAutoMaxRolls(val) {
  let n = Math.floor(Number(val));
  if (Number.isFinite(n) && n >= 1 && n <= 100) _reforgeAutoMaxRolls = n;
  renderReforgeMasterUI();
}

function setReforgeWeaponFocus(focusKey) {
  if (REFORGE_WEAPON_FOCUS_META[focusKey]) _reforgeWeaponFocus = focusKey;
  renderReforgeMasterUI();
}

function toggleReforgeCodex() {
  _reforgeShowCodex = !_reforgeShowCodex;
  renderReforgeMasterUI();
}

function executeReforgingAction() {
  let item = getReforgeTargetItem();
  if (!item) {
    if (typeof alertSysMsg === 'function') alertSysMsg('請先選擇要重鑄的裝備！');
    return false;
  }
  let itemType = getItemReforgeType(item);
  if (!itemType) {
    if (typeof alertSysMsg === 'function') alertSysMsg('此裝備無法重鑄！僅武器、防具、飾品可進行重鑄。');
    return false;
  }
  let tierCfg = REFORGE_TIERS[_reforgeSelectedTier] || REFORGE_TIERS.tier1;
  if (!isReforgeTierAllowedForItem(item, tierCfg.id)) {
    if (typeof alertSysMsg === 'function') alertSysMsg(_reforgeTierBlockedReason(item, tierCfg.id));
    return false;
  }
  let costMultiplier = _reforgeLockMultiplier(item);
  let chk = _reforgeCheckResources(tierCfg, costMultiplier);
  if (!chk.ok) {
    if (typeof alertSysMsg === 'function') alertSysMsg(chk.error);
    return false;
  }
  // 🧪 第三波：神話共鳴催化劑（僅限 T3 單次重鑄，神話 22%→25%、紫 35%→32%，不動創世 3% 與 10 抽保底）
  let wantCatalyst = !!(tierCfg.id === 'tier3' && _reforgeUseCatalyst);
  if (wantCatalyst && countPlayerItem(REFORGE_CATALYST_ITEM_ID) < 1) {
    if (typeof alertSysMsg === 'function') alertSysMsg('【神話共鳴催化劑】不足！請於威頓村客盧亞「🔥 龍骸淬鍊與催化劑」煉製，或取消勾選。');
    return false;
  }

  let itemUid = item.uid || item.id;
  let pendingAtClick = _getReforgePendingRaw();
  if (!_confirmOverwriteRarePending(itemUid)) return false;

  const _run = () => {
    // 🛡️ 鎖內重驗（M-1）：防止非同步排隊雙擊以過期 pending、鎖定倍率或受限檔位執行
    if (getReforgeTargetItem() !== item || _getReforgePendingRaw() !== pendingAtClick || _reforgeLockMultiplier(item) !== costMultiplier || !isReforgeTierAllowedForItem(item, tierCfg.id)) return false;
    // 🔒 v4.63.0 (N-3)：扣費與重鑄結果包入 runItemTransaction，儲存或倉庫異常時完整回滾
    let spent = _reforgeDeductResources(tierCfg, costMultiplier, 1);
    if (!spent && tierCfg.gold * costMultiplier > 0) return false;
    if (wantCatalyst && !consumePlayerItem(REFORGE_CATALYST_ITEM_ID, 1)) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('神話共鳴催化劑扣除失敗，重鑄已取消。');
      return false;
    }

    let rollCfg = wantCatalyst
      ? Object.assign({}, tierCfg, { probs: { purple: 0.32, gold: 0.40, mythic: 0.25, genesis: 0.03 } })
      : tierCfg;
    let hadOld = Array.isArray(item.reforgeAffixes) && item.reforgeAffixes.length > 0;
    let newAffixes = _reforgeRollCandidate(item, itemType, rollCfg);
    let pityHit = !!newAffixes._pityTriggered;
    let cleanAffixes = newAffixes.map(a => Object.assign({}, a));
    let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
    let full = (item.en ? '+' + item.en + ' ' : '') + (d.n || item.id);

    if (hadOld) {
      _setReforgePending({
        uid: itemUid,
        itemId: item.id,
        newAffixes: cleanAffixes,
        lockedIndices: Object.assign({}, _reforgeLockedIndices),
        rollsCount: 1,
        hitTarget: pityHit,
        targetTier: pityHit ? tierCfg.pityTier : null,
        tierKey: tierCfg.id,
        pityTriggered: pityHit
      });
      if (typeof playSfx === 'function') {
        if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
          try { playSfx('enchant'); } catch (e) {}
        }
      }
      if (typeof logSys === 'function') {
        logSys('<span class="text-amber-300 font-bold">✨【奇岩黑市重鑄所】</span>已為【' + full + '】洗出新詞綴' + (pityHit ? '（<b class="text-pink-300">🔥 觸發保底！</b>）' : '') + '，請於下方選擇「套用新詞綴」或「保留原詞綴」。');
      }
    } else {
      item.reforgeAffixes = cleanAffixes;
      _setReforgePending(null);
      if (typeof playSfx === 'function') {
        if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
          try { playSfx('enchant'); } catch (e) {}
        }
      }
      if (typeof logSys === 'function') {
        logSys('<span class="text-amber-300 font-bold">✨【奇岩黑市重鑄所】</span>成功為【' + full + '】重鑄了 ' + cleanAffixes.length + ' 條詞綴！' + (pityHit ? '（<b class="text-pink-300">🔥 觸發保底！</b>）' : ''));
      }
    }

    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    renderReforgeMasterUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('黑市重鑄', _run) : _run();
}

function executeAutoReforgeAction() {
  let item = getReforgeTargetItem();
  if (!item) {
    if (typeof alertSysMsg === 'function') alertSysMsg('請先選擇要重鑄的裝備！');
    return false;
  }
  let itemType = getItemReforgeType(item);
  if (!itemType) {
    if (typeof alertSysMsg === 'function') alertSysMsg('此裝備無法重鑄！僅武器、防具、飾品可進行重鑄。');
    return false;
  }
  let tierCfg = REFORGE_TIERS[_reforgeSelectedTier] || REFORGE_TIERS.tier1;
  if (!isReforgeTierAllowedForItem(item, tierCfg.id)) {
    if (typeof alertSysMsg === 'function') alertSysMsg(_reforgeTierBlockedReason(item, tierCfg.id));
    return false;
  }
  let targetTier = REFORGE_TIER_META[_reforgeAutoTargetTier] ? _reforgeAutoTargetTier : 'mythic';
  if (!_reforgeCanTierRollTarget(tierCfg, targetTier)) {
    let tLabel = REFORGE_TIER_META[targetTier].badge;
    if (typeof alertSysMsg === 'function') alertSysMsg(`目前檔次【${_reforgeTierDisplayName(tierCfg)}】無法開出 ${tLabel} 以上詞綴，請先切換較高重鑄檔次！`);
    return false;
  }

  let costMultiplier = _reforgeLockMultiplier(item);
  let firstChk = _reforgeCheckResources(tierCfg, costMultiplier);
  if (!firstChk.ok) {
    if (typeof alertSysMsg === 'function') alertSysMsg(firstChk.error);
    return false;
  }

  let itemUid = item.uid || item.id;
  let pendingAtClick = _getReforgePendingRaw();
  if (!_confirmOverwriteRarePending(itemUid)) return false;

  let maxRolls = Math.max(1, Math.min(100, Math.floor(Number(_reforgeAutoMaxRolls) || 20)));

  const _run = () => {
    // 🛡️ 鎖內重驗（M-1）：防止非同步排隊雙擊以過期 pending、鎖定倍率或受限檔位執行
    if (getReforgeTargetItem() !== item || _getReforgePendingRaw() !== pendingAtClick || _reforgeLockMultiplier(item) !== costMultiplier || !isReforgeTierAllowedForItem(item, tierCfg.id)) return false;
    // 🚀 v4.63.0 (N-7 + N-3)：先計可負擔上限並於記憶體跑完連洗，再一次性批次扣金幣／倉庫並透過 runItemTransaction 原子落盤
    let affordableRolls = _reforgeCalcMaxAffordableRolls(tierCfg, costMultiplier, maxRolls);
    if (affordableRolls <= 0) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣或材料不足，自動連洗已取消。');
      return false;
    }

    let rollsDone = 0;
    let hit = false;
    let pityHit = false;
    let lastAffixes = null;
    let stopReason = (affordableRolls < maxRolls) ? '金幣或材料耗盡' : '已達上限次數';

    for (let r = 0; r < affordableRolls; r++) {
      rollsDone++;
      lastAffixes = _reforgeRollCandidate(item, itemType, tierCfg);
      if (lastAffixes._pityTriggered) pityHit = true;
      if (_reforgeHitTarget(lastAffixes, targetTier)) {
        hit = true;
        stopReason = '命中目標品階';
        break;
      }
    }

    if (!lastAffixes || rollsDone <= 0) return false;
    let totalGoldSpent = _reforgeDeductResources(tierCfg, costMultiplier, rollsDone);
    if (!totalGoldSpent && tierCfg.gold * costMultiplier * rollsDone > 0) return false;

    let cleanAffixes = lastAffixes.map(a => Object.assign({}, a));
    let hadOld = Array.isArray(item.reforgeAffixes) && item.reforgeAffixes.length > 0;
    let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
    let full = (item.en ? '+' + item.en + ' ' : '') + (d.n || item.id);
    let targetBadge = REFORGE_TIER_META[targetTier].badge;

    if (hadOld) {
      _setReforgePending({
        uid: itemUid,
        itemId: item.id,
        newAffixes: cleanAffixes,
        lockedIndices: Object.assign({}, _reforgeLockedIndices),
        rollsCount: rollsDone,
        hitTarget: hit,
        targetTier: targetTier,
        tierKey: tierCfg.id,
        pityTriggered: pityHit
      });
    } else {
      item.reforgeAffixes = cleanAffixes;
      _setReforgePending(null);
    }

    if (typeof playSfx === 'function') {
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
        try { playSfx('enchant'); } catch (e) {}
      }
    }
    if (typeof logSys === 'function') {
      let outcome = hit
        ? `<span class="text-emerald-300 font-bold">成功命中 ${targetBadge} 以上詞綴！</span>${hadOld ? '請於下方確認是否套用。' : ''}`
        : `<span class="text-slate-300">${stopReason}，未命中 ${targetBadge} 以上詞綴。</span>${hadOld ? '已保留原詞綴並顯示最後一次結果供確認。' : ''}`;
      logSys(`<span class="text-amber-300 font-bold">⚡【奇岩黑市自動連洗】</span>【${full}】共執行 ${rollsDone} 次（消耗 ${totalGoldSpent.toLocaleString()} 金幣）：${outcome}`);
    }

    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    renderReforgeMasterUI();
    return { rollsDone: rollsDone, hit: hit, totalGoldSpent: totalGoldSpent };
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('黑市自動連洗', _run) : _run();
}

function selectReforgeItem(uid) {
  _reforgeSelectedUid = uid;
  _reforgeLockedIndices = {};
  // 💾 v4.63.0 (N-4)：切換裝備瀏覽不再直接清空 player.reforgePending，避免誤切點掉未套用的神話／創世詞綴
  _reforgeWeaponFocus = null;   // 切換裝備時依該武器自動重置最佳路線
  _clampSelectedReforgeTierForItem(getReforgeTargetItem());
  renderReforgeMasterUI();
}

function selectReforgeTier(tierKey) {
  if (!REFORGE_TIERS[tierKey]) return;
  let targetItem = getReforgeTargetItem();
  if (targetItem && !isReforgeTierAllowedForItem(targetItem, tierKey)) {
    if (typeof alertSysMsg === 'function') alertSysMsg(_reforgeTierBlockedReason(targetItem, tierKey));
    return;
  }
  _reforgePreferredTier = tierKey;
  _reforgeSelectedTier = tierKey;
  renderReforgeMasterUI();
}

function toggleReforgeLock(slotIndex) {
  if (_reforgeLockedIndices[slotIndex]) {
    delete _reforgeLockedIndices[slotIndex];
  } else {
    let targetItem = getReforgeTargetItem();
    let maxSlots = getReforgeMaxSlots(targetItem);
    let maxLocks = Math.max(0, maxSlots - 1);
    if (slotIndex >= maxSlots || maxLocks <= 0) {
      if (typeof alertSysMsg === 'function') alertSysMsg(maxLocks <= 0 ? '此階級武器僅有 1 條重鑄槽，無法鎖定詞綴（改用高級以上武器可解鎖多槽）！' : '無法鎖定超出目前裝備槽數上限的舊保留槽！');
      return;
    }
    let currentLocks = Object.keys(_reforgeLockedIndices).length;
    if (currentLocks >= maxLocks) {
      if (typeof alertSysMsg === 'function') alertSysMsg(`此裝備最多只能鎖定 ${maxLocks} 條詞綴！`);
      return;
    }
    _reforgeLockedIndices[slotIndex] = true;
  }
  renderReforgeMasterUI();
}

function renderReforgeMasterUI(targetContainer) {
  if (typeof _deferItemTransactionEffect === 'function' && _deferItemTransactionEffect(renderReforgeMasterUI, arguments)) return;
  let cont = targetContainer || document.getElementById('interaction-content') || document.getElementById('town-interaction-container');
  if (!cont) return;

  let playerGears = [];
  if (player.eq) {
    for (let slot in player.eq) {
      let it = player.eq[slot];
      if (!it || !it.id) continue;
      if (!getItemReforgeType(it)) continue;
      playerGears.push(Object.assign({ isEquipped: true, slotKey: slot }, it));
    }
  }

  let savedPending = _getReforgePendingRaw();
  if (!_reforgeSelectedUid && playerGears.length > 0) {
    let pendingMatch = savedPending && playerGears.find(g => (g.uid || g.id) === savedPending.uid);
    _reforgeSelectedUid = pendingMatch ? (pendingMatch.uid || pendingMatch.id) : (playerGears[0].uid || playerGears[0].id);
  }

  let selectedItem = getReforgeTargetItem();
  let selectedType = getItemReforgeType(selectedItem);
  let maxSlots = getReforgeMaxSlots(selectedItem);
  let maxReforgeTier = getReforgeMaxTier(selectedItem);
  _clampSelectedReforgeTierForItem(selectedItem);
  let tierCfg = REFORGE_TIERS[_reforgeSelectedTier] || REFORGE_TIERS.tier3;
  let costMultiplier = _reforgeLockMultiplier(selectedItem);
  let finalGoldCost = tierCfg.gold * costMultiplier;
  let legacyCnt = countLegacyReforgeItems();

  let html = `
  <div style="background:rgba(16,14,22,0.97);border:1px solid #c5a64f;border-radius:8px;padding:14px;color:#f3f4f6;max-width:860px;margin:0 auto;box-shadow:0 8px 32px rgba(0,0,0,0.85);font-family:sans-serif;">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(197,166,79,0.35);padding-bottom:10px;margin-bottom:12px;gap:8px;flex-wrap:wrap;">
      <div>
        <h2 style="margin:0;font-size:19px;color:#fde047;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span>💰 奇岩黑市重鑄所</span>
          <span style="font-size:11px;padding:2px 8px;border-radius:4px;background:linear-gradient(135deg,#701a75,#9d174d);color:#fbcfe8;border:1px solid #f472b6;">🌟 神話時代 2.0</span>
          <span style="font-size:11px;padding:2px 7px;border-radius:4px;background:#4b300d;color:#fde68a;border:1px solid #b45309;">神話裝 4 槽・品階共鳴</span>
        </h2>
        <div style="font-size:12px;color:#9ca3af;margin-top:3px;">七階創世詞綴 · 魔導／物理智慧定向 · 10 抽神話／創世保底 · 3 神話+ 觸發共鳴加乘</div>
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <button onclick="toggleReforgeCodex()" style="background:${_reforgeShowCodex ? '#581c87' : '#1f2937'};border:1px solid ${_reforgeShowCodex ? '#e879f9' : '#6b7280'};color:${_reforgeShowCodex ? '#f5d0fe' : '#e5e7eb'};padding:4px 10px;border-radius:4px;cursor:pointer;font-size:12px;font-weight:bold;">📖 ${_reforgeShowCodex ? '收合詞綴圖鑑' : '詞綴圖鑑'}</button>
        <button onclick="closeNpcInteraction()" style="background:#374151;border:none;color:#d1d5db;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:12px;">✕ 關閉</button>
      </div>
    </div>
  `;

  if (legacyCnt > 0) {
    html += `
      <div style="margin-bottom:10px;padding:8px 12px;border-radius:6px;background:linear-gradient(90deg,rgba(120,53,15,0.48),rgba(131,24,67,0.38));border:1px solid #f59e0b;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div style="font-size:12px;color:#fef3c7;">✨ 偵測到身上有 <b>${legacyCnt}</b> 件裝備仍為舊版重鑄數值，可免費一鍵升級為神話時代 2.0 同品階數值！</div>
        <button onclick="upgradeLegacyReforgeAffixes()" style="padding:5px 12px;border-radius:5px;cursor:pointer;background:linear-gradient(135deg,#f59e0b,#d97706);border:1px solid #fde68a;color:#111827;font-weight:bold;font-size:12px;">⬆️ 免費同步神話數值</button>
      </div>
    `;
  }

  html += `
    <div class="rf-layout">
      <!-- Left Column: Equipment List -->
      <div class="rf-equip-list" style="background:rgba(26,23,34,0.85);border:1px solid #4b5563;border-radius:6px;padding:10px;">
        <div style="font-size:13px;font-weight:bold;color:#fcd34d;margin-bottom:8px;">選擇重鑄裝備 (${playerGears.length})</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
  `;

  playerGears.forEach(g => {
    let d = (typeof DB !== 'undefined' && DB.items && DB.items[g.id]) || {};
    let uid = g.uid || g.id;
    let isSel = (uid === _reforgeSelectedUid);
    let hasPendingHere = !!(savedPending && savedPending.uid === uid);
    let affs = Array.isArray(g.reforgeAffixes) ? g.reforgeAffixes : [];
    let affCount = affs.length;
    let gSlots = getReforgeMaxSlots(g);
    let gMeta = (typeof getWeaponGradeMeta === 'function') ? getWeaponGradeMeta(g) : null;
    let topRank = -1, topColor = '#9ca3af';
    affs.forEach(a => {
      let rk = _reforgeTierRank(a && a.tier);
      if (rk > topRank) { topRank = rk; topColor = (REFORGE_TIER_META[a.tier] || {}).color || '#4ade80'; }
    });
    let res = getReforgeResonance(affs);
    html += `
      <div onclick="selectReforgeItem('${uid}')" style="padding:6px 8px;border-radius:5px;cursor:pointer;border:1px solid ${isSel ? '#f59e0b' : (hasPendingHere ? '#10b981' : (d.mythic ? 'rgba(244,114,182,0.45)' : (gMeta ? gMeta.borderColor + '55' : '#374151')))};background:${isSel ? 'rgba(245,158,11,0.18)' : (hasPendingHere ? 'rgba(16,185,129,0.12)' : 'rgba(31,41,55,0.5)')};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
          <div style="font-size:12px;color:${isSel ? '#fbbf24' : (d.mythic ? '#fda4af' : (gMeta ? gMeta.color : '#e5e7eb'))};font-weight:${isSel || d.mythic || (gMeta && gMeta.rank >= 3) ? 'bold' : 'normal'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            <span style="color:#60a5fa;font-size:10px;">[裝]</span> ${g.en ? '+' + g.en + ' ' : ''}${d.n || g.id}
          </div>
          ${hasPendingHere ? '<span style="font-size:10px;padding:0 4px;border-radius:3px;background:#065f46;color:#a7f3d0;border:1px solid #34d399;flex-shrink:0;">待確認</span>' : (d.mythic ? '<span style="font-size:10px;padding:0 4px;border-radius:3px;background:#701a75;color:#fbcfe8;border:1px solid #f472b6;flex-shrink:0;">4槽</span>' : (gMeta && gSlots < 3 ? `<span style="font-size:10px;padding:0 4px;border-radius:3px;background:rgba(15,23,42,0.85);color:${gMeta.color};border:1px solid ${gMeta.borderColor};flex-shrink:0;">${gSlots}槽</span>` : ''))}
        </div>
        <div style="font-size:11px;color:${affCount ? topColor : '#9ca3af'};margin-top:2px;display:flex;justify-content:space-between;">
          <span>${affCount ? `已附 ${affCount}/${gSlots} 詞綴` : `尚未重鑄（上限 ${gSlots} 槽）`}</span>
          ${res.level > 0 ? `<span style="color:${res.color};font-weight:bold;">${res.level === 2 ? '🌈+20%' : '🔥+10%'}</span>` : ''}
        </div>
      </div>
    `;
  });

  html += `
        </div>
      </div>

      <!-- Right Column: Reforge Workspace -->
      <div style="display:flex;flex-direction:column;gap:10px;min-width:0;">
        <!-- Selected Item Box -->
        <div style="background:rgba(30,27,38,0.92);border:1px solid #c5a64f;border-radius:6px;padding:12px;">
  `;

  if (selectedItem && selectedType) {
    let sd = (typeof DB !== 'undefined' && DB.items && DB.items[selectedItem.id]) || {};
    let affs = Array.isArray(selectedItem.reforgeAffixes) ? selectedItem.reforgeAffixes : [];
    let res = getReforgeResonance(affs);
    let selGrade = (typeof getWeaponGradeMeta === 'function') ? getWeaponGradeMeta(selectedItem) : null;

    html += `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #4b5563;padding-bottom:6px;margin-bottom:8px;flex-wrap:wrap;">
        <div style="font-size:15px;font-weight:bold;color:${sd.mythic ? '#fda4af' : (selGrade ? selGrade.color : '#fde047')};">
          ${selectedItem.en ? '+' + selectedItem.en + ' ' : ''}${sd.n || selectedItem.id}
          ${sd.mythic ? '<span style="font-size:11px;margin-left:6px;padding:1px 6px;border-radius:4px;background:rgba(131,24,67,0.6);color:#fbcfe8;border:1px solid #f472b6;">🌟 神話裝備 4 槽解放</span>' : (selGrade ? `<span style="font-size:11px;margin-left:6px;padding:1px 6px;border-radius:4px;background:rgba(15,23,42,0.85);color:${selGrade.color};border:1px solid ${selGrade.borderColor};">${selGrade.badge}・上限 ${maxSlots} 槽${maxReforgeTier < 4 ? `・最高 T${maxReforgeTier}` : ''}</span>` : '')}
        </div>
        ${res.level > 0 ? `<span style="font-size:11px;font-weight:bold;color:${res.color};padding:2px 8px;border-radius:999px;background:rgba(15,13,22,0.85);border:1px solid ${res.color};">${res.label}</span>` : `<span style="font-size:11px;color:#9ca3af;">3 神話+ 啟用 +10%｜3 創世或 4 神話+ 啟用 +20%</span>`}
      </div>
    `;

    // 🧭 武器智慧定向選擇列（武器專屬，免費自選）
    if (selectedType === 'weapon') {
      let curFocus = _getActiveWeaponFocus(selectedItem);
      html += `
        <div style="margin-bottom:9px;padding:7px 9px;border-radius:5px;background:rgba(15,23,42,0.75);border:1px solid #334155;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
            <span style="font-size:11px;color:#cbd5e1;font-weight:bold;">🧭 武器洗練定向（免費指定詞綴路線，不再洗出無用屬性）：</span>
            <span style="font-size:11px;color:${REFORGE_WEAPON_FOCUS_META[curFocus].color};">${REFORGE_WEAPON_FOCUS_META[curFocus].desc}</span>
          </div>
          <div class="rf-focus-grid">
            ${Object.keys(REFORGE_WEAPON_FOCUS_META).map(fk => {
              let fm = REFORGE_WEAPON_FOCUS_META[fk];
              let act = fk === curFocus;
              return `<button type="button" onclick="setReforgeWeaponFocus('${fk}')" style="padding:6px 6px;min-height:36px;border-radius:4px;cursor:pointer;font-size:11px;font-weight:bold;border:1px solid ${act ? fm.color : '#475569'};background:${act ? 'rgba(30,41,59,0.95)' : 'rgba(15,23,42,0.6)'};color:${act ? fm.color : '#94a3b8'};">${fm.label}</button>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    let maxLockCnt = Math.max(0, maxSlots - 1);
    let displaySlotCnt = Math.max(maxSlots, affs.length);   // 🛡️ 舊存檔保留槽完整顯示，絕不刪除既有詞綴
    html += `<div style="font-size:12px;color:#cbd5e1;margin-bottom:7px;">當前詞綴槽位（上限 ${maxSlots} 槽${maxLockCnt > 0 ? `，點擊右側 🔒 可鎖定詞綴，最多鎖定 ${maxLockCnt} 條` : '，1 槽武器不可鎖定；改用高級以上武器可解鎖多槽'}）：</div>
      <div style="display:flex;flex-direction:column;gap:6px;">`;

    for (let slot = 0; slot < displaySlotCnt; slot++) {
      let aff = affs[slot];
      let isLegacyOverflow = slot >= maxSlots;
      let isLocked = !isLegacyOverflow && !!_reforgeLockedIndices[slot];
      let isMythicSlot = (slot === 3);
      let meta = aff && REFORGE_TIER_META[aff.tier] ? REFORGE_TIER_META[aff.tier] : null;
      let tierColor = meta ? meta.color : (isMythicSlot ? '#f472b6' : '#6b7280');
      let tierBadge = meta ? meta.badge : '';
      let slotBg = meta ? meta.bg : (isMythicSlot ? 'rgba(80,7,36,0.28)' : 'rgba(15,13,19,0.8)');
      html += `
        <div style="display:flex;justify-content:space-between;align-items:center;background:${slotBg};border:1px solid ${tierColor};padding:6px 10px;border-radius:5px;gap:8px;${isLegacyOverflow ? 'opacity:0.88;' : ''}">
          <div style="min-width:0;">
            <span style="color:${tierColor};font-weight:bold;font-size:13px;">${aff ? aff.name : (isMythicSlot ? '[ 🌟 槽位 4：神話共鳴專屬槽 ]' : '[ 槽位 ' + (slot + 1) + '：空 ]')}</span>
            ${aff ? '<span style="font-size:11px;color:' + tierColor + ';margin-left:6px;font-weight:bold;">' + tierBadge + '</span>' : ''}
            ${isLegacyOverflow ? '<span style="font-size:10px;color:#fde68a;margin-left:6px;padding:0 4px;border-radius:3px;border:1px solid #f59e0b;">舊存檔保留槽</span>' : ''}
            <div style="font-size:12px;color:#e2e8f0;margin-top:2px;">${aff ? aff.text : (isMythicSlot ? '進行任意重鑄即可立即解放第 4 條神話專屬詞綴！' : '點擊重鑄洗出隨機詞綴')}</div>
          </div>
          ${aff && !isLegacyOverflow && maxLockCnt > 0 ? `
          <button onclick="toggleReforgeLock(${slot})" style="padding:4px 8px;border-radius:4px;cursor:pointer;border:1px solid ${isLocked ? '#f59e0b' : '#6b7280'};background:${isLocked ? '#78350f' : '#374151'};color:${isLocked ? '#fde68a' : '#d1d5db'};font-size:12px;flex-shrink:0;">
            ${isLocked ? '🔒 已鎖定' : '🔓 點擊鎖定'}
          </button>` : ''}
        </div>
      `;
    }

    html += `</div>`;

    // 🛡️ 新／舊詞綴對比待確認區
    let pending = getReforgePending();
    if (pending && Array.isArray(pending.newAffixes)) {
      let pRes = getReforgeResonance(pending.newAffixes);
      let headNote = pending.rollsCount > 1
        ? (pending.hitTarget
            ? `⚡ 自動連洗 ${pending.rollsCount} 次命中 ${REFORGE_TIER_META[pending.targetTier].badge} 以上！`
            : `⚡ 自動連洗 ${pending.rollsCount} 次完成（顯示最後結果）`)
        : (pending.pityTriggered ? '🔥 保底觸發！新詞綴已產生（尚未覆蓋原詞綴）' : '✨ 新詞綴已產生（尚未覆蓋原詞綴）');
      html += `
        <div style="margin-top:10px;background:rgba(16,42,36,0.78);border:1px solid #10b981;border-radius:6px;padding:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px;flex-wrap:wrap;">
            <span style="font-size:13px;font-weight:bold;color:#6ee7b7;">${headNote}</span>
            ${pRes.level > 0 ? `<span style="font-size:11px;font-weight:bold;color:${pRes.color};">${pRes.label}</span>` : '<span style="font-size:11px;color:#a7f3d0;">重整頁面仍會保留待確認結果；套用前原詞綴不受影響</span>'}
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:9px;">
      `;
      let pendingLocks = (pending.lockedIndices && typeof pending.lockedIndices === 'object') ? pending.lockedIndices : _reforgeLockedIndices;
      for (let s = 0; s < pending.newAffixes.length; s++) {
        let na = pending.newAffixes[s];
        let isLk = !!pendingLocks[s];
        let nm = na && REFORGE_TIER_META[na.tier] ? REFORGE_TIER_META[na.tier] : { color: '#4ade80', badge: '', bg: 'rgba(15,13,19,0.85)' };
        html += `
          <div style="background:${nm.bg};border:1px solid ${nm.color};padding:5px 9px;border-radius:4px;display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <div>
              <span style="color:${nm.color};font-weight:bold;font-size:12px;">${na ? na.name : '[ 空 ]'}</span>
              ${na ? `<span style="font-size:11px;color:${nm.color};margin-left:6px;font-weight:bold;">${nm.badge}</span>` : ''}
              <div style="font-size:11px;color:#e2e8f0;margin-top:1px;">${na ? na.text : ''}</div>
            </div>
            ${isLk ? '<span style="font-size:11px;color:#fde68a;flex-shrink:0;">🔒 鎖定保留</span>' : '<span style="font-size:11px;color:#6ee7b7;font-weight:bold;flex-shrink:0;">NEW</span>'}
          </div>
        `;
      }
      html += `
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button onclick="applyPendingReforge()" style="padding:8px 12px;border-radius:5px;cursor:pointer;background:linear-gradient(135deg,#059669,#047857);border:1px solid #6ee7b7;color:#fff;font-weight:bold;font-size:13px;">✅ 套用新詞綴</button>
            <button onclick="discardPendingReforge()" style="padding:8px 12px;border-radius:5px;cursor:pointer;background:#374151;border:1px solid #9ca3af;color:#e5e7eb;font-weight:bold;font-size:13px;">↩ 保留原詞綴</button>
          </div>
        </div>
      `;
    }

    // 📖 詞綴圖鑑面板（即時查看當前裝備可洗出的所有詞綴與神話／創世滿值）
    if (_reforgeShowCodex) {
      let codexPool = _getFilteredAffixPool(selectedType, selectedItem);
      html += `
        <div style="margin-top:10px;padding:9px;border-radius:6px;background:rgba(15,23,42,0.92);border:1px solid #a855f7;max-height:210px;overflow-y:auto;">
          <div style="font-size:12px;font-weight:bold;color:#e879f9;margin-bottom:6px;">📖 當前詞綴池一覽（共 ${codexPool.length} 種｜顯示【神話·紅】／【創世·炫金】數值）</div>
          <div style="display:grid;grid-template-columns:1fr;gap:4px;font-size:11px;">
            ${codexPool.map(p => `
              <div style="padding:4px 7px;border-radius:4px;background:rgba(30,41,59,0.7);border:1px solid #334155;">
                <span style="color:#fde047;font-weight:bold;">${p.name}</span>
                <span style="color:#ef4444;margin-left:6px;">神話：${p.mythic.text}</span>
                <span style="color:#f472b6;margin-left:8px;font-weight:bold;">創世：${p.genesis.text}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
  } else {
    let _exHint = (typeof isClassicDeSherine === 'function' && isClassicDeSherine())
      ? '（圖騰／娃娃／魔眼不可重鑄）'
      : '（圖騰／娃娃／魔眼／席琳遺骸不可重鑄）';
    html += `<div style="color:#9ca3af;font-size:13px;">請從左側列表選擇欲重鑄的武器、防具或飾品${_exHint}。</div>`;
  }

  html += `
        </div>

        ${selectedItem && maxReforgeTier < 4 ? `<div style="font-size:11.5px;color:#cbd5e1;background:rgba(30,41,59,0.72);border:1px solid #475569;border-radius:5px;padding:6px 9px;line-height:1.45;">ℹ️ 此武器最高開放 <b style="color:#fde68a;">T${maxReforgeTier}</b> 重鑄；防具、飾品與遺物仍開放全部 T1～T4 檔位（既有詞綴與 +15 強化上限不變）。</div>` : ''}

        <!-- 4-Tier Selection -->
        <div class="rf-tiers">
  `;

  Object.values(REFORGE_TIERS).forEach(t => {
    let isLockedByGrade = !!(selectedItem && !isReforgeTierAllowedForItem(selectedItem, t.id));
    let isSel = (!isLockedByGrade && _reforgeSelectedTier === t.id);
    let _probLine = Object.keys(t.probs)
      .sort((a, b) => REFORGE_TIER_ORDER.indexOf(a) - REFORGE_TIER_ORDER.indexOf(b))
      .map(k => `<span style="color:${isLockedByGrade ? '#64748b' : REFORGE_TIER_META[k].color};">${REFORGE_TIER_META[k].label}${(t.probs[k] * 100).toFixed(0)}%</span>`)
      .join(' / ');
    let pityBadge = '';
    if (isLockedByGrade) {
      pityBadge = `<div style="font-size:11px;color:#fbbf24;margin-top:4px;font-weight:bold;line-height:1.3;">🔒 需${_reforgeTierRequiredGradeLabel(t.id)}</div>`;
    } else if (t.pityKey && t.pityMax > 0) {
      let curP = _getReforgePity(t.pityKey);
      let pLabel = t.pityTier === 'genesis' ? '創世保底' : '神話保底';
      pityBadge = `<div style="font-size:10px;color:${t.pityTier === 'genesis' ? '#f9a8d4' : '#fca5a5'};margin-top:3px;">🔥 ${pLabel}：${curP}/${t.pityMax}（滿 ${t.pityMax} 必中）</div>`;
    }
    html += `
      <button type="button" onclick="selectReforgeTier('${t.id}')" ${isLockedByGrade ? 'aria-disabled="true"' : ''} style="width:100%;min-height:44px;border:1px solid ${isLockedByGrade ? '#334155' : (isSel ? t.color : '#4b5563')};background:${isLockedByGrade ? 'rgba(13,15,22,0.88)' : (isSel ? (t.id === 'tier4' ? 'rgba(80,7,36,0.55)' : 'rgba(30,41,59,0.92)') : 'rgba(20,18,25,0.75)')};padding:8px 10px;border-radius:6px;cursor:${isLockedByGrade ? 'not-allowed' : 'pointer'};text-align:center;font-family:inherit;">
        <div style="font-size:13px;font-weight:bold;color:${isLockedByGrade ? '#94a3b8' : t.color};">${isLockedByGrade ? '🔒 ' : ''}${_reforgeTierDisplayName(t)}</div>
        <div style="font-size:10px;color:${isLockedByGrade ? '#64748b' : '#cbd5e1'};margin-top:3px;line-height:1.35;">${_probLine}</div>
        ${pityBadge}
      </button>
    `;
  });

  html += `
        </div>

        <!-- Cost & Execution -->
        <div style="background:rgba(20,18,25,0.85);border:1px solid #4b5563;border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="font-size:12px;color:#d1d5db;">
              <div>單次金幣：<span style="color:#fde047;font-weight:bold;">${finalGoldCost.toLocaleString()}</span> (持有: ${(player.gold || 0).toLocaleString()})${costMultiplier > 1 ? ` <span style="color:#fbbf24;font-size:11px;">(鎖定 ×${costMultiplier})</span>` : ''}</div>
              <div style="margin-top:2px;">單次材料：
  `;

  _reforgeTierMaterials(tierCfg).forEach(mat => {
    let need = mat.count * costMultiplier;
    let have = countPlayerItem(mat.id, mat.altId);
    let ok = have >= need;
    html += `<span style="color:${ok ? '#34d399' : '#f87171'};margin-right:8px;">${mat.name} ${have.toLocaleString()}/${need.toLocaleString()}</span>`;
  });

  let autoReachable = _reforgeCanTierRollTarget(tierCfg, _reforgeAutoTargetTier);
  let haveRfCat = countPlayerItem(REFORGE_CATALYST_ITEM_ID);
  let rfCatHtml = (tierCfg.id === 'tier3') ? `
          <div style="border-top:1px solid #374151;padding-top:7px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#f5d0fe;cursor:pointer;min-height:36px;">
              <input type="checkbox" ${_reforgeUseCatalyst ? 'checked' : ''} onchange="toggleReforgeCatalyst(this.checked)" style="width:16px;height:16px;accent-color:#d946ef;">
              <span>🧪 單次重鑄投入【神話共鳴催化劑】神話 22%→25% <b style="color:${haveRfCat > 0 ? '#34d399' : '#f87171'};">（持有 ${haveRfCat} 個）</b></span>
            </label>
            <span style="font-size:11px;color:#94a3b8;">紫 35%→32%，不動創世 3% 與保底（自動連洗不耗催化劑）</span>
          </div>` : '';
  html += `
              </div>
            </div>
            <button onclick="executeReforgingAction()" style="padding:10px 20px;border-radius:6px;cursor:pointer;background:${tierCfg.id === 'tier4' ? 'linear-gradient(135deg,#db2777,#9d174d)' : 'linear-gradient(135deg,#d97706,#b45309)'};border:1px solid ${tierCfg.id === 'tier4' ? '#fbcfe8' : '#fde68a'};color:#fff;font-weight:bold;font-size:14px;box-shadow:0 4px 12px rgba(217,119,6,0.38);">
              ⚡ 單次重鑄
            </button>
          </div>
          ${rfCatHtml}
          <div style="border-top:1px solid #374151;padding-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;color:#cbd5e1;">
              <span>自動連洗至</span>
              <select onchange="setReforgeAutoTarget(this.value)" style="background:#111827;border:1px solid #4b5563;color:#f9fafb;border-radius:4px;padding:3px 6px;font-size:12px;">
                <option value="purple" ${_reforgeAutoTargetTier === 'purple' ? 'selected' : ''}>🟣 英雄(紫) 以上</option>
                <option value="gold" ${_reforgeAutoTargetTier === 'gold' ? 'selected' : ''}>🟡 傳說(金) 以上</option>
                <option value="mythic" ${_reforgeAutoTargetTier === 'mythic' ? 'selected' : ''}>🔴 神話(紅) 以上</option>
                <option value="genesis" ${_reforgeAutoTargetTier === 'genesis' ? 'selected' : ''}>🌈 創世(炫金)</option>
              </select>
              <span>上限</span>
              <select onchange="setReforgeAutoMaxRolls(this.value)" style="background:#111827;border:1px solid #4b5563;color:#f9fafb;border-radius:4px;padding:3px 6px;font-size:12px;">
                <option value="10" ${_reforgeAutoMaxRolls === 10 ? 'selected' : ''}>10 次</option>
                <option value="20" ${_reforgeAutoMaxRolls === 20 ? 'selected' : ''}>20 次</option>
                <option value="50" ${_reforgeAutoMaxRolls === 50 ? 'selected' : ''}>50 次</option>
                <option value="100" ${_reforgeAutoMaxRolls === 100 ? 'selected' : ''}>100 次</option>
              </select>
              ${!autoReachable ? `<span style="color:#f87171;font-size:11px;">（目前 T${_reforgeTierNumber(tierCfg.id)} 開不出此目標，請調低目標品階或改用較高檔次）</span>` : ''}
            </div>
            <button onclick="executeAutoReforgeAction()" ${autoReachable ? '' : 'disabled'} style="padding:7px 14px;border-radius:6px;cursor:${autoReachable ? 'pointer' : 'not-allowed'};background:${autoReachable ? 'linear-gradient(135deg,#7c3aed,#5b21b6)' : '#374151'};border:1px solid ${autoReachable ? '#c4b5fd' : '#4b5563'};color:#fff;font-weight:bold;font-size:12px;">
              🔁 自動連洗
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
  `;

  cont.innerHTML = html;
  cont.classList.remove('hidden');
}

// Global expose
if (typeof window !== 'undefined') {
  window.renderReforgeMasterUI = renderReforgeMasterUI;
  window.executeReforgingAction = executeReforgingAction;
  window.executeAutoReforgeAction = executeAutoReforgeAction;
  window.applyPendingReforge = applyPendingReforge;
  window.discardPendingReforge = discardPendingReforge;
  window.getReforgePending = getReforgePending;
  window.setReforgeAutoTarget = setReforgeAutoTarget;
  window.setReforgeAutoMaxRolls = setReforgeAutoMaxRolls;
  window.setReforgeWeaponFocus = setReforgeWeaponFocus;
  window.toggleReforgeCatalyst = toggleReforgeCatalyst;
  window.toggleReforgeCodex = toggleReforgeCodex;
  window.upgradeLegacyReforgeAffixes = upgradeLegacyReforgeAffixes;
  window.countLegacyReforgeItems = countLegacyReforgeItems;
  window.getReforgeMaxSlots = getReforgeMaxSlots;
  window.getReforgeMaxTier = getReforgeMaxTier;
  window.isReforgeTierAllowedForItem = isReforgeTierAllowedForItem;
  window.getReforgeResonance = getReforgeResonance;
  window.selectReforgeItem = selectReforgeItem;
  window.selectReforgeTier = selectReforgeTier;
  window.toggleReforgeLock = toggleReforgeLock;
  window.getReforgeTargetItem = getReforgeTargetItem;
  try {
    Object.defineProperty(window, '_reforgeSelectedTier', {
      configurable: true,
      get: function () { return _reforgeSelectedTier; },
      set: function (v) { if (REFORGE_TIERS[v]) { _reforgePreferredTier = v; _reforgeSelectedTier = v; } }
    });
  } catch (e) { window._reforgeSelectedTier = _reforgeSelectedTier; }
  window._reforgeLockedIndices = _reforgeLockedIndices;
  window.REFORGE_TIER_META = REFORGE_TIER_META;
  window.REFORGE_TIERS = REFORGE_TIERS;
  window.REFORGE_AFFIX_POOLS = REFORGE_AFFIX_POOLS;
}


// ============================================================
// ============================================================
// 🏰 奇岩攻城戰 (Giran Siege) 地圖資料與出怪池 (DB.maps & DB.mobs 注入)
// ============================================================
(function initGiranSiegeData() {
  function ensureGiranData() {
    if (typeof DB === 'undefined') return;
    if (!DB.maps) DB.maps = {};
    if (!DB.mobs) DB.mobs = {};
    if (!DB.towns) DB.towns = {};

    // 1. 奇岩攻城守軍與建築 (完整 siege 結構)
    if (!DB.mobs['giran_gate']) {
      DB.mobs['giran_gate'] = {
        n: '奇岩城門', lv: 1, s: 'L', hp: 60000, curHp: 60000,
        ac: 10, mr: 0, dr: 6, atkSpd: 2, dmg: [0, 0], db: 0, hit: 0,
        beh: '被動', race: '建築', boss: true, siegeEnemy: true,
        siege: { fixed: true, hp: 60000, ac: 10, mr: 0, dr: 6 },
        spr: '241', exp: 10000, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['giran_tower']) {
      DB.mobs['giran_tower'] = {
        n: '奇岩守護塔', lv: 1, s: 'L', hp: 50000, curHp: 50000,
        ac: 10, mr: 0, dr: 10, atkSpd: 2, dmg: [0, 0], db: 0, hit: 0,
        beh: '被動', race: '建築', boss: true, siegeEnemy: true,
        siege: { fixed: true, hpPerLv: 500, hp: 50000, ac: 10, mr: 0, dr: 10 },
        spr: '240', exp: 50000, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['giran_guard']) {
      DB.mobs['giran_guard'] = {
        n: '奇岩守衛', lv: 55, s: 'S', hp: 3000, curHp: 3000,
        ac: -20, mr: 30, atkSpd: 1.0, dmg: [1, 12], db: 55, hit: 35,
        beh: '主動', race: '人形', siegeEnemy: true,
        siege: { hpC: 45, acBase: -20, mrBase: 30, dmgSides: 12, hitBase: 10 },
        spr: '1254', exp: 3500, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['giran_archer']) {
      DB.mobs['giran_archer'] = {
        n: '奇岩巡守', lv: 55, s: 'S', hp: 2400, curHp: 2400,
        ac: -15, mr: 35, atkSpd: 1.0, dmg: [1, 10], db: 55, hit: 40,
        beh: '主動', ranged: true, race: '人形', siegeEnemy: true,
        siege: { hpC: 35, acBase: -15, mrBase: 35, dmgSides: 10, hitBase: 15 },
        spr: '1256', exp: 3200, goldMin: 0, goldMax: 0
      };
    }
    if (!DB.mobs['giran_mage']) {
      DB.mobs['giran_mage'] = {
        n: '奇岩法師', lv: 55, s: 'S', hp: 2000, curHp: 2000,
        ac: -10, mr: 50, atkSpd: 1.2, dmg: [1, 15], db: 55, hit: 30,
        beh: '主動', magic: true, race: '人形', siegeEnemy: true,
        siege: { hpC: 30, acBase: -10, mrBase: 50, dmgSides: 15, hitBase: 10 },
        spr: '1278', exp: 3800, goldMin: 0, goldMax: 0
      };
    }

    // 2. 出怪池注入 (強制寫入)
    DB.maps['giran_outer'] = ['giran_guard', 'giran_archer', 'giran_mage', 'giran_gate'];
    DB.maps['giran_inner'] = ['giran_guard', 'giran_archer', 'giran_mage', 'giran_tower'];

    // 3. 奇岩城堡內殿城鎮資料
    if (!DB.towns['town_giran_castle']) {
      DB.towns['town_giran_castle'] = {
        id: 'town_giran_castle',
        n: '奇岩城',
        title: '奇岩城內殿',
        npcs: [
          { id: 'npc_reforge_master', n: '重鑄大師 · 朵林', title: '奇岩重鑄所', type: 'craft', spr: '1768' },
          { id: 'npc_randisi', n: '藍迪西', title: '雜貨商人', type: 'shop', spr: '1256' },
          { id: 'npc_baojin', n: '寶金', title: '倉庫', type: 'warehouse', spr: '1307' },
          { id: 'npc_giran_guard_captain', n: '奇岩守衛隊長', title: '城堡護衛', type: 'castleguard', spr: '3858' },
          { id: 'npc_hert', n: '赫特', title: '魔物追蹤', type: 'quest', spr: '1049' },
          { id: 'npc_esti', n: '依詩蒂', title: '血盟管理', type: 'pledge', spr: '3227' }
        ]
      };
    }

    // 4. 動畫別名支援
    if (typeof MOB_ANIM_NAMES !== 'undefined') {
      MOB_ANIM_NAMES.add('奇岩守衛');
      MOB_ANIM_NAMES.add('奇岩巡守');
      MOB_ANIM_NAMES.add('奇岩法師');
      MOB_ANIM_NAMES.add('奇岩城門');
      MOB_ANIM_NAMES.add('奇岩守護塔');
    }
    if (typeof MOB_ANIM_ALIAS !== 'undefined') {
      MOB_ANIM_ALIAS['奇岩守衛'] = '玩家男騎士';
      MOB_ANIM_ALIAS['奇岩巡守'] = '玩家男妖精';
      MOB_ANIM_ALIAS['奇岩法師'] = '玩家男法師';
      MOB_ANIM_ALIAS['奇岩城門'] = '肯特城門';
      MOB_ANIM_ALIAS['奇岩守護塔'] = '肯特守護塔';
    }
    if (typeof MOB_ANIM_BAKED_SHADOW !== 'undefined') {
      MOB_ANIM_BAKED_SHADOW.add('奇岩城門');
    }

    // 5. 背景備份
    if (typeof SPECIAL_AREA_BG !== 'undefined') {
      SPECIAL_AREA_BG['giran_outer'] = 'assets/area/1920x1080/肯特外門區.webp';
      SPECIAL_AREA_BG['giran_inner'] = 'assets/area/1920x1080/肯特內城.webp';
      SPECIAL_AREA_BG['town_giran_castle'] = 'assets/area/1920x1080/肯特內城.webp';
    }
  }

  // 立即執行 (同步)，不等待 DOMContentLoaded
  ensureGiranData();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureGiranData);
  }
  window.ensureGiranData = ensureGiranData;
})();
