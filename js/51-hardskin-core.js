// ============================================================================
// js/51-hardskin-core.js — 🛡️ 硬皮 2.0（Hard-Skin 2.0）核心引擎與 UI 單一真相
//   • 六階硬皮（0~200）比值公式：mult = 100 / (100 + residual)（先扣固定 DR 再乘硬皮）
//   • 常駐穿透軟上限：p <= 100 線性；p > 100 平滑遞減漸近 150
//   • 主動破甲（activePen）：遞減後加總，取最高不疊加，上限 +20
//   • 碎甲狀態機（Sunder）：全隊共享減益層數（0~4，神器／神話創世可擴 5~6，強韌王鎖 4）
//   • 鋼甲再生 2.0 互動：0 層疊甲片、1~2 層壓制、≥3 層中斷再生並清甲片
//   • 視覺單一真相：HARDSKIN_TIER_META（六階色票＋演化 SVG 盾牌＋雙端渲染器）
// ============================================================================
'use strict';

const HS2 = Object.freeze({
    MAX_H: 200,
    ACTIVE_CAP: 20,
    SUNDER_LAYER_RATIO: 0.05,
    SUNDER_LAYER_CAP: 7.5,
    SUNDER_BASE_MAX_STACKS: 4,
    SUNDER_EXT_MAX_STACKS: 6,
    SUNDER_DURATION_TICKS: 80,   // 8.0 秒（10 ticks = 1 秒）
    SUNDER_DECAY_TICKS: 15,      // 到期後每 1.5 秒消退 1 層
    SUNDER_DEFAULT_ICD_TICKS: 10,// 一般來源 1.0 秒 ICD
    EQUIP_GROUP_CAP: 28,         // B 群組（裝備＋重鑄開天闢地）常駐封頂
    RELIC_GROUP_CAP: 52          // A 群組（遺物石多顆衰減後）封頂
});

// 🌈 六階硬皮單一真相（對齊 WEAPON_GRADE_META / REFORGE_TIER_META 色系＋六階輪廓演化支援色盲辨識）
const HARDSKIN_TIER_META = Object.freeze([
    {
        tier: 1, key: 'common', name: '普通', min: 1, defaultVal: 15,
        text: '#e2e8f0', border: '#94a3b8', bg: 'rgba(30,41,59,0.95)',
        grad: 'linear-gradient(90deg,#64748b,#cbd5e1)', glow: 'rgba(148,163,184,0.40)',
        shape: '空心圓底盾',
        path: 'M3 2H13V8Q13 12 8 15Q3 12 3 8ZM5 4V8Q5 10.8 8 12.6Q11 10.8 11 8V4Z'
    },
    {
        tier: 2, key: 'uncommon', name: '高級', min: 30, defaultVal: 35,
        text: '#4ade80', border: '#22c55e', bg: 'rgba(5,46,22,0.95)',
        grad: 'linear-gradient(90deg,#15803d,#22c55e,#4ade80)', glow: 'rgba(34,197,94,0.45)',
        shape: '缺口橫槓盾',
        path: 'M2 1L8 4L14 1V8Q14 12 8 15Q2 12 2 8ZM5 8H11V10H5Z'
    },
    {
        tier: 3, key: 'rare', name: '稀有', min: 55, defaultVal: 60,
        text: '#60a5fa', border: '#3b82f6', bg: 'rgba(12,28,66,0.96)',
        grad: 'linear-gradient(90deg,#1d4ed8,#3b82f6,#60a5fa)', glow: 'rgba(59,130,246,0.50)',
        shape: '六角稜盾',
        path: 'M8 0L15 4V11L8 16L1 11V4ZM8 5L5.5 8L8 11L10.5 8Z'
    },
    {
        tier: 4, key: 'hero', name: '英雄', min: 80, defaultVal: 85,
        text: '#c084fc', border: '#a855f7', bg: 'rgba(46,16,78,0.96)',
        grad: 'linear-gradient(90deg,#7e22ce,#a855f7,#c084fc)', glow: 'rgba(168,85,247,0.55)',
        shape: '雙角戰盾',
        path: 'M0 1L5 3H11L16 1L13 6L15 9L8 16L1 9L3 6ZM5 7L8 10L11 7V9L8 12L5 9Z'
    },
    {
        tier: 5, key: 'legend', name: '傳說', min: 110, defaultVal: 130,
        text: '#fbbf24', border: '#f59e0b', bg: 'rgba(66,36,3,0.96)',
        grad: 'linear-gradient(90deg,#b45309,#f59e0b,#fde047)', glow: 'rgba(245,158,11,0.60)',
        shape: '三尖王冠盾',
        path: 'M1 1L5 5L8 0L11 5L15 1V9L8 16L1 9ZM8 6L10 8.5L8 11L6 8.5Z'
    },
    {
        tier: 6, key: 'myth', name: '神話', min: 160, defaultVal: 185,
        text: '#ff5e7e', border: '#f43f5e', bg: 'rgba(76,5,25,0.97)',
        grad: 'linear-gradient(90deg,#9f1239,#e11d48,#ff5e7e)', glow: 'rgba(244,63,94,0.70)',
        shape: '放射聖刺盾',
        path: 'M8 0L10 3L15 2L13.5 6L16 8L12.5 10L8 16L3.5 10L0 8L2.5 6L1 2L6 3ZM8 5A3 3 0 1 0 8 11A3 3 0 1 0 8 5Z'
    }
]);

const _HS2_NAME_OVERRIDES = Object.freeze({
    '肯特城門': 60, '海音城門': 60, '風木城門': 60, '奇岩城門': 60, '妖魔堡門': 60, '侏儒城門': 60, '亞丁城門': 60,
    '肯特守護塔': 85, '海音守護塔': 85, '風木守護塔': 85, '奇岩守護塔': 85, '妖魔堡守護塔': 85, '侏儒城守護塔': 85, '亞丁守護塔': 85,
    '【劇情】說話之島・巴風特': 35,
    '安塔瑞斯': 135, '法利昂': 140, '巴拉卡斯': 135, '林德拜爾': 135,
    '真‧死亡騎士 冥皇丹特斯': 170,
    '覺醒的哈爾巴斯': 180, '受制的奧拉奇里亞': 180,
    '混沌異界獵手': 180,
    '狂怒的哈爾巴斯': 190, '失控的奧拉奇里亞': 190,
    '吉爾塔斯': 200,
    '毀滅的闇龍・哈爾巴斯': 200, '狂亂的光龍・奧拉奇里亞': 200
});

const _HS2_SIEGE_IMMUNE_NAMES = new Set([
    '肯特城門', '海音城門', '風木城門', '奇岩城門', '妖魔堡門', '侏儒城門', '亞丁城門',
    '肯特守護塔', '海音守護塔', '風木守護塔', '奇岩守護塔', '妖魔堡守護塔', '侏儒城守護塔', '亞丁守護塔'
]);

