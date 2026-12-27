// The permanent part. Starts the newest good copy of the app: a downloaded update, or the one built in.
const {app}=require('electron'),fs=require('fs'),path=require('path');
const cmp=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++)if((x[i]||0)!==(y[i]||0))return(x[i]||0)-(y[i]||0);return 0};
if(!app.requestSingleInstanceLock())app.quit();
else{
  const live=path.join(app.getPath('userData'),'live'),sf=path.join(live,'state.json'),built=require('./package.json').version;
  let st={};try{st=JSON.parse(fs.readFileSync(sf,'utf8'))}catch{}
  const save=()=>{try{fs.mkdirSync(live,{recursive:true});fs.writeFileSync(sf,JSON.stringify(st))}catch{}};
  let dir=__dirname,v=built;
  if(st.v&&/^\d+\.\d+\.\d+$/.test(st.v)&&cmp(st.v,built)>0&&st.v!==st.bad&&fs.existsSync(path.join(live,st.v,'main.js'))){
    if((st.tries||0)>=2){st.bad=st.v;save()} // it never finished opening twice, so go back
    else{dir=path.join(live,st.v);v=st.v;st.tries=(st.tries||0)+1;save()}}
  global.PHQ={req:require,base:__dirname,built,v,live,cmp,state:()=>st,save,ready(){if(st.tries){st.tries=0;save()}}};
  try{require(path.join(dir,'main.js'))}
  catch(e){if(dir===__dirname)throw e;st.bad=v;save();app.relaunch();app.exit(0)}
}
