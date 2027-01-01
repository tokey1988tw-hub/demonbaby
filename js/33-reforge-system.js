// ============================================================
// js/33-reforge-system.js — 💰 奇岩黑市重鑄所 4.0（神話開端 v4.65.20）
//   • 七階品階：一般(白)→罕見(綠)→稀有(藍)→英雄(紫)→傳說(金)→神話(紅)→創世(炫金)
//   • 品階×祝福槽位與檔位限制：普通1槽T1｜罕見～稀有1/2槽T2｜英雄～傳說2/3槽T3｜神話3/4槽T4（內衣暫豁免）
//   • 雙軌鎖定倍率：金幣 ×1/2/4/8、材料與創世能量 ×1/2/3/4；10抽保底綁定裝備UID＋檔位
//   • 創世能量計量池：專責 T4 太初重鑄（傳說精粹1 / 龍心·死神氣息·吉爾塔斯思念5）
//   • 神聖祝福儀式（罕見以上可用；英雄以上含光龍材料）與天然祝福轉移（30%金幣免材，防鍛造繼承繞道）
//   • 舊存檔超槽封印＋品階壓制＋一次性免費改選＆素材補償拆解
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

// 🏷️ 重鑄所 3.0 裝備靜態品階表（絕不因 bless/attr/強化值跳階）
const REFORGE_GRADE_META = {
  normal:   { key: 'normal',   label: '普通', badge: '【普通·白】', color: '#e5e7eb', borderColor: '#6b7280', rank: 1, baseSlots: 1, blessSlots: 1, maxTier: 1, maxAffixTier: 'purple' },
  uncommon: { key: 'uncommon', label: '罕見', badge: '【罕見·綠】', color: '#4ade80', borderColor: '#22c55e', rank: 2, baseSlots: 1, blessSlots: 2, maxTier: 2, maxAffixTier: 'gold' },
  rare:     { key: 'rare',     label: '稀有', badge: '【稀有·藍】', color: '#60a5fa', borderColor: '#3b82f6', rank: 3, baseSlots: 1, blessSlots: 2, maxTier: 2, maxAffixTier: 'gold' },
  hero:     { key: 'hero',     label: '英雄', badge: '【英雄·紫】', color: '#c084fc', borderColor: '#a855f7', rank: 4, baseSlots: 2, blessSlots: 3, maxTier: 3, maxAffixTier: 'genesis' },
  legend:   { key: 'legend',   label: '傳說', badge: '【傳說·金】', color: '#fbbf24', borderColor: '#f59e0b', rank: 5, baseSlots: 2, blessSlots: 3, maxTier: 3, maxAffixTier: 'genesis' },
  mythic:   { key: 'mythic',   label: '神話', badge: '【神話·紅】', color: '#fda4af', borderColor: '#f43f5e', rank: 6, baseSlots: 3, blessSlots: 4, maxTier: 4, maxAffixTier: 'genesis' },
  exempt:   { key: 'exempt',   label: '豁免', badge: '【內衣豁免】', color: '#93c5fd', borderColor: '#38bdf8', rank: 5, baseSlots: 3, blessSlots: 3, maxTier: 4, maxAffixTier: 'genesis' }
};

// ⚡ 創世能量統一計量池（專責 T4 太初重鑄；光龍之魂保留給祝福儀式，不列入注入）
const GENESIS_ENERGY_SOURCES = [
  { id: 'mat_grade_legend_core', name: '傳說神兵精粹', points: 1, color: '#fbbf24' },
  { id: 'mat_halpas_heart',      name: '哈爾巴斯之心', points: 5, color: '#e879f9' },
  { id: 'mat_reaper_breath',     name: '死神的氣息',   points: 5, color: '#fb7185' },
  { id: 'mat_giltas_thought',    name: '吉爾塔斯的思念', points: 5, color: '#c084fc' }
];

// ✨ 神聖祝福儀式（罕見以上可用；英雄以上含光龍材料；100% 成功、不爆裝、不洗強化／詞綴；防繞道標記 blessSrc）
const REFORGE_BLESS_RITE_CONFIG = {
  uncommon: {
    grade: 'uncommon',
    label: '罕見（綠）',
    gold: 3000000,
    transferGold: 900000,
    materials: [
      { id: 'mat_black_blood',        name: '黑色血痕',     count: 100 },
      { id: 'sherine_crystal',        name: '席琳結晶',     count: 30 },
      { id: 'mat_grade_rare_essence', name: '稀有武器精華', count: 3 }
    ],
    classicMaterials: [
      { id: 'mat_black_blood',        name: '黑色血痕',     count: 100 },
      { id: 'mat_grade_rare_essence', name: '稀有武器精華', count: 6 },
      { id: 'new_item_150',           name: '魔法寶石',     count: 30 }
    ]
  },
  rare: {
    grade: 'rare',
    label: '稀有（藍）',
    gold: 10000000,
    transferGold: 3000000,
    materials: [
      { id: 'mat_grade_rare_essence', name: '稀有武器精華', count: 10 },
      { id: 'sherine_crystal',        name: '席琳結晶',     count: 80 },
      { id: 'mat_black_blood',        name: '黑色血痕',     count: 200 }
    ],
    classicMaterials: [
      { id: 'mat_grade_rare_essence', name: '稀有武器精華', count: 15 },
      { id: 'mat_grade_hero_soul',    name: '英雄武器之魂', count: 3 },
      { id: 'mat_black_blood',        name: '黑色血痕',     count: 200 }
    ]
  },
  hero: {
    grade: 'hero',
    label: '英雄（紫）',
    gold: 30000000,
    transferGold: 9000000,
    materials: [
      { id: 'mat_grade_hero_soul', name: '英雄武器之魂', count: 10 },
      { id: 'sherine_crystal',     name: '席琳結晶',     count: 200 },
      { id: 'mat_aurakia_scale',   name: '光龍的鱗片',   count: 2 }
    ],
    classicMaterials: [
      { id: 'mat_grade_hero_soul',    name: '英雄武器之魂', count: 15 },
      { id: 'mat_grade_rare_essence', name: '稀有武器精華', count: 20 },
      { id: 'mat_aurakia_scale',      name: '光龍的鱗片',   count: 2 }
    ]
  },
  legend: {
    grade: 'legend',
    label: '傳說（金）',
    gold: 100000000,
    transferGold: 30000000,
    materials: [
      { id: 'mat_grade_legend_core', name: '傳說神兵精粹', count: 5 },
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 50 },
      { id: 'mat_aurakia_scale',     name: '光龍的鱗片',   count: 5 },
      { id: 'mat_aurakia_essence',   name: '光龍的精粹',   count: 3 }
    ],
    classicMaterials: [
      { id: 'mat_grade_legend_core', name: '傳說神兵精粹', count: 7 },
      { id: 'mat_grade_hero_soul',   name: '英雄武器之魂', count: 15 },
      { id: 'mat_aurakia_scale',     name: '光龍的鱗片',   count: 5 },
      { id: 'mat_aurakia_essence',   name: '光龍的精粹',   count: 3 }
    ]
  },
  mythic: {
    grade: 'mythic',
    label: '神話（紅）',
    gold: 1000000000,
    transferGold: 300000000,
    materials: [
      { id: 'mat_grade_legend_core', name: '傳說神兵精粹', count: 10 },
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 200 },
      { id: 'mat_aurakia_soul',      name: '光龍之魂',     count: 1 },
      { id: 'mat_aurakia_scale',     name: '光龍的鱗片',   count: 10 }
    ],
    classicMaterials: [
      { id: 'mat_grade_legend_core', name: '傳說神兵精粹', count: 15 },
      { id: 'mat_grade_hero_soul',   name: '英雄武器之魂', count: 40 },
      { id: 'mat_aurakia_soul',      name: '光龍之魂',     count: 1 },
      { id: 'mat_aurakia_scale',     name: '光龍的鱗片',   count: 10 }
    ]
  }
};

const REFORGE_TIERS = {
  tier1: {
    id: 'tier1',
    name: '初級重鑄',
    shortDesc: '全階可用・普通上限',
    color: '#e5e7eb',
    gold: 50000,
    materials: [
      { id: 'new_item_150', name: '魔法寶石', count: 5, altId: 'mat_rough_stone', altName: '原石碎片', altCount: 10 },
      { id: 'new_item_195', name: '精靈玉', count: 3 }
    ],
    classicMaterials: [
      { id: 'new_item_150', name: '魔法寶石', count: 5, altId: 'mat_rough_stone', altName: '原石碎片', altCount: 10 },
      { id: 'new_item_195', name: '精靈玉', count: 3 }
    ],
    genesisEnergy: 0,
    probs: { white: 0.55, green: 0.34, blue: 0.09, purple: 0.02 },
    pityKey: null, pityMax: 0, pityTier: null
  },
  tier2: {
    id: 'tier2',
    name: '席琳血祭重鑄',
    shortDesc: '罕見／稀有以上',
    color: '#60a5fa',
    gold: 500000,
    materials: [
      { id: 'sherine_crystal', name: '席琳結晶', count: 20 },
      { id: 'mat_black_blood', name: '黑色血痕', count: 50 },
      { id: 'mat_grade_rare_essence', name: '稀有武器精華', count: 1 }
    ],
    classicMaterials: [
      { id: 'mat_black_blood', name: '黑色血痕', count: 50 },
      { id: 'mat_grade_rare_essence', name: '稀有武器精華', count: 3 },
      { id: 'mat_grade_hero_soul', name: '英雄武器之魂', count: 1 }
    ],
    genesisEnergy: 0,
    probs: { green: 0.40, blue: 0.38, purple: 0.19, gold: 0.03 },
    pityKey: null, pityMax: 0, pityTier: null
  },
  tier3: {
    id: 'tier3',
    name: '瘋狂席琳·神話重鑄',
    shortDesc: '英雄／傳說以上・10抽保底',
    color: '#ef4444',
    gold: 3000000,
    materials: [
      { id: 'sherine_crystal', name: '席琳結晶', count: 50 },
      { id: 'mat_crack_core', name: '龜裂之核', count: 150 },
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 10 },
      { id: 'mat_grade_hero_soul', name: '英雄武器之魂', count: 2 }
    ],
    classicMaterials: [
      { id: 'mat_crack_core', name: '龜裂之核', count: 150 },
      { id: 'mat_grade_hero_soul', name: '英雄武器之魂', count: 8 },
      { id: 'mat_grade_legend_core', name: '傳說神兵精粹', count: 1 }
    ],
    genesisEnergy: 0,
    probs: { purple: 0.35, gold: 0.40, mythic: 0.22, genesis: 0.03 },
    pityKey: 'tier3', pityMax: 10, pityTier: 'mythic'
  },
  tier4: {
    id: 'tier4',
    name: '🌟 創世神話·太初重鑄',
    shortDesc: '神話專屬・10抽必出創世',
    color: '#f472b6',
    gold: 30000000,
    materials: [
      { id: 'sherine_crystal', name: '席琳結晶', count: 120 },
      { id: 'sherine_crystal_relic', name: '遺物席琳結晶', count: 25 }
    ],
    classicMaterials: [
      { id: 'mat_grade_hero_soul', name: '英雄武器之魂', count: 15 },
      { id: 'mat_grade_legend_core', name: '傳說神兵精粹', count: 2 }
    ],
    genesisEnergy: 1,
    probs: { gold: 0.35, mythic: 0.48, genesis: 0.17 },
    pityKey: 'tier4', pityMax: 10, pityTier: 'genesis'
  }
};

const REFORGE_WEAPON_FOCUS_META = {
  melee:  { label: '⚔️ 物理近戰', desc: '只抽近戰物理＋共通詞綴（排除魔導與純遠程）', color: '#f97316' },
  ranged: { label: '🏹 遠程射手', desc: '只抽遠程物理＋共通詞綴（排除魔導與純近戰）', color: '#38bdf8' },
  magic:  { label: '🔮 魔導法術', desc: '只抽魔導法術＋共通詞綴（絕不歪出物理詞綴）', color: '#c084fc' },
  all:    { label: '🌌 全系自由', desc: '開放全部 17 種武器詞綴（適合雙修魔劍流派）', color: '#fde047' }
};

