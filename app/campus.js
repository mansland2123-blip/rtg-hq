'use strict';
/* Life away from football: classes, friends, free time and things that happen during the week.
   Teammates, games and opponents come from the save. Everything that happens here is RTG HQ's own and never touches the save.
   High school players are minors: school, family, friends and football only. */
RNAV.splice(4,0,['campus','Campus']);I.campus='M4 20V9l8-5 8 5v11M2 20h20M9 20v-6h6v6M12 9v.01';
const cam=()=>S.cam,hsk=()=>W.me.hs,FREE=3;
const CLS=[['English Comp','College Algebra','Intro to Psychology','World History'],['Statistics','Biology','Public Speaking','Film Studies'],['Business Law','Sports Management','Nutrition','American Literature'],['Marketing','Leadership','Sociology','Senior Project']],HCL=['Algebra II','English','Chemistry','U.S. History'];
const LET=n=>n>=93?'A':n>=90?'A-':n>=87?'B+':n>=83?'B':n>=80?'B-':n>=77?'C+':n>=73?'C':n>=70?'C-':n>=60?'D':'F',PTS={A:4,'A-':3.7,'B+':3.3,B:3,'B-':2.7,'C+':2.3,C:2,'C-':1.7,D:1,F:0};
const gpa=()=>{const c=cam().cls;return c.reduce((s,x)=>s+PTS[LET(x.g)],0)/c.length};
const cap=(v,a=0,b=100)=>Math.max(a,Math.min(b,v)),low=()=>cam().cls.reduce((a,b)=>b.g<a.g?b:a);
const pal=i=>cam().pals[i],PROLE=()=>[hsk()?'Best friend':'Roommate','Plays your position','In your classes'];
const bondWord=n=>n<35?'Teammates':n<55?'Friendly':n<78?'Good friends':'Like family';

/* friends are real players on his team. A roster spot can change hands, so the name has to match too */
function setPals(){const C=cam(),p=me(),ok=x=>x&&W.P[x.id]?.team===T()&&W.P[x.id].name===x.n,old=(C.pals||[]).map(x=>ok(x)?x:null),used=new Set([p.id,...old.filter(Boolean).map(x=>x.id)]);
  const near=W.roster.filter(x=>x.name.trim()&&x.last).sort((a,b)=>Math.abs(a.yr-p.yr)-Math.abs(b.yr-p.yr)||hash(W.me.key+a.id)-hash(W.me.key+b.id));
  const want=[x=>x.pos!==p.pos,x=>grp(x.pos)===grp(p.pos),()=>true];
  C.pals=want.map((f,i)=>{if(old[i])return old[i];const x=near.find(x=>!used.has(x.id)&&f(x))||near.find(x=>!used.has(x.id));if(!x)return null;used.add(x.id);return{id:x.id,n:x.name,f:x.first,l:x.last,b:i===0?48:36}}).filter(Boolean)}
function newClasses(){const C=cam(),p=me();C.cy=(hsk()?'h':'')+W.year;C.cls=(hsk()?HCL:CLS[p.yr]||CLS[0]).map(n=>({n,g:78+hash(W.me.key+n)%13}))}

