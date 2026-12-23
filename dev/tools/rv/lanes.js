const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join('/mnt/project-files/yominokuni/src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,RULE_ORDER,WORLD_IDS,dist};');
const {Sim,Cpu,TICK,WORLD_IDS}=G;
const n=+process.argv[2]||8,d=process.argv[3]||'hard';
const agg={};const bump=(k)=>agg[k]=(agg[k]||0)+1;let forestLeft=[],homeLeft=[],res=[];
for(let i=0;i<n;i++){const w=[WORLD_IDS[i%4],WORLD_IDS[(i*3+1)%4]];
 const rs=G.RULE_ORDER.slice().sort((a,b)=>((i*7+a.length*13)%5)-((i*7+b.length*13)%5));
 const S=new Sim({seed:300+i,worlds:w,rules:rs});const ai=[new Cpu(S,0,d),new Cpu(S,1,d)];let t=0;let lastDay=0;
 const M=S.M;const fr0=M.res.filter(r=>r.k=='tree'&&r.u>28&&r.v>15&&r.v<24).reduce((a,r)=>a+r.left,0);
 while(!S.over&&t<TICK*60*25){for(const c of ai)c.step();S.step();if(S.phase=='morning'){S.startDay()}t++;
  if(S.day!=lastDay){lastDay=S.day;const h=[0,1].map(tm=>{const hh=M.spawn[tm];return M.res.filter(r=>G.dist(hh.u,hh.v,r.u,r.v)<14).reduce((a,r)=>a+Math.max(0,r.left),0)});homeLeft.push(`d${S.day}:${h.join('/')}`)}}
 const fr=M.res.filter(r=>r.k=='tree'&&r.u>28&&r.v>15&&r.v<24).reduce((a,r)=>a+Math.max(0,r.left),0);
 const line=S.hist.map(h=>`${h.day}${h.rule[0]||'-'}:${h.route[0]||'·'}/${h.route[1]||'·'}`).join(' ');
 for(const h of S.hist)for(const r of h.route){bump((h.rule||'none')+':'+(r||'none'))}
 const raw=S.hist.reduce((a,h)=>{for(const s of h.stats)for(const k in s.route)a[k]=(a[k]||0)+s.route[k];return a},{});
 console.log(w.join('/'),'map',w[1],'over',S.over&&S.over.why,'day',S.day,'forest',fr0,'->',fr,'|',line,'|raw',JSON.stringify(raw));
 console.log('  homeRes(r<14)',homeLeft.join(' '));homeLeft=[];
}
console.log(JSON.stringify(agg));
