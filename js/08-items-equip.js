// 🥚 遺物蛋 → 孵出的寵物（單一真相·useItem 的分派表）：eff 欄位對應 js/00 的 relic_*_egg 定義，pet 必須是 js/22 PET_BOOK 既有型態名。
//    aura＝碎裂訊息中的氣息名（「蛋殼在○○的氣息中碎裂……」）。新增蛋＝這裡加一列即可，分派邏輯不必動。
const RELIC_EGG_PETS = {
    cursedegg:   { pet: '詛咒蜥蜴', aura: '詛咒' },
    doomegg:     { pet: '厄運蜥蜴', aura: '厄運' },
    doomsdayegg: { pet: '破滅蜥蜴', aura: '破滅' },
    calamityegg: { pet: '災厄蜥蜴', aura: '災厄' }
};

// 戰鬥掉落的 gainItem 熱路徑：同一背包以完整 itemSig 建一次索引。
// 補跑與一般戰鬥共用；_lockMergeOff 製作流程仍走原本線性搜尋。未命中一律回退掃描，避免中途改裝造成漏合併。
let _catchupGainItemIndex = null;
let _catchupAutoSortPending = false;
function resetCatchupGainItemIndex() { _catchupGainItemIndex = null; }
function deferCatchupAutoSort() { _catchupAutoSortPending = true; }
function flushCatchupAutoSort() {
    if (!_catchupAutoSortPending) return;
    _catchupAutoSortPending = false;
    try { if (typeof autoSortInventory === 'function') autoSortInventory(); } catch (e) {}
}
function discardCatchupAutoSort() { _catchupAutoSortPending = false; }
function _catchupGainItemIndexActive() {
    return !_lockMergeOff && typeof state !== 'undefined' && !!state.running;
}
function _buildCatchupGainItemIndex() {
    let inv = player && Array.isArray(player.inv) ? player.inv : [];
    let bySig = new Map();
    for (let index = 0; index < inv.length; index++) {
        let item = inv[index];
        if (!item || item.gw) continue;
        let sig = itemSig(item);
        if (!bySig.has(sig)) bySig.set(sig, { item: item, index: index });
    }
    _catchupGainItemIndex = {
        inv: inv,
        length: inv.length,
        first: inv.length ? inv[0] : null,
        last: inv.length ? inv[inv.length - 1] : null,
        bySig: bySig
    };
    return _catchupGainItemIndex;
}
function _findCatchupGainItemStack(probe) {
    let inv = player.inv;
    let cache = _catchupGainItemIndex;
    let first = inv.length ? inv[0] : null;
    let last = inv.length ? inv[inv.length - 1] : null;
    if (!cache || cache.inv !== inv || cache.length !== inv.length || cache.first !== first || cache.last !== last) {
        cache = _buildCatchupGainItemIndex();
    }

    let sig = itemSig(probe);
    let entry = cache.bySig.get(sig);
    if (entry && inv[entry.index] === entry.item && !entry.item.gw && sameItemSig(entry.item, probe)) return entry.item;
    if (entry) cache = _buildCatchupGainItemIndex();
    entry = cache.bySig.get(sig);
    if (entry && inv[entry.index] === entry.item && !entry.item.gw && sameItemSig(entry.item, probe)) return entry.item;

    // 索引未命中仍保留舊路徑，涵蓋補跑讓步期間玩家修改物品簽章的極端情況。
    for (let index = 0; index < inv.length; index++) {
        let item = inv[index];
        if (item && !item.gw && sameItemSig(item, probe)) {
            cache.bySig.set(sig, { item: item, index: index });
            return item;
        }
    }
    return null;
}
function _rememberCatchupGainItemStack(item) {
    let cache = _catchupGainItemIndex;
    let inv = player.inv;
    if (!cache || cache.inv !== inv || cache.length + 1 !== inv.length || inv[inv.length - 1] !== item) {
        resetCatchupGainItemIndex();
        return;
    }
    let index = inv.length - 1;
    let sig = itemSig(item);
    if (!cache.bySig.has(sig)) cache.bySig.set(sig, { item: item, index: index });
    cache.length = inv.length;
    cache.first = inv.length ? inv[0] : null;
    cache.last = item;
}
let _craftQualityTier = 0;   // 🔥 第二波過熱鍛造：裝備初始品質（0=普通, 1=優良；由 doCraft try/finally 嚴格控制）
function gainItem(id, cnt=1, silent=false, forceNormal=false, affixOld=false, deferUi=false, fixedAffixes=null, blessRate=null) {   // ⚠️ 第 7 參供既定詞綴來源；第 8 參供製作等來源指定祝福率
    let _deferCatchupUi = !deferUi && typeof state !== 'undefined' && !!state.ff;
    // 卷軸變祝福／詛咒機率：各 1%（互斥）
    if (!forceNormal && (id === 'scroll_weapon' || id === 'scroll_armor')) {
        let _r = lootRng('scrollvar');   // 🎲 committed RNG（防 SL 重抽卷軸祝福/詛咒變體）
        if (_r < 0.01) id = id + '_b';        // 1% 變成祝福的
        else if (_r < 0.02) id = id + '_c';   // 1% 變成詛咒的
    }

    let d = DB.items[id];
    
    // 安全防護：若資料庫還沒設定 _b 祝福／_c 詛咒卷軸，退回給普通版
    // 🔧 v3.8.34 修正：原本 .replace('_b','').replace('_c','') 沒有限定「結尾」，
    //    任何 id 只要中間剛好含有 _b 或 _c 子字串（如 sherine_crystal_relic 的 "_c"rystal）都會被誤砍，
    //    改用結尾錨定的正則，只在確實是 _b/_c 結尾時才剝除。
    if (!d) {
        id = id.replace(/_[bc]$/, '');
        d = DB.items[id];
    }
    if (typeof _itemTransaction !== 'undefined' && _itemTransaction) {
        if (!d || !Number.isSafeInteger(cnt) || cnt <= 0) _itemTransactionAbort('無效的製作或兌換獎勵');
    }
    // 🔧 v3.8.34 保險：兩次查詢都找不到定義，直接擋下不生成幽靈道具（避免壞 id 混進存檔，日後渲染/tooltip 各處都要防呆）
    if (!d) { console.warn('[gainItem] 找不到道具定義，已略過：', id); return null; }

    // 🗡️ 裝備收集冊：獲得任何武器/防具/飾品(非箭矢)即登錄圖鑑（永久·只增不減）
    if (typeof registerEquipObtained === 'function') registerEquipObtained(id);
    // 🧰 道具收集冊：獲得任何可分類道具即登錄（藥水/卷軸/技能書/材料/其他）
    if (typeof registerMiscObtained === 'function') registerMiscObtained(id);
    // 🏺 遺物收集冊：獲得任何遺物即登錄（獨立圖鑑）
    if (typeof registerRelicObtained === 'function') registerRelicObtained(id);

    // 💎 v7.0 全裝備遺物石：獲得即骰 10%~50% 效能並檢查掛機自動分解
    if (d && d.relicStone && typeof rsHandleGainRelicStone === 'function') {
        let _rOut = rsHandleGainRelicStone(id, cnt, silent, forceNormal);
        if (!deferUi && !_deferCatchupUi && typeof renderTabs === 'function') renderTabs();
        return _rOut;
    }

    // 🔧 持有上限 maxHold（如精靈的私語=10）：裁切本次獲得量使總持有不超過上限；已達上限則不獲得
    if (d && d.maxHold) {
        let _inTxn = typeof _itemTransaction !== 'undefined' && _itemTransaction;
        let _held = player.inv.reduce((s, i) => s + (i.id === id ? (_inTxn ? _itemTransactionCount(i.cnt) : (i.cnt || 0)) : 0), 0);
        if (_inTxn && _held + cnt > d.maxHold) _itemTransactionAbort('獎勵超過持有上限');
        if (_held >= d.maxHold) return null;
        if (_held + cnt > d.maxHold) cnt = d.maxHold - _held;
    }

    let bless = false;
    let anc = false;
    let attr = false;   
    
    if (!forceNormal && !_noAffixCtx && d && !isRelic(d) && ((d.type === 'wpn' && !d.isArrow) || d.type === 'arm' || d.type === 'acc')) {   // 🦴 _noAffixCtx：白板（寵物裝備製作）→ 不附詞綴；🏺 遺物永不附詞綴（不會祝福/賦予）
        // 詞綴：一般頭目與製作 10%；席琳頭目 20%、瘋狂席琳頭目 30%；其他來源基礎 1%。箭矢/遺物/白板不附加。
        //   🗑️ v3.5.87 舊制 rollAffixesOld 已刪（與新制 byte-identical·affixOld 參數棄用不再分派）
        let _af = (fixedAffixes && typeof fixedAffixes === 'object')
            ? { attr: !!fixedAffixes.attr, bless: fixedAffixes.bless === 'cursed' ? 'cursed' : !!fixedAffixes.bless, anc: !!fixedAffixes.anc }
            : rollAffixesNew(Number.isFinite(blessRate) ? blessRate : ((_lootMobInfo && _lootMobInfo.boss) ? 0.10 : 0.01));
        attr = _af.attr; bless = _af.bless; anc = _af.anc;
        if (_forceBless) bless = true;   // 🔧 v3.1.27 製作材料含祝福裝備→成品必定祝福（僅在此裝備詞綴分支·寵物白板 _noAffixCtx 已於上方擋掉）
    }

    // 🔮 席琳套裝詞綴：⚠️v3.1.68 起「不再出現於裝備上」——原掉落擲骰(0.1%/0.5%/5%)與席琳製作(_forceSherineSet)附加皆停用。
    //   套裝效果改由「席琳遺骸」承載（gainSherineRemains·killMob 掉落／NPC 伊奧兌換／菈克希絲拆分）；
    //   既有裝備上的舊詞綴保留顯示（名稱前綴/資訊欄）但不再計入套裝件數（recomputeStats 只掃遺骸欄）。
    let seteff = false;

    let _tEn = 0;   // 🏛️ v3.0.83 傳統模式已取消：掉落自帶強化值停用（任何來源恆 +0·手動強化照常）
    let _qTier = (!forceNormal && !_noAffixCtx && _craftQualityTier > 0 && d && !isRelic(d) && ((d.type === 'wpn' && !d.isArrow) || d.type === 'arm' || d.type === 'acc')) ? _craftQualityTier : 0;
    let _probe = { id: id, en: _tEn, bless: bless, anc: anc, attr: attr, seteff: seteff };
    if (_qTier > 0) _probe.qualityTier = _qTier;
    // 🔒 v3.6.92 改為「併入鎖定堆疊」（用戶拍板·取代 v3.5.84 的分裂制）：鎖定的物品再次獲得→直接併同一格，
    //    整疊都受鎖定保護（＝要用就得先手動解鎖整疊）。同簽章永遠只有一格是本作現行不變量，
    //    倉庫(js/12 _whStackFind)、載入合併(js/13 consolidateInventory)、上鎖/解鎖(js/10 toggleLock) 皆同口徑。
    //    ⚠️ 唯一例外＝`_lockMergeOff`（js/14 ensureMaterial 製作遞迴補製中間物）：中間物若併進鎖定疊，
    //       invCountId/buildPool 看不到它 → 父層扣不到 → 重演 v3.5.85 的「底層材料被吃掉、中間物卻沒扣」。
    // 🏺 v3.6.44 巨靈的三個願望：獲得瞬間以 committed RNG 從 16 種能力抽 3 個（不重複）存於實體 gw（永不與其他堆疊合併——每只戒指願望各自獨立·calcStats 消費·tooltip 顯示）
    let _gw = null;
    if (id === 'relic_genie_wishes' && d && d.wishRing) {
        let _pool = ['hp60','mp30','md3','rd3','mdmg2','sp6','hpr10','mpr5','dr3','ac3','mr6','str1','dex1','int1','wis1','con1','cha1'];   // 用戶規格 17 項能力
        _gw = [];
        for (let _k = 0; _k < 3; _k++) { let _ri = Math.floor(lootRng('geniewish') * _pool.length); _gw.push(_pool.splice(_ri, 1)[0]); }
    }
    let _fastGainIndex = !_gw && _catchupGainItemIndexActive();
    if (!_fastGainIndex && _catchupGainItemIndex && !(typeof catchupActive === 'function' && catchupActive())) resetCatchupGainItemIndex();
    let ex = _gw ? null : (_fastGainIndex
        ? _findCatchupGainItemStack(_probe)
        : player.inv.find(i => !i.gw && (!_lockMergeOff || !i.lock) && sameItemSig(i, _probe)));   // 🔧 架構#3：統一簽章比對（itemSig 已含 en→+0 只併 +0、+3 只併 +3，永不誤併不同強化值）；⚠️ 巨靈願望戒指(gw)每只獨立·簽章不含 gw 故顯式排除
    if(ex) ex.cnt = (typeof _itemTransaction !== 'undefined' && _itemTransaction)
        ? _itemTransactionCount(_itemTransactionCount(ex.cnt) + cnt) : ex.cnt + cnt;   // 舊存檔缺 cnt 視為 1；交易不得合併出 NaN、字串或溢位
    else { let _push = { id: id, uid: uid(), cnt: cnt, en: _tEn, bless: bless, anc: anc, attr: attr, seteff: seteff, lock: false, junk: !!(player.junkPrefs && player.junkPrefs[itemSig(_probe)]) && !(d && d.noJunk) }; if (_qTier > 0) _push.qualityTier = _qTier; if (_gw) _push.gw = _gw; player.inv.push(_push); if (_fastGainIndex) _rememberCatchupGainItemStack(_push); }   // 🔧 廢品記憶改以完整簽章比對：詞綴物品也可自動標記，但僅限「完全相同詞綴」者；🎴 noJunk(收集冊)永不自動標記

    // 紀錄這次產生的物品屬性
    let itemInfo = { id: id, cnt: cnt, en: _tEn, bless: bless, anc: anc, attr: attr, seteff: seteff };
    
    if (!silent && d) {
        // ✦ v3.6.69 物品日誌亮點：只有「傳說」與「遺物」才加亮點提示（傳說＝琥珀橘 c-legend／遺物＝海藍 c-relic）。
        //   ⚠️ 一般掉落刻意維持 sys-item-gain 的統一米色（css 有 `#sys-log .sys-item-gain *` 的 !important 全域壓色），
        //      因此稀有名稱必須另掛 sys-drop-rare 才不被壓成同色 —— 加 class 後務必實機量 computed 色。
        let _rare = d.relic ? 'relic' : (d.mythic ? 'mythic' : (d.legend ? 'legend' : ''));
        let _nameHtml = _rare
            ? `<span class="sys-drop-rare sys-drop-${_rare}">✦ ${getItemFullName(itemInfo)}</span>`
            : `<span class="font-bold">${getItemFullName(itemInfo)}</span>`;
        // 🐾 擊殺掉落來源怪物存在時→「怪名 給你 物品名 。」；其餘來源(商店/製作/NPC 兌換)維持「獲得物品:」
        if (_lootMobInfo) {
            let _mc = (typeof getMobColor === 'function') ? getMobColor(_lootMobInfo.lv) : '';
            logSys(`<span class="sys-item-gain"><span class="${_mc}">${_lootMobInfo.n}</span> 給你 ${_nameHtml} 。</span>`, _rare);
        } else {
            logSys(`<span class="sys-item-gain">獲得物品: ${_nameHtml}</span>`, _rare);
        }
    }
    if (!deferUi && !_deferCatchupUi) renderTabs();
    if(DB.items[id] && DB.items[id].grantSkills) { calcStats(); renderSkillSelects(); }   // 取得授予技能的頭盔：立即生效
    
    if(typeof auditTrackGain === 'function') auditTrackGain(itemInfo);   // 統計：掉落計數
    try { if (_vfxLootCtx && d && d.gachaWeight === 1 && typeof vfxRareDrop === 'function') vfxRareDrop(d.n); } catch(e){}   // ✨ VFX：潘朵拉權重=1 的稀有掉落金色閃光
    try {
        if (_deferCatchupUi) deferCatchupAutoSort();
        else if (!deferUi && typeof autoSortInventory === 'function') autoSortInventory();
    } catch (e) {}   // 🔧 v2.6.73 獲得物品時自動排列背包（每 10 秒最多 1 次·節流在函式內）；補跑掉落則統一延到結束後只排一次
    return itemInfo; // 👈 讓拉霸機可以讀取最終產生的物品
}

// 🦴 v3.1.68 取得席琳遺骸（唯一入口：killMob 掉落／NPC 伊奧兌換／菈克希絲拆分）：
//   remId＝SHERINE_REMAINS 的物品 id（rem_claw…rem_scale）、group＝席琳詞綴組名（SHERINE_EFFECTS 之一）。
//   比照 gainItem 的簽章疊加：同部位同詞綴自動疊 cnt（itemSig 已含 seteff→魔女之爪與紅獅之爪分開堆）。
function gainSherineRemains(remId, group, silent) {
    if (player && player.classicMode) return null;   // 🏛️ v5.3 經典模式完全去席琳化：永不發放席琳遺骸
    let d = DB.items[remId];
    if (!d || !group) return null;
    let _probe = { id: remId, en: 0, bless: false, anc: false, attr: false, seteff: group };
    let ex = player.inv.find(i => sameItemSig(i, _probe));   // 🔒 v3.6.92 同上：併入鎖定堆疊（遺骸不是製作中間物·無 _lockMergeOff 需求）
    if (ex) ex.cnt += 1;
    else player.inv.push({ id: remId, uid: uid(), cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: group, lock: false, junk: false });
    let itemInfo = { id: remId, cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: group };
    if (!silent) logSys(`<span class="c-sherine font-bold">✦ 獲得席琳遺骸：${getItemFullName(itemInfo)}！</span>`);
    renderTabs();
    if (typeof auditTrackGain === 'function') auditTrackGain(itemInfo);
    return itemInfo;
}

// ===== 🔥 屬性詞綴定義（v3.0.77 屬性強化系統改版：4 屬性 × 5 階，只能存在於武器） =====
// dmg = 額外傷害+N；mp = 額外魔法點數+N（N＝1/3/5/7/9，走 recompute d.extraDmg/d.extraMp·玩家＋傭兵 buildAlly 共用）
// ele = 一般攻擊轉變的屬性（剋制走 elementCounterMult ×1.4/×0.6）；tier = 階級（第4階需武器+10、第5階需+11，見 doBianAttr）
// 取得途徑＝屬性強化卷軸（四元素·怪物掉落）於象牙塔『碧恩』賦予，每次 7% 獨立事件，失敗僅消耗卷軸
const ATTR_AFFIX = {
    fr1: { n: '火之',     ele: 'fire',  tier: 1, dmg: 1, mp: 1 },
    fr2: { n: '爆炎',     ele: 'fire',  tier: 2, dmg: 3, mp: 3 },
    fr3: { n: '火靈',     ele: 'fire',  tier: 3, dmg: 5, mp: 5 },
    fr4: { n: '赤炎',     ele: 'fire',  tier: 4, dmg: 7, mp: 7 },
    fr5: { n: '帕格里奧', ele: 'fire',  tier: 5, dmg: 9, mp: 9 },
    wa1: { n: '水之',     ele: 'water', tier: 1, dmg: 1, mp: 1 },
    wa2: { n: '海嘯',     ele: 'water', tier: 2, dmg: 3, mp: 3 },
    wa3: { n: '水靈',     ele: 'water', tier: 3, dmg: 5, mp: 5 },
    wa4: { n: '霜凍',     ele: 'water', tier: 4, dmg: 7, mp: 7 },
    wa5: { n: '伊娃',     ele: 'water', tier: 5, dmg: 9, mp: 9 },
    wi1: { n: '風之',     ele: 'wind',  tier: 1, dmg: 1, mp: 1 },
    wi2: { n: '暴風',     ele: 'wind',  tier: 2, dmg: 3, mp: 3 },
    wi3: { n: '風靈',     ele: 'wind',  tier: 3, dmg: 5, mp: 5 },
    wi4: { n: '蒼蘭',     ele: 'wind',  tier: 4, dmg: 7, mp: 7 },
    wi5: { n: '沙哈',     ele: 'wind',  tier: 5, dmg: 9, mp: 9 },
    ea1: { n: '地之',     ele: 'earth', tier: 1, dmg: 1, mp: 1 },
    ea2: { n: '崩裂',     ele: 'earth', tier: 2, dmg: 3, mp: 3 },
    ea3: { n: '地靈',     ele: 'earth', tier: 3, dmg: 5, mp: 5 },
    ea4: { n: '輝岩',     ele: 'earth', tier: 4, dmg: 7, mp: 7 },
    ea5: { n: '馬普勒',   ele: 'earth', tier: 5, dmg: 9, mp: 9 },
};
const ATTR_ELE_PREFIX = { fire: 'fr', water: 'wa', wind: 'wi', earth: 'ea' };   // 元素 → 代碼字首（碧恩賦予/升階用）

// 第5階屬性武器可由同屬性卷軸附加／重抽魔法；同技能升星使觸發率×星數，最高3星，不同技能回到1星。
const ATTR_MAGIC_SKILLS = {
    fire: [
        { skId: 'sk_meteor', rate: 1 }, { skId: 'sk_fire_storm', rate: 2 },
        { skId: 'sk_blaze', rate: 5 }, { skId: 'sk_fireball', rate: 5 },
        { skId: 'sk_firearrow', rate: 10 },
    ],
    water: [
        { skId: 'sk_blizzard', rate: 2 }, { skId: 'sk_ice_lance', rate: 5 },
        { skId: 'sk_chill', rate: 6 }, { skId: 'sk_icearrow', rate: 10 },
        { skId: 'sk_poison_curse', rate: 10 },
    ],
    wind: [
        { skId: 'sk_thunder_storm', rate: 2 }, { skId: 'sk_tornado', rate: 3 },
        { skId: 'sk_thunder', rate: 6 }, { skId: 'sk_windblade', rate: 10 },
        { skId: 'sk_holy_dash', rate: 10 },
    ],
    earth: [
        { skId: 'sk_quake', rate: 2 }, { skId: 'sk_earthquake', rate: 5 },
        { skId: 'sk_rock_prison', rate: 6 }, { skId: 'sk_hell_fang', rate: 10 },
        { skId: 'sk_slow', rate: 10 },
    ],
};
const ATTR_MAGIC_BY_SKILL = (() => {
    let out = {};
    Object.entries(ATTR_MAGIC_SKILLS).forEach(([ele, pool]) => {
        pool.forEach(proc => { out[proc.skId] = { ele, skId: proc.skId, rate: proc.rate }; });
    });
    return out;
})();
function getAttrMagicProc(item) {
    if (!item || typeof item.attrMagic !== 'string') return null;
    let proc = ATTR_MAGIC_BY_SKILL[item.attrMagic] || null;
    let aff = getAttrAffix(item.attr);
    if (!proc || !aff || aff.tier !== 5 || aff.ele !== proc.ele) return null;
    let star = Math.max(1, Math.min(3, Math.floor(Number(item.attrMagicStar) || 1)));
    return { ele: proc.ele, skId: proc.skId, baseRate: proc.rate, star: star, rate: proc.rate * star };
}

// 原生「攻擊／命中時機率觸發」武器不可再附加屬性魔法；卷軸附加的 attrMagic 不列入，才能重抽。
const BASE_TRIGGERED_SKILL_FIELDS = [
    'spellProc', 'procSkill', 'procSkill2', 'procStatusSkill', 'procFireSkillRate',
    'meleeHitSpell', 'onHitCastSkill', 'dragonStrike', 'hitEchoMagic',
    'procPoison', 'procPoisonPct', 'procBurstPoison', 'procBurn', 'procHealFlat',
    'onHitEleDmg', 'windbladeProc', 'qiguProc', 'redSpecter',
    'selfBreakProc', 'procInstakill', 'strawCurse', 'mythicPower',
];
// 純回魔（mpOnHit／blueSpecter）不屬於觸發技能；指定魔擊／魔爆武器依個別規則放行。
const ATTR_MAGIC_ELIGIBLE_WEAPON_IDS = new Set([
    'wpn_giltas_sword', 'wpn_giltas_wand', 'wpn_strwand', 'wpn_steel_manawand_red', 'wpn_priest_wand',
]);
function weaponHasBaseTriggeredSkill(d, itemId) {
    if (!d) return false;
    if (BASE_TRIGGERED_SKILL_FIELDS.some(key => d[key] != null && d[key] !== false && d[key] !== 0)) return true;
    if (ATTR_MAGIC_ELIGIBLE_WEAPON_IDS.has(itemId)) return false;
    return d.eff === 'moonburst' || d.eff === 'magicstrike' || d.eff === 'magicburst' || d.eff === 'dice_death';
}
// 舊12代碼 → 新代碼（名稱身分不變：火之→fr1、爆炎→fr2、火靈→fr3…）。讀取路徑自動解析（含倉庫舊資料，零寫入）；
// 玩家側（背包/裝備/傭兵）另由 loadGame 一次性實體改寫為新代碼（見 js/13）。
const ATTR_LEGACY = {
    fire1: 'fr1', fire3: 'fr2', fire5: 'fr3', water1: 'wa1', water3: 'wa2', water5: 'wa3',
    wind1: 'wi1', wind3: 'wi2', wind5: 'wi3', earth1: 'ea1', earth3: 'ea2', earth5: 'ea3',
};
// 正規化屬性代碼（舊碼→新碼；非法值→null）
function attrCanon(attr) {
    if (typeof attr !== 'string') return null;
    let c = ATTR_LEGACY[attr] || attr;
    return ATTR_AFFIX[c] ? c : null;
}
// 取得詞綴定義（相容舊存檔：舊12代碼自動映射；attr 為非法值/true 時回傳 null）
function getAttrAffix(attr) {
    let c = attrCanon(attr);
    return c ? ATTR_AFFIX[c] : null;
}
function resolveWeaponElement(affixPresent, affixElement, spellbladeActive, spellbladeElement, baseElement) {
    if (affixPresent) return affixElement;
    if (spellbladeActive && spellbladeElement) return spellbladeElement;
    return baseElement || 'normal';
}
// 武器實際屬性（屬性詞綴優先，否則用基底物品 ele）；owner 供傭兵使用，省略時沿用主玩家。
function getWpnEle(wpnInst, wpnBase, owner) {
    let a = wpnInst && getAttrAffix(wpnInst.attr);
    // 🏺 v3.7.54 專精劍術的魔劍士之刀：施法後 10 秒，一般攻擊變成裝備者最後施放法術的屬性。
    let wielder = owner || ((typeof player !== 'undefined') ? player : null);
    let spellbladeActive = !!(((wpnBase && wpnBase.spellbladeBuff) || (typeof rsHasFlag === 'function' && rsHasFlag(wielder, 'spellbladeBuff'))) && wielder && wielder.eq && wielder.eq.wpn === wpnInst
        && (wielder._spellbladeUntil || 0) > ((typeof state !== 'undefined' && state.ticks) || 0));
    let _rsBaseEle = (wpnBase && wpnBase.ele) || (typeof rsGetWeaponEle === 'function' ? rsGetWeaponEle(wielder) : null);
    return resolveWeaponElement(!!a, a && a.ele, spellbladeActive, wielder && wielder._spellbladeEle, _rsBaseEle);
}
// 屬性剋制判定（攻擊屬性 e 是否剋制怪物屬性 te），加成量由各詞綴的 counter 決定
// 🔧 統一：抗魔係數（MR 折減倍率，邊際效益遞減）。回傳「魔法傷害通過率」(=1-減傷%)。
//   0–100：每+1 MR +0.5% 減傷（→50%）｜100–200：+0.1%（→60%）｜200–400：+0.075%（→75%）｜
//   400–600：+0.06%（→87%）｜600–800：+0.04%（→95%）｜800–1000：+0.02%（→99%）｜MR≥1000：上限 99% 減傷（係數 0.01，無完全免疫）。
//   供 castSkill／各 proc／傭兵魔法／玩家受魔法傷害共用。
function mrMult(mr) {
    if (mr <= 100)  return (100 - mr / 2) / 100;          // 1.00 → 0.50（0→50% 減傷）
    if (mr <= 200)  return 0.50 - (mr - 100) / 1000;       // 0.50 → 0.40（50→60%）
    if (mr <= 400)  return 0.40 - (mr - 200) * 0.00075;    // 0.40 → 0.25（60→75%）
    if (mr <= 600)  return 0.25 - (mr - 400) * 0.0006;     // 0.25 → 0.13（75→87%）
    if (mr <= 800)  return 0.13 - (mr - 600) * 0.0004;     // 0.13 → 0.05（87→95%）
    if (mr <= 1000) return 0.05 - (mr - 800) * 0.0002;     // 0.05 → 0.01（95→99%）
    return 0.01;                                           // 上限 99% 減傷（係數 0.01）
}
function isElementCounter(e, te) {
    return (e === 'fire'  && te === 'earth') ||
           (e === 'earth' && te === 'wind')  ||
           (e === 'wind'  && te === 'water') ||
           (e === 'water' && te === 'fire');
}
// ⚔️ 屬性剋制傷害倍率（物理＋魔法通用·取代舊的 +6/+9/+12 固定加值）：
//   攻方屬性剋制守方  → ×1.4（火打地/地打風/風打水/水打火）
//   攻方被守方剋制    → ×0.6（火打水/水打風/風打地/地打火）
//   無屬性(none/normal/light/holy/magic/空) 或非剋制關係 → ×1.0
//   atkEle＝攻擊方元素、defEle＝目標(怪物) t.e。供所有傷害site呼叫（單一真相）。
const ELEM_COUNTER_UP = 1.4, ELEM_COUNTER_DOWN = 0.6;
function elementCounterMult(atkEle, defEle) {
    if (!atkEle || atkEle === 'none' || atkEle === 'normal' || atkEle === 'light' || atkEle === 'holy' || atkEle === 'magic') return 1;
    if (!defEle || defEle === 'none' || defEle === 'normal') return 1;
    if (isElementCounter(atkEle, defEle)) return ELEM_COUNTER_UP;   // 攻方剋守方
    if (isElementCounter(defEle, atkEle)) return ELEM_COUNTER_DOWN;  // 攻方被守方剋
    return 1;
}

function getItemColor(item) {
    let d = DB.items[item.id];
    // 🏺 遺物：海藍色名稱（遺物永無詞綴/套裝，優先判定・維持不動）
    if (d && (d.relic || d.relicBaseId !== undefined)) return 'c-relic';
    // 🌟 神話裝備：緋金流光，優先於傳說與所有詞綴
    if (d && d.mythic) return 'c-mythic';
    // ⚔️ v5.1 非遺物武器天堂R 六階色彩（T6神話紅 > T5傳說金 > T4英雄紫 > 套裝/詛咒 > T3稀有藍 > T2高級綠 > T1一般白）
    let _wg = (d && d.type === 'wpn' && !d.isArrow && typeof getWeaponGrade === 'function') ? getWeaponGrade(item) : null;
    if (_wg === 'legend') return 'c-legend';
    if (_wg === 'hero') return 'c-grade-hero';
    // 🏅 非武器的傳說裝備：維持琥珀金
    if (!_wg && d && d.legend) return 'c-legend';
    // 🔮 席琳套裝效果：鮮綠＋呼吸綠光，優先於所有詞綴顏色
    if (item.seteff) return 'c-sherine';
    if (item.bless === 'cursed') return 'c-cursed';
    if (_wg === 'rare') return 'c-grade-rare';
    if (_wg === 'uncommon') return 'c-grade-uncommon';
    // 名字顏色 = 套裝 > 祝福(金)/詛咒(紅) > 基底色
    // 🔧 屬性詞綴與遠古系詞綴（遠古/永恆/不朽/太初）不再影響裝備名稱顏色，
    //    詞綴字本身仍保留各自專屬色（見 getItemFullName）
    if (item.bless) return blessColorClass(item.bless);
    if (d && d.isB) return 'c-blessed';
    if (d && d.isC) return 'c-cursed';   // 詛咒的卷軸：名稱紅色
    return (d && d.c) || 'text-white';
}

