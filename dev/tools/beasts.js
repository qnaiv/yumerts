// 召喚の生き物が何夜生き残るかを CPU 同士で数える（node tools/beasts.js [試合数] [強さ]）
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,WORLD_IDS};');
const {Sim,Cpu,TICK,WORLD_IDS}=G;const n=+process.argv[2]||8,k=process.argv[3]||'hard';let sum=0,nights=[],maxAlive=0,end=[];
for(let i=0;i<n;i++){const S=new Sim({seed:900+i,worlds:[WORLD_IDS[i%4],WORLD_IDS[(i+2)%4]]});const A=[new Cpu(S,0,k),new Cpu(S,1,k)];const seen={};let t=0;
 while(!S.over&&t<TICK*60*25){A[0].step();A[1].step();S.step();if(S.phase=='morning')S.startDay();
  if(S.phase=='night'&&S.pt==1)for(const q of S.u)if(q.beast&&!q.gone){seen[q.id]=seen[q.id]||{b:S.day,n:0};seen[q.id].n++}
  if(S.phase=='night'){const a=S.u.filter(q=>q.beast&&!q.dead).length;if(a>maxAlive)maxAlive=a}t++}
 for(const id in seen){sum++;nights.push(seen[id].n)}end.push(`${S.over?S.over.why+':'+S.over.win:'-'} d${S.day} 召喚${Object.values(seen).length}(${Object.keys(seen).map(i=>S.get(+i).team).join('')})`)}
console.log(end.join('　'));const h={};for(const x of nights)h[x]=(h[x]||0)+1;
console.log(`${k}同士 ${n}試合：夢の始まりに残っていた生き物 ${sum}体　出てきた夜の数の分かれ ${JSON.stringify(h)}　同時に出ていた最大 ${maxAlive}体`);
