// 小道具。どのファイルからも使う（画面を使わないので計算の確認でも読める）
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>clamp((t-a)/(b-a)),ease=k=>k*k*(3-2*k);
const hash=(x,y=0,z=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const vnoise=(x,y,z=0)=>{const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);return lerp(lerp(hash(a,b,z),hash(a+1,b,z),u),lerp(hash(a,b+1,z),hash(a+1,b+1,z),u),v)};
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),bay=(x,y)=>BAY[(y&3)*4+(x&3)];
const TAU=Math.PI*2;
// 同じ種なら同じ並びになる乱数。計算の中では Math.random を使わない
function rng(seed){let a=seed>>>0||1;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const dist=(a,b,c,d)=>Math.hypot(c-a,d-b);
