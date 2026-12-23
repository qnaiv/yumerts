// ドット絵の部品。すべてここで1ドットずつ描く。昼と夢は同じ形で色だけ入れ替える
// 元はドット絵デモ動画（夜見の国 ドット絵デモ動画）の art.js。小道具の関数は util.js に移した
const PAL=[{
 bl:'#17131c',g:['#22301f','#35472a','#4e6134','#6d7d3f','#93994f'],e:['#3b2b22','#5a412d','#7d5d3b','#a17f50','#c4a56c'],k:['#2e2d35','#4b4a52','#6d6b6d','#918c85','#b8b09f'],
 w:['#2c1e1b','#4a3226','#6c4a32','#8f6842','#b38a58'],t:['#4a3a26','#6e5832','#927642','#b39659','#d0b878'],i:['#1b2342','#2b3a68','#40598f','#6685b3'],r:['#3f1519','#6d2323','#9c3a2b','#c8623c'],
 u:['#20242e','#343b48','#4f5966','#737d86'],a:['#1d3346','#2a4a5e','#3d6a78','#6b9a9a'],p:['#8a7f6c','#b3a78c','#d6cbac'],s:['#7a4c36','#b98058','#deb086'],
 f:['#16261f','#233a2a','#355236','#4f6d41'],l:['#2a3820','#43542a','#64763a','#8e9a4e'],m:['#4d1c1c','#7f2f22','#b0502b','#d68440'],y:['#b5651d','#e9a83a','#ffe08a'],o:'#ece3cc',v:['#5c1a1f','#9a2f2b','#cf5a3c']},
{bl:'#0a0714',g:['#120f33','#1d1b52','#2c2f78','#3f4b9c','#6377bd'],e:['#2a1436','#43204b','#6a3560','#96567a','#c98fa0'],k:['#1c1633','#322a52','#544a78','#8379a0','#bcb2c9'],
 w:['#1b0f22','#351c38','#553049','#7d4a5c','#ab7476'],t:['#3d3350','#6a5f78','#9a90a0','#c9c0c0','#eee6d8'],i:['#0f2a4a','#17508a','#2a86c4','#7ad0f0'],r:['#4a0a1c','#8a1230','#cc2b3e','#ff7058'],
 u:['#150f2c','#2a2250','#4a4080','#7c74b4'],a:['#0d2b45','#3e7f9c','#8fd0d6','#e4fbf4'],p:['#6c6288','#a79ab8','#d9cede'],s:['#7d5a7c','#c79cab','#f3d6cf'],
 f:['#2b0718','#56102a','#8a1f3c','#c0405a'],l:['#3a0b2c','#6c1746','#a52d62','#dc6a8c'],m:['#0c3a3c','#15666a','#2ba39a','#8be8cc'],y:['#c2412a','#ff9a4a','#fff0a8'],o:'#fbf4e4',v:['#7a0f2a','#d02a48','#ff7a6a']}];
// 世界ごとの色（和は上の PAL）。W は今描いている世界
const PALW={wa:PAL};let W='wa';
let NT=0,C=PAL[0];
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],RC={};
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
class Px{constructor(w,h){this.w=w;this.h=h;this.d=new Array(w*h).fill(null)}
 set(x,y,c){x|=0;y|=0;if(c&&x>=0&&y>=0&&x<this.w&&y<this.h)this.d[y*this.w+x]=c}
 get(x,y){return x>=0&&y>=0&&x<this.w&&y<this.h?this.d[y*this.w+x]:null}
 del(x,y){if(x>=0&&y>=0&&x<this.w&&y<this.h)this.d[y*this.w+x]=null}
 rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,typeof c=='function'?c(i,j):c)}
 line(x0,y0,x1,y1,c){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)this.set(Math.round(lerp(x0,x1,i/n)),Math.round(lerp(y0,y1,i/n)),c)}
 // 平行四辺形の面。fn(s,t,x,y) が色（なければ透明）
 face(o,a,b,fn){const D=a[0]*b[1]-a[1]*b[0],xs=[o[0],o[0]+a[0],o[0]+b[0],o[0]+a[0]+b[0]],ys=[o[1],o[1]+a[1],o[1]+b[1],o[1]+a[1]+b[1]];
  for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++)for(let x=Math.floor(Math.min(...xs));x<=Math.max(...xs);x++){const px=x+.5-o[0],py=y+.5-o[1],s=(px*b[1]-py*b[0])/D,t=(a[0]*py-a[1]*px)/D;if(s>=-.001&&s<=1.001&&t>=-.001&&t<=1.001)this.set(x,y,typeof fn=='function'?fn(s,t,x,y):fn)}}
 ell(cx,cy,rx,ry,fn){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const a=(x+.5-cx)/rx,b=(y+.5-cy)/ry;if(a*a+b*b<=1)this.set(x,y,typeof fn=='function'?fn(a,b,x,y):fn)}}
 outline(c=C.bl){const add=[];for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++)if(!this.get(x,y)&&(this.get(x-1,y)||this.get(x+1,y)||this.get(x,y-1)||this.get(x,y+1)))add.push([x,y]);add.forEach(p=>this.set(...p,c));return this}
 canvas(){const c=cv(this.w,this.h),x=c.getContext('2d'),im=x.createImageData(this.w,this.h);this.d.forEach((k,i)=>{if(!k)return;const q=RC[k]||(RC[k]=rgb(k));im.data[i*4]=q[0];im.data[i*4+1]=q[1];im.data[i*4+2]=q[2];im.data[i*4+3]=k.length>7?parseInt(k.slice(7),16):255});x.putImageData(im,0,0);return c}}
