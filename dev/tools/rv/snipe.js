// 昼は hard の国づくり、夢は武器のある民全員で「眠り手のいる敵の家」だけを狙う（敵の民は無視）
const fs=require('fs'),vm=require('vm'),path=require('path');
const R='/mnt/project-files/yominokuni/src/js';
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(R,f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,WORLD_IDS,RULE_ORDER,dist};');
const {Sim,Cpu,TICK,WORLD_IDS,dist}=G;if(process.env.PATCH)vm.runInThisContext(process.env.PATCH);const n=+process.argv[2]||12,k=process.argv[3]||'hard',base=+process.argv[4]||1100;
let w=[0,0,0],sum='';
for(let i=0;i<n;i++){const ws=[WORLD_IDS[i%4],WORLD_IDS[(i+1+Math.floor(i/4))%4]];
 const S=new Sim({seed:base+i,worlds:ws,rules:G.RULE_ORDER.slice()});const me=new Cpu(S,0,'hard'),ai=new Cpu(S,1,k);let t=0;
 while(!S.over&&t<TICK*60*25){
  if(S.phase=='night'){if(S.offer[0]&&S.offer[0].length&&!S.picked[0])S.push({t:'card',team:0,id:S.offer[0][0]});
   if(t%45==0){const L=S.alive(0).filter(q=>q.kind!='bare'&&q.kind!='miko');if(L.length){const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;
    const occ=new Set(S.u.filter(q=>q.team==1&&q.dsleep).map(q=>q.home));let tg=null,bd=1e9;for(const b of S.b){if(b.team!=1||b.dead||b.k!='house')continue;const d=dist(cu,cv,b.u,b.v)-(occ.has(b.id)?10:0);if(d<bd){bd=d;tg=b}}
    if(!tg)tg=S.hearth(1);if(tg)S.push({t:'atk',team:0,ids:L.map(q=>q.id),target:tg.id})}}}
  else me.step();
  ai.step();S.step();if(S.phase=='morning')S.startDay();t++}
 const o=S.over||{win:-1};w[o.win<0?2:o.win]++;sum+=`${o.why}:${o.win} d${S.day} ${S.people(0).length}/${S.people(1).length}  `}
console.log(sum);console.log(`夢で家だけ狙う 対 ${k}：狙う側 ${w[0]} CPU ${w[1]} 引 ${w[2]}`);