// 圖示光芒：依詞綴組合決定顏色與顯眼度（與文字顏色獨立）。
//   單祝福→金光、單遠古→紫光（原樣）；屬性+遠古→紫光(加強)、屬性+祝福→金光(加強)，顯眼度比照雙詞綴；
//   遠古+祝福→紫金交替(顯眼)；三詞綴→變色循環，顯眼度最高。
function getGlowClass(item, d) {
    // 🔮 席琳結晶：圖示帶與套裝文字同款的呼吸綠光
    if ((item && item.id === 'sherine_crystal') || (d && d.n === '席琳結晶')) return 'sherine-glow-icon';
    // 🔮 席琳套裝效果裝備：套裝光芒優先於傳說圖示光（名稱仍由 getItemColor 決定為琥珀金）
    if (item && item.seteff) return 'sherine-glow-icon';
    if ((item && item.id === 'wpn_manadagger') || (d && d.n === '魔力短劍')) return 'mana-glow';   // 🔧 魔力短劍：專屬藍色圖示光芒（凌駕英雄/傳說光）
    if (d && d.mythic) return 'mythic-glow';   // 🌟 神話裝備：緋金流光圖示光芒與動態掃光框（優先於遺物）
    if (d && (d.relic || d.relicBaseId !== undefined)) return 'relic-glow';   // 🏺 遺物：海藍色圖示光芒（維持不動）
    // ⚔️ v5.1 非遺物武器天堂R 六階光芒：T5傳說金光、T4英雄紫光優先顯示；T3藍/T2綠於無高階詞綴光時作為底光
    let _wg = (d && d.type === 'wpn' && !d.isArrow && typeof getWeaponGrade === 'function') ? getWeaponGrade(item || d) : null;
    if (_wg === 'legend') return 'legend-glow';
    if (_wg === 'hero') return 'hero-glow';
    if (!_wg && d && d.legend) return 'legend-glow';   // 🏅 非武器傳說裝備：維持琥珀金圖示光芒
    let bless = (item && item.bless) || (d && d.isB);
    let cursed = !!(item && item.bless === 'cursed') || !!(d && d.isC);   // 詛咒裝備或詛咒卷軸：紅光
    let anc = (item && item.anc) || (d && d.isAnc);
    let attr = !!(item && getAttrAffix(item.attr));
    if (cursed) return 'curse-glow';   // 含詛咒：一律單詛咒紅光（即使二/三詞綴）
    if (attr && anc && bless) return 'tri-glow';           // 三詞綴：高亮變色循環（顯眼度最高）
    if (anc && bless) return 'anc-bless-glow';             // 遠古+祝福：紫金交替（顯眼）
    if (attr && anc) return 'ancient-glow-strong';         // 屬性+遠古：紫光（顯眼度＝雙詞綴）
    if (attr && bless) return 'bless-glow-strong';         // 屬性+祝福：金光（顯眼度＝雙詞綴）
    if (anc) return 'ancient-glow';                        // 單遠古：紫光（原樣）
    if (bless) return 'bless-glow';   // 單祝福（詛咒已於上方優先處理）                        // 單祝福：金光（原樣）
    if (attr) return 'attr-glow-' + attrCanon(item.attr);  // 🔥 單屬性：武器圖示帶該屬性同色系光芒（階級越高越亮，第5階呼吸光）
    if (_wg === 'rare') return 'rare-glow';
    if (_wg === 'uncommon') return 'uncommon-glow';
    return '';
}

// 📖 全職業技能書階級外框對照表（與劍士技能書 PNG 外框＆已學習技能格色階 100% 一致：
//    一般＝灰銀 / 高級＝綠 / 稀有＝藍 / 英雄＝紅 / 傳說＝紫 / 神話＝金 / 唯一＝橘）
const SKILLBK_GRADE_FRAMES = {
    '一般': { key: 'common',   label: '一般', color: '#94a3b8', border: 'rgba(148,163,184,0.48)', cls: 'skillbk-frame skillbk-frame-common' },
    '高級': { key: 'uncommon', label: '高級', color: '#4ade80', border: '#4ade80', cls: 'skillbk-frame skillbk-frame-uncommon' },
    '稀有': { key: 'rare',     label: '稀有', color: '#60a5fa', border: '#60a5fa', cls: 'skillbk-frame skillbk-frame-rare' },
    '英雄': { key: 'hero',     label: '英雄', color: '#f87171', border: '#f87171', cls: 'skillbk-frame skillbk-frame-hero' },
    '傳說': { key: 'legend',   label: '傳說', color: '#c084fc', border: '#c084fc', cls: 'skillbk-frame skillbk-frame-legend' },
    '神話': { key: 'mythic',   label: '神話', color: '#facc15', border: '#facc15', cls: 'skillbk-frame skillbk-frame-mythic' },
    '唯一': { key: 'unique',   label: '唯一', color: '#fb923c', border: '#fb923c', cls: 'skillbk-frame skillbk-frame-unique' }
};

