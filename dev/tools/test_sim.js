// 計算の確かめ（node tools/test_sim.js）。画面なしで試合を回す
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,newSim,KIND,TICK,dist,RULES,BUILD,ECO,DAY,NIGHT,TY,SIEGE,DROPS,HEARTH_FIRE};');
const {Sim,Cpu,TICK,dist,BUILD,DAY,NIGHT,TY,SIEGE,DROPS,HEARTH_FIRE}=G;
let fails=0;const ok=(c,m)=>{console.log((c?'○ ':'× ')+m);if(!c)fails++};
const sig=S=>S.u.map(q=>[q.id,q.u.toFixed(3),q.v.toFixed(3),q.hp.toFixed(2),q.dead,q.kind]).join('|')+'#'+S.b.map(b=>[b.id,b.hp.toFixed(2),b.dead,b.done]).join('|')+'#'+S.res.map(r=>[r.food.toFixed(2),r.mat.toFixed(2),r.drop]).join('|');
function run(S,secs,ai=[null,new Cpu(S,1,'idle')],each){let t=0;while(!S.over&&t<secs*TICK){each&&each(S,t);for(const c of ai)c&&c.step();S.step();if(S.phase=='morning')S.startDay();t++}return S}
const mk=(o={})=>new Sim({seed:3,worlds:['wa','kikai'],days:9,rules:[''],...o});
// 1 同じ命令なら同じ結果（2日分、かんたん同士）
{const go=()=>{const S=mk({rules:['mirror','moon','invert']});return run(S,(DAY.sec+NIGHT.sec)*2+5,[new Cpu(S,0,'easy'),new Cpu(S,1,'easy')])};ok(sig(go())==sig(go()),'同じ命令の列で同じ結果になる（2日・かんたん同士）')}
// 2 昼の自動採取
{const S=mk();const f0=S.res[0].food,m0=S.res[0].mat;run(S,60);const cut=S.M.props.filter(p=>p.k=='stump').length;
 ok(S.res[0].food>f0+20&&S.res[0].mat>m0+60,`働き手が自分で採る（60秒で 食${f0}→${S.res[0].food|0} 材${m0}→${S.res[0].mat|0}、伐った木${cut}本）`);
 const jobs={};for(const q of S.workers(0))jobs[q.job?q.job.t:'なし']=(jobs[q.job?q.job.t:'なし']||0)+1;console.log('   仕事',JSON.stringify(jobs))}
// 3 家を建てると寝床が増え、炉が民を産む
{const S=mk();run(S,20);const beds=S.beds(0),p0=S.people(0).length;const sp=[[12,32],[26,31],[13,34],[27,34]].find(([u,v])=>!S.canPlace(0,'house',u,v));
 ok(!!sp,'家を置ける場所がある '+(sp||S.canPlace(0,'house',12,32)));S.push({t:'build',team:0,k:'house',u:sp[0],v:sp[1]});run(S,40);
 ok(S.beds(0)==beds+4,`家が建って寝床が増える（${beds}→${S.beds(0)}）`);ok(S.people(0).length>p0,`炉が民を産む（${p0}→${S.people(0).length}人）`)}
// 4 武器庫で持ち替え
{const S=mk();S.res[0].mat=200;run(S,2);const sp=[[12,30],[25,30],[12,27],[26,27]].find(([u,v])=>!S.canPlace(0,'armory',u,v));S.push({t:'build',team:0,k:'armory',u:sp[0],v:sp[1]});run(S,30);
 const A=S.b.find(b=>b.k=='armory'&&b.team==0);ok(A&&A.done,'武器庫が建つ');const w=S.workers(0).slice(0,3).map(q=>q.id);const m=S.res[0].mat;
 S.push({t:'arm',team:0,ids:w.slice(0,2),kind:'spear',b:A.id});S.push({t:'arm',team:0,ids:[w[2]],kind:'shield',b:A.id});run(S,15);
 const ks=w.map(i=>S.get(i).kind);ok(ks.join()=='spear,spear,shield',`持ち替えて槍2人・盾1人になる（${ks}）`);run(S,6);ok(w.some(i=>S.get(i).job),'武器を持った民も、隊に入っていなければ昼は働く（半分の速さ）');S.push({t:'group',team:0,ids:w});run(S,1);ok(S.workers(0).every(q=>!w.includes(q.id))&&w.every(i=>!S.get(i).work),'隊に入れた兵は働かない')}
