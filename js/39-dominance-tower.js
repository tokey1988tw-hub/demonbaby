// ============================================================
// js/39-dominance-tower.js — 🗼 終局高難度地圖《支配之塔（Tower of Dominance）》
//   前置條件：完成【傲慢之塔 100F】挑戰通關（擊敗 pride_f100 或既有存檔最高進度 ≥ 100 樓）
//   入場規則：
//     - 支配 1F：傲慢 100F 通關即開放
//     - 支配 2F～10F：須持有對應【傲慢之塔支配符(11F～91F)】或【夢幻的支配者之塔傳送符】直接進入
//     - 支配 頂樓（死神祭壇）：擊敗支配 10F 烏格奴斯（或持有夢幻傳送符）後開放，進入消耗頂樓移動卷軸 ×1（持夢幻傳送符免消耗）
//   特色機制：
//     - 正版《天堂R》1F～10F＋頂樓完整原生怪物生態（每層 5～7 種官方原生小怪＋頂樓 10 層 BOSS 幻影分身群與鐮刀死神的監視者）
//     - 11 組正版《天堂R》高清新 BOSS 外觀＋頂樓「鐮刀死神的監視者」（完整本體／影子／光效序列幀）
//     - 【支配覺醒 BOSS】連戰系統：擊殺支配 BOSS 20% 機率覺醒（單層獨立 5 次保底必出）
//     - 傲慢之塔 1 樓新增「支配者的裂痕」總覽入口與 NPC「羅安（覺醒的殘渣製作）」終局神話高難度鍛造
// ============================================================
'use strict';

