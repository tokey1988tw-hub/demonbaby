function isMageSummonMastered(sm, owner) {
    return !!(sm && owner && owner.mastery === 'm_summon' && (sm.skId === 'sk_zombie' || sm.skId === 'sk_summon'));
}
function summonAttackCount(sm, owner) {
    owner = owner || player;
    let cha = Math.min(60, (owner.d && owner.d.cha) || 0);
    if(sm.kind === 'melee') return 1 + Math.floor(cha / 20);
    // 👑 v3.2.25 精靈精通改版：不再增加精靈數量/攻擊段數（改為 召喚強力屬性精靈→精靈王·見 _elfSpiritKingOverride）
    return 1;
}
// 👑 v3.2.26→v3.4.11 屬性精靈規格鏡像（buildSummon/refreshSummonBalance 兩處套用）：
//   玩家與傭兵都讀 js/23 四屬性表；傭兵保持無敵抽象召喚，但攻擊轉交 spiritAttackOnce 共用命中、傷害與精靈王 AOE。
function _elfSpiritKingOverride(sm, owner) {
    if (!sm || (sm.skId !== 'sk_elf_summon' && sm.skId !== 'sk_elf_summon2') || typeof _spiritSpec !== 'function') return sm;
    const king = sm.skId === 'sk_elf_summon2' && owner && owner.mastery === 'e_spirit';
    const spec = _spiritSpec(sm.skId, sm.ele, king);
    sm.dmgDice = spec.dice; sm.elemScale = spec.scale; sm.dmgMult = spec.dmgMult;
    sm.mrPenBase = spec.mrPenBase; sm.hitLvOff = spec.hitLvOff; sm.interval = spec.aspd;
    if (king && typeof SPIRIT_ELE_ZH !== 'undefined' && sm.ele && SPIRIT_ELE_ZH[sm.ele]) sm.n = '夥伴：' + SPIRIT_ELE_ZH[sm.ele] + '之精靈王';
    sm._king = king;   // 🧝 傭兵走無敵抽象召喚管線，但保留玩家 v2 的精靈王判定與 15% 全體技能
    sm.form = sm.n || sm.form;
    return sm;
}
function summonDamageMult(sm, owner, magicBased, teamMagicDmg) {
    let magicDmg = Math.min(12, Math.max(0, ((owner.d && owner.d.magicDmg) || 0) + (teamMagicDmg || 0)));
    let mult = (sm.dmgMult || 1) * (1 + magicDmg / (magicBased ? 40 : 80));
    if(isMageSummonMastered(sm, owner)) mult *= 1.20;
    if(owner && owner !== player && typeof royalAllyMult === 'function') mult *= royalAllyMult();   // 👑 傭兵召喚傷害亦吃隊長魅力倍率；玩家召喚不受影響
    return mult;
}
function summonHitValue(sm, owner, target, gearHit) {
    let cha = (owner.d && owner.d.cha) || 0;
    let growth = Math.floor((owner.lv || 1) * 0.75 + cha * 0.35);
    let masteryHit = isMageSummonMastered(sm, owner) ? 5 : 0;
    let raw = (owner.lv || 1) + (sm.hitLvOff || 0) + growth + masteryHit - target.lv + mobEffAC(target)
        + (gearHit || 0);   // 🚫 v3.2.19 召喚控制戒指不再附加效果（原 命中+5 移除·戒指只決定能否挑選召喚物）
    return stretchHitValue(raw);
}

function summonAttack(sm, owner) {
    owner = owner || player;   // 🩸 v2.6.25 owner 參數化：owner=player（預設·玩家召喚）或 ally（傭兵召喚）；讀 owner.d.cha/lv/mastery/eq，killMob 仍歸真隊長（不換身）
    if(!sm) return;
    // 🧙 v3.3.23 傭兵召喚術／🧟 v3.3.24 造屍術 v2 抽象輸出：本體不上場（無血條/不被攻擊）·每攻擊週期對目標打 count 隻份的玩家 v2 傷害（召喚術含 water bubble 等 proc·造屍術 '人形殭屍' 不在 SUMMON_TIERS→proc 自動略過）；擊殺歸真隊長（summonV2AttackOnce 內 killMob·不換身）。
    if(sm._v2form && typeof summonV2AttackOnce === 'function') {
        let _s0, _d;
        if(sm._v2zmb) {   // 🧟 造屍術：依殭屍階級 lv 走 _zmbDerive
            _s0 = { skId: 'sk_zombie', form: sm._v2form, lv: sm._v2lv || 10 };
            _d = _zmbDerive(_s0, owner);
        } else {          // 🧙 召喚術：SUMMON_TIERS 選怪 → _sumDerive
            let _lvm = _sumTierOf(sm._v2form);
            _s0 = { skId: 'sk_summon', form: sm._v2form, lv: (_lvm && _lvm.mob && _lvm.mob.lv) || sm._v2lv || 1 };
            _d = _sumDerive({ form: sm._v2form, n: sm._v2form }, owner);
        }
        let _cnt = Math.max(1, sm._v2count || 1);
        for(let i = 0; i < _cnt; i++) { let _t = getTarget(); if(!_t) break; summonV2AttackOnce(_s0, _d, _t, owner); }
        return;
    }
    // 🧝 傭兵屬性精靈保持無敵抽象實體，但攻擊完整改走玩家 v2 精靈公式：四屬性骰值/攻速、命中、裝備、MR穿透、剋制、幻覺光環及精靈王15%全體技。
    if((sm.skId === 'sk_elf_summon' || sm.skId === 'sk_elf_summon2') && typeof spiritAttackOnce === 'function') {
        let _st = getTarget(); if(!_st) return;
        sm.form = sm.form || sm.n || '屬性精靈';
        sm._king = sm.skId === 'sk_elf_summon2' && owner.mastery === 'e_spirit';
        spiritAttackOnce(sm, _st, owner);
        return;
    }
    let t = getTarget(); if(!t) return;
    let cha = (owner.d && owner.d.cha) || 0;
    let _sgb = (typeof summonGearBonus === 'function') ? summonGearBonus(owner) : { dmg: 0, hit: 0 };   // 🏺 喚獸師的訓練鞭：召喚物額外傷害/命中（掃 owner 裝備欄）
    let _teamAtk = (typeof teamIlluAura === 'function') ? teamIlluAura(sm, true) : null;   // 👑 灼熱武器／幻覺攻擊光環：舊式迷魅與抽象召喚也取得全隊一般攻擊加成
    let idx = mapState.mobs.findIndex(m => m && m.uid === t.uid);

    // === 迷魅術：被迷魅怪物（單次攻擊，額外獲得 =魅力 的命中與傷害）===
    if(sm.skId === 'sk_charm') {
        let hv = Math.max(1, Math.min(20, owner.lv + sm.hitBonus + cha - t.lv + mobEffAC(t) + _sgb.hit + (_teamAtk ? _teamAtk.eh : 0)));   // 🏺 喚獸師鞭＋👑灼熱武器／幻覺光環命中（🚫 召喚控制戒指命中+5 已移除）
        let r = roll(1, 20);
        if(!((r === 20) || (r !== 1 && hv >= r))) { if (typeof vfxMiss === 'function') vfxMiss(t); logCombat(`${sm.n} 的攻擊未命中。`, 'miss'); return; }
        let dmg = Math.max(1, roll(sm.dmgDice[0], sm.dmgDice[1]) + cha + _sgb.dmg + (_teamAtk ? _teamAtk.ed : 0) - (t.dr || 0));
        dmg += traumaPhysicalBonus(t);
        markBossPhysicalHit(t);
        t.justHit = 'normal'; t.curHp -= dmg; mobWake(t);
        logCombat(`<span class="text-purple-300">${sm.n}</span> 攻擊 <span class="${getMobColor(t.lv)}">${t.n}</span>，造成 ${dmg} 點傷害。`, 'player');
        if(t.curHp <= 0 && idx !== -1) killMob(idx); else renderMobs();
        return;
    }

    // 魅力每 20 點增加一段完整攻擊（最多4段）；精靈精通同樣以4隻為上限。
    // 命中另取得等級/魅力成長並走柔性地板，避免中後期怪物AC使召喚物長期只剩5%命中。
    let hits = summonAttackCount(sm, owner);
    for(let i = 0; i < hits; i++) {
        if(t.curHp <= 0) break;
        let hv = summonHitValue(sm, owner, t, _sgb.hit + (_teamAtk ? _teamAtk.eh : 0));
        let r = roll(1, 20);
        if(!((r === 20) || (r !== 1 && hv >= r))) { if (typeof vfxMiss === 'function') vfxMiss(t); logCombat(`${sm.n} 的攻擊未命中。`, 'miss'); continue; }   // 🚫 v3.2.19 戒指「骰19視為命中」已移除
        let dmg;
        if(sm.kind === 'ranged') {
            let flat = Math.floor(cha * owner.lv / (sm.elemScale || 20));   // 屬性精靈：魅力 x (等級/scale)
            let mrPen = (sm.mrPenBase || 0) + Math.floor(cha / 10);
            dmg = summonElementDamage(sm.dmgDice, sm.ele, t, flat + _sgb.dmg + (_teamAtk ? _teamAtk.royalEd || 0 : 0), summonDamageMult(sm, owner, true), mrPen);
            t.justHit = sm.ele !== 'none' ? sm.ele : 'magic';
        } else {
            let flatBase = cha / (sm.dmgDiv || 5);
            let flat = sm.dmgLvDiv ? Math.floor(flatBase * (1 + owner.lv / sm.dmgLvDiv)) : Math.floor(flatBase);   // 造屍術等具 dmgLvDiv：再乘上 (1+召喚者等級/dmgLvDiv)
            let raw = (roll(sm.dmgDice[0], sm.dmgDice[1]) + flat + _sgb.dmg + (_teamAtk ? _teamAtk.ed : 0)) * summonDamageMult(sm, owner, false);
            let preHs = Math.max(1, Math.floor(raw) - (t.dr || 0));
            let smPen = (typeof getSummonPetHardPen === 'function') ? getSummonPetHardPen(owner) : 20;
            dmg = (typeof applyHardSkinToDmg === 'function') ? applyHardSkinToDmg(preHs, t, { persistentPen: smPen, activePen: 0 }).dmg : preHs;
            dmg += traumaPhysicalBonus(t);
            t.justHit = 'normal';
            markBossPhysicalHit(t);
        }
        t.curHp -= dmg; mobWake(t);
        logCombat(`<span class="text-purple-300">${sm.n}</span> 攻擊 <span class="${getMobColor(t.lv)}">${t.n}</span>，造成 ${dmg} 點傷害。`, 'player');
    }
    if(t.curHp <= 0 && idx !== -1) killMob(idx);
    else renderMobs();
}
function summonTick(sm, clearFn, owner) {
    owner = owner || player;   // 🩸 v2.6.25 owner 參數化（傭兵召喚共用）
    if(!sm) return;
    if(state.ticks >= sm.endTick || (sm.skId && ((owner.buffs && owner.buffs[sm.skId]) || 0) <= 0)) {
        logCombat(`<span class="text-purple-300">${sm.n}</span> 消失了。`, 'magic');
        clearFn(); return;
    }
    if(--sm.cd <= 0) { sm.cd = sm.interval; summonAttack(sm, owner); }
    // 高階召喚物技能固定間隔施放；召喚精通使間隔縮短15%。
    if(sm.proc) {
        let procCd = Math.max(1, Math.floor(sm.proc.cd * (isMageSummonMastered(sm, owner) ? 0.85 : 1)));
        if(sm.proc.cdCur > procCd) sm.proc.cdCur = procCd;   // 已召喚後才選精通時，剩餘冷卻立即套用縮短效果
        if(--sm.proc.cdCur <= 0) {
            sm.proc.cdCur = procCd;
            let t = getTarget();
            if(t && Math.random() < sm.proc.p) {
                let cha = (owner.d && owner.d.cha) || 0;
                let procFlat = cha + Math.floor((owner.lv || 1) / 2);
                let pd;
                if(sm.proc.ele && sm.proc.ele !== 'none') {
                    let mrPen = (sm.mrPenBase || 0) + Math.floor(cha / 10);
                    pd = summonElementDamage(sm.proc.dmgDice, sm.proc.ele, t, procFlat, summonDamageMult(sm, owner, true), mrPen);
                } else {
                    let raw = (roll(sm.proc.dmgDice[0], sm.proc.dmgDice[1]) + procFlat) * summonDamageMult(sm, owner, false);
                    let preHsP = Math.max(1, Math.floor(raw) - (t.dr || 0));
                    let smPenP = (typeof getSummonPetHardPen === 'function') ? getSummonPetHardPen(owner) : 20;
                    pd = (typeof applyHardSkinToDmg === 'function') ? applyHardSkinToDmg(preHsP, t, { persistentPen: smPenP, activePen: 0 }).dmg : preHsP;
                }
                t.curHp -= pd; t.justHit = sm.proc.ele !== 'none' ? sm.proc.ele : 'magic';
                logCombat(`${sm.n} 發動 ${sm.proc.name}，額外造成 ${pd} 點傷害。`, 'magic');
                let idx = mapState.mobs.findIndex(m => m && m.uid === t.uid);
                if(t.curHp <= 0 && idx !== -1) killMob(idx); else renderMobs();
            }
        }
    }
}

