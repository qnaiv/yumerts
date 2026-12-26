// 数値の表。作り直さずにここだけ変えて調整する（企画書「民の持ち物」「戦いのルール」「民を動かす」の表から）
const TICK=30,DT=1/TICK;

// 民の持ち物（名前は theme.js）。hp 体力、atk 攻撃、rng 届く距離（マス）、spd 毎秒の歩み（マス）、cd 攻撃の間隔（秒）
// art は絵の番号（0素手 1槍 2盾 3弓 5巫）、order は隊列で前に立つ順
const KIND={
 bare:  {hp:30,atk:3,rng:1,  spd:1.6,cd:1,art:0,order:2,skills:[]},
 spear: {  hp:45,atk:8,rng:1.5,spd:1.6,cd:1,art:1,order:1,skills:['thrust']},
 shield:{  hp:70,atk:4,rng:1,  spd:1.3,cd:1,art:2,order:0,skills:['guard']},
 bow:   {  hp:35,atk:7,rng:6,  spd:1.6,cd:1,art:3,order:4,skills:[]},
 miko:  {  hp:25,atk:0,rng:4,  spd:1.6,cd:1,art:5,order:3,skills:['summon']},
 // 夢の生き物。民と同じ隊に入り、同じ操作で動く。前の敵をまとめてなぎ払う。横と後ろが弱い
 maw:   {hp:240,atk:10,rng:2,spd:1.0,cd:1.5,art:6,order:-1,skills:[],big:1,r:.6,sweep:.2,push:.6,weak:{side:2,back:3},life:0,cost:45,miko:3,pray:4},
};
const BEASTS=['maw'];

// 技
const SKILL={
 thrust:{cd:8,dash:2,speed:6,mul:2},   // 2マス走って2倍の一撃（8秒に1回）
 guard: {cut:.8},                     // 正面の被害を8割減らす。歩けなくなる
 stop:  {name:'止まる'},
 summon:{name:'召喚'},
};

// 立ち位置。向きの判定は「守る側の向き」と「攻める側がいる方角」の内積で決める
const SIDE={
 frontDot:.5,   // これより大きいと正面
 backDot:-.5,   // これより小さいと背中
 mul:{front:1,side:1.5,back:2},
 highStep:.75,  // この高さ以上高い所からなら高所
 highMul:1.25,
 highMul2:1.5,   // 2段以上（雲の尾根）の上からは1.5倍
 highBowRange:1,
 stagger:.5,    // 背中を取られた民がよろける秒数
 turn:6,        // 向きを変える速さ（ラジアン毎秒）
};

