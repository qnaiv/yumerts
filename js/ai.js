// CPU。人と同じ命令の列を使い、決まりの判定はすべて sim.js がする（CPU だけにできることはない）
// 強さは手数（1分に出せる命令の数・動き出しの速さ）と賢さ（判断のしかた）だけで変える（企画書「CPU」の表）
// かんたん：一番近い敵を狙う。日暮れに隊を戻し忘れる。昼は攻めない
// ふつう：傷ついた民を下げる。今夜使える道を選び、日暮れに隊を並べる。社を建てて召喚もする
// むずかしい：倒した民の家を狙う。敵の横と背中へ回り込む。敵の兵の数に合わせて武器を持たせる
class Cpu{
 constructor(sim,team,kind){this.S=sim;this.team=team;this.kind=kind;this.C={...CPU[kind]};this.lv={easy:0,normal:1,hard:2}[kind];this.apm=this.C.apm;this.next=TICK*1.5|0;this.k=0;this.lane=null;this.pickStyle();if(!this.on('summon'))this.C.summon=0}
 on(id){return this.lv!=null&&TACTICS[id].on[this.lv]==1}
 // 試合ごとの作戦（ふつう以上）。自分の世界の持ち味に寄せつつ、試合の種で揺らぐ。決まりは同じで、変わるのは選び方だけ
 //  召喚：社を早く建て巫をそろえる（和は巫が1人少なくて済む） / 弓：弓を多く持たせる（硝子は火が移る）
 //  槍：槍で押す（雲は崖を登れる） / 守り：盾と弓で固め、日暮れの並びを炉の近くに（機械は柵と石垣）
 pickStyle(){const S=this.S,t=this.team,w=S.worlds?S.worlds[t]:(S.opt.worlds||[])[t];const W={wa:{summon:5,spear:2,guard:2,bow:1},kikai:{guard:4,bow:3,spear:2,summon:1},hari:{bow:5,spear:3,summon:2},kumo:{spear:5,guard:2,summon:3}}[w]||{spear:1,bow:1,guard:1,summon:1};
  if(!this.on('style')){this.style='spear';return}const r=rng((S.opt.seed||1)*131+t*977+7);let tot=0;for(const k in W)tot+=W[k];let x=r()*tot;this.style=Object.keys(W)[0];for(const k in W){x-=W[k];if(x<0){this.style=k;break}}
  if(this.style=='summon')this.C.summon=Math.max(1,(this.C.summon||3)-1);if(this.style!='summon'&&this.C.summon)this.C.summon+=1;
  this.r=r;this.plan=this.pickPlan('',0)}
 // 作戦：速攻（昼から兵で攻める）・内政（城と人を先に）・嫌がらせ（少人数で何度も、敵の兵のいない所を突く）・守り（自陣で迎え撃ち、手薄になったら逆襲）
 // 試合ごとに世界の持ち味と種で選び、夢で負けたら別の作戦に変える（どれもプレイヤーと同じ命令しか使わない）
 pickPlan(avoid,losing){if(!this.on('style'))return'plain';const W={rush:2,boom:2,harass:2,turtle:1};const add={spear:'rush',summon:'boom',bow:'harass',guard:'turtle'}[this.style];if(add)W[add]+=2;
  if(losing){W.turtle+=2;W.harass+=2;W.rush=Math.max(0,W.rush-1)}if(avoid)W[avoid]=0;let tot=0;for(const k in W)tot+=W[k];let x=this.r()*tot;for(const k in W){x-=W[k];if(x<0)return k}return'turtle'}
 is(p){return this.plan==p||this.plan2==p}
 // 観戦用：いま使った手を覚える（同じ手が続けば1つにまとめる）
 did(id){const L=this.acts||(this.acts=[]);if(L.length&&L[0].id==id){L[0].t=this.S.tick;return}L.unshift({id,t:this.S.tick});if(L.length>4)L.pop()}
 // 作戦の見直し（むずかしい）：作戦を始めたときと比べて、兵の強さの比と民の数の差がどう動いたかを見続ける
 //  少し分が悪くなれば、いまの形勢に合う作戦を2つ目に足して合わせ技に。はっきり悪くなれば、2つ目を主に切り替える
 //  うまく行き始めたら2つ目を外す。根拠がたまったときだけ変えるので、変えすぎない
 watchPlan(){const S=this.S,t=this.team;if(!this.on('hybrid')||this.plan=='plain')return;
  // 昼と夢の変わり目ごとに見る（寝込みで兵の数が昼と夢で揺れるので、寝込みも含めた兵の総力で比べる）
  const key=S.day+S.phase;if(this.wpKey==key)return;this.wpKey=key;const tot=tm=>S.u.filter(q=>q.team==tm&&!q.gone&&(q.kind!='bare'||q.beast)).reduce((a,q)=>{const K=KIND[q.kind];return a+(q.beast?1500:q.kind=='miko'?20:K.hp*K.atk/K.cd)},0);
  const r=Math.max(1,tot(t))/Math.max(1,tot(1-t)),pd=S.people(t).length-S.people(1-t).length;
  if(!this.base)this.base={r,pd};const e=Math.log(r/this.base.r)+(pd-this.base.pd)*.05;
  const fit=r<.8?(this.is('turtle')?'harass':'turtle'):r>1.3?'rush':(this.plan=='boom'?'harass':'boom');
  const k=1+.5*(this.sw||0);// 切り替えるたびに、次に変えるのに要る根拠を増やす
  if(!this.plan2&&e<-.3*k&&fit!=this.plan){this.plan2=fit;this.base={r,pd}}
  else if(this.plan2&&e<-.4*k&&r<.9){this.plan=this.plan2;this.plan2=null;this.sw=(this.sw||0)+1;this.base={r,pd}}
  else if(this.plan2&&e>.3){this.plan2=null;this.base={r,pd}}}
 // 朝ごとに前の夢をふり返り、負けていたら作戦を変える
 review(){const S=this.S,t=this.team;if(this.rvDay==S.day)return;this.rvDay=S.day;if(!this.on('adapt')||this.on('hybrid')||!S.hist.length)return;const h=S.hist[S.hist.length-1];
  const myDown=h.stats[1-t].kill,theirDown=h.stats[t].kill,myLost=h.sum[t].lost.length,theirLost=h.sum[1-t].lost.length;
  if(myDown>theirDown+1||myLost>theirLost){this.losses=(this.losses||0)+1;this.plan=this.pickPlan(this.plan,1)}else this.losses=0}
 pw(tm){return this.S.alive(tm).filter(q=>!q.down&&(q.kind!='bare'||q.beast)).reduce((a,q)=>a+this.pow(q),0)}
 // 持たせる武器の並び。作戦ごとの並びに、むずかしいは相手の兵の組み合わせへの返しを混ぜる（槍には弓、盾には槍、弓には盾と槍）
 armMix(){const S=this.S,t=this.team,C=this.C;const base={spear:['spear','spear','bow','shield','spear','bow'],bow:['bow','spear','bow','bow','shield','spear'],guard:['shield','bow','spear','shield','bow','spear'],summon:['spear','bow','shield','spear','bow','spear']}[this.style]||['spear','shield','spear','bow','spear','bow','shield'];
  let m=base;if(this.on('counterMix')){const f=S.u.filter(q=>q.team!=t&&!q.gone&&!q.beast),n=k=>f.filter(q=>q.kind==k).length,sp=n('spear'),sh=n('shield'),bw=n('bow');const top=Math.max(sp,sh,bw);
   if(top>=2){const c=top==sp?'bow':top==sh?'spear':'shield';m=[c,base[0],c,base[1],base[2],c]}}
  return m.filter(k=>S.canKind(t,k))}

