let _audit = { start: Date.now(), gold0: 0, exp: 0, kills: 0, scrollWpn: 0, scrollArm: 0, watch: [], watchCnt: {} };
let _auditView = 'stats';   // 'stats' = 本圖效率統計；'drops' = 本圖掉落物品
let _auditDropPreviewMap = '';   // 空字串＝自動跟隨目前地圖；可手動切換預覽任意地圖／隱藏區／副本掉落
let _auditDropSearch = '';       // v4.23 掉落表雙向搜尋關鍵字（道具名／怪物名）
let _auditDropIndex = null;      // v4.23 延遲建立之掉落反查快取索引
let _lastAuditDropsSig = '';     // 防 2 秒定時重繪閃爍與捲動重置簽章
const AUDIT_WATCH_KEY = 'lineage_idle_audit_watch';
function saveAuditWatch() { try { localStorage.setItem(AUDIT_WATCH_KEY, JSON.stringify(_audit.watch)); } catch(e) {} }
(function loadAuditWatch() {   // 自訂掉落追蹤清單跨重開保留（只存名稱；計數仍每段觀測重置）
    try {
        let arr = JSON.parse(localStorage.getItem(AUDIT_WATCH_KEY));
        if (Array.isArray(arr)) { _audit.watch = arr.filter(x => typeof x === 'string'); _audit.watch.forEach(t => { _audit.watchCnt[t] = 0; }); }
    } catch(e) {}
})();
const TROLL_DEFEAT_ENDINGS = [
    '對方悻悻然地下線了。',
    '對方抱頭鼠竄地躲回村。',
    '對方怒拔線，畫面直接斷線了。',
    '對方開始對你客氣，連買藥水都先問好。',
    '對方默默把剛剛的狠話全刪了。',
    '對方裝作沒事，轉身就按了回卷。',
    '對方在頻道打到一半突然安靜了。',
    '對方說剛剛只是測試你的傷害。',
    '對方改口說大家都是朋友。',
    '對方的氣勢當場掉到負重超過 100%。',
    '對方把 PK 宣言收回倉庫了。',
    '對方嘴上說還好，腳步已經往村莊跑。',
    '對方開始研究和平相處的可能性。',
    '對方承認今天鍵盤比較滑。',
    '對方一邊退後一邊說有話好說。',
    '對方突然想起自己還有村莊任務要解。',
    '對方把你加入了「先不要惹」名單。',
    '對方的狠話被你的最後一擊打散了。',
    '對方假裝剛剛不是本人操作。',
    '對方說網路延遲，但大家都看見了。',
    '對方立刻改名想重新做人。',
    '對方開始檢討為什麼要嘴那麼快。',
    '對方回村後默默補滿紅水。',
    '對方從此學會先看裝備再說話。',
    '對方輸到開始稱讚你的操作。',
    '對方表示剛剛只是友情切磋。',
    '對方嘴硬三秒後選擇沉默。',
    '對方的戰意被打成未鑑定狀態。',
    '對方把剛剛的挑釁當成誤會。',
    '對方開始用敬語跟你講話。',
    '對方說下次一定，但先回村整理背包。',
    '對方的勇氣藥水效果像是提前結束了。',
    '對方在地上留下了一句「我只是路過」。',
    '對方很快學會什麼叫頻道禮貌。',
    '對方的自信被你打到需要修理。',
    '對方表示今天手感不好，明天再兇。',
    '對方開始懷疑剛剛是不是不該那麼嗆。',
    '對方回村後把廣播音量調小了。',
    '對方說要叫人，結果先叫了傳送師。',
    '對方的嘴砲冷卻時間被延長了。',
    '對方把「來 PK」改成「先不要」。',
    '對方裝忙，說剛好要下線吃飯。',
    '對方從戰鬥頻道消失得非常自然。',
    '對方的囂張被打成稀有掉落。',
    '對方開始覺得安靜也是一種美德。',
    '對方說剛剛那句不是對你講的。',
    '對方回村後站在倉庫前思考人生。',
    '對方把你尊稱為大哥，語氣非常真誠。',
    '對方的下一句垃圾話卡在輸入框裡。',
    '對方決定暫時當個有禮貌的玩家。',
    '對方留下敗者的背影，消失在傳送光裡。'
];
function _killLogEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function _trollDefeatNameHtml(mob) {
    if (typeof pvpNameHtml === 'function') return pvpNameHtml(mob.n, mob._pvpAlignment || 0, 'font-bold');
    return `<span class="font-bold">${_killLogEsc(mob && mob.n)}</span>`;
}
function _trollDefeatEnding() {
    return TROLL_DEFEAT_ENDINGS[Math.floor(Math.random() * TROLL_DEFEAT_ENDINGS.length)] || '對方悻悻然地下線了。';
}
function auditReset() {
    _audit.start = Date.now();
    _audit.gold0 = (typeof player !== 'undefined' && player) ? (player.gold || 0) : 0;
    _audit.exp = 0; _audit.kills = 0; _audit.scrollWpn = 0; _audit.scrollArm = 0;
    _audit.watch.forEach(t => _audit.watchCnt[t] = 0);
    _auditDropPreviewMap = '';   // 🗺️ 切換地圖時自動回到跟隨目前地圖
    _lastAuditDropsSig = '';
    if (typeof _dpsReset === 'function') _dpsReset();   // 🎯 DPS 統計同步歸零（換地圖/重置）
    renderAuditTab();
}
function auditTrackKill(mob) {
    if (!mob || typeof getExpGainMult !== 'function') return;
    // 🪆 必須乘上魔法娃娃 expBonus%（與經驗條實際入帳的 :318-319 同口徑），否則統計頁的「累積經驗／經驗每10分」會系統性低報最多 10%。
    // 📊 v3.6.58 刻意**不乘** getExpGainMult(player.lv)：該倍率在 Lv100 為 0（滿等不入帳），統計頁會整片歸零、
    //    連「這張圖效率如何」都看不出來。此處改記「同條件下應得的經驗」＝練功效率指標（Lv<100 時倍率恆 1，數字與實得完全相同）。
    //    ⚠️ 實際入帳仍在 killMob :320（照樣乘 getExpGainMult）——統計是參考值，不是經驗來源，勿把這裡當入帳口徑。
    let _fGrowthMult = (player && player.skills && player.skills.includes('sk_fencer_growth')) ? 1.10 : 1;   // ⚔️ 劍士【成長】被動：經驗值 +10%
    let g = Math.floor((mob.exp || 0) * (1 + partyExpBonusPct() / 100) * (1 + (typeof dollFieldVal === 'function' ? dollFieldVal('expBonus') : 0) / 100) * _fGrowthMult);   // 🤝 v3.7.62 組隊不再拆分經驗；統計記主玩家完整應得值
    if (g > 0) _audit.exp += g;
    _audit.kills++;
}
function auditTrackGain(res) {
    if (!res || !res.id || typeof DB === 'undefined' || !DB.items[res.id]) return;
    let nm = DB.items[res.id].n || '';
    let amt = Number(res.cnt) || 1;
    if (nm.includes('武器施法的卷軸')) _audit.scrollWpn += amt;   // 一般＋祝福的對武器施法卷軸
    else if (nm.includes('盔甲施法的卷軸')) _audit.scrollArm += amt;   // 一般＋祝福的對盔甲施法卷軸
    let lo = nm.toLowerCase();
    _audit.watch.forEach(t => { if (lo.includes(t.toLowerCase())) _audit.watchCnt[t] = (_audit.watchCnt[t] || 0) + amt; });
}
function auditAddTarget(name) {
    name = (name || '').trim(); if (!name) return;
    if (!_audit.watch.includes(name)) { _audit.watch.push(name); if (_audit.watchCnt[name] === undefined) _audit.watchCnt[name] = 0; saveAuditWatch(); }
    renderAuditTab();
}
function auditRemoveIdx(i) {
    let t = _audit.watch[i];
    if (t !== undefined) { _audit.watch.splice(i, 1); delete _audit.watchCnt[t]; saveAuditWatch(); }
    renderAuditTab();
}
function auditAddFromInput() {
    let inp = document.getElementById('audit-add-input');
    if (inp && inp.value.trim()) auditAddTarget(inp.value.trim());
}
function renderAuditTab() {
    let el = document.getElementById('tab-audit');
    if (!el || el.classList.contains('hidden')) return;
    if (_auditView === 'drops') { renderAuditDrops(el); return; }   // 🔧 本圖掉落物品檢視
    let inp = document.getElementById('audit-add-input');
    if (inp && document.activeElement === inp) return;   // 使用者正在輸入 → 跳過此次重繪
    let _val = inp ? inp.value : '';
    let mins = (Date.now() - _audit.start) / 60000;
    let gold = (typeof player !== 'undefined' && player) ? ((player.gold || 0) - _audit.gold0) : 0;
    let sf = 10 / (mins || 0.001);
    let exp10 = Math.floor(_audit.exp * sf), gold10 = Math.floor(gold * sf);
    // 📊 v3.6.58 滿等：經驗不再入帳，但統計仍記「應得經驗」當練功效率指標 → 標註參考值免得誤會成還在升等
    let expNote = (typeof player !== 'undefined' && player && (player.lv || 1) >= 100) ? '<span class="text-slate-500">（滿等·參考值）</span>' : '';
    let watchHtml = _audit.watch.length ? _audit.watch.map((t, i) => {
        let c = _audit.watchCnt[t] || 0;
        return `<div class="flex justify-between items-center bg-slate-800/60 rounded px-2 py-1"><span>🎯 ${t}：<b class="${c>0?'text-green-400':'text-slate-300'}">${c}</b> 個</span><button onclick="auditRemoveIdx(${i})" class="btn px-2 py-0.5 text-xs bg-red-900 border-red-700 text-red-200">移除</button></div>`;
    }).join('') : '<div class="text-slate-500 text-sm">尚無追蹤目標，於下方輸入物品名稱（模糊比對）新增。</div>';
    // 🎯 DPS 統計：玩家／每個傭兵／召喚／夥伴（本圖累積傷害÷觀測秒數），水平長條圖
    let _dpsSecs = Math.max(0.001, (Date.now() - _audit.start) / 1000);
    let _dpsRows = [{ name: '玩家', dps: (_dps.player || 0) / _dpsSecs, color: '#38bdf8' }];   // 玩家＝天藍
    if (typeof player !== 'undefined' && player && Array.isArray(player.allies)) {
        player.allies.forEach(a => {
            if (!a) return;
            let k = a._slot != null ? String(a._slot) : (a._allyName || '');
            let rec = _dps.allies[k];
            let nm = a._allyName || (typeof allyName === 'function' ? allyName(a) : '傭兵');
            _dpsRows.push({ name: '傭兵·' + nm, dps: (rec ? rec.dmg : 0) / _dpsSecs, color: '#fbbf24' });   // 每個傭兵一條（琥珀）
        });
    }
    if ((_dps.summon || 0) > 0) _dpsRows.push({ name: '召喚', dps: _dps.summon / _dpsSecs, color: '#c084fc' });   // 召喚＝紫（有輸出才顯示）
    if ((_dps.pet || 0) > 0) _dpsRows.push({ name: '夥伴', dps: _dps.pet / _dpsSecs, color: '#4ade80' });        // 夥伴＝綠（有輸出才顯示）
    let _dpsMax = Math.max(1, ..._dpsRows.map(r => r.dps));
    let _dpsHtml = _dpsRows.map(r => {
        let pct = Math.max(2, Math.round(r.dps / _dpsMax * 100));
        return `<div class="flex items-center gap-2">`
            + `<span class="shrink-0 text-slate-300 text-xs" style="width:88px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${r.name}">${r.name}</span>`
            + `<div class="flex-1 bg-slate-900 rounded h-4 overflow-hidden"><div style="width:${pct}%;height:100%;background:${r.color};transition:width .3s;"></div></div>`
            + `<span class="shrink-0 font-bold text-right text-xs" style="width:60px;color:${r.color};">${Math.round(r.dps).toLocaleString()}</span>`
            + `</div>`;
    }).join('');
    el.innerHTML = `
    <div class="flex flex-col gap-3 text-sm">
        <div class="flex items-center justify-between">
            <span class="text-purple-300 font-bold text-base">本圖效率統計</span>
            <div class="flex items-center gap-2">
                <button onclick="toggleAuditView()" class="btn px-3 py-1 text-xs bg-indigo-900 border-indigo-600 text-indigo-200 font-bold">掉落物</button>
                <button onclick="auditReset()" class="btn px-3 py-1 text-xs bg-slate-700 border-slate-500 text-slate-200">重置</button>
            </div>
        </div>
        <div class="text-slate-400 text-xs">已觀測 ${mins.toFixed(2)} 分鐘・擊殺 ${_audit.kills.toLocaleString()}（換地圖會自動重置）</div>
        <div class="grid grid-cols-2 gap-2">
            <div class="bg-slate-800/60 rounded p-2"><div class="text-slate-400 text-xs">累積經驗${expNote}</div><div class="text-yellow-300 font-bold text-base">${_audit.exp.toLocaleString()}</div></div>
            <div class="bg-slate-800/60 rounded p-2"><div class="text-slate-400 text-xs">純金幣淨增</div><div class="text-yellow-400 font-bold text-base">${gold.toLocaleString()}</div></div>
            <div class="bg-slate-800/60 rounded p-2"><div class="text-slate-400 text-xs">經驗 / 10分</div><div class="text-amber-300 font-bold text-base">${exp10.toLocaleString()}</div></div>
            <div class="bg-slate-800/60 rounded p-2"><div class="text-slate-400 text-xs">金幣 / 10分</div><div class="text-green-300 font-bold text-base">${gold10.toLocaleString()}</div></div>
        </div>
        <div class="border-t border-slate-700 pt-2">
            <div class="text-amber-300 font-bold mb-1">強化卷軸掉落</div>
            <div class="flex justify-between"><span>⚔️ 對武器施法的卷軸</span><b class="text-rose-300">${_audit.scrollWpn}</b></div>
            <div class="flex justify-between"><span>🛡️ 對盔甲施法的卷軸</span><b class="text-blue-300">${_audit.scrollArm}</b></div>
        </div>
        <div class="border-t border-slate-700 pt-2">
            <div class="text-emerald-300 font-bold mb-2">DPS 統計 <span class="text-slate-500 text-xs font-normal">（本圖每秒輸出·各傭兵獨立）</span></div>
            <div class="flex flex-col gap-1.5">${_dpsHtml}</div>
        </div>
        <div class="border-t border-slate-700 pt-2">
            <div class="text-cyan-300 font-bold mb-1">自訂掉落追蹤</div>
            <div class="flex flex-col gap-1 mb-2">${watchHtml}</div>
            <div class="flex items-center gap-2">
                <input id="audit-add-input" type="text" placeholder="輸入物品名稱（如：相消）" class="flex-1 bg-slate-900 border border-slate-600 text-white rounded px-2 py-1 text-sm" value="${_val.replace(/"/g,'&quot;')}">
                <button onclick="auditAddFromInput()" class="btn px-3 py-1 text-sm bg-cyan-900 border-cyan-700 text-cyan-200 font-bold">新增</button>
            </div>
        </div>
    </div>`;
}
// 🔧 統計分頁：本圖效率統計 ⇄ 本圖掉落物品 切換
function toggleAuditView() {
    _auditView = (_auditView === 'stats') ? 'drops' : 'stats';
    _lastAuditDropsSig = '';
    try { renderAuditTab(); } catch(e) {}
}
function setAuditDropPreviewMap(mapKey) {
    _auditDropPreviewMap = mapKey || '';
    _lastAuditDropsSig = '';
    try {
        let el = document.getElementById('tab-audit');
        if (el && _auditView === 'drops') renderAuditDrops(el, true);
    } catch (e) {}
}
// 🗺️ 解析任意地圖鍵值之繁體中文名稱（涵蓋城鎮／野外／地監／隱藏區／六大龍副本／反王副本／攻城 V1&V2／裂痕／競技場）
function _auditMapTitle(mk) {
    if (!mk) return '未知地圖';
    if (mk.startsWith('town_') && typeof DB !== 'undefined' && DB.towns && DB.towns[mk]) return DB.towns[mk].n;
    if (typeof MAP_REGIONS !== 'undefined') {
        for (let r of MAP_REGIONS) {
            let f = (r.maps || []).find(m => m.v === mk);
            if (f && f.t) return f.t;
        }
    }
    if (typeof mapEntryOf === 'function') { let e = mapEntryOf(mk); if (e && e.t) return e.t; }
    if (typeof HIDDEN_AREA_NAMES !== 'undefined' && HIDDEN_AREA_NAMES[mk]) return HIDDEN_AREA_NAMES[mk];
    if (typeof ANTHARAS_AREA_NAMES !== 'undefined' && ANTHARAS_AREA_NAMES[mk]) return ANTHARAS_AREA_NAMES[mk];
    if (typeof SANCTUARY_MAP_NAMES !== 'undefined' && SANCTUARY_MAP_NAMES[mk]) return SANCTUARY_MAP_NAMES[mk];
    if (mk === 'windwood_dungeon') return '風木地監';
    if (mk === 'oblivion_travel') return '前往遺忘之島（航程中）';
    if (mk === 'oblivion_island') return '遺忘之島';
    if (mk === 'rift_battle') return '時空裂痕戰場';
    if (mk === 'arena_pvp') return '決鬥競技場';
    let pm = String(mk).match(/^pride_f(\d+)$/);
    if (pm) return `傲慢之塔 ${pm[1]} 樓（攀登中）`;
    if (typeof SIEGE_CITY !== 'undefined') {
        for (let ck in SIEGE_CITY) {
            let sc = SIEGE_CITY[ck];
            if (sc.outer === mk) return sc.outerName;
            if (sc.inner === mk) return sc.innerName;
            if (sc.castle === mk) return sc.castleName;
        }
    }
    if (typeof SIEGE_V2_STAGES !== 'undefined' && Array.isArray(SIEGE_V2_STAGES)) {
        let st = SIEGE_V2_STAGES.find(s => s && s.map === mk);
        if (st && st.mapName) return st.mapName;
    }
    if (String(mk).indexOf('siege_v2_') === 0) return '肯特攻城戰（城戰階段）';
    return mk;
}
// 銀礦石（mat_silverore）已於 v4.61.16 正式移入 MOB_DROPS，由標準掉落與離線流程統一計算（實戰＝離線＝圖鑑＝百科一致）
// 彙整某怪物的掉落物 ID（合併全部 7 張掉落表＋引擎內建固定／條件掉落，去重；不顯示機率）
function _auditMobDrops(mobName, mobObj) {
    let ids = [];
    let addId = (id) => { if (id && DB.items[id] && ids.indexOf(id) === -1 && !trialDropBlocked(id)) ids.push(id); };
    let push = (tbl) => { if (tbl && tbl[mobName]) tbl[mobName].forEach(e => { addId(Array.isArray(e) ? e[0] : e); }); };   // 🔒 非本職試煉兌換道具不顯示
    if (typeof MOB_DROPS !== 'undefined') push(MOB_DROPS);
    if (typeof DARK_WEAPON_DROPS !== 'undefined') push(DARK_WEAPON_DROPS);
    if (typeof DARK_CRYSTAL_DROPS !== 'undefined') push(DARK_CRYSTAL_DROPS);
    if (typeof DRAGON_DROPS !== 'undefined') push(DRAGON_DROPS);   // 🐉 龍騎士掉落表全職可掉（書板/鎖鏈劍）；試煉道具由 trialDropBlocked 過濾
    if (typeof WARRIOR_DROPS !== 'undefined') push(WARRIOR_DROPS);   // ⚔️ 戰士技能印記掉落表（全職可掉）
    if (typeof FENCER_DROPS !== 'undefined') push(FENCER_DROPS);   // ⚔️ 劍士之書／名劍／試煉掉落表（全職可掉）
    if (typeof MEM_DROPS !== 'undefined') push(MEM_DROPS);   // 🔮 記憶水晶掉落表（全職可掉）
    // 🐉 四大龍固定 10% 掉落幼龍蛋
    if (mobName === '安塔瑞斯' || mobName === '法利昂' || mobName === '巴拉卡斯' || mobName === '林德拜爾') {
        addId('item_dragon_egg');
        addId('item_dragon_egg2');
    }
    // ⛏️ 銀礦石已移入 MOB_DROPS（由上方 push(MOB_DROPS) 自動納入）
    // 🗼 支配之塔頭目＆覺醒頭目保底掉落（domOnMobKilled）
    if (mobObj && mobObj.domBoss) {
        addId('mat_faded_awaken_remnant');
        if (mobObj.domAwakened) addId('item_dom_rift_box');
        if (mobObj.domFloor === 11) addId('mat_reaper_breath');
    }
    // 🔥 50 級試煉進行中條件掉落（僅該角色／出戰隊員處於對應試煉階段時顯示）
    if (typeof player !== 'undefined' && player) {
        let _allyOk = (itemId) => (typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive(itemId));
        if (mobName === '黑暗妖精將軍' && ((player.cls === 'knight' && player.trialStage === 1) || _allyOk('item_dantes_letter'))) addId('item_dantes_letter');
        if (mobName === '巨大兵蟻' && ((player.cls === 'elf' && player.trialStage === 1) || _allyOk('item_ancient_book'))) addId('item_ancient_book');
        if (mobName === '黑暗棲林者' && ((player.cls === 'dark' && player.trialStage === 1) || _allyOk('item_chaos_key'))) addId('item_chaos_key');
        if (mobName === '小惡魔' && ((player.cls === 'royal' && player.trialStage === 1) || _allyOk('item_royal_order'))) addId('item_royal_order');
        if (mobName === '魔族暗殺團') {
            if ((player.cls === 'elf' && player.trialStage === 2) || _allyOk('item_sealed_intel')) addId('item_sealed_intel');
            if ((player.cls === 'mage' && player.trialStage === 1) || _allyOk('item_spy_report')) addId('item_spy_report');
        }
    }
    return ids;
}
// 彙整指定地圖的完整出沒清單（含副本固定區域頭目、多階段變身、支配覺醒頭目、七色魔神之眼、卡瑞、魔族暗殺團等）
function _auditCollectMapEntries(mapKey) {
    let entries = [];
    let seen = new Set();
    let addMob = (mid, opts) => {
        if (!mid || seen.has(mid) || typeof DB === 'undefined' || !DB.mobs || !DB.mobs[mid]) return;
        let mob = DB.mobs[mid];
        if (mob.race === '建築') return;   // 樓梯／傳送門／城門／守護塔改於地圖資訊橫幅說明，不列空掉落卡
        seen.add(mid);
        entries.push(Object.assign({ mid, mob }, opts || {}));
    };

    let basePool = (typeof DB !== 'undefined' && DB.maps && Array.isArray(DB.maps[mapKey])) ? DB.maps[mapKey] : [];
    basePool.forEach(mid => addMob(mid));

    // 🐉 六大巨龍副本＆反王的逆襲：補入固定區域頭目（ANTHARAS_AREA_BOSS / ANTHARAS_AREA_MULTI_BOSS）
    if (typeof ANTHARAS_AREA_MULTI_BOSS !== 'undefined' && Array.isArray(ANTHARAS_AREA_MULTI_BOSS[mapKey])) {
        ANTHARAS_AREA_MULTI_BOSS[mapKey].forEach(bid => addMob(bid, { tag: '👑 最終決戰頭目', tagCls: 'text-rose-300 border-rose-500/60 bg-rose-950/50' }));
    } else if (typeof ANTHARAS_AREA_BOSS !== 'undefined' && ANTHARAS_AREA_BOSS[mapKey]) {
        addMob(ANTHARAS_AREA_BOSS[mapKey], { tag: '👑 區域頭目', tagCls: 'text-amber-300 border-amber-500/60 bg-amber-950/50' });
    }

    // 🗼 支配之塔 1F～10F & 頂樓：補入同層【覺醒連戰頭目】
    if (typeof DOMINANCE_FLOOR_BY_MAP !== 'undefined' && DOMINANCE_FLOOR_BY_MAP[mapKey]) {
        let df = DOMINANCE_FLOOR_BY_MAP[mapKey];
        if (df.awakenId) {
            addMob(df.awakenId, { tag: '⚡ 覺醒連戰 BOSS', tagCls: 'text-rose-300 border-rose-500/60 bg-rose-950/60' });
        }
    }

    // 🔥 燃燒的炎魔要塞・煉獄玉座：補入二階（魔紋覺醒）與三階（煉獄真身）
    if (mapKey === 'balrog_throne') {
        addMob('bf_balrog_p2', { tag: '🔥 二階無縫變身', tagCls: 'text-rose-300 border-rose-500/60 bg-rose-950/60' });
        addMob('bf_balrog_p3', { tag: '🌋 三階最終真身', tagCls: 'text-orange-300 border-orange-500/70 bg-orange-950/60' });
    }

    // 👑 沉默的拉斯塔巴德・吉爾塔斯王座（純 1v1 終章房）：標示一階並補入二階（滅世真身）
    if (mapKey === 'rasta_giltas_throne') {
        let p1e = entries.find(e => e.mid === 'cp_giltas_p1');
        if (p1e) { p1e.tag = '🌑 純1v1・一階覺醒'; p1e.tagCls = 'text-amber-300 border-amber-500/60 bg-amber-950/50'; }
        addMob('cp_giltas_p2', { tag: '👑 純1v1・二階滅世真身', tagCls: 'text-fuchsia-300 border-fuchsia-500/70 bg-fuchsia-950/60' });
    }

    // 🔑 龍之谷地監 6 樓：補入隱藏條件頭目「卡瑞」
    if (mapKey === 'zone_31') {
        addMob('kari', { tag: '🔑 攜帶四任務道具現身', tagCls: 'text-cyan-300 border-cyan-500/60 bg-cyan-950/50' });
    }

    // 🐉 龍之谷：補入連斬隱藏霸主「巨大飛龍王」（進圖連續擊殺 BOSS 飛龍 10～20 隻隨機現身）
    if (mapKey === 'dragon_valley') {
        addMob('giant_wyvern_king', { tag: '🐉 連殺 10～20 隻飛龍隨機現身', tagCls: 'text-rose-300 border-rose-500/70 bg-rose-950/60' });
    }

    // ⚡ 大洞穴隱遁者村莊地區：補入動態出沒「魔族暗殺團」
    if (mapKey === 'hidden_cave') {
        addMob('demon_assassin', { tag: '⚡ 50級試煉條件現身', tagCls: 'text-violet-300 border-violet-500/60 bg-violet-950/50' });
    }

    // 依一般怪（等級由低到高）→ 頭目（等級由低到高，多階段自然依一階→二階→三階排）排序
    entries.sort((a, b) => {
        let ab = a.mob.boss ? 1 : 0, bb = b.mob.boss ? 1 : 0;
        if (ab !== bb) return ab - bb;
        return (a.mob.lv || 0) - (b.mob.lv || 0);
    });
    return entries;
}
function _auditRenderMobCard(entry, isSiegeV1) {
    let mob = entry.mob;
    let drops = _auditMobDrops(mob.n, mob);
    let chainNames = [];
    // 🦊🐉 變身鏈頭目（玉藻→九尾→殺生石；六大侵蝕龍王 1→2→3 階）：後續階併入顯示並標示變身最終型態
    let _seen = { [entry.mid]: 1 }, _t = mob.transformTo;
    while (_t && DB.mobs[_t] && !_seen[_t]) {
        _seen[_t] = 1;
        let tm = DB.mobs[_t];
        chainNames.push(tm.n);
        _auditMobDrops(tm.n, tm).forEach(id => { if (drops.indexOf(id) === -1) drops.push(id); });
        _t = tm.transformTo;
    }
    let dropHtml;
    if (drops.length) {
        dropHtml = drops.map(id => `<span class="${getItemColor({ id })}">${DB.items[id].n}</span>`).join('、');
    } else if (isSiegeV1 || mob.siegeEnemy) {
        dropHtml = '<span class="text-amber-300/90">⚔️ 攻城戰守軍：擊倒時 1% 機率掉落攜帶物（含隨機強化裝備）</span>';
    } else {
        dropHtml = '<span class="text-slate-500">（無一般掉落物）</span>';
    }
    let _nameCls = mob.boss ? 'text-orange-400' : getMobColor(mob.lv);
    let _tagHtml = entry.tag
        ? ` <span class="text-[10px] px-1.5 py-0.5 rounded border ${entry.tagCls || 'text-amber-200 border-amber-500/50 bg-amber-950/40'}">${entry.tag}</span>`
        : '';
    let _chainHtml = chainNames.length
        ? `<div class="text-[11px] text-amber-300/90 mb-1">↳ 變身最終階段：${chainNames.join(' → ')}（以下合併最終掉落）</div>`
        : '';
    return `<div class="bg-slate-800/60 rounded p-2">
        <div class="font-bold ${_nameCls} mb-1 flex items-center flex-wrap gap-1">${mob.boss ? '👑 ' : ''}${mob.n} <span class="text-slate-500 text-xs font-normal">Lv.${mob.lv}</span>${_tagHtml}</div>
        ${_chainHtml}
        <div class="text-xs leading-relaxed">${dropHtml}</div>
    </div>`;
}
// 建立可選預覽地圖下拉選單 HTML（預設跟隨目前地圖；支援隨時查閱任何地區／隱藏區／副本掉落）
function _auditBuildPreviewSelectHtml(curMap, viewMap) {
    let curName = _auditMapTitle(curMap);
    let opts = [`<option value="" ${!_auditDropPreviewMap ? 'selected' : ''}>📍 跟隨目前地圖（${curName}）</option>`];
    let added = new Set();
    if (typeof MAP_REGIONS !== 'undefined') {
        MAP_REGIONS.forEach(reg => {
            let groupOpts = [];
            (reg.maps || []).forEach(m => {
                if (!m || !m.v || m.v.startsWith('town_') || added.has(m.v)) return;
                added.add(m.v);
                groupOpts.push(`<option value="${m.v}" ${viewMap === m.v && _auditDropPreviewMap ? 'selected' : ''}>${m.t}</option>`);
                // 若有隱藏子區域（如螞蟻洞窟 2F → 巨蟻女皇棲息地、象牙塔 4~8F → 封印室），緊跟於母圖之後
                if (typeof HIDDEN_AREA_PARENT !== 'undefined' && HIDDEN_AREA_PARENT[m.v]) {
                    let hk = HIDDEN_AREA_PARENT[m.v];
                    if (!added.has(hk)) {
                        added.add(hk);
                        groupOpts.push(`<option value="${hk}" ${viewMap === hk && _auditDropPreviewMap ? 'selected' : ''}>　↳ 隱藏：${_auditMapTitle(hk)}</option>`);
                    }
                }
            });
            if (reg.key === 'windwood' && !added.has('windwood_dungeon')) {
                added.add('windwood_dungeon');
                groupOpts.push(`<option value="windwood_dungeon" ${viewMap === 'windwood_dungeon' && _auditDropPreviewMap ? 'selected' : ''}>風木地監（城主限定）</option>`);
            }
            if (groupOpts.length) opts.push(`<optgroup label="【${reg.label}】">${groupOpts.join('')}</optgroup>`);
        });
    }
    // 補充特殊區（傲慢1F NPC 裂縫：支配之塔／地下神殿與炎魔要塞、長老會議廳聖地／沉默拉洞、遺忘之島、六大巨龍副本、反王的逆襲）
    if (typeof MAP_CATEGORIES !== 'undefined') {
        if (Array.isArray(MAP_CATEGORIES.dominance)) {
            let domOpts = [];
            MAP_CATEGORIES.dominance.forEach(m => {
                if (!m || !m.v || added.has(m.v)) return;
                added.add(m.v);
                domOpts.push(`<option value="${m.v}" ${viewMap === m.v && _auditDropPreviewMap ? 'selected' : ''}>${m.t}</option>`);
            });
            if (domOpts.length) opts.push(`<optgroup label="【傲慢1F裂縫・支配之塔】">${domOpts.join('')}</optgroup>`);
        }
        if (Array.isArray(MAP_CATEGORIES.underground)) {
            let utOpts = [];
            MAP_CATEGORIES.underground.forEach(m => {
                if (!m || !m.v || added.has(m.v)) return;
                added.add(m.v);
                utOpts.push(`<option value="${m.v}" ${viewMap === m.v && _auditDropPreviewMap ? 'selected' : ''}>${m.t}</option>`);
            });
            if (utOpts.length) opts.push(`<optgroup label="【傲慢1F裂縫・地下神殿／炎魔要塞】">${utOpts.join('')}</optgroup>`);
        }
    }
    let spOpts = [];
    ['dark_elf_sanctuary', 'cursed_dark_elf_sanctuary', 'collapsed_elder_council_hall', 'rasta_silent_hall', 'rasta_giltas_throne', 'oblivion_island'].forEach(mk => {
        if (!added.has(mk) && typeof DB !== 'undefined' && DB.maps && DB.maps[mk]) {
            added.add(mk);
            spOpts.push(`<option value="${mk}" ${viewMap === mk && _auditDropPreviewMap ? 'selected' : ''}>${_auditMapTitle(mk)}</option>`);
        }
    });
    if (spOpts.length) opts.push(`<optgroup label="【長老會議廳・聖地／沉默拉洞／離島】">${spOpts.join('')}</optgroup>`);
    if (typeof DRAGON_RAIDS !== 'undefined') {
        let raidOpts = [];
        Object.keys(DRAGON_RAIDS).forEach(rk => {
            let r = DRAGON_RAIDS[rk];
            (r.areas || []).forEach(ak => {
                if (added.has(ak)) return;
                added.add(ak);
                raidOpts.push(`<option value="${ak}" ${viewMap === ak && _auditDropPreviewMap ? 'selected' : ''}>${_auditMapTitle(ak)}</option>`);
            });
        });
        if (raidOpts.length) opts.push(`<optgroup label="【巨龍／反王副本】">${raidOpts.join('')}</optgroup>`);
    }
    return `<div class="flex items-center gap-1.5">
        <select onchange="setAuditDropPreviewMap(this.value)" class="flex-1 bg-slate-900 border border-slate-600 text-slate-200 rounded px-2 py-1 text-xs" title="可隨時切換預覽任意地圖、隱藏區域或副本的怪物掉落">${opts.join('')}</select>
        ${_auditDropPreviewMap ? `<button type="button" onclick="setAuditDropPreviewMap('')" class="btn px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 border-slate-500 text-slate-200 shrink-0">回本圖</button>` : ''}
    </div>`;
}
// ========== v4.23 掉落表雙向反查搜尋系統（道具 ⇄ 怪物／出沒地圖；約略機率分級）==========
function _auditEscHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function _auditRateGrade(rate, specialLbl) {
    if (specialLbl) return { lbl: specialLbl, cls: 'text-yellow-200 border-yellow-500/60 bg-yellow-950/45' };
    let r = Number(rate) || 0;
    if (r >= 20) return { lbl: '高', cls: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/40' };
    if (r >= 5)  return { lbl: '中', cls: 'text-sky-300 border-sky-500/50 bg-sky-950/40' };
    if (r >= 1)  return { lbl: '低', cls: 'text-amber-300 border-amber-500/50 bg-amber-950/40' };
    return { lbl: '極低', cls: 'text-rose-300 border-rose-500/50 bg-rose-950/40' };
}
function _auditAllSearchableMaps() {
    let list = [], seen = new Set();
    let push = (mk) => {
        if (!mk || seen.has(mk) || String(mk).startsWith('town_')) return;
        seen.add(mk);
        list.push(mk);
        if (typeof HIDDEN_AREA_PARENT !== 'undefined' && HIDDEN_AREA_PARENT[mk]) push(HIDDEN_AREA_PARENT[mk]);
    };
    if (typeof MAP_REGIONS !== 'undefined') {
        MAP_REGIONS.forEach(reg => (reg.maps || []).forEach(m => { if (m && m.v) push(m.v); }));
    }
    push('windwood_dungeon');
    if (typeof MAP_CATEGORIES !== 'undefined') {
        if (Array.isArray(MAP_CATEGORIES.dominance)) MAP_CATEGORIES.dominance.forEach(m => { if (m && m.v) push(m.v); });
        if (Array.isArray(MAP_CATEGORIES.underground)) MAP_CATEGORIES.underground.forEach(m => { if (m && m.v) push(m.v); });
    }
    ['dark_elf_sanctuary', 'cursed_dark_elf_sanctuary', 'collapsed_elder_council_hall', 'rasta_silent_hall', 'rasta_giltas_throne', 'oblivion_island'].forEach(push);
    if (typeof DRAGON_RAIDS !== 'undefined') {
        Object.keys(DRAGON_RAIDS).forEach(rk => {
            let r = DRAGON_RAIDS[rk];
            if (r && Array.isArray(r.areas)) r.areas.forEach(push);
        });
    }
    return list;
}
function _auditGetMobDropRateMap(mobName, mobObj) {
    let map = new Map();
    let add = (id, rate, specialLbl) => {
        if (!id || typeof DB === 'undefined' || !DB.items || !DB.items[id]) return;
        let r = Number(rate);
        if (!Number.isFinite(r)) r = 0;
        let wLbl = specialLbl || '';
        if (!wLbl && !(typeof player !== 'undefined' && player && player.classicMode) && typeof worldMythicDropRequirement === 'function') {
            let wReq = worldMythicDropRequirement(id);
            if (wReq === 'mad') wLbl = '🔥瘋狂席琳限定';
            else if (wReq === 'sherine') wLbl = '🔮席琳世界限定';
        }
        let prev = map.get(id);
        if (!prev || r > prev.rate || (wLbl && !prev.specialLbl)) {
            map.set(id, { rate: Math.max(prev ? prev.rate : 0, r), specialLbl: wLbl || (prev ? prev.specialLbl : '') });
        }
    };
    let pushTbl = (tbl) => {
        if (!tbl || !tbl[mobName]) return;
        tbl[mobName].forEach(e => {
            if (Array.isArray(e)) add(e[0], e[1]);
            else add(e, 1);
        });
    };
    if (typeof MOB_DROPS !== 'undefined') pushTbl(MOB_DROPS);
    if (typeof DARK_WEAPON_DROPS !== 'undefined') pushTbl(DARK_WEAPON_DROPS);
    if (typeof DARK_CRYSTAL_DROPS !== 'undefined') pushTbl(DARK_CRYSTAL_DROPS);
    if (typeof DRAGON_DROPS !== 'undefined') pushTbl(DRAGON_DROPS);
    if (typeof WARRIOR_DROPS !== 'undefined') pushTbl(WARRIOR_DROPS);
    if (typeof FENCER_DROPS !== 'undefined') pushTbl(FENCER_DROPS);
    if (typeof MEM_DROPS !== 'undefined') pushTbl(MEM_DROPS);
    if (mobName === '安塔瑞斯' || mobName === '法利昂' || mobName === '巴拉卡斯' || mobName === '林德拜爾') {
        add('item_dragon_egg', 10);
        add('item_dragon_egg2', 10);
    }
    // ⛏️ 銀礦石已移入 MOB_DROPS（不再寫死 20% 固定）
    if (mobObj && mobObj.domBoss) {
        add('mat_faded_awaken_remnant', 100, '必得');
        if (mobObj.domAwakened) add('item_dom_rift_box', 100, (typeof player !== 'undefined' && player && player.classicMode) ? '必得' : '🔥瘋狂席琳必得');
        if (mobObj.domFloor === 11) add('mat_reaper_breath', 100, (typeof player !== 'undefined' && player && player.classicMode) ? '必得' : '🔥瘋狂席琳必得');
    }
    return map;
}
function _auditEnsureDropIndex() {
    if (_auditDropIndex) return _auditDropIndex;
    let mobInfo = new Map();     // mobName -> { mobName, mobLv, boss, mobObj, maps: Map<mapKey, title>, drops: Map, lrGrades: Set }
    let itemToMobs = new Map();  // itemId -> Array<{ mobName, mobLv, boss, rate, specialLbl, maps, specialNote? }>
    let lrPairMap = new Map();   // `${itemId}||${mobName}` -> merged entry for LR boss skill drops

    let registerMobOnMap = (mob, mk) => {
        if (!mob || !mob.n || mob.race === '建築') return;
        let info = mobInfo.get(mob.n);
        if (!info) {
            info = { mobName: mob.n, mobLv: Number(mob.lv) || 1, boss: !!mob.boss, mobObj: mob, maps: new Map(), drops: null, lrGrades: new Set() };
            mobInfo.set(mob.n, info);
        } else {
            if ((Number(mob.lv) || 1) < info.mobLv) info.mobLv = Number(mob.lv) || 1;
            if (mob.boss) info.boss = true;
        }
        if (mk && !info.maps.has(mk)) info.maps.set(mk, _auditMapTitle(mk));
        // 索引《天堂R》頭目直落技能書（依該地圖與頭目等級計算品階，rate 轉為百分比供約略分級）
        if (mob.boss && mk && typeof lrGetMapBossSkillDrops === 'function' && typeof DB !== 'undefined' && DB.items) {
            let lrDrops = lrGetMapBossSkillDrops(mk, mob) || [];
            let mapTitle = _auditMapTitle(mk);
            let mobLv = Number(mob.lv) || 1;
            lrDrops.forEach(ld => {
                if (!ld || !ld.id || !DB.items[ld.id]) return;
                if (ld.grade) info.lrGrades.add(ld.grade);
                let ratePct = (Number(ld.rate) || 0) * 100;
                let pk = ld.id + '||' + mob.n;
                let ent = lrPairMap.get(pk);
                if (!ent) {
                    ent = { itemId: ld.id, mobName: mob.n, mobLv, boss: true, rate: ratePct, specialLbl: '', maps: new Map() };
                    lrPairMap.set(pk, ent);
                } else {
                    if (mobLv < ent.mobLv) ent.mobLv = mobLv;
                    if (ratePct > ent.rate) ent.rate = ratePct;
                }
                if (!ent.maps.has(mk)) ent.maps.set(mk, mapTitle);
            });
        }
    };

    _auditAllSearchableMaps().forEach(mk => {
        let entries = _auditCollectMapEntries(mk);
        entries.forEach(e => {
            registerMobOnMap(e.mob, mk);
            // 變身鏈後續形態一併掛上同一地圖
            let seen = { [e.mid]: 1 }, t = e.mob.transformTo;
            while (t && typeof DB !== 'undefined' && DB.mobs && DB.mobs[t] && !seen[t]) {
                seen[t] = 1;
                registerMobOnMap(DB.mobs[t], mk);
                t = DB.mobs[t].transformTo;
            }
        });
    });

    // 補齊任何在 MOB_DROPS 內但未直接列入地圖清單的怪（例如活動／特殊怪）
    let allTbls = [
        typeof MOB_DROPS !== 'undefined' ? MOB_DROPS : null,
        typeof DARK_WEAPON_DROPS !== 'undefined' ? DARK_WEAPON_DROPS : null,
        typeof DARK_CRYSTAL_DROPS !== 'undefined' ? DARK_CRYSTAL_DROPS : null,
        typeof DRAGON_DROPS !== 'undefined' ? DRAGON_DROPS : null,
        typeof WARRIOR_DROPS !== 'undefined' ? WARRIOR_DROPS : null,
        typeof FENCER_DROPS !== 'undefined' ? FENCER_DROPS : null,
        typeof MEM_DROPS !== 'undefined' ? MEM_DROPS : null
    ];
    let mobByName = new Map();
    if (typeof DB !== 'undefined' && DB.mobs) {
        Object.keys(DB.mobs).forEach(k => {
            let m = DB.mobs[k];
            if (m && m.n && !mobByName.has(m.n)) mobByName.set(m.n, m);
        });
    }
    allTbls.forEach(tbl => {
        if (!tbl) return;
        Object.keys(tbl).forEach(mn => {
            if (!mobInfo.has(mn) && mobByName.has(mn)) registerMobOnMap(mobByName.get(mn), '');
        });
    });

    let pushItemMob = (itemId, entry) => {
        let arr = itemToMobs.get(itemId);
        if (!arr) { arr = []; itemToMobs.set(itemId, arr); }
        arr.push(entry);
    };

    mobInfo.forEach(info => {
        let rateMap = _auditGetMobDropRateMap(info.mobName, info.mobObj);
        info.drops = [];
        let mapArr = [];
        info.maps.forEach((title, key) => mapArr.push({ key, title }));
        rateMap.forEach((meta, itemId) => {
            let it = DB.items[itemId];
            if (!it) return;
            info.drops.push({ itemId, itemName: it.n, rate: meta.rate, specialLbl: meta.specialLbl });
            pushItemMob(itemId, { mobName: info.mobName, mobLv: info.mobLv, boss: info.boss, rate: meta.rate, specialLbl: meta.specialLbl, maps: mapArr });
        });
        info.drops.sort((a, b) => (b.rate || 0) - (a.rate || 0));
    });

    // 補入區域共通／副本通關獎勵項目
    if (typeof AREA_BONUS_MAPS !== 'undefined' && typeof AREA_BONUS_ITEMS !== 'undefined') {
        let bonusMaps = AREA_BONUS_MAPS.map(mk => ({ key: mk, title: _auditMapTitle(mk) }));
        AREA_BONUS_ITEMS.forEach(id => {
            let _baseR = (id === 'new_item_195') ? 4 : 2;
            if (DB.items && DB.items[id]) pushItemMob(id, { mobName: '區域共通額外掉落（全怪）', mobLv: 0, boss: false, rate: _baseR, specialLbl: '共通', maps: bonusMaps });
        });
    }
    if (DB.items && DB.items['mat_blackstone2']) pushItemMob('mat_blackstone2', { mobName: '沉默洞穴周邊共通（全怪）', mobLv: 0, boss: false, rate: 20, specialLbl: '共通', maps: [{ key: 'silent_outer', title: _auditMapTitle('silent_outer') }] });
    if (DB.items && DB.items['mat_blackstone3']) pushItemMob('mat_blackstone3', { mobName: '沉默洞穴周邊共通（全怪）', mobLv: 0, boss: false, rate: 10, specialLbl: '共通', maps: [{ key: 'silent_outer', title: _auditMapTitle('silent_outer') }] });
    if (DB.items && DB.items['item_ken_raid_box']) pushItemMob('item_ken_raid_box', { mobName: '反王的逆襲・通關必得', mobLv: 99, boss: true, rate: 100, specialLbl: '必得', maps: [{ key: 'aden_ken_stage_4', title: _auditMapTitle('aden_ken_stage_4') }] });
    if (DB.items && DB.items['item_antqueen_box']) pushItemMob('item_antqueen_box', { mobName: '覺醒蟻后副本・通關必得', mobLv: 95, boss: true, rate: 100, specialLbl: '必得', maps: [{ key: 'aq_raid_lair', title: _auditMapTitle('aq_raid_lair') }] });

    // 補入《天堂R》頭目直落技能書反向索引（依 itemId+mobName 合併多張出沒地圖）
    lrPairMap.forEach(ent => {
        let mapArr = [];
        ent.maps.forEach((title, key) => mapArr.push({ key, title }));
        pushItemMob(ent.itemId, { mobName: ent.mobName, mobLv: ent.mobLv, boss: true, rate: ent.rate, specialLbl: ent.specialLbl, maps: mapArr });
    });

    // 補入三大職業技能自選箱（非怪物掉落，標明工坊所在村莊／地圖與黑市管道）
    if (typeof DB !== 'undefined' && DB.items) {
        if (DB.items['item_r_skillbox_hero']) {
            pushItemMob('item_r_skillbox_hero', {
                mobName: '【傲慢之塔入口】赫克托爾工坊製作（＋黑市輪換／收購）', mobLv: 0, boss: false, rate: 0,
                specialLbl: '製作／黑市', maps: [],
                specialNote: '非怪物掉落：前往安全區【傲慢之塔入口】找「赫克托爾」，集齊炎魔要塞碎片×60、魔神憑證×15、英雄武器之魂×8、席琳水晶×20、黑米板×10＋4,000 萬金幣鍛造'
            });
        }
        if (DB.items['item_r_skillbox_legend']) {
            pushItemMob('item_r_skillbox_legend', {
                mobName: '【傲慢之塔入口】赫克托爾工坊製作（非怪物掉落）', mobLv: 0, boss: false, rate: 0,
                specialLbl: '製作限定', maps: [],
                specialNote: '非怪物掉落：前往安全區【傲慢之塔入口】找「赫克托爾」，集齊煉獄印記×15、覺醒殘渣×50、死神氣息×20、席琳遺物水晶×60、亞丁聖徽×10＋1.8 億金幣鍛造'
            });
        }
        if (DB.items['item_r_skillbox_mythic']) {
            pushItemMob('item_r_skillbox_mythic', {
                mobName: '【長老會議廳】盧達工坊製作（非怪物掉落）', mobLv: 0, boss: false, rate: 0,
                specialLbl: '製作限定', maps: [],
                specialNote: '非怪物掉落：前往安全區【長老會議廳】找「盧達」，集齊吉爾塔斯的思念×25、拉洞憑證×180、死神氣息×45、席琳遺物水晶×120、亞丁聖徽×25、闇龍之心×3＋5 億金幣鍛造'
            });
        }
    }

    // 依怪物等級由低到高排序（4.B）
    itemToMobs.forEach(arr => {
        arr.sort((a, b) => (a.mobLv - b.mobLv) || a.mobName.localeCompare(b.mobName, 'zh-Hant'));
    });

    let mobsArr = Array.from(mobInfo.values()).sort((a, b) => (a.mobLv - b.mobLv) || a.mobName.localeCompare(b.mobName, 'zh-Hant'));
    let itemsArr = [];
    itemToMobs.forEach((mobs, itemId) => {
        let it = DB.items[itemId];
        if (it) itemsArr.push({ itemId, itemName: it.n, mobs });
    });
    itemsArr.sort((a, b) => a.itemName.localeCompare(b.itemName, 'zh-Hant'));

    _auditDropIndex = { itemsArr, mobsArr };
    return _auditDropIndex;
}
function setAuditDropSearch(val) {
    _auditDropSearch = String(val == null ? '' : val).trim();
    _lastAuditDropsSig = '';
    try {
        let el = document.getElementById('tab-audit');
        if (el && _auditView === 'drops') renderAuditDrops(el, true);
    } catch (e) {}
}
function clearAuditDropSearch() {
    _auditDropSearch = '';
    let inp = (typeof document !== 'undefined') ? document.getElementById('audit-drop-search-input') : null;
    if (inp) inp.value = '';
    _lastAuditDropsSig = '';
    try {
        let el = document.getElementById('tab-audit');
        if (el && _auditView === 'drops') renderAuditDrops(el, true);
    } catch (e) {}
}
function auditJumpToDropMap(mapKey) {
    _auditDropPreviewMap = mapKey || '';
    _auditDropSearch = '';
    let inp = (typeof document !== 'undefined') ? document.getElementById('audit-drop-search-input') : null;
    if (inp) inp.value = '';
    _lastAuditDropsSig = '';
    try {
        let el = document.getElementById('tab-audit');
        if (el && _auditView === 'drops') renderAuditDrops(el, true);
    } catch (e) {}
}
function _auditItemAccent(itemObj) {
    if (!itemObj) return { border: 'rgba(212,162,89,0.62)', bar: '#d4a259', headerBg: 'rgba(212,162,89,0.14)', titleColor: '#fde68a' };
    if (itemObj.mythic || (itemObj.c && itemObj.c.includes('mythic'))) {
        return { border: 'rgba(245,158,11,0.78)', bar: '#f59e0b', headerBg: 'rgba(245,158,11,0.16)', titleColor: '#fcd34d' };
    }
    if (itemObj.legend || itemObj.lrGrade === '傳說' || (itemObj.c && itemObj.c.includes('amber-300'))) {
        return { border: 'rgba(251,191,36,0.72)', bar: '#fbbf24', headerBg: 'rgba(251,191,36,0.14)', titleColor: '#fef08a' };
    }
    if (itemObj.lrGrade === '英雄' || (itemObj.c && (itemObj.c.includes('purple') || itemObj.c.includes('fuchsia')))) {
        return { border: 'rgba(192,132,252,0.72)', bar: '#c084fc', headerBg: 'rgba(168,85,247,0.16)', titleColor: '#e9d5ff' };
    }
    if (itemObj.lrGrade === '稀有' || (itemObj.c && itemObj.c.includes('sky'))) {
        return { border: 'rgba(56,189,248,0.68)', bar: '#38bdf8', headerBg: 'rgba(14,165,233,0.15)', titleColor: '#bae6fd' };
    }
    if (itemObj.lrGrade === '高級' || (itemObj.c && itemObj.c.includes('emerald'))) {
        return { border: 'rgba(52,211,153,0.65)', bar: '#34d399', headerBg: 'rgba(16,185,129,0.14)', titleColor: '#a7f3d0' };
    }
    return { border: 'rgba(212,162,89,0.62)', bar: '#d4a259', headerBg: 'rgba(212,162,89,0.14)', titleColor: '#fef3c7' };
}
function _auditRenderMapPills(maps) {
    if (!maps || !maps.length) return '<span class="text-[10px] text-slate-500">特殊／非一般常駐地圖</span>';
    return maps.slice(0, 6).map(mp => `<button type="button" onclick="auditJumpToDropMap('${_auditEscHtml(mp.key)}')" style="padding:2px 8px;border-radius:5px;font-size:11px;border:1px solid rgba(56,189,248,0.55);background:rgba(12,74,110,0.45);color:#bae6fd;cursor:pointer;line-height:1.3;" title="點擊切換預覽【${_auditEscHtml(mp.title)}】完整掉落表">${_auditEscHtml(mp.title)}</button>`).join(' ')
        + (maps.length > 6 ? ` <span style="font-size:11px;color:#94a3b8;">等 ${maps.length} 張地圖</span>` : '');
}
function _auditRenderSearchResults(qRaw) {
    let q = String(qRaw || '').trim().toLowerCase();
    let idx = _auditEnsureDropIndex();
    let itemHits = idx.itemsArr.filter(x => x.itemName.toLowerCase().includes(q) && !trialDropBlocked(x.itemId));
    let mobHits = idx.mobsArr.filter(m => m.mobName.toLowerCase().includes(q) && (m.drops.length > 0 || (m.lrGrades && m.lrGrades.size > 0)));
    let out = [];
    if (!itemHits.length && !mobHits.length) {
        return `<div style="background:#171412;border:1px solid rgba(148,163,184,0.35);border-radius:8px;padding:12px;font-size:13px;color:#cbd5e1;">找不到符合「<b style="color:#fef08a;">${_auditEscHtml(qRaw)}</b>」的道具或怪物。</div>`;
    }
    if (itemHits.length) {
        let showItems = itemHits.slice(0, 30);
        out.push(`<div style="font-size:12px;font-weight:700;color:#fcd34d;margin:2px 0 8px 0;">📦 道具掉落反查（命中 ${itemHits.length} 件${itemHits.length > 30 ? '，顯示前 30 件' : ''}）</div>`);
        showItems.forEach(it => {
            let itemObj = (typeof DB !== 'undefined' && DB.items) ? DB.items[it.itemId] : null;
            let acc = _auditItemAccent(itemObj);
            let icCls = (typeof getItemColor === 'function') ? getItemColor({ id: it.itemId }) : '';
            let iconSrc = (itemObj && typeof getIconUrl === 'function') ? getIconUrl(itemObj) : '';
            let iconHtml = iconSrc
                ? `<div style="width:32px;height:32px;flex:0 0 32px;border-radius:6px;background:rgba(0,0,0,0.52);border:1px solid ${acc.border};display:flex;align-items:center;justify-content:center;overflow:hidden;"><img src="${_auditEscHtml(iconSrc)}" alt="" style="width:28px;height:28px;object-fit:contain;" onerror="this.parentNode.style.display='none'"></div>`
                : '';
            let mobRows = it.mobs.slice(0, 18).map(mb => {
                let g = _auditRateGrade(mb.rate, mb.specialLbl);
                let lvTxt = mb.mobLv > 0 ? `<span style="color:#94a3b8;font-size:11px;">Lv.${mb.mobLv}</span>` : '';
                let nmCls = mb.boss ? 'text-orange-300' : (mb.mobLv > 0 && typeof getMobColor === 'function' ? getMobColor(mb.mobLv) : 'text-emerald-300');
                return `<div style="border-top:1px solid rgba(255,255,255,0.08);padding:7px 11px;">
                    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:12px;margin-bottom:4px;">
                        <span class="font-bold ${nmCls}">${mb.boss ? '👑 ' : ''}${_auditEscHtml(mb.mobName)}</span>
                        ${lvTxt}
                        <span class="text-[10px] px-1.5 py-0 rounded border ${g.cls}">${g.lbl}</span>
                    </div>
                    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;">${mb.specialNote ? `<span style="font-size:11px;color:#fde68a;line-height:1.45;">${_auditEscHtml(mb.specialNote)}</span>` : _auditRenderMapPills(mb.maps)}</div>
                </div>`;
            }).join('');
            let moreMob = it.mobs.length > 18 ? `<div style="border-top:1px solid rgba(255,255,255,0.08);padding:6px 11px;font-size:11px;color:#94a3b8;">另有 ${it.mobs.length - 18} 種怪物掉落，請輸入更精確關鍵字。</div>` : '';
            out.push(`<div style="background:linear-gradient(180deg,#1c1814,#13110f);border:1.5px solid ${acc.border};border-left:4px solid ${acc.bar};border-radius:8px;margin-bottom:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.45);">
                <div style="display:flex;align-items:center;gap:9px;padding:8px 11px;background:${acc.headerBg};border-bottom:1px solid rgba(255,255,255,0.12);">
                    ${iconHtml}
                    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;min-width:0;">
                        <span class="font-bold ${icCls}" style="font-size:15px;line-height:1.25;${(icCls && icCls.includes('c-mythic')) ? '' : ('color:' + acc.titleColor + ';')}text-shadow:0 1px 2px rgba(0,0,0,0.9);letter-spacing:0.2px;">${_auditEscHtml(it.itemName)}</span>
                        <span style="font-size:11px;font-weight:700;color:#fef3c7;background:rgba(0,0,0,0.45);border:1px solid rgba(255,255,255,0.22);border-radius:999px;padding:1px 8px;white-space:nowrap;">${it.mobs.length} 種來源</span>
                    </div>
                </div>
                <div>${mobRows}${moreMob}</div>
            </div>`);
        });
    }
    if (mobHits.length) {
        let showMobs = mobHits.slice(0, 15);
        out.push(`<div style="font-size:12px;font-weight:700;color:#6ee7b7;margin:6px 0 8px 0;">👾 怪物名稱搜尋（命中 ${mobHits.length} 隻${mobHits.length > 15 ? '，顯示前 15 隻' : ''}）</div>`);
        showMobs.forEach(mb => {
            let mapArr = [];
            mb.maps.forEach((title, key) => mapArr.push({ key, title }));
            let nmCls = mb.boss ? 'text-orange-300' : (typeof getMobColor === 'function' ? getMobColor(mb.mobLv) : 'text-slate-200');
            let mbBorder = mb.boss ? 'rgba(251,146,60,0.72)' : 'rgba(52,211,153,0.52)';
            let mbBar = mb.boss ? '#f97316' : '#34d399';
            let mbBg = mb.boss ? 'rgba(249,115,22,0.14)' : 'rgba(16,185,129,0.12)';
            let dropTags = mb.drops.filter(d => !trialDropBlocked(d.itemId)).map(d => {
                let g = _auditRateGrade(d.rate, d.specialLbl);
                let icCls = (typeof getItemColor === 'function') ? getItemColor({ id: d.itemId }) : 'text-slate-200';
                return `<span style="display:inline-flex;align-items:center;gap:3px;margin:0 6px 4px 0;"><span class="${icCls}" style="font-size:12px;">${_auditEscHtml(d.itemName)}</span><span class="text-[9px] px-1 rounded border ${g.cls}">${g.lbl}</span></span>`;
            }).join('');
            let lrHint = '';
            if (mb.lrGrades && mb.lrGrades.size) {
                let gOrder = ['一般','高級','稀有','英雄','傳說','神話','唯一'];
                let gList = gOrder.filter(g => mb.lrGrades.has(g)).join('／');
                lrHint = `<div style="font-size:11px;color:#d8b4fe;margin-top:4px;">📘 另含頭目直落技能書池：${_auditEscHtml(gList)}（可輸入書名反查）</div>`;
            }
            out.push(`<div style="background:linear-gradient(180deg,#161918,#111312);border:1.5px solid ${mbBorder};border-left:4px solid ${mbBar};border-radius:8px;margin-bottom:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.45);">
                <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding:7px 11px;background:${mbBg};border-bottom:1px solid rgba(255,255,255,0.1);">
                    <span class="font-bold ${nmCls}" style="font-size:14px;text-shadow:0 1px 2px rgba(0,0,0,0.9);">${mb.boss ? '👑 ' : ''}${_auditEscHtml(mb.mobName)}</span>
                    <span style="font-size:11px;color:#e2e8f0;background:rgba(0,0,0,0.4);border:1px solid rgba(255,255,255,0.18);border-radius:999px;padding:0 7px;">Lv.${mb.mobLv}</span>
                </div>
                <div style="padding:8px 11px;display:flex;flex-direction:column;gap:6px;">
                    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;">${_auditRenderMapPills(mapArr)}</div>
                    <div style="line-height:1.55;">${dropTags || '<span style="font-size:12px;color:#64748b;">（無可顯示掉落）</span>'}</div>${lrHint}
                </div>
            </div>`);
        });
    }
    return out.join('');
}

function renderAuditDrops(el, force) {
    let curMap = (typeof mapState !== 'undefined' && mapState) ? (mapState.current || '') : '';
    let viewMap = _auditDropPreviewMap || curMap;
    let _shOn = (typeof sherineWorldActive === 'function') ? !!sherineWorldActive() : false;
    let _shMad = (typeof sherineMadActive === 'function') ? !!sherineMadActive() : false;
    let _q = _auditDropSearch || '';
    let _sig = [curMap, viewMap, _q, _shOn ? 1 : 0, _shMad ? 1 : 0, player ? player.cls : '', player ? (player.trialStage || 0) : 0, (player && player.inv && player.inv.some(i => i.id === 'item_dk_insignia')) ? 1 : 0].join('|');
    if (!force && _lastAuditDropsSig === _sig && el.querySelector && el.querySelector('#audit-drop-body')) return;
    _lastAuditDropsSig = _sig;

    let bodyParts = [];
    let isTown = String(viewMap).startsWith('town_');
    let isSiegeV1 = (typeof isSiegeArea === 'function' && isSiegeArea(viewMap) && String(viewMap).indexOf('siege_v2_') !== 0);
    let isSiegeV2 = String(viewMap).indexOf('siege_v2_') === 0;
    let isRift = viewMap === 'rift_battle';
    let isArena = viewMap === 'arena_pvp';

    if (_q) {
        bodyParts.push(_auditRenderSearchResults(_q));
    } else if (isTown) {
        bodyParts.push(`<div class="bg-slate-800/60 border border-slate-700/80 rounded p-2.5 text-xs text-slate-300 leading-relaxed">🏘️ 目前位於安全區城鎮 <b class="text-amber-300">${_auditMapTitle(viewMap)}</b>，不會遭遇怪物。<br><span class="text-slate-400">可透過上方選單直接預覽任意狩獵區、隱藏區域或副本的完整掉落資料。</span></div>`);
    } else if (isArena) {
        bodyParts.push(`<div class="bg-slate-800/60 border border-amber-600/40 rounded p-2.5 text-xs text-slate-300 leading-relaxed">⚔️ <b class="text-amber-300">決鬥競技場</b> 為玩家 PVP 對戰場地，無一般怪物掉落；獲勝可累積競技場積分與排行榜獎勵。</div>`);
    } else if (isRift) {
        bodyParts.push(`<div class="bg-slate-800/60 border border-violet-500/50 rounded p-2.5 text-xs text-slate-200 leading-relaxed space-y-1">
            <div class="font-bold text-violet-300">🌀 時空裂痕戰場（動態時長出怪制）</div>
            <div>• 隨停留時間越長，怪物等級與頭目密度逐步攀升（每 5 分鐘起強制刷新頭目；滿 30 分鐘起解鎖 <b class="text-amber-300">安塔瑞斯／法利昂／巴拉卡斯／林德拜爾</b> 四大龍入池）。</div>
            <div>• 裂痕內所有擊殺的怪物均按該怪物原本掉落表結算，且撤離／結束後可回「時空裂痕入口」依停留時間領取 <b class="text-fuchsia-300">潘朵拉高權重稀有獎勵</b>！</div>
        </div>`);
    } else if (isSiegeV2) {
        let st = (typeof SIEGE_V2_STAGES !== 'undefined' && Array.isArray(SIEGE_V2_STAGES)) ? SIEGE_V2_STAGES.find(s => s && s.map === viewMap) : null;
        bodyParts.push(`<div class="bg-slate-800/60 border border-amber-500/50 rounded p-2.5 text-xs text-slate-200 leading-relaxed space-y-1">
            <div class="font-bold text-amber-300">🏰 攻城戰系統（${st ? st.name : _auditMapTitle(viewMap)}）</div>
            <div>• 城戰階段守軍、城門、守護塔與城主不掉落一般怪物戰利品，請專注達成階段目標推進戰線！</div>
            <div>• 攻破五階段奪城後將由 <b class="text-yellow-300">城戰結算系統</b> 統一發放奪城獎勵、血盟稅收與城堡專屬特權。</div>
        </div>`);
    } else {
        // 2. 地圖機制與區域共通掉落橫幅
        let notes = [];
        let basePool = (typeof DB !== 'undefined' && DB.maps && Array.isArray(DB.maps[viewMap])) ? DB.maps[viewMap] : [];
        if (basePool.includes('pride_stairs')) {
            notes.push('🪜 本層設有 <b class="text-sky-300">往上層的樓梯</b>（轉場建築，無掉落物），擊破後即可攀登下一層。');
        }
        if (basePool.includes('obli_portal')) {
            notes.push('⛵ 本航程出現 <b class="text-cyan-300">遺忘之島傳送門</b>（轉場目標，無掉落物），擊破後立即登陸遺忘之島。');
        }
        if (isSiegeV1) {
            notes.push('🏰 <b class="text-amber-300">攻城戰區域</b>：擊倒敵方守軍／玩家有 1% 機率掉落攜帶物（含強化裝備）；城門與守護塔為奪城目標無掉落。');
        }
        if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[viewMap]) {
            notes.push('🗝️ <b class="text-amber-300">軍王／祭壇密室</b>：伴生小怪無經驗與物品掉落，僅擊敗頭目可獲得完整掉落與再臨資格。');
        }
        if (typeof AREA_BONUS_MAPS !== 'undefined' && AREA_BONUS_MAPS.includes(viewMap) && typeof AREA_BONUS_ITEMS !== 'undefined') {
            let bonusNames = AREA_BONUS_ITEMS.filter(id => DB.items[id]).map(id => `<span class="${getItemColor({ id })}">${DB.items[id].n}</span>`).join('、');
            notes.push(`🌿 <b class="text-emerald-300">區域共通額外掉落</b>（全怪）：${bonusNames}`);
        }
        if (viewMap === 'silent_outer') {
            let bs = ['mat_blackstone2', 'mat_blackstone3'].filter(id => DB.items[id]).map(id => `<span class="${getItemColor({ id })}">${DB.items[id].n}</span>`).join('、');
            notes.push(`🌑 <b class="text-violet-300">沉默洞穴周邊共通掉落</b>（全怪）：${bs}`);
        }
        if (typeof mapRegionOf === 'function' && mapRegionOf(viewMap) === 'rastabad' && !(typeof KING_ROOMS !== 'undefined' && KING_ROOMS[viewMap]) && DB.items['mat_holy_relic']) {
            notes.push(`🏛️ <b class="text-amber-300">拉斯塔巴德共通</b>：背包持有【死亡騎士之印記】時，擊殺任意怪物有機率掉落 <span class="${getItemColor({ id: 'mat_holy_relic' })}">${DB.items['mat_holy_relic'].n}</span>。`);
        }
        if (viewMap === 'aden_ken_stage_4' && DB.items['item_ken_raid_box']) {
            let boxTxt = `<span class="${getItemColor({ id: 'item_ken_raid_box' })}">${DB.items['item_ken_raid_box'].n}</span>`;
            let cryTxt = DB.items['mat_ken_soul_crystal'] ? `、<span class="${getItemColor({ id: 'mat_ken_soul_crystal' })}">${DB.items['mat_ken_soul_crystal'].n}</span>` : '';
            notes.push(`🏆 <b class="text-yellow-300">副本通關必得獎勵</b>：擊敗三巨頭必得 ${boxTxt}${cryTxt}！`);
        }
        if (viewMap === 'aq_raid_lair' && DB.items['item_antqueen_box']) {
            let aqParts = ['item_antqueen_box', 'mat_antqueen_shell', 'mat_antqueen_wax']
                .filter(id => DB.items[id])
                .map(id => `<span class="${getItemColor({ id })}">${DB.items[id].n}</span>`).join('、');
            notes.push(`👑 <b class="text-amber-300">副本通關必得獎勵</b>：擊敗【覺醒】黃金巨蟻女皇必得 ${aqParts}！`);
        }
        if (viewMap === 'dragon_valley' && DB.mobs && DB.mobs['giant_wyvern_king']) {
            notes.push('🐉 <b class="text-rose-300">隱藏連斬霸主</b>：進入龍之谷連續擊殺 BOSS「飛龍」<b>10～20 隻</b>將隨機喚醒 <b class="c-mythic">巨大飛龍王</b>（離開地圖重置連殺）！');
        }
        if (viewMap === 'elf_grave' && player && ((player.cls === 'knight' && player.trialStage === 2) || (typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive('item_elf_whisper'))) && DB.items['item_elf_whisper']) {
            notes.push(`📜 <b class="text-sky-300">50 級試煉進行中</b>：本圖全怪有機率掉落 <span class="${getItemColor({ id: 'item_elf_whisper' })}">${DB.items['item_elf_whisper'].n}</span>。`);
        }
        if (typeof MAP_CATEGORIES !== 'undefined' && MAP_CATEGORIES.wild && MAP_CATEGORIES.wild.some(m => m.v === viewMap)) {
            notes.push('🥚 <b class="text-sky-300">野外特殊遭遇</b>：攜帶幼龍蛋時有極低機率遭遇風龍 <b class="text-emerald-300">林德拜爾</b>（掉落風龍全套與幼龍蛋）。');
        }

        let entries = _auditCollectMapEntries(viewMap);
        let maxLv = entries.reduce((mx, e) => Math.max(mx, e.mob.lv || 0), 0);
        let hasBossLv80 = entries.some(e => e.mob.boss && (e.mob.lv || 0) >= 80);
        if (maxLv >= 40 && viewMap !== 'dream_island') {
            notes.push('💊 <b class="text-pink-300">Lv.40+ 共通稀有掉落</b>：六屬性 <span class="text-pink-300">萬能藥(STR/DEX/CON/INT/WIS/CHA)</span>（頭目機率較高）。');
        }
        if (_shOn && !(player && player.classicMode)) {
            let shParts = [];
            if (DB.items['sherine_crystal']) shParts.push(`<span class="c-sherine font-bold">${DB.items['sherine_crystal'].n}</span>`);
            if (_shMad && maxLv >= 50 && DB.items['sherine_crystal_relic']) shParts.push(`<span class="c-relic font-bold">${DB.items['sherine_crystal_relic'].n}</span>(Lv50+)`);
            if (_shMad && hasBossLv80 && DB.items['aden_holy_emblem']) shParts.push(`<span class="c-relic font-bold">${DB.items['aden_holy_emblem'].n}</span>(Lv80+頭目)`);
            if (shParts.length) notes.push(`🔮 <b class="text-fuchsia-300">${_shMad ? '瘋狂席琳世界' : '席琳世界'}限定掉落</b>：${shParts.join('、')}`);
        } else if (player && player.classicMode && hasBossLv80 && DB.items['aden_holy_emblem']) {
            notes.push(`👑 <b class="text-amber-300">經典高階頭目稀有掉落</b>：Lv.80+ 頭目有機率掉落 <span class="c-relic font-bold">${DB.items['aden_holy_emblem'].n}</span>（亦可由反王討伐箱、血祭或客盧亞精華兌換取得）。`);
        }

        if (notes.length) {
            bodyParts.push(`<div class="bg-slate-900/75 border border-slate-700/80 rounded p-2 text-[11px] text-slate-300 leading-relaxed space-y-1">${notes.map(n => `<div>${n}</div>`).join('')}</div>`);
        }

        // 3. 怪物掉落卡片清單
        if (!entries.length) {
            bodyParts.push('<div class="text-slate-500 text-sm">目前地圖沒有一般怪物掉落資料。</div>');
        } else {
            bodyParts.push(entries.map(e => _auditRenderMobCard(e, isSiegeV1)).join(''));
        }

        // 4. 傲慢地下神殿專屬：七色「魔神之眼」隨機事件卡片
        if ((viewMap === 'ut_outer' || viewMap === 'ut_inner') && typeof UT_DEMON_EYES !== 'undefined') {
            let eyeDrops = ['item_demon_awaken_potion', 'mat_demon_god_token', 'mat_torn_temple_shard']
                .filter(id => DB.items[id])
                .map(id => `<span class="${getItemColor({ id })}">${DB.items[id].n}</span>`).join('、');
            bodyParts.push(`<div class="bg-rose-950/35 border border-rose-500/50 rounded p-2">
                <div class="font-bold text-rose-300 mb-1 flex items-center flex-wrap gap-1">👁️ 七色魔神之眼 <span class="text-slate-400 text-xs font-normal">Lv.105</span> <span class="text-[10px] px-1.5 py-0.5 rounded border text-amber-200 border-amber-500/60 bg-amber-950/50">隨機事件</span></div>
                <div class="text-xs leading-relaxed">${eyeDrops}<div class="text-[11px] text-slate-300 mt-1">褐眼必掉魔族覺醒藥水＋魔神憑證；紅／藍／黃／紫／綠／白眼擊破即獲 5 分鐘對應強力神殿 Buff！</div></div>
            </div>`);
        }

        // 5. 隱藏區域連動區塊（如螞蟻洞窟 2 樓 → 巨蟻女皇棲息地；象牙塔 4～8 樓 → 研究室／封印室）
        if (typeof HIDDEN_AREA_PARENT !== 'undefined' && HIDDEN_AREA_PARENT[viewMap]) {
            let hk = HIDDEN_AREA_PARENT[viewMap];
            let hName = _auditMapTitle(hk);
            let hEntries = _auditCollectMapEntries(hk);
            if (hEntries.length) {
                let hCards = hEntries.map(e => _auditRenderMobCard(e, false)).join('');
                bodyParts.push(`<div class="border border-amber-500/45 bg-amber-950/15 rounded-lg p-2 space-y-2 mt-1">
                    <div class="flex items-center justify-between gap-1">
                        <span class="font-bold text-amber-300 text-xs">🏛️ 隱藏區域：${hName}</span>
                        <span class="text-[10px] text-slate-400">本圖手動施放傳送術／瞬移卷進入</span>
                    </div>
                    ${hCards}
                </div>`);
            }
        }
    }

    let previewBar = _auditBuildPreviewSelectHtml(curMap, viewMap);
    let subDesc = _q
        ? `正在全遊戲搜尋「<b class="text-amber-200">${_auditEscHtml(_q)}</b>」（依怪物等級由低到高・機率採約略分級：高／中／低／極低；點地圖膠囊切換預覽）。`
        : (_auditDropPreviewMap ? `正在預覽【${_auditMapTitle(viewMap)}】出沒怪物與掉落（不含機率）。` : '目前地圖出沒的怪物與其掉落物品（不含機率）。');
    let existingBody = el.querySelector ? el.querySelector('#audit-drop-body') : null;
    let existingSel = el.querySelector ? el.querySelector('#audit-drop-preview-wrap') : null;
    let existingSub = el.querySelector ? el.querySelector('#audit-drop-sub') : null;
    let existingClr = el.querySelector ? el.querySelector('#audit-drop-search-clear') : null;
    // 保留 #audit-drop-search-input 焦點與游標，避免打字或 2 秒自動刷新時中斷輸入
    if (existingBody && existingSel && existingSub) {
        existingSel.innerHTML = previewBar;
        existingSub.innerHTML = subDesc;
        if (existingClr) existingClr.classList.toggle('hidden', !_q);
        existingBody.innerHTML = bodyParts.join('');
        return;
    }
    el.innerHTML = `<div class="flex flex-col gap-2.5 text-sm">
        <div class="flex items-center justify-between">
            <span class="text-purple-300 font-bold text-base">本圖掉落物品</span>
            <button onclick="toggleAuditView()" class="btn px-3 py-1 text-xs bg-indigo-900 border-indigo-600 text-indigo-200 font-bold">統計表</button>
        </div>
        <div id="audit-drop-preview-wrap">${previewBar}</div>
        <div class="flex items-center gap-1.5">
            <input id="audit-drop-search-input" type="search" value="${_auditEscHtml(_q)}" oninput="setAuditDropSearch(this.value)" onkeydown="if(event.key==='Escape')clearAuditDropSearch();" placeholder="🔎 搜尋道具或怪物名稱（反查掉落怪／出沒地圖）" class="flex-1 min-w-0 bg-slate-900 border border-slate-600 focus:border-amber-400 text-slate-100 placeholder-slate-500 rounded px-2 py-1 text-xs outline-none">
            <button id="audit-drop-search-clear" type="button" onclick="clearAuditDropSearch()" class="btn px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 border-slate-500 text-slate-200 shrink-0 ${_q ? '' : 'hidden'}">清除</button>
        </div>
        <div id="audit-drop-sub" class="text-slate-400 text-xs">${subDesc}</div>
        <div id="audit-drop-body" class="flex flex-col gap-2.5">${bodyParts.join('')}</div>
    </div>`;
}
setInterval(() => { if ((typeof document !== 'undefined' && document.hidden) || (typeof isAfkDimmed === 'function' && isAfkDimmed())) return; try { renderAuditTab(); } catch(e) {} }, 2000);   // 開著統計分頁時每 2 秒刷新即時數字（背景／黑屏省電略過）
// 🔧 架構#2：死亡兩段式清算 ——
// killMob() 只負責「標記死亡＋發放獎勵/掉落」；原格清空與目標重鎖延後到 settleDeadMobs()（v2.7.47 起不再遞補壓實）。
// tick 內的擊殺由 gameLoop 在 tick 結束後統一清算；手動操作（點技能/道具）觸發的擊殺立即清算。
// 好處：怪物迭代過程中陣列不再位移，徹底杜絕「怪物被跳過回合 / 索引指到錯的怪」這類隱性錯誤。
// ⚠️v3.0.85 用戶指示：經典模式「掉落率 ×1/10」懲罰移除（歷次：v3.0.82 經驗×0.5／金幣÷2 移除 → v3.0.85 掉落×1/10 移除）。
//   classicDropMult 恆 1 保留為單一真相掛點（十餘個掉落判定點仍乘它·未來要恢復懲罰只改這裡）；trialItemDropMult（試煉道具豁免）同步恆 1。
//   經典模式現存差異：死亡損失 5% 經驗（時空裂痕/攻城區除外）、隱藏祝福/精通/席琳、停用武器/盾/騎士特效。
function classicDropMult() { return 1; }
function trialItemDropMult(id) { return 1; }
// 🤝 v3.7.62 有效隊伍人數＝主玩家＋未倒地傭兵，最高 8 人。寵物各拿完整經驗，但不佔掉落／金幣倍率名額。
function partyActiveMemberCount() { return Math.min(8, 1 + ((player.allies || []).filter(a => a && !a._downed && !a._benched).length)); }
function partyExpShareCount() { return partyActiveMemberCount(); }   // 相容 native-preview／舊外部呼叫；不再作為除數
function partyRewardMult() { return 1; }   // 🚫 組隊掉寶／金幣倍增已全部移除（單人＝組隊）
function partyDropRate(rate) { return Math.min(1, Math.max(0, Number(rate) || 0)); }

