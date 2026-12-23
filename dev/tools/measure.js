// CPU同士で試合を回して長さと終わり方を測る（node tools/measure.js [試合数] [難易度0] [難易度1]）
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,RULE_ORDER:typeof RULE_ORDER!="undefined"?RULE_ORDER:null,WORLD_IDS};');
const {Sim,Cpu,TICK,WORLD_IDS}=G;
// PATCH='BUILD.house.hp=130;DROPS.sleeper=3' のように数値を試しに変えて測れる（ファイルは変えない）
if(process.env.PATCH)vm.runInThisContext(process.env.PATCH);
const n=+process.argv[2]||20,d0=process.argv[3]||'normal',d1=process.argv[4]||d0,only=process.argv[5];
const rules=G.RULE_ORDER||['','mirror','moon','invert'];
const out=[];
for(let i=0;i<n;i++){const w=[WORLD_IDS[i%4],WORLD_IDS[(i*3+1)%4]];if(only)w[0]=w[1]=only;
 const rs=rules.slice().sort((a,b)=>((i*7+a.length*13)%5)-((i*7+b.length*13)%5));
 const S=new Sim({seed:100+i,worlds:w,rules:rs});const ai=[new Cpu(S,0,d0),new Cpu(S,1,d1)];let t=0;
 while(!S.over&&t<TICK*60*25){for(const c of ai)c.step();S.step();if(S.phase=='morning')S.startDay();t++}
 // 画面では切り替わり（3秒＋1.5秒）と札選びが入るので、1日あたり約8秒を足して分を出す
 const sec=t/TICK+S.day*8,o=S.over||{why:'timeout',win:-1};
 out.push({w:w.join('/'),day:S.day,min:+(sec/60).toFixed(1),why:o.why,win:o.win,p:[S.people(0).length,S.people(1).length],lost:[S.total[0].lost,S.total[1].lost]});
 console.log(JSON.stringify(out[out.length-1]))}
const fall=out.filter(r=>r.why=='fall'),inr=fall.filter(r=>r.min>=10&&r.min<=20).length,er=out.filter(r=>r.why=='erosion').length;
console.log(`${d0} 対 ${d1}：${n}試合　滅亡 ${fall.length}（うち10〜20分 ${inr}＝${(inr/n*100|0)}%）　8日目の朝 ${er}＝${(er/n*100|0)}%　勝ち 先手${out.filter(r=>r.win==0).length} 後手${out.filter(r=>r.win==1).length}`);
