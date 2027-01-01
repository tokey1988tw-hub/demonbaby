// ============================================================================
// js/45-endgame-affixes.js — 第二批次：12 種魔物附加詞綴 ＋ 6 種席琳／終局奇遇特殊怪
//   ・12 詞綴：鋼甲再生、秘法護膜、元素適應、不屈韌性、嗜血狂襲、劇毒滲透、
//             雷霆迅捷、烈焰光環、魔力虹吸、棘皮反震、壓制領域、霸主狂化
//   ・6 特殊怪：黃金寶藏哥布林、古物晶靈、席琳結晶化身(經典:聖徽守護靈)、
//               裂縫傳送使者、遠古龍魂殘影、混沌異界獵手
//   ・嚴格隔離經典模式(classicMode)：零「席琳」字樣與結晶掉落（改稱「深淵菁英」＋聖徽精粹）
// ============================================================================
'use strict';

// ---------- 一、12 種魔物附加詞綴定義 ----------
const EG_AFFIXES = {
  steel_regen: {
    id: 'steel_regen', name: '鋼甲再生', short: '鋼甲', icon: '🛡️', cat: 'def', bossOnly: false,
    cls: 'bg-stone-800/90 text-stone-200 border-stone-400/70',
    desc: '硬皮上限 ×1.2（最高 200）；每 6 秒未碎甲時疊加 5% 鋼甲片（上限 15%），碎甲 1~2 層壓制、達 3 層中斷再生並清甲片。'
  },
  arcane_barrier: {
    id: 'arcane_barrier', name: '秘法護膜', short: '護膜', icon: '🔮', cat: 'def', bossOnly: false,
    cls: 'bg-violet-950/90 text-violet-200 border-violet-400/75',
    desc: '開場獲得 25% 最大 HP 護盾；護盾存在期間免疫硬控與異常狀態。'
  },
  elem_adapt: {
    id: 'elem_adapt', name: '元素適應', short: '適應', icon: '💠', cat: 'def', bossOnly: false,
    cls: 'bg-sky-950/90 text-sky-200 border-sky-400/75',
    desc: '承受同屬性攻擊達 5 次後，獲得該屬性減傷 35%（持續 8 秒）。'
  },
  unyielding: {
    id: 'unyielding', name: '不屈韌性', short: '不屈', icon: '🧱', cat: 'def', bossOnly: false,
    cls: 'bg-amber-950/90 text-amber-200 border-amber-500/75',
    desc: 'HP ≤ 35% 時承受全傷害 -20% 並立即解除緩速。'
  },
  blood_frenzy: {
    id: 'blood_frenzy', name: '嗜血狂襲', short: '嗜血', icon: '🩸', cat: 'atk', bossOnly: false,
    cls: 'bg-rose-950/90 text-rose-200 border-rose-500/75',
    desc: '命中目標時依造成傷害回復 HP（一般怪 400%、頭目 150%；受治癒逆行剋制）。'
  },
  venom_seep: {
    id: 'venom_seep', name: '劇毒滲透', short: '毒滲', icon: '☠️', cat: 'atk', bossOnly: false,
    cls: 'bg-lime-950/90 text-lime-200 border-lime-500/75',
    desc: '一般攻擊命中疊加劇毒（每層每秒 1.5% 目標最大 HP，最高 3 層）。'
  },
  thunder_swift: {
    id: 'thunder_swift', name: '雷霆迅捷', short: '迅捷', icon: '⚡', cat: 'atk', bossOnly: false,
    cls: 'bg-yellow-950/90 text-yellow-200 border-yellow-400/75',
    desc: '攻擊速度 +35%、物理命中 +18。'
  },
  flame_aura: {
    id: 'flame_aura', name: '烈焰光環', short: '炎環', icon: '🔥', cat: 'atk', bossOnly: false,
    cls: 'bg-orange-950/90 text-orange-200 border-orange-500/75',
    desc: '存活時每 3 秒對全團（主玩家／傭兵／寵物）施放火屬性脈衝傷害（火抗可減免或免疫）。'
  },
  mana_siphon: {
    id: 'mana_siphon', name: '魔力虹吸', short: '虹吸', icon: '🌀', cat: 'int', bossOnly: false,
    cls: 'bg-indigo-950/90 text-indigo-200 border-indigo-400/75',
    desc: '命中時吸取目標 4% 最大 MP（每 3 秒冷卻一次）。'
  },
  thorns_shell: {
    id: 'thorns_shell', name: '棘皮反震', short: '棘皮', icon: '⚙️', cat: 'int', bossOnly: false,
    cls: 'bg-zinc-900/90 text-zinc-200 border-zinc-400/75',
    desc: '承受近戰傷害時反彈 6% 傷害（單次上限攻擊者 4% 最大 HP）。'
  },
  suppress_field: {
    id: 'suppress_field', name: '壓制領域', short: '壓制', icon: '⛓️', cat: 'int', bossOnly: false,
    cls: 'bg-slate-900/95 text-slate-200 border-slate-400/75',
    desc: '存活期間使我方全體攻擊速度與施法速度降低 15%。'
  },
  lord_frenzy: {
    id: 'lord_frenzy', name: '霸主狂化', short: '狂化', icon: '👑', cat: 'boss', bossOnly: true,
    cls: 'bg-purple-950/90 text-fuchsia-200 border-fuchsia-400/80',
    desc: '【頭目專屬】每 30 秒疊加 1 層霸主威壓（每層攻擊 +10%、減傷 +5%，最多 4 層）。'
  }
};

const EG_AFFIX_NONBOSS_IDS = Object.keys(EG_AFFIXES).filter(k => !EG_AFFIXES[k].bossOnly);
const EG_AFFIX_ALL_IDS = Object.keys(EG_AFFIXES);

function egMobHasAffix(mob, affixId) {
  return !!(mob && Array.isArray(mob._affixes) && mob._affixes.includes(affixId));
}

function egHasSuppressFieldMob() {
  if (typeof mapState === 'undefined' || !Array.isArray(mapState.mobs)) return false;
  for (let i = 0; i < mapState.mobs.length; i++) {
    let m = mapState.mobs[i];
    if (m && m.curHp > 0 && !m._dead && egMobHasAffix(m, 'suppress_field')) return true;
  }
  return false;
}

function egApplyAffixEffectsOnSpawn(mob) {
  if (!mob || !Array.isArray(mob._affixes) || mob._affixesApplied) return;
  mob._affixesApplied = true;

  if (egMobHasAffix(mob, 'steel_regen')) {
    if (!mob.hard) {
      mob.hard = true;
      if (typeof initHardSkin === 'function') initHardSkin(mob);
    }
    let curBase = (typeof getMobHardSkinBase === 'function') ? getMobHardSkinBase(mob) : (mob.hardSkinMax || 35);
    let boosted = Math.min(200, Math.max(15, Math.round(curBase * 1.2)));
    mob._hsBase = boosted;
    mob.hardSkinMax = boosted;
    mob.hardSkin = boosted;
    mob._steelPlate = 0;
    mob._steelRegenState = 'idle';
  }

  if (egMobHasAffix(mob, 'arcane_barrier')) {
    let sh = Math.max(150, Math.round((mob.hp || 1000) * 0.25));
    mob._affixShieldMax = sh;
    mob._affixShield = sh;
  }

  if (egMobHasAffix(mob, 'thunder_swift')) {
    mob.atkSpd = Number(Math.max(0.42, (mob.atkSpd || 1.3) / 1.35).toFixed(2));
    mob.hit = (mob.hit || 0) + 18;
  }

  if (egMobHasAffix(mob, 'lord_frenzy')) {
    mob._lordFrenzyStacks = mob._lordFrenzyStacks || 0;
  }
}

function egAssignMobAffixes(mob, mapId) {
  if (!mob || mob._affixesAssigned) return;
  mob._affixesAssigned = true;
  if (typeof isSiegeArea === 'function' && isSiegeArea(mapId)) return;
  if (typeof mapId === 'string' && mapId.startsWith('pvp')) return;
  if (mob.race === '血盟' || mob.race === '建築' || mob.siegeEnemy || mob._pvpDuelFoe || mob.trollPlayer) return;

  // 若為預先指定詞綴之特殊奇遇怪，直接套用並返回
  if (Array.isArray(mob._presetAffixes)) {
    mob._affixes = mob._presetAffixes.slice();
    egApplyAffixEffectsOnSpawn(mob);
    return;
  }
  if (mob._noRandomAffix) return;

  let isClassic = !!(typeof player !== 'undefined' && player && player.classicMode);
  let isSherine = !!mob._sherine && !isClassic;
  let isMad = !!(isSherine && mob._sherineMad);
  let isClassicT46 = isClassic && (((mob.lv || 1) >= 95) || (typeof egIsEndgameMap === 'function' && egIsEndgameMap(mapId, mob) && (mob.lv || 1) >= 95));

  if (!isSherine && !isClassicT46) return;

  let count = 0;
  if (mob.boss) {
    count = isMad ? 2 : 1;
  } else {
    let rate = isMad ? 0.25 : 0.10;
    if (Math.random() < rate) count = 1;
  }
  if (count <= 0) return;

  let pool = (mob.boss ? EG_AFFIX_ALL_IDS : EG_AFFIX_NONBOSS_IDS).slice();
  let chosen = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    let pick = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(pick, 1)[0]);
  }
  mob._affixes = chosen;
  if (isClassicT46) mob._abyssElite = true;
  egApplyAffixEffectsOnSpawn(mob);
}