// 💎 重鑄 4.0 第一階段全詞綴池（武器 17 種／防具 9 種／飾品 8 種＝共 34 種；依實際 8 防具＋8 飾品校準，搭 DR-Stack 全身軟衰減）
const REFORGE_AFFIX_POOLS = {
  weapon: [
    // === 物理系（近戰／遠程共通與專精） ===
    {
      key: 'physDmgBonus', name: '💥 巨力狂瀾', type: 'weapon', focus: 'phys',
      white:   { val: 10,  text: '物理傷害 +10' },
      green:   { val: 20,  text: '物理傷害 +20' },
      blue:    { val: 38,  text: '物理傷害 +38' },
      purple:  { val: 75,  text: '物理傷害 +75' },
      gold:    { val: 150, text: '物理傷害 +150' },
      mythic:  { val: 300, text: '物理傷害 +300' },
      genesis: { val: 480, text: '物理傷害 +480' }
    },
    {
      key: 'physDmgPct', name: '🔥 物理終極增幅', type: 'weapon', focus: 'phys',
      white:   { val: 5,   text: '物理最終傷害 +5%（獨立乘區）' },
      green:   { val: 10,  text: '物理最終傷害 +10%（獨立乘區）' },
      blue:    { val: 18,  text: '物理最終傷害 +18%（獨立乘區）' },
      purple:  { val: 35,  text: '物理最終傷害 +35%（獨立乘區）' },
      gold:    { val: 65,  text: '物理最終傷害 +65%（獨立乘區）' },
      mythic:  { val: 105, text: '物理最終傷害 +105%（獨立乘區）' },
      genesis: { val: 150, text: '物理最終傷害 +150%（獨立乘區）' }
    },
    {
      key: 'strScaleDmg', name: '👑 力拔山河', type: 'weapon', focus: 'melee',
      white:   { coef: 0.2,  text: '附加 [分段力量 × 0.2] 近戰傷害（推演至 500）' },
      green:   { coef: 0.35, text: '附加 [分段力量 × 0.35] 近戰傷害（推演至 500）' },
      blue:    { coef: 0.7,  text: '附加 [分段力量 × 0.7] 近戰傷害（推演至 500）' },
      purple:  { coef: 1.3,  text: '附加 [分段力量 × 1.3] 近戰傷害（推演至 500）' },
      gold:    { coef: 2.2,  text: '附加 [分段力量 × 2.2] 近戰傷害（推演至 500）' },
      mythic:  { coef: 3.6,  text: '附加 [分段力量 × 3.6] 近戰傷害（推演至 500）' },
      genesis: { coef: 5.2,  text: '附加 [分段力量 × 5.2] 近戰傷害（推演至 500）' }
    },
    {
      key: 'dexScaleDmg', name: '🎯 極速穿心', type: 'weapon', focus: 'ranged',
      white:   { coef: 0.2,  text: '附加 [分段敏捷 × 0.2] 遠程傷害（推演至 500）' },
      green:   { coef: 0.35, text: '附加 [分段敏捷 × 0.35] 遠程傷害（推演至 500）' },
      blue:    { coef: 0.7,  text: '附加 [分段敏捷 × 0.7] 遠程傷害（推演至 500）' },
      purple:  { coef: 1.3,  text: '附加 [分段敏捷 × 1.3] 遠程傷害（推演至 500）' },
      gold:    { coef: 2.2,  text: '附加 [分段敏捷 × 2.2] 遠程傷害（推演至 500）' },
      mythic:  { coef: 3.6,  text: '附加 [分段敏捷 × 3.6] 遠程傷害（推演至 500）' },
      genesis: { coef: 5.2,  text: '附加 [分段敏捷 × 5.2] 遠程傷害（推演至 500）' }
    },
    {
      key: 'physCritRate', name: '💀 屠戮之眼', type: 'weapon', focus: 'phys',
      white:   { val: 3,  text: '物理爆擊率 +3%' },
      green:   { val: 5,  text: '物理爆擊率 +5%' },
      blue:    { val: 8,  text: '物理爆擊率 +8%' },
      purple:  { val: 12, text: '物理爆擊率 +12%' },
      gold:    { val: 17, text: '物理爆擊率 +17%' },
      mythic:  { val: 23, text: '物理爆擊率 +23%' },
      genesis: { val: 30, text: '物理爆擊率 +30%' }
    },
    {
      key: 'physCritDmg', name: '🩸 崩天裂地', type: 'weapon', focus: 'phys',
      white:   { val: 15,  text: '物理爆擊傷害 +15%' },
      green:   { val: 30,  text: '物理爆擊傷害 +30%' },
      blue:    { val: 55,  text: '物理爆擊傷害 +55%' },
      purple:  { val: 95,  text: '物理爆擊傷害 +95%' },
      gold:    { val: 160, text: '物理爆擊傷害 +160%' },
      mythic:  { val: 255, text: '物理爆擊傷害 +255%' },
      genesis: { val: 380, text: '物理爆擊傷害 +380%' }
    },
    {
      key: 'trueDmgPierce', name: '🗡️ 開天闢地', type: 'weapon', focus: 'phys',
      white:   { val: 2,  pierce: 4,  val2: 0,  text: '常駐硬皮穿透 +4，命中 +2' },
      green:   { val: 3,  pierce: 7,  val2: 0,  text: '常駐硬皮穿透 +7，命中 +3' },
      blue:    { val: 4,  pierce: 10, val2: 0,  text: '常駐硬皮穿透 +10，命中 +4' },
      purple:  { val: 6,  pierce: 14, val2: 0,  text: '常駐硬皮穿透 +14，命中 +6' },
      gold:    { val: 8,  pierce: 18, val2: 0,  text: '常駐硬皮穿透 +18，命中 +8' },
      mythic:  { val: 10, pierce: 23, val2: 6,  text: '常駐硬皮穿透 +23，命中 +10，最終傷害 +6%' },
      genesis: { val: 12, pierce: 28, val2: 10, text: '常駐硬皮穿透 +28，命中 +12，最終傷害 +10%' }
    },
    {
      key: 'sunderStrike', name: '🔨 裂甲碎鋒', type: 'weapon', focus: 'phys',
      white:   { chance: 20, stacks: 1, cap: 4, icdTicks: 15, dmgPct: 2,  text: '命中 20% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +2%' },
      green:   { chance: 25, stacks: 1, cap: 4, icdTicks: 15, dmgPct: 3,  text: '命中 25% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +3%' },
      blue:    { chance: 30, stacks: 1, cap: 4, icdTicks: 13, dmgPct: 4,  text: '命中 30% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +4%' },
      purple:  { chance: 40, stacks: 1, cap: 4, icdTicks: 12, dmgPct: 6,  text: '命中 40% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +6%' },
      gold:    { chance: 50, stacks: 1, cap: 4, icdTicks: 10, dmgPct: 8,  text: '命中 50% 施加 1 層碎甲（上限 4），對碎甲目標物傷 +8%' },
      mythic:  { chance: 60, stacks: 1, cap: 5, icdTicks: 10, dmgPct: 11, text: '命中 60% 施加 1 層碎甲（上限擴至 5），對碎甲目標物傷 +11%' },
      genesis: { chance: 60, stacks: 2, cap: 6, icdTicks: 10, dmgPct: 15, text: '命中 60% 施加 2 層碎甲（上限擴至 6），對碎甲目標物傷 +15%' }
    },
    {
      key: 'comboRate', name: '🌪️ 狂風連斬', type: 'weapon', focus: 'phys',
      white:   { val: 3,  val2: 3,  text: '物理爆擊率 +3%，攻擊速度 +3%' },
      green:   { val: 5,  val2: 5,  text: '物理爆擊率 +5%，攻擊速度 +5%' },
      blue:    { val: 7,  val2: 8,  text: '物理爆擊率 +7%，攻擊速度 +8%' },
      purple:  { val: 10, val2: 12, text: '物理爆擊率 +10%，攻擊速度 +12%' },
      gold:    { val: 13, val2: 16, text: '物理爆擊率 +13%，攻擊速度 +16%' },
      mythic:  { val: 16, val2: 22, text: '物理爆擊率 +16%，攻擊速度 +22%' },
      genesis: { val: 20, val2: 28, text: '物理爆擊率 +20%，攻擊速度 +28%' }
    },

    // === 魔導法術系（專為法師／幻術士／魔導武器打造，爆發與 AOE 特化） ===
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
      white:   { val: 5,   text: '魔法最終傷害 +5%（獨立乘區）' },
      green:   { val: 10,  text: '魔法最終傷害 +10%（獨立乘區）' },
      blue:    { val: 16,  text: '魔法最終傷害 +16%（獨立乘區）' },
      purple:  { val: 30,  text: '魔法最終傷害 +30%（獨立乘區）' },
      gold:    { val: 55,  text: '魔法最終傷害 +55%（獨立乘區）' },
      mythic:  { val: 85,  text: '魔法最終傷害 +85%（獨立乘區）' },
      genesis: { val: 120, text: '魔法最終傷害 +120%（獨立乘區）' }
    },
    {
      key: 'intScaleMagic', name: '🧠 賢者之瞳', type: 'weapon', focus: 'magic',
      white:   { coef: 0.25, val2: 1,  text: '附加 [分段智力 × 0.25] 魔傷，SP +1' },
      green:   { coef: 0.5,  val2: 2,  text: '附加 [分段智力 × 0.5] 魔傷，SP +2' },
      blue:    { coef: 0.85, val2: 3,  text: '附加 [分段智力 × 0.85] 魔傷，SP +3' },
      purple:  { coef: 1.4,  val2: 5,  text: '附加 [分段智力 × 1.4] 魔傷，SP +5' },
      gold:    { coef: 2.1,  val2: 8,  text: '附加 [分段智力 × 2.1] 魔傷，SP +8' },
      mythic:  { coef: 3.0,  val2: 12, text: '附加 [分段智力 × 3.0] 魔傷，SP +12' },
      genesis: { coef: 4.0,  val2: 18, text: '附加 [分段智力 × 4.0] 魔傷，SP +18' }
    },
    {
      key: 'magicCritRate', name: '⚡ 秘法爆裂', type: 'weapon', focus: 'magic',
      white:   { val: 3,  text: '魔法爆擊率 +3%' },
      green:   { val: 5,  text: '魔法爆擊率 +5%' },
      blue:    { val: 8,  text: '魔法爆擊率 +8%' },
      purple:  { val: 12, text: '魔法爆擊率 +12%' },
      gold:    { val: 16, text: '魔法爆擊率 +16%' },
      mythic:  { val: 22, text: '魔法爆擊率 +22%' },
      genesis: { val: 28, text: '魔法爆擊率 +28%' }
    },
    {
      key: 'magicCritDmg', name: '☄️ 星隕審判', type: 'weapon', focus: 'magic',
      white:   { val: 15,  text: '魔法爆擊傷害 +15%' },
      green:   { val: 30,  text: '魔法爆擊傷害 +30%' },
      blue:    { val: 50,  text: '魔法爆擊傷害 +50%' },
      purple:  { val: 90,  text: '魔法爆擊傷害 +90%' },
      gold:    { val: 150, text: '魔法爆擊傷害 +150%' },
      mythic:  { val: 235, text: '魔法爆擊傷害 +235%' },
      genesis: { val: 340, text: '魔法爆擊傷害 +340%' }
    },
    {
      key: 'magicPierce', name: '💠 虛空破魔', type: 'weapon', focus: 'magic',
      white:   { val: 3,  pierce: 4,  text: '無視魔抗 +4%，魔法命中 +3' },
      green:   { val: 6,  pierce: 8,  text: '無視魔抗 +8%，魔法命中 +6' },
      blue:    { val: 10, pierce: 13, text: '無視魔抗 +13%，魔法命中 +10' },
      purple:  { val: 16, pierce: 19, text: '無視魔抗 +19%，魔法命中 +16' },
      gold:    { val: 25, pierce: 27, text: '無視魔抗 +27%，魔法命中 +25' },
      mythic:  { val: 36, pierce: 36, text: '無視魔抗 +36%，魔法命中 +36' },
      genesis: { val: 50, pierce: 45, text: '無視魔抗 +45%，魔法命中 +50' }
    },

    // === 全職業共通神話詞綴 ===
    {
      key: 'bossSlayer', name: '👑 弒神威壓', type: 'weapon', focus: 'all',
      white:   { val: 4,  text: '對頭目最終傷害 +4%' },
      green:   { val: 8,  text: '對頭目最終傷害 +8%' },
      blue:    { val: 13, text: '對頭目最終傷害 +13%' },
      purple:  { val: 20, text: '對頭目最終傷害 +20%' },
      gold:    { val: 28, text: '對頭目最終傷害 +28%' },
      mythic:  { val: 36, text: '對頭目最終傷害 +36%' },
      genesis: { val: 45, text: '對頭目最終傷害 +45%' }
    },
    {
      key: 'vampPct', name: '🩸 嗜血獠牙', type: 'weapon', focus: 'all',
      white:   { val: 0.5, text: '物理／魔法命中吸血 +0.5%' },
      green:   { val: 1.0, text: '物理／魔法命中吸血 +1.0%' },
      blue:    { val: 1.6, text: '物理／魔法命中吸血 +1.6%' },
      purple:  { val: 2.4, text: '物理／魔法命中吸血 +2.4%' },
      gold:    { val: 3.5, text: '物理／魔法命中吸血 +3.5%' },
      mythic:  { val: 4.8, text: '物理／魔法命中吸血 +4.8%' },
      genesis: { val: 6.0, text: '物理／魔法命中吸血 +6.0%' }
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
      white:   { val: 1,   text: '最終承受傷害減少 +1%' },
      green:   { val: 1.5, text: '最終承受傷害減少 +1.5%' },
      blue:    { val: 2.5, text: '最終承受傷害減少 +2.5%' },
      purple:  { val: 3.5, text: '最終承受傷害減少 +3.5%' },
      gold:    { val: 4.5, text: '最終承受傷害減少 +4.5%' },
      mythic:  { val: 5.5, text: '最終承受傷害減少 +5.5%' },
      genesis: { val: 6.5, text: '最終承受傷害減少 +6.5%' }
    },
    {
      key: 'magicDr', name: '✨ 抗魔結界', type: 'armor',
      white:   { val: 2,  val2: 4,  text: '魔防 MR +4，無屬性魔傷減免 +2%' },
      green:   { val: 3,  val2: 8,  text: '魔防 MR +8，無屬性魔傷減免 +3%' },
      blue:    { val: 5,  val2: 15, text: '魔防 MR +15，無屬性魔傷減免 +5%' },
      purple:  { val: 7,  val2: 25, text: '魔防 MR +25，無屬性魔傷減免 +7%' },
      gold:    { val: 9,  val2: 40, text: '魔防 MR +40，無屬性魔傷減免 +9%' },
      mythic:  { val: 11, val2: 62, text: '魔防 MR +62，無屬性魔傷減免 +11%' },
      genesis: { val: 14, val2: 90, text: '魔防 MR +90，無屬性魔傷減免 +14%' }
    },
    {
      key: 'allElemRes', name: '🌈 元素庇護', type: 'armor',
      white:   { val: 3,  text: '地／水／火／風四屬性抗性全 +3' },
      green:   { val: 5,  text: '地／水／火／風四屬性抗性全 +5' },
      blue:    { val: 8,  text: '地／水／火／風四屬性抗性全 +8' },
      purple:  { val: 12, text: '地／水／火／風四屬性抗性全 +12' },
      gold:    { val: 16, text: '地／水／火／風四屬性抗性全 +16' },
      mythic:  { val: 20, text: '地／水／火／風四屬性抗性全 +20' },
      genesis: { val: 24, text: '地／水／火／風四屬性抗性全 +24' }
    },
    {
      key: 'er', name: '💨 幻影迷蹤', type: 'armor',
      white:   { val: 1.5, text: '閃避率 ER +1.5%' },
      green:   { val: 2.5, text: '閃避率 ER +2.5%' },
      blue:    { val: 3.5, text: '閃避率 ER +3.5%' },
      purple:  { val: 5,   text: '閃避率 ER +5%' },
      gold:    { val: 6,   text: '閃避率 ER +6%' },
      mythic:  { val: 7.5, text: '閃避率 ER +7.5%' },
      genesis: { val: 9,   text: '閃避率 ER +9%' }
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
      white:   { val: 2,   text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+2%' },
      green:   { val: 3.5, text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+3.5%' },
      blue:    { val: 5,   text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+5%' },
      purple:  { val: 7,   text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+7%' },
      gold:    { val: 9,   text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+9%' },
      mythic:  { val: 11,  text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+11%' },
      genesis: { val: 13,  text: '全異常抗性（暈眩/凍結/麻痺/沉睡）+13%' }
    },
    {
      key: 'hasteFlow', name: '⚡ 神速律動', type: 'armor',
      white:   { val: 2,  val2: 1,  text: '攻擊速度 +2%，移動速度 +1%' },
      green:   { val: 4,  val2: 2,  text: '攻擊速度 +4%，移動速度 +2%' },
      blue:    { val: 6,  val2: 3,  text: '攻擊速度 +6%，移動速度 +3%' },
      purple:  { val: 9,  val2: 4,  text: '攻擊速度 +9%，移動速度 +4%' },
      gold:    { val: 12, val2: 6,  text: '攻擊速度 +12%，移動速度 +6%' },
      mythic:  { val: 15, val2: 8,  text: '攻擊速度 +15%，移動速度 +8%' },
      genesis: { val: 18, val2: 10, text: '攻擊速度 +18%，移動速度 +10%' }
    }
  ],

  accessory: [
    {
      key: 'bossSlayerAcc', name: '👑 霸主制裁', type: 'accessory',
      white:   { val: 2,  text: '對頭目最終傷害 +2%' },
      green:   { val: 4,  text: '對頭目最終傷害 +4%' },
      blue:    { val: 6,  text: '對頭目最終傷害 +6%' },
      purple:  { val: 9,  text: '對頭目最終傷害 +9%' },
      gold:    { val: 12, text: '對頭目最終傷害 +12%' },
      mythic:  { val: 16, text: '對頭目最終傷害 +16%' },
      genesis: { val: 20, text: '對頭目最終傷害 +20%' }
    },
    {
      key: 'allDmgPct', name: '🔥 神話全能增幅', type: 'accessory',
      white:   { val: 2,   text: '物理與魔法最終傷害 +2%' },
      green:   { val: 3.5, text: '物理與魔法最終傷害 +3.5%' },
      blue:    { val: 5.5, text: '物理與魔法最終傷害 +5.5%' },
      purple:  { val: 8,   text: '物理與魔法最終傷害 +8%' },
      gold:    { val: 11,  text: '物理與魔法最終傷害 +11%' },
      mythic:  { val: 14,  text: '物理與魔法最終傷害 +14%' },
      genesis: { val: 18,  text: '物理與魔法最終傷害 +18%' }
    },
    {
      key: 'dualCrit', name: '💎 雙極爆擊', type: 'accessory',
      white:   { val: 1,   val2: 8,  text: '物／魔爆擊率 +1%，物／魔爆傷 +8%' },
      green:   { val: 2,   val2: 14, text: '物／魔爆擊率 +2%，物／魔爆傷 +14%' },
      blue:    { val: 3,   val2: 22, text: '物／魔爆擊率 +3%，物／魔爆傷 +22%' },
      purple:  { val: 4.5, val2: 32, text: '物／魔爆擊率 +4.5%，物／魔爆傷 +32%' },
      gold:    { val: 6,   val2: 45, text: '物／魔爆擊率 +6%，物／魔爆傷 +45%' },
      mythic:  { val: 8,   val2: 60, text: '物／魔爆擊率 +8%，物／魔爆傷 +60%' },
      genesis: { val: 10,  val2: 75, text: '物／魔爆擊率 +10%，物／魔爆傷 +75%' }
    },
    {
      key: 'allStats', name: '🌟 全能神啟', type: 'accessory',
      white:   { val: 1,  text: '全六維屬性 +1' },
      green:   { val: 2,  text: '全六維屬性 +2' },
      blue:    { val: 4,  text: '全六維屬性 +4' },
      purple:  { val: 7,  text: '全六維屬性 +7' },
      gold:    { val: 11, text: '全六維屬性 +11' },
      mythic:  { val: 16, text: '全六維屬性 +16' },
      genesis: { val: 22, text: '全六維屬性 +22' }
    },
    {
      key: 'mpFlow', name: '💧 魔源湧動', type: 'accessory',
      white:   { val: 60,   val2: 4,   val3: 0,  text: '最大 MP +60，自然回魔 +4' },
      green:   { val: 140,  val2: 8,   val3: 0,  text: '最大 MP +140，自然回魔 +8' },
      blue:    { val: 280,  val2: 15,  val3: 0,  text: '最大 MP +280，自然回魔 +15' },
      purple:  { val: 550,  val2: 26,  val3: 2,  text: '最大 MP +550，自然回魔 +26，技能耗魔 -2%' },
      gold:    { val: 1100, val2: 42,  val3: 4,  text: '最大 MP +1,100，自然回魔 +42，技能耗魔 -4%' },
      mythic:  { val: 2000, val2: 65,  val3: 7,  text: '最大 MP +2,000，自然回魔 +65，技能耗魔 -7%' },
      genesis: { val: 3500, val2: 100, val3: 10, text: '最大 MP +3,500，自然回魔 +100，技能耗魔 -10%' }
    },
    {
      key: 'goldDrop', name: '💰 黃金律法', type: 'accessory',
      white:   { val: 5,  text: '金幣掉落 +5%' },
      green:   { val: 10, text: '金幣掉落 +10%' },
      blue:    { val: 16, text: '金幣掉落 +16%' },
      purple:  { val: 22, text: '金幣掉落 +22%' },
      gold:    { val: 29, text: '金幣掉落 +29%' },
      mythic:  { val: 37, text: '金幣掉落 +37%' },
      genesis: { val: 45, text: '金幣掉落 +45%' }
    },
    {
      key: 'expGain', name: '📜 天道眷顧', type: 'accessory',
      white:   { val: 3,  text: '經驗值獲得 +3%' },
      green:   { val: 6,  text: '經驗值獲得 +6%' },
      blue:    { val: 9,  text: '經驗值獲得 +9%' },
      purple:  { val: 13, text: '經驗值獲得 +13%' },
      gold:    { val: 17, text: '經驗值獲得 +17%' },
      mythic:  { val: 21, text: '經驗值獲得 +21%' },
      genesis: { val: 25, text: '經驗值獲得 +25%' }
    },
    {
      key: 'dropRate', name: '🍀 尋寶秘術', type: 'accessory',
      white:   { val: 3,  text: '掉寶率提升 +3%' },
      green:   { val: 6,  text: '掉寶率提升 +6%' },
      blue:    { val: 10, text: '掉寶率提升 +10%' },
      purple:  { val: 14, text: '掉寶率提升 +14%' },
      gold:    { val: 19, text: '掉寶率提升 +19%' },
      mythic:  { val: 24, text: '掉寶率提升 +24%' },
      genesis: { val: 30, text: '掉寶率提升 +30%' }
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

// 🏷️ 重鑄所 3.0 單一真相品階判定（絕不因 bless/anc/attr/強化值跳階；內衣暫豁免）
function getReforgeGrade(item, d) {
  if (!item) return 'normal';
  let def = d || (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
  if (def.slot === 'tshirt') return 'exempt';
  if (def.type === 'wpn' && !def.isArrow && !def.relic && typeof getWeaponGrade === 'function') {
    let wg = getWeaponGrade(item);
    if (wg && REFORGE_GRADE_META[wg]) return wg;
  }
  if (def.mythic) return 'mythic';
  if (def.legend || def.relic) return 'legend';
  if (def.set) return 'hero';
  return 'normal';
}

function getReforgeGradeMeta(item, d) {
  let g = (typeof item === 'string' && REFORGE_GRADE_META[item]) ? item : getReforgeGrade(item, d);
  return REFORGE_GRADE_META[g] || REFORGE_GRADE_META.normal;
}

// 🌟 重鑄槽數上限（品階 × 祝福）：普通1｜罕見～稀有 1/2｜英雄～傳說 2/3｜神話 3/4｜內衣豁免 3
function getReforgeMaxSlots(item) {
  if (!item) return 3;
  let gm = getReforgeGradeMeta(item);
  return (item.bless === true) ? gm.blessSlots : gm.baseSlots;
}

// 🛡️ 重鑄檔位上限（普通T1｜罕見～稀有T2｜英雄～傳說T3｜神話T4｜內衣豁免T4）
const _REFORGE_TIER_NUM = { tier1: 1, tier2: 2, tier3: 3, tier4: 4 };
function _reforgeTierNumber(tierKey) {
  return Object.prototype.hasOwnProperty.call(_REFORGE_TIER_NUM, tierKey) ? _REFORGE_TIER_NUM[tierKey] : 4;
}
function getReforgeMaxTier(item) {
  if (!item) return 4;
  return getReforgeGradeMeta(item).maxTier || 1;
}
function getReforgeMaxAffixTier(item) {
  if (!item) return 'genesis';
  return getReforgeGradeMeta(item).maxAffixTier || 'purple';
}
function isReforgeTierAllowedForItem(item, tierKey) {
  return _reforgeTierNumber(tierKey) <= getReforgeMaxTier(item);
}
function _reforgeTierRequiredGradeLabel(tierKey) {
  let num = _reforgeTierNumber(tierKey);
  if (num >= 4) return '【神話・紅】裝備';
  if (num === 3) return '【英雄・紫】以上裝備';
  if (num === 2) return '【罕見・綠】以上裝備';
  return '';
}
function _reforgeTierBlockedReason(item, tierKey) {
  let maxTier = getReforgeMaxTier(item);
  let maxCfg = REFORGE_TIERS['tier' + maxTier] || REFORGE_TIERS.tier1;
  let gm = getReforgeGradeMeta(item);
  let reqLabel = _reforgeTierRequiredGradeLabel(tierKey);
  return `此 ${gm.badge} 最高僅開放至【${_reforgeTierDisplayName(maxCfg)}】（T${maxTier}）！${reqLabel ? `需使用 ${reqLabel} 才可解鎖此重鑄檔位。` : ''}`;
}
function _clampSelectedReforgeTierForItem(item) {
  if (!item) return;
  let maxTier = getReforgeMaxTier(item);
  let targetNum = Math.min(_reforgeTierNumber(_reforgePreferredTier), maxTier);
  let nextKey = 'tier' + targetNum;
  if (REFORGE_TIERS[nextKey]) _reforgeSelectedTier = nextKey;
}

// 🔒 舊存檔詞綴「超槽封印 ＋ 品階壓制」單一真相引擎（02 數值引擎、33 UI、10 Tooltip 共用）
function _clampAffixToMaxTier(aff, maxTierKey) {
  if (!aff || !aff.key) return aff;
  let maxRank = _reforgeTierRank(maxTierKey);
  let curRank = _reforgeTierRank(aff.tier);
  if (curRank <= maxRank) return aff;
  let def = _findAffixDefByKey(aff.key);
  if (!def || !def[maxTierKey]) {
    let ratio = Math.max(0.15, Math.min(0.85, (maxRank + 1) / (curRank + 1)));
    let scaleInt = v => (Number(v) > 0 ? Math.max(1, Math.round(Number(v) * ratio)) : 0);
    let scaleFlt = v => (Number(v) > 0 ? Math.max(0.1, Math.round(Number(v) * ratio * 100) / 100) : 0);
    let tierLbl = (REFORGE_TIER_META[maxTierKey] && REFORGE_TIER_META[maxTierKey].label) || maxTierKey;
    return Object.assign({}, aff, {
      tier: maxTierKey,
      val: scaleInt(aff.val),
      val2: scaleInt(aff.val2),
      val3: scaleInt(aff.val3),
      coef: scaleFlt(aff.coef),
      pierce: scaleInt(aff.pierce),
      text: `${aff.text || aff.name || aff.key}（已壓制至${tierLbl}）`,
      _clampedFrom: aff.tier
    });
  }
  let clamped = _buildAffixObj(def, maxTierKey);
  clamped._clampedFrom = aff.tier;
  return clamped;
}

// 📖 單一真相即時查表：以 REFORGE_AFFIX_POOLS 同品階定義解析最新數值與文案（舊存檔免重洗即時套用）
function resolveCanonicalReforgeAffix(aff) {
  if (!aff || !aff.key || !aff.tier) return aff;
  let def = _findAffixDefByKey(aff.key);
  if (!def || !def[aff.tier]) return aff;
  let built = _buildAffixObj(def, aff.tier, !!aff.v3New);
  if (aff._clampedFrom) built._clampedFrom = aff._clampedFrom;
  return built;
}

function getReforgeSlotStates(item) {
  let raw = (item && Array.isArray(item.reforgeAffixes)) ? item.reforgeAffixes : [];
  let maxSlots = getReforgeMaxSlots(item);
  let maxAffixTier = getReforgeMaxAffixTier(item);
  let maxAffixRank = _reforgeTierRank(maxAffixTier);
  let activeSet = new Set();

  if (raw.length <= maxSlots) {
    for (let i = 0; i < raw.length; i++) if (raw[i] && raw[i].key) activeSet.add(i);
  } else {
    // 優先採用玩家自選的啟用槽位（仍有效者）
    if (Array.isArray(item.reforgeActiveSlots)) {
      for (let idx of item.reforgeActiveSlots) {
        if (activeSet.size >= maxSlots) break;
        if (Number.isInteger(idx) && idx >= 0 && idx < raw.length && raw[idx] && raw[idx].key) activeSet.add(idx);
      }
    }
    // 預設自動挑品階最高的前 maxSlots 條（同品階依原本順序）
    if (activeSet.size < maxSlots) {
      let ranked = raw.map((a, idx) => ({ idx, rank: a && a.key ? _reforgeTierRank(a.tier) : -1 }))
        .filter(x => x.rank >= 0 && !activeSet.has(x.idx))
        .sort((a, b) => (b.rank - a.rank) || (a.idx - b.idx));
      for (let r of ranked) {
        if (activeSet.size >= maxSlots) break;
        activeSet.add(r.idx);
      }
    }
  }

  let states = raw.map((aff, idx) => {
    if (!aff || !aff.key) return { idx, aff: null, active: false, sealed: false, clamped: false, effAff: null, canDismantle: false };
    let active = activeSet.has(idx);
    let sealed = !active;
    let clamped = _reforgeTierRank(aff.tier) > maxAffixRank;
    let effAff = active ? (clamped ? _clampAffixToMaxTier(aff, maxAffixTier) : resolveCanonicalReforgeAffix(aff)) : null;
    let canDismantle = (sealed || clamped) && !aff.v3New;
    return { idx, aff, active, sealed, clamped, effAff, canDismantle };
  });

  return {
    maxSlots,
    maxAffixTier,
    hasOverflow: raw.length > maxSlots,
    hasSealed: states.some(s => s.sealed),
    hasClamped: states.some(s => s.clamped),
    states
  };
}

function getEffectiveReforgeAffixes(item) {
  if (!item || !Array.isArray(item.reforgeAffixes) || !item.reforgeAffixes.length) return [];
  return getReforgeSlotStates(item).states.filter(s => s.active && s.effAff).map(s => s.effAff);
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

// 🔒 重鑄所 3.0 雙軌鎖定倍率：金幣 ×1/2/4/8；材料與創世能量 ×1/2/3/4（僅計入目前啟用槽位）
function _reforgeLockCount(item) {
  let target = item || getReforgeTargetItem();
  let maxLocks = Math.max(0, getReforgeMaxSlots(target) - 1);
  if (maxLocks <= 0 || !target) return 0;
  let states = getReforgeSlotStates(target).states;
  let activeLocked = 0;
  for (let s of states) {
    if (s && s.active && s.aff && _reforgeLockedIndices[s.idx]) activeLocked++;
  }
  return Math.min(maxLocks, activeLocked);
}
function _reforgeGoldLockMultiplier(item) {
  return Math.pow(2, _reforgeLockCount(item));
}
function _reforgeMatLockMultiplier(item) {
  return 1 + _reforgeLockCount(item);
}
function _reforgeLockMultiplier(item) {
  return _reforgeGoldLockMultiplier(item);
}

// ⚡ 創世能量計量池讀寫與手動注入（絕不自動誤扣玩家背包核心）
function getGenesisEnergy() {
  if (typeof player === 'undefined' || !player) return 0;
  return Math.max(0, Math.floor(Number(player.genesisEnergy) || 0));
}
function _addGenesisEnergy(delta) {
  if (typeof player === 'undefined' || !player) return 0;
  player.genesisEnergy = Math.max(0, getGenesisEnergy() + Math.floor(Number(delta) || 0));
  return player.genesisEnergy;
}
function injectGenesisEnergy(itemId, qty) {
  let src = GENESIS_ENERGY_SOURCES.find(s => s.id === itemId);
  if (!src) return false;
  let n = Math.max(1, Math.floor(Number(qty) || 1));
  let have = countPlayerItem(src.id);
  if (have < n) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`【${src.name}】數量不足（持有 ${have}，需要 ${n}）。`);
    return false;
  }
  if ((n >= 5 || src.points >= 5) && typeof confirm === 'function') {
    if (!confirm(`⚡ 確定消耗【${src.name}】×${n}，轉換為 +${src.points * n} 點創世能量？\n（轉換後無法退回原素材）`)) return false;
  }
  const _run = () => {
    if (!consumePlayerItem(src.id, n)) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('素材扣除失敗，能量注入已取消。');
      return false;
    }
    let gained = src.points * n;
    let total = _addGenesisEnergy(gained);
    if (typeof logSys === 'function') {
      logSys(`<span class="text-pink-300 font-bold">⚡【創世能量注入】</span>消耗【${src.name}】×${n}，獲得 <b>+${gained}</b> 點創世能量（目前：${total} 點）。`);
    }
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    renderReforgeMasterUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('注入創世能量', _run) : _run();
}

// ✨ 舊詞綴一次性免費改選啟用槽位（超槽封印時允許自選啟用哪幾條）
function selectLegacyActiveSlot(slotIdx) {
  if (_getReforgePendingRaw()) {
    if (typeof alertSysMsg === 'function') alertSysMsg('請先套用或放棄待確認的重鑄結果，再改選啟用槽位！');
    return false;
  }
  let item = getReforgeTargetItem();
  if (!item || !Array.isArray(item.reforgeAffixes)) return false;
  let info = getReforgeSlotStates(item);
  if (!info.hasSealed) return false;
  if (item.reforgeFreePickUsed) {
    if (typeof alertSysMsg === 'function') alertSysMsg('此裝備已使用過一次性免費改選啟用槽位。');
    return false;
  }
  let targetState = info.states[slotIdx];
  if (!targetState || !targetState.sealed || !targetState.aff) return false;
  let activeIndices = info.states.filter(s => s.active).map(s => s.idx);
  if (!activeIndices.length) return false;
  // 替換掉目前啟用中品階最低（同品階最末位）的槽位
  let dropIdx = activeIndices.slice().sort((a, b) => (_reforgeTierRank(item.reforgeAffixes[a].tier) - _reforgeTierRank(item.reforgeAffixes[b].tier)) || (b - a))[0];
  let nextActive = activeIndices.filter(i => i !== dropIdx).concat([slotIdx]).sort((a, b) => a - b);
  if (typeof confirm === 'function') {
    let addName = item.reforgeAffixes[slotIdx].name;
    let dropName = item.reforgeAffixes[dropIdx].name;
    if (!confirm(`確定啟用【${addName}】並封印【${dropName}】？\n（每件裝備僅提供一次免費改選機會，改選後將重置目前鎖定狀態）`)) return false;
  }
  const _run = () => {
    if (_getReforgePendingRaw() || getReforgeTargetItem() !== item || item.reforgeFreePickUsed) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('裝備狀態已變更，改選啟用槽位已取消。');
      return false;
    }
    let now = getReforgeSlotStates(item).states[slotIdx];
    if (!now || !now.sealed || now.aff !== targetState.aff) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('詞綴狀態已變更，改選啟用槽位已取消。');
      return false;
    }
    item.reforgeActiveSlots = nextActive;
    item.reforgeFreePickUsed = true;
    _reforgeLockedIndices = {};
    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    renderReforgeMasterUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('改選啟用重鑄槽', _run) : _run();
}

// ♻️ 一次性補償拆解（拆除受封印或受品階壓制的舊詞綴，退還對應檔位單抽素材 ×3）
function _giveReforgeCompItem(itemId, count) {
  if (!player || !itemId || count <= 0) return;
  if (typeof gainItem === 'function') {
    gainItem(itemId, count);
    return;
  }
  if (!Array.isArray(player.inv)) player.inv = [];
  let ex = player.inv.find(i => i && i.id === itemId && !i.en && !i.bless && !i.attr && !i.anc);
  if (ex) ex.cnt = (Number(ex.cnt) || 1) + count;
  else player.inv.push({ uid: 'cmp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), id: itemId, cnt: count });
}
function dismantleLegacySealedAffix(slotIdx) {
  if (_getReforgePendingRaw()) {
    if (typeof alertSysMsg === 'function') alertSysMsg('請先套用或放棄待確認的重鑄結果，再進行補償拆解！');
    return false;
  }
  let item = getReforgeTargetItem();
  if (!item || !Array.isArray(item.reforgeAffixes)) return false;
  let info = getReforgeSlotStates(item);
  let st = info.states[slotIdx];
  if (!st || !st.aff || !st.canDismantle) return false;
  let tierKey = st.aff.tier === 'genesis' ? 'tier4' : (st.aff.tier === 'mythic' ? 'tier3' : (st.aff.tier === 'gold' ? 'tier2' : 'tier1'));
  let cfg = REFORGE_TIERS[tierKey] || REFORGE_TIERS.tier1;
  let compMats = _reforgeTierMaterials(cfg).map(m => ({ id: m.id, name: m.name, count: m.count * 3 }));
  let compEnergy = (cfg.genesisEnergy || 0) * 3;
  let compGold = Math.floor((cfg.gold || 0) * 3);
  let summary = [`金幣 ${compGold.toLocaleString()}`].concat(compMats.map(m => `${m.name}×${m.count}`)).concat(compEnergy > 0 ? [`創世能量×${compEnergy}`] : []).join('、');
  if (typeof confirm === 'function') {
    if (!confirm(`確定拆除受限制詞綴【${st.aff.name}】（${(REFORGE_TIER_META[st.aff.tier] || {}).badge || st.aff.tier}）？\n將退還補償：${summary}\n（拆除後無法復原）`)) return false;
  }
  const _run = () => {
    if (_getReforgePendingRaw() || getReforgeTargetItem() !== item) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('請先處理待確認的重鑄結果，補償拆解已取消。');
      return false;
    }
    let now = getReforgeSlotStates(item).states[slotIdx];
    if (!now || !now.aff || now.aff !== st.aff || !now.canDismantle) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('詞綴狀態已變更，補償拆解已取消。');
      return false;
    }
    let removed = item.reforgeAffixes.splice(slotIdx, 1)[0];
    if (Array.isArray(item.reforgeActiveSlots)) {
      item.reforgeActiveSlots = item.reforgeActiveSlots.filter(i => i !== slotIdx).map(i => (i > slotIdx ? i - 1 : i));
    }
    _reforgeLockedIndices = {};
    player.gold = (player.gold || 0) + compGold;
    compMats.forEach(m => _giveReforgeCompItem(m.id, m.count));
    if (compEnergy > 0) _addGenesisEnergy(compEnergy);
    if (typeof logSys === 'function') {
      logSys(`<span class="text-emerald-300 font-bold">♻️【重鑄補償拆解】</span>已拆除【${removed.name}】，獲得補償：${summary}。`);
    }
    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    renderReforgeMasterUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('舊詞綴補償拆解', _run) : _run();
}

// ✨ 路線 A：神聖祝福儀式（罕見以上可用；英雄以上含光龍材料；100% 成功、不爆裝、不洗強化／詞綴）
function _blessRiteMaterials(cfg) {
  if (!cfg) return [];
  if (typeof isClassicDeSherine === 'function' && isClassicDeSherine() && Array.isArray(cfg.classicMaterials)) {
    return cfg.classicMaterials;
  }
  return cfg.materials || [];
}
function canItemBlessRite(item) {
  if (!item || item.bless === true) return false;
  let g = getReforgeGrade(item);
  return !!REFORGE_BLESS_RITE_CONFIG[g];
}
function executeBlessingRite() {
  let item = getReforgeTargetItem();
  if (!item) return false;
  if (getReforgePending(item)) {
    if (typeof alertSysMsg === 'function') alertSysMsg('此裝備尚有待確認的重鑄結果，請先套用或放棄再進行祝福儀式！');
    return false;
  }
  if (item.bless === true) {
    if (typeof alertSysMsg === 'function') alertSysMsg('此裝備已具備祝福屬性！');
    return false;
  }
  let g = getReforgeGrade(item);
  let cfg = REFORGE_BLESS_RITE_CONFIG[g];
  if (!cfg) {
    if (typeof alertSysMsg === 'function') alertSysMsg('僅【罕見・綠】以上品階裝備可進行神聖祝福儀式（普通裝備祝福不額外開槽）。');
    return false;
  }
  if ((player.gold || 0) < cfg.gold) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`金幣不足！需要 ${cfg.gold.toLocaleString()} 金幣。`);
    return false;
  }
  let mats = _blessRiteMaterials(cfg);
  for (let m of mats) {
    let have = countPlayerItem(m.id);
    if (have < m.count) {
      if (typeof alertSysMsg === 'function') alertSysMsg(`材料不足！缺少【${m.name}】×${m.count}（目前持有：${have}）。`);
      return false;
    }
  }
  let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
  let full = (item.en ? '+' + item.en + ' ' : '') + (d.n || item.id);
  if (typeof confirm === 'function') {
    let matTxt = mats.map(m => `${m.name}×${m.count}`).join('、');
    if (!confirm(`✨ 確定為【${full}】進行神聖祝福儀式？\n消耗：金幣 ${cfg.gold.toLocaleString()}、${matTxt}\n• 100% 成功，不爆裝、不洗掉強化與詞綴\n• 立即解鎖祝福重鑄槽（若原有封印槽將同步解封）\n• 儀式祝福不可當鍛造基底繼承祝福，也不可作為轉移祭品`)) return false;
  }
  const _run = () => {
    if (getReforgeTargetItem() !== item || item.bless === true || getReforgePending(item)) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('裝備狀態已變更，祝福儀式已取消。');
      return false;
    }
    if ((player.gold || 0) < cfg.gold) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣不足，儀式已取消。');
      return false;
    }
    player.gold -= cfg.gold;
    for (let m of mats) {
      if (!consumePlayerItem(m.id, m.count)) {
        if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort(`材料【${m.name}】扣除失敗，儀式已取消。`);
        return false;
      }
    }
    item.bless = true;
    item.blessSrc = 'rite';
    delete item.reforgeActiveSlots;
    if (typeof playSfx === 'function') {
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
        try { playSfx('enchant'); } catch (e) {}
      }
    }
    if (typeof logSys === 'function') {
      logSys(`<span class="c-blessed font-bold">✨【神聖祝福儀式】</span>【${full}】沐浴光龍聖輝，成功獲得祝福！重鑄槽上限提升至 <b>${getReforgeMaxSlots(item)}</b> 格！`);
    }
    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    renderReforgeMasterUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('神聖祝福儀式', _run) : _run();
}

// 🔁 路線 B：天然祝福轉移（罕見以上可用・免儀式材料・金幣 30%；消耗同品階同大類天然祝福裝，排除已鑲嵌遺物石者並低價值優先排序）
function _donorValueScore(it) {
  if (!it) return 0;
  return (Number(it.en) || 0) * 100
    + (Array.isArray(it.reforgeAffixes) ? it.reforgeAffixes.length * 40 : 0)
    + (Number(it.relicStar) || 0) * 80
    + (Number(it.qualityTier) || 0) * 60
    + (it.anc ? 30 : 0)
    + (it.attr ? 20 : 0)
    + (it.seteff ? 50 : 0);
}
function getBlessTransferCandidates(targetItem) {
  if (!targetItem || !canItemBlessRite(targetItem) || !player || !Array.isArray(player.inv)) return [];
  let tGrade = getReforgeGrade(targetItem);
  let tType = getItemReforgeType(targetItem);
  return player.inv.filter(it => {
    if (!it || !it.uid || it.lock) return false;
    if (it.uid === targetItem.uid) return false;
    if (it.bless !== true || it.blessSrc) return false;   // 🔒 僅限天然祝福（rite/transfer 不可當祭品）
    if (Array.isArray(it.relicStones) && it.relicStones.length > 0) return false;   // 🔒 保護已鑲嵌遺物石之裝備
    if ((_getReforgePendingRaw() || {}).uid === it.uid) return false;   // 🔒 保護尚有待確認重鑄結果之裝備
    if (getItemReforgeType(it) !== tType) return false;
    if (getReforgeGrade(it) !== tGrade) return false;
    return true;
  }).sort((a, b) => _donorValueScore(a) - _donorValueScore(b));
}
function executeBlessTransfer(donorUid) {
  let item = getReforgeTargetItem();
  if (!item || !canItemBlessRite(item)) return false;
  if (getReforgePending(item)) {
    if (typeof alertSysMsg === 'function') alertSysMsg('此裝備尚有待確認的重鑄結果，請先套用或放棄再進行祝福轉移！');
    return false;
  }
  let g = getReforgeGrade(item);
  let cfg = REFORGE_BLESS_RITE_CONFIG[g];
  if (!cfg) return false;
  let donor = getBlessTransferCandidates(item).find(x => x.uid === donorUid);
  if (!donor) {
    if (typeof alertSysMsg === 'function') alertSysMsg('找不到符合條件的天然祝福祭品裝備（須為背包內未鎖定、未鑲嵌遺物石、同品階同大類之天然祝福裝）。');
    return false;
  }
  let costGold = cfg.transferGold;
  if ((player.gold || 0) < costGold) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`金幣不足！天然祝福轉移需要 ${costGold.toLocaleString()} 金幣。`);
    return false;
  }
  let dT = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
  let dD = (typeof DB !== 'undefined' && DB.items && DB.items[donor.id]) || {};
  let tFull = (item.en ? '+' + item.en + ' ' : '') + (dT.n || item.id);
  let dFull = (donor.en ? '+' + donor.en + ' ' : '') + (dD.n || donor.id);
  let warnParts = [];
  if ((donor.en || 0) > 0) warnParts.push(`強化 +${donor.en}`);
  if (Array.isArray(donor.reforgeAffixes) && donor.reforgeAffixes.length > 0) warnParts.push(`重鑄詞綴 ${donor.reforgeAffixes.length} 條`);
  if ((donor.relicStar || 0) > 0) warnParts.push(`遺物突破 ${donor.relicStar}★`);
  if ((donor.qualityTier || 0) > 0) warnParts.push(`品質升階 T${donor.qualityTier}`);
  if (donor.anc) warnParts.push('遠古銘刻');
  if (donor.attr) warnParts.push('屬性附魔');
  if (donor.seteff) warnParts.push('套裝詞綴');
  let extraWarn = warnParts.length
    ? `\n⚠️ 注意：祭品裝備帶有【${warnParts.join('、')}】，轉移後將永久銷毀！` : '';
  if (typeof confirm === 'function') {
    if (!confirm(`🔁 確定消耗天然祝福【${dFull}】將祝福轉移至【${tFull}】？\n消耗：金幣 ${costGold.toLocaleString()}（免任何光龍與鍛造素材）${extraWarn}\n• 轉移後的祝福不可當鍛造基底繼承祝福，也不可再次轉移`)) return false;
  }
  const _run = () => {
    if (getReforgeTargetItem() !== item || item.bless === true || getReforgePending(item)) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('裝備狀態已變更，祝福轉移已取消。');
      return false;
    }
    let idx = (player.inv || []).findIndex(x => x && x.uid === donorUid && !x.lock && x.bless === true && !x.blessSrc && !(Array.isArray(x.relicStones) && x.relicStones.length > 0) && (_getReforgePendingRaw() || {}).uid !== x.uid);
    if (idx < 0) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('找不到有效祭品裝備，祝福轉移已取消。');
      return false;
    }
    if ((player.gold || 0) < costGold) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣不足，祝福轉移已取消。');
      return false;
    }
    player.gold -= costGold;
    let st = player.inv[idx];
    if ((Number(st.cnt) || 1) > 1) st.cnt -= 1;
    else player.inv.splice(idx, 1);
    item.bless = true;
    item.blessSrc = 'transfer';
    delete item.reforgeActiveSlots;
    if (typeof playSfx === 'function') {
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
        try { playSfx('enchant'); } catch (e) {}
      }
    }
    if (typeof logSys === 'function') {
      logSys(`<span class="c-blessed font-bold">🔁【天然祝福轉移】</span>消耗【${dFull}】，成功將祝福轉移至【${tFull}】！重鑄槽上限提升至 <b>${getReforgeMaxSlots(item)}</b> 格！`);
    }
    if (typeof calcStats === 'function') calcStats();
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
    renderReforgeMasterUI();
    return true;
  };
  return (typeof runItemTransaction === 'function') ? runItemTransaction('天然祝福轉移', _run) : _run();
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
  if ((td.val || 0) !== (aff.val || 0)) return true;
  if ((td.val2 || 0) !== (aff.val2 || 0)) return true;
  if ((td.val3 || 0) !== (aff.val3 || 0)) return true;
  if ((td.coef || 0) !== (aff.coef || 0)) return true;
  if ((td.pierce || 0) !== (aff.pierce || 0)) return true;
  if (td.chance != null && (td.chance || 0) !== (aff.chance || 0)) return true;
  if (td.stacks != null && (td.stacks || 0) !== (aff.stacks || 0)) return true;
  if (td.cap != null && (td.cap || 0) !== (aff.cap || 0)) return true;
  if (td.icdTicks != null && (td.icdTicks || 0) !== (aff.icdTicks || 0)) return true;
  if (td.dmgPct != null && (td.dmgPct || 0) !== (aff.dmgPct || 0)) return true;
  if (td.text && aff.text !== td.text) return true;
  if (def.name && aff.name !== def.name) return true;
  return false;
}

