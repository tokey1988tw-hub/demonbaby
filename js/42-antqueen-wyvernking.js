// ============================================================
// js/42-antqueen-wyvernking.js — v4.3 新版巨蟻女皇巢穴副本 ＆ 龍之谷巨大飛龍王
//   一、👑 新版巨蟻女皇巢穴（4 層獨立進階副本・每日 1 次 UTC+8 重置・失敗不扣次數）：
//       1F 黃金沙道（黃金突擊蟻王）→ 2F 白蟻孵育廳（孵育白蟻總管）→
//       3F 王室禁衛迴廊（王室黃金近衛蟻將）→ 4F 女皇黃金王座（巨蟻女皇・王座之主 → 變身【覺醒】黃金巨蟻女皇！）
//       入口 NPC：奇岩城鎮【沙丘探勘隊長・安托萬】（npc_antqueen_raid，全遊戲唯一入口，三頁籤即時切換＋女皇／飛龍王秘寶鍛造）
//   二、🐉 龍之谷隱藏霸主「巨大飛龍王」：
//       每次進入「龍之谷（dragon_valley）」隨機於 10～20 之間設定門檻；
//       玩家停留龍之谷連續擊殺 BOSS「飛龍」達 10～20 隻隨機門檻時，立即喚醒【巨大飛龍王】降臨場上！
//       （離開龍之谷重置連殺；擊殺後隨機抽取下一輪 10～20 門檻可持續循環挑戰）
//   三、🌟 新增 6 件神話裝備全面接入 v4.2.3「神話材料強化系統」（以【神話強化卷軸】為核心材料之一・100% 必成不爆裝）
// ============================================================
'use strict';

const ANTQUEEN_RAID_KEY = 'ant_queen_raid';
const ANTQUEEN_MIN_LEVEL = 75;
const WYVERN_KING_MIN_STREAK = 10;
const WYVERN_KING_MAX_STREAK = 20;
const WYVERN_KING_BOSS_ID = 'giant_wyvern_king';

let _aqwkNpcTab = 'raid';

