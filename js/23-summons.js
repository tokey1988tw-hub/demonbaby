// ============================================================
// js/23-summons.js — 🧙 玩家召喚術 v2（v3.2.19 依「召喚怪物.md」全面改版）
//   ・sk_summon 改為「多實體召喚物」：每隻有固定 HP、可被怪物攻擊、死亡會消失
//   ・召喚控制戒指（acc_summon_ctrl）不再附加效果：單純決定「能否開選單挑選特定召喚物」＋28~48階上限5→6
//   ・無戒指＝固定召喚「已解鎖最高階（上限 52 魔熊階）」的預設怪；有戒指＝技能清單點『選擇』開選單
//   ・攻速＝該怪攻擊動畫幀數決定（幀數/8fps＋0.7s 收招·轉檔時實測 baked）；傷害依階級解鎖等級與 HP 設計（血少傷高）；命中隨玩家等級
//   ・隊伍面板顯示每隻血量＋重新施放鈕；時間到或全滅自動重施；戰場八方向 sprite 走 js/22 寵物圖層
//   🧟 v3.2.21 擴充：玩家的 造屍術(sk_zombie)／召喚屬性精靈(sk_elf_summon)／召喚強力屬性精靈(sk_elf_summon2) 也走本模組
//     ・三系互斥（SUMMON_BUFF_IDS）→ 共用 player.summonsV2 實體清單＋隊伍面板＋js/22 渲染＋js/04 受害者池（權重 召喚術/造屍術＝4·屬性精靈＝3·見 js/04 summonAggroWeight）
//     ・造屍術：玩家等級分階（法師 24/32/40/44/48/52 → Lv10~20 殭屍·HP100~800；妖精 48+ 固定 Lv10/HP100）·傷害比照召喚術模型
//     ・屬性精靈：v3.2.26 四屬性獨立表（骰/縮放逐屬性·攻速 16~18 ticks）走 spiritAttackOnce·精靈精通→精靈王升級（_elfSpiritKingOverride·js/07）——HP 實體＋戰場動態
//   ⚠️ 迷魅／傭兵的召喚 維持舊管線（setupSummon/summonTick）不動——只有「玩家」的上述技能走本模組
// ============================================================
'use strict';

// ---------- 一、召喚表（11 階·31 怪）----------
// aspd(ticks)＝攻擊動畫幀數×1.25＋7（= 幀數/8fps＋0.7 秒收招·summon-frames.json 實測）
// ring:true＝需召喚控制戒指才能選；每階第一隻＝無戒指時的預設怪（52 階以上全部需戒指·無戒上限＝魔熊階預設）
// proc：攻擊時機率觸發（kind: magic單體魔法 / magicAll全體魔法 / poison單體中毒 / poisonAll全體中毒；heavy=傷害倍率）
const SUMMON_TIERS = [
    { reqLv: 28, div: 8,  cap: 5, ringCap: 6, mobs: [
        { n: '哈柏哥布林', lv: 20, hp: 300, aspd: 16 },
        { n: '艾多倫',     lv: 20, hp: 180, aspd: 17, ring: true },
        { n: '安普',       lv: 20, hp: 120, aspd: 12, ring: true } ] },
    { reqLv: 32, div: 8,  cap: 5, ringCap: 6, mobs: [
        { n: '甘地妖魔',     lv: 24, hp: 350, aspd: 12 },
        { n: '都達瑪拉妖魔', lv: 24, hp: 210, aspd: 15, ring: true },
        { n: '妖魔巡守',     lv: 24, hp: 140, aspd: 12, ring: true } ] },
    { reqLv: 36, div: 8,  cap: 5, ringCap: 6, mobs: [
        { n: '狂野毒牙', lv: 28, hp: 400, aspd: 16 },
        { n: '狂野之毒', lv: 28, hp: 240, aspd: 16, ring: true, proc: [{ kind: 'poison', p: 0.10, name: '劇毒撕咬' }] },
        { n: '狂野之魔', lv: 28, hp: 160, aspd: 16, ring: true, proc: [{ kind: 'magic', p: 0.10, name: '水泡', ele: 'water' }] } ] },
    { reqLv: 40, div: 8,  cap: 5, ringCap: 6, mobs: [
        { n: '食人妖精',   lv: 32, hp: 450, aspd: 13 },
        { n: '食人妖精王', lv: 32, hp: 400, aspd: 13, ring: true },
        { n: '冰人',       lv: 32, hp: 180, aspd: 17, ring: true, proc: [{ kind: 'magic', p: 0.10, name: '冰錐', ele: 'water' }] } ] },
    { reqLv: 44, div: 8,  cap: 5, ringCap: 6, mobs: [
        { n: '狂暴蜥蜴人', lv: 36, hp: 500, aspd: 17 },
        { n: '重裝蜥蜴人', lv: 36, hp: 300, aspd: 18, ring: true },
        { n: '高等蜥蜴人', lv: 36, hp: 200, aspd: 17, ring: true, proc: [{ kind: 'magic', p: 0.10, name: '水泡', ele: 'water' }] } ] },
    { reqLv: 48, div: 8,  cap: 5, ringCap: 6, mobs: [
        { n: '火蜥蜴',     lv: 40, hp: 550, aspd: 16 },
        { n: '火焰戰士',   lv: 40, hp: 330, aspd: 17, ring: true },
        { n: '火焰弓箭手', lv: 40, hp: 220, aspd: 21, ring: true } ] },
    { reqLv: 52, div: 8,  cap: 5, ringCap: 5, mobs: [
        { n: '魔熊',   lv: 44, hp: 600, aspd: 15 },
        { n: '魔狼',   lv: 44, hp: 360, aspd: 17, ring: true },
        { n: '魔蝙蝠', lv: 44, hp: 240, aspd: 22, ring: true, proc: [{ kind: 'magic', p: 0.10, name: '超音波', ele: 'none' }] } ] },
    { reqLv: 56, div: 10, cap: 4, ringCap: 4, mobs: [
        { n: '巨大守護螞蟻',   lv: 48, hp: 650, aspd: 13, ring: true },
        { n: '強化白螞蟻群',   lv: 48, hp: 390, aspd: 17, ring: true },
        { n: '巨大強化白螞蟻', lv: 48, hp: 260, aspd: 15, ring: true, proc: [{ kind: 'poisonAll', p: 0.10, name: '噴射毒液' }] } ] },
    { reqLv: 60, div: 12, cap: 4, ringCap: 4, mobs: [
        { n: '地獄奴隸', lv: 52, hp: 700, aspd: 13, ring: true },
        { n: '闇精靈王', lv: 52, hp: 420, aspd: 18, ring: true },
        { n: '食腐獸',   lv: 52, hp: 280, aspd: 15, ring: true, proc: [{ kind: 'poisonAll', p: 0.10, name: '噴射毒液' }] } ] },
    { reqLv: 64, div: 20, cap: 2, ringCap: 2, mobs: [
        { n: '地獄束縛犬', lv: 50, hp: 750, aspd: 15, ring: true, proc: [{ kind: 'magicAll', p: 0.10, name: '火焰噴吐', ele: 'fire' }] } ] },
    { reqLv: 68, reqCha: 36, fixedCount: 1, cap: 1, ringCap: 1, mobs: [
        { n: '變形怪首領', lv: 53, hp: 800, aspd: 17, ring: true, proc: [{ kind: 'magic', p: 0.15, name: '冰裂術', ele: 'water' }, { kind: 'magic', p: 0.15, name: '烈炎術', ele: 'fire' }] } ] },
    { reqLv: 72, reqCha: 36, fixedCount: 1, cap: 1, ringCap: 1, mobs: [
        { n: '巨大牛人', lv: 53, hp: 1000, aspd: 15, ring: true, proc: [{ kind: 'magic', p: 0.20, name: '寒冰鎚', ele: 'water', heavy: 1.6, slow: true }] } ] },
    { reqLv: 72, reqCha: 44, fixedCount: 1, cap: 1, ringCap: 1, premium: 1.15, mobs: [
        { n: '黑豹', lv: 63, hp: 2000, aspd: 22, ring: true, proc: [{ kind: 'magic', p: 0.20, name: '地面震裂', ele: 'earth', heavy: 1.6, stun: true }] } ] },
    { reqLv: 80, reqSkill: 'sk_mage_greater_summon', fixedCount: 1, cap: 1, ringCap: 1, premium: 1.55, mobs: [
        { n: '深淵黑豹王', formGfx: '黑豹', lv: 85, hp: 4200, aspd: 14, proc: [{ kind: 'magicAll', p: 0.25, name: '暗影震裂', ele: 'earth', heavy: 1.85, stun: true }] } ] }
];
const SUMMON_NO_RING_MAX_LV = 52;   // 無戒指：固定召喚「已解鎖最高階」預設怪，上限 52 魔熊階（習得《終極召喚術》Lv.80+ 預設召喚深淵黑豹王）

function _sumTierOf(name) { for (const t of SUMMON_TIERS) { const m = t.mobs.find(x => x.n === name); if (m) return { tier: t, mob: m }; } return null; }
// 🩸 v3.3.23 owner 參數化（預設玩家·傭兵召喚術傳 ally）：選怪/數量/傷害/命中皆依 owner 的等級·魅力·召喚控制戒指。
function _sumQualified(name, owner) {   // owner 目前可召喚此怪？（等級＋魅力＋戒指＋終極召喚術）
    owner = owner || player;
    const e = _sumTierOf(name); if (!e) return false;
    if ((owner.lv || 1) < e.tier.reqLv) return false;
    if (e.tier.reqSkill && !(typeof lrHasSkill === 'function' && lrHasSkill(owner, e.tier.reqSkill))) return false;
    if (e.tier.reqCha && ((owner.d && owner.d.cha) || 0) < e.tier.reqCha) return false;
    if (e.mob.ring && !hasSummonCtrlRing(owner)) return false;
    return true;
}
function _sumDefaultForm(owner) {   // 無戒指（或未選擇）的預設：習得《終極召喚術》且 Lv.80+ 預設召喚深淵黑豹王；否則已解鎖最高階（≤52）的第一隻
    owner = owner || player;
    if ((owner.lv || 1) >= 80 && typeof lrHasSkill === 'function' && lrHasSkill(owner, 'sk_mage_greater_summon')) return '深淵黑豹王';
    let best = null;
    for (const t of SUMMON_TIERS) {
        if (t.reqSkill) continue;
        if (t.reqLv > SUMMON_NO_RING_MAX_LV) continue;
        if ((owner.lv || 1) >= t.reqLv) best = t.mobs[0].n;
    }
    return best;
}
function _sumCountFor(name, owner) {   // 數量：floor((魅力+6)/div)·上限 cap（28~48 階有戒指 ringCap=6）；68/72 階固定 1
    owner = owner || player;
    const e = _sumTierOf(name); if (!e) return 0;
    if (e.tier.fixedCount) return e.tier.fixedCount;
    const cha = (owner.d && owner.d.cha) || 0;
    const n = Math.floor((cha + 6) / e.tier.div);
    const cap = hasSummonCtrlRing(owner) ? e.tier.ringCap : e.tier.cap;
    return Math.max(0, Math.min(cap, n));
}
// 傷害設計：整隊基準 DPS 由「魅力×玩家等級」連續成長，再由召喚階級按比例逐階增加。
//   同階以中位 HP 為基準套用溫和反向曲線：(中位HP/自身HP)^0.35；血越少 DPS 越高、血越多 DPS 越低。
//   🧙 v3.2.23 混合制（用戶拍板）：每隻單價＝隊伍基準 ÷ 該階數量上限（固定·不隨實際隻數變）
//   → 多隻＝成倍疊加（5 隻＝單隻的 5 倍·「單隻與多隻有正常倍數差」）；
//   → 後期階級上限縮小（64 階 2 隻·68/72 階固定 1 隻）→ 單隻天生承載半隊/整隊基準，
//     滿編時（1~2 隻）總傷仍嚴格超越所有前面階級的滿隊（基準每階 +7 遞增）；
//   🧙 v3.2.24 每一隻完全獨立（用戶拍板「依數量真實出現·每隻血量/傷害獨立計算」）：
//   → 戒指加召的第 6 隻也是全額單價（總傷 6/5×基準）——隻數只增不稀釋，任何一隻的數值不受其他隻影響。
//   🧙 v3.2.27 魅力曲線：隊伍基準=(39+0.09×魅力×玩家等級)×(1+階級×6%)。
//   → 50級滿編無精通召喚略勝無精靈精通的強力精靈；階級倍率同時保證 68級單隻仍高於所有低階滿編（含第6隻）。
// 🏺 v3.7.20 珍藏的巨大胡蘿蔔（summonMdmg）：掃 owner 全裝備欄的「召喚物魔法傷害+N」，併入 dmgMult 的 magicDmg 基底
function _sumOwnerMdBonus(owner) {
    let s = 0;
    if (owner && owner.eq) { for (let k in owner.eq) { let e = owner.eq[k]; if (!e) continue; let d = DB.items[e.id]; if (d && d.summonMdmg) s += d.summonMdmg; } }
    if (typeof rsGetNum === 'function') s += rsGetNum(owner, 'summonMdmg', 0);
    return s;
}
function _sumScaledHit(mobLv, tierIdx, mastery, owner) {
    owner = owner || player;
    const lv = Math.max(1, owner.lv || 1);
    const cha = Math.max(0, Math.min(100, (owner.d && owner.d.cha) || 0));
    return lv + Math.floor(lv * 0.75 + cha * 0.35)
        + Math.floor((mobLv || 1) / 8) + Math.max(0, tierIdx || 0) + (mastery ? 5 : 0);
}
function _sumSkillPower(s, owner) {
    owner = owner || player;
    const e = _sumTierOf(s && s.form);
    const tierIdx = e ? Math.max(0, SUMMON_TIERS.indexOf(e.tier)) : 0;
    const cha = Math.max(0, Math.min(100, (owner.d && owner.d.cha) || 0));
    return Math.max(1, Math.floor((s && s.lv || 1) + (owner.lv || 1) * 0.35 + tierIdx * 2 + cha * 0.5));
}
function _sumHpDpsMult(t, m) {   // 同階生存力換輸出：低血較痛、高血較坦；0.35 次方避免血量差距被放大成失衡
    const hps = ((t && t.mobs) || []).map(x => Math.max(1, x.hp || 1)).sort((a, b) => a - b);
    if (!hps.length) return 1;
    const refHp = hps[Math.floor(hps.length / 2)];
    return Math.pow(refHp / Math.max(1, (m && m.hp) || refHp), 0.35);
}
function _sumDerive(mob, owner) {
    owner = owner || player;
    const e = _sumTierOf(mob.form || mob.n) || _sumTierOf(mob.n);
    if (!e) return { flat: 0, dice: 1, aspd: 20, dmgMult: 1, hit: 0, ac: 10, dr: 0 };   // 🛡️ v3.2.40 防呆：未知 form（改名/殘留實體）回安全預設，不 null-deref（js/04 呼叫端無 try/catch）
    const t = e.tier, m = e.mob;
    const tierIdx = Math.max(0, SUMMON_TIERS.indexOf(t));
    const cha = Math.max(0, Math.min(100, (owner.d && owner.d.cha) || 0));
    const squadDps = (39 + 0.09 * cha * (owner.lv || 1)) * (1 + tierIdx * 0.06) * (t.premium || 1) * _sumHpDpsMult(t, m);
    const designCount = Math.max(1, t.cap || 1);   // 🧙 v3.2.24 單價＝基準/上限·恆定（每隻獨立·第 6 隻同為全額不稀釋）
    const mean = (squadDps / designCount) * (m.aspd / 10);
    const flat = Math.round(mean * 0.55);
    const dice = Math.max(1, Math.round((mean - flat) * 2));
    const mastery = (owner.mastery === 'm_summon');   // 🧙 召喚精通沿用：傷害×1.2、命中+5
    const greater = (typeof lrHasSkill === 'function' && lrHasSkill(owner, 'sk_mage_greater_summon'));   // 🔮 v6.0 終極召喚術：傷害×1.45、命中+10、DR+12
    const chaOverMult = 1 + (((owner.d && owner.d.overChaPetDmgPct) || 0) / 100);   // 🎯 v4.59 魅力 101~500 超越紅利
    return {
        flat, dice, aspd: m.aspd,
        dmgMult: (mastery ? 1.2 : 1) * (greater ? 1.45 : 1) * chaOverMult * (1 + Math.min(12, Math.max(0, ((owner.d && owner.d.magicDmg) || 0) + _sumOwnerMdBonus(owner))) / 80),   // 🏺 v3.7.20 +summonMdmg
        hit: _sumScaledHit(m.lv, tierIdx, mastery, owner) + (greater ? 10 : 0),
        ac: 10 - Math.floor(m.lv / 4),   // 被打時的防禦（越低越難被命中）
        dr: Math.floor(m.lv / 10) + (greater ? 12 : 0)
    };
}