function _hs2Clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
function _hs2Round5(v) { return Math.round(v / 5) * 5; }
function _hs2NowTick() { return (typeof state !== 'undefined' && state && typeof state.ticks === 'number') ? state.ticks : 0; }

// 🌍 v4.62.1 世界三階單一真相（一般世界／一般席琳／瘋狂席琳／經典模式）
//   • BOSS 硬皮以滿額 designH（瘋狂席琳基準）向下縮放；一般非頭目小怪維持 T1~T4 原值不掉色階
//   • 強韌穿透底線、終局王防禦（DR／物魔雙減／MR／屬抗）與 BOSS 5 秒回血一律依世界分流
const WORLD_TIER_CONFIG = Object.freeze({
    classic: { key: 'classic', label: '🏛️經典模式', short: '經典', bossHsMult: 0.40,  mobHsAdd: 0,  floorPct: 0,    endDr: 20, endDrScale: 0.45, endPctDr: 25, endMr: 340, endResMain: 40, endResOther: 22, endStatusRes: 40, endRegen: 0.005 },
    normal:  { key: 'normal',  label: '🌿一般世界', short: '一般', bossHsMult: 0.575, mobHsAdd: 0,  floorPct: 0,    endDr: 20, endDrScale: 0.45, endPctDr: 25, endMr: 340, endResMain: 40, endResOther: 22, endStatusRes: 40, endRegen: 0.005 },
    sherine: { key: 'sherine', label: '🔮一般席琳', short: '席琳', bossHsMult: 0.80,  mobHsAdd: 10, floorPct: 0.05, endDr: 35, endDrScale: 0.75, endPctDr: 35, endMr: 480, endResMain: 60, endResOther: 34, endStatusRes: 58, endRegen: 0.012 },
    mad:     { key: 'mad',     label: '🔥瘋狂席琳', short: '瘋狂', bossHsMult: 1.00,  mobHsAdd: 20, floorPct: 0.10, endDr: 60, endDrScale: 1.00, endPctDr: 50, endMr: 750, endResMain: 80, endResOther: 45, endStatusRes: 75, endRegen: 0.020 }
});

function getMobWorldTierKey(m, opts) {
    if (opts && opts.worldKey && WORLD_TIER_CONFIG[opts.worldKey]) return opts.worldKey;
    if (typeof m === 'string' && WORLD_TIER_CONFIG[m]) return m;
    if (m && m._worldTierKey && WORLD_TIER_CONFIG[m._worldTierKey]) return m._worldTierKey;
    let isClassic = (opts && opts.classicMode != null)
        ? !!opts.classicMode
        : (typeof player !== 'undefined' && player && !!player.classicMode);
    if (isClassic) return 'classic';
    let isSh = !!(m && (m._sherine || m.sherine));
    let isMad = !!(m && (m._sherineMad || m.sherineMad));
    if (isSh && isMad) return 'mad';
    if (isSh) return 'sherine';
    return 'normal';
}

function getMobWorldTierConfig(m, opts) {
    return WORLD_TIER_CONFIG[getMobWorldTierKey(m, opts)] || WORLD_TIER_CONFIG.normal;
}

// ---------- 一、核心數學公式 ----------
function softPen(p) {
    p = Math.max(0, Number(p) || 0);
    if (p === Infinity) return 150;
    return p <= 100 ? p : 100 + 50 * (p - 100) / (p - 50);
}

function hardSkinResidualFloor(baseH, mobOrWorld) {
    let h = Math.max(0, Number(baseH) || 0);
    if (!(h > 0)) return 0;
    if (mobOrWorld !== undefined && mobOrWorld !== null) {
        let cfg = getMobWorldTierConfig(mobOrWorld);
        if (!(cfg.floorPct > 0)) return 0;   // 一般世界／經典模式：關閉強韌穿透底線
        if (h >= 160) return Math.floor(h * cfg.floorPct);
        if (h >= 110) return Math.floor(h * Math.min(0.05, cfg.floorPct));
        return 0;
    }
    // 舊簽章相容（未傳目標／世界時）
    if (h >= 160) return Math.floor(h * 0.10);
    if (h >= 110) return Math.floor(h * 0.05);
    return 0;
}

function calcSunderCut(baseH, stacks) {
    let h = Math.max(0, Number(baseH) || 0);
    let s = Math.max(0, Number(stacks) || 0);
    if (!(h > 0) || !(s > 0)) return 0;
    return Math.round(s * Math.min(h * HS2.SUNDER_LAYER_RATIO, HS2.SUNDER_LAYER_CAP));
}

function isMobHardSkinFortified(m) {
    if (!m) return false;
    let wKey = getMobWorldTierKey(m);
    if (wKey === 'normal' || wKey === 'classic') return false;   // 一般世界／經典模式不鎖強韌底線與碎甲層數
    return !!(m._hardSkinFortified || (m._hardSkinFloorPct > 0) || m.giltasPhase === 2);
}

function isSiegeMob(m) {
    return !!(m && (m.race === '建築' || _HS2_SIEGE_IMMUNE_NAMES.has(m.n)));
}

function resolveProcDmg(t, raw, attacker, ele, opts) {
    if (!t || !Number.isFinite(raw) || raw <= 0) return 0;
    let d = Math.max(1, Math.floor(raw));
    let o = Object.assign({ isMagic: true, noReflect: true }, opts || {});
    if (typeof egProcessMobIncomingDmg === 'function') {
        d = egProcessMobIncomingDmg(t, d, attacker, false, ele || 'none', false, o);
    } else if (typeof bossApplyResilienceCap === 'function') {
        d = bossApplyResilienceCap(t, d);
    }
    return Math.max(0, Math.floor(d) || 0);
}

function canMobBeSundered(m) {
    if (!m || !(getMobHardSkinBase(m) > 0)) return false;
    if (isSiegeMob(m)) return false;
    return true;
}

function getHardSkinTier(baseH) {
    let h = Number(baseH) || 0;
    if (!(h > 0)) return null;
    for (let i = HARDSKIN_TIER_META.length - 1; i >= 0; i--) {
        if (h >= HARDSKIN_TIER_META[i].min) return HARDSKIN_TIER_META[i];
    }
    return HARDSKIN_TIER_META[0];
}

function hardSkinIconSVG(meta, size, cracked) {
    if (!meta) return '';
    let sz = size || 12;
    let crack = cracked
        ? '<path d="M10.5 0.5L6 7.2L10 8.8L5.5 15.5" fill="none" stroke="#020617" stroke-width="2.5" stroke-linecap="round"/><path d="M10.5 0.5L6 7.2L10 8.8L5.5 15.5" fill="none" stroke="#fde047" stroke-width="1" stroke-linecap="round"/>'
        : '';
    return `<svg class="hs-ico-svg" width="${sz}" height="${sz}" viewBox="0 0 16 16" aria-hidden="true"><path d="${meta.path}" fill="currentColor" fill-rule="evenodd"/>${crack}</svg>`;
}

