// =========================================================================
// 📜 js/48-main-story.js — 《亞丁編年史》特羅斯王子主線 NPC ＆ 長線史詩劇情系統
//    ・方案 A 隨章遷徙駐點：說話之島 → 古魯丁 → 肯特 → 沉默洞穴 → 通關常駐亞丁
//    ・三階段稱號自動晉升：特羅斯 [流亡王子] → 特羅斯王子 [反抗軍統帥] → 亞丁國王・特羅斯 [光復之君]
//    ・唯一劇情 BOSS 傳送入口：須晉見特羅斯並於專屬視窗確認出征
//    ・戰場實景凍結演出（Cutscene Lock）：先傳送對峙、全場凍結播畢交鋒對白才開打
//      （選項 1A：首戰強制看完、戰敗重戰開放略過；關遊戲／當機重開完整重跑）
//    ・第 1～4 章完整厚實暗黑史詩劇本（含天堂R《黑色戰艦甲板奪船戰》）＋ 第 5～8 章預告
// =========================================================================
'use strict';

const STORY_ARENA_MAP = 'story_boss_arena';
const STORY_TROS_PORTRAIT = 'assets/character/特羅斯.png';
const STORY_TROS_ANIM_DIR = 'assets/anim/特羅斯王子';

// ---------- 一、第 1～4 章專屬劇情頭目＆隨從定義（12 隻・全數對應實體動畫資產） ----------
const STORY_BOSS_DEFS = {
  story_baphomet_imp: {
    n: '巴風特的惡魔隨從', img: 'assets/anim/巴風特/idle_0.png', animTarget: '巴風特',
    lv: 24, s: 'S', beh: '主動', race: '惡魔', e: 'fire',
    noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    hp: 650, ac: -16, dr: 2, mr: 20, exp: 320, goldMin: 200, goldMax: 450,
    atkSpd: 1.5, dmg: [2, 18], db: 8, hit: 26
  },
  story_baphomet: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】說話之島・巴風特', img: 'assets/anim/巴風特/idle_0.png', animTarget: '巴風特',
    lv: 28, s: 'L', beh: '主動', race: '惡魔', e: 'earth',
    hp: 3200, ac: -26, dr: 4, mr: 35, exp: 1800, goldMin: 2500, goldMax: 4000,
    atkSpd: 1.55, dmg: [3, 28], db: 14, hit: 34,
    mag:  { skn: '地裂術', cd: 55, chance: 0.45, dmg: [3, 24], db: 35, ele: 'earth' },
    mag2: { skn: '震裂術', cd: 85, chance: 0.35, dmg: [4, 28], db: 45, ele: 'earth' }
  },
  story_bk_scout: {
    n: '黑騎士搜索隊', img: 'assets/anim/黑騎士搜索隊/idle_0.png', animTarget: '黑騎士搜索隊',
    lv: 26, s: 'S', beh: '主動', race: '人形', e: 'none',
    noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    hp: 820, ac: -20, dr: 3, mr: 22, exp: 420, goldMin: 300, goldMax: 600,
    atkSpd: 1.35, dmg: [2, 20], db: 10, hit: 30
  },
  story_kurt_officer: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】克特的副官', img: 'assets/anim/暗黑黑騎士/idle_0.png', animTarget: '暗黑黑騎士',
    lv: 28, s: 'L', beh: '主動', race: '人形', e: 'none',
    hp: 2400, ac: -24, dr: 4, mr: 32, exp: 1400, goldMin: 1800, goldMax: 3000,
    atkSpd: 1.35, dmg: [2, 24], db: 13, hit: 34,
    mag:  { skn: '暗黑斬擊', cd: 65, chance: 0.40, dmg: [3, 20], db: 28, ele: 'none' }
  },
  story_kurt_ship: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】追殺者・黑騎士隊長克特', img: 'assets/anim/克特/idle_0.png', animTarget: '克特',
    lv: 30, s: 'L', beh: '主動', race: '人形', e: 'wind',
    hp: 4200, ac: -30, dr: 6, mr: 45, exp: 2600, goldMin: 3600, goldMax: 5800,
    atkSpd: 1.30, dmg: [3, 30], db: 17, hit: 38,
    mag:  { skn: '雷霆劍氣', cd: 65, chance: 0.45, dmg: [3, 26], db: 42, ele: 'wind' },
    mag2: { skn: '追擊震暈', cd: 105, chance: 0.25, dmg: [3, 20], db: 30, ele: 'none', sec: { type: 'stun', pbase: 145, dur: 1 } }
  },
  story_dk: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】不滅之怨・死亡騎士', img: 'assets/anim/死亡騎士/idle_0.png', animTarget: '死亡騎士',
    lv: 48, s: 'L', beh: '主動', race: '不死', un: true, e: 'earth',
    hp: 10500, ac: -46, dr: 8, mr: 55, exp: 5200, goldMin: 6000, goldMax: 10000,
    atkSpd: 1.15, dmg: [3, 46], db: 26, hit: 56,
    mag:  { skn: '地面震裂', cd: 60, chance: 0.40, dmg: [4, 42], db: 85, ele: 'earth' },
    mag2: { skn: '吸血鬼之吻', cd: 100, chance: 0.35, dmg: [3, 36], db: 65, ele: 'none', vamp: [1, 140] }
  },
  story_kurt: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】黑騎士隊長・克特', img: 'assets/anim/克特/idle_0.png', animTarget: '克特',
    lv: 58, s: 'L', beh: '主動', race: '人形', e: 'wind',
    hp: 16500, ac: -55, dr: 12, mr: 65, exp: 6500, goldMin: 7000, goldMax: 12000,
    atkSpd: 1.25, dmg: [3, 56], db: 42, hit: 68,
    mag:  { skn: '極道落雷', cd: 65, chance: 0.45, dmg: [5, 42], db: 120, ele: 'wind' },
    mag2: { skn: '衝擊之暈', cd: 95, chance: 0.30, dmg: [4, 34], db: 95, ele: 'none', sec: { type: 'stun', pbase: 175, dur: 2 } }
  },
  story_senis: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】魔導魔女・賽尼斯', img: 'assets/anim/魔女賽尼斯/idle_0.png', animTarget: '魔女賽尼斯',
    lv: 58, s: 'L', beh: '主動', race: '人形', e: 'water', magic: true,
    hp: 14500, ac: -50, dr: 10, mr: 85, exp: 6500, goldMin: 7000, goldMax: 12000,
    atkSpd: 1.5, dmg: [3, 44], db: 32, hit: 68,
    mag:  { skn: '冰雪暴', cd: 60, chance: 0.50, dmg: [5, 44], db: 135, ele: 'water', sec: { type: 'freeze', pbase: 185 } },
    mag2: { skn: '流星雨', cd: 90, chance: 0.40, dmg: [6, 46], db: 155, ele: 'fire' }
  },
  story_ken_rauhel: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】篡位之主・反王肯恩', img: 'assets/anim/反王肯恩/idle_0.png', animTarget: '反王肯恩',
    lv: 66, s: 'L', beh: '主動', race: '人形', e: 'none',
    hp: 36000, ac: -64, dr: 16, mr: 88, exp: 12000, goldMin: 18000, goldMax: 28000,
    atkSpd: 1.2, dmg: [4, 68], db: 65, hit: 78,
    mag:  { skn: '霸王闇劍氣', cd: 55, chance: 0.50, dmg: [6, 48], db: 185, ele: 'none' },
    mag2: { skn: '王權威壓', cd: 90, chance: 0.40, dmg: [5, 40], db: 145, ele: 'none', sec: { type: 'slow', pbase: 205, dur: 10 } }
  },
  story_heruby: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】冥法軍王・海露拜', img: 'assets/anim/冥法軍王海露拜/idle_0.png', animTarget: '冥法軍王海露拜',
    lv: 73, s: 'L', beh: '主動', race: '拉斯塔巴德', e: 'earth',
    hp: 34000, ac: -70, dr: 18, mr: 98, exp: 11000, goldMin: 14000, goldMax: 22000,
    atkSpd: 1.5, dmg: [4, 72], db: 78, hit: 86,
    mag:  { skn: '流星雨', cd: 75, chance: 0.50, dmg: [7, 50], db: 210, ele: 'fire', alwaysHit: true },
    mag2: { skn: '黑暗流星雨', cd: 110, chance: 0.40, dmg: [8, 56], db: 245, ele: 'none', alwaysHit: true }
  },
  story_slayer: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】暗殺軍王・史雷佛', img: 'assets/anim/暗殺軍王史雷佛/idle_0.png', animTarget: '暗殺軍王史雷佛',
    lv: 73, s: 'L', beh: '主動', race: '拉斯塔巴德', e: 'none',
    hp: 32000, ac: -68, dr: 16, mr: 86, exp: 11000, goldMin: 14000, goldMax: 22000,
    atkSpd: 1.05, dmg: [3, 68], db: 64, hit: 88,
    mag:  { skn: '放射斬', cd: 55, chance: 0.40, dmg: [5, 62], db: 190, ele: 'none', alwaysHit: true }
  },
  story_dantes: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】真・冥皇丹特斯', img: 'assets/anim/真‧死亡騎士 冥皇丹特斯/idle_0.png', animTarget: '真‧死亡騎士 冥皇丹特斯',
    lv: 80, s: 'L', beh: '主動', race: '不死', un: true, e: 'none',
    hp: 76000, ac: -80, dr: 22, mr: 118, exp: 22000, goldMin: 35000, goldMax: 55000,
    atkSpd: 0.85, dmg: [4, 76], db: 95, hit: 96,
    mag:  { skn: '吸血鬼之吻', cd: 75, chance: 0.35, dmg: [5, 72], db: 185, ele: 'none', alwaysHit: true, vamp: [1, 600] },
    mag2: { skn: '地面震裂', cd: 95, chance: 0.45, dmg: [6, 78], db: 280, ele: 'none', alwaysHit: true },
    mag3: { skn: '集體衝暈', cd: 120, chance: 0.35, dmg: [4, 60], db: 220, ele: 'none', alwaysHit: true, sec: { type: 'stun', pbase: 235, dur: 2 } }
  },
  // ===== ⚖️ v4.64 第 5 章：七封印墓園門神 ＆ 雙生使（安娜金・莉莉絲） =====
  story_arkas: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】不朽元帥・阿爾卡斯', img: 'assets/anim/克特/idle_0.png', animKey: '克特',
    lv: 83, s: 'L', beh: '主動', race: '不死', un: true, e: 'wind',
    hp: 92000, ac: -86, dr: 24, mr: 122, exp: 26000, goldMin: 40000, goldMax: 65000,
    atkSpd: 1.0, dmg: [4, 82], db: 105, hit: 102,
    mag:  { skn: '帝國雷霆斬', cd: 65, chance: 0.45, dmg: [6, 78], db: 250, ele: 'wind', alwaysHit: true },
    mag2: { skn: '蘇奈瑪威壓', cd: 110, chance: 0.30, dmg: [5, 65], db: 210, ele: 'none', alwaysHit: true, sec: { type: 'stun', pbase: 245, dur: 2 } }
  },
  story_anakim: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】黎明聖使・安娜金', img: 'assets/anim/安娜金/idle_0.png', animKey: '安娜金',
    lv: 88, s: 'L', beh: '主動', race: '神族', e: 'fire',
    hp: 118000, ac: -92, dr: 28, mr: 145, exp: 38000, goldMin: 55000, goldMax: 85000,
    atkSpd: 0.92, dmg: [5, 86], db: 118, hit: 112,
    mag:  { skn: '聖火淨化', fx: '流星雨', cd: 70, chance: 0.48, dmg: [7, 84], db: 310, ele: 'fire', alwaysHit: true, vamp: [1, 850] },
    mag2: { skn: '殷海薩審判', fx: '審判', cd: 115, chance: 0.40, dmg: [8, 92], db: 360, ele: 'fire', alwaysHit: true }
  },
  story_lilith: {
    hard: true, boss: true, noAutoTeleport: true, noHpCurve: true, noDmgCurve: true,
    n: '【劇情】黃昏聖女・莉莉絲', img: 'assets/anim/莉莉絲/idle_0.png', animKey: '莉莉絲',
    lv: 88, s: 'L', beh: '主動', race: '惡魔', e: 'none',
    hp: 112000, ac: -88, dr: 24, mr: 118, exp: 38000, goldMin: 55000, goldMax: 85000,
    atkSpd: 0.88, dmg: [5, 94], db: 128, hit: 114,
    mag:  { skn: '深淵星陣', fx: '暗黑盲咒', cd: 68, chance: 0.48, dmg: [7, 88], db: 320, ele: 'none', alwaysHit: true, sec: { type: 'slow', pbase: 250, dur: 8 } },
    mag2: { skn: '席琳血爪', fx: '屠宰者：深淵巨獸', cd: 105, chance: 0.42, dmg: [8, 96], db: 370, ele: 'none', alwaysHit: true, vamp: [1, 900] }
  }
};

// 對話快捷建立器（保留乾淨結構，方便擴充與劇情回顧）
const _DLG_LORE   = (text) => ({ sp: '亞丁編年史', tag: '編年史旁白', icon: '📜', isNarrator: true, text });
const _DLG_OSMOND = (text) => ({ sp: '守墓史官・歐斯蒙', tag: '艾爾摩古史官', icon: '🕯️', text });
const _DLG_TROS1 = (text) => ({ sp: '特羅斯', tag: '流亡王子', img: STORY_TROS_PORTRAIT, isPortrait: true, text });
const _DLG_TROS2 = (text) => ({ sp: '特羅斯王子', tag: '亞丁反抗軍統帥', img: STORY_TROS_PORTRAIT, isPortrait: true, text });
const _DLG_TROS3 = (text) => ({ sp: '亞丁國王・特羅斯', tag: '光復之君', img: STORY_TROS_PORTRAIT, isPortrait: true, text });

