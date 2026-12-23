// 昼→夢・夢→朝の切り替わり「まぶた」（切り替わり演出デモの1番目から）。演出の間は両国の時計を止める
// 昼→夢：民が眠ると上下からまぶたが閉じ、開くと地図の端から真ん中へタイルが1枚ずつめくれて夢の色になる
// 夢→朝：まぶたがもう一度閉じ、真ん中から昼に戻る
const TR={night:{sec:3,lid:[.1,.2,.3],start:(r,a,b)=>.3+(1-r)*.45+hash(a,b)*.05,d:.13},morn:{sec:1.5,lid:[.1,.1,.22],start:(r,a,b)=>.22+r*.5+hash(a,b)*.05,d:.12}};
const GAPC=(255<<24|16<<16|6<<8|10)>>>0;
// 今の世界の絵を画面と同じ大きさで描いて取っておく（HUD なし）
function snapWorld(G){const c=cv(G.LW,G.LH),x=c.getContext('2d');x.imageSmoothingEnabled=false;drawWorld(x,G);return new Uint32Array(x.getImageData(0,0,G.LW,G.LH).data.buffer.slice(0))}
function startTrans(G,k,from){G.tr={k,t:0,from,to:snapWorld(G),img:null,out:null};sfx(k=='night'?'lid':'dawn')}
function drawTrans(g,G,dt){const T0=G.tr,P=TR[T0.k],W=G.LW,H=G.LH,u=clamp(T0.t/P.sec),z=G.cam.z,cam=G.cam;
 if(!T0.img||T0.img.width!=W||T0.img.height!=H){T0.img=g.createImageData(W,H);T0.out=new Uint32Array(T0.img.data.buffer)}
 const D=T0.from,Nd=T0.to,O=T0.out;
 if(D.length!=W*H||Nd.length!=W*H){T0.t=P.sec}else if(u<P.lid[2]){O.set(D)}else{
  const add=(c,k)=>{const r=Math.min(255,(c&255)+255*k|0),gg=Math.min(255,(c>>8&255)+250*k|0),b=Math.min(255,(c>>16&255)+255*k|0);return(255<<24|b<<16|gg<<8|r)>>>0};
  for(let y=0;y<H;y++){const wy=y/z+cam.y+10;for(let x=0;x<W;x++){const wx=x/z+cam.x,ta=(wx-VW.OX)/12,tb=(wy-VW.OY)/6,a=Math.floor((ta+tb)/2),b=Math.floor((tb-ta)/2);
    const cx=(VW.OX+(a-b)*12-cam.x)*z,cy=(VW.OY+(a+b+1)*6-10-cam.y)*z,i=y*W+x;
    const r=Math.hypot((cx-W/2)/(W/2),(cy-H/2)/(H/2))/1.42,st=P.start(clamp(r),a,b),p=clamp((u-st)/P.d);
    if(p<=0){O[i]=D[i];continue}if(p>=1){O[i]=Nd[i];continue}
    const sc=Math.abs(Math.cos(Math.PI*p)),sy=cy+(y-cy)/Math.max(sc,.02);
    if(Math.abs(x-cx)/(12*z)+Math.abs(sy-cy)/(6*z)<=1&&sy>=0&&sy<H){const c=(p<.5?D:Nd)[(sy|0)*W+x];O[i]=sc<.4?add(c,(.4-sc)*1.4):c}else O[i]=GAPC}}}
 g.setTransform(1,0,0,1,0,0);g.putImageData(T0.img,0,0)}
// まぶた（HUD の上に描く）と、時計が止まっている知らせ。ここで時間を進める
function lidsOver(g,G,dt){const T0=G.tr,P=TR[T0.k],W=G.LW,H=G.LH,u=clamp(T0.t/P.sec);
 // まぶた
 const L=P.lid,k=u<L[0]?ease(u/L[0]):u<L[1]?1:u<L[2]?1-ease((u-L[1])/(L[2]-L[1])):0;
 if(T0.k=='night'&&u>.2&&u<.36){g.globalAlpha=.35*(1-clamp((u-.3)/.06));R(g,0,0,W,H,'#140a28');g.globalAlpha=1}
 if(k>0)for(let x=0;x<W;x++){const dx=(x-W/2)/(W/2),e=Math.round(k*(H/2+34*H/225)*(1-.22*dx*dx));R(g,x,0,1,e,'#0a0610');R(g,x,H-e,1,e,'#0a0610');R(g,x,e,1,1,'#3a2450');R(g,x,H-e-1,1,1,'#3a2450');if(k<.97&&x%7==3){R(g,x-1,e,1,2,'#0a0610');R(g,x-1,H-e-2,1,2,'#0a0610')}}
 // 時計は止まっている
 const lab=T0.k=='night'?'昼 → 夢':'夢 → 朝';R(g,0,0,W,16,'#0a0610');txt(g,lab+'　両国の時計は止まっています',6,1,'#ece3cc',10);
 T0.t+=dt;if(T0.t>=P.sec)G.tr=null}
