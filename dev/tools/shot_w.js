// 画面なしで試作を動かして絵を撮る（開発用）。npm i @napi-rs/canvas がある場所で
// node tools/shot.js <出力フォルダ> [台本名]
const fs=require('fs'),vm=require('vm'),path=require('path');
const {createCanvas,GlobalFonts}=require(process.env.CANVAS_MOD||'@napi-rs/canvas');
const OUT=process.argv[2]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const W=+process.env.SW||844,H=+process.env.SH||390;
const handlers={};let raf=null;
const gameCanvas=createCanvas(640,360);gameCanvas.style={};gameCanvas.getBoundingClientRect=()=>({left:0,top:0,right:+gameCanvas.style.width.replace('px',''),bottom:+gameCanvas.style.height.replace('px',''),width:parseFloat(gameCanvas.style.width),height:parseFloat(gameCanvas.style.height)});
gameCanvas.addEventListener=(k,f)=>{handlers[k]=f};gameCanvas.setPointerCapture=()=>{};
Object.assign(globalThis,{window:globalThis,innerWidth:W,innerHeight:H,devicePixelRatio:+process.env.DPR||2,
 document:{createElement:()=>createCanvas(1,1),getElementById:id=>id=='game'?gameCanvas:{remove(){}},addEventListener(){},fonts:{add(){}},documentElement:{},fullscreenElement:null},
 addEventListener(){},requestAnimationFrame:f=>{raf=f},localStorage:(()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})(),
 FontFace:class{constructor(n,src){this.n=n;this.src=src}async load(){const b=Buffer.from(this.src.split('base64,')[1].replace(')',''),'base64');GlobalFonts.register(b,this.n)}}});
const dir=path.join(__dirname,'../dist/js');
const src=['font','util','data','map','path','sim','match','ai','theme','art','art_world','art_world2','view','draw','hud','trans','guide','sound','input','main'].map(f=>fs.readFileSync(path.join(dir,f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.__G=G;globalThis.__api={tap,order,tapCard,press,screenToTile,P2,centerOn,resumeGame,saveGame};');
let now=0;const step=(sec)=>{const n=Math.round(sec*60);for(let i=0;i<n;i++){now+=1000/60;const f=raf;raf=null;f&&f(now)}};
const shot=name=>{fs.writeFileSync(path.join(OUT,name+'.png'),gameCanvas.toBuffer('image/png'));console.log('shot',name,__G.mode,__G.S&&__G.S.time.toFixed(1))};
// 画面の座標（CSS px）で指の動き
const css=(lx,ly)=>{const r=gameCanvas.getBoundingClientRect();return __G.rot?{clientX:r.right-ly*r.width/__G.LH,clientY:r.top+lx*r.height/__G.LW}:{clientX:lx*r.width/__G.LW,clientY:ly*r.height/__G.LH}};
let pid=1;const ev=(k,lx,ly,id)=>handlers[k]({...css(lx,ly),pointerId:id,pointerType:'touch',button:0,type:k,preventDefault(){}});
const tapAt=(lx,ly)=>{const id=pid++;ev('pointerdown',lx,ly,id);step(.05);ev('pointerup',lx,ly,id)};
const dragAt=(pts,hold=0)=>{const id=pid++;ev('pointerdown',...pts[0],id);if(hold)step(hold);for(const p of pts.slice(1)){ev('pointermove',...p,id);step(.03)}ev('pointerup',...pts[pts.length-1],id)};
const tileScreen=(u,v)=>{const G=__G,p=__api.P2(G.S.M,u,v);return[(p[0]-G.cam.x)*G.cam.z,(p[1]-G.cam.y)*G.cam.z]};
const SCEN=process.argv[3]||'basic';
const sig=S=>S.tick+'|'+S.u.map(q=>[q.id,q.u.toFixed(3),q.v.toFixed(3),q.hp.toFixed(2),q.dead,q.kind]).join(';')+'#'+S.b.map(b=>[b.id,b.hp.toFixed(1),b.dead]).join(';')+'#'+S.res.map(r=>[r.food.toFixed(1),r.mat.toFixed(1),r.drop]).join(';');
if(SCEN=='hearth')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;let b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.2);b=G.btn.find(b=>b.id=='go');tapAt(b.x+5,b.y+5);step(3);
 const h=G.S.hearth(0),p=tileScreen(h.u,h.v);tapAt(p[0],p[1]-10);step(.2);shot('h1_hearth');console.log(G.selB,G.S.birthInfo(0).s)})();
