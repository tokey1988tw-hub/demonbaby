// =========================================================================
// js/52-tag-registry.js — 🏷️ 統一魔物標籤＆標籤增傷系統（單一真相 v1.0）
//   1. 15 個正式主種族標籤（含獨立【神族】涵蓋神族與天使族）＋ 4 屬性 ＋ 階級 ＋ 特性
//   2. 93 種既有 DB.mobs[*].race 全數 100% 映射（20 隻「怪物」逐隻精準覆寫）
//   3. 單一渲染入口 renderTagBadge(key, opts)：戰鬥卡片／遺物石／詳情／角色面板完全同名同色
//   4. 選項 2 統一標籤桶護欄：種族＋屬性＋專屬昇華合併加算，>60% 折半遞減、硬上限 100%（建築豁免種族／屬性）
//   5. 零破壞舊存檔：純執行期推導，不改動 DB.mobs[*].race 與遺物石 itemId
// =========================================================================
'use strict';

const TAG_DMG_SOFT_CAP = 60;
const TAG_DMG_HARD_CAP = 100;

const MONSTER_TAG_DEFS = Object.freeze({
  // ----- 主種族層（15 種，每隻魔物恰好 1 個） -----
  undead:    { key: 'undead',    layer: 'race',  name: '不死',     color: '#a78bfa', bg: 'rgba(139,92,246,0.22)', border: 'rgba(167,139,250,0.68)' },
  demon:     { key: 'demon',     layer: 'race',  name: '惡魔',     color: '#f87171', bg: 'rgba(220,38,38,0.22)',  border: 'rgba(248,113,113,0.68)' },
  dragon:    { key: 'dragon',    layer: 'race',  name: '龍族',     color: '#fb923c', bg: 'rgba(234,88,12,0.22)',  border: 'rgba(251,146,60,0.68)' },
  divine:    { key: 'divine',    layer: 'race',  name: '神族',     color: '#fde047', bg: 'rgba(202,138,4,0.24)',  border: 'rgba(253,224,71,0.75)' },
  beast:     { key: 'beast',     layer: 'race',  name: '野獸',     color: '#d6a57a', bg: 'rgba(141,110,99,0.24)', border: 'rgba(214,165,122,0.68)' },
  insect:    { key: 'insect',    layer: 'race',  name: '蟲類',     color: '#a3e635', bg: 'rgba(101,163,13,0.22)', border: 'rgba(163,230,53,0.68)' },
  demihuman: { key: 'demihuman', layer: 'race',  name: '亞人',     color: '#86efac', bg: 'rgba(22,163,74,0.22)',  border: 'rgba(134,239,172,0.65)' },
  human:     { key: 'human',     layer: 'race',  name: '人類',     color: '#e5c07b', bg: 'rgba(180,130,60,0.22)', border: 'rgba(229,192,123,0.65)' },
  darkelf:   { key: 'darkelf',   layer: 'race',  name: '黑暗妖精', color: '#c084fc', bg: 'rgba(147,51,234,0.24)', border: 'rgba(192,132,252,0.70)' },
  element:   { key: 'element',   layer: 'race',  name: '元素',     color: '#38bdf8', bg: 'rgba(2,132,199,0.22)',  border: 'rgba(56,189,248,0.68)' },
  plant:     { key: 'plant',     layer: 'race',  name: '植物',     color: '#4ade80', bg: 'rgba(21,128,61,0.22)',  border: 'rgba(74,222,128,0.65)' },
  construct: { key: 'construct', layer: 'race',  name: '魔法造物', color: '#cbd5e1', bg: 'rgba(100,116,139,0.26)',border: 'rgba(203,213,225,0.65)' },
  yokai:     { key: 'yokai',     layer: 'race',  name: '妖怪',     color: '#f472b6', bg: 'rgba(219,39,119,0.22)', border: 'rgba(244,114,182,0.68)' },
  temple:    { key: 'temple',    layer: 'race',  name: '古神殿',   color: '#fbbf24', bg: 'rgba(180,83,9,0.24)',   border: 'rgba(251,191,36,0.68)' },
  structure: { key: 'structure', layer: 'race',  name: '建築',     color: '#94a3b8', bg: 'rgba(71,85,105,0.28)',  border: 'rgba(148,163,184,0.65)', noTagBonus: true },

  // ----- 屬性層（4 種可增傷屬性） -----
  fire:      { key: 'fire',      layer: 'ele',   name: '火屬性',   short: '火', color: '#fb923c', bg: 'rgba(234,88,12,0.22)',  border: 'rgba(251,146,60,0.68)' },
  water:     { key: 'water',     layer: 'ele',   name: '水屬性',   short: '水', color: '#38bdf8', bg: 'rgba(2,132,199,0.22)',  border: 'rgba(56,189,248,0.68)' },
  wind:      { key: 'wind',      layer: 'ele',   name: '風屬性',   short: '風', color: '#4ade80', bg: 'rgba(22,163,74,0.22)',  border: 'rgba(74,222,128,0.68)' },
  earth:     { key: 'earth',     layer: 'ele',   name: '地屬性',   short: '地', color: '#facc15', bg: 'rgba(161,98,7,0.24)',   border: 'rgba(250,204,21,0.68)' },

  // ----- 階級層 -----
  boss:      { key: 'boss',      layer: 'rank',  name: '頭目',     color: '#fcd34d', bg: 'rgba(180,83,9,0.34)',   border: 'rgba(252,211,77,0.80)' },
  elite:     { key: 'elite',     layer: 'rank',  name: '菁英',     color: '#e879f9', bg: 'rgba(134,25,143,0.30)', border: 'rgba(232,121,249,0.75)' },

  // ----- 特性層（與種族分離，清楚標示武器特攻與豁免資格） -----
  silverWeak:{ key: 'silverWeak',layer: 'trait', name: '懼銀',     color: '#e2e8f0', bg: 'rgba(148,163,184,0.20)',border: 'rgba(226,232,240,0.60)' },
  giant:     { key: 'giant',     layer: 'trait', name: '巨人',     color: '#fdba74', bg: 'rgba(194,65,12,0.22)',  border: 'rgba(253,186,116,0.65)' },
  pvpTarget: { key: 'pvpTarget', layer: 'trait', name: '對人',     color: '#fca5a5', bg: 'rgba(185,28,28,0.22)',  border: 'rgba(252,165,165,0.60)' }
});