// ---------- 一之二、造屍術 v2＋屬性精靈 v2（v3.2.21）----------
// 🧟 造屍術：玩家等級決定殭屍階級（用戶指定 HP 表）；妖精 48 級以上固定最低階（Lv10/HP100）。
//   傷害比照召喚術 v2 模型：DPS＝(4＋解鎖等級×0.55)×2.2（單體隨從≒半隊召喚物）；攻速＝攻擊動畫 4 幀×1.25＋7＝12 ticks。
const ZOMBIE_TIERS = [
    { reqLv: 24, lv: 10, hp: 100 },
    { reqLv: 32, lv: 12, hp: 200 },
    { reqLv: 40, lv: 14, hp: 400 },
    { reqLv: 44, lv: 16, hp: 500 },
    { reqLv: 48, lv: 18, hp: 600 },
    { reqLv: 52, lv: 20, hp: 800 }
];
const ZOMBIE_ASPD = 12;   // 人形殭屍 attack 4 幀 ×1.25＋7（summon-frames 實測）
function _zmbTierForPlayer(owner) {
    owner = owner || player;   // 🩸 v3.3.24 owner 參數化（傭兵造屍術傳 ally）
    if (owner.cls === 'elf') return (owner.lv || 1) >= 48 ? ZOMBIE_TIERS[0] : null;   // 妖精：48+ 固定 Lv10/HP100
    let best = null;
    for (const t of ZOMBIE_TIERS) if ((owner.lv || 1) >= t.reqLv) best = t;
    return best;
}
function _zmbDerive(s, owner) {
    owner = owner || player;
    const t = ZOMBIE_TIERS.find(x => x.lv === s.lv) || ZOMBIE_TIERS[0];
    const tierIdx = Math.max(0, ZOMBIE_TIERS.indexOf(t));
    const dps = 22 + (owner.lv || 1) * 0.45 + tierIdx * 5;
    const mean = dps * (ZOMBIE_ASPD / 10);
    const flat = Math.round(mean * 0.55);
    const dice = Math.max(1, Math.round((mean - flat) * 2));
    const mastery = (owner.mastery === 'm_summon');   // 🧙 召喚精通沿用：造屍術隨從傷害×1.2、命中+5
    const greater = (typeof lrHasSkill === 'function' && lrHasSkill(owner, 'sk_mage_greater_summon'));   // 🔮 v6.0 終極召喚術：傷害×1.45、命中+10、DR+12
    return {
        flat, dice, aspd: ZOMBIE_ASPD,
        dmgMult: (mastery ? 1.2 : 1) * (greater ? 1.45 : 1) * (1 + Math.min(12, Math.max(0, ((owner.d && owner.d.magicDmg) || 0) + _sumOwnerMdBonus(owner))) / 80),   // 🏺 v3.7.20 +summonMdmg
        hit: _sumScaledHit(s.lv, tierIdx, mastery, owner) + (greater ? 10 : 0),
        ac: 10 - Math.floor(s.lv / 4),
        dr: Math.floor(s.lv / 10) + (greater ? 12 : 0)
    };
}

// ---------- 死靈之書：骷髏復生（v3.8.12）----------
// 執行期清單刻意不掛在 player 上，避免戰鬥實體進入角色存檔；切換角色時以物件參照自動清空。
const NECRO_SKELETON_TIERS = [
    { min: 24, max: 30, lv: 20, hp: 80,  ref: '哈柏哥布林', ratio: 1 },
    { min: 31, max: 40, lv: 30, hp: 160, ref: '狂野毒牙', ratio: 1 },
    { min: 41, max: 50, lv: 40, hp: 240, ref: '食人妖精', ratio: 1 },
    { min: 51, max: 60, lv: 50, hp: 320, ref: '魔狼', ratio: 1 },
    { min: 61, max: 70, lv: 60, hp: 400, ref: '地獄束縛犬', ratio: 1 / 3 },
    { min: 71, max: Infinity, lv: 70, hp: 480, ref: '黑豹', ratio: 1 / 6 }
];
const NECRO_SKELETON_MAX = 6;
const NECRO_SKELETON_ASPD = 10;   // 0.1 秒 tick：10 ticks＝每秒攻擊 1 次
const NECRO_SKELETON_HIT_BONUS = 5;
let _necroSkeletonsV2 = [];
let _necroPlayerRef = null;

function _necroSyncPlayerRef() {
    let cur = (typeof player !== 'undefined') ? player : null;
    if (_necroPlayerRef !== cur) { _necroPlayerRef = cur; _necroSkeletonsV2 = []; }
}
function necroSkeletonList() {
    _necroSyncPlayerRef();
    return _necroSkeletonsV2;
}
function necroBookEquipped(owner) {
    return !!((owner && owner.eq && owner.eq.shield && owner.eq.shield.id === 'relic_necro_book') || (typeof rsHasFlag === 'function' && rsHasFlag(owner, 'necroBook')));
}
function _necroOwnerKey(owner) {
    if (!owner || typeof player === 'undefined') return '';
    if (owner === player) return 'player';
    return owner._slot ? 'ally:' + owner._slot : '';
}
function _necroOwnerByKey(key) {
    if (key === 'player') return player;
    if (!key || !key.startsWith('ally:')) return null;
    let slot = key.slice(5);
    return (player.allies || []).find(a => a && String(a._slot) === slot) || null;
}
function _necroOwnerAlive(owner) {
    if (!owner) return false;
    if (owner === player) return !player.dead && (player.hp || 0) > 0;
    return !owner._downed && (owner.curHp || 0) > 0;
}
function _necroKnows(owner) {
    return !!(owner && (((owner.skills || []).includes('sk_zombie')) || ((owner.grantedSkills || []).includes('sk_zombie'))));
}
function _necroAutoEnabled(owner) {
    if (!owner) return false;
    if (owner === player) {
        let chk = (typeof document !== 'undefined') ? document.getElementById('auto-sk-sk_zombie') : null;
        if (chk) return !!chk.checked;
        return !!(owner.config && owner.config.autoBuffSkills && owner.config.autoBuffSkills.sk_zombie);
    }
    return (typeof _mercAutoOn === 'function') ? _mercAutoOn(owner, 'sk_zombie') : !!(owner.config && owner.config.autoBuffSkills && owner.config.autoBuffSkills.sk_zombie);
}
function necroBookPassiveEnabled(owner) {
    return _necroOwnerAlive(owner) && necroBookEquipped(owner) && _necroKnows(owner) && _necroAutoEnabled(owner);
}
function _necroTierForOwner(owner) {
    let lv = Math.max(1, (owner && owner.lv) || 1);
    return NECRO_SKELETON_TIERS.find(t => lv >= t.min && lv <= t.max) || null;
}
function _necroSkeletonDerive(s, owner) {
    owner = owner || _necroOwnerByKey(s && s._necroOwnerKey) || player;
    let tier = NECRO_SKELETON_TIERS.find(t => t.lv === (s && s.lv)) || _necroTierForOwner(owner) || NECRO_SKELETON_TIERS[0];
    let ref = _sumDerive({ form: tier.ref, n: tier.ref }, owner);
    let refMean = (ref.flat + (ref.dice + 1) / 2) * (ref.dmgMult || 1);
    let dps = refMean * (10 / Math.max(1, ref.aspd || 10)) * tier.ratio;
    let mean = Math.max(1, dps * (NECRO_SKELETON_ASPD / 10));
    let flat = Math.round(mean * 0.55);
    let dice = Math.max(1, Math.round((mean - flat) * 2 - 1));
    let mastery = owner && owner.mastery === 'm_summon';
    return {
        flat: flat, dice: dice, aspd: NECRO_SKELETON_ASPD, dmgMult: 1,
        hit: _sumScaledHit(tier.lv, Math.max(0, NECRO_SKELETON_TIERS.indexOf(tier)), mastery, owner) + NECRO_SKELETON_HIT_BONUS,
        ac: 10 - Math.floor(tier.lv / 4), dr: Math.floor(tier.lv / 10)
    };
}
function necroDismissOwner(owner) {
    let key = _necroOwnerKey(owner);
    if (!key) return;
    let before = _necroSkeletonsV2.length;
    _necroSkeletonsV2 = _necroSkeletonsV2.filter(s => s && s._necroOwnerKey !== key);
    if (_necroSkeletonsV2.length !== before) renderSummonPanel(true);
}
function necroDismissAll() {
    if (!_necroSkeletonsV2.length) return;
    _necroSkeletonsV2 = [];
    renderSummonPanel(true);
}
function _necroTeamHeal(holders) {
    if (!holders.length || typeof healBeneficiaries !== 'function' || typeof _supHeal !== 'function' || typeof _supMhp !== 'function') return;
    let pct = holders.reduce((m, owner) => {
        let d = (owner && owner.eq && owner.eq.shield && DB.items[owner.eq.shield.id]) || {};
        let rsPct = (typeof rsGetNum === 'function') ? rsGetNum(owner, 'killTeamHealPct', 0) : 0;
        return Math.max(m, Number(d.killTeamHealPct) || 0, Number(rsPct) || 0);
    }, 0);
    if (!(pct > 0)) return;
    let targets = healBeneficiaries().slice();
    necroSkeletonList().forEach(s => { if (s && !s._downed && (s.hp || 0) > 0 && !targets.includes(s)) targets.push(s); });
    targets.forEach(t => {
        let maxHp = _supMhp(t);
        _supHeal(t, Math.max(1, Math.floor(maxHp * pct / 100)));
    });
}
function necroBookOnKill(mob) {
    if (!mob || mob.race === '建築' || typeof player === 'undefined' || !player) return;
    _necroSyncPlayerRef();
    let holders = [];
    if (_necroOwnerAlive(player) && necroBookEquipped(player)) holders.push(player);
    (player.allies || []).forEach(a => { if (_necroOwnerAlive(a) && necroBookEquipped(a)) holders.push(a); });
    if (!holders.length) return;
    _necroTeamHeal(holders);   // 遺物效果不是治癒法術，故骷髏亦可取得這 1% 回復

    let changed = false;
    let active = holders.filter(owner => necroBookPassiveEnabled(owner) && !(owner === player && typeof getCommandMode === 'function' && getCommandMode(player) === 'pet'));
    active.forEach(owner => {
        let tier = _necroTierForOwner(owner);
        let key = _necroOwnerKey(owner);
        if (!tier || !key) return;
        let isSumSpec = (owner === player && typeof getCommandMode === 'function' && getCommandMode(player) === 'summon');
        let effHp = tier.hp + (isSumSpec ? Math.floor(Math.max(0, Number(player.mhp) || 0) * 0.25) : 0);
        let live = _necroSkeletonsV2.filter(s => s && s._necroOwnerKey === key && !s._downed && (s.hp || 0) > 0);
        live.forEach(s => {
            if (s.lv === tier.lv && s.mhp === effHp) return;
            let ratio = Math.max(0, Math.min(1, (s.hp || 0) / Math.max(1, s.mhp || 1)));
            s.lv = tier.lv; s.mhp = effHp; s.hp = Math.max(1, Math.round(effHp * ratio));
            changed = true;
        });
    });
    let liveAll = _necroSkeletonsV2.filter(s => s && !s._downed && (s.hp || 0) > 0);
    if (active.length && liveAll.length < NECRO_SKELETON_MAX) {
        let owner = active.reduce((best, cur) => {
            let curKey = _necroOwnerKey(cur), bestKey = _necroOwnerKey(best);
            let curCount = liveAll.filter(s => s._necroOwnerKey === curKey).length;
            let bestCount = liveAll.filter(s => s._necroOwnerKey === bestKey).length;
            return curCount < bestCount ? cur : best;
        });
        let tier = _necroTierForOwner(owner), key = _necroOwnerKey(owner);
        if (tier && key) {
            let isSumSpec = (owner === player && typeof getCommandMode === 'function' && getCommandMode(player) === 'summon');
            let effHp = tier.hp + (isSumSpec ? Math.floor(Math.max(0, Number(player.mhp) || 0) * 0.25) : 0);
            _necroSkeletonsV2.push({
                uid: uid(), skId: 'sk_zombie', form: '骷髏', formGfx: '骷髏召喚物',
                lv: tier.lv, hp: effHp, mhp: effHp, _atkCd: 5,
                _necroSkeleton: true, _noHeal: true, _necroOwnerKey: key
            });
            let ownerName = owner === player ? '你' : `協力·${owner._allyName}`;
            logCombat(`${ownerName}的死靈之書喚起了 <span class="text-purple-300">骷髏 Lv.${tier.lv}</span>（${liveAll.length + 1}/${NECRO_SKELETON_MAX}）。`, 'magic', 'summon');
            changed = true;
        }
    } else if (liveAll.length >= NECRO_SKELETON_MAX) {
        let weakest = liveAll.reduce((a, b) => (a.hp || 0) <= (b.hp || 0) ? a : b);
        if ((weakest.hp || 0) < (weakest.mhp || 0)) { weakest.hp = weakest.mhp; changed = true; }
    }
    if (changed) renderSummonPanel(true);
}
function clearNecroSkeletons(onlyPlayer) {
    if (!_necroSkeletonsV2 || !_necroSkeletonsV2.length) return;
    let before = _necroSkeletonsV2.length;
    if (onlyPlayer && typeof player !== 'undefined' && player) {
        _necroSkeletonsV2 = _necroSkeletonsV2.filter(s => s && _necroOwnerByKey(s._necroOwnerKey) !== player);
    } else {
        _necroSkeletonsV2 = [];
    }
    if (_necroSkeletonsV2.length !== before) {
        try { renderSummonPanel(true); } catch (e) {}
    }
}
function necroSkeletonTick() {
    _necroSyncPlayerRef();
    if (!player || player.dead) { if (_necroSkeletonsV2.length) { _necroSkeletonsV2 = []; renderSummonPanel(true); } return; }
    let now = Date.now(), changed = false;
    let isPetSpec = (typeof getCommandMode === 'function' && getCommandMode(player) === 'pet');
    let isSumSpec = (typeof getCommandMode === 'function' && getCommandMode(player) === 'summon');
    let rebinding = (typeof isCommandRebinding === 'function') && isCommandRebinding(player);
    let trSum = (isSumSpec && typeof getCommandTransferStats === 'function') ? getCommandTransferStats(player, 'summon') : null;
    let hasteDiv = (trSum && trSum.hastePct > 0) ? (1 + trSum.hastePct / 100) : 1;
    // P1-8：死靈骷髏流在純 Boss 戰（無小怪可擊殺）全滅保底免費重組（8/16/24 秒補回 2 隻 50% HP 骷髏）
    if (isSumSpec && !rebinding && necroBookPassiveEnabled(player) && (typeof _petInWild !== 'function' || _petInWild())) {
        let pKey = _necroOwnerKey(player);
        let pLive = _necroSkeletonsV2.filter(s => s && s._necroOwnerKey === pKey && !s._downed && (s.hp || 0) > 0).length;
        let nowT = (typeof state !== 'undefined' && state && state.ticks) || 0;
        if (pLive === 0 && player._necroWipePending && nowT >= (player._necroRegroupCd || 0)) {
            let tier = _necroTierForOwner(player);
            if (tier && pKey) {
                let effHp = tier.hp + Math.floor(Math.max(0, Number(player.mhp) || 0) * 0.25);
                let spawnCnt = Math.min(2, Math.max(0, NECRO_SKELETON_MAX - _necroSkeletonsV2.filter(s => s && !s._downed && (s.hp || 0) > 0).length));
                for (let i = 0; i < spawnCnt; i++) {
                    _necroSkeletonsV2.push({
                        uid: uid(), skId: 'sk_zombie', form: '骷髏', formGfx: '骷髏召喚物',
                        lv: tier.lv, hp: Math.max(1, Math.floor(effHp * 0.5)), mhp: effHp, _atkCd: 5 + i * 3,
                        _necroSkeleton: true, _noHeal: true, _necroOwnerKey: pKey
                    });
                }
                player._necroWipePending = false;
                if (spawnCnt > 0) {
                    logCombat(`死靈之書感應契約重組，免費喚起 <span class="text-purple-300">骷髏 Lv.${tier.lv}</span> ×${spawnCnt}（50% HP）。`, 'magic', 'summon');
                    changed = true;
                }
            }
        }
    }
    if (!_necroSkeletonsV2.length) { if (changed) renderSummonPanel(true); return; }
    _necroSkeletonsV2 = _necroSkeletonsV2.filter(s => {
        if (!s) return false;
        let owner = _necroOwnerByKey(s._necroOwnerKey);
        if (!necroBookPassiveEnabled(owner)) { changed = true; return false; }
        if (isPetSpec && owner === player) { changed = true; return false; }
        return !s._downed || (now - (s._diedAt || 0)) < 2200;
    });
    let alive = _necroSkeletonsV2.filter(s => !s._downed && (s.hp || 0) > 0);
    for (const s of alive) {
        let owner = _necroOwnerByKey(s._necroOwnerKey);
        if (owner === player && rebinding) continue;
        s._atkCd = (s._atkCd != null ? s._atkCd : 5) - 1;
        if (s._atkCd > 0) continue;
        let d = _necroSkeletonDerive(s, owner);
        s._atkCd = (owner === player && hasteDiv > 1) ? Math.max(4, Math.round(d.aspd / hasteDiv)) : d.aspd;
        let t = (typeof _petPickTarget === 'function') ? _petPickTarget(s) : getTarget();
        if (!t) continue;
        if (typeof threatWrap === 'function') threatWrap(s, () => summonV2AttackOnce(s, d, t, owner));
        else summonV2AttackOnce(s, d, t, owner);
    }
    if (changed) renderSummonPanel(true);
}
// 🧝 屬性精靈：v3.2.26 四屬性獨立表走 spiritAttackOnce（骰/縮放逐屬性·攻速 16~18 ticks 依 _spiritDerive）；HP/等級為實體設計值。
// 👑 v3.2.25 精靈精通改版（用戶拍板）：不再增加數量（一律 1 隻）——有精靈精通時，
//    「召喚強力屬性精靈」改為召喚更強大的「<屬性>精靈王」（SPIRIT_KING 獨立參數·使用原強力精靈的動態）；
//    無精通的強力屬性精靈動態改用一般屬性精靈的圖（強力圖成為精靈王專屬）——由 formGfx 欄位分派（js/22 渲染層）。
// 🧝 v3.2.26 四屬性獨立數值（用戶 HP 表）＋攻速改依動態幀數（幀數×1.25＋7：水/風 9幀→1.8s·火/地 7幀→1.6s）。
//   傷害設計：單發＝原 DPS×攻擊間隔（攻速慢→單發重）；強力/精靈王再依 HP 曲線反比（血厚傷低·(基準HP/自身HP)^0.7：風最坦最輕·水火最痛）。
//   欄位：dice=[顆數,面數]·scale=固定值除數(魅力×等級/scale·可小數)·hp/aspd 依屬性。
const SPIRIT_DEF = {
    sk_elf_summon:  { lv: 40, strong: false, mrPenBase: 10, hitLvOff: 10, dmgMult: 1.00, ele: {
        water: { hp: 400, aspd: 18, dice: [2, 38], scale: 11 },
        wind:  { hp: 400, aspd: 18, dice: [2, 38], scale: 11 },
        fire:  { hp: 400, aspd: 16, dice: [2, 33], scale: 12.5 },
        earth: { hp: 400, aspd: 16, dice: [2, 33], scale: 12.5 } } },
    sk_elf_summon2: { lv: 50, strong: true, mrPenBase: 20, hitLvOff: 20, dmgMult: 1.18, ele: {
        water: { hp: 600, aspd: 18, dice: [3, 48], scale: 5.5 },
        fire:  { hp: 600, aspd: 16, dice: [3, 43], scale: 6.2 },
        earth: { hp: 650, aspd: 16, dice: [3, 40], scale: 6.6 },
        wind:  { hp: 720, aspd: 18, dice: [3, 42], scale: 6.3 } } }
};
// 👑 精靈王（精靈精通專屬）：HP＝強力×2 循曲線·單發約強力 1.6 倍；攻擊命中後 15% 機率釋放「同屬性全體法術」（每目標約半發威力·吃魔抗/剋制）
const SPIRIT_KING = { lv: 60, mrPenBase: 30, hitLvOff: 25, dmgMult: 1.30,
    aoe: { p: 0.15, names: { water: '冰雪暴', fire: '火風暴', wind: '龍捲風', earth: '震裂術' } },
    ele: {
        water: { hp: 1200, aspd: 18, dice: [4, 54], scale: 3.9 },
        fire:  { hp: 1200, aspd: 16, dice: [4, 48], scale: 4.4 },
        earth: { hp: 1300, aspd: 16, dice: [4, 45], scale: 4.6 },
        wind:  { hp: 1440, aspd: 18, dice: [4, 48], scale: 4.4 } } };