const _HARDCORE_DROP_TIER_CFG = {
    mythic:   { mobScale: 0.25, mobCapPct: 0.08,  mobWorldMax: 1.00, bossScale: 0.45, bossCapPct: 0.60,  bossWorldMax: 1.10 },
    legend:   { mobScale: 0.30, mobCapPct: 0.20,  mobWorldMax: 1.10, bossScale: 0.40, bossCapPct: 2.00,  bossWorldMax: 1.20 },
    hero:     { mobScale: 0.35, mobCapPct: 0.45,  mobWorldMax: 1.25, bossScale: 0.40, bossCapPct: 3.50,  bossWorldMax: 1.35 },
    rare:     { mobScale: 0.40, mobCapPct: 0.60,  mobWorldMax: 1.40, bossScale: 0.45, bossCapPct: 6.00,  bossWorldMax: 1.50 },
    uncommon: { mobScale: 0.65, mobCapPct: 4.00,  mobWorldMax: 1.80, bossScale: 0.70, bossCapPct: 15.0,  bossWorldMax: 2.00 },
    common:   { mobScale: 1.00, mobCapPct: 100.0, mobWorldMax: 5.00, bossScale: 1.00, bossCapPct: 100.0, bossWorldMax: 5.00 }
};

function getDropBalanceGrade(itemId, mob) {
    let d = (typeof DB !== 'undefined' && DB.items) ? DB.items[itemId] : null;
    if (!d || d.type === 'quest') return 'common';
    if (itemId === 'scroll_mythic' || d.mythic) return 'mythic';
    if (d.type === 'skillbk' && typeof getSkillBookGrade === 'function') {
        let g = getSkillBookGrade(d);
        if (g === '唯一' || g === '神話') return 'mythic';
        if (g === '傳說') return 'legend';
        if (g === '英雄') return 'hero';
        if (g === '稀有') return 'rare';
        if (g === '高級') return 'uncommon';
        return 'common';
    }
    if (d.type === 'wpn' && typeof getWeaponGrade === 'function') {
        let wg = getWeaponGrade(d);
        if (wg === 'mythic') return 'mythic';
        if (wg === 'legend') return 'legend';
        if (wg === 'hero') return 'hero';
        if (wg === 'rare') return 'rare';
        if (wg === 'uncommon') return 'uncommon';
    }
    if (d.legend) return 'legend';
    if (d.hero || (d.relic && !d.isArrow) || (d.set && (mob && (mob.lv || 0) >= 35))) return 'hero';
    if (d.rare || /^scroll_.*_b$/.test(itemId)) return 'rare';
    if (d.uncommon) return 'uncommon';
    return 'common';
}

