// 説明の札・選んだ民の帯・図鑑・採れる場所の目印（操作の作り直し 3・4・5・8）
const GUIDE={
 kinds:{bare:'働く民。木・石・畑・漁で採り、建てて直し、火を消す。夢の間は家で眠って雫4を生む（眠り手）。武器庫で持ち替える',
  spear:'主力。「突く」で2マス走って2倍の一撃（8秒に1回）',
  shield:'「構える」で正面の被害を8割減らす（その間は歩けない）。建物に体当たりして破る',
  bow:'6マス先から射る。木の建物に火矢（12秒に1回）。消さないと20秒で燃え落ちる',
  miko:'夢の間に巫が集まって祈ると、召喚の生き物を呼ぶ（雫35）。社で持ち替える',
  maw:'召喚した大きな生き物。民をまとめて弾き、建物を噛み砕く。横と後ろが弱い。倒されるまで毎晩の夢に出てくる（昼は姿を消して休む。傷は残る）'},
 jobs:{tree:'木を伐っている',quarry:'石を掘っている',fish:'漁をしている',field:'畑を耕している',build:'建てている',fire:'火を消している',fix:'直している'}};
const KORDER=['bare','spear','shield','bow','miko','maw'],BORDER=['hearth','house','field','armory','shrine','fence','wall'];
// 民の絵（世界・種類・国）。q があればその民の今の姿
function unitPic(w,k,t,n){if(k=='maw'){const s=SPR.maw&&SPR.maw[0];return s?{im:s.im[n],w:96,h:84}:null}const P=w&&w!='wa'?w+'_':'',a=KIND[k].art,s=PSPR[P+a+'_'+t+'_0_idle_0']||PSPR[a+'_'+t+'_0_idle_0'];return s?{im:s.im[n],w:34,h:38,ax:15,ay:30}:null}
function bldPic(w,k,t,n){const e=(WS[w]&&WS[w][k])||WS.wa[k];if(!e)return null;const o=Array.isArray(e.spr)?e.spr[t]:e.spr,im=o.im[n];return{im,w:im.width,h:im.height}}
// 絵を箱に収める。透明なふちを切り、ドットが崩れない整数倍（大きすぎれば1/2・1/3）で
const BBOX=new WeakMap();
function bbox(im){let b=BBOX.get(im);if(b)return b;const d=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let x0=im.width,y0=im.height,x1=-1,y1=-1;for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++)if(d[(y*im.width+x)*4+3]>0){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 b=x1<0?[0,0,im.width,im.height]:[x0,y0,x1-x0+1,y1-y0+1];BBOX.set(im,b);return b}
function fitPic(g,p,x,y,w,h){if(!p)return;const[bx,by,bw,bh]=bbox(p.im),f=Math.min(w/bw,h/bh),s=f>=1?Math.min(4,Math.floor(f)):f>=.5?.5:1/3,dw=Math.round(bw*s),dh=Math.round(bh*s);g.imageSmoothingEnabled=false;g.drawImage(p.im,bx,by,bw,bh,Math.round(x+(w-dw)/2),Math.round(y+h-dh-Math.max(0,(h-dh)/4)),dw,dh)}
function kindName(k,w){return k=='maw'?(T.beasts[w]||KIND.maw.name):KIND[k].name}
function unitState(S,q){if(q.awake&&S.phase!='night'&&q.kind=='bare'&&!q.dead)return'夢でも起きている（家で眠らず雫は生まない）';if(q.dsleep==2)return'家を壊されて目が覚めかけている（雫は生まない。朝に起きる）';if(q.dsleep)return'家で眠って雫を生んでいる';if(q.down)return'倒れている（朝に寝込み、次の夜に戻る）';if(q.sleep&&q.homeless)return'寝床がなく炉のそばで寝込み中。日暮れまでに家を建てないと死ぬ';if(q.sleep)return'夢で倒れて寝込み中。次の夢で起きる。家を壊されると寝床を失う';if(q.pray)return'祈っている';const o=q.q[0];
 if(o&&o.k=='arm')return KIND[o.kind].name+'に持ち替えに向かう';if(o&&o.k=='atk'){const T2=S.get(o.id);return T2&&T2.isB?nm(T2.k)+'を攻めている':'敵を攻めている'}if(o&&o.k=='move')return'動いている';
 if(q.job)return GUIDE.jobs[q.job.t]+(q.kind!='bare'?'（武器を持つので半分の速さ）':'');if(q.guard)return'構えている';if(q.sq>=0)return T.squad(q.sq)+'で待っている';return S.phase=='day'?'手が空いている':'待っている'}
