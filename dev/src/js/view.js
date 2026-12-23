// 世界の描画。地面は昼用と夢用を先に1枚ずつ描いておき、民と木は奥から順に描く
const VW={OX:0,OY:56,TW:0,TH:0,terr:[],mini:[],moon:null,cache:{}};
// 夢の決まりで地形が変わるので、決まりごとに一度だけ描いて取っておく
function useTerrain(M){const k=M.world+'.'+(M.rule||'base');if(!VW.cache[k]){buildTerrain(M);VW.cache[k]={terr:VW.terr.slice(),mini:VW.mini.slice()}}VW.terr=VW.cache[k].terr;VW.mini=VW.cache[k].mini}
const P2=(M,u,v,h=M.hAt(u,v))=>[VW.OX+(u-v)*12,VW.OY+(u+v)*6-h*10];
function segD(px,py,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],k=clamp(((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy||1));return Math.hypot(px-a[0]-dx*k,py-a[1]-dy*k)}
function buildTerrain(M){const N=M.N;VW.terr=[];VW.mini=[];VW.OX=N*12+24;VW.TW=N*24+48;VW.TH=N*12+VW.OY+48;
 const WD=M.world||'wa',KI=WD=='kikai',HA=WD=='hari',KU=WD=='kumo';
 for(let n=0;n<2;n++){C=PALW[WD][n];NT=n;const c=cv(VW.TW,VW.TH),x=c.getContext('2d'),im=x.createImageData(VW.TW,VW.TH),D=im.data,TW=VW.TW,TH=VW.TH;
  const put=(X,Y,k)=>{if(X<0||Y<0||X>=TW||Y>=TH||!k)return;const q=RC[k]||(RC[k]=rgb(k)),i=(Y*TW+X)*4;D[i]=q[0];D[i+1]=q[1];D[i+2]=q[2];D[i+3]=255};
  const pdist=(u,v)=>{let d=9;for(const p of M.paths)for(let k=0;k<p.length-1;k++)d=Math.min(d,segD(u,v,p[k],p[k+1]));return d};
  for(let s=0;s<2*N-1;s++)for(let v=Math.max(0,s-N+1);v<=Math.min(s,N-1);v++){const u=s-v,i=M.ix(u,v),t=M.T[i],h=t==TY.ramp?M.Lo[i]:M.H[i],X0=VW.OX+(u-v)*12,Y0=Math.round(VW.OY+(u+v)*6-h*10);
   // 崖の面（手前の2辺）
   const face=(nu,nv,side)=>{let nh=M.inside(nu,nv)?M.sideH(M.ix(nu,nv),side?-1:0,side?0:-1):-1.6;const myh=t==TY.ramp?M.sideH(i,side?1:0,side?0:1):M.H[i];if(M.inside(nu,nv)&&M.T[M.ix(nu,nv)]==TY.water)nh=.4;
    const d=Math.round((myh-nh)*10);if(d<=0)return;const top=Math.round(VW.OY+(u+v)*6-myh*10);
    for(let q=0;q<12;q++){const X=side?X0+q:X0-12+q,yb=side?top+12-Math.floor(q/2)-1:top+6+Math.floor(q/2);
     for(let y=1;y<=d;y++){const Y=yb+y,dep=y/(d+1),edge=!M.inside(nu,nv);let k;
      if(t==TY.water){k=C.a[0]}else{const st=((Y+(side?0:2))>>2)&1;k=side?C.k[(hash(X>>1,Y>>2,3)>.7?1:0)+(st&&y>2?0:1)]:C.k[(hash(X>>1,Y>>2,4)>.75?3:2)-(st&&y>2?1:0)];if(y<=1&&!edge)k=side?C.g[2]:C.g[3];if(y==d&&!edge)k=C.bl;if((Y+X)%5==0&&y>2)k=side?C.k[0]:C.k[1]}
      if(edge&&dep>.55&&bay(X,Y)<(dep-.55)*2.4)continue;put(X,Y,k)}}};
   face(u,v+1,0);face(u+1,v,1);
   // 天面
   for(let y=0;y<12;y++){const w=y<6?2+4*y:2+4*(11-y);for(let q=-w/2;q<w/2;q++){const X=X0+q,du=((q+.5)/12+(y+.5)/6)/2,dv=((y+.5)/6-(q+.5)/12)/2,uu=u+du,vv=v+dv;let Y=Y0+y,k;
     const n1=vnoise(uu*.7,vv*.7,1),n2=hash(X,Y,2);
     if(t==TY.water){const m=vnoise(uu*.9+3,vv*.35,4);k=M.rule=='mirror'?dith(C.a,.45+m*.5,X,Y):dith(n?C.a.slice(0,3):C.a,.25+m*.45,X,Y)}
     // 硝子：水は光る筋の入った鏡。雲：水は空が透ける穴で、小さな雲が流れる
     if(t==TY.water&&HA){const ph=Math.sin(uu*3.1+vv*1.7)+Math.sin(vv*4.3);k=ph>1.5?C.o:ph>1.2?C.a[3]:dith(C.a,.3+vnoise(uu*.9,vv*.9,4)*.5,X,Y)}
     else if(t==TY.water&&KU){const cl=vnoise(uu*.8+7,vv*1.6,6);k=cl>.72?(n?C.g[1]:C.o):cl>.66?C.g[n?2:3]:dith(C.a,.2+vv%1*.15+cl*.4,X,Y)}
     else if(t==TY.bridge&&HA){k=(uu%1)<.1||(uu%1)>.9?C.w[3]:((X+Y)%9==0?C.o:dith(C.f,.55+(vv%1)*.3,X,Y))}
     else if(t==TY.bridge&&KU){const r=(vv*5)%1;k=(uu%1)<.08||(uu%1)>.92?C.w[1]:r<.65?C.w[r<.15?1:3]:dith(C.a,.4,X,Y)}
     else if(t==TY.water&&KI){const ph=Math.sin(uu*2.2+vv*5)+Math.sin(uu*.7);if(ph>1.55)k=n?C.y[1]:'#7a9ab0';else if(ph>1.25&&ph<1.32)k=C.m[n?3:2]}
     else if(t==TY.bridge&&KI){k=(uu%1)<.1||(uu%1)>.9?(((X+Y)>>1)&1?C.t[3]:C.k[0]):((X>>1)+(Y>>1))%3==0?C.k[0]:C.k[3]}
     else if(t==TY.bridge){k=C.w[(vv*4%1)<.16?0:hash(Math.floor(vv*4),u)>.5?3:2];if((uu%1)<.08||(uu%1)>.92)k=C.w[1];if(n2>.94)k=C.w[1]}
     else if(t==TY.ramp){const lo=M.Lo[i],hh=M.hAt(uu,vv),st=Math.floor((hh-lo)*4.999);k=((hh-lo)*5%1)<.3?C.k[4]:C.k[2+(st&1)];const oy=Math.round((hh-lo)*10);for(let z=0;z<=oy;z++)put(X,Y-z+0,z==oy?k:C.k[z<2?1:0]);continue}
     else{const pd=pdist(uu,vv),pk=clamp(.75-pd*1.3+(n1-.5)*.7);
      if(HA){// 硝子：三角に割れた板ガラス。面ごとに明るさが違い、白い光の点。道はすりガラス
       const a=uu*2+vv*2,b=uu*2-vv*2,fi=Math.floor(a),fj=Math.floor(b),half=((a%1)+(b%1+1)%1)>1?1:0,road=pk>.45;
       const edge=(a%1)<.06||((b%1)+1)%1<.06;
       if(road)k=edge?C.e[2]:dith(C.e,.45+hash(fi,fj,half)*.3,X,Y);else{k=edge?C.g[n?3:4]:dith(C.g,.25+hash(fi,fj,half+i)*.45+(M.H[i]>1?.15:M.H[i]<1?-.25:0),X,Y);if(hash(X,Y,9)>(n?.992:.996))k=n?C.l[hash(X,2)*4|0]:C.o}}
      else if(KU){// 雲：ふわふわの白い地面。道は金色の砂
       const b1=vnoise(uu*.9,vv*.9,3),b2=vnoise(uu*2.2,vv*2.2,5),road=pk>.48;
       if(road)k=dith(C.e,.4+b2*.35,X,Y);else{k=dith(C.g,.25+b1*.35+b2*.25+(M.H[i]>1?.15:M.H[i]<1?-.25:0)-(vnoise(uu*2.2,vv*2.2+.08,5)-b2)*2,X,Y);if(n&&hash(X,Y,9)>.996)k=C.y[1]}}
      else if(KI){// 機械：鉄板の地面。継ぎ目と鋲、錆。道は錆色の板に黄色の線
       const ps=Math.floor(uu*2),pt=Math.floor(vv*2),es=(uu*2)%1,et=(vv*2)%1,road=pk>.45;
       if(es<.07||et<.07)k=road?C.e[0]:C.g[0];else if((es>.84&&et>.84)&&((X+Y)&1))k=C.g[4];
       else if(road){const c=Math.abs(((uu+vv)%1)-.5)<.05&&((X>>2)&1);k=c?C.t[3]:dith(C.e,.35+hash(ps,pt,3)*.25+(n2>.95?.3:0),X,Y)}
       else{k=dith(C.g,.3+hash(ps,pt,i)*.3+(M.H[i]>1?.18:M.H[i]<1?-.25:0)+(es-et)*.12,X,Y);if(hash(X>>1,Y,7)>.985)k=C.m[1];if(n&&hash(X,Y,9)>.995)k=C.m[3]}}
      else if(pk>bay(X,Y)*.9+.08)k=dith(C.e,.48+n1*.3+(n2>.93?-.3:n2<.05?.25:0),X,Y);
      else{const big=vnoise(uu*.16,vv*.16,5);k=dith(C.g,.22+n1*.26+big*.34+vnoise(uu*2.4,vv*2.4,8)*.16+(M.H[i]>1?.18:M.H[i]<1?-.2:0),X,Y);if(n2>.988)k=C.g[4];else if(n2<.03)k=C.g[0];if(big<.3&&hash(X>>1,Y,6)>.86)k=C.g[0];if(!n&&hash(X,Y,9)>.996)k=hash(X,3)>.5?C.y[1]:C.o;if(n&&hash(X,Y,9)>.997)k=C.m[3]}
      // 段差のふちは明るく、坂の口は土
      if(M.H[i]>1){const lo=(a,b)=>!M.inside(a,b)||M.H[M.ix(a,b)]<M.H[i]&&M.T[M.ix(a,b)]!=TY.ramp;if((du<.07&&lo(u-1,v))||(dv<.07&&lo(u,v-1)))k=C.g[4];else if((du>.93&&lo(u+1,v))||(dv>.93&&lo(u,v+1)))k=C.g[3]}}
     put(X,Y,k)}}}
  x.putImageData(im,0,0);VW.terr[n]=c;
  // 小地図
  const mp=new Px(2*N+2,N+2);for(let v=0;v<N;v++)for(let u=0;u<N;u++){const i=M.ix(u,v),t=M.T[i],c=M.B[i]?C.f[1]:t==TY.water?C.a[2]:t==TY.bridge?C.w[4]:t==TY.ramp?C.k[3]:M.H[i]>1?C.g[4]:C.g[2];const X=N+1+(u-v),Y=1+((u+v)>>1);mp.set(X,Y,c);mp.set(X-1,Y,c)}VW.mini[n]=mp.canvas()}
 NT=0;C=PAL[0];
 // 目のある月
 if(!VW.moon){const p=new Px(46,46);C=PAL[1];p.ell(23,23,21,21,(a,b,X,Y)=>{const r=Math.hypot(a,b),lid=Math.abs(b)<.42*Math.sqrt(Math.max(0,1-a*a*1.25));if(lid){const q=Math.hypot(a,b*1.2);return q<.14?C.bl:q<.34?dith(['#3a1a5a','#6a3aa0','#a070d0'],.6-b,X,Y):C.o}return dith(['#c9c0c0','#eee6d8','#fbf4e4'],.75-a*.3-b*.35+(vnoise(X*.25,Y*.25,3)-.5)*.5,X,Y)});p.outline('#0a0720');VW.moon=p.canvas();C=PAL[0]}
}
// 画面上の位置（ドット）。cam は左上の世界の位置、z は拡大
const W2S=(cam,x,y)=>[(x-cam.x)*cam.z,(y-cam.y)*cam.z];
function screenToTile(M,cam,sx,sy){const wx=sx/cam.z+cam.x,wy=sy/cam.z+cam.y;let h=1,u=0,v=0;for(let k=0;k<3;k++){const a=(wx-VW.OX)/12,b=(wy-VW.OY+h*10)/6;u=(a+b)/2;v=(b-a)/2;h=M.inside(Math.floor(u),Math.floor(v))?M.hAt(u,v):1}return[u,v]}
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function ring(g,x,y,r,c,from=0,to=TAU){g.fillStyle=c;const n=Math.ceil(r*7*(to-from)/TAU)+1;for(let i=0;i<=n;i++){const a=from+(to-from)*i/n;g.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r*.5),1,1)}}
function pline(g,a,b,c,dash=0,off=0){const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),1)|0;g.fillStyle=c;for(let i=0;i<=n;i++){if(dash&&((i+off)%(dash*2))>=dash)continue;g.fillRect(Math.round(lerp(a[0],b[0],i/n)),Math.round(lerp(a[1],b[1],i/n)),1,1)}}
const KART=k=>KIND[k].art;
function manImg(q,n,t){const art=KART(q.kind),P=q.w&&q.w!='wa'?q.w+'_':'';if(q.dead||(typeof G!='undefined'&&G.dozeK&&dozeA(G,q)>=.55))return{im:PSPR[P+'lie_'+art+'_'+q.team].im[n],ax:14,ay:11,fl:0};
 const back=(q.fu+q.fv)<-.25?1:0,fl=(q.fu-q.fv)<0?1:0;let a='idle',f=0;
 if(q.dash){a='atk';f=1}else if(q.sw>=0){a='atk';f=q.sw<.3?0:q.sw<.44?1:2}else if(q.guard){a='guard'}else if(q.mv){a='walk';f=Math.floor(q.an)&3}else if(q.work){a='work';f=Math.floor(t*5+q.id)%3}
 const k=P+art+'_'+q.team+'_'+back+'_'+a+'_'+f;return{im:(PSPR[k]||PSPR[P+art+'_'+q.team+'_'+back+'_idle_0']).im[n],ax:15,ay:30,fl}}