// 昼と夢。昼の最後の10秒が日暮れ（隊を並べる、時計は動く）。切り替わり（まぶた、約3秒）の間は両国の時計が止まる。札は選ぶまで時計が止まる（画面側で止める）。cardSec は計算だけで回すときに左端の札を自動で取る秒数
const DAY={sec:90,dusk:10};
// 炉の守り火：昼、炉は近くの敵を定期的に撃つ。武器のない民（素手・巫）には強く、兵と夢の生き物には弱い。両国同じ
const HEARTH_FIRE={r:5,cd:2,weak:10,arm:4,beast:4};
// 国の格：里→城。城に上げると民の上限が20人。上げる30秒は炉が民を産まない（企画書「国の格」）
const CASTLE={food:160,mat:60,sec:30,cap:20};
// 悪夢の浸食：4夜目のあとの朝（5日目の朝）から、朝ごとに両国の炉が最大体力の25%ずつ削れる。建て直した炉も削れた分だけ低い
// 7夜目を越えて8日目の朝になると両国の炉が同時に尽き、民が多く残った国の勝ち（同じなら引き分け）
const EROSION={from:5,step:.25,last:7};
const NIGHT={sec:60,cardSec:8,maxBeasts:2};
// 雫：武器のない民は夢に入ると家で眠り、夢の間に1人で雫4を生む（眠り手）。夢で敵を倒すと3
const DROPS={start:10,sleeper:4,kill:3,reroll:10};  // reroll: 社がある国は、夢の入りに雫10で札3枚を引き直せる
// 昼の国づくり（企画書「昼の国づくり」）。rate は1人で毎分の量、amt は1か所の量
const ECO={
 start:{food:60,mat:60,people:8},
 field:{rate:16},fish:{rate:24},tree:{rate:20,amt:30},rock:{rate:20,amt:150},
 born:{sec:10,food:30},  // 炉は10秒に1人、食30で民を産む
 cap:12,                 // 里の民の上限。城に上げると CASTLE.cap まで
 armedWork:.5,           // 武器を持った民も、隊に入っていなければ昼は働く（速さは半分）
 dayDmg:.25,             // 昼の攻撃は建物に4分の1
 weakKinds:['bare','spear','bow'],weakMul:.25, // 槍・弓・素手は建物に4分の1
 arm:4,                  // 持ち替えは4秒
 extinguish:3,           // 素手の民が3秒そばにいると火が消える
 auto:1,                 // 手の空いた働き手が仕事を探す間隔（秒）
};
// 建物（企画書「建物」）。w,h は大きさ（マス）、sec は1人で建てる秒数、walk は上を歩ける、wood は燃える
const BUILD={
 hearth:{mat:150,hp:500,w:3,h:3,sec:20,wood:0},
 house: {mat:30,hp:160,w:2,h:2,sec:10,wood:1,beds:4},
 field: {mat:15,hp:50,w:2,h:2,sec:5,wood:1,walk:1},
 armory:{mat:60,hp:150,w:3,h:2,sec:15,wood:1},
 shrine:{mat:80,drop:10,hp:180,w:2,h:2,sec:15,wood:1},
 fence: {mat:3,hp:60,w:1,h:1,sec:2,wood:1},
 wall:  {mat:6,hp:200,w:1,h:1,sec:3,wood:0},
 tower: {mat:60,hp:220,w:2,h:2,sec:15,wood:1},   // 見張り櫓：中に民が1人詰め（民の上限が1減る）、近づく敵を昼も夢も射る
 gate:  {mat:10,hp:250,w:1,h:1,sec:4,wood:1},    // 門：近く（4マス）に敵がいないときは開いて誰でも通れ、敵が近づくと閉じる
 moat:  {mat:4,hp:400,w:1,h:1,sec:4,wood:0,noArrow:1},  // 堀：通れない。矢では壊れず、近くで掘り返す（殴る）しかない
 dojo:  {mat:50,hp:160,w:3,h:2,sec:15,wood:1},   // 鍛錬場：民を鍛える。鍛えた後に持ち替えた兵は強い
};
const BUILD_MENU=['house','field','armory','shrine','fence','tower','gate','moat','dojo'];
// 見張り櫓の矢と、鍛錬場の鍛え
const TOWER={r:6,cd:2,atk:6};
const TRAIN={mat:[30,60],sec:20,atk:.2,hp:.15,max:2};
// 持ち替えの費用。armory は武器庫、shrine は社で持てる
const ARM={spear:{mat:10,at:'armory'},shield:{mat:15,at:'armory'},bow:{mat:10,at:'armory'},miko:{mat:10,at:'shrine'},bare:{mat:0,at:'any'}};
// 盾の「破る」、弓の「火矢」、生き物の噛み砕き（建物を崩す役目）
const SIEGE={break:{dmg:25,cd:4},fire:{cd:12,burn:20},maw:{perSec:15}};

// 夢の決まり（試作2は3つ。名前と説明は theme.js）
const RULES={
 mirror:{mul:2},
 moon:  {every:15,warn:3,r:1.3,dmg:30,count:2,first:6},
 invert:{},
};
const RULE_ORDER=['mirror','moon','invert'];
// 世界（企画書「試合の始め：世界を選ぶ」）。kinds は持てる兵種。地図は相手の世界になる
// ready が 0 の世界は絵がまだで選べない（試作4で4つとも選べる）
const WORLDS={
 wa:   {ready:1,card:'nemuri1',kinds:['bare','spear','shield','bow','miko'],perk:{miko:-1,killDrop:2}},
 kikai:{ready:1,card:'ishi1',kinds:['bare','spear','shield','bow','miko'],perk:{fenceHigh:1,wall:1}},
 hari: {ready:1,card:'hi1',kinds:['bare','spear','bow','miko'],perk:{fireCd:6,spreadFire:1,spearHp:55}},
 kumo: {ready:1,card:'kage1',kinds:['bare','spear','shield','miko'],perk:{speed:1.75/1.6,thrustCd:7,climb:1}},
};
const WORLD_IDS=Object.keys(WORLDS);