const MONSTER_RACE_TAG_KEYS = Object.freeze(
  Object.keys(MONSTER_TAG_DEFS).filter(k => MONSTER_TAG_DEFS[k].layer === 'race')
);
const MONSTER_ELE_TAG_KEYS = Object.freeze(['fire', 'water', 'wind', 'earth']);

// 舊 10 群組 key → 新 15 主種族 key 無痛轉譯表
const LEGACY_RACE_GROUP_MAP = Object.freeze({
  undead: 'undead',
  demon: 'demon',
  dragon: 'dragon',
  divine: 'divine',
  beast: 'beast',
  insect: 'insect',
  demihum: 'demihuman',
  demihuman: 'demihuman',
  human: 'human',
  rasta: 'darkelf',
  darkelf: 'darkelf',
  element: 'element',
  plant: 'plant',
  construct: 'construct',
  yokai: 'yokai',
  thebes: 'temple',
  temple: 'temple',
  structure: 'structure'
});

// 92 種現有 DB.mobs[*].race（外加天使／天使族別名）完整 100% 映射表
const RACE_TO_TAG_MAP = Object.freeze({
  // 不死 (undead)
  '不死': 'undead', '不死族': 'undead', '吸血鬼': 'undead', '殭屍': 'undead',
  '巫妖': 'undead', '靈魂': 'undead', '墳墓守護者': 'undead',
  // 惡魔 (demon)
  '惡魔': 'demon', '眼魔': 'demon', '思克巴': 'demon', '地獄犬': 'demon',
  '阿西塔基奧': 'demon', '死神': 'demon', '異界生物': 'demon',
  // 龍族 (dragon)
  '龍': 'dragon', '龍族': 'dragon', '飛龍': 'dragon',
  // 神族 (divine — 涵蓋神族與天使族)
  '神族': 'divine', '天使': 'divine', '天使族': 'divine',
  // 野獸 (beast)
  '動物': 'beast', '野獸': 'beast', '鯊魚': 'beast', '人魚': 'beast',
  '螃蟹': 'beast', '海星': 'beast', '龍龜': 'beast', '鮟鱇': 'beast',
  '寄居蟹': 'beast', '格利芬': 'beast', '邪惡蜥蜴': 'beast', '獨角獸': 'beast',
  '水生': 'beast', '飛禽': 'beast', '魔狼': 'beast', '奇美拉': 'beast',
  // 蟲類 (insect)
  '昆蟲': 'insect', '蜘蛛': 'insect', '毒蠍': 'insect', '螞蟻': 'insect', '蜈蚣': 'insect',
  // 亞人 (demihuman)
  '妖魔': 'demihuman', '哥布林': 'demihuman', '侏儒': 'demihuman', '安普': 'demihuman',
  '潘': 'demihuman', '狼人': 'demihuman', '蜥蜴人': 'demihuman', '亞人': 'demihuman',
  '巨人': 'demihuman', '鼠人': 'demihuman', '卡司特': 'demihuman', '食人妖精': 'demihuman',
  '蛇女': 'demihuman', '哈維': 'demihuman', '歐吉': 'demihuman', '多羅': 'demihuman',
  '雪怪': 'demihuman', '亞力安': 'demihuman', '牛人': 'demihuman', '梅杜莎': 'demihuman',
  '歐姆': 'demihuman', '喀瑪': 'demihuman', '黑暗棲林者': 'demihuman',
  // 人類 (human)
  '血盟': 'human', '玩家': 'human', '黑騎士': 'human', '長老': 'human',
  '強盜': 'human', '長者': 'human', '法師': 'human', '人形': 'human', '四色': 'human',
  // 黑暗妖精 (darkelf)
  '黑暗精靈': 'darkelf', '黑暗妖精': 'darkelf', '拉斯塔巴德': 'darkelf',
  // 元素 (element)
  '元素': 'element', '地靈': 'element', '鬼火': 'element', '不死鳥': 'element', '精靈': 'element',
  // 植物 (plant)
  '蘑菇': 'plant', '安特': 'plant', '爆彈花': 'plant',
  // 魔法造物 (construct)
  '魔法生物': 'construct', '高崙': 'construct', '魔像': 'construct',
  '變形怪': 'construct', '史萊姆': 'construct', '寶箱': 'construct',
  // 妖怪 (yokai)
  '妖怪': 'yokai',
  // 古神殿 (temple)
  '底比斯': 'temple', '提卡爾': 'temple',
  // 建築 (structure — 攻城豁免)
  '建築': 'structure'
});