function bldState(S,b,me){if(!b.done)return`建てかけ ${Math.round(b.prog/BUILD[b.k].sec*100)}%（手の空いた働き手が建てる）`;if(b.fire)return'燃えている（働き手が消しに行く）';
 if(b.team!=me)return'民を選んでから押すと攻める（盾が破る・弓が火矢）';
 if(b.k=='hearth')return S.birthInfo(me).s;if(b.k=='house'){const sl=S.u.filter(q=>q.home==b.id&&!q.gone).length,dr=S.u.filter(q=>q.home==b.id&&q.dsleep).length;return S.phase=='night'?`眠り手 ${dr}人が雫を生んでいる（壊されると倒れる）`:`住んでいる民 ${sl}/${BUILD.house.beds}　夢の間は武器のない民が眠って雫を生む`}
 if(b.k=='field'){const w=S.u.filter(q=>q.team==me&&q.job&&q.job.id==b.id).length;return w?`耕している民 ${w}人`:'耕す民がいない'}
 if(b.k=='armory'||b.k=='shrine')return'民を選んでから押すと持ち替え';return''}
// 説明の札。ent は民か建物
function infoCard(g,G,ent,x,y,w,h){const S=G.S,me=G.me,n=S.phase=='night'?1:0,isB=!!ent.isB,wd=S.worlds[ent.team];panel(g,x,y,w,h,ent.team==me?'#8f7440':'#a04040');
 R(g,x+6,y+6,58,h-12,'#0b080d');R(g,x+7,y+7,56,h-14,'#1d1b2c');fitPic(g,isB?bldPic(wd,ent.k,ent.team,n):unitPic(wd,ent.kind,ent.team,n),x+7,y+7,56,h-14);
 const tx=x+72,own=ent.team==me?'':T.enemy+'の';
 if(isB){const D=BUILD[ent.k];txt(g,own+nm(ent.k),tx,y+5,'#ffe08a',12);txt(g,`体力 ${Math.ceil(ent.hp)}/${ent.mx}　材${D.mat}${D.wood?'　木（燃える）':''}`,tx+90,y+7,'#b8b0c8',10);
  wrapT(T.bdesc[ent.k],w-80).slice(0,2).forEach((l,i)=>txt(g,l,tx,y+22+i*13,'#ece3cc',10));txt(g,bldState(S,ent,me),tx,y+h-16,'#9ff0c8',10)}
 else{const K=KIND[ent.kind];txt(g,own+kindName(ent.kind,wd),tx,y+5,'#ffe08a',12);txt(g,`体力 ${Math.ceil(ent.hp)}/${ent.mx}　攻撃${K.atk}　届く${K.rng}`,tx+64,y+7,'#b8b0c8',10);
  wrapT(GUIDE.kinds[ent.kind],w-80).slice(0,2).forEach((l,i)=>txt(g,l,tx,y+22+i*13,'#ece3cc',10));txt(g,unitState(S,ent),tx,y+h-16,'#9ff0c8',10)}}
