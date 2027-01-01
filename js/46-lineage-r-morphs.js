// =========================================================================
// 🦋 v7.9.15 天堂R 變身系統大改版（Lv82～95 常規天堂R新變身 ＋ 特殊／支配／神話／唯一變身 ＋ 專屬道具 ＋ 預覽圖選單）
//   1. 新增 17 種 Lv82～Lv95 常規天堂R進階變身（近戰 / 遠距 / 魔法特化）
//   2. 整合既有【變身支配戒指】與【吉爾塔斯變身戒指】解鎖權限與防相消
//   3. 新增 4 件永久特殊變身信物（屠龍者 / 炎魔煉獄 / 光龍奧拉奇里亞 / 闇龍哈爾巴斯）＋ 覺醒的英雄變形卷軸
//   4. 特殊變身收藏被動：每收集 1 件信物永久 HP+100、全傷害+1、DR+1（上限 4 件）
//   5. 嚴格武器限制：如絲莉安限遠距/弓、法系限魔杖/奇古獸、近戰限非遠距；持不符武器將無法獲得攻速覆蓋、變身能力加成與遠程攻擊動作
//   6. 雙欄視覺預覽圖選單：分類頁籤、品階發光卡片格、即時待機／攻擊動畫預覽、最愛釘選與未解鎖來源提示
// =========================================================================
'use strict';

// ---------- 1. 特殊變身信物清單（永久收集加成：每件 HP+100、全傷+1、DR+1） ----------
const LR_MORPH_COLLECTION_TOKENS = [
    'item_morph_dragonslayer',
    'item_morph_balrog',
    'item_morph_golddragon',
    'item_morph_halphas'
];

// ---------- 2. 新增 5 種特殊變身道具定義 ----------
const LR_MORPH_NEW_ITEMS = {
    item_morph_dragonslayer: {
        n: '屠龍者變身徽章',
        type: 'misc',
        req: 'all',
        p: 0,
        noUse: true,
        noJunk: true,
        morphToken: 'dragonslayer',
        c: 'text-fuchsia-200',
        gachaWeight: 0,
        img: 'assets/icons/items/屠龍者變身徽章.png',
        d: '【唯一變身信物】凝聚六大古龍討伐榮耀的終極屠龍徽章。持有此徽章且擁有【變身支配戒指】（或以上）並達 Lv.95 後永久解鎖唯一級【唯一】屠龍者變身（全 10 種武器動態・全六維+2・全傷+24・全命+16・魔傷+20・SP+8・AC-9・DR+10・最大HP+12%・全爆+6%/爆傷+15%・四屬抗+25%・對龍族最終傷害+25%），並計入特殊變身收藏被動（每件永久 HP+100、全傷+1、DR+1）。'
    },
    item_morph_balrog: {
        n: '炎魔煉獄變身符',
        type: 'misc',
        req: 'all',
        p: 0,
        noUse: true,
        noJunk: true,
        morphToken: 'balrog',
        c: 'text-orange-300',
        gachaWeight: 0,
        img: 'assets/icons/items/炎魔煉獄變身符.png',
        d: '【傳說變身信物】封印巴洛克要塞煉獄炎魔之力的火山黑曜符印。獲得後永久解鎖【傳說】煉獄真身・炎魔變身（Lv88・全武器適用・近/魔傷+12、SP+5、火抗+30%、受擊反彈火焰），並計入特殊變身收藏被動（每件永久 HP+100、全傷+1、DR+1）。'
    },
    item_morph_golddragon: {
        n: '殷海薩的黃金龍印記',
        type: 'misc',
        req: 'all',
        p: 0,
        noUse: true,
        noJunk: true,
        morphToken: 'golddragon',
        c: 'text-amber-200',
        gachaWeight: 0,
        img: 'assets/icons/items/殷海薩的黃金龍印記.png',
        d: '【神話變身信物】光龍・奧拉奇里亞賜予的神聖結晶印記。獲得後永久解鎖【神話】光龍的化身・奧拉奇里亞變身（Lv92・全武器適用・魔傷+18、SP+7、全傷+14、HP+10%、MPR+10、HPR+20），並計入特殊變身收藏被動（每件永久 HP+100、全傷+1、DR+1）。'
    },
    item_morph_halphas: {
        n: '闇龍・哈爾巴斯之魂',
        type: 'misc',
        req: 'all',
        p: 0,
        noUse: true,
        noJunk: true,
        morphToken: 'halphas',
        c: 'text-fuchsia-300',
        gachaWeight: 0,
        img: 'assets/icons/items/闇龍哈爾巴斯之魂.png',
        d: '【神話變身信物】蘊含闇龍哈爾巴斯毀滅本源的深淵魂核。獲得後永久解鎖【神話】闇龍・哈爾巴斯變身（Lv92・限近戰武器・近傷+20、近爆+6%、爆傷+15%、無視硬皮+7%、吸血+2%），並計入特殊變身收藏被動（每件永久 HP+100、全傷+1、DR+1）。'
    },
    scroll_poly_hero: {
        n: '覺醒的英雄變形卷軸',
        type: 'scroll',
        req: 'all',
        p: 1000000,
        eff: 'poly',
        polyHero: true,
        dur: 1800,
        c: 'text-purple-300',
        gachaWeight: 0,
        img: 'assets/icons/items/覺醒英雄變形卷軸.png',
        d: '【英雄變形卷軸】售價 100 萬金幣，維持 30 分鐘。可無條件變身為「英雄級以下」所有變身（免變形控制戒指、免等級限制；仍須符合武器類型）。已移除防相消與狩獵經驗加成。'
    },
    scroll_poly_mythic: {
        n: '神話變形卷軸',
        type: 'scroll',
        req: 'all',
        p: 0,
        noJunk: true,
        eff: 'poly',
        polyMythic: true,
        dur: 1800,
        c: 'text-amber-200',
        gachaWeight: 0,
        img: 'assets/icons/items/神話變形卷軸.png',
        d: '【神話變形卷軸・高等頭目稀有掉落】維持 30 分鐘，商店不售、不可製作。可無條件變身為所有變身（含傳說、支配、神話與唯一級，免戒指、免信物、免等級限制；仍須符合武器類型）。'
    }
};

// ---------- 3. APM 速度範本產生器（依武器類型精準設定） ----------
function _lrMakeApm(baseSword, bowVal, heavyBonus) {
    let s = baseSword;
    let d = Math.round(s * 1.09);
    let h = Math.round(s * 0.89) + (heavyBonus || 0);
    let p = Math.round(s * 0.94) + (heavyBonus || 0);
    let b = bowVal || Math.round(s * 0.75);
    return {
        '單手劍': s, '單手鈍器': h, '雙手鈍器': h, '雙手劍': h,
        '弓': b, '十字弓': b,
        '單手矛': p, '雙手矛': p, '鎖鏈劍': p,
        '魔杖': s, '奇古獸': s,
        '匕首': d, '雙刀': s, '鋼爪': s, '雙斧': s
    };
}

// ---------- 4. 天堂R 常規等級變身擴充（Lv82 ～ Lv95 共 17 種；100% 視覺縮圖＝舞台預覽＝實戰動畫同源） ----------
const LR_NEW_POLY_TIERS = [
    {
        min: 82, max: 84, color: 'text-amber-300', forms: [
            {
                n: '覺醒・暗黑騎士', lv: 82, lrMorph: true, wpnRole: 'melee', tierKey: 'gold', tierLabel: 'Lv82 覺醒',
                apm: _lrMakeApm(124, 93), wlk: 15.5, cast: 6.8, stun: 2.0,
                md: 2, mh: 2,
                morphBase: '黑暗騎士', aura: 'lr-aura-gold'
            },
            {
                n: '覺醒・暗黑巡守', lv: 82, lrMorph: true, wpnRole: 'ranged', tierKey: 'gold', tierLabel: 'Lv82 覺醒',
                apm: _lrMakeApm(93, 93), wlk: 15.5, cast: 6.8, stun: 2.0,
                rd: 2, rh: 2,
                morphBase: '黑暗巡守', aura: 'lr-aura-gold'
            },
            {
                n: '覺醒・暗黑法師', lv: 82, lrMorph: true, wpnRole: 'magic', tierKey: 'gold', tierLabel: 'Lv82 覺醒',
                apm: _lrMakeApm(124, 93), wlk: 15.5, cast: 6.2, stun: 2.0,
                mgd: 2, sp: 1, mpr: 2,
                morphBase: '黑暗法師', aura: 'lr-aura-gold'
            }
        ]
    },
    {
        min: 85, max: 86, color: 'text-amber-400', forms: [
            {
                n: '狂暴將軍', lv: 85, lrMorph: true, wpnRole: 'melee', tierKey: 'gold', tierLabel: 'Lv85 進階',
                apm: _lrMakeApm(128, 96), wlk: 15.2, cast: 6.5, stun: 1.9,
                md: 4, mh: 3, ac: -2,
                morphBase: '狂暴將軍', aura: 'lr-aura-amber'
            },
            {
                n: '火焰弓箭手', lv: 85, lrMorph: true, wpnRole: 'ranged', tierKey: 'gold', tierLabel: 'Lv85 進階',
                apm: _lrMakeApm(96, 96), wlk: 15.2, cast: 6.5, stun: 1.9,
                rd: 4, rh: 3, er: 3,
                morphBase: '火焰弓箭手',
                arrowFxFilter: 'hue-rotate(-25deg) saturate(2.2) brightness(1.3) drop-shadow(0 0 6px #f97316)',
                aura: 'lr-aura-amber'
            },
            {
                n: '大魔導師・傑羅斯', lv: 85, lrMorph: true, wpnRole: 'magic', tierKey: 'gold', tierLabel: 'Lv85 進階',
                apm: _lrMakeApm(128, 96), wlk: 15.2, cast: 5.8, stun: 1.9,
                mgd: 4, sp: 2, mpr: 3,
                morphBase: '大魔導師傑羅斯', aura: 'lr-aura-amber'
            }
        ]
    },
    {
        min: 87, max: 89, color: 'text-purple-300', forms: [
            {
                n: '傳奇英雄・甘特', lv: 87, lrMorph: true, wpnRole: 'melee', tierKey: 'hero', tierLabel: 'Lv87 英雄',
                apm: _lrMakeApm(132, 99), wlk: 14.8, cast: 6.2, stun: 1.8,
                md: 6, mh: 5, dr: 2,
                morphBase: '傳奇英雄甘特', aura: 'lr-aura-hero'
            },
            {
                n: '月之絲莉安', lv: 87, lrMorph: true, wpnRole: 'ranged', tierKey: 'hero', tierLabel: 'Lv87 英雄',
                apm: _lrMakeApm(99, 99), wlk: 14.8, cast: 6.2, stun: 1.8,
                rd: 6, rh: 5, rcrit: 3,
                morphBase: '莉絲安',
                arrowFxFilter: 'hue-rotate(165deg) saturate(1.5) brightness(1.25) drop-shadow(0 0 6px #7dd3fc)',
                aura: 'lr-aura-hero'
            },
            {
                n: '英雄法師・喬', lv: 87, lrMorph: true, wpnRole: 'magic', tierKey: 'hero', tierLabel: 'Lv87 英雄',
                apm: _lrMakeApm(132, 99), wlk: 14.8, cast: 5.5, stun: 1.8,
                mgd: 6, sp: 3, magicHit: 3,
                morphBase: '英雄法師喬', aura: 'lr-aura-hero'
            }
        ]
    },
    {
        min: 90, max: 94, color: 'text-fuchsia-300', forms: [
            {
                n: '英雄・特羅斯', lv: 90, lrMorph: true, wpnRole: 'melee', tierKey: 'hero', tierLabel: 'Lv90 英雄',
                apm: Object.assign(_lrMakeApm(136, 103), { '匕首': 148, '雙刀': 140, '鋼爪': 140 }), wlk: 14.5, cast: 5.8, stun: 1.6,
                md: 8, mh: 6, mcrit: 3, dr: 2,
                morphBase: '英雄特羅斯', aura: 'lr-aura-hero'
            },
            {
                n: '英雄・格立特', lv: 90, lrMorph: true, wpnRole: 'melee', tierKey: 'hero', tierLabel: 'Lv90 英雄',
                apm: Object.assign(_lrMakeApm(136, 103, 5), { '雙手劍': 126, '鎖鏈劍': 126, '雙斧': 132 }), wlk: 14.5, cast: 5.8, stun: 1.6,
                md: 9, mh: 5, ac: -3, dr: 3,
                morphBase: '英雄格立特', aura: 'lr-aura-hero'
            },
            {
                n: '英雄・歐文', lv: 90, lrMorph: true, wpnRole: 'ranged', tierKey: 'hero', tierLabel: 'Lv90 英雄',
                apm: _lrMakeApm(103, 103), wlk: 14.5, cast: 5.8, stun: 1.6,
                rd: 8, rh: 6, hardSkinIgnorePct: 3,
                morphBase: '英雄歐文',
                arrowFxFilter: 'saturate(1.8) brightness(1.25) drop-shadow(0 0 6px #facc15)',
                aura: 'lr-aura-hero'
            },
            {
                n: '英雄・依詩蒂', lv: 90, lrMorph: true, wpnRole: 'magic', allowMelee: true, tierKey: 'hero', tierLabel: 'Lv90 英雄',
                apm: _lrMakeApm(136, 103), wlk: 14.5, cast: 5.2, stun: 1.6,
                mgd: 8, sp: 4, spellIgnoreMrPct: 4,
                morphBase: '英雄依詩蒂',
                weaponMorphNote: '原廠天堂R 天鵝羽翼魔劍士 3 向動態：同時支援魔杖／奇古獸與近戰武器（禁用弓類）',
                aura: 'lr-aura-hero'
            }
        ]
    },
    {
        min: 95, max: 9999, color: 'text-rose-400', forms: [
            {
                n: '英雄・克里斯特', lv: 95, lrMorph: true, wpnRole: 'any', tierKey: 'legend', tierLabel: 'Lv95 傳說',
                apm: Object.assign(_lrMakeApm(142, 108, 4), { '雙手劍': 130 }), wlk: 14.2, cast: 5.5, stun: 1.5,
                ed: 10, eh: 8, ac: -4, dr: 4, abnormalResist: 5,
                morphBase: '英雄克里斯特',
                rangedVariant: { morphBase: '英雄歐文' },
                arrowFxFilter: 'saturate(1.8) brightness(1.25) drop-shadow(0 0 6px #facc15)',
                weaponMorphNote: '原廠天堂R 暗紫魔劍克里斯特 3 向動態；持弓自動切換英雄歐文金弓動作',
                aura: 'lr-aura-legend'
            },
            {
                n: '英雄・阿頓', lv: 95, lrMorph: true, wpnRole: 'melee', tierKey: 'legend', tierLabel: 'Lv95 傳說',
                apm: _lrMakeApm(138, 105), wlk: 14.3, cast: 5.5, stun: 1.4,
                md: 6, mh: 6, ac: -6, dr: 6, mr: 10, abnormalResist: 8,
                morphBase: '英雄阿頓', aura: 'lr-aura-legend'
            },
            {
                n: '星耀絲莉安', lv: 95, lrMorph: true, wpnRole: 'ranged', tierKey: 'legend', tierLabel: 'Lv95 傳說',
                apm: _lrMakeApm(108, 108), wlk: 14.2, cast: 5.5, stun: 1.5,
                rd: 10, rh: 8, rcrit: 5, hardSkinIgnorePct: 4, abnormalResist: 5,
                morphBase: '星耀絲莉安',
                arrowFxFilter: 'hue-rotate(175deg) saturate(1.8) brightness(1.35) drop-shadow(0 0 7px #38bdf8)',
                aura: 'lr-aura-legend'
            },
            {
                n: '暗黑之星・宙斯', lv: 95, lrMorph: true, wpnRole: 'magic', tierKey: 'legend', tierLabel: 'Lv95 傳說',
                apm: _lrMakeApm(142, 108), wlk: 14.2, cast: 4.9, stun: 1.5,
                mgd: 12, sp: 5, mpr: 6, spellIgnoreMrPct: 6, abnormalResist: 5,
                morphBase: '暗黑之星宙斯', aura: 'lr-aura-legend'
            }
        ]
    }
];