// 操作の作り直し8点と日暮れの確かめ
if(SCEN=='ui8')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;G.set.world=process.env.WORLD||'wa';G.set.foe=process.env.FOE||'kikai';let b=G.btn.find(b=>b.id=='watch');tapAt(b.x+5,b.y+5);step(.2);b=G.btn.find(b=>b.id=='go');tapAt(b.x+5,b.y+5);step(30);shot('w1_day');step(70);shot('w2_late');for(let i=0;i<60;i++)step(1);shot('w3_night');console.log('phase',G.S.phase,'day',G.S.day,'picked',G.S.picked,'mode',G.mode);return;if(process.env.EMB){const S=G.S,h=S.hearth(G.me);for(let i=0;i<3;i++){const q=S.add('bare',1-G.me,-1,h.u+2+i*.6,h.v+1.5,0,1);q.hold=1}const c=__api.P2(S.M,h.u,h.v);G.cam.x=c[0]-200;G.cam.y=c[1]-120;step(2.3);shot('e1_ember');step(.25);shot('e2_ember');return}shot('u1_icons');
 b=G.btn.find(b=>b.id=='type'&&b.k=='all');tapAt(b.x+5,b.y+5);step(.1);shot('u2_strip');b=G.btn.find(b=>b.id=='selkind'&&b.k=='bare');console.log('selkind',!!b);
 G.sel=[];const q=G.S.alive(0)[0];let p=tileScreen(q.u,q.v);tapAt(p[0],p[1]-10);step(.1);shot('u3_one');console.log('sel',G.sel.length);
 G.sel=[];const e=G.S.alive(1)[0];__api.centerOn(G,e.u,e.v);step(.1);p=tileScreen(e.u,e.v);tapAt(p[0],p[1]-10);step(.1);shot('u4_enemy');console.log('infoU',G.infoU);
 const h=G.S.hearth(0);__api.centerOn(G,h.u,h.v);step(.1);b=G.btn.find(b=>b.id=='build');tapAt(b.x+5,b.y+5);step(.1);b=G.btn.find(b=>b.id=='bk'&&b.k=='field');tapAt(b.x+5,b.y+5);step(.1);
 p=tileScreen(h.u-4,h.v);tapAt(p[0],p[1]);step(.1);tapAt(p[0],p[1]);step(.1);shot('u5_place');console.log('sites',G.S.b.filter(b=>!b.done).length,'place',!!G.place);b=G.btn.find(b=>b.id=='placeno');tapAt(b.x+5,b.y+5);
 while(G.S.left>14)step(.5);shot('u6_late');while(G.S.left>3)step(.25);shot('u7_dusk');while(!G.doze)step(.05);step(.5);shot('u8_yawn');step(.8);shot('u9_asleep');while(!G.tr)step(.05);step(.4);shot('u10_lid');
 G.mode='pause';step(.1);b=G.btn.find(b=>b.id=='zukan');tapAt(b.x+5,b.y+5);step(.1);shot('z1_people');b=G.btn.find(b=>b.id=='zktab'&&b.k=='b');tapAt(b.x+5,b.y+5);step(.1);b=G.btn.find(b=>b.id=='zksel'&&b.k=='hearth');tapAt(b.x+5,b.y+5);step(.1);shot('z2_build');
 b=G.btn.find(b=>b.id=='zkw'&&b.k=='kumo');tapAt(b.x+5,b.y+5);b=G.btn.find(b=>b.id=='zktab'&&b.k=='p');tapAt(b.x+5,b.y+5);step(.1);shot('z3_kumo')})();