/* ---------- things that happen. Each one needs a reason: a game, a friend, a class or the time of year ---------- */
const EV={
prof:{w:()=>W.last&&!W.last.win,t:()=>`Your ${low().n} teacher saw the game`,x:()=>`“Rough one against ${W.last.opp.TDNA},” they say in front of everybody. Then they ask if you did the reading.`,
  c:[['“I did. Try me.”',{cls:3,fans:1},'You got two out of three. The class was impressed anyway.'],['“I’ll have it done tomorrow.”',{cls:1},'They nodded. They will remember tomorrow.'],['“I had a long weekend.”',{cls:-4},'So did everybody else, apparently.']]},
walk:{w:()=>W.last?.win,t:()=>'Everybody wants to talk about the win',x:()=>`You’ve been stopped four times since lunch about ${W.last.us}-${W.last.them}. You have class in two minutes.`,
  c:[['Stop for every picture',{fans:7,cls:-3},'You were eleven minutes late. The pictures came out great.'],['Wave and keep walking',{cls:2,fans:1},'You made it with ten seconds to spare.'],['Bring them all to class with you',{fans:4,media:3,cls:-1},'Your teacher counted nine extra people in the room.','Fans follow {L} to class']]},
big:{w:()=>W.last&&sure(W.last)&&grade(W.last)===1,t:()=>'Somebody made a sign',x:()=>`There’s a bedsheet hanging in the hallway with your number on it, big enough to read from the street. Everything is spelled right.`,
  c:[['Sign it',{fans:7},'It’s going in a frame, they say.'],['Add your teammates’ numbers',{locker:7,fans:3},'It took a whole marker. The guys saw it before dinner.'],['Pretend you didn’t see it',{fans:-2,admin:2},'You saw it. Everybody saw you see it.']]},
rough:{w:()=>W.last&&sure(W.last)&&grade(W.last)===-1,t:()=>'Your phone won’t stop',x:()=>`People you’ve never met have a lot of thoughts about how you played against ${W.last.opp.TDNA}.`,
  c:[['Turn it off for two days',{nrg:14},'It turns out the world kept going.'],['Read every one',{nrg:-14,admin:2},'You read until two in the morning. None of it helped.'],['Hand it to {P0}',{pal:[0,8],nrg:6},'{P0} answered one with a picture of a sandwich. Nobody wrote back.']]},
noise:{w:()=>pal(0)&&!hsk(),t:()=>`${pal(0).f} can’t sleep`,x:()=>`It’s midnight. ${pal(0).n} is watching film with the sound on. There is no sound on film.`,
  c:[['Watch it with him',{pal:[0,9],admin:3,nrg:-9},'You both found something in the third quarter. You were both useless at breakfast.'],['Put a pillow over your head',{nrg:2,pal:[0,-2]},'It worked for about an hour.'],['Ask what’s really wrong',{pal:[0,14],nrg:-5},'He misses home. You talked until one.',,'home2']]},
home2:{q:1,w:()=>pal(0),t:()=>`${pal(0).f}’s family is in town`,x:()=>`They drove in to see him, and they heard you were the one who stayed up talking. They want to take you to dinner.`,
  c:[['Go to dinner',{pal:[0,14],nrg:9},'His grandmother sent you home with three containers. Everybody on your floor knows your name now.'],['Let them have the night together',{pal:[0,6],cls:2},'He saved you a plate anyway.']]},
ride:{w:()=>pal(0)&&hsk(),t:()=>`${pal(0).f} needs a ride`,x:()=>`${pal(0).n} missed the bus and has a makeup test in twenty minutes. Your ride is already outside.`,
  c:[['Go get him',{pal:[0,12],nrg:-3},'He passed. By one point. He wants it on the record that it still counts.'],['Quiz him over the phone',{pal:[0,7],cls:3},'You both learned what a covalent bond is.'],['Tell him good luck',{pal:[0,-5]},'He ran. He made it. He mentioned it twice.']]},
group:{w:()=>pal(2),t:()=>`Group project in ${cam().cls[1].n}`,x:()=>`You’re with ${pal(2).n} and two people who haven’t answered a message all week. It’s due Friday.`,
  c:[['Do most of it yourself',{cls:7,nrg:-12},'You got the grade. So did the other two.'],['Split it with {P2}',{cls:4,pal:[2,10],nrg:-5},'{P2} makes very good slides. Nobody saw that coming.'],['Hope for the best',{cls:-7},'The best did not happen.']]},
exam:{w:()=>(W.wkn>=6&&W.wkn<=8)||W.me.off,p:3,t:()=>`Big test in ${low().n}`,x:()=>`It’s your lowest class, and the test is worth a lot.${W.next?` You also have ${W.next.opp.TDNA} this week.`:''}`,
  c:[['Study every night',{cls:11,nrg:-14},'You walked out knowing you had it.'],['Study with {P2}',{cls:7,pal:[2,8],nrg:-7},'{P2} knew chapter four. You knew chapter five. Together you were one good student.'],['Trust what you know',{cls:-6,nrg:3},'You knew less than you thought.']]},
kids:{w:()=>1,t:()=>'The elementary school called',x:()=>`They want somebody from ${W.t.TDNA} to read to the second graders. The book is about a duck.`,
  c:[['Do it, with voices',{fans:9,media:4,nrg:-4},'The duck was a hit. One kid asked if you’re famous. Another asked if you’re the duck.','{L} reads to second graders'],['Bring {P1} with you',{fans:6,pal:[1,9],nrg:-4},'{P1} cried at the end. He says it was allergies.'],['Send a signed ball',{fans:3},'They put it next to the fish tank.']]},
jersey:{w:()=>W.next&&!W.next.home,t:()=>'You’re leaving town',x:()=>`The team travels to ${W.next.opp.TDNA} this week, and you’ll miss ${cam().cls[2].n}.`,
  c:[['Get the notes before you go',{cls:5,nrg:-3},'Your teacher wrote “thank you for asking” on the top page.'],['Borrow notes from {P2} after',{cls:1,pal:[2,5]},'{P2} takes notes in all capital letters. It feels like being yelled at.'],['Worry about it later',{cls:-5},'Later came very fast.']]},
teach:{w:()=>pal(1)&&(W.depth[me().pos]||[]).some(x=>x.id===pal(1).id),t:()=>`${pal(1).f} asks for help`,x:()=>`${pal(1).n} plays your position and wants to know how you read a defense. He’s also after your spot.`,
  c:[['Show him everything',{pal:[1,14],locker:7,admin:4},'He got better. So did you, explaining it.'],['Show him most of it',{pal:[1,5]},'He noticed.'],['“Ask Coach.”',{pal:[1,-9],locker:-4},'It got around the locker room by dinner.']]},
dinner:{w:()=>1,t:()=>'Team dinner has a problem',x:()=>`Somebody ate the food that was saved for the linemen. Nobody is admitting it. ${pal(1)?pal(1).f+' is looking at the ceiling.':''}`,
  c:[['Go get more for everybody',{locker:9,nrg:-4},'You are now the linemen’s favorite person.'],['Protect {P1}',{pal:[1,11],locker:-3},'He owes you one. He knows it.'],['Start an investigation',{locker:4,nrg:3},'There was a chart. There were witnesses. It was {P1}.']]},
game:{w:()=>W.wkn>=8,t:()=>`The volleyball team made the playoffs`,x:()=>'Their coach says they never get a crowd. The match is tonight.',
  c:[['Bring the whole team',{locker:6,fans:7,nrg:-5},'They won in five sets. You lost your voice.','{L} and teammates pack the gym'],['Go with {P0}',{pal:[0,8],fans:3},'{P0} does not know the rules, and yelled the entire time.'],['Stay in and study',{cls:4},'You could hear the gym from your desk.']]},
quiet:{w:()=>cam().nrg<40,p:4,t:()=>'You fell asleep in class',x:()=>`You woke up to the whole room looking at you. ${low().n} is not a good place to be caught.`,
  c:[['Apologize after class',{cls:3,nrg:3},'They asked if you’re okay. You said yes. They told you to sleep.'],['Go home and sleep',{nrg:20,cls:-3},'Eleven hours. You feel like a new person.'],['Act like you were thinking',{cls:-3,fans:2},'Nobody believed it. Two people clapped.']]},
mom:{w:()=>1,t:()=>'A box from home',x:()=>hsk()?'Your family mailed cookies, a card and a very old picture of you in a helmet that’s too big.':'There’s a box at the front desk. Cookies, socks, and a very old picture of you in a helmet that’s too big.',
  c:[['Call to say thanks',{nrg:12},'You were on the phone for an hour. It was mostly about the dog.'],['Share the cookies with the team',{locker:7,nrg:3},'They lasted four minutes.'],['Put the picture in your locker',{locker:4,nrg:5},'It’s the most popular thing in the room now.']]},
paper:{w:()=>1,t:()=>'The school paper wants an interview',x:()=>'It’s not about football. They want to know what you’d do with your life if football didn’t exist.',
  c:[['Answer honestly',{media:7,fans:4},'It was the most read story of the year. Your answer surprised people.','{L} talks about life without football'],['Make a joke of it',{fans:3,media:1},'You told them you’d be a duck. They printed it.'],['Say no thanks',{media:-4,nrg:2},'They ran an empty box with your name on it.']]},
laundry:{w:()=>1,t:()=>'Everything is pink',x:()=>'Somebody washed a red towel with the white practice shirts. Yours is the pinkest one.',
  c:[['Wear it to practice',{locker:9,fans:3},'By Thursday four other guys had asked for one.'],['Ask for a new one',{admin:1},'The equipment manager sighed for a very long time.'],['Find out who did it',{locker:3,nrg:-2},'It was a coach. You have decided to say nothing.']]},
birthday:{w:()=>pal(2),t:()=>`It’s ${pal(2).f}’s birthday`,x:()=>`${pal(2).n} hasn’t told anybody. You only know because it was on a class sheet.`,
  c:[['Get the team to sing',{pal:[2,13],locker:5},'Sixty people, one key each. {P2} hid under a table and loved it.'],['Leave a cupcake in his locker',{pal:[2,9]},'He asked everybody who did it. You shrugged.'],['Say happy birthday',{pal:[2,5]},'He was surprised anybody knew.']]},
oldqb:{w:()=>1,t:()=>'Somebody who used to wear your number',x:()=>`An old ${W.t.TDNA} player stops you outside practice. He wore No. ${me().no} a long time ago and wants to shake your hand.`,
  c:[['Ask for a story',{fans:5,admin:4},'You got one about a bus, a snowstorm and a very angry coach.'],['Invite him to meet the team',{locker:7,fans:4},'Nobody looked at a phone for forty minutes.','{L} brings an old player back to practice'],['Shake hands and get to class',{cls:2,fans:1},'He said he understood. He was late to everything too.']]},
rain:{w:()=>1,t:()=>'It has rained for three days',x:()=>'Practice is inside, the floor is slippery, and everybody is in a bad mood.',
  c:[['Start a kicking contest',{locker:8,nrg:-3},'A lineman won. He will never stop talking about it.'],['Use the time to study',{cls:6},'You got ahead for the first time all year.'],['Take a long nap',{nrg:15},'The rain made it perfect.']]},
speech:{w:()=>W.wkn>=2,t:()=>'You have to give a speech',x:()=>`Five minutes, in front of the class, on anything you want. You can play in front of a full stadium. This feels worse.`,
  c:[['Practice it on {P0}',{cls:7,pal:[0,6],nrg:-4},'{P0} clapped at the wrong part. It went great.'],['Make it up as you go',{cls:-3,fans:4},'It was about sandwiches. People liked it more than your teacher did.'],['Ask to go first',{cls:5,nrg:3},'It was over in five minutes, and you felt light all day.']]},
cook:{w:()=>pal(0),t:()=>`${pal(0).f} is cooking`,x:()=>'There is smoke. He says that’s normal.',
  c:[['Help him',{pal:[0,10],nrg:-2},'You saved half of it. The other half is now a story.'],['Eat it anyway',{pal:[0,12],nrg:-8},'You were brave. You were also up all night.'],['Order something',{pal:[0,2],nrg:4},'He ate more of it than you did.']]},
fresh:{w:()=>1,t:()=>'A teammate is thinking about quitting',x:()=>'He’s one of the young guys. He hasn’t played, he’s behind in school, and he’s sitting alone after practice.',
  c:[['Sit down with him',{locker:10,admin:4,nrg:-4},'You didn’t say much. He was at practice the next day.'],['Help him with his homework',{locker:7,cls:3,nrg:-4},'You both passed.'],['Tell a coach',{admin:5,locker:1},'Coach went and found him right away. That was the right call too.']]},
mascot:{w:()=>1,t:()=>'The mascot challenged you to a race',x:()=>`At the pep rally, in front of everybody. The ${W.t.TMNA} mascot is stretching.`,
  c:[['Win it',{fans:5},'Easy. A few little kids booed you.'],['Let the mascot win',{fans:9,media:3},'You fell down at the end. It was the loudest cheer all week.','Mascot beats {L} in a race'],['Send {P1}',{pal:[1,8],fans:4},'{P1} lost. For real. He wants a rematch.']]},
tired:{w:()=>W.wkn>=5,t:()=>'Everything hurts',x:()=>'It’s the middle of the season and you feel eighty years old. The trainer says ice bath.',
  c:[['Get in the ice bath',{nrg:14,admin:2},'You screamed. Everybody screams.'],['Get in with the linemen',{nrg:9,locker:8},'It was mostly linemen and very little water.'],['Say you’re fine',{nrg:-8,admin:1},'You walked down the stairs backwards all day.']]},
kidmail:{w:()=>W.played.length>1,t:()=>'You got a letter',x:()=>'It’s from an eight-year-old who plays your position. Half of it is a drawing of you. You have enormous hands.',
  c:[['Write back',{fans:7,nrg:3},'You told them to do their homework. You felt very old.'],['Hang it in your locker',{locker:4,fans:3},'The big hands are now a team joke.'],['Invite the family to a game',{fans:9,media:3},'They made a sign. It also has enormous hands.','{L} invites a young fan to a game']]},
alarm:{w:()=>1,t:()=>'You slept through your alarm',x:()=>'Class started nine minutes ago. It’s across campus. There’s a quiz.',
  c:[['Run',{cls:4,nrg:-6},'You made it for question three. You were still in slippers.'],['Email your teacher the truth',{cls:1},'They let you take it at lunch, because you were honest.'],['Go back to sleep',{nrg:12,cls:-6},'Best sleep of your life. Worst quiz.']]},
late:{w:()=>W.wkn>=9,t:()=>'The season is almost over',x:()=>`You’re walking home with ${pal(0)?pal(0).f:'a teammate'}, and it’s getting dark early. “This goes fast,” he says.`,
  c:[['“It really does.”',{pal:[0,9],nrg:3},'You took the long way back.'],['“Let’s make these last ones count.”',{pal:[0,6],admin:3},'He nodded. You could tell he meant it too.'],['“Good. My knees hurt.”',{pal:[0,8]},'He laughed so hard he had to stop walking.']]},
lost:{w:()=>!hsk()&&me().yr<2,t:()=>'Somebody is lost',x:()=>'A new student is standing outside with a map, nearly in tears. Their building is on the other side of campus. Yours is right here.',
  c:[['Walk them there',{fans:6,cls:-2,nrg:2},'You were late. They told everyone they know.'],['Draw them a better map',{fans:3},'It was not a better map, but they got there.']]},
rival:{w:()=>W.next&&W.next.opp.TCRK>0&&W.next.opp.TCRK<=25,p:2,t:()=>`Everybody is talking about ${W.next.opp.TDNA}`,x:()=>`No. ${W.next.opp.TCRK} is next. Even the person who makes your sandwich has a game plan.`,
  c:[['Hear the game plan',{fans:6},'It wasn’t bad. They want you to run more play action.'],['Keep your headphones on',{admin:4,nrg:4},'You heard nothing all week. It was wonderful.'],['Tell them you’ve got this',{fans:7,admin:-3},'It was on a T-shirt by Thursday.','{L}: “We’ve got this”']]},
port:{w:()=>inPortal()&&pal(0),p:9,t:()=>`${pal(0).f} heard about the portal`,x:()=>`He’s sitting on his bed when you walk in. “Were you going to tell me?”`,
  c:[['Tell him everything',{pal:[0,10]},'He listened. Then he asked if he gets your side of the room.'],['Say nothing’s decided',{pal:[0,-3]},'He nodded and turned the TV on.'],['Ask what he would do',{pal:[0,13],nrg:4},'“I’d go where I’d be happy,” he said. You talked for a long time.']]},
offer:{w:()=>hsk()&&W.me.sch?.length,t:()=>'College talk at dinner',x:()=>`Your family has ${W.me.sch[0].t.TDNA} written on a notepad on the kitchen table, with a list of questions under it. None of them are about football.`,
  c:[['Go through the list together',{nrg:8,cls:3},'You know what you want to study now. Mostly.'],['Ask what they really think',{nrg:12},'They want you to be happy. They also want you to be able to drive home.'],['“Can we talk about something else?”',{nrg:3},'You talked about the dog. It was nice.']]}
};
const fill=s=>s.replace(/\{P(\d)\}/g,(_,i)=>pal(+i)?.f||'a teammate').replace(/\{L\}/g,me().last),usesPal=c=>[c[0],c[2]].join().match(/\{P(\d)\}/g)||[];
const opts1=e=>e.c.map((c,i)=>[c,i]).filter(([c])=>(!c[1].pal||pal(c[1].pal[0]))&&usesPal(c).every(x=>pal(+x[2])));
function drawEvents(){const C=cam(),ok=k=>EV[k]&&EV[k].w()&&!C.seen[k],out=(C.due||[]).filter(ok).slice(0,1);C.due=[];
  const L=Object.keys(EV).filter(k=>!EV[k].q&&ok(k)&&!out.includes(k)).sort((a,b)=>(EV[b].p||0)-(EV[a].p||0)||hash(C.k+b+W.me.key)-hash(C.k+a+W.me.key));
  if(!L.length)L.push(...Object.keys(EV).filter(k=>!EV[k].q&&EV[k].w()&&C.n-C.seen[k]>8).sort((a,b)=>C.seen[a]-C.seen[b]).slice(0,1));
  const N=C.n%3===1?2:1;while(out.length<N&&L.length)out.push(L.shift());C.ev=out.map(k=>({k,t:EV[k].t(),x:EV[k].x()}));for(const k of out)C.seen[k]=C.n}