// 計算單次物理命中的硬皮倍率（純函式，方便單元測試與戰鬥／UI 共用）
function calcHardSkinMult(opts) {
    let o = opts || {};
    let H = _hs2Clamp(Number(o.baseH) || 0, 0, HS2.MAX_H);
    if (!(H > 0)) {
        return { baseH: 0, topH: 0, liveH: 0, residual: 0, mult: 1, effPen: 0, actPen: 0, sunderCut: 0, breach: 0 };
    }
    if (o.classicBypass) {
        return { baseH: H, topH: H, liveH: H, residual: 0, mult: 1, effPen: H, actPen: 0, sunderCut: 0, breach: H };
    }
    let plate = Math.max(0, Number(o.steelPlate) || 0);
    let topH = Math.min(HS2.MAX_H, H + plate);
    let canSun = (o.canSunder !== false);
    let sunderCut = canSun ? calcSunderCut(H, o.sunderStacks || 0) : 0;
    let liveH = Math.max(0, topH - sunderCut);
    let effPen = softPen(o.persistentPen || 0);
    let actPen = _hs2Clamp(Number(o.activePen) || 0, 0, HS2.ACTIVE_CAP);
    let floorVal = hardSkinResidualFloor(H, o.mob !== undefined ? o.mob : o.worldKey);
    let residual = Math.max(floorVal, liveH - effPen - actPen);
    let mult = 100 / (100 + residual);
    let breach = Math.max(0, liveH - residual);   // 實際突破的硬皮點數（受強韌底線約束，不虛報穿透量）
    return { baseH: H, topH: topH, liveH: liveH, residual: residual, mult: mult, effPen: effPen, actPen: actPen, sunderCut: sunderCut, breach: breach };
}

// 套用硬皮 2.0 至「已扣固定 DR 的傷害」
function applyHardSkinToDmg(preHsDmg, target, penOpts) {
    let baseDmg = Math.max(1, Math.floor(preHsDmg));
    let baseH = getMobHardSkinBase(target);
    if (!(baseH > 0)) {
        return { dmg: baseDmg, hsDeducted: 0, hsInfo: calcHardSkinMult({ baseH: 0 }) };
    }
    let o = penOpts || {};
    let hsInfo = calcHardSkinMult({
        baseH: baseH,
        mob: target,
        steelPlate: (target && target._steelPlate) || 0,
        sunderStacks: (target && target._sunderStacks) || 0,
        persistentPen: o.persistentPen || 0,
        activePen: o.activePen || 0,
        canSunder: canMobBeSundered(target),
        classicBypass: !!o.classicBypass
    });
    let dmg = Math.max(1, Math.floor(baseDmg * hsInfo.mult));
    let hsDeducted = Math.max(0, baseDmg - dmg);
    return { dmg: dmg, hsDeducted: hsDeducted, hsInfo: hsInfo };
}

// ---------- 二、六階怪物自動分級引擎 ----------
function assignHardSkinBase(m, opts) {
    if (!m || !m.hard) return 0;
    let rawBase = 0;
    let n = m.n || '';
    let lv = Number(m.lv) || 1;
    let mr = Number(m.mr) || 0;

    if (typeof m.hsOverride === 'number' && m.hsOverride >= 0) {
        rawBase = m.hsOverride;
    } else if (_HS2_NAME_OVERRIDES[n] !== undefined) {
        rawBase = _HS2_NAME_OVERRIDES[n];
    } else if (/^【劇情】/.test(n)) {
        rawBase = lv < 40 ? 35 : (lv < 65 ? 60 : 85);
    } else if (m.domBoss || m.domAwakened || /^支配・|^覺醒的/.test(n)) {
        let fl = Number(m._domFloor || m.floor || 0);
        if (fl >= 10 || lv >= 99) rawBase = 190;
        else if (fl >= 7 || lv >= 94) rawBase = _hs2Clamp(_hs2Round5(165 + Math.max(0, mr - 230) * 0.35), 165, 190);
        else rawBase = _hs2Clamp(_hs2Round5(120 + Math.max(0, mr - 170) * 0.25), 120, 140);
    } else if (/^被侵蝕的/.test(n)) {
        if (/瘋狂/.test(n)) rawBase = _hs2Clamp(_hs2Round5(175 + Math.max(0, mr - 245) * 0.35), 175, 190);
        else if (/狂怒/.test(n)) rawBase = _hs2Clamp(_hs2Round5(170 + Math.max(0, mr - 195) * 0.25), 170, 180);
        else rawBase = _hs2Clamp(_hs2Round5(165 + Math.max(0, mr - 150) * 0.20), 165, 175);
    } else if (m.boss) {
        if (lv >= 85) {
            if (mr >= 240) rawBase = _hs2Clamp(_hs2Round5(165 + (mr - 240) * 0.35), 165, 195);
            else rawBase = _hs2Clamp(_hs2Round5(120 + Math.max(0, mr - 120) * 0.20), 120, 140);
        } else if (lv >= 68) {
            rawBase = mr >= 170 ? _hs2Clamp(_hs2Round5(120 + (mr - 170) * 0.25), 120, 135) : 85;
        } else if (lv >= 60) {
            rawBase = mr >= 80 ? 85 : 60;
        } else {
            rawBase = lv < 40 ? 35 : 60;
        }
    } else {
        // 一般硬皮怪：Lv1~39→T1(15)、Lv40~64→T2(35)、Lv65~84→T3(60)、Lv85+→T4(85)
        rawBase = lv < 40 ? 15 : (lv < 65 ? 35 : (lv < 85 ? 60 : 85));
    }

    if (opts && opts.ignoreWorldMods) return _hs2Clamp(Math.round(rawBase), 1, HS2.MAX_H);

    // 🌍 v4.62.1 世界分階硬皮：
    //   • BOSS（排除攻城建築與劇情王）：以滿額 designH（瘋狂席琳基準）依世界縮放（一般 ×0.575 / 席琳 ×0.80 / 瘋狂 ×1.00 / 經典 ×0.40）
    //   • 一般非頭目硬皮怪：一般／經典保持 T1~T4 原值不掉色階，席琳 +10 / 瘋狂 +20
    let wCfg = getMobWorldTierConfig(m, opts);
    let finalH = rawBase;
    let isSiegeObj = (m.race === '建築' || _HS2_SIEGE_IMMUNE_NAMES.has(n));
    let isStoryBoss = /^【劇情】/.test(n);
    if (m.boss && !isSiegeObj && !isStoryBoss) {
        finalH = Math.round(rawBase * wCfg.bossHsMult);
    } else if (!m.boss && !isSiegeObj) {
        finalH = rawBase + (wCfg.mobHsAdd || 0);
    }
    return _hs2Clamp(Math.round(finalH), 1, HS2.MAX_H);
}

function resetMobHardSkinState(m) {
    if (!m) return;
    m._sunderStacks = 0;
    m._sunderMaxCap = HS2.SUNDER_BASE_MAX_STACKS;
    m._sunderUntilTick = 0;
    m._sunderIcd = {};
    m._steelPlate = 0;
    m._steelRegenState = 'idle';
    m._steelRegenCutLogTick = 0;
    let baseH = getMobHardSkinBase(m);
    m.hardSkinMax = baseH;
    m.hardSkin = baseH;
}

