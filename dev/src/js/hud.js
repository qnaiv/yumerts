// 画面の枠。上の帯は見るため、下の帯は親指で押すため（企画書「画面の配置」）。言葉は theme.js
const tcache=new Map();
function glyph(s,size,col){const k=size+col+s;let c=tcache.get(k);if(c)return c;const m=glyph.m||(glyph.m=cv(4,4).getContext('2d'));const f=size==10?'10px "FP10"':size+'px "FP12"';m.font=f;const w=Math.max(1,Math.ceil(m.measureText(s).width)+2);c=cv(w,size+4);const x=c.getContext('2d',{willReadFrequently:true});x.font=f;x.textBaseline='alphabetic';x.fillStyle='#fff';x.fillText(s,0,size==10?10:size==12?11:size*11/12|0);const im=x.getImageData(0,0,w,size+4),q=rgb(col);for(let i=0;i<im.data.length;i+=4){const on=im.data[i+3]>120;im.data[i]=q[0];im.data[i+1]=q[1];im.data[i+2]=q[2];im.data[i+3]=on?255:0}x.putImageData(im,0,0);if(tcache.size>3000)tcache.clear();tcache.set(k,c);return c}
const tw=(s,z=12)=>glyph(String(s),z,'#ffffff').width-2;
// al: 0 左寄せ、1 中央、2 右寄せ。sc は整数倍の拡大
function txt(g,s,x,y,col='#ece3cc',z=12,al=0,ol,sc=1){s=String(s);const c=glyph(s,z,col);const w=(c.width-2)*sc;x=Math.round(al==1?x-w/2:al==2?x-w:x);y=Math.round(y);if(ol){const o=glyph(s,z,ol);for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1],[1,1],[-1,1],[1,-1],[-1,-1]])g.drawImage(o,x+a*sc,y+b*sc,o.width*sc,o.height*sc)}g.drawImage(c,x,y,c.width*sc,c.height*sc);return w}
let PANEL;
function buildPanel(){const q=new Px(64,64);for(let y=0;y<64;y++)for(let x=0;x<64;x++)q.set(x,y,hash(x>>2,y)>.8?'#241d2e':hash(x,y,3)>.95?'#2a2236':'#1b1626');PANEL=q.canvas()}
function panel(g,x,y,w,h,gold='#8f7440'){x=Math.round(x);y=Math.round(y);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();for(let a=x;a<x+w;a+=64)for(let b=y;b<y+h;b+=64)g.drawImage(PANEL,a,b);g.restore();const f=(o,c)=>{R(g,x+o,y+o,w-2*o,1,c);R(g,x+o,y+h-1-o,w-2*o,1,c);R(g,x+o,y+o,1,h-2*o,c);R(g,x+w-1-o,y+o,1,h-2*o,c)};f(0,'#0b080d');f(1,gold);f(2,'#0b080d');for(const[a,b]of[[1,1],[w-3,1],[1,h-3],[w-3,h-3]])R(g,x+a,y+b,2,2,'#e2c477')}
// 押せる場所。毎フレーム登録しなおし、指の判定に使う
function btn(G,g,id,x,y,w,h,label,o={}){G.btn.push({id,x,y,w,h,...o});const on=o.on,dis=o.dis;R(g,x,y,w,h,'#0b080d');R(g,x+1,y+1,w-2,h-2,on?'#8f5a24':dis?'#1e1924':'#332a3e');R(g,x+1,y+1,w-2,1,on?'#e9a83a':dis?'#2a2432':'#54486a');R(g,x+1,y+h-2,w-2,1,'#17131c');
 if(label)txt(g,label,x+w/2,y+(h-16)/2+(o.sub?-5:0),dis?'#5a5468':on?'#fff6d8':'#ece3cc',o.z||12,1);if(o.sub)txt(g,o.sub,x+w/2,y+h/2+1,dis?'#5a5468':'#b8b0c8',10,1)}
function hitBtn(G,x,y){for(let i=G.btn.length-1;i>=0;i--){const b=G.btn[i];if(x>=b.x&&y>=b.y&&x<b.x+b.w&&y<b.y+b.h)return b}return null}
const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const BAND=54,T=THEME;
// 札の絵。mini は手持ちの小さい札、そうでなければ選ぶときの大きい札（絵＋いつ・なにが・どれだけ）
const CARD_W=168,CARD_H=178;
function card(g,x,y,id,mini,sel){const c=CARDS[id];if(mini){R(g,x,y,15,19,'#0b080d');R(g,x+1,y+1,13,17,'#d6cbac');R(g,x+2,y+2,11,15,c.col);txt(g,c.sys,x+8,y+3,'#fff6d8',10,1);return}
 const w=CARD_W,h=CARD_H;R(g,x-2,y-2,w+4,h+4,sel?'#ffe08a':'#0b080d');R(g,x,y,w,h,'#d6cbac');R(g,x+2,y+2,w-4,h-4,'#8a7f6c');R(g,x+3,y+3,w-6,h-6,'#e6dcc0');
 const px=x+6,py=y+6,pw=w-12,ph=58;R(g,px,py,pw,ph,c.col);for(let i=0;i<26;i++)R(g,px+hash(i,id.length)*pw,py+hash(i,9,id.length)*ph,1,1,'#ffffff88');g.save();g.beginPath();g.rect(px,py,pw,ph);g.clip();cardPic(g,px,py,pw,ph,c.pic);g.restore();
 R(g,px+2,py+2,16,16,'#0b080d');txt(g,c.sys,px+10,py+3,'#fff6d8',12,1);
 txt(g,c.name,x+w/2,py+ph+4,'#2a1e1b',12,1);let yy=py+ph+22;
 for(const r of c.rows){R(g,x+7,yy+1,42,12,r[0]=='どれだけ'?'#8a2a20':'#4a3226');txt(g,r[0],x+28,yy,'#fff6d8',10,1);r.slice(1).forEach((l,i)=>txt(g,l,x+53,yy+i*13,r[0]=='どれだけ'?'#8a2a20':'#2a1e1b',10));yy+=Math.max(1,r.length-1)*13+4}}