// ---------- 5. 特殊／支配／神話／唯一變身清單（11 種；全武器形態依近／遠武切換外觀或遠程技能動作） ----------
const LR_SPECIAL_POLY_FORMS = [
    // (A) 控制戒指進階：Lv90 真夏納（覺醒）
    {
        n: '真夏納（覺醒）', lv: 90, lrMorph: true, specialMorph: true, controlOnly: true,
        classMorph: true, classMorphPrefix: '真夏納', trueShannaAwaken: true,
        wpnRole: 'any', tierKey: 'hero', tierLabel: '控制戒專屬', c: 'text-amber-300',
        apm: _lrMakeApm(136, 103), wlk: 14.5, castApm: 92, supportCastApm: 82, stun: 1.6,
        allStats: 1, ed: 6, mgd: 6,
        weaponMorphNote: '全 18 職業 8 方向動態，自動隨手上劍／弓／杖／雙刀切換對應動作',
        reqType: 'control', reqLabel: '變形控制戒指（或以上）', sourceHint: '雜貨／BOSS掉落【變形控制戒指】或裝備【浣熊的變身葉】',
        aura: 'lr-aura-hero'
    },
    // (B) 變身支配戒指（ring_dom_morph）解鎖 5 種【支配】變身（全數升級為原廠 3 向玩家視角動態）
    {
        n: '【支配】闇黑的騎士范德', lv: 85, lrMorph: true, specialMorph: true, domOnly: true,
        wpnRole: 'melee', tierKey: 'dom', tierLabel: '支配專屬', c: 'text-orange-300',
        apm: _lrMakeApm(144, 108), wlk: 14.0, cast: 5.4, stun: 1.4,
        md: 12, mh: 9, ac: -5, dr: 4, hardSkinIgnorePct: 4,
        reqType: 'dom', reqLabel: '變身支配戒指', sourceHint: '支配之塔頭目掉落／製作【變身支配戒指】',
        morphBase: '支配騎士范德', aura: 'lr-aura-dom'
    },
    {
        n: '【支配】邪惡的鐮刀死神', lv: 90, lrMorph: true, specialMorph: true, domOnly: true,
        wpnRole: 'any', tierKey: 'dom', tierLabel: '支配專屬', c: 'text-orange-300',
        apm: _lrMakeApm(145, 110), wlk: 13.9, cast: 5.2, stun: 1.4,
        ed: 14, eh: 9, mgd: 10, ac: -5, dr: 4, hardSkinIgnorePct: 5,
        rangedUsesSkillAnim: true,
        weaponMorphNote: '原廠 3 向玩家視角鐮刀死神：近戰揮斬紅鐮、持弓／法杖改以遠程暗影鐮波施法動作攻擊',
        reqType: 'dom', reqLabel: '變身支配戒指', sourceHint: '支配之塔頭目掉落／製作【變身支配戒指】',
        morphBase: '支配鐮刀死神', aura: 'lr-aura-dom'
    },
    {
        n: '【支配】真‧死亡騎士（冥皇）', lv: 90, lrMorph: true, specialMorph: true, domOnly: true,
        wpnRole: 'melee', tierKey: 'dom', tierLabel: '支配專屬', c: 'text-orange-300',
        apm: _lrMakeApm(148, 110, 4), wlk: 13.9, cast: 5.2, stun: 1.4,
        ed: 12, eh: 10, ac: -5, dr: 5, mcrit: 4,
        reqType: 'dom', reqLabel: '變身支配戒指', sourceHint: '支配之塔頭目掉落／製作【變身支配戒指】',
        morphBase: '支配真死亡騎士', aura: 'lr-aura-dom'
    },
    {
        n: '【支配】月影遊俠・支配絲莉安', lv: 90, lrMorph: true, specialMorph: true, domOnly: true,
        wpnRole: 'ranged', tierKey: 'dom', tierLabel: '支配專屬', c: 'text-orange-300',
        apm: _lrMakeApm(112, 112), wlk: 13.9, cast: 5.2, stun: 1.4,
        rd: 14, rh: 10, rcrit: 5, er: 6, hardSkinIgnorePct: 5,
        reqType: 'dom', reqLabel: '變身支配戒指', sourceHint: '支配之塔頭目掉落／製作【變身支配戒指】',
        morphBase: '支配絲莉安',
        arrowFxFilter: 'hue-rotate(185deg) saturate(2.1) brightness(1.4) drop-shadow(0 0 8px #60a5fa)',
        aura: 'lr-aura-dom'
    },
    {
        n: '【支配】混沌魔導・支配賽尼斯', lv: 90, lrMorph: true, specialMorph: true, domOnly: true,
        wpnRole: 'magic', tierKey: 'dom', tierLabel: '支配專屬', c: 'text-orange-300',
        apm: _lrMakeApm(145, 110), wlk: 13.9, cast: 5.0, stun: 1.4,
        mgd: 16, sp: 6, mpr: 8, magicHit: 6, spellIgnoreMrPct: 6,
        weaponMorphNote: '原廠天堂R 支配賽尼斯 3 向動態（藍髮紫球法杖＋專屬紫光 _w 特效；無視魔抗同步套用主動法術與魔杖附魔）',
        reqType: 'dom', reqLabel: '變身支配戒指', sourceHint: '支配之塔頭目掉落／製作【變身支配戒指】',
        morphBase: '支配賽尼斯', aura: 'lr-aura-dom'
    },
    // (C) 4 件全新特殊變身信物解鎖（全數升級為原廠 3 向玩家視角動態；屠龍者升格為【唯一】終極變身）
    {
        n: '【唯一】屠龍者', lv: 95, lrMorph: true, specialMorph: true,
        wpnRole: 'any', tierKey: 'unique', tierLabel: '唯一終極', c: 'text-fuchsia-200',
        apm: _lrMakeApm(158, 122, 6), wlk: 13.2, cast: 4.6, stun: 1.2,
        allStats: 2, ed: 24, eh: 16, mgd: 20, sp: 8, magicHit: 12,
        ac: -9, dr: 10, er: 8, mr: 15, hpPct: 12,
        mcrit: 6, rcrit: 6, magicCrit: 6, mcritDmg: 15, rcritDmg: 15, magicCritDmg: 15,
        eleRes: 25, abnormalResist: 15, hardSkinIgnorePct: 8, spellIgnoreMrPct: 8, dragonDmgPct: 25,
        reqType: 'token', reqItem: 'item_morph_dragonslayer', reqMinAccess: 2, reqLabel: '屠龍者變身徽章＋變身支配戒指',
        sourceHint: '被侵蝕的瘋狂四龍(0.15%)／光龍／闇龍(0.20%)極低機率掉落，或威頓村【米米】以六龍試煉材料＋10億金幣合成（需同時持有變身支配戒指以上且達 Lv.95）',
        morphBase: '屠龍者',
        weaponVariants: {
            '雙手劍': '屠龍者_雙手劍',
            '匕首': '屠龍者_爪',
            '鋼爪': '屠龍者_爪',
            '單手鈍器': '屠龍者_斧',
            '雙手鈍器': '屠龍者_斧',
            '雙斧': '屠龍者_雙斧',
            '單手矛': '屠龍者_槍',
            '雙手矛': '屠龍者_槍',
            '鎖鏈劍': '屠龍者_槍',
            '雙刀': '屠龍者_雙刀',
            '弓': '屠龍者_弓',
            '十字弓': '屠龍者_弓',
            '魔杖': '屠龍者_杖',
            '奇古獸': '屠龍者_奇古獸'
        },
        rangedVariant: { morphBase: '屠龍者_弓' },
        magicVariant: { morphBase: '屠龍者_杖' },
        arrowFxFilter: 'hue-rotate(-35deg) saturate(2.4) brightness(1.3) drop-shadow(0 0 8px #fb7185)',
        weaponMorphNote: '【唯一終極】原廠天堂R 屠龍者全 10 種武器 3 向動態：隨手上武器自動切換單手劍／雙手巨劍／龍爪匕首／戰斧鈍器／戰士雙斧／龍槍鎖鏈劍／雙刀／屠龍金弓／屠龍魔杖／幻術奇古獸（對龍族增傷 +25% 適用普攻與法術）',
        aura: 'lr-aura-unique'
    },
    {
        n: '【傳說】煉獄真身・炎魔', lv: 88, lrMorph: true, specialMorph: true,
        wpnRole: 'any', tierKey: 'legend', tierLabel: '傳說信物', c: 'text-orange-400',
        apm: _lrMakeApm(142, 106), wlk: 14.3, cast: 5.2, stun: 1.5,
        md: 12, mgd: 12, sp: 5, fireRes: 30, fireReflect: 1,
        rangedUsesSkillAnim: true,
        weaponMorphNote: '原廠 3 向玩家視角煉獄炎魔：近戰魔拳重擊、持弓／法杖改以遠程煉獄烈焰施法動作攻擊',
        reqType: 'token', reqItem: 'item_morph_balrog', reqLabel: '炎魔煉獄變身符',
        sourceHint: '巴洛克要塞【炎魔・煉獄真身】掉落，或【赫克托爾】兌換合成',
        morphBase: '煉獄真身炎魔', aura: 'lr-aura-legend'
    },
    {
        n: '【神話】光龍的化身・奧拉奇里亞', lv: 92, lrMorph: true, specialMorph: true,
        wpnRole: 'any', tierKey: 'mythic', tierLabel: '神話信物', c: 'text-amber-200',
        apm: _lrMakeApm(150, 114), wlk: 13.8, cast: 4.8, stun: 1.3,
        ed: 14, mgd: 18, sp: 7, hpPct: 10, mpr: 10, hpr: 20, spellIgnoreMrPct: 6,
        rangedUsesSkillAnim: true,
        weaponMorphNote: '原廠 3 向玩家視角光龍奧拉奇里亞：近戰龍爪猛擊、持弓／法杖改以聖光龍息遠程動作攻擊',
        reqType: 'token', reqItem: 'item_morph_golddragon', reqLabel: '殷海薩的黃金龍印記',
        sourceHint: '【狂亂的光龍・奧拉奇里亞】副本掉落，或威頓村【米米】合成',
        morphBase: '光龍的化身', aura: 'lr-aura-mythic'
    },
    {
        n: '【神話】闇龍・哈爾巴斯', lv: 92, lrMorph: true, specialMorph: true,
        wpnRole: 'melee', tierKey: 'mythic', tierLabel: '神話信物', c: 'text-fuchsia-300',
        apm: Object.assign(_lrMakeApm(152, 112, 6), { '雙手劍': 138 }), wlk: 13.8, cast: 5.0, stun: 1.3,
        md: 20, mh: 10, mcrit: 6, mcritDmg: 15, hardSkinIgnorePct: 7, vampPct: 0.02,
        reqType: 'token', reqItem: 'item_morph_halphas', reqLabel: '闇龍・哈爾巴斯之魂',
        sourceHint: '【毀滅的闇龍・哈爾巴斯】副本掉落，或威頓村【米米】合成',
        morphBase: '闇龍哈爾巴斯', aura: 'lr-aura-mythic'
    },
    // (D) 吉爾塔斯變身戒指（ring_giltas_morph）解鎖唯一級終極變身（升級為原廠 3 向玩家視角動態）
    {
        n: '【唯一】異界破壞神・吉爾塔斯', lv: 95, lrMorph: true, specialMorph: true, giltasOnly: true,
        wpnRole: 'any', tierKey: 'unique', tierLabel: '唯一終極', c: 'text-fuchsia-200',
        apm: _lrMakeApm(160, 124, 6), wlk: 13.0, cast: 4.4, stun: 1.1,
        allStats: 3, ed: 28, eh: 18, mgd: 28, sp: 10, magicHit: 18,
        ac: -10, dr: 10, mr: 15, hpPct: 12, hpr: 20, mpr: 12,
        mcrit: 8, rcrit: 8, magicCrit: 8, mcritDmg: 20, rcritDmg: 20, magicCritDmg: 20,
        abnormalResist: 20, hardSkinIgnorePct: 12, spellIgnoreMrPct: 12, vampPct: 0.03,
        rangedUsesSkillAnim: true,
        weaponMorphNote: '【唯一終極】原廠 3 向玩家視角吉爾塔斯：近戰滅世魔擊斬殺、持弓／法杖改以高舉雙手釋放遠程深淵魔能動作',
        reqType: 'giltas', reqLabel: '吉爾塔斯變身戒指', sourceHint: '長老會議廳【盧達】獻祭變身支配戒指＋六龍／吉爾塔斯終局材料與 18 億金幣鍛造（需 Lv.95），或【吉爾塔斯王座】最終真身(0.12%)極低機率掉落',
        morphBase: '異界破壞神吉爾塔斯', aura: 'lr-aura-unique'
    }
];