// ---------- 一、註冊 11 件全新道具／神話裝備、10 隻怪物、4 層副本與掉落表 ----------
(function registerAntQueenAndWyvernKing() {
  function bindHdAnim(displayName, dirName, opts) {
    if (typeof MOB_ANIM_NAMES !== 'undefined') MOB_ANIM_NAMES.add(displayName);
    if (typeof MOB_ANIM_ALIAS !== 'undefined' && dirName !== displayName) MOB_ANIM_ALIAS[displayName] = dirName;
    if (opts && opts.shadow && typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined') MOB_ANIM_SPRITE_SHADOW.add(displayName);
    if (opts && opts.weapon && typeof MOB_ANIM_WEAPON_FX !== 'undefined') MOB_ANIM_WEAPON_FX.add(displayName);
    if (opts && opts.big && typeof MOB_ANIM_BIG !== 'undefined') MOB_ANIM_BIG.add(displayName);
  }

  function init() {
    if (typeof DB === 'undefined' || !DB.items || !DB.mobs || !DB.maps) return;

    // 1. 新增 11 件道具與神話裝備（全數對應 64×64 專屬 PNG 圖示，零缺圖）
    const newItems = {
      // === 新版巨蟻女皇巢穴素材＆寶箱 ===
      mat_antqueen_shell: {
        n: '巨蟻女皇的黃金甲殼', type: 'etc', p: 15000, c: 'text-amber-300', noUse: true, gachaWeight: 0,
        d: '【新版巨蟻女皇巢穴素材】散發純金光澤的王室蟻后硬殼，可用於奇岩城鎮【安托萬】鍛造巨蟻女皇神話裝備，亦為女皇神話裝備之神話材料強化核心素材。'
      },
      mat_antqueen_wax: {
        n: '女皇王室密蠟', type: 'etc', p: 25000, c: 'text-yellow-300', noUse: true, gachaWeight: 0,
        d: '【新版巨蟻女皇巢穴稀材】凝聚蟻后生命魔力的黃金密蠟結晶，用於鍛造與神話材料強化巨蟻女皇神話系列裝備。'
      },
      item_antqueen_box: {
        n: '巨蟻女皇的黃金寶箱', type: 'misc', p: 0, c: 'text-amber-300', eff: 'antqueen_box', batchUse: true, noJunk: true, gachaWeight: 0,
        d: '【新版巨蟻女皇巢穴通關寶箱】開啟必得金幣、巨蟻女皇的黃金甲殼與女皇王室密蠟，並有機會開出祝福強化卷軸、巨蟻女皇的金／銀翅膀，以及神話級【巨蟻女皇的王冠】或【巨蟻女皇的項鍊】！支援批量開啟。'
      },
      // === 巨蟻女皇 4 件神話裝備（全部自動納入神話材料強化，含神話強化卷軸） ===
      hlm_antqueen_crown: {
        n: '巨蟻女皇的王冠', legend: true, mythic: true, type: 'arm', slot: 'helm', req: 'all', safe: 0, p: 3200000, gachaWeight: 0, c: 'c-mythic',
        ac: 7, mr: 18, resEarth: 15, resWater: 15, resWind: 15, resFire: 15, mhp: 220, mmp: 100,
        extraDmg: 6, extraHit: 6, dr: 5, abnormalResist: 15,
        d: '【神話】新版巨蟻女皇巢穴王座象徵。AC -7、MR +18、四抗 +15、HP +220、MP +100、全傷 +6、全命 +6、減傷 +5、異常抗性 +15%。僅可透過「🌟 神話材料強化」以神話強化卷軸與女皇素材淬鍊至 +15。'
      },
      amu_antqueen_neck: {
        n: '巨蟻女皇的項鍊', legend: true, mythic: true, type: 'acc', slot: 'amulet', req: 'all', safe: 0, p: 3200000, gachaWeight: 0, c: 'c-mythic',
        ac: 4, mhp: 200, mmp: 120, str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1,
        meleeDmg: 7, rangedDmg: 7, mdmg: 7, meleeHit: 7, rangedHit: 7, magicHit: 7, dr: 4, abnormalResist: 12,
        d: '【神話】封印黃金蟻后心核的王室墜飾。AC -4、HP +200、MP +120、全六維 +1、近／遠／魔傷 +7、全命中 +7、減傷 +4、異常抗性 +12%。僅可透過「🌟 神話材料強化」以神話強化卷軸與女皇素材淬鍊至 +5。'
      },
      clk_antqueen_gold_awaken: {
        n: '覺醒巨蟻女皇的金翅膀', legend: true, mythic: true, type: 'arm', slot: 'cloak', req: 'all', safe: 0, p: 3500000, gachaWeight: 0, c: 'c-mythic',
        ac: 7, mr: 14, mrPerEn: 2, mhp: 280, hpR: 22, str: 2, dex: 2, meleeDmg: 7, rangedDmg: 7, dr: 5, moveSpeedPct: 6, immPoison: true,
        d: '【神話】以 +7 巨蟻女皇的金翅膀融合女皇黃金甲殼昇華而成的神話神翼。AC -7、MR +14（每強化 +1 再 +2）、HP +280、回血 +22、力量／敏捷 +2、近／遠傷 +7、減傷 +5、移速 +6%、免疫中毒。限以神話材料強化至 +15。'
      },
      clk_antqueen_silver_awaken: {
        n: '覺醒巨蟻女皇的銀翅膀', legend: true, mythic: true, type: 'arm', slot: 'cloak', req: 'all', safe: 0, p: 3500000, gachaWeight: 0, c: 'c-mythic',
        ac: 6, mr: 16, mrPerEn: 2, mhp: 150, mmp: 240, mpR: 22, int: 2, wis: 2, mdmg: 8, magicHit: 7, dr: 4, moveSpeedPct: 6, immSilence: true,
        d: '【神話】以 +7 巨蟻女皇的銀翅膀融合女皇王室密蠟昇華而成的月光魔翼。AC -6、MR +16（每強化 +1 再 +2）、HP +150、MP +240、回魔 +22、智力／精神 +2、魔攻 +8、魔命 +7、減傷 +4、移速 +6%、免疫沉默。限以神話材料強化至 +15。'
      },
      // === 龍之谷隱藏霸主「巨大飛龍王」素材、寶箱與 2 件神話裝備 ===
      mat_wyvern_king_scale: {
        n: '飛龍王的逆鱗', type: 'etc', p: 28000, c: 'text-rose-300', noUse: true, gachaWeight: 0,
        d: '【龍之谷巨大飛龍王專屬素材】取自巨大飛龍王頸側的熾熱逆鱗，可用於奇岩城鎮【安托萬】鍛造飛龍王神話裝備，亦為飛龍王神話裝備之神話材料強化核心素材。'
      },
      item_wyvern_king_box: {
        n: '飛龍王的寶箱', type: 'misc', p: 0, c: 'text-rose-300', eff: 'wyvern_king_box', batchUse: true, noJunk: true, gachaWeight: 0,
        d: '【巨大飛龍王討伐寶箱】開啟必得金幣、飛龍王的逆鱗與高階龍族素材，並有機會獲得祝福強化卷軸、龍之心、受祝福的奧里哈魯根短劍，以及神話級【飛龍王的烈焰皮手套】或【飛龍王的熾炎之翼】！支援批量開啟。'
      },
      glv_wyvern_king: {
        n: '飛龍王的烈焰皮手套', legend: true, mythic: true, type: 'arm', slot: 'gloves', req: 'all', safe: 0, p: 3400000, gachaWeight: 0, c: 'c-mythic',
        ac: 6, str: 2, dex: 2, int: 2, mhp: 180, meleeDmg: 7, rangedDmg: 7, mdmg: 7, meleeHit: 7, rangedHit: 7, magicHit: 7,
        mcrit: 5, rcrit: 5, resFire: 25, dr: 4, wyvernGlovesEff: true,
        d: '【神話】以巨大飛龍王熾紅龍皮與利爪縫製的霸主護手。AC -6、力／敏／智 +2、HP +180、全傷 +7、全命 +7、近／遠爆 +5%、火抗 +25、減傷 +4；【飛龍王火息】攻擊或施法 10% 機率噴吐龍炎造成額外真傷（140 + Lv×3.5，CD 4 秒）。限以神話材料強化至 +15。'
      },
      clk_wyvern_king_wings: {
        n: '飛龍王的熾炎之翼', legend: true, mythic: true, type: 'arm', slot: 'cloak', req: 'all', safe: 0, p: 3600000, gachaWeight: 0, c: 'c-mythic',
        ac: 7, mr: 12, mrPerEn: 2, resEarth: 15, resWater: 15, resWind: 15, resFire: 35, mhp: 240,
        meleeDmg: 6, rangedDmg: 6, mdmg: 6, extraHit: 5, dr: 5, moveSpeedPct: 6, immBurn: true, immSlow: true,
        d: '【神話】展開巨大飛龍王雙翼化作的熔金熾炎斗篷。AC -7、MR +12（每強化 +1 再 +2）、地／水／風抗 +15、火抗 +35、HP +240、全傷 +6、全命 +5、減傷 +5、移速 +6%、免疫燃燒與緩速。限以神話材料強化至 +15。'
      }
    };
    Object.keys(newItems).forEach(id => { DB.items[id] = newItems[id]; });

    // 同步補登非裝備道具進道具收集冊索引
    if (typeof OBTAINABLE_MISC !== 'undefined') {
      ['mat_antqueen_shell', 'mat_antqueen_wax', 'item_antqueen_box', 'mat_wyvern_king_scale', 'item_wyvern_king_box'].forEach(id => {
        OBTAINABLE_MISC[id] = true;
        if (typeof miscCatKey === 'function' && typeof MISC_ITEM_CAT !== 'undefined' && typeof MISC_CAT_ITEMS !== 'undefined') {
          let ck = miscCatKey(id, DB.items[id]);
          if (ck && MISC_CAT_ITEMS[ck] && !MISC_ITEM_CAT[id]) {
            MISC_ITEM_CAT[id] = ck;
            MISC_CAT_ITEMS[ck].push(id);
          }
        }
      });
    }

    // 2. 新增新版巨蟻女皇巢穴怪物（4 種護衛＋3 關卡頭目＋2 階變身終極蟻后）
    DB.mobs['aq_minion_soldier'] = {
      n: '黃金精銳兵蟻', lv: 78, s: 'S', beh: '主動', race: '昆蟲', e: 'earth',
      noAutoTeleport: true, noHpCurve: true,
      hp: 10200, ac: -62, dr: 8, mr: 115, exp: 3200, goldMin: 950, goldMax: 1800,
      atkSpd: 1.32, dmg: [4, 46], db: 80, hit: 70
    };
    DB.mobs['aq_minion_acid'] = {
      n: '酸液白蟻群', lv: 79, s: 'S', beh: '主動', race: '昆蟲', e: 'water',
      noAutoTeleport: true, noHpCurve: true,
      hp: 9600, ac: -60, dr: 8, mr: 130, exp: 3400, goldMin: 980, goldMax: 1900,
      atkSpd: 1.40, dmg: [3, 42], db: 74, hit: 72,
      mag: { skn: '腐蝕酸液', cd: 65, chance: 0.42, dmg: [4, 22], db: 145, ele: 'water', sec: { type: 'poison', pbase: 200, d: 75, tick: 3, dur: 12 } }
    };
    DB.mobs['aq_minion_guard'] = {
      n: '王室巨顎守護蟻', lv: 81, s: 'L', beh: '主動', race: '昆蟲', e: 'earth',
      noAutoTeleport: true, noHpCurve: true,
      hp: 14500, ac: -72, dr: 10, mr: 140, exp: 3800, goldMin: 1200, goldMax: 2200,
      atkSpd: 1.35, dmg: [4, 62], db: 115, hit: 80
    };
    DB.mobs['aq_minion_royal'] = {
      n: '女皇親衛兵蟻', lv: 84, s: 'L', beh: '主動', race: '昆蟲', e: 'earth',
      noAutoTeleport: true, noHpCurve: true,
      hp: 16800, ac: -75, dr: 12, mr: 155, exp: 4200, goldMin: 1350, goldMax: 2500,
      atkSpd: 1.25, dmg: [4, 68], db: 128, hit: 84
    };

    // 關卡 1～3 頭目
    DB.mobs['aq_boss_1'] = {
      hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '黃金突擊蟻王', lv: 82, s: 'L', beh: '主動', race: '昆蟲', e: 'earth',
      hp: 77000, ac: -76, dr: 22, mr: 160, exp: 11500, goldMin: 7500, goldMax: 13500,
      atkSpd: 1.35, dmg: [4, 76], db: 145, hit: 86,
      mag:  { skn: '沙暴衝擊', cd: 55, chance: 0.55, dmg: [6, 30], db: 280, ele: 'earth' },
      mag2: { skn: '腐蝕劇毒', cd: 85, chance: 0.45, dmg: [4, 24], db: 210, ele: 'water', sec: { type: 'poison', pbase: 245, d: 130, tick: 3, dur: 15 } }
    };
    DB.mobs['aq_boss_2'] = {
      hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '孵育白蟻總管', lv: 85, s: 'L', beh: '主動', race: '昆蟲', e: 'water',
      hp: 99000, ac: -80, dr: 25, mr: 180, exp: 13500, goldMin: 9500, goldMax: 16500,
      atkSpd: 1.4, dmg: [4, 84], db: 165, hit: 90,
      mag:  { skn: '劇毒酸霧', cd: 55, chance: 0.60, dmg: [6, 34], db: 330, ele: 'water', sec: { type: 'poison', pbase: 265, d: 165, tick: 3, dur: 15 } },
      mag2: { skn: '蟻群震波', cd: 85, chance: 0.45, dmg: [7, 36], db: 360, ele: 'earth', sec: { type: 'slow', pbase: 255, dur: 10 } }
    };
    DB.mobs['aq_boss_3'] = {
      hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '王室黃金近衛蟻將', lv: 88, s: 'L', beh: '主動', race: '昆蟲', e: 'earth',
      hp: 131000, ac: -86, dr: 28, mr: 195, exp: 16000, goldMin: 12000, goldMax: 21000,
      atkSpd: 1.28, dmg: [4, 98], db: 195, hit: 96,
      mag:  { skn: '金鉗碎甲斬', cd: 55, chance: 0.60, dmg: [7, 40], db: 410, ele: 'earth', sec: { type: 'armorBreak', pbase: 270, dur: 12 } },
      mag2: { skn: '衝擊震裂',   cd: 90, chance: 0.40, dmg: [6, 32], db: 340, ele: 'earth', sec: { type: 'stun', pbase: 255, dur: 3 } }
    };

    // 關卡 4 最終兩段變身 BOSS：巨蟻女皇・王座之主 → 【覺醒】黃金巨蟻女皇
    DB.mobs['aq_queen_p1'] = {
      hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '巨蟻女皇・王座之主', lv: 92, s: 'L', beh: '主動', race: '螞蟻', e: 'earth',
      hp: 185000, ac: -90, dr: 32, mr: 210, exp: 14000, goldMin: 0, goldMax: 0,
      atkSpd: 1.35, dmg: [4, 130], db: 260, hit: 102,
      transformTo: 'aq_queen_p2', transformHpPct: 0.01,
      transformFxText: '巨蟻女皇：大地的憤怒.. 這是女王的力量！',
      transformLogText: '巨蟻女皇：「大地的憤怒.. 這是女王的力量！」——王座地脈迸裂，【覺醒】黃金巨蟻女皇降臨',
      mag:  { skn: '黃金地震波', cd: 55, chance: 0.60, dmg: [7, 44], db: 440, ele: 'earth' },
      mag2: { skn: '王室腐蝕毒霧', cd: 80, chance: 0.55, dmg: [6, 36], db: 360, ele: 'earth', sec: { type: 'poison', pbase: 295, d: 210, tick: 3, dur: 18 } }
    };
    DB.mobs['aq_queen_p2'] = {
      hard: true, boss: true, antQueenAwaken: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '【覺醒】黃金巨蟻女皇', lv: 96, s: 'L', beh: '主動', race: '螞蟻', e: 'earth',
      hp: 285000, ac: -98, dr: 36, mr: 245, exp: 30000, goldMin: 32000, goldMax: 58000,
      atkSpd: 1.18, dmg: [5, 188], db: 380, hit: 112,
      mag:  { skn: '女皇金翼風暴', cd: 55, chance: 0.65, dmg: [8, 52], db: 560, ele: 'earth' },
      mag2: { skn: '王權劇毒審判', cd: 80, chance: 0.55, dmg: [7, 46], db: 480, ele: 'earth', sec: { type: 'poison', pbase: 320, d: 260, tick: 3, dur: 18 } },
      mag3: { skn: '黃金甲殼震裂', cd: 105, chance: 0.40, dmg: [6, 42], db: 460, ele: 'earth', sec: { type: 'stun', pbase: 290, dur: 3 } }
    };

    // 3. 新增龍之谷隱藏連斬霸主：巨大飛龍王（硬皮怪、火屬性＝弱點水、王炎吐息＋集體風之枷鎖＋龍王流星雨）
    DB.mobs[WYVERN_KING_BOSS_ID] = {
      hard: true, boss: true, wyvernKingBoss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
      n: '巨大飛龍王', lv: 94, s: 'L', beh: '主動', race: '飛龍', e: 'fire',
      hp: 260000, ac: -96, dr: 34, mr: 220, exp: 32000, goldMin: 35000, goldMax: 65000,
      atkSpd: 1.22, dmg: [5, 198], db: 390, hit: 112,
      mag:  { skn: '王炎吐息',     cd: 50, chance: 0.65, dmg: [8, 48], db: 520, ele: 'fire', sec: { type: 'burn', tick: 3, d: 220, dur: 15, pbase: 305 } },
      mag2: { skn: '集體風之枷鎖', cd: 80, chance: 0.50, dmg: [6, 38], db: 410, ele: 'wind', sec: { type: 'slow', pbase: 295, dur: 12 } },
      mag3: { skn: '龍王流星雨',   cd: 105, chance: 0.50, dmg: [9, 54], db: 640, ele: 'fire', sec: { type: 'scald', tick: 3, d: 180, dur: 15, pbase: 300 } }
    };

    // 4. 副本 4 層地圖池與背景圖
    DB.maps['aq_raid_1'] = ['aq_minion_soldier', 'aq_minion_acid'];
    DB.maps['aq_raid_2'] = ['aq_minion_acid', 'aq_minion_guard'];
    DB.maps['aq_raid_3'] = ['aq_minion_guard', 'aq_minion_royal'];
    DB.maps['aq_raid_lair'] = ['aq_minion_royal'];

    if (typeof SPECIAL_AREA_BG !== 'undefined') {
      SPECIAL_AREA_BG['aq_raid_1'] = 'assets/area/1920x1080/螞蟻洞窟1樓.webp';
      SPECIAL_AREA_BG['aq_raid_2'] = 'assets/area/1920x1080/螞蟻洞窟2樓.webp';
      SPECIAL_AREA_BG['aq_raid_3'] = 'assets/area/1920x1080/沙漠地監3樓.webp';
      SPECIAL_AREA_BG['aq_raid_lair'] = 'assets/area/1920x1080/沙漠地監4樓.webp';
    }

    // 5. 完整掉落表（嚴格遵守：席琳結晶／遺物席琳結晶僅於席琳／瘋狂席琳世界全局掉落，此處絕不混入）
    if (typeof MOB_DROPS !== 'undefined') {
      Object.assign(MOB_DROPS, {
        '黃金精銳兵蟻': [
          ['mat_antqueen_shell', 6], ['mat_black_blood', 4], ['new_item_152', 2.5], ['new_item_158', 2.5]
        ],
        '酸液白蟻群': [
          ['mat_antqueen_shell', 6], ['mat_antqueen_wax', 3], ['new_item_155', 2.5], ['new_item_161', 2.5]
        ],
        '王室巨顎守護蟻': [
          ['mat_antqueen_shell', 9], ['mat_antqueen_wax', 5], ['mat_blackmithril_plate', 2], ['scroll_armor', 2]
        ],
        '女皇親衛兵蟻': [
          ['mat_antqueen_shell', 12], ['mat_antqueen_wax', 7], ['mat_blackmithril_plate', 3], ['scroll_weapon', 2]
        ],
        '黃金突擊蟻王': [
          ['mat_antqueen_shell', 60], ['mat_antqueen_wax', 25], ['mat_blackmithril_plate', 15],
          ['scroll_weapon_b', 8], ['scroll_armor_b', 8], ['clk_antqueen_gold', 0.8], ['clk_antqueen_silver', 0.8]
        ],
        '孵育白蟻總管': [
          ['mat_antqueen_shell', 75], ['mat_antqueen_wax', 40], ['mat_blackmithril_plate', 20],
          ['scroll_weapon_b', 10], ['scroll_armor_b', 10], ['clk_antqueen_gold', 1.2], ['clk_antqueen_silver', 1.2]
        ],
        '王室黃金近衛蟻將': [
          ['mat_antqueen_shell', 90], ['mat_antqueen_wax', 55], ['mat_blackmithril_plate', 28],
          ['scroll_weapon_b', 14], ['scroll_armor_b', 14], ['clk_antqueen_gold', 1.8], ['clk_antqueen_silver', 1.8],
          ['amu_antqueen_neck', 0.35]
        ],
        '巨蟻女皇・王座之主': [
          ['mat_antqueen_shell', 100], ['mat_antqueen_wax', 60]
        ],
        '【覺醒】黃金巨蟻女皇': [
          ['mat_antqueen_shell', 100], ['mat_antqueen_wax', 100], ['item_antqueen_box', 100],
          ['mat_blackmithril_plate', 40], ['scroll_weapon_b', 25], ['scroll_armor_b', 25],
          ['scroll_acc', 18], ['clk_antqueen_gold', 5], ['clk_antqueen_silver', 5],
          ['hlm_antqueen_crown', 1.2], ['amu_antqueen_neck', 1.2],
          ['clk_antqueen_gold_awaken', 0.5], ['clk_antqueen_silver_awaken', 0.5],
          ['bk_meteor', 1.5], ['bk_shock_stun', 2.0], ['bk_dark_armorbreak', 1.5]
        ],
        '巨大飛龍王': [
          ['item_wyvern_king_box', 100], ['mat_wyvern_king_scale', 100],
          ['item_dragon_heart', 28], ['mat_halpas_obsession', 25], ['mat_blackmithril_plate', 45],
          ['mat_dragon_heart', 35], ['item_dragon_claw', 45],
          ['scroll_weapon_b', 30], ['scroll_armor_b', 30], ['scroll_acc', 20],
          ['wpn_ori_dagger', 8], ['doll_飛龍', 1.5],
          ['glv_wyvern_king', 1.5], ['clk_wyvern_king_wings', 1.2],
          ['bk_meteor', 2.0], ['bk_counter_barrier', 1.5], ['bk_dark_double', 3.0]
        ]
      });
    }

    // 6. 註冊至 DRAGON_RAIDS 多層副本引擎（獨立於威頓六龍選單，由安托萬專屬入場）
    if (typeof DRAGON_RAIDS !== 'undefined') {
      const cfg = {
        key: ANTQUEEN_RAID_KEY,
        icon: '👑',
        shortName: '巨蟻女皇巢穴',
        name: '新版巨蟻女皇巢穴',
        elemText: '黃金沙丘・4 層階層連戰＋覺醒雙段女皇',
        textCls: 'text-amber-300',
        btnCls: 'bg-amber-800 hover:bg-amber-700 border-amber-400',
        returnTown: 'town_giran',
        returnTownName: '奇岩城鎮',
        areas: ['aq_raid_1', 'aq_raid_2', 'aq_raid_3', 'aq_raid_lair'],
        areaNames: {
          aq_raid_1: '新版巨蟻女皇巢穴・黃金沙道（1/4）',
          aq_raid_2: '新版巨蟻女皇巢穴・白蟻孵育廳（2/4）',
          aq_raid_3: '新版巨蟻女皇巢穴・王室禁衛迴廊（3/4）',
          aq_raid_lair: '新版巨蟻女皇巢穴・女皇黃金王座（最終戰）'
        },
        areaBoss: {
          aq_raid_1: 'aq_boss_1',
          aq_raid_2: 'aq_boss_2',
          aq_raid_3: 'aq_boss_3',
          aq_raid_lair: 'aq_queen_p1'
        },
        lairMap: 'aq_raid_lair',
        wildDragon: 'aq_minion_royal',
        finalBossName: '【覺醒】黃金巨蟻女皇',
        dayKeyPrefix: 'fb5_antqueen_role_clear_day_v1_',
        clearField: 'antQueenClearDay',
        onStageAdvance: function (nextStage, mapKey) {
          if (nextStage === 2) {
            logSys('<span class="text-amber-300 font-bold">🐜 黃金突擊蟻王伏誅！</span>你沿著金沙甬道深入【白蟻孵育廳】，<b class="text-yellow-300">孵育白蟻總管</b>正驅動酸液蟻群迎擊！');
          } else if (nextStage === 3) {
            logSys('<span class="text-yellow-300 font-bold">🧪 孵育白蟻總管倒下！</span>前方金門洞開，踏入【王室禁衛迴廊】——<b class="text-amber-300">王室黃金近衛蟻將</b>舉起巨鉗死守王座前哨！');
          } else if (nextStage === 4) {
            logSys('<span class="c-mythic font-bold">👑【最終層・女皇黃金王座】近衛防線崩潰！</span>整座地下宮殿震盪轟鳴——<b class="text-amber-300">巨蟻女皇・王座之主</b>張開純金羽翼降臨王座！');
            if (typeof state !== 'undefined' && !state.ff) {
              try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {}
            }
          } else {
            logSys(`<span class="text-amber-300 font-bold">👑 繼續深入——${ANTHARAS_AREA_NAMES[mapKey] || mapKey}。</span>`);
          }
        },
        onClear: function () {
          if (typeof gainItem === 'function') {
            gainItem('item_antqueen_box', 1, true, true);
            gainItem('mat_antqueen_shell', 3, true, true);
            gainItem('mat_antqueen_wax', 2, true, true);
          }
          logSys('<span class="text-amber-300 font-bold">🎁【新版巨蟻女皇巢穴・制霸獎勵】獲得【巨蟻女皇的黃金寶箱】×1、【巨蟻女皇的黃金甲殼】×3、【女皇王室密蠟】×2！</span>');
        }
      };
      DRAGON_RAIDS[ANTQUEEN_RAID_KEY] = cfg;
      if (typeof ANTHARAS_AREA_NAMES !== 'undefined') Object.assign(ANTHARAS_AREA_NAMES, cfg.areaNames);
      if (typeof ANTHARAS_AREA_BOSS !== 'undefined') Object.assign(ANTHARAS_AREA_BOSS, cfg.areaBoss);
      if (typeof DRAGON_RAID_LAIRS !== 'undefined') {
        DRAGON_RAID_LAIRS['aq_raid_lair'] = {
          raidKey: ANTQUEEN_RAID_KEY,
          boss: 'aq_queen_p1',
          wildDragon: 'aq_minion_royal',
          finalBossName: cfg.finalBossName,
          shortName: cfg.shortName,
          returnTown: cfg.returnTown
        };
      }
    }

    // 7. 綁定全套天堂 R 正版高畫質 HD 多層幀動畫（本體＋真實影子＋聖翼/龍炎光效層，零沿用舊圖）
    [
      ['黃金精銳兵蟻',         '蟻巢_黃金精銳兵蟻', { shadow: true,  weapon: false, big: false }], // 官方 24574 哈爾巴斯的金甲兵蟻
      ['酸液白蟻群',           '蟻巢_酸液白蟻',     { shadow: false, weapon: false, big: false }], // 官方 24570 哈爾巴斯的精銳白蟻
      ['王室巨顎守護蟻',       '蟻巢_沙漠蟻獅',     { shadow: true,  weapon: false, big: false }], // 官方 19798 蟻獅
      ['女皇親衛兵蟻',         '蟻巢_女王精銳刺客', { shadow: false, weapon: false, big: false }], // 官方 24568 女王的精銳刺客
      ['黃金突擊蟻王',         '蟻巢_女王精銳士兵', { shadow: false, weapon: false, big: false }], // 官方 24560 女王的精銳士兵
      ['孵育白蟻總管',         '蟻巢_女王精銳騎士', { shadow: false, weapon: false, big: false }], // 官方 24566 女王的精銳騎士
      ['王室黃金近衛蟻將',     '蟻巢_銀蟻騎士',     { shadow: true,  weapon: true,  big: true  }], // 官方 20495 銀蟻騎士（含金劍光效）
      ['巨蟻女皇・王座之主',   '新版巨蟻女皇',       { shadow: true,  weapon: true,  big: true  }], // 官方 18839 紫晶聖翼巨蟻女皇（P1）
      ['【覺醒】黃金巨蟻女皇', '覺醒黃金巨蟻女皇',   { shadow: true,  weapon: true,  big: true  }], // 官方 24517 昆蟲女王覺醒巨蟻女皇（P2）
      ['巨大飛龍王',           '巨大飛龍王',         { shadow: true,  weapon: true,  big: true  }]  // 官方 19903 憤怒紅色飛龍王（含俯衝/尾擊/巨焰吐息）
    ].forEach(([name, dir, opts]) => bindHdAnim(name, dir, opts));

    if (typeof MOB_PARTY_AOE_SKILLS !== 'undefined') {
      MOB_PARTY_AOE_SKILLS.add('女皇金翼風暴');
      MOB_PARTY_AOE_SKILLS.add('龍王流星雨');
      MOB_PARTY_AOE_SKILLS.add('集體風之枷鎖');
    }

    // 8. 註冊專屬 NPC「沙丘探勘隊長・安托萬」至 奇岩城鎮（全遊戲唯一 1 位常駐入口，免重複配置於城堡）
    const npcDef = {
      id: 'npc_antqueen_raid',
      n: '安托萬',
      title: '巨蟻女皇副本・秘寶',
      type: 'dungeon',
      d: '沙漠與龍之谷的資深探勘隊長安托萬。可開啟 Lv.75+ 專屬副本【新版巨蟻女皇巢穴（4 層連戰・每日 1 次）】；亦能以副本【黃金甲殼／王室密蠟】與龍之谷隱藏霸主【飛龍王的逆鱗】鍛造神話級王冠、項鍊、覺醒金銀雙翼與飛龍王神裝！'
    };
    if (DB.towns && DB.towns['town_giran'] && Array.isArray(DB.towns['town_giran'].npcs)) {
      if (!DB.towns['town_giran'].npcs.some(n => n && n.id === 'npc_antqueen_raid')) {
        DB.towns['town_giran'].npcs.push({ ...npcDef });
      }
    }
    if (typeof NPC_SPR_FIXED !== 'undefined') {
      NPC_SPR_FIXED['npc_antqueen_raid'] = '7618';
    }
  }

  init();
})();

// ---------- 二、龍之谷「巨大飛龍王」連續擊殺 10～20 隻飛龍隨機喚醒引擎 ----------
let _lastWyvernHudKey = null;
function updateWyvernStreakHud() {
  if (typeof document === 'undefined') return;
  let bv = document.getElementById('battle-view');
  if (!bv) return;
  let inDv = (typeof mapState !== 'undefined' && mapState && mapState.current === 'dragon_valley')
    && !bv.classList.contains('hidden');
  let bossAlive = inDv && aqwkWyvernKingAlive();
  let streak = (inDv && mapState._dvWyvernStreak) ? mapState._dvWyvernStreak : 0;
  let key = inDv ? (bossAlive ? 'boss' : ('s:' + streak)) : 'hide';
  let el = document.getElementById('wyvern-streak-hud');
  if (key === _lastWyvernHudKey && (key === 'hide' ? !el : !!el)) return;
  _lastWyvernHudKey = key;
  if (!inDv) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'wyvern-streak-hud';
    el.setAttribute('aria-live', 'polite');
    bv.appendChild(el);
  }
  if (bossAlive) {
    el.className = 'wyvern-streak-hud is-boss';
    el.innerHTML = '🔥 <b>【巨大飛龍王】降臨中！</b><span class="opacity-90 ml-1">全力討伐（弱點：水）</span>';
  } else {
    el.className = 'wyvern-streak-hud';
    el.innerHTML = `🐉 飛龍連斬：<b class="text-amber-300">${streak}</b> 隻<span class="opacity-80 ml-1">（10～20 隨機喚醒巨大飛龍王）</span>`;
  }
}