// 保存と続きから：2日目の朝まで自分で命令を出して遊び、朝の保存から打ち直した結果が同じになるか
if(SCEN=='save')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;G.set.cpu=process.env.CPU||'normal';G.set.world=process.env.WORLD||'hari';G.set.foe=process.env.FOE||'kumo';
 let b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.2);b=G.btn.find(b=>b.id=='go');tapAt(b.x+5,b.y+5);step(1);shot('s0_'+G.S.M.world);
 let mornings=0,sg=[];const wait=()=>{let n=0;while(G.mode=='play'&&n++<4000){step(.25);
   if(G.S.phase=='night'&&G.btn.find(b=>b.id=='pickcard')){const c=G.btn.find(b=>b.id=='pickcard');tapAt(c.x+20,c.y+20)}
   if(G.S.phase=='day'&&G.S.tick%600<8){G.sel=G.S.workers(0).slice(0,2).map(q=>q.id);const t=tileScreen(18+(G.S.tick%5),28);tapAt(t[0],t[1])}
   if(G.S.phase=='night'&&G.S.tick%300<8){G.sel=G.S.alive(0).slice(0,4).map(q=>q.id);const t=tileScreen(20,22);tapAt(t[0],t[1])}}};
 for(let d=0;d<3;d++){wait();if(G.mode!='morning')break;mornings++;shot('s'+(d+1)+'_morning');sg.push(sig(G.S));b=G.btn.find(b=>b.id=='day');if(d<2){tapAt(b.x+5,b.y+5);step(.5)}}
 const saved=JSON.parse(globalThis.localStorage.getItem('nemuri.save4'));console.log('mornings',mornings,'log',saved&&saved.log.length,'day',saved&&saved.day);
 const want=sg[sg.length-1];G.saved=saved;G.mode='title';__api.resumeGame(G);step(.3);shot('s9_resumed');const got=sig(G.S);console.log(want==got?'○ 続きから同じ朝になる':'× 続きから違う朝になる',G.mode,G.S.tick)})();
const untilOver=(max=70)=>{let n=0;while(__G.mode=='play'&&n<max*10){step(.1);n++}};
if(SCEN=='save'||SCEN=='hearth'||SCEN=='ui8'||SCEN=='trend'||SCEN=='watchui'){}else if(SCEN=='s3')(async()=>{await new Promise(r=>setTimeout(r,400));step(.2);const G=__G;shot('a0_title');let b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.2);shot('a1_world');
 const wk=process.env.WORLD||'wa';b=G.btn.find(b=>b.id=='world'&&b.k==wk);tapAt(b.x+5,b.y+5);step(.1);if(process.env.FOE){b=G.btn.find(b=>b.id=='foe'&&b.k==process.env.FOE);tapAt(b.x+5,b.y+5)}step(.1);b=G.btn.find(b=>b.id=='go');tapAt(b.x+5,b.y+5);step(.3);shot('a2_day');
 step(8);shot('a3_work');console.log('res',JSON.stringify(G.S.res[0]),'jobs',G.S.workers(0).map(q=>q.job&&q.job.t).join());
 b=G.btn.find(b=>b.id=='build');tapAt(b.x+5,b.y+5);step(.1);shot('a4_menu');b=G.btn.find(b=>b.id=='bk'&&b.k=='house');tapAt(b.x+5,b.y+5);step(.1);
 // 家を左の空き地へ
 const sp=[[12,32],[26,31],[13,34]].find(([u,v])=>!G.S.canPlace(0,'house',u,v));const p=tileScreen(sp[0]+1,sp[1]+1);tapAt(p[0],p[1]);step(.1);shot('a5_place');tapAt(p[0],p[1]);step(.2);console.log('sites',G.S.b.filter(b=>!b.done).length,G.place);
 step(6);shot('a6_site');step(14);
 // 武器庫を建てて、民3人を持ち替える
 G.S.res[0].mat+=100;b=G.btn.find(b=>b.id=='build');tapAt(b.x+5,b.y+5);step(.1);b=G.btn.find(b=>b.id=='bk'&&b.k=='armory');tapAt(b.x+5,b.y+5);step(.1);
 const sa=[[24,27],[12,27],[25,30]].find(([u,v])=>!G.S.canPlace(0,'armory',u,v));const pa=tileScreen(sa[0]+1.5,sa[1]+1);tapAt(pa[0],pa[1]);step(.05);b=G.btn.find(b=>b.id=='placeok');tapAt(b.x+5,b.y+5);step(20);shot('a7_armory');
 const A=G.S.b.find(b=>b.k=='armory'&&b.team==0);console.log('armory',A&&A.done);
 G.sel=G.S.workers(0).slice(0,3).map(q=>q.id);const pb=tileScreen(A.u,A.v);tapAt(pb[0],pb[1]-6);step(.1);shot('a8_armpick');b=G.btn.find(b=>b.id=='arm'&&b.k=='spear');tapAt(b.x+5,b.y+5);step(12);
 console.log('kinds',G.S.u.filter(q=>q.team==0).map(q=>q.kind).join());
 G.sel=G.S.alive(0).filter(q=>q.kind=='spear').map(q=>q.id);step(.05);b=G.btn.find(b=>b.id=='group');tapAt(b.x+5,b.y+5);step(.2);shot('a9_squad');
 while(G.S.phase=='day'&&!G.tr)step(.1);console.log('tr',!!G.tr,G.S.phase);step(.5);shot('t1_lid');step(.6);shot('t2_open');step(.6);shot('t3_flip');step(.5);shot('t4_flip');step(1.2);shot('b1_night_card');b=G.btn.find(b=>b.id=='pickcard');tapAt(b.x+20,b.y+20);step(2);shot('b2_night');
 centerOn(G,20,16);step(10);shot('b3_night_mid');
 while(G.mode=='play'&&!G.tr)step(.1);step(.15);shot('t5_morn_lid');step(.5);shot('t6_morn_flip');while(G.mode=='play')step(.2);step(.3);shot('b4_morning');console.log('mode',G.mode,JSON.stringify(G.S.morning));b=G.btn.find(b=>b.id=='day');tapAt(b.x+5,b.y+5);step(.5);shot('b5_day2');
 centerOn(G,20,9);step(.2);shot('b6_enemy');
 G.S.over={win:0,why:'fall',day:2};step(2);shot('b7_over')})();