function calcHardcoreGradedDropRate(itemId, baseRatePct, mob, rawWorldMult, relicX2) {
    let pct = Math.max(0, Number(baseRatePct) || 0);
    if (pct <= 0) return 0;
    let isBoss = !!(mob && mob.boss);
    // 🔒 100% 任務/必定掉落或 <=0.001% 極稀遺物原率不受向下縮放，僅限制過度疊乘上限
    if (pct >= 99.9) return Math.min(1, (pct * (relicX2 || 1)) / 100);
    // 💎 v4.57 遺物石 T1～T4 差異掉落率＋BOSS 獨立表＋限定時間 BOSS 除外＋組隊倍率：
    //   - 一般怪：T1 0.10% / T2 0.06% / T3 0.03% / T4 禁掉（僅 3 顆一般怪專屬神話共鳴石走特殊類別 0.001%）
    //   - 一般 BOSS（獨立表）：T1 3.50% / T2 2.50% / T3 1.80% / T4 1.20%
    //   - 限定時間 BOSS（除外，不分 T 階拉低）：
    //       一般世界：冷卻王 3.50% / 每日王 5.00%
    //       普通席琳：冷卻王 5.00% / 每日王 10.00%（×組隊倍率 1 + 0.05×(P-1)）
    //       瘋狂席琳：冷卻王 10.00% / 每日王 20.00%（×組隊倍率 1 + 0.10×(P-1)）
    let _dItem = (typeof DB !== 'undefined' && DB.items) ? DB.items[itemId] : null;
    if (_dItem && _dItem.relicStone) {
        let _rMeta = (typeof RELIC_STONE_META !== 'undefined' && RELIC_STONE_META[itemId]) ? RELIC_STONE_META[itemId] : null;
        let _rTier = (_rMeta && _rMeta.tier) || 1;
        let _mobTbl = (typeof RELIC_STONE_TIER_DROP_PCT !== 'undefined') ? RELIC_STONE_TIER_DROP_PCT : { 1: 0.10, 2: 0.06, 3: 0.03, 4: 0 };
        let _bossTbl = (typeof RELIC_STONE_BOSS_TIER_DROP_PCT !== 'undefined') ? RELIC_STONE_BOSS_TIER_DROP_PCT : { 1: 3.50, 2: 2.50, 3: 1.80, 4: 1.20 };
        let effPct;
        if (isBoss) {
            effPct = _bossTbl[_rTier] || 1.20;
        } else if (_rMeta && _rMeta.normalExclusiveDrop) {
            effPct = (typeof RELIC_STONE_NORMAL_EXCL_DROP_PCT !== 'undefined') ? RELIC_STONE_NORMAL_EXCL_DROP_PCT : 0.001;
        } else if (_rTier >= 4) {
            return 0; // 🚫 一般怪除專屬特例外絕不掉 T4
        } else {
            effPct = _mobTbl[_rTier] || 0.10;
        }
        if (isBoss) {
            let mk = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
            let isDaily = (typeof isDailyLimitedBossMap === 'function') && isDailyLimitedBossMap(mk);
            let isFixedCd = (typeof isFixedCooldownBossMap === 'function') && isFixedCooldownBossMap(mk);
            if (isDaily || isFixedCd) {
                if (mob && mob._sherine && mob._sherineMad) {
                    effPct = isDaily ? 20 : 10;
                } else if (mob && mob._sherine) {
                    effPct = isDaily ? 10 : 5;
                } else {
                    effPct = isDaily ? 5 : 3.5;
                }
            }
        }
        let sqRelicMult = (typeof egSquadRewardProfile === 'function') ? egSquadRewardProfile(mob).relicDropMult : 1;
        let cfgR = _HARDCORE_DROP_TIER_CFG.hero;
        let wMaxR = isBoss ? cfgR.bossWorldMax : cfgR.mobWorldMax;
        let clampedWorldR = Math.min(wMaxR, Math.max(1, Number(rawWorldMult) || 1));
        return Math.min(1, (effPct * clampedWorldR * sqRelicMult * (relicX2 || 1)) / 100);
    }
    let tier = getDropBalanceGrade(itemId, mob);
    let cfg = _HARDCORE_DROP_TIER_CFG[tier] || _HARDCORE_DROP_TIER_CFG.common;
    let effBase = (pct <= 0.001)
        ? pct
        : Math.min(isBoss ? cfg.bossCapPct : cfg.mobCapPct, pct * (isBoss ? cfg.bossScale : cfg.mobScale));
    let wMax = isBoss ? cfg.bossWorldMax : cfg.mobWorldMax;
    let clampedWorld = Math.min(wMax, Math.max(1, Number(rawWorldMult) || 1));
    return Math.min(1, (effBase * clampedWorld * (relicX2 || 1)) / 100);
}
// 任務道具的主玩家與隊員分流：隊員保留個別試煉進度，但所有實體道具都立即交給隊長背包。
function grantPartyTrialQuestDrop(itemId, cnt) {
    cnt = Math.max(1, Math.floor(Number(cnt) || 1));
    let mainActive = typeof trialItemActive !== 'function' || trialItemActive(itemId);
    let main = false;
    if (mainActive) {
        let gained = gainItem(itemId, cnt);
        main = !!(gained && (gained.cnt || 0) > 0);
    }
    let capped = DB.items[itemId] && DB.items[itemId].maxHold;
    let allies = (!mainActive || !capped) && typeof allyQueueTrialQuestItem === 'function' ? allyQueueTrialQuestItem(itemId, cnt) : [];
    return { main: main, allies: allies || [] };
}
function grantPartyStageQuestDrop(itemId, mainActive, cnt) {
    cnt = Math.max(1, Math.floor(Number(cnt) || 1));
    let main = false;
    if (mainActive) {
        let gained = gainItem(itemId, cnt);
        main = !!(gained && (gained.cnt || 0) > 0);
    }
    let capped = DB.items[itemId] && DB.items[itemId].maxHold;
    let allies = (!mainActive || !capped) && typeof allyQueueStageQuestItem === 'function' ? allyQueueStageQuestItem(itemId, cnt) : [];
    return { main: main, allies: allies || [] };
}
function partyQuestDropSubject(result) {
    let names = (result && result.allies) || [];
    if (result && result.main) return names.length ? `你與隊員 ${names.join('、')}` : '你';
    return names.length ? `隊長（隊員 ${names.join('、')}）` : '你';
}
// 🤝 組隊經驗加成保留：每名未倒地隊友使每位存活成員取得的完整怪物經驗再增加（王族隊長 8%／非王族 4%）。
function partyExpBonusPct() { return 0; }   // 🚫 組隊經驗加成已移除（單人＝組隊）
// ===== 🌅 三段變身頭目（依《日出之國.md》·玉藻→九尾→殺生石）=====
//  怪物欄位 transformTo（下一階 mob id）＋transformHpPct（HP 門檻·預設 0.5）。兩個觸發點：
//  ① js/03 tick：HP 低於門檻即變身；② killMob 頂端攔截：被一擊打到 0 也「不會死亡而是強制變身」（在 vfxKill/經驗/金幣/掉落/擊殺特效之前 return → 中間階段完全不發獎勵）。
//  原槽位換成下一階滿血新物件：uid 新發（動畫引擎視為新怪 → 無 _animSpawned 自動播 spawn 登場動畫）、_born/_bornMs 沿用（保留最早出生鎖敵優先序）、
//  targetIdx 是槽位索引 → 鎖敵自然轉移到新階段；respawn 讀 DB.maps 池（只放第一階）→ 擊殺最終階後重生必回第一階。
function installMobPhaseHpLock(mob) {
    if (!mob || mob._phaseLockInstalled) return;
    let hasNext = !!(mob.transformTo && typeof DB !== 'undefined' && DB.mobs && DB.mobs[mob.transformTo]);
    let nowT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
    let hasShield = (mob._transformShieldUntil || 0) > nowT;
    if (!hasNext && !hasShield) return;
    mob._phaseLockInstalled = true;
    let _hpVal = mob.curHp;
    Object.defineProperty(mob, 'curHp', {
        enumerable: true,
        configurable: true,
        get() { return _hpVal; },
        set(v) {
            let nv = Number(v);
            if (!Number.isFinite(nv)) nv = _hpVal;
            let curT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
            // 🛡️ 變身後 2 秒無敵窗：防止同幀連擊／暴擊／隊友瞬間把新階段直接打穿跳階
            if (this._transformShieldUntil && curT < this._transformShieldUntil && nv < _hpVal) return;
            // 🔒 鎖血門檻：只要仍有下一階段，扣血絕對不會跌破 transformHpPct（副本龍為 25%），並立即標記變身
            if (this.transformTo && !this._dead && typeof DB !== 'undefined' && DB.mobs && DB.mobs[this.transformTo] && nv < _hpVal) {
                let pct = (typeof this.transformHpPct === 'number' && this.transformHpPct > 0) ? this.transformHpPct : 0.25;
                let floor = Math.max(1, Math.ceil((this.hp || 1) * pct));
                if (nv <= floor) {
                    _hpVal = floor;
                    this._needTransform = true;
                    return;
                }
            }
            _hpVal = nv;
        }
    });
}
function doMobTransform(idx) {
    let mob = mapState.mobs[idx];
    if (!mob || mob._dead || !mob.transformTo) return;
    let base = DB.mobs[mob.transformTo];
    if (!base) return;
    mob._needTransform = false;
    // 🎴 v3.5.2 變身中間階不掉卡：整鏈三張卡（玉藻/九尾/殺生石）全由最終階 殺生石 擲中時隨機選一張（js/15 rollCardDrops 的 transformTo 閘＋CARD_CHAIN_BY_FINAL 隨機池）。
    let next = { ...base, curHp: base.hp, uid: uid(), _born: mob._born, _magCd: {}, justHit: false, st: newMobStatus(), _bornMs: mob._bornMs || Date.now(), _justTransformedTick: state.ticks, _transformShieldUntil: state.ticks + 20 };
    mapState.mobs[idx] = next;
    if (typeof applySherineBuff === 'function') { try { applySherineBuff(idx); } catch (e) {} }   // 🔮 審查修：席琳的世界強化跨變身沿用（與 spawnMob/spawnRiftMob 同序·須在 initHardSkin 之前）
    if (base.hard) initHardSkin(next);
    if (typeof egOnMobSpawn === 'function') egOnMobSpawn(next, mapState.current);
    installMobPhaseHpLock(next);   // 🛡️ v4.18z 續裝鎖血＋2 秒變身無敵窗
    logCombat(mob.transformLogText
        ? `<span class="${getMobColor(mob.lv)}">${mob.n}</span> ${mob.transformLogText}！`
        : `<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的身軀迸發妖力——變身為 <span class="${getMobColor(next.lv)} font-bold">${next.n}</span>！`, 'enemy');   // 🐉 v3.7.59 transformLogText＝前一階自訂變身訊息（完整述句·不接次階名：安塔「受到黑龍之力更深的侵蝕而狂暴」／狂怒「陷入瘋狂，完全失去理智」）；未設者維持通用文
    if (typeof vfxBossEntrance === 'function') { try { vfxBossEntrance(next, mob.transformFxText ? { sub: '◈　頭 目 變 身　◈', name: mob.transformFxText } : null); } catch (e) {} }   // 🌅 v3.4.95 變身名條自訂文字（前一階 transformFxText：玉藻「妖狐展現真面目」／九尾「妖狐露出真身」）
    renderMobs(); updateUI();
}
// 💰 一般怪金幣統一曲線：M=20+3L+0.06L²，區間=M×[0.65,1.35]；hard 非頭目×1.25。
// 頭目保留各自已設定的金額；未設定者才回退同級曲線。席琳／恩賜倍率由旗標補回，避免 0/0 資料漏吃倍率。
function monsterGoldRange(mob) {
    let lv = Math.max(1, Number(mob && mob.lv) || 1);
    let mean = 20 + 3 * lv + 0.06 * lv * lv;
    let diffMult = (mob && mob.hard && !mob.boss) ? 1.25 : 1;
    let gMin, gMax;
    let cfgMin = Number(mob && mob.goldMin), cfgMax = Number(mob && mob.goldMax);
    let bossHasConfiguredGold = !!(mob && mob.boss && Number.isFinite(cfgMin) && Number.isFinite(cfgMax) && cfgMin > 0 && cfgMax >= cfgMin);
    if (bossHasConfiguredGold) {
        // spawn 時席琳／恩賜已直接乘入頭目的 goldMin/goldMax，不再重複計算。
        gMin = Math.floor(cfgMin); gMax = Math.floor(cfgMax);
    } else {
        let worldMult = 1;
        if (mob && mob._sherine) worldMult *= mob._sherineMad ? 10 : 5;
        if (mob && mob._grace) worldMult *= 10;
        gMin = Math.round(mean * 0.65 * diffMult * worldMult);
        gMax = Math.round(mean * 1.35 * diffMult * worldMult);
    }
    return { min: Math.max(1, gMin), max: Math.max(Math.max(1, gMin), gMax) };
}
function killMob(idx) {
    let mob = mapState.mobs[idx];
    if (!mob || mob._dead) return;        // 冪等保護：同一隻怪只結算一次獎勵
    if (mob._transformShieldUntil && state.ticks < mob._transformShieldUntil) return;   // 🛡️ v4.18z 變身後 2 秒無敵保護窗，禁止任何來源擊殺
    if (mob._justTransformedTick != null && state.ticks - mob._justTransformedTick <= 5 && mob.curHp > 0) return;   // 🌅 審查修：同一擊內的過時二次 killMob（on-hit 特效先殺→主判定又用舊 target.curHp 呼叫同槽位）→剛變身的滿血新階段不吃這種幽靈擊殺（真死亡 curHp<=0 不受影響）
    if (mob.transformTo && DB.mobs[mob.transformTo]) { doMobTransform(idx); return; }   // 🌅 三段變身：即使 HP=0 也不會死亡而是強制變身（先於 _dead/特效/獎勵）
    let _dLair = (typeof DRAGON_RAID_LAIRS !== 'undefined') ? DRAGON_RAID_LAIRS[mapState.current] : null;
    let _isMultiFinal = !!(typeof ANTHARAS_AREA_MULTI_BOSS !== 'undefined' && ANTHARAS_AREA_MULTI_BOSS[mapState.current]);
    let _multiAllDead = _isMultiFinal && mob.boss && !mapState.mobs.some(m => m && m.boss && !m._dead && m.uid !== mob.uid);
    let _isFinalBossClear = !!(state.antharas && _dLair && (_isMultiFinal ? _multiAllDead : (mob.n === _dLair.finalBossName)));
    if (_isFinalBossClear && typeof antharasClaimDailyClear === 'function') {
        let _antClaim = antharasClaimDailyClear(_dLair.raidKey);
        if (!_antClaim.ok) {
            if (_antClaim.storageError) {
                mob.curHp = 1;
                logSys(`<span class="text-red-400 font-bold">${_dLair.shortName}通關紀錄暫時無法寫入，頭目恢復 1 HP；請再次攻擊重試。</span>`);
                return;
            }
            mob._dead = true; mob.curHp = 0;
            state.antharas = 0; state._dragonRaidKey = null; state._antAdvance = false;
            state._raidMultiSpawned = null; state._raidMultiSpawnedMap = null;
            let _usedNames = (_antClaim.names || []).join('、') || '隊伍中的角色';
            logSys(`<span class="text-amber-300 font-bold">${_usedNames} 今日已完成過${_dLair.shortName}副本，本次不重複結算通關與掉落。</span>`);
            let _retTown = (_dLair.returnTown) || 'town_witon';
            setMapSelectors(_retTown); changeMap(true);
            try { saveGame(); } catch (e) {}
            return;
        }
    }
    mob._dead = true;
    try { vfxKill(mob); } catch(e){}   // ✨ VFX：擊殺粒子爆裂（趁格子 DOM 仍在、重繪前）
    try { playMobKill(mob); } catch(e){}   // 🔊 音效：怪物死亡（依怪名對應專屬死亡音，查無→通用擊殺音）
    if (mob.curHp > 0) mob.curHp = 0;     // 待清算期間不可被當成活目標
    let _kbRoom = !!KING_ROOMS[mapState.current];   // 🔧 軍王之室
    let _kbNoReward = _kbRoom && !mob.boss;                     // 除頭目外（地獄束縛犬）：不給金錢/掉落
    _sherineLootCtx = mob._sherine ? { mad: !!mob._sherineMad } : null;   // 🔮 一般怪祝福率 ×3／×5；頭目由 rollAffixesNew 搭配 _lootMobInfo 固定為 20%／30%
    _tradLootCtx = traditionalActive();   // 🏛️ 傳統模式：本次擊殺掉落的裝備隨機自帶強化值＋抑制施法卷軸（於 _sherineLootCtx 清除處一併關閉）
    _vfxLootCtx = true;   // ✨ VFX：本次擊殺掉落期間→gainItem 對潘朵拉權重=1 物品閃光
    let _sqHqBoost = (mob._sherine && (mob._squadP || 1) > 1)
        ? Math.min(35, Math.round(((mob._squadP || 1) - 1) * 5)) : 0;
    _lootMobInfo = {
        n: mob.n,
        lv: mob.lv,
        boss: !!mob.boss,
        sherine: !!mob._sherine,
        sherineMad: !!(mob._sherine && mob._sherineMad),
        squadP: mob._squadP || 1,
        squadQualityBoostPct: _sqHqBoost + (mob.boss ? 8 : 0) + (mob._sherine ? (mob._sherineMad ? 12 : 6) : 0)
    };   // 🐾 v4.51 擊殺掉落來源（BOSS +8%／席琳 +6%／瘋狂席琳 +12%／席琳組隊 +5%/人，總上限 55%）
    // 🩹 v3.3.25 擊殺／掉落訊息一律歸「玩家」來源：寵物/召喚/傭兵補刀時 _combatSrc 為 'pet'/'summon'/'mercenary'，
    //   killMob 的「擊敗了…」與 gainItem 掉落訊息若繼承該來源，會被戰鬥日誌「來源過濾」隱藏 → 玩家把該來源關掉時，
    //   頭目被寵物/召喚補刀致死看起來就像「無訊息直接消失、又沒掉落」。擊殺是全隊事件，強制以 'player' 記錄（不影響 DPS，
    //   傷害於呼叫端已結算）。finally 還原原來源，避免污染呼叫端後續（如寵物/召喚 tick 的 _dps 歸屬）。
    let _svKillSrc = _combatSrc; _combatSrc = 'player';
    try {
    if (typeof pvpOnKillMob === 'function') pvpOnKillMob(mob);
    if (typeof storyOnMobKilled === 'function') storyOnMobKilled(mob);   // 📜 v4.15 主線擊殺計數＆劇情頭目勝利判定
    if (typeof necroBookOnKill === 'function') necroBookOnKill(mob);   // 🏺 v3.8.12 死靈之書：全隊1%回復＋骷髏復生（建築由函式內排除）
    if(typeof auditTrackKill === 'function') auditTrackKill(mob);   // 統計：累計經驗/擊殺
    // 🔧 轉場建築（往上層的樓梯 / 遺忘之島傳送門）：擊敗即進入下一層/島，不顯示「擊敗了…」戰鬥訊息（race 建築且 noAutoTeleport，排除攻城塔/城門）
    let _hideKillMsg = (mob.race === '建築' && mob.noAutoTeleport);
    if(!_hideKillMsg) logCombat(`擊敗了 <span class="${getMobColor(mob.lv)}">${mob.n}</span>！`, 'player-heavy');  // 👈 新增
    // 🤝 v3.7.62 組隊經驗不再拆分：主玩家、每名未倒地傭兵、每隻未倒地寵物各取得完整經驗；v4.50 席琳(半額)／瘋狂席琳(全額)組隊獎勵。
    let _sqRew = (typeof egSquadRewardProfile === 'function') ? egSquadRewardProfile(mob) : { expBonusPct: 0, goldBonusPct: 0, relicDropMult: 1, bossShardBonus: 0, bossExtraRollChance: 0 };
    let _expEach = mob.exp * (1 + (partyExpBonusPct() + (_sqRew.expBonusPct || 0)) / 100);
    let _fGrowthMult = (player.skills && player.skills.includes('sk_fencer_growth')) ? 1.10 : 1;   // ⚔️ 劍士【成長】被動：狩獵經驗值 +10%
    let _utExpPct = (player._utCrossExpPct || 0) + ((player._utEyeWhiteUntil || 0) > state.ticks ? 30 : 0);   // ✝️👁️ v4.1 魔神的十字架＋銀白魔眼（v4.33 已移除覺醒英雄變形卷軸 +5% 經驗加成）
    let _rsExpPct = (player._rsCombat && player._rsCombat.nums && player._rsCombat.nums.bonusExpPct > 0) ? Math.min(35, player._rsCombat.nums.bonusExpPct) : 0;   // 🍀 v4.57 T1/T2 遺物石啟靈經驗加成（上限 +35%）
    let _petExpGain = Math.floor(_expEach * (1 + (dollFieldVal('expBonus') + _utExpPct + _rsExpPct) / 100));   // 🐾 每隻存活寵物各得完整玩家份額；玩家滿等不影響養寵
    let _plunderExpP = (!player.classicMode && player._setPlunder3) ? 1.20 : 1;   // 💰 掠奪 3/5：狩獵獲得經驗值 +20%
    let _playerExpGain = Math.floor(_petExpGain * _fGrowthMult * _plunderExpP * getExpGainMult(player.lv));   // ⚠️v3.0.82 經典×0.5 已移除；Lv100 玩家自身仍不獲得經驗
    player.exp += _playerExpGain;
    checkLvUp();
    // 🐾 寵物經驗：每隻未倒地出戰寵物各得完整份額；不受玩家 Lv100 經驗封頂影響（升級需求＝玩家表 1/10）
    if (typeof petsGainExp === 'function') petsGainExp(_petExpGain);
    // 🤝 協力傭兵各得完整份額（以自身等級計 getExpGainMult·滿等歸0·不減其他人）。
    if (player.allies && player.allies.length && mob.exp) {
        let _anyAllyLeveled = false;
        const _runAllyExpLoop = () => {
            player.allies.forEach(a => {
                if (!a || a._downed || a._benched) return;
                let _aGrowth = (a.skills && a.skills.includes('sk_fencer_growth')) ? 1.10 : 1;
                let _aPlunderExp = (!player.classicMode && !a.classicMode && a._setPlunder3) ? 1.20 : 1;   // 💰 掠奪 3/5（傭兵）：狩獵經驗值 +20%
                let _gain = Math.floor(_expEach * _aGrowth * _aPlunderExp * getExpGainMult(a.lv || 1));
                if (_gain <= 0) return;
                a.exp = (a.exp || 0) + _gain;
                a._expGained = (a._expGained || 0) + _gain;
                let _up = 0;
                while ((a.lv || 1) < 100 && a.exp >= getExpReq(a.lv)) { a.exp -= getExpReq(a.lv); a.lv++; if (a.lv >= 50) a.bonus = (a.bonus || 0) + 1; _up++; }   // 比照 checkLvUp 升級曲線
                if ((a.lv || 1) >= 100) a.exp = 0;
                if (_up > 0) {
                    _anyAllyLeveled = true;
                    try { if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); } catch (e) {}
                    logCombat(`<span class="text-yellow-300 font-bold">協力傭兵 ${a._allyName} 升級了！目前 Lv.${a.lv}</span>`, 'mercenary');
                }
            });
        };
        if (typeof withBatchedAllyCalcStats === 'function') withBatchedAllyCalcStats(_runAllyExpLoop);
        else _runAllyExpLoop();
        if (_anyAllyLeveled) { try { renderSquadPanel(); } catch (e) {} }
    }
    let _goldDropRate = mob.boss ? 1 : 0.7;   // 💰 一般怪 70%；頭目 100%
    if (!_kbNoReward && !mob.noGold && Math.random() < _goldDropRate) {
        let _goldRange = monsterGoldRange(mob);
        let g = _goldRange.min + Math.floor(Math.random() * (_goldRange.max - _goldRange.min + 1));
        g = Math.max(1, Math.floor(g * (0.9 + Math.random() * 0.2)));   // 💰 最終金額額外浮動 −10%～+10%
        // ⚠️v3.0.82 經典模式金幣÷2 已移除（一般＝經典；歷次：×1/10 → ×1/3 → ×1/2 → ×1）
        let _rsGoldPct = (player._rsCombat && player._rsCombat.nums && player._rsCombat.nums.bonusGoldPct > 0) ? Math.min(60, player._rsCombat.nums.bonusGoldPct) : 0;   // 🍀 v4.57 T1/T2 遺物石啟靈金幣加成（上限 +60%）
        g = Math.floor(g * (1 + (dollFieldVal('goldBonus') + _rsGoldPct) / 100) * partyRewardMult() * (1 + (_sqRew.goldBonusPct || 0) / 100) * ((!player.classicMode && player._setPlunder3) ? 1.30 : 1));   // 🪆 娃娃＋遺物石加成＋瘋狂席琳組隊金幣加成＋💰掠奪3/5金幣+30%
        player.gold += g;
        // 🔧 金幣不再逐殺輸出於系統日誌；改由 gameLoop 累積、flushAwaySummary 以「掛機期間獲得總金幣」統一顯示。

    }
    // 🦴 v3.1.71 用戶要求：取消「怪物直接掉落席琳遺骸」——遺骸唯一取得管道＝席琳結晶（NPC 伊奧兌換）／菈克希絲拆分舊詞綴裝備。
    //    原掉落機率公式已移轉到下方「席琳結晶」掉落（見該區塊）。
    // 🐾 v3.2.17 誘捕捕捉：身上有對應誘捕狀態且擊殺對應動物 → 寵物保管獲得基本等級寵物並失去該狀態
    //   （舊「肉→taming→項圈」與「屬性怪掉舊進化果實」已隨項圈系統移除；新進化果實改由亞丁諾斯製作）
    if (typeof petCaptureOnKill === 'function') petCaptureOnKill(mob);
    // 🗡️ 吉爾塔斯之劍：任意擊殺後 10 秒內依主玩家邪惡值取得額外傷害（滿邪惡 +10；傷害端＝js/03 getPhysicalDmg／js/06 傭兵普攻）
    if (player.eq && player.eq.wpn && player.eq.wpn.id === 'wpn_giltas_sword') player._giltasFuryUntil = state.ticks + 100;
    if (player.allies && player.allies.length) player.allies.forEach(a => { if (a && !a._downed && a.eq && a.eq.wpn && a.eq.wpn.id === 'wpn_giltas_sword') a._giltasFuryUntil = state.ticks + 100; });
    // 🏺 v3.5.27 食屍鬼的啃食面容：擊殺敵人時恢復 30 HP（玩家與傭兵各自看自己的頭盔·比照吉爾塔斯之劍擊殺掛點）
    if (player.eq && player.eq.helm && (DB.items[player.eq.helm.id] || {}).killHealHp && !player.dead && player.hp > 0) player.hp = Math.min(player.mhp, player.hp + DB.items[player.eq.helm.id].killHealHp);
    if (player.allies && player.allies.length) player.allies.forEach(a => { if (a && !a._downed && a.eq && a.eq.helm && (DB.items[a.eq.helm.id] || {}).killHealHp) a.curHp = Math.min(a.mhp || 1, (a.curHp || 0) + DB.items[a.eq.helm.id].killHealHp); });
    if (typeof rsOnKill === 'function') rsOnKill(mob);   // 💎 v7.0 遺物石擊殺回血／死靈之書全隊回復
    // 💰 掠奪 5/5：擊殺敵人立即回復 3% 最大 HP 與 3% 最大 MP（玩家＋傭兵各自結算）
    if (!player.classicMode && player._setPlunder5 && !player.dead && player.hp > 0) {
        player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor((player.mhp || 1) * 0.03)));
        player.mp = Math.min(player.mmp, player.mp + Math.max(1, Math.floor((player.mmp || 0) * 0.03)));
    }
    if (!player.classicMode && player.allies && player.allies.length) player.allies.forEach(a => {
        if (a && !a._downed && !a.classicMode && a._setPlunder5 && (a.curHp || 0) > 0) {
            a.curHp = Math.min(a.mhp || 1, (a.curHp || 0) + Math.max(1, Math.floor((a.mhp || 1) * 0.03)));
            a.mp = Math.min(a.mmp || 0, (a.mp || 0) + Math.max(1, Math.floor((a.mmp || 0) * 0.03)));
        }
    });
    // 🪄 吉爾塔斯魔杖：任意擊殺後 10 秒內依主玩家邪惡值取得額外魔法點數（滿邪惡 +20）；再次擊殺刷新時間。
    let _giltasWandTriggered = [];
    if (player.eq && player.eq.wpn && player.eq.wpn.id === 'wpn_giltas_wand') { player._giltasWandFuryUntil = state.ticks + 100; _giltasWandTriggered.push(player); }
    if (player.allies && player.allies.length) player.allies.forEach(a => { if (a && !a._downed && a.eq && a.eq.wpn && a.eq.wpn.id === 'wpn_giltas_wand') { a._giltasWandFuryUntil = state.ticks + 100; _giltasWandTriggered.push(a); } });
    if (_giltasWandTriggered.length) {
        const _runGiltasWandRecompute = () => {
            _giltasWandTriggered.forEach(a => {
                if (a !== player && typeof _allyLevelRecompute === 'function') {
                    try { _allyLevelRecompute(a, { skipPlayerCalc: true }); } catch (e) {}
                }
            });
            if (typeof _requestPlayerCalcStats === 'function') _requestPlayerCalcStats(false);
            else if (typeof calcStats === 'function') calcStats();
        };
        if (typeof withBatchedAllyCalcStats === 'function') withBatchedAllyCalcStats(_runGiltasWandRecompute);
        else _runGiltasWandRecompute();
    }

    // ✦ 王魂傳奇擊殺觸發：【冥皇處決】處決狂熱／【百鬼收割】魂印堆疊
    if (!player.dead && player.eq && player.eq.wpn) {
        let _kwDef = DB.items[player.eq.wpn.id];
        let _kwKey = (_kwDef && _kwDef.bossLegendPower) ? _kwDef.bossLegendPower.key : '';
        if (_kwKey === 'emperor_execute') {
            player._emperorFrenzyUntil = state.ticks + 60;
            calcStats();
            logCombat('<span class="font-bold text-rose-300">✦【冥皇處決】</span>擊殺觸發處決狂熱！（攻速+35%、近戰爆擊率+20%，6秒）', 'player-special');
        } else if (_kwKey === 'bone_harvest') {
            player._boneHarvest = Math.min(10, (player._boneHarvest || 0) + 1);
            player._boneHarvestUntil = state.ticks + 150;
            calcStats();
            logCombat(`<span class="font-bold text-amber-300">✦【百鬼收割】</span>收割魂印（${player._boneHarvest}/10 層，傷害+${player._boneHarvest * 5}%、攻速+${player._boneHarvest * 2}%）。`, 'player-special');
        }
    }
    // ✦ 山羊惡魔的雙足【深淵主宰】：擊殺任意頭目獲得 60 秒全屬性+5、全傷害+15%
    if (!player.dead && mob.boss && typeof hasBossPower === 'function' && hasBossPower(player, 'goat_ambush')) {
        player._abyssDominionUntil = state.ticks + 600;
        calcStats();
        logCombat('<span class="font-bold" style="color:#f472b6;text-shadow:0 0 6px #db2777;">✦【深淵踏步・深淵主宰】</span>擊殺頭目！獲得 60 秒六圍全屬性 +5、全傷害 +15%！', 'player-special');
    }

    // === 🔧 卡瑞：擊殺後扣除四樣任務道具各一個 ===
    if (mob.n === '卡瑞') {
        ['item_dragon_claw', 'item_lizard_horn', 'item_crystal_ball', 'item_orc_amulet'].forEach(q => {
            let st = player.inv.find(i => i.id === q && i.cnt > 0);
            if (st) st.cnt--;
        });
        player.inv = player.inv.filter(i => i.cnt == null || i.cnt > 0);   // ⚠️ null-safe：cnt 未定義的舊存檔物品不得被當成 0 而靜默刪除
        logSys('<span class="text-amber-300 font-bold">封印之物失去了力量：</span><span class="text-amber-200">飛龍的爪子、蜥蜴的角、水晶球、妖魔戰士護身符 各消耗了 1 個。</span>');
    }

    // === 🏅 精通任務：接取後擊敗職業對應頭目必得「精通之證」（身上已有一枚則不再掉落）===
    if (player.masteryQuest === 'active' && MASTERY_DATA[player.cls] && mob.n === MASTERY_DATA[player.cls].boss
        && !player.inv.some(i => i.id === 'item_mastery_proof')) {
        gainItem('item_mastery_proof', 1);
        logSys('<span class="text-amber-300 font-bold">✦ 你從強敵的殘骸中拾起了「精通之證」——回威頓村找漢吧。</span>');
    }

    // === 🔥 50級試煉條件掉落 ===
    { let main = player.cls === 'knight' && player.trialStage === 1 && mob.n === '黑暗妖精將軍' && !player.inv.some(i => i.id === 'item_dantes_letter');
      let ally = mob.n === '黑暗妖精將軍' && typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive('item_dantes_letter');
      if ((main || ally) && Math.random() < partyDropRate(0.01)) { let got = grantPartyStageQuestDrop('item_dantes_letter', main); if (got.main || got.allies.length) logSys(`<span class="text-amber-300 font-bold">✦ ${partyQuestDropSubject(got)}取得了 丹特斯的召書。</span>`); } }
    { let main = player.cls === 'elf' && player.trialStage === 1 && mob.n === '巨大兵蟻' && !player.inv.some(i => i.id === 'item_ancient_book');
      let ally = mob.n === '巨大兵蟻' && typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive('item_ancient_book');
      if ((main || ally) && Math.random() < partyDropRate(0.01)) { let got = grantPartyStageQuestDrop('item_ancient_book', main); if (got.main || got.allies.length) logSys(`<span class="text-amber-300 font-bold">✦ ${partyQuestDropSubject(got)}取得了 古代黑妖之秘笈。</span>`); } }
    { let main = player.cls === 'dark' && player.trialStage === 1 && mob.n === '黑暗棲林者' && !player.inv.some(i => i.id === 'item_chaos_key');
      let ally = mob.n === '黑暗棲林者' && typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive('item_chaos_key');
      if ((main || ally) && Math.random() < partyDropRate(0.01)) { let got = grantPartyStageQuestDrop('item_chaos_key', main); if (got.main || got.allies.length) logSys(`<span class="text-amber-300 font-bold">✦ ${partyQuestDropSubject(got)}取得了 混沌鑰匙。</span>`); } }
    { let main = player.cls === 'royal' && player.trialStage === 1 && mob.n === '小惡魔' && !player.inv.some(i => i.id === 'item_royal_order');
      let ally = mob.n === '小惡魔' && typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive('item_royal_order');
      if ((main || ally) && Math.random() < partyDropRate(0.01)) { let got = grantPartyStageQuestDrop('item_royal_order', main); if (got.main || got.allies.length) logSys(`<span class="text-amber-300 font-bold">✦ ${partyQuestDropSubject(got)}取得了 調職命令書。</span>`); } }   // 👑 王族 50 級試煉（唯一，不受經典掉率影響，與其他職業一致）
    { let main = player.cls === 'knight' && player.trialStage === 2 && mapState.current === 'elf_grave' && (player.inv || []).reduce((s, i) => s + (i.id === 'item_elf_whisper' ? (i.cnt || 0) : 0), 0) < 10;
      let ally = mapState.current === 'elf_grave' && typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive('item_elf_whisper');
      if ((main || ally) && Math.random() < partyDropRate(0.01)) { let got = grantPartyStageQuestDrop('item_elf_whisper', main); if (got.main || got.allies.length) logSys(`<span class="text-amber-300 font-bold">✦ ${partyQuestDropSubject(got)}拾起了 精靈的私語。</span>`); } }   // 已持有 10 個則不再掉落（含鎖定件）
    if (mob.n === '魔族暗殺團') {
        { let main = player.cls === 'elf' && player.trialStage === 2 && !player.inv.some(i => i.id === 'item_sealed_intel'); let ally = typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive('item_sealed_intel'); if (main || ally) { let got = grantPartyStageQuestDrop('item_sealed_intel', main); if (got.main || got.allies.length) logSys(`<span class="text-amber-300 font-bold">✦ ${partyQuestDropSubject(got)}從魔族暗殺團身上取得了 密封的情報書。</span>`); } }
        { let main = player.cls === 'mage' && player.trialStage === 1 && !player.inv.some(i => i.id === 'item_spy_report'); let ally = typeof allyStageQuestItemActive === 'function' && allyStageQuestItemActive('item_spy_report'); if (main || ally) { let got = grantPartyStageQuestDrop('item_spy_report', main); if (got.main || got.allies.length) logSys(`<span class="text-amber-300 font-bold">✦ ${partyQuestDropSubject(got)}從魔族暗殺團身上取得了 間諜報告書。</span>`); } }
    }

    // === 🔥 炎魔友好度（隱藏值）：於魔族神殿擊殺任意敵人 +1（用於解鎖炎魔謁見所；需先完成 50 級試煉才能進入魔族神殿） ===
    if (mapState.current === 'demon_temple') player.flameAffinity = (player.flameAffinity || 0) + 1;

    // === 攻城敵人：1% 機率額外掉落一件「攜帶物」（抽法同潘朵拉，裝備可能已強化）===
    if (mob.siegeEnemy && !mob.trollPlayer && !mob.siegeV2) pledgeBonusDrop(mob);   // 城戰 V2 守軍由城戰獎勵系統結算，不沿用 V1 的 1% 攜帶物掉落
    if (mob.trollPlayer) {   // 😤 v3.5.59 白目玩家：擊殺→仇恨解除；10% 裝備掉落（經驗/金幣 0）
        if (!mob._siegePlayer && player.trollPlayers) player.trollPlayers = player.trollPlayers.filter(t => t && t.n !== mob.n);
        if (!mob._siegePlayer && typeof pvpReleaseAlignLock === 'function') pvpReleaseAlignLock(mob.n);
        logSys(`<span class="text-amber-300 font-bold">你擊敗了 ${_trollDefeatNameHtml(mob)}，${_trollDefeatEnding()}</span>`);
        pledgeBonusDrop(mob, (typeof playerNpcDropRate === 'function') ? playerNpcDropRate(mob) : 0.10);   // ⚖️ v3.6.16 噴裝率依該 NPC 性向值 10%~3%（越邪惡越高·js/04 playerNpcDropRate）
        if (typeof playerNpcRelicDrop === 'function') playerNpcRelicDrop(mob);   // 🏺 v3.6.11 玩家 NPC 額外 0.001% 掉落隨機遺物（獨立判定·不排擠上方 10% 攜帶物）
    }

    // === 🐉 v3.7.56 四大龍：擊敗各有 10% 機率掉落「頑皮幼龍蛋」／「淘氣幼龍蛋」（兩顆獨立判定・不受經典掉率影響・可重複取得）===
    if (['安塔瑞斯', '法利昂', '巴拉卡斯', '林德拜爾'].includes(mob.n)) {
        if (Math.random() < partyDropRate(0.10)) {
            gainItem('item_dragon_egg', 1);
            logSys('<span class="text-amber-300 font-bold">✦ 你從巨龍的殘骸中拾起了一顆「頑皮幼龍蛋」——它似乎在呼喚著什麼……</span>');
        }
        if (Math.random() < partyDropRate(0.10)) {
            gainItem('item_dragon_egg2', 1);
            logSys('<span class="text-sky-300 font-bold">✦ 你從巨龍的殘骸中拾起了一顆「淘氣幼龍蛋」——蛋殼裡傳來調皮的騷動……</span>');
        }
    }

    // === 怪物專屬掉落（依「怪物掉落資料.md」）：每樣物品各自獨立判定一次 ===
    // 🐉 v4.59d 四大龍（安塔瑞斯／法利昂／林德拜爾／巴拉卡斯）7 種器官改走「通關必抽器官池（不重複隨機給：一般 1～3／席琳 2～4／瘋狂 3～5）」，取消原 3.5% 各自獨立骰（心臟維持獨立稀有掉落；不吃 _grace 倍率）
    let _organPools = (typeof FOUR_DRAGON_ORGAN_POOLS !== 'undefined') ? FOUR_DRAGON_ORGAN_POOLS : null;
    let _organPool = (!_kbNoReward && _organPools && _organPools[mob.n]) ? _organPools[mob.n] : null;
    let _organPoolSet = _organPool ? new Set(_organPool) : null;
    let dropList = _kbNoReward ? [] : (MOB_DROPS[mob.n] || []);   // 🔧 魔獸軍王之室：除頭目外不掉落物品
    let _dropBase = (mob._grace ? 5 : (mob._sherine ? (mob._sherineMad ? 5 : 3) : 1));   // 🔮 席琳的世界 ×3（瘋狂×5）／恩賜怪 ×5（無組隊疊乘）
    let _dropMult = _dropBase * classicDropMult();
    let _rollMobDropsOnce = () => {
        dropList.forEach(entry => {
            let itemId = entry[0];
            let ratePct = entry[1];               // 機率(%)
            if(!DB.items[itemId]) return;          // 該物品不存在於資料庫則略過
            if(_organPoolSet && _organPoolSet.has(itemId)) return;   // 🐉 四大龍 7 種器官改由下方器官池統一抽出 1～3 個
            if(itemId === 'sherine_crystal' && !mob._sherine) return;                       // 🔮 席琳結晶僅限開啟席琳世界掉落
            if(itemId === 'sherine_crystal_relic' && !(mob._sherine && mob._sherineMad)) return; // 🏺 遺物席琳結晶僅限開啟瘋狂席琳世界掉落
            if(typeof isWorldDropAllowed === 'function' && !isWorldDropAllowed(itemId, !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(player && player.classicMode))) return;   // 🌍 v4.62.1 三世界神話掉落分流（一般過渡／席琳神話材料／瘋狂關鍵核心與神話成品）
            if(trialDropBlocked(itemId)) return;   // 🔒 試煉兌換道具：僅本職擊殺才掉＋🔥 v3.0.78 須已接取對應試煉且未達需求數量
            if (typeof trialForced100 === 'function' && trialForced100(itemId)) { grantPartyTrialQuestDrop(itemId, 1); return; }   // 🔥 接取制試煉道具：通過閘門後 100% 掉落
            let _clMult = (mob.n === '卡瑞' && itemId === 'wpn_dragonslayer') ? 1 : trialItemDropMult(itemId);
            let _relicX2 = (DB.items[itemId].relic && typeof mainPlayerHasEquippedEffect === 'function' && mainPlayerHasEquippedEffect('relicDropX2')) ? 2 : 1;   // 幸運暴走兔腳只讀主操作玩家裝備
            let _wgDrop = (typeof worldWeaponDropRateMult === 'function') ? worldWeaponDropRateMult(itemId, !!mob._sherine, !!(mob._sherine && mob._sherineMad)) : 1;
            let _plunderDrop = (!player.classicMode && player._setPlunder5 && ratePct < 100) ? 1.25 : 1;
            let _rsDropPct = (ratePct < 100 && player._rsCombat && player._rsCombat.nums && player._rsCombat.nums.bonusDropPct > 0) ? Math.min(20, player._rsCombat.nums.bonusDropPct) : 0;   // 🍀 v4.57 T1/T2 遺物石尋寶直覺（上限 +20% 相對倍率）
            let _rsDropMult = _rsDropPct > 0 ? (1 + _rsDropPct / 100) : 1;
            let _finalDropChance = Math.min(1, calcHardcoreGradedDropRate(itemId, ratePct, mob, _dropBase * _clMult * _wgDrop * _plunderDrop, _relicX2) * _rsDropMult);
            if(Math.random() < _finalDropChance) gainItem(itemId, 1);
        });
    };
    _rollMobDropsOnce();
    if (_organPool) {
        // 🐉 v4.59d 四大龍通關必抽器官池（從 7 種不重複隨機抽出）：一般世界 1～3 個／普通席琳 2～4 個／瘋狂席琳 3～5 個
        let _orgMin = mob._sherine ? (mob._sherineMad ? 3 : 2) : 1;
        let _pickCnt = _orgMin + Math.floor(Math.random() * 3);
        let _poolCopy = _organPool.slice();
        for (let _oi = _poolCopy.length - 1; _oi > 0; _oi--) {
            let _oj = Math.floor(Math.random() * (_oi + 1));
            let _tmp = _poolCopy[_oi]; _poolCopy[_oi] = _poolCopy[_oj]; _poolCopy[_oj] = _tmp;
        }
        _poolCopy.slice(0, _pickCnt).forEach(oid => { if (DB.items[oid]) gainItem(oid, 1); });
    }
    // 👑 v4.50 瘋狂席琳組隊 BOSS 額外獎勵：保底遺物碎片＋P≥4 機率額外戰利品重骰
    if (!_kbNoReward && _sqRew.bossShardBonus > 0 && DB.items['item_relic_shard']) {
        gainItem('item_relic_shard', _sqRew.bossShardBonus);
        if (!state.ff) logSys(`<span class="text-fuchsia-300 font-bold">💎【瘋狂席琳・組隊保底】</span>討伐 ${mob.n}（隊伍×${mob._squadP}）額外獲得 <b>遺物碎片 ×${_sqRew.bossShardBonus}</b>！`);
    }
    if (!_kbNoReward && _sqRew.bossExtraRollChance > 0 && dropList.length > 0 && Math.random() < _sqRew.bossExtraRollChance) {
        if (!state.ff) logSys(`<span class="text-amber-300 font-bold">👑【瘋狂席琳・組隊額外戰利品】</span>隊伍協力討伐 ${mob.n} 觸發額外掉落判定！`);
        _rollMobDropsOnce();
    }

    // === 🔧 萬能藥稀有掉落：等級 40 以上、非血盟。一般敵人 0.01%；頭目 1%（排除夢幻之島頭目），擊殺後隨機掉落 6 種萬能藥之一 ===
    if (!_kbNoReward && !mob.siegeV2 && (mob.lv || 0) >= 40 && mob.race !== '血盟') {   // 🗝️ 軍王之室小怪／城戰 V2 守軍不進萬能藥掉落
        let _panRate = (mob.boss ? (mapState.current === 'dream_island' ? 0 : 0.01) : 0.0001) * ((!player.classicMode && player._setPlunder5) ? 1.25 : 1);   // 頭目 1%（夢幻之島頭目除外）／一般敵人 0.01%（掠奪5×1.25）
        if (_panRate > 0 && Math.random() < partyDropRate(_panRate * classicDropMult())) {
            const _PANACEA = ['panacea_str', 'panacea_dex', 'panacea_con', 'panacea_int', 'panacea_wis', 'panacea_cha'];
            let _pid = _PANACEA[Math.floor(Math.random() * _PANACEA.length)];
            gainItem(_pid, 1);
            logSys(`<span class="text-pink-300 font-bold">✦ 罕見掉落！</span>你獲得了 <span class="text-pink-300 font-bold">${DB.items[_pid].n}</span>。`);
        }
    }

    // === 🔧 黑魔石掉落（黑暗妖精素材）：沉默洞穴周邊固定掉落（提煉魔石提高）；其餘野外/地監需學提煉魔石才掉（攻城區不掉）===
    {
        // 隊伍被動：在場且未倒地的黑暗妖精傭兵學會提煉魔石時，隊長同樣取得黑魔石掉落效果。
        let _refine = player.skills.includes('sk_dark_refine')
            || (player.allies || []).some(a => a && !a._downed && (a.curHp || 0) > 0
                && a.cls === 'dark' && a.skills && a.skills.includes('sk_dark_refine'));
        let _cdm = classicDropMult();   // 恆 1（經典與一般同掉率）；保留呼叫與其他掉落點同管線
        if (mapState.current === 'silent_outer') {
            if (Math.random() < partyDropRate((_refine ? 0.30 : 0.20) * _cdm)) gainItem('mat_blackstone2', 1);
            if (Math.random() < partyDropRate((_refine ? 0.15 : 0.10) * _cdm)) gainItem('mat_blackstone3', 1);
        } else if (_refine && typeof mapCategoryOf === 'function' && ['wild','dungeon'].includes(mapCategoryOf(mapState.current))) {   // 🔧 野外＋地監均可掉（攻城區不掉）
            if (Math.random() < partyDropRate(0.01 * _cdm))  gainItem('mat_blackstone2', 1);
            if (Math.random() < partyDropRate(0.005 * _cdm)) gainItem('mat_blackstone3', 1);
            if (Math.random() < partyDropRate(0.001 * _cdm)) gainItem('mat_blackstone4', 1);
        }
    }
    // === 🔧 銀礦石（mat_silverore）已於 v4.61.16 移入 MOB_DROPS（石頭/鋼鐵高崙 15%、侏儒/侏儒戰士/黑騎士/哈柏哥布林/蜥蜴人 8%），由標準掉落流程統一結算 ===
    // === 🏛️ 聖地遺物掉落：持有死亡騎士之印記、於拉斯塔巴德區域擊敗任何怪物，0.1% 機率獲得（製作長老之室武器秘笈用） ===
    if (!_kbNoReward && player.inv.some(i => i.id === 'item_dk_insignia') && typeof mapRegionOf === 'function' && mapRegionOf(mapState.current) === 'rastabad') {   // 🗝️ 軍王之室屬 rastabad 地區→小怪必須排除，否則成為無限刷聖地遺物點
        if (Math.random() < partyDropRate(0.001 * classicDropMult())) gainItem('mat_holy_relic', 1);
    }
    // === 🔧 黑暗妖精武器掉落 ===
    { let _dwd = (typeof DARK_WEAPON_DROPS !== 'undefined') ? DARK_WEAPON_DROPS[mob.n] : null;
      if (_dwd && !_kbNoReward) _dwd.forEach(e => { if (typeof isWorldDropAllowed === 'function' && !isWorldDropAllowed(e[0], !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(player && player.classicMode))) return; let _wm = (typeof worldWeaponDropRateMult === 'function') ? worldWeaponDropRateMult(e[0], !!mob._sherine, !!(mob._sherine && mob._sherineMad)) : 1; if (DB.items[e[0]] && Math.random() < calcHardcoreGradedDropRate(e[0], e[1], mob, _dropMult * _wm, 1)) gainItem(e[0], 1); }); }
    // === 🔧 三階黑暗精靈水晶掉落 ===
    { let _dcd = (typeof DARK_CRYSTAL_DROPS !== 'undefined') ? DARK_CRYSTAL_DROPS[mob.n] : null;
      if (_dcd && !_kbNoReward) _dcd.forEach(e => { if (DB.items[e[0]] && Math.random() < calcHardcoreGradedDropRate(e[0], e[1], mob, _dropMult, 1)) gainItem(e[0], 1); }); }
    // === 🐉 龍騎士掉落（任務道具／書板／鎖鏈劍）===
    { let _drd = (typeof DRAGON_DROPS !== 'undefined') ? DRAGON_DROPS[mob.n] : null;
      if (_drd && !_kbNoReward) _drd.forEach(e => { if (!DB.items[e[0]] || trialDropBlocked(e[0])) return;
          if (typeof isWorldDropAllowed === 'function' && !isWorldDropAllowed(e[0], !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(player && player.classicMode))) return;
          if (typeof trialForced100 === 'function' && trialForced100(e[0])) { grantPartyTrialQuestDrop(e[0], 1); return; }
          let _wm = (typeof worldWeaponDropRateMult === 'function') ? worldWeaponDropRateMult(e[0], !!mob._sherine, !!(mob._sherine && mob._sherineMad)) : 1;
          if (Math.random() < calcHardcoreGradedDropRate(e[0], e[1], mob, _dropBase * trialItemDropMult(e[0]) * _wm, 1)) gainItem(e[0], 1); }); }
    // === ⚔️ 戰士技能印記掉落（全職可掉·僅戰士可學）===
    { let _wrd = (typeof WARRIOR_DROPS !== 'undefined') ? WARRIOR_DROPS[mob.n] : null;
      if (_wrd && !_kbNoReward) _wrd.forEach(e => { if (!DB.items[e[0]] || trialDropBlocked(e[0])) return;
          if (typeof isWorldDropAllowed === 'function' && !isWorldDropAllowed(e[0], !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(player && player.classicMode))) return;
          if (typeof trialForced100 === 'function' && trialForced100(e[0])) { grantPartyTrialQuestDrop(e[0], 1); return; }
          let _wm = (typeof worldWeaponDropRateMult === 'function') ? worldWeaponDropRateMult(e[0], !!mob._sherine, !!(mob._sherine && mob._sherineMad)) : 1;
          if (Math.random() < calcHardcoreGradedDropRate(e[0], e[1], mob, _dropMult * _wm, 1)) gainItem(e[0], 1); }); }
    // === ⚔️ 劍士之書／專屬劍／試煉道具掉落（全職可掉·試煉吃接取制閘門）===
    { let _fcd = (typeof FENCER_DROPS !== 'undefined') ? FENCER_DROPS[mob.n] : null;
      if (_fcd && !_kbNoReward) _fcd.forEach(e => { if (!DB.items[e[0]] || trialDropBlocked(e[0])) return;
          if (typeof isWorldDropAllowed === 'function' && !isWorldDropAllowed(e[0], !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(player && player.classicMode))) return;
          if (typeof trialForced100 === 'function' && trialForced100(e[0])) { grantPartyTrialQuestDrop(e[0], 1); return; }
          let _wm = (typeof worldWeaponDropRateMult === 'function') ? worldWeaponDropRateMult(e[0], !!mob._sherine, !!(mob._sherine && mob._sherineMad)) : 1;
          if (Math.random() < calcHardcoreGradedDropRate(e[0], e[1], mob, _dropMult * _wm, 1)) gainItem(e[0], 1); }); }
    // 🔮 記憶水晶掉落（幻術士法術書·全職可掉，獨立 roll·與 MOB_DROPS 並存）
    { let _memd = (typeof MEM_DROPS !== 'undefined') ? MEM_DROPS[mob.n] : null;
      if (_memd && !_kbNoReward) _memd.forEach(e => { if (DB.items[e[0]] && Math.random() < calcHardcoreGradedDropRate(e[0], e[1], mob, _dropMult, 1)) gainItem(e[0], 1); }); }
    // 🎴 卡片掉落（血盟標籤以外·一般＝經典機率·不乘 classicDropMult·一律進背包不自動賣）
    if (!_kbNoReward && typeof rollCardDrops === 'function') rollCardDrops(mob);   // 🗝️ 軍王之室小怪零產出（小怪固定 5 秒無限重生＝卡片無限刷）

    // === 區域額外掉落：眠龍洞穴1~3樓(zone_15/16/17) / 妖精森林周邊(zone_01) 所有怪物 ===
    // 粗糙的米索莉塊 / 元素石各 2%，學會「世界樹的呼喚」則各 3%；精靈玉 4% / 6%
    if (!_kbNoReward && AREA_BONUS_MAPS.includes(mapState.current)) {   // 🗝️ 軍王之室小怪零產出
        let hasWorldTree = player.skills.includes('sk_elf_worldtree');
        AREA_BONUS_ITEMS.forEach(itemId => {
            let baseRate = (itemId === 'new_item_195') ? (hasWorldTree ? 0.06 : 0.04) : (hasWorldTree ? 0.03 : 0.02);
            let bonusRate = baseRate * _dropMult;   // 🔮 席琳的世界×3
            if(DB.items[itemId] && Math.random() < Math.min(1, bonusRate)) gainItem(itemId, 1);
        });
    }

    // === 🔮 席琳結晶：席琳的世界限定掉落（固定機率，不吃掉落倍率）===
    // 🦴 v3.1.71 用戶改制（原「等級分段表＋四大龍10%」全數取代）；⚠️v3.1.79 用戶釐清單位＝「百分比」：
    //    機率＝0.001%×怪物等級（頭目＝0.01%×頭目等級）→ Lv100 頭目＝1%（原誤植為小數比例·Lv100 頭目變 100% 必掉）。
    //    瘋狂的席琳世界再 ×3。結晶＝遺骸的唯一產出來源（NPC 伊奧：1 顆換 1 件指定部位遺骸）。
    let _isClassicDeSh = !!(player && player.classicMode);
    if (!_kbNoReward && !_isClassicDeSh && mob._sherine) {   // 🗝️ 軍王之室小怪零產出；🏛️ v5.3 經典模式永不掉落席琳結晶
        let _cr = (mob.boss ? 0.0001 : 0.00001) * (mob.lv || 1) * (mob._sherineMad ? 3 : 1);
        if (_cr > 0 && Math.random() < partyDropRate(_cr * classicDropMult())) {
            gainItem('sherine_crystal', 1);
            logSys(`<span class="c-sherine font-bold">✦✦ 席琳結晶 從 ${mob.n} 的殘骸中浮現！✦✦</span>`);
        }
    }

    // === 🏺 遺物席琳結晶：瘋狂席琳世界·Lv50 以上怪物皆有機會掉落（不限頭目），與上方一般席琳結晶各自獨立判定（同一場戰鬥兩者皆有機會掉，互不影響）===
    //   機率＝0.002%×怪物等級；同樣固定機率、不吃掉落倍率。
    if (!_kbNoReward && !_isClassicDeSh && mob._sherine && mob._sherineMad && (mob.lv || 1) >= 50) {   // 🗝️ 軍王之室小怪零產出
        let _crRelic = 0.00002 * (mob.lv || 1);
        if (_crRelic > 0 && Math.random() < partyDropRate(_crRelic * classicDropMult())) {
            gainItem('sherine_crystal_relic', 1);
            logSys(`<span class="c-relic font-bold">🏺✦✦ 遺物等級的席琳結晶 從 ${mob.n} 的殘骸中浮現！✦✦🏺</span>`);
        }
    }

    // === 👑 亞丁聖徽：一般模式為瘋狂席琳世界 Lv80+ 頭目限定；🏛️ v5.3 經典模式改由所有 Lv80+ 頭目直接稀有掉落 (1.5%) ===
    if (!_kbNoReward && mob.boss && (mob.lv || 1) >= 80) {   // 🗝️ 軍王之室小怪零產出
        if (_isClassicDeSh) {
            let _classicEmblem = 0.015;
            if (Math.random() < partyDropRate(_classicEmblem * classicDropMult())) {
                gainItem('aden_holy_emblem', 1);
                logSys(`<span class="c-relic font-bold">👑✦✦ 亞丁聖徽 從 ${mob.n} 的殘骸中浮現，光芒刺目！✦✦👑</span>`);
            }
        } else if (mob._sherine && mob._sherineMad) {
            let _adenEmblem = 0.00001 * (mob.lv || 1);
            if (_adenEmblem > 0 && Math.random() < partyDropRate(_adenEmblem * classicDropMult())) {
                gainItem('aden_holy_emblem', 1);
                logSys(`<span class="c-relic font-bold">👑✦✦ 亞丁聖徽 從 ${mob.n} 的殘骸中浮現，光芒刺目！✦✦👑</span>`);
            }
        }
    }

    // === 📖 v5.4 天堂R 職業技能書終局頭目直落（一般與經典模式共用）===
    if (!_kbNoReward && mob.boss && typeof lrRollBossSkillDrops === 'function') {
        lrRollBossSkillDrops(mob);
    }
    if (!_kbNoReward && mob._egSpecial && typeof egGrantSpecialMobDrops === 'function') {
        egGrantSpecialMobDrops(mob);
    }
    if (typeof egOnMobKill === 'function') {
        egOnMobKill(mob, mapState.current);
    }
    
    } finally {
        _combatSrc = _svKillSrc;   // 🩹 v3.3.25 還原擊殺前的來源情境（寵物/召喚/傭兵 tick 的 _dps 歸屬不受污染）
        _sherineLootCtx = null;   // 🔮 掉落判定結束，清除上下文（try/finally：縱使中途拋例外也必清，杜絕 _tradLootCtx 殘留洩漏到兌換/任務/其他 forceNormal=false 獎勵）
        _tradLootCtx = false;     // 🏛️ 傳統模式掠奪上下文一併關閉
        _vfxLootCtx = false;      // ✨ VFX：擊殺掉落上下文一併關閉
        _lootMobInfo = null;      // 🐾 掉落來源怪物上下文一併關閉（杜絕殘留洩漏到兌換/任務其他 gainItem）
    }
    renderMobs();
    updateUI();
    if(isSiegeArea(mapState.current)) mapState.suppressSiegeBoss = false;   // 攻城區擊殺後，重生開始可出現城門/守護塔(10%)
    handleSiegeKill(mob);   // 攻城戰：擊殺計數 + 城門/守護塔判定
    if (mob.boss && !player.dead && typeof isFixedCooldownBossMap === 'function' && isFixedCooldownBossMap(mapState.current)) {
        if (!player.bossRespawnAt || typeof player.bossRespawnAt !== 'object') player.bossRespawnAt = {};
        let _cdMs = (typeof FIXED_BOSS_COOLDOWN_MS === 'number') ? FIXED_BOSS_COOLDOWN_MS : 1800000;
        player.bossRespawnAt[mapState.current] = Date.now() + _cdMs;
        logSys(`<span class="text-amber-300 font-bold">⏳ 【${mob.n}】已被討伐，進入 ${Math.round(_cdMs / 60000)} 分鐘重生冷卻。</span>`);
    }
    if ((mob.boss || (mob.trollPlayer && !mob._siegePlayer)) && !player.dead) saveGame();   // 頭目／PVP玩家擊殺後存檔：保護稀有掉落與一小時密語排程
    if (_kbRoom && mob.boss && !player.dead) {   // 🔧 軍王之室：擊敗頭目並取得掉落後，於清算時傳送回村/回城（🏛️ 雙BOSS祭壇：場上不再有其他存活BOSS時才算全滅）
        let _krm = KING_ROOMS[mapState.current];
        if (!_krm.dual || !mapState.mobs.some(m => m && m.boss && !m._dead && m.uid !== mob.uid)) state._kbVictory = true;
    }
    if (state.prideClimb && mob.boss && !player.dead) state._prideAdvance = true;   // 🗼 攀登中擊敗頭目(樓梯/潔尼斯)：於清算時前進樓層或結算
    if (state.oblivion === 'travel' && mob.boss && !player.dead) state._oblivionAdvance = true;   // 🏝️ 途中擊敗傳送門「遺忘之島」：清算時進入本島
    if (state.antharas && mob.boss && !player.dead) {
        let _mList = (typeof ANTHARAS_AREA_MULTI_BOSS !== 'undefined') ? ANTHARAS_AREA_MULTI_BOSS[mapState.current] : null;
        if (!_mList || !mapState.mobs.some(m => m && m.boss && !m._dead && m.uid !== mob.uid)) {
            state._antAdvance = _mList ? ((_dLair && _dLair.finalBossName) || mob.n) : mob.n;
        }
    }   // 🐉/👑 副本：擊敗區域頭目（多王關須全數擊敗）→清算時推進下一區/結算通關
    if (mob.domBoss && !player.dead && typeof domOnMobKilled === 'function') domOnMobKilled(mob, idx);   // 🗼 v4.0 支配之塔頭目保底掉落／頂樓解鎖／覺醒連戰判定
    if (!player.dead && typeof onAbyssMobKill === 'function') onAbyssMobKill(mob, idx);   // 🔥 v4.1 傲慢地下神殿／七色魔神之眼／炎魔要塞三階段變身結算
    if (!player.dead && typeof onClassicPackMobKill === 'function') onClassicPackMobKill(mob, idx);   // 🏜️🔥🌑 v4.2 經典補完大禮包（沙蟲／傑羅斯／沉默團長解鎖／兩階段吉爾塔斯）
    if (!player.dead && typeof aqwkOnMobKilled === 'function') aqwkOnMobKilled(mob, idx);   // 👑🐉 v4.3 龍之谷連續擊殺飛龍 10～20 隻喚醒巨大飛龍王
    // 🔧 架構#2：不在此處位移輸送帶（呼叫點可能正在迭代怪物陣列）。
    // tick 內的擊殺延後到 gameLoop 的 settleDeadMobs()；手動操作則立即清算。
    // ⚠️ v3.5.94 必須放在 _kbVictory/_prideAdvance/_oblivionAdvance 三旗標設定「之後」：settleDeadMobs 正是這三個旗標的消費者，
    //    先呼叫的話手動擊殺頭目的傳送/進樓/上島會被延後一個 tick 到 gameLoop 才處理，與上一行「手動操作則立即清算」的承諾不符。
    if (!state.inTick) settleDeadMobs();
}

