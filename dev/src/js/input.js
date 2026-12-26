// 地図が見える範囲の下の端：横持ちは下の帯の上、縦持ちは画面の半分
const VB=G=>G.port?G.LH-G.topH:BAND;
// 指の動きを先に命令へ変える。タップ・ずらす（画面を動かす）・長押し（囲む）・2本指（ズーム）。なぞって道を描く操作は誤爆しやすいのでなくした。パソコンのマウスとキーでも同じ命令が出る
function setupInput(G,cvs){const P=new Map();
 const toL=e=>{const r=cvs.getBoundingClientRect();if(G.rot)return[(e.clientY-r.top)*G.LW/r.height,(r.right-e.clientX)*G.LH/r.width];return[(e.clientX-r.left)*G.LW/r.width,(e.clientY-r.top)*G.LH/r.height]};
 const tile=(x,y)=>screenToTile(G.S.M,G.cam,x,y);
 let pinch=null;
 const two=()=>{const a=[...P.values()].slice(0,2);return{mx:(a[0].x+a[1].x)/2,my:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}};
 cvs.addEventListener('pointerdown',e=>{e.preventDefault();try{cvs.setPointerCapture(e.pointerId)}catch(_){}unlockAudio();const[x,y]=toL(e);const p={x,y,x0:x,y0:y,px:x,py:y,t0:G.t,mode:null,b:null,pts:[],btn:e.button};
  if(e.pointerType=='mouse'&&(e.button==1||e.button==2))p.mode='pan';
  if(P.size>=1&&e.pointerType!='mouse'){for(const q of P.values())q.mode='multi';p.mode='multi';P.set(e.pointerId,p);G.ghost=null;G.drawPath=null;G.box=null;pinch={...two(),z:G.cam.z};return}
  const b=hitBtn(G,x,y);if(b){p.mode='ui';p.b=b;if(b.id=='card')p.cards=[b.k];if(b.id=='mini')jumpMini(G,x,y)}else if(G.mode!='play')p.mode='none';else if(!p.mode&&(y>G.LH-VB(G)))p.mode='none';
  P.set(e.pointerId,p)},{passive:false});
 cvs.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const[x,y]=toL(e);p.x=x;p.y=y;
  if(p.mode=='multi'&&P.size>=2&&pinch){const c=two();G.cam.x-=(c.mx-pinch.mx)/G.cam.z;G.cam.y-=(c.my-pinch.my)/G.cam.z;pinch.mx=c.mx;pinch.my=c.my;setZoom(G,pinch.z*c.d/(pinch.d||1),c.mx,c.my);clampCam(G)}
  else if(p.mode=='ui'){if(p.b&&p.b.id=='card'){const b=hitBtn(G,x,y);if(b&&b.id=='card'&&!p.cards.includes(b.k)){p.cards.push(b.k);selectCards(G,p.cards);sfx('sel')}}if(p.b&&p.b.id=='mini')jumpMini(G,x,y)}
  else if(p.mode==null){if(Math.hypot(x-p.x0,y-p.y0)>=TOUCH.drag){if(G.place){p.mode='placed';movePlace(G,x,y)}else p.mode='pan'}}
  else if(p.mode=='placed'){movePlace(G,x,y)}
  else if(p.mode=='path'){const w=tile(x,y),l=p.pts[p.pts.length-1];if(dist(l[0],l[1],w[0],w[1])>.4)p.pts.push(w)}
  else if(p.mode=='pan'){G.cam.x-=(x-p.px)/G.cam.z;G.cam.y-=(y-p.py)/G.cam.z;clampCam(G)}
  else if(p.mode=='box'&&G.box){G.box.x1=x;G.box.y1=y}
  p.px=x;p.py=y});
 const up=e=>{const p=P.get(e.pointerId);if(!p)return;P.delete(e.pointerId);const{x,y}=p;
  if(p.mode=='multi'){if(!P.size)pinch=null;return}
  if(p.mode==null&&G.mode=='play')tap(G,x,y);
  else if(p.mode=='placed'){}
  else if(p.mode=='path'){G.drawPath=null;finishPath(G,p.pts)}
  else if(p.mode=='box'){const b=G.box;G.box=null;if(b&&e.type!='pointercancel')boxSelect(G,b)}
  else if(p.mode=='ui'&&p.b&&e.type!='pointercancel'){const b=hitBtn(G,x,y);if(p.b.id=='card'){if(p.cards.length<2)tapCard(G,p.b.k)}else if(b&&b.id==p.b.id&&(b.k===undefined||b.k===p.b.k))press(G,b)}};
 cvs.addEventListener('pointerup',up);cvs.addEventListener('pointercancel',up);
 cvs.addEventListener('contextmenu',e=>e.preventDefault());
 cvs.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=toL(e);setZoom(G,G.cam.z*(e.deltaY<0?1.12:1/1.12),x,y);clampCam(G)},{passive:false});
 // 長押しは時間で決まるので毎フレーム見る
 // 長押ししたら範囲選択。指をずらした四角の中の味方を選ぶ
 G.inputTick=()=>{for(const p of P.values())if(p.mode==null&&G.mode=='play'&&!G.place&&G.t-p.t0>=TOUCH.hold){p.mode='box';G.box={x0:p.x0,y0:p.y0,x1:p.x,y1:p.y};buzz(8);sfx('tap')}};
 addEventListener('keydown',e=>{if(G.mode!='play'){if(e.key==' '&&G.mode=='pause')press(G,{id:'resume'});return}const k=e.key.toLowerCase(),s=24/G.cam.z;
  if(k=='arrowleft'||k=='a')G.cam.x-=s;if(k=='arrowright'||k=='d')G.cam.x+=s;if(k=='arrowup'||k=='w')G.cam.y-=s;if(k=='arrowdown'||k=='s')G.cam.y+=s;clampCam(G);
  if('1234'.includes(k)&&k)tapCard(G,+k-1);if(k=='t')press(G,{id:'thrust'});if(k=='g')press(G,{id:'guard'});if(k=='h')press(G,{id:'stop'});if(k==' '||k=='escape'){e.preventDefault();press(G,{id:'pause'})}});
}
function setZoom(G,z,ax,ay){const c=G.cam;z=clamp(z,ZOOM.min,ZOOM.max);if(c.z==z)return;const wx=ax/c.z+c.x,wy=ay/c.z+c.y;c.z=z;c.x=wx-ax/z;c.y=wy-ay/z}
function clampCam(G){const c=G.cam,vw=G.LW/c.z,vh=(G.LH-VB(G)-26)/c.z,cx=c.x+G.LW/c.z/2,cy=c.y+(26+(G.LH-VB(G)-26)/2)/c.z;const nx=vw>=VW.TW?VW.TW/2:clamp(cx,vw/2-30,VW.TW-vw/2+30),ny=vh>=VW.TH?VW.TH/2:clamp(cy,vh/2-30,VW.TH-vh/2+30);c.x+=nx-cx;c.y+=ny-cy}
function centerOn(G,u,v){const p=P2(G.S.M,u,v),c=G.cam;c.x=p[0]-G.LW/c.z/2;c.y=p[1]-(26+(G.LH-VB(G)-26)/2)/c.z;clampCam(G)}
function jumpMini(G,x,y){const N=G.S.M.N,mm=G.mm||{ox:6,oy:6,ms:1.5},ms=mm.ms,a=(x-mm.ox)/ms-(N+1),b=((y-mm.oy)/ms-1)*2;centerOn(G,(a+b)/2,(b-a)/2)}
// 民を押した所から探す（体のまわり1マス）。押した点に近い順。wide は敵を拾う枠を広げる倍率
function pick(G,x,y,wide,zz){const S=G.S,z=G.cam.z,out=[];for(const q of S.u){if(zz?!(q.sleep&&!q.gone):q.dead)continue;const p=P2(S.M,q.u,q.v),sx=(p[0]-G.cam.x)*z,sy=(p[1]-G.cam.y)*z;const w=(wide&&q.team!=G.me)?wide:1,bw=(q.beast?30:12*TOUCH.tapTiles)*w,bh=(q.beast?60:28)*w;if(Math.abs(x-sx)<=bw*z&&y>=sy-bh*z&&y<=sy+7*w*z){q._d=Math.hypot(x-sx,y-(sy-(q.beast?24:12)*z));out.push(q)}}return out.sort((a,b)=>a._d-b._d)}
// 押した所の建物（背の高い絵も拾うため、少し下も見る）と資源
function pickB(G,x,y){const S=G.S,M=S.M;for(const dy of[0,8,16]){const[u,v]=screenToTile(M,G.cam,x,y+dy*G.cam.z),a=Math.floor(u),b=Math.floor(v);if(!M.inside(a,b))continue;const id=M.occ[M.ix(a,b)];if(id){const B=S.get(id);if(B&&!B.dead)return B}
  const F=S.b.find(B=>!B.dead&&a>=B.bu&&a<B.bu+B.w&&b>=B.bv&&b<B.bv+B.h);if(F)return F}return null}
