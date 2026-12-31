/* 放置天堂：神話開端 — 百科全書核心引擎（v4.36a 全面修復版：11 大分頁＋零破圖＋零英文代碼＋雙向掉落＋AND/OR 篩選＋鍛造解說） */
(function () {
  if (typeof window._wikiRestoreTimers === 'function') window._wikiRestoreTimers();

  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmtNum = n => (Number(n) || 0).toLocaleString('zh-Hant');
  const fmtGold = n => {
    n = Number(n) || 0;
    if (n >= 1e8) return (n / 1e8).toFixed(n % 1e8 === 0 ? 0 : 1) + ' 億';
    if (n >= 1e4) return (n / 1e4).toFixed(n % 1e4 === 0 ? 0 : 1) + ' 萬';
    return fmtNum(n);
  };

  // ==================== 通用資產路徑（確保在 wiki/ 子目錄永遠補上 ../） ====================
  function wikiAssetUrl(u) {
    if (!u || typeof u !== 'string') return '';
    if (/^(?:\.\.\/|\/|https?:|data:)/i.test(u)) return u;
    return '../' + u.replace(/^\.\//, '');
  }

  const CLS_NAMES = {
    royal: '王族', knight: '騎士', elf: '妖精', mage: '法師',
    dark: '黑暗妖精', dragon: '龍騎士', illusion: '幻術士', warrior: '戰士', fencer: '劍士'
  };
  const CLS_ORDER = ['royal', 'knight', 'elf', 'mage', 'dark', 'dragon', 'illusion', 'warrior', 'fencer'];
  const SLOT_NAMES = {
    wpn: '武器', shield: '盾牌/臂甲', helm: '頭盔', armor: '盔甲', shin: '脛甲',
    tshirt: 'T恤', cloak: '斗篷', gloves: '手套', boots: '長靴', amulet: '項鍊',
    ear: '耳環', ring: '戒指', belt: '腰帶', eye: '魔眼', totem: '圖騰', doll: '魔法娃娃', arrow: '箭矢'
  };
  const ELE_NAMES = {
    fire: '火', water: '水', wind: '風', earth: '地', dark: '闇', light: '光', holy: '聖', poison: '毒'
  };
  const STAT_LABELS = {
    ac: 'AC', dr: '傷害減免', mr: '魔防 MR', er: '遠閃 ER',
    mhp: '最大 HP', mmp: '最大 MP', hpR: '回血', mpR: '回魔',
    extraDmg: '額外傷害', extraHit: '額外命中', dmgBonus: '額外傷害', hit: '命中',
    meleeDmg: '近距離傷害', meleeHit: '近距離命中', rangedDmg: '遠距離傷害', rangedHit: '遠距離命中',
    magicDmg: '魔法傷害', magicHit: '魔法命中', sp: '魔攻 SP', extraMp: '魔攻 SP',
    str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '精神', cha: '魅力',
    weight: '負重上限', weightCap: '負重上限', atkSpdPct: '攻擊速度', moveSpdPct: '移動速度',
    resFire: '火抗', resWater: '水抗', resWind: '風抗', resEarth: '地抗',
    crit: '爆擊率', mcrit: '近戰爆擊', rcrit: '遠距爆擊', magicCrit: '魔法爆擊',
    dodge: '閃避率', lifesteal: '吸血'
  };

  function gradeOfRate(pct) {
    const r = Number(pct) || 0;
    if (r >= 15) return { label: '高', cls: 'w-b-high', rank: 4 };
    if (r >= 3)  return { label: '中', cls: 'w-b-mid',  rank: 3 };
    if (r >= 0.5) return { label: '低', cls: 'w-b-low',  rank: 2 };
    return { label: '極低', cls: 'w-b-rare', rank: 1 };
  }

  function itemIcon(it) {
    if (!it) return '';
    const u = typeof getIconUrl === 'function' ? getIconUrl(it, false) : '';
    return wikiAssetUrl(u);
  }

  function skillIcon(sk) {
    if (!sk) return '';
    const u = typeof getIconUrl === 'function' ? getIconUrl(sk, true) : ('assets/icons/skills/' + (sk.ico || sk.n || '') + '.png');
    return wikiAssetUrl(u);
  }

  function pickAnimFrame(dirKey) {
    if (typeof ANIM_MANIFEST === 'undefined' || !ANIM_MANIFEST) return '';
    const ent = ANIM_MANIFEST[dirKey];
    if (!ent) return '';
    const encoded = dirKey.split('/').map(seg => encodeURIComponent(seg)).join('/');
    if (ent['idle_'] > 0) return wikiAssetUrl(encoded + '/idle_0.png');
    if (ent['d5/idle_'] > 0) return wikiAssetUrl(encoded + '/d5/idle_0.png');
    if (ent['d0/idle_'] > 0) return wikiAssetUrl(encoded + '/d0/idle_0.png');
    if (ent['walk_'] > 0) return wikiAssetUrl(encoded + '/walk_0.png');
    if (ent['d5/walk_'] > 0) return wikiAssetUrl(encoded + '/d5/walk_0.png');
    if (ent['d0/walk_'] > 0) return wikiAssetUrl(encoded + '/d0/walk_0.png');
    // 任意首個非陰影/非特效幀
    for (const pfx of Object.keys(ent)) {
      if (ent[pfx] > 0 && !/_s_$|_w\d?_$|effect/.test(pfx)) {
        return wikiAssetUrl(encoded + '/' + pfx + '0.png');
      }
    }
    return '';
  }

  function mobIcon(m) {
    if (!m) return '';
    const n = typeof m === 'string' ? m : (m.n || '');
    if (!n) return '';
    let u = pickAnimFrame('assets/anim/' + n);
    if (u) return u;
    if (typeof MOB_ANIM_ALIAS !== 'undefined' && MOB_ANIM_ALIAS && MOB_ANIM_ALIAS[n]) {
      u = pickAnimFrame('assets/anim/' + MOB_ANIM_ALIAS[n]);
      if (u) return u;
    }
    return '';
  }

  function renderAtlasThumbHtml(dirKey, boxSize) {
    if (!dirKey || typeof ATLAS_MANIFEST === 'undefined' || !ATLAS_MANIFEST) return '';
    const ent = ATLAS_MANIFEST[dirKey];
    if (!ent || !Array.isArray(ent.p) || !ent.p.length || !ent.s) return '';
    const pref = ['idle_', 'sword1_idle_', 'd5/idle_', 'd0/idle_', 'walk_', 'sword1_walk_', 'd5/walk_', 'd0/walk_'];
    let seq = null;
    for (const k of pref) { if (ent.s[k]) { seq = ent.s[k]; break; } }
    if (!seq) {
      for (const k of Object.keys(ent.s)) {
        if (!/_s_$|_w\d?_$|effect/.test(k)) { seq = ent.s[k]; break; }
      }
    }
    if (!seq) return '';
    const [sheetIdx, startSlot] = seq;
    const sheet = ent.p[sheetIdx] || ent.p[0];
    if (!sheet) return '';
    const [file, cols, cw, ch] = sheet;
    const col = startSlot % cols;
    const row = Math.floor(startSlot / cols);
    const sz = boxSize || 54;
    const scale = Math.min(sz / Math.max(1, cw), sz / Math.max(1, ch));
    const encoded = dirKey.split('/').map(seg => encodeURIComponent(seg)).join('/');
    const url = wikiAssetUrl(encoded + '/' + encodeURIComponent(file));
    return `<div style="width:${cw}px;height:${ch}px;background-image:url('${url}');background-position:-${col * cw}px -${row * ch}px;background-repeat:no-repeat;transform:scale(${scale.toFixed(4)});transform-origin:center center;image-rendering:pixelated;flex:0 0 auto;"></div>`;
  }

  function morphThumbInfo(f) {
    if (!f) return null;
    const base = f.morphBase || f.n;
    // 優先使用 WebP 雪碧圖（避免對已封裝成 Atlas 的目錄發送散裝 PNG 404 請求）
    const atlasCandidates = [
      'assets/morphanim/' + base,
      'assets/classanim/' + base,
      'assets/anim/' + base
    ];
    try {
      if (typeof lrMorphPreviewSource === 'function') {
        const info = lrMorphPreviewSource(f, typeof player !== 'undefined' ? player : null);
        if (info && info.thumb) {
          const m = decodeURIComponent(info.thumb).match(/(assets\/(?:morphanim|classanim|anim)\/[^/]+)\//);
          if (m && m[1]) atlasCandidates.unshift(m[1]);
          for (const dk of atlasCandidates) {
            const html = renderAtlasThumbHtml(dk, 54);
            if (html) return { atlasHtml: html };
          }
          return {
            src: wikiAssetUrl(info.thumb),
            fallback: info.fallbackThumb ? wikiAssetUrl(info.fallbackThumb) : ''
          };
        }
      }
    } catch (e) {}
    for (const dk of atlasCandidates) {
      const html = renderAtlasThumbHtml(dk, 54);
      if (html) return { atlasHtml: html };
    }
    const u = pickAnimFrame('assets/morphanim/' + base) || pickAnimFrame('assets/anim/' + base);
    return u ? { src: u, fallback: '' } : null;
  }

  function reqText(req) {
    if (!req || req === 'all') return '全職業';
    return String(req).split(',').map(k => CLS_NAMES[k.trim()] || k.trim()).join('、');
  }

  // 過濾非遊戲出沒怪物／內部測試怪／攻城建築／樓梯
  function isHiddenMob(id, m) {
    if (!m || !m.n) return true;
    if (m.race === '建築') return true;
    if (/^(siege_|troll|esti_|aton_|julian_|ovi_|joe_|senis_)/i.test(id)) return true;
    if (/城門$|守護塔$|往上層的樓梯/.test(m.n)) return true;
    return false;
  }

  // 過濾純內部武器／遺物觸發用假技能（無職業歸屬、無技能書、無圖示）
  const INTERNAL_PROC_SKILL_IDS = new Set([
    'sk_fireball_burst', 'sk_darkwave', 'sk_relic_stun', 'sk_relic_freeze',
    'sk_relic_paralyze', 'sk_relic_silence', 'sk_relic_slow', 'sk_relic_stone',
    'sk_relic_broken', 'sk_holy_lightning', 'sk_demon_kiss', 'sk_revenge_spike',
    'sk_earth_collapse'
  ]);

  function formatSkillEffectObj(obj) {
    if (!obj || typeof obj !== 'object') return '';
    const parts = [];
    Object.keys(obj).forEach(k => {
      const v = obj[k];
      if (v == null || v === false || v === 0) return;
      if (k === 'ac') { parts.push(`防禦 AC ${v > 0 ? '-' + v : '+' + Math.abs(v)}`); return; }
      if (k === 'dur') { parts.push(`持續 ${v} 秒`); return; }
      const lbl = STAT_LABELS[k];
      if (lbl) {
        const suffix = /Pct$|crit|dodge|lifesteal/i.test(k) ? '%' : '';
        parts.push(`${lbl} ${v > 0 ? '+' : ''}${v}${suffix}`);
      }
    });
    return parts.join('、');
  }

  function formatSkillDesc(sk) {
    if (!sk) return '';
    if (typeof sk.desc === 'string' && sk.desc.trim()) return sk.desc.trim();
    if (typeof sk.d === 'string' && sk.d.trim()) return sk.d.trim();

    const parts = [];
    if (sk.d && typeof sk.d === 'object') {
      const s = formatSkillEffectObj(sk.d);
      if (s) parts.push(s);
    }
    if (sk.eff && typeof sk.eff === 'object') {
      const s = formatSkillEffectObj(sk.eff);
      if (s && !parts.includes(s)) parts.push(s);
    }
    if (sk.type === 'heal') {
      if (sk.healDice && Array.isArray(sk.healDice)) {
        parts.push(`恢復量 ${sk.healDice[0]}d${sk.healDice[1]}${sk.healBase ? ' + ' + sk.healBase : ''}（受智力與魔攻加成）`);
      } else {
        parts.push('恢復角色生命值');
      }
    } else if (sk.type === 'atk') {
      const ele = sk.ele && ELE_NAMES[sk.ele] ? `${ELE_NAMES[sk.ele]}屬性` : '';
      const scope = sk.aoe ? '範圍' : '單體';
      if (sk.valDice && Array.isArray(sk.valDice)) {
        parts.push(`${ele}${scope}魔法攻擊（基礎 ${sk.valDice[0]}d${sk.valDice[1]}${sk.valBase ? ' + ' + sk.valBase : ''}）`);
      } else if (sk.mult) {
        parts.push(`${ele}${scope}技能攻擊（威力倍率 ×${sk.mult}）`);
      } else {
        parts.push(`${ele}${scope}攻擊技能`);
      }
    } else if (sk.type === 'buff' && !parts.length) {
      parts.push('施放增益強化狀態');
    } else if (sk.type === 'passive' && !parts.length) {
      parts.push('常駐被動能力強化');
    } else if (sk.type === 'summon' && !parts.length) {
      parts.push('召喚精靈或魔物協同作戰');
    }
    if (sk.dur && !parts.some(p => p.includes('持續'))) parts.push(`持續 ${sk.dur} 秒`);
    if (sk.aoe && !parts.some(p => p.includes('範圍'))) parts.push('範圍效果');
    if (parts.length) return parts.join('・');
    if (typeof sk.msg === 'string' && sk.msg.trim()) return sk.msg.trim();
    return '職業專屬魔法與戰鬥技能';
  }

  // ==================== 地圖中文對照表（補齊所有副本／巢穴／傲慢之塔樓層） ====================
  const EXTRA_MAP_NAMES = {
    // 經典固定王室與隱藏區域
    antaras_lair: '安塔瑞斯棲息地（固定點・30分冷卻）',
    antharas_lair: '安塔瑞斯棲息地（副本王座）',
    fafurion_lair: '法利昂棲息地（固定點・30分冷卻）',
    valakas_lair: '巴拉卡斯棲息地（固定點・30分冷卻）',
    sandworm_lair: '風木沙漠・沙蟲巢穴',
    zeros_lair: '龍之谷深處・傑羅斯領域',
    dark_dragon_1f: '闇龍地監 1 樓',
    dark_dragon_2f: '闇龍地監 2 樓',
    rasta_silent_hall: '沉默的拉斯塔巴德・迴廊',
    rasta_giltas_throne: '沉默的拉斯塔巴德・吉爾塔斯王座（每日 1 次）',
    elder_room: '拉斯塔巴德・長老之室',
    dark_elf_sanctuary: '黑暗妖精聖地',
    cursed_dark_elf_sanctuary: '受詛咒的黑暗妖精聖地',
    collapsed_elder_council_hall: '崩壞的長老會議廳',
    windwood_dungeon: '風木地監',
    oblivion_travel: '遺忘之島航線',
    oblivion_island: '遺忘之島',
    // 象牙塔隱藏實驗室與封印地
    hidden_lab_nolife: '象牙塔・無生命實驗室',
    hidden_lab_darkmagic: '象牙塔・暗黑魔法實驗室',
    hidden_seal_spirit: '象牙塔・精靈封印地',
    hidden_seal_monster: '象牙塔・怪物封印地',
    hidden_seal_demon: '象牙塔・惡魔封印地',
    hidden_antqueen: '隱藏巨蟻洞窟',
    // 六龍副本巢穴與王座
    antharas_nest_1: '安塔瑞斯巢穴 1 層',
    antharas_nest_2: '安塔瑞斯巢穴 2 層',
    antharas_nest_3: '安塔瑞斯巢穴 3 層',
    fafurion_nest_1: '法利昂巢穴 1 層',
    fafurion_nest_2: '法利昂巢穴 2 層',
    fafurion_nest_3: '法利昂巢穴 3 層',
    fafurion_lair_raid: '法利昂棲息地（副本王座）',
    lindvior_nest_1: '林德拜爾巢穴 1 層',
    lindvior_nest_2: '林德拜爾巢穴 2 層',
    lindvior_nest_3: '林德拜爾巢穴 3 層',
    lindvior_lair_raid: '林德拜爾棲息地（副本王座）',
    valakas_nest_1: '巴拉卡斯巢穴 1 層',
    valakas_nest_2: '巴拉卡斯巢穴 2 層',
    valakas_nest_3: '巴拉卡斯巢穴 3 層',
    valakas_lair_raid: '巴拉卡斯棲息地（副本王座）',
    halpas_nest_1: '哈爾巴斯巢穴 1 層',
    halpas_nest_2: '哈爾巴斯巢穴 2 層',
    halpas_nest_3: '哈爾巴斯巢穴 3 層',
    halpas_lair_raid: '哈爾巴斯的藏身處（副本王座）',
    aurakia_nest_1: '奧拉奇里亞巢穴 1 層',
    aurakia_nest_2: '奧拉奇里亞巢穴 2 層',
    aurakia_nest_3: '奧拉奇里亞巢穴 3 層',
    aurakia_lair_raid: '奧拉奇里亞的淨化聖壇（副本王座）',
    // 巨蟻女皇副本與反王逆襲
    aq_raid_1: '巨蟻女皇黃金巢穴 1 層',
    aq_raid_2: '巨蟻女皇黃金巢穴 2 層',
    aq_raid_3: '巨蟻女皇黃金巢穴 3 層',
    aq_raid_lair: '巨蟻女皇黃金巢穴・女皇王座',
    ant_queen_raid: '巨蟻女皇黃金巢穴（副本）',
    aden_ken_stage_1: '亞丁王城・反王逆襲 第 1 關',
    aden_ken_stage_2: '亞丁王城・反王逆襲 第 2 關',
    aden_ken_stage_3: '亞丁王城・反王逆襲 第 3 關',
    aden_ken_stage_4: '亞丁王城・反王逆襲 最終關',
    // 攻城戰區域
    giran_outer: '攻城戰・奇岩城（外城）',
    giran_inner: '攻城戰・奇岩城（內城）',
    dwarf_outer: '攻城戰・侏儒城（外城）',
    dwarf_inner: '攻城戰・侏儒城（內城）',
    aden_outer: '攻城戰・亞丁城（外城）',
    aden_inner: '攻城戰・亞丁城（內城）',
    kent_outer: '攻城戰・肯特城（外城）',
    kent_inner: '攻城戰・肯特城（內城）',
    ww_outer: '攻城戰・風木城（外城）',
    ww_inner: '攻城戰・風木城（內城）',
    heine_outer: '攻城戰・海音城（外城）',
    heine_inner: '攻城戰・海音城（內城）',
    wild_egg: '任一野外地圖（攜帶幼龍蛋 20% 觸發）'
  };

  function resolveMapName(mk) {
    if (IDX.mapNameByKey[mk]) return IDX.mapNameByKey[mk];
    const mPride = /^pride_f(\d+)$/i.exec(mk);
    if (mPride) return `傲慢之塔 ${mPride[1]} 樓`;
    return EXTRA_MAP_NAMES[mk] || mk;
  }

  // 套裝英文識別碼 → 正式中文套裝名與效果摘要
  const SET_NAME_ZH = {
    leather: '皮套裝',
    oasis: '歐西斯套裝',
    gnome: '侏儒套裝',
    silver: '銀釘套裝',
    bone: '骷髏套裝',
    steel: '鋼鐵套裝',
    mage: '法師套裝',
    dk: '死亡騎士套裝',
    kurt: '克特套裝',
    mr: '抗魔套裝',
    guard: '守護套裝',
    kinglord: '四大軍王套裝',
    emperor: '冥皇執行套裝',
    demon: '惡魔套裝',
    darkelf: '黑暗妖精套裝',
    kenrauhel: '反王肯恩套裝',
    senis: '賽尼斯套裝',
    reaper_dom: '死神支配套裝',
    ancient_demon: '古代魔神套裝',
    orin: '歐林飾品套裝',
    icequeen_charm: '冰之女王魅力套裝',
    frost: '極寒冰霜套裝',
    priest: '神官套裝',
    bluepirate: '藍色海賊套裝'
  };

  const SET_BONUS_HINT = {
    '皮套裝': '全套額外 AC -1',
    '歐西斯套裝': '全套額外 AC -2',
    '侏儒套裝': '全套額外 AC -2、負重上限提升',
    '銀釘套裝': '全套額外 AC -2、HP 上限提升',
    '骷髏套裝': '全套額外 AC -2、HP +10、HP 恢復提升',
    '鋼鐵套裝': '全套額外 AC -3',
    '法師套裝': '全套 MP 恢復與魔攻強化',
    '死亡騎士套裝': '4 件啟動死亡騎士專屬套裝變身＋AC -10、額傷與攻速強化',
    '克特套裝': '4 件啟動克特專屬套裝變身＋AC -10、高防禦與抗性強化',
    '抗魔套裝': '全套大幅提升魔法防禦 MR',
    '守護套裝': '全套強化防禦 AC 與生命值',
    '四大軍王套裝': '4 件套裝大幅提升近戰輸出、防禦與減傷',
    '惡魔套裝': '4 件啟動惡魔專屬外觀與高攻防屬性',
    '黑暗妖精套裝': '全套強化敏捷、閃避與暴擊輸出',
    '反王肯恩套裝': '4 件啟動反王肯恩套裝變身＋全屬性與傷害強化',
    '賽尼斯套裝': '4 件啟動賽尼斯套裝變身＋魔攻 SP 與回魔大幅強化',
    '死神支配套裝': '全套大幅強化額傷、爆擊、無視硬皮與全抗性',
    '古代魔神套裝': '2/4/6/8 件分段解鎖超高攻防、傷害減免與終局抗性',
    '冰之女王魅力套裝': '3 件套力量 +2、魅力 +2 與寒冰抗性強化',
    '極寒冰霜套裝': '全套水屬性抗性與防禦強化',
    '歐林飾品套裝': '全套魔攻、魔防與 MP 恢復強化',
    '神官套裝': '全套魔防、回魔與治療輔助強化',
    '藍色海賊套裝': '全套防禦與屬性抗性強化'
  };

  // ==================== 資料索引建構（一次性快取） ====================
  const IDX = {
    maps: [],          // [{ key, name, mobs: [mobId] }]
    mapNameByKey: {},
    mobMaps: {},       // mobName -> Set<mapKey>
    mobByName: {},     // mobName -> { id, mob }
    playableMobIds: new Set(),
    dropRows: [],      // [{ mobName, mobLv, mobBoss, itemId, itemName, rate, grade, maps: [mapName] }]
    itemDrops: {},     // itemId -> [{ mobName, mobLv, grade, rank }]
    itemCraft: {},     // itemId -> [{ npcName, townName }]
    craftGroups: [],   // [{ town, npcId, npcName, npcTitle, npcDesc, recipes: [...] }]
    skillBookDrop: {}, // skillId -> [{ bookId, bookName, bookDesc, price }]
    itemShops: {},     // itemId -> [{ townName, npcName, price }]
    relicStones: [],   // 遺物石專屬索引（動態讀取 RELIC_STONE_IDS / RELIC_STONE_META）
    sets: []           // [{ name, items: [{id,it}], bonusHint }]
  };

  function buildIndexes() {
    const db = (typeof DB !== 'undefined' && DB) ? DB : { items: {}, mobs: {}, maps: {}, skills: {}, towns: {}, sets: {} };

    // 1. 完整地圖中文名稱表
    Object.assign(IDX.mapNameByKey, EXTRA_MAP_NAMES);
    if (typeof MAP_CATEGORIES !== 'undefined' && MAP_CATEGORIES) {
      Object.keys(MAP_CATEGORIES).forEach(cat => {
        (MAP_CATEGORIES[cat] || []).forEach(e => {
          if (e && e.v && e.t) IDX.mapNameByKey[e.v] = e.t;
        });
      });
    }
    if (typeof MAP_REGIONS !== 'undefined' && Array.isArray(MAP_REGIONS)) {
      MAP_REGIONS.forEach(reg => {
        (reg.maps || []).forEach(e => {
          if (e && e.v && e.t) IDX.mapNameByKey[e.v] = e.t;
        });
      });
    }
    if (typeof DOMINANCE_FLOORS !== 'undefined' && Array.isArray(DOMINANCE_FLOORS)) {
      DOMINANCE_FLOORS.forEach(f => { if (f && f.mapId) IDX.mapNameByKey[f.mapId] = f.name || f.mapId; });
    }
    if (typeof ABYSS_MAPS !== 'undefined' && Array.isArray(ABYSS_MAPS)) {
      ABYSS_MAPS.forEach(m => { if (m && m.mapId) IDX.mapNameByKey[m.mapId] = m.name || m.mapId; });
    }

    // 2. 地圖與可出沒怪物反查（排除未出沒、攻城建築、樓梯與測試怪）
    Object.keys(db.mobs || {}).forEach(id => {
      const m = db.mobs[id];
      if (isHiddenMob(id, m)) return;
      if (!IDX.mobByName[m.n]) IDX.mobByName[m.n] = { id, mob: m };
    });

    Object.keys(db.maps || {}).forEach(mk => {
      const list = db.maps[mk];
      if (!Array.isArray(list) || !list.length) return;
      const uniq = [...new Set(list.filter(id => !isHiddenMob(id, db.mobs[id])))];
      if (!uniq.length) return;
      const mName = resolveMapName(mk);
      IDX.mapNameByKey[mk] = mName;
      IDX.maps.push({ key: mk, name: mName, mobs: uniq });
      uniq.forEach(mid => {
        const m = db.mobs[mid];
        IDX.playableMobIds.add(mid);
        if (!IDX.mobMaps[m.n]) IDX.mobMaps[m.n] = new Set();
        IDX.mobMaps[m.n].add(mk);
      });
    });

    // 補充觸發型特殊頭目出沒資訊（讓這些實際可打的隱藏 BOSS 留在怪物圖鑑中）
    const triggerBosses = [
      ['林德拜爾', 'wild_egg'],
      ['卡瑞', 'zone_31'],
      ['巨大飛龍王', 'dragon_valley'],
      ['魔族暗殺團', 'zone_38']
    ];
    triggerBosses.forEach(([mobName, mk]) => {
      if (!IDX.mobMaps[mobName]) IDX.mobMaps[mobName] = new Set();
      IDX.mobMaps[mobName].add(mk);
      const hit = IDX.mobByName[mobName];
      if (hit) IDX.playableMobIds.add(hit.id);
    });

    // 地圖依中文名自然排序（讓「傲慢之塔 1 樓、2 樓...」依數字順排）
    IDX.maps.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant', { numeric: true }));

    // 3. 掉落雙向索引（只收錄真實存在於遊戲地圖／觸發頭目的怪物）
    const seenDrop = new Map();
    const addDropRow = (mobName, itemId, ratePct, mapHint) => {
      const it = db.items[itemId];
      if (!it || !it.n) return;
      const info = IDX.mobByName[mobName];
      // 若怪物完全不在任何遊戲地圖或觸發頭目清單中，跳過未啟用代碼怪
      const mks = IDX.mobMaps[mobName] ? [...IDX.mobMaps[mobName]] : [];
      if (!mks.length && !mapHint) return;
      const key = mobName + '|' + itemId;
      const lv = (info && info.mob && info.mob.lv) || 0;
      const isBoss = !!(info && info.mob && info.mob.boss);
      const g = gradeOfRate(ratePct);
      let row = seenDrop.get(key);
      if (!row) {
        const mapNames = mks.map(k => resolveMapName(k));
        if (mapHint && !mapNames.includes(mapHint)) mapNames.push(mapHint);
        row = {
          mobName, mobLv: lv, mobBoss: isBoss,
          itemId, itemName: it.n,
          rate: ratePct, grade: g, maps: mapNames
        };
        seenDrop.set(key, row);
        IDX.dropRows.push(row);
      } else {
        if (ratePct > row.rate) { row.rate = ratePct; row.grade = g; }
        if (mapHint && !row.maps.includes(mapHint)) row.maps.push(mapHint);
      }
    };

    // 合併主掉落表 MOB_DROPS 與 6 張獨立職業／記憶／暗黑掉落表，確保戰士／劍士／龍騎士／幻術士／黑妖掉落 100% 可查
    const dropTables = [];
    if (typeof MOB_DROPS !== 'undefined' && MOB_DROPS) dropTables.push(MOB_DROPS);
    if (typeof DARK_WEAPON_DROPS !== 'undefined' && DARK_WEAPON_DROPS) dropTables.push(DARK_WEAPON_DROPS);
    if (typeof DRAGON_DROPS !== 'undefined' && DRAGON_DROPS) dropTables.push(DRAGON_DROPS);
    if (typeof WARRIOR_DROPS !== 'undefined' && WARRIOR_DROPS) dropTables.push(WARRIOR_DROPS);
    if (typeof FENCER_DROPS !== 'undefined' && FENCER_DROPS) dropTables.push(FENCER_DROPS);
    if (typeof MEM_DROPS !== 'undefined' && MEM_DROPS) dropTables.push(MEM_DROPS);
    if (typeof DARK_CRYSTAL_DROPS !== 'undefined' && DARK_CRYSTAL_DROPS) dropTables.push(DARK_CRYSTAL_DROPS);
    dropTables.forEach(tbl => {
      Object.keys(tbl).forEach(mobName => {
        (tbl[mobName] || []).forEach(ent => {
          if (Array.isArray(ent) && ent[0]) addDropRow(mobName, ent[0], Number(ent[1]) || 0);
        });
      });
    });
    if (typeof lrGetMapBossSkillDrops === 'function') {
      IDX.maps.forEach(mp => {
        mp.mobs.forEach(mid => {
          const m = db.mobs[mid];
          if (!m || !m.boss) return;
          try {
            const list = lrGetMapBossSkillDrops(mp.key, m) || [];
            list.forEach(d => {
              if (d && d.itemId) addDropRow(m.n, d.itemId, (Number(d.rate) || 0) * 100, mp.name);
            });
          } catch (e) {}
        });
      });
    }

    IDX.dropRows.forEach(r => {
      if (!IDX.itemDrops[r.itemId]) IDX.itemDrops[r.itemId] = [];
      IDX.itemDrops[r.itemId].push({ mobName: r.mobName, mobLv: r.mobLv, grade: r.grade, rank: r.grade.rank });
    });
    Object.keys(IDX.itemDrops).forEach(id => {
      IDX.itemDrops[id].sort((a, b) => b.rank - a.rank || a.mobLv - b.mobLv);
    });

    // 4. 套裝索引（合併 DB.sets 正式中文名與 it.set，避免英文鍵與重複組）
    const setByName = new Map();
    const addSetItem = (setName, itemId) => {
      const it = db.items[itemId];
      if (!it || !it.n) return;
      if (!setByName.has(setName)) {
        setByName.set(setName, { name: setName, items: [], seen: new Set(), bonusHint: SET_BONUS_HINT[setName] || '' });
      }
      const grp = setByName.get(setName);
      if (!grp.seen.has(itemId)) {
        grp.seen.add(itemId);
        grp.items.push({ id: itemId, it });
      }
    };
    Object.values(db.sets || {}).forEach(s => {
      if (!s || !s.n || !Array.isArray(s.items)) return;
      const canonical = s.n === '反王套裝' ? '反王肯恩套裝' : s.n;
      s.items.forEach(id => addSetItem(canonical, id));
    });
    Object.keys(db.items || {}).forEach(id => {
      const it = db.items[id];
      if (!it || !it.set) return;
      const zhName = SET_NAME_ZH[it.set] || it.set;
      addSetItem(zhName, id);
    });
    IDX.sets = [...setByName.values()].filter(g => g.items.length > 0);

    // 5. 技能書對應技能索引（同時相容 it.sk 與 it.learn）
    Object.keys(db.items || {}).forEach(id => {
      const it = db.items[id];
      const skId = it && (it.sk || it.learn);
      if (!skId) return;
      if (!IDX.skillBookDrop[skId]) IDX.skillBookDrop[skId] = [];
      IDX.skillBookDrop[skId].push({
        bookId: id,
        bookName: it.n || '',
        bookDesc: typeof it.d === 'string' ? it.d.trim() : '',
        price: it.p || 0
      });
    });

    // 5b. 遺物石專屬索引（讀取 44-relic-stones.js RELIC_STONE_IDS / RELIC_STONE_META）
    IDX.relicStones = [];
    const _rsMobDropFallback = {};
    if (typeof MOB_DROPS !== 'undefined' && MOB_DROPS) {
      Object.keys(MOB_DROPS).forEach(mobName => {
        (MOB_DROPS[mobName] || []).forEach(ent => {
          if (!Array.isArray(ent) || !ent[0]) return;
          const id = ent[0];
          const rate = Number(ent[1]) || 0;
          if (!_rsMobDropFallback[id]) _rsMobDropFallback[id] = [];
          if (!_rsMobDropFallback[id].some(x => x.mobName === mobName)) {
            const info = IDX.mobByName[mobName];
            const g = gradeOfRate(rate);
            _rsMobDropFallback[id].push({
              mobName,
              mobLv: (info && info.mob && info.mob.lv) || 0,
              grade: g,
              rank: g.rank,
              isSpecial: true
            });
          }
        });
      });
    }
    const _rsSpecialFallback = {
      relic_fireegg_orb:           [{ mobName: '恐怖的火炎蛋', mobLv: 0 }],
      relic_cerberus_pin:          [{ mobName: '恐怖的地獄犬', mobLv: 0 }],
      relic_genie_wishes:          [{ mobName: '恐怖的伊弗利特', mobLv: 0 }],
      relic_ken_darksoul_signet:   [{ mobName: '【闇魂】反王肯恩（亞丁闇魂討伐）', mobLv: 0 }],
      relic_senis_darksoul_orb:    [{ mobName: '【闇魂】魔女賽尼斯（亞丁闇魂討伐）', mobLv: 0 }],
      relic_kurt_darksoul_shield:  [{ mobName: '【闇魂】黑騎士隊長・克特（亞丁闇魂討伐）', mobLv: 0 }],
      relic_antharas_mad_fang:     [{ mobName: '被侵蝕的瘋狂安塔瑞斯（地龍副本）', mobLv: 0 }],
      relic_antharas_mad_heart:    [{ mobName: '被侵蝕的瘋狂安塔瑞斯（地龍副本）', mobLv: 0 }],
      relic_fafurion_mad_heart:    [{ mobName: '被侵蝕的瘋狂法利昂（水龍副本）', mobLv: 0 }],
      relic_lindvior_mad_crest:    [{ mobName: '被侵蝕的瘋狂林德拜爾（風龍副本）', mobLv: 0 }],
      relic_valakas_mad_jaw:       [{ mobName: '被侵蝕的瘋狂巴拉卡斯（火龍副本）', mobLv: 0 }],
      relic_halpas_void_fang:      [{ mobName: '毀滅的闇龍・哈爾巴斯（闇龍副本）', mobLv: 0 }],
      relic_aurakia_radiant_wing:  [{ mobName: '狂亂的光龍・奧拉奇里亞（光龍副本）', mobLv: 0 }],
      relic_antqueen_gold_shell:   [{ mobName: '【覺醒】黃金巨蟻女皇（覺醒蟻洞）', mobLv: 0 }],
      relic_giantwyvern_blaze_claw:[{ mobName: '巨大飛龍王（飛龍王討伐）', mobLv: 0 }],
      relic_balrog_inferno_heart:  [{ mobName: '炎魔・煉獄真身(最終)（炎魔要塞）', mobLv: 0 }],
      relic_giltas_abyss_eye:      [{ mobName: '吉爾塔斯・滅世真身(最終)（滅世討伐）', mobLv: 0 }],
      relic_sr_kyuubi_wand:        [{ mobName: '白面金毛九尾狐・殺生石', mobLv: 0 }]
    };
    if (typeof RELIC_STONE_IDS !== 'undefined' && Array.isArray(RELIC_STONE_IDS) && typeof RELIC_STONE_META !== 'undefined') {
      RELIC_STONE_IDS.forEach(id => {
        const meta = RELIC_STONE_META[id];
        const it = db.items && db.items[id];
        if (!meta || !it) return;
        let sc50 = null, sc70 = null, eff50 = [], eff70 = [];
        try {
          if (typeof rsComputeScaledStone === 'function' && typeof rsFormatStoneBriefEffects === 'function') {
            sc50 = rsComputeScaledStone({ id, relicPowerPct: 50, relicStar: 0 });
            sc70 = rsComputeScaledStone({ id, relicPowerPct: 50, relicStar: 3 });
            eff50 = rsFormatStoneBriefEffects(sc50) || [];
            eff70 = rsFormatStoneBriefEffects(sc70) || [];
          }
        } catch (e) {}
        const statKeys = new Set();
        if (sc50 && sc50.stats) Object.keys(sc50.stats).forEach(k => { if (sc50.stats[k]) statKeys.add(k); });
        if (sc50 && sc50.vampPct > 0) statKeys.add('vampPct');
        if (sc50 && sc50.raceDmg) statKeys.add('raceDmg');
        if (sc50 && sc50.eleDmg) statKeys.add('eleDmg');
        if (sc50 && sc50.specials) {
          if (sc50.specials.hardSkinPenPct) statKeys.add('hardSkinPenPct');
          if (sc50.specials.spellIgnoreMrPct) statKeys.add('spellIgnoreMrPct');
          if (sc50.specials.comboForceCritChance) statKeys.add('mcrit');
        }
        let drops = IDX.itemDrops[id] || [];
        if (!drops.length && _rsMobDropFallback[id] && _rsMobDropFallback[id].length) {
          drops = _rsMobDropFallback[id].slice().sort((a, b) => b.rank - a.rank || a.mobLv - b.mobLv);
        } else if (!drops.length && _rsSpecialFallback[id]) {
          drops = _rsSpecialFallback[id].map(x => ({ mobName: x.mobName, mobLv: x.mobLv, grade: { label: '副本/討伐', cls: 'w-b-mythic', rank: 9 }, rank: 9, isFallback: true }));
        }
        const isExclusive = !!(meta.exclusiveTargets && meta.exclusiveTargets.length > 0);
        const tm = typeof rsTierMeta === 'function' ? rsTierMeta(meta.tier) : { tag: 'T' + (meta.tier || 1), label: 'T' + (meta.tier || 1) };
        const searchText = [
          meta.stoneName || it.n || '',
          meta.origName || '',
          (meta.exclusiveNames || []).join(' '),
          meta.slotLabel || '',
          tm.tag, tm.label,
          eff50.join(' '),
          eff70.join(' '),
          drops.slice(0, 8).map(d => d.mobName).join(' '),
          meta.origDesc || ''
        ].join(' ').toLowerCase();
        IDX.relicStones.push({
          id,
          name: meta.stoneName || it.n || id,
          origName: meta.origName || '',
          origDesc: typeof meta.origDesc === 'string' ? meta.origDesc.trim() : '',
          tier: Number(meta.tier) || 1,
          origType: meta.origType || 'arm',
          origSlot: meta.origSlot || 'armor',
          slotLabel: meta.slotLabel || '裝備',
          isExclusive,
          exclusiveNames: meta.exclusiveNames || [],
          eff50,
          eff70,
          statKeys,
          drops,
          icon: itemIcon(it),
          searchText
        });
      });
    }

    // 6. NPC 所在村莊表、商店索引（從 DB.towns 與共用 SHOP_LISTS 讀取）與完整製作菜單
    const npcTownMap = {};
    const npcMeta = {};
    const shopLists = (typeof SHOP_LISTS !== 'undefined' && SHOP_LISTS) ? SHOP_LISTS : {};
    Object.values(db.towns || {}).forEach(town => {
      if (!town || !Array.isArray(town.npcs)) return;
      const tLabel = town.n || '城鎮工坊';
      town.npcs.forEach(npc => {
        if (!npc || !npc.id) return;
        npcTownMap[npc.id] = tLabel;
        npcMeta[npc.id] = npc;
        const rawShop = Array.isArray(npc.items) ? npc.items : (Array.isArray(shopLists[npc.id]) ? shopLists[npc.id] : (npc.type === 'shop' ? (shopLists.default || []) : []));
        rawShop.forEach(itemId => {
          if (!IDX.itemShops[itemId]) IDX.itemShops[itemId] = [];
          if (!IDX.itemShops[itemId].some(s => s.npcName === (npc.n || npc.id) && s.townName === tLabel)) {
            IDX.itemShops[itemId].push({
              townName: tLabel,
              npcName: npc.n || npc.id,
              price: (db.items[itemId] && db.items[itemId].p) || 0
            });
          }
        });
      });
    });

    const pushGroup = (town, npcId, npcName, npcTitle, npcDesc, recipes) => {
      if (!recipes || !recipes.length) return;
      const clean = [];
      recipes.forEach(r => {
        const resId = r.result || r.id || r.itemId;
        const it = db.items[resId];
        const resName = (it && it.n) || r.name;
        if (!resName) return;
        const reqs = [];
        if (r.src) {
          const srcIt = db.items[r.src];
          reqs.push({ id: r.src, name: (r.srcName || (srcIt && srcIt.n) || '') + '（+7以上）', cnt: 1 });
        }
        let gold = r.gold || 0;
        (r.req || r.mats || r.materials || []).forEach(q => {
          if (!q || !q.id) return;
          if (q.id === 'gold') { gold += (q.cnt || q.qty || 0); return; }
          const qIt = db.items[q.id];
          reqs.push({ id: q.id, name: (qIt && qIt.n) || q.name || '', cnt: q.cnt || q.qty || 1 });
        });
        const extraDesc = r.desc || r.tag || '';
        clean.push({ resultId: resId, resultName: resName, cnt: r.cnt || 1, gold, req: reqs.filter(x => x.name), desc: extraDesc });
        if (resId) {
          if (!IDX.itemCraft[resId]) IDX.itemCraft[resId] = [];
          if (!IDX.itemCraft[resId].some(x => x.npcName === npcName)) {
            IDX.itemCraft[resId].push({ npcName, townName: town });
          }
        }
      });
      if (clean.length) IDX.craftGroups.push({ town, npcId, npcName, npcTitle, npcDesc, recipes: clean });
    };

    if (typeof CRAFT_RECIPES !== 'undefined' && CRAFT_RECIPES) {
      Object.keys(CRAFT_RECIPES).forEach(nid => {
        const meta = npcMeta[nid];
        if (!meta || !meta.n) return; // 不列出沒有正式中文 NPC 的空代碼
        const town = npcTownMap[nid] || '亞丁大陸';
        pushGroup(town, nid, meta.n, meta.title || '工坊製作', meta.d || '', CRAFT_RECIPES[nid]);
      });
    }
    if (typeof DEMONKING_RECIPES !== 'undefined' && Array.isArray(DEMONKING_RECIPES)) {
      const m = npcMeta.npc_flame_shadow || {};
      const extraMats = (typeof DEMONKING_COMMON_MATS !== 'undefined' && Array.isArray(DEMONKING_COMMON_MATS)) ? DEMONKING_COMMON_MATS : [];
      const merged = DEMONKING_RECIPES.map(r => ({ ...r, mats: [...extraMats], desc: '消耗 +7 以上對應惡魔武器升級為惡魔王武器' }));
      pushGroup(npcTownMap.npc_flame_shadow || '炎魔謁見所', 'npc_flame_shadow_dk', (m.n || '炎魔的影子') + '（惡魔王武器）', '高階魔族武器鍛造',
        '以 +7 以上惡魔武器搭配火焰之影核心素材，進階鍛造惡魔王系列武器。', merged);
    }
    if (typeof LUMIEL_RECIPES !== 'undefined' && Array.isArray(LUMIEL_RECIPES)) {
      const m = npcMeta.npc_lumiel || {};
      pushGroup(npcTownMap.npc_lumiel || '海音城鎮', 'npc_lumiel', m.n || '琉米埃爾', '神聖執行團改造',
        '消耗 +7 以上戰士團頭盔／斗篷，繼承強化值與詞綴升級為神聖執行團裝備。', LUMIEL_RECIPES);
    }
    if (typeof MYSTICWAND_RECIPES !== 'undefined' && Array.isArray(MYSTICWAND_RECIPES)) {
      const m = npcMeta.npc_mystic_mage || {};
      const extraMats = (typeof MYSTICWAND_COMMON_MATS !== 'undefined' && Array.isArray(MYSTICWAND_COMMON_MATS)) ? MYSTICWAND_COMMON_MATS : [];
      const merged = MYSTICWAND_RECIPES.map(r => ({ ...r, mats: [...extraMats], desc: '消耗 +7 以上原魔杖進階改造' }));
      pushGroup(npcTownMap.npc_mystic_mage || '象牙塔入口', 'npc_mystic_mage', m.n || '神秘的魔法師', '魔杖進階改造',
        '將 +7 以上瑪那魔杖與鋼鐵瑪那魔杖改造為進階高魔攻法杖。', merged);
    }
    if (typeof SLAYER_RECIPES !== 'undefined' && Array.isArray(SLAYER_RECIPES)) {
      const merged = SLAYER_RECIPES.map(r => ({ ...r, src: 'arm_69', srcName: '抗魔法鏈甲', desc: '消耗 +7 以上抗魔法鏈甲與古老鎧甲鍛造屠龍甲' }));
      pushGroup('威頓村', 'npc_slayer_craft', '屠龍甲鍛造工坊', '屠龍系列防具',
        '以 +7 以上抗魔法鏈甲搭配古老鎧甲與 1,000 萬金幣鍛造屠龍者專用防具。', merged);
    }
    if (typeof HEKTOR_RECIPES !== 'undefined' && Array.isArray(HEKTOR_RECIPES)) {
      pushGroup(npcTownMap.npc_hektor || '傲慢之塔入口', 'npc_hektor', '赫克托爾', '燃燒的炎魔要塞工匠',
        (npcMeta.npc_hektor && npcMeta.npc_hektor.d) || '鍛造古代魔神四件套、覺醒版本、英雄／傳說技能自選箱與炎魔變身符。', HEKTOR_RECIPES);
    }
    if (typeof UBUNI_RECIPES !== 'undefined' && Array.isArray(UBUNI_RECIPES)) {
      pushGroup(npcTownMap.npc_ubuni || '傲慢之塔入口', 'npc_ubuni', '烏布尼', '地下神殿聖物製作',
        (npcMeta.npc_ubuni && npcMeta.npc_ubuni.d) || '合成地下神殿移動卷軸、狂信徒→魔神十字架與神話神盾埃癸斯。', UBUNI_RECIPES);
    }
    if (typeof ROAN_RECIPES !== 'undefined' && Array.isArray(ROAN_RECIPES)) {
      pushGroup(npcTownMap.npc_roan || '傲慢之塔入口', 'npc_roan', '羅安', '覺醒的殘渣製作',
        (npcMeta.npc_roan && npcMeta.npc_roan.d) || '鍛造死神支配套裝神話飾品、夢幻支配者傳送符與七階娃娃。', ROAN_RECIPES);
    }
    if (typeof LUDA_RECIPES !== 'undefined' && Array.isArray(LUDA_RECIPES)) {
      pushGroup(npcTownMap.npc_luda || '長老會議廳', 'npc_luda', '盧達', '拉斯塔巴德聖物匠師',
        (npcMeta.npc_luda && npcMeta.npc_luda.d) || '鍛造拉斯塔巴德聖物 0～5 階、吉爾塔斯變身戒指與神話技能自選箱。', LUDA_RECIPES);
    }
    if (typeof AQWK_CRAFT_RECIPES !== 'undefined' && Array.isArray(AQWK_CRAFT_RECIPES)) {
      pushGroup('奇岩城鎮', 'npc_antqueen_raid', '沙丘探勘隊長・安托萬', '女皇／飛龍王秘寶鍛造',
        '以巨蟻女皇甲殼／黃金蜂蠟與巨大飛龍王鱗片鍛造女皇與飛龍王專屬秘寶。', AQWK_CRAFT_RECIPES);
    }
    if (typeof KELUYA_ESSENCE_EXCHANGES !== 'undefined' && Array.isArray(KELUYA_ESSENCE_EXCHANGES)) {
      pushGroup('威頓村', 'npc_keluya_ex', '客盧亞（分解精華兌換）', '武器分解工坊',
        '分解武器提煉精華，兌換神話武器鍛造核心素材。', KELUYA_ESSENCE_EXCHANGES);
    }
  }

  // ==================== 導覽與狀態 ====================
  const NAV_ITEMS = [
    { id: 'home',        group: 'main', ico: '🏠', label: '首頁簡介', short: '首頁' },
    { id: 'classes',     group: 'main', ico: '🛡️', label: '職業與任務', short: '職業' },
    { id: 'skills',      group: 'main', ico: '📘', label: '魔法與技能', short: '技能' },
    { id: 'items',       group: 'main', ico: '⚔️', label: '道具裝備', short: '裝備' },
    { id: 'mobs',        group: 'main', ico: '👹', label: '怪物地圖', short: '怪物' },
    { id: 'craft',       group: 'main', ico: '⚒️', label: '製作菜單', short: '製作' },
    { id: 'collections', group: 'main', ico: '📚', label: '收藏圖鑑', short: '收藏' },
    { id: 'pets',        group: 'main', ico: '🐾', label: '寵物＆召喚', short: '寵召' },
    { id: 'story',       group: 'extra', ico: '📖', label: '主線《亞丁編年史》', short: '主線' },
    { id: 'relics',      group: 'extra', ico: '💎', label: '遺物石資料庫', short: '遺物石', highlight: true },
    { id: 'towns',       group: 'extra', ico: '🏘️', label: '城鎮 NPC 與商店', short: '城鎮' },
    { id: 'siege',       group: 'extra', ico: '🏰', label: '攻城戰＆七大城堡', short: '攻城' },
    { id: 'morphs',      group: 'extra', ico: '🦋', label: '變身＆鍛造系統', short: '變身' },
    { id: 'guides',      group: 'extra', ico: '📜', label: '系統公式＆攻略', short: '攻略' },
    { id: 'drops',       group: 'tool',  ico: '🔍', label: '掉落雙向查詢', short: '掉落', highlight: true }
  ];

  const S = {
    page: 'home',
    q: '',
    selClass: 'knight',
    skCls: 'all', skGrade: 'all',
    itCat: 'all', itSub: 'all', itTier: 'all', itSort: 'default', itPage: 1,
    advOpen: false, advMode: 'AND', advClasses: new Set(), advClassMode: 'include_all', advAttrs: new Set(), advSource: 'all', advPreset: '', advRelicOnly: false,
    mobMap: 'ALL', mobBossOnly: false, mobPage: 1,
    craftTown: 'all',
    colTab: 'equip', colSub: '',
    petTab: 'book', petTier: 'all',
    townKey: 'all',
    siegeCastle: 'all',
    morphTab: 'list', morphTier: 'all', morphRole: 'all', forgeSec: 'all',
    dropSort: 'rank', dropDir: -1, dropPage: 1,
    relic: {
      tab: 'search', q: '', tiers: new Set(), exclOnly: false,
      type: 'all', slot: 'all', chips: new Set(), chipMode: 'OR',
      sort: 'tier_desc', view: 'card', page: 1, drawerOpen: false
    }
  };

  function renderNav() {
    const side = document.getElementById('wiki-side-nav');
    const mob = document.getElementById('wiki-mob-nav');
    if (side) {
      let html = '';
      const addGroup = (title, grp) => {
        if (title) html += `<div class="wiki-nav-group">${title}</div>`;
        NAV_ITEMS.filter(x => x.group === grp).forEach(x => {
          html += `<button type="button" class="wiki-nav-btn${x.highlight ? ' highlight' : ''}${S.page === x.id ? ' active' : ''}" onclick="WikiApp.go('${x.id}')"><span class="wiki-nav-ico">${x.ico}</span><span>${x.label}</span></button>`;
        });
      };
      addGroup('', 'main');
      addGroup('神話開端專屬', 'extra');
      addGroup('進階工具', 'tool');
      side.innerHTML = html;
    }
    if (mob) {
      // 手機底部導覽將「掉落查詢」提前至第 2 格，首屏即可一鍵開啟
      const mobOrder = ['home', 'drops', 'relics', 'items', 'skills', 'mobs', 'story', 'towns', 'pets', 'siege', 'craft', 'collections', 'morphs', 'classes', 'guides'];
      const ordered = mobOrder.map(id => NAV_ITEMS.find(x => x.id === id)).filter(Boolean);
      NAV_ITEMS.forEach(x => { if (!ordered.includes(x)) ordered.push(x); });
      mob.innerHTML = ordered.map(x =>
        `<button type="button" class="wiki-mob-btn${x.highlight ? ' highlight' : ''}${S.page === x.id ? ' active' : ''}" onclick="WikiApp.go('${x.id}')"><span class="m-ico">${x.ico}</span><span>${x.short}</span></button>`
      ).join('');
    }
  }

  function setHeader(title, badge) {
    const t = document.getElementById('wiki-page-title');
    const b = document.getElementById('wiki-page-badge');
    if (t) t.textContent = title;
    if (b) { b.textContent = badge || ''; b.classList.toggle('hidden', !badge); }
  }

  // ==================== 1. 首頁簡介 ====================
  function renderHome() {
    setHeader('首頁簡介', '即時同步遊戲資料庫');
    const db = DB || {};
    const itemCnt = Object.values(db.items || {}).filter(it => it && it.n).length;
    const skCnt = Object.keys(db.skills || {}).filter(id => !INTERNAL_PROC_SKILL_IDS.has(id) && db.skills[id] && db.skills[id].n).length;
    const mobCnt = IDX.playableMobIds.size;
    const morphCnt = typeof lrGetAllSelectableMorphs === 'function' ? lrGetAllSelectableMorphs().length : 0;
    const petCnt = typeof PET_BOOK !== 'undefined' ? Object.keys(PET_BOOK).length : 0;
    const storyCnt = typeof STORY_CHAPTERS !== 'undefined' && Array.isArray(STORY_CHAPTERS) ? STORY_CHAPTERS.length : 0;
    const townCnt = Object.keys(db.towns || {}).length;
    const siegeCnt = (typeof window !== 'undefined' && window.SIEGE_GUARD_DATA && window.SIEGE_GUARD_DATA.units) ? Object.keys(window.SIEGE_GUARD_DATA.units).length : 0;
    const verTxt = typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : 'v4.59g';
    const quick = [
      ['drops',   '🔍', '掉落雙向查詢', '怪 ↔ 道具模糊查', true],
      ['relics',  '💎', '遺物石資料庫', `${IDX.relicStones.length} 顆・專屬搜尋`, true],
      ['story',   '📖', '主線《亞丁編年史》', `${storyCnt} 章劇情與稱號獎勵`],
      ['towns',   '🏘️', '城鎮 NPC 與商店', `${townCnt} 座城鎮・含 8 折價`],
      ['siege',   '🏰', '攻城戰＆七大城堡', `${siegeCnt} 種守城兵種配置`],
      ['classes', '🛡️', '職業與任務', '9 大職業・試煉主線'],
      ['skills',  '📘', '魔法與技能', `${skCnt} 種全職業技能`],
      ['items',   '⚔️', '道具裝備', `${itemCnt} 件・進階篩選`],
      ['mobs',    '👹', '怪物地圖', `${IDX.maps.length} 張地圖・BOSS`],
      ['craft',   '⚒️', '製作菜單', `${IDX.craftGroups.length} 位工坊 NPC`],
      ['collections', '📚', '收藏圖鑑', '4 大收集冊加成'],
      ['pets',    '🐾', '寵物＆召喚', `${petCnt} 種寵物・32 召喚獸`],
      ['morphs',  '🦋', '變身＆鍛造', `${morphCnt} 種變身・升階重鑄`],
      ['guides',  '📜', '系統公式', '速度/負重/隱藏王']
    ];
    return `
      <section class="w-hero">
        <div class="w-hero-ico">📖</div>
        <h1>放置天堂：神話開端 百科全書</h1>
        <p style="margin-bottom:6px;"><span class="w-badge w-b-high">版本：${esc(verTxt)}</span></p>
        <p>本百科直接讀取遊戲本體核心資料庫即時生成，涵蓋 <b>9 大職業（含劍士）</b>、<b>${skCnt} 種全職業技能</b>（含 158 種頭目技能書）、<b>主線《亞丁編年史》</b>、<b>城鎮商店</b>、<b>寵物與召喚</b>、<b>攻城七大城堡</b>、<b>神話鍛造與變身圖鑑</b>，以及<b>雙向掉落查詢</b>。</p>
        <div class="w-quick-grid">
          ${quick.map(([id, ico, lbl, sub, gold]) => `
            <button type="button" class="w-quick-card${gold ? ' gold' : ''}" onclick="WikiApp.go('${id}')">
              <span class="q-ico">${ico}</span>
              <span>${lbl}</span>
              <span class="q-sub">${sub}</span>
            </button>`).join('')}
        </div>
        <div class="w-stats-strip">
          <span>道具裝備 <b>${fmtNum(itemCnt)}</b></span>
          <span>技能魔法 <b>${fmtNum(skCnt)}</b></span>
          <span>出沒怪物 <b>${fmtNum(mobCnt)}</b></span>
          <span>變身外觀 <b>${fmtNum(morphCnt)}</b></span>
          <span>掉落條目 <b>${fmtNum(IDX.dropRows.length)}</b></span>
        </div>
      </section>`;
  }

  // ==================== 2. 職業與任務 ====================
  const CLASS_PROFILES = {
    royal:    { icon: '👑', name: '王族', av: '王子', tags: ['血盟領袖', '王者光環', '組隊增益'], desc: '血盟核心與團隊指揮，自帶「王者威儀」全隊物理增傷，並依存活傭兵／寵物數量疊加額外輸出。', quests: ['Lv.15 傑羅試煉：收集紅色頭巾與任務物，換取王族專屬武器與魔法書', 'Lv.30 艾莉亞試煉：取得村民證物與王族徽章', 'Lv.45 瑪沙試煉：收集守護者印記，解鎖王族高階技能', 'Lv.50 試煉：前往大洞穴／魔族神殿完成最終王族試煉'] },
    knight:   { icon: '⚔️', name: '騎士', av: '男騎士', tags: ['高坦度', '勇綠爆發', '反擊屏障'], desc: '攻守兼備的近戰王者，勇敢藥水 ×1.33 二段加速，擁有衝擊之暈、反擊屏障與生存防禦轉傷精通。', quests: ['Lv.15 瑞奇試煉：打倒黑騎士取得契約書換取騎士裝備', 'Lv.30 傑瑞德試煉：通過地下試煉房考驗', 'Lv.45 騎士范德試煉：收集古代遺物換取騎士面甲／長劍', 'Lv.50 試煉：擊敗魔族神殿目標換取死亡騎士級神兵'] },
    elf:      { icon: '🏹', name: '妖精', av: '女妖精', tags: ['四屬性精靈', '弓箭／火劍', '精靈餅乾'], desc: '靈活多變的遠近雙修職業，四屬性（火／水／風／地）路線鮮明；火妖主近戰暴擊、風妖主遠距暴擊、水妖主治癒續航、地妖主防禦轉攻。', quests: ['Lv.15 瑪勒巴試煉：收集精靈羽翼素材', 'Lv.30 達克馬勒試煉：探索妖精森林深處', 'Lv.45 瑪夏試煉：完成四屬性精靈共鳴試煉', 'Lv.50 試煉：大洞穴隱遁者村莊 20% 觸發「魔族暗殺團」取得密封情報書'] },
    mage:     { icon: '🔮', name: '法師', av: '女法師', tags: ['最高施速', '範圍爆發', '究光／聖結界'], desc: '擁有全職最快基礎施法速度（48 次/分）與最強單體／範圍法術，兼具聖結界、究極光裂術、召喚與終極返生術。', quests: ['Lv.15 吉倫試煉：取得食屍鬼與骷髏材料', 'Lv.30 塔拉斯試煉：解鎖法師專屬高魔攻裝備', 'Lv.45 歐林／神秘岩石試煉：取得法師神秘道具', 'Lv.50 試煉：大洞穴隱遁者村莊 20% 觸發「魔族暗殺團」取得間諜報告書'] },
    dark:     { icon: '🗡️', name: '黑暗妖精', av: '女黑暗妖精', tags: ['雙刀／鋼爪', '行走加速', '致命雙擊'], desc: '極致爆發的刺客職業，雙刀／鋼爪高機率觸發雙擊與爆擊，搭配行走加速（+25% 攻速）與暗影閃避。', quests: ['Lv.15 康試煉：沉默洞穴基礎暗殺試煉', 'Lv.30 倫得試煉：取得暗黑妖精徽章', 'Lv.45 布魯迪卡試煉：解鎖雙刀／鋼爪進階秘技', 'Lv.50 試煉：深入拉斯塔巴德完成暗殺者試煉'] },
    dragon:   { icon: '🐉', name: '龍騎士', av: '男龍騎士', tags: ['鎖鏈劍', '四龍覺醒', '血之渴望'], desc: '揮舞鎖鏈劍的龍血戰士，可開啟四大龍覺醒強化屬性與攻速，「血之渴望」提供二段加速（與勇水互斥）。', quests: ['Lv.15～45 貝希摩斯長老試煉：解鎖龍騎士專屬鎖鏈劍與護甲', 'Lv.50 試煉：完成魔族神殿挑戰，開放高階龍血技'] },
    illusion: { icon: '✨', name: '幻術士', av: '女幻術士', tags: ['奇古獸必中', '最高施速', '立方領域'], desc: '以奇古獸打出無視閃避的魔法普攻，基礎施法速度與法師並列第一（48 次/分），並可展開四大立方領域支援全隊。', quests: ['Lv.15～45 希爾黛斯長老試煉：解鎖奇古獸與幻術立方', 'Lv.50 試煉：完成魔族神殿任務換取高階奇古獸'] },
    warrior:  { icon: '🪓', name: '戰士', av: '男戰士', tags: ['雙持雙斧', '超高血量', '亡命之徒'], desc: '天生最高血量成長與雙持單手斧輸出，搭配體能強化、護甲身軀與亡命之徒，愈戰愈勇。', quests: ['Lv.15～45 戰士導師試煉：解鎖雙持雙斧與泰坦被動', 'Lv.50 試煉：完成魔族神殿挑戰'] },
    fencer:   { icon: '⚜️', name: '劍士', av: '男劍士', tags: ['單手劍 70 次/分', '劍氣連斬專屬', '成長經驗+10%'], desc: '《神話開端》第 9 職業！單手劍基礎攻速高達 70 次/分，專屬觸發「劍氣連斬」，並擁有「成長（經驗+10%）」「肆虐」「艾斯帕達領域」與全套高階劍技。',
      specialTrait: {
        title: '⚔️ 專屬特性：劍氣連斬',
        items: [
          '<b>發動條件</b>：劍士專屬（<b>非經典模式</b>），手持<b>單手劍</b>進行近戰一般攻擊並命中（非擦傷、非遠程）時判定觸發。',
          '<b>觸發機率</b>：基礎 <b>25%</b>（裝備王魂傳奇<b>【秘法劍影】</b>武器時提升至 <b>50%</b>；預留未來技能加成欄位，上限 100%）。',
          '<b>傷害公式</b>：追加一道<b>必中斬擊</b>，傷害為 <code>⌊(本次傷害 + 目標硬皮值 × 50%) × 75%⌋</code>（等同額外無視 50% 硬皮值後造成 75% 傷害，最低 1 點）。',
          '<b>套裝／王魂連動</b>：可觸發月光 5/5 套裝「碎裂」（目標 AC -10，3 秒）；搭配<b>【秘法劍影】</b>（長老．安迪斯・武官之刃）額外回復 <b>3% 最大 HP/MP</b> 並施加 3 秒<b>暗影易傷（受物理傷害 +20%）</b>；搭配<b>【混沌劍印】</b>（吉爾塔斯・武官之刃）每次連斬額外疊加 <b>1 層劍印</b>（上限 5 層，滿層釋放全場 220% 無視硬皮【暗黑劍雨】）。'
        ]
      },
      quests: ['Lv.15～50 劍士試煉：解鎖專屬劍技與高階單手劍精通', '高階技能書：可由傳說／神話自選箱與高階頭目取得（註：英雄箱無劍士書，請打傳說／神話）'] },
    common:   { icon: '📜', name: '全職業共通＆終局任務', av: '', tags: ['主線劇情', '隱藏觸發', '終局副本'], desc: '涵蓋主線章節推進、卡瑞四道具、幼龍蛋喚風龍、巨蟻女皇巢穴、侵蝕六龍與反王的逆襲。', quests: ['主線劇情：透過主線面板依章節挑戰劇情頭目（反王肯恩等）獲得大量獎勵', '卡瑞觸發：同時攜帶「飛龍的爪子／蜥蜴的角／水晶球／妖魔戰士護身符」於龍之谷地監 6 樓 20% 遇見卡瑞', '風龍林德拜爾：背包持有「頑皮／淘氣幼龍蛋」於任一野外地圖 20% 喚出', '巨大飛龍王：龍之谷連續討伐 10～20 隻頭目飛龍必定覺醒降臨'] }
  };

  function renderClasses() {
    setHeader('職業與任務', '9 大職業＋試煉主線');
    const keys = [...CLS_ORDER, 'common'];
    const cur = CLASS_PROFILES[S.selClass] || CLASS_PROFILES.knight;
    const apmRow = (cur.av && typeof ATK_APM !== 'undefined' && ATK_APM[cur.av]) ? ATK_APM[cur.av] : null;
    const castT = (cur.av && typeof CAST_TICKS !== 'undefined' && CAST_TICKS[cur.av]) ? CAST_TICKS[cur.av] : null;

    return `
      <div class="w-grid-3">
        ${keys.map(k => {
          const c = CLASS_PROFILES[k];
          return `
            <div class="w-card${S.selClass === k ? ' w-card-gold' : ''}" style="cursor:pointer;" onclick="WikiApp.set('selClass','${k}')">
              <div style="font-size:15px;font-weight:800;color:#f8fafc;">${c.icon} ${c.name}</div>
              <div class="w-stat-list" style="margin-top:6px;">${c.tags.map(t => `<span class="w-badge">${t}</span>`).join('')}</div>
              <div class="w-desc">${c.desc}</div>
            </div>`;
        }).join('')}
      </div>
      <div class="w-detail-box">
        <h3 style="margin:0 0 8px;color:#fde68a;font-size:17px;">${cur.icon} ${cur.name} — 詳情與試煉任務</h3>
        <p style="margin:0 0 10px;color:#cbd5e1;font-size:13.5px;">${cur.desc}</p>
        ${apmRow ? `
          <div class="w-stat-list" style="margin-bottom:12px;">
            <span class="w-stat-chip">單手劍 <b>${apmRow['單手劍']}</b> 次/分</span>
            <span class="w-stat-chip">雙手劍 <b>${apmRow['雙手劍']}</b> 次/分</span>
            <span class="w-stat-chip">匕首 <b>${apmRow['匕首']}</b> 次/分</span>
            <span class="w-stat-chip">弓 <b>${apmRow['弓']}</b> 次/分</span>
            <span class="w-stat-chip">魔杖 <b>${apmRow['魔杖']}</b> 次/分</span>
            <span class="w-stat-chip">雙刀/鋼爪 <b>${apmRow['雙刀']}/${apmRow['鋼爪']}</b></span>
            <span class="w-stat-chip">鎖鏈/雙斧/奇古 <b>${apmRow['鎖鏈劍']}/${apmRow['雙斧']}/${apmRow['奇古獸']}</b></span>
            ${castT ? `<span class="w-stat-chip">基礎施法 <b>${(600 / castT).toFixed(0)}</b> 次/分 (${(castT / 10).toFixed(2)} 秒)</span>` : ''}
          </div>` : ''}
        ${cur.specialTrait ? `
          <div class="w-guide-sec" style="margin-bottom:12px;padding:12px 14px;border:1px solid rgba(56,189,248,0.35);border-radius:10px;background:rgba(14,116,144,0.12);">
            <h3 style="font-size:14px;color:#7dd3fc;">${cur.specialTrait.title}</h3>
            <ul>${cur.specialTrait.items.map(it => `<li>${it}</li>`).join('')}</ul>
          </div>` : ''}
        <div class="w-guide-sec" style="margin-bottom:0;">
          <h3 style="font-size:14px;">📋 試煉與關鍵任務路線</h3>
          <ul>${cur.quests.map(q => `<li>${q}</li>`).join('')}</ul>
        </div>
      </div>`;
  }

  // ==================== 3. 魔法與技能 ====================
  function resolveWikiSkillGrade(id, sk, lr, db) {
    const VALID = new Set(['一般', '高級', '稀有', '英雄', '傳說', '神話', '唯一']);
    if (lr && lr.grade && VALID.has(lr.grade)) return lr.grade;
    if (sk && sk.grade && VALID.has(sk.grade)) return sk.grade;
    // 對應技能書若明確標註 lrGrade / mythic / legend
    const bkEntry = Object.values((db && db.items) || {}).find(it => it && it.type === 'skillbk' && it.sk === id);
    if (bkEntry) {
      if (bkEntry.lrGrade && VALID.has(bkEntry.lrGrade)) return bkEntry.lrGrade;
      if (bkEntry.mythic) return '神話';
      if (bkEntry.legend) return '傳說';
    }
    if (sk && sk.mythic) return '神話';
    if (sk && sk.legend) return '傳說';
    // 與 js/08-items-equip.js getSkillBookGrade() 一致的經典職業階級規則
    if (sk && sk.reqM !== undefined && sk.tier >= 1 && sk.tier <= 10) {
      if (sk.tier >= 10) return '傳說';
      if (sk.tier >= 9) return '英雄';
      if (sk.tier >= 7) return '稀有';
      if (sk.tier >= 5) return '高級';
      return '一般';
    }
    if (sk && sk.reqK !== undefined) {
      if (id === 'sk_counter_barrier') return '英雄';
      if (id === 'sk_solid_shield' || id === 'sk_shock_stun') return '稀有';
      return '高級';
    }
    if (sk && sk.reqE !== undefined) {
      if (sk.tier >= 5) {
        if (['sk_elf_blazewpn', 'sk_elf_flamesoul', 'sk_elf_stormshot', 'sk_elf_attrfire', 'sk_elf_preciseshot', 'sk_elf_steelguard', 'sk_elf_lifebless', 'sk_elf_summon2', 'sk_elf_seal'].includes(id)) return '英雄';
        return '稀有';
      }
      if (sk.tier >= 4) return '稀有';
      if (sk.tier >= 2) return '高級';
      return '一般';
    }
    if (sk && sk.reqD !== undefined) {
      if (sk.tier >= 3) {
        if (id === 'sk_dark_double' || id === 'sk_dark_armorbreak') return '英雄';
        return '稀有';
      }
      if (sk.tier >= 2) return '高級';
      return '一般';
    }
    if (sk && sk.reqI !== undefined) {
      if (sk.tier >= 4) return '稀有';
      if (sk.tier >= 3) return '高級';
      return '一般';
    }
    if (sk && (sk.reqDk !== undefined || /^sk_dragon_/.test(id))) {
      if (sk.tier >= 3) return '稀有';
      if (sk.tier >= 2) return '高級';
      return '一般';
    }
    if (sk && sk.reqW !== undefined) {
      if (sk.reqW >= 60) return '英雄';
      if (sk.reqW >= 45) return '稀有';
      if (sk.reqW >= 30) return '高級';
      return '一般';
    }
    if (sk && (sk.reqRoy !== undefined || /^sk_royal_/.test(id))) {
      if (sk.reqRoy >= 50) return '稀有';
      if (sk.reqRoy >= 30) return '高級';
      return '一般';
    }
    if (sk && sk.reqF !== undefined) {
      if (sk.reqF >= 45) return '稀有';
      if (sk.reqF >= 30) return '高級';
      return '一般';
    }
    return '一般';
  }

  function renderSkills() {
    const db = DB || {};
    const lrMap = {};
    if (typeof LINEAGE_R_SKILL_REGISTRY !== 'undefined' && Array.isArray(LINEAGE_R_SKILL_REGISTRY)) {
      LINEAGE_R_SKILL_REGISTRY.forEach(r => { if (r && r.skId) lrMap[r.skId] = r; });
    }
    const gradeOrder = { '基礎': 0, '一般': 1, '高級': 2, '稀有': 3, '英雄': 4, '傳說': 5, '神話': 6, '唯一': 7 };
    const kw = S.q.trim().toLowerCase();
    const list = Object.keys(db.skills || {}).filter(id => !INTERNAL_PROC_SKILL_IDS.has(id)).map(id => {
      const sk = db.skills[id];
      const lr = lrMap[id] || null;
      const clsList = [];
      let extraOwner = '';
      if (lr && lr.cls) clsList.push(lr.cls);
      if (sk.reqRoy != null || sk.reqR != null || /^sk_royal_/.test(id)) clsList.push('royal');
      if (sk.reqK != null) clsList.push('knight');
      if (sk.reqE != null) clsList.push('elf');
      if (sk.reqM != null) clsList.push('mage');
      if (sk.reqD != null) clsList.push('dark');
      if (sk.reqDk != null || sk.reqDr != null || /^sk_dragon_/.test(id)) clsList.push('dragon');
      if (sk.reqI != null) clsList.push('illusion');
      if (sk.reqW != null) clsList.push('warrior');
      if (sk.reqF != null) clsList.push('fencer');
      if (/^sk_helm_/.test(id)) extraOwner = '魔法頭盔附帶';
      const grade = resolveWikiSkillGrade(id, sk, lr, db);
      const descText = formatSkillDesc(sk);
      const reqLv = sk.reqF || sk.reqK || sk.reqE || sk.reqM || sk.reqD || sk.reqRoy || sk.reqDk || sk.reqI || sk.reqW || (lr && lr.reqLv) || 0;
      return { id, sk, lr, clsList: [...new Set(clsList)], extraOwner, grade, descText, reqLv };
    }).filter(x => {
      if (!x.sk || !x.sk.n) return false;
      if (S.skCls !== 'all' && !x.clsList.includes(S.skCls)) return false;
      if (S.skGrade !== 'all' && x.grade !== S.skGrade) return false;
      if (kw) {
        const hay = `${x.sk.n} ${x.descText} ${x.grade} ${x.extraOwner}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    }).sort((a, b) => (gradeOrder[a.grade] ?? 9) - (gradeOrder[b.grade] ?? 9) || a.reqLv - b.reqLv || a.sk.n.localeCompare(b.sk.n, 'zh-Hant'));

    setHeader('魔法與技能', `共 ${list.length} 項`);
    const grades = ['all', '一般', '高級', '稀有', '英雄', '傳說', '神話', '唯一'];

    return `
      <div class="w-pills">
        <button class="w-pill${S.skCls === 'all' ? ' active' : ''}" onclick="WikiApp.set('skCls','all')">全部職業</button>
        ${CLS_ORDER.map(c => `<button class="w-pill${S.skCls === c ? ' active' : ''}" onclick="WikiApp.set('skCls','${c}')">${CLS_NAMES[c]}</button>`).join('')}
      </div>
      <div class="w-pills">
        ${grades.map(g => `<button class="w-pill gold${S.skGrade === g ? ' active' : ''}" onclick="WikiApp.set('skGrade','${g}')">${g === 'all' ? '全部階級' : g}</button>`).join('')}
      </div>
      <div class="w-grid-3">
        ${list.slice(0, 120).map(({ id, sk, lr, clsList, extraOwner, grade, descText }) => {
          const books = IDX.skillBookDrop[id] || (lr && lr.bookId && db.items[lr.bookId] ? [{ bookId: lr.bookId, bookName: db.items[lr.bookId].n, bookDesc: typeof db.items[lr.bookId].d === 'string' ? db.items[lr.bookId].d.trim() : '', price: db.items[lr.bookId].p || 0 }] : []);
          const genericSet = new Set(['施放增益強化狀態', '常駐被動能力強化', '召喚精靈或魔物協同作戰', '職業專屬魔法與戰鬥技能', '單體攻擊技能', '範圍攻擊技能', '恢復角色生命值']);
          let finalDesc = descText;
          const bookDesc = books.map(b => b.bookDesc).find(d => d && d.length > 8 && !/^可學等級\s*\d+/.test(d));
          if (bookDesc && (!finalDesc || genericSet.has(finalDesc) || bookDesc.length > finalDesc.length + 6)) {
            finalDesc = bookDesc;
          }
          const shopHints = [];
          const dropHints = [];
          const craftHints = [];
          const bookNames = [...new Set(books.map(b => b.bookName).filter(Boolean))];
          books.forEach(b => {
            (IDX.itemShops[b.bookId] || []).slice(0, 2).forEach(s => shopHints.push(`${s.townName}・${s.npcName}${s.price ? ` (${fmtGold(s.price)})` : ''}`));
            (IDX.itemDrops[b.bookId] || []).slice(0, 3).forEach(d => dropHints.push(`${d.mobName}（${d.grade.label}）`));
            (IDX.itemCraft[b.bookId] || []).slice(0, 2).forEach(c => craftHints.push(`${c.townName}・${c.npcName}`));
          });
          if (grade === '英雄') craftHints.push('赫克托爾・英雄自選箱');
          if (grade === '傳說') craftHints.push('赫克托爾・傳說自選箱');
          if (grade === '神話') craftHints.push('盧達・神話自選箱');
          const ico = skillIcon(sk);
          const badgeCls = grade === '神話' || grade === '唯一' ? 'w-b-mythic'
            : (grade === '傳說' ? 'w-b-legend'
            : (grade === '英雄' ? 'w-b-rare'
            : (grade === '稀有' ? 'w-b-mid'
            : (grade === '高級' ? 'w-b-high' : ''))));
          const ownerText = clsList.length ? clsList.map(c => CLS_NAMES[c] || c).join('、') : (extraOwner || '通用');
          return `
            <div class="w-card">
              <div class="w-item-head">
                <img class="w-ico" src="${ico}" alt="" onerror="this.style.visibility='hidden'" />
                <div style="min-width:0;flex:1;">
                  <div class="w-item-title">${esc(sk.n)}</div>
                  <div class="w-item-sub">
                    <span class="w-badge ${badgeCls}">${esc(grade)}</span>
                    ${sk.tier ? `<span class="w-badge">第 ${sk.tier} 階</span>` : ''}
                    ${sk.mp ? `<span class="w-badge">MP ${sk.mp}</span>` : ''}
                    ${sk.cd ? `<span class="w-badge">冷卻 ${sk.cd} 秒</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="w-desc">${esc(finalDesc)}</div>
              <div class="w-meta-line">
                職業：${esc(ownerText)}${bookNames.length ? ` ｜ 📘 ${esc(bookNames[0])}` : ''}
                ${shopHints.length ? `<br>🛒 商店：${esc([...new Set(shopHints)].slice(0, 2).join(' ／ '))}` : ''}
                ${dropHints.length ? `<br>👹 掉落：${esc([...new Set(dropHints)].slice(0, 3).join(' ／ '))}${bookNames.length ? ` <a href="javascript:void(0)" onclick="WikiApp.jumpDrop('${esc(bookNames[0]).replace(/'/g, "\\'")}')">查全部</a>` : ''}` : ''}
                ${craftHints.length ? `<br>⚒️ 製作/箱：${esc([...new Set(craftHints)].slice(0, 2).join(' ／ '))}` : ''}
              </div>
            </div>`;
        }).join('')}
      </div>
      ${list.length > 120 ? `<div class="w-pager">目前顯示前 120 筆（共 ${list.length} 筆），請使用上方搜尋或篩選縮小範圍。</div>` : ''}`;
  }

  // ==================== 4. 道具裝備（三層式現代膠囊篩選・武器12類・排序・流派預設） ====================
  const WPN_SUB_CATS = [
    ['sword', '單手劍'], ['twohand', '雙手劍'], ['dagger', '短劍／匕首'],
    ['bow', '弓／弩'], ['staff', '魔杖'], ['axe', '斧頭／鈍器'],
    ['spear', '矛／槍'], ['dual', '雙刀'], ['claw', '鋼爪'],
    ['chainsword', '鎖鏈劍'], ['kiringku', '奇古獸'], ['arrow', '箭矢']
  ];
  const WPN_SUB_LABELS = Object.fromEntries(WPN_SUB_CATS);

  function getWeaponSubCat(it) {
    if (!it || it.type !== 'wpn') return '';
    if (it.isArrow) return 'arrow';
    const n = String(it.n || '');
    if (/短劍|匕首/.test(n)) return 'dagger';
    if (/雙刀/.test(n)) return 'dual';
    if (/鋼爪|利爪|爪/.test(n)) return 'claw';
    if (it.chainsword || /鎖鏈劍/.test(n)) return 'chainsword';
    if (/奇古獸/.test(n)) return 'kiringku';
    if (it.isBow || /弓|弩|鐵手甲/.test(n)) return 'bow';
    if (/魔杖|法杖|手杖|杖/.test(n)) return 'staff';
    if (/斧|鎚|錘|木棒|木棍|鈍器|弗萊爾/.test(n)) return 'axe';
    if (/矛|戟|長槍|三叉戟|槍/.test(n)) return 'spear';
    if (/雙手劍|巨劍|大劍/.test(n) || it.w2h) return 'twohand';
    return 'sword';
  }

  const ADV_ATTR_GROUPS = [
    {
      title: '基本六維',
      attrs: [['str', '力量'], ['dex', '敏捷'], ['con', '體質'], ['int', '智力'], ['wis', '精神'], ['cha', '魅力']]
    },
    {
      title: '輸出與爆擊',
      attrs: [
        ['dmgBonus', '額外傷害'], ['hit', '命中／全命中'], ['meleeDmg', '近戰傷害'], ['rangedDmg', '遠距傷害'],
        ['magicDmg', '魔法傷害'], ['sp', '魔攻 SP'], ['atkSpdPct', '攻擊速度'],
        ['critRate', '爆擊率'], ['critDmg', '爆擊傷害'], ['bossDmgPct', '對頭目增傷'],
        ['domAllDmgPct', '最終全傷害'], ['spellProc', '魔法發動']
      ]
    },
    {
      title: '防禦與生存',
      attrs: [
        ['ac', '防禦 AC'], ['dr', '傷害減免 DR'], ['mr', '魔防 MR'], ['er', '迴避 ER'],
        ['mhp', '最大 HP'], ['mmp', '最大 MP'], ['hpR', '回血'], ['mpR', '回魔'], ['weightCap', '負重上限']
      ]
    },
    {
      title: '特化與抗性',
      attrs: [
        ['resFire', '火抗'], ['resWater', '水抗'], ['resWind', '風抗'], ['resEarth', '地抗'],
        ['abnormalResist', '全異常抗性'], ['immAbnormal', '免疫異常'],
        ['ignHardSkin', '無視硬皮'], ['spellIgnoreMrPct', '無視魔抗'], ['stealth', '隱身']
      ]
    }
  ];
  const ADV_ATTR_LABELS = Object.fromEntries(ADV_ATTR_GROUPS.flatMap(g => g.attrs));

  const ITEM_PRESETS = [
    { key: 'melee',  label: '⚔️ 近戰輸出', mode: 'OR', tier: 'all',    attrs: ['meleeDmg', 'dmgBonus', 'hit', 'critRate', 'critDmg'] },
    { key: 'ranged', label: '🏹 遠距弓手', mode: 'OR', tier: 'all',    attrs: ['rangedDmg', 'hit', 'critRate', 'critDmg', 'dex'] },
    { key: 'mage',   label: '🔮 法系魔攻', mode: 'OR', tier: 'all',    attrs: ['magicDmg', 'sp', 'spellIgnoreMrPct', 'critRate', 'int'] },
    { key: 'tank',   label: '🛡️ 坦度減傷', mode: 'OR', tier: 'all',    attrs: ['dr', 'mr', 'mhp', 'abnormalResist', 'immAbnormal'] },
    { key: 'mythic', label: '👑 神話終局', mode: 'OR', tier: 'mythic', attrs: [] }
  ];

  function itemHasAttr(it, key) {
    if (key === 'dmgBonus') return Number(it.dmgBonus) > 0 || Number(it.extraDmg) > 0;
    if (key === 'hit') return Number(it.hit) > 0 || Number(it.extraHit) > 0 || Number(it.magicHit) > 0;
    if (key === 'magicDmg') return Number(it.magicDmg) > 0 || Number(it.mdmg) > 0;
    if (key === 'sp') return Number(it.sp) > 0 || Number(it.extraMp) > 0;
    if (key === 'critRate') return Number(it.mcrit) > 0 || Number(it.rcrit) > 0 || Number(it.magicCrit) > 0;
    if (key === 'critDmg') return Number(it.mcritDmg) > 0 || Number(it.rcritDmg) > 0 || Number(it.magicCritDmg) > 0;
    if (key === 'ignHardSkin') return !!(it.ignHardSkin || Number(it.hardSkinIgnorePct) > 0);
    if (key === 'immAbnormal') return !!(it.immPoison || it.immStone);
    if (key === 'stealth' || key === 'spellProc') return !!it[key];
    if (key === 'ac') return Number(it.ac) !== 0 && !isNaN(Number(it.ac));
    return Number(it[key]) > 0;
  }

  function itemSortVal(it, sortKey) {
    if (sortKey === 'atk') return (Number(it.dmgL) || 0) * 100 + (Number(it.dmgS) || 0);
    if (sortKey === 'ac') return Number(it.ac) || 0;
    if (sortKey === 'dmgBonus') return Math.max(Number(it.dmgBonus) || 0, Number(it.extraDmg) || 0);
    if (sortKey === 'hit') return Math.max(Number(it.hit) || 0, Number(it.extraHit) || 0, Number(it.magicHit) || 0);
    if (sortKey === 'sp') return Math.max(Number(it.sp) || 0, Number(it.extraMp) || 0);
    if (sortKey === 'dr') return Number(it.dr) || 0;
    if (sortKey === 'mhp') return Number(it.mhp) || 0;
    if (sortKey === 'mr') return Number(it.mr) || 0;
    if (sortKey === 'price') return Number(it.p) || 0;
    return 0;
  }

  function wikiSanitizeItemDesc(it) {
    let raw = String((it && it.d) || '').trim();
    if (!raw || !it || !it.relicStone) return raw;
    const mechRe = /%|％|[+＋]\s*\d|-\s*\d|×\s*\d|x\s*\d|裝備時|裝備後|裝備者|攻擊時|命中時|受擊時|擊殺時|受到.*時|施放|觸發|機率|免疫|恢復|回復|反擊（|居合（|貫穿|穿透\s*\d|雙擊\s*\d|切割|鈍擊|重擊|格檔\s*\d|共鳴|弱點曝光|出血|一般攻擊|套裝（|臂甲（|單手|雙手|奇古獸|鎖鏈劍|MR|AC|HP|MP|ER|DR|力量\s*[+＋]|敏捷\s*[+＋]|體質\s*[+＋]|智力\s*[+＋]|精神\s*[+＋]|魅力\s*[+＋]|負重\s*[+＋]|傷害減免|攻擊速度|移動速度|爆擊率|每\s*\d+\s*秒|持續\s*\d+|最多\s*\d+|同時裝備|變身|野外頭目|迷魅術|會心一擊|屠宰者|額外傷害|額外命中|額外魔法|魔法傷害|物理傷害|近距離|遠距離|抗性\s*[+＋]|使「.+」|造成.*傷害|恢復量|無視.*抗性|硬皮值/;
    const parenRe = /[（(][^）)]*(?:%|％|×\d|\+\d|-\d|共鳴|連射|龍的一擊|一般限定|需裝備箭矢|裝於副手|雙手|單手|近距離|魔法傷害|HP\/MP|受魔抗|經典模式)[^）)]*[）)]/g;
    const parts = raw.split('。').map(p => p.trim()).filter(Boolean);
    const kept = [];
    for (let i = 0; i < parts.length; i++) {
      let p = parts[i];
      if (i > 0 && mechRe.test(p)) continue;
      p = p.replace(parenRe, '').trim();
      if (p.includes('；')) {
        const sub = p.split('；').map(x => x.trim()).filter(Boolean);
        p = sub.filter((x, idx) => idx === 0 || !mechRe.test(x)).join('；');
      }
      if (p.includes('——')) {
        const sub = p.split('——');
        if (sub.length === 2 && mechRe.test(sub[1])) p = sub[0].trim();
      }
      if (p.includes('，')) {
        const segs = p.split('，');
        while (segs.length > 1 && /(%|％|[+＋]\s*\d|×\s*\d|恢復\s*\d|使「.+」|使體力回復術|受到異常狀態|傷害加倍)/.test(segs[segs.length - 1])) segs.pop();
        p = segs.join('，').trim();
      }
      p = p.replace(/[，、；：\-—]+$/, '').trim();
      if (p) kept.push(p);
    }
    if (!kept.length && parts.length) kept.push(parts[0].replace(parenRe, '').trim());
    return kept.join('。') + (kept.length ? '。' : '');
  }

  function itemStatsChips(it) {
    const out = [];
    if (it.type === 'wpn' && (it.dmgS || it.dmgL)) out.push(`攻擊 <b>${it.dmgS || 0}/${it.dmgL || 0}</b>`);
    if (it.ac) out.push(`AC <b>${it.ac > 0 ? '-' + it.ac : '+' + Math.abs(it.ac)}</b>`);
    const bonusDmg = Math.max(Number(it.dmgBonus) || 0, Number(it.extraDmg) || 0);
    if (bonusDmg) out.push(`額傷 <b>+${bonusDmg}</b>`);
    const hitVal = Math.max(Number(it.hit) || 0, Number(it.extraHit) || 0);
    if (hitVal) out.push(`命中 <b>+${hitVal}</b>`);
    if (it.magicHit && it.magicHit !== hitVal) out.push(`魔命 <b>+${it.magicHit}</b>`);
    if (it.meleeDmg) out.push(`近傷 <b>+${it.meleeDmg}</b>`);
    if (it.rangedDmg) out.push(`遠傷 <b>+${it.rangedDmg}</b>`);
    const mDmg = Math.max(Number(it.magicDmg) || 0, Number(it.mdmg) || 0);
    if (mDmg) out.push(`魔傷 <b>+${mDmg}</b>`);
    if (it.sp || it.extraMp) out.push(`SP <b>+${it.sp || it.extraMp}</b>`);
    if (it.dr) out.push(`減傷 <b>+${it.dr}</b>`);
    if (it.mr) out.push(`魔防 <b>+${it.mr}</b>`);
    if (it.er) out.push(`迴避 <b>+${it.er}</b>`);
    if (it.mhp) out.push(`HP <b>+${it.mhp}</b>`);
    if (it.mmp) out.push(`MP <b>+${it.mmp}</b>`);
    if (it.hpR) out.push(`回血 <b>+${it.hpR}</b>`);
    if (it.mpR) out.push(`回魔 <b>+${it.mpR}</b>`);
    if (it.atkSpdPct) out.push(`攻速 <b>${it.atkSpdPct > 0 ? '+' : ''}${it.atkSpdPct}%</b>`);
    if (it.weightCap) out.push(`負重 <b>+${it.weightCap}</b>`);
    [['str', '力量'], ['dex', '敏捷'], ['con', '體質'], ['int', '智力'], ['wis', '精神'], ['cha', '魅力']].forEach(([k, lbl]) => {
      if (it[k]) out.push(`${lbl} <b>+${it[k]}</b>`);
    });
    const critMax = Math.max(Number(it.mcrit) || 0, Number(it.rcrit) || 0, Number(it.magicCrit) || 0);
    if (critMax) out.push(`爆擊率 <b class="chip-crit">+${critMax}%</b>`);
    const critDmgMax = Math.max(Number(it.mcritDmg) || 0, Number(it.rcritDmg) || 0, Number(it.magicCritDmg) || 0);
    if (critDmgMax) out.push(`爆擊傷 <b class="chip-crit">+${critDmgMax}%</b>`);
    if (it.bossDmgPct) out.push(`對王傷 <b class="chip-boss">+${it.bossDmgPct}%</b>`);
    if (it.domAllDmgPct) out.push(`全傷害 <b class="chip-boss">+${it.domAllDmgPct}%</b>`);
    if (it.hardSkinIgnorePct) out.push(`無視硬皮 <b class="chip-special">${it.hardSkinIgnorePct}%</b>`);
    else if (it.ignHardSkin) out.push(`無視硬皮 <b class="chip-special">✓</b>`);
    if (it.spellIgnoreMrPct) out.push(`無視魔抗 <b class="chip-special">${it.spellIgnoreMrPct}%</b>`);
    if (it.abnormalResist) out.push(`異常抗性 <b>+${it.abnormalResist}%</b>`);
    if (it.immPoison || it.immStone) out.push(`免疫異常 <b class="chip-special">✓</b>`);
    if (it.stealth) out.push(`隱身 <b class="chip-special">✓</b>`);
    if (it.spellProc) out.push(`魔法發動 <b class="chip-special">✓</b>`);
    if (it.safe != null && (it.type === 'wpn' || it.type === 'arm' || it.type === 'acc')) out.push(`安定 <b>+${it.safe}</b>`);
    return out;
  }

  function renderItems() {
    const db = DB || {};
    const kw = S.q.trim().toLowerCase();
    const cats = [
      ['all', '全部'], ['wpn', '武器'], ['arm', '防具'], ['acc', '飾品'],
      ['misc', '雜項與材料'], ['relic', '遺物'], ['sets', '套裝組合']
    ];

    if (S.itCat === 'sets') {
      const setList = IDX.sets.filter(g =>
        !kw || g.name.toLowerCase().includes(kw) || g.bonusHint.toLowerCase().includes(kw) || g.items.some(x => (x.it.n || '').toLowerCase().includes(kw))
      );
      setHeader('道具裝備 — 套裝組合', `${setList.length} 套`);
      return `
        <div class="w-pills w-pills-scroll">${cats.map(([k, l]) => `<button class="w-pill${k === 'sets' ? ' gold' : ''}${S.itCat === k ? ' active' : ''}" onclick="WikiApp.setItemCat('${k}')">${l}</button>`).join('')}</div>
        <div class="w-grid-2">
          ${setList.map(g => `
            <div class="w-card w-card-gold">
              <div class="w-item-title" style="color:#fde68a;">✨ ${esc(g.name)}（${g.items.length} 件）</div>
              <div class="w-stat-list" style="margin-top:8px;">
                ${g.items.map(x => `<span class="w-set-chip"><img src="${itemIcon(x.it)}" alt="" onerror="this.style.visibility='hidden'" />${esc(x.it.n)}</span>`).join('')}
              </div>
              ${g.bonusHint ? `<div class="w-desc" style="color:#fde68a;">🏆 套裝效果：${esc(g.bonusHint)}</div>` : ''}
            </div>`).join('')}
        </div>`;
    }

    const allItems = Object.keys(db.items || {}).map(id => ({ id, it: db.items[id] })).filter(x => x.it && x.it.n);
    const filtered = allItems.filter(({ id, it }) => {
      if (S.itCat === 'wpn' && it.type !== 'wpn') return false;
      if (S.itCat === 'arm' && it.type !== 'arm') return false;
      if (S.itCat === 'acc' && it.type !== 'acc') return false;
      if (S.itCat === 'misc' && (it.type === 'wpn' || it.type === 'arm' || it.type === 'acc')) return false;
      if (S.itCat === 'relic' && !it.relic) return false;

      // 品質篩選
      if (S.itTier === 'mythic' && !it.mythic) return false;
      if (S.itTier === 'legend' && !(it.legend && !it.mythic)) return false;
      if (S.itTier === 'relic' && !it.relic) return false;
      if (S.itTier === 'normal' && (it.mythic || it.legend || it.relic)) return false;
      if (S.advRelicOnly && !it.relic) return false;

      // 子分類（武器 12 類 / 防具部位 / 飾品部位）
      if (S.itSub !== 'all') {
        if (S.itCat === 'wpn') {
          if (getWeaponSubCat(it) !== S.itSub) return false;
        } else if (it.slot !== S.itSub && it.type !== S.itSub) {
          return false;
        }
      }

      // 職業篩選（1A：預設含全職通用裝，排除無職業關聯的雜項材料；可切「僅本職專屬」）
      if (S.advClasses.size > 0) {
        const isEquip = it.type === 'wpn' || it.type === 'arm' || it.type === 'acc';
        const isSkillBk = it.type === 'skillbk';
        if (!isEquip && !isSkillBk) return false;
        if (isSkillBk) {
          const skCls = it.lrCls || (it.sk && db.skills && db.skills[it.sk] && db.skills[it.sk].cls) || '';
          if (!skCls || !S.advClasses.has(skCls)) return false;
        } else {
          const reqStr = String(it.req || 'all').trim();
          if (reqStr === 'all') {
            if (S.advClassMode === 'exclusive') return false;
          } else {
            const rlist = reqStr.split(',').map(s => s.trim());
            if (![...S.advClasses].some(c => rlist.includes(c))) return false;
          }
        }
      }

      // 進階屬性篩選
      if (S.advAttrs.size > 0) {
        const arr = [...S.advAttrs];
        const ok = S.advMode === 'AND' ? arr.every(k => itemHasAttr(it, k)) : arr.some(k => itemHasAttr(it, k));
        if (!ok) return false;
      }

      // 取得來源篩選
      if (S.advSource === 'drop' && !(IDX.itemDrops[id] && IDX.itemDrops[id].length)) return false;
      if (S.advSource === 'craft' && !(IDX.itemCraft[id] && IDX.itemCraft[id].length)) return false;
      if (S.advSource === 'shop' && !(IDX.itemShops[id] && IDX.itemShops[id].length)) return false;

      if (kw) {
        const hay = `${it.n} ${it.d || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (S.itSort !== 'default') {
      filtered.sort((a, b) => itemSortVal(b.it, S.itSort) - itemSortVal(a.it, S.itSort));
    }

    const perPage = 24;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (S.itPage > totalPages) S.itPage = 1;
    const pageRows = filtered.slice((S.itPage - 1) * perPage, S.itPage * perPage);
    setHeader('道具裝備', `顯示 ${pageRows.length} / ${filtered.length} 件`);

    const subSlots = S.itCat === 'wpn' ? WPN_SUB_CATS
      : (S.itCat === 'arm' ? ['helm', 'armor', 'shin', 'tshirt', 'cloak', 'gloves', 'boots', 'shield'].map(s => [s, SLOT_NAMES[s] || s])
      : (S.itCat === 'acc' ? ['amulet', 'ear', 'ring', 'belt', 'eye', 'totem', 'doll'].map(s => [s, SLOT_NAMES[s] || s]) : []));

    const tierLabels = { mythic: '🟣 神話', legend: '🟡 傳說', relic: '🔵 遺物', normal: '⬜ 一般' };
    const srcLabels = { drop: '👹 怪物掉落', craft: '⚒️ 工坊製作', shop: '🛒 商店購買' };
    const activeChips = [];
    if (S.itTier !== 'all') activeChips.push({ lbl: tierLabels[S.itTier] || S.itTier, act: "WikiApp.set('itTier','all',true)" });
    if (S.advSource !== 'all') activeChips.push({ lbl: srcLabels[S.advSource] || S.advSource, act: "WikiApp.set('advSource','all',true)" });
    S.advClasses.forEach(c => activeChips.push({ lbl: `${CLS_NAMES[c] || c}${S.advClassMode === 'exclusive' ? '(專屬)' : ''}`, act: `WikiApp.toggleAdvSet('advClasses','${c}')` }));
    S.advAttrs.forEach(k => activeChips.push({ lbl: ADV_ATTR_LABELS[k] || k, act: `WikiApp.toggleAdvSet('advAttrs','${k}')` }));

    const advCount = S.advAttrs.size + S.advClasses.size + (S.advSource !== 'all' ? 1 : 0);

    return `
      <div class="w-pills w-pills-scroll">
        ${cats.map(([k, l]) => `<button class="w-pill${k === 'sets' ? ' gold' : ''}${S.itCat === k ? ' active' : ''}" onclick="WikiApp.setItemCat('${k}')">${l}</button>`).join('')}
      </div>
      ${subSlots.length ? `
        <div class="w-pills w-pills-scroll">
          <button class="w-pill${S.itSub === 'all' ? ' active' : ''}" onclick="WikiApp.set('itSub','all',true)">${S.itCat === 'wpn' ? '全部武器' : '全部部位'}</button>
          ${subSlots.map(([s, lbl]) => `<button class="w-pill${S.itSub === s ? ' active' : ''}" onclick="WikiApp.set('itSub','${s}',true)">${lbl}</button>`).join('')}
        </div>` : ''}
      <div class="w-it-controls">
        <select class="w-select" aria-label="品質階級" onchange="WikiApp.set('itTier',this.value,true)">
          <option value="all" ${S.itTier === 'all' ? 'selected' : ''}>全部品質</option>
          <option value="mythic" ${S.itTier === 'mythic' ? 'selected' : ''}>🟣 神話階</option>
          <option value="legend" ${S.itTier === 'legend' ? 'selected' : ''}>🟡 傳說階</option>
          <option value="relic" ${S.itTier === 'relic' ? 'selected' : ''}>🔵 遺物</option>
          <option value="normal" ${S.itTier === 'normal' ? 'selected' : ''}>⬜ 一般／進階</option>
        </select>
        <select class="w-select" aria-label="排序方式" onchange="WikiApp.set('itSort',this.value,true)">
          <option value="default" ${S.itSort === 'default' ? 'selected' : ''}>排序：預設</option>
          <option value="atk" ${S.itSort === 'atk' ? 'selected' : ''}>⚔️ 攻擊力高→低</option>
          <option value="ac" ${S.itSort === 'ac' ? 'selected' : ''}>🛡️ 防禦 AC 高→低</option>
          <option value="dmgBonus" ${S.itSort === 'dmgBonus' ? 'selected' : ''}>💥 額外傷害高→低</option>
          <option value="hit" ${S.itSort === 'hit' ? 'selected' : ''}>🎯 命中高→低</option>
          <option value="sp" ${S.itSort === 'sp' ? 'selected' : ''}>✨ 魔攻 SP 高→低</option>
          <option value="dr" ${S.itSort === 'dr' ? 'selected' : ''}>🧱 傷害減免 DR 高→低</option>
          <option value="mhp" ${S.itSort === 'mhp' ? 'selected' : ''}>❤️ 最大 HP 高→低</option>
          <option value="mr" ${S.itSort === 'mr' ? 'selected' : ''}>🔵 魔防 MR 高→低</option>
          <option value="price" ${S.itSort === 'price' ? 'selected' : ''}>💰 價格高→低</option>
        </select>
        <button type="button" class="w-btn w-adv-toggle${S.advOpen || advCount > 0 ? ' w-btn-primary' : ''}" onclick="WikiApp.toggleAdv()">🎛️ 進階屬性${advCount > 0 ? ` (${advCount})` : ''}${S.advOpen ? ' ▲' : ' ▼'}</button>
      </div>
      <div class="w-preset-row">
        <span class="w-preset-label">流派快選：</span>
        ${ITEM_PRESETS.map(p => `<button type="button" class="w-pill w-preset-pill${S.advPreset === p.key ? ' active' : ''}" onclick="WikiApp.applyItemPreset('${p.key}')">${p.label}</button>`).join('')}
      </div>
      ${activeChips.length ? `
        <div class="w-active-filters">
          ${activeChips.map(c => `<span class="w-filter-chip">${esc(c.lbl)}<button type="button" onclick="${c.act}" aria-label="移除條件">×</button></span>`).join('')}
          <button type="button" class="w-clear-all" onclick="WikiApp.clearAdv()">全部清除</button>
          <span class="w-hit-count">命中 ${filtered.length} 件</span>
        </div>` : ''}
      ${S.advOpen ? `
        <div class="w-adv-panel">
          <div class="w-toolbar" style="margin-bottom:8px;">
            <span style="font-size:12px;font-weight:700;color:#fde68a;">屬性條件：</span>
            <button type="button" class="w-btn${S.advMode === 'AND' ? ' w-btn-primary' : ''}" onclick="WikiApp.set('advMode','AND',true)">全部符合 (AND)</button>
            <button type="button" class="w-btn${S.advMode === 'OR' ? ' w-btn-primary' : ''}" onclick="WikiApp.set('advMode','OR',true)">任一符合 (OR)</button>
            <button type="button" class="w-btn" style="margin-left:auto;" onclick="WikiApp.clearAdv()">清除篩選</button>
            <button type="button" class="w-btn" onclick="WikiApp.toggleAdv()">✕ 收合</button>
          </div>
          <div class="w-adv-group-head">
            <span class="w-adv-group-title" style="margin:0;">限定職業（多選）</span>
            <span class="w-cls-mode-toggle">
              <button type="button" class="w-mini-btn${S.advClassMode === 'include_all' ? ' active' : ''}" onclick="WikiApp.set('advClassMode','include_all',true)">含全職通用裝</button>
              <button type="button" class="w-mini-btn${S.advClassMode === 'exclusive' ? ' active' : ''}" onclick="WikiApp.set('advClassMode','exclusive',true)">僅本職專屬</button>
            </span>
          </div>
          <div class="w-adv-pills">
            ${CLS_ORDER.map(c => `<button type="button" class="w-adv-pill cls${S.advClasses.has(c) ? ' active' : ''}" onclick="WikiApp.toggleAdvSet('advClasses','${c}')">${CLS_NAMES[c]}</button>`).join('')}
          </div>
          ${ADV_ATTR_GROUPS.map(g => `
            <div class="w-adv-group-title">${g.title}</div>
            <div class="w-adv-pills">
              ${g.attrs.map(([k, l]) => `<button type="button" class="w-adv-pill${S.advAttrs.has(k) ? ' active' : ''}" onclick="WikiApp.toggleAdvSet('advAttrs','${k}')">${l}</button>`).join('')}
            </div>`).join('')}
          <div class="w-adv-group-title">取得來源</div>
          <div class="w-adv-pills">
            ${[['all', '全部來源'], ['drop', '👹 怪物掉落'], ['craft', '⚒️ 工坊製作'], ['shop', '🛒 商店購買']].map(([k, l]) =>
              `<button type="button" class="w-adv-pill${S.advSource === k ? ' active' : ''}" onclick="WikiApp.set('advSource','${k}',true)">${l}</button>`
            ).join('')}
          </div>
        </div>` : ''}
      <div class="w-grid-3">
        ${pageRows.map(({ id, it }) => {
          const chips = itemStatsChips(it);
          const wt = (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[it.n]) || 0;
          const drops = IDX.itemDrops[id] || [];
          const crafts = IDX.itemCraft[id] || [];
          const tierBadge = it.mythic ? '<span class="w-badge w-b-mythic">神話</span>'
            : (it.relic ? '<span class="w-badge w-b-relic">遺物</span>'
            : (it.legend ? '<span class="w-badge w-b-legend">傳說</span>' : ''));
          const subLabel = it.type === 'wpn' ? (WPN_SUB_LABELS[getWeaponSubCat(it)] || '武器') : (SLOT_NAMES[it.slot] || '道具');
          return `
            <div class="w-card">
              <div class="w-item-head">
                <img class="w-ico" src="${itemIcon(it)}" alt="" onerror="this.style.visibility='hidden'" />
                <div style="min-width:0;flex:1;">
                  <div class="w-item-title">${esc(it.n)}</div>
                  <div class="w-item-sub">${tierBadge} <span class="w-badge">${subLabel}</span></div>
                </div>
              </div>
              ${!it.relicStone && chips.length ? `<div class="w-stat-list">${chips.map(c => `<span class="w-stat-chip">${c}</span>`).join('')}</div>` : ''}
              ${it.d ? `<div class="w-desc">${esc(wikiSanitizeItemDesc(it))}</div>` : ''}
              <div class="w-meta-line">
                ${it.relicStone ? '全職業可鑲嵌' : `職業：${esc(reqText(it.req))}`} ｜ 重量：${wt}${it.p ? ` ｜ 價格：${fmtGold(it.p)}` : ''}
                ${crafts.length ? `<br>⚒️ 製作：${crafts.slice(0, 3).map(c => `${esc(c.npcName)}（${esc(c.townName)}）`).join('、')}` : ''}
                ${drops.length ? `<br>🎁 掉落：${drops.slice(0, 3).map(d => `${esc(d.mobName)}<span class="w-badge ${d.grade.cls}" style="margin-left:2px;">${d.grade.label}</span>`).join(' ')}${drops.length > 3 ? ` <a href="javascript:void(0)" onclick="WikiApp.jumpDrop('${esc(it.n).replace(/'/g, "\\'")}')">+${drops.length - 3} 更多</a>` : ''}` : ''}
              </div>
            </div>`;
        }).join('')}
      </div>
      <div class="w-pager">
        <button class="w-btn" ${S.itPage <= 1 ? 'disabled' : ''} onclick="WikiApp.page('itPage',-1)">◀ 上一頁</button>
        <span>第 ${S.itPage} / ${totalPages} 頁（共 ${filtered.length} 件）</span>
        <button class="w-btn" ${S.itPage >= totalPages ? 'disabled' : ''} onclick="WikiApp.page('itPage',1)">下一頁 ▶</button>
      </div>`;
  }

  // ==================== 5. 怪物地圖（僅列真實出沒怪物與中文地名） ====================
  function renderMobs() {
    const db = DB || {};
    const kw = S.q.trim().toLowerCase();
    let pool = [];
    if (S.mobMap === 'ALL') {
      const seenMobName = new Set();
      IDX.playableMobIds.forEach(id => {
        const m = db.mobs[id];
        if (!m || !m.n || seenMobName.has(m.n)) return;
        seenMobName.add(m.n);
        pool.push({ id, m });
      });
    } else {
      const mp = IDX.maps.find(x => x.key === S.mobMap);
      pool = mp ? mp.mobs.map(id => ({ id, m: db.mobs[id] })).filter(x => x.m) : [];
    }
    pool = pool.filter(({ m }) => {
      if (S.mobBossOnly && !m.boss) return false;
      if (kw) {
        const mNames = IDX.mobMaps[m.n] ? [...IDX.mobMaps[m.n]].map(k => resolveMapName(k)).join(' ') : '';
        if (!`${m.n} ${m.race || ''} ${mNames}`.toLowerCase().includes(kw)) return false;
      }
      return true;
    }).sort((a, b) => (b.m.boss ? 1 : 0) - (a.m.boss ? 1 : 0) || (a.m.lv || 0) - (b.m.lv || 0));

    const perPage = 24;
    const totalPages = Math.max(1, Math.ceil(pool.length / perPage));
    if (S.mobPage > totalPages) S.mobPage = 1;
    const rows = pool.slice((S.mobPage - 1) * perPage, S.mobPage * perPage);
    setHeader('怪物地圖', `顯示 ${rows.length} / ${pool.length} 隻`);

    return `
      <div class="w-toolbar">
        <select class="w-select" style="max-width:360px;" onchange="WikiApp.set('mobMap',this.value,true)">
          <option value="ALL" ${S.mobMap === 'ALL' ? 'selected' : ''}>所有已出沒怪物（不分地圖・${IDX.playableMobIds.size}）</option>
          ${IDX.maps.map(mp => `<option value="${esc(mp.key)}" ${S.mobMap === mp.key ? 'selected' : ''}>${esc(mp.name)} (${mp.mobs.length})</option>`).join('')}
        </select>
        <label style="font-size:13px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
          <input type="checkbox" ${S.mobBossOnly ? 'checked' : ''} onchange="WikiApp.toggleMobBoss()" /> 👑 只顯示頭目 (BOSS)
        </label>
      </div>
      <div class="w-grid-2">
        ${rows.map(({ m }) => {
          const drops = IDX.dropRows.filter(r => r.mobName === m.n).sort((a, b) => b.grade.rank - a.grade.rank);
          const maps = IDX.mobMaps[m.n] ? [...IDX.mobMaps[m.n]].map(k => resolveMapName(k)) : [];
          const eleZh = m.e && m.e !== 'none' ? (ELE_NAMES[m.e] || m.e) : '';
          const ico = mobIcon(m);
          let special = '';
          if (m.n === '林德拜爾') special = '⚡ 攜帶幼龍蛋於野外 20% 豁免觸發';
          else if (m.n === '卡瑞') special = '⚡ 攜帶四任務道具於龍監 6 樓 20% 觸發';
          else if (m.n === '魔族暗殺團') special = '⚡ 50 級試煉於大洞穴 20% 觸發';
          else if (m.n === '巨大飛龍王') special = '⚡ 龍之谷連殺 10～20 隻飛龍 100% 喚醒';
          else if (['安塔瑞斯', '法利昂', '巴拉卡斯'].includes(m.n)) special = '⏳ 固定點三龍窟擊殺後 30 分鐘重生冷卻';
          return `
            <div class="w-card${m.boss ? ' w-card-gold' : ''}">
              <div class="w-item-head">
                ${ico ? `<img class="w-mob-img" src="${ico}" alt="" onerror="this.style.visibility='hidden'" />` : `<div class="w-mob-img" style="display:flex;align-items:center;justify-content:center;font-size:24px;">👹</div>`}
                <div style="min-width:0;flex:1;">
                  <div class="w-item-title">${m.boss ? '👑 ' : ''}${esc(m.n)} <span style="font-size:11.5px;color:#94a3b8;">Lv.${m.lv || 1}</span></div>
                  <div class="w-item-sub">
                    ${m.boss ? '<span class="w-badge w-b-boss">BOSS</span>' : ''}
                    ${m.beh ? `<span class="w-badge">${esc(m.beh)}</span>` : ''}
                    ${m.race ? `<span class="w-badge">${esc(m.race)}</span>` : ''}
                    ${eleZh ? `<span class="w-badge">屬性：${esc(eleZh)}</span>` : ''}
                    ${(m.hard && typeof renderHardSkinTierBadge === 'function') ? renderHardSkinTierBadge(m, 'wiki') : (m.hard ? '<span class="w-badge w-b-low">硬皮</span>' : '')}
                  </div>
                  <div class="w-stat-list" style="margin-top:5px;">
                    <span class="w-stat-chip">HP <b>${fmtNum(m.hp)}</b></span>
                    <span class="w-stat-chip">AC <b>${m.ac || 0}</b></span>
                    <span class="w-stat-chip">魔防 <b>${m.mr || 0}%</b></span>
                    <span class="w-stat-chip">經驗 <b>${fmtNum(m.exp)}</b></span>
                  </div>
                </div>
              </div>
              ${special ? `<div style="font-size:12px;color:#fde68a;margin:4px 0;">${special}</div>` : ''}
              ${maps.length ? `<div class="w-meta-line">📍 出沒：${esc(maps.slice(0, 4).join('、'))}${maps.length > 4 ? ` 等 ${maps.length} 處` : ''}</div>` : ''}
              ${drops.length ? `
                <div class="w-meta-line">
                  🎁 掉落（${drops.length}）：
                  <div class="w-stat-list" style="margin-top:4px;">
                    ${drops.slice(0, 10).map(d => `<span class="w-stat-chip">${esc(d.itemName)} <span class="w-badge ${d.grade.cls}">${d.grade.label}</span></span>`).join('')}
                    ${drops.length > 10 ? `<a href="javascript:void(0)" class="w-stat-chip" onclick="WikiApp.jumpDrop('${esc(m.n).replace(/'/g, "\\'")}')">查看全部 ${drops.length} 項 →</a>` : ''}
                  </div>
                </div>` : ''}
            </div>`;
        }).join('')}
      </div>
      <div class="w-pager">
        <button class="w-btn" ${S.mobPage <= 1 ? 'disabled' : ''} onclick="WikiApp.page('mobPage',-1)">◀ 上一頁</button>
        <span>第 ${S.mobPage} / ${totalPages} 頁（共 ${pool.length} 隻）</span>
        <button class="w-btn" ${S.mobPage >= totalPages ? 'disabled' : ''} onclick="WikiApp.page('mobPage',1)">下一頁 ▶</button>
      </div>`;
  }

  // ==================== 6. 製作菜單 ====================
  function renderCraft() {
    const db = DB || {};
    const kw = S.q.trim().toLowerCase();
    const towns = ['all', ...new Set(IDX.craftGroups.map(g => g.town))];
    const groups = IDX.craftGroups.filter(g => S.craftTown === 'all' || g.town === S.craftTown).map(g => {
      if (!kw) return g;
      const npcHit = `${g.npcName} ${g.town} ${g.npcTitle} ${g.npcDesc}`.toLowerCase().includes(kw);
      const recs = npcHit ? g.recipes : g.recipes.filter(r =>
        `${r.resultName} ${r.desc} ${r.req.map(q => q.name).join(' ')}`.toLowerCase().includes(kw)
      );
      return recs.length ? { ...g, recipes: recs } : null;
    }).filter(Boolean);

    const totalRec = groups.reduce((a, g) => a + g.recipes.length, 0);
    setHeader('製作菜單', `${groups.length} 位工匠・${totalRec} 條配方`);

    return `
      <div class="w-pills">
        ${towns.map(t => `<button class="w-pill${S.craftTown === t ? ' active' : ''}" onclick="WikiApp.set('craftTown','${esc(t)}')">${t === 'all' ? '全部村莊' : esc(t)}</button>`).join('')}
      </div>
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${groups.map(g => `
          <div class="w-card">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <div>
                <span class="w-badge w-b-mid">📍 ${esc(g.town)}</span>
                <strong style="font-size:16px;color:#fde68a;margin-left:6px;">${esc(g.npcName)}</strong>
                <span style="font-size:12px;color:#94a3b8;margin-left:6px;">${esc(g.npcTitle)}</span>
              </div>
              <span class="w-badge">${g.recipes.length} 配方</span>
            </div>
            ${g.npcDesc ? `<div class="w-desc" style="margin-bottom:10px;">${esc(g.npcDesc)}</div>` : ''}
            <div class="w-grid-2">
              ${g.recipes.map(r => {
                const it = db.items[r.resultId];
                return `
                  <div style="padding:9px 11px;border-radius:9px;background:#0f172a;border:1px solid #24324d;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      ${it ? `<img class="w-ico" style="width:30px;height:30px;flex:0 0 30px;" src="${itemIcon(it)}" alt="" onerror="this.style.visibility='hidden'" />` : ''}
                      <div style="font-weight:800;font-size:13.5px;color:#f8fafc;">${esc(r.resultName)}${r.cnt > 1 ? ` ×${r.cnt}` : ''}</div>
                    </div>
                    <div class="w-stat-list" style="margin-top:6px;">
                      ${r.req.map(q => `<span class="w-stat-chip">${esc(q.name)} <b>×${fmtNum(q.cnt)}</b></span>`).join('')}
                      ${r.gold ? `<span class="w-stat-chip" style="border-color:rgba(245,158,11,0.45);">💰 <b>${fmtGold(r.gold)}</b> 金幣</span>` : ''}
                    </div>
                    ${r.desc ? `<div style="font-size:11.5px;color:#94a3b8;margin-top:4px;">${esc(r.desc)}</div>` : ''}
                  </div>`;
              }).join('')}
            </div>
          </div>`).join('')}
      </div>`;
  }

  // ==================== 7. 收藏圖鑑 ====================
  function renderCollections() {
    const db = DB || {};
    const kw = S.q.trim().toLowerCase();
    const tabs = [['equip', '🗡️ 裝備收集冊'], ['misc', '🧰 道具收集冊'], ['card', '🎴 卡片收集冊'], ['relic', '🏺 遺物收集冊']];
    setHeader('收藏圖鑑', '4 大收集冊與全收集加成');

    let body = '';
    if (S.colTab === 'equip' && typeof EQUIP_CATEGORIES !== 'undefined') {
      const cats = EQUIP_CATEGORIES.filter(c => ((typeof EQUIP_CAT_ITEMS !== 'undefined' && EQUIP_CAT_ITEMS[c.key]) || []).length > 0);
      if (!S.colSub || !cats.some(c => c.key === S.colSub)) S.colSub = (cats[0] && cats[0].key) || '';
      const bonus = (typeof EQUIP_CAT_BONUS !== 'undefined' && EQUIP_CAT_BONUS[S.colSub]) || null;
      const ids = ((typeof EQUIP_CAT_ITEMS !== 'undefined' && EQUIP_CAT_ITEMS[S.colSub]) || []).filter(id => db.items[id] && db.items[id].n && (!kw || db.items[id].n.toLowerCase().includes(kw)));
      const bonusLbl = bonus ? (bonus.label || `${STAT_LABELS[bonus.stat] || bonus.stat} +${bonus.val}`) : '';
      body = `
        <div class="w-pills">${cats.map(c => `<button class="w-pill${S.colSub === c.key ? ' active' : ''}" onclick="WikiApp.set('colSub','${c.key}')">${esc(c.label || c.name)} (${((typeof EQUIP_CAT_ITEMS !== 'undefined' && EQUIP_CAT_ITEMS[c.key]) || []).length})</button>`).join('')}</div>
        ${bonusLbl ? `<div class="w-card w-card-gold" style="margin-bottom:12px;">🏆 全收集完成加成：<b>${esc(bonusLbl)}</b></div>` : ''}
        <div class="w-grid-4">${ids.map(id => { const it = db.items[id]; return `<div class="w-card" style="padding:9px 10px;display:flex;align-items:center;gap:8px;"><img class="w-ico" style="width:28px;height:28px;flex:0 0 28px;" src="${itemIcon(it)}" alt="" onerror="this.style.visibility='hidden'" /><span style="font-size:12.5px;font-weight:700;">${esc(it.n)}</span></div>`; }).join('')}</div>`;
    } else if (S.colTab === 'misc' && typeof MISC_CATEGORIES !== 'undefined') {
      const cats = MISC_CATEGORIES.filter(c => ((typeof MISC_CAT_ITEMS !== 'undefined' && MISC_CAT_ITEMS[c.key]) || []).length > 0);
      if (!S.colSub || !cats.some(c => c.key === S.colSub)) S.colSub = (cats[0] && cats[0].key) || '';
      const bonus = (typeof MISC_CAT_BONUS !== 'undefined' && MISC_CAT_BONUS[S.colSub]) || null;
      const ids = ((typeof MISC_CAT_ITEMS !== 'undefined' && MISC_CAT_ITEMS[S.colSub]) || []).filter(id => db.items[id] && db.items[id].n && (!kw || db.items[id].n.toLowerCase().includes(kw)));
      const bonusLbl = bonus ? (bonus.label || `${STAT_LABELS[bonus.stat] || bonus.stat} +${bonus.val}`) : '';
      body = `
        <div class="w-pills">${cats.map(c => `<button class="w-pill${S.colSub === c.key ? ' active' : ''}" onclick="WikiApp.set('colSub','${c.key}')">${esc(c.label || c.name)} (${((typeof MISC_CAT_ITEMS !== 'undefined' && MISC_CAT_ITEMS[c.key]) || []).length})</button>`).join('')}</div>
        ${bonusLbl ? `<div class="w-card w-card-gold" style="margin-bottom:12px;">🏆 全收集完成加成：<b>${esc(bonusLbl)}</b></div>` : ''}
        <div class="w-grid-4">${ids.slice(0, 160).map(id => { const it = db.items[id]; return `<div class="w-card" style="padding:9px 10px;display:flex;align-items:center;gap:8px;"><img class="w-ico" style="width:28px;height:28px;flex:0 0 28px;" src="${itemIcon(it)}" alt="" onerror="this.style.visibility='hidden'" /><span style="font-size:12.5px;font-weight:700;">${esc(it.n)}</span></div>`; }).join('')}</div>`;
    } else if (S.colTab === 'card' && typeof CARD_REGIONS !== 'undefined') {
      const regs = CARD_REGIONS;
      if (!S.colSub || !regs.some(r => r.key === S.colSub)) S.colSub = regs[0].key;
      const reg = regs.find(r => r.key === S.colSub) || regs[0];
      const mobs = ((typeof CARD_REGION_MOBS !== 'undefined' && CARD_REGION_MOBS[S.colSub]) || []).filter(n => !kw || n.toLowerCase().includes(kw));
      const statName = (typeof CARD_STAT_LABEL !== 'undefined' && CARD_STAT_LABEL[reg.stat]) || STAT_LABELS[reg.stat] || '';
      const bonusStr = (statName && Array.isArray(reg.vals)) ? `${statName}：普 +${reg.vals[0]} ／ 銀 +${reg.vals[1]} ／ 金 +${reg.vals[2]}` : '';
      body = `
        <div class="w-pills">${regs.map(r => `<button class="w-pill${S.colSub === r.key ? ' active' : ''}" onclick="WikiApp.set('colSub','${r.key}')">${esc(r.name)} (${((typeof CARD_REGION_MOBS !== 'undefined' && CARD_REGION_MOBS[r.key]) || []).length})</button>`).join('')}</div>
        ${bonusStr ? `<div class="w-card w-card-gold" style="margin-bottom:12px;">🏆 地區完成加成（普／銀／金）：<b>${esc(bonusStr)}</b></div>` : ''}
        <div class="w-grid-4">${mobs.map(n => `<div class="w-card" style="padding:9px 11px;font-size:13px;font-weight:700;">🎴 ${esc(n)}</div>`).join('')}</div>`;
    } else {
      const ids = Object.keys(db.items || {}).filter(id => db.items[id] && db.items[id].relic && db.items[id].n && (!kw || db.items[id].n.toLowerCase().includes(kw)));
      const tipCard = `<div class="w-card w-card-gold" style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;"><span>💎 本頁共收錄 <b>${ids.length} 件</b>遺物（含 <b>${IDX.relicStones.length} 顆遺物石</b>與 <b>${Math.max(0, ids.length - IDX.relicStones.length)} 件</b>特殊道具遺物）。</span><button type="button" class="w-btn w-btn-primary" onclick="WikiApp.go('relics')">前往遺物石資料庫 →</button></div>`;
      body = tipCard + `<div class="w-grid-3">${ids.map(id => { const it = db.items[id]; return `<div class="w-card"><div class="w-item-head"><img class="w-ico" src="${itemIcon(it)}" alt="" onerror="this.style.visibility='hidden'" /><div><div class="w-item-title" style="color:#67e8f9;">${esc(it.n)}</div><div class="w-desc">${esc(wikiSanitizeItemDesc(it))}</div></div></div></div>`; }).join('')}</div>`;
    }

    return `
      <div class="w-pills">${tabs.map(([k, l]) => `<button class="w-pill${S.colTab === k ? ' active' : ''}" onclick="WikiApp.setColTab('${k}')">${l}</button>`).join('')}</div>
      ${body}`;
  }

  // ==================== 8. 寵物＆召喚圖鑑 ====================
  function renderPets() {
    setHeader('寵物＆召喚圖鑑', '寵物圖鑑・誘捕・召喚術・成長公式');
    const petEntries = (typeof PET_BOOK !== 'undefined' && PET_BOOK) ? Object.entries(PET_BOOK) : [];
    const kw = S.q.trim().toLowerCase();
    const tabs = [['book', '🐾 寵物圖鑑'], ['summon', '🧙 召喚術圖鑑'], ['lure', '🍖 捕捉與誘餌'], ['formula', '📊 成長公式']];
    const kindLabels = { phys: '物理型', mag: '魔法型', spec: '特殊型' };

    let body = '';
    if (S.petTab === 'summon') {
      const tiers = typeof SUMMON_TIERS !== 'undefined' && Array.isArray(SUMMON_TIERS) ? SUMMON_TIERS : [];
      const zTiers = typeof ZOMBIE_TIERS !== 'undefined' && Array.isArray(ZOMBIE_TIERS) ? ZOMBIE_TIERS : [];
      body = `
        <div class="w-card w-card-purple w-guide-sec">
          <h3>🧙 召喚術核心規則（共 ${tiers.length} 階）</h3>
          <ul>
            <li><b>無召喚控制戒指</b>：固定召喚「已解鎖最高階（上限 Lv.52 魔熊階）」預設怪；習得《終極召喚術》且 Lv.80+ 預設召喚 <b>深淵黑豹王</b>。</li>
            <li><b>裝備召喚控制戒指</b>：可自由挑選特定召喚物，並解鎖 Lv.56～72 高階召喚獸（黑豹需 Lv.72、魅力 44）；Lv.28～48 階召喚上限由 5 隻提升至 6 隻。</li>
            <li><b>攻速與特效</b>：攻速由實際攻擊幀數決定；高階召喚獸具備全體魔法、劇毒噴射、寒冰緩速與地面震裂暈眩等專屬技能。</li>
          </ul>
        </div>
        <div class="w-table-wrap">
          <table class="w-table">
            <thead><tr><th>解鎖等級</th><th>召喚獸名稱</th><th>魔物等級</th><th>HP</th><th>攻速(ticks)</th><th>上限／條件</th><th>專屬觸發技</th></tr></thead>
            <tbody>
              ${tiers.flatMap(t => (t.mobs || []).filter(m => !kw || m.n.toLowerCase().includes(kw)).map(m => {
                const conds = [];
                if (m.ring) conds.push('需召喚控制戒');
                if (t.reqCha) conds.push(`魅力 ${t.reqCha}`);
                if (t.reqSkill) conds.push('需終極召喚術');
                const procs = (m.proc || []).map(p => `${p.name} (${Math.round((p.p || 0) * 100)}%)`).join('、');
                return `<tr>
                  <td><b>Lv.${t.reqLv}</b></td>
                  <td><b>${esc(m.n)}</b></td>
                  <td>Lv.${m.lv}</td>
                  <td>${fmtNum(m.hp)}</td>
                  <td>${m.aspd}</td>
                  <td>${t.fixedCount ? `固定 ${t.fixedCount} 隻` : `最多 ${t.cap}/${t.ringCap} 隻`}${conds.length ? `・<span class="w-badge w-b-mid">${esc(conds.join('、'))}</span>` : ''}</td>
                  <td style="font-size:12px;color:#7dd3fc;">${esc(procs || '普攻')}</td>
                </tr>`;
              })).join('')}
            </tbody>
          </table>
        </div>
        ${zTiers.length ? `
          <div class="w-card w-guide-sec" style="margin-top:12px;">
            <h3>🧟 造屍術階級表</h3>
            <div class="w-stat-list">${zTiers.map(z => `<span class="w-stat-chip">Lv.${z.reqLv}+ → Lv.${z.lv} 殭屍 <b>HP ${fmtNum(z.hp)}</b></span>`).join('')}</div>
          </div>` : ''}`;
    } else if (S.petTab === 'book') {
      const tiers = [['all', '全部階級'], [0, '一般型態'], [1, '高等進化'], [2, '特殊／神龍']];
      const list = petEntries.filter(([name, p]) => {
        if (S.petTier !== 'all' && String(p.tier || 0) !== String(S.petTier)) return false;
        if (kw) {
          const skTxt = (p.sk || []).map(s => s.n || '').join(' ');
          if (!`${name} ${p.evo || ''} ${skTxt} ${kindLabels[p.kind] || ''}`.toLowerCase().includes(kw)) return false;
        }
        return true;
      });
      body = `
        <div class="w-pills">${tiers.map(([k, l]) => `<button class="w-pill${String(S.petTier) === String(k) ? ' active' : ''}" onclick="WikiApp.set('petTier','${k}')">${l}</button>`).join('')}</div>
        <div class="w-grid-3">
          ${list.map(([name, p]) => {
            const ico = mobIcon(name);
            const kLabel = (typeof PET_KIND_LABEL !== 'undefined' && PET_KIND_LABEL[p.kind]) || kindLabels[p.kind] || '';
            const tierTag = p.tier === 2 ? '<span class="w-badge w-b-mythic">神寵／特殊</span>'
              : (p.tier === 1 ? '<span class="w-badge w-b-mid">高等進化</span>' : '<span class="w-badge">基礎型態</span>');
            const hpTxt = p.hp0 != null ? `${p.hp0}` : '繼承進化前';
            const mpTxt = p.mp0 != null ? `${p.mp0}` : '繼承進化前';
            const hpUp = Array.isArray(p.hpUp) ? `+${p.hpUp[0]}~${p.hpUp[1]}/級` : '';
            const mpUp = Array.isArray(p.mpUp) ? `+${p.mpUp[0]}~${p.mpUp[1]}/級` : '';
            const skills = Array.isArray(p.sk) ? p.sk : [];
            return `
              <div class="w-card${p.tier === 2 ? ' w-card-gold' : ''}">
                <div class="w-item-head">
                  ${ico ? `<img class="w-mob-img" style="width:54px;height:54px;flex:0 0 54px;" src="${ico}" alt="" onerror="this.style.visibility='hidden'" />` : `<div class="w-mob-img" style="width:54px;height:54px;flex:0 0 54px;display:flex;align-items:center;justify-content:center;font-size:22px;">🐾</div>`}
                  <div style="min-width:0;flex:1;">
                    <div class="w-item-title">${esc(name)}</div>
                    <div class="w-item-sub">${tierTag} <span class="w-badge">${esc(kLabel)}</span>${p.lv0 ? ` <span class="w-badge">初始 Lv.${p.lv0}</span>` : ''}</div>
                  </div>
                </div>
                <div class="w-stat-list">
                  <span class="w-stat-chip">基礎 HP <b>${esc(hpTxt)}</b></span>
                  <span class="w-stat-chip">基礎 MP <b>${esc(mpTxt)}</b></span>
                  ${hpUp ? `<span class="w-stat-chip">血量成長 <b>${hpUp}</b></span>` : ''}
                  ${mpUp ? `<span class="w-stat-chip">魔力成長 <b>${mpUp}</b></span>` : ''}
                  <span class="w-stat-chip">攻速 <b>${p.apm || 0}</b> 次/分</span>
                  ${p.capm ? `<span class="w-stat-chip">施速 <b>${p.capm}</b> 次/分</span>` : ''}
                  ${p.cha ? `<span class="w-stat-chip">魅力需求 <b>${p.cha}</b></span>` : ''}
                  ${p.evo ? `<span class="w-stat-chip" style="border-color:rgba(245,158,11,0.45);">進化 → <b>${esc(p.evo)}</b></span>` : ''}
                </div>
                ${skills.length ? `<div class="w-meta-line">✨ 專屬技能：${skills.map(s => `${esc(s.n)}${s.mp ? `（MP ${s.mp}${s.aoe ? '・範圍' : ''}）` : ''}`).join('、')}</div>` : ''}
              </div>`;
          }).join('')}
        </div>`;
    } else if (S.petTab === 'lure') {
      const lures = (typeof PET_LURES !== 'undefined' && PET_LURES) ? Object.entries(PET_LURES) : [];
      // 從 DB.items 反查對應的誘捕道具
      const baitByLureKey = {};
      Object.values((DB && DB.items) || {}).forEach(it => {
        if (it && it.eff === 'petlure' && it.lureKey) {
          if (!baitByLureKey[it.lureKey]) baitByLureKey[it.lureKey] = [];
          baitByLureKey[it.lureKey].push(it.n);
        }
      });
      body = `
        <div class="w-card w-guide-sec">
          <h3>🍖 寵物誘捕與保管規則</h3>
          <ul>
            <li>使用誘捕道具後獲得 <b>600 秒</b>誘捕狀態；期間擊殺對應野生動物即可收服至寵物保管所（上限 <b>32 隻</b>，同時最多出戰 <b>4 隻</b>，依魅力決定可帶數量）。</li>
            <li>裝備遺物「馴獸師的飼料袋」可視為常駐全部誘捕狀態，不消耗誘餌。</li>
          </ul>
        </div>
        <div class="w-table-wrap"><table class="w-table">
          <thead><tr><th>誘捕狀態</th><th>對應誘餌道具</th><th>擊殺目標 → 收服寵物</th></tr></thead>
          <tbody>
            ${lures.map(([k, v]) => {
              const mobMap = (v && v.mobs && typeof v.mobs === 'object') ? Object.entries(v.mobs) : [];
              const pairText = mobMap.map(([mob, pet]) => mob === pet ? mob : `${mob} → ${pet}`).join('、');
              const baits = (baitByLureKey[k] || []).join('、') || '商城／怪物掉落誘餌';
              return `<tr><td><b>${esc((v && v.n) || '誘捕狀態')}</b></td><td>${esc(baits)}</td><td>${esc(pairText)}</td></tr>`;
            }).join('')}
          </tbody>
        </table></div>`;
    } else {
      const gs = (typeof _PET_G !== 'undefined' && _PET_G) ? Object.entries(_PET_G) : [];
      const blDefs = (typeof PET_BLOODLINE_DEFS !== 'undefined' && PET_BLOODLINE_DEFS) ? Object.values(PET_BLOODLINE_DEFS) : [];
      const lizTraits = (typeof PET_LIZARD_LEADER_TRAITS !== 'undefined' && PET_LIZARD_LEADER_TRAITS) ? Object.entries(PET_LIZARD_LEADER_TRAITS) : [];
      const petGearIds = ['pet_fang_legend_dragon', 'pet_fang_mythic_shilen', 'pet_arm_legend_scale', 'pet_arm_mythic_aegis'];
      const petGears = petGearIds.map(id => (DB && DB.items && DB.items[id]) ? [id, DB.items[id]] : null).filter(Boolean);
      body = `
        <div class="w-card w-card-purple w-guide-sec">
          <h3>👑 統御專精系統（召喚專精 ＆ 寵物專精）</h3>
          <ul>
            <li><b>三態開關</b>：於隊伍面板自由切換 <b>⚔️ 協戰模式</b>（預設，本體 100% 輸出）、<b>🧙 召喚專精</b>（法師／妖精專屬）或 <b>🐾 寵物專精</b>（全職業可選）。安全區即時切換，野外切換有 10 秒契約重整冷卻。</li>
            <li><b>能力轉譯與硬頂</b>：開啟專精時本體直傷 <b>×0.50</b>，本體攻擊重鑄詞綴、爆擊與攻速（上限 60%）轉移給隨從；統御加算總上限 <b>+290%</b>（3.9×），全來源總減傷硬頂 <b>75%</b>（最低承傷 25%），倒地 <b>8／16／24 秒</b>免費重組不燒復活卷軸。</li>
            <li><b>召喚專精・自動號令（3 大契約技）</b>：本體命中／擊殺累積號令值至 100 自動觸發——獸王系<b>【影裂】</b>（範圍斬擊＋破甲 4s）、死靈系<b>【屍骸輪迴】</b>（引爆骷髏＋8 秒免費補招）、精靈系<b>【同調射擊】</b>（屬性連發共鳴）。</li>
            <li><b>寵物專精・1 領隊 3 僚寵</b>：出戰上限 4 隻（領隊 55% 權重、僚寵合計 45%），全隊僚寵自動共享領隊的寵物武器與護甲（與自身裝備取高者）；王族開啟寵物專精時「夥伴精通」+50% 進加算池，傭兵魅力倍率鎖 100 CHA。</li>
          </ul>
        </div>
        <div class="w-card w-card-gold w-guide-sec" style="margin-top:12px;">
          <h3>🧬 32 格血統傳承牧場（Lv.0 → Lv.5）</h3>
          <ul>
            <li>於寵物保管所可將<b>未鎖定且未出戰</b>的重複寵物轉化為對應血統印記（一般型態 +1、進化／神話蜥蜴 +3，Lv.30 以上額外 +1；身上裝備自動退回背包，同模式角色共通）。</li>
            <li>升級門檻：Lv.1（2 枚）／Lv.2（5 枚）／Lv.3（9 枚）／Lv.4（14 枚）／<b>Lv.5 滿級（20 枚）</b>。</li>
          </ul>
          ${blDefs.length ? `<div class="w-table-wrap" style="margin-top:8px;"><table class="w-table">
            <thead><tr><th>血統</th><th>代表寵物</th><th>基礎效果（Lv.0）</th><th>牧場滿級成長（Lv.5）</th></tr></thead>
            <tbody>${blDefs.map(b => {
              const lv5Note = b.key === 'dragon_blood' ? '命中 +16、攻速 +15%（仍守 60% 總頂）'
                : b.key === 'iron_guard' ? '存活且血量 ≥20% 鐵壁寵代承 17% 單體傷害（不限領隊）'
                : b.key === 'armor_break' ? '破甲 25% DR＋20 主動硬皮穿透'
                : b.key === 'tactical_disrupt' ? '每層異常 +10% 傷（3 層 +30% 進 +290% 頂）＋5 主動硬皮穿透'
                : '普攻 40% 機率濺射最多 3 名鄰近敵人（45% 傷害）';
              return `<tr><td><b>${b.icon} ${esc(b.name)}</b></td><td>${esc(b.short)}系</td><td>${esc(b.desc)}</td><td style="color:#fde68a;">${esc(lv5Note)}</td></tr>`;
            }).join('')}</tbody>
          </table></div>` : ''}
        </div>
        <div class="w-card w-guide-sec" style="margin-top:12px;">
          <h3>🥚 四屬神話蜥蜴龍蛋保底 ＆ 領隊特性</h3>
          <ul>
            <li>除既有極稀有完整龍蛋（0.01%）外，四大龍、被侵蝕四大龍與對應精英皆掉落<b>四屬神話龍蛋碎片</b>；集滿 <b>50 片</b>即可於背包或寵物保管所啟動孵化槽，擊殺 <b>300 隻</b>非建築魔物（不含離線掛機）自動孵化（32 格滿時保留於孵化槽待清位後領取）。</li>
            <li>神話蜥蜴擔任<b>寵物專精存活領隊</b>時啟用專屬規則型領隊特性（嚴守 +290% 加算頂與 75% 減傷頂）：</li>
          </ul>
          ${lizTraits.length ? `<div class="w-table-wrap" style="margin-top:8px;"><table class="w-table">
            <thead><tr><th>神話蜥蜴</th><th>領隊特性</th><th>效果說明</th></tr></thead>
            <tbody>${lizTraits.map(([petName, t]) => `<tr><td><b>${t.icon} ${esc(petName)}</b></td><td><b>${esc(t.name)}</b></td><td>${esc(t.desc)}</td></tr>`).join('')}</tbody>
          </table></div>` : ''}
        </div>
        ${petGears.length ? `<div class="w-card w-guide-sec" style="margin-top:12px;">
          <h3>⚔️ 傳說／神話寵物裝備（領隊 1 套全隊共享・不開重鑄池）</h3>
          <div class="w-table-wrap" style="margin-top:8px;"><table class="w-table">
            <thead><tr><th>裝備名稱</th><th>階級／上限</th><th>主要屬性與特效</th><th>主要掉落來源</th></tr></thead>
            <tbody>${petGears.map(([id, it]) => {
              const tierStr = it.mythic ? '<span class="w-badge w-b-mythic">神話 (+' + (it.maxEn || 7) + ')</span>' : '<span class="w-badge w-b-gold">傳說 (+' + (it.maxEn || 5) + ')</span>';
              const srcStr = id === 'pet_fang_legend_dragon' ? '四大龍／被侵蝕四大龍／邪惡的鐮刀死神'
                : id === 'pet_arm_legend_scale' ? '四大龍／被侵蝕四大龍／邪惡的鐮刀死神'
                : id === 'pet_fang_mythic_shilen' ? '吉爾塔斯／毀滅的闇龍・哈爾巴斯／狂亂的光龍・奧拉奇里亞／邪惡的鐮刀死神／被侵蝕林德拜爾＆巴拉卡斯'
                : '吉爾塔斯／毀滅的闇龍・哈爾巴斯／狂亂的光龍・奧拉奇里亞／邪惡的鐮刀死神／被侵蝕安塔瑞斯＆法利昂';
              return `<tr><td><b>${esc(it.n)}</b></td><td>${tierStr}</td><td>${esc(it.d || '')}</td><td style="font-size:12px;color:#cbd5e1;">${esc(srcStr)}</td></tr>`;
            }).join('')}</tbody>
          </table></div>
        </div>` : ''}
        <div class="w-card w-guide-sec" style="margin-top:12px;">
          <h3>📊 寵物戰鬥成長係數</h3>
          <ul>
            <li>組隊狩獵經驗不拆分：每隻未倒地出戰寵物皆獲得完整玩家份額（不受玩家 Lv.100 封頂影響）。</li>
            <li>王族「統御光環」會依存活傭兵＋寵物數量疊加額外輸出（最高 8 層）。</li>
            <li>寵物達到 <b>Lv.30</b> 以上即可使用「進化果實／勝利果實」進化為高等型態或黃金龍（繼承進化前體質並大幅提升攻速與成長）。</li>
          </ul>
          <div class="w-table-wrap" style="margin-top:10px;"><table class="w-table">
            <thead><tr><th>成長型態</th><th>初始攻擊</th><th>每級攻擊成長</th><th>每級技能成長</th><th>每級命中成長</th></tr></thead>
            <tbody>${gs.map(([k, v]) => `<tr><td><b>${esc(kindLabels[k] || k)}</b></td><td>${v.atk0}</td><td>+${v.atkG}</td><td>+${v.skillG}</td><td>+${v.hitG}</td></tr>`).join('')}</tbody>
          </table></div>
        </div>`;
    }
    return `<div class="w-pills">${tabs.map(([k, l]) => `<button class="w-pill${S.petTab === k ? ' active' : ''}" onclick="WikiApp.set('petTab','${k}')">${l}</button>`).join('')}</div>${body}`;
  }

  // ==================== 9. 變身＆鍛造系統（完整變身表＋六大鍛造強化詳解） ====================
  function renderMorphs() {
    setHeader('變身＆鍛造系統', '完整變身表＋六大鍛造強化詳解');
    const tabs = [['list', '🦋 變身全覽與卷軸規則'], ['forge', '🔥 鍛造與進階強化詳解']];
    if (S.morphTab === 'forge') {
      const qSteps = typeof QUALITY_UPGRADE_STEPS !== 'undefined' ? QUALITY_UPGRADE_STEPS : [];
      const rSteps = typeof RELIC_BREAKTHROUGH_STEPS !== 'undefined' ? RELIC_BREAKTHROUGH_STEPS : [];
      const refTiers = typeof REFORGE_TIER_ORDER !== 'undefined' ? REFORGE_TIER_ORDER : [];
      const refTierCfgs = typeof REFORGE_TIERS !== 'undefined' ? Object.values(REFORGE_TIERS) : [];
      const refFocus = typeof REFORGE_WEAPON_FOCUS_META !== 'undefined' ? Object.values(REFORGE_WEAPON_FOCUS_META) : [];
      const refPools = typeof REFORGE_AFFIX_POOLS !== 'undefined' ? REFORGE_AFFIX_POOLS : {};
      const relicPools = typeof RELIC_AFFIX_POOLS !== 'undefined' ? RELIC_AFFIX_POOLS : {};
      const t12Subs = typeof RELIC_T12_SUB_AFFIXES !== 'undefined' ? Object.values(RELIC_T12_SUB_AFFIXES) : [];
      const bloodRates = typeof BLOOD_EXCHANGE_RATES !== 'undefined' ? BLOOD_EXCHANGE_RATES : [];
      const fmtMats = mats => (mats || []).map(m => `<span class="w-stat-chip">${esc(m.name)} <b>×${fmtNum(m.count)}</b>${m.altName ? `（或 ${esc(m.altName)}×${fmtNum(m.altCount)}）` : ''}</span>`).join('');
      const fmtProbs = probs => Object.entries(probs || {}).map(([k, p]) => {
        const meta = (typeof REFORGE_TIER_META !== 'undefined' && REFORGE_TIER_META[k]) ? REFORGE_TIER_META[k] : null;
        return `<span class="w-badge" style="${meta ? `color:${meta.color};border-color:${meta.border};` : ''}">${esc((meta && meta.label) || k)} ${Math.round(p * 100)}%</span>`;
      }).join(' ');

      const fTabs = [
        ['all', '📋 全部展開'],
        ['quality', '🔨 品質升階'],
        ['reforge', '🎲 詞綴重鑄'],
        ['breakthrough', '⭐ 遺物突破'],
        ['relicstone', '💎 遺物石工坊'],
        ['blood', '🩸 血祭祭壇'],
        ['mythic', '⚡ 神話＆魔眼']
      ];
      const show = k => S.forgeSec === 'all' || S.forgeSec === k;

      const secQuality = show('quality') ? `
        <div class="w-card w-guide-sec">
          <h3>🔨 1. 品質升階（奇岩・侏儒鍛造壇・布倫）</h3>
          <ul>
            <li><b>適用對象</b>：限<b>已裝備</b>之武器／防具／飾品（排除箭矢、魔法娃娃、魔眼、寵物裝備與席琳遺骸）。</li>
            <li><b>五階品質增幅</b>：<b>普通 (+0%) → 優良 (+50%) → 精良 (+100%) → 完美 (+200%) → 大師 (+500%)</b>，放大裝備本身的固定基礎數值（六圍、AC、MR、傷害、命中等；負值攻速懲罰等不放大）。</li>
            <li><b>失敗懲罰</b>：失敗會<b>降 1 階</b>（不會歸零、不會爆裝），消耗的材料與金幣不退還。</li>
            <li><b>防降保護</b>：勾選使用<b>侏儒守護符</b>可防止失敗降階（金幣直購 1 億、持城 8 折 8,000 萬，或於妖魔堡血祭祭壇以 80,000 妖魔之血兌換）。</li>
            <li><b>保底機制</b>：全域升階累計失敗滿 <b>${typeof QUALITY_PITY_THRESHOLD !== 'undefined' ? QUALITY_PITY_THRESHOLD : 8} 次</b>，下一次 <b>100% 必成</b>！中途自然成功<b>不歸零</b>，僅觸發保底必成時才歸零。</li>
          </ul>
          ${qSteps.length ? `<div class="w-table-wrap"><table class="w-table"><thead><tr><th>目標階</th><th>成功率</th><th>金幣費用</th><th>需求材料（累加制）</th></tr></thead><tbody>${qSteps.map((s, i) => `<tr><td><b>${(typeof QUALITY_TIER_NAMES !== 'undefined' && QUALITY_TIER_NAMES[i + 1]) || ('第 ' + (i + 1) + ' 階')}</b></td><td>${Math.round((s.rate || s.successRate || 0) * 100)}%</td><td>${fmtGold(s.gold || 0)}</td><td><div class="w-stat-list" style="margin:0;">${fmtMats(s.materials)}</div></td></tr>`).join('')}</tbody></table></div>` : ''}
        </div>` : '';

      const renderReforgePoolList = (label, arr) => {
        if (!Array.isArray(arr) || !arr.length) return '';
        return `<details style="margin-top:6px;"><summary style="cursor:pointer;color:#93c5fd;font-weight:700;">📖 展開【${label}】詞綴池（共 ${arr.length} 種：一般 → 創世數值範圍）</summary>
          <div class="w-table-wrap" style="margin-top:6px;"><table class="w-table"><thead><tr><th>詞綴名稱</th><th>一般(白)</th><th>神話(紅)</th><th>創世(炫金)</th></tr></thead><tbody>
          ${arr.map(a => `<tr><td><b>${esc(a.name)}</b></td><td>${esc((a.white && a.white.text) || '-')}</td><td style="color:#f87171;">${esc((a.mythic && a.mythic.text) || '-')}</td><td style="color:#f472b6;">${esc((a.genesis && a.genesis.text) || '-')}</td></tr>`).join('')}
          </tbody></table></div></details>`;
      };

      const secReforge = show('reforge') ? `
        <div class="w-card w-guide-sec">
          <h3>🎲 2. 裝備詞綴重鑄 3.0（奇岩黑市重鑄所・朵林）</h3>
          <ul>
            <li><b>適用對象</b>：限<b>已裝備</b>之武器／防具／飾品；重鑄材料優先扣背包，不足時自動讀取倉庫（上鎖物品不會被扣）。</li>
            <li><b>七大詞綴品階</b>：${refTiers.slice().reverse().map(k => {
              const m = (typeof REFORGE_TIER_META !== 'undefined' && REFORGE_TIER_META[k]) ? REFORGE_TIER_META[k] : null;
              return `<span class="w-badge" style="${m ? `color:${m.color};border-color:${m.border};` : ''}">${esc((m && m.label) || k)}</span>`;
            }).join(' → ')}。</li>
            <li><b>品階 × 祝福開槽與檔位上限</b>：<b>普通</b> 1 槽／T1（祝福不加槽）；<b>罕見～稀有</b> 1 槽（祝福 2 槽）／T2；<b>英雄～傳說</b> 2 槽（祝福 3 槽）／T3；<b>神話</b> 3 槽（祝福解鎖第 4 槽）／T4（內衣暫豁免）。</li>
            <li><b>雙軌鎖定倍率與獨立保底</b>：最多可鎖定 <code>總槽數 − 1</code> 條；<b>金幣倍率 ×1/2/4/8</b>、<b>材料與創世能量倍率 ×1/2/3/4</b>；10 抽神話／創世保底改為<b>每件裝備獨立計算</b>。</li>
            <li><b>⚡ 創世能量計量池</b>：專供 T4 太初重鑄，於重鑄所手動注入多餘核心轉換（傳說神兵精粹 1 點；哈爾巴斯之心／死神的氣息／吉爾塔斯的思念 5 點；光龍之魂保留給神話祝福儀式不列入注入）。</li>
            <li><b>✨ 神聖祝福儀式（罕見以上可用・英雄以上含光龍材料）</b>：100% 成功、不爆裝、不洗強化與詞綴（罕見 300 萬／稀有 1,000 萬／英雄 3,000 萬＋光龍鱗片×2／傳說 1 億＋鱗片×5＋精粹×3／神話 10 億＋光龍之魂×1＋鱗片×10）；另提供<b>路線 B 天然祝福轉移</b>（消耗同品階同大類天然祝福裝，免儀式材料、金幣 30%）。儀式／轉移祝福不可當鍛造基底繼承或再次轉移。</li>
            <li><b>詞綴品階共鳴</b>：單件裝備同時擁有 <b>3 條生效神話+</b> 詞綴 → 全詞綴效用 <b>+10%</b>；達 <b>3 條創世</b> 或 <b>4 條神話+</b> → 全詞綴效用 <b>+20%</b>（碎甲僅增傷吃共鳴，觸發率與層數上限不膨脹）！</li>
            <li><b>⚖️ 全身軟衰減（DR-Stack）與物魔對齊</b>：同名百分比詞綴依高至低排序，第 <b>1～3 條 100%</b>、<b>4～5 條 70%</b>、<b>6～7 條 50%</b>、<b>8 條以上 30%</b>（固定數值不衰減），並設有全身重鑄硬頂（物理／魔法終極增幅皆為獨立乘區，硬頂 220%／180%；頭目特攻 150%、全終傷 130%、吸血 12%、減傷 45%、無屬魔減 60%、四屬抗 160、全異抗 85%、移速 60%、耗魔減免 50%、金幣 300%／經驗 150%／掉寶 200%）；力拔／極速／賢者屬性連動統一採分段推演至 500（1~100 全額、101~300 折半、301~500 四分之一）。</li>
            <li><b>智慧武器定向</b>：${refFocus.map(f => `<b style="color:${f.color};">${esc(f.label)}</b>（${esc(f.desc)}）`).join('；')}。</li>
          </ul>
          ${refTierCfgs.length ? `<div class="w-table-wrap"><table class="w-table"><thead><tr><th>重鑄檔次</th><th>基礎金幣</th><th>基礎材料（一般／經典）</th><th>品階機率／保底</th></tr></thead><tbody>${refTierCfgs.map(t => {
            const hasClassicDiff = Array.isArray(t.classicMaterials) && JSON.stringify(t.classicMaterials) !== JSON.stringify(t.materials);
            return `<tr><td><b style="color:${t.color};">${esc(t.name)}</b><div style="font-size:11px;color:#94a3b8;">${esc(t.shortDesc || '')}</div></td><td>${fmtGold(t.gold || 0)}</td><td><div class="w-stat-list" style="margin:0;">${fmtMats(t.materials)}${t.genesisEnergy ? `<span class="w-badge" style="color:#f472b6;border-color:#f472b6;">⚡創世能量 ×${t.genesisEnergy}</span>` : ''}</div>${hasClassicDiff ? `<div class="w-stat-list" style="margin:4px 0 0;padding-top:4px;border-top:1px dashed rgba(148,163,184,0.28);"><span class="w-badge" style="color:#fde68a;border-color:#b45309;">經典模式</span>${fmtMats(t.classicMaterials)}</div>` : ''}</td><td><div style="display:flex;flex-wrap:wrap;gap:4px;">${fmtProbs(t.probs)}</div>${t.pityMax ? `<div style="margin-top:4px;font-size:11px;color:#fde68a;">🛡️ 裝備獨立保底：累計 ${t.pityMax} 抽必出「${esc((REFORGE_TIER_META[t.pityTier] && REFORGE_TIER_META[t.pityTier].label) || t.pityTier)}+」</div>` : ''}</td></tr>`;
          }).join('')}</tbody></table></div>` : ''}
          ${renderReforgePoolList('武器', refPools.weapon)}
          ${renderReforgePoolList('防具', refPools.armor)}
          ${renderReforgePoolList('飾品', refPools.accessory)}
        </div>` : '';

      const secBreakthrough = show('breakthrough') ? `
        <div class="w-card w-guide-sec">
          <h3>⭐ 3. 遺物突破（奇岩／亞丁・遺物突破祭壇・賽菈）</h3>
          <ul>
            <li><b>最高星數</b>：<b>★★★（3 星）</b>，支援「武器遺物」、「防具遺物」、「飾品遺物」以及「<b>50% 滿值遺物石</b>」。</li>
            <li><b>武器遺物</b>：每星固定放大基礎威力（<b>★ +25% ／ ★★ +50% ／ ★★★ +100%</b>），無詞綴、無重置功能；<b style="color:#f87171;">⚠️ 未加護符失敗將直接摧毀裝備！</b></li>
            <li><b>防具遺物</b>：首次突破從 12 種詞綴隨機綁定 1 條，後續升星只強化同條數值；失敗會<b>打回未突破</b>（未加護符）。</li>
            <li><b>飾品遺物</b>：從 4 種爆擊向詞綴（物爆率／魔爆率／物爆傷／魔爆傷）隨機綁定 1 條；失敗會<b>清空詞綴</b>（未加護符）。</li>
            <li><b>50% 滿值遺物石極限覺醒</b>：已洗滿 50% 效能的遺物石可再突破至 <b>${(typeof RELIC_STONE_STAR_PCTS !== 'undefined' ? RELIC_STONE_STAR_PCTS.slice(1).map((p, i) => `${'★'.repeat(i + 1)} ${p}%`).join(' → ') : '★ 55% → ★★ 62% → ★★★ 70%')}</b>（無重置功能）。</li>
            <li><b>防爆保護＆保底</b>：使用<b>亞丁王室護符</b>（直購 2.5 億／持城 8 折 2 億／血祭 150,000 血）可免除失敗爆裝或回退；角色全域累計失敗滿 <b>${typeof RELIC_PITY_THRESHOLD !== 'undefined' ? RELIC_PITY_THRESHOLD : 10} 次</b>，下一次 100% 必成（自然成功不歸零）。</li>
            <li><b>詞綴重置</b>：限防具／飾品遺物，消耗 <b>50 萬金幣 + 遺物席琳結晶 ×3</b>，<b>100% 成功</b>重骰詞綴。</li>
          </ul>
          ${rSteps.length ? `<div class="w-table-wrap"><table class="w-table"><thead><tr><th>目標星數</th><th>成功率</th><th>金幣費用</th><th>需求材料</th></tr></thead><tbody>${rSteps.map((s, i) => `<tr><td><b>${(typeof RELIC_STAR_LABELS !== 'undefined' && RELIC_STAR_LABELS[i + 1]) || ((i + 1) + '★')}</b></td><td>${Math.round((s.rate || s.successRate || 0) * 100)}%</td><td>${fmtGold(s.gold || 0)}</td><td><div class="w-stat-list" style="margin:0;">${fmtMats(s.materials)}</div></td></tr>`).join('')}</tbody></table></div>` : ''}
          ${(relicPools.armor && relicPools.armor.length) ? `<details style="margin-top:6px;"><summary style="cursor:pointer;color:#93c5fd;font-weight:700;">📖 展開防具（${relicPools.armor.length} 種）／飾品（${(relicPools.accessory || []).length} 種）突破詞綴表</summary>
            <div class="w-table-wrap" style="margin-top:6px;"><table class="w-table"><thead><tr><th>部位</th><th>詞綴</th><th>★☆☆</th><th>★★☆</th><th>★★★</th></tr></thead><tbody>
            ${relicPools.armor.map(a => `<tr><td>防具</td><td><b>${esc(a.name)}</b></td><td>${esc(a.text(a.val[0]))}</td><td>${esc(a.text(a.val[1]))}</td><td style="color:#fde68a;">${esc(a.text(a.val[2]))}</td></tr>`).join('')}
            ${(relicPools.accessory || []).map(a => `<tr><td>飾品</td><td><b>${esc(a.name)}</b></td><td>${esc(a.text(a.val[0]))}</td><td>${esc(a.text(a.val[1]))}</td><td style="color:#fde68a;">${esc(a.text(a.val[2]))}</td></tr>`).join('')}
            </tbody></table></div></details>` : ''}
        </div>` : '';

      const mobDropTbl = typeof RELIC_STONE_TIER_DROP_PCT !== 'undefined' ? RELIC_STONE_TIER_DROP_PCT : { 1: 0.10, 2: 0.06, 3: 0.03, 4: 0 };
      const bossDropTbl = typeof RELIC_STONE_BOSS_TIER_DROP_PCT !== 'undefined' ? RELIC_STONE_BOSS_TIER_DROP_PCT : { 1: 3.50, 2: 2.50, 3: 1.80, 4: 1.20 };
      const exclDropPct = typeof RELIC_STONE_NORMAL_EXCL_DROP_PCT !== 'undefined' ? RELIC_STONE_NORMAL_EXCL_DROP_PCT : 0.001;

      const secRelicStone = show('relicstone') ? `
        <div class="w-card w-guide-sec">
          <h3>💎 4. 遺物石工坊（奇岩・遺物工匠・歐林）</h3>
          <ul>
            <li><b>T1～T4 分級與掉落規則</b>：
              一般怪掉落率：T1 <b>${mobDropTbl[1]}%</b> ／ T2 <b>${mobDropTbl[2]}%</b> ／ T3 <b>${mobDropTbl[3]}%</b> ／ T4 <b>不掉落</b>（僅 3 顆一般怪專屬神話共鳴石特例 <b>${exclDropPct}%</b>）；
              一般 BOSS 獨立表：T1 <b>${bossDropTbl[1]}%</b> ／ T2 <b>${bossDropTbl[2]}%</b> ／ T3 <b>${bossDropTbl[3]}%</b> ／ T4 <b>${bossDropTbl[4]}%</b>；限定時間 BOSS（冷卻王／每日王）享額外高倍率與席琳世界／組隊加成。</li>
            <li><b>品質曲線與孔位規則</b>：掉落隨機效能 <b>10%～50%</b>（普通 &lt; 精良 25%+ &lt; 稀有 35%+ &lt; 史詩 43%+ &lt; 完美 48%+）；裝備孔數依階級為 <b>一般/稀有 1 孔、英雄/傳說 2 孔、神話 3 孔</b>。</li>
            <li><b>裝備限制與保護</b>：單件裝備<b>同名遺物石不可重複</b>、副手鑲嵌效用折半、<b>負重為 0</b>、強化爆裝時會自動退回已鑲嵌遺物石。免費覆蓋會銷毀舊石，欲保留舊石請使用<b>付費安全拆石</b>。</li>
            <li><b>🍀 T1／T2 專屬 13 項啟靈詞綴</b>：掉落時不帶詞綴（維持堆疊 0 佔格）→ <b>鑲嵌至裝備瞬間免費自動啟靈（13 選 1）</b> → 已啟靈石頭可在歐林工坊以 <b>3 選 1 重洗</b>（T1：碎片 ×3 + 5 萬金幣；T2：碎片 ×5 + 10 萬金幣）。部分農圖／續航類設有全身總上限保護；經驗／金幣／掉寶／移速僅主玩家裝備生效。</li>
            <li><b>雙軌洗練</b>：① <b>重骰洗練</b>（隨機 10%～50%，保留／套用二選一＋保底）；② <b>定向精鑄</b>（穩定 +2%～+5% 直達 50% 滿值，達 50% 後可至亞丁突破至 70%）。</li>
            <li><b>✦ 專屬古物昇華・神話共鳴</b>：將特定專屬限定遺物石鑲嵌至對應舊裝備，可啟動古物昇華並獲得額外穿透、減傷或終傷共鳴。</li>
            <li><b>♻️ 碎片分解與自動分解</b>：支援手動批次分解，以及掛機每 5 分鐘定期自動分解掃描（<b>自動保護</b>上鎖、已覺醒、已洗練、已啟靈、高階與首顆收集石）。</li>
          </ul>
          <div class="w-table-wrap"><table class="w-table"><thead><tr><th>階級</th><th>重骰洗練</th><th>定向精鑄 (+2~5%)</th><th>安全拆石</th><th>啟靈 3 選 1 重洗</th></tr></thead><tbody>
            <tr><td><b>T1 一般</b></td><td>碎片 ×10 + 5萬</td><td>碎片 ×35 + 15萬</td><td>碎片 ×5 + 5萬</td><td>碎片 ×3 + 5萬</td></tr>
            <tr><td><b>T2 高級</b></td><td>碎片 ×18 + 12萬</td><td>碎片 ×60 + 40萬</td><td>碎片 ×10 + 15萬</td><td>碎片 ×5 + 10萬</td></tr>
            <tr><td><b>T3 稀有</b></td><td>碎片 ×28 + 30萬</td><td>碎片 ×95 + 100萬</td><td>碎片 ×18 + 40萬</td><td><span style="color:#64748b;">僅 T1/T2 專屬</span></td></tr>
            <tr><td><b>T4 傳說</b></td><td>碎片 ×45 + 80萬</td><td>碎片 ×140 + 250萬</td><td>碎片 ×30 + 100萬</td><td><span style="color:#64748b;">僅 T1/T2 專屬</span></td></tr>
          </tbody></table></div>
          ${t12Subs.length ? `<details style="margin-top:6px;"><summary style="cursor:pointer;color:#6ee7b7;font-weight:700;">🍀 展開 T1／T2 全部 ${t12Subs.length} 項啟靈詞綴數值與上限表</summary>
            <div class="w-table-wrap" style="margin-top:6px;"><table class="w-table"><thead><tr><th>分類</th><th>名稱</th><th>能力效果</th><th>T1 (50%基準)</th><th>T2 (50%基準)</th><th>全身上限</th></tr></thead><tbody>
            ${t12Subs.map(s => `<tr><td>${esc(s.cat)}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.label)}</td><td>+${s.t1}${esc(s.unit)}</td><td style="color:#4ade80;">+${s.t2}${esc(s.unit)}</td><td>${s.cap > 0 ? `<b style="color:#fde68a;">${s.cap}${esc(s.unit)}</b>` : '<span style="color:#94a3b8;">無上限</span>'}</td></tr>`).join('')}
            </tbody></table></div></details>` : ''}
        </div>` : '';

      const secBlood = show('blood') ? `
        <div class="w-card w-guide-sec">
          <h3>🩸 5. 妖魔堡血祭祭壇（裝備獻祭 → 妖魔之血 → 稀有素材）</h3>
          <ul>
            <li><b>適用對象</b>：與重鑄／升階相反，<b>僅限背包中未裝備的物品</b>（用來消化多餘裝備，支援堆疊裝備自訂獻祭數量）。</li>
            <li><b>妖魔之血換算公式</b>：<code>基礎 = max(1, floor(定價 ÷ 500)) + floor(強化值 × 0.5)</code>；再依裝備特性疊加倍率：屬性詞綴 <b>+50%</b>、祝福 <b>+50%</b>、遠古 <b>+100%</b>、曾重鑄過 <b>+50%</b>。</li>
            <li><b>核心用途</b>：穩定取得品質升階必備的 4 種污染精靈水晶、神秘水晶球，以及後期高階資源（祝福防／武卷、侏儒守護符、亞丁王室護符、亞丁聖徽）。</li>
            <li><b>經典模式提示</b>：經典去席琳模式會將「席琳結晶／遺物席琳結晶」自動替換為等價的「英雄武器之魂 (1,000)／傳說神兵精粹 (8,000)」。</li>
          </ul>
          ${bloodRates.length ? `<details style="margin-top:6px;"><summary style="cursor:pointer;color:#fca5a5;font-weight:700;">🩸 展開妖魔之血完整兌換匯率表（共 ${bloodRates.length} 項）</summary>
            <div class="w-table-wrap" style="margin-top:6px;"><table class="w-table"><thead><tr><th>兌換道具</th><th>所需妖魔之血</th><th>分級</th></tr></thead><tbody>
            ${bloodRates.map(r => `<tr><td><b>${esc(r.name)}</b></td><td style="color:#fca5a5;"><b>${fmtNum(r.cost)}</b> 滴</td><td>${r.highTier ? '<span class="w-badge" style="color:#fde68a;border-color:#f59e0b;">高階資源</span>' : '<span class="w-badge">常規素材</span>'}</td></tr>`).join('')}
            </tbody></table></div></details>` : ''}
        </div>` : '';

      const secMythic = show('mythic') ? `
        <div class="w-card w-guide-sec">
          <h3>⚡ 6. 神話武器鍛造＆魔眼融合＆高階工坊路線</h3>
          <ul>
            <li><b>神話武器（威頓・客盧亞）</b>：四龍英雄武器 → 強化至 <b>+10 傳說武器</b> → 搭配<b>奧里哈魯根金屬板、黑色米索莉金屬板、遺物席琳結晶</b>與龍心鍛造 10 把神話武器；多餘武器可於客盧亞分解提煉精華兌換核心素材。</li>
            <li><b>龍之魔眼（威頓・米米）</b>：四龍魔眼解封 → 融合「誕生／形象／生命魔眼」→ 進一步結合副本專屬材料鍛造<b>黑龍之魔眼／光龍之魔眼／絕對魔眼</b>。</li>
            <li><b>高階防具與飾品工坊</b>：炎魔謁見所（惡魔王武器／古代魔神四件套與覺醒）、威頓村（屠龍甲鍛造）、拉斯塔巴德／支配塔工坊（神聖執行團、死神支配套裝、聖物 0～5 階與吉爾塔斯變身戒）。</li>
          </ul>
          <div style="margin-top:8px;">
            <button type="button" class="w-btn w-btn-primary" onclick="WikiApp.go('craft')">⚒️ 前往【道具製作】查看完整 NPC 配方清單</button>
          </div>
        </div>` : '';

      return `
        <div class="w-pills">${tabs.map(([k, l]) => `<button class="w-pill${S.morphTab === k ? ' active' : ''}" onclick="WikiApp.set('morphTab','${k}')">${l}</button>`).join('')}</div>
        <div class="w-pills" style="margin-top:4px;">${fTabs.map(([k, l]) => `<button class="w-pill gold${S.forgeSec === k ? ' active' : ''}" onclick="WikiApp.set('forgeSec','${k}')">${l}</button>`).join('')}</div>
        ${secQuality}${secReforge}${secBreakthrough}${secRelicStone}${secBlood}${secMythic}`;
    }

    const kw = S.q.trim().toLowerCase();
    const all = typeof lrGetAllSelectableMorphs === 'function' ? lrGetAllSelectableMorphs() : [];
    const tiers = [['all', '全部'], ['common', '常規'], ['control', '控制戒專屬'], ['hero', '英雄'], ['legend', '傳說'], ['dom', '支配'], ['mythic', '神話'], ['unique', '唯一']];
    const list = all.filter(({ f }) => {
      if (S.morphTier === 'control' && !f.controlOnly) return false;
      else if (S.morphTier !== 'all' && S.morphTier !== 'control') {
        const ti = typeof lrMorphTierInfo === 'function' ? lrMorphTierInfo(f) : { key: 'common' };
        if (S.morphTier === 'common' ? !['common', 'rare', 'gold'].includes(ti.key) : ti.key !== S.morphTier) return false;
      }
      if (S.morphRole !== 'all' && typeof lrMorphWeaponRole === 'function') {
        const r = lrMorphWeaponRole(f);
        if (r !== S.morphRole && r !== 'any') return false;
      }
      if (kw && !`${f.n} ${f.tierLabel || ''}`.toLowerCase().includes(kw)) return false;
      return true;
    });

    return `
      <div class="w-pills">${tabs.map(([k, l]) => `<button class="w-pill${S.morphTab === k ? ' active' : ''}" onclick="WikiApp.set('morphTab','${k}')">${l}</button>`).join('')}</div>
      <div class="w-card w-card-purple w-guide-sec">
        <h3>🦋 變身與卷軸最新規則</h3>
        <ul>
          <li><b>取消隨機變身</b>：手動使用變形卷軸一律開啟固定選擇選單，並記憶為自動變身預設；勾選「變形卷軸」會自動補捲維持上次選擇（套裝變身中或武器不符時自動暫停、絕不燒捲）。</li>
          <li><b>變形控制戒指（裝備或背包持有皆生效）</b>：解鎖克特、死亡騎士、黑暗騎士、銀／金／白金騎士、反王肯恩、烈焰的死亡騎士、夏納與真夏納（覺醒）。</li>
          <li><b>覺醒的英雄變形卷軸</b>：售價 <b>100 萬金幣</b>、維持 <b>30 分鐘</b>，免戒指免等級變身「英雄級以下」所有變身（需符武器類型；無防相消與經驗加成）。</li>
          <li><b>神話變形卷軸</b>：商店不售、限定高等 BOSS（侵蝕四龍／光闇龍／炎魔真身／吉爾塔斯／支配塔頂樓與覺醒王）稀有掉落；維持 <b>30 分鐘</b>，免戒指／信物／等級變身<b>全遊戲所有變身（含唯一級）</b>！</li>
        </ul>
      </div>
      <div class="w-pills">
        ${tiers.map(([k, l]) => `<button class="w-pill${S.morphTier === k ? ' active' : ''}" onclick="WikiApp.set('morphTier','${k}')">${l}</button>`).join('')}
        <button class="w-pill gold${S.morphRole === 'all' ? ' active' : ''}" onclick="WikiApp.set('morphRole','all')">全武器</button>
        <button class="w-pill gold${S.morphRole === 'melee' ? ' active' : ''}" onclick="WikiApp.set('morphRole','melee')">⚔️ 近戰</button>
        <button class="w-pill gold${S.morphRole === 'ranged' ? ' active' : ''}" onclick="WikiApp.set('morphRole','ranged')">🏹 遠距</button>
        <button class="w-pill gold${S.morphRole === 'magic' ? ' active' : ''}" onclick="WikiApp.set('morphRole','magic')">🔮 魔法</button>
      </div>
      <div class="w-grid-3">
        ${list.map(({ f }) => {
          const ti = typeof lrMorphTierInfo === 'function' ? lrMorphTierInfo(f) : { label: '常規' };
          const role = typeof lrMorphWeaponRole === 'function' ? lrMorphWeaponRole(f) : 'any';
          const wm = typeof lrMorphWeaponRoleMeta === 'function' ? lrMorphWeaponRoleMeta(role, f) : { icon: '✨', short: '全武' };
          const spd = typeof lrPolyFormSpeedLines === 'function' ? lrPolyFormSpeedLines(f, player) : [];
          const bonus = typeof lrPolyFormBonusLines === 'function' ? lrPolyFormBonusLines(f) : [];
          const th = morphThumbInfo(f);
          return `
            <div class="w-card">
              <div class="w-item-head">
                ${th ? `<div class="w-morph-thumb-box">${th.atlasHtml ? th.atlasHtml : `<img src="${th.src}" alt="" onerror="${th.fallback ? `this.onerror=null;this.src='${th.fallback}'` : "this.style.visibility='hidden'"}" />`}</div>` : ''}
                <div style="min-width:0;flex:1;">
                  <div class="w-item-title">${esc(f.n)} <span style="font-size:11.5px;color:#94a3b8;">Lv.${f.lv || 1}</span></div>
                  <div class="w-item-sub" style="margin-top:3px;">
                    <span class="w-badge">${esc(ti.label)}</span>
                    <span class="w-badge">${wm.icon} ${wm.short}</span>
                    ${f.controlOnly ? '<span class="w-badge w-b-mid">控制戒</span>' : ''}
                    ${f.domOnly ? '<span class="w-badge w-b-high">支配戒</span>' : ''}
                    ${f.giltasOnly ? '<span class="w-badge w-b-mythic">吉爾塔斯戒</span>' : ''}
                  </div>
                </div>
              </div>
              ${spd.length ? `<div class="w-desc" style="color:#7dd3fc;">⚡ ${esc(spd.join('・'))}</div>` : ''}
              ${bonus.length ? `<div class="w-stat-list" style="margin-top:5px;">${bonus.map(b => `<span class="w-stat-chip">${esc(b)}</span>`).join('')}</div>` : ''}
              ${f.sourceHint ? `<div class="w-meta-line">📍 ${esc(f.sourceHint)}</div>` : ''}
            </div>`;
        }).join('')}
      </div>`;
  }

  // ==================== 10. 系統公式＆攻略 ====================
  function renderGuides() {
    setHeader('系統公式＆攻略', '速度上限・負重・BOSS 機率・離線掛機');
    return `
      <div class="w-card w-guide-sec">
        <h3>⚡ 1. 攻速、移速與施法速度硬上限</h3>
        <ul>
          <li><b>攻擊速度上限</b>：實際出刀最高 <b>240 次/分</b>（最小攻擊間隔 <b>0.25 秒</b>，雙持副手與組隊傭兵同步套用）。</li>
          <li><b>⚡ 極速超頻（攻速溢出轉增傷）</b>：當所有常駐攻速加成使理論間隔 <code>aspdRaw</code> 低於 <b>0.25 秒</b> 時自動啟動，依超頻度 <code>x = 1 − aspdRaw / 0.25</code> 轉化為最終傷害倍率（不額外追加追擊、無效能負擔）：
            <ul>
              <li><b>普攻最終傷害</b>：<code>+70% × x</code>（理論間隔每再快 0.01 秒穩定 <b>+2.8%</b>，理論上限收斂於 <b>+70%</b>；例：0.20s ＝ <b>+14%</b>、0.15s ＝ <b>+28%</b>、0.10s ＝ <b>+42%</b>、0.08s ＝ <b>+47.6%</b>；雙斧主副手各自獨立計算）。</li>
              <li><b>法系微幅受惠</b>：主動魔傷最高 <b>+12%</b>、一般攻擊施法冷卻最高 <b>-8%</b>（仍受 0.35 秒下限約束，不影響高階／削弱魔法獨立冷卻）。</li>
            </ul>
          </li>
          <li><b>移動速度上限</b>：最高 <b>250%</b>（尋怪移動延遲下限為基準的 <b>0.40 倍</b>）。</li>
          <li><b>施法速度下限</b>：攻擊魔法最小間隔 <b>0.35 秒</b>、輔助魔法最小間隔 <b>0.40 秒</b>。</li>
          <li><b>加速藥水倍率</b>：綠水／加速術 <b>×1.33</b>；勇敢藥水 <b>×1.33</b>；精靈餅乾 <b>×1.15</b>；行走加速 <b>×1.25</b>；龍騎士血之渴望 <b>×1.33</b>（與勇水互斥）。</li>
        </ul>
      </div>
      <div class="w-card w-guide-sec">
        <h3>⚖️ 2. 負重規則（對齊正版經典天堂）</h3>
        <ul>
          <li><b>負重上限公式</b>：<code>⌊(3 × 力量 + 2 × 體質) ÷ 5⌋ + 1</code> 再乘以 <b>150</b>，加上額外負重加成（負重強化法術 <b>+180</b>、精靈重力／降低負重 <b>+80</b>、腰帶強化每階 <b>+20</b>）。</li>
          <li><b>計重範圍</b>：只計算身上穿戴的 22 格裝備本體；<b>背包道具與鑲嵌的遺物石皆為 0 重</b>。</li>
          <li><b>溫和懲罰</b>：<b>50%～81%</b> 仍正常回血回魔；<b>82%～99%</b> 攻速 <b>-10%</b>；<b>100% 以上</b> 攻速 <b>-20%</b>（<b>不再停止回血回魔，也不再阻斷自動施法</b>，並於介面與系統欄跳出紅字警告）。</li>
        </ul>
      </div>
      <div class="w-card w-card-gold w-guide-sec">
        <h3>👑 3. BOSS 出現機率、30 分鐘冷卻與觸發豁免</h3>
        <ul>
          <li><b>野外／一般地監 BOSS 遭遇率</b>：基礎 <b>0.1%</b>（遺物「山羊惡魔的雙足」提升為基準 ×3 ＝ 0.3%）；長老之室 <b>0.8%</b>；支配之塔 <b>1%（頂樓 2%）</b>；地下神殿／炎魔要塞 <b>1%～1.5%（玉座 3%）</b>；沙蟲／傑羅斯／沉默廳 <b>2%</b>；<b>龍之谷保留 10%</b>（方便連斬飛龍喚巨大飛龍王）。</li>
          <li><b>固定點三龍窟 30 分鐘冷卻</b>：安塔瑞斯／法利昂／巴拉卡斯棲息地擊殺後進入 <b>30 分鐘真實時間冷卻</b>（寫入存檔，切圖／重登／離線均無法繞過）；有鑰匙／入場道具的軍王之室、祭壇、聖地、崩壞廳維持 5 秒。</li>
          <li><b>觸發條件豁免（高機率 20%～100%）</b>：
            <ul>
              <li>持有「頑皮／淘氣幼龍蛋」於任一野外地圖 → <b>20%</b> 喚出風龍 <b>林德拜爾</b></li>
              <li>同時攜帶「飛龍的爪子／蜥蜴的角／水晶球／妖魔戰士護身符」於龍監 6 樓 → <b>20%</b> 遇見 <b>卡瑞</b></li>
              <li>50 級妖精／法師試煉於大洞穴隱遁者村莊 → <b>20%</b> 出現 <b>魔族暗殺團</b></li>
              <li>龍之谷連續討伐 10～20 隻頭目飛龍 → <b>100%</b> 喚醒 <b>巨大飛龍王</b></li>
            </ul>
          </li>
        </ul>
      </div>
      <div class="w-card w-guide-sec">
        <h3>🔋 4. 席琳世界、省電掛機與存檔修復</h3>
        <ul>
          <li><b>席琳的世界</b>：Lv.40 以上可於席琳神殿開啟，強化怪物能力並大幅提升祝福率與稀有掉落。</li>
          <li><b>省電模式＋60 秒黑屏掛機</b>：關閉粒子、光暈與動態特效；閒置 60 秒自動蓋上黑屏遮罩，戰鬥、喝水與拾取照常運作，向右滑動解鎖。</li>
          <li><b>舊存檔修復</b>：登入選角畫面「返回」下方提供 <b>修復舊存檔</b> 按鈕，會先唯讀掃描並自動建立快照備份，修復重複裝備與舊版遺物相容問題。</li>
        </ul>
      </div>
      <div class="w-card w-guide-sec">
        <h3>🌙 5. 離線掛機與存活採樣規則</h3>
        <ul>
          <li><b>紀錄頻率與時長上限</b>：每 <b>12 秒</b>自動記錄一次離線心跳（切換地圖與調整藥水／掛機設定時立即補記）；離線滿 <b>1 分鐘</b>觸發結算，單次最長累計 <b>72 小時（3 天）</b>。</li>
          <li><b>續戰與補血計算</b>：採樣期間同時計算藥水消耗與<b>免耗藥水回復</b>（治療術、攻擊吸血、擊殺補血、自然回血皆計入續戰力）；開啟自動買藥時會納入有效庫存（最多動用 <b>80%</b> 金幣，固定保留 <b>20%</b> 底金）。</li>
          <li><b>地圖獨立紀錄與死亡風險</b>：各張地圖的死亡率、耗水率與最低血線各自獨立保存；實測血量跌破 <b>20%</b> 瀕死線才會推導潛在暴斃率。死亡會暫時鎖定離線頭目戰（擊敗任一頭目即重新解鎖；一般狩獵復活後仍可掛機）。</li>
          <li><b>舊死亡率徹底洗白條件</b>（達成任一即清空當前地圖的舊死亡率與高耗水基線）：
            <ul>
              <li><b>連續安全狩獵滿 3 分鐘</b>：零死亡且血量維持 <b>30% 以上</b>（滑動計時：中途瞬間跌破 30% 只會歸零重計新一段 3 分鐘；短暫切頁未滿 1 分鐘回前景不中斷計時）。</li>
              <li><b>調降世界難度</b>：由席琳／瘋狂席琳切回一般難度，進圖取樣滿 <b>5 秒</b>即立即洗白該圖舊基線。</li>
              <li><b>防禦面板明顯提升</b>：最大 HP 提升 ≥ <b>15%</b>、減傷 DR <b>+5</b> 或防禦 AC 降 <b>5</b> 以上。</li>
            </ul>
          </li>
        </ul>
      </div>
      <div class="w-card w-card-gold w-guide-sec">
        <h3>🌟 6. 神話放置天堂 六圍屬性 能力加成說明</h3>
        <ul>
          <li><b>六維上限解除至 500</b>：配點＋萬能藥單項維持 <b>60</b> 上限；裝備、品質升階與 Buff 合計上限開放至 <b>500</b>。<b>1～100</b> 維持原查表與既有倍率不變；超過 100 的部分統一改為<b>超越紅利</b>（每 10 點 +1%，500 封頂 <b>+40%</b>）：
            <ul>
              <li><b>力量 STR</b>：每 10 點 <b>+1% 近戰總傷害</b>（上限 +40%）</li>
              <li><b>敏捷 DEX</b>：每 10 點 <b>+1% 遠距總傷害</b>（上限 +40%）</li>
              <li><b>智力 INT</b>：每 10 點 <b>+1% 魔法總傷害</b>（上限 +40%）</li>
              <li><b>體質 CON</b>：每 10 點 <b>+1% 最大 HP</b>（上限 +40%）＋ <b>承受傷害 -1%</b>（上限 -40%，乘算併入總減傷）</li>
              <li><b>精神 WIS</b>：每 10 點 <b>+1% 最大 MP</b>（上限 +40%）＋ <b>MP 自然回復 +1</b>（上限 +40）</li>
              <li><b>魅力 CHA</b>：每 10 點 <b>+1% 寵物／召喚／傭兵傷害</b>（上限 +40%）</li>
            </ul>
          </li>
          <li><b>防禦防線硬封頂</b>：實戰總迴避率（ER）硬封頂 <b>60%</b>（暗隱術必閃例外）；全系統百分比承傷減免（裝備＋狀態＋套裝＋CON 乘算後）硬封頂 <b>70%</b>（至少承受 30% 傷害，杜絕準無敵）。</li>
        </ul>
      </div>`;
  }

  // ==================== 11. 掉落雙向查詢 ====================
  function renderDrops() {
    const kw = S.q.trim().toLowerCase();
    let rows = IDX.dropRows;
    if (kw) {
      rows = rows.filter(r =>
        r.mobName.toLowerCase().includes(kw) ||
        r.itemName.toLowerCase().includes(kw) ||
        r.maps.some(m => m.toLowerCase().includes(kw))
      );
    }
    rows = [...rows].sort((a, b) => {
      let d = 0;
      if (S.dropSort === 'mob') d = a.mobName.localeCompare(b.mobName, 'zh-Hant');
      else if (S.dropSort === 'item') d = a.itemName.localeCompare(b.itemName, 'zh-Hant');
      else if (S.dropSort === 'lv') d = a.mobLv - b.mobLv;
      else d = a.grade.rank - b.grade.rank || a.mobLv - b.mobLv;
      return d * S.dropDir;
    });
    const perPage = 80;
    const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
    if (S.dropPage > totalPages) S.dropPage = totalPages;
    const shown = rows.slice((S.dropPage - 1) * perPage, S.dropPage * perPage);
    setHeader('掉落雙向查詢', `命中 ${rows.length} 筆（第 ${S.dropPage} / ${totalPages} 頁）`);

    const db = DB || {};
    return `
      <div class="w-card" style="margin-bottom:12px;padding:10px 14px;font-size:12.5px;color:#cbd5e1;">
        💡 在右上角搜尋框輸入 <b>怪物名稱、道具名稱或地圖名</b> 即可即時雙向查詢；點擊表頭可排序。掉落機率統一採 <b>高／中／低／極低</b> 分級（含 158 種高階頭目技能書與神話變身卷軸）。
      </div>
      <div class="w-table-wrap">
        <table class="w-table">
          <thead>
            <tr>
              <th class="sortable" onclick="WikiApp.sortDrop('mob')">怪物名稱 ⇅</th>
              <th class="sortable" onclick="WikiApp.sortDrop('lv')">等級 ⇅</th>
              <th class="sortable" onclick="WikiApp.sortDrop('item')">掉落道具 ⇅</th>
              <th class="sortable" onclick="WikiApp.sortDrop('rank')">掉落機率分級 ⇅</th>
              <th>出沒地圖</th>
            </tr>
          </thead>
          <tbody>
            ${shown.map(r => {
              const it = db.items[r.itemId];
              return `
                <tr>
                  <td><b>${r.mobBoss ? '👑 ' : ''}${esc(r.mobName)}</b></td>
                  <td>Lv.${r.mobLv || '?'}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:7px;">
                      ${it ? `<img class="w-ico" style="width:24px;height:24px;flex:0 0 24px;" src="${itemIcon(it)}" alt="" onerror="this.style.visibility='hidden'" />` : ''}
                      <span>${esc(r.itemName)}</span>
                    </div>
                  </td>
                  <td><span class="w-badge ${r.grade.cls}">${r.grade.label}</span></td>
                  <td style="font-size:12px;color:#94a3b8;">${esc(r.maps.slice(0, 2).join('、'))}${r.maps.length > 2 ? ` +${r.maps.length - 2}` : ''}</td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
      <div class="w-pager">
        <button class="w-btn" ${S.dropPage <= 1 ? 'disabled' : ''} onclick="WikiApp.page('dropPage',-1)">◀ 上一頁</button>
        <span>第 ${S.dropPage} / ${totalPages} 頁（共命中 ${rows.length} 筆）</span>
        <button class="w-btn" ${S.dropPage >= totalPages ? 'disabled' : ''} onclick="WikiApp.page('dropPage',1)">下一頁 ▶</button>
      </div>`;
  }

  // ==================== 12. 主線劇情《亞丁編年史》 ====================
  function renderStory() {
    const chs = typeof STORY_CHAPTERS !== 'undefined' && Array.isArray(STORY_CHAPTERS) ? STORY_CHAPTERS : [];
    setHeader('主線《亞丁編年史》', `共 ${chs.length} 章史詩劇情與獎勵`);
    const kw = S.q.trim().toLowerCase();
    const db = DB || {};
    const stepTypeLabel = { talk: '💬 對話', kill: '⚔️ 討伐', boss: '👑 頭目戰', collect: '📦 收集' };
    const filtered = chs.filter(c => !kw || `${c.title} ${c.era} ${c.summary} ${c.titleName} ${(c.steps || []).map(s => s.title).join(' ')}`.toLowerCase().includes(kw));
    if (!filtered.length) return `<div class="w-card">目前尚無符合條件的主線章節資料。</div>`;
    return filtered.map(c => {
      const rewItems = ((c.rewards && c.rewards.items) || []).map(r => {
        const it = db.items && db.items[r.id];
        return `${(it && it.n) || r.id} ×${r.cnt || 1}`;
      });
      return `
        <div class="w-card w-card-gold w-guide-sec" style="margin-bottom:12px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:6px;">
            <span class="w-badge w-b-mythic">第 ${c.num} 章</span>
            <h3 style="margin:0;">${esc(c.title || '')}</h3>
            <span class="w-badge">${esc(c.era || '')}</span>
            <span class="w-badge w-b-high">${esc(c.lvRange || '')}</span>
            <span class="w-badge">📍 特羅斯駐點：${esc(c.trosTownName || '')}</span>
          </div>
          <div class="w-desc" style="margin-bottom:8px;">${esc(c.summary || '')}</div>
          <div class="w-stat-list" style="margin-bottom:8px;">
            ${c.titleName ? `<span class="w-stat-chip">🏅 通關稱號：<b>${esc(c.titleName)}</b>（${esc(c.titleBonusText || '')}）</span>` : ''}
            ${c.rewards && c.rewards.gold ? `<span class="w-stat-chip">💰 金幣：<b>${fmtGold(c.rewards.gold)}</b></span>` : ''}
            ${rewItems.map(t => `<span class="w-stat-chip">🎁 ${esc(t)}</span>`).join('')}
          </div>
          <div class="w-table-wrap">
            <table class="w-table">
              <thead><tr><th style="width:60px;">步驟</th><th style="width:92px;">類型</th><th>任務目標</th><th>條件／備註</th></tr></thead>
              <tbody>
                ${(c.steps || []).map((st, idx) => `
                  <tr>
                    <td>#${idx + 1}</td>
                    <td><span class="w-badge">${stepTypeLabel[st.type] || esc(st.type)}</span></td>
                    <td><b>${esc(st.title || '')}</b></td>
                    <td style="font-size:12px;color:#94a3b8;">${st.need ? `目標擊殺 ${st.need} 隻` : (st.bossId ? `實景頭目戰（${esc(st.bossId)}）` : '與特羅斯王子對話推進')}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
    }).join('');
  }

  // ==================== 13. 城鎮 NPC 與商店價目 ====================
  function renderTowns() {
    const db = DB || {};
    const towns = Object.entries(db.towns || {});
    setHeader('城鎮 NPC 與商店', `共 ${towns.length} 座安全區城鎮`);
    const kw = S.q.trim().toLowerCase();
    const shownTowns = towns.filter(([k]) => S.townKey === 'all' || S.townKey === k);
    return `
      <div class="w-pills">
        <button class="w-pill${S.townKey === 'all' ? ' active' : ''}" onclick="WikiApp.set('townKey','all')">全部城鎮 (${towns.length})</button>
        ${towns.map(([k, t]) => `<button class="w-pill${S.townKey === k ? ' active' : ''}" onclick="WikiApp.set('townKey','${k}')">${esc(t.n || k)}</button>`).join('')}
      </div>
      ${shownTowns.map(([k, t]) => {
        const shopLists = (typeof SHOP_LISTS !== 'undefined' && SHOP_LISTS) ? SHOP_LISTS : {};
        const getNpcShop = n => Array.isArray(n.items) ? n.items : (Array.isArray(shopLists[n.id]) ? shopLists[n.id] : (n.type === 'shop' ? (shopLists.default || []) : []));
        const npcs = (t.npcs || []).filter(n => {
          if (!kw) return true;
          const role = n.title || n.role || '';
          const desc = n.d || n.desc || '';
          const shopNames = getNpcShop(n).map(id => (db.items[id] && db.items[id].n) || id).join(' ');
          return `${t.n} ${n.n} ${role} ${desc} ${shopNames}`.toLowerCase().includes(kw);
        });
        if (!npcs.length) return '';
        return `
          <div class="w-card w-guide-sec" style="margin-bottom:12px;">
            <h3>🏘️ ${esc(t.n || k)} <span style="font-size:12px;color:#94a3b8;font-weight:400;">（${npcs.length} 位 NPC）</span></h3>
            <div class="w-grid-3">
              ${npcs.map(n => {
                const shopIds = getNpcShop(n);
                const role = n.title || n.role || '';
                const desc = n.d || n.desc || '';
                return `
                  <div class="w-card" style="background:rgba(15,23,42,.7);">
                    <div class="w-item-title">${esc(n.n || n.id)} ${role ? `<span class="w-badge">${esc(role)}</span>` : ''}</div>
                    ${desc ? `<div class="w-desc">${esc(desc)}</div>` : ''}
                    ${shopIds.length ? `
                      <details style="margin-top:6px;">
                        <summary style="cursor:pointer;color:#7dd3fc;font-size:12px;font-weight:700;">🛒 販售商品（${shopIds.length} 項・含城主 8 折價）</summary>
                        <div style="margin-top:5px;display:flex;flex-direction:column;gap:3px;font-size:12px;">
                          ${shopIds.slice(0, 40).map(id => {
                            const it = db.items && db.items[id];
                            const p = (it && it.p) || 0;
                            return `<div style="display:flex;justify-content:space-between;gap:6px;border-bottom:1px solid rgba(51,65,85,.4);padding:2px 0;">
                              <span>${esc((it && it.n) || id)}</span>
                              <span style="color:#fde68a;white-space:nowrap;">${p ? `${fmtGold(p)}（8折 ${fmtGold(Math.floor(p * 0.8))}）` : '依規則'}</span>
                            </div>`;
                          }).join('')}
                        </div>
                      </details>` : ''}
                  </div>`;
              }).join('')}
            </div>
          </div>`;
      }).join('')}`;
  }

  // ==================== 14. 攻城戰＆七大城堡 ====================
  function renderSiege() {
    const raw = (typeof window !== 'undefined' && window.SIEGE_GUARD_DATA && window.SIEGE_GUARD_DATA.units) ? Object.values(window.SIEGE_GUARD_DATA.units) : [];
    const castleNames = {
      kent: '肯特城', orc: '妖魔城堡', windwood: '風木城', giran: '奇岩城',
      heine: '海音城', dwarf: '侏儒城堡', aden: '亞丁城', common: '共通守軍'
    };
    const kw = S.q.trim().toLowerCase();
    const sources = [...new Set(raw.map(u => u.source || 'common'))];
    const filtered = raw.filter(u => {
      if (S.siegeCastle !== 'all' && (u.source || 'common') !== S.siegeCastle) return false;
      if (kw && !`${u.name} ${u.category || ''} ${u.role || ''} ${castleNames[u.source] || ''}`.toLowerCase().includes(kw)) return false;
      return true;
    });
    setHeader('攻城戰＆七大城堡', `共 ${filtered.length} 種守城兵種與城主配置`);
    return `
      <div class="w-card w-card-gold w-guide-sec">
        <h3>🏰 攻城戰核心規則</h3>
        <ul>
          <li><b>持城特權</b>：血盟攻下城堡後成為城主，享有<b>全城鎮商店 8 折優惠</b>、專屬城堡領地與城主皇冠徽章。</li>
          <li><b>動態等級縮放</b>：多數守城衛兵與城主依挑戰玩家等級動態縮放（<code>player_offset</code>），並依城堡特性配置近戰、遠距、法師與城主王。</li>
        </ul>
      </div>
      <div class="w-pills">
        <button class="w-pill${S.siegeCastle === 'all' ? ' active' : ''}" onclick="WikiApp.set('siegeCastle','all')">全部城堡 (${raw.length})</button>
        ${sources.map(src => `<button class="w-pill${S.siegeCastle === src ? ' active' : ''}" onclick="WikiApp.set('siegeCastle','${src}')">${esc(castleNames[src] || src)}</button>`).join('')}
      </div>
      <div class="w-table-wrap">
        <table class="w-table">
          <thead><tr><th>所屬城堡</th><th>守軍名稱</th><th>分類／定位</th><th>等級範圍</th><th>攻速</th><th>屬性</th></tr></thead>
          <tbody>
            ${filtered.slice(0, 120).map(u => `
              <tr>
                <td><span class="w-badge">${esc(castleNames[u.source] || u.source || '共通')}</span></td>
                <td><b>${esc(u.name || u.unitId)}</b></td>
                <td>${esc(u.category || '')} ${u.role ? `<span class="w-badge">${esc(u.role)}</span>` : ''}</td>
                <td>${u.fixedLevel ? `固定 Lv.${u.fixedLevel}` : `Lv.${u.minLevel || '?'}～${u.maxLevel || '?'}${u.levelOffset ? ` (玩家+${u.levelOffset})` : ''}`}</td>
                <td>${u.atkSpd ? `${u.atkSpd}s` : '-'}</td>
                <td>${esc((u.element && ELE_NAMES[u.element]) || '無')}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  // ==================== 15. 💎 遺物石獨立大項目＆專屬搜尋系統 ====================
  const RELIC_CHIPS = [
    { id: 'crit',     label: '🔥 爆擊',     keys: ['mcrit', 'rcrit', 'mcritDmg', 'rcritDmg'] },
    { id: 'hardskin', label: '🗡️ 穿透硬皮', keys: ['hardSkinPenPct'] },
    { id: 'ignmr',    label: '🔮 無視魔抗', keys: ['spellIgnoreMrPct'] },
    { id: 'sixstat',  label: '✨ 六圍',     keys: ['str', 'dex', 'con', 'int', 'wis', 'cha'] },
    { id: 'dr',       label: '🧱 減傷／AC', keys: ['dr', 'ac', 'physDrGated', 'block'] },
    { id: 'aspd',     label: '⚡ 攻速／移速', keys: ['atkSpdPct', 'moveSpeedPct'] },
    { id: 'vamp',     label: '🩸 吸血／回血', keys: ['vampPct', 'hpR', 'potionBonus'] },
    { id: 'magic',    label: '💠 魔攻／SP', keys: ['mdmg', 'extraMp', 'magicHit', 'mpR'] },
    { id: 'race',     label: '🎯 種族／屬性傷', keys: ['raceDmg', 'eleDmg'] },
    { id: 'pet',      label: '🐾 寵物／召喚', keys: ['petDmgAll', 'petHitAll', 'petHpAll', 'summonDmg', 'summonHit'] }
  ];

  function filterRelicStones() {
    const rs = S.relic;
    const tokens = (rs.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    let list = IDX.relicStones.filter(r => {
      if (rs.tiers.size > 0 && !rs.tiers.has(r.tier)) return false;
      if (rs.exclOnly && !r.isExclusive) return false;
      if (rs.type !== 'all' && r.origType !== rs.type) return false;
      if (rs.slot !== 'all' && r.origSlot !== rs.slot) return false;
      if (rs.chips.size > 0) {
        const chipChecks = [...rs.chips].map(cid => {
          const def = RELIC_CHIPS.find(c => c.id === cid);
          return def ? def.keys.some(k => r.statKeys.has(k)) : true;
        });
        const ok = rs.chipMode === 'AND' ? chipChecks.every(Boolean) : chipChecks.some(Boolean);
        if (!ok) return false;
      }
      if (tokens.length > 0) {
        for (const tk of tokens) {
          if (!r.searchText.includes(tk)) return false;
        }
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (rs.sort === 'tier_asc') return a.tier - b.tier || a.name.localeCompare(b.name, 'zh-Hant');
      if (rs.sort === 'name') return a.name.localeCompare(b.name, 'zh-Hant');
      if (rs.sort === 'drops') return b.drops.length - a.drops.length || b.tier - a.tier;
      // tier_desc (default): 相關度優先（名稱開頭命中）→ 階級高到低 → 專屬優先
      if (tokens.length) {
        const aHit = a.name.toLowerCase().includes(tokens[0]) ? 1 : 0;
        const bHit = b.name.toLowerCase().includes(tokens[0]) ? 1 : 0;
        if (aHit !== bHit) return bHit - aHit;
      }
      return b.tier - a.tier || (b.isExclusive ? 1 : 0) - (a.isExclusive ? 1 : 0) || a.name.localeCompare(b.name, 'zh-Hant');
    });
    return list;
  }

  function renderRelicSearchResultsHtml() {
    const rs = S.relic;
    const list = filterRelicStones();
    const perPage = 48;
    const totalPages = Math.max(1, Math.ceil(list.length / perPage));
    if (rs.page > totalPages) rs.page = totalPages;
    const shown = list.slice((rs.page - 1) * perPage, rs.page * perPage);

    const summaryBar = `
      <div class="rs-result-bar">
        <span>命中 <b>${list.length}</b> / ${IDX.relicStones.length} 顆遺物石</span>
        <div class="rs-result-controls">
          <select class="rs-select" onchange="WikiApp.relicSet('sort', this.value)" aria-label="排序方式">
            <option value="tier_desc"${rs.sort === 'tier_desc' ? ' selected' : ''}>階級高 → 低</option>
            <option value="tier_asc"${rs.sort === 'tier_asc' ? ' selected' : ''}>階級低 → 高</option>
            <option value="drops"${rs.sort === 'drops' ? ' selected' : ''}>掉落來源數</option>
            <option value="name"${rs.sort === 'name' ? ' selected' : ''}>名稱排序</option>
          </select>
          <button type="button" class="w-btn rs-view-toggle${rs.view === 'card' ? ' w-btn-primary' : ''}" onclick="WikiApp.relicSet('view','card')">卡片</button>
          <button type="button" class="w-btn rs-view-toggle${rs.view === 'table' ? ' w-btn-primary' : ''}" onclick="WikiApp.relicSet('view','table')">精簡表</button>
        </div>
      </div>`;

    if (!shown.length) {
      return summaryBar + `<div class="w-card" style="text-align:center;padding:28px;">找不到符合條件的遺物石，請調整關鍵字或點擊「重置篩選」。</div>`;
    }

    let bodyHtml = '';
    if (rs.view === 'table') {
      bodyHtml = `
        <div class="w-table-wrap">
          <table class="w-table">
            <thead><tr><th>名稱</th><th>階級</th><th>部位</th><th>50% 滿值效果</th><th>★★★ 70% 極限</th><th>主要來源</th></tr></thead>
            <tbody>
              ${shown.map(r => {
                const tm = typeof rsTierMeta === 'function' ? rsTierMeta(r.tier) : { tag: 'T' + r.tier, color: '#cbd5e1', border: '#64748b', bg: '#1e293b' };
                return `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <img class="w-ico" style="width:26px;height:26px;flex:0 0 26px;" src="${r.icon}" alt="" onerror="this.style.visibility='hidden'" />
                        <div><b>${esc(r.name)}</b>${r.isExclusive ? ' <span class="w-badge w-b-mythic">專屬</span>' : ''}</div>
                      </div>
                    </td>
                    <td><span class="w-badge" style="color:${tm.color};border-color:${tm.border};background:${tm.bg};">${esc(tm.tag)}</span></td>
                    <td>${esc(r.slotLabel)}</td>
                    <td style="font-size:12px;">${esc(r.eff50.slice(0, 2).join('；') || '-')}</td>
                    <td style="font-size:12px;color:#fda4af;">${esc(r.eff70.slice(0, 2).join('；') || '-')}</td>
                    <td style="font-size:12px;">${r.drops.length ? `${esc(r.drops.slice(0, 2).map(d => d.mobName).join('、'))} <a href="javascript:void(0)" onclick="WikiApp.jumpDrop('${esc(r.name).replace(/'/g, "\\'")}')">查全部</a>` : '<span style="color:#64748b;">—</span>'}</td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    } else {
      bodyHtml = `
        <div class="w-grid-3">
          ${shown.map(r => {
            const tm = typeof rsTierMeta === 'function' ? rsTierMeta(r.tier) : { tag: 'T' + r.tier, label: 'T' + r.tier, color: '#cbd5e1', border: '#64748b', bg: '#1e293b' };
            return `
              <div class="w-card${r.isExclusive ? ' w-card-gold' : ''}">
                <div class="w-item-head">
                  <img class="w-ico" src="${r.icon}" alt="" onerror="this.style.visibility='hidden'" />
                  <div style="min-width:0;flex:1;">
                    <div class="w-item-title">${esc(r.name)}</div>
                    <div class="w-item-sub">
                      <span class="w-badge" style="color:${tm.color};border-color:${tm.border};background:${tm.bg};">${esc(tm.label)}</span>
                      <span class="w-badge">${esc(r.slotLabel)}</span>
                      ${r.isExclusive ? '<span class="w-badge w-b-mythic">專屬共鳴</span>' : ''}
                    </div>
                  </div>
                </div>
                ${r.isExclusive && r.exclusiveNames.length ? `<div class="rs-excl-line">⚡ 專屬綁定：<b>${esc(r.exclusiveNames.join('／'))}</b></div>` : ''}
                <div class="rs-eff-box">
                  <div class="rs-eff-row"><span class="rs-eff-tag is-50">50% 滿值</span><span>${esc(r.eff50.slice(0, 3).join('・') || '依原裝屬性縮放')}</span></div>
                  <div class="rs-eff-row"><span class="rs-eff-tag is-70">★★★ 70%</span><span style="color:#fecdd3;">${esc(r.eff70.slice(0, 3).join('・') || '—')}</span></div>
                </div>
                ${(r.eff50.length > 3 || r.origDesc) ? `<details style="margin-top:4px;font-size:11.5px;color:#93c5fd;"><summary style="cursor:pointer;">${r.eff50.length > 3 ? `展開全部 ${r.eff50.length} 項效果與說明` : '查看原遺物說明'}</summary><div style="margin-top:4px;color:#cbd5e1;">${r.eff50.length > 3 ? `<b>50%：</b>${esc(r.eff50.join('・'))}<br><b style="color:#fda4af;">70%：</b>${esc(r.eff70.join('・'))}` : ''}${r.origDesc ? `<div style="margin-top:4px;color:#94a3b8;line-height:1.45;"><b>原遺物：</b>${esc(r.origName ? r.origName + ' — ' : '')}${esc(r.origDesc)}</div>` : ''}</div></details>` : ''}
                <div class="w-meta-line">
                  ${r.drops.length
                    ? `🎁 掉落：${r.drops.slice(0, 3).map(d => `${esc(d.mobName)}<span class="w-badge ${d.grade.cls}" style="margin-left:2px;">${d.grade.label}</span>`).join(' ')} <a href="javascript:void(0)" onclick="WikiApp.jumpDrop('${esc(r.name).replace(/'/g, "\\'")}')">查掉落→</a>`
                    : '🎁 來源：遺物工坊兌換／特殊活動或副本'}
                </div>
              </div>`;
          }).join('')}
        </div>`;
    }

    const pager = `
      <div class="w-pager">
        <button type="button" class="w-btn" ${rs.page <= 1 ? 'disabled' : ''} onclick="WikiApp.relicPage(-1)">◀ 上一頁</button>
        <span>第 ${rs.page} / ${totalPages} 頁（共 ${list.length} 顆）</span>
        <button type="button" class="w-btn" ${rs.page >= totalPages ? 'disabled' : ''} onclick="WikiApp.relicPage(1)">下一頁 ▶</button>
      </div>`;

    return summaryBar + bodyHtml + pager;
  }

  function renderRelics() {
    const rs = S.relic;
    setHeader('💎 遺物石資料庫', `共 ${IDX.relicStones.length} 顆遺物石・專屬搜尋`);
    const subTabs = [
      ['search',       '🔎 遺物石總覽與搜尋'],
      ['affix',        '🧪 詞綴與 T1/T2 副詞綴'],
      ['breakthrough', '⭐ 50%→70% 突破試算'],
      ['materials',    '🏺 遺物材料與來源']
    ];
    const tabBar = `<div class="w-pills rs-subtabs">${subTabs.map(([k, l]) => `<button type="button" class="w-pill${rs.tab === k ? ' active' : ''}" onclick="WikiApp.relicSet('tab','${k}')">${l}</button>`).join('')}</div>`;

    if (rs.tab === 'affix') {
      const pools = typeof RELIC_AFFIX_POOLS !== 'undefined' ? RELIC_AFFIX_POOLS : {};
      const subs = typeof RELIC_T12_SUB_AFFIXES !== 'undefined' ? Object.values(RELIC_T12_SUB_AFFIXES) : [];
      const cats = ['農圖', '續航', '進攻', '全能'];
      return tabBar + `
        <div class="w-card w-card-purple w-guide-sec">
          <h3>✨ T1／T2 遺物石副詞綴總覽（共 ${subs.length} 種）</h3>
          <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 8px;">T1／T2 階遺物石掉落或洗練時有機會附帶下列實用副詞綴（以下數值依階級與上限為準，屬隨機洗出而非固有屬性）：</p>
          ${cats.map(cat => {
            const items = subs.filter(x => x.cat === cat);
            if (!items.length) return '';
            return `<div style="margin-bottom:10px;"><div style="font-weight:800;color:#fde68a;margin-bottom:4px;">【${cat}】</div>
              <div class="w-table-wrap"><table class="w-table"><thead><tr><th>副詞綴名稱</th><th>T1 數值</th><th>T2 數值</th><th>角色疊加上限</th></tr></thead><tbody>
              ${items.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>+${x.t1}${x.unit || '%'}</td><td style="color:#4ade80;">+${x.t2}${x.unit || '%'}</td><td>${x.cap ? `${x.cap}${x.unit || '%'}` : '無上限'}</td></tr>`).join('')}
              </tbody></table></div></div>`;
          }).join('')}
        </div>
        <div class="w-grid-2">
          <div class="w-card w-guide-sec">
            <h3>🛡️ 防具遺物突破詞綴池（${(pools.armor || []).length} 種）</h3>
            <div class="w-stat-list">${(pools.armor || []).map(a => `<span class="w-stat-chip"><b>${esc(a.name || a.label || a.key)}</b></span>`).join('')}</div>
          </div>
          <div class="w-card w-guide-sec">
            <h3>💍 飾品遺物突破詞綴池（${(pools.accessory || []).length} 種）</h3>
            <div class="w-stat-list">${(pools.accessory || []).map(a => `<span class="w-stat-chip"><b>${esc(a.name || a.label || a.key)}</b></span>`).join('')}</div>
          </div>
        </div>`;
    }

    if (rs.tab === 'breakthrough') {
      const steps = typeof RELIC_BREAKTHROUGH_STEPS !== 'undefined' && Array.isArray(RELIC_BREAKTHROUGH_STEPS) ? RELIC_BREAKTHROUGH_STEPS : [];
      const pcts = typeof RELIC_STONE_STAR_PCTS !== 'undefined' && Array.isArray(RELIC_STONE_STAR_PCTS) ? RELIC_STONE_STAR_PCTS : [50, 55, 62, 70];
      const pity = typeof RELIC_PITY_THRESHOLD !== 'undefined' ? RELIC_PITY_THRESHOLD : 10;
      return tabBar + `
        <div class="w-card w-card-gold w-guide-sec">
          <h3>⭐ 50% 滿值遺物石・極限突破階梯</h3>
          <div class="w-stat-list" style="margin:8px 0;">
            ${pcts.map((p, i) => `<span class="w-stat-chip">${i === 0 ? '未突破滿值' : '★'.repeat(i)} <b>${p}%</b></span>`).join(' → ')}
          </div>
          <ul>
            <li><b>前置條件</b>：須先於奇岩【遺物工匠 · 歐林】透過洗練／定向精鑄將遺物石推至 <b>50% 滿值</b>，方可於奇岩／亞丁【賽菈】進行極限突破。</li>
            <li><b>防爆保護</b>：使用<b>亞丁王室護符</b>（直購 2.5 億／持城 8 折 2 億／血祭 150,000 血）可免除失敗爆裝或回退。</li>
            <li><b>保底機制</b>：角色全域遺物突破累計失敗滿 <b>${pity} 次</b>，下一次必成（自然成功不歸零）。</li>
          </ul>
          ${steps.length ? `<div class="w-table-wrap" style="margin-top:8px;"><table class="w-table"><thead><tr><th>目標星數</th><th>效能</th><th>成功率</th><th>金幣費用</th><th>需求材料</th></tr></thead><tbody>
            ${steps.map((st, idx) => `<tr>
              <td><b>${'★'.repeat(idx + 1)}</b></td>
              <td style="color:#fda4af;"><b>${pcts[idx + 1] || '?'}%</b></td>
              <td>${Math.round((st.rate || st.successRate || 0) * 100)}%</td>
              <td>${fmtGold(st.gold || 0)}</td>
              <td>${(st.materials || []).map(m => `<span class="w-stat-chip">${esc(m.name)} ×${fmtNum(m.count)}</span>`).join(' ')}</td>
            </tr>`).join('')}
          </tbody></table></div>` : ''}
        </div>
        <div class="w-card w-guide-sec">
          <h3>📊 0 → ★★★ 參考期望消耗（不含保護符）</h3>
          <div class="w-table-wrap"><table class="w-table"><thead><tr><th>情境</th><th>預期金幣</th><th>遺物席琳結晶 / 席琳結晶 / 亞丁聖徽</th></tr></thead><tbody>
            <tr><td>純機率（不計保底）</td><td>約 16.9 億</td><td>870 / 3,280 / 646</td></tr>
            <tr><td>含 10 次失敗保底參考</td><td style="color:#4ade80;">約 7.27 億</td><td>約 388 / 1,470 / 285</td></tr>
          </tbody></table></div>
        </div>`;
    }

    if (rs.tab === 'materials') {
      const db = DB || {};
      const matWhitelist = ['item_relic_shard', 'item_shilen_crystal', 'item_relic_shilen_crystal', 'item_aden_emblem'];
      const mats = matWhitelist.map(id => ({ id, it: db.items && db.items[id] })).filter(x => x.it);
      // Also find any item matching 遺物席琳結晶 / 亞丁聖徽 / 遺物碎片 if ID differs
      if (mats.length < 4) {
        Object.entries(db.items || {}).forEach(([id, it]) => {
          if (!it || !it.n || mats.some(m => m.id === id)) return;
          if (/^(遺物碎片|席琳結晶|遺物席琳結晶|亞丁聖徽|亞丁王室護符)$/.test(it.n)) mats.push({ id, it });
        });
      }
      return tabBar + `
        <div class="w-grid-3">
          ${mats.map(({ id, it }) => {
            const drops = IDX.itemDrops[id] || [];
            return `
              <div class="w-card">
                <div class="w-item-head">
                  <img class="w-ico" src="${itemIcon(it)}" alt="" onerror="this.style.visibility='hidden'" />
                  <div style="min-width:0;flex:1;">
                    <div class="w-item-title">${esc(it.n)}</div>
                    <div class="w-item-sub">${it.p ? `參考價：${fmtGold(it.p)}` : '遺物核心材料'}</div>
                  </div>
                </div>
                ${it.d ? `<div class="w-desc">${esc(wikiSanitizeItemDesc(it))}</div>` : ''}
                <div class="w-meta-line">
                  ${drops.length ? `🎁 掉落：${drops.slice(0, 4).map(d => `${esc(d.mobName)}（${d.grade.label}）`).join('、')} <a href="javascript:void(0)" onclick="WikiApp.jumpDrop('${esc(it.n).replace(/'/g, "\\'")}')">查全部</a>` : '📍 來源：分解遺物石／高階副本'}
                </div>
              </div>`;
          }).join('')}
        </div>`;
    }

    // Default tab: 🔎 遺物石總覽與專屬搜尋
    const activeFilterCnt = rs.tiers.size + (rs.exclOnly ? 1 : 0) + (rs.type !== 'all' ? 1 : 0) + (rs.slot !== 'all' ? 1 : 0) + rs.chips.size;
    const slotChoices = rs.type === 'arm'
      ? ['helm', 'tshirt', 'armor', 'cloak', 'gloves', 'boots', 'shin', 'shield']
      : (rs.type === 'acc' ? ['amulet', 'ear', 'ring', 'belt'] : []);
    const tierList = [1, 2, 3, 4].map(t => typeof rsTierMeta === 'function' ? rsTierMeta(t) : { tier: t, tag: 'T' + t, label: 'T' + t, color: '#cbd5e1' });

    return tabBar + `
      <div class="rs-search-panel">
        <div class="rs-search-row">
          <div class="rs-search-box">
            <span class="rs-search-ico">💎</span>
            <input type="search" id="relic-local-search" class="rs-search-input" value="${esc(rs.q)}" placeholder="搜尋遺物石名稱／裝備／屬性／怪物（空格=AND）" autocomplete="off" />
            <button type="button" id="relic-search-clear" class="rs-search-clear${rs.q ? '' : ' hidden'}" onclick="WikiApp.relicClearQuery()" title="清除關鍵字">✕</button>
          </div>
          <button type="button" class="w-btn rs-mob-filter-btn${rs.drawerOpen ? ' w-btn-primary' : ''}" onclick="WikiApp.relicToggleDrawer()">🎛️ 篩選${activeFilterCnt ? ` (${activeFilterCnt})` : ''}</button>
          <button type="button" class="w-btn" onclick="WikiApp.relicReset()">重置</button>
        </div>

        <div class="rs-chips-row">
          ${RELIC_CHIPS.map(c => `<button type="button" class="w-pill gold${rs.chips.has(c.id) ? ' active' : ''}" onclick="WikiApp.relicToggleChip('${c.id}')">${c.label}</button>`).join('')}
          ${rs.chips.size >= 2 ? `<button type="button" class="w-btn w-btn-primary" style="font-size:11.5px;padding:3px 8px;" onclick="WikiApp.relicSet('chipMode','${rs.chipMode === 'AND' ? 'OR' : 'AND'}')">屬性條件：${rs.chipMode}</button>` : ''}
        </div>

        <div class="rs-filter-body${rs.drawerOpen ? ' is-open' : ''}">
          <div class="w-pills" style="margin-bottom:6px;">
            <span class="rs-filter-lbl">階級：</span>
            ${tierList.map(tm => `<button type="button" class="w-pill${rs.tiers.has(tm.tier) ? ' active' : ''}" style="${rs.tiers.has(tm.tier) ? '' : `color:${tm.color};`}" onclick="WikiApp.relicToggleTier(${tm.tier})">${esc(tm.label)}</button>`).join('')}
            <button type="button" class="w-pill gold${rs.exclOnly ? ' active' : ''}" onclick="WikiApp.relicSet('exclOnly', ${!rs.exclOnly})">⚡ 僅看專屬共鳴</button>
          </div>
          <div class="w-pills" style="margin-bottom:${slotChoices.length ? '6px' : '0'};">
            <span class="rs-filter-lbl">部位：</span>
            ${[['all', '全部'], ['wpn', '⚔️ 武器'], ['arm', '🛡️ 防具'], ['acc', '💍 飾品']].map(([k, l]) => `<button type="button" class="w-pill${rs.type === k ? ' active' : ''}" onclick="WikiApp.relicSetType('${k}')">${l}</button>`).join('')}
          </div>
          ${slotChoices.length ? `<div class="w-pills" style="margin-bottom:0;"><span class="rs-filter-lbl">細部：</span><button type="button" class="w-pill${rs.slot === 'all' ? ' active' : ''}" onclick="WikiApp.relicSet('slot','all')">全部</button>${slotChoices.map(sl => `<button type="button" class="w-pill${rs.slot === sl ? ' active' : ''}" onclick="WikiApp.relicSet('slot','${sl}')">${esc((typeof RELIC_SLOT_LABELS !== 'undefined' && RELIC_SLOT_LABELS[sl]) || sl)}</button>`).join('')}</div>` : ''}
        </div>
      </div>

      <div id="relic-results-host">${renderRelicSearchResultsHtml()}</div>`;
  }

  function bindRelicSearchInput() {
    const inp = document.getElementById('relic-local-search');
    if (!inp || inp._rsBound) return;
    inp._rsBound = true;
    let timer = null, composing = false;
    const apply = () => {
      S.relic.q = inp.value;
      S.relic.page = 1;
      const clr = document.getElementById('relic-search-clear');
      if (clr) clr.classList.toggle('hidden', !inp.value);
      const host = document.getElementById('relic-results-host');
      if (host) host.innerHTML = renderRelicSearchResultsHtml();
    };
    inp.addEventListener('compositionstart', () => { composing = true; });
    inp.addEventListener('compositionend', () => { composing = false; clearTimeout(timer); apply(); });
    inp.addEventListener('input', () => {
      if (composing) return;
      clearTimeout(timer);
      timer = setTimeout(apply, 120);
    });
  }

  // ==================== 路由與控制 ====================
  function render() {
    renderNav();
    const host = document.getElementById('wiki-content');
    if (!host) return;
    let html = '';
    try {
      if (S.page === 'home') html = renderHome();
      else if (S.page === 'classes') html = renderClasses();
      else if (S.page === 'skills') html = renderSkills();
      else if (S.page === 'items') html = renderItems();
      else if (S.page === 'mobs') html = renderMobs();
      else if (S.page === 'craft') html = renderCraft();
      else if (S.page === 'collections') html = renderCollections();
      else if (S.page === 'pets') html = renderPets();
      else if (S.page === 'story') html = renderStory();
      else if (S.page === 'relics') html = renderRelics();
      else if (S.page === 'towns') html = renderTowns();
      else if (S.page === 'siege') html = renderSiege();
      else if (S.page === 'morphs') html = renderMorphs();
      else if (S.page === 'guides') html = renderGuides();
      else if (S.page === 'drops') html = renderDrops();
      else html = renderHome();
    } catch (e) {
      html = `<div class="w-card w-card-rose">⚠️ 渲染此頁面時發生例外：${esc(e && e.message ? e.message : String(e))}</div>`;
    }
    host.innerHTML = html;
    if (S.page === 'relics' && S.relic.tab === 'search') bindRelicSearchInput();
  }

  function scrollWikiTop() {
    window.scrollTo(0, 0);
    const host = document.getElementById('wiki-content');
    if (host) host.scrollTop = 0;
  }

  window.WikiApp = {
    go(id) {
      S.page = NAV_ITEMS.some(x => x.id === id) ? id : 'home';
      if (location.hash !== '#' + S.page) { try { history.replaceState(null, '', '#' + S.page); } catch (e) {} }
      scrollWikiTop();
      render();
    },
    set(key, val, resetPage) {
      S[key] = val;
      if (resetPage) { S.itPage = 1; S.mobPage = 1; }
      render();
    },
    setItemCat(cat) { S.itCat = cat; S.itSub = 'all'; S.itPage = 1; render(); },
    setColTab(tab) { S.colTab = tab; S.colSub = ''; render(); },
    toggleAdv() { S.advOpen = !S.advOpen; render(); },
    toggleRelicOnly() { S.advRelicOnly = !S.advRelicOnly; S.itPage = 1; render(); },
    toggleAdvSet(field, key) {
      if (S[field].has(key)) S[field].delete(key); else S[field].add(key);
      S.advPreset = '';
      S.itPage = 1; render();
    },
    applyItemPreset(key) {
      if (S.advPreset === key) {
        this.clearAdv();
        return;
      }
      const p = ITEM_PRESETS.find(x => x.key === key);
      if (!p) return;
      S.advPreset = key;
      S.advMode = p.mode || 'OR';
      S.itTier = p.tier || 'all';
      S.advAttrs = new Set(p.attrs || []);
      S.itPage = 1;
      render();
    },
    clearAdv() {
      S.advClasses.clear();
      S.advAttrs.clear();
      S.advRelicOnly = false;
      S.advSource = 'all';
      S.itTier = 'all';
      S.advPreset = '';
      S.advClassMode = 'include_all';
      S.itPage = 1;
      render();
    },
    toggleMobBoss() { S.mobBossOnly = !S.mobBossOnly; S.mobPage = 1; render(); },
    page(field, delta) { S[field] = Math.max(1, (S[field] || 1) + delta); scrollWikiTop(); render(); },
    sortDrop(col) {
      if (S.dropSort === col) S.dropDir *= -1;
      else { S.dropSort = col; S.dropDir = col === 'rank' ? -1 : 1; }
      S.dropPage = 1;
      render();
    },
    jumpDrop(keyword) {
      S.q = keyword;
      const inp = document.getElementById('wiki-global-search');
      if (inp) inp.value = keyword;
      const clr = document.getElementById('wiki-search-clear');
      if (clr) clr.classList.toggle('hidden', !keyword);
      this.go('drops');
    },
    relicSet(key, val) {
      S.relic[key] = val;
      if (key !== 'view') S.relic.page = 1;
      render();
    },
    relicSetType(val) {
      S.relic.type = val;
      S.relic.slot = 'all';
      S.relic.page = 1;
      render();
    },
    relicToggleTier(t) {
      if (S.relic.tiers.has(t)) S.relic.tiers.delete(t); else S.relic.tiers.add(t);
      S.relic.page = 1;
      render();
    },
    relicToggleChip(cid) {
      if (S.relic.chips.has(cid)) S.relic.chips.delete(cid); else S.relic.chips.add(cid);
      S.relic.page = 1;
      render();
    },
    relicToggleDrawer() {
      S.relic.drawerOpen = !S.relic.drawerOpen;
      render();
    },
    relicClearQuery() {
      S.relic.q = '';
      S.relic.page = 1;
      const inp = document.getElementById('relic-local-search');
      if (inp) { inp.value = ''; inp.focus(); }
      const clr = document.getElementById('relic-search-clear');
      if (clr) clr.classList.add('hidden');
      const host = document.getElementById('relic-results-host');
      if (host) host.innerHTML = renderRelicSearchResultsHtml();
    },
    relicReset() {
      S.relic.q = '';
      S.relic.tiers.clear();
      S.relic.exclOnly = false;
      S.relic.type = 'all';
      S.relic.slot = 'all';
      S.relic.chips.clear();
      S.relic.chipMode = 'OR';
      S.relic.sort = 'tier_desc';
      S.relic.page = 1;
      render();
    },
    relicPage(delta) {
      S.relic.page = Math.max(1, (S.relic.page || 1) + delta);
      scrollWikiTop();
      const host = document.getElementById('relic-results-host');
      if (host) host.innerHTML = renderRelicSearchResultsHtml();
      else render();
    },
    _idx: IDX,
    _state: S
  };

  function boot() {
    buildIndexes();
    const vt = document.getElementById('wiki-ver-tag');
    if (vt && typeof GAME_VERSION !== 'undefined') {
      vt.textContent = `版本：${GAME_VERSION}・即時同步遊戲資料庫`;
    }
    const h = (location.hash || '').replace(/^#/, '');
    if (h && NAV_ITEMS.some(x => x.id === h)) S.page = h;

    const inp = document.getElementById('wiki-global-search');
    const clr = document.getElementById('wiki-search-clear');
    let timer = null;
    if (inp) {
      inp.addEventListener('input', () => {
        clearTimeout(timer);
        if (clr) clr.classList.toggle('hidden', !inp.value);
        timer = setTimeout(() => {
          S.q = inp.value;
          S.itPage = 1; S.mobPage = 1;
          if (S.page === 'home' && S.q.trim()) S.page = 'drops';
          render();
        }, 140);
      });
    }
    if (clr && inp) {
      clr.addEventListener('click', () => {
        inp.value = ''; S.q = ''; clr.classList.add('hidden'); render();
      });
    }
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