const DOMINANCE_FLOORS = [
  {
    floor: 1, mapId: 'dom_f1', name: '支配之塔 1樓', shortName: '1F・扭曲之境',
    reqDomTier: null, tpDomTier: 11, bg: 'assets/area/1920x1080/傲慢之塔2~10樓.webp',
    bossId: 'dom_boss_1', awakenId: 'dom_awaken_1',
    bossName: '支配・扭曲的潔尼斯女王', awakenName: '覺醒的扭曲的潔尼斯女王',
    animDir: '支配_扭曲的潔尼斯女王', hasWeaponFx: true,
    lv: 86, hp: 160000, ac: -82, dr: 26, mr: 180, exp: 22000, gold: [18000, 32000],
    atkSpd: 1.4, dmg: [4, 72], db: 160, hit: 92, e: 'earth', race: '惡魔',
    mag:  { skn: '劇毒領域', cd: 55, chance: 0.55, dmg: [6, 30], db: 280, ele: 'earth', sec: { type: 'poison', tick: 3, d: 180, dur: 15, pbase: 255 } },
    mag2: { skn: '麻痺蛛網', cd: 85, chance: 0.40, dmg: [5, 24], db: 220, ele: 'earth', sec: { type: 'paralyze', pbase: 255 } },
    awakenMag: { skn: '覺醒・腐蝕毒暴', cd: 75, chance: 0.55, dmg: [8, 38], db: 420, ele: 'earth', sec: { type: 'poison', tick: 3, d: 280, dur: 18, pbase: 280 } },
    mobs: [
      { id: 'dom_mob_1a', n: '歪曲的楊果里恩', alias: '變種楊果里恩', lv: 82, hp: 13500, ac: -67, dr: 14, mr: 130, exp: 5000, dmg: [3, 46], db: 92, hit: 75, e: 'earth', race: '怪物', mag: { skn: '腐蝕酸液', cd: 75, chance: 0.35, dmg: [4, 20], db: 160, ele: 'earth', sec: { type: 'poison', tick: 3, d: 120, dur: 12, pbase: 220 } } },
      { id: 'dom_mob_1b', n: '歪曲的梅杜莎',   alias: '梅杜莎',       lv: 83, hp: 14800, ac: -69, dr: 14, mr: 145, exp: 5400, dmg: [3, 50], db: 100, hit: 77, e: 'earth', race: '怪物', mag: { skn: '石化凝視', cd: 95, chance: 0.28, type: 'stone', pbase: 228 } },
      { id: 'dom_mob_1c', n: '歪曲的蛇女',     alias: '變種蛇女',     lv: 83, hp: 14200, ac: -68, dr: 14, mr: 138, exp: 5300, dmg: [3, 48], db: 96, hit: 76, e: 'earth', race: '怪物', mag: { skn: '毒牙咬擊', cd: 70, chance: 0.40, dmg: [4, 22], db: 155, ele: 'earth', sec: { type: 'poison', tick: 3, d: 135, dur: 12, pbase: 225 } } },
      { id: 'dom_mob_1d', n: '歪曲的奇美拉',   alias: '奇美拉',       lv: 84, hp: 16200, ac: -71, dr: 14, mr: 142, exp: 5900, dmg: [4, 54], db: 108, hit: 79, e: 'earth', race: '野獸' },
      { id: 'dom_mob_1e', n: '歪曲的亞力安',   alias: '亞力安',       lv: 84, hp: 15800, ac: -70, dr: 14, mr: 140, exp: 5700, dmg: [4, 52], db: 104, hit: 78, e: 'earth', race: '野獸', mag: { skn: '劇毒吐息', cd: 80, chance: 0.35, dmg: [5, 22], db: 170, ele: 'earth', sec: { type: 'paralyze', pbase: 225 } } },
      { id: 'dom_mob_1f', n: '扭曲的莫妮亞',   alias: '莫妮亞',       lv: 85, hp: 16800, ac: -72, dr: 14, mr: 148, exp: 6100, dmg: [4, 55], db: 112, hit: 80, e: 'earth', race: '惡魔', mag: { skn: '扭曲毒霧', cd: 75, chance: 0.40, dmg: [5, 24], db: 185, ele: 'earth', sec: { type: 'poison', tick: 3, d: 150, dur: 15, pbase: 235 } } }
    ]
  },
  {
    floor: 2, mapId: 'dom_f2', name: '支配之塔 2樓', shortName: '2F・幻象深淵',
    reqDomTier: 11, tpDomTier: 11, bg: 'assets/area/1920x1080/傲慢之塔11~20樓.webp',
    bossId: 'dom_boss_2', awakenId: 'dom_awaken_2',
    bossName: '支配・不幸的幻象眼魔', awakenName: '覺醒的不幸的幻象眼魔',
    animDir: '支配_不幸的幻象眼魔', hasWeaponFx: true,
    lv: 87, hp: 185000, ac: -84, dr: 29, mr: 195, exp: 25000, gold: [20000, 36000],
    atkSpd: 1.45, dmg: [4, 76], db: 170, hit: 95, e: 'wind', race: '惡魔', magic: true,
    mag:  { skn: '幻象死光', cd: 50, chance: 0.60, dmg: [7, 32], db: 320, ele: 'wind' },
    mag2: { skn: '凝視石化', cd: 95, chance: 0.35, type: 'stone', pbase: 260 },
    awakenMag: { skn: '覺醒・虛空魔眼炮', cd: 75, chance: 0.55, dmg: [9, 40], db: 480, ele: 'wind', sec: { type: 'silence', pbase: 280 } },
    mobs: [
      { id: 'dom_mob_2a', n: '不幸的多眼怪',   alias: '邪惡多眼怪', lv: 84, hp: 16500, ac: -71, dr: 16, mr: 158, exp: 6400, dmg: [3, 54], db: 112, hit: 80, e: 'wind', race: '怪物', magic: true, mag: { skn: '混亂光束', cd: 70, chance: 0.40, dmg: [5, 24], db: 195, ele: 'wind', sec: { type: 'slow', pbase: 235, dur: 10 } } },
      { id: 'dom_mob_2b', n: '不幸的怪手',     alias: '怪手',       lv: 84, hp: 16200, ac: -71, dr: 16, mr: 148, exp: 6300, dmg: [4, 56], db: 114, hit: 81, e: 'none', race: '不死', mag: { skn: '束縛攫抓', cd: 85, chance: 0.35, dmg: [4, 22], db: 175, ele: 'none', sec: { type: 'paralyze', pbase: 230 } } },
      { id: 'dom_mob_2c', n: '不幸的漂浮之眼', alias: '漂浮之眼',   lv: 84, hp: 15200, ac: -70, dr: 16, mr: 162, exp: 6200, dmg: [3, 50], db: 105, hit: 80, e: 'water', race: '怪物', magic: true, mag: { skn: '冰寒凝視', cd: 75, chance: 0.38, dmg: [5, 24], db: 190, ele: 'water', sec: { type: 'freeze', pbase: 235 } } },
      { id: 'dom_mob_2d', n: '不幸的魔狼',     alias: '魔狼',       lv: 85, hp: 17200, ac: -72, dr: 16, mr: 150, exp: 6600, dmg: [4, 58], db: 118, hit: 82, e: 'none', race: '野獸' },
      { id: 'dom_mob_2e', n: '不幸的密密',     alias: '邪惡密密',   lv: 85, hp: 17600, ac: -74, dr: 16, mr: 155, exp: 6700, dmg: [4, 58], db: 120, hit: 82, e: 'earth', race: '怪物' },
      { id: 'dom_mob_2f', n: '不幸的死亡之劍', alias: '死亡之劍',   lv: 85, hp: 17800, ac: -74, dr: 16, mr: 152, exp: 6800, dmg: [4, 60], db: 122, hit: 83, e: 'none', race: '不死' },
      { id: 'dom_mob_2g', n: '不幸的思克巴',   alias: '思克巴',     lv: 86, hp: 16800, ac: -72, dr: 16, mr: 168, exp: 7000, dmg: [3, 54], db: 115, hit: 83, e: 'wind', race: '惡魔', magic: true, mag: { skn: '魅惑暗箭', cd: 65, chance: 0.45, dmg: [5, 26], db: 210, ele: 'wind', sec: { type: 'silence', pbase: 238 } } }
    ]
  },
  {
    floor: 3, mapId: 'dom_f3', name: '支配之塔 3樓', shortName: '3F・猩紅血殿',
    reqDomTier: 21, tpDomTier: 21, bg: 'assets/area/1920x1080/傲慢之塔21~30樓.webp',
    bossId: 'dom_boss_3', awakenId: 'dom_awaken_3',
    bossName: '支配・恐怖的吸血鬼', awakenName: '覺醒的恐怖的吸血鬼',
    animDir: '支配_恐怖的吸血鬼', hasWeaponFx: false,
    lv: 88, hp: 215000, ac: -86, dr: 32, mr: 205, exp: 28000, gold: [23000, 40000],
    atkSpd: 1.35, dmg: [4, 82], db: 185, hit: 97, e: 'fire', race: '不死',
    mag:  { skn: '血月噬魂', cd: 55, chance: 0.55, dmg: [7, 34], db: 340, ele: 'fire', sec: { type: 'bleed', tick: 3, d: 210, dur: 12, pbase: 265 } },
    mag2: { skn: '夜魔突襲', cd: 85, chance: 0.45, dmg: [6, 32], db: 300, ele: 'none', sec: { type: 'slow', pbase: 265, dur: 12 } },
    awakenMag: { skn: '覺醒・真祖血祭', cd: 80, chance: 0.60, dmg: [9, 44], db: 520, ele: 'fire', sec: { type: 'bleed', tick: 3, d: 310, dur: 15, pbase: 285 } },
    mobs: [
      { id: 'dom_mob_3a', n: '恐怖的火炎蛋',   alias: '恐怖的火炎蛋',   lv: 85, hp: 17500, ac: -73, dr: 18, mr: 158, exp: 7100, dmg: [4, 58], db: 120, hit: 83, e: 'fire', race: '怪物', mag: { skn: '爆炎火球', cd: 65, chance: 0.42, dmg: [5, 26], db: 215, ele: 'fire' } },
      { id: 'dom_mob_3b', n: '恐怖的地獄犬',   alias: '恐怖的地獄犬',   lv: 85, hp: 18200, ac: -74, dr: 18, mr: 158, exp: 7300, dmg: [4, 62], db: 126, hit: 84, e: 'fire', race: '惡魔', mag: { skn: '地獄烈焰吐息', cd: 70, chance: 0.40, dmg: [5, 26], db: 220, ele: 'fire', sec: { type: 'burn', tick: 3, d: 145, dur: 12, pbase: 240 } } },
      { id: 'dom_mob_3c', n: '恐怖的夢魘',     alias: '恐怖夢魘',       lv: 86, hp: 18800, ac: -75, dr: 18, mr: 162, exp: 7500, dmg: [4, 62], db: 128, hit: 84, e: 'fire', race: '惡魔' },
      { id: 'dom_mob_3d', n: '恐怖的小惡魔',   alias: '小惡魔',         lv: 86, hp: 18000, ac: -74, dr: 18, mr: 168, exp: 7400, dmg: [3, 56], db: 118, hit: 85, e: 'fire', race: '惡魔', magic: true, mag: { skn: '煉獄火箭', cd: 60, chance: 0.48, dmg: [6, 26], db: 225, ele: 'fire' } },
      { id: 'dom_mob_3e', n: '恐怖的伊弗利特', alias: '恐怖的伊弗利特', lv: 87, hp: 20500, ac: -76, dr: 18, mr: 170, exp: 7900, dmg: [4, 66], db: 136, hit: 86, e: 'fire', race: '惡魔', mag: { skn: '烈焰轟擊', cd: 65, chance: 0.45, dmg: [6, 28], db: 245, ele: 'fire', sec: { type: 'burn', tick: 3, d: 160, dur: 12, pbase: 245 } } },
      { id: 'dom_mob_3f', n: '恐怖的阿葛妮',   alias: '火焰烈炎獸',     lv: 87, hp: 21200, ac: -77, dr: 18, mr: 172, exp: 8100, dmg: [4, 68], db: 140, hit: 87, e: 'fire', race: '惡魔', mag: { skn: '阿葛妮炎爆', cd: 62, chance: 0.48, dmg: [6, 30], db: 260, ele: 'fire', sec: { type: 'burn', tick: 3, d: 175, dur: 12, pbase: 250 } } }
    ]
  },
  {
    floor: 4, mapId: 'dom_f4', name: '支配之塔 4樓', shortName: '4F・亡者墳場',
    reqDomTier: 31, tpDomTier: 31, bg: 'assets/area/1920x1080/傲慢之塔31~40樓.webp',
    bossId: 'dom_boss_4', awakenId: 'dom_awaken_4',
    bossName: '支配・死亡的殭屍王', awakenName: '覺醒的死亡的殭屍王',
    animDir: '支配_死亡的殭屍王', hasWeaponFx: false,
    lv: 90, hp: 255000, ac: -88, dr: 36, mr: 210, exp: 32000, gold: [26000, 45000],
    atkSpd: 1.45, dmg: [4, 96], db: 210, hit: 100, e: 'earth', race: '不死',
    mag:  { skn: '邪靈爆發', cd: 55, chance: 0.55, dmg: [7, 38], db: 380, ele: 'earth', sec: { type: 'poison', tick: 3, d: 230, dur: 15, pbase: 270 } },
    mag2: { skn: '屍王重擊', cd: 90, chance: 0.40, dmg: [6, 34], db: 340, ele: 'none', sec: { type: 'stun', pbase: 260, dur: 3 } },
    awakenMag: { skn: '覺醒・冥界腐滅', cd: 80, chance: 0.55, dmg: [10, 46], db: 560, ele: 'earth', sec: { type: 'armorBreak', pbase: 285, dur: 12 } },
    mobs: [
      { id: 'dom_mob_4a', n: '死亡的幽靈',       alias: '紅鬼魂',           lv: 87, hp: 20500, ac: -75, dr: 20, mr: 175, exp: 8400, dmg: [3, 62], db: 132, hit: 86, e: 'water', race: '不死', magic: true, mag: { skn: '怨靈寒波', cd: 68, chance: 0.42, dmg: [6, 26], db: 230, ele: 'water' } },
      { id: 'dom_mob_4b', n: '死亡的食屍鬼',     alias: '殘暴的食屍鬼',     lv: 87, hp: 21800, ac: -76, dr: 20, mr: 166, exp: 8600, dmg: [4, 66], db: 138, hit: 86, e: 'earth', race: '不死', mag: { skn: '屍毒麻痺爪', cd: 80, chance: 0.35, dmg: [5, 24], db: 195, ele: 'earth', sec: { type: 'paralyze', pbase: 245 } } },
      { id: 'dom_mob_4c', n: '死亡的史巴托',     alias: '殘暴的史巴托',     lv: 88, hp: 22500, ac: -78, dr: 20, mr: 168, exp: 8900, dmg: [4, 70], db: 144, hit: 88, e: 'none', race: '不死' },
      { id: 'dom_mob_4d', n: '死亡的骷髏斧手',   alias: '殘暴的骷髏斧兵',   lv: 88, hp: 23200, ac: -78, dr: 20, mr: 165, exp: 9100, dmg: [4, 72], db: 148, hit: 88, e: 'none', race: '不死' },
      { id: 'dom_mob_4e', n: '死亡的骷髏神射手', alias: '殘暴的骷髏神射手', lv: 88, hp: 21500, ac: -77, dr: 20, mr: 170, exp: 9000, dmg: [4, 68], db: 142, hit: 90, e: 'wind', race: '不死' },
      { id: 'dom_mob_4f', n: '死亡的骷髏近衛兵', alias: '殘暴的骷髏槍兵',   lv: 89, hp: 24200, ac: -79, dr: 20, mr: 172, exp: 9300, dmg: [4, 74], db: 152, hit: 89, e: 'none', race: '不死' },
      { id: 'dom_mob_4g', n: '死亡的奴隸',       alias: '地獄奴隸',         lv: 89, hp: 24800, ac: -80, dr: 20, mr: 175, exp: 9500, dmg: [4, 76], db: 156, hit: 90, e: 'earth', race: '不死' }
    ]
  },
  {
    floor: 5, mapId: 'dom_f5', name: '支配之塔 5樓', shortName: '5F・煉獄獸巢',
    reqDomTier: 41, tpDomTier: 41, bg: 'assets/area/1920x1080/傲慢之塔41~50樓.webp',
    bossId: 'dom_boss_5', awakenId: 'dom_awaken_5',
    bossName: '支配・地獄的黑豹', awakenName: '覺醒的地獄的黑豹',
    animDir: '支配_地獄的黑豹', hasWeaponFx: true,
    lv: 91, hp: 300000, ac: -91, dr: 40, mr: 220, exp: 36000, gold: [30000, 52000],
    atkSpd: 1.15, dmg: [4, 98], db: 225, hit: 104, e: 'fire', race: '惡魔',
    mag:  { skn: '地獄連爪', cd: 45, chance: 0.60, dmg: [7, 40], db: 410, ele: 'fire', sec: { type: 'bleed', tick: 3, d: 240, dur: 12, pbase: 275 } },
    mag2: { skn: '暗影突襲', cd: 85, chance: 0.40, dmg: [6, 36], db: 350, ele: 'none', sec: { type: 'stun', pbase: 265, dur: 3 } },
    awakenMag: { skn: '覺醒・煉獄裂空爪', cd: 75, chance: 0.60, dmg: [10, 48], db: 600, ele: 'fire', sec: { type: 'burn', tick: 3, d: 290, dur: 15, pbase: 290 } },
    mobs: [
      { id: 'dom_mob_5a', n: '地獄的靈魂(紅)', alias: '火焰之靈魂(紅)', lv: 89, hp: 24500, ac: -78, dr: 22, mr: 185, exp: 9700, dmg: [3, 66], db: 142, hit: 90, e: 'fire', race: '惡魔', magic: true, mag: { skn: '獄火衝擊', cd: 62, chance: 0.45, dmg: [6, 30], db: 265, ele: 'fire' } },
      { id: 'dom_mob_5b', n: '地獄的靈魂(藍)', alias: '火焰之靈魂(藍)', lv: 89, hp: 24500, ac: -78, dr: 22, mr: 188, exp: 9700, dmg: [3, 66], db: 142, hit: 90, e: 'water', race: '惡魔', magic: true, mag: { skn: '冥藍寒炎', cd: 62, chance: 0.45, dmg: [6, 30], db: 265, ele: 'water' } },
      { id: 'dom_mob_5c', n: '地獄的魔法師',   alias: '火焰之魔法師',   lv: 90, hp: 24200, ac: -77, dr: 22, mr: 198, exp: 10200, dmg: [3, 64], db: 145, hit: 91, e: 'fire', race: '惡魔', magic: true, mag: { skn: '炎獄火柱', cd: 60, chance: 0.50, dmg: [6, 32], db: 285, ele: 'fire' } },
      { id: 'dom_mob_5d', n: '地獄的鋼鐵高崙', alias: '恐怖的鋼鐵高崙', lv: 90, hp: 28500, ac: -82, dr: 22, mr: 175, exp: 10500, dmg: [4, 78], db: 162, hit: 91, e: 'earth', race: '怪物' },
      { id: 'dom_mob_5e', n: '地獄的幼龍',     alias: '幼龍',           lv: 90, hp: 26800, ac: -80, dr: 22, mr: 182, exp: 10300, dmg: [4, 76], db: 158, hit: 92, e: 'fire', race: '龍族', mag: { skn: '地獄龍息', cd: 68, chance: 0.42, dmg: [6, 30], db: 275, ele: 'fire' } },
      { id: 'dom_mob_5f', n: '地獄的骨龍',     alias: '骨龍',           lv: 91, hp: 27800, ac: -81, dr: 22, mr: 185, exp: 10700, dmg: [4, 78], db: 164, hit: 93, e: 'fire', race: '龍族' },
      { id: 'dom_mob_5g', n: '地獄的魔狼',     alias: '杜賓狗',         lv: 90, hp: 25200, ac: -79, dr: 22, mr: 178, exp: 10100, dmg: [4, 74], db: 155, hit: 92, e: 'fire', race: '野獸' }
    ]
  },
  {
    floor: 6, mapId: 'dom_f6', name: '支配之塔 6樓', shortName: '6F・不死陵墓',
    reqDomTier: 51, tpDomTier: 51, bg: 'assets/area/1920x1080/傲慢之塔51~60樓.webp',
    bossId: 'dom_boss_6', awakenId: 'dom_awaken_6',
    bossName: '支配・不死的木乃伊王', awakenName: '覺醒的不死的木乃伊王',
    animDir: '支配_不死的木乃伊王', hasWeaponFx: true,
    lv: 93, hp: 350000, ac: -94, dr: 44, mr: 235, exp: 42000, gold: [35000, 60000],
    atkSpd: 1.35, dmg: [4, 108], db: 245, hit: 106, e: 'earth', race: '不死',
    mag:  { skn: '法老王詛咒', cd: 55, chance: 0.55, dmg: [8, 42], db: 440, ele: 'earth', sec: { type: 'slow', pbase: 280, dur: 14 } },
    mag2: { skn: '巨石崩裂',   cd: 90, chance: 0.45, dmg: [7, 38], db: 400, ele: 'earth', sec: { type: 'stone', pbase: 275 } },
    awakenMag: { skn: '覺醒・法老王審判', cd: 80, chance: 0.60, dmg: [10, 52], db: 650, ele: 'earth', sec: { type: 'evilAura', pbase: 295, dur: 12 } },
    mobs: [
      { id: 'dom_mob_6a', n: '不死的食屍鬼',     alias: '食屍鬼',             lv: 91, hp: 26800, ac: -81, dr: 24, mr: 182, exp: 11000, dmg: [4, 76], db: 160, hit: 93, e: 'earth', race: '不死' },
      { id: 'dom_mob_6b', n: '不死的艾爾摩兵士', alias: '受詛咒的艾爾摩士兵', lv: 91, hp: 27800, ac: -82, dr: 24, mr: 185, exp: 11300, dmg: [4, 78], db: 166, hit: 94, e: 'earth', race: '不死' },
      { id: 'dom_mob_6c', n: '不死的艾爾摩魔法師', alias: '受詛咒的艾爾摩法師', lv: 92, hp: 26200, ac: -80, dr: 24, mr: 208, exp: 11600, dmg: [3, 68], db: 155, hit: 95, e: 'earth', race: '不死', magic: true, mag: { skn: '亡靈地裂術', cd: 62, chance: 0.48, dmg: [7, 32], db: 300, ele: 'earth' } },
      { id: 'dom_mob_6d', n: '不死的艾爾摩將軍', alias: '受詛咒的艾爾摩將軍', lv: 92, hp: 29500, ac: -84, dr: 24, mr: 192, exp: 12000, dmg: [4, 82], db: 174, hit: 96, e: 'earth', race: '不死' },
      { id: 'dom_mob_6e', n: '不死的沙兵',       alias: '墳墓守護者騎士',     lv: 92, hp: 29200, ac: -84, dr: 24, mr: 190, exp: 11900, dmg: [4, 82], db: 172, hit: 95, e: 'earth', race: '不死' },
      { id: 'dom_mob_6f', n: '不死的沙法師',     alias: '墳墓守護者法師',     lv: 92, hp: 27000, ac: -81, dr: 24, mr: 210, exp: 11800, dmg: [3, 70], db: 160, hit: 96, e: 'earth', race: '不死', magic: true, mag: { skn: '砂嵐詛咒', cd: 68, chance: 0.45, dmg: [7, 32], db: 295, ele: 'earth', sec: { type: 'slow', pbase: 260, dur: 12 } } }
    ]
  },
  {
    floor: 7, mapId: 'dom_f7', name: '支配之塔 7樓', shortName: '7F・殘忍花域',
    reqDomTier: 61, tpDomTier: 61, bg: 'assets/area/1920x1080/傲慢之塔61~70樓.webp',
    bossId: 'dom_boss_7', awakenId: 'dom_awaken_7',
    bossName: '支配・殘忍的艾莉絲', awakenName: '覺醒的殘忍的艾莉絲',
    animDir: '支配_殘忍的艾莉絲', hasWeaponFx: false,
    lv: 95, hp: 410000, ac: -97, dr: 49, mr: 250, exp: 48000, gold: [40000, 68000],
    atkSpd: 1.25, dmg: [4, 118], db: 265, hit: 109, e: 'water', race: '惡魔',
    mag:  { skn: '血玫冰錐雨', cd: 50, chance: 0.60, dmg: [8, 44], db: 480, ele: 'water', sec: { type: 'freeze', pbase: 285 } },
    mag2: { skn: '殘酷衝擊暈', cd: 85, chance: 0.40, dmg: [7, 40], db: 420, ele: 'none', sec: { type: 'stun', pbase: 275, dur: 3 } },
    awakenMag: { skn: '覺醒・紅蓮極寒葬', cd: 80, chance: 0.60, dmg: [11, 56], db: 700, ele: 'water', sec: { type: 'freeze', pbase: 305 } },
    mobs: [
      { id: 'dom_mob_7a', n: '殘忍的萊肯',       alias: '暗黑萊肯',       lv: 92, hp: 30200, ac: -84, dr: 27, mr: 195, exp: 12600, dmg: [4, 84], db: 176, hit: 96, e: 'water', race: '野獸' },
      { id: 'dom_mob_7b', n: '殘忍的冰原老虎',   alias: '冷酷冰原老虎',   lv: 93, hp: 31800, ac: -85, dr: 27, mr: 198, exp: 13000, dmg: [4, 86], db: 182, hit: 97, e: 'water', race: '野獸', mag: { skn: '極寒撕咬', cd: 70, chance: 0.38, dmg: [6, 30], db: 275, ele: 'water', sec: { type: 'freeze', pbase: 262 } } },
      { id: 'dom_mob_7c', n: '殘忍的烈炎獸',     alias: '火焰烈炎獸',     lv: 93, hp: 33200, ac: -86, dr: 27, mr: 202, exp: 13400, dmg: [4, 88], db: 188, hit: 98, e: 'fire', race: '惡魔' },
      { id: 'dom_mob_7d', n: '殘忍的阿西塔基奧', alias: '火焰阿西塔基奧', lv: 94, hp: 34000, ac: -87, dr: 27, mr: 206, exp: 13800, dmg: [4, 90], db: 192, hit: 99, e: 'fire', race: '惡魔', mag: { skn: '灰燼爆裂', cd: 66, chance: 0.42, dmg: [7, 32], db: 305, ele: 'fire' } },
      { id: 'dom_mob_7e', n: '殘忍的冰之女王侍女', alias: '冰之女王侍女', lv: 94, hp: 31500, ac: -85, dr: 27, mr: 218, exp: 13600, dmg: [3, 78], db: 178, hit: 99, e: 'water', race: '精靈', magic: true, mag: { skn: '冰錐齊射', cd: 58, chance: 0.50, dmg: [7, 34], db: 325, ele: 'water', sec: { type: 'freeze', pbase: 268 } } }
    ]
  },
  {
    floor: 8, mapId: 'dom_f8', name: '支配之塔 8樓', shortName: '8F・闇黑軍團',
    reqDomTier: 71, tpDomTier: 71, bg: 'assets/area/1920x1080/傲慢之塔71~80樓.webp',
    bossId: 'dom_boss_8', awakenId: 'dom_awaken_8',
    bossName: '支配・闇黑的騎士范德', awakenName: '覺醒的闇黑的騎士范德',
    animDir: '支配_闇黑的騎士范德', hasWeaponFx: true,
    lv: 96, hp: 480000, ac: -100, dr: 54, mr: 265, exp: 55000, gold: [46000, 78000],
    atkSpd: 1.2, dmg: [4, 132], db: 295, hit: 112, e: 'none', race: '惡魔',
    mag:  { skn: '闇黑三連重斬', cd: 50, chance: 0.60, dmg: [9, 48], db: 530, ele: 'none', sec: { type: 'armorBreak', pbase: 290, dur: 12 } },
    mag2: { skn: '破甲威壓',     cd: 85, chance: 0.45, dmg: [8, 42], db: 460, ele: 'none', sec: { type: 'evilAura', pbase: 290, dur: 12 } },
    awakenMag: { skn: '覺醒・闇黑滅絕劍', cd: 75, chance: 0.60, dmg: [12, 60], db: 760, ele: 'none', sec: { type: 'stun', pbase: 295, dur: 3 } },
    mobs: [
      { id: 'dom_mob_8a', n: '黑暗的火焰弓箭手', alias: '暗黑火焰弓箭手',       lv: 94, hp: 34200, ac: -87, dr: 30, mr: 210, exp: 14400, dmg: [4, 90], db: 192, hit: 102, e: 'fire', race: '惡魔' },
      { id: 'dom_mob_8b', n: '黑暗的火焰戰士',   alias: '暗黑火焰戰士',         lv: 94, hp: 36500, ac: -88, dr: 30, mr: 208, exp: 14700, dmg: [4, 94], db: 198, hit: 101, e: 'fire', race: '惡魔' },
      { id: 'dom_mob_8c', n: '黑暗的黑騎士',     alias: '暗黑黑騎士',           lv: 95, hp: 37800, ac: -89, dr: 30, mr: 214, exp: 15100, dmg: [4, 96], db: 204, hit: 102, e: 'none', race: '人形' },
      { id: 'dom_mob_8d', n: '黑暗的思克巴女皇', alias: '暗黑思克巴女皇',       lv: 95, hp: 35200, ac: -87, dr: 30, mr: 228, exp: 15300, dmg: [4, 88], db: 190, hit: 102, e: 'wind', race: '惡魔', magic: true, mag: { skn: '暗影閃雷', cd: 60, chance: 0.48, dmg: [7, 36], db: 340, ele: 'wind' } },
      { id: 'dom_mob_8e', n: '黑暗刺客',         alias: '魔族暗殺團',           lv: 95, hp: 34800, ac: -88, dr: 30, mr: 215, exp: 15200, dmg: [4, 98], db: 206, hit: 104, e: 'none', race: '人形', mag: { skn: '暗影背刺', cd: 65, chance: 0.45, dmg: [7, 34], db: 315, ele: 'none', sec: { type: 'bleed', tick: 3, d: 210, dur: 12, pbase: 270 } } },
      { id: 'dom_mob_8f', n: '黑暗神射手',       alias: '黑暗妖精警衛(十字弓)', lv: 95, hp: 34000, ac: -87, dr: 30, mr: 216, exp: 15000, dmg: [4, 94], db: 200, hit: 105, e: 'wind', race: '人形' },
      { id: 'dom_mob_8g', n: '黑暗守護牛人',     alias: '遺忘之島巨大牛人',     lv: 96, hp: 39800, ac: -90, dr: 30, mr: 212, exp: 15800, dmg: [4, 102], db: 215, hit: 103, e: 'none', race: '怪物' }
    ]
  },
  {
    floor: 9, mapId: 'dom_f9', name: '支配之塔 9樓', shortName: '9F・不滅魔塔',
    reqDomTier: 81, tpDomTier: 81, bg: 'assets/area/1920x1080/傲慢之塔81~90樓.webp',
    bossId: 'dom_boss_9', awakenId: 'dom_awaken_9',
    bossName: '支配・不滅的巫妖', awakenName: '覺醒的不滅的巫妖',
    animDir: '支配_不滅的巫妖', hasWeaponFx: true,
    lv: 98, hp: 570000, ac: -104, dr: 60, mr: 285, exp: 64000, gold: [55000, 90000],
    atkSpd: 1.3, dmg: [4, 145], db: 325, hit: 116, e: 'wind', race: '不死', magic: true,
    mag:  { skn: '審判之雷', cd: 48, chance: 0.65, dmg: [10, 52], db: 600, ele: 'wind', sec: { type: 'paralyze', pbase: 295 } },
    mag2: { skn: '魔力禁言', cd: 90, chance: 0.45, type: 'silence', pbase: 295 },
    awakenMag: { skn: '覺醒・不滅毀滅波動', cd: 75, chance: 0.65, dmg: [12, 64], db: 840, ele: 'fire', sec: { type: 'burn', tick: 3, d: 340, dur: 15, pbase: 310 } },
    mobs: [
      { id: 'dom_mob_9a', n: '不滅的骷髏弓箭手', alias: '骷髏弓箭手', lv: 96, hp: 39500, ac: -90, dr: 34, mr: 225, exp: 16600, dmg: [4, 98], db: 212, hit: 105, e: 'wind', race: '不死' },
      { id: 'dom_mob_9b', n: '不滅的骷髏鬥士',   alias: '骷髏鬥士',   lv: 96, hp: 41800, ac: -91, dr: 34, mr: 225, exp: 17000, dmg: [4, 102], db: 220, hit: 105, e: 'none', race: '不死' },
      { id: 'dom_mob_9c', n: '不滅的骷髏近衛兵', alias: '骷髏警衛',   lv: 97, hp: 43200, ac: -92, dr: 34, mr: 230, exp: 17500, dmg: [4, 106], db: 226, hit: 106, e: 'none', race: '不死' },
      { id: 'dom_mob_9d', n: '不滅的骷髏騎士',   alias: '死亡騎士',   lv: 97, hp: 45500, ac: -94, dr: 34, mr: 235, exp: 18200, dmg: [4, 110], db: 235, hit: 108, e: 'fire', race: '不死', mag: { skn: '冥界烈焰斬', cd: 62, chance: 0.45, dmg: [8, 38], db: 370, ele: 'fire' } },
      { id: 'dom_mob_9e', n: '不滅的魔法師',     alias: '黑法師',     lv: 97, hp: 40500, ac: -90, dr: 34, mr: 250, exp: 18000, dmg: [3, 92], db: 205, hit: 107, e: 'wind', race: '不死', magic: true, mag: { skn: '不滅暗雷', cd: 55, chance: 0.55, dmg: [8, 40], db: 395, ele: 'wind', sec: { type: 'silence', pbase: 280 } } }
    ]
  },
  {
    floor: 10, mapId: 'dom_f10', name: '支配之塔 10樓', shortName: '10F・傲慢王座',
    reqDomTier: 91, tpDomTier: 91, bg: 'assets/area/1920x1080/傲慢之塔91~100樓.webp',
    bossId: 'dom_boss_10', awakenId: 'dom_awaken_10',
    bossName: '支配・傲慢的烏格奴斯', awakenName: '覺醒的傲慢的烏格奴斯',
    animDir: '支配_傲慢的烏格奴斯', hasWeaponFx: false,
    lv: 100, hp: 680000, ac: -108, dr: 66, mr: 300, exp: 80000, gold: [70000, 115000],
    atkSpd: 1.2, dmg: [5, 165], db: 365, hit: 120, e: 'fire', race: '惡魔',
    mag:  { skn: '破甲貫穿矛', cd: 48, chance: 0.65, dmg: [10, 56], db: 660, ele: 'fire', sec: { type: 'armorBreak', pbase: 305, dur: 14 } },
    mag2: { skn: '地獄烈焰環', cd: 80, chance: 0.55, dmg: [9, 50], db: 580, ele: 'fire', sec: { type: 'burn', tick: 3, d: 340, dur: 15, pbase: 305 } },
    awakenMag: { skn: '覺醒・傲慢審判槍', cd: 70, chance: 0.65, dmg: [14, 68], db: 920, ele: 'fire', sec: { type: 'stun', pbase: 310, dur: 3 } },
    mobs: [
      { id: 'dom_mob_10a', n: '傲慢的阿西塔基奧', alias: '阿西塔基奧',   lv: 97, hp: 46500, ac: -94, dr: 38, mr: 242, exp: 19200, dmg: [4, 110], db: 238, hit: 108, e: 'fire', race: '惡魔', mag: { skn: '傲慢炎爆', cd: 62, chance: 0.45, dmg: [8, 38], db: 380, ele: 'fire' } },
      { id: 'dom_mob_10b', n: '傲慢的思克巴女皇', alias: '思克巴女皇',   lv: 98, hp: 45200, ac: -93, dr: 38, mr: 260, exp: 19600, dmg: [4, 104], db: 228, hit: 109, e: 'wind', race: '惡魔', magic: true, mag: { skn: '傲慢虛空雷', cd: 58, chance: 0.50, dmg: [8, 40], db: 410, ele: 'wind', sec: { type: 'silence', pbase: 288 } } },
      { id: 'dom_mob_10c', n: '傲慢的利維坦',     alias: '深淵之主',     lv: 98, hp: 51000, ac: -96, dr: 38, mr: 250, exp: 20500, dmg: [5, 118], db: 252, hit: 110, e: 'water', race: '惡魔', mag: { skn: '深淵水壓', cd: 64, chance: 0.48, dmg: [8, 42], db: 420, ele: 'water', sec: { type: 'freeze', pbase: 288 } } },
      { id: 'dom_mob_10d', n: '傲慢的阿斯摩太',   alias: '炎魔的巴列斯', lv: 99, hp: 52500, ac: -97, dr: 38, mr: 258, exp: 21200, dmg: [5, 122], db: 260, hit: 111, e: 'fire', race: '惡魔', mag: { skn: '魔神地獄炎', cd: 58, chance: 0.50, dmg: [9, 44], db: 440, ele: 'fire', sec: { type: 'burn', tick: 3, d: 260, dur: 14, pbase: 292 } } },
      { id: 'dom_mob_10e', n: '傲慢的深紅飛龍',   alias: '飛龍',         lv: 99, hp: 49800, ac: -95, dr: 38, mr: 248, exp: 20400, dmg: [5, 116], db: 248, hit: 110, e: 'fire', race: '龍族', mag: { skn: '深紅龍焰', cd: 60, chance: 0.48, dmg: [8, 42], db: 415, ele: 'fire' } }
    ]
  },
  {
    floor: 11, mapId: 'dom_top', name: '支配之塔 頂樓', shortName: '頂樓・死神祭壇',
    isTop: true, reqDomTier: null, tpDomTier: null, bg: 'assets/area/1920x1080/暗影神殿.webp',
    bossId: 'dom_boss_top', awakenId: 'dom_awaken_top',
    bossName: '支配・邪惡的鐮刀死神', awakenName: '覺醒的邪惡的鐮刀死神',
    animDir: '支配_邪惡的鐮刀死神', hasWeaponFx: true,
    lv: 103, hp: 800000, ac: -114, dr: 74, mr: 330, exp: 115000, gold: [100000, 160000],
    atkSpd: 1.15, dmg: [5, 195], db: 420, hit: 126, e: 'none', race: '惡魔',
    mag:  { skn: '九連鐮刀劍氣斬', cd: 45, chance: 0.65, dmg: [12, 62], db: 760, ele: 'none', sec: { type: 'armorBreak', pbase: 315, dur: 14 } },
    mag2: { skn: '死亡領域',       cd: 80, chance: 0.55, dmg: [10, 56], db: 680, ele: 'none', sec: { type: 'evilAura', pbase: 315, dur: 15 } },
    awakenMag: { skn: '覺醒・真死神收割', cd: 68, chance: 0.70, dmg: [15, 76], db: 1050, ele: 'none', sec: { type: 'bleed', tick: 3, d: 420, dur: 15, pbase: 325 } },
    // 正版《天堂R》頂樓生態（npc.bin 10043..10054）：鐮刀死神的監視者 ＋ 1F～10F 頭目幻影分身群（會使用各樓層招牌技能）
    mobs: [
      { id: 'dom_mob_watcher',   n: '鐮刀死神的監視者', alias: '鐮刀死神的監視者', hasOwnWeaponFx: true, img: 'assets/icons/monsters/鐮刀死神的監視者.png', lv: 101, hp: 62000, ac: -100, dr: 44, mr: 265, exp: 25000, dmg: [5, 128], db: 275, hit: 114, e: 'none', race: '惡魔', mag: { skn: '死神監視魔光', cd: 58, chance: 0.50, dmg: [8, 42], db: 400, ele: 'none', sec: { type: 'slow', pbase: 290, dur: 10 } } },
      { id: 'dom_top_jenis',     n: '頂樓・潔尼斯女王', alias: '支配_扭曲的潔尼斯女王', hasOwnWeaponFx: true, img: 'assets/icons/monsters/支配_扭曲的潔尼斯女王.png', lv: 100, hp: 56000, ac: -98, dr: 44, mr: 260, exp: 23500, dmg: [4, 120], db: 260, hit: 112, e: 'earth', race: '惡魔', mag: { skn: '幻影劇毒領域', cd: 60, chance: 0.45, dmg: [7, 36], db: 360, ele: 'earth', sec: { type: 'poison', tick: 3, d: 220, dur: 12, pbase: 285 } } },
      { id: 'dom_top_phantom',   n: '頂樓・幻象眼魔',   alias: '支配_不幸的幻象眼魔',   hasOwnWeaponFx: true, img: 'assets/icons/monsters/支配_不幸的幻象眼魔.png',   lv: 100, hp: 56000, ac: -98, dr: 44, mr: 270, exp: 23800, dmg: [4, 118], db: 258, hit: 113, e: 'wind', race: '惡魔', magic: true, mag: { skn: '幻影魔眼死光', cd: 58, chance: 0.48, dmg: [8, 38], db: 390, ele: 'wind', sec: { type: 'stone', pbase: 285 } } },
      { id: 'dom_top_vampire',   n: '頂樓・吸血鬼',     alias: '支配_恐怖的吸血鬼',     img: 'assets/icons/monsters/支配_恐怖的吸血鬼.png',     lv: 100, hp: 58000, ac: -99, dr: 44, mr: 265, exp: 24000, dmg: [4, 124], db: 268, hit: 113, e: 'fire', race: '不死', mag: { skn: '幻影血月噬魂', cd: 60, chance: 0.45, dmg: [8, 38], db: 385, ele: 'fire', sec: { type: 'bleed', tick: 3, d: 240, dur: 12, pbase: 288 } } },
      { id: 'dom_top_zombie',    n: '頂樓・殭屍王',     alias: '支配_死亡的殭屍王',     img: 'assets/icons/monsters/支配_死亡的殭屍王.png',     lv: 101, hp: 61000, ac: -100, dr: 44, mr: 262, exp: 24500, dmg: [5, 130], db: 278, hit: 114, e: 'earth', race: '不死', mag: { skn: '幻影邪靈爆發', cd: 62, chance: 0.45, dmg: [8, 40], db: 400, ele: 'earth' } },
      { id: 'dom_top_panther',   n: '頂樓・地獄黑豹',   alias: '支配_地獄的黑豹',       hasOwnWeaponFx: true, img: 'assets/icons/monsters/支配_地獄的黑豹.png',       lv: 101, hp: 60000, ac: -100, dr: 44, mr: 268, exp: 24800, dmg: [5, 132], db: 282, hit: 115, e: 'fire', race: '惡魔', mag: { skn: '幻影地獄連爪', cd: 55, chance: 0.48, dmg: [8, 40], db: 410, ele: 'fire' } },
      { id: 'dom_top_mummy',     n: '頂樓・木乃伊王',   alias: '支配_不死的木乃伊王',   hasOwnWeaponFx: true, img: 'assets/icons/monsters/支配_不死的木乃伊王.png',   lv: 101, hp: 62000, ac: -101, dr: 44, mr: 272, exp: 25000, dmg: [5, 132], db: 285, hit: 115, e: 'earth', race: '不死', mag: { skn: '幻影法老詛咒', cd: 62, chance: 0.45, dmg: [8, 40], db: 415, ele: 'earth', sec: { type: 'slow', pbase: 290, dur: 12 } } },
      { id: 'dom_top_iris',      n: '頂樓・艾莉絲',     alias: '支配_殘忍的艾莉絲',     img: 'assets/icons/monsters/支配_殘忍的艾莉絲.png',     lv: 101, hp: 61500, ac: -101, dr: 44, mr: 276, exp: 25200, dmg: [5, 134], db: 288, hit: 116, e: 'water', race: '惡魔', mag: { skn: '幻影冰錐雨', cd: 56, chance: 0.48, dmg: [8, 42], db: 425, ele: 'water', sec: { type: 'freeze', pbase: 292 } } },
      { id: 'dom_top_vander',    n: '頂樓・騎士范德',   alias: '支配_闇黑的騎士范德',   hasOwnWeaponFx: true, img: 'assets/icons/monsters/支配_闇黑的騎士范德.png',   lv: 102, hp: 65000, ac: -103, dr: 44, mr: 278, exp: 25800, dmg: [5, 138], db: 295, hit: 117, e: 'none', race: '惡魔', mag: { skn: '幻影闇黑重斬', cd: 56, chance: 0.48, dmg: [9, 44], db: 440, ele: 'none', sec: { type: 'armorBreak', pbase: 295, dur: 12 } } },
      { id: 'dom_top_lich',      n: '頂樓・不滅巫妖',   alias: '支配_不滅的巫妖',       hasOwnWeaponFx: true, img: 'assets/icons/monsters/支配_不滅的巫妖.png',       lv: 102, hp: 64000, ac: -102, dr: 44, mr: 290, exp: 26200, dmg: [4, 132], db: 290, hit: 118, e: 'wind', race: '不死', magic: true, mag: { skn: '幻影審判之雷', cd: 54, chance: 0.52, dmg: [9, 46], db: 460, ele: 'wind', sec: { type: 'paralyze', pbase: 295 } } },
      { id: 'dom_top_ugnus',     n: '頂樓・烏格奴斯',   alias: '支配_傲慢的烏格奴斯',   img: 'assets/icons/monsters/支配_傲慢的烏格奴斯.png',   lv: 102, hp: 68000, ac: -104, dr: 44, mr: 285, exp: 27000, dmg: [5, 144], db: 308, hit: 119, e: 'fire', race: '惡魔', mag: { skn: '幻影破甲貫穿矛', cd: 54, chance: 0.50, dmg: [10, 48], db: 480, ele: 'fire', sec: { type: 'armorBreak', pbase: 298, dur: 12 } } }
    ]
  }
];