function pickRes(G,x,y){const S=G.S,M=S.M;for(const dy of[0,8]){const[u,v]=screenToTile(M,G.cam,x,y+dy*G.cam.z),a=Math.floor(u),b=Math.floor(v);const r=M.res.find(r=>!r.gone&&r.c==M.ix(a,b));if(r)return r;const f=M.fish.find(f=>dist(f.u,f.v,u,v)<1);if(f)return f}return null}
// 建てる場所の影を指の位置へ
function movePlace(G,x,y){const P=G.place,D=BUILD[P.k],[u,v]=screenToTile(G.S.M,G.cam,x,y);P.u=Math.round(u-D.w/2);P.v=Math.round(v-D.h/2);P.why=G.S.canPlace(G.me,P.k,P.u,P.v)}
// 民を選んでいる間は、ほかの味方に触れても選び直さない（敵を先に拾い、味方の上は地面として扱う）。
// 選んでいる民そのものに触れたら選択を外す。選び直すのは長押しで囲む・隊の札・種類の列から
function tap(G,x,y){const S=G.S;
 // 建てる場所：押した所へ影が動くだけ。決めるのは「建てる」ボタン
 if(G.place){movePlace(G,x,y);sfx('tap');return}
 if(G.bmenu){G.bmenu=0;return}
 if(G.armB){G.armB=0;return}
 G.infoU=0;
 if(G.sel.length){G.selB=0;const e=pick(G,x,y,TOUCH.enemyWide).filter(q=>q.team!=G.me);if(e.length){order(G,{t:'atk',ids:G.sel.slice(),target:e[0].id});G.sel=[];return}
  const m=pick(G,x,y).filter(q=>q.team==G.me);if(m.length&&G.sel.includes(m[0].id)){G.sel=[];sfx('tap');return}
  const B=pickB(G,x,y);
  if(B&&B.team!=G.me){order(G,{t:'atk',ids:G.sel.slice(),target:B.id});G.sel=[];return}
  if(B&&B.done&&(B.k=='armory'||B.k=='shrine')&&S.phase!='night'){G.armB=B.id;G.selB=0;sfx('tap');return}
  const bare=G.sel.some(i=>{const q=S.get(i);return q&&!q.beast&&q.sq<0});
  if(bare&&S.phase=='day'){const r=B&&(B.fire||!B.done||B.k=='field'||B.hp<B.mx)?B:pickRes(G,x,y);if(r){order(G,{t:'job',ids:G.sel.slice(),target:r.id});G.sel=[];return}}
  // 場所を指したら、命令を出して選択を外す
  const[u,v]=screenToTile(S.M,G.cam,x,y);if(S.M.inside(Math.floor(u),Math.floor(v))){order(G,{t:'move',ids:G.sel.slice(),u,v});G.sel=[]}return}
 // 何も選んでいないとき：味方は選ぶ。敵の民と建物は説明の札を出す
 const c=G.set.watch?[]:pick(G,x,y).filter(q=>q.team==G.me);if(!c.length){const e=pick(G,x,y,TOUCH.enemyWide).filter(q=>G.set.watch||q.team!=G.me);if(e.length){G.infoU=e[0].id;G.selB=0;sfx('tap');return}const z=pick(G,x,y,TOUCH.enemyWide,1);if(z.length){G.infoU=z[0].id;G.selB=0;sfx('tap');return}const B=pickB(G,x,y);G.selB=B?B.id:0;if(B)sfx('tap');return}let q;const lt=G.ui.lastTap;if(lt&&G.t-lt.t<1.5&&Math.hypot(lt.x-x,lt.y-y)<12&&c.length>1){const i=c.findIndex(o=>o.id==lt.id);q=c[(i+1)%c.length]}else q=c[0];G.ui.lastTap={x,y,t:G.t,id:q.id};
 G.sel=[q.id];G.selB=0;sfx('sel');buzz(6)}
