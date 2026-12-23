// 「兵を連れて昼に家を壊しに行く」遊び方をまねる相手。国づくりはふつうのCPUと同じで、2日目から昼は兵を全部連れてCPUの家（なければ一番近い建物）を攻め、近くの敵の民は先に倒す
// node tools/raid.js [試合数] [CPUの強さ]
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,WORLD_IDS,dist};');
const {Sim,Cpu,TICK,WORLD_IDS,dist}=G;if(process.env.PATCH)vm.runInThisContext(process.env.PATCH);const n=+process.argv[2]||8,k=process.argv[3]||'hard',V=process.env.V;let w=[0,0,0],sum='';
for(let i=0;i<n;i++){const S=new Sim({seed:400+i,worlds:[WORLD_IDS[i%4],WORLD_IDS[(i+2)%4]]});const me=new Cpu(S,0,process.env.ME||'easy'),ai=new Cpu(S,1,k);let t=0,hl=0;
 while(!S.over&&t<TICK*60*25){const raid=S.phase=='day'&&S.day>=2&&S.time>15;
  if(raid&&t%45==0){const L=S.alive(0).filter(q=>q.kind!='bare'&&!q.beast);if(L.length){const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;
    let tg=null,bd=1e9;for(const e of S.alive(1))if(e.kind!='bare'||1){const d=dist(cu,cv,e.u,e.v);if(d<4&&d<bd){bd=d;tg=e}}
    if(!tg)for(const b of S.b){if(b.team!=1||b.dead)continue;const d=dist(cu,cv,b.u,b.v)+(b.k=='house'?0:b.k=='hearth'?3:8);if(d<bd){bd=d;tg=b}}
    if(tg)S.push({t:'atk',team:0,ids:L.map(q=>q.id),target:tg.id})}}
  if(!raid||t%45!=0)me.step();
  ai.step();S.step();if(S.phase=='morning'){hl+=S.morning[1].lost.filter(x=>x=='house').length;S.startDay()}t++}
 const o=S.over||{win:-1};w[o.win<0?2:o.win]++;sum+=`${o.why||'-'}:${o.win} d${S.day} 民${S.people(0).length}/${S.people(1).length} 家失${S.total[1].lost}　`}
console.log(sum);console.log(`家を壊しに行く遊び方 対 ${k}：攻める側の勝ち ${w[0]}　CPUの勝ち ${w[1]}　引き分け ${w[2]}`);