// 札の小さな図。ゲームの絵（民・鴉）を組み合わせて、何が起きるかを見せる
const TINT={};function tinted(im,col){const k=col+im.width+'x'+im.height+(im._id||(im._id=Math.random()));if(TINT[k])return TINT[k];const c=cv(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.globalAlpha=.55;x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return TINT[k]=c}
function cardPic(g,x,y,w,h,pic){const n=1,man=(k,X,fl,a=1,col)=>{const o=PSPR[k];if(!o)return;let im=o.im[n];if(col)im=tinted(im,col);g.save();g.globalAlpha=a;g.translate(Math.round(X),y+h-6);if(fl)g.scale(-1,1);g.drawImage(im,-o.ax,-o.ay);g.restore()},cx=x+w/2,b=y+h-6;
 const arrow=(x0,y0,x1,y1,c)=>{pline(g,[x0,y0],[x1,y1],c);const a=Math.atan2(y1-y0,x1-x0);pline(g,[x1,y1],[x1-Math.cos(a-.6)*5,y1-Math.sin(a-.6)*5],c);pline(g,[x1,y1],[x1-Math.cos(a+.6)*5,y1-Math.sin(a+.6)*5],c)};
 if(pic=='echo'){man('1_1_0_idle_0',cx+34,1);man('1_0_0_atk_1',cx-12,0,.5,'#2a1550');man('1_0_0_atk_1',cx-26,0);for(const[d,c]of[[0,'#ffffff'],[1,'#b090f0']])for(let i=0;i<6;i++){const a=i/6*TAU;R(g,cx+26+Math.cos(a)*(5+d*3),b-14-d*4+Math.sin(a)*(4+d*2),2,2,c)}txt(g,'1秒あと',x+w-6,y+4,'#fff6d8',10,2,'#17131c')}
 if(pic=='dash'){for(let i=0;i<4;i++)R(g,x+14+i*4,b-18+i*3,30-i*4,1,'#fff6d8');man('1_0_0_atk_1',cx+6,0);man('1_1_0_idle_0',cx+40,1);txt(g,'8秒→4秒',x+w-6,y+4,'#fff6d8',10,2,'#17131c')}
 if(pic=='crow'){man('lie_1_0',cx-36,0);man('3_1_0_idle_0',cx+20,1);const c=SPR.crow.im[n];g.drawImage(c,cx+12,b-40);arrow(cx-30,b-16,cx+6,b-34,'#ece3cc');pline(g,[cx+12,b-24],[cx+28,b-8],'#ff4030');pline(g,[cx+28,b-24],[cx+12,b-8],'#ff4030');txt(g,'10秒',x+w-6,y+4,'#fff6d8',10,2,'#17131c')}
 if(pic=='burst'){man('1_1_0_idle_0',cx-30,0);man('1_1_0_idle_0',cx+30,1);man('lie_1_0',cx,0);for(let i=0;i<10;i++){const a=i/10*TAU;pline(g,[cx+Math.cos(a)*8,b-8+Math.sin(a)*5],[cx+Math.cos(a)*18,b-8+Math.sin(a)*11],i&1?'#ff4030':'#fff0a8')}txt(g,'8',cx-30,b-38,'#ff8a70',12,1,'#17131c');txt(g,'8',cx+30,b-38,'#ff8a70',12,1,'#17131c')}
 if(pic=='stone'){man('2_0_0_guard_0',cx-8,0,1,'#9a9aa8');man('1_1_0_atk_1',cx+34,1);for(const dy of[-24,-12])arrow(cx+18,b+dy,cx+6,b+dy,'#ff8a70');for(const dy of[-24,-12])arrow(cx+6,b+dy-3,cx+16,b+dy-7,'#ece3cc');arrow(cx-8,y+6,cx-8,b-34,'#ece3cc');txt(g,'動かない',x+w-6,y+4,'#fff6d8',10,2,'#17131c')}
 if(pic=='sleep'){man('lie_0_0',cx-34,0);man('lie_0_0',cx-6,0);for(let i=0;i<3;i++)txt(g,'z',cx-30+i*14,b-26-i*5,'#ece3cc',10,1,'#17131c');arrow(cx+10,b-14,cx+34,b-24,'#ece3cc');R(g,cx+40,b-30,8,10,'#8fd0d6');txt(g,'+3',cx+44,b-46,'#8fd0d6',12,1,'#17131c');txt(g,'1人につき',x+w-6,y+4,'#fff6d8',10,2,'#17131c')}
 if(pic=='slow'){man('2_0_0_guard_0',cx-34,0);man('1_1_0_walk_1',cx+20,1);for(let i=0;i<3;i++){R(g,cx+34+i*7,b-1,3,1,'#fff6d8')}ring(g,cx-30,b-2,22,'#ece3cc',-.9,.9);txt(g,'½',cx+20,b-42,'#ffe08a',12,1,'#17131c');txt(g,'足が重い',x+w-6,y+4,'#fff6d8',10,2,'#17131c')}}
// 上の帯・小地図・下の帯（働き手と隊の札）・技ボタン・建てる・持ち替え
const nm=k=>T.builds[k]||k;
function hud(g,G){const S=G.S,W=G.LW,H=G.LH,me=G.me,n=S.phase=='night'?1:0,R0=S.res[me];
 // 小地図（左上）
 const P=G.port,TOP=P?G.topH:H-BAND;
 // 縦持ち：下半分は操作の場。左に大きい小地図、右にボタン、下に隊の札
 if(P){R(g,0,TOP,W,H-TOP,'#17131c');R(g,0,TOP,W,2,n?'#6377bd':'#e9a83a')}
 const mi=VW.mini[n],ms=P?Math.max(1.5,Math.min((W-140)/mi.width,(H-TOP-BAND-96)/mi.height)):1.5,mw=Math.round(mi.width*ms),mh=Math.round(mi.height*ms),mx0=2,my0=P?TOP+6:2;G.mm={ox:mx0+4,oy:my0+4,ms};
 panel(g,mx0,my0,mw+8,mh+8,n?'#6377bd':'#8f7440');g.drawImage(mi,mx0+4,my0+4,mw,mh);G.btn.push({id:'mini',x:mx0,y:my0,w:mw+8,h:mh+8});
 const mp=(u,v)=>[mx0+4+(S.M.N+1+(u-v))*ms,my0+4+(1+(u+v)/2)*ms];
 // 小地図に3本の道の線（崖道・橋・林）
 if(S.M.paths)for(const pts of S.M.paths)for(let i=1;i<pts.length;i++)pline(g,mp(...pts[i-1]),mp(...pts[i]),'#e8d49a');
 for(const b of S.b)if(!b.dead){const p=mp(b.u,b.v);R(g,p[0]-2,p[1]-1,b.k=='hearth'?5:3,b.k=='hearth'?4:2,b.team==me?'#bcd8ff':'#ffb0a0')}
 // 襲われている自分の建物と民は小地図で赤く点滅する（3秒）
 if((G.t*5|0)&1){for(const b of S.b)if(!b.dead&&b.team==me&&b.hitT&&S.tick-b.hitT<TICK*3){const p=mp(b.u,b.v);R(g,p[0]-3,p[1]-2,7,5,'#ff3a2a')}for(const q of S.u)if(!q.dead&&q.team==me&&S.tick-q.hitT<TICK*3){const p=mp(q.u,q.v);R(g,p[0]-2,p[1]-2,4,4,'#ff3a2a')}}
 for(const q of S.u)if(!q.dead){const p=mp(q.u,q.v);R(g,p[0]-1,p[1]-1,q.beast?3:2,q.beast?3:2,q.team==me?'#7ab4ff':'#ff6a4a')}
 if(S.rule=='moon')for(const m of S.moons)if(m.set==1)for(const sp of m.spots){const p=mp(...sp);if((G.t*6|0)&1)R(g,p[0]-2,p[1]-1,4,3,'#ffe08a')}
 {const a=screenToTile(S.M,G.cam,0,26),b=screenToTile(S.M,G.cam,W,TOP),c=screenToTile(S.M,G.cam,W,26),d=screenToTile(S.M,G.cam,0,TOP);const ps=[a,b,c,d].map(p=>mp(...p));const x0=clamp(Math.min(...ps.map(p=>p[0])),mx0+2,mx0+mw+6),x1=clamp(Math.max(...ps.map(p=>p[0])),mx0+2,mx0+mw+6),y0=clamp(Math.min(...ps.map(p=>p[1])),my0+2,my0+mh+6),y1=clamp(Math.max(...ps.map(p=>p[1])),my0+2,my0+mh+6);pline(g,[x0,y0],[x1,y0],'#ffe08a');pline(g,[x0,y1],[x1,y1],'#ffe08a');pline(g,[x0,y0],[x0,y1],'#ffe08a');pline(g,[x1,y0],[x1,y1],'#ffe08a')}
 btn(G,g,'zoom',P?mx0:2,P?my0+mh+12:mh+12,P?mw+8:58,24,G.cam.z<1.5?'近づく':'離れる',{z:10});
 // 縦持ち：小地図の下に国のようす（大きい字の資源・民・今夜の決まり）
 if(P){const sy=my0+mh+42,sh=H-BAND-56-sy;if(sh>40){panel(g,mx0,sy,mw+8,sh,'#8f7440');const R1=S.res[me],pop=S.people(me).length;
  [[T.res.food,R1.food|0,'#c8e06a'],[T.res.mat,R1.mat|0,'#d6a466'],[T.res.drop,R1.drop|0,'#8fd0d6'],[T.people,pop+'/'+S.limit(me),'#ece3cc']].forEach(([k,v,c],i)=>{const x=mx0+10+i*Math.floor((mw-4)/4);txt(g,k,x,sy+8,'#b8b0c8',10);txt(g,String(v),x,sy+22,c,12)});
  if(sh>70){const ord=S.opt.rules,tr=ord.length?ord[(n?S.day-1:S.day)%ord.length]:'';txt(g,(n?'今夜の':'次の')+T.night+'：'+(tr?RULES[tr].name:'決まりなし'),mx0+10,sy+44,'#ffe08a',10)}
  if(sh>92&&G.set.watch&&G.cpu0)txt(g,'観戦中：作戦と手は右上の札',mx0+10,sy+62,'#c9a8ff',10)}}
 // 時計（何日目・昼か夢か・残りの輪）
 const cw=150,cx=P?4:mw+14,left=S.left,hot=S.dusk||(n&&left<=10);panel(g,cx,-3,cw,30,hot?'#c8623c':n?'#6377bd':'#8f7440');
 txt(g,n?T.nightNo(S.day):T.dayNo(S.day),cx+8,4,'#ece3cc');txt(g,n?T.night:S.phase=='morning'?'朝':S.dusk?T.dusk:T.day,cx+60,4,n?'#8fd0d6':S.dusk?'#ff9a4a':'#ffe08a');
 {const k=left/S.len,rx=cx+cw-20,ry=13;for(let i=0;i<32;i++){const a=-Math.PI/2+i/32*TAU;R(g,rx+Math.cos(a)*8,ry+Math.sin(a)*8,1,1,i/32<k?(hot?'#ff8a5a':'#ffe08a'):'#3a3450')}txt(g,Math.ceil(left),rx,ry-7,hot?'#ff8a5a':'#ece3cc',10,1)}
 // 資源と民の数
 const rx0=cx+cw+4,rw=Math.min(250,W-rx0-150);panel(g,rx0,-3,rw,42,'#8f7440');const pop=S.people(me).length,cap=S.cap(me),full=pop>=cap;
 [[T.res.food,R0.food|0,'#c8e06a'],[T.res.mat,R0.mat|0,'#d6a466'],[T.res.drop,R0.drop|0,'#8fd0d6'],[T.people,pop+'/'+cap,full?'#ff9a4a':'#ece3cc']].forEach(([a,v,c],i)=>{const x=rx0+8+i*(rw-12)/4;txt(g,a,x,5,i==3?'#ece3cc':c,10);txt(g,v,x+14,3,i==3?c:'#ece3cc')});
 // 民の上限のわけ：寝床の数と、国の格（里12・城20）の少ない方
 {const bd=S.beds(me),lim=S.limit(me),why=S.upT[me]>0?`城に上げ中 あと${Math.ceil(S.upT[me])}秒`:full?(bd<lim?'家が足りない':S.rank[me]?'城の上限':'城で20人まで'):'';
  txt(g,`上限${cap}（寝床${bd}・空き${Math.max(0,bd-S.people(me).length)}・${S.rank[me]?'城':'里'}${lim}）`+(why?' '+why:''),rx0+8,18,full||S.upT[me]>0?'#ffb08a':'#b8b0c8',10)}
 // 右上：夢の暦・手持ちの札・中断
 btn(G,g,'pause',W-50,4,46,28,'中断',{z:10});if((G.set.speed||1)!=1)txt(g,SPEED_NAME(G.set.speed),W-27,34,'#ffe08a',10,1,'#17131c');
 {const ord=S.opt.rules,nr=ord.length;const nc=S.cards[me].length,bx=W-54-nr*18;G.btn.push({id:'info',x:bx-4-nc*17,y:4,w:W-54-(bx-4-nc*17),h:30});
  ord.forEach((r,i)=>{const x=bx+i*18,cur=n&&(S.day-1)%nr==i;R(g,x,6,16,18,cur?'#ffe08a':'#0b080d');R(g,x+1,7,14,16,cur?'#3a2470':'#1d1b52');txt(g,RULES[r].short,x+8,8,'#ece3cc',10,1)});
  S.cards[me].forEach((c,i)=>card(g,bx-4-(nc-i)*17,6,c,1))}
 // 下の帯：働き手の札と隊の札4枚、技ボタン
 const y0=H-BAND;panel(g,-3,y0,W+6,BAND+3,'#8f7440');
 const selU=G.sel.map(i=>S.get(i)).filter(q=>q&&!q.dead),kinds=new Set(selU.map(q=>q.kind));
 const exact=S.squads[me].findIndex(a=>{const al=a.filter(i=>{const q=S.get(i);return q&&!q.dead});return al.length&&al.length==selU.length&&al.every(i=>G.sel.includes(i))});
 const skills=[];if(kinds.has('miko')&&n)skills.push('summon');if(selU.length)skills.push(exact>=0?'ungroup':'group');skills.push('stop');while(skills.length<3)skills.unshift(null);
 const bw=50,bx0=W-6-skills.length*(bw+4)+4,cw2=Math.min(88,Math.floor((bx0-10)/5)-4);
 {// 働き手（隊に入っていない素手の民）
  const wk=S.workers(me),idle=wk.filter(q=>!q.job&&!q.q.length).length,sl=S.u.filter(q=>q.team==me&&q.sleep).length,x=6,y=y0+5,w=cw2,h=BAND-10,on=wk.length&&wk.every(q=>G.sel.includes(q.id));G.btn.push({id:'workers',x,y,w,h});
  R(g,x,y,w,h,on?'#ffe08a':'#0b080d');R(g,x+1,y+1,w-2,h-2,on?'#5a3e1c':'#2a2a1c');R(g,x+1,y+1,w-2,1,'#5a5a36');txt(g,T.worker,x+5,y+2,'#ece3cc',10);txt(g,wk.length,x+w-5,y+2,'#ffe08a',12,2);
  if(n)txt(g,'夢の間は休む',x+5,y+20,'#8f8a70',10);else{const jc={};for(const q of wk)if(q.job)jc[q.job.t]=(jc[q.job.t]||0)+1;const L=[['field','畑'],['fish','漁'],['tree','木'],['quarry','石'],['build','建'],['fire','火']].filter(([k])=>jc[k]);txt(g,L.map(([k,a])=>a+jc[k]).join(' ')||'—',x+5,y+18,'#ece3cc',10);txt(g,(idle?'手空き'+idle:'')+(sl?' 寝込み'+sl:''),x+5,y+31,idle?'#ffe08a':'#b8b0c8',10)}}
 const sq=S.squads[me];
 for(let k=0;k<4;k++){const x=6+(k+1)*(cw2+4),y=y0+5,w=cw2,h=BAND-10;if(!sq[k]||!sq[k].length){R(g,x,y,w,h,'#0b080d');R(g,x+1,y+1,w-2,h-2,'#17131c');txt(g,k==0&&!sq.some(a=>a.length)?T.noSquad:'—',x+w/2,y+h/2-8,'#3a3450',k==0?10:12,1);continue}
  const ids=sq[k],L=ids.map(i=>S.get(i)).filter(q=>q&&(!q.dead||q.down||q.sleep)),alive=L.filter(q=>!q.dead),on=alive.length&&alive.every(q=>G.sel.includes(q.id)),part=!on&&alive.some(q=>G.sel.includes(q.id));G.btn.push({id:'card',k,x,y,w,h});
  R(g,x,y,w,h,on?'#ffe08a':part?'#8f7440':'#0b080d');R(g,x+1,y+1,w-2,h-2,on?'#5a3e1c':'#28203a');R(g,x+1,y+1,w-2,1,on?'#e9a83a':'#4a3f66');
  txt(g,T.squad(k),x+5,y+2,on?'#fff6d8':'#ece3cc',12);txt(g,alive.filter(q=>!q.beast).length,x+w-5,y+2,'#ffe08a',12,2);
  const step=Math.min(13,Math.floor((w-8)/Math.max(1,L.length)));L.forEach((q,i)=>{const bx=x+4+i*step,by=y+18;R(g,bx,by,12,12,q.dead?'#17131c':q.beast?'#54408c':'#1d1b52');if(!q.dead)R(g,bx,by+11,Math.max(1,Math.round(12*q.hp/q.mx)),1,'#7fd06a');txt(g,q.beast?KIND[q.kind].short:KIND[q.kind].name,bx+6,by-1,q.dead?'#3a3450':'#ece3cc',10,1);if(q.pray&&((G.t*4|0)&1))R(g,bx,by,12,1,'#ffe08a')});
  const hp=alive.reduce((a,q)=>a+q.hp,0),mx=L.reduce((a,q)=>a+q.mx,0)||1;R(g,x+4,y+h-6,w-8,3,'#17131c');R(g,x+4,y+h-6,Math.max(1,Math.round((w-8)*hp/mx)),3,'#7fd06a');
  const det=ids.filter(i=>G.det.has(i)&&S.get(i)&&!S.get(i).dead).length;if(det){R(g,x+w-22,y-6,20,11,'#0b080d');R(g,x+w-21,y-5,18,9,'#a02a2a');txt(g,'−'+det,x+w-12,y-7,'#fff6d8',10,1)}}
 skills.forEach((k,i)=>{const x=bx0+i*(bw+4),y=y0+5,h=BAND-10;if(!k){R(g,x,y,bw,h,'#0b080d');R(g,x+1,y+1,bw-2,h-2,'#17131c');return}
  if(k=='thrust'){const sp=selU.filter(q=>q.kind=='spear'),ready=sp.filter(q=>q.tcd<=0).length,cdm=Math.min(...sp.map(q=>Math.max(0,q.tcd)));btn(G,g,k,x,y,bw,h,SKILL.thrust.name,{sub:ready?ready+'人':Math.ceil(cdm)+'秒'});if(!ready)R(g,x+1,y+1,(bw-2)*clamp(cdm/SKILL.thrust.cd),2,'#e9a83a')}
  if(k=='guard'){const sh=selU.filter(q=>q.kind=='shield'),on=sh.every(q=>q.guard);btn(G,g,k,x,y,bw,h,SKILL.guard.name,{on,sub:on?'解く':sh.length+'人'})}
  if(k=='summon'){const why=S.canSummon(me,selU),pr=S.u.find(q=>q.team==me&&q.pray);btn(G,g,k,x,y,bw,h,SKILL.summon.name,{dis:!!why&&!pr,on:!!pr,sub:pr?'祈り中':why?(why=='雫が足りない'?KIND.maw.cost+T.drops:why.startsWith('巫が')?'巫'+S.mikoNeed(me)+'人':'2体まで'):KIND.maw.cost+T.drops});if(pr){const k2=1-(pr.pray.end-S.tick)/(KIND.maw.pray*TICK);R(g,x+1,y+1,(bw-2)*clamp(k2),2,'#ffe08a')}}
  if(k=='group'){const free=S.squads[me].some(a=>!a.length)||S.squads[me].length<SQUAD_MAX.count;btn(G,g,k,x,y,bw,h,T.group,{dis:!free,sub:free?Math.min(selU.filter(q=>!q.beast).length,SQUAD_MAX.size)+'人':'4隊まで',z:10})}
  if(k=='ungroup')btn(G,g,k,x,y,bw,h,T.ungroup,{sub:T.squad(exact),z:10});
  if(k=='stop')btn(G,g,k,x,y,bw,h,SKILL.stop.name,{dis:!selU.length})});
 // 左：種類ごとに画面内を全部選ぶ
 const mine=S.u.filter(q=>q.team==me&&!q.dead),ks=['all',...['bare','spear','shield','bow','miko','maw'].filter(k=>mine.some(q=>q.kind==k))],th=P?Math.min(34,Math.floor((H-BAND-TOP-60)/ks.length)-4):Math.min(28,Math.floor((H-BAND-mh-56)/ks.length)-3),rx=mx0+mw+14,rw2=W-rx-4,tw=P?Math.floor((rw2-6)/2):44;
 ks.forEach((k,i)=>{const y=P?TOP+40+i*(th+4):y0-6-(ks.length-i)*(th+3),tx=P?rx:4,cnt=k=='all'?mine.length:mine.filter(q=>q.kind==k).length,on=selU.length&&selU.every(q=>k=='all'||q.kind==k)&&selU.length==cnt;btn(G,g,'type',tx,y,tw,th,k=='all'?T.all:KIND[k].short||KIND[k].name,{k,on,z:k=='all'?10:12});txt(g,cnt,tx+tw,y+2,on?'#fff6d8':'#8f7440',10,2)});
 // 建てる（昼だけ）。選ぶと、置く場所の影が出る。地面を押すかずらすと影が動き、「建てる」ボタンだけで決まる
 if(!n&&S.phase=='day'){
  if(!G.place&&!G.bmenu&&(!G.sel.length||P))btn(G,g,'build',P?rx:54,P?TOP+6:y0-32,P?rw2:62,28,'建てる',{z:12});
  {const bare=selU.filter(q=>q.team==me&&q.kind=='bare'&&!q.beast);if(bare.length&&!G.armB&&!G.place&&!G.bmenu&&S.phase=='day'&&!G.set.watch){const all=bare.every(q=>q.awake);btn(G,g,'awake',P?rx+tw+6:54,P?TOP+40:y0-32,P?tw:96,P?th:28,all?'夢は家で眠る':'夢でも起こす',{on:all,z:10,sub:bare.length+'人'})}}
  if(G.bmenu&&!G.place){const L=BUILD_MENU.concat(S.perk(me).wall?['wall']:[]).concat(S.hearth(me)||S.b.some(b=>b.team==me&&b.k=='hearth'&&!b.dead)?[]:['hearth']);const n1=L.length+1,cols=Math.min(n1,Math.max(4,Math.floor((W-64)/68))),rows=Math.ceil(n1/cols),bw2=Math.min(70,Math.floor((W-64)/cols)-4),py=y0-8-rows*38;panel(g,50,py,cols*(bw2+4)+8,rows*38+4,'#8f7440');
   L.forEach((k,i)=>{const D=BUILD[k],ok=R0.mat>=D.mat&&(!D.drop||R0.drop>=D.drop);btn(G,g,'bk',56+(i%cols)*(bw2+4),py+4+Math.floor(i/cols)*38,bw2,34,nm(k),{k,dis:!ok,sub:T.res.mat+D.mat+(D.drop?' '+T.res.drop+D.drop:''),z:nm(k).length>3?10:12})});btn(G,g,'bmenuoff',56+(L.length%cols)*(bw2+4),py+4+Math.floor(L.length/cols)*38,bw2,34,'やめる',{z:10})}
  if(G.place){const P=G.place,D=BUILD[P.k];panel(g,50,y0-44,300,42,'#8f7440');txt(g,nm(P.k)+'　'+T.res.mat+D.mat,60,y0-40,'#ffe08a',12);txt(g,P.u==null?'置く場所の地面を押す':P.why||'場所は地面を押すかずらして決め、「建てる」で決まる',60,y0-24,P.why?'#ff8a70':'#ece3cc',10);
   btn(G,g,'placeok',230,y0-40,58,34,'建てる',{dis:P.u==null||!!P.why,on:P.u!=null&&!P.why,z:12});btn(G,g,'placeno',292,y0-40,54,34,'やめる',{z:10})}}
 // 持ち替え（武器庫・社を押したとき）
 if(G.armB){const B=S.get(G.armB);if(!B||B.dead||S.phase=='morning')G.armB=0;else{const ks2=Object.keys(ARM).filter(k=>(ARM[k].at==B.k||k=='bare')&&S.canKind(me,k));const bw2=60;const pw=ks2.length*(bw2+4)+70;panel(g,W/2-pw/2,y0-50,pw,46,'#8f7440');txt(g,nm(B.k)+'で持ち替え（'+selU.filter(q=>!q.beast).length+'人・4秒）',W/2-pw/2+8,y0-47,'#ffe08a',10);
   ks2.forEach((k,i)=>btn(G,g,'arm',W/2-pw/2+8+i*(bw2+4),y0-34,bw2,28,KIND[k].name,{k,sub:ARM[k].mat?T.res.mat+ARM[k].mat:'ただ',z:12}));btn(G,g,'armno',W/2+pw/2-60,y0-34,52,28,'やめる',{z:10})}}
 // 説明の札（何も選んでいないときに建物・敵の民を押す）
 if(G.selB&&!G.armB){const B=S.get(G.selB);if(!B||B.dead)G.selB=0;else{const pw=Math.min(W-130,380),cs=B.team==me&&B.k=='hearth'&&!S.rank[me],px=W/2-pw/2,py=(P?TOP:y0)-6-66-(cs?28:0);G.btn.push({id:'selBoff',x:px,y:py,w:pw,h:66});infoCard(g,G,B,px,py,pw,66);
   if(B.team==me&&B.k=='dojo'&&B.done){const why=S.canTrain(me),lv=S.lvl[me];panel(g,px,py-28,pw,28,'#8f7440');btn(G,g,'train',px+6,py-25,200,22,S.trainT[me]>0?`鍛えている（あと${Math.ceil(S.trainT[me])}秒）`:lv>=TRAIN.max?'鍛えきった':`鍛える ${lv+1}段目 ${T.res.mat}${TRAIN.mat[lv]}`,{on:!why,z:10});txt(g,`鍛え ${lv}段：持ち替えた兵の力+${Math.round(lv*TRAIN.atk*100)}%`,px+214,py-20,'#b8b0c8',10)}
   if(cs){const why=S.canCastle(me);panel(g,px,py+66,pw,28,'#8f7440');btn(G,g,'castle',px+6,py+69,200,22,S.upT[me]>0?`城に上げ中（あと${Math.ceil(S.upT[me])}秒）`:`城に上げる 食${CASTLE.food}・材${CASTLE.mat}`,{on:!why,z:10});txt(g,'城：民'+CASTLE.cap+'人まで',px+214,py+74,'#b8b0c8',10)}}}
 if(G.infoU&&!G.sel.length){const q=S.get(G.infoU);if(!q||q.gone||q.dead&&!q.down&&!q.sleep)G.infoU=0;else{const pw=Math.min(W-130,380),px=W/2-pw/2,py=(P?TOP:y0)-72;G.btn.push({id:'infoUoff',x:px,y:py,w:pw,h:66});infoCard(g,G,q,px,py,pw,66)}}
 // 選んでいる間の帯
 if(G.sel.length&&!G.armB&&!G.place)selStrip(g,G,54,y0-40,bx0-60);
 // 範囲選択の四角
 if(G.box){const b=G.box,x0=Math.min(b.x0,b.x1),x1=Math.max(b.x0,b.x1),y0b=Math.min(b.y0,b.y1),y1b=Math.max(b.y0,b.y1);pline(g,[x0,y0b],[x1,y0b],'#9ff0c8',3,(G.t*10)|0);pline(g,[x0,y1b],[x1,y1b],'#9ff0c8',3,(G.t*10)|0);pline(g,[x0,y0b],[x0,y1b],'#9ff0c8',3,(G.t*10)|0);pline(g,[x1,y0b],[x1,y1b],'#9ff0c8',3,(G.t*10)|0);g.globalAlpha=.12;R(g,x0,y0b,x1-x0,y1b-y0b,'#9ff0c8');g.globalAlpha=1}
 // 日暮れ：隊を並べる
 if(S.dusk&&((G.t*2|0)&1||S.left>12))txt(g,T.dusk+'　隊を並べる（夢はいまの場所から始まり、朝もここへ戻る）',W/2,34,'#ffb070',10,1,'#17131c');
 // 夜の入り：今夜の決まりと、札を選ぶ
 const choosing=!G.tr&&n&&!S.picked[me]&&S.offer[me].length&&!S.cmds.some(c=>c.t=='card'&&c.team==me);
 if(choosing){const cw3=CARD_W,gap=8,tw3=3*cw3+2*gap,x0=Math.round(W/2-tw3/2),yy=34;panel(g,x0-10,yy-8,tw3+20,CARD_H+58,'#6377bd');
  txt(g,S.rule?'今夜の'+T.night+'：'+RULES[S.rule].name:'今夜の'+T.night,W/2,yy-3,'#fbf4e4',12,1);txt(g,S.rule?RULES[S.rule].desc:'',W/2,yy+13,'#b8b0c8',10,1);
  S.offer[me].forEach((id,i)=>{const x=x0+i*(cw3+gap);card(g,x,yy+30,id,0,false);G.btn.push({id:'pickcard',card:id,x,y:yy+30,w:cw3,h:CARD_H})});
  const shr=S.b.some(b=>b.team==me&&b.k=='shrine'&&b.done&&!b.dead);if(shr){btn(G,g,'reroll',x0+tw3-120,yy+30+CARD_H+1,120,20,`引き直す 雫${DROPS.reroll}`,{on:R0.drop>=DROPS.reroll,z:10});txt(g,T.pickNote,x0+(tw3-130)/2,yy+30+CARD_H+5,'#ffe08a',10,1)}else
  txt(g,T.pickNote,W/2,yy+30+CARD_H+5,'#ffe08a',10,1)}
 else if(n&&S.rule&&S.time<4){const a=clamp((4-S.time)/1);g.globalAlpha=a;txt(g,RULES[S.rule].name,W/2,46,'#fbf4e4',12,1,'#17131c',2);txt(g,RULES[S.rule].desc,W/2,76,'#ece3cc',10,1,'#17131c');g.globalAlpha=1}
 if(G.info&&!choosing){const L=S.cards[me],pw=Math.min(W-20,360),tr=S.opt.rules.length?S.opt.rules[(S.day-1)%S.opt.rules.length]:'',ph=56+L.length*30,x=W-pw-6,y=40;panel(g,x,y,pw,ph,'#6377bd');G.btn.push({id:'info',x,y,w:pw,h:ph});
  txt(g,tr?'今夜の'+T.night+'：'+RULES[tr].name:'今夜の決まりなし',x+12,y+10,'#ffe08a',12);if(tr)txt(g,RULES[tr].desc,x+12,y+28,'#ece3cc',10);
  L.forEach((c,i)=>{const C2=CARDS[c],rw=C2.rows;card(g,x+12,y+48+i*30,c,1);txt(g,C2.name+'　'+rw[0][1],x+34,y+47+i*30,'#ffe08a',10);txt(g,rw[2].slice(1).join(' '),x+34,y+60+i*30,'#ece3cc',10)})}
 if(!choosing)tutPanel(g,G);
 // 観戦：それぞれのCPUの作戦と、いま使っている手（新しい順に3つ）を右上の札に出す
 if(G.set.watch&&G.cpu0){const PN={rush:'速攻',boom:'内政',harass:'嫌がらせ',turtle:'守り'},pn=c=>(PN[c.plan]||'決めない（その場の判断）')+(c.plan2?'＋'+PN[c.plan2]:'');const AN={race:'灯りの家を狙う',blocker:'道をふさぐ敵を倒す',weakSwitch:'弱った敵へ乗り換え',litDefend:'灯りの家を守る',readOpp:'守りを2人残す',preserve:'兵を逃がして温存',wait:'自陣で待ち構え',beastFront:'生き物を先頭に',guard:'盾を構える',raidWork:'働き手を狩る',rushRaid:'昼に攻め込む',raidBack:'狩りから引き上げ',hearthDef:'守り火で迎え撃つ',advance:'前へ出て並ぶ',summon:'召喚',flank:'回り込む',castleRush:'城のため蓄える',gather:'炉に集まって当たる',focus:'全員で1人に当たる',ambushWait:'家の横に伏せる',ambush:'取りついた敵の背中を突く',awakeUse:'民を起こしておく',tower:'見張り櫓を建てる',choke:'門と堀で道をしぼる',towerFirst:'櫓から壊す',towerFight:'櫓の下で戦う',dojo:'鍛錬場を建てる',train:'民を鍛える'};
  const pw=176,px=W-pw-4;[[G.cpu0,0,'手前'],[G.cpu,1,'奥']].forEach(([c,tm,lab],k)=>{const py=40+k*82;panel(g,px,py,pw,78,tm?'#6377bd':'#e9a83a');
   txt(g,lab+'　'+T.worlds[S.worlds[tm]].name,px+8,py+5,tm?'#a9b8ff':'#ffd27a',10);txt(g,'作戦 '+pn(c),px+8,py+19,'#fff6d8',12);
   const A=(c.acts||[]).slice(0,3);if(!A.length)txt(g,'まだ手を打っていない',px+8,py+39,'#8a8298',10);A.forEach((a,i)=>{const age=(S.tick-a.t)/TICK;txt(g,(i?'・':'▶')+(AN[a.id]||a.id),px+8,py+37+i*13,age<4?'#ffe08a':age<20?'#d8d0e8':'#8a8298',10)})})}
 for(const f of G.ui.fx)if(f.k=='note'){const a=G.t-f.t;if(a>2)continue;g.globalAlpha=clamp(2-a);txt(g,f.s,W/2,(P?TOP:y0)-62,f.c||'#fff6d8',12,1,'#17131c');g.globalAlpha=1}
 if(G.ui.hint>0&&!choosing&&!G.place&&!G.bmenu&&!G.armB&&!G.selB&&!G.sel.length&&!G.infoU){const a=clamp(G.ui.hint);g.globalAlpha=a;txt(g,G.sel.length?T.hint.sel:n?T.hint.none:T.hint.day,W/2,(P?TOP:y0)-16,'#fff6d8',10,1,'#17131c');g.globalAlpha=1}
}
// ── 画面いっぱいの窓（はじめ・世界選び・中断・朝・結果） ──
function dim(g,G,a=.6){g.globalAlpha=a;R(g,0,0,G.LW,G.LH,'#06040e');g.globalAlpha=1}
const CPU_NAME={idle:'放置',easy:'かんたん',normal:'ふつう',hard:'むずかしい'};

// 手ほどき：最初の3日の、その日にやることの一覧（できたら ✓）。画面右、上の帯の下
const TUT={
 d1:[['家を1軒建てる（建てる→家）',(S,m,c)=>c('house')>2],['武器庫を建てる',(S,m,c)=>c('armory')>0],['民2人に槍か弓を持たせる（民を選んで武器庫）',(S,m)=>S.u.filter(q=>q.team==m&&!q.gone&&(q.kind=='spear'||q.kind=='bow')).length>=2],['武器の民で隊を作る（選んで「隊にする」）',(S,m)=>S.squads[m].some(a=>a.length)]],
 n1:[['札を1枚選ぶ',(S,m)=>!!S.picked[m]],['敵を1人倒す（隊を選んで敵をタップ）',(S,m)=>S.stats[m].kill>0],['灯りの家（眠り手のいる家）を守る',null]],
 d2:[['畑を1枚増やす',(S,m,c)=>c('field')>2],['隊を4人以上にする',(S,m)=>S.squads[m].some(a=>a.length>=4)],['炉のそばは守り火で武器のない民が安全',null]],
 n2:[['光る場所（月が落ちる）から離れる',null],['敵の家を1軒壊す',(S,m)=>S.stats[m].bkill>0]],
 d3:[['社を建てる',(S,m,c)=>c('shrine')>0],['民3人を巫にする（民を選んで社）',(S,m)=>S.u.filter(q=>q.team==m&&!q.gone&&q.kind=='miko').length>=3]],
 n3:[['巫3人で召喚する（巫を選んで「召喚」）',(S,m)=>S.beasts[m]>0||S.stats[m].summon>0],['敵の炉を攻める',(S,m)=>{const h=S.hearth(1-m);return !h||h.hp<h.mx}]]};
function tutPanel(g,G){const S=G.S,m=G.me;if(!G.set.tut||S.day>3||G.mode!='play')return;const key=(S.phase=='night'?'n':'d')+S.day,L=TUT[key];if(!L)return;
 const c=k=>S.b.filter(b=>b.team==m&&b.k==k&&!b.dead&&b.done).length,W=G.LW,w=Math.min(300,W*.4),x=W-w-4,y=48,h=18+L.length*14;g.globalAlpha=.88;panel(g,x,y,w,h,'#8fd0d6');g.globalAlpha=1;
 txt(g,`手ほどき ${S.day}日目の${S.phase=='night'?'夢':'昼'}`,x+6,y+3,'#8fd0d6',10);
 L.forEach(([s,f],i)=>{const ok=f&&f(S,m,c);txt(g,(f?(ok?'✓ ':'○ '):'・ ')+s,x+6,y+16+i*14,ok?'#9ff0c8':'#ece3cc',10)})}
const OPT=[
 ['cpu','相手',[['easy','かんたん'],['normal','ふつう'],['hard','むずかしい'],['idle','放置（動かない）']]],
 ['rules','夢の決まり',[[1,'あり（3つを順に）'],[0,'なし']]],
 ['speed','進む速さ',[[1,'等倍'],[1.5,'1.5倍'],[2,'2倍'],[3,'3倍']]],
];
const SPEED_NAME=s=>({1:'等倍',1.5:'1.5倍',2:'2倍',3:'3倍'})[s]||'等倍';
function titleScreen(g,G){dim(g,G,.55);const W=G.LW,H=G.LH,pw=Math.min(W-16,440),ph=Math.min(H-8,G.help?H-8:300),x=(W-pw)/2,y=(H-ph)/2;panel(g,x,y,pw,ph,'#6377bd');
 txt(g,T.title,W/2,y+8,'#fbf4e4',12,1,'#17131c',2);txt(g,T.sub,W/2,y+38,'#8fd0d6',10,1);
 if(G.help){const L=[['昼（90秒）','働き手は自分で採る。「建てる」で家・畑・武器庫・社・柵'],['持ち替え','民を選んで武器庫を押す（槍・盾・弓）。社なら巫。武器を持つと働かない'],['日暮れ','昼の最後の10秒。夢はいまの場所から始まり、朝もここへ戻る'],['夢（60秒）','札を3枚から1枚。隊を動かして攻める・守る。建物に4倍効く'],['朝','夢で壊れた建物は崩れ、傷は半分残る。夢で倒れた民は寝込む'],['選ぶ・隊','民を押す・長押しで囲む・左の列で種類ごと。「隊にする」は4隊×5人'],['動かす・攻める','地面・敵・敵の建物を押す。命じると選択が外れる。盾は破る、弓は火矢'],['滅ぶ','民がいなくなるか、炉を失って次の日暮れまでに建て直せない'],['悪夢の浸食','5日目の朝から炉が毎朝25%削れる。8日目の朝は民の多い国の勝ち'],['強くなる所','横から1.5倍、背中から2倍、高い所から1.25倍']];
  L.forEach((r,i)=>{txt(g,r[0],x+12,y+56+i*22,'#ffe08a',10);txt(g,r[1],x+92,y+56+i*22,'#ece3cc',10)});btn(G,g,'helpoff',W/2-50,y+ph-36,100,30,'もどる');return}
 OPT.forEach(([k,lab,vals],i)=>{const yy=y+56+i*30,cur=vals.findIndex(v=>v[0]===G.set[k]);txt(g,lab,x+20,yy+5,'#b8b0c8',12);btn(G,g,'opt',x+120,yy,pw-140,25,vals[Math.max(0,cur)][1],{k})});
 const sv=G.saved;if(sv){btn(G,g,'start',W/2-170,y+150,160,38,'新しく始める',{});btn(G,g,'cont',W/2+10,y+150,160,38,'続きから',{on:1,sub:T.dayNo(sv.day+1)+'の朝・'+(CPU_NAME[sv.set.cpu]||'')})}else{btn(G,g,'tut',W/2-200,y+150,124,38,'手ほどき（3日）',{sub:'和対和・かんたん'});btn(G,g,'start',W/2-62,y+150,124,38,'世界を選ぶ',{on:1});btn(G,g,'watch',W/2+76,y+150,124,38,'観戦',{sub:'CPU同士'})}
 const r=G.rec,rs=['easy','normal','hard'].map(k=>CPU_NAME[k]+' '+(r[k]||[0,0])[0]+'勝'+(r[k]||[0,0])[1]+'敗').join('　');txt(g,'これまで　'+rs,W/2,y+206,'#b8b0c8',10,1);
 if(G.loading)txt(g,'続きを読み込んでいます…',W/2,y+226,'#ffe08a',10,1);
 btn(G,g,'help',x+14,y+ph-38,110,30,'遊び方を見る');btn(G,g,'zukan',W/2-55,y+ph-38,110,30,'図鑑');btn(G,g,'full',x+pw-124,y+ph-38,110,30,G.isFull?'全画面を解く':'全画面にする')}
// 幅で折り返す（字ごと）
function wrapT(s,w,z=10){const out=[];let cur='';for(const ch of s){if(tw(cur+ch,z)>w&&cur){out.push(cur);cur=ch.trim()}else cur+=ch}if(cur)out.push(cur);return out}
// 世界を選ぶ。地図は相手の世界になる
function worldScreen(g,G){dim(g,G,.6);const W=G.LW,H=G.LH,pw=Math.min(W-12,620),ph=Math.min(H-8,330),x=(W-pw)/2,y=(H-ph)/2;panel(g,x,y,pw,ph,'#8f7440');
 txt(g,'自分の世界を選ぶ',W/2,y+8,'#fbf4e4',12,1);txt(g,'地図は相手の世界になる。民・建物・召喚する生き物は自分の世界の姿',W/2,y+26,'#b8b0c8',10,1);
 const cw=Math.floor((pw-30)/4)-6;WORLD_IDS.forEach((w,i)=>{const X=x+15+i*(cw+8),Y=y+46,h=176,D=WORLDS[w],Tw=T.worlds[w],on=G.set.world==w,ok=D.ready;
  R(g,X-2,Y-2,cw+4,h+4,on?'#ffe08a':'#0b080d');R(g,X,Y,cw,h,ok?'#28203a':'#1a1622');if(ok)G.btn.push({id:'world',k:w,x:X,y:Y,w:cw,h});
  // 小さな見本：その世界の家と民
  if(ok){const hs=WS[w].house,im=(Array.isArray(hs.spr)?hs.spr[0]:hs.spr).im[0];g.drawImage(im,X+cw/2-32,Y+6);const P=w=='wa'?'':w+'_';for(const[k,dx]of[['1_0_0_idle_0',-18],['2_0_0_idle_0',0],['3_0_0_idle_0',18]]){const o=PSPR[P+k];if(o)g.drawImage(o.im[0],X+cw/2+dx-15,Y+44)}}
  else{txt(g,'絵はつぎの試作',X+cw/2,Y+40,'#5a5468',10,1)}
  txt(g,Tw.name,X+cw/2,Y+82,ok?'#ffe08a':'#5a5468',12,1);
  const lines=[Tw.perk,'札：'+CARDS[D.card].name,'兵：'+D.kinds.filter(k=>k!='bare').map(k=>KIND[k].name).join('・')];let yy=Y+100;for(const l of lines){for(const sl of wrapT(l,cw-12)){txt(g,sl,X+6,yy,ok?'#ece3cc':'#5a5468',10);yy+=13}yy+=2}});
 const fy=y+232;txt(g,'相手の世界',x+20,fy+6,'#b8b0c8',12);[['any','おまかせ'],...WORLD_IDS.filter(w=>WORLDS[w].ready).map(w=>[w,T.worlds[w].name])].forEach(([k,l],i)=>btn(G,g,'foe',x+110+i*96,fy,90,28,l,{k,on:G.set.foe==k,z:10}));
 btn(G,g,'go',W/2-80,y+ph-42,160,36,'試合を始める',{on:1});btn(G,g,'title',x+12,y+ph-40,80,30,'もどる',{z:10})}
function pauseScreen(g,G){dim(g,G);const W=G.LW,H=G.LH,pw=240,ph=204,x=(W-pw)/2,y=(H-ph)/2;panel(g,x,y,pw,ph,'#6377bd');txt(g,'中断中',W/2,y+12,'#fbf4e4',12,1);txt(g,'両国の時計は止まっています',W/2,y+32,'#b8b0c8',10,1);
 btn(G,g,'resume',x+20,y+56,pw-40,32,'続ける',{on:1});btn(G,g,'retry',x+20,y+94,pw/2-24,30,'やり直す');btn(G,g,'title',W/2+4,y+94,pw/2-24,30,'はじめへ');btn(G,g,'zukan',x+20,y+130,pw-40,28,'図鑑（民・兵・建物の説明）');btn(G,g,'opt',x+20,y+164,pw-40,28,'進む速さ　'+SPEED_NAME(G.set.speed),{k:'speed'})}
const headOf=(w,me)=>w==me?'勝ち':w<0?'引き分け':'負け';
// 朝：正夢で返ってきたもの
function morningScreen(g,G){dim(g,G,.55);const S=G.S,me=G.me,W=G.LW,H=G.LH,h=S.hist[S.hist.length-1];if(!h)return;const st=h.stats[me],sm=h.sum;
 const lostTxt=a=>a.length?Object.entries(a.reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{})).map(([k,c])=>nm(k)+(c>1?c:'')).join('・'):'なし';
 const rows=[['崩れた建物',T.ally+' '+lostTxt(sm[me].lost),T.enemy+' '+lostTxt(sm[1-me].lost)],['寝込む'+T.people,T.ally+' '+sm[me].sleep+'人',T.enemy+' '+sm[1-me].sleep+'人'],['死んだ'+T.people,T.ally+' '+sm[me].died+'人',T.enemy+' '+sm[1-me].died+'人'],...((sm[me].homeless||sm[1-me].homeless)?[['寝床のない'+T.people,T.ally+' '+(sm[me].homeless||0)+'人',T.enemy+' '+(sm[1-me].homeless||0)+'人']]:[]),['倒した'+T.enemy,st.kill+'人','壊した建物 '+st.bkill],['通った道',h.route[me]?T.routes[h.route[me]]:'—',''],['選んだ札',h.card[me]?CARDS[h.card[me]].name:'—','']];
 const nd=S.day+1,er=nd>=EROSION.from?`悪夢の浸食：両国の炉が ${Math.round(Math.min(1,(nd-EROSION.from+1)*EROSION.step)*100)}% 削れた（毎朝25%ずつ、8日目の朝に尽きる）`:nd==EROSION.from-1?'明日の朝から悪夢の浸食。両国の炉が毎朝25%ずつ削れる':'';
 const pw=Math.min(W-16,460),ph=124+rows.length*20+(er?16:0),x=(W-pw)/2,y=Math.max(4,(H-ph)/2);panel(g,x,y,pw,ph,'#e9a83a');
 txt(g,T.dawn(h.day),W/2,y+8,'#8fd0d6',10,1);txt(g,'正夢：夢で壊れた物は崩れ、傷は半分残る',W/2,y+22,'#ffe08a',12,1);
 rows.forEach((r,i)=>{txt(g,r[0],x+16,y+50+i*20,'#b8b0c8',10);txt(g,r[1],x+120,y+49+i*20,'#ece3cc',10);txt(g,r[2],x+pw-16,y+49+i*20,'#ece3cc',10,2)});
 const nr=S.opt.rules.length?S.opt.rules[S.day%S.opt.rules.length]:'',ny=y+56+rows.length*20;txt(g,`今夜の${T.night}：${nr?RULES[nr].name:'決まりなし'}　　${T.people} ${S.people(me).length} 対 ${S.people(1-me).length}`,W/2,ny,'#ffe08a',10,1);if(er)txt(g,er,W/2,ny+16,nd>=EROSION.from?'#ff9a7a':'#c0b0d8',10,1);
 btn(G,g,'day',W/2-80,y+ph-38,160,30,T.dayNo(S.day+1)+'の昼へ',{on:1})}