function finishPath(G,pts){if(pts.length<2)return;let L=0;const cum=[0];for(let i=1;i<pts.length;i++){L+=dist(...pts[i-1],...pts[i]);cum.push(L)}const n=clamp(Math.round(L/3.5),1,TOUCH.flags),out=[];
 for(let k=1;k<=n;k++){const d=L*k/n;let i=1;while(i<cum.length-1&&cum[i]<d)i++;const a=pts[i-1],b=pts[i],t=(d-cum[i-1])/((cum[i]-cum[i-1])||1);out.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)])}
 // 道の最後の向きで並ぶ（短くなぞれば、その先でその向き）
 const a=pts[Math.max(0,pts.length-3)],b=pts[pts.length-1],f=[b[0]-a[0],b[1]-a[1]];order(G,{t:'move',ids:G.sel.slice(),path:out,face:Math.hypot(...f)>.2?f:null});G.sel=[]}
function boxSelect(G,b){const S=G.S,z=G.cam.z,x0=Math.min(b.x0,b.x1),x1=Math.max(b.x0,b.x1),y0=Math.min(b.y0,b.y1),y1=Math.max(b.y0,b.y1);
 if(x1-x0<8&&y1-y0<8){const c=pick(G,b.x0,b.y0).filter(q=>q.team==G.me);if(c.length){G.sel=[c[0].id];sfx('sel')}return}
 const L=S.u.filter(q=>q.team==G.me&&!q.dead&&(()=>{const p=P2(S.M,q.u,q.v),sx=(p[0]-G.cam.x)*z,sy=(p[1]-G.cam.y)*z-8*z;return sx>=x0&&sx<=x1&&sy>=y0&&sy<=y1})());G.sel=L.map(q=>q.id);sfx(L.length?'sel':'tap');buzz(6)}