else if(SCEN=='v4')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;const b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.3);
 const pc=G.btn.find(b=>b.id=='pickcard');tapAt(pc.x+20,pc.y+20);step(.2);
 const all=()=>{const a=G.btn.find(b=>b.id=='type'&&b.k=='all');tapAt(a.x+5,a.y+5);step(.05)};
 const rec=[];const op=G.S.push.bind(G.S);G.S.push=c=>{rec.push(c);op(c)};const log=(m)=>{const c=rec.pop();rec.length=0;console.log(m,'sel',G.sel.length,'命令',c?JSON.stringify({t:c.t,n:c.ids&&c.ids.length,target:c.target}):'なし')};
 all();log('全員');const g=tileScreen(14,14);tapAt(g[0],g[1]);step(.05);log('地面→');
 all();const own=G.S.alive(0);const f=own[0],e=G.S.people(1)[0];e.u=f.u-.4;e.v=f.v-.4;const fp=tileScreen(f.u,f.v);tapAt(fp[0],fp[1]-10);step(.05);log('前線の味方の上（後ろに敵）→ target='+e.id);
 // 敵を遠くへ戻し、選択中に別の味方（未選択）を押す
 e.u=6;e.v=6;G.sel=[own[0].id];const o2=own.find(q=>dist(q.u,q.v,own[0].u,own[0].v)>1.5)||own[1];const p2=tileScreen(o2.u,o2.v);tapAt(p2[0],p2[1]-10);step(.05);log('選択中に他の味方→（動く命令になるはず）');
 G.sel=[own[2].id];const p3=tileScreen(own[2].u,own[2].v);tapAt(p3[0],p3[1]-10);step(.05);log('選んだ民そのもの→');
 tapAt(p3[0],p3[1]-10);step(.05);log('何も選んでいない時に味方→');
 const fr=[[15,15],[12,13]].map(([u,v])=>tileScreen(u,v));all();dragAt(fr);step(.1);log('なぞり→');shot('w1')})()
else if(SCEN=='v3')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;const b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.3);
 const pc=G.btn.find(b=>b.id=='pickcard');tapAt(pc.x+20,pc.y+20);step(.2);shot('v1_start');
 // 長押しで囲む
 const own=G.S.alive(0),ps=own.map(q=>tileScreen(q.u,q.v));const x0=Math.min(...ps.map(p=>p[0]))-14,x1=Math.max(...ps.map(p=>p[0]))+14,y0=Math.min(...ps.map(p=>p[1]))-30,y1=Math.max(...ps.map(p=>p[1]))+6;
 {const id=pid++;ev('pointerdown',x0,y0,id);step(.5);ev('pointermove',(x0+x1)/2,(y0+y1)/2,id);step(.05);ev('pointermove',x1,y1,id);step(.05);shot('v2_box');ev('pointerup',x1,y1,id)}step(.1);shot('v3_boxed');
 // 盾だけ選んで隊にする
 const tb=G.btn.find(b=>b.id=='type'&&b.k=='shield');tapAt(tb.x+5,tb.y+5);step(.1);const gb=G.btn.find(b=>b.id=='group');tapAt(gb.x+5,gb.y+5);step(.2);shot('v4_group');
 const sb=G.btn.find(b=>b.id=='type'&&b.k=='spear');tapAt(sb.x+5,sb.y+5);step(.1);const gb2=G.btn.find(b=>b.id=='group');tapAt(gb2.x+5,gb2.y+5);step(.2);
 const c0=G.btn.find(b=>b.id=='card'&&b.k==0);tapAt(c0.x+5,c0.y+5);step(.1);const p=[[15,15],[12,13],[10,11],[9,9]].map(([u,v])=>tileScreen(u,v));dragAt(p);step(.2);shot('v5_path');
 // ピンチで拡大
 {const a=pid++,b2=pid++;ev('pointerdown',300,180,a);ev('pointerdown',340,180,b2);for(let k=1;k<=6;k++){ev('pointermove',300-k*10,180,a);ev('pointermove',340+k*10,180,b2);step(.03)}ev('pointerup',240,180,a);ev('pointerup',400,180,b2);console.log('zoom',G.cam.z.toFixed(2))}
 step(.1);shot('v6_pinch');const all=G.btn.find(b=>b.id=='type'&&b.k=='all');tapAt(all.x+5,all.y+5);const e=G.S.people(1)[0];step(8);shot('v7_contact');step(15);shot('v8_fight');untilOver();step(.1);shot('v9_morning')})();
