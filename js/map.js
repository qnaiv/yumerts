// 地図のデータ。u は画面の右下へ、v は左下へ伸びる。画面を使わない
// 高さ: 1 地面、2 崖の上、坂は 1→2 をなめらかに、水は通れない
const TY={grass:0,water:1,bridge:2,ramp:3};
const SIDES=[[1,0],[-1,0],[0,1],[0,-1]];

// 試作3の地図。40×40マス。v の小さい側が相手（team1）、大きい側が自分（team0）で、v の向きに鏡写し（両国に同じ形）
// 炉の間に3本の道：左の崖道（登り口が1つ）、まん中の橋（川）、右の林（伐らないと通れない）
// world は地図の世界（相手の世界）。形はどの世界も同じで、変わるのは見た目だけ
function makeLand(world='wa'){
 const N=40,H=new Float32Array(N*N).fill(1),T=new Uint8Array(N*N),B=new Uint8Array(N*N),R=new Int8Array(N*N*2),Lo=new Float32Array(N*N).fill(1),props=[],res=[];
 const ix=(u,v)=>v*N+u,inside=(u,v)=>u>=0&&v>=0&&u<N&&v<N,mv=v=>N-1-v;
 // 自分の側（v>=20）を決めて、相手の側にも鏡写しで置く
 const both=(u,v,f)=>{f(u,v,1);f(u,mv(v),-1)};
 // 地図の世界ごとの味つけ（企画書「世界ごとの地図の味つけ」）。形は同じで、道ごとに小さく違う
 const F={wa:{cliff:2,u1:10,ramps:[[5,6]],bridge:[19,20],tree:1,gap:-1,thin:[]},
  kikai:{cliff:2,u1:11,ramps:[[5,6]],bridge:[19,20,21],tree:.5,gap:-1,thin:[]},
  hari:{cliff:2,u1:10,ramps:[[5],[9]],bridge:[19,20],tree:1,gap:-1,thin:[31,35]},
  kumo:{cliff:3,u1:10,ramps:[[5,6]],bridge:[19],tree:1,gap:33,thin:[]}}[world]||null;const W=F||{cliff:2,u1:10,ramps:[[5,6]],bridge:[19,20],tree:1,gap:-1,thin:[]};
 // 崖道：u2〜10（機械は11まで広い）、v15〜24 が崖の上。登り口は両側に1つずつ（硝子は1マス幅を2つ、雲は崖が1段高い）
 for(let v=15;v<=24;v++)for(let u=2;u<=W.u1;u++){if((u==2||u==W.u1)&&(v==15||v==24))continue;H[ix(u,v)]=W.cliff}
 const ramp=(u,v,du,dv,lo=1)=>both(u,v,(a,b,s)=>{const i=ix(a,b);T[i]=TY.ramp;H[i]=lo+.5;Lo[i]=lo;R[i*2]=du;R[i*2+1]=dv*s});
 for(const pr of W.ramps)for(const u of pr){ramp(u,25,0,-1,1);if(W.cliff==3)ramp(u,24,0,-1,2)}
 // まん中の川（v19,20）と橋（和・硝子は2マス幅、機械は3マス、雲は1マスの吊り橋）
 for(let u=12;u<=28;u++)for(const v of[19,20]){const i=ix(u,v);if(W.bridge.includes(u))T[i]=TY.bridge;else{T[i]=TY.water;H[i]=.4}}
 // 川の両端から崖と林へは岩でつなぐ（橋か崖道か林を通る）
 const block=(u,v,k)=>both(u,v,(a,b)=>{if(!inside(a,b))return;const i=ix(a,b);if(T[i]!=TY.grass||H[i]!=1||B[i])return;B[i]=1;props.push({k,u:a+.5,v:b+.5,i:(hash(a,b,4)*3)|0,block:1})});
 for(let v=18;v<=20;v++){block(11,v,'rock');block(29,v,'rock')}
 // 資源（木と岩は伐る・掘ると減る）。木は通れず、伐り尽くすと通れる
 const add=(k,amt,u,v)=>both(u,v,(a,b)=>{if(!inside(a,b))return;const i=ix(a,b);if(T[i]!=TY.grass||H[i]!=1||B[i])return;B[i]=1;const r={k,u:a+.5,v:b+.5,i:(hash(a,b,4)*3)|0,block:1,left:amt,c:i};props.push(r);res.push(r)});
 const tree=(u,v,k=1)=>add('tree',Math.round(ECO.tree.amt*k),u,v),rock=(u,v)=>add('quarry',ECO.rock.amt,u,v);
 // ふちの林
 for(let k=20;k<N;k++)for(const u of[0,1,N-1,N-2])if(hash(u,k,7)<(u==0||u==N-1?.92:.6))tree(u,k);
 for(let u=2;u<N-2;u++)if(hash(u,9,8)<.75)tree(u,N-1);
 // 右の林：u28〜37、v16〜23 を木で埋める
 // 右の林（機械は伐る時間が半分、硝子は刈ると細い道が2本開く、雲は伐らずに通れるすき間が1本）
 for(let v=20;v<=23;v++)for(let u=28;u<=37;u++){if(v==23&&hash(u,v,3)<.4)continue;if(u==W.gap)continue;tree(u,v,W.thin.includes(u)?.25:W.tree)}
 // 炉の近くの林と石場（炉に近いほど少なく早く尽きる）
 for(const[u,v]of[[9,30],[10,31],[9,32],[10,33],[8,31],[8,33],[11,32],[7,30],[30,32],[31,31],[31,33],[32,32],[29,33],[33,31],[33,33],[30,34],[12,37],[13,38],[26,37],[27,38],[14,36]])tree(u,v);
 for(const[u,v]of[[13,27],[26,27],[16,37]])rock(u,v);
 // 両国から見える川中の石場
 rock(14,21);rock(25,21);
 // 漁の場（2か所だけ）。川のふち
 const fish=[];for(const[u,v]of[[16,21],[24,18]])fish.push({k:'fish',u:u+.5,v:v+.5,c:ix(u,v)});
 // 通れる飾り
 const deco=(k,u,v)=>both(u,v,(a,b,s)=>props.push({k,u:a,v:s>0?b:N-b,i:0,block:0}));
 deco('lantern',17.6,26.2);deco('lantern',22.4,26.2);
 // 崖道の登り口の目印
 for(const pr of W.ramps)deco('lantern',pr[pr.length-1]+1.2,25.8);deco('grave',4.4,28.6);
 // 踏み固められた道（土の色にするだけ）
 const paths=[];const way=(pts)=>{paths.push(pts);paths.push(pts.map(([u,v])=>[u,N-v]))};
 way([[20,33],[20,28],[20,21]]);way([[18,31],[6,27],[6,25]]);way([[22,31],[33,26],[33,24]]);
 // 国の始まりの配置（u,v は左上の角）。相手の側は鏡写し
 const base=t=>{const f=(u,v,w,h)=>({u,v:t?N-v-h:v});return{hearth:f(19,33,3,3),house:[f(15,33,2,2),f(24,33,2,2)],field:[f(16,29,2,2),f(22,29,2,2)]}};
 const spawn=[0,1].map(t=>({u:20.5,v:t?9.5:30.5,fu:0,fv:t?1:-1,base:base(t)}));
 const M=makeMap(N,H,T,B,R,props,spawn,'三本道',Lo,'');M.paths=paths;M.res=res;M.fish=fish;M.world=world;
 // 道の区切り（数えるため）。左の崖道・まん中・右の林
 M.lane=u=>u<11?'left':u>28?'right':'center';M.band=[14,25];M.flavor=W;
 return M;
}
// 夢の決まりで地形を変える（同じ地図のまま）。昼は決まりなし
function setRule(M,rule){M.rule=rule||'';const N=M.N;
 if(!M.base)M.base={H:M.H.slice(),R:M.R.slice(),Lo:M.Lo.slice()};
 M.H.set(M.base.H);M.R.set(M.base.R);M.Lo.set(M.base.Lo);
 // 高さ逆さま：崖は穴になり、坂は穴へ下りる向きになる
 if(rule=='invert')for(let i=0;i<N*N;i++){if(M.T[i]==TY.ramp){M.Lo[i]=1-M.Lo[i];M.R[i*2]=-M.R[i*2];M.R[i*2+1]=-M.R[i*2+1];M.H[i]=M.Lo[i]+.5}else if(M.H[i]>1)M.H[i]=2-M.H[i]}
 M.ver++}

