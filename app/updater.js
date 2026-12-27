// Fetches new app code. The update is one file: {app,version,shell,notes,files:{name:base64},sha256}
const fs=require('fs'),path=require('path'),crypto=require('crypto');const P=global.PHQ;
const NEED=['main.js','preload.js','index.html','ui.js','engine.js','talk.js','more.js','phone.js','style.css','ai.js','finder.js','updater.js','life.js','social.js','rtg.js','rtgphone.js','campus.js','portal.js','squad.js','look.js'];
const digest=f=>crypto.createHash('sha256').update(Object.keys(f).sort().map(k=>k+':'+f[k]).join('\n')).digest('hex');
function feed(s){s=String(s||'').trim();const m=s.match(/^(?:https:\/\/github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/);if(m)return`https://raw.githubusercontent.com/${m[1]}/${m[2]}/main/update.json`;
  if(/^https:\/\/\S+$/.test(s)||(process.env.PHQ_ROOT&&/^http:\/\/127\.0\.0\.1:/.test(s)))return s;return null}
function install(text){let u;try{u=JSON.parse(text)}catch{throw Error('That is not an RTG HQ update file.')}
  if(u.app!=='rtg-hq'||!/^\d+\.\d+\.\d+$/.test(u.version)||!u.files)throw Error('That is not an RTG HQ update file.');
  const st=P.state(),have=st.v&&st.v!==st.bad&&P.cmp(st.v,P.v)>0?st.v:P.v;
  if(P.cmp(u.version,have)<=0||u.version===st.bad)return{new:false,ready:have!==P.v?have:null};
  if((u.shell||1)>1)throw Error('This update needs a new download of the app itself.');
  if(digest(u.files)!==u.sha256)throw Error('The update arrived damaged. It was not installed.');
  for(const n of NEED)if(!u.files[n])throw Error('The update is missing a piece. It was not installed.');
  const tmp=path.join(P.live,'tmp'),to=path.join(P.live,u.version);fs.rmSync(tmp,{recursive:true,force:true});
  for(const[n,b]of Object.entries(u.files)){if(!/^(fonts\/)?[A-Za-z0-9_-][\w.-]*$/.test(n))throw Error('The update has an unexpected file in it. It was not installed.');const f=path.join(tmp,n);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,Buffer.from(b,'base64'))}
  fs.rmSync(to,{recursive:true,force:true});fs.renameSync(tmp,to);
  for(const d of fs.readdirSync(P.live))if(/^\d+\.\d+\.\d+$/.test(d)&&d!==u.version&&d!==P.v)fs.rmSync(path.join(P.live,d),{recursive:true,force:true});
  st.v=u.version;st.tries=0;st.notes=String(u.notes||'').slice(0,600);P.save();return{new:true,ready:u.version}}
async function check(src){const url=feed(src);if(!url)throw Error('Enter the update address as name/repository.');let r;
  try{r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)})}catch{throw Error('Could not reach the update address. Check your internet connection.')}
  if(r.status===404)throw Error('No update found there. Check the name, and that the repository is public.');if(!r.ok)throw Error('The update address answered with an error ('+r.status+').');
  const t=await r.text();if(t.length>2e7)throw Error('That update is too large.');return install(t)}
const status=()=>{const s=P.state();return{v:P.v,ready:s.v&&s.v!==s.bad&&P.cmp(s.v,P.v)>0?s.v:null,notes:s.notes||'',bad:s.bad||null}};
module.exports={check,install,status,feed,digest,NEED};