const DOMINANCE_FLOOR_BY_MAP = {};
DOMINANCE_FLOORS.forEach(f => { DOMINANCE_FLOOR_BY_MAP[f.mapId] = f; });

// 羅安（覺醒的殘渣製作）終局高難度鍛造清單（結合全系統稀有終局素材與億元級金幣）
const ROAN_RECIPES = [
  {
    tab: 'refine', id: 'mat_awaken_remnant', cnt: 1, tag: '殘渣提煉', gold: 1000000, batchAll: true,
    req: [{ id: 'mat_faded_awaken_remnant', cnt: 20 }],
    desc: '將 20 個褪色覺醒的殘渣與 100 萬金幣提煉為 1 個純粹的覺醒的殘渣。'
  },
  {
    tab: 'refine', id: 'item_dom_top_scroll', cnt: 1, tag: '頂樓門票', gold: 3000000,
    req: [
      { id: 'mat_faded_awaken_remnant', cnt: 15 },
      { id: 'mat_black_blood', cnt: 20 },
      { id: 'sherine_crystal', cnt: 5 }
    ],
    desc: '製作通往支配之塔頂樓【死神祭壇】的空間移動卷軸。'
  },
  {
    tab: 'refine', id: 'item_dom_dream_talisman', cnt: 1, tag: '神話傳送符', gold: 100000000,
    req: [
      { id: 'mat_awaken_remnant', cnt: 120 },
      { id: 'mat_reaper_breath', cnt: 30 },
      { id: 'sherine_crystal_relic', cnt: 50 },
      { id: 'aden_holy_emblem', cnt: 10 },
      { id: 'mat_holy_relic', cnt: 30 },
      { id: 'mat_blackmithril_plate', cnt: 20 }
    ],
    desc: '持有後支配 1F～10F 與頂樓全免券自由出入，且 1F～10F 全樓層皆可瞬間移動！'
  },
  {
    tab: 'gear', id: 'armguard_ugnus', cnt: 1, tag: '神話臂甲', gold: 200000000,
    req: [
      { id: 'mat_awaken_remnant', cnt: 150 },
      { id: 'mat_reaper_breath', cnt: 25 },
      { id: 'sherine_crystal_relic', cnt: 60 },
      { id: 'aden_holy_emblem', cnt: 15 },
      { id: 'mat_valakas_heart', cnt: 5 },
      { id: 'mat_halpas_essence', cnt: 20 },
      { id: 'mat_blackmithril_plate', cnt: 30 }
    ],
    desc: '全職副手神話臂甲（可搭雙手武），高爆擊＋【傲慢破甲】目標 5 秒受全傷害 +14%。'
  },
  {
    tab: 'gear', id: 'ring_dom_morph', cnt: 1, tag: '神話戒指', gold: 250000000,
    req: [
      { id: 'mat_awaken_remnant', cnt: 180 },
      { id: 'mat_reaper_breath', cnt: 35 },
      { id: 'sherine_crystal_relic', cnt: 80 },
      { id: 'aden_holy_emblem', cnt: 20 },
      { id: 'mat_aurakia_essence', cnt: 20 },
      { id: 'mat_halpas_obsession', cnt: 20 },
      { id: 'mat_ken_soul_crystal', cnt: 15 }
    ],
    desc: '攻速 +12%、全異常抗性 +15%、常駐最終全傷害 +8%（死神支配套裝核心部件）。'
  },
  {
    tab: 'gear', id: 'ring_dom_teleport', cnt: 1, tag: '神話戒指', gold: 350000000,
    req: [
      { id: 'acc_116', cnt: 1 },
      { id: 'mat_awaken_remnant', cnt: 220 },
      { id: 'mat_reaper_breath', cnt: 55 },
      { id: 'sherine_crystal_relic', cnt: 100 },
      { id: 'aden_holy_emblem', cnt: 25 },
      { id: 'mat_aurakia_essence', cnt: 15 },
      { id: 'mat_ken_soul_crystal', cnt: 20 }
    ],
    desc: '【困難升級】由傳送控制戒指昇華！背包攜帶即繼承手動瞬移必出 BOSS，並使在線與離線掛機遇王率 ×2.0；穿戴再享 AC-2、HP+120、MR+10、全命中+3。'
  },
  {
    tab: 'gear', id: 'blt_reaper_mythic', cnt: 1, tag: '神話腰帶', gold: 350000000,
    req: [
      { id: 'mat_awaken_remnant', cnt: 220 },
      { id: 'mat_reaper_breath', cnt: 60 },
      { id: 'sherine_crystal_relic', cnt: 100 },
      { id: 'aden_holy_emblem', cnt: 25 },
      { id: 'mat_halpas_heart', cnt: 5 },
      { id: 'mat_antharas_heart', cnt: 5 },
      { id: 'mat_blackmithril_plate', cnt: 40 }
    ],
    desc: '首件神話腰帶！負重 +600、全六維 +2、HP +350、DR +4、對頭目傷害 +10%。'
  },
  {
    tab: 'gear', id: 'ring_reaper_mythic', cnt: 1, tag: '神話戒指', gold: 500000000,
    req: [
      { id: 'mat_awaken_remnant', cnt: 260 },
      { id: 'mat_reaper_breath', cnt: 80 },
      { id: 'sherine_crystal_relic', cnt: 120 },
      { id: 'aden_holy_emblem', cnt: 30 },
      { id: 'mat_halpas_heart', cnt: 8 },
      { id: 'mat_aurakia_soul', cnt: 8 },
      { id: 'mat_ken_soul_crystal', cnt: 25 }
    ],
    desc: '無視硬皮 6%／無視魔抗 8%、攻擊觸發【死神收割】真傷＋吸取 3% 最大 HP。'
  },
  {
    tab: 'gear', id: 'doll_支配者的真身', cnt: 1, tag: '七階神話娃娃', gold: 1000000000,
    req: [
      { id: 'mat_awaken_remnant', cnt: 350 },
      { id: 'mat_reaper_breath', cnt: 120 },
      { id: 'sherine_crystal_relic', cnt: 180 },
      { id: 'aden_holy_emblem', cnt: 50 },
      { id: 'mat_halpas_heart', cnt: 10 },
      { id: 'mat_aurakia_soul', cnt: 10 },
      { id: 'mat_ken_soul_crystal', cnt: 30 },
      { id: 'mat_antharas_heart', cnt: 3 },
      { id: 'mat_fafurion_heart', cnt: 3 },
      { id: 'mat_lindvior_heart', cnt: 3 },
      { id: 'mat_valakas_heart', cnt: 3 }
    ],
    desc: '終極七階神話娃娃！經驗 +35%、全傷害 +10%、DR +5、【支配者審判】真傷並回血回魔。'
  }
];

