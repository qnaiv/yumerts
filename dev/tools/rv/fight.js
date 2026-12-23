const fs=require('fs'),vm=require('vm'),path=require('path');
const src=['util','data','map','path','sim','match','ai','theme'].map(f=>fs.readFileSync(path.join('/mnt/project-files/yominokuni/src/js',f+'.js'),'utf8')).join('\n');
vm.runInThisContext(src+'\n;globalThis.G={Sim,Cpu,TICK,dist,NIGHT,KIND,DAY};');
const {Sim,TICK,dist,NIGHT,KIND}=G;NIGHT.sec=600;NIGHT.cardSec=0;
function fight(A,B,opt={}){ // A,B arrays of kinds
 const S=new Sim({seed:opt.seed||1,worlds:['wa','wa'],rules:['']});while(S.phase=='day')S.step();
 S.cards=[[],[]];S.offer=[[],[]];
 for(const q of S.u)if(q.team<2&&!q.dsleep){q.gone=1;q.dead=1;q.sleep=0}
 const put=(L,t)=>L.map((k,i)=>{const u=17+(i%5)*1.0+(opt.jit?(opt.seed%3)*.2:0),v=(opt.flip?!t:t)?24.5-Math.floor(i/5):28.5+Math.floor(i/5)*1;return S.add(k,t,-1,u,v,0,(opt.flip?!t:t)?1:-1)});
 const a=put(A,0),b=put(B,1);
 const ctl=(t)=>{const L=S.alive(t),E=S.alive(1-t);if(!L.length||!E.length)return;const cu=L.reduce((x,q)=>x+q.u,0)/L.length,cv=L.reduce((x,q)=>x+q.v,0)/L.length;let bb=E[0],bd=1e9;for(const e of E){const d=dist(cu,cv,e.u,e.v);if(d<bd){bd=d;bb=e}}
  const nf=L.filter(q=>!(q.q[0]&&q.q[0].k=='atk'&&q.q[0].id==bb.id)&&!q.guard);if(nf.length)S.push({t:'atk',team:t,ids:nf.map(q=>q.id),target:bb.id});
  if(opt.skill){const sp=L.filter(q=>q.kind=='spear'&&q.tcd<=0&&S.nearEnemy(q,3));if(sp.length)S.push({t:'skill',k:'thrust',team:t,ids:sp.map(q=>q.id)});}
  if(opt.guard&&opt.guard[t]){const sh=L.filter(q=>q.kind=='shield'&&!q.guard&&S.nearEnemy(q,2));if(sh.length)S.push({t:'skill',k:'guard',team:t,ids:sh.map(q=>q.id)})}};
 let i=0;while(S.alive(0).length&&S.alive(1).length&&i<TICK*300){if(i%15==0){ctl(0);ctl(1)}S.step();i++}
 const hp=t=>S.alive(t).reduce((x,q)=>x+q.hp/q.mx,0);
 return {w:S.alive(0).length&&!S.alive(1).length?0:S.alive(1).length&&!S.alive(0).length?1:-1,left:[S.alive(0).length,S.alive(1).length],hp:[hp(0).toFixed(1),hp(1).toFixed(1)],sec:(i/TICK).toFixed(0)};
}
module.exports={fight,G};
if(require.main===module){
 const K=['bare','spear','shield','bow'];const n=+process.argv[2]||1,skill=!!process.env.SKILL;
 console.log(`${n}対${n} skill=${skill}  （行が攻め側A、値=A勝ち数/4 seeds と残HP）`);
 for(const x of K){let row=x.padEnd(7);for(const y of K){let w=0,l=0,h=0;for(let s=1;s<=4;s++){const r=fight(Array(n).fill(x),Array(n).fill(y),{seed:s,skill,jit:1});if(r.w==0)w++;if(r.w==1)l++;h+=r.w==0?+r.hp[0]:r.w==1?-r.hp[1]:0}row+=` ${y}:${w}-${l}(${(h/4).toFixed(1)})`}console.log(row)}
}