function getSkillBookGrade(itemOrDef) {
    if (!itemOrDef || typeof DB === 'undefined' || !DB.items) return null;
    let d = (itemOrDef.id && DB.items[itemOrDef.id]) ? DB.items[itemOrDef.id] : itemOrDef;
    let sk = (d && d.sk && DB.skills && DB.skills[d.sk]) ? DB.skills[d.sk] : null;
    if (!d || d.type !== 'skillbk') {
        if (itemOrDef.sk && DB.skills && DB.skills[itemOrDef.sk]) {
            sk = DB.skills[itemOrDef.sk];
            d = { type: 'skillbk', sk: itemOrDef.sk };
        } else {
            return null;
        }
    }
    if (d.lrGrade && SKILLBK_GRADE_FRAMES[d.lrGrade]) return d.lrGrade;
    if (sk && sk.grade && SKILLBK_GRADE_FRAMES[sk.grade]) return sk.grade;
    if (d.mythic) return '神話';
    if (d.legend) return '傳說';
    if (sk && sk.reqM !== undefined && sk.tier >= 1 && sk.tier <= 10) {
        if (sk.tier >= 10) return '傳說';
        if (sk.tier >= 9) return '英雄';
        if (sk.tier >= 7) return '稀有';
        if (sk.tier >= 5) return '高級';
        return '一般';
    }
    if (sk && sk.reqK !== undefined) {
        if (d.sk === 'sk_counter_barrier') return '英雄';
        if (d.sk === 'sk_solid_shield' || d.sk === 'sk_shock_stun') return '稀有';
        return '高級';
    }
    if (sk && sk.reqE !== undefined) {
        if (sk.tier >= 5) {
            if (['sk_elf_blazewpn', 'sk_elf_flamesoul', 'sk_elf_stormshot', 'sk_elf_attrfire', 'sk_elf_preciseshot', 'sk_elf_steelguard', 'sk_elf_lifebless', 'sk_elf_summon2', 'sk_elf_seal'].includes(d.sk)) return '英雄';
            return '稀有';
        }
        if (sk.tier >= 4) return '稀有';
        if (sk.tier >= 2) return '高級';
        return '一般';
    }
    if (sk && sk.reqD !== undefined) {
        if (sk.tier >= 3) {
            if (d.sk === 'sk_dark_double' || d.sk === 'sk_dark_armorbreak') return '英雄';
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
    if (sk && sk.reqDk !== undefined) {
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
    if (sk && sk.reqRoy !== undefined) {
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

function getSkillBookFrameMeta(itemOrDef) {
    let g = getSkillBookGrade(itemOrDef);
    return g ? (SKILLBK_GRADE_FRAMES[g] || SKILLBK_GRADE_FRAMES['一般']) : null;
}

function getSkillBookFrameClass(itemOrDef) {
    let meta = getSkillBookFrameMeta(itemOrDef);
    return meta ? meta.cls : '';
}

// 物品全名（HTML：各詞綴分段各自上色；順序 屬性→遠古→祝福的→[+N]名字；名字顏色＝最靠近的詞綴）
// 遠古系詞綴變體：遠古(基礎,anc=true) / 永恆(eternal) / 不朽(immortal) / 太初(primordial)
function ancName(anc) {
    if (!anc) return '';
    return ({ eternal: '永恆', immortal: '不朽', primordial: '太初' })[anc] || '遠古';
}
function ancColorClass(anc) {   // 遠古=紫、永恆=紅、不朽=綠、太初=藍
    return ({ eternal: 'c-eternal', immortal: 'c-immortal', primordial: 'c-primordial' })[anc] || 'c-ancient';
}
// 祝福系：祝福的(bless=true) / 詛咒的(bless='cursed')
function blessName(bless) { return !bless ? '' : (bless === 'cursed' ? '詛咒的' : '祝福的'); }
function blessColorClass(bless) { return (bless === 'cursed') ? 'c-cursed' : 'c-blessed'; }
function applyBlessStats(d, bless, slot) {   // slot: 'wpn' | 'arm' | 'acc'；詛咒的＝祝福的負鏡像
    if (!bless) return;
    let sg = (bless === 'cursed') ? -1 : 1;
    if (slot === 'wpn') { d.extraDmg += sg*1; d.extraHit += sg*1; d.extraMp += sg*2; }   // 武器：傷害/命中/額外魔法點數
    else if (slot === 'arm') { d.ac -= sg*1; d.dr += sg*1; }                              // 防具：AC(祝-1/詛+1)、傷害減免
    else { d.ac -= sg*1; d.mr += sg*1; }                                                  // 飾品：AC、MR
}
function applyAncStats(d, anc, slot, p) {   // slot: 'wpn' | 'arm' | 'acc'；v4.19 遠古系銘刻 2.0（舊存檔自動同步升級）
    if (!anc) return;
    let v = (anc === true) ? 'ancient' : anc;
    if (slot === 'wpn') {
        if (v === 'ancient') { d.extraDmg += 8; d.magicDmg += 4; d.ancAllDmgPct = (d.ancAllDmgPct || 0) + 3; }
        else if (v === 'eternal') { d.extraDmg += 12; d.meleeCrit += 4; d.rangedCrit += 4; d.magicCrit += 4; d.meleeCritDmg += 8; d.rangedCritDmg += 8; d.magicCritDmg += 8; }
        else if (v === 'immortal') { d.extraHit += 12; d.extraDmg += 6; d.atkSpdPct = (d.atkSpdPct || 0) + 4; }
        else if (v === 'primordial') { d.magicDmg += 8; d.magicHit += 8; d.ancIgnoreMrPct = (d.ancIgnoreMrPct || 0) + 5; }
    } else if (slot === 'arm') {
        if (v === 'ancient') { d.dr += 5; d.ac -= 2; if (p) p.mhp += 120; }
        else if (v === 'eternal') { d.ac -= 4; d.extraDmg += 3; d.meleeCritDmg += 4; d.rangedCritDmg += 4; d.magicCritDmg += 4; }
        else if (v === 'immortal') { d.er += 6; d.dr += 3; d.hpR += 8; }
        else if (v === 'primordial') { d.mr += 12; d.magicDmg += 2; if (p) p.mmp += 100; }
    } else {
        if (v === 'ancient') { d.dr += 3; d.mr += 5; if (p) p.mhp += 80; }
        else if (v === 'eternal') { d.extraDmg += 4; d.ac -= 2; d.meleeCritDmg += 4; d.rangedCritDmg += 4; d.magicCritDmg += 4; }
        else if (v === 'immortal') { d.extraDmg += 3; d.extraHit += 4; d.er += 3; }
        else if (v === 'primordial') { d.mr += 8; d.magicDmg += 2; d.extraMp += 6; }
    }
}
function getItemFullName(item) {
    let d = DB.items[item.id];
    if(!d) return "未知的物品";
    let _attrMagic = getAttrMagicProc(item);
    let segs = _attrMagic ? `<span class="text-yellow-300 font-bold">${'★'.repeat(_attrMagic.star)}</span> ` : '';
    let aff = getAttrAffix(item.attr);
    if (aff) {
        let acls = 'c-attr-' + attrCanon(item.attr) + (aff.tier === 5 ? ' c-attr-glow' : '');
        segs += `<span class="${acls}">${aff.n} </span>`;   // 🔥 屬性詞綴：4 屬性 × 5 階漸變同色系（第5階加光暈）
    }
    if (item.anc)   segs += `<span class="${ancColorClass(item.anc)}">${ancName(item.anc)} </span>`;   // 遠古系：遠古紫/永恆紅/不朽綠/太初藍
    if (item.bless) segs += `<span class="${blessColorClass(item.bless)}">${blessName(item.bless)} </span>`;   // 祝福的金/詛咒的紅
    let en = (item.en > 0) ? (`+${capEn(item.en, d)} `) : ((Number(item.en) || 0) < 0 ? `${item.en} ` : "");   // 🔧 一律顯示 +N（夾擠至上限：武器/防具+15、飾品+5）；🏰 詛咒降階的負值(如 -1)原樣顯示
    let cnt = item.cnt > 1 ? ` (${item.cnt})` : "";
    let setPrefix = item.seteff ? item.seteff.slice(0, 2) : "";   // 🔮 席琳套裝：套裝名冠在裝備名稱前（如「紅獅環甲」）；顏色沿用 getItemColor（規則同前）
    return `${segs}<span class="${getItemColor(item)}">${en}${setPrefix}${d.n}${cnt}</span>`;
}

// 🌅 遺物 鐮鼬的藥壺 potionBonus：掃玩家全裝備欄加總「治癒藥水恢復量 +%」（魔法娃娃的 potionBonus 另走 dollFieldVal·此處掃一般裝備/遺物）
function playerEquipPotionBonusPct() {
    let sum = 0;
    try { for (let _k in player.eq) { let _e = player.eq[_k]; if (!_e || !_e.id || _k === 'doll' || _k === 'totem') continue; let _d = DB.items[_e.id]; if (_d && _d.potionBonus) sum += _d.potionBonus; } } catch (e) {}
    if (typeof state !== 'undefined' && state && (player._eyeWaterUntil || 0) > (state.ticks || 0)) sum += 15;   // 🌊 水龍／誕生／生命之魔眼觸發期間：藥水恢復量 +15%
    if (typeof rsGetNum === 'function') sum += rsGetNum(player, 'potionBonus', 0);
    return sum;
}
// 🌅 批量使用（batchUse:true 的可使用道具·現用於 巨大骷髏的妖魂 eff:'expsoul'）：prompt 數量（預設全部）→一次結算經驗＋扣數量
function batchUseItem(u) {
    let item = player.inv.find(i => i.uid === u);
    if (!item) return;
    let d = DB.items[item.id];
    if (!d || !d.batchUse) return;
    if (player.dead) { logSys(`死亡狀態無法使用道具，請先復活。`); return; }
    // 💊 v3.5.50 萬能藥批量使用：一次輸入數量，自動夾限「持有數／60 瓶總額度／該屬性距上限 60」三者取小
    if (d.eff === 'panacea') {
        const STAT_CN = { str:'力量', dex:'敏捷', con:'體質', int:'智力', wis:'精神', cha:'魅力' };
        let st = d.pstat, cap = 60;
        let remainQuota = 60 - (player.panaceaUsed || 0);
        let remainStat = cap - naturalStat(st);
        if (remainQuota <= 0) { logSys(`萬能藥最多只能使用 60 瓶，使用回憶蠟燭後可重新使用。`); return; }
        if (remainStat <= 0) { logSys(`${STAT_CN[st]}已達上限（${cap}），無法再使用 ${d.n}。`); return; }
        let maxN = Math.min(item.cnt, remainQuota, remainStat);
        let rawP = prompt(`要使用幾瓶 ${d.n}？（持有 ${item.cnt} 瓶·${STAT_CN[st]}距上限 ${remainStat}·萬能藥剩餘額度 ${remainQuota} 瓶·本次最多 ${maxN} 瓶）`, maxN);
        if (rawP === null) return;
        let nP = Math.floor(Number(rawP));
        if (!nP || nP <= 0) { logSys('已取消批量使用。'); return; }
        nP = Math.min(nP, maxN);
        if (!player.panacea) player.panacea = { str:0, dex:0, con:0, int:0, wis:0, cha:0 };
        player.panacea[st] = (player.panacea[st] || 0) + nP;
        player.panaceaUsed = (player.panaceaUsed || 0) + nP;
        item.cnt -= nP;
        if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);
        calcStats();
        logSys(`使用了 <span class="${d.c || 'text-pink-300'} font-bold">${d.n}</span> ×${nP}，${STAT_CN[st]} 永久 +${nP}！（萬能藥已使用 ${player.panaceaUsed}/60）`);
        renderTabs(); updateUI(); saveGame();
        if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal();
        return;
    }
    // ✨ v3.9.5 奧拉奇里亞的賞賜：批量開啟
    if (d.eff === 'aurakia_reward') {
        let rawA = prompt(`要開啟幾個 ${d.n}？（持有 ${item.cnt} 個）`, item.cnt);
        if (rawA === null) return;
        let nA = Math.floor(Number(rawA));
        if (!nA || nA <= 0) { logSys('已取消批量使用。'); return; }
        openAurakiaReward(item, Math.min(nA, item.cnt));
        return;
    }
    // 👑 v3.9.11 反王的逆襲討伐箱：批量開啟
    if (d.eff === 'ken_raid_box') {
        let rawK = prompt(`要開啟幾個 ${d.n}？（持有 ${item.cnt} 個）`, item.cnt);
        if (rawK === null) return;
        let nK = Math.floor(Number(rawK));
        if (!nK || nK <= 0) { logSys('已取消批量使用。'); return; }
        openKenRaidBox(item, Math.min(nK, item.cnt));
        return;
    }
    // 🗼 v4.0 支配之塔・侵蝕的裂痕箱：批量開啟
    if (d.eff === 'dom_rift_box') {
        let rawD = prompt(`要開啟幾個 ${d.n}？（持有 ${item.cnt} 個）`, item.cnt);
        if (rawD === null) return;
        let nD = Math.floor(Number(rawD));
        if (!nD || nD <= 0) { logSys('已取消批量使用。'); return; }
        if (typeof openDomRiftBox === 'function') openDomRiftBox(item, Math.min(nD, item.cnt));
        return;
    }
    // 🏜️🔥 v4.2 經典補完大禮包＋👑🐉 v4.3 巨蟻女皇黃金寶箱／飛龍王寶箱批量開啟
    if (d.eff === 'sandworm_bag' || d.eff === 'sandworm_box' || d.eff === 'zeros_bag' || d.eff === 'antqueen_box' || d.eff === 'wyvern_king_box') {
        let rawCp = prompt(`要開啟幾個 ${d.n}？（持有 ${item.cnt} 個）`, item.cnt);
        if (rawCp === null) return;
        let nCp = Math.floor(Number(rawCp));
        if (!nCp || nCp <= 0) { logSys('已取消批量使用。'); return; }
        let take = Math.min(nCp, item.cnt);
        if (d.eff === 'sandworm_bag' && typeof openSandwormBag === 'function') openSandwormBag(item, take);
        else if (d.eff === 'sandworm_box' && typeof openSandwormBox === 'function') openSandwormBox(item, take);
        else if (d.eff === 'zeros_bag' && typeof openZerosBag === 'function') openZerosBag(item, take);
        else if (d.eff === 'antqueen_box' && typeof openAntQueenBox === 'function') openAntQueenBox(item, take);
        else if (d.eff === 'wyvern_king_box' && typeof openWyvernKingBox === 'function') openWyvernKingBox(item, take);
        return;
    }
    if (d.eff !== 'expsoul') return;
    let raw = prompt(`要使用幾個 ${d.n}？（持有 ${item.cnt} 個·每個 +${(d.expGain || 1000000).toLocaleString()} 經驗）`, item.cnt);
    if (raw === null) return;
    let n = Math.floor(Number(raw));
    if (!n || n <= 0) { logSys('已取消批量使用。'); return; }
    n = Math.min(n, item.cnt);
    let _xp = (d.expGain || 1000000) * n;
    player.exp += _xp;
    checkLvUp();
    item.cnt -= n;
    if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);
    logSys(`使用了 <span class="${d.c || 'text-sky-300'} font-bold">${d.n}</span> ×${n}，獲得 <span class="text-yellow-300 font-bold">${_xp.toLocaleString()}</span> 點經驗值！`);
    renderTabs(); updateUI(); saveGame();
    if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal();
}
// ✨ v3.9.5 開啟「奧拉奇里亞的賞賜」禮箱（支援單開／批量）
function openAurakiaReward(item, count = 1) {
    if (!item || count <= 0) return;
    let d = DB.items[item.id];
    let n = Math.min(count, item.cnt || 1);
    let totalGold = 0, gains = {};
    let addGain = (id, c) => { if (!c) return; gains[id] = (gains[id] || 0) + c; };
    for (let k = 0; k < n; k++) {
        totalGold += 300000 + Math.floor(Math.random() * 300001);
        if (Math.random() < 0.65) addGain('mat_holy_relic', 3 + Math.floor(Math.random() * 4));
        else addGain('mat_blackmithril_plate', 1);
        if (Math.random() < 0.30) addGain('mat_aurakia_scale', 1);
        if (Math.random() < 0.15) addGain('mat_aurakia_essence', 1);
        if (Math.random() < 0.08) addGain(Math.random() < 0.5 ? 'scroll_weapon_b' : 'scroll_armor_b', 1);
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
    logSys(`✨ 開啟了 <span class="${(d && d.c) || 'text-sky-200'} font-bold">${(d && d.n) || '奧拉奇里亞的賞賜'}</span> ×${n}，獲得：${parts.join('、')}！`);
    renderTabs(); updateUI(); saveGame();
    let _m = document.getElementById('item-modal');
    if (_m && !_m.classList.contains('hidden')) closeModal();
}
// 👑 v3.9.11 開啟「反王的逆襲討伐箱」（支援單開／批量）
function openKenRaidBox(item, count = 1) {
    if (!item || count <= 0) return;
    let d = DB.items[item.id];
    let n = Math.min(count, item.cnt || 1);
    let totalGold = 0, gains = {};
    let addGain = (id, c) => { if (!c) return; gains[id] = (gains[id] || 0) + c; };
    const mythicPool = [
        'hlm_ken_rauhel', 'amr_ken_rauhel', 'glv_ken_rauhel', 'bts_ken_rauhel',
        'wpn_ken_rauhel_sword',
        'hlm_senis', 'amr_senis', 'glv_senis', 'clk_senis'
    ];
    for (let k = 0; k < n; k++) {
        totalGold += 5000000 + Math.floor(Math.random() * 7000001);   // 500萬～1,200萬金幣
        addGain('aden_holy_emblem', Math.random() < 0.30 ? 2 : 1);    // 必得 1 枚亞丁聖徽（30% 額外 +1）
        if (player && player.classicMode) addGain('mat_grade_legend_core', 2 + Math.floor(Math.random() * 2));   // 🏛️ v5.3 經典模式：2～3 傳說神兵精粹（取代遺物席琳結晶）
        else addGain('sherine_crystal_relic', 5 + Math.floor(Math.random() * 6));   // 5～10 遺物席琳結晶
        addGain('mat_ken_soul_crystal', 2);                           // 必得 2 顆反王的闇魂結晶（保底自選套裝用）
        if (Math.random() < 0.25) addGain('item_relic_protect', 1);   // 25% 亞丁王室護符
        if (Math.random() < 0.35) addGain('item_quality_protect', 1); // 35% 侏儒守護符
        if (Math.random() < 0.30) addGain(Math.random() < 0.5 ? 'scroll_weapon_b' : 'scroll_armor_b', 1);
        if (Math.random() < 0.08) addGain(mythicPool[Math.floor(Math.random() * mythicPool.length)], 1);
        if (Math.random() < 0.06 && typeof LINEAGE_R_BOOKS_BY_GRADE !== 'undefined' && LINEAGE_R_BOOKS_BY_GRADE['英雄'] && LINEAGE_R_BOOKS_BY_GRADE['英雄'].length) {
            let _hPool = LINEAGE_R_BOOKS_BY_GRADE['英雄'];
            addGain(_hPool[Math.floor(Math.random() * _hPool.length)].bookId, 1);
        }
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
    logSys(`👑 開啟了 <span class="${(d && d.c) || 'text-amber-300'} font-bold">${(d && d.n) || '反王的逆襲討伐箱'}</span> ×${n}，獲得：${parts.join('、')}！`);
    renderTabs(); updateUI(); saveGame();
    let _m = document.getElementById('item-modal');
    if (_m && !_m.classList.contains('hidden')) closeModal();
}
function useItem(u, silent = false) {
    if (typeof storyIsCutsceneLocked === 'function' && storyIsCutsceneLocked()) return;   // 🎬 主線劇情過場鎖定：不可使用藥水與道具
    let item = player.inv.find(i => i.uid === u);
    if (!item) return;
    if (player.dead) { if (!silent) logSys(`死亡狀態無法使用道具，請先復活。`); return; }   // 死亡(未復活前)鎖住手動使用
    if (inAbsBarrier()) { if(!silent) logSys('絕對屏障期間與世界隔絕，無法使用藥水與道具。'); return; }   // 🛡️ 絕對屏障：禁止使用任何道具（自動使用 silent 亦略過）
    if (item.id === 'scroll_revive') { if(!silent) logSys(`復活卷軸無法從道具欄使用，死亡時可於畫面下方點選『原地復活』。`); return; }
    let d = DB.items[item.id];
    if (d.noUse) { if(!silent) logSys(`此物品無法直接使用。`); return; }

    // 🌅 巨大骷髏的妖魂（eff:'expsoul'·expGain）：使用後獲得經驗值（批量走 batchUseItem）
    if (d.eff === 'expsoul') {
        if (silent) return;   // 不參與任何自動使用
        let _xp = d.expGain || 1000000;
        player.exp += _xp;
        checkLvUp();
        consume(item);
        logSys(`使用了 <span class="${d.c || 'text-sky-300'} font-bold">${d.n}</span>，獲得 <span class="text-yellow-300 font-bold">${_xp.toLocaleString()}</span> 點經驗值！`);
        updateUI(); saveGame();
        if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal();
        return;
    }
    // 🎴 卡片：登錄圖鑑（已收錄則改賣出）
    //   🗑️ v3.5.87 移除 cardbook/equipbook 分派：兩本收集冊實體已無取得管道且 DB 定義移除（ensureCardBook/ensureEquipBook 讀檔即濾除·purgeOrphanItems 兜底），分派永不可達；收集冊由「收藏」面板開啟
    if (d.eff === 'card') { if (silent) return; if (typeof useCardItem === 'function') useCardItem(item); return; }
    if (d.eff === 'doll_bag') { if (silent) return; if (typeof openDollBag === 'function') openDollBag(item, false); return; }   // 🪆 開啟魔法娃娃的袋子
    if (d.eff === 'doll_box_high') { if (silent) return; if (typeof openDollBox === 'function') openDollBox(item, false); return; }   // 🎁 開啟高級魔法娃娃的盒子
    if (d.eff === 'aurakia_reward') { if (silent) return; openAurakiaReward(item, 1); return; }   // ✨ 開啟奧拉奇里亞的賞賜禮箱
    if (d.eff === 'ken_raid_box') { if (silent) return; openKenRaidBox(item, 1); return; }   // 👑 開啟反王的逆襲討伐箱
    if (d.eff === 'dom_rift_box') { if (silent) return; if (typeof openDomRiftBox === 'function') openDomRiftBox(item, 1); return; }   // 🗼 開啟侵蝕的裂痕箱
    if (d.eff === 'ut_awaken_potion') { if (silent) return; if (typeof useDemonAwakenPotion === 'function') useDemonAwakenPotion(item); return; }   // 🧪 飲用魔族覺醒藥水（免疫地下神殿詛咒 10 分鐘）
    if (d.eff === 'dragonward') { if (silent) return; if (typeof useDragonWardPotion === 'function') useDragonWardPotion(item); return; }   // 🐉 飲用四龍守護藥水（對應屬性抗性 +10，30 分鐘互斥）
    if (d.eff === 'sandworm_bag') { if (silent) return; if (typeof openSandwormBag === 'function') openSandwormBag(item, 1); return; }   // 🏜️ 開啟沙蟲的沙袋
    if (d.eff === 'sandworm_box') { if (silent) return; if (typeof openSandwormBox === 'function') openSandwormBox(item, 1); return; }   // 🎁 開啟沙蟲寶箱
    if (d.eff === 'zeros_bag') { if (silent) return; if (typeof openZerosBag === 'function') openZerosBag(item, 1); return; }   // 🔥 開啟傑羅斯的袋子
    if (d.eff === 'antqueen_box') { if (silent) return; if (typeof openAntQueenBox === 'function') openAntQueenBox(item, 1); return; }   // 👑 開啟巨蟻女皇的黃金寶箱
    if (d.eff === 'wyvern_king_box') { if (silent) return; if (typeof openWyvernKingBox === 'function') openWyvernKingBox(item, 1); return; }   // 🐉 開啟飛龍王的寶箱
    if (d.eff === 'r_skillbox') { if (silent) return; if (typeof openLineageRSkillBox === 'function') openLineageRSkillBox(item); return; }   // 📦 v5.4 開啟天堂R職業技能自選箱
    if (d.eff === 'xmas_gift_box') { if (silent) return; if (window.XmasGiftEvent && typeof window.XmasGiftEvent.openBox === 'function') window.XmasGiftEvent.openBox(item); return; }   // 🎄 v4.61.04 開啟聖誕禮物盒子（必得英雄職業技能自選箱）
    if (d.eff === 'newyear_gift_box') { if (silent) return; if (window.NewYearGiftEvent && typeof window.NewYearGiftEvent.openBox === 'function') window.NewYearGiftEvent.openBox(item); return; }   // 🎆 v4.65.26 開啟新年禮物盒子（必得傳說職業技能自選箱）

    // 🗼 封印的傲慢之塔傳送符：使用後解封，獲得對應的 傲慢之塔傳送符（消耗 1 個）
    if (d.eff === 'pride_unseal') {
        if (silent) return;
        let _passId = 'item_pride_pass_' + (d.prideTier || 11);
        if (!DB.items[_passId]) { logSys('<span class="text-red-400">解封失敗：找不到對應的傳送符。</span>'); return; }
        item.cnt--; if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);
        gainItem(_passId, 1);
        logSys(`<span class="text-amber-300 font-bold">封印解除！</span>你獲得了 <span class="text-amber-300 font-bold">${DB.items[_passId].n}</span>，攜帶在身上即可進入對應樓層。`);
        renderTabs(); updateUI(); saveGame();
        if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal();
        return;
    }

    // 🥚 v3.7.56 幼龍蛋（頑皮／淘氣共用 eff:'dragonegg'）：攜帶觸發林德拜爾＋可使用——寵物保管未滿時消耗，依蛋種 eggPet 定向孵化
    //   （🚫 舊「進化果實 eff:'evolve' 項圈進化」已隨項圈系統移除；新進化改於包武寵物保管介面進行）
    if (d.eff === 'dragonegg') {
        if (silent) return;
        if (typeof petUseDragonEgg === 'function') petUseDragonEgg(item);
        return;
    }

    // 🥚 遺物蛋（v3.6.44 詛咒→v3.6.47 厄運→v3.6.62 破滅／災厄）：使用後獲得對應蜥蜴——保管已滿則不消耗（js/22 petUseCursedEgg 內把關）。
    //    ⚠️ 新增蛋只要在 RELIC_EGG_PETS 加一列＋js/00 定義對應 eff 即可，不要再複製一段 if 分派。
    let _eggPet = RELIC_EGG_PETS[d.eff];
    if (_eggPet) {
        if (silent) return;
        if (typeof petUseCursedEgg === 'function') petUseCursedEgg(item, _eggPet.pet, `<span class="text-purple-300 font-bold">蛋殼在${_eggPet.aura}的氣息中碎裂……</span>`);
        return;
    }
    // 🥚 階段 3：四屬神話蜥蜴龍蛋碎片（集滿 50 片放入擊殺孵化槽）
    if (d.eff === 'eggfrag') {
        if (silent) return;
        if (typeof petUseEggFragment === 'function') petUseEggFragment(item);
        return;
    }

    // 🏛️ 上鎖的歐西里斯寶箱：開啟選擇數量，每開 1 個消耗 1 顆 龜裂之核，依機率獲得底比斯寶物
    if (d.eff === 'osiris_box') {
        if (silent) return;
        openOsirisBox(item.uid);
        return;
    }

    // 🔧 靈魂之球：身上有「失去魔力的巴列斯魔杖」→ 兩者各消耗 1 個，獲得「巴列斯魔杖」；否則只顯示訊息、不消耗
    //   ・優先消耗「帶席琳套裝效果」的失去魔力魔杖；兌換出的巴列斯魔杖繼承相同套裝效果
    if (d.eff === 'soulorb') {
        if (silent) return;
        // 🔧 靈魂之球：可恢復「失去魔力的巴列斯魔杖→巴列斯魔杖」或「失去魔力的巴風特魔杖→巴風特魔杖」；兩者皆有則出現選項。
        let _restore = (powerlessId, resultId, resultName, powerlessName) => {
            let _wands = player.inv.filter(i => i.id === powerlessId && i.cnt > 0);
            if (!_wands.length) return false;
            let _wand = _wands.find(i => i.seteff) || _wands[0];   // 優先選有套裝效果者
            let _seteff = _wand.seteff || false;
            item.cnt--; if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);   // 消耗靈魂之球 ×1
            _wand.cnt--; if (_wand.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== _wand.uid);   // 消耗失去魔力魔杖 ×1
            let _tEn = 0;   // 🏛️ v3.0.83 傳統模式已取消：重獲魔力的魔杖恆 +0（沿用手動強化）
            invAddOrStack({ id:resultId, uid:uid(), cnt:1, en:_tEn, bless:false, anc:false, attr:false, seteff:_seteff, lock:false, junk:false });
            logSys(`<span class="c-legend font-bold">靈魂之球與${powerlessName}發出強烈的銀色光芒！</span><span class="text-amber-200">你獲得了 ${_tEn>0?('+'+_tEn+' '):''}${resultName}${_seteff ? `（<span class="c-sherine font-bold">${_seteff}</span>）` : ''}！</span>`);
            renderTabs(); updateUI(); saveGame();
            if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal();
            return true;
        };
        let hasBaless = player.inv.some(i => i.id === 'wpn_powerless_baless' && i.cnt > 0);
        let hasBaph = player.inv.some(i => i.id === 'wpn_powerless_baphomet' && i.cnt > 0);
        if (!hasBaless && !hasBaph) { logSys('<span class="text-slate-300">靈魂之球發出微弱的光芒，什麼事都沒發生。</span>'); return; }
        if (hasBaless && hasBaph) {
            let pickBaless = confirm('靈魂之球同時感應到兩把失去魔力的魔杖，只能喚回一把。\n\n【確定】＝巴列斯魔杖\n【取消】＝巴風特魔杖');
            if (pickBaless) _restore('wpn_powerless_baless', 'wpn_baless', '巴列斯魔杖', '失去魔力的巴列斯魔杖');
            else _restore('wpn_powerless_baphomet', 'wpn_baphomet_wand', '巴風特魔杖', '失去魔力的巴風特魔杖');
            return;
        }
        if (hasBaless) _restore('wpn_powerless_baless', 'wpn_baless', '巴列斯魔杖', '失去魔力的巴列斯魔杖');
        else _restore('wpn_powerless_baphomet', 'wpn_baphomet_wand', '巴風特魔杖', '失去魔力的巴風特魔杖');
        return;
    }

    if (d.type === 'pot' || d.eff === 'poly' || d.eff === 'reset' || d.eff === 'magicbarrier' || d.eff === 'teleport_scroll' || d.eff === 'panacea') {   // 變形卷軸(eff:poly)、回憶蠟燭(eff:reset)、魔法卷軸(eff:magicbarrier)、瞬間移動卷軸(eff:teleport_scroll)亦走此消耗品分支
        // 職業限定檢查（如慎重藥水=法師、勇敢藥水=騎士、精靈餅乾=妖精）
        if (!reqAllowsClass(d, player.cls)) {
            if (!silent) logSys(`無法使用 ${d.n}，職業不符。`);
            return;
        }
        // 🚫 v3.7.17 決鬥禁治癒藥水（用戶：PK 雙方都不使用）：擋在「HP 恢復類消耗品」的入口＝自動喝與手動點同一道閘。
        //    ⚠️ 安特的水果(new_item_141) 一併納入——它是同一個 player.cds.pot 冷卻的補血消耗品，只擋三瓶藥水等於留一個明顯漏洞。
        if ((item.id.includes('potion_heal') || item.id === 'potion_strong' || item.id === 'potion_ult' || item.id === 'new_item_141')
            && typeof pvpArenaPotionBlocked === 'function' && pvpArenaPotionBlocked()) {
            if (!silent) logSys('<span class="text-slate-300">⚔️ 決鬥中雙方都不能使用治癒藥水。</span>');
            return;
        }
        if (item.id.includes('potion_heal') || item.id === 'potion_strong' || item.id === 'potion_ult') {
            if (player.cds.pot > 0) return;
            let h = Math.floor(potionHealBase(d) * (1 + (getConPotionPct(player.d.con) + dollFieldVal('potionBonus') + playerEquipPotionBonusPct() + (player._miscPotionBonus || 0) + (typeof lrPotionBonusPct === 'function' ? lrPotionBonusPct(player) : 0)) / 100));   // 🍶 藥水基準改隨機區間 valMin~valMax（紅10~20/橙30~50/白60~80）；🪆 魔法娃娃 potionBonus%（吸血鬼）；🧰 道具收集冊；🌿 v6.0 自然生態 +12%
            if (hasMastery('k_survive')) h = Math.floor(h * 1.25);   // 🏅 生存精通：治癒藥水恢復 +25%
            if (hasMastery('k_tough') && player.hp < player.mhp * 0.4) h = Math.floor(h * 1.5);   // ⚔️ 堅韌精通：HP<40% 時藥水治癒量 +50%
            if (hasMastery('k_dragonblood')) h = Math.floor(h * 1.15);   // 🐉 龍血精通：治癒藥水恢復 +15%
            if (player.hp < player.mhp * 0.2) { let _lhx = (typeof rsHasFlag === 'function' && rsHasFlag(player, 'lowHpPotionX2')); if (!_lhx) { try { for (let _k in player.eq) { let _e = player.eq[_k]; if (_e && DB.items[_e.id] && DB.items[_e.id].lowHpPotionX2) { _lhx = true; break; } } } catch (e) {} } if (_lhx) h = h * 2; }   // 🏺 v3.2.17 聖伯納的急救酒桶：HP<20% 時治癒藥水恢復量 ×2
            if (player.statuses && player.statuses.potionFrost > 0) h = Math.max(1, Math.floor(h * 0.5));   // 🌅 藥水霜化（巨大骷髏·枯竭詛咒）：治癒藥水恢復量 −50%
            if (player.statuses && player.statuses.foulWater > 0) h = Math.max(1, Math.floor(h * 0.5));   // 🌊 v3.6.20 汙濁之水（玩家NPC二模板）：治癒藥水也減半
            if (typeof cpGiltasFireHealMult === 'function') h = Math.max(1, Math.floor(h * cpGiltasFireHealMult(player)));   // 🔥 v4.22 煉獄焚天焦土：藥水 -30%
            if (typeof utIsCurseActive === 'function' && utIsCurseActive(player)) h = Math.max(1, Math.floor(h * 0.8));   // ☠️ v4.1 傲慢地下神殿詛咒：未免疫時藥水回復量 −20%
            player.hp = Math.min(player.mhp, player.hp + h);
            player.cds.pot = 1;
            if(!silent) logSys(`飲用 ${d.n}，恢復 ${h} HP。`);
        } else if (item.id === 'new_item_141') {
            // 安特的水果：只能手動使用，恢復 44~107 HP（自動使用會帶 silent=true，直接略過不消耗）
            if (silent) return;
            if (player.cds.pot > 0) return;
            let h = 44 + Math.floor(Math.random() * (107 - 44 + 1));
            if (hasMastery('k_survive')) h = Math.floor(h * 1.25);   // 🏅 生存精通：安特的水果恢復 +25%
            player.hp = Math.min(player.mhp, player.hp + h);
            player.cds.pot = 1;
            logSys(`食用 ${d.n}，恢復 ${h} HP。`);
        } else if (d.eff === 'poly') {
            if (!silent) {
                // v4.33 取消隨機變身：手動使用變形卷軸一律開啟固定變身選擇選單
                openPolySelect(item.uid);
                return;
            }
            // 自動變身：套裝變身生效時不重複消耗卷軸
            if (player._setPoly) return;
            let _choiceName = player.lastPolyChoice || (player.poly && player.poly.n) || '';
            if (!_choiceName) {
                let _nowMs = Date.now();
                if (!state._lastPolyWarnAt || _nowMs - state._lastPolyWarnAt > 60000) {
                    state._lastPolyWarnAt = _nowMs;
                    logSys('<span class="text-amber-300">⚠️ 尚未設定預設變身，自動變身已暫停（未消耗卷軸／金幣）。請先手動使用變形卷軸或點「設定變身」。</span>');
                }
                return;
            }
            let _pf = (typeof findPolyForm === 'function') ? findPolyForm(_choiceName) : null;
            if (!_pf || !_pf.form) {
                if (typeof logSys === 'function') logSys(`<span class="text-amber-300">⚠️ 找不到預設變身「${_choiceName}」，已暫停自動變身。</span>`);
                return;
            }
            if (typeof lrCheckMorphUnlock === 'function') {
                let _chk = lrCheckMorphUnlock(_pf.form, player, d);
                if (!_chk.ok) {
                    let _nowMs = Date.now();
                    if (!state._lastPolyWarnAt || _nowMs - state._lastPolyWarnAt > 60000) {
                        state._lastPolyWarnAt = _nowMs;
                        logSys(`<span class="text-amber-300">⚠️ 自動變身暫停：${_chk.reason || '條件或武器不符'}（未消耗卷軸／金幣）。</span>`);
                    }
                    return;
                }
            } else if (!polyFormMatchesEquippedWeapon(_pf.form)) {
                return;
            }
            player.poly = makePolyState(_pf.form, _pf.color);
            player.lastPolyChoice = _pf.form.n;
            if (d.polyMythic) { player.poly._mythicScroll = true; delete player.poly._heroScroll; }
            else if (d.polyHero) { player.poly._heroScroll = true; delete player.poly._mythicScroll; }
            else { delete player.poly._heroScroll; delete player.poly._mythicScroll; }
            player.buffs.poly = d.dur || 1800;
		} else if (d.eff === 'petlure') {
            // 🐾 v3.2.17 誘捕道具（漂浮之眼肉/胡蘿蔔/虎男誘食/袋鼠·熊貓·猴子的飼料/高麗犬誘食）：
            //   使用後獲得對應「誘捕」狀態 600 秒；期間擊殺對應動物 → 寵物保管獲得基本等級寵物並失去該狀態。
            //   （🚫 舊「肉 eff:'meat' 誘捕項圈」與「哨子 eff:'whistle'」已隨項圈系統移除）
            if (silent) return;
            if (typeof petUseLureItem !== 'function' || !petUseLureItem(d, silent)) return;   // 失敗不消耗
            // 落到下方 consume(item)，消耗 1 個
        } else if (d.eff === 'magicbarrier') {
            // 魔法卷軸：與魔法屏障法術共用 player.buffs.sk_magic_shield，不可疊加
            if ((player.magicShieldCd || 0) > 0) {
                // 抵擋技能後冷卻中：無法施放、且不消耗卷軸
                if(!silent) logSys(`魔法屏障冷卻中（剩餘 ${player.magicShieldCd} 秒），無法使用魔法卷軸。`);
                return;
            }
            if (player.buffs.sk_magic_shield > 0) {
                // 已有魔法屏障 → 手動使用取消（不消耗卷軸）
                player.buffs.sk_magic_shield = 0;
                if(!silent) logSys(`取消了魔法屏障狀態。`);
                updateUI();
                return;
            }
            player.buffs.sk_magic_shield = 16;   // 與魔法屏障法術相同：16 秒
            if(!silent) logSys(`使用魔法卷軸，獲得 <span class="text-cyan-300 font-bold">魔法屏障</span> 狀態。`);
            // 落到下方 consume(item)，消耗一張卷軸
        } else if (d.eff === 'teleport_scroll') {
            // 行動限制狀態（石化／麻痺／冰凍／暈眩）無法使用瞬間移動卷軸
            if (player.statuses && (player.statuses.stone > 0 || player.statuses.paralyze > 0 || player.statuses.freeze > 0 || player.statuses.stun > 0 || player.statuses.sleep > 0)) {
                if (!silent) logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法使用瞬間移動卷軸。');
                return;
            }
            // 🔧 魔獸軍王之室：瞬間移動卷軸無效（不消耗卷軸）
            if (KING_ROOMS[mapState.current]) { if (!silent) logSys('<span class="text-red-400">軍王之室的封印之力壓制了傳送，瞬間移動卷軸無法生效。</span>'); return; }
            // 🗼 傲慢之塔／支配之塔：排名模式一律禁止；11F+ 與支配樓層需持有對應支配符／夢幻傳送符（頂樓禁瞬移·不消耗卷軸）
            if (prideTeleportBlocked()) { if (!silent) logSys('<span class="text-red-400">' + (state.riftRun ? '時空裂痕中無法使用瞬間移動卷軸。' : (state.prideRanked ? '排名挑戰中無法使用瞬間移動卷軸。' : (mapState.current === 'rasta_giltas_throne' ? '沉默的拉斯塔巴德・吉爾塔斯王座禁止瞬間移動！' : ((typeof isAbyssDomainMap === 'function' && isAbyssDomainMap(mapState.current)) ? (mapState.current === 'balrog_throne' ? '炎魔要塞・煉獄玉座禁止瞬間移動！' : '在傲慢地下神殿需持有【魔神的十字架】或【夢幻傳送符】才能使用瞬間移動卷軸。') : ((typeof isDominanceMap === 'function' && isDominanceMap(mapState.current)) ? (mapState.current === 'dom_top' ? '支配之塔頂樓死神祭壇禁止瞬間移動！' : '在支配之塔需持有對應支配符或夢幻傳送符才能使用瞬間移動卷軸。') : '在此樓層需持有對應的傲慢之塔支配符才能使用瞬間移動卷軸。'))))) + '</span>'); return; }
            // 🏝️ 遺忘之島：途中與本島皆禁用瞬間移動卷軸（不消耗卷軸）
            if (state.oblivion) { if (!silent) logSys('<span class="text-red-400">遺忘之島的迷霧壓制了傳送，瞬間移動卷軸無法生效。</span>'); return; }
            // 🐉 v3.7.57 侵蝕的安塔瑞斯巢穴：禁瞬間移動卷軸（不消耗卷軸）
            if (state.antharas) { if (!silent) logSys('<span class="text-red-400">侵蝕的龍氣壓制了傳送，瞬間移動卷軸無法生效。</span>'); return; }
            // 📜 v4.15 主線劇情戰場：禁瞬間移動卷軸（不消耗卷軸，防止清場軟鎖）
            if (state.storyBattle || mapState.current === 'story_boss_arena') { if (!silent) logSys('<span class="text-amber-300">主線劇情戰場無法使用瞬間移動卷軸；欲安全撤退請點擊「撤退」或「回村」（不扣經驗、不掉裝備）。</span>'); return; }
            // 瞬間移動卷軸：效果同傳送術。手動(非silent)+傳送控制戒指 → 必定遭遇BOSS；自動使用(silent) → 必定無戒指效果。
            if (!silent && HIDDEN_AREA_PARENT[mapState.current]) {   // 🏛️ 對應地圖手動用卷軸→進入隱藏狩獵區域（自動瞬移 silent 不進入、照常逃離頭目）；下方仍 consume 卷軸
                enterHiddenArea(HIDDEN_AREA_PARENT[mapState.current]);
            } else {
                let forceBoss = !silent && hasTeleportRing();
                doTeleport(forceBoss);
                if(!silent) logSys(`使用瞬間移動卷軸，當前的怪物消失了${forceBoss ? '；傳送控制戒指引動了強敵的氣息……' : ''}。`);
            }
            // 落到下方 consume(item)，消耗一張卷軸
        } else if (d.eff === 'panacea') {
            const STAT_CN = { str:'力量', dex:'敏捷', con:'體質', int:'智力', wis:'精神', cha:'魅力' };
            let st = d.pstat, cap = 60;
            // 萬能藥已取消等級限制（不再檢查 plv）
            if ((player.panaceaUsed || 0) >= 60) { if(!silent) logSys(`萬能藥最多只能使用 60 瓶，使用回憶蠟燭後可重新使用。`); return; }   // 🔧 上限 20→30→50→60
            if (naturalStat(st) >= cap) { if(!silent) logSys(`${STAT_CN[st]}已達上限（${cap}），無法再使用 ${d.n}。`); return; }
            if (!player.panacea) player.panacea = { str:0, dex:0, con:0, int:0, wis:0, cha:0 };
            player.panacea[st] = (player.panacea[st] || 0) + 1;
            player.panaceaUsed = (player.panaceaUsed || 0) + 1;
            if(!silent) logSys(`使用了 ${d.n}，${STAT_CN[st]} 永久 +1！（萬能藥已使用 ${player.panaceaUsed}/60）`);
            // 落到下方 consume(item) + calcStats()，由 useItem 結尾 updateUI 刷新
        } else if (d.eff === 'reset') {
            if (!silent && typeof closeModal === 'function') {
                let _im = document.getElementById('item-modal');
                if (_im && !_im.classList.contains('hidden')) closeModal();
            }
            startRespec(); return;   // 🕯️ 回憶蠟燭：改為「資訊面板配點重置」流程（確認時才消耗蠟燭，故此處不 consume）
        } else {
            player.buffs[d.eff] = d.dur;
            if(!silent) logSys(`使用了 ${d.n}。`);
        }
        consume(item);
        calcStats();
    } else if (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc') {
        equipItem(item);
    // 🗑️ v3.5.83 移除 `d.type === 'scroll' → openEnhanceModal(item)` 分支：全部 type:'scroll' 物品都在本檔更上游
    //    就被攔截處理，而真正的強化卷軸（js/00-data.js）根本沒有 type 欄位 → 此分支不可達。
    //    現行強化唯一入口＝ showEnhanceOptions / doEnhance。
    } else if (d.type === 'skillbk') {
        let sd = DB.skills[d.sk];
        if (window.QuickLearn && typeof window.QuickLearn.blockReason === 'function') {
            let _qlReason = window.QuickLearn.blockReason(d.sk);
            if (_qlReason) { logSys(_qlReason); return; }
        } else {
            let reqLv = skillReqLv(sd, d.sk);   // 🏅 集中化：含魔導精通特例（妖精可學四項法師法術）
            if(reqLv === undefined) { logSys(`你的職業無法學習「${sd.n}」。`); return; }
            if(player.lv < reqLv) { logSys(`等級不足，需要等級 ${reqLv} 才能學習「${sd.n}」。`); return; }
            if(sd.reqEle && player.elfEle !== sd.reqEle) { logSys(`屬性不符，無法學習「${sd.n}」。`); return; }
            if(sd.reqEleAny && !player.elfEle) { logSys(`尚未選擇屬性，無法學習「${sd.n}」。`); return; }
            if(sd.reqSkill && !player.skills.includes(sd.reqSkill)) {
                let _reqSkName = (DB.skills[sd.reqSkill] && DB.skills[sd.reqSkill].n) || sd.reqSkill;
                logSys(`<span class="text-amber-300">前置技能不足：學習「${sd.n}」前須先學會「${_reqSkName}」。</span>`);
                return;
            }
        }

        if(!player.skills.includes(d.sk)) {
            if (!player.inv.some(i => i && i.uid === item.uid) || (item.cnt || 0) <= 0) return;
            consume(item);
            player.skills.push(d.sk);
            logSys(`學習了技能: <span class="text-cyan-300">${DB.skills[d.sk].n}</span>`);
            if (typeof calcStats === 'function') calcStats();   // 🔧 v5.4 習得被動技能即時套用能力重算
            renderTabs();
            renderSkillSelects();
        } else logSys(`你已經學過這個技能了。`);
    }
    updateUI();
    if(!silent && document.getElementById('item-modal').classList.contains('hidden') === false && (d.type !== 'scroll' || d.eff === 'poly' || d.eff === 'magicbarrier' || d.eff === 'teleport_scroll')) {
        closeModal();
    }
}

// 雙手武器判定：弓(isBow)或雙手武器(w2h)，皆不可與盾牌並存
function isTwoHandedWpn(d) {
    return !!(d && (d.isBow || d.w2h) && !d.oneHand);   // 🏝️ oneHand：單手武器（古老的弩槍＝單手弓）即使是弓也可與盾牌/臂甲並用
}
// 隱身狀態：施放隱身術(buff)期間，或穿著隱身斗篷(arm_88)時皆成立；卸下斗篷即失效
function isInvisible() {
    return player.buffs.sk_invisible > 0 || (player.eq.cloak && DB.items[player.eq.cloak.id] && (DB.items[player.eq.cloak.id].stealth || player.eq.cloak.id === 'arm_88')) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'stealth'));   // 🔧 stealth flag：泛用隱身斗篷／隱蔽的死亡草葉遺物石
}
// 將某裝備欄位的裝備退回背包（不關閉視窗，供 equipItem 內部互斥處理用）
function returnEquipToInv(slot) {
    let e = player.eq[slot];
    if (!e) return;
    if (!invMergeBack(e)) player.inv.push(e);   // 🔧 架構#3：統一簽章比對（🔒 v3.6.92 併入鎖定疊·保護狀態擴散·單一真相 invMergeBack）
    player.eq[slot] = null;
}

// 負重強化(sk_load_up)讓法師/妖精能使用的擴充裝備清單（單一來源，裝備判定與商店過濾共用）
const LOAD_UP_EXTRA = {
    mage: ['shd_gnome', 'arm_63', 'arm_64', 'arm_69'],   // 侏儒圓盾, 鏈甲, 歐西斯鏈甲, 抗魔法鏈甲
    elf:  ['arm_108', 'hlm_steel', 'arm_113', 'arm_79']  // 塔盾, 鋼鐵頭盔, 鋼鐵盾牌, 鋼鐵金屬盔甲
};
function loadUpAllows(itemId) {
    return false;   // 🔧 負重改版：負重強化不再開放裝備重甲（改為負重上限增益）
    /* eslint-disable-next-line */
    return player.skills.includes('sk_load_up') && LOAD_UP_EXTRA[player.cls] && LOAD_UP_EXTRA[player.cls].includes(itemId);
}
// ===== 黑暗妖精裝備使用規則 =====
// 負重強化(sk_load_up)解鎖的重甲（依名稱）
const DARK_LOADUP = ['鋼鐵頭盔','鋼鐵金屬盔甲','騎士面甲','青銅盔甲','鋼鐵盾牌'];
// 黑暗妖精無法使用的防具/頭盔/手套/斗篷/盾/T恤/長靴/長袍（依名稱，負重強化清單除外）
const DARK_BLOCK = [
    '藤甲','皮甲','死亡騎士盔甲','金屬盔甲','克特盔甲',
    '死亡騎士長靴','克特長靴','黑長者涼鞋',
    '法師長袍','黑長者長袍',
    '西瑪之帽','馬庫爾之帽','巴土瑟之帽','卡士柏之帽','法師之帽','紅騎士頭巾',
    '力量魔法頭盔','敏捷魔法頭盔','治癒魔法頭盔','精靈體質頭盔','精靈敏捷頭盔','艾爾穆的祝福','死亡騎士頭盔','克特頭盔',
    '保護者手套','死亡騎士手套','克特手套','水晶手套',
    '瑪那斗篷',
    '銀騎士之盾','紅騎士之盾','魔法能量之書','塔盾',
    '精靈T恤',
    '神官頭飾','神官法袍','神官長靴','神官斗篷','神官手套',   // 🔧 神官系列：黑暗妖精禁用（僅法師/妖精）
    '巨蟻女皇的金翅膀'   // 🔧 依文本（騎士/妖精）：黑暗妖精禁用（銀翅膀文本含黑暗妖精則可用）
];
function darkEquipOk(d, id) {
    if (!d) return false;
    if (d.type === 'wpn') {
        if (d.isArrow) return true;
        if (id === 'wpn_siruge') return false;                          // 瑟魯基：禁用
        if (id === 'wpn_demon_sword_hidden') return false;              // 👹 隱藏的魔族之劍：適用王族/騎士/妖精/龍騎士（黑暗妖精改用 隱藏的魔族鋼爪）
        let tags = getWeaponTags(id);
        if (tags.includes('匕首') || tags.includes('單手劍') || tags.includes('鋼爪') || tags.includes('雙刀') || tags.includes('武士刀')) return true;   // 🔧 黑暗妖精亦可使用武士刀
        if (d.isBow) {
            // 🖤 v3.2.4 用戶要求：刪除「十字弓通則」（原 DARK_XBOW_LEGACY 白名單＋更早的名稱含十字弓判斷）——弓具可否使用一律逐把由 req 顯式標示。
            //    req 必須明確列出 dark 才可用（十字弓 wpn_31 已補 dark 保留現狀）；req:'all' 的一般長弓不可用（黑暗妖精不使用長弓·刻意非疏漏）。
            //    ⚠️新增弓/十字弓要給黑暗妖精＝req 加 dark；不給＝req 不列 dark（部分十字弓如 拉斯塔巴德重十字弓/惡魔十字弓/寂靜十字弓 即不開放）。
            return typeof d.req === 'string' && d.req !== 'all' && d.req.split(',').includes('dark');
        }
        return false;                                                   // 單手鈍器/雙手鈍器/魔杖/雙手劍/矛 等：禁用
    }
    let nm = d.n || '';
    if (DARK_LOADUP.includes(nm)) return false;   // 🔧 負重改版：負重強化不再開放重甲
    if (DARK_BLOCK.includes(nm)) return false;
    if (nm === '水晶盔甲') return true;                                 // 可使用水晶盔甲
    return reqAllowsClass(d, 'elf') || reqAllowsClass(d, 'dark');   // 其餘比照妖精可用
}
// 🔮 幻術士裝備規則：全職業裝備(req:all/無req)除「匕首」外皆可用＋下列開放清單(特定職業限定→開放給幻術士)；不可使用任何匕首。
const ILLUSION_WHITELIST = new Set([
    '黑法師項鍊','蕾雅項鍊','法令軍王之鍊','冥法軍王之戒','古老的皮盔甲','鏈甲','抗魔法鏈甲','鱗甲','黑長者涼鞋','黑暗棲林者長靴','神官長靴',
    '神官頭飾','銀光斗篷','巨蟻女皇的銀翅膀','神官斗篷','馬昆斯斗篷','水晶手套','神官手套','腕甲','抗魔法頭盔',
    '精靈皮盔','古老的長袍','巫妖斗篷','黑長者長袍','神官法袍','拉斯塔巴德長袍','喚獸師長袍','黑法師長袍','蕾雅長袍','伊娃之盾',
    '骷髏盾牌','神官魔法書','魔法能量之書','銀釘皮盾','梅杜莎盾牌','幻象眼魔的心眼','皮盾牌','木盾','小盾牌','阿克海盾牌',
    '惡魔斧頭','牛人斧頭','巨斧','狂戰士斧','戰斧','侏儒鐵斧','銀斧','戰錘','流星錘','木棒',
    '弗萊爾','釘錘','亞連','斧','力量魔法杖','神官魔杖','紅水晶魔杖','巴風特魔杖','瑪那魔杖','美基魔法杖',
    '橡木魔法杖','冰之女王魔杖','拉斯塔巴德魔杖','巫術魔法杖','巴列斯魔杖','惡魔鐮刀','黑法師之杖','蕾雅魔杖','暗黑十字弓','十字弓',
    '幽暗十字弓','尤米弓','古老的弩槍','拉斯塔巴德重十字弓','短弓','歐西斯弓','獵人之弓','精靈弓','拉斯塔巴德弓','黑暗十字弓'
]);
function illusionEquipOk(d, id) {
    if (!d) return false;
    if (d.type === 'wpn' && getWeaponTags(id).includes('匕首')) return false;   // 🔮 幻術士無法使用任何匕首（含全職業匕首）
    if (d.type === 'wpn' && ['單手矛', '雙手矛'].includes(atkSpdFamily(id))) return false;   // 🔮 v3.0.90 用戶：幻術士不可使用任何矛（含全職業矛·早退→req:all／開放清單皆擋）
    if (reqAllowsClass(d, 'illusion')) return true;   // 全職業(req:all/無req·匕首已排除)或 req 含 illusion（奇古獸/幻術士專屬裝備）
    if (ILLUSION_WHITELIST.has(d.n || '')) return true;   // 開放清單（特定職業限定→開放給幻術士）
    return false;
}
// 🐉 龍騎士裝備規則：全職業裝備(req:all/無req)除「匕首」外皆可用＋下列開放清單(特定職業限定→開放給龍騎士)；不可使用任何匕首。
const DRAGON_WHITELIST = new Set([
    '古老的鱗甲','金屬蜈蚣皮盔甲','死亡盔甲','鏈甲','抗魔法鏈甲','精靈鏈甲','鱗甲',
    '巴列斯長靴','黑暗棲林者長靴','武官長靴','巨蟻女皇的金翅膀','銀光斗篷','武官斗篷','馬昆斯斗篷',
    '水晶手套','巴蘭卡手套','墮落手套','武官手套','腕甲','抗魔法頭盔','巴蘭卡頭盔','武官頭盔','精靈皮盔',
    '伊娃之盾','骷髏盾牌','武官之盾','銀釘皮盾','侏儒圓盾','拉斯塔巴德圓盾','大盾牌','反射之盾','梅杜莎盾牌','皮盾牌','木盾','小盾牌','阿克海盾牌','死亡之盾',
    '巨斧','狂戰士斧','戰斧','侏儒鐵斧','銀斧','戰錘','流星錘','木棒','弗萊爾','釘錘','亞連','斧',
    '古老的劍','惡魔之劍','黑燄之劍','瑟魯基之劍','克特之劍','黑暗之劍','細劍','大馬士革刀','武士刀','拉斯塔巴德長劍','侵略者之劍','精靈短劍','彎刀','長劍','紅騎士之劍','銀長劍','小侏儒短劍','銀劍','奧里哈魯根的劍身','歐西斯短劍','鎖子甲破壞者','闊劍','長劍的劍身','短劍的劍身',
    '屠龍劍','古老的巨劍','騎士范德之劍','復仇之劍','巨劍','武官雙手劍','雙手劍','血色巨劍'
]);
function dragonEquipOk(d, id) {
    if (!d) return false;
    if (d.type === 'wpn' && getWeaponTags(id).includes('匕首')) return false;   // 🐉 龍騎士無法使用任何匕首（含全職業匕首）
    if (d.type === 'wpn' && ['單手矛', '雙手矛'].includes(atkSpdFamily(id))) return false;   // 🐉 v3.0.90 用戶：龍騎士不可使用任何矛（含全職業矛·早退→req:all／開放清單皆擋）
    if (reqAllowsClass(d, 'dragon')) return true;   // 全職業(req:all/無req·匕首已排除)或 req 含 dragon（龍騎士專屬裝備）
    if (DRAGON_WHITELIST.has(d.n || '')) return true;   // 開放清單（特定職業限定→開放給龍騎士）
    return false;
}
// 🔧 物品職業限制（白名單）單一事實來源：無 req、'all'、或 req（逗號分隔）含該職業即可使用/裝備。
//    全遊戲一律採「白名單」寫法（無「黑名單禁止職業」機制）；各處請呼叫此函式，勿再各自手寫 d.req 比對。
function reqAllowsClass(d, cls) {
    if (!d || !d.req || d.req === 'all') return true;
    return typeof d.req === 'string' && d.req.split(',').includes(cls);
}
// ⚔️ 戰士裝備規則（白名單制）：武器僅限「單手鈍器／雙手鈍器」(或 req 含 warrior 的戰士專屬武器)；
//    防具僅「標註全職業(req:all)的非盾牌防具」＋下列具名開放清單(含臂甲 slot:shield、職業限定防具、勇敢皮帶)；飾品＝全職業(req:all)的戒指／項鍊／腰帶皆可裝＋勇敢皮帶(req:knight 具名)；其餘(劍/弓/匕首/魔杖/盾牌/職業限定飾品)一律不可裝備。
const WARRIOR_WHITELIST = new Set([
    '勇敢皮帶','古老的金屬盔甲','巴風特盔甲','金屬蜈蚣皮盔甲','巴蘭卡盔甲','死亡盔甲','克特盔甲','金屬盔甲','鋼鐵金屬盔甲','死亡騎士盔甲','武官護鎧','皮甲','藤甲','青銅盔甲','精靈金屬盔甲','鏈甲','抗魔法鏈甲','精靈鏈甲','精靈護胸金屬板','鱗甲','歐西斯鏈甲','小藤甲',
    '克特長靴','死亡騎士長靴','巴列斯長靴','黑暗棲林者長靴','武官長靴','巨蟻女皇的金翅膀',
    '水晶手套','巴蘭卡手套','克特手套','死亡騎士手套','武官手套','腕甲','守護者臂甲','體力臂甲',
    '騎士面甲','鋼鐵頭盔','克特頭盔','死亡騎士頭盔','巴蘭卡頭盔','武官頭盔','治癒魔法頭盔','敏捷魔法頭盔','力量魔法頭盔'
]);
// ⚔️ 戰士額外開放使用的具名武器（矛／槍類等非鈍器；使用者指定開放清單，依名稱比對 d.n）
const WARRIOR_WEAPON_WHITELIST = new Set([
    '古代神之槍','深紅長矛','貝卡合金','露西錘','法丘','吉薩','闊矛','拉斯塔巴德矛',
    '覆上奧里哈魯根的角','精靈之矛','帕提森','槍','覆上米索莉的角','三叉戟','歐西斯之矛','潘的角'
]);
function warriorEquipOk(d, id) {
    if (!d) return false;
    if (d.type === 'wpn') {
        if (d.isArrow) return false;                                                   // 戰士不用弓箭
        let tags = getWeaponTags(id);
        if (tags.includes('單手鈍器') || tags.includes('雙手鈍器')) return true;        // 所有單手／雙手鈍器
        if (WARRIOR_WEAPON_WHITELIST.has(d.n || '')) return true;                       // ⚔️ 具名開放武器（矛／槍等）
        return !!(d.req && typeof d.req === 'string' && d.req.split(',').includes('warrior'));   // 戰士專屬武器（保險；古代神之斧等本就具鈍器 tag）
    }
    if (WARRIOR_WHITELIST.has(d.n || '')) return true;                                 // 具名開放清單（職業限定防具／臂甲／勇敢皮帶[req:knight]）
    if (d.type === 'acc' && reqAllowsClass(d, 'warrior')) return true;                 // ⚔️ 標註全職業(req:all)的飾品（戒指／項鍊／腰帶）皆可裝（2026-06 使用者要求）
    if (d.type === 'arm' && d.slot !== 'shield' && reqAllowsClass(d, 'warrior')) return true;   // 標註全職業的非盾牌防具
    if (d.type === 'arm' && d.armguard && reqAllowsClass(d, 'warrior')) return true;   // 🛡️ 全職業臂甲（req:all·副手非真盾）：戰士可用（古代鬥士/神射臂甲等；職業限定臂甲仍由 req 擋）
    return false;
}
// 👑 王族裝備規則：全職業(req:all/無req)武器/飾品/防具＋req 含 royal（黃金權杖等）＋下列具名開放清單（特定職業限定→開放給王族）
const ROYAL_WHITELIST = new Set([
    '冥法軍王之戒',
    '小藤甲','歐西斯鏈甲','鱗甲','精靈護胸金屬板','精靈鏈甲','抗魔法鏈甲','鏈甲','青銅盔甲','藤甲','皮甲','金屬盔甲','死亡盔甲','水晶盔甲','古老的鱗甲',
    '墮落長靴','木乃伊王的王冠','紅騎士頭巾','巨蟻女皇的金翅膀','墮落手套','體力臂甲','守護者臂甲','抗魔法頭盔','治癒魔法頭盔','敏捷魔法頭盔','力量魔法頭盔',
    '死亡之盾','阿克海盾牌','小盾牌','木盾','皮盾牌','梅杜莎盾牌','反射之盾','大盾牌','拉斯塔巴德圓盾','侏儒圓盾','銀釘皮盾','骷髏盾牌','伊娃之盾',
    '斧','亞連','釘錘','弗萊爾','木棒','流星錘','戰錘','銀斧','侏儒鐵斧','戰斧','巨斧','牛人斧頭','惡魔斧頭',
    '骰子匕首','歐西斯匕首','拉斯塔巴德短劍','精靈匕首','匕首','魔力短劍','米索莉短劍','奧里哈魯根短劍','小武士刀','水晶短劍','混沌之刺',
    '橡木魔法杖','短劍的劍身','長劍的劍身','闊劍','鎖子甲破壞者','歐西斯短劍','奧里哈魯根的劍身','短劍','銀劍','小侏儒短劍','銀長劍','紅騎士之劍','長劍','彎刀','精靈短劍','侵略者之劍','武士刀','大馬士革刀','細劍','黑暗之劍','克特之劍','死亡騎士的烈炎之劍','惡魔之劍','古老的劍',
    '雙手劍','巨劍','底比斯歐西里斯雙手劍','古老的巨劍','屠龍劍',
    '拉斯塔巴德弓','獵人之弓','歐西斯弓','短弓'
]);
function royalEquipOk(d, id) {
    if (!d) return false;
    if (reqAllowsClass(d, 'royal')) return true;   // 👑 全職業(req:all/無req) 或 req 含 royal（黃金權杖／王族裝備等）
    if (ROYAL_WHITELIST.has(d.n || '')) return true;   // 具名開放清單（特定職業限定→開放給王族）
    return false;
}
// ⚔️ 劍士裝備規則：單手劍／雙手劍／匕首／劍士專屬裝備＋全職業裝備＋騎士/戰士通用防具盾牌（可單手劍配盾或臂甲）
function fencerEquipOk(d, id) {
    if (!d) return false;
    if (d.type === 'wpn') {
        if (d.isArrow || d.isBow || d.ranged) return false;
        if (d.req && typeof d.req === 'string' && d.req.split(',').includes('fencer')) return true;
        if (d.req === 'royal' || d.req === 'mage' || d.req === 'illusion') return false;
        let tags = getWeaponTags(id);
        if (tags.includes('單手劍') || tags.includes('雙手劍') || tags.includes('匕首')) return true;
        return false;
    }
    if (reqAllowsClass(d, 'fencer')) return true;
    if (WARRIOR_WHITELIST.has(d.n || '') || ROYAL_WHITELIST.has(d.n || '')) return true;
    if (d.type === 'arm' && (d.slot === 'shield' || d.armguard) && reqAllowsClass(d, 'knight')) return true;
    return false;
}
function checkCanEquip(item) {
    let equipId = item.id, d = DB.items[equipId];
    // 💎 v4.63.6 遺物石為鑲嵌用寶石，不可直接作為角色或傭兵裝備穿戴
    if (d && d.relicStone) return false;
    // 固定遺物變體沿原裝備的完整判定（含具名／ID 例外）；舊手工遺物仍維持 req 規則。
    if (d && d.relicBaseId !== undefined) {
        let baseId = d.relicBaseId, base = typeof baseId === 'string' && DB.items[baseId];
        if (!base || base.relic || base.relicBaseId !== undefined || !['wpn', 'arm', 'acc'].includes(base.type)) return false;
        equipId = baseId; d = base;
    }
    if (d && d.reqAvatar && player && ((d.strictAvatar && player.avatar !== d.reqAvatar) || (!d.strictAvatar && player.avatar && player.avatar !== d.reqAvatar))) return false;   // 👸 性別頭像限定；strictAvatar（純潔少女的憐愛）要求必須明確為女妖精，舊檔缺 avatar 亦不放行
    // 🏺 遺物：職業限制純以 req 白名單為準＝略過各職業專屬 *EquipOk 武器/防具清單（否則戰士等會被拒）。
    //    ⚠️ v3.7.83 修：原本這裡是 `return reqAllowsClass(...)` 直接早退，連帶把下方共用尾段的**劍術精通例外**也跳過了
    //    → 妖精選劍術精通後，一般的騎士限定單手武器借得到、同條件的「遺物」卻裝不上（8 件）。改成只跳過 *EquipOk 分派、
    //    仍走同一條尾段，遺物與一般裝備的判定路徑就完全一致。
    if (!isRelic(d)) {
        if (player.cls === 'dark') return darkEquipOk(d, equipId);   // 🔧 黑暗妖精專屬裝備規則
        if (player.cls === 'illusion') return illusionEquipOk(d, equipId);   // 🔮 幻術士專屬裝備規則（除匕首外的全職業裝備＋開放清單）
        if (player.cls === 'dragon') return dragonEquipOk(d, equipId);   // 🐉 龍騎士專屬裝備規則（除匕首外的全職業裝備＋開放清單）
        if (player.cls === 'warrior') return warriorEquipOk(d, equipId);   // ⚔️ 戰士專屬裝備規則（白名單制：鈍器＋全職非盾防具＋開放清單）
        if (player.cls === 'royal') return royalEquipOk(d, equipId);   // 👑 王族專屬裝備規則（全職業裝備＋具名開放清單）
        if (player.cls === 'fencer') return fencerEquipOk(d, equipId);   // ⚔️ 劍士專屬裝備規則（單手劍／雙手劍／匕首＋盾牌臂甲＋通用防具）
    }
    // 1. 基本職業判定
    let canEquip = reqAllowsClass(d, player.cls);

    // 2. 負重強化的擴充判定
    if (!canEquip && loadUpAllows(equipId)) canEquip = true;
    // 3. 🏅 劍術精通：妖精可裝備騎士限定的單手武器（非雙手、非弓）——⚠️ 遺物同樣適用（v3.7.83 起遺物也會走到這裡）
    if (!canEquip && hasMastery('e_sword') && d.type === 'wpn' && !d.w2h && !d.isBow && d.req && d.req.includes('knight')) canEquip = true;
    return canEquip;
}

// 🏝️ 沙哈之弓：裝備時自動賦予「彈藥無限的沙哈之箭」；卸下/換成其他武器時移除。每次裝備變動後呼叫（冪等）。
function syncShahaArrow() {
    let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
    let isShahaBow = !!(wpn && wpn.shahaBow);
    let arrowIsShaha = !!(player.eq.arrow && player.eq.arrow.id === 'wpn_shaha_arrow');
    if (isShahaBow && !arrowIsShaha) {
        if (player.eq.arrow) {   // 先把原本的真實箭矢退回背包，再換上虛擬箭
            let e = player.eq.arrow;
            if (!invMergeBack(e)) player.inv.push(e);
        }
        player.eq.arrow = { id: 'wpn_shaha_arrow', cnt: 1, uid: uid() };
    } else if (!isShahaBow && arrowIsShaha) {
        player.eq.arrow = null;   // 卸下沙哈之弓：虛擬箭消失（不退背包）
    }
}
// 🏝️ 風之頭盔：裝備中或背包內任一即可（加速術/強力加速術免MP）
function playerHasWindHelm() {
    return !!((player.eq && player.eq.helm && player.eq.helm.id === 'hlm_wind') || (player.inv && player.inv.some(i => i.id === 'hlm_wind')));
}

function equipItem(item, forcedSlot) {
    let d = DB.items[item.id];
    // 💎 v7.0 遺物石：不可直接穿戴，改開啟快速鑲嵌／分解彈窗
    if (d && d.relicStone && typeof rsOpenStoneQuickModal === 'function') { rsOpenStoneQuickModal(item.uid); return; }
    // 🦴 v3.2.37 寵物裝備改個別裝備制：玩家無寵物裝備欄——請至寵物保管為單一寵物裝上（v3.7.7 保管人兩位）
    if (d && (d.slot === 'petwpn' || d.slot === 'petarm')) { logSys('<span class="text-amber-300">寵物裝備請到寵物保管（亞丁 包武／古魯丁 奧斯丁）為指定寵物裝上。</span>'); return; }
    // 🏛️ v5.3 經典模式完全去席琳化：禁止裝備席琳遺骸
    if (d && d.remains && player && player.classicMode) { logSys('<span class="text-amber-300">經典模式不啟用席琳遺骸系統，無法裝備席琳遺骸。</span>'); return; }
    let slot = d.type === 'wpn' ? 'wpn' : d.slot;
    if (d.isArrow) slot = 'arrow'; // 如果是箭矢，強制分配到 arrow 欄位
    // ⚔️ 迅猛雙斧雙持：已學迅猛雙斧且主手已是單手鈍器時，再裝單手鈍器 → 放副手 offwpn 欄（支援 forcedSlot 精準指定）
    if (slot === 'wpn' && !d.isArrow) {
        if (forcedSlot === 'wpn') slot = 'wpn';
        else if (forcedSlot === 'offwpn') {
            if (warriorDualWieldWpnOk(item.id) && dualWieldOffhandOk()) slot = 'offwpn';
            else { logSys('<span class="text-amber-300">目前不符合副手雙持條件，無法裝備至副手欄。</span>'); return; }
        }
        else if (warriorDualWieldWpnOk(item.id) && dualWieldOffhandOk()) slot = 'offwpn';
    }

    // 職業/裝備資格統一走 checkCanEquip（含黑暗妖精規則、負重強化、劍術精通例外），與顯示用判定同一來源
    if (!checkCanEquip(item)) {
        logSys(d.reqAvatar ? `無法裝備，「${d.n}」僅限${d.reqAvatar}。` : `無法裝備，職業不符。`);
        return;
    }

    // 🔧 唯一標記：身上最多只能裝備 1 個同一件唯一物品
    if (d.unique && Object.values(player.eq).some(e => e && e !== item && e.id === item.id)) {
        logSys(`<span class="text-amber-300">「${d.n}」帶有「唯一」標記，身上最多只能裝備 1 個。</span>`);
        return;
    }

    if (slot === 'ring') {
        if (forcedSlot === 'ring1' || forcedSlot === 'ring2' || forcedSlot === 'ring3' || forcedSlot === 'ring4') {
            if (forcedSlot === 'ring3' && player.lv < 76) { logSys('<span class="text-amber-300">第 3 戒指欄需達到 Lv.76 才會開放。</span>'); return; }
            if (forcedSlot === 'ring4' && player.lv < 81) { logSys('<span class="text-amber-300">第 4 戒指欄需達到 Lv.81 才會開放。</span>'); return; }
            slot = forcedSlot;
        }
        else if(!player.eq.ring1) slot = 'ring1';
        else if(!player.eq.ring2) slot = 'ring2';
        else if(player.lv >= 76 && !player.eq.ring3) slot = 'ring3';   // 第3戒指欄：需 Lv76
        else if(player.lv >= 81 && !player.eq.ring4) slot = 'ring4';   // 第4戒指欄：需 Lv81
        else slot = 'ring1';
    }

    // 🦻 耳環欄位分配：一開始 1 個（ear1），Lv59 開放第 2 個（ear2），最多 2 個
    if (slot === 'ear') {
        if (forcedSlot === 'ear1' || forcedSlot === 'ear2') {
            if (forcedSlot === 'ear2' && player.lv < 59) { logSys('<span class="text-amber-300">第 2 耳環欄需達到 Lv.59 才會開放。</span>'); return; }
            slot = forcedSlot;
        }
        else if(!player.eq.ear1) slot = 'ear1';
        else if(player.lv >= 59 && !player.eq.ear2) slot = 'ear2';   // 第2耳環欄：需 Lv59
        else slot = 'ear1';
    }
    // 🦻 不能同時裝備兩個名字相同的耳環
    if (slot === 'ear1' || slot === 'ear2') {
        let _other = (slot === 'ear1') ? player.eq.ear2 : player.eq.ear1;
        if (_other && DB.items[_other.id] && DB.items[_other.id].n === d.n) {
            logSys(`<span class="text-amber-300">「${d.n}」無法同時裝備兩個名字相同的耳環。</span>`);
            return;
        }
    }

    // 💍 相同名字戒指最多裝兩顆：目標欄以外的戒指欄已有 2 顆同款（同 id）→ 阻擋裝第 3 顆（換上同款升級/不同強化值不受影響）
    if ((slot === 'ring1' || slot === 'ring2' || slot === 'ring3' || slot === 'ring4')
        && ['ring1','ring2','ring3','ring4'].filter(rs => rs !== slot && player.eq[rs] && player.eq[rs].id === item.id).length >= 2) {
        logSys(`<span class="text-amber-300">「${d.n}」相同的戒指最多只能同時裝備 2 顆。</span>`);
        return;
    }

    // 🔧 詛咒鎖定：欲換裝的欄位若有詛咒裝備，無法替換（等同被迫卸下）
    if (isEquipCursed(slot)) { logSys('<span class="text-red-400 font-bold">原本的裝備被詛咒纏身，無法更換！</span><span class="text-red-300">請先解除詛咒。</span>'); return; }
    // ⚠️ 有效性守衛必須在所有互斥卸下「之前」：modal 內的 item 是 JSON 快照，背包實體可能已被
    //    自動販賣（每 10 秒）賣掉。若先卸盾再發現背包沒這件而 return，就會停在「盾被卸下、新武器沒裝上、
    //    player.d 仍計入盾牌加成」的殘缺狀態（且不呼叫 calcStats/renderTabs/closeModal）。
    let invItem = player.inv.find(i => i.uid === item.uid);
    if (!invItem) { logSys('<span class="text-slate-400">該物品已不在背包中。</span>'); closeModal(); renderTabs(); return; }
    // 💎 v4.63.6 遺物石全身唯一防呆阻止（選項 A）：穿戴前檢查該裝備是否與身上「不會被自動卸下」的其他部位同名衝突
    if (typeof rsCheckEquipDuplicateStones === 'function' && Array.isArray(invItem.relicStones) && invItem.relicStones.length) {
        let _rsExclSlots = [slot];
        if (slot === 'wpn' && effTwoHanded(d, item.id) && player.eq.shield && !(DB.items[player.eq.shield.id] && DB.items[player.eq.shield.id].armguard)) _rsExclSlots.push('shield');
        else if (slot === 'shield' && !d.armguard && player.eq.wpn && DB.items[player.eq.wpn.id] && effTwoHanded(DB.items[player.eq.wpn.id], player.eq.wpn.id)) _rsExclSlots.push('wpn');
        if (slot === 'offwpn' && player.eq.shield) _rsExclSlots.push('shield');
        else if (slot === 'shield' && player.eq.offwpn) _rsExclSlots.push('offwpn');
        if (slot === 'wpn' && player.eq.offwpn && typeof warriorDualWieldWpnOk === 'function' && !warriorDualWieldWpnOk(item.id)) _rsExclSlots.push('offwpn');
        let _rsDup = rsCheckEquipDuplicateStones(invItem, _rsExclSlots);
        if (!_rsDup.ok) {
            if (typeof rsShowEquipConflictModal === 'function') rsShowEquipConflictModal(invItem, _rsDup.conflicts);
            if (typeof logSys === 'function' && _rsDup.conflicts && _rsDup.conflicts[0]) {
                let _c0 = _rsDup.conflicts[0];
                logSys(`<span class="text-rose-300 font-bold">🚫 無法裝備【${d.n}】：</span>遺物石【${_c0.stoneName}】與身上【${_c0.otherSlotLabel}・${_c0.otherHostName}】同名衝突，請先至奇岩歐林拆石後再穿戴。`);
            }
            return;
        }
    }
    // 雙手武器（弓 / w2h）無法與盾牌並存：裝雙手武器自動卸盾、裝盾自動卸雙手武器
    // 🛡️ 臂甲（armguard）例外：可與雙手武器並用，故不互相卸下（仍與盾牌共用副手欄、自然互斥）
    if (slot === 'wpn' && effTwoHanded(d, item.id) && player.eq.shield && !DB.items[player.eq.shield.id].armguard) {
        if (isEquipCursed('shield')) { logSys('<span class="text-red-400 font-bold">被詛咒的盾牌無法卸下，無法裝備雙手武器！</span>'); return; }
        returnEquipToInv('shield');
        logSys(`雙手武器無法持盾，已卸下盾牌。`);
    } else if (slot === 'shield' && !d.armguard && player.eq.wpn && effTwoHanded(DB.items[player.eq.wpn.id], player.eq.wpn.id)) {
        if (isEquipCursed('wpn')) { logSys('<span class="text-red-400 font-bold">被詛咒的雙手武器無法卸下，無法裝備盾牌！</span>'); return; }
        returnEquipToInv('wpn');
        logSys(`裝備盾牌，已卸下雙手武器。`);
    }
    // ⚔️ v3.4.21 副手位置互斥：戰士副手武器（迅猛雙斧 offwpn）與 盾牌／臂甲 共用副手位置，只能擇一裝備
    if (slot === 'offwpn' && player.eq.shield) {   // 裝副手武器 → 卸下盾牌/臂甲
        if (isEquipCursed('shield')) { logSys('<span class="text-red-400 font-bold">被詛咒的副手裝備無法卸下，無法持用副手武器！</span>'); return; }
        let _sd = DB.items[player.eq.shield.id];
        let _snm = (_sd && _sd.armguard) ? '臂甲' : '盾牌';
        returnEquipToInv('shield');
        logSys(`副手改持武器，已卸下${_snm}。`);
    } else if (slot === 'shield' && player.eq.offwpn) {   // 裝盾牌/臂甲 → 卸下副手武器
        if (isEquipCursed('offwpn')) { logSys('<span class="text-red-400 font-bold">被詛咒的副手武器無法卸下，無法裝備' + (d.armguard ? '臂甲' : '盾牌') + '！</span>'); return; }
        let _on = DB.items[player.eq.offwpn.id];
        returnEquipToInv('offwpn');
        logSys(`副手改裝${d.armguard ? '臂甲' : '盾牌'}，已卸下副手武器${_on ? ' ' + _on.n : ''}。`);
    }

    let isStackable = (slot === 'arrow'); // 箭矢支援整組堆疊裝備

    // 如果該欄位已經有裝備，先退回背包。
    // 必須在快照 singleItem「之前」執行：同種箭矢會併入即將裝備的同一堆疊，
    // 若先快照數量再合併，整疊移除時舊箭會憑空消失（如身上500+背包1000 → 裝備後只剩1000）。
    if (player.eq[slot]) {
        let oldEq = player.eq[slot];
        if (!invMergeBack(oldEq)) player.inv.push(oldEq);   // 🔧 架構#3：統一簽章比對（🔒 v3.6.92 單一真相 invMergeBack）
        player.eq[slot] = null;
    }

    let singleItem = { ...invItem, cnt: isStackable ? invItem.cnt : 1, uid: isStackable ? invItem.uid : uid() };   // 非堆疊裝備：裝上的實例給新 uid，避免與背包剩餘堆疊共用同一 uid 而造成物品消失
    // 🗑️ 清掉自動販賣的暫態旗標：「穿上」＝明確表示要留著。
    //    否則帶著舊 junkSince 的物品在卸下回背包的瞬間就過了寬限期，會被下一次 10 秒掃描直接賣掉。
    //    _userKeep 一併設起來，防 applyAutoSellRules 在卸下後立刻依規則重新標記。
    singleItem.junk = false; delete singleItem.junkSince; delete singleItem._autoSellQty; delete singleItem._ruleJunk; singleItem._userKeep = true;

    // 從背包扣除 (箭矢直接移除整把，其他扣 1 個)
    if (isStackable) {
        player.inv = player.inv.filter(i => i.uid !== invItem.uid);
    } else {
        invItem.cnt--;
        if (invItem.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== invItem.uid);
    }
    
    player.eq[slot] = singleItem;
    syncShahaArrow();   // 🏝️ 沙哈之弓：裝備/換武器後同步無限箭
    syncDualWield();    // ⚔️ 迅猛雙斧：換主手後若副手條件失效則退回背包

    logSys(`裝備了 ${getItemFullName(singleItem)}。`);
    calcStats();
    renderTabs();
    renderSkillSelects();   // 穿戴裝備後即時更新自動化技能選項（如魔法頭盔授予的法術）
    closeModal();
}

// 🔧 詛咒鎖定：裝備出現「詛咒的」時無法卸下，也無法被換裝退回背包；需先用解除詛咒卷軸消除詛咒
function isEquipCursed(slot) { let e = player.eq[slot]; return !!(e && e.bless === 'cursed'); }

function unequipItem(slot) {
    if (isEquipCursed(slot)) { logSys('<span class="text-red-400 font-bold">這件裝備被詛咒纏身，無法卸下！</span><span class="text-red-300">請至象牙塔『碧恩』處使用 解除詛咒的卷軸 消除詛咒。</span>'); return; }
    if (player.eq[slot]) {
        let e = player.eq[slot];
        if (e.id === 'wpn_shaha_arrow') {   // 🏝️ 沙哈之箭＝虛擬無限箭：卸下不回背包（避免外洩→販售/存倉/複製）；仍裝沙哈之弓則由 syncShahaArrow 重新注入
            player.eq[slot] = null;
        } else {
            if (!invMergeBack(e)) player.inv.push(e);   // 🔧 架構#3：統一簽章比對（🔒 v3.6.92 單一真相 invMergeBack）
            player.eq[slot] = null;
        }
        syncShahaArrow();   // 🏝️ 卸下沙哈之弓 → 移除無限箭
        syncDualWield();    // ⚔️ 迅猛雙斧：卸下主手後副手條件失效則退回背包
        calcStats();
        renderTabs();
        renderSkillSelects();   // 卸下裝備後即時更新自動化技能選項
    }
    closeModal();
}

function consume(item) {
    item.cnt--;
    if (item.cnt <= 0) player.inv = player.inv.filter(i => i.uid !== item.uid);
    renderTabs();
}

// 💰 v4.61.22 商店扣款輔助：優先扣角色身上金幣，不足時自動由共同倉庫補扣；支援失敗回滾
function _shopPayGold(cost) {
    cost = Math.max(0, Math.floor(Number(cost) || 0));
    let onHand = Math.max(0, Number(player.gold) || 0);
    if (onHand >= cost) {
        player.gold = onHand - cost;
        return { ok: true, fromHand: cost, fromWh: 0 };
    }
    if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') {
        return { ok: false, reason: '金幣不足。' };
    }
    let w = loadWarehouse();
    if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) {
        return { ok: false, reason: '<span class="text-red-400">共同倉庫讀取失敗，請先確認倉庫資料再購買。</span>' };
    }
    let whGold = Math.max(0, Number(w.gold) || 0);
    if (onHand + whGold < cost) {
        return { ok: false, reason: '金幣不足（身上與共同倉庫合計仍不足）。' };
    }
    let fromWh = cost - onHand;
    w.gold = whGold - fromWh;
    if (!saveWarehouse(w)) {
        return { ok: false, reason: '<span class="text-red-400">共同倉庫扣款失敗，購買已取消。</span>' };
    }
    player.gold = 0;
    return { ok: true, fromHand: onHand, fromWh: fromWh };
}
function _shopRefundGold(pay) {
    if (!pay || !pay.ok) return;
    if (pay.fromHand > 0) player.gold = (Number(player.gold) || 0) + pay.fromHand;
    if (pay.fromWh > 0 && typeof loadWarehouse === 'function' && typeof saveWarehouse === 'function') {
        try {
            let w = loadWarehouse();
            if (typeof _whLoadOk === 'undefined' || _whLoadOk) {
                w.gold = (Number(w.gold) || 0) + pay.fromWh;
                saveWarehouse(w);
            }
        } catch (e) {}
    }
}
function _shopRefreshWarehouseIfOpen() {
    if (typeof renderWarehouseNPC !== 'function') return;
    if (typeof warehouseWindowIsOpen === 'function' && warehouseWindowIsOpen()) {
        renderWarehouseNPC(document.getElementById('warehouse-window-content'));
    }
}

