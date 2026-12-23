// 戦場の描画（世界の座標で描く）。命令の印、向きと高さの印、火花もここ
const COL={sel:'#9ff0c8',back:'#ff4a3a',flag:'#ffe08a',path:'#ffe08a',foot:'#c9f7a0',tgt:'#ff5a3c',ghost:'#9ff0c8'};
function unitPos(q,al){if(q.pu===undefined)return[q.u,q.v];return[lerp(q.pu,q.u,al),lerp(q.pv,q.v,al)]}
function drawWorld(g,G){const S=G.S,M=S.M,cam=G.cam,n=S.phase=='night'?1:0,t=G.t,al=G.alpha;C=PALW[M.world][n];NT=n;
 g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
 if(!n){// 昼の空（地図の世界の色）
  R(g,0,0,G.LW,G.LH,({kikai:'#5e6670',hari:'#9fd4e6',kumo:'#7aaee8'})[M.world]||'#6f8f8a');for(let i=0;i<40;i++){const x=((hash(i)*1400-cam.x*.2)%(G.LW+60)+G.LW+60)%(G.LW+60)-30,y=((hash(i,1)*900-cam.y*.2)%(G.LH+40)+G.LH+40)%(G.LH+40)-20;R(g,x,y,18+hash(i,2)*30|0,3,M.world=='kikai'?'#727a84':'#86a39c')}}
 else{R(g,0,0,G.LW,G.LH,'#0a0720');
 for(let i=0;i<150;i++){const x=((hash(i)*1400-cam.x*.25)%(G.LW+20)+G.LW+20)%(G.LW+20)-10,y=((hash(i,1)*900-cam.y*.25)%(G.LH+20)+G.LH+20)%(G.LH+20)-10,tw=Math.sin(t*1.7+i)>.8;R(g,x,y,hash(i,2)>.92?2:1,1,tw?'#fbf4e4':hash(i,3)>.5?'#3f4b9c':'#6377bd')}
 g.drawImage(VW.moon,Math.round(G.LW-150-cam.x*.06),Math.round(34-cam.y*.06));}
 g.setTransform(cam.z,0,0,cam.z,Math.round(-cam.x*cam.z),Math.round(-cam.y*cam.z));
 g.drawImage(VW.terr[n],0,0);
 // 水のきらめき
 for(let v=0;v<M.N;v++)for(let u=0;u<M.N;u++){if(M.T[M.ix(u,v)]!=TY.water)continue;for(let i=0;i<2;i++){const k=(t*.35+hash(u,v,i))%1,p=P2(M,u+hash(u,v,i+3),v+k,.4),w=k<.2||k>.8?2:4;R(g,p[0]-w/2,p[1],w,1,i?C.a[3]:C.a[2])}}
 const sel=new Set(G.sel),selU=G.sel.map(i=>S.get(i)).filter(q=>q&&!q.dead);
 // 地面の印：足跡、道の旗、選んだ民の輪と向き
 for(const f of G.ui.fx)if(f.k=='foot'){const a=(G.t-f.t)/1.2;if(a>1)continue;for(const p of f.pts){const s=P2(M,p[0],p[1]);if(((a*10)|0)%2&&a>.6)continue;R(g,s[0]-3,s[1]-1,2,1,COL.foot);R(g,s[0]+1,s[1]+1,2,1,COL.foot)}}
 if(selU.length){const q=selU[0],pts=[[...unitPos(q,al)]];for(const o of q.q)if(o.k=='move')pts.push([o.cu,o.cv]);if(pts.length>1){let a=P2(M,...pts[0]);pts.slice(1).forEach((p,i)=>{const b=P2(M,...p);pline(g,a,b,COL.path,2,(t*8)|0);a=b});
   pts.slice(1).forEach((p,i)=>{const b=P2(M,...p);if(pts.length>2||q.q.length>1){R(g,b[0],b[1]-12,1,12,'#17131c');R(g,b[0]+1,b[1]-12,7,6,COL.flag);txt(g,String(i+1),b[0]+5,b[1]-13,'#17131c',10,1)}})}}
 for(const q of selU){const[u,v]=unitPos(q,al),s=P2(M,u,v);ring(g,s[0],s[1],8,COL.sel);const l=Math.hypot((q.fu-q.fv)*12,(q.fu+q.fv)*6)||1;pline(g,[s[0],s[1]],[s[0]+(q.fu-q.fv)*12/l*11,s[1]+(q.fu+q.fv)*6/l*11],COL.sel)}
 // 選んだ隊の近くの敵：背中側に赤い半円
 if(selU.length){const cu=selU.reduce((a,q)=>a+q.u,0)/selU.length,cv=selU.reduce((a,q)=>a+q.v,0)/selU.length;const blink=.55+.45*Math.sin(t*6);
  for(const e of S.u){if(e.team==G.me||e.dead||dist(cu,cv,e.u,e.v)>9)continue;const[u,v]=unitPos(e,al),s=P2(M,u,v),bx=-(e.fu-e.fv)*12,by=-(e.fu+e.fv)*6*2,a=Math.atan2(by,bx);g.globalAlpha=blink;ring(g,s[0],s[1],10,COL.back,a-1.25,a+1.25);ring(g,s[0],s[1],11,COL.back,a-.8,a+.8);g.globalAlpha=1}}
 // 長押しの並ぶ影
 if(G.ghost){const L=G.ghost.ids.map(i=>S.get(i)).filter(q=>q&&!q.dead),sl=S.slots(L,G.ghost.u,G.ghost.v,G.ghost.fu,G.ghost.fv);for(const[q,p]of sl){const s=P2(M,p[0],p[1]);g.globalAlpha=.7;g.drawImage(SHD.man,s[0]-7,s[1]-3);g.globalAlpha=1;ring(g,s[0],s[1],6,COL.ghost);const l=Math.hypot((G.ghost.fu-G.ghost.fv)*12,(G.ghost.fu+G.ghost.fv)*6)||1;pline(g,s,[s[0]+(G.ghost.fu-G.ghost.fv)*12/l*9,s[1]+(G.ghost.fu+G.ghost.fv)*6/l*9],COL.ghost)}
  const c=P2(M,G.ghost.u,G.ghost.v),l=Math.hypot((G.ghost.fu-G.ghost.fv)*12,(G.ghost.fu+G.ghost.fv)*6)||1,dx=(G.ghost.fu-G.ghost.fv)*12/l,dy=(G.ghost.fu+G.ghost.fv)*6/l,tip=[c[0]+dx*30,c[1]+dy*30];pline(g,c,tip,COL.flag);pline(g,tip,[tip[0]-dx*6-dy*5,tip[1]-dy*6+dx*5],COL.flag);pline(g,tip,[tip[0]-dx*6+dy*5,tip[1]-dy*6-dx*5],COL.flag)}
 // なぞっている道
 if(G.drawPath&&G.drawPath.length>1){let a=P2(M,...G.drawPath[0]);for(const p of G.drawPath.slice(1)){const b=P2(M,...p);pline(g,a,b,COL.path);a=b}}
 drawDuskShadows(g,G);
 // 奥から順に：木・岩・飾り・民
 const L=[];
 for(const p of M.props){const o=pSpr(M,p.k,p.i,n);if(!o)continue;const s=P2(M,p.u,p.v);L.push([p.u+p.v,0,()=>{if(p.k=='tree')g.drawImage(SHD.tree,s[0]-15,s[1]-6);g.drawImage(o.im[n],s[0]-o.ax,s[1]-o.ay);
   if(p.left!==undefined&&p.left<(p.k=='tree'?ECO.tree.amt:ECO.rock.amt)&&G.S.phase!='night')bar(g,s[0]-6,s[1]+3,12,p.left/(p.k=='tree'?ECO.tree.amt:ECO.rock.amt),'#d6a466')}])}
 // 建物（持ち主の世界の絵）。建てかけは薄く、足場と進み具合
 for(const b of S.b){if(b.dead)continue;const sp=bSpr(S,b);if(!sp)continue;const s=P2(M,b.bu,b.bv,1),D=BUILD[b.k];const key=b.bu+b.bv+(D.walk?-.6:b.w+b.h-1.6);
  L.push([key,D.walk?-1:0,()=>{const x=Math.round(s[0]-sp.o[0]),y=Math.round(s[1]-sp.o[1]);
   if(G.selB==b.id){const c=P2(M,b.u,b.v,1);ring(g,c[0],c[1],b.r*16+4,COL.sel)}
   if(!b.done){g.globalAlpha=.4;g.drawImage(sp.im[n],x,y);g.globalAlpha=1;const k=b.prog/D.sec;for(let i=0;i<=b.w;i++){const a=P2(M,b.bu+i,b.bv+b.h,1);R(g,a[0],a[1]-16,1,16,'#c4a56c')}for(let j=0;j<=b.h;j++){const a=P2(M,b.bu+b.w,b.bv+j,1);R(g,a[0],a[1]-16,1,16,'#c4a56c')}const c=P2(M,b.u,b.v,1);bar(g,c[0]-10,c[1]-22,20,k,'#e9a83a');return}
   g.drawImage(sp.im[n],x,y);
   // 眠り手のいる家は夢の間に灯りがともる
   if(n&&b.k=='house'){const dr=S.u.filter(q=>q.home==b.id&&q.dsleep).length;if(dr){const c=P2(M,b.u,b.v,1),fl=.7+.3*Math.sin(t*3+b.id);g.globalAlpha=fl;for(let i=0;i<dr;i++)R(g,c[0]-6+i*4,c[1]-10,2,3,'#ffe08a');ring(g,c[0],c[1]-8,9+fl*2,'#ffd06055');g.globalAlpha=1;const z=(t*.8+b.id*.37)%1;txt(g,'z',c[0]+8+z*5,c[1]-22-z*8,'#fff6d8',10,1)}}
   if(S.tick-(b.hitT||-99)<3){g.globalCompositeOperation='lighter';g.globalAlpha=.5;g.drawImage(sp.im[n],x,y);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
   const c=P2(M,b.u,b.v,1);
   // 夢で当てた建物は紫のひび
   if(b.crack&&n){for(let i=0;i<10;i++){const a=hash(b.id,i)*TAU,l=6+hash(i,b.id,2)*b.r*12;pline(g,[c[0],c[1]-14],[c[0]+Math.cos(a)*l,c[1]-14+Math.sin(a)*l*.6],'#c060ff')}}
   if(b.fire>0){for(let i=0;i<12;i++){const k=(t*2.4+hash(b.id,i))%1,fx=c[0]+(hash(i,b.id,3)-.5)*b.w*18,fy=c[1]-10-k*26-hash(i,4)*10;R(g,fx,fy,2,3-k*2|0||1,k<.4?'#fff0a8':k<.7?'#ff9a4a':'#c2412a')}}
   if(b.hp<b.mx||G.selB==b.id)bar(g,c[0]-12,c[1]-(D.walk?10:b.r*20+18),24,b.hp/b.mx,b.team==G.me?'#7fd06a':'#e0523a')}])}
 for(const q of S.u){if(q.dsleep||q.rest)continue;const lie=q.sleep||q.down;const dk=q.dead&&!lie?(S.tick-q.dead)/TICK:0;if(dk>3)continue;const[u,v]=unitPos(q,al),s=P2(M,u,v);if(q.beast){if(q.dead&&dk>1.2)continue;L.push([u+v+.4,1,()=>{const k=q.sw>=0?(q.sw<.3?2:q.sw<.45?0:1):(Math.sin(t*2+q.id)>.6?1:0),im=SPR.maw[k].im[n],fl=(q.fu-q.fv)<0,ap=q.born!==undefined?clamp((S.tick-q.born)/(TICK*1.2)):1;
    g.globalAlpha=q.dead?clamp(1-dk/1.2):1;g.drawImage(SHD.maw,s[0]-40,s[1]-17);if(sel.has(q.id))ring(g,s[0],s[1],30,COL.sel);const hh=Math.round(im.height*ap),by=q.mv?((t*6|0)&1):0;
    g.save();g.translate(s[0],s[1]+by);if(fl)g.scale(-1,1);g.drawImage(im,0,im.height-hh,im.width,hh,-46,-74+im.height-hh,im.width,hh);if(S.tick-q.hitT<3){g.globalCompositeOperation='lighter';g.drawImage(im,0,im.height-hh,im.width,hh,-46,-74+im.height-hh,im.width,hh);g.globalCompositeOperation='source-over'}g.restore();g.globalAlpha=1;
    if(!q.dead){bar(g,s[0]-14,s[1]-70,28,q.hp/q.mx,q.team==G.me?'#7fd06a':'#e0523a');0}}]);continue}
  L.push([u+v+(q.dead?-.3:0),1,()=>{const m=manImg(q,n,t);if(!q.dead&&!(S.rule=='mirror'&&S.onWater(q)))g.drawImage(SHD.man,s[0]-7,s[1]-3);
   if(!q.dead&&S.rule=='mirror'&&S.onWater(q)){g.save();g.translate(s[0],s[1]);if(m.fl)g.scale(-1,1);g.scale(1,-1);g.globalAlpha=.55;g.drawImage(m.im,-m.ax,-m.ay-1);g.restore();g.globalAlpha=1;const k=(t*1.3+q.id*.3)%1;g.globalAlpha=1-k;ring(g,s[0],s[1],4+k*7,C.a[3]);g.globalAlpha=1}
   g.save();g.translate(s[0],s[1]);if(m.fl)g.scale(-1,1);if(q.dead&&!lie)g.globalAlpha=clamp(1-(dk-1.8));const sx=q.stag>0?(((S.tick>>1)&1)?1:-1):0;g.drawImage(m.im,-m.ax+sx,-m.ay);
   if(!q.dead&&S.tick-q.hitT<3){g.globalCompositeOperation='lighter';g.drawImage(m.im,-m.ax+sx,-m.ay);g.globalCompositeOperation='source-over'}g.restore();
   if(q.guard&&!q.dead){const l=Math.hypot((q.fu-q.fv)*12,(q.fu+q.fv)*6)||1,fx=(q.fu-q.fv)*12/l,fy=(q.fu+q.fv)*6/l;for(let k=-3;k<=3;k++)R(g,s[0]+fx*9-fy*k*.9,s[1]-6+fy*9+fx*k*.9,1,1,'#bcd0e8')}
   if(!q.dead&&(sel.has(q.id)||q.hp<q.mx))bar(g,s[0]-7,s[1]-23,14,q.hp/q.mx,q.team==G.me?'#7fd06a':'#e0523a');
   if(q.sleep){const k=(t*.8+q.id*.37)%1;txt(g,'z',s[0]+4+k*4,s[1]-14-k*10,'#ece3cc',10,0,'#17131c')}
   if(q.blind>0&&!q.dead){const im=SPR.crow.im[n];g.drawImage(im,s[0]-7+Math.round(Math.sin(t*9)*3),s[1]-34+Math.round(Math.cos(t*7)*2))}}])}
 // 祈りの輪
 const prays=new Map();for(const q of S.u)if(q.pray&&!q.dead)prays.set(q.pray.all[0],q.pray);
 for(const p of prays.values()){const s=P2(M,p.cu,p.cv),k=1-(p.end-S.tick)/(KIND.maw.pray*TICK);for(let i=0;i<3;i++)ring(g,s[0],s[1],10+i*4+Math.sin(t*5+i)*1.5,i==1?'#ffe08a':'#c79cab');ring(g,s[0],s[1],22,'#fff0a8',-Math.PI/2,-Math.PI/2+TAU*clamp(k));
  for(let i=0;i<8;i++){const a=t*2+i/8*TAU,r=8+((t*20+i*7)%14);R(g,s[0]+Math.cos(a)*r,s[1]-(t*30+i*9)%30,1,2,'#fff0a8')}}
 // 月の欠片の影
 if(S.rule=='moon')for(const m of S.moons)if(m.set==1)for(const[u,v]of m.spots){const s=P2(M,u,v),k=clamp(1-(m.at-S.tick)/(RULES.moon.warn*TICK)),rx=RULES.moon.r*17*(.5+k*.5),ry=rx*.5;
  for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){if((x*x)/(rx*rx)+(y*y)/(ry*ry)>1)continue;if(((x+y+(t*8|0))&1)&&k<.9)continue;R(g,s[0]+x,s[1]+y,1,1,'#05030c')}
  if((t*8|0)&1)ring(g,s[0],s[1],rx,'#ff4a3a');const fy=s[1]-200*(1-k)*(1-k)-14;g.drawImage(SHD.shard,s[0]-9,Math.round(fy))}
 L.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);for(const l of L)l[2]();
 // 建てる場所の影（緑は置ける、赤は置けない）
 if(G.place&&G.place.u!=null){const P=G.place,D=BUILD[P.k],ok=!P.why,col=ok?'#9ff0c8':'#ff5a3c';const sp=bSpr(S,{team:G.me,k:P.k});
  if(sp){const s0=P2(M,P.u,P.v,1);g.globalAlpha=.55;g.drawImage(sp.im[n],Math.round(s0[0]-sp.o[0]),Math.round(s0[1]-sp.o[1]));g.globalAlpha=1}
  for(let v=P.v;v<P.v+D.h;v++)for(let u=P.u;u<P.u+D.w;u++){const a=P2(M,u,v,1),b=P2(M,u+1,v,1),c=P2(M,u+1,v+1,1),d=P2(M,u,v+1,1);pline(g,a,b,col);pline(g,b,c,col);pline(g,c,d,col);pline(g,d,a,col)}}
 // 狙っている敵：赤い枠と、倒せるまでの目盛り
 const tg=new Map();for(const q of selU){const o=q.q[0];if(o&&o.k=='atk'){const T=S.get(o.id);if(T&&!T.dead){tg.set(T.id,(tg.get(T.id)||0)+KIND[q.kind].atk/KIND[q.kind].cd)}}}
 for(const[id,dps]of tg){const T=S.get(id),[u,v]=unitPos(T,al),s=P2(M,u,v),x0=s[0]-9,y0=s[1]-27,x1=s[0]+9,y1=s[1]+3,c=COL.tgt;for(const[x,y,dx,dy]of[[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]]){R(g,x,y,dx*4,1,c);R(g,x,y,1,dy*4,c);if(dx<0)R(g,x-3,y,4,1,c);if(dy<0)R(g,x,y-3,1,4,c)}
  const segs=Math.max(1,Math.min(12,Math.ceil(T.hp/Math.max(1,dps))));R(g,x0-1,y0-6,20,4,'#17131c');R(g,x0,y0-5,Math.max(1,Math.round(18*T.hp/T.mx)),2,c);for(let i=1;i<segs;i++)R(g,x0+Math.round(18*T.hp/T.mx*i/segs),y0-5,1,2,'#17131c')}
 // 矢
 for(const a of S.arrows){const T=S.get(a.to);if(!T)continue;const k=clamp((a.t+DT*al)/a.d),k2=clamp(k+.1),f=k=>{const u=lerp(a.au,T.u,k),v=lerp(a.av,T.v,k),h=lerp(a.ah,M.hAt(T.u,T.v),k),p=P2(M,u,v,h);return[p[0],p[1]-12-Math.sin(k*Math.PI)*a.d*24]};if(a.ember){const q=f(k);R(g,q[0]-2|0,q[1]-2|0,5,5,'#ff7a32');R(g,q[0]-1|0,q[1]-1|0,3,3,'#ffd36a');R(g,q[0]|0,q[1]|0,1,1,'#fff6d0');for(let j=1;j<4;j++){const q2=f(Math.max(0,k-.05*j));R(g,q2[0]|0,q2[1]|0,3-j/2|0||1,3-j/2|0||1,j<2?'#ffb04a':'#c2412a')}}else pline(g,f(k),f(k2),'#ece3cc')}
 // 火花と高所の印
 for(const f of S.fx){const a=(S.tick-f.t+al)/TICK,s=P2(M,f.u,f.v);
  if(f.k=='ember'){if(a>.4)continue;const k=a/.4;for(let i=0;i<6;i++){const an=i/6*6.28+f.t,r=2+k*7;R(g,s[0]+Math.cos(an)*r|0,s[1]-10+Math.sin(an)*r*.6-k*4|0,2,2,k<.5?'#ffd36a':'#ff7a32')}continue}
  if(f.k=='spark'){const L2=f.s=='back'?.5:.32;if(a>L2)continue;const k=a/L2,cx=s[0],cy=s[1]-12;const set={front:['#ffffff',4,3],side:['#ffe08a',6,4],back:['#ff4030',8,7],guard:['#9fb8d8',5,3]}[f.s];
   for(let i=0;i<set[1];i++){const an=i/set[1]*TAU+f.t,l=set[2]*(.4+k*1.2)*(f.thrust?1.5:1);R(g,cx+Math.cos(an)*l,cy+Math.sin(an)*l*.8,f.s=='back'?2:1,f.s=='back'?2:1,set[0])}
   if(f.mir&&k<.6)ring(g,cx,cy+10,6+k*10,'#e4fbf4');if(f.s=='back'&&k<.5){R(g,cx-1,cy-1,3,3,'#fff0a8')}if(f.s=='guard')ring(g,cx,cy+4,4+k*6,set[0])}
  if(f.k=='high'){if(a>.8)continue;const y=s[1]-2-a*10;g.globalAlpha=1-a/.8;R(g,s[0]-1,y-6,3,8,'#ffe08a');for(let i=0;i<4;i++)R(g,s[0]-i,y-6+i,1+2*i,1,'#ffe08a');R(g,s[0],y-7,1,1,'#fff6d8');g.globalAlpha=1}
  if(f.k=='summon'){if(a>1.4)continue;for(let i=0;i<24;i++){const an=i/24*TAU+a*2,l=6+a*30;R(g,s[0]+Math.cos(an)*l,s[1]-10+Math.sin(an)*l*.5-a*20,2,2,i&1?'#c79cab':'#fff0a8')}}
  if(f.k=='sweep'){if(a>.3)continue;const l=Math.hypot((f.fu-f.fv)*12,(f.fu+f.fv)*6)||1,fx=(f.fu-f.fv)*12/l,fy=(f.fu+f.fv)*6/l;for(let i=-10;i<=10;i++){const an=i/10*1.1,c=Math.cos(an),sn=Math.sin(an),dx=fx*c-fy*sn*2,dy=fy*c+fx*sn*.5,r=26+a*20;R(g,s[0]+dx*r,s[1]-12+dy*r,2,1,'#fff6d8')}}
  if(f.k=='echo'){if(a>.5)continue;g.globalAlpha=1-a/.5;for(let i=0;i<7;i++){const an=i/7*TAU+f.t;R(g,s[0]+Math.cos(an)*(3+a*14),s[1]-12+Math.sin(an)*(2+a*7),2,2,'#7a4fc0')}R(g,s[0]-1,s[1]-14,3,3,'#2a1550');g.globalAlpha=1}
  if(f.k=='crow'){const T2=S.get(f.id);if(!T2||a>.8)continue;const e=P2(M,T2.u,T2.v),k=a/.8;g.drawImage(SPR.crow.im[n],Math.round(lerp(s[0],e[0],k))-7,Math.round(lerp(s[1]-20,e[1]-34,k)-Math.sin(k*Math.PI)*20))}
  if(f.k=='moonhit'){if(a>1.2)continue;const k=a/1.2;for(let i=0;i<30;i++){const an=hash(i,f.t)*TAU,l=k*40*(.4+hash(i,3)*.8);R(g,s[0]+Math.cos(an)*l,s[1]+Math.sin(an)*l*.5-Math.sin(k*Math.PI)*10*hash(i,5),2,2,i%3?'#bcb2c9':'#eee6d8')}if(a<.12){g.globalAlpha=.6;R(g,s[0]-30,s[1]-60,60,70,'#fbf4e4');g.globalAlpha=1}}
  if(f.k=='bhit'){if(a>.4)continue;for(let i=0;i<6;i++){const an=hash(f.t,i)*TAU;R(g,s[0]+Math.cos(an)*a*24,s[1]-12+Math.sin(an)*a*10,2,2,f.how=='break'?'#ffe08a':'#c4a56c')}}
  if(f.k=='bfall'){if(a>1.6)continue;for(let i=0;i<40;i++){const an=hash(f.t,i)*TAU,l=a*30*(.3+hash(i,2)),k=1-a/1.6;g.globalAlpha=k;R(g,s[0]+Math.cos(an)*l*f.w*.6,s[1]-6+Math.sin(an)*l*.4-a*14*hash(i,3),3,3,i%3?'#8a7f6c':'#4b4a52');g.globalAlpha=1}}
  if(f.k=='ignite'){if(a>.6)continue;ring(g,s[0],s[1]-10,6+a*30,'#ff9a4a')}
  if(f.k=='wake'){if(a>1.4)continue;for(let i=0;i<10;i++){const an=i/10*TAU+a*2;R(g,s[0]+Math.cos(an)*(5+a*8),s[1]-10-a*16+Math.sin(an)*3,1,2,'#8fd0d6')}}
  if(f.k=='born'||f.k=='armed'){if(a>.8)continue;for(let i=0;i<8;i++){const an=i/8*TAU+a*3;R(g,s[0]+Math.cos(an)*(4+a*10),s[1]-12-a*14+Math.sin(an)*3,1,2,f.k=='born'?'#9ff0c8':'#ffe08a')}}
  if(f.k=='fade'){if(a>1)continue;for(let i=0;i<16;i++){const an=hash(i,f.t)*TAU;R(g,s[0]+Math.cos(an)*a*20,s[1]-20-a*30*hash(i,2),2,2,'#7a72a8')}}
  if(f.k=='fall'){if(a>1)continue;for(let i=0;i<10;i++){const an=hash(f.t,i)*TAU,l=4+a*12*hash(i,f.t,2);R(g,s[0]+Math.cos(an)*l,s[1]-6+Math.sin(an)*l*.5-a*8,1,1,i&1?'#7a72a8':'#cfd6e6')}}}
 drawResIcons(g,G);
 // あくび（眠りにつくとき）
 if(G.dozeK)for(const q of S.u){const a=dozeA(G,q);if(a>.08&&a<.55&&q.id%3==0){const s=P2(M,q.u,q.v);txt(g,'ふぁ…',s[0],s[1]-40-a*8,'#fff6d8',10,1,'#17131c')}if(a>=1&&q.id%4==1){const s=P2(M,q.u,q.v),z=(t*1.2+q.id*.3)%1;txt(g,'z',s[0]+6+z*6,s[1]-14-z*10,'#ece3cc',10,1)}}
 // 返事
 for(const f of G.ui.fx)if(f.k=='say'){const a=G.t-f.t;if(a>.9)continue;const q=S.get(f.id);if(!q)continue;const[u,v]=unitPos(q,al),s=P2(M,u,v);txt(g,f.s,s[0],s[1]-38-a*6,'#fff6d8',10,1,'#17131c')}
 g.setTransform(1,0,0,1,0,0);duskTint(g,G)}
const bar=(g,x,y,w,k,c)=>{R(g,x-1,y-1,w+2,4,'#17131c');R(g,x,y,w,2,'#4b2a2a');R(g,x,y,Math.max(1,Math.round(w*clamp(k))),2,c)};
let SHD={};
function buildShadows(){const e=new Px(14,7);e.ell(7,3.5,6,2.6,(a,b,x,y)=>(x+y)&1?'#0b0a14':'#0b0a1488');SHD.man=e.canvas();const e2=new Px(30,13);e2.ell(15,6,13,5,(a,b,x,y)=>(x+y)&1?'#0b0a14':null);SHD.tree=e2.canvas();const e3=new Px(80,34);e3.ell(40,17,36,14,(a,b,x,y)=>(x+y)&1?'#0b0a14':'#0b0a1466');SHD.maw=e3.canvas();
 // 月の欠片（目のある石）
 {const p=new Px(18,22);C=PAL[1];p.ell(9,12,7,8,(a,b,X,Y)=>dith(['#8379a0','#bcb2c9','#eee6d8'],.6-a*.3-b*.4+(hash(X,Y,5)-.5)*.3,X,Y));eye(p,6,10,5);p.outline('#0a0720');SHD.shard=p.canvas();C=PAL[0]}}