// 絵を昼と夢の両方で作る。a は足元の位置
const make=(w,h,ax,ay,fn)=>{const r=[0,1].map(n=>{NT=n;C=PALW[W][n];const p=new Px(w,h);fn(p);return p.canvas()});NT=0;C=PALW[W][0];return{im:r,ax,ay,w:W}};
const dith=(ramp,v,x,y)=>{const k=clamp(v,0,.999)*(ramp.length-1),i=Math.floor(k);return ramp[k-i>bay(x,y)?i+1:i]};
/* ── 建物 ── 箱と屋根を等角の面で組む。u は右下、v は左下、z は上 */
function iso(p,ox,oy){const P=(u,v,z=0)=>[ox+(u-v)*12,oy+(u+v)*6-z];const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 return{P,quad(a,b,c,fn){p.face(a,sub(b,a),sub(c,a),fn)},
  // 左の壁（v側の面）と右の壁（u側の面）
  walls(u0,v0,u1,v1,z0,z1,L,R){const a=P(u0,v1,z1),b=P(u1,v1,z1),c=P(u0,v1,z0);p.face(a,sub(b,a),sub(c,a),L);const d=P(u1,v1,z1),e=P(u1,v0,z1),f=P(u1,v1,z0);p.face(d,sub(e,d),sub(f,d),R)},
  // 棟が u 方向に走る切妻屋根。正面に見えるのは v1 側の流れと u1 側の妻
  gable(u0,v0,u1,v1,z,h,front,back,gab){const vm=(v0+v1)/2;const A=P(u0,vm,z+h),B=P(u1,vm,z+h),Q=P(u0,v1,z),A2=P(u0,v0,z);p.face(A2,sub(P(u1,v0,z),A2),sub(A,A2),back);
   const g0=P(u1,v0,z),g1=P(u1,v1,z),up=[0,-h];p.face(g1,sub(g0,g1),up,(s,t,x,y)=>t<=1-Math.abs(s-.5)*2?gab(s,t,x,y):null);p.face(A,sub(B,A),sub(Q,A),front)}}}
const eye=(p,x,y,w=5)=>{const h=w>5?4:3;p.rect(x,y,w,h,C.o);p.set(x,y,C.p[0]);p.set(x+w-1,y,C.p[0]);p.set(x,y+h-1,C.p[0]);p.set(x+w-1,y+h-1,C.p[0]);p.rect(x+(w>>1)-(w>5?1:0),y,w>5?3:2,h,C.v[1]);p.set(x+(w>>1),y+(h>>1),C.bl)};
const board=(ramp,lo,hi,n)=>(s,t,x,y)=>{const k=Math.floor(s*n);return s*n-k<.12?ramp[lo]:hash(k,y>>1,3)>.86?ramp[lo]:ramp[hash(k,7)>.5?hi:hi-1<0?0:hi-1]};
const thatch=(b,rows=6)=>(s,t,x,y)=>{const e=t>.93?-.35:0,r=(t*rows)%1;return dith(C.t,b+e-(r>.8?.22:0)+hash(x,y>>1,5)*.24-.1+(t<.12?.18:0),x,y)};
const tiles=(ramp,b)=>(s,t,x,y)=>{const a=(x+(y>>1)*0)%4;return t<.09?ramp[3]:t>.93?ramp[0]:a==0?ramp[Math.max(0,b-1)]:a==1&&(y%3==0)?ramp[Math.min(3,b+1)]:ramp[b]};
const plaster=(b,n)=>(s,t,x,y)=>{const k=(s*n)%1;return t<.1||t>.9||k<.13?C.w[1]:t>.55&&t<.62?C.w[1]:dith(C.p,b+hash(x,y)*.18,x,y)};
const stone=(b)=>(s,t,x,y)=>{const r=Math.floor(y/4),q=(x+(r&1)*4)>>3;const ex=(x+(r&1)*4)%8,ey=((y%4)+4)%4;return ex==0||ey==3?C.k[0]:ey==0?C.k[Math.min(4,b+1)]:C.k[hash(q,r)>.6?b:Math.max(0,b-1)]};
const TEAM=t=>t?C.r:C.i;
const SPR={};
function banner(p,x,y,t,h=14){p.line(x,y,x,y-h,C.w[1]);const k=TEAM(t);p.rect(x+1,y-h,4,h-5,(i,j)=>j==2||j==3?C.o:i==0?k[1]:k[2])}
function door(p,I,u,v,side,w=.32,h=10,t){const a=side?I.P(u,v+w/2,h):I.P(u-w/2,v,h),b=side?I.P(u,v-w/2,h):I.P(u+w/2,v,h),c=side?I.P(u,v+w/2,0):I.P(u-w/2,v,0);
 I.quad(a,b,c,(s,q,x,y)=>q<.38&&t!==undefined?(q<.1?C.w[2]:TEAM(t)[(x&1)?2:1]):NT&&q>.8?C.o:C.bl)}
