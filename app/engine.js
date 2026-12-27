'use strict';
/* ---------- save reader (read-only) ---------- */
function parseTDB(buf){
  const d=new DataView(buf),u=new Uint8Array(buf);
  if(u[0]!==0x44||u[1]!==0x42)throw Error('That is not an NCAA 14 save. Pick the file named USR-DATA.');
  const n=d.getUint32(16),base=24+8*n,T={};
  const nm=o=>String.fromCharCode(u[o+3],u[o+2],u[o+1],u[o]);
  for(let i=0;i<n;i++){
    const o=base+d.getUint32(28+8*i),nf=u[o+28],F=[];
    for(let f=0;f<nf;f++){const q=o+40+16*f;F.push([nm(q+8),d.getUint32(q),d.getUint32(q+4),d.getUint32(q+12)])}
    T[nm(24+8*i)]={F,len:d.getUint32(o+8),bits:d.getUint32(o+12),n:d.getUint16(o+22),at:o+40+16*nf};
  }
  const cache={},dec=new TextDecoder('windows-1252');
  return name=>{
    if(cache[name])return cache[name];const t=T[name],out=[];if(!t)return out;
    for(let r=0;r<t.n;r++){const p=t.at+r*t.len,R={};if(t.bits%8&&u[p+t.len-1]&1)continue; // deleted row, waiting to be reused
      
      for(const[k,ty,o,w]of t.F){
        if(ty===0){let e=p+(o>>3),z=e+(w>>3),x=e;while(x<z&&u[x])x++;R[k]=dec.decode(u.subarray(e,x))}
        else if(ty===3||ty===2){let v=0,b=o,l=w;while(l>0){const take=Math.min(8-(b&7),l);v=v*2**take+((u[p+(b>>3)]>>(8-(b&7)-take))&((1<<take)-1));b+=take;l-=take}
          R[k]=ty===2&&v>=2**(w-1)?v-2**w:v}
      }out.push(R)}
    return cache[name]=out};
}
const POS='QB HB FB WR TE LT LG C RG RT LE RE DT LOLB MLB ROLB CB FS SS K P'.split(' ');
const PWORD={QB:'quarterback',HB:'running back',FB:'fullback',WR:'receiver',TE:'tight end',LT:'left tackle',LG:'left guard',C:'center',RG:'right guard',RT:'right tackle',LE:'defensive end',RE:'defensive end',DT:'defensive tackle',LOLB:'linebacker',MLB:'linebacker',ROLB:'linebacker',CB:'cornerback',FS:'safety',SS:'safety',K:'kicker',P:'punter'};
const ST='Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming'.split(',');
const YR=['Freshman','Sophomore','Junior','Senior'];
const state=r=>ST[r>>8]||'';
// High school scores sit in HSPG as HSAS and HSHS. They are the away and home scores, confirmed by a known 42-14 home win.
function build(buf){
  const R=parseTDB(buf),w={};
  const se=R('SEAI')[0],rtg=R('LGPL')[0];let coach=R('COCH').find(c=>c.CFUC===1);
  // Road to Glory: the user is a player, so the program is seen from his team
  const self=!coach&&rtg?R('PLAY').find(p=>p.PGID===rtg.PGID&&p.TGID===rtg.TGID):null;if(!coach&&rtg&&!self)throw Error('This Road to Glory player is not on a college roster yet. RTG HQ picks up the story in college.');
  // high school careers: the save has the schedule, the school names and the colleges recruiting the player, but no high school coach
  const hsT=self&&R('TEAM').find(t=>t.TGID===self.TGID),hs=!!hsT&&(R('CONF').find(c=>c.CGID===hsT.CGID)||{}).CNAM==='High School';
  if(hs)coach={CCID:'hs',CFNM:'Coach',CLNM:['Reynolds','Whitaker','Dawkins','Mercer','Tolliver','Hargrove'][hash(self.PFNA+self.PLNA+self.TGID)%6],TGID:self.TGID,PTID:self.TGID,COPS:0,CTYR:1,CFUC:0};
  else if(self){coach=R('COCH').find(c=>c.TGID===rtg.TGID&&c.COPS===0);if(!coach)throw Error('No head coach was found for your team in this save.')}
  if(!self)throw Error('That is a dynasty save. Open it in Program HQ.');
  w.wkn=se.SEWN;w.pro=new Set(R('PPRO').map(r=>r.PGID));w.coach=coach;w.year=2013+se.SEYR;w.yi=se.SEYR;
  w.teams={};for(const t of R('TEAM'))w.teams[t.TGID]=t;const hsN={},hsG={};if(hs){for(const h of R('HSTM')){hsN[h.HSTI]=h;const t=w.teams[h.TGID];if(t&&h.HSTC&&!t.hsn){t.hsn=1;t.TDNA=h.HSTC;t.TMNA=h.TMNC||t.TMNA}}for(const g of R('HSPG'))hsG[g.HSPI]=g}
  w.t=w.teams[coach.TGID];w.role=['HC','OC','DC'][coach.COPS]||'HC';if(!w.t)throw Error('Your coach is between jobs in this save. Advance in the game and save again.');
  // hired away after the season: this year's games at the new school were not yours
  w.from=w.teams[coach.PTID]||null;w.fresh=se.SEWN>=se.SEOW&&coach.CTYR===0&&!!w.from&&w.from!==w.t;w.first=coach.CTYR===0&&!!w.from&&w.from!==w.t;
  const T=w.t.TGID;
  w.conf=(R('CONF').find(c=>c.CGID===w.t.CGID)||{}).CNAM||'';
  w.P={};for(const p of R('PLAY')){w.P[p.PGID]={id:p.PGID,team:p.TGID,first:p.PFNA.trim(),last:p.PLNA.trim(),name:p.PFNA.trim()+' '+p.PLNA.trim(),no:p.PJEN,ovr:p.POVR,pos:POS[p.PPOS]||'ATH',yr:p.PYEA,rs:p.PRSD===2,sit:p.PRSD===1,h:p.PHGT,w:p.PWGT+160,st:state(p.RCHD),spd:p.PSPD,awr:p.PAWR,str:p.PSTR,agi:p.PAGI,acc:p.PACC,tag:p.PTYP||0,car:{}}}
  w.size={};for(const p of Object.values(w.P))w.size[p.team]=(w.size[p.team]||0)+1;
  // portal week: the first offseason week, once players have left and rosters have room
  w.wait=se.SEWN===se.SEOW;w.off=w.wait&&Object.keys(w.P).length<Object.keys(w.size).length*66;
  // first half of portal week: the game has tagged who graduates and who transfers, but has not moved anyone yet
  w.spots={};for(const t in w.size)w.spots[t]=70-w.size[t];
  if(w.wait&&!w.off){const g={},stay={};for(const p of Object.values(w.P)){if(p.tag===3)g[p.team]=(g[p.team]||0)+1;if(!p.tag)stay[p.team]=(stay[p.team]||0)+1}
    if(Object.values(g).reduce((a,b)=>a+b,0)>Object.keys(w.size).length*5){w.off=w.early=true;for(const r of R('TRAN'))if(!r.TRYR&&w.P[r.PGID]?.tag===1){w.P[r.PGID].going=r.PTID;stay[r.PTID]=(stay[r.PTID]||0)+1}for(const t in w.size)w.spots[t]=Math.max(0,Math.min(g[t]||0,70-(stay[t]||0)))}}
  if(self){w.me={id:self.PGID,key:self.PFNA+' '+self.PLNA+':'+self.RCHD,hs,moved:!hs&&self.POID!==self.PGID&&self.POID<42000,was:self.POID,off:!hs&&se.SEWN>=se.SEOW,trust:hs?null:rtg.LPLV,skill:rtg.LPRP,legend:rtg.LMTR,raw:[rtg.LTRP,rtg.LMTR,rtg.LTRC,rtg.LTRT],rt:self};w.fresh=w.first=w.off=w.early=false;w.from=null}
  if(hs){const T=R('RCPR').filter(r=>r.PRSI===self.PGID),m={};for(const r of T)for(let i=1;i<=10;i++){const n=String(i).padStart(2,'0'),t=w.teams[r['PT'+n]];if(t&&r['PS'+n]>0)m[t.TGID]=Math.max(m[t.TGID]||0,r['PS'+n])}
    w.me.sch=Object.entries(m).map(([i,s])=>({t:w.teams[i],s})).sort((a,b)=>b.s-a.s);w.me.to=w.teams[T.find(r=>w.teams[r.PTCM])?.PTCM]||null}
  w.roster=Object.values(w.P).filter(p=>p.team===T).sort((a,b)=>b.ovr-a.ovr);
  for(const[tn,k]of[['PSOF','o'],['PSDE','d'],['PSKI','k']])for(const r of R(tn)){const p=w.P[r.PGID];if(p&&(p.team===T||tn==='PSOF')){(p.car[r.SEYR]??={})[k]=r}}
  const bowls={};for(const b of R('BOWL'))bowls[b.SEWN+'-'+b.SGNM]=b.BNME;w.bowls=bowls;
  const off={},def={},qs={};
  for(const r of R('BOFF'))(off[r.SEWN+'-'+r.SGNM]??=[]).push(r);
  for(const r of R('BDEF'))(def[r.SEWN+'-'+r.SGNM]??=[]).push(r);
  for(const r of R('WQSC'))(qs[r.SEWN+'-'+r.SGNM]??=[]).push(r);
  w.all=R('SCHD');
  if(hs)for(const g of w.all){const h=hsG[g.SGNM];if(!h||h.HSPW===-1||![g.GATG,g.GHTG].includes(T))continue;g.GSTA=2;g.GASC=h.HSAS;g.GHSC=h.HSHS;
    // the game makes up the other schools' records, so one can miss its own result against the player. The final score wins.
    const home=g.GHTG===T,o=w.teams[home?g.GATG:g.GHTG],beat=home?g.GASC>g.GHSC:g.GHSC>g.GASC;if(o&&beat&&!o.TSWI&&o.TSLO){o.TSWI++;o.TSLO--}else if(o&&!beat&&!o.TSLO&&o.TSWI){o.TSLO++;o.TSWI--}}
  const gamesOf=T=>w.all.filter(g=>g.GATG===T||g.GHTG===T).sort((a,b)=>a.SEWN-b.SEWN||a.SGNM-b.SGNM).map(g=>{
    const home=g.GHTG===T,k=g.SEWN+'-'+g.SGNM;let o=w.teams[home?g.GATG:g.GHTG]||{TDNA:'Opponent',TMNA:'opponent',TGID:-1};
    if(hs&&hsG[g.SGNM]){const h=hsN[hsG[g.SGNM][home?'HSPA':'HSPH']];if(h?.HSTC&&h.TGID===o.TGID)o={...o,TDNA:h.HSTC,TMNA:h.TMNC||o.TMNA}}
    const G={key:(hs?'HS'+w.year%100:w.year)+'-'+k,wk:hs?g.SGNM+1:g.SEWN,home,opp:o,us:home?g.GHSC:g.GASC,them:home?g.GASC:g.GHSC,done:g.GSTA>=2,ot:g.GFOT,bowl:bowls[k]};
    G.win=G.us>G.them;G.mar=G.us-G.them;
    const q=(qs[k]||[]).filter(x=>x.GQTR<=5).sort((a,b)=>a.GQTR-b.GQTR).map(x=>home?[x.GHSC,x.GASC]:[x.GASC,x.GHSC]);
    G.q=q.length>=4&&q.reduce((s,x)=>s+x[0],0)===G.us&&q.reduce((s,x)=>s+x[1],0)===G.them?q:null;
    const line=(r,d)=>({p:w.P[r.PGID],pc:r.gacm,pa:r.gaat,py:r.gaya,pt:r.gatd,pi:r.gain,ra:r.guat,ry:r.guya,rt:r.gutd,rf:r.gufu,c:r.gcca,cy:r.gcya,ct:r.gctd});
    G.off=(off[k]||[]).map(line).filter(x=>x.p);
    G.def=(def[k]||[]).map(r=>({p:w.P[r.PGID],tk:r.gdta+r.gdht,tfl:r.gdtl,sk:r.glsk+r.glhs/2,in:r.gsin,it:r.gsit,pd:r.gdpd,ff:r.glff})).filter(x=>x.p);
    return G});
  w.games=gamesOf(T);w.gamesOf=gamesOf;
  w.played=w.games.filter(g=>g.done);w.last=w.played.at(-1);w.next=w.games.find(g=>!g.done&&(!w.last||g.wk>w.last.wk));
  // the portal opens the week after the player's last game: a bowl, or the regular season if there was no bowl
  if(w.me&&!hs)w.me.off=se.SEWN>=se.SEOW||!!w.last&&!w.next&&se.SEWN>=17&&se.SEWN>w.last.wk;
  if(hs)w.wkn=w.played.length;w.W=w.played.filter(g=>g.win).length;w.L=w.played.length-w.W;if(hs){w.t.TSWI=w.W;w.t.TSLO=w.L}w.rank=w.t.TCRK;
  w.streak=0;for(let i=w.played.length-1;i>=0&&w.played[i].win===w.last.win;i--)w.streak+=w.last.win?1:-1;
  w.hist=R('TSHS').filter(r=>r.TGID===T).map(r=>({y:2013+r.SEYR,w:r.WINS,l:r.LOSE})).sort((a,b)=>a.y-b.y);
  const cur=w.hist.find(h=>h.y===w.year);if(cur){cur.w=w.W;cur.l=w.L}else if(w.played.length)w.hist.push({y:w.year,w:w.W,l:w.L});
  w.titles=R('CCHH').filter(r=>r.TGID===T).map(r=>2013+r.SEYR);
  w.heis=R('HEIS').sort((a,b)=>a.HPRK-b.HPRK).map(h=>w.P[h.PGID]).filter(Boolean);
  w.aa={};for(const r of R('AAPL'))if(r.SEYR===w.yi&&w.P[r.PGID]?.team===T)(w.aa[r.PGID]??=[]).push((r.CGID===w.t.CGID?'All-conference':'All-America')+[' first team',' second team',' freshman team'][r.TTYP]);
  w.awards=[];for(const m of R('MCOV')){const x=/wins the (\d{4}) (.+?)\.?$/.exec(m.MCTX||'');if(x&&m.TGID===T&&w.P[m.PGID]&&!w.awards.some(a=>a.n===x[2]))w.awards.push({p:w.P[m.PGID],y:x[1],n:x[2]})}
  w.inj=R('INJY').filter(r=>r.TGID===T&&w.P[r.PGID]).map(r=>({p:w.P[r.PGID],len:r.INJL,wk:r.SEWN}));
  const com={};for(const r of R('RCPR'))com[r.PRSI]=r.PTCM;
  w.commits=R('RCPT').filter(r=>com[r.PRSI]===T).map(r=>({name:r.PFNA+' '+r.PLNA,pos:POS[r.PPOS]||'ATH',stars:r.RCCB,rk:r.RCRK,st:state(r.RCHD)})).sort((a,b)=>a.rk-b.rk);
  w.top=Object.values(w.teams).filter(t=>t.TCRK>0&&t.TCRK<=25).sort((a,b)=>a.TCRK-b.TCRK);
  const cc={};for(const r of R('CPRF'))cc[r.CCID]=r;w.job=cc[coach.CCID]||{};w.level=(R('CSKL').find(r=>r.CCID===coach.CCID)||{}).CLVL||0;
  w.confs={};for(const c of R('CONF'))w.confs[c.CGID]=c.CNAM;
  w.seats=R('COCH').filter(c=>c.COPS===0&&w.teams[c.TGID]&&cc[c.CCID]&&c.TGID!==T).map(c=>({t:w.teams[c.TGID],sec:cc[c.CCID].JSCP})).sort((a,b)=>a.sec-b.sec);
  // scoring and standings for every team, from the real schedule
  w.sc={};for(const g of w.all){if(g.GSTA<2)continue;for(const[me,op,pf,pa]of[[g.GHTG,g.GATG,g.GHSC,g.GASC],[g.GATG,g.GHTG,g.GASC,g.GHSC]]){const s=w.sc[me]??={g:0,pf:0,pa:0,cw:0,cl:0};s.g++;s.pf+=pf;s.pa+=pa;const a=w.teams[me],b=w.teams[op];if(a&&b&&a.CGID===b.CGID&&g.SEWN<16)pf>pa?s.cw++:s.cl++}}
  const rankBy=f=>Object.keys(w.sc).filter(i=>w.teams[i]&&w.sc[i].g>1).sort((a,b)=>f(w.sc[b])-f(w.sc[a])).findIndex(i=>+i===T)+1;
  const me=w.sc[T];w.ppg=me?me.pf/me.g:0;w.papg=me?me.pa/me.g:0;w.ppgR=rankBy(s=>s.pf/s.g);w.papgR=rankBy(s=>-s.pa/s.g);
  const sts={};for(const p of w.roster)if(p.st)sts[p.st]=(sts[p.st]||0)+1;w.home=Object.entries(sts).sort((a,b)=>b[1]-a[1])[0]?.[0]||'';
  w.depth={};for(const r of R('DCHT').filter(r=>r.TGID===T).sort((a,b)=>a.ddep-b.ddep))if(w.P[r.PGID])(w.depth[POS[r.PPOS]]??=[]).push(w.P[r.PGID]);
  // recruiting: board, top schools and class rankings are all from the save
  const rpr={};for(const r of R('RCPR'))rpr[r.PRSI]=r;const brd={};for(const r of R('RECB'))if(r.TGID===T)brd[r.PRSI]=r;const vis={};for(const r of R('RECV'))if(r.TGID===T)vis[r.PRSI]=r;
  const mk=r=>{const q=rpr[r.PRSI],b=brd[r.PRSI],sch=[];if(q)for(let i=1;i<=10;i++){const n=String(i).padStart(2,'0'),t=w.teams[q['PT'+n]];if(t&&q['PS'+n]>0)sch.push({t,s:q['PS'+n]})}
    return{id:r.PRSI,name:r.PFNA+' '+r.PLNA,first:r.PFNA,last:r.PLNA,pos:POS[r.PPOS]||'ATH',stars:r.RCCB,rk:r.RCRK,prk:r.RCPR,st:state(r.RCHD),h:r.PHGT,w:r.PWGT+160,stage:r.PSTG,sch,us:sch.findIndex(s=>s.t.TGID===T),to:q&&w.teams[q.PTCM]||null,pts:b?b.PPSL:0,ord:b?b.PROR:99,visit:vis[r.PRSI]?.RCWK||0}};
  const rc=R('RCPT');w.board=rc.filter(r=>brd[r.PRSI]||com[r.PRSI]===T).map(mk).sort((a,b)=>a.ord-b.ord);w.rec={};for(const r of w.board)w.rec[r.id]=r;
  w.prospects=rc.filter(r=>com[r.PRSI]===1023&&r.RCRK<=400).map(mk).sort((a,b)=>a.rk-b.rk);
  w.classes=R('RCTC').filter(r=>r.RCTC>0&&w.teams[r.TGID]).map(r=>({t:w.teams[r.TGID],pts:r.RVRP,n:r.RCTC,s5:r.RC5S,s4:r.RC4S,s3:r.RC3S})).sort((a,b)=>b.pts-a.pts);w.classR=w.classes.findIndex(c=>c.t.TGID===T)+1;
  w.natl=k=>Object.values(w.P).filter(p=>p.car[w.yi]?.o).map(p=>[p,p.car[w.yi].o[k]]).sort((a,b)=>b[1]-a[1]).slice(0,5);
  w.bestOf=id=>Object.values(w.P).filter(p=>p.team===id).sort((a,b)=>b.ovr-a.ovr);
  return extend(R,w);
}
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return(h^h>>>13)>>>0};
const pick=(a,s)=>a[hash(s)%a.length];
const pl=(n,s,p)=>n+' '+(n===1?s:p||s+'s');
const listy=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const poss=n=>n+(/s$/.test(n)?"'":"'s");
const rk=t=>t.TCRK>0&&t.TCRK<=25?'#'+t.TCRK+' ':'';
const rec=t=>t.TSWI+'-'+t.TSLO;
const T=()=>W.t.TGID;
let W=null,S=null;
const coachName=()=>W.me?W.P[W.me.id].name:S.name||(W.coach.CFNM+' '+W.coach.CLNM).trim();
const coachLast=()=>coachName().split(' ').at(-1);
const bump=fx=>{for(const k in fx)if(k in S.m)S.m[k]=Math.max(0,Math.min(100,S.m[k]+fx[k]*.6))};
/* ---------- game analysis ---------- */
function oline(l){const a=[];if(l.pa>4)a.push(`${l.pc}-of-${l.pa} for ${l.py} yards`+(l.pt?`, ${pl(l.pt,'touchdown')}`:'')+(l.pi?`, ${pl(l.pi,'interception')}`:''));
  if(l.ra>2&&(l.pa<5||l.ry>39))a.push(`${pl(l.ra,'carry','carries')} for ${l.ry} yards`+(l.rt?` and ${pl(l.rt,'score')}`:''));
  if(l.c>0)a.push(`${pl(l.c,'catch','catches')} for ${l.cy} yards`+(l.ct?` and ${pl(l.ct,'touchdown')}`:''));return a.join('; ')}