// 🔮 幻術士 立方（持續期間的週期性效果）：每 cube.iv ticks 觸發一次（dmg=全體傷害 / slow=全體緩速 / mrdown=目標魔抗下降 / mp=恢復MP）
// 🔮 幻覺3/5：輔助技能(buff/heal/轉換/淨化等·非直接攻擊) MP 消耗 -50%
const _SUPPORT_SKILL_TYPES = ['buff','self_buff','self_haste','heal','self_heal','heal_allies','convert','pray','bless','call_ally','dispel'];
function isSupportSkill(sk){ return !!sk && _SUPPORT_SKILL_TYPES.indexOf(sk.type) >= 0; }
let _lastHealFxTarget = null;   // 🩹 最近一次治癒魔法的實際受益者（供 castSkill 把治癒特效疊在其身上·非施法者）
function cubeTick() {
    if (player.dead || !state.running || !player.skills) return;
    player._cubeCd = player._cubeCd || {};
    player.skills.forEach(sid => {
        let sk = DB.skills[sid];
        if (!sk || !sk.cube || (player.buffs[sid] || 0) <= 0) return;
        if ((player._cubeCd[sid] = (player._cubeCd[sid] || sk.cube.iv) - 1) > 0) return;
        player._cubeCd[sid] = sk.cube.iv;
        let c = sk.cube;
        if (c.kind === 'mp') { player.mp = Math.min(player.mmp, (player.mp || 0) + (c.val || 5)); return; }   // 純回MP立方（保留·目前無技能使用）
        if (c.kind === 'dmgmp') {   // 🔮 立方：和諧 → 對「當前目標」單體屬性傷害 ＋ 回全隊MP（每觸發一次；回MP不需目標）
            teamRecoverMp(c.val || 5);   // 🔮 v2.6.4：回全隊 MP（玩家＋全體非倒地傭兵）
            let t = getTarget();
            if (t && t.curHp > 0 && !t._dead) {
                let d = Math.max(1, Math.floor(summonElementDamage(c.dice, c.ele || 'none', t, player.d.magicDmg || 0, magicDamageCoef(player.d, magicAttrDefense(t, c.ele || 'none'), sk.tier)) * illuLvMult(player) * wpnEnFinalMult(player.eq && player.eq.wpn)));   // 🔮 立方：SP／屬性防禦公式 ×(1+專屬法術階級/10)
                d = illusionMagicDmg(d, true);   // 🔮 幻覺2/5回MP＋5/5二次傷害（比照立方dmg）
                t.curHp -= d; if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, t, d); t.justHit = (c.ele && c.ele !== 'none') ? c.ele : 'magic'; mobWake(t);
                logCombat(`<span class="font-bold" style="color:#fb923c;text-shadow:0 0 6px #ea580c;">【${sk.n}】</span>對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 ${d} 點傷害。`, 'dot', 'player');   // 🟢 立方傷害＝DoT(綠)、玩家來源
                if (t.curHp <= 0) { let i = mapState.mobs.findIndex(x => x && x.uid === t.uid); if (i !== -1) killMob(i); }
                renderMobs();
            }
            return;
        }
        let live = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
        if (!live.length) return;
        if (c.kind === 'dmg') {
            let txt = [];
            live.forEach((m, i) => { let d = Math.max(1, Math.floor(summonElementDamage(c.dice, c.ele || 'none', m, player.d.magicDmg || 0, magicDamageCoef(player.d, magicAttrDefense(m, c.ele || 'none'), sk.tier)) * illuLvMult(player) * wpnEnFinalMult(player.eq && player.eq.wpn))); d = illusionMagicDmg(d, true, i === 0); m.curHp -= d; if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, d); m.justHit = (c.ele && c.ele !== 'none') ? c.ele : 'magic'; mobWake(m); txt.push(d); });   // 🔮 全體立方每次發動只回一次MP，5件仍逐目標生效
            logCombat(`<span class="font-bold" style="color:#fb923c;text-shadow:0 0 6px #ea580c;">【${sk.n}】</span>對全體造成 ${txt.join('、')} 點傷害。`, 'dot', 'player');   // 🟢 立方傷害＝持續傷害(DoT)→綠色 dot 分類＋玩家來源(src 顯式'player'蓋過 cubeTick 所處的 _combatSrc='summon')
            live.forEach(m => { if (m.curHp <= 0) { let i = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (i !== -1) killMob(i); } });
            renderMobs();
        } else if (c.kind === 'slow') {
            live.forEach(m => applyMobStatus(m, { kind: 'slow', pbase: 150, dur: 4 }, sk.n));
        } else if (c.kind === 'mrdown') {
            let t = getTarget(); if (t && t.curHp > 0) applyMobStatus(t, { kind: 'mrhalf', pbase: 200, dur: c.dur || 4 }, sk.n);   // 以魔抗減半近似 MR 大幅下降
        }
    });
}
// 🔮 幻術精通（i_illusion）：持有 幻覺：歐吉/巫妖/鑽石高崙 增益時，產生對應幻象一同攻擊
//   歐吉：每2秒 3D20+(智力/5)×(1+等級/10) 近戰，命中=等級+10-怪等+智力+怪AC；巫妖：每3秒 同骰魔法必中受MR；鑽石高崙：每1秒 2D20+(智力/5)×(1+等級/5) 近戰，命中+20，10%冰矛圍籬
function illuSummonTick(owner) {
    owner = owner || player;   // 🩸 v2.6.26 owner 參數化：owner=player 或 i_illusion 傭兵(ally)
    if ((owner === player ? player.dead : owner._downed) || !state.running || owner.mastery !== 'i_illusion') return;
    const MAP = {
        sk_illu_ogre:  { iv: 20, dice: [3, 20], div: 10, kind: 'melee', hitOff: 10, n: '歐吉' },
        sk_illu_lich:  { iv: 30, dice: [3, 20], div: 10, kind: 'magic', n: '巫妖' },
        sk_illu_golem: { iv: 10, dice: [2, 20], div: 5,  kind: 'melee', hitOff: 20, n: '鑽石高崙', iceLance: true }
    };
    owner._illuCd = owner._illuCd || {};
    let d = owner.d || {};
    for (let sid in MAP) {
        // 🔮 v3.2.2 玩家與傭兵統一：需該幻覺 buff 生效才召幻象（原傭兵「學過即召」＝隊伍面板關掉也照打·開關名不符實）。
        //    傭兵現可於隊伍面板勾選自動維持幻覺（_isMercSelfBuff 已放行 illuSummon）；未勾＝無 buff＝不召幻象、也不提供光環。
        let _active = (owner.buffs && (owner.buffs[sid] || 0) > 0);
        if (!_active) { owner._illuCd[sid] = 0; continue; }
        let c = MAP[sid];
        if ((owner._illuCd[sid] = (owner._illuCd[sid] || c.iv) - 1) > 0) continue;
        owner._illuCd[sid] = c.iv;
        let t = getTarget(); if (!t || t.curHp <= 0) continue;
        let baseRoll = roll(c.dice[0], c.dice[1]) + Math.floor((d.int || 0) / 5) * (1 + owner.lv / c.div);
        let _illuTier = (DB.skills[sid] && DB.skills[sid].tier) || 0;
        let base = magicBaseDamage(baseRoll, d, 0, true) * magicDamageCoef(d, magicAttrDefense(t, c.ele || 'none'), _illuTier);   // 🔮 幻象：SP／屬性防禦公式 ×(1+幻術專屬法術階級/10)
        let dmg;
        if (c.kind === 'magic') {
            let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr; if (t.st && (t.st.confuse > 0 || t.st.panic > 0)) effMr -= 10;
            dmg = Math.max(1, Math.floor(base * mrMult(Math.max(0, effMr))));   // 巫妖：必中、受MR
        } else {
            let hv = Math.max(1, Math.min(20, owner.lv + c.hitOff - t.lv + (d.int || 0) + mobEffAC(t)));
            let r = roll(1, 20);
            if (!(r === 20 || (r !== 1 && hv >= r))) { if (typeof vfxMiss === 'function') vfxMiss(t); logCombat(`<span class="text-purple-300 font-bold">【幻覺：${c.n}】</span> 的攻擊未命中。`, 'miss', 'summon'); continue; }
            dmg = Math.max(1, Math.floor(base) - (t.dr || 0));
            dmg += traumaPhysicalBonus(t);
        }
        dmg = Math.max(1, Math.floor(dmg * fragileMult(t) * illuLvMult(owner)));   // 🔮 幻覺召喚物：幻術士等級加成 ×(1+等級/50)
        t.curHp -= dmg; t.justHit = (c.kind === 'magic') ? 'magic' : 'none'; mobWake(t);
        logCombat(`<span class="text-purple-300 font-bold">【幻覺：${c.n}】</span>對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 ${dmg} 點傷害。`, 'magic', 'summon');
        let idx = mapState.mobs.findIndex(m => m && m.uid === t.uid);
        if (t.curHp <= 0) { if (idx !== -1) killMob(idx); continue; }
        if (c.iceLance && Math.random() < 0.10) { if (owner === player) { if (typeof witchIceLance === 'function') witchIceLance(); } else if (typeof allyWitchIceLance === 'function') { allyWitchIceLance(owner); } }   // 鑽石高崙：10% 冰矛圍籬（傭兵走 allyWitchIceLance）
        renderMobs();
    }
}
// ---------- 手動施放技能 ----------
function manualCast(skId) {
    if (typeof storyIsCutsceneLocked === 'function' && storyIsCutsceneLocked()) return;   // 🎬 主線劇情過場鎖定：不可施放技能
    let sk = DB.skills[skId];
    if(!sk || !player.skills.includes(skId)) return;
    if(inAbsBarrier()) { logSys('絕對屏障期間與世界隔絕，無法行動。'); return; }   // 🛡️ 屏障中不得手動施放任何技能（含本技能再施放）
    if(player.statuses && (player.statuses.silence > 0 || player.statuses.magicseal > 0)) { logSys('你被沉默／魔法封印，無法施放魔法。'); return; }   // 🤐 v3.1.77 稽核中#10：手動施放補沉默/魔法封印閘（castSkillInner 有、原手動沒有→沉默中可傳送逃脫）
    if(sk.reqJustice && typeof pvpIsJustice === 'function' && !pvpIsJustice()) { logSys(`<span class="text-sky-300">${sk.n} 需要正義性向（性向值 ≥ 1000）才能施放。</span>`); return; }   // 💙 v3.5.75 究極光裂術：限正義性向
    // 傳送術：行動限制狀態（石化／麻痺／冰凍／暈眩）無法手動施放
    if(sk.mEff === 'teleport' && player.statuses &&
       (player.statuses.stone > 0 || player.statuses.paralyze > 0 || player.statuses.freeze > 0 || player.statuses.stun > 0 || player.statuses.sleep > 0)) {
        logSys('你目前無法行動（石化／麻痺／冰凍／暈眩），無法使用傳送術。');
        return;
    }
    let __granted = player.grantedSkills && player.grantedSkills.includes(skId);
    let needLv = skillReqLv(sk, skId);   // 🏅 集中化：含魔導精通特例
    if(!__granted && needLv === undefined) { logSys('你的職業無法使用此技能。'); return; }
    if(!__granted && player.lv < needLv) { logSys('等級不足，無法使用此技能。'); return; }
    if((player.manualCd[skId] || 0) > 0) { logSys('技能冷卻中。'); return; }
    let cost = sk.mp ? player.d.getMpCost(sk.mp, sk.tier) : 0;
    if (player._setIllusion3 && isSupportSkill(sk)) cost = Math.max(1, Math.ceil(cost / 2));   // 🔮 幻覺3/5：輔助技能 MP 消耗 -50%
    if (cost > 0 && player.cls === 'elf' && hasMastery('e_magic') && sk.ele && sk.ele !== 'none' && sk.ele === player.elfEle) cost = Math.max(1, Math.ceil(cost * 0.5));   // 🏅 魔導精通：同屬性魔法消耗MP -50%(2026-07 30%→50%)
    if ((sk.n === '加速術' || sk.n === '強力加速術') && playerHasWindHelm()) cost = 0;   // 🏝️ 風之頭盔：加速術/強力加速術免MP（裝備或放在背包皆可）
    if (sk.n === '寒冰氣息' && ((player.eq && player.eq.wpn && DB.items[player.eq.wpn.id] && DB.items[player.eq.wpn.id].freeChill) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'freeChill')))) cost = 0;   // ❄️ 殘冰的死亡氣息：施放寒冰氣息不消耗 MP
    if (cost > 0 && typeof rsGetSkillMpSavePct === 'function') { let _rsMs = rsGetSkillMpSavePct(player); if (_rsMs > 0) cost = Math.max(1, Math.ceil(cost * (1 - _rsMs / 100))); }   // ⏱️ v7.5 遺物石銘文【疾詠節約】：MP 消耗 -12%~-36%
    if(player.mp < cost) { logSys('MP 不足。'); return; }
    if(sk.hpCost && player.hp <= sk.hpCost) { logSys('HP 不足。'); return; }

    let _mpBeforeManual = player.mp;   // 🔮 魔力精通：手動施法亦回饋傭兵（manualCast 不經 castSkill 包裝，故此處自行依差額回饋）
    let t = getTarget();
    if(sk.mEff === 'teleport') {
        if(KING_ROOMS[mapState.current]) { logSys('<span class="text-red-400">軍王之室的封印之力壓制了傳送術，無法生效。</span>'); return; }
        if(prideTeleportBlocked()) { logSys('<span class="text-red-400">' + (state.riftRun ? '時空裂痕中無法使用傳送術。' : (state.prideRanked ? '排名挑戰中無法使用傳送術。' : (mapState.current === 'rasta_giltas_throne' ? '沉默的拉斯塔巴德・吉爾塔斯王座禁止使用傳送術！' : ((typeof isAbyssDomainMap === 'function' && isAbyssDomainMap(mapState.current)) ? (mapState.current === 'balrog_throne' ? '炎魔要塞・煉獄玉座禁止使用傳送術！' : '在傲慢地下神殿需持有【魔神的十字架】或【夢幻傳送符】才能使用傳送術。') : ((typeof isDominanceMap === 'function' && isDominanceMap(mapState.current)) ? (mapState.current === 'dom_top' ? '支配之塔頂樓死神祭壇禁止使用傳送術！' : '在支配之塔需持有對應支配符或夢幻傳送符才能使用傳送術。') : '在此樓層需持有對應的傲慢之塔支配符才能使用傳送術。'))))) + '</span>'); return; }
        if(state.oblivion) { logSys('<span class="text-red-400">遺忘之島的迷霧壓制了傳送術，無法生效。</span>'); return; }
        if(state.antharas) { logSys('<span class="text-red-400">侵蝕的龍氣壓制了傳送術，無法生效。</span>'); return; }   // 🐉 v3.7.57 侵蝕的安塔瑞斯巢穴：禁傳送術
        if(state.storyBattle || mapState.current === 'story_boss_arena') { logSys('<span class="text-amber-300">主線劇情戰場無法使用傳送術；欲安全撤退請點擊「撤退」或「回村」（不扣經驗、不掉裝備）。</span>'); return; }   // 📜 v4.15 劇情頭目戰禁瞬移防軟鎖
        // 🌀 v3.0.102 傳送術特效＋玩家 sprite 暫隱已移入 doTeleport / enterHiddenArea（涵蓋技能與瞬移卷軸所有路徑）
        if (HIDDEN_AREA_PARENT[mapState.current]) {   // 🏛️ 對應地圖手動施放傳送術→進入隱藏狩獵區域（MP 已扣、冷卻照走）
            enterHiddenArea(HIDDEN_AREA_PARENT[mapState.current]);
        } else {
            let forceBoss = hasTeleportRing();
            doTeleport(forceBoss);
            logCombat(`你使用了傳送術，當前的怪物消失了${forceBoss ? '；傳送控制戒指引動了強敵的氣息……' : ''}。`, 'magic');
        }
    } else if(sk.mEff === 'sense') {
        if(!t) { logSys('沒有目標可以偵測。'); return; }
        let weak = { fire:'water', water:'wind', wind:'earth', earth:'fire' }[t.e];
        let eName = { fire:'火', water:'水', wind:'風', earth:'地' }[weak];
        logCombat(eName ? `<span class="${getMobColor(t.lv)}">${t.n}</span> 弱點是 ${eName}屬性。`
                        : `<span class="${getMobColor(t.lv)}">${t.n}</span> 沒有明顯的屬性弱點。`, 'magic');
        if(typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }   // 🔮 v2.7.44 能量感測：依目標屬性(t.e)播對應變體動畫(byEle·無屬性怪引擎靜默略過)
    // 🔧 魔力奪取已改為轉換技能（type:'convert', drain:true），改由 castSkill 的 convert 分支處理：
    //    命中判定改用 abnormalMagicHit（與迷魅術一致，吃魔法命中/怪MR/等級差），吸取量＝怪物等級/2
    } else if(sk.mEff === 'charm') {
        if (typeof getCommandMode === 'function' && getCommandMode(player) === 'pet') { logSys('【🐾 寵物專精】模式中無法使用迷魅術（召喚與迷魅已停用）。'); return; }
        if (player.d && player.d.charmOnHit) { logSys('裝備斯克巴女皇的魅惑之吻時，迷魅術會改為命中後自動施展。'); return; }
        if(!t) { logSys('沒有目標。'); return; }
        if(t.boss) { logSys('無法魅惑 BOSS。'); return; }
        player.mp -= cost; cost = 0;
        // 🏅 召喚精通：對等級比自己低的非 BOSS 怪物，迷魅必定成功；否則一般迷魅成功率最高 60%（cap=12）
        if(!t.noCharm && ((hasMastery('m_summon') && !t.boss && (t.lv || 1) < player.lv) || abnormalMagicHit(t, 12))) {   // 🔧 不可迷魅(noCharm)標籤：帶此旗標的非頭目怪物迷魅必定失敗（覆蓋召喚精通的必定成功）
            let idx = mapState.mobs.findIndex(m => m && m.uid === t.uid);
            player.buffs['sk_charm'] = 3600;
            player.charmed = {
                skId:'sk_charm', n:'迷魅：' + t.n, dmgDice: t.dmg && t.dmg[1] ? t.dmg : [1,4],
                interval: Math.max(10, Math.floor((t.atkSpd || 2) * 10)), ele:'none', kind:'melee',
                hitBonus:(t.hit||0), proc:null, cd:10, endTick: state.ticks + 36000
            };
            logCombat(`<span class="${getMobColor(t.lv)}">${t.n}</span> 成為你的僕人。`, 'magic');
            if(typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }   // 🔮 迷魅術特效疊在目標身上（於移除前·否則卡片消失無法錨定）
            if(idx !== -1) { mapState.mobs[idx] = null; renderMobs(); }
        } else logCombat('迷魅術失敗了。', 'miss');
    } else if(sk.mEff === 'barrier') {
        // 🛡️ 絕對屏障：施放後進入隔絕狀態（持續 sk.dur 秒；無敵且無法行動）
        player.buffs.sk_abs_barrier = sk.dur;
        logCombat(`<span class="font-bold" style="color:#7dd3fc;text-shadow:0 0 8px #38bdf8;">${sk.msg || '你感覺身體與這個世界隔絕了。'}</span>`, 'magic');
        if(typeof playSelfFx === 'function') { try { playSelfFx(sk.n); } catch(e){} }   // 🛡️ 絕對屏障特效疊在玩家頭上（手動技·不經 castSkill 的 isSupportSkill 掛點）
    }
    player.mp -= cost;
    if (player.mastery === 'i_mana' && player.mp < _mpBeforeManual) manaMasteryRefund(_mpBeforeManual - player.mp);   // 🔮 魔力精通：手動施法消耗MP→傭兵回饋10%
    player.manualCd[skId] = (sk.mEff === 'barrier') ? (sk.dur * 10 + 120) : getAutoCastInterval(player, isSupportSkill(sk), player.manualCd[skId]);   // 🛡️ 絕對屏障保留專屬長冷卻；其餘手動施法套用攻擊／輔助施法速度
    calcStats(); updateUI();
}

function rollDice(count, sides) { let s = 0; for(let i = 0; i < count; i++) s += roll(1, sides); return s; }
// 🔮 castSkill 包裝：魔力精通時，依本次施法實際消耗的 MP，回饋傭兵 10%（以 MP 差額判定，涵蓋所有施法分支；轉換類增MP不觸發）
let _reqWpnWarnAt = -9999;   // 🛡️ v2.6.69 審計#15：reqWpn 不符提示節流（每 60 秒最多一次）
let _costItemWarnAt = -9999;   // 🌀 costItem 施法材料不足提示節流（每 60 秒最多一次）
function relicCharmOnHit(t) {
    let p = player;
    if (typeof getCommandMode === 'function' && getCommandMode(p) === 'pet') return false;
    if (!p || !p.d || !p.d.charmOnHit || p.charmed || !t || t.curHp <= 0 || t._dead || t.boss || t.noCharm) return false;
    if (!((hasMastery('m_summon') && (t.lv || 1) < p.lv) || abnormalMagicHit(t, 12))) return false;
    let idx = mapState.mobs.findIndex(m => m && m.uid === t.uid);
    if (idx === -1) return false;
    p.buffs = p.buffs || {};
    p.buffs.sk_charm = 3600;
    p.charmed = {
        skId:'sk_charm', n:'迷魅：' + t.n, dmgDice: t.dmg && t.dmg[1] ? t.dmg : [1,4],
        interval: Math.max(10, Math.floor((t.atkSpd || 2) * 10)), ele:'none', kind:'melee',
        hitBonus:(t.hit||0), proc:null, cd:10, endTick: state.ticks + 36000
    };
    logCombat(`<span class="font-bold" style="color:#f0abfc;text-shadow:0 0 6px #d946ef;">【魅惑術】</span><span class="${getMobColor(t.lv)}">${t.n}</span> 成為你的僕人。`, 'magic');
    if (typeof playSpellFx === 'function') { try { playSpellFx('迷魅術', t); } catch (e) {} }
    mapState.mobs[idx] = null;
    renderMobs();
    return true;
}
function relicFlywingDouble(t) {
    if (!t || t.curHp <= 0 || t._dead || (player.mp || 0) < 12) return false;
    player.mp -= 12;
    let prior = player._forceComboRate;
    player._forceComboRate = 100;
    let swings = 0;
    try {
        for (let i = 0; i < 2; i++) {
            if (!t || t._dead || t.curHp <= 0 || player.dead) break;
            playerAttack();
            swings++;
        }
    } finally {
        if (prior == null) delete player._forceComboRate; else player._forceComboRate = prior;
    }
    if (swings > 0) logCombat('<span class="font-bold" style="color:#c4b5fd;text-shadow:0 0 6px #8b5cf6;">【飛翼雙連】</span>殘翼交錯，連續斬出兩次一般攻擊！', 'player-special');
    player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
    calcStats(); updateUI();
    return swings > 0;
}
// ===== ⏱️ v4.65.5 統一高階攻擊／削弱魔法獨立冷卻系統（1秒 = 10 ticks，剩餘 ticks 倒數制，玩家與傭兵共用）=====
//   • 獨立冷卻儲存在 actor.cds.atkSkillCds（每 tick 遞減至 0），隨存檔保留、不因 ticks 重置卡死、換圖/無敵人不清除。
//   • 終極全體 AoE 群組鎖（nuke: 5 秒）防止多招全屏大招互相輪炸；基礎 1~6 階單體技維持 0 秒供三欄輪轉作填充技。
//   • 武器／遺物／屬性觸發（procFreeMagicSkill）、法師迴響精通（_echoFree）與王族免費施法（_royalFreeCast）不吃也不重置獨立冷卻。
const CD_GROUP_TICKS = {
    nuke: 50,    // 終極全體 AoE 群組共享冷卻 5 秒
    cc_aoe: 80,  // 全體控場群組共享冷卻 8 秒
};
const SKILL_ATK_CD_CONFIG = {
    // --- 法師 3~4 階小範圍 AoE ---
    sk_aurora:         { cdTicks: 30 },
    sk_chill:          { cdTicks: 30 },
    sk_rock_prison:    { cdTicks: 30 },
    sk_fireball:       { cdTicks: 40 },
    sk_fireball_burst: { cdTicks: 40 },
    // --- 法師 5~10 階高階單體／控場／AoE ---
    sk_mummy_curse:    { cdTicks: 120 },
    sk_ice_lance:      { cdTicks: 50 },
    sk_tornado:        { cdTicks: 80 },
    sk_quake:          { cdTicks: 80 },
    sk_blizzard:       { cdTicks: 100, cdGroup: 'nuke' },
    sk_thunder_storm:  { cdTicks: 100, cdGroup: 'nuke' },
    sk_fire_storm:     { cdTicks: 100, cdGroup: 'nuke' },
    sk_sleep_mist:     { cdTicks: 200, cdGroup: 'cc_aoe' },
    sk_frost_spike:    { cdTicks: 80 },
    sk_disintegrate:   { cdTicks: 120 },
    sk_meteor:         { cdTicks: 150, cdGroup: 'nuke' },
    // --- 全職業削弱／破防／異常減益魔法 ---
    sk_poison_curse:      { cdTicks: 40 },
    sk_dark_blind:        { cdTicks: 40 },
    sk_dark_shadow:       { cdTicks: 40 },
    sk_weaken:            { cdTicks: 60 },
    sk_disease:           { cdTicks: 60 },
    sk_slow:              { cdTicks: 60 },
    sk_break:             { cdTicks: 60 },
    sk_dark_armorbreak:   { cdTicks: 80 },
    sk_dragon_guardbreak: { cdTicks: 80 },
    sk_dragon_terror:     { cdTicks: 80 },
    sk_seal:              { cdTicks: 100 },
    sk_elf_seal:          { cdTicks: 100 },
    sk_elf_magicerase:    { cdTicks: 100 },
    sk_elf_muddywater:    { cdTicks: 100 },
    sk_elf_groundtrap:    { cdTicks: 100 },
    sk_dragon_reaper:     { cdTicks: 80 },
    sk_illu_panic:        { cdTicks: 100 },
    sk_illu_confuse:      { cdTicks: 100 },
    // --- 跨職業經典主動技對齊 ---
    sk_shock_stun:            { cdTicks: 60 },
    sk_royal_callally:        { cdTicks: 100 },
    sk_dark_crit:             { cdTicks: 60 },
    sk_dragon_slaughter:      { cdTicks: 30 },
    sk_dragon_lavabolt:       { cdTicks: 40 },
    sk_dragon_lavaspit:       { cdTicks: 50 },
    sk_dragon_deathlightning: { cdTicks: 120 },
    sk_illu_mindbreak:        { cdTicks: 40 },
    sk_illu_skullbreak:       { cdTicks: 60 },
    sk_illu_fantasy:          { cdTicks: 100 },
    sk_warrior_roar:          { cdTicks: 60 },
    // --- 劍士高階範圍技收斂（避免艾斯帕達領域常駐；其餘劍技沿用 DB.skills[skId].cdTicks） ---
    sk_fencer_hellfire:       { cdTicks: 100 },
    sk_fencer_espada:         { cdTicks: 200, cdGroup: 'nuke' },
    // --- 天堂 R 高階／傳說／神話主動技（43-lineage-r-skills.js） ---
    sk_mage_ice_eruption:       { cdTicks: 80 },
    sk_mage_reverse_heal:       { cdTicks: 100 },
    sk_mage_decay_potion:       { cdTicks: 100 },
    sk_mage_frost_comet:        { cdTicks: 140, cdGroup: 'nuke' },
    sk_mage_polymorph:          { cdTicks: 140, cdGroup: 'nuke' },
    sk_mage_greater_reveal:     { cdTicks: 120, cdGroup: 'nuke' },
    sk_mage_ethereal_circle:    { cdTicks: 150, cdGroup: 'nuke' },
    sk_mage_eternity:           { cdTicks: 180, cdGroup: 'nuke' },
    sk_knight_fury_strike:      { cdTicks: 50 },
    sk_knight_abs_blade:        { cdTicks: 80 },
    sk_knight_shock_assault:    { cdTicks: 80 },
    sk_knight_force_stun:       { cdTicks: 120 },
    sk_royal_tyrant:            { cdTicks: 80 },
    sk_royal_empire:            { cdTicks: 120 },
    sk_royal_callally_adv:      { cdTicks: 150 },
    sk_elf_element_weakness:    { cdTicks: 80 },
    sk_elf_spirit_strike:       { cdTicks: 60 },
    sk_elf_precise_arrow:       { cdTicks: 80 },
    sk_elf_soul_shackle:        { cdTicks: 100 },
    sk_dark_shadow_step:        { cdTicks: 60 },
    sk_dark_blind_curse:        { cdTicks: 80 },
    sk_dark_eclipse:            { cdTicks: 150, cdGroup: 'nuke' },
    sk_dark_avenger:            { cdTicks: 120 },
    sk_dark_shadow_step_chaser: { cdTicks: 120 },
    sk_dragon_rampage:          { cdTicks: 60 },
    sk_dragon_destroy:          { cdTicks: 100 },
    sk_dragon_chain_reaction:   { cdTicks: 100 },
    sk_dragon_behemoth:         { cdTicks: 180, cdGroup: 'nuke' },
    sk_illu_skullbreak_cont:    { cdTicks: 100 },
    sk_illu_ensnare:            { cdTicks: 100 },
    sk_illu_invis_breaker:      { cdTicks: 100 },
    sk_illu_osiris:             { cdTicks: 180, cdGroup: 'nuke' },
    sk_warrior_bind_move:       { cdTicks: 80 },
    sk_warrior_tempest:         { cdTicks: 150, cdGroup: 'nuke' },
    sk_warrior_demolition:      { cdTicks: 140 },
};

function canonicalCdSkillId(skId) {
    if (skId === 'sk_fireball_burst') return 'sk_fireball';
    return skId;
}
function getSkillAtkCdSpec(actor, skId) {
    if (!skId) return { cdTicks: 0, cdGroup: null };
    let cid = canonicalCdSkillId(skId);
    let sk = (typeof DB !== 'undefined' && DB && DB.skills) ? DB.skills[cid] : null;
    let cfg = SKILL_ATK_CD_CONFIG[cid] || null;
    let cd = cfg ? (cfg.cdTicks || 0) : ((sk && sk.cdTicks) || 0);
    let grp = (cfg && cfg.cdGroup) || (sk && sk.cdGroup) || null;
    if (cd > 0 && sk && sk.fencerAtk) {
        let isAoe = (sk.fencerAtk === 'hellfire' || sk.fencerAtk === 'espada');
        let hasM = (m) => {
            if (!actor) return false;
            if (typeof player !== 'undefined' && actor === player) return typeof hasMastery === 'function' && hasMastery(m);
            return typeof allyHasMastery === 'function' && allyHasMastery(actor, m);
        };
        if (isAoe && hasM('f_flame')) cd = Math.min(cd, Math.max(20, Math.floor(cd * 0.70)));
        if (!isAoe && hasM('f_blade')) cd = Math.min(cd, Math.max(15, Math.floor(cd * 0.75)));
    }
    return { cdTicks: cd, cdGroup: grp };
}
function _atkCdStore(actor) {
    if (!actor) return null;
    if (!actor.cds || typeof actor.cds !== 'object') actor.cds = {};
    if (!actor.cds.atkSkillCds || typeof actor.cds.atkSkillCds !== 'object') actor.cds.atkSkillCds = {};
    return actor.cds.atkSkillCds;
}
function getSkillCdLeft(actor, skId) {
    let store = _atkCdStore(actor);
    if (!store || !skId) return 0;
    let cid = canonicalCdSkillId(skId);
    let spec = getSkillAtkCdSpec(actor, cid);
    let ownMax = spec.cdTicks || 0;
    let own = Math.max(0, Number(store[cid]) || 0);
    if (ownMax > 0 && own > ownMax) { store[cid] = ownMax; own = ownMax; }
    let grp = 0;
    if (spec.cdGroup && CD_GROUP_TICKS[spec.cdGroup]) {
        let gk = '@' + spec.cdGroup;
        let gMax = CD_GROUP_TICKS[spec.cdGroup];
        grp = Math.max(0, Number(store[gk]) || 0);
        if (grp > gMax) { store[gk] = gMax; grp = gMax; }
    }
    return Math.max(own, grp);
}
function startSkillCd(actor, skId) {
    let store = _atkCdStore(actor);
    if (!store || !skId) return;
    let cid = canonicalCdSkillId(skId);
    let spec = getSkillAtkCdSpec(actor, cid);
    if (spec.cdTicks > 0) store[cid] = Math.max(Number(store[cid]) || 0, spec.cdTicks);
    if (spec.cdGroup && CD_GROUP_TICKS[spec.cdGroup]) {
        let gk = '@' + spec.cdGroup;
        store[gk] = Math.max(Number(store[gk]) || 0, CD_GROUP_TICKS[spec.cdGroup]);
    }
}
function formatSkillCdTag(actor, skId) {
    let spec = getSkillAtkCdSpec(actor, skId);
    if (!spec.cdTicks) return '';
    let sec = (spec.cdTicks / 10);
    let secTxt = Number.isInteger(sec) ? String(sec) : sec.toFixed(1);
    return `CD ${secTxt}s`;
}