let _roanUiTab = 'refine';
let _roanContainerEl = null;

// ============================================================
// 一、前置條件與入場／瞬移判斷（完整相容舊存檔）
// ============================================================
function isDominanceMap(mapKey) {
  return !!(mapKey && DOMINANCE_FLOOR_BY_MAP[mapKey]);
}

function getPrideTowerBestFloor(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p) return 0;
  let f1 = (p.prideRank && p.prideRank.best && Number(p.prideRank.best.floor)) || 0;
  let f2 = (p.prideRankSherine && p.prideRankSherine.best && Number(p.prideRankSherine.best.floor)) || 0;
  return Math.max(p.prideCleared ? 100 : 0, f1, f2);
}

function isPrideTowerCleared(p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p) return false;
  return !!(p.prideCleared || getPrideTowerBestFloor(p) >= 100);
}

function domHasItem(itemId, minCnt, p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  if (!p || !Array.isArray(p.inv)) return false;
  let need = minCnt || 1;
  let sum = 0;
  for (let i = 0; i < p.inv.length; i++) {
    if (p.inv[i] && p.inv[i].id === itemId) sum += (p.inv[i].cnt || 1);
  }
  return sum >= need;
}

function domHasDreamTalisman(p) {
  return domHasItem('item_dom_dream_talisman', 1, p);
}