// ---------- 二、8 大章節史詩主線定義（Ch.1～4 厚實劇本完整實裝；Ch.5～8 史詩預告） ----------
const STORY_CHAPTERS = [
  {
    id: 'ch1_talking_island',
    num: 1,
    title: '起點之島的預兆',
    era: '天堂1・序幕 × 黑色戰艦',
    lvRange: 'Lv.1～30',
    reqLv: 1,
    trosTown: 'town_talking',
    trosTownName: '說話之島村莊',
    returnTown: 'town_talking',
    titleName: '島嶼守護者',
    titleBonusText: 'HP +120・額傷 +3・額命 +3',
    passiveBonus: { mhp: 120, extraDmg: 3, extraHit: 3 },
    summary: '在霧海孤島初遇流亡王子特羅斯，查明黑魔法滲透源頭並討伐冒險洞窟深處的巴風特；出海前夕夜襲反王旗艦【黑色戰艦】、擊退黑騎士隊長克特與其副官，奪艦突圍直奔古魯丁！',
    rewards: { gold: 35000, items: [{ id: 'scroll_weapon', cnt: 2 }, { id: 'scroll_armor', cnt: 2 }, { id: 'scroll_poly', cnt: 5 }] },
    greetings: {
      talk: '這座島終年被海霧包圍，連殷海薩的晨光都得費力穿透……但在這樣的暗夜裡，才看得清誰眼裡還留著火。',
      kill: '別急著逞強。肯恩的爪牙最愛獵殺落單的冒險者——把藥水塞滿、刀刃磨利，活下來的人才有資格改寫亞丁。',
      report: '你平安回來了！看你身上的血跡與眼神，這趟行動肯定有了突破——快向我回報戰況吧！',
      boss_c1_s4: '地底冒險洞窟傳來的不是野獸嚎叫，而是深淵祭壇開啟的共鳴。等你調整好呼吸，就由我親手撕開通往深處的傳送裂隙。',
      boss_c1_s5: '反王旗艦【黑色戰艦】就泊在港口濃霧之外！甘特與吉倫已備好掩護海霧——等你點頭，我們今晚就登艦搶船殺出說話之島！'
    },
    steps: [
      {
        id: 'c1_s1', type: 'talk', title: '霧海孤島・晉見流亡王子特羅斯',
        dialog: [
          _DLG_LORE('王曆 157 年冬，黑騎士團的鐵蹄踏碎亞丁王城大門。老國王飲恨於王座之上，「反王」肯恩以鐵血與禁忌黑魔法加冕稱帝。唯一倖存的王室血脈，在血雨之夜乘著破船漂流至大陸西南的孤島——說話之島。'),
          _DLG_TROS1('……把斗篷壓低些，旅人。這座看似平靜的漁村，酒館裡至少坐著三名反王肯恩的耳目。若你還不想讓自己的名字登上黑騎士團的處決名單，就站在火光照不到的地方聽我說。'),
          _DLG_TROS1('我叫特羅斯。曾經，這個名字代表亞丁的榮耀與正義；而如今，它只值懸賞榜上一袋沾滿鮮血的金幣。父王遇害那晚，忠臣們用肉身替我堵住城門，臨死前只求我一件事——「活下去，別讓格蘭肯的暗影吞沒整片大陸」。'),
          _DLG_TROS1('可肯恩不打算給我喘息的機會。三天前，一股不屬於這座島嶼的硫磺黑霧從地底冒險洞窟滲出，島上的魔物雙眼泛紅、瘋狂衝擊村柵——他們想用這座島上所有無辜者的血，把我從藏身處逼出來。'),
          _DLG_TROS1('我看得出你握武器時的沉穩，你不是會向暴政低頭的人。請先前往【說話之島周邊】斬殺 15 隻狂暴魔物，替村莊撐住這道防線。完成後立刻回村向我回報——若你能帶著凱旋的眼神回來，我便把復國的第一把鑰匙交到你手裡。')
        ]
      },
      {
        id: 'c1_s2', type: 'kill', title: '肅清說話之島周邊狂暴魔物',
        maps: ['talking_island', 'talking_island_port', 'silver_knight', 'zone_01', 'elf_forest'],
        goMap: 'talking_island', need: 15,
        reportDialog: [
          _DLG_TROS1('外圍的嘶吼聲終於平息了——你比我想像的還要果決！多虧你頂住這波攻勢，村裡的老人與孩子今晚總算能喘口氣。'),
          _DLG_TROS1('但方才兩名重傷的島民從【說話之島地監】爬出來，說洞窟內出現披著黑騎士斗篷的術士，正以活祭陣喚醒沉睡百年的惡魔！'),
          _DLG_TROS1('請立刻深入【說話之島地監】，擊潰 20 名地監魔物與守衛、砸碎他們的獻祭外環！切斷魔力後立刻回村向我回報，我會著手繪製突襲祭壇的王室定位傳送陣！')
        ]
      },
      {
        id: 'c1_s3', type: 'kill', title: '深入說話之島地監斬斷獻祭外環',
        maps: ['zone_13', 'zone_14'],
        goMap: 'zone_13', need: 20,
        reportDialog: [
          _DLG_TROS1('外環魔力已經中斷，但祭壇最深處的封印終究還是裂開了一道縫……你瞧這把沾滿焦灰的黑曜匕首，是斥候從祭壇邊緣拾回的證物。'),
          _DLG_TROS1('反王肯恩與魔女賽尼斯竟然動用了「深淵喚魔儀」，將當年被大法師封印在說話之島地底的遠古惡魔——【巴風特】強行喚醒！'),
          _DLG_TROS1('巴風特一旦踏出洞窟，整座說話之島都會在今夜化為煉獄。我已在定位法陣備妥王室歸還錨點——等你整頓好裝備與藥水，就在我這裡開啟通往巴風特祭壇的傳送裂隙吧！')
        ]
      },
      {
        id: 'c1_s4', type: 'boss', title: '冒險洞窟決戰：遠古惡魔・巴風特',
        bosses: ['story_baphomet'],
        bg: 'assets/area/1920x1080/說話之島地監2樓.jpg',
        briefDesc: '遠古羊角惡魔盤踞冒險洞窟深處，擅長地裂術與震裂術；血量降至 50% 以下將召喚惡魔隨從助戰！',
        warnText: '屬性弱點：地屬抗性建議・半血召喚隨從',
        phase2: {
          hpPct: 50,
          summon: 'story_baphomet_imp',
          bannerTitle: '🔥 巴風特撕裂地底封印！召喚深淵惡魔隨從！',
          bannerSub: '「區區凡胎竟敢傷及本王的魔軀？！深淵的獵犬們，從熔岩裡爬出來把這傢伙撕碎！」'
        },
        arenaIntroDialog: [
          _DLG_LORE('王室傳送陣的光芒在地底祭壇炸開，滾燙的硫磺熱浪撲面而來。漆黑羊角惡魔緩緩睜開猩紅雙瞳，手中魔杖重擊地面，整座洞窟隨之劇烈震顫！'),
          _DLG_TROS1('（透過傳送共鳴傳來特羅斯沉穩的聲音）錨點已經固定好了！若戰況危急就立刻撤回村莊，絕不會損及你分毫修為——去吧，斬斷這場島嶼的夢魘！'),
          { sp: '【劇情】說話之島・巴風特', tag: '遠古惡魔', img: 'assets/anim/巴風特/idle_0.png', text: '嘎哈哈哈哈哈！真是可笑的景象——老王的孤兒不敢親自踏進祭壇，竟派一介乳臭未乾的凡人來送死？凡是阻擋反王與深淵意志的蟲子，都得在本王的魔杖下碾成齏粉！' }
        ],
        deathDialog: [
          { sp: '【劇情】說話之島・巴風特', tag: '遠古惡魔', img: 'assets/anim/巴風特/idle_0.png', text: '不可能……這股不屈的光芒，竟與百年前封印本王的勇者如出一轍……咳哈哈……但別以為斬了我就能逃出這座死島！聽見海岸那頭的砲聲與號角了嗎？反王最龐大的【黑色戰艦】早就撕開海霧停泊在港口外了……渡過黑海？你們連一艘完好的木船都別想保住……' }
        ],
        outroDialog: [
          _DLG_TROS1('巴風特化為灰燼了……而我從牠焦黑的爪間拾起了這封沾血的軍令——糟了！巴風特只是用來拖延時間的誘餌，反王肯恩派出的【黑騎士團旗艦・黑色戰艦】已封鎖整座說話之島海岸，港口所有民船全被焚毀，艦上滿載著要將島嶼夷為平地的追殺部隊！'),
          _DLG_TROS1('……沒船可渡海了嗎？不——既然他們把最堅固的戰艦送到我們家門口，那就用敵人的船衝出去！'),
          _DLG_TROS1('趁甘特與魔法師吉倫為我們施放濃霧掩護，我們趁夜奇襲登艦、斬殺艦上副官並擊退指揮官，「直接奪下【黑色戰艦】殺向古魯丁」！先在村裡把藥水與裝備狀態補滿，準備好後就在我這裡啟動登艦奇襲！')
        ],
        defeatDialog: [
          _DLG_TROS1('幸好歸還錨點及時把你拉回來了——別自責，那可是曾讓說話之島生靈塗炭的遠古惡魔！牠的地裂與震裂傷害極高，且半血後會召出隨從夾擊。先回村把防具強化起來、備妥紅水與變形卷軸，傳送陣隨時為你重開！')
        ]
      },
      {
        id: 'c1_s5', type: 'boss', title: '黑色戰艦甲板・奪船突圍之戰',
        bosses: ['story_kurt_ship', 'story_kurt_officer'],
        bg: 'assets/area/1920x1080/黑色戰艦甲板.webp',
        briefDesc: '反王黑騎士團旗艦【黑色戰艦】三樓主甲板！由身穿金邊白鎧的【黑騎士隊長克特】攜手【克特的副官】聯手封鎖舵樓，半血時吹響戰艦號角呼叫黑騎士搜索隊合圍！',
        warnText: '雙將合擊（建議先斬副官）・50% HP 號角召黑騎士搜索隊',
        phase2: {
          hpPct: 50,
          summon: 'story_bk_scout',
          bannerTitle: '⚡ 克特吹響黑色戰艦突擊號角！黑騎士搜索隊湧上主甲板！',
          bannerSub: '「竟能在黑戰艦甲板上與我正面抗衡？！全艦警戒！絕不準讓他們碰觸舵輪半步！」'
        },
        arenaIntroDialog: [
          _DLG_LORE('午夜的說話之島外海黑浪翻騰，一艘漆黑如墨、掛著反王血紅旗幟的巨型戰艦橫亙於港口之外。借著甘特與吉倫施放的濃霧，特羅斯與你沿著鐵鉤悄然攀上【黑色戰艦】主甲板——然而火光驟亮，早有寒芒在舵樓前方等待！'),
          { sp: '【劇情】克特的副官', tag: '黑騎士團副隊長', img: 'assets/anim/暗黑黑騎士/idle_0.png', text: '哈哈哈！隊長果然料事如神——這群喪家之犬還真敢摸上我們的【黑色戰艦】！封死船舷，把流亡王子的首級砍下來獻給肯恩陛下！' },
          { sp: '【劇情】追殺者・黑騎士隊長克特', tag: '黑騎士團統領', img: 'assets/anim/克特/idle_0.png', text: '（身披魔女賽尼斯黑魔法加持的金邊白鎧，雷霆巨劍重重頓在漆黑甲板上，濺起刺眼藍白電弧）特羅斯殿下，逃亡的鬧劇到此為止。這艘黑色戰艦載著反王的鐵血與秩序而來——至於擋在你身前的無名劍客，就讓你和這艘甲板一起葬身海底吧！' },
          _DLG_TROS1('克特！想用這艘黑艦葬送說話之島，先問過我們手裡的劍！夥伴，斬開副官的陣勢、逼退克特——我趁亂去奪舵樓、砍斷鐵錨，今晚這艘【黑色戰艦】歸我們了！')
        ],
        deathDialog: [
          { sp: '【劇情】克特的副官', tag: '黑騎士團副隊長', img: 'assets/anim/暗黑黑騎士/idle_0.png', text: '呃啊……甲板陣線被貫穿了……隊長，鐵錨被特羅斯砍斷了！船……船開始離岸了！' },
          { sp: '【劇情】追殺者・黑騎士隊長克特', tag: '黑騎士團統領', img: 'assets/anim/克特/idle_0.png', text: '（金邊白鎧肩甲被斬裂，克特翻身躍向護航小艇，望著在黑浪中調轉船頭的黑色戰艦冷然舉劍）……竟然被兩個人強行奪走反王的黑色戰艦……好一把令人發寒的利刃！我記住你了，無名劍客——下次在亞丁本土相見，這筆奪艦之恥必用你的血來洗刷！' }
        ],
        outroDialog: [
          _DLG_LORE('伴隨一聲巨響，粗壯的鐵錨鏈應聲斷裂。原本象徵反王恐怖統治的【黑色戰艦】，在特羅斯親手轉動的舵輪下撕開黑夜濃霧，衝破火海封鎖線，滿帆直指大陸彼岸的古魯丁港。'),
          _DLG_TROS1('（海風獵獵吹起斗篷，特羅斯手握舵輪回首望著遠去的說話之島燈火）……我們真的做到了！搶下反王自己的戰艦殺出重圍——恐怕百年後的吟遊詩人都會傳唱今夜這場【黑色戰艦奪船之戰】！'),
          _DLG_TROS1('這枚【島嶼守護者】稱號與奪自黑艦船艙的軍資卷軸，全是你應得的戰利品！這艘戰艦將帶我們直抵【古魯丁村莊】——巴風特臨死前說的『不滅騎士』就在那片地底等著我們。待你整頓妥當，就到古魯丁村莊與我會合吧！')
        ],
        defeatDialog: [
          _DLG_TROS1('黑色戰艦甲板上是克特與副官聯手鎮守，半血後還會吹響號角召出黑騎士搜索隊包夾！幸好吉倫的海霧掩護我們及時撤回村莊——建議先集中火力斬殺【克特的副官】減輕壓力，並拉高防禦與藥水儲備，隨時再來找我發動登艦奇襲！')
        ]
      }
    ]
  },
  {
    id: 'ch2_death_knight',
    num: 2,
    title: '不滅騎士的誓言',
    era: '天堂1・古魯丁篇',
    lvRange: 'Lv.30～50',
    reqLv: 30,
    trosTown: 'town_gludin',
    trosTownName: '古魯丁村莊',
    returnTown: 'town_gludin',
    titleName: '不滅誓約者',
    titleBonusText: 'AC -3・DR +2・額傷 +4・魔傷 +3',
    passiveBonus: { ac: 3, dr: 2, extraDmg: 4, magicDmg: 3 },
    summary: '駕著奪來的黑色戰艦登陸古魯丁，追查昔日王室近衛軍總長遭賽尼斯詛咒化作亡靈的殘酷真相，深入古魯丁地監 7 樓直面不滅之怨【死亡騎士】！',
    rewards: { gold: 120000, items: [{ id: 'scroll_weapon', cnt: 3 }, { id: 'scroll_armor', cnt: 3 }, { id: 'scroll_poly', cnt: 10 }] },
    greetings: {
      talk: '古魯丁的鐘聲曾代表豐收與和平，如今卻每天都在為失蹤的巡守隊鳴喪……你終於來了，我的朋友。',
      kill: '地監裡那些徘徊的骸骨，許多曾是父王麾下的老兵。給他們一個痛快，別讓他們的靈魂繼續受黑魔法煎熬。',
      report: '地監的死靈氣息減弱了許多——快向我回報裡頭的情況吧！',
      boss_c2_s4: '第七層的鐵閘後頭，只有永不熄滅的鬼火與沉重腳步聲。那是曾教我握劍的恩師……請替我，送他最後一程。'
    },
    steps: [
      {
        id: 'c2_s1', type: 'talk', title: '染血的古魯丁港・恩師的殘酷真相',
        dialog: [
          _DLG_LORE('越過洶湧海峽，亞丁本土的大地早已面目全非。古魯丁村莊的酒館裡無人敢高聲談論王室，因為每逢午夜，北方地監總會傳來千軍萬馬般的鐵甲摩擦聲——那是連黑騎士團自己都不敢靠近的詛咒禁地。'),
          _DLG_TROS1('你平安抵達古魯丁了，太好了。這段日子我喬裝成行商，暗中聯絡古魯丁警備隊追查線索……結果比巴風特說的還要殘酷百倍。'),
          _DLG_TROS1('當年政變之夜，我的劍術恩師——近衛軍總長率領三百死士血戰至最後一人。他沒有降伏於肯恩，於是魔女賽尼斯便用格蘭肯禁術，將他不甘的忠魂強行釘死在染血的全身鎧裡，日夜受地獄之火灼燒，直到神智徹底崩碎……'),
          _DLG_TROS1('如今世人稱他為【死亡騎士】。他盤踞在古魯丁地監第七層，凡是靠近的活人無論敵我皆會被一劍劈開。可笑的是，肯恩竟刻意放任這場悲劇，拿他當作嚇阻反抗軍的活體刑具！'),
          _DLG_TROS1('我不能讓恩師永遠淪為這副模樣。請先深入【古魯丁地監 1～4 樓】超渡 25 名受控的亡靈守衛，打通往深層的通道——完成後回古魯丁向我回報！')
        ]
      },
      {
        id: 'c2_s2', type: 'kill', title: '超渡古魯丁地監外層亡靈（1～4 樓）',
        maps: ['gludio', 'zone_06', 'zone_07', 'zone_08', 'zone_09'],
        goMap: 'zone_06', need: 25,
        reportDialog: [
          _DLG_TROS1('上層地監的死靈結界鬆動了，那些老兵總算能脫離賽尼斯的操控獲得安息。'),
          _DLG_TROS1('但越往深處怨氣越重——【古魯丁地監 5～7 樓】集結了最精銳的骸骨與邪惡死靈。請再突破 30 名深層守衛，把通往第七層祭壇的血路清出來，完成後回來找我開啟傳送門！')
        ]
      },
      {
        id: 'c2_s3', type: 'kill', title: '突破古魯丁地監深層防線（5～7 樓）',
        maps: ['zone_10', 'zone_11', 'zone_12'],
        goMap: 'zone_11', need: 30,
        reportDialog: [
          _DLG_TROS1('第七層的詛咒鐵門已經鬆脫……我隔著地面都能感受到那股悲傷又狂暴的劍壓。'),
          _DLG_TROS1('我還記得十二歲那年，他握著我的手說：「殿下，王者的劍不是為了征服，而是為了斬斷子民的淚水。」……沒想到再次相見，我卻得拜託你用劍去斬碎他的鎧甲。備妥裝備與藥水，隨時在我這裡開啟通往第七層的傳送！')
        ]
      },
      {
        id: 'c2_s4', type: 'boss', title: '古魯丁地監 7 樓：不滅之怨・死亡騎士',
        bosses: ['story_dk'],
        bg: 'assets/area/1920x1080/古魯丁地監7樓.jpg',
        briefDesc: '昔日亞丁近衛軍總長遭賽尼斯禁術化作的不死劍豪！揮劍迅猛、具備地面震裂與吸血鬼之吻；HP ≤ 40% 將燃起不滅冥炎狂暴化！',
        warnText: '不死系頭目（銀質／祝福武器有奇效）・40% HP 攻速狂暴',
        phase2: {
          hpPct: 40,
          buffBoss: { atkSpdMult: 0.78, dbAdd: 18 },
          bannerTitle: '💀 死亡騎士燃起不滅冥炎！劍速與殺意全面狂暴！',
          bannerSub: '「很好……就是這份覺悟！接下吾燃盡百年誓言的最後一劍——不滅烈炎斬！！」'
        },
        arenaIntroDialog: [
          _DLG_LORE('地監第七層的陰冷墓室裡，幽藍鬼火沿著石柱一盞盞亮起。身披漆黑破敗全身鎧的高大身影緩緩拔出燃燒烈焰的長劍，沉重腳步震落塵埃。'),
          _DLG_TROS1('（傳送陣外傳來特羅斯壓抑的嗓音）別猶豫、別手軟——只有堂堂正正擊敗他，才能把恩師的靈魂從賽尼斯的詛咒裡解放出來！'),
          { sp: '【劇情】不滅之怨・死亡騎士', tag: '墮落忠臣', img: 'assets/anim/死亡騎士/idle_0.png', text: '……喀啦……這股微弱卻熟悉的血脈氣息……是特羅斯殿下派來的人嗎？哼……懦弱！若連吾這副腐朽殘破的死屍都無法斬斷，拿什麼踏進肯特面對反王肯恩與黑騎士團？！亮出你的兵刃，讓吾親自檢驗你們有沒有資格舉起亞丁的旗幟！' }
        ],
        deathDialog: [
          { sp: '【劇情】不滅之怨・死亡騎士', tag: '墮落忠臣', img: 'assets/anim/死亡騎士/idle_0.png', text: '……鏗……鎧甲終於碎了嗎……啊……火焰不痛了……多麼澄澈、毫無迷惘的劍意。告訴特羅斯殿下……老臣看見他選對了並肩作戰的夥伴……這枚藏在心口護甲裡的【王室血誓信物】，交給他吧……去奪回……我們的亞丁……' }
        ],
        outroDialog: [
          _DLG_TROS1('……老師……一路走好。你直到最後一刻，都在用這具飽受折磨的身軀試煉著我們啊……'),
          _DLG_TROS1('（特羅斯深吸一口氣，將【王室血誓信物】高舉過頭）這枚信物是老王室最高軍令！原本在肯特、風木與奇岩之間觀望流亡的各大血盟騎士，只要看見它，就會重新集結在紅旗之下！'),
          _DLG_TROS1('收下【不滅誓約者】的榮耀吧。從今天起，我們不再躲藏！我將率領反抗軍進駐【奇岩城鎮】會師——下一章，就是揮師肯特城、向反王肯恩討回江山的復國決戰！')
        ],
        defeatDialog: [
          _DLG_TROS1('恩師的劍法就算化為亡靈依然霸道無比，能安全退回來就已經很難得了！他屬於「不死系」頭目，銀製或祝福武器對他有奇效，同時拉高防禦（AC）與對吸血的續戰力，整頓好隨時再來找我開啟傳送！')
        ]
      }
    ]
  },
  {
    id: 'ch3_ken_rauhel',
    num: 3,
    title: '血盟復國・反王之亂',
    era: '天堂1・亞丁王權篇',
    lvRange: 'Lv.50～68',
    reqLv: 50,
    trosTown: 'town_giran',
    trosTownName: '奇岩城鎮',
    returnTown: 'town_giran',
    titleName: '亞丁王室徽章',
    titleBonusText: 'HP +250・MP +80・額傷 +6・額命 +5・魔傷 +5・MR +6',
    passiveBonus: { mhp: 250, mmp: 80, extraDmg: 6, extraHit: 5, magicDmg: 5, mr: 6 },
    summary: '高舉王室血誓信物集結反抗軍！擊潰肯特外圍駐軍，與宿敵【全力克特 ＆ 魔女賽尼斯】再決死戰，最終直搗王座斬殺篡位者【反王・肯恩】、見證特羅斯加冕亞丁國王！',
    rewards: { gold: 350000, items: [{ id: 'scroll_weapon_b', cnt: 1 }, { id: 'scroll_armor_b', cnt: 1 }, { id: 'item_relic_shard', cnt: 15 }] },
    greetings: {
      talk: '聽見了嗎？城牆外傳來的是各路血盟響應號召的號角聲！流亡的日子，到此為止！',
      kill: '反王軍在肯特與象牙塔周邊布下重兵，切斷他們的巡邏與魔導補給，就能逼出克特與賽尼斯。',
      report: '前線捷報傳回營帳了——快向我回報戰果，總攻時刻已到！',
      boss_c3_s3: '黑騎士隊長克特與魔女賽尼斯親自堵死外城門——一雷一冰、近戰配法轟，這場硬仗決定我們能否踏進王座大廳！',
      boss_c3_s4: '王城內殿已經沒有任何衛兵敢阻攔我們。反王肯恩正獨自坐在沾血的王座上……去吧，結束這個時代的陰霾！'
    },
    steps: [
      {
        id: 'c3_s1', type: 'talk', title: '紅旗再起・肯特血盟誓師',
        dialog: [
          _DLG_LORE('王室血誓信物重現世間的消息，如野火般席捲亞丁大陸。昔日被迫流散的騎士、妖精與法師紛紛重披戰甲，在肯特平原點燃反攻的烽火。然而王城高塔之上，反王肯恩望著遠方火海，嘴角卻揚起一抹令人毛骨悚然的冷笑……'),
          _DLG_TROS2('夥伴，看看營帳外燃起的萬千火把——從說話之島那晚只有我們兩人，到今天千百血盟願意共赴死地，全是因為你一路斬荊披棘打出的信念！'),
          _DLG_TROS2('但在總攻之前，我有一個沉重的擔憂。我們攔截到魔女賽尼斯運往王城的一批秘寶，裡頭竟刻著早已滅亡一百五十年的北方古帝國——「艾爾摩」的禁忌紋章。肯恩篡位，恐怕不只是為了亞丁的王冠……'),
          _DLG_TROS2('無論他在策劃什麼陰謀，都必須在王座上親口問個明白！請先率精銳掃蕩【肯特】與【象牙塔】周邊的 35 名反王駐軍，粉碎他的外圍封鎖線，完成後回肯特營地向我回報！')
        ]
      },
      {
        id: 'c3_s2', type: 'kill', title: '擊潰肯特與象牙塔周邊反王駐軍',
        maps: ['kent', 'zone_37', 'zone_38', 'zone_39', 'zone_40', 'zone_41', 'giran', 'dragon_valley'],
        goMap: 'kent', need: 35,
        reportDialog: [
          _DLG_TROS2('外圍守軍全線潰逃！可正因如此，肯恩最致命的左右手——黑騎士團統領【克特】與宮廷魔導師【魔女賽尼斯】親自堵死了肯特外城門！'),
          _DLG_TROS2('克特的衝擊之暈與落雷能瞬間打亂陣腳，賽尼斯則會趁隙降下冰雪暴與流星雨。我會率反抗軍牽制外圍箭樓，這對雙王就託付給你了——整備完畢後在我這裡開啟外城決戰傳送！')
        ]
      },
      {
        id: 'c3_s3', type: 'boss', title: '外城門宿敵決戰：克特 ＆ 魔女賽尼斯',
        bosses: ['story_kurt', 'story_senis'],
        bg: 'assets/area/1920x1080/肯特外門區.jpg',
        briefDesc: '反王左右手聯手鎮守外城！克特全力施展極道落雷與衝擊之暈，賽尼斯於後方轟炸冰雪暴與流星雨！',
        warnText: '雙王同步作戰・注意抗暈（衝擊之暈）與水／火魔防',
        arenaIntroDialog: [
          _DLG_LORE('烽煙滾滾的肯特外門區，鐵蹄與冰霜交織成無法逾越的死線。金邊白鎧在雷光中閃耀，紫袍魔女輕搖法杖，兩人並肩攔住了反抗軍最後的通途！'),
          { sp: '【劇情】黑騎士隊長・克特', tag: '黑騎士團統領', img: 'assets/anim/克特/idle_0.png', text: '（雷霆巨劍直指你的眉心，語氣冰冷刺骨）……我們又見面了。說話之島外海那晚，讓你帶著特羅斯強行奪走本團的【黑色戰艦】，這筆奇恥大辱我一日未曾忘記！今日在肯特城下，就用我全力施展的黑騎士雷霆陣線，連本帶利討回來！' },
          { sp: '【劇情】魔導魔女・賽尼斯', tag: '反王軍師', img: 'assets/anim/魔女賽尼斯/idle_0.png', text: '別大意了，克特。這個人的眼神讓我很不舒服……像極了那些總是壞我好事的殷海薩信徒。就把他們凍結在這扇門前，當作獻給陛下的迎賓冰雕吧！' }
        ],
        deathDialog: [
          { sp: '【劇情】魔導魔女・賽尼斯', tag: '反王軍師', img: 'assets/anim/魔女賽尼斯/idle_0.png', text: '咳……魔力迴路被震碎了？！克特，護住左翼撤進暗道——陛下還在王座大廳等著見他最後一面！' }
        ],
        outroDialog: [
          _DLG_TROS2('克特與賽尼斯敗退了！外城防線徹底瓦解，反抗軍的紅旗已經插上城堞！'),
          _DLG_TROS2('先回營地調整裝備與藥水，前方只剩最後一扇門——【反王・肯恩】正獨自在王座大廳等著你！準備就緒就由我開啟通往王座的最終傳送！')
        ],
        defeatDialog: [
          _DLG_TROS2('克特與賽尼斯的雷冰聯擊確實棘手！建議先集火斬殺施法威脅極高的【魔女賽尼斯】，並拉高魔防（MR）與解控手段，回營地整裝好我們再破外門！')
        ]
      },
      {
        id: 'c3_s4', type: 'boss', title: '王座最終決戰：篡位之主・反王肯恩',
        bosses: ['story_ken_rauhel'],
        bg: 'assets/area/1920x1080/風木內城.jpg',
        briefDesc: '篡奪亞丁王權的霸主！具備霸王闇劍氣與王權威壓（緩速）；HP ≤ 50% 將解放源自北方艾爾摩遺跡的黑曜王權之力！',
        warnText: '50% HP 解放黑曜王權（攻速＆傷害大幅強化）',
        phase2: {
          hpPct: 50,
          buffBoss: { atkSpdMult: 0.80, dbAdd: 30 },
          bannerTitle: '👑 反王肯恩解放黑曜王權！霸王闇震撼動殿堂！',
          bannerSub: '「愚昧的理想主義者！見識朕從北方『艾爾摩遺跡』掘出的破碎神印之力吧——跪下！！」'
        },
        arenaIntroDialog: [
          _DLG_LORE('沉重的黃金殿門轟然推開，殘燭映照著染血的王座。身披黑金龍紋披風的篡位之主緩緩起身，手中漆黑大劍吞吐著令人窒息的霸道黑氣。'),
          _DLG_TROS2('一步之遙……這扇門後，是我闊別多年的家，也是父王倒下的地方。夥伴，把這場橫跨半個大陸的恩怨徹底畫下句點吧！'),
          { sp: '【劇情】篡位之主・反王肯恩', tag: '反王', img: 'assets/anim/反王肯恩/idle_0.png', text: '終於踏進朕的大殿了嗎？特羅斯總是滿口仁義與血統，卻連自己家族藏了百年的秘密都一無所知——這片大陸從來只臣服於絕對的力量！來吧，讓我看看你這把劍，配不配得上亞丁的新時代！' }
        ],
        deathDialog: [
          { sp: '【劇情】篡位之主・反王肯恩', tag: '反王', img: 'assets/anim/反王肯恩/idle_0.png', text: '呃啊……黑曜劍氣竟然被正面斬斷了……咳……哈哈哈哈……好，輸給這樣的強者，朕不算冤枉……但特羅斯，你別高興得太早……' },
          { sp: '【劇情】篡位之主・反王肯恩', tag: '反王', img: 'assets/anim/反王肯恩/idle_0.png', text: '我從北方【艾爾摩古帝國遺跡】掘出的「七封印殘片」，有一半早在三個月前就被地底的黑暗妖精帝國【拉斯塔巴德】搶走了……你們以為斬了我就能迎來太平？哈哈……地底與北境的災厄才正要醒來，我看你這頂王冠能戴得穩多久……' }
        ],
        outroDialog: [
          _DLG_LORE('反王肯恩轟然倒地，王座上的黑霧隨之散盡，久違的晨曦穿透彩繪玻璃灑滿大殿。流亡多年的王子走上階梯，在千百血盟騎士的歡呼中戴上屬於光明的王冠——【亞丁國王・特羅斯】正式即位！'),
          _DLG_TROS3('……結束了。父王、老師、所有倒在復國路上的弟兄們——我們終於回家了。我以亞丁國王・特羅斯之名宣告：授予你【亞丁王室徽章】最高爵位！沒有你，就沒有今日的亞丁！'),
          _DLG_TROS3('然而肯恩臨終吐露的「拉斯塔巴德」與「北方艾爾摩封印」，絕非垂死譫語。就在方才，南方地底的沉默洞穴傳來全線告急的鷹訊——黑暗妖精帝國的大軍動起來了！'),
          _DLG_TROS3('才剛戴上王冠，就又要握緊長劍了嗎……老朋友，我會立刻親赴【沉默洞穴】設立前線行營。整頓好之後，來地底與我並肩作戰吧！')
        ],
        defeatDialog: [
          _DLG_TROS2('反王的威壓與黑曜王權爆發絕非等閒！戰場瞬息萬變，先退回營地補強魔防（MR）與減傷（DR），王座不會逃走，等你狀態全滿我們再攻一次！')
        ]
      }
    ]
  },
  {
    id: 'ch4_lastabad',
    num: 4,
    title: '地底帝國・拉斯塔巴德',
    era: '天堂1・光與影終章',
    lvRange: 'Lv.68～80',
    reqLv: 68,
    trosTown: 'town_silent',
    trosTownName: '沉默洞穴',
    returnTown: 'town_silent',
    titleName: '拉斯塔巴德征服者',
    titleBonusText: 'HP +350・DR +4・額傷 +8・魔傷 +8・MR +10',
    passiveBonus: { mhp: 350, dr: 4, extraDmg: 8, magicDmg: 8, mr: 10 },
    unlockFlags: { northPass: true },
    summary: '隨新加冕的亞丁國王特羅斯深入無光地底！切斷拉斯塔巴德先鋒線，突破【冥法軍王海露拜 ＆ 暗殺軍王史雷佛】殿堂，終局對決【真・冥皇丹特斯】並揭開百五十年前艾爾摩皇帝巴溫與遺物石起源之謎！',
    rewards: { gold: 800000, items: [{ id: 'scroll_weapon_b', cnt: 2 }, { id: 'scroll_armor_b', cnt: 2 }, { id: 'item_relic_shard', cnt: 35 }] },
    greetings: {
      talk: '陽光永遠照不進沉默洞穴。這片地底深處，埋著黑暗妖精一族被放逐百年的怨恨，也埋著整個世界最危險的秘密。',
      kill: '拉斯塔巴德的軍團紀律森嚴，與地表的散兵游勇截然不同。別戀戰，穩紮穩打切斷他們的魔力輸送線！',
      report: '地底傳來的戰鼓聲亂了陣腳——快向我回報前線進展！',
      boss_c4_s3: '魔獸軍王巴蘭卡與法令軍王蕾雅正由我派出的亞丁聯軍主力死死牽制；內殿這兩位最陰狠的軍王——海露拜與史雷佛，就交給你強行破門！',
      boss_c4_s4: '長老會議廳深處的空間正在扭曲……冥皇丹特斯已經站在門後。這是天堂1篇的最終決戰，我與整個亞丁都在等你凱旋！'
    },
    steps: [
      {
        id: 'c4_s1', type: 'talk', title: '無光之地的暗流・沉默洞穴軍議',
        dialog: [
          _DLG_LORE('亞丁王城光復的歡呼聲尚未散去，大地深處卻響起令人窒息的戰鼓。數百年前因信奉黑暗之神格蘭肯與死亡女神席琳而遭逐入地底的黑暗妖精，在【冥皇丹特斯】的鐵腕統合下建立了龐大帝國——拉斯塔巴德。如今，他們手持奪自反王的古代封印碎片，誓要將整個地表拖入永夜。'),
          _DLG_TROS3('你來了，亞丁的第一騎士。比起王城裡的慶功宴，這座潮濕冰冷的沉默洞穴才更像是我們的歸宿吧。'),
          _DLG_TROS3('密探拼死帶回了一份可怕的情報——冥皇丹特斯麾下的四大軍王全數進駐地下要塞，他們正在長老會議廳深處拼湊「七封印殘片」，企圖藉由席琳的詛咒撕開連通神界與北境的裂痕！'),
          _DLG_TROS3('若讓他們得逞，不只是亞丁，整座大陸都將重演百五十年前艾爾摩帝國一夜傾覆的慘劇。請立刻深入【拉斯塔巴德地下洞穴／正門／訓練場】，擊潰 40 名地底帝國先鋒，切斷祭壇供應後回沉默洞穴向我回報！')
        ]
      },
      {
        id: 'c4_s2', type: 'kill', title: '擊潰拉斯塔巴德地底先鋒軍',
        maps: ['rastabad_cave1', 'rastabad_cave2', 'rastabad_cave3', 'rastabad_gate', 'rastabad_beast', 'dark_magic_lab', 'necro_training', 'silent_outer'],
        goMap: 'rastabad_gate', need: 40,
        reportDialog: [
          _DLG_TROS3('先鋒軍潰散了！我已命令亞丁聯軍主力從東西兩翼死死牽制住【魔獸軍王・巴蘭卡】與【法令軍王・蕾雅】，替你清出一條直插中樞的斬首通道！'),
          _DLG_TROS3('但封鎖內殿大門的，正是四大軍王中最陰狠的兩人——執掌黑暗流星雨的【冥法軍王・海露拜】，以及從無失手紀錄的【暗殺軍王・史雷佛】。備妥頂級藥水與魔防，隨時在我這裡啟動殿堂突襲傳送！')
        ]
      },
      {
        id: 'c4_s3', type: 'boss', title: '四大軍王防線：海露拜 ＆ 史雷佛',
        bosses: ['story_heruby', 'story_slayer'],
        bg: 'assets/area/1920x1080/冥法軍王之室.jpg',
        briefDesc: '魔獸軍王巴蘭卡與法令軍王蕾雅已遭聯軍牽制！前方由【冥法軍王海露拜】與【暗殺軍王史雷佛】聯手死守內殿！',
        warnText: '雙軍王高壓合擊・必中黑暗流星雨＆極速放射斬',
        arenaIntroDialog: [
          _DLG_LORE('紫黑色魔導符文在冥法殿堂地板上流轉，炙熱火雨與陰寒刀氣同時鎖定了踏入殿堂的闖入者——拉斯塔巴德最致命的兩位軍王已嚴陣以待！'),
          { sp: '【劇情】冥法軍王・海露拜', tag: '拉斯塔巴德四軍王', img: 'assets/anim/冥法軍王海露拜/idle_0.png', text: '地表那些沐浴在虛偽光明裡的蟲豸，竟敢一路踏進冥法殿堂？你們的光之女神當年將我們驅逐至無光地底，今日就用你們的屍骸，鋪成黑暗妖精重返地表的紅毯！史雷佛，動手！' },
          { sp: '【劇情】暗殺軍王・史雷佛', tag: '拉斯塔巴德四軍王', img: 'assets/anim/暗殺軍王史雷佛/idle_0.png', text: '……恨意不必掛在嘴上。三步之內，取他首級。' }
        ],
        deathDialog: [
          { sp: '【劇情】冥法軍王・海露拜', tag: '拉斯塔巴德四軍王', img: 'assets/anim/冥法軍王海露拜/idle_0.png', text: '怎麼可能……我們兩位軍王聯手竟會被壓制到這種地步？！……撤入內室！告訴丹特斯大人，亞丁的斬首利刃已經殺到王座門口了！' }
        ],
        outroDialog: [
          _DLG_TROS3('兩大軍王皆已敗退，拉斯塔巴德的心臟近在咫尺！但從剛才起，整座地底要塞的魔力都在瘋狂向最深處匯聚——【真・冥皇丹特斯】正在親自等著你。'),
          _DLG_TROS3('回沉默洞穴做最後一次整裝吧，等狀態調整至巔峰，就由我為你開啟這最後一道通往冥皇聖殿的傳送門！')
        ],
        defeatDialog: [
          _DLG_TROS3('海露拜的黑暗流星雨與史雷佛的高頻放射斬配合極為兇殘！建議優先集火削弱其中一位軍王、並確認遺物石與高階減傷配置到位，隨時回來重啟突襲！')
        ]
      },
      {
        id: 'c4_s4', type: 'boss', title: '天堂1 終章決戰：真・冥皇丹特斯',
        bosses: ['story_dantes'],
        bg: 'assets/area/1920x1080/受詛咒的黑暗妖精聖地.jpg',
        briefDesc: '地底帝國拉斯塔巴德之主！身懷吸血鬼之吻、地面震裂與集體衝暈；HP ≤ 45% 解放暗黑真身，揭開百五十年前巴溫與神界裂痕的最終真相！',
        warnText: '45% HP 暗黑真身全面強化・注意抗暈、高 MR 與爆發續戰',
        phase2: {
          hpPct: 45,
          buffBoss: { atkSpdMult: 0.78, dbAdd: 45 },
          bannerTitle: '🌑 冥皇丹特斯解放暗黑真身！深淵震裂降臨！',
          bannerSub: '「一百五十年前巴溫撕開的神界裂痕已無人能縫補——在死亡女神席琳的凝視下崩碎吧！！」'
        },
        arenaIntroDialog: [
          _DLG_LORE('暗紅雷光劈開受詛咒的聖殿蒼穹，身披漆黑龍骨鎧的冥皇緩步走下石階，每一步都令空氣沉重如鉛。'),
          _DLG_TROS3('從說話之島的迷霧、古魯丁的悲慟、肯特的烽火，一路走到這座無光地底的盡頭……你已是整個亞丁時代的守護神。願殷海薩之光，照亮這片無盡深淵！'),
          { sp: '【劇情】真・冥皇丹特斯', tag: '拉斯塔巴德之主', img: 'assets/anim/真‧死亡騎士 冥皇丹特斯/idle_0.png', text: '……精彩。能踩著海露拜與史雷佛的敗績站到吾面前，特羅斯果然比他父親懂得識人。但你可曾想過，為何這片大陸每隔百年就會掀起席捲諸國的血戰？' },
          { sp: '【劇情】真・冥皇丹特斯', tag: '拉斯塔巴德之主', img: 'assets/anim/真‧死亡騎士 冥皇丹特斯/idle_0.png', text: '因為這世界早在百五十年前就被撕破了！北方【艾爾摩大陸】那位妄圖踏足神座的狂帝，留下的傷口至今仍在流血——想奪走吾手中的真相，就拿你的命來換吧！' }
        ],
        deathDialog: [
          { sp: '【劇情】真・冥皇丹特斯', tag: '拉斯塔巴德之主', img: 'assets/anim/真‧死亡騎士 冥皇丹特斯/idle_0.png', text: '……鏗……這副融合了深淵魔力的鎧甲，終究還是敵不過凡人的執念嗎……呵……拉斯塔巴德的霸業，止步於今日了。' },
          { sp: '【劇情】真・冥皇丹特斯', tag: '拉斯塔巴德之主', img: 'assets/anim/真‧死亡騎士 冥皇丹特斯/idle_0.png', text: '拿去吧，【北境通行密令】與吾收藏的《艾爾摩古帝國斷簡》……好好讀讀那段被歷史抹去的一百五十年。北方國境要塞之外，那座刺穿雲霄的【傲慢之塔】正傳來石像龜裂的轟鳴……被眾神以永生血咒釘在塔頂的皇帝【巴溫】，快醒了……' }
        ],
        outroDialog: [
          _DLG_LORE('隨著真・冥皇丹特斯轟然倒地，盤踞地底的暗黑陰霾徹底消散，亞丁大陸終於迎來久違的和平曙光。然而當特羅斯國王展開那卷泛黃的《艾爾摩古帝國斷簡》，字裡行間流洩出的遠古巨人符文與猩紅神血氣息，卻預示著一場遠超王權之爭的神話風暴正從北方逼近……'),
          _DLG_TROS3('丹特斯伏誅了……我們贏得了這場跨越整個亞丁的漫長戰爭！【拉斯塔巴德征服者】的無上勳章屬於你，這座王國將永遠銘記你的功績！'),
          _DLG_TROS3('但我剛讀完這卷斷簡，背脊不禁發涼——百五十年前的艾爾摩亞丁皇帝【巴溫】，因妄圖奪取永生而建築傲慢之塔觸怒殷海薩，他遭神罰時崩散的古代巨人之力，正是世間所有「遺物石」誕生的源頭！'),
          _DLG_TROS3('我將返回【亞丁城鎮】召集王室學者與遺物工匠歐林，重整北征遠征軍。暫且休養生息吧，我的摯友——待北方國境要塞大門開啟之日，我們將一起踏入《艾爾摩大陸》，直面傲慢之巔的受詛咒皇帝【巴溫】！（第 5～8 章史詩篇即將開放）')
        ],
        defeatDialog: [
          _DLG_TROS3('真・冥皇丹特斯的暗黑真身兼具集體衝暈、震裂與高額吸血，是亞丁史上數一數二的恐怖強敵！能全身而退就是最大的籌碼——調整抗暈、魔防與輸出循環，等你準備萬全，亞丁王室的傳送陣永遠為你敞開！')
        ]
      }
    ]
  },
  // ===== ⚖️ v4.64 第 5 章完整實裝：北征艾爾摩・七封印墓園（7 層爬塔）＆ 雙生使「光闇天秤」終戰 =====
  {
    id: 'ch5_elmore',
    num: 5,
    title: '北征艾爾摩・七封印墓園與雙生使',
    era: '天堂2前史・七封印篇',
    lvRange: 'Lv.80～88',
    reqLv: 80,
    trosTown: 'town_aden',
    trosTownName: '亞丁城鎮',
    returnTown: 'town_aden',
    titleName: '七封印裁決者',
    titleBonusText: 'HP +450・DR +5・額傷 +10・魔傷 +10・MR +12',
    passiveBonus: { mhp: 450, dr: 5, extraDmg: 10, magicDmg: 10, mr: 12 },
    unlockFlags: { bloodCloth: true },
    summary: '隨亞丁國王特羅斯與守墓史官歐斯蒙北征艾爾摩，一層層貫穿 7 座地下【七封印墓園】，擊敗 4F 蘇奈瑪親衛統領【不朽元帥・阿爾卡斯】，最終踏入使徒廟宇七封印聖壇迎戰【黎明聖使・安娜金】與【黃昏聖女・莉莉絲】雙王「光闇天秤」決戰，奪得【染血之布】！',
    rewards: { gold: 1500000, items: [{ id: 'item_blood_cloth', cnt: 1 }, { id: 'scroll_weapon_b', cnt: 3 }, { id: 'scroll_armor_b', cnt: 3 }, { id: 'item_relic_shard', cnt: 50 }] },
    greetings: {
      talk: '跨過北方國境要塞，風雪裡飄來的不是霜氣，而是百五十年前艾爾摩亞丁帝國滅亡時至今未散的神血。',
      kill: '七座地下墓園像七道鎖鏈，把大陸最古老的傷口釘在地底。在失去平衡的封印裡，光明與黑暗一樣致命！',
      report: '七封印墓園傳來的共鳴正在劇烈震盪——快向我回報前線進展！',
      boss_c5_s5: '4F 災星墓園深處站著蘇奈瑪皇帝最信任的親衛統領【不朽元帥・阿爾卡斯】。整頓好刀鋒，讓我開啟傳送陣向古帝國的忠魂致敬！',
      boss_c5_s9: '安娜金的聖火與莉莉絲的深淵正在同時撕扯使徒廟宇聖壇！先斬哪一位將決定二階段的狂暴走向——隨時由我開啟聖壇傳送門！'
    },
    steps: [
      {
        id: 'c5_s1', type: 'talk', title: '北境密令與七封印真相',
        dialog: [
          _DLG_LORE('拉斯塔巴德的戰火平息三個月後，亞丁國王特羅斯在亞丁王城召集北征遠征隊。北方凍土彼端，百五十年前覆滅的【艾爾摩亞丁帝國】廢墟中，七座呈北斗狀排列的巨型地下墓園正滲出金白與猩紅雙色光柱。'),
          _DLG_TROS3('你終於趕到了，我的摯友。看看北方天際那七道直衝雲霄的裂隙——那就是冥皇丹特斯臨死前提及的【七封印墓園】。'),
          _DLG_OSMOND('百五十年前，艾爾摩開國皇帝【蘇奈瑪】與殷海薩立約鑄造七道封印，將席琳大軍永遠封進這七座地下墓園。而在第七座墓園【使徒廟宇】深處，【黎明聖使・安娜金】與【黃昏聖女・莉莉絲】永恆互相牽制，才讓世界維持脆弱的平衡……'),
          _DLG_TROS3('直到反王肯恩與冥皇丹特斯偷走封印殘片！如今雙生使同時暴走，而進入傲慢之塔頂端阻止巴溫甦醒的唯一鑰匙【染血之布】，就封存在她們交戰的聖壇中央！請先踏入【七封印墓園 1F・烈士墓園】，淨化 25 名帝國亡靈先鋒！')
        ]
      },
      {
        id: 'c5_s2', type: 'kill', title: '1F 烈士墓園・打開第一道石門',
        maps: ['seals_1f'], goMap: 'seals_1f', need: 25,
        reportDialog: [
          _DLG_OSMOND('第一道石門已開！但前方【2F 異端者地下墓穴】滿是狂熱的黃昏闇術師，他們正試圖以活祭加速莉莉絲破封——請立刻清剿 25 名異端守衛，切斷深淵魔力！')
        ]
      },
      {
        id: 'c5_s3', type: 'kill', title: '2F 異端者地下墓穴・切斷黃昏魔力',
        maps: ['seals_2f'], goMap: 'seals_2f', need: 25,
        reportDialog: [
          _DLG_OSMOND('不可思議……【3F 朝聖者廟宇】裡原本守護秩序的天使衛隊，竟也因聖火過載而敵我不分！請擊潰 25 名失控守衛，開闢通往第四座墓園的道路！')
        ]
      },
      {
        id: 'c5_s4', type: 'kill', title: '3F 朝聖者廟宇・壓制失控聖衛',
        maps: ['seals_3f'], goMap: 'seals_3f', need: 25,
        reportDialog: [
          _DLG_TROS3('第四座【4F 災星墓園】被一道金紅交織的帝王結界徹底封死！歐斯蒙辨認出了結界後的徽章——那是開國皇帝蘇奈瑪最信任的親衛統領【不朽元帥・阿爾卡斯】。準備萬全後就在我這裡啟動門神試煉傳送！')
        ]
      },
      {
        id: 'c5_s5', type: 'boss', title: '4F 災星墓園門神：不朽元帥・阿爾卡斯',
        bosses: ['story_arkas'],
        bg: 'assets/area/1920x1080/龍之谷地監6樓.webp',
        briefDesc: '蘇奈瑪開國親衛統領殘魂！唯有斬斷他的百年試煉，方能取得【帝國血誓印】踏入後三座地下墓園！',
        warnText: '高爆發雷霆斬＋蘇奈瑪威壓衝暈',
        arenaIntroDialog: [
          _DLG_LORE('霜金色的帝王戰旗在斷裂的石像廣場上無風自揚，披著殘破金鎧的古帝國元帥緩緩舉起巨劍。'),
          { sp: '【劇情】不朽元帥・阿爾卡斯', tag: '蘇奈瑪親衛統領', img: 'assets/anim/克特/idle_0.png', text: '又一個踏進災星墓園的凡人嗎？巴溫的愚行毀了帝國，後世的竊賊撕裂了封印。若你連吾這具百年枯骨都斬不斷，踏入使徒廟宇也只會成為安娜金與莉莉絲腳下的灰燼——拔劍吧！' }
        ],
        deathDialog: [
          { sp: '【劇情】不朽元帥・阿爾卡斯', tag: '蘇奈瑪親衛統領', img: 'assets/anim/克特/idle_0.png', text: '……鏗……好銳利的殺意，卻不帶絲毫貪婪與傲慢……蘇奈瑪陛下，您等待的繼承者終於來了。拿去這枚【帝國血誓印】吧，切記——在使徒廟宇中，光明與黑暗都不可偏廢……' }
        ],
        outroDialog: [
          _DLG_TROS3('你贏得了古帝國忠魂的認可！後三座墓園的禁制已全數解除——請立刻深入【5F 魔導封印陵】，擊破 30 隻失控的古代魔導守衛！')
        ],
        defeatDialog: [
          _DLG_TROS3('不朽元帥阿爾卡斯的重劍連斬與威壓衝暈極為凌厲！退回亞丁補滿藥水與抗暈配置，隨時回來重戰！')
        ]
      },
      {
        id: 'c5_s6', type: 'kill', title: '5F 魔導封印陵・重啟古代符文導管',
        maps: ['seals_5f'], goMap: 'seals_5f', need: 30,
        reportDialog: [
          _DLG_OSMOND('魔導導管重新亮起！下一層【6F 聖者與罪人迴廊】是光闇雙軍激烈絞殺的前線，請斬殺 30 名雙系精銳並奪回【染血聖布殘片】！')
        ]
      },
      {
        id: 'c5_s7', type: 'kill', title: '6F 聖者與罪人迴廊・奪回聖布殘片',
        maps: ['seals_6f'], goMap: 'seals_6f', need: 30,
        reportDialog: [
          _DLG_TROS3('最後一層【7F 使徒廟宇・深層前廳】就在眼前！擊潰 35 名使徒近衛、集齊【七封印調和之鑰】後立刻回亞丁找我——我們將在最後的聖壇，正面終結這場百五十年的光闇宿命！')
        ]
      },
      {
        id: 'c5_s8', type: 'kill', title: '7F 使徒廟宇前廳・集齊七封印調和之鑰',
        maps: ['seals_7f'], goMap: 'seals_7f', need: 35,
        reportDialog: [
          _DLG_TROS3('【七封印調和之鑰】已集齊！門後就是【使徒廟宇・七封印聖壇】——代表極致光明的安娜金，與代表極致黑暗的莉莉絲都在裡面。看準你的職業優勢決定先斬誰，準備好就由我開啟終局傳送門！')
        ]
      },
      {
        id: 'c5_s9', type: 'boss', title: '七封印聖壇終戰：安娜金 ＆ 莉莉絲',
        bosses: ['story_anakim', 'story_lilith'],
        bg: 'assets/area/1920x1080/底比斯 歐西里斯祭壇.webp',
        briefDesc: '【方案 C・光闇天秤雙王同場】黎明聖使安娜金（高魔防＋雙長槍連刺＋聖火群補）與黃昏聖女莉莉絲（高爆擊＋雙巨爪吸血＋深淵星陣）同場對決！先擊倒任一方將觸發另一方專屬二階段狂暴！',
        warnText: '⚖️ 光闇天秤機制：先殺莉莉絲→安娜金聖火狂怒；先殺安娜金→莉莉絲深淵狂潮',
        dualBalance: {
          onLilithDown: {
            survivorId: 'story_anakim',
            buffBoss: { atkSpdMult: 0.78, dbAdd: 55 },
            bannerTitle: '☀️ 黃昏殞落！安娜金吸收失衡封印，解放【殷海薩聖火審判】！',
            bannerSub: '「暗影消散了嗎？很好！殘餘七封印全數歸於聖火——在純白審判下化作灰燼吧！！」'
          },
          onAnakimDown: {
            survivorId: 'story_lilith',
            buffBoss: { atkSpdMult: 0.76, dbAdd: 62 },
            bannerTitle: '🌑 黎明熄滅！莉莉絲吞噬殘餘神火，解放【席琳深淵狂潮】！',
            bannerSub: '「哈哈哈哈！百年宿敵終於倒下了！輪到你成為獻給席琳女神的第一份血祭！！」'
          }
        },
        arenaIntroDialog: [
          _DLG_LORE('傳送光芒散去，穹頂一半燃燒著熾白聖火、一半翻湧著猩紅血月。左翼白金羽刃齊鳴，右翼黑曜石魔神雙爪震顫——兩股足以撕裂蒼穹的威壓，瞬間鎖定了唯一的闖入者！'),
          { sp: '【劇情】黎明聖使・安娜金', tag: '殷海薩聖火化身', img: 'assets/anim/安娜金/idle_0.png', text: '格蘭肯的劣等造物，竟敢以沾滿凡塵鮮血的雙足踏進七封印聖壇？封印已裂，唯有用殷海薩的絕對聖火將這座廟宇連同異端一併焚盡，秩序才得以重塑！' },
          { sp: '【劇情】黃昏聖女・莉莉絲', tag: '席琳暗黑聖女', img: 'assets/anim/莉莉絲/idle_0.png', text: '呵呵呵……安娜金，這百年來你那套虛偽的「秩序」真是令人作嘔。不過有一件事我同意你——既然有隻不知死活的獵物送上門來，不如先聯手把他的靈魂碾碎，再決定誰該統治這片大陸！' }
        ],
        deathDialog: [
          { sp: '【劇情】黎明聖使・安娜金', tag: '殷海薩聖火化身', img: 'assets/anim/安娜金/idle_0.png', text: '……原來如此……不是光明，也不是黑暗……唯有懂得在裂縫中守住平衡的凡人意志，才配得上蘇奈瑪留下的七封印嗎……這塊浸透神血的【染血之布】，交給你了……' },
          { sp: '【劇情】黃昏聖女・莉莉絲', tag: '席琳暗黑聖女', img: 'assets/anim/莉莉絲/idle_0.png', text: '……哼……別高興得太早，凡人。我們兩人一旦同時沉寂，這世上就再也沒東西能壓制那座高塔頂端的瘋子了……聽見南方傳來的雷鳴了嗎？那位末代皇帝，正張開雙眼看著你呢……' }
        ],
        outroDialog: [
          _DLG_LORE('隨著金白聖火與猩紅星陣同時熄滅，震顫百年的使徒廟宇歸於寂靜。光與闇交匯處，一塊散發溫熱神血波動的【染血之布】緩緩飄落；遙遠南方傲慢之塔頂端，傳來一聲貫穿雲霄的石像崩裂巨響——'),
          _DLG_TROS3('你真的同時平息了安娜金與莉莉絲！【七封印裁決者】的史詩稱號與【染血之布】都屬於你！'),
          _DLG_OSMOND('這塊【染血之布】沾染了百五十年前殷海薩神罰的餘燼，是唯一能開啟傲慢聖殿結界的鑰匙！剛剛那聲雷鳴……恐怕正是塔頂的末代皇帝【巴溫】感應到了七封印的劇變！'),
          _DLG_TROS3('先在亞丁重整軍備吧，我的摯友——下一章，我們將直上【傲慢之巔】，親手終結皇帝巴溫跨越百五十年的傲慢詛咒！（第 6～8 章史詩篇即將開放）')
        ],
        defeatDialog: [
          _DLG_TROS3('同時面對安娜金的雙長槍連刺與莉莉絲的深淵巨爪，本就是神話級難關！建議先集火擊倒其中一位打破「光闇天秤」，並留意二階段狂暴時的減傷與屏障時機——你已全身而退，調整完畢隨時再戰！')
        ]
      }
    ]
  },
  {
    id: 'ch6_baium', num: 6, upcoming: true,
    title: '古代巨人遺篇・傲慢之巔巴溫', era: '天堂2高潮・Phase 3 預告', lvRange: 'Lv.88～94', reqLv: 88,
    summary: '深入古代巨人之墓破譯禁忌符文真相，以染血之布喚醒傲慢聖殿石像——迎戰兩階段神罰 BOSS【受詛咒的皇帝・巴溫】，見證古代巨人之力散落世間！',
    unlockPreview: '🔓 解鎖遺物進階 ①【銘文改造】＆ 神話【巴溫戒指】'
  },
  {
    id: 'ch7_dragonslayer', num: 7, upcoming: true,
    title: '屠龍劍的試煉・四龍與異界神', era: '屠龍史詩・Phase 4 預告', lvRange: 'Lv.94～98', reqLv: 94,
    summary: '卡瑞殘影考驗 → 討伐四龍王淬鍊龍魂 → 龍魂祭壇對決【覺醒屠龍者幻影】→ 引導沉睡艾爾摩的古代英靈寄宿遺物，消滅【異界破壞神・吉爾塔斯】！',
    unlockPreview: '🔓 解鎖全職【屠龍劍魂共鳴】＆ 遺物進階 ②【精魄融合】'
  },
  {
    id: 'ch8_halpas', num: 8, upcoming: true,
    title: '神話終局・支配與闇龍哈爾巴斯', era: '最終神話・Phase 4 預告', lvRange: 'Lv.98～100+', reqLv: 98,
    summary: '登頂支配之塔斬落死神格林李帕，隨特羅斯國王深入闇龍巢穴迎戰席琳最強之子【闇龍・哈爾巴斯】，駕馭混沌之力開啟新神話紀元！',
    unlockPreview: '🔓 解鎖遺物進階 ③【混沌腐化】＆ 史詩殿堂紀念碑'
  }
];

