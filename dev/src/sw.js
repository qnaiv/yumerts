// ネムリノクニのオフライン用。最初に開いたときに全部をしまい、次からは電波がなくても遊べる
// ファイルを変えたら VER を上げる（古いしまい物を消して入れ直す）
const VER='nemuri-v13';
const FILES=['./','index.html','game.css','manifest.webmanifest','font-license.txt','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png',
 ...['font','util','data','map','path','sim','match','ai','theme','art','art_world','art_world2','view','draw','guide','hud','trans','sound','input','main'].map(f=>'js/'+f+'.js')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VER).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VER).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// 先にしまい物を出し、裏で新しい版を取りに行く
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.open(VER).then(c=>c.match(e.request,{ignoreSearch:true}).then(hit=>{const net=fetch(e.request).then(r=>{if(r&&r.ok&&new URL(e.request.url).origin===location.origin)c.put(e.request,r.clone());return r}).catch(()=>hit);return hit||net})))});