function makeMap(N,H,T,B,R,props,spawn,name,Lo,rule=''){
 const M={N,H,T,B,R,props,spawn,name,Lo,rule,ver:0};
 M.ix=(u,v)=>v*N+u;
 M.inside=(u,v)=>u>=0&&v>=0&&u<N&&v<N;
 // 建物で塞がったマス（建物の番号）。畑は歩ける
 M.occ=new Int32Array(N*N);
 M.walk=i=>(M.rule=='mirror'||T[i]!=TY.water)&&!B[i]&&!M.occ[i];
 // 辺の高さ。坂は上る側が2、下る側が1、横は1.5
 // 鏡の川の夜は、水も地面と同じ高さとして歩ける
 M.sideH=(i,du,dv)=>{if(M.rule=='mirror'&&T[i]==TY.water)return 1;if(T[i]!=TY.ramp)return H[i];const a=R[i*2],b=R[i*2+1],lo=Lo[i];if(a==du&&b==dv)return lo+1;if(a==-du&&b==-dv)return lo;return lo+.5};
 // 隣のマスへ歩けるか（上下左右）
 // c=1 は1段までなら崖も登り降りできる民（雲の世界）
 M.pass4=(u,v,du,dv,c)=>{const a=u+du,b=v+dv;if(!M.inside(u,v)||!M.inside(a,b))return false;const i=M.ix(u,v),j=M.ix(a,b);if(!M.walk(i)||!M.walk(j))return false;return Math.abs(M.sideH(i,du,dv)-M.sideH(j,-du,-dv))<(c?1.01:.01)};
 // 斜めは両側の上下左右が通れるときだけ
 M.pass=(u,v,du,dv,c)=>{if(!du||!dv)return M.pass4(u,v,du,dv,c);return M.pass4(u,v,du,0,c)&&M.pass4(u+du,v,0,dv,c)&&M.pass4(u,v,0,dv,c)&&M.pass4(u,v+dv,du,0,c)};
 // 足元の高さ（坂はなめらか）
 M.hAt=(u,v)=>{const a=clamp(Math.floor(u),0,N-1),b=clamp(Math.floor(v),0,N-1),i=M.ix(a,b);if(T[i]!=TY.ramp)return H[i];const du=R[i*2],dv=R[i*2+1];const fu=u-a,fv=v-b;const k=du>0?fu:du<0?1-fu:dv>0?fv:1-fv;return Lo[i]+clamp(k)};
 M.cellH=(u,v)=>{const a=clamp(Math.floor(u),0,N-1),b=clamp(Math.floor(v),0,N-1);return H[M.ix(a,b)]};
 // まっすぐ歩けるか（マスの境目ごとに確かめる）
M.line=(u0,v0,u1,v1,c)=>{const n=Math.ceil(Math.hypot(u1-u0,v1-v0)*4)+1;let pu=Math.floor(u0),pv=Math.floor(v0);if(!M.inside(pu,pv)||!M.walk(M.ix(pu,pv)))return false;for(let k=1;k<=n;k++){const u=lerp(u0,u1,k/n),v=lerp(v0,v1,k/n),cu=Math.floor(u),cv=Math.floor(v);if(cu==pu&&cv==pv)continue;if(!M.pass(pu,pv,Math.sign(cu-pu),Math.sign(cv-pv),c))return false;if(Math.abs(cu-pu)>1||Math.abs(cv-pv)>1)return false;pu=cu;pv=cv}return true};
 // いちばん近い歩けるマスの中心
 M.near=(u,v,R0=10)=>{let a=clamp(Math.floor(u),0,N-1),b=clamp(Math.floor(v),0,N-1);if(M.walk(M.ix(a,b)))return[u,v];let best=null,bd=1e9;for(let r=1;r<R0&&!best;r++)for(let q=-r;q<=r;q++)for(let p=-r;p<=r;p++){const x=a+p,y=b+q;if(!M.inside(x,y)||!M.walk(M.ix(x,y)))continue;const d=Math.hypot(x+.5-u,y+.5-v);if(d<bd){bd=d;best=[x+.5,y+.5]}}return best||[u,v]};
 return M;
}