// 4b 夢の間は持ち替えも建築もできない（日暮れの最後の命令も、夢に入ってからは受けない）。両国同じ
{const S=mk();S.res[0].mat=S.res[1].mat=300;for(const t of[0,1])S.place(t,'armory',t?24:24,t?10:27,1);run(S,DAY.sec-1/30,[null,null]);
 for(const t of[0,1]){const A=S.b.find(b=>b.k=='armory'&&b.team==t),q=S.workers(t)[0];S.push({t:'arm',team:t,ids:[q.id],kind:'spear',b:A.id})}
 run(S,1/30,[null,null]);const m=S.res.map(r=>r.mat);run(S,10,[null,null]);ok(S.phase=='night'&&S.u.every(q=>q.kind=='bare')&&S.res[0].mat==m[0]&&S.res[1].mat==m[1],'夢の間は両国とも持ち替えられない（日暮れの最後の命令も）');
 S.push({t:'build',team:1,k:'house',u:12,v:6});run(S,1,[null,null]);ok(!S.b.some(b=>b.team==1&&!b.done),'夢の間は建てられない');
 const p0=[S.people(0).length,S.people(1).length];run(S,40,[null,null]);ok(S.people(0).length==p0[0]&&S.people(1).length==p0[1],'夢の間は民が生まれない')}
// 5 夢で倒れた民は寝込み、次の夜に戻る。正夢で壊れた家は朝に崩れ、傷は半分残る
{const S=mk();run(S,DAY.sec-1);ok(S.phase=='day','90秒は昼');run(S,2);ok(S.phase=='night','90秒で夢になる');
 const h=S.b.find(b=>b.team==1&&b.k=='house'),hearth=S.hearth(1);const e=S.u.find(q=>q.team==1&&q.dsleep&&q.home!=h.id);e.dsleep=0;e.dead=0;S.down(e,0);ok(e.down&&e.dead,'夢で倒れる'); S.destroy(h,0);hearth.hp-=200;const homeless=S.u.filter(q=>q.team==1&&q.home==h.id).length;
 let ph=[];while(S.phase=='night'){S.step()}ok(S.phase=='morning','60秒で朝になる');
 ok(e.sleep,'倒れた民は朝に寝込む');ok(h.dead,'夢で壊れた家は朝も壊れたまま');ok(Math.abs(hearth.hp-(500-100))<1,`壊しきれなかった傷は半分だけ残る（炉 500→${hearth.hp}）`);
 S.startDay();ok(S.workers(1).every(q=>q.id!=e.id),'寝込んだ民は昼に働かない');
 // 寝床のない寝込みは炉のそばで寝込み、日暮れまでに寝床がなければ死ぬ
 const sl=S.u.find(q=>q.sleep&&q.team==1&&!q.homeless&&q.home);const hh=S.get(sl.home);for(const b of S.b)if(b.team==1&&b.k=='house'&&!b.dead)S.destroy(b,0);ok(sl&&!sl.gone&&sl.homeless,'寝込んでいる間に家を失っても、すぐには死なず炉のそばで寝込む');
 const hl=S.u.filter(q=>q.team==1&&q.homeless&&!q.gone);
 run(S,DAY.sec+1);ok(S.phase=='night'&&S.u.filter(q=>q.team==1&&q.sleep).length==0,'寝込んだ民は次の夜に戻る');ok(hl.length&&hl.every(q=>q.gone),'日暮れまでに寝床がなかった寝込みは死ぬ（'+hl.length+'人）')}
// 6 炉を失い、次の日暮れまでに建て直せないと滅亡
{const S=mk();S.destroy(S.hearth(1),0);run(S,(DAY.sec+NIGHT.sec)*2);ok(S.over&&S.over.win==0&&S.over.why=='fall',`炉を失った国は次の日暮れに滅ぶ（${S.over&&S.over.day}日目）`)}
// 7 建て直せば続く（材150）
{const S=mk();S.destroy(S.hearth(1),0);S.res[1].mat=300;const c=new Cpu(S,1,'easy');run(S,(DAY.sec+NIGHT.sec)*2,[null,c]);ok(!S.over||S.over.why!='fall'||S.over.win!=0,'炉を建て直せば滅ばない（かんたんが建て直す）'+(S.over?S.over.why:''))}
// 8 かんたん：昼に国を育て、日暮れに武器を持たせ、夢で攻めてくる
{const S=mk({rules:['mirror','moon','invert']});const hp0=S.b.filter(b=>b.team==0).reduce((a,b)=>a+b.hp,0);let attacked=0;run(S,(DAY.sec+NIGHT.sec)*3,[null,new Cpu(S,1,'easy')],S=>{if(S.phase=='night'&&S.u.some(q=>q.team==1&&!q.dead&&q.v>21))attacked=1});
 const arms=S.u.filter(q=>q.team==1&&!q.gone&&q.kind!='bare').length,hs=S.b.filter(b=>b.team==1&&b.k=='house'&&!b.dead).length;
 ok(S.b.some(b=>b.team==1&&b.k=='armory'&&b.done),'かんたんが武器庫を建てる');ok(arms>=2,`かんたんが武器を持たせる（${arms}人）`);ok(attacked,'かんたんが夢でこちらの側へ攻めてくる');
 console.log(`   3日後 かんたん：民${S.people(1).length} 家${hs} 食${S.res[1].food|0} 材${S.res[1].mat|0}　放置：民${S.people(0).length} 建物の傷 ${hp0-S.b.filter(b=>b.team==0&&!b.dead).reduce((a,b)=>a+b.hp,0)|0}`)}