// 🔧 架構#2：統一清算所有已標記死亡的怪。⚠️v2.7.47 取消輸送帶遞補（用戶要求）：死亡怪原格清空、存活怪不移動位置（固定站位）；
//    空格交回 tick 出怪迴圈依格序(0→4)重排程新怪。目標死亡→-1，由 getTarget 依 [0,1,2,3,4] 自動鎖定下一個活著的位置。
function settleDeadMobs() {
    let changed = false;
    // 🆕 v2.7.47 取消死亡遞補（輸送帶壓實）：怪物死亡→原格清空(null)、存活怪維持原位不移動；空格交回出怪迴圈依格序(0→4)重新排程新怪。
    //    目標死亡→targetIdx=-1，下一 tick getTarget 自動鎖定「最早出生(_born 最小·場上存活最久)」的活怪（v3.0.11 由格位序改為出生序）。存活的目標位置不變（免 uid 重映射）。
    let _tgtDied = mapState.targetIdx >= 0 && mapState.mobs[mapState.targetIdx] && mapState.mobs[mapState.targetIdx]._dead;
    for (let i = 0; i < mapState.mobs.length; i++) {
        if (mapState.mobs[i] && mapState.mobs[i]._dead) { mapState.mobs[i] = null; if (mapState.spawnAt) mapState.spawnAt[i] = null; changed = true; }
    }
    if (_tgtDied) mapState.targetIdx = -1;
    if (typeof npcClanGroupBattleActive === 'function' && npcClanGroupBattleActive() &&
        typeof npcClanGroupBattleFill === 'function') npcClanGroupBattleFill();
    if (typeof wcMassTauntGroupBattleActive === 'function' && wcMassTauntGroupBattleActive() &&
        typeof wcMassTauntGroupBattleFill === 'function') wcMassTauntGroupBattleFill();
    if (changed) renderMobs();
    // 🔧 軍王之室：擊敗頭目（掉落已於 killMob 發放）後處理；補跑期間延後到回到即時再執行。
    //   身上仍有「軍王的鑰匙」→ 留在室內，清空全部怪物，5 秒後消耗 1 把鑰匙從頭復活軍王；
    //   無鑰匙 → 傳送回村/回城（原行為）。
    if (state._kbVictory) {   // 🔧 背景/離線補跑(ff)時也照常結算，達成掛機自動刷新
        state._kbVictory = false;
        let _krm = KING_ROOMS[mapState.current];
        let _keyId = (_krm && _krm.key) || 'item_king_key';
        let _keyNm = DB.items[_keyId] ? DB.items[_keyId].n : '鑰匙';
        let _hasKey = _krm && player.inv.some(i => i.id === _keyId && (i.cnt || 1) >= 1);
        if (_hasKey) {
            mapState.mobs = [null, null, null, null, null];
            mapState.spawnAt = [null, null, null, null, null];
            mapState.targetIdx = -1;
            state._kbRespawnAt = state.ticks + 50;   // 5 秒（50 tick）後復活（2026-06 用戶調整 15 秒→5 秒）
            if (!state.ff) { renderMobs(); updateUI(); }   // 補跑期間不逐次刷新，跑完由 gameLoop 統一刷新
            logSys(`<span class="text-amber-300 font-bold">⚔ ${_krm.dual ? '兩位神祇' : '軍王'}已倒下！室內怪物盡數消散…</span> 5 秒後將消耗 <span class="text-amber-300">1 把${_keyNm}</span>，${_krm.dual ? '神祇' : '軍王'}再度甦醒。`);
        } else {
            kbVictoryTeleport();
        }
    }
    // 🗼 傲慢之塔攀登：擊敗樓梯→前往下一層；擊敗 F10 頭目→開放2~10樓並結算
    if (state._prideAdvance) {
        state._prideAdvance = false;
        prideOnBossKill();
    }
    // 🏝️ 遺忘之島途中：擊敗傳送門後於清算時進入本島
    if (state._oblivionAdvance) {
        state._oblivionAdvance = false;
        oblivionOnPortalKill();
    }
    // 🐉 侵蝕的安塔瑞斯巢穴：擊敗區域頭目後於清算時推進
    if (state._antAdvance) {
        let _an = state._antAdvance; state._antAdvance = false;
        antharasOnBossKill(_an);
    }
    // 🗼 v4.0 支配之塔覺醒頭目連戰：於原槽位立即降臨覺醒 BOSS
    if (state._domAwakenSpawn && typeof domSpawnPendingAwakened === 'function') {
        domSpawnPendingAwakened();
    }
    // 🔥 v4.1 燃燒的炎魔要塞：炎魔三階段無縫變身（封印魔繭 → 魔紋覺醒 → 煉獄真身）
    if (state._balrogPhaseSpawn && typeof utSpawnPendingBalrogPhase === 'function') {
        utSpawnPendingBalrogPhase();
    }
    // 🌑 v4.2 沉默的拉斯塔巴德・吉爾塔斯王座：兩階段無縫變身（深淵覺醒 → 滅世真身）
    if (state._giltasPhaseSpawn && typeof cpSpawnPendingGiltasPhase === 'function') {
        cpSpawnPendingGiltasPhase();
    }
    // 🐉 v4.3 龍之谷：連殺 10～20 隻 BOSS 飛龍立即喚醒【巨大飛龍王】
    if (state._wyvernKingSpawn && typeof aqwkSpawnPendingWyvernKing === 'function') {
        aqwkSpawnPendingWyvernKing();
    }
}
// 🔧 魔獸軍王之室：擊敗巴蘭卡後的傳送（目的地同「回村/回城」按鈕：攻城獲勝→獲勝城池城堡，否則→上一個待過的安全區·無紀錄回起始村）
function kbVictoryTeleport() {
    logSys('<span class="text-amber-300 font-bold">⚔ 你擊敗了軍王！封印之力消散，將你送回了安全之地。</span>');
    let _kingRegion = (typeof mapRegionOf === 'function') ? mapRegionOf(mapState.current) : null;   // 🗝️ 傳送前先取得軍王之室所屬地區
    setMapSelectors(siegeVictoryActive() ? victoryCityCfg().castle : getLastTown());   // 🏘️ v3.0.94 與「回村」按鈕一致：回上一個待過的安全區
    changeMap(true);   // force：略過受控狀態檢查與鑰匙消耗
    // 🗝️ 清掉該地區的最後位置記憶，避免下次在下拉選同地區時自動重進 BOSS 房並白扣一把鑰匙
    //    （舊寫法寫 lastMapByCat.special，分類改用 MAP_REGIONS 後已無此鍵＝死碼）
    if (!player.lastMapByCat) player.lastMapByCat = {};
    if (_kingRegion) delete player.lastMapByCat[_kingRegion];
    saveGame();        // 傳送後存檔，使重新載入時人物位於村莊（而非已清空的BOSS房）
}
// 🔧 軍王之室：等待 5 秒後消耗 1 把「軍王的鑰匙」，從頭重生中央軍王與兩側小怪；沒鑰匙則保險傳送回村/回城
function kbRoomRespawn() {
    let _kr = KING_ROOMS[mapState.current];
    if (!_kr) { state._kbRespawnAt = null; return; }
    let _keyId = _kr.key || 'item_king_key';
    let _keyNm = DB.items[_keyId] ? DB.items[_keyId].n : '鑰匙';
    let _ki = player.inv.findIndex(i => i.id === _keyId && (i.cnt || 1) >= 1);
    if (_ki < 0) { kbVictoryTeleport(); return; }   // 等待期間鑰匙意外用罄：傳送回村/回城
    let _kit = player.inv[_ki];
    if ((_kit.cnt || 1) > 1) _kit.cnt -= 1; else player.inv.splice(_ki, 1);
    if (_kr.dual) { _kr.bosses.forEach((bid, k) => spawnMob(k)); }   // 🏛️ 雙BOSS祭壇：兩隻BOSS同時復活
    else { spawnMob(1); spawnMob(0); spawnMob(2); }                  // 中央軍王 + 兩側小怪，全新滿血
    mapState.spawnAt = [null, null, null, null, null];
    mapState.targetIdx = -1;
    logSys(`<span class="text-amber-300 font-bold">你消耗了 1 把 ${_keyNm}，${_kr.dual ? '兩位神祇' : '軍王'}再度甦醒！</span>`);
    if (!state.ff) { renderTabs(true); renderMobs(); updateUI(); saveGame(); }   // 🔧 補跑期間不逐次刷新/存檔，跑完由 gameLoop 統一處理（避免大量 localStorage 寫入）
}