// 選んでいる間の帯：種類ごとに絵・人数・体力。押すとその種類だけに絞る。1人ならその民の札
function selStrip(g,G,x,y,w){const S=G.S,me=G.me,n=S.phase=='night'?1:0,U=G.sel.map(i=>S.get(i)).filter(q=>q&&!q.dead);if(!U.length)return;
 if(U.length==1){infoCard(g,G,U[0],x,y-30,Math.min(w,380),66);return}
 const ks=KORDER.filter(k=>U.some(q=>q.kind==k)),cw=Math.min(76,Math.floor((w-70)/ks.length)-4),pw=70+ks.length*(cw+4);panel(g,x,y,pw,36,'#8f7440');
 txt(g,'選んだ民',x+6,y+4,'#b8b0c8',10);txt(g,U.length+'人',x+6,y+17,'#ffe08a',12);
 ks.forEach((k,i)=>{const L=U.filter(q=>q.kind==k),bx=x+66+i*(cw+4),hp=L.reduce((a,q)=>a+q.hp,0),mx=L.reduce((a,q)=>a+q.mx,0)||1;G.btn.push({id:'selkind',k,x:bx,y:y+2,w:cw,h:32});
  R(g,bx,y+3,cw,30,'#0b080d');R(g,bx+1,y+4,cw-2,28,'#28203a');fitPic(g,unitPic(S.worlds[me],k,me,n),bx+1,y+3,22,28);txt(g,kindName(k,S.worlds[me]),bx+24,y+5,'#ece3cc',10);txt(g,L.length,bx+cw-4,y+5,'#ffe08a',10,2);
  R(g,bx+24,y+24,cw-28,3,'#17131c');R(g,bx+24,y+24,Math.max(1,Math.round((cw-28)*hp/mx)),3,'#7fd06a')})}
// 図鑑：民と兵・建物を、選んだ世界の絵と数字で
function zukanScreen(g,G){dim(g,G,.7);const Z=G.zk,W=G.LW,H=G.LH,pw=Math.min(W-8,760),ph=H-8,x=(W-pw)/2,y=4,n=Z.n||0;panel(g,x,y,pw,ph,'#6377bd');
 txt(g,'図鑑',x+12,y+8,'#fbf4e4',12);
 [['p','民と兵'],['b','建物']].forEach(([k,l],i)=>btn(G,g,'zktab',x+60+i*84,y+4,80,24,l,{k,on:Z.tab==k,z:10}));
 WORLD_IDS.forEach((w,i)=>btn(G,g,'zkw',x+240+i*78,y+4,74,24,T.worlds[w].name.replace('の世界',''),{k:w,on:Z.w==w,z:10}));
 btn(G,g,'zkn',x+pw-150,y+4,60,24,n?'夢':'昼',{z:10});btn(G,g,'zkoff',x+pw-84,y+4,76,24,'もどる',{z:10});
 const L=Z.tab=='p'?KORDER:BORDER.filter(k=>k!='wall'||WORLDS[Z.w].perk.wall),cols=4,cw=Math.floor((pw*.52-12)/cols)-4,chh=Math.floor((ph-50)/2)-6;
 if(!L.includes(Z.sel))Z.sel=L[0];
 L.forEach((k,i)=>{const cx=x+10+(i%cols)*(cw+4),cy=y+36+Math.floor(i/cols)*(chh+6),on=Z.sel==k,ok=Z.tab!='p'||WORLDS[Z.w].kinds.includes(k)||k=='maw';G.btn.push({id:'zksel',k,x:cx,y:cy,w:cw,h:chh});
  R(g,cx,cy,cw,chh,on?'#ffe08a':'#0b080d');R(g,cx+1,cy+1,cw-2,chh-2,ok?'#1d1b2c':'#141018');fitPic(g,Z.tab=='p'?unitPic(Z.w,k,0,n):bldPic(Z.w,k,0,n),cx+2,cy+2,cw-4,chh-22);
  txt(g,Z.tab=='p'?kindName(k,Z.w):nm(k),cx+cw/2,cy+chh-17,ok?'#ece3cc':'#5a5468',10,1);if(!ok)txt(g,'この世界にいない',cx+cw/2,cy+chh/2-6,'#8a7f9a',10,1)});
 // 右：選んだものの説明
 const dx=x+pw*.52+6,dw=pw-(dx-x)-10,k=Z.sel;R(g,dx,y+36,dw,ph-44,'#0b080d');R(g,dx+1,y+37,dw-2,ph-46,'#1d1b2c');fitPic(g,Z.tab=='p'?unitPic(Z.w,k,0,n):bldPic(Z.w,k,0,n),dx+8,y+42,96,108);
 const tx=dx+112;let ly=y+44;const line=(s,c='#ece3cc',z=10)=>{for(const l of wrapT(s,dw-120,z)){txt(g,l,tx,ly,c,z);ly+=z+4}};
 if(Z.tab=='p'){const K=KIND[k];line(kindName(k,Z.w),'#ffe08a',12);line(`体力 ${k=='spear'&&WORLDS[Z.w].perk.spearHp?WORLDS[Z.w].perk.spearHp:K.hp}　攻撃 ${K.atk}　届く ${K.rng}マス`,'#b8b0c8');
  line(k=='maw'?`呼ぶ：巫${KIND.maw.miko+(WORLDS[Z.w].perk.miko||0)}人で祈る・雫${KIND.maw.cost}`:ARM[k]&&ARM[k].mat?`持ち替え：${nm(ARM[k].at)}で材${ARM[k].mat}`:k=='bare'?'炉が10秒に1人、食30で産む':'','#b8b0c8');ly+=4;line(GUIDE.kinds[k])}
 else{const D=BUILD[k];line(nm(k),'#ffe08a',12);line(`体力 ${D.hp}　材${D.mat}${D.drop?'・雫'+D.drop:''}　${D.w}×${D.h}マス　${D.wood?'木（火矢で燃える）':'燃えない'}`,'#b8b0c8');ly+=4;line(T.bdesc[k]);
  if(k=='hearth'){ly+=4;line(`里は民${ECO.cap}人まで。食${CASTLE.food}・材${CASTLE.mat}で城に上げると${CASTLE.cap}人まで（上げる${CASTLE.sec}秒は民が生まれない）`,'#9ff0c8')}}
 ly+=6;line('世界の得意：'+T.worlds[Z.w].perk,'#c0b0d8')}