let _manualCdHintAt = 0;
function castSkill(skId) {
    let _skTop = (typeof DB !== 'undefined' && DB && DB.skills) ? DB.skills[skId] : null;
    let _isAtkCdCheck = !!(_skTop && _skTop.type === 'atk' && !_echoFree && !_royalFreeCast);
    if (_isAtkCdCheck && player) {
        let _left = getSkillCdLeft(player, skId);
        if (_left > 0) {
            if (!_autoCastNow) {
                let _now = (typeof Date !== 'undefined') ? Date.now() : 0;
                if (_now - _manualCdHintAt >= 600) {
                    _manualCdHintAt = _now;
                    logSys(`<span class="text-slate-400">${_skTop.n} 冷卻中（剩餘 ${(_left / 10).toFixed(1)} 秒）。</span>`);
                }
            }
            return false;
        }
    }
    let _before = player ? (player.mp || 0) : 0;
    let r = castSkillInner(skId);
    if (r && _isAtkCdCheck && player) {
        startSkillCd(player, skId);
        if (!_autoCastNow && player.cds) {
            player.cds.castLock = Math.max(player.cds.castLock || 0, getAutoCastInterval(player, false));
        }
    }
    if (r && player && player.mp < _before) {
        if (player.mastery === 'i_mana') manaMasteryRefund(_before - player.mp);
        if (player._setApprentice5 && !player.classicMode && !_echoFree && !_royalFreeCast && player.mp < (player.mmp || 0) * 0.40) {   // 🔮 學徒 5/5：MP<40% 時每次主動施法額外回復 2% 最大 MP
            player.mp = Math.min(player.mmp || 0, player.mp + Math.max(1, Math.floor((player.mmp || 50) * 0.02)));
        }
    }
    if (r) { try { playSpellCast(DB.skills[skId] ? DB.skills[skId].n : null); } catch(e){} }   // 🔊 音效：施法成功才出聲（依技能名對應專屬施展音，查無→通用魔法音）
    if (r && typeof playSelfFx === 'function' && DB.skills[skId] && isSupportSkill(DB.skills[skId])) {   // 🙏 v2.7.48 自我增益特效：buff→玩家頭上(overHead)·heal→被治療目標身上（未註冊靜默略過）
        try {
            let _sk = DB.skills[skId];
            let _anchor = (_sk.type === 'heal' && typeof _partyMemberRect === 'function') ? _partyMemberRect(_lastHealFxTarget || player) : null;   // 🩹 治癒特效疊在實際受益者身上；其餘 buff 走 playSelfFx 內 overHead（玩家頭上）
            playSelfFx(_sk.n, _anchor);
        } catch(e){}
    }
    return r;
}
// 👑 魔法精通：免費額外施放「目前設定的攻擊技能」（_royalFreeCast → 不耗MP、不受攻擊冷卻；castSkill 內部仍會驗證等級/目標/MP，可施放才施放）
function getSkillNoRecastStatusKey(skDef) {
    if (!skDef) return null;
    if (skDef.noRecastStatus) return skDef.noRecastStatus;
    if (!skDef.dmgDice && !skDef.multiDmg && skDef.status && skDef.status.kind && skDef.status.kind !== 'stun') {
        return skDef.status.kind;
    }
    return null;
}

function royalMagicFreeCast() {
    if (typeof document === 'undefined') return;
    let _cdSnap = (player.cds && player.cds.atkSk !== undefined) ? player.cds.atkSk : undefined;
    let _t = (typeof getTarget === 'function') ? getTarget() : null;
    _royalFreeCast = true;
    try {
        for (let _sid of ['sel-atk-skill', 'sel-atk-skill-2', 'sel-atk-skill-3']) {
            let _el = document.getElementById(_sid);
            let _id = _el ? _el.value : '';
            if (!_id || !DB.skills[_id]) continue;
            let _skDef = DB.skills[_id];
            let _rcKey = getSkillNoRecastStatusKey(_skDef);
            if (_rcKey && _t && _t.st && _t.st[_rcKey] > 0) continue;
            if (castSkill(_id)) break;
        }
    } finally {
        _royalFreeCast = false;
        if (_cdSnap !== undefined && player.cds) player.cds.atkSk = _cdSnap;
    }
}
let _silenceLogAt = 0;   // ⏱️ 沉默／魔法封印提示節流：自動施法每 tick 會重試→原本每 tick 洗一次頻。共用時間戳，最多每 1 秒顯示 1 次。
function _logSilenceOnce(msg){ let now = (typeof Date !== 'undefined') ? Date.now() : 0; if(now - _silenceLogAt < 1000) return; _silenceLogAt = now; logSys(msg); }
// 🏺 遺物 烈焰巫師的正式長袍：裝備者已學會「燃燒的火球」時，其化為「爆裂的火球」。回傳實際要施放的 skId。
function _fireballMorphId(skId) {
    if (skId !== 'sk_fireball') return skId;
    let a = player.eq && player.eq.armor;
    if (((a && DB.items[a.id] && DB.items[a.id].fireballBurst) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'fireballBurst'))) && player.skills && player.skills.includes('sk_fireball')) return 'sk_fireball_burst';
    return skId;
}
function applyMoveDashBuffMutex(owner, sid) {
    if (!owner || !owner.buffs || (sid !== 'sk_holy_dash' && sid !== 'sk_elf_winddash')) return;
    owner.buffs[sid === 'sk_holy_dash' ? 'sk_elf_winddash' : 'sk_holy_dash'] = 0;
}

