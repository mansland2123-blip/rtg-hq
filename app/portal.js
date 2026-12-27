// The only code in RTG HQ that changes a save, and only to move the player in his portal week. Works on a copy in memory, checks it, backs up the original, then writes.
const fs=require('fs'),path=require('path');
const TB=new Uint32Array(256).map((_,i)=>{let v=i<<24;for(let k=0;k<8;k++)v=v&0x80000000?v<<1^0x04C11DB7:v<<1;return v>>>0});
const crc=(b,a,z)=>{let v=0xffffffff;for(let i=a;i<z;i++)v=(v<<8^TB[(v>>>24^b[i])&255])>>>0;return v};
const NONE=65535;
// rows about the person follow him; rows about a team or a finished game stay with the roster spot
const PERSON='PSOF PSDE PSKI PSKP PSNG PSOL AAPL OSPA PLAC TPRC HEIS PSRN INJY SINJ INJR TRAN PPRO'.split(' ');
const STATS='PSOF PSDE PSKI PSKP PSNG PSOL'.split(' '),LEFT='PSRN HEIS PLAC PRST PSRA MCOV EASP AAPL OSPA TPRC SDEF SOFF SKIC SRET SNGM SOLN SINJ INJR DCHT PPRO'.split(' ').concat(STATS);
const CAPS=['TSI1','TSI2','TMPI','TPIO','DCAP','OCAP'];
class Save{
  constructor(buf){const b=this.b=Buffer.from(buf);if(b.length<1e6||b.toString('latin1',0,2)!=='DB')throw Error('That is not a save RTG HQ can read.');
    this.size=b.readUInt32BE(8);const n=b.readUInt32BE(16),base=24+8*n;this.T={};const nm=o=>b.toString('latin1',o,o+4).split('').reverse().join('');
    for(let i=0;i<n;i++){const o=base+b.readUInt32BE(28+8*i),nf=b[o+28],F={};for(let f=0;f<nf;f++){const q=o+40+16*f;F[nm(q+8)]={ty:b.readUInt32BE(q),o:b.readUInt32BE(q+4),w:b.readUInt32BE(q+12)}}
      this.T[nm(24+8*i)]={off:o,len:b.readUInt32BE(o+8),bits:b.readUInt32BE(o+12),max:b.readUInt16BE(o+20),n:b.readUInt16BE(o+22),at:o+40+16*nf,F}}
    this.order=Object.entries(this.T).map(([k,t])=>[t.off,k]).sort((x,y)=>x[0]-y[0]);
    for(const k of['PLAY','TRAN','DCHT','TEAM','SEAI'])if(!this.T[k])throw Error('This save is missing a piece the portal needs.')}
  row(t,i){t=this.T[t];return t.at+i*t.len}
  dead(t,i){const x=this.T[t];return x.bits%8>0&&(this.b[this.row(t,i)+x.len-1]&1)===1}
  get(t,i,k){const f=this.T[t].F[k];let v=0,p=f.o,l=f.w;const r=this.row(t,i);while(l>0){const n=Math.min(8-(p&7),l);v=v*2**n+(this.b[r+(p>>3)]>>8-(p&7)-n&(1<<n)-1);p+=n;l-=n}return v}
  put(t,i,vals){const r=this.row(t,i);for(const k in vals){const f=this.T[t].F[k];let v=vals[k];if(!f||!Number.isInteger(v)||v<0||v>=2**f.w)throw Error('Bad value for '+t+'.'+k);
    for(let p=f.o+f.w-1;p>=f.o;p--){const m=128>>(p&7),q=r+(p>>3);if(v%2)this.b[q]|=m;else this.b[q]&=~m;v=Math.floor(v/2)}}}
  *each(t){const x=this.T[t];if(x)for(let i=0;i<x.n;i++)if(!this.dead(t,i))yield i}
  free(t){const o=this.T[t].off+24;return[this.b.readUInt16BE(o),this.b.readUInt16BE(o+2)]}
  setFree(t,n,f){const o=this.T[t].off+24;this.b.writeUInt16BE(n,o);this.b.writeUInt16BE(f,o+2)}
  add(t,vals){const x=this.T[t],[n,f]=this.free(t);let i;if(n){i=f;this.setFree(t,n-1,this.b.readUInt16BE(this.row(t,i)))}else{if(x.n>=x.max)throw Error('The game’s transfer list is full this season.');i=x.n++;this.b.writeUInt16BE(x.n,x.off+22)}
    const r=this.row(t,i);this.b.fill(0,r,r+x.len);this.put(t,i,vals)}
  del(t,i){const[n,f]=this.free(t),r=this.row(t,i);this.b.writeUInt16BE(f,r);this.b[r+this.T[t].len-1]|=1;this.setFree(t,n+1,i)}
  spans(){return this.order.map(([o,k],j)=>[o,k,j+1<this.order.length?this.order[j+1][0]:this.size-4])}
  seal(){for(const[o,,z]of this.spans()){this.b.writeUInt32BE(crc(this.b,o+4,o+36),o+36);this.b.writeUInt32BE(crc(this.b,o+40,z),z)}}
  players(){const P={};for(const i of this.each('PLAY')){const id=this.get('PLAY',i,'PGID');P[id]={i,id,team:this.get('PLAY',i,'TGID'),pos:this.get('PLAY',i,'PPOS'),ovr:this.get('PLAY',i,'POVR'),no:this.get('PLAY',i,'PJEN'),tag:this.T.PLAY.F.PTYP?this.get('PLAY',i,'PTYP'):0,last:this.str(i,'PLNA'),first:this.str(i,'PFNA')}}return P}
  str(i,k){const f=this.T.PLAY.F[k],r=this.row('PLAY',i)+(f.o>>3),s=this.b.toString('latin1',r,r+(f.w>>3));return s.split('\0')[0]}
  bad(){const E=new Set,b=this.b;for(const[o,k,z]of this.spans()){if(crc(b,o+4,o+36)!==b.readUInt32BE(o+36)||crc(b,o+40,z)!==b.readUInt32BE(z))E.add('checksum '+k);let[n,f]=this.free(k),c=0;while(f!==NONE&&c<=n){if(f>=this.T[k].n||!this.dead(k,f))break;c++;f=b.readUInt16BE(this.row(k,f))}if(c!==n)E.add('free rows '+k)}
    const P=this.players(),live=[...this.each('PLAY')].length,J=new Set,tr=new Set,sit=new Set;if(Object.keys(P).length!==live)E.add('two players share an ID');
    for(const p of Object.values(P)){if(Math.floor(p.id/70)!==p.team)E.add('player on the wrong team '+p.id);const j=p.team+':'+p.no;if(J.has(j))E.add('same jersey twice '+j);J.add(j)}
    for(const i of this.each('TRAN')){const id=this.get('TRAN',i,'PGID');if(tr.has(id)||!P[id])E.add('transfer record '+id);tr.add(id);if(!this.get('TRAN',i,'TRYR')&&P[id]?.tag!==1)sit.add(id)}
    const D=new Set;for(const i of this.each('DCHT')){const id=this.get('DCHT',i,'PGID'),t=this.get('DCHT',i,'TGID'),k=[t,this.get('DCHT',i,'PPOS'),this.get('DCHT',i,'ddep')].join(':');if(!P[id]||P[id].team!==t||sit.has(id)||D.has(k))E.add('depth chart '+id);D.add(k)}
    for(const t of STATS){const s=new Set;for(const i of this.each(t)){const k=this.get(t,i,'PGID')+':'+this.get(t,i,'SEYR');if(s.has(k))E.add('season listed twice '+t+k);s.add(k)}}
    return E}
}
const refs=(s,t,ids,f)=>{if(!s.T[t]?.F.PGID)return;for(const i of[...s.each(t)]){const id=s.get(t,i,'PGID');if(ids.includes(id))f(i,id)}};
const record=(s,id,from,sit,row)=>{const v={TRAC:1,PGID:id,PTID:from,TRYR:sit?0:1};row==null?s.add('TRAN',v):s.put('TRAN',row,v)};
const tranRow=(s,id)=>{for(const i of s.each('TRAN'))if(s.get('TRAN',i,'PGID')===id)return i;return null};
function swap(s,a,b,leaving){const P=s.players(),A=P[a],B=P[b];if(!A||!B)throw Error('A player in that trade is no longer in the save.');if(A.team===B.team)throw Error('Those players are already teammates.');if(!leaving&&A.pos!==B.pos)throw Error('Both players in a trade must play the same position.');
  const ra=tranRow(s,a),rb=tranRow(s,b);for(const t of PERSON)refs(s,t,[a,b],(i,id)=>{const to=id===a?b:a,v={PGID:to};if(s.T[t].F.TGID)v.TGID=Math.floor(to/70);s.put(t,i,v)});
  const num=(t,want,mine,gone)=>Object.values(P).some(p=>p.team===t&&p.id!==gone&&p.no===want)?mine:want;
  s.put('PLAY',A.i,{PGID:b,TGID:B.team,POID:a,PJEN:num(B.team,A.no,B.no,b)});s.put('PLAY',B.i,{PGID:a,TGID:A.team,POID:b,PJEN:num(A.team,B.no,A.no,a)});record(s,b,A.team,0,ra);if(!leaving)record(s,a,B.team,0,rb);
    const Q=s.players();for(const t of[A.team,B.team]){const d=[...s.each('DCHT')].filter(i=>s.get('DCHT',i,'TGID')===t&&s.get('DCHT',i,'PPOS')===A.pos).map(i=>[s.get('DCHT',i,'ddep'),i,s.get('DCHT',i,'PGID')]).sort((x,y)=>x[0]-y[0]);
    const o=d.map(x=>x[2]).sort((x,y)=>(Q[x].pos!==A.pos)-(Q[y].pos!==A.pos)||Q[y].ovr-Q[x].ovr);d.forEach((x,k)=>s.put('DCHT',x[1],{PGID:o[k]}))}
  return[[a,b],[b,a]]}
