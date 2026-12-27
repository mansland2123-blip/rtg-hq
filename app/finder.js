// Locates and reads Road to Glory saves. Never writes.
const fs=require('fs'),path=require('path');
const ls=d=>{try{return fs.readdirSync(d,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name)}catch{return[]}};
function list(dir){const out=[];const look=(d,name)=>{try{const p=path.join(d,'USR-DATA'),s=fs.statSync(p);if(s.size>1e6)out.push({name,path:p,m:Math.floor(s.mtimeMs)})}catch{}};
  look(dir,path.basename(dir));for(const n of ls(dir))if(/-RTG-/i.test(n))look(path.join(dir,n),n);return out.sort((a,b)=>b.m-a.m)}
function search(roots,depth=4){let best=null;const skip=/^(windows|\$.*|node_modules|system volume information|programdata|winsxs)$/i;
  const end=Date.now()+15000;let level=[...new Set(roots)];const seen=new Set();
  for(let i=0;i<=depth&&level.length;i++){const next=[];
    for(const d of level){if(seen.has(d)||Date.now()>end)continue;seen.add(d);const kids=ls(d);
      if(kids.includes('dev_hdd0')){const home=path.join(d,'dev_hdd0','home');for(const u of ls(home)){const s=path.join(home,u,'savedata'),b=list(s)[0];if(b&&(!best||b.m>best.m))best={dir:s,m:b.m}}continue}
      for(const k of kids)if(!skip.test(k)&&!k.startsWith('.'))next.push(path.join(d,k))}
    if(best)break;level=next}
  return best&&best.dir}
function emulator(dir){let d=dir;for(let i=0;i<7&&d;i++){const p=path.join(d,'rpcs3.exe');if(fs.existsSync(p))return p;const u=path.dirname(d);if(u===d)break;d=u}return null}
module.exports={list,search,emulator};