function castSkillInner(skId) {
    let sk = DB.skills[skId];
    if(!sk) return false;
    if(inAbsBarrier()) return false;   // 🛡️ 絕對屏障：無法施法（自動/手動皆擋）
    if(skId === 'sk_sunlight' && KING_ROOMS[mapState.current]) { logSys('<span class="text-red-400">此區域中，日光術無法生效。</span>'); return false; }   // 🔧 軍王之室／底比斯祭壇：日光術無效
    if(skId === 'sk_magic_shield' && (player.magicShieldCd || 0) > 0) return false;   // 魔法屏障抵擋技能後冷卻中，無法施放
    if(sk.reqJustice && typeof pvpIsJustice === 'function' && !pvpIsJustice()) {   // 💙 v3.5.75 究極光裂術：限正義性向（性向值 ≥ 1000）·自動施放節流提示防洗頻
        _logSilenceOnce(`<span class="text-sky-300">${sk.n} 需要正義性向才能施放。</span>`);
        return false;
    }

    if(player.statuses.silence > 0) {   // 🔧 沉默：所有魔法皆無法施放（含魔法相消術——只有沉默/魔法封印能擋下相消術）
        _logSilenceOnce(`沉默狀態中，無法施展魔法。`);   // ⏱️ 節流：最多每秒 1 次，避免自動施法洗頻
        return false;
    }
    if(player.statuses.magicseal > 0) {   // 🔧 魔法封印（怪物技能「沉默」所施加）：同上，魔法相消術亦遭封印
        _logSilenceOnce(`魔法封印狀態中，無法施展技能。`);   // ⏱️ 節流：共用沉默時間戳
        return false;
    }
    
    let __granted = player.grantedSkills && player.grantedSkills.includes(skId);
    let needLv = skillReqLv(sk, skId);   // 🏅 集中化：含魔導精通特例
    if(!__granted && (needLv === undefined || player.lv < needLv)) return false;
    if(!__granted && sk.reqEle && player.elfEle !== sk.reqEle) return false;      // 屬性不符
    if(!__granted && sk.reqEleAny && !player.elfEle) return false;                 // 尚未選擇屬性

    // 🏺 烈焰巫師的正式長袍：燃燒的火球→爆裂的火球。
    // ⚠️ v3.6.65 必須放在**等級/屬性閘之後**：爆裂的火球是「非可學技能」（無 reqM/reqE），
    //    原本在函式開頭就替換 → skillReqLv 回 undefined → 上面那道閘直接 return false ＝穿上長袍後火球完全放不出來。
    //    閘門要驗的是玩家實際學會的「燃燒的火球」，替換只作用於後續的傷害/MP/特效。
    {
        let _morph = _fireballMorphId(skId);
        if (_morph !== skId) { skId = _morph; sk = DB.skills[skId]; }
    }

    // 🔧 黑暗妖精：會心一擊（消耗 HP 50% + 剩餘所有 MP；傷害 = 重擊一般攻擊(無視硬皮)×爆擊×(消耗MP佔上限%×10)；對血盟 x2）
    if (sk.darkCrit) {
        let _t = getTarget(); if (!_t || _t.curHp <= 0) return false;
        if (player.cds.atkSk > 0) return false;   // ⚔️ v3.1.77 稽核中#11：比照其他攻擊技吃攻擊技冷卻（原分支位於冷卻閘之前＝唯一不受冷卻的 atk 技）
        let _darkCritWpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
        if ((_darkCritWpn && _darkCritWpn.darkCritMorph === 'flywing_double') || (player._rsCombat && player._rsCombat.darkCritMorph === 'flywing_double')) return relicFlywingDouble(_t);
        if ((player.mp || 0) <= 0) return false;   // 🩸 v3.1.77 稽核中#11：MP=0 時倍率為 0 → 燒半血只打 1 點且不觸發 castLock 可反覆自殘·必須有 MP 才施放
        if (player.hp <= player.mhp * 0.5) return false;   // HP 不足以負擔代價
        let mult = (player.mmp > 0 ? player.mp / player.mmp : 0) * 10;   // 100%MP→×10、50%→×5
        player.hp = Math.max(1, Math.floor(player.hp - player.mhp * 0.5));
        player.mp = 0;
        let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
        let dice = wpn ? (_t.s === 'L' ? wpn.dmgL : wpn.dmgS) : 2;
        let base = getPhysicalDmg(dice, _t, wpn, null, true, false, false, true);    // forceHeavy＋forceCrit：必中必重必爆（🛡️ v2.6.69 審計#6：爆擊改由 getPhysicalDmg 內部套用一次；原外層再乘(1+爆傷%)＝自然爆擊時重複乘算變 ×4）
        let raw = (base.dmg || 1) + (typeof consumeHardSkinRefund === 'function' ? consumeHardSkinRefund(base, mobHardSkin(_t), 1.0) : mobHardSkin(_t));   // 無視硬皮：只補回主公式實際扣除的硬皮量
        let dmg = Math.max(1, Math.floor(raw * mult));   // MP 佔比倍率（必定爆擊已含於 base.dmg）
        if (_t.race === '血盟') dmg *= 2;                                 // 對血盟敵人 x2
        let _dcRng = !!(wpn && (wpn.isBow || wpn.ranged));
        if (typeof egProcessMobIncomingDmg === 'function') dmg = egProcessMobIncomingDmg(_t, dmg, player, !_dcRng, getWpnEle(player.eq.wpn, wpn), false, { isMagic: false });
        else if (typeof bossApplyResilienceCap === 'function') dmg = bossApplyResilienceCap(_t, dmg);
        _t.curHp -= dmg; _t.justHit = getWpnEle(player.eq.wpn, wpn); if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, _t, dmg); mobWake(_t);
        if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, _t); } catch(e){} }   // 🗡️ v5.8 補會心一擊特效
        if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(_t, dmg, (wpn && (wpn.isBow || wpn.ranged)) ? 'ranged' : 'melee', null);   // 🌑 v3.4.14 血壁空間：會心一擊＝技能直擊反射（玩家傭兵一致）
        if (player.dead) return true;   // ☠️ v3.5.87 反射可反殺施放者：死後中止收尾（不結算擊殺經驗/掉落·比照 js/04 playerAttack）
        logCombat(`<span class="font-bold" style="color:#f0abfc;text-shadow:0 0 8px #d946ef;">【會心一擊】</span>對 <span class="${getMobColor(_t.lv)}">${_t.n}</span> 造成 ${dmg} 點致命傷害！`, 'player-crit');
        let _i = mapState.mobs.findIndex(m => m && m.uid === _t.uid);
        if (_t.curHp <= 0) { if (_i !== -1) killMob(_i); } else renderMobs();
        player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);   // ⚔️ v3.1.77 稽核中#11：施放後進入攻擊技冷卻（比照其他 atk 技）
        calcStats(); updateUI(); return true;
    }

    let cost = sk.mp ? player.d.getMpCost(sk.mp, sk.tier) : 0;
    if (player._setIllusion3 && isSupportSkill(sk)) cost = Math.max(1, Math.ceil(cost / 2));   // 🔮 幻覺3/5：輔助技能 MP 消耗 -50%
    if (cost > 0 && player.cls === 'elf' && hasMastery('e_magic') && sk.ele && sk.ele !== 'none' && sk.ele === player.elfEle) cost = Math.max(1, Math.ceil(cost * 0.5));   // 🏅 魔導精通：同屬性魔法消耗MP -50%(2026-07 30%→50%)
    if ((sk.n === '加速術' || sk.n === '強力加速術') && playerHasWindHelm()) cost = 0;   // 🏝️ 風之頭盔：加速術/強力加速術免MP（裝備或放在背包皆可）
    if (sk.n === '寒冰氣息' && ((player.eq && player.eq.wpn && DB.items[player.eq.wpn.id] && DB.items[player.eq.wpn.id].freeChill) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'freeChill')))) cost = 0;   // ❄️ 殘冰的死亡氣息：施放寒冰氣息不消耗 MP
    if (_echoFree) cost = 0;   // 🏅 迴響精通：連發那次不消耗 MP
    if (_royalFreeCast) cost = 0;   // 👑 魔法精通：免費額外施放選定攻擊技
    if (sk.throwAxe && hasMastery('k_dualaxe')) cost = 0;   // ⚔️ 雙斧精通：戰斧投擲不消耗 MP
    if (sk.callAllies && hasMastery('k_royal_pledge')) cost = Math.ceil(cost / 2);   // 👑 血盟精通：呼喚盟友消耗 MP 減半
    if (cost > 0 && typeof lrMpCostMult === 'function') cost = Math.max(1, Math.ceil(cost * lrMpCostMult(player, sk)));   // 🔮 v5.5 天堂R 法師【神聖疾走：進化】魔法 MP 消耗 -15%
    if (cost > 0 && typeof rsGetSkillMpSavePct === 'function') { let _rsMs = rsGetSkillMpSavePct(player); if (_rsMs > 0) cost = Math.max(1, Math.ceil(cost * (1 - _rsMs / 100))); }   // ⏱️ v7.5 遺物石銘文【疾詠節約】：MP 消耗 -12%~-36%
    if (_autoCastNow && sk.dmgType === 'magic' && cost > 0) { let _mm = _equipWpnField('autoCastMpMult') || (typeof rsGetMultNum === 'function' ? rsGetMultNum(player, 'autoCastMpMult', 1) : 1); if (_mm > 1) cost = Math.round(cost * _mm); }   // 🐍 枯竭魔杖：自動施放傷害魔法 MP×autoCastMpMult(2)
    if(player.mp < cost) return false;
    if(sk.hpCost && player.hp <= sk.hpCost + 5) return false;  // HP 不足，拒絕施放
    if(sk.hpCost && sk.type !== 'convert' && !window._mobManualCastNow) { let _hpSkEl = document.getElementById('set-hp-skill'); let _hpSkThr = _hpSkEl ? (parseFloat(_hpSkEl.value) || 0) : 0; if(_hpSkThr > 0 && (player.mhp || 0) > 0 && (player.hp / player.mhp * 100) < _hpSkThr) return false; }   // 🐉 消耗HP技能：HP 低於自訂門檻(%)時暫停自動施放（手動點擊快捷鍵不受自動保留門檻阻擋）
    if(sk.hpCost && sk.mp && sk.type !== 'convert' && !window._mobManualCastNow) { let _mpSkEl = document.getElementById('set-mp-atk'); let _mpSkThr = _mpSkEl ? (parseFloat(_mpSkEl.value) || 0) : 0; if(_mpSkThr > 0 && (player.mmp || 0) > 0 && (player.mp / player.mmp * 100) < _mpSkThr) return false; }   // 🔧 同時消耗HP與MP的技能：MP 低於「攻擊技能MP門檻(set-mp-atk)」時亦暫停自動施放（手動點擊除外）
    if(sk.costItem) {   // 🌀 施法材料：背包＋倉庫合併計量（比照製作系統），不足則不施放（提示 60 秒節流）
        let _ciQ = sk.costItem.qty || 1;
        if(typeof invCountId !== 'function' || invCountId(sk.costItem.id) < _ciQ) {
            if(state.ticks - _costItemWarnAt > 600) { _costItemWarnAt = state.ticks; logSys(`${(DB.items[sk.costItem.id] || {}).n || '施法材料'}不足，無法施放 ${sk.n}。`); }
            return false;
        }
    }

    if(sk.type === 'convert') {
        if((player.cds.convertSk || 0) > 0) return false;   // 🔄 轉換與攻擊／治癒使用相同施法間隔公式，但保留獨立欄位避免彼此餓死
        // 🔧 魔力奪取（drain）：消耗 HP，必須對怪物施展；以異常魔法命中（abnormalMagicHit，與迷魅術一致，
        //    吃魔法命中/怪物MR/等級差）判定，命中才吸取 MP＝怪物等級/2。其餘機制（自動施放條件、不佔冷卻）比照魂體轉換。
        if(sk.drain) {
            let _t = getTarget();
            if(!_t || _t.curHp <= 0) return false;   // 沒有目標：不施放、不耗 HP
            player.mp -= cost;
            player.hp = Math.max(1, player.hp - (sk.hpCost || 0));
            if(abnormalMagicHit(_t)) {
                let gain = roll(1, Math.max(1, Math.floor((_t.lv || 1) / 2)));   // 🔧 吸取量＝1D(怪物等級/2)
                player.mp = Math.min(player.mmp, player.mp + gain);
                logCombat(`施放 ${sk.n}，從 <span class="${getMobColor(_t.lv)}">${_t.n}</span> 吸取了 ${gain} 點魔力。`, 'heal');
            } else {
                logCombat(`${sk.n} 未能命中 <span class="${getMobColor(_t.lv)}">${_t.n}</span>。`, 'miss');
            }
            player.cds.convertSk = getAutoCastInterval(player, true, player.cds.convertSk);
            calcStats(); updateUI(); return true;
        }
        // 心靈轉換 / 魂體轉換 / 阿修羅（輔助類）：消耗 HP 換取 MP，不佔用攻擊/治癒冷卻
        player.mp -= cost;
        player.hp = Math.max(1, player.hp - (sk.hpCost || 0));
        player.mp = Math.min(player.mmp, player.mp + sk.mpGain);
        if (sk.asuraDur) player.buffs[skId] = sk.asuraDur;   // ⚔️ 劍士【阿修羅】：額外授予 12 秒魔力湧現（MP恢復+12）
        player.cds.convertSk = getAutoCastInterval(player, true, player.cds.convertSk);
        logCombat(`施放 ${sk.n}，消耗 ${sk.hpCost} HP，恢復了 ${sk.mpGain} 點 MP${sk.asuraDur ? `（魔力湧現 ${sk.asuraDur} 秒）` : ''}。`, 'heal');
        calcStats(); updateUI(); return true;
    }

    // 🔧 淨化類（解毒術/聖潔之光/魔法相消術）：改用獨立冷卻 purifySk，不再與治癒魔法共用 healSk
    //（先前掛體力回復術時 healSk 被鎖至 HoT 結束，最長 15 秒無法自動解毒；淨化施放也會反過來吃掉治癒冷卻、延後補血）
    if(sk.type === 'heal' && !sk.hot && !sk.valDice) {
        if((player.cds.purifySk || 0) > 0) return false;
        // 🆕 v2.6.28 淨化改「團隊清除」→ v2.6.29 改「一次只解一人·優先主要玩家」：施法者(玩家自己)受 石化/冰凍/暈眩/麻痺/沉睡/沉默/魔封 時無法使用；否則解隊列首位(玩家排首→傭兵)有可解狀態者一人。
        let _dk = (skId === 'sk_antidote') ? ['poison']
            : (skId === 'sk_holy_light') ? ['stone', 'paralyze']
            : (skId === 'sk_cancel') ? ['freeze', 'stone', 'poison', 'paralyze', 'burn', 'scald', 'weaken', 'disease', 'blind', 'potionFrost', 'foulWater'] : null;   // 🌅 審查修：魔法相消術可解日出之國四新異常；🌊 v3.6.20 含汙濁之水
        if(!_dk) { player.mp -= cost; player.cds.purifySk = getAutoCastInterval(player, true, player.cds.purifySk); logCombat(`施放 ${sk.n}。${sk.msg || ''}`, 'heal'); return true; }   // 非淨化 heal（保底·理論上無此類）
        if(dispelCasterBlocked(player.statuses)) return false;   // 🆕 自己硬控/沉默/魔封→無法使用
        let _tgt = teamCleanseOne(_dk);
        if (_tgt) _lastHealFxTarget = _tgt;   // ✨ 淨化類技能的治癒特效要錨在「實際被解狀態的對象」上；不設的話會沿用上一次被治癒的隊員（或 fallback 到玩家）   // 🆕 v2.6.29 一次只解一人·優先主要玩家
        if(!_tgt) return false;           // 隊伍(含自己)無對應可解狀態：不施放、不耗 MP
        player.mp -= cost;
        player.cds.purifySk = getAutoCastInterval(player, true, player.cds.purifySk);
        logCombat(`施放 ${sk.n}，解除了 ${_dispelTargetName(_tgt)} 的負面狀態。${sk.msg || ''}`, 'heal');
        return true;
    }

    let _healOwnCd = (player.cds.healSkillCds && player.cds.healSkillCds[skId]) || 0;
    if(sk.type === 'heal' && player.cds.healSk <= 0 && _healOwnCd <= 0) {
        // 體力回復術 / 生命的祝福：HoT 持續回復
        if(sk.hot) {
            if(player.hots && player.hots[skId] && player.hots[skId].ticksLeft > 0) return false;  // 🍃 該技能團隊 HoT 已在持續中→不重複(防自動施放洗版/耗MP)；不同技能(生命的祝福/體力回復術)可並存、同技能後放取代先放
            player.mp -= cost;
            applyTeamHot(skId, sk, player.d, player);   // 🍃 施放時全隊(玩家＋全體傭兵)持續回復；🏺 v3.1.80 傳施放者供團體治癒強化(groupHealMult)快照
            player.cds.healSk = getAutoCastInterval(player, true, player.cds.healSk);  // 🔧 HoT 不再把共用治癒冷卻鎖到結束：重複施放已由上方守衛擋住；長鎖會餓死其他自動治癒（高級治癒術/生命之泉等）
            logCombat(`施放 ${sk.n}，全隊開始持續回復 HP。`, 'heal');
            return true;
        }
        // 舊版方向瞬間治癒：基本骰數＋INT治癒加成，×2 為 classicHeal 基礎倍率（與正義值無關·正義加成由 justiceHeal 旗標在 rollHealingSpell 另乘）；不吃魔法傷害／SP／法術階級。
        // 團體治癒對每名存活成員獨立擲骰；生命之泉則直接恢復目標全部已損失HP。
        let _cands = (typeof healBeneficiaries === 'function') ? healBeneficiaries() : [player];
        if (!_cands.length) return false;
        let _hTgt = player, _hPct = Infinity;
        _cands.forEach(c => { let _mx = (typeof _supMhp === 'function') ? _supMhp(c) : (c.mhp || 1); if (_mx > 0) { let _p2 = ((typeof _supHp === 'function') ? _supHp(c) : (c === player ? player.hp : c.curHp) || 0) / _mx; if (_p2 < _hPct) { _hPct = _p2; _hTgt = c; } } });
        player.mp -= cost;
        _lastHealFxTarget = _hTgt;   // 🩹 記錄受益者→castSkill 把治癒特效疊在其身上（寵物/召喚物 _partyMemberRect 回 null→退預設錨點）
        player.cds.healSk = getAutoCastInterval(player, true, player.cds.healSk);
        if (sk.healCooldownTicks) { if (!player.cds.healSkillCds) player.cds.healSkillCds = {}; player.cds.healSkillCds[skId] = sk.healCooldownTicks; }
        if (sk.groupHeal) {
            let _total = 0, _hit = 0;
            _cands.forEach(c => {
                let _before = (typeof _supHp === 'function') ? _supHp(c) : (c === player ? player.hp : (c.curHp != null ? c.curHp : c.hp));
                let _heal = rollHealingSpell(sk, player.d, player, c);
                if (!sk.ignoreWaterVital) _heal = waterVitalHeal(_heal, c);
                if (typeof _supHeal === 'function') _supHeal(c, _heal); else if (c === player) player.hp = Math.min(player.mhp, player.hp + _heal); else if (c.curHp != null) c.curHp = Math.min(c.mhp, (c.curHp || 0) + _heal); else c.hp = Math.min(c.mhp, (c.hp || 0) + _heal);
                let _after = (typeof _supHp === 'function') ? _supHp(c) : (c === player ? player.hp : (c.curHp != null ? c.curHp : c.hp));
                let _ovC = Math.max(0, _heal - Math.max(0, _after - _before));
                if (c === player && _ovC > 0 && typeof rsAddOverhealShield === 'function') rsAddOverhealShield(player, _ovC);
                _total += Math.max(0, _after - _before); _hit++;
            });
            if (typeof threatHeal === 'function') threatHeal(player, _total);   // 🎯 v3.7.97 仇恨制：玩家全體治癒＝實際回復×0.5 記給玩家（overheal 不算）
            logCombat(`施放 ${sk.n}，立即治癒全隊 ${_hit} 名成員，共恢復 ${_total} 點 HP。${sk.msg || ''}`, 'heal');
        } else {
            let heal = rollHealingSpell(sk, player.d, player, _hTgt);
            if (!sk.ignoreWaterVital) heal = waterVitalHeal(heal, _hTgt);   // 生命之泉本身已補滿，不消耗水之元氣
            let _before = (typeof _supHp === 'function') ? _supHp(_hTgt) : (_hTgt === player ? player.hp : (_hTgt.curHp != null ? _hTgt.curHp : _hTgt.hp));
            if (typeof _supHeal === 'function') _supHeal(_hTgt, heal); else if (_hTgt === player) player.hp = Math.min(player.mhp, player.hp + heal); else if (_hTgt.curHp != null) _hTgt.curHp = Math.min(_hTgt.mhp, (_hTgt.curHp || 0) + heal); else _hTgt.hp = Math.min(_hTgt.mhp, (_hTgt.hp || 0) + heal);
            let _after = (typeof _supHp === 'function') ? _supHp(_hTgt) : (_hTgt === player ? player.hp : (_hTgt.curHp != null ? _hTgt.curHp : _hTgt.hp));
            let _actual = Math.max(0, _after - _before);
            let _ovS = Math.max(0, heal - _actual);
            if (_hTgt === player && _ovS > 0 && typeof rsAddOverhealShield === 'function') rsAddOverhealShield(player, _ovS);
            if (typeof threatHeal === 'function') threatHeal(player, _actual);   // 🎯 v3.7.97 仇恨制：玩家單體治癒＝實際回復×0.5 記給玩家
            logCombat(`施放 ${sk.n}，恢復了${_hTgt === player ? '' : (' ' + ((typeof _supName === 'function') ? _supName(_hTgt) : ('協力·' + _hTgt._allyName)))} ${_actual} 點 HP。${sk.msg || ''}`, 'heal');
        }
        return true;
    }
    
    if(sk.type === 'atk' && (player.cds.atkSk <= 0 || _echoFree || _royalFreeCast)) {   // 🏅 迴響精通／👑 魔法精通：免費施放不受攻擊冷卻限制
        // ⚔️👑 v5.4 天堂R 主動物理攻擊技（狂襲／絕御之刃／暴君／王者之劍）
        if (sk.lrP10Atk && typeof lrCastPhase10Skill === 'function') {
            return lrCastPhase10Skill(skId, sk, cost, _royalFreeCast);
        }
        if (sk.lrP9Atk && typeof lrCastPhase9Skill === 'function') {
            return lrCastPhase9Skill(skId, sk, cost, _royalFreeCast);
        }
        if (sk.lrAtk && typeof lrCastActiveAttackSkill === 'function') {
            return lrCastActiveAttackSkill(skId, sk, cost, _royalFreeCast);
        }
        // 🐉 屠宰者：立即額外進行 3 次近距離一般攻擊；命中消耗目標弱點曝光（每層 +10 傷害）
        if (sk.slaughter) {
            let t = getTarget(); if (!t || t.curHp <= 0) return false;
            let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
            if (!wpn || wpn.isBow || wpn.ranged) return false;   // 需近距離武器
            player.mp -= cost; player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
            if (sk.hpCost) player.hp = Math.max(1, player.hp - effHpCost(sk));
            let layers = t.weakExpose || 0;
            let perLayerBonus = Math.max(15, Math.floor(Math.min(100, (player.d && player.d.str) || 0) * 0.8));   // 🐉 弱點曝光每層傷害隨力量成長（1~100 鎖 100）
            let bonus = layers > 0 ? perLayerBonus * layers : 0;
            let consume = layers > 0 && !hasMastery('k_weakness');   // 🏅 弱點精通：屠宰者不消耗弱點曝光
            let _slRand = !!(wpn.slaughterRandom || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'slaughterRandom')));   // 🏺 v3.6.44 凜冽的青色火炎：屠宰者變成攻擊 5 次·每擊隨機攻擊場上任意目標
            let _hasSlBrave = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dragon_slaughter_brave');   // 🐉 v5.7 屠宰者：勇猛（原廠 sp4457 四段斬＋1.18×＋破硬皮20%＋6%吸血）
            let _hasSlPower = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dragon_slaughter_power');
            let _hasSlAbyss = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dragon_slaughter_abyss');
            let _hasDkRoar = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dragon_roar');
            let times = Math.max(wpn.slaughterHits || sk.hits || 3, (typeof rsGetNum === 'function' ? rsGetNum(player, 'slaughterHits', 0) : 0)) + (_hasSlBrave ? 1 : 0), total = 0, log = [], applied = false;
            let _slHitSet = [];   // random 模式：吃到弱點加成的目標（收尾統一消耗）
            for (let h = 0; h < times; h++) {
                let ht = t;
                if (_slRand) { let _alive = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead); if (!_alive.length) break; ht = _alive[Math.floor(Math.random() * _alive.length)]; }
                if (ht.curHp <= 0) { if (_slRand) continue; break; }
                let _hl = _slRand ? (ht.weakExpose || 0) : layers, _hb = _hl > 0 ? perLayerBonus * _hl : 0;
                let dice = ht.s === 'L' ? wpn.dmgL : wpn.dmgS;
                let _prevSlIgn = player._lrTempIgnoreHard || 0;
                if (_hasSlBrave) player._lrTempIgnoreHard = Math.max(_prevSlIgn, 20);
                let res;
                try { res = getPhysicalDmg(dice, ht, wpn, null, false, false, true); }   // 🐉 屠宰者連擊必中（forceLand=true，仍可自然重擊與爆擊）
                finally { player._lrTempIgnoreHard = _prevSlIgn; }
                if (!res.hit) { if (typeof vfxMiss === 'function') vfxMiss(ht); log.push('Miss'); continue; }
                let dmg = _hasSlBrave ? Math.max(1, Math.floor(res.dmg * 1.18)) : res.dmg;
                if (_hasSlPower) dmg = Math.max(1, Math.floor(dmg * 1.20));   // 🐉 v6.1 屠宰者：力量 最終傷害 +20%
                if (_hb > 0) { dmg += _hb; applied = true; if (_slRand && !_slHitSet.includes(ht)) _slHitSet.push(ht); }
                dmg = Math.floor(dmg * weakExposeDmgMult(ht));   // 🏅 鎖刃(+12%/層)／弱點(+8%/層)／基礎(+4%/層)
                if (sk.hpCost && player._setDragonblood5) dmg = Math.max(1, Math.floor(dmg * 1.28));   // 🐉 龍血5/5：HP消耗技傷害+28%（屠宰者＝物理HP消耗技）
                if (player._setSwordSaint5) dmg = Math.max(1, Math.floor(dmg * 1.15));                // ⚔️ 劍聖 5/5：物理主動技能最終傷害 +15%
                if (typeof egProcessMobIncomingDmg === 'function') dmg = egProcessMobIncomingDmg(ht, dmg, player, true, getWpnEle(player.eq.wpn, wpn), false, { isMagic: false });
                else if (typeof bossApplyResilienceCap === 'function') dmg = bossApplyResilienceCap(ht, dmg);
                ht.curHp -= dmg; ht.justHit = getWpnEle(player.eq.wpn, wpn); if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, ht, dmg); total += dmg; mobWake(ht);
                if (h === 0 && typeof playSpellFx === 'function') { try { playSpellFx(sk.n, ht); } catch(e){} }   // 🐉 v5.8 屠宰者原廠熾龍連斬特效
                if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(ht, dmg, 'melee', null);   // 🌑 v3.4.14 血壁空間：屠宰者每擊＝近距離技能直擊反射（玩家傭兵一致）
                if (player.dead) { if (consume && applied) t.weakExpose = 0; if (_slRand) _slHitSet.forEach(m => { if (!hasMastery('k_weakness')) m.weakExpose = 0; }); return true; }   // ☠️ v3.5.87 反射反殺：死後中止後續斬擊與擊殺結算　⚡ 早退前補做弱點曝光消耗
                log.push(dmg + (res.heavy ? '(重)' : '') + (_slRand ? `→${ht.n}` : ''));
                if (_hasSlPower && h === times - 1 && ht.curHp > 0 && Math.random() < 0.30 && typeof applyMobStatus === 'function') {
                    applyMobStatus(ht, { kind: 'stun', pbase: 60, dur: 3, hitOff: 3 }, '屠宰者：力量');
                }
                if (ht.curHp > 0) wearHardSkin(ht, player.eq.wpn ? player.eq.wpn.id : null, res.heavy, false, true, player.classicMode);
                if (_slRand && ht.curHp <= 0) { let _ki = mapState.mobs.findIndex(x => x && x.uid === ht.uid); if (_ki !== -1) killMob(_ki); }   // random 模式：逐擊結算擊殺（下一擊重抽活目標）
            }
            if (total > 0 && !player.dead) {
                let _slLeechPct = (_hasSlBrave ? 0.06 : 0.03) + (_hasDkRoar ? 0.02 : 0);
                player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(total * _slLeechPct)));   // 🐉 屠宰者龍血回流（勇猛 6% / 基礎 3%，咆嘯再 +2%）
                if (_hasSlAbyss) {
                    player._lrAbyssBeastStack = (player._lrAbyssBeastStack || 0) + 1;
                    if (player._lrAbyssBeastStack >= 2) {
                        player._lrAbyssBeastStack = 0;
                        let _abT = (t && t.curHp > 0 && !t._dead) ? t : mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
                        if (_abT) {
                            let _abDice = _abT.s === 'L' ? wpn.dmgL : wpn.dmgS;
                            let _prevAb = player._lrTempIgnoreHard || 0;
                            player._lrTempIgnoreHard = Math.max(_prevAb, 35);
                            let _abRes;
                            try { _abRes = getPhysicalDmg(_abDice, _abT, wpn, null, false, true, true); }
                            finally { player._lrTempIgnoreHard = _prevAb; }
                            let _abDmg = Math.max(40, Math.floor((_abRes.dmg || 60) * 1.8));
                            _abT.curHp -= _abDmg; _abT.justHit = 'fire'; mobWake(_abT);
                            if (typeof playSpellFx === 'function') { try { playSpellFx('屠宰者：深淵巨獸', _abT); } catch(e){} }
                            let _abHeal = Math.max(1, Math.floor(_abDmg * 0.20));
                            player.hp = Math.min(player.mhp, player.hp + _abHeal);
                            logCombat(`<span class="font-bold text-purple-300">🐉【屠宰者：深淵巨獸】</span>2 層滿溢引爆追斬 <span class="${getMobColor(_abT.lv)}">${_abT.n}</span>，造成 <b>${_abDmg}</b> 點破皮傷害並吸取 <b>${_abHeal}</b> HP！`, 'player-special');
                            if (_abT.curHp <= 0 && _abT !== t) { let _ai = mapState.mobs.findIndex(x => x && x.uid === _abT.uid); if (_ai !== -1) killMob(_ai); }
                        }
                    }
                }
            }
            if (consume && applied && !_slRand) t.weakExpose = 0;
            if (_slRand) _slHitSet.forEach(m => { if (!hasMastery('k_weakness')) m.weakExpose = 0; });   // 🏅 弱點精通不消耗
            if (total > 0) { logCombat(`施放 <span style="font-weight:700;color:#7dd3fc">${sk.n}</span>，${_slRand ? `亂舞斬擊造成 [${log.join(', ')}] 共 ${total} 點傷害` : `連續斬擊 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 [${log.join(', ')}] 共 ${total} 點傷害${bonus > 0 ? `（弱點曝光 每擊+${bonus}）` : ''}`}。`, 'skill'); if (!_slRand && t.curHp <= 0) killMob(mapState.targetIdx); else renderMobs(); }
            else logCombat(`施放 ${sk.n} 未命中。`, 'miss');
            return true;
        }
        // ⚔️ 劍士主動劍技：一般～唯一全 12 招主動技（v3.9 完整實作＋原版技能動畫特效；獨立冷卻已統一由 atkSkillCds 管理）
        if (sk.fencerAtk) {
            if (player.mp < cost) return false;
            let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
            if (!wpn || wpn.isBow || wpn.ranged) return false;   // 需近距離武器
            let _fxKey = sk.fxKey || sk.n;
            // === 全體範圍劍技：地獄火 / 艾斯帕達 ===
            if (sk.fencerAtk === 'hellfire' || sk.fencerAtk === 'espada') {
                let targets = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
                if (!targets.length) return false;
                player.mp -= cost; player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
                let _tot = 0;
                if (sk.fencerAtk === 'espada') {
                    let _prevP = player._fencerPiercePct || 0;
                    if (sk.ignHardSkinPct) player._fencerPiercePct = sk.ignHardSkinPct / 100;
                    let _eMult = (sk.mult || 2.15) * (hasMastery('f_blade') ? 1.15 : 1.0) * (hasMastery('f_flame') ? 1.15 : 1.0);
                    targets.forEach(m => {
                        if (player.dead || !m || m.curHp <= 0 || m._dead) return;
                        let _dice = m.s === 'L' ? wpn.dmgL : wpn.dmgS;
                        let _res = getPhysicalDmg(_dice, m, wpn, null, false, true, true, false);
                        let _d = Math.max(1, Math.floor((_res.dmg || 1) * _eMult * fragileMult(m) * (player._setSwordSaint5 ? 1.15 : 1)));
                        if (typeof egProcessMobIncomingDmg === 'function') _d = egProcessMobIncomingDmg(m, _d, player, true, 'fire', false, { isMagic: false });
                        else if (typeof bossApplyResilienceCap === 'function') _d = bossApplyResilienceCap(m, _d);
                        m.curHp -= _d; m.justHit = 'fire'; m._spellHurt = true; _tot += _d; mobWake(m);
                        if (typeof playSpellFx === 'function') { try { playSpellFx(_fxKey, m); } catch(e){} }
                        if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, _d);
                        if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(m, _d, 'melee', null);
                    });
                    player._fencerPiercePct = _prevP;
                    if (!player.dead && sk.domainDur) {
                        player.buffs.sk_fencer_espada = sk.domainDur;
                        if (typeof playSelfFx === 'function') { try { playSelfFx('艾斯帕達領域'); } catch(e){} }
                        calcStats();
                    }
                } else {
                    let _base = (55 + (player.lv || 1) * 1.15 + ((player.d && (player.d.meleeDmg + player.d.extraDmg)) || 0) * 1.1) * (hasMastery('f_flame') ? 1.40 : 1.0);
                    targets.forEach(m => {
                        if (player.dead || !m || m.curHp <= 0 || m._dead) return;
                        let _mrF = 1 - Math.min(0.45, (m.mr || 0) * 0.004);
                        let _d = Math.max(1, Math.floor(_base * _mrF * elementCounterMult('fire', m.e) * fragileMult(m) * (typeof rlFuryMult === 'function' ? rlFuryMult() : 1) * (player._setSwordSaint5 ? 1.15 : 1)));
                        if (typeof egProcessMobIncomingDmg === 'function') _d = egProcessMobIncomingDmg(m, _d, player, true, 'fire', false, { isMagic: false });
                        else if (typeof bossApplyResilienceCap === 'function') _d = bossApplyResilienceCap(m, _d);
                        m.curHp -= _d; m.justHit = 'fire'; m._spellHurt = true; _tot += _d; mobWake(m);
                        if (typeof playSpellFx === 'function') { try { playSpellFx(_fxKey, m); } catch(e){} }
                        if (hasMastery('f_flame')) m._judgementUntil = state.ticks + 60;
                        if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, _d);
                        if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(m, _d, 'melee', null);
                    });
                }
                if (!player.dead && _tot > 0 && player.skills.includes('sk_fencer_inf_blood')) {
                    player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(_tot * 0.03)));
                }
                if (player.dead) return true;
                if (sk.fencerAtk === 'espada') {
                    logCombat(`施放 <span style="font-weight:700;color:#c084fc;text-shadow:0 0 6px #9333ea;">【${sk.n}】</span>，赤金劍陣天罰轟擊全場 ${targets.length} 名敵人共造成 ${_tot} 點傷害，展開劍聖領域 ${sk.domainDur} 秒！`, 'skill');
                } else {
                    logCombat(`施放 <span style="font-weight:700;color:#fb923c">${sk.n}</span>，烈焰劍波橫掃全場 ${targets.length} 名敵人，共造成 ${_tot} 點傷害${hasMastery('f_flame') ? '（附加審判印記）' : ''}！`, 'skill');
                }
                targets.forEach(m => { if (m && m.curHp <= 0 && !m._dead) { let i = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (i !== -1) killMob(i); } });
                renderMobs();
                return true;
            }
            // === 單體／多段斬擊劍技（瞬擊／劍殺／審判／劍殺：崩裂／幻影：撕裂／幻影：挽歌／瞬擊：挽歌／幻影：斷念／瞬擊：終結／幻影：死亡） ===
            let t = getTarget(); if (!t || t.curHp <= 0) return false;
            player.mp -= cost; player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
            let dice = t.s === 'L' ? wpn.dmgL : wpn.dmgS;
            let _prevPierce = player._fencerPiercePct || 0;
            if (sk.ignHardSkinPct) player._fencerPiercePct = sk.ignHardSkinPct / 100;
            let _hits = sk.hits || 1;
            let _totalDmg = 0, _anyCrit = false, _hitLogs = [];
            for (let _h = 0; _h < _hits; _h++) {
                if (player.dead || !t || t.curHp <= 0) break;
                let _forceCrit = !!(sk.forceCrit || (_hits === 3 && _h === 2) || (sk.bonusCrit && Math.random() * 100 < sk.bonusCrit));
                let res = getPhysicalDmg(dice, t, wpn, null, false, true, true, _forceCrit);
                if (res.crit) _anyCrit = true;
                let _mult = (sk.mult || 1.5) * (hasMastery('f_blade') ? 1.20 : 1.0);
                if (sk.execPct && t.mhp > 0 && (t.curHp / t.mhp) < sk.execPct) _mult *= (sk.execBonus || 1.35);
                if (sk.missingHpScale && t.mhp > 0) _mult *= (1 + Math.max(0, 1 - t.curHp / t.mhp) * sk.missingHpScale);
                let _hd = Math.max(1, Math.floor((res.dmg || 1) * _mult * (player._setSwordSaint5 ? 1.15 : 1)));
                if (typeof egProcessMobIncomingDmg === 'function') _hd = egProcessMobIncomingDmg(t, _hd, player, true, getWpnEle(player.eq.wpn, wpn), false, { isMagic: false });
                else if (typeof bossApplyResilienceCap === 'function') _hd = bossApplyResilienceCap(t, _hd);
                t.curHp -= _hd; t.justHit = getWpnEle(player.eq.wpn, wpn) || 'magic'; mobWake(t);
                _totalDmg += _hd;
                _hitLogs.push(_hd + (res.crit ? '(爆)' : ''));
                if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, t, _hd);
                if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(t, _hd, 'melee', null);
                if (t.curHp > 0) wearHardSkin(t, player.eq.wpn ? player.eq.wpn.id : null, res.heavy, false, true, player.classicMode);
            }
            player._fencerPiercePct = _prevPierce;
            if (typeof playSpellFx === 'function') { try { playSpellFx(_fxKey, t); } catch(e){} }
            if (!player.dead && _totalDmg > 0 && player.skills.includes('sk_fencer_inf_blood')) {
                player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(_totalDmg * 0.03)));
            }
            if (!player.dead && sk.drainHpPct && _totalDmg > 0) {
                player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(_totalDmg * sk.drainHpPct)));
            }
            if (!player.dead && sk.drainMp) {
                player.mp = Math.min(player.mmp, player.mp + sk.drainMp);
            }
            if (!player.dead && sk.healMhpPct && player.mhp > 0) {
                player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(player.mhp * sk.healMhpPct)));
            }
            if (player.dead) return true;
            let _fxTxt = '';
            if (sk.stunChance && t.curHp > 0 && Math.random() < sk.stunChance) {
                if (!t.st) t.st = newMobStatus();
                let _sd = t.boss ? Math.max(5, Math.floor((sk.stunDur || 15) / 2)) : (sk.stunDur || 15);
                t.st.stun = Math.max(t.st.stun || 0, _sd);
                _fxTxt += '（暈眩）';
            }
            if (sk.markDur && t.curHp > 0) { t._judgementUntil = state.ticks + sk.markDur; _fxTxt += '（審判印記）'; }
            if (sk.crackDur && t.curHp > 0) { t._crackUntil = state.ticks + sk.crackDur; _fxTxt += '（崩裂：全傷+15%）'; }
            if (sk.requiemDur && t.curHp > 0) { t._requiemUntil = state.ticks + sk.requiemDur; _fxTxt += '（挽歌：降攻破防）'; }
            if (sk.bleedPct && t.curHp > 0 && typeof applyBleed === 'function') { applyBleed(t, _totalDmg, 5, false, 'player', sk.bleedPct); _fxTxt += '（撕裂流血）'; }
            if (sk.splashPct && _totalDmg > 0) {
                let _spD = Math.max(1, Math.floor(_totalDmg * sk.splashPct)), _spCnt = 0;
                mapState.mobs.forEach((_om, _oi) => {
                    if (!_om || _om === t || _om.curHp <= 0 || _om._dead) return;
                    _om.curHp -= _spD; _om.justHit = 'magic'; mobWake(_om); _spCnt++;
                    if (typeof playSpellFx === 'function') { try { playSpellFx(_fxKey, _om); } catch(e){} }
                    if (_om.curHp <= 0) killMob(_oi);
                });
                if (_spCnt > 0) _fxTxt += `（血芒濺射 ${_spCnt} 敵）`;
            }
            let _nameColor = sk.grade === '唯一' ? '#fbbf24' : (sk.grade === '神話' ? '#facc15' : (sk.grade === '傳說' ? '#c084fc' : (sk.grade === '英雄' ? '#f87171' : (sk.grade === '高級' ? '#4ade80' : '#fda4af'))));
            let _dmgStr = _hits > 1 ? `[${_hitLogs.join(', ')}] 共 ${_totalDmg}` : `${_totalDmg}${_anyCrit ? '（爆擊）' : ''}`;
            logCombat(`施放 <span style="font-weight:700;color:${_nameColor}">${sk.n}</span>，重創 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 ${_dmgStr} 點傷害${_fxTxt}！`, 'skill');
            if (t.curHp <= 0) killMob(mapState.targetIdx); else renderMobs();
            return true;
        }
        // ⚔️ 咆哮：對所有敵人造成 50+(等級-30) 的固定無屬性傷害（不計 MR / DR / 元素）
        if (sk.roarFixed) {
            let targets = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
            if (!targets.length) return false;
            if (player.mp < cost) return false;
            player.mp -= cost; player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
            if (sk.hpCost) player.hp = Math.max(1, player.hp - effHpCost(sk));
            let base = 50 + Math.max(0, (player.lv || 1) - 30);
            targets.forEach(m => { if (player.dead) return; if (!m || m.curHp <= 0 || m._dead) return; let dmg = Math.max(1, Math.floor(base * fragileMult(m) * (typeof rlFuryMult === 'function' ? rlFuryMult() : 1))); m.curHp -= dmg; if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, dmg); m.justHit = 'magic'; m._spellHurt = true; mobWake(m); if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, m); } catch(e){} } if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(m, dmg, 'magic', null); });   // 🎬 v3.0.14 _spellHurt；v5.8 補咆哮震裂特效；補齊 rlFuryMult
            if (player.dead) return true;   // ☠️ v3.5.87 反射反殺：死後不結算擊殺
            logCombat(`施放 <span style="font-weight:700;color:#7dd3fc">${sk.n}</span>，咆哮震懾全場，對所有敵人造成約 ${base} 點固定傷害。`, 'skill');
            targets.forEach(m => { if (m && m.curHp <= 0 && !m._dead) { let i = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (i !== -1) killMob(i); } });
            renderMobs();
            return true;
        }
        // 👑 呼喚盟友：所有上場傭兵立即各發動一次額外攻擊（需有目標與傭兵；消耗 MP30＋攻擊冷卻）
        if (sk.callAllies) {
            let t = getTarget(); if (!t || t.curHp <= 0) return false;
            let allies = (player.allies || []).filter(a => a && a.curHp > 0);
            if (!allies.length) return false;
            if (player.mp < cost) return false;
            player.mp -= cost; player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
            if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }
            logCombat(`<span class="text-amber-300 font-bold">${sk.n}！</span>你號召盟友一同出擊。`, 'player');
            allies.forEach(a => { try { allyAttackOnce(a); } catch(e){} });
            return true;
        }
        // 🐉 控制系異常技（護衛毀滅/恐懼無助/驚悚死神）：固定機率施加自訂異常狀態（驚悚死神無視 MR，已以固定機率處理）
        if (sk.fixedStatus) {
            let t = getTarget(); if (!t || t.curHp <= 0) return false;
            let fs = sk.fixedStatus;
            if (sk.noRecastStatus && t.st && t.st[sk.noRecastStatus] > 0) return false;   // 已有狀態：不重複（不耗 HP/CD）
            player.mp -= cost; player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
            if (sk.hpCost) player.hp = Math.max(1, player.hp - effHpCost(sk));
            if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }   // 🐉 v5.8 補護衛毀滅／恐懼無助／驚悚死神施法特效
            if (Math.random() < fs.chance) {
                if (!t.st) t.st = newMobStatus();
                t.st[fs.kind] = (fs.dur || 16) * 10;
                logCombat(`施放 ${sk.n}，<span class="${getMobColor(t.lv)}">${t.n}</span> 陷入了「${STATUS_NAME[fs.kind] || sk.n}」。`, 'magic');
                if (!state.ff) renderMobs();
            } else {
                logCombat(`施放 ${sk.n}，但未能影響 <span class="${getMobColor(t.lv)}">${t.n}</span>。`, 'miss');
            }
            return true;
        }
        // 🔮 幻術士自訂傷害攻擊：粉碎能量/骷髏毀壞（武器傷害＋強化值，不計武器特效）、心靈破壞（傷害＝消耗MP量＝最大MP5%）
        if (sk.weaponDmg || sk.mpDmgPct) {
            let t = getTarget(); if (!t) return false;
            if (sk.tagReq && !mobHasTag(t, sk.tagReq)) return false;   // 骷髏毀壞：只能對不死
            let spend = cost;
            if (sk.mpDmgPct) { spend = Math.max(1, Math.floor((player.mmp || 0) * sk.mpDmgPct)); if (player.mp < spend) return false; }
            player.mp -= spend; player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
            if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }   // 🔮 v5.8 補粉碎能量／骷髏毀壞／心靈破壞施法特效（即死前播放，確保卡片尚未移除）
            if (sk.instakill && tryInstakill(t, sk.instakill, sk.n, mapState.targetIdx)) return true;   // 🦴 骷髏毀壞：先即死判定（起死回生式·vs不死非BOSS）；成功即死、不再造成傷害
            let dmg;
            if (sk.weaponDmg) {
                let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
                let dice = wpn ? (t.s === 'L' ? wpn.dmgL : wpn.dmgS) : 2;
                let enB = (wpn && player.eq.wpn) ? enhanceWpnBonus(player.eq.wpn.en).dmg : 0;   // 強化值加成
                if (sk.magScale) {
                    // 🔮 粉碎能量：以武器骰作底傷，套原版方向 SP／屬性防禦係數；不計武器特效、必定命中、不受 DR／硬皮減免
                    let _rng = !!(wpn && (wpn.isBow || wpn.ranged));
                    let _dmgB = _rng ? (player.d.rangedDmg || 0) : (player.d.meleeDmg || 0);
                    let _base = roll(1, dice) + _dmgB + enB + (sk.weaponFlat || 0);
                    dmg = Math.max(1, Math.floor(magicBaseDamage(_base, player.d, 0, true) * magicDamageCoef(player.d, magicAttrDefense(t, getWpnEle(player.eq.wpn, wpn)), sk.tier))) + (sk.flatBonus || 0);   // 🦴 骷髏毀壞：統一魔法公式 ×(1+幻術專屬階級/10)＋固定傷害20
                } else {
                    let _preSk = Math.max(1, roll(1, dice) + (player.d.meleeDmg || 0) + enB + (sk.weaponFlat || 0) - (t.dr || 0));
                    let _skPen = (typeof getEntityPersistentHardPen === 'function') ? getEntityPersistentHardPen(player, player.eq.wpn, false) : 0;
                    dmg = (typeof applyHardSkinToDmg === 'function') ? applyHardSkinToDmg(_preSk, t, { persistentPen: _skPen, activePen: 0 }).dmg : _preSk;
                }
            } else {
                dmg = spend;   // 心靈破壞：基礎傷害＝消耗 MP，套統一魔法公式與幻術士專屬階級，無屬性、受 MR
                let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr; if (t.st && (t.st.confuse > 0 || t.st.panic > 0)) effMr -= 10;
                dmg = Math.max(1, Math.floor(magicBaseDamage(dmg, player.d, 0, true) * magicDamageCoef(player.d, magicAttrDefense(t, 'none'), sk.tier) * ((player.eq.wpn && (DB.items[player.eq.wpn.id] || {}).spellIgnoreMr) ? 1 : mrMult(Math.max(0, effMr)))));   // 🏺 v3.6.44 血祭儀式短刀：無視魔抗
            }
            dmg = Math.max(1, Math.floor(dmg * fragileMult(t) * illuLvMult(player) * wpnEnFinalMult(player.eq.wpn) * (typeof rlFuryMult === 'function' ? rlFuryMult() : 1) * ((sk.weaponDmg && !sk.magScale && player._setSwordSaint5) ? 1.15 : 1) * elementCounterMult(sk.weaponDmg ? getWpnEle(player.eq.wpn, player.eq.wpn ? DB.items[player.eq.wpn.id] : null) : 'none', t.e)));   // 🔮 幻術士等級加成 ×(1+等級/50)；🔧 武器強化 +11~+20 最終倍率；補齊 rlFuryMult；⚔️ 屬性剋制(僅武器傷害技吃武器屬性)
            let _skW = player.eq.wpn && DB.items[player.eq.wpn.id];
            let _skPhys = !!sk.weaponDmg;
            let _skRng = !!(_skW && (_skW.isBow || _skW.ranged));
            if (typeof egProcessMobIncomingDmg === 'function') dmg = egProcessMobIncomingDmg(t, dmg, player, _skPhys && !_skRng, _skPhys ? getWpnEle(player.eq.wpn, _skW) : 'magic', false, { isMagic: !_skPhys });
            else if (typeof bossApplyResilienceCap === 'function') dmg = bossApplyResilienceCap(t, dmg);
            t.curHp -= dmg; if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, t, dmg); t.justHit = sk.weaponDmg ? getWpnEle(player.eq.wpn, player.eq.wpn ? DB.items[player.eq.wpn.id] : null) : 'magic'; if (!sk.weaponDmg) t._spellHurt = true; mobWake(t);   // 🎬 v3.0.14 純魔法技→hurt(含頭目)
            if (typeof reflectWallOnDamage === 'function' && t._reflectWall) { let _rwW = player.eq.wpn && DB.items[player.eq.wpn.id]; reflectWallOnDamage(t, dmg, sk.weaponDmg ? ((_rwW && (_rwW.isBow || _rwW.ranged)) ? 'ranged' : 'melee') : 'magic', null); }   // 🌑 v3.3.33 血壁空間：玩家技能傷害反射
            if (player.dead) return true;   // ☠️ v3.5.87 反射反殺：死後中止收尾（不結算擊殺）
            if (sk.mpDmgPct && t.st && t.st.mrhalf > 0) t.st.mrhalf = 0;   // 🔧 心靈破壞（魔法）：受一次魔法傷害後解除魔抗減半（與其他魔法路徑一致）
            logCombat(`施放 <span style="font-weight:700;color:#7dd3fc">${sk.n}</span>，對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 ${dmg} 點傷害。`, 'skill');
            if (t.curHp > 0 && sk.status) applyMobStatus(t, sk.status, sk.n, magicDamageCoef(player.d, 0));
            if (t.curHp <= 0) killMob(mapState.targetIdx); else renderMobs();
            return true;
        }
        if(sk.dmgType === 'physical') {
            let t = getTarget();
            if(!t) return false;
            if(sk.reqWpn === 'w2h' && (!player.eq.wpn || !DB.items[player.eq.wpn.id].w2h || DB.items[player.eq.wpn.id].isBow)) {   // 🛡️ v2.6.69 審計#4：「雙手且非弓」——維持雙手限定的同時保留舊版排除弓的設計（w2h 弓不得施放衝擊之暈）
                if (state.ticks - _reqWpnWarnAt > 600) { _reqWpnWarnAt = state.ticks; logSys(`<span class="text-slate-400">${sk.n} 需要「雙手（非弓）武器」，目前武器不符，已暫停施放。</span>`); }   // 🛡️ 審計#15：原本靜默不施放零提示→每 60 秒提示一次
                return false;
            }
            // 三重矢：必須裝備弓（🧹 v3.1.79 大掃除：移除 reqWpn 'nonbow' 死閘——全技能無此值·衝擊之暈實際用 'w2h'·原註解誤導）
            if(sk.reqWpn === 'bow' && (!player.eq.wpn || !DB.items[player.eq.wpn.id].isBow)) return false;
            let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
            let arrowData = null;

            // 👇 施放三重矢等技能時也要扣箭矢（🔧 改在扣 MP/設冷卻「之前」：沒箭時不再空耗 MP 與整段攻擊冷卻）
            if (wpn && wpn.isBow) {
                arrowData = consumeArrow();
                if (!arrowData) return false;
            }
            player.mp -= cost;
            // 👑 魔法精通的免費追加施放是「額外的一次」，它繞過了 521 行的 atkSk 閘門進場，
            //    若在這裡照樣重設冷卻，會把玩家原本已累積的冷卻進度整段吃掉（nextCastCooldown
            //    對正值 current 直接丟棄 carry）→ 平均只剩名目效益的一半。物理與魔法兩條分支都要擋。
            if (!_royalFreeCast) player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);

            let dice = wpn ? (t.s === 'L' ? wpn.dmgL : wpn.dmgS) : 2;
            if (arrowData) {
                dice = t.s === 'L' ? arrowData.dmgL : arrowData.dmgS;
            }

            let hits = sk.hits || 1;
            let _lrTripleBoost = (skId === 'sk_elf_triple' && typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_elf_triple_boost'));
            if (_lrTripleBoost && Math.random() < 0.35) hits += 1;   // 🏹 v5.5 天堂R 妖精【三重矢：加成】35% 機率追加第 4 支精靈加成箭
            // 🗼 騎士范德之劍：施展 衝擊之暈 時，本次技能近距離命中 +1（getPhysicalDmg 讀取，迴圈結束後重置）
            player._skillHitBonus = (skId === 'sk_shock_stun' && wpn && wpn.vanderStunHit && !wpn.isBow) ? 1 : 0;
            let totalDmg = 0, landed = 0, hitsLog = [], killed = false, delayDone = false;
            let _curPhysBon = (typeof rsGetActiveSkillBonus === 'function') ? rsGetActiveSkillBonus(player, sk, [t]) : { mult: 1, forceCrit: false };

            for(let h = 0; h < hits; h++) {
                if(t.curHp <= 0) break;
                if (typeof playArrowFx === 'function') playArrowFx(player, t, h * 90);   // 🏹 v3.2.14 三重矢：每箭一支箭矢序列幀投射物·錯開 90ms 快速連發（取代原 CSS 風彈·非弓技能如衝擊之暈內部 no-op）
                if (_lrTripleBoost) player._lrTempIgnoreHard = 15;
                let res;
                try { res = getPhysicalDmg(dice, t, wpn, arrowData, false, false, false, _curPhysBon.forceCrit); }
                finally { if (_lrTripleBoost) player._lrTempIgnoreHard = 0; }
                if(!res.hit) { if (typeof vfxMiss === 'function') vfxMiss(t); hitsLog.push('Miss'); continue; }
                landed++;
                if (_curPhysBon.mult > 1) res.dmg = Math.max(1, Math.floor(res.dmg * _curPhysBon.mult));
                if (_lrTripleBoost) res.dmg = Math.max(1, Math.floor(res.dmg * 1.22));   // 🏹 v5.5 三重矢：加成 每箭傷害 ×1.22（且無視 15% 硬皮）
                if(sk.skillAddDmg) {
                    let _addD = (skId === 'sk_shock_stun' && typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_knight_force_stun')) ? 45 : sk.skillAddDmg;
                    res.dmg = Math.max(1, res.dmg + _addD);   // ⚔️ 衝擊之暈：+10（習得神話《強迫暈眩》後進化至 +45）
                }
                { let _fht = Math.max((wpn && wpn.fullHpMultTriple) || 1, typeof rsGetTripleFullHpMult === 'function' ? rsGetTripleFullHpMult(player) : 1);
                  if(skId === 'sk_elf_triple' && _fht > 1 && t.curHp === t.hp) res.dmg = Math.max(1, Math.floor(res.dmg * _fht)); }   // 🏺 遺忘者的狙擊弓：三重矢對滿血敵人傷害倍率
                if (player._setSwordSaint5) res.dmg = Math.max(1, Math.floor(res.dmg * 1.15));   // ⚔️ 劍聖 5/5：物理主動技能最終傷害 +15%
                // 🔮 紅獅 5/5 已於 getPhysicalDmg 內套用（避免重複），此處不再乘
                // 遠距離物理技能命中滿血被動怪物，賦予 3 秒延遲（整段只觸發一次）
                if(!delayDone && t.curHp === t.hp && t.beh === '被動' && res.ranged) { t._delayTicks = 30; delayDone = true; }
                if (typeof egProcessMobIncomingDmg === 'function') res.dmg = egProcessMobIncomingDmg(t, res.dmg, player, !res.ranged, getWpnEle(player.eq.wpn, wpn), false, { isMagic: false });
                else if (typeof bossApplyResilienceCap === 'function') res.dmg = bossApplyResilienceCap(t, res.dmg);
                t.curHp -= res.dmg;
                if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, t, res.dmg);
                t.justHit = getWpnEle(player.eq.wpn, wpn);
                if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(t, res.dmg, res.ranged ? 'ranged' : 'melee', null);   // 🌑 v3.4.14 血壁空間：物理技能每擊反射（衝擊之暈/三重矢·玩家傭兵一致）
                if (player.dead) { player._skillHitBonus = 0; return true; }   // ☠️ v3.5.87 反射反殺：死後中止後續箭/擊與收尾（⚠️ 記得歸零范德命中加成）
                totalDmg += res.dmg;
                let mark = (res.heavy && res.crit) ? '會心' : (res.crit ? '爆' : (res.heavy ? '重' : ''));
                hitsLog.push(res.dmg + (mark ? '(' + mark + ')' : ''));
                mobWake(t);
                if(sk.stun) {
                    let _isStunMaster = (skId === 'sk_shock_stun' && typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_knight_force_stun'));
                    let _shockVuln = (typeof lrMobStunBonusChance === 'function') ? lrMobStunBonusChance(t) : 0;
                    let _effStunChance = sk.stunChance == null ? 1 : (sk.stunChance + (_isStunMaster ? 0.15 : 0) + _shockVuln);
                    if (Math.random() < _effStunChance) applyMobStatus(t, { kind:'stun', pbase:sk.stun, dur:6, hitOff: ((wpn && wpn.stunHitBonus && !wpn.isBow) ? Math.round(wpn.stunHitBonus / 5) : 0) + (_isStunMaster ? 3 : 0) }, sk.n);   // ⚔️ 衝擊之暈：10%（習得神話《強迫暈眩》後 → 25%；衝擊之襲靈魂壓制 +15%）；🏛️ 冥皇執行劍 +20%
                    if (_isStunMaster && t.curHp > 0) t._lrStunArmorBreakUntil = state.ticks + 50;   // ⚔️ 強迫暈眩連動強化《衝擊之暈》附加 5 秒破甲(+10% 物傷)
                }
                if(sk.status) applyMobStatus(t, sk.status, sk.n);
                if(t.curHp > 0 && sk.instakill && tryInstakill(t, sk.instakill, sk.n, mapState.targetIdx)) { killed = true; break; }
            }
            player._skillHitBonus = 0;   // 🗼 重置：范德之劍命中加成僅作用於本次技能

            if(landed > 0) {
                if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }   // ⚔️ v5.8 補衝擊之暈／會心一擊物理技能特效
                let detail = hits > 1 ? `[${hitsLog.join(', ')}] 共 ${totalDmg}` : `${totalDmg}`;
                let tag = totalDmg > 0 && hitsLog.some(x => x.includes('爆') || x.includes('會心')) ? 'player-crit' : 'player';
                logCombat(`施放 <span style="font-weight:700;color:#7dd3fc">${sk.n}</span>，對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 ${detail} 點物理傷害。`, 'skill');
                if (totalDmg > 0 && typeof rsTriggerSingleSkillSplash === 'function') rsTriggerSingleSkillSplash(player, t, totalDmg);   // 💥 v7.5 銘文【單體濺射】
                if(t.curHp <= 0) { if(!killed) killMob(mapState.targetIdx); }
                else renderMobs();
            } else {
                logCombat(`施放 ${sk.n} 未命中 <span class="${getMobColor(t.lv)}">${t.n}</span>。`, 'miss');
            }

            // 三重矢：連射發動即判定一次；月光爆裂依「命中次數」判定（每命中一箭各判定一次）
            if (skId === 'sk_elf_triple') {
                if (totalDmg > 0 && typeof lrTryNatureEcho === 'function') lrTryNatureEcho(t, totalDmg, true);   // 🌿 v6.0 自然回聲：單體弓技 40% 彈射
                rapidfireProc(arrowData);   // 連射：發動攻擊即判定（不論三箭是否命中）；每箭各自命中判定
                for (let _m = 0; _m < landed; _m++) moonburstProc(t);   // 月光爆裂：等同命中次數，各 8% 獨立判定（主目標死亡自動轉移）
                wandLightArrowProc(t);   // 共鳴（裝弓時不生效，保留以求一致）
                magicStrikeProc(t);      // 魔擊（裝弓時不生效，保留以求一致）
            }
            return true;
        } else {
            let targets = sk.target === 'all' ? mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead) : [getTarget()].filter(m => m && m.curHp > 0);   // 🛡️ v2.6.69 審計#7：排除同 tick 已死屍體（killMob 只標記·settleDeadMobs 才移除）——原本對屍體結算的傷害會灌進 _burstDmg 使魔爆總量膨脹；與傭兵 allyCastMagic 過濾一致
            if(sk.bossOnly) targets = targets.filter(m => m && m.boss);   // 🌊 頭目限定技能（污濁之水）：非頭目不施放、不扣 MP／冷卻
            if(targets.length === 0) return false;

            // 防止對「已具有該異常狀態」的目標重複施放異常：
            //   僅限「純異常技」（無傷害骰 dmgDice / multiDmg）；可造成傷害又附加異常的技能（如冰矛圍籬）不在此限。
            //   單體：目標已有該狀態即跳過；範圍(target:'all')：所有存活目標都已有該狀態才跳過。跳過時不消耗 MP / 冷卻。
            if(sk.status && !sk.multiDmg && !sk.dmgDice) {
                let live = targets.filter(m => m && m.curHp > 0);
                if(live.length > 0 && live.every(m => m.st && m.st[sk.status.kind] > 0)) return false;
            }
            
            player.mp -= cost;
            // 👑 魔法精通的免費追加施放是「額外的一次」，它繞過了 521 行的 atkSk 閘門進場，
            //    若在這裡照樣重設冷卻，會把玩家原本已累積的冷卻進度整段吃掉（nextCastCooldown
            //    對正值 current 直接丟棄 carry）→ 平均只剩名目效益的一半。物理與魔法兩條分支都要擋。
            if (!_royalFreeCast) player.cds.atkSk = getAutoCastInterval(player, false, player.cds.atkSk);
            if(sk.hpCost && !_echoFree) player.hp = Math.max(1, player.hp - effHpCost(sk));   // 🔮 混亂/幻想/恐慌：扣除 HP 消耗（迴響連發那次免費；🐉 龍血精通減半）

            let totalDmgText = [];
            let _burstDmg = 0;   // 🔧 神官魔杖·魔爆：累計本次魔法總傷害
            let _anyMagCrit = false;
            let _rsMagSkBon = (typeof rsGetActiveSkillBonus === 'function') ? rsGetActiveSkillBonus(player, sk, targets) : { mult: 1, forceCrit: false };
            targets.forEach((t, tidx) => {
                // --- 魔法技能命中滿血被動怪物，賦予 3 秒延遲 ---
                if (t.curHp === t.hp && t.beh === '被動') {
                    t._delayTicks = 30;
                }

                let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr;
                if (t.st && t.st.muddywater > 0) effMr = Math.floor(effMr * 0.75);   // 💧 污濁之水（水蝕）：目標 MR -25%
                let _eMagicMatch = player.cls === 'elf' && hasMastery('e_magic') && sk.ele && sk.ele !== 'none' && sk.ele === player.elfEle;
                if (_eMagicMatch) effMr = Math.floor(effMr * 0.70);   // 🧝 魔導精通：同屬性魔法無視 30% MR
                let _castWpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
                let _wgCast = (typeof getWeaponGradeCombatBonus === 'function') ? getWeaponGradeCombatBonus(player.eq.wpn, player.classicMode) : null;
                let _lrMag = (typeof lrMagicBonusParams === 'function') ? lrMagicBonusParams(player, skId, sk) : null;
                let _ignMrTotal = ((_castWpn && _castWpn.spellIgnoreMrPct) || 0) + (typeof bossRelicIgnoreMrPct === 'function' ? bossRelicIgnoreMrPct(player) : 0) + ((_wgCast && _wgCast.isMagic && _wgCast.ignMrPct) || 0) + ((_lrMag && _lrMag.ignoreMrPct) || 0) + (typeof rsGetSpellIgnoreMrPct === 'function' ? rsGetSpellIgnoreMrPct(player) : 0) + ((t._lrGreatRevealUntil || 0) > state.ticks ? 10 : 0) + ((t._lrInvisBreakUntil || 0) > state.ticks ? 12 : 0);
                if (_ignMrTotal > 0) effMr = (typeof applySpellIgnoreMr === 'function') ? applySpellIgnoreMr(effMr, _ignMrTotal) : Math.floor(effMr * (1 - Math.min(50, _ignMrTotal) / 100));   // 🎯 v4.61.20 統一呼叫 applySpellIgnoreMr（50% 上限）
                let mrFactor = (_castWpn && _castWpn.spellIgnoreMr) ? 1 : mrMult(effMr);   // 🏺 v3.6.44 血祭儀式短刀：施放的傷害魔法無視目標魔法抗性

                let dmgArray = sk.multiDmg || (sk.dmgDice ? [[sk.dmgDice[0], sk.dmgDice[1]]] : []);
                let totalDmg = 0;
                let hitsLog = [];
                let isCrit = _rsMagSkBon.forceCrit || (Math.random() * 100 < (player.d.magicCrit + ((_lrMag && _lrMag.bonusCrit) || 0) + ((typeof lrP10MobCritBonus === 'function') ? lrP10MobCritBonus(t) : 0))) || (typeof hasBossPower === 'function' && hasBossPower(player, 'goat_ambush') && t && t.curHp === t.hp);
                if (isCrit) _anyMagCrit = true;
    
    // SP／屬性防禦係數後乘上 ×(1+法術階級/10)；屬性防禦依每個目標分別計入（支援天堂R 專屬法術 lrTier）。
    let spCoef = magicDamageCoef(player.d, magicAttrDefense(t, sk.ele || 'none'), sk.tier != null ? sk.tier : sk.lrTier);
    let mageDmgMult = 1.0;
    
    let _lichCritAdd = (typeof bossRelicLichCritDmgBonus === 'function') ? bossRelicLichCritDmgBonus(player) : 0;
    let magicCritMult = isCrit ? (1 + (player.d.magicCritDmg + _lichCritAdd) / 100) : 1.0;

                dmgArray.forEach((diceArr, idx) => {
                    let baseMagicDmg = roll(diceArr[0], diceArr[1]);
                    let isLastHit = idx === dmgArray.length - 1;
                    let core = magicBaseDamage(baseMagicDmg, player.d, isLastHit ? (sk.dmgBase || 0) : 0, isLastHit) * spCoef * magicCritMult;

                    let extraMagicDmg = 0;
                    let fixed = 0;

                    let d = Math.floor((core + extraMagicDmg) * mrFactor);
                    d = Math.max(1, d) + fixed;
                    d = Math.max(1, Math.floor(d * elementCounterMult(sk.ele, t.e)));   // ⚔️ 屬性剋制：魔法剋怪 ×1.4、被剋 ×0.6（無屬性→×1）
                    if (idx === 0) d = Math.max(1, Math.floor(d * consumeWetMult(t, sk.ele)));   // 🏺 海洋水晶球：潮濕目標受風屬性魔法傷害 ×2 並解除（只在首段骰結算·避免多段各×2）
                    d = Math.floor(d * mageDmgMult);   // 保留流程相容性；目前不再追加舊法師專屬倍率
                    d = Math.max(1, Math.floor(d * rlFuryMult()));   // 🔮 紅獅5/5(×1.1)＋😡狂怒5/5：攻擊技能最終傷害
                    if (_eMagicMatch) d = Math.max(1, Math.floor(d * 1.50));   // 🧝 魔導精通（平衡補強）：同屬性法術最終傷害 +50%
                    if (player.cls === 'elf' && player.elfEle === 'water' && player.hp >= (player.mhp || 1) * 0.75) d = Math.max(1, Math.floor(d * 1.25));   // 💧 水妖被動【盈水增幅】：HP ≥ 75% 全傷害 +25%
                    d = Math.max(1, Math.floor(d * fragileMult(t) * illuLvMult(player)));    // 🔮 脆弱（白鳥5）；💧 水蝕；🔮 幻術士等級加成 ×(1+等級/50)（幻想/混亂）
                    d = Math.max(1, Math.floor(d * wpnEnFinalMult(player.eq.wpn)));   // 🔧 武器強化 +11~+20：最終傷害倍率（也影響玩家施放的傷害魔法；物理技能走 getPhysicalDmg 已含、不在此處）
                    if (_wgCast && _wgCast.isMagic && _wgCast.magicDmgPct > 0) d = Math.max(1, Math.floor(d * (1 + _wgCast.magicDmgPct / 100)));   // ⚔️ v5.1 法系武器階級魔法傷害倍率
                    totalDmg += d;
                    hitsLog.push(d);
                });
                
                if(dmgArray.length > 0) {
                    if (sk.hpCost && player._setDragonblood5) totalDmg = Math.max(1, Math.floor(totalDmg * 1.28));   // 🐉 龍血5/5：HP消耗技傷害+28%
                    totalDmg = illusionMagicDmg(totalDmg, false);   // 🔮 攻擊技能下拉選單可選的一般傷害法術，不觸發幻覺2/5與5/5
                    totalDmg = Math.max(1, Math.floor(totalDmg * equipSkillDmgMult(sk, skId) * (_autoCastNow ? (_equipWpnField('autoCastDmgMult') || (typeof rsGetMultNum === 'function' ? rsGetMultNum(player, 'autoCastDmgMult', 1) : 1)) : 1)));   // 🏺 遺物 特定技能傷害倍率（冰錐/光箭/究極光裂術 ×1.5）；🐍 枯竭魔杖：auto 施放傷害 ×autoCastDmgMult(1.5)
                    if (typeof bossRelicAllDmgMult === 'function') { let _mbm = bossRelicAllDmgMult(player, t, true); if (_mbm !== 1) totalDmg = Math.max(1, Math.floor(totalDmg * _mbm)); }
                    if (player.d && player.d.overIntDmgPct > 0) totalDmg = Math.max(1, Math.floor(totalDmg * (1 + player.d.overIntDmgPct / 100)));   // 🎯 v4.59 智力 101~500 超越紅利：魔法總傷害 +1%/10點（上限 +40%）
                    if (_lrMag && _lrMag.dmgMult > 1) totalDmg = Math.max(1, Math.floor(totalDmg * _lrMag.dmgMult));   // 🔮 v5.5 天堂R 究極光裂術：剋星最終傷害 ×1.35
                    if (typeof lrMobVulnerabilityMult === 'function') { let _lrMV = lrMobVulnerabilityMult(t, false, false) * ((typeof lrP9MobVulnMult === 'function') ? lrP9MobVulnMult(t, false) : 1) * ((typeof lrP10MobVulnMult === 'function') ? lrP10MobVulnMult(t, false) : 1); if (_lrMV !== 1) totalDmg = Math.max(1, Math.floor(totalDmg * _lrMV)); }   // 🔮 v5.5~v7.1 天堂R 魔法易傷
                    if (typeof lrP10OutDmgMult === 'function') { let _lrMO = lrP10OutDmgMult(player); if (_lrMO !== 1) totalDmg = Math.max(1, Math.floor(totalDmg * _lrMO)); }   // ✨ v7.1 創造魔法武器／變形共鳴／立方化身魔法輸出增益
                    if (typeof rsGetTargetDmgMult === 'function') { let _rsMM = rsGetTargetDmgMult(player, t); if (_rsMM !== 1) totalDmg = Math.max(1, Math.floor(totalDmg * _rsMM)); }   // 💎 v7.0 遺物石種族/屬性/專屬增傷
                    if (typeof rsGetCorruptMagicDmgMult === 'function') { let _rsCm = rsGetCorruptMagicDmgMult(player); if (_rsCm !== 1) totalDmg = Math.max(1, Math.floor(totalDmg * _rsCm)); }   // 🩸 v7.6 混沌腐化【鮮血詠唱】主動法傷 +15%
                    if (typeof rsGetCorruptNonCritMult === 'function') { let _rsMnc = rsGetCorruptNonCritMult(player, isCrit); if (_rsMnc !== 1) totalDmg = Math.max(1, Math.floor(totalDmg * _rsMnc)); }   // 🎲 v7.6 混沌腐化【孤注一擲】非爆擊 -12%
                    if (_rsMagSkBon.mult > 1) totalDmg = Math.max(1, Math.floor(totalDmg * _rsMagSkBon.mult));   // ✨ v7.5 遺物石符文之語／銘文主動技增傷
                    if (player._polyDragonDmgPct > 0 && (typeof isDragonMob === 'function' ? isDragonMob(t) : (t.race || '') === '龍')) totalDmg = Math.max(1, Math.floor(totalDmg * (1 + player._polyDragonDmgPct / 100)));   // 🐉 v7.9.18 【傳說】屠龍者變身：主動魔法對龍族同步增傷
                    { let _ocMag = (typeof playerAspdOverclock === 'function') ? playerAspdOverclock(false) : null; if (_ocMag && _ocMag.magicDmgMult > 1) totalDmg = Math.max(1, Math.floor(totalDmg * _ocMag.magicDmgMult)); }   // ⚡ v4.5 極速超頻法術微幅受惠（上限 +12%）
                    if (typeof egProcessMobIncomingDmg === 'function') totalDmg = egProcessMobIncomingDmg(t, totalDmg, player, false, (sk && sk.ele) || 'magic', false, { isMagic: true });
                    else if (typeof bossApplyResilienceCap === 'function') totalDmg = bossApplyResilienceCap(t, totalDmg);
                    t.curHp -= totalDmg;
                    if (totalDmg > 0 && typeof onCommandOwnerHit === 'function') onCommandOwnerHit(t, 'magic');   // ⚡ 召喚專精：主人法術命中累積號令值（每秒上限 20）
                    // 💰 v4.4 黑市重鑄「嗜血獠牙」法術命中吸血（讓法師／幻術士同享續航，單次最高吸收 15%）
                    if (player.d && player.d.reforgeSpellVamp > 0 && !player.dead && totalDmg > 0) {
                        let _sv = Math.max(1, Math.floor(totalDmg * Math.min(0.15, player.d.reforgeSpellVamp)));
                        let _svOver = Math.max(0, player.hp + _sv - player.mhp);
                        player.hp = Math.min(player.mhp, player.hp + _sv);
                        if (_svOver > 0 && typeof rsAddOverhealShield === 'function') rsAddOverhealShield(player, _svOver);
                    }
                    if (t.curHp > 0 && typeof hasBossPower === 'function' && hasBossPower(player, 'ice_queen_domain')) {
                        if (!t.st) t.st = newMobStatus();
                        t.st.slow = Math.max(t.st.slow || 0, 50);
                        if (!t.boss && Math.random() < 0.15) t.st.freeze = Math.max(t.st.freeze || 0, 20);
                    }
                    if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, t, totalDmg);
                    _burstDmg += totalDmg;   // 🔧 魔爆累計
                    t.justHit = (sk.ele && sk.ele !== 'none') ? sk.ele : 'magic';
                    t._spellHurt = true;   // 🎬 v3.0.14 法術傷害→hurt 動畫(含頭目·renderMobs 頭目閘放行)
                    if (typeof reflectWallOnDamage === 'function') reflectWallOnDamage(t, totalDmg, 'magic', null);   // 🌑 v3.4.14 血壁空間：傷害魔法技能（單體/全體）＝魔法反射（玩家傭兵一致）
                    let multiText = hitsLog.length > 1 ? `[${hitsLog.join(", ")}] (總和: ${totalDmg})` : `${totalDmg}`;
                    if (isCrit) { multiText += " (爆擊!)"; if (typeof lrOnMagicOrQiguCrit === 'function') lrOnMagicOrQiguCrit(player); }
                    totalDmgText.push(`對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 <span class="${isCrit?'text-yellow-500 font-bold':'text-cyan-300'}">${multiText} 點傷害</span>`);
                    if (player.dead) return;   // ☠️ v3.5.87 反射反殺：跳過本目標其餘附帶效果（forEach 內·外層另有總守衛）
                                               // ⚡ v3.5.89 守衛移到傷害訊息 push 之後：原本擋在前面會讓被反殺當下印出「施放 冰矛 -> 」的空箭頭殘缺日誌
                } else {
                    // 純狀態/秒殺類魔法（無傷害骰）：不造成直接傷害，只施加效果
                    t.justHit = (sk.ele && sk.ele !== 'none') ? sk.ele : 'magic';
                    totalDmgText.push(`對 <span class="${getMobColor(t.lv)}">${t.n}</span> 施放`);
                }
                mobWake(t);
                if(typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }   // ⚡ v2.7.15 法術特效：技能有註冊 SPELL_FX 者於目標身上疊播天堂原版特效(純視覺·只有註冊者會播)
                if(t.st && t.st.mrhalf > 0) t.st.mrhalf = 0; // 受一次魔法傷害後解除魔抗減半
                if(sk.lifesteal) { let h = Math.min(totalDmg, player.mhp - player.hp); if(h > 0){ player.hp += h; logCombat(`你吸取了 ${h} 點生命。`, 'heal'); } }
                if(sk.freeze) applyMobStatus(t, { kind:'freeze', pbase:sk.freeze, dur:6 }, sk.n);
                if(sk.status) applyMobStatus(t, sk.status, sk.n, spCoef);
                // 🏺 v3.5.27 水靈的魔力珠：原本不具冰凍效果的水屬性傷害魔法 → pct% 機率附加冰凍 dur 秒（頭目免疫冰凍照舊·經典模式停用特效）
                { let _wfW = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
                  if (_wfW && _wfW.waterFreezeProc && sk.ele === 'water' && dmgArray.length > 0 && !sk.freeze && !(sk.status && sk.status.kind === 'freeze') && !player.classicMode
                      && t.curHp > 0 && !(t.boss && BOSS_IMMUNE.includes('freeze')) && Math.random() * 100 < _wfW.waterFreezeProc.pct) {
                      if (!t.st) t.st = newMobStatus();
                      t.st.freeze = (_wfW.waterFreezeProc.dur || 4) * 10;
                      logCombat(`<span class="font-bold text-sky-300">【${_wfW.n}】</span><span class="${getMobColor(t.lv)}">${t.n}</span> 被寒流冰凍了！`, 'player-special');
                  } }
                if(t.curHp > 0 && typeof lrOnMagicHit === 'function') lrOnMagicHit(t, skId, sk, totalDmg);   // 🔮 v5.5 天堂R 究極光裂術：剋星／永恆減益與禁錮觸發
                if(t.curHp > 0 && sk.instakill) tryInstakill(t, sk.instakill, sk.n, mapState.mobs.findIndex(m => m && m.uid === t.uid));
            });
            if (typeof lrOnMagicCastFinish === 'function') lrOnMagicCastFinish(skId, sk);   // 🔮 v5.5 天堂R 空靈之圈法盾增益
            
            logCombat(`施放 <span style="font-weight:700;color:#7dd3fc">${sk.n}</span> -> ${totalDmgText.join(" | ")}`, 'skill');
            if (player.dead) return true;   // ☠️ v3.5.87 反射反殺：死後不結算擊殺經驗/掉落與後續 proc
            targets.forEach((t) => {
                if(t.curHp <= 0) {
                    let realIdx = mapState.mobs.findIndex(m => m && m.uid === t.uid);
                    if(realIdx !== -1) killMob(realIdx);
                }
            });
            // 🏺 風精靈王的狂嘯：主動施展風屬性傷害魔法時，15% 免費追加一次龍捲風（武器 proc 路徑不會回到此處，避免遞迴）。
            {
                let _ww = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
                if (_ww && _ww.windSpellProcRate && sk.ele === 'wind' && _burstDmg > 0 && Math.random() * 100 < _ww.windSpellProcRate) {
                    let _wt = mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
                    if (_wt) { logCombat(`<span class="font-bold" style="color:#86efac;text-shadow:0 0 6px #16a34a;">【${_ww.n}】</span>狂風共振，額外觸發龍捲風！`, 'player-special'); procFreeMagicSkill(_wt, 'sk_tornado', capWpnEn((player.eq.wpn && player.eq.wpn.en) || 0), false, _ww); }
                }
                // 🌟 伊娃的誓約：主動施展傷害魔法時也可觸發【究極聖潮】
                if (_ww && _ww.mythicPower === 'eva_oath' && _burstDmg > 0 && typeof triggerMythicWeaponPower === 'function') {
                    triggerMythicWeaponPower(player, targets[0], player.eq.wpn, _ww, true);
                }
            }
            // ✦ 王魂傳奇【長老連詠】：每主動施放 3 次傷害法術，恢復 12% 最大 MP 並免費施放流星雨／冰雪暴
            {
                let _ew = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
                let _ep = (_ew && _ew.bossLegendPower && _ew.bossLegendPower.key === 'elder_chain_cast') ? _ew.bossLegendPower : ((typeof hasBossPower === 'function' && hasBossPower(player, 'elder_chain_cast') && player._bossPowerMap.elder_chain_cast) ? player._bossPowerMap.elder_chain_cast.bossLegendPower : null);
                if (_ep && _burstDmg > 0 && !_echoFree && !_royalFreeCast && !player._elderChaining) {
                    player._elderCastCnt = (player._elderCastCnt || 0) + 1;
                    if (player._elderCastCnt >= 3) {
                        player._elderCastCnt = 0;
                        let _mpRec = Math.max(1, Math.floor((player.mmp || 0) * 0.12));
                        player.mp = Math.min(player.mmp, player.mp + _mpRec);
                        let _et = mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
                        logCombat(`<span class="font-bold text-amber-300">✦【${_ep.name}】</span>三詠共鳴！恢復 ${_mpRec} 點 MP${_et ? `，免費釋放【${_ep.spellName}】！` : '！'}`, 'player-special');
                        if (_et && typeof procFreeMagicSkill === 'function') {
                            player._elderChaining = true;
                            try { procFreeMagicSkill(_et, _ep.spell, capWpnEn((player.eq.wpn && player.eq.wpn.en) || 0), false, _ew); }
                            finally { player._elderChaining = false; }
                        }
                        updateUI();
                    }
                }
            }
            // ✦ 方案 A 防具／飾品施法觸發：軍王禁典疊層＋裂魂虹吸／魔力超載／海龍潮汐
            if (_burstDmg > 0 && !player.dead) {
                if (!_echoFree && !_royalFreeCast && !player._elderChaining && typeof hasBossPower === 'function' && hasBossPower(player, 'heruby_grimoire')) {
                    player._herubyStacks = Math.min(5, (player._herubyStacks || 0) + 1);
                    player._herubyStacksUntil = state.ticks + 100;
                    calcStats();
                }
                if (typeof _bossRelicArmorOnAttack === 'function') _bossRelicArmorOnAttack(targets[0], _burstDmg, true, false);
            }
            // 🔧 神官魔杖·魔爆：施放傷害魔法時依機率(單體 智力/100、全體 智力/60)引爆本次傷害30%的無屬性傷害，均分給場上所有敵人
            {
                let _bw = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
                let _didNativeBurst = !!(_bw && _bw.eff === 'magicburst' && _burstDmg > 0 && !player.classicMode);
                if (typeof rsOnSpellCastFinish === 'function') rsOnSpellCastFinish(player, sk, targets, _burstDmg, _didNativeBurst, _anyMagCrit);   // 💎 v7.5 遺物石風暴共鳴／冰凍／魔爆／符文之語／單體濺射
                if (_didNativeBurst) {   // 🎮 經典模式：停用魔爆
                    let _aoe = (sk.target === 'all') || (targets.length > 1);
                    let _msB = hasMastery('m_strike');   // 🏅 v2.6.71：改發魔擊時觸發率比照原生魔擊＝力量/60（不再吃智力/100或/60）
                    if (Math.random() < (_msB ? ((player.d.str || 0) / 60) : ((player.d.int || 0) / (_aoe ? 60 : 100)))) {
                        if (_msB) {   // 🏅 v2.6.70 魔擊精通：持魔爆武器時，魔爆觸發改為發動魔擊（對施放目標·含擴散·不再引爆30%均分）
                            let _mt = (targets && targets.find(x => x && x.curHp > 0)) || mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
                            if (_mt) procMagicStrike(_mt);
                        } else {
                        let _live = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
                        if (_live.length) {
                            let _ex = Math.max(1, Math.floor(_burstDmg * 0.3 / _live.length));   // 🔧 v2.6.63：總量30%均分給場上敵人（原每隻各吃30%）
                            logCombat(`<span class="font-bold" style="color:#f0abfc;text-shadow:0 0 6px #c026d3;">【魔爆】</span>魔力過載爆炸，波及全場！`, 'player-special');
                            _live.forEach((m, i) => {
                                let _d = Math.max(1, Math.floor(_ex * fragileMult(m)));
                                _d = illusionMagicDmg(_d, true, i === 0);
                                if (typeof egProcessMobIncomingDmg === 'function') _d = egProcessMobIncomingDmg(m, _d, player, false, 'none', false, { isMagic: true, noReflect: true });
                                else if (typeof bossApplyResilienceCap === 'function') _d = bossApplyResilienceCap(m, _d);
                                m.curHp -= _d; if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, _d); if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, _d, 'magic'); m.justHit = 'magic'; mobWake(m);   // 🔮 魔爆每次發動只回一次MP，5件仍逐目標生效；🌅 巨大骷髏視為魔法
                                logCombat(`魔爆波及 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${_d} 點無屬性傷害。`, 'player');
                                if (m.curHp <= 0) { let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (ri !== -1) killMob(ri); }
                            });
                        }
                        }
                    }
                }
            }
            renderMobs();
            // 🏅 迴響精通：(11-法術階級)×10% 機率不消耗 MP 立刻再施放一次（連發那次不再觸發迴響）
            let _echoRate = (11 - (sk.tier || 1)) / 10;
            if (sk.target !== 'all') _echoRate *= 2;   // 🏅 迴響精通：單體傷害魔法觸發機率加倍（全體傷害魔法沿用原機率）
            if (hasMastery('m_echo') && !_echoFree && Math.random() < _echoRate) {
                logCombat(`<span class="font-bold" style="color:#93c5fd;text-shadow:0 0 6px #3b82f6;">【迴響精通】</span>${sk.n} 的魔力迴盪不息，再次轟出！`, 'magic');
                _echoFree = true;
                try { castSkill(skId); } finally { _echoFree = false; }
            }
            return true;
        }
    }
    
    if(sk.type === 'buff') {
        if(sk.noRefresh && (player.buffs[skId] || 0) > 0) return false;   // 🔧 烈焰之魂等：效果未結束不可再施放（不刷新）
        if(sk.buffCdTicks && player.cds && player.cds.buffSkillCds && (player.cds.buffSkillCds[skId] || 0) > 0) return false;   // ⚔️👑 v5.9 爆發增益獨立冷卻（權威 30s／十字軍 35s）
        if(sk.reqWpn === 'w2h' && (!player.eq.wpn || !DB.items[player.eq.wpn.id].w2h)) return false;
        if(sk.reqWpnMelee && (!player.eq.wpn || DB.items[player.eq.wpn.id].isBow || DB.items[player.eq.wpn.id].ranged)) return false;   // 🐉 燃燒擊砍：須裝備近距離武器
        if(sk.reqWpnBlunt && (!player.eq.wpn || !(getWeaponTags(player.eq.wpn.id).includes('單手鈍器') || getWeaponTags(player.eq.wpn.id).includes('雙手鈍器')))) return false;   // ⚔️ 戰斧投擲：須裝備單手／雙手鈍器
        if(sk.reqShield && !player.eq.shield && !(player.eq.wpn && getWeaponTags(player.eq.wpn.id).includes('武士刀'))) return false;   // 武士刀：免盾亦可施展
        // 🧙 v3.2.21 玩家召喚類 v2：sk_summon／sk_zombie（造屍術）／sk_elf_summon(2)（屬性精靈）分流到 js/23（多實體·可被攻擊·浮動框）；迷魅與傭兵維持舊 setupSummon 管線
        if(sk.summon) {
            if (typeof SUMMON_V2_SKILLS !== 'undefined' && SUMMON_V2_SKILLS.includes(skId) && typeof summonV2CastFor === 'function') {
                if (!summonV2CastFor(skId, false)) return false;
                player.mp -= cost; calcStats(); return true;
            }
            setupSummon(skId, sk); player.mp -= cost; calcStats(); return true;
        }
        // 🧹 v3.1.79 大掃除：移除不可達的舊版淨化分支（sk_antidote/sk_holy_light/sk_cancel 的 type 皆為 'heal'→一律在上方 heal 淨化分支處理並 return·永遠到不了本 buff 分支；現行規則＝teamCleanseOne 一次只解一人·舊分支「只解玩家自身」語意已過時）
        player.buffs[skId] = (skId === 'sk_warrior_brutal' && typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_warrior_brutal_warrior')) ? 20 : sk.dur;
        if(skId === 'sk_mage_holy_defense' && typeof lrOnHolyDefenseCast === 'function') {
            lrOnHolyDefenseCast(player);   // 🔮 v6.3 法師【神聖防禦】：展開固定傷害吸收聖盾
        }
        if(skId === 'sk_mage_aid_allies' && typeof lrOnAidAlliesCast === 'function') {
            lrOnAidAlliesCast(player);     // ✨ v7.1 法師【援護盟友】：瞬補自身＋最低血量隊友 18% HP
        }
        if(skId === 'sk_warrior_deception' && typeof lrOnWarriorDeceptionCast === 'function') {
            lrOnWarriorDeceptionCast();   // 🪓 v6.1 戰士神話【詭譎】：全場強制嘲諷拉滿仇恨＋3 秒封魔壓制
        }
        if(skId === 'sk_dark_stealth' && typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dark_stealth_assassin')) {
            player._lrStealthCharges = 2;   // 🗡️ v6.0 暗隱術：刺客 必閃層數提升至 2 層
        }
        if(skId === 'sk_mage_holy_barrier_team') {
            // 🔮 v6.0 聖結界(團隊)：一次為自身與全體未倒地隊員賦予 32 秒聖結界
            player.buffs.sk_holy_barrier = Math.max(player.buffs.sk_holy_barrier || 0, sk.dur);
            if (Array.isArray(player.allies)) {
                player.allies.forEach(a => {
                    if (a && !a._downed) {
                        a.buffs = a.buffs || {};
                        a.buffs.sk_holy_barrier = Math.max(a.buffs.sk_holy_barrier || 0, sk.dur);
                    }
                });
            }
        }
        if(sk.buffCdTicks) { if(!player.cds.buffSkillCds) player.cds.buffSkillCds = {}; player.cds.buffSkillCds[skId] = sk.buffCdTicks; }
        applyMoveDashBuffMutex(player, skId);
        if(sk.awaken && player.mastery !== 'k_awaken') { ['sk_dragon_awaken_antares','sk_dragon_awaken_falion','sk_dragon_awaken_baraka','sk_dragon_awaken_lindvior'].forEach(_ak => { if(_ak !== skId) player.buffs[_ak] = 0; }); }   // 🐉 覺醒互斥：非覺醒精通時同時只能維持一種覺醒
        if(sk.haste) player.buffs.haste = Math.max(player.buffs.haste || 0, sk.dur); // 加速術 → 套用 haste 效果
        player.mp -= cost;
        if(sk.hpCost) player.hp = Math.max(1, player.hp - effHpCost(sk));  // 消耗 HP（冥想術/堅固防護/隱身術；🐉 龍血精通減半）
        if(sk.costItem && typeof consumeMaterialById === 'function') consumeMaterialById(sk.costItem.id, sk.costItem.qty || 1);   // 🌀 施法材料扣除（背包優先、不足取倉庫；上方已驗存量。目前僅增益型技能使用 costItem，其他類型若要用需自行在該分支扣除）
        let _healOnCastMsg = '';
        if(sk.healPctOnCast && player.mhp > 0) {
            let _hVal = Math.max(1, Math.floor(player.mhp * sk.healPctOnCast));
            player.hp = Math.min(player.mhp, player.hp + _hVal);
            _healOnCastMsg = `（立即回復 ${_hVal} 點 HP！）`;
        }
        logCombat(`施放 ${sk.n}。${_healOnCastMsg}${sk.msg || ''}`, 'magic');
        calcStats();
        return true;
    }
    return false;
}