/* ---------- the player's own move ---------- */
const one=(s,t,k,v)=>{const r=[...s.each(t)].filter(i=>s.get(t,i,k)===v);if(r.length!==1)throw Error('This save is set up in a way RTG HQ does not know, so it was left alone.');return r[0]};
const HOLDS=['LGPL','DEID','STTM','TMCO'];
// the one week he can move: his team has nothing left to play and his last game is behind him
function open(s,T){const now=s.get('SEAI',0,'SEWN');let last=-1,left=0;for(const i of s.each('SCHD'))if([s.get('SCHD',i,'GATG'),s.get('SCHD',i,'GHTG')].includes(T)){if(s.get('SCHD',i,'GSTA')>=2)last=Math.max(last,s.get('SCHD',i,'SEWN'));else left++}
  return now>=s.get('SEAI',0,'SEOW')||last>=0&&!left&&now>=17&&now>last}
/* m: {last,from,to}. He trades places with a player at his position, so both rosters stay full.
   The best partner is a senior, who is leaving anyway, and after that the lowest rated. */
function plan(buf,m){const s=new Save(buf),was=s.bad();if(HOLDS.some(t=>!s.T[t])||s.T.LGPL.n!==1||s.T.DEID.n!==1||s.T.TMCO.n!==1)throw Error('That is not a Road to Glory save.');
  if([...was].some(x=>/^checksum/.test(x)))throw Error('This save does not pass the game’s own error check, so it was left alone.');
  const id=s.get('LGPL',0,'PGID'),from=s.get('LGPL',0,'TGID'),P=s.players(),p=P[id],to=m?.to;
  if(!p||p.team!==from||p.last!==m.last||from!==m.from)throw Error('The save changed. Open it again and pick your school once more.');
  if(from>=600)throw Error('High school players do not use the portal.');if(!open(s,from))throw Error('The portal is only open the week after your last game.');if(to===from)throw Error('You already play there.');
  const a=one(s,'STTM','TGID',from),b=one(s,'STTM','TGID',to);one(s,'TEAM','TGID',to);if(s.get('STTM',a,'CFUC')!==1||s.get('STTM',b,'CFUC')!==0||s.get('TMCO',0,'SLNU')!==s.get('STTM',a,'SLNU')||s.get('DEID',0,'TGID')!==from)throw Error('This save is set up in a way RTG HQ does not know, so it was left alone.');
  const pro=new Set;for(const i of s.each('PPRO'))pro.add(s.get('PPRO',i,'PGID'));if(pro.has(id)||p.tag)throw Error('Your player is already leaving school in this save.');
  const yr={};for(const x of Object.values(P))if(x.team===to)yr[x.id]=s.get('PLAY',x.i,'PYEA');
  const w=Object.values(P).filter(x=>x.team===to&&x.pos===p.pos&&!x.tag&&!pro.has(x.id)).sort((x,y)=>(yr[y.id]===3)-(yr[x.id]===3)||x.ovr-y.ovr||x.id-y.id)[0];if(!w)throw Error('That school has nobody at your position to trade places with. Pick another school.');
  swap(s,id,w.id,false);s.put('LGPL',0,{PGID:w.id,TGID:to});s.put('DEID',0,{TGID:to});s.put('STTM',a,{CFUC:0});s.put('STTM',b,{CFUC:1});s.put('TMCO',0,{SLNU:s.get('STTM',b,'SLNU')});
  s.seal();const out=new Save(s.b),worse=[...out.bad()].filter(x=>!was.has(x)),Q=out.players(),me=Q[out.get('LGPL',0,'PGID')];if(worse.length)throw Error('The result did not pass the save check ('+worse[0]+'). Nothing was changed.');
  if(Object.keys(P).length!==Object.keys(Q).length||s.b.length!==buf.length||me?.team!==to||me.last!==p.last||me.ovr!==p.ovr||Q[id]?.last!==w.last)throw Error('The result did not pass the save check. Nothing was changed.');
  return{buf:s.b,who:w.first+' '+w.last}}
