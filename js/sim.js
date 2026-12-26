// 試合の計算。昼と夢が交互に続く。毎秒30回の固定間隔で進み、同じ命令の列なら必ず同じ結果になる。画面を使わない
// 人もCPUも push() で命令の列に入れる。民・建物・札・資源は試合の終わりまで1つの Sim が持ち続ける
class Sim{
 constructor(opt={}){
  this.opt={seed:1,worlds:['wa','wa'],days:EROSION.last,rules:RULE_ORDER,auto:0,...opt};
  this.worlds=this.opt.worlds.slice();
  // 地図は相手の世界（人は team0 なので team1 の世界）
  this.M=makeLand(this.worlds[1]);this.Fs=[new Flow(this.M,0),new Flow(this.M,1)];this.F=this.Fs[0];
  this.trend=[];this.lvl=[0,0];this.trainT=[0,0];this.tick=0;this.pt=0;this.phase='day';this.day=1;this.nid=1;this.byId=new Map();
  this.u=[];this.b=[];this.arrows=[];this.fx=[];this.ev=[];this.cmds=[];this.log=[];this.echo=[];this.moons=[];
  this.rand=rng(this.opt.seed*7919+11);this.squads=[[],[]];this.over=null;this.beasts=[0,0];this.rule='';
  this.res=[0,1].map(()=>({food:ECO.start.food,mat:ECO.start.mat,drop:DROPS.start}));
  this.cards=this.worlds.map(w=>[WORLDS[w].card]);this.offer=[[],[]];this.picked=[null,null];
  this.bornT=[0,0];this.rank=[0,0];this.upT=[0,0];this.noHearth=[0,0];this.hist=[];this.morning=null;this.slept=[0,0];
  this.total=[0,1].map(()=>({kill:0,bkill:0,born:0,lost:0}));this.newStats();
  for(const r of this.M.res){r.id=this.nid++;this.byId.set(r.id,r)}for(const f of this.M.fish){f.id=this.nid++;f.left=1e9;this.byId.set(f.id,f)}
  // 国の始まり：炉、家2軒、畑2枚、民8人
  for(let t=0;t<2;t++){const B=this.M.spawn[t].base;this.place(t,'hearth',B.hearth.u,B.hearth.v,1);for(const h of B.house)this.place(t,'house',h.u,h.v,1);for(const f of B.field)this.place(t,'field',f.u,f.v,1);
   const sp=this.M.spawn[t];for(let k=0;k<ECO.start.people;k++){const a=(k-(ECO.start.people-1)/2)*.9,[u,v]=this.M.near(sp.u+a,sp.v+(k&1)*.8*(t?1:-1));const q=this.add('bare',t,-1,u,v,sp.fu,sp.fv);this.home(q)}}
  this.M.ver++;
 }
 newStats(){this.stats=[0,1].map(()=>({kill:0,front:0,side:0,back:0,high:0,guard:0,firstBack:-1,dmg:0,mirror:0,moon:0,summon:0,bkill:0,route:{left:0,center:0,right:0,water:0}}))}
 // ── 民 ──
 add(kind,team,sq,u,v,fu,fv){const K=KIND[kind],q={id:this.nid++,team,kind,sq,u,v,pu:u,pv:v,hp:0,mx:0,fu,fv,face:[fu,fv],q:[],cd:0,sw:-1,hd:0,guard:0,tcd:0,fcd:0,bcd:0,dash:null,dead:0,hitT:-999,by:0,stag:0,mv:0,an:this.rand()*8,stuck:0,want:[0,0],r:K.r||BODY.r,slow:1,blind:0,pray:null,life:K.life||0,beast:!!K.big,
   w:this.worlds[team],home:0,job:null,fix:0,hold:0,sleep:0,down:0,gone:0,work:0,armT:0};this.setKind(q,kind);this.u.push(q);this.byId.set(q.id,q);return q}
 setKind(q,kind){const K=KIND[kind],P=WORLDS[q.w].perk;q.kind=kind;q.mx=kind=='spear'&&P.spearHp?P.spearHp:K.hp;const lv=kind=='bare'||q.beast?0:((this.lvl&&this.lvl[q.team])||0);q.pw=1+TRAIN.atk*lv;q.mx=Math.round(q.mx*(1+TRAIN.hp*lv));q.hp=q.mx}
 get(id){return this.byId.get(id)||null}
 has(t,c){return this.cards[t].includes(c)}
 alive(t){return this.u.filter(q=>q.team==t&&!q.dead)}
 // 国の民の数（夢で倒れた民・寝込んでいる民も数える。生き物は数えない）
 people(t){return this.u.filter(q=>q.team==t&&!q.gone&&!q.beast)}
 get time(){return this.pt/TICK}
 get len(){return this.phase=='night'?NIGHT.sec:DAY.sec}
 get left(){return Math.max(0,this.len-this.time)}
 get dusk(){return this.phase=='day'&&this.left<=DAY.dusk}
 push(c){this.cmds.push({...c,at:this.tick})}
 onWater(q){const M=this.M,i=M.ix(clamp(Math.floor(q.u),0,M.N-1),clamp(Math.floor(q.v),0,M.N-1));return M.T[i]==TY.water}
 perk(t){return WORLDS[this.worlds[t]].perk}
 canKind(t,k){return WORLDS[this.worlds[t]].kinds.includes(k)}