/* ---------- a new week ---------- */
function campusWeek(){const k=wkKey(),C=S.cam??={nrg:70,seen:{},log:[],n:0};
  if(C.t!==T()){C.t=T();if(C.k)C.ev=null}
  setPals();if(!C.cls||C.cy!==(hsk()?'h':'')+W.year)newClasses();if(C.k===k&&C.ev)return;
  if(C.k&&C.k!==k){ // last week only counts if he played it here
    if(C.did?.length){if(!C.did.some(d=>d.a==='study'))for(const c of C.cls)c.g=Math.min(c.g,Math.max(70,c.g-1.5));for(const p of C.pals)if(!C.did.some(d=>d.p===p.id))p.b=cap(p.b-1)}
    C.nrg=cap(C.nrg+(60-C.nrg)*.35)}
  C.k=k;C.did=[];C.n++;drawEvents();
  const H=myStaff()[0],p=me();if(H&&C.warn!==W.year&&gpa()<2.3){C.warn=W.year;say(coThread(H),`I got a call about your grades, ${p.first}. ${low().n} especially. Football is the reward. Fix it, and tell me if you need help.`)}}
function camFx(fx){const C=cam(),m={};for(const k in fx){if(k==='cls'){const c=low();c.g=cap(c.g+(fx.cls>0&&C.nrg<30?fx.cls/2:fx.cls))}else if(k==='nrg')C.nrg=cap(C.nrg+fx.nrg);else if(k==='pal'){const p=pal(fx.pal[0]);if(p)p.b=cap(p.b+fx.pal[1])}else m[k]=fx[k]}bump(m)}
function acts(){const C=cam(),L=[['study','Study',`${low().n} is your lowest class`,{cls:6,nrg:-6},['You finally get chapter three.','Two hours, no phone. A personal record.','The library closes earlier than you thought. You got most of it.']],
  ['film','Watch extra film',W.next?`Get ahead on ${W.next.opp.TDNA}`:'Look back at your season',{admin:6,nrg:-7},['You found something nobody mentioned in the meeting.','The coaches’ light was still on. They saw yours was too.','You know their third-down looks by heart now.']],
  ...C.pals.map((p,i)=>['pal'+i,`Hang out with ${p.f}`,`${PROLE()[i]}, ${bondWord(p.b).toLowerCase()}`,{pal:[i,10],locker:3,nrg:3},[`${p.f} is terrible at bowling. He says the same about you.`,`You two got food and talked about anything but football.`,`${p.f} taught you a card game. You are fairly sure he made up the rules.`,`You watched a movie. ${p.f} talked through all of it.`]]),
  ['rest','Get some rest','Your legs will thank you',{nrg:22},['Nine hours. Nobody woke you up.','You took a nap and woke up not knowing what day it was.','You did nothing at all. It was great.']],
  ['town','Help out in town',hsk()?'Coach the little league practice':'Run a clinic for local kids',{fans:7,media:2,nrg:-7},['A kid ran the wrong way and scored. You counted it.','You signed forty shoes. One was a dad’s work boot.','They asked if you’re coming back next week.']],
  hsk()?['home','Spend a night with family','No phones at the table',{nrg:12,cls:1},['Your turn to do the dishes. Being good at football didn’t change that.','You played cards. Your grandmother won everything.']]:['home','Call home','They like hearing from you',{nrg:12},['You got ten minutes of news about the neighbors.','They already knew the score. They wanted to hear it from you.']]];return L}