function win(p,I,u,v,side,z){const [x,y]=I.P(u,v,z);if(NT)eye(p,Math.round(x)-2,Math.round(y)-1);else{p.rect(Math.round(x)-2,Math.round(y)-1,5,4,(i,j)=>i%2?C.bl:C.w[2])}}
const teamPair=(n,w,h,ax,ay,fn)=>SPR[n]=[0,1].map(t=>make(w,h,ax,ay,p=>fn(p,t)));
function buildSprites(){
 // 家（2×2）茅葺き
 teamPair('house',64,62,32,56,(p,t)=>{const I=iso(p,32,32);I.walls(.2,.2,1.8,1.8,0,13,plaster(.42,3),plaster(.1,3));door(p,I,1.0,1.8,0,.4,11,t);win(p,I,1.8,1.35,1,8);win(p,I,1.8,.7,1,8);
  I.gable(-.02,-.05,2.0,2.05,11,21,thatch(.62,6),thatch(.8,6),(s,q,x,y)=>q<.12?C.t[1]:q>1-Math.abs(s-.5)*2-.16?C.t[2]:C.w[(x>>1)&1?1:0]);
  const a=I.P(0,1,33),b=I.P(2,1,33);p.line(a[0],a[1],b[0],b[1],C.w[1]);p.line(a[0],a[1]+1,b[0],b[1]+1,C.w[3]);for(let i=0;i<4;i++){const q=I.P(.25+i*.5,1,34);p.rect(q[0]-1,q[1]-1,2,5,(x,y)=>x?C.w[2]:C.w[0])}
  p.outline()});
 // 炉のある館（3×3）
 teamPair('hearth',104,104,52,96,(p,t)=>{const I=iso(p,52,60);I.walls(-.1,-.1,3.1,3.1,0,7,stone(2),stone(1));{const a=I.P(-.1,-.1,7);p.face(a,[3.2*12,3.2*6],[-3.2*12,3.2*6],(s,q,x,y)=>C.e[hash(x>>2,y>>1)>.5?3:2])}
  I.walls(.35,.35,2.65,2.65,7,25,plaster(.55,5),plaster(.18,5));door(p,I,1.5,2.65,0,.7,20,t);for(const v of[2.2,1.5,.8])win(p,I,2.65,v,1,18);win(p,I,.75,2.65,0,18);win(p,I,2.25,2.65,0,18);
  // 下の屋根
  const R=TEAM(t);{const z=21,h=9,o=.05;const a=I.P(.55,2.2,z+h),q=I.P(o,3,z);I.quad(I.P(o+.3,2.35,z+h),I.P(2.75,2.35,z+h),I.P(o,3.05,z),tiles(C.u,2));I.quad(I.P(2.35,2.65,z+h),I.P(2.35,.3,z+h),I.P(3.05,2.95,z),tiles(C.u,1))}
  I.walls(.7,.7,2.3,2.3,28,35,(s,q)=>s*6%1<.2?C.w[0]:C.w[2],(s,q)=>s*6%1<.2?C.w[0]:C.w[1]);
  I.gable(.35,.3,2.65,2.7,33,24,tiles(C.u,2),tiles(C.u,3),(s,q,x,y)=>q>1-Math.abs(s-.5)*2-.13?C.w[3]:NT&&Math.hypot((s-.5)*2.2,q-.34)<.3?(Math.hypot((s-.5)*2.2,q-.34)<.13?C.v[1]:C.o):q<.15?R[2]:C.w[(x>>1)&1]);
  const a=I.P(.35,1.5,58),b=I.P(2.65,1.5,58);for(let k=0;k<3;k++)p.line(a[0],a[1]+k,b[0],b[1]+k,k?R[k==1?2:1]:C.y[1]);for(const u of[.45,2.6]){const q=I.P(u,1.5,58);p.line(q[0]-4,q[1]-9,q[0]+3,q[1]+3,C.w[3]);p.line(q[0]+4,q[1]-9,q[0]-3,q[1]+3,C.w[2])}
  // 階段
  for(let i=0;i<4;i++){const q=I.P(1.5,3.1+i*.12,7-i*2);p.face([q[0]-5,q[1]-2.5],[10,5],[-1.5,.8+1],C.k[4-(i&1)])}
  p.outline();banner(p,18,78,t,20);banner(p,84,80,t,20)});
 // 蔵（高床・板壁）
 teamPair('store',58,58,29,51,(p,t)=>{const I=iso(p,29,29);for(const[u,v]of[[.3,1.7],[1,1.75],[1.7,1.7],[1.72,1],[1.7,.3]]){const q=I.P(u,v,7);p.rect(q[0]-1,q[1],2,8,(i)=>i?C.w[1]:C.w[3])}
  I.walls(.2,.2,1.8,1.8,6,20,(s,q,x,y)=>y%3==0?C.w[0]:C.w[3-(hash(y,x>>3)>.6)],(s,q,x,y)=>y%3==0?C.w[0]:C.w[2]);door(p,I,1,1.8,0,.35,18);
  I.gable(0,0,2,2.02,19,17,tiles(C.w,2),tiles(C.w,3),(s,q,x)=>C.w[(x>>1)&1]);const q=I.P(2,1,36);p.rect(q[0]-3,q[1]+7,5,5,TEAM(t)[2]);p.outline()});
 // 武具蔵（3×2）
 teamPair('armory',82,76,34,64,(p,t)=>{const I=iso(p,34,34);I.walls(.15,.15,2.85,1.85,0,17,(s,q,x,y)=>q>.6?(((x+y)%6==0||(x-y+99)%6==0)?C.p[2]:C.u[1]):plaster(.7,4)(s,q,x,y),(s,q,x,y)=>q>.6?(((x+y)%6==0||(x-y+99)%6==0)?C.p[1]:C.u[0]):plaster(.2,3)(s,q,x,y));door(p,I,1.4,1.85,0,.6,15,t);win(p,I,2.85,1,1,12);
  I.gable(-.05,-.1,3.05,2.1,16,20,tiles(C.u,2),tiles(C.u,3),(s,q,x,y)=>q<.2?C.w[2]:C.p[1]);const a=I.P(0,1,36),b=I.P(3.05,1,36);p.line(a[0],a[1],b[0],b[1],C.k[4]);p.line(a[0],a[1]+1,b[0],b[1]+1,C.k[1]);
  const r=I.P(.5,2.15,0);for(let i=0;i<4;i++){p.line(r[0]+i*3,r[1]+i*1.5,r[0]+i*3+1,r[1]+i*1.5-13,C.w[3]);p.set(r[0]+i*3+1,r[1]+i*1.5-14,C.o)}p.outline()});
 // 櫓
 teamPair('tower',44,78,22,70,(p,t)=>{const I=iso(p,22,58);const leg=(u,v)=>{const a=I.P(u,v,0),b=I.P(lerp(u,.5,.2),lerp(v,.5,.2),36);p.line(a[0],a[1],b[0],b[1],C.w[3]);p.line(a[0]+1,a[1],b[0]+1,b[1],C.w[1])};
  leg(-.1,-.1);leg(1.1,-.1);leg(-.1,1.1);leg(1.1,1.1);for(const z of[10,22]){const a=I.P(-.05,1.05,z),b=I.P(1.05,1.05,z),c=I.P(1.05,-.05,z);p.line(a[0],a[1],b[0],b[1],C.w[2]);p.line(b[0],b[1],c[0],c[1],C.w[1])}{const a=I.P(-.05,1.05,10),b=I.P(1.05,1.05,22);p.line(a[0],a[1],b[0],b[1],C.w[2])}
  I.walls(-.2,-.2,1.2,1.2,34,43,(s,q,x,y)=>x%3==0?C.w[1]:q<.3?TEAM(t)[2]:C.w[3],(s,q,x,y)=>x%3==0?C.w[0]:q<.3?TEAM(t)[1]:C.w[2]);for(const[u,v]of[[-.1,1.1],[1.1,1.1],[1.1,-.1]]){const q=I.P(u,v,51);p.rect(q[0],q[1],1,9,C.w[1])}
  I.gable(-.35,-.35,1.35,1.35,49,11,thatch(.55,4),thatch(.8,4),(s,q)=>C.w[0]);p.outline()});
 // 社（2×2）と鳥居
 teamPair('shrine',64,66,32,58,(p,t)=>{const I=iso(p,32,34);I.walls(0,0,2,2,0,5,stone(3),stone(2));I.walls(.4,.4,1.6,1.6,5,17,(s,q,x)=>s*4%1<.2?C.v[1]:C.p[2],(s,q,x)=>s*4%1<.2?C.v[0]:C.p[1]);door(p,I,1,1.6,0,.4,16);win(p,I,1.6,1,1,13);
  I.gable(.02,.05,2.0,2.0,16,20,tiles(C.m,1),tiles(C.m,2),(s,q)=>q>1-Math.abs(s-.5)*2-.2?C.v[1]:C.w[0]);const a=I.P(.02,1.02,36),b=I.P(2,1.02,36);p.line(a[0],a[1],b[0],b[1],C.y[1]);p.outline()});
 SPR.torii=make(40,40,20,35,p=>{p.rect(9,12,3,24,(x)=>C.v[x?1:2]);p.rect(28,12,3,24,(x)=>C.v[x?0:1]);p.rect(5,8,30,3,(x,y)=>y?C.v[1]:C.bl);p.rect(3,6,34,2,C.v[2]);p.rect(8,15,24,2,C.v[1]);p.rect(18,10,4,6,C.p[2]);if(NT)eye(p,16,18,7);p.outline()});
 // 柵・石垣・門
 const pal=(p,I,du,t)=>{for(let i=0;i<5;i++){const q=I.P(du?i/5+.1:.5,du?.5:i/5+.1,0),h=15+(hash(i,3)*3|0);p.rect(q[0]-1,q[1]-h,3,h+1,(x,y)=>y<2&&x!=1?null:C.w[x==0?3:x==1?2:0])}const a=I.P(du?0:.5,du?.5:0,9),b=I.P(du?1:.5,du?.5:1,9);p.line(a[0],a[1],b[0],b[1],C.t[2]);p.line(a[0],a[1]+1,b[0],b[1]+1,C.w[0])};
 SPR.palV=make(32,36,16,28,p=>{pal(p,iso(p,16,22),0);p.outline()});SPR.palU=make(32,36,16,28,p=>{pal(p,iso(p,16,22),1);p.outline()});
 SPR.wall=make(32,44,16,36,p=>{const I=iso(p,16,28);I.walls(0,0,1,1,0,20,stone(3),stone(1));const a=I.P(0,0,20);p.face(a,[12,6],[-12,6],(s,q,x,y)=>C.k[hash(x>>1,y)>.7?3:4]);for(const[u,v]of[[.2,.95],[.7,.95],[.95,.7],[.95,.2]]){const q=I.P(u,v,20);p.rect(q[0]-2,q[1]-4,4,5,(x,y)=>C.k[y==0?4:x<2?3:1])}p.outline()});
 // 門：v 方向に3マス
 teamPair('gate',64,72,32,60,(p,t)=>{const I=iso(p,38,36);for(const v of[0,3]){const q=I.P(.5,v,0);p.rect(q[0]-3,q[1]-30,6,31,(x,y)=>C.w[x<2?4:x<4?3:1])}
  const a=I.P(.5,3,22),b=I.P(.5,0,22),c=I.P(.5,3,0);I.quad(a,b,c,(s,q,x,y)=>Math.abs(s-.5)<.02?C.bl:q%.33<.06?C.k[1]:(hash(x>>1,y>>1)>.9?C.k[3]:C.w[(x>>1)&1?2:1]));if(NT){const e=I.P(.5,1.5,18);eye(p,Math.round(e[0])-13,Math.round(e[1])+4,7);eye(p,Math.round(e[0])+6,Math.round(e[1])-5,7)}
  I.gable(-.1,-.4,1.1,3.4,27,0.1,()=>null,()=>null,()=>null);I.quad(I.P(.5,3.4,38),I.P(.5,-.4,38),I.P(1.3,3.4,27),tiles(C.u,1));const r0=I.P(.5,3.4,39),r1=I.P(.5,-.4,39);p.line(...r0,...r1,C.k[4]);p.line(r0[0],r0[1]+1,r1[0],r1[1]+1,C.u[0]);const m=I.P(1.2,1.5,27);p.rect(m[0]-3,m[1]-1,7,7,(x,y)=>Math.hypot(x-3,y-3)<1.6?C.o:TEAM(t)[2]);p.outline()});
 // 壊れた跡・建てかけ
 SPR.ruin=make(64,44,32,38,p=>{for(let i=0;i<150;i++){const a=hash(i)*6.28,r=Math.sqrt(hash(i,1)),x=32+Math.cos(a)*r*24,y=26+Math.sin(a)*r*11;p.rect(x,y-hash(i,2)*5,2+hash(i,3)*3,2,hash(i,4)>.7?C.k[2]:hash(i,5)>.5?C.w[1]:C.w[0])}for(let i=0;i<9;i++){const x=14+i*4+hash(i,6)*4,y=20+hash(i,7)*12;p.line(x,y,x+hash(i,8)*12-6,y-6-hash(i,9)*9,C.w[i%3])}p.outline()});
 SPR.site=make(64,56,32,50,p=>{const I=iso(p,32,26);const a=I.P(0,0);p.face(a,[24,12],[-24,12],(s,q,x,y)=>C.e[hash(x,y)>.6?3:2]);for(const[u,v]of[[.2,.2],[1.8,.2],[.2,1.8],[1.8,1.8],[1,1.8],[1.8,1]]){const q=I.P(u,v,0);p.rect(q[0]-1,q[1]-20,2,21,x=>C.w[x?1:4])}for(const z of[9,19]){const a=I.P(.2,1.8,z),b=I.P(1.8,1.8,z),c=I.P(1.8,.2,z);p.line(...a,...b,C.w[3]);p.line(...b,...c,C.w[2])}p.outline()});
 // 木
 const blob=(p,cx,cy,r,ry,ramp,sd)=>p.ell(cx,cy,r,ry,(a,b,x,y)=>{if(a*a+b*b>.72&&hash(x,y,sd)>.5)return null;return dith(ramp,.52-a*.3-b*.42+(hash(x>>1,y>>1,sd)-.5)*.42,x,y)});
 const hand=(p,x,y,s,ramp)=>{// 夢では枝が指になる
  p.rect(x-1,y-14*s,3,14*s,i=>ramp[i?1:2]);for(const[dx,l,k]of[[-6,9,-3],[-3,14,-1],[0,16,0],[4,13,2],[8,7,4]]){p.line(x+dx*.5,y-12*s,x+dx*s,y-12*s-l*s*.6,ramp[2]);p.line(x+dx*.5+1,y-12*s,x+dx*s+1,y-12*s-l*s*.6,ramp[1]);p.line(x+dx*s,y-12*s-l*s*.6,x+dx*s+k*s*.4,y-12*s-l*s,ramp[3]);p.set(x+dx*s+k*s*.4,y-12*s-l*s-1,C.v[2])}};
 SPR.pine=[0,1,2].map(k=>make(32,46,16,42,p=>{p.rect(15,32,3,11,i=>C.w[i?1:3]);if(NT&&k==1){hand(p,16,43,1.35,C.s);p.outline();return}for(let i=0;i<4;i++){const y=30-i*7-k,r=12-i*2.4;for(let j=0;j<9;j++){const w=r*(j+2)/10;for(let x=-w;x<=w;x++){if(j>6&&hash(x+20,i,k)>.55)continue;p.set(16+x,y-6+j,dith(C.f,.62-x/r*.4-(j/9)*.35+(hash(x+9,y+j,k)-.5)*.3,x+40,y+j))}}}p.outline()}));
 SPR.leaf=[0,1,2].map(k=>make(36,42,18,38,p=>{p.rect(17,24,3,15,i=>C.w[i?1:3]);p.line(18,28,12,22,C.w[2]);if(NT&&k==2){hand(p,18,39,1.3,C.s);p.outline();return}const R=k==1?C.m:C.l;blob(p,12,19,8,7,R,k);blob(p,24,20,8,7,R,k+5);blob(p,18,12,10,9,R,k+9);blob(p,18,21,9,6,R,k+3);p.outline()}));
 SPR.bamboo=make(28,50,14,46,p=>{for(let i=0;i<6;i++){const x=5+i*3.4,h=30+hash(i)*12;for(let y=0;y<h;y++)p.rect(x+Math.sin(y*.05)*1.5,46-y,2,1,j=>y%7==0?C.g[1]:C.l[j?1:3]);for(let j=0;j<9;j++){const y=46-h+j*2.4;p.line(x+1,y,x+1+(hash(i,j)*9-4.5),y+2,C.l[1+(j&1)])}}p.outline()});
 SPR.stump=make(12,10,6,7,p=>{p.ell(6,6,4,3,C.w[1]);p.ell(6,4,4,2,C.w[4]);p.set(6,4,C.w[2]);p.outline()});
 SPR.rock=[0,1].map(k=>make(24,20,12,15,p=>{p.ell(11,11,9,6,(a,b,x,y)=>dith(C.k,.6-a*.35-b*.45+(hash(x>>1,y>>1,k)-.5)*.3,x,y));p.ell(16,8,5,5,(a,b,x,y)=>dith(C.k,.65-a*.3-b*.4,x,y));if(k){p.set(8,9,C.y[1]);p.set(14,7,C.y[2])}p.outline()}));
 SPR.logs=make(24,18,12,13,p=>{for(const[x,y]of[[3,9],[8,11],[13,13],[6,6],[11,8]]){p.face([x,y-3],[8,-4],[0,4],C.w[3]);p.ell(x,y-1,2.4,2.4,C.w[4]);p.set(x-.5,y-1,C.w[1])}p.outline()});
 SPR.barrel=make(12,14,6,11,p=>{p.rect(2,3,8,8,(x,y)=>y==2||y==6?C.k[1]:C.w[x<3?4:x<6?3:1]);p.ell(6,3,4,2,C.w[1]);p.outline()});
 SPR.hay=make(18,16,9,13,p=>{for(let y=0;y<11;y++)for(let x=-2-y*.55;x<=2+y*.55;x++)p.set(9+x,2+y,dith(C.t,.7-x*.08+hash(x+9,y)*.3-.15,x+9,y));p.outline()});
 SPR.lantern=make(12,22,6,19,p=>{p.rect(3,16,6,3,C.k[2]);p.rect(5,9,2,8,C.k[3]);p.rect(3,5,6,5,(x,y)=>x>0&&x<5&&y>0&&y<4?C.y[2]:C.k[3]);p.rect(2,3,8,2,C.k[1]);p.rect(4,2,4,1,C.k[3]);p.outline()});
 SPR.fence=make(28,20,14,14,p=>{for(let i=0;i<4;i++)p.rect(2+i*7,3+i*3.5,2,8,x=>C.w[x?1:4]);p.line(1,5,25,17,C.w[3]);p.line(1,8,25,20,C.w[2]);p.outline()});
 SPR.boat=make(40,24,20,16,p=>{p.ell(19,12,17,6,(a,b)=>b>.1?C.w[1]:Math.hypot(a,b*1.6)<.75?C.w[0]:C.w[3]);p.rect(10,10,15,2,C.w[3]);p.outline()});
 SPR.brazier=make(14,20,7,17,p=>{p.line(3,17,7,9,C.k[1]);p.line(11,17,7,9,C.k[1]);p.rect(3,6,9,4,(x,y)=>C.k[y?1:3]);p.outline()});
 SPR.well=make(20,22,10,18,p=>{p.ell(10,14,7,4,C.k[2]);p.ell(10,12,7,4,C.k[4]);p.ell(10,12,5,2.5,NT?C.v[1]:C.a[0]);p.rect(3,2,1,11,C.w[2]);p.rect(16,2,1,11,C.w[2]);p.rect(1,1,18,3,(x,y)=>C.t[3-y]);p.outline()});
 SPR.grave=make(10,14,5,11,p=>{p.rect(3,2,5,9,(x,y)=>C.k[x<2?4:2]);p.set(5,5,C.k[0]);p.set(5,7,C.k[0]);p.outline()});
}
/* ── 民 ── 0素手 1槍 2盾 3弓 4掛矢 5巫。back=後ろ向き。右向きを描き、左は裏返す */
const JOB=['民','槍','盾','弓','掛矢','巫','門喰い','百足'];const PSPR={};
function drawMan(p,job,team,back,act,f,wd='wa'){
 const T=TEAM(team),X=15,Y=30;let by=0,lx=0,rx=0,ly=0,ry=0;const robe=job==5?[C.p[1],C.o,C.p[2]]:job==0?[C.e[1],C.e[3],C.e[2]]:[T[0],T[2],T[1]];
 if(act=='walk'){const w=[[2,-2,0,-1],[0,0,0,-1],[-2,2,-1,0],[0,0,-1,0]][f&3];lx=w[0];rx=w[1];ly=w[2];ry=w[3];by=f&1?-1:0}
 if(act=='atk')by=f==1?0:f==0?-1:0;if(act=='work')by=f==1?1:0;
 const lean=(act=='atk'&&f==1)||(act=='work'&&f==1)?1:0,ty=Y+by;
 // 脚
 const legC=job==5?C.v[1]:C.w[1],legD=job==5?C.v[0]:C.w[0];
 p.rect(X-2+lx,Y-4+ly,2,4,(i,j)=>j==3?C.bl:legC);p.rect(X+1+rx,Y-4+ry,2,4,(i,j)=>j==3?C.bl:legD);
 // 胴
 const bx=X-3+lean;p.rect(bx,ty-11,6,8,(i,j)=>j==4?(job==5?C.v[1]:C.o):i<2?robe[1]:i<4?robe[2]:robe[0]);p.rect(bx-1,ty-10,1,4,robe[1]);if(!back&&job!=5){p.set(bx+3,ty-11,C.s[2]);p.set(bx+3,ty-10,C.s[1])}
 if(job==5)p.rect(bx-1,ty-6,8,3,(i,j)=>C.v[i<4?2:1]);
 // 頭
 const hx=bx+1,hy=ty-16;p.rect(hx,hy,5,5,(i,j)=>back?C.bl:j<2||i==0?(C.w[0]):i>3?C.s[1]:C.s[2]);if(back)p.rect(hx,hy+1,5,3,C.w[0]);if(!back){p.set(hx+2,hy+3,C.bl);p.set(hx+4,hy+3,C.bl)}
 if(job==1||job==3||job==0){p.rect(hx,hy+1,5,1,T[3]);p.set(hx-1,hy+2,T[2])}
 if(job==2||job==4){p.rect(hx-1,hy-1,7,2,(i,j)=>j?C.k[1]:C.k[3]);p.rect(hx+1,hy-2,3,1,T[3])}
 if(job==5){p.rect(hx-1,hy,1,6,C.w[0]);p.rect(hx+1,hy-1,3,1,C.y[1])}
 // 機械の世界：金属の頭。前は光る覗き窓、後ろは鋲。巫は頭に受け棒
 if(wd=='kikai'){p.rect(hx-1,hy-1,7,7,(i,j)=>j==0||i==0?C.k[4]:i>4?C.k[1]:j>4?C.k[1]:C.k[3]);if(!back){p.rect(hx,hy+2,5,1,C.y[NT?2:1]);p.set(hx+4,hy+2,C.o)}else{p.set(hx+1,hy+2,C.k[0]);p.set(hx+4,hy+2,C.k[0])}
  p.rect(hx-1,hy+5,7,1,T[2]);if(job==5){p.line(hx+2,hy-2,hx+2,hy-5,C.k[4]);p.set(hx+2,hy-6,C.y[2])}else if(job==2){p.rect(hx-2,hy-1,9,1,C.k[2])}else if(job==3){p.set(hx+5,hy,C.y[1])}}
 // 硝子の世界：透ける三角の頭巾。雲の世界：ふわふわの白い頭巾
 if(wd=='hari'){for(let j=0;j<5;j++)p.rect(hx+2-Math.floor(j/2),hy-4+j,1+Math.floor(j/2)*2,1,(i)=>i==0?C.o:C.f[j<2?3:2]);p.rect(hx-1,hy+1,7,1,T[2]);if(!back)p.set(hx+3,hy-1,C.l[(team*2+job)%4]);if(job==5)p.set(hx+2,hy-6,C.y[1])}
 if(wd=='kumo'){p.ell(hx+2.5,hy+.5,4.2,3,(a,b)=>b>.35&&!back&&Math.abs(a)<.6?null:dith(C.u,.95-a*.2-b*.5,hx,hy));p.rect(hx,hy+4,5,1,T[2]);if(job==5)p.ell(hx+2.5,hy-4,3,1,(a,b)=>a*a+b*b>.4?C.y[1]:null)}
 // 持ち物
 const ax=bx+5,ay=ty-8;
 if(job==1){if(act=='atk'){const e=f==1?9:f==0?-2:3;p.line(ax-6+e,ay+(back?-2:2)*0+1,ax+6+e,ay-(back?5:-3)*.7,C.w[4]);p.set(ax+7+e,ay-(back?5:-3)*.8,C.o);p.set(ax+8+e,ay-(back?5:-3)*.9,C.o)}else{p.line(ax,ay+5,ax+2,ay-13,C.w[4]);p.rect(ax+2,ay-16,1,3,C.o);p.set(ax+1,ay-13,C.o)}}
 if(job==2){const g=act=='guard'?1:0,o=act=='atk'&&f==1?3:0;p.rect(ax-1+g*2+o,ay-5-g,5,11,(i,j)=>i==0?C.k[1]:j==0||j==10?C.k[3]:j>3&&j<7?C.o:T[i<3?2:1]);if(act=='atk')p.line(ax+o,ay-6,ax+6+o,ay-(f==1?1:9),C.k[4]);}
 if(job==3){const o=act=='atk'?2:0;for(let j=-7;j<=7;j++)p.set(ax+o+Math.round(3-Math.abs(j)*j*.0-(j*j)/16),ay-2+j,C.w[4]);if(act=='atk'&&f==0){p.line(ax+o-1,ay-9,ax-3,ay-2,C.o);p.line(ax+o-1,ay+5,ax-3,ay-2,C.o);p.line(ax-3,ay-2,ax+6,ay-2,C.p[2])}else p.line(ax+o-1,ay-9,ax+o-1,ay+5,C.p[1])}
 if(job==4){const q=act=='atk'?(f==0?[-2,-12]:f==1?[8,1]:[5,-6]):[2,-9];p.line(ax-1,ay+2,ax+q[0],ay+q[1],C.w[3]);p.rect(ax+q[0]-2,ay+q[1]-2,6,5,(i,j)=>C.k[j<1?4:i<3?3:1])}
 if(job==5){const u=act=='work'||act=='atk'?-6:0;p.line(ax,ay+1,ax+2,ay-3+u,C.w[4]);p.rect(ax+1,ay-6+u,3,3,C.y[1+(f&1)]);if(u)p.line(bx-1,ay,bx-3,ay-5,C.o)}
 if(job==0&&act=='work'){const q=f==0?[-1,-12]:f==1?[7,2]:[5,-6];p.line(ax-1,ay+1,ax+q[0],ay+q[1],C.w[4]);p.rect(ax+q[0]-1,ay+q[1]-1,4,3,(i,j)=>C.k[j?2:4])}
 if(job==0&&act=='carry'){p.ell(bx+2,ty-13,5,3,(a,b)=>b<0?C.w[4]:C.w[2])}
}
function buildPeople(wd='wa'){W=wd;const P=wd=='wa'?'':wd+'_';for(let j=0;j<6;j++)for(let t=0;t<2;t++)for(let b=0;b<2;b++)for(const[a,n]of[['idle',1],['walk',4],['atk',3],['work',3],['guard',1],['carry',1]])for(let f=0;f<n;f++)PSPR[P+j+'_'+t+'_'+b+'_'+a+'_'+f]=make(34,38,15,30,p=>{drawMan(p,j,t,b,a,f,wd);p.outline()});
 for(let j=0;j<6;j++)for(let t=0;t<2;t++)PSPR[P+'lie_'+j+'_'+t]=make(28,16,14,11,p=>{const T=TEAM(t);p.rect(5,5,5,5,(i,k)=>k<2?C.w[0]:C.s[2]);p.rect(10,5,8,5,(i,k)=>k<2?T[2]:T[1]);p.rect(18,6,4,4,C.w[1]);p.outline()});
 if(wd!='wa'){W='wa';return}
 SPR.crow=make(14,10,7,8,p=>{p.ell(7,5,4,2.5,C.bl);p.line(1,2,6,5,C.w[0]);p.line(13,2,8,5,C.w[0]);p.set(11,5,C.y[1])});
 // 百足：胴の節と、灯のような目の頭
 const CM=()=>NT?['#0c1830','#173f52','#2b7378','#86cdbb']:C.u;
 SPR.cen=[0,1,2].map(k=>make(30,28,15,21,p=>{const M=CM();for(const s of[-1,1]){const d=[-2,0,2][k]*s;p.line(15+s*7,15,15+s*13,13+d*.5,C.v[1]);p.line(15+s*13,13+d*.5,15+s*14,21+d*.3,C.v[2]);p.line(15+s*6,17,15+s*10,16-d*.5,C.v[0]);p.line(15+s*10,16-d*.5,15+s*11,23-d*.3,C.v[1])}
  p.ell(15,13,9,8,(a,b,x,y)=>dith(M,.5-a*.25-b*.5+(hash(x>>1,y>>1)-.5)*.2,x,y));p.rect(9,16,13,1,M[0]);p.rect(10,17,11,1,C.v[2]);p.set(12,8,M[3]);p.set(13,8,M[3]);p.outline()}));
 SPR.cenh=[0,1].map(k=>make(44,44,20,36,p=>{const M=CM(),o=k*4;p.line(14,14,4,3,C.v[2]);p.line(4,3,1,8,C.v[2]);p.line(22,12,26,1,C.v[2]);p.line(26,1,34,2,C.v[2]);for(const s of[-1,1]){p.line(18+s*8,28,18+s*15,27,C.v[1]);p.line(18+s*15,27,18+s*16,36,C.v[2])}
  p.ell(17,26,11,10,(a,b,x,y)=>dith(M.slice(0,3),.5-a*.2-b*.4,x,y));p.ell(22,19,14,11,(a,b,x,y)=>dith(M,.5-a*.2-b*.5+(hash(x>>1,y>>1,4)-.5)*.2,x,y));
  p.ell(30,26,6,4+o*.7,C.bl);p.ell(30,26,3,2+o*.6,C.v[0]);for(let i=0;i<6;i++){p.line(12+i*3,10+Math.abs(i-3),11+i*3,5-(i&1)*3+Math.abs(i-3),M[2]);p.set(11+i*3,5-(i&1)*3+Math.abs(i-3),C.v[2])}
  for(const d of[0,1]){p.line(24+d,26,27+d,33+o,C.p[1]);p.line(27+d,33+o,33+d,34+o,C.o);p.line(34+d,23-o,41+d,25-o,C.p[1]);p.line(41+d,25-o,39+d,31,C.o)}
  for(const[x,y]of[[26,14],[31,17],[21,17],[25,20],[16,15]]){p.rect(x-1,y-1,5,4,M[0]);p.rect(x,y,3,2,C.v[2]);p.set(x+1,y,C.y[2])}p.outline()}));
 // 門喰い：大きな口。口を開く3コマ
 SPR.maw=[0,1,2].map(k=>make(96,84,46,74,p=>{const o=[5,12,20][k];
  const M=NT?['#120b26','#2c1f52','#54408c','#9a82c8']:C.u;p.ell(44,50,34,24,(a,b,x,y)=>dith(M.slice(0,3),.55-a*.25-b*.4+(hash(x>>1,y>>1)-.5)*.4,x,y));for(let i=0;i<9;i++){const x=16+i*7;p.rect(x,66+(i%2)*3,5,8,(q,j)=>j>6?C.o:M[q<2?2:0])}
  p.ell(56,44-o*.3,27,15,(a,b,x,y)=>dith(M,.6-a*.2-b*.4+(hash(x>>1,y>>1,2)-.5)*.35,x,y));p.ell(60,50,25,6+o*.6,C.bl);p.ell(60,52,19,3+o*.4,(a,b)=>b>.2?C.v[1]:C.v[0]);
  for(let i=0;i<8;i++){const x=39+i*6;p.rect(x,46-o*.52+Math.abs(i-3.5)*1.1,4,5+(i&1)*2,(q,j)=>q==3?C.p[1]:C.o);p.rect(x+2,55+o*.5-Math.abs(i-3.5)*1.1-4,4,5,(q,j)=>q==3?C.p[1]:C.o)}
  for(const[x,y,w]of[[30,30,7],[42,24,9],[56,24,7],[22,42,5]]){p.ell(x+w/2,y-o*.25+2,w/2+2,4,M[0]);eye(p,x,Math.round(y-o*.25),w)}for(let i=0;i<14;i++){const a=2.4+i*.17;p.line(44+Math.cos(a)*32,50+Math.sin(a)*22*(a>3.1?1:1),44+Math.cos(a)*(40+hash(i)*8),50+Math.sin(a)*(30+hash(i,1)*6),M[2])}p.outline()}))}