// 採れる場所の目印。木はかたまりごとに1つ、石場・漁場・畑は1つずつ。下の線は残りの量
const ICON={tree:['..#..','.###.','#####','.###.','..#..'],quarry:['.....','.##..','####.','#####','.....'],fish:['.....','#.##.','#####','#.##.','.....'],field:['#.#.#','#.#.#','.###.','..#..','..#..']};
const ICOL={tree:'#7fd06a',quarry:'#c8c0b0',fish:'#7ad0f0',field:'#ffe08a'};
function resGroups(M){if(M._rg&&M._rg.ver==M.ver)return M._rg.L;const L=[],trees=M.res.filter(r=>!r.gone&&r.k=='tree'),seen=new Set();for(const r of M.res)if(r.mx==null)r.mx=r.left;
 for(const r of trees){if(seen.has(r))continue;const grp=[r];seen.add(r);for(let i=0;i<grp.length;i++)for(const o of trees)if(!seen.has(o)&&Math.abs(o.u-grp[i].u)<=1.5&&Math.abs(o.v-grp[i].v)<=1.5){seen.add(o);grp.push(o)}
  if(grp.length<2&&!grp[0])continue;L.push({k:'tree',u:grp.reduce((a,o)=>a+o.u,0)/grp.length,v:grp.reduce((a,o)=>a+o.v,0)/grp.length,rs:grp})}
 for(const r of M.res)if(!r.gone&&r.k=='quarry')L.push({k:'quarry',u:r.u,v:r.v,rs:[r]});for(const f of M.fish)L.push({k:'fish',u:f.u,v:f.v});
 M._rg={ver:M.ver,L};return L}
