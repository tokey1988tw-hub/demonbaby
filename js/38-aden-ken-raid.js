// ============================================================
// js/38-aden-ken-raid.js — 👑 亞丁城專屬終極城堡副本《反王的逆襲》
//   四階段劇情連戰：
//     第 1 關：黑騎士防線（黑騎士隊長・克特）
//     第 2 關：魔導禁室（魔導魔女・賽尼斯）
//     第 3 關：王座大廳（反王肯恩）
//     ⚡ 過場：反王戰敗心有不甘，向黑暗女神席琳獻祭自身靈魂借用禁忌之力！
//     第 4 關：席琳血契王座（【闇魂】反王肯恩 ×2 ＋【闇魂】魔女賽尼斯 ×2 ＋【闇魂】黑騎士隊長 ×2 三王同場決戰！）
//   入場資格：血盟持有亞丁城（相容七城統一制），每日每角色通關 1 次（UTC+8 凌晨重置，失敗／中離不扣次數）。
// ============================================================
'use strict';

const ADEN_KEN_RAID_KEY = 'aden_ken';
const ADEN_KEN_EXCHANGE_LIST = [
  { id: 'hlm_ken_rauhel',       cost: 12, tag: '反王套裝' },
  { id: 'amr_ken_rauhel',       cost: 12, tag: '反王套裝' },
  { id: 'glv_ken_rauhel',       cost: 12, tag: '反王套裝' },
  { id: 'bts_ken_rauhel',       cost: 12, tag: '反王套裝' },
  { id: 'wpn_ken_rauhel_sword', cost: 18, tag: '神話武器' },
  { id: 'hlm_senis',            cost: 12, tag: '賽尼斯套裝' },
  { id: 'amr_senis',            cost: 12, tag: '賽尼斯套裝' },
  { id: 'glv_senis',            cost: 12, tag: '賽尼斯套裝' },
  { id: 'clk_senis',            cost: 12, tag: '賽尼斯套裝' },
  { id: 'aden_holy_emblem',     cost: 8,  tag: '突破核心' },
  { id: 'item_relic_protect',   cost: 10, tag: '防爆護符' }
];

let _adenKenUiTab = 'raid';