else if(SCEN=='rules')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;const b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.2);
 for(const r of ['invert','mirror','moon']){G.match.order[0]=r;startNight(G);console.log(r,G.S.rule,Object.keys(VW.cache).join(','),VW.terr===VW.cache[r].terr,G.S.M.hAt(7.5,15.5));
  G.S.push({t:'card',team:0,id:G.S.offer[0][0]});const c=G.btn.find(b=>b.id=='type'&&b.k=='all');tapAt(c.x+5,c.y+5);const a=tileScreen(r=='mirror'?12.5:7.5,r=='mirror'?13.5:15);tapAt(a[0],a[1]);step(r=='moon'?7:9);
  const z=G.btn.find(b=>b.id=='zoom');tapAt(z.x+5,z.y+5);const q=G.S.alive(0)[0];__api.centerOn(G,q.u,q.v);step(.1);shot('r_'+r);tapAt(z.x+5,z.y+5);step(.1)}})();
else if(SCEN=='night')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;shot('n0_title');
 const b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.6);shot('n1_cards');
 const pc=G.btn.filter(b=>b.id=='pickcard');tapAt(pc[1].x+20,pc[1].y+20);step(.3);shot('n2_picked');
 G.S.drops[0]=60;const mk=G.btn.find(b=>b.id=='type'&&b.k=='miko');tapAt(mk.x+5,mk.y+5);step(.1);const sm=G.btn.find(b=>b.id=='summon');tapAt(sm.x+5,sm.y+5);step(2);shot('n3_pray');step(2.6);shot('n4_maw');
 const e=G.S.people(1)[0],es=tileScreen(e.u,e.v);tapAt(es[0],es[1]-8);step(9);{const z=G.btn.find(b=>b.id=='zoom');tapAt(z.x+5,z.y+5);const q=G.S.alive(0).find(q=>q.beast)||G.S.alive(0)[0];__api.centerOn(G,q.u,q.v);step(.1);shot('n5_fight');tapAt(z.x+5,z.y+5)}
 const inf=G.btn.find(b=>b.id=='info');if(inf){tapAt(inf.x+3,inf.y+3);step(.1);shot('n6_info');tapAt(inf.x+3,inf.y+3)}
 untilOver();step(.2);shot('n7_morning');for(let k=0;k<2;k++){const nx=G.btn.find(b=>b.id=='next');if(!nx)break;tapAt(nx.x+5,nx.y+5);step(1);shot('n8_night'+(k+2));step(4);shot('n9_night'+(k+2)+'b');const c2=G.btn.find(b=>b.id=='type'&&b.k=='all');tapAt(c2.x+5,c2.y+5);const e2=G.S.people(1)[0];if(e2){const s2=tileScreen(e2.u,e2.v);tapAt(s2[0],s2[1]-8)}step(12);shot('n9_night'+(k+2)+'c');untilOver();step(.2);shot('n10_after'+(k+2))}
})();
else
if(SCEN=='two')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;G.set.squads='two';G.set.cpu='easy';
 const b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.3);
 const cards=G.btn.filter(b=>b.id=='card');dragAt([[cards[0].x+10,cards[0].y+10],[cards[1].x+10,cards[1].y+10]]);step(.2);shot('t1_both');
 tapAt(cards[1].x+10,cards[1].y+10);step(.1);shot('t2_card2');
 // なぞって道（右の丘を回る）
 const p=[[18,15],[16,12],[14.5,9],[12,7.5],[9,7]].map(([u,v])=>tileScreen(u,v));dragAt(p);step(.2);shot('t3_path');
 // 1人抜き出し
 tapAt(cards[0].x+10,cards[0].y+10);step(.1);const q=G.S.get(G.sel[0]);const s=tileScreen(q.u,q.v);tapAt(s[0],s[1]-8);step(.1);const a=tileScreen(10,16);tapAt(a[0],a[1]);step(.3);shot('t4_solo');
 tapAt(cards[0].x+10,cards[0].y+10);step(.1);const gb=G.btn.find(b=>b.id=='guard');tapAt(gb.x+5,gb.y+5);step(1.5);shot('t5_guard');
 step(8);shot('t6_fight');step(10);shot('t7_fight2');step(40);shot('t8_end')})();