const fxWords=fx=>{const N={cls:'Grades',nrg:'Energy',admin:'Coaches',locker:'Teammates',fans:'Fans',media:'Media'},o=[];for(const k in fx)if(k==='pal'){const p=pal(fx.pal[0]);if(p)o.push([p.f,fx.pal[1]])}else o.push([N[k],fx[k]]);return o.map(([n,v])=>`<span class="${v>0?'good':'bad'}">${esc(n)} ${v>0?'up':'down'}</span>`).join(', ')};
function camDo(a){const C=cam(),x=acts().find(x=>x[0]===a);if(!x||C.did.length>=FREE)return;const i=/^pal(\d)/.exec(a);camFx(x[3]);C.did.push({a,l:x[1],r:x[4][(C.n+C.did.length+hash(a))%x[4].length],p:i?pal(+i[1]).id:0});persist();render()}
function camPick(k,i){const C=cam(),e=C.ev.find(e=>e.k===k),c=EV[k]?.c[i];if(!e||e.a!=null||!c)return;e.a=fill(c[0]);e.r=fill(c[2]);e.fx=fxWords(c[1]);camFx(c[1]);
  if(c[4])(C.due??=[]).push(c[4]);if(c[3]){C.log.push({y:W.year,w:W.wkn,hs:!!hsk(),h:fill(c[3]),b:`${e.x} ${e.r}`});C.log=C.log.slice(-20)}persist();render()}