// ---------- 三、啟動註冊（怪物、場地、動畫與背景圖） ----------
(function registerMainStorySystem() {
  function init() {
    if (typeof DB === 'undefined' || !DB.mobs || !DB.maps) return;
    Object.keys(STORY_BOSS_DEFS).forEach(id => {
      let def = STORY_BOSS_DEFS[id];
      DB.mobs[id] = Object.assign({}, def);
      if (typeof MOB_ANIM_NAMES !== 'undefined') MOB_ANIM_NAMES.add(def.n);
      if (typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined') MOB_ANIM_SPRITE_SHADOW.add(def.n);
      if (typeof MOB_ANIM_ALIAS !== 'undefined' && def.animTarget && def.n !== def.animTarget) {
        MOB_ANIM_ALIAS[def.n] = def.animTarget;
      }
    });
    // ⚖️ v4.64 自動註冊第 5 章七封印墓園 21 隻 Lv.80～87 專屬墓園怪物動畫別名與陰影層
    Object.keys(DB.mobs).forEach(id => {
      if (!id.startsWith('seal_m')) return;
      let m = DB.mobs[id];
      if (!m || !m.animTarget) return;
      if (typeof MOB_ANIM_NAMES !== 'undefined') MOB_ANIM_NAMES.add(m.n);
      if (typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined') MOB_ANIM_SPRITE_SHADOW.add(m.n);
      if (typeof MOB_ANIM_ALIAS !== 'undefined' && m.n !== m.animTarget) MOB_ANIM_ALIAS[m.n] = m.animTarget;
    });
    DB.maps[STORY_ARENA_MAP] = ['story_baphomet'];
    if (typeof SPECIAL_AREA_BG !== 'undefined') {
      SPECIAL_AREA_BG[STORY_ARENA_MAP] = 'assets/area/1920x1080/說話之島地監2樓.jpg';
      SPECIAL_AREA_BG['seals_1f'] = 'assets/area/1920x1080/古代巨人之墓.webp';
      SPECIAL_AREA_BG['seals_2f'] = 'assets/area/1920x1080/精靈墓穴.webp';
      SPECIAL_AREA_BG['seals_3f'] = 'assets/area/1920x1080/底比斯 金字塔內部.webp';
      SPECIAL_AREA_BG['seals_4f'] = 'assets/area/1920x1080/龍之谷地監6樓.webp';
      SPECIAL_AREA_BG['seals_5f'] = 'assets/area/1920x1080/暗影神殿.webp';
      SPECIAL_AREA_BG['seals_6f'] = 'assets/area/1920x1080/席琳神殿.webp';
      SPECIAL_AREA_BG['seals_7f'] = 'assets/area/1920x1080/崩壞的長老會議廳.webp';
    }
    if (typeof ANTHARAS_AREA_NAMES !== 'undefined') {
      ANTHARAS_AREA_NAMES[STORY_ARENA_MAP] = '📜 史詩劇情戰場';
      ANTHARAS_AREA_NAMES['seals_1f'] = '⚖️ 七封印墓園 1F・烈士墓園';
      ANTHARAS_AREA_NAMES['seals_2f'] = '⚖️ 七封印墓園 2F・異端者地下墓穴';
      ANTHARAS_AREA_NAMES['seals_3f'] = '⚖️ 七封印墓園 3F・朝聖者廟宇';
      ANTHARAS_AREA_NAMES['seals_4f'] = '⚖️ 七封印墓園 4F・災星墓園';
      ANTHARAS_AREA_NAMES['seals_5f'] = '⚖️ 七封印墓園 5F・魔導封印陵';
      ANTHARAS_AREA_NAMES['seals_6f'] = '⚖️ 七封印墓園 6F・聖者與罪人迴廊';
      ANTHARAS_AREA_NAMES['seals_7f'] = '⚖️ 七封印墓園 7F・使徒廟宇前廳';
    }
  }
  init();
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  }
})();

// ---------- 四、玩家主線狀態、存檔防呆與特羅斯王子動態身份（方案 A） ----------
function storyEnsureState(p) {
  let target = p || (typeof player !== 'undefined' ? player : null);
  if (!target) return null;
  if (!target.story || typeof target.story !== 'object') {
    target.story = { ch: 0, step: 0, prog: 0, cleared: [], flags: {}, seenIntros: {}, collapsed: false };
  }
  if (!Array.isArray(target.story.cleared)) target.story.cleared = [];
  if (!target.story.flags || typeof target.story.flags !== 'object') target.story.flags = {};
  if (!target.story.seenIntros || typeof target.story.seenIntros !== 'object') target.story.seenIntros = {};
  if (typeof target.story.ch !== 'number' || target.story.ch < 0) target.story.ch = 0;
  if (typeof target.story.step !== 'number' || target.story.step < 0) target.story.step = 0;
  if (typeof target.story.prog !== 'number' || target.story.prog < 0) target.story.prog = 0;
  // 舊版存檔防呆：若步驟索引超出該章節長度則自動修正至尾步
  let playable = STORY_CHAPTERS.filter(c => !c.upcoming);
  if (target.story.ch < playable.length) {
    let ch = playable[target.story.ch];
    if (ch && Array.isArray(ch.steps) && target.story.step >= ch.steps.length) {
      target.story.step = ch.steps.length - 1;
    }
  }
  return target.story;
}

function storyGetCurrent(p) {
  let st = storyEnsureState(p);
  if (!st) return { st: null, ch: null, step: null, allDone: false, needsReport: false };
  let playable = STORY_CHAPTERS.filter(c => !c.upcoming);
  if (st.ch >= playable.length) return { st, ch: null, step: null, allDone: true, needsReport: false };
  let ch = playable[st.ch];
  let step = (ch && ch.steps && ch.steps[st.step]) ? ch.steps[st.step] : null;
  let needsReport = !!(step && step.type === 'kill' && st.prog >= step.need);
  return { st, ch, step, allDone: false, needsReport };
}

// 👑 特羅斯動態稱號與駐點（方案 A：隨章遷徙＋三階段稱號演進）
function storyGetTrosIdentity(p) {
  let { st, ch, allDone } = storyGetCurrent(p);
  let chIdx = st ? st.ch : 0;
  let crowned = !!(st && (st.cleared.includes('ch3_ken_rauhel') || chIdx >= 3));
  let name = crowned ? '亞丁國王・特羅斯' : (chIdx >= 2 ? '特羅斯王子' : '特羅斯');
  let title = crowned ? '光復之君' : (chIdx >= 2 ? '亞丁反抗軍統帥' : '流亡王子');
  let town = allDone ? 'town_aden' : ((ch && ch.trosTown) || 'town_talking');
  let townName = allDone ? '亞丁城鎮' : ((ch && ch.trosTownName) || '說話之島村莊');
  return { name, title, town, townName, crowned, img: STORY_TROS_PORTRAIT, chIdx };
}

function storyGetTrosGreeting(p) {
  let { st, ch, step, allDone, needsReport } = storyGetCurrent(p);
  if (allDone) {
    return '北境通行密令正靜靜躺在王城書案上。昨天夜裡，北方國境要塞的哨兵回報——天際浮現了百五十年前「傲慢之塔」的猩紅倒影。休息片刻吧，英雄，屬於艾爾摩大陸與皇帝巴溫的下一段神話，即將啟程！';
  }
  if (!ch || !step || !ch.greetings) return '願殷海薩的晨光照耀你的道路，夥伴。';
  if (needsReport && ch.greetings.report) return ch.greetings.report;
  if (step.type === 'boss' && ch.greetings['boss_' + step.id]) return ch.greetings['boss_' + step.id];
  if (ch.greetings[step.type]) return ch.greetings[step.type];
  return ch.greetings.talk || '亞丁的命運就繫在我們這一戰上。';
}

// 供 renderTownNPCMap（js/11）呼叫：當玩家身處特羅斯目前駐點村莊時動態掛上【👑 主線特羅斯】NPC
function storyGetTownNpcFor(townId) {
  if (typeof player === 'undefined' || !player || !player.cls) return null;
  let id = storyGetTrosIdentity(player);
  if (!townId || townId !== id.town) return null;
  let posMap = {
    town_talking: { x: 78, y: 66 },
    town_gludin:  { x: 78, y: 79 },
    town_giran:   { x: 52, y: 76 },
    town_silent:  { x: 60, y: 74 },
    town_aden:    { x: 52, y: 48 }
  };
  let pt = posMap[townId] || { x: 50, y: 58 };
  return {
    id: '_story_tros',
    _storyTros: true,
    n: id.name,
    title: `${id.title}・主線`,
    pos: pt,
    animDir: STORY_TROS_ANIM_DIR
  };
}

// ---------- 五、主線稱號永久被動能力加成（掛入 calcStats & 能力視窗被動面板） ----------
function storyApplyPassiveStats(p, d) {
  if (!p || !d || p._allyName || (typeof _recomputingAlly !== 'undefined' && _recomputingAlly)) return;
  if (!p.story || !Array.isArray(p.story.cleared) || !p.story.cleared.length) return;
  p.story.cleared.forEach(cid => {
    let ch = STORY_CHAPTERS.find(c => c.id === cid);
    if (!ch || !ch.passiveBonus) return;
    let b = ch.passiveBonus;
    if (b.mhp) p.mhp = (p.mhp || 0) + b.mhp;
    if (b.mmp) p.mmp = (p.mmp || 0) + b.mmp;
    if (b.ac) d.ac = (d.ac || 0) - b.ac; // AC 越負越硬
    if (b.dr) d.dr = (d.dr || 0) + b.dr;
    if (b.mr) d.mr = (d.mr || 0) + b.mr;
    if (b.extraDmg) d.extraDmg = (d.extraDmg || 0) + b.extraDmg;
    if (b.extraHit) d.extraHit = (d.extraHit || 0) + b.extraHit;
    if (b.magicDmg) d.magicDmg = (d.magicDmg || 0) + b.magicDmg;
  });
}

function storyGetClearedSummary(p) {
  let st = p && p.story;
  if (!st || !Array.isArray(st.cleared) || !st.cleared.length) return [];
  return st.cleared.map(cid => STORY_CHAPTERS.find(c => c.id === cid)).filter(Boolean);
}

// ---------- 六、主線進度推進、章節結算與老玩家跳章 ----------
let _storyTrackerSig = '';

function storyIsCutsceneLocked() {
  return !!(typeof state !== 'undefined' && state && state.storyBattle && state.storyBattle.cutscene);
}

function storyAdvanceStep() {
  let { st, ch } = storyGetCurrent();
  if (!st || !ch) return;
  st.step++;
  st.prog = 0;
  let chCompleted = false;
  if (st.step >= ch.steps.length) {
    chCompleted = true;
    if (!st.cleared.includes(ch.id)) {
      st.cleared.push(ch.id);
      if (ch.unlockFlags) Object.assign(st.flags, ch.unlockFlags);
      let rew = ch.rewards || {};
      if (rew.gold && typeof player !== 'undefined' && player) player.gold = (player.gold || 0) + rew.gold;
      if (Array.isArray(rew.items) && typeof gainItem === 'function') {
        rew.items.forEach(it => { try { gainItem(it.id, it.cnt || 1, true, true); } catch (e) {} });
      }
      let itemText = (rew.items || []).map(it => {
        let n = (typeof DB !== 'undefined' && DB.items && DB.items[it.id]) ? DB.items[it.id].n : it.id;
        return `${n}×${it.cnt || 1}`;
      }).join('、');
      if (typeof logSys === 'function') {
        logSys(`<span class="text-amber-300 font-bold">📜【主線通關・第 ${ch.num} 章：${ch.title}】</span>獲得稱號<b class="text-yellow-300">【${ch.titleName}】</b>（${ch.titleBonusText}）${rew.gold ? `、金幣 ${rew.gold.toLocaleString()}` : ''}${itemText ? `、${itemText}` : ''}！`);
      }
      if (ch.id === 'ch3_ken_rauhel' && typeof logSys === 'function') {
        logSys('<span class="text-yellow-300 font-bold">👑【王權光復】特羅斯王子正式加冕為【亞丁國王・特羅斯】，並已親赴沉默洞穴設立前線行營！</span>');
      }
      if (typeof calcStats === 'function') calcStats();
    }
    st.ch++;
    st.step = 0;
    st.prog = 0;
  }
  _storyTrackerSig = '';
  storyRenderTracker(true);
  // 若目前在村莊內且章節切換導致特羅斯遷徙或稱號晉升，即時重繪城鎮 NPC
  if (chCompleted && typeof mapState !== 'undefined' && mapState.current && mapState.current.startsWith('town_') && typeof renderTownNPCs === 'function') {
    try { renderTownNPCs(mapState.current); } catch (e) {}
  }
  try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
}

function storyFastForwardTo(targetChIdx) {
  let st = storyEnsureState();
  if (!st || typeof player === 'undefined' || !player) return;
  let playable = STORY_CHAPTERS.filter(c => !c.upcoming);
  if (targetChIdx <= st.ch || targetChIdx >= playable.length) return;
  let targetCh = playable[targetChIdx];
  if ((player.lv || 1) < (targetCh.reqLv || 1)) {
    if (typeof logSys === 'function') logSys(`<span class="text-amber-300">需要等級 Lv.${targetCh.reqLv} 才可跳轉至第 ${targetCh.num} 章。</span>`);
    return;
  }
  if (typeof confirm === 'function') {
    if (!confirm(`確定直接跳轉至「第 ${targetCh.num} 章：${targetCh.title}」？\n（前置章節的常駐稱號能力加成會一併為您解鎖，但將略過前置章節的劇情與一次性消耗品獎勵；跳轉後仍可隨時於特羅斯典籍點「重溫劇情」回味！）`)) return;
  }
  for (let i = 0; i < targetChIdx; i++) {
    let prev = playable[i];
    if (!st.cleared.includes(prev.id)) {
      st.cleared.push(prev.id);
      if (prev.unlockFlags) Object.assign(st.flags, prev.unlockFlags);
    }
  }
  st.ch = targetChIdx;
  st.step = 0;
  st.prog = 0;
  if (typeof calcStats === 'function') calcStats();
  let tros = storyGetTrosIdentity(player);
  if (typeof logSys === 'function') {
    logSys(`<span class="text-cyan-300 font-bold">⏩ 已快速跳轉至主線【第 ${targetCh.num} 章：${targetCh.title}】，前置稱號加成已同步套用！請前往【${tros.townName}】晉見${tros.name}。</span>`);
  }
  _storyTrackerSig = '';
  storyRenderTracker(true);
  storyCloseCodex();
  if (typeof closeNpcInteraction === 'function') { try { closeNpcInteraction(); } catch (e) {} }
  if (typeof mapState !== 'undefined' && mapState.current && mapState.current.startsWith('town_') && typeof renderTownNPCs === 'function') {
    try { renderTownNPCs(mapState.current); } catch (e) {}
  }
  try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
}

// ---------- 七、獨立劇情 BOSS 戰場控制（唯一入口＋戰場實景凍結演出 Cutscene Lock） ----------
function storySpawnMob(idx) {
  if (typeof state === 'undefined' || !state || !state.storyBattle) {
    if (typeof mapState !== 'undefined' && mapState.mobs) mapState.mobs[idx] = null;
    return;
  }
  let sb = state.storyBattle;
  if (idx >= sb.bossIds.length || sb.spawned[idx]) {
    mapState.mobs[idx] = null;
    return;
  }
  sb.spawned[idx] = true;
  let mid = sb.bossIds[idx];
  let mb = DB.mobs[mid];
  if (!mb) { mapState.mobs[idx] = null; return; }
  let inst = Object.assign({}, mb, {
    curHp: mb.hp,
    mhp: mb.hp,
    uid: (typeof uid === 'function') ? uid() : ('sb_' + Date.now() + '_' + idx),
    _born: (typeof _mobBornSeq !== 'undefined' ? ++_mobBornSeq : idx + 1),
    _bornMs: Date.now(),
    _magCd: {},
    justHit: false,
    _storyBoss: true,
    _storyMobId: mid,
    _dualBossPos: (sb.bossIds.length === 2) ? (idx === 0 ? { left: 32, top: 33 } : { left: 68, top: 33 }) : null,
    st: (typeof newMobStatus === 'function') ? newMobStatus() : {}
  });
  mapState.mobs[idx] = inst;
  if (mb.hard && typeof initHardSkin === 'function') initHardSkin(inst);
  if (typeof renderMobs === 'function') renderMobs();
}

// 唯一入口：由特羅斯互動視窗呼叫進入劇情戰場
function storyLaunchBossFromTros() {
  if (storyIsCutsceneLocked()) return;
  let { st, ch, step, allDone } = storyGetCurrent();
  if (!st || allDone || !ch || !step || step.type !== 'boss') return;
  if ((player.lv || 1) < (ch.reqLv || 1)) {
    if (typeof logSys === 'function') logSys(`<span class="text-amber-300">📜 第 ${ch.num} 章建議等級 Lv.${ch.reqLv}（目前 Lv.${player.lv || 1}），請先練功提升實力！</span>`);
    return;
  }
  storyEnterBossBattle(ch, step);
}

function storyEnterBossBattle(ch, step) {
  if (typeof player === 'undefined' || !player || player.dead) return;
  if (typeof state === 'undefined' || !state) return;
  if (state.riftRun || state.antharas || (typeof siegeActive === 'function' && siegeActive())) {
    if (typeof logSys === 'function') logSys('<span class="text-amber-300">請先結束目前的副本／攻城／時空裂痕，再由特羅斯開啟劇情戰場。</span>');
    return;
  }
  if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(STORY_ARENA_MAP)) return;

  let st = storyEnsureState();
  let prevMap = (typeof mapState !== 'undefined' && mapState.current) ? mapState.current : (ch.returnTown || 'town_talking');
  if (prevMap === STORY_ARENA_MAP) prevMap = ch.returnTown || 'town_talking';
  if (typeof SPECIAL_AREA_BG !== 'undefined' && step.bg) {
    SPECIAL_AREA_BG[STORY_ARENA_MAP] = step.bg;
  }
  if (typeof ANTHARAS_AREA_NAMES !== 'undefined') {
    ANTHARAS_AREA_NAMES[STORY_ARENA_MAP] = `📜 第${ch.num}章・${step.title}`;
  }
  DB.maps[STORY_ARENA_MAP] = step.bosses.slice();
  if (typeof saveSiegeBossHp === 'function') { try { saveSiegeBossHp(); } catch (e) {} }
  if (typeof closeNpcInteraction === 'function') { try { closeNpcInteraction(); } catch (e) {} }
  if (typeof closeWarehouseWindow === 'function') { try { closeWarehouseWindow(); } catch (e) {} }
  if (typeof _vfxClearAll === 'function') { try { _vfxClearAll(); } catch (e) {} }

  let hasIntro = Array.isArray(step.arenaIntroDialog) && step.arenaIntroDialog.length > 0;
  let useCutscene = !!(hasIntro && !state.ff && typeof document !== 'undefined' && document.body);

  state.storyBattle = {
    chId: ch.id,
    stepId: step.id,
    bossIds: step.bosses.slice(),
    spawned: {},
    phase2Done: false,
    won: false,
    cutscene: useCutscene, // 🎬 進場立即凍結雙方，直到對峙對話播畢！
    returnMap: ch.returnTown || prevMap,
    stepRef: step,
    chRef: ch
  };

  player.hp = player.mhp || player.hp;
  player.mp = player.mmp || player.mp;
  mapState.current = STORY_ARENA_MAP;
  mapState.mobs = [null, null, null, null, null];
  mapState.spawnAt = [null, null, null, null, null];
  mapState.forceBoss = false;
  mapState.targetIdx = -1;
  mapState.suppressSiegeBoss = true;
  state._kbRespawnAt = null;
  state._kbVictory = false;
  if (typeof auditReset === 'function') { try { auditReset(); } catch (e) {} }

  if (!state.ff && typeof document !== 'undefined') {
    if (document.body) document.body.classList.remove('mob-in-town');
    let bv = document.getElementById('battle-view');
    let tv = document.getElementById('town-view');
    let lp = document.getElementById('combat-log-panel');
    if (bv) bv.classList.remove('hidden');
    if (lp) lp.classList.remove('hidden');
    if (tv) {
      tv.classList.add('hidden');
      tv.classList.remove('flex');
      if (tv.parentElement) tv.parentElement.classList.remove('flex-1', 'overflow-hidden');
    }
    if (typeof applyAreaBackground === 'function') { try { applyAreaBackground(); } catch (e) {} }
  }
  for (let i = 0; i < step.bosses.length; i++) storySpawnMob(i);
  if (typeof renderMobs === 'function') { try { renderMobs(); } catch (e) {} }
  if (typeof mobSetBattleSub === 'function') { try { mobSetBattleSub('combat'); } catch (e) {} }
  if (typeof mobSetNav === 'function') { try { mobSetNav('battle'); } catch (e) {} }
  if (typeof document !== 'undefined') {
    let bv = document.getElementById('battle-view');
    if (bv) {
      let badge = document.getElementById('story-arena-badge');
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'story-arena-badge';
        badge.className = 'story-arena-badge';
        bv.appendChild(badge);
      }
      badge.textContent = `📜 第 ${ch.num} 章・${step.title}`;
    }
  }
  _storyTrackerSig = '';
  storyRenderTracker(true);
  if (typeof updateUI === 'function') { try { updateUI(); } catch (e) {} }

  let startBattleNow = () => {
    if (state.storyBattle) state.storyBattle.cutscene = false;
    if (st && st.seenIntros) {
      st.seenIntros[step.id] = true; // 選項 1A：看完首次對峙後，未來若戰敗重戰將開放「⏭ 略過」
    }
    (mapState.mobs || []).forEach(m => {
      if (m && m._storyBoss && typeof vfxBossEntrance === 'function') {
        try { vfxBossEntrance(m); } catch (e) {}
      }
    });
    if (typeof logSys === 'function') {
      logSys(`<span class="text-amber-300 font-bold">⚔️【主線劇情戰開始】${step.title}（戰敗不損經驗、不掉裝備，請全力迎戰！）</span>`);
    }
    _storyTrackerSig = '';
    storyRenderTracker(true);
  };

  if (useCutscene) {
    let canSkip = !!(st && st.seenIntros && st.seenIntros[step.id]);
    storyOpenDialog(step.arenaIntroDialog, startBattleNow, {
      theater: true,
      canSkip: canSkip,
      cutsceneLock: true,
      endLabel: '⚔️ 決戰開始！'
    });
  } else {
    startBattleNow();
  }
}