// 供 applyMobStatus / tryInstakill 查詢：存在秘法護膜（arcane_barrier）時免疫控制/即死
function egMobIsControlImmune(mob) {
  return !!(mob && mob._affixShield > 0 && egMobHasAffix(mob, 'arcane_barrier'));
}

// ---------- 二、怪物回合減傷、護盾吸收、反傷與增傷（單一事實掛點）----------
function egMobOutgoingDmgMult(mob) {
  if (!mob) return 1;
  let mul = 1;
  if (mob._squadDmgMult > 1) mul *= mob._squadDmgMult;   // 👥 v4.50 多角色組隊縮放：怪物攻擊傷害倍率
  if (mob._lordFrenzyStacks > 0 && egMobHasAffix(mob, 'lord_frenzy')) {
    mul *= (1 + mob._lordFrenzyStacks * 0.10);
  }
  if (typeof cpGiltasDomainBossDmgMult === 'function') mul *= cpGiltasDomainBossDmgMult(mob);   // 🔥 v4.22 20秒暴走領域期間王傷害 +20%
  return mul;
}

function egApplyMobDefenseAffixes(target, dmg, opts) {
  if (!target || !(dmg > 0)) return Math.max(0, dmg || 0);
  let o = opts || {};
  let isProbe = !!o.isProbe;
  if (isProbe) {
    // 探測／面板估算：不改變狀態、只計算靜態減免
    let dProbe = dmg;
    if (typeof egSquadApplyIncomingDmg === 'function') dProbe = egSquadApplyIncomingDmg(target, dProbe, o.ele, !!o.isMagic);
    if (egMobHasAffix(target, 'unyielding') && target.curHp <= (target.hp || 1) * 0.35) dProbe = Math.max(1, Math.floor(dProbe * 0.80));
    if (egMobHasAffix(target, 'lord_frenzy') && (target._lordFrenzyStacks || 0) > 0) dProbe = Math.max(1, Math.floor(dProbe * (1 - target._lordFrenzyStacks * 0.05)));
    let _pwMult = target._dragonWardMult || 0.55;
    if (target._wardMode === 'phys' && !o.isMagic) dProbe = Math.max(1, Math.floor(dProbe * _pwMult));
    if (target._wardMode === 'magic' && o.isMagic) dProbe = Math.max(1, Math.floor(dProbe * _pwMult));
    return dProbe;
  }

  let cur = Math.floor(dmg);
  if (typeof egSquadApplyIncomingDmg === 'function') cur = egSquadApplyIncomingDmg(target, cur, o.ele, !!o.isMagic);   // 👥 v4.50 組隊四屬抗性＋獨立魔傷減免（不受 ignoreMr 無視）
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  // 1. 雙護膜（席琳結晶守護靈 -45% 或 光闇龍最終階 -30%）
  let _wMult = target._dragonWardMult || 0.55;
  if (target._wardMode === 'phys' && !o.isMagic) {
    cur = Math.max(1, Math.floor(cur * _wMult));
  } else if (target._wardMode === 'magic' && o.isMagic) {
    cur = Math.max(1, Math.floor(cur * _wMult));
  }

  // 1b. T1 龍息餘燼（侵蝕四龍：本屬性 -20%、受剋屬性額外 +25%）
  if (egIsErodedDragon(target) && o.ele && o.ele !== 'none' && target.e && target.e !== 'none') {
    if (o.ele === target.e) cur = Math.max(1, Math.floor(cur * 0.80));
    else if (typeof elementCounterMult === 'function' && elementCounterMult(o.ele, target.e) > 1) cur = Math.max(1, Math.floor(cur * 1.25));
  }

  // 1c. T2 闇魂護衛（克特或賽尼斯存活時反王肯恩減傷 25%）
  if (egIsKenGuardProtected(target)) cur = Math.max(1, Math.floor(cur * 0.75));

  // 1d. T5 魔眼共鳴（地下神殿魔神之眼存活時全場小怪減傷 25%）
  if (egIsDemonEyeProtected(target)) cur = Math.max(1, Math.floor(cur * 0.75));

  // 1e. T6 炎魔 P1（封印魔繭：DR+40 外殼；破甲狀態下易傷 +30%）
  if (target.balrogPhase === 1) {
    if (target.st && target.st.armorbreak > 0) cur = Math.max(1, Math.floor(cur * 1.30));
    else cur = Math.max(1, cur - 40);
  }

  // 2. 💠 元素適應：同屬性累計 5 次命中 → 8 秒內該屬性傷害 -35%
  let ele = o.ele;
  if (ele && ['fire', 'water', 'earth', 'wind'].includes(ele) && egMobHasAffix(target, 'elem_adapt')) {
    if (target._eleAdaptEle === ele && (target._eleAdaptUntil || 0) > now) {
      cur = Math.max(1, Math.floor(cur * 0.65));
    } else {
      if (!target._eleAdaptCnt) target._eleAdaptCnt = {};
      target._eleAdaptCnt[ele] = (target._eleAdaptCnt[ele] || 0) + 1;
      if (target._eleAdaptCnt[ele] >= 5) {
        target._eleAdaptCnt[ele] = 0;
        target._eleAdaptEle = ele;
        target._eleAdaptUntil = now + 80;
        if (typeof logCombat === 'function') {
          let eNames = { fire: '火', water: '水', earth: '地', wind: '風' };
          logCombat(`💠 <span class="text-sky-300 font-bold">【元素適應】</span>${target.n} 已適應「${eNames[ele] || ele}屬性」攻擊（-35% 傷，8 秒）！`, 'enemy');
        }
      }
    }
  }

  // 3. 🧱 不屈韌性：HP ≤ 35% 全減傷 20% 並解緩速
  if (egMobHasAffix(target, 'unyielding') && target.curHp <= (target.hp || 1) * 0.35) {
    cur = Math.max(1, Math.floor(cur * 0.80));
    if (target.st && target.st.slow > 0) target.st.slow = 0;
  }

  // 4. 👑 霸主狂化：每層減傷 +5%
  if (egMobHasAffix(target, 'lord_frenzy') && (target._lordFrenzyStacks || 0) > 0) {
    cur = Math.max(1, Math.floor(cur * Math.max(0.5, 1 - target._lordFrenzyStacks * 0.05)));
  }

  // 5. ⚙️ 棘皮反震 6%（上限4%）＆ 🛡️ T3 支配6-8F反擊姿態 15%（上限6%）
  let _counterOn = ((target._domCounterUntil || 0) > now);
  let _refPct = _counterOn ? 0.15 : (egMobHasAffix(target, 'thorns_shell') ? 0.06 : 0);
  let _refCapPct = _counterOn ? 0.06 : 0.04;
  if (o.isMelee && !o.noReflect && _refPct > 0 && cur > 0) {
    let atk = o.attacker || (typeof player !== 'undefined' ? player : null);
    let isPlayer = (atk && typeof player !== 'undefined' && atk === player);
    let canHurt = atk && (!isPlayer ? (!atk._downed && (atk.curHp || 0) > 0) : (!atk.dead && !(typeof inAbsBarrier === 'function' && inAbsBarrier())));
    if (canHurt) {
      let maxCap = Math.max(1, Math.floor((atk.mhp || 1000) * _refCapPct));
      let ref = Math.min(maxCap, Math.max(1, Math.floor(cur * _refPct)));
      if (isPlayer) {
        atk.hp = Math.max(0, (atk.hp || 0) - ref);
        if (typeof logCombat === 'function') logCombat(`${_counterOn ? '⚔️ <span class="text-rose-300">【支配反擊姿態】</span>' : '⚙️ <span class="text-zinc-300">【棘皮反震】</span>'}${target.n} 反彈了 ${ref} 點近戰傷害！`, 'enemy');
        if (atk.hp <= 0 && typeof killPlayer === 'function') killPlayer();
      } else {
        atk.curHp = Math.max(0, (atk.curHp || 0) - ref);
        if (atk.curHp <= 0) {
          atk.curHp = 0; atk._downed = true; atk._reviveCd = 150;
        }
      }
    }
  }

  // 6. 🔮 秘法護膜：優先以護盾吸收傷害
  if (target._affixShield > 0) {
    let abs = Math.min(target._affixShield, cur);
    target._affixShield -= abs;
    cur -= abs;
    if (target._affixShield <= 0) {
      target._affixShield = 0;
      if (typeof logCombat === 'function') logCombat(`🔮 <span class="text-violet-300 font-bold">【秘法護膜擊破】</span>${target.n} 的護膜碎裂了！`, 'player-special');
    }
  }

  return cur;
}

// 統一入口：各傷害結算點取代直接呼叫 bossApplyResilienceCap
function egProcessMobIncomingDmg(target, dmg, attacker, isMelee, ele, isProbe, opts) {
  if (!target || !(dmg > 0)) return 0;
  let o = opts || {};
  let isMagic = (typeof o.isMagic === 'boolean')
    ? o.isMagic
    : (!isMelee && (ele === 'magic' || ele === 'fire' || ele === 'water' || ele === 'earth' || ele === 'wind' || ele === 'none'));
  let d = egApplyMobDefenseAffixes(target, dmg, {
    attacker: attacker || (typeof player !== 'undefined' ? player : null),
    isMelee: !!isMelee,
    isMagic: isMagic,
    noReflect: !!o.noReflect,
    ele: ele || 'none',
    isProbe: !!isProbe
  });
  if (d <= 0) return 0;
  if (typeof bossApplyResilienceCap === 'function') d = bossApplyResilienceCap(target, d, isProbe);
  return d;
}