// ---------- 一、註冊副本怪物、地圖、背景、掉落與進程 ----------
(function registerAdenKenRaid() {
  function init() {
    if (typeof DB === 'undefined' || !DB.mobs || !DB.maps) return;

    // 1. 小怪（第 1～3 關護衛）
    DB.mobs['ken_minion_knight'] = {
      n: '精銳黑騎士', img: 'assets/icons/monsters/黑騎士.png',
      lv: 84, s: 'S', beh: '主動', race: '人形', e: 'none',
      noAutoTeleport: true, noHpCurve: true,
      hp: 16500, ac: -72, dr: 12, mr: 150, exp: 3200, goldMin: 1200, goldMax: 2400,
      atkSpd: 1.3, dmg: [4, 58], db: 115, hit: 76
    };
    DB.mobs['ken_minion_mage'] = {
      n: '暗黑皇家術士', img: 'assets/icons/monsters/血色術士.png',
      lv: 86, s: 'S', beh: '主動', race: '人形', e: 'none', magic: true,
      noAutoTeleport: true, noHpCurve: true,
      hp: 13500, ac: -68, dr: 12, mr: 190, exp: 3400, goldMin: 1200, goldMax: 2400,
      atkSpd: 1.5, dmg: [3, 46], db: 95, hit: 78,
      mag: { skn: '暗影烈箭', cd: 55, chance: 0.5, dmg: [5, 24], db: 220, ele: 'none' }
    };

    // 2. 第 1 關頭目：黑騎士隊長・克特
    DB.mobs['ken_raid_kurt_1'] = {
      hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '黑騎士隊長・克特', img: 'assets/icons/monsters/克特.png',
      lv: 80, s: 'L', beh: '主動', race: '人形', e: 'wind',
      hp: 105000, ac: -78, dr: 20, mr: 175, exp: 11000, goldMin: 8000, goldMax: 14000,
      atkSpd: 1.5, dmg: [4, 72], db: 150, hit: 85,
      mag:  { skn: '闇雷斬',   cd: 55, chance: 0.55, dmg: [6, 32], db: 320, ele: 'wind', sec: { type: 'paralyze', pbase: 245 } },
      mag2: { skn: '衝擊之暈', cd: 90, chance: 0.35, dmg: [5, 28], db: 260, ele: 'none', sec: { type: 'stun', pbase: 240, dur: 3 } }
    };

    // 3. 第 2 關頭目：魔導魔女・賽尼斯
    DB.mobs['ken_raid_senis_1'] = {
      hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '魔導魔女・賽尼斯', img: 'assets/icons/monsters/魔女賽尼斯.png',
      lv: 84, s: 'L', beh: '主動', race: '人形', e: 'water', magic: true,
      hp: 100000, ac: -74, dr: 20, mr: 210, exp: 12500, goldMin: 9000, goldMax: 16000,
      atkSpd: 1.6, dmg: [3, 55], db: 130, hit: 88,
      mag:  { skn: '冰雪暴',   cd: 55, chance: 0.55, dmg: [6, 36], db: 350, ele: 'water', sec: { type: 'freeze', pbase: 255 } },
      mag2: { skn: '流星雨',   cd: 80, chance: 0.50, dmg: [8, 42], db: 410, ele: 'fire',  sec: { type: 'burn', tick: 3, d: 160, dur: 12, pbase: 250 } },
      mag3: { skn: '黑魔禁言', cd: 100, chance: 0.35, type: 'silence', pbase: 250 }
    };

    // 4. 第 3 關頭目：反王肯恩（v4.21a 獨立採用天堂 R spriteId 8817+8818+8819 HD 動畫）
    DB.mobs['ken_raid_ken_1'] = {
      hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '反王肯恩', animKey: '反王肯恩_逆襲', img: 'assets/icons/monsters/反王肯恩_逆襲.png',
      lv: 88, s: 'L', beh: '主動', race: '人形', e: 'none',
      hp: 135000, ac: -86, dr: 25, mr: 200, exp: 15000, goldMin: 12000, goldMax: 20000,
      atkSpd: 1.35, dmg: [4, 95], db: 195, hit: 94,
      mag:  { skn: '霸王劍氣', cd: 50, chance: 0.60, dmg: [7, 42], db: 420, ele: 'none' },
      mag2: { skn: '王權威壓', cd: 85, chance: 0.45, dmg: [5, 34], db: 340, ele: 'none', sec: { type: 'slow', pbase: 265, dur: 12 } }
    };

    // 5. 第 4 關（席琳血契王座）：向席琳獻祭靈魂後，三王同時降臨且實力嚴格加倍 (×2)！
    DB.mobs['ken_raid_senis_2'] = {
      hard: true, boss: true, shilenAwakened: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '【闇魂】魔女賽尼斯', img: 'assets/icons/monsters/魔女賽尼斯.png',
      lv: 96, s: 'L', beh: '主動', race: '惡魔', e: 'water', magic: true,
      hp: 175000, ac: -90, dr: 28, mr: 270, exp: 20000, goldMin: 25000, goldMax: 42000,
      atkSpd: 1.45, dmg: [3, 110], db: 260, hit: 102,
      mag:  { skn: '闇冰風暴',   cd: 55, chance: 0.60, dmg: [6, 56], db: 560, ele: 'water', sec: { type: 'freeze', pbase: 295 } },
      mag2: { skn: '席琳流星雨', cd: 85, chance: 0.55, dmg: [8, 64], db: 640, ele: 'fire',  sec: { type: 'burn', tick: 3, d: 240, dur: 15, pbase: 290 } },
      mag3: { skn: '席琳闇癒',   cd: 120, chance: 0.85, healAllies: true, healPct: 0.06 }
    };

    DB.mobs['ken_raid_ken_2'] = {
      hard: true, boss: true, shilenAwakened: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '【闇魂】反王肯恩', animKey: '反王肯恩_逆襲', img: 'assets/icons/monsters/反王肯恩_逆襲.png',
      lv: 99, s: 'L', beh: '主動', race: '惡魔', e: 'none',
      hp: 300000, ac: -102, dr: 30, mr: 270, exp: 26000, goldMin: 40000, goldMax: 65000,
      atkSpd: 1.2, dmg: [4, 190], db: 390, hit: 110,
      mag:  { skn: '席琳滅世劍氣', cd: 55,  chance: 0.65, dmg: [8, 60],  db: 680, ele: 'none', sec: { type: 'armorBreak', pbase: 295, dur: 12 } },
      mag2: { skn: '闇王威壓',     cd: 90,  chance: 0.50, dmg: [7, 50],  db: 560, ele: 'none', sec: { type: 'evilAura', pbase: 290, dur: 12 } },
      mag3: { skn: '席琳噬魂斬',   cd: 120, chance: 0.45, dmg: [10, 62], db: 860, ele: 'none' }
    };

    DB.mobs['ken_raid_kurt_2'] = {
      hard: true, boss: true, shilenAwakened: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '【闇魂】黑騎士隊長・克特', img: 'assets/icons/monsters/克特.png',
      lv: 95, s: 'L', beh: '主動', race: '惡魔', e: 'wind',
      hp: 180000, ac: -96, dr: 28, mr: 245, exp: 20000, goldMin: 25000, goldMax: 42000,
      atkSpd: 1.35, dmg: [4, 144], db: 300, hit: 100,
      mag:  { skn: '闇雷破陣斬',   cd: 60, chance: 0.60, dmg: [7, 48], db: 520, ele: 'wind', sec: { type: 'paralyze', pbase: 280 } },
      mag2: { skn: '暗黑衝擊之暈', cd: 95, chance: 0.35, dmg: [6, 40], db: 440, ele: 'none', sec: { type: 'stun', pbase: 270, dur: 3 } }
    };

    // 6. 地圖池與背景圖
    DB.maps['aden_ken_stage_1'] = ['ken_minion_knight'];
    DB.maps['aden_ken_stage_2'] = ['ken_minion_mage'];
    DB.maps['aden_ken_stage_3'] = ['ken_minion_knight', 'ken_minion_mage'];
    DB.maps['aden_ken_stage_4'] = ['ken_raid_senis_2', 'ken_raid_ken_2', 'ken_raid_kurt_2'];

    if (typeof SPECIAL_AREA_BG !== 'undefined') {
      SPECIAL_AREA_BG['aden_ken_stage_1'] = 'assets/area/1920x1080/肯特外門區.webp';
      SPECIAL_AREA_BG['aden_ken_stage_2'] = 'assets/area/1920x1080/冥法軍王之室.webp';
      SPECIAL_AREA_BG['aden_ken_stage_3'] = 'assets/area/1920x1080/風木內城.webp';
      SPECIAL_AREA_BG['aden_ken_stage_4'] = 'assets/area/1920x1080/受詛咒的黑暗妖精聖地.webp';
    }

    // 7. 頭目與小怪掉落表（席琳結晶／遺物席琳結晶一律由席琳／瘋狂席琳世界全局低率掉落，不於普通世界掉落）
    if (typeof MOB_DROPS !== 'undefined') {
      const _akDrops = {
        '精銳黑騎士': [['mat_black_blood', 4]],
        '暗黑皇家術士': [['mat_black_blood', 4]],
        '黑騎士隊長・克特': [
          ['mat_ken_soul_crystal', 25],
          ['hlm_kurt', 4], ['amr_kurt', 4], ['glv_ken_rauhel', 0.4], ['bts_ken_rauhel', 0.4]
        ],
        '魔導魔女・賽尼斯': [
          ['mat_ken_soul_crystal', 25],
          ['hlm_senis', 0.4], ['glv_senis', 0.4], ['scroll_weapon_b', 2], ['scroll_armor_b', 2]
        ],
        '反王肯恩': [
          ['mat_ken_soul_crystal', 40],
          ['hlm_ken_rauhel', 0.5], ['amr_ken_rauhel', 0.4], ['scroll_weapon_b', 3], ['scroll_armor_b', 3]
        ],
        '【闇魂】黑騎士隊長・克特': [
          ['mat_ken_soul_crystal', 50], ['aden_holy_emblem', 12],
          ['item_quality_protect', 8], ['glv_ken_rauhel', 1.2], ['bts_ken_rauhel', 1.2]
        ],
        '【闇魂】魔女賽尼斯': [
          ['mat_ken_soul_crystal', 50], ['aden_holy_emblem', 15],
          ['item_relic_protect', 6], ['hlm_senis', 1.2], ['amr_senis', 1.0], ['glv_senis', 1.2], ['clk_senis', 1.2]
        ],
        '【闇魂】反王肯恩': [
          ['mat_ken_soul_crystal', 80], ['aden_holy_emblem', 25],
          ['item_relic_protect', 10], ['hlm_ken_rauhel', 1.5], ['amr_ken_rauhel', 1.2], ['wpn_ken_rauhel_sword', 1.0]
        ]
      };
      // 🔧 v4.65.30 改為非破壞合併：避免 DOMContentLoaded 二次 init() 覆寫掉 js/44 補回的闇魂 T4 遺物石
      for (const _mn in _akDrops) {
        if (!Array.isArray(MOB_DROPS[_mn])) {
          MOB_DROPS[_mn] = _akDrops[_mn].map(e => e.slice());
        } else {
          for (const _ent of _akDrops[_mn]) {
            if (!MOB_DROPS[_mn].some(r => Array.isArray(r) && r[0] === _ent[0])) {
              MOB_DROPS[_mn].push(_ent.slice());
            }
          }
        }
      }
    }

    // 8. 註冊至副本引擎（獨立於 DRAGON_RAID_ORDER 六龍選單，專屬由亞丁城內殿進入！）
    if (typeof DRAGON_RAIDS !== 'undefined') {
      const cfg = {
        key: ADEN_KEN_RAID_KEY,
        icon: '👑',
        shortName: '反王的逆襲',
        name: '亞丁終極副本：反王的逆襲',
        elemText: '亞丁城專屬・席琳血契三王加倍決戰',
        textCls: 'text-fuchsia-300',
        btnCls: 'bg-fuchsia-900 hover:bg-fuchsia-800 border-fuchsia-500',
        returnTown: 'town_aden_castle',
        returnTownName: '亞丁城內殿',
        areas: ['aden_ken_stage_1', 'aden_ken_stage_2', 'aden_ken_stage_3', 'aden_ken_stage_4'],
        areaNames: {
          aden_ken_stage_1: '反王的逆襲・黑騎士防線（1/4）',
          aden_ken_stage_2: '反王的逆襲・魔導禁室（2/4）',
          aden_ken_stage_3: '反王的逆襲・亞丁王座大廳（3/4）',
          aden_ken_stage_4: '反王的逆襲・席琳血契王座（最終戰）'
        },
        areaBoss: {
          aden_ken_stage_1: 'ken_raid_kurt_1',
          aden_ken_stage_2: 'ken_raid_senis_1',
          aden_ken_stage_3: 'ken_raid_ken_1',
          aden_ken_stage_4: 'ken_raid_ken_2'
        },
        lairMap: 'aden_ken_stage_4',
        wildDragon: 'ken_minion_knight',
        finalBossName: '【闇魂】反王肯恩與席琳血契三巨頭',
        dayKeyPrefix: 'fb5_aden_ken_role_clear_day_v1_',
        clearField: 'adenKenClearDay',
        onStageAdvance: function (nextStage, mapKey) {
          if (nextStage === 2) {
            logSys('<span class="text-purple-300 font-bold">⚔️ 黑騎士隊長・克特倒下！</span>你衝破防線踏入魔導禁室——<b class="text-fuchsia-300">魔導魔女・賽尼斯</b>正凝聚冰火魔力迎戰！');
          } else if (nextStage === 3) {
            logSys('<span class="text-amber-300 font-bold">🔮 魔導魔女・賽尼斯退敗！</span>王座大門轟然敞開——篡位之主<b class="text-rose-400">反王肯恩</b>拔出黑曜巨劍坐鎮中央！');
          } else if (nextStage === 4) {
            logSys('<span class="text-fuchsia-400 font-bold">🖤【劇情轉場・席琳血契】反王肯恩單膝跪地、心有不甘！</span>');
            logSys('<span class="text-rose-300 font-bold">「我肯恩絕不敗於此地……黑暗女神席琳啊！收下我的靈魂吧！賜予我與忠臣們加倍的禁忌闇力，只為擊潰眼前之人！」</span>');
            logSys('<span class="text-fuchsia-300 font-bold">⚡ 漆黑魔焰吞沒亞丁王座！獲得席琳黑暗力量的【闇魂】反王肯恩（能力×2）＋【闇魂】魔女賽尼斯（能力×2）＋【闇魂】黑騎士隊長（能力×2）同時降臨！</span>');
            if (typeof state !== 'undefined' && !state.ff) {
              try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {}
              showAdenKenAwakenBanner();
            }
          } else {
            logSys(`<span class="text-fuchsia-300 font-bold">👑 繼續深入——${ANTHARAS_AREA_NAMES[mapKey] || mapKey}。</span>`);
          }
        },
        onClear: function () {
          if (typeof gainItem === 'function') {
            gainItem('item_ken_raid_box', 1, true, true);
            gainItem('mat_ken_soul_crystal', 1, true, true);
          }
          logSys('<span class="text-amber-300 font-bold">🎁【反王的逆襲・制霸獎勵】獲得【反王的逆襲討伐箱】×1、【反王的闇魂結晶】×1！</span>');
        }
      };
      DRAGON_RAIDS[ADEN_KEN_RAID_KEY] = cfg;
      if (typeof ANTHARAS_AREA_NAMES !== 'undefined') Object.assign(ANTHARAS_AREA_NAMES, cfg.areaNames);
      if (typeof ANTHARAS_AREA_BOSS !== 'undefined') Object.assign(ANTHARAS_AREA_BOSS, cfg.areaBoss);
      if (typeof ANTHARAS_AREA_MULTI_BOSS !== 'undefined') {
        ANTHARAS_AREA_MULTI_BOSS['aden_ken_stage_4'] = ['ken_raid_senis_2', 'ken_raid_ken_2', 'ken_raid_kurt_2'];
      }
      if (typeof DRAGON_RAID_LAIRS !== 'undefined') {
        DRAGON_RAID_LAIRS['aden_ken_stage_4'] = {
          raidKey: ADEN_KEN_RAID_KEY,
          boss: 'ken_raid_ken_2',
          wildDragon: 'ken_minion_knight',
          finalBossName: cfg.finalBossName,
          shortName: cfg.shortName,
          returnTown: cfg.returnTown
        };
      }
    }

    // 9. 動畫註冊（完整幀動畫＋真實影子＋第 4 關紫黑闇魂特效）
    const animEntries = [
      ['精銳黑騎士', '黑騎士'],
      ['暗黑皇家術士', '血色術士'],
      ['黑騎士隊長・克特', '克特'],
      ['魔導魔女・賽尼斯', '魔女賽尼斯'],
      ['反王肯恩', '反王肯恩'],
      ['反王肯恩_逆襲', '反王肯恩_逆襲'],
      ['【闇魂】黑騎士隊長・克特', '克特'],
      ['【闇魂】魔女賽尼斯', '魔女賽尼斯'],
      ['【闇魂】反王肯恩', '反王肯恩_逆襲']
    ];
    animEntries.forEach(([name, target]) => {
      if (typeof MOB_ANIM_NAMES !== 'undefined') MOB_ANIM_NAMES.add(name);
      if (typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined') MOB_ANIM_SPRITE_SHADOW.add(name);
      if (typeof MOB_ANIM_ALIAS !== 'undefined' && name !== target) MOB_ANIM_ALIAS[name] = target;
    });
    if (typeof MOB_ANIM_WEAPON_FX !== 'undefined') {
      MOB_ANIM_WEAPON_FX.add('反王肯恩_逆襲');
    }
    if (typeof MOB_PARTY_AOE_SKILLS !== 'undefined') {
      MOB_PARTY_AOE_SKILLS.add('闇冰風暴');
    }

    // 10. 註冊亞丁城內殿專屬 NPC：「王室近衛長・德波羅修」
    if (DB.towns && DB.towns['town_aden_castle'] && Array.isArray(DB.towns['town_aden_castle'].npcs)) {
      let exists = DB.towns['town_aden_castle'].npcs.some(n => n && n.id === 'npc_aden_ken_raid');
      if (!exists) {
        DB.towns['town_aden_castle'].npcs.push({
          id: 'npc_aden_ken_raid',
          n: '王室近衛長・德波羅修',
          title: '反王的逆襲',
          type: 'quest',
          spr: '3858'
        });
      }
    }
  }

  init();
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  }
})();