function aqwkRollWyvernTarget() {
  return WYVERN_KING_MIN_STREAK + Math.floor(Math.random() * (WYVERN_KING_MAX_STREAK - WYVERN_KING_MIN_STREAK + 1));
}

function aqwkOnMapChanged(prevMap, nextMap) {
  if (typeof mapState === 'undefined' || !mapState) return;
  if (nextMap === 'dragon_valley') {
    if (prevMap !== 'dragon_valley' || !(mapState._dvWyvernTarget >= WYVERN_KING_MIN_STREAK && mapState._dvWyvernTarget <= WYVERN_KING_MAX_STREAK)) {
      mapState._dvWyvernStreak = 0;
      mapState._dvWyvernTarget = aqwkRollWyvernTarget();
      if (typeof state !== 'undefined' && state) state._wyvernKingSpawn = null;
      if (typeof logSys === 'function' && !(typeof state !== 'undefined' && state && state.ff)) {
        logSys('<span class="text-rose-300 font-bold">🐉【龍之谷霸主傳聞】</span><span class="text-slate-300">停留此地連續擊殺 BOSS「飛龍」10～20 隻，將隨機喚醒隱藏霸主 <b class="c-mythic">【巨大飛龍王】</b>（離開地圖將重置連殺數）！</span>');
      }
    }
  } else if (prevMap === 'dragon_valley') {
    mapState._dvWyvernStreak = 0;
    mapState._dvWyvernTarget = 0;
    if (typeof state !== 'undefined' && state) state._wyvernKingSpawn = null;
  }
  updateWyvernStreakHud();
}