function initHardSkinV2(m) {
    if (!m || !m.hard) return;
    m._worldTierKey = getMobWorldTierKey(m);
    let origBase = assignHardSkinBase(m, { ignoreWorldMods: true });
    let baseH = assignHardSkinBase(m);
    m._hsOrigBase = origBase;
    m._hsBase = baseH;
    m.hardSkinMax = baseH;
    m.hardSkin = baseH;
    m._sunderStacks = 0;
    m._sunderMaxCap = HS2.SUNDER_BASE_MAX_STACKS;
    m._sunderUntilTick = 0;
    m._sunderIcd = {};
    m._steelPlate = 0;
    m._steelRegenState = 'idle';
    m._steelRegenCutLogTick = 0;
}

function getMobHardSkinBase(m) {
    if (!m) return 0;
    if (m._hsBase > 0) return _hs2Clamp(m._hsBase, 0, HS2.MAX_H);
    if (m.hardSkinMax > 0) return _hs2Clamp(m.hardSkinMax, 0, HS2.MAX_H);
    if (m.hard) {
        let b = assignHardSkinBase(m);
        m._hsBase = b;
        m.hardSkinMax = b;
        if (m.hardSkin == null) m.hardSkin = b;
        return b;
    }
    return 0;
}

function getMobHardSkinLive(m) {
    let baseH = getMobHardSkinBase(m);
    if (!(baseH > 0)) return 0;
    let plate = Math.max(0, (m && m._steelPlate) || 0);
    let topH = Math.min(HS2.MAX_H, baseH + plate);
    let cut = canMobBeSundered(m) ? calcSunderCut(baseH, (m && m._sunderStacks) || 0) : 0;
    return Math.max(0, topH - cut);
}

function _syncMobHardSkinMirror(m) {
    if (!m) return;
    let baseH = getMobHardSkinBase(m);
    m.hardSkinMax = baseH;
    m.hardSkin = getMobHardSkinLive(m);
}

// ---------- 三、統一碎甲（Sunder）狀態機與鋼甲再生 2.0 ----------
let _hs2ActionSeq = 0;
function nextHardSkinActionId() { return ++_hs2ActionSeq; }

function applyMobSunder(target, stacks, opts) {
    if (!target || !(stacks > 0) || !canMobBeSundered(target)) return 0;
    let o = opts || {};
    let now = (typeof o.nowTick === 'number') ? o.nowTick : _hs2NowTick();
    let fort = isMobHardSkinFortified(target);
    let reqCap = Number(o.cap) || HS2.SUNDER_BASE_MAX_STACKS;
    let maxCap = fort ? Math.min(reqCap, HS2.SUNDER_BASE_MAX_STACKS) : _hs2Clamp(reqCap, 1, HS2.SUNDER_EXT_MAX_STACKS);
    let srcKey = String(o.sourceKey || 'generic');
    let icdTicks = (typeof o.icdTicks === 'number') ? o.icdTicks : HS2.SUNDER_DEFAULT_ICD_TICKS;
    let durationTicks = (typeof o.durationTicks === 'number') ? o.durationTicks : HS2.SUNDER_DURATION_TICKS;
    let actionId = (o.actionId != null) ? o.actionId : null;

    if (!target._sunderIcd || typeof target._sunderIcd !== 'object') target._sunderIcd = {};
    let rec = target._sunderIcd[srcKey];
    if (!rec) { rec = { readyTick: 0, actionId: null }; target._sunderIcd[srcKey] = rec; }

    if (actionId !== null && rec.actionId === actionId) return 0;
    if (!o.ignoreIcd && now < rec.readyTick) return 0;

    let cur = target._sunderStacks || 0;
    let activeCap = Math.max(target._sunderMaxCap || HS2.SUNDER_BASE_MAX_STACKS, maxCap);
    if (fort) activeCap = Math.min(activeCap, HS2.SUNDER_BASE_MAX_STACKS);

    // 低階來源不可替高層數續時（僅當來源上限 >= 現有層數才刷新）
    if (maxCap < cur) return 0;

    rec.actionId = actionId;
    rec.readyTick = now + icdTicks;

    let nextStacks = Math.min(maxCap, cur + stacks);
    let added = Math.max(0, nextStacks - cur);
    target._sunderStacks = nextStacks;
    target._sunderMaxCap = Math.max(HS2.SUNDER_BASE_MAX_STACKS, activeCap);
    target._sunderUntilTick = Math.max(target._sunderUntilTick || 0, now + durationTicks);

    // 鋼甲再生 2.0 即時中斷：碎甲一達 3 層立即清除既有甲片並轉換狀態（僅在狀態轉換時記錄一次日誌）
    if (nextStacks >= 3 && typeof egMobHasAffix === 'function' && egMobHasAffix(target, 'steel_regen')) {
        let prevSt = target._steelRegenState || 'idle';
        let hadPlate = (target._steelPlate || 0) > 0;
        target._steelPlate = 0;
        target._steelRegenState = 'cut';
        if ((prevSt !== 'cut' || hadPlate) && now - (target._steelRegenCutLogTick || -999) >= 60) {
            target._steelRegenCutLogTick = now;
            if (typeof logCombat === 'function') {
                logCombat(`🔨 <span class="text-emerald-300 font-bold">【再生中斷】</span>碎甲壓制了 <span class="${typeof getMobColor === 'function' ? getMobColor(target.lv) : ''}">${target.n}</span> 的鋼甲再生！`, 'player-special');
            }
        }
    }
    _syncMobHardSkinMirror(target);
    return added;
}

function tickMobSunder(m, nowTick) {
    if (!m) return;
    let now = (typeof nowTick === 'number') ? nowTick : _hs2NowTick();
    if ((m._sunderStacks || 0) > 0 && now >= (m._sunderUntilTick || 0)) {
        while (m._sunderStacks > 0 && now >= m._sunderUntilTick) {
            m._sunderStacks--;
            m._sunderUntilTick += HS2.SUNDER_DECAY_TICKS;
        }
        if (m._sunderStacks <= 0) {
            m._sunderStacks = 0;
            m._sunderMaxCap = HS2.SUNDER_BASE_MAX_STACKS;
            m._sunderUntilTick = 0;
        }
        _syncMobHardSkinMirror(m);
    }
}

