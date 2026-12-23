// 夢の戦いだけを切り出して、CPUの戦い方を比べる（node tools/duel.js [CPUの強さ]）
// 両国に同じ兵（槍3・盾1・弓1）を炉の前に置き、こちらは「かたまりに一番近い敵へ全員」で1.5秒ごとに命じる
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,dist,DAY};');
const {Sim,Cpu,TICK,dist,DAY}=G;const k=process.argv[2]||'hard',N=+process.env.N||12;let alive=[0,0],wins=[0,0,0];
const mix=['spear','spear','shield','bow','spear','shield','bow'];
for(let s=0;s<N;s++){const S=new Sim({seed:600+s,worlds:['wa','wa'],rules:['']});while(S.phase=='day')S.step();
 for(const q of S.u)if(q.team<2&&q.kind=='bare'){q.gone=1;q.dead=1;q.dsleep=0}
 for(let t=0;t<2;t++){const h=S.hearth(t);for(let i=0;i<6;i++){const q=S.add(mix[i],t,-1,h.u+(i%3)-1+(s%2?0:.3),h.v+(t?3:-3)+(i>=3?(t?1:-1):0),0,t?1:-1)}}
 const ai=new Cpu(S,1,k);S.push({t:'card',team:0,id:S.offer[0][0]});
 // CPU は自分の隊を組む時間をもらう
 const mine1=S.alive(1).map(q=>q.id);S.push({t:'group',team:1,ids:mine1.slice(0,5)});
 let i=0;while(S.phase=='night'&&S.alive(0).length&&S.alive(1).length){if(i%45==0){const L=S.alive(0),E=S.alive(1);const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;let b=E[0],bd=1e9;for(const e of E){const d=dist(cu,cv,e.u,e.v);if(d<bd){bd=d;b=e}}S.push({t:'atk',team:0,ids:L.map(q=>q.id),target:b.id})}ai.step();S.step();i++}
 const a=[S.alive(0).length,S.alive(1).length];alive[0]+=a[0];alive[1]+=a[1];wins[a[0]>a[1]?0:a[1]>a[0]?1:2]++}
console.log(`夢の6対6（${N}回）：かたまり役の勝ち${wins[0]} ${k}の勝ち${wins[1]} 引き分け${wins[2]}　残った兵 ${alive[0]} 対 ${alive[1]}`);
