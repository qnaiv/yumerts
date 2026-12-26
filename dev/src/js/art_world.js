// 世界ごとの絵。地面・建物・木・民を、その世界の素材で描く（試作3は和と機械）
// 色は世界ごとに昼と夢の2組。民の国の色（藍と紅）はどの世界でも同じにして、敵味方を見分けやすくする
PALW.kikai=[{
 bl:'#141519',g:['#3a3e45','#525760','#6b717a','#878d94','#a8adb2'],e:['#4a3426','#6e4a2e','#94623a','#b87f48','#d6a466'],k:['#24262c','#3b3f47','#585d66','#7d838b','#a9aeb3'],
 w:['#1f2228','#343840','#4c525c','#6a717c','#8d949e'],t:['#5c4a1c','#8a6e22','#b8922a','#dcb43c','#f2d870'],i:['#1b2342','#2b3a68','#40598f','#6685b3'],r:['#3f1519','#6d2323','#9c3a2b','#c8623c'],
 u:['#2a313a','#3e4855','#56657a','#7a8ca0'],a:['#0f2a2c','#174448','#24646a','#5aa0a0'],p:['#7a8088','#a2a8ae','#c8ccd0'],s:['#7a4c36','#b98058','#deb086'],
 f:['#1a2a24','#24403a','#2e5a50','#4a7c6a'],l:['#20402e','#2e6040','#3e8a52','#6cbc6a'],m:['#7a2e10','#b24a14','#e07a1c','#f4a83c'],y:['#c0701a','#f0b030','#fff09a'],o:'#eef0f0',v:['#5c1a1f','#9a2f2b','#cf5a3c']},
{bl:'#08070f',g:['#120f22','#1c1834','#2a2448','#3c3462','#585088'],e:['#1c1030','#2c1a48','#462a68','#6a4490','#9a72c0'],k:['#0f0d1c','#1c1830','#2e2848','#4a426c','#7a70a0'],
 w:['#0e0c1a','#1a1630','#2a2446','#403866','#5e5490'],t:['#2a1c48','#48307a','#7a52b8','#b07ae0','#e0b0ff'],i:['#0f2a4a','#17508a','#2a86c4','#7ad0f0'],r:['#4a0a1c','#8a1230','#cc2b3e','#ff7058'],
 u:['#140f2c','#241c48','#3a2e6c','#5a4c9c'],a:['#061c26','#0c3a4a','#18708a','#5ae0f0'],p:['#3a3460','#5a5288','#8a82b8'],s:['#7d5a7c','#c79cab','#f3d6cf'],
 f:['#1a0a30','#2c1050','#48207a','#7a3ab0'],l:['#0a2a3a','#0e4a60','#18809a','#5ad0e8'],m:['#3a0a5a','#6a1a9a','#a03ad0','#e07aff'],y:['#2a9ac0','#5ae0ff','#e0ffff'],o:'#f0f0ff',v:['#7a0f2a','#d02a48','#ff7a6a']}];
