'use strict';
/* What every coach knows about his own roster: who he has, who is leaving, who might, and where that leaves a hole.
   Players, years, ratings and redshirts come from the save. The rules come from comparing one real save before and after an offseason:
   seniors are gone unless they redshirted this season, early pros are juniors and redshirt sophomores in the high 80s and up,
   and transfers are nearly always freshmen stuck well down the depth chart. "Might" is a guess, and coaches say it that way. */
const ROOM={QB:1,HB:1,WR:3,TE:1,OT:2,OG:2,C:1,DE:2,DT:2,LB:3,CB:2,S:2};
const leaves=x=>x.tag===3||x.tag===1||x.yr===3&&!x.sit;
const mayPro=x=>!W.me.hs&&x.team<600&&!leaves(x)&&x.ovr>=87&&(x.yr===2||x.yr===3||x.yr===1&&x.rs);
const RG=p=>p.pos==='FB'?'HB':grp(p.pos);
function squad(t){const M=W.squads??={};if(M[t.TGID])return M[t.TGID];const G={},all=W.bestOf(t.TGID);for(const g in ROOM)G[g]={g,n:ROOM[g],all:[]};for(const x of all)G[RG(x)]?.all.push(x);
  for(const g in G){const r=G[g],top=r.all[0];r.out=r.all.filter(leaves);r.back=r.all.filter(x=>!leaves(x));r.pro=r.back.filter(mayPro);
    r.port=W.me.hs&&t===W.t?[]:r.back.filter(x=>{const i=r.all.indexOf(x);return x.id!==W.me.id&&x.ovr>=66&&top.ovr-x.ovr>=4&&(x.yr===0?i>r.n:x.yr===1&&i>r.n+1)}).slice(0,1);
    const nx=Array.from({length:r.n},(_,i)=>r.back[i]?.ovr??58);r.next=nx.reduce((a,b)=>a+b,0)/r.n;r.now=Array.from({length:r.n},(_,i)=>r.all[i]?.ovr??58).reduce((a,b)=>a+b,0)/r.n}
  const L=Object.values(G),avg=L.reduce((s,r)=>s+r.next,0)/L.length;for(const r of L)r.need=avg-r.next+(r.now-r.next)*.5;
  return M[t.TGID]={G,need:L.slice().sort((a,b)=>b.need-a.need)}}
const fate=x=>leaves(x)?(x.tag===1?'Transferring':'Graduating'):mayPro(x)?'Could go pro':squad(W.teams[x.team]).G[RG(x)]?.port.includes(x)?'Could transfer':'Back';
const room=t=>squad(t).G[RG(me())]||{g:grp(me().pos),n:1,all:[],back:[],out:[],pro:[],port:[],next:58,now:58};
const gname=(g,many)=>(many?(GN[g]||'player')+'s':GN[g]||'player').replace('safetys','safeties'),nm=x=>x.id===W.me.id?'you':x.name,named=L=>L.filter(x=>x.last.length>1||x.id===W.me.id),few=(L,n=2)=>listy(named(L).slice(0,n).map(nm)),dots=s=>s.replace(/\.\.+/g,'.');
const holes=(t,n=2)=>squad(t).need.filter(r=>r.need>1).slice(0,n).map(r=>gname(r.g,ROOM[r.g]>1));
// starters he is about to lose, best first
const losing=t=>Object.values(squad(t).G).flatMap(r=>r.all.slice(0,r.n).filter(leaves)).sort((a,b)=>b.ovr-a.ovr);
const pros=t=>Object.values(squad(t).G).flatMap(r=>r.pro).filter(x=>x.id!==W.me.id).sort((a,b)=>b.ovr-a.ovr);
const ports=t=>Object.values(squad(t).G).flatMap(r=>r.port).sort((a,b)=>b.ovr-a.ovr);
const needSays=t=>{const h=holes(t,3);return h.length?h.length>1?`${cap1(h[0])}, then ${listy(h.slice(1))}`:cap1(h[0]):'Nothing glaring'};
const cap1=s=>s[0].toUpperCase()+s.slice(1);

/* what they say about it. Position rooms first, because that is what a player asks about */
function roomSays(t){const r=room(t),n=gname(r.g),L=[];const o=r.out.filter(x=>r.all.indexOf(x)<=r.n);
  if(o.length)L.push(`We lose ${few(o)}.`);
  const b=r.back.filter(x=>x.id!==W.me.id);
  L.push(b.length?`${cap1(few(b))} ${Math.min(b.length,2)>1?'are':'is'} due back.`:`Nobody at ${n} is coming back.`);
  const p=r.pro.filter(x=>x.id!==W.me.id),q=r.port[0];if(p.length)L.push(`${p[0].last} could go pro early, and I won’t know until he tells me.`);else if(q)L.push(`I’d understand if ${q.last} looked around, because he’s buried right now.`);
  return dots(L.join(' '))}
function squadSays(t){const l=named(losing(t)),h=holes(t);return dots(`${l.length?`We lose ${pl(l.length,'starter')}, ${few(l)}${l.length>2?' among them':''}.`:'Every starter can come back.'} ${h.length?`That leaves work to do at ${listy(h)}.`:'I like where that leaves us.'}`)}
function leaveSays(t){const p=named(pros(t)),q=named(ports(t)),L=[];if(p.length)L.push(`${cap1(few(p))} ${Math.min(p.length,2)>1?'are':'is'} good enough to go pro early.`);if(q.length)L.push(`${q[0].name} is a freshman or close to it and not playing much. I’m keeping an eye on him.`.replace('a freshman or close to it',YR[q[0].yr].toLowerCase()==='freshman'?'a freshman':'a sophomore'));return L.length?dots(L.join(' '))+' That stays between us.':'I don’t see anybody leaving who isn’t graduating.'}
// the player told his own coach he is going
function leftBehind(){const p=me(),b=room(W.t).back.filter(x=>x.id!==p.id&&x.pos===p.pos),x=b[0],s=starts();
  return!x?`You’re the only ${gname(RG(p))} I had coming back.`:x.ovr>=p.ovr-3?`We still have ${x.name}, so I’m not panicking. I’d rather have both of you.`:s?`Behind you it’s ${x.name}, and he isn’t ready. You leaving puts us in a hole.`:`${x.name} is still here, but I had plans for you.`}
// everything an AI coach may say about a roster
function rosterBrief(t){const q=squad(t);return` Your roster (rating, year, what happens after this season; use only these names): ${Object.values(q.G).map(r=>`${r.g}: ${r.all.slice(0,r.n+2).map(x=>`${x.name} ${x.ovr} ${YR[x.yr].toLowerCase()}${x.id===W.me.id?' (the player you are texting)':''} ${fate(x).toLowerCase()}`).join(', ')||'nobody'}`).join('; ')}. Biggest needs next year: ${holes(t,3).join(', ')||'none'}. "Could" means unknown, so never state it as decided.`}
const roomTable=t=>{const L=room(t).all.slice(0,6);return L.length?`<details><summary>Their ${gname(room(t).g)} room</summary><table>${L.map(x=>`<tr><td>${esc(x.name)}<br><span class="sm mut">${x.rs?'Redshirt ':''}${x.rs?YR[x.yr].toLowerCase():YR[x.yr]}</span></td><td class="n">${x.ovr}</td><td class="n ${leaves(x)?'bad':fate(x)==='Back'?'good':'acc'}">${fate(x)}</td></tr>`).join('')}</table></details>`:''};