// ---------- 三、怪物命中我方後觸發（嗜血狂襲／劇毒滲透／魔力虹吸）----------
function egOnMobDealHit(mob, victim, dealt, isBasic) {
  if (!mob || mob.curHp <= 0 || mob._dead || !victim) return;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
  let _basicHit = (isBasic !== false);

  // 🩸 嗜血狂襲
  if (_basicHit && dealt > 0 && egMobHasAffix(mob, 'blood_frenzy') && mob.curHp < mob.hp) {
    let pct = mob.boss ? 1.5 : 4.0;
    let healMult = (typeof lrMobHealMult === 'function') ? lrMobHealMult(mob) : 1;
    let heal = Math.floor(dealt * pct * healMult);
    if (heal > 0) {
      mob.curHp = Math.min(mob.hp, mob.curHp + heal);
    }
  }

  let isPlayer = (typeof player !== 'undefined' && victim === player);
  let isAlly = (!isPlayer && Array.isArray(player && player.allies) && player.allies.includes(victim));
  if (!isPlayer && !isAlly) return;

  let vd = victim.d || {};
  let st = isPlayer ? victim.statuses : victim.statuses;
  if (!st) {
    if (isPlayer) victim.statuses = st = {};
    else victim.statuses = st = (typeof newMobStatus === 'function' ? newMobStatus() : {});
  }

  // ☠️ 劇毒滲透（每層每秒 1.5% 最大 HP，最高 3 層）
  if (_basicHit && egMobHasAffix(mob, 'venom_seep') && !vd.immPoison) {
    let resisted = isPlayer
      ? (typeof playerStatusResisted === 'function' && playerStatusResisted('poison'))
      : (typeof allyStatusResisted === 'function' && allyStatusResisted(victim, 'poison'));
    if (!resisted) {
      let curSt = (st.poison > 0 && st._affixVenomStacks > 0) ? st._affixVenomStacks : 0;
      let nextSt = Math.min(3, curSt + 1);
      let pd = Math.max(15, Math.floor((victim.mhp || 1000) * 0.015 * nextSt));
      st._affixVenomStacks = nextSt;
      st.poison = Math.max(st.poison || 0, 60);
      st.poisonTick = 10;
      st.poisonDmg = Math.max(st.poisonDmg || 0, pd);
      if (typeof logCombat === 'function') {
        let nm = isPlayer ? '你' : (`協力·${victim._allyName}`);
        logCombat(`☠️ <span class="text-lime-300">【劇毒滲透×${nextSt}】</span>${nm} 每秒將受到 ${st.poisonDmg} 點毒素侵蝕！`, 'enemy');
      }
    }
  }

  // 🌀 魔力虹吸（吸取 4% 最大 MP，3 秒冷卻）
  if (_basicHit && egMobHasAffix(mob, 'mana_siphon') && now >= (mob._siphonCdUntil || 0)) {
    mob._siphonCdUntil = now + 30;
    let mmp = isPlayer ? (victim.mmp || 0) : (victim.mmp || 0);
    let mp = victim.mp || 0;
    if (mmp > 0 && mp > 0) {
      let drain = Math.min(mp, Math.max(1, Math.floor(mmp * 0.04)));
      victim.mp = mp - drain;
      if (typeof logCombat === 'function' && isPlayer) {
        logCombat(`🌀 <span class="text-indigo-300">【魔力虹吸】</span>${mob.n} 吸取了你 ${drain} 點 MP！`, 'enemy');
      }
    }
  }

  // T4 沉默拉斯塔巴德【沉默結界】：12% 機率沉默 3 秒（抗沉默 ≥60% 免疫）
  let _curMap = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
  if (_basicHit && (_curMap === 'rasta_silent_hall' || mob.cpRastaCaptain) && Math.random() < 0.12) {
    let _abRes = (vd.abnormalResist || 0) + (vd.silenceResist || 0);
    let _imm = !!vd.immSilence || _abRes >= 60 || (isPlayer ? (typeof playerStatusResisted === 'function' && playerStatusResisted('silence')) : (typeof allyStatusResisted === 'function' && allyStatusResisted(victim, 'silence')));
    if (!_imm) {
      st.silence = Math.max(st.silence || 0, 30);
      if (typeof logCombat === 'function') {
        let _snm = isPlayer ? '你' : (`協力·${victim._allyName}`);
        logCombat(`🤐 <span class="text-purple-300">【沉默結界】</span>${_snm} 受到迴廊禁言威壓影響，陷入沉默（3 秒）！`, 'enemy');
      }
    }
  }

  // T5 支配之塔頂樓死神【死神死印】：每次命中疊 1 層，滿 5 層引爆 15% 最大 HP 傷害
  if (egIsReaperBoss(mob)) {
    victim._deathMarkStacks = (victim._deathMarkStacks || 0) + 1;
    if (victim._deathMarkStacks >= 5) {
      victim._deathMarkStacks = 0;
      let _inAbs = isPlayer && typeof inAbsBarrier === 'function' && inAbsBarrier();
      if (!_inAbs) {
        let _dmDmg = Math.max(1, Math.floor((victim.mhp || 1000) * 0.15));
        if (isPlayer) {
          if (typeof rsApplyOverhealShield === 'function') _dmDmg = rsApplyOverhealShield(victim, _dmDmg);
          if (_dmDmg > 0) {
            victim.hp = Math.max(0, (victim.hp || 0) - _dmDmg);
            if (typeof logCombat === 'function') logCombat(`💀 <span class="text-rose-400 font-bold">【死神死印引爆】</span>5 層死印裂魂！對你造成 <b>${_dmDmg}</b> 點 15% 最大生命真傷！`, 'enemy');
            if (victim.hp <= 0 && typeof killPlayer === 'function') killPlayer();
          }
        } else {
          victim.curHp = Math.max(0, (victim.curHp || 0) - _dmDmg);
          if (typeof logCombat === 'function') logCombat(`💀 <span class="text-rose-400 font-bold">【死神死印引爆】</span>協力·${victim._allyName} 觸發 5 層死印，承受 <b>${_dmDmg}</b> 點真傷！`, 'enemy');
          if (victim.curHp <= 0) { victim.curHp = 0; victim._downed = true; victim._reviveCd = 150; }
        }
      }
    }
  }
}

