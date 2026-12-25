// ===== 📖 v4.61.21 技能欄快速學習（背包／共同倉庫有可用技能書時，技能格顯示「可學」一點即學）=====
// 由 Claude (claude-sonnet-5-6) 規劃撰寫，僅對外暴露 window.QuickLearn
(function () {
    'use strict';

    let busy = false;
    let whCache = null;
    let viewRef = null;
    let viewSig = '';
    let timer = null;
    let lastLearn = { id: null, at: 0 };

    const qty = it => (it.cnt === undefined ? 1 : it.cnt);
    const usableStack = it => !!it && !it.lock && qty(it) > 0;

    function bookSkill(itemId) {
        if (typeof DB === 'undefined' || !DB || !DB.items || !DB.skills) return null;
        const d = DB.items[itemId];
        return d && d.type === 'skillbk' && d.sk && DB.skills[d.sk] ? d.sk : null;
    }

    // 回傳無法學習的原因；可學回傳 ''（「已學過」由呼叫端判斷）
    function blockReason(skId) {
        if (typeof DB === 'undefined' || !DB || !DB.skills) return '技能資料不存在。';
        const sd = DB.skills[skId];
        if (!sd) return '技能資料不存在。';
        const reqLv = skillReqLv(sd, skId);
        if (reqLv === undefined) return `你的職業無法學習「${sd.n}」。`;
        if (player.lv < reqLv) return `等級不足，需要等級 ${reqLv} 才能學習「${sd.n}」。`;
        if (sd.reqEle && player.elfEle !== sd.reqEle) return `屬性不符，無法學習「${sd.n}」。`;
        if (sd.reqEleAny && !player.elfEle) return `尚未選擇屬性，無法學習「${sd.n}」。`;
        if (sd.reqSkill && !player.skills.includes(sd.reqSkill)) {
            const reqName = (DB.skills[sd.reqSkill] && DB.skills[sd.reqSkill].n) || sd.reqSkill;
            return `<span class="text-amber-300">前置技能不足：學習「${sd.n}」前須先學會「${reqName}」。</span>`;
        }
        return '';
    }

    // 唯讀讀取共同倉庫：不改動 js/12-npc-quests.js 的任何快照狀態
    function readWarehouseItems() {
        try {
            if (typeof whKey !== 'function' || typeof _lsGetStrict !== 'function'
                || typeof _lzGetStrict !== 'function' || typeof _whParseTombs !== 'function'
                || typeof normalizeWarehouseData !== 'function') return [];
            const key = whKey();
            const raw = _lsGetStrict(key);
            const rawRm = _lsGetStrict(key + '_rm');
            if (whCache && whCache.key === key && whCache.raw === raw && whCache.rawRm === rawRm) {
                return whCache.items;
            }
            const value = _lzGetStrict(key);
            const tombs = _whParseTombs(_lzGetStrict(key + '_rm'));
            const items = value == null ? [] : normalizeWarehouseData(JSON.parse(value)).items
                .filter(it => !(it.uid != null && tombs[it.uid]));
            whCache = { key: key, raw: raw, rawRm: rawRm, items: items };
            return items;
        } catch (e) {
            return [];
        }
    }

    // { skId: { source: 'inv' | 'wh', itemId } }（背包優先，上鎖書略過）
    function scan() {
        const found = Object.create(null);
        if (typeof player === 'undefined' || !player || !Array.isArray(player.skills)) return found;
        const add = (items, source) => {
            (items || []).forEach(it => {
                if (!usableStack(it)) return;
                const skId = bookSkill(it.id);
                if (!skId || found[skId] || player.skills.includes(skId) || blockReason(skId)) return;
                found[skId] = { source: source, itemId: it.id };
            });
        };
        add(player.inv, 'inv');
        add(readWarehouseItems(), 'wh');
        return found;
    }

    function findForSkill(skId) {
        if (!skId || typeof player === 'undefined' || !player || !Array.isArray(player.skills)) return null;
        if (player.skills.includes(skId) || blockReason(skId)) return null;
        const invHit = (player.inv || []).find(it => usableStack(it) && bookSkill(it.id) === skId);
        if (invHit) return { source: 'inv', itemId: invHit.id };
        const whHit = readWarehouseItems().find(it => usableStack(it) && bookSkill(it.id) === skId);
        if (whHit) return { source: 'wh', itemId: whHit.id };
        return null;
    }

    const signature = found => Object.keys(found).sort().map(id => id + ':' + found[id].source).join('|');

    function persist() {
        try { return typeof saveGame === 'function' ? saveGame() !== false : true; } catch (e) { console.error(e); return false; }
    }

    function removeSkill(skId) {
        const i = player.skills.indexOf(skId);
        if (i >= 0) player.skills.splice(i, 1);
    }

    function learnFromInventory(skId, item) {
        player.skills.push(skId);   // 先加技能：即使 consume 內部存檔，也不會出現「書沒了、技能沒學」
        consume(item);
        if (!persist()) logSys('<span class="text-amber-300">技能已學會，但存檔未成功，請確認儲存空間。</span>');
        return true;
    }

    function refundWarehouse(book) {
        try {
            const w = loadWarehouse();
            if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) return false;
            const same = book.uid != null ? w.items.find(it => it.uid === book.uid) : null;
            if (same) same.cnt = qty(same) + 1;
            else w.items.push(book);   // saveWarehouse 會一併清掉此 uid 的墓碑
            return saveWarehouse(w);
        } catch (e) {
            console.error(e);
            return false;
        }
    }

    function learnFromWarehouse(skId) {
        if (typeof loadWarehouse !== 'function' || typeof saveWarehouse !== 'function') {
            logSys('<span class="text-red-400">倉庫系統尚未就緒，未消耗任何技能書。</span>');
            return false;
        }
        const w = loadWarehouse();
        if (typeof _whLoadOk !== 'undefined' && !_whLoadOk) {
            logSys('<span class="text-red-400">倉庫資料讀取失敗，未消耗任何技能書。</span>');
            return false;
        }
        const idx = w.items.findIndex(it => usableStack(it) && bookSkill(it.id) === skId);
        if (idx < 0) {
            logSys('<span class="text-amber-300">找不到可用的技能書（可能已被取走或上鎖）。</span>');
            return false;
        }
        const stack = w.items[idx];
        const backup = Object.assign({}, stack, { cnt: 1 });
        if (qty(stack) > 1) stack.cnt = qty(stack) - 1;
        else w.items.splice(idx, 1);

        if (!saveWarehouse(w)) return false;

        player.skills.push(skId);
        if (persist()) return true;

        if (refundWarehouse(backup)) {
            removeSkill(skId);
            logSys('<span class="text-red-400">角色存檔失敗，技能書已退回倉庫。</span>');
            return false;
        }
        logSys('<span class="text-red-400 font-bold">存檔及退書失敗：技能暫時保留，請勿關閉頁面並檢查儲存空間。</span>');
        return true;
    }

    function keepScroll(fn) {
        const before = viewRef && viewRef.querySelector('.classic-skill-grid-scroll');
        const top = before ? before.scrollTop : 0;
        fn();
        const after = viewRef && viewRef.querySelector('.classic-skill-grid-scroll');
        if (after) after.scrollTop = top;
    }

    function refreshAll() {
        keepScroll(() => {
            if (typeof renderTabs === 'function') renderTabs();
            if (typeof renderSkillSelects === 'function') renderSkillSelects();
            if (typeof updateUI === 'function') updateUI();
            if (typeof renderWarehouseNPC === 'function') {
                if (typeof warehouseWindowIsOpen === 'function' && warehouseWindowIsOpen()) {
                    renderWarehouseNPC(document.getElementById('warehouse-window-content'));
                } else {
                    const ic = document.getElementById('interaction-content');
                    if (ic && ic.querySelector('[onclick*="whWithdraw"], [onclick*="whOneClickDeposit"]')) {
                        renderWarehouseNPC(ic);
                    }
                }
            }
        });
    }

    function learn(skId) {
        if (busy || typeof player === 'undefined' || !player) return false;
        busy = true;
        try {
            if (typeof ownsSlot === 'function' && typeof currentSlot !== 'undefined'
                && currentSlot && !ownsSlot(currentSlot)) {
                if (typeof _handleSlotStolen === 'function') _handleSlotStolen();
                return false;
            }
            if (player.skills.includes(skId)) { logSys('你已經學過這個技能了。'); return false; }
            const reason = blockReason(skId);
            if (reason) { logSys(reason); return false; }

            const invItem = (player.inv || []).find(it => usableStack(it) && bookSkill(it.id) === skId);
            const ok = invItem ? learnFromInventory(skId, invItem) : learnFromWarehouse(skId);
            if (ok) {
                lastLearn = { id: skId, at: Date.now() };
                const from = invItem ? '背包' : '共同倉庫';
                logSys(`學習了技能: <span class="text-cyan-300">${DB.skills[skId].n}</span>（消耗${from}技能書 ×1）`);
                if (typeof calcStats === 'function') calcStats();
            }
            refreshAll();
            return ok;
        } finally {
            busy = false;
        }
    }

    function tick() {
        if (document.hidden || busy || !viewRef || !viewRef.isConnected
            || !viewRef.getClientRects().length
            || !viewRef.querySelector('.classic-skill-window')) return;
        if (signature(scan()) !== viewSig) keepScroll(() => renderClassicSkillBook(viewRef));
    }

    function watch(el, found) {
        viewRef = el;
        viewSig = signature(found);
        if (!timer) timer = setInterval(tick, 1000);
    }

    // 防連點：剛學會的格子 500ms 內忽略點擊（避免連點直接觸發 manualCast）
    document.addEventListener('click', e => {
        if (Date.now() - lastLearn.at > 500 || !e.target || !e.target.closest) return;
        const cell = e.target.closest('.classic-skill-cell[data-tip-skill]');
        if (cell && cell.getAttribute('data-tip-skill') === lastLearn.id) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);

    window.QuickLearn = Object.freeze({
        scan: scan,
        findForSkill: findForSkill,
        learn: learn,
        watch: watch,
        blockReason: blockReason
    });
})();
