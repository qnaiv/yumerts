// 見た目の言葉（ガワ）。題名・画面の言葉・持ち物や決まりや札の名前はここだけに書く
// 世界観を差し替えるときは、このファイルと art.js（絵）と view.js の色を入れ替える。計算（data.js 以下）は触らない
const THEME={
 title:'ネムリノクニ',sub:'試作4　昼に国を育て、夢で攻める',pickNote:'札を1枚選ぶ。選ぶまで両国の時計は止まっています',
 night:'夢',day:'昼',dusk:'日暮れ',nightNo:n=>KAN[n]+'夜目',dayNo:n=>KAN[n]+'日目',dawn:n=>KAN[n]+'夜目が明けた',
 res:{food:'食',mat:'材',drop:'雫'},
 builds:{hearth:'炉',house:'家',field:'畑',armory:'武器庫',shrine:'社',fence:'柵',wall:'石垣',tower:'見張り櫓',gate:'門',moat:'堀',dojo:'鍛錬場'},
 bdesc:{tower:'近づく敵を昼も夢も矢で射る（6マス・2秒ごと）。中に民が1人詰めるので、民の上限が1減る。',gate:'近くに敵がいなければ開いて誰でも通れる。敵が4マス以内に来ると閉じて道をふさぐ。',moat:'通れない溝。矢では壊れず、そばで掘り返す（殴る）しかない。敵の通り道を決められる。',dojo:'材を払って民を鍛える（2段まで）。鍛えた後に持ち替えた兵は、傷を与える力と体力が上がる。',hearth:'民が生まれる。昼は近くの敵に火の粉を飛ばす（素手に強く兵に弱い）。失って次の日暮れまでに建て直せないと滅ぶ',house:'民4人の寝床。夢の間は武器のない民がここで眠り、1人で雫4を生む（眠り手）。夢で壊されると雫が止まる（民は朝に起きる）',field:'1枚を1人が耕す（毎分 食20）',armory:'槍・盾・弓に持ち替える',shrine:'巫に持ち替える',fence:'道をふさぐ（1マス）',wall:'柵より硬い（機械の世界だけ）'},
 jobs:{tree:'木を伐る',quarry:'石を掘る',fish:'漁',field:'耕す',build:'建てる',fire:'火を消す',fix:'直す'},
 props:{tree:'木',quarry:'石場',fish:'漁の場'},
 worlds:{wa:{name:'和の世界',air:'木と土と瓦。夢は群青と紅',perk:'召喚の巫が1人少ない。夢で倒すと雫2倍',style:'生き物と一気に押す'},kikai:{name:'機械の世界',air:'地面まで鉄板。夢は紫と水色の光',perk:'柵のそばの弓が1段高い。石垣を建てられる',style:'道を塞いで守る'},hari:{name:'硝子の世界',air:'床も家も硝子と水晶',perk:'火矢が6秒に1回。火が隣に移る',style:'家を焼く'},kumo:{name:'雲の世界',air:'地面も家も木も雲',perk:'民の歩みが1割速い。突くが7秒に1回',style:'手薄な道へ回る'}},
 worker:'働き手',beasts:{wa:'門喰い',kikai:'大顎',hari:'水晶の顎',kumo:'雲の大牛'},drops:'雫',squad:k=>KAN[k+1]+'の隊',ally:'味方',enemy:'敵',people:'民',
 kinds:{bare:'民',spear:'槍',shield:'盾',bow:'弓',miko:'巫',maw:'門喰い'},short:{maw:'喰'},
 skills:{thrust:'突く',guard:'構える',stop:'止まる',summon:'召喚'},
 rules:{
  mirror:{name:'鏡の川',short:'鏡',desc:'川の上を歩ける。水の上の民は映った自分と2人で戦う（被害2倍）'},
  moon:{name:'月が落ちる',short:'月',desc:'15秒ごとに月の欠片が落ち、影の下を潰す'},
  invert:{name:'高さ逆さま',short:'逆',desc:'崖道の崖が穴に変わる。穴の底は、上から狙われる'},
 },
 // 札。rows は「いつ・なにが・どれだけ」。pic は札の絵の組み方（draw.js の cardPic）
 cards:{
  kage1:{sys:'影',name:'遅れて突く影',col:'#54408c',pic:'echo',rows:[['いつ','槍で当てたとき'],['なにが','1秒あとに影が','同じ所をもう一度突く'],['どれだけ','槍の一撃（8）を','もう1回']]},
  kage2:{sys:'影',name:'影走り',col:'#54408c',pic:'dash',rows:[['いつ','槍の「突く」'],['なにが','待ちが短く、','遠くまで走る'],['どれだけ','8秒→4秒に1回','2マス→3マス']]},
  karasu1:{sys:'鴉',name:'弔いの鴉',col:'#343b48',pic:'crow',rows:[['いつ','味方が倒れたとき'],['なにが','鴉が飛んで、近くの','敵の弓1人をふさぐ'],['どれだけ','10秒 撃てない']]},
  karasu2:{sys:'鴉',name:'死に際の一突き',col:'#343b48',pic:'burst',rows:[['いつ','味方が倒れたとき'],['なにが','そばの敵みんなに','最後の一撃'],['どれだけ','8の被害と','0.5秒よろける']]},
  ishi1:{sys:'石',name:'石の盾',col:'#6d6b6d',pic:'stone',rows:[['いつ','盾が構えている間'],['なにが','石になって押されず、','横からも強くなる'],['どれだけ','正面 8割減→95%減','横 半分']]},
  nemuri1:{sys:'眠り',name:'眠りの蓄え',col:'#2b3a68',pic:'sleep',rows:[['いつ','夢の入り'],['なにが','昼に寝込んでいた','民1人につき雫が増える'],['どれだけ','1人につき雫3']]},
  hi1:{sys:'火',name:'燃える勢い',col:'#9c3a2b',pic:'burst',rows:[['いつ','燃える建物のそば'],['なにが','味方の攻撃が強くなる'],['どれだけ','1.3倍']]},
  ishi2:{sys:'石',name:'石の足',col:'#6d6b6d',pic:'slow',rows:[['いつ','盾が構えている間'],['なにが','そば（2マス弱）の','敵の足が重くなる'],['どれだけ','歩く速さが半分']]},
 },
 routes:{left:'崖道',center:'橋',right:'林',water:'川の上'},
 say:['はっ','おう','承知','参る','応'],
 hint:{none:'民を押すか、長押しして囲む。左の列で種類ごとに選ぶ',sel:'地面で動く・敵や建物で攻める。武器庫を押すと持ち替え。木や畑を押すと働く',day:'働き手は自分で採る。「建てる」で家や武器庫。日暮れまでに兵を並べる'},
 all:'全員',group:'隊にする',ungroup:'ほどく',noSquad:'隊なし',
};
var KAN=['〇','一','二','三','四','五','六','七','八','九','十'];
// 名前を数値の表へ写す（data.js の表は名前を持たない）
for(const k in THEME.kinds)if(KIND[k])KIND[k].name=THEME.kinds[k];
for(const k in THEME.short)if(KIND[k])KIND[k].short=THEME.short[k];
for(const k in THEME.skills)if(SKILL[k])SKILL[k].name=THEME.skills[k];
for(const k in THEME.rules)RULES[k]={...RULES[k],...THEME.rules[k]};
for(const k in THEME.cards)CARDS[k]={...CARDS[k],...THEME.cards[k]};