// ---------- 6. 權限、信物收藏與嚴格武器限制核心 API ----------
let _lrWhOwnedCache = null; // { key, raw, rm, ids }
function _lrWhOwnedIds() {
    if (typeof loadWarehouse !== 'function') return null;
    try {
        if (typeof whKey === 'function' && typeof _lsGetStrict === 'function') {
            const key = whKey();
            const raw = _lsGetStrict(key), rm = _lsGetStrict(key + '_rm');
            const c = _lrWhOwnedCache;
            if (c && c.key === key && c.raw === raw && c.rm === rm) return c.ids;
            const w = loadWarehouse();
            if ((typeof _whLoadOk !== 'undefined' && !_whLoadOk) || !w || !Array.isArray(w.items)) return null;
            const ids = new Set(w.items.filter(i => i && (i.cnt || 1) > 0).map(i => i.id));
            _lrWhOwnedCache = { key, raw, rm, ids };
            return ids;
        }
        const w = loadWarehouse();
        if (!w || !Array.isArray(w.items)) return null;
        return new Set(w.items.filter(i => i && (i.cnt || 1) > 0).map(i => i.id));
    } catch (e) { return null; }
}
function _lrHasOwnedItem(itemId, p, checkEquip, checkDex) {
    p = p || (typeof player !== 'undefined' ? player : null);
    if (!p) return false;
    if (checkEquip && p.eq) {
        for (let k in p.eq) {
            if (p.eq[k] && p.eq[k].id === itemId) return true;
        }
    }
    if (Array.isArray(p.inv) && p.inv.some(i => i && i.id === itemId && (i.cnt || 1) > 0)) return true;
    if (checkDex) {
        if (p.miscDex && p.miscDex[itemId]) return true;
        if (Array.isArray(p.warehouse) && p.warehouse.some(i => i && i.id === itemId && (i.cnt || 1) > 0)) return true;
        const _whIds = _lrWhOwnedIds();
        if (_whIds && _whIds.has(itemId)) return true;
    }
    return false;
}

// 變身戒指階級：0=無、1=控制戒/浣熊葉、2=變身支配戒指、3=吉爾塔斯變身戒指
function lrMorphAccessLevel(p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    if (!p) return 0;
    if (_lrHasOwnedItem('ring_giltas_morph', p, true, false)) return 3;
    if (_lrHasOwnedItem('ring_dom_morph', p, true, false)) return 2;
    if (_lrHasOwnedItem('acc_117', p, true, false)) return 1;
    if (typeof rsHasFlag === 'function' && rsHasFlag(p, 'polyControlRing')) return 1;
    if (p.eq) {
        for (let k in p.eq) {
            let e = p.eq[k];
            if (!e) continue;
            if (e.id === 'relic_raccoon_leaf') return 1;
            if (Array.isArray(e.relicStones) && e.relicStones.some(s => s && s.id === 'relic_raccoon_leaf')) return 1;
        }
    }
    return 0;
}

function lrHasMorphToken(itemId, p) {
    return _lrHasOwnedItem(itemId, p, false, true);
}

// 特殊變身信物永久收藏被動（每種 +100 HP、+1 全傷、+1 DR）
function lrMorphCollectionStats(p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    let owned = [];
    LR_MORPH_COLLECTION_TOKENS.forEach(id => {
        if (lrHasMorphToken(id, p)) owned.push(id);
    });
    let count = owned.length;
    return {
        count: count,
        max: LR_MORPH_COLLECTION_TOKENS.length,
        owned: owned,
        hp: count * 100,
        extraDmg: count,
        dr: count
    };
}

function lrHasMorphDispelProtect(p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    if (!p) return false;
    if (lrMorphAccessLevel(p) >= 2) return true;
    return false;
}

function lrIsHeroOrBelowForm(form) {
    if (!form) return false;
    let tk = form.tierKey;
    return !(tk === 'legend' || tk === 'dom' || tk === 'mythic' || tk === 'unique');
}

function lrHasRangedWeapon(p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    let w = (p && p.eq && p.eq.wpn && typeof DB !== 'undefined' && DB.items) ? DB.items[p.eq.wpn.id] : null;
    return !!(w && (w.ranged || w.isBow));
}

function lrHasMagicWeapon(p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    let w = (p && p.eq && p.eq.wpn && typeof DB !== 'undefined' && DB.items) ? DB.items[p.eq.wpn.id] : null;
    if (!w) return false;
    if (w.isWand || w.isQigu) return true;
    let fam = (typeof atkSpdFamily === 'function') ? atkSpdFamily(p.eq.wpn.id) : null;
    return fam === '魔杖' || fam === '奇古獸';
}

function lrMorphWeaponRole(form) {
    if (!form) return 'any';
    if (form.wpnRole) return form.wpnRole;
    if (form.keepClassAppearance || form.classMorph) return 'any';
    if (typeof RANGED_POLY_FORMS !== 'undefined' && RANGED_POLY_FORMS.has(form.n)) return 'ranged';
    return 'melee';
}

function lrMorphWeaponRoleMeta(role, form) {
    if (role === 'ranged') return { icon: '🏹', label: '限遠距/弓', short: '遠距', reqText: '弓類或遠距離武器' };
    if (role === 'magic' && form && form.allowMelee) return { icon: '🔮⚔️', label: '魔杖/近戰皆可', short: '魔劍', reqText: '魔杖、奇古獸或近戰武器（非弓/遠距）' };
    if (role === 'magic')  return { icon: '🔮', label: '限魔杖/奇古獸', short: '魔法', reqText: '魔杖或奇古獸' };
    if (role === 'melee')  return { icon: '⚔️', label: '限近戰武器', short: '近戰', reqText: '近戰武器（非弓/遠距）' };
    return { icon: '✨', label: '全武器適用', short: '全武', reqText: '全武器皆可使用' };
}

function lrMorphWeaponCompatible(form, p) {
    if (!form) return true;
    let role = lrMorphWeaponRole(form);
    if (role === 'any') return true;
    if (role === 'ranged') return lrHasRangedWeapon(p);
    if (role === 'magic') {
        if (form.allowMelee) return !lrHasRangedWeapon(p);
        return lrHasMagicWeapon(p);
    }
    return !lrHasRangedWeapon(p);
}

function lrCheckMorphUnlock(form, p, scrollDef) {
    p = p || (typeof player !== 'undefined' ? player : null);
    let lv = (p && p.lv) || 1;
    let access = lrMorphAccessLevel(p);
    let weaponOk = lrMorphWeaponCompatible(form, p);
    let wm = lrMorphWeaponRoleMeta(lrMorphWeaponRole(form), form);
    let weaponReason = `此變身限定裝備【${wm.reqText}】，拿不符武器無法獲得攻速與能力加成`;
    // v4.33 神話變形卷軸：免戒指、免信物、免等級（含唯一級），僅保留武器相容檢查
    if (scrollDef && scrollDef.polyMythic) {
        return { ok: weaponOk, lvOk: true, itemOk: true, weaponOk, lockReason: '', reason: weaponOk ? '' : weaponReason };
    }
    // v4.33 覺醒的英雄變形卷軸：英雄級以下免戒指、免等級，僅保留武器相容檢查
    if (scrollDef && scrollDef.polyHero && lrIsHeroOrBelowForm(form)) {
        return { ok: weaponOk, lvOk: true, itemOk: true, weaponOk, lockReason: '', reason: weaponOk ? '' : weaponReason };
    }
    let lvOk = lv >= (form.lv || 1);
    let itemOk = true;
    let lockReason = '';
    if (form.reqType === 'giltas' || form.giltasOnly) {
        itemOk = access >= 3;
        if (!itemOk) lockReason = '需持有【吉爾塔斯變身戒指】（或使用【神話變形卷軸】）';
    } else if (form.reqType === 'dom' || form.domOnly) {
        itemOk = access >= 2;
        if (!itemOk) lockReason = '需持有【變身支配戒指】或【吉爾塔斯變身戒指】（或使用【神話變形卷軸】）';
    } else if (form.reqType === 'token' && form.reqItem) {
        let hasTok = lrHasMorphToken(form.reqItem, p);
        let accOk = !form.reqMinAccess || access >= form.reqMinAccess;
        itemOk = hasTok && accOk;
        if (!hasTok && !accOk) lockReason = `需持有【${(DB.items[form.reqItem] && DB.items[form.reqItem].n) || form.reqItem}】與【變身支配戒指】（或使用【神話變形卷軸】）`;
        else if (!hasTok) lockReason = `需持有【${(DB.items[form.reqItem] && DB.items[form.reqItem].n) || form.reqLabel || form.reqItem}】（或使用【神話變形卷軸】）`;
        else if (!accOk) lockReason = '需同時持有【變身支配戒指】（或吉爾塔斯變身戒指）才能駕馭唯一級變身';
    } else if (form.controlOnly) {
        itemOk = access >= 1;
        if (!itemOk) lockReason = '需持有【變形控制戒指】或裝備【浣熊的變身葉】（或使用【覺醒的英雄變形卷軸】）';
    }
    let reason = '';
    if (!itemOk) reason = lockReason;
    else if (!lvOk) reason = `需角色等級達 Lv.${form.lv}`;
    else if (!weaponOk) reason = weaponReason;
    return { ok: itemOk && lvOk && weaponOk, lvOk, itemOk, weaponOk, lockReason, reason };
}

function lrMorphTierInfo(form, fallbackColor) {
    let tk = form && form.tierKey;
    if (tk === 'unique') return { key: 'unique', label: form.tierLabel || '唯一終極', cls: 'lr-mcard-unique', badgeBg: 'bg-fuchsia-950/90 text-fuchsia-200 border-fuchsia-400', textCls: 'text-fuchsia-200' };
    if (tk === 'mythic') return { key: 'mythic', label: form.tierLabel || '神話',     cls: 'lr-mcard-mythic', badgeBg: 'bg-amber-950/90 text-amber-200 border-amber-400',       textCls: 'text-amber-200' };
    if (tk === 'dom')    return { key: 'dom',    label: form.tierLabel || '支配',     cls: 'lr-mcard-dom',    badgeBg: 'bg-orange-950/90 text-orange-200 border-orange-400',    textCls: 'text-orange-300' };
    if (tk === 'legend') return { key: 'legend', label: form.tierLabel || '傳說',     cls: 'lr-mcard-legend', badgeBg: 'bg-rose-950/90 text-rose-200 border-rose-400',          textCls: 'text-rose-300' };
    if (tk === 'hero')   return { key: 'hero',   label: form.tierLabel || '英雄',     cls: 'lr-mcard-hero',   badgeBg: 'bg-purple-950/90 text-purple-200 border-purple-400',    textCls: 'text-purple-300' };
    if (tk === 'gold' || (form && form.lv >= 60)) return { key: 'gold', label: (form && form.tierLabel) || '高階', cls: 'lr-mcard-gold', badgeBg: 'bg-yellow-950/80 text-yellow-200 border-yellow-500/70', textCls: fallbackColor || 'text-yellow-300' };
    if (form && form.lv >= 50) return { key: 'rare', label: '進階', cls: 'lr-mcard-rare', badgeBg: 'bg-sky-950/80 text-sky-200 border-sky-500/70', textCls: fallbackColor || 'text-yellow-200' };
    return { key: 'common', label: '常規', cls: 'lr-mcard-common', badgeBg: 'bg-slate-800 text-slate-300 border-slate-600', textCls: fallbackColor || 'text-slate-100' };
}