// ======================= 🗼 傲慢之塔：攀登 / 排名 =======================
// 排名/攀登狀態存於 state（非存檔；重載一律回城，避免重載刷分）
// 傳送禁用：排名模式一律禁止；11F+ 樓層區間需持有對應支配符（dom）。2~10 攀登/farming 不限制。
function prideTeleportBlocked() {
    if (state.riftRun) return true;   // 🌀 時空裂痕：禁止傳送（單一戰場，避免洗怪/逃頭目刷時間）
    if (state.prideRanked) return true;
    let cur = mapState.current;
    if (typeof cur === 'string') {
        let m = cur.match(/^pride_(\d+)_\d+$/);
        if (m) { let tier = parseInt(m[1]); if (tier >= 11 && !prideHasTalisman(tier, ['dom'])) return true; }
        if (typeof domTeleportBlocked === 'function' && domTeleportBlocked(cur)) return true;   // 🗼 v4.0 支配之塔瞬移限制
        if (typeof utTeleportBlocked === 'function' && utTeleportBlocked(cur)) return true;     // 🔥 v4.1 地下神殿／炎魔煉獄玉座瞬移限制
        if (typeof cpTeleportBlocked === 'function' && cpTeleportBlocked(cur)) return true;     // 🌑 v4.2 沉默拉斯塔巴德・吉爾塔斯王座禁瞬移
    }
    return false;
}
// 進入指定攀登樓層（pride_fN）：複製 changeMap 戰鬥進場流程（補跑期間不操作 DOM）
function enterPrideFloor(n) {
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked('pride_f' + n)) return false;
    saveSiegeBossHp();
    mapState.current = 'pride_f' + n;
    player.lastBattleMap = mapState.current;   // 🗼 記錄攀登位置：回村後點「出發」會被導回傲慢之塔1樓（見 departToLastBattle）
    state.prideFloor = n;
    mapState.mobs = [null, null, null, null, null];
    state._kbRespawnAt = null;
    mapState.forceBoss = false;
    mapState.targetIdx = -1;
    let t0 = state.ticks;
    mapState.spawnAt = [t0 + 70, t0 + 50, t0 + 90];
    mapState.suppressSiegeBoss = true;
    if (typeof auditReset === 'function') auditReset();
    try { if (typeof closeWarehouseWindow === 'function') closeWarehouseWindow(); } catch (e) {}   // 🏦 v3.5.94 本函式複製 changeMap 的戰鬥進場流程但不經過 changeMap→浮動倉庫視窗(position:fixed·z-index 72·不隨 town-view 隱藏)會殘留到狩獵區並遮住 battle-view，故比照 js/11 changeMap「離開安全區」分支一併關閉
    if (!state.ff) {
        let mapPanel = document.getElementById('town-view').parentElement;
        document.getElementById('battle-view').classList.remove('hidden');
        document.getElementById('combat-log-panel').classList.remove('hidden');
        document.getElementById('town-view').classList.add('hidden');
        document.getElementById('town-view').classList.remove('flex');
        mapPanel.classList.remove('flex-1', 'overflow-hidden');
        logSys(`<span class="text-rose-200 font-bold">--- 傲慢之塔 ${n}F ---</span>`);
        renderMobs();
        syncMapSelectors();
        updateUI();
    }
}
// 從入口按鈕開始攀登（ranked=排名模式）：自 2F 起
function startPrideClimb(ranked) {
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked('pride_f2')) return;
    if (player.statuses && (player.statuses.stone > 0 || player.statuses.paralyze > 0 || player.statuses.freeze > 0 || player.statuses.stun > 0 || player.statuses.sleep > 0)) {
        logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法進入傲慢之塔。'); return;
    }
    state.prideClimb = true;
    state.prideRanked = !!ranked;
    state.prideFloor = 2;
    state.prideStartMs = Date.now();
    logSys(ranked
        ? '<span class="text-amber-300 font-bold">🏆 排名挑戰開始！</span><span class="text-amber-200"> 即使持有支配符也無法使用傳送術與瞬間移動卷軸；回村或擊敗 100 樓頭目時結算。</span>'
        : '<span class="text-rose-300 font-bold">🗼 你踏入傲慢之塔，開始向上攀登……</span>');
    enterPrideFloor(2);
    saveGame();
}
// 攀登中擊敗頭目（樓梯／F10 潔尼斯）後：前進樓層或結算
function prideOnBossKill() {
    let floor = state.prideFloor || 2;
    let isBossFloor = (floor % 10 === 0);   // 10 的倍數樓層擊敗的是該樓頭目；其餘擊敗的是「往上層的樓梯」
    if (isBossFloor) {
        if (floor === 10) player.prideBeatJenis = true;   // 首次擊敗潔尼斯女王：開放 2~10 樓直接挑戰
        logSys(`<span class="text-amber-300 font-bold">⚔ 你擊敗了 傲慢之塔 ${floor} 樓的頭目！</span>` + (floor === 10 ? '<span class="text-amber-200"> 傲慢之塔 2~10 樓 已開放，可於入口直接挑戰。</span>' : ''));
    }
    let next = floor + 1;
    if (DB.maps['pride_f' + next]) {   // 下一層已開放 → 前進
        logSys(isBossFloor
            ? `<span class="text-rose-300 font-bold">封印解除，你前往 傲慢之塔 ${next}F！</span>`
            : `<span class="text-rose-300 font-bold">你踏上往上層的樓梯，前往 傲慢之塔 ${next}F！</span>`);
        enterPrideFloor(next);
        if (!state.ff) saveGame();
    } else {   // 下一層尚未開放（抵達 100F 頂端通關！）→ 永久解鎖支配之塔、結算並送回入口
        let _firstDomUnlock = (floor >= 100 && !player.prideCleared);
        if (floor >= 100) player.prideCleared = true;
        prideRecord(floor);
        prideEndClimb(floor >= 100
            ? `<span class="text-amber-300 font-bold">🏆 恭喜通關傲慢之塔 ${floor}F！</span>` + (_firstDomUnlock ? '<span class="text-fuchsia-300 font-bold"> 🌌 空間裂隙開啟——終局高難度地圖【支配之塔】已正式解鎖！（可於傲慢之塔 1 樓「支配者的裂痕」或地區選單進入）</span>' : '<span class="text-rose-200"> 你被送回了傲慢之塔入口。</span>')
            : `<span class="text-rose-200">你已抵達目前開放樓層的頂端（${floor}F），被送回了傲慢之塔入口。</span>`);
        try { if (typeof rebuildMapCategoryOptions === 'function') rebuildMapCategoryOptions(); if (typeof syncMapSelectors === 'function') syncMapSelectors(); } catch (e) {}
    }
}
// 結束攀登：送回傲慢之塔入口
function prideEndClimb(msg) {
    state.prideClimb = false; state.prideRanked = false; state.prideFloor = 0;
    setMapSelectors('town_pride');
    changeMap(true);
    if (msg) logSys(msg);
    saveGame();
}