// 種類ごとに、画面に映っている味方を全部選ぶ（'all' は全員）
function typeSelect(G,k){const S=G.S,z=G.cam.z,top=26,bot=G.LH-VB(G);const L=S.u.filter(q=>{if(q.team!=G.me||q.dead)return false;if(k!='all'&&q.kind!=k)return false;const p=P2(S.M,q.u,q.v),sx=(p[0]-G.cam.x)*z,sy=(p[1]-G.cam.y)*z;return sx>=0&&sx<=G.LW&&sy>=top&&sy<=bot+20});
 const ids=L.map(q=>q.id),same=ids.length&&ids.length==G.sel.length&&ids.every(i=>G.sel.includes(i));G.sel=same?[]:ids;sfx(same?'tap':'sel');buzz(6)}
function selectCards(G,ks){const S=G.S;G.sel=ks.flatMap(k=>(S.squads[G.me][k]||[]).filter(i=>S.get(i)&&!S.get(i).dead))}
// 隊の札：1回目でその隊を選び、2回目で画面をその隊へ寄せる
function tapCard(G,k){const S=G.S,ids=(S.squads[G.me][k]||[]).filter(i=>S.get(i)&&!S.get(i).dead);if(!ids.length)return;const same=ids.length==G.sel.length&&ids.every(i=>G.sel.includes(i));G.sel=ids;G.selB=0;G.infoU=0;
 if(same){const L=ids.map(i=>S.get(i));centerOn(G,L.reduce((a,q)=>a+q.u,0)/L.length,L.reduce((a,q)=>a+q.v,0)/L.length);sfx('tap')}else sfx('sel');buzz(6)}
// 命令。人の命令もCPUと同じ列に入る。抜き出した民は札に「−1」
function order(G,c){const S=G.S;c.team=G.me;S.push(c);const ids=c.ids||[];
 if(c.t=='group'||c.t=='ungroup'){ids.forEach(i=>G.det.delete(i))}else for(const sq of S.squads[G.me]){const al=sq.filter(i=>S.get(i)&&!S.get(i).dead),inn=al.filter(i=>ids.includes(i));if(!inn.length)continue;if(inn.length==al.length)al.forEach(i=>G.det.delete(i));else inn.forEach(i=>G.det.add(i))}
 if(c.t!='skill'||true){const q=S.get(ids[0]);const W=THEME.say;if(q&&c.t!='stop'&&c.t!='ungroup'&&!(c.t=='skill'&&c.k=='summon'))G.ui.fx.push({k:'say',id:q.id,s:W[(G.ui.n++)%W.length],t:G.t})}
 if(c.t=='move'){const L=ids.map(i=>S.get(i)).filter(q=>q&&!q.dead),end=c.path?c.path[c.path.length-1]:[c.u,c.v];let f=c.face;if(!f){const pr=c.path&&c.path.length>1?c.path[c.path.length-2]:[L.reduce((a,q)=>a+q.u,0)/L.length,L.reduce((a,q)=>a+q.v,0)/L.length];f=[end[0]-pr[0],end[1]-pr[1]];if(Math.hypot(...f)<.3)f=[L[0].fu,L[0].fv]}G.ui.fx.push({k:'foot',pts:S.slots(L,end[0],end[1],f[0],f[1]).map(x=>x[1]),t:G.t})}
 sfx(c.t=='skill'&&c.k=='thrust'?'thrust':c.t=='skill'&&c.k=='summon'?'pray':'ack');buzz(12);G.ui.orders++}