// 🛡️ 鋼甲再生 2.0（每 6 秒 = 60 ticks 結算一次）
//   • 碎甲 0 層：_steelPlate +5% baseH（累積上限 15% baseH，總硬皮不破 200）
//   • 碎甲 1~2 層：壓制（不增甲片，但消耗 1 層碎甲）
//   • 碎甲 ≥ 3 層：再生中斷！（不再生、不掉層，清空全部甲片，每 6 秒最多提示一次）
function tickMobSteelRegen(m, nowTick) {
    if (!m) return null;
    let baseH = getMobHardSkinBase(m);
    if (!(baseH > 0)) return null;
    let now = (typeof nowTick === 'number') ? nowTick : _hs2NowTick();
    let stacks = m._sunderStacks || 0;
    if (stacks >= 3) {
        let prevSt = m._steelRegenState || 'idle';
        let hadPlate = (m._steelPlate || 0) > 0;
        m._steelPlate = 0;
        m._steelRegenState = 'cut';
        _syncMobHardSkinMirror(m);
        if ((prevSt !== 'cut' || hadPlate) && now - (m._steelRegenCutLogTick || -999) >= 60) {
            m._steelRegenCutLogTick = now;
            if (typeof logCombat === 'function') {
                logCombat(`🔨 <span class="text-emerald-300 font-bold">【再生中斷】</span>碎甲壓制了 <span class="${typeof getMobColor === 'function' ? getMobColor(m.lv) : ''}">${m.n}</span> 的鋼甲再生！`, 'player-special');
            }
        }
        return 'cut';
    }
    if (stacks >= 1) {
        m._sunderStacks = Math.max(0, stacks - 1);
        if (m._sunderStacks === 0) m._sunderMaxCap = HS2.SUNDER_BASE_MAX_STACKS;
        m._steelRegenState = 'sup';
        _syncMobHardSkinMirror(m);
        return 'sup';
    }
    let step = Math.max(1, Math.round(baseH * 0.05));
    let capPlate = Math.max(1, Math.round(baseH * 0.15));
    let maxAdd = Math.max(0, HS2.MAX_H - baseH);
    m._steelPlate = Math.min(capPlate, maxAdd, (m._steelPlate || 0) + step);
    m._steelRegenState = (m._steelPlate > 0) ? 'on' : 'idle';
    _syncMobHardSkinMirror(m);
    return m._steelRegenState;
}

// ---------- 四、武器與角色穿透彙總（單一真相：戰鬥與 UI 共用） ----------
function getWeaponInnateHardPen(wpnDef, wpnId) {
    if (!wpnDef) return 0;
    let pen = 0;
    let tags = (typeof getWeaponTags === 'function' && wpnId) ? getWeaponTags(wpnId) : [];
    let nm = wpnDef.n || '';
    if (tags.includes('單手鈍器') || tags.includes('雙手鈍器')) pen = Math.max(pen, 30);
    if (wpnId === 'wpn_damascus' || wpnId === 'wpn_xbow_abyss' || wpnId === 'wpn_emperor_blade' ||
        wpnId === 'wpn_cursed_emperor_blade' || wpnId === 'wpn_uncursed_emperor_blade' ||
        /冥皇執行劍|大馬士革刀|暗黑十字弓/.test(nm)) {
        pen = Math.max(pen, 25);
    }
    if (tags.includes('鋼爪') || wpnDef.chainsword) pen = Math.max(pen, 20);
    if (wpnDef.isWand || /魔杖|法杖/.test(nm)) pen = Math.max(pen, 10);
    if (pen === 0 && wpnDef.ignHardSkin) pen = 20;   // 其他具名貫穿武器統一轉為 20 點
    return pen;
}

function getWeaponSunderProfile(wpnDef, wpnId, suppressEff) {
    if (!wpnDef) return { chance: 1.0, stacks: 1, cap: 2, icdTicks: 10, key: 'basic' };
    // 遺物神器專屬碎甲（取代舊 hardWear: 100）
    if (wpnId === 'relic_scorch_greatsword') {
        return { chance: 1.0, stacks: 3, cap: 6, icdTicks: 8, key: 'wpn:' + wpnId };
    }
    if (wpnId === 'relic_fighter_axe') {
        return { chance: 1.0, stacks: 2, cap: 5, icdTicks: 6, key: 'wpn:' + wpnId };
    }
    // 大馬士革鋼爪／雙刀（取代舊 hardWear: 1）
    if (wpnId === 'wpn_claw_damascus' || wpnId === 'wpn_dual_damascus') {
        return { chance: 0.30, stacks: 1, cap: 4, icdTicks: 10, key: 'wpn:' + wpnId };
    }
    let tags = (typeof getWeaponTags === 'function' && wpnId) ? getWeaponTags(wpnId) : [];
    if (!suppressEff && wpnDef.eff === 'crush') {
        return { chance: 0.35, stacks: 1, cap: 4, icdTicks: 12, key: 'wpn_crush' };
    }
    if (!suppressEff && tags.includes('單手鈍器')) {
        return { chance: 0.20, stacks: 1, cap: 4, icdTicks: 12, key: 'wpn_blunt1h' };
    }
    if (wpnDef.hardWear > 0) {
        return { chance: 0.30, stacks: 1, cap: 4, icdTicks: 10, key: 'wpn:' + (wpnId || 'hw') };
    }
    // 一般物理普攻最多疊至 2 層
    return { chance: 1.0, stacks: 1, cap: 2, icdTicks: 10, key: 'basic' };
}