function aqwkBossSpawnChance(mapKey) {
  if (mapKey === 'dragon_valley') return 0.10;   // v4.33 龍之谷保留 10% 遭遇率，方便連續討伐飛龍喚醒巨大飛龍王
  return null;
}

function aqwkWyvernKingAlive() {
  return typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs)
    && mapState.mobs.some(m => m && m.n === '巨大飛龍王' && !m._dead && m.curHp > 0);
}

function showWyvernKingBanner(streak) {
  if (typeof document === 'undefined' || !document.body) return;
  try {
    let old = document.getElementById('wyvern-king-banner');
    if (old) old.remove();
    let el = document.createElement('div');
    el.id = 'wyvern-king-banner';
    el.className = 'fixed inset-x-0 top-20 z-[60] flex justify-center pointer-events-none px-4';
    el.innerHTML = `
      <div class="px-6 py-3 rounded-xl border-2 border-rose-400 bg-gradient-to-r from-red-950/95 via-orange-950/95 to-amber-950/95 shadow-2xl text-center">
        <div class="text-xs tracking-widest text-amber-300 font-bold">🔥 龍之谷連斬 ${streak} 隻飛龍・霸主覺醒 🔥</div>
        <div class="text-xl font-black text-rose-200 mt-0.5" style="text-shadow:0 0 14px rgba(244,63,94,0.95);">🐉【巨大飛龍王】震怒降臨！</div>
      </div>`;
    document.body.appendChild(el);
    setTimeout(() => { try { el.remove(); } catch (e) {} }, 3800);
  } catch (e) {}
}