// 8b 同じ決まり：かんたん同士なら両国ほぼ同じに育つ（CPU にだけ有利な決まりがない）
{const S=mk();run(S,(DAY.sec+NIGHT.sec)*2-1,[new Cpu(S,0,'easy'),new Cpu(S,1,'easy')]);const p=[0,1].map(t=>S.people(t).length),b=[0,1].map(t=>S.b.filter(x=>x.team==t&&!x.dead).length),a=[0,1].map(t=>S.u.filter(q=>q.team==t&&!q.gone&&q.kind!='bare').length);
 ok(Math.abs(p[0]-p[1])<=1&&Math.abs(b[0]-b[1])<=1&&Math.abs(a[0]-a[1])<=1,`かんたん同士は同じように育つ（民 ${p} 建物 ${b} 武器 ${a}）`)}
// 9 5人の隊どうし（夢）：回り込んだ側が放置した側に勝つ
{let win=0;const vias=[[14,22],[25,22],[19.5,22],[16,24],[23,24],[18,23],[21,23],[15,21],[24,21],[20,24]];
 for(const via of vias){const S=mk();S.startNight();for(const q of S.u)q.dead=q.dead||1;// 国の民はしまう
  const mkSq=(t,u,v)=>['spear','spear','shield','shield','bow'].map((k,i)=>{const q=S.add(k,t,0,u+(i-2)*.85,v,0,t?1:-1);S.squads[t][0]=S.squads[t][0]||[];S.squads[t][0].push(q.id);return q});
  const A=mkSq(0,19.5,24),B=mkSq(1,19.5,15);S.picked=['kage1','kage1'];
  let ph=0;for(let t=0;t<NIGHT.sec*TICK&&S.phase=='night';t++){const a=A.filter(q=>!q.dead),E=B.filter(q=>!q.dead);if(!a.length||!E.length)break;
   const ec=[E.reduce((s,q)=>s+q.u,0)/E.length,E.reduce((s,q)=>s+q.v,0)/E.length];
   if(ph==0){S.push({t:'move',team:0,ids:a.map(q=>q.id),path:[via,[ec[0],ec[1]-2.2]],face:[0,1]});ph=1}
   else if(t%45==0&&t>TICK*4){let b=null,bd=1e9;const c=[a[0].u,a[0].v];for(const e of E){const d=dist(c[0],c[1],e.u,e.v)+e.hp/30;if(d<bd){bd=d;b=e}}S.push({t:'atk',team:0,ids:a.map(q=>q.id),target:b.id});if(t%90==0)S.push({t:'skill',k:'thrust',team:0,ids:a.map(q=>q.id)})}
   S.step()}
  const na=A.filter(q=>!q.dead).length,nb=B.filter(q=>!q.dead).length;if(na>nb)win++}
 ok(win>=9,`回り込み vs 放置（5人の隊・夢）${win}/10`)}
