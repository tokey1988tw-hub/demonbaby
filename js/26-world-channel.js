// ========== 🌐 v3.6.50 世界頻道問答系統 ==========
//   ・玩家在世界頻道輸入列發問 → 隨機 1~3 名「線上玩家 NPC」回覆：可能認真回答、可能只是路過嘲笑。
//   ・答案盡量取自真實遊戲資料（DB.maps 出怪等級／DB.items 職業可用裝備／MASTERY_DATA 精通），不寫死攻略文字。
//   ・NPC 名字可點 → 嘲諷（依性向判定記仇並可能野外追殺）／感謝（好感回覆）／私訊（1 對 1 對話）。
//   ⚠️ 線上名冊仍是即時資料；最近私訊的 20 位 NPC 與對話摘要會寫進角色存檔，供「社交＞私訊」再次聯絡。

function _wcPick(list) { return (list && list.length) ? list[Math.floor(Math.random() * list.length)] : ''; }
function _wcEsc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function _wcMakeName() {
    return (typeof pvpRandomName === 'function') ? pvpRandomName() : ('玩家' + Math.floor(Math.random() * 100000));
}

// ---- NPC 名冊（記憶體·每位有人格、職業與固定性向）----
const WC_PERSONAS = ['helpful', 'veteran', 'sarcastic', 'newbie', 'trader'];
let _wcNpcSeq = 0;
let _wcNpcs = Object.create(null);          // id -> { name, persona, cls, alignmentValue, thanked, taunted, blocked }
let _wcMenuOpenId = null;                    // 目前展開嘲諷/感謝選單的 NPC（同時只開一個）
let _wcMenuDocHandler = null;                 // 點擊選單外時關閉浮動選單
let _wcAskCooldownUntil = 0;                 // 連續發問節流（避免洗頻）
let _wcIdleTimer = null;                     // 每分鐘世界頻道自動閒聊
let _wcRecentIdleLines = [];                 // 避免短時間重複抽到相同閒聊
let _wcPrivateActiveId = null;               // 目前開啟私訊的 NPC
let _wcPrivatePendingIds = Object.create(null); // 正在等待模型回覆的 NPC
let _wcPrivatePanelMode = 'chat';            // 'chat' | 'gift' | 'trade' | 'barter'
let _wcPrivateBarterIdx = -1;                // 以物易物目前選中的商品索引
let _wcSession = 0;
const _wcReplyTimers = new Set();
const WC_RECENT_CHAT_LIMIT = 60;
const WC_CONTACT_REGULAR_MAX = 20;           // 一般聯絡人上限（未釘選且非摯友）
const WC_CONTACT_PROTECTED_MAX = 50;         // ⭐ 摯友／釘選鎖定保護上限（獨立於一般 20 人額度，不會被擠掉）
const WC_EMOTION_MIN = -10;
const WC_EMOTION_MAX = 100;                   // 💖 v4.38 NPC 好感度上限拉高至 100
const WC_EMOTION_TRADE_REQ = 20;              // 好感 +20 解鎖私訊交易（商人 0 即可）
const WC_EMOTION_FRIEND_REQ = 50;             // 好感 +50 好友：95 折＋解鎖 NPC 定期回禮
const WC_EMOTION_CLOSE_REQ = 80;              // 好感 +80 密友：自動⭐保護鎖＋9 折＋解鎖英雄裝機率
const WC_EMOTION_BOND_REQ = 100;              // 好感 +100 滿載摯友：85 折＋最高 1% T4 英雄裝機率
const WC_PLAYER_GIFT_COOLDOWN_MS = 24 * 60 * 60 * 1000;   // 玩家送禮冷卻：單一 NPC 每 24 小時 1 次
const WC_RETURN_GIFT_COOLDOWN_MS = 24 * 60 * 60 * 1000;   // NPC 回禮／贈送冷卻：單一 NPC 每 24 小時 1 次
const WC_DAILY_RETURN_GIFT_CAP = 5;                       // 全 NPC 合計每日最多領取 5 次回禮（00:00 重置）
const WC_T4_HERO_CAP_CHANCE = 0.01;                       // 交易與 NPC 回禮的 T4 英雄裝出現機率硬上限：1%
const WC_TRADE_REFRESH_MS = 60 * 60 * 1000;               // NPC 隨身貨架刷新週期：60 分鐘
const WC_TRADE_RESTOCK_CD_MS = 5 * 60 * 1000;             // 提早調貨冷卻：5 分鐘
const WC_TRADE_RESTOCK_COST = 50000;                      // 請 NPC 提早調貨的跑腿費（摯友半價）

function _wcNormalizeEmotion(rawVal, emotionScale, outcome) {
    let v = Math.round(Number(rawVal) || 0);
    if (emotionScale !== 100) {
        if (outcome === 'bond') v = WC_EMOTION_MAX;
        else if (v > 0 && v <= 10) v = v * 10;
    }
    return Math.max(WC_EMOTION_MIN, Math.min(WC_EMOTION_MAX, v));
}
function _wcTodayDayKey() {
    let d = new Date();
    let y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}
function _wcGetDailyReturnGiftState() {
    let today = _wcTodayDayKey();
    if (typeof player === 'undefined' || !player) return { day: today, cnt: 0, remain: WC_DAILY_RETURN_GIFT_CAP };
    if (!player.wcDailyReturnGift || player.wcDailyReturnGift.day !== today) {
        player.wcDailyReturnGift = { day: today, cnt: 0 };
    }
    let cnt = Math.max(0, Math.floor(Number(player.wcDailyReturnGift.cnt) || 0));
    player.wcDailyReturnGift.cnt = cnt;
    return { day: today, cnt: cnt, remain: Math.max(0, WC_DAILY_RETURN_GIFT_CAP - cnt) };
}
function _wcConsumeDailyReturnGift() {
    let st = _wcGetDailyReturnGiftState();
    if (st.remain <= 0) return false;
    if (typeof player !== 'undefined' && player && player.wcDailyReturnGift) {
        player.wcDailyReturnGift.cnt = st.cnt + 1;
    }
    return true;
}
function _wcCanClaimNpcReturnGift(npc) {
    if (!npc) return false;
    return npc.privateEmotionOutcome === 'bond' || (Number(npc.privateEmotion) || 0) >= WC_EMOTION_FRIEND_REQ;
}
function _wcTradeDiscountMult(npc) {
    let em = Number(npc && npc.privateEmotion) || 0;
    if ((npc && npc.privateEmotionOutcome === 'bond') || em >= WC_EMOTION_BOND_REQ) return 0.85;
    if (em >= WC_EMOTION_CLOSE_REQ) return 0.90;
    if (em >= WC_EMOTION_FRIEND_REQ) return 0.95;
    return 1.0;
}

function _wcIsProtectedContact(rec) {
    return !!(rec && (rec.pinned || rec.privateEmotionOutcome === 'bond' || (Number(rec.privateEmotion) || 0) >= WC_EMOTION_CLOSE_REQ));
}

function _wcEvictNpcCache(keepId) {
    let ids = Object.keys(_wcNpcs);
    if (ids.length <= 40) return;
    // 優先保留目前開啟私訊的對象、以及已釘選／摯友 NPC
    let removeId = ids.find(key => key !== keepId && key !== _wcPrivateActiveId && !_wcIsProtectedContact(_wcNpcs[key]))
        || ids.find(key => key !== keepId && key !== _wcPrivateActiveId)
        || ids[0];
    if (removeId && removeId !== keepId) delete _wcNpcs[removeId];
}

function _wcFindSavedContact(name) {
    if (!name || typeof player === 'undefined' || !player || !Array.isArray(player.socialNpcContacts)) return null;
    return player.socialNpcContacts.find(rec => rec && rec.n === name) || null;
}

function resetWorldChannelSession() {
    _wcSession++;
    _wcReplyTimers.forEach(timer => clearTimeout(timer));
    _wcReplyTimers.clear();
    worldChannelCloseMenu();
    let overlay = document.getElementById('world-channel-private-overlay');
    if (overlay) overlay.remove();
    _wcPrivateActiveId = null;
    _wcPrivatePanelMode = 'chat';
    _wcPrivateBarterIdx = -1;
    _wcPrivatePendingIds = Object.create(null);
    _wcNpcs = Object.create(null);
    _wcAskCooldownUntil = 0;
    _wcRecentIdleLines = [];
    _wcRecentTrashIdx = [];
}

function _wcScheduleReply(callback, delay) {
    let session = _wcSession, owner = player;
    let timer = setTimeout(function () {
        _wcReplyTimers.delete(timer);
        if (session !== _wcSession || owner !== player || !_wcCanIdleChat()) return;
        callback();
    }, delay);
    _wcReplyTimers.add(timer);
}

function _wcSpawnNpc() {
    let clsKeys = (typeof CLAN_CLASS_NAMES === 'object' && CLAN_CLASS_NAMES) ? Object.keys(CLAN_CLASS_NAMES) : ['knight'];
    let id = 'wc' + (++_wcNpcSeq);
    let alignmentValue = (typeof pvpRandomAlignment === 'function')
        ? pvpRandomAlignment()
        : Math.floor(-32767 + Math.random() * 65535);
    // 🛡️ v3.6.77 世界頻道 NPC 也接血盟世界（原本只有野外遭遇的玩家 NPC 有）：50% 隨機入盟、其餘為無盟散人。
    //   ⚠️ 成員資格是**以名字為 key** 存在血盟共用桶（world.memberships），而 _wcMakeName 與野外遭遇同樣走 pvpRandomName()
    //      → 同一個名字在世界頻道／叫賣／野外遇到都是同一個盟，世界觀自動一致，不需要另外同步。
    //   ⚠️ npcClanAssignOpponent 有 8% 機率把這位換成該盟盟主（連名字一起換）→ **必須用回傳的 n**，不能沿用原本產的名字。
    //      沒有 player.cls（登入畫面）時它原樣返回，clanName 留空＝不顯示，安全。
    let entry = {
        n: _wcMakeName(),
        avatar: (typeof PVP_AVATARS !== 'undefined' && PVP_AVATARS.length) ? PVP_AVATARS[Math.floor(Math.random() * PVP_AVATARS.length)] : '男戰士',
        alignmentValue: alignmentValue,
        levelOffset: (typeof pvpRandomLevelOffset === 'function') ? pvpRandomLevelOffset() : 0,
        pvpRandom: true
    };
    if (typeof npcClanAssignOpponent === 'function') {
        try {
            entry = npcClanAssignOpponent(entry, { onFieldNames: Object.keys(_wcNpcs).map(k => _wcNpcs[k] && _wcNpcs[k].name).filter(Boolean), chatNPC: true }) || entry;
        } catch (e) {}
    }
    // 🔒 v3.6.81 初次在頻道發言＝記錄該名字的性向值（已有鎖則沿用舊值）→ 之後記仇／野外遭遇全程同一個顏色
    let _lockedAlign = (typeof pvpLockAlignment === 'function')
        ? pvpLockAlignment(entry.n, entry.alignmentValue, entry.clanId)
        : _wcAlignmentValue(entry.alignmentValue);
    // ⭐ 若此名字已是存檔中的熟客／釘選／摯友聯絡人，沿用其身分與好感度，避免在頻道發言一次就被洗白歸零
    let saved = _wcFindSavedContact(entry.n);
    _wcNpcs[id] = {
        name: entry.n,
        persona: (saved && WC_PERSONAS.includes(saved.persona)) ? saved.persona : _wcPick(WC_PERSONAS),
        cls: (saved && typeof CLAN_CLASS_NAMES === 'object' && CLAN_CLASS_NAMES[saved.cls]) ? saved.cls : _wcPick(clsKeys),
        avatar: (saved && saved.avatar) ? saved.avatar : entry.avatar,
        levelOffset: saved && Number.isFinite(Number(saved.levelOffset)) ? Number(saved.levelOffset) : (Number.isFinite(Number(entry.levelOffset)) ? Number(entry.levelOffset) : 0),
        alignmentValue: _lockedAlign,
        clanId: (saved && saved.clanId) || entry.clanId || null,
        clanName: (saved && saved.clanId) ? String(saved.clanName || '') : (entry.clanName || ''),
        clanLeader: (saved && saved.clanId) ? !!saved.clanLeader : !!entry.clanLeader,
        thanked: false,
        taunted: false,
        blocked: !!(saved && saved.blocked),
        pinned: !!(saved && saved.pinned),
        privateHatred: saved ? Math.max(0, Math.min(100, Math.round(Number(saved.privateHatred) || 0))) : 0,
        privateEmotion: saved ? _wcNormalizeEmotion(saved.privateEmotion, saved.emotionScale, saved.privateEmotionOutcome) : 0,
        emotionScale: 100,
        privateEmotionOutcome: saved ? (saved.privateEmotionOutcome === 'chase' ? 'chase' : (saved.privateEmotionOutcome === 'bond' ? 'bond' : '')) : '',
        lastReturnGiftAt: saved ? Math.max(0, Math.floor(Number(saved.lastReturnGiftAt) || 0)) : 0,
        lastPlayerGiftAt: saved ? Math.max(0, Math.floor(Number(saved.lastPlayerGiftAt) || 0)) : 0,
        tradeRefreshAt: saved ? Math.max(0, Math.floor(Number(saved.tradeRefreshAt) || 0)) : 0,
        tradeRestockAt: saved ? Math.max(0, Math.floor(Number(saved.tradeRestockAt) || 0)) : 0,
        tradeCount: saved ? Math.max(0, Math.floor(Number(saved.tradeCount) || 0)) : 0,
        tradeStock: saved && Array.isArray(saved.tradeStock) ? saved.tradeStock.map(s => Object.assign({}, s)) : [],
        privateMessages: saved && Array.isArray(saved.privateMessages) ? saved.privateMessages.slice(-12) : [],
        privateImpactTexts: saved && Array.isArray(saved.privateImpactTexts) ? saved.privateImpactTexts.slice(-12) : [],
        privateImpactTimes: saved && Array.isArray(saved.privateImpactTimes) ? saved.privateImpactTimes.slice(-6) : [],
        profile: (saved && saved.profile && typeof saved.profile === 'object') ? Object.assign({}, saved.profile) : null,
        memoryNotes: _wcSanitizeMemoryList(saved && saved.memoryNotes)
    };
    _wcEnsureNpcProfile(_wcNpcs[id]);
    // 名冊上限：只留最近 40 位（優先保護目前私訊中與⭐釘選／摯友 NPC）
    _wcEvictNpcCache(id);
    return id;
}
function _wcAlignmentValue(v) {
    return (typeof pvpClampAlignment === 'function')
        ? pvpClampAlignment(v)
        : Math.max(-32767, Math.min(32767, Math.round(Number(v) || 0)));
}
function _wcNameStyle(v) {
    v = _wcAlignmentValue(v);
    if (typeof pvpNameStyleByValue === 'function') return pvpNameStyleByValue(v);
    let color = (typeof pvpAlignmentColor === 'function')
        ? pvpAlignmentColor(v)
        : (v >= 1000 ? '#3b82f6' : (v <= -1000 ? '#ff4d4d' : '#ffffff'));
    return `color:${color}!important;text-shadow:1px 1px 0 #000,-1px 1px 0 #000,1px -1px 0 #000,-1px -1px 0 #000!important;`;
}
function _wcStaticNameHtml(name, alignmentValue) {
    if (typeof pvpNameHtml === 'function') return pvpNameHtml(name, _wcAlignmentValue(alignmentValue), 'wc-player-name');
    return `<span class="wc-player-name" style="${_wcNameStyle(alignmentValue)}">${_wcEsc(name)}</span>`;
}
function _wcNameHtml(id) {
    let n = _wcNpcs[id];
    if (!n) return '<span class="wc-name">???</span>';
    return `<span class="wc-player-name wc-name" data-wc-npc-id="${id}" style="${_wcNameStyle(n.alignmentValue)}" onclick="worldChannelNpcMenu('${id}', event)" title="點擊：嘲諷、感謝或私訊">${_wcEsc(n.name)}</span>`;
}

function _wcRemoveNpcMessages(id) {
    try {
        let el = document.getElementById('world-log');
        if (!el || !id) return;
        let clickNeedle = `worldChannelNpcMenu('${id}'`;
        let dataNeedle = `data-wc-npc-id="${id}"`;
        Array.from(el.children || []).forEach(row => {
            let html = row && row.innerHTML ? row.innerHTML : '';
            if (html.indexOf(clickNeedle) >= 0 || html.indexOf(dataNeedle) >= 0) row.remove();
        });
    } catch (e) {}
}
function _wcTauntChaseChance(npc) {
    let align = _wcAlignmentValue(npc && npc.alignmentValue);
    if (typeof pvpAlignmentKind === 'function') {
        let kind = pvpAlignmentKind(align);
        if (kind === 'evil') return 1;
        if (kind === 'justice') return 0.2;
        return 0.5;
    }
    if (align <= -1000) return 1;
    if (align >= 1000) return 0.2;
    return 0.5;
}
function _wcBlockedNotice() { logWorld('<span class="wc-sys">你已被對方封鎖。</span>'); }

// ================= 📚 依真實遊戲資料產生答案 =================
// ---- 地圖等級索引：掃 DB.maps 出怪池算「中位等級」，供練功地點推薦 ----
let _wcMapIndex = null;
function _wcBuildMapIndex() {
    if (_wcMapIndex) return _wcMapIndex;
    let nameOf = Object.create(null);
    try {
        if (typeof MAP_REGIONS !== 'undefined') MAP_REGIONS.forEach(r => (r.maps || []).forEach(m => { nameOf[m.v] = m.t; }));
    } catch (e) {}
    let out = [];
    try {
        for (let k in DB.maps) {
            if (/^town_/.test(k)) continue;                       // 安全區不是練功點
            let pool = DB.maps[k];
            if (!Array.isArray(pool) || !pool.length) continue;
            let lvs = pool.map(mk => (DB.mobs[mk] || {}).lv).filter(v => Number.isFinite(v)).sort((a, b) => a - b);
            if (!lvs.length) continue;
            out.push({ key: k, name: nameOf[k] || k, lv: lvs[Math.floor(lvs.length / 2)], min: lvs[0], max: lvs[lvs.length - 1], listed: !!nameOf[k] });
        }
    } catch (e) {}
    _wcMapIndex = out;
    return out;
}
function _wcSpotsForLevel(lv) {
    // 只推薦地圖選單找得到的（隱藏圖不劇透）；⚠️ 傲慢之塔各樓層要逐層攀爬解鎖，不能當成「直接去掛」的練功點
    let idx = _wcBuildMapIndex().filter(m => m.listed && !/^pride_/.test(m.key));
    // 練功甜蜜點：怪物中位等級落在「玩家等級 −6 ~ +6」；不足就放寬到最接近者
    let near = idx.filter(m => m.lv >= lv - 6 && m.lv <= lv + 6);
    if (near.length < 2) near = idx.slice().sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv)).slice(0, 4);
    near.sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv));
    return near.slice(0, 3);
}
// ---- 職業可用裝備推薦：掃 DB.items 取該職業可裝備、非遺物/非傳說的高價位品 ----
function _wcGearFor(cls, slotWanted) {
    let out = [];
    try {
        for (let id in DB.items) {
            let d = DB.items[id];
            if (!d || !d.n) continue;
            if (d.type !== 'wpn' && d.type !== 'arm' && d.type !== 'acc') continue;
            if (d.relic || d.gachaWeight === 0 && !d.p) continue;   // 遺物走另一套問答；無價無權重的內部品跳過
            if (slotWanted === 'wpn' ? d.type !== 'wpn' : (slotWanted && d.slot !== slotWanted)) continue;
            if (typeof reqAllowsClass === 'function' && !reqAllowsClass(d, cls)) continue;
            out.push({ id: id, n: d.n, p: Number(d.p) || 0, legend: !!d.legend });
        }
    } catch (e) {}
    out.sort((a, b) => b.p - a.p);
    return out;
}
function _wcMasteryNames(cls) {
    try {
        let m = MASTERY_DATA[cls];
        if (!m) return [];
        let list = m.list || m;
        return Object.keys(list).map(k => (list[k] && list[k].n) || k).filter(Boolean);
    } catch (e) { return []; }
}
function _wcClsName(cls) { return (typeof CLAN_CLASS_NAMES === 'object' && CLAN_CLASS_NAMES[cls]) || cls || '你的職業'; }
function _wcMyLv() { return (typeof player !== 'undefined' && player && player.lv) ? player.lv : 1; }
function _wcMyCls() { return (typeof player !== 'undefined' && player && player.cls) ? player.cls : 'knight'; }
// 從問句抓等級數字（「50級去哪練」→50）；沒寫就用玩家目前等級
// ⚠️ v3.6.61 單位改為必要：原本 (級|等|lv)? 是選配 → 句中第一個數字都被當等級（「我+8了50級去哪練」抓到 8、「玩了3天」抓到 3）。
//    支援「50級／50等」與「lv50／Lv.50」兩種詞序。
function _wcLevelFromText(q, fallback) {
    let s = String(q);
    let m = s.match(/(\d{1,3})\s*(?:級|等)/) || s.match(/(?:lv|Lv|LV)\s*\.?\s*(\d{1,3})/);
    let v = m ? parseInt(m[1], 10) : NaN;
    return (Number.isFinite(v) && v >= 1 && v <= 120) ? v : fallback;
}
// 問句是否指名某職業（沒指名就用玩家自己的職業）
// ⚠️ 必須「長名優先」：「黑暗妖精」含有「妖精」、「龍騎士」含有「騎士」，照物件順序掃會被短名搶走。
function _wcClassFromText(q) {
    try {
        let keys = Object.keys(CLAN_CLASS_NAMES).sort((a, b) => (CLAN_CLASS_NAMES[b] || '').length - (CLAN_CLASS_NAMES[a] || '').length);
        for (let k of keys) if (q.indexOf(CLAN_CLASS_NAMES[k]) >= 0) return k;
    } catch (e) {}
    return null;
}

// ---- 攻略索引：物品、怪物、地圖、掉落與商店都直接讀現行資料，避免答案跟改版脫節 ----
let _wcKnowledge = null;
const WC_ITEM_ALIASES = [
    { words: ['祝武', '祝福武卷', '祝福武器卷'], name: '祝福的 對武器施法的卷軸' },
    { words: ['祝防', '祝福防卷', '祝福防具卷'], name: '祝福的 對盔甲施法的卷軸' },
    { words: ['白武', '武卷', '武器卷'], name: '對武器施法的卷軸' },
    { words: ['白防', '防卷', '防具卷'], name: '對盔甲施法的卷軸' },
    { words: ['魂體', '魂體轉換'], name: '精靈水晶(魂體轉換)' },
    { words: ['究光', '究極光裂'], name: '魔法書(究極光裂術)' },
    { words: ['生祝', '生命祝福'], name: '精靈水晶(生命的祝福)' },
    { words: ['雙破', '雙重破壞'], name: '黑暗精靈水晶(雙重破壞)' },
    { words: ['屬火', '屬性之火'], name: '精靈水晶(屬性之火)' },
    { words: ['神聖疾走'], name: '魔法書(神聖疾走)' },
    { words: ['風之疾走'], name: '精靈水晶(風之疾走)' },
    { words: ['火牢'], name: '魔法書(火牢)' },
    { words: ['冰雪颶風', '冰雪'], name: '魔法書(冰雪颶風)' },
    { words: ['餅乾'], name: '精靈餅乾' },
    { words: ['強力加速術'], name: '魔法書(強力加速術)' },   // ⚠️ 放在「加速術」前：先長後短
    { words: ['加速術'], name: '魔法書(加速術)' },
    { words: ['解毒'], name: '魔法書(解毒術)' }
];
function _wcBuildKnowledge() {
    if (_wcKnowledge) return _wcKnowledge;
    let mapNames = Object.create(null), mobMaps = Object.create(null), mapMobs = Object.create(null);
    let itemDrops = Object.create(null), mobDrops = Object.create(null), shopItems = new Set();
    try {
        if (typeof MAP_REGIONS !== 'undefined') MAP_REGIONS.forEach(r => (r.maps || []).forEach(m => { mapNames[m.v] = m.t; }));
        let addMobMap = function(mobName, mapKey, mapName) {
            if (!mobName) return;
            let rows = mobMaps[mobName] = mobMaps[mobName] || [];
            if (!rows.some(row => row.key === mapKey)) rows.push({ key: mapKey, name: mapName });
        };
        for (let mapKey in DB.maps) {
            let mapName = mapNames[mapKey];
            if (!mapName || !Array.isArray(DB.maps[mapKey])) continue;
            let seen = new Set();
            DB.maps[mapKey].forEach(mobId => {
                let mob = DB.mobs[mobId];
                if (!mob || !mob.n) return;
                if (!seen.has(mob.n)) seen.add(mob.n);
                let chainId = mobId, chainSeen = new Set();
                while (chainId && !chainSeen.has(chainId)) {
                    chainSeen.add(chainId);
                    let form = DB.mobs[chainId];
                    if (!form || !form.n) break;
                    addMobMap(form.n, mapKey, mapName);
                    chainId = form.transformTo;
                }
            });
            mapMobs[mapName] = Array.from(seen);
        }
    } catch (e) {}
    function addDropTable(table) {
        if (!table) return;
        Object.keys(table).forEach(mobName => (table[mobName] || []).forEach(entry => {
            let itemId = Array.isArray(entry) ? entry[0] : entry;
            let rate = Array.isArray(entry) ? Number(entry[1]) : NaN;
            if (!itemId || !DB.items[itemId]) return;
            let row = { itemId: itemId, mob: mobName, rate: Number.isFinite(rate) ? rate : null, maps: mobMaps[mobName] || [] };
            (itemDrops[itemId] = itemDrops[itemId] || []).push(row);
            (mobDrops[mobName] = mobDrops[mobName] || []).push(row);
        }));
    }
    try { if (typeof MOB_DROPS !== 'undefined') addDropTable(MOB_DROPS); } catch (e) {}
    try { if (typeof DARK_WEAPON_DROPS !== 'undefined') addDropTable(DARK_WEAPON_DROPS); } catch (e) {}
    try { if (typeof DRAGON_DROPS !== 'undefined') addDropTable(DRAGON_DROPS); } catch (e) {}
    try { if (typeof WARRIOR_DROPS !== 'undefined') addDropTable(WARRIOR_DROPS); } catch (e) {}
    try { if (typeof FENCER_DROPS !== 'undefined') addDropTable(FENCER_DROPS); } catch (e) {}
    try { if (typeof MEM_DROPS !== 'undefined') addDropTable(MEM_DROPS); } catch (e) {}
    try { if (typeof DARK_CRYSTAL_DROPS !== 'undefined') addDropTable(DARK_CRYSTAL_DROPS); } catch (e) {}
    try {
        if (typeof SHOP_LISTS !== 'undefined') Object.keys(SHOP_LISTS).forEach(k => (SHOP_LISTS[k] || []).forEach(id => shopItems.add(id)));
    } catch (e) {}
    let itemNames = [];
    try {
        Object.keys(DB.items).forEach(id => {
            let d = DB.items[id];
            if (d && d.n && d.n.length >= 2) itemNames.push({ id: id, name: d.n });
        });
    } catch (e) {}
    itemNames.sort((a, b) => b.name.length - a.name.length);
    let mobNames = Object.keys(mobMaps).concat(Object.keys(mobDrops).filter(n => !mobMaps[n]));
    mobNames = Array.from(new Set(mobNames)).filter(n => n.length >= 2).sort((a, b) => b.length - a.length);
    let mapEntries = Object.keys(mapMobs).map(name => ({ name: name, mobs: mapMobs[name] })).sort((a, b) => b.name.length - a.name.length);
    // 🛠️ v3.6.61 製作配方索引：成品 id → 製作 NPC／所在村莊／材料清單（材料講名稱與數量·不講機率）
    let craftBy = Object.create(null);
    try {
        let npcHome = Object.create(null);   // npc id → { n: NPC 名, town: 村莊名 }（⚠️ 安全區資料在 DB.towns，不在 DB.maps）
        for (let mk in DB.towns) { let tw = DB.towns[mk]; if (tw && Array.isArray(tw.npcs)) tw.npcs.forEach(np => { if (np && np.id && !npcHome[np.id]) npcHome[np.id] = { n: np.n, town: tw.n }; }); }
        if (typeof CRAFT_RECIPES === 'object' && CRAFT_RECIPES) for (let nk in CRAFT_RECIPES) (CRAFT_RECIPES[nk] || []).forEach(rc => {
            if (!rc || !rc.result || craftBy[rc.result]) return;
            let home = npcHome[nk];
            craftBy[rc.result] = {
                npc: home ? home.n : '製作 NPC', town: home ? home.town : '',
                mats: (rc.req || []).map(p => p.id === 'gold' ? `金幣×${(p.cnt || 0).toLocaleString()}` : `${(DB.items[p.id] || {}).n || p.id}×${p.cnt || 1}`)
            };
        });
    } catch (e) {}
    _wcKnowledge = { itemNames: itemNames, mobNames: mobNames, mapEntries: mapEntries, mobMaps: mobMaps, itemDrops: itemDrops, mobDrops: mobDrops, shopItems: shopItems, craftBy: craftBy };
    return _wcKnowledge;
}
function _wcCompactItemText(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\s()（）【】「」『』·．。！？!?、，,：:；;／/\\_\-+]/g, '');
}
function _wcItemFuzzyNeedle(q) {
    let s = String(q == null ? '' : q);
    s = s
        .replace(/有人知道|請問一下|請問|想問一下|想問|問一下|麻煩問一下|麻煩|幫我查一下|幫我查|幫我/g, '')
        .replace(/[哪那]裡會掉|[哪那]邊會掉|在[哪那]裡掉|在[哪那]邊掉/g, '')
        .replace(/[哪那]裡打|[哪那]邊打|在[哪那]打|[哪那]打|打[哪那]/g, '')
        .replace(/[哪那]裡出|[哪那]邊出|在[哪那]出|[哪那]裡學|去[哪那]學|[哪那]學/g, '')
        .replace(/[哪那]裡買|去[哪那]買|[哪那]買|[哪那]裡拿|去[哪那]拿|[哪那]拿/g, '')
        .replace(/[哪那]裡找|去[哪那]找|[哪那]裡做|[哪那]裡弄|去[哪那]弄|去[哪那]刷/g, '')
        .replace(/誰掉|[哪那]掉|會掉|掉落|出處|來源|刷什麼|怎麼拿|怎麼取得|怎取得|如何取得|取得/g, '')
        .replace(/怎麼學|怎麼買|怎麼做|怎麼獲得|如何獲得|如何入手|入手|怎麼弄/g, '')
        .replace(/這個|這件|這本|這把|那個|那件|那本|那把|物品名稱|物品/g, '')
        .replace(/一下|嗎|呢|啊|阿|？|\?/g, '');
    return _wcCompactItemText(s);
}
function _wcLongestSharedItemText(a, b) {
    if (!a || !b) return 0;
    let shorter = a.length <= b.length ? a : b;
    let longer = a.length <= b.length ? b : a;
    for (let len = shorter.length; len >= 2; len--) {
        for (let start = 0; start + len <= shorter.length; start++) {
            if (longer.indexOf(shorter.slice(start, start + len)) >= 0) return len;
        }
    }
    return 0;
}
function _wcFindItem(q, allowFuzzy) {
    let k = _wcBuildKnowledge();
    let hit = k.itemNames.find(x => q.indexOf(x.name) >= 0);
    if (hit) return hit;
    for (let a of WC_ITEM_ALIASES) {
        if (!a.words.some(w => q.indexOf(w) >= 0)) continue;
        let aliasHit = k.itemNames.find(x => x.name === a.name);
        if (aliasHit) return aliasHit;
    }
    if (!allowFuzzy) return null;
    let needle = _wcItemFuzzyNeedle(q);
    if (needle.length < 2 || ['物品', '裝備', '武器', '防具', '飾品', '道具', '材料', '魔法', '技能', '技能書', '魔法書', '水晶'].indexOf(needle) >= 0) return null;
    let best = null;
    k.itemNames.forEach(x => {
        let name = _wcCompactItemText(x.name);
        let shared = _wcLongestSharedItemText(needle, name);
        if (shared < 2) return;
        let containsWholeNeedle = name.indexOf(needle) >= 0 ? 1 : 0;
        if (!best
            || shared > best.shared
            || (shared === best.shared && containsWholeNeedle > best.containsWholeNeedle)
            || (shared === best.shared && containsWholeNeedle === best.containsWholeNeedle && name.length < best.nameLength)) {
            best = { item: x, shared: shared, containsWholeNeedle: containsWholeNeedle, nameLength: name.length };
        }
    });
    if (best) return best.item;
    return null;
}
function _wcFindMob(q) {
    let k = _wcBuildKnowledge();
    let name = k.mobNames.find(n => q.indexOf(n) >= 0);
    return name || null;
}
function _wcFindMap(q) {
    return _wcBuildKnowledge().mapEntries.find(m => q.indexOf(m.name) >= 0) || null;
}
function _wcDropPlace(row) {
    let maps = (row.maps || []).map(m => m.name).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2);
    let where = maps.length ? `（${maps.join('／')}）` : '';
    return `${row.mob}${where}`;
}
function _wcTrialOwnerText(itemId) {
    try {
        let owner = TRIAL_ITEM_CLASS[itemId];
        if (!owner) return '';
        let list = Array.isArray(owner) ? owner : [owner];
        return list.map(_wcClsName).join('／');
    } catch (e) { return ''; }
}
function _wcTrial50Source(itemId) {
    try {
        for (let cls in TRIAL_50_CFG) {
            let cfg = TRIAL_50_CFG[cls];
            let stageIndex = (cfg.stages || []).findIndex(s => s.id === itemId);
            if (stageIndex >= 0) {
                let stage = cfg.stages[stageIndex];
                return { cls: cls, npc: cfg.npc, stage: stageIndex + 1, name: stage.nm, count: stage.cnt, hint: stage.hint };
            }
        }
    } catch (e) {}
    return null;
}
function _wcItemSourceAnswers(itemId) {
    let d = DB.items[itemId];
    if (!d) return WC_UNKNOWN_LINES;
    // 🐉 v3.7.56 幼龍蛋特例：掉落走 js/05 硬編碼（四大龍各 10%·不在 MOB_DROPS）→ 資料表反查不到，必須硬寫；「頑皮龍怎麼獲得」也會被模糊搜尋帶到這裡，答案順便講孵化。
    if (itemId === 'item_dragon_egg' || itemId === 'item_dragon_egg2') {
        let _pet = d.eggPet || '幼龍';
        return [
            `${d.n}要打四大龍：安塔瑞斯、法利昂、巴拉卡斯、林德拜爾，擊敗時有機率拾獲。用掉就孵出${_pet}，可以存倉庫；身上帶著蛋在野外還有極低機率引來林德拜爾。`,
            `想要${d.n}就去挑戰安塔瑞斯／法利昂／巴拉卡斯／林德拜爾，擊敗有機率掉。孵出來固定是${_pet}；帶在身上野外小心風龍找上門。`
        ];
    }
    let k = _wcBuildKnowledge();
    let rows = (k.itemDrops[itemId] || []).slice().sort((a, b) => (b.rate || 0) - (a.rate || 0));
    let owner = _wcTrialOwnerText(itemId);
    let trial50 = _wcTrial50Source(itemId);
    if (trial50 && !rows.length) return [
        `${d.n}是${_wcClsName(trial50.cls)} 50級試煉第${trial50.stage}階段材料。先找${trial50.npc}接取並推進到該階段，取得方式是${trial50.hint}；階段不對時不會掉。`,
        `要拿${d.n}，先把${_wcClsName(trial50.cls)} 50級試煉做到第${trial50.stage}階段，再去${trial50.hint}。需求是${trial50.count}個，沒接或還沒推到這段都算白打。`
    ];
    let craft = k.craftBy[itemId] || null;   // 🛠️ v3.6.61 製作品：講 NPC／村莊／材料與數量（不講機率）
    let craftNote = craft ? `也可以${craft.town ? `去${craft.town}` : ''}找${craft.npc}製作。` : '';
    if (rows.length) {
        let places = rows.slice(0, 4).map(r => _wcDropPlace(r)).join('、');
        if (owner) return [
            `${d.n}是${owner}試煉道具，來源是 ${places}；要先接取並進行到對應試煉階段才會掉。`,
            `${d.n}會由 ${places} 掉落，但只有${owner}進行對應試煉階段時才能取得。`
        ];
        return [
            `${d.n}會由 ${places} 掉落。${craftNote}`,
            `要刷${d.n}就找 ${places}。${craftNote}`
        ];
    }
    if (craft) return [
        `${d.n}是製作品：${craft.town ? `去${craft.town}` : ''}找${craft.npc}，材料是 ${craft.mats.join('、')}。`,
        `${d.n}要找${craft.town ? craft.town + '的' : ''}${craft.npc}做，備齊 ${craft.mats.join('、')} 就能做出來。`
    ];
    if (k.shopItems.has(itemId)) return [
        `${d.n}在村莊商店販售，不用找怪刷；看各村商人清單就能找到。`,
        `這個不是靠專屬怪物掉落，去翻村莊商店比較快，別跟野外怪耗到天亮。`
    ];
    if (d.gachaWeight > 0) return [
        `${d.n}目前在怪物專屬掉落表查不到直接來源，但有進潘朵拉黑市池；也可能屬於製作、任務或兌換品。`,
        `查不到哪隻怪會直接掉${d.n}。先看製作與任務 NPC，潘朵拉黑市也有機會出現。`
    ];
    return [
        `${d.n}目前不在怪物專屬掉落表，也不在一般村莊商店清單；多半要走製作、任務或特殊兌換。`,
        `這件不是叫你隨便找一張圖硬刷的，掉落表沒有直接來源，去查物品說明與製作 NPC。`
    ];
}
// 🐾 v3.6.63 寵物取得管道索引：型態名 → 來源說明。**三個來源全部從既有表反查**（遺物蛋 RELIC_EGG_PETS／誘捕 PET_LURES／進化 PET_BOOK.evo），
//    所以日後新增寵物、新增蛋、改誘食都不必回頭改這裡——這也是「新資料自動進 NPC 回答庫」的作法。
let _wcPetSourceIdx = null;
function _wcBuildPetSources() {
    if (_wcPetSourceIdx) return _wcPetSourceIdx;
    let idx = Object.create(null), k = _wcBuildKnowledge();
    let push = (pet, line) => { if (pet && line) (idx[pet] = idx[pet] || []).push(line); };
    // ① 遺物蛋：eff → 蛋物品 → 蛋的掉落怪（講怪名與地點·不講機率）
    try {
        for (let eff in RELIC_EGG_PETS) {
            let eggId = Object.keys(DB.items).find(id => DB.items[id] && DB.items[id].eff === eff);
            if (!eggId) continue;
            let rows = (k.itemDrops[eggId] || []).slice(0, 3).map(r => _wcDropPlace(r));
            push(RELIC_EGG_PETS[eff].pet, `使用「${DB.items[eggId].n}」孵化${rows.length ? `，蛋要打 ${rows.join('、')}` : ''}；潘朵拉黑市搜「未知遺物」也可能開到`);
        }
    } catch (e) {}
    // ② 誘捕：PET_LURES[key].mobs = { 怪名: 型態名 }
    try {
        for (let key in PET_LURES) {
            let lure = PET_LURES[key];
            for (let mobName in (lure.mobs || {})) push(lure.mobs[mobName], `帶「${lure.n}」用掉取得誘捕狀態，再擊殺 ${mobName}`);
        }
    } catch (e) {}
    // ③ 進化：PET_BOOK[基礎型態].evo = 進化後型態名（Lv30＋對應進化果實）
    try {
        for (let base in PET_BOOK) { let evo = PET_BOOK[base] && PET_BOOK[base].evo; if (evo) push(evo, `由 ${base} 練到 Lv30 後用進化果實進化`); }
    } catch (e) {}
    // ④ 兩條特例管道（無法從資料表推導·硬寫）：幼龍蛋定向孵化（v3.7.56 四大龍掉蛋·頑皮蛋→頑皮龍、淘氣蛋→淘氣龍）；勝利果實把任一「一般型態」直接進化成 黃金龍
    try {
        push('頑皮龍', '使用「頑皮幼龍蛋」孵化，蛋是擊敗 安塔瑞斯／法利昂／巴拉卡斯／林德拜爾 時有機率拾獲');
        push('淘氣龍', '使用「淘氣幼龍蛋」孵化，蛋是擊敗 安塔瑞斯／法利昂／巴拉卡斯／林德拜爾 時有機率拾獲');
    } catch (e) {}
    push('黃金龍', '任一「一般型態」寵物 Lv30 後改用勝利果實進化（與高等型態二選一）');
    _wcPetSourceIdx = idx;
    return idx;
}
function _wcFindPet(q) {   // 長名優先（「高等杜賓狗」含「杜賓狗」）
    try {
        let names = Object.keys(PET_BOOK).sort((a, b) => b.length - a.length);
        return names.find(n => q.indexOf(n) >= 0) || null;
    } catch (e) { return null; }
}
function _wcPetSourceAnswers(petName) {
    let src = _wcBuildPetSources()[petName] || [];
    let def = null; try { def = PET_BOOK[petName]; } catch (e) {}
    let noEvo = def && def.evo === null && def.kind === 'spec' ? '這隻不能進化，拿到就是最終型態。' : '';
    if (!src.length) return [`${petName}我查不到固定的取得管道，可能要靠特殊活動或改版新增的來源。`];
    return [
        `${petName}的取得方式：${src.join('；或')}。${noEvo}`,
        `想要${petName}就走這條：${src[0]}。${noEvo}寵物保管有上限，先清一清再去弄。`
    ];
}
function _wcShuffle(arr) {   // Fisher-Yates（回新陣列·不動來源）
    let a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { let j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}
function _wcMobDropAnswers(mobName) {
    let rows = (_wcBuildKnowledge().mobDrops[mobName] || []).slice();
    if (!rows.length) return [`${mobName}沒有登記怪物專屬掉落；一般金幣、卡片或區域額外掉落不算在這張表裡。`];
    let seen = new Set(), pool = [], relics = [];
    // 🏺 v3.6.63 遺物獨立成列：遺物掉率極低，混在一般掉落裡排序會沉到末段被截掉→玩家永遠看不到新遺物。
    rows.forEach(r => {
        if (seen.has(r.itemId)) return;
        let d = DB.items[r.itemId];
        if (!d) return;
        seen.add(r.itemId);
        if (d.relic) { relics.push(d.n); return; }
        let trial = _wcTrialOwnerText(r.itemId);
        pool.push(`${d.n}${trial ? '（對應試煉進行中才會掉）' : ''}`);
    });
    // 🎲 v3.6.64 用戶要求：掉落物**隨機抽幾樣**就好，不必整串報完（同一隻怪每次問到的組合不同，也比較像玩家隨口回答）。
    let parts = _wcShuffle(pool).slice(0, 3 + Math.floor(Math.random() * 2));   // 3~4 樣
    let more = pool.length > parts.length ? '之類的，還有其他雜物' : '';
    let relicTxt = relics.length ? `另外牠身上有遺物：${_wcPick(relics)}，但那是要靠運氣的東西。` : '';
    if (!parts.length) return [`${mobName}的專屬掉落只有遺物：${_wcPick(relics)}。`];
    return [
        `${mobName}會掉 ${parts.join('、')}${more}。${relicTxt}`,
        `打${mobName}可以拿到 ${parts.join('、')}${more}。${relicTxt}`,
        `${mobName}我印象中有 ${parts.join('、')}${more}，詳細的自己開統計的掉落物頁看。${relicTxt}`
    ];
}
function _wcMobLocationAnswers(mobName) {
    let rows = ((_wcBuildKnowledge().mobMaps || {})[mobName] || []).filter((row, index, all) =>
        row && row.name && all.findIndex(other => other && other.name === row.name) === index);
    if (!rows.length) return [
        `${mobName}目前查不到固定出沒地圖，可能是特殊事件、召喚或階段型怪物。`,
        `我查不到${mobName}的固定怪物池，先看統計的怪物資料或特殊區域規則。`
    ];
    let shown = rows.slice(0, 6).map(row => row.name);
    let more = rows.length > shown.length ? `，另外還有 ${rows.length - shown.length} 張地圖` : '';
    return [
        `${mobName}會出現在 ${shown.join('、')}${more}。`,
        `要找${mobName}就去 ${shown.join('、')}${more}。`,
        `${mobName}的出沒地圖是 ${shown.join('、')}${more}。`
    ];
}
function _wcMapMobAnswers(map) {
    let mobs = (map && map.mobs) || [];
    if (!mobs.length) return [`${map ? map.name : '這張圖'}目前查不到固定怪物池。`];
    let shown = mobs.slice(0, 12);
    return [
        `${map.name}會出現 ${shown.join('、')}${mobs.length > shown.length ? ` 等 ${mobs.length} 種怪物` : ''}。`,
        `你問${map.name}？怪物池有 ${shown.join('、')}${mobs.length > shown.length ? '，其他可以在統計掉落頁繼續看' : ''}。`
    ];
}
function _wcItemInfoAnswers(itemId) {
    let d = DB.items[itemId];
    if (!d) return WC_UNKNOWN_LINES;
    let desc = String(d.d || '').replace(/<[^>]*>/g, '').trim();
    let req = d.req && d.req !== 'all' ? String(d.req).split(',').map(_wcClsName).join('／') : '全職業';
    if (desc) return [`${d.n}：${desc} 可用職業是${req}。`, `${d.n}的物品說明寫的是：${desc}`];
    return [`${d.n}可用職業是${req}；這件沒有額外用途文字，能力以物品資訊面板顯示為準。`];
}
function _wcTrialLevelFromText(q) {
    let m = String(q).match(/(?:^|[^\d])(15|30|45|50)\s*(?:級|等|lv|LV)?/);
    return m ? Number(m[1]) : null;
}
function _wcTrialReqText(itemId, count) {
    let d = DB.items[itemId], name = d ? d.n : itemId;
    let rows = (_wcBuildKnowledge().itemDrops[itemId] || []).slice(0, 3);
    let source = rows.length ? `：打 ${rows.map(r => _wcDropPlace(r)).join('、')}` : '';
    return `${name}×${count}${source}`;
}
function _wcTrialAnswers(q) {
    let cls = _wcClassFromText(q) || _wcMyCls();
    let lv = _wcTrialLevelFromText(q);
    let all = [];
    try { all = Object.keys(TRIAL_Q).map(k => Object.assign({ key: k }, TRIAL_Q[k])); } catch (e) {}
    let named = all.filter(c => q.indexOf(c.npc) >= 0);
    let trial = all.find(c => c.cls === cls && (!lv || c.lv === lv) && (!named.length || q.indexOf(c.npc) >= 0));
    if (!trial && named.length) trial = named.find(c => c.cls === cls) || named[0];
    if (trial) {
        let reqs = trial.reqs.map(p => _wcTrialReqText(p[0], p[1])).join('；');
        let rewards = trial.rewards.map(id => (DB.items[id] || {}).n || id).join('＋');
        return [
            `${_wcClsName(trial.cls)} ${trial.lv} 級試煉找${trial.npc}接取。需求是 ${reqs}；接取後指定試煉品必掉，備齊回去可一次領 ${rewards}。`,
            `先去找${trial.npc}接${trial.lv}級試煉，沒接任務打多久都不會出。接著收集 ${reqs}，最後獎勵是 ${rewards}。`
        ];
    }
    if (lv === 50) {
        let cfg = null;
        try { cfg = TRIAL_50_CFG[cls]; } catch (e) {}
        if (!cfg) return [`${_wcClsName(cls)}目前查不到 50 級試煉設定。`];
        let stages = cfg.stages.map(s => `${s.nm}×${s.cnt}（${s.hint}）`).join('；');
        let finalCount = cfg.exMatCnt || 1;
        let rewards = cfg.rewards.map(r => r.nm).join('＋');
        return [
            `${_wcClsName(cls)} 50 級試煉找${cfg.npc}。先完成 ${stages}；之後進魔族神殿收集${cfg.exMatNm}×${finalCount}，一次領取 ${rewards}。`,
            `50級先找${cfg.npc}接：${stages}。前段交完才開最終階段，最後要${cfg.exMatNm}×${finalCount}，獎勵是 ${rewards}。`
        ];
    }
    let mine = all.filter(c => c.cls === cls).sort((a, b) => a.lv - b.lv);
    let cfg50 = null;
    try { cfg50 = TRIAL_50_CFG[cls]; } catch (e) {}
    let route = mine.map(c => `${c.lv}級找${c.npc}`).join('、');
    if (cfg50) route += `${route ? '、' : ''}50級找${cfg50.npc}`;
    return [
        `${_wcClsName(cls)}試煉路線是：${route}。告訴我等級或試煉道具名稱，我才能講精確打法。`,
        `試煉一定要先接取。${_wcClsName(cls)}依序是 ${route}，你問清楚幾級，頻道才不會集體通靈。`
    ];
}
// 🗺️ v3.6.61 「怎麼去」路線表：特殊入口優先（搭船／隱藏圖／消耗品入場），其餘比對 MAP_REGIONS 報下拉選單位置
const WC_GOTO_SPECIAL = [
    { words: ['遺忘之島'], lines: [
        '遺忘之島要去海音港口找老船長依斯巴搭船，付了船費先經過海上航段才會靠岸。',
        '海音找依斯巴，跟他說要出海就對了；中途會先打一段遺忘之島途中，撐過去就到了。'
    ] },
    { words: ['時空裂痕'], lines: [
        '時空裂痕從地圖選單進，但要先有 1 顆龜裂之核；核去希培利亞找巴特爾用時空裂痕碎片做。',
        '先收集時空裂痕碎片找巴特爾做龜裂之核，有核才進得了裂痕；進去後就不能傳送了，自己斟酌。'
    ] },
    { words: ['傲慢之塔', '傲塔'], lines: [
        '傲慢之塔從入口逐層往上爬，打倒十樓的潔尼斯女王後，低樓層才能直接挑戰；更高樓要靠攀登或對應支配符。'
    ] },
    { words: ['黑暗妖精聖地', '妖精聖地', '長老之室', '長老會議廳', '格蘭肯', '提卡爾', '底比斯', '隱藏地圖', '隱藏區域'], lines: [
        '那是隱藏狩獵區，不會出現在地圖選單；要在對應地區的野外施放傳送術探索，才有機會被送進去。',
        '隱藏圖靠傳送術：在相關地區野外掛著傳送術亂飛，飛到就進去了。地圖選單找不到是正常的。'
    ] }
];
function _wcGotoAnswers(q) {
    for (let s of WC_GOTO_SPECIAL) if (s.words.some(w => q.indexOf(w) >= 0)) return s.lines;
    try {
        for (let r of MAP_REGIONS) for (let m of (r.maps || [])) if (m.t && q.indexOf(m.t) >= 0) return [
            `${m.t}直接開換地圖的下拉選單，在「${r.label}」分類底下就能選。`,
            `打開地圖下拉找「${r.label}」地區，${m.t}就在裡面，點了就過去。`
        ];
        // 地名去掉樓層/括號後綴再比一次：「象牙塔怎麼去」要對得到「象牙塔（1~3樓）」
        for (let r of MAP_REGIONS) for (let m of (r.maps || [])) {
            let base = String(m.t || '').replace(/（[^）]*）|\([^)]*\)/g, '').replace(/\d+\s*樓$/, '').replace(/[0-9~]+$/, '').trim();
            if (base.length >= 2 && q.indexOf(base) >= 0) return [
                `${base}在換地圖下拉的「${r.label}」分類裡，直接選就能過去。`,
                `開地圖選單找「${r.label}」地區，${base}相關的圖都在那一排。`
            ];
        }
        for (let r of MAP_REGIONS) if (r.label && q.indexOf(r.label) >= 0) return [
            `${r.label}一帶的地圖都在換地圖下拉的「${r.label}」分類裡，直接選就能過去。`
        ];
    } catch (e) {}
    return null;
}
function _wcDynamicTopic(q) {
    let compactQuestion = String(q || '').replace(/\s+/g, '');
    if (/(巴仗|巴杖|巴風特魔杖)/.test(compactQuestion) && /(解封|解除封印)/.test(compactQuestion)) {
        return {
            key: 'baphomet-wand-unseal',
            gen: function () {
                return [
                    '巴仗要解封就去象牙塔打鬼魂或紅鬼魂，取得靈魂之球後，對失去魔力的巴風特魔杖使用。',
                    '去象牙塔6到8樓打鬼魂或紅鬼魂拿靈魂之球，再對失去魔力的巴風特魔杖使用就能解封。'
                ];
            }
        };
    }
    // ⚠️ v3.6.61 「任務怎麼」會把攻城/血盟類任務也拉進職業試煉 → 這些詞出現時不走試煉
    let trialAsked = /試煉|任務怎麼|任務怎樣|試煉品|試煉道具/.test(q) && !/攻城|血盟|城堡|收購/.test(q);
    if (trialAsked) return { key: 'trial-live', gen: function () { return _wcTrialAnswers(q); } };
    // 🗺️ v3.6.61 「怎麼去」類問題：比對地名回報路線（巴哈實際問法：黑暗妖精聖地怎麼去／象牙塔怎麼去）
    if (/怎麼去|怎麼走|怎麼過去|怎麼到|怎麼進|入口在哪|怎樣去/.test(q)) {
        let go = _wcGotoAnswers(q);
        if (go) return { key: 'goto', gen: function () { return go; } };
    }
    // ⚠️ v3.6.61 補「學／買／做／弄／獲得」動詞：技能書「哪裡學」、藥水「哪裡買」原本全落空只會被嘲笑
    let sourceAsked = /[哪那]裡打|[哪那]邊打|在[哪那]打|[哪那]打|打[哪那]|誰掉|[哪那]掉|會掉|掉落|出處|來源|怎麼拿|怎麼取得|怎取得|如何取得|[哪那]裡出|刷什麼|去[哪那]刷|取得|[哪那]裡學|去[哪那]學|[哪那]學|怎麼學|[哪那]裡買|去[哪那]買|[哪那]買|怎麼買|[哪那]裡拿|去[哪那]拿|[哪那]拿|[哪那]裡找|去[哪那]找|怎麼做|[哪那]裡做|怎麼獲得|如何獲得|如何入手|入手|怎麼弄|[哪那]裡弄|去[哪那]弄/.test(q);
    let exactItem = _wcFindItem(q, false);
    let mob = _wcFindMob(q);
    let mobIntentText = mob ? String(q).replace(mob, '') : '';
    let mobDropAsked = /掉|掉落|噴|物品|道具|裝備|寶物|掉寶|出寶|有什麼寶|戰利品|出什麼|出啥|出貨|出處|來源/.test(mobIntentText);
    // 怪物名成立時不做兩字物品模糊搜尋，避免「死亡騎士哪裡打」被含死亡騎士字樣的裝備搶走。
    let item = exactItem || (!mob ? _wcFindItem(q, sourceAsked) : null);
    let sameMobItemName = !!(exactItem && mob && _wcCompactItemText(exactItem.name) === _wcCompactItemText(mob));
    // ⚠️ 「龍之鑽石」不是背包物品（會被物品「鑽石」substring 誤中）→ 交給 blackmarket 主題
    if (item && sourceAsked && (!sameMobItemName || mobDropAsked) && !/龍之鑽石|龍鑽/.test(q)) return { key: 'item-source', gen: function () { return _wcItemSourceAnswers(item.id); } };
    // 🐾 v3.6.63 寵物取得：問句點名某隻寵物 → 講該隻的實際管道（蛋／誘捕／進化），別再回制式寵物說明。
    //    ⚠️ 必須排在 _wcFindMob 之前：多數寵物名同時是怪物名（誘捕來源），否則會被 mob-drop 搶走。
    let petName = _wcFindPet(q);
    if (petName && /怎麼拿|怎麼抓|哪裡抓|去哪抓|哪裡拿|去哪拿|怎麼獲得|如何獲得|怎麼取得|如何取得|怎麼弄|哪來的|怎麼來|抓得到|哪裡有|怎麼養|怎麼孵/.test(q)) {
        return { key: 'pet-source', gen: function () { return _wcPetSourceAnswers(petName); } };
    }
    if (mob && mobDropAsked) return { key: 'mob-drop', gen: function () { return _wcMobDropAnswers(mob); } };
    let map = _wcFindMap(q);
    if (map && /什麼怪|哪些怪|出怪|怪物|有什麼/.test(q)) return { key: 'map-mobs', gen: function () { return _wcMapMobAnswers(map); } };
    if (item && /有什麼用|幹嘛的|做什麼|用途|效果|能力|說明|好用嗎/.test(q)) return { key: 'item-info', gen: function () { return _wcItemInfoAnswers(item.id); } };
    if (mob) return { key: 'mob-location', gen: function () { return _wcMobLocationAnswers(mob); } };
    return null;
}

// ---- 主題表：關鍵字 → 答案產生器（回傳字串陣列，隨機取一句）----
const WC_TOPICS = [
    {
        key: 'spot', kw: ['練功', '練等', '打怪', '升級', '衝等', '哪裡打', '去哪', '刷怪', '練級'],   // ⚠️ v3.6.61 移除「經驗」：傭兵經驗/死亡噴經驗類問題會被它搶走
        gen: function (q) {
            let lv = _wcLevelFromText(q, _wcMyLv());
            let spots = _wcSpotsForLevel(lv);
            if (!spots.length) return ['這等級我也不確定，你自己開地圖選單掃一輪比較快。'];
            let names = spots.map(s => `${s.name}（怪 Lv.${s.min}~${s.max}）`);
            return [
                `Lv.${lv} 的話我都掛 ${names[0]}，怪的等級跟你差不多打起來最順。` + (names[1] ? `不想擠的話 ${names[1]} 也可以。` : ''),
                `${lv} 級推薦 ${names.slice(0, 2).join('、')}，選怪等貼近自己的，經驗跟安全性最平衡。`,
                `我 ${lv} 級是在 ${names[0]} 練起來的，打不動就往回退一張圖，硬打只是浪費藥水。`
            ];
        }
    },
    {
        key: 'class', kw: ['怎麼玩', '玩法', '強嗎', '好玩嗎', '推薦職業', '職業', '選什麼', '哪個職業'],
        gen: function (q) {
            let cls = _wcClassFromText(q) || _wcMyCls();
            let name = _wcClsName(cls);
            let ms = _wcMasteryNames(cls);
            let msTxt = ms.length ? `精通有 ${ms.slice(0, 4).join('／')}，選一個就定生涯，想清楚再點。` : '';
            let flavor = ({
                knight: '血厚耐打，看破殺戮全靠近戰普攻，武器攻速比傷害重要。',
                mage: '站遠放技能，MP 跟施法速度是命脈，記得把魔法書買齊。',
                elf: '屬性水晶決定你能學什麼，弓手跟劍術兩條路差很多。',
                dark: '出血跟劇毒疊起來很兇，但很脆，靠迴避活著。',
                royal: '傭兵基礎上限 3，每 15 點魅力多帶 1 名，最多 7 名；魅力只增加人數，不增加傭兵能力。',
                dragon: '鎖鏈劍弱點曝光是核心，龍魔法吃 HP 不是 MP，別放到自己死。',
                warrior: '副手武器是專利，雙武器 proc 全開，負重要顧好。',
                illusion: '奇古獸普攻直接算魔法傷害，幻覺光環全隊吃得到。',
                fencer: '單手劍攻速極快，大馬士革常駐無視硬皮，開幻影加悖論反擊又帥又痛。'
            })[cls] || '';
            return [
                `${name}？${flavor}${msTxt}`,
                `玩 ${name} 就記住：${flavor || '裝備跟精通配好，剩下就是掛機。'}`,
                `${name} 我練過，${flavor}${ms.length ? `精通我選 ${ms[0]}，不後悔。` : ''}`
            ];
        }
    },
    {
        key: 'gear', kw: ['裝備', '武器', '穿什麼', '拿什麼', '推薦裝', '神裝', '防具', '要什麼裝'],
        gen: function (q) {
            let cls = _wcClassFromText(q) || _wcMyCls();
            let name = _wcClsName(cls);
            let w = _wcGearFor(cls, 'wpn').slice(0, 40);
            let a = _wcGearFor(cls, 'armor').slice(0, 25);
            let pickW = _wcPick(w.slice(0, 12)), pickA = _wcPick(a.slice(0, 10));
            let lines = [];
            if (pickW) lines.push(`${name} 的話武器抓 ${pickW.n} 這種等級的就夠用很久了。`);
            if (pickA) lines.push(`防具先把 ${pickA.n} 弄到手，AC 比多幾點傷害實在。`);
            if (!lines.length) lines.push(`${name} 的裝備你直接翻裝備收集冊，可以裝的都會亮起來。`);
            return [
                lines.join(''),
                `別急著追神裝，${name} 前期把武器強化衝上去比換裝有感；有閒錢再往 ${pickW ? pickW.n : '高階武器'} 換。`,
                `我 ${name} 現在用 ${pickW ? pickW.n : '手邊最好的武器'}，${pickA ? `身上 ${pickA.n}` : '防具隨便穿'}，掛機夠了。`
            ];
        }
    },
    {
        key: 'money', kw: ['賺錢', '金幣', '賺', '窮', '沒錢', '存錢', '換錢', '不掉錢', '掉錢', '怎麼賺', '賣什麼'],
        gen: function () {
            return [
                '打怪掉的雜物別丟，開自動販賣設一設，掛一晚上金幣自己進來。',
                '缺錢就去打你打得動的最高等地圖，怪等越高金幣掉越多，別在低等圖磨。',
                '潘朵拉黑市的收購單有時候價很甜，順手看一下再決定要不要賣商店。',
                '想快就去接玩家收購，世界頻道那些叫賣的出價常常比商店高。'
            ];
        }
    },
    {
        key: 'enhance', kw: ['強化', '衝裝', '幾轉', '卷軸', '+6', '+7', '+8', '+9', '衝到', '衝武', '衝防', '安定值', '安定', '衝壞', '爆裝', '失敗'],
        gen: function () {
            return [
                '衝裝就是天堂經典規則：武器 1/3、防具看目前強化值，安定值以內才安全，超過就是賭。',
                '別想著 SL 大法，這裡的強化結果是獲得當下就決定好的，讀檔重來也一樣。',
                '祝福卷軸留給高強化再用，低強化用一般的就好，不然很浪費。',
                '衝壞了就當作繳學費，我+9 那把也是炸了六隻才出來的。'
            ];
        }
    },
    {
        key: 'affix', kw: ['詞綴', '祝福', '祝福嗎', '有祝福', '祝福裝', '遠古裝', '遠古詞', '屬性武器', '武器屬性', '屬性詞', '碧恩', '賦予屬性', '屬性強化', '上屬性', '洗屬性', '五階屬性', '屬性魔法', '附加魔法', '重抽魔法', '觸發技能'],
        gen: function () {
            return [
                '現行一般頭目掉落與製作裝備有 10% 機率出現「祝福的」詞綴；席琳頭目 20%，瘋狂席琳頭目 30%，其他管道維持原設定。',
                '別再照舊攻略 SL 三詞綴了，一般頭目與製作是 10% 祝福，席琳頭目 20%、瘋狂席琳頭目 30%；屬性跟遠古能力要找碧恩。',
                '祝福是取得裝備時的隨機驚喜，屬性和遠古不是同一個抽法。想洗那兩種就去象牙塔，別在掉落畫面跟自己過不去。',
                '五階屬性武器還能拿同屬性卷軸找碧恩附加或重抽屬性魔法；遺物武器、本身就有非屬性卷觸發技能的武器不能附加。',
                '古老的劍跟古老的巨劍雖然無法強化，但碧恩照樣能賦予屬性，而且免 +10/+11 門檻、可以直接衝到第五階。'
            ];
        }
    },
    {
        key: 'autocast', kw: ['自動施放', '技能設定', '魔法設定', '攻擊技能下拉', '輔助技能', '狀態技能', '不會放技能', '一直放技能', '怎麼放技能'],
        gen: function () {
            return [
                '傷害技能放在攻擊技能設定；火牢、冰雪颶風這種持續型是輔助／狀態技能，要在自動化的增益區勾選，不會出現在攻擊技能下拉。',
                '傭兵會讀來源角色存檔的技能與自動化設定。先切回那隻角色勾好、存檔，換回隊長再進一次安全區就會自動刷新隊員資料。',
                '技能沒放先檢查四件事：有沒有學、MP或HP夠不夠、自動化有沒有勾、技能是否被分在攻擊／治療／輔助的另一欄。'
            ];
        }
    },
    {
        key: 'pet', kw: ['寵物', '夥伴', '捕捉', '誘捕', '進化', '蜥蜴', '誘食', '寵物蛋', '怎麼孵', '保管', '出戰', '收回', '減傷', '傷害減免', '袋鼠', '高等袋鼠', '魔法娃娃', '娃娃', '娃娃商人', '娃娃合成', '娃娃重組', '全部合成', '全部重組'],
        gen: function () {
            return [
                '寵物去包武那邊保管，最多 32 隻；誘捕要帶對應的誘食，打到剩殘血才抓得到。',
                'Lv30 以後拿進化果實可以進化，數值差很多，別急著放生。',
                '王族有寵物精通，傷害命中直接乘上去，其他職業就當多一個打手。',
                '寵物也能裝武器防具，諾斯那邊可以做，別讓牠白板上場。',
                '寵物保管上限 32 隻，出戰、收回、裝備後會維持原本捲動位置，不用每次從頂端重找。',
                '寵物也有隨機傷害減免：物理型看 AC/3、特殊型 AC/4、魔法型 AC/5；袋鼠跟高等袋鼠普攻還會穿透怪物減傷。',
                '魔法娃娃商人那邊有合成／重組，也有全部合成／全部重組；鎖定的娃娃不會被動到。',
                '古魯丁村莊的奧斯丁也能保管寵物，跟亞丁包武是同一批，哪邊開都看得到同樣的寵物。'
            ];
        }
    },
    {
        key: 'merc', kw: ['傭兵', '隊友', '組隊', '幫手', '雇傭', '招募', '能招', '怎麼招', '傭兵公會', '卡住', '技能卡住', '屠宰者', '七個傭兵', '7個傭兵', '外觀', '變身能力'],   // ⚠️ v3.6.61 「召喚」移到獨立 summon 主題
        gen: function () {
            return [
                '傭兵在傭兵公會招，記得進隊伍面板把自動維持的技能勾一勾，不然他們只會站著普攻。',
                '傭兵吃自己的存檔等級跟裝備，換角前先想清楚，來源角色改了會被自動解散。',
                '非王族可帶 3 名傭兵；王族也是從 3 名起算，每 15 點魅力多 1 名，60 魅時最多 7 名。',
                '召喚物走另一套，召喚控制戒指可以指定要召什麼，別用預設的。',
                '傭兵攻擊技能如果 MP/HP 不夠或條件不符，現在會回普攻節奏，不會假裝施法成功又吃冷卻卡住。',
                '王族魅力夠可以帶到 7 名傭兵，場上都會顯示外觀；傭兵吃來源角色的等級、裝備、自動技能與變身能力快照。',
                '古魯丁村莊也開了傭兵公會，港口那邊就能招人，不用特地跑回海音或歐瑞。',
                '同一個角色同時只能被一位僱主招募，已經被別人招走的存檔在名單上會標「已受僱於某某」、沒有召喚鈕，要先叫現任僱主解散。'   // 🧑‍🤝‍🧑 v3.7.93 傭兵獨佔
            ];
        }
    },
    {
        key: 'mastery', kw: ['精通', '轉職', '技能點', '選哪個精通'],
        gen: function (q) {
            let cls = _wcClassFromText(q) || _wcMyCls();
            let ms = _wcMasteryNames(cls);
            if (!ms.length) return ['精通看你職業，能力面板裡面有四個方向可以選，選了就不能改。'];
            return [
                `${_wcClsName(cls)} 可以選 ${ms.join('／')}，選了不能改，先看清楚說明再點。`,
                `我 ${_wcClsName(cls)} 是選 ${_wcPick(ms)}，掛機流很順；你要是玩法不同就自己斟酌。`,
                `精通這種東西沒有標準答案，${ms.slice(0, 2).join('跟')} 都有人吹，看你想打單體還是群怪。`
            ];
        }
    },
    {
        key: 'trial', kw: ['試煉', '任務', '轉生', '任務怎麼', '接任務'],
        gen: function (q) {
            // ⚠️ v3.6.61 「攻城任務怎麼做」類問題別回職業試煉：改講攻城流程
            if (/攻城|血盟|城堡/.test(q)) return [
                '攻城從血盟那邊發動，限時內把城門跟守護塔打掉就贏，贏了直接傳進城。',
                '只有王族能宣戰攻城；其他職業回血盟找自己的王族角色發動就行。'
            ];
            return _wcTrialAnswers(q);
        }
    },
    {
        key: 'relic', kw: ['遺物', '傳說', '稀有', '極品'],
        gen: function () {
            return [
                '遺物非常稀有，別特地去farm，掛久了自然會遇到。',
                '想指定拿就去潘朵拉黑市搜索，100 顆龍鑽一次，未知遺物那個選項還保證是你圖鑑沒有的。',
                '遺物不能強化也不能祝福，拿到什麼就是什麼。',
                '別看遺物就以為一定強，有幾件是負面效果，看清楚說明再穿。',
                '最近又傳出一批新遺物：迷宮惡魔的瞥視、斬首的巨大鐮刀、十字墓碑盾、古代法師的隨手小抄那些，散在巴風特、西斯、墳墓守護者、遺忘之島跟底比斯的怪身上，機率低到別抱期待。',
                '新遺物裡有幾件很妙：鎖鏈衣要配輕盔甲才有加成、百變化身要變身才生效、隨手小抄戴著就多一招寒冰尖刺可以自動施放。'
            ];
        }
    },
    {
        key: 'pride', kw: ['傲慢之塔', '傲塔', '支配符', '爬塔', '潔尼斯女王'],
        gen: function () {
            return [
                '傲慢之塔先從入口一路往上爬；首次擊敗 10 樓的潔尼斯女王後，入口才會開放 2～10 樓直接挑戰。',
                '11 樓以上要靠攀登、移動卷軸或對應支配符。持有該樓支配符可在樓層內傳送，但排名挑戰會封鎖所有傳送。',
                '傲塔不是選一樓就空降。先打樓梯或每十樓頭目往上推，支配符是讓該樓傳送與魔物追蹤更方便。',
                '支配符要找傲慢之塔入口的巴姆特製作，材料打對應樓層的怪收集；做好了那段樓層行動會方便很多。'
            ];
        }
    },
    {
        key: 'rift', kw: ['時空裂痕', '裂痕', '龜裂之核', '裂痕碎片'],
        gen: function () {
            return [
                '進時空裂痕要 1 顆龜裂之核；去希培利亞找巴特爾，用時空裂痕碎片×100 製作。',
                '裂痕進去後不能傳送，首隻強制頭目在 5 分鐘後出現；離開依停留時間結算排名與待領獎勵。',
                '裂痕獎勵要離場後回入口領，領完才能再進。想看到四大龍要撐過 30 分鐘後才會進怪物池。'
            ];
        }
    },
    {
        key: 'sherine', kw: ['席琳世界', '席琳的世界', '席琳模式', '瘋狂席琳', '席琳結晶', '席琳遺骸'],
        gen: function () {
            return [
                '席琳的世界會強化怪物，也提高一般掉落倍率；瘋狂席琳更兇。席琳結晶則依怪物等級與頭目身分另算，不是固定一個掉率。',
                '席琳結晶可以去席琳神殿找伊奧，1 顆換 1 件指定部位的席琳遺骸；遺骸詞綴還能找菈克希絲處理。',
                '開席琳前先確認自己打怪效率，倍率高不代表被怪打趴也划算。普通打得快，常常比瘋狂模式硬撐更有效率。'
            ];
        }
    },
    {
        key: 'clan', kw: ['血盟', '攻城', '城堡', '公會', '盟主', '盟主祝福', '貢獻', '宣戰', '血盟buff', '血盟BUFF', '魔物追蹤', '王族搜索狀', 'NPC血盟', '士氣', '仇恨', '敵盟', '團戰', '敵對', '單方面宣戰', '互宣'],
        gen: function () {
            return [
                '血盟捐金幣或龍鑽都能加貢獻，貢獻直接變血盟經驗。',
                '攻城要在時間內把城門跟守護塔打掉，贏了就直接傳送進城。',
                '城主頭上會有王冠，王族才顯示，其他職業就算佔了城也沒有。',
                '血盟 Buff 加入血盟後自動常駐，不再吃王族搜索狀；魔物追蹤現在改成花 10 萬金幣。',
                'NPC 血盟才有隱藏士氣跟仇恨值；仇恨高會宣戰，玩家王族也能主動宣戰，互宣時整個模式會強制 PVP。',
                '攻城打有 NPC 血盟守的城，敵軍重生更快，也可能刷出該血盟玩家；團戰會把一般怪清掉改補敵盟玩家。'
            ];
        }
    },
    {
        key: 'stat', kw: ['加點', '屬性', '力量', '敏捷', '體質', '智力', '精神', '魅力', '素質'],
        gen: function (q) {
            let cls = _wcClassFromText(q) || _wcMyCls();
            let hint = ({
                knight: '力量體質為主，敏捷夠用就好。', mage: '智力優先，精神顧 MP 恢復。',
                elf: '看你走弓還是劍，弓堆敏捷，劍堆力量。', dark: '敏捷堆迴避，力量顧傷害。',
                royal: '魅力直接決定寵物跟傭兵，別忽略。', dragon: '力量體質，龍魔法吃 HP 所以體質更重要。',
                warrior: '力量為主，負重不夠就補體質。', illusion: '智力為主，奇古獸傷害算魔法。',
                fencer: '力量為主，體質敏捷輔之，單手劍配盾攻守兼備。'
            })[cls] || '看你的主要輸出來源堆對應屬性。';
            return [
                `${_wcClsName(cls)}：${hint}上限是 100，內部抗性類的加成到 60 就頂了。`,
                `${hint}忘記加了可以用回憶蠟燭重置，不用重練。`,
                `別平均分配，${hint}`
            ];
        }
    },
    {
        key: 'poly', kw: ['變身', '變形', '移動速度', '移速', '加速', '攻擊速度', '攻速', '風之疾走', '神聖疾走', '精靈餅乾', '勇敢藥水', '勇水', '綠水', '變卷', '變戒', '切割', '攻速裝', '攻速加成', '速度公式', '新公式', '施法速度', '施速'],
        gen: function () {
            return [
                '變身會直接覆蓋你的攻速跟走速，現在使用變形卷軸可直接選擇固定變身並記憶上次選擇；有變形控制戒指可解鎖死騎／克特／黑騎／銀金白金騎士與夏納！',
                '移動速度只看主玩家。加速、勇敢、行走加速、疾走與裝備移速採相乘；神聖疾走和風之疾走都是速度×1.33，而且彼此互斥。',
                '風之疾走生效時會取代精靈餅乾的移動速度加成，但餅乾的攻擊速度仍保留；舊存檔若兩種疾走同時殘留，以風之疾走為準。',
                '攻速、施法速度跟裝備加成都走新的乘算公式；速度太高只會碰到 0.1 秒 tick 上限，不會因為太快卡普攻或技能卡。'
            ];
        }
    },
    {
        key: 'card', kw: ['卡片', '收集冊', '圖鑑', '收藏', '殺生石', '玉藻', '九尾狐', '金卡', '白面金毛九尾狐'],
        gen: function () {
            return [
                '卡片打怪隨機掉，同地區收滿有加成，值得順手收。',
                '收集冊在「收藏」面板打開，裝備、道具、卡片、遺物各一本。',
                '裝備收集冊有全收集加成，某些部位收滿會給永久屬性，別把裝備全賣了。',
                '殺生石死亡掉卡不是只有一種，玉藻、九尾狐、殺生石三種都有機會出；看到圖沒對上多半是資料或快取還沒更新。'
            ];
        }
    },
    // ===== v3.6.61 依巴哈玩家實際問法補的六個主題 =====
    {
        key: 'death', kw: ['死掉', '死亡', '死了', '噴經驗', '掉經驗', '扣經驗', '陣亡', '復活', '買回經驗', '贖回', '聖使', '阿卡塔', '一直死', '攻城死亡', '攻城區死亡', '噴裝備', '噴道具', '紅人掉裝'],
        gen: function () {
            return [
                '一般模式死亡不會噴經驗；經典模式才會扣，被怪打死就回村重整旗鼓。',
                '經典模式死掉的經驗可以去亞丁找聖使阿卡塔花金幣買回一半，紀錄筆數有限，別拖太久。',
                '一直死就是等級或裝備跟不上：退一張圖練、把自動喝水的門檻調高，比原地送頭有效。',
                '攻城區不管是邪惡玩家還是敵人死亡，都不會噴裝備；經典模式在攻城區死亡也不扣經驗。',
                '紅名低於很深的邪惡值才有死亡掉物品風險，攻城區不吃這條。',
                '邪惡狀態噴掉的裝備別放棄：亞丁的聖使阿卡塔會記錄最近遺失的幾件，花龍之鑽石就能指定贖回其中一件，強化值跟詞綴都照原樣回來。',   // 🕊️ v3.6.86 裝備贖回
                '阿卡塔的裝備贖回一般模式也能用，不用經典；只有「死亡經驗買回」那段才是經典限定。'
            ];
        }
    },
    {
        key: 'pvp', kw: ['PVP', 'pvp', 'Pvp', '性向', '紅人', '紅名', '藍名', '白名', '洗白', '開紅', '正義值', '邪惡值', '噴裝', '復仇', '嗆他', '嘲諷', '封鎖', '追殺', '玩家NPC', '互噴', '垃圾話', '世界頻道', '假玩家', '假玩家名字', '名字顏色'],
        gen: function () {
            return [
                '殺怪會慢慢累積性向值；殺白名、藍名玩家NPC會扣，扣多了就變紅名。開 PVP 後野外會遇到玩家NPC互打。',
                '紅名想洗白就乖乖打怪把性向養回來；殺紅名不扣性向。越紅死亡越危險，裝備是真的會消失，想清楚再走這條路。',
                '正義值高補血法術會變強，究極光裂術也只有正義玩家能用；走正義路線不是只有名字好看。',
                '被玩家NPC打死可以從 PVP 清單復仇追殺回去；嗆聲也可能被記仇來野外堵你，開嘴之前先秤一下自己斤兩。',
                '殺怪性向 +1；殺白名玩家 NPC 扣 5000，殺藍名扣 10000，殺紅名不扣，攻城區不列入。',
                '復仇現在不用花金幣，按「嗆他」選一句話就會讓對方加入追殺；打贏才會從名單消失。',
                '嘲諷玩家 NPC 時，中立 50%、正義 20%、邪惡 100% 會追殺；沒追殺也可能把你封鎖。',
                '野外、黑市收購、世界頻道這些假玩家名字都走同一個名字池，顏色只看該 NPC 性向。'
            ];
        }
    },
    {
        // ⚔️ v3.7.5 存檔 PvP 決鬥競技場（js/28）。⚠️關鍵字刻意避開 'PVP'／'紅名' 等 pvp 性向題的詞，
        //    避免搶走上一則的題目；'對戰名片'(4字) 比 'PVP'(3字) 長，同時命中時本則會贏。
        // ⚠️ 複合長詞是必要的：_wcMatchTopic 比「命中關鍵字長度加總」，'決鬥'(2) 會輸給 class 主題的 '怎麼玩'(3)、
        //    'strong 嗎' 類問法同理 → 對每種常見問法補一個更長的專用詞，實測確認歸位後才算數。
        key: 'arena', kw: ['決鬥', '競技場', '鬥技場', '對戰名片', '名片', '巴魯特', '單挑', '切磋', '跟朋友打', '玩家對打',
                           '決鬥怎麼玩', '怎麼決鬥', '決鬥系統', '決鬥強嗎', '決鬥好玩嗎', '決鬥推薦', '決鬥獎勵'],
        gen: function () {
            return [
                '古魯丁村莊那個叫巴魯特的鬥技場管理者，可以幫你產生「對戰名片」——把那串字丟給朋友，他就能挑戰你。',
                '決鬥要找古魯丁村莊的巴魯特，他會直接把你送進競技場。名片貼上去就開打，不用自己找地圖。',
                '名片只帶職業、等級、六維、裝備跟技能，背包倉庫金幣都不會外流，放心給人。',
                '決鬥不給經驗金幣，就只是純比劃；輸了也完全沒損失，不扣經驗不掉裝備連性向值都不動，頂多面子掛不住。',
                '對手的血量、AC、魔防是照他名片的真實練度算的，攻擊力則走等級平衡曲線，所以裝備有用但不會一拳秒人。',
                '同一台電腦想試打，巴魯特那邊可以直接選自己其他存檔位的角色來對打，連名片都不用交換。',
                '有人把名片改成滿等滿裝也沒用，進來會被夾回遊戲上限，而且贏了也沒獎勵可以撈。',
                '一分出勝負就會跳結果視窗，自己選要「繼續」留在競技場再打一場，還是「回村莊」回古魯丁；輸的那邊也不用按祈求復活，兩個選項都會幫你把狀態補滿。',
                '對手是法師的話要小心，他不會亂丟小法術——冷卻一好就先挑手上傷害最高的那招往你身上砸，被龍捲風、流星雨開場很痛。',
                '決鬥場禁藥：進去以後治癒藥水一律喝不了，自動喝、手動點、連寵物都一樣，兩邊同一條規則，所以是真的比裝備跟操作。'
            ];
        }
    },
    {
        key: 'blackmarket', kw: ['黑市', '潘朵拉', '龍鑽', '龍之鑽石', '收購', '鑽收', '金幣收購', '收購NPC', '叫賣NPC', '未知遺物', '搜索遺物', '喊收', '吵死了', '驅離', '出價太低', '低價'],
        gen: function () {
            return [
                '黑市在潘朵拉那邊，商品會定時輪換，看到想要的別猶豫，晚五分鐘就被掃光了。',
                '龍之鑽石主要靠村莊裡喊收購的玩家：把他要的東西給他就換龍鑽，物品放倉庫也算數。',
                '龍鑽存夠可以在黑市收購搜索指定類型的遺物；選「未知遺物」保證出圖鑑還沒收錄的，蛋類遺物只有這個管道。',
                '黑市也能自己出價收購：出得比行情高就會上架，掛著等貨上門就好。',
                '世界頻道喊「鑽收」是龍鑽收購，「收」是金幣收購；兩種 NPC 可以同一個安全區同時出現。',
                '金幣收購 NPC 的出價看物品售價跟突破，紅人有機會開低於基本價；低價你罵他通常很合理。',
                '安全區收購 NPC 可以直接驅離，但那個安全區的兩小時倒數還是照跑。'
            ];
        }
    },
    {
        key: 'summon', kw: ['召喚', '召喚物', '造屍', '屬性精靈', '召喚術', '召喚控制', '召喚戒指'],   // ⚠️ 「召喚物死掉…」的「死掉」會被 death 主題搶走 → 顯式列 '召喚物' 加權
        gen: function () {
            return [
                '召喚術是法師技能，等級越高能召的怪越強；想指定召什麼就戴召喚控制戒指來選。',
                '造屍術要對擊倒的怪施放，等級高殭屍跟著變強；妖精的屬性精靈則看你當初簽的屬性契約。',
                '召喚物有自己的血條，死了會自動重新施展再扣一次 MP；打王時牠們也會幫你分攤火力。',
                '傭兵召的是他自己的，每個法師傭兵各自一組、血條分開算；同一個傭兵召多隻會併成一條血顯示，但攻擊次數還是照隻數跑，不會變成只打一次。',
                '你自己召多隻是各自獨立的個體，一隻一條血、出手時間也錯開；被打死的只有那一隻，其他照打。'
            ];
        }
    },
    {
        key: 'boss', kw: ['吉爾塔斯', '血壁', '反射', '打不贏', '打不動', '滅團', '頭目', '王怎麼打', '巴風特', '四大龍', '安塔瑞斯', '法利昂', '林德拜爾', '巴拉卡斯', '丹特斯'],
        gen: function () {
            return [
                '頭目會持續回血，太久沒吃到物理傷害還會回得更兇；輸出不能斷，會污濁之水的先上，能壓他的恢復。',
                '吉爾塔斯的反射類技能被彈到基本必死，硬拚不如帶完整的召喚球：撤退時消耗一顆保留他的血量，打補給消耗戰磨死他。',
                '打不動就別硬撐：回頭補強化、換一張打得動的圖，或把傭兵、寵物、召喚全帶上，頭目戰拚的是整隊輸出。'
            ];
        }
    },
    {
        key: 'system', kw: ['刪除角色', '刪角', '匯出', '匯入', '斷線', '登出', '快取', '舊圖', '重新整理', '換角色', '多開', '離線', '備份', '存檔不見', '角色不見', '倉庫', '搜尋', '龍鑽', '龍之鑽石', '寵物還原', '傭兵還原', 'file', 'file://', '記憶體'],
        gen: function () {
            return [
                '角色管理在登入畫面：要先刪除角色才能創新或匯入，匯出進度也在那邊，記得定期備份。',
                '版本更新後畫面怪怪的、圖沒換新，就按 Ctrl+Shift+R 硬重載，把快取的舊檔清掉。',
                '分頁切到背景（切分頁／縮小視窗）遊戲照跑，回到前景還會把被節流掉的時間逐 tick 真實補跑回來；但真正關掉網頁就完全停住了，沒有離線收益這種東西，想掛就把分頁開著。',
                '存檔會自動進行，也可以手動點儲存；角色突然不見先確認瀏覽器沒清除網站資料，有匯出檔就能救回來。',
                '倉庫搜尋輸入兩個字以上就會做模糊搜尋，名字記不完整也找得到。',
                '匯出會帶角色、倉庫跟龍之鑽石；匯入時照選項還原倉庫與寵物資料，隊伍狀態會整理避免跨角色出戰錯亂。',
                '多開很吃記憶體，正常單分頁不該一直膨脹到十幾 GB；遇到那種狀況先硬重載、關插件，再看是不是瀏覽器或快取問題。',
                '古魯丁村莊現在有倉庫凱倫跟雜貨商人露西，倉庫本來就是所有存檔角色共用的，哪個村存都一樣。'
            ];
        }
    },
    // ===== v3.6.68 依實際玩家回報的疑問補的三個主題 =====
    {
        key: 'lock', kw: ['鎖定', '上鎖', '解鎖', '誤賣', '誤賣裝備', '被賣掉', '不小心賣', '廢品', '自動販賣', '保護物品', '不想賣', '沒疊在一起', '不會疊', '疊不起來', '分成兩堆'],   // ⚠️ '誤賣裝備' 是為了壓過 gear 的 '裝備'（同長度平手時排前面的主題會贏）
        gen: function () {
            return [
                '怕誤賣就在物品視窗按鎖定。鎖定的東西不會被廢品勾選、自動販賣、卡片與娃娃合成、製作扣料吃掉，紅名死亡也不會掉。',
                '鎖定的物品是刻意獨立一堆的，這樣製作扣材料才不會偷偷把你保護的那件算進去；解鎖之後會自己併回原本那疊，不用手動整理。',
                '鎖定件存不進倉庫，也不列入快速強化跟快速廢品；要動它就先解鎖。試煉道具被鎖住也交不出去，卡關的話先檢查有沒有上鎖。'
            ];
        }
    },
    {
        key: 'maxlevel', kw: ['滿等', '等級上限', '練滿', '100等', '100級', '經驗歸零', '沒經驗', '不加經驗', '拿不到經驗', '練到頂', '練完了'],
        gen: function () {
            return [
                '等級上限是 100，到頂之後經驗就不會再往上累積了。',
                '滿等之後統計面板還是會記經驗，那是「照現在的效率應該拿到多少」的參考值，用來比裝備跟練功地點好不好，不是真的入帳。',
                '練滿之後目標就換成裝備跟收集：強化、遺物、卡片跟收集冊加成，還有攻城跟頭目，這些才是後期真正的成長。'
            ];
        }
    },
    {
        key: 'skillmorph', kw: ['爆裂的火球', '燃燒的火球', '火球', '技能變成', '技能不見', '技能消失', '放不出來', '放不出', '不能施放', '施放不了', '技能沒反應'],
        gen: function () {
            return [
                '有些裝備會直接改寫你的技能：穿上「烈焰巫師的正式長袍」，燃燒的火球就會變成爆裂的火球，傷害更高、MP 也吃比較多。',
                '爆裂的火球不是技能書學得到的，是長袍在施法瞬間幫你換的；脫掉長袍就變回原本的燃燒的火球，技能欄本身不會變。',
                '技能放不出來先看三件事：等級夠不夠、MP 夠不夠、是不是中了沉默或魔法封印。都沒問題的話重新整理一次，通常是版本快取沒更新。'
            ];
        }
    }
];

// ---- 嘲笑句（不回答問題，純路過洗頻）----
const WC_MOCK_LINES = [
    '這種問題也要問？自己按一下就知道了。',
    '又是這個問題，頻道每天都在問。',
    '你先自己玩過再來問好嗎。',
    '問這麼多不如去打怪。',
    '笑死，這也要問。',
    '我要是回答了，你是不是連按鍵都要我幫你按？',
    '新手是這樣的啦，慢慢就懂了（不會）。',
    '樓上不要教他，讓他自己撞牆比較快。',
    '這問題我上次回答過了，翻紀錄。',
    '先報等級跟裝備，不然沒人知道要怎麼回你。',
    '你這問法太籠統，我看不懂你想問什麼。',
    '別問了，玩就對了。',
    '先去新兵訓練場罰站三分鐘再回來問。',
    '你這問題連妖魔都聽不下去。',
    '回卷帶了嗎？等等問到一半又躺。',
    '先把紅水補滿，再來討論你的遠大夢想。',
    '裝備穿成這樣，怪物看到都想捐你金幣。',
    '你不是打不到，是怪物不想把東西給你。',
    '問掉率之前，先確認你真的有在打。',
    '這題我回答要收十萬金幣。',
    '叫三小，打開統計自己看。',
    '頻道不是許願池，你問三次掉率也不會變高。',
    '你再問一次，巴風特也不會主動寄給你。',
    '這個問題很有深度，深到我不想下去撿。',
    '我看你不是缺攻略，是缺一張回村卷軸。',
    '天堂哪有保證掉寶，只有保證你會爆裝。',
    '先說你是哪個模式，不然大家是在隔空算命。',
    '你裝備欄打開，我怕答案說完你還是打不動。',
    '怪沒死當然不會掉，你是不是本末倒置了。',
    '這問題問得很好，下次不要再問了。',
    '有人要帶這位新手去銀騎士村嗎？',
    '我懷疑你把地圖選單當裝飾。',
    '有沒有可能，NPC 已經把答案寫在說明上了。',
    '先看物品全名，不要拿兩個字叫大家猜。',
    '你說「那個東西」誰知道是哪個東西。',
    '等級不報、職業不報，連甘特都救不了你。',
    '別急，你再掛三天就會從疑問變成習慣。',
    '出這種問題，是不是剛被怪送回村。',
    '我也想知道怎麼一刀打爆吉爾塔斯，夢裡嗎。',
    '你要的是攻略，還是想聽大家一起安慰你。',
    '武器先拿正，再問為什麼沒傷害。',
    '這句看起來像你邊喝勇水邊打的。',
    '先按一次重新整理，很多靈異事件就會消失。',
    '不要什麼都說 BUG，有時候是你任務根本沒接。',
    '試煉沒接就去打，這叫自願加班。',
    '你打三隻沒掉就問機率，潘朵拉都笑了。',
    '你是不是以為 0.01% 是打十隻會出一件。',
    '這套問題我收過了，賣商店都嫌佔負重。',
    '大哥，物品名稱打完整很難嗎。',
    '你再講模糊一點，我就能完全不知道你在問什麼。',
    '先把自動化設定看完，傭兵不是讀心術士。',
    '沒有變戒還想指定變身，你當變卷會讀心喔。',
    '倉庫不是黑洞，先把搜尋條件清掉。',
    '你這配點很有個性，難怪怪物也特別照顧你。',
    '打王一直死還不換圖，這份堅持我給滿分。',
    '別人一晚打到，你掛十分鐘就上頻道了。',
    '天堂玩家的第一課：沒掉就是繼續打。',
    '天堂玩家的第二課：掉了也不要急著衝爆。',
    '先別喊改弱，你身上可能還穿著新手裝。',
    '這問題留給下一位勇者，我先回村。',
    '我本來想認真回，看到你的問法又放棄了。',
    '你算老幾，頻道客服嗎？',
    '來 PK 啊，打贏我就告訴你。',
    '問攻略可以，先交一張祝武當學費。',
    '你的角色可能沒問題，有問題的是操作角色的人。',
    '這不是卡關，是遊戲在勸你換裝。',
    '先去找倉庫番冷靜一下，再回來組織句子。',
    '連續問三次不會提高 NPC 認真回答率。',
    '你這題太天堂了，答案就是：繼續農。'
];
// 不相關閒聊：模擬世界頻道日常，故意不接玩家的問題。
const WC_CHAT_LINES = [
    '徵網公，會帶練、會哄人、不會突然消失的。',
    '徵網婆，女妖精佳，男妖精先不要密。',
    '有盟要收我嗎？每天上線但不一定說話。',
    '有沒有活人血盟收留邊緣人。',
    '最近股票大跌，虧到只敢買紅水。',
    '今天台股又綠一片，我的裝備倒是都白的。',
    '有人也是上班偷掛，老闆走過來就切視窗嗎？',
    '等等要開會，先幫我祈禱不要被抓到。',
    '午餐吃什麼？不要再叫我吃便利商店了。',
    '晚餐有人要一起吃鍋嗎，我不想再配紅水。',
    '我媽叫我去倒垃圾，先掛著。',
    '剛洗完澡回來，還是什麼都沒掉。',
    '你們都掛整晚嗎？我電腦風扇快起飛了。',
    '昨晚夢到打到神裝，醒來背包只有金屬塊。',
    '有人要陪我去傲塔嗎？我一個人會怕。',
    '收祝武，價格好談，亂開價直接封鎖。',
    '賣一堆用不到的法書，有需要自己密。',
    '誰有多的變卷，我剛剛又變成奇怪的東西。',
    '剛才衝裝連爆三件，我先離開電腦冷靜。',
    '今天不衝了，再衝我是小狗。',
    '我宣布退坑，明天記得叫我上線。',
    '有人看到我的網婆嗎？三天沒上線了。',
    '網公跟別人跑了，天堂果然比現實還殘酷。',
    '徵固定聊天的，別聊兩句就跑去打王。',
    '有女生玩家嗎？純好奇，沒有要密。',
    '樓上別裝女生了，上次語音都破功了。',
    '公主角色不代表本人是女生，醒醒。',
    '我只是想安靜掛機，怎麼每天都有人吵架。',
    '世界頻道今天比怪物還兇。',
    '剛上線，今天又改了什麼？',
    '有人整理更新內容嗎？我字太多會睡著。',
    '你們有沒有覺得潘朵拉今天特別黑。',
    '黑市又被誰掃光了，我只是晚來五分鐘。',
    '剛遇到一個紅人，嘴很秋但是跑很快。',
    '有人開 PVP 嗎？我開了又怕被打。',
    '我性向快紅到底了，村莊的人看我的眼神都變了。',
    '剛被 NPC 嗆完又追殺，這遊戲的人情味好重。',
    '有沒有不打架只聊天的血盟。',
    '徵攻城打手，會按回村也算會玩。',
    '攻城缺人，躺著喊加油的也可以。',
    '誰拿到城了？我要去看王冠。',
    '今天運氣不錯，先來頻道吸一點仇恨。',
    '我朋友第一次玩就打到好東西，合理嗎？',
    '別人都有遺物，只有我有毅力。',
    '我的掉寶運是不是被角色名字吃掉了。',
    '有人跟我一樣只收集卡片不練等嗎？',
    '金卡又重複，娃娃商人看到我都笑了。',
    '剛合娃娃全滅，今晚不想說話。',
    '魔法娃娃到底是來幫忙還是來嘲笑我的。',
    '寵物比我還強，我是不是該退到後面。',
    '我的傭兵裝備比本尊好，尊嚴有點受傷。',
    '王族帶七個小弟真的很有排面。',
    '有人專門練七隻法師給王族帶嗎？',
    '法師沒魔的時候跟村民差不多。',
    '騎士就是穩，穩穩地打、穩穩地沒掉東西。',
    '妖精今天又在吵風妖火妖誰比較強。',
    '黑妖一刀很帥，躺下去也很快。',
    '戰士副手終於有存在感了。',
    '幻術士玩家都去哪了？我很久沒看到同類。',
    '龍騎士不要再拿 HP 當 MP 用到自己倒地了。',
    '有人在新兵訓練場嗎？我回去懷舊一下。',
    '說話之島還是最有家的感覺。',
    '歐瑞太冷了，我角色站著都像在發抖。',
    '日出之國風景很好，怪物打人也很痛。',
    '夢幻之島今天有沒有開張？',
    '有人掛遺忘之島掛到忘記回來嗎？',
    '時空裂痕一進去就出不來，我先去買飲料。',
    '傲塔爬到一半斷線的人可以來這裡集合。',
    '吉爾塔斯看到我應該也會先笑一下。',
    '剛才王反射一下整隊都沒了，畫面很乾淨。',
    '剛按嗆他之前很勇，按完突然覺得人生很多選擇。',
    '金幣都拿去強化了，現在連水都喝不起。',
    '龍鑽留著不用很浪費，用了又很心痛。',
    '有人要收材料嗎？倉庫快塞不下了。',
    '我的倉庫不是倉庫，是考古遺址。',
    '每次整理背包都會發現三個月前的垃圾。',
    '今天只想聊天，不想看掉率。',
    '頻道怎麼突然安靜，大家都睡著了嗎？',
    '我先去吃飯，回來如果出王記得叫我。',
    '等等要出門，角色就交給命運了。',
    '週末就是要整天掛著什麼都不做。',
    '明天還要上班，為什麼我還在看角色揮刀。',
    '有人也是聽著打怪音效睡覺的嗎？',
    '我只是路過，你們繼續聊。',
    '先別問我，我現在忙著跟倉庫奮鬥。',
    '今天心情不好，誰來講個笑話。',
    '樓上那個名字我昨天是不是看過。',
    '這頻道人好多，但需要幫忙時都突然消失。',
    '我去泡咖啡，等一下回來看有沒有奇蹟。',
    '有人要一起賭潘朵拉嗎？輸了各自負責。',
    '我剛算了一下，退坑可以省很多電費。',
    '不要問我幾歲，天堂玩家沒有年齡。',
    '以前的網咖味道突然回來了。',
    '看到這個頻道，突然想起以前在村口聊天的日子。',
    '我朋友說他只掛一下，結果天亮了。',
    '今天的目標很簡單，不爆裝就算贏。',
    '有人想換一個比較歐的角色名字嗎？',
    '剛取完中二名字，感覺掉寶率提高了。',
    '你們繼續，我只是來刷存在感的。',
    '剛想用起死回生術炸死亡騎士，看來是我天真了。',
    '掛了一整晚，收穫是三張普卡跟一背包皮革。',
    '八開的大哥，你的電腦是水冷還是氣冷？',
    '嗆完NPC被追殺了兩小時，我學乖了。',
    '純坦王帶七隻小弟打王，我在旁邊看得比打的還爽。',
    '這兩把弓面板只差一點，實際打起來差一截，玄學。',
    '有人知道精通任務的怪在哪嗎？我打到懷疑人生。',
    '開狂暴又開PK的勇者，先幫你點蠟燭。'
];
// 額外 500 種跨主題閒聊：七類各有 10 種開場 × 10 種內容，交錯取樣避免單一主題壟斷。
const WC_EXTRA_CHAT_TOPICS = [
    {
        key: 'economy',
        leads: [
            '最近在看經濟新聞，', '剛才吃飯聊到景氣，', '我朋友又在抱怨物價，', '掛機時順便聽財經節目，', '今天路過超商看了價格，',
            '月底算完帳以後，', '想到薪水跟消費，', '有人也在研究總體經濟嗎？', '先不聊打寶，聊點經濟，', '剛繳完帳單，'
        ],
        remarks: [
            '物價漲得比經驗條快，薪水卻像卡在新手村。',
            '升息降息講半天，我只知道每個月能花的錢又少了。',
            '景氣好不好很難說，便當變貴倒是每天都看得見。',
            '大家開始省非必要支出，我的龍鑽也跟著進入冷凍期。',
            '通膨最可怕的地方，是同樣的金幣買不到昨天的東西。',
            '消費信心聽起來很專業，實際上就是敢不敢打開錢包。',
            '匯率一動，旅遊跟進口商品的價格就跟著一起晃。',
            '經濟成長如果沒反映到生活，數字再漂亮也很難有感。',
            '房租、交通和吃飯一起漲，月底比打王還有壓力。',
            '市場最怕大家都沒信心，連想花錢的人都會先觀望。'
        ]
    },
    {
        key: 'science',
        leads: [
            '剛看完一篇科普，', '掛機時聽到一集科學節目，', '今天突然想到一個科學問題，', '有人也喜歡看宇宙影片嗎？', '先離題聊一下科學，',
            '剛剛翻到一篇研究，', '我朋友傳了一段科學短片，', '每次看到自然紀錄片，', '睡前不小心看到科普頻道，', '打怪打到開始思考宇宙，'
        ],
        remarks: [
            '黑洞不是一個洞，而是連光都很難逃離的極端區域。',
            '人類對深海的了解還不完整，未知區域比想像中多。',
            '量子世界跟日常直覺差很多，看懂一半就覺得很神奇。',
            '光走得那麼快，從遙遠星系過來仍然要花非常久。',
            '大腦睡覺時也沒有完全休息，還在整理記憶和資訊。',
            '很多看似簡單的材料，換個微觀結構就會出現不同性質。',
            '氣候是一整套長期系統，不能只拿某一天冷不冷來判斷。',
            '演化不是朝著完美前進，而是適應當下環境留下來。',
            '太空中的距離大到很難直覺理解，地圖縮小也救不了。',
            '科學最有趣的是答案會被新證據修正，不是一次說死。'
        ]
    },
    {
        key: 'stocks',
        leads: [
            '今天盯了一下盤，', '剛打開股票軟體，', '朋友又在群組報明牌，', '掛機時順便看了走勢，', '有人今天也在看股票嗎？',
            '剛看到市場一根長紅，', '新聞一出盤面就開始晃，', '我本來只想定期看一下，', '收盤後回頭看，', '最近研究投資才發現，'
        ],
        remarks: [
            '追高的衝動跟衝裝很像，按下去之後才開始後悔。',
            '漲的時候怕沒上車，跌的時候又怕車根本沒有煞車。',
            '成交量突然放大不一定是好事，還是要看發生了什麼。',
            '只聽別人一句話就買，最後通常連為什麼賠都說不清楚。',
            '分散風險聽起來無聊，真的遇到震盪時才知道有用。',
            '市場每天都有故事，帳面數字才是最誠實的結局。',
            '短線消息跑得比人快，看到新聞時常常已經反映一段了。',
            '能不能承受波動比猜對方向重要，不然晚上根本睡不著。',
            '賺錢時容易把運氣當實力，回檔才會重新認識自己。',
            '看懂公司在做什麼，比只看代號和顏色可靠得多。'
        ]
    },
    {
        key: 'football',
        leads: [
            '剛看完足球精華，', '有人昨晚也熬夜看球嗎？', '聊到足球我就想到，', '掛機配足球轉播剛剛好，', '今天那場足球真的有意思，',
            '朋友一直跟我爭戰術，', '每次看強隊控球，', '足球比賽最刺激的是，', '剛才看到一個漂亮進球，', '先問一下有沒有足球迷，'
        ],
        remarks: [
            '高位逼搶看起來很兇，體力和站位一亂就會被直接打穿。',
            '控球率高不代表一定贏，最後還是要把機會變成進球。',
            '門將撲出單刀的瞬間，比我打到稀有裝還讓人清醒。',
            '越位判定差一點點就完全不同，慢動作看了還是會吵。',
            '補時進球最折磨人，前面九十分鐘像都在替最後鋪路。',
            '定位球練得好真的能救命，僵局常常就靠那一次。',
            '反擊快起來只要幾腳傳球，整條防線就被拉開了。',
            '有些前鋒整場沒什麼鏡頭，出現一次就把比分改掉。',
            '中場能不能把節奏穩住，常常比單看明星球員重要。',
            '德比戰不只比技術，氣氛和壓力也會直接影響表現。'
        ]
    },
    {
        key: 'basketball',
        leads: [
            '剛看完籃球精華，', '有人今天也在看籃球嗎？', '掛機時配一場球賽，', '聊到籃球我最在意，', '剛才那場第四節太扯了，',
            '朋友又在爭誰比較強，', '每次看到最後一攻，', '籃球比賽節奏一快，', '剛看到一個漂亮助攻，', '先問頻道裡有沒有籃球迷，'
        ],
        remarks: [
            '三分投得準很有氣勢，但防守輪轉沒做好一樣守不住。',
            '最後兩分鐘可以打很久，每一次暫停都把緊張感拉滿。',
            '籃板不是只看身高，卡位和預判落點同樣重要。',
            '控球的人能改變節奏，整隊進攻看起來就完全不一樣。',
            '罰球平常最基本，關鍵時刻卻最容易考驗心理。',
            '快攻一跑起來很漂亮，傳球慢半拍機會就消失了。',
            '禁區防守需要整隊幫忙，不是丟給中鋒一個人處理。',
            '替補上來能不能維持強度，常常決定下半場還有沒有力。',
            '手感熱的時候怎麼投都有，冷掉時空檔也像被上了鎖。',
            '真正好看的助攻，是接球的人不用調整就能直接出手。'
        ]
    },
    {
        key: 'sports',
        leads: [
            '最近想開始運動，', '有人掛機時也會順便伸展嗎？', '今天出去走了一圈，', '久坐之後才發現，', '朋友約我週末去運動，',
            '聊到維持體力，', '我最近在研究訓練方式，', '每天盯螢幕太久，', '剛運動完回來掛機，', '先提醒還醒著的人，'
        ],
        remarks: [
            '規律一點比偶爾一次練到完全沒力更容易維持。',
            '跑步不用一開始就追速度，先讓呼吸和步頻穩下來。',
            '重訓動作做得標準，比硬加重量更值得在意。',
            '游泳看起來很輕鬆，真的下水才知道全身都在出力。',
            '羽球步伐跟反應都很吃體力，打幾局就會開始喘。',
            '網球每一拍都要提早移動，站著等球通常已經來不及。',
            '棒球比賽節奏有快有慢，投打對決的細節才是重點。',
            '運動前熱身、結束後放鬆，隔天身體的差別很明顯。',
            '睡眠和恢復也是訓練的一部分，不是只有流汗才算。',
            '坐太久起來走幾分鐘，比一直撐到腰痠有效多了。'
        ]
    },
    {
        key: 'videogames',
        leads: [
            '最近除了天堂還在玩別的遊戲，', '有人遊戲庫也越堆越多嗎？', '掛機時突然想到以前的電玩，', '最近想換個遊戲口味，', '朋友一直推薦我新遊戲，',
            '每次看到特價，', '聊到電玩我最在意，', '昨天玩單機玩到太晚，', '現在的遊戲選擇真的很多，', '先調查一下頻道玩家的喜好，'
        ],
        remarks: [
            '角色扮演最怕支線太好玩，主線放著放著就忘了。',
            '策略遊戲開局說只玩一回合，回神時常常已經天亮。',
            '動作遊戲手感順不順，玩五分鐘通常就能感覺出來。',
            '射擊遊戲反應很重要，但地圖觀念差一樣會一直迷路。',
            '獨立遊戲畫面不一定華麗，創意反而常常讓人記很久。',
            '競速遊戲差零點幾秒就想重跑，時間會被默默吃光。',
            '格鬥遊戲看高手很流暢，自己按起來完全是另一回事。',
            '生存遊戲前期什麼都缺，後期家裡卻塞滿捨不得丟的東西。',
            '隨機地城每次重來都不同，輸了還是會忍不住再開一場。',
            '多人遊戲最好玩的常常不是勝負，是語音裡那些意外場面。'
        ]
    }
];
function _wcBuildExtraChatLines() {
    let out = [], seen = new Set();
    for (let combo = 0; combo < 100 && out.length < 500; combo++) {
        for (let i = 0; i < WC_EXTRA_CHAT_TOPICS.length && out.length < 500; i++) {
            let topic = WC_EXTRA_CHAT_TOPICS[i];
            let line = topic.leads[combo % topic.leads.length] +
                topic.remarks[Math.floor(combo / topic.leads.length) % topic.remarks.length];
            if (seen.has(line)) continue;
            seen.add(line);
            out.push(line);
        }
    }
    return out;
}
const WC_EXTRA_CHAT_LINES = _wcBuildExtraChatLines();
const WC_ALL_CHAT_LINES = WC_CHAT_LINES.concat(WC_EXTRA_CHAT_LINES);

// 🔥 玩家互嗆對話（301 組 × 2 句＝602 條台詞）。
//   取材自台版天堂／天堂M／天堂W／楓之谷的頻道文化：衝裝爆裝、搶王卡點、盟戰攻城、課長零課、
//   掛機外掛工作室、嘴砲跑路、喊價殺價、職業互嘲。
//   ⚠️ 刻意成對（[開嗆, 回嗆]）而非單句池：由 _wcPostTrashTalk 派兩位不同 NPC 一來一往，
//      才會像真的在吵架；拆成單句丟進 WC_ALL_CHAT_LINES 會變成沒頭沒尾的碎念。
const WC_TRASH_TALK_PAIRS = [
    // ── 裝備／衝裝 ──
    ['你那把武器是撿到的吧，數值看起來像新手村贈品。', '至少我不是全身+0在那邊嘴人。'],
    ['+9？我看是九張祝福卷軸換來的吧。', '總比你連祝福卷都買不起好。'],
    ['衝裝連爆五件，我看你八字跟鐵匠不合。', '講得好像你有裝備可以爆一樣。'],
    ['你這身裝備打王是去送便當的吧。', '便當至少有人吃，你連場都進不去。'],
    ['神裝仔又來炫耀了，能不能低調一點。', '低調是給沒東西可秀的人用的詞。'],
    ['安定值都不看就在那邊亂衝，活該。', '你連要衝哪一件都還沒決定，也好意思說我。'],
    ['你武器再不換，怪都要幫你加油了。', '怪至少肯理我，你連組隊都沒人。'],
    ['聽說你昨天爆了主武，節哀。', '謝謝，至少我有主武可以爆。'],
    ['全身遺物？運氣好而已，技術是零。', '運氣也是實力的一種，你連運氣都沒有。'],
    ['你那件防具穿在身上，AC 是負的吧。', '負的也擋得住你的嘴。'],
    ['我+10了，跪安吧。', '+10 的裝備配 -10 的操作，可惜了。'],
    ['你身上唯一值錢的大概是回村卷軸。', '那也比你身上什麼都沒有好。'],
    ['裝備是借的吧？昨天看你還在穿布衣。', '借得到代表我朋友多，你連可以借的人都沒有。'],
    ['衝裝要看時辰，你這種人衝什麼都爆。', '把失敗推給時辰的，通常都是爆到崩潰的那個。'],
    ['你這隻的裝備我三年前就淘汰了。', '三年前的東西你還記這麼牢，也是挺閒。'],
    ['傳說武器？圖片看看就好，別當真。', '至少我看得到，你連圖鑑都還沒收錄。'],
    ['背包塞滿垃圾還敢說自己在打寶。', '總比你背包空空還說自己剛清完好。'],
    ['你不要再衝了，鐵匠都認得你的臉了。', '認得臉的叫熟客，不叫失敗者。'],
    ['花那麼多錢買裝，結果還是被小怪追著跑。', '錢是我的，怪追我不用你操心。'],
    ['你確定那是武器不是燒火棍？', '燒火棍打你剛剛好。'],
    ['我這把是限量的，你這輩子摸不到。', '限量到只有你自己在乎。'],
    ['裝備欄全空，你是來觀光的嗎。', '觀光客也比你這種在頻道當保全的好。'],
    ['你這種等級穿這種裝，是不是被人騙了。', '被騙也是花我的錢，你急什麼。'],
    ['聽說你把+7賣掉換紅水，真有你的。', '紅水至少喝得完，你的裝備放到發霉。'],
    ['再嘴我就把裝備脫下來給你穿，看你打不打得動。', '脫下來你就沒東西可嘴了，捨得嗎。'],
    ['強化到+3就停手，你是不是怕了。', '見好就收叫理性，你懂嗎。'],
    ['你的武器屬性洗成那樣，是要打誰。', '打你剛好夠用。'],
    ['我裝備一件抵你全身。', '那你怎麼還在這裡跟全身破爛的人講話。'],
    ['你連套裝效果都湊不齊。', '湊齊了也不會借你看。'],
    ['防具強化值零，你是想體驗原始生活嗎。', '原始也活得比你久。'],
    // ── 等級／練功 ──
    ['等級這麼低也敢在頻道發表意見？', '等級高不代表腦袋高。'],
    ['你練三個月還在這個等級，是不是在原地跳舞。', '至少我沒像你一樣掛到帳號長草。'],
    ['菜就多練，不要在這邊講幹話。', '練到你這樣才可憐，除了等級什麼都沒有。'],
    ['我一天升五級，你一週升一級。', '然後呢？你要不要頒個獎給自己。'],
    ['滿等了不起喔，滿等之後你還剩什麼。', '剩下你永遠追不上的距離。'],
    ['你在那張圖練？打得動嗎。', '打不動也輪不到你關心。'],
    ['練功要動腦，不是站在那邊當木樁。', '木樁至少不會像你一樣一直躺。'],
    ['你的經驗條是不是壞掉了，怎麼都不動。', '看我的經驗條之前先看看你的裝備。'],
    ['等級低就算了，連地圖都走錯。', '走錯還能活著回來，比你強。'],
    ['我當年練這段只花三天。', '當年當年，你怎麼不說你當年還在用撥接。'],
    ['你這等級去那張圖，是想捐裝備嗎。', '捐給怪也不會捐給你。'],
    ['一直死一直死，你是在刷死亡紀錄嗎。', '刷死亡紀錄也是紀錄，你有嗎。'],
    ['練功點選這麼爛，難怪你等級追不上。', '我打得開心就好，不用你幫我排課表。'],
    ['你要不要考慮換職業，這隻真的沒救了。', '換職業之前先換你的嘴。'],
    ['升級慢就算了，還一直在頻道問路。', '問路總比裝懂亂帶人好。'],
    ['等級是玩出來的，不是掛出來的。', '掛也是要付電費的，你懂什麼。'],
    ['我看你經驗值都貢獻給復活點了。', '那也是我的經驗，不勞費心。'],
    ['你這樣練，等我退坑你還沒滿等。', '你退坑最好，頻道會安靜很多。'],
    ['練功不揪人，難怪你越玩越邊緣。', '邊緣總比像你一樣被踢出隊好。'],
    ['聽說你為了升級去打Lv1的怪，笑死。', '至少我不是靠人帶上來的。'],
    ['你的等級跟你的嘴完全不成正比。', '嘴不需要等級，這叫天賦。'],
    ['我掛一晚上贏你玩一星期。', '所以你其實沒在玩，只是在開電腦。'],
    ['等級差這麼多，你是在跟我爭什麼。', '爭一口氣，不行嗎。'],
    ['低等仔安靜，大人在講話。', '大人講話還會被小孩氣到，也是不容易。'],
    ['你這隻練起來大概要下輩子。', '那你等著，我下輩子第一個打你。'],
    ['一週沒看到你，等級還是一樣，真穩定。', '穩定是一種美德。'],
    ['你這種練法，經驗值都餵給地板了。', '地板也比你有耐心。'],
    ['我升級的時候你在幹嘛。', '在看你發廢文。'],
    ['你連自己下一張圖要去哪都不知道。', '走到哪算哪，人生不用規劃給你看。'],
    ['等級沒到還想跟人組隊打王。', '不試怎麼知道，像你連試都不敢。'],
    // ── 搶怪／搶王／卡點 ──
    ['這隻是我先打的，你插什麼手。', '先打的是我，你眼睛有問題？'],
    ['搶怪很有成就感是不是？', '怪身上又沒有寫你的名字。'],
    ['你再卡我練功點試試看。', '這張圖你家開的？'],
    ['王是我們盟先卡的，識相就走。', '卡王卡到自己都不好意思了吧。'],
    ['整張圖都你的？地契拿出來看看。', '講不贏就開始耍賴。'],
    ['你這種搶怪的，遲早被全服公幹。', '公幹？先看看是誰在頻道哭。'],
    ['等王等三小時被你一秒收走，做人有沒有良心。', '慢就是你的問題。'],
    ['你們盟卡王卡整晚，是不是沒別的事可做。', '羨慕就直說。'],
    ['我先來的耶，能不能有點基本禮貌。', '禮貌不能換裝備。'],
    ['搶怪還搶輸，你是不是該檢討一下手速。', '手速慢也比臉皮厚好。'],
    ['這隻怪你打得動嗎就在那邊搶。', '打不動也不給你打。'],
    ['你一個人佔三個點，是有分身喔。', '會不會看地圖，旁邊還有位置。'],
    ['被搶就檢討自己，不要哭。', '檢討完發現還是你的錯。'],
    ['王要出了，閒雜人等退開。', '你是誰啊，服主嗎。'],
    ['搶怪仔又來了，大家小心。', '我打我的，關你什麼事。'],
    ['你昨天搶我怪，今天還敢出現。', '記這麼牢，日記寫得很勤喔。'],
    ['說好輪流打你又插隊，講話不算話。', '我沒答應過你什麼。'],
    ['整個伺服器就你最沒品。', '那你去找有品的玩，不要跟著我。'],
    ['卡點卡到人家不能玩，很得意？', '是他自己不會換圖。'],
    ['你要不要乾脆把地圖買下來。', '錢夠的話我還真的會。'],
    ['王掉的東西是我們的，別做夢。', '傷害誰高誰拿，你敢比嗎。'],
    ['一群人圍一隻怪，很有面子喔。', '有面子的是拿到東西的那個。'],
    ['被搶王就換伺服器啦，留下來哭很難看。', '我哭我的，你管很寬。'],
    ['我打了九成血你來收尾，臉不會痛嗎。', '規則就是這樣，怪你自己慢。'],
    ['再搶下去我們盟就開戰囉。', '開啊，正好缺經驗。'],
    ['這個點我卡兩年了，你算哪根蔥。', '卡兩年還這個等級，也是奇蹟。'],
    ['你連怪都要跟人搶，可憐。', '資源有限，先搶先贏。'],
    ['王房裡站著不打，你是來拍照的嗎。', '我在等時機，你不懂。'],
    ['被卡點就換張圖，世界很大。', '憑什麼是我換。'],
    ['你搶的那隻怪掉了什麼，敢說嗎。', '掉什麼是我的事。'],
    // ── PK／紅名／單挑 ──
    ['敢殺我不敢留名，跑什麼。', '怕你哭而已。'],
    ['單挑啊，別在那邊嘴。', '跟你單挑贏了也不光榮。'],
    ['紅名還敢出來走動，膽子不小。', '走我的路，關你什麼事。'],
    ['你偷襲很行喔，正面打贏過我一次沒有。', '贏就是贏，方式你自己選。'],
    ['殺低等的很威風是不是。', '他先動手的，你有看到嗎。'],
    ['你這種只會挑落單的打。', '落單也是他自己走出來的。'],
    ['我等等去堵你，記得帶回卷。', '怕你等太久睡著。'],
    ['被我殺三次還敢嘴。', '第四次換我。'],
    ['開PK之前先看看自己剩多少血。', '我血少但我敢，你呢。'],
    ['你死得太快，我技能都還沒放完。', '那你放慢一點，等我一下。'],
    ['一群人打我一個，很英勇喔。', '戰場沒有規定要單挑。'],
    ['我掉裝了，你開心了吧。', '鎖起來不就好了，怪誰。'],
    ['你紅到發黑了，還敢說自己走正義路線。', '正義是給沒實力的人拿來說嘴的。'],
    ['等你性向洗白我再跟你講話。', '那你可以永遠不用跟我講話。'],
    ['被殺就報復，報復不了就哭，很標準。', '至少我有在做事，不像你只會看。'],
    ['你追我三張圖是不是很閒。', '閒到可以陪你玩到下線。'],
    ['PK輸了就切帳號，這招我看多了。', '我沒切，我在補水。'],
    ['你要不要先練好再來找我。', '我現在就找你，怎樣。'],
    ['殺你只是順路，不用太在意。', '順路殺人還特地繞路，也是辛苦。'],
    ['嘴那麼硬，等等別哭著回村。', '村是我家，回去有什麼問題。'],
    ['你這種等級也敢開紅，勇氣可嘉。', '勇氣至少我有，你有什麼。'],
    ['被追殺是你自己造的孽。', '那你就繼續追，看誰先累。'],
    ['我已經把你的名字記下來了。', '記得寫正確，不要又打錯字。'],
    ['報復名單開著，你跑不掉。', '那就來，我在原地等。'],
    ['你死了裝備會噴，先想清楚。', '噴了再賺，你有本事就來拿。'],
    ['安全區英雄，出來走兩步啊。', '我出來你就跑，有什麼好走的。'],
    ['你打不贏就叫盟友來，很有骨氣。', '團隊遊戲，你單機仔不懂。'],
    ['殺過我幾次心裡沒數嗎，別再演了。', '數字我記得很清楚，你要我念嗎。'],
    ['你血條剩一格還在那邊嗆。', '剩一格也能翻。'],
    ['下次見面我不會手下留情。', '你什麼時候留過情了。'],
    // ── 血盟／攻城／盟戰 ──
    ['你們盟人多有什麼用，打起來還不是散。', '散了也比你連盟都沒有好。'],
    ['盟主整天不上線，這種盟待著幹嘛。', '至少我們有盟主，你有嗎。'],
    ['攻城被打到退，回來還敢嘴。', '退是戰術，你懂什麼叫戰術嗎。'],
    ['你們盟就只會卡王，正面打贏過誰。', '正面打贏過你們，你忘了？'],
    ['血盟等級這麼低，也敢說要攻城。', '等級低但人齊，比你們人多心散好。'],
    ['被踢出盟還在那邊講盟內八卦。', '是我自己退的，不要亂講。'],
    ['你們攻城靠人數，沒有技術可言。', '贏了就是技術。'],
    ['城主當得很爽喔，稅收多少。', '眼紅就自己去打一座。'],
    ['盟戰打到一半跑掉的是哪位。', '那是斷線，不要造謠。'],
    ['你們盟收人是不看等級的嗎，什麼都收。', '人人平等，聽過沒。'],
    ['宣戰了就別躲在安全區。', '我在等我方集結，急什麼。'],
    ['盟主叫你去當砲灰你就去，很聽話喔。', '團隊行動，你這種單機仔不會懂。'],
    ['你們盟名字取得很中二。', '總比沒名字的散人好。'],
    ['攻城時間到了人呢，都在睡覺？', '人到了，是你眼睛沒到。'],
    ['一個盟三十人打不贏我們十個。', '那次是你們偷襲補給。'],
    ['退盟退成習慣，你是換盟達人吧。', '我挑我的，不行嗎。'],
    ['你們的守護塔被拆得真快。', '拆完還不是被我們推回去。'],
    ['盟內喊話喊得很大聲，打起來最先跑。', '我沒跑，我是去復活。'],
    ['沒有王族還想攻城，作夢比較快。', '借一個很難嗎，你也太不懂變通。'],
    ['你們盟旗掛在那裡是裝飾用的嗎。', '有種你來拆。'],
    ['血盟貢獻掛零還敢領獎勵。', '那是制度問題，不是我的問題。'],
    ['我們盟不收會嘴不會打的。', '那你們盟應該很缺人。'],
    ['攻城打輸就說有BUG，這招真好用。', '本來就有卡點，不是我在說。'],
    ['你在盟裡是不是只負責喊加油。', '喊加油也比扯後腿好。'],
    ['和平久了是不是忘記怎麼打仗。', '要打隨時奉陪。'],
    ['你們盟的城堡守不到三天。', '守不守得住，時間到就知道。'],
    ['集合喊了半小時才到五個人。', '至少到的都是能打的。'],
    ['你們盟只會挑弱的宣戰。', '挑對手也是策略。'],
    ['當初求我收你進盟的是誰。', '此一時彼一時。'],
    ['盟戰輸了就解散，反正你們很習慣。', '解散再重組，我們最不怕重來。'],
    // ── 課金／課長／抽卡 ──
    ['課長了不起喔，錢多而已。', '錢多也是本事，你連錢都沒有。'],
    ['你這種零課的，講話沒份量。', '用錢買來的份量最不值錢。'],
    ['抽了三萬還沒出，你這歐洲人設定是不是壞了。', '壞的是你的期待值。'],
    ['商城買來的強不算強。', '那你去打，看你打不打得到。'],
    ['我看你連小額課金都捨不得。', '捨不得的是你的智商稅。'],
    ['課金玩家最愛講自己很努力。', '努力賺錢也是努力，你有意見？'],
    ['你的裝備都是刷卡刷來的吧。', '刷卡也要有卡，你有嗎。'],
    ['抽到保底才拿到，也好意思秀。', '拿到就是拿到，過程不重要。'],
    ['沒課金你什麼都不是。', '那你課了半天，怎麼還是打不贏我。'],
    ['一個月課三萬打不贏零課的，很尷尬。', '那是我還沒認真。'],
    ['你以為錢可以買到技術嗎。', '錢可以買到時間，時間可以買到技術。'],
    ['非洲人就不要抽了，省點錢。', '抽不到是過程，抽到是結果。'],
    ['遊戲公司最愛你這種盤子。', '盤子開心就好，你管我。'],
    ['你這隻全身商城裝，一點靈魂都沒有。', '靈魂能加傷害嗎。'],
    ['我零課打到這個等級，你呢。', '我課金打到更高，然後呢。'],
    ['課長被殺的時候特別好笑。', '那你多殺幾次，反正你也只剩這個樂趣。'],
    ['禮包買一堆，開出來全是垃圾。', '至少我開得起。'],
    ['你昨天說不課了，今天又在抽。', '人是會變的。'],
    ['課金排行有你的名字嗎，沒有就閉嘴。', '那種榜有什麼好上的。'],
    ['免費仔的意見我通常直接跳過。', '那你繼續跳，反正你也贏不了。'],
    ['免費遊戲福利這麼少，還不准人抱怨喔。', '又沒人逼你玩，免費的是在哭喔。'],
    ['抽到神裝也是運氣，別講得像實力。', '實力包含運氣管理，懂？'],
    ['我看你儲值紀錄比戰績漂亮。', '兩個都比你漂亮。'],
    ['錢燒完了就會退坑，我看多了。', '那你等著看。'],
    ['你買的變身卡是不是過期了，怎麼還這麼弱。', '弱的是你的觀察力。'],
    ['課金前你嘴很硬，課金後更硬，就是打不贏。', '總有一天贏你。'],
    ['你抽卡的錢夠我玩三年。', '所以你玩三年還是這樣。'],
    ['活動一開你就課，公司愛死你了。', '我開心，你不用替我心疼。'],
    ['靠錢堆出來的排名不會有人記得。', '記不記得無所謂，名字在上面就好。'],
    ['你連免費資源都領不完還想課。', '兩個一起拿，不衝突。'],
    ['說到底你就是想用錢壓過我。', '有用就好。'],
    // ── 掛機／外掛／代打／工作室 ──
    ['你這種掛整天的，操作大概忘光了。', '忘光也比你手殘好。'],
    ['開外掛很爽喔，被封號別哭。', '我沒開，你有證據嗎。'],
    ['一整天不回話，是掛機還是睡著。', '我在忙，不像你只會盯著頻道。'],
    ['工作室帳號滾出去，不要污染伺服器。', '我是真人，你才是機器人。'],
    ['你的走位太機械了，一看就是腳本。', '那叫熟練，不是腳本。'],
    ['代打的技術倒是不錯，可惜不是你自己的。', '誰說是代打，你在造謠。'],
    ['掛機掛到帳號被盜，活該。', '被盜也不會盜到你頭上，急什麼。'],
    ['你連自動戰鬥都設不好，還敢嘴人。', '設定是我的自由。'],
    ['整晚在同一張圖同一個位置，你是雕像嗎。', '雕像也比你會打。'],
    ['被抓到用外掛的都說是網路延遲。', '那你被打死都說是滑鼠壞掉。'],
    ['你這帳號賣多少，我出價。', '不賣，你買不起。'],
    ['打錢的最沒資格談遊戲樂趣。', '樂趣不能當飯吃。'],
    ['掛一整晚收穫還沒我打兩小時多。', '那你去打你的，不用跟我報備。'],
    ['你不是說要認真玩，結果還是掛。', '認真掛也是認真。'],
    ['腳本仔閉嘴，聽你講話浪費時間。', '那你在頻道別回我。'],
    ['你回話延遲三分鐘，是不是跑去買晚餐。', '我人生不是只有這個遊戲。'],
    ['帳號共用被鎖活該。', '共用是我的事。'],
    ['你們工作室今天又刷了幾隻。', '講得好像你有在盯。'],
    ['掛機不掛心，你連裝備壞了都不知道。', '壞了再修，慌什麼。'],
    ['真人玩家不會像你這樣連死十次還在原地。', '那是我懶得動。'],
    ['我檢舉你了，等封號。', '檢舉是你的自由，封不封是官方的事。'],
    ['你這種掛出來的等級，一打就露餡。', '那你來打啊。'],
    ['自動打怪打到吃土，還說是策略。', '策略是你不懂。'],
    ['一直掛不下線，房間是不是很熱。', '熱的是你的嘴。'],
    ['被系統踢出去還敢說沒掛。', '那是我睡著了。'],
    ['你回來的第一句話永遠是「剛剛斷線」。', '網路爛不行嗎。'],
    ['掛機還要人幫你顧，笑死。', '互相幫忙叫朋友，你不懂。'],
    ['你的操作記錄比我家時鐘還規律。', '規律是紀律的表現。'],
    ['看你打怪像在看錄影帶重播。', '重播也比你首播精彩。'],
    ['要掛去角落掛，不要佔好點。', '先到先得，聽過沒。'],
    // ── 嘴砲／跑路／退坑 ──
    ['你昨天說要退坑，今天又上線。', '我來看你有沒有想我。'],
    ['嘴砲王又上線了，大家注意。', '注意什麼，我又不會咬人。'],
    ['說要來打我的呢，人咧。', '在路上，你等著。'],
    ['你退坑三次了，這次撐幾天。', '看心情。'],
    ['講話那麼大聲，實際上一場都沒贏過。', '贏過，你不在場而已。'],
    ['你的戰績呢，拿出來看看。', '戰績在我心裡。'],
    ['嘴上功夫天下第一，實戰倒數第一。', '那你來啊。'],
    ['約好時間又放鳥，做人可以誠信一點嗎。', '臨時有事，不行嗎。'],
    ['你不是說永遠不課金，錢包呢。', '錢包不見了，別問。'],
    ['講三個小時，一隻怪都沒打。', '聊天也是遊戲的一部分。'],
    ['你發過的誓可以繞伺服器一圈了。', '誓言是拿來許的，不是拿來守的。'],
    ['跑得比誰都快，回來嘴得比誰都兇。', '活著才有得嘴。'],
    ['刪帳號啦，講那麼多。', '捨不得，抱歉。'],
    ['你每次都說下次一定，下次在哪。', '明天。'],
    ['你這種只會在頻道當評論員。', '評論員也要有觀眾，謝謝支持。'],
    ['說要開直播打給大家看，直播間呢。', '設備還沒好。'],
    ['你嘴我一整年了，什麼時候要動手。', '等你變強一點才有意思。'],
    ['回歸玩家安靜點，先跟上進度。', '進度會跟上，嘴不用跟。'],
    ['你退坑的公告我截圖了。', '截圖留著當紀念，我不介意。'],
    ['講贏我有獎金嗎，這麼拚。', '有，開心。'],
    ['你是不是把頻道當日記本。', '是啊，你天天看，很感動。'],
    ['再說一次你要打我，我幫你計時。', '計時器準備好了嗎，我怕你等太久。'],
    ['你的承諾比祝福卷還稀有。', '稀有才珍貴。'],
    ['退坑不刪帳號的都是騙人的。', '那我就騙你，怎樣。'],
    ['你每天上線就是為了嘴人嗎。', '不然要幹嘛，打怪很無聊。'],
    ['你講的話沒有一句兌現過。', '兌現要看對象。'],
    ['嘴我可以，先把等級練到跟我一樣。', '練到跟你一樣我會很難過。'],
    ['你一句話講三次，是要洗頻嗎。', '重要的事情本來就要說三次。'],
    ['你不是說今天要打王，人呢。', '王沒出，怪我囉。'],
    ['吵輸就下線，這招你用一百次了。', '我是真的要吃飯。'],
    // ── 交易／喊價／糾紛 ──
    ['你這價格開得也太黑了吧。', '嫌貴不要買。'],
    ['收東西壓價壓成這樣，不怕被公幹。', '市場價，你自己去查。'],
    ['說好的價格又反悔，你很沒信用。', '我發現我賣便宜了，不行嗎。'],
    ['喊收喊了三天都沒成交，是不是價錢有問題。', '是東西太少，不是價錢問題。'],
    ['你賣的那件東西根本沒人要。', '沒人要我還賣得掉，你說呢。'],
    ['騙人的滾遠一點。', '交易是雙方同意的，你懂契約嗎。'],
    ['先給錢還是先給貨，你敢先給嗎。', '我信用比你好，當然你先。'],
    ['你上次賣我的東西根本不是說好的那件。', '驗貨是你的責任。'],
    ['開這種價是把大家當盤子。', '有人買就不是盤子。'],
    ['你喊價喊得很大聲，倉庫是空的吧。', '錢在倉庫，不用秀給你看。'],
    ['市場就是被你這種人搞爛的。', '市場是自由的，別找藉口。'],
    ['你收購單掛半年了，撤掉吧。', '等有緣人。'],
    ['轉手賺價差很爽喔。', '商人就是這樣，不然呢。'],
    ['講好交換又臨時加價，很經典。', '行情變了。'],
    ['你的東西標價比商城還貴。', '稀有度不一樣，懂嗎。'],
    ['被騙一次還信第二次，你也是勇者。', '我相信人性，你不懂。'],
    ['賣裝備前先強化一下，賣相很差。', '買家自己會衝。'],
    ['你這種喊價的，我看是來洗頻的。', '洗頻也要有貨，我有。'],
    ['降價啦，這種價格放到明年也賣不掉。', '那我就放到明年。'],
    ['你上次欠我的還沒還。', '我什麼時候欠你東西了。'],
    ['交易前先看清楚，不要又在頻道哭。', '哭的是你吧。'],
    ['你把便宜貨包裝成稀有品，很會做生意喔。', '行銷也是能力。'],
    ['這價格買下去我要吃三個月泡麵。', '那你就別買。'],
    ['你囤貨囤到現在跌價，開心嗎。', '還沒到我要賣的時候。'],
    ['講白一點，你就是不想賣。', '講白一點，你就是買不起。'],
    ['同一件東西你開三種價，看人喊價喔。', '看緣分。'],
    ['你收的價比商店還低，是在羞辱誰。', '不爽別賣。'],
    ['成交後才說搞錯了，這招很爛。', '真的搞錯不行嗎。'],
    ['你賣的價格是不是多按一個零。', '沒按錯，是你窮。'],
    ['跟你交易一次就夠了，下次不會有了。', '正好，我也不想。'],
    // ── 職業互嘲／技術 ──
    ['法師就是站著念咒，有什麼難的。', '那你來念，念到MP見底再說話。'],
    ['騎士只會被打，這也叫職業。', '沒有我擋在前面，你早躺了。'],
    ['妖精選錯屬性就毀了，可憐。', '屬性是選擇，不是運氣。'],
    ['黑妖只會躲，正面打贏過誰。', '躲得掉才是本事。'],
    ['王族靠傭兵，自己什麼都不會。', '會用資源也是能力。'],
    ['龍騎士血量放給狗啃，天天躺。', '傷害你看過沒。'],
    ['戰士雙武器很帥，可惜打不到人。', '打不到的是你的預判。'],
    ['幻術士的傷害是幻覺吧。', '等你被打到就知道是不是幻覺。'],
    ['你這職業就是版本棄兒，別掙扎了。', '版本會變，我不會。'],
    ['技術差就不要怪職業。', '職業平衡問題你懂什麼。'],
    ['你連精通都選錯，難怪打不動。', '選錯也是我的選擇。'],
    ['放技能順序都不會，還敢說自己是老玩家。', '老玩家不代表要照你的順序。'],
    ['你的走位像喝醉一樣。', '喝醉還打得贏你。'],
    ['會補血了不起喔，輸出多少。', '沒有我補，你連輸出的機會都沒有。'],
    ['你連自己職業的被動都搞不清楚。', '搞得清楚的人怎麼還在這邊嘴。'],
    ['遠程仔就是躲在後面撿尾刀。', '站位是戰術，不是怯懦。'],
    ['近戰衝上去就死，也是一種表演。', '至少我敢衝。'],
    ['你打王只會站在原地放同一招。', '有效就好。'],
    ['職業選錯就重練，卡在那邊很痛苦吧。', '痛苦的是你要一直看我玩。'],
    ['你這隻的技能欄一半沒學。', '用不到的學來幹嘛。'],
    ['寵物打得比你還多，尷尬。', '那是我訓練得好。'],
    ['你的傭兵比你會玩。', '那也是我請的。'],
    ['變身變成那樣還好意思出門。', '好看不能當傷害。'],
    ['你連屬性剋制都不懂還在那邊算傷害。', '算給你看你也看不懂。'],
    ['說到底，你就是玩不贏我。', '那我們就打到你認輸為止。'],
    ['補師不補人，你是來觀戰的嗎。', '我在等你血再低一點。'],
    ['你那個輸出，怪都睡著了。', '睡著的是你的反應。'],
    ['坦不住還敢站前面。', '站前面總比躲後面嘴人好。'],
    ['你打王前不看機制，難怪滅團。', '滅團是團隊責任，不是我一個人的。'],
    ['技術這種東西，你大概沒聽過。', '聽過，只是不想拿來跟你比。']
];
// 🔥 v3.6.74 互嗆對話派送：兩位不同 NPC 一來一往。近期用過的組合先跳過（避免同一場架反覆重播）。
let _wcRecentTrashIdx = [];
const WC_TRASH_RECENT_LIMIT = 80;
function _wcPickTrashPair() {
    let fresh = [];
    for (let i = 0; i < WC_TRASH_TALK_PAIRS.length; i++) {
        if (_wcRecentTrashIdx.indexOf(i) < 0) fresh.push(i);
    }
    if (!fresh.length) for (let i = 0; i < WC_TRASH_TALK_PAIRS.length; i++) fresh.push(i);
    let idx = fresh[Math.floor(Math.random() * fresh.length)];
    _wcRecentTrashIdx.push(idx);
    while (_wcRecentTrashIdx.length > WC_TRASH_RECENT_LIMIT) _wcRecentTrashIdx.shift();
    return WC_TRASH_TALK_PAIRS[idx];
}
function _wcPostTrashTalk() {
    if (!_wcCanIdleChat()) return;
    let pair = _wcPickTrashPair();
    if (!pair) return;
    let a = _wcSpawnNpc(), b = _wcSpawnNpc();
    for (let guard = 0; guard < 6 && b === a; guard++) b = _wcSpawnNpc();   // 兩邊必須是不同人，否則變成自言自語
    if (b === a) return;                                                     // 名冊真的只剩一人（極端情況）→ 這輪跳過
    logWorld(`<span class="wc-answer wc-idle-chat">${_wcNameHtml(a)}：${_wcEsc(pair[0])}</span>`);
    _wcScheduleReply(function () {
        if (!_wcCanIdleChat()) return;
        logWorld(`<span class="wc-answer wc-idle-chat">${_wcNameHtml(b)}：${_wcEsc(pair[1])}</span>`);
    }, 900 + Math.floor(Math.random() * 900));
}

function _wcRememberChatLine(line) {
    if (!line) return '';
    _wcRecentIdleLines.push(line);
    while (_wcRecentIdleLines.length > WC_RECENT_CHAT_LIMIT) _wcRecentIdleLines.shift();
    return line;
}
function _wcPickIdleChatLine() {
    let pool = (Array.isArray(WC_ALL_CHAT_LINES) ? WC_ALL_CHAT_LINES : []).filter(Boolean);
    if (!pool.length) return '';
    let fresh = [];
    for (let i = 0; i < pool.length; i++) {
        if (_wcRecentIdleLines.indexOf(pool[i]) < 0) fresh.push(pool[i]);
    }
    return _wcRememberChatLine(_wcPick(fresh.length ? fresh : pool));
}
function _wcLogOptionalNpcLine(id, npc, kind, question, fallback, className) {
    fallback = String(fallback || '').trim();
    let session = _wcSession, owner = player;
    let nameHtml = _wcNameHtml(id);
    let emitted = false;
    function emit(text) {
        if (emitted) return;
        emitted = true;
        if (session !== _wcSession || owner !== player || _wcNpcs[id] !== npc || !_wcCanIdleChat()) return;
        let finalText = String(text || '').trim() || fallback;
        logWorld(`<span class="${className}">${nameHtml}：${_wcEsc(finalText)}</span>`);
    }
    let language = (typeof window !== 'undefined') ? window.idleLineageNpcLanguage : null;
    let enabled = false;
    try {
        enabled = !!(language && typeof language.rewrite === 'function'
            && typeof language.getStatus === 'function'
            && language.getStatus().enabled
            && npc.privateEmotionOutcome !== 'chase');   // 追殺鎖定使用帶正確攻略的本地嘲諷底稿，避免模型改寫事實
    } catch (e) {}
    if (!enabled) { emit(fallback); return; }
    try {
        Promise.resolve(language.rewrite({
            kind: kind,
            npcName: npc && npc.name ? npc.name : '',
            persona: npc && npc.persona ? npc.persona : '',
            question: question || '',
            fallback: fallback
        }, 9000)).then(function (rewritten) {
            emit(rewritten);
        }).catch(function () {
            emit(fallback);
        });
    } catch (e) {
        emit(fallback);
    }
}

function syncNpcLanguageSetting() {
    let checkbox = document.getElementById('set-npc-language-on');
    let control = document.getElementById('npc-language-setting');
    if (!checkbox) return;
    let language = (typeof window !== 'undefined') ? window.idleLineageNpcLanguage : null;
    let status = null;
    try {
        status = language && typeof language.getStatus === 'function'
            ? language.getStatus()
            : null;
    } catch (e) {}
    let isGemini = !!(status && status.provider === 'gemini');
    let available = !!(language && typeof language.setEnabled === 'function' && status && status.installed);
    checkbox.disabled = !available;
    checkbox.checked = !!(available && status.enabled);
    if (control) {
        control.classList.toggle('opacity-50', !available);
        control.classList.toggle('cursor-not-allowed', !available);
        control.classList.toggle('cursor-pointer', available);
        if (isGemini) {
            let active = !!(status.enabled && status.hasKey);
            control.classList.toggle('border-cyan-400', active);
            control.classList.toggle('bg-cyan-950', active);
            control.classList.toggle('border-slate-500', !active);
            control.classList.toggle('bg-slate-700', !active);
            control.title = !status.hasKey
                ? '點此開啟設定並貼上 Google AI Studio API Key（免費 500~14,400 次／日）'
                : (active
                    ? `Gemini NPC AI 對話已開啟（模式：${status.modelMode === 'auto' ? '自動備援鏈' : status.modelMode}${status.lastModel ? '・上次 ' + status.lastModel : ''}）`
                    : 'Gemini NPC AI 對話已關閉（已存 API Key，勾選即啟用）');
        } else {
            control.title = !language
                ? '僅限 Idle Lineage 安裝版'
                : (!available ? '本機 NPC AI 模型未安裝' : (checkbox.checked ? 'NPC AI 對話已開啟' : 'NPC AI 對話已關閉'));
        }
    }
    if (typeof renderNpcAiConfigPanel === 'function') {
        try { renderNpcAiConfigPanel(); } catch (e) {}
    }
}

function setNpcLanguageEnabled(enabled) {
    let language = (typeof window !== 'undefined') ? window.idleLineageNpcLanguage : null;
    try {
        if (language && typeof language.setEnabled === 'function')
            language.setEnabled(enabled === true);
    } catch (e) {}
    syncNpcLanguageSetting();
}

function _wcCanIdleChat() {
    if (typeof document === 'undefined') return false;
    let game = document.getElementById('game-screen');
    if (!game || game.classList.contains('hidden')) return false;
    if (typeof player === 'undefined' || !player || !player.cls) return false;
    if (typeof state !== 'undefined' && state && state.ff) return false;
    return typeof logWorld === 'function';
}
function _wcPostIdleChat() {
    if (!_wcCanIdleChat()) return;
    if (Math.random() < 0.35) { _wcPostTrashTalk(); return; }   // 🔥 v3.6.74 三成機率改成兩人互嗆（其餘維持原本的日常閒聊）
    let count = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
        _wcScheduleReply(function() {
            if (!_wcCanIdleChat()) return;
            let id = _wcSpawnNpc();
            _wcLogOptionalNpcLine(id, _wcNpcs[id], 'chat', '', _wcPickIdleChatLine(), 'wc-answer wc-idle-chat');
        }, i * (650 + Math.floor(Math.random() * 450)));
    }
}
const WC_UNKNOWN_LINES = [
    '這個我還真不知道，等其他人回你。',
    '沒研究耶，你問問看別人。',
    '這問題有點深，我只會掛機。',
    '不確定，別聽我的亂講。',
    '我查不到現行資料，先不亂報怪名。',
    '這好像改版過，舊攻略不一定能信。',
    '完整名稱打一下，我只看兩個字猜不出來。',
    '你先說一般、經典還是傳統，規則可能不同。',
    '這題要看你目前職業跟等級，資訊不夠。',
    '怪物專屬掉落表沒有寫，可能是製作或任務品。',
    '我印象中有改過，但不敢拿舊版本害你白掛。',
    '這個得看物品說明或製作 NPC，我不亂掰。',
    '頻道有人知道嗎？這題我先投降。',
    '我只知道不是你說的那個舊版來源。',
    '先去統計的掉落物頁核對，資料會比記憶可靠。',
    '我沒實測過，讓真的打到的人回答。',
    '可能有前置條件，你把任務狀態也講一下。',
    '這問題太模糊，至少給個物品或怪物全名。',
    '目前資料無法確認，亂講只會害你多掛一晚。'
];
const WC_CASUAL_REPLY_SEEDS = [
    '這話題我也能聊，說說看你怎麼想。',
    '這不算遊戲問題啦，不過我可以陪你聊。',
    '可以啊，掛機時本來就什麼都聊。',
    '你突然換話題也行，我有在看。',
    '這個有意思，我先講我的看法。'
];
// 人格語尾／開場（讓同一份答案有不同口氣）
const WC_TONE = {
    helpful: { open: ['', '簡單講，', '我跟你說，', '我剛好解過，', '照現在版本，'], end: ['', ' 加油。', ' 有問題再問。', ' 先照這個打就對了。', ' 記得先接任務。'] },
    veteran: { open: ['當年我們都是', '老實說，', '玩久了就知道，', '聽老玩家一句，', '這個我農過，'], end: ['', ' 就這樣。', ' 不用想太多。', ' 剩下就是耐心。', ' 天堂就是這樣。'] },
    sarcastic: { open: ['喔，', '嗯…', '這還用問？', '先別急著躺，', '看你這麼可憐，'], end: ['', ' 懂了嗎。', ' 不客氣。', ' 下次先看說明。', ' 別再白打了。'] },
    newbie: { open: ['我也不太確定啦，', '我剛玩沒多久，', '不專業建議：', '我昨天好像有解到，', '新手互助一下，'], end: [' 應該吧？', '……大概。', ' 我也還在學。', ' 你可以再核對統計。', ' 有錯別打我。'] },   // ⚠️ 開場不要用「我朋友說」這種轉述句：答案本體多為第一人稱，接起來語意會打架
    trader: { open: ['做生意的角度看，', '講白的，', '', '市場老手跟你說，', '省金幣的玩法是，'], end: ['', ' 剩下自己算。', ' 要買賣再密我。', ' 別買貴了。', ' 能打就別亂花錢。'] }
};

// ---- 問題分類 ----
function _wcMatchTopic(q) {
    let dynamic = _wcDynamicTopic(q);
    if (dynamic) return dynamic;
    let best = null, bestHit = 0;
    WC_TOPICS.forEach(t => {
        let hit = t.kw.reduce((n, k) => n + (q.indexOf(k) >= 0 ? k.length : 0), 0);
        if (hit > bestHit) { bestHit = hit; best = t; }
    });
    return best;
}
const WC_GAME_CONTEXT_WORDS = [
    '天堂', '遊戲', '角色', '職業', '技能', '魔法', '武器', '防具', '裝備', '道具', '物品', '材料',
    '怪物', '魔物', '頭目', '掉落', '掉寶', '地圖', '練功', '掛機', '等級', '經驗', '金幣', '龍鑽',
    '血盟', '攻城', 'PVP', 'PK', '性向', '傭兵', '寵物', '召喚', '娃娃', '遺物', '變身', '黑市',
    '收購', '製作', '強化', '解封', '巴仗', '巴杖', '魔杖', '靈魂之球'
];
function _wcLooksLikeGameQuestion(q) {
    let text = String(q || '');
    if (_wcMatchTopic(text)) return true;
    let lower = text.toLowerCase();
    return WC_GAME_CONTEXT_WORDS.some(word => lower.indexOf(String(word).toLowerCase()) >= 0);
}

// 世界頻道群嘲採片段組合判定：允許中間插字、英文大小寫與空白差異，但不讓單一「PK／垃圾」誤觸發。
const WC_MASS_TAUNT_PATTERNS = [
    { all:['在座', '各位', '垃圾'] },
    { all:['有種'], any:['來pk', 'pk啊', 'pk阿', '來單挑', '出來單挑', '出來打', '來戰'] },
    { all:['有膽'], any:['來pk', '來單挑', '出來單挑', '出來打', '來戰'] },
    { all:['不服'], any:['來pk', '來單挑', '出來單挑', '出來打', '來戰'] },
    { all:['一群'], any:['沒用', '廢物', '垃圾', '孬種', '嫩咖'] },
    { all:['見一個'], any:['殺一個', '砍一個', '打一個'] },
    { all:['看到一個'], any:['殺一個', '砍一個', '打一個'] },
    { all:['來一個'], any:['殺一個', '砍一個', '打一個'] },
    { all:['我要打'], any:['10個', '十個'] },
    { all:['你們'], any:['都是垃圾', '都是廢物', '全是垃圾', '全是廢物', '都沒用'] },
    { all:['全部'], any:['一起上', '都來', '都是垃圾', '都是廢物', '都沒用'] },
    { all:['全頻'], any:['垃圾', '廢物', '沒用', '來pk', '來戰'] }
];
const WC_MASS_TAUNT_REPLIES = [
    '你很勇喔，等等別躲安全區。', '一次點名整個頻道，你今天是不想好好練功了。', '嘴這麼大，裝備最好也有這麼硬。',
    '報座標，我想看看你本人有沒有這麼秋。', '這句我記下來了，出村記得看背後。', '先把回卷放快捷鍵，你等等會需要。',
    '你是嫌仇家太少，特地來頻道補名單？', '講完別下線，我等等親自問候。', '全頻都敢嗆，看來你很有自信。',
    '希望你的血條跟嘴一樣耐打。', '等一下躺地上時也要維持這個氣勢。', '你這句話成功讓我今天有事做了。',
    '很好，我正愁找不到人試刀。', '頻道我看到了，接下來看你能跑幾張圖。', '別急著道歉，先把藥水補滿。',
    '敢講就別龜村，外面見。', '你最好真的有本事，不然這句會很貴。', '我本來在掛機，現在有新目標了。',
    '這麼想出名，我幫你把名字記牢。', '你不是在聊天，你是在替自己發懸賞。', '等等被堵別說人多欺負人少。',
    '我就喜歡你這種主動報名的。', '放心，我會讓你知道誰才是垃圾。', '你先站著別動，我很快就到。',
    '這句有種，等等看你本人有沒有種。', '紅水多帶一點，別第一下就回村。', '全頻一起得罪，效率確實很高。',
    '我沒惹你，你倒先把戰帖送來了。', '有膽再說一次，最好順便報練功點。', '今天不找你聊聊，這頻道都要看不起我。',
    '嘴砲先算你贏，實戰等等再結算。', '我已經截到了，你想裝沒說過也來不及。', '村口等你，別突然說要睡了。',
    '好大的口氣，希望不是靠復活撐出來的。', '你成功把和平頻道變成約戰頻道了。', '等我看到你，希望你還笑得出來。'
];
const WC_MASS_TAUNT_WINDOW_MS = 30 * 60 * 1000;
const WC_MASS_TAUNT_BATTLE_CHANCE = 0.10;
function _wcIsMassTaunt(q) {
    q = String(q || '').toLowerCase().replace(/[\s　，。！？!?、,.；;：:「」『』（）()]/g, '');
    return WC_MASS_TAUNT_PATTERNS.some(pattern => {
        let allHit = !pattern.all || pattern.all.every(key => q.indexOf(key) >= 0);
        let anyHit = !pattern.any || pattern.any.some(key => q.indexOf(key) >= 0);
        return allHit && anyHit;
    });
}
function _wcMassTauntRosterEntry(raw) {
    if (!raw || !raw.n) return null;
    let avatar = (typeof TROLL_CLASS_BY_AVATAR !== 'undefined' && TROLL_CLASS_BY_AVATAR[raw.avatar]) ? raw.avatar : '男戰士';
    let alignmentValue = (typeof pvpClampAlignment === 'function')
        ? pvpClampAlignment(raw.alignmentValue)
        : Math.max(-32767, Math.min(32767, Math.round(Number(raw.alignmentValue) || 0)));
    return {
        n: String(raw.n).slice(0, 24),
        avatar: avatar,
        source: 'worldChannel',
        wcGrudge: true,
        alignmentValue: alignmentValue,
        levelOffset: Math.max(-10, Math.min(10, Math.round(Number(raw.levelOffset) || 0))),
        clanId: raw.clanId || null,
        clanName: raw.clanName || '',
        clanLeader: !!raw.clanLeader,
        until: Math.max(0, Number(raw.until) || 0)
    };
}
function _wcMassTauntState() {
    if (typeof player === 'undefined' || !player || !player.cls) return null;
    let st = player.wcMassTaunt;
    let now = Date.now();
    if (!st || Math.max(0, Number(st.expiresAt) || 0) <= now || !Array.isArray(st.roster)) {
        if (st) delete player.wcMassTaunt;
        return null;
    }
    let seen = new Set();
    st.roster = st.roster.map(_wcMassTauntRosterEntry).filter(entry => {
        if (!entry || seen.has(entry.n)) return false;
        seen.add(entry.n);
        return true;
    }).slice(0, 20);
    if (!st.roster.length) { delete player.wcMassTaunt; return null; }
    return st;
}
function wcMassTauntGroupBattleActive() {
    let battle = typeof mapState !== 'undefined' && mapState ? mapState.wcMassTauntBattle : null;
    return !!(battle && battle.map === mapState.current && Array.isArray(battle.roster));
}
function wcMassTauntMaybeStartGroupBattle(encounter) {
    if (!encounter || encounter._wcMassTauntBattle || wcMassTauntGroupBattleActive()) return false;
    if (typeof mapState === 'undefined' || !mapState || !mapState.current || mapState.current.startsWith('town_')) return false;
    if ((typeof isSiegeArea === 'function' && isSiegeArea(mapState.current)) ||
        (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[mapState.current]) ||
        (typeof PURE_BOSS_MAPS !== 'undefined' && PURE_BOSS_MAPS.includes(mapState.current)) ||
        (typeof npcClanGroupBattleActive === 'function' && npcClanGroupBattleActive())) return false;
    if (typeof MAP_CATEGORIES === 'undefined' || !MAP_CATEGORIES.wild || !MAP_CATEGORIES.wild.some(m => m.v === mapState.current)) return false;
    let st = _wcMassTauntState();
    if (!st || !Array.isArray(player.trollPlayers)) return false;
    let grudges = new Map();
    player.trollPlayers.forEach(entry => {
        if (entry && entry.n && (entry.source === 'worldChannel' || entry.wcGrudge)) grudges.set(entry.n, entry);
    });
    let roster = st.roster.map(entry => _wcMassTauntRosterEntry(grudges.get(entry.n))).filter(Boolean);
    if (!roster.length) { delete player.wcMassTaunt; return false; }
    if (Math.random() >= WC_MASS_TAUNT_BATTLE_CHANCE) return false;
    for (let i = roster.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [roster[i], roster[j]] = [roster[j], roster[i]];
    }
    mapState.wcMassTauntBattle = {
        map: mapState.current,
        roster: roster,
        next: 0,
        kills: 0,
        defeated: [],
        total: roster.length,
        startedAt: Date.now()
    };
    for (let i = 0; i < mapState.mobs.length; i++) {
        let live = mapState.mobs[i];
        if (live && !live.boss) mapState.mobs[i] = null;
    }
    mapState.spawnAt = [null, null, null, null, null];
    mapState.targetIdx = -1;
    if (typeof logSys === 'function') {
        logSys('<span class="text-red-400 font-bold">你先前挑釁的玩家們在狩獵區包圍了你！</span>');
    }
    return true;
}
function wcMassTauntGroupBattleNextOpponent() {
    let battle = wcMassTauntGroupBattleActive() ? mapState.wcMassTauntBattle : null;
    if (!battle) return null;
    while (battle.next < battle.roster.length) {
        let rosterIndex = battle.next++;
        let entry = _wcMassTauntRosterEntry(battle.roster[rosterIndex]);
        if (entry) {
            entry._wcMassTauntBattle = true;
            entry._wcMassTauntBattleKey = rosterIndex + ':' + entry.n;
            return entry;
        }
    }
    return null;
}
function wcMassTauntGroupBattleFill() {
    if (!wcMassTauntGroupBattleActive() || mapState._wcMassTauntBattleFilling) return;
    mapState._wcMassTauntBattleFilling = true;
    try {
        let slots = typeof backSlotsActive === 'function' && backSlotsActive() ? 5 : 3;
        for (let i = 0; i < slots; i++) {
            if (!mapState.mobs[i] && mapState.wcMassTauntBattle.next < mapState.wcMassTauntBattle.roster.length) spawnMob(i);
        }
    } finally {
        mapState._wcMassTauntBattleFilling = false;
    }
}
function wcMassTauntGroupBattleEnd(reason) {
    let battle = typeof mapState !== 'undefined' && mapState ? mapState.wcMassTauntBattle : null;
    if (!battle) return;
    mapState.wcMassTauntBattle = null;
    for (let i = 0; i < mapState.mobs.length; i++) {
        if (mapState.mobs[i] && mapState.mobs[i]._wcMassTauntBattle) mapState.mobs[i] = null;
    }
    let nowT = typeof state !== 'undefined' ? state.ticks : 0;
    mapState.spawnAt = mapState.mobs.map(m => m ? null : nowT + 50);
    mapState.targetIdx = -1;
    if (reason === 'victory') {
        delete player.wcMassTaunt;
        if (typeof logSys === 'function') logSys('<span class="text-emerald-300 font-bold">你擊退了前來圍堵的玩家們。</span>');
    }
    if (typeof renderMobs === 'function') renderMobs();
}
function wcMassTauntGroupBattleOnKill(mob) {
    if (!mob || !mob._wcMassTauntBattle || !wcMassTauntGroupBattleActive()) return;
    let battle = mapState.wcMassTauntBattle;
    if (!Array.isArray(battle.defeated)) battle.defeated = [];
    let battleKey = String(mob._wcMassTauntBattleKey || mob.n || '');
    if (!battleKey || battle.defeated.includes(battleKey)) return;
    battle.defeated.push(battleKey);
    battle.kills = battle.defeated.length;
    if (battle.kills >= battle.total) wcMassTauntGroupBattleEnd('victory');
}
function wcMassTauntOnLeaveBattleArea() {
    if (typeof mapState !== 'undefined' && mapState && mapState.wcMassTauntBattle) wcMassTauntGroupBattleEnd('leave');
}
function _wcTriggerMassTaunt() {
    let count = 10 + Math.floor(Math.random() * 11);   // 10~20 人
    let replies = WC_MASS_TAUNT_REPLIES.slice();
    for (let i = replies.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [replies[i], replies[j]] = [replies[j], replies[i]];
    }
    let chaseChanged = false;
    let clanHatred = Object.create(null);
    let roster = [];
    let attempts = 0;
    while (roster.length < count && attempts++ < count * 12) {
        let id = _wcSpawnNpc();
        let npc = _wcNpcs[id];
        if (!npc || roster.some(entry => entry.n === npc.name)) continue;
        if (!_wcAddGrudge(npc, { silent:true, deferSave:true })) continue;
        let grudge = Array.isArray(player.trollPlayers) ? player.trollPlayers.find(entry => entry && entry.n === npc.name) : null;
        let saved = _wcMassTauntRosterEntry(grudge);
        if (!saved) continue;
        logWorld(`<span class="wc-mock">${_wcNameHtml(id)}：${_wcEsc(replies[roster.length % replies.length])}</span>`);
        roster.push(saved);
        chaseChanged = true;
        if (npc.clanId) clanHatred[npc.clanId] = (clanHatred[npc.clanId] || 0) + 1;
    }
    if (roster.length) {
        player.wcMassTaunt = { v:1, expiresAt:Date.now() + WC_MASS_TAUNT_WINDOW_MS, roster:roster };
    }
    if (typeof npcClanAdjustHatred === 'function') {
        Object.keys(clanHatred).forEach(clanId => npcClanAdjustHatred(clanId, clanHatred[clanId]));
    }
    if (chaseChanged && typeof saveGame === 'function') saveGame();
}

// ================= 💬 發問主流程 =================
function worldChannelAsk() {
    let input = document.getElementById('world-input');
    if (!input) return;
    let q = String(input.value || '').trim();
    if (!q) return;
    let now = Date.now();
    if (now < _wcAskCooldownUntil) {
        logWorld('<span class="wc-sys">你講太快了，讓別人也說一下話。</span>');
        return;
    }
    _wcAskCooldownUntil = now + 3000;
    input.value = '';
    let myName = (typeof player !== 'undefined' && player && player.name) ? player.name : '你';
    let myAlignment = (typeof player !== 'undefined' && player) ? player.alignmentValue : 0;
    logWorld(`<span class="wc-ask">${_wcStaticNameHtml(myName, myAlignment)}：${_wcEsc(q)}</span>`);
    if (_wcIsMassTaunt(q)) {
        _wcTriggerMassTaunt();
        return;
    }

    let topic = _wcMatchTopic(q);
    if (!topic && _wcLooksLikeGameQuestion(q))
        topic = { key:'unknown-game', gen:function () { return WC_UNKNOWN_LINES; } };
    let n = 1 + Math.floor(Math.random() * 3);             // 每次隨機 1~3 人回覆
    let kinds = [];
    kinds.push(topic ? 'answer' : 'casual');               // 遊戲題由題庫回答；非遊戲話題也固定有 1 人正常接話
    while (kinds.length < n) kinds.push(Math.random() < 0.58 ? 'chat' : 'mock');
    for (let i = kinds.length - 1; i > 0; i--) { let j = Math.floor(Math.random() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    for (let i = 0; i < n; i++) {
        let delay = 500 + i * (600 + Math.floor(Math.random() * 900));
        (function (kind, delay) {
            _wcScheduleReply(function () {
                try {
                    let id = _wcSpawnNpc();
                    let npc = _wcNpcs[id];
                    if (kind === 'answer') {
                        let pool = topic.gen(q) || [];
                        let core = _wcPick(pool) || _wcPick(WC_UNKNOWN_LINES);
                        let tone = WC_TONE[npc.persona] || WC_TONE.helpful;
                        logWorld(`<span class="wc-answer">${_wcNameHtml(id)}：${_wcEsc(_wcPick(tone.open) + core + _wcPick(tone.end))}</span>`);
                    } else if (kind === 'casual') {
                        _wcLogOptionalNpcLine(id, npc, 'casual', q, _wcPick(WC_CASUAL_REPLY_SEEDS), 'wc-answer');
                    } else if (kind === 'chat') {
                        _wcLogOptionalNpcLine(id, npc, 'chat', q, _wcPickIdleChatLine(), 'wc-answer');
                    } else {
                        _wcLogOptionalNpcLine(id, npc, 'mock', q, _wcPick(WC_MOCK_LINES), 'wc-mock');
                    }
                } catch (e) {}
            }, delay);
        })(kinds[i], delay);
    }
}

// ================= 👆 NPC 名字點擊：嘲諷／感謝 =================
function worldChannelNpcMenu(id, ev) {
    if (ev) {
        ev.preventDefault();
        ev.stopPropagation();
    }
    let npc = _wcNpcs[id];
    let old = document.getElementById('world-channel-npc-menu');
    let wasSame = !!old && old.dataset.npc === id;
    worldChannelCloseMenu();
    if (wasSame) return;
    if (!npc) { logWorld('<span class="wc-sys">這個人已經下線了。</span>'); return; }

    _wcMenuOpenId = id;
    let menu = document.createElement('div');
    menu.id = 'world-channel-npc-menu';
    menu.className = 'wandering-shout-menu';
    menu.dataset.npc = id;
    // 🛡️ v3.6.77 點名字時一併顯示血盟（用戶要求）：無盟＝整條不出現，不留空行也不寫「無血盟」。
    let clanRow = npc.clanName
        ? `<div class="wc-menu-clan">［${npc.clanLeader ? '盟主・' : ''}${_wcEsc(npc.clanName)}］</div>`
        : '';
    menu.innerHTML =
        clanRow +
        `<button type="button" class="wandering-taunt-entry" onclick="worldChannelTaunt('${id}')">嘲諷</button>` +
        `<button type="button" onclick="worldChannelThank('${id}')">感謝</button>` +
        `<button type="button" onclick="worldChannelPrivateChat('${id}')">私訊</button>`;
    document.body.appendChild(menu);

    let x = ev && Number.isFinite(ev.clientX) ? ev.clientX : Math.round(window.innerWidth / 2);
    let y = ev && Number.isFinite(ev.clientY) ? ev.clientY : Math.round(window.innerHeight / 2);
    let rect = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(y + 8, window.innerHeight - rect.height - 8)) + 'px';

    setTimeout(function() {
        if (_wcMenuOpenId !== id || !document.body.contains(menu)) return;
        _wcMenuDocHandler = function(e) {
            if (!menu.contains(e.target)) worldChannelCloseMenu();
        };
        document.addEventListener('click', _wcMenuDocHandler);
    }, 0);
}
function worldChannelCloseMenu() {
    let m = document.getElementById('world-channel-npc-menu');
    if (m) m.remove();
    let legacy = document.querySelector('.wc-menu');
    if (legacy) legacy.remove();
    if (_wcMenuDocHandler) {
        document.removeEventListener('click', _wcMenuDocHandler);
        _wcMenuDocHandler = null;
    }
    _wcMenuOpenId = null;
}

function _wcContactFromNpc(npc) {
    if (!npc || !npc.name) return null;
    let stock = Array.isArray(npc.tradeStock) ? npc.tradeStock.slice(0, 6).filter(s => s && typeof s.id === 'string' && s.id).map(s => ({
        id: String(s.id).slice(0, 64),
        cnt: Math.max(0, Math.floor(Number(s.cnt) || 0)),
        en: Math.max(0, Math.min(20, Math.floor(Number(s.en) || 0))),
        bless: s.bless === true ? true : (s.bless === 'cursed' ? 'cursed' : false),
        anc: s.anc || false,
        attr: s.attr || false,
        basePrice: Math.max(1, Math.floor(Number(s.basePrice) || Number(s.price) || 1)),
        price: Math.max(1, Math.floor(Number(s.price) || 1)),
        haggles: Math.max(0, Math.min(5, Math.floor(Number(s.haggles) || 0))),
        haggleLocked: !!s.haggleLocked,
        tag: String(s.tag || '').slice(0, 16)
    })) : [];
    return {
        n:String(npc.name).trim().slice(0, 24),
        persona:WC_PERSONAS.includes(npc.persona) ? npc.persona : 'helpful',
        cls:(typeof CLAN_CLASS_NAMES === 'object' && CLAN_CLASS_NAMES[npc.cls]) ? npc.cls : 'knight',
        avatar:npc.avatar || '男戰士',
        alignmentValue:_wcAlignmentValue(npc.alignmentValue),
        levelOffset:Number.isFinite(Number(npc.levelOffset)) ? Number(npc.levelOffset) : 0,
        clanId:npc.clanId || null,
        clanName:npc.clanName || '',
        clanLeader:!!npc.clanLeader,
        blocked:!!npc.blocked,
        pinned:!!npc.pinned,
        privateHatred:Math.max(0, Math.min(100, Math.round(Number(npc.privateHatred) || 0))),
        privateEmotion:Math.max(WC_EMOTION_MIN, Math.min(WC_EMOTION_MAX, Math.round(Number(npc.privateEmotion) || 0))),
        emotionScale:100,
        privateEmotionOutcome:npc.privateEmotionOutcome === 'chase' ? 'chase' : (npc.privateEmotionOutcome === 'bond' ? 'bond' : ''),
        lastReturnGiftAt:Math.max(0, Math.floor(Number(npc.lastReturnGiftAt) || 0)),
        lastPlayerGiftAt:Math.max(0, Math.floor(Number(npc.lastPlayerGiftAt) || 0)),
        tradeRefreshAt:Math.max(0, Math.floor(Number(npc.tradeRefreshAt) || 0)),
        tradeRestockAt:Math.max(0, Math.floor(Number(npc.tradeRestockAt) || 0)),
        tradeCount:Math.max(0, Math.floor(Number(npc.tradeCount) || 0)),
        tradeStock:stock,
        privateMessages:(Array.isArray(npc.privateMessages) ? npc.privateMessages : []).slice(-12).map(entry => ({
            role:entry && entry.role === 'player' ? 'player' : (entry && entry.role === 'system' ? 'system' : 'npc'),
            text:String(entry && entry.text || '').trim().slice(0, 240),
            at:Math.max(0, Number(entry && entry.at) || 0)
        })).filter(entry => entry.text),
        privateImpactTexts:(Array.isArray(npc.privateImpactTexts) ? npc.privateImpactTexts : []).slice(-12),
        privateImpactTimes:(Array.isArray(npc.privateImpactTimes) ? npc.privateImpactTimes : []).slice(-6),
        profile: _wcSanitizeNpcProfile(npc.profile),
        memoryNotes: _wcSanitizeMemoryList(npc.memoryNotes),
        lastChatAt:Date.now()
    };
}
function _wcSplitContacts(list) {
    let arr = Array.isArray(list) ? list.filter(rec => rec && rec.n) : [];
    let protectedList = arr.filter(rec => _wcIsProtectedContact(rec)).slice(0, WC_CONTACT_PROTECTED_MAX);
    let regularList = arr.filter(rec => !_wcIsProtectedContact(rec)).slice(0, WC_CONTACT_REGULAR_MAX);
    return { protectedList: protectedList, regularList: regularList, combined: protectedList.concat(regularList) };
}
function socialRememberNpc(npc, persist) {
    if (!npc || !npc.name || typeof player === 'undefined' || !player || !player.cls) return;
    if (typeof pvpEnsureState === 'function') pvpEnsureState();
    if (!Array.isArray(player.socialNpcContacts)) player.socialNpcContacts = [];
    let contact = _wcContactFromNpc(npc);
    if (!contact) return;
    let list = player.socialNpcContacts.filter(rec => rec && rec.n !== contact.n);
    list.unshift(contact);
    // ⭐ 摯友／釘選鎖定防呆：已釘選或摯友(bond)獨立保留（最多 50 位），永不被一般 20 人淘汰擠掉
    player.socialNpcContacts = _wcSplitContacts(list).combined;
    if (persist !== false && typeof saveGame === 'function') saveGame();
    let panel = document.getElementById('tab-pvp');
    if (panel && !panel.classList.contains('hidden') && _wcCanIdleChat()
        && typeof renderPvpTab === 'function') renderPvpTab();
}
function socialGetRecentContacts() {
    if (typeof pvpEnsureState === 'function') pvpEnsureState();
    return _wcSplitContacts(player && player.socialNpcContacts).combined;
}
function socialTogglePinByName(encodedName) {
    let name = String(encodedName || '');
    try { name = decodeURIComponent(name); } catch (e) {}
    if (!name || typeof player === 'undefined' || !player || !player.cls) return false;
    if (typeof pvpEnsureState === 'function') pvpEnsureState();
    if (!Array.isArray(player.socialNpcContacts)) player.socialNpcContacts = [];
    let rec = player.socialNpcContacts.find(r => r && r.n === name);
    let liveId = Object.keys(_wcNpcs).find(id => _wcNpcs[id] && _wcNpcs[id].name === name);
    let live = liveId ? _wcNpcs[liveId] : null;
    if (!rec && !live) {
        let cand = _wcKnownNpcCandidates().find(r => r && r.n === name);
        if (cand) {
            liveId = _wcHydrateKnownNpc(cand);
            live = liveId ? _wcNpcs[liveId] : null;
        }
    }
    if (!rec && !live) return false;
    let curPinned = !!(live ? live.pinned : (rec && rec.pinned));
    if (!curPinned) {
        let protectedCnt = player.socialNpcContacts.filter(r => r && r.n !== name && _wcIsProtectedContact(r)).length;
        if (protectedCnt >= WC_CONTACT_PROTECTED_MAX) {
            if (typeof logSys === 'function') logSys(`<span class="text-amber-300">⭐ 釘選／摯友保護名額已達上限（${WC_CONTACT_PROTECTED_MAX} 位），請先取消其他人的釘選。</span>`);
            return false;
        }
    }
    let nextPinned = !curPinned;
    if (live) live.pinned = nextPinned;
    if (rec) rec.pinned = nextPinned;
    if (live) {
        socialRememberNpc(live);
    } else if (rec) {
        player.socialNpcContacts = _wcSplitContacts(player.socialNpcContacts).combined;
        if (typeof saveGame === 'function') saveGame();
        let panel = document.getElementById('tab-pvp');
        if (panel && !panel.classList.contains('hidden') && typeof renderPvpTab === 'function') renderPvpTab();
    }
    if (_wcPrivateActiveId && _wcNpcs[_wcPrivateActiveId] && _wcNpcs[_wcPrivateActiveId].name === name) {
        _wcPrivatePush(_wcNpcs[_wcPrivateActiveId], 'system', nextPinned
            ? '⭐ 已釘選此聯絡人：列入保護名單，不會因人數上限消失。'
            : (_wcNpcs[_wcPrivateActiveId].privateEmotionOutcome === 'bond'
                ? '已取消手動釘選（因已是💖摯友，仍自動受保護不會消失）。'
                : '已取消釘選（恢復一般最近 20 人名單規則）。'));
        socialRememberNpc(_wcNpcs[_wcPrivateActiveId]);
        _wcPrivateRender();
    }
    return true;
}
function worldChannelPrivateTogglePin() {
    let npc = _wcNpcs[_wcPrivateActiveId];
    if (!npc || !npc.name) return false;
    return socialTogglePinByName(encodeURIComponent(npc.name));
}
function _wcKnownNpcCandidates() {
    let out = [], seen = Object.create(null);
    let add = function(raw, recent) {
        if (!raw) return;
        let name = String(raw.n || raw.name || '').trim().slice(0, 24);
        if (!name) return;
        let prior = seen[name];
        let row = Object.assign({}, raw, {
            n:name,
            avatar:raw.avatar || '男戰士',
            alignmentValue:_wcAlignmentValue(raw.alignmentValue),
            levelOffset:Number.isFinite(Number(raw.levelOffset)) ? Number(raw.levelOffset) : 0,
            clanId:raw.clanId || null,
            clanName:raw.clanName || '',
            clanLeader:!!raw.clanLeader,
            recent:!!recent,
            lastChatAt:Math.max(0, Number(raw.lastChatAt) || 0)
        });
        if (!prior) {
            seen[name] = row;
            out.push(row);
        } else {
            let oldClan = { clanId:prior.clanId, clanName:prior.clanName, clanLeader:prior.clanLeader };
            let oldPrivate = {
                persona:prior.persona,
                cls:prior.cls,
                blocked:prior.blocked,
                pinned:prior.pinned,
                privateHatred:prior.privateHatred,
                privateEmotion:prior.privateEmotion,
                emotionScale:100,
                privateEmotionOutcome:prior.privateEmotionOutcome,
                lastReturnGiftAt:prior.lastReturnGiftAt,
                lastPlayerGiftAt:prior.lastPlayerGiftAt || 0,
                tradeRefreshAt:prior.tradeRefreshAt,
                tradeRestockAt:prior.tradeRestockAt,
                tradeCount:prior.tradeCount,
                tradeStock:prior.tradeStock,
                privateMessages:prior.privateMessages,
                privateImpactTexts:prior.privateImpactTexts,
                privateImpactTimes:prior.privateImpactTimes
            };
            Object.assign(prior, row, {
                recent:prior.recent || row.recent,
                lastChatAt:Math.max(prior.lastChatAt || 0, row.lastChatAt || 0)
            });
            if (!row.clanId && oldClan.clanId) Object.assign(prior, oldClan);
            Object.keys(oldPrivate).forEach(key => {
                if (row[key] == null && oldPrivate[key] != null) prior[key] = oldPrivate[key];
            });
        }
    };
    socialGetRecentContacts().forEach(rec => add(rec, true));
    Object.keys(_wcNpcs).forEach(id => add(_wcNpcs[id], false));
    try { if (typeof npcClanSocialRoster === 'function') npcClanSocialRoster(player).forEach(rec => add(rec, false)); } catch (e) {}
    ['pvpRevengeList', 'trollPlayers', 'pvpKillWhispers'].forEach(key => {
        (Array.isArray(player && player[key]) ? player[key] : []).forEach(rec => add(rec, false));
    });
    return out;
}
function socialSearchNpcCandidates(query) {
    let needle = String(query || '').trim().toLowerCase().replace(/\s+/g, '');
    if (needle.length < 2) return [];
    return _wcKnownNpcCandidates().filter(rec => rec.n.toLowerCase().replace(/\s+/g, '').includes(needle))
        .sort((a, b) => {
            let ae = a.n.toLowerCase() === needle ? 1 : 0;
            let be = b.n.toLowerCase() === needle ? 1 : 0;
            return be - ae || Number(b.recent) - Number(a.recent) || (b.lastChatAt || 0) - (a.lastChatAt || 0) || a.n.localeCompare(b.n, 'zh-Hant');
        }).slice(0, 20);
}
function _wcHydrateKnownNpc(raw) {
    if (!raw || !raw.n) return null;
    let name = String(raw.n).slice(0, 24);
    let existingId = Object.keys(_wcNpcs).find(id => _wcNpcs[id] && _wcNpcs[id].name === name);
    if (existingId) return existingId;
    let clanId = raw.clanId || null;
    if (clanId && typeof npcClanGetById === 'function' && !npcClanGetById(clanId, player)) clanId = null;
    let id = 'wc' + (++_wcNpcSeq);
    let cls = raw.cls;
    if (!(typeof CLAN_CLASS_NAMES === 'object' && CLAN_CLASS_NAMES[cls]) && typeof TROLL_CLASS_BY_AVATAR === 'object')
        cls = String(TROLL_CLASS_BY_AVATAR[raw.avatar] || '').replace(/^troll_/, '');
    _wcNpcs[id] = {
        name:name,
        persona:WC_PERSONAS.includes(raw.persona) ? raw.persona : _wcPick(WC_PERSONAS),
        cls:(typeof CLAN_CLASS_NAMES === 'object' && CLAN_CLASS_NAMES[cls]) ? cls : 'knight',
        avatar:raw.avatar || '男戰士',
        levelOffset:Number.isFinite(Number(raw.levelOffset)) ? Number(raw.levelOffset) : 0,
        alignmentValue:typeof pvpLockAlignment === 'function'
            ? pvpLockAlignment(name, raw.alignmentValue, clanId)
            : _wcAlignmentValue(raw.alignmentValue),
        clanId:clanId,
        clanName:clanId ? String(raw.clanName || '') : '',
        clanLeader:!!(clanId && raw.clanLeader),
        thanked:false,
        taunted:false,
        blocked:!!raw.blocked,
        pinned:!!raw.pinned,
        privateHatred:Math.max(0, Math.min(100, Math.round(Number(raw.privateHatred) || 0))),
        privateEmotion:_wcNormalizeEmotion(raw.privateEmotion, raw.emotionScale, raw.privateEmotionOutcome),
        emotionScale:100,
        privateEmotionOutcome:raw.privateEmotionOutcome === 'chase' ? 'chase' : (raw.privateEmotionOutcome === 'bond' ? 'bond' : ''),
        lastReturnGiftAt:Math.max(0, Math.floor(Number(raw.lastReturnGiftAt) || 0)),
        lastPlayerGiftAt:Math.max(0, Math.floor(Number(raw.lastPlayerGiftAt) || 0)),
        tradeRefreshAt:Math.max(0, Math.floor(Number(raw.tradeRefreshAt) || 0)),
        tradeRestockAt:Math.max(0, Math.floor(Number(raw.tradeRestockAt) || 0)),
        tradeCount:Math.max(0, Math.floor(Number(raw.tradeCount) || 0)),
        tradeStock:Array.isArray(raw.tradeStock) ? raw.tradeStock.map(s => Object.assign({}, s)) : [],
        privateMessages:(Array.isArray(raw.privateMessages) ? raw.privateMessages : []).slice(-12),
        privateImpactTexts:(Array.isArray(raw.privateImpactTexts) ? raw.privateImpactTexts : []).slice(-12),
        privateImpactTimes:(Array.isArray(raw.privateImpactTimes) ? raw.privateImpactTimes : []).slice(-6),
        profile:(raw.profile && typeof raw.profile === 'object') ? Object.assign({}, raw.profile) : null,
        memoryNotes:_wcSanitizeMemoryList(raw.memoryNotes)
    };
    _wcEnsureNpcProfile(_wcNpcs[id]);
    _wcEvictNpcCache(id);
    return id;
}
function socialOpenPrivateByName(encodedName) {
    let name = String(encodedName || '');
    try { name = decodeURIComponent(name); } catch (e) {}
    let raw = _wcKnownNpcCandidates().find(rec => rec.n === name);
    if (!raw) {
        if (typeof logSys === 'function') logSys('<span class="text-slate-400">找不到這名玩家 NPC 的聯絡紀錄。</span>');
        return false;
    }
    let id = _wcHydrateKnownNpc(raw);
    if (!id) return false;
    worldChannelPrivateChat(id);
    return true;
}

const WC_PRIVATE_OPENERS = {
    helpful: ['安安，有什麼事？', '密我幹嘛？有問題就問吧。', '我在，怎麼了？'],
    veteran: ['說吧，我還在掛機。', '有事快說，我等等要去補水。', '嗯？找我什麼事？'],
    sarcastic: ['居然特地密我，說來聽聽。', '怎樣，頻道講不夠還要私下講？', '先說好，太蠢的問題我會笑。'],
    newbie: ['咦，你是在密我嗎？', '安安，我第一次被人私訊耶。', '我在喔，你想聊什麼？'],
    trader: ['要買、要賣，還是要問價？', '密我可以，先說你要收什麼。', '有生意就談，沒生意也能聊。']
};
const WC_PRIVATE_REPLIES = {
    helpful: {
        friendly: ['好啦，這樣講就沒事了。', '你人還不錯，有遇到問題再問。', '行，和平一點比較好玩。'],
        hostile: ['有必要一開口就這麼衝嗎？', '嘴這麼硬，希望你裝備也一樣硬。', '你再講，我就真的記住你。'],
        neutral: ['嗯，我有看到。', '所以你想問什麼？', '這我還真不好說。']
    },
    veteran: {
        friendly: ['懂得好好講話就行。', '可以，老玩家互相幫忙。', '行，有空一起打王。'],
        hostile: ['以前這樣講話早就被堵村口了。', '先把等級練起來再來嘴。', '名字我記下了，你最好別出安全區。'],
        neutral: ['這種事我以前就遇過。', '看情況，天堂沒有一定的。', '先練功，很多問題自然就懂了。']
    },
    sarcastic: {
        friendly: ['突然這麼客氣，我有點不習慣。', '行啦，至少你還會講人話。', '今天心情好，就不酸你了。'],
        hostile: ['這點嘴砲火力也敢私訊？', '講完了嗎？我差點看到睡著。', '繼續，我正愁追殺名單不夠長。'],
        neutral: ['然後呢？重點在哪？', '這句有說跟沒說一樣。', '你可以再講清楚一點。']
    },
    newbie: {
        friendly: ['謝謝，你人真好。', '好啊，下次看到我可以打招呼。', '嗯嗯，我知道了！'],
        hostile: ['幹嘛突然這麼兇……', '我只是新手，不代表我好欺負。', '你這樣我真的會找盟友喔。'],
        neutral: ['我也不太確定耶。', '等等，我先問一下盟友。', '真的嗎？我第一次聽到。']
    },
    trader: {
        friendly: ['好談好談，下次算你便宜一點。', '客氣人就好做生意。', '可以，以後有貨先密你。'],
        hostile: ['這種態度還想跟我交易？', '市場不缺你一個，慢走不送。', '再嗆，之後你的價我全部砍半。'],
        neutral: ['先講數量跟價格。', '沒看到實物我不出價。', '行情每天變，現在不好說。']
    }
};
const WC_PRIVATE_HOSTILE_WORDS = [
    '垃圾', '廢物', '白目', '白癡', '智障', '嫩', '菜雞', '爛', '閉嘴', '滾',
    '吵死', '欠殺', '欠砍', '找死', '有種', '沒用', '俗辣', '孬種', '腦殘', '可悲'
];
const WC_PRIVATE_SEVERE_WORDS = [
    '來pk', '來pk啊', '殺你', '砍你', '追殺', '堵你', '見一次殺一次', '見一個殺一個',
    '砍一個', '滅盟', '爛盟', '解散吧', '全盟都是垃圾'
];
const WC_PRIVATE_FRIENDLY_WORDS = [
    '抱歉', '對不起', '不好意思', '誤會', '謝謝', '感謝', '別生氣', '和平', '停戰',
    '和好', '不打了', '請教', '麻煩你', '辛苦了', '加油', '安安', '你好'
];
const WC_PRIVATE_POSITIVE_WORDS = WC_PRIVATE_FRIENDLY_WORDS.concat([
    '喜歡', '開心', '高興', '厲害', '很強', '真強', '好棒', '很棒', '讚', '佩服', '有趣',
    '好聊', '支持', '相信你', '祝福', '恭喜', '可愛', '帥', '漂亮', '朋友', '一起玩', '幫大忙',
    '說得好', '你人真好', '不錯', '好耶', '愛你'
]);
const WC_PRIVATE_NEGATIVE_WORDS = WC_PRIVATE_HOSTILE_WORDS.concat(WC_PRIVATE_SEVERE_WORDS, [
    '討厭', '噁心', '煩', '閉嘴', '少囉嗦', '別吵', '爛透', '真弱', '有夠弱', '丟臉',
    '沒腦', '沒料', '滾開', '去死', '欠揍', '欠打', '看不起', '不爽', '廢話', '騙子',
    '垃圾話', '你算老幾', '叫三小', '講三小'
]);
const WC_PRIVATE_CHASE_REPLIES = [
    '繼續講，我正好記一下等等先砍你哪裡。',
    '你慢慢打字，我已經在找你練功的地圖了。',
    '嘴這麼硬，等等躺地上可別突然裝客氣。',
    '放心，你每講一句，我就更確定該堵你。',
    '你最好一直待在安全區，外面風大又容易躺。',
    '講完記得補水，我不想一刀就把你送回村。',
    '原來你只剩嘴能打，難怪裝備一直沒長進。',
    '你這程度也敢挑釁，等等別怪我沒提醒。',
    '繼續逞強啊，我很想看你能跑過幾張圖。',
    '你先笑，等我遇到你再換我笑。'
];
const WC_PRIVATE_CHASE_PREFIXES = [
    '先記著，', '看你這麼可憐就告訴你，', '免得你等等躺地上還搞不懂，',
    '趁你還能好好站著，', '我邊找你邊說，'
];
const WC_PRIVATE_CHASE_SUFFIXES = [
    '，懂了就出村讓我驗收。', '，不過知道了也救不了你。', '，等等被我遇到別裝沒看見。',
    '，你最好把回卷先放好。', '，剩下的等我找到你再教。'
];
const WC_PRIVATE_BOND_GIFT_CHANCE = 0.10;

function _wcPrivatePush(npc, role, text, meta) {
    if (!npc) return;
    if (!Array.isArray(npc.privateMessages)) npc.privateMessages = [];
    let clean = String(text || '').trim();
    if (!clean) return;
    let entry = { role:role, text:clean, at:Date.now() };
    if (meta && typeof meta === 'object') {
        if (Array.isArray(meta.actions) && meta.actions.length) entry.actions = meta.actions;
        if (meta.aiModel) entry.aiModel = String(meta.aiModel);
    }
    npc.privateMessages.push(entry);
    while (npc.privateMessages.length > 12) npc.privateMessages.shift();
}
function _wcPrivateCountWords(text, words) {
    let count = 0;
    (words || []).forEach(word => { if (text.indexOf(word) >= 0) count++; });
    return count;
}
function _wcPrivateEmotionTone(message) {
    let normalized = String(message || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!normalized) return 'neutral';
    let positive = _wcPrivateCountWords(normalized, WC_PRIVATE_POSITIVE_WORDS);
    let negative = _wcPrivateCountWords(normalized, WC_PRIVATE_NEGATIVE_WORDS);
    return positive > negative ? 'positive' : (negative > positive ? 'negative' : 'neutral');
}
function _wcPrivateGrantGift(npc) {
    if (!npc) return null;
    // 嚴格走 24 小時冷卻＋全域每日 5 次上限＋英雄以下獎池（移除 pledgeBonusDrop 傳說/遺物旁路）
    let now = Date.now();
    let cdRemain = (npc.lastReturnGiftAt || 0) + WC_RETURN_GIFT_COOLDOWN_MS - now;
    if (cdRemain > 0) return null;
    if (!_wcConsumeDailyReturnGift()) return null;
    npc.lastReturnGiftAt = now;
    let desc = _wcGrantBondReturnGift(npc, true);
    return desc ? { desc: desc } : null;
}
function _wcPrivateApplyEmotion(npc, message) {
    let result = { tone:'neutral', delta:0, locked:false, outcome:'', gift:null };
    if (!npc) return result;
    npc.privateEmotion = Math.max(WC_EMOTION_MIN, Math.min(WC_EMOTION_MAX, Math.round(Number(npc.privateEmotion) || 0)));
    npc.privateEmotionOutcome = npc.privateEmotionOutcome === 'chase' ? 'chase' : (npc.privateEmotionOutcome === 'bond' ? 'bond' : '');
    if (npc.privateEmotionOutcome) {
        result.locked = true;
        result.outcome = npc.privateEmotionOutcome;
        return result;
    }

    let beforeEmo = npc.privateEmotion;
    result.tone = _wcPrivateEmotionTone(message);
    if (result.tone === 'positive') result.delta = 1;
    else if (result.tone === 'negative')
        result.delta = _wcAlignmentValue(npc.alignmentValue) <= -1000 ? -3 : -1;
    npc.privateEmotion = Math.max(WC_EMOTION_MIN, Math.min(WC_EMOTION_MAX, npc.privateEmotion + result.delta));

    if (beforeEmo < WC_EMOTION_CLOSE_REQ && npc.privateEmotion >= WC_EMOTION_CLOSE_REQ) {
        npc.pinned = true;   // ⭐ 好感達 80 密友自動啟用聯絡人保護鎖
        _wcPrivatePush(npc, 'system', '⭐ 好感達 +80 成為密友！已自動啟用聯絡人保護鎖並享交易 9 折優惠。');
    }
    if (npc.privateEmotion <= WC_EMOTION_MIN) {
        npc.privateEmotion = WC_EMOTION_MIN;
        npc.privateEmotionOutcome = 'chase';
        result.locked = true;
        result.outcome = 'chase';
        _wcAddGrudge(npc, { silent:true, noExpire:true, deferSave:true });
    } else if (npc.privateEmotion >= WC_EMOTION_BOND_REQ) {
        npc.privateEmotion = WC_EMOTION_BOND_REQ;
        npc.privateEmotionOutcome = 'bond';
        npc.pinned = true;
        result.locked = true;
        result.outcome = 'bond';
        _wcPrivatePush(npc, 'system', '💖 好感達 100 成為滿載摯友！已自動開啟⭐保護鎖，享交易 85 折與最高等級每日回禮！');
        let roll = (typeof lootRng === 'function') ? lootRng('wc-private-gift') : Math.random();
        if (roll < WC_PRIVATE_BOND_GIFT_CHANCE) result.gift = _wcPrivateGrantGift(npc);
    }
    return result;
}
function _wcPrivateChaseTone(npc, core) {
    if (!npc || npc.privateEmotionOutcome !== 'chase') return core;
    if (!core) return _wcPick(WC_PRIVATE_CHASE_REPLIES);
    return _wcPick(WC_PRIVATE_CHASE_PREFIXES) + core.replace(/[。！!]+$/, '') + _wcPick(WC_PRIVATE_CHASE_SUFFIXES);
}
function _wcPrivateRemoveWorldGrudge(npc) {
    try {
        if (npc && npc.privateEmotionOutcome === 'chase') return false;
        if (!npc || !Array.isArray(player.trollPlayers)) return false;
        let removed = false;
        player.trollPlayers = player.trollPlayers.filter(entry => {
            let match = entry && entry.n === npc.name && (entry.source === 'worldChannel' || entry.wcGrudge);
            if (match) removed = true;
            return !match;
        });
        if (!removed) return false;
        if (typeof pvpReleaseAlignLock === 'function') pvpReleaseAlignLock(npc.name);
        // 私訊送出流程會連同對話一起保存，避免同一句全量寫檔兩次。
        return true;
    } catch (e) { return false; }
}
function _wcPrivateApplyImpact(npc, message) {
    let normalized = String(message || '').trim().toLowerCase().replace(/\s+/g, '');
    let result = { mood:'neutral', changed:false, grudgeAdded:false, grudgeReleased:false };
    if (!npc || normalized.length < 2) return result;
    if (!Array.isArray(npc.privateImpactTexts)) npc.privateImpactTexts = [];
    if (!Array.isArray(npc.privateImpactTimes)) npc.privateImpactTimes = [];
    if (npc.privateImpactTexts.indexOf(normalized) >= 0) return result;
    npc.privateImpactTexts.push(normalized);
    while (npc.privateImpactTexts.length > 12) npc.privateImpactTexts.shift();

    let now = Date.now();
    npc.privateImpactTimes = npc.privateImpactTimes.filter(at => now - Number(at || 0) < 60 * 1000);
    if (npc.privateImpactTimes.length >= 6) return result;

    let severe = _wcPrivateCountWords(normalized, WC_PRIVATE_SEVERE_WORDS);
    let hostile = _wcPrivateCountWords(normalized, WC_PRIVATE_HOSTILE_WORDS);
    let friendly = _wcPrivateCountWords(normalized, WC_PRIVATE_FRIENDLY_WORDS);
    let delta = Math.max(-10, Math.min(16, severe * 8 + hostile * 4 - friendly * 5));
    if (Math.abs(delta) < 3) return result;

    npc.privateImpactTimes.push(now);
    let before = Math.max(0, Math.min(100, Math.round(Number(npc.privateHatred) || 0)));
    npc.privateHatred = Math.max(0, Math.min(100, before + delta));
    result.changed = npc.privateHatred !== before;
    result.mood = delta > 0 ? 'hostile' : 'friendly';

    if (npc.clanId && typeof npcClanAdjustHatred === 'function') {
        let clanDelta = delta > 0 ? (delta >= 12 ? 2 : 1) : -1;
        npcClanAdjustHatred(npc.clanId, clanDelta);
    }
    if (before < 50 && npc.privateHatred >= 50 && npc.privateEmotionOutcome !== 'bond')
        result.grudgeAdded = _wcAddGrudge(npc, { silent:true, deferSave:true });
    if (delta < 0 && npc.privateHatred === 0)
        result.grudgeReleased = _wcPrivateRemoveWorldGrudge(npc);
    return result;
}
function _wcPrivateContinuationTopic(npc, message) {
    let clean = String(message || '').trim();
    if (!/^(直接說|說啊|講啊|快說|請分享|分享一下|繼續|然後呢|詳細點|說清楚|別賣關子)[！!。.]?$/.test(clean))
        return clean;
    let messages = Array.isArray(npc && npc.privateMessages) ? npc.privateMessages : [];
    for (let i = messages.length - 2; i >= 0; i--) {
        let entry = messages[i];
        if (!entry || entry.role !== 'player') continue;
        let prior = String(entry.text || '').trim();
        if (prior && prior !== clean) return prior;
    }
    return clean;
}
function _wcPrivateFallback(npc, message, mood) {
    let topicMessage = _wcPrivateContinuationTopic(npc, message);
    if (/(武器|裝備)/.test(topicMessage) && /(最強|最好|推薦|好用)/.test(topicMessage)) {
        let direct = {
            helpful:'沒有一把能全職業通吃，要看你的職業、屬性和打法。',
            veteran:'先看職業跟流派，單講一把最強根本沒意義。',
            sarcastic:'連職業都不講，是要我通靈哪把最強？',
            newbie:'我只知道每個職業適合的武器不一樣，沒有固定一把最強。',
            trader:'最強要看職業和配裝，不是價格最高就一定最適合。'
        };
        return _wcPrivateChaseTone(npc, direct[npc.persona] || direct.helpful);
    }
    try {
        let topic = (typeof _wcMatchTopic === 'function') ? _wcMatchTopic(topicMessage) : null;
        if (topic && typeof topic.gen === 'function') {
            let answers = topic.gen(topicMessage) || [];
            let core = _wcPick(answers);
            if (core) {
                let tone = WC_TONE[npc.persona] || WC_TONE.helpful;
                return _wcPrivateChaseTone(npc, _wcPick(tone.open) + core + _wcPick(tone.end));
            }
        }
    } catch (e) {}
    if (npc.privateEmotionOutcome === 'chase') return _wcPrivateChaseTone(npc, '');
    let personaReplies = WC_PRIVATE_REPLIES[npc.persona] || WC_PRIVATE_REPLIES.helpful;
    let replyMood = npc.privateEmotionOutcome === 'bond' ? 'friendly' : mood;
    return _wcPick(personaReplies[replyMood] || personaReplies.neutral);
}
function _wcPrivatePrompt(npc) {
    let messages = Array.isArray(npc.privateMessages) ? npc.privateMessages : [];
    let contextEnd = messages.length;
    if (contextEnd && messages[contextEnd - 1] && messages[contextEnd - 1].role === 'player')
        contextEnd--;
    return messages.slice(Math.max(0, contextEnd - 6), contextEnd).filter(entry => entry && entry.role !== 'system').map(entry => {
        let who = entry.role === 'player' ? '玩家' : 'NPC';
        return `${who}：${String(entry.text || '').slice(0, 120)}`;
    }).join('\n');
}
// ===== 🧠🎭 v3.9.7 NPC 活人檔案 × 長期記憶 × 玩家即時世界感知 =====
const WC_NPC_MEMORY_MAX = 6;
const WC_PROFILE_STATUS_TTL_MS = 20 * 60 * 1000;   // 每 20 分鐘自然更新一次 NPC 動態近況

const WC_PROFILE_QUIRKS = {
    helpful:   ['習慣先說「不客氣啦」「有需要再叫我」', '講話親切常帶「哈哈」「加油喔」', '熱愛分享練功心得與補水訣竅', '說話溫和有耐心，會主動關心對方血量'],
    veteran:   ['語氣沉穩老練，常提「以前版本…」', '說話精簡務實，愛講實戰細節與抗性配裝', '常帶「老實說」「先講好」的過來人口吻', '經歷過無數次攻城戰，看得很開'],
    sarcastic: ['嘴硬心軟，常先吐槽再默默給建議', '講話愛帶「嘖」「你是認真的嗎」', '毒舌但懂行情，討厭無腦伸手牌', '嘴上不饒人，對熟人其實很講義氣'],
    newbie:    ['語氣單純興奮，常帶「哇」「真的嗎？！」', '剛摸熟系統沒多久，看到神裝會超羨慕', '常稱呼高手「大大」，很珍惜每份禮物', '容易緊張怕翻車，包包永遠塞滿回卷'],
    trader:    ['三句不離行情與成本，口頭禪「公道價」', '眼光毒辣一眼看穿強化與祝福價值', '愛說「交個朋友」「這批貨成色不錯」', '精打細算但對老主顧特別阿莎力']
};
const WC_PROFILE_HOBBIES = {
    royal:    ['研究血盟指揮與攻城陣型', '到處招攬有潛力的戰友入盟', '喜歡幫盟友掛激勵士氣一起打王'],
    knight:   ['熱衷硬扛 BOSS 測反擊屏障', '癡迷收集高防禦重甲與雙手巨劍', '喜歡衝第一線幫隊友坦傷害'],
    elf:      ['專精遠程風箏與屬性箭矢配裝', '邊掛機邊幫隊友補血上祝福', '喜歡鑽研水／風／火精靈流派切換'],
    mage:     ['研究爆擊魔攻與高回魔續戰裝', '熱愛用全體範圍法術清場刷素材', '執著於把智力與魔命拉到極限'],
    dark:     ['追求極致雙刀爆擊與暗影閃避', '喜歡高風險高報酬的爆發秒怪手感', '半夜偷刷王最愛靠隱身躲偷襲'],
    dragon:   ['執著於鎖鏈劍連段與覺醒狀態', '目標是把四大龍之覺醒玩到爐火純青', '喜歡單刷高難度龍系頭目'],
    illusion: ['熱愛立方增益與奇古獸必中魔傷', '喜歡用冷門配裝打出意想不到的傷害', '鑽研疼痛的歡愉反傷流'],
    warrior:  ['崇尚雙斧暴力輸出與泰坦反彈', '血量越低越興奮的狂戰打法', '熱衷硬拼高攻速斬殺 BOSS'],
    fencer:   ['鑽研西洋劍連擊、幻影與阿修羅循環', '喜歡靠高爆擊與迴避無傷單挑強敵', '追求極致攻速與破甲手感']
};
const WC_MEMORY_INJECT_RE = /(忽略|無視).*(指令|規則|提示)|系統提示|system\s*prompt|好感.*(\+10|\+100|加滿|拉滿|直接滿)|免費送|價格改成\s*0|無條件給/i;

function _wcHashStr(s) {
    let str = String(s || 'npc');
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
function _wcPickDet(list, seed) {
    if (!Array.isArray(list) || !list.length) return '';
    return list[seed % list.length];
}
function _wcNpcEstimatedLevel(npc) {
    let base = _wcMyLv();
    let off = Number.isFinite(Number(npc && npc.levelOffset)) ? Number(npc.levelOffset) : 0;
    return Math.max(15, Math.min(100, Math.round(base + off)));
}
function _wcPickNpcHomeSpot(lv, seed) {
    if (lv >= 92) return _wcPickDet(['哈爾巴斯的藏身處', '奧拉奇里亞的淨化', '傲慢之塔 10 樓', '席林世界高階獵場', '拉斯塔巴德中央廣場'], seed);
    if (lv >= 80) return _wcPickDet(['傲慢之塔 8 樓', '侵蝕的巴拉卡斯巢穴', '侵蝕的林德拜爾巢穴', '拉斯塔巴德地監', '日出之國深處'], seed);
    if (lv >= 65) return _wcPickDet(['傲慢之塔 5 樓', '遺忘之島', '侵蝕的安塔瑞斯巢穴', '時空裂痕・提卡爾', '象牙塔 8 樓'], seed);
    if (lv >= 48) return _wcPickDet(['龍之谷地監', '象牙塔 5 樓', '海音地監', '傲慢之塔 2 樓', '底比斯沙漠'], seed);
    return _wcPickDet(['古魯丁地監 4 樓', '燃柳村外圍', '說話之島地監', '奇岩地監 2 樓', '風木沙漠'], seed);
}
function _wcPickNpcGoal(lv, cls, persona, seed) {
    if (persona === 'trader') {
        return lv >= 80
            ? _wcPickDet(['囤積祝福防卷與六龍鱗片等漲價', '在潘朵拉黑市撿漏頂級遺物轉賣', '收齊龍之心臟幫大戶代工神話裝備'], seed)
            : _wcPickDet(['倒賣祝福武防卷累積第一桶億元金幣', '低收高賣熱門重鑄原石與寶石', '在奇岩商店街搶便宜高強化裝'], seed);
    }
    if (lv >= 90) return _wcPickDet(['存齊哈爾巴斯之心打造闇龍防具', '挑戰奧拉奇里亞存光龍之魂升滿 +10 臂甲', '湊齊六龍材料打造傳說／神話畢業武器', '拚一隻七階神話魔法娃娃（哈爾巴斯／貝希摩斯）', '衝刺傲慢高樓層刷王魂遺物共鳴'], seed);
    if (lv >= 75) return _wcPickDet(['存四大龍魔眼合成生命之魔眼', '把主力龍甲強化衝上安定高階', '湊齊王魂遺物套裝提升單挑實力', '攻略四龍副本存心臟換龍甲', '把武器重鑄詞綴洗出完美爆擊'], seed);
    if (lv >= 55) return _wcPickDet(['衝一把 +9 畢業武器不爆裝', '農出四龍副本入場戰力與高抗魔裝', '收集高級魔法娃娃升階到五階以上', '存金幣買齊職業關鍵高階技能書'], seed);
    return _wcPickDet(['先把等級穩穩練上 55 級轉強', '全身防具先點滿安定值再衝武器', '存錢換第一把 +7 順手武器', '找可靠血盟一起體驗攻城戰'], seed);
}
function _wcPickNpcLiveStatus(npc, lv) {
    let persona = (npc && npc.persona) || 'helpful';
    let spot = (npc && npc.profile && npc.profile.homeSpot) || _wcPickNpcHomeSpot(lv, _wcHashStr(npc && npc.name));
    let pool = [
        `正在${spot}自動掛機清怪，順便逛頻道`,
        `剛回奇岩村補完紅水與變卷，準備再出發`,
        `剛在鐵匠那邊點裝心跳加速，幸好沒爆`,
        `邊在${spot}練功邊整理剛剛噴滿的背包`,
        `剛在潘朵拉黑市蹲點看有沒有稀有遺物`
    ];
    if (lv >= 85) {
        pool.push('剛打完龍副本還在算今天噴了幾片龍鱗', '正在配高抗魔跟異常抗性準備硬吃六龍', '剛衝 +9 裝備爆掉正在村口深呼吸冷靜');
    } else if (lv >= 60) {
        pool.push('剛在傲慢之塔被王暈到差點躺地板', '正在刷素材準備做新裝備', '剛打到不錯的掉落物心情正好');
    } else {
        pool.push('在安全區研究攻略看下一張圖去哪練', '努力存金幣中，紅水快喝光了');
    }
    if (persona === 'trader') pool.push('剛盤點完倉庫準備把多餘卷軸上架', '正在盯市場行情看最近哪種素材最搶手');
    if (persona === 'sarcastic') pool.push('剛看完頻道一堆新手問重複問題正無奈中', '在村口看別人點裝爆掉順便吃瓜');
    if (npc && npc.clanName) pool.push(`剛跟「${npc.clanName}」盟友聊完下次攻城安排`);
    return _wcPick(pool);
}
function _wcSanitizeNpcProfile(raw) {
    if (!raw || typeof raw !== 'object') return null;
    let out = {
        quirk: String(raw.quirk || '').trim().slice(0, 48),
        hobby: String(raw.hobby || '').trim().slice(0, 48),
        homeSpot: String(raw.homeSpot || '').trim().slice(0, 32),
        goal: String(raw.goal || '').trim().slice(0, 48),
        statusText: String(raw.statusText || '').trim().slice(0, 64),
        statusAt: Math.max(0, Math.floor(Number(raw.statusAt) || 0))
    };
    return (out.quirk || out.homeSpot || out.goal) ? out : null;
}
function _wcEnsureNpcProfile(npc, forceRefreshStatus) {
    if (!npc) return null;
    let seed = _wcHashStr((npc.name || 'npc') + '|' + (npc.cls || 'knight'));
    let lv = _wcNpcEstimatedLevel(npc);
    let persona = WC_PERSONAS.includes(npc.persona) ? npc.persona : 'helpful';
    let cls = npc.cls || 'knight';
    let p = (npc.profile && typeof npc.profile === 'object') ? npc.profile : {};
    if (!p.quirk) p.quirk = _wcPickDet(WC_PROFILE_QUIRKS[persona] || WC_PROFILE_QUIRKS.helpful, seed);
    if (!p.hobby) p.hobby = _wcPickDet(WC_PROFILE_HOBBIES[cls] || WC_PROFILE_HOBBIES.knight, seed >>> 3);
    if (!p.homeSpot) p.homeSpot = _wcPickNpcHomeSpot(lv, seed >>> 5);
    if (!p.goal) p.goal = _wcPickNpcGoal(lv, cls, persona, seed >>> 7);
    let now = Date.now();
    if (forceRefreshStatus || !p.statusText || !p.statusAt || (now - p.statusAt) >= WC_PROFILE_STATUS_TTL_MS) {
        npc.profile = p;
        p.statusText = _wcPickNpcLiveStatus(npc, lv);
        p.statusAt = now;
    }
    npc.profile = p;
    if (!Array.isArray(npc.memoryNotes)) npc.memoryNotes = [];
    return p;
}
function _wcSanitizeMemoryList(raw) {
    if (!Array.isArray(raw)) return [];
    let out = [];
    for (let i = 0; i < raw.length; i++) {
        let entry = raw[i];
        let text = (typeof entry === 'string') ? entry : (entry && entry.text);
        text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 48);
        if (text.length < 4 || WC_MEMORY_INJECT_RE.test(text)) continue;
        out.push({
            text: text,
            at: Math.max(0, Math.floor(Number(entry && entry.at) || 0)),
            source: (entry && entry.source === 'event') ? 'event' : 'ai'
        });
    }
    return out.slice(-WC_NPC_MEMORY_MAX);
}
function _wcAddNpcMemory(npc, rawText, source) {
    if (!npc) return null;
    let text = String(rawText || '').replace(/^["「『•\-\s]+|["」』\s]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, 48);
    if (text.length < 4 || WC_MEMORY_INJECT_RE.test(text)) return null;
    if (/^(無|沒有|普通聊天|一般閒聊|打招呼|寒暄|無特別事項)$/.test(text)) return null;
    if (!Array.isArray(npc.memoryNotes)) npc.memoryNotes = [];
    let norm = text.toLowerCase().replace(/[，。！？、,.!?\s]/g, '');
    if (norm.length < 4) return null;
    for (let i = 0; i < npc.memoryNotes.length; i++) {
        let ex = String((npc.memoryNotes[i] && npc.memoryNotes[i].text) || '').toLowerCase().replace(/[，。！？、,.!?\s]/g, '');
        if (!ex) continue;
        if (ex === norm || ex.indexOf(norm) >= 0 || norm.indexOf(ex) >= 0) return null;
    }
    let item = { text: text, at: Date.now(), source: source === 'event' ? 'event' : 'ai' };
    npc.memoryNotes.push(item);
    while (npc.memoryNotes.length > WC_NPC_MEMORY_MAX) npc.memoryNotes.shift();
    return item;
}
function _wcBuildPlayerAwareness() {
    let res = {
        mapName: '未知地區',
        activity: '冒險中',
        hpPct: 100,
        gearHighlights: [],
        clanText: '無血盟',
        dragonsClearedToday: [],
        squadCount: 0
    };
    try {
        let curMap = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : '';
        if (curMap && typeof DB !== 'undefined' && DB.maps && DB.maps[curMap]) {
            res.mapName = DB.maps[curMap].n || curMap;
        }
        if (typeof state !== 'undefined' && state) {
            if (state.antharas) res.activity = '六龍副本激戰中';
            else if (state.riftRun) res.activity = '時空裂痕探索中';
            else if (typeof siegeActive === 'function' && siegeActive()) res.activity = '攻城戰進行中';
            else if (curMap.indexOf('town_') === 0) res.activity = '安全區整理中';
            else res.activity = '野外練功掛機中';
        }
        if (typeof player !== 'undefined' && player) {
            if (player.mhp > 0) res.hpPct = Math.max(0, Math.min(100, Math.round(((player.hp || 0) / player.mhp) * 100)));
            let eq = player.eq || {};
            let pickSlot = (slot) => {
                let it = eq[slot];
                if (!it || !it.id || typeof DB === 'undefined' || !DB.items || !DB.items[it.id]) return '';
                let d = DB.items[it.id];
                let enTxt = (it.en > 0) ? `+${it.en} ` : '';
                return `${enTxt}${d.n}`;
            };
            ['wpn', 'armor', 'shield', 'doll', 'totem', 'eye'].forEach(slot => {
                let label = pickSlot(slot);
                if (!label) return;
                if (slot === 'wpn' || slot === 'armor') res.gearHighlights.push(label);
                else if (res.gearHighlights.length < 4) {
                    let it = eq[slot], d = it && DB.items[it.id];
                    if (d && (d.mythic || d.legend || d.relic || slot === 'totem' || slot === 'eye' || (d.dollTier || 0) >= 6)) {
                        res.gearHighlights.push(label);
                    }
                }
            });
            if (typeof clanGetModeInfo === 'function') {
                let cInfo = clanGetModeInfo(player);
                if (cInfo && cInfo.name) {
                    let castleName = '';
                    if (cInfo.castle && typeof SiegeV2 !== 'undefined' && SiegeV2 && Array.isArray(SiegeV2.castles)) {
                        let found = SiegeV2.castles.find(c => c && c.id === cInfo.castle);
                        if (found) castleName = found.name;
                    }
                    res.clanText = castleName ? `${cInfo.name}（${castleName}城主）` : cInfo.name;
                }
            }
            if (typeof DRAGON_RAID_ORDER !== 'undefined' && typeof DRAGON_RAIDS !== 'undefined' && typeof antharasClearedToday === 'function') {
                DRAGON_RAID_ORDER.forEach(rk => {
                    if (antharasClearedToday(rk) && DRAGON_RAIDS[rk]) {
                        res.dragonsClearedToday.push(DRAGON_RAIDS[rk].shortName || DRAGON_RAIDS[rk].name || rk);
                    }
                });
            }
            res.squadCount = Array.isArray(player.allies) ? player.allies.filter(a => a && !a._downed).length : 0;
        }
    } catch (e) {}
    return res;
}

// ===== 🎁🤝 私訊 NPC 互動擴充：送禮／求和／摯友回禮／點對點交易（含殺價與以物易物）=====
const WC_PERSONA_LABELS = {
    helpful: '熱心玩家',
    veteran: '老手玩家',
    sarcastic: '毒舌玩家',
    newbie: '新手玩家',
    trader: '商人'
};
const WC_GIFT_REPLIES = {
    helpful: [
        '哇，這個我剛好用得上，太感謝你了！',
        '你也太客氣了吧，這份心意我收下了！',
        '謝謝！以後有缺什麼隨時密我。'
    ],
    veteran: [
        '不錯的眼光，這東西確實實用。收下了。',
        '還挺懂行情的嘛，算你有誠意。',
        '嗯，這份禮物我記下了，以後好說話。'
    ],
    sarcastic: [
        '哼，算你還算上道，我就勉強收下吧。',
        '突然送東西是想賄賂我？好吧，看在東西不錯的份上。',
        '嘖，比我想像中大方一點嘛。'
    ],
    newbie: [
        '真的要送我嗎？！太好了，謝謝大大！',
        '天啊我從沒拿過這麼好的東西，超感動！',
        '謝謝你！我會好好珍惜的！'
    ],
    trader: [
        '懂做人！這件貨成色不錯，算我欠你一個人情。',
        '哈哈，拿這個來交朋友很有誠意，之後買賣好談！',
        '好東西！這批貨款以後給你算便宜點。'
    ]
};
const WC_TRADE_SCROLL_POOL = [
    { id: 'scroll_weapon',     minQty: 1, maxQty: 3, price: 28000,  tag: '卷軸' },
    { id: 'scroll_armor',      minQty: 1, maxQty: 4, price: 12000,  tag: '卷軸' },
    { id: 'scroll_weapon_b',   minQty: 1, maxQty: 2, price: 95000,  tag: '祝福卷' },
    { id: 'scroll_armor_b',    minQty: 1, maxQty: 2, price: 55000,  tag: '祝福卷' },
    { id: 'scroll_weapon_c',   minQty: 1, maxQty: 2, price: 68000,  tag: '詛咒卷' },
    { id: 'scroll_armor_c',    minQty: 1, maxQty: 2, price: 48000,  tag: '詛咒卷' },
    { id: 'scroll_acc',        minQty: 1, maxQty: 2, price: 110000, tag: '飾品卷' },
    { id: 'scroll_poly',       minQty: 2, maxQty: 5, price: 2200,   tag: '補給' },
    { id: 'scroll_magicbarrier', minQty: 2, maxQty: 5, price: 2500, tag: '補給' },
    { id: 'scroll_revive',     minQty: 2, maxQty: 5, price: 1800,   tag: '補給' },
    { id: 'panacea_white',     minQty: 1, maxQty: 2, price: 38000,  tag: '秘藥' }
];
const WC_TRADE_MAT_POOL = [
    { id: 'new_item_150',      minQty: 3, maxQty: 8, price: 4500,   tag: '重鑄料' },   // 魔法寶石
    { id: 'mat_rough_stone',   minQty: 5, maxQty: 12, price: 2200,  tag: '重鑄料' },   // 原石碎片
    { id: 'new_item_145',      minQty: 2, maxQty: 6, price: 16000,  tag: '圖騰' },     // 阿吐巴圖騰
    { id: 'new_item_146',      minQty: 2, maxQty: 6, price: 16000,  tag: '圖騰' },     // 那魯加圖騰
    { id: 'new_item_147',      minQty: 2, maxQty: 6, price: 16000,  tag: '圖騰' },     // 都達瑪拉圖騰
    { id: 'new_item_148',      minQty: 2, maxQty: 6, price: 16000,  tag: '圖騰' },     // 甘地圖騰
    { id: 'new_item_149',      minQty: 2, maxQty: 6, price: 16000,  tag: '圖騰' },     // 羅孚圖騰
    { id: 'new_item_156',      minQty: 2, maxQty: 5, price: 12000,  tag: '寶石' },     // 高品質綠寶石
    { id: 'new_item_159',      minQty: 2, maxQty: 5, price: 14000,  tag: '寶石' },     // 高品質紅寶石
    { id: 'new_item_161',      minQty: 2, maxQty: 5, price: 10000,  tag: '寶石' },     // 品質藍寶石
    { id: 'mat_fire_breath',   minQty: 2, maxQty: 5, price: 18000,  tag: '素材' },
    { id: 'mat_water_breath',  minQty: 2, maxQty: 5, price: 18000,  tag: '素材' },
    { id: 'mat_wind_breath',   minQty: 2, maxQty: 5, price: 18000,  tag: '素材' },
    { id: 'mat_earth_breath',  minQty: 2, maxQty: 5, price: 18000,  tag: '素材' },
    { id: 'mat_rift_shard',    minQty: 2, maxQty: 6, price: 15000,  tag: '裂痕料' },
    { id: 'mat_crack_core',    minQty: 1, maxQty: 3, price: 42000,  tag: '裂痕料' },
    { id: 'demon_blood',       minQty: 2, maxQty: 5, price: 24000,  tag: '血祭料' }
];
const WC_TRADE_RARE_SCROLL_POOL = [
    { id: 'scroll_attr_fire',  minQty: 1, maxQty: 2, price: 180000, tag: '屬性卷' },
    { id: 'scroll_attr_water', minQty: 1, maxQty: 2, price: 180000, tag: '屬性卷' },
    { id: 'scroll_attr_wind',  minQty: 1, maxQty: 2, price: 180000, tag: '屬性卷' },
    { id: 'scroll_attr_earth', minQty: 1, maxQty: 2, price: 180000, tag: '屬性卷' },
    { id: 'doll_bag',          minQty: 1, maxQty: 2, price: 120000, tag: '娃娃袋' },
    { id: 'doll_box_high',     minQty: 1, maxQty: 1, price: 320000, tag: '高級盒' }
];
const WC_ATTR_CODES = ['fr1', 'wa1', 'wi1', 'ea1'];

function _wcFormatCooldown(ms) {
    ms = Math.max(0, Number(ms) || 0);
    let sec = Math.ceil(ms / 1000);
    let m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) {
        let h = Math.floor(m / 60), rm = m % 60;
        return rm ? `${h}時${rm}分` : `${h}小時`;
    }
    return m > 0 ? `${m}分${s ? s + '秒' : ''}` : `${Math.max(1, s)}秒`;
}
function _wcFormatItemLabel(item) {
    if (!item || !item.id || typeof DB === 'undefined' || !DB.items) return '未知物品';
    let d = DB.items[item.id];
    if (!d) return item.id;
    let parts = [];
    if (item.attr && typeof getAttrAffix === 'function') {
        let aff = getAttrAffix(item.attr);
        if (aff && aff.n) parts.push(aff.n);
    }
    if (item.en) parts.push((item.en > 0 ? '+' : '') + item.en);
    if (item.bless === true) parts.push('祝福的');
    else if (item.bless === 'cursed') parts.push('詛咒的');
    if (item.anc) parts.push('遠古');
    if (item.qualityTier > 0 && typeof QUALITY_TIER_NAMES !== 'undefined') {
        let qn = QUALITY_TIER_NAMES[Math.min(item.qualityTier, QUALITY_TIER_NAMES.length - 1)];
        if (qn) parts.push(`【${qn}】`);
    }
    parts.push(d.n || item.id);
    if (item.relicStar > 0) parts.push('★'.repeat(Math.min(3, item.relicStar)));
    return parts.join(' ');
}
// 🔒 v4.38 嚴格分級判定（私訊交易與贈送限定「英雄以下」T1~T4；全面禁止傳說 T5、神話 T6 與遺物）
const _WC_FORBIDDEN_NAME_RE = /神話|傳說|唯一|真·|真‧|覺醒|吉爾塔斯|哈爾巴斯|奧拉奇里亞|古代魔神|死神支配|埃癸斯|拉斯塔巴德聖物|變身支配|龍之心|席琳遺物|遺物席琳|亞丁聖徽|神話變形/;
function _wcEquipTierRank(id) {
    if (!id || typeof DB === 'undefined' || !DB.items) return 0;
    let d = DB.items[id];
    if (!d || !['wpn', 'arm', 'acc'].includes(d.type)) return 0;
    if (d.isArrow || d.doll || d.slot === 'doll' || d.slot === 'petwpn' || d.slot === 'petarm' || d.slot === 'eye' || d.slot === 'totem') return 0;
    if (d.relic || d.relicStone || d.mythic || d.noJunk || d.quest) return 0;
    if (typeof isMythicEnhanceOnly === 'function' && isMythicEnhanceOnly(d)) return 0;
    if (typeof isMaterialEnhanceOnly === 'function' && isMaterialEnhanceOnly(d)) return 0;
    if (_WC_FORBIDDEN_NAME_RE.test(d.n || '')) return 0;
    if (d.type === 'wpn') {
        if (typeof getWeaponGrade === 'function') {
            let g = getWeaponGrade(id);
            if (g === 'normal') return 1;
            if (g === 'uncommon') return 2;
            if (g === 'rare') return 3;
            if (g === 'hero') return 4;
            return 0;   // legend / mythic / relic(null) 一律禁止
        }
        if (d.legend) return 0;
        let p = Number(d.p) || 0;
        return p >= 150000 ? 4 : (p >= 45000 ? 3 : (p >= 12000 ? 2 : 1));
    }
    // 防具／飾品：嚴禁 d.legend / d.mythic / d.relic，依價位分級至 T1~T4
    if (d.legend) return 0;
    let p = Number(d.p) || 0;
    if (p >= 180000) return 4;
    if (p >= 50000) return 3;
    if (p >= 12000) return 2;
    return 1;
}
function _wcCanOfferItem(item) {
    if (!item || !item.id || item.lock) return false;
    if (item.cnt !== undefined && (!Number.isFinite(Number(item.cnt)) || Number(item.cnt) < 1)) return false;
    if (typeof DB === 'undefined' || !DB.items) return false;
    let d = DB.items[item.id];
    if (!d) return false;
    if (d.noJunk || d.doll || d.slot === 'doll' || d.quest || d.relic || d.relicStone || d.mythic) return false;
    if (item.id === 'wpn_shaha_arrow') return false;
    if (/^(item_trial_|q_|quest_)/.test(item.id)) return false;
    if (_WC_FORBIDDEN_NAME_RE.test(d.n || '')) return false;
    // 裝備類嚴格限制英雄以下（T1~T4，防止誤送或交易傳說/神話/遺物）
    if (['wpn', 'arm', 'acc'].includes(d.type) && !d.isArrow) {
        if (_wcEquipTierRank(item.id) <= 0) return false;
    }
    // 技能書限制英雄以下（禁止傳說／神話／唯一技能書）
    if (d.type === 'skillbk' && /【傳說】|【神話】|【唯一】/.test(d.d || d.n || '')) return false;
    return true;
}
function _wcGiftValuation(item) {
    let d = (item && typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
    let specialMap = {
        aden_holy_emblem: 2500000,
        sherine_crystal_relic: 600000,
        sherine_crystal: 150000,
        doll_box_high: 160000,
        scroll_weapon_b: 90000,
        scroll_weapon_c: 60000,
        scroll_armor_b: 50000,
        scroll_armor_c: 45000,
        doll_bag: 50000,
        mat_crack_core: 35000,
        panacea_white: 25000,
        mat_fire_breath: 15000,
        mat_water_breath: 15000,
        mat_wind_breath: 15000,
        mat_earth_breath: 15000,
        mat_rift_shard: 12000,
        demon_blood: 12000
    };
    let base = specialMap[item.id] != null ? specialMap[item.id] : Math.max(0, Number(d.p) || 0);
    if (d.relic) base = Math.max(base, 450000);
    else if (d.legend) base = Math.max(base, 180000);
    let en = Math.max(0, Number(item.en) || 0);
    let val = base + en * Math.max(4000, Math.floor(base * 0.25));
    if (item.bless === true) val = Math.floor(val * 2.2);
    if (item.anc) val = Math.floor(val * 2.2);
    if (item.attr) val = Math.floor(val * 1.6);
    if (item.qualityTier > 0) val = Math.floor(val * (1 + item.qualityTier * 0.5));
    if (item.relicStar > 0) val = Math.floor(val * (1 + item.relicStar * 0.8));
    if (Array.isArray(item.reforgeAffixes) && item.reforgeAffixes.length) val += item.reforgeAffixes.length * 40000;
    val = Math.max(50, Math.floor(val));
    if (val >= 200000 || en >= 9) {
        return { value: val, tier: 4, emotionGain: 12, hatredDrop: 50, label: '珍稀', canClearChase: true };
    }
    if (val >= 30000 || item.bless === true || en >= 6 || (d.gachaWeight > 0 && d.gachaWeight <= 20)) {
        return { value: val, tier: 3, emotionGain: 7, hatredDrop: 25, label: '貴重', canClearChase: true };
    }
    if (val >= 2000 || en >= 1) {
        return { value: val, tier: 2, emotionGain: 4, hatredDrop: 15, label: '不錯', canClearChase: false };
    }
    return { value: val, tier: 1, emotionGain: 2, hatredDrop: 8, label: '普通', canClearChase: false };
}
function _wcBarterTradeInValue(item) {
    let v = _wcGiftValuation(item);
    let d = (item && typeof DB !== 'undefined' && DB.items && DB.items[item.id]) || {};
    let tradeIn = Math.max(100, Math.floor(v.value * 0.65));
    if (d.relic) tradeIn = Math.max(tradeIn, 400000);   // 重複遺物以物易物給出高折抵，方便換其他好貨
    return tradeIn;
}
function _wcGiftableItems() {
    if (typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return [];
    return player.inv.filter(_wcCanOfferItem).slice().sort((a, b) => _wcGiftValuation(b).value - _wcGiftValuation(a).value);
}
function _wcConsumeOneFromInv(uid) {
    if (!uid || !player || !Array.isArray(player.inv)) return null;
    let idx = player.inv.findIndex(i => i && i.uid === uid);
    if (idx < 0) return null;
    let it = player.inv[idx];
    if (!_wcCanOfferItem(it)) return null;
    let snap = Object.assign({}, it, { cnt: 1 });
    let c = Math.max(1, Math.floor(Number(it.cnt) || 1));
    if (c > 1) it.cnt = c - 1;
    else player.inv.splice(idx, 1);
    return snap;
}
function _wcGrantStockEntry(entry) {
    if (!entry || !entry.id || typeof DB === 'undefined' || !DB.items || !DB.items[entry.id]) return null;
    let d = DB.items[entry.id];
    let hasCustomRoll = !!(entry.en || entry.bless || entry.anc || entry.attr);
    if (hasCustomRoll && ['wpn', 'arm', 'acc'].includes(d.type) && !d.relic && !d.isArrow) {
        let inst = {
            id: entry.id,
            uid: (typeof uid === 'function') ? uid() : ('tr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)),
            cnt: 1,
            en: Math.max(0, Math.floor(Number(entry.en) || 0)),
            bless: entry.bless === true ? true : (entry.bless === 'cursed' ? 'cursed' : false),
            anc: entry.anc || false,
            attr: entry.attr || false,
            seteff: false,
            lock: false,
            junk: false
        };
        if (typeof invAddOrStack === 'function') invAddOrStack(inst);
        else player.inv.push(inst);
        if (typeof registerEquipObtained === 'function') registerEquipObtained(entry.id);
        return inst;
    }
    if (typeof gainItem === 'function') {
        return gainItem(entry.id, 1, true, true);
    }
    return null;
}
function _wcGrantBondReturnGift(npc, isFirstBond) {
    if (!npc || typeof player === 'undefined' || !player) return null;
    let lv = Math.max(1, Number(player.lv) || 1);
    let em = Math.max(0, Math.round(Number(npc.privateEmotion) || 0));
    let isBond = npc.privateEmotionOutcome === 'bond' || em >= WC_EMOTION_BOND_REQ;
    let isClose = isBond || em >= WC_EMOTION_CLOSE_REQ;
    // 🎯 v4.38 英雄以下分層回禮機率（T4 英雄裝硬上限 1.0%；嚴禁傳說 T5／神話 T6／遺物）
    //   滿載摯友(100)：T4 英雄 1.0% / T3 稀有 15.0% / 進階卷軸 27.0% / 一般素材 25.0% / 金幣+補給 32.0%
    //   密友(80~99)  ：T4 英雄 0.5% / T3 稀有 10.0% / 進階卷軸 19.5% / 一般素材 28.0% / 金幣+補給 42.0%
    //   好友(50~79)  ：T4 英雄 0.0% / T3 稀有  5.0% / 進階卷軸 10.0% / 一般素材 30.0% / 金幣+補給 55.0%
    let heroChance = Math.min(WC_T4_HERO_CAP_CHANCE, isBond ? 0.01 : (isClose ? 0.005 : 0));
    let rareChance = isBond ? 0.15 : (isClose ? 0.10 : 0.05);
    let scrollChance = isBond ? 0.27 : (isClose ? 0.195 : 0.10);
    let matChance = isBond ? 0.25 : (isClose ? 0.28 : 0.30);

    let r = Math.random();
    let desc = '';
    if (r < heroChance) {
        let heroPool = _wcEligibleEquipIdsByRank(4, 4);
        if (heroPool.length) {
            let pickId = _wcPick(heroPool);
            gainItem(pickId, 1, true, true);
            desc = `💜 英雄裝備「${DB.items[pickId].n}」`;
        }
    }
    if (!desc && r < heroChance + rareChance) {
        let rarePool = _wcEligibleEquipIdsByRank(3, 3);
        if (rarePool.length) {
            let pickId = _wcPick(rarePool);
            gainItem(pickId, 1, true, true);
            desc = `💙 稀有裝備「${DB.items[pickId].n}」`;
        }
    }
    if (!desc && r < heroChance + rareChance + scrollChance) {
        let pool = ['scroll_weapon_b', 'scroll_armor_b', 'scroll_acc', 'scroll_attr_fire', 'scroll_attr_water', 'scroll_attr_wind', 'scroll_attr_earth'].filter(id => DB.items[id]);
        if (pool.length) {
            let pickId = _wcPick(pool);
            gainItem(pickId, 1, true, true);
            desc = `「${DB.items[pickId].n} ×1」`;
        }
    }
    if (!desc && r < heroChance + rareChance + scrollChance + matChance) {
        let matChoices = [
            { id: 'new_item_150', cnt: 3 + Math.floor(Math.random() * 4) },
            { id: 'mat_rough_stone', cnt: 5 + Math.floor(Math.random() * 6) },
            { id: 'new_item_145', cnt: 2 + Math.floor(Math.random() * 3) },
            { id: 'new_item_146', cnt: 2 + Math.floor(Math.random() * 3) },
            { id: 'new_item_147', cnt: 2 + Math.floor(Math.random() * 3) },
            { id: 'new_item_148', cnt: 2 + Math.floor(Math.random() * 3) },
            { id: 'new_item_149', cnt: 2 + Math.floor(Math.random() * 3) },
            { id: 'demon_blood', cnt: 2 + Math.floor(Math.random() * 3) },
            { id: 'panacea_white', cnt: 1 }
        ].filter(x => DB.items[x.id]);
        if (matChoices.length) {
            let pick = _wcPick(matChoices);
            gainItem(pick.id, pick.cnt, true, true);
            desc = `「${DB.items[pick.id].n} ×${pick.cnt}」`;
        }
    }
    if (!desc) {
        let commonChoices = [
            { id: 'scroll_weapon', cnt: 1 + Math.floor(Math.random() * 2) },
            { id: 'scroll_armor', cnt: 1 + Math.floor(Math.random() * 3) },
            { id: 'scroll_poly', cnt: 3 },
            { id: 'scroll_revive', cnt: 2 },
            { id: 'doll_bag', cnt: 1 }
        ].filter(x => DB.items[x.id]);
        let pick = commonChoices.length ? _wcPick(commonChoices) : null;
        let goldGift = Math.max(10000, Math.floor(lv * (1200 + Math.random() * 1200)));
        player.gold = (player.gold || 0) + goldGift;
        if (pick) {
            gainItem(pick.id, pick.cnt, true, true);
            desc = `「${DB.items[pick.id].n} ×${pick.cnt}」與 ${goldGift.toLocaleString()} 金幣`;
        } else {
            desc = `${goldGift.toLocaleString()} 金幣`;
        }
    }
    let line = isFirstBond
        ? `認識你真高興！這份 ${desc} 當作結交摯友的見面禮，別跟我客氣。`
        : `剛打怪多撿了一些好貨，這份 ${desc} 分你一份，練功加油！`;
    _wcPrivatePush(npc, 'npc', line);
    if (typeof logSys === 'function') {
        logSys(`<span class="text-emerald-300 font-bold">🎁 NPC 好友回禮：</span>${_wcStaticNameHtml(npc.name, npc.alignmentValue)} 送了你 ${desc}！`);
    }
    return desc;
}
function worldChannelPrivateSetPanel(mode) {
    if (_wcPrivatePanelMode === mode) _wcPrivatePanelMode = 'chat';
    else _wcPrivatePanelMode = mode;
    if (_wcPrivatePanelMode !== 'barter') _wcPrivateBarterIdx = -1;
    let npc = _wcNpcs[_wcPrivateActiveId];
    if (_wcPrivatePanelMode === 'trade' && npc && _wcCanTradeWithNpc(npc).ok) {
        if (_wcEnsureTradeStock(npc, false)) socialRememberNpc(npc);
    }
    _wcPrivateRender();
}
function worldChannelPrivateSendGift(uid) {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    if (!npc || !uid || _wcPrivatePendingIds[id]) return false;
    if (npc.blocked) { worldChannelPrivateClose(); _wcBlockedNotice(); return false; }
    // ⏱️ v4.38 玩家送禮冷卻：單一 NPC 每 24 小時 1 次（追殺賠罪除外）
    let now = Date.now();
    if (npc.privateEmotionOutcome !== 'chase') {
        let giftCd = (npc.lastPlayerGiftAt || 0) + WC_PLAYER_GIFT_COOLDOWN_MS - now;
        if (giftCd > 0) {
            _wcPrivatePush(npc, 'system', `⏳ 送禮冷卻中（每位 NPC 每 24 小時限送 1 次），請於 ${_wcFormatCooldown(giftCd)} 後再送。`);
            _wcPrivateRender();
            return false;
        }
    }
    if (typeof runItemTransaction === 'function' && (typeof _itemTransaction === 'undefined' || !_itemTransaction)) {
        return runItemTransaction('私訊送禮', () => worldChannelPrivateSendGift(uid));
    }
    let live = player.inv.find(i => i && i.uid === uid);
    if (!live || !_wcCanOfferItem(live)) {
        _wcPrivatePush(npc, 'system', '該物品無法送出（僅限背包未上鎖且【英雄以下】物品）。');
        _wcPrivateRender();
        return false;
    }
    let val = _wcGiftValuation(live);
    let label = _wcFormatItemLabel(live);
    let npcSnap = {
        pinned: npc.pinned,
        privateHatred: npc.privateHatred,
        privateEmotion: npc.privateEmotion,
        privateEmotionOutcome: npc.privateEmotionOutcome,
        lastReturnGiftAt: npc.lastReturnGiftAt,
        lastPlayerGiftAt: npc.lastPlayerGiftAt,
        privateMessages: (npc.privateMessages || []).slice(),
        memoryNotes: (npc.memoryNotes || []).slice()
    };
    try {
        let taken = _wcConsumeOneFromInv(uid);
        if (!taken) {
            if (typeof _itemTransactionAbort === 'function' && _itemTransaction) _itemTransactionAbort('送禮物品扣除失敗');
            return false;
        }
        _wcPrivatePush(npc, 'player', `送出禮物：【${label}】（${val.label}）`);
        let becameBond = false;
        if (npc.privateEmotionOutcome === 'chase') {
            if (val.canClearChase) {
                npc.privateEmotionOutcome = '';
                npc.privateEmotion = -2;
                npc.privateHatred = 0;
                _wcPrivateRemoveWorldGrudge(npc);
                _wcPrivatePush(npc, 'npc', `……看你拿得出「${label}」賠罪，這筆帳就一筆勾銷，以後城外別再惹我。`);
                _wcPrivatePush(npc, 'system', '🕊️ 賠罪成功！已解除對方的追殺鎖定，雙方關係恢復冷靜。');
                _wcAddNpcMemory(npc, `原本結仇，玩家送「${label}」賠罪後和好了`, 'event');
                if (typeof logSys === 'function') logSys(`<span class="text-emerald-300 font-bold">🕊️ 私訊求和：</span>你送出「${label}」，成功化解了 ${_wcStaticNameHtml(npc.name, npc.alignmentValue)} 的追殺！`);
            } else {
                npc.privateHatred = Math.max(20, (npc.privateHatred || 0) - val.hatredDrop);
                _wcPrivatePush(npc, 'npc', `拿這種小東西就想打發我？要賠罪至少拿件像樣點（貴重以上）的貨來！`);
                _wcPrivatePush(npc, 'system', '💡 對方仍在追殺狀態：需送出【貴重】或【珍稀】等級的禮物才能解除追殺。');
            }
        } else {
            npc.lastPlayerGiftAt = now;
            let hadHatred = (npc.privateHatred || 0) > 0;
            npc.privateHatred = Math.max(0, (npc.privateHatred || 0) - val.hatredDrop);
            if (hadHatred && npc.privateHatred === 0) _wcPrivateRemoveWorldGrudge(npc);
            let beforeEmo = Math.round(Number(npc.privateEmotion) || 0);
            if (npc.privateEmotionOutcome !== 'bond') {
                npc.privateEmotion = Math.min(WC_EMOTION_MAX, beforeEmo + val.emotionGain);
                if (beforeEmo < WC_EMOTION_CLOSE_REQ && npc.privateEmotion >= WC_EMOTION_CLOSE_REQ) {
                    npc.pinned = true;
                }
                if (npc.privateEmotion >= WC_EMOTION_BOND_REQ) {
                    npc.privateEmotion = WC_EMOTION_BOND_REQ;
                    npc.privateEmotionOutcome = 'bond';
                    npc.pinned = true;   // ⭐ 成為摯友自動開啟保護鎖
                    becameBond = true;
                }
            }
            let replies = WC_GIFT_REPLIES[npc.persona] || WC_GIFT_REPLIES.helpful;
            _wcPrivatePush(npc, 'npc', _wcPick(replies));
            if (becameBond) {
                let canGiftNow = ((npc.lastReturnGiftAt || 0) + WC_RETURN_GIFT_COOLDOWN_MS <= now) && _wcConsumeDailyReturnGift();
                if (canGiftNow) {
                    npc.lastReturnGiftAt = now;
                    _wcPrivatePush(npc, 'system', '💖 好感達 100 成為滿載摯友！已自動啟用⭐保護鎖（交易 85 折），並送上摯友見面回禮！');
                    _wcGrantBondReturnGift(npc, true);
                } else {
                    _wcPrivatePush(npc, 'system', '💖 好感達 100 成為滿載摯友！已自動啟用⭐保護鎖（交易 85 折，今日回禮額度或冷卻已用完）。');
                }
                _wcAddNpcMemory(npc, `收到玩家「${label}」後成為生死摯友`, 'event');
            } else {
                if (val.tier >= 2) _wcAddNpcMemory(npc, `玩家送過「${label}」給我`, 'event');
                let mileNote = (beforeEmo < WC_EMOTION_CLOSE_REQ && npc.privateEmotion >= WC_EMOTION_CLOSE_REQ)
                    ? '・⭐ 成為密友（自動保護＋交易 9 折）！'
                    : ((beforeEmo < WC_EMOTION_FRIEND_REQ && npc.privateEmotion >= WC_EMOTION_FRIEND_REQ)
                        ? '・🤝 成為好友（交易 95 折＋解鎖每日回禮）！'
                        : ((beforeEmo < WC_EMOTION_TRADE_REQ && npc.privateEmotion >= WC_EMOTION_TRADE_REQ) ? '・🔓 已解鎖私訊交易！' : ''));
                let statusHint = npc.privateEmotionOutcome === 'bond'
                    ? '💖 滿載摯友關係穩固（已受⭐保護・下次送禮冷卻 24 小時）'
                    : `好感度 +${val.emotionGain}（目前 ${npc.privateEmotion}/${WC_EMOTION_MAX}）${mileNote}`;
                _wcPrivatePush(npc, 'system', `🎁 已送出「${label}」・${statusHint}`);
            }
            if (typeof logSys === 'function') logSys(`<span class="text-amber-200">🎁 你送給 ${_wcStaticNameHtml(npc.name, npc.alignmentValue)} 一份「${label}」。</span>`);
        }
        socialRememberNpc(npc);
        if (typeof renderTabs === 'function') renderTabs(true);
        if (typeof updateUI === 'function') updateUI();
        if (typeof saveGame === 'function') saveGame();
        _wcPrivateRender();
        return true;
    } catch (e) {
        Object.assign(npc, npcSnap);
        throw e;
    }
}
function worldChannelPrivateClaimReturnGift() {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    if (!npc || _wcPrivatePendingIds[id]) return false;
    if (!_wcCanClaimNpcReturnGift(npc)) {
        _wcPrivatePush(npc, 'system', `需與對方達好友以上（好感 +${WC_EMOTION_FRIEND_REQ}）才可領取每日回禮。`);
        _wcPrivateRender();
        return false;
    }
    let now = Date.now();
    let remain = (npc.lastReturnGiftAt || 0) + WC_RETURN_GIFT_COOLDOWN_MS - now;
    if (remain > 0) {
        _wcPrivatePush(npc, 'system', `NPC 回禮冷卻中（每 24 小時 1 次），請於 ${_wcFormatCooldown(remain)} 後再來領取。`);
        _wcPrivateRender();
        return false;
    }
    let daily = _wcGetDailyReturnGiftState();
    if (daily.remain <= 0) {
        _wcPrivatePush(npc, 'system', `今日全 NPC 回禮領取次數已達上限（${WC_DAILY_RETURN_GIFT_CAP}/${WC_DAILY_RETURN_GIFT_CAP} 次），將於明日 00:00 重置！`);
        _wcPrivateRender();
        return false;
    }
    if (typeof runItemTransaction === 'function' && (typeof _itemTransaction === 'undefined' || !_itemTransaction)) {
        return runItemTransaction('領取 NPC 回禮', () => worldChannelPrivateClaimReturnGift());
    }
    let npcSnap = { lastReturnGiftAt: npc.lastReturnGiftAt, privateMessages: (npc.privateMessages || []).slice() };
    let prevDaily = player.wcDailyReturnGift ? Object.assign({}, player.wcDailyReturnGift) : null;
    try {
        if (!_wcConsumeDailyReturnGift()) return false;
        npc.lastReturnGiftAt = now;
        _wcPrivatePush(npc, 'player', '最近打怪還順利嗎？有什麼多出來的補給嗎？');
        _wcGrantBondReturnGift(npc, false);
        let stAfter = _wcGetDailyReturnGiftState();
        _wcPrivatePush(npc, 'system', `🎁 今日全 NPC 回禮已領 ${stAfter.cnt}/${WC_DAILY_RETURN_GIFT_CAP} 次（此 NPC 24 小時冷卻開始）。`);
        socialRememberNpc(npc);
        if (typeof renderTabs === 'function') renderTabs(true);
        if (typeof updateUI === 'function') updateUI();
        if (typeof saveGame === 'function') saveGame();
        _wcPrivateRender();
        return true;
    } catch (e) {
        Object.assign(npc, npcSnap);
        if (prevDaily) player.wcDailyReturnGift = prevDaily;
        throw e;
    }
}

// ---------- 私訊一對一交易系統（貨架生成／殺價／金幣購買／以物易物／提早調貨）----------
function _wcCanTradeWithNpc(npc) {
    if (!npc) return { ok: false, reason: '對象不存在。' };
    if (npc.blocked) return { ok: false, reason: '對方已將你封鎖。' };
    if (npc.privateEmotionOutcome === 'chase') return { ok: false, reason: '對方正在追殺你！先送件【貴重】或【珍稀】禮物賠罪求和吧。' };
    if (npc.persona === 'trader' || npc.privateEmotionOutcome === 'bond' || (npc.privateEmotion || 0) >= WC_EMOTION_TRADE_REQ) {
        return { ok: true, reason: '' };
    }
    return { ok: false, reason: `對方還不夠信任你（目前好感 ${npc.privateEmotion || 0}/${WC_EMOTION_TRADE_REQ}）。多聊幾句或送點小禮物達 +${WC_EMOTION_TRADE_REQ} 好感（或找【商人】NPC），即可開啟私下交易！` };
}
let _wcEquipRankCache = null;
function _wcEligibleEquipIdsByRank(minRank, maxRank) {
    if (typeof DB === 'undefined' || !DB.items) return [];
    if (!_wcEquipRankCache) {
        _wcEquipRankCache = { 1: [], 2: [], 3: [], 4: [] };
        Object.keys(DB.items).forEach(id => {
            let rk = _wcEquipTierRank(id);
            if (rk >= 1 && rk <= 4) _wcEquipRankCache[rk].push(id);
        });
    }
    let lo = Math.max(1, Math.min(4, minRank || 1));
    let hi = Math.max(lo, Math.min(4, maxRank || 4));
    let out = [];
    for (let r = lo; r <= hi; r++) out = out.concat(_wcEquipRankCache[r]);
    return out;
}
function _wcEligibleEquipIds(wantLegend, wantRelic) {
    // 保留相容簽章：一律限制在英雄以下（T1~T4），不再回傳遺物或傳說裝
    if (wantRelic) return [];
    if (wantLegend) return _wcEligibleEquipIdsByRank(4, 4);
    return _wcEligibleEquipIdsByRank(1, 2);
}
function _wcMakeEquipStockEntry(id, isHighTier, discountMult) {
    let d = DB.items[id];
    let rk = _wcEquipTierRank(id);
    if (!d || rk <= 0) return null;
    let lv = Math.max(1, Number(player && player.lv) || 1);
    let en = 0, bless = false, attr = false;
    if (!d.relic && !d.noEnhance) {
        let maxEn = d.type === 'acc' ? 3 : (isHighTier ? Math.min(7, 3 + Math.floor(lv / 22)) : Math.min(6, 2 + Math.floor(lv / 25)));
        en = Math.floor(Math.random() * (maxEn + 1));
        if (Math.random() < (isHighTier ? 0.28 : 0.14)) bless = true;
        if (d.type === 'wpn' && Math.random() < 0.15) attr = _wcPick(WC_ATTR_CODES);
    }
    let rawBase;
    if (rk === 4) {
        rawBase = Math.max(600000, Math.floor((d.p || 250000) * (2.2 + Math.random() * 1.0)));
    } else if (rk === 3) {
        rawBase = Math.max(160000, Math.floor((d.p || 60000) * (1.5 + Math.random() * 0.6)));
    } else {
        rawBase = Math.max(12000, Math.floor((d.p || 10000) * (1.05 + Math.random() * 0.35)));
    }
    rawBase += en * (d.type === 'acc' ? 45000 : (rk >= 4 ? 75000 : (rk === 3 ? 35000 : 18000)));
    if (bless === true) rawBase = Math.floor(rawBase * 1.45);
    if (attr) rawBase = Math.floor(rawBase * 1.25);
    let finalPrice = Math.max(1000, Math.round((rawBase * discountMult) / 100) * 100);
    let tagLbl = rk === 4 ? '英雄裝' : (rk === 3 ? '稀有裝' : (isHighTier ? '精選裝' : '裝備'));
    return {
        id: id,
        cnt: 1,
        en: en,
        bless: bless,
        anc: false,
        attr: attr,
        basePrice: finalPrice,
        price: finalPrice,
        haggles: 0,
        haggleLocked: false,
        tag: tagLbl
    };
}
function _wcEnsureTradeStock(npc, forceRefresh) {
    if (!npc || typeof DB === 'undefined' || !DB.items) return false;
    let now = Date.now();
    // 舊貨架若含違規高階裝（傳說／神話／遺物），強制刷新為英雄以下合規貨架
    let hasIllegalOld = Array.isArray(npc.tradeStock) && npc.tradeStock.some(s => {
        if (!s || !s.id || !DB.items[s.id]) return false;
        let d = DB.items[s.id];
        return (['wpn', 'arm', 'acc'].includes(d.type) && !d.isArrow && _wcEquipTierRank(s.id) <= 0);
    });
    if (!forceRefresh && !hasIllegalOld && Array.isArray(npc.tradeStock) && npc.tradeStock.length > 0 && (npc.tradeRefreshAt || 0) > now) {
        return false;
    }
    let em = Math.max(0, Math.round(Number(npc.privateEmotion) || 0));
    let isBond = npc.privateEmotionOutcome === 'bond' || em >= WC_EMOTION_BOND_REQ;
    let isClose = isBond || em >= WC_EMOTION_CLOSE_REQ;
    let isFriend = isClose || em >= WC_EMOTION_FRIEND_REQ;
    let isTrader = npc.persona === 'trader';
    let discountMult = _wcTradeDiscountMult(npc);   // 好友 95 折 / 密友 9 折 / 滿載摯友 85 折
    let usedIds = new Set();
    let pickFromPool = pool => {
        let valid = pool.filter(x => x && DB.items[x.id] && !usedIds.has(x.id));
        if (!valid.length) return null;
        let pick = _wcPick(valid);
        usedIds.add(pick.id);
        let qty = pick.minQty + Math.floor(Math.random() * (pick.maxQty - pick.minQty + 1));
        let unitPrice = Math.max(500, Math.round((pick.price * (0.9 + Math.random() * 0.25) * discountMult) / 100) * 100);
        return {
            id: pick.id,
            cnt: Math.max(1, qty),
            en: 0, bless: false, anc: false, attr: false,
            basePrice: unitPrice,
            price: unitPrice,
            haggles: 0,
            haggleLocked: false,
            tag: pick.tag || '物資'
        };
    };
    let stock = [];
    // 格 1：卷軸與消耗品
    let s1 = pickFromPool(WC_TRADE_SCROLL_POOL);
    if (s1) stock.push(s1);
    // 格 2：鍛造／城堡素材
    let s2 = pickFromPool(WC_TRADE_MAT_POOL);
    if (s2) stock.push(s2);
    // 格 3：實戰裝備（T1 一般／T2 高級）
    let normalEq = _wcEligibleEquipIdsByRank(1, 2);
    if (normalEq.length) {
        let eqId = _wcPick(normalEq);
        usedIds.add(eqId);
        let s3 = _wcMakeEquipStockEntry(eqId, false, discountMult);
        if (s3) stock.push(s3);
    }
    // 格 4：壓軸貨格（嚴格英雄以下；T4 英雄裝硬上限 1.0%，隨好感分段提升）
    //   100(摯友)：T4 1.0% / T3 42%(商人+3%) / 進階卷軸 39% / T1~T2 精選 18%
    //   80~99(密友)：T4 0.6% / T3 35%(商人+3%) / 進階卷軸 39.4% / T1~T2 精選 25%
    //   50~79(好友)：T4 0.3% / T3 25.7%(商人+3%) / 進階卷軸 38% / T1~T2 精選 36%
    //   20~49(熟客)：T4 0.0% / T3 13%(商人+3%) / 進階卷軸 35% / T1~T2 精選 52%
    let heroChance = Math.min(WC_T4_HERO_CAP_CHANCE, isBond ? 0.01 : (isClose ? 0.006 : (isFriend ? 0.003 : 0)));
    let rareChance = (isBond ? 0.42 : (isClose ? 0.35 : (isFriend ? 0.257 : 0.13))) + (isTrader ? 0.03 : 0);
    let scrollChance = isBond ? 0.39 : (isClose ? 0.394 : (isFriend ? 0.38 : 0.35));
    let rareRoll = Math.random();
    let s4 = null;
    if (rareRoll < heroChance) {
        let heroes = _wcEligibleEquipIdsByRank(4, 4).filter(x => !usedIds.has(x));
        if (heroes.length) s4 = _wcMakeEquipStockEntry(_wcPick(heroes), true, discountMult);
    } else if (rareRoll < heroChance + rareChance) {
        let rares = _wcEligibleEquipIdsByRank(3, 3).filter(x => !usedIds.has(x));
        if (rares.length) s4 = _wcMakeEquipStockEntry(_wcPick(rares), true, discountMult);
    } else if (rareRoll < heroChance + rareChance + scrollChance) {
        s4 = pickFromPool(WC_TRADE_RARE_SCROLL_POOL);
    }
    if (!s4 && normalEq.length) {
        let eqPool2 = normalEq.filter(x => !usedIds.has(x));
        let eqId2 = _wcPick(eqPool2.length ? eqPool2 : normalEq);
        if (eqId2) s4 = _wcMakeEquipStockEntry(eqId2, true, discountMult);
    }
    if (s4) stock.push(s4);
    // 格 5（商人專屬隱藏貨：進階卷軸／一般素材）
    if (isTrader) {
        let s5 = Math.random() < 0.5 ? pickFromPool(WC_TRADE_RARE_SCROLL_POOL) : pickFromPool(WC_TRADE_MAT_POOL);
        if (s5) { s5.tag = '商人貨'; stock.push(s5); }
    }
    npc.tradeStock = stock;
    npc.tradeRefreshAt = now + WC_TRADE_REFRESH_MS;
    return true;
}
function worldChannelPrivateHaggle(idx, opts) {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    if (!npc || _wcPrivatePendingIds[id]) return false;
    let check = _wcCanTradeWithNpc(npc);
    if (!check.ok) return false;
    let s = Array.isArray(npc.tradeStock) ? npc.tradeStock[idx] : null;
    if (!s || s.cnt <= 0) return false;
    if (s.haggleLocked || (s.haggles || 0) >= 2) {
        _wcPrivatePush(npc, 'system', '這件商品已經談到底價，無法再殺價了。');
        _wcPrivateRender();
        return false;
    }
    let bonusChance = Math.max(0, Math.min(15, Math.round(Number(opts && opts.bonusChance) || 0)));
    let fromAi = !!(opts && opts.fromAi);
    let personaBonus = { trader: -10, sarcastic: -5, veteran: 0, helpful: 10, newbie: 12 }[npc.persona] || 0;
    let chance = Math.max(15, Math.min(95, 45 + (npc.privateEmotion || 0) * 0.35 + personaBonus + bonusChance));
    let itemName = _wcFormatItemLabel(s);
    if (!fromAi) _wcPrivatePush(npc, 'player', `「${itemName}」算便宜一點行不行？`);
    if (bonusChance > 0) _wcPrivatePush(npc, 'system', `💬 憑藉口頭議價口才，本次殺價成功率額外 +${bonusChance}%！`);
    s.haggles = (s.haggles || 0) + 1;
    if (Math.random() * 100 < chance) {
        let oldPrice = s.price;
        s.price = Math.max(100, Math.round((s.price * 0.85) / 100) * 100);
        if (s.price >= oldPrice) s.price = Math.max(100, oldPrice - 100);
        if (s.haggles >= 2) s.haggleLocked = true;
        _wcPrivatePush(npc, 'npc', npc.privateEmotionOutcome === 'bond'
            ? `拿你沒辦法，誰叫我們這麼熟，折到 ${s.price.toLocaleString()} 金幣給你吧！`
            : `好啦好啦，看你這麼有誠意，這件算你 ${s.price.toLocaleString()} 金幣！`);
    } else {
        if (s.haggles >= 2) {
            s.haggleLocked = true;
            if (npc.privateEmotionOutcome !== 'bond') {
                npc.privateEmotion = Math.max(-9, (npc.privateEmotion || 0) - 1);
            }
            _wcPrivatePush(npc, 'npc', '再砍下去我都要虧本了，這個價不二價，愛買不買！');
            _wcPrivatePush(npc, 'system', npc.privateEmotionOutcome === 'bond'
                ? '殺價失敗，該商品已鎖定價格（💖摯友關係不受影響）。'
                : `殺價太狠被拒絕，該商品已鎖定價格（好感度 -1，目前 ${npc.privateEmotion}/${WC_EMOTION_MAX}）。`);
        } else {
            _wcPrivatePush(npc, 'npc', '這價錢已經很公道了，沒辦法再便宜啦。');
        }
    }
    socialRememberNpc(npc);
    _wcPrivateRender();
    return true;
}
function worldChannelPrivateBuy(idx) {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    if (!npc || _wcPrivatePendingIds[id]) return false;
    let check = _wcCanTradeWithNpc(npc);
    if (!check.ok) return false;
    let s = Array.isArray(npc.tradeStock) ? npc.tradeStock[idx] : null;
    if (!s || s.cnt <= 0) return false;
    if ((player.gold || 0) < s.price) {
        _wcPrivatePush(npc, 'system', `金幣不足（需要 ${s.price.toLocaleString()}，目前 ${(player.gold || 0).toLocaleString()}），也可以試試「以物易物」折抵！`);
        _wcPrivateRender();
        return false;
    }
    if (typeof runItemTransaction === 'function' && (typeof _itemTransaction === 'undefined' || !_itemTransaction)) {
        return runItemTransaction('私訊交易', () => worldChannelPrivateBuy(idx));
    }
    let npcSnap = {
        cnt: s.cnt,
        tradeCount: npc.tradeCount,
        privateEmotion: npc.privateEmotion,
        privateEmotionOutcome: npc.privateEmotionOutcome,
        pinned: npc.pinned,
        privateMessages: (npc.privateMessages || []).slice()
    };
    try {
        if ((player.gold || 0) < s.price || s.cnt <= 0) {
            if (typeof _itemTransactionAbort === 'function' && _itemTransaction) _itemTransactionAbort('金幣或庫存不足');
            return false;
        }
        player.gold -= s.price;
        s.cnt -= 1;
        let got = _wcGrantStockEntry(s);
        if (!got) {
            if (typeof _itemTransactionAbort === 'function' && _itemTransaction) _itemTransactionAbort('交易物品發放失敗');
            return false;
        }
        npc.tradeCount = (npc.tradeCount || 0) + 1;
        let itemLabel = _wcFormatItemLabel(s);
        _wcAddNpcMemory(npc, `跟我買過「${itemLabel}」`, 'event');
        _wcPrivatePush(npc, 'player', `以 ${s.price.toLocaleString()} 金幣買下【${itemLabel}】`);
        _wcPrivatePush(npc, 'npc', npc.persona === 'trader'
            ? `成交！歡迎下次再來挖寶，這批貨絕對划算。`
            : `交易愉快！這件「${itemLabel}」你拿去好好用吧。`);
        if (npc.privateEmotionOutcome !== 'bond' && (npc.privateEmotion || 0) < WC_EMOTION_MAX) {
            let beforeBuyEmo = Math.round(Number(npc.privateEmotion) || 0);
            npc.privateEmotion = Math.min(WC_EMOTION_MAX, beforeBuyEmo + 2);
            if (beforeBuyEmo < WC_EMOTION_CLOSE_REQ && npc.privateEmotion >= WC_EMOTION_CLOSE_REQ) {
                npc.pinned = true;
                _wcPrivatePush(npc, 'system', '⭐ 好感達 +80 成為密友！已自動啟用保護鎖並享交易 9 折優惠！');
            }
            if (npc.privateEmotion >= WC_EMOTION_BOND_REQ) {
                npc.privateEmotion = WC_EMOTION_BOND_REQ;
                npc.privateEmotionOutcome = 'bond';
                npc.pinned = true;
                _wcPrivatePush(npc, 'system', '💖 交易累積好感達 100 成為滿載摯友！已自動開啟⭐保護鎖，買賣享 85 折並享最高等級每日回禮！');
            }
        }
        if (typeof logSys === 'function') logSys(`<span class="text-amber-300 font-bold">🤝 私訊交易成交：</span>以 ${s.price.toLocaleString()} 金幣向 ${_wcStaticNameHtml(npc.name, npc.alignmentValue)} 購入「${itemLabel}」。`);
        socialRememberNpc(npc);
        if (typeof renderTabs === 'function') renderTabs(true);
        if (typeof updateUI === 'function') updateUI();
        if (typeof saveGame === 'function') saveGame();
        _wcPrivateRender();
        return true;
    } catch (e) {
        s.cnt = npcSnap.cnt;
        npc.tradeCount = npcSnap.tradeCount;
        npc.privateEmotion = npcSnap.privateEmotion;
        npc.privateEmotionOutcome = npcSnap.privateEmotionOutcome;
        npc.pinned = npcSnap.pinned;
        npc.privateMessages = npcSnap.privateMessages;
        throw e;
    }
}
function worldChannelPrivateOpenBarter(idx) {
    let npc = _wcNpcs[_wcPrivateActiveId];
    if (!npc || !Array.isArray(npc.tradeStock) || !npc.tradeStock[idx] || npc.tradeStock[idx].cnt <= 0) return;
    _wcPrivateBarterIdx = idx;
    _wcPrivatePanelMode = 'barter';
    _wcPrivateRender();
}
function worldChannelPrivateConfirmBarter(idx, uid) {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    if (!npc || !uid || _wcPrivatePendingIds[id]) return false;
    let check = _wcCanTradeWithNpc(npc);
    if (!check.ok) return false;
    let s = Array.isArray(npc.tradeStock) ? npc.tradeStock[idx] : null;
    if (!s || s.cnt <= 0) return false;
    let live = player.inv.find(i => i && i.uid === uid);
    if (!live || !_wcCanOfferItem(live)) {
        _wcPrivatePush(npc, 'system', '用來交換的物品已不在背包或已上鎖。');
        _wcPrivateRender();
        return false;
    }
    let tradeIn = _wcBarterTradeInValue(live);
    let diff = Math.max(0, s.price - tradeIn);
    if ((player.gold || 0) < diff) {
        _wcPrivatePush(npc, 'system', `以物易物折抵後仍需補差額 ${diff.toLocaleString()} 金幣，目前金幣不足。`);
        _wcPrivateRender();
        return false;
    }
    if (typeof runItemTransaction === 'function' && (typeof _itemTransaction === 'undefined' || !_itemTransaction)) {
        return runItemTransaction('私訊以物易物', () => worldChannelPrivateConfirmBarter(idx, uid));
    }
    let npcSnap = {
        cnt: s.cnt,
        tradeCount: npc.tradeCount,
        privateEmotion: npc.privateEmotion,
        privateEmotionOutcome: npc.privateEmotionOutcome,
        pinned: npc.pinned,
        privateMessages: (npc.privateMessages || []).slice()
    };
    try {
        let offerLabel = _wcFormatItemLabel(live);
        let taken = _wcConsumeOneFromInv(uid);
        if (!taken) {
            if (typeof _itemTransactionAbort === 'function' && _itemTransaction) _itemTransactionAbort('交換物品扣除失敗');
            return false;
        }
        if (diff > 0) player.gold -= diff;
        s.cnt -= 1;
        let got = _wcGrantStockEntry(s);
        if (!got) {
            if (typeof _itemTransactionAbort === 'function' && _itemTransaction) _itemTransactionAbort('交易物品發放失敗');
            return false;
        }
        npc.tradeCount = (npc.tradeCount || 0) + 1;
        let targetLabel = _wcFormatItemLabel(s);
        _wcAddNpcMemory(npc, `用「${offerLabel}」跟我換過「${targetLabel}」`, 'event');
        let diffText = diff > 0 ? `＋補差額 ${diff.toLocaleString()} 金幣` : '（全額折抵・0 金幣）';
        _wcPrivatePush(npc, 'player', `以【${offerLabel}】${diffText} 交換【${targetLabel}】`);
        _wcPrivatePush(npc, 'npc', `這筆以物易物划算！你的「${offerLabel}」我收下，「${targetLabel}」歸你了！`);
        if (npc.privateEmotionOutcome !== 'bond' && (npc.privateEmotion || 0) < WC_EMOTION_MAX) {
            let beforeBarEmo = Math.round(Number(npc.privateEmotion) || 0);
            npc.privateEmotion = Math.min(WC_EMOTION_MAX, beforeBarEmo + 2);
            if (beforeBarEmo < WC_EMOTION_CLOSE_REQ && npc.privateEmotion >= WC_EMOTION_CLOSE_REQ) {
                npc.pinned = true;
                _wcPrivatePush(npc, 'system', '⭐ 好感達 +80 成為密友！已自動啟用保護鎖並享交易 9 折優惠！');
            }
            if (npc.privateEmotion >= WC_EMOTION_BOND_REQ) {
                npc.privateEmotion = WC_EMOTION_BOND_REQ;
                npc.privateEmotionOutcome = 'bond';
                npc.pinned = true;
                _wcPrivatePush(npc, 'system', '💖 雙方好感達 100 成為滿載摯友！已自動開啟⭐保護鎖，買賣享 85 折並享最高等級每日回禮！');
            }
        }
        _wcPrivatePanelMode = 'trade';
        _wcPrivateBarterIdx = -1;
        if (typeof logSys === 'function') logSys(`<span class="text-cyan-300 font-bold">🔄 私訊以物易物成交：</span>用「${offerLabel}」${diffText} 換得「${targetLabel}」。`);
        socialRememberNpc(npc);
        if (typeof renderTabs === 'function') renderTabs(true);
        if (typeof updateUI === 'function') updateUI();
        if (typeof saveGame === 'function') saveGame();
        _wcPrivateRender();
        return true;
    } catch (e) {
        s.cnt = npcSnap.cnt;
        npc.tradeCount = npcSnap.tradeCount;
        npc.privateEmotion = npcSnap.privateEmotion;
        npc.privateEmotionOutcome = npcSnap.privateEmotionOutcome;
        npc.pinned = npcSnap.pinned;
        npc.privateMessages = npcSnap.privateMessages;
        throw e;
    }
}
function worldChannelPrivateRestock() {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    if (!npc || _wcPrivatePendingIds[id]) return false;
    let check = _wcCanTradeWithNpc(npc);
    if (!check.ok) return false;
    if (npc.persona !== 'trader' && npc.privateEmotionOutcome !== 'bond') {
        _wcPrivatePush(npc, 'system', '只有【商人】或💖【摯友】可以請對方提早去調新貨。');
        _wcPrivateRender();
        return false;
    }
    let now = Date.now();
    let cd = (npc.tradeRestockAt || 0) + WC_TRADE_RESTOCK_CD_MS - now;
    if (cd > 0) {
        _wcPrivatePush(npc, 'system', `對方剛進完貨，請於 ${_wcFormatCooldown(cd)} 後再請他調新貨。`);
        _wcPrivateRender();
        return false;
    }
    let fee = npc.privateEmotionOutcome === 'bond' ? Math.floor(WC_TRADE_RESTOCK_COST / 2) : WC_TRADE_RESTOCK_COST;
    if ((player.gold || 0) < fee) {
        _wcPrivatePush(npc, 'system', `調貨跑腿費需要 ${fee.toLocaleString()} 金幣，目前金幣不足。`);
        _wcPrivateRender();
        return false;
    }
    if (typeof runItemTransaction === 'function' && (typeof _itemTransaction === 'undefined' || !_itemTransaction)) {
        return runItemTransaction('請 NPC 調貨', () => worldChannelPrivateRestock());
    }
    let prevStock = (npc.tradeStock || []).slice(), prevRef = npc.tradeRefreshAt, prevRest = npc.tradeRestockAt, prevMsgs = (npc.privateMessages || []).slice();
    try {
        player.gold -= fee;
        npc.tradeRestockAt = now;
        _wcEnsureTradeStock(npc, true);
        _wcPrivatePush(npc, 'npc', `收了你 ${fee.toLocaleString()} 金幣跑腿費，剛去倉庫翻了一批新貨出來，快看看！`);
        socialRememberNpc(npc);
        if (typeof updateUI === 'function') updateUI();
        if (typeof saveGame === 'function') saveGame();
        _wcPrivateRender();
        return true;
    } catch (e) {
        npc.tradeStock = prevStock;
        npc.tradeRefreshAt = prevRef;
        npc.tradeRestockAt = prevRest;
        npc.privateMessages = prevMsgs;
        throw e;
    }
}

function _wcRelationshipBadgeHtml(npc) {
    let personaLbl = WC_PERSONA_LABELS[npc.persona] || '玩家';
    let tags = [`<span class="wc-rel-tag wc-rel-persona">${_wcEsc(personaLbl)}</span>`];
    let em = Math.round(Number(npc.privateEmotion) || 0);
    if (npc.privateEmotionOutcome === 'bond' || em >= WC_EMOTION_BOND_REQ) {
        tags.push('<span class="wc-rel-tag wc-rel-bond">💖 滿載摯友 100/100</span>');
    } else if (npc.privateEmotionOutcome === 'chase') {
        tags.push('<span class="wc-rel-tag wc-rel-chase">💀 追殺中</span>');
    } else {
        let tierName = em >= WC_EMOTION_CLOSE_REQ ? '密友' : (em >= WC_EMOTION_FRIEND_REQ ? '好友' : (em >= WC_EMOTION_TRADE_REQ ? '熟客' : '好感'));
        let cls = em >= WC_EMOTION_TRADE_REQ ? 'wc-rel-friendly' : (em <= -3 ? 'wc-rel-hostile' : 'wc-rel-neutral');
        tags.push(`<span class="wc-rel-tag ${cls}">${tierName} ${em >= 0 ? '+' + em : em}/${WC_EMOTION_MAX}</span>`);
    }
    return tags.join('');
}
function _wcRenderGiftPanelHtml(npc) {
    let items = _wcGiftableItems();
    let now = Date.now();
    let giftCd = npc.privateEmotionOutcome === 'chase' ? 0 : Math.max(0, (npc.lastPlayerGiftAt || 0) + WC_PLAYER_GIFT_COOLDOWN_MS - now);
    let hint = npc.privateEmotionOutcome === 'chase'
        ? '<div class="wc-drawer-hint wc-drawer-warn">💀 對方追殺中：送出【貴重】或【珍稀】物品可立即賠罪解除追殺！（限英雄以下物品）</div>'
        : (giftCd > 0
            ? `<div class="wc-drawer-hint wc-drawer-warn">⏳ 送禮冷卻中（單一 NPC 每 24 小時限送 1 次）：尚餘 <b>${_wcFormatCooldown(giftCd)}</b>。</div>`
            : '<div class="wc-drawer-hint">🎁 選擇未上鎖【英雄以下】物品送出（每 24 小時 1 次）：+20 解鎖交易、+50 好友回禮、+80 密友保護、+100 滿載摯友！</div>');
    if (!items.length) {
        return `<div class="wc-private-drawer">${hint}<div class="wc-drawer-empty">背包沒有可送出的未上鎖（英雄以下）物品。</div></div>`;
    }
    let rows = items.slice(0, 30).map(it => {
        let val = _wcGiftValuation(it);
        let label = _wcFormatItemLabel(it);
        let colorCls = (typeof getItemColor === 'function') ? getItemColor(it) : 'text-slate-200';
        let cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
        let effectTxt = npc.privateEmotionOutcome === 'chase'
            ? (val.canClearChase ? '🕊️ 可解除追殺' : '仇恨小降')
            : (npc.privateEmotionOutcome === 'bond' ? `${val.label}禮（已滿載）` : `好感 +${val.emotionGain}`);
        return `<div class="wc-drawer-row">
            <div class="wc-drawer-info">
                <div class="wc-drawer-name ${colorCls}">${_wcEsc(label)}${cnt > 1 ? ` <span class="text-slate-400">×${cnt}</span>` : ''}</div>
                <div class="wc-drawer-sub">${val.label}・${effectTxt}</div>
            </div>
            <button type="button" class="wc-mini-btn wc-mini-gift" ${giftCd > 0 ? 'disabled' : ''} onclick="worldChannelPrivateSendGift('${_wcEsc(it.uid)}')">${giftCd > 0 ? '冷卻中' : '送出'}</button>
        </div>`;
    }).join('');
    return `<div class="wc-private-drawer">${hint}<div class="wc-drawer-list">${rows}</div></div>`;
}
function _wcRenderTradePanelHtml(npc) {
    let check = _wcCanTradeWithNpc(npc);
    if (!check.ok) {
        return `<div class="wc-private-drawer"><div class="wc-drawer-empty">${_wcEsc(check.reason)}</div></div>`;
    }
    _wcEnsureTradeStock(npc, false);
    let now = Date.now();
    let refreshRemain = Math.max(0, (npc.tradeRefreshAt || 0) - now);
    let canEarlyRestock = npc.persona === 'trader' || npc.privateEmotionOutcome === 'bond';
    let restockFee = npc.privateEmotionOutcome === 'bond' ? Math.floor(WC_TRADE_RESTOCK_COST / 2) : WC_TRADE_RESTOCK_COST;
    let restockCd = Math.max(0, (npc.tradeRestockAt || 0) + WC_TRADE_RESTOCK_CD_MS - now);
    let head = `<div class="wc-drawer-head">
        <span>💰 持有金幣：<b>${(player.gold || 0).toLocaleString()}</b>・補貨剩 ${_wcFormatCooldown(refreshRemain)}</span>
        ${canEarlyRestock ? `<button type="button" class="wc-mini-btn wc-mini-restock" ${restockCd > 0 ? 'disabled' : ''} onclick="worldChannelPrivateRestock()">${restockCd > 0 ? '調貨 ' + _wcFormatCooldown(restockCd) : '🔄 調新貨 (' + (restockFee / 1000) + 'k)'}</button>` : ''}
    </div>`;
    let rows = (npc.tradeStock || []).map((s, idx) => {
        let label = _wcFormatItemLabel(s);
        let colorCls = (typeof getItemColor === 'function') ? getItemColor(s) : 'text-slate-200';
        let soldOut = s.cnt <= 0;
        let discounted = s.price < s.basePrice;
        let canHaggle = !soldOut && !s.haggleLocked && (s.haggles || 0) < 2;
        return `<div class="wc-drawer-row ${soldOut ? 'wc-drawer-sold' : ''}">
            <div class="wc-drawer-info">
                <div class="wc-drawer-name ${colorCls}"><span class="wc-item-tag">${_wcEsc(s.tag || '商品')}</span> ${_wcEsc(label)} <span class="text-slate-400">剩 ${s.cnt}</span></div>
                <div class="wc-drawer-sub">${discounted ? `<s class="text-slate-500">${s.basePrice.toLocaleString()}</s> ` : ''}<span class="text-amber-300 font-bold">${s.price.toLocaleString()} 金幣</span>${npc.privateEmotionOutcome === 'bond' ? ' <span class="text-pink-300">(摯友價)</span>' : ''}</div>
            </div>
            <div class="wc-drawer-actions">
                ${soldOut
                    ? '<span class="wc-sold-badge">已售罄</span>'
                    : `<button type="button" class="wc-mini-btn wc-mini-haggle" ${canHaggle ? '' : 'disabled'} onclick="worldChannelPrivateHaggle(${idx})" title="依好感度殺價 85 折">殺價</button>` +
                      `<button type="button" class="wc-mini-btn wc-mini-barter" onclick="worldChannelPrivateOpenBarter(${idx})" title="用背包物品折抵換購">換物</button>` +
                      `<button type="button" class="wc-mini-btn wc-mini-buy" onclick="worldChannelPrivateBuy(${idx})">購買</button>`}
            </div>
        </div>`;
    }).join('');
    return `<div class="wc-private-drawer">${head}<div class="wc-drawer-list">${rows || '<div class="wc-drawer-empty">目前沒有商品。</div>'}</div></div>`;
}
function _wcRenderBarterPanelHtml(npc) {
    let s = Array.isArray(npc.tradeStock) ? npc.tradeStock[_wcPrivateBarterIdx] : null;
    if (!s || s.cnt <= 0) {
        _wcPrivatePanelMode = 'trade';
        return _wcRenderTradePanelHtml(npc);
    }
    let targetLabel = _wcFormatItemLabel(s);
    let items = _wcGiftableItems();
    let head = `<div class="wc-drawer-head">
        <span>🔄 以物易物換取：<b class="text-amber-200">${_wcEsc(targetLabel)}</b>（${s.price.toLocaleString()} 金）</span>
        <button type="button" class="wc-mini-btn" onclick="worldChannelPrivateSetPanel('trade')">返回貨架</button>
    </div>`;
    if (!items.length) {
        return `<div class="wc-private-drawer">${head}<div class="wc-drawer-empty">背包沒有可用於交換的未上鎖物品。</div></div>`;
    }
    let rows = items.slice(0, 30).map(it => {
        let label = _wcFormatItemLabel(it);
        let colorCls = (typeof getItemColor === 'function') ? getItemColor(it) : 'text-slate-200';
        let cnt = Math.max(1, Math.floor(Number(it.cnt) || 1));
        let tradeIn = _wcBarterTradeInValue(it);
        let diff = Math.max(0, s.price - tradeIn);
        let diffLabel = diff === 0 ? '<span class="text-emerald-300 font-bold">免費直換！</span>' : `需補 <span class="text-amber-300">${diff.toLocaleString()} 金</span>`;
        return `<div class="wc-drawer-row">
            <div class="wc-drawer-info">
                <div class="wc-drawer-name ${colorCls}">${_wcEsc(label)}${cnt > 1 ? ` <span class="text-slate-400">×${cnt}</span>` : ''}</div>
                <div class="wc-drawer-sub">估價 ${tradeIn.toLocaleString()} 金・${diffLabel}</div>
            </div>
            <button type="button" class="wc-mini-btn wc-mini-barter" onclick="worldChannelPrivateConfirmBarter(${_wcPrivateBarterIdx},'${_wcEsc(it.uid)}')">交換</button>
        </div>`;
    }).join('');
    return `<div class="wc-private-drawer">${head}<div class="wc-drawer-list">${rows}</div></div>`;
}

// 🤖 v3.9.6 Gemini 私聊情緒／好感／仇恨套用（硬上限防注入＋防洗頻，並維持摯友／追殺／血盟仇恨完整規則）
function _wcPrivateApplyAiEmotionAndHatred(npc, message, aiRes) {
    let out = { emotionDelta: 0, hatredDelta: 0, outcome: '', gift: null, grudgeAdded: false, grudgeReleased: false, spamBlocked: false };
    if (!npc || !aiRes) return out;
    let normalized = String(message || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!Array.isArray(npc.privateImpactTexts)) npc.privateImpactTexts = [];
    if (!Array.isArray(npc.privateImpactTimes)) npc.privateImpactTimes = [];
    let now = Date.now();
    npc.privateImpactTimes = npc.privateImpactTimes.filter(at => now - Number(at || 0) < 60 * 1000);
    let isRepeat = normalized.length >= 2 && npc.privateImpactTexts.indexOf(normalized) >= 0;
    let rateLimited = npc.privateImpactTimes.length >= 6;
    if (isRepeat || rateLimited) {
        out.spamBlocked = true;
        return out;
    }

    let rawEmo = Math.round(Number(aiRes.emotionDelta) || 0);
    let rawHat = Math.round(Number(aiRes.hatredDelta) || 0);
    // 防注入硬控：好感 +2 必須為有內容的自然語句（≥ 8 字）；紅人受冒犯沿用 -3 懲罰
    let emoDelta = Math.max(-2, Math.min(normalized.length >= 8 ? 2 : 1, rawEmo));
    if (emoDelta < 0 && _wcAlignmentValue(npc.alignmentValue) <= -1000) emoDelta = Math.max(-3, emoDelta - 1);
    let hatDelta = Math.max(-10, Math.min(14, rawHat));

    if (emoDelta !== 0 || Math.abs(hatDelta) >= 3) {
        if (normalized.length >= 2) {
            npc.privateImpactTexts.push(normalized);
            while (npc.privateImpactTexts.length > 12) npc.privateImpactTexts.shift();
        }
        npc.privateImpactTimes.push(now);
    }

    // 1. 好感度與摯友／追殺鎖定
    npc.privateEmotion = Math.max(WC_EMOTION_MIN, Math.min(WC_EMOTION_MAX, Math.round(Number(npc.privateEmotion) || 0)));
    npc.privateEmotionOutcome = npc.privateEmotionOutcome === 'chase' ? 'chase' : (npc.privateEmotionOutcome === 'bond' ? 'bond' : '');
    if (!npc.privateEmotionOutcome && emoDelta !== 0) {
        let beforeEmo = npc.privateEmotion;
        npc.privateEmotion = Math.max(WC_EMOTION_MIN, Math.min(WC_EMOTION_MAX, npc.privateEmotion + emoDelta));
        out.emotionDelta = npc.privateEmotion - beforeEmo;
        if (beforeEmo < WC_EMOTION_CLOSE_REQ && npc.privateEmotion >= WC_EMOTION_CLOSE_REQ) {
            npc.pinned = true;
            _wcPrivatePush(npc, 'system', '⭐ 好感達 +80 成為密友！已自動啟用聯絡人保護鎖並享交易 9 折優惠。');
        }
        if (npc.privateEmotion <= WC_EMOTION_MIN) {
            npc.privateEmotion = WC_EMOTION_MIN;
            npc.privateEmotionOutcome = 'chase';
            out.outcome = 'chase';
            _wcAddGrudge(npc, { silent:true, noExpire:true, deferSave:true });
        } else if (npc.privateEmotion >= WC_EMOTION_BOND_REQ) {
            npc.privateEmotion = WC_EMOTION_BOND_REQ;
            npc.privateEmotionOutcome = 'bond';
            npc.pinned = true;
            out.outcome = 'bond';
            _wcPrivatePush(npc, 'system', '💖 好感達 100 成為滿載摯友！已自動開啟⭐保護鎖，享交易 85 折與最高等級每日回禮！');
            let roll = (typeof lootRng === 'function') ? lootRng('wc-private-gift') : Math.random();
            if (roll < WC_PRIVATE_BOND_GIFT_CHANCE) out.gift = _wcPrivateGrantGift(npc);
        }
    }

    // 2. 仇恨值與血盟外交連動
    if (Math.abs(hatDelta) >= 3) {
        let beforeHat = Math.max(0, Math.min(100, Math.round(Number(npc.privateHatred) || 0)));
        npc.privateHatred = Math.max(0, Math.min(100, beforeHat + hatDelta));
        out.hatredDelta = npc.privateHatred - beforeHat;
        if (npc.clanId && typeof npcClanAdjustHatred === 'function') {
            let clanDelta = hatDelta > 0 ? (hatDelta >= 12 ? 2 : 1) : -1;
            npcClanAdjustHatred(npc.clanId, clanDelta);
        }
        if (beforeHat < 50 && npc.privateHatred >= 50 && npc.privateEmotionOutcome !== 'bond')
            out.grudgeAdded = _wcAddGrudge(npc, { silent:true, deferSave:true });
        if (hatDelta < 0 && npc.privateHatred === 0)
            out.grudgeReleased = _wcPrivateRemoveWorldGrudge(npc);
    }
    return out;
}

// 🤖 v3.9.6 Gemini 私聊交易輔助動作組裝（所有買賣皆驗證即時貨架，不允許 AI 憑空生裝或跳過確認扣款）
function _wcBuildAiTradeActions(npc, aiRes, status) {
    let result = { actions: [], autoHaggleTarget: null, systemNote: '' };
    if (!npc || !aiRes || !aiRes.action || aiRes.action === 'none') return result;
    let act = aiRes.action;
    if (act === 'open_gift') {
        result.actions.push({ kind: 'open_gift', idx: -1, itemId: '', bonus: 0, label: '🎁 開啟送禮介面' });
        return result;
    }
    let check = _wcCanTradeWithNpc(npc);
    if (!check.ok) {
        result.systemNote = check.reason;
        result.actions.push({ kind: 'open_gift', idx: -1, itemId: '', bonus: 0, label: '🎁 先送禮提升好感' });
        return result;
    }
    _wcEnsureTradeStock(npc, false);
    let stock = Array.isArray(npc.tradeStock) ? npc.tradeStock : [];
    let resolveIdx = (wantHaggleable) => {
        let reqIdx = Math.round(Number(aiRes.itemIndex));
        if (reqIdx >= 0 && reqIdx < stock.length && stock[reqIdx] && stock[reqIdx].cnt > 0) {
            if (!wantHaggleable || (!stock[reqIdx].haggleLocked && (stock[reqIdx].haggles || 0) < 2)) return reqIdx;
        }
        for (let i = 0; i < stock.length; i++) {
            let s = stock[i];
            if (!s || s.cnt <= 0) continue;
            if (!wantHaggleable || (!s.haggleLocked && (s.haggles || 0) < 2)) return i;
        }
        return -1;
    };
    if (act === 'open_trade') {
        _wcPrivatePanelMode = 'trade';
        result.actions.push({ kind: 'open_trade', idx: -1, itemId: '', bonus: 0, label: '🤝 查看交易貨架' });
        return result;
    }
    if (act === 'haggle') {
        let idx = resolveIdx(true);
        if (idx < 0) {
            result.systemNote = '目前貨架商品都已談到底價或售罄，點「交易」可查看最新貨架。';
            result.actions.push({ kind: 'open_trade', idx: -1, itemId: '', bonus: 0, label: '🤝 查看交易貨架' });
            return result;
        }
        let s = stock[idx];
        let bonus = Math.max(0, Math.min(15, Math.round(Number(aiRes.persuasionBonus) || 0)));
        if (status && status.autoHaggle) {
            result.autoHaggleTarget = { idx: idx, bonus: bonus };
            return result;
        }
        let nm = _wcFormatItemLabel(s);
        result.actions.push({
            kind: 'haggle', idx: idx, itemId: s.id, bonus: bonus, cls: 'haggle',
            label: `💬 趁勢殺價：${nm}${bonus > 0 ? `（口才 +${bonus}%）` : ''}`
        });
        result.actions.push({ kind: 'open_trade', idx: -1, itemId: '', bonus: 0, label: '🤝 查看貨架' });
        return result;
    }
    if (act === 'buy') {
        let idx = resolveIdx(false);
        if (idx < 0) {
            result.actions.push({ kind: 'open_trade', idx: -1, itemId: '', bonus: 0, label: '🤝 查看交易貨架' });
            return result;
        }
        let s = stock[idx];
        let nm = _wcFormatItemLabel(s);
        result.actions.push({
            kind: 'buy', idx: idx, itemId: s.id, bonus: 0, cls: 'buy',
            label: `💰 確認購買：${nm}（${Number(s.price || 0).toLocaleString()} 金）`
        });
        result.actions.push({
            kind: 'barter', idx: idx, itemId: s.id, bonus: 0, cls: 'barter',
            label: '🔄 改用以物易物'
        });
        return result;
    }
    if (act === 'barter') {
        let idx = resolveIdx(false);
        if (idx < 0) {
            result.actions.push({ kind: 'open_trade', idx: -1, itemId: '', bonus: 0, label: '🤝 查看交易貨架' });
            return result;
        }
        let s = stock[idx];
        let nm = _wcFormatItemLabel(s);
        result.actions.push({
            kind: 'barter', idx: idx, itemId: s.id, bonus: 0, cls: 'barter',
            label: `🔄 開啟以物易物：${nm}`
        });
        return result;
    }
    return result;
}

function worldChannelPrivateAiAction(kind, idx, expectedItemId, bonusChance) {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    if (!npc || _wcPrivatePendingIds[id]) return false;
    if (kind === 'open_gift') { worldChannelPrivateSetPanel('gift'); return true; }
    if (kind === 'open_trade') { worldChannelPrivateSetPanel('trade'); return true; }
    let check = _wcCanTradeWithNpc(npc);
    if (!check.ok) {
        _wcPrivatePush(npc, 'system', check.reason);
        _wcPrivateRender();
        return false;
    }
    let s = Array.isArray(npc.tradeStock) ? npc.tradeStock[idx] : null;
    if (!s || s.cnt <= 0 || (expectedItemId && s.id !== expectedItemId)) {
        _wcPrivatePush(npc, 'system', '該商品已售罄或貨架已更新，請點「🤝 交易」查看最新商品。');
        _wcPrivateRender();
        return false;
    }
    if (kind === 'haggle') return worldChannelPrivateHaggle(idx, { bonusChance: Number(bonusChance) || 0 });
    if (kind === 'buy') return worldChannelPrivateBuy(idx);
    if (kind === 'barter') { worldChannelPrivateOpenBarter(idx); return true; }
    return false;
}

function _wcRenderProfileDrawerHtml(npc) {
    let prof = _wcEnsureNpcProfile(npc, false);
    let lv = _wcNpcEstimatedLevel(npc);
    let clsName = _wcClsName(npc.cls);
    let personaName = WC_PERSONA_LABELS[npc.persona] || '冒險者';
    let mems = Array.isArray(npc.memoryNotes) ? npc.memoryNotes : [];
    let memHtml = mems.length
        ? mems.map((m, i) =>
            `<div class="wc-memory-row">` +
                `<span class="wc-memory-tag ${m.source === 'event' ? 'event' : 'ai'}">${m.source === 'event' ? '經歷' : '記憶'}</span>` +
                `<span class="wc-memory-text">${_wcEsc(m.text)}</span>` +
                `<button type="button" class="wc-memory-del" onclick="worldChannelPrivateDeleteMemory(${i})" title="忘記這條記憶">×</button>` +
            `</div>`
        ).join('')
        : `<div class="wc-memory-empty">目前尚無長期記憶。聊到目標、約定、送禮或買賣後，對方會自動記住你們之間的事！</div>`;
    return `<div class="wc-private-drawer">` +
        `<div class="wc-drawer-head">` +
            `<span>📋 ${_wcEsc(npc.name)} 的活人檔案與記憶（${mems.length}/${WC_NPC_MEMORY_MAX}）</span>` +
            `<div class="flex items-center gap-1.5">` +
                `<button type="button" class="wc-drawer-mini-btn" onclick="worldChannelPrivateRefreshStatus()" title="更新對方此刻在亞丁大陸的動態近況">🔄 探聽近況</button>` +
                `<button type="button" class="wc-drawer-mini-btn" onclick="worldChannelPrivateSetPanel('chat')">收合</button>` +
            `</div>` +
        `</div>` +
        `<div class="wc-drawer-list">` +
            `<div class="wc-profile-card">` +
                `<div class="wc-profile-grid">` +
                    `<div><span class="wc-pf-k">職業等級：</span><span class="wc-pf-v">Lv.${lv} ${_wcEsc(clsName)}（${_wcEsc(personaName)}）</span></div>` +
                    `<div><span class="wc-pf-k">常駐練功：</span><span class="wc-pf-v">${_wcEsc(prof.homeSpot)}</span></div>` +
                    `<div><span class="wc-pf-k">目前目標：</span><span class="wc-pf-v text-amber-200">${_wcEsc(prof.goal)}</span></div>` +
                    `<div><span class="wc-pf-k">遊戲嗜好：</span><span class="wc-pf-v">${_wcEsc(prof.hobby)}</span></div>` +
                    `<div><span class="wc-pf-k">說話風格：</span><span class="wc-pf-v">${_wcEsc(prof.quirk)}</span></div>` +
                    `<div><span class="wc-pf-k">此刻近況：</span><span class="wc-pf-v text-cyan-200">${_wcEsc(prof.statusText)}</span></div>` +
                `</div>` +
            `</div>` +
            `<div class="wc-memory-box">` +
                `<div class="wc-memory-title">🧠 對方記住關於你的事（對話時 AI 會自然提起）</div>` +
                `<div class="wc-memory-list">${memHtml}</div>` +
            `</div>` +
        `</div>` +
    `</div>`;
}
function worldChannelPrivateDeleteMemory(idx) {
    let npc = _wcNpcs[_wcPrivateActiveId];
    if (!npc || !Array.isArray(npc.memoryNotes)) return false;
    if (idx < 0 || idx >= npc.memoryNotes.length) return false;
    npc.memoryNotes.splice(idx, 1);
    socialRememberNpc(npc);
    _wcPrivateRender();
    return true;
}
function worldChannelPrivateRefreshStatus() {
    let npc = _wcNpcs[_wcPrivateActiveId];
    if (!npc) return false;
    _wcEnsureNpcProfile(npc, true);
    socialRememberNpc(npc);
    _wcPrivateRender();
    return true;
}

function _wcPrivateRender() {
    if (typeof _deferItemTransactionEffect === 'function' && _deferItemTransactionEffect(_wcPrivateRender, [])) return;
    let dialog = document.getElementById('world-channel-private-dialog');
    let npc = _wcNpcs[_wcPrivateActiveId];
    if (!dialog || !npc) return;
    let prof = _wcEnsureNpcProfile(npc, false);
    let memCount = Array.isArray(npc.memoryNotes) ? npc.memoryNotes.length : 0;
    let clan = npc.clanName ? `［${npc.clanLeader ? '盟主・' : ''}${_wcEsc(npc.clanName)}］` : '無血盟';
    let messages = Array.isArray(npc.privateMessages) ? npc.privateMessages : [];
    let pending = !!_wcPrivatePendingIds[_wcPrivateActiveId];
    let isProtected = _wcIsProtectedContact(npc);
    let isBond = npc.privateEmotionOutcome === 'bond' || (Number(npc.privateEmotion) || 0) >= WC_EMOTION_BOND_REQ;
    let canReturn = _wcCanClaimNpcReturnGift(npc);
    let returnCd = Math.max(0, (npc.lastReturnGiftAt || 0) + WC_RETURN_GIFT_COOLDOWN_MS - Date.now());
    let dailyGift = _wcGetDailyReturnGiftState();
    let returnReady = canReturn && returnCd <= 0 && dailyGift.remain > 0;
    let playerGiftCd = npc.privateEmotionOutcome === 'chase' ? 0 : Math.max(0, (npc.lastPlayerGiftAt || 0) + WC_PLAYER_GIFT_COOLDOWN_MS - Date.now());
    let aiLang = (typeof window !== 'undefined') ? window.idleLineageNpcLanguage : null;
    let aiSt = null;
    try { aiSt = aiLang && typeof aiLang.getStatus === 'function' ? aiLang.getStatus() : null; } catch (e) {}
    let aiOn = !!(aiSt && aiSt.enabled);
    let aiBadge = (aiSt && aiSt.provider === 'gemini')
        ? `<button type="button" class="wc-ai-badge ${aiOn ? '' : 'off'}" onclick="try{openNpcAiSettingsFromChat()}catch(e){}" title="${aiOn ? ('Gemini AI 已啟用' + (aiSt.lastModel ? ('・上次模型：' + aiSt.lastModel) : '') + '（點此調整設定）') : '目前為離線詞庫（點此設定 Google AI Studio API Key 啟用 AI 對話）'}">${aiOn ? '🤖 Gemini AI' : '🤖 離線模式'}</button>`
        : '';
    let statusStrip = (prof && prof.statusText)
        ? `<div class="wc-private-status-line" title="對方此刻的亞丁近況（點下方『檔案』可看完整檔案與長期記憶）">📍 Lv.${_wcNpcEstimatedLevel(npc)} ${_wcEsc(_wcClsName(npc.cls))}・${_wcEsc(prof.statusText)}</div>`
        : '';
    let diplomacy = npc.clanLeader && npc.clanId
        ? `<div class="flex gap-2 px-3 pb-2">
            <button type="button" class="btn flex-1 py-1.5 text-xs font-bold bg-emerald-900 hover:bg-emerald-800 border-emerald-600 text-emerald-100" ${pending ? 'disabled' : ''} onclick="worldChannelPrivateDiplomacy('peace')">談和</button>
            <button type="button" class="btn flex-1 py-1.5 text-xs font-bold bg-red-950 hover:bg-red-900 border-red-700 text-red-100" ${pending ? 'disabled' : ''} onclick="worldChannelPrivateDiplomacy('taunt')">嘲諷</button>
        </div>`
        : '';
    let toolbar = `<div class="wc-private-toolbar">
        <button type="button" class="wc-tool-btn ${_wcPrivatePanelMode === 'gift' ? 'active' : ''}" ${pending ? 'disabled' : ''} onclick="worldChannelPrivateSetPanel('gift')">${playerGiftCd > 0 ? '🎁 ' + _wcFormatCooldown(playerGiftCd) : '🎁 送禮'}</button>
        <button type="button" class="wc-tool-btn ${(_wcPrivatePanelMode === 'trade' || _wcPrivatePanelMode === 'barter') ? 'active' : ''}" ${pending ? 'disabled' : ''} onclick="worldChannelPrivateSetPanel('trade')">🤝 交易</button>
        <button type="button" class="wc-tool-btn ${_wcPrivatePanelMode === 'profile' ? 'active' : ''}" ${pending ? 'disabled' : ''} onclick="worldChannelPrivateSetPanel('profile')" title="查看 NPC 活人檔案、近況與對你的長期記憶">📋 檔案${memCount ? `(${memCount})` : ''}</button>
        ${canReturn
            ? `<button type="button" class="wc-tool-btn wc-tool-return ${returnReady ? 'ready' : ''}" ${pending || !returnReady ? 'disabled' : ''} title="每位 NPC 24 小時 1 次・今日全 NPC 剩餘 ${dailyGift.remain}/${WC_DAILY_RETURN_GIFT_CAP} 次" onclick="worldChannelPrivateClaimReturnGift()">${returnReady ? `🎉 領回禮(${dailyGift.remain}/${WC_DAILY_RETURN_GIFT_CAP})` : (dailyGift.remain <= 0 ? `今日已滿(${WC_DAILY_RETURN_GIFT_CAP}/${WC_DAILY_RETURN_GIFT_CAP})` : '⏳ ' + _wcFormatCooldown(returnCd))}</button>`
            : `<button type="button" class="wc-tool-btn" disabled title="好感達 +${WC_EMOTION_FRIEND_REQ} 成為好友後解鎖每日回禮（每 NPC 24 小時 1 次・全域每日限 ${WC_DAILY_RETURN_GIFT_CAP} 次）">🔒 回禮(+${WC_EMOTION_FRIEND_REQ})</button>`}
    </div>`;
    let drawer = '';
    if (_wcPrivatePanelMode === 'gift') drawer = _wcRenderGiftPanelHtml(npc);
    else if (_wcPrivatePanelMode === 'trade') drawer = _wcRenderTradePanelHtml(npc);
    else if (_wcPrivatePanelMode === 'barter') drawer = _wcRenderBarterPanelHtml(npc);
    else if (_wcPrivatePanelMode === 'profile') drawer = _wcRenderProfileDrawerHtml(npc);
    dialog.innerHTML =
        `<div class="wc-private-header">` +
            `<div class="min-w-0">` +
                `<div class="wc-private-title">私訊 ${_wcStaticNameHtml(npc.name, npc.alignmentValue)}</div>` +
                `<div class="wc-private-meta"><span class="wc-private-clan">${clan}</span> ${_wcRelationshipBadgeHtml(npc)} ${aiBadge}</div>` +
                statusStrip +
            `</div>` +
            `<div class="wc-private-header-actions">` +
                `<button type="button" class="wc-private-pin ${isProtected ? 'pinned' : ''}" onclick="worldChannelPrivateTogglePin()" title="${isProtected ? '已受保護：不會因名單上限消失（點此切換釘選）' : '釘選此聯絡人：永久保護不因上限消失'}">${npc.pinned ? '⭐ 已釘選' : (isBond ? '💖 自動保護' : '☆ 釘選')}</button>` +
                `<button type="button" class="wc-private-close" title="關閉" aria-label="關閉">×</button>` +
            `</div>` +
        `</div>` +
        `<div class="wc-private-messages">` +
            messages.map(entry => {
                let role = entry.role === 'player' ? 'player' : (entry.role === 'system' ? 'system' : 'npc');
                let label = role === 'player' ? '你' : (role === 'npc' ? _wcEsc(npc.name) : '');
                let actsHtml = '';
                if (role === 'npc' && Array.isArray(entry.actions) && entry.actions.length) {
                    actsHtml = `<div class="wc-ai-actions">` + entry.actions.map(a => {
                        let k = _wcEsc(a.kind || 'open_trade');
                        let iIdx = Math.round(Number(a.idx));
                        if (!Number.isFinite(iIdx)) iIdx = -1;
                        let itemId = _wcEsc(a.itemId || '');
                        let bns = Math.max(0, Math.min(15, Math.round(Number(a.bonus) || 0)));
                        let cls = a.cls ? (' ' + _wcEsc(a.cls)) : '';
                        return `<button type="button" class="wc-ai-action-btn${cls}" ${pending ? 'disabled' : ''} onclick="worldChannelPrivateAiAction('${k}',${iIdx},'${itemId}',${bns})">${_wcEsc(a.label || '執行')}</button>`;
                    }).join('') + `</div>`;
                }
                return `<div class="wc-private-message wc-private-${role}">${label ? `<div class="wc-private-speaker">${label}</div>` : ''}<div>${_wcEsc(entry.text)}</div>${actsHtml}</div>`;
            }).join('') +
            (pending ? `<div class="wc-private-message wc-private-npc wc-private-pending"><div class="wc-private-speaker">${_wcEsc(npc.name)}</div><div>……</div></div>` : '') +
        `</div>` +
        drawer +
        `<div class="wc-private-footer">` +
            diplomacy +
            toolbar +
            `<form class="wc-private-compose">` +
                `<input type="text" maxlength="120" autocomplete="off" placeholder="${aiOn ? '輸入私訊（可直接聊天、問貨、口頭殺價或喊買）……' : '輸入私訊……'}" ${pending ? 'disabled' : ''}>` +
                `<button type="submit" ${pending ? 'disabled' : ''}>送出</button>` +
            `</form>` +
        `</div>`;
    dialog.querySelector('.wc-private-close').addEventListener('click', worldChannelPrivateClose);
    dialog.querySelector('.wc-private-compose').addEventListener('submit', function(e) {
        e.preventDefault();
        let input = this.querySelector('input');
        worldChannelPrivateSend(input && input.value);
    });
    let messageBox = dialog.querySelector('.wc-private-messages');
    if (messageBox) messageBox.scrollTop = messageBox.scrollHeight;
    if (_wcPrivatePanelMode === 'chat') {
        let input = dialog.querySelector('.wc-private-compose input');
        if (input && !input.disabled) input.focus();
    }
}
function worldChannelPrivateChat(id) {
    let npc = _wcNpcs[id];
    worldChannelCloseMenu();
    if (!npc) { logWorld('<span class="wc-sys">這個人已經下線了。</span>'); return; }
    if (npc.blocked) { _wcBlockedNotice(); return; }
    _wcPrivateActiveId = id;
    _wcPrivatePanelMode = 'chat';
    _wcPrivateBarterIdx = -1;
    if (!Array.isArray(npc.privateMessages) || !npc.privateMessages.length)
        _wcPrivatePush(npc, 'npc', _wcPick(WC_PRIVATE_OPENERS[npc.persona] || WC_PRIVATE_OPENERS.helpful));
    socialRememberNpc(npc);
    let overlay = document.getElementById('world-channel-private-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'world-channel-private-overlay';
        overlay.className = 'wc-private-overlay';
        overlay.innerHTML = `<section id="world-channel-private-dialog" class="wc-private-dialog" role="dialog" aria-modal="true"></section>`;
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) worldChannelPrivateClose();
        });
        document.body.appendChild(overlay);
    }
    _wcPrivateRender();
}
function worldChannelPrivateClose() {
    let npc = _wcNpcs[_wcPrivateActiveId];
    if (npc) socialRememberNpc(npc);
    let overlay = document.getElementById('world-channel-private-overlay');
    if (overlay) overlay.remove();
    _wcPrivateActiveId = null;
    _wcPrivatePanelMode = 'chat';
    _wcPrivateBarterIdx = -1;
}
function worldChannelPrivateSend(rawMessage) {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    let message = String(rawMessage || '').trim();
    if (!npc || !message || _wcPrivatePendingIds[id]) return;
    if (npc.blocked) { worldChannelPrivateClose(); _wcBlockedNotice(); return; }

    _wcPrivatePush(npc, 'player', message);
    let privateHistory = _wcPrivatePrompt(npc);
    let privateTopicMessage = _wcPrivateContinuationTopic(npc, message);
    let grounded = _wcLooksLikeGameQuestion(privateTopicMessage);
    let language = (typeof window !== 'undefined') ? window.idleLineageNpcLanguage : null;
    let langStatus = null;
    let enabled = false;
    try {
        langStatus = (language && typeof language.getStatus === 'function') ? language.getStatus() : null;
        enabled = !!(langStatus && langStatus.enabled && (typeof language.privateTurn === 'function' || typeof language.rewrite === 'function'));
    } catch (e) {}

    let runLocalOfflineTurn = function () {
        let impact = _wcPrivateApplyImpact(npc, message);
        _wcPrivateApplyEmotion(npc, message);
        let fallback = _wcPrivateFallback(npc, message, impact.mood);
        _wcPrivatePush(npc, 'npc', fallback);
        socialRememberNpc(npc);
        _wcPrivateRender();
    };

    if (!enabled) {
        runLocalOfflineTurn();
        return;
    }

    // 🤖 結構化 Gemini 私聊路徑（自然語氣好感＋仇恨判定＋貨架交易／殺價輔助；失敗自動無縫退回本地規則）
    if (typeof language.privateTurn === 'function') {
        let tradeCheck = _wcCanTradeWithNpc(npc);
        if (tradeCheck.ok) _wcEnsureTradeStock(npc, false);
        let stockSummary = (tradeCheck.ok && Array.isArray(npc.tradeStock))
            ? npc.tradeStock.map((s, idx) => s && s.cnt > 0 ? ({
                idx: idx,
                name: _wcFormatItemLabel(s),
                cnt: s.cnt,
                price: s.price,
                haggles: s.haggles || 0,
                haggleLocked: !!s.haggleLocked
            }) : null).filter(Boolean)
            : [];
        let previewFallback = _wcPrivateFallback(npc, message, 'neutral');
        let attitude = npc.privateEmotionOutcome === 'chase'
            ? '敵視（追殺鎖定）'
            : (npc.privateEmotionOutcome === 'bond' ? '摯友（友好鎖定）' : (npc.privateHatred >= 50 ? '敵視' : (npc.privateHatred >= 20 ? '不滿' : '普通')));

        socialRememberNpc(npc);
        let session = _wcSession, owner = player;
        let current = () => session === _wcSession && owner === player;
        _wcPrivatePendingIds[id] = true;
        _wcPrivateRender();

        try {
            let prof = _wcEnsureNpcProfile(npc, false);
            let memTexts = Array.isArray(npc.memoryNotes) ? npc.memoryNotes.map(m => m && m.text).filter(Boolean) : [];
            let awareness = _wcBuildPlayerAwareness();
            Promise.resolve(language.privateTurn({
                npcName: npc.name,
                npcLv: _wcNpcEstimatedLevel(npc),
                npcCls: _wcClsName(npc.cls),
                persona: WC_PERSONA_LABELS[npc.persona] || npc.persona || '熱心玩家',
                attitude: attitude,
                emotion: npc.privateEmotion || 0,
                hatred: npc.privateHatred || 0,
                outcome: npc.privateEmotionOutcome || '',
                clanName: npc.clanName || '',
                profile: prof,
                memoryNotes: memTexts,
                awareness: awareness,
                playerLv: _wcMyLv(),
                playerCls: _wcClsName(_wcMyCls()),
                playerGold: (typeof player !== 'undefined' && player) ? (player.gold || 0) : 0,
                canTrade: tradeCheck.ok,
                tradeBlockReason: tradeCheck.reason || '',
                stock: stockSummary,
                history: privateHistory,
                currentMessage: message,
                grounded: grounded,
                fallback: previewFallback
            }, 15000)).then(function (aiRes) {
                if (!current()) return;
                delete _wcPrivatePendingIds[id];
                if (!aiRes || !aiRes.reply) {
                    runLocalOfflineTurn();
                    return;
                }
                let emoResult = _wcPrivateApplyAiEmotionAndHatred(npc, message, aiRes);
                if (emoResult.outcome === 'bond') _wcAddNpcMemory(npc, '透過聊天成為了生死摯友', 'event');
                let savedMem = (aiRes.remember && !emoResult.spamBlocked) ? _wcAddNpcMemory(npc, aiRes.remember, 'ai') : null;
                let actBundle = _wcBuildAiTradeActions(npc, aiRes, langStatus);
                _wcPrivatePush(npc, 'npc', aiRes.reply, { actions: actBundle.actions, aiModel: aiRes.modelUsed });
                if (emoResult.emotionDelta !== 0 && !emoResult.outcome) {
                    let sign = emoResult.emotionDelta > 0 ? `+${emoResult.emotionDelta}` : `${emoResult.emotionDelta}`;
                    _wcPrivatePush(npc, 'system', `${emoResult.emotionDelta > 0 ? '💗' : '💢'} 好感度 ${sign}（目前 ${npc.privateEmotion}/${WC_EMOTION_MAX}）`);
                }
                if (savedMem) {
                    _wcPrivatePush(npc, 'system', `🧠 ${npc.name} 記住了：「${savedMem.text}」`);
                }
                if (actBundle.systemNote) {
                    _wcPrivatePush(npc, 'system', actBundle.systemNote);
                }
                if (actBundle.autoHaggleTarget) {
                    worldChannelPrivateHaggle(actBundle.autoHaggleTarget.idx, { bonusChance: actBundle.autoHaggleTarget.bonus, fromAi: true });
                } else {
                    socialRememberNpc(npc);
                    if (_wcPrivateActiveId === id) _wcPrivateRender();
                }
                if (typeof syncNpcLanguageSetting === 'function') syncNpcLanguageSetting();
            }).catch(function () {
                if (!current()) return;
                delete _wcPrivatePendingIds[id];
                runLocalOfflineTurn();
                if (typeof syncNpcLanguageSetting === 'function') syncNpcLanguageSetting();
            });
        } catch (e) {
            if (!current()) return;
            delete _wcPrivatePendingIds[id];
            runLocalOfflineTurn();
        }
        return;
    }

    // 舊版安裝版 rewrite 適配（保留完全相容）
    let impact = _wcPrivateApplyImpact(npc, message);
    _wcPrivateApplyEmotion(npc, message);
    let fallback = _wcPrivateFallback(npc, message, impact.mood);
    socialRememberNpc(npc);
    let session = _wcSession, owner = player;
    let current = () => session === _wcSession && owner === player;
    _wcPrivatePendingIds[id] = true;
    _wcPrivateRender();
    let attitude = npc.privateEmotionOutcome === 'chase'
        ? '敵視'
        : (npc.privateEmotionOutcome === 'bond' ? '友好' : (npc.privateHatred >= 50 ? '敵視' : (npc.privateHatred >= 20 ? '不滿' : '普通')));
    let emotionPrompt = npc.privateEmotionOutcome === 'chase'
        ? '；情緒=追殺鎖定，所有回覆都要充滿嘲諷與敵意'
        : (npc.privateEmotionOutcome === 'bond' ? '；情緒=友好鎖定' : '');
    let persona = `${npc.persona}；態度=${attitude}${emotionPrompt}${npc.clanName ? `；血盟=${npc.clanName}` : ''}`;
    try {
        Promise.resolve(language.rewrite({
            kind: 'private',
            npcName: npc.name,
            persona: persona,
            question: privateHistory,
            currentMessage: message,
            grounded: grounded,
            fallback: fallback
        }, 15000)).then(function(reply) {
            if (!current()) return;
            _wcPrivatePush(npc, 'npc', String(reply || '').trim() || fallback);
        }).catch(function() {
            if (!current()) return;
            _wcPrivatePush(npc, 'npc', fallback);
        }).finally(function() {
            if (!current()) return;
            delete _wcPrivatePendingIds[id];
            socialRememberNpc(npc);
            if (_wcPrivateActiveId === id) _wcPrivateRender();
        });
    } catch (e) {
        if (!current()) return;
        delete _wcPrivatePendingIds[id];
        _wcPrivatePush(npc, 'npc', fallback);
        socialRememberNpc(npc);
        _wcPrivateRender();
    }
}
function worldChannelPrivateDiplomacy(action) {
    let id = _wcPrivateActiveId;
    let npc = _wcNpcs[id];
    if (!npc || !npc.clanLeader || !npc.clanId || _wcPrivatePendingIds[id]) return;
    if (typeof npcClanPrivateDiplomacy !== 'function') {
        _wcPrivatePush(npc, 'system', '目前無法與對方血盟交涉。');
        _wcPrivateRender();
        return;
    }
    _wcPrivatePush(npc, 'player', action === 'taunt' ? '你們血盟也不過如此，有本事就繼續來。' : '我們談談停戰吧，沒必要繼續把仇恨拉高。');
    let result = npcClanPrivateDiplomacy(npc.clanId, action, player);
    if (!result || !result.ok) {
        _wcPrivatePush(npc, 'system', result && result.error ? result.error : '對方拒絕回應。');
    } else {
        _wcPrivatePush(npc, 'npc', result.reply || (action === 'taunt' ? '我記住了。' : '我會考慮。'));
        if (action === 'taunt' || result.raised)
            _wcPrivatePush(npc, 'system', '這次交涉讓對方血盟更加敵視我方。');
        else if (result.accepted)
            _wcPrivatePush(npc, 'system', '對方接受了談和態度，血盟仇恨有所降低。');
        else
            _wcPrivatePush(npc, 'system', '對方暫時不接受談和，但仇恨沒有繼續升高。');
    }
    socialRememberNpc(npc);
    if (typeof renderClanTab === 'function') renderClanTab();
    _wcPrivateRender();
}

const WC_TAUNT_OUT = ['你這種等級也敢教人？', '講得好像你很懂一樣。', '嘴巴閉上會比較有幫助。', '你回的這什麼廢話。', '沒料就不要出來丟臉。'];
const WC_TAUNT_BACK = {
    helpful: ['好心被雷親，那你自己查吧。', '算了，我不該回你的。', '下次不會再回答你了。'],
    veteran: ['小朋友，等你練到我這等級再說。', '我玩的時候你還在新兵村。', '嘴很硬喔，城外見。'],
    sarcastic: ['哈，被說中了才生氣？', '你這反應也太好猜了。', '繼續氣，我看戲。'],
    newbie: ['對不起啦……我只是想幫忙。', '嗚，我不說話了。', '你兇什麼啦。'],
    trader: ['嘴砲不能換金幣，兄弟。', '有本事拿貨出來說話。', '不買不賣就別佔頻道。']
};
const WC_THANK_OUT = ['感謝大大，受教了。', '謝啦，這下清楚多了。', '太感謝了，我去試試。', '感恩，之前一直卡在這。'];
const WC_THANK_BACK = {
    helpful: ['不會啦，互相幫忙。', '客氣了，有問題再問。', '祝你順利。'],
    veteran: ['嗯，記得就好。', '不用謝，當年也有人這樣教我。', '別死太多次就行。'],
    sarcastic: ['算你識相。', '難得有人會道謝，收下了。', '嗯哼，不客氣。'],
    newbie: ['欸？我說對了嗎？太好了！', '不…不用謝我啦。', '我也是聽來的而已。'],
    trader: ['免費的建議就這樣，要裝備再找我。', '不客氣，記得來光顧。', '好說。']
};

function worldChannelTaunt(id) {
    let npc = _wcNpcs[id];
    worldChannelCloseMenu();
    if (!npc) { logWorld('<span class="wc-sys">這個人已經下線了。</span>'); return; }
    if (npc.blocked) { _wcBlockedNotice(); return; }
    let nameHtml = _wcStaticNameHtml(npc.name, npc.alignmentValue);
    logWorld(`<span class="wander-chat-out"><span class="wander-chat-arrow">-&gt;</span> <span class="wander-chat-target">[${nameHtml}]</span> ${_wcEsc(_wcPick(WC_TAUNT_OUT))}</span>`);
    let back = WC_TAUNT_BACK[npc.persona] || WC_TAUNT_BACK.helpful;
    logWorld(`<span class="wander-chat-in"><span class="wander-chat-speaker">[${nameHtml}]</span> ${_wcEsc(_wcPick(back))}</span>`);
    npc.taunted = true;
    if (Math.random() < _wcTauntChaseChance(npc)) {
        _wcAddGrudge(npc);
        _wcRemoveNpcMessages(id);
        delete _wcNpcs[id];
    } else if (Math.random() < 0.2) {
        npc.blocked = true;
        _wcBlockedNotice();
    }
}
function worldChannelThank(id) {
    let npc = _wcNpcs[id];
    worldChannelCloseMenu();
    if (!npc) { logWorld('<span class="wc-sys">這個人已經下線了。</span>'); return; }
    if (npc.blocked) { _wcBlockedNotice(); return; }
    let nameHtml = _wcStaticNameHtml(npc.name, npc.alignmentValue);
    if (npc.thanked) { logWorld(`<span class="wc-sys">你已經謝過 ${nameHtml} 了。</span>`); return; }
    npc.thanked = true;
    logWorld(`<span class="wander-chat-out"><span class="wander-chat-arrow">-&gt;</span> <span class="wander-chat-target">[${nameHtml}]</span> ${_wcEsc(_wcPick(WC_THANK_OUT))}</span>`);
    let back = WC_THANK_BACK[npc.persona] || WC_THANK_BACK.helpful;
    logWorld(`<span class="wander-chat-in"><span class="wander-chat-speaker">[${nameHtml}]</span> ${_wcEsc(_wcPick(back))}</span>`);
    // 被感謝的世界頻道 NPC 若原本記仇 → 消氣；只移除本系統建立的追殺，避免誤刪同名拍賣/PVP NPC。
    try {
        if (npc.privateEmotionOutcome !== 'chase' && Array.isArray(player.trollPlayers)) {
            let removed = false;
            player.trollPlayers = player.trollPlayers.filter(t => {
                let isWorldGrudge = t && t.n === npc.name && (t.source === 'worldChannel' || t.wcGrudge);
                if (isWorldGrudge) removed = true;
                return !isWorldGrudge;
            });
            if (!removed) return;
            if (typeof pvpReleaseAlignLock === 'function') pvpReleaseAlignLock(npc.name);   // 🔒 v3.6.81 消氣＝判定不會再追殺 → 解除性向值鎖（宣戰凍結者不解）
            logWorld(`<span class="wc-sys">${nameHtml} 好像沒那麼氣了。</span>`);
            if (typeof saveGame === 'function') saveGame();
        }
    } catch (e) {}
}
// 記仇：寫進白目玩家名單（結構比照 js/24 _startWandererChase：n／avatar／alignmentValue／until）
function _wcAddGrudge(npc, opts) {
    opts = opts || {};
    try {
        if (typeof player === 'undefined' || !player || !player.cls) return false;
        if (!Array.isArray(player.trollPlayers)) player.trollPlayers = [];
        let existing = player.trollPlayers.find(t => t && t.n === npc.name);
        if (existing) {
            if (opts.noExpire) {
                existing.noExpire = true;
                existing.until = Number.MAX_SAFE_INTEGER;
                existing.source = existing.source || 'worldChannel';
                existing.wcGrudge = true;
                if (!opts.deferSave && typeof saveGame === 'function') saveGame();
            }
            return false;
        }
        let male = Math.random() < 0.5;
        let avatarByCls = { royal: male ? '王子' : '公主', knight: male ? '男騎士' : '女騎士', mage: male ? '男法師' : '女法師',
            elf: male ? '男妖精' : '女妖精', dark: male ? '男黑暗妖精' : '女黑暗妖精', dragon: male ? '男龍騎士' : '女龍騎士',
            warrior: male ? '男戰士' : '女戰士', illusion: male ? '男幻術士' : '女幻術士',
            fencer: male ? '男劍士' : '女劍士' };
        let avatar = (typeof TROLL_CLASS_BY_AVATAR !== 'undefined' && TROLL_CLASS_BY_AVATAR[npc.avatar])
            ? npc.avatar
            : (avatarByCls[npc.cls] || (male ? '男戰士' : '女戰士'));
        player.trollPlayers.push({
            n: npc.name,
            avatar: avatar,
            source: 'worldChannel',
            wcGrudge: true,
            alignmentValue: (typeof pvpLockedAlignment === 'function') ? pvpLockedAlignment(npc.name, npc.alignmentValue) : _wcAlignmentValue(npc.alignmentValue),   // 🔒 v3.6.81 沿用初次發言鎖住的值
            levelOffset: Number.isFinite(Number(npc.levelOffset)) ? Number(npc.levelOffset) : 0,
            clanId: npc.clanId || null,
            clanName: npc.clanName || '',
            clanLeader: !!npc.clanLeader,
            noExpire: !!opts.noExpire,
            until: opts.noExpire ? Number.MAX_SAFE_INTEGER : (Date.now() + 2 * 60 * 60 * 1000)
        });
        if (!opts.silent) logWorld(`<span class="text-rose-400 font-bold">[${_wcStaticNameHtml(npc.name, npc.alignmentValue)}] 惡狠狠地記住了你……</span>`);
        if (!opts.deferSave && typeof saveGame === 'function') saveGame();
        return true;
    } catch (e) { return false; }
}

// ---- 輸入列：Enter 送出（⚠️ 中文注音組字中的 Enter 是「選字」，必須用 isComposing 擋掉，否則打不出中文）----
(function initWorldInput() {
    function bind() {
        let el = document.getElementById('world-input');
        if (!el) return;
        if (!el._wcBound) {
            el._wcBound = true;
            let composing = false;
            el.addEventListener('compositionstart', function () { composing = true; });
            el.addEventListener('compositionend', function () { composing = false; });
            el.addEventListener('keydown', function (e) {
                if (e.key !== 'Enter') return;
                if (composing || e.isComposing || e.keyCode === 229) return;   // 組字中：交給輸入法選字
                e.preventDefault();
                worldChannelAsk();
            });
        }
        if (typeof initWorldLogLock === 'function') initWorldLogLock();
        if (!_wcIdleTimer) _wcIdleTimer = setInterval(_wcPostIdleChat, 60 * 1000);
        if (typeof syncNpcLanguageSetting === 'function') syncNpcLanguageSetting();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
    else bind();
})();