function domHasFloorTalisman(tier, p) {
  if (domHasDreamTalisman(p)) return true;
  if (!tier) return true;
  return domHasItem('item_pride_dom_' + tier, 1, p);
}

function domCanEnterFloor(mapKey, p) {
  p = p || (typeof player !== 'undefined' ? player : null);
  let cfg = DOMINANCE_FLOOR_BY_MAP[mapKey];
  if (!cfg) return { ok: false, reason: '無效的支配之塔樓層。' };
  if (!isPrideTowerCleared(p)) {
    let best = getPrideTowerBestFloor(p);
    return { ok: false, reason: `尚未通關【傲慢之塔 100F】（目前最高進度：${best} / 100 樓），無法踏入支配之塔！` };
  }
  if (cfg.isTop) {
    let dream = domHasDreamTalisman(p);
    if (!dream && !(p && p.domBeatUgnus)) {
      return { ok: false, reason: '須先擊敗支配 10F【支配・傲慢的烏格奴斯】或持有【夢幻的支配者之塔傳送符】方可挑戰頂樓！' };
    }
    if (!dream && !domHasItem('item_dom_top_scroll', 1, p)) {
      return { ok: false, reason: '缺少【支配之塔頂樓移動卷軸】×1（可於支配 8F～10F 掉落、向羅安製作，或改持夢幻傳送符免券進出）。' };
    }
    return { ok: true, consumeScroll: !dream };
  }
  if (cfg.reqDomTier && !domHasFloorTalisman(cfg.reqDomTier, p)) {
    return { ok: false, reason: `進入【${cfg.name}】需持有【傲慢之塔支配符(${cfg.reqDomTier}F)】或【夢幻的支配者之塔傳送符】！` };
  }
  return { ok: true, consumeScroll: false };
}

function domTeleportBlocked(mapKey, p) {
  let cfg = DOMINANCE_FLOOR_BY_MAP[mapKey];
  if (!cfg) return false;
  if (cfg.isTop) return true;   // 頂樓死神祭壇固定禁止瞬間移動逃王
  if (domHasDreamTalisman(p)) return false;
  return !domHasFloorTalisman(cfg.tpDomTier || 11, p);
}

function domBossSpawnChance(mapKey) {
  let cfg = DOMINANCE_FLOOR_BY_MAP[mapKey];
  if (!cfg) return null;
  return cfg.isTop ? 0.02 : 0.01;
}