// 取得角色常駐原始穿透點數（供戰鬥公式與 UI 即時物傷減免計算共用）
function getEntityPersistentHardPen(ent, wpnInst, isRanged) {
    if (!ent) return 0;
    let isClassic = !!ent.classicMode;
    let wInst = wpnInst || (ent.eq && ent.eq.wpn) || null;
    let wId = (wInst && wInst.id) || '';
    let wDef = (typeof DB !== 'undefined' && DB.items && wId) ? DB.items[wId] : null;
    let total = 0;

    // 1. 武器內建穿透
    total += getWeaponInnateHardPen(wDef, wId);

    // 2. 武器六階分級穿透（0 / 3 / 8 / 14 / 22 / 30）
    if (!isClassic && typeof getWeaponGradeCombatBonus === 'function' && (wInst || wId)) {
        let wg = getWeaponGradeCombatBonus(wInst || wId, false);
        if (wg && !wg.isMagic && wg.ignHardPct > 0) total += wg.ignHardPct;
    }

    // 3. 遺物石 A 群組（上限 52，由 js/44-relic-stones.js 預先套用副手×0.5 與 100/50/25% 多石衰減）
    if (!isClassic && typeof rsGetHardSkinPenPoints === 'function') {
        total += Math.min(HS2.RELIC_GROUP_CAP, rsGetHardSkinPenPoints(ent));
    } else if (!isClassic && typeof rsGetHardSkinIgnorePct === 'function') {
        total += Math.min(HS2.RELIC_GROUP_CAP, Math.round(rsGetHardSkinIgnorePct(ent) * 100));
    }
    // 🐉 v4.65.2 六龍遺物石共鳴（4 龍以上）：獨立無視硬皮 +8 點
    if (!isClassic && ent._sixDragons && ent._sixDragons.count >= 4) {
        total += 8;
    }

    // 4. 裝備＋重鑄開天闢地 B 群組（加總封頂 28）
    let equipB = 0;
    if (wInst && wInst.hardSkinPenPts > 0) equipB += wInst.hardSkinPenPts;
    if (ent.eq) {
        for (let k in ent.eq) {
            if (k === 'wpn' || k === 'offwpn') continue;
            let e = ent.eq[k]; if (!e) continue;
            let ed = (typeof DB !== 'undefined' && DB.items) ? DB.items[e.id] : null;
            if (ed && ed.hardSkinIgnorePct > 0) {
                // 支配之塔神話飾品／脛甲轉新配額（6%→4, 4%→4, 8%→6）
                equipB += (ed.hardSkinIgnorePct >= 8 ? 6 : 4);
            }
        }
    }
    if (ent._ancientDemonSet2) equipB += 6;
    total += Math.min(HS2.EQUIP_GROUP_CAP, equipB);

    // 5. 變身 C 群組（取最高）
    if (ent._polyHardSkinIgnorePct > 0) {
        let pPen = Math.min(20, Math.round(ent._polyHardSkinIgnorePct * 1.65));
        total += pPen;
    }

    // 6. 王魂共鳴／BOSS 常駐特效 D 群組（取最高）
    let bossD = 0;
    if (typeof bossResonanceCfg === 'function') {
        let rc = bossResonanceCfg(ent);
        if (rc && rc.ignHard > 0) bossD = Math.max(bossD, rc.ignHard >= 0.45 ? 20 : 12);
    }
    if (typeof hasBossPower === 'function') {
        if (hasBossPower(ent, 'dantes_crown')) bossD = Math.max(bossD, 12);
        let bpKey = (wDef && wDef.bossLegendPower) ? wDef.bossLegendPower.key : '';
        let hasBp = k => bpKey === k || hasBossPower(ent, k);
        if (hasBp('blood_rage')) bossD = Math.max(bossD, 12);
        if (hasBp('phoenix_rebirth') || hasBp('frost_shatter') || hasBp('shadow_blade')) bossD = Math.max(bossD, 10);
        if (hasBp('shield_xbow') && ent.eq && ent.eq.shield) bossD = Math.max(bossD, 10);
    }
    total += bossD;

    // 7. 職業常駐被動＋套裝＋精通 E 群組（套裝不限職業皆可觸發，防跨職穿裝回歸）
    let clsE = 0;
    let isMaster = (mk) => ent.mastery === mk || (typeof hasMastery === 'function' && ent === (typeof player !== 'undefined' ? player : null) && hasMastery(mk));
    if (!isRanged && typeof lrMeleeIgnoreHardPct === 'function') {
        clsE += lrMeleeIgnoreHardPct(ent);
    }
    if (isRanged && ent._setGale5) clsE += 12;
    if (ent._setShadow5) clsE += 14;
    if (ent._setSwordSaint3) clsE += 12;
    if (ent.cls === 'knight') {
        if (ent.eq && ent.eq.shield && wDef && !wDef.w2h && !isRanged) clsE += 10;   // 騎士單手劍盾
        if (isMaster('k_cleave') && wDef && wDef.eff === 'cleave') clsE += 12;      // 切割精通
        if (isMaster('k_counter') || isMaster('k_pierce')) clsE += 10;
    }
    if (ent.cls === 'elf') {
        if (isRanged && ent.buffs && ent.buffs.sk_elf_preciseshot > 0) clsE += 13;
        if (ent.buffs && ent.buffs.sk_elf_steelguard > 0) clsE += 10;
        if (isMaster('e_rapid')) clsE += 10;
    }
    if (ent.cls === 'dark') {
        if (isMaster('d_crit') || isMaster('d_evade')) clsE += 14;
    }
    if (ent.cls === 'dragon') {
        if (isMaster('k_chainblade') || isMaster('k_weakness')) clsE += 12;
    }
    if (ent.cls === 'fencer') {
        if (isMaster('f_phantom')) clsE += 12;
        if (!isRanged && ent.buffs && ent.buffs.sk_fencer_damascus > 0) clsE += 14;
    }
    if (ent.cls === 'royal') {
        if (isMaster('k_royal_sword')) clsE += 10;
    }
    if (ent.cls === 'warrior') {
        if (ent.eq && ent.eq.offwpn) clsE += 10;
    }
    total += clsE;

    return Math.max(0, Math.round(total));
}

function getSummonPetHardPen(owner) {
    if (!owner) return 20;
    let ow = owner.eq && owner.eq.wpn;
    let owDef = (ow && typeof DB !== 'undefined' && DB.items) ? DB.items[ow.id] : null;
    let owRanged = !!(owDef && (owDef.isBow || owDef.ranged));
    let ownerRaw = getEntityPersistentHardPen(owner, ow, owRanged);
    let isSpecialized = (typeof getCommandMode === 'function' && getCommandMode(owner) !== 'assist');
    let assistPen = Math.min(80, 20 + Math.floor(ownerRaw * 0.5));
    let basePen = isSpecialized ? Math.min(100, Math.max(ownerRaw, assistPen)) : assistPen;
    let soulFlat = 0;
    if (owner._rsCombat && owner._rsCombat.runewords && owner._rsCombat.runewords.rw_soul_dominion) {
        soulFlat = 10;
    }
    return basePen + soulFlat;   // 單次交由 calcHardSkinMult 內部 softPen 處理，絕不重複遞減
}

// ---------- 五、UI 單一真相（ViewModel ＋ 雙端渲染器） ----------
function getMobHardSkinView(m, attackerPenOverride) {
    let baseH = getMobHardSkinBase(m);
    if (!(baseH > 0)) return null;
    // 盾徽依「當前世界實際硬皮 baseH」動態變色（如吉爾塔斯：一般 115 金盾 → 席琳 160 紅盾 → 瘋狂 200 紅盾）
    let meta = getHardSkinTier(baseH);
    let wCfg = getMobWorldTierConfig(m);
    let stacks = (m && m._sunderStacks) || 0;
    let fort = isMobHardSkinFortified(m);
    let maxStacks = fort ? HS2.SUNDER_BASE_MAX_STACKS : Math.max(HS2.SUNDER_BASE_MAX_STACKS, (m && m._sunderMaxCap) || HS2.SUNDER_BASE_MAX_STACKS);
    let plate = Math.max(0, (m && m._steelPlate) || 0);
    let liveH = getMobHardSkinLive(m);
    let cut = canMobBeSundered(m) ? calcSunderCut(baseH, stacks) : 0;
    let floorH = fort ? Math.max(0, baseH - calcSunderCut(baseH, HS2.SUNDER_BASE_MAX_STACKS)) : 0;
    let resFloor = hardSkinResidualFloor(baseH, m);

    let rawPen = (typeof attackerPenOverride === 'number')
        ? attackerPenOverride
        : ((typeof player !== 'undefined' && player) ? getEntityPersistentHardPen(player, player.eq && player.eq.wpn, !!(player.eq && player.eq.wpn && DB && DB.items && DB.items[player.eq.wpn.id] && (DB.items[player.eq.wpn.id].isBow || DB.items[player.eq.wpn.id].ranged))) : 0);

    let isClassicBypass = !!(typeof player !== 'undefined' && player && player.classicMode && player.eq && player.eq.wpn && DB && DB.items && DB.items[player.eq.wpn.id] && DB.items[player.eq.wpn.id].ignHardSkin);
    let hsInfo = calcHardSkinMult({
        baseH: baseH, mob: m, steelPlate: plate, sunderStacks: stacks,
        persistentPen: rawPen, activePen: 0,
        canSunder: canMobBeSundered(m), classicBypass: isClassicBypass
    });
    let dmgRedPct = Math.round((1 - hsInfo.mult) * 100);
    let now = _hs2NowTick();
    let remSec = (stacks > 0 && (m._sunderUntilTick || 0) > now) ? ((m._sunderUntilTick - now) / 10).toFixed(1) : null;
    let hasSteelRegen = (typeof egMobHasAffix === 'function') ? egMobHasAffix(m, 'steel_regen') : false;
    // 即時由現行 stacks 與 plate 推導鋼甲再生顯示狀態，消除 6 秒刷新延遲
    let regenState = hasSteelRegen ? (stacks >= 3 ? 'cut' : (stacks >= 1 ? 'sup' : (plate > 0 ? 'on' : 'idle'))) : null;

    return {
        meta: meta, wCfg: wCfg, baseH: baseH, liveH: liveH, cut: cut, plate: plate,
        stacks: stacks, maxStacks: maxStacks, fort: fort, floorH: floorH, resFloor: resFloor,
        rawPen: rawPen, effPen: hsInfo.effPen, residual: hsInfo.residual,
        mult: hsInfo.mult, dmgRedPct: dmgRedPct, remSec: remSec,
        hasSteelRegen: hasSteelRegen, regenState: regenState,
        canSunder: canMobBeSundered(m)
    };
}