// 💤 【休眠機制】團隊 HoT（持續回復）：整條鏈路目前不可達——DB.skills 內已無任何技能宣告 hot/autoBuff
//    （sk_regen 體力回復術／sk_elf_lifebless 生命的祝福 已改為 classicHeal+groupHeal 的「瞬間全隊治癒」）。
//    機制本身完整且正確，刻意保留以便日後新增持續回復技能：只要在 js/00-data.js 該技能加回
//    `hot: { interval: <每跳 tick 數>, ticks: <總跳數> }` 與 `autoBuff: true`，整條鏈路即自動復活。
//    相關落點：js/03 tick 回復迴圈、js/07 applyTeamHot＋施放分支、js/06 傭兵施放、js/08 狀態圖示、js/10 取消打勾結束。
// 🍃 團隊 HoT（生命的祝福 / 體力回復術）單一真相：施放時登錄「全隊持續回復」到 player.hots[skId]。
//   ・player.hots 為 dict(skId→HoT 實例)→不同技能可並存；同 skId 後放覆蓋先放（取代/刷新）。
//   ・dStats＝施法者衍生值(玩家 player.d 或傭兵 ally.d)→spCoef 由施法者魔法傷害決定；每 interval 於 js/03 tick 對「玩家＋全體非倒地傭兵」各回復一次。
function applyTeamHot(skId, sk, dStats, caster) {
    if (!player.hots) player.hots = {};
    let mDmg = (dStats && dStats.magicDmg) || 0;
    // 🏺 v3.1.80 治癒者的恢復魔棒：施放者（玩家或傭兵）持有團體治癒強化武器 → 此 HoT 每跳回復 ×N（施放時快照·中途換武器不影響已存在的 HoT）
    // 🔧 v3.5.94 斷鏈修復：舊碼讀的 hotHealMult 欄位在 DB.items 已零定義（relic_healer_wand 早已遷移為 groupHealMult），
    //    照橫幅配方復活時 _hm 會恆為 1、魔棒對 HoT 完全失效。改走單一真相 healingSpellCasterMult(js/03)，與瞬間治癒同一份欄位。
    //    ⚠️ 該 helper 以 sk.groupHeal 為閘：日後復活的 HoT 技能若要吃魔棒加成，技能定義須保留 groupHeal:true（sk_regen／sk_elf_lifebless 現況即是）。
    let _hm = 1;
    try { if (typeof healingSpellCasterMult === 'function') _hm = Math.max(0, Number(healingSpellCasterMult(sk, caster)) || 1); } catch (e) {}
    player.hots[skId] = { skId: skId, healDice: sk.healDice, healBase: sk.healBase, valDice: sk.valDice, magicDmg: mDmg, spCoef: 1 + (3 * mDmg / 32), interval: sk.hot.interval, ticksLeft: sk.hot.ticks, cd: sk.hot.interval, skName: sk.n, msg: sk.msg, healMult: _hm };
}
function autoActions() {
    let hpPct = (player.hp / player.mhp) * 100;
    let mpPct = (player.mp / player.mmp) * 100;
    
    let potId = document.getElementById('set-pot').value;
    let potThr = parseInt(document.getElementById('set-hp-pot').value) || 0;
    
    let _duelNoPot = (typeof pvpArenaPotionBlocked === 'function') && pvpArenaPotionBlocked();   // 🚫 v3.7.17 決鬥中禁治癒藥水（連「自動購買」一併跳過，免得在場上狂買卻喝不到）
    if (!_duelNoPot && hpPct <= potThr && player.cds.pot <= 0) {
        let item = player.inv.find(i => i.id === potId);
        if (item) useItem(item.uid, true);
        else if (document.getElementById('set-auto-buy-pot').checked) {
            // 自動補貨至100瓶 (三種治癒藥水皆適用)
            let current = player.inv.find(i => i.id === potId);
            let count = current ? current.cnt : 0;
            let needed = 100 - count;
            let unitPrice = shopPrice(DB.items[potId].p);   // 攻城獲勝 8 折亦適用
            if (needed > 0 && player.gold >= needed * unitPrice) {
                player.gold -= needed * unitPrice;
                gainItem(potId, needed, true, true);
                logSys(`自動消耗 ${needed * unitPrice} 金幣購買了 ${needed} 瓶${DB.items[potId].n}。`);
                let fresh = player.inv.find(i => i.id === potId);
                if(fresh) useItem(fresh.uid, true);
            }
        }
    }
    
    const buffs = [   // 🗑️ v3.5.87 刪除六筆 buyId 欄位：v3.3.15「自動購買併入自動使用」時對應 DOM id 已移除·欄位零讀取（自動補購改由缺貨自動買一瓶邏輯處理）
        { id: 'set-haste', pot: 'potion_haste', b: 'haste' },
        { id: 'set-brave', pot: 'potion_brave', b: 'brave', req: 'knight,dragon,warrior,royal,fencer' },
        { id: 'set-blue', pot: 'potion_blue', b: 'blue' },
        { id: 'set-cautious', pot: 'new_item_140', b: 'cautious', req: 'mage,illusion' },
        { id: 'set-elfcookie', pot: 'new_item_139', b: 'elfcookie', req: 'elf' },
        { id: 'set-poly', pot: 'scroll_poly', b: 'poly' },
        { id: 'set-magicbarrier', pot: 'scroll_magicbarrier', b: 'sk_magic_shield' }
    ];
    buffs.forEach(cfg => {
        if (cfg.b === 'haste' && player._equipHaste) return;   // 裝備常駐加速（伊娃之盾）：不重複喝加速藥水
        if (document.getElementById(cfg.id).checked && (player.buffs[cfg.b] || 0) <= 0) {
            if(cfg.req && !cfg.req.split(',').includes(player.cls)) return;   // 🎮 支援逗號多職業（勇敢藥水 knight,dragon）
            if (cfg.b === 'poly') {
                // v4.33 變身固定選擇＋防燒錢／防誤觸：
                if ((state._polyManualCancelUntil || 0) > Date.now()) return;
                if (player._setPoly) return;
                let _choiceName = player.lastPolyChoice || (player.poly && player.poly.n) || '';
                if (!_choiceName) {
                    let _nowMs = Date.now();
                    if (!state._lastPolyWarnAt || _nowMs - state._lastPolyWarnAt > 60000) {
                        state._lastPolyWarnAt = _nowMs;
                        logSys('<span class="text-amber-300">⚠️ 尚未設定預設變身，自動變身已暫停。請先點「設定變身」或手動使用變形卷軸。</span>');
                    }
                    return;
                }
                let _pf = (typeof findPolyForm === 'function') ? findPolyForm(_choiceName) : null;
                if (!_pf || !_pf.form) return;
                if (typeof polyFormMatchesEquippedWeapon === 'function' && !polyFormMatchesEquippedWeapon(_pf.form)) {
                    let _nowMs = Date.now();
                    if (!state._lastPolyWarnAt || _nowMs - state._lastPolyWarnAt > 60000) {
                        state._lastPolyWarnAt = _nowMs;
                        logSys(`<span class="text-amber-300">⚠️ 當前武器與預設變身「${_choiceName}」不相容，自動變身已暫停（未消耗卷軸／金幣）。</span>`);
                    }
                    return;
                }
                let _chkNormal = (typeof lrCheckMorphUnlock === 'function') ? lrCheckMorphUnlock(_pf.form, player, DB.items.scroll_poly) : { ok: true };
                let _chkHero   = (typeof lrCheckMorphUnlock === 'function') ? lrCheckMorphUnlock(_pf.form, player, DB.items.scroll_poly_hero) : { ok: true };
                let _item = null;
                if (!_chkNormal.itemOk || !_chkNormal.lvOk) {
                    if (_chkHero.itemOk && _chkHero.lvOk) {
                        _item = player.inv.find(i => i.id === 'scroll_poly_hero') || player.inv.find(i => i.id === 'scroll_poly_mythic');
                    } else {
                        _item = player.inv.find(i => i.id === 'scroll_poly_mythic');
                    }
                    if (!_item) {
                        let _nowMs = Date.now();
                        if (!state._lastPolyWarnAt || _nowMs - state._lastPolyWarnAt > 60000) {
                            state._lastPolyWarnAt = _nowMs;
                            let _need = (_chkHero.itemOk && _chkHero.lvOk) ? '【覺醒的英雄變形卷軸】或對應戒指' : '【神話變形卷軸】或對應戒指／信物';
                            logSys(`<span class="text-amber-300">⚠️ 預設變身「${_choiceName}」需要${_need}，已暫停自動變身（不自動購買高價卷軸）。</span>`);
                        }
                        return;
                    }
                    useItem(_item.uid, true);
                    return;
                }
                // 一般卷軸已足夠條件：優先使用背包既有卷軸（若先前用英雄卷軸且已耗盡，自動退回普通 scroll_poly）
                if (player.poly && player.poly._mythicScroll) {
                    _item = player.inv.find(i => i.id === 'scroll_poly_mythic') || player.inv.find(i => i.id === 'scroll_poly_hero') || player.inv.find(i => i.id === cfg.pot);
                } else if (player.poly && player.poly._heroScroll) {
                    _item = player.inv.find(i => i.id === 'scroll_poly_hero') || player.inv.find(i => i.id === cfg.pot);
                } else {
                    _item = player.inv.find(i => i.id === cfg.pot);
                }
                if (_item) {
                    useItem(_item.uid, true);
                } else {
                    let price = shopPrice(DB.items[cfg.pot].p);
                    if (player.gold >= price) {
                        player.gold -= price;
                        gainItem(cfg.pot, 1, true, true);
                        let _newIt = player.inv.find(i => i.id === cfg.pot);
                        if (_newIt) useItem(_newIt.uid, true);
                    }
                }
                return;
            }
            let item = player.inv.find(i => i.id === cfg.pot);
            if(item) {
                 useItem(item.uid, true);
            } else {   // 🧪 v3.3.15 自動使用＝自動購買合併：勾選使用且缺貨→自動買一瓶再用（不再需要獨立「自動購買」勾選；魔法屏障卷軸亦同）
                 let price = shopPrice(DB.items[cfg.pot].p);   // 攻城獲勝 8 折亦適用
                 if(player.gold >= price) {
                     player.gold -= price;
                     gainItem(cfg.pot, 1, true, true);
                     useItem(player.inv.find(i => i.id === cfg.pot).uid, true);
                 }
            }
        }
    });

    // 瞬間移動卷軸：戰鬥中出現 BOSS 時自動使用（自動使用必定為未裝備傳送控制戒指的傳送術效果）
    {
        let tChk = document.getElementById('set-teleport');
        let _hasAvoidTarget = mapState.mobs.some(m => m && !m.noAutoTeleport && (
            (m.boss && shouldAutoAvoidBoss(mapState.current, m)) ||
            (player && player.bossAvoidElites && !m.boss && (m._abyssElite || m._egSpecial || m._grace || (Array.isArray(m._affixes) && m._affixes.length > 0)))
        ));
        if (tChk && tChk.checked && _hasAvoidTarget && !isSiegeArea(mapState.current) && !PURE_BOSS_MAPS.includes(mapState.current) && !state.prideClimb && !state.oblivion && !state.riftRun && !state.storyBattle && mapState.current !== 'story_boss_arena' && (state._manualTpUntil == null || (state.ticks || 0) >= state._manualTpUntil)) {   // 🕒 手動瞬移後 5 秒內不自動瞬移/自動購買；攻城區與純BOSS房(安塔瑞斯/法利昂/巴拉卡斯)：BOSS為目標，不自動瞬移；🔧 卡瑞(noAutoTeleport)與玩家取消勾選的王(shouldAutoAvoidBoss)不觸發自動瞬移；⚡ 勾選 bossAvoidElites 時同步迴避菁英怪（不可個別指定）；🗼 傲慢之塔攀登中不自動瞬移；🌀 時空裂痕與主線劇情戰不自動瞬移逃離頭目
            let item = player.inv.find(i => i.id === 'scroll_teleport');
            if (!item) {
                let _tpCost = shopPrice(DB.items.scroll_teleport.p);   // 攻城獲勝 8 折亦適用
                if (player.gold >= _tpCost) {   // 🧪 v3.3.15 自動使用＝自動購買合併：勾選瞬移且缺貨→自動買一張
                    player.gold -= _tpCost;
                    gainItem('scroll_teleport', 1, true, true);
                    item = player.inv.find(i => i.id === 'scroll_teleport');
                }
            }
            if (item) useItem(item.uid, true);   // silent → 不強制 BOSS
        }
    }

    player.skills.forEach(sid => {   // v4.34 負重改寬鬆：不再暫停自動施法／增益
        let sk = DB.skills[sid];
        if(!sk) return;
        if(sk.type === 'buff') {
            if(sk.haste && (player.buffs.haste > 0 || player._equipHaste)) return;  // 已有加速來源（含裝備常駐），不重複施放
            if(typeof TEAM_AURA_SKILLS !== 'undefined' && TEAM_AURA_SKILLS.includes(sid) && _teamAuraHas(sid, player)) return;   // 團隊光環已有其他隊員維持時不重複施放／扣魔
            // 💨 v3.0.94 強力加速術優先：加速術/強力加速術同時勾選→只施放強力加速術（加速術讓位；原本加速術先施放後 buffs.haste>0 會永遠擋住強力加速術→其 buff 鍵不存在、狀態圖示也不顯示）
            if(sid === 'sk_haste_spell') { let _g = document.getElementById('auto-sk-sk_greater_haste'); if (_g && _g.checked && player.skills.includes('sk_greater_haste')) return; }
            if(sid === 'sk_sunlight' && KING_ROOMS[mapState.current]) return;   // 🔧 軍王之室／底比斯祭壇：日光術無效，跳過自動施放（否則每 tick 被擋下並狂洗系統日誌）
            if(sk.darkStealth && player._darkStealthCd > state.ticks) return;   // 🔧 暗隱術：冷卻中不自動施放（須身上無暗隱術且冷卻結束才再施放）
            if(sk.awaken && player.mastery !== 'k_awaken' && ['sk_dragon_awaken_antares','sk_dragon_awaken_falion','sk_dragon_awaken_baraka','sk_dragon_awaken_lindvior'].some(a => (player.buffs[a]||0) > 0)) return;   // 🐉 覺醒互斥：已有一種覺醒生效時不自動施放其他覺醒（避免互相清除而反覆耗HP/MP）；覺醒精通可同時四種
            if((sk.cube || sk.lrCubeAura) && mapState.current.startsWith('town_')) return;   // 🔮 立方：安全區(村莊)不自動施放，進入狩獵區(非 town_)才展開
            if(sk.stormInterval && mapState.current.startsWith('town_')) return;   // 🌨️🔥 火牢/冰雪颶風等持續傷害增益(STORM_BUFF_SKILLS)：安全區(村莊)無敵人→不自動施放(免空耗 MP/洗版)，與立方/轉換魔法一致
            if(sid === 'sk_zombie' && typeof necroBookEquipped === 'function' && necroBookEquipped(player)) return;   // 🏺 v3.8.12 死靈之書：造屍術改為擊殺觸發的骷髏復生，不施法、不消耗 MP
            if(sk.summon && typeof _petInWild === 'function' && !_petInWild()) return;   // 🧟 v3.2.21 召喚類增益：安全區/無怪區不自動施放（v2 施放會被擋→免反覆嘗試洗版·比照立方/颶風）
            if(sk.costItem && mapState.current.startsWith('town_')) return;   // 🌀 消耗道具型增益：安全區無戰鬥損耗，不自動施放以免白耗材料（手動施放不受限）
            if(sk.buffCdTicks && (mapState.current.startsWith('town_') || (player.cds && player.cds.buffSkillCds && (player.cds.buffSkillCds[sid] || 0) > 0))) return;   // ⚔️👑 v5.9 爆發型長冷卻增益：冷卻中或安全區不自動施放
            // 👑 力盔/敏盔版同效果已生效：跳過自動施放對應的法師/王族魔法版（recomputeStats@4037 會把同名 buff 歸零；若仍自動施放會每 tick 被歸零後反覆重施＝無限洗版）
            if((sid === 'sk_ench_wpn' && (player.buffs.sk_helm_str1||0) > 0) || (sid === 'sk_dex_up' && (player.buffs.sk_helm_dex1||0) > 0) || (sid === 'sk_reveal' && (player.buffs.sk_helm_str2||0) > 0)) return;
            let chk = document.getElementById(`auto-sk-${sid}`);
            if(chk && chk.checked && (!player.buffs[sid] || player.buffs[sid] <= 0)) {
                castSkill(sid);
            }
        } else if(sk.type === 'heal' && sk.autoBuff) {
            // 體力回復術 / 生命的祝福：以增益勾選框維持；castSkill 內部的 healSk 冷卻與 HoT 持續守衛會防止重複施放
            let chk = document.getElementById(`auto-sk-${sid}`);
            if(chk && chk.checked) castSkill(sid);
        } else if(sid === 'sk_antidote' || sid === 'sk_holy_light' || sid === 'sk_cancel') {
            // 淨化類：勾選即自動施放；castSkill 內 _purifyOk 守衛確保僅在有對應負面狀態時才施放、否則不耗 MP/CD
            let chk = document.getElementById(`auto-sk-${sid}`);
            if(!chk || !chk.checked) return;
            if((sid === 'sk_antidote' || sid === 'sk_holy_light') && document.getElementById('auto-sk-sk_cancel')?.checked) return;   // 相消已涵蓋解毒/聖潔之光，跳過
            castSkill(sid);
        }
    });
    // 🤝 v3.4.45 單體輔助共享：玩家有清單內 buff→幫缺的隊友(傭兵)補（v4.34 負重改寬鬆：不再阻斷輔助共享）
    try { if (typeof shareTeamBuffs === 'function') shareTeamBuffs(player); } catch(e){}

    // 轉換魔法已移至 autoCastSpells 每 tick 檢查，實際頻率由 convertSk＋職業／變身 cast 控制。
}