// ---------- 二、第 3 → 第 4 關劇情演出浮層（不擋戰鬥，3.2 秒自動淡出）----------
function showAdenKenAwakenBanner() {
  try {
    if (typeof document === 'undefined' || !document.body) return;
    let old = document.getElementById('aden-ken-awaken-banner');
    if (old) old.remove();
    let el = document.createElement('div');
    el.id = 'aden-ken-awaken-banner';
    el.style.cssText = [
      'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9999;pointer-events:none;',
      'max-width:620px;width:90%;padding:16px 22px;border-radius:10px;text-align:center;',
      'background:linear-gradient(135deg,rgba(46,16,101,0.96),rgba(88,28,135,0.95),rgba(127,29,29,0.95));',
      'border:2px solid #e879f9;box-shadow:0 0 32px rgba(192,38,211,0.75),inset 0 0 20px rgba(0,0,0,0.6);',
      'color:#fdf4ff;transition:opacity 0.6s ease;'
    ].join('');
    el.innerHTML = `
      <div style="font-size:12px;letter-spacing:3px;color:#f0abfc;font-weight:bold;">🖤 席琳血契發動・最終決戰 🖤</div>
      <div style="font-size:20px;font-weight:900;color:#fde047;margin:4px 0;text-shadow:0 2px 8px #000;">反王肯恩獻祭靈魂！闇魂三巨頭（能力×2）同時降臨！</div>
      <div style="font-size:12px;color:#fecdd3;line-height:1.5;">「黑暗女神席琳啊！收下我的靈魂，賜予我與忠臣們加倍的力量，只為打敗眼前之人！」</div>
    `;
    document.body.appendChild(el);
    setTimeout(() => { if (el) el.style.opacity = '0'; }, 2800);
    setTimeout(() => { if (el && el.parentNode) el.remove(); }, 3500);
  } catch (e) {}
}

