// 「全員で1人ずつ囲む」遊び方をまねる相手（夢の間は素手も含めた全員で、まとまりに一番近い敵を狙い続ける）。昼の国づくりはふつうのCPUと同じ
// node tools/gang.js [試合数] [CPUの強さ]
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,WORLD_IDS,dist};');
const {Sim,Cpu,TICK,WORLD_IDS,dist}=G;const n=+process.argv[2]||10,k=process.argv[3]||'hard';let w=[0,0,0],sum='';
for(let i=0;i<n;i++){const S=new Sim({seed:200+i,worlds:[WORLD_IDS[i%4],WORLD_IDS[(i+1)%4]]});const me=new Cpu(S,0,'normal'),ai=new Cpu(S,1,k);let t=0;
 const DAYG=process.env.DAY;while(!S.over&&t<TICK*60*25){if(S.phase=='night'||(DAYG&&S.day>=2)){if(S.phase=='night'&&!S.picked[0]&&S.offer[0].length)S.push({t:'card',team:0,id:S.offer[0][0]});
   if(t%45==0&&S.time>2){const L=S.alive(0).filter(q=>!q.down&&!q.beast&&(S.phase=='night'||q.kind!='bare'||S.day>=2)),E=S.alive(1).filter(q=>!q.down);if(L.length&&E.length){const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;let b=E[0],bd=1e9;for(const e of E){const d=dist(cu,cv,e.u,e.v);if(d<bd){bd=d;b=e}}S.push({t:'atk',team:0,ids:L.map(q=>q.id),target:b.id})}}}
  if(S.phase!='night')me.step();ai.step();S.step();if(S.phase=='morning')S.startDay();t++}
 const o=S.over||{win:-1};w[o.win<0?2:o.win]++;sum+=`${o.why||'-'}:${o.win} d${S.day} 民${S.people(0).length}/${S.people(1).length}　`}
console.log(sum);console.log(`囲む遊び方 対 ${k}：囲む側の勝ち ${w[0]}　CPUの勝ち ${w[1]}　引き分け ${w[2]}`);