// 🆕 v2.6.28 移除「行動不能中自救淨化」（tryEmergencyDispel）：改為硬控(石化/冰凍/暈眩/麻痺/沉睡)中無法施放淨化，由自由隊員(玩家/傭兵)幫全隊解除（見 castSkillInner heal 分支 + allyTryDispel + teamCleanseStatus）。

// 攻擊／輔助施法各自讀取職業／變身速度；current 用來承接小數 tick 的超時餘數。
function getAutoCastInterval(actor, support, current) {
    let who = actor || player;
    return arguments.length >= 3 ? nextCastCooldown(current, who, !!support) : castIntervalTicks(who, !!support);
}

// 🐍 艾庫艾托的枯竭魔杖：自動施放的傷害技能 消耗MP×2、傷害×1.5（僅 auto 施放路徑；手動施放不受影響）
let _autoCastNow = false;
function _equipWpnField(f) { let w = (player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null; return (w && w[f]) || 0; }
// 自動施放攻擊／治癒／轉換法術：每個 tick 呼叫一次，各欄位獨立冷卻但共用 castIntervalTicks 速度公式
function autoCastSpells() {
    if(!state.running || player.dead) return;
    // v4.34 負重改寬鬆：過重不再暫停自動施法
    let mpPct = (player.mp / player.mmp) * 100;
    let hpPct = (player.hp / player.mhp) * 100;

    // 場上三格皆無敵人時，讓攻擊技能冷卻立即歸零，待怪物一出現即可立即施放
    let hasEnemy = mapState.mobs.some(m => m && m.curHp > 0);
    if(!hasEnemy) { player.cds.atkSk = 0; player.cds.castLock = 0; }

    // ⏱️ v4.65.5 自動攻擊技能 3 欄優先輪轉（主攻 1 → 主攻 2 → 主攻 3）：
    //    冷卻中、目標已中同一削弱狀態、或標籤不符時自動跳下一欄，避免大招冷卻中罰站。
    let atkThr = parseInt(document.getElementById('set-mp-atk').value) || 0;
    let atkTarget = getTarget();
    if(mpPct >= atkThr && atkTarget && (player.cds.castLock || 0) <= 0) {
        let _atkSlots = ['sel-atk-skill', 'sel-atk-skill-2', 'sel-atk-skill-3'];
        for (let _si = 0; _si < _atkSlots.length; _si++) {
            let _el = document.getElementById(_atkSlots[_si]);
            let atkSk = _el ? _el.value : '';
            if (!atkSk) continue;
            if (getSkillCdLeft(player, atkSk) > 0) continue;
            let skDef = DB.skills[atkSk];
            if (!skDef) continue;
            let ikTag = (skDef.instakill && skDef.instakill.tag) || null;
            let needTag = skDef.tagReq || null;
            let _rcKey = getSkillNoRecastStatusKey(skDef);
            let _noRecast = !!(_rcKey && atkTarget.st && atkTarget.st[_rcKey] > 0);
            let _tagOk = (!ikTag || (!atkTarget.boss && mobHasTag(atkTarget, ikTag))) && (!needTag || mobHasTag(atkTarget, needTag));
            if (_noRecast || !_tagOk) continue;
            let _castOk = false;
            _autoCastNow = true;
            try { _castOk = castSkill(atkSk); } finally { _autoCastNow = false; }
            if (_castOk) {
                player.cds.castLock = getAutoCastInterval(player, false, player.cds.castLock);
                break;
            }
        }
    }

    let healSk = document.getElementById('sel-heal-skill').value;
    let healThr = parseInt(document.getElementById('set-mp-heal').value) || 0;
    // 治癒魔法改為「HP <= X%」觸發（與恢復生命藥水相同機制）；MP 是否足夠由 castSkill 內部判斷
    // 🤝 v3.0.94→v3.2.68 隊長治癒也幫隊員/寵物/召喚物：觸發條件改看「全受益池(玩家＋傭兵＋出戰寵物＋召喚物)最低 HP%」——任何成員低於門檻即施放（castSkill 治癒分支自會選 HP% 最低者；原只掃玩家＋傭兵→寵物/召喚受傷不會觸發玩家自動治癒＝與傭兵 allyTryHeal 行為不一致）
    let _teamLowPct = hpPct;
    if (typeof healBeneficiaries === 'function') {
        healBeneficiaries().forEach(m => { if (m === player) return; let _mx = _supMhp(m); if (_mx > 0) { let _p2 = (_supHp(m) / _mx) * 100; if (_p2 < _teamLowPct) _teamLowPct = _p2; } });
    } else {
        (player.allies || []).forEach(a => { if (a && !a._downed && (a.curHp || 0) > 0 && (a.mhp || 0) > 0) { let _p2 = (a.curHp / a.mhp) * 100; if (_p2 < _teamLowPct) _teamLowPct = _p2; } });
    }
    if(healSk && _teamLowPct <= healThr) castSkill(healSk);

    // 轉換魔法（妖精／法師下拉，單選）：安全區暫停、MP 達 90% 以上不轉換；
    // 實際頻率由 convertSk 控制，與攻擊／治癒套用相同職業／變身 cast，不再固定每 3 秒。
    let convSel = document.getElementById('sel-convert-skill');
    let convId = convSel ? convSel.value : '';
    if(!mapState.current.startsWith('town_') && convId && player.skills.includes(convId) && DB.skills[convId] && DB.skills[convId].type === 'convert') {
        let thEl = document.getElementById('set-hp-convert');
        let th = thEl ? (parseFloat(thEl.value) || 0) : 0;
        if(hpPct > th && player.mp < player.mmp * 0.9) castSkill(convId);
    }
}

// 詞綴抽取（新制）：只會隨機產生「祝福的」(bless)；頭目掉落與製作基礎 10%，其他來源基礎 1%。
//    屬性詞綴與遠古系詞綴不再由這些管道隨機產生（改由象牙塔『碧恩』的賦予祝福卷軸取得）。
//    🔮 席琳一般怪仍套用 ×3（瘋狂 ×5）；席琳頭目固定 20%，瘋狂席琳頭目固定 30%。
function rollAffixesNew(baseChance=0.01) {
    baseChance = Number(baseChance);
    if (!Number.isFinite(baseChance)) baseChance = 0.01;
    baseChance = Math.max(0, Math.min(1, baseChance));
    let chance = baseChance;
    if (_sherineLootCtx) {
        let isBossLoot = typeof _lootMobInfo !== 'undefined' && !!(_lootMobInfo && _lootMobInfo.boss);
        chance = isBossLoot ? (_sherineLootCtx.mad ? 0.30 : 0.20) : baseChance * (_sherineLootCtx.mad ? 5 : 3);
    }
    return { attr: false, bless: (lootRng('affixb') < Math.min(1, chance)), anc: false };   // 🎲 committed RNG（防 SL 重抽祝福詞綴）
}
// 🗑️ v3.5.87 移除 rollAffixesOld()：與 rollAffixesNew 早已 byte-identical（新舊詞綴制 v3.1 期合一），
//    唯一呼叫點 js/08 gainItem 已改恆走 rollAffixesNew；affixOld 參數槽保留（位置相容）但不再分派。
// 🩸 v3.6.44 血祭儀式短刀：包裝 castSkillInner——施放前後 MP 差＝實際消耗（涵蓋所有自動技能扣款點·手動 manualCast 不包），
//    自身 HP>200 時受到等同消耗 MP 的固定傷害（HP>200 閘保證不致死）。
if (typeof castSkillInner === 'function' && !castSkillInner._bloodWrapped) {
    let _origCastSkillInner = castSkillInner;
    castSkillInner = function (skId) {
        let _mpB = player ? player.mp : 0;
        let r = _origCastSkillInner.apply(this, arguments);
        try {
            let _spent = _mpB - player.mp;
            if (r && _spent > 0 && player.hp > 200 && !player.dead) {
                let _w = player.eq.wpn && DB.items[player.eq.wpn.id];
                if ((_w && _w.autocastBacklash) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'autocastBacklash'))) { player.hp = Math.max(1, player.hp - _spent); logCombat(`<span class="font-bold text-red-400">【血祭】</span>短刀吸取了你的血肉，受到 ${_spent} 點固定傷害。`, 'enemy'); }
            }
        } catch (e) {}
        return r;
    };
    castSkillInner._bloodWrapped = true;
}
// 🏺 v3.7.52 專精劍術的魔劍士之刀：包裝 castSkillInner——消耗 MP 施放「傷害法術」(type:'atk') 成功後 10 秒，
//    依法術階級提升近傷/近命（js/02 消費）且一般攻擊變成該法術屬性（js/08 getWpnEle 覆蓋·js/03 到期重算）。
if (typeof castSkillInner === 'function' && !castSkillInner._spellbladeWrapped) {
    let _origCastSkillInner2 = castSkillInner;
    castSkillInner = function (skId) {
        let _mpB2 = player ? player.mp : 0;
        let r = _origCastSkillInner2.apply(this, arguments);
        try {
            let _spent2 = _mpB2 - player.mp;
            if (r && _spent2 > 0 && !player.dead) {
                let _w2 = player.eq.wpn && DB.items[player.eq.wpn.id];
                let _sk2 = DB.skills[skId];
                if (((_w2 && _w2.spellbladeBuff) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'spellbladeBuff'))) && _sk2 && _sk2.type === 'atk') {
                    let _sbEle2 = spellbladeSkillElement(_sk2.ele) || null;
                    let _sbWas = (player._spellbladeUntil || 0) > state.ticks && player._spellbladeTier === (_sk2.tier || 1) && player._spellbladeEle === _sbEle2;
                    player._spellbladeUntil = state.ticks + spellbladeDurationTicks();
                    player._spellbladeTier = _sk2.tier || 1;
                    player._spellbladeEle = _sbEle2;
                    if (!_sbWas) calcStats();   // 階級/屬性有變才重算（同法術連發只刷新時限）
                }
            }
        } catch (e) {}
        return r;
    };
    castSkillInner._spellbladeWrapped = true;
}