function overScreen(g,G){if(G.ovTab==1)return trendScreen(g,G);dim(g,G,.62);const S=G.S,me=G.me,W=G.LW,H=G.LH,o=S.over,n=S.hist.length,pw=Math.min(W-16,480),ph=Math.min(H-8,150+n*30),x=(W-pw)/2,y=(H-ph)/2,win=o.win;
 panel(g,x,y,pw,ph,win==me?'#e9a83a':'#6377bd');txt(g,headOf(win,me),W/2,y+8,win==me?'#ffe08a':'#ece3cc',12,1,'#17131c',2);
 const why=o.why=='fall'?(win==me?T.enemy+'の国が滅んだ':win<0?'両国が同時に滅んだ':T.ally+'の国が滅んだ'):o.why=='erosion'?'8日目の朝、悪夢の浸食で両国の炉が尽きた（民の多い国の勝ち）':'';txt(g,why+`　${T.dayNo(o.day)}　${T.people} ${S.people(me).length} 対 ${S.people(1-me).length}`,W/2,y+40,'#b8b0c8',10,1);
 S.hist.forEach((h,i)=>{const yy=y+58+i*30;if(yy>y+ph-70)return;R(g,x+12,yy-2,pw-24,27,'#17131c');txt(g,KAN[h.day]+'夜',x+20,yy+2,'#8fd0d6',10);txt(g,h.rule?RULES[h.rule].name:'決まりなし',x+52,yy+2,'#ece3cc',10);
  txt(g,`倒した ${h.stats[me].kill}　壊した ${h.stats[me].bkill}　崩れた ${h.sum[me].lost.length}　道 ${h.route[me]?T.routes[h.route[me]]:'—'}`,x+150,yy+2,'#b8b0c8',10);txt(g,`札 ${h.card[me]?CARDS[h.card[me]].name:'—'}`,x+20,yy+13,'#8f8a70',10)});
 btn(G,g,'retry',x+20,y+ph-40,(pw-52)/3,32,'もう一度',{on:1});btn(G,g,'ovtab',x+26+(pw-52)/3,y+ph-40,(pw-52)/3,32,'推移のグラフ',{k:1});btn(G,g,'title',x+32+2*(pw-52)/3,y+ph-40,(pw-52)/3,32,'設定へ')}