function dline(l){const a=[];if(l.in)a.push(pl(l.in,'interception'));if(l.sk)a.push(l.sk===.5?'half a sack':pl(l.sk,'sack'));if(l.tk)a.push(pl(l.tk,'tackle'));if(l.ff)a.push(pl(l.ff,'forced fumble'));if(l.it)a.push(pl(l.it,'defensive touchdown'));return listy(a)}
const os=l=>(l.py/25+l.pt*4-l.pi*3)*.85+(l.ry+l.cy)/10+(l.rt+l.ct)*6-l.rf*2;
const ds=l=>l.in*6+l.sk*4+l.it*7+l.ff*3+l.tk*.7+l.tfl;
function facts(g){
  if(g.f)return g.f;const f=g.f={};const mine=g.off.filter(l=>l.p.team===T()),opp=g.off.filter(l=>l.p.team===g.opp.TGID);
  f.o=mine.sort((a,b)=>os(b)-os(a));f.d=g.def.filter(l=>l.p.team===T()).sort((a,b)=>ds(b)-ds(a));f.x=opp.sort((a,b)=>os(b)-os(a));
  f.qb=mine.filter(l=>l.pa>4).sort((a,b)=>b.pa-a.pa)[0];f.to=mine.reduce((s,l)=>s+l.pi+l.rf,0);
  f.rush=mine.reduce((s,l)=>s+l.ry,0);f.allow=opp.reduce((s,l)=>s+l.py+l.ry,0);
  if(g.q){const h=[g.q[0][0]+g.q[1][0],g.q[0][1]+g.q[1][1]];f.half=h;f.comeback=g.win&&h[0]<h[1];f.blown=!g.win&&h[0]>h[1]}
  return f}