function aqwkOnMobKilled(mob, slotIdx) {
  if (!mob || typeof mapState === 'undefined' || !mapState) return;
  if (mapState.current !== 'dragon_valley') return;

  if (mob.n === '飛龍') {
    if (!(mapState._dvWyvernTarget >= WYVERN_KING_MIN_STREAK && mapState._dvWyvernTarget <= WYVERN_KING_MAX_STREAK)) {
      mapState._dvWyvernTarget = aqwkRollWyvernTarget();
      mapState._dvWyvernStreak = 0;
    }
    mapState._dvWyvernStreak = (mapState._dvWyvernStreak || 0) + 1;
    let streak = mapState._dvWyvernStreak;
    let target = mapState._dvWyvernTarget;

    if (streak >= target && !aqwkWyvernKingAlive() && !(typeof state !== 'undefined' && state && state._wyvernKingSpawn)) {
      if (typeof state !== 'undefined' && state) {
        state._wyvernKingSpawn = { slotIdx: (slotIdx != null ? slotIdx : 1), streak: streak };
      }
      // 重置連殺並為下一輪抽新門檻（持續留在龍之谷可循環喚醒）
      mapState._dvWyvernStreak = 0;
      mapState._dvWyvernTarget = aqwkRollWyvernTarget();
      if (typeof logSys === 'function') {
        logSys(`<span class="text-rose-400 font-bold">🔥【龍之谷異變】連續擊殺第 ${streak} 隻 BOSS「飛龍」的瞬間，熾熱龍嘯撕裂峽谷長空——隱藏霸主【巨大飛龍王】降臨！</span>`);
      }
    } else if (typeof logSys === 'function') {
      logSys(`<span class="text-amber-300 font-bold">🐉【龍之谷・飛龍連斬】</span><span class="text-slate-200">本次進圖已連續擊殺 BOSS「飛龍」第 <b class="text-yellow-300">${streak}</b> 隻（連續擊殺 10～20 隻將隨機喚醒【巨大飛龍王】）。</span>`);
    }
  } else if (mob.n === '巨大飛龍王') {
    if (typeof logSys === 'function') {
      logSys('<span class="c-mythic font-bold">🏆【屠龍凱歌】你成功討伐了龍之谷隱藏霸主【巨大飛龍王】！峽谷烈焰暫時平息，繼續連續擊殺飛龍可再次喚醒！</span>');
    }
  }
  updateWyvernStreakHud();
}