// ========== 🎯 v4.43 A9：分地圖指定迴避 BOSS（預設全躲；取消勾選的頭目不自動瞬移、照常開打）==========
function shouldAutoAvoidBoss(mapId, mob) {
    if (!mob || !mob.boss) return false;
    let mid = mob.id || '';
    if (!mid || !mapId || !player || !player.bossAvoidAllow) return true;
    let allowList = player.bossAvoidAllow[mapId];
    if (!Array.isArray(allowList) || !allowList.length) return true;
    return !allowList.includes(mid);
}

let _bossAvoidSelMap = '';
function _collectBossAvoidMaps() {
    let list = [];
    if (typeof DB === 'undefined' || !DB || !DB.maps || !DB.mobs) return list;
    let pureSet = new Set(typeof PURE_BOSS_MAPS !== 'undefined' && Array.isArray(PURE_BOSS_MAPS) ? PURE_BOSS_MAPS : []);
    let mapNames = {};
    if (typeof MAP_NAMES !== 'undefined' && MAP_NAMES) Object.assign(mapNames, MAP_NAMES);
    try {
        let sel = document.getElementById('map-select');
        if (sel) Array.from(sel.options).forEach(o => { if (o.value) mapNames[o.value] = o.textContent.trim(); });
    } catch (e) {}
    Object.keys(DB.maps).forEach(mapId => {
        if (String(mapId).startsWith('town_') || pureSet.has(mapId) || mapId === 'story_boss_arena') return;
        if (typeof isSiegeArea === 'function' && isSiegeArea(mapId)) return;
        if (!mapNames[mapId]) return;
        let ids = DB.maps[mapId];
        if (!Array.isArray(ids)) return;
        let seen = new Set();
        let bosses = [];
        ids.forEach(mobId => {
            if (seen.has(mobId)) return;
            seen.add(mobId);
            let m = DB.mobs[mobId];
            if (m && m.boss) bosses.push({ id: mobId, n: m.n || mobId, lv: m.lv || 1 });
        });
        if (bosses.length) {
            list.push({ mapId, name: mapNames[mapId] || mapId, bosses });
        }
    });
    list.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
    return list;
}