// ---------- 四、每秒／每 tick 主動生態與詞綴維護 ----------
function egProcessSpecialAndAffixesTick(mob, idx) {
  if (!mob || mob.curHp <= 0 || mob._dead) return false;
  let now = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  // 1. 💰 黃金寶藏哥布林：25 秒逃跑倒數（不受眩暈影響太久，純時間計時）
  if (mob._escapeTicks > 0) {
    mob._escapeTicks--;
    if (mob._escapeTicks <= 0) {
      if (typeof logSys === 'function') {
        logSys(`<span class="text-amber-300 font-bold">💨 錯失良機！【${mob.n}】跳進黃金傳送門消失得無影無蹤……</span>`);
      }
      if (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) {
        mapState.mobs[idx] = null;
        if (mapState.spawnAt) mapState.spawnAt[idx] = null;
        if (mapState.targetIdx === idx) mapState.targetIdx = -1;
      }
      if (typeof state !== 'undefined' && !state.ff && typeof renderMobs === 'function') renderMobs();
      return true;   // 該怪已消失，略過本回合剩餘邏輯
    }
  }

  // 2. 🔮⚜️🐉 雙護膜切換（席琳結晶化身／聖徽守護靈 8s -45%；光闇龍最終階 15s -30%）
  if (mob._wardCycleTicks && now > (mob._bornTick || 0) && (now - (mob._bornTick || 0)) % mob._wardCycleTicks === 0 && mob._lastWardSwapTick !== now) {
    mob._lastWardSwapTick = now;
    mob._wardMode = (mob._wardMode === 'phys') ? 'magic' : 'phys';
    let _pctLbl = mob._dragonWardMult ? Math.round((1 - mob._dragonWardMult) * 100) : 45;
    if (typeof logCombat === 'function') {
      logCombat(`${mob._wardMode === 'phys' ? '🛡️【物理抗性護膜】' : '🔮【魔法抗性護膜】'}<span class="text-cyan-300 font-bold">${mob.n}</span> 切換為${mob._wardMode === 'phys' ? `物抗姿態（承受物傷 -${_pctLbl}%）` : `魔抗姿態（承受魔傷 -${_pctLbl}%）`}！`, 'enemy');
    }
  }

  // 2b. Batch 3 各階梯頭目專屬週期／階段機制（沙塵致盲、支配反擊、暗影閃避、吉爾塔斯定時震波、炎魔二/三階）
  egProcessBossRaidTick(mob, idx, now);

  // 3. 📜 裂縫傳送使者：每 6 秒範圍減速脈衝（僅玩家與傭兵）
  if (mob._egId === 'eg_rift_herald' && now % 60 === 0 && typeof mobActDisabled === 'function' && !mobActDisabled(mob)) {
    if (typeof player !== 'undefined' && player && !player.dead && !(typeof inAbsBarrier === 'function' && inAbsBarrier())) {
      let res = (typeof playerStatusResisted === 'function' && playerStatusResisted('slow'));
      if (!res && player.statuses) {
        player.statuses.slowAtk = Math.max(player.statuses.slowAtk || 0, 40);
        if (typeof calcStats === 'function') calcStats();
      }
    }
  }

  // 4. 🛡️ 鋼甲再生 2.0：每 6 秒（60 ticks）依碎甲層數結算（0層+5%甲片 / 1~2層壓制 / ≥3層中斷並清甲片）
  if (egMobHasAffix(mob, 'steel_regen') && now % 60 === 0 && typeof tickMobSteelRegen === 'function') {
    tickMobSteelRegen(mob, now);
  }

  // 5. 👑 霸主狂化：每 30 秒（300 ticks）疊加 1 層（最多 4 層）
  if (egMobHasAffix(mob, 'lord_frenzy') && now > 0 && ((now - (mob._bornTick || 0)) > 0) && ((now - (mob._bornTick || 0)) % 300 === 0) && mob._lastFrenzyTick !== now) {
    mob._lastFrenzyTick = now;
    if ((mob._lordFrenzyStacks || 0) < 4) {
      mob._lordFrenzyStacks = (mob._lordFrenzyStacks || 0) + 1;
      if (typeof logCombat === 'function') {
        logCombat(`👑 <span class="text-fuchsia-300 font-bold">【霸主狂化 ×${mob._lordFrenzyStacks}】</span>${mob.n} 戰意沸騰（攻擊 +${mob._lordFrenzyStacks * 10}%、減傷 +${mob._lordFrenzyStacks * 5}%）！`, 'enemy');
      }
    }
  }

  // 6. 🔥 烈焰光環：每 3 秒（30 ticks）對全團施放火屬性脈衝
  if (egMobHasAffix(mob, 'flame_aura') && now % 30 === 0 && (typeof mobActDisabled !== 'function' || !mobActDisabled(mob))) {
    let shMul = (typeof mobSherineDmgMult === 'function') ? mobSherineDmgMult(mob) : 1;
    let basePulse = Math.max(30, Math.round((mob.lv || 75) * 4.2 * (mob.boss ? 1.35 : 1.0) * shMul));
    if (typeof player !== 'undefined' && player && !player.dead && !(typeof inAbsBarrier === 'function' && inAbsBarrier())) {
      let resP = (typeof effResistPct === 'function') ? effResistPct((player.d && player.d.resFire) || 0) : Math.min(100, (player.d && player.d.resFire) || 0);
      let dP = Math.max(0, Math.floor(basePulse * Math.max(0, 1 - resP / 100)));
      if (dP > 0) {
        if (typeof rsApplyOverhealShield === 'function') dP = rsApplyOverhealShield(player, dP);
        if (dP > 0) {
          player.hp = Math.max(0, (player.hp || 0) - dP);
          if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer();
        }
      }
    }
    if (typeof player !== 'undefined' && Array.isArray(player.allies)) {
      player.allies.forEach(a => {
        if (!a || a._downed || (a.curHp || 0) <= 0) return;
        let resA = (typeof effResistPct === 'function') ? effResistPct((a.d && a.d.resFire) || 0) : Math.min(100, (a.d && a.d.resFire) || 0);
        let dA = Math.max(0, Math.floor(basePulse * 0.75 * Math.max(0, 1 - resA / 100)));
        if (dA > 0) {
          a.curHp = Math.max(0, (a.curHp || 0) - dA);
          if (a.curHp <= 0) { a.curHp = 0; a._downed = true; a._reviveCd = 150; }
        }
      });
    }
    if (typeof player !== 'undefined' && Array.isArray(player.pets)) {
      player.pets.forEach(p => {
        if (!p || p._downed || (p.hp || 0) <= 0) return;
        let dPet = Math.max(0, Math.floor(basePulse * 0.5));
        if (dPet > 0) {
          p.hp = Math.max(0, p.hp - dPet);
          if (p.hp <= 0 && typeof _petDown === 'function') _petDown(p);
        }
      });
    }
  }

  return false;
}

// ---------- 五、6 種特殊奇遇怪定義、遭遇機率與專屬戰利品結算 ----------
function egMapTierFromContext(mapId, mobLv) {
  let lv = mobLv || 80;
  if (mapId === 'balrog_throne' || mapId === 'balrog_fort' || lv >= 109) return 6;
  if (mapId === 'rasta_giltas_throne' || mapId === 'ut_outer' || mapId === 'ut_inner' || mapId === 'dom_top' || mapId === 'rasta_silent_hall' || lv >= 101) return 5;
  if (mapId === 'dom_f9' || mapId === 'dom_f10' || /^(hal|aur)_/.test(mapId || '') || lv >= 96) return 4;
  if (mapId === 'zeros_lair' || mapId === 'dark_dragon_1f' || mapId === 'dark_dragon_2f' || /^dom_f[6-8]$/.test(mapId || '') || lv >= 90) return 3;
  if (mapId === 'sandworm_lair' || /^aden_ken_stage/.test(mapId || '') || /^dom_f[1-5]$/.test(mapId || '') || lv >= 85) return 2;
  return 1;
}

function egMaybePickSpecialMob(mapId, idx) {
  if (!mapId) return null;
  if (typeof isSiegeArea === 'function' && isSiegeArea(mapId)) return null;
  if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[mapId]) return null;
  if (typeof PURE_BOSS_MAPS !== 'undefined' && PURE_BOSS_MAPS.includes(mapId)) return null;
  if (typeof DRAGON_RAID_LAIRS !== 'undefined' && DRAGON_RAID_LAIRS[mapId]) return null;
  if (mapId === 'rasta_giltas_throne' || String(mapId).startsWith('pvp')) return null;

  // 同場限存在 1 隻特殊奇遇怪，避免洗版或淹沒地圖怪
  if (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs) && mapState.mobs.some(m => m && m._egSpecial && m.curHp > 0 && !m._dead)) {
    return null;
  }

  let isClassic = !!(typeof player !== 'undefined' && player && player.classicMode);
  let isSherine = !isClassic && typeof sherineWorldActive === 'function' && sherineWorldActive();
  let isMad = !isClassic && typeof sherineMadActive === 'function' && sherineMadActive();
  let poolLv = 75;
  let pool = (typeof DB !== 'undefined' && DB.maps && Array.isArray(DB.maps[mapId])) ? DB.maps[mapId] : [];
  if (pool.length) {
    let lvs = pool.map(id => (DB.mobs[id] && DB.mobs[id].lv) || 0).filter(Boolean);
    if (lvs.length) poolLv = Math.max(1, Math.round(lvs.reduce((a, b) => a + b, 0) / lvs.length));
  }
  let tier = egMapTierFromContext(mapId, poolLv);

  // 一般非席琳低等地圖不出奇遇怪；一般／瘋狂席琳全圖皆可出；經典模式限 T3–T6 (lv>=90 或 T3+ 地圖)
  if (!isSherine && !(isClassic && (tier >= 3 || poolLv >= 90)) && !(tier >= 3 || poolLv >= 90)) {
    return null;
  }

  // 🎯 2. 特殊怪使用獨立低頻奇遇機率表（已移除組隊人數倍率 squadRateMult；約 1.55%～3.70%）
  let candidates = [];
  // 1. 黃金寶藏哥布林 (T1-T6 全開)
  candidates.push({ id: 'eg_goblin', p: isMad ? 0.009 : 0.006 });
  // 2. 古物晶靈 (T1-T6 全開)
  candidates.push({ id: 'eg_crystal_elem', p: isMad ? 0.008 : 0.005 });
  // 3. 席琳結晶化身（經典模式為聖徽守護靈且限 T3-T6）
  if (isSherine || (isClassic && tier >= 3)) {
    candidates.push({ id: 'eg_shilen_avatar', p: isMad ? 0.007 : 0.0045 });
  }
  // 4. 裂縫傳送使者 (T2-T6)
  if (tier >= 2 || poolLv >= 85) {
    candidates.push({ id: 'eg_rift_herald', p: isMad ? 0.006 : 0.004 });
  }
  // 5. 遠古龍魂殘影 (T3-T6)
  if (tier >= 3 || poolLv >= 90) {
    candidates.push({ id: 'eg_dragon_remnant', p: isMad ? 0.0045 : 0.003 });
  }
  // 6. 混沌異界獵手 (瘋狂席琳 或 T5-T6)
  if (isMad || tier >= 5 || poolLv >= 101) {
    candidates.push({ id: 'eg_chaos_hunter', p: isMad ? 0.0025 : 0.0015 });
  }

  let totalP = candidates.reduce((s, c) => s + c.p, 0);
  let r = Math.random();
  if (r >= totalP) return null;
  let acc = 0, picked = null;
  for (const c of candidates) {
    acc += c.p;
    if (r < acc) { picked = c.id; break; }
  }
  if (!picked) return null;

  return egBuildSpecialMob(picked, tier, poolLv, isClassic, isSherine, isMad);
}