function aqwkSpawnPendingWyvernKing() {
  if (typeof state === 'undefined' || !state || !state._wyvernKingSpawn) return false;
  let info = state._wyvernKingSpawn;
  state._wyvernKingSpawn = null;
  if (typeof mapState === 'undefined' || !mapState || mapState.current !== 'dragon_valley') return false;
  if (aqwkWyvernKingAlive()) return false;

  let base = DB.mobs && DB.mobs[WYVERN_KING_BOSS_ID];
  if (!base) return false;

  let idx = (info.slotIdx >= 0 && info.slotIdx < 5 && !mapState.mobs[info.slotIdx])
    ? info.slotIdx
    : mapState.mobs.findIndex(m => !m);
  if (idx < 0) idx = (info.slotIdx >= 0 && info.slotIdx < 5) ? info.slotIdx : 1;

  mapState.mobs[idx] = {
    ...base,
    curHp: base.hp,
    uid: (typeof uid === 'function') ? uid() : ('wk_' + Date.now()),
    _born: (typeof _mobBornSeq !== 'undefined') ? ++_mobBornSeq : Date.now(),
    _magCd: {},
    justHit: false,
    st: (typeof newMobStatus === 'function') ? newMobStatus() : {},
    _bornMs: Date.now()
  };
  mapState.spawnAt[idx] = null;

  if (typeof applySherineBuff === 'function') applySherineBuff(idx);
  if (mapState.mobs[idx].hard && typeof initHardSkin === 'function') initHardSkin(mapState.mobs[idx]);
  if (typeof egOnMobSpawn === 'function') egOnMobSpawn(mapState.mobs[idx], mapState.current);
  if (typeof applySherineGrace === 'function') applySherineGrace(idx);

  if (!state.ff) {
    try { if (typeof vfxBossEntrance === 'function') vfxBossEntrance(mapState.mobs[idx]); } catch (e) {}
    try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {}
    showWyvernKingBanner(info.streak || 10);
    if (typeof renderMobs === 'function') renderMobs();
  }
  updateWyvernStreakHud();
  return true;
}

// ---------- 三、神話裝備被動特效：飛龍王的烈焰皮手套【飛龍王火息】 ----------
function aqwkOnAttackProc(mob) {
  if (!mob || mob._dead || mob.curHp <= 0) return;
  if (typeof player === 'undefined' || !player || !player.eq || !player.eq.gloves) return;
  let gd = DB.items && DB.items[player.eq.gloves.id];
  if (!gd || !gd.wyvernGlovesEff) return;
  let nowTick = (typeof state !== 'undefined' && state && state.ticks) || 0;
  if ((player._wyvernGlvCdUntil || 0) > nowTick) return;
  if (Math.random() >= 0.10) return;

  player._wyvernGlvCdUntil = nowTick + 40;   // CD 4 秒（40 tick）
  let extra = Math.round(140 + (player.lv || 1) * 3.5);
  mob.curHp = Math.max(0, mob.curHp - extra);
  if (typeof logCombat === 'function' && !(typeof state !== 'undefined' && state && state.ff)) {
    logCombat(`<span class="c-mythic font-bold">🔥【飛龍王火息】</span>烈焰皮手套噴吐熾熱龍炎，對 ${mob.n} 追加 <b class="text-orange-300">${extra}</b> 點真實火焰傷害！`, 'player-special');
  }
  if (mob.curHp <= 0 && !mob._dead && typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs) && typeof killMob === 'function') {
    let _ti = mapState.mobs.indexOf(mob);
    if (_ti >= 0) killMob(_ti);
  }
}

// ---------- 四、寶箱批量開啟器（巨蟻女皇的黃金寶箱 ＆ 飛龍王的寶箱） ----------
function openAntQueenBox(item, count = 1) {
  if (!item) return false;
  if (typeof _itemTransaction !== 'undefined' && !_itemTransaction && typeof runItemTransaction === 'function') {
    return runItemTransaction('開啟巨蟻女皇的黃金寶箱', () => openAntQueenBox(item, count));
  }
  let invItem = player.inv.find(i => i.uid === item.uid);
  if (!invItem || (invItem.cnt || 1) < 1) return false;
  let n = Math.min(Math.max(1, Math.floor(Number(count) || 1)), invItem.cnt || 1);
  invItem.cnt -= n;
  if (invItem.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== invItem.uid);

  let goldSum = 0;
  let bag = {};
  const addLoot = (id, q) => { if (q > 0 && DB.items[id]) bag[id] = (bag[id] || 0) + q; };

  for (let k = 0; k < n; k++) {
    goldSum += 350000 + Math.floor(Math.random() * 450001);
    addLoot('mat_antqueen_shell', 3 + Math.floor(Math.random() * 4));
    addLoot('mat_antqueen_wax', 2 + Math.floor(Math.random() * 3));
    if (Math.random() < 0.60) addLoot('mat_blackmithril_plate', 2 + Math.floor(Math.random() * 3));
    if (Math.random() < 0.35) addLoot(Math.random() < 0.5 ? 'scroll_weapon_b' : 'scroll_armor_b', 1 + Math.floor(Math.random() * 2));
    if (Math.random() < 0.12) addLoot('clk_antqueen_gold', 1);
    if (Math.random() < 0.12) addLoot('clk_antqueen_silver', 1);
    if (Math.random() < 0.03) addLoot('hlm_antqueen_crown', 1);
    if (Math.random() < 0.03) addLoot('amu_antqueen_neck', 1);
    if (Math.random() < 0.015) addLoot(Math.random() < 0.5 ? 'clk_antqueen_gold_awaken' : 'clk_antqueen_silver_awaken', 1);
  }

  player.gold = (player.gold || 0) + goldSum;
  let parts = [`金幣 ${goldSum.toLocaleString()}`];
  Object.keys(bag).forEach(id => {
    gainItem(id, bag[id], true, true);
    parts.push(`${DB.items[id].n} ×${bag[id]}`);
  });
  logSys(`<span class="text-amber-300 font-bold">🎁 開啟【巨蟻女皇的黃金寶箱】×${n}：</span>獲得 ${parts.join('、')}！`);
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  if (typeof closeModal === 'function') closeModal();
  return true;
}