function storySyncArenaBadge() {
  if (typeof document === 'undefined') return;
  let curMap = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : '';
  let sb = (typeof state !== 'undefined' && state) ? state.storyBattle : null;
  let badge = document.getElementById('story-arena-badge');
  if (!sb || curMap !== STORY_ARENA_MAP) {
    if (badge) badge.remove();
    return;
  }
  let bv = document.getElementById('battle-view');
  if (!bv) return;
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'story-arena-badge';
    badge.className = 'story-arena-badge';
    bv.appendChild(badge);
  }
  let ch = (typeof STORY_CHAPTERS !== 'undefined') ? STORY_CHAPTERS[sb.chIdx] : null;
  let step = sb.stepRef;
  if (ch && step) badge.textContent = `📜 第 ${ch.num} 章・${step.title}`;
}

function storyOnLeaveArena(targetMap) {
  if (typeof document !== 'undefined') {
    let badge = document.getElementById('story-arena-badge');
    if (badge && targetMap !== STORY_ARENA_MAP) badge.remove();
  }
  if (typeof state !== 'undefined' && state && state.storyBattle && targetMap !== STORY_ARENA_MAP) {
    state.storyBattle = null;
    _storyTrackerSig = '';
    storyRenderTracker(true);
  }
}

function storyRetreatFromArena() {
  if (storyIsCutsceneLocked()) return; // 過場凍結期間不可撤退
  if (typeof state === 'undefined' || !state || !state.storyBattle) return;
  let sb = state.storyBattle;
  let retMap = sb.returnMap || 'town_talking';
  let step = sb.stepRef;
  let st = storyEnsureState();
  if (st && st.seenIntros && step) st.seenIntros[step.id] = true;
  state.storyBattle = null;
  storySyncArenaBadge();
  if (typeof logSys === 'function') {
    logSys('<span class="text-amber-300 font-bold">🏳️【主線劇情戰撤退】你已安全撤回村莊（0 經驗損失、不掉裝備），整頓完畢可隨時再找特羅斯開啟傳送！</span>');
  }
  if (typeof setMapSelectors === 'function') setMapSelectors(retMap);
  if (typeof changeMap === 'function') changeMap(true);
  _storyTrackerSig = '';
  storyRenderTracker(true);
  if (step && Array.isArray(step.defeatDialog) && step.defeatDialog.length) {
    storyOpenDialog(step.defeatDialog, null, { canSkip: true, endLabel: '了解，整頓後再戰' });
  }
}