// ======================= 🏝️ 遺忘之島：旅程 =======================
// 由海音 NPC 依斯巴搭船開始（費用 10 萬金幣）；先進入「遺忘之島途中(野外)」隨機遭遇，
// 擊敗傳送門「遺忘之島」後進入「遺忘之島」本島。旅程狀態存於 state.oblivion（不存檔；重載一律回村）。
function enterOblivionMap(mapKey) {
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(mapKey)) return false;
    saveSiegeBossHp();
    mapState.current = mapKey;
    player.lastBattleMap = mapKey;
    mapState.mobs = [null, null, null, null, null];
    state._kbRespawnAt = null;
    mapState.forceBoss = false;
    mapState.targetIdx = -1;
    let t0 = state.ticks;
    mapState.spawnAt = [t0 + 70, t0 + 50, t0 + 90];
    mapState.suppressSiegeBoss = true;
    if (typeof auditReset === 'function') auditReset();
    try { if (typeof closeWarehouseWindow === 'function') closeWarehouseWindow(); } catch (e) {}   // 🏦 v3.5.94 同 enterPrideFloor：不經 changeMap 的戰鬥進場，浮動倉庫視窗必須一併關閉，否則可從依斯巴帶進遺忘之島
    if (!state.ff) {
        let mapPanel = document.getElementById('town-view').parentElement;
        document.getElementById('battle-view').classList.remove('hidden');
        document.getElementById('combat-log-panel').classList.remove('hidden');
        document.getElementById('town-view').classList.add('hidden');
        document.getElementById('town-view').classList.remove('flex');
        mapPanel.classList.remove('flex-1', 'overflow-hidden');
        let _enterTitle = (typeof ANTHARAS_AREA_NAMES !== 'undefined' && ANTHARAS_AREA_NAMES[mapKey]) ? ANTHARAS_AREA_NAMES[mapKey] : (mapKey === 'oblivion_island' ? '遺忘之島' : '遺忘之島途中');
        logSys(`<span class="text-cyan-200 font-bold">--- ${_enterTitle} ---</span>`);
        renderMobs();
        syncMapSelectors();
        updatePrideFloorIndicator();
        updateUI();
    }
}
// 由依斯巴搭船：扣 10 萬金幣，進入「遺忘之島途中」
function startOblivion() {
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked('oblivion_travel')) return;
    if (player.statuses && (player.statuses.stone > 0 || player.statuses.paralyze > 0 || player.statuses.freeze > 0 || player.statuses.stun > 0 || player.statuses.sleep > 0)) {
        logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法出發。'); return;
    }
    if ((player.gold || 0) < 100000) { logSys('<span class="text-red-400">金幣不足（前往遺忘之島需 100,000 金幣）。</span>'); return; }
    player.gold -= 100000;
    state.oblivion = 'travel';
    state._oblivionAdvance = false;
    logSys('<span class="text-cyan-300 font-bold">⛵ 你搭上依斯巴的船，前往遺忘之島……</span><span class="text-cyan-200"> 旅途中無法選擇地圖，也無法使用傳送術與瞬間移動卷軸。</span>');
    enterOblivionMap('oblivion_travel');
    updateUI();
    saveGame();
}
// ======================= 🐉 四大龍侵蝕巢穴（v3.9 四大龍完整版）=======================
// 由威頓村 NPC 多魯嘉貝爾進入；地龍/水龍/風龍/火龍各自 4 區推進（入口→通道→深處→棲息地），擊敗各區頭目自動深入，
// 擊敗最終階「被侵蝕的瘋狂○○○」通關→自動回威頓村。每隻龍各自獨立計算每日通關 1 次（UTC+8 凌晨重置·失敗/離開不耗次數）。
// 狀態存於 state.antharas（1~4·相容既有傳送/離場守衛）＋ state._dragonRaidKey（'antharas'|'fafurion'|'lindvior'|'valakas'）。
const DRAGON_RAIDS = {
    antharas: {
        key: 'antharas', icon: '🐉', shortName: '安塔瑞斯', name: '侵蝕的安塔瑞斯巢穴',
        elemText: '地屬性・毒／石化', textCls: 'text-amber-300', btnCls: 'bg-amber-700 hover:bg-amber-600 border-amber-500',
        areas: ['antharas_nest_1', 'antharas_nest_2', 'antharas_nest_3', 'antharas_lair'],
        areaNames: {
            antharas_nest_1: '侵蝕的安塔瑞斯巢穴入口', antharas_nest_2: '侵蝕的安塔瑞斯巢穴通道',
            antharas_nest_3: '侵蝕的安塔瑞斯巢穴深處', antharas_lair:   '侵蝕的安塔瑞斯棲息地'
        },
        areaBoss: {
            antharas_nest_1: 'ant_kama_flame_king', antharas_nest_2: 'ant_kama_nan_king',
            antharas_nest_3: 'ant_kama_king',       antharas_lair:   'ant_antharas_eroded'
        },
        lairMap: 'antharas_lair', wildDragon: 'ant_earth_wild_dragon',
        finalBossName: '被侵蝕的瘋狂安塔瑞斯',
        dayKeyPrefix: 'fb5_antharas_role_clear_day_v2_', clearField: 'antharasClearDay'
    },
    fafurion: {
        key: 'fafurion', icon: '🌊', shortName: '法利昂', name: '侵蝕的法利昂巢穴',
        elemText: '水屬性・冰凍／寒潮', textCls: 'text-sky-300', btnCls: 'bg-sky-700 hover:bg-sky-600 border-sky-500',
        areas: ['fafurion_nest_1', 'fafurion_nest_2', 'fafurion_nest_3', 'fafurion_lair_raid'],
        areaNames: {
            fafurion_nest_1: '侵蝕的法利昂巢穴入口', fafurion_nest_2: '侵蝕的法利昂巢穴通道',
            fafurion_nest_3: '侵蝕的法利昂巢穴深處', fafurion_lair_raid: '侵蝕的法利昂棲息地'
        },
        areaBoss: {
            fafurion_nest_1: 'faf_boss_1', fafurion_nest_2: 'faf_boss_2',
            fafurion_nest_3: 'faf_boss_3', fafurion_lair_raid: 'faf_fafurion_eroded'
        },
        lairMap: 'fafurion_lair_raid', wildDragon: 'faf_water_wild_dragon',
        finalBossName: '被侵蝕的瘋狂法利昂',
        dayKeyPrefix: 'fb5_fafurion_role_clear_day_v1_', clearField: 'fafurionClearDay'
    },
    lindvior: {
        key: 'lindvior', icon: '🌪️', shortName: '林德拜爾', name: '侵蝕的林德拜爾巢穴',
        elemText: '風屬性・麻痺／沉默', textCls: 'text-emerald-300', btnCls: 'bg-emerald-700 hover:bg-emerald-600 border-emerald-500',
        areas: ['lindvior_nest_1', 'lindvior_nest_2', 'lindvior_nest_3', 'lindvior_lair_raid'],
        areaNames: {
            lindvior_nest_1: '侵蝕的林德拜爾巢穴入口', lindvior_nest_2: '侵蝕的林德拜爾巢穴通道',
            lindvior_nest_3: '侵蝕的林德拜爾巢穴深處', lindvior_lair_raid: '侵蝕的林德拜爾棲息地'
        },
        areaBoss: {
            lindvior_nest_1: 'lin_boss_1', lindvior_nest_2: 'lin_boss_2',
            lindvior_nest_3: 'lin_boss_3', lindvior_lair_raid: 'lin_lindvior_eroded'
        },
        lairMap: 'lindvior_lair_raid', wildDragon: 'lin_wind_wild_dragon',
        finalBossName: '被侵蝕的瘋狂林德拜爾',
        dayKeyPrefix: 'fb5_lindvior_role_clear_day_v1_', clearField: 'lindviorClearDay'
    },
    valakas: {
        key: 'valakas', icon: '🔥', shortName: '巴拉卡斯', name: '侵蝕的巴拉卡斯巢穴',
        elemText: '火屬性・燃燒／衝暈', textCls: 'text-rose-300', btnCls: 'bg-rose-700 hover:bg-rose-600 border-rose-500',
        areas: ['valakas_nest_1', 'valakas_nest_2', 'valakas_nest_3', 'valakas_lair_raid'],
        areaNames: {
            valakas_nest_1: '侵蝕的巴拉卡斯巢穴入口', valakas_nest_2: '侵蝕的巴拉卡斯巢穴通道',
            valakas_nest_3: '侵蝕的巴拉卡斯巢穴深處', valakas_lair_raid: '侵蝕的巴拉卡斯棲息地'
        },
        areaBoss: {
            valakas_nest_1: 'val_boss_1', valakas_nest_2: 'val_boss_2',
            valakas_nest_3: 'val_boss_3', valakas_lair_raid: 'val_valakas_eroded'
        },
        lairMap: 'valakas_lair_raid', wildDragon: 'val_fire_wild_dragon',
        finalBossName: '被侵蝕的瘋狂巴拉卡斯',
        dayKeyPrefix: 'fb5_valakas_role_clear_day_v1_', clearField: 'valakasClearDay'
    },
    halpas: {
        key: 'halpas', icon: '🌑', shortName: '哈爾巴斯', name: '哈爾巴斯的藏身處',
        elemText: '闇龍終極・毒／黑炎／衝暈', textCls: 'text-purple-300', btnCls: 'bg-purple-800 hover:bg-purple-700 border-purple-500',
        areas: ['halpas_nest_1', 'halpas_nest_2', 'halpas_nest_3', 'halpas_lair_raid'],
        areaNames: {
            halpas_nest_1: '闇龍地監 1 樓', halpas_nest_2: '闇龍地監 2 樓',
            halpas_nest_3: '哈爾巴斯的秘密通道', halpas_lair_raid: '哈爾巴斯的藏身處'
        },
        areaBoss: {
            halpas_nest_1: 'hal_boss_1', halpas_nest_2: 'hal_boss_2',
            halpas_nest_3: 'hal_boss_3', halpas_lair_raid: 'hal_halpas_1'
        },
        lairMap: 'halpas_lair_raid', wildDragon: 'hal_wild_dragon',
        finalBossName: '毀滅的闇龍・哈爾巴斯',
        dayKeyPrefix: 'fb5_halpas_role_clear_day_v1_', clearField: 'halpasClearDay'
    },
    aurakia: {
        key: 'aurakia', icon: '✨', shortName: '奧拉奇里亞', name: '奧拉奇里亞的淨化',
        elemText: '光龍終極・冰凍／麻痺／沉默', textCls: 'text-cyan-200', btnCls: 'bg-cyan-700 hover:bg-cyan-600 border-cyan-400',
        areas: ['aurakia_nest_1', 'aurakia_nest_2', 'aurakia_nest_3', 'aurakia_lair_raid'],
        areaNames: {
            aurakia_nest_1: '光龍聖殿入口', aurakia_nest_2: '星光迴廊',
            aurakia_nest_3: '光暗交界祭壇', aurakia_lair_raid: '奧拉奇里亞的淨化聖壇'
        },
        areaBoss: {
            aurakia_nest_1: 'aur_boss_1', aurakia_nest_2: 'aur_boss_2',
            aurakia_nest_3: 'aur_boss_3', aurakia_lair_raid: 'aur_aurakia_1'
        },
        lairMap: 'aurakia_lair_raid', wildDragon: 'aur_wild_dragon',
        finalBossName: '狂亂的光龍・奧拉奇里亞',
        dayKeyPrefix: 'fb5_aurakia_role_clear_day_v1_', clearField: 'aurakiaClearDay'
    }
};
const DRAGON_RAID_ORDER = ['antharas', 'fafurion', 'lindvior', 'valakas', 'halpas', 'aurakia'];
const ANTHARAS_AREAS = DRAGON_RAIDS.antharas.areas;
const ANTHARAS_AREA_NAMES = {};
const ANTHARAS_AREA_BOSS = {};
const ANTHARAS_AREA_MULTI_BOSS = {};   // 👑 v3.9.11 多頭目同場決戰關卡映射（mapKey -> [mobId1, mobId2, ...]）
const DRAGON_RAID_LAIRS = {};
DRAGON_RAID_ORDER.forEach(k => {
    let r = DRAGON_RAIDS[k];
    Object.assign(ANTHARAS_AREA_NAMES, r.areaNames);
    Object.assign(ANTHARAS_AREA_BOSS, r.areaBoss);
    DRAGON_RAID_LAIRS[r.lairMap] = { raidKey: k, boss: r.areaBoss[r.lairMap], wildDragon: r.wildDragon, finalBossName: r.finalBossName, shortName: r.shortName };
});
const ANTHARAS_ROLE_DAY_KEY = DRAGON_RAIDS.antharas.dayKeyPrefix;
function _dragonRaidCfg(raidKey) { return DRAGON_RAIDS[raidKey] || DRAGON_RAIDS.antharas; }
function activeDragonRaidCfg() { return _dragonRaidCfg(state && state._dragonRaidKey); }
function antharasDayKey() { return Math.floor((Date.now() + 8 * 3600000) / 86400000); }   // 🕛 UTC+8 日鍵（凌晨 12 點翻日）
function antharasRoleRef(role, slotN, raidKey) {
    if (!role || !role.cls) return null;
    let cfg = _dragonRaidCfg(raidKey);
    let slot = String(slotN == null ? '' : slotN);
    let seed = String(role.enSeed || '').trim();
    let identity = seed
        ? 'seed|' + seed
        : ['legacy', slot, role.name || '', role.cls || ''].join('|');
    return {
        role: role,
        slot: slot,
        name: role.name || role._allyName || ('存檔 ' + (slot || '?')),
        identity: identity,
        classicMode: !!role.classicMode,
        raidKey: cfg.key,
        savedDay: Math.max(0, Math.floor(Number(role[cfg.clearField]) || 0))
    };
}
function antharasRoleClearKey(ref, raidKey) {
    let cfg = _dragonRaidCfg(raidKey || (ref && ref.raidKey));
    return cfg.dayKeyPrefix + (ref.classicMode ? 'classic_' : 'normal_') + encodeURIComponent(ref.identity);
}
function antharasRoleClearDay(ref, raidKey) {
    if (!ref) return 0;
    let cfg = _dragonRaidCfg(raidKey || ref.raidKey);
    let saved = Math.max(0, Math.floor(Number(ref.role && ref.role[cfg.clearField]) || ref.savedDay || 0));
    let sharedDay = Math.max(0, Math.floor(Number(_lsGet(antharasRoleClearKey(ref, cfg.key))) || 0));
    return Math.max(saved, sharedDay);
}
function antharasForgetRoleClear(role, slotN) {
    Object.keys(DRAGON_RAIDS).forEach(rk => {
        let ref = antharasRoleRef(role, slotN, rk);
        if (ref) _lsRemove(antharasRoleClearKey(ref, rk));
    });
}
function antharasPartyParticipants(raidKey) {
    let refs = [], seen = new Set();
    let add = (role, slotN) => {
        let ref = antharasRoleRef(role, slotN, raidKey);
        if (!ref || seen.has(ref.identity)) return;
        seen.add(ref.identity); refs.push(ref);
    };
    add(player, currentSlot);
    (player.allies || []).forEach(a => { if (a && a._slot != null) add(a, a._slot); });
    return refs;
}
function antharasPartyUsedToday(raidKey) {
    let today = antharasDayKey();
    let rk = _dragonRaidCfg(raidKey).key;
    return antharasPartyParticipants(rk).filter(ref => antharasRoleClearDay(ref, rk) === today);
}
function antharasClearedToday(raidKey) {
    let cfg = _dragonRaidCfg(raidKey);
    let ref = antharasRoleRef(player, currentSlot, cfg.key);
    let cleared = antharasRoleClearDay(ref, cfg.key) === antharasDayKey();
    if (cleared && Number(player[cfg.clearField]) !== antharasDayKey()) player[cfg.clearField] = antharasDayKey();
    return cleared;
}
function antharasClaimDailyClear(raidKey) {
    let cfg = _dragonRaidCfg(raidKey || (state && state._dragonRaidKey));
    let today = antharasDayKey();
    let refs = antharasPartyParticipants(cfg.key);
    let used = refs.filter(ref => antharasRoleClearDay(ref, cfg.key) === today);
    if (used.length) return { ok: false, names: used.map(ref => ref.name), storageError: false };

    let written = [];
    for (let ref of refs) {
        let key = antharasRoleClearKey(ref, cfg.key);
        let oldValue = _lsGet(key);
        if (!_lsSet(key, String(today))) {
            written.reverse().forEach(rec => {
                try {
                    if (rec.oldValue == null) _lsRemove(rec.key);
                    else _lsSet(rec.key, rec.oldValue);
                } catch (e) {}
            });
            return { ok: false, names: [], storageError: true };
        }
        written.push({ key: key, oldValue: oldValue });
    }
    refs.forEach(ref => { ref.role[cfg.clearField] = today; });
    player[cfg.clearField] = today;   // 保留角色欄位，讓匯出與舊版仍能辨識主戰角色的通關日。
    return { ok: true, names: refs.map(ref => ref.name), storageError: false };
}
function antharasEnter(raidKey) {   // NPC 多魯嘉貝爾「進入副本」：支援四大龍（預設 antharas 相容既有呼叫）
    let cfg = _dragonRaidCfg(raidKey);
    if (state.antharas) { logSys(`你已身在${activeDragonRaidCfg().name}之中。`); return; }
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(cfg.areas[0])) return;
    if (player.statuses && (player.statuses.stone > 0 || player.statuses.paralyze > 0 || player.statuses.freeze > 0 || player.statuses.stun > 0 || player.statuses.sleep > 0)) {
        logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法進入。'); return;
    }
    let used = antharasPartyUsedToday(cfg.key);
    if (used.length) {
        logSys(`<span class="${cfg.textCls}">隊伍中的 ${used.map(ref => ref.name).join('、')} 今日已通關「${cfg.name}」；請更換或解散已使用次數的傭兵，或改挑戰其他巨龍（UTC+8 凌晨 12 點重置）。</span>`);
        return;
    }
    state.antharas = 1; state._dragonRaidKey = cfg.key; state._antAdvance = false;
    state._raidMultiSpawned = null; state._raidMultiSpawnedMap = null;
    logSys(`<span class="${cfg.textCls} font-bold">${cfg.icon} 你踏入了${cfg.name}……</span><span class="text-slate-200"> 區內無法選擇地圖，也無法使用傳送術與瞬間移動卷軸；擊敗各區頭目將自動深入。</span>`);
    enterOblivionMap(cfg.areas[0]);
    try { if (!document.getElementById('item-modal').classList.contains('hidden')) closeModal(); } catch (e) {}
    updateUI(); saveGame();
}
function antharasOnBossKill(bossName) {   // 清算時呼叫：最終階＝通關回村；其餘＝推進下一區
    if (!state.antharas) return;
    let cfg = activeDragonRaidCfg();
    if (bossName === cfg.finalBossName) {
        state.antharas = 0; state._dragonRaidKey = null; state._antAdvance = false;
        state._raidMultiSpawned = null; state._raidMultiSpawnedMap = null;
        if (typeof cfg.onClear === 'function') { try { cfg.onClear(); } catch (e) { console.error(e); } }
        let retTown = cfg.returnTown || 'town_witon';
        let retName = cfg.returnTownName || '威頓村';
        logSys(`<span class="${cfg.textCls} font-bold">🏆 你擊敗了${cfg.finalBossName}，成功制霸【${cfg.name}】！</span>主戰角色與本次出戰傭兵的「${cfg.shortName}」今日通關次數均已消耗，自動返回${retName}。`);
        setMapSelectors(retTown); changeMap(true);
        if (!state.ff) saveGame();
        return;
    }
    let next = Math.min(cfg.areas.length, (state.antharas || 1) + 1);
    state.antharas = next;
    state._raidMultiSpawned = null; state._raidMultiSpawnedMap = null;
    let key = cfg.areas[next - 1];
    if (typeof cfg.onStageAdvance === 'function') {
        try { cfg.onStageAdvance(next, key, bossName); } catch (e) { console.error(e); }
    } else {
        logSys(`<span class="${cfg.textCls} font-bold">${cfg.icon} 頭目倒下，你繼續深入——${ANTHARAS_AREA_NAMES[key]}。</span>`);
    }
    enterOblivionMap(key);
    if (!state.ff) saveGame();
}
// ---------- 🐉 助戰者系統：由「未雇傭的存檔角色」指定最多 4 位（護衛/抵抗/精準/破壞各 1）·增益僅主玩家（js/02 消費·快照制） ----------
const ANT_HELPER_ROLES = { guard: '護衛', resist: '抵抗', precision: '精準', destroy: '破壞' };
const ANT_HELPER_DESC = {
    guard: '主玩家額外獲得指定傭兵 10% MR 的傷害減免（最高 20%）',
    resist: '主玩家額外獲得指定傭兵 100% 的地／水／風／火四屬性抗性（每項最高 +30）',
    precision: '主玩家額外獲得指定傭兵 5% 等級的額外命中（最高 +20）',
    destroy: '主玩家額外獲得指定傭兵 5% 的近距離傷害、遠距離傷害、魔法傷害、額外魔法點數（每項最高 +20）'
};
function antharasHelperSlots() { let h = player.antharasHelpers || {}; return Object.keys(h).map(k => h[k] && String(h[k].slot)).filter(Boolean); }
function _antReadSlotStats(slotN) {   // 輕量讀取存檔位角色能力快照（不建 ally 物件·不動存檔·同模式限定）
    try {
        let raw = _saveUnwrap(_lzGet('lineage_idle_save_' + String(slotN))).payload;
        if (!raw) return null;
        let p = JSON.parse(raw).p;
        if (!p || !p.cls) return null;
        if (!!p.classicMode !== !!player.classicMode) return null;
        let d = p.d || {};
        return { slot: String(slotN), enSeed: p.enSeed || ('legacy|' + (p.name || '') + '|' + p.cls), name: p.name || ('存檔' + slotN), lv: p.lv || 1, mr: d.mr || 0,
                 resEarth: d.resEarth || 0, resWater: d.resWater || 0, resWind: d.resWind || 0, resFire: d.resFire || 0,
                 meleeDmg: d.meleeDmg || 0, rangedDmg: d.rangedDmg || 0, magicDmg: d.magicDmg || 0, sp: (d.intSp || 0) + (d.itemSp || 0) };
    } catch (e) { return null; }
}
function antharasHelperAssign(role, slotN) {
    if (!ANT_HELPER_ROLES[role]) return;
    player.antharasHelpers = player.antharasHelpers || {};
    if (player.allies && player.allies.some(a => a && String(a._slot) === String(slotN))) { logSys('<span class="text-red-400">該角色已受僱為傭兵，請先解僱再指定為助戰者。</span>'); return; }
    if (antharasHelperSlots().includes(String(slotN))) { logSys('<span class="text-red-400">該角色已擔任其他職務的助戰者。</span>'); return; }
    let snap = _antReadSlotStats(slotN);
    if (!snap) { logSys('<span class="text-red-400">該存檔位沒有可用的同模式角色。</span>'); return; }
    player.antharasHelpers[role] = snap;
    logSys(`<span class="text-emerald-300">已指定 ${snap.name}（Lv.${snap.lv}）擔任「${ANT_HELPER_ROLES[role]}」助戰者。</span>`);
    calcStats(); saveGame(); updateUI();
    let _c = document.getElementById('interaction-content'); if (_c) renderDorugaBell(_c);
}
function antharasHelperRemove(role) {
    if (!player.antharasHelpers || !player.antharasHelpers[role]) return;
    logSys(`已解除「${ANT_HELPER_ROLES[role]}」助戰者 ${player.antharasHelpers[role].name}。`);
    delete player.antharasHelpers[role];
    calcStats(); saveGame(); updateUI();
    let _c = document.getElementById('interaction-content'); if (_c) renderDorugaBell(_c);
}
function antharasRefreshHelpers() {   // 每次對話重讀來源存檔；刪角／同位重創(enSeed 改變)即解除
    let h = player.antharasHelpers || {};
    let changed = false, removed = [];
    Object.keys(ANT_HELPER_ROLES).forEach(role => {
        let cur = h[role]; if (!cur) return;
        let fresh = _antReadSlotStats(cur.slot);
        if (!fresh || (cur.enSeed && fresh.enSeed && cur.enSeed !== fresh.enSeed)) {
            removed.push(`${ANT_HELPER_ROLES[role]}：${cur.name || ('存檔' + cur.slot)}`);
            delete h[role]; changed = true; return;
        }
        if (JSON.stringify(cur) !== JSON.stringify(fresh)) { h[role] = fresh; changed = true; }
    });
    if (changed) {
        player.antharasHelpers = h;
        calcStats(); saveGame(); updateUI();
    }
    if (removed.length) logSys(`<span class="text-amber-300">助戰來源角色已刪除或重建，已自動解除：${removed.join('、')}。</span>`);
}
function renderDorugaBell(div) {   // 🐉 NPC 多魯嘉貝爾：四大龍侵蝕巢穴總樞紐＋助戰者設定
    antharasRefreshHelpers();
    let raidCards = DRAGON_RAID_ORDER.map(rk => {
        let cfg = DRAGON_RAIDS[rk];
        let usedToday = antharasPartyUsedToday(rk);
        let cleared = usedToday.length > 0;
        let usedHint = cleared ? `<div class="text-xs ${cfg.textCls} mt-1">今日已通關：${usedToday.map(ref => ref.name).join('、')}</div>` : '';
        return `<div class="bg-slate-800/80 border border-slate-700 rounded p-2">
          <div class="flex items-center justify-between gap-2 mb-1">
            <span class="font-bold ${cfg.textCls}">${cfg.icon} ${cfg.name}</span>
            <span class="text-xs text-slate-400">${cfg.elemText}</span>
          </div>
          <button onclick="antharasEnter('${rk}')" ${cleared ? 'disabled' : ''} class="btn w-full font-bold py-1.5 rounded text-xs ${cleared ? 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed' : cfg.btnCls}">${cleared ? `今日已通關（${cfg.shortName}）` : `${cfg.icon} 進入 ${cfg.name}`}</button>
          ${usedHint}
        </div>`;
    }).join('');
    let hired = (player.allies || []).filter(Boolean).map(a => String(a._slot));
    let used = antharasHelperSlots();
    let avail = (typeof allySlotList === 'function' ? allySlotList() : []).filter(s => !hired.includes(String(s)) && !used.includes(String(s)) && _antReadSlotStats(s));
    let h = player.antharasHelpers || {};
    let rows = Object.keys(ANT_HELPER_ROLES).map(role => {
        let cur = h[role];
        let curTxt = cur ? `<span class="text-emerald-300 font-bold">${cur.name}</span><span class="text-slate-400">（Lv.${cur.lv}·存檔${cur.slot}）</span> <button onclick="antharasHelperRemove('${role}')" class="btn bg-rose-800 hover:bg-rose-700 border-rose-600 text-xs px-2 py-0.5 rounded">解除</button>`
                         : (avail.length ? avail.map(s => { let st = _antReadSlotStats(s); return `<button onclick="antharasHelperAssign('${role}','${s}')" class="btn bg-slate-700 hover:bg-slate-600 border-slate-500 text-xs px-2 py-0.5 rounded">${st.name} Lv.${st.lv}</button>`; }).join(' ') : '<span class="text-slate-500">（沒有可指定的未雇傭角色）</span>');
        return `<div class="mb-2"><div class="font-bold text-amber-200">${ANT_HELPER_ROLES[role]}</div><div class="text-xs text-slate-400 mb-1">${ANT_HELPER_DESC[role]}</div><div>${curTxt}</div></div>`;
    }).join('');
    div.innerHTML = `
      <div class="text-sm space-y-3">
        <div class="text-slate-300">六大巨龍副本（地／水／風／火四龍＋闇龍哈爾巴斯／光龍奧拉奇里亞）各自獨立計算每日通關次數（每隻龍每日各可通關 1 次·UTC+8 凌晨 12 點重置；成功時主戰與出戰傭兵皆消耗該龍次數，挑戰失敗不消耗）。副本內無法選擇地圖，亦禁止傳送術與瞬移卷軸。</div>
        <div class="grid grid-cols-1 gap-2">${raidCards}</div>
        <div class="border-t border-slate-700 pt-2"><div class="font-bold text-amber-300 mb-2">助戰者設定（最多 4 位·未雇傭角色·六龍共通生效）</div><div class="text-xs text-slate-400 mb-2">每次對話都會依來源角色的最新存檔刷新助戰能力；若角色遭刪除或在同一存檔位重建，將自動解除。</div>${rows}</div>
      </div>`;
}
// ---------- 🐉 四大龍／融合魔眼觸發（slot:eye）：石化/冰凍緩速/麻痺沉默/暈眩燃燒 ----------
function dragonEyeTryTrigger(kind) {
    let e = player.eq && player.eq.eye; if (!e) return false;
    let dd = DB.items[e.id]; if (!dd) return false;
    let t = state.ticks || 0;
    if (kind === 'stone' && dd.eyePetrify) {
        if ((player._eyePetrifyCdUntil || 0) > t) return false;
        player.statuses.stone = 0;
        player._eyePetrifyUntil = t + 6000;
        player._eyePetrifyCdUntil = t + 36000;
        let bonus = (dd.eyeBirth || dd.eyeLife) ? 6 : 5;
        logCombat(`<span class="font-bold" style="color:#fcd34d;text-shadow:0 0 6px #b45309;">【${dd.n}】</span>魔眼睜開，石化瞬間崩解！10 分鐘內免疫石化，額外傷害／額外命中／ER +${bonus}。`, 'player-special');
        calcStats();
        return true;
    }
    if ((kind === 'freeze' || kind === 'slow') && dd.eyeWater) {
        if ((player._eyeWaterCdUntil || 0) > t) return false;
        player.statuses.freeze = 0;
        let healAmt = Math.max(1, Math.round((player.mhp || 100) * 0.15));
        player.hp = Math.min(player.mhp || player.hp, player.hp + healAmt);
        player._eyeWaterUntil = t + 6000;
        player._eyeWaterCdUntil = t + 36000;
        let drBonus = (dd.eyeBirth || dd.eyeLife) ? 5 : 4;
        logCombat(`<span class="font-bold" style="color:#38bdf8;text-shadow:0 0 6px #0369a1;">【${dd.n}】</span>深海魔眼甦醒，寒潮冰凍瞬間融解並回復 ${healAmt} HP！10 分鐘內免疫冰凍，減傷 +${drBonus}、藥水回復 +15%。`, 'player-special');
        calcStats();
        return true;
    }
    if ((kind === 'paralyze' || kind === 'silence') && dd.eyeWind) {
        if ((player._eyeWindCdUntil || 0) > t) return false;
        player.statuses.paralyze = 0;
        player.statuses.silence = 0;
        player._eyeWindUntil = t + 6000;
        player._eyeWindCdUntil = t + 36000;
        let spd = (dd.eyeFigure || dd.eyeLife) ? 12 : 10;
        logCombat(`<span class="font-bold" style="color:#34d399;text-shadow:0 0 6px #047857;">【${dd.n}】</span>暴風魔眼震盪，麻痺／沉默瞬間驅散！10 分鐘內免疫麻痺，攻速 +${spd}%、額外命中 +6、ER +6。`, 'player-special');
        calcStats();
        return true;
    }
    if ((kind === 'stun' || kind === 'burn' || kind === 'scald') && dd.eyeFire) {
        if ((player._eyeFireCdUntil || 0) > t) return false;
        player.statuses.stun = 0;
        player.statuses.burn = 0; player.statuses.burnDmg = 0;
        player.statuses.scald = 0; player.statuses.scaldDmg = 0;
        player._eyeFireUntil = t + 6000;
        player._eyeFireCdUntil = t + 36000;
        let crit = (dd.eyeFigure || dd.eyeLife) ? 10 : 8;
        logCombat(`<span class="font-bold" style="color:#fb7185;text-shadow:0 0 6px #be123c;">【${dd.n}】</span>烈焰魔眼怒放，暈眩／燃燒瞬間淨化！10 分鐘內免疫燃燒，全爆擊 +${crit}%、額外傷害 +8、魔攻 +4。`, 'player-special');
        calcStats();
        return true;
    }
    return false;
}
function antEyeTryTrigger() { return dragonEyeTryTrigger('stone'); }
// ---------- 🐉 萊利的輔佐官：四大龍材料→積分（同模式角色共通桶）＋「多魯嘉7世傳家之寶」（10 積分/次·committed RNG） ----------
const ANT_POINT_VALUES = {
    mat_antharas_scale: 1, mat_antharas_bone: 2, mat_antharas_claw: 3, mat_antharas_blood: 4, mat_antharas_flesh: 5, mat_antharas_fang: 6, mat_antharas_eye: 7,
    mat_fafurion_scale: 1, mat_fafurion_bone: 2, mat_fafurion_claw: 3, mat_fafurion_blood: 4, mat_fafurion_flesh: 5, mat_fafurion_fang: 6, mat_fafurion_eye: 7,
    mat_lindvior_scale: 1, mat_lindvior_bone: 2, mat_lindvior_claw: 3, mat_lindvior_blood: 4, mat_lindvior_flesh: 5, mat_lindvior_fang: 6, mat_lindvior_eye: 7,
    mat_valakas_scale:  1, mat_valakas_bone:  2, mat_valakas_claw:  3, mat_valakas_blood:  4, mat_valakas_flesh:  5, mat_valakas_fang:  6, mat_valakas_eye:  7
};
function _antPointsKey() { return 'lineage_idle_antharas_points' + modeSuffix(!!player.classicMode); }
function antPointsGet() { return Math.max(0, parseInt(_lzGet(_antPointsKey()) || '0', 10) || 0); }
function antPointsAdd(n) { let v = antPointsGet() + Math.floor(n); _lzSet(_antPointsKey(), String(Math.max(0, v))); return v; }
function antPointsExchange(itemId) {   // 兌換身上全部該材料
    let per = ANT_POINT_VALUES[itemId]; if (!per) return;
    let insts = player.inv.filter(i => i.id === itemId && (i.cnt || 0) > 0);
    if (!insts.length) { logSys('<span class="text-red-400">身上沒有這種材料。</span>'); return; }
    let cnt = insts.reduce((s, i) => s + (i.cnt || 1), 0);
    let uids = new Set(insts.map(i => i.uid));
    player.inv = player.inv.filter(i => !uids.has(i.uid));
    let total = antPointsAdd(per * cnt);
    logSys(`<span class="text-emerald-300">兌換 ${DB.items[itemId].n} ×${cnt} → 積分 +${per * cnt}（目前 ${total} 分）。</span>`);
    saveGame(); updateUI(); renderTabs();
    let _c = document.getElementById('interaction-content'); if (_c) renderRileyAide(_c);
}
function antPointsExchangeAll() {   // 一鍵兌換身上所有四大龍可兌換材料（保留四龍之心）
    let gained = 0, itemsCnt = 0;
    player.inv = player.inv.filter(i => {
        let per = ANT_POINT_VALUES[i.id];
        if (!per || (i.cnt || 0) <= 0) return true;
        let c = i.cnt || 1;
        gained += per * c; itemsCnt += c;
        return false;
    });
    if (!gained) { logSys('<span class="text-red-400">身上沒有可兌換的四大龍素材（龍之心不會被兌換）。</span>'); return; }
    let total = antPointsAdd(gained);
    logSys(`<span class="text-emerald-300 font-bold">✨ 一鍵兌換四大龍素材共 ${itemsCnt} 個 → 積分 +${gained}（目前 ${total} 分）。</span>`);
    saveGame(); updateUI(); renderTabs();
    let _c = document.getElementById('interaction-content'); if (_c) renderRileyAide(_c);
}
// 傳家之寶獎池（機率%·總和100）：裝備類 10% 機率附加祝福
const ANT_HEIRLOOM_POOL = [
    ['gold_1m', 20],
    ['rng_water', 6], ['rng_earth', 6], ['rng_wind', 6], ['rng_fire', 6],
    ['wpn_demon_axe', 4], ['wpn_ori_dagger', 4], ['wpn_official_2h', 4], ['wpn_dual_silver', 4], ['wpn_chain_destroyer', 4],
    ['wpn_qigu_obsidian', 4], ['wpn_steel_manawand_red', 4], ['wpn_steel_manawand_blue', 4], ['wpn_rotten_longbow', 4],
    ['arm_ancient_dragonscale_wind', 3], ['arm_ancient_dragonscale_fire', 3], ['arm_ancient_dragonscale_earth', 3], ['arm_ancient_dragonscale_water', 3],
    ['armguard_archer', 3], ['armguard_fighter', 3],
    ['rng_sage', 0.5], ['acc_thebes_horus', 0.5], ['acc_thebes_anubis', 0.5], ['blt_thebes_osiris', 0.5]
];
function antHeirloomOpen() {
    if (antPointsGet() < 10) { logSys('<span class="text-red-400">積分不足（開啟一次需 10 積分）。</span>'); return; }
    _lzSet(_antPointsKey(), String(antPointsGet() - 10));
    player.antHeirSeq = (player.antHeirSeq || 0) + 1;   // 🔒 committed RNG：序號入存檔·SL 不可重抽
    let r = _seededFloat(player.enSeed + '|antheir|' + player.antHeirSeq) * 100, acc = 0, pick = null;
    for (let i = 0; i < ANT_HEIRLOOM_POOL.length; i++) { acc += ANT_HEIRLOOM_POOL[i][1]; if (r < acc) { pick = ANT_HEIRLOOM_POOL[i][0]; break; } }
    if (!pick) pick = 'gold_1m';
    if (pick === 'gold_1m') {
        player.gold += 1000000;
        logSys('<span class="text-yellow-300 font-bold">📦 多魯嘉7世傳家之寶：1,000,000 金幣！</span>');
    } else {
        gainItem(pick, 1);
        let dd = DB.items[pick];
        if (dd && (dd.type === 'wpn' || dd.type === 'arm' || dd.type === 'acc') && _seededFloat(player.enSeed + '|antheirb|' + player.antHeirSeq) < 0.10) {
            let inst = player.inv.slice().reverse().find(i => i.id === pick);
            if (inst) { inst.bless = true; logSys('<span class="text-cyan-300 font-bold">✨ 寶物受到祝福！</span>'); }
        }
        logSys(`<span class="text-yellow-300 font-bold">📦 多魯嘉7世傳家之寶：</span>獲得 <span class="text-amber-200">${dd ? dd.n : pick}</span>！`);
    }
    saveGame(); updateUI(); renderTabs();
    let _c = document.getElementById('interaction-content'); if (_c) renderRileyAide(_c);
}
function renderRileyAide(div) {
    let totalAllPts = 0;
    let groups = [
        { title: '🐉 安塔瑞斯素材', cls: 'text-amber-300', pfx: 'mat_antharas_' },
        { title: '🌊 法利昂素材',   cls: 'text-sky-300',   pfx: 'mat_fafurion_' },
        { title: '🌪️ 林德拜爾素材', cls: 'text-emerald-300', pfx: 'mat_lindvior_' },
        { title: '🔥 巴拉卡斯素材', cls: 'text-rose-300',  pfx: 'mat_valakas_' }
    ];
    let groupHtml = groups.map(g => {
        let ids = Object.keys(ANT_POINT_VALUES).filter(id => id.startsWith(g.pfx));
        let groupOwned = 0;
        let rows = ids.map(id => {
            let have = player.inv.filter(i => i.id === id).reduce((s, i) => s + (i.cnt || 0), 0);
            groupOwned += have; totalAllPts += have * ANT_POINT_VALUES[id];
            return `<div class="flex items-center justify-between mb-1 text-xs"><span>${DB.items[id].n} <span class="text-slate-400">+${ANT_POINT_VALUES[id]}分·持有 ${have}</span></span><button onclick="antPointsExchange('${id}')" ${have ? '' : 'disabled'} class="btn text-xs px-2 py-0.5 rounded ${have ? 'bg-slate-700 hover:bg-slate-600 border-slate-500' : 'bg-slate-800 border-slate-700 opacity-40 cursor-not-allowed'}">兌換</button></div>`;
        }).join('');
        return `<details ${groupOwned > 0 || g.pfx === 'mat_antharas_' ? 'open' : ''} class="border border-slate-700 rounded p-2 mb-2 bg-slate-900/40"><summary class="cursor-pointer font-bold ${g.cls} text-xs mb-1">${g.title}${groupOwned > 0 ? ` <span class="text-emerald-300">（持有 ${groupOwned}）</span>` : ''}</summary><div class="pt-1">${rows}</div></details>`;
    }).join('');
    let pts = antPointsGet();
    div.innerHTML = `
      <div class="text-sm space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div class="text-amber-300 font-bold">目前積分：${pts}（同模式共通）</div>
          <button onclick="antPointsExchangeAll()" ${totalAllPts > 0 ? '' : 'disabled'} class="btn text-xs px-2.5 py-1 rounded font-bold ${totalAllPts > 0 ? 'bg-emerald-700 hover:bg-emerald-600 border-emerald-500' : 'bg-slate-800 border-slate-700 opacity-50 cursor-not-allowed'}">一鍵全兌換${totalAllPts > 0 ? ` (+${totalAllPts}分)` : ''}</button>
        </div>
        <div class="max-h-64 overflow-y-auto pr-1">${groupHtml}</div>
        <button onclick="antHeirloomOpen()" ${pts >= 10 ? '' : 'disabled'} class="btn w-full font-bold py-2 rounded ${pts >= 10 ? 'bg-purple-700 hover:bg-purple-600 border-purple-500' : 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed'}">📦 開啟 多魯嘉7世傳家之寶（10 積分）</button>
        <div class="text-xs text-slate-400">支援兌換四大龍（安塔瑞斯／法利昂／林德拜爾／巴拉卡斯）之鱗／骨／爪／血／肉／牙／眼；四龍之心為鍛造專用不會被兌換。</div>
      </div>`;
}
// 擊敗傳送門「遺忘之島」後：進入遺忘之島本島
function oblivionOnPortalKill() {
    state.oblivion = 'island';
    logSys('<span class="text-cyan-300 font-bold">🏝️ 迷霧散去，你發現了遺忘之島！</span>');
    enterOblivionMap('oblivion_island');
    if (!state.ff) saveGame();
}
// 依斯巴：港口搭船 UI
function renderIsbaTravel(el) {
    el.innerHTML = `
        <div class="flex flex-col gap-3 p-1">
            <div class="text-slate-300 text-sm leading-relaxed">依斯巴：要搭船前往遺忘之島嗎？那是一座被迷霧籠罩的孤島……航程中無法選擇地圖，也無法使用傳送。</div>
            <div class="flex items-center justify-between gap-2 bg-slate-800/60 border border-slate-600 rounded p-3">
                <div class="text-sm text-slate-200 leading-relaxed">前往 <span class="text-cyan-300 font-bold">遺忘之島</span><br><span class="text-xs text-slate-400">費用：100,000 金幣（目前持有：${(player.gold||0).toLocaleString()}）</span></div>
                <button class="btn bg-cyan-700 hover:bg-cyan-600 border-cyan-500 py-2 px-4 font-bold shrink-0" onclick="startOblivion()">⛵ 前往遺忘之島</button>
            </div>
        </div>`;
}
// 紀錄結算：更新本次紀錄與最高紀錄（更高樓層優先；同樓層比時間短）
//   席琳的世界 與 一般 兩種狀態各自獨立計算（席琳期間中途無法切換，故以結算當下的狀態歸類）
function prideRecord(floor) {
    let key = sherineWorldActive() ? 'prideRankSherine' : 'prideRank';
    if (!player[key]) player[key] = { best: null, last: null, isNew: false };
    let r = player[key];
    let ms = state.prideStartMs ? (Date.now() - state.prideStartMs) : 0;
    r.last = { floor: floor, ms: ms };
    let b = r.best;
    if (!b || floor > b.floor || (floor === b.floor && ms < b.ms)) {
        r.best = { floor: floor, ms: ms };
        r.isNew = true;
    } else {
        r.isNew = false;
    }
}