function openWyvernKingBox(item, count = 1) {
  if (!item) return false;
  if (typeof _itemTransaction !== 'undefined' && !_itemTransaction && typeof runItemTransaction === 'function') {
    return runItemTransaction('開啟飛龍王的寶箱', () => openWyvernKingBox(item, count));
  }
  let invItem = player.inv.find(i => i.uid === item.uid);
  if (!invItem || (invItem.cnt || 1) < 1) return false;
  let n = Math.min(Math.max(1, Math.floor(Number(count) || 1)), invItem.cnt || 1);
  invItem.cnt -= n;
  if (invItem.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== invItem.uid);

  let goldSum = 0;
  let bag = {};
  const addLoot = (id, q) => { if (q > 0 && DB.items[id]) bag[id] = (bag[id] || 0) + q; };

  for (let k = 0; k < n; k++) {
    goldSum += 450000 + Math.floor(Math.random() * 550001);
    addLoot('mat_wyvern_king_scale', 3 + Math.floor(Math.random() * 4));
    if (Math.random() < 0.55) addLoot('item_dragon_heart', 1);
    if (Math.random() < 0.50) addLoot('mat_halpas_obsession', 2 + Math.floor(Math.random() * 3));
    if (Math.random() < 0.55) addLoot('mat_blackmithril_plate', 3 + Math.floor(Math.random() * 4));
    if (Math.random() < 0.40) addLoot(Math.random() < 0.5 ? 'scroll_weapon_b' : 'scroll_armor_b', 1 + Math.floor(Math.random() * 3));
    if (Math.random() < 0.14) addLoot('wpn_ori_dagger', 1);
    if (Math.random() < 0.03) addLoot('doll_飛龍', 1);
    if (Math.random() < 0.035) addLoot('glv_wyvern_king', 1);
    if (Math.random() < 0.03) addLoot('clk_wyvern_king_wings', 1);
  }

  player.gold = (player.gold || 0) + goldSum;
  let parts = [`金幣 ${goldSum.toLocaleString()}`];
  Object.keys(bag).forEach(id => {
    gainItem(id, bag[id], true, true);
    parts.push(`${DB.items[id].n} ×${bag[id]}`);
  });
  logSys(`<span class="text-rose-300 font-bold">🎁 開啟【飛龍王的寶箱】×${n}：</span>獲得 ${parts.join('、')}！`);
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  if (typeof closeModal === 'function') closeModal();
  return true;
}

// ---------- 五、新版巨蟻女皇巢穴副本入場 & 三頁籤秘寶鍛造 NPC（安托萬） ----------
function enterAntQueenRaid() {
  if (typeof player === 'undefined' || !player) return false;
  if ((player.lv || 1) < ANTQUEEN_MIN_LEVEL) {
    logSys(`<span class="text-red-400 font-bold">等級不足！需達 Lv.${ANTQUEEN_MIN_LEVEL} 方可挑戰【新版巨蟻女皇巢穴】。</span>`);
    return false;
  }
  if (typeof antharasEnter === 'function') {
    antharasEnter(ANTQUEEN_RAID_KEY);
    return true;
  }
  return false;
}

const AQWK_CRAFT_RECIPES = [
  // === Tab: antqueen（女皇秘寶鍛造） ===
  {
    tab: 'antqueen', result: 'hlm_antqueen_crown', tag: '神話頭盔',
    req: [
      { id: 'mat_antqueen_shell', cnt: 60 },
      { id: 'mat_antqueen_wax', cnt: 35 },
      { id: 'mat_blackmithril_plate', cnt: 25 },
      { id: 'gold', cnt: 25000000 }
    ]
  },
  {
    tab: 'antqueen', result: 'amu_antqueen_neck', tag: '神話項鍊',
    req: [
      { id: 'mat_antqueen_shell', cnt: 70 },
      { id: 'mat_antqueen_wax', cnt: 45 },
      { id: 'mat_blackmithril_plate', cnt: 25 },
      { id: 'gold', cnt: 30000000 }
    ]
  },
  {
    tab: 'antqueen', result: 'clk_antqueen_gold_awaken', tag: '神話神翼昇華',
    req: [
      { id: 'clk_antqueen_gold', cnt: 1, minEn: 7 },
      { id: 'mat_antqueen_shell', cnt: 80 },
      { id: 'mat_antqueen_wax', cnt: 50 },
      { id: 'mat_blackmithril_plate', cnt: 30 },
      { id: 'gold', cnt: 35000000 }
    ]
  },
  {
    tab: 'antqueen', result: 'clk_antqueen_silver_awaken', tag: '神話魔翼昇華',
    req: [
      { id: 'clk_antqueen_silver', cnt: 1, minEn: 7 },
      { id: 'mat_antqueen_shell', cnt: 80 },
      { id: 'mat_antqueen_wax', cnt: 50 },
      { id: 'mat_blackmithril_plate', cnt: 30 },
      { id: 'gold', cnt: 35000000 }
    ]
  },
  {
    tab: 'antqueen', result: 'item_antqueen_box', tag: '黃金寶箱兌換', batchAll: true,
    req: [
      { id: 'mat_antqueen_shell', cnt: 15 },
      { id: 'mat_antqueen_wax', cnt: 8 },
      { id: 'gold', cnt: 2000000 }
    ]
  },
  // === Tab: wyvern（飛龍王秘寶鍛造） ===
  {
    tab: 'wyvern', result: 'glv_wyvern_king', tag: '神話手套',
    req: [
      { id: 'mat_wyvern_king_scale', cnt: 45 },
      { id: 'item_dragon_heart', cnt: 5 },
      { id: 'mat_blackmithril_plate', cnt: 30 },
      { id: 'gold', cnt: 30000000 }
    ]
  },
  {
    tab: 'wyvern', result: 'clk_wyvern_king_wings', tag: '神話斗篷',
    req: [
      { id: 'mat_wyvern_king_scale', cnt: 55 },
      { id: 'item_dragon_heart', cnt: 6 },
      { id: 'mat_halpas_obsession', cnt: 15 },
      { id: 'mat_blackmithril_plate', cnt: 35 },
      { id: 'gold', cnt: 38000000 }
    ]
  },
  {
    tab: 'wyvern', result: 'item_wyvern_king_box', tag: '龍王寶箱兌換', batchAll: true,
    req: [
      { id: 'mat_wyvern_king_scale', cnt: 12 },
      { id: 'gold', cnt: 2500000 }
    ]
  }
];

function _aqwkCount(id, minEn) {
  if (id === 'gold') return (typeof player !== 'undefined' && player) ? (player.gold || 0) : 0;
  return (typeof invCountId === 'function') ? invCountId(id, minEn || 0) : 0;
}

function _aqwkMaxCraft(rec) {
  let maxN = Infinity;
  for (let r of rec.req) {
    let have = _aqwkCount(r.id, r.minEn || 0);
    maxN = Math.min(maxN, Math.floor(have / r.cnt));
  }
  return isFinite(maxN) ? Math.max(0, maxN) : 0;
}

function aqwkCraft(idx, craftAll = false) {
  if (typeof _itemTransaction !== 'undefined' && !_itemTransaction && typeof runItemTransaction === 'function') {
    return runItemTransaction('安托萬秘寶鍛造', () => aqwkCraft(idx, craftAll));
  }
  let rec = AQWK_CRAFT_RECIPES[idx];
  if (!rec || !DB.items[rec.result]) return false;
  let maxN = _aqwkMaxCraft(rec);
  if (maxN < 1) {
    logSys('<span class="text-red-400 font-bold">材料或金幣不足，無法鍛造！</span>');
    return false;
  }
  let qty = (craftAll && rec.batchAll) ? maxN : 1;
  for (let r of rec.req) {
    consumeMaterialById(r.id, r.cnt * qty, r.minEn || 0);
  }
  gainItem(rec.result, qty, true, true);
  let resDef = DB.items[rec.result];
  logSys(`<span class="${resDef.mythic ? 'c-mythic' : 'text-amber-300'} font-bold">⚒️【安托萬秘寶鍛造】成功鍛造 ${resDef.n}${qty > 1 ? ` ×${qty}` : ''}！</span>`);
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  let el = document.getElementById('interaction-content');
  if (el) renderAntQueenNpc(el);
  return true;
}

function setAqwkNpcTab(tab) {
  _aqwkNpcTab = tab;
  let el = document.getElementById('interaction-content');
  if (el) renderAntQueenNpc(el);
}