const played=(g)=>`${g.win?'beat':'lost to'} ${g.opp.TDNA} ${Math.max(g.us,g.them)}-${Math.min(g.us,g.them)}`;
const place=g=>g.bowl||(g.home?'at home':'on the road');
/* ---------- player profiles: ratings/stats real, personality invented but permanent ---------- */
const PERS=[['Film-room obsessive','Usually has the opponent’s third-down calls memorized by Tuesday.','“I like knowing the answer before the question gets asked.”'],
['Quiet professional','Coaches say he has spoken up twice in team meetings. Both times the room stopped.','“I’d rather you watched the tape.”'],
['Loudest man on the bus','Runs the locker-room speaker and takes no requests.','“If we’re not having fun, why are we up at five?”'],
['Chip on the shoulder','Keeps a list of every school that didn’t call.','“They had their chance to have me.”'],
['Natural captain','Younger players get texts from him the night before games.','“Nobody on this team eats alone.”'],
['Big-game type','Yawns through practice stretches, comes alive when the lights do.','“Give me the one everybody’s watching.”'],
['Old soul','Drives a truck older than he is and fixes it himself.','“My grandfather would call this a pretty good job.”'],
['Relentless worker','Equipment staff have asked him to go home. More than once.','“I’m not the most talented. I’m the last one out.”'],
['Free spirit','Took up the ukulele during fall camp. Has not improved.','“It’s football. It’s supposed to be a game.”'],
['Perfectionist','Will bring up the one bad snap from a forty-point win.','“We left some out there.”'],
['Family first','Calls home before every kickoff and after every whistle.','“My mom’s scouting report is tougher than Coach’s.”'],
['Class clown','Does an impression of the head coach that the head coach pretends not to know about.','“Coach laughed. He’ll deny it.”']];
const MAJ=['Business','Kinesiology','Criminal justice','Communications','Mechanical engineering','Psychology','Education','Finance','Computer science','History','Hospitality management','Biology'];
const BACK=['Played three sports in high school and still thinks he was best at baseball.','Was a late bloomer who grew four inches before his senior year of high school.','Grew up the youngest of four and says every backyard game was full contact.','His high school coach drove him to his first camp when the family car broke down.','Started out at a different position and only switched because of an injury ahead of him.','Learned the game from an older cousin who made him run every route twice.','Worked weekends with his uncle’s roofing crew until he left for college.','Was a team manager as a freshman in high school before he ever made the roster.','Moved schools twice growing up; football was how he made friends.','Is the first in his family to go to college, and has a countdown to graduation on his phone.'];
const pers=p=>PERS[hash(p.name+p.st+p.pos)%PERS.length];
function arc(p){const a=[];
  const sameLast=W.roster.filter(x=>x.last===p.last).length;const h=W.heis.indexOf(p);
  for(const x of W.awards)if(x.p===p)a.push(`Won the ${x.y} ${x.n} award.`);
  if(h===0)a.push('Leads the Heisman race.');else if(h>0)a.push(`Sits No. ${h+1} in the Heisman race.`);
  for(const x of W.aa[p.id]||[])a.push(x+', '+W.year+'.');
  const inj=W.inj.find(i=>i.p===p);if(inj)a.push(`On the injury list since week ${inj.wk} (listed at ${pl(inj.len,'week')}).`);
  if(p.yr===3)a.push(W.next?.bowl?'A senior with one game left in the uniform.':'In his final season.');
  const r=W.roster.indexOf(p);if(r===0)a.push('Highest-rated player on the roster.');
  const best=W.played.flatMap(g=>facts(g).o.filter(l=>l.p===p).map(l=>[g,l])).sort((x,y)=>os(y[1])-os(x[1]))[0];
  const bd=W.played.flatMap(g=>facts(g).d.filter(l=>l.p===p).map(l=>[g,l])).sort((x,y)=>ds(y[1])-ds(x[1]))[0];
  if(best&&os(best[1])>8)a.push(`Best game this season: ${oline(best[1])} vs. ${best[0].opp.TDNA}.`);
  else if(bd&&ds(bd[1])>5)a.push(`Best game this season: ${dline(bd[1])} vs. ${bd[0].opp.TDNA}.`);
  if(sameLast>2)a.push(`One of ${sameLast} players named ${p.last} on the roster.`);
  return a}
