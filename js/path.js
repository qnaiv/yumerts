// 流れの地図。行き先のマスから全マスへの歩く距離を1枚作り、同じ行き先の民で共有する
// 木が伐られたり建物が建ったりして地図が変わったら（M.ver が変わったら）作り直す
const NB8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[-1,-1,Math.SQRT2]];
class Flow{
 constructor(M,climb=0){this.M=M;this.c=climb;this.cache=new Map();this.ver=-1}
 get(gu,gv){const M=this.M,N=M.N;if(this.ver!=M.ver){this.cache.clear();this.ver=M.ver}
  let [a,b]=M.near(gu,gv);a=clamp(Math.floor(a),0,N-1);b=clamp(Math.floor(b),0,N-1);const g=M.ix(a,b);let f=this.cache.get(g);if(f)return f;
  if(this.cache.size>160)this.cache.clear();
  const D=new Float32Array(N*N).fill(1e9);D[g]=0;
  // 優先度つき探索（二分ヒープ）
  const hk=[],hv=[];const push=(k,v)=>{let i=hk.length;hk.push(k);hv.push(v);while(i){const p=(i-1)>>1;if(hv[p]<=hv[i])break;[hk[p],hk[i]]=[hk[i],hk[p]];[hv[p],hv[i]]=[hv[i],hv[p]];i=p}};
  const pop=()=>{const k=hk[0],v=hv[0],lk=hk.pop(),lv=hv.pop();if(hk.length){hk[0]=lk;hv[0]=lv;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<hk.length&&hv[l]<hv[m])m=l;if(r<hk.length&&hv[r]<hv[m])m=r;if(m==i)break;[hk[m],hk[i]]=[hk[i],hk[m]];[hv[m],hv[i]]=[hv[i],hv[m]];i=m}}return[k,v]};
  push(g,0);
  while(hk.length){const[c,d0]=pop();if(d0>D[c]+1e-6)continue;const cu=c%N,cv=c/N|0;
   for(const[du,dv,w]of NB8){const nu=cu+du,nv=cv+dv;if(!M.inside(nu,nv))continue;// 逆向きに歩けるか（nu,nv から cu,cv へ）
    if(!M.pass(nu,nv,-du,-dv,this.c))continue;const j=M.ix(nu,nv),d=D[c]+w;if(d<D[j]-1e-6){D[j]=d;push(j,d)}}}
  f={g,D,gu:a+.5,gv:b+.5};this.cache.set(g,f);return f}
 // 今いる所から次に向かう点。見通せる限り先のマスへまっすぐ向かう
 next(f,u,v){const M=this.M,N=M.N;let cu=clamp(Math.floor(u),0,N-1),cv=clamp(Math.floor(v),0,N-1);if(f.D[M.ix(cu,cv)]>=1e9)return null;let pt=[cu+.5,cv+.5],ku=cu,kv=cv;
  for(let step=0;step<6;step++){let bu=-1,bv=-1,bd=f.D[M.ix(ku,kv)];for(const[du,dv]of NB8){const nu=ku+du,nv=kv+dv;if(!M.inside(nu,nv)||!M.pass(ku,kv,du,dv,this.c))continue;const d=f.D[M.ix(nu,nv)];if(d<bd-1e-6){bd=d;bu=nu;bv=nv}}
   if(bu<0)break;ku=bu;kv=bv;const c=[ku+.5,kv+.5];if(step>0&&!M.line(u,v,c[0],c[1],this.c))break;pt=c;if(ku+kv*N==f.g)break}
  return pt}
 reach(f,u,v){const M=this.M,N=M.N;const i=M.ix(clamp(Math.floor(u),0,N-1),clamp(Math.floor(v),0,N-1));return f.D[i]<1e9}
}