// 20 隻原始 race='怪物' 與特殊個體的精準覆寫表（優先以 mobId，實戰物件無 id 時以名稱備援）
const MOB_TAG_OVERRIDE = Object.freeze({
  dom_mob_1a: 'insect',          // 歪曲的楊果里恩
  dom_mob_1b: 'demihuman',       // 歪曲的梅杜莎
  dom_mob_1c: 'demihuman',       // 歪曲的蛇女
  dom_mob_2a: 'demon',           // 不幸的多眼怪
  dom_mob_2c: 'demon',           // 不幸的漂浮之眼
  dom_mob_2e: 'construct',       // 不幸的密密
  dom_mob_3a: 'element',         // 恐怖的火炎蛋
  dom_mob_5d: 'construct',       // 地獄的鋼鐵高崙
  dom_mob_8g: 'demihuman',       // 黑暗守護牛人
  ut_eye_brown: 'demon',         // 魔神之眼(魔族覺醒)
  ut_eye_red: 'demon',           // 魔神之眼(猩紅狂怒)
  ut_eye_blue: 'demon',          // 魔神之眼(冰藍庇護)
  ut_eye_yellow: 'demon',        // 魔神之眼(金黃狂襲)
  ut_eye_purple: 'demon',        // 魔神之眼(紫焰奧術)
  ut_eye_green: 'demon',         // 魔神之眼(翠綠虹吸)
  ut_eye_white: 'demon',         // 魔神之眼(銀白祝福)
  bf_mob_stone_blue: 'construct',// 炎魔的守護石(魔力)
  bf_mob_stone_crack: 'construct',// 炎魔的守護石(裂紋)
  cp_dd_golem: 'construct',      // 惡魔的高崙
  eg_goblin: 'demihuman',        // 黃金寶藏哥布林
  mambo_rabbit: 'beast',         // 曼波兔（原標精靈，實為野獸）
  aur_boss_1: 'divine'           // 墮落光翼使者（天使系頭目）
});