// 夢札（試作2は6枚。名前と効果の文は theme.js、効果の計算は sim.js）。毎晩3枚から1枚選び、試合の終わりまで全部持つ
const CARDS={
 nemuri1:{},
 hi1:{},
 kage1:{},
 kage2:{},
 karasu1:{},
 karasu2:{},
 ishi1:{},
 ishi2:{},
};
// 毎晩配る札（世界の最初の札は配らない）
const CARD_IDS=['kage1','kage2','karasu1','karasu2','ishi1','ishi2'];

// 隊。前から順に 一の隊・二の隊。人数は企画書の試作1（5人対5人）
const SQUADS={
 one:[['spear','spear','shield','shield','bow']],
 two:[['spear','spear','shield','shield','bow'],['spear','spear','spear','bow','bow']],
 miko:[['spear','spear','shield','shield','bow'],['spear','bow','miko','miko','miko']],
};

// 隊の数と人数の上限
const SQUAD_MAX={count:4,size:5};
// 接敵：移動中は触れるほど近い敵（touch マス）と戦い、命令のない民は届く敵と戦う
const ENGAGE={moving:'touch',idle:'reach',touch:1.6};

// CPU。apm は1分に出せる命令の数（企画書「CPU」の表）
// CPU。決まりはプレイヤーとまったく同じ（同じ命令の列、同じ資源・生産・時計。CPU だけの上乗せや特別な行動はない）
// 強さは「手数」と「賢さ」だけで分ける。apm は1分に出せる命令の数、react は夢の入りに動き出すまでの秒数（反応の遅さ）
// 賢さ：army は日ごとに武器を持たせる人数の考え方、raid は家を狙い始める夜、summon は社を建てて召喚を始める日（0は使わない）、smart は判断の段（0〜2）
// かんたん：昼に攻めず、家と武器庫を建て、日暮れに数人へ武器を持たせて夢で一番近い敵を狙う
const CPU={
 idle:{apm:0,react:0,army:0,raid:99,summon:0,arm:0,smart:0},
 easy:{apm:12,react:8,army:0,raid:3,summon:0,arm:1,smart:0},
 normal:{race:1,apm:25,react:3,army:1,raid:3,summon:3,arm:1,smart:1},
 hard:{race:2,apm:45,react:1.5,army:1,raid:3,summon:2,arm:1,smart:2},
};
// CPUの手の表。1行が1つの手。on は [かんたん, ふつう, むずかしい] で、1ならその強さで使う
// 手を足すときは、ここに1行足して ai.js で this.on('名前') を見る。どの手も、プレイヤーと同じ命令しか出さない
const TACTICS={
 // 大きな判断（戦略）
 build:     {g:'macro',name:'家・武器庫・畑を建てる',on:[1,1,1]},
 rehome:    {g:'macro',name:'家を失った民のために先に家を建てる',on:[1,1,1]},
 castle:    {g:'macro',name:'城に上げる',on:[1,1,1]},
 castleRush:{g:'macro',name:'城を急ぐ（たまるまで畑・社・余分な持ち替えを控える）',on:[0,1,1]},
 armDusk:   {g:'macro',name:'日暮れに武器を持たせる',on:[1,1,1]},
 armCount:  {g:'macro',name:'武器を持たせる人数を相手に合わせる',on:[0,1,1]},
 summon:    {g:'macro',name:'社を建てて召喚する',on:[0,1,1]},
 workers:   {g:'macro',name:'働き手を食と材に振り直す',on:[0,1,1]},
 card:      {g:'macro',name:'自分の兵に合う札を選ぶ',on:[0,1,1]},
 reroll:    {g:'macro',name:'札を引き直す',on:[0,1,1]},
 style:     {g:'macro',name:'試合ごとに作戦を選ぶ（速攻・内政・嫌がらせ・守り。世界の持ち味で寄せ、種で揺らす）',on:[0,1,1]},
 adapt:     {g:'macro',name:'夢で負けたら作戦を変える（朝にふり返る）',on:[0,1,0]},
 hybrid:    {g:'macro',name:'作戦を随時見直す：分が悪くなれば合わせ技、はっきり悪ければ切り替え、効き始めたら戻す',on:[0,0,1]},
 preserve:  {g:'macro',name:'兵で大きく負けている夜は、建物を捨てて兵を自陣の端へ逃がし、次の夜に残す（夜ごとに見極め、いつもではない）',on:[0,0,1]},
 lane:      {g:'macro',name:'攻める道を選ぶ',on:[0,1,1]},
 ruleAdapt: {g:'macro',name:'夢の決まりに合わせて道や作戦を変える',on:[0,1,1]},
 counterMix:{g:'macro',name:'相手の兵種に合わせて兵種を変える',on:[0,0,1]},
 race:      {g:'macro',name:'夢で敵の灯りの家を狙う',on:[0,1,1]},
 counter:   {g:'macro',name:'敵の兵が出払っていれば逆襲する',on:[0,0,1]},
 downHome:  {g:'macro',name:'夢で倒した敵の家を狙う',on:[0,0,1]},
 advance:   {g:'macro',name:'兵で勝っていれば、その差に合わせて昼のうちに前へ出る',on:[0,0,1]},
 raidWork:  {g:'macro',name:'昼に孤立した敵の働き手を狩る（敵の兵が寄れば引く）',on:[0,0,1]},
 readOpp:   {g:'macro',name:'敵の兵がこちら側に来ていれば守りを残す',on:[0,0,1]},
 // 細かい判断（戦術）
 fight:     {g:'micro',name:'襲われたら応戦する',on:[1,1,1]},
 hearthDef: {g:'micro',name:'寄ってくる敵を炉の守り火の中で迎え撃つ',on:[1,1,1]},
 focus:     {g:'micro',name:'一番近い敵へ全員で当たる',on:[0,1,1]},
 gather:    {g:'micro',name:'数で負けていれば炉に集まってから当たる',on:[0,1,1]},
 repair:    {g:'micro',name:'傷んだ建物を直す',on:[0,1,1]},
 ready:     {g:'micro',name:'日暮れに隊を並べる',on:[0,1,1]},
 rally:     {g:'micro',name:'夢の入りに民を炉の前に集める',on:[0,1,1]},
 thrust:    {g:'micro',name:'槍の突きを使う',on:[0,1,1]},
 hurtBack:  {g:'micro',name:'傷ついた兵を下げる',on:[0,1,1]},
 localOdds: {g:'micro',name:'その場で数負けなら味方と合流する',on:[0,1,1]},
 beastFront:{g:'micro',name:'召喚した生き物を先頭にして攻める',on:[0,1,1]},
 guard:     {g:'micro',name:'弓に狙われたら盾を構える',on:[0,1,1]},
 bowBack:   {g:'micro',name:'弓を隊の後ろに置く',on:[0,1,1]},
 litDefend: {g:'micro',name:'自分の灯りの家を守りに戻る',on:[0,0,1]},
 blocker:   {g:'micro',name:'道をふさぐ敵を先に倒す',on:[0,0,1]},
 weakSwitch:{g:'micro',name:'近くの弱った敵へ乗り換える',on:[0,0,1]},
 stickFocus:{g:'micro',name:'決めた狙いは倒すか離れるまで続ける',on:[0,0,1]},
 flank:     {g:'micro',name:'敵の横や背中に回り込む',on:[0,0,1]},
 tower:     {g:'macro',name:'見張り櫓を敵の側に建てる（守り・内政・負けが込んだとき）',on:[0,1,1]},
 dojo:      {g:'macro',name:'鍛錬場で民を鍛えてから持ち替える',on:[0,0,1]},
 choke:     {g:'macro',name:'自陣の道を門と堀でしぼる（守りの作戦か負けが込んだとき）',on:[0,0,1]},
 towerAvoid:{g:'macro',name:'敵の櫓が守る道と家を避けて攻める',on:[0,1,1]},
 towerFirst:{g:'micro',name:'はっきり強いときは、家を守る櫓から壊す',on:[0,0,1]},
 towerFight:{g:'micro',name:'分が悪いときは自分の櫓の下に下がって戦う',on:[0,1,1]},
 ambush:    {g:'micro',name:'家をおとりに伏せ、家に取りついた敵の背中を突く',on:[0,0,1]},
 awakeUse:  {g:'macro',name:'敵の兵がずっと強い夜は、民を起こしておいて頭数にする',on:[0,0,1]},
};

// 指の動き（企画書「手触りの決まり」）
const TOUCH={enemyWide:1.8,
 drag:15,      // 15ドット以上動かしたら「なぞり」
 hold:.4,      // 0.4秒以上止めたら「長押し」
 tapTiles:1,   // 民1人のタップは体のまわり1マスまで
 flags:5,      // 道は旗5つまで
};

// 拡大の範囲（ピンチで無段階）
const ZOOM={min:.6,max:3};

// 当たりと歩き
const BODY={r:.3,space:.85,arrive:.12,arrowSpeed:12};
