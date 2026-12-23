// 地面だけを2倍で撮る（開発用）: node tools/terrain_png.js → /tmp/terr.png
const fs=require('fs'),vm=require('vm'),path=require('path');const {createCanvas}=require(process.env.CANVAS_MOD||'@napi-rs/canvas');
Object.assign(globalThis,{window:globalThis,document:{createElement:()=>createCanvas(1,1)}});
const dir=path.join(__dirname,'../src/js');
vm.runInThisContext(['util','data','map','art','view'].map(f=>fs.readFileSync(path.join(dir,f+'.js'),'utf8')).join('\n')+';globalThis.VW=VW');
buildTerrain(makeArena(process.argv[2]||''));const t=VW.terr[1];const c=createCanvas(t.width*2,t.height*2),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(t,0,0,t.width*2,t.height*2);fs.writeFileSync('/tmp/terr.png',c.toBuffer('image/png'));console.log(t.width,t.height)