const MOB_NAME_TAG_OVERRIDE = Object.freeze({
  '歪曲的楊果里恩': 'insect',
  '歪曲的梅杜莎': 'demihuman',
  '歪曲的蛇女': 'demihuman',
  '不幸的多眼怪': 'demon',
  '不幸的漂浮之眼': 'demon',
  '不幸的密密': 'construct',
  '恐怖的火炎蛋': 'element',
  '地獄的鋼鐵高崙': 'construct',
  '黑暗守護牛人': 'demihuman',
  '魔神之眼(魔族覺醒)': 'demon',
  '魔神之眼(猩紅狂怒)': 'demon',
  '魔神之眼(冰藍庇護)': 'demon',
  '魔神之眼(金黃狂襲)': 'demon',
  '魔神之眼(紫焰奧術)': 'demon',
  '魔神之眼(翠綠虹吸)': 'demon',
  '魔神之眼(銀白祝福)': 'demon',
  '炎魔的守護石(魔力)': 'construct',
  '炎魔的守護石(裂紋)': 'construct',
  '惡魔的高崙': 'construct',
  '黃金寶藏哥布林': 'demihuman',
  '曼波兔': 'beast',
  '墮落光翼使者': 'divine'
});

function normalizeRaceTagKey(key) {
  if (!key) return null;
  if (MONSTER_TAG_DEFS[key] && MONSTER_TAG_DEFS[key].layer === 'race') return key;
  if (LEGACY_RACE_GROUP_MAP[key]) return LEGACY_RACE_GROUP_MAP[key];
  if (RACE_TO_TAG_MAP[key]) return RACE_TO_TAG_MAP[key];
  return null;
}

// 取得魔物標準四層標籤（純執行期推導，零副作用；接受 mob 物件或 DB.mobs key）
function getMobTags(mobOrId) {
  let id = null;
  let m = null;
  if (typeof mobOrId === 'string') {
    id = mobOrId;
    m = (typeof DB !== 'undefined' && DB && DB.mobs) ? DB.mobs[id] : null;
  } else if (mobOrId && typeof mobOrId === 'object') {
    m = mobOrId;
    id = m.id || m._storyMobId || m._egId || null;
  }
  if (!m) return { race: null, ele: 'none', rank: null, traits: [], noTagBonus: false };

  let race = (id && MOB_TAG_OVERRIDE[id])
    || (m.n && MOB_NAME_TAG_OVERRIDE[m.n])
    || (m.race && RACE_TO_TAG_MAP[m.race])
    || null;

  let rawEle = m.e || m.ele || 'none';
  let ele = MONSTER_ELE_TAG_KEYS.includes(rawEle) ? rawEle : 'none';
  let isElite = !!(m._abyssElite || m._egSpecial || m._grace || (Array.isArray(m._affixes) && m._affixes.length > 0));
  let rank = m.boss ? 'boss' : (isElite ? 'elite' : null);

  let traits = [];
  if (m.un) traits.push('silverWeak');
  if (m.race === '巨人' || (m.n && /巨人|歐吉/.test(m.n))) traits.push('giant');
  if (m.race === '玩家' || m.race === '血盟' || m._pvpDuelFoe || m._npcClanName) traits.push('pvpTarget');

  let raceDef = race ? MONSTER_TAG_DEFS[race] : null;
  return {
    race,
    ele,
    rank,
    traits,
    noTagBonus: !!(raceDef && raceDef.noTagBonus)
  };
}