const camOpen=()=>cam()?.ev?.filter(e=>e.a==null).length||0;

/* ---------- screen ---------- */
RV.campus=()=>{const C=cam(),left=FREE-C.did.length,best=C.pals.slice().sort((a,b)=>b.b-a.b)[0],g=gpa();
  return hd(hsk()?'School life':'Campus',`${W.me.off?'After the season':'This week'} at ${esc(W.t.TDNA)}`)+
  `<div class="kpi">${[['Grade average',g.toFixed(2),g>=3.5?'Honor roll':g>=2.3?'In good shape':'Coach is worried'],['Energy',Math.round(C.nrg),C.nrg<30?'Running on empty':C.nrg<60?'A little tired':'Feeling good'],['Free time',`${left} of ${FREE}`,left?'Blocks left this week':'Full week'],['Closest friend',best?esc(best.f):'Nobody yet',best?bondWord(best.b):'']].map(x=>`<div><span class="mut">${x[0]}</span><div class="big">${x[1]}</div><span class="sm mut">${x[2]}</span></div>`).join('')}</div>
  <div class="grid"><section>${C.ev.map(e=>`<div class="card"><h3>${esc(e.t)}</h3><p>${esc(e.x)}</p>${e.a!=null?`<p style="margin:0"><b>${esc(e.a)}</b><br>${esc(e.r)}</p><p class="sm" style="margin:8px 0 0">${e.fx}</p>`:opts1(EV[e.k]).map(([c,i])=>`<button class="ans" data-cev="${e.k}" data-i="${i}">${esc(fill(c[0]))}</button>`).join('')}</div>`).join('')}
  <div class="card"><h3>Your free time</h3>${C.did.map(d=>`<div class="todo done" style="cursor:default"><i class="tick">✓</i><span><b>${esc(d.l)}</b><span class="sm mut">${esc(d.r)}</span></span></div>`).join('')}${left?acts().filter(x=>!C.did.some(d=>d.a===x[0])).map(x=>`<button class="todo" data-cdo="${x[0]}"><span><b>${esc(x[1])}</b><span class="sm mut">${esc(x[2])}</span></span><span class="go sm">${fxWords(x[3])}</span></button>`).join(''):`<p class="mut" style="margin:12px 0 0">That’s your week. You get three more when the week moves on in your game.</p>`}</div></section>
  <aside><div class="card"><h3>Classes</h3>${C.cls.map(c=>meter(esc(c.n),c.g,LET(c.g))).join('')}</div><div class="card"><h3>Friends on the team</h3>${C.pals.map((p,i)=>`${meter(esc(p.n)+(W.P[p.id]?', '+W.P[p.id].pos:''),p.b,bondWord(p.b))}<p class="sm mut" style="margin:-6px 0 12px">${PROLE()[i]}</p>`).join('')}</div>
  <div class="card"><h3>How this works</h3><p>Your friends are real players on your team, and events react to your real games.</p><p class="mut" style="margin:0">Classes, grades, energy and everything that happens here are made up by RTG HQ. They don’t change your ratings or anything else in the game.</p></div></aside></div>`};