/* ---------- press conferences ---------- */
const REP=[['Dana Whitlock','the student paper'],['Marcus Oyelaran','the metro daily'],['Rick Delvecchio','drive-time radio'],['Priya Nair','a national site'],['Tom Hargrove','the wire'],['Kelsey Bright','local TV']];
const A=(t,fx,head,x)=>({t,fx,head,...x});
function ctx(){ // which press conference is available
  if(dayOne()&&!S.log.some(l=>l.k===introKey()))return{k:introKey(),type:'intro',g:{key:'intro',wk:W.last?.wk||0,opp:W.t},title:`Introductory press conference: ${W.t.TDNA}`};
  if(W.fresh)return null;const g=W.last;const done=k=>S.log.some(l=>l.k===k);
  if(g&&!done('post:'+g.key))return{k:'post:'+g.key,type:'post',g,title:`Postgame: ${W.t.TDNA} ${g.us}, ${g.opp.TDNA} ${g.them}`};
  const n=W.next;if(n&&(n.bowl||n.opp.TCRK<=25||n.wk===(W.games[0]||{}).wk)&&!done('pre:'+n.key))return{k:'pre:'+n.key,type:'pre',g:n,title:n.bowl?`Media day: ${n.bowl}`:`Weekly presser: ${n.opp.TDNA}`};
  return null}