const SPIRIT_ELE_ZH = { fire: '火', water: '水', wind: '風', earth: '地' };
function _spiritSpec(skId, ele, king) {   // 實體規格（依技能/屬性/是否精靈王合併）
    const base = king ? SPIRIT_KING : (SPIRIT_DEF[skId] || SPIRIT_DEF.sk_elf_summon);
    const e = (base.ele && (base.ele[ele] || base.ele.water)) || {};
    return { lv: base.lv, mrPenBase: base.mrPenBase, hitLvOff: base.hitLvOff, dmgMult: base.dmgMult, aoe: king ? SPIRIT_KING.aoe : null, hp: e.hp || 400, aspd: e.aspd || 16, dice: e.dice || [1, 40], scale: e.scale || 20 };
}
function _spiritIsKing(skId) { return skId === 'sk_elf_summon2' && player && player.mastery === 'e_spirit'; }
function _spiritFormName(skId, ele) {
    if (_spiritIsKing(skId)) return (SPIRIT_ELE_ZH[ele] || '') + '之精靈王';   // 🏷️ v3.2.27 更名：〈屬〉之精靈系（圖檔資料夾仍為 X屬性精靈·由 formGfx 對應）
    return (SPIRIT_DEF[skId].strong ? '強力' : '') + (SPIRIT_ELE_ZH[ele] || '') + '之精靈';
}
function _spiritDerive(s) {
    const spec = _spiritSpec(s.skId, s.ele, !!s._king);
    return {
        aspd: spec.aspd,   // 🧝 v3.2.26 攻速＝動態幀數×1.25＋7（水/風 18 ticks·火/地 16 ticks）
        ac: 10 - Math.floor(spec.lv / 4),
        dr: Math.floor(spec.lv / 10)
    };
}
// 依實體所屬技能分派衍生數值（攻速/防禦；召喚術另含傷害）
function _sumDeriveAny(s, owner) {
    if (s && s._necroSkeleton) return _necroSkeletonDerive(s, owner);
    if (s.skId === 'sk_zombie') return _zmbDerive(s, owner);
    if (s.skId === 'sk_elf_summon' || s.skId === 'sk_elf_summon2') return _spiritDerive(s);
    return _sumDerive(s, owner);   // 🧙 v3.2.24 單價恆定＝基準/cap·與在場隻數無關（_squadSize 已停用）
}
const SUMMON_V2_SKILLS = ['sk_summon', 'sk_zombie', 'sk_elf_summon', 'sk_elf_summon2'];
const SUMMON_V2_TITLES = { sk_summon: '召喚物', sk_zombie: '殭屍隨從', sk_elf_summon: '精靈', sk_elf_summon2: '精靈' };
function summonV2ActiveSk() { return (player && player._summonV2Sk) || 'sk_summon'; }