// ============================================================
// 二、註冊怪物、地圖、背景、掉落與高清動畫（完整繼承別名目標圖層）
// ============================================================
(function registerDominanceTower() {
  function inheritAnimLayers(name, alias, forceWeaponFx) {
    if (typeof MOB_ANIM_NAMES !== 'undefined') MOB_ANIM_NAMES.add(name);
    let src = alias || name;
    if (typeof MOB_ANIM_ALIAS !== 'undefined' && src !== name) MOB_ANIM_ALIAS[name] = src;

    let isDomHd = src.indexOf('支配_') === 0 || src === '鐮刀死神的監視者';
    if (typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined') {
      if (isDomHd || MOB_ANIM_SPRITE_SHADOW.has(src)) MOB_ANIM_SPRITE_SHADOW.add(name);
    }
    if (typeof MOB_ANIM_BAKED_SHADOW !== 'undefined' && MOB_ANIM_BAKED_SHADOW.has(src)) {
      MOB_ANIM_BAKED_SHADOW.add(name);
    }
    if (typeof MOB_ANIM_WEAPON_FX !== 'undefined') {
      if (forceWeaponFx || MOB_ANIM_WEAPON_FX.has(src)) MOB_ANIM_WEAPON_FX.add(name);
    }
    if (typeof MOB_ANIM_WEAPON_FX2 !== 'undefined' && MOB_ANIM_WEAPON_FX2.has(src)) {
      MOB_ANIM_WEAPON_FX2.add(name);
    }
    if (typeof MOB_ANIM_BIG !== 'undefined' && MOB_ANIM_BIG.has(src)) {
      MOB_ANIM_BIG.add(name);
    }
    if (typeof MOB_ANIM_8DIR !== 'undefined' && MOB_ANIM_8DIR.has(src)) {
      MOB_ANIM_8DIR.add(name);
    }
  }

  function init() {
    if (typeof DB === 'undefined' || !DB.mobs || !DB.maps) return;

    DOMINANCE_FLOORS.forEach(cfg => {
      // 1. 註冊該層正版《天堂R》原生小怪群
      let mapPool = [];
      cfg.mobs.forEach(m => {
        let mobObj = {
          n: m.n, lv: m.lv, s: 'S', beh: '主動',
          race: m.race || '惡魔', e: m.e || 'none', magic: !!m.magic,
          hard: true, noHpCurve: true, noDmgCurve: true, domMob: true, domFloor: cfg.floor,
          hp: m.hp, ac: m.ac, dr: m.dr || 0, mr: m.mr, exp: m.exp,
          goldMin: Math.round(m.lv * 34), goldMax: Math.round(m.lv * 64),
          atkSpd: m.magic ? 1.45 : 1.25, dmg: m.dmg, db: m.db, hit: m.hit
        };
        if (m.img) mobObj.img = m.img;
        if (m.mag) mobObj.mag = m.mag;
        DB.mobs[m.id] = mobObj;
        mapPool.push(m.id);

        // 註冊小怪動畫並嚴格繼承原版影子／武器光效層（0 缺圖）
        inheritAnimLayers(m.n, m.alias, !!m.hasOwnWeaponFx);

        // 小怪專屬掉落（收斂掉率，使覺醒殘渣更具稀缺價值；席琳結晶／遺物席琳結晶一律回歸席琳／瘋狂席琳世界專屬低率掉落）
        if (typeof MOB_DROPS !== 'undefined') {
          let drops = [
            ['mat_faded_awaken_remnant', cfg.isTop ? 5.0 : Number((1.5 + cfg.floor * 0.25).toFixed(2))],
            ['scroll_weapon_b', 0.25],
            ['scroll_armor_b', 0.35]
          ];
          if (cfg.floor >= 8 && !cfg.isTop) drops.push(['item_dom_top_scroll', cfg.floor === 10 ? 2.5 : 1.0]);
          MOB_DROPS[m.n] = drops;
        }
      });

      // 2. 註冊該層支配 BOSS（正版天R高清外觀）
      let bossIcon = `assets/icons/monsters/${cfg.animDir}.png`;
      DB.mobs[cfg.bossId] = {
        hard: true, boss: true, domBoss: true, domAwakened: false, domFloor: cfg.floor,
        domAwakenId: cfg.awakenId, noHpCurve: true, noDmgCurve: true,
        noAutoTeleport: !!cfg.isTop,
        n: cfg.bossName, img: bossIcon,
        lv: cfg.lv, s: 'L', beh: '主動', race: cfg.race, e: cfg.e, magic: !!cfg.magic,
        hp: cfg.hp, ac: cfg.ac, dr: cfg.dr || 0, mr: cfg.mr, exp: cfg.exp,
        goldMin: cfg.gold[0], goldMax: cfg.gold[1],
        atkSpd: cfg.atkSpd, dmg: cfg.dmg, db: cfg.db, hit: cfg.hit,
        mag: cfg.mag, mag2: cfg.mag2
      };
      mapPool.push(cfg.bossId);

      // 3. 註冊該層【覺醒】BOSS（HP×1.45、傷害×1.25、MR+25＋覺醒奧義）
      let awHp = Math.round(cfg.hp * 1.45);
      let awDmg = [cfg.dmg[0], Math.round(cfg.dmg[1] * 1.25)];
      let awDb = Math.round(cfg.db * 1.25);
      DB.mobs[cfg.awakenId] = {
        hard: true, boss: true, domBoss: true, domAwakened: true, domFloor: cfg.floor,
        noHpCurve: true, noDmgCurve: true, noAutoTeleport: true,
        n: cfg.awakenName, img: bossIcon,
        lv: Math.min(105, cfg.lv + 2), s: 'L', beh: '主動', race: cfg.race, e: cfg.e, magic: !!cfg.magic,
        hp: awHp, ac: cfg.ac - 6, dr: Math.round((cfg.dr || 0) * 1.15), mr: cfg.mr + 25, exp: Math.round(cfg.exp * 1.8),
        goldMin: Math.round(cfg.gold[0] * 1.8), goldMax: Math.round(cfg.gold[1] * 2.0),
        atkSpd: Math.max(0.95, Number((cfg.atkSpd * 0.92).toFixed(2))),
        dmg: awDmg, db: awDb, hit: cfg.hit + 8,
        mag: cfg.mag, mag2: cfg.mag2, mag3: cfg.awakenMag
      };

      // 4. 註冊地圖怪物池與背景
      DB.maps[cfg.mapId] = mapPool;
      if (typeof SPECIAL_AREA_BG !== 'undefined') SPECIAL_AREA_BG[cfg.mapId] = cfg.bg;

      // 5. 註冊支配 BOSS 與覺醒 BOSS 動畫（共用 11 組正版天R高清資料夾＋影子＋原版武器/光效層）
      [cfg.animDir, cfg.bossName, cfg.awakenName].forEach(nm => {
        inheritAnimLayers(nm, cfg.animDir, !!cfg.hasWeaponFx);
      });

      // 6. 註冊 BOSS 專屬機率掉落（收斂直掉與殘渣機率；席琳結晶／遺物席琳結晶僅由席琳／瘋狂席琳世界全局低率掉落）
      if (typeof MOB_DROPS !== 'undefined') {
        let bDrops = [
          ['mat_awaken_remnant', cfg.isTop ? 12 : Number((3 + cfg.floor * 0.6).toFixed(1))],
          ['scroll_weapon_b', 4], ['scroll_armor_b', 4]
        ];
        if (cfg.floor >= 7 && cfg.floor < 10) bDrops.push(['item_dom_top_scroll', 15]);
        if (cfg.floor <= 9) bDrops.push(['ring_dom_morph', 0.12 + cfg.floor * 0.02]);
        if (cfg.floor === 10) bDrops.push(['armguard_ugnus', 0.45], ['item_dom_top_scroll', 35]);
        if (cfg.isTop) bDrops.push(['blt_reaper_mythic', 0.45], ['ring_reaper_mythic', 0.3]);
        MOB_DROPS[cfg.bossName] = bDrops;

        let awDrops = [
          ['mat_awaken_remnant', cfg.isTop ? 30 : (14 + cfg.floor)],
          ['scroll_weapon_b', 10], ['scroll_armor_b', 10],
          ['item_quality_protect', 8], ['item_relic_protect', 5]
        ];
        if (cfg.floor >= 6 && cfg.floor < 10) awDrops.push(['item_dom_top_scroll', 35]);
        if (cfg.floor <= 9) awDrops.push(['ring_dom_morph', 0.45 + cfg.floor * 0.06]);
        if (cfg.floor === 10) awDrops.push(['armguard_ugnus', 1.2], ['item_dom_top_scroll', 70]);
        if (cfg.isTop) awDrops.push(['blt_reaper_mythic', 1.2], ['ring_reaper_mythic', 0.9], ['doll_支配者的真身', 0.25]);
        MOB_DROPS[cfg.awakenName] = awDrops;
      }
    });
  }

  init();
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  }
})();

// ============================================================
// 三、覺醒 BOSS 連戰觸發、保底獎勵與演出
// ============================================================
function showDominanceAwakenBanner(bossName, floorLabel) {
  try {
    if (typeof document === 'undefined' || !document.body) return;
    let old = document.getElementById('dom-awaken-banner');
    if (old) old.remove();
    let el = document.createElement('div');
    el.id = 'dom-awaken-banner';
    el.style.cssText = [
      'position:fixed;left:50%;top:17%;transform:translateX(-50%);z-index:9999;pointer-events:none;',
      'max-width:640px;width:92%;padding:16px 24px;border-radius:10px;text-align:center;',
      'background:linear-gradient(135deg,rgba(24,8,38,0.97),rgba(112,18,52,0.95),rgba(153,27,27,0.95));',
      'border:2px solid #fb7185;box-shadow:0 0 36px rgba(244,63,94,0.85),inset 0 0 22px rgba(0,0,0,0.65);',
      'color:#fff1f2;transition:opacity 0.6s ease;'
    ].join('');
    el.innerHTML = `
      <div style="font-size:12px;letter-spacing:3px;color:#fda4af;font-weight:bold;">⚡ 支配空間扭曲・覺醒頭目降臨 ⚡</div>
      <div style="font-size:21px;font-weight:900;color:#fde047;margin:5px 0;text-shadow:0 2px 10px #000;">【${bossName}】甦醒於 ${floorLabel}！</div>
      <div style="font-size:12px;color:#fecdd3;">狂暴霸體降臨戰場！擊破必得【侵蝕的裂痕箱】與覺醒殘渣！</div>
    `;
    document.body.appendChild(el);
    setTimeout(() => { if (el) el.style.opacity = '0'; }, 2800);
    setTimeout(() => { if (el && el.parentNode) el.remove(); }, 3500);
  } catch (e) {}
}

// 由 js/05-kill-progression.js killMob 呼叫：處理保底掉落、10F 頂樓解鎖與覺醒連戰排程
function domOnMobKilled(mob, slotIdx) {
  if (!mob || !mob.domBoss || (typeof player !== 'undefined' && player.dead)) return;
  let cfg = DOMINANCE_FLOORS.find(f => f.floor === mob.domFloor);
  if (!cfg) return;

  if (!player.domBossKills || typeof player.domBossKills !== 'object') player.domBossKills = {};
  if (!player.domAwakenPity || typeof player.domAwakenPity !== 'object') player.domAwakenPity = {};
  let fk = String(cfg.floor);

  if (mob.domAwakened) {
    // 擊敗覺醒頭目：100% 必掉褪色覺醒殘渣 2~3 + 侵蝕的裂痕箱 ×1；頂樓另必掉死神的氣息 ×1~2
    player.domBossKills['aw_' + fk] = (player.domBossKills['aw_' + fk] || 0) + 1;
    let fadedCnt = 2 + Math.floor(Math.random() * 2);
    let _isClsDom = !!(typeof player !== 'undefined' && player && player.classicMode);
    let _allowRiftBox = (typeof isWorldDropAllowed !== 'function') || isWorldDropAllowed('item_dom_rift_box', !!mob._sherine, !!(mob._sherine && mob._sherineMad), _isClsDom);
    if (typeof gainItem === 'function') {
      gainItem('mat_faded_awaken_remnant', fadedCnt, true, true);
      if (_allowRiftBox) gainItem('item_dom_rift_box', 1, true, true);
      else if (mob._sherine && !mob._sherineMad && DB.items['mat_awaken_remnant']) gainItem('mat_awaken_remnant', 1, true, true);
    }
    let msg = `⚡【覺醒討伐必得】擊敗 <b class="text-rose-300">${mob.n}</b>，獲得【褪色覺醒的殘渣】×${fadedCnt}` + (_allowRiftBox ? '、【侵蝕的裂痕箱】×1' : (mob._sherine ? '、【完整覺醒的殘渣】×1（開啟🔥瘋狂席琳必得【侵蝕的裂痕箱】）' : '（開啟🔮席琳可得完整殘渣、🔥瘋狂必得裂痕箱）'));
    if (cfg.isTop) {
      let _allowBreath = (typeof isWorldDropAllowed !== 'function') || isWorldDropAllowed('mat_reaper_breath', !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(typeof player !== 'undefined' && player && player.classicMode));
      if (_allowBreath) {
        let bCnt = 1 + (Math.random() < 0.5 ? 1 : 0);
        if (typeof gainItem === 'function') gainItem('mat_reaper_breath', bCnt, true, true);
        msg += `、【死神的氣息】×${bCnt}`;
      } else {
        msg += '（開啟🔥瘋狂席琳可獲得神話關鍵材料【死神的氣息】）';
      }
    }
    logSys(`<span class="text-fuchsia-300 font-bold">${msg}！</span>`);
    return;
  }

  // 擊敗支配頭目：100% 必掉褪色覺醒殘渣 ×1；頂樓另必掉死神的氣息 ×1
  player.domBossKills[fk] = (player.domBossKills[fk] || 0) + 1;
  if (typeof gainItem === 'function') gainItem('mat_faded_awaken_remnant', 1, true, true);
  let baseMsg = `🗼【支配討伐】擊敗 <b class="text-purple-300">${mob.n}</b>，獲得【褪色覺醒的殘渣】×1`;
  if (cfg.isTop) {
    let _allowBreath = (typeof isWorldDropAllowed !== 'function') || isWorldDropAllowed('mat_reaper_breath', !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(typeof player !== 'undefined' && player && player.classicMode));
    if (_allowBreath) {
      if (typeof gainItem === 'function') gainItem('mat_reaper_breath', 1, true, true);
      baseMsg += '、【死神的氣息】×1';
    } else {
      baseMsg += '（開啟🔥瘋狂席琳可獲得神話關鍵材料【死神的氣息】）';
    }
  }
  logSys(`<span class="text-purple-200 font-bold">${baseMsg}！</span>`);

  // 首次擊敗 10F 烏格奴斯 → 解鎖頂樓死神祭壇
  if (cfg.floor === 10 && !player.domBeatUgnus) {
    player.domBeatUgnus = true;
    logSys('<span class="text-amber-300 font-bold">👑【支配之塔・頂樓開啟】你擊敗了傲慢的烏格奴斯！現在可持【支配之塔頂樓移動卷軸】挑戰頂樓死神祭壇！</span>');
    try { if (typeof syncMapSelectors === 'function') syncMapSelectors(); } catch (e) {}
  }

  // 覺醒判定（20% 機率，或累計 5 次 100% 保底必出）
  let pity = (player.domAwakenPity[fk] || 0) + 1;
  let triggered = (pity >= 5) || (Math.random() < 0.20);
  if (triggered) {
    player.domAwakenPity[fk] = 0;
    state._domAwakenSpawn = { floor: cfg.floor, awakenId: cfg.awakenId, slotIdx: slotIdx, floorName: cfg.name };
  } else {
    player.domAwakenPity[fk] = pity;
    logSys(`<span class="text-slate-400 text-xs">（${cfg.name} 支配空間震盪中——覺醒頭目保底進度：${pity} / 5）</span>`);
  }
}

