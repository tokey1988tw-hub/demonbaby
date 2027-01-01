// =========================================================================
// ⚔️👑 v5.9 天堂R 職業魔法系統（Phase 0 引擎核心 ＋ Phase 1~5 全 9 職 66 招）
//    ・統一管理天堂R 高級／稀有／英雄／傳說／神話／唯一職業技能、前置技能鏈 (reqSkill)、
//      被動進化強化 (upgrades)、終局頭目直落與自選技能箱 (item_r_skillbox_*)
//    ・雙模式 100% 相容：一般模式（含席琳／瘋狂席琳）＆ v5.3 經典去席琳模式
// =========================================================================

const LINEAGE_R_SKILL_REGISTRY = [];       // [{ skId, bookId, cls, grade, reqLv, reqSkill, upgrades, phase }]
const LINEAGE_R_BOOKS_BY_GRADE = { '一般': [], '高級': [], '稀有': [], '英雄': [], '傳說': [], '神話': [], '唯一': [] };

const LINEAGE_R_CLS_LABELS = {
  knight: '騎士', royal: '王族', elf: '妖精', mage: '法師',
  dark: '黑暗妖精', illusion: '幻術師', dragon: '龍騎士', warrior: '戰士', fencer: '劍士'
};

const LINEAGE_R_GRADE_META = {
  '一般': { color: '#cbd5e1', border: '#64748b', bg: 'rgba(30,41,59,0.55)', pill: '一般・銀' },
  '高級': { color: '#4ade80', border: '#22c55e', bg: 'rgba(6,78,59,0.45)', pill: '高級・綠' },
  '稀有': { color: '#60a5fa', border: '#3b82f6', bg: 'rgba(30,58,138,0.45)', pill: '稀有・藍' },
  '英雄': { color: '#c084fc', border: '#a855f7', bg: 'rgba(88,28,135,0.45)', pill: '英雄・紫' },
  '傳說': { color: '#fbbf24', border: '#f59e0b', bg: 'rgba(120,53,15,0.45)', pill: '傳說・金' },
  '神話': { color: '#fb7185', border: '#e11d48', bg: 'rgba(136,19,55,0.50)', pill: '神話・紅' },
  '唯一': { color: '#fbbf24', border: '#fb923c', bg: 'rgba(154,52,18,0.58)', pill: '唯一・耀金' }
};

function _lrSyncMiscBookItem(id) {
  if (typeof DB === 'undefined' || !DB.items || !DB.items[id]) return;
  try {
    if (typeof OBTAINABLE_MISC !== 'undefined' && OBTAINABLE_MISC) OBTAINABLE_MISC[id] = true;
    if (typeof miscCatKey === 'function' && typeof MISC_CAT_ITEMS !== 'undefined' && typeof MISC_ITEM_CAT !== 'undefined') {
      let ck = miscCatKey(id, DB.items[id]);
      if (ck && MISC_CAT_ITEMS[ck] && !MISC_ITEM_CAT[id]) {
        MISC_CAT_ITEMS[ck].push(id);
        MISC_ITEM_CAT[id] = ck;
      }
    }
  } catch (e) {}
}

// 🧝 v4.13 天堂R 妖精四大屬性精靈魔法正式綁定 reqEle（確保未轉換至對應屬性無法施放、不生效、不出現在快捷列）
const LR_ELF_REQ_ELE = {
  // 🔥 火屬性（5 項）
  sk_elf_burning_arrow: 'fire', sk_elf_fire_shield: 'fire', sk_elf_sword_burst: 'fire',
  sk_elf_inferno: 'fire', sk_elf_inferno_paagrio: 'fire',
  // 💧 水屬性（5 項）
  sk_elf_water_shot: 'water', sk_elf_water_guard: 'water', sk_elf_life_call: 'water',
  sk_elf_nature_echo: 'water', sk_elf_nature_eco: 'water',
  // 🪨 地屬性（5 項）
  sk_elf_earth_guardian: 'earth', sk_elf_earth_weapon: 'earth', sk_elf_earth_splitter: 'earth',
  sk_elf_gravity: 'earth', sk_elf_glory_earth: 'earth',
  // 🌪 風屬性（5 項；精準命中為全屬性共通被動，不設單屬性限制）
  sk_elf_cyclone: 'wind', sk_elf_eagle_eye: 'wind', sk_elf_bow_gale: 'wind',
  sk_elf_precise_arrow: 'wind', sk_elf_precise_sayha: 'wind'
};
const LR_ELF_REQ_ELE_ANY = new Set(['sk_elf_soul_shackle']);

function registerLineageRSkill(cfg) {
  if (typeof DB === 'undefined' || !DB.skills || !DB.items) return;
  let sk = Object.assign({ lrSkill: true, phase: cfg.phase || 1 }, cfg.skill);
  if (!sk.reqEle && LR_ELF_REQ_ELE[cfg.skId]) sk.reqEle = LR_ELF_REQ_ELE[cfg.skId];
  if (!sk.reqEleAny && LR_ELF_REQ_ELE_ANY.has(cfg.skId)) sk.reqEleAny = true;
  DB.skills[cfg.skId] = sk;

  let bk = Object.assign({
    type: 'skillbk',
    sk: cfg.skId,
    img: 'assets/icons/items/' + (cfg.book && cfg.book.n ? cfg.book.n : sk.n) + '.png',
    lrBook: true,
    lrCls: cfg.cls,
    lrGrade: sk.grade
  }, cfg.book);
  // 依階級統一標記顏色與稀有旗標（方便道具欄與掉落亮點顯示）
  if (sk.grade === '一般' && !bk.c) bk.c = 'text-slate-200';
  else if (sk.grade === '高級' && !bk.c) bk.c = 'text-emerald-400';
  else if (sk.grade === '稀有' && !bk.c) bk.c = 'text-sky-400';
  else if (sk.grade === '英雄' && !bk.c) bk.c = 'text-purple-400';
  else if (sk.grade === '傳說') { if (!bk.c) bk.c = 'text-amber-300'; bk.legend = true; }
  else if (sk.grade === '神話' || sk.grade === '唯一') { if (!bk.c) bk.c = 'c-mythic'; bk.mythic = true; }
  // 🏴‍☠️ 開放全部「英雄」階級職業技能書進入潘朵拉黑市珍稀輪換池（權重 1：紫框＋公告）
  if (sk.grade === '英雄') bk.gachaWeight = 1;

  DB.items[cfg.bookId] = bk;
  _lrSyncMiscBookItem(cfg.bookId);

  let rec = {
    skId: cfg.skId,
    bookId: cfg.bookId,
    cls: cfg.cls,
    grade: sk.grade,
    reqLv: cfg.reqLv,
    reqSkill: sk.reqSkill || null,
    upgrades: sk.upgrades || null,
    phase: cfg.phase || 1
  };
  LINEAGE_R_SKILL_REGISTRY.push(rec);
  if (LINEAGE_R_BOOKS_BY_GRADE[sk.grade]) LINEAGE_R_BOOKS_BY_GRADE[sk.grade].push(rec);
}

// =========================================================================
// 一、Phase 0：三大天堂R 職業技能自選箱（需由對應階級稀有素材打造）
// =========================================================================
(function registerLineageRSkillBoxes() {
  if (typeof DB === 'undefined' || !DB.items) return;
  const boxes = {
    item_r_skillbox_hero: {
      type: 'misc', eff: 'r_skillbox', boxGrade: '英雄',
      n: '【英雄】職業技能自選箱',
      c: 'text-purple-400', p: 5000000, gachaWeight: 1,
      img: 'assets/icons/items/侵蝕的裂痕箱.png',
      d: '【英雄・自選箱】使用後可從已實裝之英雄階級職業技能書中任選 1 本取得（由【傲慢之塔入口】赫克托爾工坊以炎魔要塞稀有素材鍛造）。'
    },
    item_r_skillbox_legend: {
      type: 'misc', eff: 'r_skillbox', boxGrade: '傳說', legend: true,
      n: '【傳說】職業技能自選箱',
      c: 'text-amber-300', p: 25000000, gachaWeight: 0,
      img: 'assets/icons/items/巨蟻女皇的黃金寶箱.png',
      d: '【傳說・自選箱】使用後可從已實裝之傳說階級職業技能書中任選 1 本取得（由【傲慢之塔入口】赫克托爾工坊以煉獄印記與覺醒殘渣等高階素材鍛造）。'
    },
    item_r_skillbox_mythic: {
      type: 'misc', eff: 'r_skillbox', boxGrade: '神話', mythic: true,
      n: '【神話】職業技能自選箱',
      c: 'c-mythic', p: 80000000, gachaWeight: 0,
      img: 'assets/icons/items/飛龍王的寶箱.png',
      d: '【神話・自選箱】使用後可從已實裝之神話／唯一階級職業技能書中任選 1 本取得（由【長老會議廳】盧達工坊以吉爾塔斯的思念、死神氣息、亞丁聖徽與闇龍之心等終局素材鍛造）。'
    }
  };
  for (let id in boxes) {
    DB.items[id] = boxes[id];
    _lrSyncMiscBookItem(id);
  }

  // 同步註冊三階自選箱製作配方至赫克托爾（英雄／傳說）與盧達（神話）工坊，避免前置模組獨立載入時出現未定義引用
  if (typeof HEKTOR_RECIPES !== 'undefined' && Array.isArray(HEKTOR_RECIPES)) {
    if (!HEKTOR_RECIPES.some(r => r && r.id === 'item_r_skillbox_hero')) {
      HEKTOR_RECIPES.push({
        tab: 'exchange', id: 'item_r_skillbox_hero', cnt: 1, tag: '英雄技能箱', gold: 40000000,
        req: [
          { id: 'mat_balrog_fort_shard', cnt: 60 },
          { id: 'mat_demon_god_token', cnt: 15 },
          { id: 'mat_grade_hero_soul', cnt: 8 },
          { id: 'sherine_crystal', cnt: 20 },
          { id: 'mat_blackmithril_plate', cnt: 10 }
        ],
        desc: '【英雄・自選箱】集結炎魔要塞碎片、魔神憑證與英雄武器之魂打造！開啟後可自選 1 本英雄階級職業技能書。'
      });
    }
    if (!HEKTOR_RECIPES.some(r => r && r.id === 'item_r_skillbox_legend')) {
      HEKTOR_RECIPES.push({
        tab: 'exchange', id: 'item_r_skillbox_legend', cnt: 1, tag: '傳說技能箱', gold: 180000000,
        req: [
          { id: 'mat_balrog_inferno_mark', cnt: 15 },
          { id: 'mat_awaken_remnant', cnt: 50 },
          { id: 'mat_reaper_breath', cnt: 20 },
          { id: 'sherine_crystal_relic', cnt: 60 },
          { id: 'aden_holy_emblem', cnt: 10 }
        ],
        desc: '【傳說・自選箱】匯聚煉獄印記、覺醒殘渣、死神氣息與亞丁聖徽鍛造！開啟後可自選 1 本傳說階級職業技能書。'
      });
    }
  }
  if (typeof LUDA_RECIPES !== 'undefined' && Array.isArray(LUDA_RECIPES)) {
    if (!LUDA_RECIPES.some(r => r && r.id === 'item_r_skillbox_mythic')) {
      LUDA_RECIPES.push({
        tab: 'exchange', id: 'item_r_skillbox_mythic', cnt: 1, tag: '神話技能箱', gold: 500000000,
        req: [
          { id: 'mat_giltas_thought', cnt: 25 },
          { id: 'mat_rasta_token', cnt: 180 },
          { id: 'mat_reaper_breath', cnt: 45 },
          { id: 'sherine_crystal_relic', cnt: 120 },
          { id: 'aden_holy_emblem', cnt: 25 },
          { id: 'mat_halpas_heart', cnt: 3 }
        ],
        desc: '【神話・終極自選箱】匯聚吉爾塔斯的思念、拉洞憑證、死神氣息、亞丁聖徽與闇龍之心鍛造！開啟後可自選 1 本神話階級職業技能書。'
      });
    }
  }
})();

// =========================================================================
// 二、Phase 1：騎士（6 招）＋ 王族（6 招）台版《天堂R》原廠正統職業魔法註冊
//     （全數對齊 E:\LineageS 原廠客戶端譯名、數值參數與 Icon.pak 原廠圖示）
// =========================================================================
(function registerPhase1KnightAndRoyalSkills() {
  // ---------------- ⚔️ 騎士 (Knight) 6 招 ----------------
  registerLineageRSkill({
    phase: 1, cls: 'knight', reqLv: 75,
    skId: 'sk_knight_fury_strike', bookId: 'bk_knight_fury_strike',
    skill: {
      n: '狂襲', grade: '稀有', type: 'atk', label: '攻擊',
      reqK: 75, mp: 14, lrAtk: 'knight_fury',
      desc: '高係數突進重斬（1.8× 普攻物理傷害，並有 25% 觸發 1.5× 狂襲猛擊連貫加成），命中後 4 秒內獲得【狂襲戰意】（近距傷害 +6、近距命中 +5）。'
    },
    book: {
      n: '技術書(狂襲)', p: 180000, gachaWeight: 0,
      d: '【稀有・騎士 Lv.75】記載著騎士名招「狂襲」：1.8× 近戰重斬並於命中後 4 秒賦予近傷 +6、近命 +5。'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'knight', reqLv: 80,
    skId: 'sk_knight_abs_blade', bookId: 'bk_knight_abs_blade',
    skill: {
      n: '絕禦之刃', grade: '英雄', type: 'atk', label: '攻擊',
      reqK: 80, mp: 22, lrAtk: 'knight_abs_blade',
      desc: '將鬥氣貫注劍鋒打出 2.0× 近戰貫穿斬擊（無視 25% 硬皮），50% 機率破除護盾／削減 3 層硬皮並施加 6 秒【絕禦破盾】（目標承受物理傷害 +12%）。'
    },
    book: {
      n: '技術書(絕禦之刃)', p: 420000, gachaWeight: 0,
      d: '【英雄・騎士 Lv.80】記載著破盾名招「絕禦之刃」：2.0× 貫穿斬並高機率破盾增傷 +12%（6 秒）。'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'knight', reqLv: 82,
    skId: 'sk_knight_glory', bookId: 'bk_knight_glory',
    skill: {
      n: '騎士榮耀', grade: '英雄', type: 'passive', label: '被動',
      reqK: 82, reqSkill: 'sk_reduction_armor',
      desc: '常駐最大 HP 提升（自身等級 ÷ 4）%（Lv.82 +20% → Lv.100 +25%），並額外獲得常駐承受傷害 -6%。'
    },
    book: {
      n: '技術書(騎士榮耀)', p: 520000, gachaWeight: 0,
      d: '【英雄・騎士 Lv.82・需前置：增幅防禦】騎士生存被動：最大 HP 提升 (等級/4)% 並減傷 -6%。'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'knight', reqLv: 82,
    skId: 'sk_knight_cb_veteran', bookId: 'bk_knight_cb_veteran',
    skill: {
      n: '反擊屏障：精通', grade: '英雄', type: 'passive', label: '被動',
      reqK: 82, reqSkill: 'sk_counter_barrier', upgrades: 'sk_counter_barrier',
      desc: '進化強化《反擊屏障》：反擊發動機率 +12%（50% → 62%），且反擊屏障期間裝備單手劍／雙手劍反擊傷害額外 +25%。'
    },
    book: {
      n: '技術書(反擊屏障：精通)', p: 580000, gachaWeight: 0,
      d: '【英雄・騎士 Lv.82・需前置：反擊屏障】提升反擊屏障觸發率與反擊傷害，並作為「反擊屏障：萬能」前置。'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'knight', reqLv: 86,
    skId: 'sk_knight_cb_master', bookId: 'bk_knight_cb_master',
    skill: {
      n: '反擊屏障：萬能', grade: '傳說', type: 'passive', label: '被動',
      reqK: 86, reqSkill: 'sk_knight_cb_veteran', upgrades: 'sk_counter_barrier',
      desc: '昇華《反擊屏障》：反擊最終傷害 ×1.45、25% 機率發動【2 倍強化反擊】、被暈眩期間依然可發動反擊，且每次反擊成功自動回復 2% 最大 HP（2 秒冷卻）。'
    },
    book: {
      n: '技術書(反擊屏障：萬能)', p: 1800000, gachaWeight: 0,
      d: '【傳說・騎士 Lv.86・需前置：反擊屏障：精通】反擊傷害 ×1.45、機率觸發 2 倍超反擊、暈眩仍可反擊並回血 2% HP！'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'knight', reqLv: 90,
    skId: 'sk_knight_force_stun', bookId: 'bk_knight_force_stun',
    skill: {
      n: '強迫暈眩', grade: '神話', type: 'atk', label: '神話',
      reqK: 90, mp: 28, reqSkill: 'sk_shock_stun', upgrades: 'sk_shock_stun', lrAtk: 'knight_force_stun',
      desc: '主動施放 2.5× 壓制巨劍重擊（無視 25% 硬皮）、35% 強制暈眩 3 秒並附加 6 秒【破甲】（受物傷 +16%）；同時常駐強化《衝擊之暈》（暈眩率 25%、加傷 +45）、近戰無視硬皮 +8%、受傷害 -10%，HP < 40% 自動展開 5 秒【不屈護盾】（再減傷 -25%、每秒回 3% HP，CD 25 秒）。'
    },
    book: {
      n: '技術書(強迫暈眩)', p: 5000000, gachaWeight: 0,
      d: '【神話・騎士 Lv.90・需前置：衝擊之暈】騎士神話秘技！主動 2.5× 強迫暈眩破甲，並常駐強化衝擊之暈、減傷與不屈護盾！'
    }
  });

  // ---------------- 👑 王族 (Royal) 6 招 ----------------
  registerLineageRSkill({
    phase: 1, cls: 'royal', reqLv: 75,
    skId: 'sk_royal_holy_armor', bookId: 'bk_royal_holy_armor',
    skill: {
      n: '聖衣', grade: '稀有', type: 'passive', label: '被動',
      reqRoy: 75,
      desc: '常駐迴避 ER +7、防禦 AC -3；從 Lv.90 起每提升 2 等級再額外 ER +1（最高 +12 ER / AC -6）。'
    },
    book: {
      n: '魔法書(聖衣)', p: 180000, gachaWeight: 0,
      d: '【稀有・王族 Lv.75】記載著王族護體神技「聖衣」：常駐 ER +7～+12、AC -3～-6。'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'royal', reqLv: 80,
    skId: 'sk_royal_majesty', bookId: 'bk_royal_majesty',
    skill: {
      n: '威嚴', grade: '英雄', type: 'passive', label: '被動',
      reqRoy: 80, reqSkill: 'sk_royal_kingguard',
      desc: '君王威儀常駐傷害減免 DR +3、全異常抗性 +8%，從 Lv.85 起每提升 1 等級再 +1 DR（最高 +12 DR）並每 2 級 +1% 全異常抗性（最高 +16% 抗性）。'
    },
    book: {
      n: '魔法書(威嚴)', p: 450000, gachaWeight: 0,
      d: '【英雄・王族 Lv.80・需前置：王者加護】隨等級成長的減傷（DR +3～+12）與全異常抗性被動，並作為「盛世」前置。'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'royal', reqLv: 82,
    skId: 'sk_royal_grace', bookId: 'bk_royal_grace',
    skill: {
      n: '恩典庇護', grade: '英雄', type: 'buff', label: '輔助',
      reqRoy: 82, mp: 30, dur: 600, reqSkill: 'sk_royal_shield', teamAura: true,
      d: { extraHit: 8 },
      desc: '賜予全隊王室恩典光環：自身與全體隊員全命中 +8、全異常抗性 +12%、承受物理／魔法傷害 -6%。'
    },
    book: {
      n: '魔法書(恩典庇護)', p: 520000, gachaWeight: 0,
      d: '【英雄・王族 Lv.82・需前置：閃亮之盾】團隊抗性光環：全隊命中 +8、全異常抗性 +12%、承受傷害 -6%。'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'royal', reqLv: 84,
    skId: 'sk_royal_tyrant', bookId: 'bk_royal_tyrant',
    skill: {
      n: '暴君', grade: '英雄', type: 'atk', label: '攻擊',
      reqRoy: 84, mp: 22, lrAtk: 'royal_tyrant',
      desc: '霸王處決重擊：2.3× 近戰傷害並無視 20% 硬皮，對生命值低於 50% 的敵人追加 +30% 處決傷害並附加 5 秒【暴君處決】（目標命中 -4）！'
    },
    book: {
      n: '魔法書(暴君)', p: 580000, gachaWeight: 0,
      d: '【英雄・王族 Lv.84】記載著王族高爆發處決斬擊「暴君」：2.3× 傷害、破皮 20%、半血目標再 +30% 傷害。'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'royal', reqLv: 86,
    skId: 'sk_royal_empire', bookId: 'bk_royal_empire',
    skill: {
      n: '帝國', grade: '傳說', type: 'atk', label: '攻擊',
      reqRoy: 86, mp: 30, reqSkill: 'sk_royal_precise', lrAtk: 'royal_empire',
      desc: '召喚帝國威攝重擊：2.6× 近戰傷害、28% 機率暈眩威攝目標 3 秒，並施加 6 秒【帝國威攝】（目標承受傷害 +14%、命中 -6）。'
    },
    book: {
      n: '魔法書(帝國)', p: 1800000, gachaWeight: 0,
      d: '【傳說・王族 Lv.86・需前置：精準目標】王族核心控制重擊「帝國」：2.6× 斬擊、28% 威攝暈眩與 6 秒全傷 +14% 易傷！'
    }
  });

  registerLineageRSkill({
    phase: 1, cls: 'royal', reqLv: 90,
    skId: 'sk_royal_prime', bookId: 'bk_royal_prime',
    skill: {
      n: '盛世', grade: '神話', type: 'passive', label: '神話',
      reqRoy: 90, reqSkill: 'sk_royal_majesty', teamAura: true,
      desc: '自身常駐近／遠傷 +9、近／遠命中 +9、SP +6、魔命 +6、HP +500、Lv.85 起每 5 等減傷 DR +5（最高 +15）、承受全傷害 -12%，受擊 25% 觸發【盛世威光】全場神聖反震（CD 2 秒）；全體隊員共享近／遠傷 +9、命中 +9、SP +6 與減傷 -8% 光環！'
    },
    book: {
      n: '魔法書(盛世)', p: 5000000, gachaWeight: 0,
      d: '【神話・王族 Lv.90・需前置：威嚴】王族神話秘技！全隊共享近遠傷/命中 +9、SP +6 與減傷光環，並大幅強化君王戰力與群體反震！'
    }
  });
})();

// =========================================================================
// 二之二、Phase 2：妖精（6 招）＋ 法師（6 招）台版《天堂R》原廠正統職業魔法註冊
//        （全數對齊 E:\LineageS 原廠客戶端譯名、數值參數與 Icon.pak 原廠圖示）
// =========================================================================
(function registerPhase2ElfAndMageSkills() {
  // ---------------- 🏹 妖精 (Elf) 6 招 ----------------
  registerLineageRSkill({
    phase: 2, cls: 'elf', reqLv: 75,
    skId: 'sk_elf_precise_hit', bookId: 'bk_elf_precise_hit',
    skill: {
      n: '精準命中', grade: '稀有', type: 'passive', label: '被動',
      reqE: 75,
      desc: '精靈鷹眼鍛鍊：常駐遠距離傷害 +5、遠距離命中 +8、近距離命中 +5（全屬性妖精皆可習得）。'
    },
    book: {
      n: '精靈水晶(精準命中)', p: 180000, gachaWeight: 0,
      d: '【稀有・妖精 Lv.75】記載著妖精命中強化被動「精準命中」：常駐遠傷 +5、遠命 +8、近命 +5。'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'elf', reqLv: 80,
    skId: 'sk_elf_mana_shield', bookId: 'bk_elf_mana_shield',
    skill: {
      n: '魔力護盾', grade: '英雄', type: 'passive', label: '被動',
      reqE: 80, reqSkill: 'sk_elf_soul',
      desc: '常駐承受傷害 -6%；受擊後若將致死或 HP 跌破 25% 且 MP ≥ 30，自動以 MP 代償吸收最多 50% 傷害（每 1 MP 抵銷 2.5 傷害），並觸發 4 秒【魔力護盾】額外減傷 -15%！'
    },
    book: {
      n: '精靈水晶(魔力護盾)', p: 450000, gachaWeight: 0,
      d: '【英雄・妖精 Lv.80・需前置：魂體轉換】妖精保命神技：常駐減傷 -6%，瀕危以魔力代償傷害並展開 4 秒減傷護盾！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'elf', reqLv: 82,
    skId: 'sk_elf_triple_boost', bookId: 'bk_elf_triple_boost',
    skill: {
      n: '三重矢：加成', grade: '英雄', type: 'passive', label: '被動',
      reqE: 82, reqSkill: 'sk_elf_triple', upgrades: 'sk_elf_triple',
      desc: '進化強化《三重矢》：每箭傷害 ×1.22、無視 15% 硬皮，且施放三重矢時 35% 機率額外追加第 4 支「精靈加成箭」！'
    },
    book: {
      n: '精靈水晶(三重矢：加成)', p: 540000, gachaWeight: 0,
      d: '【英雄・妖精 Lv.82・需前置：三重矢】永久強化《三重矢》每箭傷害 ×1.22、破皮 15%，並 35% 追加第 4 箭！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'elf', reqLv: 84,
    skId: 'sk_elf_precise_arrow', bookId: 'bk_elf_precise_arrow',
    skill: {
      n: '精準射擊：箭', grade: '英雄', type: 'atk', label: '攻擊',
      reqE: 84, mp: 22, reqSkill: 'sk_elf_triple', upgrades: 'sk_elf_preciseshot', lrAtk: 'elf_precise_arrow',
      desc: '需裝備弓箭：射出 2.1× 貫穿破防箭（無視 30% 硬皮），對目標施加 6 秒【精準破防】（目標承受遠距物理傷害 +15%、命中 -5）。'
    },
    book: {
      n: '精靈水晶(精準射擊：箭)', p: 600000, gachaWeight: 0,
      d: '【英雄・妖精 Lv.84・需前置：三重矢】2.1× 貫穿破防箭（無視 30% 硬皮）並附加 6 秒遠距易傷 +15% 與命中 -5！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'elf', reqLv: 86,
    skId: 'sk_elf_inferno', bookId: 'bk_elf_inferno',
    skill: {
      n: '煉獄', grade: '傳說', type: 'passive', label: '被動',
      reqE: 86, reqSkill: 'sk_elf_eleres',
      desc: '常駐承受傷害 -10%、全異常抗性 +10%；受擊時 30% 機率觸發【煉獄烈焰反擊】，對攻擊者回敬高倍火系反擊傷害（冷卻 2 秒）。'
    },
    book: {
      n: '精靈水晶(煉獄)', p: 1800000, gachaWeight: 0,
      d: '【傳說・妖精 Lv.86・需前置：屬性防禦】妖精傳說反擊被動：減傷 -10%、異常抗性 +10%，受擊 30% 烈焰反擊！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'elf', reqLv: 90,
    skId: 'sk_elf_glory_earth', bookId: 'bk_elf_glory_earth',
    skill: {
      n: '榮耀大地', grade: '神話', type: 'passive', label: '神話',
      reqE: 90, reqSkill: 'sk_elf_mr',
      desc: '常駐傷害減免 DR +10、魔防 MR +15、遠／近傷 +10、遠／近命 +8、魔攻 SP +5、承受傷害 -10%，並於戰鬥中每秒自動回復 2% 最大 MP！'
    },
    book: {
      n: '精靈水晶(榮耀大地)', p: 5000000, gachaWeight: 0,
      d: '【神話・妖精 Lv.90・需前置：魔法防禦】妖精神話秘技！DR +10、MR +15、遠近傷 +10、減傷 -10% 且每秒回復 2% MP！'
    }
  });

  // ---------------- 🔮 法師 (Mage) 6 招 ----------------
  registerLineageRSkill({
    phase: 2, cls: 'mage', reqLv: 75,
    skId: 'sk_mage_meditation_trans', bookId: 'bk_mage_meditation_trans',
    skill: {
      n: '冥想術：超越', grade: '稀有', type: 'passive', label: '被動',
      reqM: 75, reqSkill: 'sk_meditation', upgrades: 'sk_meditation',
      desc: '進化強化《冥想術》：常駐 MP 自然回復 +18、魔攻 SP +3、最大 MP +15%，且《冥想術》作用期間每秒額外回復 1.5% 最大 MP！'
    },
    book: {
      n: '魔法書(冥想術：超越)', p: 180000, gachaWeight: 0,
      d: '【稀有・法師 Lv.75・需前置：冥想術】法師續航被動：MP 回復 +18、SP +3、最大 MP +15%，冥想期間每秒回 1.5% MP！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'mage', reqLv: 80,
    skId: 'sk_mage_holydash_evo', bookId: 'bk_mage_holydash_evo',
    skill: {
      n: '神聖疾走：進化', grade: '英雄', type: 'passive', label: '被動',
      reqM: 80, reqSkill: 'sk_holy_dash', upgrades: 'sk_holy_dash',
      desc: '進化強化《神聖疾走》：常駐攻擊／施法速度 +12%、魔攻 SP +4，且施放主動技能時 MP 消耗 -15%！'
    },
    book: {
      n: '魔法書(神聖疾走：進化)', p: 450000, gachaWeight: 0,
      d: '【英雄・法師 Lv.80・需前置：神聖疾走】常駐攻速／施法加速 +12%、SP +4，且全魔法 MP 消耗 -15%！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'mage', reqLv: 82,
    skId: 'sk_mage_holy_barrier_sacred', bookId: 'bk_mage_holy_barrier_sacred',
    skill: {
      n: '聖結界：神聖', grade: '英雄', type: 'passive', label: '被動',
      reqM: 82, reqSkill: 'sk_holy_barrier', upgrades: 'sk_holy_barrier',
      desc: '進化強化《聖結界》：開啟聖結界期間自身承受傷害額外再減免 -15%、全異常抗性 +15%，且全體隊友同步獲得聖結界神聖庇護（減傷 -10%、異常抗性 +10%）！'
    },
    book: {
      n: '魔法書(聖結界：神聖)', p: 540000, gachaWeight: 0,
      d: '【英雄・法師 Lv.82・需前置：聖結界】聖結界開啟期間自身再減傷 -15%/抗性 +15%，並庇護全體隊友減傷 -10%/抗性 +10%！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'mage', reqLv: 84,
    skId: 'sk_mage_ethereal_circle', bookId: 'bk_mage_ethereal_circle',
    skill: {
      n: '空靈之圈', grade: '英雄', type: 'atk', label: '攻擊',
      reqM: 84, mp: 48, reqSkill: 'sk_magic_shield',
      dmgType: 'magic', target: 'all', ele: 'none', lrTier: 10,
      multiDmg: [[4, 12], [4, 12]], dmgBase: 65,
      desc: '展開秘法空靈之環轟擊全場敵人（2 段無屬性高傷範圍魔法），施放後自身獲得 5 秒【空靈法盾】（承受傷害 -12%、魔攻 SP +6）。'
    },
    book: {
      n: '魔法書(空靈之圈)', p: 600000, gachaWeight: 0,
      d: '【英雄・法師 Lv.84・需前置：魔法屏障】2 段全體範圍無屬性魔法爆發，並於施放後獲得 5 秒空靈法盾（減傷 -12%、SP +6）！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'mage', reqLv: 86,
    skId: 'sk_mage_disintegrate_nemesis', bookId: 'bk_mage_disintegrate_nemesis',
    skill: {
      n: '究極光裂術：剋星', grade: '傳說', type: 'passive', label: '被動',
      reqM: 86, reqSkill: 'sk_disintegrate', upgrades: 'sk_disintegrate',
      desc: '進化強化《究極光裂術》：施放究極光裂術時最終傷害 ×1.35、魔法爆擊率 +15%、無視目標 25% 魔防 MR，並施加 6 秒【光裂剋星】（目標承受魔法傷害 +16%）！'
    },
    book: {
      n: '魔法書(究極光裂術：剋星)', p: 1800000, gachaWeight: 0,
      d: '【傳說・法師 Lv.86・需前置：究極光裂術】究極光裂術最終傷害 ×1.35、破魔 25%、魔爆 +15%，並附加 6 秒魔法易傷 +16%！'
    }
  });

  registerLineageRSkill({
    phase: 2, cls: 'mage', reqLv: 90,
    skId: 'sk_mage_eternity', bookId: 'bk_mage_eternity',
    skill: {
      n: '永恆', grade: '唯一', type: 'atk', label: '唯一',
      reqM: 90, mp: 85, reqSkill: 'sk_meteor',
      dmgType: 'magic', target: 'all', ele: 'none', lrTier: 11,
      multiDmg: [[6, 14], [6, 14], [6, 14]], dmgBase: 110,
      desc: '法師唯一終極秘技！主動召喚星界永恆光柱轟炸全場（3 段無屬性毀滅魔法），35% 機率禁錮暈眩目標 3 秒並附加 6 秒【星界裂痕】（目標受全傷害 +18%）；常駐魔攻 SP +12、魔法命中 +10、魔爆 +10%、承受傷害 -10%！'
    },
    book: {
      n: '魔法書(永恆)', p: 5000000, gachaWeight: 0,
      d: '【唯一・法師 Lv.90・需前置：流星雨】法師唯一終極秘技！3 段全體星界爆裂＋禁錮易傷 +18%，並常駐 SP +12、魔命 +10、魔爆 +10% 與減傷 -10%！'
    }
  });
})();

// =========================================================================
// 二c、Phase 3：黑暗妖精（6 招）＋ 幻術師（6 招）台版《天堂R》原廠正統職業魔法註冊
//      （全數對齊 E:\LineageS 原廠客戶端譯名、數值參數與 Icon.pak 原廠圖示）
// =========================================================================
(function registerPhase3DarkAndIllusionSkills() {
  // ---------------- 🗡️ 黑暗妖精 (Dark Elf) 6 招 ----------------
  registerLineageRSkill({
    phase: 3, cls: 'dark', reqLv: 75,
    skId: 'sk_dark_mrup_destiny', bookId: 'bk_dark_mrup_destiny',
    skill: {
      n: '影之防護：命運', grade: '稀有', type: 'passive', label: '被動',
      reqD: 75, reqSkill: 'sk_dark_mrup', upgrades: 'sk_dark_mrup',
      desc: '進化強化《影之防護》：常駐魔防 MR +15、全異常抗性 +8%，且承受魔法傷害額外 -10%。'
    },
    book: {
      n: '黑暗精靈水晶(影之防護：命運)', p: 200000, gachaWeight: 0,
      d: '【稀有・黑暗妖精 Lv.75・需前置：影之防護】進化被動：常駐 MR +15、全異常抗性 +8%、承受魔法傷害 -10%。'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'dark', reqLv: 80,
    skId: 'sk_dark_assassin', bookId: 'bk_dark_assassin',
    skill: {
      n: '暗殺者', grade: '英雄', type: 'passive', label: '被動',
      reqD: 80, reqSkill: 'sk_dark_stealth',
      desc: '刺客終極暗殺術！常駐近距爆擊率 +8%、近距爆擊傷害 +20%、攻速 +8%；近戰一般攻擊有 20% 機率觸發【暗殺猛斬】（傷害 ×1.5 並穿透 20% 硬皮）。'
    },
    book: {
      n: '黑暗精靈水晶(暗殺者)', p: 480000, gachaWeight: 0,
      d: '【英雄・黑暗妖精 Lv.80・需前置：暗隱術】常駐近爆率 +8%、近爆傷 +20%、攻速 +8%，近戰普攻 20% 觸發 ×1.5 穿透猛斬！'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'dark', reqLv: 82,
    skId: 'sk_dark_double_destiny', bookId: 'bk_dark_double_destiny',
    skill: {
      n: '雙重破壞：命運', grade: '英雄', type: 'passive', label: '被動',
      reqD: 82, reqSkill: 'sk_dark_double', upgrades: 'sk_dark_double',
      desc: '進化強化《雙重破壞》：裝備雙刀／鋼爪時發動機率額外 +12%，觸發倍率由 ×2.0 昇華至 ×2.3（普攻與連擊雙擊皆生效）。'
    },
    book: {
      n: '黑暗精靈水晶(雙重破壞：命運)', p: 540000, gachaWeight: 0,
      d: '【英雄・黑暗妖精 Lv.82・需前置：雙重破壞】雙刀／鋼爪雙重破壞發動率 +12%、倍率昇華至 ×2.3！'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'dark', reqLv: 84,
    skId: 'sk_dark_armorbreak_destiny', bookId: 'bk_dark_armorbreak_destiny',
    skill: {
      n: '破壞盔甲：命運', grade: '英雄', type: 'passive', label: '被動',
      reqD: 84, reqSkill: 'sk_dark_armorbreak', upgrades: 'sk_dark_armorbreak',
      desc: '進化強化《破壞盔甲》：常駐近距命中 +8、近戰無視目標硬皮 +15%；施放《破壞盔甲》命中時額外施加 10 秒【命運破甲】（目標承受物理傷害 +18%）。'
    },
    book: {
      n: '黑暗精靈水晶(破壞盔甲：命運)', p: 620000, gachaWeight: 0,
      d: '【英雄・黑暗妖精 Lv.84・需前置：破壞盔甲】常駐近命 +8、近戰破硬皮 +15%，且破壞盔甲額外附加 10 秒物理易傷 +18%！'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'dark', reqLv: 86,
    skId: 'sk_dark_lucifer', bookId: 'bk_dark_lucifer',
    skill: {
      n: '路西法', grade: '傳說', type: 'passive', label: '被動',
      reqD: 86, reqSkill: 'sk_dark_dodge',
      desc: '暗影魔神護體！常駐傷害減免 DR +12、遠距迴避 ER +12、承受全傷害 -10%；受擊時 25% 機率發動【暗影再生】立即回復 3% 最大 HP（3 秒冷卻）。'
    },
    book: {
      n: '黑暗精靈水晶(路西法)', p: 1800000, gachaWeight: 0,
      d: '【傳說・黑暗妖精 Lv.86・需前置：暗影閃避】黑妖傳說生存技！常駐 DR +12、ER +12、全傷 -10%，受擊 25% 回復 3% 最大 HP！'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'dark', reqLv: 90,
    skId: 'sk_dark_avenger', bookId: 'bk_dark_avenger',
    skill: {
      n: '復仇', grade: '神話', type: 'atk', label: '神話',
      reqD: 90, mp: 26, reqSkill: 'sk_dark_armorbreak', lrAtk: 'dark_avenger',
      desc: '主動施放 2.7× 瞬殺暗影斬（無視 35% 硬皮）、必上 6 秒【復仇印記】（受物傷 +16%）、30% 暈眩 3 秒並吸取 12% 傷害回血；常駐近傷 +12、近命 +10、近爆率 +10%、承受傷害 -10%！'
    },
    book: {
      n: '黑暗精靈水晶(復仇)', p: 5000000, gachaWeight: 0,
      d: '【神話・黑暗妖精 Lv.90・需前置：破壞盔甲】黑妖神話秘技！主動 2.7× 瞬殺破甲吸血＋暈眩，並常駐近傷 +12、近命 +10、近爆 +10% 與減傷 -10%！'
    }
  });

  // ---------------- 🌀 幻術師 (Illusionist) 6 招 ----------------
  registerLineageRSkill({
    phase: 3, cls: 'illusion', reqLv: 75,
    skId: 'sk_illu_ensnare_cast', bookId: 'bk_illu_ensnare_cast',
    skill: {
      n: '精通施法', grade: '稀有', type: 'passive', label: '被動',
      reqI: 75, reqSkill: 'sk_illu_focus',
      desc: '施法專精！常駐魔法爆擊率 +8%、魔法爆擊傷害 +18%、魔攻 SP +4、MP 自然回復 +10。'
    },
    book: {
      n: '記憶水晶(精通施法)', p: 200000, gachaWeight: 0,
      d: '【稀有・幻術師 Lv.75・需前置：專注】幻術被動：常駐魔爆率 +8%、魔爆傷 +18%、SP +4、回魔 +10。'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'illusion', reqLv: 80,
    skId: 'sk_illu_impact', bookId: 'bk_illu_impact',
    skill: {
      n: '衝突強化', grade: '英雄', type: 'passive', label: '被動',
      reqI: 80, reqSkill: 'sk_illu_focus',
      desc: '精神衝擊！常駐魔法命中 +12、近/遠距命中 +10、魔攻 SP +5，且法術與奇古獸攻擊無視目標 15% 魔防 MR。'
    },
    book: {
      n: '記憶水晶(衝突強化)', p: 480000, gachaWeight: 0,
      d: '【英雄・幻術師 Lv.80・需前置：專注】常駐魔命 +12、物理命中 +10、SP +5，且法術與奇古獸攻擊穿透 15% 魔防 MR！'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'illusion', reqLv: 82,
    skId: 'sk_illu_skullbreak_cont', bookId: 'bk_illu_skullbreak_cont',
    skill: {
      n: '骷髏毀壞：延續', grade: '英雄', type: 'atk', label: '攻擊',
      reqI: 82, mp: 28, reqSkill: 'sk_illu_skullbreak', upgrades: 'sk_illu_skullbreak', lrAtk: 'illu_skull_cont',
      desc: '進化強化《骷髏毀壞》！主動施放 2.2× 碎骨強擊（不限不死族、無視 25% 硬皮、額外附加 SP × 2.5 點幻術魔傷，持奇古獸必中）、32% 機率暈眩 3 秒並施加 6 秒【碎骨震盪】（目標承受全傷害 +14%）。'
    },
    book: {
      n: '記憶水晶(骷髏毀壞：延續)', p: 540000, gachaWeight: 0,
      d: '【英雄・幻術師 Lv.82・需前置：骷髏毀壞】不限種族 2.2×＋SP×2.5 碎骨強擊、32% 暈眩 3 秒並附加 6 秒全傷易傷 +14%！'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'illusion', reqLv: 84,
    skId: 'sk_illu_holy_beast', bookId: 'bk_illu_holy_beast',
    skill: {
      n: '聖獸', grade: '英雄', type: 'passive', label: '被動',
      reqI: 84, reqSkill: 'sk_illu_golem',
      desc: '聖獸庇佑！常駐攻擊速度 +15%、額外傷害 +8、防禦 AC -5、迴避 ER +8。'
    },
    book: {
      n: '記憶水晶(聖獸)', p: 620000, gachaWeight: 0,
      d: '【英雄・幻術師 Lv.84・需前置：幻覺：鑽石高崙】幻術強化：常駐攻速 +15%、額外傷害 +8、AC -5、ER +8！'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'illusion', reqLv: 86,
    skId: 'sk_illu_mobius', bookId: 'bk_illu_mobius',
    skill: {
      n: '梅比烏斯', grade: '傳說', type: 'passive', label: '被動',
      reqI: 86, reqSkill: 'sk_illu_endure',
      desc: '無盡迴圈護盾！常駐傷害減免 DR +8、全異常抗性 +12%、全傷害減免 -8%，且承受遠距離傷害依等級額外再減免 9%（Lv.85 起每 2 等 +1%，Lv.97+ 最高 15%）！'
    },
    book: {
      n: '記憶水晶(梅比烏斯)', p: 1800000, gachaWeight: 0,
      d: '【傳說・幻術師 Lv.86・需前置：耐力】幻術傳說技！常駐 DR +8、全異常抗性 +12%、全傷 -8%，遠距傷害再依等級減免 9%～15%！'
    }
  });

  registerLineageRSkill({
    phase: 3, cls: 'illusion', reqLv: 90,
    skId: 'sk_illu_potential', bookId: 'bk_illu_potential',
    skill: {
      n: '潛能', grade: '神話', type: 'passive', label: '神話',
      reqI: 90, reqSkill: 'sk_illu_insight',
      desc: '全面解放深層潛能：常駐最大 HP +18%、最大 MP +18%、魔攻 SP +15%（最低 +10 SP）、MR +18、ER +12、AC -6，並常駐承受全傷害 -10%！'
    },
    book: {
      n: '記憶水晶(潛能)', p: 5000000, gachaWeight: 0,
      d: '【神話・幻術師 Lv.90・需前置：洞察】幻術神話秘技！常駐 HP/MP +18%、SP +15%(最低+10)、MR +18、ER +12、AC -6 與全傷減免 -10%！'
    }
  });
})();

// =========================================================================
// 二d、Phase 4：龍騎士（6 招）＋ 戰士（6 招）＋ 劍士（2 招）台版《天堂R》原廠正統註冊
//      （至此全 9 職 50 招全數對齊 E:\LineageS 原廠客戶端譯名、數值與 Icon.pak 原廠圖示）
// =========================================================================
(function registerPhase4DragonWarriorFencerSkills() {
  // ---------------- 🐉 龍騎士 (Dragon Knight) 6 招 ----------------
  registerLineageRSkill({
    phase: 4, cls: 'dragon', reqLv: 75,
    skId: 'sk_dragon_solid_carriage', bookId: 'bk_dragon_solid_carriage',
    skill: {
      n: '堅固記事', grade: '稀有', type: 'passive', label: '被動',
      reqDk: 75, reqSkill: 'sk_dragon_armor',
      desc: '龍騎堅壁防禦術！常駐遠距迴避 ER +15、防禦 AC -5、傷害減免 DR +6，且承受遠距離物理傷害額外 -8%。'
    },
    book: {
      n: '龍騎士書板(堅固記事)', p: 200000, gachaWeight: 0,
      d: '【稀有・龍騎士 Lv.75・需前置：龍之護鎧】龍騎防禦被動：常駐 ER +15、AC -5、DR +6，遠距物傷 -8%。'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'dragon', reqLv: 80,
    skId: 'sk_dragon_destroy', bookId: 'bk_dragon_destroy',
    skill: {
      n: '撕裂護甲', grade: '英雄', type: 'atk', label: '攻擊',
      reqDk: 80, mp: 14, hpCost: 16, reqSkill: 'sk_dragon_guardbreak', upgrades: 'sk_dragon_guardbreak', lrAtk: 'dragon_destroy',
      desc: '進化《護衛毀滅》！主動施放 2.1× 裂甲斬（無視 30% 硬皮並削減 3 層硬皮），施加 8 秒【撕裂護甲】（目標承受物理傷害 +16%、命中 -5）；常駐近傷 +6、近命 +6。'
    },
    book: {
      n: '龍騎士書板(撕裂護甲)', p: 480000, gachaWeight: 0,
      d: '【英雄・龍騎士 Lv.80・需前置：護衛毀滅】主動 2.1× 裂甲破硬皮並附加 8 秒物傷 +16%／命中 -5，常駐近傷 +6、近命 +6！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'dragon', reqLv: 82,
    skId: 'sk_dragon_deathlightning_brave', bookId: 'bk_dragon_deathlightning_brave',
    skill: {
      n: '奪命之雷：勇猛', grade: '英雄', type: 'passive', label: '被動',
      reqDk: 82, reqSkill: 'sk_dragon_deathlightning', upgrades: 'sk_dragon_deathlightning',
      desc: '進化強化《奪命之雷》：最終傷害 ×1.40、魔爆率 +15%、無視 20% MR，命中必施加 6 秒【雷霆震懾】（目標承受全傷害 +14%、龍言耐性下降）。'
    },
    book: {
      n: '龍騎士書板(奪命之雷：勇猛)', p: 540000, gachaWeight: 0,
      d: '【英雄・龍騎士 Lv.82・需前置：奪命之雷】奪命之雷最終傷害 ×1.40、魔爆 +15%、破魔 20%，並施加 6 秒全傷易傷 +14%！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'dragon', reqLv: 84,
    skId: 'sk_dragon_slaughter_brave', bookId: 'bk_dragon_slaughter_brave',
    skill: {
      n: '屠宰者：勇猛', grade: '英雄', type: 'passive', label: '被動',
      reqDk: 84, reqSkill: 'sk_dragon_slaughter', upgrades: 'sk_dragon_slaughter',
      desc: '四段弱點連斬！進化強化《屠宰者》：連擊次數 +1（基礎 3 連斬昇華為 4 連斬）、每段傷害 ×1.18、無視 20% 硬皮，且龍血回流吸血由 3% 提升至 6%！'
    },
    book: {
      n: '龍騎士書板(屠宰者：勇猛)', p: 620000, gachaWeight: 0,
      d: '【英雄・龍騎士 Lv.84・需前置：屠宰者】四段斬！屠宰者斬擊 +1 段、每擊 ×1.18、破皮 20% 並吸血 6%！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'dragon', reqLv: 86,
    skId: 'sk_dragon_aurakia', bookId: 'bk_dragon_aurakia',
    skill: {
      n: '奧拉奇里亞', grade: '傳說', type: 'passive', label: '被動',
      reqDk: 86, reqSkill: 'sk_dragon_bloodlust',
      desc: '奧拉奇里亞的加護！常駐近傷 +8、近命 +8、DR +8、MR +15、攻速 +10%、全異常抗性 +14%、承受全傷害 -10%，且龍魔法 HP 消耗減半、戰鬥中每秒回復 2% 最大 HP！'
    },
    book: {
      n: '龍騎士書板(奧拉奇里亞)', p: 1800000, gachaWeight: 0,
      d: '【傳說・龍騎士 Lv.86・需前置：血之渴望】奧拉奇里亞加護：攻防全能增幅、龍魔 HP 消耗減半、減傷 -10% 並每秒回血 2%！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'dragon', reqLv: 90,
    skId: 'sk_dragon_halpas', bookId: 'bk_dragon_halpas',
    skill: {
      n: '哈爾巴斯', grade: '神話', type: 'passive', label: '神話',
      reqDk: 90, reqSkill: 'sk_dragon_deadlybody', upgrades: 'sk_dragon_deadlybody',
      desc: '常駐近傷 +14、近命 +10、近戰破硬皮 +15%、DR +12、承受全傷害 -12%，《致命身軀》反傷機率提升至 35%；受擊 28% 觸發【哈爾巴斯・闇龍鎖鏈反擊】（以 1.9× 鎖鏈劍氣反斬並回復 3% HP，CD 2 秒）！'
    },
    book: {
      n: '龍騎士書板(哈爾巴斯)', p: 5000000, gachaWeight: 0,
      d: '【神話・龍騎士 Lv.90・需前置：致命身軀】龍騎神話秘技！常駐攻防破皮減傷 -12%、致命身軀 35% 並 28% 觸發 1.9× 闇龍鎖鏈反擊回血！'
    }
  });

  // ---------------- 🪓 戰士 (Warrior) 6 招 ----------------
  registerLineageRSkill({
    phase: 4, cls: 'warrior', reqLv: 75,
    skId: 'sk_warrior_throwaxe_hunter', bookId: 'bk_warrior_throwaxe_hunter',
    skill: {
      n: '戰斧投擲：獵人', grade: '稀有', type: 'passive', label: '被動',
      reqW: 75, reqSkill: 'sk_warrior_throwaxe', upgrades: 'sk_warrior_throwaxe',
      desc: '進化強化《戰斧投擲》：常駐近傷 +6、近命 +6；戰斧投擲期間命中必施加 6 秒【獵物標記】（目標承受物理傷害 +12%），並將投斧出血上限由 5 層提升至 8 層、單層威力升至 25%！'
    },
    book: {
      n: '戰士的印記(戰斧投擲：獵人)', p: 200000, gachaWeight: 0,
      d: '【稀有・戰士 Lv.75・需前置：戰斧投擲】常駐近傷/近命 +6，戰斧投擲出血升至 8 層 25% 並附加 6 秒【獵物標記】物傷 +12%！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'warrior', reqLv: 80,
    skId: 'sk_warrior_titan_fury', bookId: 'bk_warrior_titan_fury',
    skill: {
      n: '泰坦狂暴', grade: '英雄', type: 'passive', label: '被動',
      reqW: 80, reqSkill: 'sk_warrior_titan_rock', upgrades: 'sk_warrior_titan_rock',
      desc: '進化強化全泰坦系列！將《泰坦：岩石／魔法／子彈》觸發 HP 門檻提高 +15%（40%→55%；反彈精通 80%→95%），泰坦反傷倍率提升至 ×1.35，並常駐 DR +6！'
    },
    book: {
      n: '戰士的印記(泰坦狂暴)', p: 480000, gachaWeight: 0,
      d: '【英雄・戰士 Lv.80・需前置：泰坦：岩石】泰坦強化！泰坦門檻 +15%、反傷 ×1.35 並常駐 DR +6！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'warrior', reqLv: 82,
    skId: 'sk_warrior_outlaw_abs', bookId: 'bk_warrior_outlaw_abs',
    skill: {
      n: '亡命之徒：絕對', grade: '英雄', type: 'passive', label: '被動',
      reqW: 82, reqSkill: 'sk_warrior_outlaw', upgrades: 'sk_warrior_outlaw',
      desc: '進化強化《亡命之徒》：常駐近傷 +8、近爆率 +8%、近戰無視硬皮 +12%；《亡命之徒》增益期間再額外獲得攻速 +12% 與近傷 +10！'
    },
    book: {
      n: '戰士的印記(亡命之徒：絕對)', p: 540000, gachaWeight: 0,
      d: '【英雄・戰士 Lv.82・需前置：亡命之徒】常駐近傷 +8、近爆 +8%、破硬皮 12%，亡命之徒期間再加攻速 +12%、近傷 +10！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'warrior', reqLv: 84,
    skId: 'sk_warrior_titan_beast', bookId: 'bk_warrior_titan_beast',
    skill: {
      n: '泰坦：野獸', grade: '英雄', type: 'passive', label: '被動',
      reqW: 84, reqSkill: 'sk_warrior_titan_fury',
      desc: '重疊減傷野獸護體！常駐最大 HP +15%、DR +10、全異常抗性 +12%、承受物理傷害 -10%；場上有 2 名以上敵人圍攻時自動觸發【野獸壓迫】額外再減免 10% 物理傷害！'
    },
    book: {
      n: '戰士的印記(泰坦：野獸)', p: 620000, gachaWeight: 0,
      d: '【英雄・戰士 Lv.84・需前置：泰坦狂暴】常駐 HP +15%、DR +10、全抗 +12%、物傷 -10%，遭複數敵人圍攻時再減免 10% 物傷！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'warrior', reqLv: 86,
    skId: 'sk_warrior_tempest', bookId: 'bk_warrior_tempest',
    skill: {
      n: '暴風雨', grade: '傳說', type: 'atk', label: '攻擊',
      reqW: 86, mp: 24, reqSkill: 'sk_warrior_berserk', lrAtk: 'warrior_tempest', target: 'all',
      desc: '狂斧暴風雨！主動揮斧橫掃全場所有敵人（2.3× 物理斬擊、無視 30% 硬皮）、35% 機率使全場敵人暈眩 3 秒並施加 6 秒【風暴破防】（受物傷 +15%）；常駐近傷 +10、攻速 +10%！'
    },
    book: {
      n: '戰士的印記(暴風雨)', p: 1800000, gachaWeight: 0,
      d: '【傳說・戰士 Lv.86・需前置：狂暴】戰士全體控場大招！2.3× 全場破甲狂斧斬＋35% 暈眩＋物傷易傷 +15%，常駐近傷 +10、攻速 +10%！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'warrior', reqLv: 90,
    skId: 'sk_warrior_demolition', bookId: 'bk_warrior_demolition',
    skill: {
      n: '崩壞', grade: '神話', type: 'atk', label: '神話',
      reqW: 90, mp: 28, reqSkill: 'sk_warrior_outlaw', lrAtk: 'warrior_demolition',
      desc: '主動 2.8× 毀滅巨斧重擊（無視 40% 硬皮、35% 強制暈眩 3 秒、6 秒【崩壞碎甲】受全傷 +18%）；常駐 HP +12%、DR +12、近傷 +14、全傷減免 -10%，受擊 30% 發動【崩壞・本能反擊】（暈眩中仍可反擊 1.6× 並回 3% HP，CD 2 秒）！'
    },
    book: {
      n: '戰士的印記(崩壞)', p: 5000000, gachaWeight: 0,
      d: '【神話・戰士 Lv.90・需前置：亡命之徒】戰士神話秘技！2.8× 破甲崩壞重擊＋全能坦度＋暈眩亦可觸發 1.6× 本能反擊回血！'
    }
  });

  // ---------------- ⚔️ 劍士 (Fencer) 補齊 2 招（傳說＋神話對齊 9 職自選箱） ----------------
  registerLineageRSkill({
    phase: 4, cls: 'fencer', reqLv: 86,
    skId: 'sk_fencer_paradox_immune', bookId: 'bk_fencer_paradox_immune',
    skill: {
      n: '悖論：免疫', grade: '傳說', type: 'passive', label: '被動', cat: 'f_inf',
      reqF: 86, reqSkill: 'sk_fencer_paradox_crack', upgrades: 'sk_fencer_paradox',
      desc: '全面昇華《悖論》！常駐 DR +10、MR +15、全異常抗性 +15%、承受全傷害 -8%；《悖論》反擊觸發率再 +10%、反擊倍率再 +0.40×，且不論是否選擇悖論精通皆可反震魔法並於每次反擊自動回復 2.5% 最大 HP（CD 2 秒）！'
    },
    book: {
      n: '劍士之書(悖論：免疫)', p: 1800000, gachaWeight: 0,
      d: '【傳說・劍士 Lv.86・需前置：悖論：崩裂】劍士反擊巔峰！常駐 DR +10、MR +15、全抗 +15%、減傷 -8%，悖論反擊 +10% 率/+0.40× 並回血 2.5% HP！'
    }
  });

  registerLineageRSkill({
    phase: 4, cls: 'fencer', reqLv: 90,
    skId: 'sk_fencer_blessing', bookId: 'bk_fencer_blessing',
    skill: {
      n: '劍士的加護', grade: '神話', type: 'passive', label: '神話', cat: 'f_inf',
      reqF: 90, reqSkill: 'sk_fencer_survival', upgrades: 'sk_fencer_survival',
      desc: '劍士終極加護！常駐最大 HP +15% 並額外 +300 HP、DR +14、ER +12、近傷 +14、近命 +10、近爆率 +10%、承受全傷害 -12%，並昇華《生存：生命》危急自癒（觸發門檻放寬至 HP < 55%、回復量由 12% 提升至 18%）！'
    },
    book: {
      n: '劍士之書(劍士的加護)', p: 5000000, gachaWeight: 0,
      d: '【神話・劍士 Lv.90・需前置：生存：生命】劍士神話加護！HP +15%+300、DR +14、ER +12、近傷 +14、減傷 -12%，生存自癒強化至 55% 門檻回 18% HP！'
    }
  });
})();

// =========================================================================
// 二e、Phase 5：王族（7 招）＋ 騎士（8 招）＋ 劍士（1 招）高階完全體補完（16 招）
//      （含王族第二神話《征服者》、騎士唯一神技《強迫暈眩：終極》、劍士《肆虐：爆發》）
// =========================================================================
(function registerPhase5RoyalKnightFencerSkills() {
  // ---------------- 👑 王族 (Royal) 7 招 ----------------
  registerLineageRSkill({
    phase: 5, cls: 'royal', reqLv: 83,
    skId: 'sk_royal_grace_glory', bookId: 'bk_royal_grace_glory',
    skill: {
      n: '恩典庇護：榮耀', grade: '高級', type: 'passive', label: '被動',
      reqRoy: 83, reqSkill: 'sk_royal_grace', upgrades: 'sk_royal_grace',
      desc: '進化強化《恩典庇護》：全隊命中 +8→+12、全異常抗性 +12%→+18%、承受全傷害 -6%→-10%，並提升技能異常命中！'
    },
    book: {
      n: '魔法書(恩典庇護：榮耀)', p: 160000, gachaWeight: 0,
      d: '【高級・王族 Lv.83・需前置：恩典庇護】強化恩典庇護團隊光環：全隊命中 +12、全抗 +18%、減傷 -10% 並提升異常命中。'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'royal', reqLv: 84,
    skId: 'sk_royal_majesty_reign', bookId: 'bk_royal_majesty_reign',
    skill: {
      n: '威嚴：統治', grade: '稀有', type: 'passive', label: '被動',
      reqRoy: 84, reqSkill: 'sk_royal_majesty', upgrades: 'sk_royal_majesty',
      desc: '進化強化《威嚴》：傷害減免 DR 成長提升至 +6～+15，並常駐承受魔法傷害 -5%（Lv.90 起每提升 2 級再 -1%，最高 -10%）。'
    },
    book: {
      n: '魔法書(威嚴：統治)', p: 240000, gachaWeight: 0,
      d: '【稀有・王族 Lv.84・需前置：威嚴】強化威嚴減傷至 DR +6～+15，並常駐承受魔法傷害 -5%～-10%。'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'royal', reqLv: 87,
    skId: 'sk_royal_empire_overload', bookId: 'bk_royal_empire_overload',
    skill: {
      n: '帝國：超載', grade: '稀有', type: 'passive', label: '被動',
      reqRoy: 87, reqSkill: 'sk_royal_empire', upgrades: 'sk_royal_empire',
      desc: '進化強化《帝國》：斬擊倍率由 2.6× 提升至 3.1×、威攝暈眩機率升至 38%，且目標處於暈眩或【帝國威攝】期間承受全傷害額外 +10%！'
    },
    book: {
      n: '魔法書(帝國：超載)', p: 280000, gachaWeight: 0,
      d: '【稀有・王族 Lv.87・需前置：帝國】帝國進化被動：3.1× 斬擊、38% 暈眩，威攝／暈眩目標受全傷害再 +10%。'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'royal', reqLv: 83,
    skId: 'sk_royal_brave_union', bookId: 'bk_royal_brave_union',
    skill: {
      n: '勇者聯盟', grade: '英雄', type: 'buff', label: '輔助',
      reqRoy: 83, mp: 35, dur: 600, reqSkill: 'sk_royal_shield', teamAura: true,
      desc: '開啟血盟勇者守護光環：自身承受傷害 -6%，隊伍中每有 1 名 HP > 30% 的存活傭兵額外再減傷 -2.5%（最高合計 -16%），全體隊員同步獲得承受全傷害 -6%！'
    },
    book: {
      n: '魔法書(勇者聯盟)', p: 540000, gachaWeight: 0,
      d: '【英雄・王族 Lv.83・需前置：閃亮之盾】團隊守護光環：自身最高減傷 -16%（依存活傭兵數），全體隊員共享全傷 -6%。'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'royal', reqLv: 85,
    skId: 'sk_royal_tyrant_exec', bookId: 'bk_royal_tyrant_exec',
    skill: {
      n: '暴君：處決', grade: '英雄', type: 'passive', label: '被動',
      reqRoy: 85, reqSkill: 'sk_royal_tyrant', upgrades: 'sk_royal_tyrant',
      desc: '進化強化《暴君》：倍率由 2.3× 提升至 2.8×、對生命值低於 50% 目標處決增傷由 +30% 升至 +45%，並使目標 6 秒內攻擊速度 -25%！'
    },
    book: {
      n: '魔法書(暴君：處決)', p: 600000, gachaWeight: 0,
      d: '【英雄・王族 Lv.85・需前置：暴君】強化暴君至 2.8×、半血目標處決 +45%，並附加 6 秒攻速 -25% 壓制！'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'royal', reqLv: 88,
    skId: 'sk_royal_authority', bookId: 'bk_royal_authority',
    skill: {
      n: '權威', grade: '傳說', type: 'buff', label: '輔助',
      reqRoy: 88, mp: 45, dur: 6, cdTicks: 300, buffCdTicks: 300, healPctOnCast: 0.25, reqSkill: 'sk_royal_bravewill',
      desc: '君王爆發號令（冷卻 30 秒）：施放瞬間立即回復 25% 最大 HP，並展開 6 秒【王室權威】（承受全傷害 -25%、攻擊速度 +20%、造成全傷害 +15%）！'
    },
    book: {
      n: '魔法書(權威)', p: 1900000, gachaWeight: 0,
      d: '【傳說・王族 Lv.88・需前置：勇猛意志】爆發主動技（CD 30 秒）：瞬回 25% HP 並開啟 6 秒全傷減免 -25%、攻速 +20%、全傷害 +15%！'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'royal', reqLv: 92,
    skId: 'sk_royal_conqueror', bookId: 'bk_royal_conqueror',
    skill: {
      n: '征服者', grade: '唯一', type: 'passive', label: '唯一',
      reqRoy: 92, reqSkill: 'sk_royal_empire',
      desc: '王族唯一終極秘技！常駐近距離傷害 +10、承受全傷害 -8%；遭受敵人物理近戰攻擊時有 22% 機率完全閃避，並立即發動 2.2×【征服者反擊】（附加 25% 機率暈眩目標 2 秒，冷卻 2 秒）！'
    },
    book: {
      n: '魔法書(征服者)', p: 5200000, gachaWeight: 0,
      d: '【唯一・王族 Lv.92・需前置：帝國】王族唯一反擊秘技！常駐近傷 +10、減傷 -8%，受近戰攻擊 22% 必閃並 2.2× 反擊兼 25% 暈眩！'
    }
  });

  // ---------------- ⚔️ 騎士 (Knight) 8 招 ----------------
  registerLineageRSkill({
    phase: 5, cls: 'knight', reqLv: 81,
    skId: 'sk_knight_shield_breaker', bookId: 'bk_knight_shield_breaker',
    skill: {
      n: '破盾者', grade: '高級', type: 'passive', label: '被動',
      reqK: 81, reqSkill: 'sk_knight_abs_blade',
      desc: '常駐近距離命中 +6；近戰攻擊時有 25% 機率觸發【破盾貫穿】，無視目標閃避／高防必定命中並額外穿透 35% 硬皮！'
    },
    book: {
      n: '技術書(破盾者)', p: 160000, gachaWeight: 0,
      d: '【高級・騎士 Lv.81・需前置：絕禦之刃】常駐近命 +6，近戰攻擊 25% 觸發必中破盾貫穿並無視 35% 硬皮！'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'knight', reqLv: 78,
    skId: 'sk_knight_fury_master', bookId: 'bk_knight_fury_master',
    skill: {
      n: '狂襲：精通', grade: '稀有', type: 'passive', label: '被動',
      reqK: 78, reqSkill: 'sk_knight_fury_strike', upgrades: 'sk_knight_fury_strike',
      desc: '進化強化《狂襲》：基礎斬擊倍率升至 2.2×、機率猛擊加成提升至 1.7×，對處於暈眩狀態之目標直接改為必發 2.0× 處決猛擊！'
    },
    book: {
      n: '技術書(狂襲：精通)', p: 240000, gachaWeight: 0,
      d: '【稀有・騎士 Lv.78・需前置：狂襲】強化狂襲基礎 2.2×、猛擊升至 1.7×，對暈眩敵人直接打出 2.0× 處決猛擊！'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'knight', reqLv: 80,
    skId: 'sk_knight_solid_master', bookId: 'bk_knight_solid_master',
    skill: {
      n: '堅固防護：精通', grade: '稀有', type: 'passive', label: '被動',
      reqK: 80, reqSkill: 'sk_solid_shield', upgrades: 'sk_solid_shield',
      desc: '進化強化《堅固防護》：無須持盾即可常駐獲得迴避 ER +15（開啟堅固防護期間再額外 +5 ER），並常駐承受遠距離傷害 -5%（Lv.90 起每提升 1 級再 -2%，最高 -15%）！'
    },
    book: {
      n: '技術書(堅固防護：精通)', p: 260000, gachaWeight: 0,
      d: '【稀有・騎士 Lv.80・需前置：堅固防護】常駐 ER +15（持盾開啟再 +5）並常駐遠距減傷 -5%～-15%！'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'knight', reqLv: 84,
    skId: 'sk_knight_shock_assault', bookId: 'bk_knight_shock_assault',
    skill: {
      n: '衝擊之襲', grade: '英雄', type: 'atk', label: '攻擊',
      reqK: 84, mp: 24, reqSkill: 'sk_shock_stun', lrAtk: 'knight_shock_assault',
      desc: '發動 2.3× 物理靈魂重擊（無視 25% 硬皮），對目標施加 6 秒【靈魂壓制】（攻擊速度 -25%、承受暈眩機率 +15%、承受物理傷害 +12%）！'
    },
    book: {
      n: '技術書(衝擊之襲)', p: 580000, gachaWeight: 0,
      d: '【英雄・騎士 Lv.84・需前置：衝擊之暈】2.3× 靈魂破皮重擊並施加 6 秒壓制（攻速 -25%、易暈 +15%、受物傷 +12%）！'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'knight', reqLv: 83,
    skId: 'sk_knight_raging_wpn', bookId: 'bk_knight_raging_wpn',
    skill: {
      n: '狂暴武器', grade: '英雄', type: 'buff', label: '輔助',
      reqK: 83, mp: 30, dur: 600, reqSkill: 'sk_spike_armor',
      desc: '激發武器狂暴鬥氣：持續期間攻擊速度 +10%、近距離命中 +10，並大幅提升暈眩與控制技能命中率！'
    },
    book: {
      n: '技術書(狂暴武器)', p: 540000, gachaWeight: 0,
      d: '【英雄・騎士 Lv.83・需前置：尖刺盔甲】長效鬥氣增益：攻速 +10%、近距命中 +10 與控制命中強化。'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'knight', reqLv: 86,
    skId: 'sk_knight_raging_aegis', bookId: 'bk_knight_raging_aegis',
    skill: {
      n: '狂暴武器：神盾', grade: '英雄', type: 'passive', label: '被動',
      reqK: 86, reqSkill: 'sk_knight_raging_wpn', upgrades: 'sk_knight_raging_wpn',
      desc: '進化強化《狂暴武器》：開啟期間攻速提升至 +12%、近距命中升至 +12，並常駐獲得傷害減免 DR +5 與承受全傷害 -6% 神盾護持！'
    },
    book: {
      n: '技術書(狂暴武器：神盾)', p: 640000, gachaWeight: 0,
      d: '【英雄・騎士 Lv.86・需前置：狂暴武器】狂暴武器強化至攻速/命中 +12，並常駐 DR +5 與全傷減免 -6%！'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'knight', reqLv: 88,
    skId: 'sk_knight_crusader', bookId: 'bk_knight_crusader',
    skill: {
      n: '十字軍', grade: '傳說', type: 'buff', label: '輔助',
      reqK: 88, mp: 45, dur: 12, cdTicks: 350, buffCdTicks: 350, moveSpeedMult: 1.18, reqSkill: 'sk_counter_barrier',
      desc: '召喚聖光十字軍附體（持續 12 秒、冷卻 35 秒）：移動速度 +18%、全傷害減免 DR +20、近距命中 +10、全異常抗性 +10%，且《反擊屏障》發動率額外 +15%、反擊固定傷害 +80！'
    },
    book: {
      n: '技術書(十字軍)', p: 1900000, gachaWeight: 0,
      d: '【傳說・騎士 Lv.88・需前置：反擊屏障】聖光爆發技（CD 35 秒）：12 秒移速 +18%、DR +20、全抗 +10%、反擊率 +15% 且反擊固定 +80 傷！'
    }
  });

  registerLineageRSkill({
    phase: 5, cls: 'knight', reqLv: 94,
    skId: 'sk_knight_force_stun_ult', bookId: 'bk_knight_force_stun_ult',
    skill: {
      n: '強迫暈眩：終極', grade: '唯一', type: 'passive', label: '唯一',
      reqK: 94, reqSkill: 'sk_knight_force_stun', upgrades: 'sk_knight_force_stun',
      desc: '終極昇華騎士神話《強迫暈眩》！主動傷害倍率由 2.5× 躍升至 3.4×、無視硬皮提升至 45%、強制暈眩率升至 50%、【破甲】受物傷 +16%→+24%，【不屈護盾】啟動門檻放寬至 HP < 50%，並常駐近距傷害 +12、DR +10！'
    },
    book: {
      n: '技術書(強迫暈眩：終極)', p: 12000000, gachaWeight: 0,
      d: '【唯一・騎士 Lv.94・需前置：強迫暈眩】騎士唯一巔峰神技！強迫暈眩全面昇華至 3.4×、破皮 45%、50% 暈眩、24% 破甲與 50% 不屈護盾，常駐近傷 +12、DR +10！'
    }
  });

  // ---------------- ⚔️ 劍士 (Fencer) 1 招 ----------------
  registerLineageRSkill({
    phase: 5, cls: 'fencer', reqLv: 78,
    skId: 'sk_fencer_rage_burst', bookId: 'bk_fencer_rage_burst',
    skill: {
      n: '肆虐：爆發', grade: '高級', type: 'passive', label: '被動', cat: 'f_phantom',
      reqF: 78, reqSkill: 'sk_fencer_rage', upgrades: 'sk_fencer_rage',
      desc: '進化強化《肆虐》：《肆虐》持續期間攻擊速度額外 +10%、近距爆擊率 +8%（總計 +16%）、近距爆擊傷害 +20%，且近戰一般攻擊命中時有 18% 機率揮出 1.35×【肆虐：爆發】赤焰劍氣！'
    },
    book: {
      n: '劍士之書(肆虐：爆發)', p: 160000, gachaWeight: 0,
      d: '【高級・劍士 Lv.78・需前置：肆虐】強化肆虐攻速 +10%、近爆 +8%、近爆傷 +20%，並於普攻 18% 揮出 1.35× 赤焰爆發劍氣！'
    }
  });
})();

// =========================================================================
// 二f、Phase 6：妖精（11 招）＋ 法師（3 招）＋ 黑暗妖精（8 招）高階完全體補完（22 招）
//      （含妖精第二神話《幻視傳送》、法師《終極召喚術／聖結界(團隊)／空靈大師》、
//        黑妖第二神話《暗影之足：追擊者》與《破壞盔甲：深淵／放逐／日蝕》）
// =========================================================================
(function registerPhase6ElfMageDarkSkills() {
  // ---------------- 🏹 妖精 (Elf) 11 招 ----------------
  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 78,
    skId: 'sk_elf_nature_echo', bookId: 'bk_elf_nature_echo',
    skill: {
      n: '自然回聲', grade: '高級', type: 'passive', label: '被動',
      reqE: 78, reqSkill: 'sk_elf_triple',
      desc: '精靈清群神技！一般攻擊與單體弓箭技能（三重矢／精準射擊：箭）命中時有 40% 機率彈射追加攻擊場上另 1 名敵人，造成本次傷害 65% 的自然回聲傷害！'
    },
    book: {
      n: '精靈水晶(自然回聲)', p: 160000, gachaWeight: 0,
      d: '【高級・妖精 Lv.78・需前置：三重矢】普攻與單體弓技 40% 機率彈射攻擊場上另 1 名敵人（65% 傷害）！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 82,
    skId: 'sk_elf_mana_shield_armor', bookId: 'bk_elf_mana_shield_armor',
    skill: {
      n: '魔力護盾：盔甲', grade: '高級', type: 'passive', label: '被動',
      reqE: 82, reqSkill: 'sk_elf_mana_shield', upgrades: 'sk_elf_mana_shield',
      desc: '進化強化《魔力護盾》：常駐防禦 AC -5、傷害減免 DR +6，瀕危魔力代償吸收上限由 50% 提升至 65%，且觸發【魔力護盾】期間減傷由 -15% 昇華至 -22%！'
    },
    book: {
      n: '精靈水晶(魔力護盾：盔甲)', p: 180000, gachaWeight: 0,
      d: '【高級・妖精 Lv.82・需前置：魔力護盾】常駐 AC -5、DR +6，魔力代償上限升至 65% 且護盾減傷升至 -22%！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 78,
    skId: 'sk_elf_reverse', bookId: 'bk_elf_reverse',
    skill: {
      n: '逆轉', grade: '稀有', type: 'buff', label: '輔助',
      reqE: 78, mp: 25, dur: 300, reqSkill: 'sk_elf_purify',
      desc: '扭轉異常時流：持續期間自身承受的所有負面異常狀態持續時間減半，並額外獲得全異常抗性 +12%！'
    },
    book: {
      n: '精靈水晶(逆轉)', p: 240000, gachaWeight: 0,
      d: '【稀有・妖精 Lv.78・需前置：淨化精神】輔助增益：負面異常持續時間減半並常駐全異常抗性 +12%。'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 80,
    skId: 'sk_elf_spirit_guard', bookId: 'bk_elf_spirit_guard',
    skill: {
      n: '精靈守衛', grade: '稀有', type: 'passive', label: '被動',
      reqE: 80, reqSkill: 'sk_elf_eleres',
      desc: '自然精靈護體！受擊時有 30% 機率觸發【精靈守衛】減免本次傷害 20%；自身處於暈眩／冰凍／石化／麻痺／沉睡等異常期間，發動機率大幅提升至 70%！'
    },
    book: {
      n: '精靈水晶(精靈守衛)', p: 260000, gachaWeight: 0,
      d: '【稀有・妖精 Lv.80・需前置：屬性防禦】受擊 30%（被控異常期間 70%）觸發減傷 20% 精靈護體！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 84,
    skId: 'sk_elf_reverse_mist', bookId: 'bk_elf_reverse_mist',
    skill: {
      n: '逆轉：迷霧', grade: '英雄', type: 'passive', label: '被動',
      reqE: 84, reqSkill: 'sk_elf_reverse', upgrades: 'sk_elf_reverse',
      desc: '進化強化《逆轉》：無須重複施放即可常駐縮短負面異常時間 50%，並額外獲得常駐迴避 ER +10、承受魔法傷害 -10%（開啟逆轉期間全異常抗性再 +6%）！'
    },
    book: {
      n: '精靈水晶(逆轉：迷霧)', p: 560000, gachaWeight: 0,
      d: '【英雄・妖精 Lv.84・需前置：逆轉】常駐異常時間減半、ER +10 與承受魔傷 -10%！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 85,
    skId: 'sk_elf_precise_sayha', bookId: 'bk_elf_precise_sayha',
    skill: {
      n: '精準射擊：沙哈', grade: '英雄', type: 'passive', label: '被動',
      reqE: 85, reqSkill: 'sk_elf_precise_arrow', upgrades: 'sk_elf_preciseshot',
      desc: '風神沙哈加持！進化強化《精準射擊》系列：常駐遠距離傷害 +6、遠距離爆擊率 +8%、攻擊速度 +8%！'
    },
    book: {
      n: '精靈水晶(精準射擊：沙哈)', p: 600000, gachaWeight: 0,
      d: '【英雄・妖精 Lv.85・需前置：精準射擊：箭】風神沙哈強化：常駐遠傷 +6、遠爆率 +8%、攻速 +8%！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 83,
    skId: 'sk_elf_nature_eco', bookId: 'bk_elf_nature_eco',
    skill: {
      n: '自然生態', grade: '英雄', type: 'passive', label: '被動',
      reqE: 83, reqSkill: 'sk_elf_mr',
      desc: '精靈自然調和！常駐 HP 自然回復 +20、MP 自然回復 +20、治癒藥水恢復量 +12%，並提升火／水／風／地全屬性抗性 +15！'
    },
    book: {
      n: '精靈水晶(自然生態)', p: 540000, gachaWeight: 0,
      d: '【英雄・妖精 Lv.83・需前置：魔法防禦】續航強化：回血/回魔 +20、藥水恢復 +12%、四屬性抗性 +15！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 86,
    skId: 'sk_elf_magic_shield_free', bookId: 'bk_elf_magic_shield_free',
    skill: {
      n: '魔法之盾：自由', grade: '傳說', type: 'passive', label: '被動',
      reqE: 86, reqSkill: 'sk_elf_mr',
      desc: '自由之盾庇佑！常駐全異常抗性 +18%、承受全傷害 -8%，且每次成功抵抗或免疫敵人負面異常狀態時自動回復 3% 最大 HP（冷卻 2 秒）！'
    },
    book: {
      n: '精靈水晶(魔法之盾：自由)', p: 1850000, gachaWeight: 0,
      d: '【傳說・妖精 Lv.86・需前置：魔法防禦】常駐全異常抗性 +18%、減傷 -8%，抵抗異常時自動回血 3% HP！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 88,
    skId: 'sk_elf_soul_shackle', bookId: 'bk_elf_soul_shackle',
    skill: {
      n: '靈魂枷鎖', grade: '傳說', type: 'atk', label: '攻擊',
      reqE: 88, mp: 32, reqSkill: 'sk_elf_seal', lrAtk: 'elf_soul_shackle',
      desc: '召喚靈魂光鍊鎖定敵人（弓箭／近戰皆可施展）：造成 2.4× 貫穿打擊（無視 25% 硬皮），並施加 5 秒【靈魂枷鎖】（封魔靜默禁止施法、攻擊速度 -25%、承受全傷害 +14%）！'
    },
    book: {
      n: '精靈水晶(靈魂枷鎖)', p: 1950000, gachaWeight: 0,
      d: '【傳說・妖精 Lv.88・需前置：封印禁地】2.4× 精靈能量打擊並施加 5 秒封魔靜默、降攻速 -25% 與全傷易傷 +14%！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 89,
    skId: 'sk_elf_inferno_paagrio', bookId: 'bk_elf_inferno_paagrio',
    skill: {
      n: '煉獄：帕格立歐', grade: '傳說', type: 'passive', label: '被動',
      reqE: 89, reqSkill: 'sk_elf_inferno', upgrades: 'sk_elf_inferno',
      desc: '火神帕格立歐降臨！進化強化《煉獄》：【煉獄烈焰反擊】傷害最終倍率 ×1.35，且反擊烈焰瞬間擴散灼燒全場所有存活敵人！'
    },
    book: {
      n: '精靈水晶(煉獄：帕格立歐)', p: 2000000, gachaWeight: 0,
      d: '【傳說・妖精 Lv.89・需前置：煉獄】火神昇華《煉獄》：烈焰反擊傷害 ×1.35 並擴散轟擊全場敵人！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'elf', reqLv: 92,
    skId: 'sk_elf_vision_teleport', bookId: 'bk_elf_vision_teleport',
    skill: {
      n: '幻視傳送', grade: '唯一', type: 'passive', label: '唯一',
      reqE: 92, reqSkill: 'sk_elf_soul_shackle',
      desc: '妖精唯一終極秘技！常駐迴避 ER +15、移動速度 +20%（加快遇怪節奏）；遭受物理攻擊時有 25% 機率觸發【幻視折躍】，完全閃避該次傷害並瞬間反擊 2.2× 必爆穿透打擊（無視 35% 硬皮，冷卻 3 秒）！'
    },
    book: {
      n: '精靈水晶(幻視傳送)', p: 5200000, gachaWeight: 0,
      d: '【唯一・妖精 Lv.92・需前置：靈魂枷鎖】常駐 ER +15、移速 +20%，受擊 25% 完全閃避並反射 2.2× 必爆穿透反擊！'
    }
  });

  // ---------------- 🔮 法師 (Mage) 3 招 ----------------
  registerLineageRSkill({
    phase: 6, cls: 'mage', reqLv: 80,
    skId: 'sk_mage_greater_summon', bookId: 'bk_mage_greater_summon',
    skill: {
      n: '終極召喚術', grade: '稀有', type: 'passive', label: '被動',
      reqM: 80, reqSkill: 'sk_summon', upgrades: 'sk_summon',
      desc: '終局召喚奧義！解鎖 Lv.85 終極召喚魔獸【深淵黑豹王】（無須召喚控制戒指即可預設召喚），常駐魅力 CHA +4、魔攻 SP +5，並永久強化全召喚物（HP ×1.60、傷害 ×1.45、命中 +10、DR +12）！'
    },
    book: {
      n: '魔法書(終極召喚術)', p: 320000, gachaWeight: 0,
      d: '【稀有・法師 Lv.80・需前置：召喚術】解鎖終極魔獸【深淵黑豹王】，並常駐強化所有召喚物 HP ×1.6／傷害 ×1.45！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'mage', reqLv: 84,
    skId: 'sk_mage_holy_barrier_team', bookId: 'bk_mage_holy_barrier_team',
    skill: {
      n: '聖結界(團隊)', grade: '英雄', type: 'buff', label: '輔助',
      reqM: 84, mp: 60, dur: 32, reqSkill: 'sk_holy_barrier', teamAura: true,
      desc: '展開全體聖光結界光環：一次為自身與全體隊員賦予 32 秒《聖結界》（承受全傷害 -30%；若已習得《聖結界：神聖》，自身與隊友同步享有神聖庇護）！'
    },
    book: {
      n: '魔法書(聖結界(團隊))', p: 620000, gachaWeight: 0,
      d: '【英雄・法師 Lv.84・需前置：聖結界】團隊結界光環：一次為全隊施放 32 秒聖結界（可與聖結界：神聖聯動）！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'mage', reqLv: 88,
    skId: 'sk_mage_ethereal_master', bookId: 'bk_mage_ethereal_master',
    skill: {
      n: '空靈大師', grade: '神話', type: 'passive', label: '神話',
      reqM: 88, reqSkill: 'sk_mage_ethereal_circle', upgrades: 'sk_mage_ethereal_circle',
      desc: '進化強化《空靈之圈》：範圍無屬性魔法最終傷害 ×1.35、無視目標 20% 魔防 MR，且觸發的【空靈法盾】延長至 8 秒並強化為承受傷害 -18%、魔攻 SP +10！'
    },
    book: {
      n: '魔法書(空靈大師)', p: 1950000, gachaWeight: 0,
      d: '【神話・法師 Lv.88・需前置：空靈之圈】空靈之圈最終傷 ×1.35、破魔 20%，空靈法盾昇華為 8 秒減傷 -18%／SP +10！'
    }
  });

  // ---------------- 🗡️ 黑暗妖精 (Dark Elf) 8 招 ----------------
  registerLineageRSkill({
    phase: 6, cls: 'dark', reqLv: 78,
    skId: 'sk_dark_shadow_assault', bookId: 'bk_dark_shadow_assault',
    skill: {
      n: '影之侵襲', grade: '高級', type: 'passive', label: '被動',
      reqD: 78, reqSkill: 'sk_dark_fang',
      desc: '暗影連擊本能！近戰一般攻擊命中時有 22% 機率觸發【影之侵襲】，立即追加一道 1.35× 暗影突襲斬擊（穿透 20% 硬皮）！'
    },
    book: {
      n: '黑暗精靈水晶(影之侵襲)', p: 160000, gachaWeight: 0,
      d: '【高級・黑暗妖精 Lv.78・需前置：暗影之牙】近戰普攻 22% 追加 1.35× 破皮暗影突襲！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'dark', reqLv: 80,
    skId: 'sk_dark_walkhaste_max', bookId: 'bk_dark_walkhaste_max',
    skill: {
      n: '行走加速：最大值', grade: '稀有', type: 'passive', label: '被動',
      reqD: 80, reqSkill: 'sk_dark_walkhaste', upgrades: 'sk_dark_walkhaste',
      desc: '進化強化《行走加速》：開啟行走加速時移動速度由 +15% 提升至 +25%（大幅加快遇怪），並常駐獲得攻擊速度 +12%、迴避 ER +8！'
    },
    book: {
      n: '黑暗精靈水晶(行走加速：最大值)', p: 260000, gachaWeight: 0,
      d: '【稀有・黑暗妖精 Lv.80・需前置：行走加速】行走加速移速升至 +25%，並常駐攻速 +12%、ER +8！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'dark', reqLv: 83,
    skId: 'sk_dark_stealth_assassin', bookId: 'bk_dark_stealth_assassin',
    skill: {
      n: '暗隱術：刺客', grade: '英雄', type: 'passive', label: '被動',
      reqD: 83, reqSkill: 'sk_dark_stealth', upgrades: 'sk_dark_stealth',
      desc: '進化強化《暗隱術》：必閃層數提升至 2 層、冷卻由 5 秒縮短至 3 秒，且每次暗影閃避後下 1 次攻擊必定爆擊並額外增傷 ×1.45！'
    },
    book: {
      n: '黑暗精靈水晶(暗隱術：刺客)', p: 560000, gachaWeight: 0,
      d: '【英雄・黑暗妖精 Lv.83・需前置：暗隱術】暗隱改為 2 層必閃、3 秒短 CD，每次閃避後下擊必爆 ×1.45！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'dark', reqLv: 84,
    skId: 'sk_dark_eclipse', bookId: 'bk_dark_eclipse',
    skill: {
      n: '日蝕', grade: '英雄', type: 'atk', label: '攻擊', target: 'all',
      reqD: 84, mp: 28, reqSkill: 'sk_dark_dodge', lrAtk: 'dark_eclipse',
      desc: '展開暗影日蝕領域！對全場所有存活敵人發動 2.0× 暗影橫斬（無視 25% 硬皮），並施加 6 秒【日蝕致盲】（全場敵人命中 -8、承受物理傷害 +12%）！'
    },
    book: {
      n: '黑暗精靈水晶(日蝕)', p: 600000, gachaWeight: 0,
      d: '【英雄・黑暗妖精 Lv.84・需前置：暗影閃避】全體 2.0× 破皮暗影斬擊，並附加 6 秒致盲降命中 -8 與物傷易傷 +12%！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'dark', reqLv: 85,
    skId: 'sk_dark_stealth_rush', bookId: 'bk_dark_stealth_rush',
    skill: {
      n: '暗隱術：突擊', grade: '英雄', type: 'passive', label: '被動',
      reqD: 85, reqSkill: 'sk_dark_stealth', upgrades: 'sk_dark_stealth',
      desc: '進化強化《暗隱術》：常駐攻擊速度 +12%、近距離命中 +8；每次觸發暗影閃避後獲得 5 秒【暗影突擊】（攻擊速度再 +18%、近距離傷害 +10）！'
    },
    book: {
      n: '黑暗精靈水晶(暗隱術：突擊)', p: 620000, gachaWeight: 0,
      d: '【英雄・黑暗妖精 Lv.85・需前置：暗隱術】常駐攻速 +12%、近命 +8，暗影閃避後 5 秒再加攻速 +18%、近傷 +10！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'dark', reqLv: 87,
    skId: 'sk_dark_banish', bookId: 'bk_dark_banish',
    skill: {
      n: '放逐', grade: '傳說', type: 'passive', label: '被動',
      reqD: 87, reqSkill: 'sk_dark_lucifer',
      desc: '瀕危暗影保命秘技！HP 跌破 30% 時自動進入 4 秒【暗影放逐】（承受全傷害 -45%、迴避 ER +40），並瞬間回復 15% 最大 HP（冷卻 30 秒）！'
    },
    book: {
      n: '黑暗精靈水晶(放逐)', p: 1850000, gachaWeight: 0,
      d: '【傳說・黑暗妖精 Lv.87・需前置：路西法】HP < 30% 自動觸發 4 秒暗影放逐（減傷 -45%、ER +40）並瞬回 15% HP！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'dark', reqLv: 88,
    skId: 'sk_dark_armorbreak_abyss', bookId: 'bk_dark_armorbreak_abyss',
    skill: {
      n: '破壞盔甲：深淵', grade: '傳說', type: 'passive', label: '被動',
      reqD: 88, reqSkill: 'sk_dark_armorbreak_destiny', upgrades: 'sk_dark_armorbreak',
      desc: '終極昇華《破壞盔甲》：常駐近戰無視硬皮由 +15% 提升至 +25%；施放《破壞盔甲》時異常命中大幅提升，【深淵破甲】持續延長至 12 秒且目標承受物理傷害由 +18% 躍升至 +26%！'
    },
    book: {
      n: '黑暗精靈水晶(破壞盔甲：深淵)', p: 1950000, gachaWeight: 0,
      d: '【傳說・黑暗妖精 Lv.88・需前置：破壞盔甲：命運】破硬皮升至 +25%，破壞盔甲易傷躍升至 +26%（持續 12 秒）並大幅提升頭目命中！'
    }
  });

  registerLineageRSkill({
    phase: 6, cls: 'dark', reqLv: 92,
    skId: 'sk_dark_shadow_step_chaser', bookId: 'bk_dark_shadow_step_chaser',
    skill: {
      n: '暗影之足：追擊者', grade: '唯一', type: 'atk', label: '唯一',
      reqD: 92, mp: 30, reqSkill: 'sk_dark_avenger', lrAtk: 'dark_chaser',
      desc: '黑暗妖精唯一終極秘技！主動施放 2.6× 必定爆擊瞬影斬（無視 35% 硬皮）並附加 5 秒【追擊印記】（目標攻速 -30%、受物傷 +15%）；且近戰首擊命中滿血敵人時自動觸發 1.4×【瞬影追擊】！'
    },
    book: {
      n: '黑暗精靈水晶(暗影之足：追擊者)', p: 5200000, gachaWeight: 0,
      d: '【唯一・黑暗妖精 Lv.92・需前置：復仇】2.6× 必爆破皮瞬影斬＋5 秒降速 -30%／易傷 +15%，滿血首擊再自動追斬 1.4×！'
    }
  });
})();

// =========================================================================
// 二g、Phase 7：龍騎士（8 招）＋ 幻術士（6 招含 4 立方進化合併）＋ 戰士（5 招）高階收尾（19 招）
//      （至此全 9 職天堂R「高級～唯一」高階完全體 107 招全數補完！）
// =========================================================================
(function registerPhase7DragonIlluWarriorSkills() {
  // ---------------- 🐉 龍騎士 (Dragon Knight) 8 招 ----------------
  registerLineageRSkill({
    phase: 7, cls: 'dragon', reqLv: 82,
    skId: 'sk_dragon_destroy_ruin', bookId: 'bk_dragon_destroy_ruin',
    skill: {
      n: '撕裂護甲：毀滅', grade: '高級', type: 'passive', label: '被動',
      reqDk: 82, reqSkill: 'sk_dragon_destroy', upgrades: 'sk_dragon_destroy',
      desc: '進化強化《撕裂護甲》：破甲物傷易傷由 +16% 躍升至 +24%、降敵命中由 -5 升至 -9，並強化《恐懼無助》《驚悚死神》使中招目標額外命中 -3、承受全傷害 +8%！'
    },
    book: {
      n: '龍騎士書板(撕裂護甲：毀滅)', p: 175000, gachaWeight: 0,
      d: '【高級・龍騎士 Lv.82・需前置：撕裂護甲】破甲易傷升至 +24%／降命 -9，並強化恐懼無助與驚悚死神全傷 +8%！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'dragon', reqLv: 80,
    skId: 'sk_dragon_solid_beast', bookId: 'bk_dragon_solid_beast',
    skill: {
      n: '堅固記事：獸性', grade: '高級', type: 'passive', label: '被動',
      reqDk: 80, reqSkill: 'sk_dragon_solid_carriage', upgrades: 'sk_dragon_solid_carriage',
      desc: '進化強化《堅固記事》：常駐防禦 AC 額外 -3（合計 AC -8）、最大 HP +8%、全異常抗性 +8%！'
    },
    book: {
      n: '龍騎士書板(堅固記事：獸性)', p: 165000, gachaWeight: 0,
      d: '【高級・龍騎士 Lv.80・需前置：堅固記事】常駐 AC 額外 -3、最大 HP +8%、全異常抗性 +8%！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'dragon', reqLv: 83,
    skId: 'sk_dragon_solid_wild', bookId: 'bk_dragon_solid_wild',
    skill: {
      n: '堅固記事：野性', grade: '稀有', type: 'passive', label: '被動',
      reqDk: 83, reqSkill: 'sk_dragon_solid_carriage', upgrades: 'sk_dragon_solid_carriage',
      desc: '進化強化《堅固記事》：常駐迴避 ER 額外 +5（合計 ER +20）、傷害減免 DR 額外 +6（合計 DR +12），且承受遠距與物理傷害再 -8%！'
    },
    book: {
      n: '龍騎士書板(堅固記事：野性)', p: 280000, gachaWeight: 0,
      d: '【稀有・龍騎士 Lv.83・需前置：堅固記事】常駐 ER 額外 +5、DR 額外 +6，並再減免 8% 物理與遠距傷害！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'dragon', reqLv: 80,
    skId: 'sk_dragon_roar', bookId: 'bk_dragon_roar',
    skill: {
      n: '咆嘯', grade: '稀有', type: 'passive', label: '被動',
      reqDk: 80, reqSkill: 'sk_dragon_armor',
      desc: '龍族戰意咆嘯！鎖鏈劍弱點曝光觸發機率額外 +10%，常駐近距離傷害 +6，並使《屠宰者》龍血回流吸血再 +2%！'
    },
    book: {
      n: '龍騎士書板(咆嘯)', p: 260000, gachaWeight: 0,
      d: '【稀有・龍騎士 Lv.80・需前置：龍之護鎧】弱點曝光觸發率 +10%、常駐近傷 +6、屠宰者吸血再 +2%！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'dragon', reqLv: 84,
    skId: 'sk_dragon_slaughter_power', bookId: 'bk_dragon_slaughter_power',
    skill: {
      n: '屠宰者：力量', grade: '英雄', type: 'passive', label: '被動',
      reqDk: 84, reqSkill: 'sk_dragon_slaughter', upgrades: 'sk_dragon_slaughter',
      desc: '進化強化《屠宰者》：《屠宰者》每段最終傷害額外 +20%，且最終斬擊有 30% 機率強制暈眩目標 2.5 秒！'
    },
    book: {
      n: '龍騎士書板(屠宰者：力量)', p: 580000, gachaWeight: 0,
      d: '【英雄・龍騎士 Lv.84・需前置：屠宰者】屠宰者傷害倍率再 +20%，最終斬擊 30% 機率強制暈眩目標 2.5 秒！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'dragon', reqLv: 85,
    skId: 'sk_dragon_chain_reaction', bookId: 'bk_dragon_chain_reaction',
    skill: {
      n: '鏈式反應', grade: '英雄', type: 'atk', label: '攻擊',
      reqDk: 85, mp: 28, hpCost: 16, reqSkill: 'sk_dragon_destroy', lrAtk: 'dragon_chain_reaction',
      desc: '鎖鏈連鎖引爆！對目標造成 2.0× 鎖鏈突刺（無視 30% 硬皮）；若目標處於暈眩／恐懼／驚悚／撕裂護甲／破甲等異常狀態，延長其暈眩控場 1 秒並引爆 2.4× 無視 100% 硬皮的毀滅傷害！'
    },
    book: {
      n: '龍騎士書板(鏈式反應)', p: 600000, gachaWeight: 0,
      d: '【英雄・龍騎士 Lv.85・需前置：撕裂護甲】2.0× 破皮鎖鏈突刺；對異常狀態目標延長暈眩 1 秒並引爆 2.4× 無視硬皮傷害！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'dragon', reqLv: 88,
    skId: 'sk_dragon_slaughter_abyss', bookId: 'bk_dragon_slaughter_abyss',
    skill: {
      n: '屠宰者：深淵巨獸', grade: '傳說', type: 'passive', label: '被動',
      reqDk: 88, reqSkill: 'sk_dragon_slaughter_brave', upgrades: 'sk_dragon_slaughter',
      desc: '終極昇華《屠宰者：勇猛》！每次施放《屠宰者》疊加【深淵巨獸】1→2 層，達第 2 層時自動引爆 1.8×【深淵巨獸追斬】（無視 35% 硬皮）並立即吸取追斬傷害 20% 回復自身 HP！'
    },
    book: {
      n: '龍騎士書板(屠宰者：深淵巨獸)', p: 1950000, gachaWeight: 0,
      d: '【傳說・龍騎士 Lv.88・需前置：屠宰者：勇猛】施放屠宰者疊 2 層自動引爆 1.8× 深淵巨獸破皮追斬並吸血 20%！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'dragon', reqLv: 92,
    skId: 'sk_dragon_behemoth', bookId: 'bk_dragon_behemoth',
    skill: {
      n: '貝希摩斯', grade: '唯一', type: 'atk', label: '唯一', target: 'all',
      reqDk: 92, mp: 40, hpCost: 24, reqSkill: 'sk_dragon_halpas', lrAtk: 'dragon_behemoth',
      desc: '龍騎士唯一終極秘技！召喚鎖鏈巨獸重劈全場所有存活敵人（2.6× 物理傷害、無視 35% 硬皮），立即吸取總傷害 35% 回復自身 HP，並施加 5 秒【巨獸壓制】（全場攻速 -30%、承受全傷害 +15%）！'
    },
    book: {
      n: '龍騎士書板(貝希摩斯)', p: 5200000, gachaWeight: 0,
      d: '【唯一・龍騎士 Lv.92・需前置：哈爾巴斯】全場 2.6× 破皮巨獸重劈、立即吸血 35%，並施加 5 秒降速 -30% 與全傷 +15%！'
    }
  });

  // ---------------- 🌀 幻術士 (Illusionist) 6 招（含 4 立方進化合併） ----------------
  registerLineageRSkill({
    phase: 7, cls: 'illusion', reqLv: 80,
    skId: 'sk_illu_phantom_veil', bookId: 'bk_illu_phantom_veil',
    skill: {
      n: '幻影之紗', grade: '稀有', type: 'buff', label: '輔助',
      reqI: 80, mp: 32, dur: 8, buffCdTicks: 220, reqSkill: 'sk_illu_mirror', teamAura: true, usableWhenStunned: true,
      desc: '展開幻影守護帷幕（自身處於暈眩／冰凍／石化／麻痺等異常期間仍可自動發動，冷卻 22 秒）：自身與全體隊員 8 秒內迴避 ER +25、承受魔法傷害 -20%！'
    },
    book: {
      n: '記憶水晶(幻影之紗)', p: 280000, gachaWeight: 0,
      d: '【稀有・幻術師 Lv.80・需前置：鏡像】被控期間仍可施放！全隊 8 秒迴避 ER +25、承受魔法傷害 -20%（冷卻 22 秒）！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'illusion', reqLv: 81,
    skId: 'sk_illu_ensnare', bookId: 'bk_illu_ensnare',
    skill: {
      n: '圈套誘捕', grade: '英雄', type: 'atk', label: '攻擊',
      reqI: 81, mp: 28, reqSkill: 'sk_illu_skullbreak', lrAtk: 'illu_ensnare',
      desc: '召喚異界能量一擊！以奇古獸與魔攻發動 2.2× 異界魔擊（裝備奇古獸必中、無視 20% 魔防 MR），40% 機率附加 5 秒【異界誘捕】（目標攻速 -25%、承受魔法傷害 +12%）！'
    },
    book: {
      n: '記憶水晶(圈套誘捕)', p: 540000, gachaWeight: 0,
      d: '【英雄・幻術師 Lv.81・需前置：骷髏毀壞】2.2× 異界魔擊（奇古獸必中、破魔 20%），40% 施加 5 秒降速 -25%／魔易傷 +12%！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'illusion', reqLv: 83,
    skId: 'sk_illu_ensnare_red', bookId: 'bk_illu_ensnare_red',
    skill: {
      n: '圈套誘捕：紅色警戒', grade: '稀有', type: 'passive', label: '被動',
      reqI: 83, reqSkill: 'sk_illu_ensnare', upgrades: 'sk_illu_ensnare',
      desc: '進化強化《圈套誘捕》：異界魔擊倍率由 2.2× 提升至 2.6×，【異界誘捕】目標攻速懲罰升至 -35%，且目標承受魔法傷害由 +12% 躍升至 +18%！'
    },
    book: {
      n: '記憶水晶(圈套誘捕：紅色警戒)', p: 320000, gachaWeight: 0,
      d: '【稀有・幻術師 Lv.83・需前置：圈套誘捕】圈套誘捕倍率升至 2.6×、降攻速 -35%、目標受魔傷躍升至 +18%！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'illusion', reqLv: 84,
    skId: 'sk_illu_soul_destroy', bookId: 'bk_illu_soul_destroy',
    skill: {
      n: '靈魂毀滅', grade: '英雄', type: 'passive', label: '被動',
      reqI: 84, reqSkill: 'sk_illu_ensnare_cast',
      desc: '精神毀滅強化！所有傷害魔法與奇古獸攻擊最終傷害 +14%、無視目標 15% 魔防 MR，且每次魔法／奇古獸爆擊立即回復 2% 最大 MP！'
    },
    book: {
      n: '記憶水晶(靈魂毀滅)', p: 600000, gachaWeight: 0,
      d: '【英雄・幻術師 Lv.84・需前置：精通施法】法術與奇古獸最終傷害 +14%、破魔 15%，每次爆擊回復 2% 最大 MP！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'illusion', reqLv: 88,
    skId: 'sk_illu_horizon', bookId: 'bk_illu_horizon',
    skill: {
      n: '幻覺：天際線', grade: '傳說', type: 'passive', label: '被動',
      reqI: 88, reqSkill: 'sk_illu_avatar', upgrades: 'sk_illu_avatar',
      desc: '傳說級終極幻覺與四立方昇華！常駐 SP +8、魔命 +10、魔爆 +8%、全異常抗性 +12%，使《幻覺：歐吉／巫妖／鑽石高崙／化身》增益額外 +25%；且讓既有四座立方（燃燒／地裂／衝擊／和諧）同步附加全隊光環（歐吉近傷命+4／高崙AC-8／巫妖SP+3／化身全傷+8）！'
    },
    book: {
      n: '記憶水晶(幻覺：天際線)', p: 1950000, gachaWeight: 0,
      d: '【傳說・幻術師 Lv.88・需前置：幻覺：化身】常駐 SP+8／魔命+10／魔爆+8%／抗性+12%，幻覺增益 +25% 並昇華四座立方為全隊光環！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'illusion', reqLv: 92,
    skId: 'sk_illu_osiris', bookId: 'bk_illu_osiris',
    skill: {
      n: '歐西里斯', grade: '唯一', type: 'atk', label: '唯一', target: 'all',
      reqI: 92, mp: 48, reqSkill: 'sk_illu_potential', lrAtk: 'illu_osiris',
      desc: '幻術士唯一終極秘技！召喚歐西里斯冥界制裁轟擊主目標並擴散至最多 3 名敵人（2.8× 幻術魔傷、無視 30% 魔防 MR），40% 機率強制封鎖行動（暈眩 3 秒）並附加 6 秒【冥界審判】（承受全傷害 +18%）！'
    },
    book: {
      n: '記憶水晶(歐西里斯)', p: 5200000, gachaWeight: 0,
      d: '【唯一・幻術師 Lv.92・需前置：潛能】冥界制裁擴散 3 名敵人（2.8× 魔傷、破魔 30%），40% 暈眩 3 秒＋6 秒全傷 +18%！'
    }
  });

  // ---------------- 🪓 戰士 (Warrior) 5 招 ----------------
  registerLineageRSkill({
    phase: 7, cls: 'warrior', reqLv: 80,
    skId: 'sk_warrior_dualaxe_fury', bookId: 'bk_warrior_dualaxe_fury',
    skill: {
      n: '迅猛雙斧：狂暴', grade: '稀有', type: 'passive', label: '被動', cat: 'blood',
      reqW: 80, reqSkill: 'sk_warrior_dualaxe', upgrades: 'sk_warrior_dualaxe',
      desc: '進化強化《迅猛雙斧》！裝備單手／雙手鈍器（斧類）時攻擊速度 +15%，且雙斧副手連擊最終傷害係數額外 +25%！'
    },
    book: {
      n: '戰士的印記(迅猛雙斧：狂暴)', p: 280000, gachaWeight: 0,
      d: '【稀有・戰士 Lv.80・需前置：迅猛雙斧】裝備斧類武器攻速 +15%，雙斧副手連擊傷害額外 +25%！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'warrior', reqLv: 81,
    skId: 'sk_warrior_brutal', bookId: 'bk_warrior_brutal',
    skill: {
      n: '殘暴', grade: '稀有', type: 'buff', label: '輔助', cat: 'rage',
      reqW: 81, mp: 26, dur: 16, buffCdTicks: 240, reqSkill: 'sk_warrior_endurance',
      desc: '激發狂戰士殘暴本能（冷卻 24 秒）：16 秒內全異常抗性 +20%、近距離傷害 +20、承受全傷害 -8%！'
    },
    book: {
      n: '戰士的印記(殘暴)', p: 300000, gachaWeight: 0,
      d: '【稀有・戰士 Lv.81・需前置：體能強化】主動狂戰增益（16 秒／冷卻 24 秒）：全異常抗性 +20%、近傷 +20、減傷 -8%！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'warrior', reqLv: 85,
    skId: 'sk_warrior_brutal_warrior', bookId: 'bk_warrior_brutal_warrior',
    skill: {
      n: '殘暴：勇士', grade: '英雄', type: 'passive', label: '被動', cat: 'rage',
      reqW: 85, reqSkill: 'sk_warrior_brutal', upgrades: 'sk_warrior_brutal',
      desc: '進化強化《殘暴》：《殘暴》持續延長至 20 秒，期間強化為近距離傷害 +28、傷害減免 DR +15、全異常抗性 +25%，並額外提升暈眩與控場異常命中 +4！'
    },
    book: {
      n: '戰士的印記(殘暴：勇士)', p: 620000, gachaWeight: 0,
      d: '【英雄・戰士 Lv.85・需前置：殘暴】殘暴延至 20 秒並昇華為近傷 +28、DR +15、全異常抗性 +25% 與控場命中 +4！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'warrior', reqLv: 88,
    skId: 'sk_warrior_titan_colossus', bookId: 'bk_warrior_titan_colossus',
    skill: {
      n: '泰坦：巨像', grade: '傳說', type: 'passive', label: '被動', cat: 'endure',
      reqW: 88, reqSkill: 'sk_warrior_titan_beast', upgrades: 'sk_warrior_titan_rock',
      desc: '傳說級泰坦巨像降臨！常駐最大 HP +15%、傷害減免 DR +12、承受全傷害 -8%，泰坦反擊傷害再 ×1.30，且每次泰坦反擊立即回復 2% 最大 HP！'
    },
    book: {
      n: '戰士的印記(泰坦：巨像)', p: 1950000, gachaWeight: 0,
      d: '【傳說・戰士 Lv.88・需前置：泰坦：野獸】常駐最大 HP +15%、DR +12、減傷 -8%，泰坦反傷再 ×1.30 並反擊回血 2% HP！'
    }
  });

  registerLineageRSkill({
    phase: 7, cls: 'warrior', reqLv: 92,
    skId: 'sk_warrior_deception', bookId: 'bk_warrior_deception',
    skill: {
      n: '詭譎', grade: '唯一', type: 'buff', label: '唯一', cat: 'rage',
      reqW: 92, mp: 38, dur: 6, buffCdTicks: 200, reqSkill: 'sk_warrior_demolition',
      desc: '戰士唯一終極戰吼（冷卻 20 秒）！怒吼震懾全場所有敵人：強制拉滿全場仇恨保護隊友並附加 3 秒封魔靜默壓制，同時展開 6 秒【詭譎狂怒】（承受全傷害 -25%、泰坦與本能反擊傷害 ×1.50）！'
    },
    book: {
      n: '戰士的印記(詭譎)', p: 5200000, gachaWeight: 0,
      d: '【唯一・戰士 Lv.92・需前置：崩壞】全場強制嘲諷拉仇恨＋3 秒封魔壓制，展開 6 秒減傷 -25% 與泰坦／反擊傷害 ×1.50！'
    }
  });
})();

// =========================================================================
// 二-F、Phase 8（第二優先上篇）：王族(2)／騎士(4)／黑妖(3)／龍騎(2)／幻術(1)／戰士(1) 共 13 招
// =========================================================================
(function registerPhase8GeneralMeleeSkills() {
  if (typeof DB === 'undefined' || !DB.skills || !DB.items) return;

  // --- 王族 (2)：王者霸氣、進階呼喚盟友 ---
  registerLineageRSkill({
    phase: 8, cls: 'royal', reqLv: 55,
    skId: 'sk_royal_majestic_aura', bookId: 'bk_royal_majestic_aura',
    skill: {
      n: '王者霸氣', grade: '一般', type: 'passive', label: '被動', cat: 'royal',
      reqRoy: 55,
      desc: '激發與生俱來的君主威壓！常駐魔防 MR +8、力量 +1、敏捷 +1、智力 +1，全面穩固攻防底蘊！'
    },
    book: {
      n: '魔法書(王者霸氣)', p: 95000, gachaWeight: 0,
      d: '【一般・王族 Lv.55】常駐魔防 MR +8、STR +1、DEX +1、INT +1！'
    }
  });

  registerLineageRSkill({
    phase: 8, cls: 'royal', reqLv: 68,
    skId: 'sk_royal_callally_adv', bookId: 'bk_royal_callally_adv',
    skill: {
      n: '進階呼喚盟友', grade: '英雄', type: 'atk', label: '攻擊', cat: 'royal',
      reqRoy: 68, mp: 45, dmgType: 'physical', reqSkill: 'sk_royal_callally', lrAtk: 'royal_callally_adv',
      desc: '進階號召全場盟友協同出擊！所有上場傭兵立即以 1.5 倍傷害對目標發動必中齊射（單人作戰時改由王族親手揮出 1.6 倍必中斬擊），並使全隊 5 秒內所有傷害 +12%！'
    },
    book: {
      n: '魔法書(進階呼喚盟友)', p: 540000, gachaWeight: 0,
      d: '【英雄・王族 Lv.68・需前置：呼喚盟友】全體傭兵立即發動 1.5 倍必中齊射（單人時王族 1.6 倍斬擊），並附加 5 秒全隊全傷害 +12%！'
    }
  });

  // --- 騎士 (4)：增幅防禦：精通、狂暴之力、卓越劍術、絕禦之刃：禁錮 ---
  registerLineageRSkill({
    phase: 8, cls: 'knight', reqLv: 65,
    skId: 'sk_knight_reduction_master', bookId: 'bk_knight_reduction_master',
    skill: {
      n: '增幅防禦：精通', grade: '英雄', type: 'passive', label: '被動',
      reqK: 65, reqSkill: 'sk_reduction_armor', upgrades: 'sk_reduction_armor',
      desc: '進化強化《增幅防禦》！常駐額外傷害減免 DR +6、HP 自然回復 +15，讓重裝防線屹立不搖！'
    },
    book: {
      n: '技術書(增幅防禦：精通)', p: 520000, gachaWeight: 0,
      d: '【英雄・騎士 Lv.65・需前置：增幅防禦】常駐額外 DR +6、HP 自然回復 +15！'
    }
  });

  registerLineageRSkill({
    phase: 8, cls: 'knight', reqLv: 68,
    skId: 'sk_knight_berserk_power', bookId: 'bk_knight_berserk_power',
    skill: {
      n: '狂暴之力', grade: '一般', type: 'passive', label: '被動',
      reqK: 68, reqSkill: 'sk_shock_stun',
      desc: '喚醒騎士體內的狂暴戰血！依等級常駐提升近距離命中 +1~+7、近距離傷害 +2~+8，並額外提升暈眩與異常控制命中 +2！'
    },
    book: {
      n: '技術書(狂暴之力)', p: 135000, gachaWeight: 0,
      d: '【一般・騎士 Lv.68・需前置：衝擊之暈】依等級常駐近距命中 +1~+7、近距傷害 +2~+8，並提升異常控制命中 +2！'
    }
  });

  registerLineageRSkill({
    phase: 8, cls: 'knight', reqLv: 70,
    skId: 'sk_knight_master_sword', bookId: 'bk_knight_master_sword',
    skill: {
      n: '卓越劍術', grade: '一般', type: 'passive', label: '被動',
      reqK: 70, reqSkill: 'sk_solid_shield',
      desc: '千錘百鍊的雙手巨劍秘技！裝備雙手劍時，物理攻擊無視目標 15% 硬皮防禦，並依等級常駐提升近距離傷害 +2~+8！'
    },
    book: {
      n: '技術書(卓越劍術)', p: 145000, gachaWeight: 0,
      d: '【一般・騎士 Lv.70・需前置：堅固防護】裝備雙手劍時無視 15% 硬皮，並依等級常駐近距傷害 +2~+8！'
    }
  });

  registerLineageRSkill({
    phase: 8, cls: 'knight', reqLv: 82,
    skId: 'sk_knight_abs_blade_bind', bookId: 'bk_knight_abs_blade_bind',
    skill: {
      n: '絕禦之刃：禁錮', grade: '英雄', type: 'passive', label: '被動',
      reqK: 82, reqSkill: 'sk_knight_abs_blade', upgrades: 'sk_knight_abs_blade',
      desc: '進化強化《絕禦之刃》！【絕禦破盾】削減硬皮層數提升為 5 層、目標承受物理傷害提高至 +18%，並附加 4 秒【禁錮枷鎖】（目標攻速 -20%）！'
    },
    book: {
      n: '技術書(絕禦之刃：禁錮)', p: 620000, gachaWeight: 0,
      d: '【英雄・騎士 Lv.82・需前置：絕禦之刃】破盾削硬皮 3→5 層、物傷易傷 +12%→+18%，並附加 4 秒目標攻速 -20%！'
    }
  });

  // --- 黑暗妖精 (3)：熾烈鬥志、路西法：命運、暗影之足 ---
  registerLineageRSkill({
    phase: 8, cls: 'dark', reqLv: 65,
    skId: 'sk_dark_burning_zeal', bookId: 'bk_dark_burning_zeal',
    skill: {
      n: '熾烈鬥志', grade: '一般', type: 'buff', label: '增益',
      reqD: 65, mp: 25, dur: 300, reqSkill: 'sk_dark_burn',
      msg: '熾烈的戰意化作雙刃殘影！',
      desc: '持續 300 秒的近戰連斬強化！開啟期間近戰普攻命中時，有 28% 機率立即追加 1 次 70% 傷害的熾烈連斬！'
    },
    book: {
      n: '黑暗精靈水晶(熾烈鬥志)', p: 130000, gachaWeight: 0,
      d: '【一般・黑妖 Lv.65・需前置：燃燒鬥志】持續 300 秒，近戰普攻 28% 機率追加 1 次 70% 傷害的連斬！'
    }
  });

  registerLineageRSkill({
    phase: 8, cls: 'dark', reqLv: 88,
    skId: 'sk_dark_lucifer_destiny', bookId: 'bk_dark_lucifer_destiny',
    skill: {
      n: '路西法：命運', grade: '英雄', type: 'passive', label: '被動',
      reqD: 88, reqSkill: 'sk_dark_lucifer', upgrades: 'sk_dark_lucifer',
      desc: '進化強化傳說技能《路西法》！常駐額外獲得傷害減免 DR +6（總計 +18）、遠距離迴避 ER +6（總計 +18），【暗影再生】觸發率提升至 35% 且回復量強化為 5% 最大 HP！'
    },
    book: {
      n: '黑暗精靈水晶(路西法：命運)', p: 760000, gachaWeight: 0,
      d: '【英雄・黑妖 Lv.88・需前置：路西法】常駐額外 DR +6、ER +6，【暗影再生】觸發率 25%→35%、回復量 3%→5% HP！'
    }
  });

  registerLineageRSkill({
    phase: 8, cls: 'dark', reqLv: 68,
    skId: 'sk_dark_shadow_step', bookId: 'bk_dark_shadow_step',
    skill: {
      n: '暗影之足', grade: '稀有', type: 'atk', label: '攻擊',
      reqD: 68, mp: 22, dmgType: 'physical', reqSkill: 'sk_dark_dodge', lrAtk: 'dark_shadow_step',
      desc: '化影瞬步突襲目標！造成 1.8 倍無視 20% 硬皮的銳利斬擊，並有 35% 機率附加 4 秒【暗影緩速】（目標攻速 -25%）！'
    },
    book: {
      n: '黑暗精靈水晶(暗影之足)', p: 280000, gachaWeight: 0,
      d: '【稀有・黑妖 Lv.68・需前置：暗影閃避】瞬步 1.8 倍無視 20% 硬皮斬擊，35% 機率附加 4 秒目標攻速 -25%！'
    }
  });

  // --- 龍騎士 (2)：覺醒：林德拜爾、橫衝直撞 ---
  registerLineageRSkill({
    phase: 8, cls: 'dragon', reqLv: 60,
    skId: 'sk_dragon_awaken_lindvior', bookId: 'bk_dragon_awaken_lindvior',
    skill: {
      n: '覺醒：林德拜爾', grade: '一般', type: 'buff', label: '增益',
      reqDk: 60, mp: 40, hpCost: 25, dur: 600, noRefresh: true, awaken: true,
      d: { resWind: 20 },
      msg: '風龍林德拜爾的疾風之力灌注全身！',
      desc: '持續 600 秒的風龍覺醒（享有龍騎覺醒共通攻速／近傷／命中加成；非覺醒精通時與其餘三龍覺醒互斥）！常駐風屬性抗性 +20、遠距離迴避 ER +8~+15（依等級成長）、攻擊速度 +10%、移動速度 +15%！'
    },
    book: {
      n: '龍騎士書板(覺醒：林德拜爾)', p: 135000, gachaWeight: 0,
      d: '【一般・龍騎士 Lv.60】600 秒風龍覺醒：風抗 +20、ER +8~+15、攻速 +10%、移速 +15%（享覺醒精通四龍疊加）！'
    }
  });

  registerLineageRSkill({
    phase: 8, cls: 'dragon', reqLv: 65,
    skId: 'sk_dragon_rampage', bookId: 'bk_dragon_rampage',
    skill: {
      n: '橫衝直撞', grade: '一般', type: 'atk', label: '攻擊',
      reqDk: 65, mp: 22, hpCost: 15, dmgType: 'physical', reqSkill: 'sk_dragon_guardbreak', lrAtk: 'dragon_rampage',
      desc: '龍騎狂猛衝鋒突進！以 2.0 倍無視 20% 硬皮的猛烈衝擊撞飛主目標與鄰近最多 2 名敵人（最多命中 3 名），並有 25% 機率使目標暈眩 2 秒！'
    },
    book: {
      n: '龍騎士書板(橫衝直撞)', p: 140000, gachaWeight: 0,
      d: '【一般・龍騎士 Lv.65・需前置：護衛毀滅】2.0 倍無視 20% 硬皮衝撞最多 3 名敵人，並 25% 機率暈眩 2 秒！'
    }
  });

  // --- 幻術師 (1)：降低負重 ---
  registerLineageRSkill({
    phase: 8, cls: 'illusion', reqLv: 45,
    skId: 'sk_illu_reduce_weight', bookId: 'bk_illu_reduce_weight',
    skill: {
      n: '降低負重', grade: '一般', type: 'buff', label: '增益',
      reqI: 45, mp: 18, dur: 1200,
      msg: '幻術輕盈之力減輕了你全身的重量。',
      desc: '持續 1200 秒的長效幻術輔助！直接提升自身負重上限 +80，大幅提升重裝配裝與長時間掛機的續航空間！'
    },
    book: {
      n: '記憶水晶(降低負重)', p: 78000, gachaWeight: 0,
      d: '【一般・幻術師 Lv.45】持續 1200 秒，提升自身負重上限 +80！'
    }
  });

  // --- 戰士 (1)：血腥之斧 ---
  registerLineageRSkill({
    phase: 8, cls: 'warrior', reqLv: 55,
    skId: 'sk_warrior_bloody_axe', bookId: 'bk_warrior_bloody_axe',
    skill: {
      n: '血腥之斧', grade: '一般', type: 'passive', label: '被動', cat: 'blood',
      reqW: 55, reqSkill: 'sk_warrior_dualaxe',
      desc: '嗜血狂斧的實戰奧義！裝備斧類武器（單手或雙手鈍器）時，常駐近距離傷害 +4，且近戰普攻附帶 4% 生命吸取！'
    },
    book: {
      n: '戰士的印記(血腥之斧)', p: 95000, gachaWeight: 0,
      d: '【一般・戰士 Lv.55・需前置：迅猛雙斧】裝備斧類（單手／雙手鈍器）時近距傷害 +4 且近戰普攻附帶 4% 生命吸取！'
    }
  });

  // =========================================================================
  // 二-G、Phase 9（第二優先下篇・最終補完）：妖精(13)／法師(8) 共 21 招一般實用技
  // =========================================================================
  // ----- 妖精（13 招） -----
  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 50,
    skId: 'sk_elf_burning_arrow', bookId: 'bk_elf_burning_arrow',
    skill: {
      n: '燃燒之箭', grade: '一般', type: 'buff', label: '增益',
      reqE: 50, mp: 18, dur: 180,
      desc: '點燃箭矢極限戰意！持續期間遠距傷害 +4、遠距爆擊 +4%、全異常抗性 +3%、承受傷害 -5%！'
    },
    book: {
      n: '精靈水晶(燃燒之箭)', p: 85000, gachaWeight: 0,
      d: '【一般・妖精 Lv.50】開啟燃燒箭意！遠距傷害 +4、遠距爆擊 +4%、全異常抗性 +3%、承受傷害 -5%！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 50,
    skId: 'sk_elf_earth_guardian', bookId: 'bk_elf_earth_guardian',
    skill: {
      n: '大地的護衛', grade: '一般', type: 'buff', label: '增益',
      reqE: 50, mp: 20, dur: 300,
      desc: '大地岩盾守護自身！持續期間傷害減免 DR +4（70 級起每 4 級再 +1，最高 +10）、AC -5！'
    },
    book: {
      n: '精靈水晶(大地的護衛)', p: 85000, gachaWeight: 0,
      d: '【一般・妖精 Lv.50】大地守護之力！DR +4（最高 +10）、AC -5！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 55,
    skId: 'sk_elf_cyclone', bookId: 'bk_elf_cyclone',
    skill: {
      n: '颶風', grade: '一般', type: 'buff', label: '增益',
      reqE: 55, mp: 22, dur: 300,
      desc: '疾風纏繞箭鋒！持弓遠距普攻有 20% 機率觸發暴風倍擊（傷害 ×1.5），並常駐遠距命中 +3、攻擊速度 +5%！'
    },
    book: {
      n: '精靈水晶(颶風)', p: 110000, gachaWeight: 0,
      d: '【一般・妖精 Lv.55】持弓遠距普攻 20% 機率觸發 1.5 倍風暴重擊，常駐遠距命中 +3、攻速 +5%！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 55,
    skId: 'sk_elf_earth_splitter', bookId: 'bk_elf_earth_splitter',
    skill: {
      n: '裂地一擊', grade: '一般', type: 'buff', label: '增益',
      reqE: 55, mp: 22, dur: 300,
      desc: '重地之力灌注劍刃！近距離普攻有 20% 機率觸發裂地猛擊（傷害 ×1.5），並常駐近距命中 +3、傷害減免 DR +2！'
    },
    book: {
      n: '精靈水晶(裂地一擊)', p: 110000, gachaWeight: 0,
      d: '【一般・妖精 Lv.55】近距離普攻 20% 機率觸發 1.5 倍裂地一擊，常駐近距命中 +3、DR +2！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 50,
    skId: 'sk_elf_earth_weapon', bookId: 'bk_elf_earth_weapon',
    skill: {
      n: '大地武器', grade: '一般', type: 'buff', label: '增益',
      reqE: 50, mp: 18, dur: 600,
      desc: '以地脈祝福武器與矢鋒！持續期間近距／遠距命中各 +3、近距／遠距傷害各 +3、AC -3！'
    },
    book: {
      n: '精靈水晶(大地武器)', p: 80000, gachaWeight: 0,
      d: '【一般・妖精 Lv.50】大地附魔祝福！近遠距命中 +3、近遠距傷害 +3、AC -3！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 52,
    skId: 'sk_elf_water_shot', bookId: 'bk_elf_water_shot',
    skill: {
      n: '水之神射', grade: '一般', type: 'buff', label: '增益',
      reqE: 52, mp: 20, dur: 600,
      desc: '清流引導箭道！持續期間遠距命中 +5、遠距傷害 +3、回魔 +4！'
    },
    book: {
      n: '精靈水晶(水之神射)', p: 95000, gachaWeight: 0,
      d: '【一般・妖精 Lv.52】水靈狙擊加持！遠距命中 +5、遠距傷害 +3、回魔 +4！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 54,
    skId: 'sk_elf_eagle_eye', bookId: 'bk_elf_eagle_eye',
    skill: {
      n: '鷹眼', grade: '一般', type: 'buff', label: '增益',
      reqE: 54, mp: 20, dur: 300,
      desc: '銳利鷹眼鎖定弱點！持續期間遠距爆擊 +8%、遠距爆擊傷害 +12%、遠距命中 +3！'
    },
    book: {
      n: '精靈水晶(鷹眼)', p: 100000, gachaWeight: 0,
      d: '【一般・妖精 Lv.54】遠距爆擊 +8%、遠距爆傷 +12%、遠距命中 +3！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 52,
    skId: 'sk_elf_fire_shield', bookId: 'bk_elf_fire_shield',
    skill: {
      n: '火精靈盾', grade: '一般', type: 'buff', label: '增益',
      reqE: 52, mp: 20, dur: 300,
      desc: '熾熱炎盾環繞護體！持續期間 AC -4、傷害減免 DR +2、火屬性抗性 +25%、暈眩抗性 +5%！'
    },
    book: {
      n: '精靈水晶(火精靈盾)', p: 90000, gachaWeight: 0,
      d: '【一般・妖精 Lv.52】炎盾護體！AC -4、DR +2、火抗 +25%、暈眩抗性 +5%！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 52,
    skId: 'sk_elf_water_guard', bookId: 'bk_elf_water_guard',
    skill: {
      n: '水之防護', grade: '一般', type: 'buff', label: '增益',
      reqE: 52, mp: 20, dur: 300,
      desc: '水流屏障柔化衝擊！持續期間傷害減免 DR +3、水屬性抗性 +25%、藥水恢復效果 +8%！'
    },
    book: {
      n: '精靈水晶(水之防護)', p: 90000, gachaWeight: 0,
      d: '【一般・妖精 Lv.52】水盾護身！DR +3、水抗 +25%、藥水恢復 +8%！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 52,
    skId: 'sk_elf_element_weakness', bookId: 'bk_elf_element_weakness',
    skill: {
      n: '弱化屬性', grade: '一般', type: 'atk', label: '減益',
      reqE: 52, mp: 22, lrP9Atk: 'elf_element_weakness',
      desc: '瓦解敵人的元素護膜！造成 1.4× 魔導爆發，並施加 10 秒【弱化屬性】（目標四屬性抗性 -50%、承受屬性／魔法傷害 +12%）！'
    },
    book: {
      n: '精靈水晶(弱化屬性)', p: 95000, gachaWeight: 0,
      d: '【一般・妖精 Lv.52】1.4× 爆發並使目標四屬性抗性 -50%、承受魔法傷害 +12%（10 秒）！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 65,
    skId: 'sk_elf_magic_shield', bookId: 'bk_elf_magic_shield',
    skill: {
      n: '魔法之盾', grade: '一般', type: 'buff', label: '增益',
      reqE: 65, mp: 25, dur: 180,
      desc: '構築高純度魔能屏障！持續期間完全免疫暈眩、束縛、緩速與麻痺異常，並額外獲得 MR +15、承受全傷害 -5%！'
    },
    book: {
      n: '精靈水晶(魔法之盾)', p: 150000, gachaWeight: 0,
      d: '【一般・妖精 Lv.65】免疫暈眩／束縛／緩速／麻痺異常，並獲得 MR +15、承受傷害 -5%！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 56,
    skId: 'sk_elf_spirit_strike', bookId: 'bk_elf_spirit_strike',
    skill: {
      n: '精靈打擊', grade: '一般', type: 'atk', label: '攻擊',
      reqE: 56, mp: 22, lrP9Atk: 'elf_spirit_strike',
      desc: '精靈 3 連貫穿打擊（合計 2.2× 遠距／近戰傷害，無視 15% 硬皮），且 4 秒內破除目標閃避率（ER 歸零）並使其命中 -5！'
    },
    book: {
      n: '精靈水晶(精靈打擊)', p: 115000, gachaWeight: 0,
      d: '【一般・妖精 Lv.56】3 連打擊（2.2× 傷害、穿 15% 硬皮）並於 4 秒內消除目標 ER 閃避、命中 -5！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'elf', reqLv: 50,
    skId: 'sk_elf_gravity', bookId: 'bk_elf_gravity',
    skill: {
      n: '精靈重力', grade: '一般', type: 'buff', label: '增益',
      reqE: 50, mp: 18, dur: 900,
      desc: '自然重力場減輕裝備負擔！持續期間負重上限 +80、AC -3、傷害減免 DR +2！'
    },
    book: {
      n: '精靈水晶(精靈重力)', p: 85000, gachaWeight: 0,
      d: '【一般・妖精 Lv.50】負重上限 +80、AC -3、DR +2，持久掛機續航首選！'
    }
  });

  // ----- 法師（8 招） -----
  registerLineageRSkill({
    phase: 9, cls: 'mage', reqLv: 52,
    skId: 'sk_mage_frost_comet', bookId: 'bk_mage_frost_comet',
    skill: {
      n: '冰霜彗星', grade: '一般', type: 'atk', label: '攻擊',
      reqM: 52, mp: 32, target: 'all', ele: 'water', lrTier: 7, lrP9Atk: 'mage_frost_comet',
      desc: '召喚極寒彗星墜落全場！對全體敵人造成高額水屬性範圍魔法傷害，並施加 4 秒【極寒緩速】（攻擊速度 -20%）！'
    },
    book: {
      n: '魔法書(冰霜彗星)', p: 110000, gachaWeight: 0,
      d: '【一般・法師 Lv.52】水屬性全體範圍轟炸魔法，並使全場目標陷入 4 秒攻速 -20%！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'mage', reqLv: 55,
    skId: 'sk_mage_holy_defense', bookId: 'bk_mage_holy_defense',
    skill: {
      n: '神聖防禦', grade: '一般', type: 'buff', label: '增益',
      reqM: 55, mp: 28, dur: 120,
      desc: '構築神聖吸收護盾！施放立即獲得聖盾護罩（吸收 180 + SP×12、上限 600 點物理／魔法傷害），持續期間並附帶 MR +10、AC -4！'
    },
    book: {
      n: '魔法書(神聖防禦)', p: 130000, gachaWeight: 0,
      d: '【一般・法師 Lv.55】展開吸收護盾（依 SP 最多 600 點傷害吸收）並常駐 MR +10、AC -4！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'mage', reqLv: 50,
    skId: 'sk_mage_frost_armor', bookId: 'bk_mage_frost_armor',
    skill: {
      n: '冰霜之甲', grade: '一般', type: 'buff', label: '增益',
      reqM: 50, mp: 18, dur: 300,
      desc: '凝結寒冰外甲折射箭矢！持續期間遠距迴避 ER +10、AC -4、水屬性抗性 +20%！'
    },
    book: {
      n: '魔法書(冰霜之甲)', p: 85000, gachaWeight: 0,
      d: '【一般・法師 Lv.50】遠距迴避 ER +10、AC -4、水屬性抗性 +20%！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'mage', reqLv: 50,
    skId: 'sk_mage_accurate_strike', bookId: 'bk_mage_accurate_strike',
    skill: {
      n: '準確打擊', grade: '一般', type: 'buff', label: '增益',
      reqM: 50, mp: 16, dur: 300,
      desc: '魔導校準魔杖與法術準心！持續期間近距離命中 +5、魔法命中 +3！'
    },
    book: {
      n: '魔法書(準確打擊)', p: 85000, gachaWeight: 0,
      d: '【一般・法師 Lv.50】增益期間近距離命中 +5、魔法命中 +3！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'mage', reqLv: 68,
    skId: 'sk_mage_meister_accurate', bookId: 'bk_mage_meister_accurate',
    skill: {
      n: '邁斯特準確打擊', grade: '高級', type: 'passive', label: '被動',
      reqM: 68, reqSkill: 'sk_mage_accurate_strike',
      desc: '進階【準確打擊】奧義！使準確打擊增益強化為近距命中 +10、魔法命中 +7，並常駐魔法命中 +4、全爆擊率 +4%、魔攻 SP +2！'
    },
    book: {
      n: '魔法書(邁斯特準確打擊)', p: 165000, gachaWeight: 0,
      d: '【高級・法師 Lv.68・需前置：準確打擊】進化準確打擊為近距命中+10／魔法命中+7，常駐魔法命中+4、爆擊+4%、SP+2！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'mage', reqLv: 56,
    skId: 'sk_mage_ice_eruption', bookId: 'bk_mage_ice_eruption',
    skill: {
      n: '冰之地裂術', grade: '一般', type: 'atk', label: '攻擊',
      reqM: 56, mp: 28, ele: 'water', lrTier: 8, lrP9Atk: 'mage_ice_eruption',
      desc: '引爆地底冰脈對單體敵人造成高階水屬性貫穿傷害，35% 機率冰凍目標 2 秒並施加 4 秒【極寒緩速】（攻速 -20%）！'
    },
    book: {
      n: '魔法書(冰之地裂術)', p: 125000, gachaWeight: 0,
      d: '【一般・法師 Lv.56】高階單體水屬性裂地爆破，35% 冰凍 2 秒並施加 4 秒攻速 -20%！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'mage', reqLv: 52,
    skId: 'sk_mage_reverse_heal', bookId: 'bk_mage_reverse_heal',
    skill: {
      n: '治癒逆行', grade: '一般', type: 'atk', label: '減益',
      reqM: 52, mp: 24, lrP9Atk: 'mage_reverse_heal',
      desc: '逆轉目標生機流向！對敵人施加 8 秒【治癒逆行】：目標回復／吸血效果 -50%，且每秒受到隨 SP 成長的逆流持續傷害！'
    },
    book: {
      n: '魔法書(治癒逆行)', p: 100000, gachaWeight: 0,
      d: '【一般・法師 Lv.52】使目標回復／吸血效果 -50%，並附帶 8 秒每秒持續逆流傷害！'
    }
  });

  registerLineageRSkill({
    phase: 9, cls: 'mage', reqLv: 54,
    skId: 'sk_mage_decay_potion', bookId: 'bk_mage_decay_potion',
    skill: {
      n: '致命藥水', grade: '一般', type: 'atk', label: '減益',
      reqM: 54, mp: 26, lrP9Atk: 'mage_decay_potion',
      desc: '以劇毒腐蝕目標防線！施加 8 秒【致命腐蝕】：目標回復／吸血效果 -50%、承受魔法傷害 +10%，且每秒受到持續劇毒侵蝕！'
    },
    book: {
      n: '魔法書(致命藥水)', p: 115000, gachaWeight: 0,
      d: '【一般・法師 Lv.54】目標回復 -50%、承受魔傷 +10%，並附帶 8 秒劇毒持續傷害！'
    }
  });

  // =========================================================================
  // 二-H、Phase 10（第三優先終極滿編補完）：全 9 職剩餘 17 招放置化轉譯（總計 158 招）
  // =========================================================================
  // ----- 妖精（4 招） -----
  registerLineageRSkill({
    phase: 10, cls: 'elf', reqLv: 50,
    skId: 'sk_elf_focus_will', bookId: 'bk_elf_focus_will',
    skill: {
      n: '專注意志', grade: '一般', type: 'buff', label: '增益',
      reqE: 50, mp: 20, dur: 120,
      msg: '風與精靈的專注意志流遍全身！',
      desc: '精靈專注覺醒增益（持續 120 秒、不與精靈餅乾衝突）！開啟期間攻擊速度 +10%、移動速度 +12%（加快遇怪節奏）、全異常抗性 +5%！'
    },
    book: {
      n: '精靈水晶(專注意志)', p: 82000, gachaWeight: 0,
      d: '【一般・妖精 Lv.50】增益 120 秒：攻速 +10%、遇怪移速 +12%、全異常抗性 +5%！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'elf', reqLv: 60,
    skId: 'sk_elf_bow_gale', bookId: 'bk_elf_bow_gale',
    skill: {
      n: '弓魂風湧', grade: '一般', type: 'passive', label: '被動',
      reqE: 60, reqSkill: 'sk_elf_focus_will',
      desc: '風湧弓魂主系列被動強化！常駐攻擊速度 +6%、移動速度 +8%、遠距離傷害 +5、遠距爆擊率 +4%，且持弓普攻命中時有 20% 機率觸發【風湧連矢】（追加 30% 風壓穿透傷害）！'
    },
    book: {
      n: '精靈水晶(弓魂風湧)', p: 120000, gachaWeight: 0,
      d: '【一般・妖精 Lv.60・需前置：專注意志】常駐攻速+6%、移速+8%、遠傷+5、遠爆+4%，持弓普攻 20% 追加 30% 風湧箭壓！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'elf', reqLv: 60,
    skId: 'sk_elf_sword_burst', bookId: 'bk_elf_sword_burst',
    skill: {
      n: '劍魂星爆', grade: '一般', type: 'passive', label: '被動',
      reqE: 60, reqSkill: 'sk_elf_focus_will',
      desc: '近戰劍妖專屬星爆覺醒！裝備近戰劍／匕首類武器時，常駐近距離傷害 +6、近距離命中 +6、攻擊速度 +10%，且近戰普攻命中時有 18% 機率引爆【星爆劍氣】（追加 45% 精靈劍氣斬擊）！'
    },
    book: {
      n: '精靈水晶(劍魂星爆)', p: 120000, gachaWeight: 0,
      d: '【一般・妖精 Lv.60・需前置：專注意志】持近戰武器近傷+6、近命+6、攻速+10%，普攻 18% 引爆 45% 星爆劍氣！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'elf', reqLv: 65,
    skId: 'sk_elf_life_call', bookId: 'bk_elf_life_call',
    skill: {
      n: '生命呼喚', grade: '一般', type: 'passive', label: '被動',
      reqE: 65,
      desc: '純淨生命精靈奇蹟喚醒！① 隊伍中有協力傭兵倒地時，自動免消耗復活卷軸立即將其以 100% 滿血滿魔復活（冷卻 60 秒）；② 主角自身遭受致命傷害時自動觸發【生命呼喚庇護】（保留至少 1 HP、立即回復 35% 最大 HP 並解除 1 項異常狀態、6 秒減傷 -15%，冷卻 60 秒）！'
    },
    book: {
      n: '精靈水晶(生命呼喚)', p: 145000, gachaWeight: 0,
      d: '【一般・妖精 Lv.65】自動免卷復活倒地傭兵至滿血滿魔，且主角瀕死時每 60 秒自動免死回血 35% 並淨化！'
    }
  });

  // ----- 法師（5 招） -----
  registerLineageRSkill({
    phase: 10, cls: 'mage', reqLv: 45,
    skId: 'sk_mage_create_magic_wpn', bookId: 'bk_mage_create_magic_wpn',
    skill: {
      n: '創造魔法武器', grade: '一般', type: 'passive', label: '被動',
      reqM: 45, reqSkill: 'sk_ench_wpn',
      desc: '進階武器魔導附魔！常駐魔法攻擊力 SP +3、魔法傷害 +6、魔法命中 +6、近距離傷害 +6；自身維持《擬似魔法武器》或《祝福魔法武器》期間，全物理與魔法最終傷害額外 +8%！'
    },
    book: {
      n: '魔法書(創造魔法武器)', p: 75000, gachaWeight: 0,
      d: '【一般・法師 Lv.45・需前置：擬似魔法武器】常駐 SP+3、魔傷+6、魔命+6、近傷+6，維持魔武附魔時全最終傷 +8%！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'mage', reqLv: 52,
    skId: 'sk_mage_polymorph', bookId: 'bk_mage_polymorph',
    skill: {
      n: '變形術', grade: '一般', type: 'atk', label: '攻擊',
      reqM: 52, mp: 45, target: 'all', lrTier: 7, lrP10Atk: 'mage_polymorph',
      desc: '【羊形虛化詛咒＋變形共鳴】常駐全六圍屬性 +2、魔防 MR +8%；主動施放對全場敵人造成 1.45× 奧術衝擊，附加 8 秒【羊形虛化】（敵方傷害 -20%、承受全傷害 +10%，絕不破壞頭目外觀）並使自身獲得 20 秒【羊形共鳴】（全傷 +6%）！'
    },
    book: {
      n: '魔法書(變形術)', p: 105000, gachaWeight: 0,
      d: '【一般・法師 Lv.52】常駐全六圍+2、MR+8%；主動全場 1.45× 傷害並使敵人 8 秒傷害 -20%、受全傷 +10%！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'mage', reqLv: 55,
    skId: 'sk_mage_greater_reveal', bookId: 'bk_mage_greater_reveal',
    skill: {
      n: '強力無所遁形術', grade: '一般', type: 'atk', label: '攻擊',
      reqM: 55, mp: 30, target: 'all', reqSkill: 'sk_reveal', lrTier: 7, lrP10Atk: 'mage_greater_reveal',
      desc: '【全場真視破隱衝擊】以 1.6× 無屬性奧術震盪橫掃全場，立即破除潛行／史巴托隱身，並施加 6 秒【真視破綻】（敵人迴避 ER -15、承受全傷害 +10%、魔法防禦 MR -10%）且刷新《無所遁形術》視效！'
    },
    book: {
      n: '魔法書(強力無所遁形術)', p: 118000, gachaWeight: 0,
      d: '【一般・法師 Lv.55・需前置：無所遁形術】1.6× 全場奧術衝擊，破除潛行並施加 6 秒迴避 -15、受全傷 +10%、MR -10%！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'mage', reqLv: 68,
    skId: 'sk_mage_greater_resurrect', bookId: 'bk_mage_greater_resurrect',
    skill: {
      n: '終極返生術', grade: '高級', type: 'passive', label: '被動',
      reqM: 68, reqSkill: 'sk_resurrection',
      desc: '聖光奇蹟甦生！① 施放《返生術》復活傭兵時 MP 消耗減半，並一口氣使全隊倒地傭兵以 100% 滿血滿魔復活且獲得 8 秒聖光減傷 -20%；② 主角於戰場受到致命傷害時，每 90 秒自動觸發 1 次【不朽甦生】（免死並立即恢復 40% 最大 HP＋展開 8 秒聖光減傷 -20%）！'
    },
    book: {
      n: '魔法書(終極返生術)', p: 168000, gachaWeight: 0,
      d: '【高級・法師 Lv.68・需前置：返生術】返生術全隊滿血復活，且每 90 秒自動觸發一次主角瀕死免死甦生（回 40% HP＋減傷）！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'mage', reqLv: 62,
    skId: 'sk_mage_aid_allies', bookId: 'bk_mage_aid_allies',
    skill: {
      n: '援護盟友', grade: '高級', type: 'buff', label: '增益',
      reqM: 62, mp: 40, dur: 20,
      msg: '聖光援護結界展開，全隊戰力與回復大幅提升！',
      desc: '【全隊聖光援護光環】施放時立即回復自身與 HP 最低的最多 2 名隊友 18% 最大 HP，並在 20 秒內賦予全隊：承受全傷害 -10%、傷害減免 DR +6、全異常抗性 +10%、治癒技能回復量 +15%！'
    },
    book: {
      n: '魔法書(援護盟友)', p: 138000, gachaWeight: 0,
      d: '【高級・法師 Lv.62】團隊光環 20 秒：瞬補隊友 18% HP，全隊減傷 -10%、DR +6、全異常抗性 +10%、治療量 +15%！'
    }
  });

  // ----- 黑暗妖精（1 招） -----
  registerLineageRSkill({
    phase: 10, cls: 'dark', reqLv: 55,
    skId: 'sk_dark_blind_curse', bookId: 'bk_dark_blind_curse',
    skill: {
      n: '暗黑盲咒', grade: '一般', type: 'atk', label: '減益',
      reqD: 55, mp: 20, dmgType: 'magic', lrP10Atk: 'dark_blind_curse',
      desc: '【暗影噩夢致盲（受擊不醒！）】以暗影噩夢衝擊主目標與相鄰 1 名敵人（1.75× 傷害），施加 6 秒【暗黑盲咒】：敵人命中率 -14、受到物理與魔法爆擊機率 +12%、攻擊速度 -20%！'
    },
    book: {
      n: '黑暗精靈水晶(暗黑盲咒)', p: 110000, gachaWeight: 0,
      d: '【一般・黑妖 Lv.55】1.75× 暗影雙目標衝擊，6 秒內敵方命中 -14、被爆擊率 +12%、攻速 -20%（受擊不醒）！'
    }
  });

  // ----- 龍騎士（1 招） -----
  registerLineageRSkill({
    phase: 10, cls: 'dragon', reqLv: 58,
    skId: 'sk_dragon_tyrant_eye', bookId: 'bk_dragon_tyrant_eye',
    skill: {
      n: '暴龍之眼', grade: '一般', type: 'buff', label: '增益',
      reqDk: 58, mp: 10, hpCost: 10, dur: 15,
      msg: '雙瞳化為暴龍金紅縱瞳，徹底看穿敵方防線弱點！',
      desc: '【龍瞳真視・弱點鎖定】常駐弱點曝光率 +5%、全爆擊率 +6%、物理命中 +8；主動開啟 15 秒【暴龍真視】穿透目標 18% 硬皮與削減敵迴避 -15（處於任一四龍覺醒期間效果再升級：穿皮 25%、近距爆傷 +20%）！'
    },
    book: {
      n: '龍騎士書板(暴龍之眼)', p: 122000, gachaWeight: 0,
      d: '【一般・龍騎士 Lv.58】常駐弱點曝光+5%、爆率+6%、命中+8；主動 15 秒看破 18%~25% 硬皮與破閃避！'
    }
  });

  // ----- 幻術師（5 招） -----
  registerLineageRSkill({
    phase: 10, cls: 'illusion', reqLv: 50,
    skId: 'sk_illu_invis_breaker', bookId: 'bk_illu_invis_breaker',
    skill: {
      n: '隱身破壞者', grade: '一般', type: 'atk', label: '攻擊',
      reqI: 50, mp: 15, lrTier: 7, lrP10Atk: 'illu_invis_breaker',
      desc: '【幻象破綻揭露】常駐魔法／物理命中各 +6；主動發出 1.7× 幻術精神震盪波，解除目標潛行並施加 6 秒【靈體暴露】（目標迴避 -15、魔防 MR -12%），大幅放大後續爆發傷害！'
    },
    book: {
      n: '記憶水晶(隱身破壞者)', p: 96000, gachaWeight: 0,
      d: '【一般・幻術師 Lv.50】常駐全命中+6；主動 1.7× 精神衝擊，6 秒內目標迴避 -15、MR -12%！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'illusion', reqLv: 45,
    skId: 'sk_illu_cube_ogre', bookId: 'bk_illu_cube_ogre',
    skill: {
      n: '立方：歐吉', grade: '一般', type: 'buff', label: '增益',
      reqI: 45, mp: 30, dur: 128, lrCubeAura: 'ogre',
      msg: '歐吉力量結晶立方展開，全隊近戰殺意沸騰！',
      desc: '【團隊立方光環・128 秒】（不與舊版立方衝突，自身與傭兵皆可共享維持）：全隊獲得 近距離傷害 +6、近距離命中 +6、攻擊速度 +4%！'
    },
    book: {
      n: '記憶水晶(立方：歐吉)', p: 88000, gachaWeight: 0,
      d: '【一般・幻術師 Lv.45】團隊立方光環 128 秒：全隊近距離傷害 +6、近距離命中 +6、攻速 +4%！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'illusion', reqLv: 55,
    skId: 'sk_illu_cube_golem', bookId: 'bk_illu_cube_golem',
    skill: {
      n: '立方：高崙', grade: '一般', type: 'buff', label: '增益',
      reqI: 55, mp: 40, dur: 128, lrCubeAura: 'golem',
      msg: '高崙守護結晶立方降臨，全隊展開岩鋼壁壘！',
      desc: '【團隊立方光環・128 秒】（不與舊版立方衝突）：全隊獲得 防禦 AC -10、物理傷害減免 DR +6、承受物理傷害 -6%！'
    },
    book: {
      n: '記憶水晶(立方：高崙)', p: 112000, gachaWeight: 0,
      d: '【一般・幻術師 Lv.55】團隊立方光環 128 秒：全隊防禦 AC -10、DR +6、承受物理傷害 -6%！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'illusion', reqLv: 60,
    skId: 'sk_illu_cube_lich', bookId: 'bk_illu_cube_lich',
    skill: {
      n: '立方：巫妖', grade: '一般', type: 'buff', label: '增益',
      reqI: 60, mp: 30, dur: 128, lrCubeAura: 'lich',
      msg: '巫妖魔導結晶立方浮現，全隊魔力泉湧！',
      desc: '【團隊立方光環・128 秒】（不與舊版立方衝突）：全隊獲得 魔法攻擊力 SP +4、魔法命中 +6、自然回魔 MP +4、全隊技能 MP 消耗 -6%！'
    },
    book: {
      n: '記憶水晶(立方：巫妖)', p: 130000, gachaWeight: 0,
      d: '【一般・幻術師 Lv.60】團隊立方光環 128 秒：全隊 SP +4、魔命 +6、MP 回復 +4、全技能耗魔 -6%！'
    }
  });

  registerLineageRSkill({
    phase: 10, cls: 'illusion', reqLv: 70,
    skId: 'sk_illu_cube_avatar', bookId: 'bk_illu_cube_avatar',
    skill: {
      n: '立方：化身', grade: '一般', type: 'buff', label: '增益',
      reqI: 70, mp: 40, dur: 128, lrCubeAura: 'avatar',
      msg: '終極化身結晶立方共鳴，全隊戰力全面解放！',
      desc: '【團隊立方光環・128 秒】（不與舊版立方衝突）：全隊獲得 近／遠／魔全傷害 +14、全暴擊率 +5%、全最終輸出傷害 +6%！'
    },
    book: {
      n: '記憶水晶(立方：化身)', p: 175000, gachaWeight: 0,
      d: '【一般・幻術師 Lv.70】團隊立方光環 128 秒：全隊全傷害 +14、全爆擊率 +5%、全最終輸出 +6%！'
    }
  });

  // ----- 戰士（1 招） -----
  registerLineageRSkill({
    phase: 10, cls: 'warrior', reqLv: 55,
    skId: 'sk_warrior_bind_move', bookId: 'bk_warrior_bind_move',
    skill: {
      n: '拘束移動', grade: '一般', type: 'atk', label: '攻擊',
      reqW: 55, mp: 10, dmgType: 'physical', lrP10Atk: 'warrior_bind_move',
      desc: '【狂戰鎖鏈拘束】甩出重鐵鎖鏈抽擊目標造成 1.9× 物理重擊（無視 20% 硬皮），強制鎖死目標腳步 5 秒【鎖鏈拘束】（目標迴避歸零必中、攻擊速度 -30%、承受物理傷害 +12%）！'
    },
    book: {
      n: '戰士的印記(拘束移動)', p: 108000, gachaWeight: 0,
      d: '【一般・戰士 Lv.55】1.9× 穿 20% 硬皮鎖鏈重擊，5 秒內目標迴避歸零、攻速 -30%、受物理傷 +12%！'
    }
  });
})();

// =========================================================================
// 三、Phase 1~4 全 9 職戰鬥與能力計算輔助函式（玩家與傭兵共用單一真相）
// =========================================================================

function lrHasSkill(ent, skId) {
  if (!ent || !Array.isArray(ent.skills) || !ent.skills.includes(skId)) return false;
  let sk = (typeof DB !== 'undefined' && DB.skills) ? DB.skills[skId] : null;
  if (sk && !(Array.isArray(ent.grantedSkills) && ent.grantedSkills.includes(skId))) {
    if (sk.reqEle && (ent.elfEle || '') !== sk.reqEle) return false;
    if (sk.reqEleAny && !ent.elfEle) return false;
  }
  return true;
}

// 0) Phase 1 基礎六維屬性鉤子（置於 Phase 2 衍生計算前，使 STR/DEX/INT 實際吃進攻擊／命中／魔攻）
function lrApplyPhase1Stats(p, d) {
  if (!p || !d) return;
  // 👑 王族【王者霸氣】：常駐 STR +1、DEX +1、INT +1
  if (lrHasSkill(p, 'sk_royal_majestic_aura')) {
    d.str += 1;
    d.dex += 1;
    d.int += 1;
  }
  // 🔮 法師【變形術】：常駐全六圍屬性 +2
  if (lrHasSkill(p, 'sk_mage_polymorph')) {
    d.str += 2; d.dex += 2; d.con += 2;
    d.int += 2; d.wis += 2; d.cha += 2;
  }
}

// 1) recomputeStats 鉤子：套用所有已學天堂R 被動／常駐加成（玩家與傭兵通用）
function lrApplyPassiveStats(p, d) {
  if (!p || !d) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  let lv = p.lv || 1;

  // --- Phase 1: Knight & Royal ---
  // ⚔️ 騎士【狂襲戰意】短時強化（命中後 4 秒：近傷+6、近命+5）
  if ((p._lrFuryUntil || 0) > now) {
    d.meleeDmg += 6;
    d.meleeHit += 5;
  }
  // 👑 王族【聖衣】（原廠公式：ER +7，Lv90 起每 2 等 +1 最多 +12；防禦 AC -3 ~ -6）
  if (lrHasSkill(p, 'sk_royal_holy_armor')) {
    let erGain = 7 + Math.min(5, Math.max(0, Math.floor((lv - 90) / 2)));
    d.er += erGain;
    d.ac -= Math.floor(erGain / 2);
  }
  // 👑 王族【威嚴】（原廠公式：DR +3，Lv85 起每 1 等 +1 最多 +12）
  if (lrHasSkill(p, 'sk_royal_majesty')) {
    let drSteps = Math.min(9, Math.max(0, lv - 85));
    d.dr += 3 + drSteps;
  }
  // 👑 王族【盛世】（原廠神話公式：近/遠傷+9、近/遠命+9、SP+6、魔命+6、Lv85起每5等DR+5最高+15）
  if (lrHasSkill(p, 'sk_royal_prime')) {
    d.meleeDmg += 9;
    d.meleeHit += 9;
    d.rangedDmg += 9;
    d.rangedHit += 9;
    d.magicDmg += 6;
    d.magicHit += 6;
    let primeDr = Math.min(15, Math.max(0, Math.floor((lv - 80) / 5) * 5));
    d.dr += primeDr;
  }

  // --- Phase 2: Elf & Mage ---
  // 🏹 妖精【精準命中】：遠傷 +5、遠命 +8、近命 +5
  if (lrHasSkill(p, 'sk_elf_precise_hit')) {
    d.rangedDmg += 5;
    d.rangedHit += 8;
    d.meleeHit += 5;
  }
  // 🏹 妖精【榮耀大地】（神話）：DR +10、MR +15、遠/近傷 +10、遠/近命 +8、SP +5
  if (lrHasSkill(p, 'sk_elf_glory_earth')) {
    d.dr += 10;
    d.mr += 15;
    d.rangedDmg += 10;
    d.meleeDmg += 10;
    d.rangedHit += 8;
    d.meleeHit += 8;
    d.magicDmg += 5;
  }
  // 🔮 法師【冥想術：超越】：MP自然回復 +18、SP +3
  if (lrHasSkill(p, 'sk_mage_meditation_trans')) {
    d.mpR = (d.mpR || 0) + 18;
    d.magicDmg += 3;
  }
  // 🔮 法師【神聖疾走：進化】：攻速/施法速 +12%、SP +4
  if (lrHasSkill(p, 'sk_mage_holydash_evo')) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 12;
    d.magicDmg += 4;
  }
  // 🔮 法師【空靈之圈】空靈法盾（5 秒）：SP +6
  if ((p._lrEtherealUntil || 0) > now) {
    d.magicDmg += 6;
  }
  // 🔮 法師【永恆】（神話）：SP +12、魔命 +10、魔爆 +10%
  if (lrHasSkill(p, 'sk_mage_eternity')) {
    d.magicDmg += 12;
    d.magicHit += 10;
    d.magicCrit = (d.magicCrit || 0) + 10;
  }

  // --- Phase 3: Dark Elf & Illusionist ---
  // 🗡️ 黑妖【影之防護：命運】：MR +15
  if (lrHasSkill(p, 'sk_dark_mrup_destiny')) {
    d.mr += 15;
  }
  // 🗡️ 黑妖【暗殺者】：近爆率 +8%、近爆傷 +20%、攻速 +8%
  if (lrHasSkill(p, 'sk_dark_assassin')) {
    d.meleeCrit = (d.meleeCrit || 0) + 8;
    d.meleeCritDmg = (d.meleeCritDmg || 0) + 20;
    d.atkSpdPct = (d.atkSpdPct || 0) + 8;
  }
  // 🗡️ 黑妖【破壞盔甲：命運】：近命 +8
  if (lrHasSkill(p, 'sk_dark_armorbreak_destiny')) {
    d.meleeHit += 8;
  }
  // 🗡️ 黑妖【路西法】（傳說）：DR +12、ER +12
  if (lrHasSkill(p, 'sk_dark_lucifer')) {
    d.dr += 12;
    d.er += 12;
  }
  // 🗡️ 黑妖【復仇】（神話）：近傷 +12、近命 +10、近爆率 +10%
  if (lrHasSkill(p, 'sk_dark_avenger')) {
    d.meleeDmg += 12;
    d.meleeHit += 10;
    d.meleeCrit = (d.meleeCrit || 0) + 10;
  }
  // 🌀 幻術【精通施法】：魔爆率 +8%、魔爆傷 +18%、SP +4、回魔 +10
  if (lrHasSkill(p, 'sk_illu_ensnare_cast')) {
    d.magicCrit = (d.magicCrit || 0) + 8;
    d.magicCritDmg = (d.magicCritDmg || 0) + 18;
    d.magicDmg += 4;
    d.mpR = (d.mpR || 0) + 10;
  }
  // 🌀 幻術【衝突強化】：魔命 +12、近/遠命 +10、SP +5
  if (lrHasSkill(p, 'sk_illu_impact')) {
    d.magicHit += 12;
    d.meleeHit += 10;
    d.rangedHit += 10;
    d.magicDmg += 5;
  }
  // 🌀 幻術【聖獸】：攻速 +15%、額外傷害 +8、AC -5、ER +8
  if (lrHasSkill(p, 'sk_illu_holy_beast')) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 15;
    d.extraDmg = (d.extraDmg || 0) + 8;
    d.ac -= 5;
    d.er += 8;
  }
  // 🌀 幻術【梅比烏斯】（傳說）：DR +8
  if (lrHasSkill(p, 'sk_illu_mobius')) {
    d.dr += 8;
  }
  // 🌀 幻術【潛能】（神話）：SP +15%（最低 +10）、MR +18、ER +12、AC -6
  if (lrHasSkill(p, 'sk_illu_potential')) {
    d.magicDmg += Math.max(10, Math.floor((d.magicDmg || 0) * 0.15));
    d.mr += 18;
    d.er += 12;
    d.ac -= 6;
  }

  // --- Phase 4: Dragon Knight, Warrior & Fencer ---
  // 🐉 龍騎【堅固記事】：ER +15、AC -5、DR +6
  if (lrHasSkill(p, 'sk_dragon_solid_carriage')) {
    d.er += 15;
    d.ac -= 5;
    d.dr += 6;
  }
  // 🐉 龍騎【撕裂護甲】：近傷 +6、近命 +6
  if (lrHasSkill(p, 'sk_dragon_destroy')) {
    d.meleeDmg += 6;
    d.meleeHit += 6;
  }
  // 🐉 龍騎【奧拉奇里亞】（傳說）：近傷 +8、近命 +8、DR +8、MR +15、攻速 +10%
  if (lrHasSkill(p, 'sk_dragon_aurakia')) {
    d.meleeDmg += 8;
    d.meleeHit += 8;
    d.dr += 8;
    d.mr += 15;
    d.atkSpdPct = (d.atkSpdPct || 0) + 10;
  }
  // 🐉 龍騎【哈爾巴斯】（神話）：近傷 +14、近命 +10、DR +12
  if (lrHasSkill(p, 'sk_dragon_halpas')) {
    d.meleeDmg += 14;
    d.meleeHit += 10;
    d.dr += 12;
  }
  // 🪓 戰士【戰斧投擲：獵人】：近傷 +6、近命 +6
  if (lrHasSkill(p, 'sk_warrior_throwaxe_hunter')) {
    d.meleeDmg += 6;
    d.meleeHit += 6;
  }
  // 🪓 戰士【泰坦狂暴】：DR +6
  if (lrHasSkill(p, 'sk_warrior_titan_fury')) {
    d.dr += 6;
  }
  // 🪓 戰士【亡命之徒：絕對】：常駐近傷 +8、近爆率 +8%；亡命之徒期間再加攻速 +12%、近傷 +10
  if (lrHasSkill(p, 'sk_warrior_outlaw_abs')) {
    d.meleeDmg += 8;
    d.meleeCrit = (d.meleeCrit || 0) + 8;
    if (p.buffs && p.buffs.sk_warrior_outlaw > 0) {
      d.atkSpdPct = (d.atkSpdPct || 0) + 12;
      d.meleeDmg += 10;
    }
  }
  // 🪓 戰士【泰坦：野獸】：DR +10
  if (lrHasSkill(p, 'sk_warrior_titan_beast')) {
    d.dr += 10;
  }
  // 🪓 戰士【暴風雨】（傳說）：近傷 +10、攻速 +10%
  if (lrHasSkill(p, 'sk_warrior_tempest')) {
    d.meleeDmg += 10;
    d.atkSpdPct = (d.atkSpdPct || 0) + 10;
  }
  // 🪓 戰士【崩壞】（神話）：DR +12、近傷 +14
  if (lrHasSkill(p, 'sk_warrior_demolition')) {
    d.dr += 12;
    d.meleeDmg += 14;
  }
  // ⚔️ 劍士【悖論：免疫】（傳說）：DR +10、MR +15
  if (lrHasSkill(p, 'sk_fencer_paradox_immune')) {
    d.dr += 10;
    d.mr += 15;
  }
  // ⚔️ 劍士【劍士的加護】（神話）：DR +14、ER +12、近傷 +14、近命 +10、近爆率 +10%
  if (lrHasSkill(p, 'sk_fencer_blessing')) {
    d.dr += 14;
    d.er += 12;
    d.meleeDmg += 14;
    d.meleeHit += 10;
    d.meleeCrit = (d.meleeCrit || 0) + 10;
  }

  // --- Phase 5: Royal (7) + Knight (8) + Fencer (1) ---
  // 👑 王族【恩典庇護：榮耀】：自身維持恩典庇護時額外 +4 全命中（8→12；隊友由 teamIlluAura 同步）
  if (lrHasSkill(p, 'sk_royal_grace_glory') && p.buffs && (p.buffs.sk_royal_grace || 0) > 0) {
    d.extraHit += 4;
  }
  // 👑 王族【威嚴：統治】：進化威嚴 DR 成長 +3（3~12 → 6~15）
  if (lrHasSkill(p, 'sk_royal_majesty_reign')) {
    d.dr += 3;
  }
  // 👑 王族【權威】（傳說爆發 6 秒）：攻速 +20%、全物理傷 +15%（魔傷 +15% 見 lrMagicBonusParams）
  if (p.buffs && (p.buffs.sk_royal_authority || 0) > 0) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 20;
    d.meleeDmgPct = (d.meleeDmgPct || 0) + 15;
    d.rangedDmgPct = (d.rangedDmgPct || 0) + 15;
  }
  // 👑 王族【征服者】（神話）：常駐近距傷害 +10
  if (lrHasSkill(p, 'sk_royal_conqueror')) {
    d.meleeDmg += 10;
  }
  // ⚔️ 騎士【破盾者】：常駐近距命中 +6
  if (lrHasSkill(p, 'sk_knight_shield_breaker')) {
    d.meleeHit += 6;
  }
  // ⚔️ 騎士【堅固防護：精通】：無須持盾常駐 ER +15（開啟堅固防護期間額外 +5 ER，合計 +20 ER）
  if (lrHasSkill(p, 'sk_knight_solid_master')) {
    d.er += (p.buffs && (p.buffs.sk_solid_shield || 0) > 0) ? 5 : 15;
  }
  // ⚔️ 騎士【狂暴武器】＆【狂暴武器：神盾】：開啟期間攻速 +10%/+12%、近命 +10/+12；神盾常駐 DR +5
  if (p.buffs && (p.buffs.sk_knight_raging_wpn || 0) > 0) {
    let hasAegis = lrHasSkill(p, 'sk_knight_raging_aegis');
    d.atkSpdPct = (d.atkSpdPct || 0) + (hasAegis ? 12 : 10);
    d.meleeHit += hasAegis ? 12 : 10;
  }
  if (lrHasSkill(p, 'sk_knight_raging_aegis')) {
    d.dr += 5;
  }
  // ⚔️ 騎士【十字軍】（傳說爆發 12 秒）：DR +20、近命 +10
  if (p.buffs && (p.buffs.sk_knight_crusader || 0) > 0) {
    d.dr += 20;
    d.meleeHit += 10;
  }
  // ⚔️ 騎士【強迫暈眩：終極】（唯一）：常駐近距傷害 +12、DR +10
  if (lrHasSkill(p, 'sk_knight_force_stun_ult')) {
    d.meleeDmg += 12;
    d.dr += 10;
  }
  // ⚔️ 劍士【肆虐：爆發】：《肆虐》期間攻速 +10%、近爆率 +8%（總計 +16%）、近爆傷 +20%
  if (lrHasSkill(p, 'sk_fencer_rage_burst') && p.buffs && (p.buffs.sk_fencer_rage || 0) > 0) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 10;
    d.meleeCrit = (d.meleeCrit || 0) + 8;
    d.meleeCritDmg = (d.meleeCritDmg || 0) + 20;
  }

  // --- Phase 6: Elf (11) + Mage (3) + Dark Elf (8) ---
  // 🏹 妖精【魔力護盾：盔甲】：常駐 AC -5、DR +6
  if (lrHasSkill(p, 'sk_elf_mana_shield_armor')) {
    d.ac -= 5;
    d.dr += 6;
  }
  // 🏹 妖精【逆轉：迷霧】：常駐 ER +10
  if (lrHasSkill(p, 'sk_elf_reverse_mist')) {
    d.er += 10;
  }
  // 🏹 妖精【精準射擊：沙哈】：常駐遠傷 +6、遠爆率 +8%、攻速 +8%
  if (lrHasSkill(p, 'sk_elf_precise_sayha')) {
    d.rangedDmg += 6;
    d.rangedCrit = (d.rangedCrit || 0) + 8;
    d.atkSpdPct = (d.atkSpdPct || 0) + 8;
  }
  // 🏹 妖精【自然生態】：常駐回血/回魔 +20、四屬性抗性 +15（藥水回復 +12% 見 lrPotionBonusPct）
  if (lrHasSkill(p, 'sk_elf_nature_eco')) {
    d.hpR = (d.hpR || 0) + 20;
    d.mpR = (d.mpR || 0) + 20;
    d.resFire = (d.resFire || 0) + 15;
    d.resWater = (d.resWater || 0) + 15;
    d.resEarth = (d.resEarth || 0) + 15;
    d.resWind = (d.resWind || 0) + 15;
  }
  // 🏹 妖精【幻視傳送】（神話）：常駐 ER +15（移速 +20% 見 playerMoveDelayMultiplier）
  if (lrHasSkill(p, 'sk_elf_vision_teleport')) {
    d.er += 15;
  }
  // 🔮 法師【終極召喚術】：常駐 CHA +4、SP +5
  if (lrHasSkill(p, 'sk_mage_greater_summon')) {
    d.cha = (d.cha || 0) + 4;
    d.magicDmg += 5;
  }
  // 🔮 法師【空靈大師】：空靈法盾期間 SP +6→+10（額外補 +4）
  if ((p._lrEtherealUntil || 0) > now && lrHasSkill(p, 'sk_mage_ethereal_master')) {
    d.magicDmg += 4;
  }
  // 🗡️ 黑妖【行走加速：最大值】：常駐攻速 +12%、ER +8
  if (lrHasSkill(p, 'sk_dark_walkhaste_max')) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 12;
    d.er += 8;
  }
  // 🗡️ 黑妖【暗隱術：突擊】：常駐攻速 +12%、近命 +8；暗影閃避後 5 秒再加攻速 +18%、近傷 +10
  if (lrHasSkill(p, 'sk_dark_stealth_rush')) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 12;
    d.meleeHit += 8;
    if ((p._lrStealthRushUntil || 0) > now) {
      d.atkSpdPct += 18;
      d.meleeDmg += 10;
    }
  }
  // 🗡️ 黑妖【放逐】：暗影放逐 4 秒期間 ER +40
  if ((p._lrBanishUntil || 0) > now) {
    d.er += 40;
  }

  // --- Phase 7: Dragon Knight (8) + Illusionist (6 incl. 4-Cube Merge) + Warrior (5) ---
  // 🐉 龍騎【堅固記事：獸性】：常駐 AC -3（與堅固記事合計 -8）
  if (lrHasSkill(p, 'sk_dragon_solid_beast')) {
    d.ac -= 3;
  }
  // 🐉 龍騎【堅固記事：野性】：常駐 ER +5（合計 +20）、DR +6（合計 +12）
  if (lrHasSkill(p, 'sk_dragon_solid_wild')) {
    d.er += 5;
    d.dr += 6;
  }
  // 🐉 龍騎【咆嘯】：常駐近距離傷害 +6
  if (lrHasSkill(p, 'sk_dragon_roar')) {
    d.meleeDmg += 6;
  }
  // 🌀 幻術【幻影之紗】團隊光環：全隊 ER +25
  if ((p.buffs && (p.buffs.sk_illu_phantom_veil || 0) > 0) || (typeof _teamAuraHas === 'function' && _teamAuraHas('sk_illu_phantom_veil', p))) {
    d.er += 25;
  }
  // 🌀 幻術【幻覺：天際線】（傳說）：SP +8、魔命 +10、魔爆 +8%，幻覺四增益額外 +25%，且四立方昇華為全隊光環
  if (lrHasSkill(p, 'sk_illu_horizon')) {
    d.magicDmg += 8;
    d.magicHit += 10;
    d.magicCrit = (d.magicCrit || 0) + 8;
    if (p.buffs) {
      if ((p.buffs.sk_illu_ogre || 0) > 0) { d.extraDmg = (d.extraDmg || 0) + 1; d.extraHit = (d.extraHit || 0) + 1; }
      if ((p.buffs.sk_illu_lich || 0) > 0) { d.magicDmg += 1; }
      if ((p.buffs.sk_illu_golem || 0) > 0) { d.ac -= 3; }
      if ((p.buffs.sk_illu_avatar || 0) > 0) { d.extraDmg = (d.extraDmg || 0) + 3; }
      // 🌀 天堂R 四立方進化合併：燃燒→歐吉(+4傷命)、地裂→高崙(AC-8)、衝擊→巫妖(SP+3)、和諧→化身(+8全傷)
      if ((p.buffs.sk_illu_cube_burn || 0) > 0) { d.extraDmg = (d.extraDmg || 0) + 4; d.extraHit = (d.extraHit || 0) + 4; }
      if ((p.buffs.sk_illu_cube_quake || 0) > 0) { d.ac -= 8; }
      if ((p.buffs.sk_illu_cube_shock || 0) > 0) { d.magicDmg += 3; }
      if ((p.buffs.sk_illu_cube_harmony || 0) > 0) { d.extraDmg = (d.extraDmg || 0) + 8; }
    }
  }
  // 🪓 戰士【迅猛雙斧：狂暴】：裝備斧類（單手／雙手鈍器）時攻速 +15%
  if (lrHasSkill(p, 'sk_warrior_dualaxe_fury') && p.eq && p.eq.wpn && typeof getWeaponTags === 'function') {
    let wt = getWeaponTags(p.eq.wpn.id);
    let ot = p.eq.offwpn ? getWeaponTags(p.eq.offwpn.id) : [];
    if (wt.includes('單手鈍器') || wt.includes('雙手鈍器') || ot.includes('單手鈍器')) {
      d.atkSpdPct = (d.atkSpdPct || 0) + 15;
    }
  }
  // 🪓 戰士【殘暴】＆【殘暴：勇士】：期間近傷 +20（勇士 +28、DR +15）
  if (p.buffs && (p.buffs.sk_warrior_brutal || 0) > 0) {
    let isBrutalW = lrHasSkill(p, 'sk_warrior_brutal_warrior');
    d.meleeDmg += isBrutalW ? 28 : 20;
    if (isBrutalW) d.dr += 15;
  }
  // 🪓 戰士【泰坦：巨像】（傳說）：常駐 DR +12
  if (lrHasSkill(p, 'sk_warrior_titan_colossus')) {
    d.dr += 12;
  }

  // --- Phase 8: 一般／進階實用技能（六職 13 招） ---
  // 👑 王族【王者霸氣】：常駐 MR +8（STR/DEX/INT +1 見 lrApplyPhase1Stats）
  if (lrHasSkill(p, 'sk_royal_majestic_aura')) {
    d.mr += 8;
  }
  // 👑 王族【進階呼喚盟友】全隊 5 秒戰吼：全物理傷 +12%（魔傷 +12% 見 lrMagicBonusParams）
  if ((p._lrCallAllyAdvUntil || 0) > now || (typeof player !== 'undefined' && player && p !== player && (player._lrCallAllyAdvUntil || 0) > now)) {
    d.meleeDmgPct = (d.meleeDmgPct || 0) + 12;
    d.rangedDmgPct = (d.rangedDmgPct || 0) + 12;
  }
  // ⚔️ 騎士【增幅防禦：精通】：常駐 DR +6、HP 自然回復 +15
  if (lrHasSkill(p, 'sk_knight_reduction_master')) {
    d.dr += 6;
    d.hpR = (d.hpR || 0) + 15;
  }
  // ⚔️ 騎士【狂暴之力】：依等級近距命中 +1~+7、近距傷害 +2~+8
  if (lrHasSkill(p, 'sk_knight_berserk_power')) {
    let bpStep = Math.min(6, Math.max(0, Math.floor((lv - 68) / 4)));
    d.meleeHit += 1 + bpStep;
    d.meleeDmg += 2 + bpStep;
  }
  // ⚔️ 騎士【卓越劍術】：裝備雙手劍時依等級近距傷害 +2~+8（無視 15% 硬皮見 lrMeleeIgnoreHardPct）
  if (lrHasSkill(p, 'sk_knight_master_sword') && p.eq && p.eq.wpn && typeof getWeaponTags === 'function') {
    let wt = getWeaponTags(p.eq.wpn.id);
    if (wt.includes('雙手劍')) {
      let msStep = Math.min(6, Math.max(0, Math.floor((lv - 70) / 4)));
      d.meleeDmg += 2 + msStep;
    }
  }
  // 🗡️ 黑妖【路西法：命運】：常駐額外 DR +6（總 +18）、ER +6（總 +18）
  if (lrHasSkill(p, 'sk_dark_lucifer_destiny')) {
    d.dr += 6;
    d.er += 6;
  }
  // 🐉 龍騎【覺醒：林德拜爾】：開啟期間依等級 ER +8~+15、攻速 +10%（風抗 +20 在 sk.d、移速 +15% 在 playerMoveDelayMultiplier）
  if (p.buffs && (p.buffs.sk_dragon_awaken_lindvior || 0) > 0) {
    let lvEr = 8 + Math.min(7, Math.max(0, Math.floor((lv - 60) / 4)));
    d.er += lvEr;
    d.atkSpdPct = (d.atkSpdPct || 0) + 10;
  }
  // 🪓 戰士【血腥之斧】：裝備斧類（單手／雙手鈍器）時近距傷害 +4（4% 近戰吸血見 lrMeleeVampPct）
  if (lrHasSkill(p, 'sk_warrior_bloody_axe') && p.eq && p.eq.wpn && typeof getWeaponTags === 'function') {
    let wt = getWeaponTags(p.eq.wpn.id);
    let ot = p.eq.offwpn ? getWeaponTags(p.eq.offwpn.id) : [];
    if (wt.includes('單手鈍器') || wt.includes('雙手鈍器') || ot.includes('單手鈍器')) {
      d.meleeDmg += 4;
    }
  }
}

function lrApplyMhpPct(p) {
  if (!p) return;
  // 👑 王族【盛世】原廠固定最大 HP +500
  if (lrHasSkill(p, 'sk_royal_prime')) {
    p.mhp += 500;
  }
  // ⚔️ 劍士【劍士的加護】（神話）：原廠固定 HP +300 ＋ 最大 HP +15%
  if (lrHasSkill(p, 'sk_fencer_blessing')) {
    p.mhp = Math.floor(p.mhp * 1.15) + 300;
  }
  // ⚔️ 騎士【騎士榮耀】（原廠公式：HP 上限提升 (自身等級 / 4)%）
  if (lrHasSkill(p, 'sk_knight_glory')) {
    let pct = Math.max(10, Math.floor((p.lv || 1) / 4));
    p.mhp = Math.floor(p.mhp * (1 + pct / 100));
  }
  // 🔮 法師【冥想術：超越】：最大 MP +15%
  if (lrHasSkill(p, 'sk_mage_meditation_trans')) {
    p.mmp = Math.floor((p.mmp || 0) * 1.15);
  }
  // 🌀 幻術【潛能】（神話）：最大 HP +18%、最大 MP +18%
  if (lrHasSkill(p, 'sk_illu_potential')) {
    p.mhp = Math.floor(p.mhp * 1.18);
    p.mmp = Math.floor((p.mmp || 0) * 1.18);
  }
  // 🐉 龍騎【堅固記事：獸性】：最大 HP +8%
  if (lrHasSkill(p, 'sk_dragon_solid_beast')) {
    p.mhp = Math.floor(p.mhp * 1.08);
  }
  // 🪓 戰士【泰坦：野獸】：最大 HP +15%
  if (lrHasSkill(p, 'sk_warrior_titan_beast')) {
    p.mhp = Math.floor(p.mhp * 1.15);
  }
  // 🪓 戰士【泰坦：巨像】（傳說）：最大 HP +15%
  if (lrHasSkill(p, 'sk_warrior_titan_colossus')) {
    p.mhp = Math.floor(p.mhp * 1.15);
  }
  // 🪓 戰士【崩壞】（神話）：最大 HP +12%
  if (lrHasSkill(p, 'sk_warrior_demolition')) {
    p.mhp = Math.floor(p.mhp * 1.12);
  }
}

// 2) 全異常抗性加成（供 playerStatusResisted & allyStatusResisted 呼叫）
function _lrTeamHasGraceGlory() {
  if (typeof player !== 'undefined' && player && player.buffs && (player.buffs.sk_royal_grace || 0) > 0 && lrHasSkill(player, 'sk_royal_grace_glory')) return true;
  let al = (typeof player !== 'undefined' && player && player.allies) || [];
  for (let i = 0; i < al.length; i++) {
    let a = al[i];
    if (a && !a._downed && a.buffs && (a.buffs.sk_royal_grace || 0) > 0 && lrHasSkill(a, 'sk_royal_grace_glory')) return true;
  }
  return false;
}

function lrAbnormalHitBonus(ent) {
  if (!ent) return 0;
  let b = 0;
  if (_lrTeamHasGraceGlory()) b += 2;   // 👑 恩典庇護：榮耀 提升技能異常命中
  if (ent.buffs && (ent.buffs.sk_knight_raging_wpn || 0) > 0) {
    b += lrHasSkill(ent, 'sk_knight_raging_aegis') ? 3 : 2;   // ⚔️ 狂暴武器／神盾 提升暈眩與控制命中
  }
  if (lrHasSkill(ent, 'sk_dark_armorbreak_abyss')) b += 3;   // 🗡️ 破壞盔甲：深淵 提升破甲與異常命中
  if (ent.buffs && (ent.buffs.sk_warrior_brutal || 0) > 0 && lrHasSkill(ent, 'sk_warrior_brutal_warrior')) b += 4;   // 🪓 殘暴：勇士 提升控場與暈眩命中
  if (lrHasSkill(ent, 'sk_knight_berserk_power')) b += 2;   // ⚔️ 狂暴之力 提升暈眩與異常控制命中
  return b;
}

function lrMobStunBonusChance(mob) {
  if (!mob) return 0;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  return ((mob._lrShockAssaultUntil || 0) > now) ? 0.15 : 0;
}

function lrMobSlowAddTicks(mob) {
  if (!mob) return 0;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  let base = Math.max(1, Math.floor((mob.atkSpd || 2) * 10));
  if ((mob._lrEnsnareRedUntil || 0) > now) {
    return Math.max(4, Math.round(base * 0.54));   // 🌀 圈套誘捕：紅色警戒 攻速 -35%（間隔 ×1.54）
  }
  if ((mob._lrChaserUntil || 0) > now || (mob._lrBehemothUntil || 0) > now) {
    return Math.max(3, Math.round(base * 0.43));   // 🗡️ 追擊印記 / 🐉 巨獸壓制：攻速 -30%（間隔 ×1.43）
  }
  if ((mob._lrSlowAtkUntil || 0) > now || (mob._lrEnsnareUntil || 0) > now) {
    return Math.max(2, Math.round(base / 3));      // 攻速 -25%（間隔 ×1.33）
  }
  if ((mob._lrAbsBindSlowUntil || 0) > now) {
    return Math.max(2, Math.round(base * 0.25));   // ⚔️ 絕禦之刃：禁錮 攻速 -20%（間隔 ×1.25）
  }
  return 0;
}

function lrDebuffHalveActive(ent) {
  return !!(ent && ((ent.buffs && (ent.buffs.sk_elf_reverse || 0) > 0) || lrHasSkill(ent, 'sk_elf_reverse_mist')));
}

function lrPotionBonusPct(ent) {
  return (lrHasSkill(ent, 'sk_elf_nature_eco') ? 12 : 0) + ((ent && ent.buffs && ent.buffs.sk_elf_water_guard > 0) ? 8 : 0);
}

function lrOnStatusResisted(ent, kind) {
  if (typeof player === 'undefined' || !player || ent !== player || player.dead) return;
  if (!lrHasSkill(player, 'sk_elf_magic_shield_free')) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  if (now < (player._lrMagicShieldFreeCd || 0)) return;
  player._lrMagicShieldFreeCd = now + 20;
  let h = Math.max(1, Math.floor((player.mhp || 100) * 0.03));
  if (player.hp > 0) player.hp = Math.min(player.mhp, player.hp + h);
  if (typeof logCombat === 'function') {
    logCombat(`<span class="font-bold text-amber-300">🛡️【魔法之盾：自由】</span>抵抗異常並自動回復 <b>${h}</b> 點 HP！`, 'heal');
  }
}

function lrStatusResistBonus(ent) {
  if (!ent) return 0;
  let pct = 0;
  if (lrHasSkill(ent, 'sk_royal_majesty')) {
    let bonusSteps = Math.min(8, Math.max(0, Math.floor(((ent.lv || 1) - 80) / 2)));
    pct += 8 + bonusSteps;   // 8% ~ 16%
  }
  if ((ent.buffs && ent.buffs.sk_royal_grace > 0) || (typeof _teamAuraHas === 'function' && _teamAuraHas('sk_royal_grace', ent))) {
    pct += _lrTeamHasGraceGlory() ? 18 : 12;   // 恩典庇護團隊全異常抗性 +12%（榮耀強化至 +18%）
  }
  if (ent.buffs && (ent.buffs.sk_knight_crusader || 0) > 0) {
    pct += 10;               // ⚔️ 騎士【十字軍】期間全異常抗性 +10%
  }
  if (ent.buffs && (ent.buffs.sk_elf_reverse || 0) > 0) {
    pct += lrHasSkill(ent, 'sk_elf_reverse_mist') ? 18 : 12;   // 🏹 妖精【逆轉】+12%（迷霧 +18%）
  }
  if (lrHasSkill(ent, 'sk_elf_magic_shield_free')) {
    pct += 18;               // 🏹 妖精【魔法之盾：自由】常駐全異常抗性 +18%
  }
  if (lrHasSkill(ent, 'sk_elf_inferno')) {
    pct += 10;               // 🏹 妖精【煉獄】全異常抗性 +10%
  }
  // 🔮 法師【聖結界：神聖】：自身聖結界期間 +15%，全隊友共享 +10%
  if (lrHasSkill(ent, 'sk_mage_holy_barrier_sacred') && ent.buffs && ent.buffs.sk_holy_barrier > 0) {
    pct += 15;
  } else if (typeof player !== 'undefined' && player && ent !== player && lrHasSkill(player, 'sk_mage_holy_barrier_sacred') && player.buffs && player.buffs.sk_holy_barrier > 0) {
    pct += 10;
  }
  if (lrHasSkill(ent, 'sk_dark_mrup_destiny')) pct += 8;      // 🗡️ 黑妖【影之防護：命運】全異常抗性 +8%
  if (lrHasSkill(ent, 'sk_illu_mobius')) pct += 12;           // 🌀 幻術【梅比烏斯】全異常抗性 +12%
  if (lrHasSkill(ent, 'sk_illu_horizon')) pct += 12;          // 🌀 幻術【幻覺：天際線】全異常抗性 +12%
  if (lrHasSkill(ent, 'sk_dragon_solid_beast')) pct += 8;     // 🐉 龍騎【堅固記事：獸性】全異常抗性 +8%
  if (lrHasSkill(ent, 'sk_dragon_aurakia')) pct += 14;        // 🐉 龍騎【奧拉奇里亞】全異常抗性 +14%
  if (lrHasSkill(ent, 'sk_warrior_titan_beast')) pct += 12;   // 🪓 戰士【泰坦：野獸】全異常抗性 +12%
  if (ent.buffs && (ent.buffs.sk_warrior_brutal || 0) > 0) {
    pct += lrHasSkill(ent, 'sk_warrior_brutal_warrior') ? 25 : 20;   // 🪓 戰士【殘暴／殘暴：勇士】全異常抗性 +20%/+25%
  }
  if (lrHasSkill(ent, 'sk_fencer_paradox_immune')) pct += 15; // ⚔️ 劍士【悖論：免疫】全異常抗性 +15%
  return pct;
}

// 3) 承受傷害乘數（物理與魔法通用；isMagic / isRanged 區分魔法／遠距專用減免）
function lrDmgTakenMult(ent, isMagic, isRanged) {
  if (!ent) return 1.0;
  let m = 1.0;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  // ⚔️ 騎士【騎士榮耀】：常駐 -6%
  if (lrHasSkill(ent, 'sk_knight_glory')) m *= 0.94;
  // ⚔️ 騎士【強迫暈眩】（神話）：常駐 -10% ＋ 【不屈護盾】期間再 -25%
  if (lrHasSkill(ent, 'sk_knight_force_stun')) {
    m *= 0.90;
    if ((ent._lrGloryShieldUntil || 0) > now) m *= 0.75;
  }
  // 👑 王族【恩典庇護】團隊光環：-6%（恩典庇護：榮耀強化至 -10%）
  if ((ent.buffs && ent.buffs.sk_royal_grace > 0) || (typeof _teamAuraHas === 'function' && _teamAuraHas('sk_royal_grace', ent))) {
    m *= _lrTeamHasGraceGlory() ? 0.90 : 0.94;
  }
  // 👑 王族【威嚴：統治】：常駐承受魔法傷害 -5%（Lv.90 起每 2 級再 -1%，最高 -10%）
  if (isMagic && lrHasSkill(ent, 'sk_royal_majesty_reign')) {
    let mrPct = 5 + Math.min(5, Math.max(0, Math.floor(((ent.lv || 1) - 90) / 2)));
    m *= (1 - mrPct / 100);
  }
  // 👑 王族【勇者聯盟】團隊守護光環：自身 -6% 並每名 HP>30% 存活傭兵再 -2.5%（最高 -16%）；隊友共享 -6%
  if (ent.buffs && (ent.buffs.sk_royal_brave_union || 0) > 0) {
    let healthyAllies = (typeof player !== 'undefined' && ent === player && Array.isArray(player.allies))
      ? player.allies.filter(a => a && !a._downed && (a.curHp || 0) > (a.mhp || 1) * 0.30).length : 0;
    let buPct = 0.06 + Math.min(4, healthyAllies) * 0.025;
    m *= (1 - buPct);
  } else if (typeof _teamAuraHas === 'function' && _teamAuraHas('sk_royal_brave_union', ent)) {
    m *= 0.94;
  }
  // 👑 王族【權威】（傳說爆發 6 秒）：承受全傷害 -25%
  if (ent.buffs && (ent.buffs.sk_royal_authority || 0) > 0) m *= 0.75;
  // 👑 王族【征服者】（神話）：常駐承受全傷害 -8%
  if (lrHasSkill(ent, 'sk_royal_conqueror')) m *= 0.92;
  // ⚔️ 騎士【堅固防護：精通】：常駐承受遠距離傷害 -5%（Lv.90 起每級 -2%，最高 -15%）
  if (isRanged && lrHasSkill(ent, 'sk_knight_solid_master')) {
    let smPct = 5 + Math.min(10, Math.max(0, ((ent.lv || 1) - 90) * 2));
    m *= (1 - smPct / 100);
  }
  // ⚔️ 騎士【狂暴武器：神盾】：常駐承受全傷害 -6%
  if (lrHasSkill(ent, 'sk_knight_raging_aegis')) m *= 0.94;
  // 👑 王族【盛世】：自身常駐 -12%；隊友共享 -8% 盛世護體
  if (lrHasSkill(ent, 'sk_royal_prime')) {
    m *= 0.88;
  } else if (typeof player !== 'undefined' && player && ent !== player && lrHasSkill(player, 'sk_royal_prime')) {
    m *= 0.92;
  }
  // 🏹 妖精【魔力護盾】：常駐 -6% ＋ 觸發魔力護盾期間再 -15%（盔甲進化 -22%）
  if (lrHasSkill(ent, 'sk_elf_mana_shield')) {
    m *= 0.94;
    if ((ent._lrManaShieldUntil || 0) > now) m *= lrHasSkill(ent, 'sk_elf_mana_shield_armor') ? 0.78 : 0.85;
  }
  // 🏹 妖精【精靈守衛】：受擊 30%（被控期間 70%）減免本次傷害 20%
  if (lrHasSkill(ent, 'sk_elf_spirit_guard')) {
    let isCtrl = !!(ent.statuses && (ent.statuses.stun > 0 || ent.statuses.freeze > 0 || ent.statuses.stone > 0 || ent.statuses.paralyze > 0 || ent.statuses.sleep > 0));
    if (Math.random() < (isCtrl ? 0.70 : 0.30)) m *= 0.80;
  }
  // 🏹 妖精【逆轉：迷霧】：常駐承受魔法傷害 -10%
  if (isMagic && lrHasSkill(ent, 'sk_elf_reverse_mist')) m *= 0.90;
  // 🏹 妖精【魔法之盾：自由】（傳說）：常駐承受全傷害 -8%
  if (lrHasSkill(ent, 'sk_elf_magic_shield_free')) m *= 0.92;
  // 🏹 妖精【煉獄】：常駐 -10%
  if (lrHasSkill(ent, 'sk_elf_inferno')) m *= 0.90;
  // 🏹 妖精【榮耀大地】（神話）：常駐 -10%
  if (lrHasSkill(ent, 'sk_elf_glory_earth')) m *= 0.90;
  // 🔮 法師【聖結界(團隊)】光環兜底（已持個人 sk_holy_barrier 時不重複疊加）
  if (!(ent.buffs && (ent.buffs.sk_holy_barrier || 0) > 0) &&
      ((ent.buffs && (ent.buffs.sk_mage_holy_barrier_team || 0) > 0) || (typeof _teamAuraHas === 'function' && _teamAuraHas('sk_mage_holy_barrier_team', ent)))) {
    m *= 0.70;
  }
  // 🔮 法師【聖結界：神聖】：聖結界期間自身額外 -15%、隊友共享 -10%
  if (lrHasSkill(ent, 'sk_mage_holy_barrier_sacred') && ent.buffs && (ent.buffs.sk_holy_barrier > 0 || ent.buffs.sk_mage_holy_barrier_team > 0)) {
    m *= 0.85;
  } else if (typeof player !== 'undefined' && player && ent !== player && lrHasSkill(player, 'sk_mage_holy_barrier_sacred') && player.buffs && (player.buffs.sk_holy_barrier > 0 || player.buffs.sk_mage_holy_barrier_team > 0)) {
    m *= 0.90;
  }
  // 🔮 法師【空靈之圈】空靈法盾（5 秒 -12%；空靈大師 8 秒 -18%）
  if ((ent._lrEtherealUntil || 0) > now) m *= lrHasSkill(ent, 'sk_mage_ethereal_master') ? 0.82 : 0.88;
  // 🔮 法師【永恆】（神話）：常駐 -10%
  if (lrHasSkill(ent, 'sk_mage_eternity')) m *= 0.90;
  // 🗡️ 黑妖【影之防護：命運】：承受魔法傷害額外 -10%
  if (isMagic && lrHasSkill(ent, 'sk_dark_mrup_destiny')) m *= 0.90;
  // 🗡️ 黑妖【路西法】（傳說）：承受全傷害 -10%
  if (lrHasSkill(ent, 'sk_dark_lucifer')) m *= 0.90;
  // 🗡️ 黑妖【放逐】（傳說）：4 秒暗影放逐承受全傷害 -45%
  if ((ent._lrBanishUntil || 0) > now) m *= 0.55;
  // 🗡️ 黑妖【復仇】（神話）：承受全傷害 -10%
  if (lrHasSkill(ent, 'sk_dark_avenger')) m *= 0.90;
  // 🌀 幻術【梅比烏斯】（傳說）：常駐全傷 -8%，承受遠距傷害依原廠公式再減免 9% ~ 15%
  if (lrHasSkill(ent, 'sk_illu_mobius')) {
    m *= 0.92;
    if (isRanged) {
      let mobiusRangedPct = 9 + Math.min(6, Math.max(0, Math.floor(((ent.lv || 1) - 85) / 2)));
      m *= (1 - mobiusRangedPct / 100);
    }
  }
  // 🌀 幻術【潛能】（神話）：承受全傷害 -10%
  if (lrHasSkill(ent, 'sk_illu_potential')) m *= 0.90;
  // 🌀 幻術【幻影之紗】團隊光環：承受魔法傷害 -20%
  if (isMagic && ((ent.buffs && (ent.buffs.sk_illu_phantom_veil || 0) > 0) || (typeof _teamAuraHas === 'function' && _teamAuraHas('sk_illu_phantom_veil', ent)))) {
    m *= 0.80;
  }
  // 🐉 龍騎【堅固記事】：承受遠距物理傷害 -8%
  if (!isMagic && isRanged && lrHasSkill(ent, 'sk_dragon_solid_carriage')) m *= 0.92;
  // 🐉 龍騎【堅固記事：野性】：承受物理與遠距傷害再 -8%
  if (!isMagic && lrHasSkill(ent, 'sk_dragon_solid_wild')) m *= 0.92;
  // 🐉 龍騎【奧拉奇里亞】（傳說）：承受全傷害 -10%
  if (lrHasSkill(ent, 'sk_dragon_aurakia')) m *= 0.90;
  // 🐉 龍騎【哈爾巴斯】（神話）：承受全傷害 -12%
  if (lrHasSkill(ent, 'sk_dragon_halpas')) m *= 0.88;
  // 🪓 戰士【殘暴】：期間承受全傷害 -8%
  if (ent.buffs && (ent.buffs.sk_warrior_brutal || 0) > 0) m *= 0.92;
  // 🪓 戰士【泰坦：野獸】：承受物理傷害 -10%；遭 2 名以上敵人圍攻時額外再 -10%
  if (!isMagic && lrHasSkill(ent, 'sk_warrior_titan_beast')) {
    m *= 0.90;
    let aliveMobCnt = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs))
      ? mapState.mobs.filter(x => x && x.curHp > 0 && !x._dead).length : 0;
    if (aliveMobCnt >= 2) m *= 0.90;
  }
  // 🪓 戰士【泰坦：巨像】（傳說）：常駐承受全傷害 -8%
  if (lrHasSkill(ent, 'sk_warrior_titan_colossus')) m *= 0.92;
  // 🪓 戰士【崩壞】（神話）：承受全傷害 -10%
  if (lrHasSkill(ent, 'sk_warrior_demolition')) m *= 0.90;
  // 🪓 戰士【詭譎】（神話戰吼 6 秒）：承受全傷害 -25%
  if (ent.buffs && (ent.buffs.sk_warrior_deception || 0) > 0) m *= 0.75;
  // ⚔️ 劍士【悖論：免疫】（傳說）：承受全傷害 -8%
  if (lrHasSkill(ent, 'sk_fencer_paradox_immune')) m *= 0.92;
  // ⚔️ 劍士【劍士的加護】（神話）：承受全傷害 -12%
  if (lrHasSkill(ent, 'sk_fencer_blessing')) m *= 0.88;
  return m;
}

// 3b) 🏹 妖精【魔力護盾】瀕危 MP 代償吸收傷害（原廠 sp134：以 MP 代替 HP 消耗並展開減傷護盾）
function lrApplyManaShield(dmg) {
  if (typeof player === 'undefined' || !player || player.dead || dmg <= 0) return dmg;
  if (!lrHasSkill(player, 'sk_elf_mana_shield')) return dmg;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  let dangerHp = (player.hp - dmg) < (player.mhp || 1) * 0.25 || dmg >= player.hp;
  if (!dangerHp || (player.mp || 0) < 30) return dmg;
  let absorbCap = lrHasSkill(player, 'sk_elf_mana_shield_armor') ? 0.65 : 0.50;
  let maxAbsorb = Math.floor(dmg * absorbCap);
  let mpAvail = Math.floor(player.mp * 0.60);   // 保留至少 40% MP 維持作戰
  let mpNeed = Math.min(mpAvail, Math.ceil(maxAbsorb / 2.5));
  if (mpNeed <= 0) return dmg;
  let absorbed = Math.min(maxAbsorb, Math.floor(mpNeed * 2.5));
  player.mp = Math.max(0, player.mp - mpNeed);
  player._lrManaShieldUntil = now + 40;
  if (typeof playSelfFx === 'function') { try { playSelfFx('魔力護盾'); } catch(e){} }
  if (typeof logCombat === 'function' && now >= (player._lrManaShieldLogCd || 0)) {
    player._lrManaShieldLogCd = now + 30;
    logCombat(`<span class="font-bold text-sky-300">🛡️【魔力護盾】</span>消耗 ${mpNeed} MP 代償吸收 ${absorbed} 點傷害，並展開 4 秒減傷護盾！`, 'player-special');
  }
  return Math.max(1, dmg - absorbed);
}

// 4) 近戰物理硬皮穿透點數（硬皮 2.0：併入 getEntityPersistentHardPen 職業 E 群組）
function lrMeleeIgnoreHardPct(ent) {
  if (!ent) return 0;
  let pts = 0;
  if (lrHasSkill(ent, 'sk_knight_force_stun')) pts += 6;
  if (lrHasSkill(ent, 'sk_knight_master_sword') && ent.eq && ent.eq.wpn && typeof getWeaponTags === 'function') {
    if (getWeaponTags(ent.eq.wpn.id).includes('雙手劍')) pts += 9;
  }
  if (lrHasSkill(ent, 'sk_dark_armorbreak_destiny')) pts += 10;
  if (lrHasSkill(ent, 'sk_dark_armorbreak_abyss')) pts += 7;   // 合計 +17
  if (lrHasSkill(ent, 'sk_dragon_halpas')) pts += 15;
  if (lrHasSkill(ent, 'sk_warrior_outlaw_abs')) pts += 16;
  return pts;
}

// 4b) 近戰生命吸取百分比（🪓 戰士【血腥之斧】：持斧類武器近戰普攻 4% 吸血）
function lrMeleeVampPct(ent, wpn, isRanged) {
  if (!ent || isRanged || !lrHasSkill(ent, 'sk_warrior_bloody_axe')) return 0;
  if (!ent.eq || !ent.eq.wpn || typeof getWeaponTags !== 'function') return 0;
  let wt = getWeaponTags(ent.eq.wpn.id);
  let ot = ent.eq.offwpn ? getWeaponTags(ent.eq.offwpn.id) : [];
  if (wt.includes('單手鈍器') || wt.includes('雙手鈍器') || ot.includes('單手鈍器')) return 0.04;
  return 0;
}

// 5) 怪物身上天堂R 易傷減益乘數（全 9 職共用）
function lrMobVulnerabilityMult(mob, isPhys, isRanged) {
  if (!mob) return 1.0;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  let mult = 1.0;
  if (isPhys && (mob._lrAbsBrokenUntil || 0) > now) mult *= (mob._lrAbsBrokenBind ? 1.18 : 1.12);
  if (isPhys && (mob._lrShockAssaultUntil || 0) > now) mult *= 1.12;
  if (isPhys && (mob._lrForceStunBrokenUntil || 0) > now) mult *= (mob._lrForceStunUlt ? 1.24 : 1.16);
  else if (isPhys && (mob._lrStunArmorBreakUntil || 0) > now) mult *= 1.10;
  if (isPhys && (mob._lrArmorBreakDestinyUntil || 0) > now) mult *= (mob._lrArmorBreakAbyss ? 1.26 : 1.18);
  if (isPhys && (mob._lrAvengerUntil || 0) > now) mult *= 1.16;
  if (isPhys && (mob._lrEclipseUntil || 0) > now) mult *= 1.12;
  if (isPhys && (mob._lrChaserUntil || 0) > now) mult *= 1.15;
  if (isPhys && (mob._lrDragonDestroyUntil || 0) > now) mult *= (mob._lrDragonDestroyRuin ? 1.24 : 1.16);
  if (isPhys && (mob._lrHunterMarkUntil || 0) > now) mult *= 1.12;
  if (isPhys && (mob._lrTempestUntil || 0) > now) mult *= 1.15;
  if (isPhys && isRanged && (mob._lrPreciseArrowUntil || 0) > now) mult *= 1.15;
  if (!isPhys && (mob._lrNemesisUntil || 0) > now) mult *= 1.16;
  if (!isPhys && (mob._lrEnsnareUntil || 0) > now) mult *= (mob._lrEnsnareRed ? 1.18 : 1.12);
  if ((mob._lrEmpireUntil || 0) > now) mult *= 1.14;
  if ((mob._lrEmpireOverloadUntil || 0) > now || (mob.st && mob.st.stun > 0 && typeof player !== 'undefined' && lrHasSkill(player, 'sk_royal_empire_overload'))) mult *= 1.10;
  if ((mob._lrSoulShackleUntil || 0) > now) mult *= 1.14;
  if ((mob._lrEternityUntil || 0) > now) mult *= 1.18;
  if ((mob._lrSkullContUntil || 0) > now) mult *= 1.14;
  if ((mob._lrOsirisUntil || 0) > now) mult *= 1.18;
  if ((mob._lrBehemothUntil || 0) > now) mult *= 1.15;
  if ((mob._lrThunderBraveUntil || 0) > now) mult *= 1.14;
  if ((mob._lrDemoBrokenUntil || 0) > now) mult *= 1.18;
  if (mob.st && (mob.st.terror > 0 || mob.st.doom > 0) && typeof player !== 'undefined' && lrHasSkill(player, 'sk_dragon_destroy_ruin')) mult *= 1.08;
  return mult;
}

// 6) 怪物受帝國威攝／暴君處決／精準破防／撕裂護甲／日蝕命中懲罰
function lrMobHitPenalty(mob) {
  if (!mob) return 0;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  let pen = 0;
  if ((mob._lrEmpireUntil || 0) > now) pen += 6;
  if ((mob._lrTyrantUntil || 0) > now) pen += 4;
  if ((mob._lrPreciseArrowUntil || 0) > now) pen += 5;
  if ((mob._lrDragonDestroyUntil || 0) > now) pen += (mob._lrDragonDestroyRuin ? 9 : 5);
  if (mob.st && (mob.st.terror > 0 || mob.st.doom > 0) && typeof player !== 'undefined' && lrHasSkill(player, 'sk_dragon_destroy_ruin')) pen += 3;
  if ((mob._lrEclipseUntil || 0) > now) pen += 8;
  return pen;
}

// 7) 騎士反擊屏障進化參數（精通＋萬能＋十字軍）
function lrCounterBarrierParams(ent) {
  let bonusRate = 0;
  let dmgMult = 1.0;
  let flatBonus = 0;
  let stunImmune = false;
  let healPct = 0;
  let superX2Chance = 0;
  if (lrHasSkill(ent, 'sk_knight_cb_veteran')) {
    bonusRate += 0.12;
    dmgMult *= 1.25;
  }
  if (lrHasSkill(ent, 'sk_knight_cb_master')) {
    dmgMult *= 1.45;
    stunImmune = true;
    healPct = 0.02;
    superX2Chance = 0.25;
  }
  if (ent && ent.buffs && (ent.buffs.sk_knight_crusader || 0) > 0) {
    bonusRate += 0.15;
    flatBonus += 80;
  }
  return { bonusRate, dmgMult, flatBonus, stunImmune, healPct, superX2Chance };
}

// 7b) 法師施法減耗／進化強化與命中／收尾鉤子
function lrMpCostMult(ent, sk) {
  if (!ent) return 1.0;
  return lrHasSkill(ent, 'sk_mage_holydash_evo') ? 0.85 : 1.0;
}

function lrMagicBonusParams(ent, skId, sk) {
  let ignoreMrPct = 0, bonusCrit = 0, dmgMult = 1.0;
  if (skId === 'sk_disintegrate' && lrHasSkill(ent, 'sk_mage_disintegrate_nemesis')) {
    ignoreMrPct += 25;
    bonusCrit += 15;
    dmgMult *= 1.35;
  }
  if (skId === 'sk_mage_ethereal_circle' && lrHasSkill(ent, 'sk_mage_ethereal_master')) {
    ignoreMrPct += 20;
    dmgMult *= 1.35;
  }
  if (skId === 'sk_dragon_deathlightning' && lrHasSkill(ent, 'sk_dragon_deathlightning_brave')) {
    ignoreMrPct += 20;
    bonusCrit += 15;
    dmgMult *= 1.40;
  }
  if (lrHasSkill(ent, 'sk_illu_impact')) {
    ignoreMrPct += 15;
  }
  if (lrHasSkill(ent, 'sk_illu_soul_destroy')) {
    ignoreMrPct += 15;
    dmgMult *= 1.14;
  }
  if (ent && ent.buffs && (ent.buffs.sk_royal_authority || 0) > 0) {
    dmgMult *= 1.15;   // 👑 王族【權威】6 秒全傷害 +15%
  }
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  if ((ent && (ent._lrCallAllyAdvUntil || 0) > now) || (typeof player !== 'undefined' && player && ent !== player && (player._lrCallAllyAdvUntil || 0) > now)) {
    dmgMult *= 1.12;   // 👑 王族【進階呼喚盟友】全隊 5 秒全傷害 +12%
  }
  return { ignoreMrPct, bonusCrit, dmgMult };
}

// 7c) 🪓 戰士泰坦／反擊倍率與回血（狂暴 ×1.35、巨像 ×1.30＋回 2% HP、詭譎 6 秒 ×1.50）
function lrTitanCounterParams(ent) {
  let mult = 1.0, healPct = 0;
  if (lrHasSkill(ent, 'sk_warrior_titan_fury')) mult *= 1.35;
  if (lrHasSkill(ent, 'sk_warrior_titan_colossus')) { mult *= 1.30; healPct += 0.02; }
  if (ent && ent.buffs && (ent.buffs.sk_warrior_deception || 0) > 0) mult *= 1.50;
  return { mult, healPct };
}

// 7d) 🌀 幻術【靈魂毀滅】法術／奇古獸爆擊回復 2% 最大 MP
function lrOnMagicOrQiguCrit(ent) {
  if (typeof player === 'undefined' || !player || ent !== player || player.dead) return;
  if (!lrHasSkill(player, 'sk_illu_soul_destroy')) return;
  let gain = Math.max(1, Math.floor((player.mmp || 50) * 0.02));
  player.mp = Math.min(player.mmp, player.mp + gain);
}

// 7e) 🌀 幻術【幻覺：天際線】四立方全隊光環合併（供 teamIlluAura / teamAcBonus 對隊友生效，避免與施法者自身雙算）
function lrTeamCubeHorizonAura(forWho) {
  let ed = 0, eh = 0, md = 0, ac = 0;
  let sources = [];
  if (typeof player !== 'undefined' && player && !player.dead) sources.push(player);
  if (typeof player !== 'undefined' && player && Array.isArray(player.allies)) {
    player.allies.forEach(a => { if (a && !a._downed) sources.push(a); });
  }
  let hasBurn = false, hasQuake = false, hasShock = false, hasHarm = false;
  for (let i = 0; i < sources.length; i++) {
    let s = sources[i];
    if (!s || s === forWho || !lrHasSkill(s, 'sk_illu_horizon') || !s.buffs) continue;
    if ((s.buffs.sk_illu_cube_burn || 0) > 0) hasBurn = true;
    if ((s.buffs.sk_illu_cube_quake || 0) > 0) hasQuake = true;
    if ((s.buffs.sk_illu_cube_shock || 0) > 0) hasShock = true;
    if ((s.buffs.sk_illu_cube_harmony || 0) > 0) hasHarm = true;
  }
  let selfHasHor = forWho && lrHasSkill(forWho, 'sk_illu_horizon') && forWho.buffs;
  if (hasBurn && !(selfHasHor && (forWho.buffs.sk_illu_cube_burn || 0) > 0)) { ed += 4; eh += 4; }
  if (hasQuake && !(selfHasHor && (forWho.buffs.sk_illu_cube_quake || 0) > 0)) { ac += 8; }
  if (hasShock && !(selfHasHor && (forWho.buffs.sk_illu_cube_shock || 0) > 0)) { md += 3; }
  if (hasHarm && !(selfHasHor && (forWho.buffs.sk_illu_cube_harmony || 0) > 0)) { ed += 8; }
  return { ed, eh, md, ac };
}

// 7f) 🪓 戰士神話【詭譎】施放鉤子：全場強制嘲諷拉滿仇恨保護隊友＋3 秒封魔靜默壓制
function lrOnWarriorDeceptionCast() {
  if (typeof player === 'undefined' || !player || player.dead) return;
  if (typeof mapState === 'undefined' || !Array.isArray(mapState.mobs)) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  let cnt = 0;
  mapState.mobs.forEach(m => {
    if (!m || m.curHp <= 0 || m._dead) return;
    if (typeof ironGuardTaunt === 'function') ironGuardTaunt(m, player);
    if (m._ironGuardTaunt) m._ironGuardTaunt.until = Math.max(m._ironGuardTaunt.until || 0, now + 60);
    if (!m.st && typeof newMobStatus === 'function') m.st = newMobStatus();
    if (m.st) m.st.vacuum = Math.max(m.st.vacuum || 0, 30);
    cnt++;
  });
  if (cnt > 0 && typeof logCombat === 'function') {
    logCombat(`<span class="font-bold c-mythic">🪓【詭譎・神話戰吼】</span>震懾全場 ${cnt} 名敵人！強制鎖定仇恨保護隊友並封魔壓制 3 秒，自身展開 6 秒【詭譎狂怒】（減傷 -25%、泰坦／反擊傷害 ×1.5）！`, 'player-special');
  }
}

function lrOnMagicHit(t, skId, sk, totalDmg) {
  if (!t || t.curHp <= 0 || typeof player === 'undefined' || !player) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  if (skId === 'sk_disintegrate' && lrHasSkill(player, 'sk_mage_disintegrate_nemesis')) {
    t._lrNemesisUntil = now + 60;
  }
  if (skId === 'sk_mage_eternity') {
    t._lrEternityUntil = now + 60;
    if (Math.random() < 0.35 && typeof applyMobStatus === 'function') {
      applyMobStatus(t, { kind: 'stun', pbase: 60, dur: 3, hitOff: 3 }, sk.n);
    }
  }
  if (skId === 'sk_dark_armorbreak' && (lrHasSkill(player, 'sk_dark_armorbreak_destiny') || lrHasSkill(player, 'sk_dark_armorbreak_abyss'))) {
    let isAbyss = lrHasSkill(player, 'sk_dark_armorbreak_abyss');
    t._lrArmorBreakDestinyUntil = now + (isAbyss ? 120 : 100);
    t._lrArmorBreakAbyss = isAbyss;
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold text-purple-300">🗡️【${isAbyss ? '破壞盔甲：深淵' : '破壞盔甲：命運'}】</span>對 <span class="${getMobColor(t.lv)}">${t.n}</span> 追加 ${isAbyss ? '12' : '10'} 秒【${isAbyss ? '深淵破甲' : '命運破甲'}】（承受物理傷害 +${isAbyss ? '26' : '18'}%）！`, 'player-special');
    }
  }
  if (skId === 'sk_dragon_deathlightning' && lrHasSkill(player, 'sk_dragon_deathlightning_brave')) {
    t._lrThunderBraveUntil = now + 60;
    if (Math.random() < 0.25 && typeof applyMobStatus === 'function') {
      applyMobStatus(t, { kind: 'stun', pbase: 56, dur: 3, hitOff: 3 }, '奪命之雷：勇猛');
    }
  }
}

function lrOnMagicCastFinish(skId, sk) {
  if (typeof player === 'undefined' || !player || player.dead) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  if (skId === 'sk_mage_ethereal_circle') {
    let isMaster = lrHasSkill(player, 'sk_mage_ethereal_master');
    player._lrEtherealUntil = now + (isMaster ? 80 : 50);
    if (typeof calcStats === 'function') calcStats();
    if (typeof playSelfFx === 'function') { try { playSelfFx('空靈法盾'); } catch(e){} }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold text-purple-300">🔮【${isMaster ? '空靈大師・空靈法盾' : '空靈之圈・空靈法盾'}】</span>獲得 ${isMaster ? '8 秒承受傷害 -18%、SP +10' : '5 秒承受傷害 -12%、SP +6'}！`, 'player-special');
    }
  }
}

// 8) 騎士神話【不屈護盾】、王族神話【盛世・盛世威光反震】＆ 妖精傳說【煉獄烈焰反擊】受擊觸發鉤子
function lrOnPlayerDamaged(mob, dmg) {
  if (typeof player === 'undefined' || !player || player.dead || dmg <= 0) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;


  // ⚔️ 騎士神話《強迫暈眩》：HP 跌破 40%（終極 50%）自動展開 5 秒【不屈護盾】（CD 25 秒）
  let _gloryThr = lrHasSkill(player, 'sk_knight_force_stun_ult') ? 0.50 : 0.40;
  if (lrHasSkill(player, 'sk_knight_force_stun') && player.hp > 0 && player.hp < (player.mhp || 1) * _gloryThr && now >= (player._lrGloryCdUntil || 0)) {
    player._lrGloryShieldUntil = now + 50;
    player._lrGloryCdUntil = now + 250;
    let instantHeal = Math.max(1, Math.floor((player.mhp || 100) * 0.05));
    player.hp = Math.min(player.mhp, player.hp + instantHeal);
    if (typeof playSelfFx === 'function') { try { playSelfFx('不屈護盾'); } catch(e){} }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold c-mythic">🛡️【騎士神話・不屈護盾】</span>危機啟動！5 秒內承受傷害 -25% 並立即回復 ${instantHeal} 點 HP！`, 'player-special');
    }
  }

  // 🏹 妖精傳說《煉獄》（＆《煉獄：帕格立歐》×1.35 全場擴散）：受擊 30% 觸發【煉獄烈焰反擊】（CD 2 秒）
  if (lrHasSkill(player, 'sk_elf_inferno') && mob && mob.curHp > 0 && !mob._dead && now >= (player._lrInfernoCdUntil || 0) && Math.random() < 0.30) {
    player._lrInfernoCdUntil = now + 20;
    let isPaagrio = lrHasSkill(player, 'sk_elf_inferno_paagrio');
    let statAtk = ((player.d && (Math.max(player.d.meleeDmg || 0, player.d.rangedDmg || 0) + (player.d.extraDmg || 0) + (player.d.magicDmg || 0))) || 20);
    let baseInf = (dmg * 0.85 + statAtk * 2.8) * (isPaagrio ? 1.35 : 1.0);
    let infTargets = isPaagrio && typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)
      ? mapState.mobs.filter(x => x && x.curHp > 0 && !x._dead) : [mob];
    if (!infTargets.length) infTargets = [mob];
    let totalInf = 0;
    infTargets.forEach(m => {
      let infDmg = Math.max(40, Math.floor(baseInf * (typeof fragileMult === 'function' ? fragileMult(m) : 1)));
      m.curHp -= infDmg;
      m.justHit = 'fire';
      totalInf += infDmg;
      if (typeof mobWake === 'function') mobWake(m);
      if (typeof playSpellFx === 'function') { try { playSpellFx('煉獄烈焰反擊', m); } catch(e){} }
      if (m.curHp <= 0) {
        let mIdx = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) ? mapState.mobs.findIndex(x => x && x.uid === m.uid) : -1;
        if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
      }
    });
    if (typeof logCombat === 'function') {
      logCombat(isPaagrio
        ? `<span class="font-bold text-orange-400">🔥【煉獄：帕格立歐】</span>火神烈焰席捲全場 ${infTargets.length} 名敵人，共造成 <b>${totalInf}</b> 點烈焰反擊傷害！`
        : `<span class="font-bold text-orange-400">🔥【煉獄・烈焰反擊】</span>反噬 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 <b>${totalInf}</b> 點火焰反擊傷害！`, 'player-special');
    }
    if (typeof renderMobs === 'function') renderMobs();
  }

  // 👑 王族神話《盛世》：受擊 25% 觸發【盛世威光】全場神聖反震（CD 2 秒）
  if (lrHasSkill(player, 'sk_royal_prime') && now >= (player._lrImperialCdUntil || 0) && Math.random() < 0.25) {
    player._lrImperialCdUntil = now + 20;
    let liveMobs = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs))
      ? mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead)
      : (mob && mob.curHp > 0 ? [mob] : []);
    if (liveMobs.length) {
      let baseRef = Math.max(30, Math.floor((player.mhp || 100) * 0.03 + ((player.d && (player.d.meleeDmg + player.d.extraDmg)) || 0) * 1.5));
      let hitCnt = 0, totalRef = 0;
      liveMobs.forEach(m => {
        let dVal = Math.max(1, Math.floor(baseRef * (typeof fragileMult === 'function' ? fragileMult(m) : 1)));
        m.curHp -= dVal;
        m.justHit = 'holy';
        if (typeof mobWake === 'function') mobWake(m);
        if (typeof playSpellFx === 'function') { try { playSpellFx('盛世威光', m); } catch(e){} }
        hitCnt++; totalRef += dVal;
        if (m.curHp <= 0) {
          let mIdx = mapState.mobs.findIndex(x => x && x.uid === m.uid);
          if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
        }
      });
      if (typeof logCombat === 'function') {
        logCombat(`<span class="font-bold c-mythic">👑【盛世・盛世威光】</span>王室聖光震盪 ${hitCnt} 名敵人，共造成 ${totalRef} 點神聖反震傷害！`, 'player-special');
      }
      if (typeof renderMobs === 'function') renderMobs();
    }
  }

  // 🗡️ 黑妖傳說《路西法》（＆《路西法：命運》觸發率 25%→35%、回復 3%→5%）：受擊觸發【暗影再生】（CD 3 秒）
  let _luciferDest = lrHasSkill(player, 'sk_dark_lucifer_destiny');
  if (lrHasSkill(player, 'sk_dark_lucifer') && player.hp > 0 && now >= (player._lrLuciferCdUntil || 0) && Math.random() < (_luciferDest ? 0.35 : 0.25)) {
    player._lrLuciferCdUntil = now + 30;
    let lHeal = Math.max(1, Math.floor((player.mhp || 100) * (_luciferDest ? 0.05 : 0.03)));
    player.hp = Math.min(player.mhp, player.hp + lHeal);
    if (typeof playSelfFx === 'function') { try { playSelfFx('路西法暗影再生'); } catch(e){} }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold text-purple-300">🦇【${_luciferDest ? '路西法：命運' : '路西法'}・暗影再生】</span>吸收暗影之力回復 <b>${lHeal}</b> 點 HP！`, 'player-special');
    }
  }

  // 🗡️ 黑妖傳說《放逐》：HP 跌破 30% 自動進入 4 秒【暗影放逐】（減傷 -45%、ER +40、瞬回 15% HP，CD 30 秒）
  if (lrHasSkill(player, 'sk_dark_banish') && player.hp > 0 && player.hp < (player.mhp || 1) * 0.30 && now >= (player._lrBanishCdUntil || 0)) {
    player._lrBanishUntil = now + 40;
    player._lrBanishCdUntil = now + 300;
    let bHeal = Math.max(1, Math.floor((player.mhp || 100) * 0.15));
    player.hp = Math.min(player.mhp, player.hp + bHeal);
    if (typeof calcStats === 'function') calcStats();
    if (typeof playSelfFx === 'function') { try { playSelfFx('暗影放逐'); } catch(e){} }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold text-purple-300">🌑【放逐・暗影放逐】</span>危機觸發！4 秒承受傷害 -45%、ER +40 並立即回復 <b>${bHeal}</b> 點 HP！`, 'player-special');
    }
  }

  // 🐉 龍騎神話《哈爾巴斯》：受擊 28% 觸發原廠 sp244【闇龍鎖鏈反擊】（1.9× 鎖鏈反擊＋回復 3% HP，CD 2 秒）
  if (lrHasSkill(player, 'sk_dragon_halpas') && mob && mob.curHp > 0 && !mob._dead && now >= (player._lrHalpasCdUntil || 0) && Math.random() < 0.28) {
    player._lrHalpasCdUntil = now + 20;
    let wpn = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
    let dice = (wpn && !wpn.isBow && !wpn.ranged) ? (mob.s === 'L' ? wpn.dmgL : wpn.dmgS) : 14;
    let prevIgn = player._lrTempIgnoreHard || 0;
    player._lrTempIgnoreHard = Math.max(prevIgn, 25);
    let hRes;
    try { hRes = typeof getPhysicalDmg === 'function' ? getPhysicalDmg(dice, mob, wpn || { dmgS: 14, dmgL: 14 }, null, false, true, true, false) : { dmg: 120 }; }
    finally { player._lrTempIgnoreHard = prevIgn; }
    let hDmg = Math.max(40, Math.floor((hRes.dmg || 80) * 1.9));
    mob.curHp -= hDmg;
    mob.justHit = 'fire';
    if (typeof mobWake === 'function') mobWake(mob);
    if (typeof playSpellFx === 'function') { try { playSpellFx('哈爾巴斯反擊', mob); } catch(e){} }
    let hHeal = Math.max(1, Math.floor((player.mhp || 100) * 0.03));
    if (player.hp > 0) player.hp = Math.min(player.mhp, player.hp + hHeal);
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold c-mythic">🐉【哈爾巴斯・闇龍鎖鏈反擊】</span>鎖鏈反斬 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 <b>${hDmg}</b> 點傷害並回復 ${hHeal} HP！`, 'player-special');
    }
    if (mob.curHp <= 0) {
      let mIdx = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) ? mapState.mobs.findIndex(x => x && x.uid === mob.uid) : -1;
      if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
    } else if (typeof renderMobs === 'function') {
      renderMobs();
    }
  }

  // 🪓 戰士神話《崩壞》：受擊 30% 觸發【本能反擊】（暈眩中仍可發動 1.6× 反擊並回復 3% HP，CD 2 秒；詭譎狂怒期間 ×1.50）
  if (lrHasSkill(player, 'sk_warrior_demolition') && mob && mob.curHp > 0 && !mob._dead && now >= (player._lrDemoCdUntil || 0) && Math.random() < 0.30) {
    player._lrDemoCdUntil = now + 20;
    let wpn = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
    let dice = (wpn && !wpn.isBow && !wpn.ranged) ? (mob.s === 'L' ? wpn.dmgL : wpn.dmgS) : 14;
    let dRes = typeof getPhysicalDmg === 'function' ? getPhysicalDmg(dice, mob, wpn || { dmgS: 14, dmgL: 14 }, null, false, true, true, false) : { dmg: 100 };
    let decMul = (player.buffs && (player.buffs.sk_warrior_deception || 0) > 0) ? 1.50 : 1.0;
    let dDmg = Math.max(40, Math.floor((dRes.dmg || 80) * 1.6 * decMul));
    mob.curHp -= dDmg;
    mob.justHit = 'phys';
    if (typeof mobWake === 'function') mobWake(mob);
    if (typeof playSpellFx === 'function') { try { playSpellFx('崩壞反擊', mob); } catch(e){} }
    let dHeal = Math.max(1, Math.floor((player.mhp || 100) * 0.03));
    if (player.hp > 0) player.hp = Math.min(player.mhp, player.hp + dHeal);
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold c-mythic">🪓【崩壞・本能反擊】</span>無懼控場本能反劈 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 <b>${dDmg}</b> 點傷害並回復 ${dHeal} HP！`, 'player-special');
    }
    if (mob.curHp <= 0) {
      let mIdx = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) ? mapState.mobs.findIndex(x => x && x.uid === mob.uid) : -1;
      if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
    } else if (typeof renderMobs === 'function') {
      renderMobs();
    }
  }
}

// 8b) 👑 王族第二神話《征服者》：受近戰攻擊 22% 完全閃避並發動 2.2× 反擊＋25% 暈眩 2 秒（CD 2 秒）
function lrTryConquerorDodgeCounter(mob, idx) {
  if (typeof player === 'undefined' || !player || player.dead || !mob || mob.curHp <= 0 || mob._dead) return false;
  if (!lrHasSkill(player, 'sk_royal_conqueror')) return false;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  if (now < (player._lrConqCdUntil || 0)) return false;
  if (Math.random() >= 0.22) return false;
  player._lrConqCdUntil = now + 20;
  let wpn = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
  let dice = (wpn && !wpn.isBow && !wpn.ranged) ? (mob.s === 'L' ? wpn.dmgL : wpn.dmgS) : 14;
  let res = typeof getPhysicalDmg === 'function' ? getPhysicalDmg(dice, mob, wpn || { dmgS: 14, dmgL: 14 }, null, false, true, true, false) : { dmg: 120 };
  let cDmg = Math.max(40, Math.floor((res.dmg || 80) * 2.2));
  mob.curHp -= cDmg;
  mob.justHit = 'holy';
  if (typeof mobWake === 'function') mobWake(mob);
  if (typeof playSpellFx === 'function') { try { playSpellFx('征服者反擊', mob); } catch(e){} }
  let stunNote = '';
  if (mob.curHp > 0 && Math.random() < (0.25 + lrMobStunBonusChance(mob)) && typeof applyMobStatus === 'function') {
    applyMobStatus(mob, { kind: 'stun', pbase: 58, dur: 2, hitOff: 3 }, '征服者');
    stunNote = '（嘗試震懾暈眩 2 秒）';
  }
  if (typeof logCombat === 'function') {
    logCombat(`<span class="font-bold c-mythic">👑【征服者・閃避反擊】</span>完美閃避攻擊並反斬 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 <b>${cDmg}</b> 點傷害${stunNote}！`, 'player-special');
  }
  if (mob.curHp <= 0) {
    let mIdx = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) ? mapState.mobs.findIndex(x => x && x.uid === mob.uid) : idx;
    if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
  } else if (typeof renderMobs === 'function') {
    renderMobs();
  }
  return true;
}

// 8c) ⚔️🗡️ 近戰普攻命中觸發鉤子：劍士《肆虐：爆發》、黑妖《影之侵襲》、黑妖神話《暗影之足：追擊者》滿血首擊追斬
function lrOnPlayerMeleeHit(target, baseDmg, wasFullHp, hitRes) {
  if (typeof player === 'undefined' || !player || player.dead || !target || target.curHp <= 0 || target._dead || !(baseDmg > 0)) return;
  if (lrHasSkill(player, 'sk_fencer_rage_burst') && player.buffs && (player.buffs.sk_fencer_rage || 0) > 0 && Math.random() < 0.18) {
    let waveDmg = Math.max(1, Math.floor(baseDmg * 1.35));
    target.curHp -= waveDmg;
    target.justHit = 'fire';
    if (typeof mobWake === 'function') mobWake(target);
    if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, waveDmg);
    if (typeof playSpellFx === 'function') { try { playSpellFx('肆虐：爆發', target); } catch(e){} }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold text-emerald-300">⚔️【肆虐：爆發】</span>狂嵐赤焰劍氣斬裂 <span class="${getMobColor(target.lv)}">${target.n}</span>，追加 <b>${waveDmg}</b> 點爆發傷害！`, 'player-special');
    }
  }
  if (target.curHp > 0 && lrHasSkill(player, 'sk_dark_shadow_assault') && Math.random() < 0.22) {
    let _saHsFull = (typeof mobHardSkin === 'function' ? mobHardSkin(target) : 0);
    let hsBypass = (hitRes && typeof consumeHardSkinRefund === 'function')
      ? consumeHardSkinRefund(hitRes, _saHsFull, 0.20, true)
      : Math.floor(_saHsFull * 0.20);
    let saDmg = Math.max(1, Math.floor((baseDmg + hsBypass) * 1.35));
    target.curHp -= saDmg;
    target.justHit = 'phys';
    if (typeof mobWake === 'function') mobWake(target);
    if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, saDmg);
    if (typeof playSpellFx === 'function') { try { playSpellFx('影之侵襲', target); } catch(e){} }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold text-purple-300">🗡️【影之侵襲】</span>暗影殘刃追擊 <span class="${getMobColor(target.lv)}">${target.n}</span>，追加 <b>${saDmg}</b> 點穿透斬擊！`, 'player-special');
    }
  }
  if (target.curHp > 0 && wasFullHp && !target._lrChaserOpened && lrHasSkill(player, 'sk_dark_shadow_step_chaser')) {
    target._lrChaserOpened = true;
    let openDmg = Math.max(1, Math.floor(baseDmg * 1.40));
    target.curHp -= openDmg;
    target.justHit = 'phys';
    if (typeof mobWake === 'function') mobWake(target);
    if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, openDmg);
    if (typeof playSpellFx === 'function') { try { playSpellFx('暗影之足：追擊者', target); } catch(e){} }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold c-mythic">⚡【暗影之足：追擊者・瞬影先襲】</span>首擊突襲 <span class="${getMobColor(target.lv)}">${target.n}</span>，自動追斬 <b>${openDmg}</b> 點傷害！`, 'player-special');
    }
  }
  // 🗡️ 黑妖一般《熾烈鬥志》：開啟期間近戰普攻命中 28% 機率追加 1 次 70% 傷害的熾烈連斬
  if (target.curHp > 0 && player.buffs && (player.buffs.sk_dark_burning_zeal || 0) > 0 && Math.random() < 0.28) {
    let bzDmg = Math.max(1, Math.floor(baseDmg * 0.70));
    target.curHp -= bzDmg;
    target.justHit = 'fire';
    if (typeof mobWake === 'function') mobWake(target);
    if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, bzDmg);
    if (typeof logCombat === 'function') {
      logCombat(`<span class="font-bold text-rose-300">🔥【熾烈鬥志】</span>熾烈雙刃追加連斬 <span class="${getMobColor(target.lv)}">${target.n}</span>，造成 <b>${bzDmg}</b> 點追加傷害！`, 'player-special');
    }
  }
}

// 8d) 🏹 妖精第二神話《幻視傳送》：受物理攻擊 25% 完全閃避並反擊 2.2× 必爆穿透打擊（CD 3 秒）
function lrTryVisionTeleportDodge(mob, idx) {
  if (typeof player === 'undefined' || !player || player.dead || !mob || mob.curHp <= 0 || mob._dead) return false;
  if (!lrHasSkill(player, 'sk_elf_vision_teleport')) return false;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  if (now < (player._lrVisionCdUntil || 0)) return false;
  if (Math.random() >= 0.25) return false;
  player._lrVisionCdUntil = now + 30;
  let wpn = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
  let isBow = !!(wpn && (wpn.isBow || wpn.ranged));
  let arrowData = (isBow && player.eq && player.eq.arrow) ? DB.items[player.eq.arrow.id] : null;
  let dice = arrowData ? (mob.s === 'L' ? arrowData.dmgL : arrowData.dmgS) : (wpn ? (mob.s === 'L' ? wpn.dmgL : wpn.dmgS) : 14);
  let prevIgn = player._lrTempIgnoreHard || 0;
  player._lrTempIgnoreHard = Math.max(prevIgn, 35);
  let res;
  try {
    res = typeof getPhysicalDmg === 'function'
      ? getPhysicalDmg(dice, mob, wpn || { dmgS: 14, dmgL: 14 }, arrowData, false, true, true, true)
      : { dmg: 120 };
  } finally { player._lrTempIgnoreHard = prevIgn; }
  let vDmg = Math.max(50, Math.floor((res.dmg || 90) * 2.2));
  mob.curHp -= vDmg;
  mob.justHit = 'wind';
  if (typeof mobWake === 'function') mobWake(mob);
  if (isBow && typeof playArrowFx === 'function') { try { playArrowFx(player, mob, 0); } catch(e){} }
  if (typeof playSpellFx === 'function') { try { playSpellFx('幻視傳送', mob); } catch(e){} }
  if (typeof logCombat === 'function') {
    logCombat(`<span class="font-bold c-mythic">✨【幻視傳送・幻視折躍】</span>空間閃避攻擊並反擊 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 <b>${vDmg}</b> 點必爆穿透傷害！`, 'player-special');
  }
  if (mob.curHp <= 0) {
    let mIdx = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) ? mapState.mobs.findIndex(x => x && x.uid === mob.uid) : idx;
    if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
  } else if (typeof renderMobs === 'function') {
    renderMobs();
  }
  return true;
}

// 8e) 🗡️ 黑妖《暗隱術：刺客／突擊》閃避消耗與突擊反殺鉤子
function lrOnDarkStealthDodge() {
  if (typeof player === 'undefined' || !player) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  let isAss = lrHasSkill(player, 'sk_dark_stealth_assassin');
  let isRush = lrHasSkill(player, 'sk_dark_stealth_rush');
  if (isAss) {
    let ch = (player._lrStealthCharges != null && player._lrStealthCharges > 0) ? player._lrStealthCharges : 2;
    ch--;
    player._lrStealthCharges = ch;
    player._lrAssassinCritReady = true;
    if (ch <= 0) {
      player.buffs.sk_dark_stealth = 0;
      player._darkStealthCd = now + 30;   // 3 秒短冷卻
      if (typeof logCombat === 'function') logCombat('<span class="text-fuchsia-300">暗影刺客隱蔽消散（下擊必爆 ×1.45）！</span>', 'magic');
    } else if (typeof logCombat === 'function') {
      logCombat(`<span class="text-fuchsia-300">🗡️【暗隱術：刺客】</span>殘餘 ${ch} 層必閃，下擊必爆 ×1.45！`, 'player-special');
    }
  } else {
    player.buffs.sk_dark_stealth = 0;
    player._darkStealthCd = now + 50;
    if (typeof logCombat === 'function') logCombat('<span class="text-fuchsia-300">暗影隱蔽消散了。</span>', 'magic');
  }
  if (isRush) {
    player._lrStealthRushUntil = now + 50;
    if (typeof logCombat === 'function') logCombat('<span class="font-bold text-purple-300">⚡【暗隱術：突擊】</span>獲得 5 秒攻速 +18%、近距傷害 +10！', 'player-special');
  }
  if (typeof calcStats === 'function') calcStats();
}

// 8f) 🏹 妖精《自然回聲》：普攻／單體弓技 40% 機率彈射攻擊場上另 1 名敵人（65% 傷害）
function lrTryNatureEcho(primaryTarget, baseDmg, isRanged) {
  if (typeof player === 'undefined' || !player || player.dead || !(baseDmg > 0)) return false;
  if (!lrHasSkill(player, 'sk_elf_nature_echo')) return false;
  if (typeof mapState === 'undefined' || !Array.isArray(mapState.mobs)) return false;
  if (Math.random() >= 0.40) return false;
  let others = mapState.mobs.filter(m => m && m !== primaryTarget && m.curHp > 0 && !m._dead);
  if (!others.length) return false;
  let t2 = others[Math.floor(Math.random() * others.length)];
  let echoDmg = Math.max(1, Math.floor(baseDmg * 0.65));
  t2.curHp -= echoDmg;
  t2.justHit = 'wind';
  if (typeof mobWake === 'function') mobWake(t2);
  if (isRanged && typeof playArrowFx === 'function') { try { playArrowFx(player, t2, 45); } catch(e){} }
  if (typeof logCombat === 'function') {
    logCombat(`<span class="font-bold text-emerald-300">🌿【自然回聲】</span>自然波動彈射 <span class="${getMobColor(t2.lv)}">${t2.n}</span>，追加 <b>${echoDmg}</b> 點傷害！`, 'player-special');
  }
  if (t2.curHp <= 0) {
    let idx2 = mapState.mobs.findIndex(x => x && x.uid === t2.uid);
    if (idx2 !== -1 && typeof killMob === 'function') killMob(idx2);
  }
  return true;
}

// 9) 每秒 tick 鉤子：騎士不屈護盾回血 + 妖精榮耀大地回 MP + 法師冥想術超越回 MP + 龍騎奧拉奇里亞每秒回 2% HP
function lrOnCombatTick() {
  if (typeof player === 'undefined' || !player || player.dead) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  if (now % 10 !== 0) return;
  if ((player._lrGloryShieldUntil || 0) > now) {
    let h = Math.max(1, Math.floor((player.mhp || 100) * 0.03));
    player.hp = Math.min(player.mhp, player.hp + h);
  }
  if (lrHasSkill(player, 'sk_elf_glory_earth') && player.mp < (player.mmp || 0)) {
    let mpAdd = Math.max(1, Math.floor((player.mmp || 50) * 0.02));
    player.mp = Math.min(player.mmp, player.mp + mpAdd);
  }
  if (lrHasSkill(player, 'sk_mage_meditation_trans') && player.buffs && player.buffs.sk_meditation > 0 && player.mp < (player.mmp || 0)) {
    let mpAdd = Math.max(1, Math.floor((player.mmp || 50) * 0.015));
    player.mp = Math.min(player.mmp, player.mp + mpAdd);
  }
  if (lrHasSkill(player, 'sk_dragon_aurakia') && player.hp > 0 && player.hp < (player.mhp || 0)) {
    let hpAdd = Math.max(1, Math.floor((player.mhp || 100) * 0.02));
    player.hp = Math.min(player.mhp, player.hp + hpAdd);
  }
}

// 10) 主動物理／混合天堂R 攻擊技執行（涵蓋 Phase 1~6 全主動物理、全體暴風雨與日蝕）
function lrCastActiveAttackSkill(skId, sk, cost, isFreeCast) {
  let wpn = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
  let isRangedSkill = (sk.lrAtk === 'elf_precise_arrow');
  let isFlexibleWpn = (sk.lrAtk === 'elf_soul_shackle' || sk.lrAtk === 'illu_ensnare' || sk.lrAtk === 'illu_osiris');   // 靈魂枷鎖／圈套誘捕／歐西里斯：不限弓近武器
  let arrowData = null;
  if (isRangedSkill) {
    if (!wpn || (!wpn.isBow && !wpn.ranged)) return false;   // 精準射擊：箭 需裝備弓／遠距武器
    if (player.eq && player.eq.arrow && DB.items[player.eq.arrow.id]) {
      arrowData = DB.items[player.eq.arrow.id];
    }
  } else if (isFlexibleWpn) {
    if (wpn && (wpn.isBow || wpn.ranged) && player.eq && player.eq.arrow && DB.items[player.eq.arrow.id]) {
      arrowData = DB.items[player.eq.arrow.id];
    }
  } else {
    if (wpn && (wpn.isBow || wpn.ranged)) return false;      // 近戰／龍騎／戰士／黑妖主動技限非弓武器
  }

  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  // 👑 王族英雄《進階呼喚盟友》：全體上場傭兵立即以 1.5 倍傷害對目標必中齊射（單人改由王族 1.6 倍必中斬擊），並附全隊 5 秒全傷害 +12%
  if (sk.lrAtk === 'royal_callally_adv') {
    let t = (typeof getTarget === 'function') ? getTarget() : null;
    if (!t || t.curHp <= 0) return false;
    player.mp -= cost;
    if (!isFreeCast && typeof getAutoCastInterval === 'function') {
      player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    }
    player._lrCallAllyAdvUntil = now + 50;
    if (typeof calcStats === 'function') calcStats();
    if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }
    let liveAllies = (player.allies || []).filter(a => a && !a._downed && (a.curHp || 0) > 0);
    if (liveAllies.length > 0 && typeof allyAttackOnce === 'function') {
      if (typeof logCombat === 'function') {
        logCombat(`施放 <span class="font-bold text-amber-300">👑【${sk.n}】</span>號召 ${liveAllies.length} 名盟友發動 1.5 倍必中齊射，全隊 5 秒全傷害 +12%！`, 'skill');
      }
      liveAllies.forEach(a => {
        if (t.curHp <= 0) return;
        let prevSure = a._darkEvadeSure, prevMul = a._lrCallAdvMult;
        a._darkEvadeSure = true;
        a._lrCallAdvMult = 1.5;
        try { allyAttackOnce(a); }
        finally { a._lrCallAdvMult = prevMul; if (!prevSure) a._darkEvadeSure = false; }
      });
    } else {
      let dice = wpn ? (t.s === 'L' ? wpn.dmgL : wpn.dmgS) : 10;
      let res = typeof getPhysicalDmg === 'function' ? getPhysicalDmg(dice, t, wpn, null, false, true, false, false) : { dmg: 80 };
      let dmg = Math.max(1, Math.floor((res.dmg || 60) * 1.6 * (player._setSwordSaint5 ? 1.15 : 1)));
      if (typeof egProcessMobIncomingDmg === 'function') dmg = egProcessMobIncomingDmg(t, dmg, player, true, 'none', false, { isMagic: false });
      else if (typeof bossApplyResilienceCap === 'function') dmg = bossApplyResilienceCap(t, dmg);
      t.curHp -= dmg;
      t.justHit = 'holy';
      if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, t, dmg);
      if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(t, dmg, 'melee', null);
      if (typeof mobWake === 'function') mobWake(t);
      if (typeof logCombat === 'function') {
        logCombat(`施放 <span class="font-bold text-amber-300">👑【${sk.n}】</span>獨力突襲 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 <b>${dmg}</b> 點必中斬擊，獲得 5 秒全傷害 +12%！`, 'skill');
      }
      if (t.curHp <= 0 && typeof killMob === 'function') killMob(mapState.targetIdx);
      else if (typeof renderMobs === 'function') renderMobs();
    }
    return true;
  }

  // 🐉 龍騎一般《橫衝直撞》：2.0 倍無視 20% 硬皮衝撞主目標＋鄰近最多 2 名敵人（最多 3 名），25% 暈眩 2 秒
  if (sk.lrAtk === 'dragon_rampage') {
    let mainT = (typeof getTarget === 'function') ? getTarget() : null;
    if (!mainT || mainT.curHp <= 0) return false;
    let targets = [mainT];
    if (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) {
      let others = mapState.mobs.filter(m => m && m !== mainT && m.curHp > 0 && !m._dead);
      for (let i = 0; i < others.length && targets.length < 3; i++) targets.push(others[i]);
    }
    player.mp -= cost;
    if (sk.hpCost && typeof effHpCost === 'function') player.hp = Math.max(1, player.hp - effHpCost(sk));
    if (!isFreeCast && typeof getAutoCastInterval === 'function') {
      player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    }
    let totalDmg = 0, stunCnt = 0;
    targets.forEach(m => {
      if (player.dead || !m || m.curHp <= 0 || m._dead) return;
      let dice = wpn ? (m.s === 'L' ? wpn.dmgL : wpn.dmgS) : 12;
      player._lrTempIgnoreHard = 20;
      let r;
      try { r = getPhysicalDmg(dice, m, wpn, null, false, true); }
      finally { player._lrTempIgnoreHard = 0; }
      let d = Math.max(1, Math.floor((r.dmg || 40) * 2.0 * (player._setSwordSaint5 ? 1.15 : 1)));
      if (typeof egProcessMobIncomingDmg === 'function') d = egProcessMobIncomingDmg(m, d, player, true, 'none', false, { isMagic: false });
      else if (typeof bossApplyResilienceCap === 'function') d = bossApplyResilienceCap(m, d);
      m.curHp -= d;
      m.justHit = 'phys';
      totalDmg += d;
      if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, d);
      if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(m, d, 'melee', null);
      if (typeof mobWake === 'function') mobWake(m);
      if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, m); } catch(e){} }
      if (m.curHp > 0 && Math.random() < (0.25 + lrMobStunBonusChance(m)) && typeof applyMobStatus === 'function') {
        applyMobStatus(m, { kind: 'stun', pbase: 52, dur: 2, hitOff: 2 }, sk.n);
        stunCnt++;
      }
      if (m.curHp <= 0) {
        let mIdx = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) ? mapState.mobs.findIndex(x => x && x.uid === m.uid) : -1;
        if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
      }
    });
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-amber-300">🐉【${sk.n}】</span>猛衝貫穿 ${targets.length} 名敵人共造成 <b>${totalDmg}</b> 點衝撞傷害${stunCnt ? `（暈眩判定 ${stunCnt} 名）` : ''}！`, 'skill');
    }
    if (typeof renderMobs === 'function') renderMobs();
    return true;
  }

  // 🪓 戰士傳說《暴風雨》、🗡️ 黑妖英雄《日蝕》＆ 🐉 龍騎神話《貝希摩斯》全體範圍物理斬擊
  if (sk.lrAtk === 'warrior_tempest' || sk.lrAtk === 'dark_eclipse' || sk.lrAtk === 'dragon_behemoth') {
    let isEclipse = (sk.lrAtk === 'dark_eclipse');
    let isBehemoth = (sk.lrAtk === 'dragon_behemoth');
    let liveMobs = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs))
      ? mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead) : [];
    if (!liveMobs.length) return false;
    player.mp -= cost;
    if (sk.hpCost && typeof effHpCost === 'function') player.hp = Math.max(1, player.hp - effHpCost(sk));
    if (!isFreeCast && typeof getAutoCastInterval === 'function') {
      player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    }
    let hitCnt = 0, totalDmg = 0;
    liveMobs.forEach(m => {
      let dice = wpn ? (m.s === 'L' ? wpn.dmgL : wpn.dmgS) : 12;
      player._lrTempIgnoreHard = isBehemoth ? 35 : (isEclipse ? 25 : 30);
      let r;
      try { r = getPhysicalDmg(dice, m, wpn, null, false, true); }
      finally { player._lrTempIgnoreHard = 0; }
      let mul = isBehemoth ? 2.6 : (isEclipse ? 2.0 : 2.3);
      let d = Math.max(1, Math.floor((r.dmg || 20) * mul * (player._setSwordSaint5 ? 1.15 : 1)));
      if (isBehemoth && sk.hpCost && player._setDragonblood5) d = Math.max(1, Math.floor(d * 1.28));
      if (typeof egProcessMobIncomingDmg === 'function') d = egProcessMobIncomingDmg(m, d, player, true, isBehemoth ? 'fire' : 'wind', false, { isMagic: false });
      else if (typeof bossApplyResilienceCap === 'function') d = bossApplyResilienceCap(m, d);
      m.curHp -= d;
      m.justHit = isBehemoth ? 'fire' : (isEclipse ? 'phys' : 'wind');
      if (isBehemoth) m._lrBehemothUntil = now + 50;
      else if (isEclipse) m._lrEclipseUntil = now + 60;
      else m._lrTempestUntil = now + 60;
      if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, d);
      if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(m, d, 'melee', null);
      if (typeof mobWake === 'function') mobWake(m);
      if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, m); } catch(e){} }
      if (!isEclipse && !isBehemoth && m.curHp > 0 && Math.random() < 0.35 && typeof applyMobStatus === 'function') {
        applyMobStatus(m, { kind: 'stun', pbase: 58, dur: 3, hitOff: 3 }, sk.n);
      }
      hitCnt++; totalDmg += d;
      if (m.curHp <= 0) {
        let mIdx = mapState.mobs.findIndex(x => x && x.uid === m.uid);
        if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
      }
    });
    let behHeal = 0;
    if (isBehemoth && totalDmg > 0 && !player.dead && player.hp > 0) {
      behHeal = Math.max(1, Math.floor(totalDmg * 0.35));
      player.hp = Math.min(player.mhp, player.hp + behHeal);
    }
    if (typeof logCombat === 'function') {
      logCombat(isBehemoth
        ? `施放 <span class="font-bold c-mythic">🐉【${sk.n}】</span>鎖鏈巨獸重劈全場 ${hitCnt} 名敵人共造成 <b>${totalDmg}</b> 點傷害、吸取 <b>${behHeal}</b> HP 並施加 5 秒【巨獸壓制】（攻速 -30%、全傷 +15%）！`
        : (isEclipse
          ? `施放 <span class="font-bold text-purple-300">🌑【${sk.n}】</span>暗影日蝕橫斬 ${hitCnt} 名敵人，共造成 <b>${totalDmg}</b> 點傷害並施加 6 秒【日蝕致盲】（命中 -8、受物傷 +12%）！`
          : `施放 <span class="font-bold text-amber-300">🌪️【${sk.n}】</span>狂斧風暴席捲 ${hitCnt} 名敵人，共造成 <b>${totalDmg}</b> 點物理傷害並施加 6 秒【風暴破防】！`), 'skill');
    }
    if (typeof renderMobs === 'function') renderMobs();
    return true;
  }

  // 🌀 幻術士【圈套誘捕】＆ 神話【歐西里斯】異界魔擊（奇古獸／魔攻縮放、無視魔防、歐西里斯擴散最多 3 名敵人）
  if (sk.lrAtk === 'illu_ensnare' || sk.lrAtk === 'illu_osiris') {
    let isOsiris = (sk.lrAtk === 'illu_osiris');
    let mainT = (typeof getTarget === 'function') ? getTarget() : null;
    if (!mainT || mainT.curHp <= 0) return false;
    let targets = [mainT];
    if (isOsiris && typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) {
      let others = mapState.mobs.filter(m => m && m !== mainT && m.curHp > 0 && !m._dead);
      for (let i = 0; i < others.length && targets.length < 3; i++) targets.push(others[i]);
    }
    player.mp -= cost;
    if (!isFreeCast && typeof getAutoCastInterval === 'function') {
      player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    }
    let hasRed = !isOsiris && lrHasSkill(player, 'sk_illu_ensnare_red');
    let magBonus = lrMagicBonusParams(player, skId, sk);
    let baseIgnMr = (isOsiris ? 30 : 20) + (magBonus.ignoreMrPct || 0) + (typeof rsGetSpellIgnoreMrPct === 'function' ? rsGetSpellIgnoreMrPct(player) : 0);
    let skillMult = (isOsiris ? 2.8 : (hasRed ? 2.6 : 2.2)) * (magBonus.dmgMult || 1.0);
    let dStat = player.d || {};
    let spVal = Math.max(10, (dStat.magicDmg || 0) + Math.floor((dStat.int || 12) * 0.8));
    let wpnDice = wpn ? (mainT.s === 'L' ? (wpn.dmgL || 10) : (wpn.dmgS || 10)) : 10;
    let critRate = Math.min(85, Math.max(0, (dStat.magicCrit || 0) + (magBonus.bonusCrit || 0)));
    let critMultBase = 1.5 + ((dStat.magicCritDmg || 0) / 100);
    let totalAll = 0, anyCrit = false;
    targets.forEach(m => {
      if (player.dead || !m || m.curHp <= 0 || m._dead) return;
      let effMr = (typeof applySpellIgnoreMr === 'function') ? applySpellIgnoreMr(m.mr || 0, baseIgnMr) : Math.max(0, Math.floor((m.mr || 0) * (1 - Math.min(50, baseIgnMr) / 100)));
      let mrF = (typeof mrMult === 'function') ? mrMult(effMr) : Math.max(0.3, 1 - effMr * 0.005);
      let isCrit = (Math.random() * 100 < critRate);
      if (isCrit) { anyCrit = true; lrOnMagicOrQiguCrit(player); }
      let rawCore = (wpnDice * 1.6 + spVal * 3.2 + (dStat.extraDmg || 0) * 1.5) * skillMult * (isCrit ? critMultBase : 1.0);
      let dmgM = Math.max(40, Math.floor(rawCore * mrF
        * (typeof fragileMult === 'function' ? fragileMult(m) : 1)
        * (typeof illuLvMult === 'function' ? illuLvMult(player) : 1)
        * (typeof rlFuryMult === 'function' ? rlFuryMult() : 1)
        * lrMobVulnerabilityMult(m, false, false)));
      if (typeof egProcessMobIncomingDmg === 'function') dmgM = egProcessMobIncomingDmg(m, dmgM, player, false, 'magic', false, { isMagic: true });
      else if (typeof bossApplyResilienceCap === 'function') dmgM = bossApplyResilienceCap(m, dmgM);
      m.curHp -= dmgM;
      m.justHit = 'magic';
      m._spellHurt = true;
      totalAll += dmgM;
      if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, dmgM);
      if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(m, dmgM, 'magic', null);
      if (typeof mobWake === 'function') mobWake(m);
      if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, m); } catch(e){} }
      if (isOsiris) {
        m._lrOsirisUntil = now + 60;
        if (m.curHp > 0 && Math.random() < (0.40 + lrMobStunBonusChance(m)) && typeof applyMobStatus === 'function') {
          applyMobStatus(m, { kind: 'stun', pbase: 62, dur: 3, hitOff: 4 }, sk.n);
        }
      } else if (m.curHp > 0 && Math.random() < 0.40) {
        m._lrEnsnareUntil = now + 50;
        m._lrEnsnareRed = hasRed;
        if (hasRed) m._lrEnsnareRedUntil = now + 50;
      }
      if (m.curHp <= 0) {
        let mIdx = (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) ? mapState.mobs.findIndex(x => x && x.uid === m.uid) : -1;
        if (mIdx !== -1 && typeof killMob === 'function') killMob(mIdx);
      }
    });
    if (typeof logCombat === 'function') {
      logCombat(isOsiris
        ? `施放 <span class="font-bold c-mythic">🌀【${sk.n}】</span>冥界制裁轟擊 ${targets.length} 名敵人共造成 <b>${totalAll}${anyCrit ? '(爆)' : ''}</b> 點魔傷，附加 6 秒【冥界審判】（受全傷 +18%）並 40% 強制暈眩 3 秒！`
        : `施放 <span class="font-bold text-purple-300">🌀【${hasRed ? '圈套誘捕：紅色警戒' : sk.n}】</span>對 <span class="${getMobColor(mainT.lv)}">${mainT.n}</span> 造成 <b>${totalAll}${anyCrit ? '(爆)' : ''}</b> 點異界魔傷！`, 'skill');
    }
    if (typeof renderMobs === 'function') renderMobs();
    return true;
  }

  let t = (typeof getTarget === 'function') ? getTarget() : null;
  if (!t || t.curHp <= 0) return false;

  player.mp -= cost;
  if (sk.hpCost && typeof effHpCost === 'function') {
    player.hp = Math.max(1, player.hp - effHpCost(sk));
  }
  if (!isFreeCast && typeof getAutoCastInterval === 'function') {
    player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
  }

  let dice = arrowData ? (t.s === 'L' ? arrowData.dmgL : arrowData.dmgS) : (wpn ? (t.s === 'L' ? wpn.dmgL : wpn.dmgS) : 4);

  let mult = 1.8;
  let bonusIgnoreHard = 0;
  let forceHit = false;
  let forceCrit = false;
  let extraMagicFlat = 0;
  let extraNotes = [];
  let customFxName = sk.n;
  let _hasFuryMaster = (sk.lrAtk === 'knight_fury') && lrHasSkill(player, 'sk_knight_fury_master');
  let _hasForceUlt = (sk.lrAtk === 'knight_force_stun') && lrHasSkill(player, 'sk_knight_force_stun_ult');
  let _hasTyrantExec = (sk.lrAtk === 'royal_tyrant') && lrHasSkill(player, 'sk_royal_tyrant_exec');
  let _hasEmpireOver = (sk.lrAtk === 'royal_empire') && lrHasSkill(player, 'sk_royal_empire_overload');
  if (sk.lrAtk === 'knight_fury') {
    mult = _hasFuryMaster ? 2.2 : 1.8;
    if (_hasFuryMaster && t.st && (t.st.stun || 0) > 0) {
      mult *= 2.0; extraNotes.push('觸發【狂襲：精通 2.0× 暈眩處決】');
    } else if (Math.random() < 0.25) {
      let procMul = _hasFuryMaster ? 1.7 : 1.5;
      mult *= procMul;
      extraNotes.push(_hasFuryMaster ? '觸發【狂襲：精通 1.7× 猛擊】' : '觸發【狂襲 1.5× 猛擊】');
    }
  } else if (sk.lrAtk === 'knight_abs_blade') {
    mult = 2.0; bonusIgnoreHard = 25;
  } else if (sk.lrAtk === 'knight_shock_assault') {
    mult = 2.3; bonusIgnoreHard = 25;
  } else if (sk.lrAtk === 'knight_force_stun') {
    mult = _hasForceUlt ? 3.4 : 2.5;
    bonusIgnoreHard = _hasForceUlt ? 45 : 25;
    if (_hasForceUlt) customFxName = '強迫暈眩：終極';
  } else if (sk.lrAtk === 'royal_tyrant') {
    mult = _hasTyrantExec ? 2.8 : 2.3;
    bonusIgnoreHard = 20;
    if (t.curHp < (t.hp || 1) * 0.50) mult *= (_hasTyrantExec ? 1.45 : 1.30);   // 半血以下 +30%（處決 +45%）
  } else if (sk.lrAtk === 'royal_empire') {
    mult = _hasEmpireOver ? 3.1 : 2.6;
    bonusIgnoreHard = 20;
  } else if (sk.lrAtk === 'elf_precise_arrow') {
    mult = 2.1; bonusIgnoreHard = 30;
    if (typeof playArrowFx === 'function') playArrowFx(player, t, 0);
  } else if (sk.lrAtk === 'elf_soul_shackle') {
    mult = 2.4; bonusIgnoreHard = 25;
    if (wpn && (wpn.isBow || wpn.ranged) && typeof playArrowFx === 'function') playArrowFx(player, t, 0);
  } else if (sk.lrAtk === 'dark_avenger') {
    mult = 2.7; bonusIgnoreHard = 35;
  } else if (sk.lrAtk === 'dark_chaser') {
    mult = 2.6; bonusIgnoreHard = 35; forceCrit = true;
  } else if (sk.lrAtk === 'dark_shadow_step') {
    mult = 1.8; bonusIgnoreHard = 20;
  } else if (sk.lrAtk === 'illu_skull_cont') {
    mult = 2.2; bonusIgnoreHard = 25;
    forceHit = !!(wpn && wpn.qigu);   // 持奇古獸必中
    extraMagicFlat = Math.max(15, Math.floor(((player.d && player.d.magicDmg) || 0) * 2.5));
  } else if (sk.lrAtk === 'dragon_destroy') {
    mult = 2.1; bonusIgnoreHard = 30;
  } else if (sk.lrAtk === 'dragon_chain_reaction') {
    let hasCtrl = !!((t.st && (t.st.stun > 0 || t.st.terror > 0 || t.st.doom > 0 || t.st.guardbreak > 0 || t.st.armorbreak > 0)) || (t._lrDragonDestroyUntil || 0) > now);
    mult = hasCtrl ? 2.4 : 2.0;
    bonusIgnoreHard = hasCtrl ? 100 : 30;
    if (hasCtrl) {
      if (t.st && (t.st.stun || 0) > 0) t.st.stun += 10;   // 延長暈眩控場 1 秒
      extraNotes.push('觸發【鏈式反應 2.4× 無視硬皮引爆＋延長暈眩 1 秒】');
    }
  } else if (sk.lrAtk === 'warrior_demolition') {
    mult = 2.8; bonusIgnoreHard = 40;
  }

  player._lrTempIgnoreHard = bonusIgnoreHard;
  let res;
  try { res = getPhysicalDmg(dice, t, wpn, arrowData, false, forceHit, false, forceCrit); }
  finally { player._lrTempIgnoreHard = 0; }

  if (!res.hit) {
    if (typeof vfxMiss === 'function') vfxMiss(t);
    if (typeof logCombat === 'function') logCombat(`施放 ${sk.n} 未命中 <span class="${getMobColor(t.lv)}">${t.n}</span>。`, 'miss');
    return true;
  }

  let dmg = Math.max(1, Math.floor(res.dmg * mult * (player._setSwordSaint5 ? 1.15 : 1)) + extraMagicFlat);
  if (typeof egProcessMobIncomingDmg === 'function') dmg = egProcessMobIncomingDmg(t, dmg, player, !isRangedSkill, (typeof getWpnEle === 'function') ? getWpnEle(player.eq.wpn, wpn) : 'none', false, { isMagic: false });
  else if (typeof bossApplyResilienceCap === 'function') dmg = bossApplyResilienceCap(t, dmg);
  t.curHp -= dmg;
  if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, t, dmg);
  t.justHit = (typeof getWpnEle === 'function') ? getWpnEle(player.eq.wpn, wpn) : 'phys';
  if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(t, dmg, isRangedSkill ? 'ranged' : 'melee', null);
  if (player.dead) return true;
  if (typeof mobWake === 'function') mobWake(t);
  if (typeof playSpellFx === 'function') { try { playSpellFx(customFxName, t); } catch(e){} }

  if (sk.lrAtk === 'knight_fury') {
    player._lrFuryUntil = now + 40;
    if (typeof calcStats === 'function') calcStats();
    if (typeof playSelfFx === 'function') { try { playSelfFx('狂襲戰意'); } catch(e){} }
    extraNotes.push('獲得【狂襲戰意】4秒');
  } else if (sk.lrAtk === 'knight_abs_blade') {
    let hasBind = lrHasSkill(player, 'sk_knight_abs_blade_bind');
    if (Math.random() < 0.50) {
      if (typeof applyMobSunder === 'function') {
        applyMobSunder(t, hasBind ? 2 : 1, { sourceKey: 'player:sk_knight_abs_blade', cap: 4, ignoreIcd: hasBind });
      }
      t._lrAbsBrokenUntil = now + 60;
      t._lrAbsBrokenBind = hasBind;
      if (hasBind) t._lrAbsBindSlowUntil = now + 40;
      extraNotes.push(hasBind
        ? '觸發【絕禦之刃：禁錮】施加 2 層碎甲、受物理傷害 +18%（6秒）、目標攻速 -20%（4秒）'
        : '觸發【絕禦破盾】施加 1 層碎甲、受物理傷害 +12%（6秒）');
    }
  } else if (sk.lrAtk === 'knight_shock_assault') {
    t._lrShockAssaultUntil = now + 60;
    t._lrSlowAtkUntil = now + 60;
    extraNotes.push('施加【靈魂壓制】攻速 -25%、易暈 +15%、受物傷 +12%（6秒）');
  } else if (sk.lrAtk === 'knight_force_stun') {
    t._lrForceStunBrokenUntil = now + 60;
    t._lrForceStunUlt = _hasForceUlt;
    extraNotes.push(_hasForceUlt ? '施加【終極破甲】受物理傷害 +24%（6秒）' : '施加【強迫破甲】受物理傷害 +16%（6秒）');
    let fsChance = (_hasForceUlt ? 0.50 : 0.35) + lrMobStunBonusChance(t);
    if (t.curHp > 0 && Math.random() < fsChance && typeof applyMobStatus === 'function') {
      applyMobStatus(t, { kind: 'stun', pbase: _hasForceUlt ? 64 : 58, dur: 3, hitOff: _hasForceUlt ? 5 : 3 }, _hasForceUlt ? '強迫暈眩：終極' : sk.n);
    }
  } else if (sk.lrAtk === 'royal_tyrant') {
    t._lrTyrantUntil = now + 50;
    if (t.curHp + dmg < (t.hp || 1) * 0.50) extraNotes.push(_hasTyrantExec ? '【暴君：處決 +45%】' : '【暴君處決 +30%】');
    if (_hasTyrantExec) {
      t._lrSlowAtkUntil = now + 60;
      extraNotes.push('目標攻速 -25%（6秒）');
    }
    extraNotes.push('目標命中 -4（5秒）');
  } else if (sk.lrAtk === 'royal_empire') {
    t._lrEmpireUntil = now + 60;
    if (_hasEmpireOver) t._lrEmpireOverloadUntil = now + 60;
    extraNotes.push(_hasEmpireOver ? '施加【帝國：超載】受全傷 +24%、命中 -6（6秒）' : '施加【帝國威攝】受傷害 +14%、命中 -6（6秒）');
    let empChance = (_hasEmpireOver ? 0.38 : 0.28) + lrMobStunBonusChance(t);
    if (t.curHp > 0 && Math.random() < empChance && typeof applyMobStatus === 'function') {
      applyMobStatus(t, { kind: 'stun', pbase: _hasEmpireOver ? 56 : 50, dur: 3, hitOff: _hasEmpireOver ? 3 : 2 }, _hasEmpireOver ? '帝國：超載' : sk.n);
    }
  } else if (sk.lrAtk === 'elf_precise_arrow') {
    t._lrPreciseArrowUntil = now + 60;
    extraNotes.push('施加【精準破防】受遠距傷害 +15%、命中 -5（6秒）');
    lrTryNatureEcho(t, dmg, true);
  } else if (sk.lrAtk === 'elf_soul_shackle') {
    if (!t.st && typeof newMobStatus === 'function') t.st = newMobStatus();
    if (t.st) t.st.vacuum = Math.max(t.st.vacuum || 0, 50);   // 封魔靜默 5 秒（禁頭目施法）
    t._lrSlowAtkUntil = now + 50;
    t._lrSoulShackleUntil = now + 50;
    extraNotes.push('施加【靈魂枷鎖】封魔靜默、攻速 -25%、受全傷 +14%（5秒）');
  } else if (sk.lrAtk === 'dark_chaser') {
    t._lrChaserUntil = now + 50;
    extraNotes.push('施加【追擊印記】攻速 -30%、受物傷 +15%（5秒）');
  } else if (sk.lrAtk === 'dark_shadow_step') {
    if (t.curHp > 0 && Math.random() < 0.35) {
      t._lrSlowAtkUntil = now + 40;
      extraNotes.push('施加【暗影緩速】目標攻速 -25%（4秒）');
    }
  } else if (sk.lrAtk === 'dark_avenger') {
    t._lrAvengerUntil = now + 60;
    let ls = Math.max(1, Math.floor(dmg * 0.12));
    player.hp = Math.min(player.mhp, player.hp + ls);
    extraNotes.push(`施加【復仇印記】受物傷 +16%（6秒）並吸血 +${ls} HP`);
    if (t.curHp > 0 && Math.random() < 0.30 && typeof applyMobStatus === 'function') {
      applyMobStatus(t, { kind: 'stun', pbase: 58, dur: 3, hitOff: 3 }, sk.n);
    }
  } else if (sk.lrAtk === 'illu_skull_cont') {
    t._lrSkullContUntil = now + 60;
    extraNotes.push(`附加幻術魔傷 +${extraMagicFlat}、施加【碎骨震盪】受全傷 +14%（6秒）`);
    if (t.curHp > 0 && Math.random() < 0.32 && typeof applyMobStatus === 'function') {
      applyMobStatus(t, { kind: 'stun', pbase: 56, dur: 3, hitOff: 3 }, sk.n);
    }
  } else if (sk.lrAtk === 'dragon_destroy') {
    let isRuin = lrHasSkill(player, 'sk_dragon_destroy_ruin');
    if (typeof applyMobSunder === 'function') {
      applyMobSunder(t, 2, { sourceKey: 'player:sk_dragon_destroy', cap: 5, ignoreIcd: true });
    }
    t._lrDragonDestroyUntil = now + 80;
    t._lrDragonDestroyRuin = isRuin;
    extraNotes.push(isRuin ? '施加【撕裂護甲：毀滅】施加 2 層碎甲（上限 5）、受物傷 +24%、命中 -9（8秒）' : '施加【撕裂護甲】施加 2 層碎甲（上限 5）、受物傷 +16%、命中 -5（8秒）');
  } else if (sk.lrAtk === 'warrior_demolition') {
    t._lrDemoBrokenUntil = now + 60;
    extraNotes.push('施加【崩壞碎甲】受全傷 +18%（6秒）');
    if (t.curHp > 0 && Math.random() < 0.35 && typeof applyMobStatus === 'function') {
      applyMobStatus(t, { kind: 'stun', pbase: 60, dur: 3, hitOff: 3 }, sk.n);
    }
  }

  let mark = (res.heavy && res.crit) ? '(會心)' : (res.crit ? '(爆)' : (res.heavy ? '(重)' : ''));
  let suffix = extraNotes.length ? ` — <span class="text-amber-300 font-bold">${extraNotes.join('、')}</span>` : '';
  if (typeof logCombat === 'function') {
    logCombat(`施放 <span class="font-bold text-amber-200">【${sk.n}】</span>對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 <b>${dmg}${mark}</b> 點物理傷害${suffix}。`, 'skill');
  }
  if (t.curHp <= 0) {
    if (typeof killMob === 'function') killMob(mapState.targetIdx);
  } else if (typeof renderMobs === 'function') {
    renderMobs();
  }
  return true;
}

// =========================================================================
// 四、終局頭目天堂R 技能書直落判定（相容一般與經典模式＋掉落圖鑑）
// =========================================================================
const LR_BOSS_GRADE_POOL_RATES = {
  '一般': 0.100,
  '高級': 0.060,
  '稀有': 0.035,
  '英雄': 0.015,
  '傳說': 0.004,
  '神話': 0.0012,
  '唯一': 0.0004
};

function _lrBossEligibleGrades(mapId, mob) {
  if (!mob || !mob.boss) return [];
  let lv = mob.lv || 1;
  let grades = [];
  if (lv >= 50) grades.push('一般');
  if (lv >= 70) grades.push('高級');
  if (lv >= 75 || /^rasta_/.test(mapId)) grades.push('稀有');
  if (lv >= 82 || ['dom_f1','dom_f2','dom_f3','dom_f4','dom_f5','dom_f6','dom_f7','dom_f8','dom_f9','dom_f10','aden_ken_stage_4','aq_raid_lair'].includes(mapId)) grades.push('英雄');
  if (lv >= 88 || /^dom_f(6|7|8|9|10|top)$/.test(mapId) || /^ut_/.test(mapId) || /^rasta_/.test(mapId)) grades.push('傳說');
  if (lv >= 95 || mapId === 'dom_top' || mapId === 'ut_throne' || mapId === 'rasta_giltas_throne') grades.push('神話');
  if (lv >= 98 || mapId === 'dom_top' || mapId === 'ut_throne' || mapId === 'rasta_giltas_throne') grades.push('唯一');
  return grades;
}

function lrGetMapBossSkillDrops(mapId, mob) {
  let grades = _lrBossEligibleGrades(mapId, mob);
  if (!grades.length) return [];
  let out = [];
  grades.forEach(g => {
    let pool = LINEAGE_R_BOOKS_BY_GRADE[g] || [];
    if (!pool.length) return;
    let perRate = (LR_BOSS_GRADE_POOL_RATES[g] || 0.01) / pool.length;
    pool.forEach(r => out.push({ id: r.bookId, rate: perRate, grade: g }));
  });
  return out;
}

function lrRollBossSkillDrops(mob) {
  if (!mob || !mob.boss || typeof mapState === 'undefined') return;
  let grades = _lrBossEligibleGrades(mapState.current, mob);
  if (!grades.length) return;
  let mult = (typeof classicDropMult === 'function') ? classicDropMult() : 1;
  let curCls = (typeof player !== 'undefined' && player) ? player.cls : null;
  // 🎲 每個品階獨立僅判定 1 次是否出書（不再對 158 本逐本連噴）
  grades.forEach(g => {
    let poolRate = (LR_BOSS_GRADE_POOL_RATES[g] || 0) * mult;
    if (poolRate <= 0 || Math.random() >= poolRate) return;
    let pool = LINEAGE_R_BOOKS_BY_GRADE[g] || [];
    if (!pool.length) return;
    // 略偏向玩家當前職業（本職書權重 ×2），再隨機抽 1 本
    let weighted = [];
    pool.forEach(r => {
      if (!DB.items[r.bookId]) return;
      weighted.push(r.bookId);
      if (curCls && r.cls === curCls) weighted.push(r.bookId);
    });
    if (!weighted.length) return;
    let pickId = weighted[Math.floor(Math.random() * weighted.length)];
    gainItem(pickId, 1, false, true);
  });
}

// =========================================================================
// 五、天堂R 職業技能自選箱互動視窗（使用後任選 1 本同階技能書）
// =========================================================================
let _lrSkillBoxFilter = 'all';   // 'all' | 'cur'
let _lrSkillBoxActiveUid = null;
let _lrClaimLock = false;

function _lrSyncFencerCoreHeroBooks() {
  if (typeof DB === 'undefined' || !DB || !DB.items || !DB.skills) return;
  const heroList = LINEAGE_R_BOOKS_BY_GRADE['英雄'] || (LINEAGE_R_BOOKS_BY_GRADE['英雄'] = []);
  const existing = new Set(heroList.map(r => r && r.bookId));
  for (const [bookId, bk] of Object.entries(DB.items)) {
    if (!bk || bk.type !== 'skillbk' || bk.lrCls !== 'fencer' || bk.lrGrade !== '英雄') continue;
    if (existing.has(bookId)) continue;
    const sk = DB.skills[bk.sk];
    if (!sk) continue;
    heroList.push({
      phase: 0,
      cls: 'fencer',
      grade: '英雄',
      reqLv: sk.reqF || sk.reqLv || 60,
      skId: bk.sk,
      bookId: bookId,
      reqSkill: sk.reqSkill || null
    });
    existing.add(bookId);
  }
}

function _lrSkillBoxPool(grade) {
  if (grade === '英雄') _lrSyncFencerCoreHeroBooks();
  let pool = (LINEAGE_R_BOOKS_BY_GRADE[grade] || []).slice();
  if (grade === '神話') {
    pool = pool.concat(LINEAGE_R_BOOKS_BY_GRADE['唯一'] || []);
  }
  return pool;
}

function setLineageRSkillBoxFilter(mode) {
  if (_lrClaimLock) return;
  _lrSkillBoxFilter = (mode === 'cur') ? 'cur' : 'all';
  if (_lrSkillBoxActiveUid && typeof player !== 'undefined' && player && Array.isArray(player.inv)) {
    const liveItem = player.inv.find(i => i && i.uid === _lrSkillBoxActiveUid);
    if (liveItem) openLineageRSkillBox(liveItem, true);
  }
}

function openLineageRSkillBox(item, keepFilter) {
  if (!item || typeof player === 'undefined' || !player) return false;
  let boxDef = DB.items[item.id];
  if (!boxDef || boxDef.eff !== 'r_skillbox') return false;
  let grade = boxDef.boxGrade || '英雄';
  let fullPool = _lrSkillBoxPool(grade);
  if (!fullPool.length) {
    if (typeof logSys === 'function') logSys('<span class="text-amber-300">此階級目前尚無可選技能書。</span>');
    return false;
  }

  _lrSkillBoxActiveUid = item.uid;
  if (!keepFilter) _lrSkillBoxFilter = 'all';

  // 優先將「目前角色職業」排在最前方
  fullPool.sort((a, b) => {
    let aCur = a.cls === player.cls ? 0 : 1;
    let bCur = b.cls === player.cls ? 0 : 1;
    if (aCur !== bCur) return aCur - bCur;
    return (a.reqLv || 0) - (b.reqLv || 0);
  });

  const curClsCount = fullPool.filter(r => r.cls === player.cls).length;
  const pool = (_lrSkillBoxFilter === 'cur' && curClsCount > 0)
    ? fullPool.filter(r => r.cls === player.cls)
    : fullPool;

  if (typeof closeModal === 'function') {
    let im = document.getElementById('item-modal');
    if (im && !im.classList.contains('hidden')) closeModal();
  }

  let modal = document.getElementById('lr-skillbox-modal');
  if (!modal && typeof document !== 'undefined' && document.body) {
    modal = document.createElement('div');
    modal.id = 'lr-skillbox-modal';
    modal.className = 'm-overlay fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center';
    modal.onclick = function (ev) { if (ev.target === modal) closeLineageRSkillBox(); };
    document.body.appendChild(modal);
  }
  if (!modal) return false;
  const _useMobV2 = !!(typeof window !== 'undefined' && window.MobileV2 && typeof window.MobileV2.isEnabled === 'function' && window.MobileV2.isEnabled());
  modal.classList.toggle('m-overlay', _useMobV2);
  if (_useMobV2) {
    // 啟用 MobileV2 時由 .m-overlay CSS 控制四邊安全區／鍵盤避讓與橫向矮螢幕規則，不以 inline padding 覆蓋
    modal.style.cssText = '';
    if (typeof window.MobileV2.lockOverlayTouch === 'function') {
      window.MobileV2.lockOverlayTouch(modal, '#lr-skillbox-list, .m-scroll');
    }
  } else {
    modal.style.cssText = 'z-index:10250; padding: max(12px, env(safe-area-inset-top, 12px)) 10px max(12px, env(safe-area-inset-bottom, 12px)); overscroll-behavior: contain;';
  }

  let gm = LINEAGE_R_GRADE_META[grade] || LINEAGE_R_GRADE_META['英雄'];
  let curClsLabel = LINEAGE_R_CLS_LABELS[player.cls] || player.cls || '當前職業';
  let rowsHtml = pool.map(rec => {
    let sk = DB.skills[rec.skId];
    let bk = DB.items[rec.bookId];
    if (!sk || !bk) return '';
    let rowGm = LINEAGE_R_GRADE_META[rec.grade] || gm;
    let isCurCls = rec.cls === player.cls;
    let learned = lrHasSkill(player, rec.skId);
    let reqSkName = rec.reqSkill && DB.skills[rec.reqSkill] ? DB.skills[rec.reqSkill].n : '';
    let hasReq = !rec.reqSkill || lrHasSkill(player, rec.reqSkill);
    let clsLabel = LINEAGE_R_CLS_LABELS[rec.cls] || rec.cls;
    let iconUrl = (typeof getIconUrl === 'function') ? getIconUrl(bk) : (bk.img || '');
    let sbFrame = (typeof getSkillBookFrameClass === 'function') ? getSkillBookFrameClass(bk) : '';
    let tags = [
      `<span class="text-[10px] px-1.5 py-0.5 rounded font-bold" style="color:${rowGm.color};border:1px solid ${rowGm.border};background:${rowGm.bg};">${rec.grade}・${clsLabel} Lv.${rec.reqLv}</span>`,
      isCurCls ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/60 text-emerald-300 font-bold">當前職業</span>` : '',
      learned ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-500 text-slate-300">已習得</span>` : '',
      reqSkName ? `<span class="text-[10px] px-1.5 py-0.5 rounded ${hasReq ? 'bg-sky-950 border-sky-600/50 text-sky-300' : 'bg-amber-950 border-amber-600/50 text-amber-300'} border">前置：${reqSkName}${hasReq ? ' ✓' : ''}</span>` : ''
    ].filter(Boolean).join(' ');

    return `
      <div class="flex items-center justify-between gap-2.5 p-2.5 rounded-lg border ${isCurCls ? 'border-amber-500/60 bg-slate-900/95' : 'border-slate-700/80 bg-slate-900/70'}">
        <div class="flex items-start gap-2.5 min-w-0 flex-1">
          <img src="${iconUrl}" onerror="this.style.display='none'" class="w-11 h-11 object-contain rounded bg-slate-950 ${sbFrame || 'border border-slate-700'} shrink-0 mt-0.5">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-bold text-sm" style="color:${rowGm.color};">${bk.n}</span>
              ${tags}
            </div>
            <div class="text-[11px] text-slate-300 mt-1 leading-relaxed">${sk.desc || bk.d || ''}</div>
          </div>
        </div>
        <button type="button" onclick="this.disabled=true;if(!claimLineageRSkillBox('${item.uid}', '${rec.bookId}'))this.disabled=false;" class="btn px-3.5 py-2 text-xs font-bold shrink-0" style="min-height:44px;background:${rowGm.bg};border-color:${rowGm.border};color:#fff;">選擇領取</button>
      </div>
    `;
  }).join('');

  const cardStyle = _useMobV2
    ? `border-color:${gm.border};`
    : `border-color:${gm.border}; display:flex; flex-direction:column; max-height:86vh; max-height:calc(100dvh - 28px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)); overflow:hidden;`;
  const listStyle = _useMobV2
    ? ''
    : 'flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:contain; touch-action:pan-y;';
  modal.innerHTML = `
    <div id="lr-skillbox-card" class="${_useMobV2 ? 'm-card ' : ''}w-full max-w-2xl bg-slate-950/95 rounded-2xl border-2 shadow-2xl" style="${cardStyle}">
      <div class="${_useMobV2 ? 'm-head ' : ''}flex items-center justify-between px-4 py-3 border-b border-slate-700 shrink-0" style="background:${gm.bg};">
        <div class="min-w-0 pr-2">
          <div class="text-base sm:text-lg font-bold truncate" style="color:${gm.color};">📦 ${boxDef.n}</div>
          <div class="text-xs text-slate-200 mt-0.5">剩餘持有：${item.cnt || 1} 個 — 請點選欲領取的${grade === '神話' ? '神話／唯一' : grade}階技能書（每次消耗 1 箱）</div>
        </div>
        <button type="button" onclick="closeLineageRSkillBox()" class="btn px-3 py-2 bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200 font-bold shrink-0" style="min-height:${_useMobV2 ? '44px' : '40px'};">✕ 關閉</button>
      </div>
      <div class="${_useMobV2 ? 'm-head ' : ''}flex items-center gap-2 px-4 py-2 border-b border-slate-800 bg-slate-900/90 shrink-0">
        <button type="button" onclick="setLineageRSkillBoxFilter('all')" class="btn px-3 py-1.5 text-xs font-bold ${_lrSkillBoxFilter === 'all' ? 'bg-amber-700 border-amber-400 text-white' : 'bg-slate-800 border-slate-600 text-slate-300'}" style="min-height:${_useMobV2 ? '40px' : '36px'};">全部職業 (${fullPool.length})</button>
        <button type="button" onclick="setLineageRSkillBoxFilter('cur')" ${curClsCount === 0 ? 'disabled' : ''} class="btn px-3 py-1.5 text-xs font-bold ${curClsCount === 0 ? 'opacity-50 cursor-not-allowed bg-slate-800 border-slate-700 text-slate-500' : (_lrSkillBoxFilter === 'cur' ? 'bg-emerald-700 border-emerald-400 text-white' : 'bg-slate-800 border-slate-600 text-slate-300')}" style="min-height:${_useMobV2 ? '40px' : '36px'};">🎯 只看${curClsLabel} (${curClsCount})</button>
      </div>
      <div id="lr-skillbox-list" class="${_useMobV2 ? 'm-scroll ' : ''}p-3 sm:p-4 flex flex-col gap-2" style="${listStyle}">${rowsHtml}</div>
    </div>
  `;
  modal.classList.remove('hidden');
  if (_useMobV2 && typeof window.MobileV2.pushModal === 'function') {
    window.MobileV2.pushModal(modal);
  }
  return true;
}

function closeLineageRSkillBox() {
  _lrSkillBoxActiveUid = null;
  if (typeof document === 'undefined') return;
  let modal = document.getElementById('lr-skillbox-modal');
  if (modal) {
    modal.classList.add('hidden');
    if (typeof window !== 'undefined' && window.MobileV2 && typeof window.MobileV2.popModal === 'function') {
      window.MobileV2.popModal(modal);
    }
  }
}

function claimLineageRSkillBox(boxUid, bookId) {
  if (_lrClaimLock) return false;
  if (typeof runItemTransaction === 'function' && (typeof _itemTransaction === 'undefined' || !_itemTransaction)) {
    return runItemTransaction('開啟自選技能箱', () => claimLineageRSkillBox(boxUid, bookId));
  }
  _lrClaimLock = true;
  try {
    let idx = (player.inv || []).findIndex(i => i && i.uid === boxUid);
    if (idx === -1) {
      if (typeof logSys === 'function') logSys('<span class="text-red-400">背包中已無對應自選技能箱。</span>');
      closeLineageRSkillBox();
      return false;
    }
    let boxItem = player.inv[idx];
    let boxDef = DB.items[boxItem.id];
    if (!boxDef || boxDef.eff !== 'r_skillbox') return false;
    let validPool = _lrSkillBoxPool(boxDef.boxGrade);
    if (!validPool.some(r => r.bookId === bookId) || !DB.items[bookId]) {
      if (typeof logSys === 'function') logSys('<span class="text-red-400">無效的技能書選擇。</span>');
      return false;
    }

    const curCnt = (typeof boxItem.cnt === 'number' && boxItem.cnt > 0) ? boxItem.cnt : 1;
    boxItem.cnt = curCnt - 1;
    if (boxItem.cnt <= 0) player.inv.splice(idx, 1);

    gainItem(bookId, 1, false, true);
    if (typeof logSys === 'function') {
      logSys(`<span class="text-amber-300 font-bold">📦 開啟【${boxDef.n}】，自選獲得【${DB.items[bookId].n}】×1！</span>`);
    }
    if (typeof saveGame === 'function') saveGame();
    if (typeof renderTabs === 'function') renderTabs(true);
    if (typeof updateUI === 'function') updateUI();
    closeLineageRSkillBox();
    return true;
  } finally {
    _lrClaimLock = false;
  }
}

// =========================================================================
// 六、Phase 9（妖精 13 招 + 法師 8 招）完整實戰機制與主動技管線
// =========================================================================
function _lrNowTicks() {
  return (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
}

function lrApplyPhase9Stats(p, d) {
  if (!p || !d) return;
  let bf = p.buffs || {};
  // --- 妖精一般／進階實用增益 ---
  if (bf.sk_elf_burning_arrow > 0) {
    d.rangedDmg = (d.rangedDmg || 0) + 4;
    d.rangedCrit = (d.rangedCrit || 0) + 4;
  }
  if (bf.sk_elf_earth_guardian > 0) {
    let egDr = 4 + ((p.lv >= 70) ? Math.min(6, Math.floor((p.lv - 66) / 4)) : 0);
    d.dr = (d.dr || 0) + egDr;
    d.ac = (d.ac || 0) - 5;
  }
  if (bf.sk_elf_cyclone > 0) {
    d.rangedHit = (d.rangedHit || 0) + 3;
    d.atkSpdPct = (d.atkSpdPct || 0) + 5;
  }
  if (bf.sk_elf_earth_splitter > 0) {
    d.meleeHit = (d.meleeHit || 0) + 3;
    d.dr = (d.dr || 0) + 2;
  }
  if (bf.sk_elf_earth_weapon > 0) {
    d.meleeHit = (d.meleeHit || 0) + 3;
    d.meleeDmg = (d.meleeDmg || 0) + 3;
    d.rangedHit = (d.rangedHit || 0) + 3;
    d.rangedDmg = (d.rangedDmg || 0) + 3;
    d.ac = (d.ac || 0) - 3;
  }
  if (bf.sk_elf_water_shot > 0) {
    d.rangedHit = (d.rangedHit || 0) + 5;
    d.rangedDmg = (d.rangedDmg || 0) + 3;
    d.mpR = (d.mpR || 0) + 4;
  }
  if (bf.sk_elf_eagle_eye > 0) {
    d.rangedCrit = (d.rangedCrit || 0) + 8;
    d.rangedCritDmg = (d.rangedCritDmg || 0) + 12;
    d.rangedHit = (d.rangedHit || 0) + 3;
  }
  if (bf.sk_elf_fire_shield > 0) {
    d.ac = (d.ac || 0) - 4;
    d.dr = (d.dr || 0) + 2;
    d.resFire = (d.resFire || 0) + 25;
  }
  if (bf.sk_elf_water_guard > 0) {
    d.dr = (d.dr || 0) + 3;
    d.resWater = (d.resWater || 0) + 25;
  }
  if (bf.sk_elf_magic_shield > 0) {
    d.mr = (d.mr || 0) + 15;
  }
  if (bf.sk_elf_gravity > 0) {
    d.ac = (d.ac || 0) - 3;
    d.dr = (d.dr || 0) + 2;
  }
  // --- 法師一般／進階實用增益與被動 ---
  if (bf.sk_mage_holy_defense > 0) {
    d.mr = (d.mr || 0) + 10;
    d.ac = (d.ac || 0) - 4;
  }
  if (bf.sk_mage_frost_armor > 0) {
    d.er = (d.er || 0) + 10;
    d.ac = (d.ac || 0) - 4;
    d.resWater = (d.resWater || 0) + 20;
  }
  if (bf.sk_mage_accurate_strike > 0) {
    let hasMeisterAcc = lrHasSkill(p, 'sk_mage_meister_accurate');
    d.meleeHit = (d.meleeHit || 0) + (hasMeisterAcc ? 10 : 5);
    d.magicHit = (d.magicHit || 0) + (hasMeisterAcc ? 7 : 3);
  }
  if (lrHasSkill(p, 'sk_mage_meister_accurate')) {
    d.magicHit = (d.magicHit || 0) + 4;
    d.meleeCrit = (d.meleeCrit || 0) + 4;
    d.rangedCrit = (d.rangedCrit || 0) + 4;
    d.magicCrit = (d.magicCrit || 0) + 4;
    d.extraMp = (d.extraMp || 0) + 2;
  }
}

function lrP9StatusResistBonus(ent, kind) {
  if (!ent) return 0;
  let bf = ent.buffs || {};
  let pct = 0;
  if (bf.sk_elf_burning_arrow > 0) pct += 3;
  if (bf.sk_elf_fire_shield > 0 && kind === 'stun') pct += 5;
  return pct;
}

function lrIsMagicShieldStatusImmune(ent, kind) {
  if (!ent || !ent.buffs || !(ent.buffs.sk_elf_magic_shield > 0)) return false;
  return kind === 'stun' || kind === 'paralyze' || kind === 'slow' || kind === 'hold' || kind === 'bind';
}

function lrP9DmgTakenMult(ent) {
  if (!ent || !ent.buffs) return 1.0;
  let m = 1.0;
  if (ent.buffs.sk_elf_burning_arrow > 0) m *= 0.95;
  if (ent.buffs.sk_elf_magic_shield > 0) m *= 0.95;
  return m;
}

function lrP9MobVulnMult(mob, isPhys) {
  if (!mob) return 1.0;
  let now = _lrNowTicks();
  let m = 1.0;
  if (!isPhys && (mob._lrWeakEleUntil || 0) > now) m *= 1.12;
  if (!isPhys && (mob._lrDecayVulnUntil || 0) > now) m *= 1.10;
  return m;
}

function lrP9MobHitPenalty(mob) {
  if (!mob) return 0;
  return ((mob._lrNoEvadeUntil || 0) > _lrNowTicks()) ? 5 : 0;
}

function lrP9MobSlowAddTicks(mob) {
  if (!mob) return 0;
  return ((mob._lrFrostChillUntil || 0) > _lrNowTicks()) ? 1 : 0;
}

function lrMobHealMult(mob) {
  if (!mob) return 1.0;
  let now = _lrNowTicks();
  if ((mob._lrRevHealUntil || 0) > now || (mob._lrDecayVulnUntil || 0) > now) return 0.5;
  return 1.0;
}

function lrTryElfElementStrikeMult(ent, dmg, isRanged) {
  if (!ent || !ent.buffs || dmg <= 0) return dmg;
  if (isRanged && ent.buffs.sk_elf_cyclone > 0 && Math.random() < 0.20) {
    return Math.max(1, Math.floor(dmg * 1.5));
  }
  if (!isRanged && ent.buffs.sk_elf_earth_splitter > 0 && Math.random() < 0.20) {
    return Math.max(1, Math.floor(dmg * 1.5));
  }
  return dmg;
}

function lrOnHolyDefenseCast(ent) {
  if (!ent) return 0;
  let sp = ((typeof magicIntSp === 'function' ? magicIntSp(ent.d || {}) : 0) +
            (typeof magicItemSp === 'function' ? magicItemSp(ent.d || {}) : 0)) || ((ent.d && ent.d.extraMp) || 0);
  let pool = Math.min(600, Math.max(180, 180 + Math.floor(sp * 12)));
  ent._lrHolyDefShield = pool;
  if (typeof logCombat === 'function') {
    logCombat(`<span class="text-sky-200 font-bold">【神聖防禦】</span>神聖光罩張開，可吸收 <b>${pool}</b> 點傷害！`, 'magic');
  }
  return pool;
}

function lrApplyHolyDefenseShield(dmg) {
  if (typeof player === 'undefined' || !player || dmg <= 0) return dmg;
  if (!player.buffs || !(player.buffs.sk_mage_holy_defense > 0) || !(player._lrHolyDefShield > 0)) {
    return dmg;
  }
  let absorbed = Math.min(dmg, player._lrHolyDefShield);
  player._lrHolyDefShield -= absorbed;
  let rem = dmg - absorbed;
  if (player._lrHolyDefShield <= 0) {
    player._lrHolyDefShield = 0;
    if (typeof logCombat === 'function') {
      logCombat('<span class="text-sky-300">【神聖防禦】護罩吸收已達上限並消散。</span>', 'magic');
    }
  }
  return rem;
}

function lrProcessPhase9MobDots(m, idx) {
  if (!m || m.curHp <= 0 || m._dead) return false;
  if (m._lrRevHealDot && m._lrRevHealDot.left > 0) {
    m._lrRevHealDot.left--;
    if (m._lrRevHealDot.left % 10 === 0) {
      let rd = m._lrRevHealDot.dmg || 40;
      m.curHp -= rd; m.justHit = 'magic';
      if (typeof mobWake === 'function') mobWake(m);
      if (typeof _dpsCreditDot === 'function') _dpsCreditDot('player', rd);
      if (typeof logCombat === 'function') logCombat(`<span class="${typeof getMobColor === 'function' ? getMobColor(m.lv) : ''}">${m.n}</span> 受到治癒逆行逆流傷害 ${rd} 點。`, 'dot');
      if (m.curHp <= 0) { m._lrRevHealDot = null; if (typeof killMob === 'function') killMob(idx); return true; }
      if (typeof state !== 'undefined' && !state.ff && typeof renderMobs === 'function') renderMobs();
    }
    if (m._lrRevHealDot && m._lrRevHealDot.left <= 0) m._lrRevHealDot = null;
  }
  if (m._lrDecayDot && m._lrDecayDot.left > 0) {
    m._lrDecayDot.left--;
    if (m._lrDecayDot.left % 10 === 0) {
      let dd = m._lrDecayDot.dmg || 50;
      m.curHp -= dd; m.justHit = 'magic';
      if (typeof mobWake === 'function') mobWake(m);
      if (typeof _dpsCreditDot === 'function') _dpsCreditDot('player', dd);
      if (typeof logCombat === 'function') logCombat(`<span class="${typeof getMobColor === 'function' ? getMobColor(m.lv) : ''}">${m.n}</span> 受到致命腐蝕毒傷 ${dd} 點。`, 'dot');
      if (m.curHp <= 0) { m._lrDecayDot = null; if (typeof killMob === 'function') killMob(idx); return true; }
      if (typeof state !== 'undefined' && !state.ff && typeof renderMobs === 'function') renderMobs();
    }
    if (m._lrDecayDot && m._lrDecayDot.left <= 0) m._lrDecayDot = null;
  }
  return m.curHp <= 0;
}

function _lrCalcP9MagicDamage(t, ele, diceSum, flatBase, tier) {
  let dStats = player.d || {};
  let spCoef = (typeof magicDamageCoef === 'function' && typeof magicAttrDefense === 'function')
    ? magicDamageCoef(dStats, magicAttrDefense(t, ele || 'none'), tier)
    : (1 + ((dStats.extraMp || 10) * 0.09));
  let base = (typeof magicBaseDamage === 'function')
    ? magicBaseDamage(diceSum, dStats, flatBase || 0, true)
    : (diceSum + (flatBase || 0) + (dStats.magicDmg || 0));
  let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : (t.mr || 0);
  if (t.st && t.st.muddywater > 0) effMr = Math.floor(effMr * 0.75);
  let _lrMag = (typeof lrMagicBonusParams === 'function') ? lrMagicBonusParams(player, '', { ele: ele || 'none' }) : null;
  let _ignMr = ((_lrMag && _lrMag.ignoreMrPct) || 0) + (typeof bossRelicIgnoreMrPct === 'function' ? bossRelicIgnoreMrPct(player) : 0) + (typeof rsGetSpellIgnoreMrPct === 'function' ? rsGetSpellIgnoreMrPct(player) : 0);
  if ((t._lrGreatRevealUntil || 0) > _lrNowTicks()) _ignMr += 10;
  if ((t._lrInvisBreakUntil || 0) > _lrNowTicks()) _ignMr += 12;
  if (_ignMr > 0) effMr = (typeof applySpellIgnoreMr === 'function') ? applySpellIgnoreMr(effMr, _ignMr) : Math.floor(effMr * (1 - Math.min(50, _ignMr) / 100));
  let _wpn = player.eq && player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
  let mrFactor = (_wpn && _wpn.spellIgnoreMr) ? 1 : (typeof mrMult === 'function' ? mrMult(Math.max(0, effMr)) : 1);
  let critRate = (dStats.magicCrit || 0) + ((_lrMag && _lrMag.bonusCrit) || 0) + lrP10MobCritBonus(t);
  let isCrit = Math.random() * 100 < critRate;
  let critMult = isCrit ? (1 + ((dStats.magicCritDmg || 30) / 100)) : 1.0;
  let dmg = Math.floor(base * spCoef * critMult * mrFactor);
  dmg = Math.max(1, dmg);
  if (typeof elementCounterMult === 'function') dmg = Math.max(1, Math.floor(dmg * elementCounterMult(ele || 'none', t.e)));
  if (typeof fragileMult === 'function') dmg = Math.max(1, Math.floor(dmg * fragileMult(t)));
  if (typeof wpnEnFinalMult === 'function') dmg = Math.max(1, Math.floor(dmg * wpnEnFinalMult(player.eq && player.eq.wpn)));
  if (typeof lrMobVulnerabilityMult === 'function') dmg = Math.max(1, Math.floor(dmg * lrMobVulnerabilityMult(t, false, false)));
  dmg = Math.max(1, Math.floor(dmg * lrP9MobVulnMult(t, false) * lrP10MobVulnMult(t, false) * lrP10OutDmgMult(player) * (typeof rlFuryMult === 'function' ? rlFuryMult() : 1)));
  if (typeof rsGetTargetDmgMult === 'function') dmg = Math.max(1, Math.floor(dmg * rsGetTargetDmgMult(player, t)));
  return { dmg, isCrit };
}

function lrDealSkillDmg(m, dmg, isMelee, ele, opts) {
  if (!m || m.curHp <= 0 || m._dead || (typeof player !== 'undefined' && player && player.dead)) return 0;
  let d = Math.max(0, Number(dmg) || 0);
  if (typeof egProcessMobIncomingDmg === 'function') d = egProcessMobIncomingDmg(m, d, player, !!isMelee, ele || 'none', false, opts || { isMagic: !isMelee });
  else if (typeof bossApplyResilienceCap === 'function') d = bossApplyResilienceCap(m, d);
  d = Math.max(0, Number(d) || 0);
  m.curHp -= d;
  if (d > 0 && typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, d);
  if (d > 0 && typeof reflectWallOnDamage === 'function') reflectWallOnDamage(m, d, isMelee ? 'melee' : 'magic', null);
  return d;
}

function lrCastPhase9Skill(skId, sk, cost, isFreeCast) {
  let kind = sk.lrP9Atk;
  if (!kind || typeof mapState === 'undefined' || !mapState || !Array.isArray(mapState.mobs)) return false;
  let now = _lrNowTicks();
  let spTotal = (typeof magicIntSp === 'function' ? magicIntSp(player.d || {}) : 0) +
                (typeof magicItemSp === 'function' ? magicItemSp(player.d || {}) : 0);
  spTotal = Math.max(8, spTotal || ((player.d && player.d.extraMp) || 10));

  if (kind === 'mage_frost_comet') {
    let live = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
    if (!live.length) return false;
    player.mp -= cost;
    if (!isFreeCast) player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    if (typeof playSpellFx === 'function') playSpellFx(sk.n, live[0], false);
    if (typeof playSpellFxBurstOnMob === 'function' && live.length > 1) {
      live.slice(1, 6).forEach((m, idx) => playSpellFxBurstOnMob('冰裂術', m, 190 + idx * 35, 1.05, { ax: 0.49, ay: 0.72, targetVc: 0.72, nw: 106, nh: 96 }));
    }
    let totalHit = 0, killed = 0;
    live.slice().forEach(m => {
      if (m.curHp <= 0 || m._dead) return;
      let rolled = (typeof roll === 'function') ? roll(7, 8) : 32;
      let { dmg } = _lrCalcP9MagicDamage(m, 'water', rolled, 28, sk.lrTier || 7);
      dmg = lrDealSkillDmg(m, dmg, false, 'water');
      m._lrFrostChillUntil = now + 40;
      m.justHit = 'water';
      if (typeof mobWake === 'function') mobWake(m);
      totalHit += dmg;
      if (m.curHp <= 0) {
        killed++;
        let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid);
        if (ri !== -1 && typeof killMob === 'function') killMob(ri);
      }
      if (player.dead) return;
    });
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-cyan-300">【${sk.n}】</span>全場極寒轟擊共 ${live.length} 名敵人，累計造成 <b>${totalHit}</b> 點水屬性魔法傷害並施加 4 秒極寒緩速${killed ? `（擊殺 ${killed} 名）` : ''}！`, 'skill');
    }
    if (typeof renderMobs === 'function') renderMobs();
    if (!isFreeCast && typeof hasMastery === 'function' && hasMastery('m_echo') && Math.random() < 0.25) {
      if (typeof logCombat === 'function') logCombat('<span class="text-sky-300 font-bold">【迴響精通】</span>冰霜彗星再次墜落！', 'magic');
      lrCastPhase9Skill(skId, sk, 0, true);
    }
    return true;
  }

  let t = (typeof getTarget === 'function') ? getTarget() : null;
  if (!t || t.curHp <= 0 || t._dead) return false;

  if (kind === 'elf_spirit_strike') {
    let wpn = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
    let arrowData = null;
    if (wpn && wpn.isBow && typeof consumeArrow === 'function') {
      arrowData = consumeArrow();
      if (!arrowData) return false;
      if (typeof playArrowFx === 'function') playArrowFx(player, t);
    }
    player.mp -= cost;
    if (!isFreeCast) player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    if (typeof playSpellFx === 'function') playSpellFx(sk.n, t, false);
    let isLarge = t.s === 'L';
    let dice = wpn ? (isLarge ? wpn.dmgL : wpn.dmgS) : 4;
    if (arrowData) dice = isLarge ? (wpn.dmgL + arrowData.dmgL) : (wpn.dmgS + arrowData.dmgS);
    let res = (typeof getPhysicalDmg === 'function')
      ? getPhysicalDmg(dice, t, wpn, arrowData, false, false, true, false)
      : { dmg: 50, hit: true, heavy: false, crit: false };
    let _elHsFull = (typeof mobHardSkin === 'function') ? mobHardSkin(t) : 0;
    let hsPen = (typeof consumeHardSkinRefund === 'function') ? consumeHardSkinRefund(res, _elHsFull, 0.15) : Math.floor(_elHsFull * 0.15);
    let totalDmg = Math.max(3, Math.floor((res.dmg + hsPen) * 2.2 * (player._setSwordSaint5 ? 1.15 : 1)));
    if (typeof lrMobVulnerabilityMult === 'function') {
      totalDmg = Math.max(3, Math.floor(totalDmg * lrMobVulnerabilityMult(t, true, !!(wpn && wpn.ranged))));
    }
    if (typeof rsGetTargetDmgMult === 'function') {
      totalDmg = Math.max(3, Math.floor(totalDmg * rsGetTargetDmgMult(player, t)));
    }
    if (typeof egProcessMobIncomingDmg === 'function') totalDmg = egProcessMobIncomingDmg(t, totalDmg, player, !(wpn && (wpn.isBow || wpn.ranged)), (typeof getWpnEle === 'function') ? getWpnEle(player.eq.wpn, wpn) : 'none', false, { isMagic: false });
    else if (typeof bossApplyResilienceCap === 'function') totalDmg = bossApplyResilienceCap(t, totalDmg);
    t.curHp -= totalDmg;
    t._lrNoEvadeUntil = now + 40;
    t.justHit = 'normal';
    if (typeof mobWake === 'function') mobWake(t);
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-cyan-200">【${sk.n}】</span>3 連精靈貫穿命中 <span class="${typeof getMobColor === 'function' ? getMobColor(t.lv) : ''}">${t.n}</span>，造成 <b>${totalDmg}</b> 點傷害並使目標 ER 閃避歸零、命中 -5（4秒）！`, 'skill');
    }
    if (t.curHp <= 0) { if (typeof killMob === 'function') killMob(mapState.targetIdx); }
    else if (typeof renderMobs === 'function') renderMobs();
    return true;
  }

  player.mp -= cost;
  if (!isFreeCast) player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
  if (typeof playSpellFx === 'function') playSpellFx(sk.n, t, false);

  if (kind === 'elf_element_weakness') {
    let rolled = (typeof roll === 'function') ? roll(4, 8) : 20;
    let { dmg } = _lrCalcP9MagicDamage(t, 'none', rolled, 16, 6);
    dmg = Math.max(1, Math.floor(dmg * 1.4));
    dmg = lrDealSkillDmg(t, dmg, false, 'none');
    t._lrWeakEleUntil = now + 100;
    t.justHit = 'magic';
    if (typeof mobWake === 'function') mobWake(t);
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-amber-300">【${sk.n}】</span>命中 <span class="${typeof getMobColor === 'function' ? getMobColor(t.lv) : ''}">${t.n}</span>，造成 <b>${dmg}</b> 點傷害並施加【弱化屬性】（四屬性抗性 -50%、承受魔法傷 +12%，10秒）！`, 'skill');
    }
  } else if (kind === 'mage_ice_eruption') {
    let rolled = (typeof roll === 'function') ? roll(9, 10) : 50;
    let { dmg, isCrit } = _lrCalcP9MagicDamage(t, 'water', rolled, 36, sk.lrTier || 8);
    dmg = lrDealSkillDmg(t, dmg, false, 'water');
    t._lrFrostChillUntil = now + 40;
    let froze = false;
    if (t.curHp > 0 && Math.random() < 0.35 && typeof applyMobStatus === 'function') {
      applyMobStatus(t, { kind: 'freeze', pbase: 65, dur: 2 }, sk.n);
      froze = true;
    }
    t.justHit = 'water';
    if (typeof mobWake === 'function') mobWake(t);
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-sky-300">【${sk.n}】</span>引爆地脈寒氣對 <span class="${typeof getMobColor === 'function' ? getMobColor(t.lv) : ''}">${t.n}</span> 造成 <b>${dmg}${isCrit ? '(爆)' : ''}</b> 點水屬性魔法傷害${froze ? '【冰凍 2秒】' : ''}並極寒緩速 4 秒！`, 'skill');
    }
    if (!isFreeCast && t.curHp > 0 && typeof hasMastery === 'function' && hasMastery('m_echo') && Math.random() < 0.30) {
      if (typeof logCombat === 'function') logCombat('<span class="text-sky-300 font-bold">【迴響精通】</span>冰之地裂術再度噴發！', 'magic');
      lrCastPhase9Skill(skId, sk, 0, true);
      return true;
    }
  } else if (kind === 'mage_reverse_heal') {
    let rolled = (typeof roll === 'function') ? roll(4, 7) : 16;
    let { dmg } = _lrCalcP9MagicDamage(t, 'none', rolled, 14, 6);
    dmg = lrDealSkillDmg(t, dmg, false, 'none');
    t._lrRevHealUntil = now + 80;
    t._lrRevHealDot = { dmg: Math.max(40, Math.floor(spTotal * 2.5)), left: 80 };
    t.justHit = 'magic';
    if (typeof mobWake === 'function') mobWake(t);
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-rose-300">【${sk.n}】</span>對 <span class="${typeof getMobColor === 'function' ? getMobColor(t.lv) : ''}">${t.n}</span> 造成 <b>${dmg}</b> 點逆流傷害並施加 8 秒【治癒逆行】（回復 -50%、每秒受 ${t._lrRevHealDot.dmg} 逆傷）！`, 'skill');
    }
  } else if (kind === 'mage_decay_potion') {
    let rolled = (typeof roll === 'function') ? roll(5, 8) : 22;
    let { dmg } = _lrCalcP9MagicDamage(t, 'none', rolled, 18, 6);
    dmg = lrDealSkillDmg(t, dmg, false, 'none');
    t._lrDecayVulnUntil = now + 80;
    t._lrDecayDot = { dmg: Math.max(50, Math.floor(spTotal * 3.0)), left: 80 };
    t.justHit = 'magic';
    if (typeof mobWake === 'function') mobWake(t);
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-purple-300">【${sk.n}】</span>對 <span class="${typeof getMobColor === 'function' ? getMobColor(t.lv) : ''}">${t.n}</span> 造成 <b>${dmg}</b> 點侵蝕傷害並施加 8 秒【致命腐蝕】（回復 -50%、受魔傷 +10%、每秒受 ${t._lrDecayDot.dmg} 毒傷）！`, 'skill');
    }
  }

  if (t.curHp <= 0) { if (typeof killMob === 'function') killMob(mapState.targetIdx); }
  else if (typeof renderMobs === 'function') renderMobs();
  return true;
}

// =========================================================================
// 七、Phase 10（全 9 職剩餘 17 招放置化轉譯）完整實戰機制與主動技管線
// =========================================================================
function _lrP10HasTeamAura(ent, sid) {
  if (!ent) return false;
  if (ent.buffs && (ent.buffs[sid] || 0) > 0) return true;
  if (typeof _teamAuraHas === 'function' && _teamAuraHas(sid, ent)) return true;
  return false;
}

function lrApplyPhase10Stats(p, d) {
  if (!p || !d) return;
  let bf = p.buffs || {};
  let wpn = (p.eq && p.eq.wpn && typeof DB !== 'undefined' && DB.items) ? DB.items[p.eq.wpn.id] : null;
  let isMeleeWpn = !!(wpn && !wpn.isBow && !wpn.ranged && !wpn.isWand);

  // 🏹 妖精
  if (bf.sk_elf_focus_will > 0) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 10;
  }
  if (lrHasSkill(p, 'sk_elf_bow_gale')) {
    d.atkSpdPct = (d.atkSpdPct || 0) + 6;
    d.rangedDmg = (d.rangedDmg || 0) + 5;
    d.rangedCrit = (d.rangedCrit || 0) + 4;
  }
  if (lrHasSkill(p, 'sk_elf_sword_burst') && isMeleeWpn) {
    d.meleeDmg = (d.meleeDmg || 0) + 6;
    d.meleeHit = (d.meleeHit || 0) + 6;
    d.atkSpdPct = (d.atkSpdPct || 0) + 10;
  }

  // 🔮 法師
  if (lrHasSkill(p, 'sk_mage_create_magic_wpn')) {
    d.extraMp = (d.extraMp || 0) + 3;
    d.magicDmg = (d.magicDmg || 0) + 6;
    d.magicHit = (d.magicHit || 0) + 6;
    d.meleeDmg = (d.meleeDmg || 0) + 6;
  }
  if (lrHasSkill(p, 'sk_mage_polymorph')) {
    d.mr = (d.mr || 0) + 8;
  }
  if (_lrP10HasTeamAura(p, 'sk_mage_aid_allies')) {
    d.dr = (d.dr || 0) + 6;
  }

  // 🐉 龍騎士
  if (lrHasSkill(p, 'sk_dragon_tyrant_eye')) {
    d.meleeCrit = (d.meleeCrit || 0) + 6;
    d.rangedCrit = (d.rangedCrit || 0) + 6;
    d.meleeHit = (d.meleeHit || 0) + 8;
    d.rangedHit = (d.rangedHit || 0) + 8;
    let hasAwk = (bf.sk_dragon_awaken_antares > 0 || bf.sk_dragon_awaken_falion > 0 || bf.sk_dragon_awaken_baraka > 0 || bf.sk_dragon_awaken_lindvior > 0);
    if (bf.sk_dragon_tyrant_eye > 0 && hasAwk) {
      d.meleeCritDmg = (d.meleeCritDmg || 0) + 20;
      d.rangedCritDmg = (d.rangedCritDmg || 0) + 20;
    }
  }

  // 🌀 幻術師
  if (lrHasSkill(p, 'sk_illu_invis_breaker')) {
    d.magicHit = (d.magicHit || 0) + 6;
    d.meleeHit = (d.meleeHit || 0) + 6;
    d.rangedHit = (d.rangedHit || 0) + 6;
  }
  if (_lrP10HasTeamAura(p, 'sk_illu_cube_ogre')) {
    d.meleeDmg = (d.meleeDmg || 0) + 6;
    d.meleeHit = (d.meleeHit || 0) + 6;
    d.atkSpdPct = (d.atkSpdPct || 0) + 4;
  }
  if (_lrP10HasTeamAura(p, 'sk_illu_cube_golem')) {
    d.ac = (d.ac || 0) - 10;
    d.dr = (d.dr || 0) + 6;
  }
  if (_lrP10HasTeamAura(p, 'sk_illu_cube_lich')) {
    d.extraMp = (d.extraMp || 0) + 4;
    d.magicDmg = (d.magicDmg || 0) + 4;
    d.magicHit = (d.magicHit || 0) + 6;
    d.mpR = (d.mpR || 0) + 4;
    d.mpReduce = Math.min(80, (d.mpReduce || 0) + 6);
  }
  if (_lrP10HasTeamAura(p, 'sk_illu_cube_avatar')) {
    d.meleeDmg = (d.meleeDmg || 0) + 14;
    d.rangedDmg = (d.rangedDmg || 0) + 14;
    d.magicDmg = (d.magicDmg || 0) + 14;
    d.meleeCrit = (d.meleeCrit || 0) + 5;
    d.rangedCrit = (d.rangedCrit || 0) + 5;
    d.magicCrit = (d.magicCrit || 0) + 5;
  }
}

function lrP10StatusResistBonus(ent, kind) {
  if (!ent) return 0;
  let pct = 0;
  if (ent.buffs && ent.buffs.sk_elf_focus_will > 0) pct += 5;
  if (_lrP10HasTeamAura(ent, 'sk_mage_aid_allies')) pct += 10;
  return pct;
}

function lrP10DmgTakenMult(ent, mob, isMagic) {
  if (!ent) return 1.0;
  let now = _lrNowTicks();
  let m = 1.0;
  if (_lrP10HasTeamAura(ent, 'sk_mage_aid_allies')) m *= 0.90;
  if (!isMagic && _lrP10HasTeamAura(ent, 'sk_illu_cube_golem')) m *= 0.94;
  if (ent.buffs && ent.buffs.sk_elf_life_call_shield > 0) m *= 0.85;
  if (ent.buffs && ent.buffs.sk_mage_immortal_revive > 0) m *= 0.80;
  if (mob && (mob._lrPolyWeakUntil || 0) > now) m *= 0.80;
  return m;
}

function lrP10MobVulnMult(mob, isPhys) {
  if (!mob) return 1.0;
  let now = _lrNowTicks();
  let m = 1.0;
  if ((mob._lrPolyWeakUntil || 0) > now) m *= 1.10;
  if ((mob._lrGreatRevealUntil || 0) > now) m *= 1.10;
  if (isPhys && (mob._lrBindMoveUntil || 0) > now) m *= 1.12;
  return m;
}

function lrP10OutDmgMult(ent) {
  if (!ent) return 1.0;
  let m = 1.0;
  let bf = ent.buffs || {};
  if (lrHasSkill(ent, 'sk_mage_create_magic_wpn') && (bf.sk_ench_wpn > 0 || bf.sk_bless_wpn > 0 || bf.sk_helm_str1 > 0)) {
    m *= 1.08;
  }
  if (bf.sk_mage_polymorph > 0) m *= 1.06;
  if (_lrP10HasTeamAura(ent, 'sk_illu_cube_avatar')) m *= 1.06;
  return m;
}

function lrP10MobSlowAddTicks(mob) {
  if (!mob) return 0;
  let now = _lrNowTicks();
  let add = 0;
  if ((mob._lrBlindCurseUntil || 0) > now) add += 2;
  if ((mob._lrBindMoveUntil || 0) > now) add += 3;
  return add;
}

function lrP10MobHitPenalty(mob) {
  if (!mob) return 0;
  return ((mob._lrBlindCurseUntil || 0) > _lrNowTicks()) ? 14 : 0;
}

function lrP10MobErReduction(ent, mob) {
  let now = _lrNowTicks();
  let red = 0;
  if (mob && ((mob._lrGreatRevealUntil || 0) > now || (mob._lrInvisBreakUntil || 0) > now)) red += 15;
  if (ent && ent.buffs && ent.buffs.sk_dragon_tyrant_eye > 0) red += 15;
  return red;
}

function lrP10MobCritBonus(mob) {
  if (!mob) return 0;
  return ((mob._lrBlindCurseUntil || 0) > _lrNowTicks()) ? 12 : 0;
}

function lrP10IgnoreHardSkinPct(ent) {
  if (!ent || !ent.buffs || !(ent.buffs.sk_dragon_tyrant_eye > 0)) return 0;
  let bf = ent.buffs;
  let hasAwk = (bf.sk_dragon_awaken_antares > 0 || bf.sk_dragon_awaken_falion > 0 || bf.sk_dragon_awaken_baraka > 0 || bf.sk_dragon_awaken_lindvior > 0);
  return hasAwk ? 0.25 : 0.18;
}

function lrP10HealMult(target) {
  return _lrP10HasTeamAura(target, 'sk_mage_aid_allies') ? 1.15 : 1.0;
}

function lrOnAidAlliesCast(ent) {
  if (!ent) return;
  let list = [];
  if (!ent.dead && (ent.mhp || 0) > 0) {
    let cur = ent === player ? (ent.hp || 0) : (ent.curHp || 0);
    list.push({ unit: ent, isMain: ent === player, ratio: cur / (ent.mhp || 1) });
  }
  let allies = (typeof player !== 'undefined' && player && Array.isArray(player.allies)) ? player.allies : [];
  allies.filter(a => a && a !== ent && !a._downed && (a.mhp || 0) > 0).sort((a, b) => ((a.curHp || 0) / (a.mhp || 1)) - ((b.curHp || 0) / (b.mhp || 1))).slice(0, 2).forEach(a => {
    list.push({ unit: a, isMain: false, ratio: (a.curHp || 0) / (a.mhp || 1) });
  });
  let total = 0;
  list.forEach(x => {
    let gain = Math.max(1, Math.floor((x.unit.mhp || 100) * 0.18));
    if (x.isMain) {
      let before = x.unit.hp || 0;
      x.unit.hp = Math.min(x.unit.mhp, before + gain);
      total += Math.max(0, x.unit.hp - before);
    } else {
      let before = x.unit.curHp || 0;
      x.unit.curHp = Math.min(x.unit.mhp, before + gain);
      total += Math.max(0, x.unit.curHp - before);
    }
  });
  if (typeof logCombat === 'function') {
    logCombat(`<span class="text-sky-300 font-bold">🛡️【援護盟友】</span>聖光湧動！立即為全隊治療 <b>${total}</b> HP 並展開 20 秒全隊援護結界！`, 'heal');
  }
  if (typeof updateUI === 'function') updateUI();
}

function lrOnPhase10PlayerNormalHit(ent, target, result, isRanged) {
  if (!ent || !target || !result || result.dmg <= 0 || target.curHp <= 0 || target._dead) return 0;
  let wpn = (ent.eq && ent.eq.wpn && typeof DB !== 'undefined' && DB.items) ? DB.items[ent.eq.wpn.id] : null;
  let extraTotal = 0;
  if (isRanged && lrHasSkill(ent, 'sk_elf_bow_gale') && Math.random() < 0.20) {
    let bonus = Math.max(1, Math.floor(result.dmg * 0.30));
    extraTotal += bonus;
    if (typeof logCombat === 'function') {
      logCombat(`<span class="text-emerald-300 font-bold">🏹【弓魂風湧】</span>疾風箭壓穿透 <span class="${typeof getMobColor === 'function' ? getMobColor(target.lv) : ''}">${target.n}</span>，追加 <b>${bonus}</b> 點風壓傷害！`, 'skill');
    }
  }
  if (!isRanged && wpn && !wpn.isBow && !wpn.ranged && !wpn.isWand && lrHasSkill(ent, 'sk_elf_sword_burst') && Math.random() < 0.18) {
    let bonus = Math.max(1, Math.floor(result.dmg * 0.45));
    extraTotal += bonus;
    if (typeof playSpellFx === 'function') { try { playSpellFx('劍魂星爆', target, false); } catch (e) {} }
    if (typeof logCombat === 'function') {
      logCombat(`<span class="text-amber-300 font-bold">⚔️【劍魂星爆】</span>星爆劍氣橫斬 <span class="${typeof getMobColor === 'function' ? getMobColor(target.lv) : ''}">${target.n}</span>，追加 <b>${bonus}</b> 點精靈劍氣！`, 'skill');
    }
  }
  return extraTotal;
}

function lrTryPhase10DeathSave() {
  if (typeof player === 'undefined' || !player) return false;
  let now = _lrNowTicks();
  // 1) 法師【終極返生術】不朽甦生（每 90 秒 1 次：保留 1 HP 立即回復 40% 最大 HP + 8 秒減傷 -20%）
  if (lrHasSkill(player, 'sk_mage_greater_resurrect') && (player._lrGreaterResCdUntil || 0) <= now) {
    player._lrGreaterResCdUntil = now + 900;
    let heal = Math.max(1, Math.floor((player.mhp || 100) * 0.40));
    player.hp = Math.min(player.mhp || 100, Math.max(1, heal));
    if (!player.buffs) player.buffs = {};
    player.buffs.sk_mage_immortal_revive = 8;
    if (typeof playSelfFx === 'function') { try { playSelfFx('終極返生術'); } catch (e) {} }
    if (typeof logSys === 'function') logSys(`<span class="text-amber-200 font-bold">✨【終極返生術・不朽甦生】抵消致命一擊！立即回復 ${heal} HP（40%）並展開 8 秒聖光護體（減傷 -20%，冷卻 90 秒）！</span>`);
    if (typeof logCombat === 'function') logCombat(`<span class="text-amber-200 font-bold">✨【不朽甦生】</span>奇蹟聖光保住性命並回復 <b>${heal}</b> HP！`, 'heal');
    if (typeof renderStatusIconBar === 'function') renderStatusIconBar();
    if (typeof updateUI === 'function') updateUI();
    return true;
  }
  // 2) 妖精【生命呼喚】生命呼喚庇護（每 60 秒 1 次：回復 35% 最大 HP + 解 1 個負面狀態 + 6 秒減傷 -15%）
  if (lrHasSkill(player, 'sk_elf_life_call') && (player._lrLifeCallSelfCdUntil || 0) <= now) {
    player._lrLifeCallSelfCdUntil = now + 600;
    let heal = Math.max(1, Math.floor((player.mhp || 100) * 0.35));
    player.hp = Math.min(player.mhp || 100, Math.max(1, heal));
    if (player.statuses) {
      const badKeys = ['stun', 'freeze', 'stone', 'paralyze', 'sleep', 'poison', 'burn', 'scald', 'bleed', 'silence', 'magicseal', 'weaken', 'disease', 'blind', 'slow', 'armorBreak'];
      for (let k of badKeys) {
        if ((player.statuses[k] || 0) > 0) { player.statuses[k] = 0; break; }
      }
    }
    if (!player.buffs) player.buffs = {};
    player.buffs.sk_elf_life_call_shield = 6;
    if (typeof playSelfFx === 'function') { try { playSelfFx('生命呼喚'); } catch (e) {} }
    if (typeof logSys === 'function') logSys(`<span class="text-emerald-300 font-bold">🌿【生命呼喚庇護】水精靈守護免死！回復 ${heal} HP（35%）、淨化 1 項異常並展開 6 秒減傷護體（冷卻 60 秒）！</span>`);
    if (typeof logCombat === 'function') logCombat(`<span class="text-emerald-300 font-bold">🌿【生命呼喚】</span>精靈奇蹟回復 <b>${heal}</b> HP 並淨化負面狀態！`, 'heal');
    if (typeof renderStatusIconBar === 'function') renderStatusIconBar();
    if (typeof updateUI === 'function') updateUI();
    return true;
  }
  return false;
}

function lrTryLifeCallAutoRevive(ally) {
  if (typeof player === 'undefined' || !player || !ally || !ally._downed) return false;
  let now = _lrNowTicks();
  if ((player._lrLifeCallAllyCdUntil || 0) > now) return false;
  let hasCarrier = (!player.dead && lrHasSkill(player, 'sk_elf_life_call')) ||
    (Array.isArray(player.allies) && player.allies.some(a => a && !a._downed && lrHasSkill(a, 'sk_elf_life_call')));
  if (!hasCarrier) return false;
  player._lrLifeCallAllyCdUntil = now + 600;
  ally._downed = false;
  ally.curHp = ally.mhp || 1;
  ally.mp = ally.mmp || 0;
  ally._reviveCd = 0;
  ally.statuses = {};
  if (typeof logSys === 'function') logSys(`<span class="text-emerald-300 font-bold">🌿【生命呼喚】精靈奇蹟自動復活協力傭兵 ${ally._allyName}（100% 滿血滿魔，免消耗卷軸，冷卻 60 秒）！</span>`);
  if (typeof playSelfFx === 'function') { try { setTimeout(function () { playSelfFx('生命呼喚', (typeof _partyMemberRect === 'function') ? _partyMemberRect(ally) : null); }, 30); } catch (e) {} }
  if (typeof renderSquadPanel === 'function') { try { renderSquadPanel(); } catch (e) {} }
  if (typeof updateUI === 'function') updateUI();
  return true;
}

function lrOnGreaterResurrectAlly(targetAlly) {
  if (typeof player === 'undefined' || !player || !lrHasSkill(player, 'sk_mage_greater_resurrect')) return;
  let allies = Array.isArray(player.allies) ? player.allies : [];
  let extraCount = 0;
  allies.forEach(a => {
    if (!a) return;
    if (a === targetAlly || a._downed) {
      if (a !== targetAlly && a._downed) extraCount++;
      a._downed = false;
      a.curHp = a.mhp || 1;
      a.mp = a.mmp || 0;
      a._reviveCd = 0;
      a.statuses = {};
      if (!a.buffs) a.buffs = {};
      a.buffs.sk_mage_immortal_revive = 8;
    }
  });
  if (typeof logSys === 'function') {
    logSys(`<span class="text-amber-200 font-bold">✨【終極返生術】全隊以 100% 滿血滿魔甦生${extraCount > 0 ? `（含額外復活 ${extraCount} 名倒地隊友）` : ''}，並獲 8 秒聖光減傷 -20%！</span>`);
  }
}

function lrCastPhase10Skill(skId, sk, cost, isFreeCast) {
  let kind = sk.lrP10Atk;
  if (!kind || typeof mapState === 'undefined' || !mapState || !Array.isArray(mapState.mobs)) return false;
  let now = _lrNowTicks();
  let spTotal = (typeof magicIntSp === 'function' ? magicIntSp(player.d || {}) : 0) +
                (typeof magicItemSp === 'function' ? magicItemSp(player.d || {}) : 0);
  spTotal = Math.max(8, spTotal || ((player.d && player.d.extraMp) || 10));

  if (kind === 'mage_polymorph' || kind === 'mage_greater_reveal') {
    let live = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
    if (!live.length) return false;
    player.mp -= cost;
    if (!isFreeCast) player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    if (typeof playSpellFx === 'function') playSpellFx(sk.n, live[0], false);
    let isPoly = (kind === 'mage_polymorph');
    if (isPoly) {
      if (!player.buffs) player.buffs = {};
      player.buffs.sk_mage_polymorph = 20;
    } else {
      if (!player.buffs) player.buffs = {};
      player.buffs.sk_reveal = Math.max(player.buffs.sk_reveal || 0, 180);
    }
    let totalHit = 0, killed = 0;
    live.slice().forEach(m => {
      if (m.curHp <= 0 || m._dead) return;
      let rolled = (typeof roll === 'function') ? roll(6, 8) : 27;
      let { dmg } = _lrCalcP9MagicDamage(m, 'none', rolled, 24, sk.lrTier || 7);
      dmg = Math.max(1, Math.floor(dmg * (isPoly ? 1.45 : 1.60)));
      dmg = lrDealSkillDmg(m, dmg, false, 'none');
      if (isPoly) m._lrPolyWeakUntil = now + 80;
      else m._lrGreatRevealUntil = now + 60;
      m.justHit = 'magic';
      if (typeof mobWake === 'function') mobWake(m);
      totalHit += dmg;
      if (m.curHp <= 0) {
        killed++;
        let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid);
        if (ri !== -1 && typeof killMob === 'function') killMob(ri);
      }
      if (player.dead) return;
    });
    if (typeof logCombat === 'function') {
      logCombat(isPoly
        ? `施放 <span class="font-bold text-amber-300">🐑【${sk.n}】</span>羊形虛化全場 ${live.length} 名敵人造成 <b>${totalHit}</b> 點傷害（8 秒敵傷 -20%、受全傷 +10%${killed ? `，擊殺 ${killed} 名` : ''}）！`
        : `施放 <span class="font-bold text-sky-300">👁️【${sk.n}】</span>全場真視衝擊 ${live.length} 名敵人造成 <b>${totalHit}</b> 點傷害（6 秒迴避 -15、MR -10%、受全傷 +10%${killed ? `，擊殺 ${killed} 名` : ''}）！`, 'skill');
    }
    if (typeof renderMobs === 'function') renderMobs();
    if (typeof renderStatusIconBar === 'function') renderStatusIconBar();
    return true;
  }

  let t = (typeof getTarget === 'function') ? getTarget() : null;
  if (!t || t.curHp <= 0 || t._dead) return false;

  if (kind === 'warrior_bind_move') {
    let wpn = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
    player.mp -= cost;
    if (!isFreeCast) player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    if (typeof playSpellFx === 'function') playSpellFx(sk.n, t, false);
    let isLarge = t.s === 'L';
    let dice = wpn ? (isLarge ? wpn.dmgL : wpn.dmgS) : 8;
    let res = (typeof getPhysicalDmg === 'function')
      ? getPhysicalDmg(dice, t, wpn, null, false, false, true, false)
      : { dmg: 60 };
    let _wbHsFull = (typeof mobHardSkin === 'function') ? mobHardSkin(t) : 0;
    let hsPen = (typeof consumeHardSkinRefund === 'function') ? consumeHardSkinRefund(res, _wbHsFull, 0.20) : Math.floor(_wbHsFull * 0.20);
    let totalDmg = Math.max(4, Math.floor((res.dmg + hsPen) * 1.90 * (player._setSwordSaint5 ? 1.15 : 1)));
    if (typeof lrMobVulnerabilityMult === 'function') totalDmg = Math.max(4, Math.floor(totalDmg * lrMobVulnerabilityMult(t, true, false)));
    totalDmg = Math.max(4, Math.floor(totalDmg * lrP10MobVulnMult(t, true) * lrP10OutDmgMult(player)));
    if (typeof rsGetTargetDmgMult === 'function') totalDmg = Math.max(4, Math.floor(totalDmg * rsGetTargetDmgMult(player, t)));
    totalDmg = lrDealSkillDmg(t, totalDmg, true, (typeof getWpnEle === 'function') ? getWpnEle(player.eq.wpn, wpn) : 'none');
    t._lrBindMoveUntil = now + 50;
    t._lrNoEvadeUntil = Math.max(t._lrNoEvadeUntil || 0, now + 50);
    t.justHit = 'normal';
    if (typeof mobWake === 'function') mobWake(t);
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-amber-300">⛓️【${sk.n}】</span>重鐵鎖鏈抽擊 <span class="${typeof getMobColor === 'function' ? getMobColor(t.lv) : ''}">${t.n}</span> 造成 <b>${totalDmg}</b> 點傷害（5 秒迴避歸零、攻速 -30%、受物傷 +12%）！`, 'skill');
    }
    if (t.curHp <= 0) { if (typeof killMob === 'function') killMob(mapState.targetIdx); }
    else if (typeof renderMobs === 'function') renderMobs();
    return true;
  }

  player.mp -= cost;
  if (!isFreeCast) player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
  if (typeof playSpellFx === 'function') playSpellFx(sk.n, t, false);

  if (kind === 'dark_blind_curse') {
    let live = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
    let tgts = [t];
    let second = live.find(m => m !== t);
    if (second) tgts.push(second);
    let total = 0;
    tgts.forEach(m => {
      let rolled = (typeof roll === 'function') ? roll(6, 8) : 27;
      let { dmg } = _lrCalcP9MagicDamage(m, 'none', rolled, 22, 7);
      dmg = Math.max(1, Math.floor(dmg * 1.75));
      dmg = lrDealSkillDmg(m, dmg, false, 'none');
      m._lrBlindCurseUntil = now + 60;
      m.justHit = 'magic';
      if (typeof mobWake === 'function') mobWake(m);
      total += dmg;
      if (m.curHp <= 0) {
        let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid);
        if (ri !== -1 && typeof killMob === 'function') killMob(ri);
      }
      if (player.dead) return;
    });
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-purple-300">🌑【${sk.n}】</span>暗影噩夢貫穿 ${tgts.length} 名敵人造成 <b>${total}</b> 點傷害（6 秒命中 -14、被爆擊率 +12%、攻速 -20%）！`, 'skill');
    }
    if (typeof renderMobs === 'function') renderMobs();
    return true;
  }

  if (kind === 'illu_invis_breaker') {
    let rolled = (typeof roll === 'function') ? roll(6, 9) : 30;
    let { dmg } = _lrCalcP9MagicDamage(t, 'none', rolled, 26, sk.lrTier || 7);
    dmg = Math.max(1, Math.floor(dmg * 1.70));
    dmg = lrDealSkillDmg(t, dmg, false, 'none');
    t._lrInvisBreakUntil = now + 60;
    t.justHit = 'magic';
    if (typeof mobWake === 'function') mobWake(t);
    if (typeof logCombat === 'function') {
      logCombat(`施放 <span class="font-bold text-fuchsia-300">🔮【${sk.n}】</span>精神震盪命中 <span class="${typeof getMobColor === 'function' ? getMobColor(t.lv) : ''}">${t.n}</span> 造成 <b>${dmg}</b> 點傷害（6 秒目標迴避 -15、MR -12%）！`, 'skill');
    }
  }

  if (t.curHp <= 0) { if (typeof killMob === 'function') killMob(mapState.targetIdx); }
  else if (typeof renderMobs === 'function') renderMobs();
  return true;
}