/* ---------- files ---------- */
const slot=(root,f)=>path.join(root,path.basename(path.dirname(f)).replace(/[^\w.-]/g,'_'));
const backups=(root,f)=>{const d=slot(root,f);try{return fs.readdirSync(d).filter(n=>/^\d+\.sav$/.test(n)).map(n=>({n,at:+n.slice(0,-4)})).sort((a,b)=>b.at-a.at)}catch{return[]}};
function backup(root,f,buf){const d=slot(root,f);fs.mkdirSync(d,{recursive:true});let t=Date.now();while(fs.existsSync(path.join(d,t+'.sav')))t++;const p=path.join(d,t+'.sav');fs.writeFileSync(p,buf);if(!fs.readFileSync(p).equals(buf))throw Error('The backup could not be made, so nothing was changed.');for(const x of backups(root,f).slice(20))fs.rmSync(path.join(d,x.n))}
function write(f,buf){const t=f+'.phq';try{const h=fs.openSync(t,'w');try{fs.writeFileSync(h,buf);fs.fsyncSync(h)}finally{fs.closeSync(h)}fs.renameSync(t,f)}catch(e){try{fs.rmSync(t,{force:true})}catch{}throw Error('Windows would not let the save be changed. Go to the main menu in the game, then try again.')}if(!fs.readFileSync(f).equals(buf))throw Error('The save did not write correctly. Use Undo the move.')}
const same=(f,m)=>{if(Math.floor(fs.statSync(f).mtimeMs)!==m)throw Error('The game saved again since this was opened. Press Refresh, then try once more.')};
function apply(root,f,m,mv){same(f,m);const old=fs.readFileSync(f),r=plan(old,mv);backup(root,f,old);same(f,m);write(f,r.buf);return{who:r.who,bk:backups(root,f)[0].n}}
function restore(root,f,m,n){same(f,m);if(!backups(root,f).some(x=>x.n===n))throw Error('That backup is gone.');const b=fs.readFileSync(path.join(slot(root,f),n));if([...new Save(b).bad()].some(x=>/^checksum/.test(x)))throw Error('That backup is damaged, so nothing was changed.');backup(root,f,fs.readFileSync(f));same(f,m);write(f,b)}
module.exports={Save,plan,apply,restore,backups};