 // 建物を置く場所を炉のまわりから探す（敵の側へは置かない）
 // 敵の炉の側に寄せて置く（見張り櫓など）
 // 道をしぼる：自陣の3本道それぞれ、炉から敵の側へ7〜9マスの所に、真ん中が門で両脇が堀の横一列を作る。置けるマスだけ
 chokeNext(){const S=this.S,t=this.team,h=S.hearth(t);if(!h)return null;const e=S.hearth(1-t)||S.M.spawn[1-t],sg=Math.sign(e.v-h.v)||1;
  if(!this.chk){this.chk=[];for(const l of ['left','center','right']){const lu=Math.round(this.laneU(l));for(const dv of [8,7,9]){const v=Math.round(h.v+sg*dv);const row=[];for(let k=-2;k<=2;k++){const u=lu+k,kk=k==0?'gate':'moat';if(!S.canPlace(t,kk,u,v))row.push({k:kk,u,v})}if(row.some(c=>c.k=='gate')&&row.length>=3){this.chk.push(...row);break}}}}
  while(this.chk.length){const c=this.chk[0];if(S.b.some(b=>!b.dead&&b.bu==c.u&&b.bv==c.v)){this.chk.shift();continue}if(S.canPlace(t,c.k,c.u,c.v)){this.chk.shift();continue}return c}return null}
 spotToward(k){const S=this.S,t=this.team,h=S.hearth(t)||S.M.spawn[t],e=S.hearth(1-t)||S.M.spawn[1-t],D=BUILD[k];let best=null,bd=1e9;
  for(let r=3;r<8;r++)for(let a=0;a<16;a++){const an=a/16*TAU,u=Math.round(h.u+Math.cos(an)*r-D.w/2),v=Math.round(h.v+Math.sin(an)*r-D.h/2);if(S.canPlace(t,k,u,v))continue;const d=dist(u,v,e.u,e.v)+r*.5;if(d<bd){bd=d;best=[u,v]}}return best}
 spot(k){const S=this.S,t=this.team,h=S.hearth(t)||S.M.spawn[t],D=BUILD[k],N=S.M.N,hv=t?N-h.v:h.v;
  // 両国で同じ置き方になるよう、自分（下側）の向きで探し、相手側は鏡写しにする
  for(let r=3;r<10;r++)for(let a=0;a<16;a++){const an=a/16*TAU+r,u=Math.round(h.u+Math.cos(an)*r-D.w/2),v0=Math.round(hv+Math.sin(an)*r-D.h/2);
   if(v0<hv-1-D.h)continue;const v=t?N-D.h-v0:v0;if(!S.canPlace(t,k,u,v))return[u,v]}return null}
 step(){const S=this.S,t=this.team;if(!this.apm||S.over||S.phase=='morning'||S.tick<this.next)return;this.next=S.tick+Math.round(TICK*60/this.apm);
  // 賢いCPUは、雫が余っていて社があれば、一度だけ札を引き直す
  if(S.phase=='night'&&!S.picked[t]&&S.offer[t].length&&this.on('reroll')&&this.rr!=S.day&&S.res[t].drop>=DROPS.reroll+(this.C.summon?KIND.maw.cost:0)+20&&S.b.some(b=>b.team==t&&b.k=='shrine'&&b.done&&!b.dead)){this.rr=S.day;S.push({t:'reroll',team:t});return}
  if(S.phase=='night'&&!S.picked[t]&&S.offer[t].length){S.push({t:'card',team:t,id:this.pickCard()});return}
  // 家の競り合い（race を持つ強さ）：夢では、兵は敵の灯りの家を壊しに行く。守りに戻るのは、敵が自分の灯りの家に取りついていて、自分の兵がその近くにいるときだけ
  if(S.phase=='day')this.review();this.watchPlan();
  if(S.phase=='night'){this.watchOpp();if(this.guardStep())return}
  if(S.phase=='day'&&this.raidWork())return;
  if(S.phase=='night'&&this.C.race&&this.on('race')){if(this.race())return}
  // 守りが先：自分の民や建物が襲われていたら、昼でも夢でもまず応える
  else if(this.defend())return;
  if(this.repair())return;
  if(this.ready())return;
  if(S.phase=='night')return this.night()
  return this.dayStep()}
 // 札：かんたんは左端。賢いCPUは自分の兵に合う札
 pickCard(){const S=this.S,t=this.team,o=S.offer[t];if(!this.on('card'))return o[0];const ks=S.alive(t).map(q=>q.kind),n=k=>ks.filter(x=>x==k).length;
  const sc=id=>id.startsWith('kage')?n('spear')*2:id.startsWith('ishi')?n('shield')*2:id.startsWith('karasu')?ks.length:0;return o.slice().sort((a,b)=>sc(b)-sc(a))[0]}
 squads(){const S=this.S,t=this.team;return S.squads[t].map(ids=>ids.filter(i=>{const q=S.get(i);return q&&!q.dead})).filter(a=>a.length)}
 cen(ids){const S=this.S;return[ids.reduce((a,i)=>a+S.get(i).u,0)/ids.length,ids.reduce((a,i)=>a+S.get(i).v,0)/ids.length]}
 // 今夜の決まりに合う道（鏡の川は川の上、高さ逆さまは崖を避ける）。空いている道を好む
 pickLane(){const S=this.S,M=S.M,t=this.team,r=S.opt.rules.length?S.opt.rules[(S.day-1)%S.opt.rules.length]:'';
  const foe=S.alive(1-t).filter(q=>q.kind!='bare');const cnt={left:0,center:0,right:0};for(const q of foe)cnt[M.lane(q.u)]++;if(this.on('towerAvoid'))for(const b of S.b)if(b.team!=t&&!b.dead&&b.k=='tower')cnt[M.lane(b.u)]+=2;
  const opts=['left','center','right'].filter(l=>!(r=='invert'&&l=='left')&&!(l=='right'&&S.M.res.filter(x=>!x.gone&&x.u>28&&x.v>15&&x.v<24).length>30&&M.flavor.gap<0));
  if(r=='mirror'&&this.on('ruleAdapt'))return'center';const rot=(S.opt.seed+S.day*7+t*3)%3,ord=l=>(['left','center','right'].indexOf(l)+rot)%3;return opts.sort((a,b)=>cnt[a]-cnt[b]||ord(a)-ord(b))[0]||'center'}
 laneU(l){return l=='left'?6:l=='right'?(this.S.M.flavor.gap>0?this.S.M.flavor.gap+.5:33):20}
 dayStep(){this.rallied=0;const S=this.S,t=this.team,R=S.res[t],me=S.people(t),pop=me.length,C=this.C;
  // 隊のない兵は隊にする
  // 城に上げる（民が上限に近く、食と材が足りるとき）。かんたんは4日目から
  if(!S.rank[t]&&!S.upT[t]&&pop>=S.limit(t)-1&&!S.canCastle(t)&&R.mat>=CASTLE.mat+(C.smart?20:60)){S.push({t:'castle',team:t});return}
  // 寝床のない寝込みの民がいれば、何より先に家を建てる（日暮れまでに寝床がないと死ぬ）。どの強さでも
  if(S.u.some(q=>q.team==t&&q.homeless&&!q.gone)&&R.mat>=BUILD.house.mat&&!S.b.some(b=>b.team==t&&b.k=='house'&&!b.dead&&!b.done)){const p=this.spot('house');if(p){S.push({t:'build',team:t,k:'house',u:p[0],v:p[1]});return}}
  // 賢いCPUは、昼の間は隊を1つだけ残してほどき、兵にも働かせる。日暮れの少し前にまた隊にする
  const free=C.smart&&S.left>25&&!this.alarm&&!this.threat;
  if(free){const sq=this.squads();if(sq.length>1){S.push({t:'ungroup',team:t,ids:sq[sq.length-1]});return}}
  const loose=free?[]:S.alive(t).filter(q=>q.kind!='bare'&&q.sq<0&&!q.beast);
  // 巫は召喚できる人数がそろうまで1つの隊にまとめる
  if(C.summon){const mk=loose.filter(q=>q.kind=='miko');if(mk.length>=S.mikoNeed(t)){const g=mk.concat(loose.filter(q=>q.kind=='shield')).slice(0,5);S.push({t:'group',team:t,ids:g.map(q=>q.id)});return}
   const ms=this.squads().find(ids=>ids.some(i=>S.get(i).kind=='miko'));if(mk.length&&ms&&ms.length<6){S.push({t:'group',team:t,ids:ms.concat(mk.map(q=>q.id))});return}}
  const lo=loose.filter(q=>q.kind!='miko'||!C.summon);if(lo.length>=3||(lo.length&&S.dusk)){S.push({t:'group',team:t,ids:lo.slice(0,5).map(q=>q.id)});return}
  if(!C.arm||!this.on('armDusk'))return;
  const has=k=>S.b.some(b=>b.team==t&&b.k==k&&!b.dead),count=k=>S.b.filter(b=>b.team==t&&b.k==k&&!b.dead).length;
  if(this.on('dojo')&&!this.saveC&&S.phase=='day'&&!S.canTrain(t)&&S.res[t].mat>=TRAIN.mat[S.lvl[t]]){this.did('train');S.push({t:'train',team:t});return}
  // 日暮れ：賢いCPUは今夜の道の入り口に隊を並べる
  if(S.dusk&&this.on('awakeUse')&&this.awD!=S.day){this.awD=S.day;const bare=S.u.filter(q=>q.team==t&&!q.gone&&!q.dead&&q.kind=='bare'&&!q.beast),want=this.pw(1-t)>this.pw(t)*1.3&&this.pw(t)>0;const ch=bare.filter(q=>!!q.awake!=want);if(ch.length){if(want)this.did('awakeUse');S.push({t:'awake',team:t,ids:ch.map(q=>q.id),on:want});return}}
  if(S.dusk&&this.on('ready')){if(!this.lane)this.lane=this.pickLane();const sq=this.squads();const k=this.k++%Math.max(1,sq.length);if(sq[k]){const u=this.laneU(this.lane);let v=this.is('turtle')||this.is('boom')&&!S.rank[t]?(t?10.5:29.5):t?13.5:26.5;
   // 昼のうちに前へ：こちらの兵が相手より強ければ、並ぶ場所を敵陣へ3マス寄せる（朝もそこから始まる）
   if(this.on('advance')){const pw=tm=>S.alive(tm).filter(q=>!q.down&&q.kind!='bare').reduce((a,q)=>a+this.pow(q),0);const r=pw(t)/Math.max(1,pw(1-t));if(r>=.9){const ev=S.alive(1-t).filter(q=>!q.down&&q.kind!='bare').map(q=>q.v),front=ev.length?(t?Math.min(...ev):Math.max(...ev)):(t?40:0);let dv=Math.min(5,(r-.9)*8+1);this.did('advance');v=t?Math.min(v+dv,front-3):Math.max(v-dv,front+3)}}
   // 弓は隊の1.5マス後ろに
   const bw=this.on('bowBack')?sq[k].filter(i=>S.get(i).kind=='bow'):[],fr=sq[k].filter(i=>!bw.includes(i));
   if(fr.length)S.push({t:'move',team:t,ids:fr,u,v,face:[0,t?1:-1]});if(bw.length)S.push({t:'move',team:t,ids:bw,u,v:v+(t?-1.5:1.5),face:[0,t?1:-1]});return}}
  if(!S.dusk)this.lane=null;
  if(!S.hearth(t)&&!has('hearth')&&R.mat>=BUILD.hearth.mat){const p=this.spot('hearth');if(p){S.push({t:'build',team:t,k:'hearth',u:p[0],v:p[1]});return}}
  // 食が余って材が足りないときは、畑や漁の働き手を木と岩へ回す（ふつう以上）。決めた仕事は次に言うまで続く
  // 城を急ぐ：民が上限に近づいたら、城の食と材がたまるまで畑・社・余分な持ち替えを控える（ふつう以上）
  this.saveC=this.on('castleRush')&&!S.rank[t]&&!S.upT[t]&&pop>=S.limit(t)-2;if(this.saveC)this.did('castleRush');
  if(this.on('workers')&&R.food>(this.saveC?CASTLE.food+40:150)&&R.mat<60&&(this.k++%20)==0){const on=S.workers(t).filter(q=>q.job&&(q.job.t=='field'||q.job.t=='fish'));const n=Math.ceil(on.length/2);
   if(n){const h=S.hearth(t)||S.M.spawn[t];const rs=S.M.res.filter(r=>!r.gone&&r.left>0&&dist(h.u,h.v,r.u,r.v)<22&&S.standAt(r)).sort((a,b)=>dist(h.u,h.v,a.u,a.v)-dist(h.u,h.v,b.u,b.v));
    if(rs.length){const q=on[0],r=rs[(q.id)%Math.min(rs.length,4)];S.push({t:'job',team:t,ids:[q.id],target:r.id});return}}}
  if(this.on('workers')&&R.food<60&&(this.k++%20)==0){const on=S.workers(t).filter(q=>q.fix&&q.job&&(q.job.t=='tree'||q.job.t=='quarry'));const fl=S.b.find(b=>b.team==t&&b.k=='field'&&b.done&&!b.dead);if(on.length&&fl){S.push({t:'job',team:t,ids:[on[0].id],target:fl.id});return}}
  // 召喚の生き物は倒されるまで残るので、雫がたまったら材をためて社を建てる（ふつう以上）。ためている間は畑・家・持ち替えを控える
  const wantShr=C.summon&&!has('shrine')&&R.drop>=BUILD.shrine.drop+KIND.maw.cost&&has('armory')&&!this.threat;
  if(wantShr&&!this.saveC&&R.mat>=BUILD.shrine.mat){const p=this.spot('shrine');if(p){S.push({t:'build',team:t,k:'shrine',u:p[0],v:p[1]});return}}
  if(wantShr&&!this.saveC&&S.left>25)return;
  {const sh=S.b.find(b=>b.team==t&&b.k=='shrine'&&b.done&&!b.dead);if(C.summon&&sh&&!this.threat&&S.beasts[t]<NIGHT.maxBeasts&&R.drop>=KIND.maw.cost){const mk=S.u.filter(q=>q.team==t&&!q.gone&&(q.kind=='miko'||q.q.some(o=>o.kind=='miko'))).length;
   if(mk<S.mikoNeed(t)){if(R.mat<15)return;const w=S.workers(t).filter(q=>q.kind=='bare'&&!q.q.length);if(w.length>2){S.push({t:'arm',team:t,ids:[w[w.length-1].id],kind:'miko',b:sh.id});return}}}}
  // 賢いCPUは武器庫を先に建て、食べ物が尽きるほど家を増やさない
  if(pop>=S.cap(t)-1&&R.mat>=BUILD.house.mat&&count('house')<(S.rank[t]||S.upT[t]?6:(C.smart?4:3))+(S.rank[t]?0:0)&&(!C.smart||(has('armory')||count('house')<3)&&R.food>=20)){const p=this.spot('house');if(p){S.push({t:'build',team:t,k:'house',u:p[0],v:p[1]});return}}
  if(!has('armory')&&R.mat>=BUILD.armory.mat&&(count('house')>=2||S.alive(1-t).some(q=>q.kind!='bare'&&!q.beast))){const p=this.spot('armory');if(p){S.push({t:'build',team:t,k:'armory',u:p[0],v:p[1]});return}}
  // 防衛施設：守り・内政の作戦か負けが込んだら見張り櫓を敵側に。内政は鍛錬場で鍛えてから一気に持ち替える
  if(this.on('tower')&&!this.saveC&&has('armory')&&R.mat>=BUILD.tower.mat&&!S.b.some(b=>b.team==t&&b.k=='tower'&&!b.dead&&!b.done)&&count('tower')<((this.is('turtle')||this.losses)?2:this.is('boom')?1:0)&&S.limit(t)>S.people(t).length-1){const p=this.spotToward('tower');if(p){this.did('tower');S.push({t:'build',team:t,k:'tower',u:p[0],v:p[1]});return}}
  if(this.on('choke')&&!this.saveC&&has('armory')&&(this.is('turtle')||this.losses)&&S.day>=2){const p=this.chokeNext();if(p&&R.mat>=BUILD[p.k].mat){this.did('choke');S.push({t:'build',team:t,k:p.k,u:p.u,v:p.v});return}}
  if(this.on('dojo')&&!this.saveC&&has('armory')&&!has('dojo')&&R.mat>=BUILD.dojo.mat&&(this.is('boom')||this.is('turtle')||S.day>=3)){const p=this.spot('dojo');if(p){this.did('dojo');S.push({t:'build',team:t,k:'dojo',u:p[0],v:p[1]});return}}
  if(count('field')<(C.smart?4:3)&&R.mat>=40+(this.saveC?CASTLE.mat:0)&&(R.food<80||pop>=S.cap(t)-2)){const p=this.spot('field');if(p){S.push({t:'build',team:t,k:'field',u:p[0],v:p[1]});return}}
  if(C.summon&&!this.saveC&&!has('shrine')&&R.mat>=BUILD.shrine.mat+20&&R.drop>=BUILD.shrine.drop){const p=this.spot('shrine');if(p){S.push({t:'build',team:t,k:'shrine',u:p[0],v:p[1]});return}}
  // 武器を持たせる。かんたんは日暮れ前に日ごとに少しずつ。賢いCPUは敵の兵の数に合わせ、昼の後半から
  const arm=S.b.find(b=>b.team==t&&b.k=='armory'&&!b.dead&&b.done),shr=S.b.find(b=>b.team==t&&b.k=='shrine'&&!b.dead&&b.done);
  // 内政の作戦で鍛錬場を使うときは、1段鍛え終えるまで持ち替えを控えて材を残す（3日目まで、敵が攻めてきたらやめる）
  this.saveD=this.on('dojo')&&this.is('boom')&&S.lvl[t]<1&&S.day<=3&&!S.u.some(q=>q.team!=t&&!q.dead&&!q.beast&&q.kind!='bare'&&dist(q.u,q.v,(S.hearth(t)||S.M.spawn[t]).u,(S.hearth(t)||S.M.spawn[t]).v)<12);
  if(arm&&!this.saveD&&(S.left<(C.smart?55:35)||this.is('rush')||this.is('harass')||this.is('turtle')&&this.losses)){const sol=S.u.filter(q=>q.team==t&&!q.gone&&!q.beast&&(q.kind!='bare'||q.q.some(o=>o.k=='arm'))),foe=(this.fd==S.day?this.fN:(this.fd=S.day,this.fN=S.u.filter(q=>q.team!=t&&!q.gone&&!q.beast&&q.kind!='bare').length));
   let want=Math.min(pop-3,Math.max(2,Math.ceil(foe*(.6+.4*C.army))));if(this.on('armCount'))want=Math.min(pop-2,Math.max(foe+1,Math.min(want,3)));if(this.saveC)want=Math.min(want,foe+1);if(this.is('rush'))want=Math.max(want,Math.min(pop-3,Math.ceil(pop*.5)));if(this.is('boom')&&!S.rank[t])want=Math.min(want,Math.max(2,foe));if(this.is('turtle'))want=Math.max(want,Math.min(pop-3,foe+2));if(this.on('counterMix'))want=Math.max(want,Math.min(foe+1,pop-3));
   if(sol.length<want&&R.mat>=15){const w=S.workers(t).filter(q=>q.kind=='bare'&&!q.q.length);if(w.length){
     const nm=sol.filter(q=>q.kind=='miko'||q.q.some(o=>o.kind=='miko')).length;
     if(shr&&C.summon&&nm<S.mikoNeed(t)){S.push({t:'arm',team:t,ids:[w[w.length-1].id],kind:'miko',b:shr.id});return}
     const mix=C.smart?this.armMix():['spear','shield','spear','bow','spear','bow','shield'].filter(k=>S.canKind(t,k));const k=mix[sol.length%mix.length];S.push({t:'arm',team:t,ids:[w[w.length-1].id],kind:k,b:arm.id});return}}}}
 // 守り。敵が自分の建物や民（隊に入っていない民）に寄ってきたら、気づくまでの間（react）をおいて応える
 // 兵の隊を呼び戻して一番害をなす敵を狙う。民は数で勝っていれば囲んで戦い、負けていれば炉や兵のほうへ逃げる
 // 去ったら、止めていた働き手を仕事に戻す
 defend(){const S=this.S,t=this.team,C=this.C,foe=S.alive(1-t).filter(q=>!q.down),mine=S.alive(t).filter(q=>!q.down);
  const bs=S.b.filter(b=>b.team==t&&!b.dead),home=mine.filter(q=>!q.beast&&q.sq<0);
  const near=(e)=>bs.some(b=>dist(b.u,b.v,e.u,e.v)<b.r+5)||home.some(q=>dist(q.u,q.v,e.u,e.v)<4.5);
  const th=foe.filter(near);
  if(!th.length){this.alarm=0;this.commit=0;if(S.phase=='day'){const idle=home.filter(q=>q.hold&&!q.q.length&&!q.job);if(idle.length){S.push({t:'ungroup',team:t,ids:idle.map(q=>q.id)});return true}}return false}
  if(!this.alarm)this.alarm=S.tick;if((S.tick-this.alarm)/TICK<C.react)return false;
  // 狙う敵：民や建物に一番近い敵。賢いCPUは弱っている敵と、囲める敵を先に
  const harm=e=>Math.min(...home.map(q=>dist(q.u,q.v,e.u,e.v)),...bs.map(b=>dist(b.u,b.v,e.u,e.v)-b.r),9);
  // 夢の間は、眠り手のいる家（灯りの家）に寄った敵を何より先に狙う（壊されると中の民が倒れ、寝床がなければ死ぬ）
  const lit=S.phase=='night'?bs.filter(b=>b.k=='house'&&S.u.some(q=>q.home==b.id&&q.dsleep)):[];
  const sc=e=>harm(e)+(C.smart?e.hp/e.mx*2-mine.filter(q=>q.kind!='bare'&&dist(q.u,q.v,e.u,e.v)<4).length*.8:0)-(lit.some(b=>dist(b.u,b.v,e.u,e.v)<b.r+3)?(C.smart?6:2):0);
  const e=th.slice().sort((a,b)=>sc(a)-sc(b))[0];
  const lo=mine.filter(q=>dist(q.u,q.v,e.u,e.v)<5).length,le=foe.filter(q=>dist(q.u,q.v,e.u,e.v)<5).length;
  const ph=this.k++%2;
  // 兵の隊：近い隊から（むずかしいは全部、ふつうは20マス、かんたんは12マス以内）。もうその敵か近くの敵と戦っている隊は動かさない
  if(ph==0&&S.phase=='night'){const R=C.smart>1?99:C.smart?20:12;for(const ids of this.squads()){const L=ids.map(i=>S.get(i)),[cu,cv]=this.cen(ids);if(dist(cu,cv,e.u,e.v)>R)continue;
    if(L.some(q=>q.q[0]&&q.q[0].k=='atk'&&th.some(x=>x.id==q.q[0].id)))continue;if(L.some(q=>S.nearEnemy(q,1.5)))continue;S.push({t:'atk',team:t,ids,target:e.id});return true}}
  // 夢：倒れても死なないので、民も兵もまとまって迎え撃つ。賢いCPUは数で負けていれば炉のまわりへ集まってから当たる
  if(S.phase=='night'){const R=C.smart>1?99:C.smart?20:8,near=mine.filter(q=>dist(q.u,q.v,e.u,e.v)<R&&(q.sq<0||C.smart)),busy=q=>q.q[0]&&q.q[0].k=='atk'&&th.some(x=>x.id==q.q[0].id);
   const fe=foe.filter(q=>dist(q.u,q.v,e.u,e.v)<6).length;
   // 背中を向けると2倍の被害なので、もう敵と触れている民は下げない。集まるのは敵がまだ離れているときだけ
   const contact=near.some(q=>S.nearEnemy(q,2.5));
   if(this.on('gather')&&near.length<fe*.8&&!contact){const h=S.hearth(t)||S.M.spawn[t],ids=near.filter(q=>dist(q.u,q.v,h.u,h.v)>2.5&&!(q.q[0]&&q.q[0].k=='move')).map(q=>q.id);if(ids.length){S.push({t:'move',team:t,ids,u:h.u,v:h.v+(t?2.5:-2.5)});return true}
    // 集まったら、炉に一番近い敵へみんなで当たる
    this.did('gather');const g=mine.filter(q=>dist(q.u,q.v,h.u,h.v)<5&&!busy(q));const tg=th.slice().sort((a,b)=>dist(a.u,a.v,h.u,h.v)-dist(b.u,b.v,h.u,h.v))[0];if(g.length&&dist(tg.u,tg.v,h.u,h.v)<7){S.push({t:'atk',team:t,ids:g.map(q=>q.id),target:tg.id});return true}return false}
   // 賢いCPUは、自分たちのかたまりに一番近い敵へ全員で当たり、倒したら次へ（数で囲み返す）
   if(this.on('focus')&&near.length){const cu=near.reduce((a,q)=>a+q.u,0)/near.length,cv=near.reduce((a,q)=>a+q.v,0)/near.length;let f=this.df&&S.get(this.df);if(!f||f.dead||f.down||dist(cu,cv,f.u,f.v)>8){f=null;let fd=1e9;for(const x of foe){const d=dist(cu,cv,x.u,x.v);if(d<fd){fd=d;f=x}}this.df=f&&f.id}
    // 今の相手より倍近く弱った敵がかたまりのすぐそば（4マス以内）にいれば乗り換える
    if(f&&this.on('weakSwitch')){const w=foe.filter(x=>!x.down&&x.id!=f.id&&x.hp<f.hp*.6&&near.some(m=>dist(m.u,m.v,x.u,x.v)<4)).sort((a,b)=>a.hp-b.hp)[0];if(w){f=w;this.df=w.id}}
    this.did('focus');const ids=near.filter(q=>!(q.q[0]&&q.q[0].k=='atk'&&q.q[0].id==f.id)).map(q=>q.id);if(ids.length){S.push({t:'atk',team:t,ids,target:f.id});return true}return false}
   const ids=near.filter(q=>!busy(q)).slice(0,12).map(q=>q.id);if(ids.length){S.push({t:'atk',team:t,ids,target:e.id});return true}return false}
  return this.defendDay(th,e,mine,foe,home)}
 // 相手の攻め方を覚える：夢の間に自分の炉の12マス内へ来た敵の兵の数（一番多かったとき）
 watchOpp(){const S=this.S,t=this.team,h=S.hearth(t);if(!h)return;const n=S.alive(1-t).filter(q=>!q.down&&q.kind!='bare'&&dist(q.u,q.v,h.u,h.v)<12).length;this.agg=this.agg||{};this.agg[S.day]=Math.max(this.agg[S.day]||0,n)}
 // 盾の構え：敵の弓2人以上が7マス内にいて、近くに敵の近接がいなければ構える。弓が去るか近接に寄られたら解く（4秒に1回まで）
 guardStep(){const S=this.S,t=this.team;if(!this.on('guard'))return false;const sh=S.alive(t).filter(q=>q.kind=='shield'&&!q.down);if(!sh.length)return false;
  const bows=q=>S.alive(1-t).filter(e=>!e.down&&e.kind=='bow'&&dist(e.u,e.v,q.u,q.v)<7).length,melee=q=>S.alive(1-t).some(e=>!e.down&&e.kind!='bow'&&dist(e.u,e.v,q.u,q.v)<2.5);
  const now=sh.every(q=>q.guard),want=now?sh.some(q=>bows(q)>=1&&!melee(q)):sh.filter(q=>bows(q)>=2&&!melee(q)).length>sh.length/2;if(want!=now){if(want)this.did('guard');S.push({t:'skill',k:'guard',team:t,ids:sh.map(q=>q.id)});return true}return false}
 // 昼の小さな攻め：守り火の外で働く敵の民を、手の空いた兵2人で狩る（1日1回、敵の兵が近くにいないとき）
 // 昼の小さな攻め：守り火の外で、敵の兵から離れて働く敵の民を、手の空いた兵2人で狩る。敵の兵が寄ってきたら引き上げる
 raidWork(){const S=this.S,t=this.team;if(!this.on('raidWork')&&!this.is('rush')&&!this.is('harass'))return false;const eh=S.hearth(1-t),h=S.hearth(t);if(!eh||!h)return false;
  const es=S.alive(1-t).filter(q=>!q.down&&q.kind!='bare');
  const rw=(this.rw||[]).map(i=>S.get(i)).filter(q=>q&&!q.dead&&!q.gone&&!q.down);this.rw=rw.map(q=>q.id);
  if(rw.length){const danger=es.filter(e=>rw.some(q=>dist(e.u,e.v,q.u,q.v)<5)).length>rw.length||S.dusk||this.threat;
   if(danger){this.rw=[];this.did('raidBack');S.push({t:'move',team:t,ids:rw.map(q=>q.id),u:h.u,v:h.v+(t?2.5:-2.5)});return true}
   if(rw.some(q=>q.q[0]&&q.q[0].k=='atk'))return false}
  if(S.dusk||this.threat||this.alarm)return false;
  const idle=S.alive(t).filter(q=>!q.down&&!q.beast&&(q.kind=='spear'||q.kind=='bow')&&!q.q.length&&q.sq<0&&dist(q.u,q.v,h.u,h.v)<10);if(idle.length<3)return false;
  const tg=S.alive(1-t).filter(q=>!q.down&&!q.beast&&q.kind=='bare'&&dist(q.u,q.v,eh.u,eh.v)>HEARTH_FIRE.r+2&&!es.some(e=>dist(e.u,e.v,q.u,q.v)<7)).sort((a,b)=>dist(a.u,a.v,h.u,h.v)-dist(b.u,b.v,h.u,h.v))[0];
  let T=tg;if(this.is('rush')&&this.pw(t)>=this.pw(1-t)*1.1&&(!T||dist(T.u,T.v,h.u,h.v)>22)){const hs=S.b.filter(b=>b.team!=t&&!b.dead&&b.k=='house'&&dist(b.u,b.v,eh.u,eh.v)>HEARTH_FIRE.r+1&&!es.some(e=>dist(e.u,e.v,b.u,b.v)<6)).sort((a,b)=>dist(a.u,a.v,h.u,h.v)-dist(b.u,b.v,h.u,h.v));if(hs.length)T=hs[0]}
  if(!T||dist(T.u,T.v,h.u,h.v)>(this.is('rush')?30:22))return false;const n=this.is('rush')&&this.pw(t)>=this.pw(1-t)*1.1?idle.length:2;const ids=idle.sort((a,b)=>dist(a.u,a.v,T.u,T.v)-dist(b.u,b.v,T.u,T.v)).slice(0,n).map(q=>q.id);const tg2=T;this.rw=ids;this.did(n>2?'rushRaid':'raidWork');S.push({t:'atk',team:t,ids,target:tg2.id});return true}
 // 召喚：巫がそろった隊があれば呼ぶ（社を建てて召喚する手）
 summonStep(){const S=this.S,t=this.team;if(!this.C.summon||!this.on('summon'))return false;for(const ids of this.squads()){const L=ids.map(i=>S.get(i));if(!S.canSummon(t,L)){this.did('summon');S.push({t:'skill',k:'summon',team:t,ids});return true}}return false}
 race(){const S=this.S,t=this.team;if(this.summonStep())return true;let L=S.alive(t).filter(q=>(q.kind!='bare'&&q.kind!='miko')||q.beast);if(!L.length)return this.defend();
  // 温存：兵の強さが敵の6割に届かない夜は、その夜ごとに見極めて、敵の兵から一番遠い自陣の端へ兵を逃がす（建物は捨てて次の夜に残す）
  if(this.on('preserve')){if(this.pvDay!=S.day){this.pvDay=S.day;this.pv=this.r()<(this.is('turtle')||this.is('harass')?.7:.4)}
   if(this.pv&&this.pw(t)<this.pw(1-t)*.6){const ea=S.alive(1-t).filter(q=>!q.down&&(q.kind!='bare'||q.beast));if(ea.length){const ec=[ea.reduce((a,q)=>a+q.u,0)/ea.length,ea.reduce((a,q)=>a+q.v,0)/ea.length],vv=t?4:36,spots=[[4,vv],[20,vv],[36,vv]].map(p=>S.M.near(p[0],p[1])).sort((a,b)=>dist(b[0],b[1],ec[0],ec[1])-dist(a[0],a[1],ec[0],ec[1]));const sp=this.pvSpot&&this.pvD==S.day?this.pvSpot:(this.pvD=S.day,this.pvSpot=spots[0]);
    const go=L.filter(q=>dist(q.u,q.v,sp[0],sp[1])>3&&!(q.q[0]&&q.q[0].k=='move'&&dist(q.q[0].u,q.q[0].v,sp[0],sp[1])<2));this.did('preserve');if(go.length)S.push({t:'move',team:t,ids:go.map(q=>q.id),u:sp[0],v:sp[1],loose:1});return true}}}
  // おとりと待ち伏せ：敵の兵がこちら側へ来ていて、こちらがはっきり強くはないとき、狙われそうな家の横に兵を伏せる。
  //  敵が家に取りついたら、その背中から当たる（背中は2倍の傷）。敵がこちらの兵に向かってきたら、ふつうに戦う
  // 櫓の下で戦う：敵の兵がこちらへ来ていて分が悪いとき、敵に一番近い自分の櫓のそば（自陣側）に下がり、櫓に射させる
  if(this.on('towerFight')){const tw=S.b.filter(b=>b.team==t&&!b.dead&&b.done&&b.k=='tower'),h0=S.hearth(t);if(tw.length&&h0){const eh0=S.hearth(1-t)||S.M.spawn[1-t],ea=S.alive(1-t).filter(q=>!q.down&&(q.kind!='bare'||q.beast)),come=ea.filter(q=>dist(q.u,q.v,h0.u,h0.v)<dist(q.u,q.v,eh0.u,eh0.v));
   if(come.length>=2&&this.pw(t)<this.pw(1-t)*1.2&&!L.some(q=>S.nearEnemy(q,2))){const ec=[come.reduce((a,q)=>a+q.u,0)/come.length,come.reduce((a,q)=>a+q.v,0)/come.length],w=tw.sort((a,b)=>dist(a.u,a.v,ec[0],ec[1])-dist(b.u,b.v,ec[0],ec[1]))[0];
    if(dist(w.u,w.v,ec[0],ec[1])<TOWER.r+8){const dx=h0.u-w.u,dy=h0.v-w.v,l=Math.hypot(dx,dy)||1,sp=S.M.near(w.u+dx/l*2,w.v+dy/l*2);this.did('towerFight');const go=L.filter(q=>dist(q.u,q.v,sp[0],sp[1])>2.5&&!(q.q[0]&&q.q[0].k=='move'&&dist(q.q[0].u,q.q[0].v,sp[0],sp[1])<2));if(go.length)S.push({t:'move',team:t,ids:go.map(q=>q.id),u:sp[0],v:sp[1],loose:1});return true}}}}
  if(this.on('ambush')){const h0=S.hearth(t),eh0=S.hearth(1-t)||S.M.spawn[1-t];const ea=S.alive(1-t).filter(q=>!q.down&&(q.kind!='bare'||q.beast)),come=h0?ea.filter(q=>dist(q.u,q.v,h0.u,h0.v)<dist(q.u,q.v,eh0.u,eh0.v)):[];
   const contact=L.some(q=>S.nearEnemy(q,2.5));
   if(h0&&come.length>=2&&!contact&&this.pw(t)<this.pw(1-t)){L=L.concat(S.alive(t).filter(q=>q.awake&&q.kind=='bare'&&!q.down&&!q.dsleep));const ec=[come.reduce((a,q)=>a+q.u,0)/come.length,come.reduce((a,q)=>a+q.v,0)/come.length];
    const hs=S.b.filter(b=>b.team==t&&!b.dead&&(b.k=='house'||b.k=='hearth'));
    const hit=come.filter(e=>hs.some(b=>dist(e.u,e.v,b.u,b.v)<b.r+1.4));
    if(hit.length){const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length,tg=hit.sort((a,b)=>dist(a.u,a.v,cu,cv)-dist(b.u,b.v,cu,cv))[0];this.did('ambush');const ids=L.filter(q=>!(q.q[0]&&q.q[0].k=='atk'&&q.q[0].id==tg.id)).map(q=>q.id);if(ids.length)S.push({t:'atk',team:t,ids,target:tg.id});return true}
    const bait=hs.filter(b=>b.k=='house').sort((a,b)=>dist(a.u,a.v,ec[0],ec[1])-dist(b.u,b.v,ec[0],ec[1]))[0];
    if(bait){if(!this.amb||this.ambD!=S.day||this.amb.b!=bait.id){const dx=bait.u-ec[0],dy=bait.v-ec[1],l=Math.hypot(dx,dy)||1,px=-dy/l,py=dx/l;
      const c1=S.M.near(bait.u+px*5+dx/l*1.5,bait.v+py*5+dy/l*1.5),c2=S.M.near(bait.u-px*5+dx/l*1.5,bait.v-py*5+dy/l*1.5);
      const sp=dist(c1[0],c1[1],ec[0],ec[1])>dist(c2[0],c2[1],ec[0],ec[1])?c1:c2;this.amb={b:bait.id,p:sp};this.ambD=S.day}
     const sp=this.amb.p;this.did('ambushWait');const go=L.filter(q=>dist(q.u,q.v,sp[0],sp[1])>2.5&&!(q.q[0]&&q.q[0].k=='move'&&dist(q.q[0].u,q.q[0].v,sp[0],sp[1])<2));if(go.length)S.push({t:'move',team:t,ids:go.map(q=>q.id),u:sp[0],v:sp[1],loose:1});return true}}}
  // 守り・内政の作戦：はっきり強いか、敵の里が手薄でなければ、自陣で迎え撃つ
  if(this.is('turtle')||this.is('boom')){const eh0=S.hearth(1-t),h0=S.hearth(t);const empty=eh0&&S.alive(1-t).filter(q=>!q.down&&(q.kind!='bare'||q.beast)&&dist(q.u,q.v,eh0.u,eh0.v)<12).length<2;
   if(h0&&!empty&&this.pw(t)<this.pw(1-t)*(this.is('boom')?1.3:1.5)){this.did('wait');if(this.defend())return true;const far=L.filter(q=>dist(q.u,q.v,h0.u,h0.v)>5&&!(q.q[0]&&q.q[0].k=='move')&&!S.nearEnemy(q,2.5));if(far.length)S.push({t:'move',team:t,ids:far.map(q=>q.id),u:h0.u,v:h0.v+(t?3:-3)});return true}}
  // 相手の兵の多くがこちらの炉に近い側に来たら、自陣側にいる兵2人をその夢の終わりまで炉の守りに残す（行ったり来たりさせない）
  if(this.on('readOpp')&&L.length>=5){const h=S.hearth(t),eh=S.hearth(1-t)||S.M.spawn[1-t];if(h){const ea=S.alive(1-t).filter(q=>!q.down&&(q.kind!='bare'||q.beast)),come=ea.filter(q=>dist(q.u,q.v,h.u,h.v)<dist(q.u,q.v,eh.u,eh.v)).length;
   if(this.keepD!=S.day)this.keep=[];if(come>=3||this.keep.length){this.keepD=S.day;if(!this.keep.length||!this.keep.every(i=>{const q=S.get(i);return q&&!q.dead&&!q.down}))this.keep=L.filter(q=>!q.beast&&dist(q.u,q.v,h.u,h.v)<=dist(q.u,q.v,eh.u,eh.v)).sort((a,b)=>dist(a.u,a.v,h.u,h.v)-dist(b.u,b.v,h.u,h.v)).slice(0,2).map(q=>q.id);const keep=L.filter(q=>this.keep.includes(q.id));L=L.filter(q=>!keep.includes(q));const far=keep.filter(q=>dist(q.u,q.v,h.u,h.v)>4&&!(q.q[0]&&q.q[0].k=='move'));if(far.length&&!far.some(q=>S.nearEnemy(q,3))){this.did('readOpp');S.push({t:'move',team:t,ids:far.map(q=>q.id),u:h.u,v:h.v+(t?2.5:-2.5)});return true}}}}
  const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;
  // 朝は夢に入る前の場所へ戻るので、夢の終わりまで攻め続ける
  // 自分の灯りの家に敵が取りつき、その家が兵のかたまりから8マス以内なら守る
  const mine=S.b.filter(b=>b.team==t&&!b.dead&&b.k=='house'&&S.u.some(q=>q.home==b.id&&q.dsleep));
  if(this.on('litDefend'))for(const b of mine){const e=S.alive(1-t).filter(q=>!q.down&&dist(q.u,q.v,b.u,b.v)<b.r+2);if(e.length&&dist(cu,cv,b.u,b.v)<8){const tg=e.sort((a,c)=>a.hp-c.hp)[0];const ids=L.filter(q=>!(q.q[0]&&q.q[0].k=='atk'&&q.q[0].id==tg.id)).map(q=>q.id);if(ids.length){S.push({t:'atk',team:t,ids,target:tg.id});return true}return false}}
  // 道をふさぐ敵（2.5マス以内）は倒してから
  let ob=this.rb&&S.get(this.rb);if(ob&&(ob.dead||ob.gone||ob.down||!L.some(m=>dist(m.u,m.v,ob.u,ob.v)<4)))ob=null;
  // 道をふさぐ敵（2.5マス以内）と、近くの弱った敵（4マス以内で体力4割未満）。今の相手より倍以上弱い敵が近くにいれば乗り換える（3秒に1回まで）
  const near=this.on('blocker')?S.alive(1-t).filter(q=>!q.down&&L.some(m=>{const d=dist(m.u,m.v,q.u,q.v);return d<2.5||d<4&&q.hp<q.mx*.4})):[];
  if(ob&&near.length&&this.on('weakSwitch')){const w=near.sort((a,c)=>a.hp-c.hp)[0];if(w.id!=ob.id&&w.hp<ob.hp*.6){ob=w;this.did('weakSwitch')}}
  if(ob||near.length){const tg=ob||near.sort((a,c)=>a.hp-c.hp)[0];this.rb=tg.id;this.did('blocker');const ids=L.filter(q=>!(q.q[0]&&q.q[0].k=='atk'&&q.q[0].id==tg.id)).map(q=>q.id);if(ids.length)S.push({t:'atk',team:t,ids,target:tg.id});return true}this.rb=0;
  const occ=new Set(S.u.filter(q=>q.team!=t&&q.dsleep).map(q=>q.home));let tg=this.rt&&S.b.find(b=>b.id==this.rt&&!b.dead&&b.team!=t);if(tg&&!occ.has(tg.id)&&S.b.some(b=>b.team!=t&&!b.dead&&occ.has(b.id)))tg=null;let bd=1e9;const ea=this.is('harass')?S.alive(1-t).filter(q=>!q.down&&(q.kind!='bare'||q.beast)):[],ec=ea.length?[ea.reduce((a,q)=>a+q.u,0)/ea.length,ea.reduce((a,q)=>a+q.v,0)/ea.length]:null;
  const etw=this.on('towerAvoid')?S.b.filter(b=>b.team!=t&&!b.dead&&b.done&&b.k=='tower'):[],strong=this.pw(t)>=this.pw(1-t)*1.5;
  if(!tg)for(const b of S.b){if(b.team==t||b.dead||b.k!='house')continue;const cov=etw.some(w=>dist(w.u,w.v,b.u,b.v)<TOWER.r+1);const d=dist(cu,cv,b.u,b.v)-(occ.has(b.id)?10:0)-(ec?dist(ec[0],ec[1],b.u,b.v)*1.5:0)+(cov&&!strong?14:0);if(d<bd){bd=d;tg=b}}
  // 櫓を先に倒す：はっきり強いときは、狙う家を守っている櫓から壊す
  if(tg&&strong&&etw.length&&this.on('towerFirst')){const w=etw.find(w=>dist(w.u,w.v,tg.u,tg.v)<TOWER.r+1);if(w){tg=w;this.did('towerFirst')}}
  if(!tg)tg=S.hearth(1-t);if(!tg)return false;this.rt=tg.id;this.did('race');
  // 召喚した生き物を先頭に：生き物が狙いから5マスより遠ければ、ほかの兵は生き物の2マス後ろについて行く
  const bst=this.on('beastFront')?L.filter(q=>q.beast).sort((a,b)=>dist(a.u,a.v,tg.u,tg.v)-dist(b.u,b.v,tg.u,tg.v))[0]:null;
  if(bst&&dist(bst.u,bst.v,tg.u,tg.v)>5){if(!(bst.q[0]&&bst.q[0].k=='atk'&&bst.q[0].id==tg.id))S.push({t:'atk',team:t,ids:[bst.id],target:tg.id});const dx=tg.u-bst.u,dy=tg.v-bst.v,l=Math.hypot(dx,dy)||1,[pu,pv]=S.M.near(bst.u-dx/l*2,bst.v-dy/l*2);
   this.did('beastFront');const fol=L.filter(q=>!q.beast&&!(q.q[0]&&q.q[0].k=='move'&&dist(q.q[0].u,q.q[0].v,pu,pv)<2));if(fol.length)S.push({t:'move',team:t,ids:fol.map(q=>q.id),u:pu,v:pv,loose:1});return true}const ids=L.filter(q=>!(q.q[0]&&q.q[0].k=='atk'&&q.q[0].id==tg.id)).map(q=>q.id);if(ids.length)S.push({t:'atk',team:t,ids,target:tg.id});return true}
 // 強さの目安：体力×攻撃。弱っていれば小さい。巫は戦えない
 pow(q){if(q.beast)return 1500*q.hp/q.mx;const K=KIND[q.kind];return q.kind=='miko'?20:K.hp*K.atk/K.cd*(q.hp/q.mx)*(q.kind=='bow'?1.3:1)}
 // 昼の守り。昼に倒れた民は死に、寝込んでいる民は家を壊されると死ぬので、家と民を守ることが何より大事
 // 1 兵がいれば全員で一番弱い攻め手へ。2 兵と民を合わせて敵と張り合えるなら民も一緒に囲む（ふつう以上）
 // 3 勝ち目がなければ、攻め手から遠い民を武器庫で持ち替えさせ（ふつう以上）、攻め手のそばの民は兵か炉のほうへ逃がす
 // 4 寝込みの民がいる家を攻められたら、少し分が悪くても全員で守る（むずかしい）。5 去ったら傷んだ家を直す（ふつう以上）
 defendDay(th,e,mine,foe,home){const S=this.S,t=this.team,C=this.C,P=q=>this.pow(q),sum=L=>L.reduce((a,q)=>a+P(q),0);
  const busyOn=q=>q.q[0]&&q.q[0].k=='atk'&&th.some(x=>x.id==q.q[0].id);
  // 攻め手のかたまり（狙った敵から6マス以内）と、その強さ
  const grp=th.filter(x=>dist(x.u,x.v,e.u,e.v)<6),ep=sum(grp);
  // 守り火の中で迎え撃つ：攻め手のほうが強く、まだ守り火の外にいて、寝込みの民の家を攻めていなければ、兵を炉のそばに集めて待つ
  {const tw=this.on('towerFight')?S.b.filter(b=>b.team==t&&!b.dead&&b.done&&b.k=='tower'&&dist(b.u,b.v,e.u,e.v)<TOWER.r+6):[];if(tw.length){const de=mine.filter(q=>q.kind!='bare'||q.beast),dp=sum(de);if(ep>dp*1.1&&!de.some(q=>S.nearEnemy(q,2))){const w=tw[0],h0=S.hearth(t)||w,dx=h0.u-w.u,dy=h0.v-w.v,l=Math.hypot(dx,dy)||1,sp=S.M.near(w.u+dx/l*2,w.v+dy/l*2);const ids=de.filter(q=>dist(q.u,q.v,sp[0],sp[1])>2.5&&!(q.q[0]&&q.q[0].k=='move')).map(q=>q.id);if(ids.length){this.did('towerFight');S.push({t:'move',team:t,ids,u:sp[0],v:sp[1]});return true}}}}
  {const h=S.hearth(t);if(this.on('hearthDef')&&h){const de=mine.filter(q=>q.kind!='bare'||q.beast),dp=sum(de),sleepH=S.b.some(b=>b.team==t&&!b.dead&&b.k=='house'&&S.u.some(q=>q.home==b.id&&q.sleep)&&dist(b.u,b.v,e.u,e.v)<4);
   if(ep>dp*1.2&&!sleepH&&dist(e.u,e.v,h.u,h.v)>HEARTH_FIRE.r+1&&dist(e.u,e.v,h.u,h.v)<14){const ids=de.filter(q=>dist(q.u,q.v,h.u,h.v)>3&&!S.nearEnemy(q,2.5)&&!(q.q[0]&&q.q[0].k=='move')).map(q=>q.id);if(ids.length){this.did('hearthDef');S.push({t:'move',team:t,ids,u:h.u,v:h.v+(t?2:-2)});return true}if(de.every(q=>dist(q.u,q.v,h.u,h.v)<=4))return true}}}
  // 狙う相手：かたまりの中で一番弱っている敵（倒しきって数を減らす）
  const tgt=C.smart?grp.slice().sort((a,b)=>a.hp-b.hp)[0]:e;
  const sold=mine.filter(q=>(q.kind!='bare'&&q.kind!='miko')||q.beast),sp=sum(sold);
  const wk=home.filter(q=>q.kind=='bare'&&dist(q.u,q.v,e.u,e.v)<14),wp=sum(wk);
  const R=C.smart>1?99:C.smart?24:12;
  // 1 兵は迎え撃つ（隊も、隊に入っていない兵も）
  const sIdle=sold.filter(q=>dist(q.u,q.v,e.u,e.v)<R&&!busyOn(q)&&!S.nearEnemy(q,1.5));
  if(sIdle.length){S.push({t:'atk',team:t,ids:sIdle.map(q=>q.id),target:tgt.id});return true}
  // 寝込みの民がいる家が狙われているか
  const atRisk=S.b.some(b=>b.team==t&&!b.dead&&b.k=='house'&&dist(b.u,b.v,e.u,e.v)<b.r+4&&S.u.some(q=>q.home==b.id&&q.sleep));
  const need=C.smart>1&&atRisk&&sp>0?.8:C.smart?.95:9;
  // 2 張り合えるなら民も囲む。賢いCPUは、敵がまだ離れていればまず炉のそばに民を集め、そろってから一斉に当たる。
  //   当たり始めたら逃げない（背中を見せると2倍の被害）。狙いはかたまりに一番近い敵で、倒しきるまで変えない
  const allB=home.filter(q=>q.kind=='bare'),abp=sum(allB);
  if(C.smart&&(this.commit||sp+abp>=ep*need)&&allB.length){
   const L=allB.concat(sold),cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;
   const h0=S.hearth(t)||S.M.spawn[t],contact=allB.some(q=>S.nearEnemy(q,2.5)&&dist(q.u,q.v,h0.u,h0.v)<6);
   if(!contact&&!this.commit){const h=h0,gd=Math.min(...grp.map(x=>dist(x.u,x.v,h.u,h.v)));
    if(gd>4){const ids=allB.filter(q=>dist(q.u,q.v,h.u,h.v)>2.2&&!(q.q[0]&&q.q[0].k=='move')).map(q=>q.id);if(ids.length){S.push({t:'move',team:t,ids,u:h.u,v:h.v+(t?1.8:-1.8)});return true}
     // 集まったら待つ。敵が炉に寄ってきたら当たる
     const hit=grp.some(x=>S.b.some(b=>b.team==t&&!b.dead&&dist(b.u,b.v,x.u,x.v)<b.r+2.5));if(gd>HEARTH_FIRE.r-.5&&!hit)return false}}
   this.commit=S.tick;
   let f=this.dfd&&S.get(this.dfd);if(!f||f.dead||f.down||dist(cu,cv,f.u,f.v)>9){f=null;let fd=1e9;for(const x of th){const d=dist(cu,cv,x.u,x.v)+x.hp/x.mx;if(d<fd){fd=d;f=x}}this.dfd=f&&f.id}
   if(!f)return false;const ids=allB.filter(q=>!(q.q[0]&&q.q[0].k=='atk'&&q.q[0].id==f.id)).map(q=>q.id);if(ids.length){S.push({t:'atk',team:t,ids,target:f.id});return true}return false}
  if(!C.smart&&sp+wp>=ep*need&&wk.length){const ids=wk.filter(q=>!(q.q[0]&&q.q[0].k=='atk'&&q.q[0].id==tgt.id)).map(q=>q.id);if(ids.length){S.push({t:'atk',team:t,ids,target:tgt.id});return true}return false}
  // 3 勝ち目がない：遠くの民を持ち替えさせる
  if(C.smart&&sp<ep){const A=S.b.find(b=>b.team==t&&b.k=='armory'&&b.done&&!b.dead&&dist(b.u,b.v,e.u,e.v)>5);const R0=S.res[t];
   const arming=home.filter(q=>q.q.some(o=>o.k=='arm')).length,want=Math.ceil((ep-sp)/280)+1;
   if(A&&R0.mat>=15&&arming<want){const far=home.filter(q=>q.kind=='bare'&&!q.q.some(o=>o.k=='arm')&&dist(q.u,q.v,e.u,e.v)>5).sort((a,b)=>dist(a.u,a.v,A.u,A.v)-dist(b.u,b.v,A.u,A.v));
    if(far.length){const n=Math.min(far.length,want-arming,Math.floor(R0.mat/15)),kinds=['spear','shield'].filter(k=>S.canKind(t,k));const k=kinds[(arming+this.k)%kinds.length]||'spear';S.push({t:'arm',team:t,ids:far.slice(0,Math.max(1,n)).map(q=>q.id),kind:k,b:A.id});return true}}
   // 武器庫がなく材があれば、攻め手から離れた所に建て直す
   if(!A&&!S.b.some(b=>b.team==t&&b.k=='armory'&&!b.dead)&&R0.mat>=BUILD.armory.mat){const p=this.spot('armory');if(p){S.push({t:'build',team:t,k:'armory',u:p[0],v:p[1]});return true}}}
  // 攻め手のそばの民は逃がす（兵がいれば兵のほうへ、いなければ炉の向こうへ）
  const vic=home.filter(q=>q.kind=='bare'&&dist(q.u,q.v,e.u,e.v)<5&&!(q.q[0]&&(q.q[0].k=='move'||q.q[0].k=='arm')));if(!vic.length)return false;
  let to;const hh=S.hearth(t);if(hh&&hh.done&&!hh.dead){const gu=grp.reduce((a,q)=>a+q.u,0)/grp.length,gv=grp.reduce((a,q)=>a+q.v,0)/grp.length,dx=hh.u-gu,dv=hh.v-gv,l=Math.hypot(dx,dv)||1;to=[hh.u+dx/l*1.4,hh.v+dv/l*1.4]}else if(sold.length){to=sold.reduce((a,q)=>[a[0]+q.u/sold.length,a[1]+q.v/sold.length],[0,0])}else{const h=S.hearth(t)||S.M.spawn[t],gu=grp.reduce((a,q)=>a+q.u,0)/grp.length,gv=grp.reduce((a,q)=>a+q.v,0)/grp.length,dx=h.u-gu,dv=h.v-gv,l=Math.hypot(dx,dv)||1,f=C.smart?7:4;to=[Math.max(1,Math.min(S.M.N-2,h.u+dx/l*f)),Math.max(1,Math.min(S.M.N-2,h.v+dv/l*f))]}
  S.push({t:'move',team:t,ids:vic.map(q=>q.id),u:to[0],v:to[1]});return true}
 // 5 守りのあと：傷んだ家・炉を直す（ふつう以上。直すのは素手の働き手が1軒に2人まで）
 repair(){const S=this.S,t=this.team;if(!this.on('repair')||S.phase!='day')return false;const b=S.b.find(b=>b.team==t&&!b.dead&&b.done&&(b.k=='house'||b.k=='hearth')&&b.hp<b.mx*.7);if(!b)return false;
  if(S.u.filter(q=>q.team==t&&q.job&&q.job.id==b.id).length>=2)return false;const w=S.workers(t).filter(q=>q.kind=='bare'&&!q.q.length&&(!q.job||q.job.t!='fix')).sort((a,c)=>dist(a.u,a.v,b.u,b.v)-dist(c.u,c.v,b.u,b.v))[0];
  if(!w)return false;S.push({t:'job',team:t,ids:[w.id],target:b.id});return true}
 // 昼の備え（ふつう以上）。いま起きている敵の兵と自分の兵の強さを比べ、負けていれば先に武器を持たせる
 // 夜に負けて自分の兵が寝込んでいる昼は、敵の兵が家を壊しに来やすい。そのときは働き手を減らしてでも槍と盾をそろえる
 // むずかしいは、敵の兵がこちらの里に来ていて敵の里が空なら、逆に敵の家を叩きに行く
 ready(){const S=this.S,t=this.team,C=this.C;if(!this.on('ready')||S.phase!='day')return false;const P=q=>this.pow(q);
  const awake=tm=>S.alive(tm).filter(q=>!q.down&&((q.kind!='bare'&&q.kind!='miko')||q.beast));
  const es=awake(1-t),ms=awake(t),ep=es.reduce((a,q)=>a+P(q),0),mp=ms.reduce((a,q)=>a+P(q),0);this.threat=ep>mp*1.1&&es.length>=2;
  // 逆襲：敵の兵の多くがこちらの炉の近くにいて、敵の炉のまわりに兵がいない
  if(this.on('counter')&&ms.length>=3){const h=S.hearth(t),eh=S.hearth(1-t);if(h&&eh){const here=es.filter(q=>dist(q.u,q.v,h.u,h.v)<12).length,guard=es.filter(q=>dist(q.u,q.v,eh.u,eh.v)<10).length;
   if(here>=3&&guard==0&&mp<ep*.8){const go=ms.filter(q=>!(q.q[0]&&q.q[0].k=='atk')&&!S.nearEnemy(q,3));const tg=S.b.filter(b=>b.team!=t&&!b.dead&&b.k=='house').sort((a,b)=>dist(a.u,a.v,eh.u,eh.v)-dist(b.u,b.v,eh.u,eh.v))[0];
    if(go.length>=2&&tg){S.push({t:'atk',team:t,ids:go.map(q=>q.id),target:tg.id});return true}}}}
  if(!this.threat)return false;
  const A=S.b.find(b=>b.team==t&&b.k=='armory'&&b.done&&!b.dead),R=S.res[t];if(!A||R.mat<15)return false;
  const arming=S.u.filter(q=>q.team==t&&q.q.some(o=>o.k=='arm')).length,want=Math.ceil((ep*1.1-mp)/300)-arming;if(want<=0)return false;
  const pop=S.people(t).length,bare=S.workers(t).filter(q=>q.kind=='bare'&&!q.q.length);if(bare.length<=2||pop<5)return false;
  // 敵の兵から離れた働き手を選ぶ
  const far=bare.filter(q=>!es.some(e=>dist(e.u,e.v,q.u,q.v)<6)).sort((a,b)=>dist(a.u,a.v,A.u,A.v)-dist(b.u,b.v,A.u,A.v));if(!far.length)return false;
  const kinds=['spear','shield','spear','bow'].filter(k=>S.canKind(t,k)),n=Math.min(want,far.length-1||1,Math.floor(R.mat/15));
  if(n<=0)return false;S.push({t:'arm',team:t,ids:far.slice(0,n).map(q=>q.id),kind:kinds[(this.k++)%kinds.length],b:A.id});return true}
 // 兵の数（寝込みで眠っている民も、夜には戻るので数える）
 army(t){return this.S.u.filter(q=>q.team==t&&!q.gone&&!q.beast&&q.kind!='bare').length}
 night(){const S=this.S,t=this.team,C=this.C;
  // 夢の入り：前の夢から残っている召喚の生き物を、一番大きい隊に入れる（どの強さでも）
  {const bs=S.alive(t).filter(q=>q.beast&&q.sq<0);if(bs.length){const sq=this.squads().filter(ids=>ids.filter(i=>!S.get(i).beast).length).sort((a,b)=>b.length-a.length)[0];if(sq&&sq.length+bs.length<=SQUAD_MAX.size+NIGHT.maxBeasts){S.push({t:'group',team:t,ids:sq.concat(bs.map(q=>q.id))});return}}}
  // 夢の入り：散らばった民を炉の前に集めて、かたまりで待つ（ふつう以上）。ばらばらだと一人ずつ囲まれる
  if(this.on('rally')&&!this.rallied){const h=S.hearth(t)||S.M.spawn[t],R=[h.u,h.v+(t?2.6:-2.6)],ids=S.alive(t).filter(q=>q.kind=='bare'&&!q.beast&&q.sq<0&&!q.down&&dist(q.u,q.v,R[0],R[1])>3).map(q=>q.id);this.rallied=1;if(ids.length){S.push({t:'move',team:t,ids,u:R[0],v:R[1]});return}}
  if(S.time<C.react)return;
  const sq=this.squads();if(!sq.length)return;
  // 傷ついた民を下げる（ふつう以上）
  if(this.on('hurtBack')){const hurt=S.alive(t).filter(q=>!q.beast&&q.kind!='bare'&&q.hp<q.mx*.3&&q.q[0]?.k!='move');if(hurt.length&&this.k%3==0){const h=S.hearth(t)||S.M.spawn[t];this.k++;S.push({t:'move',team:t,ids:hurt.map(q=>q.id),u:h.u,v:h.v+(t?3:-3)});return}}
  if(this.summonStep())return;
  const ids=sq[this.k++%sq.length],L=ids.map(i=>S.get(i)),[cu,cv]=this.cen(ids);
  // 回り込みの途中は、敵が触れるほど近くなるまで任せる
  this.fl=this.fl||{};if(this.fl[ids[0]]>S.tick&&L.some(q=>q.q[0]&&q.q[0].k=='move')&&!L.some(q=>S.nearEnemy(q,2)))return;
  // 囲まれそう（近くの敵が味方より2人以上多い）なら、味方の兵のかたまりへ下がる（ふつう以上）
  if(this.on('localOdds')){const mine=S.alive(t).filter(q=>!q.down),fo=S.alive(1-t).filter(q=>!q.down),le=fo.filter(q=>dist(q.u,q.v,cu,cv)<4.5).length,lo=mine.filter(q=>dist(q.u,q.v,cu,cv)<4.5).length;
   if(le>=lo+2&&!L.some(q=>S.nearEnemy(q,2.5))){const oth=mine.filter(q=>(q.kind!='bare'||q.beast)&&!ids.includes(q.id)&&dist(q.u,q.v,cu,cv)>3);const h=S.hearth(t)||S.M.spawn[t];
    const to=oth.length?oth.reduce((a,q)=>[a[0]+q.u/oth.length,a[1]+q.v/oth.length],[0,0]):[h.u,h.v+(t?3:-3)];this.fl[ids[0]]=S.tick+TICK*3;S.push({t:'move',team:t,ids,u:to[0],v:to[1]});return}}
  // 槍が近くにいれば突く
  if(this.on('thrust')&&L.some(q=>q.kind=='spear'&&q.tcd<=0&&S.nearEnemy(q,3))&&this.k%2){S.push({t:'skill',k:'thrust',team:t,ids});return}
  const foe=S.alive(1-t).filter(q=>!q.down),fa=foe.filter(q=>q.kind!='bare'||q.beast).length,ma=S.alive(t).filter(q=>q.kind!='bare'||q.beast).length;
  let best=null,bd=1e9;
  // 賢いCPUは、敵の兵が自分より少なければ建物を狙う。削れた炉、家（眠る民ごと倒れる）の順
  const eh=S.hearth(1-t),late=S.day>=EROSION.from-1,siege=(C.smart?ma>=fa*(late?.9:1.3)||fa<=2||(eh&&eh.hp<=BUILD.hearth.hp/2):false);
  if(siege){const h=S.hearth(1-t);for(const b of S.b){if(b.team==t||b.dead||b.k=='field'||b.k=='fence')continue;const w=b.k=='hearth'?(b.hp<ma*35?-8:4):b.k=='house'?(C.smart>1?-3:0)-(S.u.some(q=>q.home==b.id&&q.dsleep)?(late?6:3):0):6;const d=dist(cu,cv,b.u,b.v)+w;if(d<bd){bd=d;best=b}}
   // 道をふさぐ敵の兵は先に倒す
   for(const e of foe){if(e.kind=='bare'&&!e.beast)continue;const d=dist(cu,cv,e.u,e.v);if(d<4&&d<bd){bd=d;best=e}}}
  else{
   // むずかしい：倒した民の家（寝床）を先に狙う
   if(this.on('downHome')){const downs=S.u.filter(q=>q.team!=t&&q.down&&q.home);for(const q of downs){const b=S.get(q.home);if(b&&!b.dead){const d=dist(cu,cv,b.u,b.v)-4;if(d<bd){bd=d;best=b}}}
    // むずかしい：敵の灯りの家（眠り手のいる家）も狙う。壊すと中の民が倒れ、寝床を失う
    if(ma>=fa*.7)for(const b of S.b){if(b.team==t||b.dead||b.k!='house')continue;const n=S.u.filter(q=>q.home==b.id&&q.dsleep).length;if(!n)continue;const d=dist(cu,cv,b.u,b.v)-2-n;if(d<bd){bd=d;best=b}}}
   for(const e of foe){const d=dist(cu,cv,e.u,e.v)+(C.smart?e.hp/20:0);if(d<bd){bd=d;best=e}}
   if((!best||bd>12)&&ma>=fa)for(const b of S.b){if(b.team==t||b.dead||b.k=='field')continue;const d=dist(cu,cv,b.u,b.v)+(b.k=='house'?0:6);if(d<bd){bd=d;best=b}}}
  // むずかしい：どの隊も同じ敵を狙う（数で囲む）。狙いは2秒ごとに選び直す
  if(this.on('stickFocus')&&best&&!best.isB){const F=this.focus&&S.get(this.focus.id);if(F&&!F.dead&&!F.down&&dist(cu,cv,F.u,F.v)<bd+6)best=F;else this.focus={id:best.id}}
  if(!best)return;
  // むずかしい：敵の民が離れていれば、横から背中側へ回り込んでから攻める
  if(this.on('flank')&&!best.isB&&bd>5&&bd<14){const bu=best.u-best.fu*2.2,bv=best.v-best.fv*2.2;const side=[best.u+best.fv*2.5,best.v-best.fu*2.5];this.did('flank');this.fl=this.fl||{};this.fl[ids[0]]=S.tick+TICK*6;S.push({t:'move',team:t,ids,path:[side,[bu,bv]],face:[best.fu,best.fv]});return}
  // 召喚した生き物を先頭に：生き物が狙いから5マスより遠ければ、ほかは生き物の2マス後ろについて行く
  if(this.on('beastFront')){const L=ids.map(i=>S.get(i)),bst=L.filter(q=>q.beast).sort((a,b)=>dist(a.u,a.v,best.u,best.v)-dist(b.u,b.v,best.u,best.v))[0];
   if(bst&&dist(bst.u,bst.v,best.u,best.v)>5){const dx=best.u-bst.u,dy=best.v-bst.v,l=Math.hypot(dx,dy)||1,[pu,pv]=S.M.near(bst.u-dx/l*2,bst.v-dy/l*2);S.push({t:'atk',team:t,ids:[bst.id],target:best.id});this.did('beastFront');const fol=L.filter(q=>!q.beast).map(q=>q.id);if(fol.length)S.push({t:'move',team:t,ids:fol,u:pu,v:pv,loose:1});return}}
  S.push({t:'atk',team:t,ids,target:best.id})}
}