function buyItem(id, qty) {
    if (!id || typeof DB === 'undefined' || !DB.items || !DB.items[id]) { logSys('<span class="text-red-400">找不到此商品資料，無法購買。</span>'); return; }
    let _rawQty = Number(qty === undefined ? 1 : qty);
    if (!Number.isFinite(_rawQty) || _rawQty < 1) { logSys('<span class="text-amber-300">請輸入有效的正整數購買數量。</span>'); return; }
    qty = Math.min(9999, Math.floor(_rawQty));
    if (!Number.isSafeInteger(qty) || qty < 1) return;

    // 箭 / 銀箭：一「份」= 1000，單價固定，qty 代表份數（🚫 v3.2.17 肉已隨舊項圈系統移除）
    let bundle = (id === 'wpn_5')        ? { unit: 100, amount: 1000, n: '箭',   suffix: '根' }
               : (id === 'wpn_22')       ? { unit: 200, amount: 1000, n: '銀箭', suffix: '根' }
               : null;
    if (bundle) {
        let cost = shopPrice(bundle.unit) * qty;
        let totalAmt = bundle.amount * qty;
        if (!Number.isSafeInteger(cost) || cost < 0 || !Number.isSafeInteger(totalAmt) || totalAmt < 1) return;
        let pay = _shopPayGold(cost);
        if (!pay.ok) { logSys(pay.reason); return; }
        let _gi = null;
        try { _gi = gainItem(id, totalAmt, true, true); } catch (e) { _gi = null; }
        if (!_gi) {
            _shopRefundGold(pay);
            logSys(`<span class="text-red-400">購買 ${bundle.n} 失敗（已達持有上限或發放失敗），已退回 ${cost.toLocaleString()} 金幣。</span>`);
            updateUI();
            if (pay.fromWh > 0) _shopRefreshWarehouseIfOpen();
            return;
        }
        let whNote = pay.fromWh > 0 ? `（自共同倉庫補扣 ${pay.fromWh.toLocaleString()} 金幣）` : '';
        logSys(`購買了 ${bundle.n} (${totalAmt.toLocaleString()}${bundle.suffix})${whNote}。`);
        if (typeof renderTabs === 'function') renderTabs(true);
        updateUI();
        if (typeof saveGame === 'function') saveGame();
        if (pay.fromWh > 0) _shopRefreshWarehouseIfOpen();
        return;
    }

    // 一般物品：單價 p × 數量
    let p = shopPrice(DB.items[id].p || 0);
    let cost = p * qty;
    if (!Number.isSafeInteger(cost) || cost < 0) { logSys('<span class="text-amber-300">購買金額超出安全範圍。</span>'); return; }
    let pay = _shopPayGold(cost);
    if (!pay.ok) { logSys(pay.reason); return; }
    let _gi = null;
    try { _gi = gainItem(id, qty, true, true); } catch (e) { _gi = null; }
    if (!_gi) {
        _shopRefundGold(pay);
        logSys(`<span class="text-red-400">購買 ${DB.items[id].n} 失敗（已達持有上限或發放失敗），已退回 ${cost.toLocaleString()} 金幣。</span>`);
        updateUI();
        if (pay.fromWh > 0) _shopRefreshWarehouseIfOpen();
        return;
    }
    let whNote = pay.fromWh > 0 ? `（自共同倉庫補扣 ${pay.fromWh.toLocaleString()} 金幣）` : '';
    logSys(`購買了 ${DB.items[id].n}${qty > 1 ? ` ×${qty}` : ''}${whNote}。`);
    if (typeof renderTabs === 'function') renderTabs(true);
    updateUI();
    if (typeof saveGame === 'function') saveGame();
    if (pay.fromWh > 0) _shopRefreshWarehouseIfOpen();
}

let activeScroll = null;
// 🗑️ v3.5.83 移除 openEnhanceModal()：唯一呼叫端（type==='scroll' 分支）不可達，且其 `scroll.target` 欄位
//    在 DB.items 全表零定義（比較退化成 type === undefined，targets 恆為空）。

// 📦 v4.65.4 強化卷軸跨倉原子工具（背包優先、不足自動從共同倉庫扣除；先存倉庫成功才動背包、略過鎖定件、修正 cnt:0）
function _scrollStackQty(it) {
    if (!it) return 0;
    return it.cnt == null ? 1 : Math.max(0, Math.floor(Number(it.cnt) || 0));
}
function countScrollInvAndWh(scrollId) {
    if (!scrollId) return { inv: 0, wh: 0, total: 0 };
    let inv = 0, wh = 0;
    if (player && Array.isArray(player.inv)) {
        for (let i = 0; i < player.inv.length; i++) {
            let it = player.inv[i];
            if (it && it.id === scrollId && !it.lock) inv += _scrollStackQty(it);
        }
    }
    try {
        if (typeof loadWarehouse === 'function') {
            let w = loadWarehouse();
            let items = (w && Array.isArray(w.items)) ? w.items : [];
            for (let i = 0; i < items.length; i++) {
                let it = items[i];
                if (it && it.id === scrollId && !it.lock) wh += _scrollStackQty(it);
            }
        }
    } catch (e) {}
    return { inv, wh, total: inv + wh };
}
function consumeScrollsAtomic(needMap) {
    const rest = {};
    for (const id in needMap) {
        const n = Math.max(0, Math.floor(Number(needMap[id]) || 0));
        if (n > 0) rest[id] = n;
    }
    if (!Object.keys(rest).length) return true;
    if (!player || !Array.isArray(player.inv)) return false;

    const plan = (items) => {
        const out = [];
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!it || it.lock || !rest[it.id]) continue;
            const take = Math.min(_scrollStackQty(it), rest[it.id]);
            if (take > 0) { out.push([it, take]); rest[it.id] -= take; }
        }
        return out;
    };
    const apply = (items, p) => {
        const gone = new Set();
        for (let i = 0; i < p.length; i++) {
            const it = p[i][0], take = p[i][1];
            it.cnt = _scrollStackQty(it) - take;
            if (it.cnt <= 0) gone.add(it);
        }
        return items.filter(it => it && !gone.has(it));
    };

    const invPlan = plan(player.inv);
    let usedWh = false;
    if (Object.values(rest).some(v => v > 0)) {
        try {
            if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') return false;
            const rawWh = loadWarehouse();
            const w = rawWh ? JSON.parse(JSON.stringify(rawWh)) : null;
            if (!w || !Array.isArray(w.items)) return false;
            const whPlan = plan(w.items);
            if (Object.values(rest).some(v => v > 0)) return false;
            w.items = apply(w.items, whPlan);
            if (saveWarehouse(w) === false) return false;
            usedWh = true;
        } catch (e) {
            return false;
        }
    }
    player.inv = apply(player.inv, invPlan);
    if (usedWh) {
        try { if (typeof _shopRefreshWarehouseIfOpen === 'function') _shopRefreshWarehouseIfOpen(); } catch (e) {}
    }
    return true;
}
function consumeScrollInvOrWh(scrollId, count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    return (scrollId && n > 0 && consumeScrollsAtomic({ [scrollId]: n })) ? n : 0;
}
function formatScrollCountBadge(scrollId) {
    let c = countScrollInvAndWh(scrollId);
    return c.wh > 0 ? `擁有: ${c.total}｜含倉 ${c.wh}` : `擁有: ${c.total}`;
}