 // ── 建物 ──
 // 置けるか。理由の言葉を返す（置けるときは空）
 canPlace(t,k,bu,bv){const D=BUILD[k],M=this.M;if(!D)return'?';
  if(k=='hearth'?this.hearth(t):0)return'炉はひとつ';if(k=='hearth'&&this.eros()>=1)return'悪夢の浸食で建てられない';if(k=='wall'&&!this.perk(t).wall)return'機械の世界だけ';
  for(let v=bv;v<bv+D.h;v++)for(let u=bu;u<bu+D.w;u++){if(!M.inside(u,v))return'地図の外';const i=M.ix(u,v);if(M.T[i]!=TY.grass||M.H[i]!=1)return'平らな地面に置く';if(M.B[i])return'木や岩がある';if(M.occ[i])return'建物と重なる'}
  const cu=bu+D.w/2,cv=bv+D.h/2;if(!this.b.some(b=>b.team==t&&!b.dead&&b.done&&b.k!='fence'&&b.k!='wall'&&b.k!='gate'&&b.k!='moat'&&dist(b.u,b.v,cu,cv)<10))return'国から遠い';
  if(this.u.some(q=>q.team!=t&&!q.dead&&q.u>=bu-.3&&q.u<=bu+D.w+.3&&q.v>=bv-.3&&q.v<=bv+D.h+.3))return'敵がいる';
  const c=this.res[t];if(c.mat<D.mat)return'材が足りない';if(D.drop&&c.drop<D.drop)return'雫が足りない';return''}
 place(t,k,bu,bv,done){const D=BUILD[k],hp0=k=='hearth'?Math.round(D.hp*(1-this.eros())):D.hp,b={id:this.nid++,team:t,k,bu,bv,w:D.w,h:D.h,u:bu+D.w/2,v:bv+D.h/2,r:Math.max(D.w,D.h)/2,hp:hp0,mx:hp0,done:!!done,prog:done?D.sec:0,fire:0,ext:0,dead:0,hp0:D.hp,isB:1,fu:0,fv:0,crack:0};
  this.b.push(b);this.byId.set(b.id,b);if(!D.walk){for(let v=bv;v<bv+D.h;v++)for(let u=bu;u<bu+D.w;u++)this.M.occ[this.M.ix(u,v)]=b.id;this.M.ver++;
   // 置いた場所にいた民はよける
   for(const q of this.u)if(!q.gone&&q.u>=bu&&q.u<bu+D.w&&q.v>=bv&&q.v<bv+D.h){const[u,v]=this.M.near(q.u,q.v);q.u=q.pu=u;q.v=q.pv=v}}
  return b}
 // 今の浸食の割合（0〜1）
 eros(){return clamp((this.day-EROSION.from+1)*EROSION.step,0,1)}
 hearth(t){return this.b.find(b=>b.team==t&&b.k=='hearth'&&!b.dead&&b.done)||null}
 beds(t){return this.b.filter(b=>b.team==t&&b.k=='house'&&!b.dead&&b.done).length*BUILD.house.beds}
 // 民の上限：寝床の数と、国の格の上限（里12・城20）の少ない方
 limit(t){return (this.rank[t]?CASTLE.cap:ECO.cap)-this.b.filter(b=>b.team==t&&b.k=='tower'&&b.done&&!b.dead).length}
 cap(t){return Math.min(this.limit(t),this.beds(t))}
 canTrain(t){if(this.lvl[t]>=TRAIN.max)return'もう鍛えきった';if(this.trainT[t]>0)return'鍛えている';if(this.phase!='day')return'昼だけ';if(!this.b.some(b=>b.team==t&&b.k=='dojo'&&b.done&&!b.dead))return'鍛錬場がない';if(this.res[t].mat<TRAIN.mat[this.lvl[t]])return'材が足りない';return''}
 canCastle(t){if(this.rank[t])return'もう城';if(this.upT[t]>0)return'城に上げている';if(this.phase!='day')return'昼だけ';if(!this.hearth(t))return'炉がない';const R=this.res[t];if(R.food<CASTLE.food||R.mat<CASTLE.mat)return`食${CASTLE.food}・材${CASTLE.mat}がいる`;return''}
 // 炉が次の民を産むまで。止まっているときはその理由（画面の炉の札に出す）
 birthInfo(t){const n=this.people(t).length,R=this.res[t],left=Math.max(0,Math.ceil(ECO.born.sec-this.bornT[t]));
  if(!this.hearth(t))return{s:'炉がないので民は生まれない'};
  if(this.upT[t]>0)return{s:`城に上げている間は生まれない（あと${Math.ceil(this.upT[t])}秒）`};
  if(n>=this.limit(t))return{s:this.rank[t]?`民は城で${CASTLE.cap}人まで（いま${n}人）`:`民は里で${ECO.cap}人まで（いま${n}人）。城に上げると${CASTLE.cap}人まで`};
  if(n>=this.beds(t))return{s:`寝床が足りない（民${n}人・寝床${this.beds(t)}）。家を建てると生まれる`};
  if(R.food<ECO.born.food)return{s:`食が${ECO.born.food}いる（いま${R.food|0}）。畑や漁で食を集める`};
  if(this.phase!='day')return{s:'夢の間は生まれない。昼になると'+(left?`${left}秒で`:'すぐ')+'生まれる'};
  return{s:`あと${left}秒で民が生まれる（食${ECO.born.food}を使う）`,left}}
 // 寝床を決める（空いている家）
 home(q){const use=new Map();for(const o of this.u)if(o!==q&&!o.gone&&o.home&&o.team==q.team)use.set(o.home,(use.get(o.home)||0)+1);
  let best=null,bd=1e9;for(const b of this.b)if(b.team==q.team&&b.k=='house'&&!b.dead&&b.done&&(use.get(b.id)||0)<BUILD.house.beds){const d=dist(q.u,q.v,b.u,b.v);if(d<bd){bd=d;best=b}}q.home=best?best.id:0;return best}
 destroy(b,by){if(b.dead)return;b.dead=(this.tick||1);b.hp=0;b.fire=0;const D=BUILD[b.k];
  if(!D.walk){for(let v=b.bv;v<b.bv+b.h;v++)for(let u=b.bu;u<b.bu+b.w;u++)if(this.M.occ[this.M.ix(u,v)]==b.id)this.M.occ[this.M.ix(u,v)]=0;this.M.ver++}
  this.fx.push({k:'bfall',u:b.u,v:b.v,t:this.tick,w:b.w});this.ev.push({k:'bfall',team:b.team,id:b.id,bk:b.k,u:b.u,v:b.v});
  if(by>=0&&by!=b.team){this.stats[by].bkill++;this.total[by].bkill++}
  // 家を失った民。寝込んでいる民はそのまま死ぬ。起きている民は空いた家へ移る
  // 家が壊れると：昼に寝込んでいた民は死ぬ。夢で眠っていた民は外へ投げ出されて倒れ（翌日寝込む）、ほかの民は空いた寝床へ移る
  if(b.k=='house')for(const q of this.u)if(q.home==b.id&&!q.gone){if(q.dsleep){q.dsleep=2;q.home=0;this.ev.push({k:'dreamfall',team:q.team})}else if(q.sleep){if(!this.home(q))this.lieHomeless(q)}else this.home(q)}
  if(b.k=='hearth'&&!this.noHearth[b.team])this.noHearth[b.team]=this.day}
 // 建物への被害。昼は4分の1。槍・弓・素手は4分の1（破る・火・生き物は別）
 hitB(a,b,dmg,how){if(b.dead)return;if(BUILD[b.k].noArrow&&a.kind=='bow')return;let m=this.phase=='day'?ECO.dayDmg:1;if(how=='plain'&&ECO.weakKinds.includes(a.kind))m*=ECO.weakMul;const d=dmg*m;b.hp-=d;b.hitT=this.tick;if(this.phase=='night')b.crack=1;
  this.fx.push({k:'bhit',u:b.u,v:b.v,t:this.tick,how});b.hitT=this.tick;this.ev.push({k:'bhit',team:a.team,how,id:b.id});if(b.hp<=0)this.destroy(b,a.team)}

 // 隊列の位置。盾が前、弓が後ろ。行ごとに今の横の並びを保って割り当てる（交差を減らす）
 slots(list,cu,cv,fu,fv){const n=list.length;if(!n)return[];const L=Math.hypot(fu,fv)||1;fu/=L;fv/=L;const pu=-fv,pv=fu,sp=BODY.space;
  const cols=n<=3?n:n<=6?3:Math.ceil(n/2),rows=Math.ceil(n/cols);
  const sorted=list.slice().sort((a,b)=>KIND[a.kind].order-KIND[b.kind].order||a.id-b.id),out=[];
  for(let r=0;r<rows;r++){const row=sorted.slice(r*cols,r*cols+cols),m=row.length;row.sort((a,b)=>((a.u-cu)*pu+(a.v-cv)*pv)-((b.u-cu)*pu+(b.v-cv)*pv)||a.id-b.id);
   row.forEach((q,c)=>{const o=c-(m-1)/2,u=cu-fu*r*sp+pu*o*sp,v=cv-fv*r*sp+pv*o*sp;out.push([q,this.M.near(u,v)])})}
  return out}