else (async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;console.log('logical',G.LW,G.LH,'rot',G.rot,'style',gameCanvas.style.width,gameCanvas.style.height);
 shot('01_title');
 const b=G.btn.find(b=>b.id=='start');tapAt(b.x+5,b.y+5);step(.3);shot('02_start');
 const c=G.btn.find(b=>b.id=='type'&&b.k=='all');tapAt(c.x+5,c.y+5);step(.2);shot('03_select');
 // 長押しで左の丘の上に向きを決めて並ぶ
 const a=tileScreen(7.5,15),bb=tileScreen(5,11);dragAt([a,[a[0]+2,a[1]],[bb[0],bb[1]]],.5);step(.1);
 step(3);shot('04_moving');step(6);shot('05_hill');{const z=G.btn.find(b=>b.id=='zoom');tapAt(z.x+5,z.y+5);step(.1);const q=G.S.alive(0)[0];__api.centerOn(G,q.u,q.v);step(.1);shot('05b_zoom');tapAt(z.x+5,z.y+5);step(.1)}
 // 敵を押して攻める
 const e=G.S.alive(1)[0],es=tileScreen(e.u,e.v);tapAt(es[0],es[1]-8);step(4);shot('06_attack');
 const th=G.btn.find(b=>b.id=='thrust');tapAt(th.x+5,th.y+5);step(.4);shot('07_thrust');
 step(20);shot('08_later');step(30);shot('09_end');
})();
// 進む速さと試合後のグラフ
if(SCEN=='trend')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;shot('t0_title');G.set.speed=3;G.set.cpu='hard';G.set.cpu0='hard';G.set.world='wa';G.set.foe='kikai';
 let b=G.btn.find(b=>b.id=='watch');tapAt(b.x+5,b.y+5);step(.2);b=G.btn.find(b=>b.id=='go');if(b){tapAt(b.x+5,b.y+5);step(.2)}console.log('mode',G.mode,'watch',G.set.watch);
 const t0=Date.now();let s0=G.S.tick,f=0;step(10);console.log('ticks in 10s',G.S.tick-s0);
 while(G.mode!='over'&&f++<20000){if(G.mode=='morning'){const d=G.btn.find(b=>b.id=='day');if(d)tapAt(d.x+5,d.y+5)}step(1)}
 shot('t1_over');console.log('over',G.S.over,'samples',G.S.trend.length);b=G.btn.find(b=>b.id=='ovtab');tapAt(b.x+5,b.y+5);step(.1);shot('t2_trend');
 for(const k of [1,2,5]){b=G.btn.find(b=>b.id=='ovm'&&b.k==k);tapAt(b.x+5,b.y+5);step(.1);shot('t3_m'+k)}G.mode='pause';G.ovTab=0;step(.1);shot('t4_pause')})();
// 観戦で作戦と手が見えるか
if(SCEN=='watchui')(async()=>{await new Promise(r=>setTimeout(r,300));step(.2);const G=__G;G.set.speed=1;G.set.cpu='hard';G.set.cpu0='hard';G.set.world='hari';G.set.foe='kumo';
 let b=G.btn.find(b=>b.id=='watch');tapAt(b.x+5,b.y+5);step(.2);b=G.btn.find(b=>b.id=='go');if(b){tapAt(b.x+5,b.y+5);step(.2)}
 for(const sec of [80,130,250]){while(G.S.time<sec&&G.mode!='over'){if(G.mode=='morning'){const d=G.btn.find(b=>b.id=='day');if(d)tapAt(d.x+5,d.y+5)}step(1)}shot('w_'+sec)}})();