function renderAntQueenNpc(el) {
  if (!el) return;
  let tab = _aqwkNpcTab || 'raid';
  let shellCnt = _aqwkCount('mat_antqueen_shell');
  let waxCnt = _aqwkCount('mat_antqueen_wax');
  let scaleCnt = _aqwkCount('mat_wyvern_king_scale');
  let lvOk = (player && (player.lv || 1) >= ANTQUEEN_MIN_LEVEL);
  let usedToday = (typeof antharasPartyUsedToday === 'function') ? antharasPartyUsedToday(ANTQUEEN_RAID_KEY) : [];
  let cleared = usedToday.length > 0;

  let tabsHtml = [
    { k: 'raid',     label: '👑 巨蟻女皇巢穴副本' },
    { k: 'antqueen', label: '🏺 女皇秘寶鍛造' },
    { k: 'wyvern',   label: '🐉 飛龍王秘寶鍛造' }
  ].map(t => `<button type="button" onclick="setAqwkNpcTab('${t.k}')" class="btn px-3 py-1.5 text-xs font-bold ${tab === t.k ? 'bg-amber-800 border-amber-400 text-amber-100 shadow' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'}">${t.label}</button>`).join('');

  let bodyHtml = '';
  if (tab === 'raid') {
    let btnDisabled = !lvOk || cleared;
    let btnLabel = !lvOk
      ? `等級不足（需 Lv.${ANTQUEEN_MIN_LEVEL}）`
      : (cleared ? '今日已通關【新版巨蟻女皇巢穴】（UTC+8 凌晨重置）' : '👑 進入【新版巨蟻女皇巢穴】（4 層連戰）');
    bodyHtml = `
      <div class="p-3 rounded-lg bg-slate-900/85 border border-amber-600/60 space-y-2">
        <div class="font-bold text-amber-300 text-base">👑 新版巨蟻女皇巢穴（4 層階層式副本）</div>
        <div class="text-xs text-slate-300 leading-relaxed space-y-1">
          <div>• <b class="text-yellow-300">入場資格</b>：Lv.${ANTQUEEN_MIN_LEVEL} 以上（免費入場）｜每日每角色限通關 1 次（UTC+8 凌晨重置；挑戰失敗或中離不扣次數）。</div>
          <div>• <b class="text-rose-300">建議挑戰戰力</b>：<b class="text-amber-200">Lv.88+ 高階裝備</b>（建議攜帶傭兵隊伍與充足橘／白藥水；1～2F 適合試探手感，3F 至覺醒女皇階段火力極高）。</div>
          <div>• <b class="text-amber-200">副本進程</b>：1F 黃金沙道（黃金突擊蟻王）→ 2F 白蟻孵育廳（孵育白蟻總管）→ 3F 王室禁衛迴廊（王室黃金近衛蟻將）→ 4F 女皇黃金王座（<b class="c-mythic">巨蟻女皇・王座之主 → 變身【覺醒】黃金巨蟻女皇</b>）。</div>
          <div>• <b class="text-emerald-300">通關必得</b>：【巨蟻女皇的黃金寶箱】×1、【巨蟻女皇的黃金甲殼】×3、【女皇王室密蠟】×2；頭目直掉金／銀翅膀與神話級王冠／項鍊／覺醒雙翼！</div>
        </div>
        ${cleared ? `<div class="text-xs text-rose-300">今日已通關成員：${usedToday.map(r => r.name).join('、')}</div>` : ''}
        <button type="button" ${btnDisabled ? 'disabled' : ''} onclick="enterAntQueenRaid()" class="btn w-full py-2.5 text-sm font-bold ${btnDisabled ? 'bg-slate-800 border-slate-600 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-amber-700 via-yellow-700 to-amber-700 hover:from-amber-600 hover:to-amber-600 border-amber-300 text-white shadow'}">${btnLabel}</button>
      </div>
      <div class="p-3 rounded-lg bg-slate-900/80 border border-rose-700/60 space-y-1.5 text-xs">
        <div class="font-bold text-rose-300 text-sm">🐉 龍之谷隱藏霸主情報：【巨大飛龍王】</div>
        <div class="text-slate-300 leading-relaxed">
          前往 <b class="text-amber-300">龍之谷</b> 並於地圖內連續擊殺 BOSS <b class="text-orange-300">「飛龍」10～20 隻</b>（每次進入龍之谷隨機抽取門檻，離開地圖重置），即可當場喚醒隱藏世界霸主 <b class="c-mythic">【巨大飛龍王】</b>！
        </div>
        <div class="text-slate-400">弱點屬性：水｜必掉【飛龍王的寶箱】與【飛龍王的逆鱗】，機率直掉神話級【飛龍王的烈焰皮手套】與【飛龍王的熾炎之翼】！</div>
      </div>
    `;
  } else {
    let rows = AQWK_CRAFT_RECIPES.map((rec, idx) => {
      if (rec.tab !== tab) return '';
      let rd = DB.items[rec.result];
      if (!rd) return '';
      let maxN = _aqwkMaxCraft(rec);
      let ok = maxN >= 1;
      let iconUrl = (typeof getIconUrl === 'function') ? getIconUrl(rd) : '';
      let reqHtml = rec.req.map(r => {
        let have = _aqwkCount(r.id, r.minEn || 0);
        let rOk = have >= r.cnt;
        let nm = r.id === 'gold' ? '金幣' : ((r.minEn ? `+${r.minEn} ` : '') + ((DB.items[r.id] && DB.items[r.id].n) || r.id));
        return `<span class="${rOk ? 'text-emerald-300' : 'text-rose-400'}">${nm} ${have.toLocaleString()}/${r.cnt.toLocaleString()}</span>`;
      }).join(' ＋ ');
      return `
        <div class="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-slate-900/85 border ${ok ? 'border-amber-500/60' : 'border-slate-700'}">
          <div class="flex items-center gap-2.5 min-w-0">
            ${iconUrl ? `<img src="${iconUrl}" class="w-11 h-11 object-contain rounded bg-slate-950/90 border border-slate-700 shrink-0">` : ''}
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-bold text-sm ${rd.mythic ? 'c-mythic' : 'text-amber-300'}">${rd.n}</span>
                <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-300">${rec.tag}</span>
              </div>
              <div class="text-[11px] text-slate-400 mt-0.5 leading-snug">${rd.d || ''}</div>
              <div class="text-xs mt-1 leading-relaxed">需求：${reqHtml}</div>
            </div>
          </div>
          <div class="flex flex-col gap-1 shrink-0">
            <button type="button" ${ok ? '' : 'disabled'} onclick="aqwkCraft(${idx}, false)" class="btn px-3 py-1.5 text-xs font-bold ${ok ? 'bg-amber-700 hover:bg-amber-600 border-amber-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'}">鍛造</button>
            ${rec.batchAll && maxN > 1 ? `<button type="button" onclick="aqwkCraft(${idx}, true)" class="btn px-2.5 py-1 text-xs font-bold bg-fuchsia-800 hover:bg-fuchsia-700 border-fuchsia-400 text-fuchsia-100">全部 (${maxN})</button>` : ''}
          </div>
        </div>`;
    }).join('');
    bodyHtml = `<div class="flex flex-col gap-2">${rows}</div>`;
  }

  el.innerHTML = `
    <div class="flex flex-col gap-3 p-1 text-sm">
      <div class="p-3 rounded-lg border border-amber-500/60 bg-gradient-to-r from-slate-900 via-amber-950/40 to-rose-950/35">
        <div class="font-bold text-amber-300 text-base">🧭 安托萬 — 巨蟻女皇巢穴 ＆ 飛龍王秘寶工坊</div>
        <div class="text-xs text-slate-300 mt-0.5">「黃金沙丘深處的新巢穴已敞開，龍之谷的巨大飛龍王亦蠢蠢欲動。準備萬全再行挑戰吧！」</div>
        <div class="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs">
          <span>黃金甲殼：<b class="text-amber-300">${shellCnt.toLocaleString()}</b></span>
          <span>王室密蠟：<b class="text-yellow-300">${waxCnt.toLocaleString()}</b></span>
          <span>飛龍王逆鱗：<b class="text-rose-300">${scaleCnt.toLocaleString()}</b></span>
          <span>金幣：<b class="text-yellow-400">${((player && player.gold) || 0).toLocaleString()}</b></span>
        </div>
      </div>
      <div class="flex flex-wrap gap-1.5">${tabsHtml}</div>
      ${bodyHtml}
    </div>`;
}