// 由 js/05-kill-progression.js settleDeadMobs 呼叫：在原槽位立即降臨覺醒頭目
function domSpawnPendingAwakened() {
  if (!state._domAwakenSpawn) return;
  let info = state._domAwakenSpawn;
  state._domAwakenSpawn = null;
  if (!isDominanceMap(mapState.current)) return;
  let base = DB.mobs[info.awakenId];
  if (!base) return;
  let idx = (info.slotIdx >= 0 && info.slotIdx < mapState.mobs.length && !mapState.mobs[info.slotIdx])
    ? info.slotIdx
    : mapState.mobs.findIndex(x => !x);
  if (idx < 0) idx = 1;
  let awMob = {
    ...base, curHp: base.hp, uid: uid(),
    _born: (typeof _mobBornSeq !== 'undefined' ? ++_mobBornSeq : Date.now()),
    _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus()
  };
  mapState.mobs[idx] = awMob;
  if (mapState.spawnAt) mapState.spawnAt[idx] = null;
  if (typeof applySherineBuff === 'function') { try { applySherineBuff(idx); } catch (e) {} }
  if (awMob.hard && typeof initHardSkin === 'function') initHardSkin(awMob);
  if (typeof egOnMobSpawn === 'function') egOnMobSpawn(awMob, mapState.current);
  logCombat(`<span class="text-rose-400 font-bold">⚡ 空間撕裂！【${awMob.n}】挾帶深淵霸體降臨戰場！</span>`, 'enemy');
  if (!state.ff) {
    try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {}
    try { if (typeof vfxBossEntrance === 'function') vfxBossEntrance(awMob, { sub: '⚡ 覺 醒 頭 目 降 臨 ⚡', name: awMob.n }); } catch (e) {}
    showDominanceAwakenBanner(awMob.n, info.floorName || '支配之塔');
    if (typeof renderMobs === 'function') renderMobs();
    if (typeof updateUI === 'function') updateUI();
  }
}

// ============================================================
// 四、開啟【侵蝕的裂痕箱】
// ============================================================
function openDomRiftBox(item, count = 1) {
  if (!item || count <= 0) return;
  let d = DB.items[item.id];
  let n = Math.min(count, item.cnt || 1);
  let totalGold = 0, gains = {};
  let addGain = (id, c) => { if (!c) return; gains[id] = (gains[id] || 0) + c; };
  const panaceas = ['panacea_str', 'panacea_dex', 'panacea_con', 'panacea_int', 'panacea_wis', 'panacea_cha'];
  const mythicPool = ['blt_reaper_mythic', 'ring_reaper_mythic', 'ring_dom_morph', 'armguard_ugnus'];
  for (let k = 0; k < n; k++) {
    totalGold += 3000000 + Math.floor(Math.random() * 5000001);             // 300萬～800萬金幣
    addGain('mat_faded_awaken_remnant', 1 + Math.floor(Math.random() * 2)); // 1～2 褪色覺醒的殘渣
    if (Math.random() < 0.15) addGain('mat_awaken_remnant', 1);            // 15% 完整覺醒的殘渣
    if (Math.random() < 0.25) addGain(Math.random() < 0.5 ? 'scroll_weapon_b' : 'scroll_armor_b', 1);
    if (Math.random() < 0.20) addGain('item_quality_protect', 1);          // 20% 侏儒守護符
    if (Math.random() < 0.12) addGain('item_relic_protect', 1);            // 12% 亞丁王室護符
    if (Math.random() < 0.15) addGain('item_dom_top_scroll', 1);           // 15% 支配頂樓卷軸
    if (Math.random() < 0.12 && DB.items['pure_panacea']) addGain('pure_panacea', 1);
    else if (Math.random() < 0.06) addGain(panaceas[Math.floor(Math.random() * panaceas.length)], 1);
    if (Math.random() < 0.025) addGain(mythicPool[Math.floor(Math.random() * mythicPool.length)], 1);
  }
  item.cnt -= n;
  if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);
  player.gold += totalGold;
  let parts = [`金幣 ${totalGold.toLocaleString()}`];
  for (let gid in gains) {
    if (DB.items[gid]) {
      gainItem(gid, gains[gid], true, true);
      parts.push(`${DB.items[gid].n} ×${gains[gid]}`);
    }
  }
  logSys(`🗼 開啟了 <span class="${(d && d.c) || 'text-fuchsia-300'} font-bold">${(d && d.n) || '侵蝕的裂痕箱'}</span> ×${n}，獲得：${parts.join('、')}！`);
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  let _m = (typeof document !== 'undefined') ? document.getElementById('item-modal') : null;
  if (_m && !_m.classList.contains('hidden') && typeof closeModal === 'function') closeModal();
}

// ============================================================
// 五、快速進入支配之塔樓層（由傲慢 1 樓「支配者的裂痕」NPC 觸發；不列於右上角快速傳送下拉）
// ============================================================
function enterDominanceFloor(mapKey) {
  let check = domCanEnterFloor(mapKey, player);
  if (!check.ok) {
    if (typeof alertSysMsg === 'function') alertSysMsg(check.reason);
    else logSys(`<span class="text-red-400 font-bold">${check.reason}</span>`);
    return false;
  }
  if (typeof closeNpcInteraction === 'function') { try { closeNpcInteraction(); } catch (e) {} }
  let sel = (typeof document !== 'undefined') ? document.getElementById('map-select') : null;
  if (sel) {
    let hasOpt = sel.options && Array.prototype.some.call(sel.options, o => o && o.value === mapKey);
    if (!hasOpt) {
      let o = document.createElement('option');
      let cfg = DOMINANCE_FLOOR_BY_MAP[mapKey];
      o.value = mapKey;
      o.textContent = (cfg && cfg.name) || mapKey;
      sel.appendChild(o);
    }
    sel.value = mapKey;
  }
  if (typeof changeMap === 'function') changeMap(false);
  if (typeof updatePrideFloorIndicator === 'function') updatePrideFloorIndicator();
  return true;
}