// ======================= 🌀 時空裂痕（Spacetime Rift）=======================
// 單一戰場、時間制：停留越久 → 抽怪等級範圍越高、頭目越多。狀態存於 state（非存檔，重載回村）。
// 進入消耗 1 顆 龜裂之核(mat_crack_core)；離開以「停留時間」記入排名並產生待領獎勵（潘朵拉權重抽 1 件）。
const RIFT_DRAGONS = ['antaras', 'fafurion', 'valakas', 'lindvior'];           // 四大龍：30 分後才入池、場上至多 1 隻
const RIFT_DRAGON_NAMES = ['安塔瑞斯', '法利昂', '巴拉卡斯', '林德拜爾'];
function riftCoreCount() { return player.inv.reduce((s, i) => s + (i.id === 'mat_crack_core' ? (i.cnt || 1) : 0), 0); }
function enterRift() {
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked('rift_battle')) return;
    if (player.statuses && (player.statuses.stone > 0 || player.statuses.paralyze > 0 || player.statuses.freeze > 0 || player.statuses.stun > 0 || player.statuses.sleep > 0)) {
        logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法進入時空裂痕。'); return;
    }
    if (player.riftRewardMs != null) { logSys('<span class="text-amber-300">請先在時空裂痕入口「領取獎勵」，才能再次進入。</span>'); return; }
    let _ci = player.inv.findIndex(i => i.id === 'mat_crack_core' && (i.cnt || 1) >= 1);
    if (_ci < 0) { logSys('<span class="text-red-400">需要 1 顆 龜裂之核 才能進入時空裂痕（希培利亞村莊・巴特爾，以時空裂痕碎片×100 製作）。</span>'); return; }
    let _c = player.inv[_ci]; if ((_c.cnt || 1) > 1) _c.cnt -= 1; else player.inv.splice(_ci, 1);
    renderTabs(true);
    state.riftRun = true;
    state.riftStartMs = Date.now();
    state.riftBossDue = Date.now() + 300000;   // 首隻強制頭目在 5 分鐘
    enterRiftMap();
    saveGame();
}
function enterRiftMap() {   // 仿 enterPrideFloor 的戰鬥進場（不走 changeMap，避免清掉 riftRun）
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked('rift_battle')) return false;
    saveSiegeBossHp();
    mapState.current = 'rift_battle';
    player.lastBattleMap = 'rift_battle';
    mapState.mobs = [null, null, null, null, null];
    state._kbRespawnAt = null;
    mapState.forceBoss = false;
    mapState.targetIdx = -1;
    let t0 = state.ticks;
    mapState.spawnAt = [t0 + 30, t0 + 15, t0 + 45];
    mapState.suppressSiegeBoss = true;
    if (typeof auditReset === 'function') auditReset();
    try { if (typeof closeWarehouseWindow === 'function') closeWarehouseWindow(); } catch (e) {}   // 🏦 v3.5.94 同 enterPrideFloor：不經 changeMap 的戰鬥進場，浮動倉庫視窗必須一併關閉，否則可帶進時空裂痕
    if (!state.ff) {
        let mapPanel = document.getElementById('town-view').parentElement;
        document.getElementById('battle-view').classList.remove('hidden');
        document.getElementById('combat-log-panel').classList.remove('hidden');
        document.getElementById('town-view').classList.add('hidden');
        document.getElementById('town-view').classList.remove('flex');
        mapPanel.classList.remove('flex-1', 'overflow-hidden');
        try { applyAreaBackground(); } catch (e) {}
        logSys('<span class="font-bold" style="color:#c4b5fd;">--- 🌀 你撕開時空，踏入了裂痕…… ---</span>');
        renderMobs();
        syncMapSelectors();
        updateUI();
    }
}
function riftEndRun() {   // 離開裂痕：記排名 + 產生待領獎勵
    if (!state.riftRun) return;
    let stayMs = Math.max(0, Date.now() - (state.riftStartMs || Date.now()));
    riftRecord(stayMs);
    player.riftRewardMs = stayMs;
    state.riftRun = false; state.riftStartMs = 0; state.riftBossDue = 0;
    logSys(`<span class="font-bold" style="color:#c4b5fd;">🌀 你離開了時空裂痕，本次停留 ${fmtPrideTime(stayMs)}。請至時空裂痕入口「領取獎勵」。</span>`);
}
function riftEvacuate() {   // 🌀 主動撤離：與戰死等價（照樣記停留時間＋產生待領獎勵），只是不死、回到入口
    if (!state.riftRun) return;
    if (player.statuses && (player.statuses.stone > 0 || player.statuses.paralyze > 0 || player.statuses.freeze > 0 || player.statuses.stun > 0 || player.statuses.sleep > 0)) {
        logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法撤離。'); return;
    }
    riftEndRun();            // 記排名 + 產生待領獎勵 + 清 state.riftRun
    setMapSelectors('town_rift');
    changeMap(true);         // 回入口安全區：補滿 HP/MP、清狀態、渲染領獎按鈕
    saveGame();
}
function riftRecord(ms) {
    let key = sherineWorldActive() ? 'riftRankSherine' : 'riftRank';
    if (!player[key]) player[key] = { best: null, last: null, isNew: false };
    let r = player[key];
    r.last = { ms: ms };
    if (!r.best || ms > r.best.ms) { r.best = { ms: ms }; r.isNew = true; } else { r.isNew = false; }
}
function claimRiftReward() {
    if (player.riftRewardMs == null) { logSys('<span class="text-slate-400">目前沒有可領取的時空裂痕獎勵。</span>'); return; }
    let stayMin = Math.floor(player.riftRewardMs / 60000);
    let itemId = drawRiftReward(stayMin);
    player.riftRewardMs = null;
    if (itemId && DB.items[itemId]) {
        gainItem(itemId, 1);
        logSys(`<span class="text-amber-300 font-bold">🎁 時空裂痕獎勵（停留 ${stayMin} 分）：</span>你獲得了 <span class="${DB.items[itemId].c || 'text-white'} font-bold">${DB.items[itemId].n}</span>！`);
    } else {
        logSys('<span class="text-slate-400">這次的時空裂痕未凝聚出任何獎勵。</span>');
    }
    saveGame();
    // 🌀 修：時空裂痕入口已改為「地圖告示 NPC → 浮動視窗」(openTownFloatWindow → renderRiftEntrance 畫進 #interaction-content)，
    //    renderTownNPCs 只重畫地圖並把 #town-npc-container 收合、不再產生入口內容 → 舊寫法刷不到浮動視窗，
    //    導致領獎後按鈕仍停在「（可領取）」、龜裂之核持有數也不更新（純顯示誤導，riftRewardMs 守衛已防重複領取）。
    //    改為就地重繪浮動視窗內容；⚠️ renderRiftEntrance 是 appendChild（不自行清空），必須先清空否則會疊出第二份入口。
    let _c = document.getElementById('interaction-content');
    if (_c) { _c.innerHTML = ''; renderRiftEntrance(_c); }
    updateUI();
}
function drawRiftReward(stayMin) {   // 潘朵拉權重抽 1 件：<30分排除權重1物品；≥30分納入、權重=max(1,分鐘-30)；非權重1物品不額外×2
    let includeW1 = stayMin >= 30;
    let w1w = includeW1 ? Math.max(1, stayMin - 30) : 0;   // 30分→1、1小時(60分)→30
    let total = 0, pool = [];
    for (let id in DB.items) {
        if (DB.items[id].eff === 'card') continue;   // 怪物卡只進黑市／收購 NPC，不加入裂痕獎勵池
        let w = DB.items[id].gachaWeight;
        if (w === undefined) w = 100;
        if (w <= 0) continue;
        if (w === 1) { if (!includeW1) continue; w = w1w; }
        total += w; pool.push({ id: id, w: w });
    }
    if (total <= 0) return null;
    let rand = lootRng('rift') * total, acc = 0;   // 🎲 committed RNG（防 SL 重抽裂痕停留領取獎勵）
    for (let it of pool) { acc += it.w; if (rand <= acc) return it.id; }
    return pool[pool.length - 1].id;
}
// 時空裂痕出怪：依停留時間動態抽「等級範圍內」怪物（沿用既有怪定義，故經驗/掉落正常）
// 🌀 時空裂痕難度遞增：停留滿 30 分後，每多 1 整分鐘，怪物「攻擊力與技能傷害」+20%（線性·僅 rift_battle 內生效；30分=×1、31分=×1.2、60分=×7）
function riftDamageMult() {
    if (!state.riftRun) return 1;
    let minutes = Math.floor((Date.now() - (state.riftStartMs || Date.now())) / 60000);
    return 1 + 0.2 * Math.max(0, minutes - 30);
}
// 🛡️ 終局地圖判定＆多角色組隊（主玩家＋存活隊員）動態難度縮放
const EG_ENDGAME_MAPS = new Set([
    'sandworm_lair', 'zeros_lair', 'dark_dragon_1f', 'dark_dragon_2f',
    'rasta_silent_hall', 'rasta_giltas_throne',
    'ut_outer', 'ut_inner', 'balrog_fort', 'balrog_throne',
    'ant_eroded', 'faf_eroded', 'lin_eroded', 'val_eroded',
    'forgotten_island', 'fi_deep'
]);
function egIsEndgameMap(mapId, mob) {
    if (typeof sherineWorldActive === 'function' && sherineWorldActive()) return true;
    if (mapId && (EG_ENDGAME_MAPS.has(mapId) || /^(ant_|faf_|lin_|val_|hal_|aur_|dom_|ken_raid_|aq_raid_|ut_|balrog_)/.test(mapId))) return true;
    if (mob && (mob.lv || 1) >= 75) return true;
    return false;
}
function egEffectiveSquadSize(mob) {
    let p = 1;
    let mobLv = (mob && mob.lv) || 1;
    let allies = (typeof player !== 'undefined' && player && Array.isArray(player.allies)) ? player.allies : [];
    for (let i = 0; i < allies.length; i++) {
        let a = allies[i];
        if (!a || a._downed || (a.curHp || 0) <= 0) continue;
        p += ((a.lv || 1) >= mobLv - 15) ? 1.0 : 0.25;   // 等差保護：低於怪 Lv-15 的小號只計 0.25 戰力權重
    }
    return Math.min(8, Math.max(1, Number(p.toFixed(2))));
}
function isDailyLimitedBossMap(mapKey) {
    if (!mapKey) return false;
    if (mapKey === 'rasta_giltas_throne') return true;
    if (typeof DRAGON_RAID_LAIRS !== 'undefined' && DRAGON_RAID_LAIRS && DRAGON_RAID_LAIRS[mapKey]) return true;
    return false;
}
function egSquadRewardProfile(mob) {
    let P = (mob && mob._squadP > 1) ? mob._squadP : 1;
    let extra = Math.max(0, P - 1);
    if (extra <= 0 || !mob || !mob._sherine) {
        return { expBonusPct: 0, goldBonusPct: 0, relicDropMult: 1, bossShardBonus: 0, bossExtraRollChance: 0 };
    }
    if (mob._sherineMad) {
        // 🔥 瘋狂席琳：完整組隊獎勵（經驗 +8%/人、金幣 +10%/人、遺物石掉率 +10%/人、BOSS 保底碎片 2×extra、P≥4 BOSS 額外戰利品重骰 10%～40%）
        return {
            expBonusPct: Math.round(extra * 8),
            goldBonusPct: Math.round(extra * 10),
            relicDropMult: Number((1 + extra * 0.10).toFixed(3)),
            bossShardBonus: mob.boss ? Math.round(extra * 2) : 0,
            bossExtraRollChance: (mob.boss && P >= 4) ? Math.min(0.40, 0.10 + (P - 4) * 0.075) : 0
        };
    }
    // 🔮 普通席琳：僅開放「經驗」與「遺物石掉率」為瘋狂席琳的一半（+4%/人、+5%/人）
    return {
        expBonusPct: Math.round(extra * 4),
        goldBonusPct: 0,
        relicDropMult: Number((1 + extra * 0.05).toFixed(3)),
        bossShardBonus: 0,
        bossExtraRollChance: 0
    };
}
function egSquadScaleParams(mob) {
    let P = egEffectiveSquadSize(mob);
    let extra = Math.max(0, P - 1);
    let isBoss = !!(mob && mob.boss);
    let isSherine = !!(mob && mob._sherine);
    let isMad = !!(isSherine && mob._sherineMad);
    // ⚖️ v4.50 終局對齊組隊縮放：Lv.80+ 吃滿 100%，前中期依等級平滑保護（最低 35%），單人 P=1 全部為 0
    // 一般怪依環境三階分流：一般地圖 / 一般席林 / 瘋狂席林（單人基礎不變）
    let lvFactor = Math.min(1, Math.max(0.35, ((mob && mob.lv) || 1) / 80));
    let hpStep = isBoss ? 1.0 : (isMad ? 0.90 : (isSherine ? 0.70 : 0.50));
    let drStep = isBoss ? 8 : (isMad ? 7 : (isSherine ? 5 : 3));
    let dmgStep = isBoss ? 0.15 : (isMad ? 0.13 : (isSherine ? 0.10 : 0.06));
    let acStep = isBoss ? 10 : (isMad ? 8 : (isSherine ? 6 : 4));
    let mrStep = isBoss ? 20 : (isMad ? 16 : (isSherine ? 12 : 8));
    let eleStep = isBoss ? 8 : (isMad ? 7 : (isSherine ? 5.5 : 4));
    let eleCap = isBoss ? 55 : (isMad ? 48 : (isSherine ? 38 : 28));
    let mdrStep = isBoss ? 5 : (isMad ? 4.5 : (isSherine ? 3.5 : 2.5));
    let mdrCap = isBoss ? 35 : (isMad ? 30 : (isSherine ? 24 : 18));
    let hpMult = Number((1 + extra * hpStep).toFixed(3));
    let drAdd = Math.round(extra * drStep * lvFactor);
    let dmgMult = Number((1 + extra * dmgStep).toFixed(3));
    let acAdd = -Math.round(extra * acStep * lvFactor);
    let mrAdd = Math.round(extra * mrStep * lvFactor);
    let eleResPct = Math.min(eleCap, Math.round(extra * eleStep * lvFactor));
    let magicDrPct = Math.min(mdrCap, Math.round(extra * mdrStep * lvFactor));
    let relicQualityBoostPct = Math.round(extra * 7);
    return { P, hpMult, drAdd, dmgMult, acAdd, mrAdd, eleResPct, magicDrPct, relicQualityBoostPct };
}
function egSquadApplyIncomingDmg(target, dmg, ele, isMagic) {
    if (!target || !(dmg > 0)) return Math.max(0, dmg || 0);
    let cur = Math.floor(dmg);
    if (target._squadEleResPct > 0 && ele && (ele === 'fire' || ele === 'water' || ele === 'earth' || ele === 'wind')) {
        cur = Math.max(1, Math.floor(cur * (1 - target._squadEleResPct / 100)));
    }
    if (target._squadMagicDrPct > 0 && isMagic) {
        cur = Math.max(1, Math.floor(cur * (1 - target._squadMagicDrPct / 100)));
    }
    return cur;
}
function egApplySquadScaling(mob) {
    if (!mob || mob._squadScaled) return;
    let sc = egSquadScaleParams(mob);
    mob._squadP = sc.P;
    mob._squadHpMult = sc.hpMult;
    mob._squadDrAdd = sc.drAdd;
    mob._squadDmgMult = sc.dmgMult;
    mob._squadAcAdd = sc.acAdd;
    mob._squadMrAdd = sc.mrAdd;
    mob._squadEleResPct = sc.eleResPct;
    mob._squadMagicDrPct = sc.magicDrPct;
    mob._squadScaled = true;
    if (sc.hpMult > 1) {
        mob.hp = Math.max(1, Math.round((mob.hp || 1) * sc.hpMult));
        mob.curHp = mob.hp;
    }
    if (sc.drAdd > 0) mob.dr = (mob.dr || 0) + sc.drAdd;
    if (sc.acAdd < 0) mob.ac = (mob.ac || 0) + sc.acAdd;
    if (sc.mrAdd > 0) mob.mr = (mob.mr || 0) + sc.mrAdd;
}

