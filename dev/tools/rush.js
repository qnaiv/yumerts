// 初動の全員突撃をまねる（node tools/rush.js [試合数] [CPUの強さ]）
// 1日目の昼、START秒たったら民全員でCPUの里へ。かたまりに一番近い敵の民を全員で狙い、倒したら次へ。敵の民がいなければ家
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,dist,WORLD_IDS,HEARTH_FIRE};');
const {Sim,Cpu,TICK,dist,WORLD_IDS,HEARTH_FIRE}=G;const n=+process.argv[2]||8,k=process.argv[3]||'hard',ST=+process.env.START||5,V=process.env.V;let w=[0,0,0],sum='';
for(let i=0;i<n;i++){const S=new Sim({seed:700+i,worlds:[WORLD_IDS[i%4],WORLD_IDS[(i+1)%4]]});const ai=new Cpu(S,1,k);let t=0;
 while(!S.over&&t<TICK*60*(+process.env.MIN||6)){const rush=S.phase=='day'&&S.time>ST;
  if(S.phase=='night'&&S.offer&&S.offer[0]&&!S.pick0){S.push({t:'card',team:0,id:S.offer[0][0]});S.pick0=1}
  if(S.phase=='morning'){S.startDay();S.pick0=0}
  if(rush&&t%30==0){const L=S.alive(0).filter(q=>!q.beast);if(L.length){const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;
    let tg=null,bd=1e9;for(const e of S.alive(1)){const d=dist(cu,cv,e.u,e.v);if(d<bd){bd=d;tg=e}}
    const H=S.hearth(1),safe=x=>!H||dist(x.u,x.v,H.u,H.v)>HEARTH_FIRE.r+1;
    if(process.env.SMART){tg=null;bd=1e9;for(const e of S.alive(1)){if(!safe(e))continue;const d=dist(cu,cv,e.u,e.v);if(d<bd){bd=d;tg=e}}if(!tg||bd>8){let b2=1e9;for(const b of S.b){if(b.team!=1||b.dead||!safe(b))continue;const d=dist(cu,cv,b.u,b.v);if(d<b2){b2=d;tg=b}}}}
    else if(!tg||bd>12){let b2=1e9;for(const b of S.b){if(b.team!=1||b.dead)continue;const d=dist(cu,cv,b.u,b.v)+(b.k=='hearth'?0:4);if(d<b2){b2=d;tg=b}}}
    if(tg)S.push({t:'atk',team:0,ids:L.map(q=>q.id),target:tg.id})}}
  if(V&&t%(TICK*5)==0)console.log(S.day,S.phase,S.time|0,'民',S.alive(0).length,S.alive(1).length);
  ai.step();S.step();S.nE=S.arrows.filter(a=>a.ember).length+(S.nE||0)*0+(S.nE||0);t++}
 const o=S.over||{win:-1};w[o.win<0?2:o.win]++;sum+=`炉${S.nE|0} ${o.why||'-'}:${o.win} d${S.day} 民${S.people(0).length}/${S.people(1).length}　`}
console.log(sum);console.log(`初動の全員突撃 対 ${k}：突撃の勝ち ${w[0]}　CPUの勝ち ${w[1]}　まだ ${w[2]}`);