function buildHardSkinTooltipText(m, attackerPenOverride) {
    let v = getMobHardSkinView(m, attackerPenOverride);
    if (!v) return '';
    let worldTag = (v.wCfg && m && m.boss && m.race !== '建築') ? `${v.wCfg.label} ｜ ` : '';
    let lines = [
        `${worldTag}${v.meta.name}硬皮 ${v.liveH}（基礎 ${v.baseH}${v.plate > 0 ? `＋鋼甲${v.plate}` : ''}）`,
        `你的有效穿透 ${v.effPen.toFixed(1)} → 剩餘硬皮 ${v.residual.toFixed(1)} → 物理傷害 -${v.dmgRedPct}%`,
        `魔法傷害不受硬皮影響`
    ];
    if (v.stacks > 0) {
        lines.push(`🔨 碎甲 ${v.stacks}/${v.maxStacks}：硬皮 -${v.cut}${v.remSec ? `（${v.remSec}s 後開始消退）` : ''}`);
    }
    if (v.fort) {
        lines.push(`◆ 強韌目標：碎甲上限 4 層（最低硬皮 ${v.floorH}，穿透底線 ${v.resFloor}）`);
    } else if (!v.canSunder) {
        lines.push(`🏰 建築目標：免疫碎甲`);
    } else if (m && m.boss && v.wCfg && (v.wCfg.key === 'normal' || v.wCfg.key === 'classic')) {
        lines.push(`🌿 ${v.wCfg.short}模式：無強韌底線，穿透與碎甲可完全破防`);
    }
    if (v.hasSteelRegen) {
        lines.push(`⚙ 鋼甲再生：碎甲達 3 層即可中斷再生並清除甲片`);
    }
    return lines.join('\n');
}

function _hs2RenderPipsHtml(stacks, maxStacks, hasSteelRegen) {
    let html = '';
    for (let i = 1; i <= maxStacks; i++) {
        let on = i <= stacks;
        let ext = i > HS2.SUNDER_BASE_MAX_STACKS;
        html += `<span class="hs-pip${on ? ' is-on' : ''}${ext ? ' is-ext' : ''}"></span>`;
        if (hasSteelRegen && i === 3) {
            html += `<span class="hs-regen-mark${stacks >= 3 ? ' is-cut' : ''}" title="碎甲 3 層中斷鋼甲再生"></span>`;
        }
    }
    return html;
}