// ---------- 二、施放／解散／自動重施 ----------
// 執行期實體：player.summonsV2 = [{ uid, form, lv, hp, mhp, _atkCd, _animAct, _px.. }]（不入存檔；讀檔後 buff 仍在→自動重施）
// 玩家選擇：player.summonChoice（入存檔·僅有戒指且資格符合時生效）
function summonV2List() { return (player && player.summonsV2) || []; }
// 🧱 v3.4.50 傭兵召喚物清單（可被攻擊的抽象實體·無 sprite）：ally.summon 帶 hp/mhp(由 js/06 _mercSummonAttachEntity 附加)→進 js/04 受害者池。
//   只收「有血量欄位且存活」者（舊存檔未遷移的召喚物自然排除·到期重召後補齊）；玩家迷魅(player.summon)不在此（維持無敵抽象）。
function mercSummonList() {
    if (typeof player === 'undefined' || !player || !player.allies || !player.allies.length) return [];
    let out = [];
    for (let a of player.allies) { let s = a && !a._downed && a.summon; if (s && (s.mhp || 0) > 0 && !s._downed && (s.hp || 0) > 0) out.push(s); }
    return out;
}
function summonV2Knows(skId) { skId = skId || 'sk_summon'; return ((player.skills || []).includes(skId) || (player.grantedSkills || []).includes(skId)); }   // 已習得（比照 castSkillInner 的 grantedSkills 旁路）
function summonRenderList() {   // 供 js/22 寵物圖層渲染（含死亡殘影 2 秒）
    if (typeof player === 'undefined' || !player || !player.cls) return [];
    const now = Date.now();
    return summonV2List().concat(necroSkeletonList()).filter(s => !s._downed || (now - (s._diedAt || 0)) < 2000);
}
function summonV2ActiveForm(owner) {   // 本次施放要召的怪（owner 預設玩家·傭兵召喚術傳 ally）
    owner = owner || player;
    let form = null;
    if (hasSummonCtrlRing(owner) && owner.summonChoice && _sumQualified(owner.summonChoice, owner) && _sumCountFor(owner.summonChoice, owner) > 0) form = owner.summonChoice;   // v3.2.39 稽核修：數量0（魅力不足）的選擇回退預設，避免施放卡死＋每秒紅字
    if (!form) form = _sumDefaultForm(owner);
    return form;
}
// 🧙 v3.3.23 傭兵召喚術 v2 抽象輸出計畫：依傭兵（owner）等級＋召喚控制戒指選怪·回 { form, count, lv }（純供傷害計算·不生成戰場實體/血條/面板）；無法召喚回 null（呼叫端落回舊分階模型）。
function mercSummonV2Plan(owner) {
    owner = owner || player;
    const form = summonV2ActiveForm(owner);
    if (!form) return null;
    const cnt = _sumCountFor(form, owner);
    if (cnt <= 0) return null;
    const e = _sumTierOf(form);
    return { form: form, count: cnt, lv: (e && e.mob && e.mob.lv) || 1 };
}
function summonV2CastFor(skId, silent, opts) {   // castSkill 分流入口（sk_summon/sk_zombie/sk_elf_summon/sk_elf_summon2）：true=成功（MP 由 castSkillInner 扣）
    if (typeof getCommandMode === 'function' && getCommandMode(player) === 'pet') {
        if (!silent) logSys('<span class="text-amber-300">目前處於【🐾 寵物專精】，無法同時召喚（請先切回協戰或召喚專精）。</span>');
        return false;
    }
    const _freeRegroup = !!(opts && opts.freeRegroup);
    const _nowTickCast = (typeof state !== 'undefined' && state && state.ticks) || 0;
    // P1-6：手動施法不得繞過 10 秒契約重整期或全滅 8/16/24 秒重組冷卻（扣 MP 前返回 false）
    if (!_freeRegroup && typeof isCommandRebinding === 'function' && isCommandRebinding(player)) {
        let _rbS = (typeof getCommandRebindRemainSec === 'function') ? getCommandRebindRemainSec(player) : 10;
        if (!silent) logSys(`<span class="text-amber-300">契約重整期中（剩餘 ${_rbS} 秒），請稍候再施放召喚。</span>`);
        return false;
    }
    if (!_freeRegroup && typeof getCommandMode === 'function' && getCommandMode(player) === 'summon'
        && player._sumWipePending && _nowTickCast < (player._summonV2RecastCd || 0)) {
        let _cdS = Math.max(1, Math.ceil(((player._summonV2RecastCd || 0) - _nowTickCast) / 10));
        if (!silent) logSys(`<span class="text-purple-300">召喚隊伍全滅重組中，${_cdS} 秒後將自動免費重組（無需耗魔重召）。</span>`);
        return false;
    }
    if (typeof _petInWild === 'function' && !_petInWild()) { if (!silent) logSys('安全區內無法召喚（請到狩獵區再施放）。'); return false; }
    let ents = [], castMsg = '';
    const _greaterHpMult = (typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_mage_greater_summon')) ? 1.60 : 1;   // 🔮 v6.0 終極召喚術：全召喚物 HP ×1.60
    const _isSumSpec = (typeof getCommandMode === 'function' && getCommandMode(player) === 'summon');
    const _ownerMhp = Math.max(0, Number(player && player.mhp) || 0);
    if (skId === 'sk_summon') {
        const form = summonV2ActiveForm();
        if (!form) { if (!silent) logSys('<span class="text-red-400">等級不足：召喚術需要等級 28 以上。</span>'); return false; }
        const cnt = _sumCountFor(form);
        if (cnt <= 0) { if (!silent) logSys(`<span class="text-red-400">魅力不足：無法召喚 ${form}（數量=(魅力+6)/${(_sumTierOf(form).tier.div || 8)}）。</span>`); return false; }
        const e = _sumTierOf(form);
        const _hpInherit = _isSumSpec ? Math.floor(_ownerMhp * (cnt === 1 ? 0.60 : 0.25)) : 0;
        const sHp = Math.floor(e.mob.hp * _greaterHpMult) + _hpInherit;
        for (let i = 0; i < cnt; i++) ents.push({ uid: uid(), skId: skId, form: form, formGfx: e.mob.formGfx || form, lv: e.mob.lv, hp: sHp, mhp: sHp, _atkCd: 5 + i * 3 });
        castMsg = `你召喚了 <span class="text-purple-300">${form}</span> ×${cnt}。`;
    } else if (skId === 'sk_zombie') {   // 🧟 造屍術：單一殭屍·階級依玩家等級/職業
        const t = _zmbTierForPlayer();
        if (!t) { if (!silent) logSys('<span class="text-red-400">等級不足，無法施展造屍術。</span>'); return false; }
        const zHp = Math.floor(t.hp * _greaterHpMult) + (_isSumSpec ? Math.floor(_ownerMhp * 0.60) : 0);
        ents.push({ uid: uid(), skId: skId, form: '人形殭屍', lv: t.lv, hp: zHp, mhp: zHp, _atkCd: 5 });
        castMsg = `你施放造屍術，喚起了 <span class="text-purple-300">人形殭屍</span>（Lv.${t.lv}·HP ${zHp}）。`;
    } else if (skId === 'sk_elf_summon' || skId === 'sk_elf_summon2') {   // 🧝 屬性精靈：依玩家屬性·一律 1 隻（👑 v3.2.25 精靈精通改為昇華精靈王·不再加隻數）
        const ele = player.elfEle;
        if (!ele || !SPIRIT_ELE_ZH[ele]) { if (!silent) logSys('<span class="text-red-400">尚未選擇屬性，無法召喚屬性精靈。</span>'); return false; }
        const king = _spiritIsKing(skId);
        const spec = _spiritSpec(skId, ele, king);
        const form = _spiritFormName(skId, ele);
        const spHp = spec.hp + (_isSumSpec ? Math.floor(_ownerMhp * 0.60) : 0);
        // 動態分派：精靈王＝原「強力X屬性精靈」圖（專屬）；強力屬性精靈（無精通）與一般精靈＝「X屬性精靈」圖
        const gfx = (king ? '強力' : '') + SPIRIT_ELE_ZH[ele] + '屬性精靈';
        ents.push({ uid: uid(), skId: skId, form: form, formGfx: gfx, ele: ele, lv: spec.lv, hp: spHp, mhp: spHp, _king: king, _atkCd: 5 });
        castMsg = king
            ? `精靈之力在你的精通下昇華——你召喚了 <span class="text-purple-300 font-bold">${form}</span>！`
            : `你召喚了 <span class="text-purple-300">${form}</span>。`;
    } else return false;
    // 同時只能有一種召喚：清除其他召喚 buff＋舊管線殘留（比照 setupSummon 的清除迴圈）
    (player.skills || []).forEach(s => { const d = DB.skills[s]; if (d && d.summon) player.buffs[s] = 0; });
    if (player.summon && player.summon.skId !== 'sk_charm') player.summon = null;
    player.buffs[skId] = (DB.skills[skId].dur || 3600);
    player.summonsV2 = ents;
    player._summonV2Sk = skId;
    player._summonV2On = true;   // 自動重施開關（取消勾選/手動解散時關閉）
    logCombat(castMsg, 'magic', 'summon');
    renderSummonPanel(true);
    return true;
}
function summonV2Cast(silent) { return summonV2CastFor('sk_summon', silent); }   // 相容舊呼叫點
function summonV2DismissAll(quiet) {
    if (player.summonsV2 && player.summonsV2.length && !quiet) logCombat('召喚物解散了。', 'magic', 'summon');
    player.summonsV2 = [];
    player._summonV2On = false;
    player._sumWipePending = false;
    player.buffs[summonV2ActiveSk()] = 0;
    renderSummonPanel(true);
}
function summonV2Recast() {   // 隊伍面板「重新施放」鈕：走正規 castSkill（檢查 MP/沉默）
    const skId = summonV2ActiveSk();
    if (!summonV2Knows(skId)) return;
    if (typeof castSkill === 'function') castSkill(skId);
}

// ⚡ 階段 2：召喚專精三子流派號令契約技（號令值滿 100 自動施放，零手動負擔）
const SUMMON_ARCHETYPE_META = {
    beast:  { icon: '🐆', name: '王獸單核', skill: '契約技・影裂',     color: '#f59e0b', desc: '單體破甲爆發＋4 秒標記（受召喚傷 +20% 併入加算池）' },
    necro:  { icon: '💀', name: '亡靈軍團', skill: '契約技・屍骸輪迴', color: '#c084fc', desc: '全體死靈衝擊＋在場召喚物回血 15%＋免費補 1 隻骷髏' },
    spirit: { icon: '🧚', name: '元素精靈', skill: '契約技・同調射擊', color: '#38bdf8', desc: '自動鎖定弱點屬性對目標發動 2 連元素法術射擊' }
};
// 依 js/08 isElementCounter（火剋地、地剋風、風剋水、水剋火）反查目標弱點屬性
const _SPIRIT_WEAKNESS_MAP = { fire: 'water', water: 'wind', wind: 'earth', earth: 'fire' };

function getSummonArchetype(owner) {
    owner = owner || (typeof player !== 'undefined' ? player : null);
    if (!owner) return 'beast';
    if (owner === player) {
        // P1-3：流派以主要主動召喚物優先判定（有黑豹王／精靈王在場時，不被兼職死靈骷髏劫持成 necro）
        let liveReg = summonV2List().filter(s => s && !s._downed && (s.hp || 0) > 0);
        if (liveReg.some(s => s.skId === 'sk_elf_summon' || s.skId === 'sk_elf_summon2')) return 'spirit';
        if (liveReg.some(s => s.skId === 'sk_zombie')) return 'necro';
        if (liveReg.length > 0) return 'beast';
        let pKey = _necroOwnerKey(player);
        let liveNec = pKey ? necroSkeletonList().filter(s => s && s._necroOwnerKey === pKey && !s._downed && (s.hp || 0) > 0) : [];
        if (liveNec.length > 0) return 'necro';
    }
    let sk = (owner === player) ? summonV2ActiveSk() : '';
    if (owner === player && player._summonV2On) {
        if (sk === 'sk_elf_summon' || sk === 'sk_elf_summon2') return 'spirit';
        if (sk === 'sk_zombie') return 'necro';
        if (sk === 'sk_summon') return 'beast';
    }
    if (necroBookPassiveEnabled(owner)) return 'necro';
    if (sk === 'sk_elf_summon' || sk === 'sk_elf_summon2') return 'spirit';
    if (sk === 'sk_zombie') return 'necro';
    if (owner.cls === 'elf') return 'spirit';
    return 'beast';
}

function triggerSummonCommandSkill(owner) {
    owner = owner || (typeof player !== 'undefined' ? player : null);
    if (!owner || owner !== player || owner.dead) return false;
    if (typeof getCommandMode !== 'function' || getCommandMode(owner) !== 'summon') return false;
    if (typeof isCommandRebinding === 'function' && isCommandRebinding(owner)) return false;
    if (typeof _petInWild === 'function' && !_petInWild()) return false;
    let nowT = (typeof state !== 'undefined' && state && state.ticks) || 0;
    // P1-1：5 秒（50 tick）契約技內部冷卻，杜絕任何情境下連續多 tick 連爆
    let readyAt = owner._cmdSkillReadyTick || 0;
    if (readyAt > nowT && (readyAt - nowT) <= 50) return false;
    let gaugeMax = (typeof COMMAND_GAUGE_MAX === 'number') ? COMMAND_GAUGE_MAX : 100;
    if ((owner._cmdGauge || 0) < gaugeMax) return false;
    let liveReg = summonV2List().filter(s => s && !s._downed && (s.hp || 0) > 0);
    let pKey = _necroOwnerKey(owner);
    let liveNec = pKey ? necroSkeletonList().filter(s => s && s._necroOwnerKey === pKey && !s._downed && (s.hp || 0) > 0) : [];
    let allLive = liveReg.concat(liveNec);
    if (!allLive.length) return false;
    // P1-9：契約技排除 race === '建築'（避免掛機意外誤擊傳送門／樓梯換圖）
    let mobs = (typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs))
        ? mapState.mobs.filter(m => m && m.curHp > 0 && m.race !== '建築') : [];
    if (!mobs.length) return false;
    // P2-5：優先玩家當前鎖定的有效非建築目標，再退回場上 Boss 或第一隻怪（不亂喚醒未開怪 Boss）
    let curT = (typeof getTarget === 'function') ? getTarget() : null;
    let primary = (curT && curT.curHp > 0 && curT.race !== '建築') ? curT : (mobs.find(m => m.boss) || mobs[0]);
    if (!primary) return false;

    // 立即歸零＋上 5 秒內部冷卻＋標記執行期禁擊殺反饋充能（徹底杜絕重入與亡靈無限連爆）
    owner._cmdGauge = 0;
    owner._cmdSkillReadyTick = nowT + 50;
    let arch = getSummonArchetype(owner);
    let actor = liveReg[0] || liveNec[0];
    let spawnedSkel = false;
    if (typeof _petAnimAct === 'function') _petAnimAct(actor, 'skill', primary.uid);

    const exec = () => {
        if (arch === 'beast') {
            // P1-4：影裂校準為 baseItv: 20（單體約 +12%~16% 循環爆發，不過度輾壓主流）
            let dA = _sumDeriveAny(actor, owner) || { flat: 10, dice: 10, dmgMult: 1 };
            let chaOverDiv = 1 + (((owner.d && owner.d.overChaPetDmgPct) || 0) / 100);
            let meanRaw = ((dA.flat || 0) + ((dA.dice || 1) + 1) / 2) * (dA.dmgMult || 1) * 1.6;
            let basePre = Math.max(1, Math.floor(Math.max(1, meanRaw - (primary.dr || 0)) / Math.max(1, chaOverDiv)));
            let cmdRes = (typeof calcCommandCompanionDmg === 'function')
                ? calcCommandCompanionDmg(basePre, owner, primary, 'summon', 1.0, { baseItv: 20, isMagic: false, extraDomAddPct: 20 })
                : { dmg: basePre, crit: false };
            let dmg = cmdRes.dmg;
            if (typeof applyHardSkinToDmg === 'function' && typeof getSummonPetHardPen === 'function') {
                dmg = applyHardSkinToDmg(dmg, primary, { persistentPen: getSummonPetHardPen(owner), activePen: 20 }).dmg;
            }
            if (typeof traumaPhysicalBonus === 'function') dmg += traumaPhysicalBonus(primary);
            dmg = (typeof applyCompanionFinalIncomingDmg === 'function')
                ? applyCompanionFinalIncomingDmg(primary, dmg, owner, true, 'none', { isMagic: false, noReflect: true })
                : Math.max(1, Math.floor(dmg));
            primary._cmdSunderUntil = nowT + 40;
            if (typeof applyMobSunder === 'function') {
                applyMobSunder(primary, 2, { sourceKey: 'cmd_beast_shadow_rend', ignoreIcd: true, durationTicks: 40 });
            }
            if (typeof markBossPhysicalHit === 'function') markBossPhysicalHit(primary);
            primary.curHp -= dmg;
            if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(primary, dmg, 'melee');
            primary.justHit = 'normal';
            if (typeof mobWake === 'function') mobWake(primary);
            logCombat(`⚡ <span class="text-amber-300 font-bold">【契約技・影裂】</span><span class="text-purple-300">${actor.form}</span> 撕裂 <span class="${getMobColor(primary.lv)}">${primary.n}</span>，造成 ${dmg}${cmdRes.crit ? '（爆擊！）' : ''} 點傷害（破甲 4 秒）！`, 'magic', 'summon');
            if (primary.curHp <= 0) {
                let idx = mapState.mobs.findIndex(x => x && x.uid === primary.uid);
                if (idx !== -1) killMob(idx);
            }
        } else if (arch === 'necro') {
            // P1-4：屍骸輪迴校準為 baseItv: 16（保留 6 目標脈衝＋15% 契約回血＋非重組期補 1 隻骷髏）
            let targets = mobs.slice(0, 6);
            let texts = [];
            targets.forEach(m => {
                let _mr = (m.st && m.st.mrhalf > 0) ? (m.mr / 2) : (m.mr || 0);
                let _mit = (typeof mrMult === 'function' ? mrMult(_mr) : 1) * (typeof fragileMult === 'function' ? fragileMult(m) : 1);
                let rawM = Math.max(1, Math.floor(70 * _mit));
                let pd = (typeof calcCommandCompanionDmg === 'function')
                    ? calcCommandCompanionDmg(rawM, owner, m, 'summon', 1.0, { baseItv: 16, aoeCoef: 0.65, isMagic: true, magicMitMult: _mit }).dmg
                    : rawM;
                pd = (typeof applyCompanionFinalIncomingDmg === 'function')
                    ? applyCompanionFinalIncomingDmg(m, pd, owner, false, 'magic', { isMagic: true, noReflect: true })
                    : Math.max(1, Math.floor(pd));
                m.curHp -= pd;
                if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, pd, 'magic');
                m.justHit = 'magic';
                if (typeof mobWake === 'function') mobWake(m);
                texts.push(`<span class="${getMobColor(m.lv)}">${m.n}</span> ${pd}`);
            });
            // 契約靈魂共振特例（同死靈之書擊殺團隊回復）：非治癒法術，故骷髏亦可獲得 15% 回血
            allLive.forEach(u => {
                if (u && (u.mhp || 0) > 0 && (u.hp || 0) > 0) {
                    let h = Math.max(1, Math.floor(u.mhp * 0.15));
                    u.hp = Math.min(u.mhp, u.hp + h);
                }
            });
            let extraNote = '，在場召喚回血 15%';
            // P1-6：骷髏全滅處於 8/16/24 秒重組懲罰期時，契約技不得繞過懲罰提早補出骷髏
            let regrouping = !!(owner._necroWipePending && (owner._necroRegroupCd || 0) > nowT && ((owner._necroRegroupCd || 0) - nowT) <= 300);
            if (!regrouping && necroBookPassiveEnabled(owner)) {
                let totalLiveNec = necroSkeletonList().filter(s => s && !s._downed && (s.hp || 0) > 0).length;
                if (totalLiveNec < NECRO_SKELETON_MAX) {
                    let tier = _necroTierForOwner(owner);
                    if (tier && pKey) {
                        let effHp = tier.hp + Math.floor(Math.max(0, Number(owner.mhp) || 0) * 0.25);
                        _necroSkeletonsV2.push({
                            uid: uid(), skId: 'sk_zombie', form: '骷髏', formGfx: '骷髏召喚物',
                            lv: tier.lv, hp: Math.max(1, Math.floor(effHp * 0.5)), mhp: effHp, _atkCd: 5,
                            _necroSkeleton: true, _noHeal: true, _necroOwnerKey: pKey
                        });
                        spawnedSkel = true;
                        extraNote += `＋喚起骷髏 Lv.${tier.lv}`;
                    }
                }
            }
            if (texts.length) logCombat(`⚡ <span class="text-purple-300 font-bold">【契約技・屍骸輪迴】</span>死靈脈衝 → ${texts.join('、')}${extraNote}！`, 'magic', 'summon');
            targets.forEach(m => {
                if (m.curHp <= 0) {
                    let idx = mapState.mobs.findIndex(x => x && x.uid === m.uid);
                    if (idx !== -1) killMob(idx);
                }
            });
        } else {
            // spirit（P1-4：每發校準為 baseItv: 11，2 連共 22）：自動選目標弱點屬性進行 2 連射擊
            let weakEle = (primary.e && _SPIRIT_WEAKNESS_MAP[primary.e]) || (actor && actor.ele) || owner.elfEle || 'fire';
            let eleZh = (SPIRIT_ELE_ZH && SPIRIT_ELE_ZH[weakEle]) || '元素';
            let cha = Math.min(100, (owner.d && owner.d.cha) || 0);
            let spec = (actor && (actor.skId === 'sk_elf_summon' || actor.skId === 'sk_elf_summon2'))
                ? _spiritSpec(actor.skId, weakEle, !!actor._king)
                : { mrPenBase: 20 };
            let mrPen = (spec.mrPenBase || 20) + Math.floor(cha / 10);
            let spMr = Math.max(0, ((primary.st && primary.st.mrhalf > 0) ? (primary.mr / 2) : (primary.mr || 0)) - mrPen);
            let spMit = (typeof mrMult === 'function' ? mrMult(spMr) : 1)
                * (typeof fragileMult === 'function' ? fragileMult(primary) : 1)
                * (typeof elementCounterMult === 'function' ? elementCounterMult(weakEle, primary.e) : 1);
            let hits = [], totalDmg = 0;
            for (let k = 0; k < 2; k++) {
                if (primary.curHp <= 0) break;
                let rawS = Math.max(1, Math.floor(90 * spMit));
                let resS = (typeof calcCommandCompanionDmg === 'function')
                    ? calcCommandCompanionDmg(rawS, owner, primary, 'summon', 1.0, { baseItv: 11, isMagic: true, magicMitMult: spMit })
                    : { dmg: rawS, crit: false };
                let dh = (typeof applyCompanionFinalIncomingDmg === 'function')
                    ? applyCompanionFinalIncomingDmg(primary, resS.dmg, owner, false, weakEle, { isMagic: true, noReflect: true })
                    : Math.max(1, Math.floor(resS.dmg));
                primary.curHp -= dh;
                totalDmg += dh;
                if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(primary, dh, 'magic');
                primary.justHit = weakEle;
                if (typeof mobWake === 'function') mobWake(primary);
                hits.push(`${dh}${resS.crit ? '!' : ''}`);
            }
            if (hits.length) logCombat(`⚡ <span class="text-sky-300 font-bold">【契約技・同調射擊（${eleZh}）】</span><span class="text-purple-300">${actor.form}</span> 鎖定弱點連射 <span class="${getMobColor(primary.lv)}">${primary.n}</span> → ${hits.join(' + ')}（共 ${totalDmg}）！`, 'magic', 'summon');
            if (primary.curHp <= 0) {
                let idx = mapState.mobs.findIndex(x => x && x.uid === primary.uid);
                if (idx !== -1) killMob(idx);
            }
        }
    };

    owner._cmdSkillExecuting = true;
    try {
        if (typeof threatWrap === 'function') threatWrap(actor, exec);
        else exec();
    } finally {
        owner._cmdSkillExecuting = false;
    }

    try { renderMobs(); } catch (e) {}
    renderSummonPanel(spawnedSkel);
    return true;
}