function _getLiveValidReforgePending() {
  let rawP = _getReforgePendingRaw();
  if (!rawP || typeof player === 'undefined' || !player) return null;
  let candidates = [];
  if (player.eq) {
    for (let k in player.eq) {
      if (player.eq[k]) candidates.push(player.eq[k]);
    }
  }
  if (Array.isArray(player.inv)) {
    for (let it of player.inv) {
      if (it) candidates.push(it);
    }
  }
  let matched = candidates.some(it => {
    if ((it.uid || it.id) !== rawP.uid) return false;
    if (rawP.itemId && rawP.itemId !== it.id) return false;
    if (rawP.baseSig && rawP.baseSig !== _reforgeItemPendingSig(it)) return false;
    return true;
  });
  if (!matched) {
    _setReforgePending(null);
    return null;
  }
  return rawP;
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
  if (_getLiveValidReforgePending()) {
    if (typeof alertSysMsg === 'function') alertSysMsg('請先套用或放棄待確認的重鑄結果，再執行數值同步！');
    return 0;
  }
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
      if (td.chance != null) aff.chance = td.chance;
      if (td.stacks != null) aff.stacks = td.stacks;
      if (td.cap != null) aff.cap = td.cap;
      if (td.icdTicks != null) aff.icdTicks = td.icdTicks;
      if (td.dmgPct != null) aff.dmgPct = td.dmgPct;
      aff.text = td.text;
      touched = true;
      upgradedAffs++;
    });
    if (touched) upgradedItems++;
  }
  if (upgradedItems > 0) {
    try { if (typeof playSfx === 'function') playSfx('enchant'); } catch (e) {}
    if (typeof logSys === 'function') {
      logSys(`<span class="text-amber-300 font-bold">⬆️【重鑄 4.0 數值同步】</span>已免費將身上 <b>${upgradedItems}</b> 件裝備共 <b>${upgradedAffs}</b> 條詞綴文案與數值同步至最新平衡表！`);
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

// 🔥 重鑄所 3.0 保底計數器（綁定裝備本體 item.reforgePity，跟隨裝備轉移不共用，並平滑遷移舊存檔保底）
function _ensureItemUid(item) {
  if (!item || typeof item !== 'object') return '';
  if (!item.uid) {
    item.uid = (typeof uid === 'function') ? uid() : ('rf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));
  }
  return item.uid;
}
function _reforgePityStorageKey(pityKey, item) {
  let target = item || getReforgeTargetItem();
  let idKey = target ? (_ensureItemUid(target) || target.id) : '_global';
  return `${idKey}::${pityKey}`;
}
function _getReforgePity(pityKey, item) {
  if (!pityKey || typeof player === 'undefined' || !player) return 0;
  let target = item || getReforgeTargetItem();
  if (target && target.reforgePity && typeof target.reforgePity === 'object' && Object.prototype.hasOwnProperty.call(target.reforgePity, pityKey)) {
    return Math.max(0, Math.floor(Number(target.reforgePity[pityKey]) || 0));
  }
  if (player._reforgeItemPity && typeof player._reforgeItemPity === 'object') {
    let sk = _reforgePityStorageKey(pityKey, target);
    if (Object.prototype.hasOwnProperty.call(player._reforgeItemPity, sk)) {
      return Math.max(0, Math.floor(Number(player._reforgeItemPity[sk]) || 0));
    }
    if (target && target.id && Object.prototype.hasOwnProperty.call(player._reforgeItemPity, `${target.id}::${pityKey}`)) {
      return Math.max(0, Math.floor(Number(player._reforgeItemPity[`${target.id}::${pityKey}`]) || 0));
    }
  }
  // 舊存檔全域保底平滑顯示（尚未轉移前先顯示原進度，實際首抽時一次性轉移給該裝備並清除舊全域鍵）
  if (player._reforgePity && typeof player._reforgePity === 'object' && Number(player._reforgePity[pityKey]) > 0) {
    return Math.max(0, Math.floor(Number(player._reforgePity[pityKey]) || 0));
  }
  return 0;
}

function _setReforgePity(pityKey, val, item) {
  if (!pityKey || typeof player === 'undefined' || !player) return;
  let target = item || getReforgeTargetItem();
  let cleanVal = Math.max(0, Math.floor(Number(val) || 0));
  if (target && typeof target === 'object') {
    _ensureItemUid(target);
    if (!target.reforgePity || typeof target.reforgePity !== 'object') target.reforgePity = {};
    target.reforgePity[pityKey] = cleanVal;
    if (player._reforgeItemPity && typeof player._reforgeItemPity === 'object') {
      delete player._reforgeItemPity[`${target.uid}::${pityKey}`];
      if (target.id) delete player._reforgeItemPity[`${target.id}::${pityKey}`];
    }
  } else {
    if (!player._reforgeItemPity || typeof player._reforgeItemPity !== 'object') player._reforgeItemPity = {};
    player._reforgeItemPity[_reforgePityStorageKey(pityKey, target)] = cleanVal;
  }
  // 一次性消費舊全域保底鍵，防止多件裝備重複繼承
  if (player._reforgePity && typeof player._reforgePity === 'object' && Object.prototype.hasOwnProperty.call(player._reforgePity, pityKey)) {
    delete player._reforgePity[pityKey];
  }
}

// 💰 新舊對比暫存區 & 自動連洗設定
let _reforgePending = null;   // { uid, itemId, baseSig, newAffixes, lockedIndices, rollsCount, hitTarget, targetTier, tierKey, pityTriggered }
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

function _reforgeHitTarget(affixes, targetTier, lockedPos) {
  let needRank = _reforgeTierRank(targetTier);
  let lkMap = lockedPos || (affixes && affixes._lockedPos) || _reforgeLockedIndices;
  for (let i = 0; i < (affixes || []).length; i++) {
    if (lkMap && lkMap[i]) continue;
    if (affixes[i] && _reforgeTierRank(affixes[i].tier) >= needRank) return true;
  }
  return false;
}

function _reforgeTierMaterials(tierCfg) {
  if (!tierCfg) return [];
  if (typeof isClassicDeSherine === 'function' && isClassicDeSherine() && Array.isArray(tierCfg.classicMaterials)) {
    return tierCfg.classicMaterials;
  }
  return (typeof classicResolveReqList === 'function') ? classicResolveReqList(tierCfg.materials) : (tierCfg.materials || []);
}

function _reforgeTierDisplayName(tierCfg) {
  if (!tierCfg) return '';
  if (typeof isClassicDeSherine === 'function' && isClassicDeSherine()) {
    if (tierCfg.id === 'tier2') return '高階英雄重鑄';
    if (tierCfg.id === 'tier3') return '終極傳說·神話重鑄';
  }
  return tierCfg.name;
}

function _reforgeCheckResources(tierCfg, goldMult, matMult) {
  let gMult = Math.max(1, Number(goldMult) || 1);
  let mMult = Math.max(1, Number(matMult != null ? matMult : gMult) || 1);
  let requiredGold = tierCfg.gold * gMult;
  if ((player.gold || 0) < requiredGold) {
    return { ok: false, error: '金幣不足！需要 ' + requiredGold.toLocaleString() + ' 金幣。' };
  }
  for (let mat of _reforgeTierMaterials(tierCfg)) {
    let have = countPlayerItem(mat.id, mat.altId);
    let need = mat.count * mMult;
    if (have < need) {
      return { ok: false, error: '材料不足！缺少 ' + mat.name + ' ×' + need + '（目前持有：' + have + '）。' };
    }
  }
  let needEnergy = (tierCfg.genesisEnergy || 0) * mMult;
  if (needEnergy > 0) {
    let haveEnergy = getGenesisEnergy();
    if (haveEnergy < needEnergy) {
      return { ok: false, error: '創世能量不足！需要 ' + needEnergy + ' 點（目前持有：' + haveEnergy + ' 點，請先於上方「創世能量池」注入核心素材）。' };
    }
  }
  return { ok: true, gold: requiredGold, energy: needEnergy };
}

function _reforgeDeductResources(tierCfg, goldMult, matMult, rollsCount) {
  let gMult = Math.max(1, Number(goldMult) || 1);
  let mMult = Math.max(1, Number(matMult != null ? matMult : gMult) || 1);
  let runs = Math.max(1, Math.floor(Number(rollsCount) || 1));
  let requiredGold = tierCfg.gold * gMult * runs;
  if ((player.gold || 0) < requiredGold) {
    if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣不足，重鑄已取消。');
    return 0;
  }
  let needEnergy = (tierCfg.genesisEnergy || 0) * mMult * runs;
  if (needEnergy > 0 && getGenesisEnergy() < needEnergy) {
    if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('創世能量不足，重鑄已取消。');
    return 0;
  }
  player.gold -= requiredGold;
  for (let mat of _reforgeTierMaterials(tierCfg)) {
    let need = mat.count * mMult * runs;
    if (!consumePlayerItem(mat.id, need, mat.altId)) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('材料扣除失敗，重鑄已取消。');
      return 0;
    }
  }
  if (needEnergy > 0) _addGenesisEnergy(-needEnergy);
  return requiredGold;
}

function _reforgeCalcMaxAffordableRolls(tierCfg, goldMult, matMult, maxRolls) {
  let gMult = Math.max(1, Number(goldMult) || 1);
  let mMult = Math.max(1, Number(matMult != null ? matMult : gMult) || 1);
  let limit = Math.max(0, Math.floor(Number(maxRolls) || 0));
  if (limit <= 0) return 0;
  let goldPerRoll = tierCfg.gold * gMult;
  if (goldPerRoll > 0) {
    limit = Math.min(limit, Math.floor((player.gold || 0) / goldPerRoll));
  }
  for (let mat of _reforgeTierMaterials(tierCfg)) {
    let needPerRoll = mat.count * mMult;
    if (needPerRoll > 0) {
      let have = countPlayerItem(mat.id, mat.altId);
      limit = Math.min(limit, Math.floor(have / needPerRoll));
    }
  }
  let energyPerRoll = (tierCfg.genesisEnergy || 0) * mMult;
  if (energyPerRoll > 0) {
    limit = Math.min(limit, Math.floor(getGenesisEnergy() / energyPerRoll));
  }
  return Math.max(0, limit);
}

function _buildAffixObj(chosen, rolledTier, isV3New) {
  let tierData = chosen[rolledTier] || chosen.white;
  let obj = {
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
  if (tierData.chance != null) obj.chance = tierData.chance;
  if (tierData.stacks != null) obj.stacks = tierData.stacks;
  if (tierData.cap != null) obj.cap = tierData.cap;
  if (tierData.icdTicks != null) obj.icdTicks = tierData.icdTicks;
  if (tierData.dmgPct != null) obj.dmgPct = tierData.dmgPct;
  if (isV3New) obj.v3New = true;
  return obj;
}

function _clampTierKeyToMax(tierKey, maxTierKey) {
  if (_reforgeTierRank(tierKey) <= _reforgeTierRank(maxTierKey)) return tierKey;
  return maxTierKey;
}

function _reforgeRollCandidate(item, itemType, tierCfg) {
  let pool = _getFilteredAffixPool(itemType, item);
  let existing = Array.isArray(item.reforgeAffixes) ? item.reforgeAffixes : [];
  let maxSlots = getReforgeMaxSlots(item);
  let maxAffixTier = getReforgeMaxAffixTier(item);
  let slotInfo = getReforgeSlotStates(item);
  let activeRaw = slotInfo.states.filter(s => s && s.active && s.aff).map(s => s.idx);
  let newAffixes = [];
  let usedKeys = new Set();
  let unlockedIndices = [];
  let lockedNewPos = {};

  // 先登記所有啟用中鎖定格的 key（以啟用槽順序為準，不假設索引必小於 maxSlots）
  for (let p = 0; p < maxSlots; p++) {
    let rawIdx = activeRaw[p];
    if (rawIdx !== undefined && _reforgeLockedIndices[rawIdx] && existing[rawIdx]) {
      usedKeys.add(existing[rawIdx].key);
    }
  }

  for (let p = 0; p < maxSlots; p++) {
    let rawIdx = activeRaw[p];
    if (rawIdx !== undefined && _reforgeLockedIndices[rawIdx] && existing[rawIdx]) {
      newAffixes.push(Object.assign({}, existing[rawIdx]));
      lockedNewPos[p] = true;
    } else {
      unlockedIndices.push(p);
      let available = pool.filter(x => !usedKeys.has(x.key));
      if (!available.length) available = pool;
      let chosen = available[Math.floor(Math.random() * available.length)];
      usedKeys.add(chosen.key);
      let rolledTier = _clampTierKeyToMax(rollReforgeAffixTier(tierCfg), maxAffixTier);
      newAffixes.push(_buildAffixObj(chosen, rolledTier, true));
    }
  }

  // 🔥 保底機制判定（綁定裝備本體 item.reforgePity＋檔位；tier3 每 10 抽必出神話+；tier4 每 10 抽必出創世）
  let pityTriggered = false;
  if (tierCfg.pityKey && tierCfg.pityMax > 0 && tierCfg.pityTier && unlockedIndices.length > 0) {
    let effPityTier = _clampTierKeyToMax(tierCfg.pityTier, maxAffixTier);
    let pityRank = _reforgeTierRank(effPityTier);
    let alreadyHit = unlockedIndices.some(idx => newAffixes[idx] && _reforgeTierRank(newAffixes[idx].tier) >= pityRank);
    if (alreadyHit) {
      _setReforgePity(tierCfg.pityKey, 0, item);
    } else {
      let nextPity = _getReforgePity(tierCfg.pityKey, item) + 1;
      if (nextPity >= tierCfg.pityMax) {
        // 觸發保底：從未鎖定格隨機挑 1 格直接晉升為保底品階
        let pickSlot = unlockedIndices[Math.floor(Math.random() * unlockedIndices.length)];
        let curAff = newAffixes[pickSlot];
        let def = _findAffixDefByKey(curAff.key);
        if (def) newAffixes[pickSlot] = _buildAffixObj(def, effPityTier, true);
        _setReforgePity(tierCfg.pityKey, 0, item);
        pityTriggered = true;
      } else {
        _setReforgePity(tierCfg.pityKey, nextPity, item);
      }
    }
  }

  newAffixes._pityTriggered = pityTriggered;
  newAffixes._lockedPos = lockedNewPos;
  return newAffixes;
}

// 🔒 P0-1 裝備重鑄快照簽章（若詞綴／品階／祝福／啟用槽在 pending 期間異動，舊 pending 自動失效）
function _reforgeItemPendingSig(item) {
  if (!item) return '';
  let affSig = Array.isArray(item.reforgeAffixes)
    ? item.reforgeAffixes.map(a => a ? `${a.key}:${a.tier}:${a.val || 0}:${a.val2 || 0}:${a.coef || 0}:${a.pierce || 0}:${a.v3New ? 1 : 0}` : '').join('|')
    : '';
  let actSig = Array.isArray(item.reforgeActiveSlots) ? item.reforgeActiveSlots.join(',') : '';
  return `${item.id}|${getReforgeGrade(item)}|${item.bless === true ? 1 : 0}|${getReforgeMaxSlots(item)}|${actSig}|${affSig}`;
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

function _confirmOverwriteRarePending(currentItemUid, willWrite) {
  let curPending = _getReforgePendingRaw();
  if (!curPending) return true;
  let sameItem = curPending.uid === currentItemUid;
  let isRare = _reforgePendingHasRare(curPending);
  if (!sameItem && !willWrite) return true;
  if (sameItem && !isRare) return true;
  if (typeof confirm !== 'function') return true;
  let tag = isRare ? '【神話／創世】' : '尚未決定的';
  let msg = sameItem
    ? '此裝備尚有未套用的' + tag + '待確認重鑄詞綴！\n繼續重鑄將會覆蓋並遺失該次結果，確定要繼續嗎？'
    : '另一件裝備（含已卸下裝備）尚有未套用的' + tag + '待確認重鑄詞綴！\n繼續重鑄將會覆蓋並遺失該次結果，確定要繼續嗎？';
  return !!confirm(msg);
}

function getReforgePending(targetItem) {
  let item = targetItem || getReforgeTargetItem();
  let p = _getReforgePendingRaw();
  _reforgePending = p;
  if (!p || !item) return null;
  let uidVal = item.uid || item.id;
  if (p.uid !== uidVal) return null;
  if (p.itemId && p.itemId !== item.id) return null;
  if (p.baseSig && p.baseSig !== _reforgeItemPendingSig(item)) {
    return null;
  }
  return p;
}

function applyPendingReforge() {
  let item = getReforgeTargetItem();
  let pending = getReforgePending(item);
  if (!item || !pending) {
    let rawP = _getReforgePendingRaw();
    if (item && rawP && rawP.uid === (item.uid || item.id) && rawP.baseSig && rawP.baseSig !== _reforgeItemPendingSig(item)) {
      _setReforgePending(null);
      if (typeof alertSysMsg === 'function') alertSysMsg('裝備狀態在產生結果後已變更，舊的待確認重鑄結果已自動作廢。');
      renderReforgeMasterUI();
    }
    return false;
  }
  // 🛡️ 低階裝備若啟用槽原本帶有舊存檔保留的高階詞綴（神話／創世），覆蓋前二次確認避免再也洗不回來
  let slotInfo = getReforgeSlotStates(item);
  let activeOldAffs = slotInfo.states.filter(s => s && s.active && s.aff).map(s => s.aff);
  let maxTier = getReforgeMaxTier(item);
  let rareMin = _reforgeTierRank('mythic');
  let losingIrreplaceableRare = maxTier < 3 && activeOldAffs.some((oa, idx) => {
    if (!oa || _reforgeTierRank(oa.tier) < rareMin) return false;
    let na = pending.newAffixes[idx];
    return !na || na.key !== oa.key || _reforgeTierRank(na.tier) < _reforgeTierRank(oa.tier);
  });
  if (losingIrreplaceableRare && typeof confirm === 'function') {
    if (!confirm('此低階裝備目前啟用槽保留有舊版【神話／創世】詞綴，套用新結果後將覆蓋且此裝備階級無法再抽回神話／創世詞綴。\n確定要套用新詞綴嗎？')) return false;
  }
  const _run = () => {
    if (getReforgeTargetItem() !== item || _getReforgePendingRaw() !== pending) return false;
    if (pending.baseSig && pending.baseSig !== _reforgeItemPendingSig(item)) {
      _setReforgePending(null);
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('裝備狀態已變更，待確認重鑄結果已作廢。');
      return false;
    }
    // 🛡️ P0-3（方案 A）：保留原本受封印中的舊詞綴於陣列後方（不刪除玩家封印資料、祝福仍可解封）
    let curSlotInfo = getReforgeSlotStates(item);
    let sealedTail = curSlotInfo.states.filter(s => s && s.sealed && s.aff).map(s => Object.assign({}, s.aff));
    let nextActive = pending.newAffixes.map(a => Object.assign({}, a));
    item.reforgeAffixes = nextActive.concat(sealedTail);
    if (sealedTail.length > 0) {
      item.reforgeActiveSlots = nextActive.map((_, idx) => idx);
    } else {
      delete item.reforgeActiveSlots;
    }
    // 🔒 P0-2：套用後將鎖定索引同步映射到新位置 0..nextActive.length-1
    let remappedLocks = {};
    if (pending.lockedIndices && typeof pending.lockedIndices === 'object') {
      for (let k in pending.lockedIndices) {
        let pos = Number(k);
        if (pending.lockedIndices[k] && Number.isInteger(pos) && pos >= 0 && pos < nextActive.length) {
          remappedLocks[pos] = true;
        }
      }
    }
    _reforgeLockedIndices = remappedLocks;
    _setReforgePending(null);
    if (typeof playSfx === 'function') {
      if (typeof _deferItemTransactionEffect !== 'function' || !_deferItemTransactionEffect(playSfx, ['enchant'], true)) {
        try { playSfx('enchant'); } catch (e) {}
      }
    }
    if (typeof logSys === 'function') {
      let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
      let full = (item.en ? '+' + item.en + ' ' : '') + (d.n || item.id);
      let res = getReforgeResonance(getEffectiveReforgeAffixes(item));
      logSys('<span class="text-emerald-300 font-bold">✅【奇岩黑市重鑄所】</span>已套用【' + full + '】的新詞綴！' + (sealedTail.length > 0 ? `（已保留 ${sealedTail.length} 條封印中舊詞綴）` : '') + (res.level > 0 ? ` <span style="color:${res.color};font-weight:bold;">${res.label}</span>` : ''));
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
  let goldMult = _reforgeGoldLockMultiplier(item);
  let matMult = _reforgeMatLockMultiplier(item);
  let chk = _reforgeCheckResources(tierCfg, goldMult, matMult);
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

  let hadUid = !!item.uid;
  _ensureItemUid(item);
  let _pdPre = _getReforgePendingRaw();
  if (!hadUid && _pdPre && _pdPre.uid === item.id && _pdPre.itemId === item.id) _pdPre.uid = item.uid;
  let itemUid = item.uid;
  let pendingAtClick = _getReforgePendingRaw();
  if (!_confirmOverwriteRarePending(itemUid, !!(item.reforgeAffixes && item.reforgeAffixes.length))) return false;

  const _run = () => {
    // 🛡️ 鎖內重驗（M-1）：防止非同步排隊雙擊以過期 pending、鎖定倍率或受限檔位執行
    if (getReforgeTargetItem() !== item || _getReforgePendingRaw() !== pendingAtClick || _reforgeGoldLockMultiplier(item) !== goldMult || _reforgeMatLockMultiplier(item) !== matMult || !isReforgeTierAllowedForItem(item, tierCfg.id)) return false;
    // 🔒 v4.63.0 (N-3)：扣費與重鑄結果包入 runItemTransaction，儲存或倉庫異常時完整回滾
    let spent = _reforgeDeductResources(tierCfg, goldMult, matMult, 1);
    if (!spent && tierCfg.gold * goldMult > 0) return false;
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
        baseSig: _reforgeItemPendingSig(item),
        newAffixes: cleanAffixes,
        lockedIndices: Object.assign({}, newAffixes._lockedPos || {}),
        rollsCount: 1,
        hitTarget: pityHit,
        targetTier: pityHit ? tierCfg.pityTier : null,
        tierKey: tierCfg.id,
        pityTriggered: pityHit,
        stoppedByPity: false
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
      delete item.reforgeActiveSlots;
      if ((_getReforgePendingRaw() || {}).uid === itemUid) _setReforgePending(null);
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

  let goldMult = _reforgeGoldLockMultiplier(item);
  let matMult = _reforgeMatLockMultiplier(item);
  let firstChk = _reforgeCheckResources(tierCfg, goldMult, matMult);
  if (!firstChk.ok) {
    if (typeof alertSysMsg === 'function') alertSysMsg(firstChk.error);
    return false;
  }

  let hadUid = !!item.uid;
  _ensureItemUid(item);
  let _pdPre = _getReforgePendingRaw();
  if (!hadUid && _pdPre && _pdPre.uid === item.id && _pdPre.itemId === item.id) _pdPre.uid = item.uid;
  let itemUid = item.uid;
  let pendingAtClick = _getReforgePendingRaw();
  if (!_confirmOverwriteRarePending(itemUid, !!(item.reforgeAffixes && item.reforgeAffixes.length))) return false;

  let maxRolls = Math.max(1, Math.min(100, Math.floor(Number(_reforgeAutoMaxRolls) || 20)));

  const _run = () => {
    // 🛡️ 鎖內重驗（M-1）：防止非同步排隊雙擊以過期 pending、鎖定倍率或受限檔位執行
    if (getReforgeTargetItem() !== item || _getReforgePendingRaw() !== pendingAtClick || _reforgeGoldLockMultiplier(item) !== goldMult || _reforgeMatLockMultiplier(item) !== matMult || !isReforgeTierAllowedForItem(item, tierCfg.id)) return false;
    // 🚀 v4.63.0 (N-7 + N-3)：先計可負擔上限並於記憶體跑完連洗，再一次性批次扣金幣／倉庫並透過 runItemTransaction 原子落盤
    let affordableRolls = _reforgeCalcMaxAffordableRolls(tierCfg, goldMult, matMult, maxRolls);
    if (affordableRolls <= 0) {
      if (typeof _itemTransactionAbort === 'function') _itemTransactionAbort('金幣、材料或創世能量不足，自動連洗已取消。');
      return false;
    }

    let rollsDone = 0;
    let hit = false;
    let pityHit = false;
    let stoppedByPity = false;
    let lastAffixes = null;
    let stopReason = (affordableRolls < maxRolls) ? '金幣、材料或創世能量耗盡' : '已達上限次數';

    for (let r = 0; r < affordableRolls; r++) {
      rollsDone++;
      lastAffixes = _reforgeRollCandidate(item, itemType, tierCfg);
      if (lastAffixes._pityTriggered) pityHit = true;
      if (_reforgeHitTarget(lastAffixes, targetTier, lastAffixes._lockedPos)) {
        hit = true;
        stopReason = '命中目標品階';
        break;
      }
      if (lastAffixes && lastAffixes._pityTriggered) {
        stoppedByPity = true;
        stopReason = '觸發保底';
        break;
      }
    }

    if (!lastAffixes || rollsDone <= 0) return false;
    let totalGoldSpent = _reforgeDeductResources(tierCfg, goldMult, matMult, rollsDone);
    if (!totalGoldSpent && tierCfg.gold * goldMult * rollsDone > 0) return false;

    let cleanAffixes = lastAffixes.map(a => Object.assign({}, a));
    let hadOld = Array.isArray(item.reforgeAffixes) && item.reforgeAffixes.length > 0;
    let d = (typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
    let full = (item.en ? '+' + item.en + ' ' : '') + (d.n || item.id);
    let targetBadge = REFORGE_TIER_META[targetTier].badge;

    if (hadOld) {
      _setReforgePending({
        uid: itemUid,
        itemId: item.id,
        baseSig: _reforgeItemPendingSig(item),
        newAffixes: cleanAffixes,
        lockedIndices: Object.assign({}, lastAffixes._lockedPos || {}),
        rollsCount: rollsDone,
        hitTarget: hit,
        targetTier: targetTier,
        tierKey: tierCfg.id,
        pityTriggered: pityHit,
        stoppedByPity: stoppedByPity
      });
    } else {
      item.reforgeAffixes = cleanAffixes;
      delete item.reforgeActiveSlots;
      if ((_getReforgePendingRaw() || {}).uid === itemUid) _setReforgePending(null);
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
    let slotInfo = getReforgeSlotStates(targetItem);
    let st = slotInfo.states[slotIndex];
    if (maxLocks <= 0 || !st || !st.active || !st.aff) {
      if (typeof alertSysMsg === 'function') alertSysMsg(maxLocks <= 0 ? '此裝備目前僅有 1 條重鑄槽，無法鎖定詞綴（需較高品階或祝福解鎖多槽）！' : '無法鎖定空槽或封印中的舊詞綴槽！');
      return;
    }
    let currentLocks = _reforgeLockCount(targetItem);
    if (currentLocks >= maxLocks) {
      if (typeof alertSysMsg === 'function') alertSysMsg(`此裝備最多只能鎖定 ${maxLocks} 條詞綴！`);
      return;
    }
    _reforgeLockedIndices[slotIndex] = true;
  }
  renderReforgeMasterUI();
}

let _reforgeShowEnergy = false;
function toggleReforgeEnergyPanel() {
  _reforgeShowEnergy = !_reforgeShowEnergy;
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
  let tierCfg = REFORGE_TIERS[_reforgeSelectedTier] || REFORGE_TIERS.tier1;
  let goldMult = _reforgeGoldLockMultiplier(selectedItem);
  let matMult = _reforgeMatLockMultiplier(selectedItem);
  let finalGoldCost = tierCfg.gold * goldMult;
  let legacyCnt = countLegacyReforgeItems();
  let genesisEnergy = getGenesisEnergy();

  let html = `
  <div style="background:rgba(16,14,22,0.97);border:1px solid #c5a64f;border-radius:8px;padding:14px;color:#f3f4f6;max-width:860px;margin:0 auto;box-shadow:0 8px 32px rgba(0,0,0,0.85);font-family:sans-serif;">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(197,166,79,0.35);padding-bottom:10px;margin-bottom:12px;gap:8px;flex-wrap:wrap;">
      <div>
        <h2 style="margin:0;font-size:19px;color:#fde047;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span>💰 奇岩黑市重鑄所</span>
          <span style="font-size:11px;padding:2px 8px;border-radius:4px;background:linear-gradient(135deg,#701a75,#9d174d);color:#fbcfe8;border:1px solid #f472b6;">🌟 神話時代 3.0</span>
          <span style="font-size:11px;padding:2px 7px;border-radius:4px;background:#4b300d;color:#fde68a;border:1px solid #b45309;">品階×祝福開槽・裝備獨立保底</span>
        </h2>
        <div style="font-size:12px;color:#9ca3af;margin-top:3px;">普通1槽T1｜罕見～稀有1/2槽T2｜英雄～傳說2/3槽T3｜神話3/4槽T4（金幣鎖×2/4/8・材料鎖×2/3/4）</div>
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <button onclick="toggleReforgeEnergyPanel()" style="background:${_reforgeShowEnergy ? '#831843' : '#1f2937'};border:1px solid ${_reforgeShowEnergy ? '#f472b6' : '#a855f7'};color:#fbcfe8;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:12px;font-weight:bold;">⚡ 創世能量：${genesisEnergy}</button>
        <button onclick="toggleReforgeCodex()" style="background:${_reforgeShowCodex ? '#581c87' : '#1f2937'};border:1px solid ${_reforgeShowCodex ? '#e879f9' : '#6b7280'};color:${_reforgeShowCodex ? '#f5d0fe' : '#e5e7eb'};padding:4px 10px;border-radius:4px;cursor:pointer;font-size:12px;font-weight:bold;">📖 ${_reforgeShowCodex ? '收合圖鑑' : '詞綴圖鑑'}</button>
        <button onclick="closeNpcInteraction()" style="background:#374151;border:none;color:#d1d5db;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:12px;">✕ 關閉</button>
      </div>
    </div>
  `;

  // ⚡ 創世能量注入面板（手動展開，或選中 T4 且創世能量不足時自動提示展開）
  let needT4Energy = (tierCfg.genesisEnergy || 0) * matMult;
  if (_reforgeShowEnergy || (tierCfg.id === 'tier4' && needT4Energy > genesisEnergy)) {
    html += `
      <div style="margin-bottom:10px;padding:9px 12px;border-radius:6px;background:rgba(49,17,52,0.72);border:1px solid #f472b6;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
          <div style="font-size:12px;font-weight:bold;color:#fbcfe8;">⚡ 創世能量計量池（目前持有：<span style="color:#fde047;">${genesisEnergy} 點</span>｜專供 T4 太初重鑄）</div>
          <span style="font-size:11px;color:#f9a8d4;">手動注入核心素材，絕不自動扣包（光龍之魂保留給神話祝福儀式）</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:6px;">
          ${GENESIS_ENERGY_SOURCES.map(src => {
            let have = countPlayerItem(src.id);
            return `<div style="background:rgba(15,23,42,0.78);border:1px solid #475569;border-radius:5px;padding:6px 8px;display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div style="min-width:0;">
                <div style="font-size:12px;font-weight:bold;color:${src.color};">${src.name}</div>
                <div style="font-size:10px;color:#cbd5e1;">+${src.points} 點／個（持有 ${have}）</div>
              </div>
              <div style="display:flex;gap:4px;flex-shrink:0;">
                <button type="button" onclick="injectGenesisEnergy('${src.id}',1)" ${have < 1 ? 'disabled' : ''} style="padding:3px 7px;border-radius:4px;cursor:${have < 1 ? 'not-allowed' : 'pointer'};background:${have < 1 ? '#334155' : '#9d174d'};border:1px solid ${have < 1 ? '#475569' : '#f472b6'};color:#fff;font-size:11px;font-weight:bold;">+1</button>
                ${have >= 5 ? `<button type="button" onclick="injectGenesisEnergy('${src.id}',5)" style="padding:3px 7px;border-radius:4px;cursor:pointer;background:#701a75;border:1px solid #e879f9;color:#fff;font-size:11px;font-weight:bold;">+5</button>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  if (legacyCnt > 0) {
    html += `
      <div style="margin-bottom:10px;padding:8px 12px;border-radius:6px;background:linear-gradient(90deg,rgba(120,53,15,0.48),rgba(131,24,67,0.38));border:1px solid #f59e0b;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <div style="font-size:12px;color:#fef3c7;">✨ 偵測到身上有 <b>${legacyCnt}</b> 件裝備含舊版詞綴存檔文字（實戰已即時套用重鑄 4.0 最新平衡），可免費一鍵同步文字顯示！</div>
        <button onclick="upgradeLegacyReforgeAffixes()" style="padding:5px 12px;border-radius:5px;cursor:pointer;background:linear-gradient(135deg,#f59e0b,#d97706);border:1px solid #fde68a;color:#111827;font-weight:bold;font-size:12px;">⬆️ 免費同步最新詞綴</button>
      </div>
    `;
  }

  html += `
    <div class="rf-layout">
      <!-- Left Column: Equipment List -->
      <div class="rf-equip-list" style="background:rgba(26,23,34,0.85);border:1px solid #4b5563;border-radius:6px;padding:10px;">
        <div style="font-size:13px;font-weight:bold;color:#fcd34d;margin-bottom:4px;">選擇重鑄裝備 (${playerGears.length})</div>
        <div style="font-size:10.5px;color:#cbd5e1;margin-bottom:8px;line-height:1.35;background:rgba(15,23,42,0.72);border:1px solid rgba(168,85,247,0.4);border-radius:4px;padding:4px 6px;">⚖️ 全身同名%詞綴軟衰減：第 1～3 條 100%｜4～5 條 70%｜6～7 條 50%｜8+ 條 30%（固定值不衰減）</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
  `;

  playerGears.forEach(g => {
    let d = (typeof DB !== 'undefined' && DB.items && DB.items[g.id]) || {};
    let uid = g.uid || g.id;
    let isSel = (uid === _reforgeSelectedUid);
    let hasPendingHere = !!(savedPending && savedPending.uid === uid);
    let slotInfo = getReforgeSlotStates(g);
    let effAffs = slotInfo.states.filter(s => s.active && s.effAff).map(s => s.effAff);
    let gSlots = slotInfo.maxSlots;
    let gMeta = getReforgeGradeMeta(g, d);
    let topRank = -1, topColor = '#9ca3af';
    effAffs.forEach(a => {
      let rk = _reforgeTierRank(a && a.tier);
      if (rk > topRank) { topRank = rk; topColor = (REFORGE_TIER_META[a.tier] || {}).color || '#4ade80'; }
    });
    let res = getReforgeResonance(effAffs);
    let blessMark = g.bless === true ? '<span style="color:#67e8f9;font-size:10px;">✦</span>' : '';
    let warnMark = (slotInfo.hasSealed || slotInfo.hasClamped) ? '<span style="color:#f59e0b;font-size:10px;margin-left:3px;">⚠️</span>' : '';
    html += `
      <div onclick="selectReforgeItem('${uid}')" style="padding:6px 8px;border-radius:5px;cursor:pointer;border:1px solid ${isSel ? '#f59e0b' : (hasPendingHere ? '#10b981' : (gMeta.key === 'mythic' ? 'rgba(244,114,182,0.45)' : gMeta.borderColor + '55'))};background:${isSel ? 'rgba(245,158,11,0.18)' : (hasPendingHere ? 'rgba(16,185,129,0.12)' : 'rgba(31,41,55,0.5)')};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
          <div style="font-size:12px;color:${isSel ? '#fbbf24' : gMeta.color};font-weight:${isSel || gMeta.rank >= 4 ? 'bold' : 'normal'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            <span style="color:#60a5fa;font-size:10px;">[裝]</span>${blessMark} ${g.en ? '+' + g.en + ' ' : ''}${d.n || g.id}${warnMark}
          </div>
          ${hasPendingHere ? '<span style="font-size:10px;padding:0 4px;border-radius:3px;background:#065f46;color:#a7f3d0;border:1px solid #34d399;flex-shrink:0;">待確認</span>' : `<span style="font-size:10px;padding:0 4px;border-radius:3px;background:rgba(15,23,42,0.85);color:${gMeta.color};border:1px solid ${gMeta.borderColor};flex-shrink:0;">${gSlots}槽</span>`}
        </div>
        <div style="font-size:11px;color:${effAffs.length ? topColor : '#9ca3af'};margin-top:2px;display:flex;justify-content:space-between;">
          <span>${effAffs.length ? `生效 ${effAffs.length}/${gSlots} 詞綴` : `尚未重鑄（上限 ${gSlots} 槽）`}</span>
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
    let slotInfo = getReforgeSlotStates(selectedItem);
    let effAffs = slotInfo.states.filter(s => s.active && s.effAff).map(s => s.effAff);
    let res = getReforgeResonance(effAffs);
    let selGrade = getReforgeGradeMeta(selectedItem, sd);
    let blessBadge = selectedItem.bless === true
      ? (selectedItem.blessSrc === 'rite' ? '<span style="font-size:11px;margin-left:5px;padding:1px 6px;border-radius:4px;background:rgba(14,116,144,0.45);color:#a5f3fc;border:1px solid #22d3ee;">✦ 儀式祝福</span>'
        : (selectedItem.blessSrc === 'transfer' ? '<span style="font-size:11px;margin-left:5px;padding:1px 6px;border-radius:4px;background:rgba(14,116,144,0.45);color:#a5f3fc;border:1px solid #22d3ee;">✦ 轉移祝福</span>'
        : '<span style="font-size:11px;margin-left:5px;padding:1px 6px;border-radius:4px;background:rgba(8,145,178,0.5);color:#cffafe;border:1px solid #38bdf8;">✨ 天然祝福</span>'))
      : (selGrade.blessSlots > selGrade.baseSlots ? `<span style="font-size:11px;margin-left:5px;padding:1px 6px;border-radius:4px;background:rgba(51,65,85,0.7);color:#cbd5e1;border:1px solid #64748b;">未祝福（祝福可開至 ${selGrade.blessSlots} 槽）</span>` : '');

    html += `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #4b5563;padding-bottom:6px;margin-bottom:8px;flex-wrap:wrap;">
        <div style="font-size:15px;font-weight:bold;color:${selGrade.color};">
          ${selectedItem.en ? '+' + selectedItem.en + ' ' : ''}${sd.n || selectedItem.id}
          <span style="font-size:11px;margin-left:6px;padding:1px 6px;border-radius:4px;background:rgba(15,23,42,0.85);color:${selGrade.color};border:1px solid ${selGrade.borderColor};">${selGrade.badge}・${maxSlots} 槽・最高 T${maxReforgeTier}</span>${blessBadge}
        </div>
        ${res.level > 0 ? `<span style="font-size:11px;font-weight:bold;color:${res.color};padding:2px 8px;border-radius:999px;background:rgba(15,13,22,0.85);border:1px solid ${res.color};">${res.label}</span>` : `<span style="font-size:11px;color:#9ca3af;">3 神話+ 啟用 +10%｜3 創世或 4 神話+ 啟用 +20%</span>`}
      </div>
    `;

    // ✨ 神聖祝福儀式（路線 A）＋ 天然祝福轉移（路線 B）：罕見以上未祝福裝備可用
    if (canItemBlessRite(selectedItem)) {
      let bCfg = REFORGE_BLESS_RITE_CONFIG[selGrade.key];
      let bMats = _blessRiteMaterials(bCfg);
      let bGoldOk = (player.gold || 0) >= bCfg.gold;
      let bMatsOk = bMats.every(m => countPlayerItem(m.id) >= m.count);
      let bCanA = bGoldOk && bMatsOk;
      let donors = getBlessTransferCandidates(selectedItem);
      html += `
        <div style="margin-bottom:9px;padding:8px 10px;border-radius:6px;background:linear-gradient(135deg,rgba(8,51,68,0.62),rgba(49,17,52,0.52));border:1px solid #38bdf8;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="font-size:12px;font-weight:bold;color:#7dd3fc;">✨ 神聖祝福儀式（${bCfg.label}・100% 成功不爆裝，解鎖第 ${selGrade.blessSlots} 格重鑄槽）</div>
            <button type="button" onclick="executeBlessingRite()" style="padding:5px 12px;border-radius:5px;cursor:pointer;background:${bCanA ? 'linear-gradient(135deg,#0284c7,#0369a1)' : '#334155'};border:1px solid ${bCanA ? '#7dd3fc' : '#64748b'};color:#fff;font-size:12px;font-weight:bold;">✨ 進行祝福儀式</button>
          </div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:4px;line-height:1.5;">
            路線 A 消耗：<span style="color:${bGoldOk ? '#fde047' : '#f87171'};font-weight:bold;">金幣 ${bCfg.gold.toLocaleString()}</span>｜
            ${bMats.map(m => {
              let h = countPlayerItem(m.id);
              return `<span style="color:${h >= m.count ? '#34d399' : '#f87171'};margin-right:6px;">${m.name} ${h}/${m.count}</span>`;
            }).join('')}
          </div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:5px;padding-top:5px;border-top:1px dashed rgba(125,211,252,0.3);display:flex;flex-direction:column;gap:5px;">
            <div>🔁 路線 B 天然祝福轉移（免儀式材料・金幣 <b style="color:${(player.gold || 0) >= bCfg.transferGold ? '#fde047' : '#f87171'};">${bCfg.transferGold.toLocaleString()}</b>｜依低價值排序・自動排除已鑲嵌遺物石）：</div>
            ${donors.length ? `<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;max-height:92px;overflow-y:auto;padding:2px 0;">${donors.map(dn => {
              let dDef = (typeof DB !== 'undefined' && DB.items && DB.items[dn.id]) || {};
              let dName = (dn.en ? '+' + dn.en + ' ' : '') + (dDef.n || dn.id);
              let tags = [];
              if (Array.isArray(dn.reforgeAffixes) && dn.reforgeAffixes.length) tags.push(`${dn.reforgeAffixes.length}詞`);
              if ((dn.relicStar || 0) > 0) tags.push(`${dn.relicStar}★`);
              if (dn.anc) tags.push('遠古');
              if (dn.attr) tags.push('屬性');
              let tagTxt = tags.length ? ` (${tags.join('/')})` : '';
              return `<button type="button" onclick="executeBlessTransfer('${dn.uid}')" style="padding:3px 8px;min-height:28px;border-radius:4px;cursor:pointer;background:#0f766e;border:1px solid #5eead4;color:#f0fdfa;font-size:11px;font-weight:bold;">消耗 ${dName}${tagTxt}</button>`;
            }).join('')}</div>` : '<span style="color:#94a3b8;">背包無同品階同大類未鎖定（且未鑲嵌遺物石）之天然祝福裝</span>'}
          </div>
        </div>
      `;
    }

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
    let rawAffs = Array.isArray(selectedItem.reforgeAffixes) ? selectedItem.reforgeAffixes : [];
    let displaySlotCnt = Math.max(maxSlots, rawAffs.length);
    let sealedShownCount = 0;
    let extraBlessSlots = (canItemBlessRite(selectedItem) && selGrade.blessSlots > maxSlots) ? (selGrade.blessSlots - maxSlots) : 0;
    html += `<div style="font-size:12px;color:#cbd5e1;margin-bottom:7px;">當前詞綴槽位（上限 ${maxSlots} 槽${maxLockCnt > 0 ? `，最多鎖定 ${maxLockCnt} 條` : '，1 槽不可鎖定'}）：</div>
      <div style="display:flex;flex-direction:column;gap:6px;">`;

    for (let slot = 0; slot < displaySlotCnt; slot++) {
      let st = slotInfo.states[slot];
      let aff = st && st.aff ? st.aff : null;
      let effAff = st && st.effAff ? st.effAff : (aff ? resolveCanonicalReforgeAffix(aff) : null);
      let isSealed = !!(st && st.sealed);
      let isClamped = !!(st && st.clamped);
      let isLocked = !isSealed && !!_reforgeLockedIndices[slot];
      let isMythicSlot = (slot === 3);
      let meta = effAff && REFORGE_TIER_META[effAff.tier] ? REFORGE_TIER_META[effAff.tier] : null;
      let tierColor = isSealed ? '#64748b' : (meta ? meta.color : (isMythicSlot ? '#f472b6' : '#6b7280'));
      let tierBadge = meta ? meta.badge : '';
      let slotBg = isSealed ? 'rgba(15,23,42,0.65)' : (meta ? meta.bg : (isMythicSlot ? 'rgba(80,7,36,0.28)' : 'rgba(15,13,19,0.8)'));
      let statusTags = '';
      if (isSealed) {
        sealedShownCount++;
        let unlockHint = (extraBlessSlots > 0 && sealedShownCount <= extraBlessSlots) ? '・祝福後可解封' : '・不計戰力';
        statusTags += `<span style="font-size:10px;color:#fbbf24;margin-left:6px;padding:0 4px;border-radius:3px;border:1px solid #f59e0b;">🔒 超槽封印${unlockHint}</span>`;
      } else if (isClamped && aff) {
        let origLbl = (REFORGE_TIER_META[aff.tier] || {}).label || aff.tier;
        statusTags += `<span style="font-size:10px;color:#fbbf24;margin-left:6px;padding:0 4px;border-radius:3px;border:1px solid #f59e0b;">⬇️ 品階壓制（原${origLbl}→${meta ? meta.label : ''}生效）</span>`;
      }
      let actionBtns = '';
      if (aff && !isSealed && maxLockCnt > 0) {
        actionBtns += `<button onclick="toggleReforgeLock(${slot})" style="padding:5px 8px;min-height:30px;border-radius:4px;cursor:pointer;border:1px solid ${isLocked ? '#f59e0b' : '#6b7280'};background:${isLocked ? '#78350f' : '#374151'};color:${isLocked ? '#fde68a' : '#d1d5db'};font-size:11px;">${isLocked ? '🔒 已鎖定' : '🔓 鎖定'}</button>`;
      }
      if (isSealed && !selectedItem.reforgeFreePickUsed) {
        actionBtns += `<button onclick="selectLegacyActiveSlot(${slot})" style="padding:5px 7px;min-height:30px;border-radius:4px;cursor:pointer;border:1px solid #38bdf8;background:#0c4a6e;color:#e0f2fe;font-size:11px;">✨ 改選啟用</button>`;
      }
      if (st && st.canDismantle) {
        actionBtns += `<button onclick="dismantleLegacySealedAffix(${slot})" style="padding:5px 7px;min-height:30px;border-radius:4px;cursor:pointer;border:1px solid #34d399;background:#065f46;color:#d1fae5;font-size:11px;">♻️ 補償拆解</button>`;
      }
      html += `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;background:${slotBg};border:1px solid ${tierColor};padding:6px 10px;border-radius:5px;gap:8px;${isSealed ? 'opacity:0.78;' : ''}">
          <div style="min-width:0;flex:1 1 210px;">
            <span style="color:${tierColor};font-weight:bold;font-size:13px;${isSealed ? 'text-decoration:line-through;' : ''}">${effAff ? effAff.name : (isMythicSlot ? '[ 🌟 槽位 4：神話祝福專屬槽 ]' : '[ 槽位 ' + (slot + 1) + '：空 ]')}</span>
            ${effAff ? '<span style="font-size:11px;color:' + tierColor + ';margin-left:6px;font-weight:bold;">' + tierBadge + '</span>' : ''}${statusTags}
            <div style="font-size:12px;color:${isSealed ? '#94a3b8' : '#e2e8f0'};margin-top:2px;">${effAff ? effAff.text : (isMythicSlot ? '神話祝福解鎖第 4 槽！進行重鑄即可獲得第 4 條詞綴' : '點擊重鑄洗出隨機詞綴')}</div>
          </div>
          ${actionBtns ? `<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;">${actionBtns}</div>` : ''}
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
            : (pending.stoppedByPity || (pending.pityTriggered && !pending.hitTarget))
                ? `🔥 自動連洗第 ${pending.rollsCount} 次觸發保底停手（顯示最後結果）`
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
        let rawNa = pending.newAffixes[s];
        let na = rawNa ? resolveCanonicalReforgeAffix(rawNa) : null;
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
        <div style="margin-top:10px;padding:9px;border-radius:6px;background:rgba(15,23,42,0.92);border:1px solid #a855f7;max-height:240px;overflow-y:auto;">
          <div style="font-size:12px;font-weight:bold;color:#e879f9;margin-bottom:4px;">📖 當前詞綴池一覽（共 ${codexPool.length} 種｜顯示【神話·紅】／【創世·炫金】數值）</div>
          <div style="font-size:10.5px;color:#cbd5e1;margin-bottom:6px;line-height:1.45;">⚖️ <b>重鑄 4.0 全身軟衰減</b>：同名百分比詞綴依高至低排序，第 1～3 條 100%｜第 4～5 條 70%｜第 6～7 條 50%｜第 8 條+ 30%（固定值不衰減）；屬性連動詞綴統一採分段推演至 500（1~100 全額／101~300 折半／301~500 四分之一）；物理／魔法終極增幅皆為獨立乘區。</div>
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

        ${selectedItem && maxReforgeTier < 4 ? `<div style="font-size:11.5px;color:#cbd5e1;background:rgba(30,41,59,0.72);border:1px solid #475569;border-radius:5px;padding:6px 9px;line-height:1.45;">ℹ️ 此裝備品階最高開放 <b style="color:#fde68a;">T${maxReforgeTier}</b> 重鑄；神話裝備開放 T4 太初重鑄（內衣暫豁免）。</div>` : ''}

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
      let curP = _getReforgePity(t.pityKey, selectedItem);
      let pLabel = t.pityTier === 'genesis' ? '創世保底' : '神話保底';
      pityBadge = `<div style="font-size:10px;color:${t.pityTier === 'genesis' ? '#f9a8d4' : '#fca5a5'};margin-top:3px;">🔥 ${pLabel}：${curP}/${t.pityMax}（此裝獨立）</div>`;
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
              <div>單次金幣：<span style="color:#fde047;font-weight:bold;">${finalGoldCost.toLocaleString()}</span> (持有: ${(player.gold || 0).toLocaleString()})${goldMult > 1 ? ` <span style="color:#fbbf24;font-size:11px;">(金幣鎖 ×${goldMult}｜材料鎖 ×${matMult})</span>` : ''}</div>
              <div style="margin-top:2px;">單次材料：
  `;

  _reforgeTierMaterials(tierCfg).forEach(mat => {
    let need = mat.count * matMult;
    let have = countPlayerItem(mat.id, mat.altId);
    let ok = have >= need;
    html += `<span style="color:${ok ? '#34d399' : '#f87171'};margin-right:8px;">${mat.name} ${have.toLocaleString()}/${need.toLocaleString()}</span>`;
  });
  if ((tierCfg.genesisEnergy || 0) > 0) {
    let needE = tierCfg.genesisEnergy * matMult;
    let okE = genesisEnergy >= needE;
    html += `<span style="color:${okE ? '#f472b6' : '#f87171'};font-weight:bold;margin-right:8px;">⚡創世能量 ${genesisEnergy}/${needE}</span>`;
  }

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
  window.toggleReforgeEnergyPanel = toggleReforgeEnergyPanel;
  window.upgradeLegacyReforgeAffixes = upgradeLegacyReforgeAffixes;
  window.countLegacyReforgeItems = countLegacyReforgeItems;
  window.getReforgeGrade = getReforgeGrade;
  window.getReforgeGradeMeta = getReforgeGradeMeta;
  window.getReforgeMaxSlots = getReforgeMaxSlots;
  window.getReforgeMaxTier = getReforgeMaxTier;
  window.getReforgeMaxAffixTier = getReforgeMaxAffixTier;
  window.getReforgeSlotStates = getReforgeSlotStates;
  window.getEffectiveReforgeAffixes = getEffectiveReforgeAffixes;
  window.resolveCanonicalReforgeAffix = resolveCanonicalReforgeAffix;
  window.getGenesisEnergy = getGenesisEnergy;
  window.injectGenesisEnergy = injectGenesisEnergy;
  window.canItemBlessRite = canItemBlessRite;
  window.executeBlessingRite = executeBlessingRite;
  window.getBlessTransferCandidates = getBlessTransferCandidates;
  window.executeBlessTransfer = executeBlessTransfer;
  window.selectLegacyActiveSlot = selectLegacyActiveSlot;
  window.dismantleLegacySealedAffix = dismantleLegacySealedAffix;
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
  window.REFORGE_GRADE_META = REFORGE_GRADE_META;
  window.GENESIS_ENERGY_SOURCES = GENESIS_ENERGY_SOURCES;
  window.REFORGE_BLESS_RITE_CONFIG = REFORGE_BLESS_RITE_CONFIG;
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