// 同步舊存檔中的 player.poly 視覺與數值定義（避免版本修正外觀後舊存檔仍殘留過期 animDir）
function lrSyncPolyState(polyObj) {
    if (!polyObj || !polyObj.n || typeof findPolyForm !== 'function') return polyObj;
    let found = findPolyForm(polyObj.n);
    if (!found || !found.form) return polyObj;
    let keepHero = !!polyObj._heroScroll;
    let keepMythic = !!polyObj._mythicScroll;
    delete polyObj.animDir;
    delete polyObj.animScale;
    delete polyObj.morphBase;
    delete polyObj.weaponVariants;
    delete polyObj.rangedVariant;
    delete polyObj.magicVariant;
    delete polyObj.rangedUsesSkillAnim;
    delete polyObj.weaponMorphNote;
    delete polyObj.allowMelee;
    delete polyObj.arrowFxFilter;
    delete polyObj.aura;
    ['md','mh','rd','rh','ed','eh','mgd','magicHit','sp','hpr','mpr','ac','dr','er','mr',
     'mcrit','rcrit','magicCrit','mcritDmg','rcritDmg','magicCritDmg','abnormalResist',
     'eleRes','fireRes','hpPct','hardSkinIgnorePct','spellIgnoreMrPct','dragonDmgPct',
     'vampPct','fireReflect','spd',
     'allStats','atk','atkApm','apm','castApm','supportCastApm','shanna','trueShanna','trueShannaAwaken'].forEach(k => delete polyObj[k]);
    Object.assign(polyObj, found.form);
    if (found.color) polyObj.c = found.color;
    if (keepHero) polyObj._heroScroll = true;
    if (keepMythic) polyObj._mythicScroll = true;
    return polyObj;
}

function _lrManifestCount(treeKey, pfx) {
    if (typeof ANIM_MANIFEST === 'undefined' || !ANIM_MANIFEST) return null;
    let ent = ANIM_MANIFEST[treeKey];
    if (!ent) return null;
    return (typeof ent[pfx] === 'number') ? ent[pfx] : 0;
}

// 依當前裝備武器解析真實變身外觀（支援全武器族 weaponVariants、rangedVariant/magicVariant 與遠程技能動作 rangedUsesSkillAnim）
function lrResolveMorphVisual(form, p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    if (!form) return { morphBase: null, rangedUsesSkill: false };
    let canon = (form.n && typeof findPolyForm === 'function') ? findPolyForm(form.n) : null;
    let srcForm = (canon && canon.form) ? canon.form : form;
    let isRanged = lrHasRangedWeapon(p);
    let isMagic = lrHasMagicWeapon(p);
    let fam = null;
    if (p && p.eq && p.eq.wpn) {
        if (p.eq.offwpn) fam = '雙斧';
        else if (typeof atkSpdFamily === 'function') fam = atkSpdFamily(p.eq.wpn.id);
    }
    if (srcForm.weaponVariants && fam && srcForm.weaponVariants[fam]) {
        return {
            morphBase: srcForm.weaponVariants[fam],
            rangedUsesSkill: !!(srcForm.rangedUsesSkillAnim && (isRanged || isMagic))
        };
    }
    let v = (srcForm.rangedVariant && isRanged) ? srcForm.rangedVariant
        : ((srcForm.magicVariant && isMagic) ? srcForm.magicVariant : srcForm);
    return {
        morphBase: v.morphBase || null,
        rangedUsesSkill: !!(srcForm.rangedUsesSkillAnim && (isRanged || isMagic))
    };
}

// 取得預覽圖與動畫來源資訊（100% 與實戰 3 向動畫同源，同步支援 _w 武器/火焰光層與施法預覽）
function lrMorphPreviewSource(form, p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    if (!form) return { thumb: '', thumbW: '', animBase: '', isClass: false, wpnPrefix: '', rangedUsesSkill: false, hasSkill: false };
    let vis = lrResolveMorphVisual(form, p);
    if (form.keepClassAppearance || form.classMorph) {
        let av = (p && p.avatar) || (typeof ATK_AV_BY_CLS !== 'undefined' && ATK_AV_BY_CLS[(p && p.cls) || '']) || '男騎士';
        let pfx = form.classMorph ? (form.classMorphPrefix || form.n) : '';
        let folder = pfx + av;
        let treeKey = 'assets/classanim/' + folder;
        let base = 'assets/classanim/' + encodeURIComponent(folder) + '/';
        let set = (form.classMorph && typeof TRUE_SHANNA_ANIM_SETS !== 'undefined' && TRUE_SHANNA_ANIM_SETS[av])
            || (typeof CLASS_ANIM_SETS !== 'undefined' && CLASS_ANIM_SETS[av])
            || { w: ['sword1'], fb: 'sword1' };
        let wk = (typeof _classAnimWpnKey === 'function') ? _classAnimWpnKey(p, set) : (set.fb || 'sword1');
        if (wk === 'unarmed' && set.fb) wk = set.fb;
        return {
            thumb: base + wk + '_idle_0.png',
            thumbW: '',
            fallbackThumb: base + (set.fb || 'sword1') + '_idle_0.png',
            animBase: base,
            treeKey: treeKey,
            isClass: true,
            wpnPrefix: wk + '_',
            rangedUsesSkill: false,
            hasSkill: false
        };
    }
    let mName = vis.morphBase || (typeof MORPH_BATTLE_ALIAS !== 'undefined' && MORPH_BATTLE_ALIAS[form.n]) || form.n;
    let treeKey = 'assets/morphanim/' + mName;
    let mBase = 'assets/morphanim/' + encodeURIComponent(mName) + '/';
    let wCnt = _lrManifestCount(treeKey, 'idle_w_');
    let skCnt = _lrManifestCount(treeKey, 'skill_');
    return {
        thumb: mBase + 'idle_0.png',
        thumbW: (wCnt === null || wCnt > 0) ? (mBase + 'idle_w_0.png') : '',
        fallbackThumb: mBase + 'idle_0.png',
        animBase: mBase,
        treeKey: treeKey,
        isClass: false,
        wpnPrefix: '',
        rangedUsesSkill: vis.rangedUsesSkill,
        hasSkill: skCnt === null ? true : skCnt > 0
    };
}

// 英雄卷軸隨機抽池：無變身戒時保證優先從 Lv85+ 相符武器池抽取
function lrPolyHeroRandomCandidates(p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    let lv = (p && p.lv) || 1;
    let pool85 = [];
    let allMatching = [];
    if (typeof POLY_TIERS !== 'undefined') {
        for (const t of POLY_TIERS) {
            for (const f of t.forms) {
                if (f.lv <= lv && lrMorphWeaponCompatible(f, p)) {
                    allMatching.push(f);
                    if (f.lv >= 85) pool85.push(f);
                }
            }
        }
    }
    if (pool85.length) return pool85;
    if (allMatching.length) {
        let topLv = Math.max(...allMatching.map(f => f.lv));
        return allMatching.filter(f => f.lv >= topLv - 5);
    }
    return (typeof polyRandomCandidates === 'function') ? polyRandomCandidates() : [];
}

// 取得所有可展示於選單中的變身條目
function lrGetAllSelectableMorphs() {
    let list = [];
    let seen = new Set();
    const pushForm = (f, color, isSpecial) => {
        if (!f || !f.n || seen.has(f.n)) return;
        seen.add(f.n);
        list.push({ f, color: f.c || color || 'text-white', isSpecial: !!isSpecial });
    };
    LR_SPECIAL_POLY_FORMS.forEach(f => pushForm(f, f.c || 'text-amber-300', true));
    if (typeof CONTROL_ONLY_POLY_FORMS !== 'undefined') {
        CONTROL_ONLY_POLY_FORMS.forEach(f => pushForm(f, f.c || 'text-yellow-400', true));
    }
    if (typeof POLY_TIERS !== 'undefined') {
        for (const t of POLY_TIERS) {
            for (const f of t.forms) pushForm(f, t.color, false);
        }
    }
    return list;
}

// ---------- 7. 強化變身說明文字（含武器限制與新增高階屬性） ----------
function lrPolyFormBonusLines(f) {
    let out = [];
    if (!f) return out;
    if (f.allStats) out.push(`全六維 +${f.allStats}`);
    if (f.md)  out.push(`近距離傷害 +${f.md}`);
    if (f.mh)  out.push(`近距離命中 +${f.mh}`);
    if (f.rd)  out.push(`遠距離傷害 +${f.rd}`);
    if (f.rh)  out.push(`遠距離命中 +${f.rh}`);
    if (f.ed)  out.push(`額外全傷害 +${f.ed}`);
    if (f.eh)  out.push(`額外全命中 +${f.eh}`);
    if (f.mgd) out.push(`魔法傷害 +${f.mgd}`);
    if (f.magicHit) out.push(`魔法命中 +${f.magicHit}`);
    if (f.sp)  out.push(`額外魔攻(SP) +${f.sp}`);
    if (f.hpr) out.push(`HP 恢復 +${f.hpr}`);
    if (f.mpr) out.push(`MP 恢復 +${f.mpr}`);
    if (f.hpPct) out.push(`最大 HP +${f.hpPct}%`);
    if (f.ac)  out.push(`AC ${f.ac}`);
    if (f.dr)  out.push(`傷害減免(DR) +${f.dr}`);
    if (f.er)  out.push(`ER +${f.er}`);
    if (f.mr)  out.push(`MR +${f.mr}`);
    if (f.mcrit) out.push(`近戰爆擊 +${f.mcrit}%`);
    if (f.rcrit) out.push(`遠距爆擊 +${f.rcrit}%`);
    if (f.magicCrit) out.push(`魔法爆擊 +${f.magicCrit}%`);
    if (f.mcritDmg) out.push(`近戰爆傷 +${f.mcritDmg}%`);
    if (f.rcritDmg) out.push(`遠距爆傷 +${f.rcritDmg}%`);
    if (f.magicCritDmg) out.push(`魔法爆傷 +${f.magicCritDmg}%`);
    if (f.hardSkinIgnorePct) out.push(`無視硬皮減傷 +${f.hardSkinIgnorePct}%`);
    if (f.spellIgnoreMrPct) out.push(`無視魔抗 +${f.spellIgnoreMrPct}%`);
    if (f.abnormalResist) out.push(`全異常抗性 +${f.abnormalResist}%`);
    if (f.eleRes) out.push(`四屬性抗性 +${f.eleRes}%`);
    if (f.fireRes) out.push(`火屬性抗性 +${f.fireRes}%`);
    if (f.dragonDmgPct) out.push(`對龍族最終傷害 +${f.dragonDmgPct}%`);
    if (f.vampPct) out.push(`普攻吸血 +${Math.round(f.vampPct * 100)}%`);
    if (f.fireReflect) out.push(`受擊反彈煉獄火焰傷害`);
    if (f.spd) out.push(`攻速 +${f.spd}%`);
    return out;
}

function lrPolyFormSpeedLines(f, p) {
    p = p || (typeof player !== 'undefined' ? player : null);
    let out = [];
    const fmtSec = v => Math.max(0, Number(v) || 0).toFixed(2);
    const movePct = (f.wlk != null && f.wlk > 0) ? Math.round(100 * 16 / f.wlk) : null;
    if (f.atkApm != null) {
        out.push(`攻擊間隔 ${fmtSec(60 / Math.max(1, f.atkApm))}s`);
        if (f.castApm != null) out.push(`施法 ${fmtSec(60 / Math.max(1, f.castApm))}s`);
        else if (f.cast != null) out.push(`施法 ${fmtSec(f.cast / 10)}s`);
        if (f.stun != null) out.push(`硬直 ${fmtSec(f.stun / 10)}s`);
    } else if (f.shanna || f.trueShanna) {
        let s = f.trueShanna && typeof trueShannaSpeedForActor === 'function' ? trueShannaSpeedForActor(p)
            : (typeof shannaSpeedForActor === 'function' ? shannaSpeedForActor(p) : {});
        if (s.apm != null) out.push(`攻擊間隔 ${fmtSec(60 / Math.max(1, s.apm))}s`);
        out.push(`施法 ${fmtSec(60 / Math.max(1, f.castApm || 80))}s`);
        if (s.hitstun != null) out.push(`硬直 ${fmtSec(s.hitstun / 10)}s`);
        if (f.trueShanna && s.wlk) out.push(`移速 ${Math.round(100 * 16 / s.wlk)}%`);
    } else if (f.apm != null) {
        let role = lrMorphWeaponRole(f);
        let fam = (p && p.eq && p.eq.wpn && typeof atkSpdFamily === 'function') ? atkSpdFamily(p.eq.wpn.id) : null;
        let repKey = (fam && f.apm[fam]) ? fam : (role === 'ranged' ? '弓' : (role === 'magic' ? '魔杖' : '單手劍'));
        let apmVal = f.apm[repKey] || f.apm['單手劍'] || 60;
        out.push(`攻擊間隔 ${fmtSec(60 / Math.max(1, apmVal))}s (${apmVal}/分)`);
        if (f.castApm != null) out.push(`施法 ${fmtSec(60 / Math.max(1, f.castApm))}s`);
        else if (f.cast != null) out.push(`施法 ${fmtSec(f.cast / 10)}s`);
        if (f.stun != null) out.push(`硬直 ${fmtSec(f.stun / 10)}s`);
    } else if (f.atk != null) {
        out.push(`攻擊間隔 ${fmtSec(Math.round(f.atk * 6000 / 1440) / 100)}s`);
        if (f.cast != null) out.push(`施法 ${fmtSec(f.cast / 10)}s`);
        if (f.stun != null) out.push(`硬直 ${fmtSec(f.stun / 10)}s`);
    }
    if (movePct != null && !f.trueShanna) out.push(`移速 ${movePct}%`);
    return out;
}