// ---------- 三、tick（js/03 召喚階段呼叫）----------
function summonV2Tick() {
    if (typeof player === 'undefined' || !player || !player.cls) return;
    necroSkeletonTick();
    const cmdMode = (typeof getCommandMode === 'function') ? getCommandMode(player) : 'assist';
    if (cmdMode === 'pet') {
        if ((player.summonsV2 && player.summonsV2.length) || player._summonV2On) {
            player.summonsV2 = [];
            player._summonV2On = false;
            renderSummonPanel(true);
        }
        return;
    }
    const isSumSpec = (cmdMode === 'summon');
    const rebinding = (typeof isCommandRebinding === 'function') && isCommandRebinding(player);
    const trSum = (isSumSpec && typeof getCommandTransferStats === 'function') ? getCommandTransferStats(player, 'summon') : null;
    const hasteDiv = (trSum && trSum.hastePct > 0) ? (1 + trSum.hastePct / 100) : 1;
    const skId = summonV2ActiveSk();
    let list = player.summonsV2 || [];
    // 死靈之書使造屍術改為擊殺觸發的骷髏復生：清掉換裝前殘留的人形殭屍，且不走耗 MP 自動重施。
    if (necroBookPassiveEnabled(player) && list.some(s => s && s.skId === 'sk_zombie')) {
        player.summonsV2 = [];
        player._summonV2On = false;
        player.buffs.sk_zombie = 0;
        list = player.summonsV2;
        renderSummonPanel(true);
    }
    // 玩家死亡：召喚物全數消散（比照舊制 killPlayer 清 player.summon）
    if (player.dead) { if (list.length) { player.summonsV2 = []; renderSummonPanel(true); } return; }
    // 到期：全滅處理交由下方自動重施
    if ((player.buffs[skId] || 0) <= 0 && list.length) {
        logCombat(`<span class="text-purple-300">${SUMMON_V2_TITLES[skId] || '召喚物'}</span> 的契約到期消失了。`, 'magic', 'summon');
        player.summonsV2 = [];
        renderSummonPanel(true);
    }
    const alive = (player.summonsV2 || []).filter(s => !s._downed);
    // P2-8：純骷髏或主召喚重召等待期間，若場上已有存活死靈骷髏且號令滿 100，不受前方自動重召分支 return 阻斷
    if (!alive.length && isSumSpec && !rebinding && (player._cmdGauge || 0) >= (typeof COMMAND_GAUGE_MAX === 'number' ? COMMAND_GAUGE_MAX : 100)) {
        triggerSummonCommandSkill(player);
    }
    // 自動重施：召喚專精全滅 8/16/24 秒免費重組（不扣魔）；協戰維持每 2 秒走 castSkill
    if (player._summonV2On && !alive.length && !rebinding && summonV2Knows(skId) && !(skId === 'sk_zombie' && necroBookPassiveEnabled(player))
        && (typeof _petInWild !== 'function' || _petInWild())
        && state.ticks >= (player._summonV2RecastCd || 0)) {
        if (isSumSpec) {
            let _wasWipe = !!player._sumWipePending;
            let _freeOk = summonV2CastFor(skId, true, { freeRegroup: true });
            if (_freeOk) {
                // P2-4：只有「全滅免費重組（_sumWipePending）」才以 50% HP 歸隊，一般自然到期重召維持滿血
                if (_wasWipe && Array.isArray(player.summonsV2)) {
                    player.summonsV2.forEach(ent => { if (ent && ent.mhp > 0) ent.hp = Math.max(1, Math.floor(ent.mhp * 0.5)); });
                }
                player._sumWipePending = false;
                player._summonV2RecastCd = state.ticks + 80;
            } else {
                player._summonV2RecastCd = state.ticks + 20;
            }
            return;
        }
        player._summonV2RecastCd = state.ticks + 20;
        if (typeof castSkill === 'function') castSkill(skId);
        return;
    }
    if (!alive.length) return;
    // 🧙 召喚專精：每 5 秒將部分主人回魔轉為在場召喚物護盾治療（封頂 8% 最大 HP／次）
    if (isSumSpec && state.ticks % 50 === 0 && player.d && (player.d.mpR || 0) > 0) {
        let _mpHealBase = Math.floor((player.d.mpR || 0) * 8);
        if (_mpHealBase > 0) {
            alive.forEach(s => {
                if (s && s.mhp > 0 && s.hp < s.mhp) {
                    let _h = Math.min(Math.max(1, Math.floor(s.mhp * 0.08)), _mpHealBase);
                    s.hp = Math.min(s.mhp, s.hp + _h);
                }
            });
        }
    }
    if (typeof _petInWild === 'function' && !_petInWild()) return;   // 安全區：不行動（不會有怪）
    if (rebinding) return;
    for (const s of alive) {
        s._atkCd = (s._atkCd != null ? s._atkCd : 5) - 1;
        if (s._atkCd > 0) continue;
        const d = _sumDeriveAny(s);
        s._atkCd = hasteDiv > 1 ? Math.max(4, Math.round(d.aspd / hasteDiv)) : d.aspd;
        const t = (typeof _petPickTarget === 'function') ? _petPickTarget(s) : getTarget();
        if (!t) continue;
        // 🎯 v3.7.97 仇恨：召喚物攻擊傷害（含 proc/AOE 波及）→記給該召喚物實體
        if (typeof threatWrap === 'function') threatWrap(s, () => { if (s.skId === 'sk_elf_summon' || s.skId === 'sk_elf_summon2') spiritAttackOnce(s, t); else summonV2AttackOnce(s, d, t); });
        else if (s.skId === 'sk_elf_summon' || s.skId === 'sk_elf_summon2') spiritAttackOnce(s, t);   // 🧝 屬性精靈：玩家／傭兵共用公式（傭兵呼叫點見 js/07）
        else summonV2AttackOnce(s, d, t);   // 召喚術/造屍術：flat＋1D骰 模型（殭屍無 proc·由 _sumTierOf 守衛跳過）
    }
    // ⚡ 階段 2：號令滿 100 自動施放契約技
    if (isSumSpec && !rebinding && (player._cmdGauge || 0) >= (typeof COMMAND_GAUGE_MAX === 'number' ? COMMAND_GAUGE_MAX : 100)) {
        triggerSummonCommandSkill(player);
    }
    // 死亡殘影過期清理（渲染保留 2 秒）
    const now = Date.now();
    const before = (player.summonsV2 || []).length;
    player.summonsV2 = (player.summonsV2 || []).filter(s => !s._downed || (now - (s._diedAt || 0)) < 2200);
    if ((player.summonsV2 || []).length !== before) renderSummonPanel(true);
}
function summonV2AttackOnce(s, d, t, owner) {
    owner = owner || player;   // 🩸 v3.3.23 owner 參數化：傭兵召喚術抽象輸出共用（讀 owner 裝備/精通；killMob 仍歸真隊長·不換身）
    const _ownerDmgMult = (owner !== player && typeof royalAllyMult === 'function') ? royalAllyMult() : 1;   // 👑 傭兵召喚物比照傭兵本體吃隊長魅力；玩家召喚固定1
    const _sgb = (typeof summonGearBonus === 'function') ? summonGearBonus(owner) : { dmg: 0, hit: 0 };   // 🏺 喚獸師的訓練鞭等
    const _ia = (typeof teamIlluAura === 'function') ? teamIlluAura(s, true) : null;   // 🩹 v3.2.67 幻覺攻擊光環（化身+10傷／歐吉+4傷+4命）全隊生效→注入召喚物普攻（s 非提供者·排除無效果=取全隊）
    const _ownerIa = (owner !== player && !((owner.buffs || {}).sk_illu_lich > 0) && typeof teamIlluAura === 'function') ? teamIlluAura(owner, true) : null;   // 傭兵 d 已含自身光環；補入其他隊員提供的巫妖魔傷。🩹 v3.4.47：owner 自身已持有巫妖(共享會鋪給全隊)→own(+2 在 d)＋others(+2)＝雙算→自身持有時不再補差額
    const _baseMd = Math.min(12, Math.max(0, (owner.d && owner.d.magicDmg) || 0));
    const _teamMd = Math.min(12, Math.max(0, _baseMd + ((_ownerIa && _ownerIa.md) || 0)));
    const _magicAuraRatio = (1 + _teamMd / 80) / (1 + _baseMd / 80);   // _sumDerive/_zmbDerive 已含自身 magicDmg，只補差額避免雙算
    const _attackMult = d.dmgMult * _magicAuraRatio;
    const hv = stretchHitValue(d.hit + _sgb.hit + (_ia ? _ia.eh : 0) - t.lv + mobEffAC(t));
    const r = roll(1, 20);
    _petAnimAct(s, 'attack', t.uid);   // 🎬 v3.2.73 補跑中不設→回前景不同步爆播
    if (!((r === 20) || (r !== 1 && hv >= r))) { if (typeof vfxMiss === 'function') vfxMiss(t); logCombat(`<span class="text-purple-300">${s.form}</span> 的攻擊未命中。`, 'miss'); return; }
    let _isSumSpec = (owner === player && typeof getCommandMode === 'function' && getCommandMode(owner) === 'summon');
    let _rsSumShare = (!_isSumSpec && typeof rsGetSummonPetShare === 'function') ? rsGetSummonPetShare(owner) : null;
    let _sumDr = t.dr || 0;
    let dmg = ((r === 20 ? d.dice : roll(1, d.dice)) + d.flat + _sgb.dmg) * _attackMult + (_ia ? _ia.ed : 0) + (_ia ? (_ia.mel || 0) : 0);   // 🔥 v3.8.3 _ia.mel＝舞躍之火團隊光環近距離傷害+3（召喚物一般攻擊視為近距離）
    dmg = Math.max(1, Math.floor(dmg) - _sumDr);
    let _sumSpecCrit = false;
    let _nowTickSum = (typeof state !== 'undefined' && state && state.ticks) || 0;
    let _bothSumAndSkel = false;
    if (_isSumSpec) {
        let _pKeyS = _necroOwnerKey(owner);
        let _hasLiveReg = summonV2List().some(x => x && !x._downed && (x.hp || 0) > 0);
        let _hasLiveNec = !!(_pKeyS && necroSkeletonList().some(x => x && x._necroOwnerKey === _pKeyS && !x._downed && (x.hp || 0) > 0));
        _bothSumAndSkel = _hasLiveReg && _hasLiveNec;
    }
    if (_isSumSpec && typeof calcCommandCompanionDmg === 'function') {
        // 避免重複疊加 overChaPetDmgPct（已收斂進統御加算總頂）；P1-1 帶入基礎攻速正規化；P1-3 雙編並存正規化封頂 1.00；階段 2 影裂標記 +20% 併入加算池
        let _chaOverDiv = 1 + (((owner.d && owner.d.overChaPetDmgPct) || 0) / 100);
        let _basePre = Math.max(1, Math.floor(dmg / Math.max(1, _chaOverDiv)));
        let _eTier = s._necroSkeleton ? null : _sumTierOf(s.form);
        let _w = s._necroSkeleton
            ? ((_bothSumAndSkel ? 0.40 : 0.90) / NECRO_SKELETON_MAX)
            : ((_bothSumAndSkel ? 0.60 : 1.00) / Math.max(1, (_eTier && _eTier.tier && _eTier.tier.cap) || 1));
        let _sunderBonus = ((typeof cmdMarkActive === 'function') ? cmdMarkActive(t._cmdSunderUntil, _nowTickSum, 45) : ((t._cmdSunderUntil || 0) > _nowTickSum)) ? 20 : 0;
        let _cmdRes = calcCommandCompanionDmg(_basePre, owner, t, 'summon', _w, { baseItv: d.aspd || 14, isMagic: false, extraDomAddPct: _sunderBonus });
        dmg = _cmdRes.dmg;
        _sumSpecCrit = _cmdRes.crit;
    }
    if (typeof applyHardSkinToDmg === 'function' && typeof getSummonPetHardPen === 'function') {
        dmg = applyHardSkinToDmg(dmg, t, { persistentPen: getSummonPetHardPen(owner), activePen: 0 }).dmg;
    }
    dmg += traumaPhysicalBonus(t);
    dmg = Math.max(1, Math.floor(dmg * _ownerDmgMult));
    if (_rsSumShare) {
        let _sm = _rsSumShare.dmgMult;
        if (_rsSumShare.shareCrit > 0 && Math.random() * 100 < _rsSumShare.shareCrit) _sm *= (1 + Math.max(25, _rsSumShare.shareCritDmg) / 100);
        dmg = Math.max(1, Math.floor(dmg * _sm));
    }
    if (typeof applyCompanionFinalIncomingDmg === 'function') {
        dmg = applyCompanionFinalIncomingDmg(t, dmg, owner, true, 'none', { isMagic: false, noReflect: true });
    }
    markBossPhysicalHit(t);
    t.curHp -= dmg; if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(t, dmg, 'melee'); t.justHit = 'normal'; mobWake(t);   // 🌅 巨大骷髏：召喚物一般攻擊視為近距離
    if (_isSumSpec) {
        if (typeof addCommandGauge === 'function') addCommandGauge(owner, 4);
        if (typeof _checkBossSoulStepForNecro === 'function') _checkBossSoulStepForNecro(owner, t);
    }
    logCombat(`<span class="text-purple-300">${s.form}</span> 攻擊 <span class="${getMobColor(t.lv)}">${t.n}</span>，造成 ${dmg}${_sumSpecCrit ? '（爆擊！）' : (r === 20 ? '（重擊）' : '')} 點傷害。`, 'player');
    // 技能觸發（10/15/20%·僅召喚術怪有 proc；造屍術殭屍不在 SUMMON_TIERS → e=null 直接跳過）
    const e = _sumTierOf(s.form);
    if (e && e.mob.proc && t.curHp > 0) {
        const skillPower = _sumSkillPower(s, owner);
        for (const pr of e.mob.proc) {
            if (Math.random() >= pr.p) continue;
            _petAnimAct(s, 'skill');
            if (pr.kind === 'poison') {   // 單體中毒（比照技能類中毒：單層固定 DoT）
                t.st = t.st || newMobStatus();
                t.st.poison = 150; t.st.poisonDmg = Math.max(1, Math.floor(skillPower / 2 * _ownerDmgMult)); t.st.poisonStacks = 1; t.st.poisonUnit = t.st.poisonDmg; t.st.poisonTick = 30; t.st.poisonSrc = 'summon';   // 🎯 DPS：召喚中毒歸召喚
                logCombat(`<span class="text-purple-300">${s.form}</span> 發動 <span class="text-green-300 font-bold">${pr.name}</span>，<span class="${getMobColor(t.lv)}">${t.n}</span> 中毒了！`, 'magic');
            } else if (pr.kind === 'poisonAll') {   // 全體中毒
                const all = mapState.mobs.filter(m => m && m.curHp > 0);
                all.forEach(m => { m.st = m.st || newMobStatus(); m.st.poison = 150; m.st.poisonDmg = Math.max(1, Math.floor(skillPower / 2 * _ownerDmgMult)); m.st.poisonStacks = 1; m.st.poisonUnit = m.st.poisonDmg; m.st.poisonTick = 30; m.st.poisonSrc = 'summon'; });   // 🎯 DPS：召喚全體中毒歸召喚
                if (all.length) logCombat(`<span class="text-purple-300">${s.form}</span> 發動 <span class="text-green-300 font-bold">${pr.name}</span>，敵方全體中毒！`, 'magic');
            } else {   // magic / magicAll：屬性魔法傷害（吃魔抗/DR/屬性剋制·summonElementDamage）
                const targets = (pr.kind === 'magicAll') ? mapState.mobs.filter(m => m && m.curHp > 0 && m.race !== '建築') : [t];
                const texts = [];
                targets.forEach(m => {
                    let pd = summonElementDamage([2, Math.max(2, Math.ceil(s.lv * 0.6))], pr.ele || 'none', m, skillPower, _attackMult * (pr.heavy || 1), 0);
                    if (_isSumSpec && typeof calcCommandCompanionDmg === 'function') {
                        let _eCap = Math.max(1, (e.tier && e.tier.cap) || 1);
                        let _chaDivP = 1 + (((owner.d && owner.d.overChaPetDmgPct) || 0) / 100);
                        let _pmr = (m.st && m.st.mrhalf > 0) ? (m.mr / 2) : (m.mr || 0);
                        let _pMit = (typeof mrMult === 'function' ? mrMult(_pmr) : 1) * (typeof fragileMult === 'function' ? fragileMult(m) : 1) * (typeof elementCounterMult === 'function' ? elementCounterMult(pr.ele || 'none', m.e) : 1);
                        let _pSunder = ((typeof cmdMarkActive === 'function') ? cmdMarkActive(m._cmdSunderUntil, _nowTickSum, 45) : ((m._cmdSunderUntil || 0) > _nowTickSum)) ? 20 : 0;
                        pd = calcCommandCompanionDmg(Math.max(1, Math.floor(pd / Math.max(1, _chaDivP))), owner, m, 'summon', (_bothSumAndSkel ? 0.60 : 1.00) / _eCap, {
                            isMagic: true,
                            baseItv: d.aspd || 14,
                            aoeCoef: pr.kind === 'magicAll' ? 0.55 : 0.85,
                            magicMitMult: _pMit,
                            extraDomAddPct: _pSunder
                        }).dmg;
                    }
                    pd = Math.max(1, Math.floor(pd * _ownerDmgMult));
                    if (typeof applyCompanionFinalIncomingDmg === 'function') {
                        pd = applyCompanionFinalIncomingDmg(m, pd, owner, false, pr.ele || 'magic', { isMagic: true, noReflect: true });
                    }
                    m.curHp -= pd; if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, pd, 'magic'); m.justHit = (pr.ele && pr.ele !== 'none') ? pr.ele : 'magic'; mobWake(m);   // 🌅 巨大骷髏：召喚物技能視為魔法
                    texts.push(`<span class="${getMobColor(m.lv)}">${m.n}</span> ${pd}`);
                    if (pr.slow && Math.random() * 100 < Math.max(0, (100 - (m.mr || 0)) / 2)) { m.st = m.st || newMobStatus(); m.st.slow = Math.max(m.st.slow || 0, 80); }
                    if (pr.stun && Math.random() * 100 < Math.max(0, (100 - (m.mr || 0)) / 2)) { m.st = m.st || newMobStatus(); m.st.stun = Math.max(m.st.stun || 0, 30); }
                });
                if (texts.length) logCombat(`<span class="text-purple-300">${s.form}</span> 發動 <span class="text-pink-300 font-bold">${pr.name}</span> → ${texts.join('、')}`, 'magic');
                targets.forEach(m => { if (m.curHp <= 0) { const i = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (i !== -1) killMob(i); } });
            }
        }
    }
    if (t.curHp <= 0) { const i = mapState.mobs.findIndex(x => x && x.uid === t.uid); if (i !== -1) killMob(i); }
    else { try { renderMobs(); } catch (e2) {} }
}
// 🧝 屬性精靈攻擊（v3.4.11 玩家實體／傭兵無敵抽象召喚共用）：
//   固定值＝owner魅力×owner等級/elemScale、魔抗穿透＝mrPenBase＋魅力/10；吃 owner 裝備/精通、魔抗/剋制/DR、幻覺光環，傭兵另吃王族隊長倍率。
function spiritAttackOnce(s, t, owner) {
    owner = owner || player;   // 🧝 玩家實體／傭兵無敵抽象精靈共用同一傷害公式
    const spec = _spiritSpec(s.skId, s.ele, !!s._king);   // 🧝 v3.2.26 四屬性獨立參數（dice/scale/攻速依屬性·王含 AOE）
    const cha = Math.min(100, (owner.d && owner.d.cha) || 0);
    const _sgb = (typeof summonGearBonus === 'function') ? summonGearBonus(owner) : { dmg: 0, hit: 0 };
    const _ia = (typeof teamIlluAura === 'function') ? teamIlluAura(s, true) : null;   // 🩹 幻覺光環：精靈命中吃 eh；md 由 owner.d＋下方其他隊員差額進 summonDamageMult，避免重複計算
    const _ownerIa = (owner !== player && !((owner.buffs || {}).sk_illu_lich > 0) && typeof teamIlluAura === 'function') ? teamIlluAura(owner, true) : null;   // 傭兵補其他隊員的巫妖魔傷；自身光環已在 owner.d。🩹 v3.4.47：owner 自身已持有巫妖→不再補差額（共享使全隊持有＝原寫法必雙算）
    const smLike = { skId: s.skId, hitLvOff: spec.hitLvOff || 0, dmgMult: spec.dmgMult || 1 };
    _petAnimAct(s, 'attack', t.uid);   // 🎬 v3.2.73 補跑中不設→回前景不同步爆播
    const hv = summonHitValue(smLike, owner, t, _sgb.hit + (_ia ? _ia.eh : 0));
    const r = roll(1, 20);
    if (!((r === 20) || (r !== 1 && hv >= r))) { if (typeof vfxMiss === 'function') vfxMiss(t); logCombat(`<span class="text-purple-300">${s.form}</span> 的攻擊未命中。`, 'miss'); return; }
    const flat = Math.floor(cha * (owner.lv || 1) / (spec.scale || 20));
    const mrPen = (spec.mrPenBase || 0) + Math.floor(cha / 10);
    const _isSumSpecSp = (owner === player && typeof getCommandMode === 'function' && getCommandMode(owner) === 'summon');
    let mult = summonDamageMult(smLike, owner, true, (_ownerIa && _ownerIa.md) || 0);
    if (!_isSumSpecSp) {
        mult *= (1 + (((owner.d && owner.d.overChaPetDmgPct) || 0) / 100));   // 🎯 v4.59 魅力 101~500 超越紅利（協戰模式）
        let _rsSpShare = (typeof rsGetSummonPetShare === 'function') ? rsGetSummonPetShare(owner) : null;
        if (_rsSpShare) {
            mult *= _rsSpShare.dmgMult;
            if (_rsSpShare.shareCrit > 0 && Math.random() * 100 < _rsSpShare.shareCrit) mult *= (1 + Math.max(25, _rsSpShare.shareCritDmg) / 100);
        }
        if (s._king && owner && owner.d) {
            let _ownerEndgamePct = Math.max(owner.d.meleeDmgPct || 0, owner.d.rangedDmgPct || 0) + Math.min(220, Math.max(0, owner.d.reforgePhysDmgPct || 0));
            if (_ownerEndgamePct > 0) mult *= (1 + _ownerEndgamePct / 150);   // 🧝 精靈精通：精靈王繼承主人重鑄／遺物傷害倍率（僅協戰模式，專精改走統一加算池免雙算）
        }
    }
    let dmg = summonElementDamage(spec.dice || [1, 40], s.ele, t, flat + _sgb.dmg + ((_ia && _ia.royalEd) || 0) + ((_ia && _ia.mel) || 0), mult, mrPen);   // 👑 灼熱武器：魔法型屬性精靈的一般攻擊亦取得全隊額外傷害；🔥 v3.8.3 舞躍之火近距離傷害+3（屬性精靈一般攻擊視為近距離）
    let _spCrit = false;
    let _nowTickSp = (typeof state !== 'undefined' && state && state.ticks) || 0;
    let _spHasNec = false;
    if (_isSumSpecSp) {
        let _pKeySp = _necroOwnerKey(owner);
        _spHasNec = !!(_pKeySp && necroSkeletonList().some(x => x && x._necroOwnerKey === _pKeySp && !x._downed && (x.hp || 0) > 0));
    }
    let _spW = _spHasNec ? 0.60 : 1.00;
    if (_isSumSpecSp && typeof calcCommandCompanionDmg === 'function') {
        let _spMr = Math.max(0, ((t.st && t.st.mrhalf > 0) ? (t.mr / 2) : (t.mr || 0)) - mrPen);
        let _spMit = (typeof mrMult === 'function' ? mrMult(_spMr) : 1) * (typeof fragileMult === 'function' ? fragileMult(t) : 1) * (typeof elementCounterMult === 'function' ? elementCounterMult(s.ele, t.e) : 1);
        let _spSunder = ((typeof cmdMarkActive === 'function') ? cmdMarkActive(t._cmdSunderUntil, _nowTickSp, 45) : ((t._cmdSunderUntil || 0) > _nowTickSp)) ? 20 : 0;
        let _spRes = calcCommandCompanionDmg(dmg, owner, t, 'summon', _spW, { isMagic: true, baseItv: spec.aspd || 16, magicMitMult: _spMit, extraDomAddPct: _spSunder });
        dmg = _spRes.dmg;
        _spCrit = _spRes.crit;
    }
    if (typeof applyCompanionFinalIncomingDmg === 'function') {
        dmg = applyCompanionFinalIncomingDmg(t, dmg, owner, false, s.ele || 'magic', { isMagic: true, noReflect: true });
    }
    t.justHit = (s.ele && s.ele !== 'none') ? s.ele : 'magic';
    t.curHp -= dmg; if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(t, dmg, 'melee'); mobWake(t);   // 🌅 巨大骷髏：屬性精靈一般攻擊視為近距離
    if (_isSumSpecSp) {
        if (typeof addCommandGauge === 'function') addCommandGauge(owner, 5);
        if (typeof _checkBossSoulStepForNecro === 'function') _checkBossSoulStepForNecro(owner, t);
    }
    logCombat(`<span class="text-purple-300">${s.form}</span> 攻擊 <span class="${getMobColor(t.lv)}">${t.n}</span>，造成 ${dmg}${_spCrit ? '（爆擊！）' : ''} 點傷害。`, 'player');
    // 👑 v3.2.26 精靈王：攻擊命中後 15% 機率釋放「同屬性全體法術」（冰雪暴/火風暴/龍捲風/震裂術·每目標約半發威力·吃魔抗/剋制/DR）
    if (spec.aoe && Math.random() < spec.aoe.p) {
        const spellN = (spec.aoe.names && spec.aoe.names[s.ele]) || '元素風暴';
        const targets = mapState.mobs.filter(m => m && m.curHp > 0 && m.race !== '建築');
        const texts = [];
        targets.forEach(m => {
            let pd = summonElementDamage([2, spec.dice[1]], s.ele, m, Math.floor(flat / 2), mult, mrPen);
            if (_isSumSpecSp && typeof calcCommandCompanionDmg === 'function') {
                let _spMrM = Math.max(0, ((m.st && m.st.mrhalf > 0) ? (m.mr / 2) : (m.mr || 0)) - mrPen);
                let _spMitM = (typeof mrMult === 'function' ? mrMult(_spMrM) : 1) * (typeof fragileMult === 'function' ? fragileMult(m) : 1) * (typeof elementCounterMult === 'function' ? elementCounterMult(s.ele, m.e) : 1);
                let _spSunderM = ((typeof cmdMarkActive === 'function') ? cmdMarkActive(m._cmdSunderUntil, _nowTickSp, 45) : ((m._cmdSunderUntil || 0) > _nowTickSp)) ? 20 : 0;
                pd = calcCommandCompanionDmg(pd, owner, m, 'summon', _spW, { isMagic: true, baseItv: spec.aspd || 16, aoeCoef: 0.55, magicMitMult: _spMitM, extraDomAddPct: _spSunderM }).dmg;
            }
            if (typeof applyCompanionFinalIncomingDmg === 'function') {
                pd = applyCompanionFinalIncomingDmg(m, pd, owner, false, s.ele || 'magic', { isMagic: true, noReflect: true });
            }
            m.curHp -= pd; if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, pd, 'magic'); m.justHit = s.ele; mobWake(m);   // 🌅 巨大骷髏：精靈王範圍技能視為魔法
            texts.push(`<span class="${getMobColor(m.lv)}">${m.n}</span> ${pd}`);
        });
        if (texts.length) logCombat(`<span class="text-purple-300 font-bold">${s.form}</span> 釋放 <span class="text-cyan-300 font-bold">${spellN}</span> → ${texts.join('、')}`, 'magic');
        _petAnimAct(s, 'skill');
        targets.forEach(m => { if (m.curHp <= 0) { const i = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (i !== -1) killMob(i); } });
    }
    if (t.curHp <= 0) { const i = mapState.mobs.findIndex(x => x && x.uid === t.uid); if (i !== -1) killMob(i); }
    else { try { renderMobs(); } catch (e2) {} }
}
// P0-1：嚴格歸屬判定（僅玩家自身 summonsV2 或玩家自身死靈骷髏才吃玩家專精規則，徹底隔離傭兵召喚物）
function _isPlayerOwnedSummon(s) {
    if (!s || typeof player === 'undefined' || !player) return false;
    if (s._necroSkeleton) return _necroOwnerByKey(s._necroOwnerKey) === player;
    return Array.isArray(player.summonsV2) && player.summonsV2.includes(s);
}
function _onSummonSpecDeathCheck(s) {
    if (typeof player === 'undefined' || !player || typeof getCommandMode !== 'function' || getCommandMode(player) !== 'summon') return;
    if (!_isPlayerOwnedSummon(s)) return;
    let nowT = (typeof state !== 'undefined' && state && state.ticks) || 0;
    if (s._necroSkeleton) {
        // P1-8：玩家自身死靈骷髏全滅保底重組倒數（8/16/24 秒）
        if (player._necroWipePending && (player._necroRegroupCd || 0) > nowT) return;
        let pKey = _necroOwnerKey(player);
        let pRemain = _necroSkeletonsV2.filter(x => x && x._necroOwnerKey === pKey && !x._downed && (x.hp || 0) > 0).length;
        if (pRemain === 0) {
            let _nDiff = nowT - (player._lastNecroWipeTick || 0);
            let nStreak = ((player._lastNecroWipeTick || 0) > 0 && _nDiff >= 0 && _nDiff <= 600) ? ((player._necroWipeStreak || 0) + 1) : 1;
            player._necroWipeStreak = nStreak;
            player._lastNecroWipeTick = nowT;
            let nCd = nStreak === 1 ? 80 : (nStreak === 2 ? 160 : 240);
            player._necroRegroupCd = nowT + nCd;
            player._necroWipePending = true;
            logCombat(`<span class="text-purple-300 font-bold">死靈骷髏隊伍全數消散！</span>（${Math.ceil(nCd / 10)} 秒後免費保底喚起 2 隻骷髏）`, 'magic', 'summon');
        }
        return;
    }
    if (player._sumWipePending && (player._summonV2RecastCd || 0) > nowT) return;   // 防重複觸發延後倒數
    let remain = (player.summonsV2 || []).filter(x => x && !x._downed && (x.hp || 0) > 0).length;
    if (remain === 0) {
        let _wDiff = nowT - (player._lastSumWipeTick || 0);
        let streak = ((player._lastSumWipeTick || 0) > 0 && _wDiff >= 0 && _wDiff <= 600) ? ((player._sumWipeStreak || 0) + 1) : 1;
        player._sumWipeStreak = streak;
        player._lastSumWipeTick = nowT;
        let cdTicks = streak === 1 ? 80 : (streak === 2 ? 160 : 240);
        player._summonV2RecastCd = nowT + cdTicks;
        player._sumWipePending = true;
        logCombat(`<span class="text-purple-300 font-bold">召喚隊伍全數消散！</span>（${Math.ceil(cdTicks / 10)} 秒後免費自動重組，不消耗 MP）`, 'magic', 'summon');
    }
}
// 怪物一般攻擊打召喚物（js/04 受害者池·權重 召喚術/造屍術＝4·屬性精靈＝3·見 js/04 summonAggroWeight·v3.2.21 含殭屍/屬性精靈）
function enemyAttackSummon(mob, s) {
    if (!mob || mob.curHp <= 0 || !s || s._downed || (s.hp || 0) <= 0) return;
    if (typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'attack');
    const d = _sumDeriveAny(s);
    const st = mob.st || newMobStatus();
    if (st.terror > 0 && Math.random() < 0.90) return;
    const mobHitBonus = (mob.hit || 0) - (st.blindVal || 0) - (st.weaken > 0 ? 2 : 0) - (st.disease > 0 ? 4 : 0) + tamerAuraHit(mob);
    const hv = stretchHitValue(mob.lv + mobHitBonus - s.lv + (d.ac - (typeof teamAcBonus === 'function' ? teamAcBonus(s, true) : 0)));   // 🩹 v3.2.67 大地祝福/高崙 全隊 AC 減免也惠及召喚物（比照寵物）
    const r = roll(1, 20);
    let hit = false, heavy = false;
    if (r === 20) { hit = true; heavy = true; } else if (r !== 1 && hv >= r) hit = true;
    if (!hit) { logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 對 <span class="text-purple-300">${s.form}</span> 的攻擊未命中。`, 'miss', 'enemy'); return; }
    const dc = (mob.dmg && mob.dmg[0]) || 1, ds = (mob.dmg && mob.dmg[1]) || 1;
    let dmg = (heavy ? dc * ds : roll(dc, ds)) + ((mob.db || 0) - (st.weaken > 0 ? 4 : 0) - (st.broken > 0 ? 2 : 0));
    dmg = Math.floor(dmg * ((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * (typeof egMobOutgoingDmgMult === 'function' ? egMobOutgoingDmgMult(mob) : 1)));
    const _isSumSpecT = (typeof getCommandMode === 'function' && typeof player !== 'undefined' && getCommandMode(player) === 'summon' && _isPlayerOwnedSummon(s));
    const _ownerFlatDr = (_isSumSpecT && player && player.d) ? Math.floor((player.d.dr || 0) * 0.5) : 0;
    dmg = Math.max(1, Math.floor(dmg * riftDamageMult()) - d.dr - _ownerFlatDr);
    if (_isSumSpecT && typeof calcCompanionTakenMult === 'function') {
        let _takenM = Math.max(0.25, calcCompanionTakenMult(player, 'summon', 0.25, false) * (typeof teamDmgReduceMult === 'function' ? teamDmgReduceMult(true) : 1));
        dmg = Math.max(1, Math.floor(dmg * _takenM));
    } else {
        dmg = Math.max(1, Math.floor(dmg * (typeof teamDmgReduceMult === 'function' ? teamDmgReduceMult(true) : 1)));   // 🔮 化身對寵物／召喚物保留受傷減免；鋼鐵防護只作用於施法者自身 AC
    }
    if (typeof ironGuardTauntWeakensAttack === 'function' && ironGuardTauntWeakensAttack(mob)) dmg = Math.floor(dmg * 0.88);   // 🔮 鐵衛 5/5：受嘲諷目標的一般攻擊傷害 -12%
    s.hp -= dmg;
    _petAnimAct(s, 'hurt');
    logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 攻擊 <span class="text-purple-300">${s.form}</span>，造成 ${dmg} 點傷害。`, 'enemy-attack', 'enemy');
    if (s.hp <= 0) {
        s.hp = 0; s._downed = true; s._diedAt = Date.now();
        _petAnimAct(s, 'death');   // 🎬 v3.2.73 補跑中不設→回前景靠 _downed hold 死亡末幀
        logCombat(`<span class="text-purple-300">${s.form}</span> 倒下消散了。`, 'magic', 'summon');
        _onSummonSpecDeathCheck(s);
    }
    renderSummonPanel();
}
// 🧙 v3.2.82 怪物攻擊型魔法作用於召喚物（applyMobMagicToPet 的精簡鏡像）：召喚物無狀態系統→只吃「傷害型」魔法(sk.dmg)·純 CC/DoT 狀態技對其無效（守衛 !sk.dmg 直接 return，故 castMobMagic 全體 AOE 分支對召喚物呼叫此函式時純狀態自然略過）。
function applyMobMagicToSummon(mob, sk, s) {
    if (!mob || mob.curHp <= 0 || !sk || !sk.dmg || !s || s._downed || (s.hp || 0) <= 0) return;
    const d = _sumDeriveAny(s) || {};
    const _isSumSpecM = (typeof getCommandMode === 'function' && typeof player !== 'undefined' && getCommandMode(player) === 'summon' && _isPlayerOwnedSummon(s));
    const _ownerFlatMr = (_isSumSpecM && player && player.d) ? Math.floor((player.d.mr || 0) * 0.5) : 0;
    const _ownerFlatDr = (_isSumSpecM && player && player.d) ? Math.floor((player.d.dr || 0) * 0.5) : 0;
    const mr = (d.mr || 0) + _ownerFlatMr, dr = (d.dr || 0) + _ownerFlatDr;
    const shMul = ((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * (typeof egMobOutgoingDmgMult === 'function' ? egMobOutgoingDmgMult(mob) : 1));
    let baseM = roll(sk.dmg[0], sk.dmg[1]);
    let extra = (sk.db || 0) + (sk.dbLv ? (mob.lv || 0) * (sk.dbLvMult || 1) : 0);
    let dmg = sk.fixedDmg ? (baseM + extra) : (Math.floor((baseM + extra) * mrMult(mr)) - dr);
    if (_isSumSpecM && typeof calcCompanionTakenMult === 'function') {
        let _isAoe = (typeof MOB_PARTY_AOE_SKILLS !== 'undefined') && MOB_PARTY_AOE_SKILLS.has(sk.skn);
        let _takenM = Math.max(0.25, calcCompanionTakenMult(player, 'summon', 0.25, _isAoe) * (typeof teamDmgReduceMult === 'function' ? teamDmgReduceMult(true) : 1));
        dmg = Math.max(1, Math.floor(Math.max(1, dmg * shMul) * _takenM));
    } else {
        dmg = Math.max(1, Math.floor(Math.max(1, dmg * shMul) * (typeof teamDmgReduceMult === 'function' ? teamDmgReduceMult(true) : 1)));
    }
    dmg = Math.max(1, Math.floor(dmg * riftDamageMult()));
    s.hp -= dmg;
    _petAnimAct(s, 'hurt');
    logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，對 <span class="text-purple-300">${s.form}</span> 造成 ${dmg} 點魔法傷害。`, 'enemy');
    if (sk.vamp || sk.vampFull) { let heal = sk.vampFull ? dmg : roll(sk.vamp[0], sk.vamp[1]); mob.curHp = Math.min(mob.hp, mob.curHp + heal); }
    if (s.hp <= 0) {
        s.hp = 0; s._downed = true; s._diedAt = Date.now();
        _petAnimAct(s, 'death');
        logCombat(`<span class="text-purple-300">${s.form}</span> 倒下消散了。`, 'magic', 'summon');
        _onSummonSpecDeathCheck(s);
    }
    renderSummonPanel();
}

// ---------- 四、隊伍面板召喚物清單（每隻血量＋重新施放）----------
let _sumPanelSig = '';
function summonTeamSignature() {
    try {
        const list = summonV2List().filter(s => s && !s._downed && (s.hp || 0) > 0);
        const necro = necroSkeletonList().filter(s => s && !s._downed && (s.hp || 0) > 0);
        const skId = summonV2ActiveSk();
        // 🚀 v4.63.4 (P-6c)：簽章只保留名單／形態／等級結構，血條與倒數秒數改由 updateSummonTeamBarsInPlace() 就地更新，不再每秒整塊重建隊伍面板
        const mercParts = [];
        if (typeof player !== 'undefined' && player && Array.isArray(player.allies)) {
            for (const a of player.allies) {
                const s = a && !a._downed && a.summon;
                if (!s || !(s.mhp > 0) || s._downed || !(s.hp > 0)) continue;
                mercParts.push([a._slot, s.uid || '', s.form || s.n || ''].join(':'));
            }
        }
        return list.map(s => [s.uid, s.form, s.lv || 1].join(':')).join('|')
            + '#' + skId + '#' + (player && player._summonV2On ? 1 : 0) + '#' + (list.length > 0 ? 1 : 0) + '#' + (summonV2Knows(skId) ? 1 : 0)
            + '#N:' + necro.map(s => [s.uid, s._necroOwnerKey, s.lv || 1].join(':')).join('|')
            + '#M:' + mercParts.join('|');
    } catch (e) { return ''; }
}

function renderSummonTeamHTML() {
    try {
        const regular = summonV2List().filter(s => s && !s._downed && (s.hp || 0) > 0);
        const necro = necroSkeletonList().filter(s => s && !s._downed && (s.hp || 0) > 0);
        const list = regular.concat(necro);
        const skId = summonV2ActiveSk();
        const show = list.length > 0 || !!(player && player._summonV2On && skId && summonV2Knows(skId));
        if (!show) return '';
        const remain = Math.max(0, Math.ceil((player && player.buffs && player.buffs[skId]) || 0));
        const time = Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0');
        const rows = list.map(s => {
            const hpPct = Math.max(0, Math.min(100, Math.floor((s.hp || 0) / Math.max(1, s.mhp || 1) * 100)));
            let owner = s._necroSkeleton ? _necroOwnerByKey(s._necroOwnerKey) : null;
            let label = s._necroSkeleton && owner && owner !== player ? `${owner._allyName}·${s.form}` : s.form;
            return `<div data-summon-uid="${s.uid}" class="bg-slate-800/80 border border-purple-800 rounded px-2 py-1 text-xs flex items-center gap-2">
                <span class="text-purple-300 font-bold shrink-0 overflow-hidden text-ellipsis whitespace-nowrap" style="width:7rem;" title="${label} Lv.${s.lv || 1}">${label}</span>
                <div class="bar-bg flex-1 !h-3">
                    <div class="bar-fill bg-red-600" style="width:${hpPct}%;"></div>
                    <div class="bar-text text-white" style="font-size:10px;line-height:12px;">${s.hp || 0}/${s.mhp || 0}</div>
                </div>
            </div>`;
        }).join('');
        let title = regular.length ? (SUMMON_V2_TITLES[skId] || '召喚物') : '骷髏隨從';
        return `<div class="flex items-center justify-between gap-2 pt-1 border-t border-purple-900/70">
                <span class="text-purple-300 font-bold text-xs">${title}${list.length ? `（${list.length}）` : ''}</span>
                <span id="squad-summon-remain" class="text-slate-400 text-xs">${remain > 0 ? time : ''}</span>
            </div>
            ${rows || '<div class="bg-slate-800/80 border border-purple-900 rounded px-2 py-1 text-xs text-slate-400">等待重新召喚</div>'}
            ${regular.length ? '<button onclick="summonV2Recast()" class="btn w-full text-xs font-bold" style="padding:3px 0;background:linear-gradient(135deg,#4c1d95,#6d28d9);border:1px solid #7c3aed;color:#ddd6fe;border-radius:4px;">重新施放</button>' : ''}`;
    } catch (e) { return ''; }
}
// 🧱 v3.4.51 傭兵召喚物 HP 卡（比照玩家召喚物呈現·接在其後）：v3.4.50 起傭兵召喚物無 sprite 但有血量·此為唯一血量可視化。
//   標示「協力名·召喚物名」＋同款血條；無「重新施放」鈕（被打死由 allyMaintainBuffs 自動重施·扣該傭兵 MP）、無倒數（到期同樣自動重施）。
function renderMercSummonTeamHTML() {
    try {
        if (typeof player === 'undefined' || !player || !player.allies || !player.allies.length) return '';
        const rows = [];
        for (const a of player.allies) {
            const s = a && !a._downed && a.summon;
            if (!s || !(s.mhp > 0) || s._downed || !(s.hp > 0)) continue;
            const hpPct = Math.max(0, Math.min(100, Math.floor((s.hp || 0) / Math.max(1, s.mhp || 1) * 100)));
            rows.push(`<div data-merc-summon-slot="${a._slot}" class="bg-slate-800/80 border border-purple-800 rounded px-2 py-1 text-xs flex items-center gap-2">
                <span class="shrink-0 overflow-hidden text-ellipsis whitespace-nowrap" style="width:8rem;" title="${(a._allyName || '協力')} 的召喚物"><span class="text-emerald-300">${a._allyName || '協力'}</span><span class="text-slate-500">·</span><span class="text-purple-300 font-bold">${s.form || s.n || '召喚物'}</span></span>
                <div class="bar-bg flex-1 !h-3">
                    <div class="bar-fill bg-red-600" style="width:${hpPct}%;"></div>
                    <div class="bar-text text-white" style="font-size:10px;line-height:12px;">${s.hp || 0}/${s.mhp || 0}</div>
                </div>
            </div>`);
        }
        if (!rows.length) return '';
        return `<div class="flex items-center justify-between gap-2 pt-1 border-t border-purple-900/70">
                <span class="text-purple-300 font-bold text-xs">傭兵召喚物（${rows.length}）</span>
            </div>` + rows.join('');
    } catch (e) { return ''; }
}

// 🚀 v4.63.4 (P-6c)：就地更新玩家召喚物／骷髏／傭兵召喚物血條與剩餘時間
function updateSummonTeamBarsInPlace() {
    try {
        if ((typeof catchupActive === 'function' && catchupActive()) || (typeof isAfkDimmed === 'function' && isAfkDimmed())) return;
        let host = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('squad-tab-team') : null;
        if (!host) return;
        const skId = summonV2ActiveSk();
        const remEl = document.getElementById('squad-summon-remain');
        if (remEl) {
            const remain = Math.max(0, Math.ceil((player && player.buffs && player.buffs[skId]) || 0));
            const nextTime = remain > 0 ? (Math.floor(remain / 60) + ':' + String(remain % 60).padStart(2, '0')) : '';
            if (remEl.textContent !== nextTime) remEl.textContent = nextTime;
        }
        if (typeof updateCommandGaugeBarInPlace === 'function') updateCommandGaugeBarInPlace();
        const list = summonV2List().filter(s => s && !s._downed && (s.hp || 0) > 0)
            .concat(necroSkeletonList().filter(s => s && !s._downed && (s.hp || 0) > 0));
        if (list.length) {
            const cards = host.querySelectorAll('[data-summon-uid]');
            if (cards && cards.length) {
                const byUid = new Map();
                for (let i = 0; i < cards.length; i++) byUid.set(cards[i].getAttribute('data-summon-uid'), cards[i]);
                for (let i = 0; i < list.length; i++) {
                    const s = list[i], card = byUid.get(String(s.uid));
                    if (!card) continue;
                    const hpPct = Math.max(0, Math.min(100, Math.floor((s.hp || 0) / Math.max(1, s.mhp || 1) * 100)));
                    const fill = card.querySelector('.bar-fill'), txt = card.querySelector('.bar-text');
                    const str = `${s.hp || 0}/${s.mhp || 0}`;
                    if (fill && fill.style.width !== hpPct + '%') fill.style.width = hpPct + '%';
                    if (txt && txt.textContent !== str) txt.textContent = str;
                }
            }
        }
        if (typeof player !== 'undefined' && player && Array.isArray(player.allies) && player.allies.length) {
            const mCards = host.querySelectorAll('[data-merc-summon-slot]');
            if (mCards && mCards.length) {
                const bySlot = new Map();
                for (let i = 0; i < mCards.length; i++) bySlot.set(mCards[i].getAttribute('data-merc-summon-slot'), mCards[i]);
                for (const a of player.allies) {
                    const s = a && !a._downed && a.summon;
                    if (!s || !(s.mhp > 0) || s._downed || !(s.hp > 0)) continue;
                    const card = bySlot.get(String(a._slot));
                    if (!card) continue;
                    const hpPct = Math.max(0, Math.min(100, Math.floor((s.hp || 0) / Math.max(1, s.mhp || 1) * 100)));
                    const fill = card.querySelector('.bar-fill'), txt = card.querySelector('.bar-text');
                    const str = `${s.hp || 0}/${s.mhp || 0}`;
                    if (fill && fill.style.width !== hpPct + '%') fill.style.width = hpPct + '%';
                    if (txt && txt.textContent !== str) txt.textContent = str;
                }
            }
        }
    } catch (e) {}
}

function renderSummonPanel(force) {
    try {
        if (!force && ((typeof catchupActive === 'function' && catchupActive()) || (typeof isAfkDimmed === 'function' && isAfkDimmed()))) return;
        // 🗑️ v3.5.83 移除 #summon-panel 的殘留清理：專案內沒有任何地方建立這個 id（召喚面板是由
        //    renderSquadPanel 畫進隊伍分頁），查找恆為 null。
        const sig = summonTeamSignature();
        if (!force && sig === _sumPanelSig) {
            updateSummonTeamBarsInPlace();
            return;
        }
        _sumPanelSig = sig;
        if (force && typeof _squadSigTeam !== 'undefined') _squadSigTeam = '';   // 🩹 v3.2.74 召喚物 HP 條在 team 分頁→強制重建 team（skill 分頁不受影響·下拉不被關）
        if (typeof renderSquadPanel === 'function') renderSquadPanel();
    } catch (e) {}
}
setInterval(() => { if ((typeof document !== 'undefined' && document.hidden) || (typeof isAfkDimmed === 'function' && isAfkDimmed()) || (typeof catchupActive === 'function' && catchupActive())) return; try { renderSummonPanel(); } catch (e) {} }, 500);

// ---------- 五、召喚選單（有召喚控制戒指才可開）----------
function openSummonSelect() {
    if (!hasSummonCtrlRing(player)) { logSys('<span class="text-red-400">需要裝備「召喚控制戒指」才能挑選召喚物。</span>'); return; }
    let ov = document.getElementById('summon-select-overlay');
    if (ov) { ov.remove(); return; }
    ov = document.createElement('div');
    ov.id = 'summon-select-overlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:95;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;';
    ov.addEventListener('click', ev => { if (ev.target === ov) ov.remove(); });
    const cur = player.summonChoice || '';
    const _hpMultSel = (typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_mage_greater_summon')) ? 1.60 : 1;
    const rows = SUMMON_TIERS.map(t => {
        const mobs = t.mobs.map(m => {
            const ok = _sumQualified(m.n);
            const cnt = ok ? _sumCountFor(m.n) : 0;
            const usable = ok && cnt > 0;   // v3.2.39 稽核修：已解鎖但數量0（魅力不足）也不可選，否則施放永遠失敗
            const d = ok ? _sumDerive({ n: m.n }) : null;
            const sel = cur === m.n;
            const dispHp = Math.floor(m.hp * _hpMultSel);
            const lockHint = (t.reqSkill && !(typeof lrHasSkill === 'function' && lrHasSkill(player, t.reqSkill)))
                ? `需習得【${(DB.skills[t.reqSkill] && DB.skills[t.reqSkill].n) || t.reqSkill}】`
                : (t.reqCha && (player.d.cha || 0) < t.reqCha ? `需魅力${t.reqCha}` : '未解鎖');
            return `<button ${usable ? `onclick="chooseSummon('${m.n}')"` : 'disabled'} class="btn" style="display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;padding:4px 8px;margin:2px 0;border-radius:4px;border:1px solid ${sel ? '#a78bfa' : '#334155'};background:${sel ? 'linear-gradient(135deg,#4c1d95,#5b21b6)' : '#0f172a'};${usable ? '' : 'opacity:0.45;cursor:not-allowed;'}">
                <span><b class="${sel ? 'text-purple-200' : 'text-slate-200'}">${m.n}</b> <span class="text-slate-400" style="font-size:11px;">Lv.${m.lv}·HP${dispHp}</span></span>
                <span class="text-slate-400" style="font-size:11px;white-space:nowrap;">${usable ? `×${cnt}·攻1D${d.dice}+${d.flat}·${(m.aspd / 10).toFixed(1)}s` : (ok ? `魅力不足（數量 0·需(魅力+6)/${t.div}≥1）` : lockHint)}</span>
            </button>`;
        }).join('');
        return `<div style="margin-bottom:6px;"><div class="text-amber-300 font-bold" style="font-size:12px;">${t.reqLv} 級以上${t.reqCha ? '·魅力 ' + t.reqCha : ''}${t.reqSkill ? '·需終極召喚術' : ''}<span class="text-slate-500">（數量 ${t.fixedCount ? '固定 1 隻' : `(魅力+6)/${t.div}·最多 ${t.cap}${t.ringCap > t.cap ? '（戒指 ' + t.ringCap + '）' : ''} 隻`}）</span></div>${mobs}</div>`;
    }).join('');
    ov.innerHTML = `<div style="width:min(94vw,460px);max-height:82vh;overflow-y:auto;background:#0b1220;border:1px solid #6d28d9;border-radius:8px;padding:12px;font-size:13px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span class="text-purple-300 font-bold" style="font-size:15px;">🧙 召喚術：選擇召喚物</span>
            <button onclick="document.getElementById('summon-select-overlay').remove()" class="btn" style="padding:2px 10px;border:1px solid #475569;border-radius:4px;">✕</button>
        </div>
        <div class="text-slate-400" style="font-size:11px;margin-bottom:8px;">選定後，手動與自動施放的召喚術都會召喚該怪物；取消選擇則召喚已解鎖最高階的預設怪（無戒指亦同·上限 魔熊）。目前：<b class="text-purple-200">${cur || '（預設）'}</b>　<button onclick="chooseSummon('')" class="text-cyan-300 underline">改回預設</button></div>
        ${rows}
    </div>`;
    document.body.appendChild(ov);
}
function chooseSummon(name) {
    player.summonChoice = name || null;
    logSys(name ? `召喚術目標已設定為 <span class="text-purple-300 font-bold">${name}</span>。` : '召喚術已改回預設（已解鎖最高階）。');
    const ov = document.getElementById('summon-select-overlay'); if (ov) ov.remove();
    try { saveGame(); } catch (e) {}
    // 已有「召喚術」召喚物在場且選擇改變 → 立即重施一次（消耗 MP）
    // v3.2.40 稽核修：明確施放 sk_summon——原 summonV2Recast() 施的是當前技能，造屍術/屬性精靈在場時會誤重施它白花 MP
    if (player._summonV2On && summonV2ActiveSk() === 'sk_summon' && summonV2List().some(s => !s._downed && s.form !== (name || summonV2ActiveForm())) && typeof castSkill === 'function') castSkill('sk_summon');
}