// 10 夢の決まり
{const S=mk();S.opt.rules=['invert'];S.startNight();ok(S.M.H[S.M.ix(6,20)]==0,'高さ逆さまで崖の上が穴になる');S.morningCome();ok(S.M.H[S.M.ix(6,20)]==2,'朝には崖に戻る')}
{const S=mk();S.opt.rules=['mirror'];S.startNight();ok(S.M.walk(S.M.ix(15,19)),'鏡の川で川を歩ける');S.morningCome();ok(!S.M.walk(S.M.ix(15,19)),'朝には歩けない')}
// 11 世界の得意
{const S=mk();ok(S.mikoNeed(0)==2&&S.mikoNeed(1)==3,'和の世界は召喚の巫が1人少ない');ok(S.cards[0][0]=='nemuri1'&&S.cards[1][0]=='ishi1','世界の最初の札（和は眠り、機械は石）');
 const q=S.add('bow',1,-1,20.5,12.5,0,1);S.place(1,'fence',20,13,1);ok(S.perch(q)==1,'機械の世界：柵のそばの弓は1段高い扱い');ok(S.perch(S.add('bow',0,-1,20.5,26.5,0,-1))==0,'和の世界の弓は柵で高くならない')}
// 段階4：悪夢の浸食。5日目の朝に炉が75%、建て直した炉も削れた体力で建つ。8日目の朝は民の多い国の勝ち
{const S=mk({days:7});run(S,(DAY.sec+NIGHT.sec)*4+2,[null,null]);const h=S.hearth(0);ok(S.day==5&&h.mx==375&&h.hp<=375,`5日目の朝に炉の最大体力が500→${h.mx}（体力${h.hp|0}）`);
 S.destroy(h,1);S.res[0].mat=500;S.push({t:'build',team:0,k:'hearth',u:h.bu,v:h.bv});run(S,1,[null,null]);const nh=S.b.find(b=>b.k=='hearth'&&b.team==0&&!b.dead);ok(nh&&nh.mx==375,'建て直した炉も削れた体力で建つ（'+(nh&&nh.mx)+'）');
 run(S,(DAY.sec+NIGHT.sec)*4,[null,null]);ok(S.over&&S.over.why=='erosion'&&S.over.day==7,'7夜目を越えた朝（8日目の朝）に浸食で試合が終わる（'+JSON.stringify(S.over)+' 今'+S.day+'日目）')}
// 段階4：雲の民は1段の崖を登れる。ほかの世界の民は登り口を回る
{const S=new Sim({seed:3,worlds:['kumo','wa'],rules:['']});const M=S.M;const D=S.Fs.map(F=>Math.round(F.get(6,20).D[M.ix(12,21)]));ok(D[1]<D[0],`崖の上へ：登れる民は ${D[1]} 歩、登れない民は ${D[0]} 歩`)}
// 段階4：地図の味つけ（橋の幅）
{const w=k=>{const M=new Sim({seed:3,worlds:['wa',k],rules:['']}).M;let n=0;for(let u=12;u<=28;u++)if(M.T[M.ix(u,19)]==TY.bridge)n++;return n};ok(w('wa')==2&&w('kikai')==3&&w('kumo')==1&&w('hari')==2,`橋の幅 和${w('wa')} 機械${w('kikai')} 雲${w('kumo')} 硝子${w('hari')}`)}
// 段階4：硝子の火は隣の家へ移る
{const S=new Sim({seed:3,worlds:['hari','wa'],rules:['']});run(S,DAY.sec+1,[null,null]);const hs=S.b.filter(b=>b.team==1&&b.k=='house');const a=hs[0];a.fire=SIEGE.fire.burn;a.fireBy=0;a.spread=0;run(S,8,[null,null]);ok(S.b.filter(b=>b.team==1&&b.fire>0).length>=2,'硝子の火矢の火が隣の建物へ移る')}
// 段階4：ふつう・むずかしいのCPUは止まらずに1試合を通す。むずかしいは放置に勝つ
for(const k of['normal','hard']){const S=new Sim({seed:5,worlds:['kumo','hari']});run(S,60*22,[new Cpu(S,0,k),new Cpu(S,1,'idle')]);ok(S.over&&S.over.win==0,`${k} が放置に勝つ（${S.over&&S.over.why} ${S.day}日目）`)}
// 城：食80・材120で上げると、30秒は民が生まれず、そのあと民の上限が20人
{const S=mk();S.res[0].food=500;S.res[0].mat=500;for(const[u,v]of[[12,32],[26,31],[13,35],[27,35],[12,29]]){if(!S.canPlace(0,'house',u,v))S.place(0,'house',u,v,1)}const n0=S.people(0).length;S.push({t:'castle',team:0});run(S,20);ok(S.upT[0]>0&&S.people(0).length==n0,'城に上げている間は民が生まれない');
 run(S,12);ok(S.rank[0]==1&&S.limit(0)==20,'30秒で城になり上限が20人');S.res[0].food=900;run(S,60);ok(S.people(0).length>12,'城になると12人を超えて増える（'+S.people(0).length+'人、寝床'+S.beds(0)+'）')}