// 観戦：見るための操作だけを受けつける（命令は出せない）
const WATCH_OK=['pause','resume','retry','title','zoom','info','infoUoff','selBoff','zukan','zktab','zkw','zksel','zkn','zkoff','full','help','helpoff','mini','opt','start','cont','tut','watch','world','foe','go','day','cards','ovtab','ovm'];
function press(G,b){if(G.set.watch&&G.mode!='title'&&!WATCH_OK.includes(b.id))return;switch(b.id){
 case'thrust':if(G.mode=='play'&&G.sel.length)order(G,{t:'skill',k:'thrust',ids:G.sel.slice()});break;
 case'guard':if(G.mode=='play'&&G.sel.length)order(G,{t:'skill',k:'guard',ids:G.sel.slice()});break;
 case'stop':if(G.mode=='play'&&G.sel.length)order(G,{t:'stop',ids:G.sel.slice()});break;
 case'summon':{if(G.mode!='play'||!G.sel.length)break;const L=G.sel.map(i=>G.S.get(i)).filter(q=>q&&!q.dead),why=G.S.canSummon(G.me,L);if(why){G.ui.fx.push({k:'note',s:why,t:G.t});sfx('tap');break}order(G,{t:'skill',k:'summon',ids:G.sel.slice()});break}
 case'pickcard':if(G.mode=='play'){G.S.push({t:'card',team:G.me,id:b.card});sfx('ack');buzz(12)}break;
 case'info':G.info=!G.info;sfx('tap');break;
 case'type':if(G.mode=='play')typeSelect(G,b.k);break;
 case'group':if(G.mode=='play'&&G.sel.length){const n=G.sel.length;order(G,{t:'group',ids:G.sel.slice()});if(n>SQUAD_MAX.size)G.ui.fx.push({k:'note',s:'1隊は'+SQUAD_MAX.size+'人まで。先の'+SQUAD_MAX.size+'人を隊にした',t:G.t})}break;
 case'ungroup':if(G.mode=='play'&&G.sel.length)order(G,{t:'ungroup',ids:G.sel.slice()});break;
 case'day':G.S.startDay();G.mode='play';sfx('ack');break;
 case'workers':if(G.mode=='play'){const ids=G.S.workers(G.me).map(q=>q.id),same=ids.length&&ids.length==G.sel.length&&ids.every(i=>G.sel.includes(i));G.sel=same?[]:ids;sfx(same?'tap':'sel');buzz(6)}break;
 case'build':G.bmenu=1;G.armB=0;G.selB=0;G.infoU=0;G.sel=[];sfx('tap');break;
 case'bmenuoff':G.bmenu=0;sfx('tap');break;
 case'bk':G.place={k:b.k,u:null,v:null,why:''};G.bmenu=0;movePlace(G,G.LW/2,(26+G.LH-VB(G))/2);sfx('tap');break;
 case'placeok':{const P=G.place;if(!P||P.u==null)break;P.why=G.S.canPlace(G.me,P.k,P.u,P.v);if(P.why){G.ui.fx.push({k:'note',s:P.why,t:G.t});sfx('tap');break}order(G,{t:'build',k:P.k,u:P.u,v:P.v});G.ui.fx.push({k:'note',s:nm(P.k)+'を建てる（手の空いた働き手が向かう）',t:G.t,c:'#ffe08a'});if(P.k!='fence'&&P.k!='wall')G.place=null;else{P.why=G.S.canPlace(G.me,P.k,P.u,P.v)}break}
 case'placeno':G.place=null;sfx('tap');break;
 case'arm':if(G.armB&&G.sel.length){order(G,{t:'arm',ids:G.sel.slice(),kind:b.k,b:G.armB});G.ui.fx.push({k:'note',s:KIND[b.k].name+'に持ち替える（武器庫で4秒）',t:G.t,c:'#ffe08a'});G.armB=0;G.sel=[]}break;
 case'armno':G.armB=0;sfx('tap');break;
 case'awake':{const S=G.S,bare=G.sel.map(i=>S.get(i)).filter(q=>q&&!q.dead&&q.team==G.me&&q.kind=='bare'&&!q.beast);if(bare.length){const on=!bare.every(q=>q.awake);order(G,{t:'awake',ids:bare.map(q=>q.id),on});G.ui.fx.push({k:'note',s:on?bare.length+'人を夢でも起こしておく（家で眠らず雫は生まない）':bare.length+'人を夢は家で眠らせる',t:G.t,c:'#ffe08a'})}sfx('tap');break}
 case'selBoff':G.selB=0;break;
 case'infoUoff':G.infoU=0;break;
 case'selkind':{const S=G.S;G.sel=G.sel.filter(i=>{const q=S.get(i);return q&&q.kind==b.k});sfx('sel');break}
 case'zukan':G.zk={tab:'p',w:G.S&&G.mode=='pause'?G.S.worlds[G.me]:G.set.world,sel:'spear',back:G.mode,n:0};G.mode='zukan';sfx('tap');break;
 case'zktab':G.zk.tab=b.k;sfx('tap');break;case'zkw':G.zk.w=b.k;sfx('tap');break;case'zksel':G.zk.sel=b.k;sfx('tap');break;case'zkn':G.zk.n=G.zk.n?0:1;sfx('tap');break;
 case'zkoff':G.mode=G.zk.back||'title';sfx('tap');break;
 case'train':{const why=G.S.canTrain(G.me);if(why){G.ui.fx.push({k:'note',s:why,t:G.t});sfx('tap');break}order(G,{t:'train'});G.ui.fx.push({k:'note',s:`民を鍛える（${TRAIN.sec}秒）。鍛えた後に持ち替えた兵が強くなる`,t:G.t,c:'#ffe08a'});sfx('ack');break}
 case'train':{const why=G.S.canTrain(G.me);if(why){G.ui.fx.push({k:'note',s:why,t:G.t});sfx('tap');break}order(G,{t:'train'});G.ui.fx.push({k:'note',s:`民を鍛える（${TRAIN.sec}秒）。鍛えた後に持ち替えた兵が強くなる`,t:G.t,c:'#ffe08a'});sfx('ack');break}
 case'castle':{const why=G.S.canCastle(G.me);if(why){G.ui.fx.push({k:'note',s:why,t:G.t});sfx('tap');break}order(G,{t:'castle'});G.ui.fx.push({k:'note',s:`城に上げる（${CASTLE.sec}秒。その間は民が生まれない）`,t:G.t,c:'#ffe08a'});break}
 case'world':G.set.world=b.k;saveSet(G);sfx('tap');break;
 case'foe':G.set.foe=b.k;saveSet(G);sfx('tap');break;
 case'go':newMatch(G);G.mode='play';sfx('ack');break;
 case'watch':G.set.watch=1;G.set.tut=0;G.mode='world';sfx('tap');break;
 case'tut':G.set.watch=0;G.set.tut=1;G.set.cpu='easy';G.set.world='wa';G.set.foe='wa';G.set.rules=1;newMatch(G);G.mode='play';sfx('ack');break;
 case'pause':if(G.mode=='play'){G.mode='pause';sfx('tap')}else if(G.mode=='pause')G.mode='play';break;
 case'resume':G.mode='play';sfx('tap');break;
 case'retry':newMatch(G);G.mode='play';break;
 case'title':G.mode='title';break;
 case'reroll':G.S.push({t:'reroll',team:G.me});sfx('tap');break;
 case'start':G.set.tut=0;G.set.watch=0;G.mode='world';sfx('tap');break;
 case'cont':if(!G.loading){G.loading=1;setTimeout(()=>{resumeGame(G);G.loading=0},30);sfx('ack')}break;
 case'help':G.help=1;break;case'helpoff':G.help=0;break;
 case'full':toggleFull(G);break;
 case'zoom':setZoom(G,G.cam.z<1.5?2:1,G.LW/2,(26+G.LH-VB(G))/2);clampCam(G);sfx('tap');break;
 case'ovtab':G.ovTab=b.k;sfx('tap');break;case'ovm':G.ovM=b.k;sfx('tap');break;
 case'opt':{const o=OPT.find(o=>o[0]==b.k),i=o[2].findIndex(v=>v[0]===G.set[b.k]);G.set[b.k]=o[2][(i+1)%o[2].length][0];saveSet(G);sfx('tap');break}}}