function doEnhance(targetUid, isEq = true) {
    if(!activeScroll) return;
    
    let target, slot;
    if (isEq) {
        target = Object.values(player.eq).find(e => e && e.uid === targetUid);
        slot = Object.keys(player.eq).find(k => player.eq[k] === target);
    } else {
        target = player.inv.find(i => i.uid === targetUid);
    }
    
    if(!target) return;

    let d = DB.items[target.id];
    if (isRelic(d) || (d && d.noEnhance)) { logSys(`<span class="c-relic">${getItemFullName(target)} 無法強化。</span>`); activeScroll = null; if (typeof closeModal === 'function') closeModal(); return; }   // 🏺 遺物/古老系列/娃娃：無法強化（防呆·enumeration 已濾除·此為直點路徑保險）
    if (typeof isMythicEnhanceOnly === 'function' && isMythicEnhanceOnly(d)) {
        activeScroll = null;
        logSys(`<span class="c-mythic font-bold">${getItemFullName(target)} 為神話裝備，禁止使用一般卷軸強化！請點擊裝備上的「🌟 神話材料強化」，將【神話強化卷軸】搭配專屬神話材料進行淬鍊（100% 必成不爆裝）。</span>`);
        if (typeof closeModal === 'function') closeModal();
        return;
    }
    if (activeScroll && activeScroll.id === 'scroll_mythic') {
        logSys(`<span class="c-mythic font-bold">【神話強化卷軸】為「神話材料強化」專屬核心素材，不可作為一般強化卷軸直接衝裝！</span>`);
        activeScroll = null;
        if (typeof closeModal === 'function') closeModal();
        return;
    }
    if (typeof isMaterialEnhanceOnly === 'function' && isMaterialEnhanceOnly(d)) {
        logSys(`<span class="text-amber-300 font-bold">${getItemFullName(target)} 禁止使用強化卷軸！請透過「材料強化」視窗消耗材料強化（1～${enhanceCap(d)}）。</span>`);
        activeScroll = null;
        if (typeof closeModal === 'function') closeModal();
        return;
    }
    let _cap = enhanceCap(d);   // 🔧 強化上限：武器+15 / 防具+15 / 飾品+5
    if ((Number(target.en) || 0) >= _cap) {   // 已達上限：不消耗卷軸，提示後返回
        logSys(`<span class="text-amber-300">${getItemFullName(target)} 已達強化上限（+${_cap}），無法再強化。</span>`);
        activeScroll = null; closeModal();
        return;
    }
    let scroll = activeScroll;
    activeScroll = null;
    if (!scroll || !scroll.id || consumeScrollInvOrWh(scroll.id, 1) < 1) {
        logSys(`<span class="text-red-400 font-bold">強化卷軸不足或倉庫儲存失敗。</span>`);
        if (typeof closeModal === 'function') closeModal();
        return;
    }
    
    // 👇 核心邏輯：如果強化的是「背包」裡的裝備，且數量 > 1，則拆分出一件來衝，保護其餘裝備不被波及
    if (!isEq && target.cnt > 1) {
        target.cnt--;
        let singleItem = { ...target, cnt: 1, uid: uid() }; 
        player.inv.push(singleItem);
        target = singleItem; 
    }
    
    let success = false, destroy = false, nochange = false;
    // 防呆：強化值正規化為有效數字。若 en 為 undefined/NaN，(undefined < safe) 會是 false 而誤入失敗/爆裝分支，
    //        導致看似 +0 的武器仍可能消失。此處統一視為 0，確保 +0(含未初始化 en)在安定值內必定成功、不會爆裝。
    target.en = Number(target.en) || 0;

    // 🏰 天堂經典衝裝規則（v3.0.76·機率單一真相 enhanceRollOutcome，見 js/01）：
    //   安定值內 100% 成功（祝福卷軸跳級到安定值以上也不套用失敗/爆裝——成功在加值前判定）；
    //   武器超過安定值：+9 前 1/3 過、2/3 爆；+9 起 1/6 過、1/6 無事、4/6 爆
    //   防具(安定值>0)：1/目前強化值；防具(安定值0)/飾品：+0 1/2、+1 以上 1/(強化值×2)；失敗即爆裝
    let _oc = enhanceRollOutcome(d, target.en);
    if (_oc === 'ok') success = true;
    else if (_oc === 'break') destroy = true;
    else nochange = true;   // 武器 +9 起 1/6 無事：卷軸已消耗、強化值不變

    let fn = getItemFullName(target);
    if (success) {
        let add = (DB.items[scroll.id] && DB.items[scroll.id].isB) ? blessEnhanceGain(target.en) : 1;   // 🌟 祝福卷：+2 以下(含負值) +1~+3、+3~+5 +1~+2、+6 起等同一般卷 +1（純機率）
        target.en = Math.min(_cap, target.en + add);   // 🔧 祝福卷軸跳級不超過上限
        let prefix = (target.en > (d.safe||0)) ? "持續" : "";
        let _enTxt = '+' + capEn(target.en, d);   // 🔧 顯示 +N（夾擠至強化上限）
        logSys(`<span class="text-yellow-400 font-bold">${_enTxt} ${d.n} ${prefix}發出銀色的光芒。</span>`);
    } else if (destroy) {
        if (typeof rsRecoverStonesOnDestroy === 'function') rsRecoverStonesOnDestroy(target);   // 💎 v7.0 強化爆裝保護：已鑲嵌遺物石自動退回背包
        logSys(`<span class="text-red-500 font-bold">${fn} 強烈的發出銀色的光芒就消失了。</span>`);
        if (isEq) {
            player.eq[slot] = null; // 碎掉身上裝備
            // ⚠️ 爆裝後必須同步副手／沙哈箭：否則主手被炸掉時 offwpn 會殘留在「無主手」的非法狀態，
            //    沙哈之箭被炸掉時 eq.arrow=null 又不會重新注入 → 沙哈之弓在玩家手動重裝前射不出來。
            if (typeof syncShahaArrow === 'function') syncShahaArrow();
            if (typeof syncDualWield === 'function') syncDualWield();
        } else {
            player.inv = player.inv.filter(i => i.uid !== target.uid); // 碎掉背包裝備
        }
    } else {
        logSys(`<span class="text-slate-400">${fn} 一瞬間發出銀色的光芒。</span>`);
    }
    
    calcStats();
    renderTabs();
    closeModal();
    
    // 👇 自動存檔機制：不論成功、失敗或無變化，結算完立刻強制儲存進度！
    saveGame(); 
}

// ===== 🌟 v4.2.3 神話裝備專屬「神話材料強化系統」（所有 42 件神話裝備統一材料強化・以【神話強化卷軸】作為核心材料之一・100% 必成不爆裝） =====
const MYTHIC_SCROLL_BLESS_COST = 1000;
function isMythicEnhanceOnly(d) {
    return !!(d && d.mythic && !d.noEnhance && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc') && !d.isArrow);
}
function doMythicEnhance(targetUid, isEq = true) {
    return doMaterialEnhance(targetUid, isEq);
}

// ===== ⚒️ 四龍／傳說武器 & 全神話裝備「材料強化系統」（禁一般卷軸·100% 必成不爆裝） =====
function isMaterialEnhanceOnly(d) {
    return !!(d && (d.matEnhanceTier || isMythicEnhanceOnly(d)));
}
function _resolveItemIdByDef(d, itemId) {
    if (itemId) return itemId;
    if (!d || typeof DB === 'undefined' || !DB.items) return '';
    for (let k in DB.items) { if (DB.items[k] === d) return k; }
    return '';
}
function getMaterialEnhanceTier(d, itemId) {
    if (!d) return null;
    if (d.matEnhanceTier) return d.matEnhanceTier;
    if (!isMythicEnhanceOnly(d)) return null;
    let id = _resolveItemIdByDef(d, itemId);
    if (id.startsWith('wpn_mythic_')) return 'mythic_wpn';
    if (id === 'wpn_ken_rauhel_sword' || id.endsWith('_ken_rauhel') || id.endsWith('_senis')) return 'mythic_ken';
    if (id === 'armguard_ugnus') return 'mythic_dom_arm';
    if (id === 'blt_reaper_mythic' || id === 'ring_reaper_mythic' || id === 'ring_dom_morph') return 'mythic_dom_acc';
    if (id.startsWith('shield_aegis') || id.includes('_ancient_demon')) return 'mythic_temple';
    if (id === 'wpn_zeros_wand_awaken') return 'mythic_zeros';
    if (id === 'ring_giltas_morph') return 'mythic_giltas';
    if (id === 'amu_antqueen_neck') return 'mythic_antqueen_acc';
    if (id === 'hlm_antqueen_crown' || id === 'clk_antqueen_gold_awaken' || id === 'clk_antqueen_silver_awaken') return 'mythic_antqueen';
    if (id === 'glv_wyvern_king' || id === 'clk_wyvern_king_wings') return 'mythic_wyvern_king';
    if (d.slot === 'petwpn' || d.slot === 'petarm') return 'mythic_generic';
    return d.type === 'acc' ? 'mythic_generic_acc' : 'mythic_generic';
}
function getMaterialEnhanceMeta(d, itemId) {
    let tier = getMaterialEnhanceTier(d, itemId);
    switch (tier) {
        case 'dragon':            return { tier, title: '🐉 四龍武器材料強化',             tag: '🐉 龍鱗淬鍊',       isMythic: false };
        case 'legend':            return { tier, title: '🏅 傳說武器材料強化',             tag: '🏅 傳說淬鍊',       isMythic: false };
        case 'halpas_armor':      return { tier, title: '🌑 闇龍神話盔甲・神話材料強化',   tag: '🌑 闇龍神話淬鍊',   isMythic: true };
        case 'aurakia_armguard':  return { tier, title: '✨ 光龍覺醒臂章・神話材料強化',   tag: '✨ 光龍神話淬鍊',   isMythic: true };
        case 'mythic_wpn':        return { tier, title: '🌟 十大神話武器・神話材料強化',   tag: '🌟 神話神兵淬鍊',   isMythic: true };
        case 'mythic_ken':        return { tier, title: '👑 反王／賽尼斯神話裝・材料強化', tag: '👑 王室神話淬鍊',   isMythic: true };
        case 'mythic_dom_arm':    return { tier, title: '🗼 支配之塔神話防具・材料強化',   tag: '🗼 支配神話淬鍊',   isMythic: true };
        case 'mythic_dom_acc':    return { tier, title: '💍 支配之塔神話飾品・材料強化',   tag: '💍 支配飾品淬鍊',   isMythic: true };
        case 'mythic_temple':     return { tier, title: '🔥 地下神廟炎魔神話裝・材料強化', tag: '🔥 煉獄神話淬鍊',   isMythic: true };
        case 'mythic_zeros':      return { tier, title: '🔮 傑羅斯覺醒魔杖・神話材料強化', tag: '🔮 傑羅斯神話淬鍊', isMythic: true };
        case 'mythic_giltas':     return { tier, title: '👁️ 吉爾塔斯神話飾品・材料強化',   tag: '👁️ 異界神話淬鍊',   isMythic: true };
        case 'mythic_antqueen':   return { tier, title: '👑 巨蟻女皇神話防具・材料強化',   tag: '👑 女皇神話淬鍊',   isMythic: true };
        case 'mythic_antqueen_acc': return { tier, title: '👑 巨蟻女皇神話飾品・材料強化', tag: '👑 女皇飾品淬鍊',   isMythic: true };
        case 'mythic_wyvern_king': return { tier, title: '🐉 巨大飛龍王神話裝・材料強化',  tag: '🐉 飛龍王神話淬鍊', isMythic: true };
        default:                  return { tier, title: '🌟 神話裝備・神話材料強化',       tag: '🌟 神話淬鍊',       isMythic: !!isMythicEnhanceOnly(d) };
    }
}
const DRAGON_MAT_MAP = {
    fire:  { scaleItem: 'new_item_192', rScale: 'mat_valakas_scale',  rClaw: 'mat_valakas_claw',  rBlood: 'mat_valakas_blood',  heart: 'mat_valakas_heart' },
    water: { scaleItem: 'new_item_190', rScale: 'mat_fafurion_scale', rClaw: 'mat_fafurion_claw', rBlood: 'mat_fafurion_blood', heart: 'mat_fafurion_heart' },
    earth: { scaleItem: 'new_item_191', rScale: 'mat_antharas_scale', rClaw: 'mat_antharas_claw', rBlood: 'mat_antharas_blood', heart: 'mat_antharas_heart' },
    wind:  { scaleItem: 'new_item_193', rScale: 'mat_lindvior_scale', rClaw: 'mat_lindvior_claw', rBlood: 'mat_lindvior_blood', heart: 'mat_lindvior_heart' }
};
// 更農長線材料曲線（idx 0..9 對應 +0→+1 .. +9→+10）
const MAT_ENHANCE_DRAGON_TABLE = [
    { bScroll: 2,  scale: 2,  plate: 2,  raid: null,                heart: 0, gold: 500000 },
    { bScroll: 2,  scale: 3,  plate: 3,  raid: null,                heart: 0, gold: 800000 },
    { bScroll: 3,  scale: 4,  plate: 4,  raid: null,                heart: 0, gold: 1200000 },
    { bScroll: 3,  scale: 5,  plate: 5,  raid: ['rScale', 2],       heart: 0, gold: 1800000 },
    { bScroll: 4,  scale: 6,  plate: 6,  raid: ['rScale', 3],       heart: 0, gold: 2500000 },
    { bScroll: 5,  scale: 8,  plate: 8,  raid: ['rClaw',  2],       heart: 0, gold: 3500000 },
    { bScroll: 6,  scale: 10, plate: 10, raid: ['rClaw',  3],       heart: 0, gold: 5000000 },
    { bScroll: 7,  scale: 12, plate: 12, raid: ['rBlood', 3],       heart: 0, gold: 7000000 },
    { bScroll: 9,  scale: 15, plate: 15, raid: ['rBlood', 5],       heart: 1, gold: 10000000 },
    { bScroll: 12, scale: 20, plate: 20, raid: ['rBlood', 8],       heart: 2, gold: 15000000 }
];
const MAT_ENHANCE_LEGEND_TABLE = [
    { bScroll: 3,  plate: 4,  blood: 10,  relic: 20,  dHeart: 0, codex: 0, gold: 1000000 },
    { bScroll: 4,  plate: 5,  blood: 15,  relic: 30,  dHeart: 0, codex: 0, gold: 1500000 },
    { bScroll: 5,  plate: 7,  blood: 20,  relic: 45,  dHeart: 0, codex: 0, gold: 2200000 },
    { bScroll: 6,  plate: 9,  blood: 30,  relic: 60,  dHeart: 0, codex: 0, gold: 3200000 },
    { bScroll: 8,  plate: 12, blood: 40,  relic: 80,  dHeart: 0, codex: 0, gold: 4500000 },
    { bScroll: 10, plate: 15, blood: 50,  relic: 100, dHeart: 1, codex: 0, gold: 6500000 },
    { bScroll: 12, plate: 20, blood: 65,  relic: 130, dHeart: 2, codex: 0, gold: 9000000 },
    { bScroll: 15, plate: 25, blood: 80,  relic: 160, dHeart: 3, codex: 0, gold: 12000000 },
    { bScroll: 18, plate: 32, blood: 100, relic: 200, dHeart: 4, codex: 0, gold: 18000000 },
    { bScroll: 24, plate: 40, blood: 140, relic: 280, dHeart: 6, codex: 1, gold: 25000000 }
];
// 🌑 闇龍哈爾巴斯神話盔甲材料強化曲線（1～10 階·核心材料含【神話強化卷軸】·100% 必成不爆裝）
const MAT_ENHANCE_HALPAS_ARMOR_TABLE = [
    { mScroll: 1, scale: 2,  plate: 2,  claw: 0, obsession: 0,  heart: 0, gold: 600000 },
    { mScroll: 1, scale: 3,  plate: 3,  claw: 0, obsession: 0,  heart: 0, gold: 1000000 },
    { mScroll: 1, scale: 4,  plate: 4,  claw: 0, obsession: 0,  heart: 0, gold: 1500000 },
    { mScroll: 1, scale: 5,  plate: 5,  claw: 2, obsession: 0,  heart: 0, gold: 2200000 },
    { mScroll: 2, scale: 7,  plate: 7,  claw: 4, obsession: 0,  heart: 0, gold: 3200000 },
    { mScroll: 2, scale: 9,  plate: 9,  claw: 6, obsession: 0,  heart: 0, gold: 4500000 },
    { mScroll: 2, scale: 11, plate: 11, claw: 0, obsession: 3,  heart: 0, gold: 6500000 },
    { mScroll: 3, scale: 14, plate: 14, claw: 0, obsession: 5,  heart: 0, gold: 9000000 },
    { mScroll: 4, scale: 18, plate: 18, claw: 0, obsession: 7,  heart: 1, gold: 13000000 },
    { mScroll: 5, scale: 22, plate: 22, claw: 0, obsession: 10, heart: 2, gold: 20000000 }
];
// ✨ 光龍奧拉奇里亞覺醒臂章材料強化曲線（1～10 階·核心材料含【神話強化卷軸】·100% 必成不爆裝）
const MAT_ENHANCE_AURAKIA_ARMGUARD_TABLE = [
    { mScroll: 1, scale: 2,  plate: 2,  badge: 0, soul: 0, gold: 500000 },
    { mScroll: 1, scale: 3,  plate: 3,  badge: 0, soul: 0, gold: 800000 },
    { mScroll: 1, scale: 4,  plate: 4,  badge: 0, soul: 0, gold: 1200000 },
    { mScroll: 1, scale: 5,  plate: 5,  badge: 0, soul: 0, gold: 1800000 },
    { mScroll: 2, scale: 7,  plate: 7,  badge: 1, soul: 0, gold: 2600000 },
    { mScroll: 2, scale: 9,  plate: 9,  badge: 2, soul: 0, gold: 3800000 },
    { mScroll: 2, scale: 11, plate: 11, badge: 3, soul: 0, gold: 5500000 },
    { mScroll: 3, scale: 14, plate: 14, badge: 4, soul: 0, gold: 8000000 },
    { mScroll: 4, scale: 17, plate: 17, badge: 5, soul: 1, gold: 12000000 },
    { mScroll: 5, scale: 20, plate: 20, badge: 6, soul: 2, gold: 18000000 }
];
// 🌟 十大神話武器材料強化曲線（1～15 階·神話強化卷軸＋雙龍鱗＋黑米索莉板＋龍心＋闇龍心＋光龍魂）
const MAT_ENHANCE_MYTHIC_WPN_TABLE = [
    { mScroll: 1,  plate: 4,  hScale: 2,  aScale: 2,  dHeart: 0, hHeart: 0, aSoul: 0, gold: 1500000 },
    { mScroll: 1,  plate: 6,  hScale: 3,  aScale: 3,  dHeart: 0, hHeart: 0, aSoul: 0, gold: 2200000 },
    { mScroll: 1,  plate: 8,  hScale: 4,  aScale: 4,  dHeart: 0, hHeart: 0, aSoul: 0, gold: 3000000 },
    { mScroll: 1,  plate: 10, hScale: 5,  aScale: 5,  dHeart: 0, hHeart: 0, aSoul: 0, gold: 4200000 },
    { mScroll: 2,  plate: 12, hScale: 6,  aScale: 6,  dHeart: 0, hHeart: 0, aSoul: 0, gold: 6000000 },
    { mScroll: 2,  plate: 15, hScale: 8,  aScale: 8,  dHeart: 0, hHeart: 0, aSoul: 0, gold: 8500000 },
    { mScroll: 2,  plate: 18, hScale: 10, aScale: 10, dHeart: 1, hHeart: 0, aSoul: 0, gold: 11500000 },
    { mScroll: 3,  plate: 22, hScale: 12, aScale: 12, dHeart: 1, hHeart: 0, aSoul: 0, gold: 15000000 },
    { mScroll: 3,  plate: 26, hScale: 14, aScale: 14, dHeart: 2, hHeart: 0, aSoul: 0, gold: 20000000 },
    { mScroll: 4,  plate: 30, hScale: 16, aScale: 16, dHeart: 2, hHeart: 0, aSoul: 0, gold: 26000000 },
    { mScroll: 5,  plate: 36, hScale: 20, aScale: 20, dHeart: 3, hHeart: 1, aSoul: 1, gold: 34000000 },
    { mScroll: 6,  plate: 42, hScale: 24, aScale: 24, dHeart: 4, hHeart: 1, aSoul: 1, gold: 43000000 },
    { mScroll: 7,  plate: 48, hScale: 28, aScale: 28, dHeart: 5, hHeart: 2, aSoul: 2, gold: 54000000 },
    { mScroll: 8,  plate: 56, hScale: 34, aScale: 34, dHeart: 6, hHeart: 2, aSoul: 2, gold: 66000000 },
    { mScroll: 10, plate: 65, hScale: 40, aScale: 40, dHeart: 8, hHeart: 3, aSoul: 3, gold: 80000000 }
];
// 👑 反王肯恩／賽尼斯神話裝備材料強化曲線（1～15 階·神話強化卷軸＋反王闇魂結晶＋黑米索莉板＋黑色血痕＋龍心）
const MAT_ENHANCE_MYTHIC_KEN_TABLE = [
    { mScroll: 1,  crystal: 3,  plate: 3,  blood: 10,  dHeart: 0, gold: 1000000 },
    { mScroll: 1,  crystal: 4,  plate: 4,  blood: 15,  dHeart: 0, gold: 1500000 },
    { mScroll: 1,  crystal: 5,  plate: 5,  blood: 20,  dHeart: 0, gold: 2200000 },
    { mScroll: 1,  crystal: 6,  plate: 6,  blood: 25,  dHeart: 0, gold: 3200000 },
    { mScroll: 2,  crystal: 8,  plate: 8,  blood: 35,  dHeart: 0, gold: 4500000 },
    { mScroll: 2,  crystal: 10, plate: 10, blood: 45,  dHeart: 0, gold: 6500000 },
    { mScroll: 2,  crystal: 12, plate: 12, blood: 55,  dHeart: 0, gold: 9000000 },
    { mScroll: 3,  crystal: 15, plate: 15, blood: 70,  dHeart: 0, gold: 12000000 },
    { mScroll: 3,  crystal: 18, plate: 18, blood: 85,  dHeart: 0, gold: 16000000 },
    { mScroll: 4,  crystal: 22, plate: 22, blood: 100, dHeart: 1, gold: 21000000 },
    { mScroll: 5,  crystal: 26, plate: 26, blood: 120, dHeart: 2, gold: 27000000 },
    { mScroll: 6,  crystal: 32, plate: 32, blood: 145, dHeart: 3, gold: 34000000 },
    { mScroll: 7,  crystal: 38, plate: 38, blood: 170, dHeart: 4, gold: 42000000 },
    { mScroll: 8,  crystal: 45, plate: 45, blood: 200, dHeart: 5, gold: 50000000 },
    { mScroll: 10, crystal: 55, plate: 55, blood: 240, dHeart: 6, gold: 60000000 }
];
// 🗼 支配之塔神話防具材料強化曲線（1～15 階·神話強化卷軸＋覺醒的殘渣＋黑米索莉板＋死神的氣息）
const MAT_ENHANCE_MYTHIC_DOM_ARM_TABLE = [
    { mScroll: 1,  remnant: 6,   plate: 3,  breath: 0,  gold: 1000000 },
    { mScroll: 1,  remnant: 9,   plate: 4,  breath: 0,  gold: 1500000 },
    { mScroll: 1,  remnant: 12,  plate: 5,  breath: 0,  gold: 2200000 },
    { mScroll: 1,  remnant: 16,  plate: 6,  breath: 0,  gold: 3200000 },
    { mScroll: 2,  remnant: 20,  plate: 8,  breath: 0,  gold: 4500000 },
    { mScroll: 2,  remnant: 25,  plate: 10, breath: 2,  gold: 6500000 },
    { mScroll: 2,  remnant: 32,  plate: 12, breath: 3,  gold: 9000000 },
    { mScroll: 3,  remnant: 40,  plate: 15, breath: 5,  gold: 12000000 },
    { mScroll: 3,  remnant: 48,  plate: 18, breath: 7,  gold: 16000000 },
    { mScroll: 4,  remnant: 58,  plate: 22, breath: 10, gold: 21000000 },
    { mScroll: 5,  remnant: 70,  plate: 26, breath: 13, gold: 27000000 },
    { mScroll: 6,  remnant: 85,  plate: 32, breath: 17, gold: 34000000 },
    { mScroll: 7,  remnant: 100, plate: 38, breath: 22, gold: 42000000 },
    { mScroll: 8,  remnant: 120, plate: 45, breath: 28, gold: 50000000 },
    { mScroll: 10, remnant: 145, plate: 55, breath: 35, gold: 60000000 }
];
// 💍 支配之塔神話飾品材料強化曲線（1～5 階·神話強化卷軸＋覺醒的殘渣＋死神的氣息＋黑米索莉板）
const MAT_ENHANCE_MYTHIC_DOM_ACC_TABLE = [
    { mScroll: 1, remnant: 15,  breath: 4,  plate: 6,  gold: 3000000 },
    { mScroll: 2, remnant: 30,  breath: 8,  plate: 12, gold: 6000000 },
    { mScroll: 3, remnant: 50,  breath: 15, plate: 20, gold: 12000000 },
    { mScroll: 5, remnant: 80,  breath: 25, plate: 30, gold: 25000000 },
    { mScroll: 8, remnant: 120, breath: 40, plate: 45, gold: 50000000 }
];
// 🔥 地下神廟炎魔神話裝材料強化曲線（1～15 階·神話強化卷軸＋魔神的憑證＋黑米索莉板＋炎魔煉獄印記＋炎魔之心）
const MAT_ENHANCE_MYTHIC_TEMPLE_TABLE = [
    { mScroll: 1,  token: 5,   plate: 3,  mark: 0,  fHeart: 0, gold: 1000000 },
    { mScroll: 1,  token: 8,   plate: 4,  mark: 0,  fHeart: 0, gold: 1500000 },
    { mScroll: 1,  token: 11,  plate: 5,  mark: 0,  fHeart: 0, gold: 2200000 },
    { mScroll: 1,  token: 15,  plate: 6,  mark: 0,  fHeart: 0, gold: 3200000 },
    { mScroll: 2,  token: 20,  plate: 8,  mark: 2,  fHeart: 0, gold: 4500000 },
    { mScroll: 2,  token: 26,  plate: 10, mark: 3,  fHeart: 0, gold: 6500000 },
    { mScroll: 2,  token: 32,  plate: 12, mark: 5,  fHeart: 0, gold: 9000000 },
    { mScroll: 3,  token: 40,  plate: 15, mark: 7,  fHeart: 0, gold: 12000000 },
    { mScroll: 3,  token: 48,  plate: 18, mark: 10, fHeart: 0, gold: 16000000 },
    { mScroll: 4,  token: 58,  plate: 22, mark: 13, fHeart: 1, gold: 21000000 },
    { mScroll: 5,  token: 70,  plate: 26, mark: 17, fHeart: 1, gold: 27000000 },
    { mScroll: 6,  token: 85,  plate: 32, mark: 22, fHeart: 2, gold: 34000000 },
    { mScroll: 7,  token: 100, plate: 38, mark: 28, fHeart: 2, gold: 42000000 },
    { mScroll: 8,  token: 120, plate: 45, mark: 35, fHeart: 3, gold: 50000000 },
    { mScroll: 10, token: 145, plate: 55, mark: 45, fHeart: 4, gold: 60000000 }
];
// 🔮 傑羅斯覺醒魔杖材料強化曲線（1～15 階·神話強化卷軸＋傑羅斯的靈魂＋黑米索莉板＋黑色血痕＋龍心）
const MAT_ENHANCE_MYTHIC_ZEROS_TABLE = [
    { mScroll: 1,  soul: 2,  plate: 3,  blood: 10,  dHeart: 0, gold: 1200000 },
    { mScroll: 1,  soul: 3,  plate: 4,  blood: 15,  dHeart: 0, gold: 1800000 },
    { mScroll: 1,  soul: 4,  plate: 5,  blood: 20,  dHeart: 0, gold: 2600000 },
    { mScroll: 1,  soul: 5,  plate: 6,  blood: 25,  dHeart: 0, gold: 3600000 },
    { mScroll: 2,  soul: 7,  plate: 8,  blood: 35,  dHeart: 0, gold: 5000000 },
    { mScroll: 2,  soul: 9,  plate: 10, blood: 45,  dHeart: 0, gold: 7000000 },
    { mScroll: 2,  soul: 12, plate: 12, blood: 55,  dHeart: 0, gold: 9500000 },
    { mScroll: 3,  soul: 15, plate: 15, blood: 70,  dHeart: 0, gold: 13000000 },
    { mScroll: 3,  soul: 18, plate: 18, blood: 85,  dHeart: 0, gold: 17500000 },
    { mScroll: 4,  soul: 22, plate: 22, blood: 100, dHeart: 1, gold: 23000000 },
    { mScroll: 5,  soul: 26, plate: 26, blood: 120, dHeart: 2, gold: 29500000 },
    { mScroll: 6,  soul: 32, plate: 32, blood: 145, dHeart: 3, gold: 37000000 },
    { mScroll: 7,  soul: 38, plate: 38, blood: 170, dHeart: 4, gold: 46000000 },
    { mScroll: 8,  soul: 45, plate: 45, blood: 200, dHeart: 5, gold: 55000000 },
    { mScroll: 10, soul: 55, plate: 55, blood: 240, dHeart: 6, gold: 65000000 }
];
// 👁️ 吉爾塔斯變身戒指材料強化曲線（1～5 階·神話強化卷軸＋拉斯塔巴德憑證＋吉爾塔斯的思念＋黑米索莉板）
const MAT_ENHANCE_MYTHIC_GILTAS_TABLE = [
    { mScroll: 1, token: 20,  thought: 3,  plate: 6,  gold: 3000000 },
    { mScroll: 2, token: 40,  thought: 6,  plate: 12, gold: 6000000 },
    { mScroll: 3, token: 65,  thought: 12, plate: 20, gold: 12000000 },
    { mScroll: 5, token: 100, thought: 20, plate: 30, gold: 25000000 },
    { mScroll: 8, token: 150, thought: 35, plate: 45, gold: 50000000 }
];
function getMaterialEnhanceReqs(d, currentEn, itemId) {
    if (!isMaterialEnhanceOnly(d)) return null;
    let cur = Math.max(0, Number(currentEn) || 0);
    let cap = enhanceCap(d);
    if (cur >= cap) return null;
    let tier = getMaterialEnhanceTier(d, itemId);
    let reqs = [];
    if (tier === 'dragon') {
        let row = MAT_ENHANCE_DRAGON_TABLE[cur];
        let dm = DRAGON_MAT_MAP[d.ele] || DRAGON_MAT_MAP.fire;
        if (!row) return null;
        reqs.push({ id: 'scroll_weapon_b', cnt: row.bScroll });
        reqs.push({ id: dm.scaleItem, cnt: row.scale });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        if (row.raid) reqs.push({ id: dm[row.raid[0]], cnt: row.raid[1] });
        if (row.heart > 0) reqs.push({ id: dm.heart, cnt: row.heart });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'legend') {
        let row = MAT_ENHANCE_LEGEND_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_weapon_b', cnt: row.bScroll });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'mat_black_blood', cnt: row.blood });
        reqs.push({ id: 'mat_holy_relic', cnt: row.relic });
        if (row.dHeart > 0) reqs.push({ id: 'item_dragon_heart', cnt: row.dHeart });
        if (row.codex > 0) reqs.push({ id: 'mat_rasta_codex', cnt: row.codex });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'halpas_armor') {
        let row = MAT_ENHANCE_HALPAS_ARMOR_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_halpas_scale', cnt: row.scale });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        if (row.claw > 0) reqs.push({ id: 'mat_halpas_claw', cnt: row.claw });
        if (row.obsession > 0) reqs.push({ id: 'mat_halpas_obsession', cnt: row.obsession });
        if (row.heart > 0) reqs.push({ id: 'mat_halpas_heart', cnt: row.heart });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'aurakia_armguard') {
        let row = MAT_ENHANCE_AURAKIA_ARMGUARD_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_aurakia_scale', cnt: row.scale });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        if (row.badge > 0) reqs.push({ id: 'mat_aurakia_badge', cnt: row.badge });
        if (row.soul > 0) reqs.push({ id: 'mat_aurakia_soul', cnt: row.soul });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_wpn') {
        let row = MAT_ENHANCE_MYTHIC_WPN_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'mat_halpas_scale', cnt: row.hScale });
        reqs.push({ id: 'mat_aurakia_scale', cnt: row.aScale });
        if (row.dHeart > 0) reqs.push({ id: 'item_dragon_heart', cnt: row.dHeart });
        if (row.hHeart > 0) reqs.push({ id: 'mat_halpas_heart', cnt: row.hHeart });
        if (row.aSoul > 0) reqs.push({ id: 'mat_aurakia_soul', cnt: row.aSoul });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_ken') {
        let row = MAT_ENHANCE_MYTHIC_KEN_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_ken_soul_crystal', cnt: row.crystal });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'mat_black_blood', cnt: row.blood });
        if (row.dHeart > 0) reqs.push({ id: 'item_dragon_heart', cnt: row.dHeart });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_dom_arm') {
        let row = MAT_ENHANCE_MYTHIC_DOM_ARM_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_awaken_remnant', cnt: row.remnant });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        if (row.breath > 0) reqs.push({ id: 'mat_reaper_breath', cnt: row.breath });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_dom_acc') {
        let row = MAT_ENHANCE_MYTHIC_DOM_ACC_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_awaken_remnant', cnt: row.remnant });
        reqs.push({ id: 'mat_reaper_breath', cnt: row.breath });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_temple') {
        let row = MAT_ENHANCE_MYTHIC_TEMPLE_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_demon_god_token', cnt: row.token });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        if (row.mark > 0) reqs.push({ id: 'mat_balrog_inferno_mark', cnt: row.mark });
        if (row.fHeart > 0) reqs.push({ id: 'mat_flame_heart', cnt: row.fHeart });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_zeros') {
        let row = MAT_ENHANCE_MYTHIC_ZEROS_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_zeros_soul', cnt: row.soul });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'mat_black_blood', cnt: row.blood });
        if (row.dHeart > 0) reqs.push({ id: 'item_dragon_heart', cnt: row.dHeart });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_giltas') {
        let row = MAT_ENHANCE_MYTHIC_GILTAS_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_rasta_token', cnt: row.token });
        reqs.push({ id: 'mat_giltas_thought', cnt: row.thought });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_antqueen') {
        let row = MAT_ENHANCE_MYTHIC_KEN_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_antqueen_shell', cnt: row.crystal * 2 });
        reqs.push({ id: 'mat_antqueen_wax', cnt: Math.max(2, row.crystal) });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_antqueen_acc') {
        let row = MAT_ENHANCE_MYTHIC_DOM_ACC_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_antqueen_shell', cnt: row.remnant });
        reqs.push({ id: 'mat_antqueen_wax', cnt: Math.max(4, Math.round(row.remnant * 0.6)) });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_wyvern_king') {
        let row = MAT_ENHANCE_MYTHIC_ZEROS_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_wyvern_king_scale', cnt: Math.max(3, row.soul * 2) });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        if (row.dHeart > 0) reqs.push({ id: 'item_dragon_heart', cnt: row.dHeart });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_generic_acc') {
        let row = MAT_ENHANCE_MYTHIC_DOM_ACC_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'mat_black_blood', cnt: row.plate * 4 });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    if (tier === 'mythic_generic') {
        let row = MAT_ENHANCE_MYTHIC_KEN_TABLE[cur];
        if (!row) return null;
        reqs.push({ id: 'scroll_mythic', cnt: row.mScroll });
        reqs.push({ id: 'mat_blackmithril_plate', cnt: row.plate });
        reqs.push({ id: 'mat_black_blood', cnt: row.blood });
        if (row.dHeart > 0) reqs.push({ id: 'item_dragon_heart', cnt: row.dHeart });
        reqs.push({ id: 'gold', cnt: row.gold });
        return reqs;
    }
    return null;
}
function doMaterialEnhance(targetUid, isEq = true) {
    if (typeof _itemTransaction !== 'undefined' && !_itemTransaction && typeof runItemTransaction === 'function') {
        return runItemTransaction('材料強化', () => doMaterialEnhance(targetUid, isEq));
    }
    let target = isEq
        ? Object.values(player.eq).find(e => e && e.uid === targetUid)
        : player.inv.find(i => i.uid === targetUid);
    if (!target) return false;
    let d = DB.items[target.id];
    if (!isMaterialEnhanceOnly(d)) return false;
    let curEn = Number(target.en) || 0;
    let cap = enhanceCap(d);
    if (curEn >= cap) {
        logSys(`<span class="text-amber-300">${getItemFullName(target)} 已達材料強化上限（+${cap}）。</span>`);
        if (typeof closeModal === 'function') closeModal();
        return false;
    }
    let reqs = getMaterialEnhanceReqs(d, curEn, target.id);
    if (!reqs || !reqs.length) return false;

    // 核對背包＋倉庫材料是否足夠（排除已上鎖物品）
    let lack = [];
    for (let r of reqs) {
        let have = (typeof invCountId === 'function') ? invCountId(r.id) : (r.id === 'gold' ? player.gold : 0);
        if (have < r.cnt) {
            let nm = r.id === 'gold' ? '金幣' : ((DB.items[r.id] && DB.items[r.id].n) || r.id);
            lack.push({ id: r.id, text: `${nm} ${(r.cnt - have).toLocaleString()}` });
        }
    }
    if (lack.length) {
        let lkHint = (typeof lockHintHtml === 'function') ? lockHintHtml(lack.map(x => x.id)) : '';
        logSys(`<span class="text-red-400 font-bold">材料不足，無法進行${isMythicEnhanceOnly(d) ? '神話材料強化' : '材料強化'}。</span><span class="text-red-300">（尚缺：${lack.map(x => x.text).join('、')}）</span>${lkHint}`);
        return false;
    }

    // 背包堆疊保護：數量 > 1 拆出單件進行材料強化
    if (!isEq && (target.cnt || 1) > 1) {
        target.cnt -= 1;
        let singleItem = { ...target, cnt: 1, uid: uid() };
        player.inv.push(singleItem);
        target = singleItem;
    }

    // 扣除所有材料（背包優先、不足自動扣倉庫）
    for (let r of reqs) {
        consumeMaterialById(r.id, r.cnt);
    }

    // 100% 必定成功、絕不爆裝
    target.en = curEn + 1;
    let meta = getMaterialEnhanceMeta(d, target.id);
    let tierTag = meta.tag;
    let fullTxt = target.en >= cap
        ? (meta.isMythic ? `<span class="c-mythic font-bold">【已達神話滿階 +${cap}！】</span>` : `<span class="text-amber-300 font-bold">【已滿階 +${cap}・可進行升階鍛造！】</span>`)
        : '';
    logSys(`<span class="${meta.isMythic ? 'c-mythic' : 'text-emerald-300'} font-bold">${meta.isMythic ? '🌟' : '⚒️'}【${tierTag}成功】</span><span class="text-yellow-300 font-bold">${getItemFullName(target)}</span> 淬鍊為 <span class="text-amber-300 font-bold">+${target.en}</span>！${fullTxt}`);

    calcStats();
    renderTabs();
    updateUI();
    saveGame();
    // 視窗若仍開啟：尚未滿階則刷新下一階材料視窗，已滿階則切回物品詳情
    let modalEl = document.getElementById('item-modal');
    if (modalEl && !modalEl.classList.contains('hidden')) {
        if (target.en < cap && typeof showMaterialEnhanceModal === 'function') showMaterialEnhanceModal(target.uid, isEq);
        else if (typeof returnToItemModal === 'function') returnToItemModal(target.uid, isEq);
    }
    return true;
}