// ---------- 三、進入副本與結晶保底兌換 ----------
function enterAdenKenRaid() {
  let ownsAden = (typeof clanOwnsCastle === 'function')
    ? clanOwnsCastle('aden', player)
    : ((typeof clanGetCastleCity === 'function' ? clanGetCastleCity(player) : null) === 'aden');
  if (!ownsAden) {
    if (typeof alertSysMsg === 'function') alertSysMsg('必須由血盟持有【亞丁城】才可挑戰專屬終極副本《反王的逆襲》！');
    return false;
  }
  if (typeof antharasEnter === 'function') {
    antharasEnter(ADEN_KEN_RAID_KEY);
    return !!(typeof state !== 'undefined' && state && state.antharas && state._dragonRaidKey === ADEN_KEN_RAID_KEY);
  }
  return false;
}

function exchangeAdenKenCrystal(itemId) {
  let row = ADEN_KEN_EXCHANGE_LIST.find(r => r.id === itemId);
  if (!row || typeof DB === 'undefined' || !DB.items || !DB.items[itemId]) return false;
  let have = (typeof countPlayerItem === 'function') ? countPlayerItem('mat_ken_soul_crystal') : 0;
  if (have < row.cost) {
    if (typeof alertSysMsg === 'function') alertSysMsg(`【反王的闇魂結晶】不足！需要 ${row.cost} 顆（目前持有：${have}）。`);
    return false;
  }
  if (typeof consumePlayerItem === 'function' && !consumePlayerItem('mat_ken_soul_crystal', row.cost)) {
    if (typeof alertSysMsg === 'function') alertSysMsg('扣除闇魂結晶失敗，請稍後重試。');
    return false;
  }
  if (typeof gainItem === 'function') gainItem(itemId, 1, false, true);
  let nm = DB.items[itemId].n || itemId;
  if (typeof logSys === 'function') {
    logSys(`<span class="text-fuchsia-300 font-bold">🖤【亞丁保底兌換】</span>消耗 ${row.cost} 顆【反王的闇魂結晶】，兌換了 <b class="text-amber-300">${nm}</b>！`);
  }
  if (typeof saveGame === 'function') saveGame();
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  renderAdenKenRaidUI();
  return true;
}

