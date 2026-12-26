// 始まり。固定の30回/秒で計算を進め、描画は画面の速さで間を補う
const G={mode:'title',sel:[],det:new Set(),cam:{x:0,y:0,z:1},LW:640,LH:360,rot:0,t:0,alpha:0,btn:[],ui:{fx:[],hint:1,orders:0,n:0,lastTap:null},me:0,
 set:{cpu:'easy',rules:1,speed:1,world:'wa',foe:'any'},info:0,shake:0,rec:{idle:[0,0],easy:[0,0],normal:[0,0],hard:[0,0]},saved:null,help:0,isFull:false,place:null,bmenu:0,armB:0,selB:0};
function load(k,d){try{const s=localStorage.getItem(k);return s?{...d,...JSON.parse(s)}:d}catch(e){return d}}
function saveSet(G){try{localStorage.setItem('nemuri.set3',JSON.stringify(G.set))}catch(e){}}
function saveRec(G){try{localStorage.setItem('nemuri.rec3',JSON.stringify(G.rec))}catch(e){}}
// 試合を始める。種は毎回変わり、決まりの順と配られる札が変わる
// 保存：計算は同じ命令で同じ結果になるので、試合の種と自分の命令の列だけを毎朝しまう。続きからは頭から打ち直す
function newMatch(G,seed){seed=seed||(Date.now()&0x7fffffff)%100000+1;const S=newSim(G.set,seed);G.S=S;G.seed=seed;G.log=[];G.cpu=new Cpu(S,1,G.set.cpu);G.cpu0=G.set.watch?new Cpu(S,0,G.set.cpu0||G.set.cpu):null;if(G.cpu0)G.ui.hint=0;G.recorded=0;G.ovTab=0;G.ui.hint=1;G.ui.orders=0;
 S.push0=S.push.bind(S);S.push=c=>{if(c.team==G.me&&!G.replay)G.log.push({...c,at:S.tick});S.push0(c)};const sd=S.startDay.bind(S);S.startDay=()=>{if(S.phase=='morning'&&!G.replay)G.log.push({t:'_day',at:S.tick});sd()};
 useTerrain(S.M);G.sel=[];G.det=new Set();G.acc=0;G.overAt=0;G.ghost=null;G.drawPath=null;G.ui.fx=[];G.info=0;G.place=null;G.bmenu=0;G.armB=0;G.selB=0;G.cam.z=1.5;const h=S.hearth(G.me);centerOn(G,h.u,h.v-4)}
function saveGame(G){const S=G.S;if(!S||S.over||G.set.watch)return;const sv={v:4,set:{...G.set},seed:G.seed,log:G.log,tick:S.tick,day:S.day};try{localStorage.setItem('nemuri.save4',JSON.stringify(sv));G.saved=sv}catch(e){}}
function dropSave(G){try{localStorage.removeItem('nemuri.save4')}catch(e){}G.saved=null}
function resumeGame(G){const sv=G.saved;if(!sv)return;G.set={...G.set,...sv.set};newMatch(G,sv.seed);const S=G.S,L=sv.log;G.replay=1;let i=0,n=0;
 while(S.tick<sv.tick&&!S.over&&n++<5e5){while(i<L.length&&L[i].at<=S.tick){const c=L[i++];if(c.t=='_day')S.startDay();else S.push(c)}if(S.phase=='morning')break;G.cpu.step();S.step()}
 G.replay=0;G.log=L.slice(0,i);S.ev=[];S.fx=[];useTerrain(S.M);G.ui.fx=[];G.tr=null;
 // 打ち直した結果が保存した朝と合わなければ、新しく始める
 if(S.phase!='morning'||S.tick!=sv.tick||S.over){dropSave(G);G.mode='title';note('続きを読み込めませんでした','#ff9a4a');return}
 const h=S.hearth(G.me)||S.M.spawn[G.me];centerOn(G,h.u,h.v-4);G.ui.hint=0;G.mode='play'}