function egBuildSpecialMob(specId, tier, lv, isClassic, isSherine, isMad) {
  let baseLv = Math.max(75, lv || (75 + tier * 5));
  let eles = ['fire', 'water', 'earth', 'wind'];
  let randEle = eles[Math.floor(Math.random() * eles.length)];
  let nowTick = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;

  let m = null;
  if (specId === 'eg_goblin') {
    let goldBase = [0, 500000, 1000000, 1800000, 2800000, 3800000, 5000000][tier] || 500000;
    m = {
      id: 'eg_goblin', _egId: 'eg_goblin', _egSpecial: true, _noRandomAffix: true,
      _egBadge: '💰限時秘寶', _egGlow: 'mob-special-gold',
      n: '黃金寶藏哥布林', img: 'assets/anim/哥布林/idle_0.png',
      lv: baseLv, s: 'S', beh: '被動', race: '怪物', e: 'none',
      hp: Math.round((16000 + tier * 14000) * 1.15), ac: -125, dr: 5, mr: 140,
      exp: 40000 * tier, goldMin: Math.round(goldBase * 0.8), goldMax: goldBase,
      atkSpd: 1.5, dmg: [1, 2], db: 0, hit: 50, noAttack: true, hard: false,
      _escapeTicks: 250, _egTier: tier
    };
  } else if (specId === 'eg_crystal_elem') {
    m = {
      id: 'eg_crystal_elem', _egId: 'eg_crystal_elem', _egSpecial: true, _noRandomAffix: true,
      _egBadge: '💎古物晶靈', _egGlow: 'mob-special-gold',
      _presetAffixes: ['arcane_barrier'],
      n: '古物晶靈', img: 'assets/anim/水屬性精靈/d6/idle_0.png',
      lv: baseLv, s: 'M', beh: '主動', race: '精靈', e: randEle,
      hp: 22000 + tier * 20000, ac: -78, dr: 6, mr: 170,
      exp: 35000 * tier, goldMin: 20000 * tier, goldMax: 45000 * tier,
      atkSpd: 1.35, dmg: [4, 70 + tier * 15], db: 120 + tier * 35, hit: 85 + tier * 6,
      noAttack: false, hard: false, _egTier: tier
    };
  } else if (specId === 'eg_shilen_avatar') {
    let nm = isClassic ? '聖徽守護靈' : '席琳結晶化身';
    let img = isClassic ? 'assets/anim/不滅的巫妖/idle_0.png' : 'assets/anim/夢幻之島火精靈王/idle_0.png';
    m = {
      id: 'eg_shilen_avatar', _egId: 'eg_shilen_avatar', _egSpecial: true, _noRandomAffix: true,
      _egBadge: isClassic ? '⚜️聖徽守護' : '🔮席琳結晶', _egGlow: 'mob-special-chaos',
      n: nm, img,
      lv: baseLv + 1, s: 'M', beh: '主動', race: isClassic ? '精靈' : '惡魔', e: 'fire', magic: true,
      hp: 30000 + tier * 26000, ac: -88, dr: 18 + tier * 4, mr: 210 + tier * 15,
      exp: 42000 * tier, goldMin: 35000 * tier, goldMax: 65000 * tier,
      atkSpd: 1.28, dmg: [4, 85 + tier * 18], db: 150 + tier * 45, hit: 92 + tier * 6,
      hard: false, _wardCycleTicks: 80, _wardMode: 'phys', _bornTick: nowTick, _egTier: tier,
      mag: { skn: '晶能星爆', cd: 55, chance: 0.55, dmg: [7, 36], db: 260 + tier * 70, ele: 'fire' }
    };
  } else if (specId === 'eg_rift_herald') {
    m = {
      id: 'eg_rift_herald', _egId: 'eg_rift_herald', _egSpecial: true, _noRandomAffix: true,
      _egBadge: '📜裂縫使者', _egGlow: 'mob-special-chaos',
      n: '裂縫傳送使者', img: 'assets/anim/暗黑思克巴女皇/idle_0.png',
      lv: baseLv + 2, s: 'M', beh: '主動', race: '惡魔', e: 'wind', magic: true,
      hp: 28000 + tier * 24000, ac: -86, dr: 16 + tier * 4, mr: 205 + tier * 12,
      exp: 38000 * tier, goldMin: 30000 * tier, goldMax: 55000 * tier,
      atkSpd: 1.25, dmg: [4, 80 + tier * 16], db: 145 + tier * 40, hit: 90 + tier * 6,
      hard: false, _egTier: tier,
      mag: { skn: '異界緩滯波', cd: 60, chance: 0.55, dmg: [6, 32], db: 240 + tier * 60, ele: 'wind', sec: { type: 'slow', pbase: 260, dur: 10 } }
    };
  } else if (specId === 'eg_dragon_remnant') {
    m = {
      id: 'eg_dragon_remnant', _egId: 'eg_dragon_remnant', _egSpecial: true, _noRandomAffix: true,
      _egBadge: '🐉龍魂殘影', _egGlow: 'mob-special-chaos',
      n: '遠古龍魂殘影', img: 'assets/anim/骨龍/idle_0.png',
      lv: baseLv + 3, s: 'L', beh: '主動', race: '龍族', e: randEle,
      hp: 85000 + tier * 55000, ac: -96, dr: 24 + tier * 6, mr: 240 + tier * 15,
      exp: 85000 * tier, goldMin: 80000 * tier, goldMax: 140000 * tier,
      atkSpd: 1.20, dmg: [5, 115 + tier * 22], db: 220 + tier * 50, hit: 102 + tier * 6,
      hard: true, boss: false, _egTier: tier,
      mag: { skn: '遠古龍魂吐息', cd: 50, chance: 0.60, dmg: [9, 44], db: 380 + tier * 90, ele: randEle }
    };
  } else if (specId === 'eg_chaos_hunter') {
    let pool2 = EG_AFFIX_ALL_IDS.slice();
    let a1 = pool2.splice(Math.floor(Math.random() * pool2.length), 1)[0];
    let a2 = pool2.splice(Math.floor(Math.random() * pool2.length), 1)[0];
    m = {
      id: 'eg_chaos_hunter', _egId: 'eg_chaos_hunter', _egSpecial: true, _noRandomAffix: true,
      _egBadge: '👑混沌獵手', _egGlow: 'mob-special-chaos',
      _presetAffixes: [a1, a2],
      n: '混沌異界獵手', img: 'assets/anim/巴列斯/idle_0.png',
      lv: Math.max(100, baseLv + 4), s: 'L', beh: '主動', race: '惡魔', e: 'fire',
      hp: 190000 + tier * 90000, ac: -108, dr: 38 + tier * 8, mr: 280 + tier * 18,
      exp: 160000 * tier, goldMin: 180000 * tier, goldMax: 320000 * tier,
      atkSpd: 1.12, dmg: [6, 150 + tier * 25], db: 320 + tier * 60, hit: 118 + tier * 5,
      hard: true, boss: true, noHpCurve: true, noDmgCurve: true, _bornTick: nowTick, _egTier: tier,
      mag: { skn: '混沌撕裂斬', cd: 46, chance: 0.65, dmg: [12, 58], db: 560 + tier * 110, ele: 'fire', sec: { type: 'armorBreak', pbase: 310, dur: 12 } }
    };
  }

  if (!m) return null;
  m.curHp = m.hp;
  m._bornTick = nowTick;
  m._bornMs = Date.now();
  m.uid = (typeof uid === 'function') ? uid() : ('eg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6));
  m._born = (typeof _mobBornSeq !== 'undefined') ? ++_mobBornSeq : 1;
  m._magCd = {};
  m.justHit = false;
  m.st = (typeof newMobStatus === 'function') ? newMobStatus() : {};
  m.noAutoTeleport = true;

  // 動畫別名註冊：沿用現成原版序列幀資產（0 缺圖）
  let animAlias = {
    eg_goblin: '哥布林',
    eg_crystal_elem: '水屬性精靈',
    eg_shilen_avatar: isClassic ? '不滅的巫妖' : '夢幻之島火精靈王',
    eg_rift_herald: '暗黑思克巴女皇',
    eg_dragon_remnant: '骨龍',
    eg_chaos_hunter: '巴列斯'
  }[specId];
  if (animAlias && typeof MOB_ANIM_NAMES !== 'undefined' && typeof MOB_ANIM_ALIAS !== 'undefined') {
    MOB_ANIM_ALIAS[m.n] = animAlias;
    if (typeof MOB_ANIM_NAMES.has === 'function' && MOB_ANIM_NAMES.has(animAlias)) MOB_ANIM_NAMES.add(m.n);
    if (typeof MOB_ANIM_8DIR !== 'undefined' && (MOB_ANIM_8DIR.has(animAlias) || animAlias === '水屬性精靈')) MOB_ANIM_8DIR.add(m.n);
    if (typeof MOB_ANIM_BAKED_SHADOW !== 'undefined' && MOB_ANIM_BAKED_SHADOW.has(animAlias)) MOB_ANIM_BAKED_SHADOW.add(m.n);
    if (typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined' && MOB_ANIM_SPRITE_SHADOW.has(animAlias)) MOB_ANIM_SPRITE_SHADOW.add(m.n);
    if (typeof MOB_ANIM_WEAPON_FX !== 'undefined' && MOB_ANIM_WEAPON_FX.has(animAlias)) MOB_ANIM_WEAPON_FX.add(m.n);
    if (typeof MOB_ANIM_WEAPON_FX2 !== 'undefined' && MOB_ANIM_WEAPON_FX2.has(animAlias)) MOB_ANIM_WEAPON_FX2.add(m.n);
  }

  return m;
}

// ---------- 六、生成收尾與戰利品發放 ----------
function egOnMobSpawn(mob, mapId) {
  if (!mob) return;
  if (!mob._bornTick && typeof state !== 'undefined' && state) mob._bornTick = state.ticks || 0;
  if (egIsLightDarkDragonEndBoss(mob)) {
    mob._wardCycleTicks = 150;
    mob._wardMode = mob._wardMode || 'phys';
    mob._dragonWardMult = 0.70;
  }
  egAssignMobAffixes(mob, mapId);
  if (typeof applyMonsterDefenseRebalance === 'function') applyMonsterDefenseRebalance(mob, mapId);   // 🛡️ v4.20 確保支配塔/地下神殿/拉斯塔巴德等所有頭目亦套用防禦重塑（冪等）

  if (mob._egSpecial && typeof logSys === 'function') {
    let col = mob._egId === 'eg_chaos_hunter' ? '#facc15' : (mob._egId === 'eg_goblin' ? '#fbbf24' : '#c084fc');
    let extra = mob._egId === 'eg_goblin' ? '（25 秒內擊敗可掠奪大量秘寶！）'
      : (mob._egId === 'eg_chaos_hunter' ? '（雙詞綴異界強敵登場！擊敗必得高階遺物石與海量碎片！）' : '（擊敗可獲得稀有終局材料！）');
    logSys(`<span style="color:${col};font-weight:800;">✦ 【奇遇降臨】${mob.n}</span> <span class="text-slate-200">現身戰場！${extra}</span>`);
  }
}

function egGrantGuaranteedFloorRelicStone(minPct, maxPct) {
  if (typeof RELIC_STONE_IDS === 'undefined' || !RELIC_STONE_IDS.length) return null;
  let id = RELIC_STONE_IDS[Math.floor(Math.random() * RELIC_STONE_IDS.length)];
  let pct = minPct + Math.floor(Math.random() * Math.max(1, maxPct - minPct + 1));
  if (typeof rsHandleGainRelicStone === 'function') {
    let prevFloor = (typeof _egStonePowerFloor !== 'undefined') ? _egStonePowerFloor : null;
    try {
      window._egStonePowerOverride = pct;
      let res = rsHandleGainRelicStone(id, 1, false, true);
      return { id, pct, res };
    } finally {
      window._egStonePowerOverride = prevFloor;
    }
  }
  return null;
}

function egGrantSpecialMobDrops(mob) {
  if (!mob || !mob._egSpecial || typeof gainItem !== 'function') return;
  let tier = mob._egTier || egMapTierFromContext(typeof mapState !== 'undefined' ? mapState.current : '', mob.lv);
  let isClassic = !!(typeof player !== 'undefined' && player && player.classicMode);
  let isMad = !!(mob._sherine && mob._sherineMad && !isClassic);
  let id = mob._egId;

  const dropSafe = (itemId, cnt) => {
    if (typeof DB !== 'undefined' && DB.items && DB.items[itemId]) {
      gainItem(itemId, Math.max(1, cnt || 1));
    }
  };

  if (id === 'eg_goblin') {
    let scPool = ['scroll_weapon_b', 'scroll_armor_b', 'scroll_acc'];
    let scCnt = 1 + (Math.random() < 0.25 ? 1 : 0);
    for (let i = 0; i < scCnt; i++) dropSafe(scPool[Math.floor(Math.random() * scPool.length)], 1);
    if (Math.random() < 0.16) {
      let pPool = ['panacea_white', 'panacea_str', 'panacea_dex', 'panacea_con', 'panacea_int', 'panacea_wis', 'panacea_cha'];
      dropSafe(pPool[Math.floor(Math.random() * pPool.length)], 1);
    }
    if (tier >= 5 && Math.random() < 0.08) dropSafe('scroll_mythic', 1);
    return;
  }

  if (id === 'eg_crystal_elem') {
    let shards = 15 + Math.floor(Math.random() * 26) + (isMad ? 10 : 0) + (tier >= 4 ? 5 : 0);
    dropSafe('item_relic_shard', shards);
    let stoneChance = isMad ? 0.20 : 0.15;
    let stone = (Math.random() < stoneChance) ? egGrantGuaranteedFloorRelicStone(isMad ? 25 : 20, 42) : null;
    if (typeof logSys === 'function') {
      if (stone) {
        let meta = (typeof RELIC_STONE_META !== 'undefined' && RELIC_STONE_META[stone.id]) ? RELIC_STONE_META[stone.id] : null;
        logSys(`<span class="text-cyan-300 font-bold">💎 【古物晶靈秘寶】獲得 遺物碎片 ×${shards} ＋ 稀有掉落【${meta ? meta.stoneName : stone.id} ${stone.pct}%】！</span>`);
      } else {
        logSys(`<span class="text-cyan-300">💎 【古物晶靈秘寶】獲得 遺物碎片 ×${shards}。</span>`);
      }
    }
    return;
  }

  if (id === 'eg_shilen_avatar') {
    if (isClassic) {
      dropSafe('mat_grade_hero_soul', 2 + Math.floor(Math.random() * 4));
      dropSafe('mat_grade_legend_core', 1 + Math.floor(Math.random() * 3));
      if (Math.random() < 0.50) dropSafe('aden_holy_emblem', 1);
    } else {
      let shCnt = 3 + Math.floor(Math.random() * 6);
      dropSafe('sherine_crystal', shCnt);
      if (Math.random() < (isMad ? 0.70 : 0.40)) {
        dropSafe('sherine_crystal_relic', isMad ? 2 : 1);
      }
    }
    return;
  }

  if (id === 'eg_rift_herald') {
    if (tier <= 2) {
      dropSafe(Math.random() < 0.5 ? 'item_sandworm_scroll' : 'item_zeros_scroll', 1);
    } else if (tier <= 4) {
      dropSafe('item_dom_top_scroll', 1);
      if (Math.random() < 0.6) dropSafe('mat_torn_temple_shard', 2 + Math.floor(Math.random() * 3));
      if (Math.random() < 0.45 && (typeof isWorldDropAllowed !== 'function' || isWorldDropAllowed('item_dom_rift_box', !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(typeof player !== 'undefined' && player && player.classicMode)))) dropSafe('item_dom_rift_box', 1);
    } else {
      dropSafe(Math.random() < 0.55 ? 'item_ut_scroll' : 'item_dom_top_scroll', 1);
      dropSafe('mat_balrog_fort_shard', 1 + Math.floor(Math.random() * 2));
      if (Math.random() < 0.6 && (typeof isWorldDropAllowed !== 'function' || isWorldDropAllowed('item_dom_rift_box', !!mob._sherine, !!(mob._sherine && mob._sherineMad), !!(typeof player !== 'undefined' && player && player.classicMode)))) dropSafe('item_dom_rift_box', 1);
    }
    return;
  }

  if (id === 'eg_dragon_remnant') {
    let bloods = ['mat_antharas_blood', 'mat_fafurion_blood', 'mat_lindvior_blood', 'mat_valakas_blood'];
    dropSafe(bloods[Math.floor(Math.random() * bloods.length)], 2 + Math.floor(Math.random() * 3));
    dropSafe('mat_dragon_heart', 1 + Math.floor(Math.random() * 2));
    dropSafe(Math.random() < 0.5 ? 'mat_halpas_essence' : 'mat_aurakia_essence', 1 + (tier >= 5 ? 1 : 0));
    if (tier >= 5 && Math.random() < 0.22) {
      let rareD = ['mat_halpas_heart', 'mat_aurakia_soul', 'item_dragon_heart'];
      dropSafe(rareD[Math.floor(Math.random() * rareD.length)], 1);
    }
    return;
  }

  if (id === 'eg_chaos_hunter') {
    dropSafe('item_relic_shard', 60);
    let stone = (Math.random() < 0.30) ? egGrantGuaranteedFloorRelicStone(30, 48) : null;
    if (Math.random() < 0.35) dropSafe('doll_box_high', 1);
    if (Math.random() < 0.30) dropSafe('panacea_white', 1);
    if (Math.random() < 0.20) dropSafe('scroll_mythic', 1);
    if (typeof logSys === 'function') {
      if (stone) {
        let meta = (typeof RELIC_STONE_META !== 'undefined' && RELIC_STONE_META[stone.id]) ? RELIC_STONE_META[stone.id] : null;
        logSys(`<span class="text-yellow-300 font-bold">👑 【混沌異界獵手凱旋】獲得 遺物碎片 ×60 ＋ 珍稀掉落【${meta ? meta.stoneName : stone.id} ${stone.pct}%】！</span>`);
      } else {
        logSys(`<span class="text-yellow-300 font-bold">👑 【混沌異界獵手凱旋】獲得 遺物碎片 ×60！</span>`);
      }
    }
  }
}


// ---------- 七、T1–T6 區域固有「體生特性」與團隊 Raid 頭目階段機制（Batch 3）----------
function egIsErodedDragon(mob) {
  if (!mob || !mob.boss) return false;
  return /^(ant_antharas|faf_fafurion|lin_lindvior|val_valakas)_eroded$/.test(mob.id || '') || /^被侵蝕的/.test(mob.n || '');
}

function egIsLightDarkDragonEndBoss(mob) {
  if (!mob || !mob.boss) return false;
  return mob.id === 'hal_halpas_3' || mob.id === 'aur_aurakia_3' || mob.n === '毀滅的闇龍・哈爾巴斯' || mob.n === '狂亂的光龍・奧拉奇里亞';
}

function egIsReaperBoss(mob) {
  if (!mob || !mob.boss) return false;
  return (mob.domBoss && mob.domFloor === 11) || mob.id === 'dom_boss_top' || mob.id === 'dom_awaken_top' || /鐮刀死神/.test(mob.n || '');
}

function egIsKenMainBoss(mob) {
  return !!(mob && mob.boss && (mob.id === 'ken_raid_ken_2' || mob.n === '【闇魂】反王肯恩'));
}

function egKenLieutenantsAlive() {
  if (typeof mapState === 'undefined' || !Array.isArray(mapState.mobs)) return false;
  return mapState.mobs.some(m => m && m.curHp > 0 && !m._dead && (
    m.id === 'ken_raid_kurt_2' || m.id === 'ken_raid_senis_2' ||
    m.n === '【闇魂】黑騎士隊長・克特' || m.n === '【闇魂】魔女賽尼斯'
  ));
}

function egIsKenGuardProtected(target) {
  return egIsKenMainBoss(target) && egKenLieutenantsAlive();
}

function egDemonEyeAlive() {
  if (typeof mapState === 'undefined' || !Array.isArray(mapState.mobs)) return false;
  return mapState.mobs.some(m => m && m.curHp > 0 && !m._dead && (m.utEye || /^魔神之眼/.test(m.n || '')));
}

function egIsDemonEyeProtected(target) {
  if (!target || target.boss || target.utEye || /^魔神之眼/.test(target.n || '')) return false;
  let curMap = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
  if (curMap !== 'ut_outer' && curMap !== 'ut_inner') return false;
  return egDemonEyeAlive();
}

function egMobDotVulnMult(mob) {
  return (mob && mob.balrogPhase === 1) ? 1.30 : 1.0;
}

function egOnMobKill(mob, mapId) {
  if (!mob) return;
  let mid = mapId || ((typeof mapState !== 'undefined' && mapState) ? mapState.current : '');

  if (/^aq_raid_/.test(mid || '') && !mob.boss && typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) {
    mapState.mobs.forEach(b => {
      if (b && b.boss && b.curHp > 0 && !b._dead) {
        let cur = b._swarmArmor || 0;
        if (cur < 5) {
          b._swarmArmor = cur + 1;
          b.dr = (b.dr || 0) + 4;
          if (typeof logCombat === 'function') {
            logCombat(`🐜 <span class="text-amber-300 font-bold">【蟲群共鳴】</span>小怪陣亡為 ${b.n} 凝聚蟲甲（${b._swarmArmor}/5 層，DR +${b._swarmArmor * 4}）！`, 'enemy');
          }
        }
      }
    });
  }

  if ((mob.id === 'ken_raid_kurt_2' || mob.id === 'ken_raid_senis_2' || mob.n === '【闇魂】黑騎士隊長・克特' || mob.n === '【闇魂】魔女賽尼斯') && !egKenLieutenantsAlive()) {
    if (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs) && mapState.mobs.some(b => egIsKenMainBoss(b) && b.curHp > 0 && !b._dead)) {
      if (typeof logCombat === 'function') {
        logCombat('⚔️ <span class="text-amber-300 font-bold">【闇魂護衛瓦解】</span>克特與賽尼斯已倒下，【闇魂】反王肯恩失去 25% 減傷護衛！', 'player-special');
      }
    }
  }
}

function egDealTeamEnvBurnDmg(pctMhp, immThreshold, halfThreshold, bannerPrefix) {
  if (typeof player !== 'undefined' && player && !player.dead && !(typeof inAbsBarrier === 'function' && inAbsBarrier())) {
    let rf = (player.d && player.d.resFire) || 0;
    if (!(immThreshold && rf >= immThreshold)) {
      let dP = Math.max(1, Math.floor((player.mhp || 1000) * pctMhp));
      if (halfThreshold && rf >= halfThreshold) dP = Math.max(1, Math.floor(dP * 0.5));
      if (typeof rsApplyOverhealShield === 'function') dP = rsApplyOverhealShield(player, dP);
      if (dP > 0) {
        player.hp = Math.max(0, (player.hp || 0) - dP);
        if (typeof logCombat === 'function') logCombat(`${bannerPrefix} 你受到 ${dP} 點火屬性環境灼燒傷害！`, 'enemy');
        if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer();
      }
    }
  }
  if (typeof player !== 'undefined' && Array.isArray(player.allies)) {
    player.allies.forEach(a => {
      if (!a || a._downed || (a.curHp || 0) <= 0) return;
      let rfA = (a.d && a.d.resFire) || 0;
      if (immThreshold && rfA >= immThreshold) return;
      let dA = Math.max(1, Math.floor((a.mhp || 1000) * pctMhp));
      if (halfThreshold && rfA >= halfThreshold) dA = Math.max(1, Math.floor(dA * 0.5));
      a.curHp = Math.max(0, (a.curHp || 0) - dA);
      if (a.curHp <= 0) { a.curHp = 0; a._downed = true; a._reviveCd = 150; }
    });
  }
}

function egProcessZoneTraitTick(mapId) {
  if (typeof state === 'undefined' || !state || !player || player.dead) return;
  let mid = mapId || (typeof mapState !== 'undefined' ? mapState.current : '');
  if (!mid || typeof mapState === 'undefined' || !Array.isArray(mapState.mobs)) return;
  let hasLiveMob = mapState.mobs.some(m => m && m.curHp > 0 && !m._dead);
  if (!hasLiveMob) return;

  let now = state.ticks || 0;
  if ((mid === 'zeros_lair' || mid === 'dark_dragon_1f' || mid === 'dark_dragon_2f') && now > 0 && now % 50 === 0) {
    egDealTeamEnvBurnDmg(0.02, 80, 0, '🔥 <span class="text-orange-300 font-bold">【炙炎地脈】</span>');
  }

  let hasBalrogP3 = mapState.mobs.some(m => m && m.balrogPhase === 3 && m.curHp > 0 && !m._dead);
  if (hasBalrogP3 && now > 0 && now % 50 === 0) {
    egDealTeamEnvBurnDmg(0.03, 0, 100, '🌋 <span class="text-orange-400 font-bold">【煉獄熔岩領域】</span>');
  }
}

function egProcessBossRaidTick(mob, idx, now) {
  if (!mob || mob.curHp <= 0 || mob._dead) return;
  let born = mob._bornTick || 0;
  let elapsed = now - born;

  if ((mob.cpSandwormBoss || mob.id === 'cp_sandworm') && elapsed > 0 && elapsed % 120 === 0 && mob._lastSandstormTick !== now) {
    mob._lastSandstormTick = now;
    if (typeof mobActDisabled !== 'function' || !mobActDisabled(mob)) {
      if (typeof player !== 'undefined' && player) player._sandstormBlindUntil = now + 40;
      if (typeof player !== 'undefined' && Array.isArray(player.allies)) {
        player.allies.forEach(a => { if (a && !a._downed) a._sandstormBlindUntil = now + 40; });
      }
      if (typeof logCombat === 'function') {
        logCombat('🏜️ <span class="text-amber-300 font-bold">【沙塵致盲】</span>沙蟲捲起漫天砂暴！全團 4 秒物理命中 -6（王族《恩典庇護：榮耀》可反制）！', 'enemy');
      }
    }
  }

  if (mob.domBoss && mob.domFloor >= 6 && mob.domFloor <= 8 && mob.hp > 0) {
    if (!mob._domThreshTriggered) mob._domThreshTriggered = {};
    for (const th of [75, 50, 25]) {
      if (!mob._domThreshTriggered[th] && mob.curHp <= mob.hp * (th / 100)) {
        mob._domThreshTriggered[th] = true;
        if ((mob.hardSkinMax || 0) > 0 || (mob._hsBase || 0) > 0) {
          if (typeof _syncMobHardSkinMirror === 'function') {
            mob._sunderStacks = Math.max(0, (mob._sunderStacks || 0) - 2);
            if (mob._sunderStacks === 0) mob._sunderUntilTick = 0;
            _syncMobHardSkinMirror(mob);
          } else {
            mob.hardSkin = Math.min(mob.hardSkinMax, (mob.hardSkin || 0) + Math.max(1, Math.ceil(mob.hardSkinMax * 0.30)));
          }
        }
        mob._domCounterUntil = now + 40;
        if (typeof logCombat === 'function') {
          logCombat(`🛡️⚔️ <span class="text-rose-400 font-bold">【支配反擊姿態（${th}%）】</span>${mob.n} 震散 2 層碎甲（重整硬皮）並開啟 4 秒近戰反擊（反彈 15% 近戰傷害）！`, 'enemy');
        }
      }
    }
  }

  if (mob.cpRastaCaptain && elapsed > 0 && elapsed % 100 === 0 && mob._lastShadowEvadeTick !== now) {
    mob._lastShadowEvadeTick = now;
    mob._shadowEvadeReady = true;
  }

  if ((mob.giltasPhase === 1 || mob.giltasPhase === 2) && elapsed > 0 && elapsed % 180 === 0 && mob._lastGiltasPulseTick !== now) {
    mob._lastGiltasPulseTick = now;
    if (typeof mobActDisabled !== 'function' || !mobActDisabled(mob)) {
      if (!mob._reflectWall && !mob._reflectWallWarn) {
        let kinds = ['melee', 'ranged', 'magic'];
        mob._reflectWall = { until: now + 40, kind: kinds[Math.floor(Math.random() * kinds.length)], block: false };
      }
      let baseWave = Math.max(180, Math.round((mob.lv || 106) * 14));
      if (typeof player !== 'undefined' && player && !player.dead && !(typeof inAbsBarrier === 'function' && inAbsBarrier())) {
        let dmgP = Math.max(40, Math.floor(baseWave * (typeof mrMult === 'function' ? mrMult((player.d && player.d.mr) || 0) : 0.7)));
        if (typeof rsApplyOverhealShield === 'function') dmgP = rsApplyOverhealShield(player, dmgP);
        if (dmgP > 0) {
          player.hp = Math.max(0, (player.hp || 0) - dmgP);
          if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer();
        }
      }
      if (typeof player !== 'undefined' && Array.isArray(player.allies)) {
        player.allies.forEach(a => {
          if (!a || a._downed || (a.curHp || 0) <= 0) return;
          let dmgA = Math.max(30, Math.floor(baseWave * 0.8 * (typeof mrMult === 'function' ? mrMult((a.d && a.d.mr) || 0) : 0.7)));
          a.curHp = Math.max(0, (a.curHp || 0) - dmgA);
          if (a.curHp <= 0) { a.curHp = 0; a._downed = true; a._reviveCd = 150; }
        });
      }
      if (typeof logCombat === 'function') {
        logCombat('🩸⚠️ <span class="text-fuchsia-300 font-bold">【吉爾塔斯定時血壁＋深淵震波】</span>王座血壁亮起（4 秒），全團承受深淵震波衝擊！', 'enemy');
      }
    }
  }

  if (mob.balrogPhase === 2 && elapsed > 0 && elapsed % 100 === 0 && mob._lastBalrogP2Tick !== now) {
    mob._lastBalrogP2Tick = now;
    if (typeof mapState !== 'undefined' && Array.isArray(mapState.mobs)) {
      let minions = mapState.mobs.filter(m => m && m !== mob && !m.boss && m.curHp > 0 && !m._dead);
      if (minions.length > 0 && mob.curHp < mob.hp) {
        let healAmt = Math.max(1, Math.floor(mob.hp * 0.03 * (typeof lrMobHealMult === 'function' ? lrMobHealMult(mob) : 1)));
        if (healAmt > 0) {
          mob.curHp = Math.min(mob.hp, mob.curHp + healAmt);
          if (typeof logCombat === 'function') {
            logCombat(`🔥 <span class="text-orange-300 font-bold">【魔紋覺醒・火靈汲取】</span>場上魔僕為炎魔回復 +${healAmt.toLocaleString()} HP（3%）！`, 'enemy');
          }
        }
      }
      if (minions.length < 2 && typeof DB !== 'undefined' && DB.mobs && DB.mobs['bf_mob_priest_dark']) {
        let emptyIdx = mapState.mobs.findIndex(x => !x);
        if (emptyIdx >= 0) {
          let sb = DB.mobs['bf_mob_priest_dark'];
          let spirit = {
            ...sb, n: '煉獄火靈', hp: 52000, curHp: 52000, dr: 42, e: 'fire',
            uid: (typeof uid === 'function' ? uid() : ('sp_' + Date.now())),
            _born: (typeof _mobBornSeq !== 'undefined' ? ++_mobBornSeq : 1), _bornTick: now,
            _magCd: {}, justHit: false, st: (typeof newMobStatus === 'function' ? newMobStatus() : {})
          };
          mapState.mobs[emptyIdx] = spirit;
          if (typeof applySherineBuff === 'function') applySherineBuff(emptyIdx);
          if (spirit.hard && typeof initHardSkin === 'function') initHardSkin(spirit);
          if (typeof logCombat === 'function') logCombat('🔥 <span class="text-rose-300 font-bold">【煉獄火靈召喚】</span>魔紋裂開，召喚出「煉獄火靈」助戰！', 'enemy');
        }
      }
    }
  }

  if (mob.balrogPhase === 3 && mob.hp > 0) {
    if (!mob._balrogJudgeThresh) mob._balrogJudgeThresh = {};
    for (const th of [75, 50, 25]) {
      if (!mob._balrogJudgeThresh[th] && mob.curHp <= mob.hp * (th / 100)) {
        mob._balrogJudgeThresh[th] = true;
        let sharers = [];
        if (typeof player !== 'undefined' && player && !player.dead) sharers.push({ ent: player, isPlayer: true });
        if (typeof player !== 'undefined' && Array.isArray(player.allies)) {
          player.allies.forEach(a => { if (a && !a._downed && (a.curHp || 0) > 0) sharers.push({ ent: a, isPlayer: false }); });
        }
        if (sharers.length > 0) {
          let totalBurst = Math.round((mob.lv || 114) * 320 * (typeof mobSherineDmgMult === 'function' ? mobSherineDmgMult(mob) : 1));
          let share = Math.max(100, Math.floor(totalBurst / sharers.length));
          sharers.forEach(s => {
            if (s.isPlayer) {
              if (typeof inAbsBarrier === 'function' && inAbsBarrier()) return;
              let dP = share;
              if (typeof teamDmgReduceMult === 'function') dP = Math.floor(dP * teamDmgReduceMult(false));
              if (typeof rsApplyOverhealShield === 'function') dP = rsApplyOverhealShield(s.ent, dP);
              if (dP > 0) {
                s.ent.hp = Math.max(0, (s.ent.hp || 0) - dP);
                if (s.ent.hp <= 0 && typeof killPlayer === 'function') killPlayer();
              }
            } else {
              let dA = share;
              if (typeof teamDmgReduceMult === 'function') dA = Math.floor(dA * teamDmgReduceMult(true));
              s.ent.curHp = Math.max(0, (s.ent.curHp || 0) - dA);
              if (s.ent.curHp <= 0) { s.ent.curHp = 0; s.ent._downed = true; s.ent._reviveCd = 150; }
            }
          });
          if (typeof logCombat === 'function') {
            logCombat(`🌋💀 <span class="text-orange-400 font-bold">【煉獄審判（${th}%）】</span>炎魔引爆毀滅業火（總傷 ${totalBurst.toLocaleString()}），由 ${sharers.length} 名成員均分承受（每人基準 ${share.toLocaleString()}）！`, 'enemy');
          }
        }
      }
    }
  }
}

// ---------- 終局異界特殊怪圖鑑靜態登錄與全圖鑑重編 ----------
(function egRegisterSpecialMobsAndRebuildCodex() {
  if (typeof DB !== 'undefined' && DB.mobs) {
    const specs = [
      ['eg_goblin',         { n: '黃金寶藏哥布林', lv: 80, hp: 30000, ac: -125, dr: 5,  mr: 140, e: 'none', race: '怪物', img: 'assets/anim/哥布林/idle_0.png', alias: '哥布林' }],
      ['eg_crystal_elem',   { n: '古物晶靈',       lv: 80, hp: 42000, ac: -78,  dr: 6,  mr: 170, e: 'water', race: '精靈', img: 'assets/anim/水屬性精靈/d6/idle_0.png', alias: '水屬性精靈' }],
      ['eg_shilen_avatar',  { n: '席琳結晶化身',   lv: 81, hp: 56000, ac: -88,  dr: 22, mr: 225, e: 'fire', race: '惡魔', img: 'assets/anim/夢幻之島火精靈王/idle_0.png', alias: '夢幻之島火精靈王' }],
      ['eg_sacred_guard',   { n: '聖徽守護靈',     lv: 81, hp: 56000, ac: -88,  dr: 22, mr: 225, e: 'fire', race: '精靈', img: 'assets/anim/不滅的巫妖/idle_0.png', alias: '不滅的巫妖' }],
      ['eg_rift_herald',    { n: '裂縫傳送使者',   lv: 82, hp: 52000, ac: -86,  dr: 20, mr: 217, e: 'wind', race: '惡魔', img: 'assets/anim/暗黑思克巴女皇/idle_0.png', alias: '暗黑思克巴女皇' }],
      ['eg_dragon_remnant', { n: '遠古龍魂殘影',   lv: 85, hp: 140000, ac: -96, dr: 30, mr: 255, e: 'fire', race: '龍族', img: 'assets/anim/骨龍/idle_0.png', alias: '骨龍', hard: true }],
      ['eg_chaos_hunter',   { n: '混沌異界獵手',   lv: 100, hp: 280000, ac: -108, dr: 46, mr: 298, e: 'fire', race: '惡魔', img: 'assets/anim/巴列斯/idle_0.png', alias: '巴列斯', hard: true, boss: true }]
    ];
    for (const [id, spec] of specs) {
      if (!DB.mobs[id]) DB.mobs[id] = Object.assign({ s: 'M', beh: '主動', exp: 35000 }, spec);
      if (spec.alias && typeof MOB_ANIM_ALIAS !== 'undefined' && typeof MOB_ANIM_NAMES !== 'undefined') {
        MOB_ANIM_ALIAS[spec.n] = spec.alias;
        if (MOB_ANIM_NAMES.has(spec.alias)) MOB_ANIM_NAMES.add(spec.n);
        if (typeof MOB_ANIM_8DIR !== 'undefined' && (MOB_ANIM_8DIR.has(spec.alias) || spec.alias === '水屬性精靈')) MOB_ANIM_8DIR.add(spec.n);
        if (typeof MOB_ANIM_BAKED_SHADOW !== 'undefined' && MOB_ANIM_BAKED_SHADOW.has(spec.alias)) MOB_ANIM_BAKED_SHADOW.add(spec.n);
        if (typeof MOB_ANIM_SPRITE_SHADOW !== 'undefined' && MOB_ANIM_SPRITE_SHADOW.has(spec.alias)) MOB_ANIM_SPRITE_SHADOW.add(spec.n);
        if (typeof MOB_ANIM_WEAPON_FX !== 'undefined' && MOB_ANIM_WEAPON_FX.has(spec.alias)) MOB_ANIM_WEAPON_FX.add(spec.n);
        if (typeof MOB_ANIM_WEAPON_FX2 !== 'undefined' && MOB_ANIM_WEAPON_FX2.has(spec.alias)) MOB_ANIM_WEAPON_FX2.add(spec.n);
      }
    }
  }
  if (typeof rebuildEquipBookIndex === 'function') rebuildEquipBookIndex();
  if (typeof rebuildMiscBookIndex === 'function') rebuildMiscBookIndex();
  if (typeof rebuildRelicBookIndex === 'function') rebuildRelicBookIndex();
  if (typeof rebuildCardIndex === 'function') rebuildCardIndex();
})();