function questions(c){if(c.type==='intro')return introQs();
  const Q=[],g=c.g,o=g.opp,us=W.t.TDNA,add=(s,q,a)=>Q.push({s:s+(hash(c.k+q)%10)/10,q,a});
  const lastProm=S.prom.filter(p=>p.res&&p.resKey===g.key);
  if(c.type==='post'){
    const f=facts(g),st=f.o[0],df=f.d[0],x=f.x[0];
    for(const p of lastProm){
      if(p.type==='guarantee')add(20,p.res==='kept'?`You told us you'd win this game, and you did. Were you ever worried about saying it out loud?`:`You guaranteed a win. You lost by ${-g.mar}. Do you regret it?`,p.res==='kept'?
        [A('I know my team. It was never a gamble.',{fans:5,media:2},'“I know my team”'),A('The players made me look smart. That’s all that was.',{locker:5,media:2},'Coach hands the credit to his players'),A('Write down whatever I say next, too.',{fans:6,media:-3,admin:-2},'Coach enjoys the last word')]:
        [A('Yes. I put a target on them, and that’s on me.',{locker:5,media:4,fans:-2},'Coach owns failed guarantee'),A('No. I’ll always believe in this team out loud.',{locker:4,fans:1,admin:-3},'No regrets over guarantee'),A('Next question.',{media:-7,fans:-3},'Coach shuts down guarantee talk')]);
      if(p.type==='callout'&&W.P[p.pid])add(19,p.res==='kept'?`You challenged ${p.pn} in here last time, and he answered with ${p.line}. Did the message land?`:`You challenged ${p.pn} last time, and it was another quiet day for him. What now?`,
        [A(`He did the work. I just said it out loud.`,{locker:4},`Coach backs ${p.pn}`),A('That’s the standard. I expect it every week.',{admin:3,locker:-2},'“That’s the standard”'),A('That conversation stays between him and me.',{locker:5,media:-3},'Coach keeps it in-house')]);
    }
    if(!g.win){if(g.bowl&&/National Championship/.test(g.bowl))add(21,'You came one game short of a title. What do you say to that locker room?',[A('That I’d take them over any team in the country.',{locker:8,fans:3},'“I’d take them over anyone”'),A('Remember how this feels in February.',{admin:4,locker:1},'“Remember how this feels”'),A('I don’t have the words yet.',{media:5,fans:3},'No words for coach after title loss')]);
      add(12,`${o.TDNA} beat you ${g.them}-${g.us}. What went wrong?`,[A('I didn’t have them ready. Start with me.',{locker:7,media:4,admin:-2},'Coach takes the blame'),A('We didn’t execute. Simple as that.',{locker:-6,media:1},'Coach points to execution'),A('Give them credit. They were better today.',{media:4,fans:-3},`Coach tips cap to ${o.TDNA}`)]);
      if(f.blown)add(11,`You led ${f.half[0]}-${f.half[1]} at halftime. What changed?`,[A('They adjusted and I didn’t adjust back.',{media:4,locker:4,admin:-3},'Coach: I was out-adjusted'),A('We got tired. We’ll fix that in the weight room.',{locker:-3,admin:2},'Coach questions conditioning'),A('We stopped playing and started protecting.',{media:2,fans:1},'“We started protecting it”')])
    }else if(g.mar<=7)add(11,`A ${g.mar}-point win over ${o.TDNA}. Are you relieved or concerned?`,[A('Relieved. Good teams win ugly ones.',{fans:3,locker:3},'“Good teams win ugly ones”'),A('Concerned. That won’t be good enough much longer.',{admin:3,locker:-3,media:3},'Coach sounds alarm after close win'),A('Neither. We won. Check the standings.',{fans:4,media:-4},'“Check the standings”')]);
    else if(g.mar>=28)add(10,`${g.us} points and a ${g.mar}-point margin. Did you think about calling it off sooner?`,[A('Our twos and threes practice all week. They earned those snaps.',{locker:5,media:1},'Coach defends late scoring'),A(`${o.TDNA} plays hard. I have nothing but respect for that staff.`,{media:5,admin:2,fans:-1},'Coach takes the high road'),A('It’s not my job to stop my own offense.',{fans:6,media:-4,admin:-2},'“Not my job to stop my own offense”')]);
    else add(8,`You controlled ${o.TDNA} by ${g.mar}. What did you like most?`,[A('How boring it was. That’s maturity.',{admin:3,media:3},'Coach loves “boring” win'),A('The effort. Nobody on that sideline sat down.',{locker:5},'Coach praises sideline energy'),A('I’ll like it more when I’ve seen the film.',{media:1,locker:-1,admin:2},'Coach reserves judgment')]);
    if(g.win&&g.bowl&&/National Championship/.test(g.bowl))add(21,`${us} is the national champion. Say it out loud. How does it sound?`,[A('Like something I’ll be hearing in my sleep.',{media:5,fans:6},'National champions'),A('Like it belongs to those players, not me.',{locker:8,media:3},'Coach gives title to his players'),A('Like the first one.',{fans:9,admin:3,media:-1},'“Like the first one”')]);
    if(f.comeback)add(10,`You trailed ${f.half[1]}-${f.half[0]} at the half. What did you say in there?`,[A('Nothing. The seniors had already said it.',{locker:7},'Seniors led halftime talk'),A('Some things I can’t repeat in front of a microphone.',{fans:5,media:3},'Coach keeps halftime speech off the record'),A('We changed two calls. That’s all it was.',{media:3,admin:2},'Two calls flipped the game')]);
    if(st&&os(st)>13)add(9.5,`${st.p.name}: ${oline(st)}. Where does that rank among performances you’ve coached?`,[A(`Near the top. ${st.p.first} is as good as anyone in the country.`,{locker:3,fans:4},`Coach: ${st.p.last} “as good as anyone”`,{prom:{type:'praise',pid:st.p.id,pn:st.p.name}}),A('Ask the offensive line. They’re who made it possible.',{locker:6,fans:-1},'Coach redirects praise to the line'),A('It was good. There were a few he’ll want back.',{admin:2,locker:-3},`Coach wants more from ${st.p.last}`,{prom:{type:'callout',pid:st.p.id,pn:st.p.name}})]);
    if(df&&(df.in>1||df.sk>=2||df.it))add(9,`${df.p.name} had ${dline(df)}. Is he getting enough national attention?`,[A('No. Vote for him.',{fans:4,locker:4},`Coach campaigns for ${df.p.last}`),A('He doesn’t care, so I don’t either.',{locker:3,media:-1},`${df.p.last} “doesn’t care” about hype`),A('Eleven guys got him those plays.',{locker:4},'Coach spreads the credit')]);
    if(x&&g.them>=21&&W.role!=='OC')add(8.7,`${x.p.name} put up ${oline(x)} against you. Does the defense worry you?`,[A('He’s a good player. We’ll see good players.',{media:3,locker:2},`Coach credits ${x.p.last}`),A('Yes. We’ve had this talk, and we’ll have it again tomorrow.',{locker:-5,admin:3,media:3},'Coach puts defense on notice'),A('The scoreboard says it was enough.',g.win?{fans:3,media:-3}:{fans:-6,media:-5},'Coach waves off defensive worries')]);
    if(f.to>=3&&W.role!=='DC')add(9,`${f.to} turnovers. Is that focus, or is it scheme?`,[A('It’s focus, and we’ll practice until it’s fixed.',{admin:3,locker:-4},'Extra ball-security work coming'),A(W.role==='OC'?'I called some of those. Put them on me.':'We asked too much of them. That’s on the staff.',{locker:5,media:3},'Coach takes heat for turnovers'),A('It’s football. The ball isn’t round.',{fans:2,media:-1},'“The ball isn’t round”')]);
    if(g.win&&W.L===0&&W.W>=6&&(W.next||!g.bowl))add(9.2,`You’re ${W.W}-0. When do you let them talk about going unbeaten?`,[A('They can talk about it now. It’s real.',{locker:4,fans:5,admin:-1},`${W.W}-0 and not hiding from it`),A('The day after the last one.',{media:3,admin:3},'Perfect season off limits, coach says'),A('Which record? I only know who’s next.',{media:-1,locker:2},'Coach plays dumb on perfect record')]);
  }else{
    const best=W.bestOf(o.TGID)[0],mine=W.heis.find(p=>p.team===T());const big=g.bowl&&/National Championship/.test(g.bowl);
    if(big)add(15,`One game for the national championship. What does this mean for a program like ${us}?`,[A('It means we belonged the whole time.',{fans:7,locker:4},'“We belonged the whole time”'),A('Ask me after. Sixty minutes left.',{admin:3,media:1},'“Sixty minutes left”'),A(`It’s for everybody who wore this jersey when nobody watched.`,{fans:6,admin:4,media:3},'Coach dedicates title game to former players')]);
    add(12,`${rk(o)}${o.TDNA} is ${rec(o)}. Do you win this game?`,[A('Yes. Print it.',{fans:9,locker:4,admin:-4,media:4},`Coach guarantees win over ${o.TDNA}`,{prom:{type:'guarantee'}}),A('If we play our game, we’ll be hard to beat.',{media:1,locker:2},'Coach confident, careful'),A('They’re the best team we’ll have seen. We’ll need everything.',{media:3,admin:2,fans:-2},`Coach talks up ${o.TDNA}`)]);
    if(best)add(10,`How do you handle ${best.name}, their ${PWORD[best.pos]}?`,[A('You don’t stop him. You make him work for it.',{media:3},`Plan for ${best.last}: make him work`),A('He’s going to have to handle us.',{fans:5,locker:4,media:1},`Coach fires back about ${best.last}`),A('Nice try. Not telling you.',{media:2,fans:1},'Coach guards the game plan')]);
    const sc=W.played.filter(x=>x.win).sort((a,b)=>a.mar-b.mar)[0];
    if(sc&&sc.mar<=10&&W.L===0)add(11,`Back in week ${sc.wk} you only beat ${sc.opp.TDNA} ${sc.us}-${sc.them}. Is that team still in there somewhere?`,[A('That game made this season. We needed the scare.',{locker:4,media:4},`Coach: ${sc.opp.TDNA} scare made us`),A('That was a different team. Watch the tape since.',{fans:3,locker:3},'“That was a different team”'),A('Every team has that game in them. We respect that.',{admin:3,media:2},'Coach warns against comfort')]);
    if(mine)add(10.5,W.heis[0]===mine?`${mine.name} leads the Heisman race. Is he a distraction or a weapon right now?`:`${mine.name} is in the Heisman picture. Has he earned it?`,[A(`He’s earned all of it. Best player in America.`,{locker:3,fans:5},`Coach: ${mine.last} is best in America`,{prom:{type:'praise',pid:mine.id,pn:mine.name}}),A(`${mine.first} would trade it for this game tomorrow.`,{locker:5,media:3},`${mine.last} would trade trophy for win`),A('Trophies are for January. He’s got work to do.',{admin:2,locker:-2},`Coach challenges ${mine.last}`,{prom:{type:'callout',pid:mine.id,pn:mine.name}})]);
    const out=W.inj.find(i=>i.p.ovr>=78);if(out)add(10.2,`What’s the latest on ${out.p.name}?`,[A('He’ll be with us either way. He’s part of this.',{locker:6},`${out.p.last} will travel, coach says`),A('Day to day. That’s all you’re getting.',{media:-3},`Coach guarded on ${out.p.last}`),A('We have a next man. That’s why you recruit.',{admin:3,locker:-3},'“Next man up”')]);
    const sen=W.roster.filter(p=>p.yr===3).length;if(g.bowl)add(9.6,`Your ${sen} seniors play their last game. What do you tell them?`,[A('Thank you. And then we go to work.',{locker:6,fans:2},'Coach’s message to seniors: thank you'),A('That nobody remembers second place.',{fans:3,locker:-2,media:1},'“Nobody remembers second place”'),A('That’s for the locker room.',{locker:5,media:-3},'Coach keeps senior message private')]);
  }
  if(W.first){const hc=W.role==='HC';
    if(c.type==='pre'&&!W.played.length)add(13,`Your first game at ${us}. What do you want people to see?`,[A('A team that plays hard for each other. Everything else comes later.',{locker:6,media:2},'“Hard for each other” is the goal'),A('A win. Let’s not make it complicated.',{fans:6,media:2},'“A win. Let’s not complicate it”'),A('Fewer mistakes than nerves.',{media:5,admin:1},'New coach admits to a few nerves')]);
    if(c.type==='post'&&g.win&&W.W===1)add(14,hc?`Your first win at ${us}. Who gets the game ball?`:`Your first win on this staff. How does it feel?`,[A('The seniors. They waited longer than I did.',{locker:9,fans:3},'First game ball goes to the seniors'),A('The fans. That place was loud.',{fans:8},'Coach dedicates first win to fans'),A('I’m keeping it. Kidding. Mostly.',{media:6,fans:3},'New coach enjoys his first win')]);
    if(c.type==='post'&&!g.win&&W.W===0)add(13,`Still looking for the first win at ${us}. How do you keep them believing?`,[A('I show them what’s getting better. There’s plenty.',{locker:6,media:2},'Coach sees progress behind the losses'),A('By being the same person every day.',{locker:4,admin:3},'“Same person every day”'),A('It’s year one. We knew this would take work.',{fans:-2,admin:2,media:2},'Coach asks for patience')])}
  if(W.role!=='HC'){if(W.W>=8||W.job.JSCP>=90)add(c.type==='pre'?11.2:9.1,W.role==='OC'?`Your offense is scoring ${W.ppg.toFixed(1)} a game, No. ${W.ppgR} in the country. Are you ready to run your own program?`:`Your defense is allowing ${W.papg.toFixed(1)} a game, No. ${W.papgR} in the country. Are you ready to run your own program?`,
    [A('I’m ready. When the right one calls, I’ll answer.',{media:6,fans:-4,admin:-4},'“I’m ready” to be a head coach'),A(`I have a job. I’m going to finish it here.`,{admin:7,fans:6,locker:5},`Coordinator commits to finishing at ${us}`,{prom:{type:'stay',tg:T(),tn:us}}),A('Ask my players if they’re ready. That’s who matters.',{locker:5,media:1},'Coordinator turns job talk to players')])}
  else if(W.W>=9&&W.L<=2)add(c.type==='pre'?10.8:7.5,`Bigger programs are going to call you. Are you staying at ${us}?`,[A('I’m not going anywhere. You can write that.',{admin:8,fans:8,locker:5},`Coach commits to ${us}`,{prom:{type:'stay',tg:T(),tn:us}}),A('I’m focused on this team. That’s my answer.',{media:-2,admin:-2},'Coach sidesteps job talk'),A('I’d be lying if I said I never listen.',{media:5,fans:-8,admin:-6,locker:-4},'Coach leaves door open')]);
  if(S.m.media<35)add(9.9,'You’ve been short with us lately. Is there a problem?',[A('No. That’s fair, and I’ll do better.',{media:9},'Coach clears the air with media'),A('Ask better questions.',{media:-8,fans:3},'“Ask better questions”'),A('I’m saving my energy for the players.',{locker:3,media:-1},'Coach: energy goes to players')]);
  const sw=c.type==='post'&&Math.abs(g.mar)<=10&&swing(g)?.go;
  if(sw&&sw.us&&sw.p)add(8.5,`${sw.p.name}’s ${sw.yd?sw.yd+'-yard ':''}${sw.ty===5?'field goal':'score'} ${when(sw)} put you ahead for good. What did you see on that play?`,[A(`${sw.p.first} made it work. The call was nothing special.`,{locker:4,media:1},`Coach credits ${sw.p.last} for the winner`),A('We practiced that exact look all week.',{media:3,fans:2},'Preparation pays off, coach says'),A('I saw a game we should have put away much earlier.',{locker:-3,fans:1,admin:2},'Coach unhappy it came down to one play')]);
  return Q.sort((a,b)=>b.s-a.s).slice(0,4)}