function toggleBossAvoidEntry(mapId, mobId, avoidChecked) {
    if (!player) return;
    if (!player.bossAvoidAllow || typeof player.bossAvoidAllow !== 'object') player.bossAvoidAllow = {};
    let arr = Array.isArray(player.bossAvoidAllow[mapId]) ? player.bossAvoidAllow[mapId].slice() : [];
    if (avoidChecked) {
        arr = arr.filter(x => x !== mobId);
    } else if (!arr.includes(mobId)) {
        arr.push(mobId);
    }
    if (arr.length) player.bossAvoidAllow[mapId] = arr;
    else delete player.bossAvoidAllow[mapId];
    if (typeof saveGame === 'function') saveGame();
    renderBossAvoidModalBody();
}

function setMapBossAvoidAll(mapId, avoidAll) {
    if (!player) return;
    if (!player.bossAvoidAllow || typeof player.bossAvoidAllow !== 'object') player.bossAvoidAllow = {};
    if (avoidAll) {
        delete player.bossAvoidAllow[mapId];
    } else {
        let entry = _collectBossAvoidMaps().find(x => x.mapId === mapId);
        if (entry) player.bossAvoidAllow[mapId] = entry.bosses.map(b => b.id);
    }
    if (typeof saveGame === 'function') saveGame();
    renderBossAvoidModalBody();
}

function _ensureBossAvoidModal() {
    let m = document.getElementById('boss-avoid-modal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'boss-avoid-modal';
    m.className = 'hidden fixed inset-0 flex items-center justify-center p-3';
    m.style.cssText = 'z-index:9985;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);padding-top:calc(12px + env(safe-area-inset-top,0px));padding-bottom:calc(12px + env(safe-area-inset-bottom,0px));';
    m.onclick = (e) => { if (e.target === m) closeBossAvoidModal(); };
    m.innerHTML = `
        <div class="w-full max-w-md rounded-xl border border-sky-500/60 text-slate-100 shadow-2xl flex flex-col overflow-hidden" style="background:#0f172a;max-height:85dvh;">
            <div class="flex items-center justify-between px-4 py-3 border-b border-slate-700" style="background:#020617;">
                <div class="font-bold text-sky-300 text-base">🎯 分地圖指定迴避頭目</div>
                <button type="button" onclick="closeBossAvoidModal()" class="btn px-3 py-1 text-xs bg-slate-800 border-slate-600 text-slate-200">關閉</button>
            </div>
            <div id="boss-avoid-modal-body" class="p-4 overflow-y-auto flex flex-col gap-3 text-sm"></div>
        </div>`;
    document.body.appendChild(m);
    return m;
}

function renderBossAvoidModalBody() {
    let body = document.getElementById('boss-avoid-modal-body');
    if (!body) return;
    let maps = _collectBossAvoidMaps();
    if (!maps.length) {
        body.innerHTML = '<div class="text-slate-400 text-center py-4">找不到可設定的頭目地圖。</div>';
        return;
    }
    let curMap = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : '';
    if (!_bossAvoidSelMap || !maps.some(x => x.mapId === _bossAvoidSelMap)) {
        _bossAvoidSelMap = maps.some(x => x.mapId === curMap) ? curMap : maps[0].mapId;
    }
    let active = maps.find(x => x.mapId === _bossAvoidSelMap) || maps[0];
    let allowSet = new Set((player && player.bossAvoidAllow && Array.isArray(player.bossAvoidAllow[active.mapId])) ? player.bossAvoidAllow[active.mapId] : []);
    let customizedCnt = player && player.bossAvoidAllow ? Object.keys(player.bossAvoidAllow).length : 0;

    let opts = maps.map(x => {
        let hasCust = player && player.bossAvoidAllow && Array.isArray(player.bossAvoidAllow[x.mapId]) && player.bossAvoidAllow[x.mapId].length > 0;
        let curTag = x.mapId === curMap ? '★ ' : '';
        return `<option value="${x.mapId}" ${x.mapId === active.mapId ? 'selected' : ''}>${curTag}${x.name} (${x.bosses.length} 王)${hasCust ? ' [已自訂]' : ''}</option>`;
    }).join('');

    let rows = active.bosses.map(b => {
        let avoid = !allowSet.has(b.id);
        return `<label class="flex items-center justify-between gap-2 px-3 py-2 rounded border cursor-pointer" style="background:#020617;border-color:${avoid ? 'rgba(56,189,248,0.55)' : 'rgba(245,158,11,0.55)'};">
            <span class="flex items-center gap-2 min-w-0">
                <input type="checkbox" class="w-4 h-4 shrink-0" ${avoid ? 'checked' : ''} onchange="toggleBossAvoidEntry('${active.mapId}','${b.id}',this.checked)">
                <span class="font-bold text-slate-100 truncate">${b.n}</span>
                <span class="text-xs text-slate-400 shrink-0">Lv.${b.lv}</span>
            </span>
            <span class="text-xs font-bold shrink-0" style="color:${avoid ? '#7dd3fc' : '#fcd34d'};">${avoid ? '🌀 自動瞬移' : '⚔️ 留著照打'}</span>
        </label>`;
    }).join('');

    let _avoidElites = !!(player && player.bossAvoidElites);
    body.innerHTML = `
        <div class="text-xs text-slate-300 leading-relaxed">
            勾選「<b class="text-sky-300">迴避頭目(瞬移)</b>」時生效：<b>打勾＝遇見即瞬移避開</b>（預設全部打勾）；<b>取消打勾＝遇見時不瞬移、照常開打</b>。
            ${customizedCnt > 0 ? `<span class="text-amber-300">（目前已有 ${customizedCnt} 張地圖自訂照打名單）</span>` : ''}
        </div>
        <label class="flex items-center justify-between gap-2 px-3 py-2 rounded border cursor-pointer" style="background:#171026;border-color:${_avoidElites ? 'rgba(192,132,252,0.7)' : 'rgba(71,85,105,0.6)'};">
            <span class="flex items-center gap-2 min-w-0">
                <input type="checkbox" class="w-4 h-4 shrink-0" ${_avoidElites ? 'checked' : ''} onchange="if(player){player.bossAvoidElites=this.checked;if(typeof saveGame==='function')saveGame();renderBossAvoidModalBody();}">
                <span class="min-w-0">
                    <span class="font-bold text-purple-200 block">⚡ 一併迴避菁英／特殊怪（含席琳＆瘋狂席琳）</span>
                    <span class="text-[11px] text-slate-400 block">全域開關：遇見深淵／詞綴菁英、席琳結晶化身等特殊怪與恩賜怪即自動瞬移，不提供個別指定去留</span>
                </span>
            </span>
            <span class="text-xs font-bold shrink-0" style="color:${_avoidElites ? '#d8b4fe' : '#94a3b8'};">${_avoidElites ? '🌀 全避' : '⚔️ 照打'}</span>
        </label>
        <div class="flex items-center gap-2">
            <select id="boss-avoid-map-sel" onchange="_bossAvoidSelMap=this.value;renderBossAvoidModalBody();" class="flex-1 min-w-0 rounded px-2 py-1.5 text-sm" style="background:#020617;color:#f8fafc;border:1px solid #475569;">${opts}</select>
        </div>
        <div class="flex items-center gap-2">
            <button type="button" onclick="setMapBossAvoidAll('${active.mapId}', true)" class="btn flex-1 py-1.5 text-xs font-bold bg-sky-950 border-sky-600 text-sky-200">🌀 本圖全躲</button>
            <button type="button" onclick="setMapBossAvoidAll('${active.mapId}', false)" class="btn flex-1 py-1.5 text-xs font-bold bg-amber-950 border-amber-600 text-amber-200">⚔️ 本圖全打</button>
        </div>
        <div class="flex flex-col gap-1.5">${rows}</div>`;
}

function openBossAvoidModal() {
    let m = _ensureBossAvoidModal();
    let curMap = (typeof mapState !== 'undefined' && mapState && mapState.current) ? mapState.current : '';
    let maps = _collectBossAvoidMaps();
    if (maps.some(x => x.mapId === curMap)) _bossAvoidSelMap = curMap;
    renderBossAvoidModalBody();
    m.classList.remove('hidden');
}

function closeBossAvoidModal() {
    let m = document.getElementById('boss-avoid-modal');
    if (m) m.classList.add('hidden');
}