function storyResetSession() {
  if (typeof state !== 'undefined' && state) state.storyBattle = null;
  _storyTrackerSig = '';
  _storyDialogQueue = [];
  _storyDialogIdx = 0;
  _storyDialogOnDone = null;
  _storyDialogOpts = {};
  if (typeof document !== 'undefined') {
    ['story-dialog-modal', 'story-codex-modal', 'story-phase-banner', 'story-arena-badge'].forEach(id => {
      let el = document.getElementById(id);
      if (el) el.remove();
    });
  }
}

// 二階段演出（激戰中不凍結，改以震撼橫幅＋畫面震動＋召喚／狂暴呈現）
function storyOnCombatTick() {
  if (typeof state === 'undefined' || !state || !state.storyBattle) return;
  if (state.storyBattle.cutscene || state.storyBattle.won) return;
  if (typeof mapState === 'undefined' || mapState.current !== STORY_ARENA_MAP) return;
  let sb = state.storyBattle;
  // ⚖️ 方案 C 雙王「光闇天秤」雙分支二階段：任一王倒下即觸發倖存者專屬狂暴！
  let dbCfg = sb.stepRef && sb.stepRef.dualBalance;
  if (dbCfg && !sb.phase2Done) {
    let allB = (mapState.mobs || []).filter(m => m && m._storyBoss && m.boss);
    let aliveB = allB.filter(m => !m._dead && m.curHp > 0);
    let deadB = allB.filter(m => m._dead || m.curHp <= 0);
    if (deadB.length >= 1 && aliveB.length === 1) {
      let survivor = aliveB[0];
      let branch = (survivor.n && survivor.n.includes('安娜金')) ? dbCfg.onLilithDown : dbCfg.onAnakimDown;
      if (branch) {
        sb.phase2Done = true;
        // ⚖️ v4.64 吸收雙生之力：各項能力全面強化 +50% ＆ 進入瘋狂施放技能狀態！
        survivor.db = Math.round((survivor.db || 0) * 1.5);
        if (Array.isArray(survivor.dmg)) survivor.dmg = [Math.round(survivor.dmg[0] * 1.5), Math.round(survivor.dmg[1] * 1.5)];
        survivor.hit = Math.round((survivor.hit || 0) * 1.5);
        survivor.dr = Math.round((survivor.dr || 0) * 1.5);
        survivor.mr = Math.round((survivor.mr || 0) * 1.5);
        survivor.ac = Math.round((survivor.ac || 0) * 1.5);
        survivor.atkSpd = Math.max(0.32, (survivor.atkSpd || 1) / 1.5);
        if (survivor.mag) {
          survivor.mag = Object.assign({}, survivor.mag, {
            db: Math.round((survivor.mag.db || 0) * 1.5),
            cd: Math.max(18, Math.round((survivor.mag.cd || 60) * 0.35)),
            chance: Math.min(0.95, Math.max(0.85, (survivor.mag.chance || 0.45) + 0.45))
          });
        }
        if (survivor.mag2) {
          survivor.mag2 = Object.assign({}, survivor.mag2, {
            db: Math.round((survivor.mag2.db || 0) * 1.5),
            cd: Math.max(24, Math.round((survivor.mag2.cd || 90) * 0.35)),
            chance: Math.min(0.95, Math.max(0.85, (survivor.mag2.chance || 0.40) + 0.45))
          });
        }
        survivor._magCd = {};
        if (typeof logCombat === 'function') {
          logCombat(`<span class="text-rose-400 font-bold">${branch.bannerTitle}</span>`, 'enemy');
          logCombat(`<span class="text-amber-200">${branch.bannerSub}（吸收力量：全能力 +50%・瘋狂施放技能！）</span>`, 'enemy');
        }
        if (!state.ff) {
          try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {}
          storyShowPhaseBanner(branch.bannerTitle, branch.bannerSub);
        }
        return;
      }
    }
  }
  let p2 = sb.stepRef && sb.stepRef.phase2;
  if (!p2 || sb.phase2Done) return;
  let mainBoss = (mapState.mobs || []).find(m => m && m._storyBoss && !m._dead && m.boss);
  if (!mainBoss || !mainBoss.mhp) return;
  if ((mainBoss.curHp / mainBoss.mhp) * 100 <= p2.hpPct) {
    sb.phase2Done = true;
    if (p2.buffBoss) {
      if (p2.buffBoss.atkSpdMult) mainBoss.atkSpd = Math.max(0.35, (mainBoss.atkSpd || 1) * p2.buffBoss.atkSpdMult);
      if (p2.buffBoss.dbAdd) mainBoss.db = (mainBoss.db || 0) + p2.buffBoss.dbAdd;
    }
    if (p2.summon && DB.mobs[p2.summon]) {
      let sm = DB.mobs[p2.summon];
      let freeIdx = mapState.mobs.findIndex(x => !x || x._dead);
      if (freeIdx === -1) freeIdx = mapState.mobs.length;
      mapState.mobs[freeIdx] = Object.assign({}, sm, {
        curHp: sm.hp, mhp: sm.hp,
        uid: (typeof uid === 'function') ? uid() : ('sb_add_' + Date.now()),
        _born: (typeof _mobBornSeq !== 'undefined' ? ++_mobBornSeq : 99),
        _bornMs: Date.now(), _magCd: {}, justHit: false,
        st: (typeof newMobStatus === 'function') ? newMobStatus() : {}
      });
      if (typeof renderMobs === 'function') renderMobs();
    }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="text-rose-400 font-bold">${p2.bannerTitle}</span>`, 'enemy');
      logCombat(`<span class="text-amber-200">${p2.bannerSub}</span>`, 'enemy');
    }
    if (!state.ff) {
      try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {}
      storyShowPhaseBanner(p2.bannerTitle, p2.bannerSub);
    }
  }
}

function storyShowPhaseBanner(title, sub) {
  try {
    if (typeof document === 'undefined' || !document.body) return;
    let old = document.getElementById('story-phase-banner');
    if (old) old.remove();
    let el = document.createElement('div');
    el.id = 'story-phase-banner';
    el.className = 'story-phase-banner';
    el.innerHTML = `<div class="story-phase-title">${title}</div><div class="story-phase-sub">${sub || ''}</div>`;
    document.body.appendChild(el);
    setTimeout(() => { if (el) el.style.opacity = '0'; }, 3600);
    setTimeout(() => { if (el && el.parentNode) el.remove(); }, 4300);
  } catch (e) {}
}

function storyOnMobKilled(mob) {
  if (!mob || typeof player === 'undefined' || !player) return;

  // 1) 劇情 BOSS 戰場勝利判定（凍結演出頭目臨終遺言 → 回村由特羅斯凱旋頒獎）
  if (typeof state !== 'undefined' && state && state.storyBattle && typeof mapState !== 'undefined' && mapState.current === STORY_ARENA_MAP) {
    let sb = state.storyBattle;
    if (sb.won) return;
    let remainBoss = (mapState.mobs || []).some(m => m && m._storyBoss && !m._dead && m.curHp > 0 && m.uid !== mob.uid);
    if (!remainBoss) {
      sb.won = true;
      sb.cutscene = true; // 🎬 擊殺瞬間立即凍結，避免殘餘隨從攻擊並演完頭目臨終遺言
      let step = sb.stepRef;
      let retMap = sb.returnMap || 'town_talking';
      (mapState.mobs || []).forEach(m => {
        if (m && !m._dead && m.uid !== mob.uid) { m._dead = true; m.curHp = 0; }
      });
      let _returnAndCelebrate = () => {
        state.storyBattle = null;
        try {
          if (typeof setMapSelectors === 'function') setMapSelectors(retMap);
          if (typeof changeMap === 'function') changeMap(true);
        } catch (e) {}
        if (step && Array.isArray(step.outroDialog) && step.outroDialog.length) {
          storyOpenDialog(step.outroDialog, () => storyAdvanceStep(), { canSkip: true, endLabel: '🏆 收下榮耀並繼續' });
        } else {
          storyAdvanceStep();
        }
      };
      let _playDeathWords = () => {
        if (step && Array.isArray(step.deathDialog) && step.deathDialog.length && !state.ff && typeof document !== 'undefined' && document.body) {
          storyOpenDialog(step.deathDialog, _returnAndCelebrate, {
            theater: true,
            canSkip: true,
            cutsceneLock: true,
            endLabel: '👑 返回向特羅斯凱旋回報'
          });
        } else {
          _returnAndCelebrate();
        }
      };
      if (state.ff || typeof document === 'undefined' || !document.body) _playDeathWords();
      else setTimeout(_playDeathWords, 420);
    }
    return;
  }

  // 2) 一般掛機擊殺進度推進（選項 4B：達標後提示回村向特羅斯回報，不自動跳過對話！）
  let { st, ch, step } = storyGetCurrent();
  if (!st || !ch || !step || step.type !== 'kill') return;
  let curMap = (typeof mapState !== 'undefined' && mapState.current) ? mapState.current : '';
  if (Array.isArray(step.maps) && step.maps.length && !step.maps.includes(curMap)) return;
  if (st.prog < step.need) {
    st.prog++;
    if (st.prog >= step.need) {
      let tros = storyGetTrosIdentity(player);
      if (typeof logSys === 'function') {
        logSys(`<span class="text-emerald-300 font-bold">👑【戰果達成】「${step.title}」已完成（${step.need}/${step.need}）！請返回【${tros.townName}】向 ${tros.name} 回報戰況！</span>`);
      }
      _storyTrackerSig = '';
      storyRenderTracker(true);
      try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
    } else {
      storyRenderTracker(false);
      if (st.prog % 5 === 0) { try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} }
    }
  }
}

function storyOnPlayerDeath() {
  if (typeof state === 'undefined' || !state || !state.storyBattle) return false;
  if (typeof mapState === 'undefined' || mapState.current !== STORY_ARENA_MAP) return false;
  let sb = state.storyBattle;
  let retMap = sb.returnMap || 'town_talking';
  let step = sb.stepRef;
  let st = storyEnsureState();
  if (st && st.seenIntros && step) st.seenIntros[step.id] = true; // 戰敗後開放重試略過
  state.storyBattle = null;
  if (typeof logSys === 'function') {
    logSys('<span class="text-amber-300 font-bold">📜【主線劇情戰安全撤退】王室歸還錨點將你拉回村莊（0 經驗損失、不掉裝備），整頓後可隨時再找特羅斯挑戰！</span>');
  }
  player.dead = false;
  player.statuses = { stun: 0, freeze: 0, stone: 0, poison: 0, poisonDmg: 0, poisonTick: 0, burn: 0, burnDmg: 0, burnTick: 0, scald: 0, scaldDmg: 0, scaldTick: 0, bleed: 0, bleedDmg: 0, bleedTick: 0, sleep: 0, silence: 0, paralyze: 0, magicseal: 0, armorBreak: 0, slowAtk: 0, cleave: 0, evilAura: 0 };
  try {
    let rev = document.getElementById('btn-revive'); if (rev) rev.classList.add('hidden');
    let revIp = document.getElementById('btn-revive-inplace'); if (revIp) revIp.classList.add('hidden');
  } catch (e) {}
  if (typeof setMapSelectors === 'function') setMapSelectors(retMap);
  if (typeof calcStats === 'function') calcStats();
  if (typeof changeMap === 'function') changeMap(true);
  _storyTrackerSig = '';
  storyRenderTracker(true);
  try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
  if (step && Array.isArray(step.defeatDialog) && step.defeatDialog.length) {
    storyOpenDialog(step.defeatDialog, null, { canSkip: true, endLabel: '了解，整頓後再戰' });
  }
  return true;
}

// ---------- 八、特羅斯王子專屬 NPC 互動視窗（唯一 BOSS 傳送入口＋編年史＋重溫劇情） ----------
let _storyTrosTab = 'quest';

function storyVisitTros() {
  if (storyIsCutsceneLocked()) return;
  if (typeof player === 'undefined' || !player || !player.cls) return;
  let tros = storyGetTrosIdentity(player);
  let curMap = (typeof mapState !== 'undefined' && mapState.current) ? mapState.current : '';
  if (curMap === STORY_ARENA_MAP && state.storyBattle) {
    storyRetreatFromArena();
    return;
  }
  if (curMap !== tros.town) {
    if (typeof setMapSelectors === 'function') setMapSelectors(tros.town);
    if (typeof changeMap === 'function') changeMap(false);
    if (typeof mapState !== 'undefined' && mapState.current !== tros.town) return;
  }
  if (typeof mobSetNav === 'function') { try { mobSetNav('battle'); } catch (e) {} }
  storyOpenTrosPanel('quest');
}

function storyOpenTrosPanel(tabName) {
  if (storyIsCutsceneLocked()) return;
  if (typeof document === 'undefined' || typeof player === 'undefined' || !player) return;
  _storyTrosTab = tabName || 'quest';
  let tros = storyGetTrosIdentity(player);
  let cont = document.getElementById('town-interaction-container');
  let nameEl = document.getElementById('interaction-npc-name');
  let titleEl = document.getElementById('interaction-npc-title');
  let bodyEl = document.getElementById('interaction-content');
  if (!cont || !bodyEl) {
    // 備援：若找不到村莊互動視窗則開啟獨立典籍
    storyOpenCodex();
    return;
  }
  if (typeof _activePanel !== 'undefined') _activePanel = null;
  cont.classList.remove('hidden');
  cont.classList.add('flex');
  if (nameEl) nameEl.innerText = `👑 ${tros.name}`;
  if (titleEl) titleEl.innerText = `[${tros.title}・主線劇情]`;
  _storyRenderTrosContent(bodyEl);
}

function storySwitchTrosTab(tab) {
  _storyTrosTab = tab || 'quest';
  let bodyEl = document.getElementById('interaction-content');
  if (bodyEl) _storyRenderTrosContent(bodyEl);
}

function storyTriggerTrosDialog() {
  let { st, ch, step, allDone, needsReport } = storyGetCurrent();
  if (!st || allDone || !ch || !step) return;
  if ((player.lv || 1) < (ch.reqLv || 1)) {
    if (typeof logSys === 'function') logSys(`<span class="text-amber-300">📜 第 ${ch.num} 章【${ch.title}】建議等級 Lv.${ch.reqLv}（目前 Lv.${player.lv || 1}），請先練功提升等級！</span>`);
    return;
  }
  if (step.type === 'talk') {
    if (typeof closeNpcInteraction === 'function') { try { closeNpcInteraction(); } catch (e) {} }
    storyOpenDialog(step.dialog, () => storyAdvanceStep(), { canSkip: true, endLabel: '⚔️ 接受使命' });
  } else if (needsReport) {
    if (typeof closeNpcInteraction === 'function') { try { closeNpcInteraction(); } catch (e) {} }
    let dlg = Array.isArray(step.reportDialog) && step.reportDialog.length ? step.reportDialog : null;
    if (dlg) storyOpenDialog(dlg, () => storyAdvanceStep(), { canSkip: true, endLabel: '✨ 領命前進' });
    else storyAdvanceStep();
  }
}

function storyGoHuntingFromTros() {
  let { ch, step } = storyGetCurrent();
  if (!ch || !step || step.type !== 'kill' || !step.goMap) return;
  if (typeof closeNpcInteraction === 'function') { try { closeNpcInteraction(); } catch (e) {} }
  if (typeof setMapSelectors === 'function') setMapSelectors(step.goMap);
  if (typeof changeMap === 'function') changeMap(false);
  if (typeof mobSetNav === 'function') { try { mobSetNav('battle'); } catch (e) {} }
  _storyTrackerSig = '';
  storyRenderTracker(true);
}

function _storyRenderTrosContent(container) {
  let { st, ch, step, allDone, needsReport } = storyGetCurrent();
  if (!st) return;
  let tros = storyGetTrosIdentity(player);
  let lv = player.lv || 1;
  let greeting = storyGetTrosGreeting(player);

  let heroHtml = `
    <div class="story-tros-hero">
      <div class="story-tros-avatar">
        <img src="${tros.img}" alt="${tros.name}" onerror="this.style.display='none'">
      </div>
      <div class="story-tros-intro">
        <div class="story-tros-name-row">
          <span class="story-tros-name">${tros.name}</span>
          <span class="story-tros-role">${tros.title}</span>
          <span class="story-tros-loc">📍 ${tros.townName}</span>
        </div>
        <div class="story-tros-quote">「${greeting}」</div>
      </div>
    </div>
    <div class="story-tros-tabs">
      <button type="button" class="story-tros-tab${_storyTrosTab === 'quest' ? ' is-active' : ''}" onclick="storySwitchTrosTab('quest')">👑 當前主線與戰場入口</button>
      <button type="button" class="story-tros-tab${_storyTrosTab === 'codex' ? ' is-active' : ''}" onclick="storySwitchTrosTab('codex')">📖 亞丁編年史（8 章・回顧）</button>
    </div>
  `;

  if (_storyTrosTab === 'codex') {
    container.innerHTML = `<div class="story-tros-wrap">${heroHtml}${_storyBuildCodexBodyHtml(true)}</div>`;
    return;
  }

  let questBody = '';
  if (allDone) {
    questBody = `
      <div class="story-tros-card is-done">
        <div class="story-tros-card-head">
          <span class="story-ch-badge is-done">🏆 天堂1 篇全制霸</span>
          <span class="story-tros-card-title">第 1～4 章《亞丁王權篇》已全數通關！</span>
        </div>
        <div class="story-tros-card-desc">
          您已獲得【北境通行密令】與全部 4 項永久稱號能力加成！<br>
          下一篇章 <b>第 5 章《北征艾爾摩大陸・七封印遺跡》</b> 與 <b>第 6 章《傲慢之巔・巴溫＆銘文改造》</b> 即將開放，敬請期待！
        </div>
        <div class="story-tros-actions">
          <button type="button" class="story-card-act-btn" onclick="storySwitchTrosTab('codex')">📖 開啟編年史・重溫各章史詩劇情</button>
        </div>
      </div>
    `;
  } else {
    let lvLocked = lv < (ch.reqLv || 1);
    let stepsList = ch.steps.map((s, si) => {
      let done = si < st.step;
      let active = si === st.step;
      let extra = (active && s.type === 'kill') ? ` (${Math.min(st.prog, s.need)}/${s.need}${needsReport ? '・可回報' : ''})` : '';
      return `<div class="story-step-item ${done ? 'is-done' : (active ? 'is-active' : '')}">${done ? '✓' : (active ? '▸' : '○')} ${s.title}${extra}</div>`;
    }).join('');

    let actionBlock = '';
    if (lvLocked) {
      actionBlock = `<div class="story-tros-lockbox">🔒 本章建議等級 <b>Lv.${ch.reqLv}</b>（目前 Lv.${lv}），請先外出練功提升等級後再來找我推進！</div>`;
    } else if (step.type === 'talk') {
      actionBlock = `<button type="button" class="story-tros-primary is-pulse" onclick="storyTriggerTrosDialog()">💬 與${tros.name}展開主線劇情對話</button>`;
    } else if (needsReport) {
      actionBlock = `<button type="button" class="story-tros-primary is-report is-pulse" onclick="storyTriggerTrosDialog()">📜 向${tros.name}回報戰果（推進後續劇情）</button>`;
    } else if (step.type === 'kill') {
      let pct = Math.min(100, Math.round((st.prog / Math.max(1, step.need)) * 100));
      actionBlock = `
        <div class="story-tros-progbar"><div class="story-tros-progfill" style="width:${pct}%"></div><span>狩獵進度：${st.prog} / ${step.need}（完成後須回村向${tros.name}回報）</span></div>
        <button type="button" class="story-tros-primary" onclick="storyGoHuntingFromTros()">🧭 一鍵前往指定狩獵區域</button>
      `;
    } else if (step.type === 'boss') {
      let bossCards = (step.bosses || []).map(bid => {
        let bd = DB.mobs[bid] || STORY_BOSS_DEFS[bid];
        if (!bd) return '';
        return `<div class="story-boss-chip"><img src="${bd.img}" alt="${bd.n}"><div><b>${bd.n}</b><span>Lv.${bd.lv} ・ HP ${(bd.hp || 0).toLocaleString()}</span></div></div>`;
      }).join('');
      let seen = !!(st.seenIntros && st.seenIntros[step.id]);
      actionBlock = `
        <div class="story-boss-portal-box">
          <div class="story-portal-head">⚔️ 唯一劇情戰場傳送入口</div>
          <div class="story-boss-chip-row">${bossCards}</div>
          <div class="story-portal-desc">${step.briefDesc || ''}</div>
          ${step.warnText ? `<div class="story-portal-warn">⚠️ ${step.warnText}</div>` : ''}
          <div class="story-portal-safe">🛡️ 劇情戰安全保護：滿血滿魔開戰・戰敗 0 經驗損失・不掉裝備・隨時可重試${seen ? '（重戰已開放對話略過）' : '（首戰將完整播放戰場實景對峙演出）'}</div>
          <button type="button" class="story-tros-primary is-boss is-pulse" onclick="storyLaunchBossFromTros()">⚔️ 由${tros.name}開啟劇情戰場傳送門</button>
        </div>
      `;
    }

    questBody = `
      <div class="story-tros-card">
        <div class="story-tros-card-head">
          <span class="story-ch-badge">第 ${ch.num} 章</span>
          <span class="story-tros-card-title">${ch.title}</span>
          <span class="story-tros-lv">${ch.era} ・ ${ch.lvRange}</span>
        </div>
        <div class="story-tros-card-desc">${ch.summary}</div>
        <div class="story-step-list">${stepsList}</div>
        <div class="story-card-reward">🏅 通關獎勵：稱號【${ch.titleName}】(${ch.titleBonusText}) ・ 💰 ${(ch.rewards && ch.rewards.gold || 0).toLocaleString()}</div>
        <div class="story-tros-actions">${actionBlock}</div>
      </div>
    `;
  }

  container.innerHTML = `<div class="story-tros-wrap">${heroHtml}${questBody}</div>`;
}

// ---------- 九、頂部迷你主線追蹤條（唯一入口原則：對話／回報／BOSS 皆導向晉見特羅斯） ----------
function _storyEnsureTrackerHost() {
  if (typeof document === 'undefined') return null;
  let bar = document.getElementById('story-tracker-bar');
  if (bar) return bar;
  let colCenter = document.getElementById('col-center');
  let mapPanel = document.getElementById('map-view-panel');
  if (colCenter && mapPanel && mapPanel.parentElement === colCenter) {
    bar = document.createElement('div');
    bar.id = 'story-tracker-bar';
    bar.className = 'story-tracker-bar';
    colCenter.insertBefore(bar, mapPanel);
    return bar;
  }
  let bv = document.getElementById('battle-view');
  let parent = bv ? bv.parentElement : null;
  if (!parent) return null;
  bar = document.createElement('div');
  bar.id = 'story-tracker-bar';
  bar.className = 'story-tracker-bar';
  parent.insertBefore(bar, bv);
  return bar;
}

function storyToggleCollapse() {
  if (storyIsCutsceneLocked()) return;
  let st = storyEnsureState();
  if (!st) return;
  st.collapsed = !st.collapsed;
  _storyTrackerSig = '';
  storyRenderTracker(true);
}

function storyHandlePrimaryAction() {
  if (storyIsCutsceneLocked()) return;
  let { st, ch, step, allDone, needsReport } = storyGetCurrent();
  if (!st || allDone || !ch || !step) {
    storyVisitTros();
    return;
  }
  if ((player.lv || 1) < (ch.reqLv || 1)) {
    if (typeof logSys === 'function') {
      logSys(`<span class="text-amber-300">📜 第 ${ch.num} 章【${ch.title}】建議等級 Lv.${ch.reqLv}（目前 Lv.${player.lv || 1}），請先練功提升等級！</span>`);
    }
    storyOpenCodex();
    return;
  }
  if (step.type === 'talk' || needsReport || step.type === 'boss') {
    // 👑 唯一入口規則：對話、回報戰果與開啟 BOSS 戰場皆導向晉見特羅斯王子！
    storyVisitTros();
  } else if (step.type === 'kill') {
    if (step.goMap) {
      if (typeof state !== 'undefined' && state && state.storyBattle) state.storyBattle = null;
      if (typeof setMapSelectors === 'function') setMapSelectors(step.goMap);
      if (typeof changeMap === 'function') changeMap(false);
      if (typeof mobSetNav === 'function') { try { mobSetNav('battle'); } catch (e) {} }
      _storyTrackerSig = '';
      storyRenderTracker(true);
    }
  }
}

function storyRenderTracker(force) {
  storySyncArenaBadge();
  if (typeof player === 'undefined' || !player || !player.cls) return;
  let bar = _storyEnsureTrackerHost();
  if (!bar) return;
  let { st, ch, step, allDone, needsReport } = storyGetCurrent();
  if (!st) return;
  let curMap = (typeof mapState !== 'undefined' && mapState.current) ? mapState.current : '';
  let inBoss = !!(typeof state !== 'undefined' && state && state.storyBattle && curMap === STORY_ARENA_MAP);
  let locked = storyIsCutsceneLocked();
  let lv = player.lv || 1;
  let sig = [st.ch, st.step, st.prog, st.collapsed ? 1 : 0, curMap, inBoss ? 1 : 0, locked ? 1 : 0, lv, allDone ? 1 : 0, needsReport ? 1 : 0].join('|');
  if (!force && sig === _storyTrackerSig) return;
  _storyTrackerSig = sig;

  if (st.collapsed) {
    let miniLabel = allDone ? '📜 主線：Ch.1~4 已制霸' : `📜 Ch.${ch.num} ${step ? step.title : ch.title}`;
    bar.classList.add('is-collapsed');
    bar.innerHTML = `
      <button type="button" class="story-mini-pill" onclick="storyToggleCollapse()">${miniLabel} ▾</button>
      <button type="button" class="story-btn-codex" onclick="storyOpenCodex()" title="開啟主線史詩典籍">典籍</button>
    `;
    return;
  }
  bar.classList.remove('is-collapsed');

  let tros = storyGetTrosIdentity(player);
  if (allDone) {
    bar.innerHTML = `
      <div class="story-tr-left" onclick="storyOpenCodex()" title="點擊查看完整 8 章史詩進度與重溫劇情">
        <span class="story-ch-badge is-done">📜 史詩</span>
        <span class="story-tr-text"><b>第 1～4 章全破</b> <em>${tros.name}駐守【${tros.townName}】</em></span>
      </div>
      <div class="story-tr-actions">
        <button type="button" class="story-btn-act" onclick="storyVisitTros()">👑 晉見國王</button>
        <button type="button" class="story-btn-codex" onclick="storyOpenCodex()">📖<span class="story-codex-lbl"> 典籍</span></button>
        <button type="button" class="story-btn-fold" onclick="storyToggleCollapse()" title="收合主線列">▴</button>
      </div>
    `;
    return;
  }

  let lvLocked = lv < (ch.reqLv || 1);
  let progTxt = '';
  let btnHtml = '';
  if (locked) {
    progTxt = `<span class="story-prog-pill is-boss">劇情演出中</span>`;
    btnHtml = `<button type="button" class="story-btn-act is-muted" disabled>🎬 對峙中</button>`;
  } else if (lvLocked) {
    progTxt = `<span class="story-prog-pill is-lock">需 Lv.${ch.reqLv}</span>`;
    btnHtml = `<button type="button" class="story-btn-act is-muted" onclick="storyOpenCodex()">🔒 Lv.${ch.reqLv}</button>`;
  } else if (inBoss) {
    progTxt = `<span class="story-prog-pill is-boss">激戰中</span>`;
    btnHtml = `<button type="button" class="story-btn-act is-retreat" onclick="storyRetreatFromArena()" title="安全撤退回村（0 經驗損失、不掉裝備）">🏳️ 撤退</button>`;
  } else if (step.type === 'talk') {
    progTxt = `<span class="story-prog-pill is-ready">${tros.townName}</span>`;
    btnHtml = `<button type="button" class="story-btn-act is-pulse" onclick="storyVisitTros()">👑 晉見特羅斯</button>`;
  } else if (needsReport) {
    progTxt = `<span class="story-prog-pill is-ready">可回報</span>`;
    btnHtml = `<button type="button" class="story-btn-act is-onmap is-pulse" onclick="storyVisitTros()">👑 回報特羅斯</button>`;
  } else if (step.type === 'kill') {
    let onMap = Array.isArray(step.maps) && step.maps.includes(curMap);
    progTxt = `<span class="story-prog-pill">${st.prog}/${step.need}</span>`;
    btnHtml = onMap
      ? `<button type="button" class="story-btn-act is-onmap" onclick="storyOpenCodex()">📍 狩獵中</button>`
      : `<button type="button" class="story-btn-act" onclick="storyHandlePrimaryAction()">🧭 前往</button>`;
  } else if (step.type === 'boss') {
    progTxt = `<span class="story-prog-pill is-boss">待開戰</span>`;
    btnHtml = `<button type="button" class="story-btn-act is-boss is-pulse" onclick="storyVisitTros()">👑 找特羅斯開戰</button>`;
  }

  bar.innerHTML = `
    <div class="story-tr-left" onclick="storyOpenCodex()" title="點擊開啟主線典籍與完整章節列表">
      <span class="story-ch-badge">第${ch.num}章</span>
      <span class="story-tr-text"><b>${step.title}</b> ${progTxt}</span>
    </div>
    <div class="story-tr-actions">
      ${btnHtml}
      <button type="button" class="story-btn-codex" onclick="storyOpenCodex()" title="開啟主線史詩典籍">📖<span class="story-codex-lbl"> 典籍</span></button>
      <button type="button" class="story-btn-fold" onclick="storyToggleCollapse()" title="收合主線列">▴</button>
    </div>
  `;
}

// ---------- 十、古典捲軸對話視窗（支援中下方劇院實景模式＋選項 1A 首戰強制看完） ----------
let _storyDialogQueue = [];
let _storyDialogIdx = 0;
let _storyDialogOnDone = null;
let _storyDialogOpts = {};

function storyOpenDialog(lines, onDone, opts) {
  if (!Array.isArray(lines) || !lines.length || typeof document === 'undefined' || !document.body) {
    if (typeof onDone === 'function') onDone();
    return;
  }
  _storyDialogQueue = lines;
  _storyDialogIdx = 0;
  _storyDialogOnDone = onDone || null;
  _storyDialogOpts = opts || {};
  _storyRenderDialog();
}

function _storyRenderDialog() {
  if (typeof document === 'undefined' || !document.body) return;
  let line = _storyDialogQueue[_storyDialogIdx];
  if (!line) { storyFinishDialog(); return; }
  let ov = document.getElementById('story-dialog-modal');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'story-dialog-modal';
    document.body.appendChild(ov);
  }
  let isTheater = !!_storyDialogOpts.theater;
  ov.className = 'story-modal-overlay' + (isTheater ? ' is-theater' : '');
  let isLast = _storyDialogIdx >= _storyDialogQueue.length - 1;
  let canSkip = _storyDialogOpts.canSkip !== false;
  let endLabel = _storyDialogOpts.endLabel || '✨ 確認繼續';
  let portrait = line.img
    ? `<img src="${line.img}" alt="${line.sp}" class="${line.isPortrait ? 'is-char-portrait' : 'is-mob-sprite'}" onerror="this.style.display='none'">`
    : `<span class="story-dlg-emoji">${line.icon || '📜'}</span>`;
  let skipBtn = canSkip
    ? `<button type="button" class="story-dlg-skip" onclick="storyFinishDialog()">⏭ 略過</button>`
    : `<span class="story-dlg-lock-tag" title="首次進入本場決戰將完整播放對峙演出">🎬 實景對峙</span>`;
  ov.innerHTML = `
    <div class="story-dlg-box${line.isNarrator ? ' is-narrator' : ''}${isTheater ? ' is-theater' : ''}">
      <div class="story-dlg-head">
        <div class="story-dlg-portrait${line.isPortrait ? ' is-char' : ''}">${portrait}</div>
        <div class="story-dlg-meta">
          <div class="story-dlg-speaker">${line.sp || '旁白'}</div>
          <div class="story-dlg-tag">${line.tag || '亞丁編年史'}</div>
        </div>
        ${skipBtn}
      </div>
      <div class="story-dlg-body">${line.text || ''}</div>
      <div class="story-dlg-foot">
        <span class="story-dlg-page">${_storyDialogIdx + 1} / ${_storyDialogQueue.length}</span>
        <button type="button" class="story-dlg-next" onclick="storyNextDialog()">${isLast ? endLabel : '下一頁 ▸'}</button>
      </div>
    </div>
  `;
}

function storyNextDialog() {
  _storyDialogIdx++;
  if (_storyDialogIdx >= _storyDialogQueue.length) storyFinishDialog();
  else _storyRenderDialog();
}

function storyFinishDialog() {
  if (typeof document !== 'undefined') {
    let ov = document.getElementById('story-dialog-modal');
    if (ov) ov.remove();
  }
  let cb = _storyDialogOnDone;
  _storyDialogQueue = [];
  _storyDialogIdx = 0;
  _storyDialogOnDone = null;
  _storyDialogOpts = {};
  if (typeof cb === 'function') cb();
}

// 📜 重溫已通關章節完整史詩劇情（不重複發放獎勵）
function storyReplayChapter(chId) {
  let ch = STORY_CHAPTERS.find(c => c.id === chId && !c.upcoming);
  if (!ch || !Array.isArray(ch.steps)) return;
  let allLines = [];
  ch.steps.forEach(s => {
    if (Array.isArray(s.dialog)) allLines.push(...s.dialog);
    if (Array.isArray(s.reportDialog)) allLines.push(...s.reportDialog);
    if (Array.isArray(s.arenaIntroDialog)) allLines.push(...s.arenaIntroDialog);
    if (Array.isArray(s.deathDialog)) allLines.push(...s.deathDialog);
    if (Array.isArray(s.outroDialog)) allLines.push(...s.outroDialog);
  });
  if (!allLines.length) return;
  storyCloseCodex();
  storyOpenDialog(allLines, null, { canSkip: true, endLabel: '📜 結束回顧' });
}

// ---------- 十一、8 章主線史詩典籍（可獨立開啟，亦嵌入特羅斯視窗） ----------
function _storyBuildCodexBodyHtml(inTrosPanel) {
  let { st, needsReport } = storyGetCurrent();
  if (!st) return '';
  let lv = (typeof player !== 'undefined' && player) ? (player.lv || 1) : 1;
  let playable = STORY_CHAPTERS.filter(c => !c.upcoming);
  let clearedInfos = storyGetClearedSummary(player);
  let bonusBanner = clearedInfos.length
    ? `<div class="story-codex-bonus"><b>🏆 已獲得主線常駐稱號（${clearedInfos.length} 項）：</b>${clearedInfos.map(c => `<span class="story-title-chip">${c.titleName}<em>${c.titleBonusText}</em></span>`).join('')}</div>`
    : `<div class="story-codex-bonus is-empty">完成各章節主線即可獲得永久稱號能力加成、強化卷軸、遺物碎片與新章節解鎖權限！</div>`;

  let jumpIdx = -1;
  for (let i = playable.length - 1; i > st.ch; i--) {
    if (lv >= (playable[i].reqLv || 1)) { jumpIdx = i; break; }
  }
  let fastForwardHtml = (jumpIdx > st.ch)
    ? `<div class="story-ff-bar">
         <span>⚡ 偵測到您已是 Lv.${lv} 資深冒險者：可從第 ${st.ch + 1} 章補玩領滿獎勵，或直接跳轉至對應章節！</span>
         <button type="button" class="story-ff-btn" onclick="storyFastForwardTo(${jumpIdx})">⏩ 跳轉至第 ${playable[jumpIdx].num} 章</button>
       </div>`
    : '';

  let tros = storyGetTrosIdentity(player);
  let cardsHtml = STORY_CHAPTERS.map((c, idx) => {
    let isCleared = st.cleared.includes(c.id);
    let isCurrent = !c.upcoming && idx === st.ch;
    let statusPill = c.upcoming
      ? '<span class="story-st-pill is-soon">即將開放</span>'
      : (isCleared
        ? '<span class="story-st-pill is-done">✓ 已通關</span>'
        : (isCurrent ? '<span class="story-st-pill is-cur">▶ 進行中</span>' : '<span class="story-st-pill is-lock">🔒 未解鎖</span>'));
    let stepsHtml = '';
    if (!c.upcoming && isCurrent && Array.isArray(c.steps)) {
      stepsHtml = `<div class="story-step-list">${c.steps.map((s, si) => {
        let done = si < st.step;
        let active = si === st.step;
        let extra = (active && s.type === 'kill') ? ` (${Math.min(st.prog, s.need)}/${s.need}${needsReport ? '・可回報' : ''})` : '';
        return `<div class="story-step-item ${done ? 'is-done' : (active ? 'is-active' : '')}">${done ? '✓' : (active ? '▸' : '○')} ${s.title}${extra}</div>`;
      }).join('')}</div>`;
    }
    let rewardLine = c.upcoming
      ? `<div class="story-card-reward is-soon">🌟 ${c.unlockPreview}</div>`
      : `<div class="story-card-reward">🏅 稱號【${c.titleName}】(${c.titleBonusText})${c.rewards && c.rewards.gold ? ` ・ 💰 ${c.rewards.gold.toLocaleString()}` : ''}</div>`;

    let actHtml = '';
    if (isCleared && !c.upcoming) {
      actHtml = `<div class="story-card-act-row"><button type="button" class="story-card-replay-btn" onclick="storyReplayChapter('${c.id}')">📜 重溫第 ${c.num} 章完整劇情</button></div>`;
    } else if (isCurrent && Array.isArray(c.steps) && c.steps[st.step]) {
      let curS = c.steps[st.step];
      let inArena = !!(typeof state !== 'undefined' && state && state.storyBattle && typeof mapState !== 'undefined' && mapState.current === STORY_ARENA_MAP);
      if (lv < (c.reqLv || 1)) {
        actHtml = `<div class="story-card-act-row"><span class="story-card-lock-hint">🔒 需達 Lv.${c.reqLv} 才可繼續推進（目前 Lv.${lv}）</span></div>`;
      } else if (inArena) {
        actHtml = `<div class="story-card-act-row"><button type="button" class="story-card-act-btn is-retreat" onclick="storyCloseCodex();storyRetreatFromArena()">🏳️ 安全撤退回村</button></div>`;
      } else if (curS.type === 'kill' && !needsReport) {
        actHtml = `<div class="story-card-act-row"><button type="button" class="story-card-act-btn" onclick="storyCloseCodex();storyHandlePrimaryAction()">🧭 一鍵前往指定狩獵地圖</button></div>`;
      } else {
        let lbl = curS.type === 'boss'
          ? `👑 前往【${tros.townName}】晉見${tros.name}開啟 BOSS 戰場`
          : (needsReport ? `👑 前往【${tros.townName}】向${tros.name}回報戰果` : `👑 前往【${tros.townName}】晉見${tros.name}`);
        let cls = curS.type === 'boss' ? ' is-boss' : '';
        let clickFn = inTrosPanel ? `storySwitchTrosTab('quest')` : `storyCloseCodex();storyVisitTros()`;
        actHtml = `<div class="story-card-act-row"><button type="button" class="story-card-act-btn${cls}" onclick="${clickFn}">${lbl}</button></div>`;
      }
    }
    return `
      <div class="story-ch-card ${isCleared ? 'is-done' : (isCurrent ? 'is-cur' : (c.upcoming ? 'is-soon' : ''))}">
        <div class="story-card-top">
          <div>
            <span class="story-card-era">${c.era} ・ ${c.lvRange}${c.trosTownName ? ` ・ 👑 ${c.trosTownName}` : ''}</span>
            <div class="story-card-title">第 ${c.num} 章：${c.title}</div>
          </div>
          ${statusPill}
        </div>
        <div class="story-card-desc">${c.summary}</div>
        ${stepsHtml}
        ${rewardLine}
        ${actHtml}
      </div>
    `;
  }).join('');

  return `${bonusBanner}${fastForwardHtml}<div class="story-codex-list">${cardsHtml}</div>`;
}

function storyOpenCodex() {
  if (storyIsCutsceneLocked()) return;
  if (typeof document === 'undefined' || !document.body) return;
  let { st } = storyGetCurrent();
  if (!st) return;
  let old = document.getElementById('story-codex-modal');
  if (old) old.remove();

  let ov = document.createElement('div');
  ov.id = 'story-codex-modal';
  ov.className = 'story-modal-overlay';
  ov.addEventListener('click', ev => { if (ev.target === ov) storyCloseCodex(); });
  ov.innerHTML = `
    <div class="story-codex-box">
      <div class="story-codex-head">
        <div>
          <div class="story-codex-title">📜 亞丁編年史・主線長篇任務</div>
          <div class="story-codex-sub">亞丁王權（第 1～4 章） × 艾爾摩巴溫與屠龍神話（第 5～8 章）</div>
        </div>
        <button type="button" class="story-codex-close" onclick="storyCloseCodex()">✕ 關閉</button>
      </div>
      ${_storyBuildCodexBodyHtml(false)}
    </div>
  `;
  document.body.appendChild(ov);
}

function storyCloseCodex() {
  if (typeof document === 'undefined') return;
  let ov = document.getElementById('story-codex-modal');
  if (ov) ov.remove();
}

// 鍵盤操作增強（嚴格遵守選項 1A：首戰強制對峙演出期間鎖定 Esc 略過）
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('keydown', function (ev) {
    let codex = document.getElementById('story-codex-modal');
    if (codex && ev.key === 'Escape') {
      ev.preventDefault();
      storyCloseCodex();
      return;
    }
    let dlg = document.getElementById('story-dialog-modal');
    if (dlg) {
      let canSkip = _storyDialogOpts.canSkip !== false;
      if (ev.key === 'Escape' && canSkip) { ev.preventDefault(); storyFinishDialog(); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); storyNextDialog(); }
    }
  });
}