// ============================================================
// 六、傲慢之塔 1 樓：「支配者的裂痕」總覽入口面板
// ============================================================
function renderDominanceEntrance(container) {
  let cleared = isPrideTowerCleared(player);
  let bestFloor = getPrideTowerBestFloor(player);
  let hasDream = domHasDreamTalisman(player);
  let fadedCnt = (player.inv || []).filter(i => i.id === 'mat_faded_awaken_remnant').reduce((s, i) => s + (i.cnt || 1), 0);
  let awakenCnt = (player.inv || []).filter(i => i.id === 'mat_awaken_remnant').reduce((s, i) => s + (i.cnt || 1), 0);
  let breathCnt = (player.inv || []).filter(i => i.id === 'mat_reaper_breath').reduce((s, i) => s + (i.cnt || 1), 0);
  let scrollCnt = (player.inv || []).filter(i => i.id === 'item_dom_top_scroll').reduce((s, i) => s + (i.cnt || 1), 0);

  let statusBanner = cleared
    ? `<div class="p-2.5 rounded-lg border border-fuchsia-500/60 bg-fuchsia-950/50 text-xs text-fuchsia-100 flex flex-wrap items-center justify-between gap-2">
         <div>✅ <b class="text-amber-300">傲慢之塔 100F 挑戰已通關</b>——支配者的空間裂痕已為你敞開！${hasDream ? ' <span class="text-amber-300 font-bold">✨【夢幻傳送符生效中・全層免券直達＆可瞬移】</span>' : ''}</div>
         <div class="text-[11px] text-slate-300">褪色殘渣 <b class="text-purple-300">${fadedCnt}</b>｜覺醒殘渣 <b class="text-fuchsia-300">${awakenCnt}</b>｜死神氣息 <b class="text-rose-300">${breathCnt}</b>｜頂樓卷軸 <b class="text-amber-300">${scrollCnt}</b></div>
       </div>`
    : `<div class="p-3 rounded-lg border border-rose-500/70 bg-rose-950/60 text-xs text-rose-100">
         <div class="font-bold text-rose-300 text-sm mb-1">🔒 支配之塔尚未解鎖（前置條件：傲慢之塔挑戰通關）</div>
         <div>請先由「傲慢之塔入口」挑戰並擊敗 <b>100 樓【邪惡的鐮刀死神】</b>，方能開啟通往支配之塔的空間裂痕。</div>
         <div class="mt-1 text-amber-300 font-bold">目前傲慢之塔最高進度：${bestFloor} / 100 樓</div>
       </div>`;

  let cards = DOMINANCE_FLOORS.map(cfg => {
    let chk = domCanEnterFloor(cfg.mapId, player);
    let pity = (player.domAwakenPity && player.domAwakenPity[String(cfg.floor)]) || 0;
    let mobPreview = cfg.mobs.slice(0, 4).map(m => m.n).join('、') + (cfg.mobs.length > 4 ? ` 等 ${cfg.mobs.length} 種` : '');
    let reqText = cfg.isTop
      ? (hasDream ? '✨ 夢幻傳送符免券' : ((player.domBeatUgnus ? '✅ 已破 10F' : '🔒 需先破 10F 烏格奴斯') + ' ＋ 頂樓卷軸 ×1'))
      : (cfg.reqDomTier
          ? (domHasFloorTalisman(cfg.reqDomTier, player)
              ? `<span class="text-emerald-300">✅ 持有支配符(${cfg.reqDomTier}F)${hasDream ? '/夢幻符' : ''}</span>`
              : `<span class="text-rose-300">🔒 需 傲慢之塔支配符(${cfg.reqDomTier}F)</span>`)
          : '<span class="text-emerald-300">✅ 傲慢100F通關即開放</span>');
    let btn = chk.ok
      ? `<button onclick="enterDominanceFloor('${cfg.mapId}')" class="btn px-2.5 py-1 text-xs ${cfg.isTop ? 'bg-rose-800 hover:bg-rose-700 border-rose-500' : 'bg-fuchsia-900 hover:bg-fuchsia-800 border-fuchsia-500'} text-white font-bold shrink-0">進入</button>`
      : `<button disabled class="btn px-2.5 py-1 text-xs bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed shrink-0">未解鎖</button>`;

    return `
      <div class="flex items-center justify-between gap-2.5 p-2 rounded-lg border ${chk.ok ? (cfg.isTop ? 'border-rose-500/60 bg-rose-950/35' : 'border-purple-700/50 bg-slate-900/80') : 'border-slate-800 bg-slate-950/60 opacity-75'}">
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="assets/icons/monsters/${cfg.animDir}.png" class="w-11 h-11 object-contain rounded bg-slate-950/80 border border-slate-700 shrink-0" alt="${cfg.bossName}">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-bold text-sm ${cfg.isTop ? 'text-rose-300' : 'text-fuchsia-200'}">${cfg.name}</span>
              <span class="text-[11px] text-amber-300">Lv.${cfg.lv}</span>
              <span class="text-[11px] text-slate-200 truncate">${cfg.bossName}</span>
            </div>
            <div class="text-[10px] text-slate-400 truncate mt-0.5">出沒：${mobPreview}</div>
            <div class="text-[11px] flex flex-wrap gap-x-2.5 gap-y-0.5 mt-0.5">
              <span>${reqText}</span>
              <span class="text-purple-300">⚡覺醒保底：${pity}/5</span>
            </div>
          </div>
        </div>
        ${btn}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="flex flex-col gap-2.5 text-sm">
      <div class="text-xs text-slate-300 leading-relaxed">
        空間裂隙另一端的終局高塔（Lv86～105），完整還原《天堂R》1F～10F 與頂樓怪物生態。擊敗各層支配頭目有 <b>20% 機率（5 次保底必出）</b>立即召喚更狂暴的<span class="text-rose-300 font-bold">【覺醒頭目】</span>連戰！
      </div>
      ${statusBanner}
      <div class="grid grid-cols-1 gap-1.5 max-h-[340px] overflow-y-auto pr-1">${cards}</div>
    </div>
  `;
}

// ============================================================
// 七、NPC「羅安（覺醒的殘渣製作）」鍛造與兌換介面（即時切換分頁）
// ============================================================
function roanCountItem(itemId) {
  return (player.inv || []).filter(i => i && i.id === itemId).reduce((s, i) => s + (i.cnt || 1), 0);
}

function _roanReq(rec) {
  return (typeof classicResolveReqList === 'function') ? classicResolveReqList(rec.req) : rec.req;
}

function roanCanCraft(recipe) {
  if (!recipe || !DB.items[recipe.id]) return { ok: false, reason: '配方無效' };
  if ((player.gold || 0) < (recipe.gold || 0)) return { ok: false, reason: '金幣不足' };
  for (let r of _roanReq(recipe)) {
    let unlockedHave = (player.inv || []).reduce((sum, it) => sum + (it && it.id === r.id && !it.lock ? (it.cnt || 1) : 0), 0);
    if (unlockedHave < r.cnt) {
      let itemName = DB.items[r.id] ? DB.items[r.id].n : r.id;
      let anyInInvOrEq = (player.inv || []).some(it => it && it.id === r.id)
        || (player.eq && Object.values(player.eq).some(e => e && e.id === r.id));
      if (anyInInvOrEq) {
        return { ok: false, reason: `請先將【${itemName}】卸下並解除鎖定後放於背包中再製作` };
      }
      return { ok: false, reason: `缺少 ${itemName}` };
    }
  }
  return { ok: true };
}

function roanConsumeItem(itemId, qty) {
  let left = qty;
  for (let i = player.inv.length - 1; i >= 0 && left > 0; i--) {
    let it = player.inv[i];
    if (!it || it.id !== itemId || it.lock) continue;
    let take = Math.min(left, it.cnt || 1);
    if ((it.cnt || 1) > take) it.cnt -= take;
    else player.inv.splice(i, 1);
    left -= take;
  }
}

function _roanTargetContainer() {
  if (_roanContainerEl && _roanContainerEl.isConnected !== false) return _roanContainerEl;
  if (typeof document === 'undefined') return null;
  return document.getElementById('interaction-content') || document.getElementById('npc-interaction-content');
}

function roanCraft(idx, craftAll = false) {
  let rec = ROAN_RECIPES[idx];
  if (!rec) return false;
  let reqs = _roanReq(rec);
  let times = 1;
  if (craftAll && rec.batchAll) {
    let maxT = Infinity;
    for (let r of reqs) {
      let have = roanCountItem(r.id);
      maxT = Math.min(maxT, Math.floor(have / r.cnt));
    }
    if (rec.gold > 0) maxT = Math.min(maxT, Math.floor((player.gold || 0) / rec.gold));
    times = Math.max(0, maxT);
    if (times <= 0) {
      logSys('<span class="text-red-400">材料或金幣不足，無法提煉。</span>');
      return false;
    }
  } else {
    let chk = roanCanCraft(rec);
    if (!chk.ok) {
      logSys(`<span class="text-red-400">無法製作【${DB.items[rec.id].n}】：${chk.reason}。</span>`);
      return false;
    }
  }
  if (rec.gold > 0) player.gold -= rec.gold * times;
  reqs.forEach(r => roanConsumeItem(r.id, r.cnt * times));
  gainItem(rec.id, (rec.cnt || 1) * times, true, true);
  logSys(`<span class="text-fuchsia-300 font-bold">🔨【羅安・覺醒鑄造】成功製作了【${DB.items[rec.id].n}】×${(rec.cnt || 1) * times}！</span>`);
  if (typeof renderTabs === 'function') renderTabs();
  if (typeof updateUI === 'function') updateUI();
  if (typeof saveGame === 'function') saveGame();
  let box = _roanTargetContainer();
  if (box) renderRoanCraftUI(box);
  return true;
}

function setRoanTab(tab) {
  _roanUiTab = tab;
  let box = _roanTargetContainer();
  if (box) renderRoanCraftUI(box);
}

function renderRoanCraftUI(container) {
  if (container) _roanContainerEl = container;
  let target = container || _roanTargetContainer();
  if (!target) return;

  let isClassic = (typeof isClassicDeSherine === 'function' && isClassicDeSherine());
  let fadedCnt = roanCountItem('mat_faded_awaken_remnant');
  let awakenCnt = roanCountItem('mat_awaken_remnant');
  let breathCnt = roanCountItem('mat_reaper_breath');
  let coreLabel = isClassic ? '傳說精粹' : '遺物結晶';
  let coreCls = isClassic ? 'text-amber-300' : 'text-violet-300';
  let coreCnt = isClassic ? roanCountItem('mat_grade_legend_core') : roanCountItem('sherine_crystal_relic');
  let emblemCnt = roanCountItem('aden_holy_emblem');

  let tabBtn = (k, label) => {
    let act = _roanUiTab === k;
    return `<button type="button" onclick="setRoanTab('${k}')" class="btn px-3 py-1.5 text-xs font-bold ${act ? 'bg-fuchsia-800 border-fuchsia-400 text-white' : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'}">${label}</button>`;
  };

  let listHtml = ROAN_RECIPES.map((rec, idx) => {
    if (rec.tab !== _roanUiTab) return '';
    let itemDef = DB.items[rec.id];
    if (!itemDef) return '';
    let chk = roanCanCraft(rec);
    let iconUrl = (typeof getIconUrl === 'function') ? getIconUrl(itemDef) : '';
    let reqChips = _roanReq(rec).map(r => {
      let have = roanCountItem(r.id);
      let ok = have >= r.cnt;
      let nm = DB.items[r.id] ? DB.items[r.id].n : r.id;
      return `<span class="inline-block px-1.5 py-0.5 rounded border ${ok ? 'border-emerald-600/60 bg-emerald-950/50 text-emerald-300' : 'border-rose-700/60 bg-rose-950/40 text-rose-300'}">${nm} ${have}/${r.cnt}</span>`;
    });
    if (rec.gold > 0) {
      let gOk = (player.gold || 0) >= rec.gold;
      reqChips.push(`<span class="inline-block px-1.5 py-0.5 rounded border ${gOk ? 'border-amber-600/60 bg-amber-950/50 text-amber-300' : 'border-rose-700/60 bg-rose-950/40 text-rose-300'}">金幣 ${rec.gold.toLocaleString()}</span>`);
    }
    let batchBtn = (rec.batchAll && chk.ok)
      ? `<button type="button" onclick="roanCraft(${idx}, true)" class="btn px-2.5 py-1 text-xs bg-purple-800 hover:bg-purple-700 border-purple-400 text-purple-100 font-bold">全部提煉</button>`
      : '';

    return `
      <div class="flex items-start justify-between gap-3 p-2.5 rounded-lg border border-slate-700/80 bg-slate-900/85">
        <div class="flex items-start gap-2.5 min-w-0">
          ${iconUrl ? `<img src="${iconUrl}" class="w-11 h-11 object-contain rounded bg-slate-950/90 border border-slate-700 shrink-0 mt-0.5">` : ''}
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-bold text-sm ${itemDef.mythic ? 'c-mythic' : 'text-amber-200'}">${itemDef.n}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded bg-fuchsia-950 border border-fuchsia-600/50 text-fuchsia-200">${rec.tag}</span>
            </div>
            <div class="text-[11px] text-slate-300 mt-0.5">${rec.desc}</div>
            <div class="text-[11px] flex flex-wrap gap-1 mt-1.5">${reqChips.join('')}</div>
          </div>
        </div>
        <div class="flex flex-col gap-1 shrink-0 mt-0.5">
          <button type="button" onclick="roanCraft(${idx}, false)" ${chk.ok ? '' : 'disabled'} class="btn px-3 py-1.5 text-xs font-bold ${chk.ok ? 'bg-fuchsia-800 hover:bg-fuchsia-700 border-fuchsia-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'}">製作</button>
          ${batchBtn}
        </div>
      </div>
    `;
  }).join('');

  target.innerHTML = `
    <div class="flex flex-col gap-3 p-1 text-sm">
      <div class="p-3 rounded-lg border border-fuchsia-600/50 bg-gradient-to-r from-slate-900 via-fuchsia-950/50 to-slate-900">
        <div class="font-bold text-fuchsia-200 text-base">🔮 羅安 — 覺醒的殘渣製作</div>
        <div class="text-xs text-slate-300 mt-1">「想鑄造凌駕凡俗的支配神話裝，絕非易事——必須匯聚大量覺醒殘渣、死神氣息、${isClassic ? '傳說神兵精粹' : '遺物席琳結晶'}、亞丁聖徽與各大終局頭目核心！」</div>
        <div class="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs">
          <span>褪色殘渣：<b class="text-purple-300">${fadedCnt}</b></span>
          <span>覺醒殘渣：<b class="text-fuchsia-300">${awakenCnt}</b></span>
          <span>死神氣息：<b class="text-rose-300">${breathCnt}</b></span>
          <span>${coreLabel}：<b class="${coreCls}">${coreCnt}</b></span>
          <span>亞丁聖徽：<b class="text-sky-300">${emblemCnt}</b></span>
          <span>金幣：<b class="text-amber-300">${(player.gold || 0).toLocaleString()}</b></span>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        ${tabBtn('refine', '✨ 殘渣提煉／傳送符')}
        ${tabBtn('gear', '👑 神話飾品／臂甲／娃娃')}
      </div>
      <div class="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">${listHtml}</div>
    </div>
  `;
}