// ---------- 8. 視覺預覽圖變身選單 UI（雙欄：卡片格 + 即時動態預覽面板） ----------
const _lrPolyUiState = {
    uid: null,
    tab: 'special',
    search: '',
    onlyUnlocked: false,
    selectedName: null,
    previewAct: 'idle', // 'idle' | 'attack'
    animTimer: null,
    animFrames: [],
    animIdx: 0,
    animKey: ''
};

function _lrInjectMorphUiCss() {
    if (typeof document === 'undefined' || document.getElementById('lr-morph-ui-style')) return;
    let st = document.createElement('style');
    st.id = 'lr-morph-ui-style';
    st.textContent = `
#poly-modal {
  position: fixed; inset: 0; z-index: 90;
  display: flex; align-items: center; justify-content: center;
  padding: 12px; box-sizing: border-box;
}
#poly-modal.hidden { display: none !important; }
#poly-modal .lr-poly-backdrop {
  position: absolute; inset: 0; background: rgba(2,6,23,0.78);
}
#poly-modal .lr-poly-shell {
  position: relative; z-index: 2;
  width: min(820px, 94vw);
  max-height: min(620px, 84vh);
  display: flex; flex-direction: column; gap: 8px;
  padding: 12px 14px; box-sizing: border-box;
  border-radius: 12px; border: 1px solid rgba(100,116,139,0.75);
  background: rgba(10,15,28,0.97);
  box-shadow: 0 20px 50px rgba(0,0,0,0.75);
  overflow: hidden;
}
#poly-modal .lr-poly-header {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding-bottom: 6px; border-bottom: 1px solid rgba(51,65,85,0.8); flex-shrink: 0;
}
#poly-modal .lr-poly-toolbar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px; flex-shrink: 0;
}
#poly-modal .lr-poly-body {
  display: flex; flex-direction: row; gap: 10px;
  flex: 1 1 auto; min-height: 0; overflow: hidden;
}
#poly-modal #poly-modal-list {
  flex: 1 1 0; min-width: 0; min-height: 0;
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: max-content;
  gap: 7px; overflow-y: auto; align-content: start;
  padding: 2px 4px 4px 2px;
}
#poly-modal #lr-poly-preview-pane {
  width: 272px; flex: 0 0 272px; min-height: 0;
  display: flex; flex-direction: column;
  overflow-y: auto; padding: 10px; box-sizing: border-box;
  border-radius: 10px; background: rgba(15,23,42,0.9);
  border: 1px solid rgba(71,85,105,0.75);
}
@media (max-width: 700px) {
  #poly-modal .lr-poly-shell { width: 96vw; max-height: 90vh; }
  #poly-modal .lr-poly-body { flex-direction: column; }
  #poly-modal #poly-modal-list { max-height: 36vh; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  #poly-modal #lr-poly-preview-pane { width: 100%; flex: 0 0 auto; max-height: 38vh; }
}
#poly-modal .lr-mcard {
  position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 2px;
  padding: 6px 5px 6px; border-radius: 9px; background: rgba(15,23,42,0.88);
  border: 1.5px solid rgba(100,116,139,0.5); transition: transform .12s ease, box-shadow .12s ease, border-color .12s ease;
  cursor: pointer; text-align: center; height: auto; min-height: 108px; overflow: hidden; box-sizing: border-box;
}
#poly-modal .lr-mcard:hover { transform: translateY(-1px); border-color: rgba(251,191,36,0.75); }
#poly-modal .lr-mcard.lr-selected {
  box-shadow: 0 0 0 2px #facc15, 0 0 12px rgba(250,204,21,0.45);
  border-color: #fde047 !important; background: rgba(30,41,59,0.96);
}
#poly-modal .lr-mcard-common { border-color: rgba(100,116,139,0.55); }
#poly-modal .lr-mcard-rare   { border-color: rgba(56,189,248,0.65); }
#poly-modal .lr-mcard-gold   { border-color: rgba(250,204,21,0.72); box-shadow: inset 0 0 10px rgba(234,179,8,0.14); }
#poly-modal .lr-mcard-hero   { border-color: rgba(192,132,252,0.8); box-shadow: inset 0 0 12px rgba(168,85,247,0.2); }
#poly-modal .lr-mcard-legend { border-color: rgba(251,113,133,0.85); box-shadow: inset 0 0 14px rgba(244,63,94,0.22); }
#poly-modal .lr-mcard-dom    { border-color: rgba(251,146,60,0.9); box-shadow: inset 0 0 14px rgba(249,115,22,0.25); }
#poly-modal .lr-mcard-mythic { border-color: rgba(253,224,71,0.95); box-shadow: inset 0 0 16px rgba(250,204,21,0.28); }
#poly-modal .lr-mcard-unique { border-color: rgba(232,121,249,0.98); box-shadow: inset 0 0 18px rgba(192,38,211,0.34), 0 0 8px rgba(217,70,239,0.25); }
#poly-modal .lr-mcard.lr-locked { opacity: 0.62; }
#poly-modal .lr-mcard.lr-locked img { filter: grayscale(0.85) brightness(0.65); }
#poly-modal .lr-mthumb-box {
  width: 52px; height: 52px; border-radius: 7px; background: radial-gradient(circle at 50% 60%, rgba(51,65,85,0.72), rgba(2,6,23,0.94));
  overflow: hidden; margin: 14px 0 2px; position: relative; flex-shrink: 0;
}
#poly-modal .lr-mthumb-box img.lr-thumb-portrait { width: 100%; height: 100%; object-fit: cover; border-radius: 6px; }
#poly-modal .lr-mthumb-box img.lr-thumb-sprite { position: absolute; left: 50%; top: 50%; max-width: 155%; max-height: 155%; object-fit: contain; image-rendering: pixelated; transform: translate(-50%, -50%) scale(1.22); z-index: 1; }
#poly-modal .lr-mthumb-box img.lr-thumb-w { position: absolute; left: 50%; top: 50%; max-width: 155%; max-height: 155%; object-fit: contain; image-rendering: pixelated; transform: translate(-50%, -50%) scale(1.22); mix-blend-mode: screen; pointer-events: none; z-index: 2; }
#poly-modal .lr-mthumb-box img.lr-norm-img,
#poly-modal .lr-stage img.lr-norm-img { max-width: none !important; max-height: none !important; object-fit: fill !important; transform: none !important; }
#poly-modal .lr-stage {
  height: 144px; flex-shrink: 0; border-radius: 10px; position: relative; overflow: hidden;
  background: radial-gradient(circle at 50% 65%, rgba(56,189,248,0.16), rgba(15,23,42,0.95) 65%, rgba(2,6,23,0.98));
  border: 1px solid rgba(100,116,139,0.45);
}
#poly-modal .lr-stage img { position: absolute; left: 50%; top: 50%; max-width: 136px; max-height: 136px; object-fit: contain; image-rendering: pixelated; transform: translate(-50%, -50%); z-index: 2; }
#poly-modal .lr-stage img.lr-stage-w { position: absolute; left: 50%; top: 50%; max-width: 136px; max-height: 136px; object-fit: contain; image-rendering: pixelated; transform: translate(-50%, -50%); mix-blend-mode: screen; pointer-events: none; z-index: 3; }
#poly-modal .lr-stage img.lr-stage-class { transform: translate(-50%, -50%) scale(1.7); }
#poly-modal .lr-stage img.lr-stage-morph { transform: translate(-50%, -50%) scale(1.25); }
#poly-modal .lr-stage-actbtns { position: absolute; bottom: 6px; right: 6px; display: flex; gap: 4px; z-index: 10; }
#poly-modal .lr-stage-lockbadge { position: absolute; top: 6px; left: 6px; z-index: 10; }
#poly-modal .lr-mcard-lv { position: absolute; top: 4px; left: 4px; z-index: 4; padding: 1px 4px; border-radius: 4px; font-size: 10px; line-height: 1.2; font-weight: 800; color: #e2e8f0; background: rgba(0,0,0,0.8); pointer-events: none; }
#poly-modal .lr-mcard-fav { position: absolute; top: 4px; right: 5px; z-index: 4; font-size: 13px; line-height: 1; background: transparent; border: 0; padding: 0; cursor: pointer; }
#poly-modal .lr-mcard-role { flex: 0 0 auto; font-size: 10px; line-height: 1.25; color: #94a3b8; white-space: nowrap; margin-top: 1px; }
#poly-modal .lr-mthumb-badge { position: absolute; bottom: 2px; right: 2px; z-index: 10; font-size: 10px; line-height: 1.1; padding: 1px 2px; border-radius: 3px; pointer-events: none; }
.lr-aura-gold   { filter: drop-shadow(0 0 6px rgba(250,204,21,0.65)); }
.lr-aura-amber  { filter: drop-shadow(0 0 7px rgba(245,158,11,0.75)); }
.lr-aura-hero   { filter: drop-shadow(0 0 8px rgba(192,132,252,0.8)); }
.lr-aura-legend { filter: drop-shadow(0 0 9px rgba(251,113,133,0.88)); }
.lr-aura-dom    { filter: drop-shadow(0 0 10px rgba(251,146,60,0.92)); }
.lr-aura-mythic { filter: drop-shadow(0 0 12px rgba(253,224,71,0.95)); }
.lr-aura-unique { filter: drop-shadow(0 0 14px rgba(232,121,249,0.98)); }
#poly-modal .lr-tab-btn {
  padding: 4px 8px; border-radius: 7px; font-size: 11px; font-weight: 700;
  border: 1px solid rgba(71,85,105,0.75); background: rgba(15,23,42,0.85); color: #cbd5e1; cursor: pointer;
}
#poly-modal .lr-tab-btn.active {
  background: linear-gradient(135deg, #4f46e5, #7e22ce); color: #fff; border-color: #c084fc;
}
`;
    document.head.appendChild(st);
}

function _lrStopPreviewAnim() {
    if (_lrPolyUiState.animTimer) {
        clearInterval(_lrPolyUiState.animTimer);
        _lrPolyUiState.animTimer = null;
    }
}

function _lrStartPreviewAnim(form) {
    _lrStopPreviewAnim();
    let imgEl = document.getElementById('lr-poly-preview-img');
    let wEl = document.getElementById('lr-poly-preview-w');
    if (!imgEl || !form) return;
    let srcInfo = lrMorphPreviewSource(form, player);
    let act = _lrPolyUiState.previewAct === 'skill' && srcInfo.hasSkill
        ? 'skill'
        : (_lrPolyUiState.previewAct === 'attack'
            ? (srcInfo.rangedUsesSkill ? 'skill' : 'attack')
            : 'idle');
    let pfx = srcInfo.isClass ? (srcInfo.wpnPrefix + act + '_') : (act + '_');
    let wPfx = (srcInfo.isClass || !srcInfo.thumbW) ? '' : (act + '_w_');
    let key = srcInfo.animBase + pfx;
    _lrPolyUiState.animKey = key;
    imgEl.src = srcInfo.animBase + pfx + '0.png';
    imgEl.onerror = function () {
        this.onerror = null;
        this.src = srcInfo.fallbackThumb || srcInfo.thumb || '';
    };
    if (wEl) {
        if (wPfx) {
            wEl.style.display = '';
            wEl.src = srcInfo.animBase + wPfx + '0.png';
            wEl.onerror = function () { this.style.display = 'none'; };
        } else {
            wEl.style.display = 'none';
        }
    }
    if (typeof Image === 'undefined') return;
    let mCnt = srcInfo.treeKey ? _lrManifestCount(srcInfo.treeKey, pfx) : null;
    let wCnt = (wPfx && srcInfo.treeKey) ? _lrManifestCount(srcInfo.treeKey, wPfx) : 0;
    const maxF = (mCnt === null) ? 10 : Math.min(Math.max(0, mCnt), 16);
    const wMaxF = (!wPfx) ? 0 : ((wCnt === null) ? maxF : Math.min(Math.max(0, wCnt), maxF));
    if (wEl && wPfx && wMaxF === 0) wEl.style.display = 'none';
    if (maxF <= 0) return;
    if (maxF === 1 && wMaxF <= 1) return;
    let frames = [];
    let wFrames = [];
    let probed = 0;
    for (let i = 0; i < maxF; i++) {
        (idx => {
            let im = new Image();
            im.onload = () => {
                if (_lrPolyUiState.animKey !== key) return;
                frames[idx] = im.src;
                probed++;
                if (probed === maxF) _lrRunPreviewLoop(frames, wFrames, key, act);
            };
            im.onerror = () => {
                if (_lrPolyUiState.animKey !== key) return;
                probed++;
                if (probed === maxF) _lrRunPreviewLoop(frames, wFrames, key, act);
            };
            im.src = srcInfo.animBase + pfx + idx + '.png';
            if (wPfx && idx < wMaxF) {
                let wim = new Image();
                wim.onload = () => { if (_lrPolyUiState.animKey === key) wFrames[idx] = wim.src; };
                wim.src = srcInfo.animBase + wPfx + idx + '.png';
            }
        })(i);
    }
}