// 試合後：時間ごとの推移を折れ線で両国くらべる
const TREND=[['民',0],['兵',1],['食',2],['材',3],['雫',4],['建物',5],['召喚',6]];
function trendScreen(g,G){dim(g,G,.72);const S=G.S,me=G.me,W=G.LW,H=G.LH,pw=Math.min(W-12,640),ph=Math.min(H-8,330),x=(W-pw)/2,y=(H-ph)/2,D=S.trend,m=G.ovM||0,k=TREND[m][1];
 panel(g,x,y,pw,ph,'#6377bd');txt(g,'推移　'+TREND[m][0],x+12,y+8,'#fbf4e4',12);
 const ca='#e9a83a',cb='#6fa0e8';const lab=t=>G.set.watch?T.worlds[S.worlds[t]].name+'（'+(t?'後手':'先手')+'）':(t==me?T.ally:T.enemy)+'（'+T.worlds[S.worlds[t]].name+'）';R(g,x+pw-200,y+14,14,3,ca);txt(g,lab(me),x+pw-182,y+9,ca,10);R(g,x+pw-200,y+28,14,3,cb);txt(g,lab(1-me),x+pw-182,y+23,cb,10);
 const bw=Math.min(64,(pw-24)/TREND.length-4);TREND.forEach(([lab],i)=>btn(G,g,'ovm',x+12+i*(bw+4),y+40,bw,24,lab,{k:i,on:i==m,z:10}));
 const gx=x+38,gy=y+74,gw=pw-52,gh=ph-128;R(g,gx,gy,gw,gh,'#0b080d');
 if(D.length<2){txt(g,'記録がありません',gx+gw/2,gy+gh/2,'#b8b0c8',10,1)}else{
  const t0=D[0].t,t1=D[D.length-1].t,sx=t=>gx+(t-t0)/Math.max(1,t1-t0)*gw;let mx=1;for(const d of D)mx=Math.max(mx,d.v[0][k],d.v[1][k]);mx=niceMax(mx);if(mx<40)mx=Math.ceil(mx/4)*4;const sy=v=>gy+gh-v/mx*(gh-4);
  for(let i=0;i<D.length-1;i++)if(D[i].n){const a=Math.floor(sx(D[i].t)),b=Math.ceil(sx(D[i+1].t));R(g,a,gy,Math.max(1,b-a),gh,'#1d1834')}
  for(let j=1;j<4;j++){const v=mx*j/4,yy=Math.round(sy(v));R(g,gx,yy,gw,1,'#2a2432');txt(g,Math.round(v),gx-4,yy-5,'#8f8a70',10,2)}txt(g,0,gx-4,gy+gh-8,'#8f8a70',10,2);
  let pd=D[0].day;for(const d of D)if(d.day!=pd){pd=d.day;const xx=Math.round(sx(d.t));R(g,xx,gy,1,gh,'#3e3550');txt(g,KAN[d.day]+'日',xx+2,gy+gh+3,'#8fd0d6',10)}txt(g,KAN[D[0].day]+'日',gx+2,gy+gh+3,'#8fd0d6',10);
  for(const[t,c]of[[1-me,cb],[me,ca]]){g.strokeStyle=c;g.lineWidth=2;g.beginPath();D.forEach((d,i)=>{const X=sx(d.t),Y=sy(d.v[t][k]);i?g.lineTo(X,Y):g.moveTo(X,Y)});g.stroke()}
  const L=D[D.length-1].v;txt(g,`終わり　${lab(me)} ${L[me][k]}　${lab(1-me)} ${L[1-me][k]}　（暗い帯は夢）`,gx,gy+gh+16,'#b8b0c8',10)}
 btn(G,g,'ovtab',x+pw-128,y+ph-34,116,28,'夜ごとにもどる',{k:0})}
function niceMax(v){const p=Math.pow(10,Math.floor(Math.log10(v))),f=v/p;return(f<=1?1:f<=2?2:f<=5?5:10)*p}