// 玩家身上的「減益(debuff)」狀態對照表（player.statuses 內具持續時間的鍵）
const PLAYER_DEBUFF_NAME = {
    stun: '暈眩', freeze: '冰凍', stone: '石化', paralyze: '麻痺',
    silence: '沉默', magicseal: '魔法封印', poison: '中毒',
    burn: '灼燒', scald: '燙傷', bleed: '出血', sleep: '沉睡',
    slowAtk: '緩速', evilAura: '邪靈之氣',
    weaken: '弱化', disease: '疾病', blind: '目盲', potionFrost: '藥水霜化',   // 🌅 日出之國新異常
    foulWater: '汙濁之水', armorBreak: '破壞盔甲', bind: '束縛'   // 🌊 v3.6.20／🕸️ v3.7.75／🌑 v3.9.5 補全全部負面狀態
};

// 🌩️ v3.9.5 玩家全負面狀態圖示對照（值＝assets/state-icons/<值>.jpg 既存在圖檔，供 renderStatusIconBar 優先紅框顯示）
const PLAYER_DEBUFF_ICON = {
    stun: '衝擊之暈', freeze: '冰矛圍籬', stone: '泰坦：岩石', paralyze: '木乃伊的詛咒',
    silence: '禁言', magicseal: '魔法封印', poison: '毒咒',
    burn: '火牢', scald: '烈炎氣息', bleed: '火焰之影的烙印', sleep: '沉睡之霧',
    slowAtk: '緩速術', evilAura: '恐懼無助',
    weaken: '弱化術', disease: '疾病術', blind: '闇盲咒術', potionFrost: '藥水霜化術',
    foulWater: '污濁之水', armorBreak: '破壞盔甲', bind: '束縛'
};

// 增益顏色設定：
// 1) 想單獨指定某個技能的顏色，直接在 BUFF_COLOR_OVERRIDE 加一行即可（key = 技能ID）
// 2) 未指定者，依技能效果類別自動上色（攻擊/防禦/能力/回復/召喚/加速）
const BUFF_COLOR_OVERRIDE = {
    // 範例： "sk_shield": "text-cyan-300", "sk_berserk": "text-red-400",
};

function getBuffColor(k, def) {
    if(BUFF_COLOR_OVERRIDE[k]) return BUFF_COLOR_OVERRIDE[k];
    if(def.summon) return 'text-pink-400';            // 召喚類 (粉紅)
    if(def.haste)  return 'text-emerald-400';         // 加速類 (翠綠)
    let d = def.d || {};
    if(['meleeDmg','rangedDmg','extraDmg','magicDmg','meleeHit','rangedHit','extraHit','magicHit'].some(s => d[s]))
        return 'text-rose-400';                       // 攻擊增益 (玫瑰紅)
    if(['ac','er','mr','dr','resFire','resWater','resEarth','resWind'].some(s => d[s]))
        return 'text-sky-300';                        // 防禦增益 (天藍)
    if(['str','dex','con','int','wis'].some(s => d[s]))
        return 'text-violet-400';                     // 能力增益 (紫羅蘭)
    if(d.mpR || d.extraMp) return 'text-blue-400';    // 回復/魔力 (深藍)
    return 'text-amber-300';                          // 其他 (琥珀黃)
}

// 戰鬥畫面右上狀態 ICON（原版天堂風格）。本表＝「有圖示的持續增益」白名單；召喚、瞬發與缺圖技能不顯示。
// ⚠️ v3.5.94 修正舊註解的誤導：本表 ≠ assets/state-icons 資料夾內容。圖示 URL 全專案只有下方 renderStatusIconBar
//    一處組裝，來源＝本表 ＋ 函式開頭幾個硬編藥水/誘捕/變身 buff ＋ PLAYER_DEBUFF_ICON ＋ 持續治療兩筆。
//    資料夾裡沒被這幾處引用到的檔案就是孤兒（曾累積到 70 個），請搬進 tools/_archive/state-icons-unused/ 而非直接刪。
const STATUS_ICON_SKILLS = {
    'sk_sunlight':'日光術','sk_shield':'保護罩','sk_holy_wpn':'神聖武器','sk_ench_wpn':'擬似魔法武器','sk_reveal':'無所遁形術','sk_load_up':'負重強化','sk_shield2':'鎧甲護持',
    'sk_dex_up':'通暢氣脈術','sk_magic_shield':'魔法屏障','sk_meditation':'冥想術','sk_haste_spell':'加速術','sk_str_up':'體魄強健術',
    'sk_bless_wpn':'祝福魔法武器','sk_greater_haste':'加速術','sk_berserk':'狂暴術','sk_holy_dash':'神聖疾走','sk_blizzard_storm':'冰雪颶風','sk_fire_prison':'火牢','sk_invisible':'隱身術','sk_heal_energy_storm':'治癒能量風暴',
    'sk_holy_barrier':'聖結界','sk_abs_barrier':'絕對屏障','sk_soul_up':'靈魂昇華','sk_solid_shield':'堅固防護','sk_reduction_armor':'增幅防禦','sk_spike_armor':'尖刺盔甲',
    'sk_counter_barrier':'反擊屏障','sk_elf_mr':'魔法防禦','sk_elf_purify':'淨化精神','sk_elf_eleres':'屬性防禦','sk_elf_singleres':'單屬性防禦',
    'sk_elf_firewpn':'火焰武器','sk_elf_windshot':'風之神射','sk_elf_winddash':'風之疾走','sk_elf_earthguard':'大地防護','sk_elf_watervital':'水之元氣',
    'sk_elf_dancefire':'舞躍之火','sk_elf_stormeye':'暴風之眼','sk_elf_earthshield':'大地屏障','sk_elf_earthbless':'大地的祝福','sk_elf_blazewpn':'烈炎武器',
    'sk_elf_flamesoul':'烈焰之魂','sk_elf_stormshot':'暴風神射','sk_elf_preciseshot':'精準射擊','sk_elf_steelguard':'鋼鐵防護','sk_elf_attrfire':'屬性之火',
    'sk_elf_physboost':'體能激發','sk_elf_energyboost':'能量激發','sk_elf_mirror':'鏡反射','sk_dark_str':'力量提升','sk_dark_mrup':'影之防護',
    'sk_dark_stealth':'暗隱術','sk_dark_poison':'附加劇毒','sk_dark_dex':'敏捷提升','sk_dark_poisonres':'毒性抵抗','sk_dark_burn':'燃燒鬥志',
    'sk_dark_walkhaste':'行走加速','sk_dark_fang':'暗影之牙','sk_dark_dodge':'暗影閃避','sk_dark_erup':'迴避提升','sk_dark_double':'雙重破壞',
    'sk_illu_ogre':'幻覺：歐吉','sk_illu_cube_burn':'立方：燃燒','sk_illu_mirror':'鏡像','sk_illu_focus':'專注','sk_illu_lich':'幻覺：巫妖',
    'sk_illu_cube_quake':'立方：地裂','sk_illu_golem':'幻覺：鑽石高崙','sk_illu_cube_shock':'立方：衝擊','sk_illu_endure':'耐力','sk_illu_avatar':'幻覺：化身',
    'sk_illu_insight':'洞察','sk_illu_cube_harmony':'立方：和諧','sk_illu_pain':'疼痛的歡愉','sk_dragon_armor':'龍之護鎧','sk_dragon_flameslash':'燃燒擊砍','sk_dragon_awaken_antares':'覺醒：安塔瑞斯',
    'sk_dragon_bloodlust':'血之渴望','sk_dragon_awaken_falion':'覺醒：法利昂','sk_dragon_deadlybody':'致命身軀','sk_dragon_awaken_baraka':'覺醒：巴拉卡斯','sk_royal_precise':'精準目標','sk_royal_burnweapon':'灼熱武器','sk_royal_bravewill':'勇猛意志','sk_royal_shield':'閃亮之盾','sk_royal_grace':'恩典庇護','sk_royal_brave_union':'勇者聯盟','sk_royal_authority':'權威',
    'sk_knight_raging_wpn':'狂暴武器','sk_knight_crusader':'十字軍',
    'sk_elf_reverse':'逆轉','sk_mage_holy_barrier_team':'聖結界(團隊)','sk_illu_phantom_veil':'幻影之紗',
    'sk_warrior_throwaxe':'戰斧投擲','sk_warrior_endurance':'體能強化','sk_warrior_outlaw':'亡命之徒','sk_warrior_brutal':'殘暴','sk_warrior_deception':'詭譎',
    'sk_fencer_damascus':'大馬士革','sk_fencer_rage':'肆虐','sk_fencer_phantom':'幻影','sk_fencer_survival':'生存：生命','sk_fencer_asura':'阿修羅','sk_fencer_espada':'艾斯帕達',
    'sk_dark_burning_zeal':'熾烈鬥志','sk_dragon_awaken_lindvior':'覺醒：林德拜爾','sk_illu_reduce_weight':'降低負重',
    'sk_elf_burning_arrow':'燃燒之箭','sk_elf_earth_guardian':'大地的護衛','sk_elf_cyclone':'颶風','sk_elf_earth_splitter':'裂地一擊','sk_elf_earth_weapon':'大地武器','sk_elf_water_shot':'水之神射','sk_elf_eagle_eye':'鷹眼','sk_elf_fire_shield':'火精靈盾','sk_elf_water_guard':'水之防護','sk_elf_magic_shield':'魔法之盾','sk_elf_gravity':'精靈重力',
    'sk_mage_holy_defense':'神聖防禦','sk_mage_frost_armor':'冰霜之甲','sk_mage_accurate_strike':'準確打擊',
    'sk_elf_focus_will':'專注意志','sk_elf_life_call_shield':'生命呼喚','sk_mage_polymorph':'羊形虛化','sk_mage_greater_reveal':'強力無所遁形術','sk_mage_immortal_revive':'終極返生術','sk_mage_aid_allies':'援護盟友','sk_dragon_tyrant_eye':'暴龍之眼','sk_illu_cube_ogre':'立方：歐吉','sk_illu_cube_golem':'立方：高崙','sk_illu_cube_lich':'立方：巫妖','sk_illu_cube_avatar':'立方：化身',
    // 裝備法術沿用原法術圖示。
    'sk_helm_dex1':'通暢氣脈術','sk_helm_dex2':'加速術','sk_helm_str1':'擬似魔法武器','sk_helm_str2':'無所遁形術','sk_helm_str3':'體魄強健術'
};
const STATUS_ICON_SKILLS_PNG = new Set(['sk_fencer_damascus', 'sk_fencer_rage', 'sk_fencer_phantom', 'sk_fencer_survival', 'sk_fencer_asura', 'sk_fencer_espada', 'sk_royal_grace', 'sk_royal_brave_union', 'sk_royal_authority', 'sk_knight_raging_wpn', 'sk_knight_crusader', 'sk_elf_reverse', 'sk_mage_holy_barrier_team', 'sk_illu_phantom_veil', 'sk_warrior_brutal', 'sk_warrior_deception', 'sk_dark_burning_zeal', 'sk_dragon_awaken_lindvior', 'sk_illu_reduce_weight', 'sk_elf_burning_arrow', 'sk_elf_earth_guardian', 'sk_elf_cyclone', 'sk_elf_earth_splitter', 'sk_elf_earth_weapon', 'sk_elf_water_shot', 'sk_elf_eagle_eye', 'sk_elf_fire_shield', 'sk_elf_water_guard', 'sk_elf_magic_shield', 'sk_elf_gravity', 'sk_mage_holy_defense', 'sk_mage_frost_armor', 'sk_mage_accurate_strike', 'sk_elf_focus_will', 'sk_elf_life_call_shield', 'sk_mage_polymorph', 'sk_mage_greater_reveal', 'sk_mage_immortal_revive', 'sk_mage_aid_allies', 'sk_dragon_tyrant_eye', 'sk_illu_cube_ogre', 'sk_illu_cube_golem', 'sk_illu_cube_lich', 'sk_illu_cube_avatar']);
function renderStatusIconBar() {
    let bar=document.getElementById('status-icon-bar'); if(!bar||!bar.dataset||!player||!player.buffs)return;
    let rows=[],seen=new Set();
    // player.buffs 的數值單位就是「秒」，主迴圈每 10 tick（1 秒）扣 1；不可再除以 10。
    let add=(name,seconds,label,icon,ally,ext,dragon,debuff)=>{if(!name||seen.has(name))return;seen.add(name);let sec=Math.max(0,Math.ceil(Number(seconds)||0));rows.push({name,ticks:Number(seconds)||0,label:label||name,sec,icon:icon||name,ally:!!ally,ext:ext||'jpg',dragon:!!dragon,debuff:!!debuff});};   // 🐾 v3.2.17 icon；🤝 ally；🐉 ext/dragon；🚨 v3.9.5 debuff 紅框高亮
    // 🚨 v3.9.5 負面狀態優先排在狀態欄最右側（row-reverse 首格）並加紅框高亮，避免被大量增益擠到畫面最左側看不見；鍵名加 'debuff|' 前綴避免與同名增益（如「火牢」）碰撞。
    // ⚠️ 單位：player.statuses 以 tick(0.1秒) 計 → 除以 10 換算秒數。
    if(player.statuses)Object.keys(PLAYER_DEBUFF_ICON).forEach(k=>{let t=player.statuses[k]||0;if(t>0)add('debuff|'+k,t/10,'異常：'+(PLAYER_DEBUFF_NAME[k]||k),PLAYER_DEBUFF_ICON[k],false,'jpg',false,true);});
    if((player.buffs.sk_greater_haste||0)>0)add('加速術',player.buffs.sk_greater_haste,'強力加速術');   // 💨 v3.0.94 強力加速術優先：沿用加速術圖示·先登錄→seen 去重蓋掉下行的一般加速
    if(player.buffs.haste>0||player._equipHaste)add('加速術',player.buffs.haste||0,'加速');
    if(player.buffs.brave>0)add('勇敢藥水',player.buffs.brave,'勇敢藥水');
    if(player.buffs.blue>0)add('藍色藥水',player.buffs.blue,'藍色藥水');
    if(player.buffs.cautious>0)add('慎重藥水',player.buffs.cautious,'慎重藥水');
    if(player.buffs.elfcookie>0)add('精靈餅乾',player.buffs.elfcookie,'精靈餅乾');
    // 🐾 v3.2.17 誘捕狀態（7 種·共用「誘捕」圖示·label 區分）：期間擊殺對應動物即捕獲
    if(typeof PET_LURES!=='undefined')Object.keys(PET_LURES).forEach(k=>{if((player.buffs[k]||0)>0)add('誘捕|'+k,player.buffs[k],PET_LURES[k].n,'誘捕');});
    if(player._setPoly||(player.buffs.poly>0&&player.poly))add('變形術',player.buffs.poly||0,'變身');
    Object.keys(STATUS_ICON_SKILLS).forEach(id=>{if((player.buffs[id]||0)>0)add(STATUS_ICON_SKILLS[id],player.buffs[id],DB.skills[id]?DB.skills[id].n:STATUS_ICON_SKILLS[id],STATUS_ICON_SKILLS[id],false,STATUS_ICON_SKILLS_PNG.has(id)?'png':'jpg');});
    // 🤝 v3.5.36 全隊光環（大地祝福/灼熱武器/閃亮之盾等 TEAM_AURA_SKILLS）：玩家未自持 buff 但隊友維持中→也亮圖示（標「隊友提供」·倒數取隊友最長剩餘）。玩家自持時上方主迴圈已加(seen 去重)→此段只補「純受益」情形。TEAM_SHARE_BUFFS 類會給玩家自己一份 buff·已由主迴圈顯示故不列入。寵物/召喚無此圖示列不涵蓋。
    if(typeof TEAM_AURA_SKILLS!=='undefined'&&typeof _teamAuraHas==='function'){TEAM_AURA_SKILLS.forEach(sid=>{if((player.buffs[sid]||0)>0||!STATUS_ICON_SKILLS[sid]||!_teamAuraHas(sid))return;let remain=0,al=player.allies||[];for(let i=0;i<al.length;i++){let a=al[i];if(a&&!a._downed&&a.buffs&&(a.buffs[sid]||0)>remain)remain=a.buffs[sid];}add(STATUS_ICON_SKILLS[sid],remain,(DB.skills[sid]?DB.skills[sid].n:STATUS_ICON_SKILLS[sid])+'（隊友提供）',STATUS_ICON_SKILLS[sid],true,STATUS_ICON_SKILLS_PNG.has(sid)?'png':'jpg');});}
    // 持續治療不存於 player.buffs，而是以 0.1 秒 tick 記在 player.hots；換算成真正剩餘秒數後顯示。
    [['sk_regen','體力回復術'],['sk_elf_lifebless','生命的祝福']].forEach(([id,name])=>{let h=player.hots&&player.hots[id];if(h&&h.ticksLeft>0){let remainTicks=Math.max(0,(h.ticksLeft-1)*(h.interval||0)+(h.cd||0));add(name,Math.ceil(remainTicks/10),DB.skills[id]?DB.skills[id].n:name);}});
    // 🐉 v3.9 四大龍魔眼與龍甲增益圖示（時間皆為絕對 tick，需減 state.ticks 再除以 10 換算為剩餘秒數）
    {
        let _nowT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
        let _eyeD = (player.eq && player.eq.eye) ? DB.items[player.eq.eye.id] : null;
        if (_eyeD && _eyeD.eyeAbsolute) add('絕對本源', 0, '絕對的魔眼：絕對本源（常駐 最終傷害+20%、承受傷害-15%）', '絕對本源', false, 'png', true);
        else if (_eyeD && _eyeD.eyeLife) add('生命本源', 0, '生命之魔眼：生命本源（常駐 最終傷害+15%、承受傷害-10%）', '生命本源', false, 'png', true);
        if ((player._eyePetrifyUntil || 0) > _nowT) {
            let _eb = (_eyeD && (_eyeD.eyeBirth || _eyeD.eyeLife)) ? 6 : 5;
            add('地龍之魔眼', (player._eyePetrifyUntil - _nowT) / 10, `地龍之魔眼（免疫石化、額傷/額命/ER +${_eb}）`, '地龍之魔眼', false, 'png', true);
        }
        if ((player._eyeWaterUntil || 0) > _nowT) {
            let _wb = (_eyeD && (_eyeD.eyeBirth || _eyeD.eyeLife)) ? 5 : 4;
            add('水龍之魔眼', (player._eyeWaterUntil - _nowT) / 10, `水龍之魔眼（免疫冰凍、減傷 +${_wb}、藥水回復 +15%）`, '水龍之魔眼', false, 'png', true);
        }
        if ((player._eyeWindUntil || 0) > _nowT) {
            let _ws = (_eyeD && (_eyeD.eyeFigure || _eyeD.eyeLife)) ? 12 : 10;
            add('風龍之魔眼', (player._eyeWindUntil - _nowT) / 10, `風龍之魔眼（免疫麻痺、攻速 +${_ws}%、額命/ER +6）`, '風龍之魔眼', false, 'png', true);
        }
        if ((player._eyeFireUntil || 0) > _nowT) {
            let _fc = (_eyeD && (_eyeD.eyeFigure || _eyeD.eyeLife)) ? 10 : 8;
            add('火龍之魔眼', (player._eyeFireUntil - _nowT) / 10, `火龍之魔眼（免疫燃燒/燙傷、全爆 +${_fc}%、額傷 +8、魔攻 +4）`, '火龍之魔眼', false, 'png', true);
        }
        if ((player._eyeBirthWardUntil || 0) > _nowT) add('誕生庇護', (player._eyeBirthWardUntil - _nowT) / 10, '誕生庇護（承受傷害 -10%）', '誕生庇護', false, 'png', true);
        if ((player._eyeFigureInsightUntil || 0) > _nowT) add('形象洞察', (player._eyeFigureInsightUntil - _nowT) / 10, '形象洞察（全傷害必爆、最終傷害 +15%）', '形象洞察', false, 'png', true);
        if ((player._eyeBlackWardUntil || 0) > _nowT) add('闇龍庇護', (player._eyeBlackWardUntil - _nowT) / 10, '闇龍庇護（承受傷害 -12%、MR +15、減傷 +4）', '闇龍庇護', false, 'png', true);
        if ((player._eyeLightJudgmentUntil || 0) > _nowT) add('聖光裁決', (player._eyeLightJudgmentUntil - _nowT) / 10, '聖光裁決（最終傷害 +18%、免疫負面狀態）', '聖光裁決', false, 'png', true);
        if ((player._lindviorArmorUntil || 0) > _nowT) add('疾風湧動', (player._lindviorArmorUntil - _nowT) / 10, '風龍加護：疾風湧動（攻速 +15%、ER +8）', '疾風湧動', false, 'png', true);
        // 🌑✨ v5.8 闇龍／光龍裝備短時觸發增益（皆採原廠 Icon.pak 44×44 PNG）
        if ((player._halpasMajestyUntil || 0) > _nowT) add('闇龍掠影', (player._halpasMajestyUntil - _nowT) / 10, '哈爾巴斯的霸氣：闇龍掠影（攻速 +20%、近／遠必爆、ER +10）', '闇龍掠影', false, 'png', true);
        if ((player._halpasCharmWardUntil || 0) > _nowT) add('深淵闇界', (player._halpasCharmWardUntil - _nowT) / 10, '哈爾巴斯的魅惑：深淵闇界（承受傷害 -15%）', '深淵闇界', false, 'png', true);
        if ((player._aurakiaMagicUntil || 0) > _nowT) add('光龍啟迪', (player._aurakiaMagicUntil - _nowT) / 10, '光龍覺醒魔法臂章：光龍啟迪（魔法傷害 +10%）', '光龍啟迪', false, 'png', true);
        if ((player._aurakiaSwiftUntil || 0) > _nowT) add('光龍星疾', (player._aurakiaSwiftUntil - _nowT) / 10, '光龍覺醒迅捷臂章：光龍星疾（攻速 +12%）', '光龍星疾', false, 'png', true);
        if ((player._aurakiaGuardWardUntil || 0) > _nowT) add('光龍聖盾', (player._aurakiaGuardWardUntil - _nowT) / 10, '光龍覺醒防禦臂章：光龍聖盾（承受傷害 -10%）', '光龍聖盾', false, 'png', true);
        // ⚔️🔮 v5.8 天堂R職業魔法短時觸發增益／護盾（皆採原廠 Icon.pak PNG）
        if ((player._lrFuryUntil || 0) > _nowT) add('狂襲戰意', (player._lrFuryUntil - _nowT) / 10, '狂襲戰意（近距離傷害 +6、近距離命中 +5）', '狂襲戰意', false, 'png', false);
        if ((player._lrGloryShieldUntil || 0) > _nowT) add('不屈護盾', (player._lrGloryShieldUntil - _nowT) / 10, '強迫暈眩：不屈護盾（承受傷害 -25%、每秒回復 3% HP）', '不屈護盾', false, 'png', false);
        if ((player._lrManaShieldUntil || 0) > _nowT) {
            let _msArm = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_elf_mana_shield_armor');
            add('魔力護盾', (player._lrManaShieldUntil - _nowT) / 10, _msArm ? '魔力護盾：盔甲（承受傷害 -22%）' : '魔力護盾（承受傷害 -15%）', '魔力護盾', false, 'png', false);
        }
        if ((player._lrEtherealUntil || 0) > _nowT) {
            let _ethM = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_mage_ethereal_master');
            add('空靈法盾', (player._lrEtherealUntil - _nowT) / 10, _ethM ? '空靈大師：空靈法盾（魔攻 +10、承受傷害 -18%）' : '空靈之圈：空靈法盾（魔攻 +6、承受傷害 -12%）', '空靈法盾', false, 'png', false);
        }
        if ((player._lrBanishUntil || 0) > _nowT) add('暗影放逐', (player._lrBanishUntil - _nowT) / 10, '放逐：暗影放逐（承受傷害 -45%、ER +40）', '暗影放逐', false, 'png', false);
    }
    // 🔧 v2.7.5 合併 2683「狀態圖示狂閃修正」：renderStatusEffects 每 tick(0.1秒) 呼叫本函式；原本每次都重建整排 innerHTML→所有 <img> 反覆重新解碼/重繪而狂閃。
    //   改「簽章式重建」：sig 只含 狀態種類/順序，不含秒數→種類/順序不變時不重建 DOM，僅更新 title(圖片保持不動、不閃)。
    // 🔧 v2.7.9 用戶要求：移除圖示上的動態倒數文字(.status-icon-time 不再產生)——剩餘秒數只留 hover title 提示；sig 隨之不需 T/P 位。
    let sig=rows.map(x=>x.name+'|'+x.label+(x.debuff?'|D':'')).join('||');
    if(bar.dataset.statusSig!==sig){
        bar.dataset.statusSig=sig;
        bar.innerHTML=rows.map((x,i)=>{let title=x.label+(x.ticks>0?'｜剩餘 '+x.sec+' 秒':'');let cls='status-icon'+(x.ally?' status-icon--ally':'')+(x.dragon?' status-icon--dragon':'')+(x.debuff?' status-icon--debuff':'');return `<div class="${cls}" data-status-index="${i}" title="${title}"><img src="assets/state-icons/${encodeURIComponent(x.icon||x.name)}.${x.ext||'jpg'}" alt="${x.label}"></div>`;}).join('');
    } else {
        rows.forEach((x,i)=>{let icon=bar.querySelector(`[data-status-index="${i}"]`);if(!icon)return;icon.title=x.label+(x.ticks>0?'｜剩餘 '+x.sec+' 秒':'');});
    }
}

