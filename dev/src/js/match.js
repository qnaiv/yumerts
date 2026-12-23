// 試合の始まり方。世界の組と、夢の決まりの順（3つの決まりを順に、毎試合入れ替える）。CPUの世界は「おまかせ」なら4つから選ぶ
function newSim(set,seed){const r=rng(seed);const order=RULE_ORDER.slice();for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 const w1=set.foe&&set.foe!='any'?set.foe:WORLD_IDS.filter(w=>WORLDS[w].ready)[Math.floor(r()*WORLD_IDS.filter(w=>WORLDS[w].ready).length)];
 // 手ほどきは夢の決まりを鏡の川→月が落ちる→高さ逆さまの順に
 if(set.tut)order.splice(0,order.length,...RULE_ORDER);
 return new Sim({seed,worlds:[set.world,w1],rules:set.rules?order:[]})}