function drawResIcons(g,G){const S=G.S,M=S.M;if(S.phase=='night')return;const z=G.cam.z;
 const at=(k,u,v,left)=>{const s=P2(M,u,v),x=Math.round(s[0]-4),y=Math.round(s[1]-30);R(g,x-2,y-2,11,10,'#17131ccc');const I=ICON[k];for(let j=0;j<5;j++)for(let i=0;i<5;i++)if(I[j][i]=='#')R(g,x+i+1,y+j,1,1,ICOL[k]);
  if(left!=null){R(g,x-2,y+8,11,2,'#17131c');R(g,x-2,y+8,Math.max(1,Math.round(11*left)),2,ICOL[k])}};
 for(const r of resGroups(M)){if(r.rs){const a=r.rs.filter(o=>!o.gone);if(!a.length)continue;at(r.k,r.u,r.v,a.reduce((s,o)=>s+o.left,0)/r.rs.reduce((s,o)=>s+o.mx,0))}else at(r.k,r.u,r.v)}
 for(const b of S.b)if(b.k=='field'&&!b.dead&&b.done)at('field',b.u,b.v)}
// ── 日暮れ：光が橙に傾き、建物・木・民の影が右へ伸びる。最後に民があくびをして、その場で崩れるように眠る ──
// 昼の残り30秒から少しずつ。k は 0（昼）→1（日暮れの終わり）
function duskK(S){return S.phase=='day'?clamp((30-S.left)/30):0}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];for(const p of P){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(const p of P.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))}
function fillPoly(g,P){g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill()}
function drawDuskShadows(g,G){const S=G.S,M=S.M,k=duskK(S);if(k<=0)return;
 // 影の長さ＝高さ×（日が低いほど長く）。光は左から、影は右へ少し下がって伸びる
 const f=.25+2.4*Math.pow(k,1.5),dir=[1,.32];g.fillStyle=`rgba(16,6,34,${(.18+.3*k).toFixed(3)})`;
 const sweep=(pts,hpx)=>{const L=hpx*f;fillPoly(g,hull(pts.concat(pts.map(p=>[p[0]+dir[0]*L,p[1]+dir[1]*L]))))};
 for(const b of S.b){if(b.dead||!b.done)continue;const D=BUILD[b.k];if(D.walk)continue;const hz=M.hAt(b.u,b.v),hp={hearth:56,house:30,armory:30,shrine:40,fence:12,wall:20}[b.k]||24,i=.18;
  sweep([P2(M,b.bu+i,b.bv+i,hz),P2(M,b.bu+b.w-i,b.bv+i,hz),P2(M,b.bu+b.w-i,b.bv+b.h-i,hz),P2(M,b.bu+i,b.bv+b.h-i,hz)],hp)}
 for(const p of M.props){if(p.k!='tree'&&p.k!='rock'&&p.k!='lantern')continue;const s=P2(M,p.u,p.v),r=p.k=='tree'?4:2;sweep([[s[0]-r,s[1]],[s[0]+r,s[1]],[s[0],s[1]-r*.5],[s[0],s[1]+r*.5]],p.k=='tree'?34:p.k=='lantern'?20:10)}
 for(const q of S.u){if(q.dead)continue;const[u,v]=unitPos(q,G.alpha),s=P2(M,u,v),r=q.beast?8:2;sweep([[s[0]-r,s[1]],[s[0]+r,s[1]],[s[0],s[1]-1],[s[0],s[1]+1]],q.beast?50:14)}}
// 画面全体を夕焼けの色に寄せる（drawWorld の最後、カメラを外してから）
function duskTint(g,G){const k=duskK(G.S);if(k<=0)return;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='multiply';g.fillStyle=`rgb(255,${255-105*k|0},${255-165*k|0})`;g.fillRect(0,0,G.LW,G.LH);
 g.globalCompositeOperation='source-over';g.fillStyle=`rgba(255,120,40,${(.07*k).toFixed(3)})`;g.fillRect(0,0,G.LW,G.LH)}
// 眠りにつく：日暮れの最後に時計を止めて1.6秒。民ごとに少しずつずれて、あくび→崩れて寝る
const DOZE={sec:1.6};
function dozeA(G,q){const k=G.dozeK||0;if(!k||q.beast||q.dead)return 0;return clamp((k*1.5-hash(q.id,4)*.5))}