// 🛡️ v4.20 / v4.21 終局王判定單一來源（供防禦重塑與 BOSS 分階自動回血／狂暴再生共用）
function isEndBossMob(mob) {
    if (!mob || !mob.boss) return false;
    return !!(
        (typeof egIsLightDarkDragonEndBoss === 'function' && egIsLightDarkDragonEndBoss(mob)) ||
        /^(ant_antharas|faf_fafurion|lin_lindvior|val_valakas)_mad$/.test(mob.id || '') ||
        /^(被侵蝕的瘋狂|毀滅的闇龍・哈爾巴斯|狂亂的光龍・奧拉奇里亞)/.test(mob.n || '') ||
        /煉獄真身|滅世真身/.test(mob.n || '') ||
        (typeof egIsReaperBoss === 'function' && egIsReaperBoss(mob)) ||
        (mob.domBoss && (mob.domFloor || 0) >= 8)
    );
}

// 🛡️ v4.20 終局怪物防禦重塑（四維抗性＋雙％減傷＋硬皮 30% 底限；不動 Lv.1~54 新手地圖）
function applyMonsterDefenseRebalance(mob, mapId) {
    if (!mob || mob._defRebalanced) return;
    let mid = String(mapId || (typeof mapState !== 'undefined' && mapState ? mapState.current : '') || '');
    if (mob._pvpDuelFoe || mob.siegeEnemy || mob.race === '建築' || mob.race === '血盟') return;
    if ((typeof isSiegeArea === 'function' && isSiegeArea(mid)) || mid.startsWith('pvp')) return;
    let lv = Math.max(1, Number(mob.lv) || 1);
    let isBoss = !!mob.boss;
    let isSherine = !!mob._sherine;
    let isMad = !!(mob._sherine && mob._sherineMad);
    let isEndBoss = isEndBossMob(mob);
    mob._isEndBoss = isEndBoss;
    if (!isSherine && !isMad && !isEndBoss && lv < 55) return;   // 👶 Lv.1~54 一般地圖完全不動
    mob._defRebalanced = true;

    let baseMr = Math.max(0, Number(mob._baseMrBeforeSherine != null ? mob._baseMrBeforeSherine : mob.mr) || 0);
    let drAdd = 0, physDr = 0, magDr = 0, mainRes = 0, otherRes = 0, statusRes = 0;

    if (isMad) {
        drAdd = isBoss ? 40 : 20;
        physDr = isBoss ? 38 : 25;
        magDr  = isBoss ? 38 : 25;
        mob.mr = Math.min(680, Math.max(Number(mob.mr) || 0, Math.floor(baseMr * 1.85)));
        mainRes = isBoss ? 75 : 60;
        otherRes = 35;
        statusRes = isBoss ? 65 : 45;
    } else if (isSherine) {
        drAdd = isBoss ? 20 : 10;
        physDr = isBoss ? 25 : 15;
        magDr  = isBoss ? 25 : 15;
        mob.mr = Math.min(520, Math.max(Number(mob.mr) || 0, Math.floor(baseMr * 1.55)));
        mainRes = isBoss ? 60 : 45;
        otherRes = 25;
        statusRes = isBoss ? 50 : 30;
    } else if (isBoss) {
        drAdd = 15 + Math.min(10, Math.floor(Math.max(0, lv - 55) / 4));
        physDr = 15;
        magDr  = 15;
        mob.mr = Math.min(420, Math.max(Number(mob.mr) || 0, Math.floor(baseMr * 1.25)));
        mainRes = 40;
        otherRes = 20;
        statusRes = 35;
    } else {
        drAdd = 5 + Math.min(5, Math.floor(Math.max(0, lv - 55) / 6));
        physDr = 8;
        magDr  = 8;
        mainRes = 25;
        otherRes = 10;
        statusRes = 15;
    }

    if (isEndBoss) {
        let _wCfg = (typeof getMobWorldTierConfig === 'function') ? getMobWorldTierConfig(mob) : null;
        if (_wCfg) {
            // 🌍 v4.62.1 終局王防禦依世界分階（避免一般世界打一般世界最終王撞上瘋狂席琳門檻）
            let rawDr = Number(mob.dr) || 0;
            if (_wCfg.endDrScale < 1 && rawDr > 0) mob.dr = Math.round(rawDr * _wCfg.endDrScale);
            drAdd = _wCfg.endDr;
            physDr = _wCfg.endPctDr;
            magDr  = _wCfg.endPctDr;
            if (_wCfg.key === 'mad') {
                mob.mr = Math.min(850, Math.max(Number(mob.mr) || 0, _wCfg.endMr));
            } else {
                mob.mr = _wCfg.endMr;
            }
            mainRes = _wCfg.endResMain;
            otherRes = _wCfg.endResOther;
            statusRes = _wCfg.endStatusRes;
            mob._hardSkinFortified = _wCfg.floorPct > 0;
            mob._hardSkinFloorPct = _wCfg.floorPct > 0 ? 0.30 : 0;
        } else {
            drAdd = Math.max(drAdd, isMad ? 60 : 45);
            physDr = Math.max(physDr, isMad ? 50 : 45);
            magDr  = Math.max(magDr,  isMad ? 50 : 45);
            let endMrCap = isMad ? 850 : 750;
            mob.mr = Math.min(endMrCap, Math.max(Number(mob.mr) || 0, isMad ? 750 : 650));
            mainRes = Math.max(mainRes, 80);
            otherRes = Math.max(otherRes, 45);
            statusRes = Math.max(statusRes, 75);
            mob._hardSkinFloorPct = 0.30;
            mob._hardSkinFortified = true;
        }
    }

    mob.dr = (Number(mob.dr) || 0) + drAdd;
    mob.physDrPct = Math.max(Number(mob.physDrPct) || 0, physDr);
    mob.magDrPct  = Math.max(Number(mob.magDrPct) || 0, magDr);
    mob._statusResPct = Math.max(Number(mob._statusResPct) || 0, statusRes);

    // 依 mob.e 自動賦予四屬性＋無屬性抗性（只升不降，尊重個別怪物自訂高抗）
    let e = mob.e;
    if (e === 'fire' || e === 'water' || e === 'wind' || e === 'earth') {
        ['fire', 'water', 'wind', 'earth'].forEach(el => {
            let k = 'res' + el[0].toUpperCase() + el.slice(1);
            mob[k] = Math.max(Number(mob[k]) || 0, el === e ? mainRes : otherRes);
        });
        mob.resNone = Math.max(Number(mob.resNone) || 0, otherRes);
    } else {
        let bal = Math.round((mainRes + otherRes) / 2);
        ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'].forEach(k => {
            mob[k] = Math.max(Number(mob[k]) || 0, bal);
        });
    }
}

// 🔮 席琳的世界：怪物強化＋恩賜（spawnMob 與 spawnRiftMob 共用單一事實來源；時空裂痕也吃席琳世界）
function applySherineBuff(idx) {
    let _m = mapState.mobs[idx];
    if (!_m) return;
    // 攻城區與血盟敵人除外，其餘怪物強化＋報酬翻倍（平滑公式：HP×2.8/4.8、MR≤520/680、DR+Lv÷4/÷3、傷害×1.8/2.5）
    if (sherineWorldActive() && !isSiegeArea(mapState.current) && _m.race !== '血盟') {
        let _mad = sherineMadActive();   // 🔮 瘋狂的席琳世界：更高倍率（值＝[一般/瘋狂]）
        _m.hp = Math.floor(_m.hp * (_mad ? 4.8 : 2.8)); _m.curHp = _m.hp;
        _m.ac = (_m.ac || 0) - (_m.boss ? 20 : 10);
        let _baseMr = Math.max(0, Number(_m.mr) || 0);
        _m._baseMrBeforeSherine = _baseMr;
        _m.mr = _mad
            ? Math.min(680, Math.floor(_baseMr * 1.85))
            : Math.min(520, Math.floor(_baseMr * 1.55));
        _m.exp = Math.floor((_m.exp || 0) * (_mad ? 10 : 5));
        _m.goldMin = Math.floor((_m.goldMin || 0) * (_mad ? 10 : 5));
        _m.goldMax = Math.floor((_m.goldMax || 0) * (_mad ? 10 : 5));
        _m.hit = Math.floor((_m.hit || 0) * (_mad ? 2 : 1.5));
        _m.dr = (_m.dr || 0) + Math.floor((_m.lv || 1) / (_mad ? 3 : 4));
        _m._sherine = true;
        _m._sherineDmgMult = _mad ? 2.5 : 1.8;
        if (_mad) _m._sherineMad = true;
    }
    applyMonsterDefenseRebalance(_m, mapState.current);
    // 🤝 多角色組隊難度縮放（終局地圖／席琳世界；攻城／血盟／建築／PVP 除外）
    if (!isSiegeArea(mapState.current)
        && !(typeof mapState.current === 'string' && mapState.current.startsWith('pvp'))
        && _m.race !== '血盟' && _m.race !== '建築' && !_m.siegeEnemy && !_m._pvpDuelFoe
        && egIsEndgameMap(mapState.current, _m)) {
        egApplySquadScaling(_m);
    }
}
// 🔮 席琳的恩賜：席琳的世界中每次刷新 1% 機率讓場上一隻怪獲得恩賜（血盟除外）
//  一般席琳＝原版：每 3 分鐘最多一次、場上同時僅一隻、頭目(王)不被祝福；🔥 瘋狂席琳：無 3 分鐘冷卻、無「同時一隻」限制、頭目(王)亦可被祝福
function applySherineGrace(idx) {
    let _mad = sherineMadActive();   // 🔥 瘋狂席琳：無冷卻、無「同時一隻」、含頭目；一般席琳維持原版三限制
    if (sherineWorldActive() && !isSiegeArea(mapState.current)
        && mapState.mobs[idx] && mapState.mobs[idx].race !== '血盟'
        && (_mad || state.ticks >= (mapState.graceCdAt || 0))
        && (_mad || !mapState.mobs.some(m => m && m._grace))
        && Math.random() < 0.01) {
        let _gc = mapState.mobs.filter(m => m && !m._dead && m.curHp > 0 && m.race !== '血盟' && !m._grace && (_mad || !m.boss));   // 一般：排除頭目；瘋狂：含頭目；!m._grace：已恩賜的怪不可再被選中（防瘋狂模式對同一隻 boss 重複 ×10 HP 爆炸）
        if (_gc.length) {
            let g = _gc[Math.floor(Math.random() * _gc.length)];
            g._grace = true;
            g._graceDmgMult = 1.4;   // 平滑化恩賜傷害倍率 ×1.4（由 mobSherineDmgMult 統籌並封頂複合 ≤ 3.5×）
            g.hp = Math.floor(g.hp * 10); g.curHp = g.hp;        // HP×10 並完全恢復
            g.exp = Math.floor((g.exp || 0) * 10);
            g.goldMin = Math.floor((g.goldMin || 0) * 10);
            g.goldMax = Math.floor((g.goldMax || 0) * 10);
            if (!_mad) mapState.graceCdAt = state.ticks + 1800;  // 3 分鐘冷卻只在一般席琳設定（瘋狂無冷卻）
            logSys(`<span class="grace-badge font-bold">✦ 席琳的恩賜降臨！</span><span class="c-sherine font-bold">${g.n}</span><span class="text-red-300"> 獲得了席琳的力量……擊敗它以奪取豐厚的報酬！</span>`);
        }
    }
}
function spawnRiftMob(idx) {
    let elapsedSec = (Date.now() - (state.riftStartMs || Date.now())) / 1000;
    let inc = Math.floor(elapsedSec / 30);                 // 每 30 秒範圍 +1
    let minLv = Math.min(40, 1 + inc);                     // 最低封頂 40
    let maxLv = Math.min(100, 40 + inc);                   // 最高封頂 100
    let isBoss;
    if (elapsedSec >= 1200) {                              // 20 分後：每次 50/50 抽一般/頭目
        isBoss = Math.random() < 0.5;
    } else {                                               // 20 分內：一般怪為主，每 5 分鐘強制一隻頭目（不限場上頭目數）
        if (Date.now() >= (state.riftBossDue || Infinity)) { isBoss = true; state.riftBossDue = Date.now() + 300000; }
        else isBoss = false;
    }
    let mobId = pickRiftMob(isBoss, minLv, maxLv, elapsedSec) || pickRiftMob(!isBoss, minLv, maxLv, elapsedSec);
    if (!mobId) return;
    let base = DB.mobs[mobId];
    mapState.mobs[idx] = { ...base, curHp: base.hp, uid: uid(), _born: ++_mobBornSeq, _magCd: {}, justHit: false, st: newMobStatus() };
    applySherineBuff(idx);   // 🔮 時空裂痕也吃席琳世界：怪物強化＋_sherine（詞綴／×3掉／×2傷由 _sherine 帶動）；須在 initHardSkin 前
    if (mapState.mobs[idx].hard) initHardSkin(mapState.mobs[idx]);
    if (typeof egOnMobSpawn === 'function') egOnMobSpawn(mapState.mobs[idx], 'rift_battle');
    applySherineGrace(idx);   // 🔮 席琳的恩賜（1% 機率）
    if (base.boss && typeof vfxBossEntrance === 'function') { try { vfxBossEntrance(mapState.mobs[idx]); } catch (e) {} }   // 🐉 v3.4.95 時空裂痕頭目也播出場特效（函式內部吃 _vfxMute → 補跑不播）
    if (!state.ff) renderMobs();
}
// 🌅 變身鏈「非第一階」id 集合（transformTo 的目標·載入時建一次）：裂痕動態抽怪排除用
const _TRANSFORM_STAGE_IDS = (() => { const s = new Set(); for (const k in DB.mobs) { const t = DB.mobs[k] && DB.mobs[k].transformTo; if (t) s.add(t); } return s; })();
function pickRiftMob(boss, minLv, maxLv, elapsedSec) {
    let dragonOnField = mapState.mobs.some(m => m && RIFT_DRAGON_NAMES.includes(m.n));
    let pool = [];
    for (let id in DB.mobs) {
        let m = DB.mobs[id];
        if (!m || typeof m.lv !== 'number') continue;
        if (!!m.boss !== !!boss) continue;
        if (m.lv < minLv || m.lv > maxLv) continue;
        if (m.siegeEnemy || m.pledgeEnemy || m.race === '建築' || id === 'kari') continue;   // 排除攻城/血盟/建築/卡瑞
        if (_TRANSFORM_STAGE_IDS.has(id)) continue;   // 🌅 審查修：變身鏈中間/最終階（九尾/殺生石）不獨立入裂痕池——要打就從第一階（玉藻）開打，防最終階掉落表被跳關白拿
        if (RIFT_DRAGONS.includes(id)) {
            if (elapsedSec < 1800) continue;     // 四大龍：30 分後才入池
            if (dragonOnField) continue;          // 場上至多 1 隻四大龍
        }
        pool.push(id);
    }
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
}
function renderRiftEntrance(container) {
    let rankBlock = (r, sherine) => {
        r = r || { best: null, last: null, isNew: false };
        let lastTxt = r.last ? `停留時間 ${fmtPrideTime(r.last.ms)}` : '尚無紀錄';
        let bestTxt = r.best ? `停留時間 ${fmtPrideTime(r.best.ms)}` : '尚無紀錄';
        let newBadge = (r.isNew && r.best) ? ' <span class="text-yellow-300 font-bold animate-pulse">new</span>' : '';
        let titleCls = sherine ? 'c-sherine' : 'text-amber-300';
        let bodyCls = sherine ? 'text-green-300' : 'text-slate-200';
        let title = sherine ? '排名紀錄（席琳的世界）' : '排名紀錄（一般）';
        return `<div class="bg-slate-900/70 border ${sherine ? 'border-green-700/60' : 'border-slate-700'} rounded-lg p-3 text-sm leading-relaxed">
            <div class="${titleCls} font-bold mb-1">${title}</div>
            <div class="${bodyCls}">本次紀錄　${lastTxt}</div>
            <div class="${bodyCls}">最高紀錄　${bestTxt}${newBadge}</div>
        </div>`;
    };
    let cores = riftCoreCount();
    let pending = (player.riftRewardMs != null);
    let box = document.createElement('div');
    box.className = 'w-full mt-2 flex flex-col gap-3';
    box.innerHTML = `
        <button onclick="enterRift()" class="btn w-full py-4 text-xl font-bold bg-violet-800 hover:bg-violet-700 border border-violet-400 text-white shadow-lg">🌀 進入時空裂痕</button>
        <button onclick="claimRiftReward()" class="btn w-full py-4 text-xl font-bold ${pending ? 'bg-amber-700 hover:bg-amber-600 border-amber-400' : 'bg-slate-700 border-slate-500'} text-white shadow-lg">🎁 領取獎勵${pending ? '（可領取）' : '（無）'}</button>
        ${rankBlock(player.riftRank, false)}
        ${player.classicMode ? '' : rankBlock(player.riftRankSherine, true)}
        <div class="text-slate-500 text-xs">進入需消耗 <span class="text-amber-300">1 顆 龜裂之核</span>（目前持有 ${cores}）。停留越久排名越前、獎勵越好；裂痕內無法傳送，離開後須先領取上次獎勵才能再次進入。${player.classicMode ? '' : '一般與席琳的世界排名各自獨立。'}</div>`;
    container.appendChild(box);
}

function checkLvUp() {
    let up = false;
    while(player.lv < 100 && player.exp >= getExpReq(player.lv)) {
        player.exp -= getExpReq(player.lv);   // 達到「升下一等所需經驗」即扣除該需求並升一級（非累積）
        player.lv++;
        if(player.lv >= 50) player.bonus++;
        up = true;
    }
    if (up) {
        logSys(`<span class="text-yellow-400 font-bold text-lg">★★★ 升級了！目前等級 ${player.lv} ★★★</span>`);
        calcStats();
        player.hp = player.mhp; player.mp = player.mmp;
        try { vfxLevelUp(); } catch(e){}   // ✨ VFX：升級慶祝
        try { playSfx('levelup'); } catch(e){}   // 🔊 音效：升級
    }
}

// 🌑 v3.4.16 吉爾塔斯 HP 保留（統一收口·用戶：戰鬥中「離開」也適用）：離開 受詛咒的黑暗妖精聖地 的所有路徑
//    （回村/戰敗復活/切換地圖→changeMap js/11、瞬移→doTeleport js/02）皆呼叫本函式（內自帶地圖 gate·各路徑一次觸發不重複）。
//    吉爾塔斯存活「且已受傷」＋身上有 完整的召喚球 → 消耗 1 顆、記錄 player.giltasKeep={hp}（js/03 spawnMob 還原·一次性）＋系統提示；
//    沒有球 → 清除殘留紀錄（重進＝全新吉爾塔斯）；滿血未傷 → 不消耗（保留滿血＝重生等效·省球）。
function giltasKeepOnLeave() {
    if (!mapState || mapState.current !== 'cursed_dark_elf_sanctuary') return;
    let _gb = mapState.mobs && mapState.mobs.find(m => m && m.n === '吉爾塔斯' && m.curHp > 0);
    let _oi = player.inv.findIndex(i => i.id === 'item_summonorb_full' && (i.cnt || 1) >= 1);
    if (_gb && _gb.curHp < _gb.hp && _oi >= 0) {
        let _ob = player.inv[_oi];
        if ((_ob.cnt || 1) > 1) _ob.cnt -= 1; else player.inv.splice(_oi, 1);
        player.giltasKeep = { hp: Math.max(1, Math.floor(_gb.curHp)) };
        logSys(`<span class="text-cyan-300">完整的召喚球碎裂，將吉爾塔斯的傷勢（剩餘 HP ${player.giltasKeep.hp.toLocaleString()}）封印在原地——直到你再次進入前，牠不會恢復。</span>`);
        try { renderTabs(true); } catch (e) {}
    } else if (player.giltasKeep) {
        player.giltasKeep = null;   // 沒有完整的召喚球（或吉爾塔斯滿血）：清除殘留紀錄（重新進入＝全新吉爾塔斯）
    }
}
function revive() {
    player.dead = false;
    player.statuses = { stun: 0, freeze: 0, stone: 0, poison: 0, poisonDmg: 0, poisonTick: 0, burn: 0, burnDmg: 0, burnTick: 0, scald: 0, scaldDmg: 0, scaldTick: 0, bleed: 0, bleedDmg: 0, bleedTick: 0, sleep: 0, silence: 0, paralyze: 0, magicseal: 0 };  // 復活清除所有異常(含中毒/灼燒/燙傷)，避免復活後立即被持續傷害再次擊殺
    player.summon = null; player.charmed = null; player.manualCd = {}; player.hots = {}; player.buffs.sk_charm = 0;   // 🔧 v3.5.94 移除零讀取的舊制孤兒欄位 hot(單數)；團隊 HoT 休眠機制狀態一律存 hots(複數 dict)
    if (player.allies && player.allies.length) logSys('<span class="text-emerald-300">回城復活，協力傭兵仍在你身邊。</span>');   // 🔧 玩家死亡/復活不再解散傭兵，只有在傭兵公會選「解散」才會解除
    player.skills.forEach(s => { if(DB.skills[s] && DB.skills[s].summon) player.buffs[s] = 0; });   // 清除召喚 buff，避免復活後召喚消失卻長時間不自動重新召喚
    document.getElementById('btn-revive').classList.add('hidden');
    { let ip = document.getElementById('btn-revive-inplace'); if(ip) ip.classList.add('hidden'); }
    
    // 🗼 傲慢之塔：於塔中死亡回城復活 → 結束攀登（排名先依目前樓層結算）
    if (state.prideClimb) {
        if (state.prideRanked) prideRecord(state.prideFloor || 2);
        state.prideClimb = false; state.prideRanked = false; state.prideFloor = 0;
    }
    if (state.riftRun) riftEndRun();   // 🌀 裂痕內死亡：結算停留時間並產生待領獎勵
    if (state.oblivion) { state.oblivion = null; state._oblivionAdvance = false; }   // 🏝️ 旅程中死亡：回村並結束遺忘之島旅程
    if (state.antharas) { let _drc = activeDragonRaidCfg(); state.antharas = 0; state._dragonRaidKey = null; state._antAdvance = false; logSys(`<span class="${_drc.textCls}">${_drc.icon} 你在${_drc.name}倒下了……挑戰失敗不消耗每日次數，隨時可再次挑戰。</span>`); }   // 🐉 副本內死亡＝失敗（不耗每日次數·通關才記日鍵）
    // 🌑 v3.4.16 吉爾塔斯 HP 保留：改統一收口 giltasKeepOnLeave()——本函式尾端 changeMap(true) 會在切換地圖前觸發（回村/瞬移/切圖亦同一路徑），此處不再 inline 處理（避免雙重消耗）。
    // 👇 正確的新版起點邏輯
    let startMap = 'town_silver_knight';
    if (player.cls === 'mage') startMap = 'town_talking';
    else if (player.cls === 'elf') startMap = 'town_elf';
    else if (player.cls === 'dark') startMap = 'town_silent';
    else if (player.cls === 'illusion') startMap = 'town_hyperia';
    else if (player.cls === 'dragon') startMap = 'town_behemoth';
    else if (player.cls === 'warrior') startMap = 'town_heine';   // ⚔️ 戰士：海音
    else if (player.cls === 'fencer') startMap = 'town_silver_knight';   // ⚔️ 劍士：銀騎士之村
    else if (player.cls === 'royal') startMap = 'town_talking';   // 👑 王族：說話之島

    setMapSelectors(startMap);

    calcStats();
    changeMap(true);
    
    logSys(`<span class="text-green-300">一股神聖的力量將你的靈魂自虛空中召回，你在村莊甦醒了...</span>`);
    saveGame();   // 城鎮復活成功後自動存檔：固化死亡懲罰（傭兵解散、召喚清除等），避免重載又把狀態帶回
}

// 原地復活：返生術(消耗MP，無冷卻) 優先；否則用復活卷軸(消耗1張，設定15秒冷卻)。效果相同：恢復1~200 HP、不恢復MP、留在原地。
function reviveInPlace() {
    if(!player.dead) return;
    if((player.reviveScrollCd || 0) > 0) return;   // 冷卻中：返生術與復活卷軸都不可用
    let rk = DB.skills.sk_resurrection;
    let cost = rk ? player.d.getMpCost(rk.mp, rk.tier) : Infinity;
    let hasRez = player.skills.includes('sk_resurrection') && player.mp >= cost;
    let scroll = player.inv.find(i => i.id === 'scroll_revive');
    if(hasRez) {
        player.mp -= cost;   // 返生術：消耗MP，無冷卻
        logCombat('<span class="text-yellow-300 font-bold">返生術 發動！你從死亡邊緣原地復活了。</span>', 'heal');
    } else if(scroll) {
        scroll.cnt--;
        player.inv = player.inv.filter(i => i.cnt == null || i.cnt > 0);   // ⚠️ null-safe：cnt 未定義的舊存檔物品不得被當成 0 而靜默刪除
        player.reviveScrollCd = 15;   // 復活卷軸：15秒冷卻（僅存活時倒數）
        logCombat('<span class="text-yellow-300 font-bold">復活卷軸 發動！你從死亡邊緣原地復活了。</span>', 'heal');
    } else {
        return;
    }
    player.dead = false;
    player.statuses = { stun: 0, freeze: 0, stone: 0, poison: 0, poisonDmg: 0, poisonTick: 0, burn: 0, burnDmg: 0, burnTick: 0, scald: 0, scaldDmg: 0, scaldTick: 0, bleed: 0, bleedDmg: 0, bleedTick: 0, sleep: 0, silence: 0, paralyze: 0, magicseal: 0 };  // 復活清除所有異常(含中毒/灼燒/燙傷)，避免死亡迴圈
    player.hp = Math.min(player.mhp, roll(1, 200));   // 返生術/復活卷軸相同：1~200 隨機 HP、不恢復 MP
    player.summon = null; player.charmed = null; player.manualCd = {}; player.hots = {}; player.buffs.sk_charm = 0;   // 🔧 v3.5.94 移除零讀取的舊制孤兒欄位 hot(單數)；團隊 HoT 休眠機制狀態一律存 hots(複數 dict)
    player.skills.forEach(s => { if(DB.skills[s] && DB.skills[s].summon) player.buffs[s] = 0; });   // 清除召喚 buff，避免復活後召喚消失卻長時間不自動重新召喚
    document.getElementById('btn-revive').classList.add('hidden');
    { let ip = document.getElementById('btn-revive-inplace'); if(ip) ip.classList.add('hidden'); }
    calcStats(); updateUI();
    if (typeof playSelfFx === 'function') { try { playSelfFx('返生術', (typeof _partyMemberRect === 'function') ? _partyMemberRect(player) : null); } catch (e) {} }   // 🪦 v3.0.102 返生術/復活卷軸→於復活的玩家身上播返生術特效
    if (player.allies && player.allies.length) logSys('<span class="text-emerald-300">原地復活，協力傭兵仍在你身邊。</span>');
    saveGame();   // 原地復活成功後自動存檔（傭兵保留）
}

// 依條件決定是否顯示「原地復活」按鈕：未在冷卻中，且(學會返生術且MP足夠 或 持有復活卷軸)
function updateReviveInPlaceBtn() {
    let btn = document.getElementById('btn-revive-inplace');
    if(!btn) return;
    let onCd = (player.reviveScrollCd || 0) > 0;
    let rk = DB.skills.sk_resurrection;
    let cost = rk ? player.d.getMpCost(rk.mp, rk.tier) : Infinity;
    let hasRez = player.skills.includes('sk_resurrection') && player.mp >= cost;
    let hasScroll = player.inv.some(i => i.id === 'scroll_revive');
    if(player.dead && !onCd && (hasRez || hasScroll)) btn.classList.remove('hidden');
    else btn.classList.add('hidden');
}

// ===================== 異常狀態 / 召喚物 / 手動技能 引擎 =====================
