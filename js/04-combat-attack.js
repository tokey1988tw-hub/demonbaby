// ✦ 王魂傳奇輔助：林德拜爾的風羽【風暴彈射】（普攻與連射皆可觸發彈射，每 4 擊引爆風龍漩渦）
function _bossRelicWindRicochet(mainTarget, baseDmg) {
    if (!player || player.dead || !(baseDmg > 0) || !mapState || !Array.isArray(mapState.mobs)) return;
    let others = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead && m !== mainTarget);
    if (others.length) {
        let pool = others.slice();
        let picks = [];
        for (let k = 0; k < 2 && pool.length; k++) {
            let ri = Math.floor(Math.random() * pool.length);
            picks.push(pool.splice(ri, 1)[0]);
        }
        picks.forEach(m => {
            if (!m || m.curHp <= 0 || m._dead) return;
            let _rd = Math.max(1, Math.floor(baseDmg * 0.70 * elementCounterMult('wind', m.e) * fragileMult(m)));
            _rd = (typeof egProcessMobIncomingDmg === 'function') ? egProcessMobIncomingDmg(m, _rd, player, false, 'wind', false, { isMagic: false, noReflect: true }) : ((typeof bossApplyResilienceCap === 'function') ? bossApplyResilienceCap(m, _rd) : _rd);
            if (_rd <= 0) return;
            m.curHp -= _rd;
            if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, _rd, 'ranged');
            m.justHit = 'wind'; mobWake(m);
            logCombat(`<span class="font-bold text-emerald-300">✦【風暴彈射】</span>狂風箭矢彈射 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${_rd} 點風屬性穿透傷害！`, 'player-special');
            if (m.curHp <= 0) {
                let idx = mapState.mobs.findIndex(x => x && x.uid === m.uid && !x._dead);
                if (idx !== -1) killMob(idx);
            }
        });
    }
    player._windRicochetHits = (player._windRicochetHits || 0) + 1;
    if (player._windRicochetHits >= 4) {
        player._windRicochetHits = 0;
        let uids = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead).map(m => m.uid);
        if (uids.length) {
            logCombat('<span class="font-bold" style="color:#67e8f9;text-shadow:0 0 8px #06b6d4;">✦【風暴彈射・風龍漩渦】</span>風龍之羽捲起裂空風暴，橫掃全場！', 'player-special');
            uids.forEach(uid => {
                let m = mapState.mobs.find(x => x && x.uid === uid && x.curHp > 0 && !x._dead);
                if (!m) return;
                let _vd = Math.max(1, Math.floor(baseDmg * 2.50 * elementCounterMult('wind', m.e) * fragileMult(m)));
                _vd = (typeof egProcessMobIncomingDmg === 'function') ? egProcessMobIncomingDmg(m, _vd, player, false, 'wind', false, { isMagic: false, noReflect: true }) : ((typeof bossApplyResilienceCap === 'function') ? bossApplyResilienceCap(m, _vd) : _vd);
                if (_vd <= 0) return;
                m.curHp -= _vd;
                if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, _vd, 'ranged');
                m.justHit = 'wind'; m._spellHurt = true; mobWake(m);
                logCombat(`【風龍漩渦】撕裂 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${_vd} 點風屬性傷害！`, 'player-special');
                if (m.curHp <= 0) {
                    let idx = mapState.mobs.findIndex(x => x && x.uid === uid && !x._dead);
                    if (idx !== -1) killMob(idx);
                }
            });
        }
    }
}

// ✦ 王魂傳奇輔助：吉爾塔斯的武官之刃【混沌劍印】（疊至 5 層釋放全場暗黑劍雨）
function _bossRelicChaosSealStack(baseDmg) {
    if (!player || player.dead || !(baseDmg > 0)) return;
    player._chaosSeal = (player._chaosSeal || 0) + 1;
    if (player._chaosSeal >= 5) {
        player._chaosSeal = 0;
        player._chaosSealUntil = 0;
        calcStats();
        let uids = (mapState && Array.isArray(mapState.mobs)) ? mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead).map(m => m.uid) : [];
        if (uids.length) {
            logCombat('<span class="font-bold" style="color:#e879f9;text-shadow:0 0 8px #9333ea;">✦【混沌劍印・暗黑劍雨】</span>五層劍印齊爆，暗黑劍氣傾瀉全場！', 'player-special');
            uids.forEach(uid => {
                let m = mapState.mobs.find(x => x && x.uid === uid && x.curHp > 0 && !x._dead);
                if (!m) return;
                let _cd = Math.max(1, Math.floor(baseDmg * 2.20 * fragileMult(m)));
                _cd = (typeof egProcessMobIncomingDmg === 'function') ? egProcessMobIncomingDmg(m, _cd, player, true, 'none', false, { isMagic: false, noReflect: true }) : ((typeof bossApplyResilienceCap === 'function') ? bossApplyResilienceCap(m, _cd) : _cd);
                if (_cd <= 0) return;
                m.curHp -= _cd;
                if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, _cd, 'melee');
                m.justHit = 'magic'; m._spellHurt = true; mobWake(m);
                logCombat(`【暗黑劍雨】貫穿 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${_cd} 點無視硬皮斬擊傷害！`, 'player-special');
                if (m.curHp <= 0) {
                    let idx = mapState.mobs.findIndex(x => x && x.uid === uid && !x._dead);
                    if (idx !== -1) killMob(idx);
                }
            });
        }
    } else {
        player._chaosSealUntil = state.ticks + 80;
        calcStats();
    }
}

// ✦ 王魂傳奇普攻命中統一派發
function _bossRelicOnHit(wpn, target, result, mainHardSkin) {
    if (!wpn || !wpn.bossLegendPower || !result || !result.hit || !player || player.dead) return;
    let key = wpn.bossLegendPower.key;
    if (key === 'chaos_seal') {
        _bossRelicChaosSealStack(result.dmg);
    } else if (key === 'wind_ricochet') {
        _bossRelicWindRicochet(target, result.dmg);
    } else if (key === 'phoenix_rebirth') {
        if (target && target.curHp > 0 && !target._dead) {
            target._burnDot = { left: 60, dmg: Math.max(25, Math.floor(result.dmg * 0.25)), tick: 10 };
        }
    } else if (key === 'frost_shatter') {
        if (target && target.curHp > 0 && !target._dead) {
            if (!target.st) target.st = newMobStatus();
            target.st.slow = Math.max(target.st.slow || 0, 50);
            target._frostStacks = (target._frostStacks || 0) + 1;
            if (target._frostStacks >= 5) {
                target._frostStacks = 0;
                let _fdRaw = Math.max(1, Math.floor(result.dmg * 3.50 * elementCounterMult('water', target.e) * fragileMult(target)));
                let _fd = (typeof resolveProcDmg === 'function') ? resolveProcDmg(target, _fdRaw, player, 'water') : _fdRaw;
                if (_fd > 0) {
                    target.curHp -= _fd;
                    if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, _fd, 'magic');
                    target.justHit = 'water'; target._spellHurt = true; mobWake(target);
                }
                let _froze = false;
                if (target.curHp > 0 && !target.boss) { target.st.freeze = Math.max(target.st.freeze || 0, 30); _froze = true; }
                logCombat(`<span class="font-bold" style="color:#7dd3fc;text-shadow:0 0 8px #0284c7;">✦【極寒碎冰】</span>五層寒霜爆碎！對 <span class="${getMobColor(target.lv)}">${target.n}</span> 造成 ${_fd} 點無視硬皮冰屬性爆發傷害${_froze ? '並冰凍 3 秒' : ''}！`, 'player-special');
            }
        }
    } else if (key === 'venom_detonate') {
        if (target && target.curHp > 0 && !target._dead && (target.weakExpose || 0) >= 3 && target.st && target.st.poison > 0 && (target.st.poisonDmg || 0) > 0) {
            let _vdRaw = Math.max(1, Math.floor(target.st.poisonDmg * 2.50 * fragileMult(target)));
            let _vd = (typeof resolveProcDmg === 'function') ? resolveProcDmg(target, _vdRaw, player, 'none') : _vdRaw;
            if (_vd > 0) {
                target.curHp -= _vd;
                target.st.poison = 60;
                target.justHit = 'magic'; target._spellHurt = true; mobWake(target);
            }
            let _vh = Math.max(1, Math.floor((player.mhp || 1) * 0.04));
            player.hp = Math.min(player.mhp, player.hp + _vh);
            logCombat(`<span class="font-bold" style="color:#a3e635;text-shadow:0 0 8px #65a30d;">✦【毒龍引爆】</span>引爆劇毒與弱點！對 <span class="${getMobColor(target.lv)}">${target.n}</span> 造成 ${_vd} 點毒爆傷害、刷新毒效並回復 ${_vh} 點 HP！`, 'player-special');
        }
    } else if (key === 'blood_rage') {
        let _brSteps = Math.min(7, Math.max(0, Math.floor((1 - (player.hp || 0) / Math.max(1, player.mhp || 1)) * 10 + 1e-9)));
        if (_brSteps > 0 && result.dmg > 0) {
            let _brHeal = Math.max(1, Math.floor(result.dmg * _brSteps * 0.02));
            player.hp = Math.min(player.mhp, player.hp + _brHeal);
        }
        if (result.heavy && mapState && Array.isArray(mapState.mobs)) {
            let uids = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead && m !== target).map(m => m.uid);
            if (uids.length) {
                logCombat('<span class="font-bold" style="color:#f87171;text-shadow:0 0 8px #dc2626;">✦【血怒斬殺・血月橫掃】</span>重擊引爆猩紅劍波，橫掃周圍敵陣！', 'player-special');
                uids.forEach(uid => {
                    let m = mapState.mobs.find(x => x && x.uid === uid && x.curHp > 0 && !x._dead);
                    if (!m) return;
                    let _bd = Math.max(1, Math.floor(result.dmg * fragileMult(m)));
                    _bd = (typeof egProcessMobIncomingDmg === 'function') ? egProcessMobIncomingDmg(m, _bd, player, true, 'fire', false, { isMagic: false, noReflect: true }) : ((typeof bossApplyResilienceCap === 'function') ? bossApplyResilienceCap(m, _bd) : _bd);
                    if (_bd <= 0) return;
                    m.curHp -= _bd;
                    if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, _bd, 'melee');
                    m.justHit = 'fire'; mobWake(m);
                    logCombat(`【血月橫掃】斬中 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${_bd} 點傷害！`, 'player-special');
                    if (m.curHp <= 0) {
                        let idx = mapState.mobs.findIndex(x => x && x.uid === uid && !x._dead);
                        if (idx !== -1) killMob(idx);
                    }
                });
            }
        }
    } else if (key === 'bone_harvest') {
        if (target && target.boss && state.ticks >= (player._boneBossTick || 0)) {
            player._boneBossTick = state.ticks + 30;
            player._boneHarvest = Math.min(10, (player._boneHarvest || 0) + 1);
            player._boneHarvestUntil = state.ticks + 150;
            calcStats();
            logCombat(`<span class="font-bold text-amber-300">✦【百鬼收割】</span>汲取頭目魂氣（${player._boneHarvest}/10 層，傷害+${player._boneHarvest * 5}%、攻速+${player._boneHarvest * 2}%）。`, 'player-special');
        }
    } else if (key === 'bull_charge') {
        if (result.heavy && mapState && Array.isArray(mapState.mobs)) {
            let _anyBull = false;
            mapState.mobs.forEach(m => { if (m && m.curHp > 0 && !m._dead) { m._bullShatterUntil = state.ticks + 30; if (typeof applyMobSunder === 'function') applyMobSunder(m, 1, { sourceKey: 'player:bull_charge', cap: 4, icdTicks: 10 }); _anyBull = true; } });
            if (_anyBull) logCombat('<span class="font-bold text-amber-300">✦【蠻牛衝陣・破甲震擊】</span>重擊震碎全場敵人防禦 3 秒並施加 1 層碎甲！', 'player-special');
        }
    }
}

// ✦ 方案 A 防具／飾品：攻擊或施法命中派發（裂魂虹吸／魔力超載／破山連拳／永凍結界／海龍潮汐）
function _bossRelicArmorOnAttack(target, dmg, isMagic, isMeleeBasic) {
    if (!player || player.dead || !(dmg > 0) || typeof hasBossPower !== 'function') return;
    // 1. 安迪斯長老的裂魂斗篷【裂魂虹吸】：先釋放蓄積魂能，再吸取 4% HP / 2% MP（溢出回血轉魂能）
    if (hasBossPower(player, 'soul_siphon')) {
        if ((player._soulOverflow || 0) > 0 && target && target.curHp > 0 && !target._dead) {
            let _ovd = player._soulOverflow;
            player._soulOverflow = 0;
            target.curHp -= _ovd; target.justHit = 'magic'; target._spellHurt = true; mobWake(target);
            logCombat(`<span class="font-bold" style="color:#c084fc;text-shadow:0 0 6px #9333ea;">✦【裂魂虹吸・魂能解放】</span>溢出生命化為真實魂傷，對 <span class="${getMobColor(target.lv)}">${target.n}</span> 追加 ${_ovd} 點真實傷害！`, 'player-special');
            if (target.curHp <= 0) {
                let ri = mapState.mobs.findIndex(x => x && x.uid === target.uid && !x._dead);
                if (ri !== -1) killMob(ri);
            }
        }
        let _hpLeech = Math.min(Math.max(1, Math.floor((player.mhp || 1) * 0.10)), Math.max(1, Math.floor(dmg * 0.04)));
        let _mpLeech = Math.min(Math.max(1, Math.floor((player.mmp || 1) * 0.08)), Math.max(1, Math.floor(dmg * 0.02)));
        let _missingHp = Math.max(0, (player.mhp || 1) - (player.hp || 0));
        let _over = Math.max(0, _hpLeech - _missingHp);
        player.hp = Math.min(player.mhp, (player.hp || 0) + _hpLeech);
        player.mp = Math.min(player.mmp, (player.mp || 0) + _mpLeech);
        if (_over > 0) {
            let _cap = Math.max(20, Math.floor((player.mhp || 1) * 0.15));
            player._soulOverflow = Math.min(_cap, (player._soulOverflow || 0) + _over);
        }
    }
    // 2. 吉爾塔斯的封印指環【魔力超載】：每次直擊攻擊或法術恢復 3% 最大 MP
    if (hasBossPower(player, 'giltas_overload') && (player.mmp || 0) > 0) {
        let _gMp = Math.max(1, Math.floor(player.mmp * 0.03));
        player.mp = Math.min(player.mmp, (player.mp || 0) + _gMp);
    }
    // 3. 拉曼斯長老的鐵拳【破山連拳】：近戰普攻 35% 追加 100% 無視硬皮重拳、剝除 3 硬皮並弱化 6 秒
    if (isMeleeBasic && hasBossPower(player, 'ramas_fist') && target && target.curHp > 0 && !target._dead && Math.random() < 0.35) {
        let _rfDmg = Math.max(1, Math.floor(dmg * 0.70 * fragileMult(target)));
        target.curHp -= _rfDmg;
        if (typeof applyMobSunder === 'function') applyMobSunder(target, 2, { sourceKey: 'player:ramas_fist', cap: 4, icdTicks: 10 });
        if (!target.st) target.st = newMobStatus();
        target.st.weaken = Math.max(target.st.weaken || 0, 60);
        target.justHit = 'earth'; mobWake(target);
        logCombat(`<span class="font-bold text-amber-300">✦【破山連拳】</span>鐵拳震碎防禦！追加 ${_rfDmg} 點傷害（碎甲 +2 層、弱化 6 秒）！`, 'player-special');
        if (target.curHp <= 0) {
            let ri = mapState.mobs.findIndex(x => x && x.uid === target.uid && !x._dead);
            if (ri !== -1) killMob(ri);
        }
    }
    // 4. 冰之女王的水晶手套【永凍結界】：命中附 5 秒寒霜緩速＋15% 機率冰凍非頭目 2 秒
    if (hasBossPower(player, 'ice_queen_domain') && target && target.curHp > 0 && !target._dead) {
        if (!target.st) target.st = newMobStatus();
        target.st.slow = Math.max(target.st.slow || 0, 50);
        if (!target.boss && Math.random() < 0.15) target.st.freeze = Math.max(target.st.freeze || 0, 20);
    }
    // 5. 法利昂的海淚【海龍潮汐】：每 5 次直擊攻擊／傷害法術席捲全場，附帶潮濕＋水蝕
    if (hasBossPower(player, 'fafurion_tide') && mapState && Array.isArray(mapState.mobs)) {
        player._fafurionTideCnt = (player._fafurionTideCnt || 0) + 1;
        if (player._fafurionTideCnt >= 5) {
            player._fafurionTideCnt = 0;
            let _tdBase = Math.max(120, Math.floor((((player.d && player.d.int) || 10) * 10 + ((player.d && player.d.magicDmg) || 0) * 12 + ((player.d && player.d.extraDmg) || 0) * 6) * (1 + (player.lv || 1) / 40)));
            let _uids = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead).map(m => m.uid);
            if (_uids.length) {
                logCombat('<span class="font-bold" style="color:#38bdf8;text-shadow:0 0 8px #0284c7;">✦【海龍潮汐】</span>深海怒潮奔湧而出，席捲全場敵軍！', 'player-special');
                _uids.forEach(uid => {
                    let m = mapState.mobs.find(x => x && x.uid === uid && x.curHp > 0 && !x._dead);
                    if (!m) return;
                    let _td = Math.max(1, Math.floor(_tdBase * elementCounterMult('water', m.e) * fragileMult(m)));
                    m.curHp -= _td; m.justHit = 'water'; m._spellHurt = true; mobWake(m);
                    if (m.curHp > 0) {
                        m._wetUntil = state.ticks + 100;
                        if (!m.st) m.st = newMobStatus();
                        m.st.muddywater = Math.max(m.st.muddywater || 0, 60);
                    }
                    logCombat(`【海龍潮汐】沖擊 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${_td} 點水屬性傷害（附帶潮濕＋水蝕）！`, 'magic');
                    if (m.curHp <= 0) {
                        let ri = mapState.mobs.findIndex(x => x && x.uid === uid && !x._dead);
                        if (ri !== -1) killMob(ri);
                    }
                });
            }
        }
    }
    // 🐉 v3.9 火龍傳奇盔甲【火龍加護・煉獄貫穿】：攻擊或施法 15% 機率追加無視防禦火焰真傷（CD 4 秒）
    let _drArm = (player.eq && player.eq.armor) ? DB.items[player.eq.armor.id] : null;
    if (_drArm && _drArm.dragonArmorEff === 'valakas' && target && target.curHp > 0 && !target._dead &&
        state.ticks >= (player._valakasArmorCd || 0) && Math.random() < 0.15) {
        player._valakasArmorCd = state.ticks + 40;
        let _vpDmg = 80 + (player.lv || 1) * 2;
        target.curHp -= _vpDmg; target.justHit = 'fire'; target._spellHurt = true; mobWake(target);
        logCombat(`<span class="font-bold" style="color:#fb7185;text-shadow:0 0 6px #be123c;">🔥【火龍加護・煉獄貫穿】</span>熔火焚穿一切防禦，對 <span class="${getMobColor(target.lv)}">${target.n}</span> 追加 ${_vpDmg} 點火焰真實傷害！`, 'player-special');
        if (target.curHp <= 0) {
            let ri = mapState.mobs.findIndex(x => x && x.uid === target.uid && !x._dead);
            if (ri !== -1) killMob(ri);
        }
    }
    // 👁️ v3.9 形象／生命之魔眼【形象洞察】：攻擊或施法 15% 機率進入 3 秒必爆＋最終傷害 +15%（CD 12 秒）
    let _drEye = (player.eq && player.eq.eye) ? DB.items[player.eq.eye.id] : null;
    if (_drEye && _drEye.eyeFigure && state.ticks >= (player._eyeFigureCdUntil || 0) && Math.random() < 0.15) {
        player._eyeFigureCdUntil = state.ticks + 120;
        player._eyeFigureInsightUntil = state.ticks + 30;
        calcStats();
        logCombat(`<span class="font-bold" style="color:#f43f5e;text-shadow:0 0 6px #9f1239;">👁️【${_drEye.n}・形象洞察】</span>看破敵人破綻！3 秒內全傷害必定爆擊且最終傷害 +15%！`, 'player-special');
    }
    // ✨ v4.18x 光龍／絕對的魔眼【聖光裁決】：攻擊或施法 15% 機率淨化並獲得 3 秒最終傷害 +18%、免疫負面狀態（CD 12 秒）
    if (_drEye && _drEye.eyeLight && state.ticks >= (player._eyeLightCdUntil || 0) && Math.random() < 0.15) {
        player._eyeLightCdUntil = state.ticks + 120;
        player._eyeLightJudgmentUntil = state.ticks + 30;
        if (player.statuses) {
            ['stun','silence','freeze','stone','paralyze','poison','burn','scald'].forEach(k => { if (player.statuses[k]) player.statuses[k] = 0; });
            player.statuses.burnDmg = 0; player.statuses.scaldDmg = 0;
        }
        calcStats();
        if (typeof playSelfFx === 'function') { try { playSelfFx('聖光裁決'); } catch (e) {} }
        logCombat(`<span class="font-bold" style="color:#fde68a;text-shadow:0 0 6px #ca8a04;">✨【${_drEye.n}・聖光裁決】</span>聖輝淨化全身負面狀態！3 秒內最終傷害 +18% 且免疫控制與異常！`, 'player-special');
    }
    // 🌑 v3.9.5 哈爾巴斯的霸氣【掠影】：攻擊 25% 獲得 4 秒攻速 +20%、近/遠必爆與 ER +10（CD 5 秒，與受擊共用）
    if (_drArm && _drArm.halpasArmorEff === 'majesty' && state.ticks >= (player._halpasMajestyCd || 0) && Math.random() < 0.25) {
        player._halpasMajestyCd = state.ticks + 50;
        player._halpasMajestyUntil = state.ticks + 40;
        calcStats();
        logCombat(`<span class="font-bold" style="color:#d946ef;text-shadow:0 0 6px #701a75;">🌑【哈爾巴斯的信義・掠影】</span>暗影龍翼疾閃！4 秒內攻速 +20%、近／遠必爆、ER +10！`, 'player-special');
    }
    // 🌑 v3.9.5 哈爾巴斯的魅惑【深淵】：施法命中 25% 回 10% MP 並張開 4 秒 -15% 闇界（CD 5 秒，與受擊共用）
    if (isMagic && _drArm && _drArm.halpasArmorEff === 'charm' && state.ticks >= (player._halpasCharmCd || 0) && Math.random() < 0.25) {
        player._halpasCharmCd = state.ticks + 50;
        player._halpasCharmWardUntil = state.ticks + 40;
        let _hm = Math.max(1, Math.floor((player.mmp || 1) * 0.10));
        player.mp = Math.min(player.mmp, (player.mp || 0) + _hm);
        logCombat(`<span class="font-bold" style="color:#a78bfa;text-shadow:0 0 6px #4c1d95;">🌑【哈爾巴斯的信義・深淵】</span>深淵魔力回湧，回復 ${_hm} MP 並展開 4 秒減傷 15% 闇界！`, 'heal');
    }
    // 🌑 v3.9.5 闇龍覺醒圖騰【闇龍威壓】：攻擊或施法 12% 震懾目標 5 秒（對其造成全傷害 +12%，CD 8 秒）
    let _drTotem = (player.eq && player.eq.totem) ? DB.items[player.eq.totem.id] : null;
    if (_drTotem && _drTotem.halpasTotemEff && target && target.curHp > 0 && !target._dead &&
        state.ticks >= (player._halpasTotemCd || 0) && Math.random() < 0.12) {
        player._halpasTotemCd = state.ticks + 80;
        target._halpasOppressUntil = state.ticks + 50;
        logCombat(`<span class="font-bold" style="color:#e879f9;text-shadow:0 0 6px #86198f;">🌑【闇龍威壓】</span>深淵威壓震懾 <span class="${getMobColor(target.lv)}">${target.n}</span>！5 秒內對其全傷害 +12%！`, 'player-special');
    }
    // 👑 v3.9.11 反王神話套裝（4 件共鳴）【霸王闇震】：攻擊 15% 觸發追加暗黑重擊（CD 4 秒）
    if (player._kenSet4 && target && target.curHp > 0 && !target._dead &&
        state.ticks >= (player._kenSet4Cd || 0) && Math.random() < 0.15) {
        player._kenSet4Cd = state.ticks + 40;
        let _kd = Math.max(80, Math.round(120 + (player.d.extraDmg || 0) * 1.5 + (player.d.meleeDmg || 0) * 0.8));
        target.curHp = Math.max(0, target.curHp - _kd);
        if (typeof _dpsAdd === 'function') _dpsAdd('player', _kd);
        if (!state.ff) logCombat(`<span class="font-bold" style="color:#f43f5e;text-shadow:0 0 6px #881337;">👑【霸王闇震】</span>反王套裝共鳴斬裂 <span class="${getMobColor(target.lv)}">${target.n}</span>，造成 <b>${_kd}</b> 點闇黑重擊！`, 'player-special');
        if (target.curHp <= 0 && typeof killMob === 'function') {
            let _ti = mapState.mobs.indexOf(target);
            if (_ti >= 0) killMob(_ti);
        }
    }
    // 🔮 v3.9.11 賽尼斯神話套裝（4 件共鳴）【賽尼斯冰星】：施法／攻擊 15% 觸發追加水火複合魔傷（CD 4 秒）
    if (player._senisSet4 && target && target.curHp > 0 && !target._dead &&
        state.ticks >= (player._senisSet4Cd || 0) && Math.random() < 0.15) {
        player._senisSet4Cd = state.ticks + 40;
        let _sd = Math.max(100, Math.round(140 + (player.d.magicDmg || 0) * 2.0 + ((player.d.intSp || 0) + (player.d.itemSp || 0)) * 3));
        target.curHp = Math.max(0, target.curHp - _sd);
        if (typeof _dpsAdd === 'function') _dpsAdd('player', _sd);
        if (!state.ff) logCombat(`<span class="font-bold" style="color:#c084fc;text-shadow:0 0 6px #581c87;">🔮【賽尼斯冰星】</span>賽尼斯套裝共鳴降下冰星墜擊 <span class="${getMobColor(target.lv)}">${target.n}</span>，造成 <b>${_sd}</b> 點魔導爆發！`, 'player-special');
        if (target.curHp <= 0 && typeof killMob === 'function') {
            let _ti = mapState.mobs.indexOf(target);
            if (_ti >= 0) killMob(_ti);
        }
    }
    // ✨ v3.9.5 光龍覺醒臂章（魔法／迅捷）：施法啟迪／攻擊星疾（CD 8 秒）
    let _drShd = (player.eq && player.eq.shield) ? DB.items[player.eq.shield.id] : null;
    if (isMagic && _drShd && _drShd.aurakiaArmguardEff === 'magic' && state.ticks >= (player._aurakiaMagicCd || 0) && Math.random() < 0.15) {
        player._aurakiaMagicCd = state.ticks + 80;
        player._aurakiaMagicUntil = state.ticks + 40;
        let _am = Math.max(1, Math.floor((player.mmp || 1) * 0.06));
        player.mp = Math.min(player.mmp, (player.mp || 0) + _am);
        logCombat(`<span class="font-bold" style="color:#7dd3fc;text-shadow:0 0 6px #0369a1;">✨【光龍聖護・啟迪】</span>星輝灌注，回復 ${_am} MP 並獲得 4 秒魔法傷害 +10%！`, 'heal');
    }
    if (!isMagic && _drShd && _drShd.aurakiaArmguardEff === 'swift' && state.ticks >= (player._aurakiaSwiftCd || 0) && Math.random() < 0.15) {
        player._aurakiaSwiftCd = state.ticks + 80;
        player._aurakiaSwiftUntil = state.ticks + 40;
        calcStats();
        logCombat(`<span class="font-bold" style="color:#5eead4;text-shadow:0 0 6px #0f766e;">✨【光龍聖護・星疾】</span>光翼加速，4 秒內攻擊速度 +12%！`, 'player-special');
    }
    // 🌟 v3.9.5 七階神話龍族魔法娃娃（哈爾巴斯【闇龍之息】／奧拉奇里亞【聖光恩澤】）
    let _drDoll = (player.eq && player.eq.doll) ? DB.items[player.eq.doll.id] : null;
    if (!isMagic && _drDoll && _drDoll.dollMythicEff === 'halpas' && mapState && Array.isArray(mapState.mobs) &&
        state.ticks >= (player._dollHalpasCd || 0) && Math.random() < 0.10) {
        player._dollHalpasCd = state.ticks + 50;
        let _hbDmg = 120 + (player.lv || 1) * 3;
        let _hUids = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead).map(m => m.uid);
        if (_hUids.length) {
            logCombat(`<span class="font-bold" style="color:#e879f9;text-shadow:0 0 8px #701a75;">🌑【魔法娃娃：哈爾巴斯・闇龍之息】</span>噴吐紫黑暗影龍息轟擊全場（${_hbDmg} 真實傷害）！`, 'player-special');
            _hUids.forEach(uid => {
                let m = mapState.mobs.find(x => x && x.uid === uid && x.curHp > 0 && !x._dead);
                if (!m) return;
                m.curHp -= _hbDmg; m.justHit = 'magic'; m._spellHurt = true; mobWake(m);
                if (m.curHp <= 0) {
                    let ri = mapState.mobs.findIndex(x => x && x.uid === uid && !x._dead);
                    if (ri !== -1) killMob(ri);
                }
            });
        }
    }
    if (_drDoll && _drDoll.dollMythicEff === 'aurakia' && state.ticks >= (player._dollAurakiaCd || 0) && Math.random() < 0.10) {
        player._dollAurakiaCd = state.ticks + 50;
        let _ah = Math.max(1, Math.floor((player.mhp || 1) * 0.06));
        let _am2 = Math.max(1, Math.floor((player.mmp || 1) * 0.06));
        player.hp = Math.min(player.mhp, (player.hp || 0) + _ah);
        player.mp = Math.min(player.mmp, (player.mp || 0) + _am2);
        logCombat(`<span class="font-bold" style="color:#67e8f9;text-shadow:0 0 6px #0284c7;">✨【魔法娃娃：奧拉奇里亞・聖光恩澤】</span>聖輝傾瀉，回復 ${_ah} HP 與 ${_am2} MP！`, 'heal');
    }
    // 🗼 v4.0 支配之塔七階神話娃娃：支配者的真身【支配者審判】
    if (_drDoll && _drDoll.dollMythicEff === 'dominator' && target && target.curHp > 0 && !target._dead &&
        state.ticks >= (player._dollDomCd || 0) && Math.random() < 0.12) {
        player._dollDomCd = state.ticks + 50;
        let _ddmg = 160 + (player.lv || 1) * 4;
        target.curHp = Math.max(0, target.curHp - _ddmg);
        if (typeof _dpsAdd === 'function') _dpsAdd('player', _ddmg);
        let _dh = Math.max(1, Math.floor((player.mhp || 1) * 0.03));
        let _dm = Math.max(1, Math.floor((player.mmp || 1) * 0.03));
        player.hp = Math.min(player.mhp, (player.hp || 0) + _dh);
        player.mp = Math.min(player.mmp, (player.mp || 0) + _dm);
        if (!state.ff) logCombat(`<span class="font-bold" style="color:#fb7185;text-shadow:0 0 8px #9f1239;">🗼【魔法娃娃：支配者的真身・支配者審判】</span>降下深淵真傷斬擊 <span class="${getMobColor(target.lv)}">${target.n}</span>（<b>${_ddmg}</b>），並回復 ${_dh} HP／${_dm} MP！`, 'player-special');
        if (target.curHp <= 0 && typeof killMob === 'function') {
            let _ti = mapState.mobs.indexOf(target);
            if (_ti >= 0) killMob(_ti);
        }
    }
    // 🗼 v4.0 死神戒指【死神收割】：12% 追加暗黑真傷並吸取 3% 最大 HP（CD 4 秒）
    let _hasReaperRing = false;
    if (player.eq) {
        for (let _rk in player.eq) {
            let _re = player.eq[_rk]; if (!_re) continue;
            let _rd = DB.items[_re.id];
            if (_rd && _rd.reaperRingEff) { _hasReaperRing = true; break; }
        }
    }
    if (_hasReaperRing && target && target.curHp > 0 && !target._dead &&
        state.ticks >= (player._reaperRingCd || 0) && Math.random() < 0.12) {
        player._reaperRingCd = state.ticks + 40;
        let _rrDmg = Math.max(120, Math.round(160 + (player.lv || 1) * 3.5 + (player.d.extraDmg || 0) * 1.2 + (player.d.magicDmg || 0) * 1.2));
        target.curHp = Math.max(0, target.curHp - _rrDmg);
        if (typeof _dpsAdd === 'function') _dpsAdd('player', _rrDmg);
        let _rrHeal = Math.max(1, Math.floor((player.mhp || 1) * 0.03));
        player.hp = Math.min(player.mhp, (player.hp || 0) + _rrHeal);
        if (!state.ff) logCombat(`<span class="font-bold" style="color:#fda4af;text-shadow:0 0 6px #881337;">💀【死神收割】</span>死神戒指收割 <span class="${getMobColor(target.lv)}">${target.n}</span> 造成 <b>${_rrDmg}</b> 點暗黑真傷，並吸取 ${_rrHeal} HP！`, 'player-special');
        if (target.curHp <= 0 && typeof killMob === 'function') {
            let _ti = mapState.mobs.indexOf(target);
            if (_ti >= 0) killMob(_ti);
        }
    }
    // 🗼 v4.0 烏格奴斯的臂甲【傲慢破甲】：15% 粉碎目標防禦 5 秒（對其全傷害 +14%，CD 6 秒）
    if (_drShd && _drShd.ugnusArmEff && target && target.curHp > 0 && !target._dead &&
        state.ticks >= (player._ugnusArmCd || 0) && Math.random() < 0.15) {
        player._ugnusArmCd = state.ticks + 60;
        target._ugnusArmorBreakUntil = state.ticks + 50;
        if (!state.ff) logCombat(`<span class="font-bold" style="color:#fb923c;text-shadow:0 0 6px #9a3412;">🔥【傲慢破甲】</span>烏格奴斯的臂甲粉碎 <span class="${getMobColor(target.lv)}">${target.n}</span> 護甲！5 秒內對其全傷害 +14%！`, 'player-special');
    }
    // 🗼 v4.0 死神支配套裝（3 件共鳴）【死神之鐮】：10% 召喚死神之鐮造成 220% 無視防禦暗黑斬擊（CD 4 秒）
    if (player._reaperDomSet3 && target && target.curHp > 0 && !target._dead &&
        state.ticks >= (player._reaperSet3Cd || 0) && Math.random() < 0.10) {
        player._reaperSet3Cd = state.ticks + 40;
        let _basePow = 140 + (player.d.extraDmg || 0) * 2 + (player.d.meleeDmg || 0) + (player.d.rangedDmg || 0) + (player.d.magicDmg || 0) * 1.5;
        let _rsDmg = Math.max(220, Math.round(_basePow * 2.2));
        target.curHp = Math.max(0, target.curHp - _rsDmg);
        if (typeof _dpsAdd === 'function') _dpsAdd('player', _rsDmg);
        if (!state.ff) logCombat(`<span class="font-bold" style="color:#f43f5e;text-shadow:0 0 8px #4c0519;">⚔️【死神支配套裝・死神之鐮】</span>巨鐮斬裂 <span class="${getMobColor(target.lv)}">${target.n}</span>，造成 <b>${_rsDmg}</b> 點無視防禦暗黑重擊！`, 'player-special');
        if (target.curHp <= 0 && typeof killMob === 'function') {
            let _ti = mapState.mobs.indexOf(target);
            if (_ti >= 0) killMob(_ti);
        }
    }
    // 🔥 v4.1 古代魔神 4 件【煉獄業火】＋翠綠魔眼【生命虹吸】
    if (typeof utOnAttackProc === 'function') utOnAttackProc(target);
    // 🏜️🔥🌑 v4.2 傑羅斯的魔杖＆覺醒【星焰審判】＋神話【吉爾塔斯變身戒指・深淵黑焰裁決】
    if (typeof cpOnAttackProc === 'function') cpOnAttackProc(target);
    // 🐉 v4.3 飛龍王的烈焰皮手套【飛龍王火息】
    if (typeof aqwkOnAttackProc === 'function') aqwkOnAttackProc(target);
}

// ✦ 巫妖魂匣（魔力護盾）：受物理／魔法傷害時由 MP 吸收 25% 傷害（1 MP 抵 2 傷）
function _bossRelicLichManaShield(dmg) {
    if (!player || player.dead || !(dmg > 0) || !(player.mp > 0) || typeof hasBossPower !== 'function' || !hasBossPower(player, 'lich_phylactery')) return dmg;
    let want = Math.floor(dmg * 0.25);
    let maxAbsorb = Math.floor(player.mp * 2);
    let absorbed = Math.min(want, maxAbsorb);
    if (absorbed <= 0) return dmg;
    let mpCost = Math.max(1, Math.ceil(absorbed / 2));
    player.mp = Math.max(0, player.mp - mpCost);
    logCombat(`<span class="font-bold text-indigo-300">✦【巫妖魂匣】</span>消耗 ${mpCost} MP 吸收了 ${absorbed} 點傷害！`, 'magic');
    return Math.max(0, dmg - absorbed);
}

// ✦ 方案 A 防具／飾品：受擊派發（白骨不屈／地龍霸體／炎龍領域反燒／永凍結界／軍王結界）
function _bossRelicArmorOnHurt(mob, dmg, isPhysical) {
    if (!player || player.dead || !(dmg > 0)) return;
    if (typeof utArmorOnHurt === 'function') utArmorOnHurt(mob, dmg);   // 🛡️ v4.1 埃癸斯之盾【神盾庇護】受擊反震與減傷結界
    if (typeof hasBossPower !== 'function') return;
    // 1. 巨大骷髏的頭骨【白骨不屈】：疊怨骨層數（上限 5，10 秒）
    if (hasBossPower(player, 'gasha_skull')) {
        player._boneUnyield = Math.min(5, (player._boneUnyield || 0) + 1);
        player._boneUnyieldUntil = state.ticks + 100;
    }
    // 2. 安塔瑞斯的金屬盔甲【地龍霸體】：疊地龍甲（上限 5，每層 DR+8/反傷+40；滿 5 層震碎全場硬皮 4 秒）
    if (hasBossPower(player, 'antaras_bastion')) {
        player._antarasShell = (player._antarasShell || 0) + 1;
        if (player._antarasShell >= 5) {
            player._antarasShell = 0;
            player._antarasShellUntil = 0;
            calcStats();
            let _aqDmg = Math.max(80, Math.floor((player.mhp || 100) * 0.12));
            let _uids = (mapState && Array.isArray(mapState.mobs)) ? mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead).map(m => m.uid) : [];
            if (_uids.length) {
                logCombat('<span class="font-bold" style="color:#fbbf24;text-shadow:0 0 8px #b45309;">✦【地龍霸體・地龍震波】</span>五層地龍甲崩解反震，全場敵人硬皮粉碎 4 秒！', 'player-special');
                _uids.forEach(uid => {
                    let m = mapState.mobs.find(x => x && x.uid === uid && x.curHp > 0 && !x._dead);
                    if (!m) return;
                    let _d = Math.max(1, Math.floor(_aqDmg * elementCounterMult('earth', m.e) * fragileMult(m)));
                    m.curHp -= _d; m.justHit = 'earth'; mobWake(m);
                    if (m.curHp > 0) { m._bullShatterUntil = state.ticks + 40; if (typeof applyMobSunder === 'function') applyMobSunder(m, 1, { sourceKey: 'player:antaras_bastion', cap: 4, icdTicks: 10 }); }
                    logCombat(`【地龍震波】震擊 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${_d} 點地屬性傷害！`, 'player-special');
                    if (m.curHp <= 0) {
                        let ri = mapState.mobs.findIndex(x => x && x.uid === uid && !x._dead);
                        if (ri !== -1) killMob(ri);
                    }
                });
            }
        } else {
            player._antarasShellUntil = state.ticks + 100;
            calcStats();
        }
    }
    // 3. 巴拉卡斯的炎鱗【炎龍領域】：受物理傷害反燒攻擊者 30% 火傷並附 6 秒灼燒
    if (isPhysical && hasBossPower(player, 'valakas_scale') && mob && mob.curHp > 0 && !mob._dead) {
        let _vd = Math.max(1, Math.floor(dmg * 0.30 * elementCounterMult('fire', mob.e) * fragileMult(mob)));
        mob.curHp -= _vd; mob.justHit = 'fire'; mobWake(mob);
        if (mob.curHp > 0) mob._burnDot = { left: 60, dmg: Math.max(25, Math.floor(_vd * 0.5)), tick: 10 };
        logCombat(`<span class="font-bold" style="color:#fb923c;">✦【炎龍領域】</span>炎鱗灼返 <span class="${getMobColor(mob.lv)}">${mob.n}</span>，造成 ${_vd} 點火傷並點燃目標！`, 'player-special');
        if (mob.curHp <= 0) {
            let ri = mapState.mobs.findIndex(x => x && x.uid === mob.uid && !x._dead);
            if (ri !== -1) killMob(ri);
        }
    }
    // 4. 冰之女王的水晶手套【永凍結界】：受擊對攻擊者附加 5 秒緩速＋15% 冰凍
    if (hasBossPower(player, 'ice_queen_domain') && mob && mob.curHp > 0 && !mob._dead) {
        if (!mob.st) mob.st = newMobStatus();
        mob.st.slow = Math.max(mob.st.slow || 0, 50);
        if (!mob.boss && Math.random() < 0.15) mob.st.freeze = Math.max(mob.st.freeze || 0, 20);
    }
    // 5. 冥法軍王海露拜的神官魔法書【軍王禁典】：受擊回 10% HP 並張開 4 秒 -15% 減傷結界（冷卻 6 秒）
    if (hasBossPower(player, 'heruby_grimoire') && player.hp > 0 && state.ticks >= (player._herubyWardCd || 0)) {
        player._herubyWardCd = state.ticks + 60;
        player._herubyWardUntil = state.ticks + 40;
        let _hh = Math.max(1, Math.floor((player.mhp || 1) * 0.10));
        player.hp = Math.min(player.mhp, player.hp + _hh);
        logCombat(`<span class="font-bold text-cyan-300">✦【軍王禁典】</span>觸發軍王結界！回復 ${_hh} HP 並獲得 4 秒減傷 15%！`, 'heal');
    }
    // 🌊 v3.9 法利昂傳奇盔甲【水龍加護・深海湧泉】：受擊 20% 機率回復 8% HP 與 8% MP（CD 5 秒）
    let _drArmH = (player.eq && player.eq.armor) ? DB.items[player.eq.armor.id] : null;
    if (_drArmH && _drArmH.dragonArmorEff === 'fafurion' && player.hp > 0 && state.ticks >= (player._fafurionArmorCd || 0) && Math.random() < 0.20) {
        player._fafurionArmorCd = state.ticks + 50;
        let _fh = Math.max(1, Math.floor((player.mhp || 1) * 0.08));
        let _fm = Math.max(1, Math.floor((player.mmp || 1) * 0.08));
        player.hp = Math.min(player.mhp, player.hp + _fh);
        player.mp = Math.min(player.mmp, (player.mp || 0) + _fm);
        logCombat(`<span class="font-bold" style="color:#38bdf8;text-shadow:0 0 6px #0369a1;">🌊【水龍加護・深海湧泉】</span>清泉湧動，立即回復 ${_fh} HP 與 ${_fm} MP！`, 'heal');
    }
    // 🌪️ v3.9 林德拜爾傳奇盔甲【風龍加護・疾風湧動】：受擊 20% 機率回復 5% MP 並獲得 4 秒攻速 +15%、ER +8（CD 5 秒）
    if (_drArmH && _drArmH.dragonArmorEff === 'lindvior' && player.hp > 0 && state.ticks >= (player._lindviorArmorCd || 0) && Math.random() < 0.20) {
        player._lindviorArmorCd = state.ticks + 50;
        player._lindviorArmorUntil = state.ticks + 40;
        let _lm = Math.max(1, Math.floor((player.mmp || 1) * 0.05));
        player.mp = Math.min(player.mmp, (player.mp || 0) + _lm);
        calcStats();
        logCombat(`<span class="font-bold" style="color:#34d399;text-shadow:0 0 6px #047857;">🌪️【風龍加護・疾風湧動】</span>回復 ${_lm} MP，4 秒內攻速 +15%、ER +8！`, 'player-special');
    }
    // 👁️ v3.9 誕生／生命之魔眼【誕生庇護】：受擊 15% 機率回復 5% HP 並張開 5 秒 -10% 減傷護盾（CD 12 秒）
    let _drEyeH = (player.eq && player.eq.eye) ? DB.items[player.eq.eye.id] : null;
    if (_drEyeH && _drEyeH.eyeBirth && player.hp > 0 && state.ticks >= (player._eyeBirthCdUntil || 0) && Math.random() < 0.15) {
        player._eyeBirthCdUntil = state.ticks + 120;
        player._eyeBirthWardUntil = state.ticks + 50;
        let _bh = Math.max(1, Math.floor((player.mhp || 1) * 0.05));
        player.hp = Math.min(player.mhp, player.hp + _bh);
        logCombat(`<span class="font-bold" style="color:#c084fc;text-shadow:0 0 6px #6b21a8;">👁️【${_drEyeH.n}・誕生庇護】</span>回復 ${_bh} HP，並張開 5 秒承受傷害 -10% 護盾！`, 'heal');
    }
    // 🌑 v4.18x 黑龍／絕對的魔眼【闇龍庇護】：受擊 15% 機率展開 5 秒承受傷害 -12%、MR +15、減傷 +4（CD 12 秒）
    if (_drEyeH && _drEyeH.eyeBlack && player.hp > 0 && state.ticks >= (player._eyeBlackCdUntil || 0) && Math.random() < 0.15) {
        player._eyeBlackCdUntil = state.ticks + 120;
        player._eyeBlackWardUntil = state.ticks + 50;
        calcStats();
        if (typeof playSelfFx === 'function') { try { playSelfFx('闇龍庇護'); } catch (e) {} }
        logCombat(`<span class="font-bold" style="color:#a78bfa;text-shadow:0 0 6px #4c1d95;">🌑【${_drEyeH.n}・闇龍庇護】</span>闇龍之翼護體！5 秒內承受傷害 -12%、MR +15、減傷 +4！`, 'player-special');
    }
    // 🌑 v3.9.5 哈爾巴斯三甲受擊特效（力量霸體／霸氣掠影／魅惑深淵·CD 5 秒）
    if (_drArmH && _drArmH.halpasArmorEff === 'power' && player.hp > 0 && state.ticks >= (player._halpasPowerCd || 0) && Math.random() < 0.25) {
        player._halpasPowerCd = state.ticks + 50;
        let _hh = Math.max(1, Math.floor((player.mhp || 1) * 0.10));
        player.hp = Math.min(player.mhp, player.hp + _hh);
        let _refDmg = Math.floor(100 + (player.lv || 1) * 2.5);
        if (mob && mob.curHp > 0 && !mob._dead) {
            mob.curHp -= _refDmg; mob.justHit = 'magic'; mob._spellHurt = true; mobWake(mob);
            logCombat(`<span class="font-bold" style="color:#e879f9;text-shadow:0 0 6px #701a75;">🌑【哈爾巴斯的信義・霸體】</span>回復 ${_hh} HP，並反震 <span class="${getMobColor(mob.lv)}">${mob.n}</span> ${_refDmg} 點闇龍真實傷害！`, 'heal');
            if (mob.curHp <= 0) {
                let ri = mapState.mobs.findIndex(x => x && x.uid === mob.uid && !x._dead);
                if (ri !== -1) killMob(ri);
            }
        } else {
            logCombat(`<span class="font-bold" style="color:#e879f9;text-shadow:0 0 6px #701a75;">🌑【哈爾巴斯的信義・霸體】</span>回復 ${_hh} HP！`, 'heal');
        }
    }
    // 🔥 v7.9.15 【傳說】煉獄真身・炎魔變身：受擊反彈煉獄火焰傷害（CD 3 秒）
    if (player._polyFireReflect > 0 && player.hp > 0 && mob && mob.curHp > 0 && !mob._dead && state.ticks >= (player._polyFireRefCd || 0)) {
        player._polyFireRefCd = state.ticks + 30;
        let _bfDmg = Math.floor(80 + (player.lv || 1) * 2.0);
        mob.curHp -= _bfDmg; mob.justHit = 'fire'; mob._spellHurt = true; mobWake(mob);
        if (!state.ff) logCombat(`<span class="font-bold text-orange-400">🔥【炎魔煉獄反焰】</span>灼燒反彈 <span class="${getMobColor(mob.lv)}">${mob.n}</span> ${_bfDmg} 點火焰傷害！`, 'player-special');
        if (mob.curHp <= 0) {
            let ri = mapState.mobs.findIndex(x => x && x.uid === mob.uid && !x._dead);
            if (ri !== -1) killMob(ri);
        }
    }
    if (_drArmH && _drArmH.halpasArmorEff === 'majesty' && player.hp > 0 && state.ticks >= (player._halpasMajestyCd || 0) && Math.random() < 0.25) {
        player._halpasMajestyCd = state.ticks + 50;
        player._halpasMajestyUntil = state.ticks + 40;
        calcStats();
        logCombat(`<span class="font-bold" style="color:#d946ef;text-shadow:0 0 6px #701a75;">🌑【哈爾巴斯的信義・掠影】</span>受擊激發暗影反制！4 秒內攻速 +20%、近／遠必爆、ER +10！`, 'player-special');
    }
    if (_drArmH && _drArmH.halpasArmorEff === 'charm' && player.hp > 0 && state.ticks >= (player._halpasCharmCd || 0) && Math.random() < 0.25) {
        player._halpasCharmCd = state.ticks + 50;
        player._halpasCharmWardUntil = state.ticks + 40;
        let _hm2 = Math.max(1, Math.floor((player.mmp || 1) * 0.10));
        player.mp = Math.min(player.mmp, (player.mp || 0) + _hm2);
        logCombat(`<span class="font-bold" style="color:#a78bfa;text-shadow:0 0 6px #4c1d95;">🌑【哈爾巴斯的信義・深淵】</span>回復 ${_hm2} MP，並展開 4 秒減傷 15% 闇界！`, 'heal');
    }
    // ✨ v3.9.5 光龍覺醒臂章受擊特效（征戰淨戰／防禦聖盾·CD 8 秒）
    let _drShdH = (player.eq && player.eq.shield) ? DB.items[player.eq.shield.id] : null;
    if (_drShdH && _drShdH.aurakiaArmguardEff === 'war' && player.hp > 0 && state.ticks >= (player._aurakiaWarCd || 0) && Math.random() < 0.15) {
        player._aurakiaWarCd = state.ticks + 80;
        if (player.statuses) {
            ['stun','freeze','stone','paralyze','silence','magicseal','poison','burn','scald','slow','slowAtk','weaken','disease','blind','potionFrost','foulWater'].forEach(k => { if (player.statuses[k] > 0) player.statuses[k] = 0; });
        }
        let _wh = Math.max(1, Math.floor((player.mhp || 1) * 0.05));
        player.hp = Math.min(player.mhp, player.hp + _wh);
        logCombat(`<span class="font-bold" style="color:#67e8f9;text-shadow:0 0 6px #0369a1;">✨【光龍聖護・淨戰】</span>星光驅散所有異常狀態，並回復 ${_wh} HP！`, 'heal');
    }
    if (_drShdH && _drShdH.aurakiaArmguardEff === 'guard' && player.hp > 0 && state.ticks >= (player._aurakiaGuardCd || 0) && Math.random() < 0.15) {
        player._aurakiaGuardCd = state.ticks + 80;
        player._aurakiaGuardWardUntil = state.ticks + 30;
        logCombat(`<span class="font-bold" style="color:#a5b4fc;text-shadow:0 0 6px #3730a3;">✨【光龍聖護・聖盾】</span>展開星輝聖盾壁壘！3 秒內承受傷害額外 -10%！`, 'player-special');
    }
}

// ✦ 克特之盾【雷霆聖盾】：任意單手武器成功格擋時降下審判落雷（搭克特之劍雙倍）
function _bossRelicKurtAegisStrike(mob) {
    if (!mob || mob.curHp <= 0 || mob._dead || !player || player.dead) return;
    let shd = (player.eq && player.eq.shield) ? DB.items[player.eq.shield.id] : null;
    let baseSp = (shd && shd.judgmentThunder) ? shd.judgmentThunder : { skn: '審判落雷', dice: [5, 20], flat: 60, ele: 'wind', statusMagicHit: { kind: 'paralyze', dur: 3 } };
    let isKurtPair = !!(player.eq && player.eq.wpn && player.eq.wpn.id === 'wpn_kurt_sword');
    let sp = isKurtPair
        ? Object.assign({}, baseSp, { dice: [baseSp.dice[0] * 2, baseSp.dice[1]], flat: (baseSp.flat || 0) * 2 })
        : baseSp;
    logCombat(`<span class="font-bold" style="color:#67e8f9;text-shadow:0 0 8px #0284c7;">✦【雷霆聖盾】</span>格擋引動雷鳴${isKurtPair ? '（克特雙倍共鳴!）' : ''}，召降審判落雷！`, 'player-special');
    _procWeaponSpellHit(mob, sp, capWpnEn((player.eq && player.eq.wpn && player.eq.wpn.en) || 0), true);
}

function playerAttack() {
    let target = getTarget();
    if(!target) return;
    player._faceTgtUid = target.uid;   // 🧭 只記錄可序列化 UID；不可保存怪物物件，否則與 mob→player 面向參照形成循環而使存檔失敗
    delete player._faceTgt;
    if (typeof _playerMorphTrigger === 'function') { try { _playerMorphTrigger('attack'); } catch (e) {} }   // 🧝 v3.0.46 玩家變身 sprite：攻擊動作（含被迴避＝有揮擊）
    // 🔮 幻術士 奇古獸攻擊：裝備奇古獸(必中魔法)或魔劍精通(任意非弓武器套用奇古獸公式) → 走奇古獸路徑，繞過物理命中/迴避
    if (player.cls === 'illusion') {
        let _qw = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
        if (_qw && !_qw.isBow && (_qw.qigu || (player.mastery === 'i_magicsword' && !isWandWeapon(_qw)))) { qiguPlayerAttack(target, _qw); return; }   // 🔮 魔劍精通：排除魔杖（魔杖不轉奇古獸必中路徑）
    }

    let _sureHit = !!player._darkEvadeSure;   // 🔧 迴避精通：下一次一般攻擊必中
    let _sureCrit = !!player._darkEvadeCrit;   // 🔧 迴避精通：迴避後下一次一般攻擊必定爆擊
    if (_sureHit || _sureCrit) { player._darkEvadeSure = false; player._darkEvadeCrit = false; }
    let _assassinCrit = !!player._lrAssassinCritReady;   // 🗡️ v6.0 暗隱術：刺客 閃避後下 1 擊必爆 ×1.45
    if (_assassinCrit) { player._lrAssassinCritReady = false; _sureCrit = true; }
    let _dodgeGraze = false;   // 🆕 基礎擦傷保底：被迴避時是否改判為擦傷（縮小與幻術士奇古獸「繞過命中/迴避」的落差）
    const BASE_DODGE_GRAZE_PCT = 25;   // 🔧 調校鈕：被迴避時改判擦傷的基礎機率%，可依平衡需求調整
    let _effTgtEr = Math.max(0, (target.er || 0) - ((typeof lrP10MobErReduction === 'function') ? lrP10MobErReduction(player, target) : 0) - ((target.st && target.st.shatter > 0) ? 10 : 0));
    if (!_sureHit && !((target._lrNoEvadeUntil || 0) > ((typeof state !== 'undefined' && state) ? state.ticks : 0)) && _effTgtEr > 0 && roll(1, 100) <= _effTgtEr) {
        if (Math.random() * 100 < BASE_DODGE_GRAZE_PCT) {
            _dodgeGraze = true;   // 改判擦傷，不return，繼續往下走一般攻擊流程（傷害會在getPhysicalDmg內打對折）
        } else {
            logCombat(`<span class="${getMobColor(target.lv)}">${target.n}</span> 成功迴避攻擊。`, 'evade');
            wandLightArrowProc(target);
            magicStrikeProc(target);
            weaponSpellProc(target, false);   // 🔧 附魔施放：一般武器照常判定；procOnHit 武器（長老的雷電能量）被迴避時不觸發
            equipmentSpellProc(target, false);   // 🏺 非武器裝備特效（同上，被迴避不算命中）
            if (typeof rsOnAttackAttempt === 'function') rsOnAttackAttempt(player, target, false);   // 💎 v7.0 遺物石未命中觸發
            return;
        }
    }

    let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
    let arrowData = null;
    
    // 👇 如果拿弓，執行消耗箭矢判定
    if (wpn && wpn.isBow) {
        arrowData = consumeArrow();
        if (!arrowData) return; // 如果沒箭了，中斷攻擊
        if (typeof playArrowFx === 'function') playArrowFx(player, target);   // 🏹 v3.2.8 弓箭投射物（箭矢確實射出後才播）
    }

    let _ocMain = (typeof playerAspdOverclock === 'function') ? playerAspdOverclock(false) : null;   // ⚡ v4.5 極速超頻快照（本擊主手＋追擊共用）
    let isLarge = target.s === 'L';
    let dice = wpn ? (isLarge ? wpn.dmgL : wpn.dmgS) : 2;
	if (arrowData) {
            // 弓的傷害加上箭的傷害
            dice = isLarge ? (wpn.dmgL + arrowData.dmgL) : (wpn.dmgS + arrowData.dmgS);
        }
    
    let _mainHardSkin = mobHardSkin(target);   // 🏅 穿透精通用：主目標被扣減前的硬皮值
    let _evadeCounter = !!(_sureHit && _sureCrit && hasMastery('d_evade'));
    let result;
    player._darkEvadePierce = _evadeCounter;
    try {
        result = getPhysicalDmg(dice, target, wpn, arrowData, false, false, _sureHit, _sureCrit, null, _dodgeGraze);   // 🔧 迴避精通：必中且必爆且無視硬皮；🆕 _dodgeGraze：被迴避改判擦傷
    } finally {
        player._darkEvadePierce = false;
    }
    if (_evadeCounter && result.hit) result.dmg = Math.max(1, Math.floor(result.dmg * 1.5));   // 🖤 迴避精通反殺：閃避後必中必爆再 ×1.5
    if (_assassinCrit && result.hit) result.dmg = Math.max(1, Math.floor(result.dmg * 1.45));   // 🗡️ v6.0 暗隱術：刺客 閃避後下擊必爆 ×1.45
    { let _mgr = Math.max((wpn && wpn.missGrazeRate) || 0, (player._rsCombat && player._rsCombat.missGrazeRate) || 0);
      if (!result.hit && _mgr > 0 && Math.random() * 100 < _mgr) result = getPhysicalDmg(dice, target, wpn, arrowData, false, false, false, false, player.eq.wpn, true); }   // 🏺 水精靈王的撫摸：未命中時依機率改判擦傷

    if (result.hit) {
        try { playSfx(result.crit ? 'crit' : 'attack'); } catch(e){}   // 🔊 音效：普攻命中→普攻聲、爆擊→爆擊聲
        // --- 命中滿血的被動怪物且為遠距離攻擊時，賦予 3 秒延遲 ---
        if (target.curHp === target.hp && target.beh === '被動' && result.ranged) {
            target._delayTicks = 30;
        }

        if (wpn && (wpn.eff === 'mp_drain' || wpn.mpOnHit)) {   // 🔧 mpOnHit：eff 已被其他特效(如惡魔王魔杖魔爆)佔用仍可保留命中回MP
            let en = capWpnEn((player.eq.wpn && player.eq.wpn.en) || 0);
            let mpGain = mpOnHitAmount(wpn, en);   // 💧 單一真相 mpOnHitAmount（js/03）：固定量 → 基底＋突破安定值加成
            player.mp = Math.min(player.mmp, player.mp + mpGain); updateUI();
        }
		if (wpn && wpn.eff === 'dice_death') {
            // 1% 機率即死（對非 BOSS）。tag 為 null 代表不限怪物種類
            let diceIkParams = { p: 0.01, tag: null }; 
            
            if (tryInstakill(target, diceIkParams, "骰子匕首", mapState.targetIdx)) {
                // 即死成功發動，直接中斷這次攻擊的後續動作（不再執行一般扣血）
                return;
            }
        }
        // 🏺 遺物武器即死 proc（強韌的大腿骨：20% 對「等級 maxLv 以下」的指定 tag 生物即死）
        if (wpn && wpn.procInstakill) {
            let _pk = wpn.procInstakill;
            let _thp = target.hp || 1;   // 🐍 獻祭：先取被消滅敵人最大HP（即死後 target.hp 仍為滿值）
            if ((!_pk.maxLv || target.lv <= _pk.maxLv) && (!_pk.hardOnly || (target.hardSkinMax || 0) > 0) && (!_pk.hpBelow || target.curHp <= Math.max(1, Math.floor((target.hp || 1) * _pk.hpBelow))) && tryInstakill(target, { p: _pk.p, tag: _pk.tag || null }, wpn.n, mapState.targetIdx)) {   // 🏺 v3.1.80 來自陰影的刺劍 hpBelow：僅對 HP 低於 N% 的目標觸發（tryInstakill 內建頭目免疫）；🔨 v3.6.47 粉碎鎚 hardOnly：僅對硬皮怪觸發
                if (_pk.healPct) { player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(_thp * _pk.healPct))); updateUI(); }   // 🐍 阿茲特獻祭亡靈：即死後恢復被消滅敵人 HP% (對頭目 tryInstakill 內建免疫)
                if (_pk.hasteSec) {   // 🔨 v3.6.47 重裝戰士的粉碎鎚：觸發即死後攻速 +20% 持續 hasteSec 秒（js/02 消費 _crushFuryUntil·js/03 到期重算·經典亦生效比照即死本體）
                    player._crushFuryUntil = state.ticks + _pk.hasteSec * 10; calcStats();
                    logCombat(`<span class="text-orange-300 font-bold">【${wpn.n}】</span>粉碎的快感讓你揮舞得更快了！（攻擊速度 +20%，${_pk.hasteSec} 秒）`, 'player-special');
                }
                return;
            }
        }
        // 🏺 遺物 隱蔽的死亡草葉：一般攻擊命中「滿血」非BOSS怪，instakillFull 機率即死（斗篷授予·此處 target.curHp 為命中前值）
        if (player.d.instakillFull && target.curHp === target.hp && tryInstakill(target, { p: player.d.instakillFull, tag: null }, '隱蔽的死亡草葉', mapState.targetIdx)) return;
        if (wpn && wpn.stoneInstakill && target.st && target.st.stone > 0 && tryInstakill(target, { p: 1, tag: null }, '蛇妖的無慈悲尾刺', mapState.targetIdx)) return;   // 🏺 蛇妖的無慈悲尾刺：命中石化敵人必定即死（tryInstakill 內建頭目免疫）
        // 🏺 v3.7.20 斬首的巨大鐮刀（crushInstakill）：重擊時對「等級低於自己且非頭目」的目標必定即死（每 cdSec 秒最多 1 次·觸發後回復 healHp）
        if (wpn && wpn.crushInstakill && result.heavy && (target.lv || 0) < (player.lv || 1) && !target.boss && !target.trollPlayer && (player._scytheIkAt || 0) <= state.ticks) {
            let _ci = wpn.crushInstakill;
            if (tryInstakill(target, { p: 1, tag: null }, wpn.n, mapState.targetIdx)) {
                player._scytheIkAt = state.ticks + (_ci.cdSec || 3) * 10;
                if (_ci.healHp) { player.hp = Math.min(player.mhp, player.hp + _ci.healHp); logCombat(`<span class="text-emerald-300 font-bold">【${wpn.n}】</span>收割的生命回流，恢復 ${_ci.healHp} 點 HP。`, 'heal'); updateUI(); }
                return;
            }
        }
        // === 騎士被動：看破 / 殺戮 / 屠殺（僅對近距離普攻生效，兩者獨立判定，可同時觸發）===
        let killPrefix = '';
        if (player.cls === 'knight' && !result.ranged && !player.classicMode) {   // 🎮 經典模式：騎士無看破/殺戮被動
            let _kShield1h = !!(player.eq && player.eq.shield && wpn && !wpn.w2h);
            // 看破：Lv1 起 5%，每10等+1%，上限 15%（持單手武器+盾牌額外 +15% → 最高 30%）→ 無視硬皮 ×2
            let insightRate = Math.min(15, 5 + Math.floor(player.lv / 10)) + (_kShield1h ? 15 : 0);
            // 殺戮：Lv20 起 1%，每20等+1%，上限 5%（持單手武器+盾牌額外 +5% → 最高 10%）→ 無視硬皮 ×3
            let slayRate = (player.lv >= 20 ? Math.min(5, 1 + Math.floor((player.lv - 20) / 20)) : 0) + (_kShield1h ? 5 : 0);
            let insight = Math.random() * 100 < insightRate;
            let slay = slayRate > 0 && (Math.random() * 100 < slayRate);
            if (insight || slay) {
                if (_mainHardSkin > 0) result.dmg += consumeHardSkinRefund(result, _mainHardSkin, 0.65);   // 發動看破／殺戮時只補回尚未穿透的殘餘硬皮（防雙重獲利）
            }
            if (insight && slay) {            // 兩者同時 → 屠殺 ×6
                result.dmg *= 6;
                killPrefix = '<span class="font-bold" style="color:#f0abfc;text-shadow:0 0 6px #d946ef,0 0 12px #a855f7;">【屠殺】你的意識已被戰鬥本能支配！</span> ';
            } else if (insight) {             // 看破 ×2
                result.dmg *= 2;
                killPrefix = '<span class="text-cyan-300 font-bold">【看破】你看穿敵人的破綻！</span> ';
            } else if (slay) {                // 殺戮 ×3
                result.dmg *= 3;
                killPrefix = '<span class="text-orange-400 font-bold">【殺戮】你戰鬥到渾然忘我！</span> ';
            }
        }
        // 🏅 劍術精通（妖精）：近距離攻擊 15+等級/10%（滿等 25%）機率發動看破 ×2 並穿透硬皮
        if (player.cls === 'elf' && hasMastery('e_sword') && !result.ranged) {
            let _ir = Math.min(25, 15 + Math.floor(player.lv / 10));
            if (Math.random() * 100 < _ir) {
                if (_mainHardSkin > 0) result.dmg += consumeHardSkinRefund(result, _mainHardSkin, 0.65);
                result.dmg *= 2;
                killPrefix = '<span class="text-cyan-300 font-bold">【看破】你看穿敵人的破綻！</span> ';
            }
        }
        // 🔧 黑暗妖精：燃燒鬥志（30% 傷害×1.5）、雙重破壞（持雙刀/鋼爪時，45級起10%機率傷害×2，每5級+1%，可與燃燒鬥志疊加）
        if (player.buffs && player.buffs.sk_dark_burn > 0 && Math.random() < 0.30) result.dmg = Math.floor(result.dmg * 1.5);
        if (player.buffs && player.buffs.sk_elf_attrfire > 0 && Math.random() < (hasMastery('e_sword') ? 0.50 : 0.40)) result.dmg = Math.floor(result.dmg * 1.6);   // 🔥 妖精屬性之火（火妖補強）：40%（劍術精通50%）機率傷害×1.6
        if (typeof lrTryElfElementStrikeMult === 'function') result.dmg = lrTryElfElementStrikeMult(player, result.dmg, result.ranged);   // 🏹 v6.3 颶風（遠距）／裂地一擊（近距）20% 觸發 ×1.5
        if (typeof lrOnPhase10PlayerNormalHit === 'function') result.dmg += lrOnPhase10PlayerNormalHit(player, target, result, result.ranged);   // 🏹⚔️ v7.1 弓魂風湧／劍魂星爆追擊
        if (player.buffs && player.buffs.sk_dark_double > 0) {
            let _dt = getWeaponTags(player.eq.wpn ? player.eq.wpn.id : '');
            if (_dt.includes('雙刀') || _dt.includes('鋼爪')) {
                let _hasDblDest = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dark_double_destiny');
                let _dch = 10 + (player.lv >= 45 ? Math.floor((player.lv - 45) / 5) : 0) + (_hasDblDest ? 12 : 0);   // 45級起10%，每5級+1%（雙重破壞：命運 +12%、×2.3）
                if (Math.random() * 100 < _dch) result.dmg = Math.floor(result.dmg * (_hasDblDest ? 2.3 : 2));
            }
        }
        // 🗡️ v5.6 天堂R 黑妖【暗殺者】：近戰普攻 20% 觸發雙擊猛斬（×1.5 並穿透 20% 硬皮）
        if (!result.ranged && typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dark_assassin') && Math.random() < 0.20) {
            if (_mainHardSkin > 0) result.dmg += consumeHardSkinRefund(result, _mainHardSkin, 0.20);
            result.dmg = Math.max(1, Math.floor(result.dmg * 1.5));
        }
        if (player.buffs.sk_dragon_flameslash > 0 && !result.ranged) { result.dmg += 7; player.buffs.sk_dragon_flameslash = 0; player._flameSlashFire = true; }   // 🐉 燃燒擊砍：下一次近戰一般攻擊額外傷害+7並轉火屬性（一次性消耗）
        // 🐉 龍騎士弱點曝光（全職業平衡）：一般近戰攻擊同步享受弱點曝光最終增傷（鎖刃 +12%/層、弱點 +8%/層、基礎 +4%/層）
        if (player.cls === 'dragon' && !result.ranged && target.weakExpose > 0) result.dmg = Math.max(1, Math.floor(result.dmg * weakExposeDmgMult(target)));
        if (player.skills.includes('sk_warrior_berserk') && !result.ranged && Math.random() < 0.05) result.dmg *= 2;   // ⚔️ 狂暴：一般攻擊5%機率傷害x2
        if (player.buffs.sk_royal_bravewill > 0 && Math.random() < (player.mastery === 'k_royal_sword' ? 0.55 : 0.35)) {
            if (_mainHardSkin > 0) result.dmg += consumeHardSkinRefund(result, _mainHardSkin, 0.6);
            result.dmg = Math.max(1, Math.floor(result.dmg * 1.8));
        }   // 👑 勇猛意志（平衡補強）：35%(🏅劍術精通55%)機率傷害×1.8 並穿透 60% 硬皮
        if (wpn && wpn.hardSkinMult && _mainHardSkin > 0) {
            let _baseH = (typeof getMobHardSkinBase === 'function') ? getMobHardSkinBase(target) : _mainHardSkin;
            let _hsMul = (wpn.hardSkinMult >= 1.4) ? (_baseH >= 55 ? 1.25 : 1.15) : wpn.hardSkinMult;
            result.dmg = Math.max(1, Math.floor(result.dmg * _hsMul));
        }   // 🦀 巨大鱷魚的狩獵牙（硬皮 2.0）：baseH≥55 傷害 ×1.25、1~54 傷害 ×1.15
        if (wpn && wpn.softMult && ((typeof getMobHardSkinBase === 'function') ? getMobHardSkinBase(target) : _mainHardSkin) <= 0) result.dmg = Math.max(1, Math.floor(result.dmg * wpn.softMult));   // 🏺 不死將軍的珍愛巨劍：對「沒有硬皮」的敵人傷害 ×1.3
        if (wpn && wpn.fullHpMult && target.curHp === target.hp) result.dmg = Math.max(1, Math.floor(result.dmg * wpn.fullHpMult));   // 🏺 遺忘者的狙擊弓：一般攻擊對滿血敵人傷害 ×3（傷害尚未扣、target.curHp 仍為滿血）
        if (wpn && wpn.silencedBonusDmg && target.st && target.st.magicseal > 0) result.dmg += wpn.silencedBonusDmg;   // 🏺 沉默的毒液：對「沉默(magicseal)」狀態敵人額外固定傷害 +20
        if (wpn && wpn.poisonedBonusDmg && target.st && target.st.poison > 0) result.dmg += wpn.poisonedBonusDmg;   // 🐍 艾庫卡伊拉的毒牙：對中毒狀態敵人額外固定傷害 +15
        if (wpn && wpn.slowedBonusDmg && target.st && target.st.slow > 0) result.dmg += wpn.slowedBonusDmg;   // 🐍 艾庫艾托的鞭笞藤：對緩速狀態敵人額外固定傷害 +10
        if (wpn && wpn.selfBreakProc && Math.random() < 0.03) { result.dmg = Math.max(1, Math.floor(result.dmg * 1.5)); if (player.statuses) player.statuses.broken = (wpn.selfBreakProc.dur || 5) * 10; }   // 🐍 特產易碎泥偶：一般攻擊 3% 機率傷害×1.5，並使自身陷入壞物術（下方 getPhysicalDmg 期間傷害 -20%）
        if (wpn && wpn.raceBonus && target.race === wpn.raceBonus.race) result.dmg = Math.max(1, Math.floor(result.dmg * (wpn.raceBonus.mult || 1)));   // 🕷️ 刺針：一般攻擊對特定種族（蜘蛛）造成傷害 ×N
        if (wpn && wpn.raceFlat && target.race === wpn.raceFlat.race) result.dmg = result.dmg + (wpn.raceFlat.add || 0);   // 🏺 遺物 上古蜘蛛之爪：一般攻擊對特定種族（動物）造成額外固定傷害 +N
        if (wpn && wpn.eleBonusDmg && target.e === wpn.eleBonusDmg.ele) result.dmg += (wpn.eleBonusDmg.add || 0);   // 🏺 兇殘惡鬼的毒牙：對特定屬性敵人額外固定傷害 +N（如對風屬性+10）
        if (wpn && wpn.immParalyzeBonusDmg && (target.boss || target.immParalyze || target.immStun)) result.dmg += wpn.immParalyzeBonusDmg;   // 🏺 屍毒之針：對免疫麻痺（頭目/免疫）目標額外固定傷害 +N
        if (wpn && wpn.slowScaleDmg) result.dmg += Math.max(0, Math.floor((((player.d && player.d.aspd) || 0) - 0.10) / 0.05));   // 🏺 v3.6.44 大地碎裂劍：攻速極限 0.10 秒為基準·攻擊間隔每慢 0.05 秒近傷 +1
        if (_ocMain && _ocMain.dmgMult > 1) result.dmg = Math.max(1, Math.floor(result.dmg * _ocMain.dmgMult));   // ⚡ v4.65.8 極速超頻（方案 A）：溢出攻速轉普攻最終傷害倍率（上限 +70%）
        if (player._polyDragonDmgPct > 0 && (typeof isDragonMob === 'function' ? isDragonMob(target) : (target.race || '') === '龍')) result.dmg = Math.max(1, Math.floor(result.dmg * (1 + player._polyDragonDmgPct / 100)));   // 🐉 v7.9.15 【傳說】屠龍者變身：對龍族最終傷害加成
        var _dmgBeforeMainMult = result.dmg;   // 🏺 v3.6.44 艾爾摩尖頭槍：穿透波及傷害以「主目標加成前」為基準
        { let _rsPMain = (typeof rsGetPierceConfig === 'function') ? rsGetPierceConfig(player) : null; let _pmm = Math.max((wpn && wpn.pierceMainMult) || 1, (_rsPMain && _rsPMain.mainMult) || 1); if (_pmm > 1) result.dmg = Math.max(1, Math.floor(result.dmg * _pmm)); }   // 🏺 v3.6.44+v4.65 艾爾摩尖頭槍／遺物石：一般攻擊主目標傷害 ×N
        let _wasFullHp = (target.curHp === target.hp);   // ⚡ v6.0 暗影之足：追擊者 滿血首擊判定
        let _mEle = (typeof getWpnEle === 'function') ? getWpnEle(player.eq.wpn, wpn) : 'none';
        if (typeof egProcessMobIncomingDmg === 'function') result.dmg = egProcessMobIncomingDmg(target, result.dmg, player, !result.ranged, _mEle, false, { isMagic: false });
        else if (typeof bossApplyResilienceCap === 'function') result.dmg = bossApplyResilienceCap(target, result.dmg);
        target.curHp -= result.dmg;
        if (result.dmg > 0 && typeof onCommandOwnerHit === 'function') onCommandOwnerHit(target, 'phys');   // ⚡ 召喚專精：主人普攻命中累積號令值（每秒上限 20）
        if (((wpn && wpn.bonespike) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'bonespike'))) && (target._bonespike || 0) > 0 && target.curHp > 0) { let _bs = target._bonespike * 20; target._bonespike = 0; target.curHp -= _bs; target._spellHurt = true; mobWake(target); logCombat(`<span class="font-bold" style="color:#e5e7eb;text-shadow:0 0 6px #6b7280;">【骨刺爆裂】</span>引爆目標身上的骨刺，額外造成 ${_bs} 點固定傷害。`, 'player-special'); }   // 🏺 骸骨意志之弓／遺物石：一般攻擊引爆所有骨刺（每層 20 固定傷害）
        reflectWallOnDamage(target, result.dmg, result.ranged ? 'ranged' : 'melee', null);   // 🌑 血壁空間（吉爾塔斯）：反彈同等傷害給攻擊方
        if (player.dead) { player._flameSlashFire = false; return; }   // ⚡ v3.5.89 早退前先消耗一次性旗標：燃燒擊砍在扣血前就設起，若直接 return 會殘留到復活後的下一擊（憑空再噴一次火屬性）
        if (target.curHp > 0 && player._setIron5 && typeof ironGuardTaunt === 'function' && ironGuardTaunt(target, player)) logCombat(`<span class="font-bold" style="color:#93c5fd;text-shadow:0 0 6px #3b82f6;">【鐵衛 5/5】</span>嘲諷 <span class="${getMobColor(target.lv)}">${target.n}</span>！（3 秒）`, 'player-special');
                                   // ⚠️ 反彈可能當場打死玩家（killPlayer）：不早退的話會繼續跑吸血/回血與整段揮擊收尾，
                                   //    造成 dead===true 但 hp>0 的矛盾狀態，且死後照樣結算擊殺經驗/金幣/掉落（經典模式已扣 5% 又補領）。
                                   //    比照本檔連擊段「攻擊者被反殺即中止」的既有慣例。
        if (target.curHp > 0 && wpn && wpn.hitEchoMagic && Math.random() * 100 < (wpn.hitEchoMagic.rate || 0)) { let _he = wpn.hitEchoMagic; target.curHp -= result.dmg; if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, result.dmg, 'magic'); target.justHit = _he.ele || 'magic'; target._spellHurt = true; mobWake(target); logCombat(`<span class="font-bold" style="color:#fb923c;text-shadow:0 0 6px #dc2626;">【爆破】</span>烈焰爆開，額外造成 ${result.dmg} 點火屬性魔法傷害。`, 'player-special'); }   // 🏺 火精靈王的爆焰：命中 10% 追加等同本擊的火魔傷；🌅 巨大骷髏視為魔法
        if (target.curHp > 0) consumeStrawCurse(target);   // 🐍 詛咒稻草人：受到攻擊時額外扣 80 水魔傷（每次消耗 1 層·最多 3 層）
        if (result.dmg > 0) { try { playMobHurt(target); } catch(e){} }   // 🔊 音效：怪物受傷（依怪名對應；全域節流）
        if (player._setDragonblood2 && result.dmg > 0) player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(result.dmg * (player.hp < player.mhp * 0.5 ? 0.06 : 0.02))));   // 🐉 龍血2/5：造成物理傷害吸血2%（自身HP<50%→6%）
        let _vampPctMain = (wpn && wpn.vampPct || 0) + ((player.eq.wpn && player.eq.wpn.reforgeVampPct) || 0) + ((!result.ranged && hasMastery('k_dragonblood')) ? 0.03 : 0) + (typeof lrMeleeVampPct === 'function' ? lrMeleeVampPct(player, wpn, !!result.ranged) : 0) + (typeof rsGetVampPct === 'function' ? rsGetVampPct(player) : 0) + (player._polyVampPct || 0);   // 💰 奇岩重鑄「嗜血獠牙」＋🐉 龍血精通常駐 3% 吸血＋🪓 血腥之斧 4% 吸血＋💎 遺物石吸血＋🌑 闇龍變身吸血
        if (_vampPctMain > 0 && result.dmg > 0) {
            let _vHeal = Math.floor(result.dmg * _vampPctMain);
            let _vOver = Math.max(0, player.hp + _vHeal - player.mhp);
            player.hp = Math.min(player.mhp, player.hp + _vHeal);
            if (_vOver > 0 && typeof rsAddOverhealShield === 'function') rsAddOverhealShield(player, _vOver);
        }   // 🐉 嗜血者鎖鏈劍：吸取一般攻擊傷害的 % 為 HP（溢出轉血盾壁壘／溢補護盾）
        if (wpn && wpn.procHealFlat && result.dmg > 0 && Math.random() * 100 < wpn.procHealFlat.rate) { player.hp = Math.min(player.mhp, player.hp + wpn.procHealFlat.hp); logCombat(`<span class="text-emerald-300 font-bold">【${wpn.n}】</span>恢復了 ${wpn.procHealFlat.hp} 點 HP。`, 'heal'); }   // 🏺 v3.1.80 處刑人的護身斧：一般攻擊命中 3% 機率恢復 10 HP
        if (wpn && wpn.procBurn && target.curHp > 0 && (wpn.procBurn.magicHit ? abnormalMagicHit(target) : (!wpn.procBurn.rate || Math.random() * 100 < wpn.procBurn.rate))) target._burnDot = { left: (wpn.procBurn.dur || 6) * 10, dmg: wpn.procBurn.dmg || 10, tick: (wpn.procBurn.tick || 1) * 10 };   // 🏺 熔岩灼燒的雙拳：命中附加灼燒 DoT（每秒 dmg 火傷、持續 dur 秒·刷新）；🔥 v3.7.52 magicHit:true（烈焰死騎劍）＝改走魔法命中公式判定
        if (wpn && wpn.procPoisonPct && target.curHp > 0 && result.dmg > 0) { if (!target.st) target.st = newMobStatus(); let _ppd = Math.max(1, Math.floor(result.dmg * (wpn.procPoisonPct.pct || 50) / 100)); target.st.poison = (wpn.procPoisonPct.dur || 6) * 10; target.st.poisonTick = 10; target.st.poisonStacks = 1; target.st.poisonUnit = _ppd; target.st.poisonDmg = _ppd; target.st.poisonSrc = 'player'; }   // 🌅 遺物 毒鵺的黑尾：命中附加「每秒該次傷害 pct%」中毒（最多 1 層·dur 秒·刷新覆蓋）
        if (wpn && wpn.windbladeProc && target.curHp > 0 && Math.random() * 100 < wpn.windbladeProc) { target.bleeds = target.bleeds || []; target._bleedCap = Math.max(target._bleedCap || 0, 5); while (target.bleeds.length >= target._bleedCap) target.bleeds.shift(); target.bleeds.push({ dmg: 10, ticksLeft: 60 }); target._bleedSrc = 'player'; logCombat(`<span class="font-bold text-emerald-300">【風刃】</span>疾風割裂目標，陷入出血（每秒 10 點·6 秒）。`, 'player-special'); }   // 🏺 v3.6.44 疾風拳刃：3% 觸發風刃出血
        if (wpn && wpn.hardskinFireProc && target.curHp > 0 && _mainHardSkin > 0 && !(typeof isSiegeMob === 'function' && isSiegeMob(target))) { let _hfRaw = Math.max(1, target.curHp * 0.01) * elementCounterMult('fire', target.e); let _hf = (typeof resolveProcDmg === 'function') ? resolveProcDmg(target, _hfRaw, player, 'fire') : Math.max(1, Math.floor(_hfRaw)); if (_hf > 0) { target.curHp -= _hf; if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, _hf, 'magic'); target.justHit = 'fire'; target._spellHurt = true; logCombat(`<span class="font-bold" style="color:#fb923c;text-shadow:0 0 6px #dc2626;">【業火】</span>業火灼穿硬皮，額外造成 ${_hf} 點火屬性魔法傷害。`, 'player-special'); if (target.curHp <= 0) { let _hfIdx = mapState.mobs.findIndex(x => x && x.uid === target.uid); if (_hfIdx !== -1) killMob(_hfIdx); } } }   // 🏺 v3.6.44 業火鍛造鎚：命中有硬皮的敵人→額外目標剩餘 HP 1% 火魔傷（豁免建築並過韌性軟上限）
        if (wpn && wpn.hpOnHit && result.dmg > 0) player.hp = Math.min(player.mhp, player.hp + wpn.hpOnHit);   // 🏺 v3.6.44 嗜血騎士的雙刀：一般攻擊命中恢復 HP
        // 🔧 黑暗妖精：附加劇毒（命中 50%／劇毒精通 100% 使目標中毒：每秒該次攻擊 60%／劇毒精通 200% 傷害，持續 5 秒，最多 1 層，取較高傷害並刷新持續時間）
        if (player.buffs && player.buffs.sk_dark_poison > 0 && target.curHp > 0 && Math.random() < (hasMastery('d_poison') ? 1 : 0.5)) {
            if (!target.st) target.st = newMobStatus();
            let _pPct = hasMastery('d_poison') ? 2.0 : 0.6;   // 🔧 劇毒精通：每秒 200%；否則 60%
            let _pUnit = Math.max(1, Math.floor(result.dmg * _pPct * Math.max((wpn && wpn.poisonMult) || 1, typeof rsGetMultNum === 'function' ? rsGetMultNum(player, 'poisonMult', 1) : 1)));   // 🏺 暗黑蠍的雙鉗：poisonMult 放大觸發的附加劇毒傷害（×1.2）
            // 🔧 新規則：未中毒、或新傷害「高於」現有時才上毒（取代傷害並刷新5秒）；新傷害未更高則完全不更新，須等舊毒5秒跑完、敵人脫離中毒後才能再上毒
            if ((target.st.poison || 0) <= 0 || _pUnit > (target.st.poisonUnit || 0)) {
                target.st.poison = 50; target.st.poisonTick = 10;   // 持續 5 秒、每秒一次
                target.st.poisonStacks = 1;                          // 中毒最多 1 層
                target.st.poisonUnit = _pUnit;
                target.st.poisonDmg = _pUnit;
            }
        }
        target.justHit = getWpnEle(player.eq.wpn, wpn);
        if (player._flameSlashFire) { target.justHit = 'fire'; player._flameSlashFire = false; logCombat('<span class="font-bold" style="color:#fb923c;text-shadow:0 0 6px #ea580c;">【燃燒擊砍】</span>烈焰隨刃迸發！', 'player'); }   // 🐉 燃燒擊砍：本擊轉火屬性
        if (player._setWhiteBird5 && target.curHp > 0) { if (!target.st) target.st = newMobStatus(); target.st.fragile = 30; }   // 🔮 白鳥 5/5：脆弱 3 秒（重複觸發刷新）
        if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, result.dmg);
        if (typeof rsOnNormalAttackHitSixDragons === 'function') rsOnNormalAttackHitSixDragons(player, target);
        // ⚔️ 劍聖 5/5：近戰一般攻擊命中 18% 追擊 1.25×【劍聖餘波斬】（無視 30% 硬皮）
        if (!result.ranged && player._setSwordSaint5 && !player.classicMode && !player.dead && target.curHp > 0 && Math.random() < 0.18) {
            let _wd = wpn ? (target.s === 'L' ? wpn.dmgL : wpn.dmgS) : 2;
            let _svIgn = player._lrTempIgnoreHard || 0;
            let _wres;
            player._lrTempIgnoreHard = _svIgn + 30;
            try { _wres = getPhysicalDmg(_wd, target, wpn, null, false, true, false, false); }
            finally { player._lrTempIgnoreHard = _svIgn; }
            if (_wres && _wres.dmg > 0) {
                let _wDmg = Math.max(1, Math.floor(_wres.dmg * 1.25));
                target.curHp -= _wDmg;
                if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, _wDmg, 'melee');
                if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, _wDmg);
                mobWake(target);
                if (target.curHp > 0) wearHardSkin(target, player.eq.wpn ? player.eq.wpn.id : null, _wres.heavy, false, true, player.classicMode);
                if (player._setDragonblood2 && _wDmg > 0) player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(_wDmg * (player.hp < player.mhp * 0.5 ? 0.06 : 0.02))));
                logCombat(`<span class="font-bold" style="color:#fbbf24;text-shadow:0 0 6px #d97706;">【劍聖餘波斬】</span>劍氣貫穿防禦，追加造成 ${_wDmg} 點傷害！`, 'player-special');
            }
        }
        if (wpn && wpn.onHitEleVuln === 'fire' && target.curHp > 0) target._fireVulnUntil = state.ticks + 30;   // 🏺 遺物 灼熱蜥蜴長舌：命中使目標獲得火屬性弱點 3 秒（受火屬性攻擊 +30%·getPhysicalDmg 讀取）
        if (wpn && wpn.onHitWet && target.curHp > 0) target._wetUntil = state.ticks + 100;   // 🏺 遺物 海洋水晶球：命中使目標潮濕 10 秒（受下一次風屬性傷害 ×2 並解除·consumeWetMult 讀取）
        if (wpn && wpn.hasteStrike && player.buffs && player.buffs.haste > 0) { player.buffs.haste = 0; if (typeof calcStats === 'function') calcStats(); }   // 🏺 遺物 殺人蜂的尾刺：一般攻擊命中時失去加速狀態
        if (wpn && wpn.strawCurse && target.curHp > 0 && Math.random() * 100 < wpn.strawCurse.rate) { if (!target.st) target.st = newMobStatus(); target.st.strawCurse = Math.max(target.st.strawCurse || 0, wpn.strawCurse.stacks || 3); }   // 🐍 庫庫爾坎之矛/鐵手甲/蛇神獠牙：命中 rate% 種下詛咒稻草人（3 層）

		// 穿透（貝卡合金）：場上有兩名以上敵人時，普攻額外攻擊「主目標以外隨機一名敵人」，
		// 每個波及目標各自獨立判定是否命中，命中則造成與主目標相同的傷害與屬性；僅一名敵人時與一般近戰相同（不額外攻擊）。
        let _rsP = (typeof rsGetPierceConfig === 'function') ? rsGetPierceConfig(player) : null;
        if (((wpn && (wpn.eff === 'pierce' || wpn.alsoPierce)) || _rsP) && (!player.classicMode || (wpn && wpn.classicOk) || (_rsP && _rsP.classicOk))) {   // 🎮 經典模式：停用穿透（⚔️ v3.2.38 classicOk 特例：黑虎的雙尾鞭經典亦觸發）；🌑 v3.3.33 alsoPierce
            let _pc = (wpn && wpn.pierceChance !== undefined) ? wpn.pierceChance : (_rsP ? _rsP.chance : 100);   // 穿透發動機率(%)
            let otherIdx = [];
            mapState.mobs.forEach((m, i) => { if (m && m.curHp > 0 && !m._dead && m !== target) otherIdx.push(i); });
            if (otherIdx.length > 0 && roll(1, 100) <= _pc) {
                // 🏅 穿透精通：穿透變成全體攻擊（命中主目標以外的「所有」敵人）；否則隨機一名
                let _pTargets = hasMastery('k_pierce') ? otherIdx : [otherIdx[Math.floor(Math.random() * otherIdx.length)]];
                // 🏅 穿透精通：發動穿透時該次傷害 100% 無視硬皮值（把主目標被硬皮扣減的量加回）
                let _pierceDmg = result.dmg;
                if (wpn && wpn.pierceSubMult) _pierceDmg = Math.max(1, Math.floor(_dmgBeforeMainMult * wpn.pierceSubMult));   // 🏺 v3.6.44 艾爾摩尖頭槍：波及目標傷害 −10%
                else if (_rsP && _rsP.subMult < 1) _pierceDmg = Math.max(1, Math.floor(_dmgBeforeMainMult * _rsP.subMult));
                if (hasMastery('k_pierce') && _mainHardSkin > 0) _pierceDmg += consumeHardSkinRefund(result, _mainHardSkin, 1.0, true);
                if (wpn.bossLegendPower && wpn.bossLegendPower.key === 'bull_charge' && _pTargets.length > 0) _pierceDmg = Math.max(1, Math.floor(_pierceDmg * (1 + 0.25 * _pTargets.length)));   // ✦ 蠻牛衝陣：每波及 1 名敵人使穿透傷害 +25%
                _pTargets.forEach(exIdx => {
                    let exT = mapState.mobs[exIdx];
                    if (!exT || exT.curHp <= 0 || exT._dead) return;
                    // 🔧 穿透：每個波及目標各自獨立判定是否命中（依該怪 AC/等級），未命中則不造成傷害
                    //   🔎 v3.5.87 探測模式（末參 probe=true）：只借命中骰·不污染 runtime 視覺狀態／不白耗潮濕（實際傷害用主目標的 _pierceDmg）
                    let _exDice = wpn ? (exT.s === 'L' ? wpn.dmgL : wpn.dmgS) : 2;
                    if (arrowData) _exDice = (exT.s === 'L') ? (wpn.dmgL + arrowData.dmgL) : (wpn.dmgS + arrowData.dmgS);
                    if (!getPhysicalDmg(_exDice, exT, wpn, arrowData, false, false, false, false, null, false, true).hit) {
                        if (typeof vfxMiss === 'function') vfxMiss(exT);
                        logCombat(`【穿透】對 <span class="${getMobColor(exT.lv)}">${exT.n}</span> 的攻擊未命中。`, 'miss');
                        return;
                    }
                    exT.curHp -= _pierceDmg;
                    if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, exT, _pierceDmg);
                    exT.justHit = getWpnEle(player.eq.wpn, wpn);
                    mobWake(exT);
                    logCombat(`【穿透】順勢命中 <span class="${getMobColor(exT.lv)}">${exT.n}</span>，造成 ${_pierceDmg} 點傷害。`, 'player');
                    if (exT.curHp <= 0) killMob(exIdx);
                });
            }
        }
		
        let tag = 'player';
        let ext = '';
        if(result.heavy && result.crit) { tag = 'player-crit'; ext = ' (會心一擊!)'; }
        else if(result.crit) { tag = 'player-crit'; ext = ' (爆擊!)'; }
        else if(result.heavy) { tag = 'player-heavy'; ext = result.crush ? ' (粉碎!)' : ' (重擊!)'; }
        else if(result.graze) { tag = 'player-graze'; ext = ' (擦傷!)'; }
        if(result.dualx2) ext += ' (雙刃×2!)';   // ⚔️ 雙刀內建特性：5% 傷害×2（可與爆擊/重擊並發）
        if(_ocMain && _ocMain.dmgMult > 1) ext += ` [⚡超頻×${_ocMain.dmgMult.toFixed(2)}]`;   // ⚡ v4.5 極速超頻第二段標記

        // 切割：雙手劍重擊時觸發，自身攻速+20%持續2秒（與其他加速相乘疊加）
        let _cleaveProc = false;
        if(result.heavy && wpn && wpn.eff === 'cleave' && !player.classicMode) {   // 🎮 經典模式：停用切割
            let _wasCleave = player.statuses.cleave > 0;
            player.statuses.cleave = hasMastery('k_cleave') ? 40 : 20;   // 2秒（🏅 切割精通：4秒）
            if(!_wasCleave) { calcStats(); _cleaveProc = true; }
        }

        // 簡化戰鬥資訊，不顯示遠/近距離[cite: 8]
        logCombat(`${killPrefix}命中 <span class="${getMobColor(target.lv)}">${target.n}</span>，造成 ${result.dmg} 點傷害。${ext}`, tag);
        if(_cleaveProc) logCombat('<span class="text-teal-300 font-bold">流暢的手感，讓你更快砍出下一刀</span>', 'player');
        
        // 匕首/矛出血（力量/60 機率）＋🔧 出血精通：雙刀也比照匕首觸發（力量/60）；匕首/矛/雙刀皆可疊 10 層、每秒總傷害 ×(1+0.1×層)
        let _bleedWpnId = player.eq.wpn ? player.eq.wpn.id : '';
        let _canBleed = weaponHasBleed(_bleedWpnId) || (hasMastery('d_bleed') && getWeaponTags(_bleedWpnId).includes('雙刀'));
        let _bleedChance = _canBleed ? ((player.d.str || 0) / 60) : 0;
        if (player.eq.wpn && target.curHp > 0 && !player.classicMode && Math.random() < _bleedChance) {   // 🎮 經典模式：停用出血
            applyBleed(target, result.dmg, hasMastery('d_bleed') ? 10 : 5, hasMastery('d_bleed'), 'player', hasMastery('d_bleed') ? 0.30 : 0.20);   // 🔧 黑妖出血精通：上限 10 層 + 每層 30% + 每層 +10% 總傷（不影響戰士投斧）
        }
        if (player.buffs.sk_warrior_throwaxe > 0 && !result.ranged && target.curHp > 0) {
            let _hasAxeHunt = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_warrior_throwaxe_hunter');
            applyBleed(target, result.dmg, _hasAxeHunt ? 8 : 5, hasMastery('k_dualaxe'), 'player', _hasAxeHunt ? 0.25 : 0.20);
            if (_hasAxeHunt) target._lrHunterMarkUntil = state.ticks + 60;   // 🪓 v5.7 戰斧投擲：獵人 6 秒獵物標記（受物傷 +12%）
            try { _vfxProjectile(_vfxSlotRect(target.uid), 'axe'); } catch(e){}
        }   // ✨ VFX：每次觸發射出旋轉金屬斧   // ⚔️ v3.1.74 戰斧投擲：持續(64秒)期間內每次近戰一般攻擊都附加出血，不消耗 buff；🏅 雙斧精通：每層+10%；🪓 獵人進化上限 8 層+獵物標記
        // ⚔️ 劍士近戰特效：無限：血魂吸血 ＋ 幻影追擊 ＋ 焰刃被動／烈焰精通追傷
        if (!result.ranged && result.dmg > 0) {
            let _fLeechPct = (player.skills.includes('sk_fencer_inf_blood') ? 0.03 : 0) + (hasMastery('f_phantom') ? 0.02 : 0);
            if (_fLeechPct > 0 && !player.dead && player.hp > 0) {
                let _flh = Math.max(1, Math.floor(result.dmg * _fLeechPct));
                player.hp = Math.min(player.mhp, player.hp + _flh);
            }
            if (player.buffs.sk_fencer_phantom > 0 && target.curHp > 0) {
                let _phRate = hasMastery('f_phantom') ? 0.42 : 0.22;
                let _phMult = hasMastery('f_phantom') ? 0.90 : 0.65;
                if (Math.random() < _phRate) {
                    let _phDrBonus = hasMastery('f_phantom') ? Math.floor((target.dr || 0) * 0.35 + consumeHardSkinRefund(result, mobHardSkin(target), 0.50, true)) : 0;
                    let _phDmg = Math.max(1, Math.floor(result.dmg * _phMult) + _phDrBonus);
                    target.curHp -= _phDmg; target.justHit = 'magic'; mobWake(target);
                    if (typeof playSpellFx === 'function') { try { playSpellFx('幻影', target); } catch(e){} }
                    if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, _phDmg);
                    if (_fLeechPct > 0 && !player.dead && player.hp > 0) player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(_phDmg * _fLeechPct)));
                    logCombat(`<span class="font-bold" style="color:#f43f5e;text-shadow:0 0 6px #be123c;">【幻影${hasMastery('f_phantom') ? '：撕裂' : ''}】</span>殘影追斬 <span class="${getMobColor(target.lv)}">${target.n}</span>，追加 ${_phDmg} 點傷害！`, 'player-special');
                }
            }
            if (player.skills.includes('sk_fencer_flame') && target.curHp > 0 && Math.random() < 0.22) {
                let _mrF0 = 1 - Math.min(0.45, (target.mr || 0) * 0.004);
                let _fl0 = (6 + (player.lv || 1) * 0.20) * (hasMastery('f_flame') ? 1.35 : 1.0);
                let _fd0 = Math.max(1, Math.floor(_fl0 * _mrF0 * elementCounterMult('fire', target.e) * fragileMult(target)));
                target.curHp -= _fd0; target.justHit = 'fire'; mobWake(target);
                if (typeof playSpellFx === 'function') { try { playSpellFx('焰刃', target); } catch(e){} }
                if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, _fd0);
                logCombat(`<span class="font-bold text-orange-400">【焰刃】</span>熾焰劍鋒斬過 <span class="${getMobColor(target.lv)}">${target.n}</span>，追加 ${_fd0} 點火屬性傷害！`, 'player-special');
            }
            if (target.curHp > 0 && typeof lrOnPlayerMeleeHit === 'function') {
                lrOnPlayerMeleeHit(target, result.dmg, _wasFullHp, result);   // ⚔️🗡️ v6.0 肆虐：爆發／影之侵襲／暗影之足：追擊者 近戰命中觸發
            }
            if (hasMastery('f_flame') && target.curHp > 0) {
                let _fEn = capWpnEn((player.eq.wpn && player.eq.wpn.en) || 0);
                let _mrF = 1 - Math.min(0.45, (target.mr || 0) * 0.004);
                let _flRaw = 8 + (player.lv || 1) * 0.25 + _fEn * 1.5;
                let _flDmg = Math.max(1, Math.floor(_flRaw * _mrF * elementCounterMult('fire', target.e) * fragileMult(target)));
                target.curHp -= _flDmg; target.justHit = 'fire'; mobWake(target);
                if (typeof playSpellFx === 'function') { try { playSpellFx('焰刃', target); } catch(e){} }
                let _spCnt = 0;
                for (let _si = 0; _si < mapState.mobs.length && _spCnt < 2; _si++) {
                    let _sm = mapState.mobs[_si];
                    if (!_sm || _sm === target || _sm.curHp <= 0 || _sm._dead) continue;
                    let _smr = 1 - Math.min(0.45, (_sm.mr || 0) * 0.004);
                    let _sd = Math.max(1, Math.floor(_flRaw * 0.65 * _smr * elementCounterMult('fire', _sm.e) * fragileMult(_sm)));
                    _sm.curHp -= _sd; _sm.justHit = 'fire'; mobWake(_sm);
                    if (_sm.curHp <= 0) killMob(_si);
                    _spCnt++;
                }
                logCombat(`<span class="font-bold text-orange-400">【烈焰精通】</span>烈焰劍氣灼燒 <span class="${getMobColor(target.lv)}">${target.n}</span>，追加 ${_flDmg} 點火傷${_spCnt > 0 ? `（濺射 ${_spCnt} 名敵人）` : ''}。`, 'player-special');
            }
        }
        // 🌿 v6.0 妖精【自然回聲】：普攻命中 40% 機率彈射攻擊場上另 1 名敵人（65% 傷害，弓箭／近戰皆可觸發）
        if (result.dmg > 0 && typeof lrTryNatureEcho === 'function') {
            lrTryNatureEcho(target, result.dmg, !!result.ranged);
        }
        if (target.curHp > 0 && typeof rsOnBasicHit === 'function') {
            rsOnBasicHit(player, target, result.dmg, !!result.ranged, { heavy: result.heavy, crit: result.crit, graze: result.graze });   // 💎 v7.0 遺物石普攻命中觸發（近戰＋遠距離共用）
        }
        // 單手鈍器鈍擊：命中使目標攻擊延遲 1 秒；每個敵人攻擊週期僅延遲一次（攻擊後重置），故最多 +1 秒、不會無限延遲
        let _isBlunt1h = !player.classicMode && !!(player.eq.wpn && getWeaponTags(player.eq.wpn.id).includes('單手鈍器'));   // 🎮 經典模式：停用鈍擊（延遲＋硬皮-1）
        if (player.eq.wpn && target.curHp > 0 && _isBlunt1h) {
            target._bluntShow = state.ticks + 30;   // 圖示顯示計時器：每次命中刷新（穩定亮著不閃），停手約 3 秒後熄滅
            if (!target._bluntDelayed) {
                if (target._atkCd === undefined) target._atkCd = Math.max(1, Math.floor((target.atkSpd || 2) * 10));
                target._atkCd += 10;   // 延遲 1 秒（10 ticks）
                target._bluntDelayed = true;
            }
        }
        // 🔧 硬皮消磨：玩家一般攻擊命中固定磨 1（basic），再依「粉碎武器 -1／單手鈍器鈍擊 -1／武器 hardWear（大馬士革鋼爪/雙刀）」疊加
        //    ⚠️ 2026-06 起「重擊(heavy)額外削減」已全數移除（原 -20 雙手鈍器/屠龍劍、-5 單手鈍器、-2 通用）→ heavy 參數僅為簽章相容，不再影響扣減量。見 wearHardSkin(js/06)。
        if (target.curHp > 0) wearHardSkin(target, player.eq.wpn ? player.eq.wpn.id : null, result.heavy, _isBlunt1h, true, player.classicMode);
        if (target.curHp > 0 && !result.ranged) applyPlayerWeakExpose(target);   // 🐉 弱點曝光：近距離命中時依鎖鏈劍/弱點精通附加堆疊
        // 🔧 蕾雅魔杖：近距離一般攻擊命中觸發冰裂術
        if (!result.ranged && target.curHp > 0 && wpn && wpn.meleeHitSpell) laiaWandHitProc(target);
        // 🏺 v3.1.80 奪魂者雙刃劍：一般攻擊命中觸發寒冷戰慄（每 cdSec 秒最多 1 次·免費施放·同 procSkill 傷害公式）
        if (wpn && wpn.onHitCastSkill && target.curHp > 0 && state.ticks >= (player._onHitCastCd || 0)) { player._onHitCastCd = state.ticks + ((wpn.onHitCastSkill.cdSec || 5) * 10); procFreeMagicSkill(target, wpn.onHitCastSkill.skId, capWpnEn((player.eq.wpn && player.eq.wpn.en) || 0), false, wpn); }
        // 🏺 遺物 命中附加固定屬性傷害（幽光的殘念 30火／冰石的強襲鎚 10水·不受魔抗/防禦影響）
        if (target.curHp > 0 && wpn && wpn.onHitEleDmg && (!wpn.onHitEleDmg.rate || Math.random() * 100 < wpn.onHitEleDmg.rate)) { let _oh = wpn.onHitEleDmg; target.curHp -= _oh.dmg; target.justHit = _oh.ele; mobWake(target); logCombat(`<span class="font-bold" style="color:${RELIC_ELE_COLOR[_oh.ele] || '#e2e8f0'};">附加 ${_oh.dmg} 點${RELIC_ELE_LABEL[_oh.ele] || ''}屬性傷害。</span>`, 'player-special'); }   // 🏺 rate：灰燼戰士的火焰長劍 3% 機率；無 rate→必定（幽光/冰石鎚）
        // 🏺 v3.5.27 水靈的魔力珠：一般攻擊命中「冰凍中」的敵人 → 追加 50 點固定傷害（不受魔抗/防禦影響）
        if (target.curHp > 0 && wpn && wpn.frozenBonusDmg && target.st && target.st.freeze > 0) { target.curHp -= wpn.frozenBonusDmg; target.justHit = 'water'; mobWake(target); logCombat(`<span class="font-bold text-sky-300">【${wpn.n}】</span>寒氣共鳴，對冰凍目標追加 ${wpn.frozenBonusDmg} 點傷害。`, 'player-special'); }
        // 🏺 遺物 弱點洞察（巨大螞蟻的複眼）：以剋制目標屬性的武器屬性命中→額外固定傷害
        if (target.curHp > 0) { let _whb = _relicWeakHitBonus(player); if (_whb > 0) { let _we = getWpnEle(player.eq.wpn, wpn); if (_we && _we !== 'none' && elementCounterMult(_we, target.e) > 1) { target.curHp -= _whb; target.justHit = _we; mobWake(target); logCombat(`<span class="font-bold text-amber-300">【弱點洞察】</span>擊中屬性弱點，額外造成 ${_whb} 點傷害。`, 'player-special'); } } }
        // 🏺 v3.7.20 無限火藥爆裂矢（箭矢 onHitEleDmg）：裝備遠距離武器一般攻擊命中 10% → 追加 50 點火屬性固定傷害（不吃魔傷·同 onHitEleDmg 口徑）
        if (target.curHp > 0 && arrowData && arrowData.onHitEleDmg && (!arrowData.onHitEleDmg.rate || Math.random() * 100 < arrowData.onHitEleDmg.rate)) { let _ah = arrowData.onHitEleDmg; target.curHp -= _ah.dmg; target.justHit = _ah.ele; mobWake(target); logCombat(`<span class="font-bold" style="color:${RELIC_ELE_COLOR[_ah.ele] || '#e2e8f0'};">【${arrowData.n}】</span>火藥炸裂，追加 ${_ah.dmg} 點${RELIC_ELE_LABEL[_ah.ele] || ''}屬性傷害。`, 'player-special'); }
        // 🏺 v3.7.20 戰士的漆黑之劍（traumaProc）：一般攻擊命中 5% → 目標陷入創傷（受所有物理傷害 +5/層·6 秒·最多 2 層·消費點=js/03 getPhysicalDmg＋js/06 傭兵）
        if (target.curHp > 0 && wpn && wpn.traumaProc && Math.random() * 100 < wpn.traumaProc.pct) {
            let _tp = wpn.traumaProc, _cur = (target._trauma && target._trauma.until > state.ticks) ? target._trauma.s : 0;
            target._trauma = { s: Math.min(_tp.maxStacks || 2, _cur + 1), dmg: _tp.dmg || 5, until: state.ticks + (_tp.dur || 6) * 10 };
            logCombat(`<span class="font-bold" style="color:#f87171;">【${wpn.n}】</span><span class="${getMobColor(target.lv)}">${target.n}</span> 陷入創傷！（受物理傷害 +${(_tp.dmg || 5) * target._trauma.s}·${_tp.dur || 6} 秒·${target._trauma.s} 層）`, 'player-special');
        }
        if (target.curHp > 0 && typeof relicCharmOnHit === 'function' && relicCharmOnHit(target)) return;
        // 🗡️ v4.30 劍士限定單手劍特性【劍氣連斬】：命中(非擦傷) 25%（秘法劍影 50%，並預留 bladeWaveRateBonus 供未來技能提升發動率）機率追加一道 75% 必中無視硬皮斬擊
        let _bladeWaveRate = Math.min(1, (((wpn && wpn.bossLegendPower && wpn.bossLegendPower.key === 'shadow_blade') ? 0.50 : 0.25) + ((player.d && Number(player.d.bladeWaveRateBonus)) || 0)));
        if (target.curHp > 0 && !result.graze && !result.ranged && !player.classicMode && player.cls === 'fencer' && wpn && getWeaponTags(player.eq.wpn.id).includes('單手劍') && Math.random() < _bladeWaveRate) {
            let _swEcho = Math.max(1, Math.floor((result.dmg + consumeHardSkinRefund(result, _mainHardSkin, 0.5, true)) * 0.75));
            target.curHp -= _swEcho;
            if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, _swEcho, 'melee');
            if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, _swEcho);
            mobWake(target);
            logCombat(`<span class="font-bold text-sky-300">【劍氣連斬】</span>順勢再斬 <span class="${getMobColor(target.lv)}">${target.n}</span>，追加造成 ${_swEcho} 點傷害！`, 'player-special');
            if (wpn.bossLegendPower && wpn.bossLegendPower.key === 'shadow_blade') {
                let _shHp = Math.max(1, Math.floor((player.mhp || 1) * 0.03));
                let _shMp = Math.max(1, Math.floor((player.mmp || 1) * 0.03));
                player.hp = Math.min(player.mhp, player.hp + _shHp);
                player.mp = Math.min(player.mmp, player.mp + _shMp);
                if (target.curHp > 0) target._shadowVulnUntil = state.ticks + 30;
                logCombat(`<span class="font-bold text-indigo-300">✦【秘法劍影】</span>劍氣回流恢復 ${_shHp} HP / ${_shMp} MP，目標陷入 3 秒暗影易傷（+20% 物理傷害）！`, 'player-special');
            }
            if (wpn.bossLegendPower && wpn.bossLegendPower.key === 'chaos_seal') _bossRelicChaosSealStack(_swEcho);
        }
        // 🐉 龍騎士鎖鏈劍／近戰【龍牙連擊】：命中(非擦傷) 30% 追加一次 85% 無視硬皮的龍力斬擊
        if (target.curHp > 0 && !result.graze && !result.ranged && player.cls === 'dragon' && Math.random() < 0.30) {
            let _dkEcho = Math.max(1, Math.floor((result.dmg + consumeHardSkinRefund(result, _mainHardSkin, 0.5, true)) * 0.85));
            target.curHp -= _dkEcho;
            if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, _dkEcho, 'melee');
            if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, target, _dkEcho);
            mobWake(target);
            logCombat(`<span class="font-bold text-orange-300">【龍牙連擊】</span>鎖鏈龍氣撕裂 <span class="${getMobColor(target.lv)}">${target.n}</span>，追加造成 ${_dkEcho} 點傷害！`, 'player-special');
        }
        // 🌪️ 風妖精準射擊【穿風箭】：遠程普攻命中 30% 追加 1.5 倍風屬性穿透傷害
        if (target.curHp > 0 && result.ranged && player.buffs && player.buffs.sk_elf_preciseshot > 0 && Math.random() < 0.30) {
            let _wfDmg = Math.max(1, Math.floor(result.dmg * 1.5 * elementCounterMult('wind', target.e)));
            target.curHp -= _wfDmg;
            if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, _wfDmg, 'ranged');
            target.justHit = 'wind'; mobWake(target);
            logCombat(`<span class="font-bold text-emerald-300">【穿風箭】</span>疾風貫穿 <span class="${getMobColor(target.lv)}">${target.n}</span>，額外造成 ${_wfDmg} 點風屬性傷害！`, 'player-special');
        }
        // 💧 水妖水之元氣【魔水箭／刃】：持續期間每次普攻命中附帶必中水屬性魔傷（最大MP×6%＋INT×3）並回復 2% HP/MP
        if (target.curHp > 0 && player.cls === 'elf' && player.buffs && player.buffs.sk_elf_watervital > 0) {
            let _wvBase = Math.max(20, Math.floor((player.mmp || 0) * 0.06 + (player.d.int || 0) * 3 + (player.d.magicDmg || 0) * 4));
            let _wvDmg = Math.max(1, Math.floor(_wvBase * elementCounterMult('water', target.e) * wpnEnFinalMult(player.eq.wpn) * fragileMult(target)));
            target.curHp -= _wvDmg;
            if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, _wvDmg, 'magic');
            target.justHit = 'water'; mobWake(target);
            player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor((player.mhp || 0) * 0.02)));
            player.mp = Math.min(player.mmp, player.mp + Math.max(1, Math.floor((player.mmp || 0) * 0.02)));
            logCombat(`<span class="font-bold text-sky-300">【魔水湧流】</span>水之魔力貫穿 <span class="${getMobColor(target.lv)}">${target.n}</span>，追加 ${_wvDmg} 點水屬性魔法傷害！`, 'magic');
        }
        // 🧝 妖精魔導精通【元素法球】：普攻命中 25% 不耗魔自動發射一道同屬性必中元素法球（無視 30% MR）
        if (target.curHp > 0 && player.cls === 'elf' && hasMastery('e_magic') && player.elfEle && Math.random() < 0.25) {
            let _emEle = player.elfEle;
            let _emMr = Math.floor(((target.st && target.st.mrhalf > 0) ? (target.mr / 2) : (target.mr || 0)) * 0.7);
            if (target.st && target.st.muddywater > 0) _emMr = Math.floor(_emMr * 0.75);
            let _emCore = magicBaseDamage(roll(6, 18) + (player.lv || 1), player.d, 20, true) * magicDamageCoef(player.d, magicAttrDefense(target, _emEle), 4);
            let _emDmg = Math.max(1, Math.floor(_emCore * mrMult(_emMr) * elementCounterMult(_emEle, target.e) * wpnEnFinalMult(player.eq.wpn) * fragileMult(target) * 1.5));
            target.curHp -= _emDmg;
            if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(target, _emDmg, 'magic');
            target.justHit = _emEle; mobWake(target);
            logCombat(`<span class="font-bold text-cyan-300">【魔導元素球】</span>引動元素魔力轟擊 <span class="${getMobColor(target.lv)}">${target.n}</span>，造成 ${_emDmg} 點傷害！`, 'magic');
        }
        _bossRelicOnHit(wpn, target, result, _mainHardSkin);
        _bossRelicArmorOnAttack(target, result.dmg, false, !result.ranged);
        if (target.curHp <= 0) killMob(mapState.targetIdx);
        else renderMobs();
    } else {
        if (typeof vfxMiss === 'function') vfxMiss(target);
        logCombat(`對 <span class="${getMobColor(target.lv)}">${target.n}</span> 的攻擊未命中。`, 'miss');
    }

    // 連射（弓）：發動攻擊即判定（不論主攻擊命中與否）；每箭各自接受命中判定
    rapidfireProc(arrowData);

    // 雙擊（鋼爪/雙刀）：發動攻擊即依武器機率判定；暗影 3/5 持鋼爪／雙刀時額外 +20%（不論主攻擊命中與否）
    if (wpn && Math.random() * 100 < (player._forceComboRate != null ? player._forceComboRate : comboTriggerChance(player, wpn, player.eq && player.eq.wpn))) procCombo(target, true);
    // ⚔️ v3.5.100 副手已改為獨立計時器（js/03 tick 內的 pOffDmgTick），不再掛在主手攻擊後面。
    //   舊寫法有個副作用：主攻擊被迴避時上面第 20 行就 return，副手那一拍會整個消失——分離後不再受主手成敗影響。
    if (result.hit && hasMastery('k_royal_magic') && Math.random() < 0.25) royalMagicFreeCast();   // 👑 魔法精通（補強）：一般攻擊命中 25% 免MP額外施放選定攻擊技
    // 🔧 爆擊精通：一般攻擊爆擊時，額外觸發一次攻擊
    if (result && result.crit && hasMastery('d_crit')) procCombo(target);

    // === 熾炎天使弓：發動攻擊時 8% 觸發「月光爆裂」（主目標死亡則自動轉移到其他存活怪）===
    moonburstProc(target);

    // 法杖共鳴：一般攻擊(命中或未命中皆然)依機率免費施展光箭
    wandLightArrowProc(target);

    // 魔擊：一般攻擊(命中或未命中皆然)依機率追加一次必定命中重擊
    magicStrikeProc(target);

    // 龍的一擊（屠龍劍）：一般攻擊(命中或未命中皆然) 12% 機率
    dragonStrikeProc();

    // 🏺 v3.7.52 滅龍的一擊（真‧屠龍劍）：一般攻擊(命中或未命中皆然) 15% 機率
    dragonSlayStrikeProc();

    // 🏺 v3.7.52 無數鋸齒的邪惡利牙（critFuryHaste）：攻擊爆擊時攻速+30%·5秒（js/02 消費·js/03 到期重算）
    if (result && result.hit && result.crit) grantCritFuryHaste(player, wpn);

    // 🔧 武器附魔施放：一般武器命中與否皆判定；procOnHit 武器僅命中時判定
    weaponSpellProc(target, !!result.hit);
    equipmentSpellProc(target, !!result.hit);   // 🏺 非武器裝備特效（戒指/頭盔/防具/項鍊/手套/斗篷）

    // 🐉 龍鱗臂甲 額外攻擊：每攻擊週期結束後追加 N 次全傷害近戰攻擊
    dragonExtraAttackProc(target);
}

// ===== 🔧 龍的一擊（屠龍劍 dragonStrike）：發動一般攻擊時（不論命中）依武器機率(12%)觸發，
// 對場上所有敵人造成必定命中 3D(力量)+30 的無屬性物理固定傷害（不受魔抗/防禦/減免影響）=====
function dragonStrikeProc() {
    let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
    if (!wpn || !wpn.dragonStrike) return;
    if (Math.random() * 100 >= wpn.dragonStrike) return;
    let targets = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
    if (!targets.length) return;
    logCombat(`<span class="font-bold" style="color:#fca5a5;text-shadow:0 0 6px #dc2626;">【龍的一擊】</span>劍中的龍魂咆哮，衝擊貫穿了所有敵人！`, 'player-special');
    targets.forEach(m => {
        if (!m || m.curHp <= 0 || m._dead) return;
        let dmg = roll(3, Math.max(1, Math.floor(player.d.str || 1))) + 30;
        dmg = Math.max(1, Math.floor(dmg * fragileMult(m)));   // 🔮 脆弱（白鳥5）仍適用
        dmg = Math.max(1, Math.floor(dmg * wpnEnFinalMult(player.eq.wpn)));   // 🔧 武器強化 +11~+20：最終傷害倍率
        dmg = Math.max(1, Math.floor(dmg * rlFuryMult()));   // 🔮 紅獅5/5(×1.1)＋😡狂怒5/5(失血造傷·最多+15%) 最終傷害
        m.curHp -= dmg;
        if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, dmg);
        m.justHit = true;
        mobWake(m);
        logCombat(`龍之衝擊命中 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${dmg} 點固定傷害。`, 'player');
        if (m.curHp <= 0) { let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (ri !== -1) killMob(ri); }
    });
    renderMobs();
}

// ===== 🏺 v3.7.52 滅龍的一擊（真‧屠龍劍 dragonSlayStrike）：發動一般攻擊時（不論命中）依機率(15%)觸發，
// 對場上所有敵人造成必定命中 5D(力量+敏捷+體質)+60 的無視防禦物理固定傷害；對 race「龍」的敵人 ×3 =====
function dragonSlayStrikeProc() {
    let wpn = player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
    if (!wpn || !wpn.dragonSlayStrike) return;
    let cfg = wpn.dragonSlayStrike;
    if (Math.random() * 100 >= (cfg.rate || 15)) return;
    let targets = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
    if (!targets.length) return;
    let statSum = Math.max(1, Math.floor((player.d.str || 0) + (player.d.dex || 0) + (player.d.con || 0)));
    logCombat(`<span class="font-bold" style="color:#fbbf24;text-shadow:0 0 8px #d97706;">【滅龍的一擊】</span>甦醒的龍魂發出咆哮，斬擊撕裂了戰場！`, 'player-special');
    targets.forEach(m => {
        if (!m || m.curHp <= 0 || m._dead) return;
        let dmg = roll(cfg.dice || 5, statSum) + (cfg.flat || 60);
        let _isDragon = (m.race || '') === '龍';
        if (_isDragon) dmg *= (cfg.dragonMult || 3);
        dmg = Math.max(1, Math.floor(dmg * fragileMult(m)));   // 🔮 脆弱（白鳥5）仍適用
        dmg = Math.max(1, Math.floor(dmg * rlFuryMult()));   // 🔮 紅獅5/5＋😡狂怒5/5 最終傷害
        m.curHp -= dmg;
        if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, m, dmg);
        m.justHit = true;
        mobWake(m);
        logCombat(`滅龍斬擊命中 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${dmg} 點固定傷害${_isDragon ? '（屠龍 ×3!）' : ''}。`, 'player');
        if (m.curHp <= 0) { let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (ri !== -1) killMob(ri); }
    });
    renderMobs();
}

function critFuryDurationTicks(seconds) {
    return (seconds || 5) * 10;
}
// 🏺 v3.7.52 邪惡利牙（critFuryHaste:{pct,sec}）：攻擊爆擊時攻速加速 buff（玩家＝_fangFuryUntil·js/02 spdMult 消費·js/03 到期重算；重複觸發只刷新時限不重複重算）
function grantCritFuryHaste(p, wpn) {
    if (!wpn || !wpn.critFuryHaste) return;
    let _was = (p._fangFuryUntil || 0) > state.ticks;
    p._fangFuryUntil = state.ticks + critFuryDurationTicks(wpn.critFuryHaste.sec);
    if (!_was) { calcStats(); logCombat(`<span class="font-bold" style="color:#c4b5fd;">【${wpn.n}】</span>嗜血的鋸齒興奮顫動，攻擊速度 +${wpn.critFuryHaste.pct || 30}%（${wpn.critFuryHaste.sec || 5} 秒）！`, 'player-special'); }
}

// 🌨️🔥 持續傷害型增益（在輔助欄勾選維持，但屬傷害技能）：每隔 sk.stormInterval ticks 對全體敵人造成 sk.dmgDice 該屬性魔法傷害（公式同 castSkill 全體魔法）；
//      若 sk.freezeHitOff 有定義，則依（魔法命中＋freezeHitOff）機率冰凍非頭目。冰雪颶風(水/4秒/冰凍-3)、火牢(火/2秒/無異常) 皆走此函式。
const STORM_BUFF_SKILLS = ['sk_blizzard_storm', 'sk_fire_prison'];
const STORM_ELE_GLOW = { fire: '#fca5a5;text-shadow:0 0 6px #dc2626', water: '#a5f3fc;text-shadow:0 0 6px #38bdf8', wind: '#67e8f9;text-shadow:0 0 6px #06b6d4', earth: '#fcd34d;text-shadow:0 0 6px #b45309', none: '#d8b4fe;text-shadow:0 0 6px #a855f7' };
// 🗑️ v3.5.83 移除 STORM_ELE_COUNTER：零引用，且其四組剋制配對與 isElementCounter()（js/08）逐字重複，
//    註解所述的「命中該屬性 +6 固定」規則已被 elementCounterMult ×1.4/×0.6 取代。要調整剋制倍率請改 ELEM_COUNTER_UP/DOWN（js/08）。
function stormBuffTick(sk, noMageBonus) {
    if (!sk) return;
    let targets = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead);
    if (!targets.length) return;
    let mageDmgMult = 1.0;
    let dice = sk.dmgDice || [1, 10];
    let canFreeze = (sk.freezeHitOff !== undefined);
    let glow = STORM_ELE_GLOW[sk.ele] || STORM_ELE_GLOW.none;
    let dmgLog = [], frozeLog = [];
    targets.forEach((t, _illusionIdx) => {
        if (t.curHp <= 0) return;
        let isCrit = Math.random() * 100 < (player.d.magicCrit || 0);
        let critMult = isCrit ? (1 + (player.d.magicCritDmg || 0) / 100) : 1.0;
        let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr;
        let mrFactor = mrMult(effMr);
        let baseRoll = sk.multiDmg ? sk.multiDmg.reduce((s, seg) => s + roll(seg[0], seg[1]), 0) : roll(dice[0], dice[1]);   // 🔧 支援多段 multiDmg(如冰雪暴 4×2D10)·單段 dmgDice(冰雪颶風)照舊
        let spCoef = magicDamageCoef(player.d, magicAttrDefense(t, sk.ele || 'none'), sk.tier);
        let core = magicBaseDamage(baseRoll, player.d, sk.dmgBase || 0, true) * spCoef * critMult;
        let d = Math.floor(core * mrFactor);
        d = Math.max(1, Math.floor(Math.max(1, d) * elementCounterMult(sk.ele, t.e)));   // ⚔️ 屬性剋制 ×1.4(剋)/×0.6(被剋)（取代舊 +6 固定）
        d = Math.floor(d * mageDmgMult);
        if (sk.n === '火牢') { let _fpm = Math.max((player.eq && player.eq.armor && (DB.items[player.eq.armor.id] || {}).firePrisonMult) || 1, typeof rsGetMultNum === 'function' ? rsGetMultNum(player, 'firePrisonMult', 1) : 1); if (_fpm > 1) d = Math.floor(d * _fpm); }   // 🏺 v3.5.27 黝黑的烈火皮囊：火牢傷害倍率
        d = Math.max(1, Math.floor(d * rlFuryMult()));   // 🔮 紅獅5/5＋😡狂怒5/5 最終傷害
        d = Math.max(1, Math.floor(d * fragileMult(t) * wpnEnFinalMult(player.eq && player.eq.wpn)));    // 🔮 脆弱（白鳥5）；🔧 武器強化 +11~+20 最終倍率（魔法 DoT，與玩家傷害魔法 castSkill 一致）
        d = illusionMagicDmg(d, true, _illusionIdx === 0); t.curHp -= d; t.justHit = (sk.ele && sk.ele !== 'none') ? sk.ele : 'magic'; if (typeof moonShatterOnDamage === 'function') moonShatterOnDamage(player, t, d); mobWake(t);   // 🔮 幻覺2件每次法術僅回一次MP；5件仍逐目標二次傷害
        dmgLog.push(`<span class="${getMobColor(t.lv)}">${t.n}</span> ${d}${isCrit ? '(爆)' : ''}`);
        if (t.curHp <= 0) {
            let ri = mapState.mobs.findIndex(x => x && x.uid === t.uid); if (ri !== -1) killMob(ri);
        } else if (canFreeze && !(t.boss && BOSS_IMMUNE.includes('freeze')) && abnormalMagicHit(t, 20, sk.freezeHitOff)) {   // 冰凍：以（魔法命中+freezeHitOff）判定（頭目免疫冰凍）
            if (!t.st) t.st = newMobStatus();
            t.st.freeze = 60;   // 6 秒
            frozeLog.push(`<span class="${getMobColor(t.lv)}">${t.n}</span>`);
        }
    });
    if (dmgLog.length) logCombat(`<span class="font-bold" style="color:${glow};">【${sk.n}】</span>${dmgLog.join('、')}`, 'dot');   // 🟢 火牢/冰雪颶風＝持續傷害(DoT)→綠色 dot 分類(原 player-special 走藍色攻擊條·被誤看成一般攻擊)
    if (frozeLog.length) logCombat(`<span class="text-sky-300 font-bold">${sk.n}</span> 冰凍了 ${frozeLog.join('、')}！`, 'magic');
    if (!state.ff) renderMobs();
}

// ===== 🔧 武器附魔施放（spellProc）：發動一般攻擊時依機率「額外施放」武器內建的魔法（不需學會該技能）=====
// 機率依武器設定；必定命中；傷害套統一魔法公式，武器階級依潘朵拉權重／傳說／遺物判定，再經 MR、屬性剋制與武器強化倍率。
const ELE_CN = { fire: '火', water: '水', wind: '風', earth: '地', none: '無' };
// 🔧 武器毒咒 proc（死亡之指）：攻擊時 rate% 對目標施加中毒 DoT（每 tick 秒受到 dmg 點，持續 dur 秒）；玩家與傭兵共用
function applyWeaponProcPoison(target, pp, finalMult, src) {
    if (!pp) return;
    if (Math.random() * 100 >= (pp.rate || 2)) return;
    let t = (target && target.curHp > 0) ? target : null;
    if (!t) { let alive = mapState.mobs.filter(m => m && m.curHp > 0); if (!alive.length) return; t = alive[Math.floor(Math.random() * alive.length)]; }
    if (!t.st) t.st = newMobStatus();
    let _pd = Math.max(1, Math.floor(roll(pp.dmg[0], pp.dmg[1]) * (finalMult || 1)));   // 🔧 武器強化 +1~+20 最終倍率：固定中毒 DoT 也吃（由呼叫端傳入施法者武器倍率）
    let wasActive = t.st.poison > 0, priorUnit = wasActive ? (t.st.poisonUnit || 0) : 0;
    // ⚠️ 只延長、不縮短：黑暗妖精「附加劇毒」是 1 秒一跳，武器 proc 預設 3 秒一跳。
    //    原本無條件覆寫會把 1 秒節奏降成 3 秒（poisonUnit 有 max 保護但節奏沒有），
    //    再被 js/06 的「已中毒不重複套用」閘鎖住整個 proc 期間 → 持續毒 DPS 掉到約 1/3。
    t.st.poison = Math.max(wasActive ? t.st.poison : 0, (pp.dur || 15) * 10);
    t.st.poisonTick = wasActive ? Math.min(t.st.poisonTick || 999, (pp.tick || 3) * 10) : (pp.tick || 3) * 10;
    t.st.poisonStacks = wasActive ? Math.max(1, t.st.poisonStacks || 0) : 1;
    t.st.poisonUnit = Math.max(priorUnit, _pd);
    t.st.poisonDmg = t.st.poisonUnit * t.st.poisonStacks;
    if (!wasActive || _pd >= priorUnit || !t.st.poisonSrc) t.st.poisonSrc = src || 'player';   // 弱毒只刷新時間，不能把既有強毒傷害歸到自己；過期後重新計算節奏與來源。
    mobWake(t);
    // 🔧 死亡之指毒咒：不再輸出「敵人中毒」套用訊息（只保留每秒中毒傷害日誌）
}
// 💥 猛爆劇毒（破壞雙刀/破壞鋼爪）：依 (rateBase + ratePerEn×強化)% 機率對目標附加；每秒固定 100 真傷、持續 5 秒、最多 1 層（覆蓋刷新）。獨立 m._burstPoison 欄位（不與一般中毒 s.poison 衝突）。玩家與傭兵共用
function applyWeaponBurstPoison(target, cfg, en, finalMult, src) {
    if (!cfg) return;
    let rate = (cfg.rateBase != null ? cfg.rateBase : 1) + (cfg.ratePerEn != null ? cfg.ratePerEn : 1) * (en || 0);
    if (Math.random() * 100 >= rate) return;
    let t = (target && target.curHp > 0) ? target : null;
    if (!t) { let alive = mapState.mobs.filter(m => m && m.curHp > 0); if (!alive.length) return; t = alive[Math.floor(Math.random() * alive.length)]; }
    let _bd = Math.max(1, Math.floor(100 * (finalMult || 1)));   // 🔧 武器強化 +1~+20 最終倍率：固定 100/秒 真傷也吃（由呼叫端傳入施法者武器倍率）
    t._burstPoison = { dmg: _bd, left: 50, src: src || 'player' };   // (100×最終倍率)/秒 × 5 秒(50 ticks)，最多 1 層→覆蓋刷新；🎯 DPS src=施加者
    mobWake(t);
    logCombat(`<span class="font-bold" style="color:#a3e635;text-shadow:0 0 6px #65a30d;">【猛爆劇毒】</span><span class="${getMobColor(t.lv)}">${t.n}</span> 陷入猛爆劇毒（每秒 ${_bd} 真傷，5 秒）。`, 'player');
}
// 🏺 v3.1.80 火屬性傷害法術池（思克巴女皇的熱情魔杖 proc 用）：type:'atk' 且 ele:'fire' 且有傷害骰的技能（首次使用時建立一次·玩家與傭兵共用）
let _FIRE_PROC_POOL = null;
function _fireProcPool() {
    if (!_FIRE_PROC_POOL) _FIRE_PROC_POOL = Object.keys(DB.skills).filter(function(id){ let s = DB.skills[id]; return s && s.type === 'atk' && s.ele === 'fire' && (s.dmgDice || s.multiDmg) && !s.summon; });
    return _FIRE_PROC_POOL;
}
// 第5階屬性武器的實例附加魔法。傷害／異常技能沿用免費武器施法公式；
// 神聖疾走直接套既有 buff 與互斥規則，不耗 MP、不要求已學會。
function applyAttrMagicBuff(owner, skId, sourceLabel) {
    let sk = DB.skills[skId];
    if (!owner || !sk || sk.type !== 'buff') return;
    owner.buffs = owner.buffs || {};
    let otherId = skId === 'sk_holy_dash' ? 'sk_elf_winddash' : (skId === 'sk_elf_winddash' ? 'sk_holy_dash' : null);
    let changed = !(owner.buffs[skId] > 0) || !!(otherId && owner.buffs[otherId] > 0);
    if (typeof applyMoveDashBuffMutex === 'function') applyMoveDashBuffMutex(owner, skId);
    else if (otherId) owner.buffs[otherId] = 0;
    owner.buffs[skId] = sk.dur || 1;
    if (owner === player && changed && typeof calcStats === 'function') calcStats();
    if (changed) logCombat(`<span class="font-bold text-yellow-300">【${sourceLabel}·${sk.n}】</span>武器魔法發動。`, 'player-special');
}
function playerAttrMagicProc(target, inst, wpn) {
    let proc = (typeof getAttrMagicProc === 'function') ? getAttrMagicProc(inst) : null;
    if (!proc || Math.random() * 100 >= proc.rate) return;
    let sk = DB.skills[proc.skId];
    if (!sk) return;
    if (sk.type === 'buff') { applyAttrMagicBuff(player, proc.skId, wpn.n); return; }
    let t = (target && target.curHp > 0) ? target : null;
    if (!t) { let alive = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead); if (alive.length) t = alive[Math.floor(Math.random() * alive.length)]; }
    if (t) procFreeMagicSkill(t, proc.skId, capWpnEn(inst.en), false, wpn);
}
// 🌑 武器附帶狀態技能 proc（惡魔王武器・疾病術）：攻擊時 rate% 對目標施放指定技能的異常狀態（走 applyMobStatus，含魔法命中抵抗）；玩家與傭兵共用
function applyWeaponProcStatusSkill(target, cfg) {
    if (!cfg) return;
    if (Math.random() * 100 >= (cfg.rate || 10)) return;
    let t = (target && target.curHp > 0) ? target : null;
    if (!t) { let alive = mapState.mobs.filter(m => m && m.curHp > 0); if (!alive.length) return; t = alive[Math.floor(Math.random() * alive.length)]; }
    let sk = DB.skills[cfg.skId];
    if (!sk || !sk.status) return;
    applyMobStatus(t, sk.status, sk.n);
}
// 🕸️ v3.7.75 武器附加異常狀態（procStatus:{kind,rate,dur}）：攻擊時擲 rate%，中了才進 applyMobStatus——
//   成敗仍由「施放者魔法命中 vs 目標魔抗」決定（不帶 force），頭目由 BOSS_IMMUNE 擋。深紅之弩＝2% 束縛 6 秒。
//   ⚠️ 與 procStatusSkill 的差別：那個要有對應技能(skId)，這個直接指定 kind，給沒有技能的純狀態用。
function applyWeaponProcStatus(target, cfg, srcName) {
    if (!cfg || !cfg.kind) return;
    if (Math.random() * 100 >= (cfg.rate || 0)) return;
    let t = (target && target.curHp > 0) ? target : null;
    if (!t) { let alive = mapState.mobs.filter(m => m && m.curHp > 0); if (!alive.length) return; t = alive[Math.floor(Math.random() * alive.length)]; }
    applyMobStatus(t, { kind: cfg.kind, dur: cfg.dur || 6 }, srcName || (STATUS_NAME && STATUS_NAME[cfg.kind]) || '');
}
// ⚔️ v3.5.97 迅猛雙斧副手 proc：副手揮擊原本只結算傷害，武器自身的 proc 欄位完全不判定。
//   ⚠️ 副手只能裝鈍器（warriorDualWieldWpnOk 僅放行單手鈍器／巨斧精通的雙手鈍器），因此這裡**只需涵蓋
//      鈍器上實際存在的欄位**——已用 DB.items 實查：procInstakill(強韌的大腿骨)／stoneInstakill(蛇妖的無慈悲尾刺)／
//      eleBonusDmg(暗黑的金屬棍棒)／selfBreakProc(特產易碎泥偶)／procHealFlat(處刑人的護身斧)／
//      procBurn(熔岩灼燒的雙拳)／onHitEleDmg(冰石的強襲鎚)，共 7 欄 7 把。
//      其餘 proc 欄位（vampPct/hardSkinMult/bonespike…）鈍器上零命中，副手裝不到，不複製以免製造死碼。
//   ⚠️ 語意刻意與主手一致但**不共用**：主手那段內嵌在 playerAttack 的傷害鏈裡（會改 result.dmg、含血壁反殺早退），
//      抽出來共用的風險遠大於收益，故此處為獨立的精簡版，改動主手時請一併檢視這裡。

// 副手即死 proc：回傳 true＝已即死（呼叫端須跳過一般扣血，比照主手 js/04:66-78 的 return）
function offhandInstakillProc(inst, def, target) {
    if (!def || !target || target.curHp <= 0) return false;
    if (def.procInstakill) {
        let _pk = def.procInstakill, _thp = target.hp || 1;
        if ((!_pk.maxLv || target.lv <= _pk.maxLv) && (!_pk.hpBelow || target.curHp <= Math.max(1, Math.floor((target.hp || 1) * _pk.hpBelow))) && tryInstakill(target, { p: _pk.p, tag: _pk.tag || null }, def.n, mapState.targetIdx)) {
            if (_pk.healPct) { player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(_thp * _pk.healPct))); updateUI(); }
            return true;
        }
    }
    if (def.stoneInstakill && target.st && target.st.stone > 0 && tryInstakill(target, { p: 1, tag: null }, def.n, mapState.targetIdx)) return true;
    return false;
}
// 副手「扣血前」的傷害修飾：回傳修正後傷害
function offhandDmgMods(def, target, dmg) {
    if (!def) return dmg;
    if (def.selfBreakProc && Math.random() < 0.03) { dmg = Math.max(1, Math.floor(dmg * 1.5)); if (player.statuses) player.statuses.broken = (def.selfBreakProc.dur || 5) * 10; }   // 🐍 特產易碎泥偶：3% 傷害×1.5 並使自身陷入壞物術
    if (def.eleBonusDmg && target.e === def.eleBonusDmg.ele) dmg += (def.eleBonusDmg.add || 0);   // 🏺 暗黑的金屬棍棒：對特定屬性敵人額外固定傷害
    return dmg;
}
// 副手「扣血後」的 proc（目標可能已死，逐項自行守衛 curHp）
function offhandAfterHit(inst, def, target, dmg) {
    if (!def) return;
    if (def.procHealFlat && dmg > 0 && Math.random() * 100 < def.procHealFlat.rate) { player.hp = Math.min(player.mhp, player.hp + def.procHealFlat.hp); logCombat(`<span class="text-emerald-300 font-bold">【${def.n}】</span>恢復了 ${def.procHealFlat.hp} 點 HP。`, 'heal'); }   // 🏺 處刑人的護身斧
    if (def.procBurn && target.curHp > 0 && (def.procBurn.magicHit ? abnormalMagicHit(target) : (!def.procBurn.rate || Math.random() * 100 < def.procBurn.rate))) target._burnDot = { left: (def.procBurn.dur || 6) * 10, dmg: def.procBurn.dmg || 10, tick: (def.procBurn.tick || 1) * 10 };   // 🏺 熔岩灼燒的雙拳；🔥 v3.7.52 magicHit（副手口徑一致）
    if (target.curHp > 0 && def.onHitEleDmg && (!def.onHitEleDmg.rate || Math.random() * 100 < def.onHitEleDmg.rate)) { let _oh = def.onHitEleDmg; target.curHp -= _oh.dmg; target.justHit = _oh.ele; mobWake(target); logCombat(`<span class="font-bold" style="color:${RELIC_ELE_COLOR[_oh.ele] || '#e2e8f0'};">附加 ${_oh.dmg} 點${RELIC_ELE_LABEL[_oh.ele] || ''}屬性傷害。</span>`, 'player-special'); }   // 🏺 冰石的強襲鎚
}

// ⚔️ v3.5.97 instOverride：指定要判定的武器實例（迅猛雙斧副手＝player.eq.offwpn）。
//   ⚠️ 傳入時會**跳過魔法娃娃區塊**——娃娃 proc 是「角色每次攻擊」的效果，不隨武器數量倍增；
//      副手揮擊只該觸發副手「武器自己」的 proc。
function weaponSpellProc(target, attackHit, instOverride) {
    // 🪆 魔法娃娃 proc（玩家專用·攻擊時觸發；置於武器判定之前→無武器也生效；經典模式亦正常生效）
    if (!instOverride) {
        let _dl = player.eq.doll ? DB.items[player.eq.doll.id] : null;
        if (_dl) {
            if (_dl.procBonusDmg && target && target.curHp > 0 && Math.random() * 100 < _dl.procBonusDmg.rate) {
                let _add = _dl.procBonusDmg.dmg;
                target.curHp -= _add; target.justHit = target.justHit || 'phys'; mobWake(target);
                logCombat(`<span class="font-bold text-amber-300">【${_dl.n}】</span>額外造成 ${_add} 點傷害。`, 'player-special');
                let _ri = mapState.mobs.findIndex(m => m && m.uid === target.uid);
                if (target.curHp <= 0) { if (_ri !== -1) killMob(_ri); } else if (!state.ff) renderMobs();
            }
            if (_dl.procPoisonRate) applyWeaponProcPoison(target, { rate: _dl.procPoisonRate, dmg: [2, 5], dur: 10, tick: 3 }, wpnEnFinalMult(player.eq.wpn));
            if (_dl.procSkill && Math.random() * 100 < (_dl.procRateBase || 1)) {
                let _t2 = (target && target.curHp > 0) ? target : null;
                if (!_t2) { let _al = mapState.mobs.filter(m => m && m.curHp > 0); if (_al.length) _t2 = _al[Math.floor(Math.random() * _al.length)]; }
                if (_t2) procFreeMagicSkill(_t2, _dl.procSkill, 0, false, _dl);
            }
        }
    }
    let inst = instOverride || player.eq.wpn;
    let wpn = inst ? DB.items[inst.id] : null;
    if (!wpn) return;
    playerAttrMagicProc(target, inst, wpn);   // ★ 屬性卷軸附加魔法：攻擊時判定，命中與否皆可觸發
    if (wpn.procOnHit && !attackHit) return;   // 🏺 長老的雷電能量：僅一般攻擊實際命中才觸發極道落雷
    if (wpn.procPoison) applyWeaponProcPoison(target, wpn.procPoison, wpnEnFinalMult(inst));   // 🔧 死亡之指：攻擊時毒咒（吃武器強化最終倍率）
    if (wpn.procBurstPoison) applyWeaponBurstPoison(target, wpn.procBurstPoison, capWpnEn(inst.en), wpnEnFinalMult(inst));   // 💥 破壞雙刀/鋼爪：攻擊時猛爆劇毒（吃武器強化最終倍率）
    if (wpn.procStatusSkill) applyWeaponProcStatusSkill(target, wpn.procStatusSkill);   // 🌑 惡魔王武器：攻擊時 10% 施放疾病術
    if (wpn.procStatus) applyWeaponProcStatus(target, wpn.procStatus, wpn.n);   // 🕸️ v3.7.75 深紅之弩：攻擊時 2% 使目標束縛（成敗仍看魔法命中／魔抗·頭目免疫）
    // 🏺 v3.7.20 鋼鐵僧侶的錫杖（procHealSkill）：一般攻擊命中 rate% → 免費觸發指定治癒技能（sk_regen 全隊瞬間治癒·同施法公式吃 spCoef/魔棒倍率）
    if (wpn.procHealSkill && attackHit && Math.random() * 100 < (wpn.procHealSkill.rate || 5)) {
        let _hs = DB.skills[wpn.procHealSkill.skId];
        if (_hs && typeof rollHealingSpell === 'function') {
            let _hc = (typeof healBeneficiaries === 'function') ? healBeneficiaries() : [player];
            let _ht = 0, _hn = 0;
            _hc.forEach(c => {
                let _b = (typeof _supHp === 'function') ? _supHp(c) : (c === player ? player.hp : (c.curHp != null ? c.curHp : c.hp));
                let _h = rollHealingSpell(_hs, player.d, player, c);
                if (typeof _supHeal === 'function') _supHeal(c, _h); else if (c === player) player.hp = Math.min(player.mhp, player.hp + _h); else if (c.curHp != null) c.curHp = Math.min(c.mhp, (c.curHp || 0) + _h); else c.hp = Math.min(c.mhp, (c.hp || 0) + _h);
                let _a = (typeof _supHp === 'function') ? _supHp(c) : (c === player ? player.hp : (c.curHp != null ? c.curHp : c.hp));
                _ht += Math.max(0, _a - _b); _hn++;
            });
            logCombat(`<span class="font-bold text-emerald-300">【${wpn.n}】</span>錫杖鳴響，觸發 ${_hs.n}！治癒全隊 ${_hn} 名成員，共恢復 ${_ht} 點 HP。`, 'heal');
            updateUI();
        }
    }
    // 🏺 v3.7.20 解除封印的巴風特魔杖（procDualSkill）：攻擊時 rate% → 熾焰地裂術（雙屬性各自結算：地+火各擲 dice·必定命中·吃魔傷係數/魔抗/剋制）
    if (wpn.procDualSkill && Math.random() * 100 < (wpn.procDualSkill.rate || 25)) {
        let _dt = (target && target.curHp > 0) ? target : null;
        if (!_dt) { let _da = mapState.mobs.filter(m => m && m.curHp > 0); if (_da.length) _dt = _da[Math.floor(Math.random() * _da.length)]; }
        if (_dt) {
            let _pd = wpn.procDualSkill, _tot = 0;
            let _effMr = (_dt.st && _dt.st.mrhalf > 0) ? (_dt.mr / 2) : _dt.mr;
            let _mrF = mrMult(_effMr);
            _pd.parts.forEach(pt => {
                let _co = weaponMagicDamageCoef(player.d, wpn, _dt, pt[2] || 'none');   // 武器 proc 口徑：不吃法師階級加成（mage-tier 規則）
                let _dd = Math.max(1, Math.floor(roll(pt[0], pt[1]) * _co * _mrF));
                _dd = Math.max(1, Math.floor(_dd * elementCounterMult(pt[2] || 'none', _dt.e)));
                _tot += _dd;
            });
            _dt.curHp -= _tot; _dt.justHit = 'fire'; mobWake(_dt); if (typeof playSpellFx === 'function') { try { playSpellFx(_pd.skn || '熾焰地裂術', _dt); } catch (e) {} }   // 🔥 v3.7.44 改播自有特效（原借用「地獄火」暫代）
            logCombat(`<span class="font-bold" style="color:#fb923c;text-shadow:0 0 6px #ea580c;">【${_pd.skn}】</span>地火同崩，對 <span class="${getMobColor(_dt.lv)}">${_dt.n}</span> 造成 ${_tot} 點傷害。`, 'player-special');
            let _di2 = mapState.mobs.findIndex(m => m && m.uid === _dt.uid);
            if (_dt.curHp <= 0) { if (_di2 !== -1) killMob(_di2); } else if (!state.ff) renderMobs();
        }
    }
    // 🏺 v3.1.80 思克巴女皇的熱情魔杖：攻擊時 10% 機率隨機觸發一個火屬性傷害法術（免費施放·同 procSkill 公式·主目標死亡轉隨機敵人）
    if (wpn.procFireSkillRate && Math.random() * 100 < wpn.procFireSkillRate) {
        let _ft = (target && target.curHp > 0) ? target : null;
        if (!_ft) { let _fa = mapState.mobs.filter(m => m && m.curHp > 0); if (_fa.length) _ft = _fa[Math.floor(Math.random() * _fa.length)]; }
        let _fp = _fireProcPool();
        if (_ft && _fp.length) procFreeMagicSkill(_ft, _fp[Math.floor(Math.random() * _fp.length)], capWpnEn(inst.en), false, wpn);
    }
    // 👹 隱藏的魔族武器：紅惡靈逆襲(4D10水魔傷·受魔法傷害公式·吸10%HP) / 藍惡靈奪魔(回3D6 MP)，4% + 每強化 +1%（經典模式亦可觸發）
    if (wpn.redSpecter || wpn.blueSpecter) {
        let _en = capWpnEn(inst.en);
        if (wpn.redSpecter && Math.random() * 100 < (4 + _en)) {
            let t = (target && target.curHp > 0) ? target : null;
            if (!t) { let _al = mapState.mobs.filter(m => m && m.curHp > 0); if (_al.length) t = _al[Math.floor(Math.random() * _al.length)]; }
            if (t) {
                let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr;
                let core = magicBaseDamage(roll(4, 10), player.d, 0, true) * weaponMagicDamageCoef(player.d, wpn, t, 'water') * enhanceWpnFinalMult(_en, wpn);
                let dmg = Math.floor(core * mrMult(effMr));
                dmg = Math.max(1, Math.floor(Math.max(1, dmg) * fragileMult(t) * elementCounterMult('water', t.e)));   // ⚔️ 屬性剋制 ×1.4(剋)/×0.6(被剋)
                if (t.st && t.st.mrhalf > 0) t.st.mrhalf = 0;
                dmg = illusionMagicDmg(dmg, true);   // 🔮 幻覺2/5回MP＋5/5：紅惡靈逆襲屬免費觸發魔法
                let _hl = Math.floor(dmg * 0.10);
                t.curHp -= dmg; t.justHit = 'water'; mobWake(t);
                player.hp = Math.min(player.mhp, player.hp + _hl);
                logCombat(`<span class="font-bold" style="color:#f87171;text-shadow:0 0 6px #dc2626;">【紅惡靈逆襲】</span>對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 ${dmg} 點水屬性魔法傷害，恢復 ${_hl} 點 HP。`, 'player-special');
                let _ri = mapState.mobs.findIndex(m => m && m.uid === t.uid);
                if (t.curHp <= 0) { if (_ri !== -1) killMob(_ri); } else if (!state.ff) renderMobs();
                updateUI();
            }
        }
        if (wpn.blueSpecter && Math.random() * 100 < (4 + _en)) {
            let _mp = rollDice(3, 6);
            player.mp = Math.min(player.mmp, player.mp + _mp);
            logCombat(`<span class="font-bold" style="color:#60a5fa;text-shadow:0 0 6px #2563eb;">【藍惡靈奪魔】</span>奪取魔力，恢復 ${_mp} 點 MP。`, 'player-special');
            updateUI();
        }
    }
    // 🌅 遺物 九尾妖狐的怒火 procSkill2：第二觸發槽（獨立機率 rate%·免費施放·同 procSkill 傷害公式）——與主 procSkill 各自判定互不影響
    if (wpn.procSkill2 && wpn.procSkill2.skId && Math.random() * 100 < (wpn.procSkill2.rate || 5)) {
        let _t2 = (target && target.curHp > 0) ? target : null;
        if (!_t2) { let _al2 = mapState.mobs.filter(m => m && m.curHp > 0); if (_al2.length) _t2 = _al2[Math.floor(Math.random() * _al2.length)]; }
        if (_t2) procFreeMagicSkill(_t2, wpn.procSkill2.skId, capWpnEn(inst.en), false, wpn);
    }
    // 🌟 神話武器專屬權能（十神系列＋泰亞的混沌）：普攻獨立觸發（含冷卻保護）
    if (wpn.mythicPower && typeof triggerMythicWeaponPower === 'function') {
        triggerMythicWeaponPower(player, target, inst, wpn, true);
    }
    if (!wpn.spellProc && !wpn.procSkill) return;
    let en = capWpnEn(inst.en);
    if (Math.random() * 100 >= ((wpn.procRateBase || 1) + (wpn.procRatePerEn != null ? wpn.procRatePerEn : 1) * en)) return;   // 預設 1% + 每強化 +1%；🔧 巴風特魔杖 procRateBase:2/procRatePerEn:2
    let t = (target && target.curHp > 0) ? target : null;
    if (!t) {
        let alive = mapState.mobs.filter(m => m && m.curHp > 0);
        if (!alive.length) return;
        t = alive[Math.floor(Math.random() * alive.length)];
    }
    // ⚡ v3.7.52 克特之盾（judgmentThunder）：裝備指定武器（克特之劍）時，該武器的 spellProc 升級為審判落雷（同一觸發骰＝機率不變）
    let _spEff = wpn.spellProc;
    if (_spEff && player.eq.shield) {
        let _jshd = DB.items[player.eq.shield.id];
        if (_jshd && _jshd.judgmentThunder && _jshd.judgmentThunder.requireWpn === inst.id) _spEff = _jshd.judgmentThunder;
    }
    if (_spEff) procWeaponSpell(t, _spEff, en);
    else if (wpn.procSkill) procFreeMagicSkill(t, wpn.procSkill, en, false, wpn);   // 🔧 武器免費施法：階級依潘朵拉權重／傳說／遺物判定
}
// ===== 🌟 神話武器專屬權能（十神系列＋泰亞的混沌·單一真相，玩家與傭兵共用） =====
const MYTHIC_POWER_META = {
    einhasad_light:    { name: '聖光裁決',     rate: 18, cd: 30, fx: '聖光裁決',     color: '#fde047', desc: '攻擊 18%（每強化 +0.5%）召喚聖光轟擊全場敵人，立即回復 5% MHP 並展開 3 秒【殷海薩聖盾】承受傷害 -15%（CD 3 秒）。' },
    grankain_judge:    { name: '闇黑審判',     rate: 18, cd: 30, fx: '闇黑審判',     color: '#fb7185', desc: '攻擊 18%（每強化 +0.5%）斬出 220% 必爆破甲重斬並濺射全場 50%，同時賦予敵軍 4 秒脆弱（承受傷害 +20%，CD 3 秒）。' },
    shilen_resolve:    { name: '席琳冥斬',     rate: 18, cd: 30, fx: '席琳冥斬',     color: '#c084fc', desc: '攻擊 18%（每強化 +0.5%）施展二連必爆暗影斬（共 200% 貫穿傷害），施加 6 秒深度流血並吸取 8% 傷害為 HP（CD 3 秒）。' },
    sayha_obsession:   { name: '暴風裂空箭',   rate: 18, cd: 30, fx: '暴風裂空箭',   color: '#67e8f9', desc: '攻擊 18%（每強化 +0.5%）降下暴風箭雨貫穿全場所有敵人，並獲得 3 秒【沙哈疾風】攻速 +20%（CD 3 秒）。' },
    eva_oath:          { name: '究極聖潮',     rate: 20, cd: 30, fx: '究極聖潮',     color: '#38bdf8', desc: '普攻與傷害施法 20%（每強化 +0.5%）捲起聖潮重創全場（吃魔攻與智力加成），並同時回復 6% HP 與 6% MP（CD 3 秒）。' },
    maphr_doom:        { name: '大地崩滅',     rate: 18, cd: 30, fx: '大地崩滅',     color: '#a3e635', desc: '攻擊 18%（每強化 +0.5%）震裂全場大地造成穿透魔傷，並使敵軍陷入 4 秒虛弱狀態（CD 3 秒）。' },
    paagrio_terror:    { name: '炎神狂怒',     rate: 18, cd: 30, fx: '炎神狂怒',     color: '#fb923c', desc: '攻擊 18%（每強化 +0.5%）引爆全場熾炎衝擊，25% 機率使非首領敵人暈眩 2 秒並回復自身 6% MHP（CD 3 秒）。' },
    aurakia_transcend: { name: '龍皇貫穿斬',   rate: 18, cd: 30, fx: '龍皇貫穿斬',   color: '#f59e0b', desc: '攻擊 18%（每強化 +0.5%）立即將目標弱點曝光疊滿至 3 層，並斬出 195% 龍炎貫穿與全場 60% 濺射（CD 3 秒）。' },
    dantes_trial:      { name: '冥皇極速連刺', rate: 18, cd: 25, fx: '冥皇極速連刺', color: '#34d399', desc: '攻擊 18%（每強化 +0.5%）瞬發三連必中貫穿刺擊（共 200% 傷害），吸取 10% 傷害為 HP 並回復 5% MMP（CD 2.5 秒）。' },
    theia_chaos:       { name: '混沌劍陣',     rate: 18, cd: 30, fx: '混沌劍陣',     color: '#f472b6', desc: '攻擊 18%（每強化 +0.5%）展開混沌劍陣對主目標斬出 220% 必爆斬擊與全場 60% 劍氣濺射，回復 5% HP 與 4% MP（CD 3 秒）。' }
};
function triggerMythicWeaponPower(actor, target, inst, wpn, isPlayer) {
    if (!actor || !wpn || !wpn.mythicPower) return false;
    if (isPlayer ? actor.dead : (actor._downed || (actor.curHp || 0) <= 0)) return false;
    let meta = MYTHIC_POWER_META[wpn.mythicPower];
    if (!meta) return false;
    let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
    if (now < (actor._mythicPowerCdUntil || 0)) return false;
    let en = (typeof capWpnEn === 'function') ? capWpnEn((inst && inst.en) || 0) : ((inst && inst.en) || 0);
    let rate = Math.min(meta.rate + 8, meta.rate + en * 0.5);
    if (Math.random() * 100 >= rate) return false;
    let alive = (mapState && Array.isArray(mapState.mobs)) ? mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead) : [];
    if (!alive.length) return false;
    let t = (target && target.curHp > 0 && !target._dead) ? target : alive[0];
    actor._mythicPowerCdUntil = now + (meta.cd || 30);

    let d = actor.d || {};
    let lv = actor.lv || 1;
    let enMult = (typeof enhanceWpnFinalMult === 'function') ? enhanceWpnFinalMult(en, wpn) : 1;
    let allyMult = (!isPlayer && typeof royalAllyMult === 'function') ? royalAllyMult() : 1;
    let prefix = isPlayer ? '' : `協力·${actor._allyName || '傭兵'}·`;
    let healActor = (hpAmt, mpAmt) => {
        if (hpAmt > 0) {
            if (isPlayer) actor.hp = Math.min(actor.mhp || 1, (actor.hp || 0) + hpAmt);
            else actor.curHp = Math.min(actor.mhp || 1, (actor.curHp || 0) + hpAmt);
        }
        if (mpAmt > 0) actor.mp = Math.min(actor.mmp || 0, (actor.mp || 0) + mpAmt);
    };
    let physBase = () => {
        let dice = (t.s === 'L') ? (wpn.dmgL || 30) : (wpn.dmgS || 30);
        let statDmg = wpn.ranged ? (d.rangedDmg || 0) : (d.meleeDmg || 0);
        let raw = (Math.floor(dice * 0.85) + roll(1, Math.max(4, Math.floor(dice * 0.5))) + (wpn.dmgBonus || 0) + statDmg + (d.extraDmg || 0) + en);
        return Math.max(25, Math.floor(raw * enMult * allyMult));
    };
    let magBase = (coef, intScale) => {
        let base = Math.max(40, ((d.magicDmg || 15) * coef) + ((d.int || 20) * intScale) + (d.extraMp || 0) * 2 + en * 6 + lv * 2.5);
        return Math.max(35, Math.floor(base * enMult * allyMult));
    };
    let dealOne = (m, dmg, ele, hitFx) => {
        if (!m || m.curHp <= 0 || m._dead) return 0;
        let finalDmg = Math.max(1, Math.floor(dmg * ((typeof fragileMult === 'function') ? fragileMult(m) : 1)));
        if (ele && ele !== 'none' && typeof elementCounterMult === 'function') {
            finalDmg = Math.max(1, Math.floor(finalDmg * elementCounterMult(ele, m.e)));
        }
        m.curHp -= finalDmg;
        m.justHit = ele || 'magic';
        mobWake(m);
        if (hitFx && typeof playSpellFx === 'function') { try { playSpellFx(hitFx, m, isPlayer ? null : actor); } catch (e) {} }
        return finalDmg;
    };
    let finishKills = (hitList) => {
        hitList.forEach(m => {
            if (m && m.curHp <= 0 && !m._dead) {
                let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid);
                if (ri !== -1) killMob(ri);
            }
        });
        if (!state.ff) { try { renderMobs(); updateUI(); } catch (e) {} }
    };

    let key = wpn.mythicPower;
    let totalDmg = 0;
    let extraNote = '';
    if (key === 'einhasad_light') {
        let dmg = Math.floor(physBase() * 1.50 + lv * 3);
        alive.forEach((m, i) => { totalDmg += dealOne(m, dmg, 'holy', i < 3 ? meta.fx : null); });
        let h = Math.max(1, Math.floor((actor.mhp || 100) * 0.05));
        healActor(h, 0);
        actor._einhasadWardUntil = now + 30;
        if (isPlayer) calcStats(); else if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(actor);
        extraNote = `，回復 ${h} HP 並展開 3 秒聖盾減傷 15%`;
        finishKills(alive);
    } else if (key === 'grankain_judge') {
        let mainD = Math.floor(physBase() * 2.20);
        let splashD = Math.floor(mainD * 0.50);
        totalDmg += dealOne(t, mainD, 'none', meta.fx);
        alive.forEach(m => {
            if (m.uid !== t.uid) totalDmg += dealOne(m, splashD, 'none', null);
            if (m.curHp > 0 && !m._dead) { if (!m.st) m.st = newMobStatus(); m.st.fragile = Math.max(m.st.fragile || 0, 40); }
        });
        extraNote = '，賦予敵軍 4 秒脆弱（承受傷害 +20%）';
        finishKills(alive);
    } else if (key === 'shilen_resolve') {
        let hit1 = Math.floor(physBase() * 1.00);
        let hit2 = Math.floor(physBase() * 1.00);
        totalDmg += dealOne(t, hit1, 'none', meta.fx);
        if (t.curHp > 0 && !t._dead) totalDmg += dealOne(t, hit2, 'none', null);
        if (t.curHp > 0 && !t._dead) t._bleedDot = { left: 60, dmg: Math.max(20, Math.floor(totalDmg * 0.20)), tick: 10 };
        let h = Math.max(1, Math.floor(totalDmg * 0.08));
        healActor(h, 0);
        extraNote = `，附加 6 秒流血並吸取 ${h} HP`;
        finishKills([t]);
    } else if (key === 'sayha_obsession') {
        let dmg = Math.floor(physBase() * 1.45 + lv * 2.5);
        alive.forEach((m, i) => { totalDmg += dealOne(m, dmg, 'wind', i < 3 ? meta.fx : null); });
        actor._sayhaHasteUntil = now + 30;
        if (isPlayer) calcStats(); else if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(actor);
        extraNote = '，獲得 3 秒【沙哈疾風】攻速 +20%';
        finishKills(alive);
    } else if (key === 'eva_oath') {
        let baseM = magBase(3.2, 5.0);
        alive.forEach((m, i) => {
            let effMr = (m.st && m.st.mrhalf > 0) ? (m.mr / 2) : (m.mr || 0);
            let mrF = 0.45 + 0.55 * ((typeof mrMult === 'function') ? mrMult(effMr) : 1);   // 神話魔杖半無視魔抗
            totalDmg += dealOne(m, Math.max(1, Math.floor(baseM * mrF)), 'water', i < 3 ? meta.fx : null);
        });
        let h = Math.max(1, Math.floor((actor.mhp || 100) * 0.06));
        let mp = Math.max(1, Math.floor((actor.mmp || 50) * 0.06));
        healActor(h, mp);
        extraNote = `，回復 ${h} HP 與 ${mp} MP`;
        finishKills(alive);
    } else if (key === 'maphr_doom') {
        let baseM = magBase(3.0, 4.5);
        alive.forEach((m, i) => {
            let effMr = (m.st && m.st.mrhalf > 0) ? (m.mr / 2) : (m.mr || 0);
            let mrF = 0.50 + 0.50 * ((typeof mrMult === 'function') ? mrMult(effMr) : 1);
            totalDmg += dealOne(m, Math.max(1, Math.floor(baseM * mrF)), 'earth', i < 3 ? meta.fx : null);
            if (m.curHp > 0 && !m._dead) { if (!m.st) m.st = newMobStatus(); m.st.weaken = Math.max(m.st.weaken || 0, 40); }
        });
        extraNote = '，震懾全場附加 4 秒虛弱';
        finishKills(alive);
    } else if (key === 'paagrio_terror') {
        let dmg = Math.floor(physBase() * 1.65 + lv * 3);
        let stunned = 0;
        alive.forEach((m, i) => {
            totalDmg += dealOne(m, dmg, 'fire', i < 3 ? meta.fx : null);
            if (m.curHp > 0 && !m._dead && !m.boss && Math.random() < 0.25) {
                if (!m.st) m.st = newMobStatus();
                m.st.stun = Math.max(m.st.stun || 0, 20);
                stunned++;
            }
        });
        let h = Math.max(1, Math.floor((actor.mhp || 100) * 0.06));
        healActor(h, 0);
        extraNote = `，回復 ${h} HP${stunned > 0 ? `並震暈 ${stunned} 名敵人` : ''}`;
        finishKills(alive);
    } else if (key === 'aurakia_transcend') {
        if (t && !t._dead) {
            if (!t.st) t.st = newMobStatus();
            t.st.weakExpose = 3;
            t.st.weakExposeDur = 80;
            t._weakExposeStacks = 3;
        }
        let mainD = Math.floor(physBase() * 1.95);
        let splashD = Math.floor(mainD * 0.60);
        totalDmg += dealOne(t, mainD, 'fire', meta.fx);
        alive.forEach(m => { if (m.uid !== t.uid) totalDmg += dealOne(m, splashD, 'fire', null); });
        extraNote = '，目標弱點曝光直衝 3 層';
        finishKills(alive);
    } else if (key === 'dantes_trial') {
        let hitD = Math.floor(physBase() * 0.68);
        for (let k = 0; k < 3; k++) {
            if (t.curHp > 0 && !t._dead) totalDmg += dealOne(t, hitD, 'none', k === 0 ? meta.fx : null);
        }
        let h = Math.max(1, Math.floor(totalDmg * 0.10));
        let mp = Math.max(1, Math.floor((actor.mmp || 40) * 0.05));
        healActor(h, mp);
        extraNote = `，吸取 ${h} HP 與 ${mp} MP`;
        finishKills([t]);
    } else if (key === 'theia_chaos') {
        let mainD = Math.floor(physBase() * 2.20);
        let splashD = Math.floor(mainD * 0.60);
        totalDmg += dealOne(t, mainD, 'none', meta.fx);
        alive.forEach(m => { if (m.uid !== t.uid) totalDmg += dealOne(m, splashD, 'none', null); });
        let h = Math.max(1, Math.floor((actor.mhp || 100) * 0.05));
        let mp = Math.max(1, Math.floor((actor.mmp || 40) * 0.04));
        healActor(h, mp);
        extraNote = `，劍氣回復 ${h} HP 與 ${mp} MP`;
        finishKills(alive);
    }
    logCombat(`<span class="font-bold" style="color:${meta.color};text-shadow:0 0 8px rgba(255,94,126,0.75);">🌟【${prefix}${wpn.n}・${meta.name}】</span>總計造成 <span class="text-yellow-300 font-bold">${totalDmg}</span> 點神話傷害${extraNote}！`, 'player-special');
    return true;
}
// 🏺 遺物系統 equipmentSpellProc：通用「非武器裝備」特效觸發（戒指/頭盔/防具/項鍊/手套/斗篷等）。
//   weaponSpellProc 只認 player.eq.wpn，防具/飾品掛 procSkill/spellProc/selfBuffProc 完全不會被檢查到——這裡另開一個
//   掃全裝備欄位（跳過wpn/offwpn，那兩個已由weaponSpellProc處理）的通用版本，跟武器那套並行運作、互不影響。
//   支援兩種效果：
//     procSkill / spellProc → procFreeMagicSkill / procWeaponSpell（對敵人造成傷害，公式與武器版相同）
//     selfBuffProc → 直接寫 player.buffs[skId]=sk.dur（給「自身」增益技能用，如聖結界；procSkill 系列不支援 buff 類技能）
function equipmentSpellProc(target, attackHit) {
    for (let slot in player.eq) {
        if (slot === 'wpn' || slot === 'offwpn') continue;   // 武器已由 weaponSpellProc 處理，這裡不重複
        let inst = player.eq[slot];
        if (!inst) continue;
        let ed = DB.items[inst.id];
        if (!ed) continue;
        if (ed.selfBuffProc && ed.selfBuffProc.skId && Math.random() * 100 < (ed.selfBuffProc.rate || ed.procRateBase || 5)) {
            let _bsk = DB.skills[ed.selfBuffProc.skId];
            if (_bsk && _bsk.type === 'buff' && (!_bsk.noRefresh || (player.buffs[ed.selfBuffProc.skId] || 0) <= 0)) {
                player.buffs[ed.selfBuffProc.skId] = _bsk.dur;
                logCombat(`<span class="font-bold" style="color:#38bdf8;text-shadow:0 0 6px #0ea5e9;">【${_bsk.n}】</span>攻擊時自動張開了防護。`, 'player-special');
                updateUI();
            }
        }
        if (!ed.procSkill && !ed.spellProc) continue;
        if (ed.procOnHit && !attackHit) continue;   // 比照武器版：procOnHit 效果僅實際命中才觸發
        if (Math.random() * 100 >= (ed.procRateBase || 1)) continue;   // 防具/飾品沒有強化，不吃 procRatePerEn
        let t = (target && target.curHp > 0) ? target : null;
        if (!t) { let alive = mapState.mobs.filter(m => m && m.curHp > 0); if (!alive.length) continue; t = alive[Math.floor(Math.random() * alive.length)]; }
        if (ed.spellProc) procWeaponSpell(t, ed.spellProc, 0);
        else if (ed.procSkill) procFreeMagicSkill(t, ed.procSkill, 0, false, ed);
    }
}
// 🐍 詛咒稻草人：目標帶 st.strawCurse 層數時，受到攻擊即消耗 1 層並額外承受 80 點水屬性魔法固定傷害（無視魔抗/防禦·比照 onHitEleDmg）。3 把武器種下(庫庫爾坎之矛/鐵手甲/蛇神倒勾獠牙)。掛玩家主攻擊(js/04)與傭兵主攻擊(js/06)兩處主命中。
function consumeStrawCurse(m) {
    if (!m || m.curHp <= 0 || !m.st || !(m.st.strawCurse > 0)) return;
    m.st.strawCurse--;
    m.curHp -= 80; if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(m, 80, 'magic'); m.justHit = 'water'; mobWake(m);
    logCombat(`<span class="font-bold" style="color:#60a5fa;">【詛咒稻草人】</span>對 <span class="${getMobColor(m.lv)}">${m.n}</span> 額外造成 80 點水屬性魔法傷害。`, 'player-special');
    if (m.curHp <= 0) { let ri = mapState.mobs.findIndex(x => x && x.uid === m.uid); if (ri !== -1) killMob(ri); }
}
// 🏺 遺物 特定技能傷害倍率：掃描所有裝備欄，若帶 skillDmgMult{skId或技能名:倍率} 則相乘（暴走兔胡蘿蔔=冰錐 sk_ice_spike ×1.5、光束強化魔杖=光箭 sk_lightarrow/究極光裂術 sk_disintegrate ×1.5）。施放(castSkill·js/07)與觸發(procFreeMagicSkill)兩路徑皆呼叫。
function equipSkillDmgMult(sk, skId, who) {
    let _w = who || player;   // 🩹 v3.1.76 傭兵吃遺物：可傳入傭兵（掃 ally.eq）·未傳維持玩家
    let m = 1; if (!_w || !_w.eq) return m;
    for (let k in _w.eq) { let e = _w.eq[k]; if (!e) continue; let dd = DB.items[e.id]; if (!dd || !dd.skillDmgMult) continue; let v = dd.skillDmgMult[skId] || (sk && sk.n && dd.skillDmgMult[sk.n]); if (v) m *= v; }
    if (typeof rsGetSkillDmgMult === 'function' && skId) m *= rsGetSkillDmgMult(_w, skId);
    return m;
}
// 🔧 免費施放傷害魔法（不耗MP/不需學習）：武器觸發取武器權重階級，其餘來源取技能本身階級。
function procFreeMagicSkill(t, skId, en, areaHit, sourceItem, illusionRecoverMp) {
    let sk = DB.skills[skId];
    if (!sk || !t || t.curHp <= 0) return;
    if (sk.reqJustice && typeof pvpIsJustice === 'function' && !pvpIsJustice()) return;   // 💙 v3.5.75 究極光裂術：限正義性向（免費 proc 施放亦擋·靜默）
    if (sk.target === 'all' && !areaHit) {
        let uids = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead).map(m => m.uid);
        uids.forEach((uid, i) => {
            let mob = mapState.mobs.find(m => m && m.uid === uid && m.curHp > 0 && !m._dead);
            if (mob) procFreeMagicSkill(mob, skId, en, true, sourceItem, i === 0);
        });
        return;
    }
    // 💀 v3.7.74 即死型技能的免費觸發（天使魔杖＝起死回生術）：等同法師施展——一律走 tryInstakill，
    //    成敗仍看「目標是否具該 tag（不死）／非頭目／施放者魔法命中 vs 目標魔抗（cap 上限 60%）」。
    //    特效只在「目標合格」時播，避免對非不死怪空放動畫；純即死技（無傷害骰）失敗即結束。
    if (sk.instakill && typeof tryInstakill === 'function') {
        let _ik = sk.instakill;
        let _ikOk = !t.boss && (!_ik.tag || (typeof mobHasTag === 'function' && mobHasTag(t, _ik.tag)));
        if (_ikOk && typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch (e) {} }
        let _ikIdx = mapState.mobs.findIndex(m => m && m.uid === t.uid);
        if (_ikIdx !== -1 && tryInstakill(t, _ik, sk.n, _ikIdx)) return;
        if (!sk.multiDmg && !sk.dmgDice) return;   // 無傷害骰的純即死技：失敗就結束（不必跑下方傷害流程）
    }
    // 💧 魔力奪取等轉換型觸發（如吉爾塔斯的封印指環 procSkill: "sk_mana_drain"）：免費吸取目標魔力，不消耗 HP/MP
    if (sk.drain) {
        if (typeof abnormalMagicHit === 'function' && abnormalMagicHit(t)) {
            let gain = roll(1, Math.max(1, Math.floor((t.lv || 1) / 2)));
            player.mp = Math.min(player.mmp, (player.mp || 0) + gain);
            if (typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch (e) {} }
            logCombat(`<span class="font-bold" style="color:#93c5fd;text-shadow:0 0 6px #2563eb;">【${sk.n}】</span>額外施放，從 <span class="${getMobColor(t.lv)}">${t.n}</span> 吸取了 ${gain} 點魔力。`, 'heal');
            updateUI();
        }
        return;
    }
    let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr;
    let _fmWpn = (sourceItem && sourceItem.type === 'wpn') ? sourceItem : (player.eq && player.eq.wpn ? DB.items[player.eq.wpn.id] : null);
    let _fmIgnMr = ((_fmWpn && _fmWpn.spellIgnoreMrPct) || 0) + (typeof bossRelicIgnoreMrPct === 'function' ? bossRelicIgnoreMrPct(player) : 0) + (typeof rsGetSpellIgnoreMrPct === 'function' ? rsGetSpellIgnoreMrPct(player) : 0);
    if (_fmIgnMr > 0) effMr = (typeof applySpellIgnoreMr === 'function') ? applySpellIgnoreMr(effMr, _fmIgnMr) : Math.floor(effMr * (1 - Math.min(50, _fmIgnMr) / 100));
    let mrFactor = mrMult(effMr);
    let isCrit = Math.random() * 100 < player.d.magicCrit;
    let spCoef = (sourceItem && sourceItem.type === 'wpn')
        ? weaponMagicDamageCoef(player.d, sourceItem, t, sk.ele || 'none')
        : magicDamageCoef(player.d, magicAttrDefense(t, sk.ele || 'none'), sk.tier);
    let mageDmgMult = 1.0;
    let critMult = isCrit ? (1 + player.d.magicCritDmg / 100) : 1.0;
    let dmgArray = sk.multiDmg || (sk.dmgDice ? [[sk.dmgDice[0], sk.dmgDice[1]]] : []);
    let total = 0;
    dmgArray.forEach((dc, idx) => {
        let isLastHit = idx === dmgArray.length - 1;
        let core = magicBaseDamage(roll(dc[0], dc[1]), player.d, isLastHit ? (sk.dmgBase || 0) : 0, isLastHit) * spCoef * critMult;   // 🔧 強化改吃 +11 最終倍率（見迴圈後）
        let d = Math.floor(core * mrFactor);
        d = Math.max(1, Math.floor(Math.max(1, d) * elementCounterMult(sk.ele, t.e)));   // ⚔️ 屬性剋制 ×1.4(剋)/×0.6(被剋)（取代舊 +6）
        d = Math.max(1, Math.floor(d * consumeWetMult(t, sk.ele)));   // 🏺 海洋水晶球：潮濕目標受風屬性魔法傷害 ×2 並解除（免費施法路徑）
        d = Math.floor(d * mageDmgMult);
        d = Math.max(1, Math.floor(d * rlFuryMult()));   // 🔮 紅獅5/5＋😡狂怒5/5 最終傷害
        // 🔧 魔導精通同屬性傷害×2 已移除(2026-07 用戶要求)
        total += Math.max(1, Math.floor(d * fragileMult(t)));
    });
    total = Math.floor(total * enhanceWpnFinalMult(en, (sourceItem && sourceItem.type === 'wpn') ? sourceItem : (player.eq.wpn && DB.items[player.eq.wpn.id])));   // 🔧 武器強化 +11~+20：使用實際觸發武器（含副手／屬性附加魔法）
    if (total > 0) total = Math.max(1, Math.floor(total * equipSkillDmgMult(sk, skId)));   // 🏺 遺物 特定技能傷害倍率（觸發路徑：冰之女王魔杖觸發的冰錐等亦吃暴走兔胡蘿蔔 ×1.5）
    if (total > 0 && typeof bossRelicAllDmgMult === 'function') { let _fbm = bossRelicAllDmgMult(player, t, true); if (_fbm !== 1) total = Math.max(1, Math.floor(total * _fbm)); }
    if (total > 0) total = illusionMagicDmg(total, true, illusionRecoverMp !== false);   // 🔮 全體免費施法只在第一個目標回MP；5件仍逐目標生效
    if (total > 0) {
        t.curHp -= total;
        let blocked = typeof terrorVisageOnDamage === 'function' && terrorVisageOnDamage(t, total, 'magic');
        t.justHit = (sk.ele && sk.ele !== 'none') ? sk.ele : 'magic'; t._spellHurt = true; mobWake(t);   // 🎬 v3.0.14 法術傷害→hurt(含頭目)；🌅 巨大骷髏：免費觸發法術視為魔法
        if(typeof playSpellFx === 'function') { try { playSpellFx(sk.n, t); } catch(e){} }   // ⚡ v2.7.16 娃娃/寵物免費施放(如娃娃克特/聖伯納→極道落雷)也疊法術特效
        if (t.st && t.st.mrhalf > 0) t.st.mrhalf = 0;
        logCombat(`<span class="font-bold" style="color:#93c5fd;text-shadow:0 0 6px #2563eb;">【${sk.n}】</span>額外施放，對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 <span class="${isCrit ? 'text-yellow-500 font-bold' : 'text-cyan-300'}">${total}</span> 點傷害${isCrit ? '（爆擊!）' : ''}。`, 'player-special');
        if (sk.lifesteal && !blocked && !player.dead) { let _h = Math.min(total, player.mhp - player.hp); if (_h > 0) { player.hp += _h; logCombat(`你吸取了 ${_h} 點生命。`, 'heal'); } }   // 吸血須造成傷害；完全免疫時不會憑空回血。
    }
    if (t.curHp > 0 && sk.freeze) applyMobStatus(t, { kind: 'freeze', pbase: sk.freeze, dur: 6 }, sk.n);
    if (t.curHp > 0 && sk.status) applyMobStatus(t, sk.status, sk.n, spCoef);
    if (t.curHp <= 0) { let ri = mapState.mobs.findIndex(x => x && x.uid === t.uid); if (ri !== -1) killMob(ri); }
    else if (!state.ff) renderMobs();
}
// 🗑️ v3.5.83 移除 playerStunResisted()／playerEquipStatusResist()：兩者零呼叫點，玩家狀態抵抗已全部統一走下方的
//    playerStatusResisted()（傭兵鏡像＝allyStatusResisted）。原註記保留於下：抵抗來源須掃 WEIGHT_COUNT_SLOTS（含 helm/shield/doll），
//    且「王者加護 20%」這個常數在 playerStatusResisted 與 allyStatusResisted 兩處都要改。
// 🪆 統一玩家狀態抵抗/免疫（含魔法娃娃 freezeResist/stunResist/immParalyze/immSlow/abnormalResist…）：
//    kind ∈ freeze|stun|paralyze|sleep|slow|poison；掃 WEIGHT_COUNT_SLOTS（含 doll 槽）取免疫旗標/抵抗%＋通用 abnormalResist，回傳 true=本次抵抗/免疫。
function statusResistanceFromRoll(kind, immune, percent, poisonImmune, roll) {
    let pct = immune ? 100 : Math.min(100, Number(percent) || 0);
    if (kind === 'poison' && poisonImmune) return true;
    return pct > 0 && (Number(roll) || 0) * 100 < pct;
}
function playerStatusResisted(kind) {
    let immF = { freeze: 'immFreeze', stun: 'immStun', paralyze: 'immParalyze', sleep: 'immSleep', slow: 'immSlow', poison: 'immPoison', burn: 'immBurn', scald: 'immBurn', blind: 'immBlind' }[kind];   // 🏺 遺物／火龍甲：immBurn 涵蓋灼燒與燙傷；司祭頭飾：immBlind→免疫闇盲
    let resF = { freeze: 'freezeResist', stun: 'stunResist', paralyze: 'paralyzeResist', sleep: 'sleepResist', slow: 'slowResist', poison: 'poisonResist' }[kind];
    // 🛡️ v3.7.77 抵抗率改「相加」（用戶指定·原為 Math.max 取最高者→多件抗性裝只有最高的那件有用）：
    //    同類抵抗%全身相加、通用 abnormalResist 一併加總、王者加護 +20 也加，最後夾在 100（100%＝必定抵抗）。
    //    免疫旗標（immStun/immFreeze…）維持「直接 100%」語意，不受加總順序影響。
    let pct = 0, imm = false;
    // 👁️ v3.9 四大龍魔眼 10 分鐘免疫窗口：水龍→冰凍、風龍→麻痺、火龍→燃燒/燙傷
    let _tEye = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
    if (kind === 'freeze' && (player._eyeWaterUntil || 0) > _tEye) imm = true;
    if (kind === 'paralyze' && (player._eyeWindUntil || 0) > _tEye) imm = true;
    if ((kind === 'burn' || kind === 'scald') && (player._eyeFireUntil || 0) > _tEye) imm = true;
    WEIGHT_COUNT_SLOTS.forEach(k => {
        let e = player.eq[k]; if (!e) return; let dd = DB.items[e.id]; if (!dd) return;
        if (immF && dd[immF]) imm = true;
        if (resF && dd[resF]) pct += dd[resF];
        if (resF && e[resF]) pct += e[resF];   // 💰 v3.8.34 奇岩重鑄「磐石意志」：寫在裝備實例(item[resF])，不是共用範本，故 dd 之外要另外查實例
        if (dd.abnormalResist) pct += dd.abnormalResist;
    });
    if (kind === 'stun' && player.skills && player.skills.includes('sk_royal_kingguard')) pct += 20;   // 👑 王者加護
    if (player.skills && player.skills.includes('sk_fencer_def_ability')) pct += 18;                 // ⚔️ 劍士【能力防禦】：全異常抗性 +18%
    if (player._setRedLion3) pct += 5;                                                               // 🔮 紅獅 3/5：全異常抗性 +5%
    if (player._setGuard2) pct += 12;                                                                // 🛡️ 守護 2/5：全異常狀態抗性 +12%
    if (typeof _teamShilenAuraHas === 'function' && _teamShilenAuraHas('_setGuard5')) pct += 8;     // 🛡️ 守護 5/5：全隊全異常抗性額外 +8%
    if (typeof lrStatusResistBonus === 'function') pct += lrStatusResistBonus(player);               // 👑 v5.4 天堂R 威嚴／恩典庇護全異常抗性
    if (typeof lrP9StatusResistBonus === 'function') pct += lrP9StatusResistBonus(player, kind);     // 🏹 v6.3 燃燒之箭／火精靈盾異常抗性
    if (typeof lrP10StatusResistBonus === 'function') pct += lrP10StatusResistBonus(player, kind);   // ✨ v7.1 專注意志／援護盟友全異常抗性
    if (typeof rsStatusResistBonus === 'function') pct += rsStatusResistBonus(player, kind);         // 💎 v7.0 遺物石異常抗性（10%~50% 毒/冰/麻抗）
    if (player.d && player.d._polyAbnormalResist > 0) pct += player.d._polyAbnormalResist;           // 🦋 變身形態全異常抗性（獨立欄位避免雙算重鑄磐石意志）
    if (typeof lrIsMagicShieldStatusImmune === 'function' && lrIsMagicShieldStatusImmune(player, kind)) imm = true;   // 🏹 v6.3 魔法之盾：免疫暈眩／束縛／緩速／麻痺
    if (typeof bossResonanceCfg === 'function') { let _brc = bossResonanceCfg(player); if (_brc && _brc.abnRes > 0) pct += _brc.abnRes; }   // ✦ 王魂覺醒 III：全異常抵抗 +30%
    if (player._reaperDomSet2) pct += 10;   // 🗼 v4.0 死神支配套裝 2 件：全異常抗性 +10%
    if (player._utCrossAbnRes > 0) pct += player._utCrossAbnRes;   // ✝️ v4.1 狂信徒／魔神的十字架：全異常抗性
    if (player._rastaRelicAbnRes > 0) pct += player._rastaRelicAbnRes;   // 🌑 v4.2 拉斯塔巴德的聖物：全異常抗性
    if (typeof utIsCurseActive === 'function' && utIsCurseActive(player)) pct = Math.max(0, pct - 15);   // ☠️ 地下神殿詛咒：異常抗性 -15%
    let poisonImmune = kind === 'poison' && player.d && player.d.immPoison;   // 潔尼斯戒指/龍騎士覺醒/娃娃 immPoison（recompute 已併入 d.immPoison）
    let effectivePct = imm ? 100 : Math.min(100, pct);
    let randomRoll = (!poisonImmune && effectivePct > 0) ? Math.random() : 0;   // 保留原本僅在需要機率判定時消耗亂數
    let _resisted = statusResistanceFromRoll(kind, imm, pct, !!poisonImmune, randomRoll);
    if (_resisted && typeof lrOnStatusResisted === 'function') lrOnStatusResisted(player, kind);   // 🛡️ v6.0 魔法之盾：自由 抵抗異常回血 3% HP
    return _resisted;
}
// 🆕 v2.6.11 [傭兵能力補完 #4] 傭兵版裝備狀態抵抗/免疫（比照 playerStatusResisted·讀 ally.eq/skills/d；WEIGHT_COUNT_SLOTS 含 doll 槽→同時涵蓋娃娃 immFreeze/stunResist…）。kind ∈ freeze|stun|paralyze|sleep|slow|poison。
function allyStatusResisted(ally, kind) {
    let immF = { freeze: 'immFreeze', stun: 'immStun', paralyze: 'immParalyze', sleep: 'immSleep', slow: 'immSlow', poison: 'immPoison', burn: 'immBurn', scald: 'immBurn', blind: 'immBlind' }[kind];   // 🏺 遺物 詛咒三頭獸的犄角／火龍甲：immBurn→免疫灼燒與燙傷；🏺 v3.7.52 司祭的無眼頭飾：immBlind→免疫闇盲
    let resF = { freeze: 'freezeResist', stun: 'stunResist', paralyze: 'paralyzeResist', sleep: 'sleepResist', slow: 'slowResist', poison: 'poisonResist' }[kind];
    // 🛡️ v3.7.77 抵抗率改「相加」（鏡像玩家 playerStatusResisted·規則完全一致）
    let pct = 0, imm = false;
    WEIGHT_COUNT_SLOTS.forEach(k => {
        let e = ally.eq && ally.eq[k]; if (!e) return; let dd = DB.items[e.id]; if (!dd) return;
        if (immF && dd[immF]) imm = true;
        if (resF && dd[resF]) pct += dd[resF];
        if (resF && e[resF]) pct += e[resF];   // 💰 v3.8.34 奇岩重鑄「磐石意志」：寫在裝備實例(item[resF])，不是共用範本，故 dd 之外要另外查實例
        if (dd.abnormalResist) pct += dd.abnormalResist;
    });
    if (kind === 'stun' && ally.skills && ally.skills.includes('sk_royal_kingguard')) pct += 20;   // 👑 王者加護
    if (ally.skills && ally.skills.includes('sk_fencer_def_ability')) pct += 18;                 // ⚔️ 劍士【能力防禦】：全異常抗性 +18%
    if (ally._setRedLion3) pct += 5;                                                               // 🔮 紅獅 3/5：全異常抗性 +5%
    if (ally._setGuard2) pct += 12;                                                                // 🛡️ 守護 2/5：全異常狀態抗性 +12%
    if (typeof _teamShilenAuraHas === 'function' && _teamShilenAuraHas('_setGuard5')) pct += 8;     // 🛡️ 守護 5/5：全隊全異常抗性額外 +8%
    if (typeof lrStatusResistBonus === 'function') pct += lrStatusResistBonus(ally);               // 👑 v5.4 天堂R 威嚴／恩典庇護全異常抗性
    if (typeof lrP9StatusResistBonus === 'function') pct += lrP9StatusResistBonus(ally, kind);     // 🏹 v6.3 燃燒之箭／火精靈盾異常抗性
    if (typeof lrP10StatusResistBonus === 'function') pct += lrP10StatusResistBonus(ally, kind);   // ✨ v7.1 專注意志／援護盟友全異常抗性
    if (typeof rsStatusResistBonus === 'function') pct += rsStatusResistBonus(ally, kind);          // 💎 v7.0 遺物石異常抗性（傭兵）
    if (ally.d && ally.d._polyAbnormalResist > 0) pct += ally.d._polyAbnormalResist;               // 🦋 變身形態全異常抗性（傭兵）
    if (typeof lrIsMagicShieldStatusImmune === 'function' && lrIsMagicShieldStatusImmune(ally, kind)) imm = true;   // 🏹 魔法之盾：免疫暈眩／束縛／緩速／麻痺
    if (ally._reaperDomSet2) pct += 10;   // 🗼 v4.0 死神支配套裝 2 件：全異常抗性 +10%
    let poisonImmune = kind === 'poison' && ally.d && ally.d.immPoison;
    let effectivePct = imm ? 100 : Math.min(100, pct);
    let randomRoll = (!poisonImmune && effectivePct > 0) ? Math.random() : 0;
    return statusResistanceFromRoll(kind, imm, pct, !!poisonImmune, randomRoll);
}
function raceDrStep(multiplier, percent) {
    return multiplier * (1 - (percent || 0) / 100);
}
// 🏺 v3.7.52 隨從的護身斗篷（raceDr:{race,pct}）：受到指定種族敵人的傷害減少 pct%（物理＋魔法·玩家/傭兵共用·掃全裝備欄乘算堆疊）
function raceDrMult(entity, mob) {
    if (!entity || !mob || !mob.race) return 1;
    let m = 1;
    const _matchDr = (want) => (typeof rsRaceSpecMatches === 'function') ? rsRaceSpecMatches(mob, want) : (mob.race === want);
    if (entity.eq) {
        for (let k in entity.eq) { let e = entity.eq[k]; if (!e) continue; let dd = DB.items[e.id]; if (!dd || !dd.raceDr) continue; if (_matchDr(dd.raceDr.race)) m = raceDrStep(m, dd.raceDr.pct); }
    }
    if (entity._rsCombat && Array.isArray(entity._rsCombat.mults)) {
        for (const mu of entity._rsCombat.mults) { if (mu.raceDr && _matchDr(mu.raceDr.race)) m = raceDrStep(m, mu.raceDr.pct); }
    }
    return m;
}
// 🐉 v3.7.57 安塔瑞斯助戰者「護衛」：主玩家受到傷害 ×(1−N%)（N=指定傭兵 MR 的 10%·上限 20%·js/02 助戰者段計算存 _antHelperDr）
//    ⚠️ 獨立函式·勿併入被 C# native-preview 包裝的 teamDmgReduceMult（該函式現僅供寵物/召喚側）。
function antHelperDrMult() { return 1 - Math.min(20, player._antHelperDr || 0) / 100; }
function dotMpRefundAmount(damage, percent) {
    return Math.max(1, Math.floor(damage * percent / 100));
}
// 🏺 持續傷害回魔：重算時已取全裝備最大值；尚未重算的舊角色才走原本的裝備查詢。
function dotMpRefundTo(entity, dmg) {
    if (!entity || !entity.eq || !(dmg > 0)) return;
    let pct = entity.d && entity.d.dotMpRefund;
    if (!Number.isFinite(pct)) {
        pct = 0;
        for (let k in entity.eq) { let e = entity.eq[k]; if (!e) continue; let dd = DB.items[e.id]; if (dd && dd.dotMpRefund) pct = Math.max(pct, dd.dotMpRefund); }
    }
    if (!pct) return;
    let _mp = dotMpRefundAmount(dmg, pct);
    if (entity === player) player.mp = Math.min(player.mmp || 0, (player.mp || 0) + _mp);
    else entity.mp = Math.min(entity.mmp || 0, (entity.mp || 0) + _mp);
}
// 🪆 受傷時機率傷害減免（魔法娃娃：史巴托/巫妖 procDmgReduce{rate,amount}）：回傳減免後傷害；經典模式停用
function dollDamageAfterReductionFromRoll(damage, rate, amount, roll) {
    if (!((Number(roll) || 0) * 100 < (Number(rate) || 0))) return damage;
    let reduction = Math.min(damage, Number(amount) || 0);
    return reduction > 0 ? Math.max(0, damage - reduction) : damage;
}
function dollDamageReduced(dmg) {
    let e = player.eq.doll; let dd = e ? DB.items[e.id] : null;   // 🪆 經典模式亦正常生效
    if (dd && dd.procDmgReduce) {
        let before = dmg;
        dmg = dollDamageAfterReductionFromRoll(dmg, dd.procDmgReduce.rate, dd.procDmgReduce.amount, Math.random());
        let _r = before - dmg;
        if (_r > 0) logCombat(`<span class="text-sky-300">【${dd.n}】減免了 ${_r} 點傷害。</span>`, 'magic');
    }
    return dmg;
}
// 🆕 v2.6.10 [傭兵能力補完 #3] 傭兵魔法娃娃受傷機率減免（procDmgReduce{rate,amount}·讀 ally.eq.doll；比照玩家 dollDamageReduced）。傭兵受物理/魔法傷害皆套。
function allyDollDamageReduced(ally, dmg) {
    let dd = (ally && ally.eq && ally.eq.doll) ? DB.items[ally.eq.doll.id] : null;
    if (dd && dd.procDmgReduce) {
        let before = dmg;
        dmg = dollDamageAfterReductionFromRoll(dmg, dd.procDmgReduce.rate, dd.procDmgReduce.amount, Math.random());
        let _r = before - dmg;
        if (_r > 0) logCombat(`<span class="text-sky-300">【協力·${ally._allyName}·${dd.n}】減免了 ${_r} 點傷害。</span>`, 'magic');
    }
    return dmg;
}
// 單體：對 t 計算並套用一次附魔施放傷害（不負責 render；回傳是否擊殺）。aoe 由 procWeaponSpell 統一在外層迴圈處理。
function _procWeaponSpellHit(t, sp, en, illusionRecoverMp) {
    if (!t || t.curHp <= 0) return false;
    let _procWpn = player.eq.wpn && DB.items[player.eq.wpn.id];
    let core = magicBaseDamage(roll(sp.dice[0], sp.dice[1]), player.d, sp.flat || 0, true) * weaponMagicDamageCoef(player.d, _procWpn, t, sp.ele);
    let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr;
    let _procIgnMr = ((_procWpn && _procWpn.spellIgnoreMrPct) || 0) + (typeof bossRelicIgnoreMrPct === 'function' ? bossRelicIgnoreMrPct(player) : 0) + (typeof rsGetSpellIgnoreMrPct === 'function' ? rsGetSpellIgnoreMrPct(player) : 0);
    if (_procIgnMr > 0) effMr = (typeof applySpellIgnoreMr === 'function') ? applySpellIgnoreMr(effMr, _procIgnMr) : Math.floor(effMr * (1 - Math.min(50, _procIgnMr) / 100));
    let mrFactor = mrMult(effMr);
    let _cm = elementCounterMult(sp.ele, t.e);   // ⚔️ 屬性剋制倍率 ×1.4(剋)/×0.6(被剋)/×1
    let d = Math.floor(core * mrFactor);
    // 🔧 魔導精通同屬性傷害×2 已移除(2026-07 用戶要求)
    d = Math.max(1, Math.floor(Math.max(1, d) * fragileMult(t) * _cm));
    d = Math.max(1, Math.floor(d * enhanceWpnFinalMult(en, player.eq.wpn && DB.items[player.eq.wpn.id])));   // 🔧 武器強化 +11~+20：最終傷害倍率（取代舊 (1+強化/20)·與一般武器一致）
    d = Math.max(1, Math.floor(d * rlFuryMult()));   // 🔮 紅獅5/5＋😡狂怒5/5 最終傷害
    if (player._polyDragonDmgPct > 0 && (typeof isDragonMob === 'function' ? isDragonMob(t) : (t.race || '') === '龍')) d = Math.max(1, Math.floor(d * (1 + player._polyDragonDmgPct / 100)));   // 🐉 v7.9.18 屠龍者變身：武器附魔對龍族同步增傷
    if (t.st && t.st.mrhalf > 0) t.st.mrhalf = 0;
    d = illusionMagicDmg(d, true, illusionRecoverMp !== false);   // 🔮 全體 spellProc 只在第一個目標回MP；5件仍逐目標生效
    t.curHp -= d;
    if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(t, d, 'magic');   // 🌅 巨大骷髏：spellProc 視為魔法
    t.justHit = (sp.ele && sp.ele !== 'none') ? sp.ele : 'magic';
    t._spellHurt = true;   // 🎬 v3.0.14 法術傷害→hurt(含頭目)
    mobWake(t);
    if(typeof playSpellFx === 'function') { try { playSpellFx(sp.skn, t); } catch(e){} }   // ⚡ v2.7.16 武器附魔施放(如克特之劍→極道落雷 15% proc)也疊法術特效
    if (sp.heal && d > 0) { player.hp = Math.min(player.mhp, player.hp + Math.floor(d * sp.heal)); }   // 🐉 寒冰鎖鏈劍·冰之地裂術：恢復造成傷害的指定比例 HP
    let glow = (sp.ele === 'fire') ? '#fca5a5;text-shadow:0 0 6px #dc2626'
             : (sp.ele === 'wind') ? '#67e8f9;text-shadow:0 0 6px #06b6d4'
             : (sp.ele === 'water') ? '#93c5fd;text-shadow:0 0 6px #2563eb'
             : (sp.ele === 'earth') ? '#fcd34d;text-shadow:0 0 6px #b45309'
             : '#d8b4fe;text-shadow:0 0 6px #a855f7';
    let counterTxt = (_cm > 1) ? ' <span class="text-emerald-300 font-bold">(剋屬性!)</span>' : (_cm < 1 ? ' <span class="text-rose-300 font-bold">(被剋!)</span>' : '');
    logCombat(`<span class="font-bold" style="color:${glow};">【${sp.skn}】</span>武器之力爆發，對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 ${d} 點${ELE_CN[sp.ele] || ''}屬性魔法傷害！${counterTxt}`, 'player-special');
    // ⚡ 固定機率附加異常狀態（電光衝擊→暈眩／水之矛→冰凍）：sp.status.pct% 自有擲骰，命中即套用（force 繞過魔抗命中判定，BOSS 免疫仍生效）
    if (t.curHp > 0 && sp.status && Math.random() * 100 < sp.status.pct) applyMobStatus(t, { kind: sp.status.kind, dur: sp.status.dur || 4, force: true }, sp.skn);
    // ⚡ v3.7.52 魔法命中型附加異常（審判落雷→麻痺）：不走固定機率，交由 applyMobStatus 內建 abnormalMagicHit 判定（BOSS_IMMUNE 亦先擋）
    if (t.curHp > 0 && sp.statusMagicHit) applyMobStatus(t, { kind: sp.statusMagicHit.kind, dur: sp.statusMagicHit.dur || 3 }, sp.skn);
    // 🔥 v3.7.52 煉獄火 burnDot：spellProc 命中後依魔法命中公式判定灼燒 DoT（走 _burnDot 通道·刷新覆蓋）
    if (t.curHp > 0 && sp.burnDot && abnormalMagicHit(t)) t._burnDot = { left: (sp.burnDot.dur || 6) * 10, dmg: sp.burnDot.dmg || 10, tick: (sp.burnDot.tick || 1) * 10 };
    if (t.curHp <= 0) {
        let realIdx = mapState.mobs.findIndex(m => m && m.uid === t.uid);
        if (realIdx !== -1) killMob(realIdx);
        return true;
    }
    return false;
}
function procWeaponSpell(t, sp, en) {
    if (sp.aoe) {
        // 🔧 地獄火：對敵方全體各自施放（每隻獨立計算魔防/剋屬性）。以 uid 快照避免 killMob 改動 mapState.mobs 索引造成漏算。
        let uids = mapState.mobs.filter(m => m && m.curHp > 0).map(m => m.uid);
        uids.forEach((uid, i) => { let mob = mapState.mobs.find(m => m && m.uid === uid && m.curHp > 0); if (mob) _procWeaponSpellHit(mob, sp, en, i === 0); });
        if (!state.ff) renderMobs();
        return;
    }
    if (!_procWeaponSpellHit(t, sp, en)) renderMobs();   // 擊殺時 killMob 已負責重繪
}

// ===== 🔧 蕾雅魔杖：一般攻擊命中時觸發「冰裂術」（必中、受魔法傷害影響；對冰凍目標額外傷害並碎冰，否則機率冰凍）=====
function laiaWandHitProc(t) {
    let inst = player.eq.wpn; let w = inst ? DB.items[inst.id] : null;
    if (!w || !w.meleeHitSpell || !t || t.curHp <= 0) return;
    let sp = w.meleeHitSpell; let en = capWpnEn(inst.en);
    let core = magicBaseDamage(roll(sp.dice[0], sp.dice[1]), player.d, sp.flat || 0, true) * weaponMagicDamageCoef(player.d, w, t, sp.ele);
    let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr;
    let _laiaIgnMr = ((w && w.spellIgnoreMrPct) || 0) + (typeof bossRelicIgnoreMrPct === 'function' ? bossRelicIgnoreMrPct(player) : 0) + (typeof rsGetSpellIgnoreMrPct === 'function' ? rsGetSpellIgnoreMrPct(player) : 0);
    if (_laiaIgnMr > 0) effMr = (typeof applySpellIgnoreMr === 'function') ? applySpellIgnoreMr(effMr, _laiaIgnMr) : Math.floor(effMr * (1 - Math.min(50, _laiaIgnMr) / 100));
    let mrFactor = mrMult(effMr);
    let wasFrozen = !!(t.st && t.st.freeze > 0);
    let d = Math.floor(core * mrFactor);
    d = Math.max(1, d);   // 武器 proc 的 ×(1+階級/10) 已由 weaponMagicDamageCoef 統一套用。
    if (wasFrozen) { d += (sp.shatter || 0); t.st.freeze = 0; }   // 冰凍目標：額外傷害並解除冰凍
    d = Math.max(1, Math.floor(Math.max(1, d) * fragileMult(t) * elementCounterMult(sp.ele, t.e)));   // ⚔️ 屬性剋制 ×1.4(剋)/×0.6(被剋)（取代舊 +6）
    d = Math.max(1, Math.floor(d * enhanceWpnFinalMult(en, w)));   // 🔧 武器強化 +11~+20：最終傷害倍率（取代舊 (1+強化/10)）
    d = Math.max(1, Math.floor(d * rlFuryMult()));   // 🔮 紅獅5/5＋😡狂怒5/5 最終傷害
    if (player._polyDragonDmgPct > 0 && (typeof isDragonMob === 'function' ? isDragonMob(t) : (t.race || '') === '龍')) d = Math.max(1, Math.floor(d * (1 + player._polyDragonDmgPct / 100)));   // 🐉 v7.9.18 屠龍者變身：冰裂術對龍族同步增傷
    if (t.st && t.st.mrhalf > 0) t.st.mrhalf = 0;
    t.curHp -= d; if (typeof terrorVisageOnDamage === 'function') terrorVisageOnDamage(t, d, 'magic'); t.justHit = sp.ele; t._spellHurt = true; mobWake(t);   // 🎬 v3.0.14 法術傷害→hurt(含頭目)；🌅 巨大骷髏：冰裂術視為魔法
    if(typeof playSpellFx === 'function') { try { playSpellFx(sp.skn || '冰裂術', t); } catch(e){} }   // ⚡ v2.7.16 蕾雅魔杖命中觸發也疊法術特效（未註冊者自動略過）
    logCombat(`<span class="font-bold" style="color:#93c5fd;text-shadow:0 0 6px #2563eb;">【${sp.skn || '冰裂術'}】</span>對 <span class="${getMobColor(t.lv)}">${t.n}</span> 造成 ${d} 點水屬性魔法傷害${wasFrozen ? '（冰碎!）' : ''}。`, 'player-special');
    if (t.curHp <= 0) { let ri = mapState.mobs.findIndex(x => x && x.uid === t.uid); if (ri !== -1) killMob(ri); return; }
    applyMobStatus(t, { kind: 'freeze', pbase: sp.freezePbase, dur: 6 }, sp.skn || '冰裂術');   // 機率冰凍目標
    if (!state.ff) renderMobs();
}

// 🔧 馴獸光環：場上有馴獸師(tamerAura)存活時，黑虎／地獄束縛犬(tamedByAura) 一般攻擊命中 +30
function tamerAuraHit(mob) {
    if (!mob || !mob.tamedByAura) return 0;
    if (typeof mapState === 'undefined' || !mapState.mobs) return 0;
    let hasTamer = mapState.mobs.some(m => m && m.curHp > 0 && !m._dead && m.tamerAura);
    return hasTamer ? 30 : 0;
}

// 🔧 屬性抗性 / ER 換算為有效百分比：≤50 時 1=1%；>50 時每 +5 才 +1%（例：55→51%、60→52%）
function effResistPct(v) {
    v = v || 0;
    if (v <= 50) return Math.max(0, v);
    return 50 + Math.floor((v - 50) / 5);
}
// 😡 狂怒 5/5 戰意比例：HP 每少 10% → 0.04（造傷+4%/受傷-4%），最多 0.20（HP≤50% 達上限）。未裝狂怒5→0。
function furyRageRatio() {
    if (!player || !player._setFury5) return 0;
    let miss = 1 - ((player.curHp != null ? player.curHp : player.hp) / Math.max(1, player.mhp));   // 🆕 v2.6.18：傭兵 getPhysicalDmg 換身路徑(會心一擊)讀 live curHp；真玩家無 curHp→退回 hp（不變·已 grep 確認 player 永無 curHp）
    return Math.min(0.20, Math.max(0, Math.floor(miss * 10 + 1e-9) * 0.04));   // +1e-9：吸收浮點誤差（如 1-0.9=0.0999…→floor 應得 1），確保「每少 10% 血」邊界正確
}
// 🔮 紅獅5/5(最終傷害×1.1) ＋ 😡 狂怒5/5(每少10%血造傷+4%·最多+20%) 的「玩家最終傷害」共用乘數（套用於所有原本掛 _setRedLion5 的點，無套裝時＝1.0）
function rlFuryMult() { return (player && player._setRedLion5 ? 1.1 : 1.0) * (1 + furyRageRatio()); }
// 🆕 v2.6.12 [傭兵能力補完 #5a] 傭兵版狂怒失血減傷比例（比照 furyRageRatio·用 ally.curHp/mhp）。
function allyFuryRageRatio(ally) {
    if (!ally || !ally._setFury5) return 0;
    let miss = 1 - ((ally.curHp || 0) / Math.max(1, ally.mhp || 1));
    return Math.min(0.20, Math.max(0, Math.floor(miss * 10 + 1e-9) * 0.04));
}
// 🆕 v2.6.18 [傭兵能力補完·中影響] 傭兵版最終傷害共用乘數＝🔴紅獅5(×1.1) × (1+😡狂怒5造傷)。對稱玩家 rlFuryMult()，套用於所有傭兵攻擊最終傷害輸出點（讀 ally.curHp·無套裝＝1.0）。
function allyRlFuryMult(ally) { return (ally && ally._setRedLion5 ? 1.1 : 1.0) * (1 + allyFuryRageRatio(ally)); }
// 🆕 v2.6.12 #5a 傭兵受擊減傷 buff/套裝乘數（比照玩家 _drMult 的 holy_barrier/dragonscion/fury5/guard3/guard5盾；聖結界由 #1a 維持·龍裔由 allyDragonAct 施HP技時授予·狂怒5為套裝旗標）。物理/魔法受擊共用。
function allyBuffDmgReduceMult(ally, mob, isMagic, isRanged) {
    let m = 1;
    if (ally && ally.buffs) {
        if (ally.buffs.sk_holy_barrier > 0) m *= 0.7;          // 聖結界：-30%
        if (typeof lrDmgTakenMult === 'function') m *= lrDmgTakenMult(ally, !!isMagic, !!isRanged);   // ⚔️👑 v5.4 天堂R 騎士榮耀／恩典庇護／帝國盔甲減傷
        if (typeof lrP9DmgTakenMult === 'function') m *= lrP9DmgTakenMult(ally);
        if (typeof lrP10DmgTakenMult === 'function') m *= lrP10DmgTakenMult(ally, mob || null, !!isMagic);
        if (ally.buffs.sk_set_dragonscion > 0) m *= 0.82;      // 🐉 龍血·龍裔：-18%
        if (ally.buffs.sk_set_guardian_shield > 0) m *= 0.75;  // 🛡️ 守護 5/5 席琳聖護盾：-25%
    }
    if (ally && ally._setGuard3) m *= 0.90;                    // 🛡️ 守護 3/5：承受全傷害 -10%
    if (ally && ally._setFury5) m *= (1 - allyFuryRageRatio(ally));   // 😡 狂怒 5/5：依失血最多 -20%
    return m;
}
// 🔮 幻覺套裝魔法傷害鉤子：「非自動攻擊法術」＝不能在攻擊技能下拉選單選擇的傷害來源。
//   canTrigger=true：立方(和諧/燃燒)、冰雪颶風/火牢 DoT、魔爆、spellProc、procSkill 等免費觸發魔法；false：一般傷害法術、共鳴與反射。
//   2件→每次法術事件回一次「Lv/10（至少 5）」MP（AOE 不逐目標回）；5件→每個目標再受一次同傷（以 ×2 實現·防遞迴）。
function illusionMagicDmg(dmg, canTrigger, recoverMp) {
    if (!player || dmg <= 0 || !canTrigger) return dmg;
    if (player._setIllusion2 && recoverMp !== false) { let r = Math.max(5, Math.floor((player.lv || 1) / 10)); player.mp = Math.min(player.mmp, player.mp + r); }   // 2件：每次法術事件回一次 max(5, Lv/10) MP
    if (player._setIllusion5) dmg = dmg * 2;   // 5件：符合條件的非自動攻擊法術傷害加倍（＝再受一次同傷）
    return dmg;
}

// 🏺 遺物 白螞蟻蛋殼：受到傷害時，對自身施展不消耗 MP 的初級治癒術（每 5 秒最多 1 次·物理/魔法受擊共用）
function _relicOnDamageHeal() {
    if (!player.d.onDmgHeal) return;
    if (state.ticks < (player._shellHealCd || 0)) return;
    let hsk = DB.skills[player.d.onDmgHeal]; if (!hsk || (!hsk.healDice && !hsk.classicHeal)) return;
    let amt = rollHealingSpell(hsk, player.d, player, player);
    player.hp = Math.min(player.mhp, player.hp + amt);
    player._shellHealCd = state.ticks + (player.d.onDmgHealCd || 5) * 10;   // 冷卻秒數（10 ticks/秒·白螞蟻蛋殼5秒/孵育螞蟻精華8秒）
    logCombat(`<span class="font-bold" style="color:#86efac;">【${player.d.onDmgHealName || '白螞蟻蛋殼'}】</span>受擊自癒，恢復 ${amt} 點 HP。`, 'heal');
    updateUI();
}
// 🏺 遺物 法師的護身短刀：受到傷害時 rate% 免費施放「自動攻擊技能設定(sel-atk-skill)」的傷害法術（不消耗 MP·物理/魔法受擊共用·玩家專用）。
function _relicOnHurtCast(mob) {
    let w = player.eq && player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
    if (!w || !w.castOnHurt) return;
    if (Math.random() * 100 >= (w.castOnHurt.rate || 0)) return;
    let el = (typeof document !== 'undefined') ? document.getElementById('sel-atk-skill') : null;
    let skId = el ? el.value : '';
    let sk = skId ? DB.skills[skId] : null;
    if (!sk || sk.dmgType === 'physical' || (!sk.dmgDice && !sk.multiDmg)) return;   // 只免費放傷害法術（物理技能不適用）
    let t = (typeof getTarget === 'function') ? getTarget() : null;
    if (!t || t.curHp <= 0) { t = (mob && mob.curHp > 0) ? mob : (mapState.mobs.filter(m => m && m.curHp > 0)[0] || null); }
    if (!t) return;
    let en = capWpnEn((player.eq.wpn && player.eq.wpn.en) || 0);
    logCombat(`<span class="font-bold" style="color:#c4b5fd;text-shadow:0 0 6px #7c3aed;">【護身短刀】</span>受擊反擊，免費施放 <span class="text-violet-300">${sk.n}</span>。`, 'player-special');
    procFreeMagicSkill(t, skId, en, false, w);
}
// 🏺 v3.1.76 傭兵版受擊自癒（傭兵吃遺物·物理/魔法受擊共用·每傭兵獨立冷卻 ally._shellHealCd·回復戰鬥HP curHp·可救回 <=0 血）
function _allyRelicOnDamageHeal(ally) {
    let _d = ally.d || {};
    if (!_d.onDmgHeal) return;
    if (state.ticks < (ally._shellHealCd || 0)) return;
    let hsk = DB.skills[_d.onDmgHeal]; if (!hsk || (!hsk.healDice && !hsk.classicHeal)) return;
    let amt = rollHealingSpell(hsk, _d, ally, ally);
    ally.curHp = Math.min(ally.mhp || 1, (ally.curHp || 0) + amt);
    ally._shellHealCd = state.ticks + (_d.onDmgHealCd || 5) * 10;
    logCombat(`<span class="font-bold" style="color:#86efac;">【${_d.onDmgHealName || '白螞蟻蛋殼'}】</span>協力·${ally._allyName} 受擊自癒，恢復 ${amt} 點 HP。`, 'heal', 'mercenary');
}
// 💥 遺物 爆彈花蕊（頭盔）：受到傷害時，對自己與全體敵人各造成 hurtExplode 點火屬性魔法傷害（受魔法傷害影響）。
//    自傷只扣 player.hp、不在此呼叫 killPlayer——由呼叫端既有死亡檢查統一結算（避免 loop 中 killMob 與玩家死亡交錯）。
function bombFlowerExplode(who) {
    let _w = who || player;   // 🩹 v3.1.76 傭兵吃遺物：可傳入傭兵（讀 ally.d·自傷扣 curHp）·未傳維持玩家
    if (!_w.d || !_w.d.hurtExplode) return;
    let base = _w.d.hurtExplode;
    let coef = 1 + 3 * (_w.d.magicDmg || 0) / 16;   // 受魔法傷害影響（同一般魔攻係數）
    let uids = mapState.mobs.filter(m => m && m.curHp > 0).map(m => m.uid);   // uid 快照·避免 killMob 改索引
    let hitAny = false;
    uids.forEach(function (uid) {
        let t = mapState.mobs.find(m => m && m.uid === uid && m.curHp > 0);
        if (!t) return;
        let effMr = (t.st && t.st.mrhalf > 0) ? (t.mr / 2) : t.mr;
        let dd = Math.floor(base * coef * mrMult(effMr)) - (t.dr || 0);
        dd = Math.max(1, Math.floor(Math.max(1, dd) * fragileMult(t) * elementCounterMult('fire', t.e)));
        if (t.st && t.st.mrhalf > 0) t.st.mrhalf = 0;
        t.curHp -= dd; t.justHit = 'fire'; mobWake(t);
        logCombat(`<span class="font-bold" style="color:#fca5a5;text-shadow:0 0 6px #dc2626;">【爆彈花蕊】</span>爆裂波及 <span class="${getMobColor(t.lv)}">${t.n}</span>，造成 ${dd} 點火屬性魔法傷害。`, 'player-special');
        if (t.curHp <= 0) { let ri = mapState.mobs.findIndex(m => m && m.uid === uid); if (ri !== -1) killMob(ri); }
        hitAny = true;
    });
    // 反噬屬於火屬性魔法傷害：玩家與傭兵皆套用自身 MR、火屬性抗性；不套用對敵剋制與物理 DR。
    let selfMrFactor = mrMult(_w.d.mr || 0);
    let selfFireFactor = Math.max(0, Math.min(1, 1 - effResistPct(_w.d.resFire || 0) / 100));
    let self = Math.max(1, Math.floor(base * coef * selfMrFactor * selfFireFactor));
    if (_w === player) { player.hp -= self; logCombat(`<span class="font-bold" style="color:#fca5a5;">【爆彈花蕊】</span>爆裂反噬，你受到 ${self} 點火屬性魔法傷害。`, 'player'); }
    else { _w.curHp -= self; logCombat(`<span class="font-bold" style="color:#fca5a5;">【爆彈花蕊】</span>爆裂反噬，協力·${_w._allyName} 受到 ${self} 點火屬性魔法傷害。`, 'enemy'); }   // 🩹 v3.1.76 傭兵自傷扣 curHp（倒地由呼叫端既有檢查結算）
    if (hitAny && !state.ff) renderMobs();
}
// 頭目狂暴：當前 HP 嚴格低於門檻時才生效；資料未設定時維持既有戰鬥數值。
function mobRageActive(mob) {
    let hpPct = Number(mob && mob.rageHpPct) || 0;
    return hpPct > 0 && mob.hp > 0 && mob.curHp < mob.hp * hpPct;
}
function mobRageHitBonus(mob) {
    let baseHit = (mob && mob.hit) || 0;
    return mobRageActive(mob) ? baseHit * (Number(mob.rageHitMult) || 1) : baseHit;
}
function mobRageDmgMult(mob) {
    return mobRageActive(mob) ? (Number(mob.rageDmgMult) || 1) : 1;
}

// ===== 🌅 牛鬼之子的黑戒 statusHealHp：受到異常狀態影響時恢復 N HP =====
//  玩家「中招」無統一入口（狀態賦值散落 applyMobMagic 各分支＋enemyPhysicalAttack 的暈眩/onHitPoison）→ 用「進入前快照 / 離開後比對」包裝兩個函式：
//  快照記下當下 >0 的狀態鍵，函式跑完後出現「新轉正的鍵」＝本次中招 → 恢復裝備上 statusHealHp 總和（一次中招只觸發一次；刷新既有狀態不觸發）。
let _statusHealDepth = 0;   // 🌅 審查修：巢狀 wrapper 守衛——applyMobMagic(extra_attack 等) 內層又呼叫被包裝的 enemyPhysicalAttack 時，只有最外層比對補血（防一次中招 +50×2）
function equippedStatusHealAmount(entity) {
    if (!entity) return 0;
    if (entity.d && Number.isFinite(entity.d.statusHealHp)) return entity.d.statusHealHp;
    let heal = 0;
    if (entity.eq) for (let k in entity.eq) { let it = entity.eq[k], def = it && DB.items[it.id]; if (def && def.statusHealHp) heal += def.statusHealHp; }
    return heal;
}
function statusHealTimerKey(key) {
    return !/(?:Dmg|Tick)$/.test(key) && key !== 'armorBreakPct' && key !== 'blindVal';
}
function _playerStatusSnap() {
    if (!player || !player.statuses || !(equippedStatusHealAmount(player) > 0)) return null;
    let s = {}; for (let k in player.statuses) if (statusHealTimerKey(k) && player.statuses[k] > 0) s[k] = 1;
    return s;
}
function _statusInflictHeal(beforeKeys) {
    if (!beforeKeys || !player || !player.statuses || player.dead) return;
    let heal = equippedStatusHealAmount(player);
    if (!heal) return;
    for (let k in player.statuses) {
        if (statusHealTimerKey(k) && player.statuses[k] > 0 && !beforeKeys[k]) {
            player.hp = Math.min(player.mhp, player.hp + heal);
            logCombat(`<span class="text-emerald-300 font-bold">【異常回復】</span>異常狀態激發生機，恢復了 ${heal} 點 HP。`, 'heal');
            return;
        }
    }
}
// 🥋 反擊屏障・借力打力：估算敵方一次攻擊的基礎攻擊力（迴避/未命中時沒有實際傷害可借，用這個代入公式）
function mobAtkPowerEstimate(mob) {
    if (!mob || !mob.dmg) return 1;
    return Math.max(1, roll(mob.dmg[0] || 1, mob.dmg[1] || 1) + (mob.db || 0));
}
function enemyPhysicalAttack(mob, idx, stunChance = 0, atkDmg = null, atkDb = null, isBasicAttack = false) {
    if (bindMobBlockedVs(mob, player)) return;   // 🕸️ v3.7.75 束縛：被束縛的怪物搆不到裝備遠距離武器的玩家（連擊技也走這裡→一併落空）
    let _snap = _playerStatusSnap(); _statusHealDepth++;
    try { return _enemyPhysicalAttackInner(mob, idx, stunChance, atkDmg, atkDb, isBasicAttack); }
    finally { _statusHealDepth--; if (_statusHealDepth === 0) _statusInflictHeal(_snap); }
}
function corrosiveJellySkinOnBasicHit(mob, defender) {
    if (!mob || !defender || !defender.d || !defender.d.corrosiveJellySkin) return false;
    let before = Math.max(0, Number(mob._corrosiveJellyAtkDown) || 0);
    let after = Math.min(15, before + 3);
    if (after <= before) return false;
    mob._corrosiveJellyAtkDown = after;
    return true;
}
function _enemyPhysicalAttackInner(mob, idx, stunChance = 0, atkDmg = null, atkDb = null, isBasicAttack = false) {   // atkDmg/atkDb：連擊技覆寫骰子/加值（如鐮刀劍氣斬 9×3D70+99，與一般攻擊不同）
    if(player.dead) return;
    if(inAbsBarrier()) return;   // 🛡️ 絕對屏障：不受任何傷害（敵方一般/連擊攻擊完全無效，亦不觸發反擊）
    if(!mob || mob.curHp <= 0) return;   // 🔧 攻擊者已死亡（如連擊中被反擊/居合反殺）：死怪不得繼續攻擊
    if (typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'attack');   // 🎞️ 序列幀：攻擊動作（有 attack_*.png 幀才會播·登場/技能鎖定播放中會被忽略·見 js/09）
    mob._facePartyKey = 'P';   // 🧭 只記錄隊伍位置鍵；避免 mob→player 與 player→mob 形成循環參照
    delete mob._faceTgt;
    // 🗼 沉睡：必定被命中、無法迴避，受擊後立即清醒
    let _asleep = !!(player.statuses && player.statuses.sleep > 0);
    // 👑 v5.9 王族第二神話《征服者》：受近戰攻擊 22% 完全閃避並發動 2.2× 征服者反擊＋25% 暈眩 2 秒（CD 2 秒）
    if (!mob.magicMelee && !_asleep && typeof lrTryConquerorDodgeCounter === 'function' && lrTryConquerorDodgeCounter(mob, idx)) {
        return;
    }
    // ✨ v6.0 妖精第二神話《幻視傳送》：受物理攻擊 25% 完全閃避並反擊 2.2× 必爆穿透打擊（CD 3 秒）
    if (!mob.magicMelee && !_asleep && typeof lrTryVisionTeleportDodge === 'function' && lrTryVisionTeleportDodge(mob, idx)) {
        return;
    }
    // 🔧 暗隱術：100% 迴避一次物理攻擊（迴避後失效並進入 5 秒冷卻）；否則依 ER 有效迴避率判定
    let _stealthDodge = !!(player.buffs && player.buffs.sk_dark_stealth > 0);
    let _titanEr = (player.skills.includes('sk_warrior_titan_bullet') && player.hp < player.mhp * titanThreshold()) ? 50 : 0;   // ⚔️ 泰坦：子彈：HP<40%(反彈精通 80%) 時 ER+50（即時判定，不入 recomputeStats）
    if (!mob.magicMelee && !_asleep && !(player.d && player.d.noEvade && !_stealthDodge) && (_stealthDodge || roll(1, 100) <= Math.min(60, effResistPct(player.d.er + _titanEr)))) {   // 😤 magicMelee(白目幻術士)：一般攻擊視為魔法·必定命中不可迴避   // 🏺 笨重的鋼鐵石盾 noEvade：無法迴避（暗隱術 100% 迴避不受限）；🎯 v4.59 實戰總迴避率硬封頂 60%
        logCombat(`${player.name || '你'} 成功迴避攻擊。`, 'evade');
        // ✦ 林德拜爾的風屬性斗篷【疾風殘影】：迴避成功立刻斬出風刃反擊並獲得 3 秒攻速+25%、爆擊率+15%
        if (!player.dead && typeof hasBossPower === 'function' && hasBossPower(player, 'lindvior_gale')) {
            player._lindviorGaleUntil = state.ticks + 30;
            calcStats();
            if (mob && mob.curHp > 0 && !mob._dead) {
                let _lgDmg = Math.max(60, Math.floor((((player.d && player.d.dex) || 10) + ((player.d && player.d.str) || 10)) * 5));
                _lgDmg = Math.max(1, Math.floor(_lgDmg * elementCounterMult('wind', mob.e) * fragileMult(mob)));
                mob.curHp -= _lgDmg; mob.justHit = 'wind'; mobWake(mob);
                logCombat(`<span class="font-bold text-emerald-300">✦【疾風殘影】</span>迴避反斬風刃命中 <span class="${getMobColor(mob.lv)}">${mob.n}</span>，造成 ${_lgDmg} 點風傷！（攻速+25%、爆擊率+15%，3秒）`, 'player-special');
                if (mob.curHp <= 0) {
                    let ri = mapState.mobs.findIndex(x => x && x.uid === mob.uid && !x._dead);
                    if (ri !== -1) killMob(ri);
                }
            }
        }
        if (hasMastery('d_evade')) { let _s = player._darkEvadeStack || 0; player._darkEvadeStack = 0; if (player.d) player.d.er -= _s; player._darkEvadeSure = true; player._darkEvadeCrit = true; }   // 🔧 迴避精通：清空累積ER，下次一般攻擊必中且必爆
        // 🔧 暗隱術：消耗該次 100% 迴避後失效，並進入 5 秒冷卻（v6.0 刺客 2 層/3 秒/必爆×1.45、突擊 +18% 攻速/+10 近傷）
        if (_stealthDodge) {
            if (typeof lrOnDarkStealthDodge === 'function') {
                lrOnDarkStealthDodge();
            } else {
                player.buffs.sk_dark_stealth = 0; player._darkStealthCd = state.ticks + 50; calcStats();
                logCombat('<span class="text-fuchsia-300">暗影隱蔽消散了。</span>', 'magic');
            }
        }
        // 武士刀居合：無「真盾牌」（臂甲可發動）且敵人攻擊被迴避時，50% 對攻擊者打一次必定命中的一般攻擊（🏅 反擊精通：100%）
        if (!player.dead && (!player.eq.shield || _isArmguard(player.eq.shield)) && mob.curHp > 0 && player.eq.wpn && getWeaponTags(player.eq.wpn.id).includes('武士刀') && (hasMastery('k_counter') || Math.random() < 0.50)) {
            procIai(mob);
        }
        // 🥋 反擊屏障・借力打力：屏障開啟時，單手劍/雙手武器裝備者「迴避成功」也能反擊（原本只有武士刀居合有迴避觸發）
        if (!player.dead && player.buffs.sk_counter_barrier > 0 && mob.curHp > 0 && player.eq.wpn && (getWeaponTags(player.eq.wpn.id).includes('單手劍') || DB.items[player.eq.wpn.id].w2h) && !getWeaponTags(player.eq.wpn.id).includes('武士刀') && (hasMastery('k_counter') || Math.random() < (0.50 + ((typeof lrCounterBarrierParams === 'function') ? lrCounterBarrierParams(player).bonusRate : 0)))) {
            procCounter(mob, mobAtkPowerEstimate(mob));   // 迴避時沒有實際傷害可借，用敵方攻擊力估算值代入
        }
        if (!player.dead) { _combatSrc = 'mercenary'; allyReactIai(mob); _combatSrc = null; }   // 🔧 傭兵居合：判定主玩家迴避成功
        return;
    }

    // 🔧 迴避精通：未觸發迴避（受到敵人攻擊）→ 累積 ER+1，提高下次迴避機率，直到觸發迴避才清空
    if (hasMastery('d_evade')) { player._darkEvadeStack = (player._darkEvadeStack || 0) + 1; if (player.d) player.d.er += 1; }

    let st = mob.st || newMobStatus();
    if (st.terror > 0 && !_asleep && Math.random() < 0.90) { logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 陷入恐懼，攻擊落空。`, 'miss'); return; }   // 🐉 恐懼無助：90% 攻擊落空
    let mobHitBonus = ((typeof egMobHasAffix === 'function' && egMobHasAffix(mob, 'thunder_swift')) ? 18 : 0) + mobRageHitBonus(mob) - (st.blindVal || 0) - (st.weaken > 0 ? 2 : 0) - (st.disease > 0 ? 4 : 0) - (typeof lrMobHitPenalty === 'function' ? lrMobHitPenalty(mob) : 0) - (typeof lrP9MobHitPenalty === 'function' ? lrP9MobHitPenalty(mob) : 0) - (typeof lrP10MobHitPenalty === 'function' ? lrP10MobHitPenalty(mob) : 0) + ((mob._siegeHitEnd > state.ticks) ? 2 : 0) + tamerAuraHit(mob);   // 暴風神射：額外命中+2；🔧 馴獸光環；頭目狂暴倍率只放大自身 hit；👑 王者威壓／精靈打擊／暗黑盲咒降命中
    let rawHitValue = mob.lv + mobHitBonus - player.lv + (player.d.ac - teamAcBonus(player)) + ((player.statuses && player.statuses.disease > 0) ? 8 : 0);   // 🌟 v3.0.99 傭兵提供的大地祝福/高崙 全隊AC-（排除玩家自身·其自身已計入 player.d.ac）；🌅 疾病：玩家 AC +8（更易被命中）
    let hitValue = stretchHitValue(rawHitValue);
    
    let rollHit = roll(1, 20);
    let hit = false, heavy = false;

    if (rollHit === 20) { hit = true; heavy = true; }
    else if (rollHit !== 1 && hitValue >= rollHit) hit = true;
    if (_asleep) hit = true;   // 🗼 沉睡：必定命中

    if (hit) {
        // 🏺 十字墓碑盾：僅在不死族物理攻擊實際命中後觸發，未命中不消耗冷卻。
        if (mob.un) {
            let _tsd = (player.eq && player.eq.shield) ? DB.items[player.eq.shield.id] : null;
            let _rsUi = (typeof rsGetUndeadImmune === 'function') ? rsGetUndeadImmune(player) : null;
            let _uiCfg = (_tsd && _tsd.undeadImmune) || _rsUi;
            if (_uiCfg && (player._tombImmuneAt || 0) <= state.ticks && (!_uiCfg.rate || Math.random() * 100 < _uiCfg.rate)) {
                player._tombImmuneAt = state.ticks + (_uiCfg.cdSec || 5) * 10;
                logCombat(`<span class="font-bold" style="color:#e7d2a7;">【${(_tsd && _tsd.undeadImmune ? _tsd.n : '十字墓碑盾遺物石')}】</span>十字聖印閃耀，<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的攻擊被完全無效化！`, 'player-special');
                return;
            }
        }
        // 大地屏障：免疫一般攻擊傷害，並觸發【地裂反震】反彈無視硬皮地屬性傷害
        if(player.buffs.sk_elf_earthshield > 0) {
            let _esDmg = Math.max(20, Math.floor((player.mhp || 0) * 0.05 + Math.max(0, 10 - (player.d ? player.d.ac : 10)) * 4));
            _esDmg = Math.max(1, Math.floor(_esDmg * elementCounterMult('earth', mob.e) * fragileMult(mob)));
            mob.curHp -= _esDmg; mob.justHit = 'earth'; mobWake(mob);
            logCombat(`大地屏障抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的攻擊，並觸發<span class="font-bold text-amber-300">【地裂反震】</span>造成 ${_esDmg} 點地屬性反傷！`, 'player-special');
            if (mob.curHp <= 0) killMob(idx);
            return;
        }
        // 🏺 v3.1.77 稽核中#9 火熱愛意：火屬性怪物的一般攻擊也免疫（原僅攔火法術·與魔法路徑共用 10 秒節流 _fireNullCd；灼燒等持續傷害不在免疫範圍）
        if (mob.e === 'fire' && player.d.fireNullify && state.ticks >= (player._fireNullCd || 0)) {
            player._fireNullCd = state.ticks + 100;
            logCombat(`<span class="font-bold" style="color:#fca5a5;">【火焰化解】</span>你化解了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的火屬性攻擊。`, 'magic');
            return;
        }
        let diceCount = (atkDmg ? atkDmg[0] : mob.dmg[0]) || 1;
        let diceSides = (atkDmg ? atkDmg[1] : mob.dmg[1]) || 1;
        let baseWeaponDmg = heavy ? (diceCount * diceSides) : roll(diceCount, diceSides);
        let dmgBonus = (atkDb != null ? atkDb : (mob.db || 0)) - (isBasicAttack ? Math.max(0, Number(mob._corrosiveJellyAtkDown) || 0) : 0) - (st.weaken > 0 ? 4 : 0) - (st.broken > 0 ? 2 : 0) - ((st.confuse > 0 || st.panic > 0) ? 10 : 0) - (st.doom > 0 ? 20 : 0) + ((mob._siegeDmgEnd > state.ticks) ? 4 : 0);   // 暴風神射：額外傷害+4；🔮 混亂/恐慌：一般攻擊傷害-10；🐉 驚悚死神：一般攻擊傷害-20
        let totalDmg = baseWeaponDmg + dmgBonus;
        totalDmg = Math.floor(totalDmg * (typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1));   // 🔮 席琳/恩賜統一平滑倍率（複合上限 3.5×）

        let resFactor = 1.0;
        if(mob.e === 'fire' && player.d.resFire) resFactor -= effResistPct(player.d.resFire)/100;
        if(mob.e === 'water' && player.d.resWater) resFactor -= effResistPct(player.d.resWater)/100;
        if(mob.e === 'earth' && player.d.resEarth) resFactor -= effResistPct(player.d.resEarth)/100;
        if(mob.e === 'wind' && player.d.resWind) resFactor -= effResistPct(player.d.resWind)/100;

        resFactor = Math.max(0, Math.min(1, resFactor));
        totalDmg = Math.floor(totalDmg * resFactor);
        if (player.d.wearerEle && mob.e && mob.e !== 'none') totalDmg = Math.max(1, Math.floor(totalDmg * elementCounterMult(mob.e, player.d.wearerEle)));   // 🏺 遺物 火焰/寒冷化身：裝備者化屬性→受剋屬性一般攻擊傷害↑(×1.4)、受剋制屬性傷害↓(×0.6)

        // 隨機減免：騎士 (10-AC)/2；妖精/黑暗妖精/龍騎士/戰士 (10-AC)/3；幻術士 (10-AC)/4；王族/法師等 (10-AC)/5
        // 🔧 v2.6.64：取值範圍由「0 ~ (10-AC)/Y」改為「(10-AC)/3Y ~ (10-AC)/Y」（下限=上限的1/3）
        let rndDrMax = 0;
        let acGap = Math.max(0, 10 - (player.d.ac - teamAcBonus(player)));   // 🌟 v3.0.99 傭兵團隊AC光環（隨機減傷上限亦提高）
        if (player.cls === 'knight')         rndDrMax = Math.floor(acGap / 2);
        else if (player.cls === 'elf')       rndDrMax = Math.floor(acGap / 3);
        else if (player.cls === 'dark')      rndDrMax = Math.floor(acGap / 3);   // 🔧 黑暗妖精：(10-AC)/3（同妖精）
        else if (player.cls === 'dragon')    rndDrMax = Math.floor(acGap / 3);   // 🐉 龍騎士：(10-AC)/3
        else if (player.cls === 'warrior')   rndDrMax = Math.floor(acGap / 3);   // ⚔️ 戰士：(10-AC)/3
        else if (player.cls === 'fencer')    rndDrMax = Math.floor(acGap / 3);   // ⚔️ 劍士：(10-AC)/3
        else if (player.cls === 'illusion')  rndDrMax = Math.floor(acGap / 4);   // 🔮 幻術士：(10-AC)/4
        else                                 rndDrMax = Math.floor(acGap / 5);   // 👑 王族／法師等：(10-AC)/5
        rndDrMax = Math.max(0, rndDrMax);
        let rndDrMin = Math.floor(rndDrMax / 3);   // floor(floor(x/Y)/3)===floor(x/3Y)
        let randomDr = rndDrMin + Math.floor(Math.random() * (rndDrMax - rndDrMin + 1));

        totalDmg -= player.d.dr; // 傷害減免（已含增幅防禦）
        totalDmg -= randomDr;    // 隨機減免
        totalDmg -= stoneEssenceDr();   // 🏺 v3.6.44 石化魔法的精髓：石化精髓 buff 期間傷害減免 +50
        if ((player._hardSkinPool || 0) > 0) { totalDmg -= 2; player._hardSkinPool--; }   // 🏺 v3.6.44 守護獸的難題：有硬皮值時受到一般攻擊傷害 -2 並消耗 1 點（每5秒回1·上限20·js/03 tick）
        // 🔧 百分比受傷「增加」效果（冰凍/破壞盔甲）：仍各自相乘
        if(player.statuses.freeze > 0) {
            totalDmg = Math.floor(totalDmg * 1.5);                              // 冰凍中：受到物理傷害 +50%
            player.statuses.freeze = Math.max(0, player.statuses.freeze - 10); // 並使冰凍剩餘時間 -1 秒(10 ticks)
        }
        if(player.statuses.armorBreak > 0) totalDmg = Math.floor(totalDmg * (1 + (player.statuses.armorBreakPct || 50) / 100));   // 破壞盔甲：一般攻擊受傷 +50%（😤 v3.6.20 %數參數化·二模板黑妖 58%·armorBreakPct 施放時寫入）
        // 🔧 百分比受傷「減免」統一乘算（多層疊加採乘算：例 鐵衛20%×聖結界30%＝1−0.8×0.7＝44%，非相加 50%）
        { let _drMult = 1.0;
          if (player._setIron3) _drMult *= 0.8;                          // 🔮 鐵衛 3/5：-20%
          if (player.buffs.sk_holy_barrier > 0) _drMult *= 0.7;          // 聖結界：-30%
          if (player.buffs.sk_set_dragonscion > 0) _drMult *= 0.82;      // 🐉 龍血·龍裔：-18%
          if (player._setGuard3) _drMult *= 0.90;                        // 🛡️ 守護 3/5：承受全傷害 -10%
          if (player.buffs.sk_set_guardian_shield > 0) _drMult *= 0.75;  // 🛡️ 守護 5/5 席琳聖護盾：-25%
          if (player._setFury5) _drMult *= (1 - furyRageRatio());        // 😡 狂怒 5/5：依失血最多 -20%
          _drMult *= avatarSelfDmgReduceMult(player);                    // 🔮 v3.4.45 化身（單體）：自身持有→受傷 -3%
          if (heavy && player.d.crushDr > 0) _drMult *= (1 - Math.min(80, player.d.crushDr) / 100);   // 🏺 遺物 妖魔的兜襠布：受到重擊(敵人骰20)時傷害 -crushDr%（上限 80%）
          if (player.d.physDrGated > 0 && state.ticks >= (player._physDrCd || 0)) { _drMult *= (1 - Math.min(90, player.d.physDrGated) / 100); player._physDrCd = state.ticks + 30; }   // 🐍 祭祀儀式陶罐：受一般攻擊傷害 -physDrGated%，每 3 秒(30 ticks)最多觸發 1 次
          if (typeof bossRelicDmgTakenMult === 'function') _drMult *= bossRelicDmgTakenMult(player);   // ✦ 方案 A+C：王魂共鳴／白骨不屈／軍王結界減傷
          if (mob && mob.ranged && player.skills && player.skills.includes('sk_fencer_inf_bullet')) _drMult *= 0.88;   // ⚔️ 劍士【無限：子彈】：承受遠距物理傷害 -12%
          if (mob && (mob._requiemUntil || 0) > state.ticks) _drMult *= 0.85;                                          // ⚔️ 劍士【挽歌】詛咒：目標攻擊力 -15%
          if (typeof lrDmgTakenMult === 'function') _drMult *= lrDmgTakenMult(player, false, !!(mob && mob.ranged));   // ⚔️👑🏹🔮🗡️🌀 v5.4~v5.6 天堂R 減傷（含梅比烏斯遠距減免）
          if (typeof lrP9DmgTakenMult === 'function') _drMult *= lrP9DmgTakenMult(player);   // 🏹 v6.3 燃燒之箭／魔法之盾承傷減免
          if (typeof lrP10DmgTakenMult === 'function') _drMult *= lrP10DmgTakenMult(player, mob, false);   // ✨ v7.1 Phase 10 援護盟友／高崙／變形虛化／甦生護體減免
          if (typeof rsGetDmgTakenMult === 'function') _drMult *= rsGetDmgTakenMult(player); // 💎 v7.0 遺物石專屬減傷（種族減傷由下方 raceDrMult 單點乘算）
          if (player.d && player.d.overConDrPct > 0) _drMult *= (1 - player.d.overConDrPct / 100);   // 🎯 v4.59 體質 101~500 超越紅利：承傷 -1%/10點（上限 -40%）
          _drMult = Math.max(0.30, _drMult);   // 🎯 v4.59 全系統百分比承傷減免硬封頂 70%（至少承受 30% 傷害，杜絕準無敵）
          totalDmg = Math.max(0, Math.floor(totalDmg * _drMult)); }

        // 常駐被動：看破（敵人版）— 命中時依機率造成兩倍傷害（5 + 等級/10 %）
        let mobInsightPrefix = '';
        if((mob.seeInsight || mob.siegeInsight) && !player.classicMode) {   // 🎮 經典模式：移除敵人看破（阿頓/鋼鐵阿頓/依詩蒂等血盟敵人·與經典停用玩家/傭兵看破/殺戮一致）
            let insightRate = Math.min(15, 5 + Math.floor((mob.lv || 1) / 10));
            if(Math.random() * 100 < insightRate) {
                totalDmg *= 2;
                mobInsightPrefix = `<span class="text-fuchsia-300 font-bold">【看破】${mob.n}看穿了你的破綻！</span> `;
            }
        }
        // 常駐被動：雙重破壞（闇影格立特）— 命中時依機率造成兩倍最終傷害（基底 ddBase%·預設5，50級 +1%，之後每5級再+1%）
        // 😤 v3.6.20 ddBase 參數化：二模板黑妖 ddBase 20 → 20%/50級21%/每5級+1%；未標示者維持原 5%/6% 曲線。
        if(mob.doubleDestroy) {
            let _ddB = mob.ddBase || 5;
            let ddRate = (mob.lv >= 50) ? (_ddB + 1 + Math.floor((mob.lv - 50) / 5)) : _ddB;
            if(Math.random() * 100 < ddRate) {
                totalDmg *= 2;
                mobInsightPrefix += `<span class="text-fuchsia-400 font-bold">【雙重破壞】${mob.n}撕裂了你的防禦！</span> `;
            }
        }
        // 🌑 雙刀暴擊（死亡）：一般攻擊依固定機率造成兩倍傷害（常駐被動）
        if(mob.atkDoubleChance && Math.random() < mob.atkDoubleChance) {
            totalDmg *= 2;
            mobInsightPrefix += `<span class="text-rose-400 font-bold">【雙刀暴擊】${mob.n}的雙刀撕裂了你！</span> `;
        }

        // 盾牌格檔：受到傷害減少50%。發動率＝受重擊時為盾牌格檔值＋遺物石格檔（總上限 35%）；非重擊為 30%；🏅 騎士生存精通額外 +20%
        let blocked = false;
        let blockReduced = 0;
        let _lancePair = player.eq.shield && player.eq.shield.id === 'relic_guard_towershield' && player.eq.wpn && player.eq.wpn.id === 'relic_bk_lance';   // 🏺 v3.5.27 黑騎士的精銳長槍＋漆黑塔盾：格檔100%（重擊/非重擊皆同）·經典模式亦可觸發
        let _rsBlock = (!player.classicMode && player.d && player.d.block > 0) ? Math.min(35, player.d.block) : 0;
        if((player.eq.shield || _rsBlock > 0) && (!player.classicMode || _lancePair)) {   // 🎮 經典模式：盾牌與遺物石格檔停用（長槍＋塔盾成對＝例外放行）
            let _sh = player.eq.shield ? DB.items[player.eq.shield.id] : null;
            let _baseBlock = ((_sh && _sh.block) ? _sh.block : 0) + _rsBlock;
            let _blockChance = _lancePair ? 100 : (_baseBlock > 0 ? Math.min(100, (heavy ? _baseBlock : _baseBlock * 0.3)) : 0);
            if (!_lancePair && player.eq.shield && player.cls === 'knight' && player.mastery === 'k_survive') _blockChance = Math.min(100, _blockChance + 20);
            if(_blockChance > 0 && Math.random() * 100 < _blockChance) { let _before = totalDmg; totalDmg = Math.floor(totalDmg * 0.5); blockReduced = _before - totalDmg; blocked = true; }
        }

        totalDmg = Math.floor(totalDmg * mobRageDmgMult(mob) * (typeof egMobOutgoingDmgMult === 'function' ? egMobOutgoingDmgMult(mob) : 1));   // 🔥 狂暴／霸主狂化
        if (isBasicAttack && typeof ironGuardTauntWeakensAttack === 'function' && ironGuardTauntWeakensAttack(mob)) totalDmg = Math.floor(totalDmg * 0.88);   // 🔮 鐵衛 5/5：受嘲諷目標的一般攻擊與技能傷害 -12%
        totalDmg = Math.max(1, totalDmg);
        totalDmg = Math.floor(totalDmg * riftDamageMult());   // 🌀 時空裂痕 30 分後每分鐘 +20% 怪物攻擊力
        totalDmg = Math.max(0, Math.floor(totalDmg * raceDrMult(player, mob)));   // 🏺 v3.7.52 隨從的護身斗篷：受拉斯塔巴德敵人傷害 -20%（物理）
        totalDmg = Math.max(0, Math.floor(totalDmg * antHelperDrMult()));   // 🐉 v3.7.57 助戰者「護衛」減免（物理）
        totalDmg = dollDamageReduced(totalDmg);   // 🪆 魔法娃娃：受傷機率傷害減免（史巴托/巫妖）
        totalDmg = shieldDmgReduceProc(player, totalDmg);   // 🌑 v3.3.33 反叛者的盾牌：受傷 1%(+2%/強化) 機率傷害 -50（物理）
        // 🏺 v3.1.80 魅魔女皇的誘惑：受到一般攻擊時 dmgReflect% 機率使攻擊者受到相同傷害，自身免疫此次傷害
        if (player.d.dmgReflect > 0 && totalDmg > 0 && mob && mob.curHp > 0 && Math.random() * 100 < player.d.dmgReflect) {
            let _rf = Math.max(1, Math.floor(totalDmg * fragileMult(mob)));
            mob.curHp -= _rf; mob.justHit = 'magic'; mobWake(mob);
            logCombat(`<span class="font-bold" style="color:#f0abfc;text-shadow:0 0 6px #d946ef;">【魅魔女皇的誘惑】</span>魅惑反噬！<span class="${getMobColor(mob.lv)}">${mob.n}</span> 承受了 ${_rf} 點傷害，你免疫了此次攻擊。`, 'magic');
            if (mob.curHp <= 0) killMob(idx);
            updateUI();
            return;
        }
        totalDmg = _bossRelicLichManaShield(totalDmg);   // ✦ 巫妖魂匣：由 MP 吸收 25% 傷害
        if (typeof lrApplyManaShield === 'function') totalDmg = lrApplyManaShield(totalDmg);   // 🏹 v5.5 天堂R 妖精【魔力護盾】瀕危 MP 代償吸收傷害
        if (typeof lrApplyHolyDefenseShield === 'function') totalDmg = lrApplyHolyDefenseShield(totalDmg);   // 🔮 v6.3 法師【神聖防禦】固定護盾吸收傷害
        if (typeof rsApplyOverhealShield === 'function') totalDmg = rsApplyOverhealShield(player, totalDmg);   // 🫧 v7.5 血盾壁壘／溢補護盾優先吸收物理傷害
        // ⚔️ 劍士「悖論／悖論：崩裂／悖論：免疫」見切減傷（18%／悖論精通 32%，崩裂 +8%，悖論：免疫再 +10%）
        let _fencerParadox = false;
        let _hasParadoxCrack = !!(player.skills && player.skills.includes('sk_fencer_paradox_crack'));
        let _hasParadoxImmune = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_fencer_paradox_immune');
        let _paradoxRate = (hasMastery('f_paradox') ? 0.32 : 0.18) + (_hasParadoxCrack ? 0.08 : 0) + (_hasParadoxImmune ? 0.10 : 0);
        if (player.skills.includes('sk_fencer_paradox') && totalDmg > 0 && mob && mob.curHp > 0 && Math.random() < _paradoxRate) {
            totalDmg = Math.max(1, Math.floor(totalDmg * 0.5));
            _fencerParadox = true;
        }
        if (totalDmg > 0 && typeof petIronGuardShareDamage === 'function') totalDmg = petIronGuardShareDamage(totalDmg, false);   // 🐻 寵物血統【鐵壁護衛】：單體物理分攤 12% 給存活坦寵
        player.hp -= totalDmg;
        if (isBasicAttack && typeof egOnMobDealHit === 'function') egOnMobDealHit(mob, player, totalDmg);
        if (typeof triggerShilenGuardianShield === 'function') triggerShilenGuardianShield(player, false);
        // ⚔️ 劍士「生存：生命」危急自癒（HP<45% 回 12%；神話《劍士的加護》HP<55% 回 18%，冷卻 12s／悖論精通 8s）
        let _hasFencerBless = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_fencer_blessing');
        if (player.buffs.sk_fencer_survival > 0 && player.hp > 0 && player.hp < player.mhp * (_hasFencerBless ? 0.55 : 0.45) && state.ticks >= (player._fencerSurvCd || 0)) {
            let _sh = Math.max(1, Math.floor(player.mhp * (_hasFencerBless ? 0.18 : 0.12)));
            player.hp = Math.min(player.mhp, player.hp + _sh);
            player._fencerSurvCd = state.ticks + (hasMastery('f_paradox') ? 80 : 120);
            if (typeof playSelfFx === 'function') { try { playSelfFx(_hasFencerBless ? '劍士的加護' : '劍士血魂'); } catch(e){} }
            logCombat(`<span class="font-bold text-emerald-300">【生存：生命${_hasFencerBless ? '・劍士的加護' : ''}】</span>激發生機護體，緊急回復 ${_sh} 點 HP！`, 'heal');
        }
        if (totalDmg > 0) _bossRelicArmorOnHurt(mob, totalDmg, true);   // ✦ 方案 A 防具／飾品受擊觸發
        if (isBasicAttack && totalDmg > 0) corrosiveJellySkinOnBasicHit(mob, player);
        // 🏺 v3.7.20 長老的黑曜水晶球（crushTornado）：被重擊時 → 對敵方全體施放龍捲風（procFreeMagicSkill target:'all' 自動掃全場·免費施放）
        if (heavy && player.hp > 0 && player.eq && player.eq.shield) {
            let _ctd = DB.items[player.eq.shield.id];
            if (_ctd && _ctd.crushTornado) {
                logCombat(`<span class="font-bold" style="color:#86efac;text-shadow:0 0 6px #16a34a;">【${_ctd.n}】</span>球心風暴掙脫束縛，龍捲風席捲敵陣！`, 'player-special');
                let _ctm = mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
                if (_ctm) procFreeMagicSkill(_ctm, 'sk_tornado', 0, false, _ctd);
            }
        }
        // 🏺 v3.7.52 高崙的生命印記（golemMarkDebuff）：受到重擊時 MR-100·持續 3 秒（js/02 消費入 d.mr·js/03 到期重算；含遺物石串聯）
        if (heavy) {
            let _gmd = (player.eq && player.eq.helm) ? DB.items[player.eq.helm.id] : null;
            let _gmHas = !!((_gmd && _gmd.golemMarkDebuff) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'golemMarkDebuff')));
            if (_gmHas) {
                let _gmWas = (player._golemMrDebuffUntil || 0) > state.ticks;
                player._golemMrDebuffUntil = state.ticks + golemMarkDurationTicks();
                if (!_gmWas) { calcStats(); logCombat(`<span class="text-rose-300">【${(_gmd && _gmd.golemMarkDebuff && _gmd.n) || '高崙的生命印記'}】重擊震裂了印記，MR-100（3 秒）！</span>`, 'enemy'); }
            }
        }
        if (totalDmg > 0 && typeof applyPlayerHitstun === 'function') applyPlayerHitstun();   // ⚔️ 天堂職業硬直：被物理直接命中→延遲下次攻擊
        if (totalDmg > 0) { try { playSfx('hurt'); } catch(e){} }   // 🔊 音效：玩家受到物理傷害
        try { vfxPlayerHit(totalDmg); } catch(e){}   // ✨ VFX：較大一擊→戰場震動＋HP條紅閃
        if(player.buffs.sk_illu_pain > 0 && mob && mob.curHp > 0 && totalDmg > 0) {   // 🔮 疼痛的歡愉：受傷時對攻擊者反射等量（損失HP）的無屬性魔法傷害
            let _rf = Math.max(1, Math.floor(totalDmg * fragileMult(mob)));
            mob.curHp -= _rf; mob.justHit = 'magic'; mobWake(mob);
            logCombat(`<span class="font-bold" style="color:#f472b6;text-shadow:0 0 6px #ec4899;">【疼痛的歡愉】</span>痛楚化為反擊，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_rf} 點傷害。`, 'magic');
            if(mob.curHp <= 0) { killMob(idx); _relicOnDamageHeal(); if(player.hp <= 0) killPlayer(); return; }   // 反傷擊殺仍須完成同次受擊自癒，再判定玩家死亡；正常流程的回血時序不變。
        }
        if(player.buffs.sk_dragon_deadlybody > 0 && mob && mob.curHp > 0 && totalDmg > 0 && Math.random() < (typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dragon_halpas') ? 0.35 : 0.23)) {   // 🐉 致命身軀：受到攻擊時 23%（神話哈爾巴斯 35%）機率反射相同傷害
            let _rf = Math.max(1, Math.floor(totalDmg * fragileMult(mob)));
            mob.curHp -= _rf; mob.justHit = 'magic'; mobWake(mob);
            logCombat(`<span class="font-bold" style="color:#fbbf24;text-shadow:0 0 6px #d97706;">【致命身軀】</span>反射相同傷害，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_rf} 點傷害。`, 'magic');
            if(mob.curHp <= 0) { killMob(idx); _relicOnDamageHeal(); if(player.hp <= 0) killPlayer(); return; }
        }
        if(player.skills.includes('sk_warrior_titan_rock') && player.hp < player.mhp * titanThreshold() && mob && mob.curHp > 0 && totalDmg > 0) {   // ⚔️ 泰坦：岩石（狂暴×1.35／巨像×1.30＋回2%HP／詭譎×1.50）
            let _tp = (typeof lrTitanCounterParams === 'function') ? lrTitanCounterParams(player) : { mult: 1.0, healPct: 0 };
            let _tr = Math.max(1, Math.floor(totalDmg * _tp.mult * fragileMult(mob)));
            mob.curHp -= _tr; mob.justHit = 'magic'; mobWake(mob);
            if (_tp.healPct > 0 && player.hp > 0) player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor((player.mhp || 100) * _tp.healPct)));
            logCombat(`<span class="font-bold" style="color:#d6d3d1;text-shadow:0 0 6px #78716c;">【泰坦：岩石】</span>反射傷害，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_tr} 點傷害。`, 'magic');
            if(mob.curHp <= 0) { killMob(idx); _relicOnDamageHeal(); if(player.hp <= 0) killPlayer(); return; }
            if(hasMastery('k_rebound')) reboundExtraAttack(mob);   // 🏅 反彈精通：觸發忍耐被動→額外普攻
        }
        // ⚔️ 劍士「悖論／悖論：崩裂／悖論：免疫」見招拆招反斬
        if (_fencerParadox && player.hp > 0 && mob && mob.curHp > 0) {
            let _pw = player.eq && player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
            let _pDice = (_pw && !_pw.isBow && !_pw.ranged) ? (mob.s === 'L' ? _pw.dmgL : _pw.dmgS) : 8;
            let _prevP = player._fencerPiercePct || 0;
            if (_hasParadoxCrack) player._fencerPiercePct = Math.max(_prevP, 0.50);
            let _pRes = getPhysicalDmg(_pDice, mob, _pw || { dmgS: 8, dmgL: 8 }, null, false, true, true, false);
            player._fencerPiercePct = _prevP;
            let _pMult = (hasMastery('f_paradox') ? 1.75 : 1.25) + (_hasParadoxCrack ? 0.35 : 0) + (_hasParadoxImmune ? 0.40 : 0);
            let _pDmg = Math.max(1, Math.floor((_pRes.dmg || 10) * _pMult));
            mob.curHp -= _pDmg; mob.justHit = 'magic'; mobWake(mob);
            if (typeof playSpellFx === 'function') { try { playSpellFx(_hasParadoxCrack ? '悖論：崩裂' : '悖論', mob); } catch(e){} }
            if (player.skills.includes('sk_fencer_inf_blood')) player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor(_pDmg * 0.03)));
            if (_hasParadoxImmune && state.ticks >= (player._lrParadoxHealCd || 0)) {
                player._lrParadoxHealCd = state.ticks + 20;
                player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor((player.mhp || 100) * 0.025)));
            }
            let _spHit = 0;
            if (_hasParadoxCrack) {
                let _spD = Math.max(1, Math.floor(_pDmg * 0.50));
                mapState.mobs.forEach((_om, _oi) => {
                    if (!_om || _om === mob || _om.curHp <= 0 || _om._dead) return;
                    _om.curHp -= _spD; _om.justHit = 'fire'; mobWake(_om); _spHit++;
                    if (_om.curHp <= 0) killMob(_oi);
                });
            }
            logCombat(`<span class="font-bold" style="color:#fb7185;text-shadow:0 0 6px #e11d48;">【${_hasParadoxCrack ? '悖論：崩裂' : '悖論反擊'}】</span>卸力減傷 50% 並以劍氣反斬 <span class="${getMobColor(mob.lv)}">${mob.n}</span>，造成 ${_pDmg} 點傷害${_pRes.crit ? '（爆擊）' : ''}${_spHit > 0 ? `（震波濺射 ${_spHit} 名敵人）` : ''}！`, 'player-special');
            if (mob.curHp <= 0) { killMob(idx); _relicOnDamageHeal(); if (player.hp <= 0) killPlayer(); return; }
        }
        if(player.d.thornsDmg > 0 && mob && mob.curHp > 0 && totalDmg > 0) {   // 🦔 遺物 犰狳尖刺頭盔：受擊時對攻擊者造成固定反傷（不乘脆弱·固定值）
            let _th = player.d.thornsDmg;
            mob.curHp -= _th; mob.justHit = 'magic'; mobWake(mob);
            logCombat(`<span class="font-bold" style="color:#a3a3a3;">【尖刺】</span>尖刺回擊，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_th} 點傷害。`, 'magic');
            if(mob.curHp <= 0) { killMob(idx); _relicOnDamageHeal(); if(player.hp <= 0) killPlayer(); return; }
        }
        // 🛡️ 盾擊反打：成功格擋且存活時，立刻對攻擊者發動一次必中且穿透 60% 硬皮的盾擊反攻；✦ 重裝盾弩則連發 3 枚破甲毒弩
        if (blocked && !player.classicMode && player.hp > 0 && mob && mob.curHp > 0 && player.eq && player.eq.wpn) {
            let _bw = DB.items[player.eq.wpn.id];
            if (_bw && !_bw.isBow && !_bw.ranged) {
                let _bDice = mob.s === 'L' ? _bw.dmgL : _bw.dmgS;
                let _bRes = getPhysicalDmg(_bDice, mob, _bw, null, false, true);
                if (_bRes.hit) {
                    let _bDmg = Math.max(1, _bRes.dmg + consumeHardSkinRefund(_bRes, mobHardSkin(mob), 0.6));
                    mob.curHp -= _bDmg; mob.justHit = getWpnEle(player.eq.wpn, _bw); mobWake(mob);
                    logCombat(`<span class="font-bold text-amber-200">【盾擊反打】</span>格擋後趁隙反攻 <span class="${getMobColor(mob.lv)}">${mob.n}</span>，造成 ${_bDmg} 點傷害！`, 'player-special');
                    if (mob.curHp <= 0) { killMob(idx); _relicOnDamageHeal(); if (player.hp <= 0) killPlayer(); return; }
                }
            } else if (_bw && _bw.bossLegendPower && _bw.bossLegendPower.key === 'shield_xbow') {
                let _xbArr = (player.eq.arrow && DB.items[player.eq.arrow.id]) || null;
                let _xbDice = (mob.s === 'L' ? _bw.dmgL : _bw.dmgS) + (_xbArr ? (mob.s === 'L' ? _xbArr.dmgL : _xbArr.dmgS) : 0);
                let _xbHits = [], _xbTotal = 0;
                for (let _xb = 0; _xb < 3 && mob.curHp > 0; _xb++) {
                    let _xRes = getPhysicalDmg(_xbDice, mob, _bw, _xbArr, false, true);
                    if (_xRes.hit) {
                        let _xd = Math.max(1, Math.floor(_xRes.dmg * 0.75) + consumeHardSkinRefund(_xRes, mobHardSkin(mob), 0.5));
                        mob.curHp -= _xd; _xbTotal += _xd; _xbHits.push(_xd);
                    }
                }
                if (_xbTotal > 0) {
                    mob.justHit = getWpnEle(player.eq.wpn, _bw); mobWake(mob);
                    if (mob.curHp > 0) {
                        if (!mob.st) mob.st = newMobStatus();
                        let _xp = Math.max(1, Math.floor(_xbTotal * 0.5));
                        mob.st.poison = 50; mob.st.poisonTick = 10; mob.st.poisonStacks = 1;
                        mob.st.poisonUnit = Math.max(mob.st.poisonUnit || 0, _xp);
                        mob.st.poisonDmg = mob.st.poisonUnit; mob.st.poisonSrc = 'player';
                    }
                    logCombat(`<span class="font-bold text-emerald-300">✦【重裝盾弩】</span>格擋反擊連發 3 枚破甲毒弩命中 <span class="${getMobColor(mob.lv)}">${mob.n}</span>，造成 [${_xbHits.join(', ')}] 共 ${_xbTotal} 點傷害並施加劇毒！`, 'player-special');
                    if (mob.curHp <= 0) { killMob(idx); _relicOnDamageHeal(); if (player.hp <= 0) killPlayer(); return; }
                }
            }
            // ✦ 克特之盾【雷霆聖盾】：任意單手武器成功格擋皆召降審判落雷（搭克特之劍雙倍）
            if (mob.curHp > 0 && !mob._dead && typeof hasBossPower === 'function' && hasBossPower(player, 'kurt_aegis')) {
                _bossRelicKurtAegisStrike(mob);
                if (mob.curHp <= 0) { _relicOnDamageHeal(); if (player.hp <= 0) killPlayer(); return; }
            }
        }
        if(player.d.hurtExplode > 0 && totalDmg > 0) { bombFlowerExplode(); if(player.hp <= 0) { killPlayer(); return; } }   // 💥 遺物 爆彈花蕊：受物理傷害時爆裂（自傷可致死→補死亡結算）
        if(totalDmg > 0) _relicOnDamageHeal();   // 🏺 遺物 白螞蟻蛋殼：受擊自癒（5 秒節流·可救回 <=0 血）
        if(totalDmg > 0 && typeof lrOnPlayerDamaged === 'function') lrOnPlayerDamaged(mob, totalDmg);   // ⚔️👑 v5.4 騎士榮耀不屈護盾／王族帝國盔甲反震
        if(totalDmg > 0) _relicOnHurtCast(mob);   // 🏺 遺物 法師的護身短刀：受物理傷害時 20% 免費施放自動攻擊法術
        if(totalDmg > 0 && typeof rsOnHurt === 'function') rsOnHurt(player, mob, totalDmg, true, heavy);   // 💎 v7.0 遺物石受擊觸發（含重擊旗標）
        if(totalDmg > 0 && player.hp > 0) hurtRapidfireProc();   // 🏺 地精靈王的抗拒：受物理傷害時強制連射（經典亦可）

        let atkMsg = `${mobInsightPrefix}<span class="${getMobColor(mob.lv)}">${mob.n}</span> 擊中你，造成 ${totalDmg} 點傷害。`;
        if(heavy) atkMsg += " (重擊!)";
        if(blocked) atkMsg += ` <span class="text-cyan-300 font-bold">(格檔！減少 ${blockReduced} 點傷害)</span>`;
        logCombat(atkMsg, 'enemy');
        if (_asleep && player.statuses.sleep > 0) { player.statuses.sleep = 0; logCombat('<span class="text-sky-200">你從沉睡中驚醒！</span>', 'magic'); }   // 🗼 沉睡：受擊即醒

        if (player.hp <= 0) killPlayer();
        else if (stunChance > 0 && Math.random() * 100 < stunChance) {   // 衝擊之暈：命中後依機率附加暈眩
            if (playerStatusResisted('stun')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了暈眩！</span>', 'magic'); updateUI(); }
            else { player.statuses.stun = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的衝擊使你暈眩了！`, 'enemy'); }
        }
        else updateUI();

        // 🌅 onHitPoison（牛鬼之子·毒素／牛鬼·猛毒）：一般攻擊命中時 ((pbase − 玩家MR)/2)% 機率使玩家中毒（每 tick 秒 d 點固定傷害·持續 dur 秒·刷新）
        if (!player.dead && mob.onHitPoison && !player.d.immPoison) {
            let _ohp = mob.onHitPoison;
            let _ohc = Math.max(0, ((_ohp.pbase !== undefined ? _ohp.pbase : 150) - player.d.mr) / 2);
            if (Math.random() * 100 < _ohc) {
                if (playerStatusResisted('poison')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了中毒！</span>', 'magic'); }
                else {
                    let _ohD = Math.floor((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * (_ohp.d || 10) * mobRageDmgMult(mob));   // 席琳／頭目狂暴倍率（比照施法中毒）
                    player.statuses.poison = (_ohp.dur || 20) * 10;
                    player.statuses.poisonDmg = _ohD;
                    player.statuses.poisonTick = (_ohp.tick || 5) * 10;
                    logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的${_ohp.skn || '毒素'}使你中毒了！每 ${_ohp.tick || 5} 秒受到 ${_ohD} 點固定傷害。`, 'enemy');
                }
            }
        }

        // 單手劍反擊：受到敵人一般攻擊命中時觸發。一般 50% 機率；若裝備盾牌且本次觸發格檔(blocked)則必定反擊
        // 🏅 反擊精通：100% 觸發
        if (!player.dead && mob.curHp > 0 && player.eq.wpn && (getWeaponTags(player.eq.wpn.id).includes('單手劍') || (player.buffs.sk_counter_barrier > 0 && DB.items[player.eq.wpn.id].w2h)) && !(getWeaponTags(player.eq.wpn.id).includes('武士刀') && !(player.eq.shield && !_isArmguard(player.eq.shield)))) {   // 🔧 反擊屏障：雙手武器亦可反擊；🛡️ 反擊/居合雙標籤武器「無真盾牌(空手或臂甲)」時→改走居合、不發動反擊（唯獨裝真盾牌才反擊）
            let _cbBonus = (player.buffs.sk_counter_barrier > 0 && typeof lrCounterBarrierParams === 'function') ? lrCounterBarrierParams(player).bonusRate : 0;
            if (blocked || hasMastery('k_counter') || Math.random() < (0.50 + _cbBonus)) procCounter(mob, totalDmg);   // 🥋 借力打力：傳入怪物這次實際造成的傷害
        }
        if (!player.dead) { _combatSrc = 'mercenary'; allyReactCounter(mob, blocked); _combatSrc = null; }   // 🔧 傭兵反擊：判定主玩家受擊（玩家格檔則必定反擊）
    } else {
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的攻擊未命中。`, 'miss', 'enemy');   // ⚔️ 敵人攻擊未命中（miss色，但歸入「敵人」來源）
        // 武士刀居合：無「真盾牌」（臂甲可發動）且敵人攻擊未命中時，50% 對攻擊者打一次必定命中的一般攻擊（🏅 反擊精通：100%）
        if (!player.dead && (!player.eq.shield || _isArmguard(player.eq.shield)) && mob.curHp > 0 && player.eq.wpn && getWeaponTags(player.eq.wpn.id).includes('武士刀') && (hasMastery('k_counter') || Math.random() < 0.50)) {
            procIai(mob);
        }
        // 🥋 反擊屏障・借力打力：屏障開啟時，單手劍/雙手武器裝備者在「敵人攻擊落空」時也能反擊
        if (!player.dead && player.buffs.sk_counter_barrier > 0 && mob.curHp > 0 && player.eq.wpn && (getWeaponTags(player.eq.wpn.id).includes('單手劍') || DB.items[player.eq.wpn.id].w2h) && !getWeaponTags(player.eq.wpn.id).includes('武士刀') && (hasMastery('k_counter') || Math.random() < (0.50 + ((typeof lrCounterBarrierParams === 'function') ? lrCounterBarrierParams(player).bonusRate : 0)))) {
            procCounter(mob, mobAtkPowerEstimate(mob));
        }
        _combatSrc = 'mercenary'; allyReactIai(mob); _combatSrc = null;   // 🔧 傭兵居合：判定敵人未命中主玩家
    }
}

// 🤝 仇恨權重（玩家與傭兵同規則，不分身分）：法師/幻術士、或持弓/遠程武器(弓・十字弓)者＝1；近戰 騎士/戰士/龍騎士＝5；近戰 妖精/黑暗妖精/王族＝4；其餘＝1。（v2.6.30 近戰重裝 3→4・近戰輕裝 2→3；v3.2.81 近戰重裝 4→5・近戰輕裝 3→4）
function mercAggroWeight(c) {
    if (!c) return 0;
    // 🫥 v3.7.88 隱身斗篷(aggroMin)：被攻擊權重**必定為 1**（最低）——先於一切分支判定，職業/武器/其他裝備的 aggroWeight 一律不再計入。
    let _agB = 0;   // 🐍 艾庫卡伊拉的華麗兜帽：裝備 aggroWeight → 提高被攻擊權重（玩家/傭兵通用）
    if (c.eq) for (let k in c.eq) {
        let e = c.eq[k], d = e && DB.items[e.id];
        if (!d) continue;
        if (d.aggroMin) return 1;   // 即使前面的裝備已有加成，斗篷仍覆蓋全部權重。
        if (d.aggroWeight) _agB += d.aggroWeight;
    }
    if (c.cls === 'mage' || c.cls === 'illusion') return 1 + _agB;   // 施法者：恆 1
    let w = (c.eq && c.eq.wpn) ? DB.items[c.eq.wpn.id] : null;
    if (w && (w.isBow || w.ranged)) return 1 + _agB;   // 持弓/遠程：恆 1（弓・十字弓）
    if (c.cls === 'knight' || c.cls === 'warrior' || c.cls === 'dragon' || c.cls === 'fencer') return 5 + _agB;   // 近戰重裝／劍士（v3.2.81 4→5）
    if (c.cls === 'elf' || c.cls === 'dark' || c.cls === 'royal') return 4 + _agB;          // 近戰輕裝（v3.2.81 3→4）
    return 1 + _agB;
}
// 🏺 v3.6.44 石化魔法的精髓（relic_petrify_essence·頭盔）：受石化→石化時間減半＋10 秒「石化精髓」buff（DR+50/MR+50·runtime 欄位不入檔）
function stoneEssenceMr() { return ((player._stoneEssUntil || 0) > state.ticks) ? 50 : 0; }
function stoneEssenceDr() { return ((player._stoneEssUntil || 0) > state.ticks) ? 50 : 0; }
function hasStoneEssenceHelm() { return !!(player.eq && player.eq.helm && (DB.items[player.eq.helm.id] || {}).stoneEssence) || (typeof rsHasFlag === 'function' && rsHasFlag(player, 'stoneEssence')); }
// 🐾 v3.2.82 寵物被攻擊權重（物理/魔法受害者池共用）：預設吃 PET_KIND_WEIGHT（phys4/spec3/mag2）；PET_AGGRO_OVERRIDE 個別覆寫（用戶指定杜賓狗系/狼系物理寵降為 3）。
const PET_AGGRO_OVERRIDE = { '杜賓狗': 3, '高等杜賓狗': 3, '狼': 3, '高等狼': 3, '災厄蜥蜴': 5 };   // 🦎 v3.6.43 災厄蜥蜴＝坦型（用戶規格受擊權重 5）
function petAggroWeight(p) { if (!p) return 2; if (PET_AGGRO_OVERRIDE[p.form] != null) return PET_AGGRO_OVERRIDE[p.form]; let d = (typeof PET_BOOK !== 'undefined') && PET_BOOK[p.form]; return (d && PET_KIND_WEIGHT[d.kind]) || 2; }
// 🧙 v3.2.82 召喚物被攻擊權重（物理/魔法受害者池共用）：召喚術/造屍術＝4·屬性精靈＝3。
function summonAggroWeight(s) { return (s && (s.skId === 'sk_elf_summon' || s.skId === 'sk_elf_summon2')) ? 3 : 4; }
// 🏺 聖甲蟲的孵育巢（aggroHide 旗標）：掃 entity 全部裝備欄是否裝備「迴避仇恨」物品（玩家/傭兵通用）。
function _hasAggroHide(c) {
    if (!c || !c.eq) return false;
    for (let k in c.eq) { let e = c.eq[k]; if (e) { let d = DB.items[e.id]; if (d && d.aggroHide) return true; } }
    return false;
}
// 🏺 單體「指定攻擊」候選池過濾（物理普攻＋單體魔法共用·全體攻擊不經此）：
//   隊伍(玩家+非倒地傭兵)中存在「未裝備」孵育巢者 → 裝備者退出候選、敵人只在未裝備者中加權抽；
//   全員皆裝備（或僅剩裝備者存活）→ 視同無效果、照原池加權（裝備者成為最後目標）。
function aggroVictimPool(allies) {
    let pH = _hasAggroHide(player);
    let nh = allies.filter(a => !_hasAggroHide(a));
    if (!pH) return { playerIn: true, allies: nh };            // 玩家未裝備：踢掉裝備的傭兵（nh 可能＝原名單）
    if (nh.length) return { playerIn: false, allies: nh };     // 玩家裝備、尚有未裝備傭兵：只打未裝備傭兵
    return { playerIn: true, allies: allies };                 // 全員裝備：照常
}
// 🤝 Phase 3：怪物一般攻擊的「受害者選擇」——玩家與每名非倒地傭兵各依 mercAggroWeight 加權隨機（不分玩家/傭兵）；魔法/狀態攻擊不在此（仍只打玩家）。
function enemyAttackChooseVictim(mob, idx) {
    try { if (typeof playMobAttack === 'function') playMobAttack(mob); } catch (e) {}   // 🔊 怪物一般攻擊音（每次普攻動作一次·不分打玩家/傭兵·查無對應則靜音）
    if (player.dead) { enemyPhysicalAttack(mob, idx, 0, null, null, true); return; }   // 玩家已死：照舊（enemyPhysicalAttack 內部即 return）
    let allies = (player.allies || []).filter(a => a && !a._downed && !a._benched && (a.curHp || 0) > 0);
    let ironTarget = (typeof ironGuardTauntTarget === 'function') ? ironGuardTauntTarget(mob) : null;
    if (ironTarget === player) { enemyPhysicalAttack(mob, idx, 0, null, null, true); return; }
    if (ironTarget) { enemyAttackAlly(mob, ironTarget, true); return; }
    // 🐾 v3.2.17 出戰寵物加入受害者池（召喚專精／10 秒重整期時寵物待命不入池）
    let _petsCanTarget = !(typeof getCommandMode === 'function' && getCommandMode(player) === 'summon') && !(typeof isCommandRebinding === 'function' && isCommandRebinding(player));
    let pets = (_petsCanTarget && typeof petsOutList === 'function') ? petsOutList().filter(p => p && !p._downed && (p.hp || 0) > 0) : [];
    // 🧙 v3.2.21 召喚物 v2 加入受害者池（可被打死→全滅自動重施）：權重見下方 _sumW——v3.2.81 召喚術/造屍術＝4·屬性精靈＝3（原全 3）
    let sums = (typeof summonV2List === 'function') ? summonV2List().filter(s => s && !s._downed && (s.hp || 0) > 0) : [];
    if (typeof necroSkeletonList === 'function') sums = sums.concat(necroSkeletonList().filter(s => s && !s._downed && (s.hp || 0) > 0));   // 🏺 v3.8.12 骷髏復生實體
    if (typeof mercSummonList === 'function') sums = sums.concat(mercSummonList());   // 🧱 v3.4.50 傭兵召喚物（無 sprite·有血量）也入受害者池·受擊走同一 enemyAttackSummon
    let guards = (typeof guardAliveList === 'function') ? guardAliveList() : [];   // 🏰 城堡護衛加入受害者池（可被打→30 秒自動復活）
    if (!allies.length && !pets.length && !sums.length && !guards.length && !_hasAggroHide(player)) { enemyPhysicalAttack(mob, idx, 0, null, null, true); return; }   // 無傭兵無寵物無召喚無護衛且玩家未裝孵育巢：照舊打玩家（快速路徑）
    let pool = aggroVictimPool(allies);   // 🏺 聖甲蟲的孵育巢：未裝備者優先被指定攻擊（寵物無裝備·不參與孵育巢過濾）
    allies = pool.allies;
    let _petW = petAggroWeight, _sumW = summonAggroWeight, _gW = (typeof guardAggroWeight === 'function') ? guardAggroWeight : (() => 4);   // 🐾🧙🏰 v3.2.82 模組共用權重
    // 🎯 v3.7.97 仇恨制：選敵權重＝baseThreat×K + 累積仇恨（累積恆 0 時＝舊靜態權重比例·零風險回退）。base 仍走上面各 aggroWeight。
    let _tw = (typeof victimThreatWeight === 'function') ? victimThreatWeight : (m, e, b) => b;
    let pw = pool.playerIn ? _tw(mob, player, mercAggroWeight(player)) : 0;
    let total = pw; for (let a of allies) total += _tw(mob, a, mercAggroWeight(a));
    for (let p of pets) total += _tw(mob, p, _petW(p));
    for (let s of sums) total += _tw(mob, s, _sumW(s));
    for (let g of guards) total += _tw(mob, g, _gW(g));
    if (total <= 0) { enemyPhysicalAttack(mob, idx, 0, null, null, true); return; }
    let r = Math.random() * total;
    r -= pw;
    if (r < 0) { enemyPhysicalAttack(mob, idx, 0, null, null, true); return; }   // 抽中玩家
    for (let a of allies) { r -= _tw(mob, a, mercAggroWeight(a)); if (r < 0) { enemyAttackAlly(mob, a, true); return; } }
    for (let p of pets) { r -= _tw(mob, p, _petW(p)); if (r < 0) { if (typeof enemyAttackPet === 'function') enemyAttackPet(mob, p); else enemyPhysicalAttack(mob, idx, 0, null, null, true); return; } }
    for (let s of sums) { r -= _tw(mob, s, _sumW(s)); if (r < 0) { if (typeof enemyAttackSummon === 'function') enemyAttackSummon(mob, s); else enemyPhysicalAttack(mob, idx, 0, null, null, true); return; } }
    for (let g of guards) { r -= _tw(mob, g, _gW(g)); if (r < 0) { if (typeof enemyAttackGuard === 'function') enemyAttackGuard(mob, g); else enemyPhysicalAttack(mob, idx, 0, null, null, true); return; } }
    // Floating-point fallback must respect aggro hiding and keep pets in the candidate pool.
    if (pool.playerIn) enemyPhysicalAttack(mob, idx, 0, null, null, true);
    else if (allies.length) enemyAttackAlly(mob, allies[allies.length - 1], true);
    else if (pets.length && typeof enemyAttackPet === 'function') enemyAttackPet(mob, pets[pets.length - 1]);
    else if (sums.length && typeof enemyAttackSummon === 'function') enemyAttackSummon(mob, sums[sums.length - 1]);
    else enemyPhysicalAttack(mob, idx, 0, null, null, true);
}

// 🤝 Phase 3：怪物對「協力傭兵」的一般物理攻擊（enemyPhysicalAttack 的精簡版：保留 ER迴避/命中/元素抗/固定+隨機減免/鐵衛3/盾牌格檔/裂痕加成；移除玩家專屬的反擊·反射·看破·狀態附加·死亡）。
// 🌿🛡️ 全隊防禦增益：大地的祝福由任一玩家／傭兵維持時，全隊（玩家、傭兵、寵物、召喚物）AC-7；鋼鐵防護則由 recomputeStats 套在施法者自身，AC-10。
//   🌟 v3.0.99 改「任一隊員(玩家/傭兵)維持團隊光環即全隊生效」：teamAcBonus/teamIlluAura 傳「受益者 forWho」排除自身（其自身光環已由 recomputeStats buff 迴圈套進自身 d·避免雙算）。
//   玩家自身：AC 由 recomputeStats(buff d:{ac})＋teamAcBonus(player)(只補其他來源)；傭兵同理走 teamAcBonus(ally)；幻覺攻擊光環走 teamIlluAura(ally) 注入。⚠️玩家吃「傭兵提供的幻覺攻擊光環(化身+10攻擊)」暫未實裝(玩家仍只吃自身幻覺攻擊)。
// 🤝 v3.4.45 第二參 forMinion：鑽石高崙 AC 已改「單體」(玩家/傭兵靠各自 recompute d)→只有寵物/召喚(forMinion=true·無法持有 buff)仍走光環。大地祝福 AC 維持全隊。
function teamAcBonus(forWho, forMinion) { let v = 0; if (_teamAuraHas('sk_elf_earthbless', forWho)) v += ((DB.skills.sk_elf_earthbless && DB.skills.sk_elf_earthbless.d && DB.skills.sk_elf_earthbless.d.ac) || 0); if (forMinion && _teamAuraHas('sk_illu_golem', forWho)) v += ((DB.skills.sk_illu_golem && DB.skills.sk_illu_golem.d && DB.skills.sk_illu_golem.d.ac) || 0); if (!(forWho && forWho.buffs && (forWho.buffs.sk_royal_shield || 0) > 0) && _teamAuraHas('sk_royal_shield', forWho)) v += ((DB.skills.sk_royal_shield && DB.skills.sk_royal_shield.d && DB.skills.sk_royal_shield.d.ac) || 0); if (typeof lrTeamCubeHorizonAura === 'function') v += lrTeamCubeHorizonAura(forWho).ac; return v; }
// 🤝 v3.4.45 第一參 forMinion：化身受傷減免已改「單體」(玩家/傭兵靠 avatarSelfDmgReduceMult 逐實體讀自身 buff)→只有寵物/召喚仍走此光環。鋼鐵防護已恢復為施法者自身 AC-10，不走本函式。
function teamDmgReduceMult(forMinion) { let m = 1; if (forMinion && _teamAuraHas('sk_illu_avatar')) m *= (1 - (((DB.skills.sk_illu_avatar && DB.skills.sk_illu_avatar.dmgTakenReduce) || 0) / 100)); return m; }
// 🤝 v3.4.45 化身「單體」受傷減免：逐實體讀自身 buff（玩家/傭兵受擊時 _drMult 各自套；寵物/召喚不走此路·由 teamDmgReduceMult(true) 光環覆蓋）
function avatarSelfDmgReduceMult(ent) { if (ent && ent.buffs && (ent.buffs.sk_illu_avatar || 0) > 0) return (1 - (((DB.skills.sk_illu_avatar && DB.skills.sk_illu_avatar.dmgTakenReduce) || 0) / 100)); return 1; }
// 🔮 幻覺攻擊光環在 v3.4.45 改為只有寵物/召喚(forMinion=true)走光環；玩家/傭兵靠各自持有 buff。
// 👑 灼熱武器維持真正全隊光環：玩家/傭兵由既有注入點取得其他來源加成，寵物/召喚由 forMinion 路徑取得；受益者自己已持有時不再注入，避免同技能重複疊加。royalEd 供魔法型精靈的一般攻擊辨識灼熱武器固定傷害。
function teamIlluAura(forWho, forMinion) {
    let ed = 0, eh = 0, md = 0, royalEd = 0;
    if (forMinion) {
        if (_teamAuraHas('sk_illu_ogre', forWho))   { let o = (DB.skills.sk_illu_ogre   && DB.skills.sk_illu_ogre.d)   || {}; ed += o.extraDmg || 0; eh += o.extraHit || 0; }   // 歐吉：額外傷害+4·額外命中+4
        if (_teamAuraHas('sk_illu_avatar', forWho)) { let a = (DB.skills.sk_illu_avatar && DB.skills.sk_illu_avatar.d) || {}; ed += a.extraDmg || 0; }                            // 化身：額外傷害+10
        if (_teamAuraHas('sk_illu_lich', forWho))   { let l = (DB.skills.sk_illu_lich   && DB.skills.sk_illu_lich.d)   || {}; md += l.magicDmg || 0; }                            // 巫妖：魔法傷害+2
    }
    if (!(forWho && forWho.buffs && (forWho.buffs.sk_royal_burnweapon || 0) > 0) && _teamAuraHas('sk_royal_burnweapon', forWho)) {
        let r = (DB.skills.sk_royal_burnweapon && DB.skills.sk_royal_burnweapon.d) || {};
        royalEd = r.extraDmg || 0; ed += royalEd; eh += r.extraHit || 0;
    }
    // 👑 v5.4~v5.9 王族【恩典庇護（＆榮耀）】＆【盛世】團隊光環
    if (!(forWho && forWho.buffs && (forWho.buffs.sk_royal_grace || 0) > 0) && _teamAuraHas('sk_royal_grace', forWho)) {
        let rg = (DB.skills.sk_royal_grace && DB.skills.sk_royal_grace.d) || {};
        eh += (rg.extraHit || 0) + ((typeof _lrTeamHasGraceGlory === 'function' && _lrTeamHasGraceGlory()) ? 4 : 0);
    }
    if (typeof player !== 'undefined' && player && forWho !== player && typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_royal_prime')) {
        ed += 9; eh += 9; md += 6;   // 👑 原廠神話《盛世》：全隊共享近/遠傷 +9、近/遠命中 +9、SP +6
    }
    // 🌀 v6.1 幻術傳說《幻覺：天際線》四立方全隊光環合併（燃燒歐吉／衝擊巫妖／和諧化身）
    if (typeof lrTeamCubeHorizonAura === 'function') {
        let ch = lrTeamCubeHorizonAura(forWho);
        ed += ch.ed; eh += ch.eh; md += ch.md;
    }
    // 🔥 v3.8.3 舞躍之火（團隊光環）：任一隊員維持 → 全隊「近距離傷害 +3」＝玩家／傭兵／寵物／召喚物／城堡護衛。
    //    受益者自身持有時其 meleeDmg 已由 recomputeStats 的 buff 迴圈算進自身 d → 此處不補（避免雙算），比照上方灼熱武器。
    //    寵物/召喚/護衛沒有 .buffs 也沒有 d.meleeDmg → 一律取得光環，由各自傷害式直接加 mel。
    let mel = 0;
    if (!(forWho && forWho.buffs && (forWho.buffs.sk_elf_dancefire || 0) > 0) && _teamAuraHas('sk_elf_dancefire', forWho)) {
        let f = (DB.skills.sk_elf_dancefire && DB.skills.sk_elf_dancefire.d) || {};
        mel = f.meleeDmg || 0;
    }
    // 🦢 白鳥 3/5（團隊光環）：任一存活隊員裝備 3 件白鳥遺骸 → 全體友軍額外命中 +4（持有者本人已在 recomputeStats 計入 d.extraHit，此處補其他隊員／寵物／召喚物）
    if (!(forWho && forWho._setWhiteBird3) && _teamShilenAuraHas('_setWhiteBird3')) eh += 4;
    if (ed === 0 && eh === 0 && md === 0 && mel === 0) return null;
    return { ed: ed, eh: eh, md: md, mel: mel, royalEd: royalEd };
}
// 🔮 席琳團隊光環查詢（全隊任一非倒地成員在非經典模式持有對應套裝旗標即生效）
function _teamShilenAuraHas(flagKey) {
    if (typeof player === 'undefined' || !player || player.classicMode) return false;
    if (!player.dead && player[flagKey]) return true;
    if (typeof hiredAllies !== 'undefined' && Array.isArray(hiredAllies)) {
        for (let a of hiredAllies) {
            if (a && !a.dead && !a._downed && !a.classicMode && a[flagKey]) return true;
        }
    }
    return false;
}
function teamGuardDrBonus(forWho) {
    return (!(forWho && forWho._setGuard5) && _teamShilenAuraHas('_setGuard5')) ? 6 : 0;
}
// 🛡️ 守護 5/5：HP 跌破 35% 自動展開 4 秒【席琳聖護盾】（減傷 -25% 並回 10% 最大 HP，CD 25 秒）
function triggerShilenGuardianShield(ent, isAlly) {
    if (!ent || !ent._setGuard5 || (typeof player !== 'undefined' && player && player.classicMode)) return false;
    let curHp = isAlly ? (ent.curHp || 0) : (ent.hp || 0);
    let maxHp = Math.max(1, ent.mhp || 1);
    let nowT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
    if (curHp <= 0 || curHp >= maxHp * 0.35 || nowT < (ent._guardShieldCd || 0)) return false;
    ent._guardShieldCd = nowT + 250;
    if (!ent.buffs) ent.buffs = {};
    ent.buffs.sk_set_guardian_shield = 40;
    let healAmt = Math.max(1, Math.floor(maxHp * 0.10));
    if (isAlly) {
        ent.curHp = Math.min(maxHp, curHp + healAmt);
        logCombat(`<span class="font-bold" style="color:#67e8f9;text-shadow:0 0 6px #0891b2;">【席琳聖護盾】</span>協力·${ent._allyName} 觸發聖光護佑！展開 4 秒減傷 -25% 護盾並回復 ${healAmt} HP。`, 'heal', 'mercenary');
    } else {
        ent.hp = Math.min(maxHp, curHp + healAmt);
        logCombat(`<span class="font-bold" style="color:#67e8f9;text-shadow:0 0 6px #0891b2;">【席琳聖護盾】</span>聖光護佑展開！4 秒內承受傷害 -25% 並回復 ${healAmt} HP。`, 'heal');
    }
    return true;
}
function enemyAttackAlly(mob, ally, isBasicAttack = false) {
    if (!ally) return;
    if (bindMobBlockedVs(mob, ally)) return;   // 🕸️ v3.7.75 束縛：被束縛的怪物搆不到裝備遠距離武器的傭兵
    if (!ally.statuses) ally.statuses = {};
    let _snap = _allyStatusSnap(ally);   // 🏺 statusHealHp（傭兵）：物理受擊也可能上異常（onHitPoison 等），與魔法路徑同型包裝
    try { return _enemyAttackAllyInner(mob, ally, isBasicAttack); }
    finally { _allyStatusInflictHeal(ally, _snap); }
}
function _enemyAttackAllyInner(mob, ally, isBasicAttack = false) {
    if (!mob || mob.curHp <= 0 || !ally || ally._downed || (ally.curHp || 0) <= 0) return;
    if (typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'attack');   // 🎞️ 序列幀：攻擊動作（打傭兵也播·鏡像 enemyPhysicalAttack·鎖定播放中會被忽略）
    mob._facePartyKey = 'A:' + String(ally._slot || '');   // 🧭 可序列化隊員鍵；不保存傭兵物件參照
    delete mob._faceTgt;
    let d = ally.d || {};
    // 迴避（基礎 ER；🆕 v2.6.13 #5b 補：泰坦子彈殘血ER+50／迴避精通累積ER＋迴避後必中必爆／暗影3迴避回2%HP。比照玩家 enemyPhysicalAttack）
    {
        let _titanEr = (ally.skills && ally.skills.includes('sk_warrior_titan_bullet') && (ally.curHp || 0) < (ally.mhp || 1) * ((ally.cls === 'warrior' && allyHasMastery(ally, 'k_rebound')) ? 0.8 : 0.4)) ? 50 : 0;   // ⚔️ 泰坦：子彈
        let _evStack = allyHasMastery(ally, 'd_evade') ? (ally._darkEvadeStack || 0) : 0;   // 🖤 迴避精通：累積 ER（直接加進判定·不動 ally.d 避免重算失同步）
        let _stealthDodge = !!(ally.buffs && ally.buffs.sk_dark_stealth > 0);   // 🖤 v2.7.92 暗隱術（傭兵）：100% 迴避一次物理攻擊（迴避後失效並進入 5 秒冷卻·鏡像玩家 enemyPhysicalAttack）
        if (!(d.noEvade && !_stealthDodge) && (_stealthDodge || roll(1, 100) <= effResistPct((d.er || 0) + _titanEr + _evStack))) {   // 🏺 笨重的鋼鐵石盾 noEvade：無法一般迴避（鏡像玩家 enemyPhysicalAttack；暗隱術 100% 迴避不受限）
            logCombat(`<span class="text-sky-300 font-bold">協力·${ally._allyName}</span> 迴避了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的攻擊。`, 'evade', 'enemy');
            if (allyHasMastery(ally, 'd_evade')) { ally._darkEvadeStack = 0; ally._darkEvadeSure = true; ally._darkEvadeCrit = true; }   // 迴避精通：清空累積·下次一般攻擊必中必爆
            if (_stealthDodge) { ally.buffs.sk_dark_stealth = 0; ally._darkStealthCd = state.ticks + 50; logCombat(`<span class="text-fuchsia-300">協力·${ally._allyName} 的暗影隱蔽消散了。</span>`, 'magic', 'mercenary'); }   // 🖤 v2.7.92 消耗該次 100% 迴避後失效＋5 秒冷卻（allyMaintainBuffs 冷卻閘讀 _darkStealthCd）
            return;
        }
        if (allyHasMastery(ally, 'd_evade')) ally._darkEvadeStack = (ally._darkEvadeStack || 0) + 1;   // 未迴避→累積 ER（下次更易閃）
    }
    let st = mob.st || newMobStatus();
    if (st.terror > 0 && Math.random() < 0.90) { logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 陷入恐懼，攻擊落空。`, 'miss', 'enemy'); return; }
    let mobHitBonus = ((typeof egMobHasAffix === 'function' && egMobHasAffix(mob, 'thunder_swift')) ? 18 : 0) + mobRageHitBonus(mob) - (st.blindVal || 0) - (st.weaken > 0 ? 2 : 0) - (st.disease > 0 ? 4 : 0) - (typeof lrMobHitPenalty === 'function' ? lrMobHitPenalty(mob) : 0) - (typeof lrP9MobHitPenalty === 'function' ? lrP9MobHitPenalty(mob) : 0) - (typeof lrP10MobHitPenalty === 'function' ? lrP10MobHitPenalty(mob) : 0) + ((mob._siegeHitEnd > state.ticks) ? 2 : 0) + tamerAuraHit(mob);
    let hitValue = stretchHitValue(mob.lv + mobHitBonus - (ally.lv || 1) + ((d.ac || 0) - teamAcBonus(ally)) + (ally.statuses.disease > 0 ? 8 : 0));   // 🌿 大地的祝福：全隊 AC-7；🌅 疾病：傭兵 AC +8（更易被命中）
    let rollHit = roll(1, 20), hit = false, heavy = false;
    if (rollHit === 20) { hit = true; heavy = true; }
    else if (rollHit !== 1 && hitValue >= rollHit) hit = true;
    if (!hit) { logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 對 <span class="text-sky-300 font-bold">協力·${ally._allyName}</span> 的攻擊未命中。`, 'miss', 'enemy'); return; }
    // 🏺 十字墓碑盾（傭兵/遺物石）：與玩家相同，僅在不死族物理攻擊命中後觸發。
    if (mob.un) {
        let _tsd = (ally.eq && ally.eq.shield && DB.items[ally.eq.shield.id] && DB.items[ally.eq.shield.id].undeadImmune) ? DB.items[ally.eq.shield.id] : null;
        let _rsUi = (!_tsd && typeof rsGetUndeadImmune === 'function') ? rsGetUndeadImmune(ally) : null;
        let _uiSpec = (_tsd && _tsd.undeadImmune) || _rsUi;
        if (_uiSpec && (ally._tombImmuneAt || 0) <= state.ticks) {
            ally._tombImmuneAt = state.ticks + (_uiSpec.cdSec || 5) * 10;
            logCombat(`<span class="font-bold" style="color:#e7d2a7;">【協力·${ally._allyName}·${_tsd ? _tsd.n : '十字聖印遺物石'}】</span>十字聖印閃耀，<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的攻擊被完全無效化！`, 'player-special', 'mercenary');
            return;
        }
    }
    // 🌍 v3.4.47 大地屏障（傭兵鏡像·物理）：v3.4.45 共享機制可把大地屏障分享給傭兵，但原本只有玩家路徑(js/04:824)讀此 buff→傭兵收到＝白耗 MP 零效果。鏡像玩家：hit 判定後、傷害計算前完全免疫一般攻擊（順序同玩家：屏障先於火熱愛意）
    if ((ally.buffs && ally.buffs.sk_elf_earthshield > 0)) {
        logCombat(`大地屏障 抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 對 協力·${ally._allyName} 的攻擊！`, 'magic');
        return;
    }
    // 🏺 v3.2.40 稽核修 火熱愛意（傭兵鏡像·物理）：火屬性怪物的一般攻擊免疫·每傭兵獨立 10 秒節流（鏡像玩家 js/04:797·同批 wearerEle 已有鏡像唯此欄漏接）
    if (mob.e === 'fire' && d.fireNullify && state.ticks >= (ally._fireNullCd || 0)) {
        ally._fireNullCd = state.ticks + 100;
        logCombat(`<span class="font-bold" style="color:#fca5a5;">【火焰化解】</span>協力·${ally._allyName} 化解了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的火屬性攻擊。`, 'magic');
        return;
    }
    let dc = (mob.dmg && mob.dmg[0]) || 1, ds = (mob.dmg && mob.dmg[1]) || 1;
    let totalDmg = (heavy ? dc * ds : roll(dc, ds)) + ((mob.db || 0) - (isBasicAttack ? Math.max(0, Number(mob._corrosiveJellyAtkDown) || 0) : 0) - (st.weaken > 0 ? 4 : 0) - (st.broken > 0 ? 2 : 0) - ((st.confuse > 0 || st.panic > 0) ? 10 : 0) - (st.doom > 0 ? 20 : 0) + ((mob._siegeDmgEnd > state.ticks) ? 4 : 0));
    totalDmg = Math.floor(totalDmg * (typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1));
    let resFactor = 1.0;
    if (mob.e === 'fire' && d.resFire) resFactor -= effResistPct(d.resFire) / 100;
    if (mob.e === 'water' && d.resWater) resFactor -= effResistPct(d.resWater) / 100;
    if (mob.e === 'earth' && d.resEarth) resFactor -= effResistPct(d.resEarth) / 100;
    if (mob.e === 'wind' && d.resWind) resFactor -= effResistPct(d.resWind) / 100;
    totalDmg = Math.floor(totalDmg * Math.max(0, Math.min(1, resFactor)));
    if (d.wearerEle && mob.e && mob.e !== 'none') totalDmg = Math.max(1, Math.floor(totalDmg * elementCounterMult(mob.e, d.wearerEle)));   // 🏺 v3.1.76 火焰/寒冷化身（傭兵）：化屬性→受剋屬性一般攻擊×1.4、受剋制屬性×0.6（鏡像玩家 js/04:779）
    let acGap = Math.max(0, 10 - ((d.ac || 0) - teamAcBonus(ally)));   // 🌿 大地的祝福：全隊 AC-7（隨機減傷上限亦提高）
    let rndDrMax = (ally.cls === 'knight') ? Math.floor(acGap / 2) : ((ally.cls === 'elf' || ally.cls === 'dark' || ally.cls === 'dragon' || ally.cls === 'warrior' || ally.cls === 'fencer') ? Math.floor(acGap / 3) : (ally.cls === 'illusion' ? Math.floor(acGap / 4) : Math.floor(acGap / 5)));
    rndDrMax = Math.max(0, rndDrMax);
    let rndDrMin = Math.floor(rndDrMax / 3);   // 🔧 v2.6.64：隨機減免下限 0 → (10-AC)/3Y（與玩家路徑一致）
    totalDmg -= (d.dr || 0) + teamGuardDrBonus(ally) + rndDrMin + Math.floor(Math.random() * (rndDrMax - rndDrMin + 1));
    if (ally._setIron3) totalDmg = Math.floor(totalDmg * 0.8);   // 🔮 鐵衛 3/5：-20%（傭兵套裝旗標·常數，不讀玩家狀態）
    totalDmg = Math.floor(totalDmg * avatarSelfDmgReduceMult(ally));   // 🔮 v3.4.45 化身（單體）：傭兵自身持有→受傷 -3%
    totalDmg = Math.floor(totalDmg * allyBuffDmgReduceMult(ally, mob, false, !!(mob && mob.ranged)));   // 🆕 v2.6.12 #5a：傭兵聖結界-30%/龍裔-15%/狂怒5-15%（讀傭兵自身 buff/套裝）
    if (mob && mob.ranged && ally.skills && ally.skills.includes('sk_fencer_inf_bullet')) totalDmg = Math.floor(totalDmg * 0.88);   // ⚔️ 劍士【無限：子彈】：承受遠距物理傷害 -12%（鏡像玩家）
    if (heavy && (d.crushDr || 0) > 0) totalDmg = Math.floor(totalDmg * (1 - Math.min(80, d.crushDr) / 100));   // 🏺 v3.1.76 妖魔的兜襠布（傭兵）：受重擊傷害 -crushDr%（上限80%·鏡像玩家 js/04:811）
    if ((d.physDrGated || 0) > 0 && state.ticks >= (ally._physDrCd || 0)) { totalDmg = Math.floor(totalDmg * (1 - Math.min(90, d.physDrGated) / 100)); ally._physDrCd = state.ticks + 30; }   // 🐍 v3.1.76 祭祀儀式陶罐（傭兵）：受一般攻擊傷害 -%·每 3 秒 1 次（每傭兵獨立節流·鏡像玩家 js/04:812）
    // 盾牌/臂甲格檔（同玩家公式；經典模式停用·🏺 v3.5.27 長槍＋塔盾成對＝100%且經典亦可·鏡像玩家）
    { let _alp = ally.eq && ally.eq.shield && ally.eq.shield.id === 'relic_guard_towershield' && ally.eq.wpn && ally.eq.wpn.id === 'relic_bk_lance';
      let _aRsBlock = (!player.classicMode && d && d.block > 0) ? Math.min(35, d.block) : 0;
      if ((ally.eq && ally.eq.shield || _aRsBlock > 0) && (!player.classicMode || _alp)) { let _sh = (ally.eq && ally.eq.shield) ? DB.items[ally.eq.shield.id] : null; let _ab = ((_sh && _sh.block) ? _sh.block : 0) + _aRsBlock; let _bc = _alp ? 100 : (_ab > 0 ? Math.min(100, (heavy ? _ab : _ab * 0.3)) : 0); if (_bc > 0 && Math.random() * 100 < _bc) totalDmg = Math.floor(totalDmg * 0.5); } }
    totalDmg = Math.floor(totalDmg * mobRageDmgMult(mob) * (typeof egMobOutgoingDmgMult === 'function' ? egMobOutgoingDmgMult(mob) : 1));   // 🔥 狂暴／霸主狂化（攻擊傭兵）
    if (isBasicAttack && typeof ironGuardTauntWeakensAttack === 'function' && ironGuardTauntWeakensAttack(mob)) totalDmg = Math.floor(totalDmg * 0.88);   // 🔮 鐵衛 5/5：受嘲諷目標的一般攻擊與技能傷害 -12%
    totalDmg = Math.max(1, Math.floor(Math.max(1, totalDmg) * riftDamageMult()));   // 🌀 裂痕加成（與玩家一致）
    totalDmg = Math.max(0, Math.floor(totalDmg * raceDrMult(ally, mob)));   // 🏺 v3.7.52 隨從的護身斗篷（傭兵·物理）
    totalDmg = allyDollDamageReduced(ally, totalDmg);   // 🆕 v2.6.10 #3：魔法娃娃機率減免（受物理傷害）
    totalDmg = shieldDmgReduceProc(ally, totalDmg);   // 🌑 v3.3.33 反叛者的盾牌（傭兵鏡像·物理）
    // 🏺 v3.1.80 魅魔女皇的誘惑（傭兵）：受一般攻擊 dmgReflect% 機率反射相同傷害＋免疫（鏡像玩家 enemyPhysicalAttack）
    if ((d.dmgReflect || 0) > 0 && totalDmg > 0 && mob.curHp > 0 && Math.random() * 100 < d.dmgReflect) {
        let _rf = Math.max(1, Math.floor(totalDmg * fragileMult(mob)));
        let _rfBf = mob.curHp;
        mob.curHp -= _rf; mob.justHit = 'magic'; mobWake(mob);
        _dpsAllyReact(ally, _rfBf, _rf);   // 🎯 DPS：反射傷害歸該傭兵（並供玩家反應視窗扣除）
        logCombat(`<span class="font-bold" style="color:#f0abfc;text-shadow:0 0 6px #d946ef;">【魅魔女皇的誘惑】</span>魅惑反噬！<span class="${getMobColor(mob.lv)}">${mob.n}</span> 承受了 ${_rf} 點傷害，協力·${ally._allyName} 免疫了此次攻擊。`, 'magic');
        if (mob.curHp <= 0) { let _mi = mapState.mobs.findIndex(m => m && m.uid === mob.uid); if (_mi !== -1) killMob(_mi); }
        return;
    }
    ally.curHp -= totalDmg;
    if (isBasicAttack && typeof egOnMobDealHit === 'function') egOnMobDealHit(mob, ally, totalDmg);
    if (typeof triggerShilenGuardianShield === 'function') triggerShilenGuardianShield(ally, true);
    if (isBasicAttack && totalDmg > 0) corrosiveJellySkinOnBasicHit(mob, ally);
    // 🏺 v3.7.52 高崙的生命印記（傭兵）：受到重擊時 MR-100·3 秒（js/02 通用消費·js/03 到期重算；含遺物石串聯）
    if (heavy) {
        let _gmda = (ally.eq && ally.eq.helm) ? DB.items[ally.eq.helm.id] : null;
        if ((_gmda && _gmda.golemMarkDebuff) || (typeof rsHasFlag === 'function' && rsHasFlag(ally, 'golemMarkDebuff'))) {
            let _gmaWas = (ally._golemMrDebuffUntil || 0) > state.ticks;
            ally._golemMrDebuffUntil = state.ticks + golemMarkDurationTicks();
            if (!_gmaWas && typeof _allyLevelRecompute === 'function') _allyLevelRecompute(ally);
        }
    }
    // 🏺 長老的黑曜水晶球（傭兵）：承受重擊後免費對敵方全體施放龍捲風。
    if (heavy && ally.curHp > 0 && ally.eq && ally.eq.shield) {
        let _ctd = DB.items[ally.eq.shield.id];
        if (_ctd && _ctd.crushTornado) {
            logCombat(`<span class="font-bold" style="color:#86efac;text-shadow:0 0 6px #16a34a;">【協力·${ally._allyName}·${_ctd.n}】</span>球心風暴掙脫束縛，龍捲風席捲敵陣！`, 'player-special', 'mercenary');
            let _ctm = mapState.mobs.find(m => m && m.curHp > 0 && !m._dead);
            if (_ctm && typeof allyProcFreeMagicSkill === 'function') allyProcFreeMagicSkill(ally, _ctm, 'sk_tornado', 0, false, _ctd);
        }
    }
    if (totalDmg > 0 && !ally._stunCycle) { ally._atkCd = (ally._atkCd || 0) + ((ally.d && ally.d.hitstun) || 0); ally._stunCycle = true; }   // ⚔️ 天堂職業硬直（傭兵·物理）：延遲下次攻擊·每週期一次
    logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 攻擊 <span class="text-sky-300 font-bold">協力·${ally._allyName}</span>，造成 ${totalDmg} 點傷害。`, 'enemy', 'enemy');
    allyReflectOnHit(ally, mob, totalDmg, false);   // 🆕 v2.6.14 #5c：受物理反射（疼痛歡愉/致命身軀/泰坦岩石）
    if ((d.thornsDmg || 0) > 0 && mob.curHp > 0 && totalDmg > 0) {   // 🦔 v3.1.76 犰狳尖刺頭盔（傭兵）：受擊固定反傷（鏡像玩家 js/04:875）
        let _th = d.thornsDmg;
        let _thBf = mob.curHp;
        mob.curHp -= _th; mob.justHit = 'magic'; mobWake(mob);
        _dpsAllyReact(ally, _thBf, _th);   // 🎯 DPS：荊棘反傷歸該傭兵（並供玩家反應視窗扣除）
        logCombat(`<span class="font-bold" style="color:#a3a3a3;">【尖刺】</span>協力·${ally._allyName} 的尖刺回擊，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_th} 點傷害。`, 'magic');
        if (mob.curHp <= 0) { let _mi = mapState.mobs.findIndex(m => m && m.uid === mob.uid); if (_mi !== -1) killMob(_mi); }
    }
    if ((d.hurtExplode || 0) > 0 && totalDmg > 0) _dpsAllyReactWrap(ally, () => bombFlowerExplode(ally));   // 💥 v3.1.76 爆彈花蕊（傭兵）：受物理傷害爆裂（自傷扣 curHp·倒地由下方檢查結算）；🎯 DPS 歸該傭兵
    if (totalDmg > 0) _allyRelicOnDamageHeal(ally);   // 🏺 v3.1.76 白螞蟻蛋殼（傭兵）：受擊自癒（每傭兵獨立冷卻·可救回 <=0 血）
    if (totalDmg > 0 && typeof rsOnHurt === 'function') rsOnHurt(ally, mob, totalDmg, true, heavy);   // 💎 v7.0 遺物石傭兵受擊觸發（含重擊旗標）
    // 🌅 牛鬼之子／牛鬼：一般攻擊命中傭兵時，以該傭兵自己的 MR、毒免疫與異常抵抗判定中毒。
    if (ally.curHp > 0 && mob.onHitPoison && !d.immPoison) {
        let _ohp = mob.onHitPoison;
        let _ohc = Math.max(0, ((_ohp.pbase !== undefined ? _ohp.pbase : 150) - (d.mr || 0)) / 2);
        if (Math.random() * 100 < _ohc) {
            if (allyStatusResisted(ally, 'poison')) logCombat(`<span class="text-sky-300 font-bold">協力·${ally._allyName} 抵抗了中毒！</span>`, 'magic');
            else {
                let _ohD = Math.floor((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * (_ohp.d || 10) * mobRageDmgMult(mob));
                ally.statuses.poison = (_ohp.dur || 20) * 10;
                ally.statuses.poisonDmg = _ohD;
                ally.statuses.poisonTick = (_ohp.tick || 5) * 10;
                logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的${_ohp.skn || '毒素'}使協力·${ally._allyName}中毒了！每 ${_ohp.tick || 5} 秒受到 ${_ohD} 點固定傷害。`, 'enemy');
            }
        }
    }
    if (totalDmg > 0 && ally.curHp > 0 && typeof allyRapidfire === 'function') _dpsAllyReactWrap(ally, () => allyRapidfire(ally, true, true));   // 🏺 地精靈王的抗拒（傭兵）：受擊強制連射，經典亦可；🎯 DPS 歸該傭兵
    if (ally.curHp <= 0) { ally.curHp = 0; ally._downed = true; ally._reviveCd = 150; logCombat(`<span class="text-amber-400 font-bold">協力傭兵 ${ally._allyName} 倒下了！（可用返生術立即復活，或 15 秒後自動使用復活卷軸，或回村免費復活）</span>`, 'enemy', 'enemy'); try { renderSquadPanel(); } catch (e) {} }
}

function pvpChaoticDeathItemLoss() {
    if (!player || !player.eq || !Array.isArray(player.inv)) return;
    if (typeof isSiegeArea === 'function' && isSiegeArea(mapState.current)) return;   // 🏰 攻城區死亡不噴裝：邪惡玩家亦免除隨機遺失物品
    if (typeof pvpClampAlignment === 'function' && pvpClampAlignment(player.alignmentValue) >= -10000) return;
    if (typeof pvpClampAlignment !== 'function' && (Number(player.alignmentValue) || 0) >= -10000) return;
    if (Math.random() >= 0.01) return;
    let candidates = [];
    for (let slot in player.eq) {
        let it = player.eq[slot];
        if (it && it.id && DB.items[it.id] && !it.lock && !DB.items[it.id].noSell && !DB.items[it.id].noJunk) candidates.push({ kind: 'eq', slot: slot, item: it });   // 🔒 鎖定件與任務/收集冊類（noSell/noJunk）不列入掉落池，與全專案其他破壞性路徑一致
    }
    player.inv.forEach((it, index) => {
        if (it && it.id && DB.items[it.id] && !it.lock && !DB.items[it.id].noSell && !DB.items[it.id].noJunk) candidates.push({ kind: 'inv', index: index, item: it });
    });
    if (!candidates.length) return;
    let pick = candidates[Math.floor(Math.random() * candidates.length)];
    let name = (typeof getItemFullName === 'function') ? getItemFullName(pick.item) : (DB.items[pick.item.id] ? DB.items[pick.item.id].n : pick.item.id);
    // 🗃️ v3.5.74 遺失紀錄：保存完整物品快照 player.pvpLostItems（含強化/詞綴/屬性）
    //    🕊️ v3.6.84 接上聖使阿卡塔「裝備贖回」（1000 龍鑽指定贖回一件）→ 上限依用戶規格改為 **5 件**，滿了淘汰最舊。
    try {
        if (!Array.isArray(player.pvpLostItems)) player.pvpLostItems = [];
        player.pvpLostItems.push({ t: Date.now(), from: pick.kind, slot: pick.kind === 'eq' ? pick.slot : null, item: JSON.parse(JSON.stringify(Object.assign({}, pick.item, { cnt: 1 }))) });
        if (player.pvpLostItems.length > 5) player.pvpLostItems = player.pvpLostItems.slice(-5);
    } catch (e) {}
    if (pick.kind === 'eq') {
        if ((pick.item.cnt || 1) > 1) pick.item.cnt -= 1;
        else player.eq[pick.slot] = null;
    } else {
        let live = player.inv[pick.index];
        if (!live || live !== pick.item) live = player.inv.find(it => it === pick.item || (pick.item.uid && it && it.uid === pick.item.uid));
        if (live) {
            if ((live.cnt || 1) > 1) live.cnt -= 1;
            else player.inv = player.inv.filter(it => it !== live);
        }
    }
    logSys(`<span class="text-red-400 font-bold">邪惡值過低，死亡時遺失了 ${name}。</span>`);
    try { calcStats(); renderTabs(true); updateUI(); } catch (e) {}
}

function killPlayer() {
    if (!player || player.dead) return;
    // ✦ 王魂傳奇【浴火涅槃】：裝備不死鳥的赤焰之弓時免疫一次致死傷害（冷卻 60 秒）
    {
        let _pw = (player && player.eq && player.eq.wpn) ? DB.items[player.eq.wpn.id] : null;
        if (_pw && _pw.bossLegendPower && _pw.bossLegendPower.key === 'phoenix_rebirth' && typeof state !== 'undefined' && state.ticks >= (player._phoenixCdUntil || 0)) {
            player._phoenixCdUntil = state.ticks + 600;
            player.dead = false;
            player.hp = Math.max(1, Math.floor((player.mhp || 100) * 0.50));
            let _phDmg = Math.max(50, Math.floor((player.mhp || 100) * 0.25));
            logSys('<span class="text-amber-300 font-bold">✦【浴火涅槃】不死鳥之魂抵消了致命一擊，恢復 50% HP 並以烈焰反震全場！（冷卻 60 秒）</span>');
            logCombat('<span class="font-bold" style="color:#fb923c;text-shadow:0 0 8px #dc2626;">✦【浴火涅槃】</span>浴火重生！恢復 50% HP 並引爆不死鳥烈焰！', 'player-special');
            if (typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs)) {
                let _pUids = mapState.mobs.filter(m => m && m.curHp > 0 && !m._dead).map(m => m.uid);
                _pUids.forEach(uid => {
                    let m = mapState.mobs.find(x => x && x.uid === uid && x.curHp > 0 && !x._dead);
                    if (!m) return;
                    let _d = Math.max(1, Math.floor(_phDmg * elementCounterMult('fire', m.e) * fragileMult(m)));
                    m.curHp -= _d; m.justHit = 'fire'; m._spellHurt = true; mobWake(m);
                    if (m.curHp > 0) m._burnDot = { left: 60, dmg: Math.max(25, Math.floor(_d * 0.25)), tick: 10 };
                    logCombat(`【浴火涅槃】烈焰反震 <span class="${getMobColor(m.lv)}">${m.n}</span>，造成 ${_d} 點火屬性傷害！`, 'player-special');
                    if (m.curHp <= 0) {
                        let ri = mapState.mobs.findIndex(x => x && x.uid === uid && !x._dead);
                        if (ri !== -1) killMob(ri);
                    }
                });
            }
            if (typeof renderMobs === 'function') renderMobs();
            if (typeof updateUI === 'function') updateUI();
            return;
        }
    }
    if (typeof lrTryPhase10DeathSave === 'function' && lrTryPhase10DeathSave()) return;   // ✨ v7.1 終極返生術不朽甦生／生命呼喚庇護
    player.hp = 0;
    player.dead = true; // 保持死亡狀態，停止遊戲計時
    // ⚔️ v3.7.9 決鬥落敗＝完全無損失（用戶拍板）：決鬥贏沒有獎勵，輸也不該有真實損失。
    //    以下全部跳過——性向/復仇名單結算、紅名噴裝、經典經驗損失、復活按鈕（結束後由 js/28 自動送回古魯丁）。
    //    ⚠️ 決鬥對手帶 trollPlayer 標記，不擋的話會被當成一次真的白目玩家擊殺來結算。
    //    ⚠️ 閘門單一真相＝js/28 `pvpArenaDeathExempt()`（決鬥進行中 ＋ 人在競技場，兩者同時成立才豁免）。
    let _duelDeath = (typeof pvpArenaDeathExempt === 'function') && pvpArenaDeathExempt();
    if (!_duelDeath) {
        let _pvpKillers = mapState.mobs.filter(m => m && m.trollPlayer);
        if (_pvpKillers.length && typeof pvpOnPlayerDeath === 'function') pvpOnPlayerDeath(_pvpKillers);
        if (player.trollPlayers && player.trollPlayers.length) {   // 😤 被白目玩家擊殺(場上有白目即視為其戰果)：仇恨解除·離場；🐛 v3.5.74 稽核修#3：付費復仇追殺(pvpRevenge/noExpire)不因死亡解除（10 萬不蒸發·之後仍會遭遇）
            let _tn = mapState.mobs.filter(m => m && m.trollPlayer).map(m => m.n);
            if (_tn.length) {
                let _n0 = player.trollPlayers.length;
                player.trollPlayers = player.trollPlayers.filter(t => t && (t.pvpRevenge || t.noExpire || !_tn.includes(t.n)));
                if (player.trollPlayers.length !== _n0) logSys("<span class=\"text-rose-300\">白目玩家心滿意足地離開了……</span>");
            }
        }
    }
    // 死亡時清除所有召喚物與召喚 buff（迷魅術/造屍術/召喚屬性精靈/召喚強力屬性精靈一致處理），
    // 與復活流程同步，避免狀態殘留；復活後由自動施放重新召喚。
    player.summon = null;
    player.charmed = null;
    player.buffs.sk_charm = 0;
    // 🧙 v3.2.39 稽核修：v2 召喚實體也在死亡當下消散（summonV2Tick 被 !player.dead 閘住，死亡期間跑不到它的清理分支）
    if (player.summonsV2 && player.summonsV2.length) { player.summonsV2 = []; try { if (typeof renderSummonPanel === 'function') renderSummonPanel(true); } catch (e) {} }
    if (typeof necroDismissAll === 'function') necroDismissAll();   // 🏺 v3.8.12 骷髏復生實體同樣於玩家死亡時全數消散
    if (typeof cpClearGiltasDomain === 'function') cpClearGiltasDomain();   // 🌑 v4.8→v5.0 玩家陣亡即時清除吉爾塔斯異界領域、血壁預警與 HUD
    state._giltasExitAt = null;
    // 協力傭兵：死亡當下不解散；改由「祈求復活回城」時解散（原地復活/返生術/復活卷軸則保留）
    player.skills.forEach(s => { if(DB.skills[s] && DB.skills[s].summon) player.buffs[s] = 0; });
    // 🔮 幻術士：死亡時一併清除立方/幻象/化身/疼痛等增益（與召喚一致；復活後由自動施放重新展開）
    if(player.cls === 'illusion') player.skills.forEach(s => { let _d = DB.skills[s]; if(_d && (_d.cube || _d.lrCubeAura || _d.illuSummon || _d.painReflect || _d.dmgTakenReduce)) player.buffs[s] = 0; });
    // 📜 v4.15 主線劇情 BOSS 戰安全保護：戰敗不扣經驗、不噴裝，直接撤回所屬安全區並可隨時重戰
    if (typeof storyOnPlayerDeath === 'function' && storyOnPlayerDeath()) return;
    // 🌀 時空裂痕：死亡＝結束挑戰——不損失經驗（含經典模式）、不需手動復活，自動回到時空裂痕入口（無原地復活）
    if (state.riftRun) {
        logSys('<span class="text-red-500 font-bold text-lg">你在時空裂痕中力竭倒下……（時空裂痕：死亡不損失經驗）</span>');
        logCombat('你的角色已經死亡。', 'enemy');
        riftEndRun();   // 結算停留時間排名＋產生待領獎勵（並清 state.riftRun）
        player.dead = false;
        player.statuses = { stun: 0, freeze: 0, stone: 0, poison: 0, poisonDmg: 0, poisonTick: 0, burn: 0, burnDmg: 0, burnTick: 0, scald: 0, scaldDmg: 0, scaldTick: 0, bleed: 0, bleedDmg: 0, bleedTick: 0, sleep: 0, silence: 0, paralyze: 0, magicseal: 0, armorBreak: 0, slowAtk: 0, cleave: 0, evilAura: 0 };   // ⚠️ 補齊 armorBreak/slowAtk/cleave/evilAura：漏鍵會讓 js/03 的到期還原永遠列舉不到（下方已有 calcStats）
        document.getElementById('btn-revive').classList.add('hidden');
        { let ip = document.getElementById('btn-revive-inplace'); if(ip) ip.classList.add('hidden'); }
        setMapSelectors('town_rift');
        calcStats();
        changeMap(true);   // 進入入口安全區：補滿 HP/MP、清狀態、渲染入口（含領獎按鈕）
        saveGame();
        return;
    }
    if (!_duelDeath) pvpChaoticDeathItemLoss();   // ⚔️ 決鬥落敗不噴裝（即使是紅名）
    let msg = "你的角色已經死亡。（死亡不損失經驗值。）";
    let _siegeDeath = (typeof isSiegeArea === 'function' && typeof mapState !== 'undefined' && mapState && isSiegeArea(mapState.current));
    // 🎮 經典模式：死亡損失「該等級最大經驗」的 5%（v3.0.15 由 10% 調降·per-level 進度，最多扣到該等級 0% → 不會降等）
    if (_duelDeath) {
        msg = '你在決鬥中倒下了。<span class="text-emerald-300">（決鬥落敗：不損失經驗、不掉落裝備、不影響性向值）</span>';
    } else if (player.classicMode && !_siegeDeath) {
        let _lossCap = Math.floor((getExpReq(player.lv) || 0) * 0.05);
        let _before = player.exp;
        player.exp = Math.max(0, player.exp - _lossCap);
        let _actualLoss = _before - player.exp;
        msg = `你的角色已經死亡。<span class="text-red-300">（經典模式：損失了 ${_actualLoss} 點經驗）</span>`;
        // 🕊️ 死亡紀錄（聖使阿卡塔·亞丁·經典限定）：只記「實際扣掉的經驗」（下限夾 0 後的差額）——當級 0% 死亡損失 0 → 不建檔，杜絕買回沒失去的經驗；上限 10 筆，滿了淘汰最舊；隨 player 入存檔（逐角色獨立）
        if (_actualLoss > 0) {
            if (!Array.isArray(player.deathLog)) player.deathLog = [];
            player.deathLog.push({ lv: player.lv, loss: _actualLoss, t: Date.now() });
            while (player.deathLog.length > 10) player.deathLog.shift();
        }
    } else if (player.classicMode && _siegeDeath) {
        msg = '你的角色已經死亡。<span class="text-amber-300">（攻城區：死亡不損失經驗值。）</span>';
    }

    // 顯示系統與戰鬥日誌
    logSys(`<span class="text-red-500 font-bold text-lg">${msg}</span>`);
    logCombat(`你的角色已經死亡。`, 'enemy');
    
    // 重新顯示「祈求復活」按鈕（⚔️ 決鬥落敗除外：改由 js/28 的決鬥結果視窗處理——選「繼續」就地整備、選「回村莊」送回古魯丁，兩條路都會解除死亡，不必也不該手動復活）
    if (!_duelDeath) {
        document.getElementById('btn-revive').classList.remove('hidden');
        updateReviveInPlaceBtn();   // 視條件顯示「原地復活」按鈕
    }
    // 🛡️ v4.63.1 (N-5)：一般死亡懲罰結算後先寫出「安全區存活版」快照，再更新 UI（明文排除決鬥／時空裂痕／已提早 return 的主線劇情戰）
    if (!_duelDeath && !(typeof state !== 'undefined' && state && state.riftRun) && typeof saveGameAfterDeath === 'function') {
        saveGameAfterDeath();
    }
    updateUI();
}

// 🤝 Phase4：怪物魔法施放分派。攻擊型(傷害 sk.dmg／CC・DoT 異常狀態)→「全體名單」打玩家+全部傭兵·否則依仇恨權重抽單一受害者(玩家或某傭兵)。其餘(自我增益/治癒/驅散/破甲/邪氣/物理追擊)照原樣交給 applyMobMagic(對玩家或自身)。
// 🌑 v3.3.33 血壁空間（吉爾塔斯·黑暗妖精聖地.md）：mob._reflectWall={kind,until} 期間內，受到該類型（近距離/遠距離/魔法）傷害→反彈同等傷害給攻擊方（玩家或該傭兵）。
//    🌑 v3.4.14 覆蓋規則統一（玩家傭兵完全一致）：反射＝「普攻主擊＋主動技能直擊」（物理依武器近/遠、魔法=magic）；不反射＝武器特效 proc/雙擊/副手/連射/魔擊/魔爆/龍擊/穿透波及/反擊/居合/受擊荊棘/DoT(毒血灼燒立方風暴)/寵物/召喚。玩家掛點 js/04:132＋js/03 奇古獸＋js/07(魔法/物理/屠宰/咆哮/粉碎/心破/會心)；傭兵掛點 js/06 鏡像同名路徑；傭兵中央匯流 _allyDamageMob 已移除反射（僅承載 proc 類）。
//    掛點＝玩家一般攻擊(playerAttack)/玩家法術(js/07 castSkill)/傭兵一般攻擊(js/06)；DoT/寵物/召喚物傷害不反彈（召喚物無HP池概念沿用舊規）。
// 🌅 巨大骷髏的「恐怖的面貌」僅共用 _reflectWall 資料，不共用血壁覆蓋範圍：另由 terrorVisageOnDamage 補上玩家/傭兵觸發魔法、雙擊/副手、連射、寵物與召喚；中毒、灼燒、出血等持續傷害不掛免疫。
// 🛡️ v3.6.20 反擊屏障消費（玩家NPC二模板·騎士）：屏障 1 層·受到玩家/傭兵直擊傷害時消耗並立即對「施傷者」反打一次一般攻擊。
//    掛點＝reflectWallOnDamage 頂部（全部 18 個直擊呼叫點自動涵蓋·DoT/寵物/召喚傷害不經此函式故不觸發·與血壁慣例一致）。
//    先歸零再反擊：反擊引發的荊棘/反射回傷再進到本函式時屏障已 0 → 不會無限往返。致死打擊（curHp<=0）不反擊。
function trollCounterBarrierOnDamage(mob, dmg, ally) {
    if (!mob || !(dmg > 0) || !((mob._counterBarrier || 0) > 0) || mob.curHp <= 0 || mob._dead) return;
    mob._counterBarrier = 0;
    logCombat(`<span class="font-bold" style="color:#fbbf24;">【反擊屏障】</span><span class="${getMobColor(mob.lv)}">${mob.n}</span> 的屏障回應了攻擊！`, 'enemy');
    if (ally) { if (typeof enemyAttackAlly === 'function') enemyAttackAlly(mob, ally); }
    else if (!player.dead) enemyPhysicalAttack(mob, mapState.mobs.indexOf(mob), 0);
}
// 🌑 v5.0 反擊／血壁空間 10 秒倒數預警系統（吉爾塔斯全階段共用：先預告即將反射的類型並倒數 10 秒，讓玩家有充裕反應時間）
function startMobReflectWallWarn(mob, sk, isOpening) {
    if (!mob || mob.curHp <= 0 || mob._dead) return false;
    let nowT = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
    if (mob._reflectWallWarn && nowT < mob._reflectWallWarn.activateTick) return false;
    if (mob._reflectWall && !mob._reflectWall.block && nowT <= mob._reflectWall.until) return false;
    let _kinds = ['melee', 'ranged', 'magic'];
    let _k = (sk && sk._fixedKind && _kinds.includes(sk._fixedKind)) ? sk._fixedKind : _kinds[Math.floor(Math.random() * _kinds.length)];
    let _warnSec = (sk && sk.warnSec > 0) ? sk.warnSec : 10;
    let _warnTicks = Math.round(_warnSec * 10);
    let _dur = (sk && sk.dur) || 10;
    let _cd = (sk && sk.cd) || 140;
    let _skn = (sk && sk.skn) || '血壁空間';
    mob._reflectWallWarn = {
        kind: _k,
        skn: _skn,
        dur: _dur,
        cd: _cd,
        warnTicks: _warnTicks,
        startTick: nowT,
        activateTick: nowT + _warnTicks,
        opening: !!isOpening
    };
    if (!mob._magCd) mob._magCd = {};
    if (mob.mag4 && mob.mag4.type === 'reflectwall') {
        mob._magCd.mag4 = Math.max(mob._magCd.mag4 || 0, _warnTicks + _cd);
    }
    let _kLabel = { melee: '近距離', ranged: '遠距離', magic: '魔法' }[_k] || _k;
    logCombat(`<span class="font-bold" style="color:#fbbf24;text-shadow:0 0 8px #dc2626;">⚠️【${isOpening ? '開場・' : ''}${_skn} 預警｜${_warnSec} 秒倒數】</span><span class="${getMobColor(mob.lv)}">${mob.n}</span> 正在凝聚反擊結界，<b>${_warnSec} 秒後</b>將展開 <b class="text-rose-300">${_kLabel}反射</b>（持續 ${_dur} 秒），請立即準備應對！`, 'enemy');
    if (typeof state !== 'undefined' && state && !state.ff) {
        if (typeof _mobAnimTrigger === 'function') { try { _mobAnimTrigger(mob, 'skill'); } catch (e) {} }
        if (typeof cpVfxReflectCountdownPulse === 'function') { try { cpVfxReflectCountdownPulse(mob, _warnSec, _kLabel, true); } catch (e) {} }
        if (typeof cpUpdateReflectWallHud === 'function') { try { cpUpdateReflectWallHud(); } catch (e) {} }
        if (typeof renderMobs === 'function') { try { renderMobs(); } catch (e) {} }
    }
    return true;
}

function tickMobReflectWallWarn(mob) {
    if (!mob || typeof state === 'undefined' || !state) return;
    let nowT = state.ticks || 0;
    if (mob.curHp <= 0 || mob._dead) {
        if (mob._reflectWallWarn) mob._reflectWallWarn = null;
        return;
    }
    if (mob._reflectWall && !mob._reflectWall.block && nowT > mob._reflectWall.until) {
        mob._reflectWall = null;
        if (!state.ff) {
            if (typeof cpUpdateReflectWallHud === 'function') { try { cpUpdateReflectWallHud(); } catch (e) {} }
            if (typeof renderMobs === 'function') { try { renderMobs(); } catch (e) {} }
        }
    }
    let w = mob._reflectWallWarn;
    if (!w) return;
    let left = w.activateTick - nowT;
    let _kLabel = { melee: '近距離', ranged: '遠距離', magic: '魔法' }[w.kind] || w.kind;
    if (left <= 0) {
        mob._reflectWallWarn = null;
        mob._reflectWall = { kind: w.kind, until: nowT + (w.dur || 10) * 10, skn: w.skn };
        if (!mob._magCd) mob._magCd = {};
        if (mob.mag4 && mob.mag4.type === 'reflectwall') {
            mob._magCd.mag4 = Math.max(mob._magCd.mag4 || 0, w.cd || mob.mag4.cd || 140);
        }
        logCombat(`<span class="font-bold" style="color:#f87171;text-shadow:0 0 8px #dc2626;">🩸【${w.skn} 展開】</span><span class="${getMobColor(mob.lv)}">${mob.n}</span> 反擊結界成型，正式獲得 <b>${_kLabel}反射</b>（${w.dur || 10} 秒）！`, 'enemy');
        if (!state.ff) {
            if (typeof cpVfxBloodWallOpen === 'function') { try { cpVfxBloodWallOpen(mob, w.kind); } catch (e) {} }
            if (typeof cpUpdateReflectWallHud === 'function') { try { cpUpdateReflectWallHud(); } catch (e) {} }
            if (typeof renderMobs === 'function') { try { renderMobs(); } catch (e) {} }
        }
        return;
    }
    if (!state.ff) {
        if (left === 30 || left === 20 || left === 10) {
            let sec = Math.round(left / 10);
            logCombat(`<span class="font-bold text-amber-300">⏳【反擊預警・倒數 ${sec} 秒】</span>${mob.n} 的【${w.skn}】將於 <b>${sec} 秒後</b>展開 <b class="text-rose-300">${_kLabel}反射</b>！`, 'enemy');
            if (typeof cpVfxReflectCountdownPulse === 'function') { try { cpVfxReflectCountdownPulse(mob, sec, _kLabel, false); } catch (e) {} }
            if (typeof renderMobs === 'function') { try { renderMobs(); } catch (e) {} }
        } else if (left % 10 === 0) {
            if (typeof renderMobs === 'function') { try { renderMobs(); } catch (e) {} }
        }
    }
}

function reflectWallOnDamage(mob, dmg, kind, ally) {
    trollCounterBarrierOnDamage(mob, dmg, ally);   // 🛡️ v3.6.20 反擊屏障：獨立於血壁判定（無 _reflectWall 也要跑）
    if (!mob || !mob._reflectWall || !(dmg > 0)) return;
    let rw = mob._reflectWall;
    if (state.ticks > rw.until) { mob._reflectWall = null; return; }
    if (rw.kind !== kind) return;
    // 🌅 恐怖的面貌（block:true·巨大骷髏）：攔截該類傷害——把剛扣的血補回（含致死打擊：所有掛點的 killMob 判定都在本呼叫之後，故補血先於死亡判定）；訊息每秒節流
    if (rw.block) {
        if (mob._dead) return;
        mob.curHp = Math.min(mob.hp, mob.curHp + dmg);
        let _now = Date.now();
        if (!reflectWallOnDamage._blockLogAt || _now - reflectWallOnDamage._blockLogAt >= 1000) {
            reflectWallOnDamage._blockLogAt = _now;
            logCombat(`<span class="font-bold" style="color:#a78bfa;">【恐怖的面貌】</span><span class="${getMobColor(mob.lv)}">${mob.n}</span> 免疫了${{ melee: '近距離', ranged: '遠距離', magic: '魔法' }[rw.kind] || rw.kind}傷害！`, 'enemy');
        }
        return;
    }
    if (mob.curHp <= 0) return;
    let _k = { melee: '近距離', ranged: '遠距離', magic: '魔法' }[rw.kind] || rw.kind;
    if (ally) {
        ally.curHp -= dmg;
        logCombat(`<span class="font-bold" style="color:#f87171;text-shadow:0 0 6px #dc2626;">【血壁空間】</span><span class="${getMobColor(mob.lv)}">${mob.n}</span> 反彈了${_k}傷害，協力·${ally._allyName} 受到 ${dmg} 點傷害！`, 'enemy');
        if (ally.curHp <= 0) { ally.curHp = 0; ally._downed = true; ally._reviveCd = 150; logCombat(`<span class="text-amber-400 font-bold">協力傭兵 ${ally._allyName} 倒下了！（可用返生術立即復活，或 15 秒後自動使用復活卷軸，或回村免費復活）</span>`, 'enemy'); try { renderSquadPanel(); } catch (e) {} }
    } else {
        player.hp -= dmg;
        if (typeof egIsReaperBoss === 'function' && egIsReaperBoss(mob) && typeof egOnMobDealHit === 'function') egOnMobDealHit(mob, player, dmg, false);
        if (typeof triggerShilenGuardianShield === 'function') triggerShilenGuardianShield(player, false);
        logCombat(`<span class="font-bold" style="color:#f87171;text-shadow:0 0 6px #dc2626;">【血壁空間】</span><span class="${getMobColor(mob.lv)}">${mob.n}</span> 反彈了${_k}傷害，你受到 ${dmg} 點傷害！`, 'enemy');
        if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer();
    }
}
// 🌅 恐怖的面貌專用補掛點：只處理巨大骷髏的 block，不改吉爾塔斯血壁的反射範圍。
// 傷害必須已先從 curHp 扣除；回傳 true 代表本次傷害被對應免疫完整抵銷。
function terrorVisageOnDamage(mob, dmg, kind) {
    if (!mob || !mob._reflectWall || !mob._reflectWall.block || !(dmg > 0)) return false;
    let before = mob.curHp;
    reflectWallOnDamage(mob, dmg, kind, null);
    return mob.curHp > before;
}
// 🛡️ v3.3.33 反叛者的盾牌（黑暗妖精聖地.md）：受到傷害時 rate(+per×強化)% 機率該次傷害 -amt（玩家＋傭兵、物理＋魔法四路徑共用）
function shieldDmgReduceProc(who, dmg) {
    if (!(dmg > 0) || !who || !who.eq || !who.eq.shield) return dmg;
    let it = who.eq.shield, d0 = DB.items[it.id];
    if (!d0 || !d0.dmgReduceProc) return dmg;
    let p = d0.dmgReduceProc, rate = (p.rate || 0) + (p.per || 0) * (it.en || 0);
    if (Math.random() * 100 >= rate) return dmg;
    logCombat(`<span class="font-bold" style="color:#93c5fd;">【${d0.n}】</span>盾牌吸收了部分衝擊（傷害 -${p.amt || 50}）。`, 'player');
    return Math.max(0, dmg - (p.amt || 50));
}
// 🐉 v3.9.5 副本／高階頭目異常狀態命中率保底（解決終局高抗魔 MR 350~600+ 導致 (pbase-MR)/2 歸零、副本王負面魔法永遠放不到玩家的問題）：
//   - 一般怪物與低等頭目維持原公式 Math.max(0, (pbase - mr) / 2)。
//   - 六龍副本頭目（state.antharas）與高階副本／終局頭目（mob.boss）：高 MR 仍能大幅降低命中率，但保留最低貫穿保底（龍王/Lv85+ 30%、副本區王 20%、裂痕/終局王 25%、Lv60+ 頭目 15%）。
//   - 裝備免疫旗標（immPoison/immFreeze/immStun/immBurn/immSilence/immStone/龍之魔眼10分免疫）與異常抗性%（abnormalResist…）仍 100% 照常生效。
function mobStatusHitChance(mob, pbase, mr) {
    let raw = Math.max(0, ((pbase || 0) - (mr || 0)) / 2);
    if (!mob || !mob.boss) return raw;
    let inDragonRaid = (typeof state !== 'undefined' && state && !!state.antharas);
    let inRift = (typeof state !== 'undefined' && state && !!state.riftRun);
    let lv = mob.lv || 0;
    if (inDragonRaid) return Math.max(lv >= 85 ? 30 : 20, raw);
    if (inRift || lv >= 85) return Math.max(25, raw);
    if (lv >= 60) return Math.max(15, raw);
    return raw;
}
function castMobMagic(mob, sk) {
    if (!sk) return;
    if (mob && mob.curHp > 0 && typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'skill');   // 🎞️ 序列幀：技能動作（🔒 鎖定·強制放完·播放中的新觸發被忽略）
    if (mob && mob.curHp > 0) { try { if (typeof playMobSkill === 'function') playMobSkill(mob); } catch (e) {} }   // 🔊 怪物技能(施法)音（查 MOB_SKILL_SFX·查無/缺檔靜音·冰之女王 3564）
    if (mob && mob.curHp > 0 && (mob.n === '死亡騎士' || mob.n === '真‧死亡騎士 冥皇丹特斯' || mob.n === '【闇魂】反王肯恩')) { try { if (typeof vfxCastShake === 'function') vfxCastShake(); } catch (e) {} }   // ✨ 終極頭目重招震動
    // 🔮 v3.9.11 頭目協同治療技能（如【闇魂】魔女賽尼斯施展「席琳闇癒」為場上血量比例最低的同盟頭目補血）
    if (sk.healAllies) {
        let _cands = (typeof mapState !== 'undefined' && mapState && Array.isArray(mapState.mobs) ? mapState.mobs : [])
            .filter(m => m && !m._dead && m.curHp > 0 && m.curHp < m.hp);
        if (_cands.length) {
            _cands.sort((a, b) => (a.curHp / Math.max(1, a.hp)) - (b.curHp / Math.max(1, b.hp)));
            let _ht = _cands[0];
            let _amt = Math.max(1, Math.round(_ht.hp * (sk.healPct || 0.06)));
            _ht.curHp = Math.min(_ht.hp, _ht.curHp + _amt);
            if (!state.ff) {
                logCombat(`<span class="text-fuchsia-300 font-bold">🔮 ${mob.n} 施展【${sk.skn || '席琳闇癒'}】</span>，為 <b class="text-purple-200">${_ht.n}</b> 恢復了 <b>${_amt.toLocaleString()}</b> 點生命！（優先擊殺或沉默賽尼斯可中斷治療）`, 'enemy');
                if (typeof renderMobs === 'function') renderMobs();
            }
        }
        return;
    }
    let redirectable = !!sk.dmg || ['stone', 'paralyze', 'silence', 'magicseal', 'freeze', 'sleep', 'scald', 'stun', 'slowatk', 'poison', 'burn', 'bleed', 'frost_breath', 'weaken', 'disease', 'potionfrost', 'foulwater'].includes(sk.type);   // 🌊 v3.6.20 汙濁之水：單體·依仇恨權重打玩家或某傭兵（寵物中招走 js/22）
    if (!redirectable) { applyMobMagic(mob, sk); return; }
    let allies = (player.allies || []).filter(a => a && !a._downed && !a._benched && (a.curHp || 0) > 0);
    let _petsCanMagic = !(typeof getCommandMode === 'function' && getCommandMode(player) === 'summon') && !(typeof isCommandRebinding === 'function' && isCommandRebinding(player));
    let pets = (_petsCanMagic && typeof petsOutList === 'function') ? petsOutList().filter(p => p && !p._downed && (p.hp || 0) > 0) : [];
    let sums = (typeof summonV2List === 'function') ? summonV2List().filter(s => s && !s._downed && (s.hp || 0) > 0) : [];   // 🧙 v3.2.82 召喚物加入魔法受害者池
    if (typeof necroSkeletonList === 'function') sums = sums.concat(necroSkeletonList().filter(s => s && !s._downed && (s.hp || 0) > 0));   // 🏺 v3.8.12 骷髏復生實體
    if (typeof mercSummonList === 'function') sums = sums.concat(mercSummonList());   // 🧱 v3.4.50 傭兵召喚物也入魔法受害者池（AOE 波及＋傷害型單體加權·applyMobMagicToSummon 通用）
    let guards = (typeof guardAliveList === 'function') ? guardAliveList() : [];   // 🏰 城堡護衛（同召喚物：純 CC/DoT 對其無效·僅傷害型單體加權·全體型一律波及）
    let petWeight = petAggroWeight;   // 🐾 v3.2.82 共用模組權重（含四寵覆寫）
    let _gW = (typeof guardAggroWeight === 'function') ? guardAggroWeight : (() => 4);
    let sumIn = !!sk.dmg && sums.length;   // 🧙 v3.2.82 召喚物僅「傷害型魔法」納入單體加權池（召喚物無狀態系統→純 CC/DoT 不重導向·以免免疫怪魔法變成召喚物 CC 海綿）；全體型一律波及（AOE 分支·純狀態對其自然無效）
    let guardIn = !!sk.dmg && guards.length;   // 🏰 護衛同上（無狀態系統）
    if ((typeof MOB_PARTY_AOE_SKILLS !== 'undefined') && MOB_PARTY_AOE_SKILLS.has(sk.skn)) {   // 全體：玩家＋全部非倒地傭兵/寵物/召喚物/護衛
        if (!player.dead) applyMobMagic(mob, sk);
        for (let a of allies) { if (mob.curHp <= 0) break; applyMobMagicToAlly(mob, sk, a); }
        for (let p of pets) { if (mob.curHp <= 0) break; if (typeof applyMobMagicToPet === 'function') applyMobMagicToPet(mob, sk, p); }
        for (let s of sums) { if (mob.curHp <= 0) break; if (typeof applyMobMagicToSummon === 'function') applyMobMagicToSummon(mob, sk, s); }   // 🧙 v3.2.82 全體魔法波及召喚物（只吃傷害·純狀態內部略過）
        for (let g of guards) { if (mob.curHp <= 0) break; if (typeof applyMobMagicToGuard === 'function') applyMobMagicToGuard(mob, sk, g); }   // 🏰 全體魔法波及護衛
        return;
    }
    let ironTarget = (typeof ironGuardTauntTarget === 'function') ? ironGuardTauntTarget(mob) : null;
    if (ironTarget === player) { applyMobMagic(mob, sk); return; }
    if (ironTarget) { applyMobMagicToAlly(mob, sk, ironTarget); return; }
    if (!allies.length && !pets.length && !sumIn && !guardIn) { applyMobMagic(mob, sk); return; }
    let pool = aggroVictimPool(allies);   // 🏺 聖甲蟲的孵育巢：單體指定魔法同樣「未裝備者優先」（全體魔法走上方 AOE 分支不受影響）
    allies = pool.allies;
    let _tw = (typeof victimThreatWeight === 'function') ? victimThreatWeight : (m, e, b) => b;   // 🎯 v3.7.97 仇恨制：單體魔法選敵同走 base×K+累積
    let pw = pool.playerIn ? _tw(mob, player, mercAggroWeight(player)) : 0, total = pw; for (let a of allies) total += _tw(mob, a, mercAggroWeight(a));
    for (let p of pets) total += _tw(mob, p, petWeight(p));
    if (sumIn) for (let s of sums) total += _tw(mob, s, summonAggroWeight(s));   // 🧙 v3.2.82 傷害型魔法：召喚物入池
    if (guardIn) for (let g of guards) total += _tw(mob, g, _gW(g));   // 🏰 傷害型魔法：護衛入池
    if (total <= 0) { applyMobMagic(mob, sk); return; }
    let r = Math.random() * total; r -= pw;
    if (r < 0) { applyMobMagic(mob, sk); return; }
    for (let a of allies) { r -= _tw(mob, a, mercAggroWeight(a)); if (r < 0) { applyMobMagicToAlly(mob, sk, a); return; } }
    for (let p of pets) { r -= _tw(mob, p, petWeight(p)); if (r < 0) { if (typeof applyMobMagicToPet === 'function') applyMobMagicToPet(mob, sk, p); return; } }
    if (sumIn) for (let s of sums) { r -= _tw(mob, s, summonAggroWeight(s)); if (r < 0) { if (typeof applyMobMagicToSummon === 'function') applyMobMagicToSummon(mob, sk, s); return; } }   // 🧙 v3.2.82
    if (guardIn) for (let g of guards) { r -= _tw(mob, g, _gW(g)); if (r < 0) { if (typeof applyMobMagicToGuard === 'function') applyMobMagicToGuard(mob, sk, g); return; } }   // 🏰 護衛
    if (pool.playerIn) applyMobMagic(mob, sk);
    else if (allies.length) applyMobMagicToAlly(mob, sk, allies[allies.length - 1]);
    else if (pets.length && typeof applyMobMagicToPet === 'function') applyMobMagicToPet(mob, sk, pets[pets.length - 1]);
    else if (sumIn && sums.length && typeof applyMobMagicToSummon === 'function') applyMobMagicToSummon(mob, sk, sums[sums.length - 1]);
    else applyMobMagic(mob, sk);
}
// 🏺 statusHealHp（牛鬼之子的黑戒·傭兵鏡像）：與玩家 _playerStatusSnap/_statusInflictHeal 同型——
//    比對「本次是否有新轉正的異常狀態鍵」，有就依傭兵自身裝備的 statusHealHp 總和補血。逐傭兵獨立 depth。
function _allyStatusSnap(ally) {
    if (!ally || !ally.statuses || !(equippedStatusHealAmount(ally) > 0)) return null;
    let s = {}; for (let k in ally.statuses) if (statusHealTimerKey(k) && ally.statuses[k] > 0) s[k] = 1;
    return s;
}
function _allyStatusInflictHeal(ally, beforeKeys) {
    if (!beforeKeys || !ally || !ally.statuses || ally._downed) return;
    let heal = equippedStatusHealAmount(ally);
    if (!heal) return;
    for (let k in ally.statuses) {
        if (statusHealTimerKey(k) && ally.statuses[k] > 0 && !beforeKeys[k]) {
            ally.curHp = Math.min(ally.mhp || 1, (ally.curHp || 0) + heal);
            logCombat(`<span class="text-emerald-300 font-bold">【異常回復】</span>協力·${ally._allyName} 因異常狀態激發生機，恢復了 ${heal} 點 HP。`, 'heal', 'mercenary');
            return;
        }
    }
}
// 🤝 Phase4：怪物攻擊型魔法作用於「協力傭兵」（applyMobMagic 玩家路徑的精簡鏡像：傷害＋CC/DoT 狀態·用 ally.d.mr/屬抗/dr·扣 ally.curHp·倒地）。玩家專屬層（娃娃抵抗/月光/暗影閃避/魔法屏障/鐵衛5/反射/castleGuard/魔法屏障卷軸）一律不套用。
function applyMobMagicToAlly(mob, sk, ally) {
    let _snap = _allyStatusSnap(ally);
    try { return _applyMobMagicToAllyInner(mob, sk, ally); }
    finally { _allyStatusInflictHeal(ally, _snap); }
}
function _applyMobMagicToAllyInner(mob, sk, ally) {
    if (!mob || mob.curHp <= 0 || !ally || ally._downed || (ally.curHp || 0) <= 0 || !sk) return;
    let d = ally.d || {};
    if (!ally.statuses) ally.statuses = {};
    let st = ally.statuses, mr = d.mr || 0, nm = '協力·' + ally._allyName;
    // 🏺 十字墓碑盾（傭兵魔法入口）：與玩家共用規則，每名傭兵各自計算冷卻。
    if (mob.un) {
        let _tsd = (ally.eq && ally.eq.shield && DB.items[ally.eq.shield.id] && DB.items[ally.eq.shield.id].undeadImmune) ? DB.items[ally.eq.shield.id] : null;
        let _rsUi = (!_tsd && typeof rsGetUndeadImmune === 'function') ? rsGetUndeadImmune(ally) : null;
        let _uiSpec = (_tsd && _tsd.undeadImmune) || _rsUi;
        if (_uiSpec && (ally._tombImmuneAt || 0) <= state.ticks) {
            ally._tombImmuneAt = state.ticks + (_uiSpec.cdSec || 5) * 10;
            logCombat(`<span class="font-bold" style="color:#e7d2a7;">【協力·${ally._allyName}·${_tsd ? _tsd.n : '十字聖印遺物石'}】</span>十字聖印閃耀，<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的${sk.skn || '法術'}被完全無效化！`, 'player-special', 'mercenary');
            return;
        }
    }
    let _shMul = (typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1);   // 🔮 席琳/恩賜統一平滑倍率（複合上限 3.5×）
    let _ch = (base) => mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : base), mr);
    { let _rk = { freeze: 'freeze', stun: 'stun', paralyze: 'paralyze', slowatk: 'slow', poison: 'poison' }[sk.type]; if (_rk && allyStatusResisted(ally, _rk)) return; }   // 🆕 v2.6.11 #4：裝備型異常抵抗/免疫（主 CC 型入口·純狀態技無傷害→抵抗即整個略過）
    if (sk.type === 'stone') { if (d.immStone) return; if (Math.random() * 100 < _ch(100)) { st.stone = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 被石化了！`, 'enemy'); } return; }
    if (sk.type === 'paralyze') { if (d.immPoison) return; if (Math.random() * 100 < _ch(50)) { st.paralyze = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 被麻痺了！`, 'enemy'); } return; }
    // 🏺 immSilence（被敲爛的半邊頭盔·傭兵）：js/02 早已為傭兵算出 ally.d.immSilence，但此處原本沒人讀
    //    （玩家側在同檔 applyMobMagic 有）→ 頭盔在傭兵身上完全失效。比照同函式 immStone/immPoison 的寫法。
    if (sk.type === 'silence') { if (d.immSilence) { let _silSrc = (ally.eq && ally.eq.helm && ally.eq.helm.id === 'relic_half_broken_helm') ? '被敲爛的半邊頭盔' : '免疫沉默'; logCombat(`<span class="text-amber-300 font-bold">【${_silSrc}】</span>抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 對 ${nm} 的沉默！`, 'mercenary'); return; } if (Math.random() * 100 < _ch(60)) { st.silence = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 被沉默了！`, 'enemy'); } return; }
    if (sk.type === 'magicseal') { if (Math.random() * 100 < _ch(100)) { st.magicseal = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 的魔法被封印了！`, 'enemy'); } return; }
    if (sk.type === 'freeze') { if (Math.random() * 100 < _ch(200)) { st.freeze = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 被冰凍了！`, 'enemy'); } return; }
    if (sk.type === 'stun') { if (Math.random() * 100 < _ch(150)) { st.stun = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 被暈眩了！`, 'enemy'); } return; }
    if (sk.type === 'slowatk') { if (Math.random() * 100 < _ch(150)) { st.slowAtk = (sk.dur || 8) * 10; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 攻擊速度大幅減慢！`, 'enemy'); } return; }
    if (sk.type === 'scald') { if (Math.random() * 100 < _ch(200)) { st.scald = (sk.dur || 15) * 10; st.scaldDmg = _shMul * (sk.d || 100); st.scaldTick = (sk.tick || 3) * 10; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 被燙傷了！`, 'enemy'); } return; }
    if (sk.type === 'poison') { if (d.immPoison) return; if (Math.random() * 100 < _ch(100)) { st.poison = sk.dur * 10; st.poisonDmg = Math.floor(_shMul * sk.d * mobRageDmgMult(mob)); st.poisonTick = sk.tick * 10; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 中毒了！`, 'enemy'); } return; }
    if (sk.type === 'burn') { if (allyStatusResisted(ally, 'burn')) return; st.burn = sk.dur * 10; st.burnDmg = Math.floor(_shMul * sk.d * mobRageDmgMult(mob)); st.burnTick = sk.tick * 10; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，${nm} 陷入灼燒！`, 'enemy'); return; }   // 🏺 v3.1.76 immBurn（詛咒三頭獸的犄角·傭兵）：主型灼燒查免疫（映射 js/04 allyStatusResisted 原本無人呼叫）
    // 🌅 日出之國純減益：每名傭兵各自以自身 MR 與裝備異常抵抗判定，不再借用主角色狀態。
    if (sk.type === 'weaken') {
        if (Math.random() * 100 < _ch(150)) {
            if (allyStatusResisted(ally, 'weaken')) logCombat(`<span class="text-sky-300 font-bold">${nm} 抵抗了弱化！</span>`, 'magic');
            else { st.weaken = (sk.dur || 15) * 10; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '弱化術'}，${nm} 陷入弱化！（攻擊傷害與命中下降·持續 ${sk.dur || 15} 秒）`, 'enemy'); }
        }
        return;
    }
    if (sk.type === 'disease') {
        if (Math.random() * 100 < _ch(150)) {
            if (allyStatusResisted(ally, 'disease')) logCombat(`<span class="text-sky-300 font-bold">${nm} 抵抗了疾病！</span>`, 'magic');
            else { st.disease = (sk.dur || 20) * 10; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '疾病術'}，${nm} 陷入疾病！（防禦與命中下降·持續 ${sk.dur || 20} 秒）`, 'enemy'); }
        }
        return;
    }
    if (sk.type === 'potionfrost') {
        if (Math.random() * 100 < _ch(150)) {
            if (allyStatusResisted(ally, 'potionFrost')) logCombat(`<span class="text-sky-300 font-bold">${nm} 抵抗了藥水霜化！</span>`, 'magic');
            else { st.potionFrost = (sk.dur || 8) * 10; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '枯竭詛咒'}，${nm} 陷入藥水霜化！（治癒藥水恢復量減少 50%·持續 ${sk.dur || 8} 秒）`, 'enemy'); }
        }
        return;
    }
    // 🌊 v3.6.20 汙濁之水（玩家NPC二模板·妖精）：必中·目標受到的治癒（藥水與技能）效果減半（規格無機率/抵抗項）
    if (sk.type === 'foulwater') {
        st.foulWater = (sk.dur || 8) * 10;
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '汙濁之水'}，${nm} 陷入汙濁之水！（受到的治癒效果減半·持續 ${sk.dur || 8} 秒）`, 'enemy');
        return;
    }
    // ❄️ 寒冰吐息：(pbase − 傭兵MR)/2 % 機率驅散該傭兵所有增益（保留變身/迷魅/誘捕/召喚），並使其攻擊速度減慢100%（比照玩家 js/04:1330·全體 AoE 同時打玩家與各傭兵）
    if (sk.type === 'frost_breath') {
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 200), mr);
        if (Math.random() * 100 < chance) {
            if (ally.buffs) { let kept = {}; for (let k in ally.buffs) { let skd = DB.skills[k]; if (k === 'sk_charm' || k === 'taming' || k === 'poly' || (skd && skd.summon)) kept[k] = ally.buffs[k]; } ally.buffs = kept; }
            let _slowed = !allyStatusResisted(ally, 'slow');
            if (_slowed) st.slowAtk = (sk.dur || 8) * 10;
            if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(ally);   // 驅散後即時重算 ally.d（否則增益效果殘留到下次 allyMaintainBuffs）
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '寒冰吐息'}，驅散了 ${nm} 的增益狀態${_slowed ? '，並使其攻擊速度大幅減慢！' : '。'}`, 'enemy');
        }
        return;
    }
    if (sk.dmg) {
        let _asleepA = st.sleep > 0;   // 🆕 v2.6.13 #5b 魔法迴避層（比照玩家·作用於傷害魔法；睡眠中不可迴避）
        if (!_asleepA && ally.buffs && ally.buffs.sk_dark_dodge > 0 && sk.alwaysHit && Math.random() < 0.5) { logCombat(`<span class="font-bold" style="color:#c4b5fd;">【暗影閃避】</span>協力·${ally._allyName} 看穿並閃過了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的 ${sk.skn || '魔法'}。`, 'evade', 'enemy'); return; }   // 🖤 暗影閃避：50% 閃「必中」傷害魔法
        let baseM = roll(sk.dmg[0], sk.dmg[1]);
        let extra = (sk.db || 0) + (sk.dbLv ? (mob.lv || 0) * (sk.dbLvMult || 1) : 0);
        let resF = 1.0;
        if (sk.ele === 'fire' && d.resFire) resF -= effResistPct(d.resFire) / 100;
        if (sk.ele === 'water' && d.resWater) resF -= effResistPct(d.resWater) / 100;
        if (sk.ele === 'earth' && d.resEarth) resF -= effResistPct(d.resEarth) / 100;
        if (sk.ele === 'wind' && d.resWind) resF -= effResistPct(d.resWind) / 100;
        if ((!sk.ele || sk.ele === 'none') && d.resNone) resF -= effResistPct(d.resNone) / 100;   // 🛡️ v3.3.29 無屬性抗性（傭兵鏡像·只對魔法）
        resF = Math.max(0, Math.min(1, resF));
        // 🏺 v3.2.40 稽核修 火熱愛意（傭兵鏡像·魔法）：免疫火屬性法術·與物理路徑共用每傭兵 10 秒節流（鏡像玩家 js/04:1523）
        if (sk.ele === 'fire' && d.fireNullify && state.ticks >= (ally._fireNullCd || 0)) {
            ally._fireNullCd = state.ticks + 100;
            logCombat(`<span class="font-bold" style="color:#fca5a5;">【火焰化解】</span>協力·${ally._allyName} 化解了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的火屬性傷害。`, 'magic');
            return;
        }
        let dmg = sk.fixedDmg ? (baseM + extra) : (Math.floor(Math.floor((baseM + extra) * resF) * mrMult(mr)) - ((d.dr || 0) + teamGuardDrBonus(ally)));
        if (!sk.fixedDmg && d.wearerEle && sk.ele && sk.ele !== 'none') dmg = Math.max(1, Math.floor(dmg * elementCounterMult(sk.ele, d.wearerEle)));   // 🏺 v3.1.76 火焰/寒冷化身（傭兵）：受剋屬性魔法×1.4、受剋制×0.6（固定傷害不受影響·鏡像玩家 js/04:1445）
        if (st.freeze > 0 && sk.ext_freeze) { dmg += sk.ext_freeze; if (sk.extUnfreeze) st.freeze = 0; }
        dmg = Math.floor(dmg * _shMul);
        if (ally._setIron3) dmg = Math.floor(dmg * 0.8);
        dmg = Math.floor(dmg * avatarSelfDmgReduceMult(ally));   // 🔮 v3.4.45 化身（單體）：傭兵自身持有→受傷 -3%
        dmg = Math.floor(dmg * allyBuffDmgReduceMult(ally, mob, true, false));   // 🆕 v2.6.12 #5a：傭兵聖結界-30%/龍裔-18%/狂怒5-20%/守護3/5（受魔法傷害）
        if (ally.skills && ally.skills.includes('sk_fencer_def_ability')) dmg = Math.floor(dmg * 0.94);   // ⚔️ 劍士【能力防禦】：承受魔法傷害 -6%（鏡像玩家）
        dmg = Math.floor(dmg * mobRageDmgMult(mob) * (typeof egMobOutgoingDmgMult === 'function' ? egMobOutgoingDmgMult(mob) : 1));   // 🔥 狂暴／霸主狂化
        if (typeof ironGuardTauntWeakensAttack === 'function' && ironGuardTauntWeakensAttack(mob)) dmg = Math.floor(dmg * 0.88);   // 🔮 鐵衛 5/5：受嘲諷目標的技能傷害 -12%
        dmg = Math.max(1, Math.floor(Math.max(1, dmg) * riftDamageMult()));
        dmg = Math.max(0, Math.floor(dmg * raceDrMult(ally, mob)));   // 🏺 v3.7.52 隨從的護身斗篷（傭兵·魔法）
        dmg = allyDollDamageReduced(ally, dmg);   // 🆕 v2.6.10 #3：魔法娃娃機率減免（受魔法傷害）
        dmg = shieldDmgReduceProc(ally, dmg);   // 🌑 v3.3.33 反叛者的盾牌（傭兵鏡像·魔法）
        ally.curHp -= dmg;
        if (typeof triggerShilenGuardianShield === 'function') triggerShilenGuardianShield(ally, true);
        if (dmg > 0 && !ally._stunCycle) { ally._atkCd = (ally._atkCd || 0) + ((ally.d && ally.d.hitstun) || 0); ally._stunCycle = true; }   // ⚔️ 天堂職業硬直（傭兵·魔法）：延遲下次攻擊·每週期一次
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，對 ${nm} 造成 ${dmg} 點魔法傷害。`, 'enemy');
        if (sk.vamp || sk.vampFull) { let heal = sk.vampFull ? dmg : roll(sk.vamp[0], sk.vamp[1]); mob.curHp = Math.min(mob.hp, mob.curHp + heal); }
        if (sk.sec) {   // 二次狀態（比照玩家：blind/freeze/stun/sleep/paralyze/burn/scald/bleed/poison）；傷害照樣結算，只擋附帶狀態
            let s = sk.sec, _sc = (b) => Math.random() * 100 < mobStatusHitChance(mob, (s.pbase !== undefined ? s.pbase : b), mr);
            if (s.type === 'blind' && _sc(200)) {
                if (allyStatusResisted(ally, 'blind')) logCombat(`<span class="text-sky-300 font-bold">${nm} 抵抗了目盲！</span>`, 'magic');
                else { st.blind = (s.dur || 15) * 10; logCombat(`${nm} 陷入目盲！（命中大幅下降·持續 ${s.dur || 15} 秒）`, 'enemy'); }
            }
            else if (s.type === 'freeze') { if (!allyStatusResisted(ally, 'freeze') && _sc(200)) st.freeze = 60; }
            else if (s.type === 'stun') { if (!allyStatusResisted(ally, 'stun') && _sc(150)) st.stun = (s.dur || 6) * 10; }
            else if (s.type === 'sleep') { if (!allyStatusResisted(ally, 'sleep') && _sc(150)) st.sleep = (s.dur || 6) * 10; }
            else if (s.type === 'paralyze') { if (!d.immPoison && !allyStatusResisted(ally, 'paralyze') && _sc(50)) st.paralyze = (s.dur || 6) * 10; }
            else if (s.type === 'burn') { if (!allyStatusResisted(ally, 'burn') && _sc(100)) { st.burn = s.dur * 10; st.burnDmg = Math.floor(_shMul * s.d * mobRageDmgMult(mob)); st.burnTick = s.tick * 10; } }   // 🏺 v3.1.76 immBurn（傭兵）：二次狀態灼燒亦查免疫
            else if (s.type === 'scald') { if (_sc(200)) { st.scald = s.dur * 10; st.scaldDmg = _shMul * s.d; st.scaldTick = s.tick * 10; } }
            else if (s.type === 'bleed') { if (_sc(200)) { st.bleed = s.dur * 10; st.bleedDmg = _shMul * s.d; st.bleedTick = s.tick * 10; } }
            else if (s.type === 'poison') { if (!d.immPoison && !allyStatusResisted(ally, 'poison') && _sc(100)) { st.poison = s.dur * 10; st.poisonDmg = Math.floor(_shMul * s.d * mobRageDmgMult(mob)); st.poisonTick = s.tick * 10; } }
            else if (s.type === 'slow') { if (!allyStatusResisted(ally, 'slow') && _sc(150)) st.slowAtk = (s.dur || 8) * 10; }
        }
        allyReflectOnHit(ally, mob, dmg, true);   // 🆕 v2.6.14 #5c：受魔法反射（疼痛歡愉/致命身軀/泰坦魔法/鏡反射）·置於 vamp/sec 後→反射擊殺不被 mob vamp 復活
        if ((d.hurtExplode || 0) > 0 && dmg > 0) bombFlowerExplode(ally);   // 💥 v3.1.76 爆彈花蕊（傭兵）：受魔法傷害亦爆裂（鏡像玩家 js/04）
        if (dmg > 0) _allyRelicOnDamageHeal(ally);   // 🏺 v3.1.76 白螞蟻蛋殼（傭兵）：受魔法傷害亦自癒（物理/魔法共用每傭兵冷卻）
        if (dmg > 0 && typeof rsOnHurt === 'function') rsOnHurt(ally, mob, dmg, false);   // 💎 v7.0 遺物石傭兵法傷受擊觸發
        if (dmg > 0 && ally.curHp > 0 && typeof allyRapidfire === 'function') allyRapidfire(ally, true, true);   // 🏺 地精靈王的抗拒（傭兵）：受魔法傷害時強制連射
        if (ally.curHp <= 0) { ally.curHp = 0; ally._downed = true; ally._reviveCd = 150; logCombat(`<span class="text-amber-400 font-bold">協力傭兵 ${ally._allyName} 倒下了！（可用返生術立即復活，或 15 秒後自動使用復活卷軸，或回村免費復活）</span>`, 'enemy'); try { renderSquadPanel(); } catch (e) {} }
        return;
    }
}
function applyMobMagic(mob, sk) {   // 🌅 statusHealHp 包裝：進入前快照玩家狀態→跑完比對新中招（見 _statusInflictHeal·巢狀時只有最外層補血）
    let _snap = _playerStatusSnap(); _statusHealDepth++;
    try { return _applyMobMagicInner(mob, sk); }
    finally {
        _statusHealDepth--;
        if (_statusHealDepth === 0) _statusInflictHeal(_snap);
        if (typeof state !== 'undefined' && state && !state.ff && typeof renderStatusEffects === 'function') renderStatusEffects();
    }
}
function _applyMobMagicInner(mob, sk) {
    if(!sk) return;
    // 🏺 v3.7.20 十字墓碑盾（undeadImmune·魔法入口）：不死族的魔法/狀態技完全免疫（與物理入口共用同一個冷卻計時）
    if (mob && mob.un) {
        let _tsd = (player.eq && player.eq.shield && DB.items[player.eq.shield.id] && DB.items[player.eq.shield.id].undeadImmune) ? DB.items[player.eq.shield.id] : null;
        let _rsUi = (!_tsd && typeof rsGetUndeadImmune === 'function') ? rsGetUndeadImmune(player) : null;
        let _uiSpec = (_tsd && _tsd.undeadImmune) || _rsUi;
        if (_uiSpec && (player._tombImmuneAt || 0) <= state.ticks) {
            player._tombImmuneAt = state.ticks + (_uiSpec.cdSec || 5) * 10;
            logCombat(`<span class="font-bold" style="color:#e7d2a7;">【${_tsd ? _tsd.n : '十字聖印遺物石'}】</span>十字聖印閃耀，<span class="${getMobColor(mob.lv)}">${mob.n}</span> 的${sk.skn || '法術'}被完全無效化！`, 'player-special');
            return;
        }
    }
    if (sk.fx && typeof playSpellFxOnPlayer === 'function') {
        try { playSpellFxOnPlayer(sk.fx, 1.0); } catch (e) {}
    }
    // 🌑 v3.3.33→v5.0 血壁空間（吉爾塔斯）：先進入 10 秒倒數預警（明確預告反射類型），倒數歸零後展開反射（dur 秒）
    if(sk.type === 'reflectwall') {
        if(!mob || mob.curHp <= 0) return;
        startMobReflectWallWarn(mob, sk, false);
        return;
    }
    // 🌅 恐怖的面貌（巨大骷髏）：自我增益·隨機免疫 近距離/遠距離/魔法 傷害之一（持續 dur 秒）——重用血壁 _reflectWall 結構（block:true→reflectWallOnDamage 改攔截回復而非反彈·所有直擊掛點自動涵蓋·DoT/寵物/召喚沿血壁慣例不受影響）
    if(sk.type === 'terror_visage') {
        if(!mob || mob.curHp <= 0) return;
        let _kinds = ['melee', 'ranged', 'magic'];
        let _k = _kinds[Math.floor(Math.random() * _kinds.length)];
        mob._reflectWall = { kind: _k, until: state.ticks + (sk.dur || 10) * 10, block: true };
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 展露 ${sk.skn || '恐怖的面貌'}，<span class="font-bold" style="color:#a78bfa;">免疫${{ melee: '近距離', ranged: '遠距離', magic: '魔法' }[_k]}傷害</span>（${sk.dur || 10} 秒）！`, 'enemy');
        return;
    }
    // 🛡️ v3.6.20 反擊屏障（玩家NPC二模板·騎士）：自我增益·獲得 1 層屏障（無時限·至被消耗為止）；
    //    屏障期間下一次受到玩家/傭兵「直擊」傷害時，立即對施傷者反打一次一般攻擊（消耗掛點＝reflectWallOnDamage 頂部·涵蓋全部 18 個直擊點；DoT/寵物/召喚傷害不觸發）。
    if(sk.type === 'counter_barrier') {
        if(!mob || mob.curHp <= 0) return;
        if((mob._counterBarrier || 0) > 0) return;   // 屏障未被消耗：不重複施放（冷卻由施法迴圈照常計）
        mob._counterBarrier = 1;
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 展開 ${sk.skn || '反擊屏障'}，<span class="font-bold" style="color:#fbbf24;">受到傷害時將立即反擊</span>！`, 'enemy');
        return;
    }
    if(inAbsBarrier()) return;   // 🛡️ 絕對屏障：與世界隔絕，敵方魔法（傷害與異常狀態）一律無效
    if(!mob || mob.curHp <= 0) return;   // 🔧 施法者已死亡（如 mag1 追加攻擊期間被反殺）：mag2/mag3 不得以死怪身分施放
    if(mob.st && mob.st.confuse > 0 && !mob.boss) { logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 思緒混亂，無法施放技能。`, 'magic'); return; }   // 🔮 混亂：非BOSS敵人無法施放技能
    
    // 衝擊之暈：追加一次一般攻擊（含看破判定），命中時依機率附加暈眩
    if(sk.type === 'extra_attack') {
        if(player.dead) return;
        let idx = mapState.mobs.indexOf(mob);
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 使出 ${sk.skn || '衝擊之暈'}，追加一次攻擊！`, 'enemy');
        enemyPhysicalAttack(mob, idx, sk.stunChance || 0, sk.atkDmg || null, (sk.atkDb != null ? sk.atkDb : null));
        return;
    }
    // 三重矢：立即額外進行多次一般攻擊（各自依一般攻擊計算命中）
    if(sk.type === 'multi_attack') {
        if(player.dead) return;
        let idx = mapState.mobs.indexOf(mob);
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 使出 ${sk.skn || '三重矢'}，連續攻擊！`, 'enemy');
        let times = sk.times || 3;
        for(let t = 0; t < times; t++) { if(player.dead || mob.curHp <= 0) break; enemyPhysicalAttack(mob, idx, 0, sk.atkDmg || null, (sk.atkDb != null ? sk.atkDb : null)); }   // 🔧 連擊中攻擊者被反殺即中止剩餘攻擊
        return;
    }
    // 呼喚盟友：場上敵人未滿 3 人時，立即追加一次一般攻擊（命中依機率附加暈眩）
    if(sk.type === 'call_ally') {
        if(player.dead) return;
        if(mapState.mobs.filter(x => x).length >= 3) return;
        let idx = mapState.mobs.indexOf(mob);
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 使出 ${sk.skn || '呼喚盟友'}，追加一次攻擊！`, 'enemy');
        enemyPhysicalAttack(mob, idx, sk.stunChance || 0);
        return;
    }
    // 自我增益：堅固防護(傷害減免) / 暴風神射(額外傷害+命中)
    if(sk.type === 'self_buff') {
        if(sk.buffKind === 'guard') {
            // 😤 v3.6.20 傷減參數化：drBase(50級前)/dr50(50級起)/drStep(每10級遞增)——預設 1/2/1＝原鋼鐵阿頓曲線；二模板騎士 10/12/2（持續 15 秒不變）
            let _gB = sk.drBase || 1, _gB50 = (sk.dr50 != null ? sk.dr50 : _gB + 1), _gStep = sk.drStep || 1;
            mob._siegeDrVal = (mob.lv >= 50) ? (_gB50 + _gStep * Math.floor((mob.lv - 50) / 10)) : _gB;
            mob._siegeDrEnd = state.ticks + 150;
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 使出 ${sk.skn || '堅固防護'}，傷害減免提升了！`, 'enemy');
        } else if(sk.buffKind === 'volley') {
            mob._siegeDmgEnd = state.ticks + 120; mob._siegeHitEnd = state.ticks + 120;
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 使出 ${sk.skn || '暴風神射'}，攻勢更猛了！`, 'enemy');
        } else if(sk.buffKind === 'acguard') {   // 🗼 鋼鐵防護：自身 AC 暫時下降（更難被命中），持續 dur 秒
            mob._acGuardVal = sk.acDown || 7;
            mob._acGuardEnd = state.ticks + (sk.dur || 30) * 10;
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 使出 ${sk.skn || '鋼鐵防護'}，防護大幅提升！（AC-${mob._acGuardVal}，持續 ${sk.dur || 30} 秒）`, 'enemy');
        }
        return;
    }
    // 破壞盔甲：使玩家陷入「破壞盔甲」，之後受到的一般攻擊傷害 +pct%（預設 50·😤 v3.6.20 二模板黑妖 58），持續 dur 秒（預設 8）
    if(sk.type === 'armor_break') {
        if(player.dead) return;
        player.statuses.armorBreak = (sk.dur || 8) * 10;
        player.statuses.armorBreakPct = sk.pct || 50;   // 消費點 js/04:974·每次施放覆寫（不同來源 %數不殘留）
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 使出 ${sk.skn || '破壞盔甲'}，破壞了你的防禦！（一般攻擊受傷 +${sk.pct || 50}%，持續 ${sk.dur || 8} 秒）`, 'enemy');
        return;
    }
    // 邪靈之氣：必定命中，使玩家 AC+10、ER−10，持續 dur 秒（數值套用於 calcStats 的 evilAura 判定）
    if(sk.type === 'stat_debuff') {
        if(player.dead) return;
        player.statuses.evilAura = (sk.dur || 6) * 10;
        calcStats();   // 立即套用 AC/ER 變化
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放 ${sk.skn || '邪靈之氣'}，邪氣纏身！（AC+${sk.acUp || 10}、ER−${sk.erDown || 10}，持續 ${sk.dur || 6} 秒）`, 'enemy');
        return;
    }
    // 😤 v3.5.59 初級治癒術（白目玩家·王族）：恢復自身 healDice HP（滿血不施放）
    if(sk.type === 'self_heal') {
        if (mob.curHp >= mob.hp) return;
        // ⚠️ 三層 fallback：healDice=[最小,最大] 均勻取值（勿用 roll＝N 顆骰）→ 舊怪的 sk.heal 骰 → 預設 30~60。
        //    本分支無條件 return，下方第二段 self_heal 是死碼；不吃 sk.heal 會讓舊怪拿到錯誤的預設回血量。
        let _h;
        if (sk.healDice) { let _min = sk.healDice[0], _max = sk.healDice[1]; _h = _min + Math.floor(Math.random() * (_max - _min + 1)); }
        else if (sk.heal) _h = roll(sk.heal[0], sk.heal[1]);
        else _h = 30 + Math.floor(Math.random() * 31);
        mob.curHp = Math.min(mob.hp, mob.curHp + _h);
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放 ${sk.skn || "初級治癒術"}，恢復了 ${_h} 點 HP。`, "enemy");
        renderMobs();
        return;
    }
    // 生命的祝福：場上所有血盟怪物（含自己）每 interval 秒回復 healDice + 等級/3 HP，持續 dur 秒
    if(sk.type === 'pledge_bless') {
        mapState.pledgeBless = {
            left: (sk.dur || 18) * 10,
            interval: (sk.interval || 3) * 10,
            nextIn: (sk.interval || 3) * 10,
            dice: sk.healDice || [1, 20],
            bonus: Math.floor((mob.lv || 1) / 3)
        };
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放 ${sk.skn || '生命的祝福'}，血盟同伴開始恢復生命！`, 'enemy');
        return;
    }
    // 💚 v3.6.20 生命的祝福（玩家NPC二模板·妖精）：即時恢復場上所有玩家 NPC（trollPlayer·含自己）healDice + 施法者等級 HP；無傷者不施放
    if(sk.type === 'troll_bless') {
        let _tbDice = sk.healDice || [1, 200], _tbBonus = mob.lv || 0, _tbHealed = 0;
        mapState.mobs.forEach(m2 => {
            if(m2 && m2.trollPlayer && m2.curHp > 0 && m2.curHp < m2.hp) {
                m2.curHp = Math.min(m2.hp, m2.curHp + roll(_tbDice[0], _tbDice[1]) + _tbBonus);
                _tbHealed++;
            }
        });
        if(_tbHealed) {
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放 ${sk.skn || '生命的祝福'}，治癒了場上的玩家們！`, 'enemy');
            renderMobs();
        }
        return;
    }
    // 🗑️ v3.5.83 移除第二段 self_heal：上方（v3.5.59）的同型分支無條件 return，此處永不可達；sk.heal 已併入上方 fallback。

    // 抗魔係數（🏺 v3.6.44 石化魔法的精髓：石化精髓 buff 期間 MR+50）
    let mrFactor = mrMult(player.d.mr + stoneEssenceMr());
    let _logBossMrBlock = () => { if (mob && mob.boss && !player.dead) logCombat(`<span class="text-sky-300">你憑藉抗魔抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的${sk.skn || '異常魔法'}。</span>`, 'magic'); };

    if(sk.type === 'stone') {
        if(player.d.immStone || (player._eyePetrifyUntil || 0) > state.ticks) { if (mob && mob.boss && !player.dead) logCombat(`<span class="text-sky-300 font-bold">【免疫石化】</span>你抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的${sk.skn || '石化'}！`, 'magic'); return; }   // 紅騎士盾牌／地龍之魔眼：免疫石化
        if(typeof hasBossPower === 'function' && hasBossPower(player, 'antaras_bastion') && Math.random() < 0.50) { logCombat('<span class="text-amber-300 font-bold">✦【地龍霸體】你抵抗了石化！</span>', 'magic'); return; }
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 100), player.d.mr + stoneEssenceMr());
        if(Math.random() * 100 < chance && !player.dead) {
            // 🏺 v3.6.44 石化魔法的精髓：受石化→持續時間減半（60→30）＋獲得石化精髓（DR+50/MR+50·10 秒）
            let _sd = 60;
            if (hasStoneEssenceHelm()) { _sd = 30; player._stoneEssUntil = state.ticks + 100; logCombat('<span class="font-bold text-stone-300">【石化精髓】</span>石化魔法被淬鍊為守護之力！（傷害減免 +50、MR +50，10 秒）', 'player-special'); }
            player.statuses.stone = _sd; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你被石化了！`, 'enemy');
            if (typeof antEyeTryTrigger === 'function') antEyeTryTrigger();   // 🐉 v3.7.57 地龍之魔眼：被石化時觸發（解除+10分免疫+增益·每小時1次）
        } else _logBossMrBlock();
        return;
    }
    if(sk.type === 'paralyze') {
        if(player.d.immPoison) { if (mob && mob.boss && !player.dead) logCombat(`<span class="text-sky-300 font-bold">【免疫麻痺】</span>你抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的${sk.skn || '麻痺'}！`, 'magic'); return; } // 潔尼斯戒指：免疫麻痺
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 50), player.d.mr);
        if(Math.random() * 100 < chance && !player.dead) { if(playerStatusResisted('paralyze')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了麻痺！</span>', 'magic'); } else { player.statuses.paralyze = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你被麻痺了！`, 'enemy'); if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('paralyze'); } }
        else _logBossMrBlock();
        return;
    }
    if(sk.type === 'silence') {
        let base = (sk.pbase !== undefined ? sk.pbase : 60);
        if(sk.cd === 100 && mob.n === "卡司特王") base = 100;
        let chance = mobStatusHitChance(mob, base, player.d.mr);
        if(Math.random() * 100 < chance && !player.dead) {
            if (player.d && player.d.immSilence) { let _silSrc = (player.eq && player.eq.helm && player.eq.helm.id === 'relic_half_broken_helm') ? '被敲爛的半邊頭盔' : '免疫沉默'; logCombat(`<span class="text-amber-300 font-bold">【${_silSrc}】</span>抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的沉默！`, 'player-special'); }   // 🏺 v3.5.27／🌑✨ 免疫沉默
            else { player.statuses.silence = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你被沉默了！`, 'enemy'); if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('silence'); }
        } else _logBossMrBlock();
        return;
    }
    if(sk.type === 'magicseal') {
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 100), player.d.mr);
        if(Math.random() * 100 < chance && !player.dead) { player.statuses.magicseal = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你的魔法遭到封印了！`, 'enemy'); }
        else _logBossMrBlock();
        return;
    }
    if(sk.type === 'freeze') {
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 200), player.d.mr);
        if(Math.random() * 100 < chance && !player.dead) { if(playerStatusResisted('freeze')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了冰凍！</span>', 'magic'); } else { player.statuses.freeze = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你被冰凍了！`, 'enemy'); if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('freeze'); } }
        else _logBossMrBlock();
        return;
    }
    if(sk.type === 'scald') {
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 200), player.d.mr);
        if(Math.random() * 100 < chance && !player.dead) {
            if(playerStatusResisted('scald')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了燙傷！</span>', 'magic'); return; }   // 🪆 抵抗異常（娃娃 abnormalResist）涵蓋 DoT
            let _scD = (typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * (sk.d||100);
            player.statuses.scald = (sk.dur||15) * 10; player.statuses.scaldDmg = _scD; player.statuses.scaldTick = (sk.tick||3) * 10;
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你被燙傷了！每 ${sk.tick||3} 秒受到 ${_scD} 點固定傷害。`, 'enemy');
            if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('scald');
        } else _logBossMrBlock();
        return;
    }
    if(sk.type === 'stun') {
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 150), player.d.mr);
        if(Math.random() * 100 < chance && !player.dead) {
            if(playerStatusResisted('stun')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了暈眩！</span>', 'magic'); }
            else { player.statuses.stun = 60; logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你被暈眩了！`, 'enemy'); if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('stun'); }
        } else _logBossMrBlock();
        return;
    }
    // 地面障礙：((pbase − 玩家MR)/2)% 機率使玩家陷入緩速（攻擊速度大幅減慢），持續 dur 秒
    if(sk.type === 'slowatk') {
        if(player.dead) return;
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 150), player.d.mr);
        if(Math.random() * 100 < chance) {
            if (playerStatusResisted('slow')) {
                logCombat('<span class="text-sky-300 font-bold">你抵抗了緩速！</span>', 'magic');
            } else {
                player.statuses.slowAtk = (sk.dur || 8) * 10;
                calcStats();
                logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '緩速'}，使你的攻擊速度大幅減慢！（持續 ${sk.dur || 8} 秒）`, 'enemy');
                if (typeof dragonEyeTryTrigger === 'function' && dragonEyeTryTrigger('slow')) { player.statuses.slowAtk = 0; calcStats(); }
                updateUI();
            }
        } else _logBossMrBlock();
        return;
    }
    // 🌅 弱化（轆轤首·弱化術）：((pbase − 玩家MR)/2)% 機率使玩家陷入弱化——攻擊傷害 −5、命中 −2（getPhysicalDmg 消費），持續 dur 秒
    if(sk.type === 'weaken') {
        if(player.dead) return;
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 150), player.d.mr);
        if(Math.random() * 100 < chance) {
            if(playerStatusResisted('weaken')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了弱化！</span>', 'magic'); return; }   // 🪆 抵抗異常（娃娃 abnormalResist 等通用抵抗）
            player.statuses.weaken = (sk.dur || 15) * 10;
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '弱化術'}，你陷入了<span class="font-bold" style="color:#fbbf24;">弱化</span>！（攻擊傷害與命中下降·持續 ${sk.dur || 15} 秒）`, 'enemy');
        } else _logBossMrBlock();
        return;
    }
    // 🌅 疾病（唐傘小僧·疾病術）：((pbase − 玩家MR)/2)% 機率使玩家陷入疾病——AC +8（更易被命中）、命中 −4，持續 dur 秒
    if(sk.type === 'disease') {
        if(player.dead) return;
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 150), player.d.mr);
        if(Math.random() * 100 < chance) {
            if(playerStatusResisted('disease')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了疾病！</span>', 'magic'); return; }
            player.statuses.disease = (sk.dur || 20) * 10;
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '疾病術'}，你陷入了<span class="font-bold" style="color:#a3e635;">疾病</span>！（防禦與命中下降·持續 ${sk.dur || 20} 秒）`, 'enemy');
        } else _logBossMrBlock();
        return;
    }
    // 🌅 藥水霜化（巨大骷髏·枯竭詛咒）：全體技會逐一呼叫玩家/傭兵路徑，各自用自身 MR 判定並只影響自己的治癒藥水。
    if(sk.type === 'potionfrost') {
        if(player.dead) return;
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 150), player.d.mr);
        if(Math.random() * 100 < chance) {
            if(playerStatusResisted('potionFrost')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了藥水霜化！</span>', 'magic'); return; }
            player.statuses.potionFrost = (sk.dur || 8) * 10;
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '枯竭詛咒'}，你陷入了<span class="font-bold" style="color:#93c5fd;">藥水霜化</span>！（治癒藥水恢復量減少 50%·持續 ${sk.dur || 8} 秒）`, 'enemy');
        } else _logBossMrBlock();
        return;
    }
    // 🌊 v3.6.20 汙濁之水（玩家NPC二模板·妖精）：必中·你受到的治癒（藥水與技能）效果減半（規格無機率/抵抗項；技能收口 rollHealingSpell·藥水 js/08）
    if(sk.type === 'foulwater') {
        if(player.dead) return;
        player.statuses.foulWater = (sk.dur || 8) * 10;
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '汙濁之水'}，你陷入了<span class="font-bold" style="color:#67e8f9;">汙濁之水</span>！（受到的治癒效果減半·持續 ${sk.dur || 8} 秒）`, 'enemy');
        return;
    }
    if(sk.type === 'self_haste') {
        if(mob._baseAtkSpd === undefined) mob._baseAtkSpd = mob.atkSpd;
        mob.atkSpd = sk.spd;
        mob._hasteTicks = (sk.dur || 8) * 10;   // 持續時間(秒)→ticks
        mob._atkCd = Math.max(1, Math.floor(mob.atkSpd * 10));
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 對自己施放了 ${sk.skn || '加速術'}，攻擊速度提升！`, 'enemy');
        return;
    }
    
    if(sk.type === 'poison') {
        if(player.d.immPoison) { if (mob && mob.boss && !player.dead) logCombat(`<span class="text-sky-300 font-bold">【免疫中毒】</span>你抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的${sk.skn || '劇毒'}！`, 'magic'); return; } // 潔尼斯戒指：免疫中毒/猛毒
        let base = (sk.pbase !== undefined ? sk.pbase : 100);
        if(sk.pbase === undefined && (mob.n === "妖魔殭屍" || mob.n === "蟑螂人")) base = 60;
        let chance = mobStatusHitChance(mob, base, player.d.mr);
        if(Math.random() * 100 < chance && !player.dead) {
            if(playerStatusResisted('poison')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了中毒！</span>', 'magic'); return; }   // 🪆 抵抗異常（娃娃 abnormalResist）涵蓋 DoT；immPoison 已於上方早退
            let _poD = Math.floor((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * sk.d * mobRageDmgMult(mob));   // 🔮 席琳的世界／🔥頭目狂暴：持續傷害倍率
            player.statuses.poison = sk.dur * 10;
            player.statuses.poisonDmg = _poD;
            player.statuses.poisonTick = sk.tick * 10;
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你中毒了！每 ${sk.tick} 秒受到 ${_poD} 點固定傷害。`, 'enemy');
        } else _logBossMrBlock();
        return;
    }
    
    if(sk.type === 'burn') {
        if(playerStatusResisted('burn')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了灼燒！</span>', 'magic'); return; }   // 🪆 抵抗異常（娃娃 abnormalResist）涵蓋 DoT
        let _buD = Math.floor((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * sk.d * mobRageDmgMult(mob));   // 🔮 席琳的世界／🔥頭目狂暴：持續傷害倍率
        player.statuses.burn = sk.dur * 10;
        player.statuses.burnDmg = _buD;
        player.statuses.burnTick = sk.tick * 10;
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，你陷入了火牢灼燒！每 ${sk.tick} 秒受到 ${_buD} 點固定傷害。`, 'enemy');
        if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('burn');
        return;
    }

    // 寒冰吐息：(200 − 玩家MR)/2 % 機率，驅散玩家所有增益（夥伴與召喚保留），並使攻擊速度減慢100%，持續 dur 秒
    if(sk.type === 'frost_breath') {
        if(player.dead) return;
        let chance = mobStatusHitChance(mob, (sk.pbase !== undefined ? sk.pbase : 200), player.d.mr);
        if(Math.random() * 100 < chance) {
            let kept = {};
            for(let k in player.buffs) {
                let skd = DB.skills[k];
                if(k === 'sk_charm' || k === 'taming' || k === 'poly' || (skd && skd.summon)) kept[k] = player.buffs[k];
            }
            player.buffs = kept;
            let _frostSlowed = !playerStatusResisted('slow');   // 🪆 寒冰吐息：驅散增益必發生；緩速可被免疫/抵抗
            if (_frostSlowed) player.statuses.slowAtk = (sk.dur || 8) * 10;
            else logCombat('<span class="text-sky-300 font-bold">你抵抗了緩速！</span>', 'magic');
            calcStats();
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '寒冰吐息'}，驅散了你的增益狀態${_frostSlowed ? '，並使你的攻擊速度大幅減慢！（持續 ' + (sk.dur || 8) + ' 秒）' : '。'}`, 'enemy');
            updateUI();
        } else _logBossMrBlock();
        return;
    }

    // 🗼 集體相消（幻象眼魔）：必定生效，驅散玩家身上的增益（保留 傭兵/召喚/夥伴/迷魅/誘捕/變形）
    if(sk.type === 'dispel') {
        if(player.dead) return;
        let kept = {};
        for(let k in player.buffs) {
            let skd = DB.skills[k];
            if(k === 'sk_charm' || k === 'taming' || k === 'poly' || (skd && skd.summon)) kept[k] = player.buffs[k];
        }
        player.buffs = kept;
        calcStats();
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '集體相消'}，驅散了你身上的增益狀態！`, 'enemy');
        updateUI();
        return;
    }

    // 🔧 治癒場上全體：為包含自己在內所有存活怪物恢復 HP（如 蕾雅·高級治癒術）
    if(sk.type === 'heal_allies') {
        let heal = roll(sk.healDice[0], sk.healDice[1]);
        let any = false;
        mapState.mobs.forEach(m => { if(m && m.curHp > 0 && !m._dead) { m.curHp = Math.min(m.hp, m.curHp + heal); any = true; } });
        if(any) { logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '治癒術'}，為場上怪物各恢復 ${heal} HP！`, 'enemy'); if(!state.ff) renderMobs(); }
        return;
    }

    if(sk.dmg) {
        let _asleepM = !!(player.statuses && player.statuses.sleep > 0);   // 🗼 沉睡：必定被命中、受擊即醒（無法迴避魔法）
        // 🔧 暗影閃避：50% 迴避「必定命中」的傷害魔法，成功後失效並冷卻 5 秒
        if (!_asleepM && player.buffs && player.buffs.sk_dark_dodge > 0 && sk.alwaysHit && Math.random() < 0.5) {
            player.buffs.sk_dark_dodge = 0; player._darkDodgeCd = state.ticks + 50; calcStats();
            logCombat(`<span class="font-bold" style="color:#c4b5fd;">【暗影閃避】</span>你看穿並閃過了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的 ${sk.skn || '魔法'}。`, 'evade');
            return;
        }
        // 魔法屏障：僅吸收「會造成魔法傷害」的技能。衝擊之暈/三重矢(一般攻擊)與純異常狀態技能都在更早的分支已 return，不會進入此處，故無法被吸收。
        if(player.buffs.sk_magic_shield > 0) { player.buffs.sk_magic_shield = 0; player.magicShieldCd = 3; logCombat(`魔法屏障吸收了攻擊！（3 秒內無法再次施展魔法屏障）`, 'magic'); return; }
        let baseMagicDmg = roll(sk.dmg[0], sk.dmg[1]);
        let extraMagicDmg = (sk.db || 0) + (sk.dbLv ? (mob.lv || 0) * (sk.dbLvMult || 1) : 0);   // dbLv：傷害加值=怪物等級(=玩家等級)×dbLvMult(預設1)
        
        let resFactor = 1.0;
        if(sk.ele === 'fire' && player.d.resFire) resFactor -= effResistPct(player.d.resFire)/100;
        if(sk.ele === 'water' && player.d.resWater) resFactor -= effResistPct(player.d.resWater)/100;
        if(sk.ele === 'earth' && player.d.resEarth) resFactor -= effResistPct(player.d.resEarth)/100;
        if(sk.ele === 'wind' && player.d.resWind) resFactor -= effResistPct(player.d.resWind)/100;
        if((!sk.ele || sk.ele === 'none') && player.d.resNone) resFactor -= effResistPct(player.d.resNone)/100;   // 🛡️ v3.3.29 無屬性抗性：無屬性魔法比照屬性抗性折減（取代舊 magicDrNonEle 乘法減免·只對魔法）
        resFactor = Math.max(0, Math.min(1, resFactor));
        // 🏺 遺物 火熱愛意：免疫受到的火屬性傷害（每 10 秒最多觸發 1 次·player._fireNullCd 節流）
        if (sk.ele === 'fire' && player.d.fireNullify && state.ticks >= (player._fireNullCd || 0)) {
            player._fireNullCd = state.ticks + 100;   // 10 秒（100 ticks）節流
            logCombat(`<span class="font-bold" style="color:#fca5a5;">【火焰化解】</span>你化解了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的火屬性傷害。`, 'magic');
            return;
        }

        // 屬性抗性與魔防一律生效：有屬性者受該屬性抗性折減、所有魔法傷害受抗魔(MR)折減（alwaysHit 不再無視防禦）
        // 怪物技能傷害公式: (怪物技能傷害 × 屬抗係數) × 抗魔係數 - 傷害減免
        let dmg;
        if (sk.fixedDmg) {
            dmg = baseMagicDmg + extraMagicDmg;   // 🔧 固定傷害（如 卡瑞·龍的一擊）：不受屬性抗性/抗魔/傷害減免影響
        } else {
            dmg = Math.floor(Math.floor((baseMagicDmg + extraMagicDmg) * resFactor) * mrFactor) - player.d.dr - ((mob.st && (mob.st.confuse > 0 || mob.st.panic > 0)) ? 10 : 0) - ((mob.st && mob.st.doom > 0) ? 20 : 0);   // 🔮 混亂/恐慌：怪物技能傷害-10；🐉 驚悚死神：怪物技能傷害-20（下方 Math.max(1,dmg) 保底）
            if (player.d.wearerEle && sk.ele && sk.ele !== 'none') dmg = Math.max(1, Math.floor(dmg * elementCounterMult(sk.ele, player.d.wearerEle)));   // 🏺 遺物 火焰/寒冷化身：裝備者化屬性→受剋屬性魔法傷害↑(×1.4)、受剋制屬性傷害↓(×0.6)（固定傷害 fixedDmg 不受影響）
        }
        if(sk.ext_freeze && player.statuses.freeze > 0) { dmg += sk.ext_freeze; if(sk.extUnfreeze) player.statuses.freeze = 0; }   // 🔧 冰裂：對冰凍目標額外傷害，並解除冰凍

        dmg = Math.floor(dmg * (typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1));   // 🔮 席琳/恩賜統一平滑倍率（複合上限 3.5×）
        // 🔧 百分比受傷「減免」統一乘算（多層疊加採乘算：例 鐵衛20%×聖結界30%＝1−0.8×0.7＝44%，非相加 50%）
        { let _drMult = 1.0;
          if (player.buffs.sk_holy_barrier > 0) _drMult *= 0.7;                                                  // 聖結界：-30%
          if (player._setIron3) _drMult *= 0.8;                                                                  // 🔮 鐵衛 3/5：-20%
          if (player.buffs.sk_set_dragonscion > 0) _drMult *= 0.82;                                              // 🐉 龍血·龍裔：-18%
          if (player._setGuard3) _drMult *= 0.90;                                                                // 🛡️ 守護 3/5：承受全傷害 -10%
          if (player.buffs.sk_set_guardian_shield > 0) _drMult *= 0.75;                                          // 🛡️ 守護 5/5 席琳聖護盾：-25%
          if (player._setFury5) _drMult *= (1 - furyRageRatio());                                                // 😡 狂怒 5/5：依失血最多 -20%
          _drMult *= avatarSelfDmgReduceMult(player);                                                            // 🔮 v3.4.45 化身（單體）：自身持有→受傷 -3%
          if (typeof bossRelicDmgTakenMult === 'function') _drMult *= bossRelicDmgTakenMult(player);             // ✦ 方案 A+C：王魂共鳴／白骨不屈／軍王結界減傷
          if (player.skills && player.skills.includes('sk_fencer_def_ability')) _drMult *= 0.94;                 // ⚔️ 劍士【能力防禦】：承受魔法傷害 -6%
          if (mob && (mob._requiemUntil || 0) > state.ticks) _drMult *= 0.85;                                    // ⚔️ 劍士【挽歌】詛咒：目標技能傷害 -15%
          if (typeof lrDmgTakenMult === 'function') _drMult *= lrDmgTakenMult(player, true, false);                   // ⚔️👑🏹🔮🗡️🌀 v5.4~v5.6 天堂R 魔法減傷（含影之防護：命運）
          if (typeof lrP9DmgTakenMult === 'function') _drMult *= lrP9DmgTakenMult(player);                           // 🏹 v6.3 燃燒之箭／魔法之盾承傷減免
          if (typeof lrP10DmgTakenMult === 'function') _drMult *= lrP10DmgTakenMult(player, mob, true);               // ✨ v7.1 Phase 10 援護盟友／變形虛化／甦生護體法傷減免
          if (typeof rsGetDmgTakenMult === 'function') _drMult *= rsGetDmgTakenMult(player);                    // 💎 v7.0 遺物石專屬減傷（種族減傷由下方 raceDrMult 單點乘算）
          if (typeof rsGetMagicDmgTakenMult === 'function') _drMult *= rsGetMagicDmgTakenMult(player);               // 🔷 v7.5 符文之語【秘法聖盾】承受魔法傷害 -12%
          if (player.d && player.d.overConDrPct > 0) _drMult *= (1 - player.d.overConDrPct / 100);                  // 🎯 v4.59 體質 101~500 超越紅利：承傷 -1%/10點（上限 -40%）
          _drMult = Math.max(0.30, _drMult);                                                                        // 🎯 v4.59 全系統百分比承傷減免硬封頂 70%（至少承受 30% 傷害，杜絕準無敵）
          dmg = Math.floor(dmg * _drMult); }
        dmg = Math.floor(dmg * mobRageDmgMult(mob) * (typeof egMobOutgoingDmgMult === 'function' ? egMobOutgoingDmgMult(mob) : 1));   // 🔥 狂暴／霸主狂化
        if (typeof ironGuardTauntWeakensAttack === 'function' && ironGuardTauntWeakensAttack(mob)) dmg = Math.floor(dmg * 0.88);   // 🔮 鐵衛 5/5：受嘲諷目標的技能傷害 -12%
        dmg = Math.max(1, dmg);
        dmg = Math.floor(dmg * riftDamageMult());   // 🌀 時空裂痕 30 分後每分鐘 +20% 怪物技能傷害

        dmg = Math.max(0, Math.floor(dmg * raceDrMult(player, mob)));   // 🏺 v3.7.52 隨從的護身斗篷：受拉斯塔巴德敵人傷害 -20%（魔法·固定傷害亦適用）
        dmg = Math.max(0, Math.floor(dmg * antHelperDrMult()));   // 🐉 v3.7.57 助戰者「護衛」減免（魔法）
        dmg = dollDamageReduced(dmg);   // 🪆 魔法娃娃：受傷機率傷害減免（史巴托/巫妖）
        dmg = shieldDmgReduceProc(player, dmg);   // 🌑 v3.3.33 反叛者的盾牌：受傷 proc（魔法亦適用）
        dmg = _bossRelicLichManaShield(dmg);   // ✦ 巫妖魂匣：由 MP 吸收 25% 傷害
        if (typeof lrApplyManaShield === 'function') dmg = lrApplyManaShield(dmg);   // 🏹 v5.5 天堂R 妖精【魔力護盾】瀕危 MP 代償吸收傷害
        if (typeof lrApplyHolyDefenseShield === 'function') dmg = lrApplyHolyDefenseShield(dmg);   // 🔮 v6.3 法師【神聖防禦】固定護盾吸收魔法傷害
        if (typeof rsApplyOverhealShield === 'function') dmg = rsApplyOverhealShield(player, dmg);   // 🫧 v7.5 血盾壁壘／溢補護盾優先吸收魔法傷害
        if (dmg > 0 && typeof petIronGuardShareDamage === 'function') {
            let _igAoe = (typeof MOB_PARTY_AOE_SKILLS !== 'undefined' && sk && MOB_PARTY_AOE_SKILLS.has(sk.skn));
            dmg = petIronGuardShareDamage(dmg, _igAoe);
        }
        player.hp -= dmg;
        if (typeof egIsReaperBoss === 'function' && egIsReaperBoss(mob) && typeof egOnMobDealHit === 'function') egOnMobDealHit(mob, player, dmg, false);
        if (typeof triggerShilenGuardianShield === 'function') triggerShilenGuardianShield(player, false);
        if (dmg > 0) _bossRelicArmorOnHurt(mob, dmg, false);   // ✦ 方案 A 防具／飾品受擊觸發
        if (dmg > 0) _relicOnDamageHeal();   // 🏺 遺物 白螞蟻蛋殼：受魔法傷害時亦觸發受擊自癒（5 秒節流·physical/magic 共用冷卻）
        if (dmg > 0 && typeof lrOnPlayerDamaged === 'function') lrOnPlayerDamaged(mob, dmg);   // ⚔️👑 v5.4 騎士榮耀不屈護盾／王族帝國盔甲反震
        if (dmg > 0) _relicOnHurtCast(mob);   // 🏺 遺物 法師的護身短刀：受魔法傷害時亦 20% 免費施放自動攻擊法術
        if (dmg > 0 && typeof rsOnHurt === 'function') rsOnHurt(player, mob, dmg, false);   // 💎 v7.0 遺物石受法傷觸發
        if (dmg > 0 && typeof applyPlayerHitstun === 'function') applyPlayerHitstun();   // ⚔️ 天堂職業硬直：被魔法直接命中→延遲下次攻擊
        if (dmg > 0) { try { playSfx('hurt'); } catch(e){} }   // 🔊 音效：玩家受到魔法傷害
        logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 施放${sk.skn || '魔法'}，對你造成 ${dmg} 點魔法傷害。`, 'enemy');
        if (_asleepM && player.statuses.sleep > 0) { player.statuses.sleep = 0; logCombat('<span class="text-sky-200">你從沉睡中驚醒！</span>', 'magic'); }   // 🗼 沉睡：受到魔法攻擊即醒
        
        if(sk.vamp || sk.vampFull) {
            let heal = sk.vampFull ? dmg : roll(sk.vamp[0], sk.vamp[1]);   // vampFull：恢復等同本次傷害量
            if (typeof lrMobHealMult === 'function') heal = Math.max(0, Math.floor(heal * lrMobHealMult(mob)));   // 🔮 v6.3 治癒逆行／致命藥水：目標回復減半
            mob.curHp = Math.min(mob.hp, mob.curHp + heal);
            logCombat(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 吸取了生命，恢復 ${heal} HP！`, 'enemy');
        }
        
        if(sk.sec) {
            // 🌅 目盲（鵺·夢咒副狀態）：((pbase − 玩家MR)/2)% 機率使玩家陷入目盲——命中 −6（getPhysicalDmg 消費），持續 dur 秒
            if(sk.sec.type === 'blind') {
                let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 200), player.d.mr);
                if(Math.random() * 100 < chance && !player.dead) {
                    if(playerStatusResisted('blind')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了目盲！</span>', 'magic'); }
                    else {
                        player.statuses.blind = (sk.sec.dur || 15) * 10;
                        logCombat(`你陷入了<span class="font-bold" style="color:#c084fc;">目盲</span>！（命中大幅下降·持續 ${sk.sec.dur || 15} 秒）`, 'enemy');
                    }
                }
            }
            if(sk.sec.type === 'freeze') {
                let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 200), player.d.mr);
                if(Math.random() * 100 < chance && !player.dead) { if(playerStatusResisted('freeze')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了冰凍！</span>', 'magic'); } else { player.statuses.freeze = 60; logCombat(`你被冰凍了！`, 'enemy'); if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('freeze'); } }
            }
            if(sk.sec.type === 'burn') {
                let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 100), player.d.mr);
                if(Math.random() * 100 < chance && !player.dead) {
                    if(playerStatusResisted('burn')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了灼燒！</span>', 'magic'); } else {   // 🪆 抵抗異常（娃娃 abnormalResist）涵蓋 DoT
                    let _sbD = Math.floor((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * sk.sec.d * mobRageDmgMult(mob));   // 🔮 席琳／🔥頭目狂暴：持續傷害倍率
                    player.statuses.burn = sk.sec.dur * 10; player.statuses.burnDmg = _sbD; player.statuses.burnTick = sk.sec.tick * 10;
                    logCombat(`你陷入了灼燒！每 ${sk.sec.tick} 秒受到 ${_sbD} 點固定傷害。`, 'enemy');
                    if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('burn');
                    }
                }
            }
            if(sk.sec.type === 'scald') {
                let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 200), player.d.mr);
                if(Math.random() * 100 < chance && !player.dead) {
                    if(playerStatusResisted('scald')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了燙傷！</span>', 'magic'); } else {   // 🪆 抵抗異常（娃娃 abnormalResist）涵蓋 DoT
                    let _ssD = Math.floor((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * sk.sec.d * mobRageDmgMult(mob));   // 🔮 席琳／🔥頭目狂暴：持續傷害倍率
                    player.statuses.scald = sk.sec.dur * 10; player.statuses.scaldDmg = _ssD; player.statuses.scaldTick = sk.sec.tick * 10;
                    logCombat(`你被燙傷了！每 ${sk.sec.tick} 秒受到 ${_ssD} 點固定傷害。`, 'enemy');
                    if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('scald');
                    }
                }
            }
            if(sk.sec.type === 'bleed') {
                let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 200), player.d.mr);
                if(Math.random() * 100 < chance && !player.dead) {
                    if(playerStatusResisted('bleed')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了出血！</span>', 'magic'); } else {   // 🪆 抵抗異常（娃娃 abnormalResist）涵蓋 DoT
                    let _sbD = Math.floor((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * sk.sec.d * mobRageDmgMult(mob));   // 🔮 席琳／🔥頭目狂暴：持續傷害倍率
                    player.statuses.bleed = sk.sec.dur * 10; player.statuses.bleedDmg = _sbD; player.statuses.bleedTick = sk.sec.tick * 10;
                    logCombat(`你陷入了出血！每 ${sk.sec.tick} 秒受到 ${_sbD} 點固定傷害。`, 'enemy');
                    }
                }
            }
            if(sk.sec.type === 'poison') {   // 潔尼斯戒指免疫中毒
                if (player.d.immPoison) { if (mob && mob.boss && !player.dead) logCombat(`<span class="text-sky-300 font-bold">【免疫中毒】</span>你抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的劇毒效果！`, 'magic'); }
                else {
                    let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 100), player.d.mr);
                    if(Math.random() * 100 < chance && !player.dead) {
                        if(playerStatusResisted('poison')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了中毒！</span>', 'magic'); } else {   // 🪆 抵抗異常（娃娃 abnormalResist）涵蓋 DoT
                        let _spD = Math.floor((typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1) * sk.sec.d * mobRageDmgMult(mob));   // 🔮 席琳／🔥頭目狂暴：持續傷害倍率
                        player.statuses.poison = sk.sec.dur * 10; player.statuses.poisonDmg = _spD; player.statuses.poisonTick = sk.sec.tick * 10;
                        logCombat(`你中毒了！每 ${sk.sec.tick} 秒受到 ${_spD} 點固定傷害。`, 'enemy');
                        }
                    }
                }
            }
            if(sk.sec.type === 'stun') {
                let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 150), player.d.mr);
                if(Math.random() * 100 < chance && !player.dead) {
                    if(playerStatusResisted('stun')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了暈眩！</span>', 'magic'); }
                    else { player.statuses.stun = (sk.sec.dur || 6) * 10; logCombat(`你被暈眩了！`, 'enemy'); if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('stun'); }
                }
            }
            if(sk.sec.type === 'sleep') {
                let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 150), player.d.mr);
                if(Math.random() * 100 < chance && !player.dead) { if(playerStatusResisted('sleep')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了沉睡！</span>', 'magic'); } else { player.statuses.sleep = (sk.sec.dur || 6) * 10; logCombat(`你陷入了沉睡！`, 'enemy'); } }
            }
            if(sk.sec.type === 'paralyze') {   // 潔尼斯戒指：免疫麻痺（與主 paralyze 分支一致）
                if (player.d.immPoison) { if (mob && mob.boss && !player.dead) logCombat(`<span class="text-sky-300 font-bold">【免疫麻痺】</span>你抵擋了 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 的麻痺效果！`, 'magic'); }
                else {
                    let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 50), player.d.mr);
                    if(Math.random() * 100 < chance && !player.dead) { if(playerStatusResisted('paralyze')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了麻痺！</span>', 'magic'); } else { player.statuses.paralyze = (sk.sec.dur || 6) * 10; logCombat(`你被麻痺了！`, 'enemy'); if (typeof dragonEyeTryTrigger === 'function') dragonEyeTryTrigger('paralyze'); } }
                }
            }
            if(sk.sec.type === 'slow') {   // 🌑 暗影鎖鏈等附帶緩速副狀態（攻速大幅減慢）
                let chance = mobStatusHitChance(mob, (sk.sec.pbase !== undefined ? sk.sec.pbase : 150), player.d.mr);
                if(Math.random() * 100 < chance && !player.dead) {
                    if(playerStatusResisted('slow')) { logCombat('<span class="text-sky-300 font-bold">你抵抗了緩速！</span>', 'magic'); }
                    else {
                        player.statuses.slowAtk = (sk.sec.dur || 8) * 10;
                        calcStats();
                        logCombat(`你陷入了緩速！（攻擊速度大幅減慢·持續 ${sk.sec.dur || 8} 秒）`, 'enemy');
                        if (typeof dragonEyeTryTrigger === 'function' && dragonEyeTryTrigger('slow')) { player.statuses.slowAtk = 0; calcStats(); }
                    }
                }
            }
        }

        // 🪞 鏡反射（精靈五階・增益）：受到魔法傷害時，精神% 機率（每 1 點精神 +1%）對施法者造成與所受傷害等量的必中固定傷害
        if(player.buffs && player.buffs.sk_elf_mirror > 0 && dmg > 0 && mob.curHp > 0 && (Math.random() * 100 < (player.d.wis || 0))) {
            mob.curHp -= dmg;
            logCombat(`<span class="font-bold" style="color:#a5f3fc;text-shadow:0 0 8px #22d3ee;">【鏡反射】</span>你將 ${dmg} 點傷害原樣返還給 <span class="${getMobColor(mob.lv)}">${mob.n}</span>！`, 'magic');
            if(mob.curHp <= 0) { let _ri = mapState.mobs.findIndex(m => m && m.uid === mob.uid); if(_ri !== -1) killMob(_ri); }
        }
        // 🔮 疼痛的歡愉：受到魔法「直接」傷害時亦對施法者反射等量無屬性傷害（與物理一致；灼燒/中毒/出血等持續傷害不反射，因其在狀態結算另計）
        if(player.buffs.sk_illu_pain > 0 && dmg > 0 && mob.curHp > 0) {
            let _rf = Math.max(1, Math.floor(dmg * fragileMult(mob)));
            mob.curHp -= _rf; mob.justHit = 'magic'; mobWake(mob);
            logCombat(`<span class="font-bold" style="color:#f472b6;text-shadow:0 0 6px #ec4899;">【疼痛的歡愉】</span>痛楚化為反擊，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_rf} 點傷害。`, 'magic');
            if(mob.curHp <= 0) { let _ri = mapState.mobs.findIndex(m => m && m.uid === mob.uid); if(_ri !== -1) killMob(_ri); }
        }
        if(player.skills.includes('sk_warrior_titan_magic') && player.hp < player.mhp * titanThreshold() && dmg > 0 && mob.curHp > 0) {   // ⚔️ 泰坦：魔法（狂暴×1.35／巨像×1.30＋回2%HP／詭譎×1.50）
            let _tmP = (typeof lrTitanCounterParams === 'function') ? lrTitanCounterParams(player) : { mult: 1.0, healPct: 0 };
            let _tm = Math.max(1, Math.floor(dmg * _tmP.mult * fragileMult(mob)));
            mob.curHp -= _tm; mob.justHit = 'magic'; mobWake(mob);
            if (_tmP.healPct > 0 && player.hp > 0) player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor((player.mhp || 100) * _tmP.healPct)));
            logCombat(`<span class="font-bold" style="color:#d6d3d1;text-shadow:0 0 6px #78716c;">【泰坦：魔法】</span>反射傷害，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_tm} 點傷害。`, 'magic');
            if(mob.curHp <= 0) { let _ri = mapState.mobs.findIndex(m => m && m.uid === mob.uid); if(_ri !== -1) killMob(_ri); }
            else if(hasMastery('k_rebound')) reboundExtraAttack(mob);   // 🏅 反彈精通：觸發忍耐被動→額外普攻
        }
        // 🐉 致命身軀：受到魔法傷害時 23%（神話哈爾巴斯 35%）機率反射相同傷害（與物理一致）
        if(player.buffs.sk_dragon_deadlybody > 0 && dmg > 0 && mob.curHp > 0 && Math.random() < (typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_dragon_halpas') ? 0.35 : 0.23)) {
            let _rf = Math.max(1, Math.floor(dmg * fragileMult(mob)));
            mob.curHp -= _rf; mob.justHit = 'magic'; mobWake(mob);
            logCombat(`<span class="font-bold" style="color:#fbbf24;text-shadow:0 0 6px #d97706;">【致命身軀】</span>反射相同傷害，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_rf} 點傷害。`, 'magic');
            if(mob.curHp <= 0) { let _ri = mapState.mobs.findIndex(m => m && m.uid === mob.uid); if(_ri !== -1) killMob(_ri); }
        }
        // ⚔️ 劍士悖論精通／悖論：免疫（遠程/範圍魔法也可反震）＋生存：生命緊急自癒
        let _hasMagPI = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_fencer_paradox_immune');
        if ((hasMastery('f_paradox') || _hasMagPI) && player.skills.includes('sk_fencer_paradox') && dmg > 0 && player.hp > 0 && mob && mob.curHp > 0 && Math.random() < ((hasMastery('f_paradox') ? 0.32 : 0.18) + (player.skills.includes('sk_fencer_paradox_crack') ? 0.08 : 0) + (_hasMagPI ? 0.10 : 0))) {
            let _pw = player.eq && player.eq.wpn ? DB.items[player.eq.wpn.id] : null;
            let _pDice = (_pw && !_pw.isBow && !_pw.ranged) ? (mob.s === 'L' ? _pw.dmgL : _pw.dmgS) : 8;
            let _hasPC = player.skills.includes('sk_fencer_paradox_crack');
            let _pRes = getPhysicalDmg(_pDice, mob, _pw || { dmgS: 8, dmgL: 8 }, null, false, true, true, false);
            let _pDmg = Math.max(1, Math.floor((_pRes.dmg || 10) * ((hasMastery('f_paradox') ? 1.75 : 1.25) + (_hasPC ? 0.35 : 0) + (_hasMagPI ? 0.40 : 0))));
            mob.curHp -= _pDmg; mob.justHit = 'magic'; mobWake(mob);
            if (_hasMagPI && state.ticks >= (player._lrParadoxHealCd || 0)) {
                player._lrParadoxHealCd = state.ticks + 20;
                player.hp = Math.min(player.mhp, player.hp + Math.max(1, Math.floor((player.mhp || 100) * 0.025)));
            }
            if (typeof playSpellFx === 'function') { try { playSpellFx(_hasPC ? '悖論：崩裂' : '悖論', mob); } catch(e){} }
            logCombat(`<span class="font-bold" style="color:#fb7185;text-shadow:0 0 6px #e11d48;">【${_hasMagPI ? '悖論：免疫反震' : (_hasPC ? '悖論：崩裂反震' : '悖論精通反震')}】</span>反震術式，對 <span class="${getMobColor(mob.lv)}">${mob.n}</span> 造成 ${_pDmg} 點劍氣傷害！`, 'player-special');
            if (mob.curHp <= 0) { let _ri = mapState.mobs.findIndex(m => m && m.uid === mob.uid); if (_ri !== -1) killMob(_ri); }
        }
        let _hasMagFB = typeof lrHasSkill === 'function' && lrHasSkill(player, 'sk_fencer_blessing');
        if (player.buffs.sk_fencer_survival > 0 && player.hp > 0 && player.hp < player.mhp * (_hasMagFB ? 0.55 : 0.45) && state.ticks >= (player._fencerSurvCd || 0)) {
            let _sh = Math.max(1, Math.floor(player.mhp * (_hasMagFB ? 0.18 : 0.12)));
            player.hp = Math.min(player.mhp, player.hp + _sh);
            player._fencerSurvCd = state.ticks + (hasMastery('f_paradox') ? 80 : 120);
            if (typeof playSelfFx === 'function') { try { playSelfFx(_hasMagFB ? '劍士的加護' : '劍士血魂'); } catch(e){} }
            logCombat(`<span class="font-bold text-emerald-300">【生存：生命${_hasMagFB ? '・劍士的加護' : ''}】</span>激發生機護體，緊急回復 ${_sh} 點 HP！`, 'heal');
        }

        if(player.d.hurtExplode > 0 && dmg > 0) bombFlowerExplode();   // 💥 遺物 爆彈花蕊：受魔法傷害時亦爆裂（自傷由下方死亡檢查結算）
        if (dmg > 0 && player.hp > 0) hurtRapidfireProc();   // 🏺 地精靈王的抗拒：受魔法傷害時強制連射（經典亦可）
        if(player.hp <= 0) killPlayer();
        else updateUI();
    }
}

// 野外+血盟掉寶的強化等級機率：安定值+1/+2/+3/+4 = 0.1%/0.01%/0.001%/0.0001%，其餘平分 +0~+安定值
function rollPledgeDropEnhance(safe) {
    safe = safe || 0;
    let r = lootRng('pledgeen');   // 🎲 committed RNG（防 SL 重抽血盟/攻城掉落預附強化）
    if (r < 0.000001) return safe + 4;   // 0.0001%
    if (r < 0.000011) return safe + 3;   // 0.001%
    if (r < 0.000111) return safe + 2;   // 0.01%
    if (r < 0.001111) return safe + 1;   // 0.1%
    // 其餘機率平均分配給 +0 ~ +安定值（安定值=0 時即固定 +0）
    let buckets = safe + 1;
    let lvl = Math.floor(((r - 0.001111) / (1 - 0.001111)) * buckets);
    return Math.min(lvl, safe);
}

// 野外+血盟敵人擊殺掉寶：1% 機率獲得 1 件物品（抽法同潘朵拉黑市權重 getWeightedGachaResult；詞綴走新制——只可能獲得「祝福的」1%，屬性/遠古改由象牙塔『碧恩』取得；仍依安定值附帶強化等級）
function pledgeBonusDrop(mob, rate) {
    let _privateChatGift = !!(mob && mob._privateChatGift);
    if (!_privateChatGift && typeof isSiegeArea === 'function' && isSiegeArea(mapState.current)) return null;   // 🏰 攻城區敵人／玩家NPC死亡一律不掉攜帶物；私訊送禮不屬於戰鬥掉落
    if (!_privateChatGift) {
        let _pledgeDropRate = (rate || 0.01) * classicDropMult();
        if (typeof partyDropRate === 'function') _pledgeDropRate = partyDropRate(_pledgeDropRate);
        if (Math.random() >= _pledgeDropRate) return null;   // 預設 1%；有效隊伍人數使機率最高 ×8
    }
    let id = getWeightedGachaResult(true);   // 🔧 血盟野外＋攻城敵人：權重 1 以外的物品以 2 倍權重抽取（權重100→200）
    let d0 = DB.items[id];
    if (!d0) return null;
    let isEquip = ((d0.type === 'wpn' && !d0.isArrow) || d0.type === 'arm' || d0.type === 'acc') && !isRelic(d0);   // 🏺 遺物不會祝福
    let item;
    if (isEquip) {
        // 🔧 詞綴改走新制（同 gainItem/rollAffixesNew）：只可能獲得「祝福的」1%；屬性/遠古不再隨機掉落（改由象牙塔『碧恩』取得）
        let _af = rollAffixesNew();
        let attr = _af.attr, bless = _af.bless, anc = _af.anc;
        let en = rollPledgeDropEnhance(d0.safe || 0);   // 依物品安定值決定強化等級（🏛️v3.0.83 傳統權重表分流已移除）
        let _jProbe = { id: id, en: en, bless: bless, anc: anc, attr: attr, seteff: false };   // 🔧 廢品記憶：血盟/攻城掉寶比照 gainItem，依完整簽章（含強化/祝福/詞綴）自動標記
        invAddOrStack({ id: id, uid: uid(), cnt: 1, en: en, bless: bless, anc: anc, attr: attr, seteff: false, lock: false, junk: !!(player.junkPrefs && player.junkPrefs[itemSig(_jProbe)]) });
        // 🔧 v3.5.87 直推 inv 繞過 gainItem → 手動補「裝備收集冊登錄＋掉落統計」（比照 js/14 客製製作直推樣板；misc 收集冊對裝備本為 no-op 免補）
        if (typeof registerEquipObtained === 'function') registerEquipObtained(id);
        if (typeof auditTrackGain === 'function') auditTrackGain({ id: id, cnt: 1 });
        renderTabs();
        if (d0.grantSkills) { calcStats(); renderSkillSelects(); }
        item = { id: id, en: en, bless: bless, anc: anc, attr: attr, cnt: 1 };
    } else {
        // 非裝備：交給 gainItem 處理（含卷軸變祝福與堆疊），靜默後自行顯示掉落訊息
        let info = gainItem(id, 1, true, false);
        item = info || { id: id, en: 0, bless: false, anc: false, attr: false, cnt: 1 };
    }
    let fullName = getItemFullName(item);
    let colorClass = getItemColor(item);
    if (!_privateChatGift)
        logSys(`<span class="${getMobColor(mob.lv)}">${mob.n}</span> 攜帶的 <span class="${colorClass} font-bold">${fullName}</span> 掉落了！`, (DB.items[item.id] && DB.items[item.id].relic) ? 'relic' : ((DB.items[item.id] && DB.items[item.id].legend) ? 'legend' : ''));   // 📌 v3.6.73 稀有才亮未讀點
    return { item:item, fullName:fullName, colorClass:colorClass };
}

// ⚖️ v3.6.16 玩家 NPC 噴裝率依「該 NPC 的性向值」決定（用戶拍板）：越邪惡（負值）掉得越多、越正義（正值）掉得越少。
//   性向值刻意不顯示數字——玩家只能從名字顏色判斷（pvpAlignmentColor：白→紅＝邪惡／白→藍＝正義·js/03）。
//   來源＝mob._pvpAlignment（spawnMob 由叫賣 NPC 的 alignmentValue 寫入·js/03:1496）；缺值（非 _trollSpawn 路徑）視為 0 → 7%。
//   ⚠️ 邊界採「≤」由負往正逐級判定，恰好對齊需求表：0＝7%、1＝6%（0 屬負向那一段）。
function playerNpcDropRate(mob) {
    let a = (typeof pvpClampAlignment === 'function') ? pvpClampAlignment((mob && mob._pvpAlignment) || 0) : ((mob && mob._pvpAlignment) || 0);
    if (a <= -30000) return 0.10;   // -30000 以下
    if (a <= -20000) return 0.09;   // -20000 ~ -29999
    if (a <= -10000) return 0.08;   // -10000 ~ -19999
    if (a <= 0)      return 0.07;   //      0 ~  -9999
    if (a <= 9999)   return 0.06;   //      1 ~   9999
    if (a <= 19999)  return 0.05;   //  10000 ~  19999
    if (a <= 29999)  return 0.04;   //  20000 ~  29999
    return 0.03;                    //  30000 以上
}
// 🏺 v3.6.11 玩家 NPC 遺物掉落：全 DB 遺物池（懶建立＋快取·DB.items 為靜態字面量不會在 runtime 增刪，故可安全永久快取）
let _relicDropPool = null;
function allRelicIds() {
    if (_relicDropPool) return _relicDropPool;
    _relicDropPool = Object.keys(DB.items).filter(id => isRelic(DB.items[id]));
    return _relicDropPool;
}
// 🏺 v3.6.11 玩家 NPC（白目玩家／PVP 玩家）專屬遺物掉落（用戶需求）：
//   與上方 pledgeBonusDrop 的 10% 攜帶物**各自獨立判定**（互不排擠·可能同時掉兩件）。
//   命中 0.001% 後，再從「全部遺物」等機率抽 1 件（非依 gachaWeight 權重──遺物權重一律 0，用權重抽會全員 0 抽不出東西）。
function playerNpcRelicDrop(mob) {
    if (typeof isSiegeArea === 'function' && isSiegeArea(mapState.current)) return;   // 🏰 攻城區一律不掉（比照 pledgeBonusDrop 首行·防無冷卻攻城變成刷遺物場）
    let _relicX2 = (typeof mainPlayerHasEquippedEffect === 'function' && mainPlayerHasEquippedEffect('relicDropX2')) ? 2 : 1;   // 幸運暴走兔腳只讀主操作玩家裝備；傭兵／寵物裝備不影響掉落率
    let _npcRelicRate = 0.00001 * _relicX2 * classicDropMult();
    if (typeof partyDropRate === 'function') _npcRelicRate = partyDropRate(_npcRelicRate);
    if (Math.random() >= _npcRelicRate) return;   // 0.001% 基礎；兔腳與有效隊伍人數倍率依序套用
    let pool = allRelicIds();
    if (!pool.length) return;
    let id = pool[Math.floor(Math.random() * pool.length)];
    let info = gainItem(id, 1, true, false);   // 靜默取得（遺物本就不附詞綴/不強化）→ 下方自行顯示掉落訊息；收集冊登錄由 gainItem 內部處理
    let item = info || { id: id, en: 0, bless: false, anc: false, attr: false, cnt: 1 };
    try { if (typeof vfxRareDrop === 'function') vfxRareDrop(DB.items[id].n); } catch (e) {}   // ✨ 遺物 gachaWeight 恆 0 → 不會被 gainItem 的稀有閃光判定接住，這裡顯式補播
    logSys(`<span class="text-amber-300 font-bold">✦ 極稀有！</span><span class="${getMobColor(mob.lv)}">${mob.n}</span> 掉落了遺物 <span class="${getItemColor(item)} font-bold">${getItemFullName(item)}</span>！`, 'relic');   // 📌 v3.6.73 遺物→藍色未讀點
}

// ===== 內建效率/掉落統計（接在 killMob/gainItem，換地圖重置；不靠函數劫持）=====