const campusCard=()=>{const C=cam(),n=camOpen(),l=FREE-(C?.did.length||0);return C&&(n||l)?`<div class="card"><h3>${hsk()?'At school':'Around campus'}</h3>${C.ev.filter(e=>e.a==null).map(e=>`<button class="todo" data-tab="campus"><span><b>${esc(e.t)}</b><span class="mut sm">Decide what to do</span></span><span class="go acc">Open</span></button>`).join('')}${l?`<button class="todo" data-tab="campus"><span><b>Plan your free time</b><span class="mut sm">${pl(l,'block')} left this week</span></span><span class="go acc">Open</span></button>`:''}</div>`:''};
document.addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d||!W?.me)return;if(d.cdo)camDo(d.cdo);else if(d.cev)camPick(d.cev,+d.i)});

/* ---------- it gets around: news, reporters and coaches ---------- */
const cf0=feed;feed=()=>{const F=cf0();if(!W.me||!cam())return F;for(const l of cam().log)if(l.y===W.year&&l.hs===!!hsk())F.push({o:l.w*10+708,h:l.h,b:l.b,m:hsk()?'School':'Campus'});return F.sort((a,b)=>b.o-a.o)};
const cq0=questions;questions=c=>{const Q=cq0(c);if(!W.me||!cam())return Q;const l=cam().log.at(-1);if(!l||l.q&&l.q!==c.k||l.y!==W.year||l.hs!==!!hsk()||W.wkn-l.w>1)return Q;l.q=c.k;const L=me().last;
  return[...Q.slice(0,3),{s:5,q:`We saw this away from football: “${l.h}.” What was that about?`,a:[A('It was the best part of my week.',{fans:5,media:2},`${L}: “The best part of my week”`),A('I’m a student too. People forget that.',{media:5,admin:2},`${L}: “I’m a student too”`),A('Can we talk about the game?',{admin:3,media:-3},`${L} steers it back to football`)]}]};
const cb0=rtgBrief;rtgBrief=()=>cb0()+(cam()?`\nAway from football (invented by the app, fine to mention): grade average ${gpa().toFixed(1)}, closest friend on the team ${cam().pals.slice().sort((a,b)=>b.b-a.b)[0]?.n||'nobody yet'}.`:'');