// 眠り手：武器のない民は夢の間に家で眠り、1人で雫4を生む。家を壊されると外で倒れ、翌日寝込む
{const S=mk();run(S,DAY.sec+.5,[null,null]);const dr=S.u.filter(q=>q.team==0&&q.dsleep).length,d0=S.res[0].drop;ok(dr>=8&&S.alive(0).every(q=>q.kind!='bare'),`夢に入ると武器のない民（${dr}人）は家で眠る`);
 run(S,NIGHT.sec/2,[null,null]);const got=S.res[0].drop-d0;ok(Math.abs(got-dr*DROPS.sleeper/2)<1.5,`夢の半分で雫が ${got.toFixed(1)} 増える（${dr}人×4÷2）`);
 const h=S.b.find(b=>b.team==0&&b.k=='house'),inn=S.u.filter(q=>q.home==h.id&&q.dsleep);S.destroy(h,1);const d1=S.res[0].drop;run(S,5,[null,null]);ok(inn.length&&inn.every(q=>q.dsleep==2&&!q.down),'家を壊されると眠り手の雫が止まる（倒れない）');
 while(S.phase=='night')S.step();ok(inn.every(q=>!q.sleep&&!q.gone&&!q.dead),'朝に起きる（寝込まない）');ok(S.u.filter(q=>q.team==0&&q.dsleep).length==0,'朝にはみんな起きる')}
// 炉の守り火：昼、炉は近くの敵を撃つ。素手には強く兵には弱い。夢の間は撃たない
{const S=mk();S.step();const h=S.hearth(0);const b=S.add('bare',1,-1,h.u+2,h.v+1,0,1),sp=S.add('spear',1,-1,h.u-2,h.v+1,0,1);b.hold=sp.hold=1;
 for(let i=0;i<TICK*7;i++)S.step();ok(b.dead||b.hp<=b.mx-20,`炉のそばの素手の敵は火の粉で弱る（体力 ${Math.max(0,b.hp)|0}/${b.mx}）`);ok(sp.hp>sp.mx*.6||b.hp>0,'兵には火の粉が弱い');
 const far=S.add('bare',1,-1,h.u+HEARTH_FIRE.r+2,h.v,0,1);far.hold=1;const f0=far.hp;for(let i=0;i<TICK*3;i++)S.step();ok(far.hp==f0,'炉から離れた敵は撃たれない')}
{const S=mk();run(S,DAY.sec+.5,[null,null]);const h=S.hearth(0),b=S.add('bare',1,-1,h.u+2,h.v+1,0,1);b.hold=1;const n0=S.arrows.filter(a=>a.ember).length;run(S,5,[null,null]);ok(S.arrows.filter(a=>a.ember).length==n0,'夢の間は炉は撃たない')}
// 召喚の生き物は倒されるまで残る：朝に姿を消して昼は休み、次の夢で炉の前に戻る。傷は残る
{const S=mk();run(S,DAY.sec+.5,[null,null]);const h=S.hearth(0),b=S.add('maw',0,-1,h.u,h.v-3,0,-1);S.beasts[0]++;b.hp=150;run(S,45,[null,null]);ok(!b.dead,'夢で45秒たっても消えない');
 while(S.phase=='night')S.step();ok(b.rest&&b.dead&&!b.gone,'朝には姿を消して休む');S.startDay();run(S,5,[null,null]);ok(b.rest&&S.alive(0).every(q=>!q.beast),'昼は出てこない');
 run(S,DAY.sec,[null,null]);ok(S.phase=='night'&&!b.rest&&!b.dead&&b.hp==150&&S.beasts[0]==1,'次の夢で戻る（傷はそのまま '+b.hp+'）');
 S.down(b,-1,'test');ok(b.gone&&S.beasts[0]==0,'倒されたら消える')}

{const S=new Sim({seed:3,worlds:['wa','wa']});while(S.phase=='day')S.step();}
{const S=new Sim({seed:3,worlds:['wa','wa']});const b=S.u.filter(q=>q.team==0&&q.kind=='bare');S.push({t:'awake',team:0,ids:[b[0].id],on:1});S.step();while(S.phase=='day')S.step();const a=S.get(b[0].id);ok(!a.dsleep&&!a.dead,'起こしておいた民は夢でも家で眠らない');ok(b.slice(1).some(q=>q.dsleep),'ほかの民は家で眠る')}
console.log(fails?`\n${fails}件が通らない`:'\nすべて通った');process.exit(fails?1:0);