function _lrRunPreviewLoop(rawFrames, wFrames, key, act) {
    if (_lrPolyUiState.animKey !== key) return;
    let validIdx = [];
    for (let i = 0; i < rawFrames.length; i++) if (rawFrames[i]) validIdx.push(i);
    if (validIdx.length <= 1) return;
    _lrPolyUiState.animFrames = validIdx;
    _lrPolyUiState.animIdx = 0;
    _lrStopPreviewAnim();
    let intervalMs = (act === 'attack' || act === 'skill') ? 95 : 150;
    _lrPolyUiState.animTimer = setInterval(() => {
        let el = document.getElementById('lr-poly-preview-img');
        let wel = document.getElementById('lr-poly-preview-w');
        let modal = document.getElementById('poly-modal');
        if (!el || !modal || modal.classList.contains('hidden')) {
            _lrStopPreviewAnim();
            return;
        }
        _lrPolyUiState.animIdx = (_lrPolyUiState.animIdx + 1) % validIdx.length;
        let fIdx = validIdx[_lrPolyUiState.animIdx];
        el.src = rawFrames[fIdx];
        if (wel) {
            if (wFrames && wFrames[fIdx]) { wel.style.display = ''; wel.src = wFrames[fIdx]; }
            else wel.style.display = 'none';
        }
    }, intervalMs);
}

function _lrGetPolyFavs() {
    if (typeof player === 'undefined' || !player) return [];
    if (!Array.isArray(player.polyFavs)) player.polyFavs = [];
    return player.polyFavs;
}

window._lrTogglePolyFav = function (name, ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    let favs = _lrGetPolyFavs();
    let idx = favs.indexOf(name);
    if (idx >= 0) favs.splice(idx, 1);
    else {
        if (favs.length >= 3) favs.shift();
        favs.push(name);
    }
    if (typeof saveGame === 'function') { try { saveGame(); } catch (e) {} }
    _lrRenderPolyModalBody();
};

window._lrSetPolyTab = function (tab) {
    _lrPolyUiState.tab = tab;
    _lrRenderPolyModalBody();
};

window._lrSetPolySearch = function (val) {
    _lrPolyUiState.search = String(val || '').trim();
    _lrRenderPolyModalBody();
};

window._lrTogglePolyOnlyUnlocked = function () {
    _lrPolyUiState.onlyUnlocked = !_lrPolyUiState.onlyUnlocked;
    _lrRenderPolyModalBody();
};

window._lrSelectPolyCard = function (name) {
    _lrPolyUiState.selectedName = name;
    _lrRenderPolyModalBody();
};

window._lrSetPolyPreviewAct = function (act) {
    _lrPolyUiState.previewAct = (act === 'attack' || act === 'skill') ? act : 'idle';
    _lrRenderPolyPreviewPane();
};

function _lrCurrentScrollDef() {
    if (!_lrPolyUiState.uid || typeof player === 'undefined' || !player || !Array.isArray(player.inv)) return null;
    let it = player.inv.find(i => i && i.uid === _lrPolyUiState.uid);
    return (it && typeof DB !== 'undefined' && DB.items) ? DB.items[it.id] || null : null;
}

function _lrFilterMorphEntries(entries) {
    let tab = _lrPolyUiState.tab;
    let kw = (_lrPolyUiState.search || '').toLowerCase();
    let onlyUnl = _lrPolyUiState.onlyUnlocked;
    let favs = _lrGetPolyFavs();
    let scrollDef = _lrCurrentScrollDef();
    let out = entries.filter(e => {
        let f = e.f;
        let role = lrMorphWeaponRole(f);
        if (tab === 'special' && !e.isSpecial) return false;
        if (tab === 'melee' && role !== 'melee' && role !== 'any' && !f.allowMelee) return false;
        if (tab === 'ranged' && role !== 'ranged' && role !== 'any') return false;
        if (tab === 'magic' && role !== 'magic' && role !== 'any') return false;
        if (tab === 'class' && !(f.keepClassAppearance || f.classMorph)) return false;
        if (kw && !f.n.toLowerCase().includes(kw)) return false;
        if (onlyUnl) {
            let chk = lrCheckMorphUnlock(f, player, scrollDef);
            if (!chk.itemOk || !chk.lvOk) return false;
        }
        return true;
    });
    out.sort((a, b) => {
        let fa = favs.includes(a.f.n) ? 1 : 0;
        let fb = favs.includes(b.f.n) ? 1 : 0;
        if (fa !== fb) return fb - fa;
        let ca = lrCheckMorphUnlock(a.f, player, scrollDef);
        let cb = lrCheckMorphUnlock(b.f, player, scrollDef);
        let ua = (ca.itemOk && ca.lvOk) ? 1 : 0;
        let ub = (cb.itemOk && cb.lvOk) ? 1 : 0;
        if (ua !== ub) return ub - ua;
        if ((b.f.lv || 0) !== (a.f.lv || 0)) return (b.f.lv || 0) - (a.f.lv || 0);
        return a.f.n.localeCompare(b.f.n, 'zh-Hant');
    });
    return out;
}

function _lrNormBoxImgStyle(treeKey, boxW, boxH, targetVisH, maxVisW) {
    if (typeof SPRITE_METRICS === 'undefined' || !SPRITE_METRICS || !treeKey) return null;
    let met = SPRITE_METRICS[treeKey];
    if (!met || !(met[3] > 0)) return null;
    let [w, h, visW, visH, , cx, cy] = met;
    let s = Math.max(0.32, Math.min(2.4, targetVisH / visH));
    if (visW * s > maxVisW) s = Math.max(0.28, maxVisW / visW);
    let rw = Math.round(w * s);
    let rh = Math.round(h * s);
    let dx = Math.round(rw * (cx != null ? cx : 0.5));
    let dy = Math.round(rh * (cy != null ? cy : 0.5));
    return `width:${rw}px;height:${rh}px;left:calc(50% - ${dx}px);top:calc(50% - ${dy}px);`;
}