// 統一渲染「狀態」欄：魔法/藥水增益(buff) + 受到的減益(debuff)
function renderStatusEffects() {
    if(state.ff) return; // 補跑期間不刷新畫面
    let el = document.getElementById('dt-buffs');
    if(!el) return;
    renderStatusIconBar();

    // ===== 增益 BUFF =====
    // 🔧 v2.7.2 用戶要求「有圖示的狀態不用再於此文字欄重複」：戰鬥右上狀態圖示列(renderStatusIconBar)已顯示的增益，這裡略過文字。
    //   但圖示列在 #battle-view 內→安全區(村莊)戰鬥區帶 .hidden 時圖示不可見，此時仍以文字顯示，避免完全看不到增益。
    //   _skipIconized=true(戰鬥中·圖示可見)：藥水(加速/勇/藍/慎/精靈餅乾)、變身、及 STATUS_ICON_SKILLS 內的技能 皆略過文字（改看圖示）。
    let _bv = document.getElementById('battle-view');
    let _skipIconized = !!(_bv && !_bv.classList.contains('hidden'));
    let buffs = [];
    if((player.buffs.haste>0 || player._equipHaste) && !_skipIconized) buffs.push(`<span class="text-emerald-400 font-bold">加速</span>`);
    if(player.buffs.brave>0 && !_skipIconized) buffs.push(`<span class="text-fuchsia-400 font-bold">勇水</span>`);
    if(player.buffs.blue>0 && !_skipIconized) buffs.push(`<span class="text-blue-400 font-bold">藍水</span>`);
    if(player.buffs.cautious>0 && !_skipIconized) buffs.push(`<span class="text-violet-400 font-bold">慎水</span>`);
    if(player.buffs.elfcookie>0 && !_skipIconized) buffs.push(`<span class="text-yellow-300 font-bold">精靈餅乾</span>`);
    if(player.buffs.dragonward_earth>0) buffs.push(`<span class="text-amber-300 font-bold">地龍守護(${Math.ceil(player.buffs.dragonward_earth/60)}m)</span>`);
    if(player.buffs.dragonward_water>0) buffs.push(`<span class="text-sky-300 font-bold">水龍守護(${Math.ceil(player.buffs.dragonward_water/60)}m)</span>`);
    if(player.buffs.dragonward_wind>0)  buffs.push(`<span class="text-emerald-300 font-bold">風龍守護(${Math.ceil(player.buffs.dragonward_wind/60)}m)</span>`);
    if(player.buffs.dragonward_fire>0)  buffs.push(`<span class="text-rose-300 font-bold">火龍守護(${Math.ceil(player.buffs.dragonward_fire/60)}m)</span>`);
    if (player.d && (player.d.loadTier || 0) >= 2) {
        let _lwPct = player.d.weightPct || 0;
        let _lwPen = player.d.loadTier >= 3 ? '-20%' : '-10%';
        buffs.push(`<span class="text-rose-300 font-bold" title="負重過重：攻擊速度 ${_lwPen}（可正常施法與恢復）">⚠️負重 ${_lwPct}%(攻速${_lwPen})</span>`);
    }
    // 變身顯示：套裝變身(_setPoly，僅穿著時生效)優先於藥水變身，與 recomputeStats 的數值優先序一致 → 穿上惡魔/死亡騎士/克特套裝會立即取代卷軸變身的名稱顯示
    { let _polyDisp = player._setPoly || ((player.buffs.poly>0 && player.poly) ? player.poly : null);
      if(_polyDisp && !_skipIconized) {
          let _pwWarn = (!player._setPoly && player._polyWeaponBlocked) ? ' <span class="text-amber-300 text-[11px]">(⚠️武器不符・加成未生效)</span>' : '';
          buffs.push(`<span class="${_polyDisp.c} font-bold">變身:${_polyDisp.n}</span>${_pwWarn}`);
      } }

    // 🤝 協力傭兵已改由「協力傭兵隊伍」面板(#squad-panel)顯示 HP/MP/EXP/狀態，移除此處「狀態」欄的重複「協力：XX」條目
    // 🐾 v3.2.17 誘捕狀態（新夥伴系統·7 種）；舊「夥伴：項圈」與 taming 顯示已隨項圈系統移除
    if(typeof PET_LURES!=='undefined')Object.keys(PET_LURES).forEach(k=>{if((player.buffs[k]||0)>0)buffs.push(`<span class="text-pink-300 font-bold">${PET_LURES[k].n}</span>`);});

    // 🔮 席琳套裝：達 2 件以上（觸發套裝能力）的組別顯示於資訊面板（n/5）
    if (player._sherineSetCnt) {
        for (let _g in player._sherineSetCnt) {
            let _n = Math.min(5, player._sherineSetCnt[_g]);
            if (_n >= 2) buffs.push(`<span class="c-sherine font-bold">${_g} ${_n}/5</span>`);
        }
    }
    // ⚡ v4.65.8 極速超頻狀態顯示（主手理論攻速突破 0.25s 時即時顯示最終增傷）
    { let _ocDisp = (typeof playerAspdOverclock === 'function') ? playerAspdOverclock(false) : null;
      if (_ocDisp && _ocDisp.active) {
          let _ocPct = ((_ocDisp.dmgMult - 1) * 100).toFixed(1).replace(/\.0$/, '');
          buffs.push(`<span class="text-sky-300 font-bold">⚡極速超頻+${_ocPct}%</span>`);
      } }
    // 🐉 v3.9 魔眼／龍甲增益：村莊時（右上圖示列隱藏）於狀態文字欄補顯
    if (!_skipIconized) {
        let _nt2 = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
        let _ed2 = (player.eq && player.eq.eye) ? DB.items[player.eq.eye.id] : null;
        if (_ed2 && _ed2.eyeAbsolute) buffs.push('<span class="text-fuchsia-300 font-bold">絕對本源</span>');
        else if (_ed2 && _ed2.eyeLife) buffs.push('<span class="text-amber-300 font-bold">生命本源</span>');
        if ((player._eyePetrifyUntil || 0) > _nt2) buffs.push('<span class="text-amber-300 font-bold">地龍魔眼</span>');
        if ((player._eyeWaterUntil || 0) > _nt2) buffs.push('<span class="text-sky-300 font-bold">水龍魔眼</span>');
        if ((player._eyeWindUntil || 0) > _nt2) buffs.push('<span class="text-emerald-300 font-bold">風龍魔眼</span>');
        if ((player._eyeFireUntil || 0) > _nt2) buffs.push('<span class="text-rose-300 font-bold">火龍魔眼</span>');
        if ((player._eyeBirthWardUntil || 0) > _nt2) buffs.push('<span class="text-purple-300 font-bold">誕生庇護</span>');
        if ((player._eyeFigureInsightUntil || 0) > _nt2) buffs.push('<span class="text-rose-300 font-bold">形象洞察</span>');
        if ((player._eyeBlackWardUntil || 0) > _nt2) buffs.push('<span class="text-violet-300 font-bold">闇龍庇護</span>');
        if ((player._eyeLightJudgmentUntil || 0) > _nt2) buffs.push('<span class="text-yellow-200 font-bold">聖光裁決</span>');
        if ((player._lindviorArmorUntil || 0) > _nt2) buffs.push('<span class="text-emerald-300 font-bold">疾風湧動</span>');
        if ((player._halpasMajestyUntil || 0) > _nt2) buffs.push('<span class="text-fuchsia-300 font-bold">闇龍掠影</span>');
        if ((player._halpasCharmWardUntil || 0) > _nt2) buffs.push('<span class="text-purple-300 font-bold">深淵闇界</span>');
        if ((player._aurakiaMagicUntil || 0) > _nt2) buffs.push('<span class="text-sky-200 font-bold">光龍啟迪</span>');
        if ((player._aurakiaSwiftUntil || 0) > _nt2) buffs.push('<span class="text-teal-200 font-bold">光龍星疾</span>');
        if ((player._aurakiaGuardWardUntil || 0) > _nt2) buffs.push('<span class="text-indigo-200 font-bold">光龍聖盾</span>');
        if ((player._lrFuryUntil || 0) > _nt2) buffs.push('<span class="text-rose-300 font-bold">狂襲戰意</span>');
        if ((player._lrGloryShieldUntil || 0) > _nt2) buffs.push('<span class="text-amber-300 font-bold">不屈護盾</span>');
        if ((player._lrManaShieldUntil || 0) > _nt2) buffs.push('<span class="text-sky-300 font-bold">魔力護盾</span>');
        if ((player._lrEtherealUntil || 0) > _nt2) buffs.push('<span class="text-violet-300 font-bold">空靈法盾</span>');
    }

    // 魔法技能增益：凡是 player.buffs 中對應到 DB.skills 的鍵且 >0，皆顯示（僅中文名稱，依類別上色）
    for(let k in player.buffs) {
        if(player.buffs[k] > 0 && DB.skills[k]) {
            // 迷魅術：狀態欄改顯示「迷魅：怪物名稱」，並以實際被迷魅的僕人(player.summon)為準；
            //   僕人不存在（死亡解除 / 被新召喚取代 / 已消失）時就不顯示，避免殘留。
            // 迷魅術 / 各召喚術：狀態欄改顯示召喚物名稱（多段或多隻時附上數量）；
            //   召喚物不存在（死亡解除 / 被新召喚取代 / 已消失）時就不顯示，避免殘留。
            if(k === 'sk_charm' || DB.skills[k].summon) {
                // 🧙 v3.2.42 稽核修：v2 召喚（召喚術/造屍術/屬性精靈）狀態列顯示——讀 summonsV2 實體（原讀 player.summon 在 v2 恆 null→四個召喚技倒數永不顯示）
                if(k !== 'sk_charm' && player._summonV2Sk === k) {
                    continue;   // 🔮 v3.2.60 召喚物已於戰場顯示（浮動血量框／隊伍列）→狀態欄不再重複顯示「召喚物名＋數量」
                }
                let _creature = (k === 'sk_charm') ? player.charmed : player.summon;
                if(_creature && _creature.skId === k) {
                    let cnt = (k === 'sk_charm') ? 0
                        : (typeof summonAttackCount === 'function') ? summonAttackCount(_creature, player) : 1;
                    let suffix = cnt > 1 ? ` ${cnt}` : '';
                    buffs.push(`<span class="${getBuffColor(k, DB.skills[k])} font-bold">${_creature.n}${suffix}</span>`);
                }
                continue;
            }
            if(_skipIconized && STATUS_ICON_SKILLS[k]) continue;   // 🔧 v2.7.2 有圖示的技能增益→戰鬥中略過文字(改看右上狀態圖示)；無圖示技能/村莊仍顯示
            buffs.push(`<span class="${getBuffColor(k, DB.skills[k])} font-bold">${DB.skills[k].n}</span>`);
        }
    }

    // ===== 減益 DEBUFF（玩家受到的異常狀態）=====
    // 為不同減益設定專屬對應顏色
    const DEBUFF_COLORS = {
        stun: 'text-yellow-500',     // 暈眩 (金黃)
        freeze: 'text-cyan-400',     // 冰凍 (青藍)
        stone: 'text-stone-400',     // 石化 (石頭灰)
        paralyze: 'text-indigo-400', // 麻痺 (靛藍)
        silence: 'text-slate-400',   // 沉默 (鐵灰)
        magicseal: 'text-fuchsia-500',// 魔法封印 (紫紅)
        poison: 'text-green-500',    // 中毒 (毒綠)
        burn: 'text-red-500',        // 灼燒 (火紅)
        scald: 'text-orange-500',    // 燙傷 (橘紅)
        bleed: 'text-rose-500',      // 出血 (鮮紅)
        sleep: 'text-indigo-300',    // 沉睡 (淺靛)
        slowAtk: 'text-amber-300',   // 緩速 (淡琥珀)
        evilAura: 'text-purple-400', // 邪靈之氣 (邪紫)
        weaken: 'text-amber-400',    // 🌅 弱化 (琥珀)
        disease: 'text-lime-400',    // 🌅 疾病 (病綠)
        blind: 'text-purple-300',    // 🌅 目盲 (霧紫)
        potionFrost: 'text-sky-300', // 🌅 藥水霜化 (霜藍)
        foulWater: 'text-cyan-300',  // 🌊 汙濁之水 (濁青·v3.6.20)
        armorBreak: 'text-red-400',  // 🛡️ 破壞盔甲 (警戒紅)
        bind: 'text-violet-300'      // 🕸️ 束縛 (淡紫)
    };

    let debuffs = [];
    for(let k in PLAYER_DEBUFF_NAME) {
        if(player.statuses[k] > 0) {
            // 🚨 v3.9.5 負面狀態為重要戰鬥警示：不再依 _skipIconized 略過，戰鬥中同時顯示於右上紅框圖示列與此「異常」文字欄（附剩餘秒數）
            let c = DEBUFF_COLORS[k] || 'text-red-400';
            let sec = Math.max(1, Math.ceil(player.statuses[k] / 10));
            debuffs.push(`<span class="${c} font-bold">${PLAYER_DEBUFF_NAME[k]}(${sec}秒)</span>`);
        }
    }

    let html = `狀態: ${buffs.length ? buffs.join(" / ") : "正常"}`;
    if(debuffs.length) html += `<div class="mt-2 font-bold border-t border-slate-700 pt-1 text-red-300">異常: ${debuffs.join(" / ")}</div>`;
    if(el.innerHTML !== html) el.innerHTML = html;
}

function _updateUIImpl() {
    if (state.ff || (typeof isAfkDimmed === 'function' && isAfkDimmed())) return; // 補跑／黑屏省電期間不刷新畫面
    updatePrideFloorIndicator();   // 🗼 攀登中右上角顯示目前樓層（背景補跑後回到前景時同步）
    try { if (typeof updateMercRoleHint === 'function') updateMercRoleHint(); } catch (e) {}   // 🧑‍🤝‍🧑 v3.7.84 「目前擔任隊員中」提示（受僱/解散由其他分頁造成→靠這裡每輪自動同步）
    try { renderPandoraBanner(); } catch (e) {}   // 🔧 潘朵拉黑市稀有商品公告橫幅
    try { if (typeof updatePvpButtonTone === 'function') updatePvpButtonTone(); } catch (e) {}
    try { renderSyslogPandora(); } catch (e) {}   // 🔧 系統日誌標題列右側：黑市拍賣中商品
    document.getElementById('st-lv').innerText = player.lv;
    { let _bv = document.getElementById('battle-view'), _do = document.getElementById('battle-death-overlay'), _isDead = !!(player && player.dead);
      if (_bv && _bv.classList.contains('is-dead') !== _isDead) _bv.classList.toggle('is-dead', _isDead);
      if (_do && _do.classList.contains('hidden') === _isDead) _do.classList.toggle('hidden', !_isDead); }
    { let _inTown = mapState.current.startsWith('town_');   // 🔧 村莊→藍色「出發」一鍵回上一張戰鬥地圖；戰鬥地圖→綠色回村/回城
      let _txt = _inTown ? '出發' : (siegeVictoryActive() ? '回城' : '回村');
      let _fn  = _inTown ? departToLastBattle : returnToTown;
      let _riftLock = (state.riftRun && mapState.current === 'rift_battle');   // 🌀 裂痕內：回村/出發 → 紫色「撤離」（主動結算，照樣記時間＋發獎勵；不可一般回村/傳送）
      if (_riftLock) { _txt = '撤離'; _fn = riftEvacuate; }
      let rb = document.getElementById('btn-return-town');
      if (rb) { rb.style.display = ''; rb.textContent = _txt; rb.onclick = _fn; rb.style.background = _riftLock ? '#7c3aed' : (_inTown ? '#1d4ed8' : ''); rb.style.borderColor = _riftLock ? '#c4b5fd' : (_inTown ? '#93c5fd' : ''); }
      // 🌀 順移按鈕：固定顯示（含村莊/野外/狩獵/隱藏區域），不隨敵人或每幀重繪閃爍；僅在「傳送會破壞玩法」的鎖定模式隱藏（裂痕/傲慢之塔封鎖樓/遺忘之島/軍王之室）。
      // ⚠️ 用「狀態改變才寫 DOM」的守衛：避免每個 tick 重複 toggle class / 設 display 造成按鈕閃爍。
      { let tpb = document.getElementById('btn-teleport'); if (tpb) { let _hideTp = !!(KING_ROOMS[mapState.current] || (typeof prideTeleportBlocked === 'function' && prideTeleportBlocked()) || state.oblivion || state.antharas); if (tpb.classList.contains('hidden') !== _hideTp) { tpb.classList.toggle('hidden', _hideTp); tpb.style.display = _hideTp ? 'none' : ''; } } } }   // ⚠️ _hideTp 必須 !! 強轉布林：否則 (undefined||false||undefined)===undefined → 守衛 (boolean!==undefined) 恆真 → toggle('hidden', undefined) 變成「無參數 bare toggle」每幀翻轉 → 按鈕閃爍
    if (typeof utSyncBattleHud === 'function') utSyncBattleHud();   // 🔥 v4.1 地下神殿詛咒／魔神之眼狀態條同步
    // 👑 v3.6.05 城主稱號；😤 v3.6.31 只有王族顯示「<持有城堡>主」（肯特城主…）·非王族只顯示「<持有城堡>」（肯特城…·用戶拍板·血盟福利不變）。
    //    v3.6.34 徽章王冠改與戰鬥 sprite 同一顆動態 castle-crown.gif（#victory-badge-crown）·僅王族顯示（非王族純文字）。
    //    ⚠️ 每 tick 都會跑到這裡 → 比對後才寫 DOM（比照上方按鈕的「狀態改變才寫」守衛），避免每幀重設 textContent/display。
    { let vb = document.getElementById('victory-badge'); if (vb) { let _va = siegeVictoryActive(); vb.style.display = _va ? 'inline-flex' : 'none';
        if (_va) {
            let _ownedList = (typeof castleOwnedCities === 'function') ? castleOwnedCities() : [];
            let _totalCastles = (typeof SIEGE_CITY !== 'undefined') ? Object.keys(SIEGE_CITY).length : 7;
            let _homeName = victoryCityCfg().castleName;
            let _lordTitle = _ownedList.length >= _totalCastles
                ? (player.cls === 'royal' ? '七城霸主' : '七城聯盟')
                : (_homeName + (player.cls === 'royal' ? '主' : '') + (_ownedList.length > 1 ? ` (${_ownedList.length}/${_totalCastles})` : ''));
            let _lt = document.getElementById('victory-badge-text');
            if (_lt && _lt.textContent !== _lordTitle) _lt.textContent = _lordTitle;
            let _vc = document.getElementById('victory-badge-crown'), _vd = (player.cls === 'royal') ? '' : 'none';
            if (_vc && _vc.style.display !== _vd) _vc.style.display = _vd;
            let _allNames = _ownedList.length
                ? _ownedList.map(k => (SIEGE_CITY[k] && SIEGE_CITY[k].castleName) || k).join('、')
                : _homeName;
            let _tip = `${_lordTitle}：血盟持有【${_allNames}】（主城：${_homeName}），全商店 8 折、全佔領城池開放`;
            if (vb.title !== _tip) vb.title = _tip;
        } } }   // 血盟城堡淡金黃標記（七城統一制：同模式永久共用，切換主城／奪城即時更新）
    { let cb = document.getElementById('classic-badge'); if (cb) cb.style.display = player.classicMode ? 'inline' : 'none'; }   // 🎮 經典模式標記（🏛️v3.0.83 傳統徽章已移除）
    applyAreaBackground();   // 區域背景：地監/攻城→戰鬥區、城堡→村莊畫面
    
    // 處理顯示文字：只顯示 騎士、法師、妖精、黑暗妖精
    let clsDisplayName = '';
    if (player.cls === 'knight') clsDisplayName = '騎士';
    else if (player.cls === 'mage') clsDisplayName = '法師';
    else if (player.cls === 'elf') clsDisplayName = '妖精';
    else if (player.cls === 'dark') clsDisplayName = '黑暗妖精';   // 🔧 黑暗妖精職業名
    else if (player.cls === 'illusion') clsDisplayName = '幻術士';   // 🔧 幻術士職業名
    else if (player.cls === 'dragon') clsDisplayName = '龍騎士';   // 🐉 龍騎士職業名
    else if (player.cls === 'warrior') clsDisplayName = '戰士';   // ⚔️ 戰士職業名
    else if (player.cls === 'fencer') clsDisplayName = '劍士';   // ⚔️ 劍士職業名
    else if (player.cls === 'royal') clsDisplayName = '王族';   // 👑 王族職業名
    if(document.getElementById('st-classname')) document.getElementById('st-classname').innerText = clsDisplayName;   // 🏅 精通徽記已移除，僅顯示職業名
    let _nameEl = document.getElementById('st-class');
    if(_nameEl) {
        if(!window._editingName) _nameEl.innerText = (player.name || '');   // 未取名則不顯示任何文字（仍可點擊命名）
        if (typeof pvpAlignmentColor === 'function') {
            _nameEl.style.color = pvpAlignmentColor(player.alignmentValue);
            _nameEl.style.textShadow = '0 0 6px rgba(0,0,0,.75)';
        }
    }

    // 處理背景圖片：全部職業／性別頭像統一使用 assets/character 對應的 PNG。
    let bgImageName = player.avatar || clsDisplayName;
    document.getElementById('status-panel').style.backgroundImage = `url('assets/character/${bgImageName}.png')`;
    document.getElementById('status-panel').classList.add('bg-top'); // 確保圖片從頂部對齊

    document.getElementById('st-ac').innerText = player.d.ac;
    document.getElementById('st-mr').innerText = player.d.mr;
    document.getElementById('st-gold').innerText = player.gold.toLocaleString();
    
    document.getElementById('txt-hp').innerText = `${Math.floor(player.hp)}/${Math.floor(player.mhp)}`;
    document.getElementById('bar-hp').style.width = `${Math.max(0, (player.hp/player.mhp)*100)}%`;
    document.getElementById('txt-mp').innerText = `${Math.floor(player.mp)}/${Math.floor(player.mmp)}`;
    document.getElementById('bar-mp').style.width = `${Math.max(0, (player.mp/player.mmp)*100)}%`;
    // 📱 手機置頂常駐 HP/MP 細條：同步主血條數值（桌機隱藏，更新無副作用）
    { let _mh = document.getElementById('mv-hp-fill'); if (_mh) {
        _mh.style.width = `${Math.max(0, (player.hp/player.mhp)*100)}%`;
        document.getElementById('mv-hp-txt').innerText = `${Math.floor(player.hp)}/${Math.floor(player.mhp)}`;
        document.getElementById('mv-mp-fill').style.width = `${Math.max(0, (player.mp/player.mmp)*100)}%`;
        document.getElementById('mv-mp-txt').innerText = `${Math.floor(player.mp)}/${Math.floor(player.mmp)}`;
    } }
    // 🏰 v3.7.96 城堡護衛 v2：改為隊伍面板實體 HP 卡（renderGuardTeamHTML·js/31）；舊「主狀態欄承擔傷害護衛條」已移除。
    let nxtE = getExpReq(player.lv);
    let pct = player.lv >= 100 ? 100 : (nxtE > 0 && isFinite(nxtE) ? (player.exp / nxtE) * 100 : 0);
    document.getElementById('txt-exp').innerText = `${pct.toFixed(2)}%`;
    document.getElementById('bar-exp').style.width = `${Math.min(100, pct)}%`;
    try { if (typeof renderSquadPanel === 'function') renderSquadPanel(); } catch (e) {}   // 🤝 協力傭兵隊伍面板：每幀同步血/魔/經驗條（名單變動才重建結構）

    if (_respec) {   // 🕯️ 回憶蠟燭配點重置中：六大屬性顯示「Lv1 基礎 + 草稿配點」（確認後才真正套用）
        let _b = createBase[player.cls];
        ['str','dex','con','int','wis','cha'].forEach(s => { let el = document.getElementById('dt-'+s); if (el) el.innerText = _b[s] + _respec.draft[s]; });
    } else {
        document.getElementById('dt-str').innerText = player.d.str;
        document.getElementById('dt-dex').innerText = player.d.dex;
        document.getElementById('dt-con').innerText = player.d.con;
        document.getElementById('dt-int').innerText = player.d.int;
        document.getElementById('dt-wis').innerText = player.d.wis;
        if(document.getElementById('dt-cha')) document.getElementById('dt-cha').innerText = player.d.cha;
    }
    
    const sign = v => (v >= 0 ? '+' : '') + v;
    // 額外傷害/命中：折入近距離與遠距離的顯示（兩者都 +）
    let _ed = player.d.extraDmg || 0, _eh = player.d.extraHit || 0;
    // 近距離
    document.getElementById('dt-mdmg').innerText = sign(player.d.meleeDmg + _ed);
    document.getElementById('dt-mhit').innerText = sign(player.d.meleeHit + _eh);
    document.getElementById('dt-mcrit-p').innerText = `${player.d.meleeCrit}%`;
    { let _el = document.getElementById('dt-mcritdmg'); if (_el) _el.innerText = `${player.d.meleeCritDmg || 0}%`; }
    // 遠距離
    document.getElementById('dt-rdmg').innerText = sign(player.d.rangedDmg + _ed);
    document.getElementById('dt-rhit').innerText = sign(player.d.rangedHit + _eh);
    document.getElementById('dt-rcrit').innerText = `${player.d.rangedCrit}%`;
    { let _el = document.getElementById('dt-rcritdmg'); if (_el) _el.innerText = `${player.d.rangedCritDmg || 0}%`; }
    // 額外（已折入近/遠距離，列固定隱藏）
    document.getElementById('dt-edmg').innerText = sign(_ed);
    document.getElementById('dt-ehit').innerText = sign(_eh);
    // 依目前武器類型切換顯示：弓(遠距離武器)→隱藏近距離列；否則→隱藏遠距離列。箭矢在 arrow 欄，不影響判定。
    let _wpnRanged = !!(player.eq.wpn && DB.items[player.eq.wpn.id] && DB.items[player.eq.wpn.id].ranged === true);
    document.querySelectorAll('[data-grp="melee"]').forEach(e => e.classList.toggle('row-hidden', _wpnRanged));
    document.querySelectorAll('[data-grp="ranged"]').forEach(e => e.classList.toggle('row-hidden', !_wpnRanged));
    document.querySelectorAll('[data-grp="extra"]').forEach(e => e.classList.add('row-hidden'));
    // 魔法
    document.getElementById('dt-mgdmg').innerText = sign(player.d.magicDmg);
    document.getElementById('dt-sp').innerText = sign(player.d.extraMp);
    document.getElementById('dt-mhit-mag').innerText = sign(player.d.magicHit);
    document.getElementById('dt-mcrit').innerText = `${player.d.magicCrit}%`;
    { let _el = document.getElementById('dt-mgcritdmg'); if (_el) _el.innerText = `${player.d.magicCritDmg || 0}%`; }
    document.getElementById('dt-mpreduce').innerText = `${player.d.mpReduce}%`;
	if(document.getElementById('dt-mpr')) document.getElementById('dt-mpr').innerText = formatBonus(player.d.mpR);
	if(document.getElementById('dt-hpr')) document.getElementById('dt-hpr').innerText = formatBonus(player.d.hpR || 0);
    document.getElementById('dt-er').innerText = `${effResistPct(player.d.er)}%`;   // 🔧 顯示有效迴避率（>50 每+5才+1%）
    document.getElementById('dt-dr').innerText = player.d.dr;
    { let _capSec = (typeof ASPD_OVERCLOCK_CFG !== 'undefined' && ASPD_OVERCLOCK_CFG.floorSec > 0) ? ASPD_OVERCLOCK_CFG.floorSec : 0.25;
      let _attackSec = (typeof playerAttackIntervalTicks === 'function')
            ? playerAttackIntervalTicks(false) / 10
            : Math.max(_capSec, Number(player.d.aspd) || _capSec);
      let _spdEl = document.getElementById('dt-spd');
      if (_spdEl) {
          let _ocUi = (typeof playerAspdOverclock === 'function') ? playerAspdOverclock(false) : (player.d && player.d.aspdOverclock);
          let _row = _spdEl.parentElement;
          let _lbl = (_row && typeof _row.querySelector === 'function') ? _row.querySelector('span') : null;
          _spdEl.innerText = `${_attackSec.toFixed(2)}s`;
          if (_ocUi && _ocUi.active) {
              let _pctMain = ((_ocUi.dmgMult - 1) * 100).toFixed(1).replace(/\.0$/, '');
              _spdEl.style.color = '#38bdf8';
              if (_lbl) { _lbl.textContent = `攻速⚡+${Math.round((_ocUi.dmgMult - 1) * 100)}%`; _lbl.style.color = '#7dd3fc'; }
              let _tipLines = [
                  `⚡ 極速超頻啟動（理論間隔 ${_ocUi.rawAspd.toFixed(3)}s／實際上限 ${_capSec.toFixed(2)}s・${Math.round(60 / _capSec)} 次/分）`,
                  `・普攻最終傷害：+${_pctMain}%（×${_ocUi.dmgMult.toFixed(2)}，理論上限 +70%）`
              ];
              let _ocOffUi = (typeof playerAspdOverclock === 'function') ? playerAspdOverclock(true) : (player.d && player.d.aspdOffOverclock);
              if (_ocOffUi && _ocOffUi.active) {
                  let _pctOff = ((_ocOffUi.dmgMult - 1) * 100).toFixed(1).replace(/\.0$/, '');
                  _tipLines.push(`・副手雙斧超頻：理論 ${_ocOffUi.rawAspd.toFixed(3)}s → 副手最終傷 +${_pctOff}%（×${_ocOffUi.dmgMult.toFixed(2)}）`);
              }
              _tipLines.push(`・法術微幅超頻：主動魔傷 +${((_ocUi.magicDmgMult - 1) * 100).toFixed(1)}%（上限 +12%）、一般攻擊施法冷卻 -${((1 - _ocUi.castCdMult) * 100).toFixed(1)}%（上限 -8%）`);
              let _tip = _tipLines.join('\n');
              _spdEl.title = _tip;
              if (_row) _row.title = _tip;
          } else {
              _spdEl.style.color = '';
              if (_lbl) { _lbl.textContent = '攻擊速度'; _lbl.style.color = ''; }
              let _baseTip = `一般攻擊間隔 ${_attackSec.toFixed(2)} 秒（約 ${Math.round(60 / Math.max(_capSec, _attackSec))} 次/分）；理論間隔低於 ${_capSec.toFixed(2)} 秒時將自動啟動【⚡極速超頻】，溢出攻速轉為普攻最終增傷`;
              _spdEl.title = _baseTip;
              if (_row) _row.title = _baseTip;
          }
      } }
    { let _potionPct = (typeof getConPotionPct === 'function' ? getConPotionPct(player.d.con || 0) : 0);
      try { _potionPct += (typeof dollFieldVal === 'function' ? dollFieldVal('potionBonus') : 0) + (typeof playerEquipPotionBonusPct === 'function' ? playerEquipPotionBonusPct() : 0) + (player._miscPotionBonus || 0) + (typeof lrPotionBonusPct === 'function' ? lrPotionBonusPct(player) : 0); } catch (e) {}
      let _el = document.getElementById('dt-potion'); if (_el) _el.innerText = `${_potionPct}%`;
      _el = document.getElementById('dt-movespeed'); if (_el) _el.innerText = `${typeof playerEffectiveMoveSpeedPct === 'function' ? playerEffectiveMoveSpeedPct() : 100 + (player.d.moveSpeedPct || 0)}%`;
      _el = document.getElementById('dt-mpkill'); if (_el) { let _mpIv = (typeof wisMpRegenIntervalTicks === 'function' ? wisMpRegenIntervalTicks(player.d.wis || 0) : 160); _el.innerText = `${_mpIv / 10}秒`; }
      _el = document.getElementById('dt-mr'); if (_el) _el.innerText = player.d.mr || 0;
      _el = document.getElementById('dt-resnone'); if (_el) _el.innerText = Math.round(player.d.resNone || 0); }
    if(document.getElementById('dt-resfire')) {
        document.getElementById('dt-resfire').innerText  = Math.round(player.d.resFire  || 0);
        document.getElementById('dt-reswater').innerText = Math.round(player.d.resWater || 0);
        document.getElementById('dt-reswind').innerText  = Math.round(player.d.resWind  || 0);
        document.getElementById('dt-researth').innerText = Math.round(player.d.resEarth || 0);
    }
    
    renderStatusEffects();
    
    {   // 🕯️ 配點工具列：回憶蠟燭重置中(可 +/- 並確認/取消) 或 有未分配升級點數(僅 +) 時顯示
        let _respecOn = !!_respec;
        let _editing = _respecOn || (player.bonus || 0) > 0;
        let _ptsLeft = _respecOn ? respecPtsLeft() : (player.bonus || 0);
        document.querySelectorAll('.alloc-plus').forEach(el => el.classList.toggle('hidden', !_editing));
        document.querySelectorAll('.alloc-minus').forEach(el => el.classList.toggle('hidden', !_respecOn));   // 只有蠟燭重置可退點
        let _tabStats = document.getElementById('tab-stats'); if (_tabStats) _tabStats.classList.toggle('is-respec', _respecOn);
        let _bar = document.getElementById('alloc-edit-bar');
        if (_bar) {
            _bar.classList.toggle('hidden', !_respecOn);   // 配點框只在使用回憶蠟燭時顯示；一般升級點僅顯示屬性旁的＋按鈕
            let _lbl = document.getElementById('alloc-bar-label'); if (_lbl) { _lbl.textContent = _ptsLeft; _lbl.title = `剩餘配點：${_ptsLeft}`; }
            let _hint = document.getElementById('alloc-bar-hint'); if (_hint) _hint.classList.toggle('hidden', !_respecOn);
            let _cf = document.getElementById('alloc-confirm-btn'); if (_cf) _cf.classList.toggle('hidden', !_respecOn);
            let _cc = document.getElementById('alloc-cancel-btn'); if (_cc) _cc.classList.toggle('hidden', !_respecOn);
        }
    }
    updateSummonLock();   // 同步召喚類技能互斥鎖定（含迷魅生效時鎖定召喚增益）
    renderPassiveCombatSummary();   // ✨ v4.12 能力視窗下方顯示被動／戰術常駐加成（承傷減免、異常抗性、穿透、條件武器被動狀態）
    if (typeof renderStatPointBreakdown === 'function') renderStatPointBreakdown();   // 📊 v4.43 A11：能力點數來源分解（始／升／藥／總）
    if (typeof renderRelicStoneSummary === 'function') renderRelicStoneSummary();   // 💎 已裝備遺物石加成總覽
    if (typeof storyRenderTracker === 'function') storyRenderTracker(false);   // 📜 v4.15 主線進度追蹤條同步
    if (typeof window !== 'undefined' && typeof window._onMobilePostUpdateUI === 'function') {
        try { window._onMobilePostUpdateUI(); } catch (e) {}
    }
}