function setAdenKenUiTab(tab) {
  _adenKenUiTab = (tab === 'shop') ? 'shop' : 'raid';
  renderAdenKenRaidUI();
}

// ---------- 四、亞丁內殿 NPC 專屬介面 ----------
function renderAdenKenRaidUI(targetContainer) {
  let cont = targetContainer || document.getElementById('interaction-content') || document.getElementById('town-interaction-container');
  if (!cont || typeof player === 'undefined' || !player) return;

  let ownsAden = (typeof clanOwnsCastle === 'function')
    ? clanOwnsCastle('aden', player)
    : ((typeof clanGetCastleCity === 'function' ? clanGetCastleCity(player) : null) === 'aden');
  let usedToday = (typeof antharasPartyUsedToday === 'function') ? antharasPartyUsedToday(ADEN_KEN_RAID_KEY) : [];
  let cleared = usedToday.length > 0;
  let crystals = (typeof countPlayerItem === 'function') ? countPlayerItem('mat_ken_soul_crystal') : 0;

  let navHtml = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
      <button type="button" onclick="setAdenKenUiTab('raid')" style="padding:8px;border-radius:6px;font-weight:bold;font-size:13px;cursor:pointer;border:1px solid ${_adenKenUiTab === 'raid' ? '#e879f9' : '#475569'};background:${_adenKenUiTab === 'raid' ? 'rgba(134,25,143,0.55)' : '#1e293b'};color:${_adenKenUiTab === 'raid' ? '#fdf4ff' : '#cbd5e1'};">⚔️ 挑戰《反王的逆襲》</button>
      <button type="button" onclick="setAdenKenUiTab('shop')" style="padding:8px;border-radius:6px;font-weight:bold;font-size:13px;cursor:pointer;border:1px solid ${_adenKenUiTab === 'shop' ? '#fbbf24' : '#475569'};background:${_adenKenUiTab === 'shop' ? 'rgba(146,64,14,0.55)' : '#1e293b'};color:${_adenKenUiTab === 'shop' ? '#fef3c7' : '#cbd5e1'};">🖤 闇魂結晶兌換（持有 ${crystals}）</button>
    </div>
  `;

  let bodyHtml = '';
  if (_adenKenUiTab === 'raid') {
    let stages = [
      { n: '第 1 關・黑騎士防線', boss: '黑騎士隊長・克特', desc: 'Lv.80・HP 55,000｜闇雷斬（麻痺）、衝擊之暈', color: '#93c5fd' },
      { n: '第 2 關・魔導禁室',   boss: '魔導魔女・賽尼斯', desc: 'Lv.84・HP 48,000｜冰雪暴（冰凍）、流星雨（燃燒）、黑魔禁言', color: '#c084fc' },
      { n: '第 3 關・亞丁王座大廳', boss: '反王肯恩', desc: 'Lv.88・HP 90,000｜霸王劍氣、王權威壓（緩速）', color: '#fda4af' },
      { n: '第 4 關・席琳血契王座（最終戰）', boss: '【闇魂】反王肯恩(×2) ＋ 魔女賽尼斯(×2) ＋ 黑騎士隊長(×2)', desc: '反王戰敗後向席琳獻祭靈魂！三王同時降臨且能力加倍（HP 180K / 96K / 110K）；賽尼斯將持續施放「席琳闇癒」替同盟補血！', color: '#f0abfc' }
    ];
    let stageHtml = stages.map((st, i) => `
      <div style="background:${i === 3 ? 'rgba(88,28,135,0.35)' : 'rgba(15,23,42,0.75)'};border:1px solid ${i === 3 ? '#c026d3' : '#334155'};border-radius:6px;padding:8px 10px;margin-bottom:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12px;font-weight:bold;color:${st.color};">${st.n}</span>
          <span style="font-size:12px;font-weight:bold;color:#fde047;">${st.boss}</span>
        </div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:3px;">${st.desc}</div>
      </div>
    `).join('');

    let canEnter = ownsAden && !cleared;
    let btnText = !ownsAden
      ? '🔒 需持有亞丁城才可進入'
      : (cleared ? `今日已通關（${usedToday.map(r => r.name).join('、')}）` : '👑 踏入亞丁終極副本《反王的逆襲》');

    bodyHtml = `
      <div style="background:rgba(30,27,38,0.85);border:1px solid #a21caf;border-radius:6px;padding:10px;margin-bottom:10px;font-size:12px;color:#e2e8f0;line-height:1.6;">
        <b style="color:#f0abfc;">📜 副本情報：</b>與六龍（哈爾巴斯／奧拉奇里亞）同級（Lv90～100 穩刷取向），每日每角色限通關 <b>1 次</b>（UTC+8 凌晨重置，與六龍次數獨立計算，<b>死亡／中離不扣次數</b>）。<br>
        <b style="color:#fde047;">🎁 通關必得：</b>【反王的逆襲討伐箱】×1（必出 <b>亞丁聖徽 ×1～2</b>、遺物席琳結晶、闇魂結晶 ×2，高機率開出王室護符／守護符／神話裝備）＋【反王的闇魂結晶】×1！
      </div>
      ${stageHtml}
      <button type="button" onclick="enterAdenKenRaid()" ${canEnter ? '' : 'disabled'} style="width:100%;margin-top:6px;padding:12px;border-radius:6px;font-weight:bold;font-size:14px;cursor:${canEnter ? 'pointer' : 'not-allowed'};background:${canEnter ? 'linear-gradient(135deg,#86198f,#9f1239)' : '#374151'};border:1px solid ${canEnter ? '#f0abfc' : '#4b5563'};color:#fff;">
        ${btnText}
      </button>
    `;
  } else {
    let cards = ADEN_KEN_EXCHANGE_LIST.map(row => {
      let d = (typeof DB !== 'undefined' && DB.items && DB.items[row.id]) || {};
      let ok = crystals >= row.cost;
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:6px;border:1px solid ${ok ? '#a21caf' : '#334155'};background:rgba(15,23,42,0.8);margin-bottom:6px;">
          <div style="min-width:0;flex:1;">
            <div style="font-size:13px;font-weight:bold;color:#fde68a;">${d.n || row.id} <span style="font-size:10px;padding:1px 5px;border-radius:3px;background:#3b0764;color:#e879f9;margin-left:4px;">${row.tag}</span></div>
            <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${d.d || ''}</div>
          </div>
          <button type="button" onclick="exchangeAdenKenCrystal('${row.id}')" ${ok ? '' : 'disabled'} style="shrink:0;padding:6px 12px;border-radius:5px;font-size:12px;font-weight:bold;cursor:${ok ? 'pointer' : 'not-allowed'};background:${ok ? 'linear-gradient(135deg,#7e22ce,#b45309)' : '#374151'};border:1px solid ${ok ? '#fde047' : '#4b5563'};color:#fff;white-space:nowrap;">
            🖤 ${row.cost} 結晶兌換
          </button>
        </div>
      `;
    }).join('');
    bodyHtml = `
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:8px;">
        目前持有 <b style="color:#f0abfc;">【反王的闇魂結晶】×${crystals}</b>（通關《反王的逆襲》與開啟討伐箱皆穩定獲得，可保底自選神話套裝與亞丁聖徽）。
      </div>
      <div style="max-height:380px;overflow-y:auto;">${cards}</div>
    `;
  }

  cont.innerHTML = `
    <div style="max-width:860px;margin:0 auto;font-family:inherit;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <div>
          <div style="font-size:20px;font-weight:bold;color:#f0abfc;">👑 亞丁城終極副本：反王的逆襲</div>
          <div style="font-size:12px;color:#9ca3af;margin-top:2px;">王室近衛長・德波羅修｜守護亞丁王權，斬斷反王肯恩與席琳的闇魂逆襲</div>
        </div>
        <button onclick="closeNpcInteraction()" style="background:#374151;border:none;color:#d1d5db;padding:4px 10px;border-radius:4px;cursor:pointer;">✕ 關閉</button>
      </div>
      ${navHtml}
      ${bodyHtml}
    </div>
  `;
  cont.classList.remove('hidden');
}

if (typeof window !== 'undefined') {
  window.ADEN_KEN_RAID_KEY = ADEN_KEN_RAID_KEY;
  window.ADEN_KEN_EXCHANGE_LIST = ADEN_KEN_EXCHANGE_LIST;
  window.renderAdenKenRaidUI = renderAdenKenRaidUI;
  window.enterAdenKenRaid = enterAdenKenRaid;
  window.exchangeAdenKenCrystal = exchangeAdenKenCrystal;
  window.setAdenKenUiTab = setAdenKenUiTab;
  window.showAdenKenAwakenBanner = showAdenKenAwakenBanner;
}
