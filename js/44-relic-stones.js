// =========================================================================
// js/44-relic-stones.js — 💎 全裝備「遺物石」RO 鑲嵌、分解、雙軌洗練與舊裝神話昇華系統 (v7.0)
//   1. 將全遊戲 374 件裝備型遺物（武器 158 + 防具 168 + 飾品 48）全面轉型為「遺物石」
//      (排除 3 件無限箭筒、2 件寵物裝、4 顆寵物蛋、2 種突破材料)
//   2. 統一更名去除裝備名歧義，完整保留原 itemId 與原圖示路徑 (0 破圖、0 存檔不相容)
//   3. 22+ 組「專屬限定遺物石」綁定既有實體舊裝備，鑲嵌觸發【古物昇華・神話共鳴】拉齊神話白值
//   4. 掉落隨機效能 10%~50%（加權品質曲線），4 類縮放（數值/機率/倍率/布林質變）
//      ＋ 種族增傷 %(10 大族群歸類)、屬性增傷 %(火水風地)、基礎六圍補強
//   5. 裝備孔數：一般/稀有 1 孔、英雄/傳說 2 孔、神話 3 孔（單裝同名不可重複、副手折半、爆裝退石）
//   6. 奇岩 NPC【遺物工匠 · 歐林】：鑲嵌／免費覆蓋／付費安全拆石、分解＋批次＋掛機自動分解、
//      雙軌洗練（① 重骰保留/套用二選一＋10/25 次保底、② 定向精鑄 +2~+5% 直達 50%）
//   7. 亞丁城遺物突破平滑轉型：50% 滿值遺物石可突破至 ★55% / ★★62% / ★★★70%
// =========================================================================
'use strict';

const RELIC_SHARD_ID = 'item_relic_shard';

// 🏷️ v4.65 統一 15 大魔物主種族標籤（單一真相由 js/52-tag-registry.js 提供，保留 RELIC_RACE_GROUPS 介面相容）
const RELIC_RACE_GROUPS = (function _buildUnifiedRaceGroups() {
  if (typeof MONSTER_TAG_DEFS !== 'undefined' && typeof RACE_TO_TAG_MAP !== 'undefined') {
    const out = {};
    for (const k in MONSTER_TAG_DEFS) {
      const def = MONSTER_TAG_DEFS[k];
      if (!def || def.layer !== 'race' || def.noTagBonus) continue;
      out[k] = { label: def.name, races: new Set() };
    }
    for (const r in RACE_TO_TAG_MAP) {
      const tk = RACE_TO_TAG_MAP[r];
      if (out[tk]) out[tk].races.add(r);
    }
    return out;
  }
  return {
    undead:    { label: '不死',     races: new Set(['不死','不死族','殭屍','吸血鬼','巫妖','靈魂','墳墓守護者']) },
    demon:     { label: '惡魔',     races: new Set(['惡魔','眼魔','思克巴','地獄犬','阿西塔基奧','死神','異界生物']) },
    dragon:    { label: '龍族',     races: new Set(['龍','龍族','飛龍']) },
    divine:    { label: '神族',     races: new Set(['神族','天使','天使族']) },
    beast:     { label: '野獸',     races: new Set(['動物','野獸','鯊魚','人魚','螃蟹','海星','龍龜','鮟鱇','寄居蟹','格利芬','邪惡蜥蜴','獨角獸','水生','飛禽','魔狼','奇美拉']) },
    insect:    { label: '蟲類',     races: new Set(['昆蟲','蜘蛛','毒蠍','螞蟻','蜈蚣']) },
    demihuman: { label: '亞人',     races: new Set(['妖魔','哥布林','侏儒','安普','潘','狼人','蜥蜴人','亞人','巨人','鼠人','卡司特','食人妖精','蛇女','哈維','歐吉','多羅','雪怪','亞力安','牛人','梅杜莎','歐姆','喀瑪','黑暗棲林者']) },
    human:     { label: '人類',     races: new Set(['血盟','玩家','黑騎士','長老','強盜','長者','法師','人形','四色']) },
    darkelf:   { label: '黑暗妖精', races: new Set(['黑暗精靈','黑暗妖精','拉斯塔巴德']) },
    element:   { label: '元素',     races: new Set(['元素','地靈','鬼火','不死鳥','精靈']) },
    plant:     { label: '植物',     races: new Set(['蘑菇','安特','爆彈花']) },
    construct: { label: '魔法造物', races: new Set(['魔法生物','高崙','魔像','變形怪','史萊姆','寶箱']) },
    yokai:     { label: '妖怪',     races: new Set(['妖怪']) },
    temple:    { label: '古神殿',   races: new Set(['底比斯','提卡爾']) }
  };
})();

// 人工覆寫表（處理多掉落怪異種族或刻意主題設定；key 為 stoneId，值為 tagKey 或 null）
const RS_STONE_RACE_OVERRIDE = Object.freeze({
  relic_dantes_crown: 'undead',
  relic_aurakia_radiant_wing: 'dragon',
  relic_bonedragon_marrow: 'dragon',
  relic_darkflame_emberbow: 'demihuman',
  relic_echo_fallen_boss: 'demon'
});

const RELIC_ELE_LABELS = { fire: '火屬性', water: '水屬性', wind: '風屬性', earth: '地屬性' };
const RELIC_SLOT_LABELS = {
  wpn: '武器', helm: '頭盔', tshirt: '內衣', armor: '盔甲', cloak: '斗篷',
  gloves: '手套', boots: '長靴', shin: '脛甲', shield: '盾牌／臂甲',
  amulet: '項鍊', ear: '耳環', ring: '戒指', belt: '腰帶'
};
const RELIC_SLOT_SHORT = {
  wpn: '武', helm: '頭', tshirt: '衣', armor: '甲', cloak: '披',
  gloves: '手', boots: '靴', shin: '脛', shield: '盾',
  amulet: '鍊', ear: '耳', ring: '戒', belt: '腰'
};

// 亞丁極限突破效能對照（已達 50% 滿值之遺物石可再突破）
const RELIC_STONE_STAR_PCTS = [50, 55, 62, 70];

// 品質色階（10%~50%＋亞丁突破星級）
function rsQualityMeta(pct, star) {
  let st = Number(star) || 0;
  if (st >= 3) return { tier: 'mythic', label: '神話覺醒', color: '#fb7185', border: '#f43f5e', bg: 'rgba(136,19,55,.45)' };
  if (st >= 1) return { tier: 'awaken', label: '突破覺醒', color: '#fbbf24', border: '#f59e0b', bg: 'rgba(120,53,15,.45)' };
  let p = Number(pct) || 10;
  if (p >= 48) return { tier: 'perfect', label: '完美', color: '#facc15', border: '#eab308', bg: 'rgba(113,63,18,.42)' };
  if (p >= 43) return { tier: 'epic',    label: '史詩', color: '#c084fc', border: '#a855f7', bg: 'rgba(88,28,135,.40)' };
  if (p >= 35) return { tier: 'rare',    label: '稀有', color: '#60a5fa', border: '#3b82f6', bg: 'rgba(30,58,138,.40)' };
  if (p >= 25) return { tier: 'good',    label: '精良', color: '#4ade80', border: '#22c55e', bg: 'rgba(20,83,45,.38)' };
  return { tier: 'common', label: '普通', color: '#cbd5e1', border: '#64748b', bg: 'rgba(30,41,59,.45)' };
}

const RELIC_TIER_META = {
  1: { tier: 1, tag: 'T1', label: 'T1 一般', short: '一般', color: '#cbd5e1', border: 'rgba(148,163,184,0.65)', bg: 'rgba(30,41,59,0.82)' },
  2: { tier: 2, tag: 'T2', label: 'T2 高級', short: '高級', color: '#4ade80', border: 'rgba(34,197,94,0.75)',  bg: 'rgba(20,83,45,0.58)' },
  3: { tier: 3, tag: 'T3', label: 'T3 稀有', short: '稀有', color: '#60a5fa', border: 'rgba(59,130,246,0.80)', bg: 'rgba(30,58,138,0.58)' },
  4: { tier: 4, tag: 'T4', label: 'T4 傳說', short: '傳說', color: '#c084fc', border: 'rgba(168,85,247,0.85)', bg: 'rgba(88,28,135,0.62)' }
};

function rsTierMeta(tier) {
  let t = Number(tier) || 1;
  if (t >= 4) return RELIC_TIER_META[4];
  if (t === 3) return RELIC_TIER_META[3];
  if (t === 2) return RELIC_TIER_META[2];
  return RELIC_TIER_META[1];
}

function rsGetStoneFrameClass(stoneInst) {
  if (!stoneInst) return '';
  let qm = rsQualityMeta(stoneInst.relicPowerPct || 10, stoneInst.relicStar || 0);
  return `rs-stone-frame rs-stone-frame-${qm.tier || 'common'}`;
}

function _rsTierBadgeHtml(tier, verbose) {
  let tm = rsTierMeta(tier);
  return `<span class="rs-tier-badge" style="color:${tm.color};border-color:${tm.border};background:${tm.bg};">${verbose ? tm.label : tm.tag}</span>`;
}

// 🎯 v4.18p 遺物石上方正中間「可鑲嵌部位」小標註（通用＋專屬皆顯示；依武器/防具/飾品/專屬區分色系）
function rsSlotBadgeHtml(stoneOrId, extraCls) {
  let id = (typeof stoneOrId === 'string') ? stoneOrId : (stoneOrId && stoneOrId.id);
  let meta = id && RELIC_STONE_META[id];
  if (!meta) return '';
  let slot = meta.origSlot || 'armor';
  let ch = RELIC_SLOT_SHORT[slot] || '裝';
  let isExcl = !!(meta.exclusiveTargets && meta.exclusiveTargets.length > 0);
  let catCls = isExcl ? 'is-excl' : (meta.origType === 'wpn' ? 'is-wpn' : (meta.origType === 'acc' ? 'is-acc' : 'is-arm'));
  let tip = isExcl
    ? `專屬限定：${(meta.exclusiveNames || []).join('／')}（${meta.slotLabel}）`
    : `通用部位：限鑲嵌於【${meta.slotLabel}】`;
  let cls = 'rs-slot-top-badge ' + catCls + (extraCls ? ' ' + extraCls : '');
  return `<span class="${cls}" title="${_rsEscHtml(tip)}">${ch}</span>`;
}

// 專屬限定遺物石 ↔ 既有實體舊裝備配對表（鑲嵌觸發【古物昇華・神話共鳴】）
const RELIC_EXCLUSIVE_SPECS = {
  relic_unsealed_baphomet_wand: { name: '巴風特封印・專屬遺物石', targets: ['wpn_baphomet_wand', 'wpn_powerless_baphomet'], magic: true },
  relic_true_dragonslayer:      { name: '真‧屠龍・專屬遺物石',   targets: ['wpn_dragonslayer'] },
  relic_flame_dk_sword:         { name: '烈焰死騎・專屬遺物石',   targets: ['wpn_dk_flameblade'] },
  wpn_uncursed_emperor_blade:   { name: '冥皇解咒・專屬遺物石',   targets: ['wpn_emperor_blade', 'wpn_cursed_emperor_blade'] },
  relic_reaper_scythe:          { name: '死神鐮魂・專屬遺物石',   targets: ['wpn_reaper_sword'] },
  relic_wing_chaos_blades:      { name: '飛翼混沌・專屬遺物石',   targets: ['wpn_chaos_thorn', 'wpn_mythic_theia'] },
  relic_maze_demon_glare:       { name: '迷宮惡魔・專屬遺物石',   targets: ['wpn_demon_scythe', 'wpn_demon_axe', 'wpn_demon_sword', 'wpn_demon_dual'] },
  relic_antharas_mad_fang:      { name: '安塔瑞斯斷牙・專屬遺物石', targets: ['wpn_antharas_axe', 'wpn_antharas_wand'] },
  relic_antaras_horn:           { name: '安塔瑞斯龍角・專屬遺物石', targets: ['wpn_antharas_axe', 'wpn_antharas_wand'] },
  relic_lindvior_feather:       { name: '林德拜爾風羽・專屬遺物石', targets: ['wpn_lindvior_chain', 'wpn_lindvior_qigu'] },
  relic_whirlwind_xbow:         { name: '旋風連弩・專屬遺物石',   targets: ['wpn_31', 'wpn_xbow_dark', 'wpn_xbow_gloom', 'wpn_xbow_abyss'] },
  relic_modded_crossbow:        { name: '改造連弩・專屬遺物石',   targets: ['wpn_31', 'wpn_xbow_dark', 'wpn_xbow_gloom', 'wpn_xbow_abyss'] },
  relic_dark_manaball:          { name: '漆黑瑪那・專屬遺物石',   targets: ['wpn_mana_orb', 'wpn_dark_crystalball'], magic: true },
  relic_elder_obsidian_orb:     { name: '長老黑曜・專屬遺物石',   targets: ['wpn_mana_orb', 'wpn_dark_crystalball'], magic: true },
  relic_flame_baphomet_armor:   { name: '巴風特烈焰・專屬遺物石', targets: ['amr_baphomet'] },
  relic_valakas_scale:          { name: '巴拉卡斯炎鱗・專屬遺物石', targets: ['arm_valakas_power', 'arm_valakas_charm', 'arm_valakas_spring', 'arm_valakas_majesty'] },
  relic_sr_gasha_skull:         { name: '巨大骷髏・專屬遺物石',   targets: ['amr_bone'] },
  relic_pirate_bandana:         { name: '海賊骷髏・專屬遺物石',   targets: ['hlm_bone'] },
  relic_gnomeearth_tshirt:      { name: '地精靈衣紋・專屬遺物石', targets: ['arm_85'] },
  relic_dantes_crown:           { name: '冥皇王冠・專屬遺物石',   targets: ['hlm_emperor'] },
  relic_goat_demon_feet:        { name: '山羊惡魔・專屬遺物石',   targets: ['bot_demon'] },
  relic_giltas_seal:            { name: '吉爾塔斯封印・專屬遺物石', targets: ['ring_giltas_morph'] }
};

// 全域遺物石中繼資料表（itemId -> meta）
const RELIC_STONE_META = {};
const RELIC_STONE_IDS = [];
const RELIC_MOB_BOSS_NAMES = new Set();

// ----- 一、資料重構：註冊遺物碎片並將 374 件裝備型遺物轉為遺物石 -----
(function initRelicStonesSystem() {
  if (typeof DB === 'undefined' || !DB || !DB.items) return;
  if (typeof getMobTags !== 'function' && typeof console !== 'undefined' && console.warn) {
    console.warn('[relic-stones] 52-tag-registry.js 尚未載入，將降級執行；請確認 index.html 將 52-tag-registry.js 排於 44-relic-stones.js 之前！');
  }

  // 0a. 補回 6 顆曾被後續掉落表覆寫洗掉之遺物石（確保防重複掛回對應怪物，並正確納入階級與掉率正規化）
  if (typeof MOB_DROPS !== 'undefined' && MOB_DROPS) {
    const _RESTORE_DROPS = [
      ['被侵蝕的瘋狂安塔瑞斯', 'relic_antharas_mad_fang'],
      ['恐怖的火炎蛋', 'relic_fireegg_orb'],
      ['魂騎士', 'relic_soulreaper_dual'],
      ['恐怖的地獄犬', 'relic_cerberus_pin'],
      ['恐怖的伊弗利特', 'relic_genie_wishes'],
      ['拉斯塔巴德近衛隊', 'relic_lining_chainshirt'],
      // 👑 v4.65.2 副本／討伐終極頭目專屬 T4 遺物石（16 顆·含六龍 6 不重疊部位套裝，掛載於此防止 38/40/41/42 覆寫並自動校準 T4 頭目掉率）
      ['被侵蝕的瘋狂安塔瑞斯', 'relic_antharas_mad_heart'],
      ['被侵蝕的瘋狂法利昂', 'relic_fafurion_mad_heart'],
      ['被侵蝕的瘋狂林德拜爾', 'relic_lindvior_mad_crest'],
      ['被侵蝕的瘋狂巴拉卡斯', 'relic_valakas_mad_jaw'],
      ['毀滅的闇龍・哈爾巴斯', 'relic_halpas_void_fang'],
      ['狂亂的光龍・奧拉奇里亞', 'relic_aurakia_radiant_wing'],
      ['【覺醒】黃金巨蟻女皇', 'relic_antqueen_gold_shell'],
      ['巨大飛龍王', 'relic_giantwyvern_blaze_claw'],
      ['【闇魂】反王肯恩', 'relic_ken_darksoul_signet'],
      ['【闇魂】魔女賽尼斯', 'relic_senis_darksoul_orb'],
      ['【闇魂】黑騎士隊長・克特', 'relic_kurt_darksoul_shield'],
      ['炎魔・煉獄真身(最終)', 'relic_balrog_inferno_heart'],
      ['火焰之影', 'relic_shadowflame_crown'],
      ['吉爾塔斯・滅世真身(最終)', 'relic_giltas_abyss_eye'],
      ['傑羅斯', 'relic_zeros_flame_tome'],
      ['沙蟲', 'relic_sandworm_carapace']
    ];
    function _applyRestoreDrops() {
      if (typeof MOB_DROPS === 'undefined' || !MOB_DROPS || typeof DB === 'undefined' || !DB || !DB.items) return;
      for (const [mName, itemId] of _RESTORE_DROPS) {
        if (!DB.items[itemId]) continue;
        if (!Array.isArray(MOB_DROPS[mName])) MOB_DROPS[mName] = [];
        if (!MOB_DROPS[mName].some(r => Array.isArray(r) && r[0] === itemId)) {
          MOB_DROPS[mName].push([itemId, 0.06]);
        }
      }
    }
    _applyRestoreDrops();
    if (typeof document !== 'undefined' && document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', _applyRestoreDrops);
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('load', _applyRestoreDrops);
    }
  }

  // 0. 由 DB.mobs 與 MOB_DROPS 建立怪物等級／BOSS 反查表（判定遺物石真實掉落來源）
  const mobStatsByName = {};
  if (DB.mobs && typeof DB.mobs === 'object') {
    for (const k in DB.mobs) {
      const m = DB.mobs[k];
      if (!m || !m.n) continue;
      let rec = mobStatsByName[m.n];
      if (!rec) rec = mobStatsByName[m.n] = { isBoss: false, isNormal: false, maxLv: 0, minLv: 999, raceTags: new Set() };
      const lv = Math.max(0, Number(m.lv) || 0);
      if (lv > rec.maxLv) rec.maxLv = lv;
      if (lv > 0 && lv < rec.minLv) rec.minLv = lv;
      if (typeof getMobTags === 'function') {
        const mt = getMobTags(k);
        if (mt && mt.race && !mt.noTagBonus) rec.raceTags.add(mt.race);
      }
      if (m.boss) {
        rec.isBoss = true;
        RELIC_MOB_BOSS_NAMES.add(m.n);
      } else {
        rec.isNormal = true;
      }
    }
  }
  const dropSourceByItemId = {};
  if (typeof MOB_DROPS !== 'undefined' && MOB_DROPS) {
    for (const mobName in MOB_DROPS) {
      const list = MOB_DROPS[mobName];
      if (!Array.isArray(list)) continue;
      const ms = mobStatsByName[mobName];
      const isBoss = !!(ms && ms.isBoss);
      const isNormal = !!(ms && ms.isNormal);
      const lv = (ms && ms.maxLv) || 0;
      for (let i = 0; i < list.length; i++) {
        const row = list[i];
        if (!Array.isArray(row) || !row[0]) continue;
        const itemId = row[0];
        let src = dropSourceByItemId[itemId];
        if (!src) src = dropSourceByItemId[itemId] = { hasBoss: false, hasNormal: false, maxBossLv: 0, maxNormalLv: 0, maxLv: 0, dropTagCounts: {} };
        if (ms && ms.raceTags) {
          for (const rt of ms.raceTags) src.dropTagCounts[rt] = (src.dropTagCounts[rt] || 0) + 1;
        }
        if (isBoss) {
          src.hasBoss = true;
          if (lv > src.maxBossLv) src.maxBossLv = lv;
        }
        if (isNormal) {
          src.hasNormal = true;
          if (lv > src.maxNormalLv) src.maxNormalLv = lv;
        }
        if (lv > src.maxLv) src.maxLv = lv;
      }
    }
  }

  // 1. 註冊【遺物碎片】
  DB.items[RELIC_SHARD_ID] = {
    n: '遺物碎片', type: 'etc', p: 0, noUse: true, noJunk: true,
    c: 'text-cyan-300', gachaWeight: 0,
    img: 'assets/icons/items/原石碎片.png',
    d: '分解不需要的遺物石所凝鍊出的古物精華碎片。可於奇岩村莊【遺物工匠 · 歐林】處洗練遺物石效能（10%～50%）、進行定向精鑄或安全拆石。'
  };

  function _stripEquipNoun(origName) {
    let s = String(origName || '').trim();
    if (s.endsWith('遺物石')) return s;
    s = s.replace(/^【遺物】/, '').replace(/的(?=.{2,})/, '');
    // 常見裝備名詞尾字凝鍊為精魂／石頭稱呼，避免誤認為實體裝備
    const replacers = [
      [/雙手巨劍$|雙手劍$|巨劍$/, '巨刃'],
      [/鎖鏈劍$/, '鎖鏈魂'],
      [/短劍$|彎刀$|長劍$|之劍$|劍$/, '劍魂'],
      [/雙刀$|屠刀$|菜刀$|研磨刀$|之刀$|刀$/, '刃魂'],
      [/十字弓$|長弓$|彈簧弓$|之弓$|弓$/, '弓魂'],
      [/長槍$|尖頭槍$|之矛$|長矛$|槍$|矛$/, '槍魂'],
      [/魔杖$|拐杖$|錫杖$|木棍$|長棍$|放牧棍$|棍棒$/, '法核'],
      [/巨斧$|戰斧$|釘錘$|粉碎鎚$|重拳$|拳$/, '戰魂'],
      [/臂甲$/, '臂紋'],
      [/脛甲$|護腿$/, '脛紋'],
      [/面甲$/, '冠魂'],
      [/盔甲$|鎖子甲$|鎧甲$|胸甲$|鱗甲$|甲$/, '護核'],
      [/頭盔$|王冠$|頭巾$|頭飾$|兜$/, '冠魂'],
      [/斗篷$|披風$|外套$/, '披紋'],
      [/手套$|鐵拳$|護手$/, '手紋'],
      [/長靴$|涼鞋$|靴$|雙足$/, '步紋'],
      [/塔盾$|盾牌$|盾$/, '盾核'],
      [/T恤$|內衣$|服裝$/, '衣紋'],
      [/項鍊$|護身符$|吊墜$/, '鍊核'],
      [/耳環$|耳飾$/, '耳核'],
      [/指環$|戒指$|戒$/, '戒核'],
      [/皮帶$|腰帶$|帶$/, '帶核']
    ];
    for (const [rx, rep] of replacers) {
      if (rx.test(s)) { s = s.replace(rx, rep); break; }
    }
    if (s.endsWith('石')) return s + '遺物石';
    return s + '遺物石';
  }

  function _inferTier(id, it, srcInfo, isExclusive) {
    let p = Number(it.p) || 0;
    let d = String(it.d || '');
    const isMythicText = /神話|吉爾塔斯|哈爾巴斯|冥皇|巴拉卡斯|安塔瑞斯|林德拜爾|法利昂|屠龍|死神|混沌|烈焰死亡騎士|巴風特/.test((it.n || '') + d);
    const hasBossLegend = !!(it && it.bossLegendPower);
    const isPureBossDrop = !!(srcInfo && srcInfo.hasBoss && !srcInfo.hasNormal);
    const isPureNormalDrop = !!(srcInfo && srcInfo.hasNormal && !srcInfo.hasBoss);

    // 💎 v4.58 統一以「來源怪物層級（BOSS／一般怪）＋ 怪物等級 ＋ 王魂傳奇」為唯一真相：
    //   1. 純 BOSS 掉落：具王魂傳奇(bossLegendPower) 或 maxBossLv >= 80 或神話關鍵字 → T4；其餘所有純 BOSS 保底 T3（絕不掉進 T1/T2 農圖池或布告欄）
    if (isPureBossDrop) {
      if (hasBossLegend || (srcInfo.maxBossLv || 0) >= 80 || isMythicText) return 4;
      return 3;
    }

    //   2. 純一般怪掉落：帶王魂傳奇（如毒鵺黑尾）或 3 顆一般怪專屬神話共鳴石歸為 T4；
    //      其餘嚴格依來源一般怪最高等級分階（lv >= 55 → T3；lv 35～54 → T2；lv < 35 → T1）
    if (isPureNormalDrop) {
      if (hasBossLegend || (isExclusive && isMythicText)) return 4;
      if ((srcInfo.maxNormalLv || 0) >= 55) return 3;
      if ((srcInfo.maxNormalLv || 0) >= 35) return 2;
      return 1;
    }

    //   3. 混合或無掉落表之特殊遺物（如活動／製作／專屬）
    if (hasBossLegend || isMythicText || /relic_echo_/.test(id)) return 4;
    if (p >= 200000 || (it.dmgS || 0) >= 22 || (it.ac || 0) >= 9 || (it.dmgBonus || 0) >= 12 || /拉斯塔巴德|底比斯|提卡爾|傲慢|日出|精靈王/.test((it.n || '') + d)) return 3;
    if (p >= 60000 || (it.dmgS || 0) >= 15 || (it.ac || 0) >= 5 || (it.dmgBonus || 0) >= 6) return 2;
    return 1;
  }

  function _inferRaceBonusByText(id, it, tier) {
    let txt = (it.n || '') + ' ' + (it.d || '') + ' ' + id;
    const pctByTier = [0, 18, 24, 30, 36];
    let pct = pctByTier[tier] || 20;
    const make = g => (RELIC_RACE_GROUPS[g] ? { group: g, label: RELIC_RACE_GROUPS[g].label, pct } : null);
    if (/神族|(^|[^墮])天使|安娜金|熾天使/.test(txt)) return make('divine');
    if (/不死(?!鳥)|殭屍|骷髏|史巴托|吸血鬼|巫妖|木乃伊|白骨|艾爾摩|墳墓守護者/.test(txt)) return make('undead');
    if (/惡魔|巴風特|巴列斯|思克巴|地獄犬|炎魔|混沌|魔神|魅魔|山羊惡魔|羊魔|眼魔|死神|墮天使/.test(txt)) return make('demon');
    if (/屠龍|安塔瑞斯|巴拉卡斯|法利昂|林德拜爾|飛龍|幼龍|火龍|水龍|風龍|地龍|龍鱗|龍角|龍牙/.test(txt)) return make('dragon');
    if (/拉斯塔巴德|闇精靈|黑暗妖精|暗殺軍王|魔獸軍王|法令軍王|冥法軍王|冥皇|長老．|巴陸德|拉曼斯|安迪斯|泰瑪斯|巴洛斯|巴塔斯|艾迪爾|琪娜蕾雅/.test(txt)) return make('darkelf');
    if (/底比斯|提卡爾|阿茲特|庫庫爾坎|奧西里斯|羽蛇神|阿努比斯|荷魯斯|斯芬克斯|人面獅身|聖甲蟲/.test(txt)) return make('temple');
    if (/牛鬼|鐮鼬|玉藻|九尾|殺生石|酒吞|河童|天狗|妖怪|日出|鬼武|大蛇|百目/.test(txt)) return make('yokai');
    if (/高崙|魔像|密密|活鎧甲|變形怪|史萊姆/.test(txt)) return make('construct');
    if (/精靈王|地靈|鬼火|(^|[^四])元素(?!抗)|火炎蛋|火炎靈魂|水精靈|火精靈|風精靈|地精靈|不死鳥/.test(txt)) return make('element');
    if (/蘑菇|安特|爆彈花/.test(txt)) return make('plant');
    if (/蜘蛛|巨蟻|螞蟻|毒蠍|蠍|蜈蚣|蟑螂|昆蟲|殺人蜂/.test(txt)) return make('insect');
    if (/狼人|妖魔|哥布林|巨人|歐吉|牛頭|歐姆|蜥蜴人|侏儒|鼠人|食人妖精|安普|雪怪|卡司特|喀瑪|哈維|梅杜莎|蛇女|牧神|暗黑火焰戰士/.test(txt)) return make('demihuman');
    if (/黑騎士|強盜|海賊|四色|黑長者|象牙塔長者|長老|士兵|馴獸師|黑法師|黑暗法師/.test(txt)) return make('human');
    if (/狼|虎|鯊|蟹|海星|哈士奇|杜賓|獨角獸|鱷魚|熊|野獸|龍龜|飛禽|格利芬|奇美拉|人魚|深海魚|狐|黑豹|蜥蜴/.test(txt)) return make('beast');
    return null;
  }

  function _inferRaceBonus(id, it, tier, srcInfo) {
    const pctByTier = [0, 18, 24, 30, 36];
    let pct = pctByTier[tier] || 20;
    const make = g => (g && RELIC_RACE_GROUPS[g] ? { group: g, label: RELIC_RACE_GROUPS[g].label, pct } : null);
    // 1. 人工覆寫表優先
    if (Object.prototype.hasOwnProperty.call(RS_STONE_RACE_OVERRIDE, id)) {
      return make(RS_STONE_RACE_OVERRIDE[id]);
    }
    // 2. 道具原生 it.raceBonus 優先（特攻目標不等於掉落者，避免被掉落來源覆蓋）
    const ownRace = it && it.raceBonus && it.raceBonus.race;
    if (ownRace) {
      const normOwn = (typeof normalizeRaceTagKey === 'function') ? normalizeRaceTagKey(ownRace) : null;
      if (normOwn && RELIC_RACE_GROUPS[normOwn]) return make(normOwn);
    }
    // 3. 文字主題判定（明確特攻詞「屠／特攻／剋制」直接採信，不因掉落怪覆寫）
    let textCandidate = _inferRaceBonusByText(id, it, tier);
    if (textCandidate && /屠|特攻|剋制/.test((it.n || '') + (it.d || ''))) {
      return textCandidate;
    }
    // 4. 僅為具備種族主題之石頭，以「真實掉落怪主種族標籤」對齊（票數相同時依字典序固定結果）
    if (!textCandidate) return null;
    if (srcInfo && srcInfo.dropTagCounts) {
      let entries = Object.entries(srcInfo.dropTagCounts).filter(([g]) => !!RELIC_RACE_GROUPS[g]);
      if (entries.length > 0) {
        entries.sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]));
        return make(entries[0][0]);
      }
    }
    return textCandidate;
  }

  function _inferEleBonus(id, it, tier) {
    const pctByTier = [0, 18, 24, 30, 36];
    let pct = pctByTier[tier] || 20;
    // 1. 優先讀取明確的 it.ele（防止文字關鍵字蓋掉武器本身屬性）
    if (it.ele === 'water') return { ele: 'fire',  label: '火屬性', pct };
    if (it.ele === 'fire')  return { ele: 'earth', label: '地屬性', pct };
    if (it.ele === 'wind')  return { ele: 'water', label: '水屬性', pct };
    if (it.ele === 'earth') return { ele: 'wind',  label: '風屬性', pct };
    // 2. 無明確 it.ele 時，才由名稱與說明推導剋制屬性（水剋火、火剋地、風剋水、地剋風）
    let txt = (it.n || '') + ' ' + (it.d || '');
    if (/寒冰|冰原|冰雪|極寒|海洋|水靈|水精靈|法利昂|海星|鯊魚/.test(txt)) return { ele: 'fire',  label: '火屬性', pct };
    if (/烈焰|熔岩|火焰|火炎|煉獄|巴拉卡斯|不死鳥|鳳凰|灼燒/.test(txt))   return { ele: 'earth', label: '地屬性', pct };
    if (/暴風|旋風|狂風|雷電|閃電|林德拜爾|風精靈|鐮鼬|風羽/.test(txt))   return { ele: 'water', label: '水屬性', pct };
    if (/大地|地裂|岩石|石化|安塔瑞斯|高崙|地精靈|沙漠/.test(txt))       return { ele: 'wind',  label: '風屬性', pct };
    return null;
  }

  function _inferBaseStatBonus(it, origType, origSlot, tier) {
    // 已有原六圍加成者不重複硬加
    if (it.str || it.dex || it.con || it.int || it.wis || it.cha) return null;
    const valByTier = [0, 2, 4, 4, 6];
    let val = valByTier[tier] || 2;
    if (origType === 'wpn') {
      if (it.isBow || it.ranged) return { key: 'dex', val };
      if (it.isWand || it.qigu || it.mdmg || it.extraMp) return { key: 'int', val };
      return { key: 'str', val };
    }
    if (origSlot === 'helm' || origSlot === 'amulet') return { key: 'int', val };
    if (origSlot === 'cloak' || origSlot === 'ear')   return { key: 'wis', val };
    if (origSlot === 'gloves') return { key: 'str', val };
    if (origSlot === 'ring') {
      if (it.mdmg || it.extraMp || /魔|法|歐林|滅魔/.test(it.n || '')) return { key: 'int', val };
      return { key: 'str', val };
    }
    if (origSlot === 'boots')  return { key: 'dex', val };
    if (origSlot === 'armor' || origSlot === 'shield' || origSlot === 'shin' || origSlot === 'tshirt' || origSlot === 'belt') return { key: 'con', val };
    return { key: 'con', val };
  }

  // 2. 掃描並轉型所有 374 件裝備型遺物
  const allEntries = Object.entries(DB.items);
  for (const [id, it] of allEntries) {
    if (!it || it.relic !== true) continue;
    if (!['wpn', 'arm', 'acc'].includes(it.type)) continue;
    if (it.isArrow) continue; // 保留 3 件無限箭筒
    if (it.slot === 'petarm' || it.slot === 'petwpn') continue; // 保留 2 件寵物專用遺物

    const origType = it.type;
    const origSlot = origType === 'wpn' ? 'wpn' : (it.slot || 'armor');
    const origName = it.n;
    const origDesc = it.d || '';

    // 保留原圖示檔案路徑，確保更名與改 type 後 100% 指向既有真實 PNG
    let origIcon = it.img || (typeof getIconUrl === 'function' ? getIconUrl(it) : null);
    if (!origIcon) {
      let folder = origType === 'wpn' ? 'weapons' : (origType === 'arm' ? 'armors' : 'accessories');
      origIcon = `assets/icons/${folder}/${origName}.png`;
    }

    // 複製原始道具屬性快照（供縮放引擎讀取）
    const origProps = {};
    for (const k of Object.keys(it)) {
      if (k === 'n' || k === 'd' || k === 'type' || k === 'img') continue;
      origProps[k] = it[k];
    }

    const srcInfo = dropSourceByItemId[id] || null;
    const exSpec = RELIC_EXCLUSIVE_SPECS[id] || null;
    const validTargets = exSpec ? exSpec.targets.filter(tid => DB.items[tid] && !DB.items[tid].relic) : null;
    const isExclusive = !!(validTargets && validTargets.length > 0);
    const tier = _inferTier(id, it, srcInfo, isExclusive);
    const normalExclusiveDrop = !!(srcInfo && srcInfo.hasNormal && !srcInfo.hasBoss && (isExclusive || !!(it && it.bossLegendPower)) && tier === 4);
    const stoneName = isExclusive ? exSpec.name : _stripEquipNoun(origName);
    const raceBonus = _inferRaceBonus(id, it, tier, srcInfo);
    const eleBonus = _inferEleBonus(id, it, tier);
    const baseStatBonus = _inferBaseStatBonus(it, origType, origSlot, tier);

    const meta = {
      id, origName, origType, origSlot, origDesc, origProps,
      stoneName, tier,
      normalExclusiveDrop,
      dropSource: srcInfo,
      slotLabel: RELIC_SLOT_LABELS[origSlot] || '裝備',
      exclusiveTargets: isExclusive ? validTargets : null,
      exclusiveNames: isExclusive ? validTargets.map(tid => DB.items[tid].n) : null,
      exclusiveMagic: !!(isExclusive && exSpec.magic),
      raceBonus, eleBonus, baseStatBonus
    };
    RELIC_STONE_META[id] = meta;
    RELIC_STONE_IDS.push(id);

    // 改寫 DB.items[id] 為遺物石形態
    it.img = origIcon;
    it.n = stoneName;
    it.type = 'relicstone';
    it.relicStone = true;
    it.relicOrigType = origType;
    it.relicOrigSlot = origSlot;
    it.noEnhance = true;
    it.noJunk = true;
  }

  // 3. 在奇岩村莊註冊 NPC【遺物工匠 · 歐林】
  if (DB.towns && DB.towns.town_giran && Array.isArray(DB.towns.town_giran.npcs)) {
    if (!DB.towns.town_giran.npcs.some(n => n && n.id === 'npc_relic_artisan')) {
      DB.towns.town_giran.npcs.push({
        id: 'npc_relic_artisan', n: '遺物工匠 · 歐林', title: '遺物鑲嵌與洗練',
        type: 'craft', spr: '1768'
      });
    }
  }
})();

// ----- 二、工具函式：流派標籤、符文之語、改造銘文、安全複製、掉落加權與孔數相容 -----
const RELIC_STONE_TAGS = {
  fire:   { label: '烈焰', icon: '🔥', color: '#fb923c', bg: 'rgba(234,88,12,0.22)', border: 'rgba(251,146,60,0.65)' },
  ice:    { label: '寒冰', icon: '❄️', color: '#38bdf8', bg: 'rgba(2,132,199,0.22)', border: 'rgba(56,189,248,0.65)' },
  wind:   { label: '雷風', icon: '⚡', color: '#4ade80', bg: 'rgba(22,163,74,0.22)', border: 'rgba(74,222,128,0.65)' },
  poison: { label: '劇毒', icon: '☠️', color: '#a3e635', bg: 'rgba(101,163,13,0.22)', border: 'rgba(163,230,53,0.65)' },
  blood:  { label: '嗜血', icon: '🩸', color: '#f43f5e', bg: 'rgba(225,29,72,0.22)', border: 'rgba(244,63,94,0.65)' },
  pierce: { label: '破甲', icon: '🗡️', color: '#f59e0b', bg: 'rgba(217,119,6,0.22)', border: 'rgba(245,158,11,0.65)' },
  combo:  { label: '連擊', icon: '⚔️', color: '#facc15', bg: 'rgba(202,138,4,0.22)', border: 'rgba(250,204,21,0.65)' },
  magic:  { label: '魔導', icon: '🔮', color: '#c084fc', bg: 'rgba(147,51,234,0.22)', border: 'rgba(192,132,252,0.65)' },
  guard:  { label: '守護', icon: '🛡️', color: '#60a5fa', bg: 'rgba(37,99,235,0.22)', border: 'rgba(96,165,250,0.65)' },
  summon: { label: '召喚', icon: '🐾', color: '#f472b6', bg: 'rgba(219,39,119,0.22)', border: 'rgba(244,114,182,0.65)' }
};

const RELIC_RUNEWORDS = [
  { id: 'rw_inferno_rot', name: '煉獄腐蝕', icon: '🌋', hostTypes: ['wpn'], reqTags: ['fire', 'poison'], color: '#fb923c',
    desc: '目標同時灼燒與中毒時，每次命中額外引爆無視防禦腐蝕傷（4% 目標當前 HP，上限 600+Lv×8）。' },
  { id: 'rw_thunder_chain', name: '雷鳴連閃', icon: '⚡', hostTypes: ['wpn'], reqTags: ['combo', 'wind'], color: '#4ade80',
    desc: '每累積 3 次命中／連擊／連射，自動釋放連鎖閃電彈射至多 3 名敵人造成風屬性魔傷。' },
  { id: 'rw_blood_pierce', name: '血刃穿心', icon: '🩸', hostTypes: ['wpn'], reqTags: ['pierce', 'blood'], color: '#f43f5e',
    desc: '攻擊硬皮敵人時，依實際突破硬皮量（×0.12%）與目標碎甲層數（每層 +2%×硬皮比例）轉為額外增傷（上限 +20%），且吸血效果 ×1.5。' },
  { id: 'rw_frost_storm', name: '極寒碎雷', icon: '❄️', hostTypes: ['wpn'], reqTags: ['ice', 'wind'], color: '#38bdf8',
    desc: '命中 18% 附加 4 秒寒霜緩速，且對緩速／冰凍／潮濕敵人全傷害 +25%。' },
  { id: 'rw_tri_element', name: '三元天災', icon: '☄️', hostTypes: ['wpn'], reqTags: ['magic', 'ice', 'wind'], color: '#c084fc',
    desc: '【3孔神話】傷害法術命中附加 6 秒元素易傷（+20% 魔傷），法術爆擊縮短攻擊技能冷卻 1 秒。' },
  { id: 'rw_hellfire_mage', name: '業火魔導', icon: '🔥', hostTypes: ['wpn'], reqTags: ['magic', 'fire'], color: '#f97316',
    desc: '傷害法術命中 35% 附加 6 秒烈焰灼燒，且對灼燒中敵人魔法傷害 +22%。' },
  { id: 'rw_blood_aegis', name: '血盾壁壘', icon: '🛡️', hostTypes: ['arm'], reqTags: ['guard', 'blood'], color: '#fb7185',
    desc: '治療與吸血溢出生命轉為獨立護盾（上限 25% 最大 HP），受擊優先吸收物理與魔法傷害。' },
  { id: 'rw_iron_thorns', name: '鐵壁反震', icon: '⚙️', hostTypes: ['arm'], reqTags: ['guard', 'pierce'], color: '#93c5fd',
    desc: '將自身負 AC 絕對值×0.8＋DR×1.5 轉為受擊固定反擊傷與重擊追加傷害。' },
  { id: 'rw_arcane_ward', name: '秘法聖盾', icon: '🔷', hostTypes: ['arm'], reqTags: ['guard', 'magic'], color: '#a78bfa',
    desc: 'MR +20、承受魔法傷害 -12%，受魔法攻擊時立即回復 3% 最大 MP。' },
  { id: 'rw_soul_dominion', name: '靈魂統御', icon: '👑', hostTypes: ['acc'], reqTags: ['summon', 'magic'], color: '#f472b6',
    desc: '主角 25% 爆擊率／爆傷共享給寵物與召喚物，寵物／召喚物硬皮穿透額外 +10，且全體傷害 +20%。' },
  { id: 'rw_plague_spread', name: '瘟疫擴散', icon: '☣️', hostTypes: ['wpn', 'arm', 'acc'], reqTags: ['poison', 'poison'], color: '#a3e635',
    desc: '敵人死亡時將其身上剩餘流血／中毒／灼燒 100% 傳染給另 1 名敵人，且所有 DoT 可觸發爆擊。' },
  { id: 'rw_swift_hunt', name: '迅捷狩獵', icon: '🏹', hostTypes: ['wpn', 'arm', 'acc'], reqTags: ['combo', 'pierce'], color: '#facc15',
    desc: '攻速 +12%，每累積 5 次普攻命中使下一擊主動破甲 +20、必定爆擊並施加 2 層碎甲（無視冷卻）。' }
];

// 📦 銘文改造（RELIC_STONE_MODS）、精魄融合（rsFuseStones）、混沌腐化（RELIC_CORRUPTIONS / rsCorruptStone）
//    已封存至「備忘錄/遺物石進階系統_銘文改造_精魄融合_混沌腐化.md」與「備忘錄/relic_advanced_code_backup.js」，待未來專屬終局地圖再接入。

function _rsInferStoneTags(id, op, origDesc, origType) {
  let tags = [];
  const add = t => { if (RELIC_STONE_TAGS[t] && !tags.includes(t)) tags.push(t); };
  let txt = `${id || ''} ${origDesc || ''} ${(op.bossLegendPower && op.bossLegendPower.name) || ''}`;
  if (op.ele === 'fire' || op.procBurn || op.fireNullify || op.fireballBurst || op.firePrisonMult || op.hardskinFireProc || op.procFireSkillRate || (op.onHitEleDmg && op.onHitEleDmg.ele === 'fire') || /火|炎|熔岩|烈焰|灼燒|巴拉卡斯|鳳凰/.test(txt)) add('fire');
  if (op.ele === 'water' || op.immFreeze || op.freezeResist || op.waterFreezeProc || op.freeChill || op.frozenBonusDmg || op.onHitWet || (op.onHitEleDmg && op.onHitEleDmg.ele === 'water') || /冰|寒|水|霜|法利昂|雪/.test(txt)) add('ice');
  if (op.ele === 'wind' || op.windSpellProcRate || op.windbladeProc || op.judgmentThunder || op.auraSkill || op.resWind >= 10 || /風|雷|電|閃電|林德拜爾|疾風|狂嘯/.test(txt)) add('wind');
  if (op.procPoison || op.procPoisonPct || op.immPoison || op.poisonMult || op.poisonHealMult || op.poisonedBonusDmg || op.dotCrit || op.auraDmg || /毒|蠍|蜘蛛|蛇|瘟疫|蝕|腐/.test(txt)) add('poison');
  if (op.vampPct || op.hpOnHit || op.killHealHp || op.procHealFlat || op.procHealSkill || op.onDmgHeal || op.statusHealHp || op.killTeamHealPct || /血|吸|癒|回復|再生|食屍鬼|吸血鬼/.test(txt)) add('blood');
  if (op.ignHardSkin || op.eff === 'pierce' || op.alsoPierce || op.pierceChance || op.hardSkinMult || op.hardWear || op.eff === 'crush' || op.traumaProc || op.weakExpose || /破|貫穿|硬皮|粉碎|重擊|屠龍|執行/.test(txt)) add('pierce');
  if (op.eff === 'combo' || op.comboRate || op.rapidfire || op.atkSpdPct >= 10 || op.meleeHaste || op.polyAtkSpdPct || op.equipHaste || op.dblStrikeRate || op.eff === 'cleave' || /雙擊|連射|速|切割|連斬|疾/.test(txt)) add('combo');
  if (op.mdmg || op.extraMp || op.int >= 2 || op.procSkill || op.procSkill2 || op.spellProc || op.procDualSkill || op.spellIgnoreMr || op.spellIgnoreMrPct || op.eff === 'magicburst' || op.eff === 'magicstrike' || op.qigu || op.isWand || /魔|法|杖|咒|冥想|星|智|光箭/.test(txt)) add('magic');
  if (op.dr >= 3 || op.ac >= 5 || op.block || op.mr >= 10 || op.thorns || op.dmgReflect || op.physDrGated || op.selfBuffProc || op.undeadImmune || op.playerHardSkin || op.crushDr || /盾|甲|護|堅壁|壁壘|減傷|聖結界/.test(txt)) add('guard');
  if (op.petDmgAll || op.petHitAll || op.petHpAll || op.petMdmgAll || op.petMpRAll || op.petSkillDmgMult || op.petReviveBuff || op.summonDmg || op.summonHit || op.summonMdmg || op.summonCtrl || op.allLures || op.partnerHit || op.necroBook || /寵|召喚|馴獸|夥伴|骷髏|死靈/.test(txt)) add('summon');
  if (!tags.length) {
    if (origType === 'wpn') add(op.ranged || op.isBow ? 'combo' : 'pierce');
    else if (origType === 'arm') add('guard');
    else add('magic');
  }
  return tags.slice(0, 2);
}

(function _rsPopulateAllStoneTags() {
  for (const id of RELIC_STONE_IDS) {
    let m = RELIC_STONE_META[id];
    if (m && !m.tags) m.tags = _rsInferStoneTags(id, m.origProps || {}, m.origDesc || '', m.origType);
  }
})();

// 💎 v4.57 遺物石 T1～T4 階級基礎掉落率（一般怪／一般 BOSS 獨立表；限定時間 BOSS 除外，由 js/05 處理）
//   - 一般怪：T1 0.10% / T2 0.06% / T3 0.03% / T4 0%（僅 3 顆一般怪專屬神話共鳴石走特殊類別 0.001%）
//   - 一般 BOSS（獨立表）：T1 3.50% / T2 2.50% / T3 1.80% / T4 1.20%
const RELIC_STONE_TIER_DROP_PCT = { 1: 0.10, 2: 0.06, 3: 0.03, 4: 0 };
const RELIC_STONE_NORMAL_EXCL_DROP_PCT = 0.001;
const RELIC_STONE_BOSS_TIER_DROP_PCT = { 1: 3.50, 2: 2.50, 3: 1.80, 4: 1.20 };
(function _rsNormalizeRelicStoneDrops() {
  if (typeof MOB_DROPS === 'undefined' || !MOB_DROPS) return;
  let bossNames = new Set(RELIC_MOB_BOSS_NAMES);
  if (typeof DB !== 'undefined' && DB.mobs) {
    for (const k in DB.mobs) {
      let m = DB.mobs[k];
      if (m && m.boss && m.n) bossNames.add(m.n);
    }
  }
  if (typeof DB !== 'undefined' && DB.maps) {
    for (const mk in DB.maps) {
      let mp = DB.maps[mk];
      if (!mp) continue;
      if (Array.isArray(mp.mobs)) {
        for (let m of mp.mobs) { if (m && m.boss && m.n) bossNames.add(m.n); }
      }
      if (mp.boss && mp.boss.n) bossNames.add(mp.boss.n);
      if (Array.isArray(mp.bosses)) {
        for (let b of mp.bosses) { if (b && b.n) bossNames.add(b.n); }
      }
    }
  }
  for (const mobName in MOB_DROPS) {
    let list = MOB_DROPS[mobName];
    if (!Array.isArray(list)) continue;
    let isBossMob = bossNames.has(mobName);
    for (let i = 0; i < list.length; i++) {
      let row = list[i];
      let meta = (Array.isArray(row) && row[0]) ? RELIC_STONE_META[row[0]] : null;
      if (meta) {
        let t = meta.tier || 1;
        if (isBossMob) {
          row[1] = RELIC_STONE_BOSS_TIER_DROP_PCT[t] || 1.20;
        } else if (meta.normalExclusiveDrop) {
          row[1] = RELIC_STONE_NORMAL_EXCL_DROP_PCT;
        } else if (t >= 4) {
          row[1] = 0;
        } else {
          row[1] = RELIC_STONE_TIER_DROP_PCT[t] || 0.10;
        }
      }
    }
  }
})();

function _rsCloneStoneForSocket(st) {
  if (!st) return null;
  let obj = {
    id: st.id,
    uid: st.uid,
    relicPowerPct: st.relicPowerPct || 10,
    relicRefines: st.relicRefines || 0,
    relicStar: st.relicStar || 0,
    lock: !!st.lock
  };
  if (st.relicSubKey) obj.relicSubKey = st.relicSubKey;
  if (Array.isArray(st.gw) && st.gw.length) obj.gw = st.gw.slice();
  return obj;
}

function rsGetStoneTags(stoneInstOrId) {
  if (stoneInstOrId && typeof stoneInstOrId === 'object' && stoneInstOrId._probeTag) {
    return [stoneInstOrId._probeTag];
  }
  let id = typeof stoneInstOrId === 'string' ? stoneInstOrId : (stoneInstOrId && stoneInstOrId.id);
  let meta = id && RELIC_STONE_META[id];
  return (meta && Array.isArray(meta.tags)) ? meta.tags.slice() : [];
}

function rsFormatTagBadgesHtml(stoneInstOrId) {
  // v4.43a 移除遺物工匠流派標籤顯示（目前無流派詞綴系統）
  return '';
}

// 評估單件裝備是否符合某組符文之語（支援重複標籤如 ['poison','poison'] 需由不同石頭各自提供）
function _rsStonesMatchReqTags(stoneList, reqTags) {
  if (!Array.isArray(stoneList) || !Array.isArray(reqTags) || stoneList.length < reqTags.length) return false;
  let tagSets = stoneList.map(st => rsGetStoneTags(st));
  // 簡單回溯配對：每個 reqTag 需分配給一顆不同的石頭
  function backtrack(reqIdx, usedMask) {
    if (reqIdx >= reqTags.length) return true;
    let need = reqTags[reqIdx];
    for (let i = 0; i < tagSets.length; i++) {
      if ((usedMask & (1 << i)) !== 0) continue;
      if (tagSets[i].includes(need)) {
        if (backtrack(reqIdx + 1, usedMask | (1 << i))) return true;
      }
    }
    return false;
  }
  return backtrack(0, 0);
}

// v4.23a 暫時移除遺物工匠符文配對／符文之語系統（待往後重新設計，保留 RELIC_RUNEWORDS 供未來參考）
const RS_RUNEWORDS_ENABLED = false;

function rsEvalHostRunewords(hostItem) {
  if (!RS_RUNEWORDS_ENABLED) return [];
  if (!hostItem || !hostItem.id || typeof DB === 'undefined' || !DB.items[hostItem.id]) return [];
  let hostDef = DB.items[hostItem.id];
  let stones = Array.isArray(hostItem.relicStones) ? hostItem.relicStones.filter(s => s && RELIC_STONE_META[s.id]) : [];
  if (stones.length < 2) return [];
  let matched = [];
  for (const rw of RELIC_RUNEWORDS) {
    if (!rw.hostTypes.includes(hostDef.type)) continue;
    if (_rsStonesMatchReqTags(stones, rw.reqTags)) matched.push(rw);
  }
  return matched;
}

function rsPreviewNearRunewords(hostItem, candidateStone, replaceIdx = -1) {
  if (!RS_RUNEWORDS_ENABLED) return { activated: [], newlyActivated: [], near: [] };
  if (!hostItem || !hostItem.id || typeof DB === 'undefined' || !DB.items[hostItem.id]) return { activated: [], near: [] };
  let hostDef = DB.items[hostItem.id];
  let cur = Array.isArray(hostItem.relicStones) ? hostItem.relicStones.filter(s => s && RELIC_STONE_META[s.id]) : [];
  let beforeIds = new Set(rsEvalHostRunewords(hostItem).map(r => r.id));
  let next = cur.slice();
  if (candidateStone) {
    if (replaceIdx >= 0 && replaceIdx < next.length) next[replaceIdx] = candidateStone;
    else next.push(candidateStone);
  }
  let afterRws = rsEvalHostRunewords({ ...hostItem, relicStones: next });
  let newlyActivated = afterRws.filter(r => !beforeIds.has(r.id));
  let maxSlots = rsGetMaxSockets(hostItem);
  let near = [];
  if (next.length < maxSlots) {
    for (const rw of RELIC_RUNEWORDS) {
      if (!rw.hostTypes.includes(hostDef.type)) continue;
      if (afterRws.some(r => r.id === rw.id)) continue;
      if (rw.reqTags.length > maxSlots) continue;
      // 檢查差 1 個標籤即可啟動
      for (const candTag in RELIC_STONE_TAGS) {
        if (_rsStonesMatchReqTags([...next, { id: '__probe__', _probeTag: candTag }], rw.reqTags)) {
          near.push({ rw, missingTag: candTag });
          break;
        }
      }
    }
  }
  return { activated: afterRws, newlyActivated, near: near.slice(0, 3) };
}

// 收集全身已裝備之唯一項目（遺物石ID／已啟動符文之語）
const _RS_EQ_SLOT_LABELS = {
  wpn: '主手武器', offwpn: '副手武器', helm: '頭盔', armor: '盔甲', shin: '脛甲',
  shield: '副手／盾牌', cloak: '斗篷', tshirt: '內衣', gloves: '手套', boots: '鞋子',
  ring1: '戒指 1', ring2: '戒指 2', ring3: '戒指 3', ring4: '戒指 4',
  amulet: '項鍊', ear1: '耳環 1', ear2: '耳環 2', belt: '腰帶', eye: '魔眼', totem: '圖騰', doll: '魔法娃娃'
};

// 掃描已裝備遺物石之同名衝突表（與 rsApplyAllSocketedStones 排序邏輯完全一致：高 % 生效、低 % 標記為「同名衝突・未生效」）
function rsGetEquippedConflictMap(actor = null) {
  let ent = actor || (typeof player !== 'undefined' ? player : null);
  let activeByStoneId = new Map();
  let inactiveSlots = new Map();
  if (!ent || !ent.eq) return { activeByStoneId, inactiveSlots };

  let flat = [];
  for (let k in ent.eq) {
    let h = ent.eq[k];
    if (!h || !Array.isArray(h.relicStones) || !h.relicStones.length) continue;
    let mult = (k === 'offwpn') ? 0.5 : 1.0;
    let hostName = (typeof DB !== 'undefined' && DB.items && DB.items[h.id]) ? DB.items[h.id].n : h.id;
    let slotLabel = _RS_EQ_SLOT_LABELS[k] || k;
    h.relicStones.forEach((st, idx) => {
      if (!st || !RELIC_STONE_META[st.id]) return;
      flat.push({
        slot: k, slotLabel, host: h, hostUid: h.uid || k, hostName,
        stone: st, slotIdx: idx, mult,
        effPct: rsEffectivePowerPct(st),
        score: rsEffectivePowerPct(st) * mult
      });
    });
  }
  flat.sort((a, b) => b.score - a.score);

  for (const row of flat) {
    let sid = row.stone.id;
    if (!activeByStoneId.has(sid)) {
      activeByStoneId.set(sid, {
        slot: row.slot, slotLabel: row.slotLabel,
        hostUid: row.hostUid, hostName: row.hostName,
        stoneUid: row.stone.uid, effPct: row.effPct
      });
    } else {
      let win = activeByStoneId.get(sid);
      let meta = RELIC_STONE_META[sid];
      inactiveSlots.set(`${row.hostUid}:${row.slotIdx}`, {
        stoneId: sid,
        stoneName: meta ? meta.stoneName : sid,
        effPct: row.effPct,
        conflictSlotLabel: win.slotLabel,
        conflictHostName: win.hostName,
        conflictEffPct: win.effPct
      });
    }
  }
  return { activeByStoneId, inactiveSlots };
}

// 換裝穿戴前檢查：若目標裝備上的遺物石與身上其他部位同名衝突，回傳阻擋清單（選項 A：嚴格阻止重複穿戴）
// excludeSlots 可為單一部位字串、陣列或 Set（包含本次換裝會自動卸下的互斥部位，如雙手武↔盾牌、副手武↔盾牌）
function rsCheckEquipDuplicateStones(candidateItem, excludeSlots, actor = null) {
  let ent = actor || (typeof player !== 'undefined' ? player : null);
  if (!ent || !ent.eq || !candidateItem || !Array.isArray(candidateItem.relicStones) || !candidateItem.relicStones.length) {
    return { ok: true, conflicts: [] };
  }
  let excludeSet = new Set(
    excludeSlots instanceof Set ? excludeSlots
    : Array.isArray(excludeSlots) ? excludeSlots
    : (excludeSlots ? [excludeSlots] : [])
  );
  let otherByStoneId = new Map();
  for (let k in ent.eq) {
    if (excludeSet.has(k)) continue;
    let h = ent.eq[k];
    if (!h || !Array.isArray(h.relicStones)) continue;
    if (candidateItem.uid && h.uid === candidateItem.uid) continue;
    let hostName = (typeof DB !== 'undefined' && DB.items && DB.items[h.id]) ? DB.items[h.id].n : h.id;
    let slotLabel = _RS_EQ_SLOT_LABELS[k] || k;
    for (const st of h.relicStones) {
      if (!st || !RELIC_STONE_META[st.id]) continue;
      let eff = rsEffectivePowerPct(st);
      let prev = otherByStoneId.get(st.id);
      if (!prev || eff > prev.effPct) {
        otherByStoneId.set(st.id, { slot: k, slotLabel, hostName, effPct: eff });
      }
    }
  }
  let conflicts = [];
  let seenInCand = new Set();
  for (const st of candidateItem.relicStones) {
    if (!st || !RELIC_STONE_META[st.id]) continue;
    let meta = RELIC_STONE_META[st.id];
    let eff = rsEffectivePowerPct(st);
    if (seenInCand.has(st.id)) {
      conflicts.push({
        stoneId: st.id, stoneName: meta.stoneName, effPct: eff,
        otherSlotLabel: '同一裝備', otherHostName: (DB.items[candidateItem.id] && DB.items[candidateItem.id].n) || candidateItem.id,
        otherEffPct: eff
      });
      continue;
    }
    seenInCand.add(st.id);
    if (otherByStoneId.has(st.id)) {
      let o = otherByStoneId.get(st.id);
      conflicts.push({
        stoneId: st.id, stoneName: meta.stoneName, effPct: eff,
        otherSlotLabel: o.slotLabel, otherHostName: o.hostName, otherEffPct: o.effPct
      });
    }
  }
  return { ok: conflicts.length === 0, conflicts };
}

// 傳入 excludeHost 與 excludeIdx 時，會略過正要被替換的那單一孔位
function _rsCollectEquippedUniques(excludeHost = null, excludeIdx = -1, actor = null) {
  let ent = actor || (typeof player !== 'undefined' ? player : null);
  let res = {
    stoneIds: new Set(),
    stoneOwners: new Map(),
    otherRunewordIds: new Set()
  };
  const scanHost = (h, isTargetHost, slotKey) => {
    if (!h || !Array.isArray(h.relicStones)) return;
    let hName = (typeof DB !== 'undefined' && DB.items && DB.items[h.id]) ? DB.items[h.id].n : (h.id || '');
    let sLbl = slotKey ? (_RS_EQ_SLOT_LABELS[slotKey] || slotKey) : '此裝備';
    h.relicStones.forEach((st, idx) => {
      if (!st || !RELIC_STONE_META[st.id]) return;
      if (isTargetHost && idx === excludeIdx) return;
      res.stoneIds.add(st.id);
      if (!res.stoneOwners.has(st.id)) {
        res.stoneOwners.set(st.id, { isSameHost: isTargetHost, slotLabel: sLbl, hostName: hName, effPct: rsEffectivePowerPct(st) });
      }
    });
    if (!isTargetHost) {
      let rws = rsEvalHostRunewords(h);
      for (const rw of rws) res.otherRunewordIds.add(rw.id);
    }
  };
  let seenExcludeHost = false;
  if (ent && ent.eq) {
    for (let k in ent.eq) {
      let h = ent.eq[k];
      if (!h) continue;
      let isTarget = !!(excludeHost && (h === excludeHost || (h.uid && excludeHost.uid && h.uid === excludeHost.uid)));
      if (isTarget) seenExcludeHost = true;
      scanHost(h, isTarget, k);
    }
  }
  if (excludeHost && !seenExcludeHost) {
    scanHost(excludeHost, true, null);
  }
  return res;
}

// 模組四 B：遺物石配置方案（3 組一鍵無損切換，儲存自動上鎖保護，替換一律經共用倉庫流轉）
function _rsEnsurePresets() {
  if (typeof player === 'undefined' || !player) return [];
  if (!Array.isArray(player.rsPresets)) player.rsPresets = [null, null, null];
  while (player.rsPresets.length < 3) player.rsPresets.push(null);
  return player.rsPresets;
}

function rsIsUidInSavedPresets(stoneUid) {
  if (!stoneUid || typeof player === 'undefined' || !player || !Array.isArray(player.rsPresets)) return false;
  let target = String(stoneUid);
  for (const pr of player.rsPresets) {
    if (!pr || !Array.isArray(pr.entries)) continue;
    for (const ent of pr.entries) {
      if (!ent || !Array.isArray(ent.stones)) continue;
      if (ent.stones.some(s => s && String(s.uid) === target)) return true;
    }
  }
  return false;
}

function rsGetPresetWhReserveInfo(extraSlots = 0) {
  let maxLimit = (typeof WH_MAX !== 'undefined' && WH_MAX > 0) ? WH_MAX : 5000;
  let presets = _rsEnsurePresets();
  let maxPresetStones = Math.max(0, extraSlots || 0, ...presets.map(p => (p && p.stoneCount) ? p.stoneCount : 0));
  let whOk = true, used = 0;
  try {
    if (typeof loadWarehouse === 'function') {
      let w = loadWarehouse();
      whOk = (typeof _whLoadOk === 'undefined' || _whLoadOk);
      if (whOk && w && Array.isArray(w.items)) used = w.items.length;
    }
  } catch (e) { whOk = false; }
  let free = Math.max(0, maxLimit - used);
  return { ok: whOk && (used + maxPresetStones <= maxLimit), whOk, used, maxLimit, free, needReserve: maxPresetStones };
}

function rsInspectPresetStatus(preset) {
  if (!preset || !Array.isArray(preset.entries)) {
    return { valid: false, status: 'empty', total: 0, readyCount: 0, unlockedCount: 0, missingCount: 0, inWhCount: 0, inEqCount: 0, inBagCount: 0, slotDetails: [] };
  }
  let locMap = new Map();
  if (typeof player !== 'undefined' && player && player.eq) {
    for (let sl in player.eq) {
      let host = player.eq[sl];
      if (!host || !Array.isArray(host.relicStones)) continue;
      host.relicStones.forEach(s => { if (s && s.uid) locMap.set(String(s.uid), { where: 'eq', stone: s }); });
    }
  }
  try {
    if (typeof loadWarehouse === 'function') {
      let w = loadWarehouse();
      let whOk = (typeof _whLoadOk === 'undefined' || _whLoadOk);
      if (whOk && w && Array.isArray(w.items)) {
        w.items.forEach(s => { if (s && s.uid && isRelicStoneItem(s)) locMap.set(String(s.uid), { where: 'wh', stone: s }); });
      }
    }
  } catch (e) {}
  if (typeof player !== 'undefined' && player && Array.isArray(player.inv)) {
    player.inv.forEach(s => { if (s && s.uid && isRelicStoneItem(s)) locMap.set(String(s.uid), { where: 'bag', stone: s }); });
  }
  let total = 0, readyCount = 0, unlockedCount = 0, missingCount = 0, inWhCount = 0, inEqCount = 0, inBagCount = 0;
  let slotDetails = [];
  for (const ent of preset.entries) {
    for (const sRef of (ent.stones || [])) {
      total++;
      let found = sRef && sRef.uid ? locMap.get(String(sRef.uid)) : null;
      if (!found) {
        missingCount++;
        slotDetails.push({ eqSlot: ent.eqSlot, hostUid: ent.hostUid, hostId: ent.hostId, ref: sRef, state: 'missing', where: null, stone: null });
      } else if (!found.stone.lock) {
        unlockedCount++;
        slotDetails.push({ eqSlot: ent.eqSlot, hostUid: ent.hostUid, hostId: ent.hostId, ref: sRef, state: 'unlocked', where: found.where, stone: found.stone });
      } else {
        readyCount++;
        if (found.where === 'wh') inWhCount++;
        else if (found.where === 'eq') inEqCount++;
        else inBagCount++;
        slotDetails.push({ eqSlot: ent.eqSlot, hostUid: ent.hostUid, hostId: ent.hostId, ref: sRef, state: 'ready', where: found.where, stone: found.stone });
      }
    }
  }
  let valid = (unlockedCount === 0 && missingCount === 0 && total > 0);
  let status = unlockedCount > 0 ? 'invalid_unlocked' : (missingCount > 0 ? 'invalid_missing' : (total > 0 ? 'ready' : 'empty'));
  return { valid, status, total, readyCount, unlockedCount, missingCount, inWhCount, inEqCount, inBagCount, slotDetails };
}

function _rsCleanupOrphanPresetLocks(oldPreset) {
  if (!oldPreset || !Array.isArray(oldPreset.entries)) return;
  let oldUids = new Set();
  oldPreset.entries.forEach(ent => (ent.stones || []).forEach(s => { if (s && s.uid) oldUids.add(String(s.uid)); }));
  if (!oldUids.size) return;
  const clearIfOrphan = (st) => {
    if (st && st.uid && st._rsPresetLock && oldUids.has(String(st.uid)) && !rsIsUidInSavedPresets(st.uid)) {
      delete st._rsPresetLock;
      if (st._rsPresetAutoLock) { st.lock = false; delete st._rsPresetAutoLock; }
    }
  };
  if (typeof player !== 'undefined' && player) {
    if (player.eq) {
      for (let sl in player.eq) {
        let h = player.eq[sl];
        if (h && Array.isArray(h.relicStones)) h.relicStones.forEach(clearIfOrphan);
      }
    }
    if (Array.isArray(player.inv)) player.inv.forEach(clearIfOrphan);
  }
  try {
    if (typeof loadWarehouse === 'function' && typeof saveWarehouse === 'function') {
      let w = loadWarehouse();
      if ((typeof _whLoadOk === 'undefined' || _whLoadOk) && w && Array.isArray(w.items)) {
        let changed = false;
        w.items.forEach(st => {
          if (st && st.uid && st._rsPresetLock && oldUids.has(String(st.uid)) && !rsIsUidInSavedPresets(st.uid)) {
            delete st._rsPresetLock;
            if (st._rsPresetAutoLock) { st.lock = false; delete st._rsPresetAutoLock; }
            changed = true;
          }
        });
        if (changed) saveWarehouse(w);
      }
    }
  } catch (e) {}
}

function rsSavePreset(slotIdx, customName) {
  let idx = Math.max(0, Math.min(2, parseInt(slotIdx, 10) || 0));
  let presets = _rsEnsurePresets();
  let prevPreset = presets[idx];
  let entries = [];
  let stoneRefsToLock = [];
  let stoneCount = 0;
  if (player.eq) {
    for (let sl in player.eq) {
      let host = player.eq[sl];
      if (!host || !Array.isArray(host.relicStones) || !host.relicStones.length) continue;
      let stones = host.relicStones.filter(s => s && RELIC_STONE_META[s.id]).map(s => {
        stoneRefsToLock.push(s);
        return {
          uid: s.uid,
          id: s.id,
          name: RELIC_STONE_META[s.id].stoneName,
          tier: RELIC_STONE_META[s.id].tier || 1,
          pct: rsEffectivePowerPct(s)
        };
      });
      if (stones.length) {
        entries.push({ eqSlot: sl, hostUid: host.uid, hostId: host.id, stones });
        stoneCount += stones.length;
      }
    }
  }
  if (!stoneCount) return { ok: false, reason: '目前身上已穿戴裝備尚未鑲嵌任何遺物石，無可儲存配置' };
  let whRes = rsGetPresetWhReserveInfo(stoneCount);
  if (!whRes.whOk) return { ok: false, reason: '共用倉庫讀取失敗，無法保存方案' };
  if (!whRes.ok) return { ok: false, reason: `⚠️ 共用倉庫超過預留空間（目前 ${whRes.used}/${whRes.maxLimit} 格，本方案需預留 ${whRes.needReserve} 格），無法保存方案！請先清理倉庫。` };

  stoneRefsToLock.forEach(s => { if (!s.lock) s._rsPresetAutoLock = true; s.lock = true; s._rsPresetLock = true; });
  let name = (customName && String(customName).trim()) || (presets[idx] && presets[idx].name) || `配置方案 ${idx + 1}`;
  presets[idx] = { name, savedAt: Date.now(), stoneCount, entries };
  if (prevPreset) _rsCleanupOrphanPresetLocks(prevPreset);
  if (typeof renderTabs === 'function') renderTabs(true);
  if (typeof saveGame === 'function') saveGame();
  if (typeof logSys === 'function') logSys(`<span class="text-cyan-300 font-bold">📋【遺物方案】</span>已儲存「${name}」（共 ${stoneCount} 顆遺物石，已自動上鎖保護 🔒；若手動解鎖將判定保存失效）。`);
  return { ok: true, preset: presets[idx] };
}

function rsClearPreset(slotIdx) {
  let idx = Math.max(0, Math.min(2, parseInt(slotIdx, 10) || 0));
  let presets = _rsEnsurePresets();
  let prevPreset = presets[idx];
  presets[idx] = null;
  if (prevPreset) _rsCleanupOrphanPresetLocks(prevPreset);
  if (typeof saveGame === 'function') saveGame();
  return { ok: true };
}

function rsLoadPreset(slotIdx) {
  let idx = Math.max(0, Math.min(2, parseInt(slotIdx, 10) || 0));
  let presets = _rsEnsurePresets();
  let preset = presets[idx];
  if (!preset || !Array.isArray(preset.entries)) return { ok: false, reason: '此方案欄位尚未儲存配置' };
  let stInfo = rsInspectPresetStatus(preset);
  if (!stInfo.valid) {
    return { ok: false, reason: `⚠️ 此方案保存已失效（${stInfo.unlockedCount} 顆已解鎖、${stInfo.missingCount} 顆遺失），請重新上鎖並重新儲存方案！` };
  }
  if (typeof mapState !== 'undefined' && mapState && mapState.current && !String(mapState.current).startsWith('town_')) {
    return { ok: false, reason: '離開安全區後無法切換遺物配置方案' };
  }
  if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') {
    return { ok: false, reason: '共用倉庫模組未就緒，無法切換方案' };
  }
  if ((typeof _itemTransaction === 'undefined' || !_itemTransaction) && typeof runItemTransaction !== 'function') {
    return { ok: false, reason: '交易保護模組未就緒，為防遺失已取消切換' };
  }
  let _exec = () => {
    let wh = loadWarehouse();
    if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) {
      return { ok: false, reason: '共用倉庫讀取失敗，切換已取消' };
    }
    let maxLimit = (typeof WH_MAX !== 'undefined' && WH_MAX > 0) ? WH_MAX : 5000;
    let targetUids = new Set();
    preset.entries.forEach(ent => (ent.stones || []).forEach(s => { if (s && s.uid) targetUids.add(String(s.uid)); }));

    // P1-2: 先解析全部目標裝備（欄位 fallback 須吻合 hostId 且不重複解析同一件裝備）
    let resolvedEntries = [];
    let usedHosts = new Set();
    for (const ent of preset.entries) {
      let host = null;
      if (player.eq) {
        for (let sl in player.eq) {
          if (player.eq[sl] && player.eq[sl].uid === ent.hostUid) { host = player.eq[sl]; break; }
        }
        if (!host && ent.eqSlot && player.eq[ent.eqSlot] && (!ent.hostId || player.eq[ent.eqSlot].id === ent.hostId)) {
          host = player.eq[ent.eqSlot];
        }
      }
      if (!host || usedHosts.has(host)) {
        return { ok: false, reason: `找不到方案目標裝備（${ent.eqSlot || ent.hostId}），請先穿回對應裝備再套用！` };
      }
      usedHosts.add(host);
      resolvedEntries.push({ ent, host });
    }

    // 1. 盤點目前身上所有遺物石（不在新方案內者須退入共用倉庫）
    let currentEqStones = [];
    let toWhList = [];
    let reusedMap = new Map();
    if (player.eq) {
      for (let sl in player.eq) {
        let host = player.eq[sl];
        if (!host || !Array.isArray(host.relicStones) || !host.relicStones.length) continue;
        for (const st of host.relicStones) {
          if (!st || !RELIC_STONE_META[st.id]) continue;
          currentEqStones.push(st);
          if (st.uid && targetUids.has(String(st.uid))) reusedMap.set(String(st.uid), _rsCloneStoneForSocket(st));
          else toWhList.push(_rsCloneStoneForSocket(st));
        }
      }
    }
    // P1-3: 只有 cnt <= 1 的倉庫項目才真正會釋出格位
    let whRemoveCount = 0;
    (wh.items || []).forEach(i => { if (i && i.uid && targetUids.has(String(i.uid)) && !reusedMap.has(String(i.uid)) && Math.max(1, Math.floor(i.cnt || 1)) <= 1) whRemoveCount++; });
    if (wh.items.length + toWhList.length - whRemoveCount > maxLimit) {
      return { ok: false, reason: `⚠️ 共用倉庫空間不足（目前 ${wh.items.length}/${maxLimit} 格，本次需存入 ${toWhList.length} 顆），無法切換方案！` };
    }

    // 2. 清空身上孔位（P1-4: 保留 META 不認得的未知石）並將非保留石存入共用倉庫
    if (player.eq) {
      for (let sl in player.eq) {
        let host = player.eq[sl];
        if (host && Array.isArray(host.relicStones)) host.relicStones = host.relicStones.filter(s => s && !RELIC_STONE_META[s.id]);
      }
    }
    for (const ret of toWhList) {
      ret.cnt = 1;
      wh.items.push(ret);
    }

    // 3. 依方案從「保留池／共用倉庫／背包」取石鑲嵌回目標裝備（P1-1: 堆疊拆分時給剩餘堆疊新 uid）
    let applied = 0, missing = 0, blocked = 0;
    for (const { ent, host } of resolvedEntries) {
      for (const sRef of (ent.stones || [])) {
        let key = String(sRef.uid);
        let stoneObj = null;
        if (reusedMap.has(key)) {
          stoneObj = reusedMap.get(key);
          reusedMap.delete(key);
        } else {
          let wIdx = (wh.items || []).findIndex(i => i && String(i.uid) === key);
          if (wIdx >= 0) {
            stoneObj = _rsCloneStoneForSocket(wh.items[wIdx]);
            let av = Math.max(1, Math.floor(wh.items[wIdx].cnt || 1));
            if (av <= 1) wh.items.splice(wIdx, 1);
            else {
              wh.items[wIdx].cnt = av - 1;
              wh.items[wIdx].uid = (typeof uid === 'function' ? uid() : ('rs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)));
              delete wh.items[wIdx]._rsPresetLock;
            }
          } else {
            let bIdx = (player.inv || []).findIndex(i => i && String(i.uid) === key);
            if (bIdx >= 0) {
              stoneObj = _rsCloneStoneForSocket(player.inv[bIdx]);
              if ((player.inv[bIdx].cnt || 1) > 1) {
                player.inv[bIdx].uid = (typeof uid === 'function' ? uid() : ('rs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)));
                delete player.inv[bIdx]._rsPresetLock;
              }
              rsConsumeOneStoneAt(bIdx);
            }
          }
        }
        if (!stoneObj) { missing++; continue; }
        stoneObj.lock = true;
        stoneObj._rsPresetLock = true;
        let chk = rsCanSocketStone(host, stoneObj, -1);
        if (!chk.ok) {
          stoneObj.cnt = 1;
          wh.items.push(stoneObj);
          blocked++;
          continue;
        }
        if (!Array.isArray(host.relicStones)) host.relicStones = [];
        host.relicStones.push(stoneObj);
        applied++;
      }
    }
    // 若尚有未消耗的 reusedMap 石頭，一併退回共用倉庫防遺失
    reusedMap.forEach(leftSt => { leftSt.cnt = 1; wh.items.push(leftSt); });
    if (wh.items.length > maxLimit) {
      if (typeof _itemTransaction !== 'undefined' && _itemTransaction && typeof _itemTransactionAbort === 'function') {
        _itemTransactionAbort('共用倉庫空間不足');
      }
      return { ok: false, reason: `⚠️ 共用倉庫空間不足（超過上限 ${maxLimit} 格），已取消方案切換！` };
    }

    if (!saveWarehouse(wh)) {
      if (typeof _itemTransaction !== 'undefined' && _itemTransaction && typeof _itemTransactionAbort === 'function') {
        _itemTransactionAbort('共用倉庫寫入失敗');
      }
      return { ok: false, reason: '共用倉庫寫入失敗，已取消方案切換' };
    }
    if (typeof calcStats === 'function') calcStats();
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    if (typeof saveGame === 'function') saveGame();
    if (typeof logSys === 'function') {
      logSys(`<span class="text-emerald-300 font-bold">⚡【遺物方案】</span>已透過共用倉庫無損套用「${preset.name}」：鑲嵌 ${applied} 顆、退入倉庫 ${toWhList.length} 顆${missing > 0 ? `、缺少 ${missing} 顆` : ''}${blocked > 0 ? `、略過衝突 ${blocked} 顆` : ''}！`);
    }
    return { ok: true, applied, movedToWh: toWhList.length, missing, blocked };
  };
  if (typeof _itemTransaction !== 'undefined' && !_itemTransaction && typeof runItemTransaction === 'function') {
    return runItemTransaction('遺物方案切換', _exec);
  }
  return _exec();
}

function rsBatchDismantleSelected(uids) {
  let idSet = new Set(Array.from(uids || []).map(String));
  if (!idSet.size) return { ok: false, reason: '尚未勾選任何遺物石' };
  let _exec = () => {
    let count = 0, totalShards = 0, skippedLock = 0, skippedPreset = 0;
    for (let i = player.inv.length - 1; i >= 0; i--) {
      let it = player.inv[i];
      if (!it || !isRelicStoneItem(it) || !idSet.has(String(it.uid))) continue;
      if (it.lock) { skippedLock++; continue; }
      if (rsIsUidInSavedPresets(it.uid)) { skippedPreset++; continue; }
      let stackCnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
      totalShards += rsShardYieldForStone(it) * stackCnt;
      player.inv.splice(i, 1);
      count += stackCnt;
    }
    if (count > 0) {
      gainItem(RELIC_SHARD_ID, totalShards, true, true);
      if (typeof renderTabs === 'function') renderTabs(true);
      if (typeof updateUI === 'function') updateUI();
      if (typeof saveGame === 'function') saveGame();
      if (typeof logSys === 'function') logSys(`<span class="text-cyan-300 font-bold">♻️ 批次分解完成：</span>分解 <b>${count}</b> 顆遺物石，獲得 <b>遺物碎片 ×${totalShards}</b>！`);
      return { ok: true, count, shards: totalShards, skippedLock, skippedPreset };
    }
    return { ok: false, reason: skippedLock || skippedPreset ? '勾選項目皆處於上鎖或方案保護中' : '找不到可分解的遺物石' };
  };
  if (typeof _itemTransaction !== 'undefined' && !_itemTransaction && typeof runItemTransaction === 'function') {
    return runItemTransaction('遺物石批次分解', _exec);
  }
  return _exec();
}

function isRelicStoneId(id) {
  return !!(id && RELIC_STONE_META[id]);
}
function isRelicStoneItem(it) {
  return !!(it && it.id && RELIC_STONE_META[it.id]);
}

// 💎 v4.57 各階遺物石效能保底（上限維持 50% 不變，不影響 36-relic-breakthrough.js 的 >= 50 覺醒門檻）
const RELIC_TIER_MIN_POWER_PCT = { 1: 10, 2: 18, 3: 26, 4: 35 };
// 🛡️ v4.62.0 硬皮 2.0 各階遺物石破硬皮點數表（T1:4~10 / T2:6~14 / T3:8~20 / T4:12~26，T4 Lv50 專屬昇華另 +6 限一次）
const RELIC_HARDSKIN_PEN_RANGE = { 1: [4, 10], 2: [6, 14], 3: [8, 20], 4: [12, 26] };
const RELIC_HARDSKIN_TIER_MULT = { 1: 0.30, 2: 0.50, 3: 0.80, 4: 1.00 };
// 🔮 v4.62.0 各階遺物石破魔抗分階倍率（對齊主動法術 56% 上限）
const RELIC_SPELL_MR_TIER_MULT = { 1: 0.20, 2: 0.30, 3: 0.45, 4: 0.60 };

function rsMinPowerPctForTier(tier) {
  let t = Math.max(1, Math.min(4, Math.floor(Number(tier) || 1)));
  return RELIC_TIER_MIN_POWER_PCT[t] || 10;
}

// 🍀 v4.57 T1／T2 專屬啟靈詞綴（13 種精選：掉落 0 額外佔格 → 鑲嵌時自動免費啟靈，歐林可 3 選 1 重洗）
const RELIC_T12_SUB_AFFIXES = {
  exp:       { key: 'exp',       name: '歷練增幅', cat: '農圖', t1: 4,  t2: 7,  cap: 35, unit: '%',   label: '狩獵經驗' },
  gold:      { key: 'gold',      name: '財富掠奪', cat: '農圖', t1: 6,  t2: 12, cap: 60, unit: '%',   label: '金幣掉落' },
  drop:      { key: 'drop',      name: '尋寶直覺', cat: '農圖', t1: 2,  t2: 4,  cap: 20, unit: '%',   label: '掉寶率' },
  movespd:   { key: 'movespd',   name: '疾風步伐', cat: '農圖', t1: 4,  t2: 8,  cap: 40, unit: '%',   label: '移動速度' },
  potion:    { key: 'potion',    name: '藥劑親和', cat: '續航', t1: 6,  t2: 12, cap: 60, unit: '%',   label: '藥水回復' },
  kill_hp:   { key: 'kill_hp',   name: '戰意回湧', cat: '續航', t1: 25, t2: 50, cap: 0,  unit: ' HP', label: '擊殺回血' },
  kill_mp:   { key: 'kill_mp',   name: '靈力汲取', cat: '續航', t1: 6,  t2: 12, cap: 0,  unit: ' MP', label: '擊殺回魔' },
  resist:    { key: 'resist',    name: '異常韌性', cat: '續航', t1: 3,  t2: 6,  cap: 30, unit: '%',   label: '全異常抗性' },
  atkspd:    { key: 'atkspd',    name: '連擊律動', cat: '進攻', t1: 2,  t2: 4,  cap: 0,  unit: '%',   label: '攻擊速度' },
  hit_all:   { key: 'hit_all',   name: '精準鎖定', cat: '進攻', t1: 2,  t2: 4,  cap: 0,  unit: '',    label: '全命中' },
  dmg_all:   { key: 'dmg_all',   name: '破敵鋒芒', cat: '進攻', t1: 2,  t2: 4,  cap: 0,  unit: '',    label: '全傷害' },
  crit_all:  { key: 'crit_all',  name: '要害洞察', cat: '進攻', t1: 2,  t2: 3,  cap: 0,  unit: '%',   label: '爆擊率' },
  all_stats: { key: 'all_stats', name: '全能覺醒', cat: '全能', t1: 1,  t2: 2,  cap: 0,  unit: '',    label: '六圍全屬性' }
};
const RELIC_T12_SUB_KEYS = Object.keys(RELIC_T12_SUB_AFFIXES);

function rsIsT12SubEligible(stoneOrId) {
  let id = (typeof stoneOrId === 'string') ? stoneOrId : (stoneOrId && stoneOrId.id);
  let meta = id && RELIC_STONE_META[id];
  return !!(meta && (meta.tier === 1 || meta.tier === 2));
}

function rsRollSubAffixKey(excludeKey) {
  let pool = excludeKey ? RELIC_T12_SUB_KEYS.filter(k => k !== excludeKey) : RELIC_T12_SUB_KEYS;
  if (!pool.length) pool = RELIC_T12_SUB_KEYS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function rsRollSubAffixChoices(excludeKey, count = 3) {
  let pool = (excludeKey ? RELIC_T12_SUB_KEYS.filter(k => k !== excludeKey) : RELIC_T12_SUB_KEYS).slice();
  let out = [];
  let n = Math.min(count, pool.length);
  for (let i = 0; i < n; i++) {
    let idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

function rsSubAffixRerollCost(stoneInst) {
  let meta = stoneInst && RELIC_STONE_META[stoneInst.id];
  let tier = (meta && meta.tier) || 1;
  return tier >= 2 ? { shards: 5, gold: 100000 } : { shards: 3, gold: 50000 };
}

function rsComputeSubAffixBonus(stoneInst, extraScaleMult = 1, overrideKey = null) {
  if (!stoneInst || !rsIsT12SubEligible(stoneInst)) return null;
  let key = overrideKey || stoneInst.relicSubKey;
  let def = key && RELIC_T12_SUB_AFFIXES[key];
  if (!def) return null;
  let meta = RELIC_STONE_META[stoneInst.id];
  let tier = (meta && meta.tier === 2) ? 2 : 1;
  let base50 = tier === 2 ? def.t2 : def.t1;
  let effPct = rsEffectivePowerPct(stoneInst);
  let scale = (effPct / 50) * (Number(extraScaleMult) || 1);
  let val = Math.max(1, Math.round(base50 * scale));
  return {
    key: def.key,
    def,
    tier,
    val,
    text: `${def.name}：${def.label} +${val}${def.unit}`
  };
}

function rsRollDropPowerPct(hqBoostPct, tier) {
  // ⚖️ v4.51 硬核 +50% 階梯加權分佈：10-24% (50%) / 25-34% (30%) / 35-42% (13%) / 43-47% (5.5%) / 48-50% (1.5%)
  // 高難／席琳組隊高品質加成（上限 55%）：將部分低段位權重平順轉移至中高段位
  // v4.57：依遺物石階級 T1~T4 線性映射至 [minPct, 50]，保留高段稀缺曲線並確保高階石不掉出異常低值
  let boost = Math.min(55, Math.max(0, Number(hqBoostPct) || 0));
  let shift = boost > 0 ? (0.50 * (boost / 100)) : 0;
  let w1 = 0.50 - shift;
  let w2 = w1 + 0.30 + shift * 0.45;
  let w3 = w2 + 0.13 + shift * 0.35;
  let w4 = w3 + 0.055 + shift * 0.16;
  let r = Math.random();
  let rawPct;
  if (r < w1) rawPct = 10 + Math.floor(Math.random() * 15);
  else if (r < w2) rawPct = 25 + Math.floor(Math.random() * 10);
  else if (r < w3) rawPct = 35 + Math.floor(Math.random() * 8);
  else if (r < w4) rawPct = 43 + Math.floor(Math.random() * 5);
  else rawPct = 48 + Math.floor(Math.random() * 3);
  let minPct = rsMinPowerPctForTier(tier);
  if (minPct <= 10) return rawPct;
  return Math.min(50, Math.max(minPct, Math.round(minPct + ((rawPct - 10) / 40) * (50 - minPct))));
}

function rsEffectivePowerPct(stoneInst) {
  if (!stoneInst) return 10;
  let base = Math.max(10, Math.min(50, Math.round(Number(stoneInst.relicPowerPct) || 10)));
  let st = Math.max(0, Math.min(3, Math.floor(Number(stoneInst.relicStar) || 0)));
  return (base >= 50 && st > 0) ? (RELIC_STONE_STAR_PCTS[st] || 50) : base;
}

// 裝備卡槽孔數上限：一般/稀有 1 孔、英雄/傳說 2 孔、神話 3 孔
function rsGetMaxSockets(hostItem) {
  if (!hostItem || !hostItem.id || typeof DB === 'undefined' || !DB.items) return 0;
  let d = DB.items[hostItem.id];
  if (!d || d.relicStone || d.relic || d.remains || d.isArrow) return 0;
  if (!['wpn', 'arm', 'acc'].includes(d.type)) return 0;
  if (d.slot === 'petarm' || d.slot === 'petwpn') return 0;
  if (d.mythic) return 3;
  if (d.type === 'wpn' && typeof getWeaponGradeMeta === 'function') {
    let gm = getWeaponGradeMeta(hostItem.id);
    if (gm) {
      if (gm.rank >= 5) return 3;
      if (gm.rank >= 3) return 2;
      return 1;
    }
  }
  if (d.legend || (d.p || 0) >= 200000 || d.bossSet || /支配|巴拉卡斯|安塔瑞斯|法利昂|林德拜爾|真．冥皇|巴風特|克特|惡魔王|反王/.test(d.n || '')) return 2;
  return 1;
}

function rsHostSlotOf(hostItem) {
  if (!hostItem || !hostItem.id || !DB.items[hostItem.id]) return null;
  let d = DB.items[hostItem.id];
  if (d.type === 'wpn') return 'wpn';
  return d.slot || null;
}

// 檢查某遺物石能否鑲嵌於指定裝備（含孔位、部位、專屬限定、全身唯一：石頭/副魂/銘文詞綴/腐化詞綴/符文之語組合皆限裝 1 種）
function rsCanSocketStone(hostItem, stoneInst, replaceIdx = -1) {
  if (!hostItem || !stoneInst) return { ok: false, reason: '無效的裝備或遺物石' };
  let meta = RELIC_STONE_META[stoneInst.id];
  if (!meta) return { ok: false, reason: '此道具不是遺物石' };
  let maxSlots = rsGetMaxSockets(hostItem);
  if (maxSlots <= 0) return { ok: false, reason: '此裝備無法鑲嵌遺物石' };

  // 專屬限定檢查
  if (meta.exclusiveTargets && meta.exclusiveTargets.length > 0) {
    if (!meta.exclusiveTargets.includes(hostItem.id)) {
      return { ok: false, reason: `【專屬限定】僅可鑲嵌於：${meta.exclusiveNames.join('／')}` };
    }
  } else {
    // 通用遺物石：比對裝備部位
    let hostSlot = rsHostSlotOf(hostItem);
    if (hostSlot !== meta.origSlot) {
      return { ok: false, reason: `部位不符（此石限鑲嵌於【${meta.slotLabel}】）` };
    }
  }

  let cur = Array.isArray(hostItem.relicStones) ? hostItem.relicStones : [];
  if (replaceIdx >= 0 && cur[replaceIdx] && cur[replaceIdx].lock) {
    return { ok: false, lockedOld: true, reason: `孔位 ${replaceIdx + 1} 舊石處於「上鎖保護」狀態，禁止覆蓋（請先解鎖或使用安全拆石）` };
  }
  if (replaceIdx < 0 && cur.length >= maxSlots) {
    return { ok: false, reason: `此裝備卡槽已滿（${cur.length}/${maxSlots}），請選擇要覆蓋的孔位或先安全拆石` };
  }

  // 全身唯一防重複檢查（石頭 ID／符文之語組合）
  let uniq = _rsCollectEquippedUniques(hostItem, replaceIdx);
  if (uniq.stoneIds.has(stoneInst.id)) {
    let owner = uniq.stoneOwners && uniq.stoneOwners.get(stoneInst.id);
    let whereTxt = owner ? (owner.isSameHost ? '此裝備' : `${owner.slotLabel}・${owner.hostName}`) : '身上其他裝備';
    return {
      ok: false,
      duplicate: true,
      conflictWhere: whereTxt,
      reason: `全身已鑲嵌相同遺物石【${meta.stoneName}】（位於【${whereTxt}】），每種遺物石全身限裝備 1 顆！`
    };
  }
  // 符文之語組合全身唯一檢查
  let nextStones = cur.slice();
  if (replaceIdx >= 0 && replaceIdx < nextStones.length) nextStones[replaceIdx] = stoneInst;
  else nextStones.push(stoneInst);
  let nextRws = rsEvalHostRunewords({ ...hostItem, relicStones: nextStones });
  for (const rw of nextRws) {
    if (uniq.otherRunewordIds.has(rw.id)) {
      return { ok: false, reason: `其他已穿戴裝備已啟動符文之語【${rw.name}】，每種組合全身限裝備 1 組！` };
    }
  }

  return { ok: true, isExclusiveMatch: !!(meta.exclusiveTargets && meta.exclusiveTargets.includes(hostItem.id)) };
}

// ----- 三、四類縮放計算引擎 + 專屬古物神話昇華 -----
const _RS_ADD_STAT_KEYS = [
  'hit','dmgBonus','ac','dr','mr','er','str','dex','con','int','wis','cha',
  'atkSpdPct','mdmg','extraMp','mhp','mmp','hpR','mpR','meleeHit','rangedHit',
  'meleeDmg','rangedDmg','meleeDmgPct','rangedDmgPct','extraHit','extraDmg',
  'mcrit','mcritDmg','rcrit','rcritDmg','resFire','resWater','resWind','resEarth','resNone',
  'block','weightCap','moveSpeedPct','petDmgAll','petHitAll','petHpAll','petMdmgAll','petMpRAll',
  'summonDmg','summonHit','summonMdmg','heavyBonusDmg','eleBonusDmgFlat',
  'immParalyzeBonusDmg','silencedBonusDmg','poisonedBonusDmg','slowedBonusDmg','frozenBonusDmg','magicHit',
  'thorns','dmgReflect','dotMpRefund','statusHealHp','physDrGated',
  'potionBonus','weakHitBonus','hitstunReduce','lowMpRegenBonus','aggroWeight','extraMpPerEn',
  'abnormalResist','freezeResist','sleepResist','stunResist','crushDr'
];

function rsComputeScaledStone(stoneInst, extraScaleMult = 1) {
  if (!stoneInst || !RELIC_STONE_META[stoneInst.id]) return null;
  let meta = RELIC_STONE_META[stoneInst.id];
  let op = meta.origProps || {};
  let effPct = rsEffectivePowerPct(stoneInst);
  let p = (effPct / 100) * extraScaleMult;
  const _sRate = (v, minV = 0.05) => (v > 0 ? Math.min(100, Math.max(minV, +(Number(v) * p).toFixed(2))) : 0);
  const _sInt = (v, minV = 1) => (v > 0 ? Math.max(minV, Math.round(Number(v) * p)) : (v < 0 ? Math.min(-minV, Math.round(Number(v) * p)) : 0));

  const stats = {};
  for (const k of _RS_ADD_STAT_KEYS) {
    let raw = op[k];
    if (typeof raw === 'number' && raw !== 0) {
      if (raw > 0) stats[k] = Math.max(1, Math.round(raw * p));
      else stats[k] = Math.min(-1, Math.round(raw * p));
    }
  }
  // 🛡️ v4.65.9 全階盾核格擋依階壓縮（50% 效能上限：T1 4% / T2 5% / T3 5% / T4 15%，避免接線後克特/墳墓守護者失控）
  if (stats.block > 0) {
    const _blkCap50 = [0, 4, 5, 5, 15][Number(meta.tier) || 1] || 4;
    const _blkCap = Math.max(1, Math.round(_blkCap50 * (effPct / 50) * extraScaleMult));
    stats.block = Math.min(_blkCap, stats.block);
  }
  // 基礎六圍補強
  if (meta.baseStatBonus) {
    let bk = meta.baseStatBonus.key;
    stats[bk] = (stats[bk] || 0) + Math.max(1, Math.round(meta.baseStatBonus.val * p));
  }
  // 🏺 v4.65.9 巨靈的三個願望（wishRing）：讀取實體 gw 願望並依效能縮放；無 gw 之歷史舊石補上 T3 平衡保底
  if (op.wishRing) {
    const _addW = (k, rawVal) => { stats[k] = (stats[k] || 0) + _sInt(rawVal, 1); };
    if (Array.isArray(stoneInst.gw) && stoneInst.gw.length) {
      for (const w of stoneInst.gw) {
        if (w === 'hp60') _addW('mhp', 60);
        else if (w === 'mp30') _addW('mmp', 30);
        else if (w === 'md3') _addW('meleeDmg', 3);
        else if (w === 'rd3') _addW('rangedDmg', 3);
        else if (w === 'mdmg2') _addW('mdmg', 2);
        else if (w === 'sp6') _addW('extraMp', 6);
        else if (w === 'hpr10') _addW('hpR', 10);
        else if (w === 'mpr5') _addW('mpR', 5);
        else if (w === 'dr3') _addW('dr', 3);
        else if (w === 'ac3') _addW('ac', 3);
        else if (w === 'mr6') _addW('mr', 6);
        else if (w === 'str1') _addW('str', 1);
        else if (w === 'dex1') _addW('dex', 1);
        else if (w === 'int1') _addW('int', 1);
        else if (w === 'wis1') _addW('wis', 1);
        else if (w === 'con1') _addW('con', 1);
        else if (w === 'cha1') _addW('cha', 1);
      }
    } else {
      for (const sk of ['str', 'dex', 'con', 'int', 'wis', 'cha']) _addW(sk, 2);
      _addW('mhp', 80); _addW('mmp', 40); _addW('extraHit', 2); _addW('extraDmg', 2);
    }
  }
  // 吸血 %（小數）
  let vampPct = (typeof op.vampPct === 'number' && op.vampPct > 0) ? +(op.vampPct * p).toFixed(4) : 0;

  // B. 機率型＆主動/命中/受擊/光環觸發技能（完整還原 474 種遺物原始機制）
  let procs = {};
  if (op.procSkill) {
    let rb = (op.procRateBase != null) ? op.procRateBase : 1;
    let rp = (op.procRatePerEn != null) ? op.procRatePerEn : 1;
    procs.procSkill = {
      skId: op.procSkill,
      rate: _sRate(rb, 0.2),
      ratePerEn: rp > 0 ? +((rp * p).toFixed(2)) : 0,
      onHit: !!op.procOnHit,
      dmgScale: Math.max(0.25, p)
    };
  }
  if (op.procSkill2 && op.procSkill2.skId) {
    procs.procSkill2 = { skId: op.procSkill2.skId, rate: _sRate(op.procSkill2.rate || 5, 0.2), dmgScale: Math.max(0.25, p) };
  }
  if (op.spellProc) {
    let rb = (op.procRateBase != null) ? op.procRateBase : 5;
    let rp = (op.procRatePerEn != null) ? op.procRatePerEn : 0;
    procs.spellProc = {
      sp: op.spellProc,
      rate: _sRate(rb, 0.2),
      ratePerEn: rp > 0 ? +((rp * p).toFixed(2)) : 0,
      onHit: !!op.procOnHit,
      dmgScale: Math.max(0.25, p)
    };
  }
  if (op.procDualSkill && op.procDualSkill.parts) {
    procs.procDualSkill = {
      skn: op.procDualSkill.skn,
      parts: op.procDualSkill.parts,
      rate: _sRate(op.procDualSkill.rate || 25, 0.5),
      dmgScale: Math.max(0.25, p)
    };
  }
  if (op.procHealSkill && op.procHealSkill.skId) {
    procs.procHealSkill = { skId: op.procHealSkill.skId, rate: _sRate(op.procHealSkill.rate || 5, 0.2) };
  }
  if (op.procHealFlat && op.procHealFlat.hp) {
    procs.procHealFlat = { rate: _sRate(op.procHealFlat.rate || 3, 0.2), hp: _sInt(op.procHealFlat.hp, 1) };
  }
  if (op.selfBuffProc && op.selfBuffProc.skId) {
    procs.selfBuffProc = { skId: op.selfBuffProc.skId, rate: _sRate(op.selfBuffProc.rate || 10, 0.5) };
  }
  if (op.procStatusSkill && op.procStatusSkill.skId) {
    procs.procStatusSkill = { skId: op.procStatusSkill.skId, rate: _sRate(op.procStatusSkill.rate || 1, 0.1) };
  }
  if (op.procPoison && typeof op.procPoison === 'object') {
    let rawDmg = op.procPoison.dmg;
    let scaledDmg = Array.isArray(rawDmg)
      ? [Math.max(1, Math.round(rawDmg[0] * p)), Math.max(1, Math.round(rawDmg[1] * p))]
      : _sInt(Number(rawDmg) || 10, 1);
    procs.procPoison = {
      rate: _sRate(op.procPoison.rate || 10, 0.5),
      dmg: scaledDmg,
      dur: op.procPoison.dur || 10,
      tick: op.procPoison.tick || 1
    };
  } else if (typeof op.procPoison === 'number') {
    procs.procPoison = { rate: _sRate(op.procPoison, 0.5), dmg: [Math.max(1, Math.round(10 * p)), 1], dur: 10, tick: 1 };
  }
  if (op.procPoisonPct && typeof op.procPoisonPct === 'object') {
    procs.procPoisonPct = { pct: _sInt(op.procPoisonPct.pct || 50, 5), dur: op.procPoisonPct.dur || 6 };
  }
  if (op.procBurn && typeof op.procBurn === 'object') {
    procs.procBurn = {
      magicHit: !!op.procBurn.magicHit,
      rate: op.procBurn.rate != null ? _sRate(op.procBurn.rate, 0.5) : null,
      dmg: _sInt(op.procBurn.dmg || 20, 1),
      dur: op.procBurn.dur || 6,
      tick: op.procBurn.tick || 1
    };
  }
  if (op.procInstakill && typeof op.procInstakill === 'object') {
    procs.procInstakill = {
      p: +Math.max(0.002, (op.procInstakill.p || 0.01) * p).toFixed(4),
      tag: op.procInstakill.tag || null,
      maxLv: op.procInstakill.maxLv || 0,
      hpBelow: op.procInstakill.hpBelow || 0,
      healPct: op.procInstakill.healPct ? +((op.procInstakill.healPct * p).toFixed(4)) : 0,
      hardOnly: !!op.procInstakill.hardOnly,
      hasteSec: op.procInstakill.hasteSec || 0
    };
  } else if (typeof op.procInstakill === 'number') {
    procs.procInstakill = { p: +Math.max(0.002, op.procInstakill * p).toFixed(4) };
  }
  if (op.instakillFull) procs.instakillFull = +Math.max(0.002, op.instakillFull * p).toFixed(4);
  if (op.stoneInstakill) procs.stoneInstakill = { rate: _sRate(100, 10) };
  if (op.crushInstakill && typeof op.crushInstakill === 'object') {
    procs.crushInstakill = { cdSec: op.crushInstakill.cdSec || 3, healHp: _sInt(op.crushInstakill.healHp || 30, 1) };
  }
  if (op.crushTornado) procs.crushTornado = { rate: _sRate(100, 10), dmgScale: Math.max(0.25, p) };
  if (op.onHitEleDmg && op.onHitEleDmg.dmg) {
    let rawRate = (op.onHitEleDmg.rate != null) ? op.onHitEleDmg.rate : 100;
    procs.onHitEleDmg = { ele: op.onHitEleDmg.ele || 'fire', rate: _sRate(rawRate, 0.5), dmg: _sInt(op.onHitEleDmg.dmg, 1) };
  }
  if (op.onHitCastSkill && op.onHitCastSkill.skId) {
    procs.onHitCastSkill = { skId: op.onHitCastSkill.skId, cdSec: op.onHitCastSkill.cdSec || 5, dmgScale: Math.max(0.25, p) };
  }
  if (op.onHitEleVuln) procs.onHitEleVuln = { ele: op.onHitEleVuln, unlocked: effPct >= 30 };
  if (op.onHitWet) procs.onHitWet = { unlocked: effPct >= 30 };
  if (op.dragonStrike) procs.dragonStrike = { rate: _sRate(op.dragonStrike, 0.5), dmgScale: Math.max(0.25, p) };
  if (op.dragonSlayStrike && typeof op.dragonSlayStrike === 'object') {
    procs.dragonSlayStrike = {
      rate: _sRate(op.dragonSlayStrike.rate || 15, 0.5),
      dice: op.dragonSlayStrike.dice || 5,
      flat: _sInt(op.dragonSlayStrike.flat || 60, 5),
      dragonMult: op.dragonSlayStrike.dragonMult || 3,
      dmgScale: Math.max(0.25, p)
    };
  }
  if (op.judgmentThunder) procs.judgmentThunder = Object.assign({}, op.judgmentThunder, { dmgScale: Math.max(0.25, p) });
  if (op.traumaProc) procs.traumaProc = { pct: _sRate(op.traumaProc.pct || 5, 0.3), dur: op.traumaProc.dur || 6, maxStacks: op.traumaProc.maxStacks || 2, dmg: _sInt(op.traumaProc.dmg || 5, 1) };
  if (op.waterFreezeProc) procs.waterFreezeProc = { pct: _sRate(op.waterFreezeProc.pct || 3, 0.3), dur: op.waterFreezeProc.dur || 4 };
  if (op.selfBreakProc) procs.selfBreakProc = { rate: _sRate(3, 0.2), dur: op.selfBreakProc.dur || 5 };
  if (op.strawCurse) procs.strawCurse = { rate: _sRate(op.strawCurse.rate || 8, 0.5), stacks: op.strawCurse.stacks || 3 };
  if (op.critFuryHaste) procs.critFuryHaste = { pct: _sInt(op.critFuryHaste.pct || 30, 5), sec: op.critFuryHaste.sec || 5 };
  if (op.windbladeProc) procs.windbladeProc = { rate: _sRate(op.windbladeProc, 0.2), dmg: _sInt(10, 1) };
  if (op.hardskinFireProc) procs.hardskinFireProc = { rate: _sRate(100, 10), pctScale: p };
  if (op.hitEchoMagic) procs.hitEchoMagic = { rate: _sRate(op.hitEchoMagic.rate || 10, 0.5), ele: op.hitEchoMagic.ele || 'fire', dmgScale: Math.max(0.25, p) };
  if (op.procFireSkillRate) procs.procFireSkillRate = _sRate(op.procFireSkillRate, 0.5);
  if (op.windSpellProcRate) procs.windSpellProcRate = _sRate(op.windSpellProcRate, 0.5);
  if (op.dblStrikeRate) procs.dblStrikeRate = _sRate(op.dblStrikeRate, 0.2);
  if (op.auraDmg && typeof op.auraDmg === 'object') {
    procs.auraDmg = { dmg: _sInt(op.auraDmg.dmg || 50, 1), interval: op.auraDmg.interval || 20, ele: op.auraDmg.ele || 'none' };
  }
  if (op.auraSkill && op.auraSkill.skId) {
    procs.auraSkill = { skId: op.auraSkill.skId, interval: op.auraSkill.interval || 100, dmgScale: Math.max(0.25, p) };
  }
  if (op.castOnHurt) procs.castOnHurt = { rate: _sRate(op.castOnHurt.rate || 20, 1), dmgScale: Math.max(0.25, p) };
  if (op.hurtExplode) procs.hurtExplode = _sInt(op.hurtExplode, 5);
  if (op.hurtRapidfire) procs.hurtRapidfire = { rate: _sRate(100, 15) };
  if (op.onDmgHeal) {
    procs.onDmgHeal = { skId: op.onDmgHeal, cd: op.onDmgHealCd || 5, name: meta.stoneName };
  }
  if (op.qiguProc) procs.qiguProc = op.qiguProc;
  if (op.comboRate) procs.comboRate = Math.max(1, Math.round(op.comboRate * p));
  if (op.rapidfire) procs.rapidfire = Math.max(1, Math.round(op.rapidfire * p));
  if (op.pierceChance) procs.pierceChance = Math.max(1, Math.round(op.pierceChance * p));
  if (op.missGrazeRate) procs.missGrazeRate = Math.min(100, _sInt(op.missGrazeRate, 5));
  if (op.heavyRatePct) procs.heavyRatePct = _sInt(op.heavyRatePct, 1);

  // C. 倍率型（只縮放超過 1.0 的增傷段；Map 類型亦正確解析）
  const mults = {};
  if (op.fullHpMult > 1)   mults.fullHpMult   = +(1 + (op.fullHpMult - 1) * p).toFixed(3);
  if (op.fullHpMultTriple > 1) mults.fullHpMultTriple = +(1 + (op.fullHpMultTriple - 1) * p).toFixed(3);
  if (op.hardSkinMult > 1) mults.hardSkinMult = +(1 + (op.hardSkinMult - 1) * p).toFixed(3);
  if (op.softMult > 1)     mults.softMult     = +(1 + (op.softMult - 1) * p).toFixed(3);
  if (op.heavyMult > 1)    mults.heavyMult    = +(1 + (op.heavyMult - 1) * p).toFixed(3);
  if (op.raceBonus && op.raceBonus.mult > 1) mults.raceBonus = { race: op.raceBonus.race, mult: +(1 + (op.raceBonus.mult - 1) * p).toFixed(3) };
  if (op.raceFlat && op.raceFlat.add) mults.raceFlat = { race: op.raceFlat.race, add: _sInt(op.raceFlat.add, 1) };
  if (op.raceDr && op.raceDr.pct) mults.raceDr = { race: op.raceDr.race, pct: _sInt(op.raceDr.pct, 1) };
  if (op.eleBonusDmg && op.eleBonusDmg.add) mults.eleBonusDmg = { ele: op.eleBonusDmg.ele || 'none', add: _sInt(op.eleBonusDmg.add, 1) };
  if (op.eleWpnMult && op.eleWpnMult.mult > 1) mults.eleWpnMult = { ele: op.eleWpnMult.ele, mult: +(1 + (op.eleWpnMult.mult - 1) * p).toFixed(3) };
  if (op.skillDmgMult && typeof op.skillDmgMult === 'object') {
    if (op.skillDmgMult.skId && op.skillDmgMult.mult > 1) {
      mults.skillDmgMult = { skId: op.skillDmgMult.skId, mult: +(1 + (op.skillDmgMult.mult - 1) * p).toFixed(3) };
      mults.skillDmgMultMap = { [op.skillDmgMult.skId]: mults.skillDmgMult.mult };
    } else {
      let sm = {};
      for (let skKey in op.skillDmgMult) {
        let mv = op.skillDmgMult[skKey];
        if (typeof mv === 'number' && mv > 1) sm[skKey] = +(1 + (mv - 1) * p).toFixed(3);
      }
      if (Object.keys(sm).length) mults.skillDmgMultMap = sm;
    }
  }
  if (op.petSkillDmgMult > 1) mults.petSkillDmgMult = +(1 + (op.petSkillDmgMult - 1) * p).toFixed(3);
  if (op.groupHealMult > 1) mults.groupHealMult = +(1 + (op.groupHealMult - 1) * p).toFixed(3);
  if (op.poisonMult > 1) mults.poisonMult = +(1 + (op.poisonMult - 1) * p).toFixed(3);
  if (op.poisonHealMult > 1) mults.poisonHealMult = +(1 + (op.poisonHealMult - 1) * p).toFixed(3);
  if (op.firePrisonMult > 1) mults.firePrisonMult = +(1 + (op.firePrisonMult - 1) * p).toFixed(3);
  if (op.pierceMainMult > 1) mults.pierceMainMult = +(1 + (op.pierceMainMult - 1) * p).toFixed(3);
  if (op.pierceSubMult > 0 && op.pierceSubMult < 1) mults.pierceSubMult = op.pierceSubMult;
  if (op.autoCastDmgMult > 1) mults.autoCastDmgMult = +(1 + (op.autoCastDmgMult - 1) * p).toFixed(3);
  if (op.autoCastMpMult > 1) mults.autoCastMpMult = op.autoCastMpMult;

  // D. 布林／質變型／王魂傳奇／被動特技（依效能 % 轉化或門檻解鎖）
  const specials = {};
  if (op.ignHardSkin) {
    let _tIdx = Math.max(1, Math.min(4, Number(meta.tier) || 1));
    let _rng = RELIC_HARDSKIN_PEN_RANGE[_tIdx] || [4, 10];
    let _minP = (RELIC_TIER_MIN_POWER_PCT[_tIdx] || 10) / 100;
    let _frac = Math.max(0, Math.min(1, (p - _minP) / Math.max(0.05, 0.70 - _minP)));
    specials.hardSkinPenPct = Math.max(_rng[0], Math.round(_rng[0] + (_rng[1] - _rng[0]) * _frac)); // 點數制：T1 4~10 / T2 6~14 / T3 8~20 / T4 12~26
  }
  if (op.spellIgnoreMr) {
    let _mrTierMult = RELIC_SPELL_MR_TIER_MULT[Number(meta.tier) || 1] || 0.30;
    specials.spellIgnoreMrPct = Math.max(1, Math.round(p * 100 * _mrTierMult)); // T2 血祭短刀: 5% / 15% / 5★ 21%
  }
  if (typeof op.spellIgnoreMrPct === 'number' && op.spellIgnoreMrPct > 0) {
    let _mrPctScale = (Number(meta.tier) || 1) >= 4 ? 1.6 : 1; // T4 長老法核(25)補償二次折半 → 14% / 20% / 5★ 28%
    specials.spellIgnoreMrPct = Math.max(specials.spellIgnoreMrPct || 0, Math.max(1, Math.round(op.spellIgnoreMrPct * p * _mrPctScale)));
  }
  if (op.immPoison)     specials.poisonResist     = Math.round(p * 100);
  if (op.immFreeze)     specials.freezeResist     = Math.round(p * 100);
  if (op.immParalyze)   specials.paralyzeResist   = Math.round(p * 100);
  if (op.immSleep)      specials.sleepResist      = Math.round(p * 100);
  if (op.immSlow)       specials.slowResist       = Math.round(p * 100);
  if (op.immBurn)       specials.burnResist       = Math.round(p * 100);
  if (op.immBlind)      specials.blindResist      = Math.round(p * 100);
  if (op.immSilence)    specials.silenceResist    = Math.round(p * 100);
  if (op.immStone)      specials.stoneResist      = Math.round(p * 100);
  if (op.comboForceCrit)   specials.comboForceCritChance   = +p.toFixed(2);
  if (op.iaiCrit)          specials.iaiCritChance          = +p.toFixed(2);
  if (op.counterBarrierX2) specials.counterBarrierX2Chance = +p.toFixed(2);
  if (op.mpOnHit)          specials.mpOnHitChance          = +p.toFixed(2);
  if (op.mpOnHitAmt)       specials.mpOnHitAmt             = _sInt(op.mpOnHitAmt, 1);
  if (op.mpOnComboHit)     specials.mpOnComboHit           = _sInt(op.mpOnComboHit, 1);
  if (op.hpOnHit)          specials.hpOnHit                = _sInt(op.hpOnHit, 1);
  if (op.killHealHp)       specials.killHealHp             = _sInt(op.killHealHp, 1);
  if (op.killTeamHealPct)  specials.killTeamHealPct        = +Math.max(0.2, op.killTeamHealPct * p).toFixed(2);
  if (op.ele && op.ele !== 'none') specials.eleConvert = { ele: op.ele, unlocked: effPct >= 30 };
  if (op.flameDkMorph || op.darkCritMorph || stoneInst.id === 'wpn_uncursed_emperor_blade') specials.morphUnlocked = effPct >= 30;
  if (stoneInst.id === 'relic_raccoon_leaf') specials.polyControlRing = true;
  if (stoneInst.id === 'wpn_uncursed_emperor_blade') specials.dantesMorph = effPct >= 30;
  if (op.bossLegendPower && op.bossLegendPower.key) specials.bossLegendPower = op.bossLegendPower;
  if (op.eff) specials.eff = op.eff;
  if (op.alsoPierce) specials.alsoPierce = true;
  if (op.classicOk) specials.classicOk = true;
  if (op.hardWear) specials.hardWear = _sInt(op.hardWear, 1);
  if (op.unBonus) specials.unBonus = true;
  if (op.giantBonus) specials.giantBonus = true;
  if (op.counterAllEle) specials.counterAllEle = effPct >= 30;
  if (op.counterEles) specials.counterEles = op.counterEles.slice();
  if (op.wearerEle) specials.wearerEle = op.wearerEle;
  if (op.noBleed) specials.noBleed = true;
  if (op.fireNullify) specials.fireNullify = true;
  if (op.dotCrit) specials.dotCrit = effPct >= 30;
  if (op.noEvade) specials.noEvade = true;
  if (op.equipHaste) specials.equipHaste = true;
  if (op.meleeHaste) specials.meleeHaste = _sInt(op.meleeHaste, 1);
  if (op.polyAtkSpdPct) {
    // 💎 v4.65.10 變身攻速曲線：浣熊變身葉 50%=+10% / 70%(3★)=+20%；百變化身 50%=+30% / 70%(3★)=+40%
    if (stoneInst.id === 'relic_raccoon_leaf') {
      specials.polyAtkSpdPct = effPct <= 50 ? Math.max(1, Math.round(20 * p)) : Math.round(10 + ((effPct - 50) / 20) * 10);
    } else if (stoneInst.id === 'relic_myriad_avatar') {
      specials.polyAtkSpdPct = effPct <= 50 ? Math.max(1, Math.round(60 * p)) : Math.round(30 + ((effPct - 50) / 20) * 10);
    } else {
      specials.polyAtkSpdPct = _sInt(op.polyAtkSpdPct, 1);
    }
  }
  if (op.polyAllStats) {
    specials.polyAllStats = (stoneInst.id === 'relic_myriad_avatar' && effPct >= 70) ? 2 : _sInt(op.polyAllStats, 1);
  }
  if (op.highestAttrPlus) specials.highestAttrPlus = effPct >= 30;
  if (op.mrPerWis) specials.mrPerWisScale = p;
  if (op.drPerEr) specials.drPerEr = op.drPerEr, specials.drPerErScale = p;
  if (op.swordStr) specials.swordStr = _sInt(op.swordStr, 1);
  if (op.lvDmgDiv) specials.lvDmgDiv = op.lvDmgDiv, specials.lvDmgScale = p;
  if (op.lvHitDiv) specials.lvHitDiv = op.lvHitDiv, specials.lvHitScale = p;
  if (op.slowScaleDmg) specials.slowScaleDmgScale = p;
  if (op.slaughterHits) specials.slaughterHits = op.slaughterHits;
  if (op.slaughterRandom) specials.slaughterRandom = true;
  if (op.rapidMax) specials.rapidMax = effPct >= 30;
  if (op.bonespike) specials.bonespike = effPct >= 30;
  if (op.grazeDmgPct) specials.grazeDmgPct = op.grazeDmgPct;
  if (op.undeadImmune) specials.undeadImmune = { cdSec: op.undeadImmune.cdSec || 5, rate: _sRate(100, 15) };
  if (op.critDmgLowHp) specials.critDmgLowHp = { hp: op.critDmgLowHp.hp || 1000, add: _sInt(op.critDmgLowHp.add || 20, 1) };
  if (op.partnerHit) {
    let ph = {};
    for (let pk in op.partnerHit) ph[pk] = _sInt(op.partnerHit[pk], 1);
    specials.partnerHit = ph;
  }
  if (Array.isArray(op.grantSkills) && op.grantSkills.length) specials.grantSkills = op.grantSkills.slice();
  if (op.flameDkMorph) specials.flameDkMorph = effPct >= 30;
  if (op.darkCritMorph) specials.darkCritMorph = effPct >= 30 ? op.darkCritMorph : null;
  if (op.hasteStrike) specials.hasteStrikeBonus = _sInt(30, 1);

  // 被動旗標群（與原遺物圖鑑 100% 互通）
  const PASSIVE_FLAGS = [
    'allLures', 'freeChill', 'fireballBurst', 'fullHpMpHalf', 'spellbladeBuff',
    'lowHpPotionX2', 'relicDropX2', 'trackBoost', 'showMobEle', 'autoReviveScroll',
    'summonCtrl', 'petReviveBuff', 'statArray', 'liningChain', 'stoneEssence',
    'playerHardSkin', 'aggroHide', 'corrosiveJellySkin', 'charmOnHit', 'golemMarkDebuff',
    'necroBook', 'stealth', 'autocastBacklash', 'strictAvatar', 'wishRing', 'hasteStrike',
    'weakExpose'
  ];
  for (const fk of PASSIVE_FLAGS) {
    if (op[fk]) {
      specials[fk] = true;
    }
  }
  if (op.bossEncounterPct) specials.bossEncounterPct = +((op.bossEncounterPct * p).toFixed(2));

  // 種族增傷 % 與屬性增傷 %
  let raceDmg = meta.raceBonus ? { group: meta.raceBonus.group, label: meta.raceBonus.label, pct: Math.max(1, Math.round(meta.raceBonus.pct * p)) } : null;
  let eleDmg  = meta.eleBonus  ? { ele: meta.eleBonus.ele, label: meta.eleBonus.label, pct: Math.max(1, Math.round(meta.eleBonus.pct * p)) } : null;

  return { id: stoneInst.id, meta, effPct, p, stats, vampPct, procs, mults, specials, raceDmg, eleDmg };
}

// 專屬限定遺物石鑲嵌於對應實體舊裝時的【古物昇華・貼近神話級】補償
function rsComputeExclusiveAscension(hostItem, stoneInst, extraScaleMult = 1) {
  if (!hostItem || !stoneInst) return null;
  let meta = RELIC_STONE_META[stoneInst.id];
  if (!meta || !meta.exclusiveTargets || !meta.exclusiveTargets.includes(hostItem.id)) return null;
  let d = DB.items[hostItem.id];
  if (!d) return null;
  let _tierMult = (Number(meta.tier) || 1) <= 3 ? 0.7 : 1.0;   // 💎 v4.65.9 T3 專屬昇華倍率為 T4 之 ×0.7
  let r = Math.min(1.4, (rsEffectivePowerPct(stoneInst) / 50) * extraScaleMult) * _tierMult; // T4 50% -> 1.0 / T3 50% -> 0.7

  if (d.type === 'wpn') {
    let isMag = !!(meta.exclusiveMagic || d.isWand || d.qigu || (d.mdmg || 0) > 0);
    if (isMag) {
      return {
        kind: 'wpn_magic', r,
        stats: { extraMp: Math.max(1, Math.round(8 * r)), mdmg: Math.max(2, Math.round(18 * r)), magicHit: Math.max(1, Math.round(10 * r)), mcrit: Math.max(1, Math.round(5 * r)) },
        spellIgnoreMrPct: Math.round(20 * r),
        finalDmgPct: Math.round(25 * r),
        summary: `SP +${Math.max(1, Math.round(8 * r))}、魔傷 +${Math.max(2, Math.round(18 * r))}、魔命 +${Math.max(1, Math.round(10 * r))}、破魔 +${Math.round(20 * r)}%、最終傷 +${Math.round(25 * r)}%`
      };
    }
    return {
      kind: 'wpn_phys', r,
      stats: { dmgBonus: Math.max(2, Math.round(22 * r)), hit: Math.max(2, Math.round(20 * r)), mcrit: Math.max(1, Math.round(5 * r)), rcrit: Math.max(1, Math.round(5 * r)), atkSpdPct: Math.max(1, Math.round(10 * r)) },
      hardSkinPenPct: Math.round(15 * r),
      finalDmgPct: Math.round(30 * r),
      summary: `傷害 +${Math.max(2, Math.round(22 * r))}、命中 +${Math.max(2, Math.round(20 * r))}、攻速 +${Math.max(1, Math.round(10 * r))}%、破甲 +${Math.round(15 * r)}%、最終傷 +${Math.round(30 * r)}%`
    };
  }
  if (d.type === 'arm') {
    return {
      kind: 'arm', r,
      stats: { ac: Math.max(2, Math.round(12 * r)), dr: Math.max(1, Math.round(8 * r)), mr: Math.max(2, Math.round(16 * r)), mhp: Math.max(50, Math.round(500 * r)) },
      summary: `AC -${Math.max(2, Math.round(12 * r))}、DR +${Math.max(1, Math.round(8 * r))}、MR +${Math.max(2, Math.round(16 * r))}、HP +${Math.max(50, Math.round(500 * r))}`
    };
  }
  return {
    kind: 'acc', r,
    stats: {
      str: Math.max(1, Math.round(2 * r)), dex: Math.max(1, Math.round(2 * r)), con: Math.max(1, Math.round(2 * r)),
      int: Math.max(1, Math.round(2 * r)), wis: Math.max(1, Math.round(2 * r)), cha: Math.max(1, Math.round(2 * r)),
      ac: Math.max(1, Math.round(4 * r)), dr: Math.max(1, Math.round(4 * r)),
      mcrit: Math.max(1, Math.round(5 * r)), rcrit: Math.max(1, Math.round(5 * r)),
      mcritDmg: Math.max(3, Math.round(18 * r)), rcritDmg: Math.max(3, Math.round(18 * r))
    },
    dmgReducePct: Math.max(1, Math.round(4 * r)),
    summary: `全能力 +${Math.max(1, Math.round(2 * r))}、AC -${Math.max(1, Math.round(4 * r))}、DR +${Math.max(1, Math.round(4 * r))}、爆率 +${Math.max(1, Math.round(5 * r))}%、爆傷 +${Math.max(3, Math.round(18 * r))}%、減傷 -${Math.max(1, Math.round(4 * r))}%`
  };
}

// ----- 四、屬性聚合與戰鬥管線掛勾 -----
function _rsCollectEquippedStones(ent) {
  if (!ent || !ent.eq) return [];
  let list = [];
  for (let slot in ent.eq) {
    let host = ent.eq[slot];
    if (!host || !Array.isArray(host.relicStones) || !host.relicStones.length) continue;
    let mult = (slot === 'offwpn') ? 0.5 : 1.0; // 戰士副手遺物石效能折半
    for (let st of host.relicStones) {
      if (!st || !RELIC_STONE_META[st.id]) continue;
      list.push({ slot, host, stone: st, mult });
    }
  }
  return list;
}

function rsApplyAllSocketedStats(ent, d) {
  if (!ent || !d) return;
  let entries = _rsCollectEquippedStones(ent);
  // 暫存戰鬥衍生快取在 ent._rsCombat（供 02/03/04/05/06/07/08 快速讀取，零重算開銷）
  let rc = {
    racePctByGroup: {},
    elePctByEle: {},
    hardSkinPenPct: 0,
    spellIgnoreMrPct: 0,
    dmgReducePct: 0,
    exclFinalDmgPct: 0,
    vampPct: 0,
    poisonResist: 0,
    freezeResist: 0,
    paralyzeResist: 0,
    sleepResist: 0,
    slowResist: 0,
    burnResist: 0,
    blindResist: 0,
    silenceResist: 0,
    stoneResist: 0,
    stunResist: 0,
    abnormalResist: 0,
    procs: [],
    mults: [],
    specials: [],
    flags: {},
    nums: {
      petDmgAll: 0, petHitAll: 0, petHpAll: 0, petMdmgAll: 0, petMpRAll: 0,
      summonDmg: 0, summonHit: 0, summonMdmg: 0,
      potionBonus: 0, weakHitBonus: 0, hitstunReduce: 0, lowMpRegenBonus: 0,
      aggroWeight: 0, extraMpPerEn: 0, heavyBonusDmg: 0, eleBonusDmgFlat: 0,
      immParalyzeBonusDmg: 0, silencedBonusDmg: 0, poisonedBonusDmg: 0,
      slowedBonusDmg: 0, frozenBonusDmg: 0, meleeHaste: 0, polyAtkSpdPct: 0,
      polyAllStats: 0, killHealHp: 0, killHealMp: 0, killTeamHealPct: 0, bossEncounterPct: 0,
      bonusExpPct: 0, bonusGoldPct: 0, bonusDropPct: 0,
      swordStr: 0, crushDr: 0, hurtExplode: 0, thorns: 0, dmgReflect: 0,
      dotMpRefund: 0, statusHealHp: 0, physDrGated: 0, mrPerWisScale: 0,
      drPerEr: 0, drPerErScale: 0, lvDmgDiv: 0, lvDmgScale: 0,
      lvHitDiv: 0, lvHitScale: 0, slowScaleDmgScale: 0, slaughterHits: 0,
      hardWear: 0, hpOnHit: 0, mpOnComboHit: 0, mpOnHitAmt: 0, grazeDmgPct: 0, hasteStrikeBonus: 0
    },
    multNums: {
      petSkillDmgMult: 1, groupHealMult: 1, poisonMult: 1, poisonHealMult: 1,
      firePrisonMult: 1, autoCastDmgMult: 1, autoCastMpMult: 1
    },
    bossPowers: {},
    bossStoneIds: [],
    skillDmgMultMap: {},
    grantSkills: [],
    counterEles: [],
    effSet: {},
    wandResonanceScale: 0,
    comboRate: 0,
    rapidfire: 0,
    pierceChance: 0,
    heavyRatePct: 0,
    missGrazeRate: 0,
    eleConvert: null,
    wearerEle: null,
    eleWpnMult: null,
    critDmgLowHp: null,
    partnerHit: null,
    darkCritMorph: null,
    auraDmgs: [],
    auraSkills: [],
    castOnHurts: [],
    onDmgHeals: [],
    hurtRapidfires: [],
    runewords: {},
    runewordList: [],
    mods: {},
    corruptions: {},
    dupWarnings: [],
    skillCdrPct: 0,
    skillMpSavePct: 0,
    magicDmgReducePct: 0,
    rawHardSkinPenSum: 0,
    qiguProc: null,
    undeadImmune: null,
    corruptDmgMult: 1,
    corruptDmgTakenMult: 1,
    corruptMagicDmgMult: 1,
    corruptNonCritMult: 1,
    corruptKillMpPct: 0,
    corruptHpPct: 0,
    corruptRegenMult: 1
  };
  let seenSpecialIds = {}; // 跨裝備同名特效只取最高 % 者
  let usedStoneIds = new Set();
  let usedModIds = new Set();
  let usedCorruptIds = new Set();
  let usedRunewordIds = new Set();
  let activeStonesByHost = new Map();
  let subCapped = { exp: 0, gold: 0, drop: 0, movespd: 0, potion: 0, resist: 0 };
  let isMainOwner = !(ent && ent._allyName);
  let _ascHardSkinPenSum = 0, _maxSpHardSkinPen = 0, _spHardSkinPens = [];
  let _ascSpellIgnMrSum = 0, _maxSpSpellIgnMr = 0;

  function _addStatObj(obj, isRangedWpn) {
    if (!obj) return;
    if (obj.ac) d.ac -= obj.ac;
    if (obj.dr) d.dr += obj.dr;
    if (obj.mr) d.mr += obj.mr;
    if (obj.er) d.er += obj.er;
    if (!d._rsEarlySixStatsApplied) {
      if (obj.str) d.str += obj.str;
      if (obj.dex) d.dex += obj.dex;
      if (obj.con) d.con += obj.con;
      if (obj.int) d.int += obj.int;
      if (obj.wis) d.wis += obj.wis;
      if (obj.cha) d.cha += obj.cha;
    }
    if (obj.mhp) { d.mhp = (d.mhp || 0) + obj.mhp; ent.mhp = (ent.mhp || 0) + obj.mhp; }
    if (obj.mmp) { d.mmp = (d.mmp || 0) + obj.mmp; ent.mmp = (ent.mmp || 0) + obj.mmp; }
    if (obj.hpR) d.hpR = (d.hpR || 0) + obj.hpR;
    if (obj.mpR) d.mpR = (d.mpR || 0) + obj.mpR;
    if (obj.mdmg) d.magicDmg = (d.magicDmg || 0) + obj.mdmg;
    if (obj.extraMp) d.extraMp = (d.extraMp || 0) + obj.extraMp;
    if (obj.magicHit) d.magicHit = (d.magicHit || 0) + obj.magicHit;
    if (obj.atkSpdPct) d.atkSpdPct = (d.atkSpdPct || 0) + obj.atkSpdPct;
    if (obj.moveSpeedPct) d.moveSpeedPct = (d.moveSpeedPct || 0) + obj.moveSpeedPct;
    if (obj.hit) {
      if (isRangedWpn) d.rangedHit += obj.hit;
      else d.meleeHit += obj.hit;
    }
    if (obj.dmgBonus) {
      if (isRangedWpn) d.rangedDmg += obj.dmgBonus;
      else d.meleeDmg += obj.dmgBonus;
    }
    if (obj.meleeHit) d.meleeHit += obj.meleeHit;
    if (obj.rangedHit) d.rangedHit += obj.rangedHit;
    if (obj.meleeDmg) d.meleeDmg += obj.meleeDmg;
    if (obj.rangedDmg) d.rangedDmg += obj.rangedDmg;
    if (obj.meleeDmgPct) d.meleeDmgPct = (d.meleeDmgPct || 0) + obj.meleeDmgPct;
    if (obj.rangedDmgPct) d.rangedDmgPct = (d.rangedDmgPct || 0) + obj.rangedDmgPct;
    if (obj.extraHit) d.extraHit = (d.extraHit || 0) + obj.extraHit;
    if (obj.extraDmg) { d.meleeDmg += obj.extraDmg; d.rangedDmg += obj.extraDmg; }
    if (obj.mcrit) { d.meleeCrit = (d.meleeCrit || 0) + obj.mcrit; d.magicCrit = (d.magicCrit || 0) + obj.mcrit; }
    if (obj.mcritDmg) { d.meleeCritDmg = (d.meleeCritDmg || 0) + obj.mcritDmg; d.magicCritDmg = (d.magicCritDmg || 0) + obj.mcritDmg; }
    if (obj.rcrit) d.rangedCrit = (d.rangedCrit || 0) + obj.rcrit;
    if (obj.rcritDmg) d.rangedCritDmg = (d.rangedCritDmg || 0) + obj.rcritDmg;
    if (obj.resFire)  d.resFire  = (d.resFire || 0)  + obj.resFire;
    if (obj.resWater) d.resWater = (d.resWater || 0) + obj.resWater;
    if (obj.resWind)  d.resWind  = (d.resWind || 0)  + obj.resWind;
    if (obj.resEarth) d.resEarth = (d.resEarth || 0) + obj.resEarth;
    if (obj.resNone)  d.resNone  = (d.resNone || 0)  + obj.resNone;
    if (obj.weightCap) d._rsWeightCap = (d._rsWeightCap || 0) + obj.weightCap;
    if (obj.block && 'block' in d) d.block = Math.min(35, (d.block || 0) + obj.block);
    if (obj.thorns) { rc.nums.thorns += obj.thorns; if ('thornsDmg' in d) d.thornsDmg += obj.thorns; }
    if (obj.dmgReflect) { rc.nums.dmgReflect += obj.dmgReflect; if ('dmgReflect' in d) d.dmgReflect += obj.dmgReflect; }
    if (obj.dotMpRefund) { rc.nums.dotMpRefund += obj.dotMpRefund; if ('dotMpRefund' in d) d.dotMpRefund += obj.dotMpRefund; }
    if (obj.statusHealHp) { rc.nums.statusHealHp += obj.statusHealHp; if ('statusHealHp' in d) d.statusHealHp += obj.statusHealHp; }
    if (obj.physDrGated) { rc.nums.physDrGated += obj.physDrGated; if ('physDrGated' in d) d.physDrGated += obj.physDrGated; }
    if (obj.crushDr) { rc.nums.crushDr += obj.crushDr; if ('crushDr' in d) d.crushDr += obj.crushDr; }
    if (obj.abnormalResist) rc.abnormalResist = Math.min(100, rc.abnormalResist + obj.abnormalResist);
    if (obj.freezeResist) rc.freezeResist = Math.min(100, rc.freezeResist + obj.freezeResist);
    if (obj.sleepResist) rc.sleepResist = Math.min(100, rc.sleepResist + obj.sleepResist);
    if (obj.stunResist) rc.stunResist = Math.min(100, rc.stunResist + obj.stunResist);
    const numKeys = [
      'petDmgAll','petHitAll','petHpAll','petMdmgAll','petMpRAll',
      'summonDmg','summonHit','summonMdmg','potionBonus','weakHitBonus',
      'hitstunReduce','lowMpRegenBonus','aggroWeight','extraMpPerEn',
      'heavyBonusDmg','eleBonusDmgFlat','immParalyzeBonusDmg',
      'silencedBonusDmg','poisonedBonusDmg','slowedBonusDmg','frozenBonusDmg'
    ];
    for (const nk of numKeys) {
      if (obj[nk]) rc.nums[nk] = (rc.nums[nk] || 0) + obj[nk];
    }
  }

  let wpnDef = (ent.eq.wpn && DB.items[ent.eq.wpn.id]) || null;
  let isRangedHost = !!(wpnDef && (wpnDef.ranged || wpnDef.isBow));

  // 先依效能降冪排序，確保同名遺物石／詞綴只取最高 % 者生效（全身唯一防重複）
  entries.sort((a, b) => rsEffectivePowerPct(b.stone) - rsEffectivePowerPct(a.stone));

  for (const item of entries) {
    if (!item || !item.stone || !RELIC_STONE_META[item.stone.id]) continue;
    if (usedStoneIds.has(item.stone.id)) {
      rc.dupWarnings.push(`重複遺物石【${RELIC_STONE_META[item.stone.id].stoneName}】已略過（每種遺物全身限生效 1 顆）`);
      continue;
    }
    usedStoneIds.add(item.stone.id);
    if (item.host) {
      if (!activeStonesByHost.has(item.host)) activeStonesByHost.set(item.host, []);
      activeStonesByHost.get(item.host).push(item.stone);
    }

    let sc = rsComputeScaledStone(item.stone, item.mult);
    if (!sc) continue;
    _addStatObj(sc.stats, isRangedHost);
    // 🍀 v4.57 T1／T2 啟靈詞綴結算（13 種精選，帶全身總上限保護）
    let sub = rsComputeSubAffixBonus(item.stone, item.mult);
    if (sub && sub.val > 0) {
      let sv = sub.val;
      switch (sub.key) {
        case 'exp':       if (isMainOwner) subCapped.exp += sv; break;
        case 'gold':      if (isMainOwner) subCapped.gold += sv; break;
        case 'drop':      if (isMainOwner) subCapped.drop += sv; break;
        case 'movespd':   if (isMainOwner) subCapped.movespd += sv; break;
        case 'potion':    subCapped.potion += sv; break;
        case 'resist':    subCapped.resist += sv; break;
        case 'kill_hp':   rc.nums.killHealHp += sv; break;
        case 'kill_mp':   rc.nums.killHealMp += sv; break;
        case 'atkspd':    d.atkSpdPct = (d.atkSpdPct || 0) + sv; break;
        case 'hit_all':   d.meleeHit += sv; d.rangedHit += sv; d.magicHit = (d.magicHit || 0) + sv; break;
        case 'dmg_all':   d.meleeDmg += sv; d.rangedDmg += sv; d.magicDmg = (d.magicDmg || 0) + sv; break;
        case 'crit_all':  d.meleeCrit = (d.meleeCrit || 0) + sv; d.rangedCrit = (d.rangedCrit || 0) + sv; d.magicCrit = (d.magicCrit || 0) + sv; break;
        case 'all_stats': if (!d._rsEarlySixStatsApplied) { d.str += sv; d.dex += sv; d.con += sv; d.int += sv; d.wis += sv; d.cha += sv; } break;
      }
    }
    if (sc.raceDmg) {
      let rgKey = (typeof normalizeRaceTagKey === 'function') ? (normalizeRaceTagKey(sc.raceDmg.group) || sc.raceDmg.group) : sc.raceDmg.group;
      rc.racePctByGroup[rgKey] = Math.min(60, (rc.racePctByGroup[rgKey] || 0) + sc.raceDmg.pct);
    }
    if (sc.eleDmg) {
      rc.elePctByEle[sc.eleDmg.ele] = Math.min(60, (rc.elePctByEle[sc.eleDmg.ele] || 0) + sc.eleDmg.pct);
    }
    if (sc.vampPct > 0) rc.vampPct += sc.vampPct;

    // 專屬限定遺物石 → 啟動【古物昇華・神話共鳴】
    let asc = rsComputeExclusiveAscension(item.host, item.stone, item.mult);
    if (asc) {
      _addStatObj(asc.stats, isRangedHost);
      if (asc.hardSkinPenPct) _ascHardSkinPenSum += asc.hardSkinPenPct;
      if (asc.spellIgnoreMrPct) _ascSpellIgnMrSum += asc.spellIgnoreMrPct;
      if (asc.finalDmgPct) rc.exclFinalDmgPct += asc.finalDmgPct;
      if (asc.dmgReducePct) rc.dmgReducePct = Math.min(35, rc.dmgReducePct + asc.dmgReducePct);
    }

    let hostEn = (typeof capWpnEn === 'function' && item.host && item.host.en) ? capWpnEn(item.host.en) : ((item.host && item.host.en) || 0);
    let isWpnHost = !!(item.host && DB.items[item.host.id] && DB.items[item.host.id].type === 'wpn');
    let thisStoneHasProcAmp = false;

    // 跨裝備同名特效只取最高 % 生效
    if (!seenSpecialIds[sc.id]) {
      seenSpecialIds[sc.id] = true;
      let sp = sc.specials;
      let pr = sc.procs;
      let mu = sc.mults;

      if (sp.hardSkinPenPct) { _spHardSkinPens.push(sp.hardSkinPenPct); _maxSpHardSkinPen = Math.max(_maxSpHardSkinPen, sp.hardSkinPenPct); }
      if (sp.spellIgnoreMrPct) _maxSpSpellIgnMr = Math.max(_maxSpSpellIgnMr, sp.spellIgnoreMrPct);
      if (pr.qiguProc && !rc.qiguProc) rc.qiguProc = pr.qiguProc;
      if (sp.undeadImmune && !rc.undeadImmune) rc.undeadImmune = sp.undeadImmune;
      if (sp.dotCrit && 'dotCrit' in d) d.dotCrit = true;
      if (sp.noEvade && 'noEvade' in d) d.noEvade = true;
      if (sp.corrosiveJellySkin && 'corrosiveJellySkin' in d) d.corrosiveJellySkin = true;
      if (sp.charmOnHit && 'charmOnHit' in d) d.charmOnHit = true;
      if (sc.stats.hitstunReduce && 'hitstunReduce' in d) d.hitstunReduce += sc.stats.hitstunReduce;
      if (sc.stats.lowMpRegenBonus && 'lowMpRegenBonus' in d) d.lowMpRegenBonus += sc.stats.lowMpRegenBonus;
      if (sp.bossEncounterPct && 'bossEncounterPct' in d && !(ent && ent._allyName)) d.bossEncounterPct = Math.max(d.bossEncounterPct || 0, sp.bossEncounterPct);
      if (mu.poisonHealMult > 1 && 'poisonHealMult' in d) d.poisonHealMult = Math.max(d.poisonHealMult || 0, mu.poisonHealMult);
      if (sp.poisonResist) rc.poisonResist = Math.min(100, rc.poisonResist + sp.poisonResist);
      if (sp.freezeResist) rc.freezeResist = Math.min(100, rc.freezeResist + sp.freezeResist);
      if (sp.paralyzeResist) rc.paralyzeResist = Math.min(100, rc.paralyzeResist + sp.paralyzeResist);
      if (sp.sleepResist) rc.sleepResist = Math.min(100, rc.sleepResist + sp.sleepResist);
      if (sp.slowResist) { rc.slowResist = Math.min(100, rc.slowResist + sp.slowResist); if (sp.slowResist >= 100) d.immSlow = true; }
      if (sp.burnResist) rc.burnResist = Math.min(100, rc.burnResist + sp.burnResist);
      if (sp.blindResist) rc.blindResist = Math.min(100, rc.blindResist + sp.blindResist);
      if (sp.silenceResist) rc.silenceResist = Math.min(100, rc.silenceResist + sp.silenceResist);
      if (sp.stoneResist) rc.stoneResist = Math.min(100, rc.stoneResist + sp.stoneResist);

      if (sp.eff) rc.effSet[sp.eff] = true;
      if (typeof WAND_LIGHTARROW_IDS !== 'undefined' && WAND_LIGHTARROW_IDS.includes(sc.id)) {
        rc.wandResonanceScale = Math.max(rc.wandResonanceScale, Math.min(1, sc.p || 0.5));
      }
      if (pr.comboRate) rc.comboRate = Math.min(100, rc.comboRate + pr.comboRate);
      if (pr.rapidfire) rc.rapidfire = Math.min(100, Math.max(rc.rapidfire, pr.rapidfire));
      if (pr.pierceChance) rc.pierceChance = Math.min(100, Math.max(rc.pierceChance, pr.pierceChance));
      if (pr.heavyRatePct) rc.heavyRatePct = Math.max(rc.heavyRatePct, pr.heavyRatePct);
      if (pr.missGrazeRate) rc.missGrazeRate = Math.min(100, Math.max(rc.missGrazeRate, pr.missGrazeRate));
      if (pr.auraDmg) rc.auraDmgs.push({ id: sc.id, name: sc.meta.stoneName, auraDmg: pr.auraDmg });
      if (pr.auraSkill) rc.auraSkills.push({ id: sc.id, name: sc.meta.stoneName, auraSkill: pr.auraSkill });
      if (pr.castOnHurt) rc.castOnHurts.push({ id: sc.id, name: sc.meta.stoneName, castOnHurt: pr.castOnHurt });
      if (pr.hurtRapidfire) rc.hurtRapidfires.push({ id: sc.id, name: sc.meta.stoneName, rate: pr.hurtRapidfire.rate });
      if (pr.onDmgHeal) {
        rc.onDmgHeals.push(pr.onDmgHeal);
        if ('onDmgHeal' in d && !d.onDmgHeal) { d.onDmgHeal = pr.onDmgHeal.skId; d.onDmgHealCd = pr.onDmgHeal.cd; d.onDmgHealName = pr.onDmgHeal.name; }
      }
      if (pr.hurtExplode) {
        rc.nums.hurtExplode += pr.hurtExplode;
        if ('hurtExplode' in d) d.hurtExplode += pr.hurtExplode;
      }
      if (pr.instakillFull) {
        if ('instakillFull' in d) d.instakillFull += pr.instakillFull;
      }

      if (sp.bossLegendPower && sp.bossLegendPower.key) {
        rc.bossPowers[sp.bossLegendPower.key] = Object.assign({ stoneId: sc.id, p: sc.p }, sp.bossLegendPower);
        if (!rc.bossStoneIds.includes(sc.id)) rc.bossStoneIds.push(sc.id);
      }
      if (sp.eleConvert && sp.eleConvert.unlocked && !rc.eleConvert) rc.eleConvert = sp.eleConvert.ele;
      if (sp.wearerEle && !rc.wearerEle) { rc.wearerEle = sp.wearerEle; if ('wearerEle' in d && !d.wearerEle) d.wearerEle = sp.wearerEle; }
      if (sp.noBleed) { rc.flags.noBleed = true; if ('noBleed' in d) d.noBleed = true; }
      if (sp.fireNullify) { rc.flags.fireNullify = true; if ('fireNullify' in d) d.fireNullify = true; }
      if (sp.fullHpMpHalf) { rc.flags.fullHpMpHalf = true; if ('fullHpMpHalf' in d) d.fullHpMpHalf = true; }
      if (sp.critDmgLowHp) { rc.critDmgLowHp = sp.critDmgLowHp; if ('critDmgLowHp' in d && !d.critDmgLowHp) d.critDmgLowHp = sp.critDmgLowHp; }
      if (sp.partnerHit) {
        rc.partnerHit = Object.assign(rc.partnerHit || {}, sp.partnerHit);
        if ('partnerHit' in d) d.partnerHit = Object.assign(d.partnerHit || {}, sp.partnerHit);
      }
      if (sp.meleeHaste) { rc.nums.meleeHaste = Math.max(rc.nums.meleeHaste, sp.meleeHaste); if ('meleeHaste' in d) d.meleeHaste += sp.meleeHaste; }
      if (sp.polyAtkSpdPct) rc.nums.polyAtkSpdPct += sp.polyAtkSpdPct;
      if (sp.polyAllStats) rc.nums.polyAllStats += sp.polyAllStats;
      if (sp.killHealHp) rc.nums.killHealHp += sp.killHealHp;
      if (sp.killTeamHealPct) rc.nums.killTeamHealPct += sp.killTeamHealPct;
      if (sp.bossEncounterPct) rc.nums.bossEncounterPct += sp.bossEncounterPct;
      if (sp.swordStr) rc.nums.swordStr += sp.swordStr;
      if (sp.hardWear) rc.nums.hardWear += sp.hardWear;
      if (sp.hpOnHit) rc.nums.hpOnHit += sp.hpOnHit;
      if (sp.mpOnComboHit) rc.nums.mpOnComboHit += sp.mpOnComboHit;
      if (sp.mpOnHitAmt) rc.nums.mpOnHitAmt += sp.mpOnHitAmt;
      if (sp.slaughterHits) rc.nums.slaughterHits = Math.max(rc.nums.slaughterHits, sp.slaughterHits);
      if (sp.grazeDmgPct) rc.nums.grazeDmgPct = sp.grazeDmgPct;
      if (sp.mrPerWisScale) rc.nums.mrPerWisScale = Math.max(rc.nums.mrPerWisScale, sp.mrPerWisScale);
      if (sp.drPerEr) { rc.nums.drPerEr = sp.drPerEr; rc.nums.drPerErScale = sp.drPerErScale; }
      if (sp.lvDmgDiv) { rc.nums.lvDmgDiv = sp.lvDmgDiv; rc.nums.lvDmgScale = sp.lvDmgScale; }
      if (sp.lvHitDiv) { rc.nums.lvHitDiv = sp.lvHitDiv; rc.nums.lvHitScale = sp.lvHitScale; }
      if (sp.slowScaleDmgScale) rc.nums.slowScaleDmgScale = Math.max(rc.nums.slowScaleDmgScale, sp.slowScaleDmgScale);
      if (sp.hasteStrikeBonus) rc.nums.hasteStrikeBonus += sp.hasteStrikeBonus;
      if (sp.darkCritMorph) rc.darkCritMorph = sp.darkCritMorph;
      if (Array.isArray(sp.counterEles)) {
        for (const ce of sp.counterEles) { if (ce && !rc.counterEles.includes(ce)) rc.counterEles.push(ce); }
      }
      if (Array.isArray(sp.grantSkills)) {
        for (const gs of sp.grantSkills) { if (!rc.grantSkills.includes(gs)) rc.grantSkills.push(gs); }
      }
      for (const fk in sp) {
        if (sp[fk] === true) rc.flags[fk] = true;
      }

      if (mu.skillDmgMultMap) {
        for (let skKey in mu.skillDmgMultMap) {
          rc.skillDmgMultMap[skKey] = Math.max(rc.skillDmgMultMap[skKey] || 1, mu.skillDmgMultMap[skKey]);
        }
      }
      if (mu.eleWpnMult) { rc.eleWpnMult = mu.eleWpnMult; if ('eleWpnMult' in d && !d.eleWpnMult) d.eleWpnMult = mu.eleWpnMult; }
      if (mu.petSkillDmgMult > 1) rc.multNums.petSkillDmgMult = Math.max(rc.multNums.petSkillDmgMult, mu.petSkillDmgMult);
      if (mu.groupHealMult > 1) rc.multNums.groupHealMult = Math.max(rc.multNums.groupHealMult, mu.groupHealMult);
      if (mu.poisonMult > 1) rc.multNums.poisonMult = Math.max(rc.multNums.poisonMult, mu.poisonMult);
      if (mu.poisonHealMult > 1) rc.multNums.poisonHealMult = Math.max(rc.multNums.poisonHealMult, mu.poisonHealMult);
      if (mu.firePrisonMult > 1) rc.multNums.firePrisonMult = Math.max(rc.multNums.firePrisonMult, mu.firePrisonMult);
      if (mu.autoCastDmgMult > 1) rc.multNums.autoCastDmgMult = Math.max(rc.multNums.autoCastDmgMult, mu.autoCastDmgMult);
      if (mu.autoCastMpMult > 1) rc.multNums.autoCastMpMult = Math.max(rc.multNums.autoCastMpMult, mu.autoCastMpMult);

      let procAmpMult = thisStoneHasProcAmp ? 1.35 : 1;
      if (Object.keys(pr).length) rc.procs.push({ id: sc.id, name: sc.meta.stoneName, p: sc.p, hostEn: isWpnHost ? hostEn : 0, hostUid: item.host ? item.host.uid : null, procAmpMult, procs: pr, specials: sp });
      if (Object.keys(mu).length) rc.mults.push(mu);
      if (Object.keys(sp).length) rc.specials.push(sp);
    }
  }

  // 🛡️ v4.62.0 硬皮 2.0 遺物石 A 群組：已套副手×0.5 後由高至低取 100%/50%/25%（第 4 顆 0%），專屬昇華限 +6 一次，群上限 52；破魔抗對齊 SPELL_IGNMR_CAP (56%)
  let _ascHsPts = (_ascHardSkinPenSum > 0) ? 6 : 0;
  let _hsGroupPts = 0;
  if (_spHardSkinPens.length > 0) {
    _spHardSkinPens.sort((a, b) => b - a);
    const _decayW = [1.0, 0.5, 0.25];
    for (let _i = 0; _i < Math.min(3, _spHardSkinPens.length); _i++) {
      _hsGroupPts += _spHardSkinPens[_i] * _decayW[_i];
    }
  }
  rc.hardSkinPenPts = Math.min(typeof HS2 !== 'undefined' ? HS2.RELIC_GROUP_CAP : 52, Math.floor(_hsGroupPts + _ascHsPts));
  rc.hardSkinPenPct = rc.hardSkinPenPts;
  rc.rawHardSkinPenSum = rc.hardSkinPenPts;
  rc.spellIgnoreMrPct = Math.min(typeof SPELL_IGNMR_CAP === 'number' ? SPELL_IGNMR_CAP : 56, _maxSpSpellIgnMr + _ascSpellIgnMrSum);

  // 🍀 v4.57 套用 T1／T2 啟靈詞綴之有上限項目（防全身疊滿數值失控）
  if (subCapped.exp > 0)     rc.nums.bonusExpPct  = Math.min(RELIC_T12_SUB_AFFIXES.exp.cap, subCapped.exp);
  if (subCapped.gold > 0)    rc.nums.bonusGoldPct = Math.min(RELIC_T12_SUB_AFFIXES.gold.cap, subCapped.gold);
  if (subCapped.drop > 0)    rc.nums.bonusDropPct = Math.min(RELIC_T12_SUB_AFFIXES.drop.cap, subCapped.drop);
  if (subCapped.movespd > 0) d.moveSpeedPct = (d.moveSpeedPct || 0) + Math.min(RELIC_T12_SUB_AFFIXES.movespd.cap, subCapped.movespd);
  if (subCapped.potion > 0)  rc.nums.potionBonus = (rc.nums.potionBonus || 0) + Math.min(RELIC_T12_SUB_AFFIXES.potion.cap, subCapped.potion);
  if (subCapped.resist > 0)  rc.abnormalResist = Math.min(100, rc.abnormalResist + Math.min(RELIC_T12_SUB_AFFIXES.resist.cap, subCapped.resist));

  // 🐉 v4.65.2 六龍遺物石共鳴（2/4/6 件，同龍最多計 1 魂，不突破 50% 減傷與 100% 標籤紅線）
  let _sd = (typeof rsGetSixDragonsStatus === 'function') ? rsGetSixDragonsStatus(ent) : null;
  ent._sixDragons = _sd;
  d._sixDragons = _sd;
  if (_sd && _sd.count >= 2 && !ent.classicMode) {
    let _resAdd = _sd.count >= 6 ? 25 : 10;
    d.resFire  = (d.resFire  || 0) + _resAdd;
    d.resWater = (d.resWater || 0) + _resAdd;
    d.resWind  = (d.resWind  || 0) + _resAdd;
    d.resEarth = (d.resEarth || 0) + _resAdd;
    d.meleeHit = (d.meleeHit || 0) + 5;
    d.rangedHit = (d.rangedHit || 0) + 5;
    d.magicHit = (d.magicHit || 0) + 5;
    if (_sd.count >= 4) {
      let _dmgPctAdd = _sd.count >= 6 ? 18 : 8;
      let _mdmgAdd = _sd.count >= 6 ? 9 : 4;
      d.meleeDmgPct  = (d.meleeDmgPct  || 0) + _dmgPctAdd;
      d.rangedDmgPct = (d.rangedDmgPct || 0) + _dmgPctAdd;
      d.magicDmg = (d.magicDmg || 0) + _mdmgAdd;
      d.dr = (d.dr || 0) + 6;
      d.mr = (d.mr || 0) + 15;
      d.mhp = (d.mhp || 0) + 300;
      ent.mhp = (ent.mhp || 0) + 300;
    }
    if (_sd.count >= 6) {
      rc.flags.sixDragonBreath = true;
    }
  }

  // 評估全身各裝備已啟動的【符文之語】（只用唯一有效石頭計算；同名組合全身限生效 1 組）
  if (ent.eq) {
    for (let sl in ent.eq) {
      let host = ent.eq[sl];
      if (!host) continue;
      let effStones = activeStonesByHost.get(host) || [];
      let rws = rsEvalHostRunewords({ ...host, relicStones: effStones });
      for (const rw of rws) {
        if (usedRunewordIds.has(rw.id)) {
          rc.dupWarnings.push(`重複符文之語【${rw.name}】已略過（每種組合全身限生效 1 組）`);
          continue;
        }
        usedRunewordIds.add(rw.id);
        rc.runewords[rw.id] = rw;
        rc.runewordList.push(rw);
      }
    }
  }
  if (rc.runewords.rw_arcane_ward) {
    d.mr += 20;
    rc.magicDmgReducePct = Math.min(40, rc.magicDmgReducePct + 12);
  }
  if (rc.runewords.rw_swift_hunt) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 12;
  }
  if (rc.runewords.rw_blood_pierce && rc.vampPct > 0) {
    rc.vampPct = +(rc.vampPct * 1.5).toFixed(4);
  }
  if (rc.runewords.rw_plague_spread) {
    rc.flags.dotCrit = true;
    if ('dotCrit' in d) d.dotCrit = true;
  }
  ent._rsCombat = rc;
}

function rsMobMatchesRaceGroup(mob, groupKey) {
  if (!mob) return false;
  if (typeof mobHasRaceTag === 'function') return mobHasRaceTag(mob, groupKey);
  if (!mob.race || !RELIC_RACE_GROUPS[groupKey]) return false;
  return RELIC_RACE_GROUPS[groupKey].races.has(mob.race);
}

// 精準匹配 raceBonus / raceFlat / raceDr：細分種族名（如「蜘蛛」「動物」「拉斯塔巴德」）僅精確比對，避免無意擴張成整大族；正式大族 key（如 'dragon'/'divine'）才套用統一種族匹配
function rsRaceSpecMatches(mob, want) {
  if (!mob || !want) return false;
  if (mob.race === want) return true;
  if (typeof MONSTER_TAG_DEFS !== 'undefined' && MONSTER_TAG_DEFS[want] && MONSTER_TAG_DEFS[want].layer === 'race' && typeof mobHasRaceTag === 'function') {
    return mobHasRaceTag(mob, want);
  }
  return false;
}

// 🏷️ v4.65 選項 2 統一標籤增傷桶：種族標籤＋屬性標籤＋專屬昇華合併加算，>60% 折半遞減、硬上限 100%；建築豁免種族／屬性增傷（保留專屬昇華）
function rsGetTargetDmgMult(attacker, target) {
  if (!attacker || !attacker._rsCombat || !target) return 1.0;
  let rc = attacker._rsCombat;
  let mobTags = (typeof getMobTags === 'function') ? getMobTags(target) : null;
  let m = 1.0;

  let racePct = 0;
  let elePct = 0;
  if (!mobTags || !mobTags.noTagBonus) {
    if (mobTags && mobTags.race) {
      racePct = rc.racePctByGroup[mobTags.race] || 0;
    } else {
      for (let g in rc.racePctByGroup) {
        if (rsMobMatchesRaceGroup(target, g)) racePct += rc.racePctByGroup[g];
      }
    }
    let eleKey = (mobTags && mobTags.ele) ? mobTags.ele : (target.e || 'none');
    elePct = (eleKey && eleKey !== 'none' && rc.elePctByEle[eleKey]) ? rc.elePctByEle[eleKey] : 0;
  }
  let rawTagPct = racePct + elePct + (rc.exclFinalDmgPct || 0);
  let effTagPct = (typeof calcEffectiveTagDmgPct === 'function')
    ? calcEffectiveTagDmgPct(rawTagPct)
    : (rawTagPct <= 60 ? rawTagPct : Math.min(100, 60 + (rawTagPct - 60) * 0.5));
  if (effTagPct > 0) m *= (1 + effTagPct / 100);

  let hs = (typeof getMobHardSkinBase === 'function') ? getMobHardSkinBase(target) : ((target && (target.hardSkinMax || target.hardSkin)) || 0);
  for (let mu of rc.mults) {
    if (mu.fullHpMult > 1 && target.curHp === target.hp) m *= mu.fullHpMult;
    if (mu.hardSkinMult > 1 && hs > 0) m *= mu.hardSkinMult;
    if (mu.softMult > 1 && hs <= 0) m *= mu.softMult;
    if (!(mobTags && mobTags.noTagBonus) && mu.raceBonus && rsRaceSpecMatches(target, mu.raceBonus.race)) m *= mu.raceBonus.mult;
  }
  let nowT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  // ⚡ 符文之語【極寒碎雷】：對緩速／冰凍／潮濕敵人全傷害 +25%
  if (rc.runewords && rc.runewords.rw_frost_storm) {
    if ((target.st && (target.st.slow > 0 || target.st.freeze > 0)) || (target._wetUntil || 0) > nowT) m *= 1.25;
  }
  return m;
}

function rsHasWandResonance(ent) {
  return !!(ent && ent._rsCombat && ent._rsCombat.wandResonanceScale > 0);
}
function rsGetWandResonanceScale(ent) {
  return (ent && ent._rsCombat && ent._rsCombat.wandResonanceScale) || 0;
}

function rsGetHardSkinIgnorePct(ent) {
  return (ent && ent._rsCombat && ent._rsCombat.hardSkinPenPct) ? (ent._rsCombat.hardSkinPenPct / 100) : 0;
}

function rsGetSpellIgnoreMrPct(ent) {
  return (ent && ent._rsCombat && ent._rsCombat.spellIgnoreMrPct) ? ent._rsCombat.spellIgnoreMrPct : 0;
}

function rsGetDmgTakenMult(ent) {
  if (!ent || !ent._rsCombat) return 1.0;
  let rc = ent._rsCombat;
  // 嚴格維持通用遺物石減傷上限 50%（raceDr 由 js/04 raceDrMult 單點乘算，避免重複套用）
  let pct = Math.min(50, rc.dmgReducePct || 0);
  return pct > 0 ? Math.max(0.5, 1 - pct / 100) : 1.0;
}

function rsStatusResistBonus(ent, kind) {
  if (!ent || !ent._rsCombat) return 0;
  let rc = ent._rsCombat;
  let b = rc.abnormalResist || 0;
  if (kind === 'poison') b += (rc.poisonResist || 0);
  else if (kind === 'freeze') b += (rc.freezeResist || 0);
  else if (kind === 'paralyze') b += (rc.paralyzeResist || 0);
  else if (kind === 'sleep') b += (rc.sleepResist || 0);
  else if (kind === 'slow') b += (rc.slowResist || 0);
  else if (kind === 'burn' || kind === 'scald') b += (rc.burnResist || 0);
  else if (kind === 'blind') b += (rc.blindResist || 0);
  else if (kind === 'silence') b += (rc.silenceResist || 0);
  else if (kind === 'stone') b += (rc.stoneResist || 0);
  else if (kind === 'stun') b += (rc.stunResist || 0);
  return Math.min(100, b);
}

function rsGetVampPct(ent) {
  return (ent && ent._rsCombat && ent._rsCombat.vampPct) ? ent._rsCombat.vampPct : 0;
}

function _rsCastFreeSkillOnTarget(ent, target, skId, en, wpnDef) {
  if (!ent || !target || target.curHp <= 0 || target._dead) return;
  if (typeof player !== 'undefined' && ent === player) {
    if (typeof procFreeMagicSkill === 'function') procFreeMagicSkill(target, skId, en || 0, false, wpnDef);
  } else if (typeof allyProcFreeMagicSkill === 'function') {
    allyProcFreeMagicSkill(ent, target, skId, en || 0, false, wpnDef);
  }
}

function _rsCastWeaponSpellScaled(ent, target, sp, en, dmgScale, stoneName) {
  if (!ent || !target || target.curHp <= 0 || target._dead) return;
  let scaledSp = Object.assign({}, sp);
  let _s = Math.max(0.25, dmgScale || 1);
  if (Array.isArray(sp.dice)) {
    scaledSp.dice = [Math.max(1, Math.round(sp.dice[0] * _s)), sp.dice[1]];
  }
  if (sp.flat) scaledSp.flat = Math.max(1, Math.round(sp.flat * _s));
  if (ent && ent._rsCombat && ent._rsCombat.procs.some(x => x.procs && x.procs.judgmentThunder && x.procs.judgmentThunder.requireWpn === (ent.eq && ent.eq.wpn && ent.eq.wpn.id))) {
    let jt = ent._rsCombat.procs.find(x => x.procs && x.procs.judgmentThunder).procs.judgmentThunder;
    scaledSp = Object.assign({}, jt, { dice: [Math.max(1, Math.round(jt.dice[0] * _s)), jt.dice[1]], flat: Math.max(1, Math.round((jt.flat || 0) * _s)) });
  }
  if (typeof player !== 'undefined' && ent === player) {
    if (typeof procWeaponSpell === 'function') procWeaponSpell(target, scaledSp, en || 0);
  } else if (typeof allyProcWeaponSpell === 'function') {
    allyProcWeaponSpell(ent, target, scaledSp, en || 0);
  }
}

function _rsPhysProcDmg(m, raw, atk, isMelee, ele) {
  if (!m || !Number.isFinite(raw) || raw <= 0) return 0;
  let d = Math.max(1, Math.floor(raw));
  if (typeof egProcessMobIncomingDmg === 'function') {
    return Math.max(0, Math.floor(egProcessMobIncomingDmg(m, d, atk, !!isMelee, ele || 'none', false, { isMagic: false, noReflect: true })) || 0);
  }
  if (typeof bossApplyResilienceCap === 'function') return Math.max(0, Math.floor(bossApplyResilienceCap(m, d)) || 0);
  return d;
}

function _rsCastDualSkillScaled(ent, target, ds, en, dmgScale, stoneName) {
  if (!ent || !ds || !Array.isArray(ds.parts) || typeof mapState === 'undefined') return;
  let _isPlayer = (typeof player !== 'undefined' && ent === player);
  let _d = ent.d || {};
  let _t = (target && target.curHp > 0 && !target._dead) ? target : mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
  if (!_t) return;
  let _s = Math.max(0.25, dmgScale || 1);
  let total = 0, partLogs = [];
  for (const part of ds.parts) {
    let [cnt, sides, ele] = part;
    let rolled = 0;
    for (let i = 0; i < cnt; i++) rolled += 1 + Math.floor(Math.random() * sides);
    let coef = (typeof magicDamageCoef === 'function') ? magicDamageCoef(_d, (typeof magicAttrDefense === 'function' ? magicAttrDefense(_t, ele) : 0), 5) : 1;
    let mrF = (typeof mrMult === 'function') ? mrMult((_t.st && _t.st.mrhalf > 0) ? (_t.mr / 2) : (_t.mr || 0)) : 1;
    let ecF = (typeof elementCounterMult === 'function') ? elementCounterMult(ele, _t.e) : 1;
    let frF = (typeof fragileMult === 'function') ? fragileMult(_t) : 1;
    let baseD = (typeof magicBaseDamage === 'function') ? magicBaseDamage(rolled, _d, 0, true) : rolled;
    let pd = Math.max(1, Math.floor(baseD * coef * mrF * ecF * frF * _s));
    total += pd;
    partLogs.push(`${pd}(${ele === 'earth' ? '地' : '火'})`);
  }
  if (total > 0) {
    let _dualEle = ds.parts[1] ? ds.parts[1][2] : 'fire';
    total = (typeof resolveProcDmg === 'function') ? resolveProcDmg(_t, total, ent, _dualEle) : total;
  }
  if (total > 0) {
    _t.curHp -= total;
    _t.justHit = ds.parts[1] ? ds.parts[1][2] : 'fire';
    _t._spellHurt = true;
    if (typeof mobWake === 'function') mobWake(_t);
    if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(_t, total, 'magic');
    if (typeof _dpsAdd === 'function' && !_isPlayer && typeof _dpsAllySrc === 'function') _dpsAdd(_dpsAllySrc(ent), total);
    if (typeof logCombat === 'function') {
      let who = _isPlayer ? '' : `協力·${ent._allyName || '傭兵'}·`;
      logCombat(`<span class="font-bold text-amber-300">【${who}${stoneName || ds.skn}】</span>雙重元素轟擊 <span class="${typeof getMobColor === 'function' ? getMobColor(_t.lv) : ''}">${_t.n}</span> [${partLogs.join(' + ')}] 共 ${total} 點傷害！`, 'player-special');
    }
    if (_t.curHp <= 0 && !_t._dead && typeof killMob === 'function') {
      let ri = mapState.mobs.findIndex(x => x && x.uid === _t.uid);
      if (ri !== -1) killMob(ri);
    }
  }
}

function rsOnBasicHit(ent, target, dmg, isRanged, ctx) {
  if (!ent || !ent._rsCombat || !target || target.curHp <= 0 || target._dead) return;
  let rc = ent._rsCombat;
  let isPlayer = (typeof player !== 'undefined' && ent === player);
  let isClassic = !!(ent.classicMode || (typeof player !== 'undefined' && player && player.classicMode));
  let nowTick = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  let wpnInst = ent.eq && ent.eq.wpn;
  let hostEn = (typeof capWpnEn === 'function' && wpnInst) ? capWpnEn(wpnInst.en || 0) : 0;
  let wpnEnMult = (typeof wpnEnFinalMult === 'function' && wpnInst) ? wpnEnFinalMult(wpnInst) : 1;
  let who = isPlayer ? '' : `協力·${ent._allyName || '傭兵'}·`;
  let dpsSrc = isPlayer ? 'player' : (typeof _dpsAllySrc === 'function' ? _dpsAllySrc(ent) : 'mercenary');

  const _checkKill = (m) => {
    if (!m || m.curHp > 0 || m._dead) return true;
    if (typeof killMob === 'function' && typeof mapState !== 'undefined') {
      let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid);
      if (ri !== -1) killMob(ri);
    }
    return true;
  };

  for (let pRec of rc.procs) {
    if (target.curHp <= 0 || target._dead) break;
    let pr = pRec.procs;
    let origDef = DB.items[pRec.id] || { n: pRec.name };
    let rateEn = pRec.hostEn || hostEn;
    let amp = pRec.procAmpMult || 1;

    if (pr.onHitEleDmg && Math.random() * 100 < pr.onHitEleDmg.rate * amp) {
      let ed = (typeof resolveProcDmg === 'function') ? resolveProcDmg(target, pr.onHitEleDmg.dmg, ent, pr.onHitEleDmg.ele) : pr.onHitEleDmg.dmg;
      if (ed > 0) {
        target.curHp -= ed; target.justHit = pr.onHitEleDmg.ele;
        if (typeof mobWake === 'function') mobWake(target);
        if (typeof logCombat === 'function') logCombat(`<span class="text-cyan-300 font-bold">【${who}${pRec.name}】</span>觸發元素追傷 <b>${ed}</b> 點！`, 'player-special');
        if (target.curHp <= 0) { _checkKill(target); return; }
      }
    }

    if (pr.procSkill) {
      let r1 = (pr.procSkill.rate + ((pr.procSkill.ratePerEn || 0) * rateEn)) * amp;
      if (Math.random() * 100 < r1) {
        _rsCastFreeSkillOnTarget(ent, target, pr.procSkill.skId, rateEn, origDef);
        if (target.curHp <= 0) { _checkKill(target); return; }
      }
    }

    if (pr.procSkill2 && pr.procSkill2.skId && Math.random() * 100 < pr.procSkill2.rate * amp) {
      _rsCastFreeSkillOnTarget(ent, target, pr.procSkill2.skId, rateEn, origDef);
      if (target.curHp <= 0) { _checkKill(target); return; }
    }

    if (pr.spellProc && pr.spellProc.sp) {
      let rsRate = (pr.spellProc.rate + ((pr.spellProc.ratePerEn || 0) * rateEn)) * amp;
      if (Math.random() * 100 < rsRate) {
        _rsCastWeaponSpellScaled(ent, target, pr.spellProc.sp, rateEn, pr.spellProc.dmgScale, pRec.name);
        if (target.curHp <= 0) { _checkKill(target); return; }
      }
    }

    if (pr.procDualSkill && Math.random() * 100 < pr.procDualSkill.rate * amp) {
      _rsCastDualSkillScaled(ent, target, pr.procDualSkill, rateEn, pr.procDualSkill.dmgScale, pRec.name);
      if (target.curHp <= 0) { _checkKill(target); return; }
    }

    if (pr.procFireSkillRate && Math.random() * 100 < pr.procFireSkillRate * amp) {
      let _fp = ['sk_fire_arrow', 'sk_fireball', 'sk_firestorm', 'sk_blaze'];
      let _fPick = _fp[Math.floor(Math.random() * _fp.length)];
      _rsCastFreeSkillOnTarget(ent, target, _fPick, rateEn, origDef);
      if (target.curHp <= 0) { _checkKill(target); return; }
    }

    if (pr.onHitCastSkill && nowTick >= (ent['_rsOhc_' + pRec.id] || 0)) {
      ent['_rsOhc_' + pRec.id] = nowTick + (pr.onHitCastSkill.cdSec || 5) * 10;
      _rsCastFreeSkillOnTarget(ent, target, pr.onHitCastSkill.skId, rateEn, origDef);
      if (target.curHp <= 0) { _checkKill(target); return; }
    }

    if (pr.procHealSkill && Math.random() * 100 < pr.procHealSkill.rate * amp) {
      let hsk = DB.skills && DB.skills[pr.procHealSkill.skId];
      if (hsk && typeof rollHealingSpell === 'function') {
        let amt = Math.max(1, Math.round(rollHealingSpell(hsk, ent.d || {}, ent, ent) * (pRec.p || 1)));
        let _curH = isPlayer ? (ent.hp || 0) : (ent.curHp || 0);
        let _ovH = Math.max(0, _curH + amt - (ent.mhp || 1));
        if (isPlayer) ent.hp = Math.min(ent.mhp || 1, _curH + amt);
        else ent.curHp = Math.min(ent.mhp || 1, _curH + amt);
        if (_ovH > 0) rsAddOverhealShield(ent, _ovH);
        if (typeof logCombat === 'function') logCombat(`<span class="text-emerald-300 font-bold">【${who}${pRec.name}】</span>觸發【${hsk.n}】恢復 ${amt} HP。`, 'heal');
      }
    }

    if (pr.procHealFlat && (dmg || 0) > 0 && Math.random() * 100 < pr.procHealFlat.rate * amp) {
      let hAmt = pr.procHealFlat.hp;
      let _curH = isPlayer ? (ent.hp || 0) : (ent.curHp || 0);
      let _ovH = Math.max(0, _curH + hAmt - (ent.mhp || 1));
      if (isPlayer) ent.hp = Math.min(ent.mhp || 1, _curH + hAmt);
      else ent.curHp = Math.min(ent.mhp || 1, _curH + hAmt);
      if (_ovH > 0) rsAddOverhealShield(ent, _ovH);
      if (typeof logCombat === 'function') logCombat(`<span class="text-emerald-300 font-bold">【${who}${pRec.name}】</span>恢復 ${hAmt} HP。`, 'heal');
    }

    if (pr.selfBuffProc && pr.selfBuffProc.skId && Math.random() * 100 < pr.selfBuffProc.rate * amp) {
      let bsk = DB.skills && DB.skills[pr.selfBuffProc.skId];
      if (bsk && ent.buffs) {
        let durTicks = (bsk.dur || 16) * 10;
        let needRecompute = !(ent.buffs[pr.selfBuffProc.skId] > 0);
        ent.buffs[pr.selfBuffProc.skId] = Math.max(ent.buffs[pr.selfBuffProc.skId] || 0, durTicks);
        if (typeof logCombat === 'function') logCombat(`<span class="text-amber-300 font-bold">【${who}${pRec.name}】</span>庇護觸發【${bsk.n}】！`, 'player-special');
        if (needRecompute && isPlayer && typeof calcStats === 'function') calcStats();
      }
    }

    if (pr.procStatusSkill && Math.random() * 100 < pr.procStatusSkill.rate) {
      if (typeof applyWeaponProcStatusSkill === 'function') applyWeaponProcStatusSkill(target, pr.procStatusSkill, `${who}${pRec.name}`);
      else if (typeof applyMobStatus === 'function') {
        let sk = DB.skills && DB.skills[pr.procStatusSkill.skId];
        if (sk && sk.status) applyMobStatus(target, sk.status, `${who}${pRec.name}`);
      }
    }

    if (pr.procPoison && typeof applyWeaponProcPoison === 'function') {
      applyWeaponProcPoison(target, pr.procPoison, wpnEnMult, dpsSrc);
    }

    if (pr.procPoisonPct && (dmg || 0) > 0) {
      if (!target.st && typeof newMobStatus === 'function') target.st = newMobStatus();
      if (target.st) {
        let _ppd = Math.max(1, Math.floor(dmg * (pr.procPoisonPct.pct || 50) / 100));
        target.st.poison = (pr.procPoisonPct.dur || 6) * 10;
        target.st.poisonTick = 10;
        target.st.poisonStacks = 1;
        target.st.poisonUnit = Math.max(target.st.poisonUnit || 0, _ppd);
        target.st.poisonDmg = target.st.poisonUnit;
        target.st.poisonSrc = dpsSrc;
      }
    }

    if (pr.procBurn) {
      let ok = pr.procBurn.magicHit
        ? (isPlayer ? (typeof abnormalMagicHit === 'function' ? abnormalMagicHit(target) : true) : (typeof allyAbnormalMagicHit === 'function' ? allyAbnormalMagicHit(ent, target) : true))
        : (pr.procBurn.rate == null || Math.random() * 100 < pr.procBurn.rate);
      if (ok) {
        target._burnDot = { left: (pr.procBurn.dur || 6) * 10, dmg: pr.procBurn.dmg || 10, tick: (pr.procBurn.tick || 1) * 10 };
      }
    }

    if (pr.procInstakill && !isClassic && typeof tryInstakill === 'function' && typeof mapState !== 'undefined') {
      let pk = pr.procInstakill;
      let preHp = target.curHp + (dmg || 0);
      let okLv = !pk.maxLv || (target.lv || 1) <= pk.maxLv;
      let okHard = !pk.hardOnly || (target.hardSkinMax || 0) > 0;
      let okBelow = !pk.hpBelow || preHp <= Math.max(1, Math.floor((target.hp || 1) * pk.hpBelow));
      if (okLv && okHard && okBelow) {
        let mobHpMax = target.hp || 1;
        let ri = mapState.mobs.findIndex(m => m && m.uid === target.uid);
        if (ri !== -1 && tryInstakill(target, { p: pk.p, tag: pk.tag || null }, `${who}${pRec.name}`, ri)) {
          if (pk.healPct) {
            let hAdd = Math.max(1, Math.floor(mobHpMax * pk.healPct));
            if (isPlayer) ent.hp = Math.min(ent.mhp || 1, (ent.hp || 0) + hAdd);
            else ent.curHp = Math.min(ent.mhp || 1, (ent.curHp || 0) + hAdd);
          }
          if (pk.hasteSec) {
            if (isPlayer) {
              let _wasCf = (ent._crushFuryUntil || 0) > nowTick;
              ent._crushFuryUntil = Math.max(ent._crushFuryUntil || 0, nowTick + pk.hasteSec * 10);
              if (!_wasCf && typeof calcStats === 'function') calcStats();
            } else {
              ent._crushFuryTicks = Math.max(ent._crushFuryTicks || 0, pk.hasteSec * 10);
            }
          }
          return;
        }
      }
    }

    if (pr.stoneInstakill && target.st && target.st.stone > 0 && Math.random() * 100 < pr.stoneInstakill.rate && typeof tryInstakill === 'function' && typeof mapState !== 'undefined') {
      let ri = mapState.mobs.findIndex(m => m && m.uid === target.uid);
      if (ri !== -1 && tryInstakill(target, { p: 1, tag: null }, `${who}${pRec.name}`, ri)) return;
    }

    if (pr.instakillFull && (target.curHp + (dmg || 0) >= target.hp) && typeof tryInstakill === 'function' && typeof mapState !== 'undefined') {
      let ri = mapState.mobs.findIndex(m => m && m.uid === target.uid);
      if (ri !== -1 && tryInstakill(target, { p: pr.instakillFull, tag: null }, `${who}${pRec.name}`, ri)) return;
    }

    if (pr.dragonStrike && Math.random() * 100 < pr.dragonStrike.rate && typeof mapState !== 'undefined') {
      let _dStr = Math.max(1, Math.floor((ent.d && ent.d.str) || 1));
      let _dsMobs = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
      if (_dsMobs.length && typeof logCombat === 'function') logCombat(`<span class="font-bold text-red-300">【${who}${pRec.name}·龍的一擊】</span>龍魂咆哮！`, 'player-special');
      _dsMobs.forEach(m => {
        if (!m || m.curHp <= 0 || m._dead) return;
        let _d = Math.max(1, Math.floor(((typeof roll === 'function' ? roll(3, _dStr) : (_dStr * 2)) + 30) * pr.dragonStrike.dmgScale * (typeof fragileMult === 'function' ? fragileMult(m) : 1)));
        _d = _rsPhysProcDmg(m, _d, ent, true, 'none');
        if (_d <= 0) return;
        m.curHp -= _d; if (typeof mobWake === 'function') mobWake(m);
        if (m.curHp <= 0) _checkKill(m);
      });
    }

    if (pr.dragonSlayStrike && Math.random() * 100 < pr.dragonSlayStrike.rate && typeof mapState !== 'undefined') {
      let dsc = pr.dragonSlayStrike;
      let _dss = Math.max(1, Math.floor(((ent.d && ent.d.str) || 0) + ((ent.d && ent.d.dex) || 0) + ((ent.d && ent.d.con) || 0)));
      let _dts = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
      if (_dts.length && typeof logCombat === 'function') logCombat(`<span class="font-bold text-amber-300">【${who}${pRec.name}·滅龍的一擊】</span>龍魂斬擊橫掃！`, 'player-special');
      _dts.forEach(m => {
        if (!m || m.curHp <= 0 || m._dead) return;
        let _d = (typeof roll === 'function' ? roll(dsc.dice || 5, _dss) : _dss * 3) + (dsc.flat || 60);
        if (typeof isDragonMob === 'function' ? isDragonMob(m) : (m.race === '龍')) _d *= (dsc.dragonMult || 3);
        _d = Math.max(1, Math.floor(_d * dsc.dmgScale * (typeof fragileMult === 'function' ? fragileMult(m) : 1)));
        _d = _rsPhysProcDmg(m, _d, ent, true, 'none');
        if (_d <= 0) return;
        m.curHp -= _d; if (typeof mobWake === 'function') mobWake(m);
        if (m.curHp <= 0) _checkKill(m);
      });
    }

    if (pr.traumaProc && Math.random() * 100 < pr.traumaProc.pct) {
      let tp = pr.traumaProc;
      let curS = (target._trauma && target._trauma.until > nowTick) ? target._trauma.s : 0;
      target._trauma = { s: Math.min(tp.maxStacks || 2, curS + 1), dmg: tp.dmg || 5, until: nowTick + (tp.dur || 6) * 10 };
    }

    if (pr.strawCurse && Math.random() * 100 < pr.strawCurse.rate) {
      if (!target.st && typeof newMobStatus === 'function') target.st = newMobStatus();
      if (target.st) target.st.strawCurse = Math.max(target.st.strawCurse || 0, pr.strawCurse.stacks || 3);
    }

    if (pr.onHitEleVuln && pr.onHitEleVuln.unlocked && pr.onHitEleVuln.ele === 'fire') {
      target._fireVulnUntil = nowTick + 30;
    }

    if (pr.onHitWet && pr.onHitWet.unlocked) {
      target._wetUntil = nowTick + 100;
    }

    if (pr.windbladeProc && Math.random() * 100 < pr.windbladeProc.rate) {
      target.bleeds = target.bleeds || [];
      target._bleedCap = Math.max(target._bleedCap || 0, 5);
      while (target.bleeds.length >= target._bleedCap) target.bleeds.shift();
      target.bleeds.push({ dmg: pr.windbladeProc.dmg || 10, ticksLeft: 60 });
      target._bleedSrc = dpsSrc;
    }

    if (pr.hardskinFireProc && (target.hardSkin || 0) > 0 && !(typeof isSiegeMob === 'function' && isSiegeMob(target)) && Math.random() * 100 < pr.hardskinFireProc.rate) {
      let _ec = typeof elementCounterMult === 'function' ? elementCounterMult('fire', target.e) : 1;
      let _hfRaw = Math.max(1, target.curHp * 0.01 * pr.hardskinFireProc.pctScale) * _ec;
      let _hf = (typeof resolveProcDmg === 'function') ? resolveProcDmg(target, _hfRaw, ent, 'fire') : Math.max(1, Math.floor(_hfRaw));
      if (_hf > 0) {
        target.curHp -= _hf; target.justHit = 'fire'; target._spellHurt = true;
        if (target.curHp <= 0) { _checkKill(target); return; }
      }
    }

    if (pr.hitEchoMagic && (dmg || 0) > 0 && Math.random() * 100 < pr.hitEchoMagic.rate) {
      let _heEle = pr.hitEchoMagic.ele || 'fire';
      let _heD = (typeof resolveProcDmg === 'function') ? resolveProcDmg(target, Math.max(1, Math.floor(dmg * pr.hitEchoMagic.dmgScale)), ent, _heEle) : Math.max(1, Math.floor(dmg * pr.hitEchoMagic.dmgScale));
      if (_heD > 0) {
        target.curHp -= _heD; target.justHit = _heEle; target._spellHurt = true;
        if (typeof mobWake === 'function') mobWake(target);
        if (typeof logCombat === 'function') logCombat(`<span class="font-bold text-orange-400">【${who}${pRec.name}·爆破】</span>追加 ${_heD} 點火魔傷！`, 'player-special');
        if (target.curHp <= 0) { _checkKill(target); return; }
      }
    }

    if (pr.selfBreakProc && (dmg || 0) > 0 && Math.random() * 100 < pr.selfBreakProc.rate) {
      let _sbAdd = _rsPhysProcDmg(target, Math.max(1, Math.floor(dmg * 0.5)), ent, !isRanged, 'none');
      if (_sbAdd > 0) target.curHp -= _sbAdd;
      if (!ent.statuses) ent.statuses = {};
      ent.statuses.broken = (pr.selfBreakProc.dur || 5) * 10;
      if (target.curHp <= 0) { _checkKill(target); return; }
    }

    if (pr.dblStrikeRate && (dmg || 0) > 0 && Math.random() * 100 < pr.dblStrikeRate) {
      let _dblD = _rsPhysProcDmg(target, dmg, ent, !isRanged, 'none');
      if (_dblD > 0) {
        target.curHp -= _dblD;
        if (typeof logCombat === 'function') logCombat(`<span class="text-amber-200 font-bold">【${who}${pRec.name}·連閃×2】</span>追加 ${_dblD} 點傷害！`, 'player-special');
        if (target.curHp <= 0) { _checkKill(target); return; }
      }
    }

    if (pr.critFuryHaste && ctx && ctx.crit) {
      let _cfTicks = (pr.critFuryHaste.sec || 5) * 10;
      if (isPlayer) {
        let _wasFf = (ent._fangFuryUntil || 0) > nowTick;
        let _nextPct = _wasFf ? Math.max(ent._fangFuryPct || 0, pr.critFuryHaste.pct || 30) : (pr.critFuryHaste.pct || 30);
        let _prevPct = ent._fangFuryPct || 0;
        ent._fangFuryUntil = Math.max(ent._fangFuryUntil || 0, nowTick + _cfTicks);
        ent._fangFuryPct = _nextPct;
        if ((!_wasFf || _nextPct !== _prevPct) && typeof calcStats === 'function') calcStats();
      } else {
        ent._fangFuryTicks = Math.max(ent._fangFuryTicks || 0, _cfTicks);
      }
    }

    if (pr.crushInstakill && ctx && ctx.heavy && (target.lv || 0) < (ent.lv || 1) && !target.boss && !target.trollPlayer && (ent._rsScytheIkAt || 0) <= nowTick) {
      let ri = typeof mapState !== 'undefined' ? mapState.mobs.findIndex(m => m && m.uid === target.uid) : -1;
      if (ri !== -1 && typeof tryInstakill === 'function') {
        ent._rsScytheIkAt = nowTick + (pr.crushInstakill.cdSec || 3) * 10;
        if (tryInstakill(target, { p: 1, tag: null }, `${who}${pRec.name}`, ri)) {
          let h = pr.crushInstakill.healHp || 30;
          if (isPlayer) ent.hp = Math.min(ent.mhp || 1, (ent.hp || 0) + h);
          else ent.curHp = Math.min(ent.mhp || 1, (ent.curHp || 0) + h);
          return;
        }
      }
    }
  }

  if (rc.nums.hpOnHit > 0 && (dmg || 0) > 0) {
    if (isPlayer) ent.hp = Math.min(ent.mhp || 1, (ent.hp || 0) + rc.nums.hpOnHit);
    else ent.curHp = Math.min(ent.mhp || 1, (ent.curHp || 0) + rc.nums.hpOnHit);
  }
  if (ctx && ctx.isCombo && rc.nums.mpOnComboHit > 0) {
    ent.mp = Math.min(ent.mmp || 9999, (ent.mp || 0) + rc.nums.mpOnComboHit);
  }
  if (rc.nums.hardWear > 0 && typeof applyMobSunder === 'function' && (typeof getMobHardSkinBase === 'function' ? getMobHardSkinBase(target) : (target.hardSkin || 0)) > 0) {
    let _hw = rc.nums.hardWear;
    let _hwProb = _hw <= 2 ? 0.30 : 0.50;
    if (Math.random() < _hwProb) {
      applyMobSunder(target, _hw > 10 ? 2 : 1, {
        sourceKey: (isPlayer ? 'player' : (ent._allyName || 'ally')) + ':relic_hardwear',
        cap: 4,
        icdTicks: 15
      });
    }
  }
  if (ctx && ctx.heavy && rc.effSet.cleave && !isClassic) {
    if (isPlayer) {
      if (!ent.statuses) ent.statuses = {};
      let _wasClv = (ent.statuses.cleave || 0) > 0;
      ent.statuses.cleave = Math.max(ent.statuses.cleave || 0, 20);
      if (!_wasClv && typeof calcStats === 'function') calcStats();
    } else {
      ent._cleaveTicks = Math.max(ent._cleaveTicks || 0, 20);
    }
  }
  if (rc.flags.weakExpose && !isRanged && target.curHp > 0 && Math.random() < 0.12) {
    target.weakExpose = Math.min(3, (target.weakExpose || 0) + 1);
  }
  if (rc.flags.hasteStrike && ent.buffs && ent.buffs.haste > 0) {
    ent.buffs.haste = 0;
    if (isPlayer) { if (typeof calcStats === 'function') calcStats(); }
    else if (typeof _allyLevelRecompute === 'function') { try { _allyLevelRecompute(ent); } catch (e) {} }
  }
  if (rc.nums.frozenBonusDmg > 0 && target.st && target.st.freeze > 0) {
    target.curHp -= rc.nums.frozenBonusDmg; target.justHit = 'water';
    if (target.curHp <= 0) { _checkKill(target); return; }
  }
  for (let sp of rc.specials) {
    if (sp.mpOnHitChance && Math.random() < sp.mpOnHitChance) {
      let addMp = sp.mpOnHitAmt || 4;
      ent.mp = Math.min(ent.mmp || 9999, (ent.mp || 0) + addMp);
    }
  }

  // 3. 補完原典狀態／屬性／種族條件固定追傷（模組五收尾）
  {
    let extraFix = 0;
    if (rc.nums.silencedBonusDmg > 0 && target.st && target.st.magicseal > 0) extraFix += rc.nums.silencedBonusDmg;
    if (rc.nums.poisonedBonusDmg > 0 && target.st && target.st.poison > 0) extraFix += rc.nums.poisonedBonusDmg;
    if (rc.nums.slowedBonusDmg > 0 && target.st && target.st.slow > 0) extraFix += rc.nums.slowedBonusDmg;
    if (rc.nums.immParalyzeBonusDmg > 0 && (target.boss || target.immParalyze || target.immStun)) extraFix += rc.nums.immParalyzeBonusDmg;
    if (rc.nums.slowScaleDmgScale > 0 && ent.d && ent.d.aspd > 0.10) {
      extraFix += Math.floor(Math.max(0, Math.floor((ent.d.aspd - 0.10) / 0.05)) * rc.nums.slowScaleDmgScale);
    }
    for (const mu of rc.mults) {
      if (mu.raceFlat && rsRaceSpecMatches(target, mu.raceFlat.race)) extraFix += mu.raceFlat.add;
      if (mu.eleBonusDmg && (target.e || 'none') === mu.eleBonusDmg.ele) extraFix += mu.eleBonusDmg.add;
    }
    if (rc.runewords && rc.runewords.rw_iron_thorns && ctx && ctx.heavy && ent.d) {
      extraFix += Math.max(1, Math.floor(Math.max(0, 10 - (ent.d.ac || 10)) * 0.8 + (ent.d.dr || 0) * 1.5));
    }
    if (extraFix > 0 && target.curHp > 0) {
      target.curHp -= extraFix;
      if (target.curHp <= 0) { _checkKill(target); return; }
    }
  }

  // 4. 符文之語即時戰鬥觸發
  if (rc.runewords && rc.runewords.rw_frost_storm && target.curHp > 0 && Math.random() < 0.18) {
    if (!target.st && typeof newMobStatus === 'function') target.st = newMobStatus();
    if (target.st) target.st.slow = Math.max(target.st.slow || 0, 40);
  }
  if (rc.runewords && rc.runewords.rw_inferno_rot && target.curHp > 0 && !(typeof isSiegeMob === 'function' && isSiegeMob(target)) && target._burnDot && target._burnDot.left > 0 && target.st && target.st.poison > 0) {
    let rotRaw = Math.min(600 + (ent.lv || 1) * 8, Math.max(25, Math.floor(target.curHp * 0.04)));
    let rotD = (typeof resolveProcDmg === 'function') ? resolveProcDmg(target, rotRaw, ent, 'fire') : rotRaw;
    if (rotD > 0) {
      target.curHp -= rotD; target.justHit = 'fire'; target._spellHurt = true;
      if (typeof logCombat === 'function') logCombat(`<span class="font-bold text-orange-400">🌋【${who}煉獄腐蝕】</span>烈焰引爆劇毒，造成 ${rotD} 點無視防禦腐蝕傷！`, 'player-special');
      if (target.curHp <= 0) { _checkKill(target); return; }
    }
  }
  if (rc.runewords && rc.runewords.rw_thunder_chain && typeof mapState !== 'undefined') {
    ent._rsThunderCnt = (ent._rsThunderCnt || 0) + 1;
    if (ent._rsThunderCnt >= 3) {
      ent._rsThunderCnt = 0;
      let chainTgts = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead).slice(0, 3);
      if (chainTgts.length) {
        let baseD = Math.max(45, Math.floor(((ent.lv || 1) * 2.5 + ((ent.d && ent.d.magicDmg) || 0) * 6 + (dmg || 0) * 0.45)));
        let sumD = 0;
        chainTgts.forEach(m => {
          let cd = Math.max(1, Math.floor(baseD * (typeof elementCounterMult === 'function' ? elementCounterMult('wind', m.e) : 1) * (typeof fragileMult === 'function' ? fragileMult(m) : 1)));
          cd = (typeof resolveProcDmg === 'function') ? resolveProcDmg(m, cd, ent, 'wind') : cd;
          if (cd <= 0) return;
          m.curHp -= cd; m.justHit = 'wind'; m._spellHurt = true;
          if (typeof mobWake === 'function') mobWake(m);
          sumD += cd;
          if (m.curHp <= 0) _checkKill(m);
        });
        if (sumD > 0 && typeof logCombat === 'function') logCombat(`<span class="font-bold text-emerald-300">⚡【${who}雷鳴連閃】</span>連鎖閃電彈射 ${chainTgts.length} 名敵人，共造成 ${sumD} 點風傷！`, 'player-special');
        if (target.curHp <= 0) return;
      }
    }
  }
  if (rc.runewords && rc.runewords.rw_swift_hunt) {
    ent._rsSwiftCnt = (ent._rsSwiftCnt || 0) + 1;
    if (ent._rsSwiftCnt >= 5) {
      ent._rsSwiftCnt = 0;
      ent._rsSwiftNextReady = true;
    }
  }
}

// ----- 五、分解、自動分解、鑲嵌／拆石、雙軌洗練與爆裝退石 -----
function rsShardYieldForStone(stoneInst) {
  if (!stoneInst || !RELIC_STONE_META[stoneInst.id]) return 1;
  let meta = RELIC_STONE_META[stoneInst.id];
  // ⚖️ v4.51 硬核 +50% 分解碎片表（修復 T1 除 10 永遠給 1 片問題）：[普通<35%, 稀有35-44%, 完美≥45%]
  const yieldByTier = {
    1: [2, 3, 4],
    2: [4, 6, 9],
    3: [8, 12, 17],
    4: [15, 22, 30]
  };
  let row = yieldByTier[meta.tier] || yieldByTier[1];
  let pct = rsEffectivePowerPct(stoneInst);
  let val = pct >= 45 ? row[2] : (pct >= 35 ? row[1] : row[0]);
  if (meta.exclusiveTargets) val = Math.round(val * 1.25);
  return Math.max(1, val);
}

function rsRefineCostForStone(stoneInst, mode = 'reroll') {
  let meta = (stoneInst && RELIC_STONE_META[stoneInst.id]) || { tier: 1 };
  let tier = meta.tier || 1;
  if (mode === 'forge') {
    // 定向精鑄：穩定 +2%~+5% 直達 50%
    return { shards: [0, 35, 60, 95, 140][tier] || 60, gold: [0, 150000, 400000, 1000000, 2500000][tier] || 400000 };
  }
  // 重骰洗練：隨機 10%~50% 二選一＋保底
  return { shards: [0, 10, 18, 28, 45][tier] || 18, gold: [0, 50000, 120000, 300000, 800000][tier] || 120000 };
}

function rsUnsocketCost(stoneInst) {
  let meta = (stoneInst && RELIC_STONE_META[stoneInst.id]) || { tier: 1 };
  return { shards: [0, 5, 10, 18, 30][meta.tier || 1] || 10, gold: [0, 50000, 150000, 400000, 1000000][meta.tier || 1] || 150000 };
}

function rsCountInvItem(itemId) {
  if (typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return 0;
  return player.inv.reduce((s, i) => s + (i && i.id === itemId ? (i.cnt || 1) : 0), 0);
}

function rsConsumeInvItem(itemId, need) {
  if (need <= 0) return true;
  if (rsCountInvItem(itemId) < need) return false;
  let rem = need;
  for (let i = player.inv.length - 1; i >= 0 && rem > 0; i--) {
    let it = player.inv[i];
    if (!it || it.id !== itemId) continue;
    let take = Math.min(rem, it.cnt || 1);
    it.cnt = (it.cnt || 1) - take;
    rem -= take;
    if (it.cnt <= 0) player.inv.splice(i, 1);
  }
  return rem === 0;
}

function rsCountShards() { return rsCountInvItem(RELIC_SHARD_ID); }
function rsConsumeShards(need) { return rsConsumeInvItem(RELIC_SHARD_ID, need); }

function rsRecordDexBest(id, pct) {
  if (typeof player === 'undefined' || !player || !id) return;
  if (!player.relicDexBest) player.relicDexBest = {};
  if ((player.relicDexBest[id] || 0) < pct) player.relicDexBest[id] = pct;
}

// 💎 v4.51 同品階同名遺物石自動堆疊輔助（同名＋同%＋同星＋同鎖＋未洗練才合併，確保單顆洗練互不污染）
function rsStoneStackKey(st) {
  if (!st || !isRelicStoneItem(st)) return null;
  if ((st.relicRefines || 0) > 0 || st._pendingRefinePct != null || st._pendingSubChoices || st.relicMod || st.relicCorrupted || (Array.isArray(st.gw) && st.gw.length)) return null;
  let pct = Math.max(10, Math.min(50, Math.round(Number(st.relicPowerPct) || 10)));
  let star = Math.max(0, Math.floor(Number(st.relicStar) || 0));
  return `${st.id}|${pct}|${star}|${st.lock ? 1 : 0}|${st.relicSubKey || ''}`;
}
function rsPushOrStackStone(stObj) {
  if (!stObj || typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return stObj;
  let addCnt = Math.max(1, Math.floor(Number(stObj.cnt) || 1));
  stObj.cnt = addCnt;
  let key = rsStoneStackKey(stObj);
  if (key) {
    let existing = player.inv.find(it => rsStoneStackKey(it) === key);
    if (existing) {
      existing.cnt = (Math.max(1, Math.floor(Number(existing.cnt) || 1))) + addCnt;
      return existing;
    }
  }
  player.inv.push(stObj);
  return stObj;
}
function rsConsumeOneStoneAt(invIdx) {
  if (typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return;
  let it = player.inv[invIdx];
  if (!it) return;
  if ((it.cnt || 1) > 1) {
    it.cnt = (it.cnt || 1) - 1;
  } else {
    player.inv.splice(invIdx, 1);
  }
}
function rsDetachOneStoneFromStack(invIdx) {
  if (typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return null;
  let it = player.inv[invIdx];
  if (!it) return null;
  if ((it.cnt || 1) <= 1) return it;
  it.cnt = (it.cnt || 1) - 1;
  let single = {
    ...it,
    uid: (typeof uid === 'function' ? uid() : ('rs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7))),
    cnt: 1
  };
  player.inv.push(single);
  return single;
}
function rsCompactRelicStoneStacks(arr) {
  if (!Array.isArray(arr) || arr.length < 2) return 0;
  let seen = new Map();
  let merged = 0;
  for (let i = 0; i < arr.length; i++) {
    let it = arr[i];
    let key = rsStoneStackKey(it);
    if (!key) continue;
    let first = seen.get(key);
    if (first) {
      first.cnt = Math.max(1, Math.floor(Number(first.cnt) || 1)) + Math.max(1, Math.floor(Number(it.cnt) || 1));
      arr.splice(i, 1);
      i--;
      merged++;
    } else {
      it.cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
      seen.set(key, it);
    }
  }
  return merged;
}

// 由 gainItem 攔截：生成帶 10%~50% 效能之遺物石（含掛機自動分解與防呆保護）
function rsGetAutoKeepTier() {
  if (typeof player === 'undefined' || !player) return 4;
  if (player.rsAutoKeepTier === undefined || player.rsAutoKeepTier === null) return 4; // 預設保護 T4 傳說石
  return Math.max(0, Math.min(4, Math.floor(Number(player.rsAutoKeepTier) || 0)));
}
function rsGetAutoKeepFirst() {
  if (typeof player === 'undefined' || !player) return true;
  return player.rsAutoKeepFirst === undefined ? true : !!player.rsAutoKeepFirst; // 預設保護圖鑑首顆
}
function rsHandleGainRelicStone(id, cnt, silent, forceNormal) {
  let meta = RELIC_STONE_META[id];
  if (!meta) return false;
  let totalCnt = Math.max(1, Math.floor(Number(cnt) || 1));
  let hqBoost = (!forceNormal && typeof _lootMobInfo !== 'undefined' && _lootMobInfo && _lootMobInfo.squadQualityBoostPct > 0)
    ? _lootMobInfo.squadQualityBoostPct : 0;
  let lastPush = null;

  for (let n = 0; n < totalCnt; n++) {
    let minPct = rsMinPowerPctForTier(meta.tier);
    let pct = (typeof window !== 'undefined' && window._egStonePowerOverride >= 10)
      ? Math.min(50, Math.max(minPct, Math.round(window._egStonePowerOverride)))
      : rsRollDropPowerPct(hqBoost, meta.tier);
    rsRecordDexBest(id, pct);
    // 💎 v4.57 取消掉落當下即時自動分解（改由每 5 分鐘定期掃描 rsAutoDismantleSweep 執行，保留緩衝時間讓玩家檢視與上鎖）
    let stObj = {
      id, uid: (typeof uid === 'function' ? uid() : ('rs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7))),
      cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: false, lock: false, junk: false,
      relicPowerPct: pct, relicRefines: 0, relicStar: 0
    };
    // 🏺 v4.65.9 巨靈的三個願望掉落為遺物石時同步抽選 3 項不重複願望存於 gw
    if (meta.origProps && meta.origProps.wishRing) {
      let _pool = ['hp60','mp30','md3','rd3','mdmg2','sp6','hpr10','mpr5','dr3','ac3','mr6','str1','dex1','int1','wis1','con1','cha1'];
      stObj.gw = [];
      for (let _k = 0; _k < 3; _k++) {
        let _r = typeof lootRng === 'function' ? lootRng('geniewish') : Math.random();
        let _ri = Math.floor(_r * _pool.length);
        stObj.gw.push(_pool.splice(_ri, 1)[0]);
      }
    }
    lastPush = rsPushOrStackStone(stObj);
    if (!silent && pct >= 48 && typeof logSys === 'function') {
      logSys(`<span class="text-yellow-300 font-bold">💎✨ 完美掉落！【${meta.stoneName}】效能高達 <b>${pct}%</b>！</span>`);
    }
  }
  return lastPush || true;
}

// 🎯 v4.63.7 指定名稱固定自動粉碎：資料正規化、方案引用保護與優先權防呆判定
function rsNormalizeDismantleList(ent) {
  let p = ent || (typeof player !== 'undefined' ? player : null);
  if (!p) return { ids: [], rareOk: [] };
  const clean = a => [...new Set((Array.isArray(a) ? a : []).map(x => String(x || '').trim()).filter(Boolean))];
  p.rsAutoDismantleIds = clean(p.rsAutoDismantleIds);
  p.rsAutoDismantleRareOk = clean(p.rsAutoDismantleRareOk).filter(id => p.rsAutoDismantleIds.includes(id));
  return { ids: p.rsAutoDismantleIds, rareOk: p.rsAutoDismantleRareOk };
}

function rsIsNamedAutoDismantle(stoneId, ent) {
  let p = ent || (typeof player !== 'undefined' ? player : null);
  if (!p || !stoneId) return false;
  return Array.isArray(p.rsAutoDismantleIds) && p.rsAutoDismantleIds.includes(stoneId);
}

function rsIsNamedRareOk(stoneId, ent) {
  let p = ent || (typeof player !== 'undefined' ? player : null);
  if (!p || !stoneId) return false;
  return Array.isArray(p.rsAutoDismantleRareOk) && p.rsAutoDismantleRareOk.includes(stoneId);
}

function rsCollectPresetStoneUids(ent) {
  let p = ent || (typeof player !== 'undefined' ? player : null);
  let set = new Set();
  if (!p || !Array.isArray(p.rsPresets)) return set;
  for (const pr of p.rsPresets) {
    if (!pr || !Array.isArray(pr.entries)) continue;
    for (const en of pr.entries) {
      if (!en || !Array.isArray(en.stones)) continue;
      for (const st of en.stones) {
        if (st && st.uid) set.add(st.uid);
      }
    }
  }
  return set;
}

function rsIsStoneInvested(st) {
  if (!st) return false;
  return !!((st.relicStar || 0) > 0 || (st.relicRefines || 0) > 0 || st.relicSubKey);
}

function rsBuildAutoDismantleCtx(ent) {
  let p = ent || (typeof player !== 'undefined' ? player : null);
  let norm = rsNormalizeDismantleList(p);
  let keepTier = rsGetAutoKeepTier();
  let keepFirst = rsGetAutoKeepFirst();
  let equippedUids = new Set();
  let keptCountById = Object.create(null);
  const markKept = (id, n) => { if (id) keptCountById[id] = (keptCountById[id] || 0) + (n || 1); };
  if (p && p.eq) {
    for (let sl in p.eq) {
      let host = p.eq[sl];
      if (host && Array.isArray(host.relicStones)) {
        host.relicStones.forEach(s => {
          if (s && s.id) {
            markKept(s.id, 1);
            if (s.uid) equippedUids.add(s.uid);
          }
        });
      }
    }
  }
  if (p && Array.isArray(p.allies)) {
    for (let a of p.allies) {
      if (!a || !a.eq) continue;
      for (let sl in a.eq) {
        let host = a.eq[sl];
        if (host && Array.isArray(host.relicStones)) {
          host.relicStones.forEach(s => {
            if (s && s.id) {
              markKept(s.id, 1);
              if (s.uid) equippedUids.add(s.uid);
            }
          });
        }
      }
    }
  }
  let inPlans = rsCollectPresetStoneUids(p);
  let ids = new Set(norm.ids);
  let rareOk = new Set(norm.rareOk);

  // 先標記背包中「絕不會被粉碎」的石頭，讓圖鑑首顆保護能準確知道該種石頭是否已有保留個體
  let autoThresh = Math.max(0, Math.min(49, Math.floor(Number(p && p.rsAutoDismantleBelow) || 0)));
  if (p && Array.isArray(p.inv)) {
    for (let i = 0; i < p.inv.length; i++) {
      let it = p.inv[i];
      if (!it || !isRelicStoneItem(it)) continue;
      let meta = RELIC_STONE_META[it.id];
      let cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
      if (!meta || it.lock || (it.uid && inPlans.has(it.uid)) || rsIsStoneInvested(it)) {
        markKept(it.id, cnt);
        continue;
      }
      if (ids.has(it.id)) {
        if (keepTier > 0 && (meta.tier || 1) >= keepTier && !rareOk.has(it.id)) markKept(it.id, cnt);
      } else {
        if (autoThresh <= 0 || (it.relicPowerPct || 10) >= autoThresh || (keepTier > 0 && (meta.tier || 1) >= keepTier)) {
          markKept(it.id, cnt);
        }
      }
    }
  }
  return { ids, rareOk, keepTier, keepFirst, equippedUids, inPlans, keptCountById, markKept, autoThresh };
}

// 優先權判定矩陣（命中指定名單時）：已鑲嵌 > 手動上鎖 > 方案引用 > 已養成 > T3/T4保護(未授權) > 首顆保護(未授權) > 一律粉碎（含50%完美）
function rsNamedVerdict(stone, ctx) {
  if (!stone || !ctx || !ctx.ids.has(stone.id)) return { action: 'not-listed', reason: '' };
  let meta = RELIC_STONE_META[stone.id];
  if (!meta) return { action: 'keep', reason: '未知定義', bucket: 'other' };
  if (stone.uid && ctx.equippedUids.has(stone.uid)) return { action: 'keep', reason: '已鑲嵌', bucket: 'equipped' };
  if (stone.lock) return { action: 'keep', reason: '上鎖', bucket: 'lock' };
  if (stone.uid && ctx.inPlans.has(stone.uid)) return { action: 'keep', reason: '方案引用', bucket: 'plan' };
  if (rsIsStoneInvested(stone)) return { action: 'keep', reason: '已養成', bucket: 'invested' };
  let rareAuth = ctx.rareOk.has(stone.id);
  if (ctx.keepTier > 0 && (meta.tier || 1) >= ctx.keepTier && !rareAuth) {
    return { action: 'keep', reason: `T${meta.tier}高階保護`, bucket: 'rare', needsRareAuth: true };
  }
  return { action: 'crush', reason: '指定名單', rareAuth };
}

function rsDoesNameNeedRarePrompt(stoneId, ent) {
  let meta = RELIC_STONE_META[stoneId];
  if (!meta) return { needed: false, reasons: [] };
  let reasons = [];
  let keepTier = rsGetAutoKeepTier();
  let keepFirst = rsGetAutoKeepFirst();
  if (keepTier > 0 && (meta.tier || 1) >= keepTier) reasons.push(`屬於 T${meta.tier} 高階保護範圍`);
  if (keepFirst) {
    let p = ent || (typeof player !== 'undefined' ? player : null);
    let owned = 0;
    if (p && p.eq) {
      for (let sl in p.eq) {
        let h = p.eq[sl];
        if (h && Array.isArray(h.relicStones)) owned += h.relicStones.filter(s => s && s.id === stoneId).length;
      }
    }
    if (p && Array.isArray(p.inv)) {
      p.inv.forEach(i => { if (i && i.id === stoneId && isRelicStoneItem(i)) owned += Math.max(1, Math.floor(Number(i.cnt) || 1)); });
    }
    if (owned <= 1) reasons.push('目前受「保留圖鑑首顆」保護');
  }
  return { needed: reasons.length > 0, reasons };
}

function rsAddNamedAutoDismantle(stoneId, rareOk = false) {
  if (typeof player === 'undefined' || !player || !stoneId) return { ok: false, reason: '無效遺物石 ID' };
  rsNormalizeDismantleList(player);
  if (!player.rsAutoDismantleIds.includes(stoneId)) player.rsAutoDismantleIds.push(stoneId);
  if (rareOk) {
    if (!player.rsAutoDismantleRareOk.includes(stoneId)) player.rsAutoDismantleRareOk.push(stoneId);
  } else {
    player.rsAutoDismantleRareOk = player.rsAutoDismantleRareOk.filter(x => x !== stoneId);
  }
  if (typeof state !== 'undefined' && state) state._rsAutoDismantleAt = (state.ticks || 0) + 3000;
  if (typeof saveGame === 'function') saveGame();
  return { ok: true, rareOk: !!rareOk };
}

function rsRemoveNamedAutoDismantle(stoneId) {
  if (typeof player === 'undefined' || !player || !stoneId) return { ok: false };
  rsNormalizeDismantleList(player);
  player.rsAutoDismantleIds = player.rsAutoDismantleIds.filter(x => x !== stoneId);
  player.rsAutoDismantleRareOk = player.rsAutoDismantleRareOk.filter(x => x !== stoneId);
  if (typeof saveGame === 'function') saveGame();
  return { ok: true };
}

// 預覽指定名單內石頭「立即粉碎」明細（不改動背包）
function rsPreviewNamedDismantle(ent) {
  let p = ent || (typeof player !== 'undefined' ? player : null);
  let empty = { crushCount: 0, crushShards: 0, keptTotal: 0, reasons: { lock: 0, plan: 0, invested: 0, rare: 0, first: 0 }, byId: Object.create(null) };
  if (!p || !Array.isArray(p.inv)) return empty;
  let ctx = rsBuildAutoDismantleCtx(p);
  if (!ctx.ids.size) return empty;
  let localKept = Object.assign(Object.create(null), ctx.keptCountById);

  let indices = [];
  for (let i = 0; i < p.inv.length; i++) {
    let it = p.inv[i];
    if (it && isRelicStoneItem(it) && ctx.ids.has(it.id)) indices.push(i);
  }
  indices.sort((a, b) => (p.inv[b].relicPowerPct || 10) - (p.inv[a].relicPowerPct || 10));

  for (const idx of indices) {
    let it = p.inv[idx];
    let cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
    if (!empty.byId[it.id]) empty.byId[it.id] = { total: 0, crush: 0, kept: 0 };
    empty.byId[it.id].total += cnt;
    let v = rsNamedVerdict(it, ctx);
    if (v.action === 'keep') {
      empty.keptTotal += cnt;
      empty.byId[it.id].kept += cnt;
      if (v.bucket && empty.reasons[v.bucket] != null) empty.reasons[v.bucket] += cnt;
      continue;
    }
    let canCrush = cnt;
    if (ctx.keepFirst && !v.rareAuth && !(localKept[it.id] > 0)) {
      canCrush = cnt - 1;
      localKept[it.id] = (localKept[it.id] || 0) + 1;
      empty.keptTotal += 1;
      empty.reasons.first += 1;
      empty.byId[it.id].kept += 1;
    }
    if (canCrush > 0) {
      empty.crushCount += canCrush;
      empty.crushShards += rsShardYieldForStone(it) * canCrush;
      empty.byId[it.id].crush += canCrush;
    }
  }
  return empty;
}

// 一鍵立即粉碎「指定名單」內所有合法可粉碎之遺物石（執行瞬間重新套用完整保護判定）
function rsExecuteNamedDismantleNow() {
  if (typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return { ok: false, count: 0, shards: 0 };
  let ctx = rsBuildAutoDismantleCtx(player);
  if (!ctx.ids.size) return { ok: false, count: 0, shards: 0, reason: '指定固定粉碎名單目前為空' };

  let indices = [];
  for (let i = 0; i < player.inv.length; i++) {
    let it = player.inv[i];
    if (it && isRelicStoneItem(it) && ctx.ids.has(it.id)) indices.push(i);
  }
  indices.sort((a, b) => (player.inv[b].relicPowerPct || 10) - (player.inv[a].relicPowerPct || 10));

  let totalCount = 0;
  let totalShards = 0;
  let removeSet = new Set();
  for (const idx of indices) {
    let it = player.inv[idx];
    let cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
    let v = rsNamedVerdict(it, ctx);
    if (v.action !== 'crush') continue;
    let canCrush = cnt;
    if (ctx.keepFirst && !v.rareAuth && !(ctx.keptCountById[it.id] > 0)) {
      canCrush = cnt - 1;
      ctx.markKept(it.id, 1);
    }
    if (canCrush <= 0) continue;
    totalCount += canCrush;
    totalShards += rsShardYieldForStone(it) * canCrush;
    if (canCrush >= cnt) removeSet.add(idx);
    else it.cnt = cnt - canCrush;
  }
  if (removeSet.size > 0) player.inv = player.inv.filter((_, idx) => !removeSet.has(idx));
  if (totalCount > 0) {
    gainItem(RELIC_SHARD_ID, totalShards, true, true);
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    if (typeof saveGame === 'function') saveGame();
    if (typeof logSys === 'function') {
      logSys(`<span class="text-cyan-300 font-bold">♻️【指定粉碎】</span>已立即粉碎名單內 <b>${totalCount}</b> 顆遺物石 → <b>遺物碎片 ×${totalShards}</b>！`);
    }
  }
  return { ok: totalCount > 0, count: totalCount, shards: totalShards };
}

// ♻️ v4.57 / v4.65.42 每 1 分鐘定期自動分解掃描（由 js/03 gameLoop 定時呼叫；新石首輪僅標記 _rsSeenAt，至少保留 ~1 分鐘緩衝）
function rsAutoDismantleSweep(opts) {
  if (typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return { ok: false, count: 0, shards: 0 };
  let ctx = rsBuildAutoDismantleCtx(player);
  if (ctx.autoThresh <= 0 && !ctx.ids.size) return { ok: false, count: 0, shards: 0 };
  let _nowMs = Date.now();
  let _forceImm = !!(opts && opts.forceImmediate);

  let candIdx = [];
  for (let i = 0; i < player.inv.length; i++) {
    let it = player.inv[i];
    if (!it || !isRelicStoneItem(it)) continue;
    let meta = RELIC_STONE_META[it.id];
    if (!meta) continue;
    if (!_forceImm) {
      if (!it._rsSeenAt) { it._rsSeenAt = _nowMs; continue; }
      if (_nowMs - it._rsSeenAt < 55000) continue;
    }
    let nv = rsNamedVerdict(it, ctx);
    if (nv.action === 'crush') {
      candIdx.push({ idx: i, mode: 'named', rareAuth: !!nv.rareAuth });
      continue;
    }
    if (nv.action === 'keep') {
      // 命中名單但因保護規則保留者，絕不落入百分比門檻誤拆
      continue;
    }
    // 未列名者走原百分比門檻判定
    if (ctx.autoThresh <= 0) continue;
    if (it.lock || (it.uid && ctx.inPlans.has(it.uid)) || rsIsStoneInvested(it)) continue;
    if ((it.relicPowerPct || 10) >= ctx.autoThresh) continue;
    if (ctx.keepTier > 0 && (meta.tier || 1) >= ctx.keepTier) continue;
    candIdx.push({ idx: i, mode: 'thresh', rareAuth: false });
  }
  if (!candIdx.length) return { ok: false, count: 0, shards: 0 };
  // 依效能由高到低掃描，確保圖鑑首顆保護優先留住最高 % 的那一顆
  candIdx.sort((a, b) => (player.inv[b.idx].relicPowerPct || 10) - (player.inv[a.idx].relicPowerPct || 10));

  let totalCount = 0;
  let namedCount = 0;
  let threshCount = 0;
  let totalShards = 0;
  let removeSet = new Set();
  for (const entry of candIdx) {
    let it = player.inv[entry.idx];
    let cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
    let canDismantle = cnt;
    if (ctx.keepFirst && !entry.rareAuth && !(ctx.keptCountById[it.id] > 0)) {
      canDismantle = cnt - 1;
      ctx.markKept(it.id, 1);
    }
    if (canDismantle <= 0) continue;
    let perYield = rsShardYieldForStone(it);
    totalCount += canDismantle;
    if (entry.mode === 'named') namedCount += canDismantle;
    else threshCount += canDismantle;
    totalShards += perYield * canDismantle;
    if (canDismantle >= cnt) removeSet.add(entry.idx);
    else it.cnt = cnt - canDismantle;
  }
  if (removeSet.size > 0) {
    player.inv = player.inv.filter((_, idx) => !removeSet.has(idx));
  }
  if (totalCount > 0) {
    gainItem(RELIC_SHARD_ID, totalShards, true, true);
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    if (typeof logSys === 'function') {
      let detailParts = [];
      if (namedCount > 0) detailParts.push(`指定名單 ${namedCount} 顆`);
      if (threshCount > 0) detailParts.push(`低於 ${ctx.autoThresh}% 共 ${threshCount} 顆`);
      logSys(`<span class="text-cyan-300">♻️【定期自動分解】已清理背包 <b>${totalCount}</b> 顆遺物石（${detailParts.join('、')}）→ <b>遺物碎片 ×${totalShards}</b>（每 1 分鐘檢查一次）</span>`);
    }
  }
  return { ok: totalCount > 0, count: totalCount, namedCount, threshCount, shards: totalShards };
}

// 強化爆裝時自動回收鑲嵌於該裝備的遺物石（絕不隨裝備消失）
function rsRecoverStonesOnDestroy(destroyedEquip, reasonLabel) {
  if (!destroyedEquip || !Array.isArray(destroyedEquip.relicStones) || !destroyedEquip.relicStones.length) return 0;
  let recovered = 0;
  for (let st of destroyedEquip.relicStones) {
    if (!st || !st.id) continue;
    let copy = {
      ...st,
      uid: st.uid || (typeof uid === 'function' ? uid() : ('rs_rec_' + Math.random().toString(36).slice(2, 8))),
      cnt: 1, lock: !!st.lock
    };
    if (typeof rsPushOrStackStone === 'function') rsPushOrStackStone(copy);
    else player.inv.push(copy);
    recovered++;
  }
  destroyedEquip.relicStones = [];
  if (recovered > 0 && typeof logSys === 'function') {
    let tag = reasonLabel || '爆裝保石';
    logSys(`<span class="text-cyan-300 font-bold">💎【${tag}】已將鑲嵌中的 ${recovered} 顆遺物石安全退回背包！</span>`);
  }
  return recovered;
}

// 尋找裝備實例（身上或背包）
function _rsFindHostEquip(hostUid) {
  if (!hostUid || typeof player === 'undefined' || !player) return null;
  if (player.eq) {
    for (let k in player.eq) {
      if (player.eq[k] && player.eq[k].uid === hostUid) return { item: player.eq[k], where: 'eq', slot: k };
    }
  }
  if (Array.isArray(player.inv)) {
    let it = player.inv.find(i => i && i.uid === hostUid);
    if (it) return { item: it, where: 'inv', slot: null };
  }
  return null;
}

// 尋找遺物石實例（背包或已鑲嵌在裝備上）
function rsFindStoneByUid(stoneUid) {
  if (!stoneUid || typeof player === 'undefined' || !player) return null;
  if (Array.isArray(player.inv)) {
    let idx = player.inv.findIndex(i => i && i.uid === stoneUid && isRelicStoneItem(i));
    if (idx !== -1) return { stone: player.inv[idx], where: 'inv', invIdx: idx, host: null, slotIdx: -1 };
  }
  const scanHost = (host, loc) => {
    if (!host || !Array.isArray(host.relicStones)) return null;
    let si = host.relicStones.findIndex(s => s && s.uid === stoneUid);
    if (si !== -1) return { stone: host.relicStones[si], where: loc, host, slotIdx: si };
    return null;
  };
  if (player.eq) {
    for (let k in player.eq) { let r = scanHost(player.eq[k], 'eq'); if (r) return r; }
  }
  if (Array.isArray(player.inv)) {
    for (let it of player.inv) { let r = scanHost(it, 'inv_host'); if (r) return r; }
  }
  return null;
}

// 鑲嵌遺物石（replaceIdx >= 0 代表免費覆蓋銷毀舊石）
function rsSocketStone(hostUid, stoneUid, replaceIdx = -1, invSource = 'bag') {
  invSource = (invSource === 'wh') ? 'wh' : 'bag';
  let _exec = () => {
    let h = _rsFindHostEquip(hostUid);
    if (!h) return { ok: false, reason: '找不到裝備' };
    let whObj = null, whIdx = -1, sStone = null, bagInvIdx = -1;
    if (invSource === 'wh') {
      if (typeof mapState !== 'undefined' && mapState && mapState.current && !String(mapState.current).startsWith('town_')) {
        return { ok: false, reason: '離開安全區後無法從共用倉庫鑲嵌遺物石' };
      }
      if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') {
        return { ok: false, reason: '共用倉庫模組未就緒' };
      }
      whObj = loadWarehouse();
      if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) {
        return { ok: false, reason: '共用倉庫讀取失敗，操作已取消' };
      }
      whIdx = (whObj.items || []).findIndex(i => i && String(i.uid) === String(stoneUid));
      if (whIdx < 0) return { ok: false, reason: '找不到共用倉庫內的遺物石' };
      sStone = whObj.items[whIdx];
      // P1-6: 防止跨角色拿走他角色方案鎖定的倉庫石
      if (sStone.lock && sStone._rsPresetLock && !rsIsUidInSavedPresets(sStone.uid)) {
        return { ok: false, reason: '此遺物石為其他角色方案鎖定，禁止直接取用' };
      }
    } else {
      let s = rsFindStoneByUid(stoneUid);
      if (!s || s.where !== 'inv') return { ok: false, reason: '找不到裝備或背包遺物石' };
      sStone = s.stone;
      bagInvIdx = s.invIdx;
    }
    // P0-2: 覆蓋孔位前攔截已上鎖或方案保護的舊石，避免永久銷毀
    let oldSlotStone = (replaceIdx >= 0 && Array.isArray(h.item.relicStones)) ? h.item.relicStones[replaceIdx] : null;
    if (oldSlotStone && (oldSlotStone.lock || rsIsUidInSavedPresets(oldSlotStone.uid))) {
      return { ok: false, reason: '此孔位舊石已上鎖或受方案保護，請使用安全替換或先解鎖' };
    }
    let chk = rsCanSocketStone(h.item, sStone, replaceIdx);
    if (!chk.ok) return chk;
    if (!Array.isArray(h.item.relicStones)) h.item.relicStones = [];

    let stoneObj = _rsCloneStoneForSocket(sStone);
    if ((sStone.cnt || 1) > 1) {
      stoneObj.uid = (typeof uid === 'function' ? uid() : ('rs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)));
    }
    let newlyAwakenedSub = null;
    if (rsIsT12SubEligible(stoneObj) && !stoneObj.relicSubKey) {
      stoneObj.relicSubKey = rsRollSubAffixKey();
      newlyAwakenedSub = rsComputeSubAffixBonus(stoneObj);
    }

    if (invSource === 'wh') {
      let avail = Math.max(1, Math.floor(sStone.cnt || 1));
      if (avail <= 1) whObj.items.splice(whIdx, 1);
      else sStone.cnt = avail - 1;
      if (!saveWarehouse(whObj)) {
        if (typeof _itemTransaction !== 'undefined' && _itemTransaction && typeof _itemTransactionAbort === 'function') {
          _itemTransactionAbort('共用倉庫寫入失敗');
        }
        return { ok: false, reason: '共用倉庫寫入失敗' };
      }
    } else {
      rsConsumeOneStoneAt(bagInvIdx);
    }

    let replacedName = null;
    if (replaceIdx >= 0 && replaceIdx < h.item.relicStones.length) {
      let oldSt = h.item.relicStones[replaceIdx];
      replacedName = oldSt && RELIC_STONE_META[oldSt.id] ? RELIC_STONE_META[oldSt.id].stoneName : null;
      h.item.relicStones[replaceIdx] = stoneObj;
    } else {
      h.item.relicStones.push(stoneObj);
    }

    if (typeof calcStats === 'function') calcStats();
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    if (typeof saveGame === 'function') saveGame();

    let meta = RELIC_STONE_META[stoneObj.id];
    if (typeof logSys === 'function') {
      let exMsg = chk.isExclusiveMatch ? ' <b class="text-amber-300">【古物昇華・神話共鳴啟動！】</b>' : '';
      let subMsg = newlyAwakenedSub ? ` <b class="text-emerald-300">🍀 啟靈獲得【${newlyAwakenedSub.text}】！</b>` : '';
      let srcTxt = invSource === 'wh' ? '（自共用倉庫）' : '';
      logSys(`<span class="text-cyan-300 font-bold">💎 鑲嵌成功${srcTxt}：</span>【${meta.stoneName} (${rsEffectivePowerPct(stoneObj)}%)】已鑲嵌至【${DB.items[h.item.id].n}】${replacedName ? `（覆蓋銷毀 ${replacedName}）` : ''}！${exMsg}${subMsg}`);
    }
    return { ok: true, isExclusiveMatch: chk.isExclusiveMatch, awakenedSub: newlyAwakenedSub };
  };
  if (invSource === 'wh' && typeof _itemTransaction !== 'undefined' && !_itemTransaction && typeof runItemTransaction === 'function') {
    return runItemTransaction('倉庫遺物石鑲嵌', _exec);
  }
  return _exec();
}

// 🆓 針對歷史舊存檔「同名衝突・未生效」之孔位：允許 0 碎片／0 金幣免費無損退回背包
function rsFreeReturnConflictStone(hostUid, slotIdx) {
  let h = _rsFindHostEquip(hostUid);
  if (!h || !Array.isArray(h.item.relicStones) || !h.item.relicStones[slotIdx]) {
    return { ok: false, reason: '找不到指定孔位的遺物石' };
  }
  let cmap = rsGetEquippedConflictMap();
  let key = `${h.item.uid || h.slot}:${slotIdx}`;
  if (!cmap.inactiveSlots.has(key)) {
    return { ok: false, reason: '此孔位遺物石正常生效中，請使用「安全拆石」取下' };
  }
  let st = h.item.relicStones.splice(slotIdx, 1)[0];
  let meta = RELIC_STONE_META[st.id];
  rsPushOrStackStone(st);
  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs(true);
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  if (typeof logSys === 'function') {
    logSys(`<span class="text-emerald-300 font-bold">🆓 免費退石成功：</span>同名衝突未生效的【${meta ? meta.stoneName : st.id} (${rsEffectivePowerPct(st)}%)】已免費完整退回背包（0 碎片／0 金幣）！`);
  }
  return { ok: true, stone: st };
}

// 付費安全拆石（100% 完整退回背包）
function rsSafeUnsocketStone(hostUid, slotIdx) {
  let h = _rsFindHostEquip(hostUid);
  if (!h || !Array.isArray(h.item.relicStones) || !h.item.relicStones[slotIdx]) {
    return { ok: false, reason: '無效的孔位' };
  }
  let st = h.item.relicStones[slotIdx];
  let cost = rsUnsocketCost(st);
  if (rsCountShards() < cost.shards) return { ok: false, reason: `遺物碎片不足（需 ${cost.shards}）` };
  if ((player.gold || 0) < cost.gold) return { ok: false, reason: `金幣不足（需 ${cost.gold.toLocaleString()}）` };
  rsConsumeShards(cost.shards);
  player.gold -= cost.gold;

  h.item.relicStones.splice(slotIdx, 1);
  rsPushOrStackStone({ ...st, cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: false, junk: false });

  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs(true);
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  if (typeof logSys === 'function') {
    logSys(`<span class="text-emerald-300 font-bold">🔧 安全拆石完成：</span>【${RELIC_STONE_META[st.id].stoneName} (${rsEffectivePowerPct(st)}%)】已完整退回背包！`);
  }
  return { ok: true };
}

// 🔁 付費安全替換（扣除舊石拆石價格：遺物碎片＋金幣，舊石 100% 退回背包、新石直接鑲嵌至原孔位；支援背包與共用倉庫）
function rsSafeReplaceStone(hostUid, slotIdx, newStoneUid, invSource = 'bag') {
  invSource = (invSource === 'wh') ? 'wh' : 'bag';
  let _exec = () => {
    let h = _rsFindHostEquip(hostUid);
    if (!h || !Array.isArray(h.item.relicStones) || !h.item.relicStones[slotIdx]) {
      return { ok: false, reason: '無效的裝備孔位' };
    }
    let oldSt = h.item.relicStones[slotIdx];
    if (oldSt.lock) return { ok: false, reason: '此孔位遺物石已上鎖，請先解鎖再替換' };
    let whObj = null, whIdx = -1, newStone = null, bagInvIdx = -1;
    if (invSource === 'wh') {
      if (typeof mapState !== 'undefined' && mapState && mapState.current && !String(mapState.current).startsWith('town_')) {
        return { ok: false, reason: '離開安全區後無法從共用倉庫替換遺物石' };
      }
      if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') {
        return { ok: false, reason: '共用倉庫模組未就緒' };
      }
      whObj = loadWarehouse();
      if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) {
        return { ok: false, reason: '共用倉庫讀取失敗，操作已取消' };
      }
      whIdx = (whObj.items || []).findIndex(i => i && String(i.uid) === String(newStoneUid));
      if (whIdx < 0) return { ok: false, reason: '找不到共用倉庫內的目標遺物石' };
      newStone = whObj.items[whIdx];
      // P1-6: 防止跨角色拿走他角色方案鎖定的倉庫石
      if (newStone.lock && newStone._rsPresetLock && !rsIsUidInSavedPresets(newStone.uid)) {
        return { ok: false, reason: '此遺物石為其他角色方案鎖定，禁止直接替換取用' };
      }
    } else {
      let s = rsFindStoneByUid(newStoneUid);
      if (!s || s.where !== 'inv') return { ok: false, reason: '找不到背包內的目標遺物石' };
      newStone = s.stone;
      bagInvIdx = s.invIdx;
    }
    let chk = rsCanSocketStone(h.item, newStone, slotIdx);
    if (!chk.ok) return chk;
    let cost = rsUnsocketCost(oldSt);
    if (rsCountShards() < cost.shards) return { ok: false, reason: `遺物碎片不足（需 ${cost.shards}，依舊石拆石價格）` };
    if ((player.gold || 0) < cost.gold) return { ok: false, reason: `金幣不足（需 ${cost.gold.toLocaleString()}，依舊石拆石價格）` };

    let wasStacked = (newStone.cnt || 1) > 1;
    let stoneObj = _rsCloneStoneForSocket(newStone);
    if (wasStacked) {
      stoneObj.uid = (typeof uid === 'function' ? uid() : ('rs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)));
    }
    if (invSource === 'wh') {
      let avail = Math.max(1, Math.floor(newStone.cnt || 1));
      if (avail <= 1) whObj.items.splice(whIdx, 1);
      else newStone.cnt = avail - 1;
      if (!saveWarehouse(whObj)) {
        if (typeof _itemTransaction !== 'undefined' && _itemTransaction && typeof _itemTransactionAbort === 'function') {
          _itemTransactionAbort('共用倉庫寫入失敗');
        }
        return { ok: false, reason: '共用倉庫寫入失敗' };
      }
    } else {
      // P0-1: 必先以 bagInvIdx 扣新石，再扣碎片（防止碎片歸零 splice 造成索引偏移）
      rsConsumeOneStoneAt(bagInvIdx);
    }

    rsConsumeShards(cost.shards);
    player.gold -= cost.gold;

    let newlyAwakenedSub = null;
    if (rsIsT12SubEligible(stoneObj) && !stoneObj.relicSubKey) {
      stoneObj.relicSubKey = rsRollSubAffixKey();
      newlyAwakenedSub = rsComputeSubAffixBonus(stoneObj);
    }

    h.item.relicStones[slotIdx] = stoneObj;
    rsPushOrStackStone({ ...oldSt, cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: false, junk: false });

    if (typeof calcStats === 'function') calcStats();
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    if (typeof saveGame === 'function') saveGame();

    let oldMeta = RELIC_STONE_META[oldSt.id];
    let newMeta = RELIC_STONE_META[stoneObj.id];
    if (typeof logSys === 'function') {
      let exMsg = chk.isExclusiveMatch ? ' <b class="text-amber-300">【古物昇華・神話共鳴啟動！】</b>' : '';
      let subMsg = newlyAwakenedSub ? ` <b class="text-emerald-300">🍀 啟靈獲得【${newlyAwakenedSub.text}】！</b>` : '';
      let srcTxt = invSource === 'wh' ? '（自共用倉庫）' : '';
      logSys(`<span class="text-emerald-300 font-bold">🔁 安全替換完成${srcTxt}：</span>退回【${oldMeta ? oldMeta.stoneName : oldSt.id} (${rsEffectivePowerPct(oldSt)}%)】➔ 鑲嵌【${newMeta ? newMeta.stoneName : stoneObj.id} (${rsEffectivePowerPct(stoneObj)}%)】（扣除 💎${cost.shards}、💰${cost.gold.toLocaleString()}）${exMsg}${subMsg}`);
    }
    return { ok: true, oldStone: oldSt, newStone: stoneObj, cost, isExclusiveMatch: chk.isExclusiveMatch, awakenedSub: newlyAwakenedSub };
  };
  if (typeof _itemTransaction !== 'undefined' && !_itemTransaction && typeof runItemTransaction === 'function') {
    return runItemTransaction(invSource === 'wh' ? '倉庫遺物石安全替換' : '遺物石安全替換', _exec);
  }
  return _exec();
}

// 分解單顆背包遺物石 -> 遺物碎片
function rsDismantleStone(stoneUid) {
  let s = rsFindStoneByUid(stoneUid);
  if (!s || s.where !== 'inv') return { ok: false, reason: '僅可分解背包內未鑲嵌之遺物石' };
  if (s.stone.lock) return { ok: false, reason: '此遺物石已上鎖，請先解鎖' };
  let yieldAmt = rsShardYieldForStone(s.stone);
  let name = RELIC_STONE_META[s.stone.id].stoneName;
  let pct = rsEffectivePowerPct(s.stone);
  rsConsumeOneStoneAt(s.invIdx);
  gainItem(RELIC_SHARD_ID, yieldAmt, true, true);
  if (typeof renderTabs === 'function') renderTabs(true);
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  if (typeof logSys === 'function') {
    logSys(`<span class="text-cyan-300">♻️ 分解【${name} (${pct}%)】獲得 <b>遺物碎片 ×${yieldAmt}</b>！</span>`);
  }
  return { ok: true, shards: yieldAmt };
}

// 一鍵批次分解（未鎖定且效能低於 maxPct）
function rsBatchDismantleBelow(maxPct) {
  let lim = Math.max(11, Math.min(50, Math.floor(Number(maxPct) || 30)));
  let count = 0, totalShards = 0;
  for (let i = player.inv.length - 1; i >= 0; i--) {
    let it = player.inv[i];
    if (!it || !isRelicStoneItem(it) || it.lock) continue;
    if ((it.relicPowerPct || 10) < lim && !(it.relicStar > 0)) {
      let stackCnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
      totalShards += rsShardYieldForStone(it) * stackCnt;
      player.inv.splice(i, 1);
      count += stackCnt;
    }
  }
  if (count > 0) {
    gainItem(RELIC_SHARD_ID, totalShards, true, true);
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    if (typeof saveGame === 'function') saveGame();
    if (typeof logSys === 'function') {
      logSys(`<span class="text-cyan-300 font-bold">♻️ 批次分解完成：</span>共分解 ${count} 顆低於 ${lim}% 的遺物石，獲得 <b>遺物碎片 ×${totalShards}</b>！`);
    }
  }
  return { ok: count > 0, count, shards: totalShards };
}

// 雙軌洗練 ①：重骰洗練（隨機 10%~50% + 每 10 次保底 ≥35%、每 25 次保底 ≥45%，採二選一確認）
function rsRollRefineStone(stoneUid) {
  let s = rsFindStoneByUid(stoneUid);
  if (!s) return { ok: false, reason: '找不到遺物石' };
  let st = s.stone;
  if ((st.relicPowerPct || 10) >= 50) return { ok: false, reason: '已達 50% 滿值（可至亞丁遺物祭壇進行突破覺醒）' };
  let cost = rsRefineCostForStone(st, 'reroll');
  if (rsCountShards() < cost.shards) return { ok: false, reason: `遺物碎片不足（需 ${cost.shards}）` };
  if ((player.gold || 0) < cost.gold) return { ok: false, reason: `金幣不足（需 ${cost.gold.toLocaleString()}）` };
  rsConsumeShards(cost.shards);
  player.gold -= cost.gold;

  if (s.where === 'inv' && (st.cnt || 1) > 1) {
    st = rsDetachOneStoneFromStack(s.invIdx) || st;
    if (typeof _rsSelForgeStoneUid !== 'undefined' && _rsSelForgeStoneUid === stoneUid) _rsSelForgeStoneUid = st.uid;
  }

  st.relicRefines = (st.relicRefines || 0) + 1;
  let _stMeta = RELIC_STONE_META[st.id];
  let _stTier = (_stMeta && _stMeta.tier) || 1;
  let _stFloor = rsMinPowerPctForTier(_stTier);
  let newPct = rsRollDropPowerPct(0, _stTier);
  let pityMsg = '';
  if (st.relicRefines % 25 === 0) {
    newPct = Math.max(newPct, 45 + Math.floor(Math.random() * 6)); // 45~50%
    pityMsg = '（25 次高階保底觸發！）';
  } else if (st.relicRefines % 10 === 0) {
    let p10Base = Math.max(35, _stFloor);
    newPct = Math.max(newPct, p10Base + Math.floor(Math.random() * Math.max(1, 45 - p10Base))); // 35~44%（含高階保底）
    pityMsg = '（10 次保底觸發！）';
  }
  newPct = Math.min(50, Math.max(_stFloor, newPct));
  st._pendingRefinePct = newPct;
  st._pendingPityMsg = pityMsg;
  if (typeof saveGame === 'function') saveGame();
  return { ok: true, oldPct: st.relicPowerPct || 10, newPct, refines: st.relicRefines, pityMsg };
}

function rsConfirmRefineStone(stoneUid, acceptNew) {
  let s = rsFindStoneByUid(stoneUid);
  if (!s || s.stone._pendingRefinePct == null) return { ok: false, reason: '無待確認的洗練結果' };
  let st = s.stone;
  let newPct = st._pendingRefinePct;
  delete st._pendingRefinePct;
  delete st._pendingPityMsg;
  if (acceptNew) {
    st.relicPowerPct = newPct;
    rsRecordDexBest(st.id, newPct);
    if (typeof calcStats === 'function') calcStats();
    if (typeof logSys === 'function') logSys(`<span class="text-emerald-300 font-bold">✅【遺物洗練】</span>【${RELIC_STONE_META[st.id].stoneName}】已套用新效能 <b>${newPct}%</b>！`);
  } else {
    if (typeof logSys === 'function') logSys(`<span class="text-slate-300">↩【遺物洗練】已保留【${RELIC_STONE_META[st.id].stoneName}】原效能 ${st.relicPowerPct}%。</span>`);
  }
  if (typeof renderTabs === 'function') renderTabs(true);
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  return { ok: true, applied: !!acceptNew, finalPct: st.relicPowerPct };
}

// 雙軌洗練 ②：定向精鑄（高消耗穩定提升 +2%~+5% 直達 50% 滿值）
function rsDirectedForgeStone(stoneUid) {
  let s = rsFindStoneByUid(stoneUid);
  if (!s) return { ok: false, reason: '找不到遺物石' };
  let st = s.stone;
  let oldPct = st.relicPowerPct || 10;
  if (oldPct >= 50) return { ok: false, reason: '已達 50% 滿值（可至亞丁遺物祭壇進行突破覺醒）' };
  let cost = rsRefineCostForStone(st, 'forge');
  if (rsCountShards() < cost.shards) return { ok: false, reason: `遺物碎片不足（需 ${cost.shards}）` };
  if ((player.gold || 0) < cost.gold) return { ok: false, reason: `金幣不足（需 ${cost.gold.toLocaleString()}）` };
  rsConsumeShards(cost.shards);
  player.gold -= cost.gold;

  if (s.where === 'inv' && (st.cnt || 1) > 1) {
    st = rsDetachOneStoneFromStack(s.invIdx) || st;
    if (typeof _rsSelForgeStoneUid !== 'undefined' && _rsSelForgeStoneUid === stoneUid) _rsSelForgeStoneUid = st.uid;
  }

  let gain = 2 + Math.floor(Math.random() * 4); // +2% ~ +5%
  let newPct = Math.min(50, oldPct + gain);
  st.relicPowerPct = newPct;
  delete st._pendingRefinePct;
  rsRecordDexBest(st.id, newPct);

  if (typeof calcStats === 'function') calcStats();
  if (typeof renderTabs === 'function') renderTabs(true);
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  if (typeof logSys === 'function') {
    logSys(`<span class="text-amber-300 font-bold">🔨【定向精鑄】</span>【${RELIC_STONE_META[st.id].stoneName}】效能穩定提升：${oldPct}% → <b>${newPct}%</b>！`);
  }
  return { ok: true, oldPct, newPct, gain: newPct - oldPct };
}

// 🍀 v4.57 歐林工坊：T1／T2 農圖機能詞綴重洗（3 選 1，可保留原詞綴，不動效能 % 與星級）
function rsRollSubAffixStone(stoneUid) {
  let s = rsFindStoneByUid(stoneUid);
  if (!s) return { ok: false, reason: '找不到遺物石' };
  let st = s.stone;
  if (!rsIsT12SubEligible(st)) return { ok: false, reason: '僅 T1／T2 遺物石擁有農圖機能詞綴' };
  if (!st.relicSubKey) return { ok: false, reason: '此遺物石尚未啟靈，請先鑲嵌至裝備免費自動啟靈' };
  if (Array.isArray(st._pendingSubChoices) && st._pendingSubChoices.length) {
    return { ok: false, reason: '請先從下方 3 選 1 結果中選擇套用或保留原詞綴' };
  }
  let cost = rsSubAffixRerollCost(st);
  if (rsCountShards() < cost.shards) return { ok: false, reason: `遺物碎片不足（需 ${cost.shards}）` };
  if ((player.gold || 0) < cost.gold) return { ok: false, reason: `金幣不足（需 ${cost.gold.toLocaleString()}）` };
  rsConsumeShards(cost.shards);
  player.gold -= cost.gold;

  if (s.where === 'inv' && (st.cnt || 1) > 1) {
    st = rsDetachOneStoneFromStack(s.invIdx) || st;
    if (typeof _rsSelForgeStoneUid !== 'undefined' && _rsSelForgeStoneUid === stoneUid) _rsSelForgeStoneUid = st.uid;
  }

  let choices = rsRollSubAffixChoices(st.relicSubKey, 3);
  st._pendingSubChoices = choices;
  if (typeof saveGame === 'function') saveGame();
  return { ok: true, oldKey: st.relicSubKey, choices, uid: st.uid };
}

function rsConfirmSubAffixStone(stoneUid, chosenKey) {
  let s = rsFindStoneByUid(stoneUid);
  if (!s || !Array.isArray(s.stone._pendingSubChoices) || !s.stone._pendingSubChoices.length) {
    return { ok: false, reason: '無待確認的機能詞綴結果' };
  }
  let st = s.stone;
  let choices = st._pendingSubChoices.slice();
  delete st._pendingSubChoices;
  let applied = false;
  if (chosenKey && choices.includes(chosenKey) && RELIC_T12_SUB_AFFIXES[chosenKey]) {
    st.relicSubKey = chosenKey;
    applied = true;
    let sub = rsComputeSubAffixBonus(st);
    if (typeof calcStats === 'function') calcStats();
    if (typeof logSys === 'function') {
      logSys(`<span class="text-emerald-300 font-bold">🍀【機能詞綴重洗】</span>【${RELIC_STONE_META[st.id].stoneName}】已套用新機能 <b>${sub ? sub.text : chosenKey}</b>！`);
    }
  } else {
    let oldSub = rsComputeSubAffixBonus(st);
    if (typeof logSys === 'function') {
      logSys(`<span class="text-slate-300">↩【機能詞綴重洗】已保留【${RELIC_STONE_META[st.id].stoneName}】原機能（${oldSub ? oldSub.text : '原詞綴'}）。</span>`);
    }
  }
  if (typeof renderTabs === 'function') renderTabs(true);
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  return { ok: true, applied, finalKey: st.relicSubKey };
}

// ----- 六、舊存檔無痛遷移（將既有的舊遺物裝備自動轉為遺物石） -----
function rsMigrateLegacyRelics(optWarehouse) {
  if (typeof player === 'undefined' || !player) return 0;
  let migrated = 0;

  function _toStone(it) {
    let star = Math.max(0, Math.min(3, Math.floor(Number(it.relicStar) || 0)));
    let pct = star > 0 ? 50 : (it.relicPowerPct != null ? it.relicPowerPct : 40);
    rsRecordDexBest(it.id, pct);
    let obj = {
      id: it.id, uid: it.uid || (typeof uid === 'function' ? uid() : ('rs_mig_' + Math.random().toString(36).slice(2, 8))),
      cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: false, lock: !!it.lock, junk: false,
      relicPowerPct: pct, relicRefines: it.relicRefines || 0, relicStar: star
    };
    if (Array.isArray(it.gw) && it.gw.length) obj.gw = it.gw.slice();
    return obj;
  }

  // 1. 玩家身上裝備欄若仍穿著舊遺物裝備 → 卸下並轉為 40%/50% 遺物石入袋
  if (player.eq) {
    for (let slot in player.eq) {
      let it = player.eq[slot];
      if (it && isRelicStoneItem(it)) {
        player.inv.push(_toStone(it));
        player.eq[slot] = null;
        migrated++;
      }
    }
  }
  // 2. 背包內既有舊遺物裝備（缺少 relicPowerPct）→ 補齊遺物石屬性並合併同品階堆疊
  if (Array.isArray(player.inv)) {
    for (let i = 0; i < player.inv.length; i++) {
      let it = player.inv[i];
      if (it && isRelicStoneItem(it)) {
        let cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
        if (it.relicPowerPct == null) {
          let conv = _toStone(it);
          conv.cnt = cnt;
          player.inv[i] = conv;
          migrated += cnt;
        }
      }
    }
    rsCompactRelicStoneStacks(player.inv);
  }
  // 3. 傭兵身上若穿著舊遺物裝備 → 轉為遺物石退回玩家背包
  if (Array.isArray(player.allies)) {
    for (let a of player.allies) {
      if (!a || !a.eq) continue;
      for (let slot in a.eq) {
        let it = a.eq[slot];
        if (it && isRelicStoneItem(it)) {
          player.inv.push(_toStone(it));
          a.eq[slot] = null;
          migrated++;
        }
      }
    }
  }
  // 4. 共用倉庫內既有舊遺物裝備（缺少 relicPowerPct）→ 補齊遺物石屬性並保留原堆疊數（僅於有變更時回寫）
  let whMigrated = 0;
  try {
    let wh = (optWarehouse && typeof optWarehouse === 'object') ? optWarehouse
      : (typeof loadWarehouse === 'function' ? loadWarehouse() : null);
    if (wh && Array.isArray(wh.items)) {
      let nextItems = [];
      let whChanged = false;
      for (let i = 0; i < wh.items.length; i++) {
        let it = wh.items[i];
        if (it && isRelicStoneItem(it)) {
          let cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
          if (it.relicPowerPct == null) {
            let conv = _toStone(it);
            conv.cnt = cnt;
            nextItems.push(conv);
            whMigrated += cnt;
            whChanged = true;
            continue;
          }
        }
        nextItems.push(it);
      }
      if (whChanged && typeof saveWarehouse === 'function') {
        wh.items = nextItems;
        saveWarehouse(wh);
        migrated += whMigrated;
      }
    }
  } catch (e) {
    if (typeof console !== 'undefined' && console.warn) console.warn('rsMigrateLegacyRelics warehouse', e);
  }
  // 5. v4.57 非破壞性向上補齊：舊存檔中低於該階保底效能（T1:10 / T2:18 / T3:26 / T4:35）的遺物石自動補至階級下限
  //    （只升不降、不刪石、不動堆疊／星級／鎖定；下限 ≤ 35 < 50，不影響 js/36-relic-breakthrough.js 的滿值覺醒門檻）
  let lifted = 0;
  let whLifted = 0;
  function _liftStone(st) {
    if (!st || !isRelicStoneItem(st)) return 0;
    let meta = RELIC_STONE_META[st.id];
    let floorPct = rsMinPowerPctForTier(meta ? meta.tier : 1);
    let cur = Math.round(Number(st.relicPowerPct) || 0);
    if (cur > 0 && cur < floorPct) {
      st.relicPowerPct = floorPct;
      rsRecordDexBest(st.id, floorPct);
      return Math.max(1, Math.floor(Number(st.cnt) || 1));
    }
    return 0;
  }
  function _liftHostSockets(host, autoAwakenSub) {
    if (!host || !Array.isArray(host.relicStones)) return 0;
    let n = 0;
    for (let j = 0; j < host.relicStones.length; j++) {
      let st = host.relicStones[j];
      n += _liftStone(st);
      if (autoAwakenSub && st && rsIsT12SubEligible(st) && !st.relicSubKey) {
        st.relicSubKey = rsRollSubAffixKey();
        n++;
      }
    }
    return n;
  }
  if (Array.isArray(player.inv)) {
    let invLifted = 0;
    for (let i = 0; i < player.inv.length; i++) {
      let it = player.inv[i];
      if (!it) continue;
      invLifted += _liftStone(it);
      invLifted += _liftHostSockets(it, false);
    }
    if (invLifted > 0) {
      rsCompactRelicStoneStacks(player.inv);
      lifted += invLifted;
    }
  }
  if (player.eq) {
    for (let slot in player.eq) lifted += _liftHostSockets(player.eq[slot], true);
  }
  if (Array.isArray(player.allies)) {
    for (let a of player.allies) {
      if (!a || !a.eq) continue;
      for (let slot in a.eq) lifted += _liftHostSockets(a.eq[slot], true);
    }
  }
  try {
    let wh2 = (optWarehouse && typeof optWarehouse === 'object') ? optWarehouse
      : (typeof loadWarehouse === 'function' ? loadWarehouse() : null);
    if (wh2 && Array.isArray(wh2.items)) {
      for (let i = 0; i < wh2.items.length; i++) {
        let it = wh2.items[i];
        if (!it) continue;
        whLifted += _liftStone(it);
        whLifted += _liftHostSockets(it);
      }
      if (whLifted > 0 && typeof saveWarehouse === 'function') {
        saveWarehouse(wh2);
        lifted += whLifted;
      }
    }
  } catch (e) {
    if (typeof console !== 'undefined' && console.warn) console.warn('rsMigrateLegacyRelics lift warehouse', e);
  }

  if (migrated > 0 || lifted > 0) {
    if (typeof calcStats === 'function') calcStats();
    if (migrated > 0 && typeof logSys === 'function') {
      let whNote = whMigrated > 0 ? `（含共用倉庫 ${whMigrated} 件）` : '';
      logSys(`<span class="text-cyan-300 font-bold">💎【系統遷移】已將舊存檔中 ${migrated} 件遺物${whNote}無損轉換為「遺物石」（保底 40%～50%），請至奇岩【遺物工匠 · 歐林】鑲嵌至裝備！</span>`);
    }
    if (lifted > 0 && typeof logSys === 'function') {
      let whLiftNote = whLifted > 0 ? `（含共用倉庫 ${whLifted} 顆）` : '';
      logSys(`<span class="text-emerald-300 font-bold">💎【階級數值校準】已為舊存檔中 ${lifted} 顆低於階級保底之遺物石${whLiftNote}自動向上補齊效能下限！</span>`);
    }
  }
  return migrated + lifted;
}

// ----- 七、Tooltip 與描述產生器（遺物石本體 + 已鑲嵌裝備孔位預覽） -----
// opts.html = true 時輸出彩色標籤徽章 HTML；預設輸出純文字，確保搜尋索引與 _rsEscHtml 呼叫端絕不外洩 raw HTML
function rsFormatStoneBriefEffects(sc, opts) {
  if (!sc) return [];
  let useHtml = !!(opts && opts.html);
  let lines = [];
  const LABELS = {
    hit:'命中', dmgBonus:'傷害', ac:'AC', dr:'DR', mr:'MR', er:'ER',
    str:'力量', dex:'敏捷', con:'體質', int:'智力', wis:'精神', cha:'魅力',
    atkSpdPct:'攻速', mdmg:'魔傷', extraMp:'SP', mhp:'HP', mmp:'MP', hpR:'回血', mpR:'回魔',
    meleeHit:'近命', rangedHit:'遠命', meleeDmg:'近傷', rangedDmg:'遠傷',
    meleeDmgPct:'近傷', rangedDmgPct:'遠傷', extraHit:'額外命中', extraDmg:'額外傷害',
    mcrit:'爆率', mcritDmg:'爆傷', rcrit:'遠爆', rcritDmg:'遠爆傷',
    resFire:'火抗', resWater:'水抗', resWind:'風抗', resEarth:'地抗', resNone:'無抗',
    block:'格擋', weightCap:'負重', moveSpeedPct:'移速', magicHit:'魔命',
    thorns:'反傷', dmgReflect:'魔反', dotMpRefund:'異常回魔', statusHealHp:'異常回血',
    physDrGated:'週期物減', abnormalResist:'全異常抗', freezeResist:'冰凍抗',
    sleepResist:'睡眠抗', stunResist:'暈眩抗', potionBonus:'藥水回復',
    petDmgAll:'寵傷', petHitAll:'寵命', petHpAll:'寵血', petMdmgAll:'寵魔', petMpRAll:'寵回魔',
    summonDmg:'召傷', summonHit:'召命', summonMdmg:'召魔', weakHitBonus:'弱點洞察',
    heavyBonusDmg:'重擊固傷', eleBonusDmgFlat:'元素固傷',
    immParalyzeBonusDmg:'抗麻追加傷', frozenBonusDmg:'冰傷追加', poisonedBonusDmg:'毒傷追加',
    slowedBonusDmg:'緩傷追加', silencedBonusDmg:'默傷追加',
    crushDr:'重擊減傷', hitstunReduce:'僵直減免', lowMpRegenBonus:'低魔回魔',
    aggroWeight:'仇恨權重', extraMpPerEn:'每強化SP'
  };
  let statParts = [];
  for (let k in sc.stats) {
    let v = sc.stats[k];
    if (!v) continue;
    let disp = (k === 'ac') ? -v : v;
    let unit = /Pct|crit|res|block|moveSpeed|Resist|DrGated|crushDr|potionBonus|hitstunReduce/.test(k) ? '%' : '';
    statParts.push(`${LABELS[k] || k} ${disp > 0 ? '+' : ''}${disp}${unit}`);
  }
  if (statParts.length) lines.push(statParts.join(' / '));
  const _tagB = (k) => {
    let defName = (typeof MONSTER_TAG_DEFS !== 'undefined' && MONSTER_TAG_DEFS[k] && MONSTER_TAG_DEFS[k].name)
      || (RELIC_RACE_GROUPS[k] && RELIC_RACE_GROUPS[k].label)
      || RELIC_ELE_LABELS[k] || k;
    if (useHtml && typeof renderTagBadge === 'function' && typeof MONSTER_TAG_DEFS !== 'undefined' && MONSTER_TAG_DEFS[k]) {
      return renderTagBadge(k, { compact: true });
    }
    return `【${defName}】`;
  };
  const _specRaceB = (rawRace) => (typeof MONSTER_TAG_DEFS !== 'undefined' && MONSTER_TAG_DEFS[rawRace] && MONSTER_TAG_DEFS[rawRace].layer === 'race')
    ? _tagB(rawRace)
    : `【${rawRace}】`;
  if (sc.raceDmg) lines.push(`🎯 對 ${_tagB(sc.raceDmg.group)} 傷害 +${sc.raceDmg.pct}%`);
  if (sc.eleDmg)  lines.push(`✨ 對 ${_tagB(sc.eleDmg.ele)} 傷害 +${sc.eleDmg.pct}%`);
  if (sc.vampPct > 0) lines.push(`🩸 命中吸血 +${+(sc.vampPct * 100).toFixed(1)}%`);
  if (sc.specials.hardSkinPenPct) lines.push(`🗡️ 穿透硬皮 ${sc.specials.hardSkinPenPct}%`);
  if (sc.specials.spellIgnoreMrPct) lines.push(`🔮 無視魔抗 ${sc.specials.spellIgnoreMrPct}%`);
  if (sc.specials.weakExpose) lines.push(`🎯 近戰命中機率觸發【弱點曝光】`);
  if (sc.specials.poisonResist) lines.push(`🛡️ 毒抗 +${sc.specials.poisonResist}%`);
  if (sc.specials.freezeResist && !sc.stats.freezeResist) lines.push(`❄️ 冰抗 +${sc.specials.freezeResist}%`);
  if (sc.specials.paralyzeResist) lines.push(`⚡ 麻痺抗性 +${sc.specials.paralyzeResist}%`);
  if (sc.specials.sleepResist && !sc.stats.sleepResist) lines.push(`💤 睡眠抗性 +${sc.specials.sleepResist}%`);
  if (sc.specials.slowResist) lines.push(`🐢 緩速抗性 +${sc.specials.slowResist}%`);
  if (sc.specials.burnResist) lines.push(`🔥 灼燒抗性 +${sc.specials.burnResist}%`);
  if (sc.specials.blindResist) lines.push(`🕶️ 致盲抗性 +${sc.specials.blindResist}%`);
  if (sc.specials.silenceResist) lines.push(`🔇 沉默抗性 +${sc.specials.silenceResist}%`);
  if (sc.specials.stoneResist) lines.push(`🗿 石化抗性 +${sc.specials.stoneResist}%`);
  if (sc.specials.comboForceCritChance) lines.push(`💥 雙擊必爆機率 ${Math.round(sc.specials.comboForceCritChance * 100)}%`);
  if (sc.specials.iaiCritChance) lines.push(`⚔️ 居合必爆機率 ${Math.round(sc.specials.iaiCritChance * 100)}%`);
  if (sc.specials.counterBarrierX2Chance) lines.push(`🛡️ 反擊屏障×2 機率 ${Math.round(sc.specials.counterBarrierX2Chance * 100)}%`);
  if (sc.specials.polyAtkSpdPct) lines.push(`🐾 變身狀態攻速 +${sc.specials.polyAtkSpdPct}%（武器相符時加算生效）`);
  if (sc.specials.polyAllStats) lines.push(`🌟 變身狀態全六圍 +${sc.specials.polyAllStats}`);
  if (sc.specials.polyControlRing) lines.push(`💍 鑲嵌後可自由選擇變身（等同變形控制戒指）`);
  if (sc.specials.meleeHaste) lines.push(`⚔️ 裝備近戰武器攻速 +${sc.specials.meleeHaste}%`);
  if (sc.specials.equipHaste) lines.push(`⚡ 常駐加速效果（攻速／移速 +33%，與加速藥水／加速術不重疊）`);
  if (sc.specials.highestAttrPlus !== undefined) {
    lines.push(sc.specials.highestAttrPlus ? `📈 最高六圍屬性 +1（並列皆加，已解鎖）` : `🔒 最高六圍屬性 +1（需洗練至 30% 解鎖）`);
  }
  if (sc.specials.hasteStrikeBonus) lines.push(`🐝 加速狀態普攻命中／傷害 +${sc.specials.hasteStrikeBonus}（命中後解除加速）`);
  if (sc.specials.eleConvert) {
    let el = RELIC_ELE_LABELS[sc.specials.eleConvert.ele] || sc.specials.eleConvert.ele;
    lines.push(sc.specials.eleConvert.unlocked ? `🔥 普攻轉為${el}（已解鎖）` : `🔒 普攻轉為${el}（需洗練至 30% 解鎖）`);
  }
  if (sc.specials.flameDkMorph !== undefined) {
    lines.push(sc.specials.flameDkMorph ? `🔥 專屬變身【烈焰的死亡騎士】（已解鎖）` : `🔒 專屬變身【烈焰的死亡騎士】（需洗練至 30% 解鎖）`);
  }
  if (sc.specials.dantesMorph !== undefined) {
    lines.push(sc.specials.dantesMorph ? `👑 專屬變身【真死亡騎士 冥皇丹特斯】（已解鎖）` : `🔒 專屬變身【真死亡騎士 冥皇丹特斯】（需洗練至 30% 解鎖）`);
  }
  if (sc.specials.darkCritMorph !== undefined) {
    lines.push(sc.specials.darkCritMorph ? `🦇 會心一擊轉化為【飛翼雙連】（已解鎖）` : `🔒 會心一擊轉化為【飛翼雙連】（需洗練至 30% 解鎖）`);
  } else if (sc.specials.morphUnlocked !== undefined && sc.specials.flameDkMorph === undefined && sc.specials.dantesMorph === undefined) {
    lines.push(sc.specials.morphUnlocked ? `👑 專屬變身姿態（已解鎖）` : `🔒 專屬變身姿態（需洗練至 30% 解鎖）`);
  }
  if (sc.specials.counterAllEle !== undefined) {
    lines.push(sc.specials.counterAllEle ? `🌀 普攻強制剋制地／水／火／風全屬性（×1.4，已解鎖）` : `🔒 普攻強制剋制全屬性（需洗練至 30% 解鎖）`);
  }
  if (Array.isArray(sc.specials.counterEles) && sc.specials.counterEles.length) {
    lines.push(`⚔️ 對 ${sc.specials.counterEles.map(e => _tagB(e)).join('、')} 普攻強制剋制（×1.4）`);
  }
  if (sc.specials.bonespike !== undefined) {
    lines.push(sc.specials.bonespike ? `🦴 連射累積骨刺、普攻引爆每層 20 固傷（已解鎖）` : `🔒 連射骨刺爆裂（需洗練至 30% 解鎖）`);
  }
  if (sc.specials.rapidMax !== undefined) {
    lines.push(sc.specials.rapidMax ? `🏹 連射箭矢數量最大化（已解鎖）` : `🔒 連射箭矢最大化（需洗練至 30% 解鎖）`);
  }
  if (sc.specials.dotCrit !== undefined) {
    lines.push(sc.specials.dotCrit ? `☠️ 持續傷害（毒／流血／灼燒）可觸發爆擊（已解鎖）` : `🔒 持續傷害可爆擊（需洗練至 30% 解鎖）`);
  }
  if (sc.specials.wearerEle) lines.push(`✨ 自身化為 ${_tagB(sc.specials.wearerEle)} 屬性體質`);
  if (sc.specials.noBleed) lines.push(`🩸 免疫流血狀態`);
  if (sc.specials.fireNullify) lines.push(`🔥 免疫火屬性一般攻擊（10s冷卻）`);
  if (sc.specials.noEvade) lines.push(`🎯 普攻無視敵人迴避`);
  if (sc.specials.unBonus) lines.push(`✝️ 對不死族／惡魔追加神聖傷害`);
  if (sc.specials.giantBonus) lines.push(`🗿 對巨人族額外傷害 +1~20`);
  if (sc.specials.hardWear) lines.push(`🔨 命中硬皮機率施加破甲（磨耗強度 ${sc.specials.hardWear}）`);
  if (sc.specials.swordStr) lines.push(`⚔️ 裝備單／雙手劍時力量 +${sc.specials.swordStr}`);
  if (sc.specials.mrPerWisScale) lines.push(`🛡️ 依精神轉化額外 MR（效能 ${Math.round(sc.specials.mrPerWisScale * 100)}%）`);
  if (sc.specials.drPerEr) lines.push(`🛡️ 每 ${sc.specials.drPerEr} ER 轉化 DR（效能 ${Math.round((sc.specials.drPerErScale || 1) * 100)}%）`);
  if (sc.specials.lvDmgDiv) lines.push(`📈 每 ${sc.specials.lvDmgDiv} 級提升額外傷害（效能 ${Math.round((sc.specials.lvDmgScale || 1) * 100)}%）`);
  if (sc.specials.lvHitDiv) lines.push(`🎯 每 ${sc.specials.lvHitDiv} 級提升額外命中（效能 ${Math.round((sc.specials.lvHitScale || 1) * 100)}%）`);
  if (sc.specials.slowScaleDmgScale) lines.push(`🔨 依攻擊間隔緩慢度追加近傷（效能 ${Math.round(sc.specials.slowScaleDmgScale * 100)}%）`);
  if (sc.specials.slaughterHits) lines.push(`⚔️ 【屠宰者】連擊段數提升至 ${sc.specials.slaughterHits} 次`);
  if (sc.specials.slaughterRandom) lines.push(`⚔️ 【屠宰者】隨機追擊強化`);
  if (sc.specials.grazeDmgPct) lines.push(`🥊 擦傷傷害係數 ${sc.specials.grazeDmgPct}%`);
  if (sc.specials.undeadImmune) lines.push(`✝️ 受不死族攻擊 ${sc.specials.undeadImmune.rate}% 免疫（${sc.specials.undeadImmune.cdSec}s冷卻）`);
  if (sc.specials.critDmgLowHp) lines.push(`🩸 HP 低於 ${sc.specials.critDmgLowHp.hp} 時近戰爆傷 +${sc.specials.critDmgLowHp.add}%`);
  if (sc.specials.partnerHit) {
    let phTxt = Object.entries(sc.specials.partnerHit).map(([k, v]) => `${k}+${v}`).join('／');
    if (phTxt) lines.push(`🐾 夥伴／召喚獸命中加成（${phTxt}）`);
  }
  if (Array.isArray(sc.specials.grantSkills) && sc.specials.grantSkills.length) {
    let gsNames = sc.specials.grantSkills.map(sid => (DB.skills && DB.skills[sid] && DB.skills[sid].n) || sid).join('、');
    lines.push(`📖 賦予技能：【${gsNames}】`);
  }
  if (sc.specials.killHealHp) lines.push(`💚 擊殺敵人回復 ${sc.specials.killHealHp} HP`);
  if (sc.specials.killTeamHealPct) lines.push(`💚 擊殺敵人全隊回復 ${sc.specials.killTeamHealPct}% HP`);
  if (sc.specials.hpOnHit) lines.push(`🩸 普攻命中回復 ${sc.specials.hpOnHit} HP`);
  if (sc.specials.mpOnHitChance) lines.push(`💙 普攻命中 ${Math.round(sc.specials.mpOnHitChance * 100)}% 回復 ${sc.specials.mpOnHitAmt || 4} MP`);
  if (sc.specials.mpOnComboHit) lines.push(`💙 雙擊追擊命中回復 ${sc.specials.mpOnComboHit} MP`);
  if (sc.specials.bossEncounterPct) lines.push(`👑 首領遭遇率 +${sc.specials.bossEncounterPct}%`);
  if (sc.specials.eff === 'cleave') lines.push(`⚔️ 切割：重擊觸發攻速 +20%（2s）`);
  else if (sc.specials.eff === 'magicstrike') lines.push(`🔮 魔擊：依力量機率追加重擊魔擊`);
  else if (sc.specials.eff === 'bleed') lines.push(`🩸 普攻機率附加流血`);
  else if (sc.specials.eff === 'stun_strike') lines.push(`🔨 鈍擊：機率擊暈並削弱硬皮`);
  if (sc.specials.statArray) lines.push(`🔮 魔力法陣：依體質／敏捷／力量轉化攻速、近傷、遠傷`);
  if (sc.specials.liningChain) lines.push(`🛡️ 盔甲內襯：輕甲 AC-10／MR+10（重甲半額）`);
  if (sc.specials.autoReviveScroll) lines.push(`💫 隊友／寵物陣亡立即自動使用復活卷軸`);
  if (sc.specials.summonCtrl) lines.push(`💍 等同召喚控制戒指（自選召喚物與擴充上限）`);
  if (sc.specials.petReviveBuff) lines.push(`🐾 寵物復活後獲得強化增益`);
  if (sc.specials.necroBook) lines.push(`💀 死靈魔典：擊殺敵人全隊回血並召喚骷髏`);
  if (sc.specials.stealth) lines.push(`👤 隱蔽潛行（等同隱身狀態）`);
  if (sc.specials.freeChill) lines.push(`❄️ 免費施放【寒冷戰慄】`);
  if (sc.specials.fireballBurst) lines.push(`🔥 【火球術】強化爆裂`);
  if (sc.specials.fullHpMpHalf) lines.push(`💧 滿血時技能消耗 MP 減半`);
  if (sc.specials.spellbladeBuff) lines.push(`⚔️ 魔劍強化：施法觸發物理增幅`);
  if (sc.specials.lowHpPotionX2) lines.push(`🧪 低血量時藥水回復量 ×2`);
  if (sc.specials.relicDropX2) lines.push(`💎 遺物掉落率倍增（含離線掛機）`);
  if (sc.specials.trackBoost) lines.push(`🧭 追蹤尋怪強化`);
  if (sc.specials.showMobEle) lines.push(`👁️ 顯示敵人屬性弱點`);
  if (sc.specials.allLures) lines.push(`🎯 同時啟用全種族誘餌效果`);
  if (sc.specials.stoneEssence) lines.push(`🪨 石魔精華強化`);
  if (sc.specials.playerHardSkin) lines.push(`🛡️ 獲得 30 點硬皮護盾池`);
  if (sc.specials.aggroHide) lines.push(`🌫️ 降低自身仇恨吸引`);
  if (sc.specials.corrosiveJellySkin) lines.push(`🧪 腐蝕黏液護體：削弱近戰攻擊者`);
  if (sc.specials.charmOnHit) lines.push(`💘 命中機率魅惑敵人`);
  if (sc.specials.golemMarkDebuff) lines.push(`🗿 承受重擊觸發高崙印記`);
  if (sc.specials.autocastBacklash) lines.push(`⚡ 自動施法反噬強化`);
  if (sc.procs.procSkill) {
    let sn = (DB.skills && DB.skills[sc.procs.procSkill.skId] && DB.skills[sc.procs.procSkill.skId].n) || '法術';
    lines.push(`⚡ 攻擊 ${sc.procs.procSkill.rate}% 觸發【${sn}】`);
  }
  if (sc.procs.procSkill2) {
    let sn2 = (DB.skills && DB.skills[sc.procs.procSkill2.skId] && DB.skills[sc.procs.procSkill2.skId].n) || '法術';
    lines.push(`✨ 攻擊 ${sc.procs.procSkill2.rate}% 雙重觸發【${sn2}】`);
  }
  if (sc.procs.spellProc) lines.push(`🌪️ 攻擊 ${sc.procs.spellProc.rate}% 觸發【${sc.procs.spellProc.sp.skn || '武器魔法'}】`);
  if (sc.procs.procDualSkill) lines.push(`☄️ 攻擊 ${sc.procs.procDualSkill.rate}% 觸發【${sc.procs.procDualSkill.skn}】`);
  if (sc.procs.procFireSkillRate) lines.push(`🔥 攻擊 ${sc.procs.procFireSkillRate}% 隨機觸發火系法術`);
  if (sc.procs.windSpellProcRate) lines.push(`🌪️ 攻擊 ${sc.procs.windSpellProcRate}% 觸發風系法術`);
  if (sc.procs.selfBuffProc) {
    let sb = (DB.skills && DB.skills[sc.procs.selfBuffProc.skId] && DB.skills[sc.procs.selfBuffProc.skId].n) || '庇護';
    lines.push(`🛡️ 攻擊 ${sc.procs.selfBuffProc.rate}% 觸發自身【${sb}】`);
  }
  if (sc.procs.procHealSkill) {
    let hb = (DB.skills && DB.skills[sc.procs.procHealSkill.skId] && DB.skills[sc.procs.procHealSkill.skId].n) || '治癒';
    lines.push(`💚 攻擊 ${sc.procs.procHealSkill.rate}% 觸發【${hb}】`);
  }
  if (sc.procs.procHealFlat) lines.push(`💚 命中 ${sc.procs.procHealFlat.rate}% 回復 ${sc.procs.procHealFlat.hp} HP`);
  if (sc.procs.procStatusSkill) {
    let ss = (DB.skills && DB.skills[sc.procs.procStatusSkill.skId] && DB.skills[sc.procs.procStatusSkill.skId].n) || '異常';
    lines.push(`🌀 攻擊 ${sc.procs.procStatusSkill.rate}% 觸發【${ss}】`);
  }
  if (sc.procs.procPoison) lines.push(`☠️ 攻擊 ${sc.procs.procPoison.rate}% 施毒（${Array.isArray(sc.procs.procPoison.dmg) ? sc.procs.procPoison.dmg[0] : sc.procs.procPoison.dmg}點）`);
  if (sc.procs.procPoisonPct) lines.push(`☠️ 命中附加目標傷害 ${sc.procs.procPoisonPct.pct}% 劇毒（${sc.procs.procPoisonPct.dur}s）`);
  if (sc.procs.procBurn) lines.push(`🔥 攻擊附帶灼燒（每跳 ${sc.procs.procBurn.dmg} 點）`);
  if (sc.procs.dragonStrike) lines.push(`🐉 攻擊 ${sc.procs.dragonStrike.rate}% 觸發【龍的一擊】`);
  if (sc.procs.dragonSlayStrike) lines.push(`🐲 攻擊 ${sc.procs.dragonSlayStrike.rate}% 觸發【滅龍的一擊】`);
  if (sc.procs.critFuryHaste) lines.push(`🔥 爆擊觸發攻速 +${sc.procs.critFuryHaste.pct}%（${sc.procs.critFuryHaste.sec}s）`);
  if (sc.procs.dblStrikeRate) lines.push(`⚔️ 普攻 ${sc.procs.dblStrikeRate}% 機率造成 2 倍傷害`);
  if (sc.procs.comboRate) lines.push(`⚔️ 雙擊機率 +${sc.procs.comboRate}%`);
  if (sc.procs.rapidfire) lines.push(`🏹 連射機率 +${sc.procs.rapidfire}%`);
  if (sc.procs.pierceChance) lines.push(`🔱 穿透機率 +${sc.procs.pierceChance}%`);
  if (sc.procs.heavyRatePct) lines.push(`🔨 重擊機率 +${sc.procs.heavyRatePct}%`);
  if (sc.procs.missGrazeRate) lines.push(`🥊 未命中 ${sc.procs.missGrazeRate}% 轉為擦傷`);
  if (sc.procs.onHitEleDmg) lines.push(`💥 命中 ${sc.procs.onHitEleDmg.rate}% 追加 ${sc.procs.onHitEleDmg.dmg} 元素傷`);
  if (sc.procs.hitEchoMagic) lines.push(`🔥 命中 ${sc.procs.hitEchoMagic.rate}% 追加火屬性魔傷回響`);
  if (sc.procs.traumaProc) lines.push(`🩸 命中 ${sc.procs.traumaProc.pct}% 施加創傷（+${sc.procs.traumaProc.dmg}/層，上限 ${sc.procs.traumaProc.maxStacks} 層）`);
  if (sc.procs.strawCurse) lines.push(`🎎 命中 ${sc.procs.strawCurse.rate}% 種下詛咒稻草人（${sc.procs.strawCurse.stacks}層）`);
  if (sc.procs.onHitEleVuln) lines.push(sc.procs.onHitEleVuln.unlocked ? `🔥 命中附加火屬性弱點（已解鎖）` : `🔒 命中附加火屬性弱點（需洗練至 30% 解鎖）`);
  if (sc.procs.onHitWet) lines.push(sc.procs.onHitWet.unlocked ? `💧 命中使目標潮濕（已解鎖）` : `🔒 命中使目標潮濕（需洗練至 30% 解鎖）`);
  if (sc.procs.waterFreezeProc) lines.push(`❄️ 攻擊 ${sc.procs.waterFreezeProc.pct}% 冰凍敵人（${sc.procs.waterFreezeProc.dur}s）`);
  if (sc.procs.windbladeProc) lines.push(`🌪️ 命中 ${sc.procs.windbladeProc.rate}% 附加風刃流血（每秒 ${sc.procs.windbladeProc.dmg}）`);
  if (sc.procs.hardskinFireProc) lines.push(`🔥 命中硬皮目標 ${sc.procs.hardskinFireProc.rate}% 追加火魔傷`);
  if (sc.procs.selfBreakProc) lines.push(`💥 命中 ${sc.procs.selfBreakProc.rate}% 傷害 ×1.5（附帶自身壞物 ${sc.procs.selfBreakProc.dur}s）`);
  if (sc.procs.qiguProc) lines.push(`🔮 奇古獸專屬法術觸發強化`);
  if (sc.procs.judgmentThunder) lines.push(`⚡ 搭配克特之劍觸發強化【審判落雷】`);
  if (sc.procs.onHitCastSkill) {
    let oh = (DB.skills && DB.skills[sc.procs.onHitCastSkill.skId] && DB.skills[sc.procs.onHitCastSkill.skId].n) || '法術';
    lines.push(`💠 命中觸發【${oh}】(${sc.procs.onHitCastSkill.cdSec}s冷卻)`);
  }
  if (sc.procs.auraDmg) lines.push(`☣️ 每 ${(sc.procs.auraDmg.interval/10).toFixed(1)}s 全場脈衝 ${sc.procs.auraDmg.dmg} 傷`);
  if (sc.procs.auraSkill) {
    let ak = (DB.skills && DB.skills[sc.procs.auraSkill.skId] && DB.skills[sc.procs.auraSkill.skId].n) || '雷暴';
    lines.push(`⛈️ 每 ${(sc.procs.auraSkill.interval/10).toFixed(1)}s 自動施放【${ak}】`);
  }
  if (sc.procs.castOnHurt) lines.push(`⚡ 受擊 ${sc.procs.castOnHurt.rate}% 反擊施法`);
  if (sc.procs.hurtRapidfire) lines.push(`🏹 受物理傷害 ${sc.procs.hurtRapidfire.rate}% 反射連射`);
  if (sc.procs.crushTornado) lines.push(`🌪️ 受重擊 ${sc.procs.crushTornado.rate}% 免費施放【龍捲風】`);
  if (sc.procs.hurtExplode) lines.push(`💥 受物理傷害時爆裂反擊（基礎傷 ${sc.procs.hurtExplode}）`);
  if (sc.procs.onDmgHeal) lines.push(`🩹 受擊自動施放治癒 (${sc.procs.onDmgHeal.cd}s冷卻)`);
  if (sc.procs.procInstakill) {
    let _ikNote = sc.procs.procInstakill.hasteSec ? `（觸發攻速 +20% ${sc.procs.procInstakill.hasteSec}s）` : '';
    lines.push(`☠️ 非首領即死機率 ${+(sc.procs.procInstakill.p * 100).toFixed(2)}%${_ikNote}`);
  }
  if (sc.procs.crushInstakill) lines.push(`☠️ 重擊即死低等非首領（${sc.procs.crushInstakill.cdSec}s冷卻，回血 +${sc.procs.crushInstakill.healHp}）`);
  if (sc.procs.stoneInstakill) lines.push(`🗿 對石化目標 ${sc.procs.stoneInstakill.rate}% 機率即死`);
  if (sc.procs.instakillFull) lines.push(`☠️ 命中滿血非首領 ${+(sc.procs.instakillFull * 100).toFixed(2)}% 機率即死`);
  if (sc.mults.fullHpMult) lines.push(`🏹 對滿血敵人傷害 ×${sc.mults.fullHpMult}`);
  if (sc.mults.fullHpMultTriple) lines.push(`🏹 滿血三重矢傷害 ×${sc.mults.fullHpMultTriple}`);
  if (sc.mults.hardSkinMult) lines.push(`🔨 對硬皮敵人傷害 ×${sc.mults.hardSkinMult}`);
  if (sc.mults.softMult) lines.push(`⚔️ 對無硬皮敵人傷害 ×${sc.mults.softMult}`);
  if (sc.mults.heavyMult) lines.push(`💥 重擊傷害 ×${sc.mults.heavyMult}`);
  if (sc.mults.raceBonus) {
    lines.push(`🎯 特攻：對 ${_specRaceB(sc.mults.raceBonus.race)} 傷害 ×${sc.mults.raceBonus.mult}`);
  }
  if (sc.mults.raceFlat) {
    lines.push(`🗡️ 特攻：對 ${_specRaceB(sc.mults.raceFlat.race)} 額外固傷 +${sc.mults.raceFlat.add}`);
  }
  if (sc.mults.raceDr) {
    lines.push(`🛡️ 防禦：受 ${_specRaceB(sc.mults.raceDr.race)} 攻擊傷害 -${sc.mults.raceDr.pct}%`);
  }
  if (sc.mults.eleBonusDmg) {
    let elTxt = sc.mults.eleBonusDmg.ele === 'none' ? '【無屬性】' : _tagB(sc.mults.eleBonusDmg.ele);
    lines.push(`✨ 對 ${elTxt} 敵人額外固傷 +${sc.mults.eleBonusDmg.add}`);
  }
  if (sc.mults.eleWpnMult) {
    lines.push(`🔮 裝備 ${_tagB(sc.mults.eleWpnMult.ele)} 武器時傷害 ×${sc.mults.eleWpnMult.mult}`);
  }
  if (sc.mults.petSkillDmgMult) lines.push(`🐾 寵物技能傷害 ×${sc.mults.petSkillDmgMult}`);
  if (sc.mults.groupHealMult) lines.push(`💚 群體治癒效果 ×${sc.mults.groupHealMult}`);
  if (sc.mults.poisonMult) lines.push(`☠️ 劇毒持續傷害 ×${sc.mults.poisonMult}`);
  if (sc.mults.poisonHealMult) lines.push(`🧪 毒傷轉治療倍率 ×${sc.mults.poisonHealMult}`);
  if (sc.mults.firePrisonMult) lines.push(`🔥 【火牢】傷害 ×${sc.mults.firePrisonMult}`);
  if (sc.mults.pierceMainMult) lines.push(`🔱 穿透主目標傷害 ×${sc.mults.pierceMainMult}`);
  if (sc.mults.autoCastDmgMult) lines.push(`⚡ 自動施法傷害 ×${sc.mults.autoCastDmgMult}`);
  if (sc.mults.skillDmgMultMap) {
    for (let sid in sc.mults.skillDmgMultMap) {
      let snm = (DB.skills && DB.skills[sid] && DB.skills[sid].n) || sid;
      lines.push(`✨ 【${snm}】傷害 ×${sc.mults.skillDmgMultMap[sid]}`);
    }
  }
  if (sc.specials.bossLegendPower) {
    lines.push(`✦ 王魂傳奇【${sc.specials.bossLegendPower.name}】：${sc.specials.bossLegendPower.desc}`);
  }
  return lines;
}

function rsBuildStoneDescHTML(stoneInst) {
  let meta = stoneInst && RELIC_STONE_META[stoneInst.id];
  if (!meta) return '';
  let effPct = rsEffectivePowerPct(stoneInst);
  let qm = rsQualityMeta(stoneInst.relicPowerPct || 10, stoneInst.relicStar || 0);
  let sc = rsComputeScaledStone(stoneInst);
  let lines = rsFormatStoneBriefEffects(sc, { html: true });
  let starTxt = (stoneInst.relicStar || 0) > 0 ? ` <span style="color:#fbbf24;">${'★'.repeat(stoneInst.relicStar)}</span>` : '';
  let tagBadges = rsFormatTagBadgesHtml(stoneInst);
  let html = `<div style="margin-top:4px;padding:6px 8px;border-radius:6px;border:1px solid ${qm.border};background:${qm.bg};">`;
  html += `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">${_rsTierBadgeHtml(meta.tier, true)}<span style="font-weight:bold;color:${qm.color};">💎 【${meta.slotLabel}遺物石】效能 ${effPct}%（${qm.label}）${starTxt}</span></div>`;
  if (tagBadges) {
    html += `<div style="margin-top:3px;">${tagBadges}</div>`;
  }
  if (meta.exclusiveTargets) {
    html += `<div style="color:#fde047;font-size:12px;margin-top:2px;">⭐ <b>專屬限定：</b>僅可鑲嵌於【${meta.exclusiveNames.join('／')}】<br><span class="text-amber-200">（鑲嵌啟動【古物昇華・神話共鳴】，舊裝戰力貼近神話級！）</span></div>`;
  } else {
    html += `<div style="color:#94a3b8;font-size:11px;margin-top:2px;">可鑲嵌於任意【${meta.slotLabel}】裝備之遺物孔位</div>`;
  }
  if (lines.length) {
    html += `<div style="color:#e2e8f0;font-size:12px;margin-top:4px;line-height:1.5;">${lines.map(l => '・' + l).join('<br>')}</div>`;
  }
  if (rsIsT12SubEligible(stoneInst)) {
    let sub = rsComputeSubAffixBonus(stoneInst);
    if (sub) {
      let capNote = sub.def.cap > 0 ? `（全身同項上限 +${sub.def.cap}${sub.def.unit}）` : '';
      html += `<div style="color:#34d399;font-size:12px;margin-top:4px;padding:3px 6px;border-radius:4px;background:rgba(6,78,59,.45);border:1px solid rgba(52,211,153,.45);">🍀 <b>【T${sub.tier} 農圖機能】${sub.text}</b><span style="color:#a7f3d0;font-size:10px;">${capNote}</span></div>`;
    } else {
      html += `<div style="color:#6ee7b7;font-size:11px;margin-top:4px;">🍀 【T${meta.tier} 專屬啟靈】鑲嵌至裝備時自動免費獲得 1 條農圖／能力詞綴（13 選 1），啟靈後可於歐林 3 選 1 重洗</div>`;
    }
  }
  html += `<div style="color:#94a3b8;font-size:10px;margin-top:3px;">🔒 全身唯一法則：同遺物石全身限裝 1 個</div>`;
  html += `<div style="color:#67e8f9;font-size:11px;margin-top:3px;">♻️ 分解可得：遺物碎片 ×${rsShardYieldForStone(stoneInst)} ｜ 可於奇岩【遺物工匠 · 歐林】洗練、鑲嵌與分解</div>`;
  html += `</div>`;
  return html;
}

function rsBuildSocketDotsHTML(hostItem) {
    if (!hostItem || typeof rsGetMaxSockets !== 'function') return '';
    const maxS = rsGetMaxSockets(hostItem);
    if (!maxS || maxS <= 0) return '';
    const stones = Array.isArray(hostItem.relicStones) ? hostItem.relicStones : [];
    let hasExcl = false;
    let dots = '';
    for (let si = 0; si < maxS; si++) {
        const st = stones[si];
        if (st && typeof RELIC_STONE_META !== 'undefined' && RELIC_STONE_META[st.id]) {
            const qm = (typeof rsQualityMeta === 'function') ? rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0) : { color: '#38bdf8' };
            const ex = (typeof rsComputeExclusiveAscension === 'function') && rsComputeExclusiveAscension(hostItem, st);
            if (ex) hasExcl = true;
            dots += `<span style="color:${ex ? '#fde047' : qm.color}">${ex ? '✦' : '◆'}</span>`;
        } else {
            dots += '<span style="color:#64748b">◇</span>';
        }
    }
    const glow = hasExcl ? 'box-shadow:0 0 6px rgba(251,191,36,0.75);' : '';
    return `<span class="equipment-slot-sockets" style="position:absolute;left:2px;top:50%;transform:translateY(-50%);display:inline-flex;flex-direction:column;align-items:center;gap:1px;padding:2px;border-radius:3px;background:rgba(15,23,42,0.82);font-size:8px;line-height:0.95;pointer-events:none;z-index:8;text-shadow:0 1px 2px #000;${glow}">${dots}</span>`;
}
function rsBuildHostSocketsHTML(hostItem) {
  let maxSlots = rsGetMaxSockets(hostItem);
  if (maxSlots <= 0) return '';
  let stones = Array.isArray(hostItem.relicStones) ? hostItem.relicStones : [];
  let rws = rsEvalHostRunewords(hostItem);
  let cmap = rsGetEquippedConflictMap();
  let hostKey = hostItem.uid || '';
  let html = `<div style="margin-top:6px;padding:6px 8px;border-radius:6px;border:1px solid rgba(56,189,248,.45);background:rgba(15,23,42,.65);">`;
  html += `<div style="color:#38bdf8;font-weight:bold;font-size:12px;">💎 遺物石孔位（${stones.length} / ${maxSlots}）</div>`;
  for (let i = 0; i < maxSlots; i++) {
    let st = stones[i];
    if (!st || !RELIC_STONE_META[st.id]) {
      html += `<div style="color:#64748b;font-size:11px;margin-top:2px;">◇ 孔位 ${i + 1}：空（可鑲嵌遺物石）</div>`;
      continue;
    }
    let meta = RELIC_STONE_META[st.id];
    let effPct = rsEffectivePowerPct(st);
    let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
    let sc = rsComputeScaledStone(st);
    let brief = rsFormatStoneBriefEffects(sc, { html: true }).slice(0, 3).join('；');
    let tagBadges = rsFormatTagBadgesHtml(st);
    let conflict = hostKey ? cmap.inactiveSlots.get(`${hostKey}:${i}`) : null;
    if (conflict) {
      html += `<div style="font-size:11px;margin-top:4px;padding:4px 7px;border-radius:5px;background:rgba(127,29,29,0.38);border-left:3px solid #ef4444;color:#fca5a5;">◆ ${_rsTierBadgeHtml(meta.tier, false)} <b>${meta.stoneName} (${effPct}%・${qm.label})</b> — <b style="color:#fecaca;background:rgba(185,28,28,0.85);padding:1px 5px;border-radius:4px;">⚠️ 同名衝突・未生效</b><div style="font-size:10.5px;color:#fecaca;margin-top:2px;">（與【${_rsEscHtml(conflict.conflictSlotLabel)}・${_rsEscHtml(conflict.conflictHostName)}】${conflict.conflictEffPct}% 同名重複，已保留最高效能者；可至奇岩歐林「免費退回背包」）</div></div>`;
    } else {
      html += `<div style="font-size:11px;margin-top:3px;color:${qm.color};">◆ ${_rsTierBadgeHtml(meta.tier, false)} <b>${meta.stoneName} (${effPct}%・${qm.label})</b> ${tagBadges}${st.lock ? ' 🔒' : ''} <span class="text-slate-300">${brief}</span></div>`;
      let sub = rsComputeSubAffixBonus(st);
      if (sub) {
        html += `<div style="font-size:11px;color:#34d399;margin-left:10px;">🍀 【T${sub.tier} 農圖機能】${sub.text}</div>`;
      }
      let asc = rsComputeExclusiveAscension(hostItem, st);
      if (asc) {
        html += `<div style="font-size:11px;color:#fde047;margin-left:10px;">⭐ 【古物昇華・神話共鳴】：${asc.summary}</div>`;
      }
    }
  }
  if (rws.length) {
    html += `<div style="margin-top:5px;padding-top:4px;border-top:1px solid rgba(250,204,21,0.35);">`;
    for (const rw of rws) {
      html += `<div style="font-size:11px;color:${rw.color};margin-top:2px;">🔮 <b>符文之語【${rw.icon}${rw.name}】</b>：<span style="color:#fef3c7;">${rw.desc}</span></div>`;
    }
    html += `</div>`;
  }
  html += `</div>`;
  return html;
}

// ----- 八、快速鑲嵌彈窗（在背包點選遺物石時直接開） & 奇岩 NPC【遺物工匠 · 歐林】完整工坊介面 -----
let _rsNpcTab = 'socket'; // 'socket' | 'refine' | 'mods' | 'fusion' | 'corrupt' | 'presets' | 'dismantle' | 'exchange'
let _rsSelHostUid = null;
let _rsReplaceIdx = 0;
let _rsSelForgeUid = null;
let _rsSelRefineUid = null;
let _rsSelModUid = null;
let _rsSelFuseMainUid = null;
let _rsSelFuseSacUid = null;
let _rsSelCorruptUid = null;
let _rsArtSearch = '';
let _rsArtFilter = 'all';     // 'all' | 'excl' | 'common' | 'full50' | 'under50' | 'starred' | 'wpn' | 'arm' | 'acc'
let _rsArtTierFilter = 0;     // v4.24 階級篩選：0=全部 | 1..4=T1..T4
let _rsArtTagFilter = null;   // 單選流派標籤快篩
let _rsArtSort = 'tier_desc'; // v4.24 預設階級高→低：'tier_desc' | 'pct_desc' | 'pct_asc' | 'star_desc'
let _rsArtBanner = null; // { tone: 'ok'|'warn'|'err', title, detail }
let _rsPendingConfirm = null; // { type: 'overwrite'|'fuse'|'corrupt', ... }
let _rsArtGuideOpen = false;

const _RS_ARM_SLOTS = new Set(['helm', 'tshirt', 'armor', 'cloak', 'gloves', 'boots', 'shin', 'shield']);
const _RS_ACC_SLOTS = new Set(['amulet', 'ear', 'ring', 'belt']);

function _rsEscHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function _rsIsClassicMode() {
  if (typeof isClassicDeSherine === 'function') return !!isClassicDeSherine();
  return !!(typeof player !== 'undefined' && player && player.classicMode);
}

// 取得結晶／高階材料兌換遺物碎片清單（依模式隔離席琳材料）
function rsGetExchangeOffers() {
  if (_rsIsClassicMode()) {
    return [
      { id: 'mat_grade_legend_core', name: '傳說神兵精粹', shardsPerUnit: 40, icon: '🔶', note: '經典神兵核心材料轉化遺物碎片' },
      { id: 'mat_grade_hero_soul',   name: '英雄武器之魂', shardsPerUnit: 10, icon: '⚔️', note: '經典英雄魂魄轉化遺物碎片' },
      { id: 'aden_holy_emblem',      name: '亞丁聖徽',     shardsPerUnit: 35, icon: '⚜️', note: '高階聖徽轉化遺物碎片' },
      { id: 'gold',                  name: '金幣 2,000,000', shardsPerUnit: 10, goldCost: 2000000, icon: '💰', note: '溢流金幣精煉成遺物碎片' }
    ];
  }
  return [
    { id: 'sherine_crystal_relic', name: '遺物席琳結晶', shardsPerUnit: 40, icon: '🔮', note: '遺物領域結晶高效轉化' },
    { id: 'sherine_crystal',       name: '席琳結晶',     shardsPerUnit: 8,  icon: '💠', note: '溢出結晶轉化遺物碎片' },
    { id: 'aden_holy_emblem',      name: '亞丁聖徽',     shardsPerUnit: 35, icon: '⚜️', note: '高階聖徽結晶轉化' },
    { id: 'gold',                  name: '金幣 2,000,000', shardsPerUnit: 10, goldCost: 2000000, icon: '💰', note: '溢流金幣精煉成遺物碎片' }
  ];
}

// 執行結晶／材料／金幣兌換遺物碎片（v4.63.7 已移除材料換碎片入口）
function rsExchangeCurrencyForShards(currencyId, qty = 1) {
  return { ok: false, reason: '材料換碎片功能已移除，請透過分解遺物石取得遺物碎片' };
  if (typeof player === 'undefined' || !player) return { ok: false, reason: '玩家資料尚未載入' };
  let offers = rsGetExchangeOffers();
  let offer = offers.find(o => o.id === currencyId);
  if (!offer) {
    let classicBlock = _rsIsClassicMode() && (currencyId === 'sherine_crystal' || currencyId === 'sherine_crystal_relic');
    return { ok: false, reason: classicBlock ? '經典無席琳模式不可使用席琳結晶' : '不支援的兌換項目' };
  }
  let maxAvail = offer.goldCost
    ? Math.floor((Number(player.gold) || 0) / offer.goldCost)
    : rsCountInvItem(offer.id);
  if (maxAvail <= 0) return { ok: false, reason: `${offer.name}不足，無法兌換` };

  let count = (qty === 'all') ? maxAvail : Math.floor(Number(qty) || 0);
  if (count <= 0) return { ok: false, reason: '無效的兌換數量' };
  if (count > maxAvail) return { ok: false, reason: `${offer.name}不足（僅有 ${maxAvail} 可用）` };

  if (offer.goldCost) {
    let totalGold = count * offer.goldCost;
    if ((Number(player.gold) || 0) < totalGold) return { ok: false, reason: '金幣不足' };
    player.gold -= totalGold;
  } else {
    if (!rsConsumeInvItem(offer.id, count)) return { ok: false, reason: `${offer.name}扣除失敗` };
  }

  let gainShards = count * offer.shardsPerUnit;
  let _gi = (typeof gainItem === 'function') ? gainItem(RELIC_SHARD_ID, gainShards, true, true) : null;
  if (!_gi) {
    if (offer.goldCost) player.gold += count * offer.goldCost;
    else if (typeof gainItem === 'function') gainItem(offer.id, count, true, true);
    return { ok: false, reason: '遺物碎片發放失敗（已退回消耗）' };
  }
  if (typeof logSys === 'function') {
    let usedDesc = offer.goldCost ? `${(count * offer.goldCost).toLocaleString()} 金幣` : `${offer.name} ×${count}`;
    logSys(`<span class="text-cyan-300 font-bold">✨【遺物工坊】消耗 ${usedDesc} ➔ 獲得【遺物碎片】×${gainShards}</span>`);
  }
  if (typeof renderTabs === 'function') renderTabs(true);
  if (typeof UI !== 'undefined' && UI && typeof UI.updateHud === 'function') UI.updateHud();
  if (typeof saveGame === 'function') saveGame();
  return { ok: true, usedCount: count, gainedShards: gainShards };
}

function _rsMatchesStoneQuery(st, qLower, filterKey) {
  let meta = RELIC_STONE_META[st && st.id];
  if (!meta) return false;
  if (_rsArtTierFilter > 0 && (Number(meta.tier) || 1) !== _rsArtTierFilter) return false;
  if (filterKey === 'excl' && !meta.exclusiveTargets) return false;
  if (filterKey === 'common' && meta.exclusiveTargets) return false;
  if (filterKey === 'full50' && (Number(st.relicPowerPct) || 10) < 50) return false;
  if (filterKey === 'under50' && (Number(st.relicPowerPct) || 10) >= 50) return false;
  if (filterKey === 'starred' && (Number(st.relicStar) || 0) <= 0) return false;
  if (filterKey === 'wpn' && meta.slot !== 'wpn') return false;
  if (filterKey === 'arm' && !_RS_ARM_SLOTS.has(meta.slot)) return false;
  if (filterKey === 'acc' && !_RS_ACC_SLOTS.has(meta.slot)) return false;
  if (!qLower) return true;
  let dbN = (typeof DB !== 'undefined' && DB.items && DB.items[st.id] && DB.items[st.id].n) || '';
  let exclN = Array.isArray(meta.exclusiveNames) ? meta.exclusiveNames.join(' ') : '';
  let tagN = (typeof rsGetStoneTags === 'function' && typeof RELIC_STONE_TAGS !== 'undefined')
    ? rsGetStoneTags(st).map(t => (RELIC_STONE_TAGS[t] && RELIC_STONE_TAGS[t].label) || '').join(' ')
    : '';
  let effN = '';
  try {
    if (typeof rsComputeScaledStone === 'function' && typeof rsFormatStoneBriefEffects === 'function') {
      effN = rsFormatStoneBriefEffects(rsComputeScaledStone(st)).join(' ');
    }
  } catch (e) {}
  let hay = `${meta.stoneName} T${meta.tier || 1} ${meta.slotLabel || ''} ${dbN} ${exclN} ${tagN} ${effN}`.toLowerCase();
  return hay.includes(qLower);
}

function _rsSortStoneList(list, sortMode) {
  return list.slice().sort((a, b) => {
    let sa = a.st ? a.st : a;
    let sb = b.st ? b.st : b;
    let ta = (RELIC_STONE_META[sa.id] && RELIC_STONE_META[sa.id].tier) || 1;
    let tb = (RELIC_STONE_META[sb.id] && RELIC_STONE_META[sb.id].tier) || 1;
    let starA = Number(sa.relicStar) || 0, starB = Number(sb.relicStar) || 0;
    let pctA = rsEffectivePowerPct(sa), pctB = rsEffectivePowerPct(sb);
    if (sortMode === 'pct_asc') {
      if (pctA !== pctB) return pctA - pctB;
      if (starA !== starB) return starA - starB;
      return tb - ta;
    } else if (sortMode === 'star_desc') {
      if (starB !== starA) return starB - starA;
      if (pctB !== pctA) return pctB - pctA;
      return tb - ta;
    } else if (sortMode === 'pct_desc') {
      if (pctB !== pctA) return pctB - pctA;
      if (starB !== starA) return starB - starA;
      return tb - ta;
    } else {
      // v4.24 預設 tier_desc：階級 高→低（T4→T1），同階比效能高→低、再比星級
      if (tb !== ta) return tb - ta;
      if (pctB !== pctA) return pctB - pctA;
      return starB - starA;
    }
  });
}

let _rsPreviewStoneUid = null;
let _rsLastSocketDiff = null; // { actionLabel, stoneName, targetName, rows }

const _RS_DIFF_FIELDS = [
  { key: 'ac',           label: '防禦 AC',    invertGood: true },
  { key: 'dr',           label: '減免 DR' },
  { key: 'mr',           label: '魔防 MR' },
  { key: 'er',           label: '遠閃 ER' },
  { key: 'mhp',          label: '最大 HP',    fromEnt: 'mhp' },
  { key: 'mmp',          label: '最大 MP',    fromEnt: 'mmp' },
  { key: 'meleeDmg',     label: '近戰傷害' },
  { key: 'meleeHit',     label: '近戰命中' },
  { key: 'rangedDmg',    label: '遠距傷害' },
  { key: 'rangedHit',    label: '遠距命中' },
  { key: 'extraMp',      label: '魔攻 SP' },
  { key: 'magicDmg',     label: '魔法傷害' },
  { key: 'magicHit',     label: '魔法命中' },
  { key: 'meleeCrit',    label: '近戰爆率',   unit: '%' },
  { key: 'rangedCrit',   label: '遠距爆率',   unit: '%' },
  { key: 'magicCrit',    label: '魔法爆率',   unit: '%' },
  { key: 'meleeCritDmg', label: '近戰爆傷',   unit: '%' },
  { key: 'rangedCritDmg',label: '遠距爆傷',   unit: '%' },
  { key: 'magicCritDmg', label: '魔法爆傷',   unit: '%' },
  { key: 'atkSpdPct',    label: '攻擊速度',   unit: '%' },
  { key: 'moveSpeedPct', label: '移動速度',   unit: '%' },
  { key: 'str',          label: '力量 STR' },
  { key: 'dex',          label: '敏捷 DEX' },
  { key: 'con',          label: '體質 CON' },
  { key: 'int',          label: '智力 INT' },
  { key: 'wis',          label: '精神 WIS' },
  { key: 'cha',          label: '魅力 CHA' },
  { key: 'hpR',          label: 'HP回復' },
  { key: 'mpR',          label: 'MP回復' },
  { key: 'resFire',      label: '火抗',       unit: '%' },
  { key: 'resWater',     label: '水抗',       unit: '%' },
  { key: 'resWind',      label: '風抗',       unit: '%' },
  { key: 'resEarth',     label: '地抗',       unit: '%' },
  { key: 'meleeDmgPct',  label: '近傷倍率',   unit: '%' },
  { key: 'rangedDmgPct', label: '遠傷倍率',   unit: '%' }
];

const _RS_COMBAT_DIFF_FIELDS = [
  { key: 'exclFinalDmgPct',  label: '專屬最終傷', unit: '%' },
  { key: 'dmgReducePct',     label: '承受減傷',   unit: '%' },
  { key: 'hardSkinPenPct',   label: '破硬皮',     unit: '%' },
  { key: 'spellIgnoreMrPct', label: '破魔抗',     unit: '%' },
  { key: 'vampPct',          label: '攻擊吸血',   unit: '%' },
  { key: 'poisonResist',     label: '抗毒',       unit: '%' },
  { key: 'freezeResist',     label: '抗凍',       unit: '%' },
  { key: 'paralyzeResist',   label: '抗麻',       unit: '%' }
];

function _rsBuildZeroD() {
  let o = { _rsWeightCap: 0 };
  for (let f of _RS_DIFF_FIELDS) o[f.key] = 0;
  return o;
}

function rsCapturePlayerStatSnapshot() {
  let d = (typeof player !== 'undefined' && player && player.d) ? player.d : {};
  let rc = (typeof player !== 'undefined' && player && player._rsCombat) ? player._rsCombat : {};
  let snap = { vals: {}, race: {}, ele: {} };
  for (let f of _RS_DIFF_FIELDS) {
    let raw = f.fromEnt ? (player && player[f.fromEnt]) : d[f.key];
    snap.vals[f.key] = Math.round((Number(raw) || 0) * 10) / 10;
  }
  for (let f of _RS_COMBAT_DIFF_FIELDS) {
    snap.vals[f.key] = Math.round((Number(rc[f.key]) || 0) * 10) / 10;
  }
  if (rc.racePctByGroup) for (let g in rc.racePctByGroup) snap.race[g] = rc.racePctByGroup[g] || 0;
  if (rc.elePctByEle) for (let e in rc.elePctByEle) snap.ele[e] = rc.elePctByEle[e] || 0;
  return snap;
}

function _rsDiffSnapshots(beforeSnap, afterSnap) {
  let rows = [];
  const pushRow = (label, unit, b, a, invertGood) => {
    let bv = Math.round((Number(b) || 0) * 10) / 10;
    let av = Math.round((Number(a) || 0) * 10) / 10;
    let delta = Math.round((av - bv) * 10) / 10;
    if (delta === 0) return;
    rows.push({ label, unit: unit || '', before: bv, after: av, delta, good: invertGood ? delta < 0 : delta > 0 });
  };
  for (let f of _RS_DIFF_FIELDS) pushRow(f.label, f.unit, beforeSnap.vals[f.key], afterSnap.vals[f.key], f.invertGood);
  for (let f of _RS_COMBAT_DIFF_FIELDS) pushRow(f.label, f.unit, beforeSnap.vals[f.key], afterSnap.vals[f.key], false);
  for (let g in RELIC_RACE_GROUPS) {
    pushRow(`對${RELIC_RACE_GROUPS[g].label}增傷`, '%', beforeSnap.race[g] || 0, afterSnap.race[g] || 0, false);
  }
  for (let el in RELIC_ELE_LABELS) {
    pushRow(`對${RELIC_ELE_LABELS[el]}增傷`, '%', beforeSnap.ele[el] || 0, afterSnap.ele[el] || 0, false);
  }
  return rows;
}

// 計算將 newStone 鑲嵌至 hostItem（或覆蓋 replaceIdx）後的角色數值前後差異
function rsPreviewSocketStatDiff(hostItem, newStone, replaceIdx = -1) {
  if (!hostItem || !newStone || typeof player === 'undefined' || !player) return [];
  let eqBefore = {};
  let eqAfter = {};
  let matchedHost = false;
  if (player.eq) {
    for (let slot in player.eq) {
      let item = player.eq[slot];
      if (!item) { eqBefore[slot] = null; eqAfter[slot] = null; continue; }
      eqBefore[slot] = item;
      if (item.uid === hostItem.uid) {
        matchedHost = true;
        let nextList = Array.isArray(item.relicStones) ? item.relicStones.slice() : [];
        let stObj = _rsCloneStoneForSocket(newStone);
        if (replaceIdx >= 0 && replaceIdx < nextList.length) nextList[replaceIdx] = stObj;
        else nextList.push(stObj);
        eqAfter[slot] = { ...item, relicStones: nextList };
      } else {
        eqAfter[slot] = item;
      }
    }
  }
  if (!matchedHost) return [];

  let dBefore = _rsBuildZeroD(), dAfter = _rsBuildZeroD();
  let entBefore = { eq: eqBefore, mhp: 0, mmp: 0 }, entAfter = { eq: eqAfter, mhp: 0, mmp: 0 };
  rsApplyAllSocketedStats(entBefore, dBefore);
  rsApplyAllSocketedStats(entAfter, dAfter);

  // 🐾 v4.65.10 變身狀態下預覽變身攻速／變身全六圍（如浣熊變身葉、百變化身）的實際加成差額
  let _previewPolyBase = !!(player._setPoly || (player.buffs && player.buffs.poly > 0 && player.poly && !player._polyWeaponBlocked));
  const _applyPolyPreview = (entObj, dObj) => {
    let rc = entObj && entObj._rsCombat;
    if (!rc || !rc.nums) return;
    let polyOk = _previewPolyBase || !!(rc.flags && (rc.flags.flameDkMorph || rc.flags.dantesMorph));
    if (!polyOk) return;
    if (rc.nums.polyAtkSpdPct) dObj.atkSpdPct = (dObj.atkSpdPct || 0) + rc.nums.polyAtkSpdPct;
    if (rc.nums.polyAllStats) {
      let add = rc.nums.polyAllStats;
      dObj.str += add; dObj.dex += add; dObj.con += add; dObj.int += add; dObj.wis += add; dObj.cha += add;
    }
  };
  _applyPolyPreview(entBefore, dBefore);
  _applyPolyPreview(entAfter, dAfter);

  let realSnap = rsCapturePlayerStatSnapshot();
  let rows = [];
  const collectDelta = (label, unit, aggBefore, aggAfter, realVal, invertGood) => {
    let delta = Math.round(((Number(aggAfter) || 0) - (Number(aggBefore) || 0)) * 10) / 10;
    if (delta === 0) return;
    let b = Math.round((Number(realVal) || 0) * 10) / 10;
    let a = Math.round((b + delta) * 10) / 10;
    rows.push({ label, unit: unit || '', before: b, after: a, delta, good: invertGood ? delta < 0 : delta > 0 });
  };
  for (let f of _RS_DIFF_FIELDS) {
    let vb = f.fromEnt ? entBefore[f.fromEnt] : dBefore[f.key];
    let va = f.fromEnt ? entAfter[f.fromEnt] : dAfter[f.key];
    collectDelta(f.label, f.unit, vb, va, realSnap.vals[f.key], f.invertGood);
  }
  let rcB = entBefore._rsCombat || {}, rcA = entAfter._rsCombat || {};
  for (let f of _RS_COMBAT_DIFF_FIELDS) {
    collectDelta(f.label, f.unit, rcB[f.key] || 0, rcA[f.key] || 0, realSnap.vals[f.key], false);
  }
  for (let g in RELIC_RACE_GROUPS) {
    let gb = (rcB.racePctByGroup && rcB.racePctByGroup[g]) || 0;
    let ga = (rcA.racePctByGroup && rcA.racePctByGroup[g]) || 0;
    collectDelta(`對${RELIC_RACE_GROUPS[g].label}增傷`, '%', gb, ga, realSnap.race[g] || 0, false);
  }
  for (let el in RELIC_ELE_LABELS) {
    let eb = (rcB.elePctByEle && rcB.elePctByEle[el]) || 0;
    let ea = (rcA.elePctByEle && rcA.elePctByEle[el]) || 0;
    collectDelta(`對${RELIC_ELE_LABELS[el]}增傷`, '%', eb, ea, realSnap.ele[el] || 0, false);
  }
  return rows;
}

function _rsRenderDiffSummaryHtml(rows, compact = false) {
  if (!rows || !rows.length) {
    return `<span class="text-[11px] text-slate-500">數值無變動（可能為機率／特技效果，或同名上限達標）</span>`;
  }
  let fmt = (v, u) => `${Number.isInteger(v) ? v.toLocaleString() : v}${u}`;
  let shown = compact ? rows.slice(0, 5) : rows;
  let pills = shown.map(r => {
    let dSign = r.delta > 0 ? `+${r.delta}` : `${r.delta}`;
    let cls = r.good ? 'text-emerald-300 border-emerald-700 bg-emerald-950' : 'text-red-300 border-red-700 bg-red-950';
    return `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] ${cls}">
      <span class="text-slate-300">${r.label}</span>
      <span>${fmt(r.before, r.unit)} ➔ <b>${fmt(r.after, r.unit)}</b></span>
      <span class="font-bold">(${dSign}${r.unit})</span>
    </span>`;
  }).join('');
  let more = (compact && rows.length > shown.length) ? `<span class="text-[10px] text-cyan-300 self-center">+另外 ${rows.length - shown.length} 項</span>` : '';
  return `<div class="flex flex-wrap gap-1 mt-1">${pills}${more}</div>`;
}

function rsCloseStoneQuickModal() {
  if (typeof document === 'undefined') return;
  let modal = document.getElementById('rs-quick-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.style.display = 'none';
  }
}

if (typeof document !== 'undefined' && !window._rsQuickEscBound) {
  window._rsQuickEscBound = true;
  document.addEventListener('keydown', ev => {
    if (ev && ev.key === 'Escape') {
      let m = document.getElementById('rs-quick-modal');
      if (m && !m.classList.contains('hidden')) rsCloseStoneQuickModal();
    }
  });
}

function _rsRuleGuardBannerHtml() {
  return `<div style="padding:7px 10px;border-radius:8px;border:1px solid rgba(251,191,36,0.45);background:linear-gradient(135deg,rgba(15,23,42,0.95),rgba(30,41,59,0.75));font-size:11.5px;line-height:1.5;margin-bottom:8px;">
    <div style="color:#fde68a;font-weight:700;">🛡️ 遺物石規則：全身同名限裝 1 顆 ｜ 副手效能 ×50% ｜ 負重 0 ｜ 強化爆裝自動退石</div>
    <div style="color:#cbd5e1;margin-top:2px;">⚠️ <b style="color:#fca5a5;">免費覆蓋會永久銷毀舊石</b>；欲保留舊石請先按「🛡️ 安全拆石」。若偵測到歷史同名衝突，可免費退回背包。</div>
  </div>`;
}

// 事前數值遞減／上限提醒（副手折半、破硬皮多石 100/50/25/0% 遞減、T1/T2 農圖詞綴上限）
function _rsGetSocketDiminishHints(hostItem, hostSlot, stoneInst, replaceIdx = -1) {
  let hints = [];
  if (!hostItem || !stoneInst) return hints;
  let isOff = hostSlot === 'offwpn';
  if (isOff) {
    hints.push('⚠️ 副手武器鑲嵌：此裝備所有遺物石效能折半（×50%），下方預覽已自動折算。');
  }
  let sc = rsComputeScaledStone(stoneInst, isOff ? 0.5 : 1.0);
  if (sc && sc.specials && sc.specials.hardSkinPenPct > 0 && typeof player !== 'undefined' && player && player.eq) {
    let otherPenCnt = 0;
    let seenIds = new Set();
    for (let k in player.eq) {
      let h = player.eq[k];
      if (!h || !Array.isArray(h.relicStones)) continue;
      let isTarget = (h === hostItem || (h.uid && hostItem.uid && h.uid === hostItem.uid));
      let m = (k === 'offwpn') ? 0.5 : 1.0;
      h.relicStones.forEach((st, idx) => {
        if (!st || !RELIC_STONE_META[st.id]) return;
        if (isTarget && idx === replaceIdx) return;
        if (seenIds.has(st.id)) return;
        seenIds.add(st.id);
        let osc = rsComputeScaledStone(st, m);
        if (osc && osc.specials && osc.specials.hardSkinPenPct > 0) otherPenCnt++;
      });
    }
    if (otherPenCnt >= 1) {
      let rateTxt = otherPenCnt === 1 ? '50%' : (otherPenCnt === 2 ? '25%' : '0%（不再生效）');
      hints.push(`⚠️ 硬皮穿透遞減提醒：身上已有 ${otherPenCnt} 顆破硬皮石，此為第 ${otherPenCnt + 1} 顆（採計 ${rateTxt}，群組上限 52 點）。`);
    }
  }
  let sub = rsComputeSubAffixBonus(stoneInst, isOff ? 0.5 : 1.0);
  if (sub && sub.def && sub.def.cap > 0 && typeof player !== 'undefined' && player && player.eq) {
    let curSum = 0;
    let seenIds = new Set();
    for (let k in player.eq) {
      let h = player.eq[k];
      if (!h || !Array.isArray(h.relicStones)) continue;
      let isTarget = (h === hostItem || (h.uid && hostItem.uid && h.uid === hostItem.uid));
      let m = (k === 'offwpn') ? 0.5 : 1.0;
      h.relicStones.forEach((st, idx) => {
        if (!st || !RELIC_STONE_META[st.id]) return;
        if (isTarget && idx === replaceIdx) return;
        if (seenIds.has(st.id)) return;
        seenIds.add(st.id);
        let os = rsComputeSubAffixBonus(st, m);
        if (os && os.key === sub.key) curSum += os.val;
      });
    }
    if (curSum + sub.val > sub.def.cap) {
      hints.push(`⚠️ 農圖詞綴上限提醒：【${sub.def.label}】將達全身上限 +${sub.def.cap}${sub.def.unit}（目前已有 +${curSum}${sub.def.unit}），超出部分不計入。`);
    }
  }
  return hints;
}

// 換裝穿戴阻止彈窗（選項 A：嚴格阻止穿戴同名衝突遺物石之裝備）
function rsShowEquipConflictModal(candidateItem, conflicts) {
  if (typeof document === 'undefined' || !candidateItem || !Array.isArray(conflicts) || !conflicts.length) return;
  let old = document.getElementById('rs-equip-conflict-modal');
  if (old) old.remove();
  let _rawBaseName = (DB.items[candidateItem.id] && DB.items[candidateItem.id].n) || candidateItem.id;
  let candName = ((candidateItem.en || 0) > 0 ? `+${candidateItem.en} ` : '') + _rawBaseName;
  let rows = conflicts.map(c =>
    `<div style="margin-bottom:6px;">• 【<b style="color:#fde68a;">${_rsEscHtml(c.stoneName)} (${c.effPct}%)</b>】與身上【<b style="color:#fca5a5;">${_rsEscHtml(c.otherSlotLabel)}：${_rsEscHtml(c.otherHostName)}</b>】(${c.otherEffPct}%) 同名重複</div>`
  ).join('');
  let modal = document.createElement('div');
  modal.id = 'rs-equip-conflict-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.style.cssText = 'position:fixed;inset:0;z-index:10260;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(0,0,0,0.78);';
  modal.onclick = ev => { if (ev.target === modal) modal.remove(); };
  modal.innerHTML = `<div style="width:min(92vw,460px);max-width:460px;max-height:84vh;max-height:calc(100dvh - 28px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));display:flex;flex-direction:column;overflow:hidden;background:#0a101d;border:2px solid #ef4444;border-radius:12px;padding:16px;box-shadow:0 20px 60px rgba(0,0,0,0.85);color:#f1f5f9;">
    <div style="font-size:15px;font-weight:800;color:#fca5a5;margin-bottom:8px;flex-shrink:0;">🚫 無法裝備：偵測到同名遺物石衝突</div>
    <div style="flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;">
      <div style="background:rgba(69,10,10,0.48);border:1px solid rgba(248,113,113,0.6);border-radius:8px;padding:10px;font-size:12.5px;line-height:1.6;color:#fee2e2;margin-bottom:10px;">
        <div style="margin-bottom:6px;">欲穿戴的【<b style="color:#ffffff;">${_rsEscHtml(candName)}</b>】含有重複遺物石：</div>
        ${rows}
        <div style="font-size:11.5px;color:#fecaca;margin-top:4px;">依全身唯一法則，同名遺物石全身限裝備 1 顆。請先至奇岩【遺物工匠・歐林】安全拆石後再穿戴。</div>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;flex-shrink:0;margin-top:4px;">
      <button type="button" onclick="document.getElementById('rs-equip-conflict-modal')?.remove();if(typeof closeModal==='function')closeModal();if(typeof openRelicArtisanModal==='function'){_rsNpcTab='socket';openRelicArtisanModal();}" class="btn px-3 py-2 text-xs bg-cyan-700 hover:bg-cyan-600 text-white font-bold" style="min-height:40px;">⚒️ 前往歐林拆石</button>
      <button type="button" onclick="document.getElementById('rs-equip-conflict-modal')?.remove()" class="btn px-3 py-2 text-xs bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold" style="min-height:40px;">我知道了</button>
    </div>
  </div>`;
  document.body.appendChild(modal);
}

let _rsQuickPendingOverwrite = null;

function rsOpenStoneQuickModal(stoneUid, pendingOverwrite = null) {
  let s = rsFindStoneByUid(stoneUid);
  if (!s || typeof document === 'undefined') return false;
  _rsQuickPendingOverwrite = pendingOverwrite || null;
  let modal = document.getElementById('rs-quick-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'rs-quick-modal';
    modal.className = 'fixed inset-0 hidden items-center justify-center p-4';
    modal.style.cssText = 'position:fixed;inset:0;z-index:10255;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.78);padding:14px;';
    modal.onclick = ev => { if (ev.target === modal) rsCloseStoneQuickModal(); };
    document.body.appendChild(modal);
  }
  let st = s.stone;
  let meta = RELIC_STONE_META[st.id];
  // 收集身上所有部位相符的候選裝備（包含因全身唯一被阻擋者，改為反灰標明衝突位置而非靜默消失）
  let hosts = [];
  if (player.eq) {
    for (let k in player.eq) {
      let e = player.eq[k];
      if (!e || rsGetMaxSockets(e) <= 0) continue;
      let slotOk = meta.exclusiveTargets
        ? meta.exclusiveTargets.includes(e.id)
        : (rsHostSlotOf(e) === meta.origSlot);
      if (!slotOk) continue;
      let canEmpty = rsCanSocketStone(e, st, -1);
      let curArr = Array.isArray(e.relicStones) ? e.relicStones : [];
      let anyReplaceOk = curArr.some((_, idx) => rsCanSocketStone(e, st, idx).ok);
      let dupReason = (!canEmpty.ok && !anyReplaceOk && canEmpty.duplicate) ? canEmpty.conflictWhere : null;
      hosts.push({ slot: k, item: e, canEmpty: canEmpty.ok, dupWhere: dupReason });
    }
  }
  let shards = rsCountShards();
  let hostHtml = hosts.length ? hosts.map(h => {
    let d = DB.items[h.item.id];
    let cur = Array.isArray(h.item.relicStones) ? h.item.relicStones : [];
    let maxS = rsGetMaxSockets(h.item);
    let isOff = h.slot === 'offwpn';
    let offBadge = isOff ? `<span style="margin-left:4px;font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(154,52,18,0.55);border:1px solid #fb923c;color:#fed7aa;font-weight:700;">⚠️ 副手效能×50%</span>` : '';
    if (h.dupWhere) {
      return `<div class="p-2 rounded bg-slate-900/70 border border-dashed border-slate-600" style="opacity:0.78;">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="text-xs"><b class="text-slate-400">${typeof getItemFullName === 'function' ? getItemFullName(h.item) : d.n}</b> <span class="text-slate-500">[孔位 ${cur.length}/${maxS}]</span>${offBadge}</div>
          <span style="font-size:11px;padding:2px 7px;border-radius:5px;background:rgba(127,29,29,0.5);border:1px solid rgba(248,113,113,0.5);color:#fca5a5;font-weight:700;">🔒 已鑲嵌於【${_rsEscHtml(h.dupWhere)}】</span>
        </div>
      </div>`;
    }
    let rIdx = cur.length < maxS ? -1 : Math.max(0, cur.findIndex((o, idx) => o && !o.lock && rsCanSocketStone(h.item, st, idx).ok));
    let diffRows = rsPreviewSocketStatDiff(h.item, st, rIdx);
    let diffHtml = _rsRenderDiffSummaryHtml(diffRows, true);
    let dimHints = _rsGetSocketDiminishHints(h.item, h.slot, st, rIdx);
    let dimHtml = dimHints.length ? dimHints.map(txt => `<div style="font-size:10.5px;color:#fde047;background:rgba(113,63,18,0.35);border:1px solid rgba(250,204,21,0.45);border-radius:4px;padding:3px 6px;margin-top:4px;">${_rsEscHtml(txt)}</div>`).join('') : '';
    let btns = '';
    if (cur.length < maxS) {
      btns += `<button onclick="rsQuickDoSocket('${h.item.uid}','${st.uid}',-1)" class="btn px-2.5 py-1 text-xs bg-cyan-700 hover:bg-cyan-600 text-white font-bold" style="min-height:36px;">💎 鑲嵌至空孔 (${cur.length}/${maxS})</button>`;
    } else {
      btns += cur.map((old, idx) => {
        if (old && old.lock) {
          return `<button disabled class="btn px-2 py-1 text-xs bg-slate-800 text-slate-500 border-slate-700" style="min-height:36px;" title="舊石已上鎖保護，禁止覆蓋">🔒 孔${idx+1}已上鎖</button>`;
        }
        let slotChk = rsCanSocketStone(h.item, st, idx);
        if (!slotChk.ok) {
          return `<button disabled class="btn px-2 py-1 text-xs bg-slate-800 text-slate-500 border-slate-700" style="min-height:36px;" title="${_rsEscHtml(slotChk.reason || '不可覆蓋此孔')}">🚫 孔${idx+1}不可覆蓋</button>`;
        }
        return `<button onclick="rsQuickAskOverwrite('${h.item.uid}','${st.uid}',${idx})" class="btn px-2 py-1 text-xs bg-amber-800 hover:bg-amber-700 text-amber-100" style="min-height:36px;">🔄 覆蓋孔${idx+1}(${RELIC_STONE_META[old.id]?.stoneName||''})</button>`;
      }).join(' ');
    }
    return `<div class="p-2 rounded bg-slate-800 border border-slate-700">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="text-xs"><b class="text-slate-100">${typeof getItemFullName === 'function' ? getItemFullName(h.item) : d.n}</b> <span class="text-cyan-300">[孔位 ${cur.length}/${maxS}]</span>${offBadge}</div>
        <div class="flex gap-1 flex-wrap shrink-0">${btns}</div>
      </div>
      ${diffHtml}${dimHtml}
    </div>`;
  }).join('') : `<div class="text-xs text-slate-400 p-2 bg-slate-900 rounded">目前身上沒有可鑲嵌此遺物石的已裝備物品${meta.exclusiveTargets ? `（需先裝備：${meta.exclusiveNames.join('／')}）` : `（需先裝備【${meta.slotLabel}】）`}。</div>`;

  let confirmHtml = '';
  if (_rsQuickPendingOverwrite && _rsQuickPendingOverwrite.stoneUid === st.uid) {
    let po = _rsQuickPendingOverwrite;
    let hFound = _rsFindHostEquip(po.hostUid);
    let oldSt = (hFound && hFound.item && Array.isArray(hFound.item.relicStones)) ? hFound.item.relicStones[po.replaceIdx] : null;
    if (oldSt) {
      let oldM = RELIC_STONE_META[oldSt.id];
      let uc = rsUnsocketCost(oldSt);
      let canSafe = shards >= uc.shards && (player.gold || 0) >= uc.gold;
      confirmHtml = `<div style="margin-top:8px;padding:10px;border-radius:8px;border:1.5px solid #f59e0b;background:linear-gradient(180deg,rgba(69,10,10,0.48),rgba(15,23,42,0.96));font-size:12px;line-height:1.55;">
        <div style="font-weight:800;color:#fcd34d;margin-bottom:4px;">⚠️ 確認要免費覆蓋孔位 ${po.replaceIdx + 1} 嗎？</div>
        <div style="color:#e2e8f0;margin-bottom:8px;">免費覆蓋將會<b style="color:#f87171;">永久銷毀</b>【<b>${_rsEscHtml(oldM ? oldM.stoneName : oldSt.id)} (${rsEffectivePowerPct(oldSt)}%)</b>】，改鑲嵌【${_rsEscHtml(meta.stoneName)} (${rsEffectivePowerPct(st)}%)】。若想保留舊石，建議先改點綠色「安全拆石」。</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" onclick="rsQuickSafeUnsocket('${po.hostUid}',${po.replaceIdx},'${st.uid}')" ${!canSafe ? 'disabled' : ''} title="${canSafe ? '安全拆下並退回背包' : `需要 ${uc.shards} 碎片與 ${uc.gold.toLocaleString()} 金幣`}" class="btn px-2.5 py-1.5 text-xs bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold" style="min-height:38px;">🛡️ 改用安全拆石保留舊石（${uc.shards}片）</button>
          <button type="button" onclick="rsQuickDoSocket('${po.hostUid}','${st.uid}',${po.replaceIdx})" class="btn px-2.5 py-1.5 text-xs bg-red-800 hover:bg-red-700 text-red-100 font-bold" style="min-height:38px;">🔥 確認覆蓋並銷毀</button>
          <button type="button" onclick="rsOpenStoneQuickModal('${st.uid}',null)" class="btn px-2.5 py-1.5 text-xs bg-slate-700 text-slate-200" style="min-height:38px;">取消</button>
        </div>
      </div>`;
    }
  }

  modal.innerHTML = `
    <div style="width:min(92vw,520px);max-width:520px;max-height:86vh;max-height:calc(100dvh - 28px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));display:flex;flex-direction:column;overflow:hidden;background:#090d16;border:2px solid rgba(34,211,238,0.65);border-radius:12px;padding:14px;box-shadow:0 24px 60px rgba(0,0,0,0.82);color:#f1f5f9;">
      <div class="flex items-center justify-between border-b border-slate-700 pb-2 mb-2 shrink-0">
        <div class="font-bold text-base text-cyan-300 flex items-center gap-1.5">${_rsTierBadgeHtml(meta.tier, true)}<span>💎 ${meta.stoneName}</span></div>
        <button type="button" onclick="rsCloseStoneQuickModal()" class="btn px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200" style="min-height:36px;">✕ 關閉</button>
      </div>
      <div style="overflow-y:auto;flex:1 1 auto;min-height:0;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;padding-right:2px;">
        ${_rsRuleGuardBannerHtml()}
        ${rsBuildStoneDescHTML(st)}
        ${confirmHtml}
        <div class="mt-3 text-xs font-bold text-slate-300" style="margin-bottom:6px;">選擇要鑲嵌的已裝備物品：</div>
        <div style="display:flex;flex-direction:column;gap:6px;">${hostHtml}</div>
      </div>
      <div class="mt-2 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <button type="button" onclick="rsQuickDismantle('${st.uid}')" class="btn px-3 py-1.5 text-xs bg-red-900 hover:bg-red-800 text-red-100 border-red-700 font-bold" style="min-height:40px;">♻️ 分解（+${rsShardYieldForStone(st)}片）</button>
        <div class="flex items-center gap-1.5 flex-wrap">
          <button type="button" onclick="rsQuickToggleNamedCrush('${st.id}','${st.uid}')" class="btn px-2.5 py-1.5 text-xs ${rsIsNamedAutoDismantle(st.id) ? 'bg-rose-900 border-rose-500 text-rose-100 font-bold' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'}" style="min-height:40px;" title="設為指定名稱固定自動粉碎（不論品質）">${rsIsNamedAutoDismantle(st.id) ? '🗑️ 已列固定粉碎' : '🗑️ 固定粉碎此名'}</button>
          <button type="button" onclick="rsQuickToggleLock('${st.uid}')" class="btn px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200" style="min-height:40px;">${st.lock ? '🔓 解鎖' : '🔒 上鎖'}</button>
        </div>
      </div>
    </div>`;
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
  return true;
}

function rsQuickToggleNamedCrush(stoneId, stoneUid) {
  if (rsIsNamedAutoDismantle(stoneId)) {
    rsRemoveNamedAutoDismantle(stoneId);
    if (typeof logSys === 'function') logSys(`<span class="text-slate-300">↩ 已將【${RELIC_STONE_META[stoneId]?.stoneName || stoneId}】移出指定固定粉碎名單。</span>`);
  } else {
    let chk = rsDoesNameNeedRarePrompt(stoneId);
    rsAddNamedAutoDismantle(stoneId, false);
    if (typeof logSys === 'function') {
      logSys(`<span class="text-rose-300 font-bold">🗑️【指定固定粉碎】</span>已將【${RELIC_STONE_META[stoneId]?.stoneName || stoneId}】加入固定粉碎名單${chk.needed ? '（預設仍保護稀有／首顆，可至歐林工坊→分解分頁進階授權）' : '（不論品質每 1 分鐘自動粉碎，亦可於歐林一鍵立即清理）'}。`);
    }
  }
  rsOpenStoneQuickModal(stoneUid, null);
}

function rsQuickAskOverwrite(hostUid, stoneUid, replaceIdx) {
  rsOpenStoneQuickModal(stoneUid, { hostUid, stoneUid, replaceIdx });
}
function rsQuickSafeUnsocket(hostUid, replaceIdx, stoneUid) {
  let r = rsSafeUnsocketStone(hostUid, replaceIdx);
  if (!r.ok && typeof logSys === 'function') logSys(`<span class="text-red-400">❌ 拆石失敗：${r.reason}</span>`);
  rsOpenStoneQuickModal(stoneUid, null);
}
function rsQuickDoSocket(hostUid, stoneUid, replaceIdx) {
  _rsQuickPendingOverwrite = null;
  let res = rsSocketStone(hostUid, stoneUid, replaceIdx);
  if (!res.ok && typeof logSys === 'function') logSys(`<span class="text-red-400">❌ 鑲嵌失敗：${res.reason}</span>`);
  rsCloseStoneQuickModal();
}
function rsQuickDismantle(stoneUid) {
  let res = rsDismantleStone(stoneUid);
  if (!res.ok && typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${res.reason}</span>`);
  rsCloseStoneQuickModal();
}
function rsQuickToggleLock(stoneUid) {
  let s = rsFindStoneByUid(stoneUid);
  if (s) { s.stone.lock = !s.stone.lock; if (typeof renderTabs === 'function') renderTabs(true); if (typeof saveGame === 'function') saveGame(); }
  rsOpenStoneQuickModal(stoneUid);
}

function _rsGetStoneIconUrl(id) {
  if (!id || typeof DB === 'undefined' || !DB.items || !DB.items[id]) return '';
  if (typeof getIconUrl === 'function') return getIconUrl(DB.items[id]) || '';
  return DB.items[id].img || '';
}

function _rsCollectAllArtisanStones() {
  let list = [];
  if (typeof player === 'undefined' || !player) return list;
  if (player.eq) {
    for (let k in player.eq) {
      let e = player.eq[k];
      if (e && Array.isArray(e.relicStones)) {
        e.relicStones.forEach(st => {
          if (st && RELIC_STONE_META[st.id]) {
            let eName = (DB.items[e.id] && DB.items[e.id].n) || e.id;
            list.push({ st, where: 'eq', host: e, tag: `[已鑲嵌於 ${eName}]` });
          }
        });
      }
    }
  }
  (player.inv || []).forEach(st => {
    if (isRelicStoneItem(st)) list.push({ st, where: 'inv', host: null, tag: '[背包]' });
  });
  return list;
}

function _rsSyncForgeSelection(uid) {
  _rsSelForgeUid = uid;
  _rsSelRefineUid = uid;
  _rsSelModUid = uid;
  _rsSelFuseMainUid = uid;
  _rsSelCorruptUid = uid;
  _rsSelFuseSacUid = null;
  _rsPendingConfirm = null;
}

let _rsArtFilterOpen = false;
window._rsToggleArtFilter = () => { _rsArtFilterOpen = !_rsArtFilterOpen; renderRelicArtisanUI(); };

function _rsRenderFilterToolbar(opts = false) {
  let cfg = (opts && typeof opts === 'object') ? opts : { hideSlotBtns: false };
  let hideSlotBtns = !!cfg.hideSlotBtns;
  const fBtn = (fk, fl) => `<button type="button" onclick="window._rsSetArtFilter('${fk}')" class="btn px-2 py-0.5 text-[11px] ${_rsArtFilter === fk ? 'bg-cyan-800 text-cyan-100 border-cyan-500 font-bold' : 'bg-slate-800 text-slate-300 border-slate-700'}">${fl}</button>`;
  const tBtn = (tk, tl) => `<button type="button" onclick="window._rsSetArtTierFilter(${tk})" class="btn px-1.5 py-0.5 text-[11px] ${_rsArtTierFilter === tk ? 'bg-amber-700 text-white border-amber-400 font-bold' : 'bg-slate-800 text-slate-300 border-slate-700'}">${tl}</button>`;
  const sOpt = (sk, sl) => `<option value="${sk}" ${_rsArtSort === sk ? 'selected' : ''}>${sl}</option>`;
  let isSlotFilter = (_rsArtFilter === 'wpn' || _rsArtFilter === 'arm' || _rsArtFilter === 'acc');
  let activeCnt = ((_rsArtFilter !== 'all' && !(hideSlotBtns && isSlotFilter)) ? 1 : 0) + (_rsArtTierFilter > 0 ? 1 : 0);
  let hasActive = !!(_rsArtSearch || activeCnt > 0);
  return `<div class="rs-filter-bar">
    <div class="flex items-center gap-1.5 flex-wrap">
      <input id="rs-art-search" type="text" value="${_rsEscHtml(_rsArtSearch)}" oninput="if(!event.isComposing)window._rsSetArtSearch(this.value)" oncompositionend="window._rsSetArtSearch(this.value)" onkeydown="if(event.key==='Escape'&&!event.isComposing)window._rsResetArtFilters();" placeholder="🔍 搜尋石名／能力" class="flex-1 min-w-0 bg-slate-950 text-slate-100 border border-slate-600 focus:border-amber-400 rounded px-2 py-1 text-xs outline-none" style="min-width:130px;">
      <select onchange="window._rsSetArtSort(this.value)" class="bg-slate-800 text-slate-200 border border-slate-600 rounded px-1.5 py-1 text-[11px] shrink-0">
        ${sOpt('tier_desc','階級 高→低')}
        ${sOpt('pct_desc','效能 高→低')}
        ${sOpt('pct_asc','效能 低→高')}
        ${sOpt('star_desc','突破優先')}
      </select>
      <button type="button" onclick="window._rsToggleArtFilter()" class="btn px-2 py-1 text-[11px] shrink-0 ${_rsArtFilterOpen || activeCnt ? 'bg-amber-800/80 text-amber-100 border-amber-400 font-bold' : 'bg-slate-800 text-slate-200 border-slate-600'}">篩選${activeCnt ? `(${activeCnt})` : ''} ${_rsArtFilterOpen ? '▴' : '▾'}</button>
      ${hasActive ? `<button type="button" onclick="window._rsResetArtFilters()" class="btn px-2 py-1 text-[11px] bg-rose-950 hover:bg-rose-900 border-rose-500/60 text-rose-200 font-bold shrink-0">↺</button>` : ''}
    </div>
    ${_rsArtFilterOpen ? `<div class="rs-filter-collapse">
      <span class="text-[10px] text-slate-400 mr-0.5">階級：</span>${tBtn(0,'全部')}${tBtn(4,'T4')}${tBtn(3,'T3')}${tBtn(2,'T2')}${tBtn(1,'T1')}
      <span class="text-slate-600 mx-0.5">｜</span>
      ${fBtn('all','不限')}${fBtn('excl','⭐專屬')}${fBtn('common','✨共通')}${fBtn('full50','50%滿')}${fBtn('under50','<50%')}${fBtn('starred','★突破')}${hideSlotBtns ? '' : `${fBtn('wpn','武器')}${fBtn('arm','防具')}${fBtn('acc','飾品')}`}
    </div>` : ''}
  </div>`;
}

function _rsHostDotsHtml(e) {
  let mx = rsGetMaxSockets(e), cur = Array.isArray(e.relicStones) ? e.relicStones : [];
  let d = '';
  for (let i = 0; i < mx; i++) {
    let st = cur[i];
    if (!st) d += '<span class="text-slate-500">◇</span>';
    else if (rsComputeExclusiveAscension(e, st)) d += '<span class="text-yellow-300">✦</span>';
    else d += `<span style="color:${rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0).color}">◆</span>`;
  }
  return d;
}

let _rsInvStatusFilter = 'all'; // 'all' | 'install' | 'upgrade' | 'replace' | 'other'
let _rsInvSlotFilter = 'all';
let _rsInvSelUid = null;
let _rsInvDrawerOpen = false;
let _rsInvPendingOverwrite = null; // { hostUid, stoneUid, replaceIdx, oldName, newName }

function _rsGetSocketView() {
  if (typeof player !== 'undefined' && player && (player.rsSocketView === 'stone' || player.rsSocketView === 'equip')) {
    return player.rsSocketView;
  }
  return 'stone'; // Q1=A 推薦預設：依石頭（類物品欄）
}

function _rsIsMobileViewport() {
  return (typeof window !== 'undefined' && window.innerWidth <= 820);
}

// 單次掃描建立全背包遺物石×身上裝備適配索引（依石頭視角、詳情面板、18 格部位角標共用單一真相）
function rsBuildFitIndex() {
  let hosts = [];
  if (typeof player !== 'undefined' && player && player.eq) {
    for (let k in player.eq) {
      let e = player.eq[k];
      if (e && rsGetMaxSockets(e) > 0) hosts.push({ slot: k, slotLabel: _RS_EQ_SLOT_LABELS[k] || k, item: e });
    }
  }
  let equippedByStoneId = new Map();
  for (const h of hosts) {
    let cur = Array.isArray(h.item.relicStones) ? h.item.relicStones : [];
    cur.forEach((st, idx) => {
      if (!st || !RELIC_STONE_META[st.id]) return;
      let eff = rsEffectivePowerPct(st);
      let prev = equippedByStoneId.get(st.id);
      if (!prev || eff > prev.effPct) {
        equippedByStoneId.set(st.id, { slot: h.slot, slotLabel: h.slotLabel, host: h.item, slotIdx: idx, effPct: eff, locked: !!st.lock, oldStone: st });
      }
    });
  }

  let slotBadges = Object.create(null);
  for (const h of hosts) {
    let mx = rsGetMaxSockets(h.item);
    let cur = Array.isArray(h.item.relicStones) ? h.item.relicStones : [];
    slotBadges[h.slot] = { upgradeUids: new Set(), installUids: new Set(), hasEmpty: cur.length < mx, type: cur.length < mx ? 'empty' : 'none', text: cur.length < mx ? '○' : '' };
  }

  let bagStones = (typeof player !== 'undefined' && player && Array.isArray(player.inv))
    ? player.inv.filter(i => i && isRelicStoneItem(i) && RELIC_STONE_META[i.id])
    : [];

  let entries = [];
  let counts = { all: 0, install: 0, upgrade: 0, replace: 0, other: 0 };

  for (const st of bagStones) {
    let meta = RELIC_STONE_META[st.id];
    let myPct = rsEffectivePowerPct(st);
    let eqSame = equippedByStoneId.get(st.id) || null;
    let status = 'none';
    let targets = [];
    let noneReason = '';

    if (eqSame) {
      let canUpg = (myPct > eqSame.effPct) && !eqSame.locked && rsCanSocketStone(eqSame.host, st, eqSame.slotIdx).ok;
      if (canUpg) {
        status = 'upgrade';
        targets.push({
          slot: eqSame.slot, slotLabel: eqSame.slotLabel, host: eqSame.host, mode: 'upgrade',
          replaceIdx: eqSame.slotIdx, oldStone: eqSame.oldStone, oldEffPct: eqSame.effPct, diffPct: myPct - eqSame.effPct
        });
        if (slotBadges[eqSame.slot]) slotBadges[eqSame.slot].upgradeUids.add(st.uid);
      } else {
        status = 'dup_active';
        targets.push({
          slot: eqSame.slot, slotLabel: eqSame.slotLabel, host: eqSame.host, mode: 'dup_active',
          replaceIdx: eqSame.slotIdx, oldStone: eqSame.oldStone, oldEffPct: eqSame.effPct, locked: eqSame.locked
        });
      }
    } else {
      let emptyTargets = [];
      let replaceTargets = [];
      let matchedAnyHost = false;
      let lockedReason = false;
      for (const h of hosts) {
        let slotOk = meta.exclusiveTargets
          ? meta.exclusiveTargets.includes(h.item.id)
          : (rsHostSlotOf(h.item) === meta.origSlot);
        if (!slotOk) continue;
        matchedAnyHost = true;
        let cur = Array.isArray(h.item.relicStones) ? h.item.relicStones : [];
        let mx = rsGetMaxSockets(h.item);
        if (cur.length < mx) {
          let chk = rsCanSocketStone(h.item, st, -1);
          if (chk.ok) {
            emptyTargets.push({ slot: h.slot, slotLabel: h.slotLabel, host: h.item, mode: 'empty', replaceIdx: -1 });
            if (slotBadges[h.slot]) slotBadges[h.slot].installUids.add(st.uid);
          }
        } else {
          let validSlots = [];
          cur.forEach((old, idx) => {
            if (!old) return;
            if (old.lock) { lockedReason = true; return; }
            let chk = rsCanSocketStone(h.item, st, idx);
            if (chk.ok) {
              validSlots.push({ idx, oldStone: old, oldName: (RELIC_STONE_META[old.id] && RELIC_STONE_META[old.id].stoneName) || old.id, oldEffPct: rsEffectivePowerPct(old) });
            }
          });
          if (validSlots.length) {
            replaceTargets.push({ slot: h.slot, slotLabel: h.slotLabel, host: h.item, mode: 'replace', validSlots, replaceIdx: validSlots[0].idx });
          }
        }
      }
      if (emptyTargets.length) {
        status = 'install';
        targets = emptyTargets.concat(replaceTargets);
      } else if (replaceTargets.length) {
        status = 'replace';
        targets = replaceTargets;
      } else {
        status = 'none';
        if (!matchedAnyHost) {
          noneReason = meta.exclusiveTargets
            ? `需先裝備專屬目標：${(meta.exclusiveNames || []).join('／')}`
            : `尚未裝備【${meta.slotLabel || '對應部位'}】`;
        } else if (lockedReason) {
          noneReason = '對應裝備孔位舊石均已上鎖';
        } else {
          noneReason = '目前無符合條件的裝備孔位';
        }
      }
    }

    counts.all++;
    if (status === 'install') counts.install++;
    else if (status === 'upgrade') counts.upgrade++;
    else if (status === 'replace') counts.replace++;
    else counts.other++;

    entries.push({
      st, meta, myPct, status, targets, noneReason,
      isNamedCrush: rsIsNamedAutoDismantle(st.id),
      isLocked: !!st.lock
    });
  }

  for (let sl in slotBadges) {
    let b = slotBadges[sl];
    if (b.upgradeUids.size > 0) { b.type = 'upgrade'; b.text = `⬆${b.upgradeUids.size}`; }
    else if (b.hasEmpty && b.installUids.size > 0) { b.type = 'install'; b.text = `+${b.installUids.size}`; }
    else if (b.hasEmpty) { b.type = 'empty'; b.text = '○'; }
    else { b.type = 'none'; b.text = ''; }
  }

  const orderMap = { upgrade: 0, install: 1, replace: 2, dup_active: 3, none: 4 };
  entries.sort((a, b) => {
    let oa = orderMap[a.status] ?? 9, ob = orderMap[b.status] ?? 9;
    if (oa !== ob) return oa - ob;
    let ta = Number(a.meta.tier) || 1, tb = Number(b.meta.tier) || 1;
    if (tb !== ta) return tb - ta;
    if (b.myPct !== a.myPct) return b.myPct - a.myPct;
    return (a.meta.stoneName || '').localeCompare(b.meta.stoneName || '');
  });

  return { hosts, entries, counts, slotBadges };
}

function _rsStatusBadgeMeta(status) {
  switch (status) {
    case 'upgrade':    return { icon: '⬆️', label: '可升級', cls: 'is-upg' };
    case 'install':    return { icon: '✅', label: '可直裝', cls: 'is-add' };
    case 'replace':    return { icon: '🔁', label: '可替換', cls: 'is-rep' };
    case 'dup_active': return { icon: '⛔', label: '同名已生效', cls: 'is-dup' };
    default:           return { icon: '➖', label: '無處可裝', cls: 'is-none' };
  }
}

function _rsRenderStoneDetailHtml(entry, shards, isDrawer = false) {
  if (!entry) {
    return `<div style="padding:18px;text-align:center;color:#64748b;font-size:12px;">點選左側任一遺物石即可檢視可安裝裝備、能力增減預覽與快速操作。</div>`;
  }
  let { st, meta, myPct, status, targets, noneReason, isNamedCrush, isLocked } = entry;
  let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
  let ico = _rsGetStoneIconUrl(st.id);
  let bm = _rsStatusBadgeMeta(status);
  let briefEffects = [];
  try {
    if (typeof rsComputeScaledStone === 'function' && typeof rsFormatStoneBriefEffects === 'function') {
      briefEffects = rsFormatStoneBriefEffects(rsComputeScaledStone(st)) || [];
    }
  } catch (_) {}

  let confirmHtml = '';
  if (_rsInvPendingOverwrite && _rsInvPendingOverwrite.stoneUid === st.uid) {
    let po = _rsInvPendingOverwrite;
    let hFound = _rsFindHostEquip(po.hostUid);
    let oldSt = (hFound && hFound.item && Array.isArray(hFound.item.relicStones)) ? hFound.item.relicStones[po.replaceIdx] : null;
    if (oldSt) {
      let uc = rsUnsocketCost(oldSt);
      let canSafe = shards >= uc.shards && (player.gold || 0) >= uc.gold;
      confirmHtml = `<div style="margin:8px 0;padding:10px;border-radius:8px;border:1.5px solid #f59e0b;background:linear-gradient(180deg,rgba(69,10,10,0.48),rgba(15,23,42,0.96));font-size:12px;line-height:1.5;">
        <div style="font-weight:800;color:#fcd34d;">⚠️ 確認免費覆蓋孔位 ${po.replaceIdx + 1} 嗎？</div>
        <div style="color:#e2e8f0;margin:4px 0 8px;">免費覆蓋將<b style="color:#f87171;">永久銷毀</b>「${_rsEscHtml(po.oldName)}」，改鑲嵌「${_rsEscHtml(po.newName)}」。想保留舊石請先點「安全拆石」。</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" onclick="window._rsInvSafeUnsocket('${po.hostUid}',${po.replaceIdx},'${st.uid}')" ${!canSafe ? 'disabled' : ''} class="btn px-2.5 py-1.5 text-xs bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold" style="min-height:40px;">🛡️ 安全拆石保留舊石（${uc.shards}片）</button>
          <button type="button" onclick="window._rsInvConfirmOverwrite()" class="btn px-2.5 py-1.5 text-xs bg-red-800 hover:bg-red-700 text-red-100 font-bold" style="min-height:40px;">🔥 確認覆蓋並銷毀</button>
          <button type="button" onclick="window._rsInvCancelOverwrite()" class="btn px-2.5 py-1.5 text-xs bg-slate-700 text-slate-200" style="min-height:40px;">取消</button>
        </div>
      </div>`;
    }
  }

  let targetsHtml = '';
  if (status === 'none') {
    targetsHtml = `<div style="padding:10px;border-radius:7px;background:rgba(15,23,42,0.85);border:1px dashed #475569;font-size:12px;color:#94a3b8;">➖ ${_rsEscHtml(noneReason || '目前無可安裝部位')}</div>`;
  } else {
    targetsHtml = targets.map(t => {
      let hName = (typeof getItemFullName === 'function') ? getItemFullName(t.host) : ((DB.items[t.host.id] && DB.items[t.host.id].n) || t.host.id);
      let isOff = t.slot === 'offwpn';
      let offTag = isOff ? `<span style="margin-left:4px;font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(154,52,18,0.55);border:1px solid #fb923c;color:#fed7aa;font-weight:700;">⚠️ 副手×50%</span>` : '';
      if (t.mode === 'dup_active') {
        return `<div style="padding:8px 10px;border-radius:7px;background:rgba(127,29,29,0.28);border:1px solid rgba(248,113,113,0.45);font-size:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div><span class="rs-eq-tag">${_rsEscHtml(t.slotLabel)}</span> <b>${hName}</b><div style="font-size:11px;color:#fca5a5;margin-top:2px;">已鑲嵌同名石（${t.oldEffPct}%${t.locked ? '・🔒已上鎖' : ''}），${myPct <= t.oldEffPct ? '身上品質 ≥ 此石' : '舊石已上鎖無法直接覆蓋'}</div></div>
            <button type="button" onclick="window._rsJumpToEquipSlot('${t.host.uid}')" class="btn px-2.5 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-100 font-bold" style="min-height:40px;">🔎 前往查看</button>
          </div>
        </div>`;
      }
      if (t.mode === 'upgrade') {
        let diffRows = rsPreviewSocketStatDiff(t.host, st, t.replaceIdx);
        let dimHints = _rsGetSocketDiminishHints(t.host, t.slot, st, t.replaceIdx);
        let dimHtml = dimHints.length ? dimHints.map(x => `<div style="font-size:10.5px;color:#fde047;margin-top:3px;">${_rsEscHtml(x)}</div>`).join('') : '';
        return `<div style="padding:8px 10px;border-radius:7px;background:rgba(120,53,15,0.28);border:1px solid rgba(251,191,36,0.65);font-size:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div><span class="rs-eq-tag">${_rsEscHtml(t.slotLabel)}</span> <b>${hName}</b>${offTag}<div style="font-size:11.5px;color:#fcd34d;font-weight:700;margin-top:2px;">⬆️ 孔位 ${t.replaceIdx + 1} 同名升級：${t.oldEffPct}% ➔ ${myPct}%（+${t.diffPct}%）</div></div>
            <button type="button" onclick="window._rsInvAskOverwrite('${t.host.uid}','${st.uid}',${t.replaceIdx})" class="btn px-3 py-1 text-xs bg-amber-700 hover:bg-amber-600 text-white font-bold" style="min-height:40px;">⬆️ 升級替換</button>
          </div>
          ${_rsRenderDiffSummaryHtml(diffRows, true)}${dimHtml}
        </div>`;
      }
      if (t.mode === 'empty') {
        let diffRows = rsPreviewSocketStatDiff(t.host, st, -1);
        let dimHints = _rsGetSocketDiminishHints(t.host, t.slot, st, -1);
        let dimHtml = dimHints.length ? dimHints.map(x => `<div style="font-size:10.5px;color:#fde047;margin-top:3px;">${_rsEscHtml(x)}</div>`).join('') : '';
        let curLen = Array.isArray(t.host.relicStones) ? t.host.relicStones.length : 0;
        let mx = rsGetMaxSockets(t.host);
        return `<div style="padding:8px 10px;border-radius:7px;background:rgba(6,78,59,0.28);border:1px solid rgba(16,185,129,0.65);font-size:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div><span class="rs-eq-tag">${_rsEscHtml(t.slotLabel)}</span> <b>${hName}</b> <span style="color:#67e8f9;font-size:11px;">[空孔 ${curLen}/${mx}]</span>${offTag}</div>
            <button type="button" onclick="window._rsInvDirectSocket('${t.host.uid}','${st.uid}')" class="btn px-3 py-1 text-xs bg-cyan-700 hover:bg-cyan-600 text-white font-bold" style="min-height:40px;">💎 裝上</button>
          </div>
          ${_rsRenderDiffSummaryHtml(diffRows, true)}${dimHtml}
        </div>`;
      }
      // replace mode (full host with valid unlocked slots)
      let firstIdx = t.validSlots[0] ? t.validSlots[0].idx : 0;
      let diffRows = rsPreviewSocketStatDiff(t.host, st, firstIdx);
      let dimHints = _rsGetSocketDiminishHints(t.host, t.slot, st, firstIdx);
      let dimHtml = dimHints.length ? dimHints.map(x => `<div style="font-size:10.5px;color:#fde047;margin-top:3px;">${_rsEscHtml(x)}</div>`).join('') : '';
      let slotBtns = t.validSlots.map(vs => `<button type="button" onclick="window._rsInvAskOverwrite('${t.host.uid}','${st.uid}',${vs.idx})" class="btn px-2.5 py-1 text-xs bg-amber-800 hover:bg-amber-700 text-amber-100" style="min-height:38px;">🔄 覆蓋孔${vs.idx + 1} (${_rsEscHtml(vs.oldName)} ${vs.oldEffPct}%)</button>`).join(' ');
      return `<div style="padding:8px 10px;border-radius:7px;background:rgba(30,41,59,0.8);border:1px solid rgba(71,85,105,0.85);font-size:12px;">
        <div style="margin-bottom:5px;"><span class="rs-eq-tag">${_rsEscHtml(t.slotLabel)}</span> <b>${hName}</b> <span style="color:#fbbf24;font-size:11px;">[孔位已滿]</span>${offTag}</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">${slotBtns}</div>
        ${_rsRenderDiffSummaryHtml(diffRows, true)}${dimHtml}
      </div>`;
    }).join('');
  }

  return `<div style="display:flex;flex-direction:column;gap:8px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid rgba(51,65,85,0.75);padding-bottom:8px;">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        ${ico ? `<span class="rs-stone-ico-wrap"><img src="${ico}" class="rs-stone-ico ${rsGetStoneFrameClass(st)}" alt="">${rsSlotBadgeHtml(st, 'is-mini')}</span>` : ''}
        <div style="min-width:0;">
          <div style="font-weight:800;font-size:13.5px;color:${qm.color};display:flex;align-items:center;gap:4px;flex-wrap:wrap;">${_rsTierBadgeHtml(meta.tier, false)}<span>${_rsEscHtml(meta.stoneName)}</span></div>
          <div style="font-size:11.5px;color:#cbd5e1;">效能 <b style="color:${qm.color};">${myPct}%（${qm.label}）</b> ｜ 部位：<b>${_rsEscHtml(meta.slotLabel || '')}</b> ${(st.cnt || 1) > 1 ? `｜ 持有 ×${st.cnt}` : ''}</div>
        </div>
      </div>
      <span class="rs-status-pill ${bm.cls}">${bm.icon} ${bm.label}</span>
    </div>
    ${briefEffects.length ? `<div style="padding:7px 9px;border-radius:6px;background:rgba(2,6,23,0.72);border:1px solid rgba(51,65,85,0.7);font-size:11.5px;color:#e2e8f0;line-height:1.5;">${briefEffects.map(l => `・${_rsEscHtml(l)}`).join('<br>')}</div>` : ''}
    ${confirmHtml}
    <div style="font-size:12px;font-weight:800;color:#7dd3fc;">🎯 對應裝備與可執行操作：</div>
    <div style="display:flex;flex-direction:column;gap:6px;">${targetsHtml}</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:8px;border-top:1px solid rgba(51,65,85,0.65);">
      <button type="button" onclick="window._rsToggleStoneLock('${st.uid}')" class="btn px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200" style="min-height:40px;">${isLocked ? '🔓 解除鎖定' : '🔒 上鎖保護'}</button>
      <button type="button" onclick="${isNamedCrush ? `window._rsNamedRemove('${st.id}')` : `window._rsNamedRequestAddFromDetail('${st.id}')`}" class="btn px-2.5 py-1.5 text-xs ${isNamedCrush ? 'bg-rose-900 border-rose-500 text-rose-100 font-bold' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'}" style="min-height:40px;">${isNamedCrush ? '🗑️ 已列固定粉碎（移出）' : '🗑️ 此名固定自動粉碎'}</button>
      <button type="button" onclick="window._rsJumpRefine('${st.uid}')" class="btn px-2.5 py-1.5 text-xs bg-purple-800 hover:bg-purple-700 text-white" style="min-height:40px;">⚒️ 去洗練</button>
      ${isDrawer ? `<button type="button" onclick="window._rsCloseStoneDrawer()" class="btn px-3 py-1.5 text-xs bg-slate-700 text-slate-200 ml-auto" style="min-height:40px;">關閉</button>` : ''}
    </div>
  </div>`;
}

function _rsRenderStoneInventoryView(fit, qLower, shards, lastDiffHtml, viewSwitcherHtml) {
  let slotChoices = [
    ['all', '全部部位'], ['wpn', '武器'], ['shield', '盾牌/臂甲'], ['helm', '頭盔'], ['armor', '盔甲'],
    ['cloak', '披風'], ['tshirt', 'T恤'], ['gloves', '手套'], ['boots', '靴子'], ['belt', '腰帶'],
    ['shin', '脛甲'], ['amulet', '項鍊'], ['ear', '耳環'], ['ring', '戒指'], ['doll', '娃娃']
  ];
  let filtered = fit.entries.filter(en => {
    if (_rsInvStatusFilter === 'install' && en.status !== 'install') return false;
    if (_rsInvStatusFilter === 'upgrade' && en.status !== 'upgrade') return false;
    if (_rsInvStatusFilter === 'replace' && en.status !== 'replace') return false;
    if (_rsInvStatusFilter === 'other' && (en.status === 'install' || en.status === 'upgrade' || en.status === 'replace')) return false;
    if (_rsInvSlotFilter !== 'all' && en.meta.origSlot !== _rsInvSlotFilter) return false;
    if (qLower && !_rsMatchesStoneQuery(en.st, qLower, 'all')) return false;
    return true;
  });

  if (filtered.length && (!_rsInvSelUid || !filtered.some(e => e.st.uid === _rsInvSelUid))) {
    _rsInvSelUid = filtered[0].st.uid;
  } else if (!filtered.length) {
    _rsInvSelUid = null;
    _rsInvDrawerOpen = false;
  }
  let selEntry = filtered.find(e => e.st.uid === _rsInvSelUid) || null;

  const pillBtn = (key, label, cnt) => `<button type="button" onclick="window._rsSetInvStatusFilter('${key}')" class="rs-st-filter-btn ${_rsInvStatusFilter === key ? 'is-active' : ''}">${label} <span>${cnt}</span></button>`;

  let rowsHtml = filtered.slice(0, 150).map(en => {
    let { st, meta, myPct, status, targets, noneReason, isNamedCrush, isLocked } = en;
    let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
    let ico = _rsGetStoneIconUrl(st.id);
    let bm = _rsStatusBadgeMeta(status);
    let isSel = st.uid === _rsInvSelUid;
    let subLine = '';
    let quickBtn = '';
    if (status === 'upgrade' && targets[0]) {
      let t = targets[0];
      subLine = `<span style="color:#fcd34d;font-weight:700;">${_rsEscHtml(t.slotLabel)} ${t.oldEffPct}% ➔ ${myPct}%</span>`;
      quickBtn = `<button type="button" onclick="event.stopPropagation();window._rsInvRowAction('${st.uid}')" class="btn px-2.5 py-1 text-xs bg-amber-700 hover:bg-amber-600 text-white font-bold rs-row-act-btn">⬆️ 升級</button>`;
    } else if (status === 'install') {
      let emptyOnly = targets.filter(t => t.mode === 'empty');
      if (emptyOnly.length === 1) {
        let t = emptyOnly[0];
        subLine = `<span style="color:#6ee7b7;">可直裝：${_rsEscHtml(t.slotLabel)}（空孔）</span>`;
        quickBtn = `<button type="button" onclick="event.stopPropagation();window._rsInvDirectSocket('${t.host.uid}','${st.uid}')" class="btn px-3 py-1 text-xs bg-cyan-700 hover:bg-cyan-600 text-white font-bold rs-row-act-btn">💎 裝上</button>`;
      } else {
        subLine = `<span style="color:#6ee7b7;">可直裝 ${emptyOnly.length} 格（${emptyOnly.map(x => _rsEscHtml(x.slotLabel)).join('/')}）</span>`;
        quickBtn = `<button type="button" onclick="event.stopPropagation();window._rsInvRowAction('${st.uid}')" class="btn px-2.5 py-1 text-xs bg-cyan-700 hover:bg-cyan-600 text-white font-bold rs-row-act-btn">💎 選格裝</button>`;
      }
    } else if (status === 'replace') {
      subLine = `<span style="color:#93c5fd;">可替換：${targets.slice(0, 2).map(x => _rsEscHtml(x.slotLabel)).join('/')}${targets.length > 2 ? '…' : ''}</span>`;
      quickBtn = `<button type="button" onclick="event.stopPropagation();window._rsInvRowAction('${st.uid}')" class="btn px-2.5 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-amber-200 font-bold rs-row-act-btn">🔁 替換</button>`;
    } else if (status === 'dup_active' && targets[0]) {
      let t = targets[0];
      subLine = `<span style="color:#fca5a5;">已裝於【${_rsEscHtml(t.slotLabel)}】(${t.oldEffPct}%)</span>`;
      quickBtn = `<button type="button" onclick="event.stopPropagation();window._rsJumpToEquipSlot('${t.host.uid}')" class="btn px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rs-row-act-btn">🔎 查看</button>`;
    } else {
      subLine = `<span style="color:#64748b;">${_rsEscHtml(noneReason || '無處可裝')}</span>`;
      quickBtn = `<span style="font-size:11px;color:#64748b;padding:0 6px;flex-shrink:0;">無處裝</span>`;
    }
    let extraIcons = `${isLocked ? '<span title="已上鎖">🔒</span>' : ''}${isNamedCrush ? '<span title="已列固定粉碎名單">🗑️</span>' : ''}`;
    return `<div onclick="window._rsSelectInvStone('${st.uid}')" class="rs-inv-row ${isSel ? 'is-selected' : ''}">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
        ${ico ? `<span class="rs-stone-ico-wrap"><img src="${ico}" class="rs-stone-ico ${rsGetStoneFrameClass(st)}" alt="">${rsSlotBadgeHtml(st, 'is-mini')}</span>` : ''}
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:4px;min-width:0;">
            <span class="rs-status-pill ${bm.cls} is-xs">${bm.icon}</span>
            ${_rsTierBadgeHtml(meta.tier, false)}
            <span class="rs-inv-name" style="color:${qm.color};">${_rsEscHtml(meta.stoneName)}</span>
            <b style="color:${qm.color};font-size:12px;flex-shrink:0;">${myPct}%</b>
            ${(st.cnt || 1) > 1 ? `<span style="font-size:10.5px;color:#94a3b8;flex-shrink:0;">×${st.cnt}</span>` : ''}
            ${extraIcons}
          </div>
          <div style="font-size:11px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${subLine}</div>
        </div>
      </div>
      ${quickBtn}
    </div>`;
  }).join('') || `<div style="padding:18px;text-align:center;color:#64748b;font-size:12px;">目前沒有符合條件的背包遺物石。</div>`;

  // 手機版底部詳情抽屜（層級 10252，高於一般內容、低於強制衝突彈窗 10260）
  let drawerHtml = '';
  if (_rsInvDrawerOpen && selEntry) {
    drawerHtml = `<div id="rs-stone-drawer" onclick="if(event.target===this)window._rsCloseStoneDrawer()" style="position:fixed;inset:0;z-index:10252;background:rgba(0,0,0,0.74);display:flex;align-items:flex-end;justify-content:center;padding:10px;">
      <div style="width:min(100%,520px);max-height:86vh;max-height:calc(100dvh - 28px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));display:flex;flex-direction:column;overflow:hidden;background:#0b1120;border:1.5px solid rgba(56,189,248,0.65);border-radius:12px;padding:12px;box-shadow:0 -12px 40px rgba(0,0,0,0.75);color:#f1f5f9;">
        <div style="overflow-y:auto;flex:1 1 auto;min-height:0;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;">
          ${_rsRenderStoneDetailHtml(selEntry, shards, true)}
        </div>
      </div>
    </div>`;
  }

  return `${lastDiffHtml}
    ${viewSwitcherHtml}
    ${_rsRuleGuardBannerHtml()}
    <div class="rs-inv-toolbar">
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <input id="rs-art-search" type="text" value="${_rsEscHtml(_rsArtSearch)}" placeholder="🔍 搜尋遺物石名稱、效果或部位" oninput="window._rsSetArtSearch(this.value)" style="flex:1;min-width:150px;min-height:38px;padding:6px 10px;border-radius:6px;background:#020617;border:1px solid #475569;color:#f1f5f9;font-size:13px;outline:none;">
        <select onchange="window._rsSetInvSlotFilter(this.value)" style="min-height:38px;padding:4px 8px;border-radius:6px;background:#0f172a;border:1px solid #475569;color:#e2e8f0;font-size:12px;">
          ${slotChoices.map(([k, lb]) => `<option value="${k}" ${_rsInvSlotFilter === k ? 'selected' : ''}>${lb}</option>`).join('')}
        </select>
      </div>
      <div class="rs-st-filter-row">
        ${pillBtn('all', '全部', fit.counts.all)}
        ${pillBtn('install', '✅ 直裝', fit.counts.install)}
        ${pillBtn('upgrade', '⬆️ 升級', fit.counts.upgrade)}
        ${pillBtn('replace', '🔁 替換', fit.counts.replace)}
        ${pillBtn('other', '其他', fit.counts.other)}
      </div>
    </div>
    <div class="rs-inv-split">
      <div id="rs-inv-list-scroll" class="rs-inv-list">${rowsHtml}</div>
      <div class="rs-inv-detail-panel">${_rsRenderStoneDetailHtml(selEntry, shards, false)}</div>
    </div>
    ${drawerHtml}`;
}

window._rsSetSocketView = v => {
  let next = (v === 'equip') ? 'equip' : 'stone';
  if (typeof player !== 'undefined' && player) player.rsSocketView = next;
  _rsInvDrawerOpen = false;
  _rsInvPendingOverwrite = null;
  _rsPendingConfirm = null;
  if (typeof saveGame === 'function') saveGame();
  renderRelicArtisanUI();
};
window._rsSetInvStatusFilter = k => { _rsInvStatusFilter = k || 'all'; _rsInvPendingOverwrite = null; renderRelicArtisanUI(); };
window._rsSetInvSlotFilter = k => { _rsInvSlotFilter = k || 'all'; _rsInvPendingOverwrite = null; renderRelicArtisanUI(); };
window._rsSelectInvStone = uid => {
  _rsInvSelUid = uid;
  _rsInvPendingOverwrite = null;
  if (_rsIsMobileViewport()) _rsInvDrawerOpen = true;
  renderRelicArtisanUI();
};
window._rsInvRowAction = uid => {
  _rsInvSelUid = uid;
  _rsInvPendingOverwrite = null;
  if (_rsIsMobileViewport()) _rsInvDrawerOpen = true;
  renderRelicArtisanUI();
};
window._rsCloseStoneDrawer = () => { _rsInvDrawerOpen = false; _rsInvPendingOverwrite = null; renderRelicArtisanUI(); };
window._rsJumpToEquipSlot = hostUid => {
  _rsSelHostUid = hostUid;
  _rsInvDrawerOpen = false;
  _rsInvPendingOverwrite = null;
  if (typeof player !== 'undefined' && player) player.rsSocketView = 'equip';
  renderRelicArtisanUI();
};
window._rsInvDirectSocket = (hUid, sUid) => {
  _rsInvDrawerOpen = false;
  _rsInvPendingOverwrite = null;
  window._rsArtisanSocket(hUid, sUid, -1);
};
window._rsInvAskOverwrite = (hUid, sUid, rIdx) => {
  let h = _rsFindHostEquip(hUid);
  let s = rsFindStoneByUid(sUid);
  let oldSt = (h && h.item && Array.isArray(h.item.relicStones)) ? h.item.relicStones[rIdx] : null;
  let oldM = oldSt && RELIC_STONE_META[oldSt.id];
  let newM = s && s.stone && RELIC_STONE_META[s.stone.id];
  _rsInvPendingOverwrite = {
    hostUid: hUid, stoneUid: sUid, replaceIdx: rIdx,
    oldName: oldM ? `${oldM.stoneName} (${rsEffectivePowerPct(oldSt)}%)` : '舊遺物石',
    newName: newM ? `${newM.stoneName} (${rsEffectivePowerPct(s.stone)}%)` : '新遺物石'
  };
  if (_rsIsMobileViewport()) _rsInvDrawerOpen = true;
  renderRelicArtisanUI();
};
window._rsInvCancelOverwrite = () => { _rsInvPendingOverwrite = null; renderRelicArtisanUI(); };
window._rsInvConfirmOverwrite = () => {
  let po = _rsInvPendingOverwrite;
  _rsInvPendingOverwrite = null;
  _rsInvDrawerOpen = false;
  if (po) window._rsArtisanSocket(po.hostUid, po.stoneUid, po.replaceIdx);
};
window._rsInvSafeUnsocket = (hUid, rIdx, sUid) => {
  _rsInvPendingOverwrite = null;
  let r = rsSafeUnsocketStone(hUid, rIdx);
  if (r.ok) _rsArtBanner = { tone: 'ok', title: '🛡️ 安全拆石完成！舊石已完整退回背包，現在可直接裝上新石。' };
  else _rsArtBanner = { tone: 'err', title: `❌ 安全拆石失敗：${r.reason}` };
  _rsInvSelUid = sUid;
  renderRelicArtisanUI();
};
window._rsNamedRequestAddFromDetail = stoneId => {
  let meta = RELIC_STONE_META[stoneId];
  let chk = rsDoesNameNeedRarePrompt(stoneId);
  rsAddNamedAutoDismantle(stoneId, false);
  _rsArtBanner = {
    tone: 'ok',
    title: `🗑️ 已將【${meta ? meta.stoneName : stoneId}】加入固定粉碎名單`,
    detail: chk.needed ? '🛡️ 預設仍保護稀有／首顆；如需連稀有也粉碎，請至「♻️ 分解」分頁開啟授權。' : '每 1 分鐘自動粉碎，亦可至「♻️ 分解」一鍵立即清理。'
  };
  renderRelicArtisanUI();
};

// 工作區 ①：裝備鑲嵌（雙視角：🎒 依石頭［物品欄預設］｜🛡️ 依裝備［部位矩陣＋角標］）
function _rsRenderArtisanSocketWorkspace(qLower, shards) {
  let fit = rsBuildFitIndex();
  let hosts = fit.hosts;
  let view = _rsGetSocketView();

  let lastDiffHtml = '';
  if (_rsLastSocketDiff && _rsLastSocketDiff.rows && _rsLastSocketDiff.rows.length) {
    lastDiffHtml = `<div class="p-2 rounded-lg bg-slate-900 border border-emerald-500 text-xs">
      <div class="flex items-center justify-between gap-2">
        <span class="font-bold text-emerald-300">✨ ${_rsLastSocketDiff.actionLabel}實際能力變化（${_rsLastSocketDiff.stoneName} ➔ ${_rsLastSocketDiff.targetName}）</span>
        <button onclick="window._rsClearLastDiff()" class="text-slate-400 hover:text-white px-1">✕</button>
      </div>
      ${_rsRenderDiffSummaryHtml(_rsLastSocketDiff.rows, false)}
    </div>`;
  }

  let actionableCnt = fit.counts.upgrade + fit.counts.install;
  let sixDragonsHtml = (typeof rsBuildSixDragonsBadgeHtml === 'function' && typeof player !== 'undefined')
    ? rsBuildSixDragonsBadgeHtml(player)
    : '';
  let viewSwitcherHtml = `${sixDragonsHtml}<div class="rs-view-switch" role="tablist">
    <button type="button" onclick="window._rsSetSocketView('stone')" class="rs-view-btn ${view === 'stone' ? 'is-active' : ''}">🎒 依石頭（物品欄）${actionableCnt > 0 ? ` <span class="rs-view-cnt">${actionableCnt}</span>` : ''}</button>
    <button type="button" onclick="window._rsSetSocketView('equip')" class="rs-view-btn ${view === 'equip' ? 'is-active' : ''}">🛡️ 依裝備（部位矩陣）</button>
  </div>`;

  if (view === 'stone') {
    return _rsRenderStoneInventoryView(fit, qLower, shards, lastDiffHtml, viewSwitcherHtml);
  }

  if (!_rsSelHostUid || !hosts.some(h => h.item.uid === _rsSelHostUid)) {
    _rsSelHostUid = hosts[0] ? hosts[0].item.uid : null;
  }
  let selH = hosts.find(h => h.item.uid === _rsSelHostUid);

  // 依裝備位置固定分組（4 欄固定矩陣・無捲軸・一目了然＋右上優先角標）
  const SLOT_GROUPS = [
    {
      title: '⚔️ 武器・防具',
      slots: [
        { k: 'wpn', lbl: '武' },
        { k: 'shield', lbl: '盾' },
        { k: 'helm', lbl: '頭' },
        { k: 'armor', lbl: '甲' },
        { k: 'cloak', lbl: '篷' }
      ]
    },
    {
      title: '🧤 衣著・肢體',
      slots: [
        { k: 'tshirt', lbl: 'T' },
        { k: 'gloves', lbl: '手' },
        { k: 'belt', lbl: '腰' },
        { k: 'shin', lbl: '脛' },
        { k: 'boots', lbl: '靴' }
      ]
    },
    {
      title: '💎 飾品・娃娃',
      slots: [
        { k: 'amulet', lbl: '項' },
        { k: 'ear1', lbl: '耳1' },
        { k: 'ear2', lbl: '耳2' },
        { k: 'doll', lbl: '娃' }
      ]
    },
    {
      title: '💍 戒指',
      slots: [
        { k: 'ring1', lbl: '戒1' },
        { k: 'ring2', lbl: '戒2' },
        { k: 'ring3', lbl: '戒3' },
        { k: 'ring4', lbl: '戒4' }
      ]
    }
  ];
  const hostBySlot = {};
  hosts.forEach(h => { hostBySlot[h.slot] = h; });
  const mappedKeys = new Set(SLOT_GROUPS.flatMap(g => g.slots.map(s => s.k)));
  const extraHosts = hosts.filter(h => !mappedKeys.has(h.slot));
  if (extraHosts.length) {
    SLOT_GROUPS[2].slots = SLOT_GROUPS[2].slots.concat(extraHosts.map(h => ({ k: h.slot, lbl: h.slot === 'eye' ? '眼' : ((typeof RELIC_SLOT_SHORT !== 'undefined' && RELIC_SLOT_SHORT[h.slot]) || '裝') })));
  }

  let hostBtns = `<div class="rs-eq-matrix">${SLOT_GROUPS.map(grp => `
    <div class="rs-eq-group">
      <div class="rs-eq-group-title">${grp.title}</div>
      <div class="rs-eq-group-list">
        ${grp.slots.map(sl => {
          const h = hostBySlot[sl.k];
          if (!h) {
            return `<div class="rs-eq-cell is-empty"><span class="rs-eq-tag">${sl.lbl}</span><span class="rs-eq-name">—</span></div>`;
          }
          const active = h.item.uid === _rsSelHostUid;
          const itemName = (typeof DB !== 'undefined' && DB.items[h.item.id]) ? DB.items[h.item.id].n : h.item.id;
          const plus = (h.item.en || 0) > 0 ? `+${h.item.en} ` : '';
          const fullTitle = `${sl.lbl}｜${plus}${itemName}`;
          const sb = fit.slotBadges[sl.k];
          const badgeHtml = (sb && sb.type !== 'none')
            ? `<span class="rs-slot-badge is-${sb.type === 'upgrade' ? 'upg' : (sb.type === 'install' ? 'add' : 'emp')}" title="${sb.type === 'upgrade' ? '有可升級同名遺物石' : (sb.type === 'install' ? '有空孔且背包有可直裝遺物石' : '有空孔待鑲嵌')}">${sb.text}</span>`
            : '';
          return `<button type="button" onclick="window._rsSelectHost('${h.item.uid}')" title="${_rsEscHtml(fullTitle)}" class="rs-eq-cell ${active ? 'is-active' : ''}">
            <span class="rs-eq-tag">${sl.lbl}</span>
            <span class="rs-eq-name">${plus}${_rsEscHtml(itemName)}</span>
            <span class="rs-eq-dots">${_rsHostDotsHtml(h.item)}</span>
            ${badgeHtml}
          </button>`;
        }).join('')}
      </div>
    </div>`).join('')}</div>`;

  if (!selH) {
    return `${lastDiffHtml}${viewSwitcherHtml}${_rsRenderFilterToolbar({ showTags: true, hideSlotBtns: true })}<div class="text-xs text-slate-400 p-3 rounded bg-slate-900 border border-slate-700">身上尚未穿戴可開孔的實體武器／防具／飾品。</div>`;
  }

  let e = selH.item;
  let hostDef = (typeof DB !== 'undefined' && DB.items[e.id]) || {};
  let mx = rsGetMaxSockets(e);
  let cur = Array.isArray(e.relicStones) ? e.relicStones : [];
  let isFull = cur.length >= mx;
  let targetReplaceIdx = isFull ? Math.max(0, Math.min(cur.length - 1, _rsReplaceIdx || 0)) : -1;
  if (isFull && cur[targetReplaceIdx] && cur[targetReplaceIdx].lock) {
    let _firstUnlock = cur.findIndex(s => s && !s.lock);
    if (_firstUnlock >= 0) targetReplaceIdx = _firstUnlock;
  }
  if (isFull) _rsReplaceIdx = targetReplaceIdx;

  let activeRws = rsEvalHostRunewords(e);
  let activeRwIds = new Set(activeRws.map(r => r.id));

  let cmap = rsGetEquippedConflictMap();
  let hostKey = e.uid || selH.slot;
  let isOffhandHost = selH.slot === 'offwpn';
  let offhandBannerHtml = isOffhandHost
    ? `<div style="margin-bottom:8px;padding:7px 10px;border-radius:7px;background:rgba(154,52,18,0.38);border:1px solid rgba(251,146,60,0.75);font-size:11.5px;color:#fed7aa;font-weight:700;">⚠️ 目前對象為【副手武器】：此裝備所有遺物石效能與數值將折半（×50%），下方預覽已自動折算。</div>`
    : '';

  let slotsHtml = '';
  for (let idx = 0; idx < mx; idx++) {
    let st = cur[idx];
    if (st && RELIC_STONE_META[st.id]) {
      let meta = RELIC_STONE_META[st.id];
      let uc = rsUnsocketCost(st);
      let asc = rsComputeExclusiveAscension(e, st);
      let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
      let tagBadges = rsFormatTagBadgesHtml(st);
      let ico = _rsGetStoneIconUrl(st.id);
      let isTarget = isFull && targetReplaceIdx === idx;
      let conflict = cmap.inactiveSlots.get(`${hostKey}:${idx}`);
      let targetCtrl = isFull
        ? (st.lock
          ? `<span class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-400 text-[10px] font-bold" title="已上鎖舊石禁止覆蓋">🔒 已上鎖</span>`
          : (isTarget
            ? `<span class="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-500 text-amber-200 text-[10px] font-bold">🎯 將覆蓋此孔</span>`
            : `<button onclick="window._rsSelectReplaceIdx(${idx})" class="btn px-2 py-0.5 text-[11px] bg-slate-700 hover:bg-slate-600 text-amber-200">🎯 設為覆蓋目標</button>`))
        : '';
      let canUnsocket = shards >= uc.shards && (player.gold || 0) >= uc.gold;
      let conflictBadge = conflict
        ? ` <span style="font-size:10.5px;font-weight:800;color:#fecaca;background:rgba(185,28,28,0.88);border:1px solid #f87171;border-radius:4px;padding:1px 5px;">⚠️ 同名衝突・未生效</span>`
        : '';
      let conflictNote = conflict
        ? `<div style="font-size:11px;color:#fca5a5;margin-top:2px;">已與【${_rsEscHtml(conflict.conflictSlotLabel)}・${_rsEscHtml(conflict.conflictHostName)}（${conflict.conflictEffPct}%）】重複，此顆目前不計入屬性；可免費退回背包！</div>`
        : '';
      let unsocketBtn = conflict
        ? `<button onclick="window._rsDoFreeReturnConflict('${e.uid}',${idx})" class="btn px-2.5 py-1 text-[11px] bg-emerald-700 hover:bg-emerald-600 text-white font-bold" style="border-color:#34d399;">🆓 免費退回背包</button>`
        : `<button onclick="window._rsDoUnsocket('${e.uid}',${idx})" ${!canUnsocket ? 'disabled' : ''} title="${canUnsocket ? '安全取下並完整退回背包' : `需要 ${uc.shards} 碎片與 ${uc.gold.toLocaleString()} 金幣`}" class="btn px-2 py-1 text-[11px] bg-emerald-800 hover:bg-emerald-700 text-emerald-100">🛡️ 安全拆石(${uc.shards}片)</button>`;
      slotsHtml += `<div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded ${conflict ? 'bg-red-950/50 border-red-500/80' : 'bg-slate-800'} border ${conflict ? '' : (isTarget ? 'rs-slot-card-target' : 'border-cyan-500/70')}">
        <div class="flex items-center gap-2 text-xs min-w-0">
          ${ico ? `<span class="rs-stone-ico-wrap"><img src="${ico}" class="rs-stone-ico ${rsGetStoneFrameClass(st)}" alt="">${rsSlotBadgeHtml(st, 'is-mini')}</span>` : ''}
          <div>
            <div>${_rsTierBadgeHtml(meta.tier, false)} <b style="color:${qm.color}">孔位 ${idx + 1}：${meta.stoneName} (${rsEffectivePowerPct(st)}%・${qm.label})</b> ${tagBadges}${conflictBadge}</div>
            ${conflictNote}
            ${!conflict && asc ? `<div class="text-amber-300 text-[11px]">⭐ 古物昇華：${asc.summary}</div>` : ''}
          </div>
        </div>
        <div class="flex flex-wrap gap-1 shrink-0 items-center">
          ${targetCtrl}
          <button onclick="window._rsJumpRefine('${st.uid}')" class="btn px-2 py-1 text-[11px] bg-purple-700 hover:bg-purple-600 text-white">⚒️ 去洗練</button>
          ${unsocketBtn}
        </div>
      </div>`;
    } else {
      slotsHtml += `<div class="p-2 rounded bg-slate-950 border border-dashed border-slate-700 text-xs text-slate-400">◇ 孔位 ${idx + 1}：空置中（從下方點選遺物石預覽後按「鑲嵌」）</div>`;
    }
  }

  // v4.23a 暫時移除遺物工匠符文配對／符文之語配方區塊（待重新設計）
  let rwSection = '';

  let hostSlotKey = rsHostSlotOf(e);
  let compatAll = (player.inv || []).filter(i => isRelicStoneItem(i) && (rsCanSocketStone(e, i, -1).ok || (cur.length > 0 && rsCanSocketStone(e, i, targetReplaceIdx).ok)));
  let compatSet = new Set(compatAll.map(i => i.uid));
  // 保留「部位相符但因全身唯一／舊石上鎖被阻擋」的石頭，反灰標明原因而非靜默消失
  let blockedSlotStones = (player.inv || []).filter(i => {
    if (!isRelicStoneItem(i) || compatSet.has(i.uid)) return false;
    let m = RELIC_STONE_META[i.id];
    if (!m) return false;
    let slotOk = m.exclusiveTargets ? m.exclusiveTargets.includes(e.id) : (m.origSlot === hostSlotKey);
    if (!slotOk) return false;
    return _rsMatchesStoneQuery(i, qLower, _rsArtFilter);
  });
  let compatFiltered = compatAll.filter(st => _rsMatchesStoneQuery(st, qLower, _rsArtFilter));
  let compatSorted = _rsSortStoneList(compatFiltered, _rsArtSort).sort((a, b) => {
    let ma = RELIC_STONE_META[a.id], mb = RELIC_STONE_META[b.id];
    let ea = ma && ma.exclusiveTargets && ma.exclusiveTargets.includes(e.id) ? 1 : 0;
    let eb = mb && mb.exclusiveTargets && mb.exclusiveTargets.includes(e.id) ? 1 : 0;
    return eb - ea;
  });
  if (compatSorted.length && (!_rsPreviewStoneUid || !compatSorted.some(s => s.uid === _rsPreviewStoneUid))) {
    _rsPreviewStoneUid = compatSorted[0].uid;
  } else if (!compatSorted.length) {
    _rsPreviewStoneUid = null;
  }

  let previewBoxHtml = '';
  let prevStone = compatSorted.find(s => s.uid === _rsPreviewStoneUid);
  if (prevStone) {
    let prevMeta = RELIC_STONE_META[prevStone.id];
    let prevRows = rsPreviewSocketStatDiff(e, prevStone, targetReplaceIdx);
    let rwPrev = rsPreviewNearRunewords(e, prevStone, targetReplaceIdx);
    let prevDimHints = _rsGetSocketDiminishHints(e, selH.slot, prevStone, targetReplaceIdx);
    let prevDimHtml = prevDimHints.length
      ? prevDimHints.map(txt => `<div style="font-size:11px;color:#fde047;background:rgba(113,63,18,0.38);border:1px solid rgba(250,204,21,0.45);border-radius:5px;padding:4px 7px;margin-top:4px;">${_rsEscHtml(txt)}</div>`).join('')
      : '';
    let repNote = (targetReplaceIdx >= 0 && cur[targetReplaceIdx] && RELIC_STONE_META[cur[targetReplaceIdx].id])
      ? `（將覆蓋銷毀孔 ${targetReplaceIdx + 1}「${RELIC_STONE_META[cur[targetReplaceIdx].id].stoneName}」）`
      : '';
    let rwHintHtml = '';
    if (RS_RUNEWORDS_ENABLED) {
      if (rwPrev.newlyActivated && rwPrev.newlyActivated.length) {
        rwHintHtml += rwPrev.newlyActivated.map(rw => `<div class="mt-1" style="color:${rw.color};">✨ <b>鑲嵌後將觸發符文之語【${rw.icon}${rw.name}】</b>：${rw.desc}</div>`).join('');
      }
      if (rwPrev.near && rwPrev.near.length) {
        let nearStr = rwPrev.near.map(x => {
          let tg = RELIC_STONE_TAGS[x.missingTag];
          return `【${x.rw.icon}${x.rw.name}】(缺 ${tg ? tg.icon + tg.label : x.missingTag})`;
        }).join('、');
        rwHintHtml += `<div class="mt-1 text-[11px] text-amber-200">💡 再嵌 1 顆可湊成：${nearStr}</div>`;
      }
    }
    previewBoxHtml = `<div class="p-2 mt-2 rounded bg-slate-950 border border-cyan-500 text-xs">
      <div class="font-bold text-cyan-300">📊 鑲嵌前後數值預覽：${_rsTierBadgeHtml(prevMeta.tier, false)} <b>${prevMeta.stoneName} (${rsEffectivePowerPct(prevStone)}%)</b> ${rsFormatTagBadgesHtml(prevStone)}<span class="text-amber-300">${repNote}</span></div>
      ${_rsRenderDiffSummaryHtml(prevRows, false)}
      ${prevDimHtml}
      ${rwHintHtml}
    </div>`;
  }

  let overwriteConfirmHtml = '';
  if (_rsPendingConfirm && _rsPendingConfirm.type === 'overwrite' && _rsPendingConfirm.hostUid === e.uid) {
    let _poOld = cur[_rsPendingConfirm.replaceIdx];
    let _poUc = _poOld ? rsUnsocketCost(_poOld) : { shards: 0, gold: 0 };
    let _poCanSafe = shards >= _poUc.shards && (player.gold || 0) >= _poUc.gold;
    overwriteConfirmHtml = `<div class="rs-confirm-box" style="margin-top:8px;padding:10px;border-radius:8px;border:1.5px solid #f59e0b;background:linear-gradient(180deg,rgba(69,10,10,0.45),rgba(15,23,42,0.96));">
      <div class="font-bold text-amber-300">⚠️ 確認要免費覆蓋孔位 ${_rsPendingConfirm.replaceIdx + 1} 嗎？</div>
      <div class="mt-1 text-slate-200 text-xs">免費覆蓋將會<b style="color:#f87171;">永久銷毀</b>「${_rsEscHtml(_rsPendingConfirm.oldName)}」，改鑲嵌「${_rsEscHtml(_rsPendingConfirm.newName)}」。若想保留舊石，建議改點下方綠色「安全拆石」。</div>
      <div class="flex flex-wrap gap-2 mt-2">
        <button onclick="window._rsCancelPendingAction();window._rsDoUnsocket('${e.uid}',${_rsPendingConfirm.replaceIdx})" ${!_poCanSafe ? 'disabled' : ''} title="${_poCanSafe ? '安全拆下並保留舊石至背包' : `需要 ${_poUc.shards} 碎片與 ${_poUc.gold.toLocaleString()} 金幣`}" class="btn px-3 py-1.5 text-xs bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold">🛡️ 改用安全拆石保留舊石（${_poUc.shards}片）</button>
        <button onclick="window._rsConfirmPendingAction()" class="btn px-3 py-1.5 text-xs bg-red-800 hover:bg-red-700 text-red-100 font-bold">🔥 確認覆蓋並銷毀</button>
        <button onclick="window._rsCancelPendingAction()" class="btn px-3 py-1.5 text-xs bg-slate-700 text-slate-200">取消</button>
      </div>
    </div>`;
  }

  let blockedRowsHtml = blockedSlotStones.slice(0, 40).map(st => {
    let meta = RELIC_STONE_META[st.id];
    let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
    let ico = _rsGetStoneIconUrl(st.id);
    let chk = rsCanSocketStone(e, st, isFull ? targetReplaceIdx : -1);
    let reasonTag = chk.duplicate
      ? `🔒 已鑲嵌於【${_rsEscHtml(chk.conflictWhere || '其他裝備')}】`
      : (chk.lockedOld ? '🔒 目標孔位舊石已上鎖' : `🔒 ${_rsEscHtml(chk.reason || '不可鑲嵌')}`);
    return `<div class="p-2 rounded bg-slate-900/60 border border-dashed border-slate-600 text-xs" style="opacity:0.74;">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5 min-w-0">
          ${ico ? `<span class="rs-stone-ico-wrap"><img src="${ico}" class="${rsGetStoneFrameClass(st)}" style="width:20px;height:20px;object-fit:contain;flex-shrink:0;filter:grayscale(0.5);" alt="">${rsSlotBadgeHtml(st, 'is-mini')}</span>` : ''}
          <span style="color:#94a3b8;font-weight:bold;">${_rsTierBadgeHtml(meta.tier, false)} 💎 ${meta.stoneName} (${rsEffectivePowerPct(st)}%・${qm.label})</span>
        </div>
        <span style="font-size:11px;padding:2px 7px;border-radius:5px;background:rgba(127,29,29,0.48);border:1px solid rgba(248,113,113,0.48);color:#fca5a5;font-weight:700;white-space:nowrap;">${reasonTag}</span>
      </div>
    </div>`;
  }).join('');

  let bagListHtml = (compatSorted.length || blockedSlotStones.length)
    ? `<div class="flex flex-col gap-1" style="max-height:240px;overflow-y:auto;">` + compatSorted.slice(0, 120).map(st => {
      let meta = RELIC_STONE_META[st.id];
      let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
      let isExclMatch = !!(meta.exclusiveTargets && meta.exclusiveTargets.includes(e.id));
      let isSel = st.uid === _rsPreviewStoneUid;
      let diffRows = rsPreviewSocketStatDiff(e, st, targetReplaceIdx);
      let ico = _rsGetStoneIconUrl(st.id);
      let oldLocked = isFull && cur[targetReplaceIdx] && cur[targetReplaceIdx].lock;
      let actBtn = !isFull
        ? `<button onclick="event.stopPropagation();window._rsArtisanSocket('${e.uid}','${st.uid}',-1)" class="btn px-2.5 py-1 text-xs bg-cyan-700 hover:bg-cyan-600 text-white font-bold shrink-0">💎 鑲嵌</button>`
        : (oldLocked
          ? `<button disabled class="btn px-2.5 py-1 text-xs bg-slate-800 text-slate-500 border-slate-700 shrink-0" title="目標孔位舊石已上鎖保護，禁止覆蓋">🔒 孔${targetReplaceIdx + 1}已上鎖</button>`
          : `<button onclick="event.stopPropagation();window._rsTryArtisanSocket('${e.uid}','${st.uid}',${targetReplaceIdx})" class="btn px-2.5 py-1 text-xs bg-amber-800 hover:bg-amber-700 text-amber-100 shrink-0" title="免費覆蓋將會銷毀孔${targetReplaceIdx + 1}的舊石">🔄 覆蓋孔${targetReplaceIdx + 1}</button>`);
      return `<div onclick="window._rsSelectPreviewStone('${st.uid}')" class="p-2 rounded cursor-pointer ${isSel ? 'bg-slate-900 border-cyan-500' : (isExclMatch ? 'bg-amber-950/40 border-amber-500/60' : 'bg-slate-800 border-slate-700')} border text-xs">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 min-w-0">
            ${ico ? `<span class="rs-stone-ico-wrap"><img src="${ico}" class="${rsGetStoneFrameClass(st)}" style="width:20px;height:20px;object-fit:contain;flex-shrink:0;" alt="">${rsSlotBadgeHtml(st, 'is-mini')}</span>` : ''}
            <span style="color:${qm.color};font-weight:bold;">${_rsTierBadgeHtml(meta.tier, false)} ${isExclMatch ? '✦' : '💎'} ${meta.stoneName} (${rsEffectivePowerPct(st)}%・${qm.label}) ${rsFormatTagBadgesHtml(st)}${meta.exclusiveTargets ? (isExclMatch ? ' [⭐專屬契合]' : ' [專屬]') : ''}</span>
          </div>
          ${actBtn}
        </div>
        ${_rsRenderDiffSummaryHtml(diffRows, true)}
      </div>`;
    }).join('') + blockedRowsHtml + `</div>`
    : `<div class="text-xs text-slate-400 p-2 rounded bg-slate-950">目前背包沒有符合篩選與裝備條件的遺物石。</div>`;

  let socketToolbarHtml = _rsRenderFilterToolbar({ hideSlotBtns: true });

  return `${lastDiffHtml}
    ${viewSwitcherHtml}
    ${_rsRuleGuardBannerHtml()}
    ${hostBtns}
    <div class="p-3 rounded-lg bg-slate-900 border border-slate-700">
      ${offhandBannerHtml}
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div class="font-bold text-sm text-amber-300">⚔️ [已穿戴] ${typeof getItemFullName === 'function' ? getItemFullName(e) : hostDef.n}（孔位 ${cur.length}/${mx} ${_rsHostDotsHtml(e)}）</div>
        <div class="text-[11px] text-slate-400">${isFull ? `⚠️ 孔位已滿：目前瞄準 <b class="text-amber-300">孔位 ${targetReplaceIdx + 1}</b>（覆蓋會銷毀舊石，想保留請按「安全拆石」）` : '💡 尚有空孔，點選下方石頭預覽後按「鑲嵌」'}</div>
      </div>
      <div class="flex flex-col gap-1.5">${slotsHtml}</div>
      ${rwSection}
      ${previewBoxHtml}
      ${overwriteConfirmHtml}
      <div class="mt-3">${socketToolbarHtml}</div>
      <div class="text-xs font-bold text-slate-300 mt-2 mb-1">背包中同部位遺物石（可鑲嵌 ${compatSorted.length} 顆${blockedSlotStones.length ? ` ｜ 已阻擋 ${blockedSlotStones.length} 顆` : ''}｜點列預覽上方詳細增減）：</div>
      ${bagListHtml}
    </div>`;
}

// 工作區 ②：遺物石洗練（效能洗練 10%~50% ＋ 保底機制，共用背包同款多階篩選＋方格網格）
function _rsRenderArtisanForgeWorkspace(qLower, shards) {
  let allStones = _rsCollectAllArtisanStones();
  let poolStones = _rsForgeIncludeEquipped ? allStones : allStones.filter(x => x.where === 'inv');
  let rawPoolItems = poolStones.map(x => x.st);
  let rCounts = (typeof _rsCountRelicStones === 'function')
    ? _rsCountRelicStones(rawPoolItems, _rsOrimTier, _rsOrimSlot, _rsOrimPart, _rsOrimExcl)
    : { all: 0, tiers: {}, slots: { all: 0, wpn: 0, arm: 0, acc: 0 }, parts: {}, excl: 0 };
  let tiers = (typeof INV_RELIC_TIERS !== 'undefined') ? INV_RELIC_TIERS : [{ key: 'all', short: '全' }, { key: '4', short: 'T4' }, { key: '3', short: 'T3' }, { key: '2', short: 'T2' }, { key: '1', short: 'T1' }];
  let slots = (typeof INV_RELIC_SLOTS !== 'undefined') ? INV_RELIC_SLOTS : [{ key: 'all', short: '全' }, { key: 'wpn', short: '武' }, { key: 'arm', short: '防' }, { key: 'acc', short: '飾' }];
  let subDefs = (typeof INV_RELIC_SUB_SLOTS !== 'undefined' && _rsOrimSlot !== 'all' && INV_RELIC_SUB_SLOTS[_rsOrimSlot]) ? INV_RELIC_SUB_SLOTS[_rsOrimSlot] : [];

  let filtered = poolStones.filter(x => {
    let st = x.st, m = RELIC_STONE_META[st.id];
    if (!m) return false;
    if (typeof _rsMatchRelicStoneMeta === 'function') {
      if (!_rsMatchRelicStoneMeta(st.id, _rsOrimTier, _rsOrimSlot, _rsOrimPart, _rsOrimExcl)) return false;
    } else {
      if (_rsOrimTier !== 'all' && String(m.tier || 1) !== _rsOrimTier) return false;
      if (_rsOrimSlot !== 'all' && (m.origType || '') !== _rsOrimSlot) return false;
      if (_rsOrimPart !== 'all' && (m.origSlot || '') !== _rsOrimPart) return false;
      if (_rsOrimExcl && !(Array.isArray(m.exclusiveTargets) && m.exclusiveTargets.length)) return false;
    }
    if (qLower) {
      let hay = `${m.stoneName || ''} ${m.desc || ''} ${m.origSlot || ''}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });
  filtered = _rsSortStoneList(filtered, _rsArtSort);

  let activeUid = _rsSelRefineUid || _rsSelForgeUid;
  if (!activeUid || !filtered.some(x => x.st.uid === activeUid)) {
    activeUid = filtered[0] ? filtered[0].st.uid : null;
  }
  _rsSelForgeUid = activeUid;
  if (activeUid) _rsSelRefineUid = activeUid;

  let selEntry = filtered.find(x => x.st.uid === activeUid) || null;
  let gold = Number(player.gold) || 0;

  let tierRow = tiers.map(t => {
    let cnt = t.key === 'all' ? rCounts.all : (rCounts.tiers[t.key] || 0);
    return `<button type="button" class="orim-pill${_rsOrimTier === t.key ? ' is-active' : ''}${cnt === 0 && t.key !== 'all' ? ' is-zero' : ''}" onclick="window._rsOrimSetTier('${t.key}')">${t.short}${cnt > 0 && t.key !== 'all' ? `<span class="orim-cnt">${cnt}</span>` : ''}</button>`;
  }).join('');
  let slotRow = slots.map(s => {
    let cnt = s.key === 'all' ? rCounts.slots.all : (rCounts.slots[s.key] || 0);
    return `<button type="button" class="orim-pill${_rsOrimSlot === s.key ? ' is-active' : ''}${cnt === 0 && s.key !== 'all' ? ' is-zero' : ''}" onclick="window._rsOrimSetSlot('${s.key}')">${s.short}${cnt > 0 && s.key !== 'all' ? `<span class="orim-cnt">${cnt}</span>` : ''}</button>`;
  }).join('');
  let exclBtn = `<button type="button" class="orim-pill is-excl${_rsOrimExcl ? ' is-active' : ''}${rCounts.excl === 0 ? ' is-zero' : ''}" onclick="window._rsOrimToggleExcl()">★專${rCounts.excl > 0 ? `<span class="orim-cnt">${rCounts.excl}</span>` : ''}</button>`;
  let partRow = subDefs.length
    ? `<div class="orim-filter-row is-sub">${subDefs.map(p => {
        let cnt = p.key === 'all' ? (rCounts.slots[_rsOrimSlot] || 0) : (rCounts.parts[p.key] || 0);
        return `<button type="button" class="orim-pill is-sub${_rsOrimPart === p.key ? ' is-active' : ''}${cnt === 0 && p.key !== 'all' ? ' is-zero' : ''}" onclick="window._rsOrimSetPart('${p.key}')">${p.short}${cnt > 0 && p.key !== 'all' ? `<span class="orim-cnt">${cnt}</span>` : ''}</button>`;
      }).join('')}</div>`
    : '';

  let gridHtml = filtered.length
    ? `<div class="orim-stone-grid">` + filtered.slice(0, 160).map(x => {
      let st = x.st, m = RELIC_STONE_META[st.id];
      let act = st.uid === activeUid;
      let eff = rsEffectivePowerPct(st);
      let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
      let ico = _rsGetStoneIconUrl(st.id);
      let cnt = Math.max(1, Math.floor(Number(st.cnt) || 1));
      let sUidEnc = _rsEscHtml(String(st.uid || ''));
      let pillHtml = x.where === 'eq'
        ? `<span class="orim-st-pill is-eq">已裝</span>`
        : `<span class="orim-st-pill">${_rsOrimPartShort(m)}</span>`;
      let brText = (st.relicStar || 0) > 0 ? `★${st.relicStar}` : (cnt > 1 ? `×${cnt}` : '');
      return `<button type="button" onclick="window._rsForgeSelectStone('${sUidEnc}')" class="orim-st-tile${act ? ' is-selected' : ''}" style="--orim-q:${qm.color};" title="${_rsEscHtml(`[T${m.tier || 1}] ${m.stoneName} (${eff}%) ${x.tag}`)}">
        ${pillHtml}
        <span class="orim-st-pct" style="color:${qm.color};">${eff}%</span>
        ${ico ? `<img src="${ico}" class="orim-st-ico" onerror="this.style.display='none';" alt="">` : ''}
        <span class="orim-st-bot">T${m.tier || 1}${st.lock ? '🔒' : ''}</span>
        ${brText ? `<span class="orim-st-cnt">${brText}</span>` : ''}
        <span class="orim-st-qbar"></span>
      </button>`;
    }).join('') + `</div>`
    : `<div class="orim-empty">沒有符合篩選條件的遺物石。</div>`;

  let rightPanelHtml = '';
  if (!selEntry) {
    rightPanelHtml = `<div class="p-4 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300">
      <div class="font-bold text-sm text-amber-300 mb-1">尚未選擇或持有任何遺物石</div>
      <div>前往冒險地圖擊殺怪物即可掉落遺物石，或先到 <button onclick="window._rsSwitchArtisanTab('dismantle')" class="btn px-2 py-0.5 text-[11px] bg-cyan-800 text-white">♻️ ① 碎片與分解</button> 準備洗練資源。</div>
    </div>`;
  } else {
    let st = selEntry.st;
    let meta = RELIC_STONE_META[st.id];
    let curP = st.relicPowerPct || 10;
    let effP = rsEffectivePowerPct(st);
    let qm = rsQualityMeta(curP, st.relicStar || 0);
    let ico = _rsGetStoneIconUrl(st.id);

    let cRoll = rsRefineCostForStone(st, 'reroll');
    let refCnt = st.relicRefines || 0;
    let toPity10 = 10 - (refCnt % 10);
    let toPity25 = 25 - (refCnt % 25);
    let progW = Math.max(0, Math.min(100, Math.round(((curP - 10) / 40) * 100)));
    let canPayRoll = curP < 50 && shards >= cRoll.shards && gold >= cRoll.gold;

    const reasonHint = (cost) => {
      if (curP >= 50) return `<div class="text-[11px] text-emerald-300 mt-1">✅ 已達 50% 滿值（無須再洗練）</div>`;
      let miss = [];
      if (shards < cost.shards) miss.push(`缺 ${cost.shards - shards} 遺物碎片`);
      if (gold < cost.gold) miss.push(`缺 ${(cost.gold - gold).toLocaleString()} 金幣`);
      return miss.length ? `<div class="rs-reason-hint">❌ ${miss.join('、')}</div>` : '';
    };

    let pendingHtml = '';
    if (st._pendingRefinePct != null) {
      pendingHtml = `<div class="p-3 rounded-lg bg-amber-950 border-2 border-amber-400 my-2">
        <div class="text-sm font-bold text-amber-200">🎲 重骰結果出爐！${st._pendingPityMsg || ''}</div>
        <div class="text-base my-1">原效能 <b class="text-slate-200">${curP}%</b> ➔ 新效能 <b class="${st._pendingRefinePct > curP ? 'text-emerald-300' : 'text-red-300'}">${st._pendingRefinePct}%</b></div>
        <div class="flex gap-2 mt-2">
          <button onclick="window._rsConfirmRefine('${st.uid}', true)" class="btn px-3 py-1.5 text-xs bg-emerald-700 hover:bg-emerald-600 text-white font-bold">✅ 套用新效能 (${st._pendingRefinePct}%)</button>
          <button onclick="window._rsConfirmRefine('${st.uid}', false)" class="btn px-3 py-1.5 text-xs bg-slate-700 hover:bg-slate-600 text-slate-200">↩ 保留原數值 (${curP}%)</button>
        </div>
      </div>`;
    }

    let maxDoneBanner = curP >= 50 ? `<div class="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500 text-xs flex flex-wrap items-center justify-between gap-2 mt-2">
      <span class="text-emerald-200">✓ <b>基礎效能已滿（50%${(st.relicStar || 0) > 0 ? ` + 突破 → ${effP}%` : ''}）</b>，可赴亞丁城突破至 70% 或直接鑲嵌。</span>
      <button onclick="window._rsSwitchArtisanTab('socket')" class="btn px-3 py-1.5 text-xs bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold">前往鑲嵌 ➔</button>
    </div>` : '';

    let subAffixCardHtml = '';
    if (rsIsT12SubEligible(st)) {
      let curSub = rsComputeSubAffixBonus(st);
      let cSub = rsSubAffixRerollCost(st);
      let hasPendingSub = Array.isArray(st._pendingSubChoices) && st._pendingSubChoices.length > 0;
      let canPaySub = !!curSub && !hasPendingSub && shards >= cSub.shards && gold >= cSub.gold;
      let subMiss = [];
      if (shards < cSub.shards) subMiss.push(`缺 ${cSub.shards - shards} 遺物碎片`);
      if (gold < cSub.gold) subMiss.push(`缺 ${(cSub.gold - gold).toLocaleString()} 金幣`);
      let subPendingHtml = '';
      if (hasPendingSub) {
        let choiceBtns = st._pendingSubChoices.map(ck => {
          let preview = rsComputeSubAffixBonus(st, 1, ck);
          if (!preview) return '';
          let capTxt = preview.def.cap > 0 ? ` · 上限+${preview.def.cap}${preview.def.unit}` : '';
          return `<button onclick="window._rsConfirmSubAffix('${st.uid}','${ck}')" class="btn px-2.5 py-2 text-left text-xs bg-emerald-900/80 hover:bg-emerald-700 border border-emerald-400 text-emerald-100 rounded">
            <div class="font-bold">🍀 ${preview.def.name} <span class="text-[10px] text-emerald-300">[${preview.def.cat}]</span></div>
            <div class="text-[11px] text-amber-200 mt-0.5">${preview.def.label} +${preview.val}${preview.def.unit}<span class="text-[10px] text-slate-300">${capTxt}</span></div>
          </button>`;
        }).join('');
        subPendingHtml = `<div class="p-2.5 rounded-lg bg-emerald-950/90 border-2 border-emerald-400 my-2">
          <div class="text-xs font-bold text-emerald-200">🍀 農圖機能 3 選 1 出爐！（點擊選擇套用，或保留原機能）</div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">${choiceBtns}</div>
          <div class="mt-2">
            <button onclick="window._rsConfirmSubAffix('${st.uid}','')" class="btn px-3 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-200">↩ 保留原機能（${curSub ? curSub.text : '原詞綴'}）</button>
          </div>
        </div>`;
      }
      let subActionHtml = curSub
        ? `<div>
            <button onclick="window._rsDoRollSubAffix('${st.uid}')" ${!canPaySub ? 'disabled' : ''} class="btn w-full px-3 py-1.5 text-xs bg-emerald-700 hover:bg-emerald-600 text-white font-bold">🍀 重洗機能・3 選 1（${cSub.shards} 片 + ${cSub.gold.toLocaleString()} 金）</button>
            ${(!hasPendingSub && subMiss.length) ? `<div class="rs-reason-hint">❌ ${subMiss.join('、')}</div>` : ''}
          </div>`
        : `<div class="text-[11px] text-emerald-300">💡 尚未啟靈：前往「裝備鑲嵌」將此石裝上裝備即可免費自動啟靈，啟靈後可於此 3 選 1 重洗！</div>`;
      subAffixCardHtml = `<div class="mt-2">
        <div class="rs-strategy-card" style="border-color:rgba(52,211,153,.45);">
          <div>
            <div class="text-xs font-bold text-emerald-300">🍀 T${meta.tier} 專屬農圖機能（13 種精選・隨效能 % 同步放大）</div>
            <div class="text-[11px] text-slate-300 mt-1">目前機能：${curSub ? `<b class="text-emerald-200">${curSub.text}</b>` : '<span class="text-slate-400">尚未啟靈（鑲嵌時自動免費啟靈）</span>'}</div>
            <div class="text-[11px] text-slate-400 mt-0.5">重洗採 3 選 1 且可保留原機能，絕不影響基礎效能 % 與突破星級。</div>
          </div>
          ${subPendingHtml}
          ${subActionHtml}
        </div>
      </div>`;
    }

    let stageBodyHtml = curP >= 50
      ? `${pendingHtml}${maxDoneBanner}`
      : `<div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
        <div class="flex justify-between text-[11px] text-slate-300 mb-1">
          <span>效能 <b>${curP}% / 50%</b></span>
          <span>已重骰 <b>${refCnt}</b> 次</span>
        </div>
        <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
          <div class="h-full bg-amber-400" style="width:${progW}%"></div>
        </div>
        <div class="text-[11px] text-slate-400 mt-1">保底：再骰 <b class="text-cyan-300">${toPity10}</b> 次 ≥35% ｜ 再骰 <b class="text-amber-300">${toPity25}</b> 次 ≥45%</div>
      </div>
      ${pendingHtml}
      <div class="mt-2">
        <div class="rs-strategy-card">
          <div>
            <div class="text-xs font-bold text-amber-200">🎲 效能重骰（10%～50%）</div>
            <div class="text-[11px] text-slate-400 mt-0.5">出爐後可自由「套用」或「保留原值」。</div>
          </div>
          <div>
            <button onclick="window._rsDoRollRefine('${st.uid}')" ${!canPayRoll ? 'disabled' : ''} class="btn w-full px-3 py-2 text-xs bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold">洗練（${cRoll.shards} 片 + ${cRoll.gold.toLocaleString()} 金）</button>
            ${reasonHint(cRoll)}
          </div>
        </div>
      </div>
      ${subAffixCardHtml}`;

    rightPanelHtml = `<div class="flex flex-col gap-2">
      <div class="p-3 rounded-lg bg-slate-900 border border-slate-700">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div class="flex items-center gap-2 min-w-0">
            ${ico ? `<span class="rs-stone-ico-wrap"><img src="${ico}" class="rs-stone-ico ${rsGetStoneFrameClass(st)}" alt="">${rsSlotBadgeHtml(st, 'is-mini')}</span>` : ''}
            <div>
              <div class="text-sm font-bold flex flex-wrap items-center gap-1.5" style="color:${qm.color}">${_rsTierBadgeHtml(meta.tier, true)}<span>${meta.stoneName} (${effP}%・${qm.label})</span> <span class="text-xs font-normal text-slate-400">${selEntry.tag}</span></div>
              <div class="mt-0.5">${rsFormatTagBadgesHtml(st)}</div>
            </div>
          </div>
          <div class="flex gap-1.5 shrink-0">
            <button onclick="window._rsToggleStoneLock('${st.uid}')" class="btn px-2.5 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200">${st.lock ? '🔓 解除上鎖' : '🔒 上鎖保護'}</button>
            ${selEntry.where === 'inv' ? `<button onclick="window._rsSwitchArtisanTab('socket')" class="btn px-2.5 py-1 text-[11px] bg-cyan-800 hover:bg-cyan-700 text-white">💎 去鑲嵌</button>` : ''}
          </div>
        </div>
        <details class="mt-1.5 text-xs">
          <summary class="cursor-pointer text-cyan-300 font-bold select-none">📋 查看目前石頭完整屬性明細</summary>
          ${rsBuildStoneDescHTML(st)}
        </details>
      </div>
      <div class="p-3 rounded-lg bg-slate-900 border border-slate-700">${stageBodyHtml}</div>
    </div>`;
  }

  if (_rsIsMobileUi() && _rsForgeSheetOpen && typeof document !== 'undefined') {
    let sheet = document.getElementById('orim-detail-sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'orim-detail-sheet';
      sheet.onclick = (ev) => { if (ev.target === sheet) _rsCloseOrimSheet(); };
      document.body.appendChild(sheet);
    }
    sheet.innerHTML = `<div class="orim-sheet-card"><div class="orim-detail-body">${rightPanelHtml}</div><div class="orim-detail-actions"><button type="button" class="btn orim-act-btn is-ghost" onclick="window._rsOrimCloseSheet()">關閉</button></div></div>`;
  } else {
    _rsCloseOrimSheet();
  }

  return `<div class="orim-forge-layout">
    <section class="orim-col orim-col-pool">
      <div class="orim-toolbar">
        <div class="orim-filter-row">${tierRow}<span class="orim-sep">|</span>${slotRow}${exclBtn}</div>
        ${partRow}
        <div class="orim-filter-row">
          <input id="rs-art-search" type="search" class="orim-search" value="${_rsEscHtml(_rsArtSearch)}" placeholder="搜尋石名／能力..." oninput="if(!event.isComposing)window._rsSetArtSearch(this.value)" oncompositionend="window._rsSetArtSearch(this.value)">
          <select class="orim-sort" onchange="window._rsSetArtSort(this.value)">
            <option value="tier_desc"${_rsArtSort === 'tier_desc' ? ' selected' : ''}>階級↓</option>
            <option value="pct_desc"${_rsArtSort === 'pct_desc' ? ' selected' : ''}>效能%↓</option>
            <option value="star_desc"${_rsArtSort === 'star_desc' ? ' selected' : ''}>星級↓</option>
          </select>
          <label class="orim-pill" style="cursor:pointer;"><input type="checkbox" ${_rsForgeIncludeEquipped ? 'checked' : ''} onchange="window._rsForgeToggleEquipped(this.checked)"><span>含已鑲嵌</span></label>
        </div>
      </div>
      <div class="text-[11px] text-slate-400 flex-shrink-0">符合 ${filtered.length} / 總計 ${poolStones.length} 顆${filtered.length > 160 ? '（顯示前 160）' : ''}</div>
      <div id="rs-inv-list-scroll" class="orim-pool-scroll">${gridHtml}</div>
    </section>
    <aside class="orim-col orim-col-detail"><div class="orim-detail-body">${_rsIsMobileUi() ? '' : rightPanelHtml}</div></aside>
  </div>`;
}

let _rsNamedSearchQuery = '';
let _rsNamedSearchTimer = null;
let _rsNamedComposing = false;
let _rsPendingNamedAdd = null; // { stoneId, reasons }
let _rsNamedPreviewOpen = false;

function _rsRenderNamedSearchResultsHtml(q) {
  let kw = String(q || '').trim().toLowerCase();
  if (!kw) return '';
  let matches = [];
  for (const id of RELIC_STONE_IDS) {
    let m = RELIC_STONE_META[id];
    if (!m) continue;
    let hay = `${m.stoneName} ${m.origName || ''} ${m.slotLabel || ''} T${m.tier || 1}`.toLowerCase();
    if (hay.includes(kw)) matches.push({ id, meta: m });
  }
  if (!matches.length) return `<div style="font-size:11.5px;color:#94a3b8;padding:6px 8px;">找不到名稱含「${_rsEscHtml(q)}」的遺物石。</div>`;
  let capped = matches.slice(0, 30);
  let rows = capped.map(({ id, meta }) => {
    let listed = rsIsNamedAutoDismantle(id);
    let ico = _rsGetStoneIconUrl(id);
    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-bottom:1px solid rgba(51,65,85,0.55);font-size:12px;">
      <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
        ${ico ? `<img src="${ico}" style="width:20px;height:20px;object-fit:contain;flex-shrink:0;" alt="">` : ''}
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${_rsTierBadgeHtml(meta.tier, false)} <b style="color:#e2e8f0;">${_rsEscHtml(meta.stoneName)}</b> <span style="color:#94a3b8;font-size:11px;">[${_rsEscHtml(meta.slotLabel || '')}]</span></span>
      </div>
      ${listed
        ? `<button type="button" onclick="window._rsNamedRemove('${id}')" class="btn px-2 py-1 text-[11px] bg-slate-700 hover:bg-slate-600 text-slate-200 shrink-0" style="min-height:36px;">移出名單</button>`
        : `<button type="button" onclick="window._rsNamedRequestAdd('${id}')" class="btn px-2.5 py-1 text-[11px] bg-rose-800 hover:bg-rose-700 text-rose-100 font-bold shrink-0" style="min-height:36px;">＋ 加入粉碎</button>`}
    </div>`;
  }).join('');
  let moreNote = matches.length > 30 ? `<div style="font-size:11px;color:#fbbf24;padding:5px 8px;text-align:center;">命中 ${matches.length} 種，僅顯示前 30 筆，請輸入更精確關鍵字縮小範圍</div>` : '';
  return `<div style="margin-top:6px;max-height:220px;overflow-y:auto;border:1px solid rgba(244,63,94,0.45);border-radius:7px;background:#020617;">${rows}${moreNote}</div>`;
}

window._rsOnNamedSearchInput = el => {
  if (_rsNamedComposing) return;
  _rsNamedSearchQuery = el ? el.value : '';
  if (_rsNamedSearchTimer) clearTimeout(_rsNamedSearchTimer);
  _rsNamedSearchTimer = setTimeout(() => {
    let box = document.getElementById('rs-named-search-results');
    if (box) box.innerHTML = _rsRenderNamedSearchResultsHtml(_rsNamedSearchQuery);
  }, 150);
};
window._rsOnNamedCompStart = () => { _rsNamedComposing = true; };
window._rsOnNamedCompEnd = el => { _rsNamedComposing = false; window._rsOnNamedSearchInput(el); };

window._rsNamedRequestAdd = stoneId => {
  let meta = RELIC_STONE_META[stoneId];
  let chk = rsDoesNameNeedRarePrompt(stoneId);
  if (chk.needed) {
    _rsPendingNamedAdd = { stoneId, reasons: chk.reasons };
    renderRelicArtisanUI();
    return;
  }
  rsAddNamedAutoDismantle(stoneId, false);
  _rsPendingNamedAdd = null;
  _rsArtBanner = { tone: 'ok', title: `🗑️ 已加入固定粉碎名單：【${meta ? meta.stoneName : stoneId}】（不論品質每 1 分鐘自動粉碎，亦可按「一鍵立即粉碎」）` };
  renderRelicArtisanUI();
};

window._rsNamedConfirmAdd = (stoneId, rareOk) => {
  let meta = RELIC_STONE_META[stoneId];
  rsAddNamedAutoDismantle(stoneId, !!rareOk);
  _rsPendingNamedAdd = null;
  _rsArtBanner = {
    tone: rareOk ? 'warn' : 'ok',
    title: `🗑️ 已加入固定粉碎名單：【${meta ? meta.stoneName : stoneId}】`,
    detail: rareOk ? '⚠️ 已授權：連同稀有 T 階／圖鑑首顆也會粉碎（手動上鎖／已養成／方案引用仍保護）' : '🛡️ 預設模式：仍保留受 T 階與圖鑑首顆保護之個體'
  };
  renderRelicArtisanUI();
};

window._rsNamedCancelAdd = () => { _rsPendingNamedAdd = null; renderRelicArtisanUI(); };

window._rsNamedRemove = stoneId => {
  let meta = RELIC_STONE_META[stoneId];
  rsRemoveNamedAutoDismantle(stoneId);
  if (_rsPendingNamedAdd && _rsPendingNamedAdd.stoneId === stoneId) _rsPendingNamedAdd = null;
  _rsArtBanner = { tone: 'ok', title: `↩ 已將【${meta ? meta.stoneName : stoneId}】移出指定固定粉碎名單` };
  renderRelicArtisanUI();
};

window._rsNamedToggleRare = stoneId => {
  let cur = rsIsNamedRareOk(stoneId);
  rsAddNamedAutoDismantle(stoneId, !cur);
  let meta = RELIC_STONE_META[stoneId];
  _rsArtBanner = {
    tone: !cur ? 'warn' : 'ok',
    title: !cur ? `⚠️ 【${meta ? meta.stoneName : stoneId}】已改為「連稀有／首顆也粉碎」` : `🛡️ 【${meta ? meta.stoneName : stoneId}】已恢復「保留稀有／首顆」`
  };
  renderRelicArtisanUI();
};

window._rsToggleNamedPreview = open => {
  _rsNamedPreviewOpen = !!open;
  renderRelicArtisanUI();
};

window._rsDoExecuteNamedDismantle = () => {
  _rsNamedPreviewOpen = false;
  let r = rsExecuteNamedDismantleNow();
  if (r.ok) _rsArtBanner = { tone: 'ok', title: `♻️ 指定粉碎完成：共粉碎 ${r.count} 顆遺物石 ➔ 獲得遺物碎片 ×${r.shards}！` };
  else _rsArtBanner = { tone: 'warn', title: r.reason || '目前名單內沒有可立即粉碎的未保護遺物石' };
  renderRelicArtisanUI();
};

// 工作區 ③：遺物石分解（分解多餘石頭 ＋ 指定名稱固定自動粉碎）
let _rsDismSelUids = new Set();
let _rsDismSubTab = 'grid'; // 'grid' | 'rules'
let _rsDismClickMode = 'select'; // 'select' | 'view'
let _rsPresetSelIdx = 0;
let _rsDismLastFilteredUids = [];

window._rsDismSetSubTab = t => { _rsDismSubTab = (t === 'rules') ? 'rules' : 'grid'; renderRelicArtisanUI(); };
window._rsDismSetClickMode = m => { _rsDismClickMode = (m === 'view') ? 'view' : 'select'; renderRelicArtisanUI(); };
window._rsDismTileClick = uid => {
  let k = String(uid || '');
  if (_rsDismClickMode === 'view') {
    if (typeof rsOpenStoneQuickModal === 'function') rsOpenStoneQuickModal(k);
    return;
  }
  window._rsDismToggleSelect(k);
};
window._rsDismToggleSelect = uid => {
  let k = String(uid || '');
  let s = rsFindStoneByUid(k);
  if (!s || s.where !== 'inv' || s.stone.lock || rsIsUidInSavedPresets(k)) return;
  if (_rsDismSelUids.has(k)) _rsDismSelUids.delete(k);
  else _rsDismSelUids.add(k);
  renderRelicArtisanUI();
};
window._rsDismSelectAllFiltered = () => {
  let skippedHi = 0;
  _rsDismLastFilteredUids.forEach(k => {
    let s = rsFindStoneByUid(String(k));
    let st = s && s.stone;
    let m = st && RELIC_STONE_META[st.id];
    if (st && m && ((m.tier || 1) >= 3 || (st.relicStar || 0) > 0 || (Array.isArray(m.exclusiveTargets) && m.exclusiveTargets.length))) {
      skippedHi++;
      return;
    }
    _rsDismSelUids.add(String(k));
  });
  if (skippedHi > 0) {
    _rsArtBanner = { tone: 'warn', title: `已自動略過 ${skippedHi} 顆 T3+／★／專屬遺物石（如需分解請手動點選）。` };
  }
  renderRelicArtisanUI();
};
window._rsDismClearSelection = () => {
  _rsDismSelUids.clear();
  renderRelicArtisanUI();
};
window._rsDismDoBatchSelected = () => {
  if (!_rsDismSelUids.size) return;
  let hiCnt = 0, hiPctCnt = 0, totCnt = 0;
  _rsDismSelUids.forEach(k => {
    let s = rsFindStoneByUid(String(k));
    let st = s && s.stone;
    if (!st || st.lock || rsIsUidInSavedPresets(k)) return;
    let m = RELIC_STONE_META[st.id];
    let c = Math.max(1, Math.floor(Number(st.cnt) || 1));
    totCnt += c;
    if ((m && ((m.tier || 1) >= 3 || (Array.isArray(m.exclusiveTargets) && m.exclusiveTargets.length))) || (st.relicStar || 0) > 0) hiCnt += c;
    else if (rsEffectivePowerPct(st) >= 45) hiPctCnt += c;
  });
  if ((hiCnt > 0 || hiPctCnt > 0) && typeof confirm === 'function') {
    let warn = [];
    if (hiCnt > 0) warn.push(`T3+／★洗練／專屬石 ${hiCnt} 顆`);
    if (hiPctCnt > 0) warn.push(`≥45% 高效能石 ${hiPctCnt} 顆`);
    if (!confirm(`⚠️ 確定要批次分解這 ${totCnt} 顆遺物石嗎？\n內含高價值項目：${warn.join('、')}\n分解後將永久轉換為遺物碎片，無法復原！`)) return;
  }
  let r = rsBatchDismantleSelected(Array.from(_rsDismSelUids));
  if (r.ok) {
    _rsDismSelUids.clear();
    _rsArtBanner = { tone: 'ok', title: `♻️ 批次分解完成：拆解 ${r.count} 顆，獲得遺物碎片 ×${r.shards}！` };
  } else {
    _rsArtBanner = { tone: 'err', title: `❌ 批次分解失敗：${r.reason}` };
  }
  renderRelicArtisanUI();
};
window._rsDismBatchLockSelected = () => {
  let n = 0;
  _rsDismSelUids.forEach(k => {
    let s = rsFindStoneByUid(k);
    if (s && s.stone && !s.stone.lock) { s.stone.lock = true; delete s.stone._rsPresetAutoLock; n++; }
  });
  _rsDismSelUids.clear();
  if (n > 0) {
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof saveGame === 'function') saveGame();
    _rsArtBanner = { tone: 'ok', title: `🔒 已批次上鎖 ${n} 顆遺物石。` };
  }
  renderRelicArtisanUI();
};
window._rsDismBatchNamedSelected = () => {
  let seen = new Set();
  let names = [];
  _rsDismSelUids.forEach(k => {
    let s = rsFindStoneByUid(k);
    if (s && s.stone && !seen.has(s.stone.id)) {
      seen.add(s.stone.id);
      let m = RELIC_STONE_META[s.stone.id];
      names.push(m ? m.stoneName : s.stone.id);
    }
  });
  if (!names.length) return;
  if (typeof confirm === 'function') {
    let preview = names.slice(0, 8).join('、') + (names.length > 8 ? `…（共 ${names.length} 種）` : '');
    if (!confirm(`確定要將以下 ${names.length} 種遺物石加入「固定自動粉碎名單」嗎？\n${preview}\n\n加入後每 1 分鐘將自動粉碎未上鎖的同名石頭（預設保護稀有）。`)) return;
  }
  let added = 0;
  seen.forEach(id => { rsAddNamedAutoDismantle(id, false); added++; });
  _rsDismSelUids.clear();
  if (added > 0) {
    _rsArtBanner = { tone: 'ok', title: `🗑️ 已將 ${added} 種遺物石加入固定自動粉碎名單（預設護稀有）。` };
  }
  renderRelicArtisanUI();
};
window._rsPresetSelect = idx => {
  _rsPresetSelIdx = Math.max(0, Math.min(2, parseInt(idx, 10) || 0));
  renderRelicArtisanUI();
};

function _rsRenderArtisanShardsWorkspace(qLower, autoTh) {
  let norm = rsNormalizeDismantleList(player);
  let namedIds = norm.ids;
  let namedPrev = rsPreviewNamedDismantle(player);

  let rarePromptHtml = '';
  if (_rsPendingNamedAdd && _rsPendingNamedAdd.stoneId) {
    let pm = RELIC_STONE_META[_rsPendingNamedAdd.stoneId];
    let pName = pm ? pm.stoneName : _rsPendingNamedAdd.stoneId;
    rarePromptHtml = `<div style="margin-top:8px;padding:10px;border-radius:8px;border:1.5px solid #f59e0b;background:linear-gradient(180deg,rgba(120,53,15,0.42),rgba(15,23,42,0.96));font-size:12px;line-height:1.5;">
      <div style="font-weight:800;color:#fcd34d;">⚠️ 【${_rsEscHtml(pName)}】受高階／圖鑑首顆保護</div>
      <div style="color:#e2e8f0;margin:4px 0 8px;">偵測原因：${_rsEscHtml((_rsPendingNamedAdd.reasons || []).join('、'))}。請選擇加入方式：</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <button type="button" onclick="window._rsNamedConfirmAdd('${_rsPendingNamedAdd.stoneId}',false)" class="btn px-2.5 py-1.5 text-xs bg-emerald-800 hover:bg-emerald-700 text-emerald-100 font-bold" style="min-height:38px;">🛡️ 加入並保留稀有／首顆</button>
        <button type="button" onclick="window._rsNamedConfirmAdd('${_rsPendingNamedAdd.stoneId}',true)" class="btn px-2.5 py-1.5 text-xs bg-rose-800 hover:bg-rose-700 text-rose-100 font-bold" style="min-height:38px;">💥 連稀有也粉碎</button>
        <button type="button" onclick="window._rsNamedCancelAdd()" class="btn px-2.5 py-1.5 text-xs bg-slate-700 text-slate-200" style="min-height:38px;">取消</button>
      </div>
    </div>`;
  }

  let previewConfirmHtml = '';
  if (_rsNamedPreviewOpen) {
    let r = namedPrev.reasons;
    let rParts = [];
    if (r.lock > 0) rParts.push(`上鎖 ${r.lock}`);
    if (r.plan > 0) rParts.push(`方案 ${r.plan}`);
    if (r.invested > 0) rParts.push(`已養成 ${r.invested}`);
    if (r.rare > 0) rParts.push(`高階保護 ${r.rare}`);
    if (r.first > 0) rParts.push(`首顆保護 ${r.first}`);
    previewConfirmHtml = `<div style="margin-top:8px;padding:10px;border-radius:8px;border:1.5px solid #ef4444;background:linear-gradient(180deg,rgba(127,29,29,0.46),rgba(15,23,42,0.96));font-size:12px;line-height:1.55;">
      <div style="font-weight:800;color:#fca5a5;">⚡ 確認一鍵立即粉碎指定名單？</div>
      <div style="color:#f1f5f9;margin:4px 0 8px;">將粉碎 <b style="color:#fde047;">${namedPrev.crushCount}</b> 顆（預計 <b style="color:#67e8f9;">💎 ×${namedPrev.crushShards}</b>）${namedPrev.keptTotal > 0 ? ` ｜ 保護 <b style="color:#86efac;">${namedPrev.keptTotal}</b> 顆（${rParts.join('、')}）` : ''}。</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <button type="button" onclick="window._rsDoExecuteNamedDismantle()" ${namedPrev.crushCount <= 0 ? 'disabled' : ''} class="btn px-3 py-1.5 text-xs bg-red-800 hover:bg-red-700 text-red-100 font-bold" style="min-height:38px;">🔥 確認立即粉碎</button>
        <button type="button" onclick="window._rsToggleNamedPreview(false)" class="btn px-3 py-1.5 text-xs bg-slate-700 text-slate-200" style="min-height:38px;">取消</button>
      </div>
    </div>`;
  }

  let namedRowsHtml = namedIds.length ? namedIds.map(id => {
    let meta = RELIC_STONE_META[id];
    let rareOn = rsIsNamedRareOk(id);
    let stat = namedPrev.byId[id] || { total: 0, crush: 0, kept: 0 };
    let ico = meta ? _rsGetStoneIconUrl(id) : '';
    let label = meta ? `${_rsTierBadgeHtml(meta.tier, false)} <b style="color:#f1f5f9;">${_rsEscHtml(meta.stoneName)}</b>` : `<b style="color:#94a3b8;">未知 (${_rsEscHtml(id)})</b>`;
    return `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px;padding:5px 7px;border-radius:6px;background:rgba(15,23,42,0.86);border:1px solid ${rareOn ? 'rgba(244,63,94,0.6)' : 'rgba(71,85,105,0.75)'};font-size:11.5px;">
      <div style="display:flex;align-items:center;gap:5px;min-width:0;flex:1;">
        ${ico ? `<img src="${ico}" style="width:18px;height:18px;object-fit:contain;flex-shrink:0;" alt="">` : ''}
        <div style="min-width:0;"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${label}</div><div style="font-size:10px;color:#94a3b8;">持有 ${stat.total}${stat.kept > 0 ? `（護 ${stat.kept}）` : ''}</div></div>
      </div>
      <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
        ${meta ? `<button type="button" onclick="window._rsNamedToggleRare('${id}')" class="orim-mini-btn${rareOn ? ' is-replace' : ''}">${rareOn ? '⚠️照拆' : '🛡️護稀有'}</button>` : ''}
        <button type="button" onclick="window._rsNamedRemove('${id}')" class="orim-mini-btn">移除</button>
      </div>
    </div>`;
  }).join('') : `<div class="text-xs text-slate-500 p-1">尚未指定固定粉碎名稱；加入後每 1 分鐘自動掃描粉碎（上鎖／已養成／方案引用仍保護）。</div>`;

  let bagStones = (player.inv || []).filter(i => isRelicStoneItem(i) && RELIC_STONE_META[i.id]);
  let autoOpts = [0, 20, 25, 30, 35, 40, 45].map(v => `<option value="${v}" ${autoTh === v ? 'selected' : ''}>${v === 0 ? '關閉門檻自動分解' : `低於 ${v}% 自動分解`}</option>`).join('');
  let keepTier = rsGetAutoKeepTier();
  let keepFirst = rsGetAutoKeepFirst();
  let keepTierOpts = [[4, '🛡️ 保護 T4 傳說'], [3, '🛡️ 保護 T3+ 稀有/傳說'], [0, '不依 T 階保護']].map(([v, lb]) => `<option value="${v}" ${keepTier === v ? 'selected' : ''}>${lb}</option>`).join('');
  const batchSummary = lim => {
    let list = bagStones.filter(it => !it.lock && !rsIsUidInSavedPresets(it.uid) && (it.relicPowerPct || 10) < lim && !(it.relicStar > 0));
    return { cnt: list.length, total: list.reduce((s, it) => s + rsShardYieldForStone(it) * Math.max(1, Math.floor(Number(it.cnt) || 1)), 0) };
  };
  const batchBtn = (lim) => {
    let st = batchSummary(lim);
    return `<button type="button" onclick="window._rsBatchDismantle(${lim})" ${st.cnt === 0 ? 'disabled' : ''} class="orim-pill" style="border-color:#ef4444;background:rgba(127,29,29,0.65);color:#fecaca;">&lt;${lim}% (${st.cnt}顆|+${st.total}片)</button>`;
  };

  let rulesColHtml = `<div class="orim-dism-rules">
    <div style="padding:8px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid rgba(244,63,94,0.48);font-size:12px;">
      <div style="font-weight:800;color:#fda4af;margin-bottom:5px;">🎯 指定名稱固定自動粉碎（${namedIds.length} 種）</div>
      <input id="rs-named-search" type="text" value="${_rsEscHtml(_rsNamedSearchQuery)}" placeholder="🔍 搜尋全庫 474 種遺物名稱..." oninput="window._rsOnNamedSearchInput(this)" oncompositionstart="window._rsOnNamedCompStart()" oncompositionend="window._rsOnNamedCompEnd(this)" class="orim-search" style="width:100%;margin-bottom:5px;">
      <div id="rs-named-search-results">${_rsRenderNamedSearchResultsHtml(_rsNamedSearchQuery)}</div>
      ${rarePromptHtml}${previewConfirmHtml}
      <div style="display:flex;flex-direction:column;gap:4px;margin-top:6px;max-height:170px;overflow-y:auto;">${namedRowsHtml}</div>
      <button type="button" onclick="window._rsToggleNamedPreview(true)" ${namedPrev.crushCount <= 0 ? 'disabled' : ''} class="btn w-full mt-2 px-2.5 py-1.5 text-xs bg-rose-800 hover:bg-rose-700 text-rose-100 font-bold" style="min-height:36px;">⚡ 一鍵立即粉碎（${namedPrev.crushCount} 顆｜+${namedPrev.crushShards}片）</button>
    </div>
    <div style="padding:8px;border-radius:8px;background:rgba(15,23,42,0.92);border:1px solid #334155;font-size:12px;display:flex;flex-direction:column;gap:6px;">
      <div style="font-weight:800;color:#cbd5e1;">⚙️ 掛機百分比門檻與保護</div>
      <select onchange="window._rsSetAutoDismantle(this.value)" class="orim-sort" style="width:100%;">${autoOpts}</select>
      <select onchange="window._rsSetAutoKeepTier(this.value)" class="orim-sort" style="width:100%;">${keepTierOpts}</select>
      <label class="inline-flex items-center gap-1.5 cursor-pointer text-emerald-300 select-none text-xs"><input type="checkbox" ${keepFirst ? 'checked' : ''} onchange="window._rsToggleAutoKeepFirst(this.checked)"> 📖 保留未收錄圖鑑首顆</label>
      <div style="display:flex;flex-wrap:wrap;gap:4px;">${batchBtn(25)}${batchBtn(35)}${batchBtn(40)}</div>
    </div>
  </div>`;

  // 右欄：背包同款多階篩選＋5 欄（手機 4 欄）多選網格（右上 🔒 / ⓘ 小按鈕）
  let rCounts = (typeof _rsCountRelicStones === 'function')
    ? _rsCountRelicStones(bagStones, _rsOrimTier, _rsOrimSlot, _rsOrimPart, _rsOrimExcl)
    : { all: 0, tiers: {}, slots: { all: 0, wpn: 0, arm: 0, acc: 0 }, parts: {}, excl: 0 };
  let tiers = (typeof INV_RELIC_TIERS !== 'undefined') ? INV_RELIC_TIERS : [{ key: 'all', short: '全' }, { key: '4', short: 'T4' }, { key: '3', short: 'T3' }, { key: '2', short: 'T2' }, { key: '1', short: 'T1' }];
  let slots = (typeof INV_RELIC_SLOTS !== 'undefined') ? INV_RELIC_SLOTS : [{ key: 'all', short: '全' }, { key: 'wpn', short: '武' }, { key: 'arm', short: '防' }, { key: 'acc', short: '飾' }];
  let subDefs = (typeof INV_RELIC_SUB_SLOTS !== 'undefined' && _rsOrimSlot !== 'all' && INV_RELIC_SUB_SLOTS[_rsOrimSlot]) ? INV_RELIC_SUB_SLOTS[_rsOrimSlot] : [];

  let filtered = bagStones.filter(st => {
    let m = RELIC_STONE_META[st.id];
    if (!m) return false;
    if (typeof _rsMatchRelicStoneMeta === 'function') {
      if (!_rsMatchRelicStoneMeta(st.id, _rsOrimTier, _rsOrimSlot, _rsOrimPart, _rsOrimExcl)) return false;
    }
    if (qLower) {
      let hay = `${m.stoneName || ''} ${m.desc || ''} ${m.origSlot || ''}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });
  filtered.sort((a, b) => {
    let pa = rsEffectivePowerPct(a), pb = rsEffectivePowerPct(b);
    let ma = RELIC_STONE_META[a.id] || {}, mb = RELIC_STONE_META[b.id] || {};
    if (_rsArtSort === 'pct_desc') return (pb - pa) || ((mb.tier || 1) - (ma.tier || 1));
    if (_rsArtSort === 'tier_desc') return ((mb.tier || 1) - (ma.tier || 1)) || (pa - pb);
    return (pa - pb) || ((ma.tier || 1) - (mb.tier || 1));
  });

  // P1-1: 清除已不存在、已上鎖或已被方案引用的勾選 uid，防止解鎖後自動恢復勾選
  let liveBagSet = new Set(bagStones.filter(x => !x.lock && !rsIsUidInSavedPresets(x.uid)).map(x => String(x.uid)));
  Array.from(_rsDismSelUids).forEach(k => { if (!liveBagSet.has(k)) _rsDismSelUids.delete(k); });

  // P0-1: 全選可拆僅作用於實際顯示的前 160 筆
  let displayedList = filtered.slice(0, 160);
  let displayedUidSet = new Set(displayedList.map(st => String(st.uid)));
  _rsDismLastFilteredUids = displayedList.filter(st => !st.lock && !rsIsUidInSavedPresets(st.uid)).map(st => String(st.uid));
  let selCount = 0, selShards = 0, hiddenSelCount = 0;
  bagStones.forEach(st => {
    let k = String(st.uid);
    if (_rsDismSelUids.has(k) && !st.lock && !rsIsUidInSavedPresets(st.uid)) {
      let c = Math.max(1, Math.floor(Number(st.cnt) || 1));
      selCount += c;
      selShards += rsShardYieldForStone(st) * c;
      if (!displayedUidSet.has(k)) hiddenSelCount += c;
    }
  });

  let tierRow = tiers.map(t => `<button type="button" class="orim-pill${_rsOrimTier === t.key ? ' is-active' : ''}" onclick="window._rsOrimSetTier('${t.key}')">${t.short}${t.key !== 'all' && rCounts.tiers[t.key] ? `<span class="orim-cnt">${rCounts.tiers[t.key]}</span>` : ''}</button>`).join('');
  let slotRow = slots.map(s => `<button type="button" class="orim-pill${_rsOrimSlot === s.key ? ' is-active' : ''}" onclick="window._rsOrimSetSlot('${s.key}')">${s.short}${s.key !== 'all' && rCounts.slots[s.key] ? `<span class="orim-cnt">${rCounts.slots[s.key]}</span>` : ''}</button>`).join('');
  let exclBtn = `<button type="button" class="orim-pill is-excl${_rsOrimExcl ? ' is-active' : ''}" onclick="window._rsOrimToggleExcl()">★專${rCounts.excl > 0 ? `<span class="orim-cnt">${rCounts.excl}</span>` : ''}</button>`;
  let partRow = subDefs.length ? `<div class="orim-filter-row is-sub">${subDefs.map(p => `<button type="button" class="orim-pill is-sub${_rsOrimPart === p.key ? ' is-active' : ''}" onclick="window._rsOrimSetPart('${p.key}')">${p.short}</button>`).join('')}</div>` : '';

  let gridTiles = displayedList.length ? displayedList.map(st => {
    let m = RELIC_STONE_META[st.id];
    let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
    let eff = rsEffectivePowerPct(st);
    let ico = _rsGetStoneIconUrl(st.id);
    let cnt = Math.max(1, Math.floor(Number(st.cnt) || 1));
    let yieldSh = rsShardYieldForStone(st) * cnt;
    let uidStr = String(st.uid || '');
    let uidEnc = _rsEscHtml(uidStr);
    let inPreset = rsIsUidInSavedPresets(uidStr);
    let isLocked = !!(st.lock || inPreset);
    let isChecked = !isLocked && _rsDismSelUids.has(uidStr);
    let listed = rsIsNamedAutoDismantle(st.id);
    let pShort = _rsOrimPartShort(m);
    return `<div role="button" tabindex="0" class="orim-st-tile orim-dism-tile${isChecked ? ' is-checked' : ''}${isLocked ? ' is-locked-dim' : ''}" style="--orim-q:${qm.color};" data-uid="${uidEnc}" onclick="window._rsDismTileClick(this.dataset.uid)" onkeydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();this.click();}" title="${_rsEscHtml(`[T${m.tier || 1}] ${m.stoneName} (${eff}%)`)}">
      <span class="orim-st-pill">${isChecked ? '✓' : pShort}</span>
      <span class="orim-st-mini-ctrls" onclick="event.stopPropagation()">
        <button type="button" class="orim-tile-ico-btn" data-uid="${uidEnc}" onclick="window._rsToggleStoneLock(this.dataset.uid)" title="${st.lock ? '解鎖' : '上鎖'}">${st.lock ? '🔒' : '🔓'}</button>
        <button type="button" class="orim-tile-ico-btn" data-uid="${uidEnc}" onclick="rsOpenStoneQuickModal(this.dataset.uid)" title="查看詳情">ⓘ</button>
      </span>
      ${ico ? `<img src="${ico}" class="orim-st-ico" onerror="this.style.display='none';" alt="">` : ''}
      <span class="orim-st-bot">T${m.tier || 1}${listed ? '🗑️' : ''}${inPreset ? '📋' : ''}</span>
      <span class="orim-st-cnt" style="color:${qm.color};">+${yieldSh}片</span>
      <span class="orim-dism-pct" style="color:${qm.color};">${eff}%${cnt > 1 ? ` ×${cnt}` : ''}</span>
      <span class="orim-st-qbar"></span>
    </div>`;
  }).join('') : `<div class="orim-empty">背包目前沒有符合條件的未鑲嵌遺物石。</div>`;
  let truncHintHtml = filtered.length > 160 ? `<div class="text-[11px] text-amber-300 flex-shrink-0">僅顯示前 160 顆（共 ${filtered.length} 顆），「全選可拆」僅勾選目前顯示項目。</div>` : '';

  let subTabHtml = `<div class="orim-dism-subtabs">
    <button type="button" class="orim-src-tab${_rsDismSubTab === 'grid' ? ' is-active' : ''}" onclick="window._rsDismSetSubTab('grid')">♻️ 手動網格拆解</button>
    <button type="button" class="orim-src-tab${_rsDismSubTab === 'rules' ? ' is-active' : ''}" onclick="window._rsDismSetSubTab('rules')">🎯 自動粉碎規則</button>
  </div>`;

  return `${subTabHtml}
    <div class="orim-dism-layout" data-subtab="${_rsDismSubTab}">
      <section class="orim-col orim-dism-col-rules">${rulesColHtml}</section>
      <section class="orim-col orim-dism-col-grid">
        <div class="orim-toolbar">
          <div class="orim-filter-row">${tierRow}<span class="orim-sep">|</span>${slotRow}${exclBtn}</div>
          ${partRow}
          <div class="orim-filter-row">
            <input id="rs-art-search" type="search" class="orim-search" value="${_rsEscHtml(_rsArtSearch)}" placeholder="搜尋石名／能力..." oninput="if(!event.isComposing)window._rsSetArtSearch(this.value)" oncompositionend="window._rsSetArtSearch(this.value)">
            <select class="orim-sort" onchange="window._rsSetArtSort(this.value)">
              <option value="pct_asc"${_rsArtSort === 'pct_asc' ? ' selected' : ''}>效能%↑</option>
              <option value="pct_desc"${_rsArtSort === 'pct_desc' ? ' selected' : ''}>效能%↓</option>
              <option value="tier_desc"${_rsArtSort === 'tier_desc' ? ' selected' : ''}>階級↓</option>
            </select>
            <button type="button" class="orim-pill${_rsDismClickMode === 'select' ? ' is-active' : ''}" onclick="window._rsDismSetClickMode('select')" title="點擊格子勾選／取消勾選批次分解">☑ 選擇</button>
            <button type="button" class="orim-pill${_rsDismClickMode === 'view' ? ' is-active' : ''}" onclick="window._rsDismSetClickMode('view')" title="點擊格子直接開啟遺物石詳情">👁 查看</button>
            <span class="orim-sep">|</span>
            <button type="button" class="orim-pill" onclick="window._rsDismSelectAllFiltered()">全選可拆</button>
            <button type="button" class="orim-pill" onclick="window._rsDismClearSelection()">取消</button>
          </div>
        </div>
        ${truncHintHtml}
        <div id="rs-inv-list-scroll" class="orim-pool-scroll"><div class="orim-stone-grid">${gridTiles}</div></div>
        <div class="orim-dism-settle">
          <div class="text-xs text-slate-200 font-bold">已選 <b class="text-emerald-300">${selCount}</b> 顆${hiddenSelCount > 0 ? ` <span class="text-amber-300">（含 ${hiddenSelCount} 顆未顯示）</span>` : ''}｜預估 <b class="text-cyan-300">💎 +${selShards} 片</b></div>
          <div class="orim-dism-settle-btns">
            <button type="button" class="btn orim-mini-btn" ${selCount === 0 ? 'disabled' : ''} onclick="window._rsDismBatchLockSelected()">🔒上鎖</button>
            <button type="button" class="btn orim-mini-btn" ${selCount === 0 ? 'disabled' : ''} onclick="window._rsDismBatchNamedSelected()">🗑️粉碎名單</button>
            <button type="button" class="btn orim-act-btn is-replace" ${selCount === 0 ? 'disabled' : ''} onclick="window._rsDismDoBatchSelected()">♻️ 分解 (+${selShards}片)</button>
          </div>
        </div>
      </section>
    </div>`;
}

// 工作區 ④：配置方案（左 3 組迷你縮圖方案卡 ＋ 右 18 格裝備孔位視覺預覽；全部經共用倉庫流轉＋自動鎖定保護）
function _rsRenderArtisanPresetsWorkspace() {
  let presets = _rsEnsurePresets();
  const defaultNames = ['掛機打寶', '打王爆發', '防禦坦裝'];
  let whRes = rsGetPresetWhReserveInfo(0);
  let selIdx = Math.max(0, Math.min(2, _rsPresetSelIdx || 0));

  let whBannerHtml = `<div class="orim-wh-reserve-bar${whRes.ok ? '' : ' is-warn'}">
    <span>🏦 共用倉庫：<b>${whRes.used}/${whRes.maxLimit}</b> 格（方案預留 <b>${whRes.needReserve}</b> 格・${whRes.ok ? '✅ 空間充足' : '⚠️ 超過預留空間，無法保存'}）</span>
    <span class="text-[11px] opacity-90">儲存自動上鎖保護・解鎖即判定保存失效・替換一律經共用倉庫流轉</span>
  </div>`;

  let statusMap = [0, 1, 2].map(i => rsInspectPresetStatus(presets[i]));

  let presetCardsHtml = [0, 1, 2].map(idx => {
    let pr = presets[idx];
    let st = statusMap[idx];
    let curName = pr ? pr.name : defaultNames[idx];
    let isSel = idx === selIdx;
    let badgeHtml = !pr
      ? `<span class="text-[11px] text-slate-400">空置</span>`
      : st.valid
        ? `<span class="text-[11px] font-bold text-emerald-300">✅ 全部就緒 (${st.readyCount}/${st.total})</span>`
        : st.unlockedCount > 0
          ? `<span class="text-[11px] font-bold text-rose-300">⚠️ 保存失效（${st.unlockedCount} 顆已解鎖）</span>`
          : `<span class="text-[11px] font-bold text-amber-300">⚠️ 缺 ${st.missingCount} 顆</span>`;

    let allRefStones = pr ? pr.entries.flatMap(e => e.stones || []) : [];
    let miniStrip = allRefStones.length
      ? `<div class="orim-preset-strip">${allRefStones.slice(0, 6).map(sr => {
          let ico = _rsGetStoneIconUrl(sr.id);
          return `<span class="orim-preset-mini" title="${_rsEscHtml(sr.name || sr.id)}">${ico ? `<img src="${ico}" alt="">` : ''}${sr.pct ? `<span>${sr.pct}%</span>` : ''}</span>`;
        }).join('')}${allRefStones.length > 6 ? `<span class="text-[10px] text-slate-400">+${allRefStones.length - 6}</span>` : ''}</div>`
      : `<div class="text-[11px] text-slate-500">尚未儲存配置（於「💎 鑲嵌」配好後點儲存）</div>`;

    return `<div class="orim-preset-card${isSel ? ' is-selected' : ''}" onclick="window._rsPresetSelect(${idx})">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <div class="flex items-center gap-1.5" onclick="event.stopPropagation()">
          <span class="font-bold text-xs text-amber-200">方案 ${idx + 1}</span>
          <input id="rs-preset-name-${idx}" type="text" maxlength="18" value="${_rsEscHtml(curName)}" class="bg-slate-950 text-slate-100 border border-slate-600 rounded px-2 py-0.5 text-xs outline-none" style="width:110px;">
        </div>
        ${badgeHtml}
      </div>
      ${miniStrip}
      <div class="flex flex-wrap gap-1.5 mt-1" onclick="event.stopPropagation()">
        <button type="button" onclick="window._rsDoSavePreset(${idx})" ${whRes.ok ? '' : 'disabled'} class="btn orim-mini-btn is-replace">💾 儲存目前</button>
        <button type="button" onclick="window._rsDoLoadPreset(${idx})" ${(!pr || !st.valid) ? 'disabled' : ''} class="btn orim-mini-btn is-free">⚡ 一鍵套用</button>
        <button type="button" onclick="window._rsDoClearPreset(${idx})" ${!pr ? 'disabled' : ''} class="btn orim-mini-btn">清除</button>
      </div>
    </div>`;
  }).join('');

  // 右欄：目前選中方案的 18 格裝備孔位視覺預覽
  let selPr = presets[selIdx];
  let selSt = statusMap[selIdx];
  const SLOT_ORDER = [
    { k: 'wpn', n: '主手' }, { k: 'offwpn', n: '副手' }, { k: 'shield', n: '盾/臂' }, { k: 'helm', n: '頭盔' }, { k: 'armor', n: '盔甲' },
    { k: 'cloak', n: '斗篷' }, { k: 'tshirt', n: 'T恤' }, { k: 'gloves', n: '手套' }, { k: 'boots', n: '長靴' },
    { k: 'shin', n: '脛甲' }, { k: 'amulet', n: '項鍊' }, { k: 'ring1', n: '戒1' }, { k: 'ring2', n: '戒2' },
    { k: 'ring3', n: '戒3' }, { k: 'ring4', n: '戒4' }, { k: 'ear1', n: '耳1' }, { k: 'ear2', n: '耳2' },
    { k: 'belt', n: '腰帶' }, { k: 'doll', n: '娃娃' }
  ];
  let detailBySlot = {};
  (selSt.slotDetails || []).forEach(d => {
    if (!detailBySlot[d.eqSlot]) detailBySlot[d.eqSlot] = [];
    detailBySlot[d.eqSlot].push(d);
  });
  Object.keys(detailBySlot).forEach(k => {
    if (!SLOT_ORDER.some(s => s.k === k)) SLOT_ORDER.push({ k, n: _rsEscHtml(String(k)) });
  });
  let previewTiles = SLOT_ORDER.map(s => {
    let list = detailBySlot[s.k] || [];
    let eqItem = (player.eq && player.eq[s.k]) || null;
    let eqDef = eqItem && DB.items ? DB.items[eqItem.id] : null;
    let eqIco = (eqDef && typeof getIconUrl === 'function') ? getIconUrl(eqDef) : '';
    let sIcons = list.map(d => {
      let ico = _rsGetStoneIconUrl(d.ref.id);
      let stCls = d.state === 'ready' ? 'is-ok' : 'is-bad';
      let tag = d.state === 'unlocked' ? '🔓失效' : (d.state === 'missing' ? '缺' : (d.stone ? `${rsEffectivePowerPct(d.stone)}%` : ''));
      if (d.state === 'unlocked' && d.stone) {
        let fn = d.where === 'wh' ? 'window._rsToggleWhStoneLock(this.dataset.uid)' : 'window._rsToggleStoneLock(this.dataset.uid)';
        return `<button type="button" class="orim-preset-gem is-bad is-btn" data-uid="${_rsEscHtml(d.stone.uid)}" onclick="${fn}" title="${_rsEscHtml((d.ref.name || d.ref.id) + '（點擊重新上鎖）')}">${ico ? `<img src="${ico}" alt="">` : ''}<span>${tag}</span></button>`;
      }
      return `<span class="orim-preset-gem ${stCls}" title="${_rsEscHtml(d.ref.name || d.ref.id)}">${ico ? `<img src="${ico}" alt="">` : ''}<span>${tag}</span></span>`;
    }).join('');
    return `<div class="orim-preset-slot${list.length ? '' : ' is-empty'}">
      <div class="orim-preset-slot-hdr"><span>${s.n}</span>${eqItem && (eqItem.en || 0) > 0 ? `<span class="text-amber-300">+${eqItem.en}</span>` : ''}</div>
      ${eqIco ? `<img src="${eqIco}" class="orim-preset-eq-ico" onerror="this.style.display='none';" alt="">` : ''}
      <div class="orim-preset-gems">${sIcons || '<span class="text-[10px] text-slate-600">—</span>'}</div>
    </div>`;
  }).join('');

  let mobPillsHtml = `<div class="orim-preset-mob-pills">${[0, 1, 2].map(idx => {
    let pr = presets[idx];
    let nm = pr ? pr.name : defaultNames[idx];
    return `<button type="button" class="orim-pill${idx === selIdx ? ' is-active' : ''}" onclick="window._rsPresetSelect(${idx})">${idx + 1}.${_rsEscHtml(nm)}</button>`;
  }).join('')}</div>`;

  return `${whBannerHtml}${mobPillsHtml}
    <div class="orim-preset-layout">
      <section class="orim-col orim-preset-col-cards">${presetCardsHtml}</section>
      <section class="orim-col orim-preset-col-preview">
        <div class="orim-sec-title">方案 ${selIdx + 1}「${_rsEscHtml(selPr ? selPr.name : defaultNames[selIdx])}」裝備孔位預覽</div>
        <div class="orim-pool-scroll"><div class="orim-preset-grid">${previewTiles}</div></div>
        <div class="orim-dism-settle">
          <div class="text-xs text-slate-300">${selPr ? `倉庫內 <b>${selSt.inWhCount}</b> 顆・身上 <b>${selSt.inEqCount}</b> 顆・背包 <b>${selSt.inBagCount}</b> 顆${selSt.unlockedCount > 0 ? `・<b class="text-rose-300">失效 ${selSt.unlockedCount} 顆（請重鎖）</b>` : ''}` : '此方案目前空置，請先儲存目前配置。'}</div>
          <div class="orim-dism-settle-btns">
            <button type="button" class="btn orim-act-btn is-primary" ${whRes.ok ? '' : 'disabled'} onclick="window._rsDoSavePreset(${selIdx})">💾 儲存目前</button>
            <button type="button" class="btn orim-act-btn is-replace" ${(!selPr || !selSt.valid) ? 'disabled' : ''} onclick="window._rsDoLoadPreset(${selIdx})">⚡ 一鍵套用</button>
          </div>
        </div>
      </section>
    </div>`;
}

// 奇岩 NPC【遺物工匠 · 歐林】完整 4 大直覺工作區入口
// ===== 💎 遺物工匠歐林 UI 重設計（三欄網格＋背包式多階篩選＋安全替換按鈕）=====
let _rsOrimTier = 'all';
let _rsOrimSlot = 'all';
let _rsOrimPart = 'all';
let _rsOrimExcl = false;
let _rsOrimStatus = 'all'; // 'all' | 'install' | 'upgrade' | 'replace'
let _rsOrimHostOnly = false;
let _rsOrimInvSource = 'bag'; // 'bag' | 'wh'
let _rsOrimSelSocketIdx = null;
let _rsOrimSelStoneUid = null;
let _rsOrimSheetOpen = false;
let _rsForgeIncludeEquipped = true;
let _rsForgeSheetOpen = false;

function _rsOrimNormalizePartForHost(hostSlot) {
  if (!hostSlot) return { slot: 'all', part: 'all' };
  if (hostSlot === 'wpn' || hostSlot === 'offwpn') return { slot: 'wpn', part: 'all' };
  if (['helm', 'tshirt', 'armor', 'cloak', 'gloves', 'shield', 'boots', 'shin'].includes(hostSlot)) return { slot: 'arm', part: hostSlot };
  if (hostSlot === 'ear1' || hostSlot === 'ear2') return { slot: 'acc', part: 'ear' };
  if (['ring1', 'ring2', 'ring3', 'ring4'].includes(hostSlot)) return { slot: 'acc', part: 'ring' };
  if (hostSlot === 'amulet' || hostSlot === 'belt') return { slot: 'acc', part: hostSlot };
  return { slot: 'all', part: 'all' };
}
function _rsOrimGetWhStones() {
  try {
    if (typeof loadWarehouse !== 'function') return { ok: false, items: [] };
    let w = loadWarehouse();
    let ok = (typeof _whLoadOk === 'undefined' || _whLoadOk);
    if (!ok || !w || !Array.isArray(w.items)) return { ok: false, items: [] };
    return { ok: true, items: w.items.filter(i => i && isRelicStoneItem(i) && RELIC_STONE_META[i.id]) };
  } catch (e) {
    return { ok: false, items: [] };
  }
}
function _rsOrimFindStoneInSource(stoneUid, invSource) {
  if (invSource === 'wh') {
    let wh = _rsOrimGetWhStones();
    if (!wh.ok) return null;
    let st = wh.items.find(i => i && String(i.uid) === String(stoneUid));
    return st ? { stone: st, where: 'wh' } : null;
  }
  return rsFindStoneByUid(stoneUid);
}
function _rsOrimPartShort(meta) {
  if (!meta) return '';
  const map = { wpn: '武', helm: '頭', tshirt: '衣', armor: '甲', cloak: '披', gloves: '手', shield: '盾', boots: '靴', shin: '脛', amulet: '鍊', ear: '耳', ring: '戒', belt: '腰' };
  return map[meta.origSlot] || (meta.origType === 'wpn' ? '武' : (meta.origType === 'arm' ? '防' : (meta.origType === 'acc' ? '飾' : '')));
}

function _rsIsMobileUi() {
  return (typeof document !== 'undefined' && document.body && document.body.classList.contains('ui-mobile')) || (typeof window !== 'undefined' && window.innerWidth <= 820);
}
function _rsApplyWideModal(enable) {
  if (typeof document === 'undefined') return;
  let tic = document.getElementById('town-interaction-container');
  if (!tic) return;
  const clearGeom = (el) => {
    ['left', 'top', 'w', 'h'].forEach(k => el.style.removeProperty('--orim-wide-' + k));
  };
  if (!enable) {
    tic.classList.remove('is-orim-wide');
    clearGeom(tic);
    if (window._orimWideResizeHandler) {
      window.removeEventListener('resize', window._orimWideResizeHandler);
      window._orimWideResizeHandler = null;
    }
    return;
  }
  const syncBounds = () => {
    let el = document.getElementById('town-interaction-container');
    if (!el || !el.classList.contains('is-orim-wide')) return;
    if (_rsIsMobileUi()) { clearGeom(el); return; }
    let cc = document.getElementById('col-center');
    if (cc) {
      let r = cc.getBoundingClientRect();
      if (r.width >= 320 && r.height >= 240) {
        el.style.setProperty('--orim-wide-left', Math.max(8, Math.round(r.left)) + 'px');
        el.style.setProperty('--orim-wide-top', Math.max(8, Math.round(r.top)) + 'px');
        el.style.setProperty('--orim-wide-w', Math.min(window.innerWidth - 16, Math.round(r.width)) + 'px');
        el.style.setProperty('--orim-wide-h', Math.min(window.innerHeight - 16, Math.round(r.height)) + 'px');
        return;
      }
    }
    clearGeom(el);
  };
  tic.classList.add('is-orim-wide');
  if (_rsIsMobileUi()) { clearGeom(tic); return; }
  syncBounds();
  if (!window._orimWideResizeHandler) {
    window._orimWideResizeHandler = syncBounds;
    window.addEventListener('resize', syncBounds);
  }
}
function _rsCloseOrimSheet() {
  _rsOrimSheetOpen = false;
  _rsForgeSheetOpen = false;
  if (typeof document !== 'undefined') {
    let el = document.getElementById('orim-detail-sheet');
    if (el) el.remove();
  }
}
window._rsOrimCloseSheet = () => { _rsCloseOrimSheet(); };
window._rsOrimSetTier = t => { _rsOrimTier = String(t || 'all'); renderRelicArtisanUI(); };
window._rsOrimSetSlot = s => { _rsOrimSlot = String(s || 'all'); _rsOrimPart = 'all'; renderRelicArtisanUI(); };
window._rsOrimSetPart = p => { _rsOrimPart = String(p || 'all'); renderRelicArtisanUI(); };
window._rsOrimToggleExcl = () => { _rsOrimExcl = !_rsOrimExcl; renderRelicArtisanUI(); };
window._rsOrimSetStatus = s => { _rsOrimStatus = String(s || 'all'); renderRelicArtisanUI(); };
window._rsOrimToggleHostOnly = () => { _rsOrimHostOnly = !_rsOrimHostOnly; renderRelicArtisanUI(); };
window._rsOrimSetInvSource = src => {
  _rsOrimInvSource = (src === 'wh') ? 'wh' : 'bag';
  _rsOrimSelStoneUid = null;
  _rsCloseOrimSheet();
  renderRelicArtisanUI();
};
window._rsOrimSelectHost = hUid => {
  _rsSelHostUid = hUid;
  _rsOrimSelSocketIdx = null;
  _rsPendingConfirm = null;
  let h = _rsFindHostEquip(hUid);
  if (h && h.slot) {
    let mapped = _rsOrimNormalizePartForHost(h.slot);
    _rsOrimSlot = mapped.slot;
    _rsOrimPart = mapped.part;
  }
  renderRelicArtisanUI();
};
window._rsOrimSelectSocket = idx => {
  _rsOrimSelSocketIdx = Math.max(0, parseInt(idx, 10) || 0);
  _rsPendingConfirm = null;
  if (_rsIsMobileUi()) _rsOrimSheetOpen = true;
  renderRelicArtisanUI();
};
window._rsOrimSelectStone = sUid => {
  _rsOrimSelStoneUid = sUid;
  _rsPendingConfirm = null;
  if (_rsIsMobileUi()) _rsOrimSheetOpen = true;
  renderRelicArtisanUI();
};
window._rsOrimClickReplaceBtn = (hUid, idx) => {
  _rsSelHostUid = hUid;
  _rsOrimSelSocketIdx = Math.max(0, parseInt(idx, 10) || 0);
  let h = _rsFindHostEquip(hUid);
  let selS = _rsOrimSelStoneUid ? _rsOrimFindStoneInSource(_rsOrimSelStoneUid, _rsOrimInvSource) : null;
  if (h && selS && rsCanSocketStone(h.item, selS.stone, _rsOrimSelSocketIdx).ok) {
    window._rsDoSafeReplace(hUid, _rsOrimSelSocketIdx, _rsOrimSelStoneUid, _rsOrimInvSource);
    return;
  }
  _rsArtBanner = { tone: 'warn', title: `已選取孔位 ${_rsOrimSelSocketIdx + 1} 作為替換目標`, detail: '請從中間遺物石池點選一顆相容的新遺物石，即可安全替換（依拆石價格扣除碎片與金幣，舊石退回背包）。' };
  if (_rsIsMobileUi()) _rsOrimSheetOpen = false;
  renderRelicArtisanUI();
};
window._rsForgeToggleEquipped = checked => { _rsForgeIncludeEquipped = !!checked; renderRelicArtisanUI(); };
window._rsForgeSelectStone = uid => {
  _rsSyncForgeSelection(uid);
  if (_rsIsMobileUi()) _rsForgeSheetOpen = true;
  renderRelicArtisanUI();
};
function _rsFormatGoldShort(g) {
  let n = Math.floor(Number(g) || 0);
  if (n >= 1e8) return (n / 1e8).toFixed(1) + '億';
  if (n >= 1e4) return Math.floor(n / 1e4).toLocaleString() + '萬';
  return n.toLocaleString();
}
function _rsResolveOrimTargetSocket(hostEq, stone, explicitSockIdx) {
  if (!hostEq) return 0;
  let mx = rsGetMaxSockets(hostEq);
  let cur = Array.isArray(hostEq.relicStones) ? hostEq.relicStones : [];
  if (explicitSockIdx != null && explicitSockIdx >= 0 && explicitSockIdx < mx) return explicitSockIdx;
  if (cur.length < mx) return cur.length;
  let bestIdx = -1, bestEff = Infinity;
  for (let i = 0; i < cur.length; i++) {
    let old = cur[i];
    if (!old || old.lock) continue;
    if (stone && !rsCanSocketStone(hostEq, stone, i).ok) continue;
    let oe = rsEffectivePowerPct(old);
    if (oe < bestEff) { bestEff = oe; bestIdx = i; }
  }
  return bestIdx >= 0 ? bestIdx : 0;
}
function _rsRenderOrimDetailInner(selH, fit, shards, forSheet, poolItems) {
  if (!selH) {
    return `<div class="orim-detail-empty">請先點選左側已穿戴的裝備。</div>${forSheet ? `<div class="orim-detail-actions"><button type="button" class="btn orim-act-btn is-ghost" onclick="window._rsOrimCloseSheet()">關閉</button></div>` : ''}`;
  }
  let e = selH.item;
  let hostDef = (typeof DB !== 'undefined' && DB.items[e.id]) || {};
  let mx = rsGetMaxSockets(e);
  let cur = Array.isArray(e.relicStones) ? e.relicStones : [];
  let hostUidEnc = _rsEscHtml(String(e.uid || ''));
  let plus = (e.en || 0) > 0 ? `+${e.en} ` : '';
  let _selStoneObjForIdx = _rsOrimSelStoneUid ? (Array.isArray(poolItems) ? poolItems.find(x => x && String(x.uid) === String(_rsOrimSelStoneUid)) : null) : null;
  let activeIdx = _rsResolveOrimTargetSocket(e, _selStoneObjForIdx, _rsOrimSelSocketIdx);
  let cmap = rsGetEquippedConflictMap();
  let hostKey = e.uid || selH.slot;
  let invSrc = _rsOrimInvSource === 'wh' ? 'wh' : 'bag';

  let socketPillsHtml = forSheet ? `<div class="orim-sock-pills">${Array.from({ length: mx }, (_, i) => {
    let s = cur[i];
    let sm = s && RELIC_STONE_META[s.id];
    let lbl = sm ? `孔${i + 1}:${rsEffectivePowerPct(s)}%` : `孔${i + 1}:空`;
    return `<button type="button" class="orim-pill${i === activeIdx ? ' is-active' : ''}" onclick="window._rsOrimSelectSocket(${i})">${lbl}</button>`;
  }).join('')}</div>` : '';

  let socketRows = '';
  for (let idx = 0; idx < mx; idx++) {
    let st = cur[idx];
    let isSel = (idx === activeIdx);
    if (st && RELIC_STONE_META[st.id]) {
      let meta = RELIC_STONE_META[st.id];
      let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
      let uc = rsUnsocketCost(st);
      let asc = rsComputeExclusiveAscension(e, st);
      let ico = _rsGetStoneIconUrl(st.id);
      let eff = rsEffectivePowerPct(st);
      let conflict = cmap.inactiveSlots.get(`${hostKey}:${idx}`);
      let stUidEnc = _rsEscHtml(String(st.uid || ''));
      socketRows += `<div class="orim-sock-row${isSel ? ' is-selected' : ''}" onclick="window._rsOrimSelectSocket(${idx})">
        <div class="orim-sock-main">
          ${ico ? `<img src="${ico}" class="orim-sock-ico" onerror="this.style.display='none';" alt="">` : ''}
          <div class="orim-sock-info">
            <div class="orim-sock-title" style="color:${qm.color};">[T${meta.tier || 1}] ${_rsEscHtml(meta.stoneName)} <span class="opacity-90">(${eff}%)</span>${asc ? ' <span class="text-yellow-300">★昇華</span>' : ''}${conflict ? ' <span class="text-amber-300">⚠衝突</span>' : ''}</div>
            <div class="orim-sock-sub">孔位 ${idx + 1}・拆石 💎${uc.shards} 💰${_rsFormatGoldShort(uc.gold)}</div>
          </div>
        </div>
        <div class="orim-sock-btns" onclick="event.stopPropagation()">
          <button type="button" class="orim-mini-btn" onclick="window._rsToggleStoneLock('${stUidEnc}')" title="${st.lock ? '解除鎖定' : '上鎖保護'}">${st.lock ? '🔒' : '🔓'}</button>
          <button type="button" class="orim-mini-btn is-replace" ${st.lock ? 'disabled' : ''} onclick="window._rsOrimClickReplaceBtn('${hostUidEnc}',${idx})" title="${st.lock ? '已上鎖無法替換' : `安全替換（依拆石價格扣除 💎${uc.shards}、💰${uc.gold.toLocaleString()}，舊石退回背包）`}">🔁 替換</button>
          ${conflict
            ? `<button type="button" class="orim-mini-btn is-free" onclick="window._rsDoFreeReturnConflict('${hostUidEnc}',${idx})">免費退石</button>`
            : `<button type="button" class="orim-mini-btn is-unsock" onclick="window._rsDoUnsocket('${hostUidEnc}',${idx})" title="安全拆石 💎${uc.shards} 💰${uc.gold.toLocaleString()}">拆石</button>`}
        </div>
      </div>`;
    } else {
      socketRows += `<div class="orim-sock-row is-empty${isSel ? ' is-selected' : ''}" onclick="window._rsOrimSelectSocket(${idx})">
        <div class="orim-sock-empty-txt">孔位 ${idx + 1}：空${isSel ? '（點選中 — 可直接鑲嵌）' : '（點選指定）'}</div>
      </div>`;
    }
  }

  let selStone = (_rsOrimSelStoneUid && Array.isArray(poolItems))
    ? poolItems.find(it => it && String(it.uid) === String(_rsOrimSelStoneUid))
    : null;
  let previewHtml = '';
  let actionBarHtml = '';
  if (selStone) {
    let st = selStone;
    let meta = RELIC_STONE_META[st.id];
    let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
    let eff = rsEffectivePowerPct(st);
    let ico = _rsGetStoneIconUrl(st.id);
    let sUidEnc = _rsEscHtml(String(st.uid || ''));
    let slotSt = cur[activeIdx] || null;
    let canEmpty = (cur.length < mx) && rsCanSocketStone(e, st, -1).ok;
    let chkReplace = slotSt ? rsCanSocketStone(e, st, activeIdx) : { ok: false };
    let canReplace = !!(slotSt && !slotSt.lock && chkReplace.ok);
    let ucRep = slotSt ? rsUnsocketCost(slotSt) : null;
    let ascNew = rsComputeExclusiveAscension(e, st);
    let diffRows = (typeof rsPreviewSocketStatDiff === 'function')
      ? rsPreviewSocketStatDiff(e, st, slotSt ? activeIdx : -1)
      : [];
    let diffHtml = diffRows.length ? _rsRenderDiffSummaryHtml(diffRows, true) : '';
    let dimHints = (typeof _rsGetSocketDiminishHints === 'function') ? _rsGetSocketDiminishHints(e, selH.slot, st, slotSt ? activeIdx : -1) : [];
    let dimHtml = dimHints.map(t => `<div class="text-[11px] text-amber-200 mt-1">⚠ ${_rsEscHtml(t)}</div>`).join('');
    let descText = (typeof rsBuildStoneDescHTML === 'function') ? rsBuildStoneDescHTML(st) : (meta && meta.desc ? _rsEscHtml(meta.desc) : '');
    let canAffordRep = ucRep ? (shards >= ucRep.shards && (player.gold || 0) >= ucRep.gold) : false;
    let srcTag = invSrc === 'wh' ? '共用倉庫' : '隊長背包';

    previewHtml = `<div class="orim-preview-card">
      <div class="orim-preview-head">
        ${ico ? `<img src="${ico}" class="orim-preview-ico" onerror="this.style.display='none';" alt="">` : ''}
        <div class="min-w-0 flex-1">
          <div class="font-bold text-sm" style="color:${qm.color};">[T${meta.tier || 1}] ${_rsEscHtml(meta.stoneName)}（${eff}%）${st.relicStar ? ` ★${st.relicStar}` : ''}</div>
          <div class="text-xs text-slate-400">來自${srcTag}・${ascNew ? '<span class="text-yellow-300 font-bold">⭐ 專屬昇華</span>' : '共通適用'}${st.lock ? '・<span class="text-amber-300">🔒 已鎖</span>' : ''}</div>
        </div>
      </div>
      ${diffHtml}
      ${dimHtml}
      ${descText ? `<div class="orim-preview-desc">${descText}</div>` : ''}
    </div>`;

    let primaryBtn = '';
    if (canEmpty && !slotSt) {
      primaryBtn = `<button type="button" class="btn orim-act-btn is-primary" onclick="window._rsArtisanSocket('${hostUidEnc}','${sUidEnc}',-1,'${invSrc}')">💎 鑲嵌至 孔位 ${activeIdx + 1}</button>`;
    } else if (slotSt) {
      if (slotSt.lock) {
        primaryBtn = `<button type="button" class="btn orim-act-btn is-disabled" disabled>🔒 孔位 ${activeIdx + 1} 已上鎖</button>`;
      } else if (canReplace) {
        primaryBtn = `<button type="button" class="btn orim-act-btn is-replace"${canAffordRep ? '' : ' disabled'} onclick="window._rsDoSafeReplace('${hostUidEnc}',${activeIdx},'${sUidEnc}','${invSrc}')">🔁 替換 孔位 ${activeIdx + 1}（💎${ucRep.shards} 💰${_rsFormatGoldShort(ucRep.gold)}）</button>`;
      } else if (canEmpty) {
        primaryBtn = `<button type="button" class="btn orim-act-btn is-primary" onclick="window._rsArtisanSocket('${hostUidEnc}','${sUidEnc}',-1,'${invSrc}')">💎 改裝入空孔位</button>`;
      } else {
        primaryBtn = `<button type="button" class="btn orim-act-btn is-disabled" disabled>${_rsEscHtml(chkReplace.reason || '與此孔位不相容')}</button>`;
      }
    } else {
      let chk0 = rsCanSocketStone(e, st, -1);
      primaryBtn = `<button type="button" class="btn orim-act-btn is-disabled" disabled>${_rsEscHtml(chk0.reason || '無法鑲嵌至目前裝備')}</button>`;
    }
    let refineBtn = invSrc === 'wh'
      ? `<button type="button" class="btn orim-act-btn is-disabled" disabled title="請先將倉庫遺物石領回背包再洗練">⚒️ 洗練</button>`
      : `<button type="button" class="btn orim-act-btn is-refine" onclick="window._rsJumpRefine('${sUidEnc}')">⚒️ 前往洗練</button>`;
    actionBarHtml = `<div class="orim-detail-actions">
      ${primaryBtn}
      ${refineBtn}
      ${forSheet ? `<button type="button" class="btn orim-act-btn is-ghost" onclick="window._rsOrimCloseSheet()">關閉</button>` : ''}
    </div>`;
  } else {
    previewHtml = `<div class="orim-detail-empty">點選中間遺物石池，即可預覽能力 Diff 並執行「鑲嵌」或「付費安全替換」。</div>`;
    if (forSheet) {
      actionBarHtml = `<div class="orim-detail-actions"><button type="button" class="btn orim-act-btn is-ghost" onclick="window._rsOrimCloseSheet()">關閉</button></div>`;
    }
  }

  let offhandBanner = selH.slot === 'offwpn'
    ? `<div class="p-1.5 rounded bg-orange-950/70 border border-orange-500/70 text-[11px] text-orange-200 font-bold">⚠️ 副手武器：遺物石效能折半（×50%）。</div>`
    : '';

  return `<div class="orim-detail-body">
    <div class="orim-detail-hdr">
      <div class="font-bold text-sm text-amber-200 truncate">${_rsEscHtml((_RS_EQ_SLOT_LABELS[selH.slot] || selH.slot) + '：' + plus + (hostDef.n || e.id))}</div>
      <span class="orim-detail-cnt">孔位 ${cur.length}/${mx}</span>
    </div>
    ${socketPillsHtml}
    ${offhandBanner}
    <div class="orim-sock-list">${socketRows}</div>
    ${previewHtml}
  </div>${actionBarHtml}`;
}

function _rsRenderOrimSocketWorkspace(qLower, shards) {
  let fit = rsBuildFitIndex();
  let hosts = fit.hosts;
  if (!_rsSelHostUid || !hosts.some(h => h.item.uid === _rsSelHostUid)) {
    _rsSelHostUid = hosts[0] ? hosts[0].item.uid : null;
  }
  let selH = hosts.find(h => h.item.uid === _rsSelHostUid) || null;
  let sixDragonsHtml = (typeof rsBuildSixDragonsBadgeHtml === 'function' && typeof player !== 'undefined')
    ? rsBuildSixDragonsBadgeHtml(player)
    : '';

  let lastDiffHtml = '';
  if (_rsLastSocketDiff && _rsLastSocketDiff.rows && _rsLastSocketDiff.rows.length) {
    lastDiffHtml = `<div class="p-1.5 rounded bg-slate-900 border border-emerald-500/80 text-xs flex-shrink-0">
      <div class="flex items-center justify-between gap-2">
        <span class="font-bold text-emerald-300 truncate">✨ ${_rsEscHtml(_rsLastSocketDiff.actionLabel)}：${_rsEscHtml(_rsLastSocketDiff.stoneName)} ➔ ${_rsEscHtml(_rsLastSocketDiff.targetName)}</span>
        <button type="button" onclick="window._rsClearLastDiff()" class="text-slate-400 hover:text-white px-1">✕</button>
      </div>
      ${_rsRenderDiffSummaryHtml(_rsLastSocketDiff.rows, false)}
    </div>`;
  }

  // 左欄：18 格裝備網格
  const SLOT_ORDER = [
    { k: 'wpn', n: '主手' }, { k: 'shield', n: '盾/臂' }, { k: 'helm', n: '頭盔' }, { k: 'armor', n: '盔甲' },
    { k: 'cloak', n: '斗篷' }, { k: 'tshirt', n: 'T恤' }, { k: 'gloves', n: '手套' }, { k: 'boots', n: '長靴' },
    { k: 'shin', n: '脛甲' }, { k: 'amulet', n: '項鍊' }, { k: 'ring1', n: '戒1' }, { k: 'ring2', n: '戒2' },
    { k: 'ring3', n: '戒3' }, { k: 'ring4', n: '戒4' }, { k: 'ear1', n: '耳1' }, { k: 'ear2', n: '耳2' },
    { k: 'belt', n: '腰帶' }, { k: 'doll', n: '娃娃' }
  ];
  let hostBySlot = {};
  hosts.forEach(h => { hostBySlot[h.slot] = h; });
  hosts.forEach(h => {
    if (!SLOT_ORDER.some(s => s.k === h.slot)) SLOT_ORDER.push({ k: h.slot, n: _RS_EQ_SLOT_LABELS[h.slot] || h.slot });
  });
  let eqTiles = SLOT_ORDER.map(s => {
    let h = hostBySlot[s.k];
    if (!h) return `<div class="orim-eq-tile is-empty"><span class="orim-eq-lbl">${s.n}</span><span class="orim-eq-plus">+</span></div>`;
    let def = (typeof DB !== 'undefined' && DB.items[h.item.id]) || {};
    let imgUrl = (typeof getIconUrl === 'function') ? getIconUrl(def) : '';
    let active = h.item.uid === _rsSelHostUid;
    let en = (h.item.en || 0) > 0 ? `+${h.item.en}` : '';
    let sb = fit.slotBadges[s.k];
    let qColor = def.mythic ? '#fbbf24' : (def.legend ? '#f97316' : (def.relic ? '#c084fc' : '#38bdf8'));
    let badgeHtml = sb && sb.type === 'upgrade' ? '<span class="orim-eq-badge is-up">▲</span>' : (sb && sb.type === 'install' ? '<span class="orim-eq-badge is-add">+裝</span>' : '');
    let hUidEnc = _rsEscHtml(String(h.item.uid || ''));
    return `<button type="button" class="orim-eq-tile${active ? ' is-selected' : ''}" style="--orim-q:${qColor};" onclick="window._rsOrimSelectHost('${hUidEnc}')" title="${_rsEscHtml(s.n + '：' + (en ? en + ' ' : '') + (def.n || h.item.id))}">
      <span class="orim-eq-lbl">${s.n}</span>
      ${en ? `<span class="orim-eq-en">${en}</span>` : ''}
      ${imgUrl ? `<img src="${imgUrl}" class="orim-eq-ico" onerror="this.style.display='none';" alt="">` : ''}
      <span class="orim-eq-dots">${_rsHostDotsHtml(h.item)}</span>
      ${badgeHtml}
      <span class="orim-eq-qbar"></span>
    </button>`;
  }).join('');

  // 中欄：[背包 | 共用倉庫] + 背包同款多階篩選列 + 遺物石網格
  let bagInv = (typeof player !== 'undefined' && player && Array.isArray(player.inv))
    ? player.inv.filter(i => i && isRelicStoneItem(i) && RELIC_STONE_META[i.id])
    : [];
  let whInfo = _rsOrimGetWhStones();
  let invSrc = _rsOrimInvSource === 'wh' ? 'wh' : 'bag';
  let sourceStones = (invSrc === 'wh') ? whInfo.items : bagInv;

  let rCounts = (typeof _rsCountRelicStones === 'function')
    ? _rsCountRelicStones(sourceStones, _rsOrimTier, _rsOrimSlot, _rsOrimPart, _rsOrimExcl)
    : { all: 0, tiers: {}, slots: { all: 0, wpn: 0, arm: 0, acc: 0 }, parts: {}, excl: 0 };
  let tiers = (typeof INV_RELIC_TIERS !== 'undefined') ? INV_RELIC_TIERS : [{ key: 'all', short: '全' }, { key: '4', short: 'T4' }, { key: '3', short: 'T3' }, { key: '2', short: 'T2' }, { key: '1', short: 'T1' }];
  let slots = (typeof INV_RELIC_SLOTS !== 'undefined') ? INV_RELIC_SLOTS : [{ key: 'all', short: '全' }, { key: 'wpn', short: '武' }, { key: 'arm', short: '防' }, { key: 'acc', short: '飾' }];
  let subDefs = (typeof INV_RELIC_SUB_SLOTS !== 'undefined' && _rsOrimSlot !== 'all' && INV_RELIC_SUB_SLOTS[_rsOrimSlot]) ? INV_RELIC_SUB_SLOTS[_rsOrimSlot] : [];

  let tierRow = tiers.map(t => {
    let cnt = t.key === 'all' ? rCounts.all : (rCounts.tiers[t.key] || 0);
    return `<button type="button" class="orim-pill${_rsOrimTier === t.key ? ' is-active' : ''}${cnt === 0 && t.key !== 'all' ? ' is-zero' : ''}" onclick="window._rsOrimSetTier('${t.key}')">${t.short}${cnt > 0 && t.key !== 'all' ? `<span class="orim-cnt">${cnt}</span>` : ''}</button>`;
  }).join('');
  let slotRow = slots.map(s => {
    let cnt = s.key === 'all' ? rCounts.slots.all : (rCounts.slots[s.key] || 0);
    return `<button type="button" class="orim-pill${_rsOrimSlot === s.key ? ' is-active' : ''}${cnt === 0 && s.key !== 'all' ? ' is-zero' : ''}" onclick="window._rsOrimSetSlot('${s.key}')">${s.short}${cnt > 0 && s.key !== 'all' ? `<span class="orim-cnt">${cnt}</span>` : ''}</button>`;
  }).join('');
  let exclBtn = `<button type="button" class="orim-pill is-excl${_rsOrimExcl ? ' is-active' : ''}${rCounts.excl === 0 ? ' is-zero' : ''}" onclick="window._rsOrimToggleExcl()">★專${rCounts.excl > 0 ? `<span class="orim-cnt">${rCounts.excl}</span>` : ''}</button>`;
  let partRow = subDefs.length
    ? `<div class="orim-filter-row is-sub">${subDefs.map(p => {
        let cnt = p.key === 'all' ? (rCounts.slots[_rsOrimSlot] || 0) : (rCounts.parts[p.key] || 0);
        return `<button type="button" class="orim-pill is-sub${_rsOrimPart === p.key ? ' is-active' : ''}${cnt === 0 && p.key !== 'all' ? ' is-zero' : ''}" onclick="window._rsOrimSetPart('${p.key}')">${p.short}${cnt > 0 && p.key !== 'all' ? `<span class="orim-cnt">${cnt}</span>` : ''}</button>`;
      }).join('')}</div>`
    : '';

  // 針對目前來源池統一計算「可裝 / 可升 / 比對」狀態（背包與共用倉庫邏輯 100% 一致）
  let hostEq = selH ? selH.item : null;
  let hostStones = (hostEq && Array.isArray(hostEq.relicStones)) ? hostEq.relicStones : [];
  let hostMax = hostEq ? rsGetMaxSockets(hostEq) : 0;
  let explicitSockIdx = (_rsOrimSelSocketIdx != null && _rsOrimSelSocketIdx < hostMax) ? _rsOrimSelSocketIdx : null;
  let activeSockIdx = explicitSockIdx != null ? explicitSockIdx : (hostStones.length < hostMax ? hostStones.length : 0);
  let targetOldSt = (hostEq && hostStones[activeSockIdx]) ? hostStones[activeSockIdx] : null;
  let targetOldEff = targetOldSt ? rsEffectivePowerPct(targetOldSt) : -1;

  let evalRows = sourceStones.map(st => {
    let meta = RELIC_STONE_META[st.id];
    let eff = rsEffectivePowerPct(st);
    let isExclForHost = !!(hostEq && meta.exclusiveTargets && meta.exclusiveTargets.includes(hostEq.id));
    let canEmptyHost = !!(hostEq && hostStones.length < hostMax && rsCanSocketStone(hostEq, st, -1).ok);
    let replaceableIdxList = hostEq
      ? hostStones.map((old, i) => (old && !old.lock && rsCanSocketStone(hostEq, st, i).ok) ? i : -1).filter(i => i >= 0)
      : [];
    let canInstall = hostEq
      ? (canEmptyHost || replaceableIdxList.length > 0)
      : hosts.some(h => {
          let hs = Array.isArray(h.item.relicStones) ? h.item.relicStones : [];
          return (hs.length < rsGetMaxSockets(h.item) && rsCanSocketStone(h.item, st, -1).ok);
        });
    // P1-2: 逐孔比對同名升級（鎖定對象為目前選取裝備，無選取時才查全身；排除上鎖孔）
    let scopeHosts = selH ? [selH] : hosts;
    let sameNameUpgrade = scopeHosts.some(h => (h.item.relicStones || []).some((o, i) => o && !o.lock && o.id === st.id && eff > rsEffectivePowerPct(o) && rsCanSocketStone(h.item, st, i).ok));
    // P1-3: 統一呼叫 _rsResolveOrimTargetSocket，確保清單 ▲ 角標與右欄替換按鈕一致
    let cmpIdx = hostEq ? _rsResolveOrimTargetSocket(hostEq, st, explicitSockIdx) : activeSockIdx;
    let cmpOldSt = (hostEq && hostStones[cmpIdx]) ? hostStones[cmpIdx] : null;
    let canCmpSocket = !!(hostEq && cmpOldSt && !cmpOldSt.lock && rsCanSocketStone(hostEq, st, cmpIdx).ok);
    let targetUpgrade = canCmpSocket && eff > rsEffectivePowerPct(cmpOldSt);
    let canUpgrade = sameNameUpgrade || targetUpgrade;
    let cmp = 'none';
    if (canUpgrade) cmp = 'up';
    else if (!cmpOldSt && canEmptyHost) cmp = 'add';
    else if (canCmpSocket && eff < rsEffectivePowerPct(cmpOldSt)) cmp = 'down';
    return { stone: st, meta, eff, isExclForHost, canInstall, canUpgrade, cmp };
  });

  let baseFiltered = evalRows.filter(row => {
    let { stone: st, meta } = row;
    if (typeof _rsMatchRelicStoneMeta === 'function') {
      if (!_rsMatchRelicStoneMeta(st.id, _rsOrimTier, _rsOrimSlot, _rsOrimPart, _rsOrimExcl)) return false;
    } else {
      if (_rsOrimTier !== 'all' && String(meta.tier || 1) !== _rsOrimTier) return false;
      if (_rsOrimSlot !== 'all' && (meta.origType || '') !== _rsOrimSlot) return false;
      if (_rsOrimPart !== 'all' && (meta.origSlot || '') !== _rsOrimPart) return false;
      if (_rsOrimExcl && !(Array.isArray(meta.exclusiveTargets) && meta.exclusiveTargets.length)) return false;
    }
    if (_rsOrimHostOnly && hostEq) {
      let ok = meta.exclusiveTargets ? meta.exclusiveTargets.includes(hostEq.id) : (rsHostSlotOf(hostEq) === meta.origSlot);
      if (!ok) return false;
    }
    if (qLower) {
      let hay = `${meta.stoneName || ''} ${meta.desc || ''} ${meta.origSlot || ''}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });
  let cntAll = baseFiltered.length;
  let cntUpg = baseFiltered.filter(r => r.canUpgrade).length;
  let cntIns = baseFiltered.filter(r => r.canInstall).length;

  let filtered = baseFiltered.filter(row => {
    if (_rsOrimStatus === 'upgrade') return row.canUpgrade;
    if (_rsOrimStatus === 'install') return row.canInstall;
    return true;
  });

  // 智慧置頂：專屬契合石 → 可升級 → 可裝 → 所選排序
  filtered.sort((a, b) => {
    if (a.isExclForHost !== b.isExclForHost) return b.isExclForHost - a.isExclForHost;
    if (a.canUpgrade !== b.canUpgrade) return (b.canUpgrade ? 1 : 0) - (a.canUpgrade ? 1 : 0);
    if (a.canInstall !== b.canInstall) return (b.canInstall ? 1 : 0) - (a.canInstall ? 1 : 0);
    if (_rsArtSort === 'pct_desc') return (b.eff - a.eff) || ((b.meta.tier || 1) - (a.meta.tier || 1));
    if (_rsArtSort === 'pct_asc') return (a.eff - b.eff) || ((a.meta.tier || 1) - (b.meta.tier || 1));
    if (_rsArtSort === 'star_desc') return ((b.stone.relicStar || 0) - (a.stone.relicStar || 0)) || (b.eff - a.eff);
    return ((b.meta.tier || 1) - (a.meta.tier || 1)) || (b.eff - a.eff);
  });

  let stoneTiles = (invSrc === 'wh' && !whInfo.ok)
    ? `<div class="orim-empty text-red-300">共用倉庫讀取失敗，請先確認倉庫資料正常。</div>`
    : filtered.length ? filtered.map(row => {
      let { stone: st, meta, eff, isExclForHost, canUpgrade, cmp } = row;
      let qm = rsQualityMeta(st.relicPowerPct || 10, st.relicStar || 0);
      let ico = _rsGetStoneIconUrl(st.id);
      let cnt = Math.max(1, Math.floor(Number(st.cnt) || 1));
      let isSel = String(st.uid) === String(_rsOrimSelStoneUid);
      let sUidEnc = _rsEscHtml(String(st.uid || ''));
      let pShort = _rsOrimPartShort(meta);
      let pillHtml = isExclForHost
        ? `<span class="orim-st-pill is-ex">★專</span>`
        : (canUpgrade
          ? `<span class="orim-st-pill is-up">▲${pShort}</span>`
          : (cmp === 'add'
            ? `<span class="orim-st-pill is-eq">＋${pShort}</span>`
            : (cmp === 'down'
              ? `<span class="orim-st-pill is-down">▼${pShort}</span>`
              : `<span class="orim-st-pill">${pShort}</span>`)));
      let brText = st.relicStar ? `★${st.relicStar}` : (cnt > 1 ? `×${cnt}` : '');
      return `<button type="button" class="orim-st-tile${isSel ? ' is-selected' : ''}" style="--orim-q:${qm.color};" data-uid="${sUidEnc}" onclick="window._rsOrimSelectStone(this.dataset.uid)" title="${_rsEscHtml(`[T${meta.tier || 1}] ${meta.stoneName} (${eff}%)`)}">
        ${pillHtml}
        <span class="orim-st-pct" style="color:${qm.color};">${eff}%</span>
        ${ico ? `<img src="${ico}" class="orim-st-ico" onerror="this.style.display='none';" alt="">` : ''}
        <span class="orim-st-bot">T${meta.tier || 1}${st.lock ? '🔒' : ''}</span>
        ${brText ? `<span class="orim-st-cnt">${brText}</span>` : ''}
        <span class="orim-st-qbar"></span>
      </button>`;
    }).join('') : `<div class="orim-empty">沒有符合篩選條件的${invSrc === 'wh' ? '共用倉庫' : '背包'}遺物石。</div>`;

  let detailInner = _rsRenderOrimDetailInner(selH, fit, shards, false, sourceStones);

  if (_rsIsMobileUi() && _rsOrimSheetOpen && typeof document !== 'undefined') {
    let sheet = document.getElementById('orim-detail-sheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.id = 'orim-detail-sheet';
      sheet.onclick = (ev) => { if (ev.target === sheet) _rsCloseOrimSheet(); };
      document.body.appendChild(sheet);
    }
    sheet.innerHTML = `<div class="orim-sheet-card">${_rsRenderOrimDetailInner(selH, fit, shards, true, sourceStones)}</div>`;
  } else if (!_rsForgeSheetOpen) {
    _rsCloseOrimSheet();
  }

  return `${sixDragonsHtml}${lastDiffHtml}
    <div class="orim-layout">
      <section class="orim-col orim-col-eq">
        <div class="orim-sec-title">身上裝備孔位</div>
        <div id="orim-eq-scroll" class="orim-eq-scroll"><div class="orim-eq-grid">${eqTiles}</div></div>
      </section>
      <section class="orim-col orim-col-pool">
        <div class="orim-toolbar">
          <div class="orim-src-tabs">
            <button type="button" class="orim-src-tab${invSrc === 'bag' ? ' is-active' : ''}" onclick="window._rsOrimSetInvSource('bag')">🎒 背包 (${bagInv.length})</button>
            <button type="button" class="orim-src-tab${invSrc === 'wh' ? ' is-active' : ''}" onclick="window._rsOrimSetInvSource('wh')">🏦 共用倉庫 (${whInfo.ok ? whInfo.items.length : '!'})</button>
          </div>
          <div class="orim-filter-row">${tierRow}<span class="orim-sep">|</span>${slotRow}${exclBtn}</div>
          ${partRow}
          <div class="orim-filter-row">
            <input id="rs-art-search" type="search" class="orim-search" value="${_rsEscHtml(_rsArtSearch)}" placeholder="搜尋石名／能力..." oninput="if(!event.isComposing)window._rsSetArtSearch(this.value)" oncompositionend="window._rsSetArtSearch(this.value)">
            <select class="orim-sort" onchange="window._rsSetArtSort(this.value)">
              <option value="pct_desc"${_rsArtSort === 'pct_desc' ? ' selected' : ''}>效能%↓</option>
              <option value="pct_asc"${_rsArtSort === 'pct_asc' ? ' selected' : ''}>效能%↑</option>
              <option value="tier_desc"${_rsArtSort === 'tier_desc' ? ' selected' : ''}>階級↓</option>
              <option value="star_desc"${_rsArtSort === 'star_desc' ? ' selected' : ''}>星級↓</option>
            </select>
            <button type="button" class="orim-pill${_rsOrimStatus === 'all' ? ' is-active' : ''}" onclick="window._rsOrimSetStatus('all')">全部 <span class="orim-cnt">${cntAll}</span></button>
            <button type="button" class="orim-pill${_rsOrimStatus === 'upgrade' ? ' is-active' : ''}" onclick="window._rsOrimSetStatus('upgrade')">▲可升 <span class="orim-cnt">${cntUpg}</span></button>
            <button type="button" class="orim-pill${_rsOrimStatus === 'install' ? ' is-active' : ''}" onclick="window._rsOrimSetStatus('install')">＋可裝 <span class="orim-cnt">${cntIns}</span></button>
          </div>
        </div>
        <div id="rs-inv-list-scroll" class="orim-pool-scroll"><div class="orim-stone-grid">${stoneTiles}</div></div>
      </section>
      <aside class="orim-col orim-col-detail">${detailInner}</aside>
    </div>`;
}

let _rsCodexFilter = 'all'; // 'all' | 'active' | 'ready' | 'inactive'
let _rsCodexSubTab = 'dragons'; // 'dragons' | 'exclusive'
window._rsCodexSetFilter = f => { _rsCodexFilter = String(f || 'all'); renderRelicArtisanUI(); };
window._rsCodexSetSubTab = t => { _rsCodexSubTab = (t === 'exclusive') ? 'exclusive' : 'dragons'; renderRelicArtisanUI(); };

// 工作區 ⑤：遺物共鳴圖鑑（🐉 六龍遺物石共鳴 ＋ ⭐ 22 組專屬古物昇華；未達成灰字、組合成功轉亮黃字）
function _rsRenderArtisanCodexWorkspace(qLower) {
  let sd = (typeof rsGetSixDragonsStatus === 'function' && typeof player !== 'undefined')
    ? rsGetSixDragonsStatus(player)
    : { count: 0, lit: [], tier: 0 };

  let eqStoneIds = new Set();
  let eqPairMap = new Map(); // stoneId -> { host, stone }
  let eqItemIds = new Set();
  if (typeof player !== 'undefined' && player && player.eq) {
    for (let sl in player.eq) {
      let host = player.eq[sl];
      if (!host) continue;
      eqItemIds.add(host.id);
      if (Array.isArray(host.relicStones)) {
        host.relicStones.forEach(st => {
          if (!st || !RELIC_STONE_META[st.id]) return;
          eqStoneIds.add(st.id);
          let meta = RELIC_STONE_META[st.id];
          if (meta.exclusiveTargets && meta.exclusiveTargets.includes(host.id)) {
            eqPairMap.set(st.id, { host, stone: st });
          }
        });
      }
    }
  }
  let ownedIds = new Set(eqItemIds);
  eqStoneIds.forEach(id => ownedIds.add(id));
  const _addOwnedRec = (it) => {
    if (!it) return;
    if (it.id) ownedIds.add(it.id);
    if (Array.isArray(it.relicStones)) it.relicStones.forEach(s => { if (s && s.id) ownedIds.add(s.id); });
  };
  if (typeof player !== 'undefined' && player && Array.isArray(player.inv)) {
    player.inv.forEach(_addOwnedRec);
  }
  try {
    if (typeof loadWarehouse === 'function') {
      let w = loadWarehouse();
      if ((typeof _whLoadOk === 'undefined' || _whLoadOk) && w && Array.isArray(w.items)) {
        w.items.forEach(_addOwnedRec);
      }
    }
  } catch (e) {}

  // 左欄：🐉 六龍遺物石共鳴
  let dragonCardsHtml = RELIC_SIX_DRAGONS_SET.map(dr => {
    let isLit = sd.lit.includes(dr.key);
    let stoneChips = dr.ids.map(sid => {
      let m = RELIC_STONE_META[sid];
      let ico = _rsGetStoneIconUrl(sid);
      let isEq = eqStoneIds.has(sid);
      let isOwn = ownedIds.has(sid);
      let stCls = isEq ? 'is-eq' : (isOwn ? 'is-own' : 'is-none');
      let stTxt = isEq ? '已鑲' : (isOwn ? '持有' : '未持');
      return `<div class="orim-codex-stone-chip ${stCls}" title="${_rsEscHtml(m ? m.stoneName : sid)}">
        ${ico ? `<img src="${ico}" onerror="this.style.display='none';" alt="">` : ''}
        <span class="orim-codex-chip-name">${_rsEscHtml(m ? m.stoneName.replace(/遺物石$/, '') : sid)}</span>
        <span class="orim-codex-chip-tag">${stTxt}</span>
      </div>`;
    }).join('');
    return `<div class="orim-codex-dragon${isLit ? ' is-lit' : ''}" style="--dr-c:${dr.color};">
      <div class="orim-codex-dragon-hdr">
        <span style="color:${isLit ? dr.color : '#94a3b8'};font-weight:800;">🐉 ${dr.name}・${dr.full}</span>
        <span class="text-[10px] font-bold ${isLit ? 'text-yellow-300' : 'text-slate-500'}">${isLit ? '✓ 已點亮' : '未點亮'}</span>
      </div>
      <div class="orim-codex-dragon-stones">${stoneChips}</div>
    </div>`;
  }).join('');

  const tierRow = (req, title, desc) => {
    let ok = sd.count >= req;
    return `<div class="orim-codex-tier${ok ? ' is-active' : ''}">
      <div class="orim-codex-tier-txt"><b>${title}：</b>${desc}</div>
      <span class="orim-codex-tier-badge">${ok ? '✓ 已啟動' : `未達成 (${sd.count}/${req})`}</span>
    </div>`;
  };
  let dragonTiersHtml = `<div class="orim-codex-tiers">
    <div class="text-xs font-bold text-slate-300 mb-1">階梯共鳴效果（未達成灰字 ➔ 達成亮黃字）</div>
    ${tierRow(2, '2龍共鳴', '全六圍 +2・四抗 +10・全命中 +5')}
    ${tierRow(4, '4龍共鳴', '全傷害 +8%・無視硬皮 +8・DR +6・HP +300')}
    ${tierRow(6, '6龍覺醒', '普攻觸發【六龍滅世吐息】（全場三連元素真傷共鳴波）')}
  </div>`;

  // 右欄：⭐ 22 組專屬古物昇華・神話共鳴
  let exclKeys = Object.keys(RELIC_EXCLUSIVE_SPECS || {});
  let exclList = exclKeys.map(stoneId => {
    let spec = RELIC_EXCLUSIVE_SPECS[stoneId];
    let meta = RELIC_STONE_META[stoneId];
    let activePair = eqPairMap.get(stoneId) || null;
    let isActive = !!activePair;
    let validTargets = (spec.targets || []).filter(tid => typeof DB !== 'undefined' && DB.items && DB.items[tid]);
    let hasStone = ownedIds.has(stoneId);
    let hasTarget = validTargets.some(tid => ownedIds.has(tid));
    let isReady = !isActive && hasStone && hasTarget;
    let status = isActive ? 'active' : (isReady ? 'ready' : 'inactive');

    let sampleTargetId = activePair ? activePair.host.id : validTargets[0];
    let sampleStone = activePair ? activePair.stone : { id: stoneId, relicPowerPct: 50, relicStar: 0 };
    let asc = (sampleTargetId && typeof rsComputeExclusiveAscension === 'function')
      ? rsComputeExclusiveAscension({ id: sampleTargetId }, sampleStone)
      : null;
    let targetNames = validTargets.map(tid => (DB.items[tid] && DB.items[tid].n) || tid);
    let targetIco = (sampleTargetId && DB.items[sampleTargetId] && typeof getIconUrl === 'function') ? getIconUrl(DB.items[sampleTargetId]) : '';
    let stoneIco = _rsGetStoneIconUrl(stoneId);
    return { stoneId, spec, meta, status, isActive, isReady, asc, targetNames, targetIco, stoneIco, activePair };
  });

  let cntAll = exclList.length;
  let cntAct = exclList.filter(x => x.isActive).length;
  let cntRdy = exclList.filter(x => x.isReady).length;
  let cntOff = cntAll - cntAct - cntRdy;

  let filteredExcl = exclList.filter(x => {
    if (_rsCodexFilter === 'active' && !x.isActive) return false;
    if (_rsCodexFilter === 'ready' && !x.isReady) return false;
    if (_rsCodexFilter === 'inactive' && (x.isActive || x.isReady)) return false;
    if (qLower) {
      let hay = `${x.spec.name || ''} ${x.meta ? x.meta.stoneName : ''} ${x.targetNames.join(' ')} ${x.asc ? x.asc.summary : ''}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });
  filteredExcl.sort((a, b) => (b.isActive - a.isActive) || (b.isReady - a.isReady));

  let exclCardsHtml = filteredExcl.length ? filteredExcl.map(x => {
    let badge = x.isActive
      ? '<span class="orim-codex-badge is-active">✨ 已啟動</span>'
      : (x.isReady ? '<span class="orim-codex-badge is-ready">🎒 可啟動</span>' : '<span class="orim-codex-badge">未達成</span>');
    let descText = x.asc
      ? (x.isActive ? `古物昇華已啟動（實效）：${x.asc.summary}` : `古物昇華（50%基準）：${x.asc.summary}`)
      : '將專屬遺物石鑲嵌至對應裝備即可啟動古物昇華・神話共鳴。';
    let targetLabel = x.targetNames.join(' / ');
    return `<div class="orim-codex-card${x.isActive ? ' is-active' : ''}">
      <div class="orim-codex-card-head">
        <div class="orim-codex-pair">
          ${x.stoneIco ? `<img src="${x.stoneIco}" class="orim-codex-ico" onerror="this.style.display='none';" alt="">` : ''}
          <span class="text-slate-500 font-bold text-xs">＋</span>
          ${x.targetIco ? `<img src="${x.targetIco}" class="orim-codex-ico" onerror="this.style.display='none';" alt="">` : ''}
          <div class="min-w-0">
            <div class="orim-codex-name">${_rsEscHtml(x.meta ? x.meta.stoneName : x.spec.name)}</div>
            <div class="orim-codex-target">對應裝備：${_rsEscHtml(targetLabel || '專屬裝備')}</div>
          </div>
        </div>
        ${badge}
      </div>
      <div class="orim-codex-desc">${_rsEscHtml(descText)}</div>
    </div>`;
  }).join('') : `<div class="orim-empty">沒有符合篩選條件的專屬共鳴組合。</div>`;

  let mobSubTabs = `<div class="orim-dism-subtabs">
    <button type="button" class="orim-src-tab${_rsCodexSubTab === 'dragons' ? ' is-active' : ''}" onclick="window._rsCodexSetSubTab('dragons')">🐉 六龍共鳴 (${sd.count}/6)</button>
    <button type="button" class="orim-src-tab${_rsCodexSubTab === 'exclusive' ? ' is-active' : ''}" onclick="window._rsCodexSetSubTab('exclusive')">⭐ 專屬昇華 (${cntAct}/${cntAll})</button>
  </div>`;

  return `${mobSubTabs}
    <div class="orim-codex-layout" data-subtab="${_rsCodexSubTab}">
      <section class="orim-col orim-codex-col-dragons">
        <div class="orim-sec-title">🐉 六龍遺物石共鳴（${sd.count}/6 已點亮）</div>
        <div class="orim-pool-scroll">
          <div class="orim-codex-dragon-grid">${dragonCardsHtml}</div>
          ${dragonTiersHtml}
        </div>
      </section>
      <section class="orim-col orim-codex-col-excl">
        <div class="orim-toolbar">
          <div class="orim-sec-title">⭐ 專屬古物昇華・神話共鳴（${cntAct}/${cntAll} 已啟動）</div>
          <div class="orim-filter-row">
            <button type="button" class="orim-pill${_rsCodexFilter === 'all' ? ' is-active' : ''}" onclick="window._rsCodexSetFilter('all')">全部 <span class="orim-cnt">${cntAll}</span></button>
            <button type="button" class="orim-pill${_rsCodexFilter === 'active' ? ' is-active' : ''}" onclick="window._rsCodexSetFilter('active')">✨ 已啟動 <span class="orim-cnt">${cntAct}</span></button>
            <button type="button" class="orim-pill${_rsCodexFilter === 'ready' ? ' is-active' : ''}" onclick="window._rsCodexSetFilter('ready')">🎒 可啟動 <span class="orim-cnt">${cntRdy}</span></button>
            <button type="button" class="orim-pill${_rsCodexFilter === 'inactive' ? ' is-active' : ''}" onclick="window._rsCodexSetFilter('inactive')">未達成 <span class="orim-cnt">${cntOff}</span></button>
            <input id="rs-art-search" type="search" class="orim-search" value="${_rsEscHtml(_rsArtSearch)}" placeholder="搜尋遺物石或裝備名稱..." oninput="if(!event.isComposing)window._rsSetArtSearch(this.value)" oncompositionend="window._rsSetArtSearch(this.value)">
          </div>
        </div>
        <div id="rs-inv-list-scroll" class="orim-pool-scroll"><div class="orim-codex-grid">${exclCardsHtml}</div></div>
      </section>
    </div>`;
}

function renderRelicArtisanUI(targetContainer) {
  let container = targetContainer || document.getElementById('npc-interaction-content') || document.getElementById('interaction-content');
  if (!container) return;
  if (container.id === 'interaction-content') _rsApplyWideModal(true);
  let searchEl = (typeof document !== 'undefined') ? document.getElementById('rs-art-search') : null;
  let hadSearchFocus = !!(typeof document !== 'undefined' && searchEl && document.activeElement === searchEl);
  let selStart = hadSearchFocus ? searchEl.selectionStart : null;
  let selEnd = hadSearchFocus ? searchEl.selectionEnd : null;
  let prevInvScrollEl = (typeof document !== 'undefined') ? document.getElementById('rs-inv-list-scroll') : null;
  let prevInvScrollTop = prevInvScrollEl ? prevInvScrollEl.scrollTop : 0;

  let shards = rsCountShards();
  let autoTh = Math.max(0, Math.floor(Number(player.rsAutoDismantleBelow) || 0));
  let qLower = (_rsArtSearch || '').trim().toLowerCase();

  if (_rsNpcTab === 'mods' || _rsNpcTab === 'fusion' || _rsNpcTab === 'corrupt') _rsNpcTab = 'refine';
  if (_rsNpcTab === 'exchange') _rsNpcTab = 'dismantle';
  const isForge = (_rsNpcTab === 'refine');
  const isShards = (_rsNpcTab === 'dismantle');
  const navTabBtn = (targetTab, active, title) => `<button type="button" role="tab" onclick="window._rsSwitchArtisanTab('${targetTab}')" aria-selected="${active ? 'true' : 'false'}" class="rs-nav-btn ${active ? 'is-active' : ''}">
    <span class="rs-nav-title">${title}</span>
  </button>`;

  let bannerHtml = '';
  if (_rsArtBanner && _rsArtBanner.title) {
    let tCls = _rsArtBanner.tone === 'err' ? 'tone-err' : (_rsArtBanner.tone === 'warn' ? 'tone-warn' : 'tone-ok');
    bannerHtml = `<div class="rs-banner ${tCls}">
      <div><b>${_rsEscHtml(_rsArtBanner.title)}</b>${_rsArtBanner.detail ? `<div class="text-[11px] opacity-95 mt-0.5">${_rsArtBanner.detail}</div>` : ''}</div>
      <button onclick="window._rsClearArtBanner()" class="text-slate-200 hover:text-white px-1 font-bold">✕</button>
    </div>`;
  }

  let dupWarnHtml = '';
  if (player && player._rsCombat && Array.isArray(player._rsCombat.dupWarnings) && player._rsCombat.dupWarnings.length) {
    dupWarnHtml = `<div class="p-2 rounded bg-amber-950/60 border border-amber-500 text-xs text-amber-200">
      ⚠️ <b>全身唯一原則提醒（偵測到重複項目已自動略過，僅保留效能最高者生效）：</b><br>${player._rsCombat.dupWarnings.slice(0, 4).map(w => '・' + _rsEscHtml(w)).join('<br>')}
    </div>`;
  }

  let guideHtml = _rsArtGuideOpen ? `<div class="rs-guide-box">
    <div class="flex items-center justify-between mb-1">
      <b class="text-amber-300 text-xs">📖 遺物製作流程（點步驟直接切換）</b>
      <button type="button" onclick="window._rsToggleGuide(false)" class="text-slate-400 hover:text-white text-xs px-1">✕</button>
    </div>
    <div class="rs-guide-steps">
      <div class="rs-guide-step cursor-pointer" onclick="window._rsSwitchArtisanTab('socket')"><b class="text-amber-300">鑲嵌</b><br>選裝備孔位裝上石頭，隨時可預覽與安全拆石。</div>
      <div class="rs-guide-step cursor-pointer" onclick="window._rsSwitchArtisanTab('refine')"><b class="text-purple-300">洗練</b><br>重骰衝 50% 滿值（滿後可赴亞丁突破至 70%）。</div>
      <div class="rs-guide-step cursor-pointer" onclick="window._rsSwitchArtisanTab('dismantle')"><b class="text-cyan-300">分解</b><br>將多餘遺物石轉成遺物碎片。</div>
      <div class="rs-guide-step cursor-pointer" onclick="window._rsSwitchArtisanTab('presets')"><b class="text-emerald-300">方案</b><br>儲存掛機／打王／坦裝 3 組配置一鍵快切。</div>
    </div>
  </div>` : '';

  let bodyHtml = '';
  if (_rsNpcTab === 'socket') bodyHtml = _rsRenderOrimSocketWorkspace(qLower, shards);
  else if (isForge) bodyHtml = _rsRenderArtisanForgeWorkspace(qLower, shards);
  else if (isShards) bodyHtml = _rsRenderArtisanShardsWorkspace(qLower, autoTh);
  else if (_rsNpcTab === 'codex') bodyHtml = _rsRenderArtisanCodexWorkspace(qLower);
  else bodyHtml = _rsRenderArtisanPresetsWorkspace();

  container.innerHTML = `<div class="p-2 rs-artisan-root">
    <div class="rs-header-bar">
      <div class="flex items-center gap-1.5 min-w-0">
        <span class="text-sm font-bold text-amber-200 truncate">💎 歐林</span>
        <button type="button" onclick="window._rsToggleGuide(${!_rsArtGuideOpen})" class="rs-info-btn ${_rsArtGuideOpen ? 'is-on' : ''}" title="顯示／隱藏流程說明">ⓘ</button>
      </div>
      <div class="rs-res-pill">
        <span>💎 <b class="text-cyan-300">${shards.toLocaleString()}</b></span>
        <span class="text-slate-600">|</span>
        <span>💰 <b class="text-amber-300">${(player.gold || 0) >= 1e8 ? ((player.gold || 0) / 1e8).toFixed(1) + '億' : ((player.gold || 0) >= 1e4 ? Math.floor((player.gold || 0) / 1e4).toLocaleString() + '萬' : (player.gold || 0).toLocaleString())}</b></span>
        ${!isShards ? `<button type="button" onclick="window._rsSwitchArtisanTab('dismantle')" class="btn px-1.5 py-0.5 text-[11px] bg-slate-700 hover:bg-slate-600 border-slate-500 text-cyan-200 font-bold" title="去分解遺物石">＋</button>` : ''}
      </div>
    </div>
    <div class="rs-nav-tabs" role="tablist">
      ${navTabBtn('socket',    _rsNpcTab === 'socket', '💎 鑲嵌')}
      ${navTabBtn('refine',    isForge,                '⚒️ 洗練')}
      ${navTabBtn('dismantle', isShards,               '♻️ 分解')}
      ${navTabBtn('presets',   _rsNpcTab === 'presets','📋 方案')}
      ${navTabBtn('codex',     _rsNpcTab === 'codex',  '📖 共鳴圖鑑')}
    </div>
    ${guideHtml}
    ${bannerHtml}
    ${dupWarnHtml}
    ${bodyHtml}
  </div>`;

  if (prevInvScrollTop > 0) {
    let nextInvScrollEl = (typeof document !== 'undefined') ? document.getElementById('rs-inv-list-scroll') : null;
    if (nextInvScrollEl) nextInvScrollEl.scrollTop = prevInvScrollTop;
  }
  if (hadSearchFocus) {
    let nextSearch = document.getElementById('rs-art-search');
    if (nextSearch) {
      nextSearch.focus();
      if (selStart != null && selEnd != null) {
        try { nextSearch.setSelectionRange(selStart, selEnd); } catch (_) {}
      }
    }
  }
}

// UI 事件轉發
window._rsSwitchArtisanTab = t => { _rsNpcTab = t || 'socket'; _rsPendingConfirm = null; _rsInvDrawerOpen = false; _rsInvPendingOverwrite = null; _rsPendingNamedAdd = null; _rsNamedPreviewOpen = false; _rsCloseOrimSheet(); renderRelicArtisanUI(); };
window._rsToggleGuide = open => { _rsArtGuideOpen = !!open; renderRelicArtisanUI(); };
window._rsClearArtBanner = () => { _rsArtBanner = null; renderRelicArtisanUI(); };
window._rsSetArtSearch = v => {
  _rsArtSearch = v || '';
  let prev = (typeof document !== 'undefined') ? document.getElementById('rs-art-search') : null;
  let pos = prev && typeof prev.selectionStart === 'number' ? prev.selectionStart : null;
  renderRelicArtisanUI();
  let next = (typeof document !== 'undefined') ? document.getElementById('rs-art-search') : null;
  if (next && typeof next.focus === 'function') {
    next.focus();
    if (pos != null && typeof next.setSelectionRange === 'function') {
      try { next.setSelectionRange(pos, pos); } catch (e) {}
    }
  }
};
window._rsSetArtFilter = f => { _rsArtFilter = f || 'all'; renderRelicArtisanUI(); };
window._rsSetArtTierFilter = t => { let n = Number(t) || 0; _rsArtTierFilter = (_rsArtTierFilter === n && n > 0) ? 0 : n; renderRelicArtisanUI(); };
window._rsSetArtTagFilter = tag => { _rsArtTagFilter = (!tag || _rsArtTagFilter === tag) ? null : tag; renderRelicArtisanUI(); };
window._rsSetArtSort = s => { _rsArtSort = s || 'tier_desc'; renderRelicArtisanUI(); };
window._rsResetArtFilters = () => { _rsArtSearch = ''; _rsArtFilter = 'all'; _rsArtTierFilter = 0; _rsArtTagFilter = null; renderRelicArtisanUI(); };
window._rsSelectHost = uid => { _rsSelHostUid = uid; _rsReplaceIdx = 0; _rsPreviewStoneUid = null; _rsPendingConfirm = null; renderRelicArtisanUI(); };
window._rsSelectReplaceIdx = idx => { _rsReplaceIdx = Math.max(0, parseInt(idx, 10) || 0); _rsPendingConfirm = null; renderRelicArtisanUI(); };
window._rsSelectPreviewStone = uid => { _rsPreviewStoneUid = uid; renderRelicArtisanUI(); };
window._rsClearLastDiff = () => { _rsLastSocketDiff = null; renderRelicArtisanUI(); };
window._rsSelectForgeStone = uid => { _rsSyncForgeSelection(uid); renderRelicArtisanUI(); };
window._rsSelectRefine = uid => { _rsSyncForgeSelection(uid); renderRelicArtisanUI(); };
window._rsJumpRefine = uid => { _rsSyncForgeSelection(uid); _rsNpcTab = 'refine'; renderRelicArtisanUI(); };
window._rsCancelPendingAction = () => { _rsPendingConfirm = null; renderRelicArtisanUI(); };
window._rsConfirmPendingAction = () => {
  let pc = _rsPendingConfirm;
  _rsPendingConfirm = null;
  if (!pc) { renderRelicArtisanUI(); return; }
  if (pc.type === 'overwrite') window._rsArtisanSocket(pc.hostUid, pc.stUid, pc.replaceIdx);
  else renderRelicArtisanUI();
};
window._rsToggleStoneLock = uid => {
  let s = rsFindStoneByUid(uid);
  if (s && s.stone) {
    s.stone.lock = !s.stone.lock;
    if (!s.stone.lock) { delete s.stone._rsPresetLock; delete s.stone._rsPresetAutoLock; delete s.stone._rsSeenAt; }
    let m = RELIC_STONE_META[s.stone.id];
    let inPreset = rsIsUidInSavedPresets(s.stone.uid);
    if (!s.stone.lock && _rsDismSelUids) { /* keep user control */ }
    if (s.stone.lock && _rsDismSelUids) _rsDismSelUids.delete(String(s.stone.uid));
    _rsArtBanner = (!s.stone.lock && inPreset)
      ? { tone: 'warn', title: `⚠️ 已解鎖方案遺物石【${m ? m.stoneName : s.stone.id}】，關聯方案已判定保存失效！`, detail: '如需恢復方案，請重新上鎖並至「📋 方案」重新儲存。' }
      : { tone: 'ok', title: `${s.stone.lock ? '🔒 已上鎖保護' : '🔓 已解除上鎖'}【${m ? m.stoneName : s.stone.id}】` };
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof saveGame === 'function') saveGame();
  }
  renderRelicArtisanUI();
};
window._rsToggleWhStoneLock = uid => {
  if (typeof mapState !== 'undefined' && mapState && mapState.current && !String(mapState.current).startsWith('town_')) {
    _rsArtBanner = { tone: 'err', title: '❌ 離開安全區後無法切換共用倉庫鎖定狀態' };
    renderRelicArtisanUI();
    return;
  }
  if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') return;
  let w = loadWarehouse();
  if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) {
    _rsArtBanner = { tone: 'err', title: '❌ 共用倉庫讀取失敗，無法切換鎖定狀態' };
    renderRelicArtisanUI();
    return;
  }
  let st = (w.items || []).find(i => i && String(i.uid) === String(uid));
  if (!st) return;
  st.lock = !st.lock;
  if (!st.lock) { delete st._rsPresetLock; delete st._rsPresetAutoLock; delete st._rsSeenAt; }
  if (!saveWarehouse(w)) {
    _rsArtBanner = { tone: 'err', title: '❌ 共用倉庫寫入失敗' };
    renderRelicArtisanUI();
    return;
  }
  let m = RELIC_STONE_META[st.id];
  let inPreset = rsIsUidInSavedPresets(st.uid);
  _rsArtBanner = (!st.lock && inPreset)
    ? { tone: 'warn', title: `⚠️ 已解鎖倉庫方案遺物石【${m ? m.stoneName : st.id}】，關聯方案已判定保存失效！` }
    : { tone: 'ok', title: `${st.lock ? '🔒 已上鎖倉庫石' : '🔓 已解鎖倉庫石'}【${m ? m.stoneName : st.id}】` };
  renderRelicArtisanUI();
};
window._rsDoFreeReturnConflict = (hUid, idx) => {
  let r = rsFreeReturnConflictStone(hUid, idx);
  if (r.ok) {
    let m = r.stone && RELIC_STONE_META[r.stone.id];
    _rsArtBanner = { tone: 'ok', title: `🆓 已免費無損退回衝突石【${m ? m.stoneName : ''}】至背包（0 碎片／0 金幣）` };
  } else {
    _rsArtBanner = { tone: 'err', title: `❌ 免費退石失敗：${r.reason}` };
  }
  renderRelicArtisanUI();
};
window._rsTryArtisanSocket = (hUid, sUid, rIdx) => {
  let h = _rsFindHostEquip(hUid), s = rsFindStoneByUid(sUid);
  let oldSt = (h && h.item && Array.isArray(h.item.relicStones) && rIdx >= 0) ? h.item.relicStones[rIdx] : null;
  if (oldSt) {
    if (oldSt.lock) {
      _rsArtBanner = { tone: 'err', title: `🔒 孔位 ${rIdx + 1} 舊石處於「上鎖保護」狀態，禁止覆蓋（請先解鎖或使用安全拆石）` };
      renderRelicArtisanUI();
      return;
    }
    let eff = rsEffectivePowerPct(oldSt);
    let oldM = RELIC_STONE_META[oldSt.id], newM = s ? RELIC_STONE_META[s.stone.id] : null;
    // 全部免費覆蓋一律進入二次確認，避免手滑永久銷毀舊石
    _rsPendingConfirm = {
      type: 'overwrite', hostUid: hUid, stUid: sUid, replaceIdx: rIdx,
      oldName: `${oldM ? oldM.stoneName : oldSt.id} (${eff}%)`,
      newName: `${newM ? newM.stoneName : sUid} (${s ? rsEffectivePowerPct(s.stone) : 10}%)`
    };
    renderRelicArtisanUI();
    return;
  }
  window._rsArtisanSocket(hUid, sUid, rIdx);
};
window._rsDoSavePreset = idx => {
  let inp = (typeof document !== 'undefined') ? document.getElementById('rs-preset-name-' + idx) : null;
  let nm = null;
  if (inp && inp.value != null) nm = inp.value.trim() || `配置方案 ${idx + 1}`;
  else nm = (typeof prompt === 'function') ? prompt('輸入此遺物配置方案名稱：', `配置方案 ${idx + 1}`) : `配置方案 ${idx + 1}`;
  if (nm === null) return;
  let r = rsSavePreset(idx, nm);
  if (r.ok && r.preset) {
    _rsArtBanner = { tone: 'ok', title: `💾 已儲存方案 ${idx + 1}【${r.preset.name}】（共 ${r.preset.stoneCount} 顆遺物石）` };
  } else {
    _rsArtBanner = { tone: 'err', title: `❌ 儲存失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsDoLoadPreset = idx => {
  let r = rsLoadPreset(idx);
  if (r.ok) {
    _rsArtBanner = { tone: 'ok', title: `⚡ 已免費無損套用方案 ${idx + 1}`, detail: `成功鑲嵌 ${r.applied} 顆${r.missing > 0 ? `、缺少 ${r.missing} 顆` : ''}${r.blocked > 0 ? `、略過重複/不相容 ${r.blocked} 顆` : ''}` };
  } else {
    _rsArtBanner = { tone: 'err', title: `❌ 套用失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsDoClearPreset = idx => {
  rsClearPreset(idx);
  _rsArtBanner = { tone: 'warn', title: `🗑️ 已清除方案 ${idx + 1}` };
  renderRelicArtisanUI();
};
window._rsArtisanSocket = (hUid, sUid, rIdx, invSource) => {
  invSource = (invSource === 'wh') ? 'wh' : 'bag';
  _rsPendingConfirm = null;
  let snapBefore = rsCapturePlayerStatSnapshot();
  let h = _rsFindHostEquip(hUid);
  let s = _rsOrimFindStoneInSource(sUid, invSource);
  if (invSource === 'wh' && s && s.stone && s.stone.lock && typeof confirm === 'function') {
    let lm = RELIC_STONE_META[s.stone.id];
    let pWarn = rsIsUidInSavedPresets(s.stone.uid) ? '\n⚠️ 此石受方案保護，移出將使關聯方案判定失效！' : '';
    if (!confirm(`「${lm ? lm.stoneName : s.stone.id}」目前已上鎖 🔒（自共用倉庫取出）。${pWarn}\n確定要鑲嵌嗎？`)) { renderRelicArtisanUI(); return; }
  }
  let sName = (s && RELIC_STONE_META[s.stone.id]) ? `${RELIC_STONE_META[s.stone.id].stoneName} (${rsEffectivePowerPct(s.stone)}%)` : '';
  let tName = (h && DB.items[h.item.id]) ? DB.items[h.item.id].n : '';
  let r = rsSocketStone(hUid, sUid, rIdx, invSource);
  if (r.ok) {
    let snapAfter = rsCapturePlayerStatSnapshot();
    _rsLastSocketDiff = { actionLabel: rIdx >= 0 ? '覆蓋鑲嵌' : '鑲嵌', stoneName: sName, targetName: tName, rows: _rsDiffSnapshots(snapBefore, snapAfter) };
    _rsArtBanner = { tone: 'ok', title: `💎 ${rIdx >= 0 ? '覆蓋鑲嵌' : '鑲嵌'}成功：【${sName}】➔【${tName}】`, detail: r.isExclusiveMatch ? '⭐ 已觸發【古物昇華・神話共鳴】！' : '' };
    _rsPreviewStoneUid = null;
    _rsOrimSelStoneUid = null;
    _rsCloseOrimSheet();
  } else {
    _rsArtBanner = { tone: 'err', title: `❌ 鑲嵌失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsDoUnsocket = (hUid, idx) => {
  _rsPendingConfirm = null;
  let snapBefore = rsCapturePlayerStatSnapshot();
  let h = _rsFindHostEquip(hUid);
  let oldSt = (h && Array.isArray(h.item.relicStones)) ? h.item.relicStones[idx] : null;
  let sName = (oldSt && RELIC_STONE_META[oldSt.id]) ? `${RELIC_STONE_META[oldSt.id].stoneName} (${rsEffectivePowerPct(oldSt)}%)` : '';
  let tName = (h && DB.items[h.item.id]) ? DB.items[h.item.id].n : '';
  let r = rsSafeUnsocketStone(hUid, idx);
  if (r.ok) {
    let snapAfter = rsCapturePlayerStatSnapshot();
    _rsLastSocketDiff = { actionLabel: '安全拆石', stoneName: sName, targetName: tName, rows: _rsDiffSnapshots(snapBefore, snapAfter) };
    _rsArtBanner = { tone: 'ok', title: `🛡️ 安全拆石完成：【${sName}】已完整退回背包！` };
  } else {
    _rsArtBanner = { tone: 'err', title: `❌ 安全拆石失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsDoSafeReplace = (hUid, idx, sUid, invSource) => {
  invSource = (invSource === 'wh') ? 'wh' : 'bag';
  _rsPendingConfirm = null;
  let snapBefore = rsCapturePlayerStatSnapshot();
  let h = _rsFindHostEquip(hUid);
  let oldSt = (h && Array.isArray(h.item.relicStones)) ? h.item.relicStones[idx] : null;
  let newS = _rsOrimFindStoneInSource(sUid, invSource);
  if (invSource === 'wh' && newS && newS.stone && newS.stone.lock && typeof confirm === 'function') {
    let lm = RELIC_STONE_META[newS.stone.id];
    let pWarn = rsIsUidInSavedPresets(newS.stone.uid) ? '\n⚠️ 此石受方案保護，移出將使關聯方案判定失效！' : '';
    if (!confirm(`「${lm ? lm.stoneName : newS.stone.id}」目前已上鎖 🔒（自共用倉庫取出）。${pWarn}\n確定要用於安全替換嗎？`)) { renderRelicArtisanUI(); return; }
  }
  let oldName = (oldSt && RELIC_STONE_META[oldSt.id]) ? `${RELIC_STONE_META[oldSt.id].stoneName} (${rsEffectivePowerPct(oldSt)}%)` : '';
  let newName = (newS && RELIC_STONE_META[newS.stone.id]) ? `${RELIC_STONE_META[newS.stone.id].stoneName} (${rsEffectivePowerPct(newS.stone)}%)` : '';
  let tName = (h && DB.items[h.item.id]) ? DB.items[h.item.id].n : '';
  let r = rsSafeReplaceStone(hUid, idx, sUid, invSource);
  if (r.ok) {
    let snapAfter = rsCapturePlayerStatSnapshot();
    _rsLastSocketDiff = { actionLabel: '安全替換', stoneName: `${oldName} ➔ ${newName}`, targetName: tName, rows: _rsDiffSnapshots(snapBefore, snapAfter) };
    _rsArtBanner = { tone: 'ok', title: `🔁 安全替換完成：已退回【${oldName}】並裝上【${newName}】（扣除 💎${r.cost.shards}、💰${r.cost.gold.toLocaleString()}）`, detail: r.isExclusiveMatch ? '⭐ 已觸發【古物昇華・神話共鳴】！' : '' };
    _rsOrimSelStoneUid = null;
    _rsCloseOrimSheet();
  } else {
    _rsArtBanner = { tone: 'err', title: `❌ 安全替換失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsDoDismantle = uid => {
  let r = rsDismantleStone(uid);
  if (r.ok) _rsArtBanner = { tone: 'ok', title: `♻️ 分解完成：獲得遺物碎片 ×${r.shards}！` };
  else {
    _rsArtBanner = { tone: 'err', title: `❌ 分解失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsBatchDismantle = lim => {
  let r = rsBatchDismantleBelow(lim);
  if (r.ok) _rsArtBanner = { tone: 'ok', title: `♻️ 批次分解完成：共分解 ${r.count} 顆低於 ${lim}% 石頭 ➔ 獲得遺物碎片 ×${r.shards}！` };
  else _rsArtBanner = { tone: 'warn', title: `目前背包沒有可分解的低於 ${lim}% 未上鎖遺物石` };
  renderRelicArtisanUI();
};
window._rsSetAutoDismantle = val => {
  player.rsAutoDismantleBelow = Math.max(0, Math.min(49, parseInt(val, 10) || 0));
  if (typeof state !== 'undefined' && state) state._rsAutoDismantleAt = (state.ticks || 0) + 600; // 設定後滿 1 分鐘才首次掃描
  _rsArtBanner = { tone: 'ok', title: player.rsAutoDismantleBelow > 0 ? `⚙️ 已設定：每 1 分鐘定期自動分解背包中低於 ${player.rsAutoDismantleBelow}% 未上鎖遺物石（掉落與離線回歸保留檢視緩衝）` : '⚙️ 已關閉掛機定期自動分解' };
  if (typeof saveGame === 'function') saveGame();
  renderRelicArtisanUI();
};
window._rsSetAutoKeepTier = val => {
  let n = Math.max(0, Math.min(4, parseInt(val, 10) || 0));
  player.rsAutoKeepTier = n;
  _rsArtBanner = { tone: 'ok', title: n === 4 ? '🛡️ 已設定：自動分解時保留 T4 傳說石' : (n === 3 ? '🛡️ 已設定：自動分解時保留 T3 以上（稀有／傳說）' : '⚙️ 已關閉高階石自動分解保護') };
  if (typeof saveGame === 'function') saveGame();
  renderRelicArtisanUI();
};
window._rsToggleAutoKeepFirst = checked => {
  player.rsAutoKeepFirst = !!checked;
  _rsArtBanner = { tone: 'ok', title: player.rsAutoKeepFirst ? '📖 已開啟：未收錄圖鑑首顆不自動分解' : '⚙️ 已關閉：未收錄圖鑑首顆保護' };
  if (typeof saveGame === 'function') saveGame();
  renderRelicArtisanUI();
};
window._rsDoRollRefine = uid => {
  let r = rsRollRefineStone(uid);
  if (r.ok) _rsArtBanner = { tone: 'ok', title: `🎲 重骰洗練完成：${r.oldPct}% ➔ 新數值 ${r.newPct}%（請於下方選擇套用或保留原值）` };
  else {
    _rsArtBanner = { tone: 'err', title: `❌ 洗練失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsConfirmRefine = (uid, acc) => {
  let r = rsConfirmRefineStone(uid, acc);
  if (r.ok) _rsArtBanner = { tone: 'ok', title: acc ? `✅ 已套用新效能：${r.finalPct}%` : `↩ 已保留原效能：${r.finalPct}%` };
  renderRelicArtisanUI();
};
window._rsDoForgeRefine = uid => {
  let r = rsDirectedForgeStone(uid);
  if (r.ok) _rsArtBanner = { tone: 'ok', title: `🔨 定向精鑄提升：${r.oldPct}% ➔ ${r.newPct}%（+${r.gain}%）` };
  else {
    _rsArtBanner = { tone: 'err', title: `❌ 定向精鑄失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsDoRollSubAffix = uid => {
  let r = rsRollSubAffixStone(uid);
  if (r.ok) _rsArtBanner = { tone: 'ok', title: '🍀 農圖機能 3 選 1 出爐！請於下方挑選套用或保留原機能。' };
  else {
    _rsArtBanner = { tone: 'err', title: `❌ 重洗機能失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};
window._rsConfirmSubAffix = (uid, key) => {
  let r = rsConfirmSubAffixStone(uid, key || null);
  if (r.ok) {
    let def = r.finalKey && RELIC_T12_SUB_AFFIXES[r.finalKey];
    _rsArtBanner = { tone: 'ok', title: r.applied ? `✅ 已套用新農圖機能：${def ? def.name : r.finalKey}` : `↩ 已保留原農圖機能：${def ? def.name : r.finalKey}` };
  }
  renderRelicArtisanUI();
};
window._rsDoExchange = (id, qty) => {
  let r = rsExchangeCurrencyForShards(id, qty);
  if (r.ok) _rsArtBanner = { tone: 'ok', title: `✨ 精煉兌換成功：獲得遺物碎片 ×${r.gainedShards}！` };
  else {
    _rsArtBanner = { tone: 'err', title: `❌ 兌換失敗：${r.reason}` };
    if (typeof logSys === 'function') logSys(`<span class="text-red-400">❌ ${r.reason}</span>`);
  }
  renderRelicArtisanUI();
};

// ----- 八、全裝備遺物石擴充執行引擎（Recompute／光環／未命中判定／受擊／擊殺／施法） -----
function rsHasFlag(ent, key) {
  return !!(ent && ent._rsCombat && ent._rsCombat.flags && ent._rsCombat.flags[key]);
}

function rsGetNum(ent, key, defVal = 0) {
  if (!ent || !ent._rsCombat || !ent._rsCombat.nums) return defVal;
  let v = ent._rsCombat.nums[key];
  return (v != null && v !== 0) ? v : defVal;
}

function rsGetMultNum(ent, key, defVal = 1) {
  if (!ent || !ent._rsCombat || !ent._rsCombat.multNums) return defVal;
  let v = ent._rsCombat.multNums[key];
  return (v != null && v > 0) ? v : defVal;
}

function rsGetSkillDmgMult(ent, skId) {
  if (!ent || !ent._rsCombat || !ent._rsCombat.skillDmgMultMap || !skId) return 1;
  return ent._rsCombat.skillDmgMultMap[skId] || 1;
}

function rsGetWeaponEle(ent) {
  return (ent && ent._rsCombat && ent._rsCombat.eleConvert) ? ent._rsCombat.eleConvert : null;
}

function rsGetRapidfireChance(ent) {
  if (!ent || !ent._rsCombat) return 0;
  return ent._rsCombat.rapidfire || 0;
}

function rsGetPierceConfig(ent) {
  if (!ent || !ent._rsCombat) return null;
  let rc = ent._rsCombat;
  if (!(rc.effSet.pierce || rc.flags.alsoPierce || rc.pierceChance > 0)) return null;
  let mu = rc.mults || [];
  let mainMult = 1, subMult = 1;
  for (const m of mu) {
    if (m.pierceMainMult > 1) mainMult = Math.max(mainMult, m.pierceMainMult);
    if (m.pierceSubMult > 0 && m.pierceSubMult < 1) subMult = Math.min(subMult, m.pierceSubMult);
  }
  return {
    chance: rc.pierceChance > 0 ? rc.pierceChance : 100,
    classicOk: !!rc.flags.classicOk,
    mainMult,
    subMult
  };
}

function rsGetCrushConfig(ent) {
  if (!ent || !ent._rsCombat) return null;
  let rc = ent._rsCombat;
  let isCrush = !!rc.effSet.crush;
  let heavyMult = 1;
  for (const m of rc.mults) { if (m.heavyMult > 1) heavyMult = Math.max(heavyMult, m.heavyMult); }
  return {
    isCrush,
    heavyRatePct: rc.heavyRatePct || 0,
    heavyMult,
    heavyBonusDmg: rc.nums.heavyBonusDmg || 0,
    classicOk: !!rc.flags.classicOk
  };
}

// Recompute 早段：注入所有鑲嵌的王魂傳奇（30 Boss 遺物）與 2/4/6 共鳴計數，並於 Phase 1 提前加總遺物石六圍（本體＋昇華＋T1/T2 全能覺醒）以連動 Phase 2 能力查表與 101~500 超越紅利
function rsSyncRecomputeEarly(p, d) {
  if (!p) return;
  let entries = _rsCollectEquippedStones(p);
  if (!p._bossPowerMap) p._bossPowerMap = {};
  let uniqIds = p._rsBossStoneIds = [];
  for (const item of entries) {
    let meta = item && item.stone && RELIC_STONE_META[item.stone.id];
    let bp = meta && meta.origProps && meta.origProps.bossLegendPower;
    if (bp && bp.key && !p._bossPowerMap[bp.key]) {
      p._bossPowerMap[bp.key] = DB.items[item.stone.id] || { bossLegendPower: bp };
      if (!uniqIds.includes(item.stone.id)) uniqIds.push(item.stone.id);
    }
  }
  let baseCnt = p._bossRelicSetCount || 0;
  let totalCnt = Math.min(6, baseCnt + uniqIds.length);
  if (totalCnt > baseCnt) {
    p._bossRelicSetCount = totalCnt;
    p._bossRelicSetTier = totalCnt >= 6 ? 3 : (totalCnt >= 4 ? 2 : (totalCnt >= 2 ? 1 : 0));
  }
  if (d) {
    entries.sort((a, b) => rsEffectivePowerPct(b.stone) - rsEffectivePowerPct(a.stone));
    let usedIds = new Set();
    let polyAllStatsSum = 0;
    let hasHighestAttrPlus = false;
    let hasMorphStone = false;
    let _addSix = (obj) => {
      if (!obj) return;
      if (obj.str) d.str += obj.str;
      if (obj.dex) d.dex += obj.dex;
      if (obj.con) d.con += obj.con;
      if (obj.int) d.int += obj.int;
      if (obj.wis) d.wis += obj.wis;
      if (obj.cha) d.cha += obj.cha;
    };
    for (const item of entries) {
      if (!item || !item.stone || !RELIC_STONE_META[item.stone.id]) continue;
      if (usedIds.has(item.stone.id)) continue;
      usedIds.add(item.stone.id);
      let sc = rsComputeScaledStone(item.stone, item.mult);
      if (sc && sc.stats) _addSix(sc.stats);
      if (sc && sc.specials) {
        if (sc.specials.polyAllStats) polyAllStatsSum += sc.specials.polyAllStats;
        if (sc.specials.highestAttrPlus) hasHighestAttrPlus = true;
        if (sc.specials.flameDkMorph || sc.specials.dantesMorph) hasMorphStone = true;
      }
      let sub = rsComputeSubAffixBonus(item.stone, item.mult);
      if (sub && sub.key === 'all_stats' && sub.val > 0) {
        let sv = sub.val;
        d.str += sv; d.dex += sv; d.con += sv; d.int += sv; d.wis += sv; d.cha += sv;
      }
      let asc = rsComputeExclusiveAscension(item.host, item.stone, item.mult);
      if (asc && asc.stats) _addSix(asc.stats);
    }
    // 🐉 v4.65.2 六龍共鳴 Phase 1 六圍注入（2 龍 +2、6 龍累計 +5，連動 Phase 2 能力查表）
    let _sdEarly = (typeof rsGetSixDragonsStatus === 'function') ? rsGetSixDragonsStatus(p) : null;
    if (_sdEarly && _sdEarly.count >= 2 && !p.classicMode) {
      let _sdSix = _sdEarly.count >= 6 ? 5 : 2;
      d.str += _sdSix; d.dex += _sdSix; d.con += _sdSix; d.int += _sdSix; d.wis += _sdSix; d.cha += _sdSix;
    }
    // 🐾 v4.65.10 變身全六圍（百變化身遺物石等）：Phase 1 注入，確保連動 HP/MP/近傷/遠傷/SP/AC/MR 等衍生值
    if (polyAllStatsSum > 0) {
      let _earlyPolyActive = !!(p._setPoly || hasMorphStone || (p.buffs && p.buffs.poly > 0 && p.poly && (typeof lrMorphWeaponCompatible !== 'function' || lrMorphWeaponCompatible(p.poly, p))));
      if (_earlyPolyActive) {
        d.str += polyAllStatsSum; d.dex += polyAllStatsSum; d.con += polyAllStatsSum;
        d.int += polyAllStatsSum; d.wis += polyAllStatsSum; d.cha += polyAllStatsSum;
      }
    }
    // 👕 v4.65.10 百變的透明內衣遺物石（highestAttrPlus）：最高六圍屬性 +1（並列皆加，未穿實體內衣時於 Phase 1 注入）
    if (hasHighestAttrPlus) {
      let _eqHasHap = !!(p.eq && Object.values(p.eq).some(e => e && DB.items[e.id] && DB.items[e.id].highestAttrPlus));
      if (!_eqHasHap) {
        let _mx = Math.max(d.str, d.dex, d.con, d.int, d.wis, d.cha);
        if (d.str === _mx) d.str += 1; if (d.dex === _mx) d.dex += 1; if (d.con === _mx) d.con += 1;
        if (d.int === _mx) d.int += 1; if (d.wis === _mx) d.wis += 1; if (d.cha === _mx) d.cha += 1;
      }
    }
    d._rsEarlySixStatsApplied = true;
  }
}

// =========================================================================
// 🐉 v4.65.2 六龍遺物石共鳴套裝（2/4/6 件）＋ 6 龍【六龍滅世吐息】全畫面持續攻擊
//   - 普通攻擊累積 10 次命中觸發，3 秒內分 3 波全場連環穿透吐息，結束後冷卻 10 秒
//   - 視覺直接複用天堂 R 原廠全體魔法特效（震裂術+冰雪暴 → 龍捲風+流星雨 → 黑闇之影+究極光裂術）
// =========================================================================
const RELIC_SIX_DRAGONS_SET = Object.freeze([
  { key: 'earth', name: '地龍', full: '安塔瑞斯', color: '#d97706', ids: ['relic_antharas_mad_heart', 'relic_antharas_mad_fang', 'relic_antaras_horn'] },
  { key: 'water', name: '水龍', full: '法利昂',   color: '#38bdf8', ids: ['relic_fafurion_mad_heart', 'relic_fafurion_tear'] },
  { key: 'wind',  name: '風龍', full: '林德拜爾', color: '#4ade80', ids: ['relic_lindvior_mad_crest', 'relic_lindvior_feather'] },
  { key: 'fire',  name: '火龍', full: '巴拉卡斯', color: '#fb7185', ids: ['relic_valakas_mad_jaw', 'relic_valakas_scale'] },
  { key: 'dark',  name: '闇龍', full: '哈爾巴斯', color: '#a855f7', ids: ['relic_halpas_void_fang'] },
  { key: 'light', name: '光龍', full: '奧拉奇里亞', color: '#fef08a', ids: ['relic_aurakia_radiant_wing'] }
]);

function rsGetSixDragonsStatus(ent) {
  const lit = [];
  if (ent && ent.eq) {
    const equippedIds = new Set();
    const entries = _rsCollectEquippedStones(ent);
    for (let i = 0; i < entries.length; i++) {
      let sid = entries[i] && entries[i].stone && entries[i].stone.id;
      if (sid) equippedIds.add(sid);
    }
    for (let i = 0; i < RELIC_SIX_DRAGONS_SET.length; i++) {
      let dr = RELIC_SIX_DRAGONS_SET[i];
      if (dr.ids.some(id => equippedIds.has(id))) lit.push(dr.key);
    }
  }
  const count = lit.length;
  return { count, lit, tier: count >= 6 ? 6 : (count >= 4 ? 4 : (count >= 2 ? 2 : 0)) };
}

function rsBuildSixDragonsBadgeHtml(ent) {
  const st = rsGetSixDragonsStatus(ent);
  const pills = RELIC_SIX_DRAGONS_SET.map(dr => {
    const on = st.lit.includes(dr.key);
    return `<span style="display:inline-block;padding:1px 6px;border-radius:999px;font-size:11px;font-weight:700;border:1px solid ${on ? dr.color : 'rgba(148,163,184,0.28)'};background:${on ? 'rgba(15,23,42,0.85)' : 'rgba(15,23,42,0.35)'};color:${on ? dr.color : '#64748b'};opacity:${on ? '1' : '0.6'};">${dr.name}</span>`;
  }).join('');
  const tierLabel = st.count >= 6
    ? '<span style="color:#facc15;font-weight:800;">✨ 6龍覺醒：六龍滅世吐息已就緒</span>'
    : (st.count >= 4
      ? '<span style="color:#60a5fa;font-weight:700;">4龍啟動：全傷+8%・無視硬皮+8・DR+6・HP+300</span>'
      : (st.count >= 2
        ? '<span style="color:#4ade80;font-weight:700;">2龍啟動：全六圍+2・四抗+10・全命中+5</span>'
        : '<span style="color:#94a3b8;">鑲嵌不同龍王遺物石啟動 2 / 4 / 6 龍共鳴</span>'));
  return `<div style="margin-bottom:8px;padding:7px 10px;border-radius:10px;background:linear-gradient(90deg,rgba(30,27,75,0.72),rgba(15,23,42,0.88));border:1px solid ${st.count >= 6 ? 'rgba(250,204,21,0.7)' : 'rgba(129,140,248,0.38)'};font-size:12px;">
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:4px;">
      <span style="font-weight:800;color:#e2e8f0;">🐉 六龍遺物石共鳴 (${st.count}/6)</span>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        ${tierLabel}
        <button type="button" onclick="window._rsSwitchArtisanTab('codex')" class="orim-mini-btn is-replace" style="min-height:30px;padding:2px 10px;">📖 遺物共鳴圖鑑</button>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;">${pills}</div>
  </div>`;
}

function _rsShowSixDragonsBanner(waveIdx, label, color) {
  try {
    if (typeof window !== 'undefined' && window.__vfxOff) return;
    if (typeof document === 'undefined') return;
    const layer = (typeof _vfxLayer === 'function') ? _vfxLayer() : document.getElementById('vfx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.style.cssText = `position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:39;pointer-events:none;padding:6px 18px;border-radius:999px;background:rgba(15,23,42,0.86);border:1.5px solid ${color};color:${color};font-weight:900;font-size:15px;letter-spacing:1px;text-shadow:0 0 12px ${color};box-shadow:0 0 24px rgba(0,0,0,0.65);white-space:nowrap;transition:opacity 0.45s ease;`;
    el.textContent = label;
    layer.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; }, 700);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1180);
  } catch (e) {}
}

function rsOnNormalAttackHitSixDragons(ent, primaryTarget) {
  if (!ent || ent.dead || ent.classicMode || ent !== (typeof player !== 'undefined' ? player : null)) return;
  if (!ent._sixDragons || ent._sixDragons.count < 6) return;
  const now = Date.now();
  if ((ent._sdCdUntil || 0) > now) return;
  ent._sdHitCount = (ent._sdHitCount || 0) + 1;
  if (ent._sdHitCount < 10) return;

  // 普通攻擊滿 10 擊 → 啟動 3 秒連環吐息，結束後冷卻 10 秒（總計 13 秒鎖定）
  ent._sdHitCount = 0;
  ent._sdCdUntil = now + 13000;
  const startMap = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
  if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state && state.ff)) {
    logCombat('<span class="font-bold" style="color:#facc15;text-shadow:0 0 10px #a855f7;">🐉 【六龍滅世吐息】</span>六龍共鳴覺醒！全場 3 秒連環穿透吐息降臨！（結束後冷卻 10 秒）', 'player-special');
  }

  const WAVES = [
    { delay: 0,    fx1: '震裂術',   fx2: '冰雪暴',     label: '🐉 六龍滅世吐息・地水崩裂！', color: '#38bdf8' },
    { delay: 1000, fx1: '龍捲風',   fx2: '流星雨',     label: '🐉 六龍滅世吐息・風火焚天！', color: '#fb923c' },
    { delay: 2000, fx1: '黑闇之影', fx2: '究極光裂術', label: '🐉 六龍滅世吐息・光闇審判！', color: '#facc15' }
  ];

  const runWave = (wIdx) => {
    try {
      if (!ent || ent.dead || ent.hp <= 0) return;
      if (typeof mapState === 'undefined' || !mapState || mapState.current !== startMap) return;
      const w = WAVES[wIdx];
      _rsShowSixDragonsBanner(wIdx, w.label, w.color);

      // 每波回復 2% 最大 HP 與 1% 最大 MP（3 波合計 6% HP / 3% MP）
      const healHp = Math.max(1, Math.floor((ent.mhp || 100) * 0.02));
      const healMp = Math.max(1, Math.floor((ent.mmp || 50) * 0.01));
      ent.hp = Math.min(ent.mhp || 100, (ent.hp || 0) + healHp);
      ent.mp = Math.min(ent.mmp || 50, (ent.mp || 0) + healMp);

      const mobs = Array.isArray(mapState.mobs) ? mapState.mobs : [];
      const _ed = ent.d || {};
      const baseAtk = Math.max(_ed.meleeDmg || 0, _ed.rangedDmg || 0, (_ed.magicDmg || 0) * 8);
      const rawWaveDmg = Math.max(180, Math.round((baseAtk * 1.45 + (ent.lv || 1) * 4.5) * 1.15));

      let totalDealt = 0;
      let hitCnt = 0;
      for (let i = mobs.length - 1; i >= 0; i--) {
        const m = mobs[i];
        if (!m || m._dead || m.curHp <= 0) continue;
        // 無視 50% 硬皮與抗性之無屬性穿透傷害
        let dmg = rawWaveDmg;
        let _liveHs = (typeof getMobHardSkinLive === 'function') ? getMobHardSkinLive(m) : (m.hardSkin || 0);
        if (_liveHs > 0 && typeof HS2 !== 'undefined') {
          let effHard = Math.max(0, (_liveHs * 0.5));
          dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.45, effHard / 200))));
        }
        if (typeof egProcessMobIncomingDmg === 'function') dmg = egProcessMobIncomingDmg(m, dmg, ent, false, 'none', false, { isMagic: true, noReflect: true });
        else if (typeof bossApplyResilienceCap === 'function') dmg = bossApplyResilienceCap(m, dmg);
        m.curHp = Math.max(0, m.curHp - dmg);
        m.justHit = 'magic';
        m._spellHurt = true;
        if (typeof mobWake === 'function') mobWake(m);
        if (typeof _dpsAdd === 'function') _dpsAdd('player', dmg);
        if (typeof showVfxDmg === 'function' && !(typeof window !== 'undefined' && window.__vfxOff)) {
          showVfxDmg(m, dmg, true, w.color);
        }
        if (typeof playSpellFxBurstOnMob === 'function' && !(typeof window !== 'undefined' && window.__vfxOff)) {
          playSpellFxBurstOnMob(w.fx1, m, 0, 1.05);
          playSpellFxBurstOnMob(w.fx2, m, 140, 1.10);
        }
        totalDealt += dmg;
        hitCnt++;
        if (m.curHp <= 0 && typeof killMob === 'function') {
          const curIdx = mapState.mobs.indexOf(m);
          if (curIdx !== -1) killMob(curIdx);
        }
      }
      if (hitCnt > 0 && typeof logCombat === 'function' && !(typeof state !== 'undefined' && state && state.ff)) {
        logCombat(`<span style="color:${w.color};font-weight:700;">【六龍吐息・第 ${wIdx + 1} 波】</span>貫穿 ${hitCnt} 名敵人，共造成 ${totalDealt} 點傷害（回復 +${healHp} HP / +${healMp} MP）。`, 'player-special');
      }
    } catch (e) {}
  };

  for (let wi = 0; wi < WAVES.length; wi++) {
    const delay = WAVES[wi].delay;
    if (delay === 0) runWave(wi);
    else setTimeout(() => runWave(wi), delay);   // ⚠️ 改用原生 setTimeout（內建 startMap/dead 守衛），避免 gameLoop 補幀 _vfxClearAll() 誤殺第 2／3 波持續吐息
  }
}

// Recompute 晚段（在 rsApplyAllSocketedStats 之後）：mrPerWis / drPerEr / grantSkills / lvDmgDiv / swordStr / flameDkMorph / haste / pet / summon
function rsSyncRecomputeLate(p, d) {
  if (!p || !d || !p._rsCombat) return null;
  let rc = p._rsCombat;
  let n = rc.nums;
  if (n.mrPerWisScale > 0) {
    d.mr += Math.floor(Math.min(100, d.wis || 0) * n.mrPerWisScale);
  }
  if (n.drPerEr > 0 && n.drPerErScale > 0 && typeof relicDrPerErBonus === 'function') {
    d.dr += Math.floor(relicDrPerErBonus(d.er, n.drPerEr) * n.drPerErScale);
  }
  if (n.swordStr > 0 && p.eq && p.eq.wpn && typeof getWeaponTags === 'function') {
    let tags = getWeaponTags(p.eq.wpn.id);
    if (tags.includes('單手劍') || tags.includes('雙手劍')) d.str += n.swordStr;
  }
  if (n.lvDmgDiv > 0 && n.lvDmgScale > 0) {
    d.extraDmg = (d.extraDmg || 0) + Math.floor(((p.lv || 1) / n.lvDmgDiv) * n.lvDmgScale);
  }
  if (n.lvHitDiv > 0 && n.lvHitScale > 0) {
    d.extraHit = (d.extraHit || 0) + Math.floor(((p.lv || 1) / n.lvHitDiv) * n.lvHitScale);
  }
  if (n.extraMpPerEn > 0 && p.eq && p.eq.armor && (p.eq.armor.en || 0) > 0) {
    d.extraMp = (d.extraMp || 0) + Math.min(2, Math.floor(p.eq.armor.en / 5));   // 💎 v4.65.9 黑長者魔杖：每 +5 盔甲強化 SP+1，上限 +2（不隨星級膨脹）
  }
  if (!d._rsEarlySixStatsApplied && n.polyAllStats > 0 && (p._setPoly || (p.buffs && p.buffs.poly > 0 && p.poly))) {
    let add = n.polyAllStats;
    d.str += add; d.dex += add; d.con += add; d.int += add; d.wis += add; d.cha += add;
  }
  if (Array.isArray(rc.grantSkills) && rc.grantSkills.length) {
    p.grantedSkills = Array.isArray(p.grantedSkills) ? p.grantedSkills : [];
    for (const skId of rc.grantSkills) {
      if (!p.grantedSkills.includes(skId)) p.grantedSkills.push(skId);
    }
  }
  if (rc.flags.flameDkMorph && !p._setPoly && typeof findPolyForm === 'function' && typeof makePolyState === 'function') {
    let fdk = findPolyForm('烈焰的死亡騎士');
    if (fdk && fdk.form) p._setPoly = makePolyState(fdk.form, fdk.color);
  }
  if (rc.flags.dantesMorph && !p._setPoly && typeof DANTES_POLY_FORM !== 'undefined') {
    p._setPoly = Object.assign({}, DANTES_POLY_FORM);
  }
  if (rc.flags.petReviveBuff && typeof player !== 'undefined' && p === player) {
    d._rsPetReviveBuff = true;
  }
  if (rc.flags.statArray && !(p.eq && p.eq.boots && (DB.items[p.eq.boots.id] || {}).statArray) && typeof statArrayBonus === 'function') {
    d.atkSpdPct = (d.atkSpdPct || 0) + statArrayBonus(d.con);
    d.meleeDmg = (d.meleeDmg || 0) + statArrayBonus(d.dex);
    d.rangedDmg = (d.rangedDmg || 0) + statArrayBonus(d.str);
  }
  if (rc.flags.liningChain && p.eq && p.eq.armor && !(p.eq.tshirt && (DB.items[p.eq.tshirt.id] || {}).liningChain)) {
    let _lca = DB.items[p.eq.armor.id];
    if (_lca && (_lca.ac || 0) >= 0) {
      if ((_lca.ac || 0) <= 6) { d.ac -= 10; d.mr += 10; }
      else { d.ac -= 5; d.mr += 5; }   // 💎 v4.65.9 重甲（基礎 AC>6）享半額生效
    }
  }
  let polySpd = (p._setPoly || (p.buffs && p.buffs.poly > 0 && p.poly)) ? (n.polyAtkSpdPct || 0) : 0;
  return { polyAtkSpdPct: polySpd, meleeHaste: n.meleeHaste || 0, equipHaste: !!rc.flags.equipHaste };
}

// Recompute 終段（安全空掛點：銘文與混沌腐化系統已封存至備忘錄，未來接回時由此還原）
function rsSyncRecomputeFinal(p, d) {
  return;
}

// 攻擊出手瞬間（含未命中時也可觸發的武器型遺物石法術/魔擊/火球池）
function rsOnAttackAttempt(ent, target, attackHit) {
  if (!ent || !ent._rsCombat || !target || target.curHp <= 0 || target._dead) return;
  let rc = ent._rsCombat;
  let isPlayer = (typeof player !== 'undefined' && ent === player);
  let isClassic = !!(ent.classicMode || (typeof player !== 'undefined' && player && player.classicMode));
  let wpnInst = ent.eq && ent.eq.wpn;
  let hostEn = (typeof capWpnEn === 'function' && wpnInst) ? capWpnEn(wpnInst.en || 0) : 0;

  if (!attackHit) {
    for (let pRec of rc.procs) {
      let pr = pRec.procs;
      let origDef = DB.items[pRec.id] || { n: pRec.name };
      let rateEn = pRec.hostEn || hostEn;
      if (pr.procSkill && !pr.procSkill.onHit) {
        let r1 = pr.procSkill.rate + ((pr.procSkill.ratePerEn || 0) * rateEn);
        if (Math.random() * 100 < r1) _rsCastFreeSkillOnTarget(ent, target, pr.procSkill.skId, rateEn, origDef);
      }
      if (pr.spellProc && !pr.spellProc.onHit && pr.spellProc.sp) {
        let rsRate = pr.spellProc.rate + ((pr.spellProc.ratePerEn || 0) * rateEn);
        if (Math.random() * 100 < rsRate) _rsCastWeaponSpellScaled(ent, target, pr.spellProc.sp, rateEn, pr.spellProc.dmgScale, pRec.name);
      }
      if (pr.procFireSkillRate && Math.random() * 100 < pr.procFireSkillRate) {
        let _fp = ['sk_fire_arrow', 'sk_fireball', 'sk_firestorm', 'sk_blaze'];
        _rsCastFreeSkillOnTarget(ent, target, _fp[Math.floor(Math.random() * _fp.length)], rateEn, origDef);
      }
      if (pr.procHealSkill && Math.random() * 100 < pr.procHealSkill.rate) {
        let hsk = DB.skills && DB.skills[pr.procHealSkill.skId];
        if (hsk && typeof rollHealingSpell === 'function') {
          let amt = Math.max(1, Math.round(rollHealingSpell(hsk, ent.d || {}, ent, ent) * (pRec.p || 1)));
          if (isPlayer) ent.hp = Math.min(ent.mhp || 1, (ent.hp || 0) + amt);
          else ent.curHp = Math.min(ent.mhp || 1, (ent.curHp || 0) + amt);
        }
      }
      if (target.curHp <= 0 || target._dead) return;
    }
  }

  // 魔擊（力量/60·非經典）：武器本身不是 magicstrike 時，由遺物石提供魔擊
  let hostWpnDef = wpnInst ? DB.items[wpnInst.id] : null;
  if (rc.effSet.magicstrike && !isClassic && (!hostWpnDef || hostWpnDef.eff !== 'magicstrike')) {
    let _str = (ent.d && ent.d.str) || 0;
    if (Math.random() < (_str / 60) * 0.65) {
      if (isPlayer && typeof procMagicStrike === 'function') {
        let res = typeof getPhysicalDmg === 'function' ? getPhysicalDmg((target.s === 'L' ? (hostWpnDef ? hostWpnDef.dmgL : 4) : (hostWpnDef ? hostWpnDef.dmgS : 4)), target, hostWpnDef, null, true) : null;
        if (res && res.dmg > 0) {
          target.curHp -= res.dmg; if (typeof mobWake === 'function') mobWake(target);
          if (typeof logCombat === 'function') logCombat(`<span class="font-bold text-purple-300">【魔擊】</span>遺物石共鳴追加 ${res.dmg} 點重擊傷害！`, 'player-special');
          if (target.curHp <= 0 && typeof killMob === 'function' && typeof mapState !== 'undefined') {
            let ri = mapState.mobs.findIndex(m => m && m.uid === target.uid);
            if (ri !== -1) killMob(ri);
          }
        }
      } else if (!isPlayer && typeof _allyMagicStrikeHit === 'function' && hostWpnDef) {
        _allyMagicStrikeHit(ent, target, wpnInst, hostWpnDef);
      }
    }
  }
}

// 每 tick 光環（auraDmg & auraSkill）
function rsAuraTick() {
  if (typeof state === 'undefined' || typeof mapState === 'undefined' || !Array.isArray(mapState.mobs)) return;
  let actors = [];
  if (typeof player !== 'undefined' && player && !player.dead && player.hp > 0) actors.push(player);
  if (typeof player !== 'undefined' && player && Array.isArray(player.allies)) {
    for (const a of player.allies) { if (a && !a._downed && (a.curHp || 0) > 0) actors.push(a); }
  }
  for (const act of actors) {
    let rc = act._rsCombat;
    if (!rc) continue;
    let isPlayer = (typeof player !== 'undefined' && act === player);
    let prefix = isPlayer ? '' : `協力·${act._allyName || '傭兵'}·`;
    for (const ar of rc.auraDmgs) {
      let ad = ar.auraDmg;
      if ((state.ticks % (ad.interval || 20)) !== 0) continue;
      let alive = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
      if (!alive.length) continue;
      alive.forEach(m => {
        let d = Math.max(1, Math.floor((ad.dmg || 50) * (typeof elementCounterMult === 'function' ? elementCounterMult(ad.ele || 'none', m.e) : 1) * (typeof fragileMult === 'function' ? fragileMult(m) : 1)));
        d = (typeof resolveProcDmg === 'function') ? resolveProcDmg(m, d, act, ad.ele || 'none') : d;
        if (d <= 0) return;
        m.curHp -= d; m.justHit = ad.ele || 'magic';
        if (typeof mobWake === 'function') mobWake(m);
        if (m.curHp <= 0 && !m._dead && typeof killMob === 'function') {
          let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid);
          if (ri !== -1) killMob(ri);
        }
      });
      if (typeof logCombat === 'function') logCombat(`<span class="text-purple-300 font-bold">【${prefix}${ar.name}】</span>蝕骨光環對全場造成 ${ad.dmg} 傷害。`, 'dot');
    }
    for (const as of rc.auraSkills) {
      let sk = as.auraSkill;
      if ((state.ticks % (sk.interval || 100)) !== 0) continue;
      let tgt = mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
      if (tgt) {
        if (typeof logCombat === 'function') logCombat(`<span class="text-yellow-300 font-bold">【${prefix}${as.name}】</span>雷雲降臨自動施放法術！`, 'player-special');
        _rsCastFreeSkillOnTarget(act, tgt, sk.skId, 0, DB.items[as.id] || { n: as.name });
      }
    }
  }
}

// 受擊觸發（castOnHurt / hurtRapidfire / crushTornado / 傭兵 onDmgHeal）
function rsOnHurt(ent, mob, dmgTaken, isPhysical, isHeavy) {
  if (!ent || !ent._rsCombat || !(dmgTaken > 0)) return;
  let rc = ent._rsCombat;
  let isPlayer = (typeof player !== 'undefined' && ent === player);
  let hpNow = isPlayer ? ent.hp : (ent.curHp || 0);
  if (hpNow <= 0) return;

  if (!isPlayer && rc.onDmgHeals.length && typeof state !== 'undefined' && state.ticks >= (ent._rsShellHealCd || 0)) {
    let oh = rc.onDmgHeals[0];
    let hsk = DB.skills && DB.skills[oh.skId];
    if (hsk && typeof rollHealingSpell === 'function') {
      let amt = rollHealingSpell(hsk, ent.d || {}, ent, ent);
      ent.curHp = Math.min(ent.mhp || 1, (ent.curHp || 0) + amt);
      ent._rsShellHealCd = state.ticks + (oh.cd || 5) * 10;
      if (typeof logCombat === 'function') logCombat(`<span class="font-bold text-emerald-300">【協力·${ent._allyName || '傭兵'}·${oh.name}】</span>受擊自癒 ${amt} HP。`, 'heal');
    }
  }
  if (isPlayer && rc.castOnHurts.length && mob && mob.curHp > 0) {
    for (const ch of rc.castOnHurts) {
      if (Math.random() * 100 < (ch.castOnHurt.rate || 20)) {
        let el = (typeof document !== 'undefined') ? document.getElementById('sel-atk-skill') : null;
        let skId = el ? el.value : '';
        let sk = (skId && DB.skills && DB.skills[skId]) || null;
        if (!sk || sk.dmgType === 'physical' || (!sk.dmgDice && !sk.multiDmg)) skId = 'sk_thunder';
        _rsCastFreeSkillOnTarget(ent, mob, skId, 0, DB.items[ch.id] || { n: ch.name });
      }
    }
  }
  if (isPlayer && isPhysical && rc.hurtRapidfires.length && typeof hurtRapidfireProc === 'function') {
    for (const hr of rc.hurtRapidfires) {
      if (Math.random() * 100 < hr.rate) {
        let _w = player.eq && player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
        let _ad = (player.eq && player.eq.arrow && DB.items[player.eq.arrow.id]) || null;
        if (_w && (_w.isBow || _w.ranged) && typeof rapidfireProc === 'function') rapidfireProc(_ad, true, true);
      }
    }
  }
  // 🌪️ v4.65.10 長老的黑曜水晶球（crushTornado）：正確改於承受物理重擊時觸發免費龍捲風（不再誤掛於攻擊端）
  if (isPhysical && isHeavy && Array.isArray(rc.procs)) {
    for (const pRec of rc.procs) {
      if (pRec.procs && pRec.procs.crushTornado && Math.random() * 100 < pRec.procs.crushTornado.rate) {
        let _ctTarget = (mob && mob.curHp > 0 && !mob._dead) ? mob : (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs) ? mapState.mobs.find(m => m && m.curHp > 0 && !m._dead) : null);
        if (_ctTarget) {
          let who = isPlayer ? '' : `協力·${ent._allyName || '傭兵'}·`;
          if (typeof logCombat === 'function') logCombat(`<span class="font-bold" style="color:#86efac;text-shadow:0 0 6px #16a34a;">【${who}${pRec.name}】</span>承受重擊激發黑曜風暴，龍捲風席捲敵陣！`, 'player-special');
          _rsCastFreeSkillOnTarget(ent, _ctTarget, 'sk_tornado', pRec.hostEn || 0, DB.items[pRec.id] || { n: pRec.name });
        }
      }
    }
  }
  // 符文之語【鐵壁反震】：將負 AC 絕對值×0.8 + DR×1.5 轉為受擊固定反擊傷
  if (rc.runewords && rc.runewords.rw_iron_thorns && mob && mob.curHp > 0 && !mob._dead) {
    let d = ent.d || {};
    let acAbs = Math.max(0, -(d.ac || 0));
    let reflectVal = _rsPhysProcDmg(mob, Math.max(1, Math.floor(acAbs * 0.8 + Math.max(0, d.dr || 0) * 1.5)), ent, false, 'none');
    if (reflectVal > 0) {
      mob.curHp -= reflectVal; mob.justHit = 'phys';
      if (typeof mobWake === 'function') mobWake(mob);
      if (typeof logCombat === 'function') logCombat(`<span class="font-bold text-sky-300">【符文之語·鐵壁反震】</span>震返敵人 <b>${reflectVal}</b> 點反擊傷害！`, 'player-special');
      if (mob.curHp <= 0 && !mob._dead && typeof killMob === 'function' && typeof mapState !== 'undefined') {
        let ri = mapState.mobs.findIndex(x => x && x.uid === mob.uid);
        if (ri !== -1) killMob(ri);
      }
    }
  }
  // 符文之語【秘法聖盾】：受魔法攻擊立即回復 3% 最大 MP
  if (!isPhysical && rc.runewords && rc.runewords.rw_arcane_ward) {
    let mpGain = Math.max(1, Math.floor((ent.mmp || 0) * 0.03));
    if (isPlayer) ent.mp = Math.min(ent.mmp || 0, (ent.mp || 0) + mpGain);
    else if (ent.curMp != null) ent.curMp = Math.min(ent.mmp || 0, (ent.curMp || 0) + mpGain);
  }
}

// 擊殺觸發（killHealHp / killHealMp / rw_plague_spread；necroBook 團隊回血與骷髏復生已由 js/23-summons.js necroBookOnKill 統一接管防重複補血）
function rsOnKill(mob) {
  if (!mob) return;
  if (typeof player !== 'undefined' && player && !player.dead && player.hp > 0 && player._rsCombat) {
    let rc = player._rsCombat;
    let n = rc.nums;
    if (n.killHealHp > 0) {
      let _ov = Math.max(0, player.hp + n.killHealHp - (player.mhp || 1));
      player.hp = Math.min(player.mhp || 1, player.hp + n.killHealHp);
      if (_ov > 0) rsAddOverhealShield(player, _ov);
    }
    if (n.killHealMp > 0) {
      player.mp = Math.min(player.mmp || 0, (player.mp || 0) + n.killHealMp);
    }
    // 符文之語【瘟疫擴散】：將死亡目標剩餘流血/中毒/灼燒 100% 傳染給另 1 名敵人
    if (rc.runewords && rc.runewords.rw_plague_spread && mob.st && typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) {
      let hasDot = (mob.st.poison > 0) || (mob.st.burn > 0) || (mob.st.bleed > 0);
      if (hasDot) {
        let nextMob = mapState.mobs.find(m => m && m !== mob && m.curHp > 0 && !m._dead);
        if (nextMob) {
          if (!nextMob.st && typeof newMobStatus === 'function') nextMob.st = newMobStatus();
          if (nextMob.st) {
            if (mob.st.poison > 0) { nextMob.st.poison = Math.max(nextMob.st.poison || 0, mob.st.poison); nextMob.st.poisonDmg = Math.max(nextMob.st.poisonDmg || 0, mob.st.poisonDmg || 0); }
            if (mob.st.burn > 0)   { nextMob.st.burn = Math.max(nextMob.st.burn || 0, mob.st.burn);     nextMob.st.burnDmg = Math.max(nextMob.st.burnDmg || 0, mob.st.burnDmg || 0); }
            if (mob.st.bleed > 0)  { nextMob.st.bleed = Math.max(nextMob.st.bleed || 0, mob.st.bleed);  nextMob.st.bleedDmg = Math.max(nextMob.st.bleedDmg || 0, mob.st.bleedDmg || 0); }
            if (typeof mobWake === 'function') mobWake(nextMob);
            if (typeof logCombat === 'function') logCombat(`<span class="font-bold text-lime-300">【符文之語·瘟疫擴散】</span>劇毒與灼燒流血傳染至【${nextMob.n || '敵人'}】！`, 'dot');
          }
        }
      }
    }
  }
  if (typeof player !== 'undefined' && player && Array.isArray(player.allies)) {
    player.allies.forEach(a => {
      if (!a || a._downed || (a.curHp || 0) <= 0 || !a._rsCombat) return;
      let kh = a._rsCombat.nums.killHealHp || 0;
      if (kh > 0) a.curHp = Math.min(a.mhp || 1, (a.curHp || 0) + kh);
      let km = a._rsCombat.nums.killHealMp || 0;
      if (km > 0) a.mp = Math.min(a.mmp || 0, (a.mp || 0) + km);
    });
  }
}

// 主動法術結束後觸發（windSpellProcRate / waterFreezeProc / 魔爆 / rw_tri_element / rw_hellfire_mage / mod_splash）
function rsOnSpellCastFinish(ent, sk, targets, burstDmg, alreadyMagicBurst, didCrit) {
  if (!ent || !ent._rsCombat || !sk || !(burstDmg > 0)) return;
  let rc = ent._rsCombat;
  let isClassic = !!(ent.classicMode || (typeof player !== 'undefined' && player && player.classicMode));
  for (const pRec of rc.procs) {
    let pr = pRec.procs;
    let amp = pRec.procAmpMult || 1;
    if (pr.windSpellProcRate && sk.ele === 'wind' && Math.random() * 100 < pr.windSpellProcRate * amp && typeof mapState !== 'undefined') {
      let wt = mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
      if (wt) {
        if (typeof logCombat === 'function') logCombat(`<span class="font-bold text-emerald-300">【${pRec.name}】</span>狂風共振，觸發龍捲風！`, 'player-special');
        _rsCastFreeSkillOnTarget(ent, wt, 'sk_tornado', pRec.hostEn || 0, DB.items[pRec.id] || { n: pRec.name });
      }
    }
    if (pr.waterFreezeProc && sk.ele === 'water' && !sk.freeze && !(sk.status && sk.status.kind === 'freeze') && !isClassic && Array.isArray(targets)) {
      for (const t of targets) {
        if (t && t.curHp > 0 && !(t.boss && typeof BOSS_IMMUNE !== 'undefined' && BOSS_IMMUNE.includes('freeze')) && Math.random() * 100 < pr.waterFreezeProc.pct * amp) {
          if (!t.st && typeof newMobStatus === 'function') t.st = newMobStatus();
          if (t.st) t.st.freeze = Math.max(t.st.freeze || 0, (pr.waterFreezeProc.dur || 4) * 10);
        }
      }
    }
  }
  // 符文之語【三元天災】：傷害法術命中附加 6 秒元素易傷（+20% 魔傷），法術爆擊縮短攻擊技能 CD 1 秒
  if (rc.runewords && rc.runewords.rw_tri_element && typeof state !== 'undefined') {
    if (Array.isArray(targets)) {
      for (const t of targets) {
        if (t && t.curHp > 0 && !t._dead) t._rsTriVulnUntil = state.ticks + 60;
      }
    }
    if (didCrit && ent.cds && ent.cds.atkSk > 1) {
      ent.cds.atkSk = Math.max(1, ent.cds.atkSk - 10);
    }
  }
  // 符文之語【業火魔導】：傷害法術命中 35% 附加 6 秒烈焰灼燒
  if (rc.runewords && rc.runewords.rw_hellfire_mage && Array.isArray(targets)) {
    let burnTickDmg = Math.max(12, Math.floor(((ent.d && ent.d.int) || 15) * 1.5));
    for (const t of targets) {
      if (t && t.curHp > 0 && !t._dead && Math.random() < 0.35) {
        if (!t.st && typeof newMobStatus === 'function') t.st = newMobStatus();
        if (t.st) {
          t.st.burn = Math.max(t.st.burn || 0, 60);
          t.st.burnDmg = Math.max(t.st.burnDmg || 0, burnTickDmg);
        }
      }
    }
  }
  // 改造銘文【單體濺射】：單體傷害法術命中將 25% 傷害濺射給另 1 名敵人
  if (rc.mods && rc.mods.mod_splash > 0 && sk.target !== 'all' && Array.isArray(targets) && targets.length === 1) {
    rsTriggerSingleSkillSplash(ent, targets[0], burstDmg);
  }
  if (!alreadyMagicBurst && rc.effSet.magicburst && !isClassic && typeof mapState !== 'undefined') {
    let _aoe = (sk.target === 'all') || (Array.isArray(targets) && targets.length > 1);
    let _rate = ((ent.d && ent.d.int) || 0) / (_aoe ? 60 : 100);
    if (Math.random() < _rate) {
      let _live = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
      if (_live.length) {
        let _ex = Math.max(1, Math.floor(burstDmg * 0.3 / _live.length));
        if (typeof logCombat === 'function') logCombat(`<span class="font-bold text-fuchsia-300">【遺物石·魔爆】</span>魔力過載爆炸，波及全場！`, 'player-special');
        _live.forEach((m, i) => {
          let _d = Math.max(1, Math.floor(_ex * (typeof fragileMult === 'function' ? fragileMult(m) : 1)));
          if (typeof illusionMagicDmg === 'function' && ent === player) _d = illusionMagicDmg(_d, true, i === 0);
          _d = (typeof resolveProcDmg === 'function') ? resolveProcDmg(m, _d, ent, 'none') : _d;
          if (_d <= 0) return;
          m.curHp -= _d; m.justHit = 'magic'; if (typeof mobWake === 'function') mobWake(m);
          if (m.curHp <= 0 && !m._dead && typeof killMob === 'function') {
            let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid);
            if (ri !== -1) killMob(ri);
          }
        });
      }
    }
  }
}

// ----- 九、遺物石進階戰鬥／符文之語／改造銘文查詢函式 -----
function rsRollSpecialChance(ent, key) {
  if (!ent || !ent._rsCombat || !Array.isArray(ent._rsCombat.specials) || !key) return false;
  let best = 0;
  for (const sp of ent._rsCombat.specials) {
    if (sp && sp[key] > best) best = sp[key];
  }
  return best > 0 && Math.random() < best;
}

function rsGetQiguProc(ent) {
  return (ent && ent._rsCombat && ent._rsCombat.qiguProc) ? ent._rsCombat.qiguProc : null;
}

function rsGetUndeadImmune(ent) {
  return (ent && ent._rsCombat && ent._rsCombat.undeadImmune) ? ent._rsCombat.undeadImmune : null;
}

function rsGetTripleFullHpMult(ent) {
  if (!ent || !ent._rsCombat || !Array.isArray(ent._rsCombat.mults)) return 1;
  let best = 1;
  for (const mu of ent._rsCombat.mults) {
    if (mu && mu.fullHpMultTriple > best) best = mu.fullHpMultTriple;
  }
  return best;
}

function rsHasOverhealShield(ent) {
  if (!ent || !ent._rsCombat) return false;
  let rc = ent._rsCombat;
  return !!(rc.runewords && rc.runewords.rw_blood_aegis);
}

function rsAddOverhealShield(ent, overAmt) {
  if (!ent || !(overAmt > 0) || !rsHasOverhealShield(ent)) return 0;
  let cap = Math.max(1, Math.floor((ent.mhp || 0) * 0.25));
  let cur = Math.max(0, ent._rsOverhealShield || 0);
  let next = Math.min(cap, cur + Math.floor(overAmt));
  ent._rsOverhealShield = next;
  return next - cur;
}

function rsApplyOverhealShield(ent, incomingDmg) {
  if (!ent || !(incomingDmg > 0)) return incomingDmg;
  let sh = Math.max(0, ent._rsOverhealShield || 0);
  if (sh <= 0) return incomingDmg;
  let absorb = Math.min(sh, incomingDmg);
  ent._rsOverhealShield = sh - absorb;
  return incomingDmg - absorb;
}

function rsGetSkillCdrPct(ent) { return 0; }

function rsGetSkillMpSavePct(ent) { return 0; }

function rsGetCorruptNonCritMult(ent, isCrit) { return 1; }

function rsGetCorruptMagicDmgMult(ent) { return 1; }

function rsGetMagicDmgTakenMult(ent) {
  if (!ent || !ent._rsCombat) return 1;
  let pct = Math.max(0, Math.min(40, ent._rsCombat.magicDmgReducePct || 0));
  return Math.max(0.6, 1 - pct / 100);
}

function rsGetSummonPetShare(ent) {
  if (!ent || !ent._rsCombat || !ent._rsCombat.runewords || !ent._rsCombat.runewords.rw_soul_dominion) return null;
  let d = ent.d || {};
  let bestCrit = Math.max(d.meleeCrit || 0, d.rangedCrit || 0, d.magicCrit || 0);
  let bestCritDmg = Math.max(d.meleeCritDmg || 0, d.rangedCritDmg || 0, d.magicCritDmg || 0);
  let hsPen = ent._rsCombat.hardSkinPenPct || 0;
  return {
    dmgMult: 1.20,
    shareCrit: Math.round(bestCrit * 0.25),
    shareCritDmg: Math.round(bestCritDmg * 0.25),
    shareHardSkinPen: Math.round(hsPen * 0.25)
  };
}

function rsGetHardSkinPenPoints(ent) {
  if (!ent || !ent._rsCombat) return 0;
  return Math.max(0, Math.min(typeof HS2 !== 'undefined' ? HS2.RELIC_GROUP_CAP : 52, ent._rsCombat.hardSkinPenPts || ent._rsCombat.hardSkinPenPct || 0));
}

function rsConsumeSwiftNext(ent) {
  if (!ent || !ent._rsSwiftNextReady) return null;
  ent._rsSwiftNextReady = false;
  return { extraHardSkinPen: 20, forceCrit: true, sunderStacks: 2 };
}

function rsGetBloodPierceBonusMult(ent, hsInfoOrRaw, target) {
  if (!ent || !ent._rsCombat || !ent._rsCombat.runewords || !ent._rsCombat.runewords.rw_blood_pierce) return 1;
  let baseH = (hsInfoOrRaw && typeof hsInfoOrRaw === 'object' && hsInfoOrRaw.baseH > 0)
    ? hsInfoOrRaw.baseH
    : (typeof getMobHardSkinBase === 'function' ? getMobHardSkinBase(target) : ((target && (target.hardSkinMax || target.hardSkin)) || 0));
  if (!(baseH > 0)) return 1;
  let breach = (hsInfoOrRaw && typeof hsInfoOrRaw === 'object')
    ? (hsInfoOrRaw.breach || 0)
    : Math.min(baseH, Number(hsInfoOrRaw) || 0);
  let layers = (target && target._sunderStacks) || 0;
  let scale = Math.min(1, baseH / 60);
  let bonus = Math.min(0.20, Math.min(breach, 100) * 0.0012 + layers * 0.02 * scale);
  return 1 + Math.max(0, bonus);
}

function rsGetActiveSkillBonus(ent, sk, targets) {
  let out = { mult: 1, forceCrit: false };
  if (!ent || !ent._rsCombat || !sk) return out;
  let rc = ent._rsCombat;
  let tList = Array.isArray(targets) ? targets.filter(t => t && t.curHp > 0 && !t._dead) : [];
  // 符文之語【業火魔導】：傷害法術對灼燒中目標 +22%
  if (rc.runewords && rc.runewords.rw_hellfire_mage && sk.dmgType !== 'physical') {
    if (tList.some(t => t.st && t.st.burn > 0)) out.mult *= 1.22;
  }
  // 符文之語【三元天災】：傷害法術對元素易傷目標 +20%
  if (rc.runewords && rc.runewords.rw_tri_element && sk.dmgType !== 'physical' && typeof state !== 'undefined') {
    if (tList.some(t => (t._rsTriVulnUntil || 0) > state.ticks)) out.mult *= 1.20;
  }
  return out;
}

function rsTriggerSingleSkillSplash(ent, primaryTarget, dmg) { return 0; }