 // ── 命令 ──
 apply(c){if(c.t=='reroll'){const t=c.team;if(this.phase!='night'||this.picked[t]||!this.b.some(b=>b.team==t&&b.k=='shrine'&&b.done&&!b.dead)||this.res[t].drop<DROPS.reroll)return;this.res[t].drop-=DROPS.reroll;
   const pool=CARD_IDS.filter(x=>!this.cards[t].includes(x)&&!this.offer[t].includes(x));for(let i=pool.length-1;i>0;i--){const j=Math.floor(this.rand()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}if(pool.length>=3)this.offer[t]=pool.slice(0,3);this.ev.push({k:'reroll',team:t});return}
  if(c.t=='card'){if(this.phase!='night'||this.picked[c.team]||!this.offer[c.team].includes(c.id))return;this.log.push(c);this.pick(c.team,c.id);return}
  if(c.t=='castle'){const why=this.canCastle(c.team);if(why){this.ev.push({k:'nobuild',team:c.team,why});return}const R=this.res[c.team];R.food-=CASTLE.food;R.mat-=CASTLE.mat;this.upT[c.team]=CASTLE.sec;this.ev.push({k:'castleup',team:c.team});return}
  if(c.t=='build'){if(this.phase!='day')return;const why=this.canPlace(c.team,c.k,c.u,c.v);if(why){this.ev.push({k:'nobuild',team:c.team,why});return}const D=BUILD[c.k];this.res[c.team].mat-=D.mat;if(D.drop)this.res[c.team].drop-=D.drop;this.log.push(c);const b=this.place(c.team,c.k,c.u,c.v,0);this.ev.push({k:'site',team:c.team,id:b.id});return}
  const ids=(c.ids||[]).filter(i=>{const q=this.get(i);return q&&!q.isB&&q.kind&&!q.dead&&q.team==c.team});if(!ids.length)return;this.log.push(c);const L=ids.map(i=>this.get(i));
  for(const q of L)if(q.pray&&c.t!='skill')this.cancelPray(q.team,'order');
  const free=q=>{q.job=null;q.fix=0;q.work=0;q.armT=0};
  if(c.t=='move'){const pts=(c.path&&c.path.length?c.path:[[c.u,c.v]]).slice(0,TOUCH.flags).map(p=>this.M.near(p[0],p[1]));const end=pts[pts.length-1];
   const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;const prev=pts.length>1?pts[pts.length-2]:[cu,cv];
   let f=c.face;if(!f){f=[end[0]-prev[0],end[1]-prev[1]];if(Math.hypot(...f)<.3)f=[L[0].fu,L[0].fv]}const fl=Math.hypot(...f)||1;f=[f[0]/fl,f[1]/fl];
   const S=this.slots(L,end[0],end[1],f[0],f[1]);
   for(const[q,s]of S){q.q=[];q.guard=0;q.dash=null;q.stuck=0;free(q);q.hold=1;const ou=s[0]-end[0],ov=s[1]-end[1];
    for(let k=0;k<pts.length-1;k++)q.q.push({k:'move',u:pts[k][0]+ou*.5,v:pts[k][1]+ov*.5,cu:pts[k][0],cv:pts[k][1],loose:1});
    q.q.push({k:'move',u:s[0],v:s[1],cu:end[0],cv:end[1],f})}
   this.ev.push({k:'order',team:c.team,ids,pts:S.map(x=>x[1]),flags:pts})}
  if(c.t=='atk'){const T=this.get(c.target);if(!T||T.dead||T.team==c.team||(!T.isB&&!T.kind))return;for(const q of L){q.q=[{k:'atk',id:T.id}];q.stuck=0;q.dash=null;free(q);q.hold=1}this.ev.push({k:'atk',team:c.team,ids,target:T.id})}
  if(c.t=='stop'){for(const q of L){q.q=[];q.face=[q.fu,q.fv];free(q);q.hold=1}this.ev.push({k:'stop',team:c.team,ids})}
  // 働き手を向かわせる（木・岩・漁の場・畑・建てかけ・火事）
  if(c.t=='job'){const T=this.get(c.target);if(!T)return;const J=this.jobFor(c.team,T);if(!J)return;let n=0;for(const q of L){if(q.beast||q.sq>=0)continue;q.q=[];q.guard=0;q.job={...J};q.fix=1;q.hold=0;n++}if(n)this.ev.push({k:'job',team:c.team,ids,target:T.id})}
  // 持ち替え（武器庫・社）
  // 持ち替えと働き手の仕事は昼だけ（両国同じ。日暮れの最後に出た命令が夢に入ってから届いても受けない）
  if((c.t=='arm'||c.t=='job')&&this.phase!='day'){this.ev.push({k:'noarm',team:c.team,why:'夢の間はできない'});return}
  if(c.t=='arm'){const B=this.get(c.b),A=ARM[c.kind];if(!B||!B.isB||B.dead||!B.done||B.team!=c.team||!A)return;if(A.at!='any'&&A.at!=B.k)return;if(!this.canKind(c.team,c.kind)){this.ev.push({k:'noarm',team:c.team,why:'この世界にはない'});return}
   let n=0;for(const q of L){if(q.beast||q.kind==c.kind)continue;q.q=[{k:'arm',b:B.id,kind:c.kind}];q.guard=0;free(q);n++}if(n)this.ev.push({k:'armgo',team:c.team,ids,kind:c.kind})}
  if(c.t=='skill'&&c.k=='guard'&&0){const sh=L.filter(q=>KIND[q.kind].skills.includes('guard'));if(!sh.length)return;const on=!sh.every(q=>q.guard);for(const q of sh){q.guard=on?1:0;if(on){q.q=q.q.filter(o=>o.k=='atk');q.face=[q.fu,q.fv]}}this.ev.push({k:'guard',team:c.team,on})}
  if(c.t=='skill'&&c.k=='thrust'&&0){let n=0;const fast=this.has(c.team,'kage2'),cd=fast?4:this.perk(c.team).thrustCd||SKILL.thrust.cd;for(const q of L){if(!KIND[q.kind].skills.includes('thrust')||q.tcd>0||q.stag>0)continue;let du=q.fu,dv=q.fv;const o=q.q[0],T=o&&o.k=='atk'?this.get(o.id):this.nearEnemy(q,4);if(T&&!T.dead&&dist(q.u,q.v,T.u,T.v)<4.5){du=T.u-q.u;dv=T.v-q.v}const l=Math.hypot(du,dv)||1;q.dash={left:SKILL.thrust.dash+(fast?1:0),du:du/l,dv:dv/l};q.tcd=cd;q.sw=-1;q.fu=du/l;q.fv=dv/l;n++}if(n)this.ev.push({k:'thrust',team:c.team})}
  if(c.t=='skill'&&c.k=='summon')this.summon(c.team,L);
  // 隊を組む・ほどく。隊は4つまで、1隊は5人まで（企画書「民は最大4隊×5人」）
  if(c.t=='group'){const sq=this.squads[c.team];let k=sq.findIndex(a=>!a.length);if(k<0){if(sq.length>=SQUAD_MAX.count)return;k=sq.length;sq.push([])}const take=L.filter(q=>!q.beast).slice(0,SQUAD_MAX.size).concat(L.filter(q=>q.beast));for(const q of take)this.unsq(q);for(const q of take){q.sq=k;sq[k].push(q.id);free(q)}this.ev.push({k:'group',team:c.team,sq:k,ids:take.map(q=>q.id)})}
  // 鍛える：鍛錬場で材を払い、20秒で鍛えが1段上がる（2段まで）。昼だけ
  if(c.t=='train'){const t=c.team,why=this.canTrain(t);if(why){this.ev.push({k:'nobuild',team:t,why});return}this.res[t].mat-=TRAIN.mat[this.lvl[t]];this.trainT[t]=TRAIN.sec;this.ev.push({k:'train',team:t});return}
  if(c.t=='ungroup'){for(const q of L){this.unsq(q);q.hold=0}this.ev.push({k:'ungroup',team:c.team})}
  // 起こしておく：素手の民を、夢でも家で眠らせずに起こしておく（雫は生まない）。言い直すまで続く
  if(c.t=='awake'){let n=0;for(const q of L)if(q.kind=='bare'&&!q.beast){q.awake=c.on?1:0;n++}if(n)this.ev.push({k:'awake',team:c.team,on:!!c.on,n})}}
 unsq(q){if(q.sq<0)return;const a=this.squads[q.team][q.sq];if(a){const i=a.indexOf(q.id);if(i>=0)a.splice(i,1)}q.sq=-1}
 pick(t,id){this.picked[t]=id;this.cards[t].push(id);this.ev.push({k:'card',team:t,id})}

 // ── 召喚：巫が輪になって4秒祈る。祈る間に1人でも倒れると失敗（和の世界は1人少なくてよい） ──
 mikoNeed(t){return KIND.maw.miko+(this.perk(t).miko||0)}
 canSummon(t,L){const K=KIND.maw,need=this.mikoNeed(t),mk=L.filter(q=>q.kind=='miko'&&!q.dead&&!q.pray);if(this.phase!='night')return'召喚は夢の間だけ';if(mk.length<need)return'巫が'+need+'人いる';if(this.res[t].drop<K.cost)return'雫が足りない';if(this.beasts[t]+(this.u.some(q=>q.team==t&&q.pray)?1:0)>=NIGHT.maxBeasts)return'同時に2体まで';if(this.u.some(q=>q.team==t&&q.pray))return'祈っている';return''}
 summon(t,L){if(this.canSummon(t,L))return;const K=KIND.maw,mk=L.filter(q=>q.kind=='miko'&&!q.dead&&!q.pray).slice(0,this.mikoNeed(t)),cu=mk.reduce((a,q)=>a+q.u,0)/mk.length,cv=mk.reduce((a,q)=>a+q.v,0)/mk.length;
  for(const q of mk){q.q=[];q.guard=0;q.pray={end:this.tick+K.pray*TICK,cu,cv,sq:mk[0].sq,all:mk.map(x=>x.id)}}this.ev.push({k:'pray',team:t,u:cu,v:cv})}
 cancelPray(t,why){let any=0;for(const q of this.u)if(q.team==t&&q.pray){q.pray=null;any=1}if(any)this.ev.push({k:'prayfail',team:t,why})}
 finishPray(q){const p=q.pray,mk=p.all.map(i=>this.get(i));for(const m of mk)m.pray=null;const t=q.team,[u,v]=this.M.near(p.cu,p.cv);
  this.res[t].drop-=KIND.maw.cost;const f=this.M.spawn[t];const b=this.add('maw',t,p.sq,u,v,f.fu,f.fv);b.born=this.tick;if(p.sq>=0&&this.squads[t][p.sq])this.squads[t][p.sq].push(b.id);this.beasts[t]++;this.stats[t].summon++;
  this.fx.push({k:'summon',u,v,t:this.tick});this.ev.push({k:'summoned',team:t,id:b.id,u,v})}

 // 届く敵（mode: 'touch' は弓も含めて近くで触れる距離、'reach' は持ち物の届く距離）
 contact(q,mode){let b=null,bd=1e9;for(const e of this.u){if(e.team==q.team||e.dead)continue;const d=dist(q.u,q.v,e.u,e.v),r=mode=='reach'?this.range(q,e)+.1:Math.min(this.range(q,e),ENGAGE.touch+(e.r-BODY.r)+(q.r-BODY.r))+.1;if(d<=r&&d<bd){bd=d;b=e}}return b}
 nearEnemy(q,R){let b=null,bd=R;for(const e of this.u)if(e.team!=q.team&&!e.dead){const d=dist(q.u,q.v,e.u,e.v)-e.r+BODY.r;if(d<bd){bd=d;b=e}}return b}
 turn(q,du,dv){const l=Math.hypot(du,dv);if(l<1e-4)return;const a=Math.atan2(q.fv,q.fu),b=Math.atan2(dv,du);let d=b-a;while(d>Math.PI)d-=TAU;while(d<-Math.PI)d+=TAU;const s=SIDE.turn*DT*(q.beast?.6:1),n=a+clamp(d,-s,s);q.fu=Math.cos(n);q.fv=Math.sin(n)}
 // 機械の世界：柵・石垣のそばの弓は1段高い扱い
 perch(q){if(q.kind!='bow'||!this.perk(q.team).fenceHigh)return 0;return this.b.some(b=>b.team==q.team&&!b.dead&&b.done&&(b.k=='fence'||b.k=='wall')&&dist(q.u,q.v,b.u,b.v)<1.3)?1:0}
 hOf(q){return this.M.hAt(q.u,q.v)+(q.isB?0:this.perch(q))}
 range(q,T){let r=KIND[q.kind].rng+((T.r||BODY.r)-BODY.r)+(q.r-BODY.r);if(q.kind=='bow'&&!T.isB&&this.hOf(q)-this.M.hAt(T.u,T.v)>=SIDE.highStep)r+=SIDE.highBowRange;return r}
 speed(q){return KIND[q.kind].spd*q.slow*(this.perk(q.team).speed||1)}
 // 歩く向きを決める。見通せて近ければまっすぐ、そうでなければ流れの地図に従う
 cl(q){return this.perk(q.team).climb?1:0}
 steer(q,u,v,cu=u,cv=v){const d=dist(q.u,q.v,u,v);if(d<.02)return;const c=this.cl(q),F=this.Fs[c];let p;if(d<4&&this.M.line(q.u,q.v,u,v,c))p=[u,v];else{const f=F.get(cu,cv);p=F.next(f,q.u,q.v);if(p&&f.g==this.M.ix(Math.floor(q.u),Math.floor(q.v)))p=[u,v];if(!p)return}
  const du=p[0]-q.u,dv=p[1]-q.v,l=Math.hypot(du,dv)||1,s=Math.min(this.speed(q),l/DT);q.want=[du/l*s,dv/l*s]}
 // 攻撃。chase が false なら近づかない（命じていない民の反撃）
 strike(q,T,chase){const d=dist(q.u,q.v,T.u,T.v),r=this.range(q,T);
  if(d>r+.05){if(chase&&!q.guard&&q.sw<0)this.steer(q,T.u,T.v);return false}
  this.turn(q,T.u-q.u,T.v-q.v);const dot=((T.u-q.u)*q.fu+(T.v-q.v)*q.fv)/(d||1);
  if(q.sw<0&&q.cd<=0&&dot>(q.beast?.6:.8)&&KIND[q.kind].atk>0&&!(q.blind>0&&q.kind=='bow')){q.sw=0;q.hd=0;q.cd=KIND[q.kind].cd;q.st=T.id}return true}
 release(q){const T=this.get(q.st);if(!T||T.dead)return;const K=KIND[q.kind];
  if(T.isB){// 建物：盾は破る、弓は火矢、生き物は噛み砕く
   if(dist(q.u,q.v,T.u,T.v)>this.range(q,T)+.35)return;
   if(q.kind=='bow'){const fire=q.fcd<=0&&BUILD[T.k].wood&&!T.fire;if(fire)q.fcd=this.perk(q.team).fireCd||SIEGE.fire.cd;this.arrows.push({team:q.team,from:q.id,to:T.id,au:q.u,av:q.v,ah:this.hOf(q),t:0,d:Math.max(.12,dist(q.u,q.v,T.u,T.v)/BODY.arrowSpeed),atk:K.atk,fire,b:1});this.ev.push({k:'shoot',team:q.team});return}
   if(q.kind=='shield'&&q.bcd<=0){q.bcd=SIEGE.break.cd;this.hitB(q,T,SIEGE.break.dmg,'break');return}
   if(q.beast){this.hitB(q,T,SIEGE.maw.perSec*K.cd,'maw');this.fx.push({k:'sweep',u:q.u,v:q.v,fu:q.fu,fv:q.fv,t:this.tick});return}
   this.hitB(q,T,K.atk,'plain');return}
  if(q.kind=='bow'){const h=this.hOf(q),d=dist(q.u,q.v,T.u,T.v);this.arrows.push({team:q.team,from:q.id,to:T.id,au:q.u,av:q.v,ah:h,t:0,d:Math.max(.12,d/BODY.arrowSpeed),atk:K.atk,mir:this.rule=='mirror'&&this.onWater(q)});this.ev.push({k:'shoot',team:q.team});return}
  if(q.beast){// なぎ払い：前にいる敵をまとめて弾き飛ばす
   let n=0;for(const e of this.u){if(e.team==q.team||e.dead)continue;const du=e.u-q.u,dv=e.v-q.v,d=Math.hypot(du,dv)||1;if(d>K.rng+q.r+e.r-.2||(du*q.fu+dv*q.fv)/d<K.sweep)continue;this.hurt(q,e,K.atk);if(!e.dead&&!e.beast&&!e.guard)this.to(e,e.u+du/d*K.push,e.v+dv/d*K.push);n++}
   this.fx.push({k:'sweep',u:q.u,v:q.v,fu:q.fu,fv:q.fv,t:this.tick});this.ev.push({k:'sweep',team:q.team,n});return}
  if(dist(q.u,q.v,T.u,T.v)<=this.range(q,T)+.35){this.hurt(q,T,K.atk);if(q.kind=='spear'&&this.has(q.team,'kage1'))this.echo.push({at:this.tick+TICK,u:T.u,v:T.v,team:q.team,from:q.id,au:q.u,av:q.v,atk:K.atk})}}
 // 被害。向きと高さだけで決まり、振れはない
 hurt(a,d,base,x={}){if(d.dead)return;if(!x.pw){const A=a.kind?a:(a.id!=null?this.get(a.id):null);if(A&&A.pw&&!A.isB)base*=A.pw;x={...x,pw:1}}if(this.defer){this.pend.push([a,d,base,{...x,au:x.au??a.u,av:x.av??a.v,ah:x.ah??(a.kind?this.hOf(a):this.M.hAt(a.u,a.v))}]);return}const au=x.au??a.u,av=x.av??a.v,ah=x.ah??(a.kind?this.hOf(a):this.M.hAt(au,av));const du=au-d.u,dv=av-d.v,L=Math.hypot(du,dv)||1,c=(du*d.fu+dv*d.fv)/L;
  const side=c>SIDE.frontDot?'front':c<SIDE.backDot?'back':'side';let m=d.beast?(side=='front'?1:KIND[d.kind].weak[side]):SIDE.mul[side],guard=0;
  if(d.guard){const stone=this.has(d.team,'ishi1');if(side=='front'){m*=stone?.05:1-SKILL.guard.cut;guard=1}else if(side=='side'&&stone){m*=.5;guard=1}}
  const hd=ah-this.M.hAt(d.u,d.v),high=hd>=SIDE.highStep;if(high)m*=hd>=1.75?SIDE.highMul2:SIDE.highMul;
  const mir=x.mir??(this.rule=='mirror'&&a.u!==undefined&&!x.au&&this.onWater(a));if(mir)m*=RULES.mirror.mul;
  // 火の札：燃える建物のそば（3マス）では味方の攻撃が1.3倍
  if(a.team!==undefined&&this.has(a.team,'hi1')&&this.b.some(b=>b.fire>0&&!b.dead&&dist(b.u,b.v,au,av)<3+b.r))m*=1.3;
  const dmg=base*m*(x.mul||1);d.hp-=dmg;d.hitT=this.tick;d.by=a.id;
  const S=this.stats[a.team];S.dmg+=dmg;S[guard?'guard':side]++;if(high)S.high++;if(mir)S.mirror++;if(side=='back'&&S.firstBack<0)S.firstBack=this.tick;
  this.fx.push({k:'spark',s:guard?'guard':side,u:d.u,v:d.v,t:this.tick,thrust:x.mul>1?1:0,mir:mir?1:0});if(high)this.fx.push({k:'high',u:au,v:av,t:this.tick});
  this.ev.push({k:'hit',s:guard?'guard':side,team:a.team,high,u:d.u,v:d.v});
  if(side=='back'&&!guard&&!d.beast){d.stag=SIDE.stagger;d.sw=-1}
  if(d.hp<=0)this.down(d,a.team)}
 // 炉の守り火（昼だけ）。建ち終わった炉は cd 秒ごとに r マス内で一番近い敵を撃つ
 // 盾と槍は勝手に技を使う（両国同じ）。盾は止まって1秒で構え、槍は前の近い敵へ突く
 autoSkills(){for(const q of this.u){if(q.dead||q.beast||q.passive)continue;const mv=Math.hypot(q.u-(q.lu??q.u),q.v-(q.lv??q.v));q.lu=q.u;q.lv=q.v;q.still=mv<.01?(q.still||0)+DT:0;
   if(q.kind=='shield'&&!q.guard&&q.still>=1&&!q.q.length&&!q.pray&&!q.job){q.guard=1;q.face=[q.fu,q.fv]}
   if(q.kind=='spear'&&q.tcd<=0&&!(q.stag>0)&&!q.dash&&!q.q.some(o=>o.k=='move'&&!o.atk)){const o=q.q[0],T=o&&o.k=='atk'?this.get(o.id):this.nearEnemy(q,3);if(T&&!T.dead&&!T.isB&&dist(q.u,q.v,T.u,T.v)<3.2&&dist(q.u,q.v,T.u,T.v)>1.2){const fast=this.has(q.team,'kage2'),cd=fast?4:this.perk(q.team).thrustCd||SKILL.thrust.cd;let du=T.u-q.u,dv=T.v-q.v;const l=Math.hypot(du,dv)||1;q.dash={left:SKILL.thrust.dash+(fast?1:0),du:du/l,dv:dv/l};q.tcd=cd;q.sw=-1;q.fu=du/l;q.fv=dv/l;this.ev.push({k:'thrust',team:q.team})}}}}
 // 見張り櫓：昼も夢も、6マス内で一番近い敵を2秒ごとに射る
 towerFire(){for(const h of this.b){if(h.dead||!h.done||h.k!='tower')continue;h.efc=(h.efc||0)-DT;if(h.efc>0)continue;let T=null,bd=TOWER.r;
  for(const q of this.u){if(q.team==h.team||q.dead||q.team>1)continue;const d=dist(q.u,q.v,h.u,h.v);if(d<bd){bd=d;T=q}}if(!T)continue;h.efc=TOWER.cd;
  this.arrows.push({team:h.team,from:h.id,to:T.id,au:h.u,av:h.v,ah:this.M.hAt(h.u,h.v)+2,t:0,d:Math.max(.15,bd/BODY.arrowSpeed),atk:TOWER.atk})}}
 // 門：4マス内に敵がいなければ開き（誰でも通れる）、敵が来ると閉じる
 gateStep(){for(const b of this.b){if(b.dead||!b.done||b.k!='gate')continue;const foe=this.u.some(q=>q.team!=b.team&&!q.dead&&q.team<2&&dist(q.u,q.v,b.u,b.v)<4);const i=this.M.ix(b.bu,b.bv);
  if(foe&&b.open){if(!this.u.some(q=>!q.dead&&dist(q.u,q.v,b.u,b.v)<.7)){b.open=0;this.M.occ[i]=b.id;this.M.ver++}}else if(!foe&&!b.open){b.open=1;if(this.M.occ[i]==b.id){this.M.occ[i]=0;this.M.ver++}}}}
 hearthFire(){for(const h of this.b){if(h.dead||!h.done||h.k!='hearth')continue;h.efc=(h.efc||0)-DT;if(h.efc>0)continue;let T=null,bd=HEARTH_FIRE.r;
  for(const q of this.u){if(q.team==h.team||q.dead||q.team>1)continue;const d=dist(q.u,q.v,h.u,h.v);if(d<bd){bd=d;T=q}}if(!T)continue;h.efc=HEARTH_FIRE.cd;
  const weak=!T.beast&&(T.kind=='bare'||T.kind=='miko'),atk=T.beast?HEARTH_FIRE.beast:weak?HEARTH_FIRE.weak:HEARTH_FIRE.arm;
  this.arrows.push({team:h.team,from:h.id,to:T.id,au:h.u,av:h.v,ah:this.M.hAt(h.u,h.v)+1.2,t:0,d:Math.max(.2,bd/BODY.arrowSpeed*1.3),atk,ember:1});this.ev.push({k:'ember',team:h.team})}}
 harm(d,dmg,why){if(d.dead)return;d.hp-=dmg;d.hitT=this.tick;this.fx.push({k:'spark',s:'back',u:d.u,v:d.v,t:this.tick});if(d.hp<=0)this.down(d,-1,why)}
 // 倒れる。夢で倒れた民は翌日寝込み、昼に倒れた民は死ぬ
 down(d,by,why){d.hp=0;d.dead=(this.tick||1);d.q=[];d.dash=null;d.guard=0;d.job=null;d.work=0;if(d.pray)this.cancelPray(d.team,'down');if(d.beast){d.gone=(this.tick||1);this.beasts[d.team]--;this.fx.push({k:'fall',u:d.u,v:d.v,t:this.tick,beast:1});this.ev.push({k:'fall',team:d.team,u:d.u,v:d.v,why});return}
  if(by>=0){this.stats[by].kill++;this.total[by].kill++;if(this.phase=='night')this.res[by].drop+=DROPS.kill*(this.perk(by).killDrop||1)}if(why=='moon')this.stats[d.team].moon++;
  if(this.phase=='night')d.down=1;else this.perish(d,'day');
  this.fx.push({k:'fall',u:d.u,v:d.v,t:this.tick,beast:0});this.ev.push({k:'fall',team:d.team,u:d.u,v:d.v,why});
  // 鴉の札：倒れた味方が鴉になる
  if(this.has(d.team,'karasu1')){let b=null,bd=7;for(const e of this.u)if(e.team!=d.team&&!e.dead&&e.kind=='bow'){const k=dist(d.u,d.v,e.u,e.v);if(k<bd){bd=k;b=e}}if(b){b.blind=10;b.sw=-1;this.fx.push({k:'crow',id:b.id,u:d.u,v:d.v,t:this.tick})}}
  if(this.has(d.team,'karasu2'))for(const e of this.u)if(e.team!=d.team&&!e.dead&&dist(d.u,d.v,e.u,e.v)<1.6){this.harm(e,8,'crow');if(!e.beast){e.stag=SIDE.stagger;e.sw=-1}}}
 // 死ぬ（もう戻らない）
 // 寝床のない寝込み：炉のそばで寝込み、次の日暮れまでに空いた寝床（家）ができなければ死ぬ
 lieHomeless(q){q.home=0;q.sleep=1;q.homeless=1;q.dead=q.dead||(this.tick||1);q.q=[];this.unsq(q);const h=this.hearth(q.team)||this.M.spawn[q.team],[u,v]=this.M.near(h.u+(q.id%5-2)*.6,h.v+h.h/2+.8);q.u=q.pu=u;q.v=q.pv=v}
 perish(q,why){if(q.gone)return;q.gone=(this.tick||1);q.dead=q.dead||(this.tick||1);q.sleep=0;q.down=0;this.unsq(q);this.total[q.team].lost++;this.ev.push({k:'perish',team:q.team,why,u:q.u,v:q.v})}

 // ── 働き手 ──
 // 何をするかの形。T は資源か建物
 jobFor(t,T){if(T.k=='tree'||T.k=='quarry')return T.left>0?{t:T.k,id:T.id}:null;if(T.k=='fish')return{t:'fish',id:T.id};
  if(T.isB&&T.team==t&&!T.dead){if(T.fire)return{t:'fire',id:T.id};if(!T.done)return{t:'build',id:T.id};if(T.k=='field')return{t:'field',id:T.id};if(T.hp<T.mx&&this.phase=='day')return{t:'fix',id:T.id}}return null}
 jobOk(q,J){const T=this.get(J.id);if(!T)return false;if(J.t=='tree'||J.t=='quarry')return T.left>0&&!T.gone;if(J.t=='fish')return true;if(T.dead||T.team!=q.team)return false;
  if(J.t=='build')return!T.done;if(J.t=='field')return T.done;if(J.t=='fire')return T.fire>0;if(J.t=='fix')return T.hp<T.mx&&!T.fire;return false}
 // 働き手：隊に入っていない民（武器を持っていても昼は半分の速さで働く）
 workers(t){return this.u.filter(q=>q.team==t&&!q.dead&&!q.beast&&q.sq<0)}
 // 手の空いた働き手の仕事：火事 → 建てかけ → 空いた畑 → 漁の場 → 炉に近い木と岩
 findJob(q){const t=q.team,h=this.hearth(t)||this.M.spawn[t],cnt=new Map();for(const o of this.u)if(o!==q&&o.team==t&&!o.dead&&o.job)cnt.set(o.job.id,(cnt.get(o.job.id)||0)+1);const n=id=>cnt.get(id)||0;
  let best=null,bs=1e9;const take=(J,s)=>{if(s<bs){bs=s;best=J}};
  for(const b of this.b){if(b.team!=t||b.dead)continue;const d=dist(q.u,q.v,b.u,b.v);if(b.fire&&n(b.id)<2&&d<12)take({t:'fire',id:b.id},d-100);else if(!b.done&&n(b.id)<3)take({t:'build',id:b.id},d-60);else if(b.done&&b.k=='field'&&n(b.id)<1)take({t:'field',id:b.id},d-30)}
  if(best)return best;
  for(const f of this.M.fish)if(n(f.id)<1&&dist(h.u,h.v,f.u,f.v)<16)take({t:'fish',id:f.id},dist(h.u,h.v,f.u,f.v)-6);
  for(const r of this.M.res){if(r.gone||r.left<=0||n(r.id)>=2)continue;const d=dist(h.u,h.v,r.u,r.v);if(d>22)continue;if(!this.standAt(r))continue;take({t:r.k,id:r.id},d+dist(q.u,q.v,r.u,r.v)*.3)}
  return best}
 // 資源のそばの立つ場所（隣の歩けるマス）
 standAt(r){if(r.st&&r.stv==this.M.ver)return r.st;const M=this.M,a=Math.floor(r.u),b=Math.floor(r.v);let best=null,bd=9;for(const[du,dv]of NB8){const x=a+du,y=b+dv;if(!M.inside(x,y)||!M.walk(M.ix(x,y)))continue;const d=Math.abs(du)+Math.abs(dv)+(y>b?0:.1);if(d<bd){bd=d;best=[x+.5,y+.5]}}r.st=best;r.stv=M.ver;return best}
 // 働く。届く所まで歩き、着いたら毎回少しずつ集める
 work(q){if(this.phase!='day'||q.beast||q.sq>=0||q.hold)return false;
  if(q.job&&!this.jobOk(q,q.job)){q.job=null;q.fix=0}
  if(!q.job){if((this.tick+q.id*7)%(TICK*ECO.auto))return false;q.job=this.findJob(q);if(!q.job)return false}
  // 自分で決めた仕事は、ときどき見直す（火事・建てかけ・空いた畑が先）
  else if(!q.fix&&(q.job.t=='tree'||q.job.t=='quarry'||q.job.t=='fish')&&(this.tick+q.id*7)%(TICK*3)==0){const J=this.findJob(q);if(J&&(J.t=='fire'||J.t=='build'||J.t=='field'))q.job=J}
  const J=q.job,T=this.get(J.id);let px,py,reach;
  if(T.isB){if(J.t=='field'){px=T.bu+.5+((q.id%2));py=T.bv+.5+(((q.id>>1)%2));reach=.45}else{px=T.u;py=T.v;reach=T.r+.85}}else{const s=this.standAt(T);if(!s){q.job=null;return false}px=s[0];py=s[1];reach=.4}
  const d=dist(q.u,q.v,px,py);
  if(T.isB&&J.t!='field'?d>reach:d>reach){q.work=0;this.steer(q,px,py);if(Math.hypot(...q.want)<.01){q.stuck+=3;if(q.stuck>TICK*6){q.job=null;q.stuck=0}}return true}
  q.stuck=0;q.work=1;this.turn(q,T.u-q.u,T.v-q.v);const R=this.res[q.team],dw=DT*(q.kind=='bare'?1:ECO.armedWork);
  if(J.t=='tree'||J.t=='quarry'){const a=ECO[J.t=='tree'?'tree':'rock'].rate/60*dw;T.left-=a;R.mat+=a;if(T.left<=0)this.cut(T)}
  else if(J.t=='fish')R.food+=ECO.fish.rate/60*dw;
  else if(J.t=='field')R.food+=ECO.field.rate/60*dw;
  else if(J.t=='build'){T.prog+=dw;if(T.prog>=BUILD[T.k].sec){T.done=true;T.hp=T.mx;this.ev.push({k:'built',team:q.team,id:T.id,bk:T.k});if(T.k=='house')for(const o of this.u)if(o.team==q.team&&!o.gone&&!o.home&&!o.beast)this.home(o);if(T.k=='hearth')this.noHearth[q.team]=0;this.M.ver++}}
  else if(J.t=='fire'){T.ext+=dw;if(T.ext>=ECO.extinguish){T.fire=0;T.ext=0;this.ev.push({k:'putout',team:q.team})}}
  else if(J.t=='fix'){T.hp=Math.min(T.mx,T.hp+T.mx/BUILD[T.k].sec*dw*.5)}
  return true}
 // 木を伐り尽くす・岩を掘り尽くすと、そのマスは通れる
 cut(r){r.gone=1;r.left=0;this.M.B[r.c]=0;const i=this.M.props.indexOf(r);if(i>=0)this.M.props.splice(i,1);this.M.props.push({k:r.k=='tree'?'stump':'rubble',u:r.u,v:r.v,i:0,block:0});this.M.ver++;this.ev.push({k:'cut',rk:r.k})}

 think(q){q.cd-=DT;q.tcd-=DT;q.fcd-=DT;q.bcd-=DT;q.want=[0,0];if(q.blind>0)q.blind-=DT;
  if(q.beast&&KIND.maw.life){q.life-=DT;if(q.life<=0){q.dead=(this.tick||1);q.gone=(this.tick||1);this.beasts[q.team]--;q.q=[];this.fx.push({k:'fade',u:q.u,v:q.v,t:this.tick});this.ev.push({k:'fade',team:q.team});return}}
  if(q.sw>=0){q.sw+=DT;if(!q.hd&&q.sw>=.3){q.hd=1;this.release(q)}if(q.sw>=.55)q.sw=-1}
  if(q.pray){this.turn(q,q.pray.cu-q.u,q.pray.cv-q.v);if(this.tick>=q.pray.end&&q.id==q.pray.all[0])this.finishPray(q);return}
  if(q.dash){const D=q.dash,s=SKILL.thrust.speed;q.want=[D.du*s,D.dv*s];D.left-=s*DT;for(const e of this.u)if(e.team!=q.team&&!e.dead&&dist(q.u+D.du*.3,q.v+D.dv*.3,e.u,e.v)<.62+e.r-BODY.r){this.hurt(q,e,KIND[q.kind].atk,{mul:SKILL.thrust.mul});if(this.has(q.team,'kage1'))this.echo.push({at:this.tick+TICK,u:e.u,v:e.v,team:q.team,from:q.id,au:q.u,av:q.v,atk:KIND[q.kind].atk});q.dash=null;q.want=[0,0];q.sw=.3;q.hd=1;return}if(D.left<=0)q.dash=null;return}
  if(q.stag>0){q.stag-=DT;return}
  q.work=0;let o=q.q[0];
  // 持ち替え：武器庫・社まで歩き、4秒で持ち替える。材は持ち替えた時に払う
  if(o&&o.k=='arm'){const B=this.get(o.b);if(!B||B.dead||this.phase!='day'){q.q.shift();q.armT=0;return}const d=dist(q.u,q.v,B.u,B.v)-B.r;if(d>1.05){q.armT=0;this.steer(q,B.u,B.v);return}
   q.work=1;this.turn(q,B.u-q.u,B.v-q.v);q.armT+=DT;if(q.armT>=ECO.arm){q.armT=0;q.q.shift();const A=ARM[o.kind],R=this.res[q.team];if(R.mat<A.mat){this.ev.push({k:'noarm',team:q.team,why:'材が足りない'});return}R.mat-=A.mat;this.setKind(q,o.kind);q.job=null;this.fx.push({k:'armed',u:q.u,v:q.v,t:this.tick});this.ev.push({k:'armed',team:q.team,id:q.id,kind:o.kind})}return}
  if(o&&o.k=='atk'){let T=this.get(o.id);if(!T||T.dead){T=T&&T.isB?null:this.nearEnemy(q,4);if(T)o.id=T.id;else{q.q.shift();q.face=[q.fu,q.fv];o=q.q[0]}}if(T&&!T.dead){// 建物へ向かう途中でも、触れるほど近い敵とは戦う
    if(T.isB){const e=this.contact(q,ENGAGE.moving);if(e&&this.strike(q,e,false))return}this.strike(q,T,true);return}}
  if(o&&o.k=='move'){if(q.guard)q.guard=0;
   // 移動中でも、触れるほど近い敵とは戦う（追いかけず、倒すか離れたら道に戻る）
   const e=this.contact(q,ENGAGE.moving);if(e&&this.strike(q,e,false))return;
   const d=dist(q.u,q.v,o.u,o.v);
   if(d<(o.loose?.9:BODY.arrive)||(!o.loose&&q.stuck>TICK*2.5&&d<1.6)){q.q.shift();q.stuck=0;if(!o.loose){q.face=o.f||[q.fu,q.fv]}return}
   this.steer(q,o.u,o.v,o.cu,o.cv);if(Math.hypot(...q.want)<.01)q.stuck+=3;return}
  // 働き手：攻撃されていなければ働く
  if(this.tick-q.hitT>TICK*2&&this.work(q))return;
  // 命令のない民：届く敵がいれば戦う（追いかけない）。攻撃してきた相手が届くならそちらを先に
  {let e=this.get(q.by);if(!e||e.dead||e.isB||this.tick-q.hitT>TICK*1.5||dist(q.u,q.v,e.u,e.v)>this.range(q,e)+.3)e=this.contact(q,ENGAGE.idle);if(e&&this.strike(q,e,false))return}
  this.turn(q,q.face[0],q.face[1])}
 // 歩く。味方どうしは命令のない方が道をゆずる。敵どうしは押し合う。構えた盾は動かない（石の盾は味方にも押されない）
 moveAll(){const A=this.u.filter(q=>!q.dead);
  for(const q of A){const[wu,wv]=q.want;q.mv=Math.hypot(wu,wv)>.05?1:0;if(q.mv&&!q.dash&&q.sw<0)this.turn(q,wu,wv);q.nu=q.u+wu*DT;q.nv=q.v+wv*DT;if(q.mv)q.an+=Math.hypot(wu,wv)*DT*2.6}
  for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j],du=b.nu-a.nu,dv=b.nv-a.nv;if(du>1.4||du<-1.4||dv>1.4||dv<-1.4)continue;const d=Math.hypot(du,dv),rr=a.r+b.r;if(d>=rr)continue;const o=rr-d,nu=d>1e-5?du/d:1,nv=d>1e-5?dv/d:0;
   let wa=.5,wb=.5;if(a.team==b.team){const ma=a.mv||a.q.length,mb=b.mv||b.q.length;if(ma&&!mb){wa=.15;wb=.85}else if(mb&&!ma){wa=.85;wb=.15}}
   const fixed=q=>q.guard&&this.has(q.team,'ishi1')||q.pray;const fa=a.guard&&(a.team!=b.team||fixed(a))||fixed(a),fb=b.guard&&(a.team!=b.team||fixed(b))||fixed(b);
   if(a.beast&&!b.beast){wa=.1;wb=.9}else if(b.beast&&!a.beast){wa=.9;wb=.1}
   if(fa&&!fb){wa=0;wb=1}else if(fb&&!fa){wa=1;wb=0}else if(fa&&fb){wa=wb=.5}
   a.nu-=nu*o*wa;a.nv-=nv*o*wa;b.nu+=nu*o*wb;b.nv+=nv*o*wb}
  for(const q of A){const ou=q.u,ov=q.v;this.to(q,q.nu,q.nv);if(q.mv&&dist(ou,ov,q.u,q.v)<Math.hypot(...q.want)*DT*.3)q.stuck++;else if(q.mv)q.stuck=Math.max(0,q.stuck-1)}}
 // 地形に沿って動かす。通れない境目は越えない
 to(q,nu,nv){const M=this.M,N=M.N,cu=Math.floor(q.u),cv=Math.floor(q.v),c=this.cl(q);const ok=(u,v)=>{const a=Math.floor(u),b=Math.floor(v);if(a==cu&&b==cv)return true;if(Math.abs(a-cu)>1||Math.abs(b-cv)>1)return false;return M.pass(cu,cv,a-cu,b-cv,c)};
  if(ok(nu,nv)){q.u=nu;q.v=nv}else if(ok(nu,q.v))q.u=nu;else if(ok(q.u,nv))q.v=nv;
  const a=Math.floor(q.u),b=Math.floor(q.v),m=Math.min(.45,q.r*.75);if(!M.pass4(a,b,1,0,c))q.u=Math.min(q.u,a+1-m);if(!M.pass4(a,b,-1,0,c))q.u=Math.max(q.u,a+m);if(!M.pass4(a,b,0,1,c))q.v=Math.min(q.v,b+1-m);if(!M.pass4(a,b,0,-1,c))q.v=Math.max(q.v,b+m);
  q.u=clamp(q.u,.05,N-.05);q.v=clamp(q.v,.05,N-.05)}
 // 月の欠片：落ちる3秒前に影が出る。ひとつは橋のあたり、ひとつは両国の間のどこか
 moonStep(){const R=RULES.moon;for(const m of this.moons){if(!m.set&&this.pt>=m.at-R.warn*TICK){m.set=1;m.spots=[];
   for(let k=0;k<R.count;k++){let u,v;if(k==0){u=17+this.rand()*6;v=16.5+this.rand()*7}else{u=3+this.rand()*34;v=this.M.band[0]+this.rand()*(this.M.band[1]-this.M.band[0])}[u,v]=this.M.near(u,v);m.spots.push([u,v])}this.ev.push({k:'moonwarn'})}
  if(m.set==1&&this.pt>=m.at){m.set=2;for(const[u,v]of m.spots){for(const q of this.u)if(!q.dead&&dist(q.u,q.v,u,v)<R.r+q.r*.5)this.harm(q,R.dmg,'moon');this.fx.push({k:'moonhit',u,v,t:this.tick})}this.ev.push({k:'moonhit'})}}}
 // 夢で通った道を数える（左の崖道・まん中・右の林、水の上）
 track(){if(this.tick%15||this.phase!='night')return;const[a,b]=this.M.band;for(const q of this.u){if(q.dead||q.beast)continue;if(q.v<a||q.v>b)continue;const R=this.stats[q.team].route;R[this.M.lane(q.u)]++;if(this.onWater(q))R.water++}}

 // ── 昼と夢の切り替え ──
 startNight(){this.phase='night';this.pt=0;this.rule=this.opt.rules.length?this.opt.rules[(this.day-1)%this.opt.rules.length]:'';setRule(this.M,this.rule);this.newStats();this.moons=[];this.fx=[];
  this.beasts=[0,0];for(const q of this.u)if(q.beast&&!q.gone&&q.rest){q.rest=0;q.dead=0;q.q=[];q.sw=-1;const h=this.hearth(q.team)||this.M.spawn[q.team],[u,v]=this.M.near(h.u+(q.id%3-1)*1.5,h.v+(q.team?2.6:-2.6));q.u=q.pu=u;q.v=q.pv=v;this.beasts[q.team]++;this.fx.push({k:'summon',u,v,t:this.tick})}
  for(const b of this.b){b.hp0=b.hp;b.crack=0}
  // 寝込んでいた民は夢で戻る（寝床から）。眠りの札：昼に寝込んでいた民1人につき雫3
  for(let t=0;t<2;t++){if(this.has(t,'nemuri1'))this.res[t].drop+=this.slept[t]*3;this.slept[t]=0}
  for(const q of this.u)if(!q.gone&&q.sleep&&(!q.home||!this.get(q.home)||this.get(q.home).dead)){if(this.home(q))q.homeless=0;else this.perish(q,'house')}
  const woke=[0,0],wokeS=[0,0];for(const q of this.u){if(q.gone)continue;if(q.sleep){q.homeless=0;q.sleep=0;q.dead=0;q.hp=q.mx;q.q=[];q.sw=-1;woke[q.team]++;if(q.kind!='bare')wokeS[q.team]++;this.fx.push({k:'wake',u:q.u,v:q.v,t:this.tick})}q.job=null;q.work=0;q.armT=0;q.q=q.q.filter(o=>o.k!='arm')}
  // 夢に入る前の場所を控える。朝はここへ戻る（両国同じ）
  for(const q of this.u)if(!q.gone&&!q.dead&&!q.beast){q.preU=q.u;q.preV=q.v;q.preF=[q.fu,q.fv]}
  // 眠り手：武器のない民は家へ帰って眠る（家の中にいるので戦えず、狙われない）。家がなければ起きたまま
  this.dreamers=[0,0];for(const q of this.u){if(q.gone||q.dead||q.beast||q.kind!='bare'||q.awake)continue;const h=this.get(q.home);if(!h||h.dead||!h.done)continue;this.unsq(q);q.dsleep=1;q.dead=(this.tick||1);q.q=[];q.guard=0;q.u=q.pu=h.u;q.v=q.pv=h.v;this.dreamers[q.team]++}
  // 夜の入り：持っていない札から3枚配る
  this.offer=[0,1].map(t=>{const pool=CARD_IDS.filter(c=>!this.cards[t].includes(c));for(let i=pool.length-1;i>0;i--){const j=Math.floor(this.rand()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}return pool.slice(0,3)});
  this.picked=[null,null];
  if(this.rule=='moon'){const R=RULES.moon;for(let t=R.first;t<NIGHT.sec;t+=R.every)this.moons.push({at:t*TICK,set:0})}
  this.ev.push({k:'night',day:this.day,rule:this.rule,woke,wokeS,beasts:this.beasts.slice()})}
 // 朝：正夢。夢で壊れた建物は崩れ、壊しきれなかった傷は半分だけ残る。夢で倒れた民は寝込む
 morningCome(){const sum=[0,1].map(()=>({lost:[],sleep:0,died:0}));
  // 召喚した生き物は倒されるまで残る。昼の間は姿を消して休み（傷はそのまま）、次の夢でまた出てくる
  for(const q of this.u)if(q.beast&&!q.gone){q.rest=1;q.dead=(this.tick||1);q.q=[];q.guard=0;this.unsq(q)}
  for(const b of this.b){if(b.dead){if(b.dead>=this.tick-this.pt)sum[b.team].lost.push(b.k);continue}if(b.hp<b.hp0)b.hp=b.hp0-(b.hp0-b.hp)/2;b.fire=0;b.ext=0;b.crack=0}
  for(const q of this.u){if(q.gone)continue;if(q.dsleep){q.dsleep=0;q.dead=0;q.hp=q.mx;if(!q.home||!this.get(q.home)||this.get(q.home).dead)this.home(q);const H=this.get(q.home)||this.hearth(q.team);if(H){const[u,v]=this.M.near(H.u,H.v+H.h/2+.3);q.u=q.pu=u;q.v=q.pv=v}continue}if(q.down){q.down=0;q.dead=0;q.q=[];q.guard=0;q.pray=null;q.dash=null;q.hold=0;q.preU=null;if(q.kind!='bare'){this.setKind(q,'bare');sum[q.team].drop=(sum[q.team].drop||0)+1}else q.hp=q.mx;if(!q.home||!this.get(q.home)||this.get(q.home).dead)this.home(q);const H=this.get(q.home)||this.hearth(q.team)||{u:this.M.spawn[q.team].u,v:this.M.spawn[q.team].v,h:0};const[u,v]=this.M.near(H.u,H.v+H.h/2+.3);q.u=q.pu=u;q.v=q.pv=v;sum[q.team].sleep++;this.slept[q.team]++;this.fx.push({k:'wake',u:q.u,v:q.v,t:this.tick});continue}
   else if(!q.beast){q.hp=q.mx;q.q=[];q.guard=0;q.pray=null;q.dash=null;q.hold=0;if(q.preU!=null){q.u=q.pu=q.preU;q.v=q.pv=q.preV;q.fu=q.preF[0];q.fv=q.preF[1]}}q.preU=null}
  this.hist.push({day:this.day,rule:this.rule,card:this.picked.slice(),stats:this.stats.map(s=>({...s,route:{...s.route}})),route:[this.route(0),this.route(1)],sum,people:[this.people(0).length,this.people(1).length]});
  this.morning=sum;setRule(this.M,'');this.rule='';this.phase='morning';this.pt=0;this.fx=[];this.arrows=[];this.echo=[];this.moons=[];
  this.ev.push({k:'morning',day:this.day});
  // 悪夢の浸食：次の朝が5日目以降なら、両国の炉が最大体力の25%ずつ削れる
  const nd=this.day+1;this.erode=0;if(nd>=EROSION.from&&nd<=EROSION.last){this.erode=(nd-EROSION.from+1)*EROSION.step;for(const b of this.b)if(b.k=='hearth'&&!b.dead){const full=BUILD.hearth.hp;b.mx=Math.round(full*(1-this.erode));b.hp=Math.min(b.mx,b.hp-full*EROSION.step);if(b.hp<=0)this.destroy(b,-1)}this.ev.push({k:'erode',k2:this.erode})}
  this.check();
  // 7夜目を越えた朝（8日目の朝）：両国の炉が同時に尽きる。民が多く残った国の勝ち
  if(!this.over&&this.day>=this.opt.days){const a=this.people(0).length,b=this.people(1).length;this.end(a>b?0:b>a?1:-1,'erosion')}
  if(this.opt.auto&&!this.over)this.startDay()}
 startDay(){if(this.phase!='morning')return;this.day++;this.phase='day';this.pt=0;this.morning=null;for(const q of this.u)q.hold=0;this.ev.push({k:'day',day:this.day})}
 // 滅亡：民がいない、または炉を失って次の日暮れまでに建て直せない
 check(){if(this.over)return;const lose=[0,1].map(t=>!this.people(t).length||(this.noHearth[t]&&this.day>this.noHearth[t]&&this.dusk&&!this.hearth(t)));
  if(lose[0]||lose[1])this.end(lose[0]&&lose[1]?-1:lose[0]?1:0,'fall')}

 // 試合後のグラフ用。3秒ごとに両国の数を控える（試合の進みには関わらない）
 sample(){const A=['spear','shield','bow'];this.trend.push({t:this.tick,day:this.day,n:this.phase=='night'?1:0,v:[0,1].map(t=>{const P=this.people(t),R=this.res[t];return[P.length,P.filter(q=>A.includes(q.kind)).length,Math.floor(R.food),Math.floor(R.mat),Math.floor(R.drop),this.b.filter(b=>b.team==t&&!b.dead&&b.done).length,this.u.filter(q=>q.team==t&&q.beast&&!q.gone&&!q.dead).length]})})}
 step(){if(this.over||this.phase=='morning')return;this.tick++;this.pt++;if(this.tick%(TICK*3)==1)this.sample();
  const now=this.cmds.filter(c=>c.at<this.tick);this.cmds=this.cmds.filter(c=>c.at>=this.tick);for(const c of now)this.apply(c);
  if(this.phase=='night'&&NIGHT.cardSec&&this.pt==NIGHT.cardSec*TICK)for(let t=0;t<2;t++)if(!this.picked[t]&&this.offer[t].length)this.pick(t,this.offer[t][0]);
  for(const q of this.u){q.pu=q.u;q.pv=q.v;q.slow=1}
  // 石の足：構えた盾のそばの敵は半分の速さ
  for(const s of this.u)if(s.guard&&!s.dead&&this.has(s.team,'ishi2'))for(const e of this.u)if(e.team!=s.team&&!e.dead&&dist(s.u,s.v,e.u,e.v)<1.6)e.slow=.5;
  // 処理の順で勝負が決まらないよう、刻みごとに民を前からと後ろからで交互に動かす
  // 同じ刻みの打ち合いは、全員が振り終わってからまとめて当てる（処理の順で勝負が決まらない。相打ちもある）
  this.autoSkills();if(this.tick%15==0)this.gateStep();
  this.defer=1;this.pend=[];const od=this.u.slice();for(let i=od.length-1;i>0;i--){const j=Math.floor(this.rand()*(i+1));[od[i],od[j]]=[od[j],od[i]]}for(const q of od)if(!q.dead)this.think(q);
  this.moveAll();this.defer=0;for(const[a,d,b,x]of this.pend)this.hurt(a,d,b,x);this.pend=[];
  if(this.phase=='day')this.hearthFire();
  this.towerFire();
  for(let t=0;t<2;t++)if(this.trainT[t]>0&&this.phase=='day'){this.trainT[t]-=DT;if(this.trainT[t]<=0){this.trainT[t]=0;this.lvl[t]++;this.ev.push({k:'trained',team:t,lv:this.lvl[t]})}}
  for(const a of this.arrows){a.t+=DT;if(a.t>=a.d&&!a.done){a.done=1;const T=this.get(a.to);if(!T||T.dead)continue;
   if(a.ember){this.harm(T,a.atk,'ember');this.fx.push({k:'ember',u:T.u,v:T.v,t:this.tick});continue}
   if(a.b){if(a.fire){T.fire=SIEGE.fire.burn;T.ext=0;T.fireBy=a.team;T.spread=0;this.fx.push({k:'ignite',u:T.u,v:T.v,t:this.tick});this.ev.push({k:'ignite',team:T.team,id:T.id})}else this.hitB({team:a.team,kind:'bow'},T,a.atk,'plain')}
   else this.hurt({id:a.from,team:a.team},T,a.atk,{au:a.au,av:a.av,ah:a.ah,mir:a.mir})}}
  for(const e of this.echo)if(this.tick>=e.at&&!e.done){e.done=1;let b=null,bd=.75;for(const q of this.u)if(q.team!=e.team&&!q.dead){const d=dist(q.u,q.v,e.u,e.v);if(d<bd){bd=d;b=q}}this.fx.push({k:'echo',u:e.u,v:e.v,t:this.tick});if(b)this.hurt({id:e.from,team:e.team},b,e.atk,{au:e.au,av:e.av})}
  this.echo=this.echo.filter(e=>!e.done);if(this.rule=='moon')this.moonStep();this.track();
  // 燃える建物：消さないと20秒で燃え落ちる
  // 眠り手が雫を生む（夢の60秒で1人4）
  if(this.phase=='night')for(let t=0;t<2;t++){const n=this.u.filter(q=>q.team==t&&q.dsleep==1).length;if(n)this.res[t].drop+=n*DROPS.sleeper/NIGHT.sec*DT}
  for(const b of this.b)if(b.fire>0&&!b.dead){if(!b.spread&&b.fireBy!==undefined&&this.perk(b.fireBy).spreadFire&&b.fire<SIEGE.fire.burn-5){b.spread=1;let n=null,nd=3;for(const o of this.b)if(o!==b&&!o.dead&&!o.fire&&o.team==b.team&&BUILD[o.k].wood){const d=dist(o.u,o.v,b.u,b.v)-o.r-b.r;if(d<nd){nd=d;n=o}}if(n){n.fire=SIEGE.fire.burn;n.ext=0;n.fireBy=b.fireBy;n.spread=0;this.fx.push({k:'ignite',u:n.u,v:n.v,t:this.tick});this.ev.push({k:'ignite',team:n.team,id:n.id})}}
   b.fire-=DT;b.hp-=b.mx/SIEGE.fire.burn*DT;if(this.phase=='night')b.crack=1;if(b.hp<=0)this.destroy(b,1-b.team);else if(b.fire<=0)b.fire=0}
  // 炉が民を産む（昼だけ。10秒に1人、食30、空いた寝床が要る）
  // 城に上げる：昼だけ進む30秒。その間は民が生まれない
  for(let t=0;t<2;t++)if(this.upT[t]>0&&this.phase=='day'){this.upT[t]-=DT;if(this.upT[t]<=0){this.upT[t]=0;this.rank[t]=1;this.ev.push({k:'castle',team:t})}}
  if(this.phase=='day')for(let t=0;t<2;t++){const h=this.hearth(t);if(!h||this.upT[t]>0)continue;this.bornT[t]+=DT;if(this.bornT[t]<ECO.born.sec)continue;const R=this.res[t];if(R.food<ECO.born.food||this.people(t).length>=this.cap(t))continue;
   this.bornT[t]=0;R.food-=ECO.born.food;const sp=this.M.spawn[t],[u,v]=this.M.near(h.u,h.v+(t?-2.2:2.2));const q=this.add('bare',t,-1,u,v,sp.fu,sp.fv);this.home(q);this.total[t].born++;this.fx.push({k:'born',u,v,t:this.tick});this.ev.push({k:'born',team:t,id:q.id})}
  this.arrows=this.arrows.filter(a=>!a.done);this.fx=this.fx.filter(f=>this.tick-f.t<TICK*2.5);
  // 死んだ民は少しして片づける
  if(this.tick%TICK==0){const rm=this.u.filter(q=>q.gone&&this.tick-q.gone>TICK*3);if(rm.length){for(const q of rm)this.byId.delete(q.id);this.u=this.u.filter(q=>!rm.includes(q))}}
  this.check();
  if(!this.over&&this.pt>=this.len*TICK){if(this.phase=='day')this.startNight();else this.morningCome()}}
 end(win,why){this.sample();this.over={win,why,tick:this.tick,day:this.day};this.ev.push({k:'over',win})}
 route(t){const R=this.stats[t].route,best=['left','center','right'].sort((a,b)=>R[b]-R[a])[0];if(R[best]<6)return'';return best=='center'&&this.rule=='mirror'&&R.water>8?'water':best}
}