function mobHasRaceTag(mob, tagKey) {
  let norm = normalizeRaceTagKey(tagKey);
  if (!norm || !mob) return false;
  let t = getMobTags(mob);
  return t.race === norm;
}

function isDragonMob(mob) {
  return mobHasRaceTag(mob, 'dragon');
}

// 選項 2：統一標籤增傷桶軟／硬上限公式（<=60% 原值；>60% 折半遞減；硬上限 100%）
function calcEffectiveTagDmgPct(rawPct) {
  let r = Math.max(0, Number(rawPct) || 0);
  if (r <= TAG_DMG_SOFT_CAP) return +r.toFixed(1);
  let eff = TAG_DMG_SOFT_CAP + (r - TAG_DMG_SOFT_CAP) * 0.5;
  return +Math.min(TAG_DMG_HARD_CAP, eff).toFixed(1);
}

// 唯一標籤徽章渲染入口（電腦版＋手機 390px 共用，同名同色）
function renderTagBadge(tagKey, opts) {
  let def = MONSTER_TAG_DEFS[tagKey];
  if (!def) return '';
  let o = opts || {};
  let text = (o.short && def.short) ? def.short : def.name;
  let active = !!o.active;
  let compact = !!o.compact;
  let glow = active ? `box-shadow:0 0 6px ${def.color};font-weight:800;` : 'font-weight:700;';
  let fs = compact ? '10px' : '11px';
  let pad = compact ? '0 4px' : '1px 6px';
  let arrow = active ? '▲' : '';
  return `<span class="tag-badge tag-layer-${def.layer}${active ? ' is-tag-active' : ''}" style="display:inline-flex;align-items:center;gap:2px;font-size:${fs};line-height:1.35;padding:${pad};border-radius:4px;color:${def.color};background:${def.bg};border:1px solid ${def.border};white-space:nowrap;${glow}">${text}${arrow}</span>`;
}

// 魔物戰鬥卡片標籤列渲染（自動判斷是否命中玩家目前裝備中的遺物石標籤，命中則發光＋▲）
// opts.showEle: 若傳 false 則隱藏屬性徽章（保留「巨大螞蟻的複眼」showMobEle 洞察價值）
function renderMobTagStripHtml(mob, opts) {
  if (!mob) return '';
  let t = getMobTags(mob);
  let rc = (typeof player !== 'undefined' && player && player._rsCombat) ? player._rsCombat : null;
  let o = opts || {};
  let compact = !!o.compact;
  let showEle = (o.showEle !== undefined) ? !!o.showEle : true;
  let html = [];
  if (t.race) {
    let raceActive = !!(rc && !t.noTagBonus && rc.racePctByGroup && rc.racePctByGroup[t.race] > 0);
    if (!raceActive && rc && Array.isArray(rc.mults)) {
      for (let i = 0; i < rc.mults.length; i++) {
        let mu = rc.mults[i];
        if (!mu) continue;
        let spRace = (mu.raceBonus && mu.raceBonus.race) || (mu.raceFlat && mu.raceFlat.race) || (mu.raceDr && mu.raceDr.race);
        if (spRace && (mob.race === spRace || (MONSTER_TAG_DEFS[spRace] && MONSTER_TAG_DEFS[spRace].layer === 'race' && t.race === spRace))) {
          raceActive = true;
          break;
        }
      }
    }
    html.push(renderTagBadge(t.race, { compact, active: raceActive }));
  }
  if (showEle && t.ele && t.ele !== 'none') {
    let eleActive = !!(rc && !t.noTagBonus && rc.elePctByEle && rc.elePctByEle[t.ele] > 0);
    html.push(renderTagBadge(t.ele, { compact, short: compact, active: eleActive }));
  }
  if (!compact && t.traits.includes('silverWeak')) {
    html.push(renderTagBadge('silverWeak', { compact: true }));
  }
  return html.join('');
}