function toggleFull(G){const el=document.documentElement;try{if(document.fullscreenElement){document.exitFullscreen()}else{const r=el.requestFullscreen&&el.requestFullscreen();if(r&&r.then)r.then(()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}}catch(e){}}
// 画面の大きさ。640×360 前後のドットを整数倍で拡大する。横に長い画面は左右に広げる（最大780）
// 縦持ちのときは絵ごと90度回して、横持ちと同じ画面にする
function fit(){const cvs=G.cvs,dpr=window.devicePixelRatio||1,vw=innerWidth,vh=innerHeight;G.port=vh>vw*1.08?1:0;G.rot=0;const W=vw,H=vh,dw=W*dpr,dh=H*dpr;
 if(G.port){const s=Math.max(1,Math.floor(dw/480)),LW=Math.floor(dw/s),LH=Math.floor(dh/s);G.LW=LW;G.LH=LH;G.topH=Math.round(LH*.5);cvs.width=LW;cvs.height=LH;cvs.style.width=vw+'px';cvs.style.height=vh+'px';cvs.style.transform='translate(0px,0px)';G.g=cvs.getContext('2d');G.g.imageSmoothingEnabled=false;if(G.S)clampCam(G);return}
 const s=Math.max(1,Math.min(Math.floor(dh/360),Math.floor(dw/640)));let LH=Math.min(Math.floor(dh/s),400),LW=Math.min(Math.floor(dw/s),780);if(LW<480){LW=Math.floor(dw/s)}
 if(LH<300)LH=Math.max(LH,Math.floor(dh/s));G.LW=LW;G.LH=LH;cvs.width=LW;cvs.height=LH;let cw=LW*s/dpr,ch=LH*s/dpr;
 const k=Math.min(1,W/cw,H/ch);cw*=k;ch*=k;cvs.style.width=cw+'px';cvs.style.height=ch+'px';
 cvs.style.transform=G.rot?`translate(${(vw-ch)/2+ch}px,${(vh-cw)/2}px) rotate(90deg)`:`translate(${(vw-cw)/2}px,${(vh-ch)/2}px)`;
 G.g=cvs.getContext('2d');G.g.imageSmoothingEnabled=false;if(G.S)clampCam(G)}
const note=(s,c)=>G.ui.fx.push({k:'note',s,t:G.t,c});
function onEvents(S){const me=G.me;
 for(const e of S.ev){const mine=e.team==me;
  if(e.k=='hit')sfx(e.s);else if(e.k=='fall')sfx('fall');else if(e.k=='shoot')sfx('shoot');else if(e.k=='moonhit'){sfx('moonhit');G.shake=.35;buzz(30)}else if(e.k=='moonwarn')sfx('moonwarn');
  else if(e.k=='bhit'&&!mine&&S.phase=='night'){const b=S.get(e.id);if(b&&b.team==me&&b.k=='house'){const n=S.u.filter(q=>q.home==b.id&&q.dsleep).length;G.ui.hitN=G.ui.hitN||{};if(n&&(!G.ui.hitN[b.id]||G.t-G.ui.hitN[b.id]>6)){G.ui.hitN[b.id]=G.t;note(`灯りの家が襲われている（中に${n}人）`,'#ff8a6a')}}}
  else if(e.k=='summoned'){sfx('summoned');if(mine){const b=S.get(e.id),sq=b&&b.sq>=0?S.squads[me][b.sq]:null;if(sq?sq.some(i=>G.sel.includes(i)):G.sel.some(i=>{const q=S.get(i);return q&&q.kind=='miko'}))G.sel.push(e.id);note(T.beasts[S.worlds[me]]+'が出た（'+KIND.maw.life+'秒で消える）','#ffe08a')}}
  else if(e.k=='prayfail'&&mine){sfx('prayfail');note(e.why=='down'?'祈りの途中で巫が倒れた':'祈りをやめた')}
  else if(e.k=='night'){sfx('moonwarn');useTerrain(S.M);G.place=null;G.bmenu=0;G.armB=0;G.selB=0;G.armB=0;const w=e.woke||[0,0],bb=e.beasts||[0,0];if(bb[0]+bb[1])G.ui.beastNote={t:G.t+3.2,s:'前の夢で呼んだ生き物が戻ってきた（'+T.ally+' '+bb[me]+'体・'+T.enemy+' '+bb[1-me]+'体）'};if(w[0]+w[1]){const ws=e.wokeS||[0,0];G.ui.wokeNote={t:G.t+3.2,s:'昨夜倒れて寝込んでいた'+T.people+'が夢で起きた（'+T.ally+' '+w[me]+'人・'+T.enemy+' '+w[1-me]+'人、うち'+T.enemy+'の兵 '+ws[1-me]+'人）'}}}
  else if(e.k=='morning'){useTerrain(S.M);G.sel=[]}
  else if(e.k=='day'){sfx('card');useTerrain(S.M)}
  else if(e.k=='dreamfall'&&mine){note('灯りの家を壊され、眠り手の雫が止まった（民は朝に起きる）','#ff9a7a')}
  else if(e.k=='castle'){sfx('card');note(mine?'城になった。民は20人まで':T.enemy+'の国が城になった',mine?'#9ff0c8':'#ff9a7a')}
  else if(e.k=='castleup'&&!mine){note(T.enemy+'の国が城に上げはじめた','#ffb08a')}
  else if(e.k=='built'&&mine){sfx('card');note(nm(e.bk)+'が建った','#9ff0c8')}
  else if(e.k=='born'&&mine)note(T.people+'が生まれた','#9ff0c8');
  else if(e.k=='armed'&&mine){const q=S.get(e.id);sfx('ack');if(q&&G.ui.lastArm!=G.t)note(KIND[e.kind].name+'を持った','#ffe08a');G.ui.lastArm=G.t}
  else if(e.k=='noarm'&&mine)note('持ち替えられない：'+e.why);
  else if(e.k=='nobuild'&&mine)note('建てられない：'+e.why);
  else if(e.k=='bfall'){G.shake=Math.max(G.shake,.25);sfx('moonhit');if(e.team==me)note(T.ally+'の'+nm(e.bk)+'が崩れた','#ff8a70');else note(T.enemy+'の'+nm(e.bk)+'を壊した','#ffe08a')}
  else if(e.k=='ignite'&&e.team==me)note(T.ally+'の建物が燃えている（働き手が消しに行く）','#ff8a70');
  else if(e.k=='perish'&&mine&&e.why=='house')note('寝床を失った'+T.people+'が死んだ','#ff8a70')}
 S.ev=[]}
function frame(now){const dt=Math.min(.1,(now-(G.last||now))/1000);G.last=now;G.t+=dt;G.btn=[];const S=G.S,g=G.g;
 G.inputTick&&G.inputTick();
 // 札を選ぶまでは両国の時計を止める（選んだ命令が入ったら進める）
 const picking=S.phase=='night'&&S.offer[G.me].length&&!S.picked[G.me]&&!S.cmds.some(c=>c.t=='card'&&c.team==G.me);
 if(G.mode=='play'&&!S.over&&S.phase=='morning'&&!G.tr){saveGame(G);const h=S.hist[S.hist.length-1],me=G.me;if(h){const sm=h.sum[me];G.ui.fx.push({k:'note',s:T.dawn(h.day)+`　${T.people}の寝込み${sm.sleep}人・死${sm.died}人${sm.lost.length?'・崩れた建物'+sm.lost.length:''}`,t:G.t,c:'#8fd0d6'})}const nd=S.day+1;if(nd>=EROSION.from)G.ui.fx.push({k:'note',s:'悪夢の浸食で両国の炉が削れた',t:G.t,c:'#ff9a4a'});else if(nd==EROSION.from-1)G.ui.fx.push({k:'note',s:'明日の朝から悪夢の浸食が始まる',t:G.t,c:'#ff9a4a'});S.startDay();sfx('ack')}
 if(G.mode=='play'&&!S.over&&picking){G.alpha=1;if(G.cpu0){G.cpu0.next=0;G.cpu0.step()}}
 else if(G.mode=='play'&&!S.over&&G.tr){G.alpha=1}
 else if(G.mode=='play'&&!S.over&&G.doze){G.alpha=1;G.doze.t+=dt;G.dozeK=clamp(G.doze.t/(DOZE.sec*.8));if(G.doze.t>=DOZE.sec){G.doze=null;G.dozed=S.day;G.acc=0}}
 else if(G.mode=='play'&&!S.over){G.acc+=dt*(G.set.speed||1);while(G.acc>=DT&&S.phase!='morning'&&!S.over&&!G.tr&&!G.doze){
   // 日暮れの終わり：時計を止めて、民が眠りにつく
   if(S.phase=='day'&&S.pt+1>=S.len*TICK&&G.dozed!=S.day){G.doze={t:0};G.dozeK=0;break}
   // 昼→夢・夢→朝の境目：めくる前の絵を取り、1歩進めて、まぶたの演出に入る（その間は止まる）
   const edge=S.pt+1>=S.len*TICK;let from=null;if(edge){G.alpha=1;from=snapWorld(G)}
   G.cpu.step();if(G.cpu0)G.cpu0.step();S.step();G.acc-=DT;
   if(edge&&(S.phase=='night'||S.phase=='morning')&&!S.over){onEvents(S);G.alpha=1;G.dozeK=0;startTrans(G,S.phase=='night'?'night':'morn',from);G.acc=0}}if(S.phase=='morning')G.acc=0;G.alpha=G.acc/DT;onEvents(S);
  G.sel=G.sel.filter(i=>{const q=S.get(i);return q&&!q.dead});if(G.ui.orders>=2||S.day>1)G.ui.hint=Math.max(0,G.ui.hint-dt*.4);
  if(G.place&&G.place.u!=null&&S.tick%15==0)G.place.why=S.canPlace(G.me,G.place.k,G.place.u,G.place.v)}
 else G.alpha=1;
 // 決着したら結果の窓へ
 if(S.over&&(G.mode=='play'||G.mode=='morning')){if(!G.overAt){G.overAt=G.t;sfx(S.over.win==G.me?'win':'lose')}if(G.t-G.overAt>1.4){G.mode='over';dropSave(G);const w=S.over.win;if(!G.recorded&&w>=0&&!G.set.watch){G.rec[G.set.cpu][w==G.me?0:1]++;saveRec(G);G.recorded=1}}}
 if(G.ui.wokeNote&&!G.tr&&G.mode=='play'&&G.t>=G.ui.wokeNote.t-3){note(G.ui.wokeNote.s,'#8fd0d6');G.ui.wokeNote=null}
 if(G.ui.beastNote&&!G.tr&&G.mode=='play'&&G.t>=G.ui.beastNote.t-2.5){note(G.ui.beastNote.s,'#c9a8ff');G.ui.beastNote=null}
 G.ui.fx=G.ui.fx.filter(f=>G.t-f.t<2);G.isFull=!!document.fullscreenElement;
 G.shake=Math.max(0,G.shake-dt);const sh=G.shake>0?Math.round(Math.sin(G.t*90)*G.shake*8):0;G.cam.y+=sh;if(G.tr&&G.mode=='play'){G.cam.y-=sh;drawTrans(g,G,dt);hud(g,G);lidsOver(g,G,dt)}else{drawWorld(g,G);G.cam.y-=sh}
 if(G.mode=='play'&&G.tr){}else if(G.mode=='play'||G.mode=='pause'||G.mode=='over'||G.mode=='morning')hud(g,G);
 if(G.mode=='title')titleScreen(g,G);else if(G.mode=='world')worldScreen(g,G);else if(G.mode=='pause')pauseScreen(g,G);else if(G.mode=='over')overScreen(g,G);else if(G.mode=='morning')morningScreen(g,G);else if(G.mode=='zukan')zukanScreen(g,G);
 requestAnimationFrame(frame)}
async function boot(){const msg=document.getElementById('msg');
 try{for(const k in FONTS){const f=new FontFace(k,'url(data:font/woff2;base64,'+FONTS[k]+')');await f.load();document.fonts.add(f)}}catch(e){}
 buildSprites();buildPeople();buildShadows();buildWorlds();buildWorlds2();buildPanel();
 G.set=load('nemuri.set3',G.set);G.rec=load('nemuri.rec3',G.rec);G.saved=load('nemuri.save4',null);if(G.saved&&G.saved.v!=4)G.saved=null;if(!CPU[G.set.cpu])G.set.cpu='easy';if(!WORLDS[G.set.world]||!WORLDS[G.set.world].ready)G.set.world='wa';
 G.cvs=document.getElementById('game');fit();addEventListener('resize',fit);window.visualViewport&&visualViewport.addEventListener('resize',fit);
 newMatch(G);setupInput(G,G.cvs);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode=='play')G.mode='pause'});
 msg.remove();requestAnimationFrame(frame)}
boot();