let _statBreakdownSig = '';
function renderStatPointBreakdown() {
    let box = document.getElementById('stats-point-breakdown');
    if (!box || !player || !player.cls) return;
    let base = player.base || {}, alloc = player.alloc || {}, pn = player.panacea || {}, d = player.d || {};
    let bs = d._buffStat || {};
    let keys = [
        ['str', '力量 STR'],
        ['dex', '敏捷 DEX'],
        ['con', '體質 CON'],
        ['int', '智力 INT'],
        ['wis', '精神 WIS'],
        ['cha', '魅力 CHA']
    ];
    let sig = keys.map(([k]) => `${base[k]||0},${alloc[k]||0},${pn[k]||0},${bs[k]||0},${d[k]||0}`).join('|') + '|' + (player.bonus || 0);
    if (sig === _statBreakdownSig) return;
    _statBreakdownSig = sig;

    let panTotal = keys.reduce((s, [k]) => s + (Number(pn[k]) || 0), 0);
    let rows = keys.map(([k, lbl]) => {
        let b = Number(base[k]) || 0;
        let a = Number(alloc[k]) || 0;
        let p = Number(pn[k]) || 0;
        let buf = Number(bs[k]) || 0;
        let nat = b + a + p;
        let tot = Number(d[k]) || nat;
        let eqDiff = tot - nat - buf;
        let eqTxt = eqDiff === 0 ? '<span style="color:#64748b;">+0</span>' : `<span style="color:${eqDiff > 0 ? '#34d399' : '#f87171'};">${eqDiff > 0 ? '+' : ''}${eqDiff}</span>`;
        let bufTxt = buf === 0 ? '<span style="color:#64748b;">+0</span>' : `<span style="color:${buf > 0 ? '#c084fc' : '#f87171'};">${buf > 0 ? '+' : ''}${buf}</span>`;
        return `<tr style="border-top:1px solid rgba(51,65,85,0.55);">
            <td style="padding:3px 4px;font-weight:700;color:#e2e8f0;white-space:nowrap;">${lbl}</td>
            <td style="padding:3px 4px;text-align:right;color:#94a3b8;">${b}</td>
            <td style="padding:3px 4px;text-align:right;color:#7dd3fc;">${a}</td>
            <td style="padding:3px 4px;text-align:right;color:#fcd34d;">${p}</td>
            <td style="padding:3px 4px;text-align:right;font-weight:700;color:#f8fafc;">${nat}</td>
            <td style="padding:3px 4px;text-align:right;">${eqTxt}</td>
            <td style="padding:3px 4px;text-align:right;">${bufTxt}</td>
            <td style="padding:3px 4px;text-align:right;font-weight:800;color:#fde68a;">${tot}</td>
        </tr>`;
    }).join('');
    box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;padding-bottom:4px;border-bottom:1px solid #334155;">
            <span style="font-weight:800;color:#fde68a;font-size:12.5px;">📊 能力點數來源分解</span>
            <span style="font-size:11px;color:#94a3b8;">萬能藥 <b style="color:#fcd34d;">${panTotal}</b>｜未配 <b style="color:#7dd3fc;">${Number(player.bonus) || 0}</b></span>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
            <thead>
                <tr style="color:#94a3b8;font-size:11px;">
                    <th style="text-align:left;padding:2px 4px;">能力</th>
                    <th style="text-align:right;padding:2px 4px;">始</th>
                    <th style="text-align:right;padding:2px 4px;">升</th>
                    <th style="text-align:right;padding:2px 4px;">藥</th>
                    <th style="text-align:right;padding:2px 4px;">基礎</th>
                    <th style="text-align:right;padding:2px 4px;">裝備</th>
                    <th style="text-align:right;padding:2px 4px;">狀態</th>
                    <th style="text-align:right;padding:2px 4px;">總計</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>`;
}

let _relicSummarySig = '';
function renderRelicStoneSummary() {
    let box = document.getElementById('stats-relic-summary');
    if (!box || !player || !player.eq) return;

    // 1. 先用輕量欄位快速組裝簽章，未變動直接 early-return（避免戰鬥中每秒 10 次反覆重算）
    let entries = [];
    let rawSigParts = [];
    for (let sl in player.eq) {
        let host = player.eq[sl];
        if (!host || !Array.isArray(host.relicStones) || !host.relicStones.length) continue;
        let mult = (sl === 'offwpn') ? 0.5 : 1.0;
        for (let st of host.relicStones) {
            if (!st || !st.id) continue;
            entries.push({ slot: sl, host, stone: st, mult });
            rawSigParts.push(`${sl}:${host.id}:${st.id}:${st.relicPowerPct || 0}:${st.relicStar || 0}:${st.relicSubKey || ''}`);
        }
    }
    if (!entries.length) {
        if (_relicSummarySig !== 'empty') {
            _relicSummarySig = 'empty';
            box.style.display = 'none';
            box.innerHTML = '';
        }
        return;
    }

    let rc = player._rsCombat || {};
    let n = rc.nums || {};
    let rwList = Array.isArray(rc.runewordList) ? rc.runewordList : [];
    let raceMap = rc.racePctByGroup || {};
    let eleMap = rc.elePctByEle || {};
    let sig = [
        rawSigParts.join(';'),
        Object.keys(raceMap).sort().map(k => `${k}:${raceMap[k]}`).join(','),
        Object.keys(eleMap).sort().map(k => `${k}:${eleMap[k]}`).join(','),
        n.bonusExpPct || 0, n.bonusGoldPct || 0, n.bonusDropPct || 0,
        n.potionBonus || 0, n.killHealHp || 0, n.killHealMp || 0,
        rc.abnormalResist || 0, rc.vampPct || 0,
        rc.dmgReducePct || 0, rc.magicDmgReducePct || 0,
        rc.hardSkinPenPct || 0, rc.spellIgnoreMrPct || 0, rc.exclFinalDmgPct || 0,
        rwList.map(r => r.id).join(',')
    ].join('|');
    if (sig === _relicSummarySig) return;
    _relicSummarySig = sig;
    box.style.display = 'block';

    // 2. 僅在有變動時計算明細，並與 rsApplyAllSocketedStats 口徑 100% 一致（依效能降冪排序、同名只取最高 %、副手折半）
    let effPctFn = (typeof rsEffectivePowerPct === 'function')
        ? rsEffectivePowerPct
        : (st => Number(st && st.relicPowerPct) || 10);
    entries.sort((a, b) => effPctFn(b.stone) - effPctFn(a.stone));

    let usedIds = new Set();
    let subAgg = {};
    let stoneDetails = [];
    let activeCount = 0;

    for (let item of entries) {
        let st = item.stone;
        let isDup = usedIds.has(st.id);
        let sName = (typeof DB !== 'undefined' && DB.items && DB.items[st.id]) ? (DB.items[st.id].n || st.id) : st.id;
        if (isDup) {
            stoneDetails.push({ name: sName, brief: '', dup: true, offhand: item.mult < 1 });
            continue;
        }
        usedIds.add(st.id);
        activeCount++;

        let brief = '';
        if (typeof rsComputeScaledStone === 'function' && typeof rsFormatStoneBriefEffects === 'function') {
            let sc = rsComputeScaledStone(st, item.mult);
            if (sc) {
                let arr = rsFormatStoneBriefEffects(sc, { html: true });
                if (Array.isArray(arr) && arr.length) brief = arr.join('、');
            }
        }
        if (typeof rsComputeSubAffixBonus === 'function') {
            let sub = rsComputeSubAffixBonus(st, item.mult);
            if (sub && sub.val > 0) {
                let def = (typeof RELIC_T12_SUB_AFFIXES !== 'undefined' && RELIC_T12_SUB_AFFIXES[sub.key]) ? RELIC_T12_SUB_AFFIXES[sub.key] : null;
                if (!subAgg[sub.key]) subAgg[sub.key] = { key: sub.key, label: (def && def.label) || sub.label || sub.key, unit: (def && def.unit) || sub.unit || '', val: 0, cap: (def && def.cap) || 0 };
                subAgg[sub.key].val += sub.val;
            }
        }
        stoneDetails.push({ name: sName, brief, dup: false, offhand: item.mult < 1 });
    }

    let subTags = Object.values(subAgg).map(s => {
        let shown = s.cap > 0 ? Math.min(s.cap, s.val) : s.val;
        let capTxt = (s.cap > 0 && s.val >= s.cap) ? ' <span style="color:#fbbf24;">(滿)</span>' : '';
        return `<span style="display:inline-block;margin:2px 4px 2px 0;padding:1px 6px;border-radius:4px;background:rgba(16,185,129,0.12);border:1px solid rgba(52,211,153,0.35);color:#6ee7b7;font-size:11px;">${s.label} +${shown}${s.unit}${capTxt}</span>`;
    }).join('');

    let raceEleTags = [];
    for (let g in raceMap) {
        if (raceMap[g] > 0) {
            let rLbl = (typeof RELIC_RACE_GROUPS !== 'undefined' && RELIC_RACE_GROUPS[g] && RELIC_RACE_GROUPS[g].label) || g;
            raceEleTags.push(`對${rLbl}傷害 +${raceMap[g]}%`);
        }
    }
    for (let e in eleMap) {
        if (eleMap[e] > 0) {
            let eLbl = (typeof RELIC_ELE_LABELS !== 'undefined' && RELIC_ELE_LABELS[e]) || e;
            raceEleTags.push(`對${eLbl}傷害 +${eleMap[e]}%`);
        }
    }
    let raceEleHtml = raceEleTags.length
        ? `<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px;">${raceEleTags.map(t => `<span style="display:inline-block;padding:1px 6px;border-radius:4px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.35);color:#fde68a;font-size:11px;">${t}</span>`).join('')}</div>`
        : '';

    let combatPairs = [];
    if (n.bonusExpPct > 0) combatPairs.push(`經驗 +${n.bonusExpPct}%`);
    if (n.bonusGoldPct > 0) combatPairs.push(`金幣 +${n.bonusGoldPct}%`);
    if (n.bonusDropPct > 0) combatPairs.push(`掉寶 +${n.bonusDropPct}%`);
    if (n.potionBonus > 0) combatPairs.push(`藥水 +${n.potionBonus}%`);
    if (rc.abnormalResist > 0) combatPairs.push(`異常抗性 +${rc.abnormalResist}%`);
    if (n.killHealHp > 0) combatPairs.push(`擊殺回血 +${n.killHealHp}`);
    if (n.killHealMp > 0) combatPairs.push(`擊殺回魔 +${n.killHealMp}`);
    if (rc.vampPct > 0) combatPairs.push(`吸血 +${rc.vampPct}%`);
    if (rc.dmgReducePct > 0) combatPairs.push(`減傷 +${rc.dmgReducePct}%`);
    if (rc.magicDmgReducePct > 0) combatPairs.push(`魔減 +${rc.magicDmgReducePct}%`);
    if (rc.hardSkinPenPct > 0) combatPairs.push(`無視硬皮 +${rc.hardSkinPenPct}%`);
    if (rc.spellIgnoreMrPct > 0) combatPairs.push(`無視魔抗 +${rc.spellIgnoreMrPct}%`);
    if (rc.exclFinalDmgPct > 0) combatPairs.push(`專屬標籤增傷 +${rc.exclFinalDmgPct}%`);

    let combatHtml = combatPairs.length
        ? `<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 8px;font-size:11px;color:#cbd5e1;">${combatPairs.map(t => `<span>• ${t}</span>`).join('')}</div>`
        : '';
    let rwHtml = rwList.length
        ? `<div style="margin-top:5px;padding-top:4px;border-top:1px solid rgba(51,65,85,0.55);font-size:11px;color:#c4b5fd;">符文之語：${rwList.map(r => `<b>【${r.name}】</b>`).join(' ')}</div>`
        : '';
    let detailHtml = stoneDetails.length
        ? `<div style="margin-top:5px;padding-top:4px;border-top:1px solid rgba(51,65,85,0.55);font-size:11px;color:#cbd5e1;display:flex;flex-direction:column;gap:2px;">${stoneDetails.map(d => {
            if (d.dup) return `<div style="color:#64748b;"><span style="text-decoration:line-through;">${d.name}</span> <span style="color:#f87171;">（同名重複未生效）</span></div>`;
            let offTag = d.offhand ? ' <span style="color:#fbbf24;">(副手折半)</span>' : '';
            return `<div><b style="color:#e2e8f0;">${d.name}</b>${offTag}${d.brief ? `：<span style="color:#94a3b8;">${d.brief}</span>` : ''}</div>`;
        }).join('')}</div>`
        : '';

    let countTxt = activeCount < entries.length
        ? `生效 <b style="color:#fde68a;">${activeCount}</b>/${entries.length} 顆`
        : `共 <b style="color:#fde68a;">${entries.length}</b> 顆`;

    box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;padding-bottom:4px;border-bottom:1px solid #334155;">
            <span style="font-weight:800;color:#7dd3fc;font-size:12.5px;">💎 已裝備遺物石加成總覽</span>
            <span style="font-size:11px;color:#94a3b8;">${countTxt}</span>
        </div>
        ${subTags ? `<div style="margin-top:3px;">${subTags}</div>` : '<div style="font-size:11px;color:#64748b;">尚無 T1/T2 啟靈詞綴</div>'}
        ${raceEleHtml}
        ${combatHtml}
        ${rwHtml}
        ${detailHtml}`;
}

let _passiveSummarySig = '';
function renderPassiveCombatSummary() {
    let box = document.getElementById('stats-passive-summary');
    if (!box || !player || !Array.isArray(player.skills)) return;
    let has = (id) => (typeof lrHasSkill === 'function') ? lrHasSkill(player, id) : player.skills.includes(id);
    let wpnObj = (player.eq && player.eq.wpn && DB.items[player.eq.wpn.id]) ? DB.items[player.eq.wpn.id] : null;
    let wpnId = player.eq && player.eq.wpn ? player.eq.wpn.id : '';
    let offId = player.eq && player.eq.offwpn ? player.eq.offwpn.id : '';
    let wpnTags = (wpnId && typeof getWeaponTags === 'function') ? getWeaponTags(wpnId) : [];
    let offTags = (offId && typeof getWeaponTags === 'function') ? getWeaponTags(offId) : [];
    let isMeleeWpn = !!(wpnObj && !wpnObj.isBow && !wpnObj.ranged && !wpnObj.isWand);
    let isTwoHandSword = wpnTags.includes('雙手劍');
    let isAxeWpn = wpnTags.includes('單手鈍器') || wpnTags.includes('雙手鈍器') || offTags.includes('單手鈍器');

    let learnedPassives = player.skills.filter(sid => DB.skills[sid] && DB.skills[sid].type === 'passive');
    let storyClearedSig = (player.story && Array.isArray(player.story.cleared)) ? player.story.cleared.join(',') : '';
    let sig = [
        player.lv || 1,
        player.elfEle || '',
        wpnId,
        offId,
        learnedPassives.join(','),
        storyClearedSig,
        (player.buffs && (player.buffs.sk_royal_grace || 0) > 0) ? 1 : 0,
        (player.buffs && (player.buffs.sk_knight_crusader || 0) > 0) ? 1 : 0,
        (player.buffs && (player.buffs.sk_elf_reverse || 0) > 0) ? 1 : 0,
        (player.buffs && (player.buffs.sk_holy_barrier || 0) > 0) ? 1 : 0,
        (player.buffs && (player.buffs.sk_warrior_brutal || 0) > 0) ? 1 : 0
    ].join('|');
    if (sig === _passiveSummarySig) return;
    _passiveSummarySig = sig;

    // 1) 確定性常駐承傷減免（不含隨機觸發型，避免數值跳動）
    let allMult = 1.0, magOnlyMult = 1.0, rngOnlyMult = 1.0, physOnlyMult = 1.0;
    if (has('sk_knight_glory')) allMult *= 0.94;
    if (has('sk_knight_force_stun')) allMult *= 0.90;
    if (has('sk_knight_raging_aegis')) allMult *= 0.94;
    if (has('sk_royal_conqueror')) allMult *= 0.92;
    if (has('sk_royal_prime')) allMult *= 0.88;
    if (has('sk_elf_mana_shield')) allMult *= 0.94;
    if (has('sk_elf_magic_shield_free')) allMult *= 0.92;
    if (has('sk_elf_inferno')) allMult *= 0.90;
    if (has('sk_elf_glory_earth')) allMult *= 0.90;
    if (has('sk_mage_eternity')) allMult *= 0.90;
    if (has('sk_dark_lucifer')) allMult *= 0.90;
    if (has('sk_dark_avenger')) allMult *= 0.90;
    if (has('sk_illu_mobius')) allMult *= 0.92;
    if (has('sk_illu_potential')) allMult *= 0.90;
    if (has('sk_dragon_aurakia')) allMult *= 0.90;
    if (has('sk_dragon_halpas')) allMult *= 0.88;
    if (has('sk_warrior_titan_colossus')) allMult *= 0.92;
    if (has('sk_warrior_demolition')) allMult *= 0.90;
    if (has('sk_fencer_paradox_immune')) allMult *= 0.92;
    if (has('sk_fencer_blessing')) allMult *= 0.88;
    if (has('sk_royal_majesty_reign')) {
        let mrPct = 5 + Math.min(5, Math.max(0, Math.floor(((player.lv || 1) - 90) / 2)));
        magOnlyMult *= (1 - mrPct / 100);
    }
    if (has('sk_elf_reverse_mist')) magOnlyMult *= 0.90;
    if (has('sk_dark_mrup_destiny')) magOnlyMult *= 0.90;
    if (has('sk_knight_solid_master')) {
        let smPct = 5 + Math.min(10, Math.max(0, ((player.lv || 1) - 90) * 2));
        rngOnlyMult *= (1 - smPct / 100);
    }
    if (has('sk_illu_mobius')) {
        let mobiusPct = 9 + Math.min(6, Math.max(0, Math.floor(((player.lv || 1) - 85) / 2)));
        rngOnlyMult *= (1 - mobiusPct / 100);
    }
    if (has('sk_dragon_solid_carriage')) rngOnlyMult *= 0.92;
    if (has('sk_dragon_solid_wild')) physOnlyMult *= 0.92;
    if (has('sk_warrior_titan_beast')) physOnlyMult *= 0.90;

    let dmgRedPct = Math.round((1 - allMult) * 1000) / 10;
    let magRedExtra = Math.round((1 - magOnlyMult) * 1000) / 10;
    let rngRedExtra = Math.round((1 - rngOnlyMult) * 1000) / 10;
    let physRedExtra = Math.round((1 - physOnlyMult) * 1000) / 10;
    let statusRes = (typeof lrStatusResistBonus === 'function') ? lrStatusResistBonus(player) : 0;
    let ignHard = (typeof lrMeleeIgnoreHardPct === 'function') ? lrMeleeIgnoreHardPct(player) : 0;
    let abnHit = (typeof lrAbnormalHitBonus === 'function') ? lrAbnormalHitBonus(player) : 0;
    let ignMr = (has('sk_illu_impact') ? 15 : 0) + (has('sk_illu_soul_destroy') ? 15 : 0);
    let vampPct = (has('sk_warrior_bloody_axe') && isAxeWpn) ? 4 : 0;

    // 2) 條件觸發／戰術型被動晶片明細（含即時裝備條件判定）
    let chips = [];
    let pushChip = (name, desc, clsName) => chips.push({ name, desc, clsName: clsName || '' });

    // 妖精
    if (has('sk_elf_mana_shield')) pushChip('魔力護盾', has('sk_elf_mana_shield_armor') ? '-6%承傷・瀕危MP吸65%' : '-6%承傷・瀕危MP吸50%', 'is-active');
    if (has('sk_elf_inferno')) pushChip('煉獄', '-10%承傷・+10%抗性・30%反擊', 'is-active');
    if (has('sk_elf_magic_shield_free')) pushChip('魔法之盾：自由', '-8%承傷・+18%抗性・抗異常回血', 'is-active');
    if (has('sk_elf_sword_burst')) pushChip('劍魂星爆', isMeleeWpn ? '持近戰生效中 (+6近傷/命中・+10%攻速・18%星爆)' : '需持近戰武器 (目前待生效)', isMeleeWpn ? 'is-active' : 'is-inactive');
    if (has('sk_elf_spirit_guard')) pushChip('精靈守衛', '30%減傷20% (被控70%)');
    if (has('sk_elf_triple_bonus')) pushChip('三重矢：加成', '三連矢升級4箭', 'is-active');
    if (has('sk_elf_nature_eco')) pushChip('自然調律', '藥水恢復+12%', 'is-active');
    if (has('sk_elf_reverse_mist')) pushChip('逆轉：迷霧', '魔傷-10%・異常減半', 'is-active');
    if (has('sk_elf_glory_earth')) pushChip('榮耀大地', '常駐-10%承傷', 'is-active');
    // 🧝 已習得但與目前妖精屬性不符的屬性被動：明確灰字標示「需轉為X屬性（待生效）」
    const _eleZhChip = { fire: '火', water: '水', earth: '地', wind: '風' };
    learnedPassives.forEach(sid => {
        let sk = DB.skills[sid];
        if (sk && sk.reqEle && (player.elfEle || '') !== sk.reqEle) {
            pushChip(sk.n, `需轉為${_eleZhChip[sk.reqEle] || sk.reqEle}屬性 (目前待生效)`, 'is-inactive');
        }
    });
    // 黑妖
    if (has('sk_dark_armorbreak_abyss')) pushChip('破壞盔甲：深淵', '破甲+26%易傷・無視硬皮+10%・異常命中+3', 'is-active');
    else if (has('sk_dark_armorbreak_destiny')) pushChip('破壞盔甲：命運', '破甲+18%易傷・無視硬皮+15%', 'is-active');
    if (has('sk_dark_mrup_destiny')) pushChip('影之防護：命運', '魔傷-10%・抗性+8%', 'is-active');
    if (has('sk_dark_lucifer')) pushChip('路西法', '常駐-10%承傷', 'is-active');
    if (has('sk_dark_avenger')) pushChip('復仇', '常駐-10%承傷', 'is-active');
    // 騎士
    if (has('sk_knight_master_sword')) pushChip('雙手劍精通', isTwoHandSword ? '持雙手劍生效中 (+15%破皮)' : '需持雙手劍 (目前待生效)', isTwoHandSword ? 'is-active' : 'is-inactive');
    if (has('sk_knight_cb_master')) pushChip('反擊屏障：萬能', '反擊×1.45・免暈・回2%HP', 'is-active');
    else if (has('sk_knight_cb_veteran')) pushChip('反擊屏障：精通', '反擊率+12%・反傷×1.25', 'is-active');
    if (has('sk_knight_solid_master')) pushChip('堅固防護：精通', `遠距承傷-${5 + Math.min(10, Math.max(0, ((player.lv || 1) - 90) * 2))}%`, 'is-active');
    if (has('sk_knight_glory')) pushChip('騎士榮耀', '常駐-6%承傷', 'is-active');
    if (has('sk_knight_raging_aegis')) pushChip('狂暴武器：神盾', '常駐-6%承傷', 'is-active');
    if (has('sk_knight_force_stun')) pushChip('強迫暈眩', '-10%承傷・無視硬皮+8%', 'is-active');
    // 王族
    if (has('sk_royal_majesty')) pushChip('威嚴', `全異常抗性+${8 + Math.min(8, Math.max(0, Math.floor(((player.lv || 1) - 80) / 2)))}%`, 'is-active');
    if (has('sk_royal_majesty_reign')) pushChip('威嚴：統治', `承受魔傷-${5 + Math.min(5, Math.max(0, Math.floor(((player.lv || 1) - 90) / 2)))}%`, 'is-active');
    if (has('sk_royal_conqueror')) pushChip('征服者', '常駐-8%承傷', 'is-active');
    if (has('sk_royal_prime')) pushChip('盛世', '自身-12%・全隊-8%承傷', 'is-active');
    if (has('sk_royal_grace_glory')) pushChip('恩典庇護：榮耀', '團隊抗性+18%・承傷-10%', 'is-active');
    // 法師
    if (has('sk_mage_holydash_evo')) pushChip('神聖疾走：進化', '全魔法MP消耗-15%', 'is-active');
    if (has('sk_mage_disintegrate_nemesis')) pushChip('究極光裂：復仇', '究極光裂無視25%魔抗・傷×1.35', 'is-active');
    if (has('sk_mage_ethereal_master')) pushChip('空靈大師', '空靈無視20%魔抗・法盾-18%', 'is-active');
    if (has('sk_mage_holy_barrier_sacred')) pushChip('聖結界：神聖', '聖結界額外-15%傷・+15%抗性', 'is-active');
    if (has('sk_mage_eternity')) pushChip('永恆', '常駐-10%承傷', 'is-active');
    if (has('sk_mage_ultimate_summon')) pushChip('終極召喚術', '召喚物HP×1.6・傷害×1.45', 'is-active');
    // 幻術士
    if (has('sk_illu_impact')) pushChip('衝擊', '法術無視魔抗+15%', 'is-active');
    if (has('sk_illu_soul_destroy')) pushChip('靈魂毀滅', '無視魔抗+15%・傷×1.14・爆擊回2%MP', 'is-active');
    if (has('sk_illu_mobius')) pushChip('梅比烏斯', '全傷-8%・遠傷減免・抗性+12%', 'is-active');
    if (has('sk_illu_horizon')) pushChip('幻覺：天際線', '抗性+12%・四立方共享全隊', 'is-active');
    if (has('sk_illu_potential')) pushChip('潛能', '常駐-10%承傷', 'is-active');
    // 龍騎士
    if (has('sk_dragon_solid_carriage')) pushChip('堅固記事', '遠距物傷-8%', 'is-active');
    if (has('sk_dragon_solid_wild')) pushChip('堅固記事：野性', '物理承傷-8%', 'is-active');
    if (has('sk_dragon_solid_beast')) pushChip('堅固記事：獸性', '全異常抗性+8%', 'is-active');
    if (has('sk_dragon_aurakia')) pushChip('奧拉奇里亞', '全傷-10%・抗性+14%', 'is-active');
    if (has('sk_dragon_halpas')) pushChip('哈爾巴斯', '全傷-12%・無視硬皮+15%', 'is-active');
    if (has('sk_dragon_deathlightning_brave')) pushChip('死亡閃電：勇者', '無視20%魔抗・傷×1.40', 'is-active');
    // 戰士
    if (has('sk_warrior_bloody_axe')) pushChip('血腥之斧', isAxeWpn ? '持斧生效中 (近戰4%吸血)' : '需持斧類 (目前待生效)', isAxeWpn ? 'is-active' : 'is-inactive');
    if (has('sk_warrior_titan_beast')) pushChip('泰坦：野獸', '物傷-10%(被圍-19%)・抗性+12%', 'is-active');
    if (has('sk_warrior_titan_colossus')) pushChip('泰坦：巨像', '全傷-8%・反擊×1.30＋回2%HP', 'is-active');
    if (has('sk_warrior_outlaw_abs')) pushChip('亡命之徒：絕對', '無視硬皮+12%', 'is-active');
    if (has('sk_warrior_demolition')) pushChip('崩壞', '常駐-10%承傷', 'is-active');
    // 劍士
    if (has('sk_fencer_paradox_immune')) pushChip('悖論：免疫', '全傷-8%・抗性+15%', 'is-active');
    if (has('sk_fencer_blessing')) pushChip('劍士的加護', '常駐-12%承傷', 'is-active');
    if (has('sk_fencer_inf_blood')) pushChip('無限：血氣', '劍技命中回復3%傷害HP', 'is-active');
    // 📜 主線史詩通關稱號常駐被動
    if (typeof storyGetClearedSummary === 'function') {
        storyGetClearedSummary(player).forEach(ch => {
            pushChip(`📜 ${ch.titleName}`, ch.titleBonusText, 'is-active');
        });
    }

    let hasAnyMetric = (dmgRedPct > 0 || magRedExtra > 0 || rngRedExtra > 0 || physRedExtra > 0 || statusRes > 0 || ignHard > 0 || ignMr > 0 || abnHit > 0 || vampPct > 0);
    if (!hasAnyMetric && !chips.length) {
        box.classList.add('hidden');
        box.innerHTML = '';
        return;
    }

    let metrics = [];
    if (dmgRedPct > 0) metrics.push(['常駐承傷減免', `-${dmgRedPct}%`]);
    if (physRedExtra > 0) metrics.push(['額外物理減傷', `-${physRedExtra}%`]);
    if (magRedExtra > 0) metrics.push(['額外魔法減傷', `-${magRedExtra}%`]);
    if (rngRedExtra > 0) metrics.push(['額外遠距減傷', `-${rngRedExtra}%`]);
    if (statusRes > 0) metrics.push(['異常狀態抗性', `+${statusRes}%`]);
    if (ignHard > 0) metrics.push(['近戰無視硬皮', `+${ignHard}%`]);
    if (ignMr > 0) metrics.push(['法術無視魔抗', `+${ignMr}%`]);
    if (abnHit > 0) metrics.push(['異常控制命中', `+${abnHit}`]);
    if (vampPct > 0) metrics.push(['近戰生命吸取', `+${vampPct}%`]);

    let mHtml = metrics.length
        ? `<div class="ability-passive-metrics">${metrics.map(([k, v]) => `<div class="ability-passive-metric"><span>${k}</span><strong>${v}</strong></div>`).join('')}</div>`
        : '';
    let cHtml = chips.length
        ? `<div class="ability-passive-chips">${chips.map(c => `<span class="ability-passive-chip ${c.clsName}"><b>${c.name}</b><em>${c.desc}</em></span>`).join('')}</div>`
        : '';

    box.innerHTML = `
        <div class="ability-passive-summary-head">
            <span>✨ 被動／戰術常駐加成</span>
            <span style="color:#94a3b8;font-weight:500;font-size:11px;">已習得被動 ${learnedPassives.length} 項</span>
        </div>
        ${mHtml}${cHtml}`;
    box.classList.remove('hidden');
}