function _lrRenderPolyPreviewPane() {
    let pane = document.getElementById('lr-poly-preview-pane');
    if (!pane) return;
    let all = lrGetAllSelectableMorphs();
    let cur = all.find(e => e.f.n === _lrPolyUiState.selectedName) || all[0];
    if (!cur) {
        pane.innerHTML = '<div class="text-slate-400 text-xs p-4 text-center">請從左側選擇一個變身預覽</div>';
        return;
    }
    let f = cur.f;
    let scrollDef = _lrCurrentScrollDef();
    let chk = lrCheckMorphUnlock(f, player, scrollDef);
    let ti = lrMorphTierInfo(f, cur.color);
    let role = lrMorphWeaponRole(f);
    let wm = lrMorphWeaponRoleMeta(role, f);
    let spdLines = lrPolyFormSpeedLines(f, player);
    let bonusLines = lrPolyFormBonusLines(f);
    let srcInfo = lrMorphPreviewSource(f, player);
    let isHeroScroll = !!(scrollDef && scrollDef.polyHero);
    let isMythicScroll = !!(scrollDef && scrollDef.polyMythic);
    let isPreviewOnly = !_lrPolyUiState.uid;
    let isDefaultChoice = !!(player && player.lastPolyChoice === f.n);
    let escN = f.n.replace(/'/g, "\\'");

    let statusBanner = '';
    if (!chk.itemOk) {
        statusBanner = `<div class="p-2 rounded bg-rose-950/75 border border-rose-500/70 text-[11px] text-rose-200 mt-2">
            <div>🔒 <b>尚未解鎖</b>：${chk.lockReason}</div>
            ${f.sourceHint ? `<div class="text-slate-300 mt-0.5">📍 取得管道：${f.sourceHint}</div>` : ''}
        </div>`;
    } else if (!chk.lvOk) {
        statusBanner = `<div class="p-2 rounded bg-amber-950/75 border border-amber-500/70 text-[11px] text-amber-200 mt-2">🔒 等級不足：需達到 <b>Lv.${f.lv}</b>（目前 Lv.${player.lv || 1}）</div>`;
    } else if (!chk.weaponOk) {
        statusBanner = `<div class="p-2 rounded bg-amber-950/85 border border-amber-400 text-[11px] text-amber-200 mt-2">⚠️ <b>武器不符（${wm.icon} ${wm.label}）</b>：必須裝備「${wm.reqText}」才能正常攻擊並獲得變身攻速與能力加成！</div>`;
    } else {
        let _scrollNote = isMythicScroll ? '・神話卷軸 30 分鐘（全變身免條件）'
            : (isHeroScroll ? '・英雄卷軸 30 分鐘（英雄級以下免條件）' : '');
        statusBanner = `<div class="p-1.5 px-2 rounded bg-emerald-950/60 border border-emerald-500/50 text-[11px] text-emerald-200 mt-2">✅ 條件與武器皆符合（${wm.icon} ${wm.label}）${_scrollNote}${isDefaultChoice ? '・<b class="text-amber-300">目前自動預設</b>' : ''}</div>`;
    }

    let actIdleCls = _lrPolyUiState.previewAct === 'idle' ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-slate-800 text-slate-300 border-slate-600';
    let actAtkCls  = _lrPolyUiState.previewAct === 'attack' ? 'bg-rose-600 text-white border-rose-400' : 'bg-slate-800 text-slate-300 border-slate-600';
    let actSkCls   = _lrPolyUiState.previewAct === 'skill' ? 'bg-purple-600 text-white border-purple-400' : 'bg-slate-800 text-slate-300 border-slate-600';

    let confirmBtnHtml;
    if (isPreviewOnly) {
        let canSetDefault = chk.ok && !isDefaultChoice;
        let defLabel = isDefaultChoice
            ? '✅ 已設為自動變身預設'
            : (chk.ok ? '📌 設為自動變身預設（不消耗卷軸）' : (!chk.itemOk ? '🔒 尚未取得對應道具' : (!chk.lvOk ? `🔒 需 Lv.${f.lv}` : '⚠️ 武器類型不符')));
        confirmBtnHtml = `<button type="button" id="lr-poly-confirm-btn" onclick="window.setLastPolyChoice('${escN}')" ${canSetDefault ? '' : 'disabled'}
              class="btn flex-1 py-2 font-bold text-sm ${canSetDefault ? 'bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white border-sky-400' : 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'}">
              ${defLabel}
            </button>`;
    } else {
        let canConfirm = chk.ok;
        let confirmLabel = canConfirm ? '✨ 確認變身（並設為自動預設）' : (!chk.itemOk ? '🔒 尚未取得對應道具' : (!chk.lvOk ? `🔒 需 Lv.${f.lv}` : '⚠️ 武器類型不符'));
        confirmBtnHtml = `<button type="button" id="lr-poly-confirm-btn" onclick="confirmPolySelect('${_lrPolyUiState.uid || ''}','${escN}')" ${canConfirm ? '' : 'disabled'}
              class="btn flex-1 py-2 font-bold text-sm ${canConfirm ? 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white border-amber-400' : 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'}">
              ${confirmLabel}
            </button>`;
    }

    let _stageNorm = _lrNormBoxImgStyle(srcInfo.treeKey, 248, 144, 108, 168);
    let _stageNormCls = _stageNorm ? ' lr-norm-img' : '';
    let _stageNormAttr = _stageNorm ? ` style="${_stageNorm}"` : '';
    pane.innerHTML = `
      <div class="lr-preview-top">
        <div class="lr-preview-stagecol">
          <div class="lr-stage">
            <img id="lr-poly-preview-img" src="${srcInfo.thumb}" class="${f.aura || ''} ${srcInfo.isClass ? 'lr-stage-class' : 'lr-stage-morph'}${_stageNormCls}"${_stageNormAttr} alt="${f.n}" />
            ${srcInfo.thumbW ? `<img id="lr-poly-preview-w" src="${srcInfo.thumbW}" onerror="this.style.display='none';" class="lr-stage-w lr-stage-morph${_stageNormCls}"${_stageNormAttr} alt="" />` : '<img id="lr-poly-preview-w" class="lr-stage-w" style="display:none;" alt="" />'}
            <div class="lr-stage-actbtns">
              <button type="button" onclick="window._lrSetPolyPreviewAct('idle')" class="px-2 py-0.5 text-[11px] rounded border ${actIdleCls}">待機</button>
              <button type="button" onclick="window._lrSetPolyPreviewAct('attack')" class="px-2 py-0.5 text-[11px] rounded border ${actAtkCls}">${srcInfo.rangedUsesSkill ? '遠程施法' : '揮擊'}</button>
              ${srcInfo.hasSkill && !srcInfo.rangedUsesSkill ? `<button type="button" onclick="window._lrSetPolyPreviewAct('skill')" class="px-2 py-0.5 text-[11px] rounded border ${actSkCls}">施法</button>` : ''}
            </div>
            ${!chk.itemOk ? '<div class="lr-stage-lockbadge px-1.5 py-0.5 rounded bg-black/75 border border-rose-500/70 text-[10px] text-rose-300">🔒 未解鎖</div>' : ''}
          </div>
        </div>
        <div class="lr-preview-infocol">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10px] px-1.5 py-0.5 rounded border font-bold ${ti.badgeBg}">${ti.label}</span>
            <span class="text-xs text-slate-400 font-bold">Lv.${f.lv}</span>
            <span class="text-[11px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200">${wm.icon} ${wm.label}</span>
          </div>
          <div class="text-base font-bold ${ti.textCls} mt-1 truncate">${f.n}</div>
          ${f.weaponMorphNote ? `<div class="mt-1 px-2 py-1 rounded bg-sky-950/65 border border-sky-500/50 text-[10px] text-sky-200">⚔️/🏹 ${f.weaponMorphNote}</div>` : ''}
          ${statusBanner}
          <div class="mt-2 p-2 rounded bg-slate-900/90 border border-slate-700/80 text-xs space-y-1.5 lr-preview-statsbox">
            <div class="text-slate-300"><span class="text-sky-300 font-bold">⚡ 速度性能：</span>${spdLines.join('・') || '依武器基礎'}</div>
            <div>
              <span class="text-amber-300 font-bold">✨ 變身加成：</span>
              ${bonusLines.length
                ? `<div class="flex flex-wrap gap-1 mt-1">${bonusLines.map(x => `<span class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/80 text-[11px] text-emerald-200">${x}</span>`).join('')}</div>`
                : '<span class="text-slate-400">純速度特化型（無額外屬性加成）</span>'}
            </div>
          </div>
        </div>
      </div>
      <div class="mt-auto pt-3 flex gap-2 lr-preview-desktop-cta">
        ${confirmBtnHtml}
      </div>
    `;
    let mobFoot = document.getElementById('lr-poly-mobile-footer');
    if (mobFoot) mobFoot.innerHTML = confirmBtnHtml;
    _lrStartPreviewAnim(f);
}

function _lrRenderPolyModalBody() {
    let modal = document.getElementById('poly-modal');
    if (!modal) return;
    let scrollDef = _lrCurrentScrollDef();
    let all = lrGetAllSelectableMorphs();
    let list = _lrFilterMorphEntries(all);
    if (!_lrPolyUiState.selectedName || !all.some(e => e.f.n === _lrPolyUiState.selectedName)) {
        let preferred = list.find(e => lrCheckMorphUnlock(e.f, player, scrollDef).ok) || list[0] || all[0];
        _lrPolyUiState.selectedName = preferred ? preferred.f.n : null;
    }

    // 頂部權限與收藏狀態列
    let metaEl = document.getElementById('lr-poly-meta-bar');
    if (metaEl) {
        let accLv = lrMorphAccessLevel(player);
        let accLabel = (scrollDef && scrollDef.polyMythic)
            ? '🌟 神話變形卷軸（30分・全變身免條件含唯一級）'
            : (scrollDef && scrollDef.polyHero)
                ? '🟣 覺醒的英雄變形卷軸（30分・英雄級以下免條件）'
                : (accLv >= 3 ? '💍 吉爾塔斯變身戒指（唯一＋支配＋控制全開・防相消）'
                    : accLv >= 2 ? '💍 變身支配戒指（支配＋控制全開・防相消）'
                    : accLv >= 1 ? '💍 變形控制戒指（解鎖死騎／克特／黑騎／銀金白金騎士＆夏納）'
                    : '📜 一般變形權限（Lv.1～50 常規；持有變形控制戒可解鎖稀有變身）');
        let col = lrMorphCollectionStats(player);
        metaEl.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span class="text-amber-200 font-bold">${accLabel}</span>
            <span class="px-2 py-0.5 rounded bg-indigo-950/90 border border-indigo-500/60 text-indigo-200">
              🏆 特殊變身收藏 <b>${col.count}/${col.max}</b>（永久 HP+${col.hp}・全傷+${col.extraDmg}・DR+${col.dr}）
            </span>
          </div>`;
    }

    // 頁籤高亮
    let tabsEl = document.getElementById('lr-poly-tabs');
    if (tabsEl) {
        const tabDefs = [
            ['special', '⭐ 特殊・支配・神話'],
            ['melee',   '⚔️ 近戰'],
            ['ranged',  '🏹 遠距'],
            ['magic',   '🔮 魔法'],
            ['class',   '🛡️ 職業外觀'],
            ['all',     '全部']
        ];
        tabsEl.innerHTML = tabDefs.map(([k, lbl]) =>
            `<button type="button" onclick="window._lrSetPolyTab('${k}')" class="lr-tab-btn ${_lrPolyUiState.tab === k ? 'active' : ''}">${lbl}</button>`
        ).join('');
    }

    let chkBtn = document.getElementById('lr-poly-only-unlocked');
    if (chkBtn) {
        chkBtn.className = 'lr-tab-btn ' + (_lrPolyUiState.onlyUnlocked ? 'active' : '');
        chkBtn.textContent = _lrPolyUiState.onlyUnlocked ? '✅ 僅看已解鎖' : '👁️ 含未解鎖預覽';
    }

    // 左側預覽圖卡片格
    let gridEl = document.getElementById('poly-modal-list');
    if (gridEl) {
        let favs = _lrGetPolyFavs();
        if (!list.length) {
            gridEl.innerHTML = '<div class="col-span-full text-center text-slate-400 text-xs py-8">此分類下沒有符合條件的變身。</div>';
        } else {
            gridEl.innerHTML = list.map(({ f, color }) => {
                let chk = lrCheckMorphUnlock(f, player, scrollDef);
                let ti = lrMorphTierInfo(f, color);
                let wm = lrMorphWeaponRoleMeta(lrMorphWeaponRole(f), f);
                let srcInfo = lrMorphPreviewSource(f, player);
                let isSel = _lrPolyUiState.selectedName === f.n;
                let isFav = favs.includes(f.n);
                let lockedCls = (!chk.itemOk || !chk.lvOk) ? 'lr-locked' : '';
                let escN = f.n.replace(/'/g, "\\'");
                let isPortrait = /\.jpg$/i.test(srcInfo.thumb || '');
                let _tNorm = !isPortrait ? _lrNormBoxImgStyle(srcInfo.treeKey, 52, 52, 44, 46) : null;
                let _tNormCls = _tNorm ? ' lr-norm-img' : '';
                let _tNormAttr = _tNorm ? ` style="${_tNorm}"` : '';
                return `
                  <div class="lr-mcard ${ti.cls} ${isSel ? 'lr-selected' : ''} ${lockedCls}" onclick="window._lrSelectPolyCard('${escN}')">
                    <span class="lr-mcard-lv">Lv${f.lv}</span>
                    <button type="button" title="釘選常用" onclick="window._lrTogglePolyFav('${escN}', event)"
                      class="lr-mcard-fav ${isFav ? 'text-amber-300' : 'text-slate-500 hover:text-amber-200'}">${isFav ? '★' : '☆'}</button>
                    <div class="lr-mthumb-box">
                      <img src="${srcInfo.thumb}" onerror="if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='${srcInfo.fallbackThumb || ''}';}else{this.style.display='none';}" class="${f.aura || ''} ${isPortrait ? 'lr-thumb-portrait' : ('lr-thumb-sprite' + _tNormCls)}"${_tNormAttr} alt="${f.n}" />
                      ${srcInfo.thumbW ? `<img src="${srcInfo.thumbW}" onerror="this.style.display='none';" class="lr-thumb-w${_tNormCls}"${_tNormAttr} alt="" />` : ''}
                      ${(!chk.itemOk || !chk.lvOk) ? '<span class="lr-mthumb-badge text-xs bg-black/80 rounded px-0.5">🔒</span>' : (!chk.weaponOk ? '<span class="lr-mthumb-badge text-xs bg-amber-950/90 rounded px-0.5" title="武器不符">⚠️</span>' : '')}
                    </div>
                    <div class="lr-mcard-name ${ti.textCls}" style="flex:0 0 auto;width:100%;margin-top:2px;font-size:11px;font-weight:800;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${f.n}</div>
                    <div class="lr-mcard-role">${wm.icon} ${wm.short}</div>
                  </div>`;
            }).join('');
        }
    }

    _lrRenderPolyPreviewPane();
}

// 🦋 桌機版與共用「設定變身／變身圖鑑」入口：預設開啟預覽／設為自動預設模式（不消耗卷軸）
window.openMorphPreviewEntry = function () {
    if (typeof lrOpenVisualPolySelect === 'function') {
        lrOpenVisualPolySelect('');
    }
};

function lrOpenVisualPolySelect(uid) {
    _lrInjectMorphUiCss();
    _lrPolyUiState.uid = uid;
    _lrPolyUiState.previewAct = 'idle';
    // 若玩家已有最後變身選擇或當前已變身，預設選中它
    if (player && player.lastPolyChoice) {
        _lrPolyUiState.selectedName = player.lastPolyChoice;
    } else if (player && player.poly && player.poly.n) {
        _lrPolyUiState.selectedName = player.poly.n;
    }
    let modal = document.getElementById('poly-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'poly-modal';
    modal.className = 'hidden';
    modal.innerHTML = `
      <div class="lr-poly-backdrop" onclick="closePolyModal()"></div>
      <div class="panel lr-poly-shell">
        <div class="lr-poly-header">
          <div class="font-bold text-sm text-amber-200">🦋 天堂R 變身系統 — 選擇變身外觀</div>
          <button type="button" class="btn px-2.5 py-1 text-xs" onclick="closePolyModal()">✕ 關閉</button>
        </div>
        <div id="lr-poly-meta-bar" style="flex-shrink:0;"></div>
        <div class="lr-poly-toolbar">
          <div id="lr-poly-tabs" class="flex flex-wrap gap-1" style="flex:1 1 auto;"></div>
          <div class="lr-poly-searchrow" style="display:flex;align-items:center;gap:5px;">
            <input type="text" placeholder="搜尋變身..." value="${_lrPolyUiState.search}" oninput="window._lrSetPolySearch(this.value)"
              style="flex:1 1 0;min-width:100px;padding:4px 8px;border-radius:7px;font-size:11px;background:#0f172a;border:1px solid #475569;color:#f1f5f9;" />
            <button type="button" id="lr-poly-only-unlocked" onclick="window._lrTogglePolyOnlyUnlocked()" class="lr-tab-btn" style="flex:0 0 auto;white-space:nowrap;"></button>
          </div>
        </div>
        <div class="lr-poly-body">
          <div id="poly-modal-list"></div>
          <div id="lr-poly-preview-pane"></div>
        </div>
        <div id="lr-poly-mobile-footer" class="hidden"></div>
      </div>`;
    document.body.appendChild(modal);
    _lrRenderPolyModalBody();
    modal.classList.remove('hidden');
}

// ---------- 9. 掛載進既有遊戲資料庫與系統函式 ----------
(function _initLineageRMorphSystem() {
    // (a) 註冊 5 種新道具至 DB.items 與 ITEM_WEIGHTS
    if (typeof DB !== 'undefined' && DB.items) {
        Object.keys(LR_MORPH_NEW_ITEMS).forEach(id => {
            DB.items[id] = LR_MORPH_NEW_ITEMS[id];
        });
        if (DB.items['acc_117']) {
            DB.items['acc_117'].d = '嵌著變幻紋路的戒指，讓施術者得以主宰自身形貌的流轉。裝備或攜帶在背包即可生效：解鎖稀有變身【克特／死亡騎士／黑暗騎士／銀・金・白金騎士／反王肯恩／烈焰的死亡騎士／夏納／真夏納（覺醒）】！';
        }
        if (DB.items['ring_dom_morph']) {
            DB.items['ring_dom_morph'].d = '【神話】蘊含支配之塔空間魔力的頂級神話戒指。AC-3、攻擊速度+12%、全異常抗性+15%、最終全傷害+8%。死神支配套裝部件之一。裝備或攜帶於背包即可擁有高階變身控制＋防相消，並解鎖 5 種【支配】專屬變身！';
        }
        if (DB.items['ring_giltas_morph']) {
            DB.items['ring_giltas_morph'].d = '【神話】封印異界破壞神吉爾塔斯本源之力的終極魔戒！AC-5、全六維+3、攻速+18%、全異常抗性+18%、最終全傷害+14%、無視硬皮 8%、無視魔抗 10%；【深淵黑焰裁決】14% 機率召喚滅世黑焰造成 300% 無視防禦真傷（CD 4.5 秒）。裝備或攜帶於背包即解鎖全部支配變身與唯一級【異界破壞神・吉爾塔斯】變身！';
        }
    }
    if (typeof ITEM_WEIGHTS !== 'undefined') {
        Object.assign(ITEM_WEIGHTS, {
            '屠龍者變身徽章': 1,
            '炎魔煉獄變身符': 1,
            '殷海薩的黃金龍印記': 1,
            '闇龍・哈爾巴斯之魂': 1,
            '覺醒的英雄變形卷軸': 1,
            '神話變形卷軸': 1
        });
    }

    // (b) 擴充 POLY_TIERS（Lv82 ～ Lv95）、RANGED_POLY_FORMS、MORPH_BATTLE_ALIAS
    if (typeof POLY_TIERS !== 'undefined' && Array.isArray(POLY_TIERS)) {
        // 將原本 Lv70..9999 段上限收束至 81，以便新 Lv82/85/87/90/95 依序銜接
        let lv70Tier = POLY_TIERS.find(t => t.min === 70 && t.max >= 9999);
        if (lv70Tier) lv70Tier.max = 81;
        LR_NEW_POLY_TIERS.forEach(tier => {
            if (!POLY_TIERS.some(t => t.min === tier.min)) POLY_TIERS.push(tier);
        });
    }
    if (typeof RANGED_POLY_FORMS !== 'undefined') {
        const rangedNames = [
            '覺醒・暗黑巡守', '火焰弓箭手', '月之絲莉安', '英雄・歐文', '星耀絲莉安',
            '【支配】月影遊俠・支配絲莉安'
        ];
        rangedNames.forEach(n => RANGED_POLY_FORMS.add(n));
    }
    if (typeof MORPH_BATTLE_ALIAS !== 'undefined') {
        LR_NEW_POLY_TIERS.forEach(t => t.forms.forEach(f => {
            if (f.morphBase) MORPH_BATTLE_ALIAS[f.n] = f.morphBase;
        }));
        LR_SPECIAL_POLY_FORMS.forEach(f => {
            if (f.morphBase) MORPH_BATTLE_ALIAS[f.n] = f.morphBase;
        });
    }

    // (c) 注入怪物掉落表（一般與經典雙模式皆可打到）
    const addDrop = (mobName, itemId, rate) => {
        if (typeof MOB_DROPS === 'undefined' || !MOB_DROPS) return;
        if (!MOB_DROPS[mobName]) MOB_DROPS[mobName] = [];
        if (!MOB_DROPS[mobName].some(x => x && x[0] === itemId)) {
            MOB_DROPS[mobName].push([itemId, rate]);
        }
    };
    ['被侵蝕的瘋狂安塔瑞斯', '被侵蝕的瘋狂法利昂', '被侵蝕的瘋狂林德拜爾', '被侵蝕的瘋狂巴拉卡斯'].forEach(n => {
        addDrop(n, 'item_morph_dragonslayer', 0.15);
        addDrop(n, 'scroll_poly_hero', 15);
        addDrop(n, 'scroll_poly_mythic', 1.0);
    });
    addDrop('憤怒的炎魔', 'item_morph_balrog', 0.2);
    addDrop('炎魔・煉獄真身(最終)', 'item_morph_balrog', 1.5);
    addDrop('炎魔・煉獄真身(最終)', 'scroll_poly_hero', 25);
    addDrop('炎魔・煉獄真身(最終)', 'scroll_poly_mythic', 1.5);
    addDrop('狂亂的光龍・奧拉奇里亞', 'item_morph_golddragon', 1.2);
    addDrop('狂亂的光龍・奧拉奇里亞', 'item_morph_dragonslayer', 0.20);
    addDrop('狂亂的光龍・奧拉奇里亞', 'scroll_poly_hero', 25);
    addDrop('狂亂的光龍・奧拉奇里亞', 'scroll_poly_mythic', 1.5);
    addDrop('毀滅的闇龍・哈爾巴斯', 'item_morph_halphas', 1.2);
    addDrop('毀滅的闇龍・哈爾巴斯', 'item_morph_dragonslayer', 0.20);
    addDrop('毀滅的闇龍・哈爾巴斯', 'scroll_poly_hero', 25);
    addDrop('毀滅的闇龍・哈爾巴斯', 'scroll_poly_mythic', 1.5);
    addDrop('吉爾塔斯・滅世真身(最終)', 'scroll_poly_mythic', 2.0);
    if (typeof DOMINANCE_FLOORS !== 'undefined' && Array.isArray(DOMINANCE_FLOORS)) {
        DOMINANCE_FLOORS.forEach(cfg => {
            if (cfg.bossName) {
                addDrop(cfg.bossName, 'scroll_poly_hero', cfg.isTop ? 25 : 10);
                if (cfg.isTop) addDrop(cfg.bossName, 'scroll_poly_mythic', 1.2);
            }
            if (cfg.awakenName) {
                addDrop(cfg.awakenName, 'scroll_poly_hero', cfg.isTop ? 35 : 18);
                addDrop(cfg.awakenName, 'scroll_poly_mythic', cfg.isTop ? 2.0 : 0.6);
            }
        });
    }

    // (d) 注入商店販售（覺醒的英雄變形卷軸）
    if (typeof SHOP_LISTS !== 'undefined' && SHOP_LISTS) {
        ['default', 'npc_boni', 'npc_skvati'].forEach(k => {
            if (Array.isArray(SHOP_LISTS[k]) && !SHOP_LISTS[k].includes('scroll_poly_hero')) {
                let pIdx = SHOP_LISTS[k].indexOf('scroll_poly');
                if (pIdx >= 0) SHOP_LISTS[k].splice(pIdx + 1, 0, 'scroll_poly_hero');
                else SHOP_LISTS[k].push('scroll_poly_hero');
            }
        });
    }

    // (e) 注入 NPC 合成配方（米米：屠龍者／光龍／闇龍信物；赫克托爾：炎魔煉獄變身符）
    if (typeof CRAFT_RECIPES !== 'undefined' && CRAFT_RECIPES && Array.isArray(CRAFT_RECIPES['npc_mimi'])) {
        const mimiMorphs = [
            {
                result: 'item_morph_dragonslayer',
                req: [
                    { id: 'mat_antharas_heart', cnt: 8 }, { id: 'mat_fafurion_heart', cnt: 8 },
                    { id: 'mat_lindvior_heart', cnt: 8 }, { id: 'mat_valakas_heart', cnt: 8 },
                    { id: 'mat_aurakia_soul', cnt: 10 }, { id: 'mat_halpas_heart', cnt: 10 },
                    { id: 'mat_blackmithril_plate', cnt: 50 }, { id: 'gold', cnt: 1000000000 }
                ]
            },
            {
                result: 'item_morph_golddragon',
                req: [
                    { id: 'mat_aurakia_soul', cnt: 5 }, { id: 'mat_aurakia_badge', cnt: 15 },
                    { id: 'mat_aurakia_scale', cnt: 40 }, { id: 'gold', cnt: 120000000 }
                ]
            },
            {
                result: 'item_morph_halphas',
                req: [
                    { id: 'mat_halpas_heart', cnt: 5 }, { id: 'mat_halpas_badge', cnt: 15 },
                    { id: 'mat_halpas_scale', cnt: 40 }, { id: 'gold', cnt: 120000000 }
                ]
            }
        ];
        mimiMorphs.forEach(rec => {
            if (!CRAFT_RECIPES['npc_mimi'].some(r => r && r.result === rec.result)) {
                CRAFT_RECIPES['npc_mimi'].push(rec);
            }
        });
    }
    if (typeof HEKTOR_RECIPES !== 'undefined' && Array.isArray(HEKTOR_RECIPES)) {
        if (!HEKTOR_RECIPES.some(r => r && r.id === 'item_morph_balrog')) {
            HEKTOR_RECIPES.push({
                tab: 'exchange',
                id: 'item_morph_balrog',
                cnt: 1,
                tag: '傳說變身信物',
                gold: 80000000,
                req: [
                    { id: 'mat_balrog_inferno_mark', cnt: 12 },
                    { id: 'mat_balrog_fort_shard', cnt: 100 },
                    { id: 'mat_flame_heart', cnt: 10 }
                ],
                desc: '永久解鎖【傳說】煉獄真身・炎魔變身（Lv88・全武器・近/魔傷+12、SP+5、火抗+30%、受擊反彈火焰），並計入特殊變身收藏被動！'
            });
        }
    }

    // (f) 覆寫全域變身查詢／權限／選單函式（向下相容原呼叫點）
    window.hasPolyRing = function () {
        return lrMorphAccessLevel(typeof player !== 'undefined' ? player : null) >= 1;
    };

    const _origFindPolyForm = typeof findPolyForm === 'function' ? findPolyForm : null;
    window.findPolyForm = function (name) {
        if (name === '【傳說】屠龍者') name = '【唯一】屠龍者';
        let sp = LR_SPECIAL_POLY_FORMS.find(f => f.n === name);
        if (sp) return { form: sp, color: sp.c || 'text-amber-300' };
        return _origFindPolyForm ? _origFindPolyForm(name) : null;
    };

    window.polyFormMatchesEquippedWeapon = function (form, p) {
        return lrMorphWeaponCompatible(form, p || (typeof player !== 'undefined' ? player : null));
    };

    window.polyFormDesc = function (f) {
        if (!f) return '';
        let parts = lrPolyFormSpeedLines(f, typeof player !== 'undefined' ? player : null);
        let wm = lrMorphWeaponRoleMeta(lrMorphWeaponRole(f), f);
        if (f.lrMorph) parts.push(`${wm.icon}${wm.label}`);
        if (f.shanna) parts.push('保留原職業外觀');
        parts = parts.concat(lrPolyFormBonusLines(f));
        return parts.join('・');
    };

    window.openPolySelect = function (uid) {
        lrOpenVisualPolySelect(uid);
    };

    window.closePolyModal = function () {
        _lrStopPreviewAnim();
        let m = document.getElementById('poly-modal');
        if (m) m.classList.add('hidden');
    };
    if (typeof document !== 'undefined' && !window._lrPolyEscBound) {
        window._lrPolyEscBound = true;
        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape') return;
            let m = document.getElementById('poly-modal');
            if (m && !m.classList.contains('hidden')) {
                window.closePolyModal();
            }
        });
    }

    window.setLastPolyChoice = function (name) {
        let found = findPolyForm(name);
        if (!found) return;
        let chk = lrCheckMorphUnlock(found.form, player);
        if (!chk.ok) {
            if (typeof logSys === 'function') logSys(`<span class="text-red-300">${chk.reason || '目前無法設為預設變身。'}</span>`);
            return;
        }
        player.lastPolyChoice = found.form.n;
        if (typeof logSys === 'function') {
            logSys(`📌 已將 <span class="${found.color || 'text-amber-200'} font-bold">${found.form.n}</span> 設為自動變身預設。`);
        }
        if (typeof saveGame === 'function') { try { saveGame(); } catch (e) {} }
        _lrRenderPolyModalBody();
    };

    window.confirmPolySelect = function (uid, name) {
        let item = player && Array.isArray(player.inv) ? player.inv.find(i => i && i.uid === uid) : null;
        if (!item) { closePolyModal(); return; }
        let found = findPolyForm(name);
        if (!found) { closePolyModal(); return; }
        let scrollDef = DB.items[item.id] || {};
        let chk = lrCheckMorphUnlock(found.form, player, scrollDef);
        if (!chk.ok) {
            if (typeof logSys === 'function') logSys(`<span class="text-red-300">${chk.reason || '目前無法使用此變身。'}</span>`);
            return;
        }
        let st = makePolyState(found.form, found.color);
        if (scrollDef.polyMythic) st._mythicScroll = true;
        else if (scrollDef.polyHero) st._heroScroll = true;
        player.poly = st;
        player.lastPolyChoice = found.form.n;
        player.buffs.poly = scrollDef.dur || 1800;
        if (typeof playSelfFx === 'function') playSelfFx('變形術');
        if (typeof logSys === 'function') {
            let _tag = st._mythicScroll
                ? ' <span class="text-amber-200">(神話・30分)</span>'
                : (st._heroScroll ? ' <span class="text-purple-300">(英雄・30分)</span>' : ' <span class="text-slate-300">(30分)</span>');
            logSys(`使用${scrollDef.n || '變形卷軸'}，變身為 <span class="${st.c} font-bold">${st.n}</span>${_tag}（已記為自動變身預設）。`);
        }
        if (typeof consume === 'function') consume(item);
        if (typeof calcStats === 'function') calcStats();
        closePolyModal();
        let itemModal = document.getElementById('item-modal');
        if (itemModal && itemModal.classList.contains('hidden') === false && typeof closeModal === 'function') closeModal();
        if (typeof updateUI === 'function') updateUI();
    };

    // (g) 立即注入光環與縮放樣式（即使未開啟選單、讀檔直接戰鬥也能正確套用光環與 BOSS 比例縮放）
    _lrInjectMorphUiCss();

    // (h) 重建道具收集冊索引，確保 5 個新道具全部進入雜項圖鑑
    if (typeof rebuildMiscBookIndex === 'function') {
        rebuildMiscBookIndex();
    }
})();