// 世界ごとの絵の置き場。o は等角の原点（マス u0,v0 の地面が絵のどこに来るか）
const WS={};
function wset(w,name,spr,o){(WS[w]||(WS[w]={}))[name]={spr,o:o||spr.o}}
// 金属の板：継ぎ目と鋲
const plate=(ramp,b,n=3)=>(s,t,x,y)=>{const ks=(s*n)%1,kt=(t*2)%1;if(ks<.07||kt<.06)return ramp[Math.max(0,b-2)];if((ks<.14||ks>.93)&&((y>>1)%3==0))return ramp[Math.min(ramp.length-1,b+1)];return dith(ramp,(b+.3)/(ramp.length)+(hash(x>>2,y>>2)-.5)*.12,x,y)};
const corr=(ramp,b)=>(s,t,x,y)=>ramp[((x>>1)&1)?b:Math.max(0,b-1)];
function buildWorlds(){
 // ── 和：もとの絵を登録し、足りない畑・柵・石場を描く ──
 W='wa';
 wset('wa','house',SPR.house,[32,32]);wset('wa','hearth',SPR.hearth,[52,60]);wset('wa','armory',SPR.armory,[34,34]);wset('wa','shrine',SPR.shrine,[32,34]);wset('wa','wall',SPR.wall,[16,28]);
 wset('wa','field',make(56,34,0,0,p=>{const I=iso(p,28,4);I.quad(I.P(0,0),I.P(2,0),I.P(0,2),(s,t,x,y)=>{const r=(s*7)%1;if(s<.04||t<.04||s>.96||t>.96)return C.w[1];if(r<.32)return NT?C.e[1]:C.e[1];return dith(C.l,.35+(hash(x,y,2)-.5)*.3,x,y)});
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){const q=I.P(i/3.5+.14,j/3.5+.14,0);if(hash(i,j)<.15)continue;p.set(q[0],q[1]-2,C.l[3]);p.set(q[0]-1,q[1]-1,C.l[2]);p.set(q[0]+1,q[1]-1,C.l[2]);p.set(q[0],q[1]-1,C.l[1])}}),[28,4]);
 wset('wa','fence',make(32,36,0,0,p=>{const I=iso(p,16,22);for(let i=0;i<3;i++)for(const du of[0,1]){const q=I.P(du?i/3+.17:.5,du?.5:i/3+.17,0),h=13+(hash(i,du,3)*3|0);p.rect(q[0]-1,q[1]-h,3,h+1,(x,y)=>y<2&&x!=1?null:C.w[x==0?3:x==1?2:0])}
  for(const du of[0,1]){const a=I.P(du?0:.5,du?.5:0,7),b=I.P(du?1:.5,du?.5:1,7);p.line(a[0],a[1],b[0],b[1],C.w[1]);p.line(a[0],a[1]-5,b[0],b[1]-5,C.w[3])}p.outline()}),[16,22]);
 wset('wa','tree',[SPR.pine[0],SPR.leaf[0],SPR.pine[2]],null);wset('wa','tree_d',[SPR.pine[1],SPR.leaf[2],SPR.pine[0]],null);
 wset('wa','quarry',[0,1].map(k=>make(28,24,14,17,p=>{p.ell(13,14,11,7,(a,b,x,y)=>dith(C.k,.62-a*.35-b*.45+(hash(x>>1,y>>1,k)-.5)*.35,x,y));p.ell(9,10,6,5,(a,b,x,y)=>dith(C.k,.7-a*.3-b*.4,x,y));p.ell(19,10,5,6,(a,b,x,y)=>dith(C.k,.66-a*.3-b*.4,x,y));for(let i=0;i<5;i++)p.set(7+i*3,14+(i&1),C.k[0]);p.line(20,6,24,1,C.w[3]);p.rect(22,0,4,2,C.k[3]);p.outline()})),null);
 wset('wa','stump',SPR.stump,null);wset('wa','rock',SPR.rock,null);wset('wa','lantern',SPR.lantern,null);wset('wa','grave',SPR.grave,null);wset('wa','brazier',SPR.brazier,null);
 wset('wa','rubble',make(30,16,15,10,p=>{for(let i=0;i<40;i++){const a=hash(i)*6.28,r=Math.sqrt(hash(i,1)),x=15+Math.cos(a)*r*12,y=9+Math.sin(a)*r*5;p.rect(x,y,2,1+hash(i,3)*2,hash(i,4)>.6?C.k[2]:C.k[3])}}),null);
 // ── 機械：地面まで鉄板。家は鉄の箱、炉は煙突のある大きな釜 ──
 W='kikai';
 const tp=(n,w,h,o,fn)=>{const a=[0,1].map(t=>make(w,h,0,0,p=>fn(p,t)));a.o=o;return a};
 wset('kikai','house',tp('house',64,64,[32,34],(p,t)=>{const I=iso(p,32,34);I.walls(.15,.15,1.85,1.85,0,14,plate(C.p,1,3),plate(C.k,2,3));
  // 丸い屋根（波板）
  for(let k=0;k<7;k++){const z=14+Math.sin(k/6*Math.PI)*8,z2=14+Math.sin((k+1)/6*Math.PI)*8,v0=.05+k*.3,v1=v0+.3;I.quad(I.P(.05,v0,z),I.P(1.95,v0,z),I.P(.05,v1,z2),corr(C.u,k<3?3:2))}
  const d=I.P(1.85,1.0,0);p.rect(d[0]+1,d[1]-11,4,9,(i,j)=>j<2?TEAM(t)[2]:C.k[0]);const w=I.P(1.0,1.85,9);p.ell(w[0],w[1],2.5,2,NT?C.y[1]:C.y[0]);
  const c=I.P(.5,.6,22);p.rect(c[0]-1,c[1]-8,3,9,(i)=>C.k[i?2:4]);p.outline()}));
 wset('kikai','hearth',tp('hearth',104,108,[52,64],(p,t)=>{const I=iso(p,52,64);I.walls(-.05,-.05,3.05,3.05,0,6,plate(C.k,2,6),plate(C.k,1,6));{const a=I.P(-.05,-.05,6);p.face(a,[3.1*12,3.1*6],[-3.1*12,3.1*6],(s,q,x,y)=>((x+y)%6==0?C.t[2]:C.k[3]))}
  // 釜（円筒）
  const c=I.P(1.5,1.5,6);for(let y=0;y<30;y++)for(let x=-16;x<=16;x++){const k=x/16;p.set(c[0]+x,c[1]-y+Math.round(Math.sqrt(1-k*k)*8)-8+8,y%7==0?C.k[1]:dith(C.p,.75-k*.45+(y<3?-.2:0),c[0]+x,y))}
  p.ell(c[0],c[1]-30,16,8,(a,b)=>Math.hypot(a,b)<.55?(NT?C.y[1]:C.m[2]):C.p[2]);p.ell(c[0],c[1]-30,7,3.5,NT?C.y[2]:C.y[1]);
  const wn=[c[0]-6,c[1]-16];p.rect(wn[0],wn[1],12,5,(i,j)=>j==0||j==4?C.k[1]:NT?C.y[(i>>1)&1?1:2]:C.m[(i>>1)&1?2:3]);
  // 煙突
  for(const[u,v,h]of[[.4,2.5,44],[2.6,.4,38]]){const q=I.P(u,v,6);p.rect(q[0]-2,q[1]-h,5,h,(i,j)=>j%9==0?C.t[3]:C.k[i<2?3:1]);p.rect(q[0]-3,q[1]-h-2,7,3,C.k[4])}
  banner(p,c[0]+20,c[1]+8,t,16);p.outline()}));
 wset('kikai','field',make(56,36,0,0,p=>{const I=iso(p,28,6);I.quad(I.P(0,0),I.P(2,0),I.P(0,2),(s,t,x,y)=>{if(s<.05||t<.05||s>.95||t>.95)return C.k[3];const r=(s*4)%1;if(r<.25)return C.k[1];return dith(C.l,.3+(hash(x,y,5)-.5)*.4+(t*4%1<.2?-.2:0),x,y)});
  for(let i=0;i<4;i++){const a=I.P(i/2+.25,0,3),b=I.P(i/2+.25,2,3);p.line(a[0],a[1],b[0],b[1],C.k[4])}for(let i=0;i<6;i++){const q=I.P(.3+i*.3,1.9,0);p.rect(q[0],q[1]-3,1,3,NT?C.y[1]:C.y[0])}p.outline()}),[28,6]);
 wset('kikai','armory',tp('armory',84,72,[36,34],(p,t)=>{const I=iso(p,36,34);I.walls(.1,.1,2.9,1.9,0,16,plate(C.p,1,5),plate(C.k,2,4));
  for(let k=0;k<6;k++){const z=16+Math.sin(k/5*Math.PI)*9,z2=16+Math.sin((k+1)/5*Math.PI)*9,v0=-.05+k*.35,v1=v0+.35;I.quad(I.P(-.05,v0,z),I.P(3.05,v0,z),I.P(-.05,v1,z2),corr(C.m,k<3?3:2))}
  const d=I.P(1.5,1.9,0);p.rect(d[0]-8,d[1]-13,16,13,(i,j)=>j%3==0?C.k[0]:C.k[(i>>2)&1?2:1]);
  const r=I.P(2.95,1.4,0);for(let i=0;i<4;i++){p.line(r[0]+i*3,r[1]-i*1.5,r[0]+i*3+1,r[1]-i*1.5-14,C.k[4]);p.set(r[0]+i*3+1,r[1]-i*1.5-15,C.o)}banner(p,d[0]+14,d[1]-6,t,12);p.outline()}));
 wset('kikai','shrine',tp('shrine',64,76,[32,44],(p,t)=>{const I=iso(p,32,44);I.walls(.3,.3,1.7,1.7,0,8,plate(C.k,3,3),plate(C.k,2,3));{const a=I.P(.3,.3,8);p.face(a,[1.4*12,1.4*6],[-1.4*12,1.4*6],C.k[4])}
  const c=I.P(1,1,8);p.line(c[0],c[1],c[0],c[1]-26,C.k[4]);p.line(c[0]+1,c[1],c[0]+1,c[1]-26,C.k[2]);p.ell(c[0]+6,c[1]-26,9,6,(a,b)=>b<-.1?C.p[2]:C.p[1]);p.ell(c[0]+6,c[1]-26,3,2,NT?C.y[2]:C.m[3]);
  p.rect(c[0]-5,c[1]-14,4,6,(i,j)=>C.t[j<2?4:3]);p.outline()}));
 wset('kikai','fence',make(32,34,0,0,p=>{const I=iso(p,16,20);const a=I.P(0,.4),b=I.P(1,.4);for(let k=0;k<9;k++){const q=[lerp(a[0],b[0],k/8),lerp(a[1],b[1],k/8)];p.rect(q[0],q[1]-10,2,10,(i,j)=>((j+k)>>1)&1?C.t[3]:C.k[0])}
  const c=I.P(.4,0),d=I.P(.4,1);for(let k=0;k<9;k++){const q=[lerp(c[0],d[0],k/8),lerp(c[1],d[1],k/8)];p.rect(q[0],q[1]-10,2,10,(i,j)=>((j+k)>>1)&1?C.t[3]:C.k[0])}p.outline()}),[16,20]);
 wset('kikai','wall',make(32,44,0,0,p=>{const I=iso(p,16,28);I.walls(0,0,1,1,0,20,plate(C.k,3,2),plate(C.k,1,2));const a=I.P(0,0,20);p.face(a,[12,6],[-12,6],(s,q,x,y)=>((x+y)%5==0?C.t[3]:C.k[4]));p.outline()}),[16,28]);
 // 木のかわりの鉄：歯車の木・鉄塔・管の束
 const gearTree=k=>make(32,48,16,44,p=>{p.rect(15,20,3,24,i=>C.k[i?1:3]);const g=(cx,cy,r)=>{for(let a=0;a<12;a++){const an=a/12*TAU;p.rect(cx+Math.cos(an)*r-1,cy+Math.sin(an)*r-1,3,3,C.k[2])}p.ell(cx,cy,r,r,(a,b,x,y)=>Math.hypot(a,b)<.4?(NT?C.y[1]:C.k[0]):dith(C.p,.7-a*.3-b*.4,x,y))};g(16,14,8+k);g(8,24,4);g(24,26,5);p.outline()});
 const pylon=make(30,54,15,50,p=>{for(const s of[-1,1]){p.line(15+s*10,50,15+s*2,6,C.k[3]);p.line(15+s*10+1,50,15+s*2+1,6,C.k[1])}for(let y=10;y<48;y+=7){p.line(15-((y-6)/44)*8-2,y,15+((y+7-6)/44)*8+2,y+7,C.k[2]);p.line(15+((y-6)/44)*8+2,y,15-((y+7-6)/44)*8-2,y+7,C.k[2])}p.rect(5,8,20,2,C.k[4]);p.rect(3,14,24,2,C.k[3]);for(const x of[5,24,3,26])p.set(x,x<10?10:16,NT?C.y[2]:C.t[3]);p.outline()});
 const pipes=make(30,44,15,40,p=>{for(let i=0;i<4;i++){const x=6+i*5,h=24+hash(i,3)*12;p.rect(x,40-h,4,h,(a,b)=>b%8==0?C.t[3]:C.k[a<2?3:1]);p.rect(x-1,40-h-2,6,2,C.k[4])}p.ell(15,40,12,3,C.k[1]);if(NT)p.set(13,14,C.y[2]);p.outline()});
 wset('kikai','tree',[gearTree(0),pylon,pipes],null);wset('kikai','tree_d',[gearTree(1),pylon,pipes],null);
 wset('kikai','quarry',[0,1].map(k=>make(30,26,15,19,p=>{for(let i=0;i<26;i++){const x=4+hash(i,k)*22,y=6+hash(i,2,k)*14;p.rect(x,y,3+hash(i,4)*4|0,2+hash(i,5)*2|0,hash(i,6)>.7?C.m[2]:hash(i,7)>.5?C.k[3]:C.k[2])}p.ell(15,19,12,4,C.k[1]);p.line(18,4,22,0,C.t[3]);p.outline()})),null);
 wset('kikai','stump',make(14,10,7,7,p=>{p.ell(7,6,5,3,C.k[1]);p.ell(7,4,4,2,C.k[3]);p.set(5,4,C.t[3]);p.set(9,4,C.t[3]);p.outline()}),null);
 wset('kikai','rock',[0,1].map(k=>make(24,22,12,17,p=>{const I=iso(p,12,8);I.walls(.1,.1,.9,.9,0,9,plate(C.k,2,2),plate(C.k,1,2));const a=I.P(.1,.1,9);p.face(a,[9.6,4.8],[-9.6,4.8],C.k[4]);if(k)p.set(12,6,C.m[2]);p.outline()})),null);
 wset('kikai','lantern',make(12,26,6,23,p=>{p.rect(5,6,2,17,C.k[3]);p.rect(2,3,8,4,(x,y)=>y==3?C.k[1]:NT?C.y[2]:C.y[1]);p.rect(3,22,6,2,C.k[1]);p.outline()}),null);
 wset('kikai','grave',make(14,14,7,11,p=>{p.ell(7,7,6,6,(a,b)=>Math.hypot(a,b)<.35?C.k[0]:C.k[3]);for(let a=0;a<8;a++){const an=a/8*TAU;p.set(7+Math.cos(an)*6.5,7+Math.sin(an)*6.5,C.k[2])}p.outline()}),null);
 wset('kikai','brazier',WS.wa.brazier.spr,null);
 wset('kikai','rubble',make(30,16,15,10,p=>{for(let i=0;i<40;i++){const a=hash(i)*6.28,r=Math.sqrt(hash(i,1)),x=15+Math.cos(a)*r*12,y=9+Math.sin(a)*r*5;p.rect(x,y,2,1+hash(i,3)*2,hash(i,4)>.7?C.m[2]:C.k[2+(hash(i,5)>.5)])}}),null);
 W='wa';
 buildPeople('kikai');W='wa';C=PAL[0];NT=0}
// 建物の絵（持ち主の世界）
// 防衛施設の絵は、いまは近い建物の絵を借りる（見張り櫓=社、門=柵、堀=石垣、鍛錬場=武器庫）
const B_ALIAS={tower:'shrine',gate:'fence',moat:'wall',dojo:'armory'};
function bSpr(S,b){const w=S.worlds[b.team],k=WS.wa[b.k]?b.k:(B_ALIAS[b.k]||b.k),e=(WS[w]&&WS[w][k])||WS.wa[k];if(!e)return null;const o=Array.isArray(e.spr)?e.spr[b.team]:e.spr;return{im:o.im,o:e.o}}
// 小道具の絵（地図の世界）
function pSpr(M,k,i,n){const e=WS[M.world]&&WS[M.world][k]||WS.wa[k];if(!e)return null;let s=e.spr;if(k=='tree'&&n){const d=WS[M.world].tree_d;if(d)s=d.spr}return Array.isArray(s)?s[i%s.length]:s}