// 1) 怪物圖片正下方：極簡硬皮等階標誌（推薦混合：Desktop=盾牌＋等階名 / Mobile=純盾牌圓徽章 / Wiki=盾牌＋等階＋基礎值）
function renderHardSkinTierBadge(m, variant) {
    let v = getMobHardSkinView(m);
    if (!v) return '';
    let t = v.meta;
    let tip = buildHardSkinTooltipText(m).replace(/"/g, '&quot;');
    let style = `--hs-t:${t.text};--hs-b:${t.border};--hs-bg:${t.bg};--hs-g:${t.glow};`;
    let sunCls = v.stacks > 0 ? ' is-sundered' : '';
    let fortCls = v.fort ? ' is-fort' : '';

    if (variant === 'wiki') {
        let isBossWorldScaled = !!(m && m.boss && m.race !== '建築' && !_HS2_SIEGE_IMMUNE_NAMES.has(m.n || '') && !/^【劇情】/.test(m.n || ''));
        if (isBossWorldScaled) {
            let hNorm = assignHardSkinBase(m, { worldKey: 'normal' });
            let hSh   = assignHardSkinBase(m, { worldKey: 'sherine' });
            let hMad  = assignHardSkinBase(m, { worldKey: 'mad' });
            let tMad  = getHardSkinTier(hMad) || t;
            let wStyle = `--hs-t:${tMad.text};--hs-b:${tMad.border};--hs-bg:${tMad.bg};--hs-g:${tMad.glow};`;
            let wTip = `世界分階硬皮：🌿一般 ${hNorm} ｜ 🔮席琳 ${hSh} ｜ 🔥瘋狂 ${hMad}（公式 100/(100+殘值)）`;
            return `<span class="hs-tier-pill hs-wiki" style="${wStyle}" title="${wTip}">${hardSkinIconSVG(tMad, 12, false)}<b>${tMad.name} ${hNorm}~${hMad}</b></span>`;
        }
        return `<span class="hs-tier-pill hs-wiki${fortCls}" style="${style}" title="${tip}">${hardSkinIconSVG(t, 12, false)}<b>${t.name} ${v.baseH}</b>${v.fort ? '<em>◆</em>' : ''}</span>`;
    }
    if (variant === 'mobile') {
        return `<span class="hs-tier-ico${sunCls}${fortCls}" style="${style}" title="${tip}" aria-label="${t.name}硬皮">${hardSkinIconSVG(t, 12, v.stacks > 0)}</span>`;
    }
    // Desktop：極簡盾牌＋等階名（無數值／無進度條／無層點，碎甲僅微變裂盾＋虛線）
    return `<span class="hs-tier-pill hs-desktop${sunCls}${fortCls}" style="${style}" title="${tip}">${hardSkinIconSVG(t, 11, v.stacks > 0)}<b>${t.name}</b></span>`;
}

// 僅 BOSS 才在血量條上方顯示硬皮質條；一般／精英硬皮怪只顯示腳下盾徽
function isHardSkinBarMob(m) {
    if (!m) return false;
    return !!m.boss;
}

// 2) Desktop BOSS 血條正上方：硬皮條 ＋ 破甲層數列（由 09-vfx-render.js 直接插在血條上方）
function renderBossHardSkinStack(m, compact) {
    if (!isHardSkinBarMob(m)) return '';
    let v = getMobHardSkinView(m);
    if (!v) return '';
    let t = v.meta;
    let tip = buildHardSkinTooltipText(m).replace(/"/g, '&quot;');
    let livePct = Math.max(0, Math.min(100, Math.round((v.liveH / Math.max(1, v.baseH)) * 100)));
    let cutPct = Math.max(0, Math.min(100 - livePct, Math.round((v.cut / Math.max(1, v.baseH)) * 100)));
    let floorPct = v.fort ? Math.max(0, Math.min(100, Math.round((v.floorH / Math.max(1, v.baseH)) * 100))) : 0;
    let style = `--hs-t:${t.text};--hs-b:${t.border};--hs-bg:${t.bg};--hs-g:${t.glow};--hs-grad:${t.grad};`;

    let regenTag = '';
    if (v.hasSteelRegen) {
        if (v.regenState === 'cut') regenTag = '<span class="hs-rg-tag is-cut">⚙再生中斷</span>';
        else if (v.regenState === 'sup') regenTag = '<span class="hs-rg-tag is-sup">⚙壓制中</span>';
        else if (v.plate > 0) regenTag = `<span class="hs-rg-tag is-on">⚙鋼甲+${v.plate}</span>`;
    }
    let redTxt = v.dmgRedPct <= 0 ? '<span class="hs-red is-zero">已破穿</span>' : `<span class="hs-red">物傷 -${v.dmgRedPct}%</span>`;
    let pipsRow = v.canSunder
        ? `<div class="hs-boss-sunder${v.stacks > 0 ? ' is-active' : ''}">
             <div class="hs-bs-l"><span class="hs-bs-ico">🔨</span><div class="hs-pips">${_hs2RenderPipsHtml(v.stacks, v.maxStacks, v.hasSteelRegen)}</div><span class="hs-bs-cnt">${v.stacks}/${v.maxStacks}${v.cut > 0 ? ` <em>-${v.cut}</em>` : ''}</span></div>
             <div class="hs-bs-r">${regenTag}${v.remSec ? `<span class="hs-bs-tm">${v.remSec}s</span>` : '<span class="hs-bs-idle">未破甲</span>'}</div>
           </div>`
        : '';

    return `<div class="hs-boss-panel${compact ? ' is-compact' : ''}${v.fort ? ' is-fort' : ''}" style="${style}" title="${tip}">
        <div class="hs-bp-top">
            <span class="hs-bp-l">${hardSkinIconSVG(t, 12, v.stacks > 0)}<b style="color:${t.text}">${compact ? t.name : t.name + '硬皮'}</b><span class="hs-bp-num">${v.liveH}/${v.baseH}</span>${v.fort ? '<span class="hs-bp-gem">◆</span>' : ''}</span>
            ${redTxt}
        </div>
        <div class="hs-bp-track">
            <div class="hs-bp-fill" style="width:${livePct}%"></div>
            ${cutPct > 0 ? `<div class="hs-bp-cut" style="left:${livePct}%;width:${cutPct}%"></div>` : ''}
            ${v.fort ? `<div class="hs-bp-floor" style="left:${floorPct}%"></div>` : ''}
        </div>
        ${pipsRow}
    </div>`;
}

// 3) Mobile 390×844 #mob-target-hud 血條正上方：僅 BOSS 顯示硬皮條 ＋ 破甲層數列
function renderMobTargetHudHardSkin(m) {
    if (!isHardSkinBarMob(m)) return '';
    let v = getMobHardSkinView(m);
    if (!v) return '';
    let t = v.meta;
    let livePct = Math.max(0, Math.min(100, Math.round((v.liveH / Math.max(1, v.baseH)) * 100)));
    let cutPct = Math.max(0, Math.min(100 - livePct, Math.round((v.cut / Math.max(1, v.baseH)) * 100)));
    let floorPct = v.fort ? Math.max(0, Math.min(100, Math.round((v.floorH / Math.max(1, v.baseH)) * 100))) : 0;
    let style = `--hs-t:${t.text};--hs-b:${t.border};--hs-bg:${t.bg};--hs-g:${t.glow};--hs-grad:${t.grad};`;

    let regenTag = '';
    if (v.hasSteelRegen) {
        if (v.regenState === 'cut') regenTag = '<span class="hs-rg-tag is-cut">⚙再生中斷</span>';
        else if (v.regenState === 'sup') regenTag = '<span class="hs-rg-tag is-sup">⚙壓制</span>';
        else if (v.plate > 0) regenTag = `<span class="hs-rg-tag is-on">⚙+${v.plate}</span>`;
    }
    let redTxt = v.dmgRedPct <= 0 ? '已破穿' : `物傷 -${v.dmgRedPct}%`;
    let sunderRow = v.canSunder
        ? `<div class="mob-tgt-sunder">
             <div class="mob-ts-l"><span class="mob-ts-lbl">🔨 碎甲</span><div class="hs-pips">${_hs2RenderPipsHtml(v.stacks, v.maxStacks, v.hasSteelRegen)}</div><span class="mob-ts-cnt">${v.stacks}/${v.maxStacks}${v.cut > 0 ? ` <em>(-${v.cut})</em>` : ''}</span></div>
             <div class="mob-ts-r">${regenTag}${v.fort ? `<span class="mob-ts-fl">底線${v.floorH}</span>` : ''}${v.remSec ? `<span class="mob-ts-tm">${v.remSec}s</span>` : '<span class="hs-bs-idle">待破甲</span>'}</div>
           </div>`
        : '';

    return `<div class="mob-tgt-hs-wrap" style="${style}" onclick="mobToggleHardSkinTip(event)">
        <div class="mob-tgt-hs-bar${v.fort ? ' is-fort' : ''}">
            <div class="mob-tgt-hs-track">
                <div class="mob-tgt-hs-fill" style="width:${livePct}%"></div>
                ${cutPct > 0 ? `<div class="mob-tgt-hs-cut" style="left:${livePct}%;width:${cutPct}%"></div>` : ''}
                ${v.fort ? `<div class="mob-tgt-hs-floor" style="left:${floorPct}%"></div>` : ''}
            </div>
            <div class="mob-tgt-hs-ol">
                <span class="mob-tgt-hs-ol-l">${hardSkinIconSVG(t, 11, v.stacks > 0)}<b style="color:${t.text}">${t.name}硬皮</b> ${v.liveH}/${v.baseH}${v.fort ? ' ◆' : ''}</span>
                <span class="mob-tgt-hs-ol-r">${redTxt}</span>
            </div>
        </div>
        ${sunderRow}
    </div>`;
}
