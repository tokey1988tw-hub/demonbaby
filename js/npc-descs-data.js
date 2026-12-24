// 🏘️ 城鎮 NPC 文案最佳化表（Phase 1+2+3：補齊缺漏、修正 12 存檔共用、精簡長文與潤飾罐頭文案；遊戲與 Wiki 共用）
const NPC_POLISHED_DESCS = {
  "town_silver_knight::npc_wh_silver": "高特守著騎士村厚重的鐵庫房，你寄存的物品與金幣，所有存檔角色共用。",
  "town_silver_knight::npc_finn": "芬的鐵砧從清晨響到日落，帶上材料，讓這位勤快匠人替你製作物品。",
  "town_silver_knight::npc_joel": "老匠人喬爾話不多、手藝穩，備妥素材交給他，便能為你製作所需物品。",
  "town_kent_castle::npc_wh_kent": "巴歐在城牆下清點庫房鑰匙，替你保管物品與金幣，所有存檔角色共用。",
  "town_kent_castle::npc_pandora": "潘朵拉在肯特城暗巷壓低聲音兜售奇貨，每 10 分鐘隨機上架一件供你購買。",
  "town_kent_castle::npc_esti": "戰旗之下，依詩蒂傳述肯特城的血誓，協助你尋找並肩作戰的血盟夥伴。",
  "town_kent_castle::npc_tros": "特羅斯按劍立於肯特城門旁，為你引薦敢在攻城戰中同生共死的血盟夥伴。",
  "town_windwood_castle::npc_wh_windwood": "寶金伴著呼嘯城風清點貨架，你存放的物品與金幣，所有存檔角色共用。",
  "town_windwood_castle::npc_esti": "風聲掠過城垛，依詩蒂輕述古老盟約，替你尋覓志同道合的血盟夥伴。",
  "town_windwood_castle::npc_tros": "特羅斯在風木城頭迎風佩劍，幫你召集能託付後背的血盟夥伴。",
  "town_heine_castle::npc_wh_heine": "哈金看守水都城堡的深層庫房，代管你的物品與金幣，所有存檔角色共用。",
  "town_heine_castle::npc_esti": "水光映著城堡長廊，依詩蒂見證你的血誓，為你尋找可靠的血盟夥伴。",
  "town_heine_castle::npc_tros": "特羅斯鎮守海音城石橋，替你物色願一同捍衛城堡的血盟夥伴。",
  "town_talking::npc_wh_talking": "朵琳為初踏旅途的冒險者細心看管行囊，物品與金幣由所有存檔角色共用。",
  "town_talking::npc_pandora": "海風捎來潘朵拉的神秘貨色，黑市每 10 分鐘隨機上架一件，可直接購買。",
  "town_talking::npc_ryan": "萊恩在島上爐火旁默默打磨，收下你的材料，便能為你製作物品。",
  "town_elf::npc_wh_elf": "艾爾在林蔭深處靜靜看顧每一枚硬幣，你的物品與金幣，所有存檔角色共用。",
  "town_gludin::npc_arena": "退役鬥士巴魯特為你安排決鬥，交換對戰名片即可開戰。只記勝負，不給經驗金幣，落敗也完全無損失。",
  "town_gludin::npc_wh_gludin": "凱倫在鹹濕海風中清點港邊貨箱，替你寄存物品與金幣，所有存檔角色共用。",
  "town_gludin::npc_austin": "奧斯丁在碼頭照看寵物，限 32 隻、同模式角色共通。30 級以上一般型態可用進化果實升高等，或用勝利果實化黃金龍。",
  "town_giran::npc_mythic_scroll": "奇岩的符文大賢者梅爾維斯，可將你的 1,000 張祝福強化卷軸（可混搭武防）換成 1 張神話強化卷軸。",
  "town_giran::npc_wh_giran": "商街人聲鼎沸，蘇瑞耳的庫房依舊穩妥。存放物品與金幣，所有存檔角色共用。",
  "town_giran::npc_antqueen_raid": "探勘隊長引你挑戰 Lv.75+ 巨蟻女皇巢穴（4 層・每日 1 次），並以副本珍材與飛龍王的逆鱗鍛造神話裝備。",
  "town_giran::npc_relic_artisan": "歐林在燈下細辨古老遺物的紋路，為你提供遺物鑲嵌與洗練服務。",
  "town_heine::npc_wh_heine": "運河水聲伴著哈金翻閱帳冊，你寄放的物品與金幣，所有存檔角色共用。",
  "town_heine::npc_esti": "依詩蒂在水都噴泉畔低語盟誓，替你牽起與血盟夥伴的緣分。",
  "town_oren::npc_piwood": "畢伍德裹著厚衣在雪地村落開張，供你補齊禦寒遠行前的日常消耗品。",
  "town_oren::npc_wh_oren": "希林拂去庫門上的積雪，為你保管物品與金幣，所有存檔角色共用。",
  "town_oren::npc_tros": "特羅斯握劍立於風雪之中，為你尋找能互相取暖、以血為盟的夥伴。",
  "town_aden::npc_lawen": "拉溫的攤位坐落於王都大道，出發征戰前，來這裡備齊日常消耗品吧。",
  "town_aden::npc_wh_aden": "恬金掌管王都戒備森嚴的庫房，存放你的物品與金幣，所有存檔角色共用。",
  "town_aden::npc_mythic_scroll": "梅爾維斯在王都展開神話符文，以 1,000 張祝福強化卷軸（武防可混）為你凝鍊 1 張神話強化卷軸。",
  "town_aden::npc_baowu": "和善的包武代管寵物，限 32 隻、同模式角色共通。30 級以上一般型態可用進化果實升高等，或用勝利果實化黃金龍。",
  "town_aden::npc_arkata": "聖光尋回亡者所失。紅名遺裝（存 5 件）花 1000 龍之鑽石贖一件；經典模式經驗（存 10 筆）付死亡時等級²×1000 金幣買回半數。",
  "town_elder_council::npc_dantes_lord": "冥皇端坐骸骨王座為你引路：死亡騎士之書入兩處聖地，吉爾塔斯的封印入崩壞議廳（各耗 1）；Lv.90 破前傳雙王啟終章。",
  "town_elder_council::npc_luda": "秘寶匠師盧達以沉默章節與王座憑證、吉爾塔斯的思念，為你鍛造拉斯塔巴德聖物 0～5 階及神話變身戒指。",
  "town_pride::npc_pride_shop": "高塔陰影籠罩著入口的小攤。登塔之前，先在這裡替你的行囊補齊日常消耗品吧。",
  "town_pride::npc_roan": "異界鑄匠羅安守望支配裂痕。替你提煉覺醒的殘渣，保底鍛造【死神支配套裝】飾品與臂甲、支配者之塔傳送符及七階娃娃。",
  "town_pride::npc_ubuni": "聖物工匠烏布尼鎮守地下裂縫。為你製作移動卷軸與覺醒藥水、進階十字架聖物，並鍛造覺醒神盾【埃癸斯之盾】。",
  "town_ivory_tower::npc_paro": "法師們埋首典籍，帕羅則忙著清點貨架。研究或遠行缺了日常消耗品，儘管向他購買。",
  "town_witon::npc_keluya": "客盧亞傳承上古鍛藝。你可打造古代神武與四龍武器，以+10傳說武及席琳結晶鍛神話武器，或分解武器換素材。",
  "town_witon::npc_zeus_golem": "爐心燃著遠古之火的熔岩高崙，專為戰士鍛造魔物的斧頭；也能融合+7以上抗魔法鏈甲，打造滅魔裝備。",
  "town_witon::npc_wh_witon": "艾斯倫在威頓村庫房細心看管旅人行囊。你可在此存取物品與金幣，所有存檔角色共用。",
  "town_witon::npc_doruga_bell": "多魯嘉守望者看守巨龍通道。你可挑戰四大龍與闇龍、光龍，各龍每日通關1次（UTC+8凌晨重置），禁傳送、限4助戰。",
  "town_witon::npc_mimi": "龍鱗工匠米米替你解封四龍魔眼，融合誕生、形象與生命之魔眼，並重鑄古代龍鱗盔甲及四大龍傳奇甲。",
  "town_witon::npc_gaken": "劍士加肯誓討雙龍。助你保底凝鍊龍心龍魂，打造闇龍神話甲與圖騰、光龍臂章，並以六階四龍娃娃進階七階。",
  "town_silent::npc_wh_silent": "雷亞斯在幽暗洞穴中默默守著庫藏。你寄放的物品與金幣安全無虞，所有存檔角色共用。",
  "town_hyperia::npc_wh_hyperia": "希培利亞村的保管員為遠道而來的你看顧家當。物品與金幣存入後，所有存檔角色共用。",
  "town_behemoth::npc_wh_behemoth": "巨獸之地危機四伏，出戰前先把貴重物品和金幣交給保管員吧。倉庫由所有存檔角色共用。",
  "town_pirate_village::npc_wh_pirate": "庫得替往來海賊看守貨艙，也收你的寶貝。物品與金幣可在此寄放，所有存檔角色共用。",
  "town_giran_castle::npc_reforge_master": "奇岩重鑄所爐火不熄，朵林仔細端詳每件兵甲。帶上你的裝備與材料，讓它在鎚下重獲新生。",
  "town_giran_castle::npc_randisi": "商旅雲集的奇岩城裡，藍迪西的貨架總是琳瑯滿目。出城冒險前，來補齊你的日常消耗品。",
  "town_giran_castle::npc_baojin": "寶金替繁華奇岩的冒險者掌管庫房。你可在此存取物品與金幣，所有存檔角色共用。",
  "town_giran_castle::npc_giran_guard_captain": "奇岩守衛隊長肩負商都城防，時刻緊盯城門動靜。城堡護衛的相關事務，由你在此安排。",
  "town_giran_castle::npc_hert": "赫特循著商隊帶回的風聲鎖定魔物蹤跡。向他接下追蹤委託，替奇岩周邊除去威脅。",
  "town_giran_castle::npc_esti": "依詩蒂在奇岩城記錄各方血盟的興衰。想建立或打理你的血盟事務，就來找她。",
  "town_orc_castle::npc_blood_priestess": "戰鼓聲中，卡蓮守著猩紅的血祭祭壇。備妥祭品與素材，讓古老儀式為你淬鍊力量之物。",
  "town_orc_castle::npc_wh_orc_castle": "巴血在妖魔堡粗獷的石庫前寸步不離。你的物品與金幣可安心寄存，所有存檔角色共用。",
  "town_orc_castle::npc_orc_guard_captain": "妖魔堡守衛隊長號令蠻堡崗哨，不容敵人越雷池一步。你可在此處理城堡護衛事務。",
  "town_orc_castle::npc_esti": "依詩蒂來到戰旗飄揚的妖魔堡，協助盟主整頓隊伍。你的血盟大小事務，都可在此管理。",
  "town_orc_castle::npc_hert": "赫特在妖魔堡外辨認足跡與血痕，追查兇猛魔物的下落。接下委託，循線展開你的狩獵。",
  "town_dwarf_castle::npc_quality_master": "鎚聲在侏儒鍛造壇迴盪，布倫對做工毫不馬虎。帶裝備與材料來，請他為你精心鍛鍊品質。",
  "town_dwarf_castle::npc_wh_dwarf_castle": "侏儒城的機關庫門厚重可靠，由巴血負責看管。你存放的物品與金幣，所有存檔角色共用。",
  "town_dwarf_castle::npc_dwarf_guard_captain": "侏儒城守衛隊長熟知每道石牆與隘口，嚴守匠人家園。城堡護衛事宜，可由你在此調度。",
  "town_dwarf_castle::npc_esti": "依詩蒂在爐火通明的侏儒城整理盟約名冊。招募夥伴之前，先來這裡打理你的血盟事務。",
  "town_dwarf_castle::npc_hert": "礦道深處傳來異響，赫特已記下可疑蹤跡。向他領取追蹤委託，替侏儒城掃除魔物之患。",
  "town_aden_castle::npc_relic_master": "賽菈在王城祭壇解讀遺物的沉眠之力。備好突破所需素材，讓你的遺物跨越原有極限。",
  "town_aden_castle::npc_wh_aden_castle": "巴血在亞丁王城的庫房清點珍藏，絲毫不敢怠慢。你的物品與金幣，所有存檔角色共用。",
  "town_aden_castle::npc_aden_guard_captain": "亞丁城守衛隊長鎮守王座門戶，以森嚴軍紀捍衛王城。你可在此部署與處理護衛事務。",
  "town_aden_castle::npc_esti": "王城旗幟之下，依詩蒂掌理血盟名冊與文書。想經營你的勢力、管理盟務，請由此著手。",
  "town_aden_castle::npc_hert": "赫特彙整王國各地的魔物目擊情報，等待可靠獵手。接下追蹤委託，為亞丁剷除隱患。",
  "town_aden_castle::npc_aden_ken_raid": "反王陰影再度逼近王座，近衛長德波羅修正召集勇士。向他領命，投身迎擊反王的逆襲。"
};
(function () {
  if (typeof DB === "undefined" || !DB || !DB.towns) return;
  var byId = {};
  Object.keys(NPC_POLISHED_DESCS).forEach(function (k) {
    var idx = k.indexOf("::");
    if (idx !== -1) {
      var id = k.slice(idx + 2);
      if (!byId[id]) byId[id] = NPC_POLISHED_DESCS[k];
    }
  });
  Object.keys(DB.towns).forEach(function (tKey) {
    var t = DB.towns[tKey];
    if (!t || !Array.isArray(t.npcs)) return;
    t.npcs.forEach(function (npc) {
      if (!npc || !npc.id) return;
      var k = tKey + "::" + npc.id;
      if (NPC_POLISHED_DESCS[k]) {
        npc.d = NPC_POLISHED_DESCS[k];
      } else if ((!npc.d || !String(npc.d).trim()) && byId[npc.id]) {
        npc.d = byId[npc.id];
      } else if (typeof npc.d === "string" && npc.d.indexOf("四個存檔") !== -1) {
        npc.d = npc.d.replace(/四個存檔/g, "所有存檔");
      }
    });
  });
})();