function reconcile(){
  const g=W.last;if(W.rank&&g)S.ranks[g.key]??=W.rank;
  for(const p of S.prom){if(p.res)continue;
    if(p.type==='stay'){if(p.tg!==T()){p.res='broken';bump({media:-8,fans:-5});p.at=W.year}continue}
    const after=W.played.find(x=>x.key===p.key)||(p.after?W.played[W.played.findIndex(x=>x.key===p.after)+1||1e3]:null);
    if(!after)continue;
    p.resKey=after.key;p.wk=after.wk;
    if(p.type==='guarantee'){p.res=after.win?'kept':'broken';bump(after.win?{fans:8,media:3}:{fans:-10,media:-3,admin:-4})}
    else{const l=facts(after).o.find(x=>x.p.id===p.pid),d=facts(after).d.find(x=>x.p.id===p.pid);p.line=l&&oline(l)||d&&dline(d)||'';p.res=(l&&os(l)>12)||(d&&ds(d)>6)?'kept':'broken';bump(p.res==='kept'?{locker:3}:{locker:-2})}
  }}
/* ---------- newsroom ---------- */
function feed(){
  const F=[],us=W.t.TDNA,add=(o,h,b,m,real)=>F.push({o,h,b,m,real});const g=W.last,n=W.next;
  if(dayOne())dayNews(add);
  if(n&&n.bowl){const o=n.opp,b=W.bestOf(o.TGID)[0];add(1000,/National Championship/.test(n.bowl)?`One win from everything`:`${us} draws ${o.TDNA} in the ${n.bowl}`,
    `${rk(W.t)}${us} (${W.W}-${W.L}) meets ${rk(o)}${o.TDNA} (${rec(o)}) in the ${n.bowl}. ${W.L===0?`The ${W.t.TMNA} have not lost all year, and only the ${o.TMNA} are left to change that.`:`It has taken ${W.played.length} games to get here.`}${b?` The problem to solve is ${PWORD[b.pos]} ${b.name}, rated ${b.ovr}.`:''}`,n.bowl)}
  else if(n){add(900,`Next up: ${rk(n.opp)}${n.opp.TDNA}`,`${us} plays ${n.home?'host to':'at'} ${n.opp.TDNA} (${rec(n.opp)}) in week ${n.wk}.`,`Week ${n.wk} preview`)}
  for(const l of S.log.filter(logHere).slice(-6)){const top=l.a.slice().sort((a,b)=>b.big-a.big)[0];if(top&&l.type==='intro')add(dayOne()?1100:4,top.head,`${l.coach} met the media for the first time at ${us}. Asked: “${top.q}” The answer: “${top.t}”`,'New era');else if(top)add(l.type==='pre'?(n&&n.opp.TDNA===l.opp?950:l.wk*10-2):l.wk*10+8,top.head,`${l.coach} met the media${l.type==='pre'?` ahead of ${l.opp}`:` after ${l.opp}`}. Asked: “${top.q}” The answer: “${top.t}”`,'Press conference')}
  for(const p of S.prom)if(p.res&&!(p.old&&p.type!=='stay')&&(p.type==='stay'?p.at===W.year:!p.resKey||p.resKey.startsWith(W.year+'-'))){
    if(p.type==='guarantee')add(p.wk*10+9,p.res==='kept'?'Called it':'The guarantee that wasn’t',p.res==='kept'?`${coachLast()} said ${us} would beat ${p.opp}. ${us} beat ${p.opp}. The replay has been on a loop around campus since.`:`${coachLast()} guaranteed a win over ${p.opp}. The scoreboard disagreed, and fans have not let it go.`,'Consequences');
    if(p.type==='callout')add(p.wk*10+7,p.res==='kept'?`${p.pn} answers the challenge`:`${p.pn} still searching`,p.res==='kept'?`Called out by his coach, ${p.pn} responded with ${p.line}.`:`Challenged publicly by ${coachLast()}, ${p.pn} had a quiet game. The locker room noticed both things.`,'Consequences');
    if(p.type==='stay')add(990,`“I’m not going anywhere”`,`That is what ${coachLast()} told ${p.tn}. He now coaches ${us}.`.replace('He now coaches','The job title now says'),'Consequences')}
  if(!W.fresh)W.played.forEach((g,i)=>{const f=facts(g),st=f.o[0],d=f.d[0],o=g.opp;const prev=W.played[i-1];
    const wins=W.played.slice(0,i+1).filter(x=>x.win).length,ls=i+1-wins,k=g.key;
    let h;if(g.bowl&&/National Championship/.test(g.bowl))h=g.win?`${us} is the national champion`:`One game short: ${o.TDNA} takes the title`;else if(!g.win)h=pick([`${o.TDNA} stops ${us}`,`${us} falls to ${o.TDNA}`,`Long ride home for the ${W.t.TMNA}`],k);
    else if(f.comeback)h=pick([`${us} digs out against ${o.TDNA}`,`Second-half surge sinks ${o.TDNA}`],k);
    else if(g.mar<=7)h=pick([`${us} survives ${o.TDNA}`,`Too close: ${us} holds off ${o.TDNA}`],k);
    else if(st&&st.pt>=5)h=`${st.p.last} throws ${st.pt} touchdowns, buries ${o.TDNA}`;
    else if(st&&st.cy>=150)h=pick([`${o.TDNA} has no answer for ${st.p.last}: ${st.cy} yards`,`${st.p.last} torches ${o.TDNA} for ${st.cy} yards`],st.p.name+st.cy);
    else if(st&&st.ry>=130)h=`${st.p.last} grinds out ${st.ry} on ${o.TDNA}`;
    else if(g.mar>=28)h=pick([`${us} rolls past ${o.TDNA}`,`No contest: ${us} flattens ${o.TDNA}`,`${o.TDNA} no match for the ${W.t.TMNA}`],k);
    else h=pick([`${us} handles ${o.TDNA}`,`${us} pulls away from ${o.TDNA}`,`Business as usual against ${o.TDNA}`],k);
    let b=`${us} ${played(g)} ${place(g)==='at home'||place(g)==='on the road'?place(g):'in the '+g.bowl} to ${g.win?'move':'fall'} to ${wins}-${ls}.`;
    if(st)b+=` ${st.p.name} finished ${st.pa>4?'':'with '}${oline(st)}.`;const s2=f.o.find(l=>l!==st&&os(l)>9);if(s2)b+=` ${s2.p.name} added ${oline(s2)}.`;
    if(d&&ds(d)>5)b+=` On defense, ${d.p.name} had ${dline(d)}.`;
    if(f.half&&(f.comeback||f.blown))b+=` It was ${f.half[0]}-${f.half[1]} at the half.`;
    if(g.mar<=10&&swingText(g))b+=' '+swingText(g);
    const a=prev&&S.ranks[prev.key],c=S.ranks[k];if(a&&c&&a!==c)b+=` ${us} moved from No. ${a} to No. ${c}.`;
    add(g.wk*10+5,h,b,`Week ${g.wk}`,1)});
  if(W.awards.length){const by={};for(const a of W.awards)(by[a.p.id]??=[]).push(a);for(const id in by){const p=W.P[id];add(800,`${p.name} wins the ${listy(by[id].map(a=>a.n))}`,`The ${YR[p.yr].toLowerCase()} ${PWORD[p.pos]} from ${p.st} ${W.heis[0]===p?'also leads the Heisman race. ':'takes home the hardware. '}${(o=>o?.saat>50?`He has thrown for ${o.saya.toLocaleString()} yards and ${pl(o.satd,'touchdown')} against ${pl(o.sain,'interception')}.`:o?.suat>50?`He has run for ${o.suya.toLocaleString()} yards and ${pl(o.sutd,'touchdown')}.`:o?.scca>20?`He has ${o.scca} catches for ${o.scya.toLocaleString()} yards and ${pl(o.sctd,'touchdown')}.`:'')(p.car[W.yi]?.o)}`,'Awards')}}
  const aa=W.roster.filter(p=>(W.aa[p.id]||[]).some(x=>/^All-America /.test(x)));if(aa.length)add(790,`${pl(aa.length,'All-American')} on one roster`,`${listy(aa.map(p=>p.name+' ('+p.pos+')'))} made this year’s All-America teams.`,'Honors',1);
  if(W.role!=='HC'&&W.played.length>3&&!W.fresh){const oc=W.role==='OC';add(780,oc?`The offense is averaging ${W.ppg.toFixed(1)} points. People are noticing who calls it.`:`Nobody is scoring on this defense. People are noticing who calls it.`,`${us} ranks No. ${oc?W.ppgR:W.papgR} nationally in scoring ${oc?'offense':'defense'}. The ${oc?'offensive':'defensive'} coordinator is ${coachName()}, and the schools with nervous head coaches start with ${listy(W.seats.slice(0,3).map(s=>s.t.TDNA))}.`,'Coaching carousel')}
  if(W.commits.length&&!dayOne()){const c=W.commits[0];add(700,`${pl(W.commits.length,'commitment')} in the next class`,`The headliner is ${c.name}, a ${c.stars}-star ${c.pos} from ${c.st} ranked No. ${c.rk} nationally. ${W.commits.filter(x=>x.stars>=4).length} of the group carry four stars or better.`,'Recruiting',1)}
  if(g)for(const x of F)if(x.o<700&&x.o>=g.wk*10&&x.o<g.wk*10+10)x.o+=g.bowl?900:700;
  return F.sort((a,b)=>b.o-a.o)}
