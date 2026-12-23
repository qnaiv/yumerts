// 昼の家荒らしの場面だけを切り出して、CPUがどう守るかを見る（node tools/raid2.js [CPUの強さ] [攻める兵の数]）
// 2日目の昼：CPUの兵は前の夜に倒れて寝込み中、こちらの槍と盾がCPUの家を壊しに行く
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,dist,DAY,NIGHT};');
const {Sim,Cpu,TICK,dist,DAY,NIGHT}=G;const k=process.argv[2]||'hard',N=+process.argv[3]||6,arm=process.env.NOARM?0:1;let tot={hl:0,dead:0,down:0,armed:0};
for(let s=0;s<6;s++){const S=new Sim({seed:500+s,worlds:['wa','wa'],rules:['']});const ai=new Cpu(S,1,k);let t=0;
 // 1日目はCPUだけ国を育てる
 while(S.day<2||S.phase!='day'){ai.step();S.step();if(S.phase=='morning')S.startDay();t++}
 // CPUの兵は寝込ませる（前の夜に負けた形）。武器庫を消す場面も選べる
 for(const q of S.u)if(q.team==1&&!q.gone&&q.kind!='bare'){q.sleep=1;q.dead=S.tick||1}
 if(!arm)for(const b of S.b)if(b.team==1&&b.k=='armory'&&!b.dead)S.destroy(b,0);
 if(process.env.MAT)S.res[1].mat=+process.env.MAT;const h=S.hearth(1);const mine=[];for(let i=0;i<N;i++){const q=S.add(i%3==2?'shield':'spear',0,-1,h.u+(i%3)-1,h.v-7-(i>>2),0,1);mine.push(q)}
 const p0=S.people(1).length,hb=S.b.filter(b=>b.team==1&&b.k=='house'&&!b.dead).length;
 for(let i=0;i<TICK*80&&!S.over&&S.phase=='day';i++){if(i%45==0){const L=mine.filter(q=>!q.dead);if(L.length){const cu=L.reduce((a,q)=>a+q.u,0)/L.length,cv=L.reduce((a,q)=>a+q.v,0)/L.length;let tg=null,bd=3.5;for(const e of S.alive(1)){const d=dist(cu,cv,e.u,e.v);if(d<bd){bd=d;tg=e}}
    if(!tg){bd=1e9;for(const b of S.b){if(b.team!=1||b.dead||b.k!='house')continue;const d=dist(cu,cv,b.u,b.v);if(d<bd){bd=d;tg=b}}}if(tg)S.push({t:'atk',team:0,ids:L.map(q=>q.id),target:tg.id})}}
  ai.step();S.step()}
 const r={hl:hb-S.b.filter(b=>b.team==1&&b.k=='house'&&!b.dead).length,dead:p0-S.people(1).length,down:mine.filter(q=>q.dead).length,armed:S.alive(1).filter(q=>q.kind!='bare').length};
 for(const x in r)tot[x]+=r[x];console.log(JSON.stringify(r))}
console.log(`昼の家荒らし（${N}人${arm?'':'・武器庫なし'}）対 ${k}：6場面で 壊された家${tot.hl}　死んだCPUの民${tot.dead}　倒した攻め手${tot.down}　持ち替えた民${tot.armed}`);
