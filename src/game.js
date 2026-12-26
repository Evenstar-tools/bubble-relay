(() => {
'use strict';
const {min,max,cos,sin,abs,hypot,PI,exp,sign,round}=Math;
const {c,sea,orb,vent,jelly,gauge,stream,oval,arc,fade}=window.deepArt;
const snd=window.seaSound, $=id=>document.getElementById(id), cv=$('water'), touch=matchMedia('(pointer:coarse)').matches;
const clamp=(v,lo=0,hi=1)=>min(hi,max(lo,v));
const smooth=v=>clamp(v)**2*(3-2*clamp(v));
const mix=(a,b,u)=>a+u*(b-a);
const store={
 read(k){try{return localStorage.getItem('dive.'+k)}catch{return null}},
 write(k,v){try{localStorage.setItem('dive.'+k,v)}catch{}}
};
function label(id,text){if($(id).textContent!==text)$(id).textContent=text}
function show(id,on){if($(id).hidden===!!on)$(id).hidden=!on}
function person(id,x,y){return {id,x,y,vx:0,vy:0,shift:0,dir:id?-1:1,reach:0,panic:0,aimX:id?-1:1,aimY:0,scale:1.12}}
const TOP=184, BASE=462, STEP=BASE-TOP, EDGE=141, LAST=5, SKY=164;
// A run owns its currents and jelly clocks. A retry only rewinds stageTime.
function chart(previous,random=Math.random){
  // Check both sides of the fork. Don't offer three dives almost in place or
  // a long zigzag just because a player picked the other vent.
  let best,cost=Infinity;
  for(let trial=0;trial<32;trial++){
    const route=drawCourse(previous,random);
    let penalty=0;
    for(const alternate of [false,true]){
      const xs=route.map(v=>alternate&&v.other?v.other:v.x);
      let travel=0;
      for(let i=1;i<xs.length;i++){
        travel+=abs(xs[i]-xs[i-1]);
        if(i<3)continue;
        const a=xs[i-2],b=xs[i-1],c=xs[i];
        penalty+=max(0,175-(max(a,b,c)-min(a,b,c)));
      }
      penalty+=max(0,1130-travel,travel-2240);
    }
    if(penalty<cost){best=route;cost=penalty}
    if(!cost)break;
  }
  return best
}
function drawCourse(previous,random){
  const between=(lo,hi)=>lo+(hi-lo)*random();
  const pick=list=>list[Math.floor(random()*list.length)];
  // Returning to the same bank is fine if the approach is different.
  const opening=pick([276,399,801,924].filter(x=>!previous||abs(x-previous[1].x)>113));
  const first=sign(opening-600),hook=random()<.39;
  const bank=hook?first:-first;
  const middle=hook?-first:random()<.65?first:-first;
  const cross=-middle;
  const end=random()<.71?middle:cross;
  const fork=pick([2,3,4].filter(i=>!previous?.[i].other));
  const phase=()=>between(0,2*PI);
  const swell=phase();
  // A bend takes you back through midwater. Carrying straight on can leave
  // the receiver a whole current-width short, even after a short descent.
  const levels=[
    {x:477,seconds:23,flow:0},
    {x:round(opening+between(-28,28)),seconds:19,flow:-first*round(between(108,154))},
    {x:600+bank*round(hook?between(50,103):between(187,324)),seconds:17,flow:-bank*round(between(201,246))},
    {x:600+middle*round(between(166,249)),seconds:16,flow:0,
      shift:phase(),cap:[[600,between(217,264),between(1.36,1.62),0]]},
    {x:600+cross*round(between(196,299)),seconds:16,flow:-cross*round(between(173,236)),
      shift:phase(),cap:[[600+cross*83,between(176,210),between(1.53,1.87),0]]},
    // One shared clock keeps a usable gap every swell, even on a slow descent.
    {x:600+end*round(end===cross?between(123,169):between(203,301)),seconds:17,flow:-end*round(between(194,234)),
      shift:swell,pulse:swell+between(2.7,3.65),cap:[[409,between(133,150),1.87,0],[791,between(133,150),1.87,PI]]}
  ];
  // Both vents share the visible current. Allow a full drift plus off-centre launches.
  const split=levels[fork];
  split.other=600-sign(split.x-600)*round(split.flow?between(127,176):between(164,245));
  if(fork===4)split.cap=[[600,241,1.57,0]];
  return levels
}
let path,queuedUntil=-1,previousBest=0;
let splits=[],bestSplits=[];
let surge=false,beatIn=0,beatAge=2,wake=[];
const BUFFER=.16;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode='title',duo=false,quiet=store.read('silent')==='1',t=0,last=0,session=0;
let ds,level,lead,air,phase,stageTime,pan,bubble,ventX,drift,fresh,warm,recover,notice='',noticeFor=0,waitFor=0,complete=0,retries=0,stageMiss=0,perfect=0,checkpoint,arrival;
let sparks=[],rings=[],held=new Set(),pointers=new Map(),menuInfo=false;
const yTop=()=>TOP+STEP*level;
const yLow=()=>BASE+STEP*level;
const active=()=>phase==='flight'?1-lead:lead;
const pressure=()=>clamp(1-air/5.8);
const text=diveCopy;
const keyInfo=()=>duo?(touch?text.touchDuo:text.duoHelp):touch?text.touchHelp:text.soloHelp;
if(touch)$('bay').classList.add('touch');
function introInfo(two=false){
  menuInfo=two;
  label('keys',two?(touch?text.touchDuo:text.duoKeys):(touch?text.touchKeys:text.soloKeys))
}
introInfo();
for(const id of ['one','two']){
  for(const ev of ['pointerenter','focus'])$(id).addEventListener(ev,()=>introInfo(id==='two'));
  $('two').onpointerleave=()=>introInfo();
}
function soundUI(){
  if(!snd.available){show('sound',false);return}
  snd.mute(quiet);$('sound').classList.toggle('off',quiet);
  const str=quiet?text.unmute:text.mute;
  $('sound').title=str;$('sound').setAttribute('aria-label',str);
}
soundUI();
function unlock(){snd.unlock()}
function clean(){held.clear();pointers.clear();queuedUntil=-1}
function handOver(){
  if(duo)return;
  for(const control of pointers.values()){
    control.id=active();
    control.orig=ds[active()].x;
    control.start=control.last;
    control.goal=control.orig;
    control.drag=true;
    control.brake=phase==='ready'?stageTime+.18:0;
  }
}
function resetLevel(){
  queuedUntil=-1;
  if(!level)surge=false;
  beatIn=0;beatAge=2;wake=[];
  ds=checkpoint.map(d=>person(d.id,d.x,d.y));
  lead=level%2;
  phase=level?'sink':'ready';
  bubble=null;stageTime=0;warm=0;recover=0;noticeFor=0;notice='';stageMiss=0;
  pan=max(0,level-1)*SKY;drift=0;
  air=path[level].seconds;ventX=path[level].x;
  fresh=level===0;waitFor=level?(surge?.14:.28):0;
  if(level)ds[lead].dir=sign(ventX-ds[lead].x)||-1;
  ds[1-lead].dir=sign(ds[lead].x-ds[1-lead].x)||1;
  ds[lead].reserve=level?.36:1;ds[1-lead].reserve=.36;
}
function ui(){
  show('title',mode==='title');show('language',mode==='title');
  show('dive',mode==='play');show('pause',mode==='play');
  const overlay=['paused','lost','won'].includes(mode);
  show('sheet',overlay);$('sheet').classList.toggle('won',mode==='won');
  if(!overlay)return;
  const won=mode==='won',pause=mode==='paused';
  label('status',won?text.won:pause?text.paused:text.lost);
  label('again',won?text.again:pause?text.resume:text.retry);
  label('other',won?text.surface:text.restart);
  show('resumeNote',!won);
  const diff=previousBest&&!retries?round(previousBest*10)-round(session*10):null;
  label('result',won?text.score(duo,session,perfect,diff):pause?keyInfo():text.outOfAir(1-lead,level));
}
function begin(pair){
  unlock();snd.pause(false);snd.play('start');
  const key=pair?'pair':'solo';
  previousBest=Number(store.read(key))||0;
  splits=[];
  bestSplits=(store.read(key+'.splits')||'').split(',').map(Number);
  // Old saves have a finish time only. Never infer a split from an average.
  if(bestSplits.length!==LAST+1||bestSplits[LAST]!==round(previousBest*10)||
    !bestSplits.every((n,i)=>Number.isInteger(n)&&n>(bestSplits[i-1]||0)))bestSplits=[];
  if(mode==='title'||mode==='won')path=chart(path);
  mode='play';duo=pair;session=0;level=0;complete=0;retries=0;perfect=0;
  checkpoint=[person(0,488,BASE),person(1,674,TOP)];
  sparks=[];rings=[];clean();resetLevel();ui();cv.focus({preventScroll:true});cue()
}
function home(){
  clean();snd.pause(false);snd.play('surface');mode='title';introInfo();ui()
}
function pause(){
  if(mode!=='play'&&mode!=='paused')return;
  mode=mode==='play'?'paused':'play';snd.pause(mode==='paused');clean();ui();
  if(mode==='play'){cv.focus({preventScroll:true});cue()}
}
function resume(){
  unlock();
  if(mode==='paused'){pause();return}
  if(mode==='won'){begin(duo);return}
  if(mode!=='lost')return;
  retries++;const before=stageMiss;resetLevel();stageMiss=before+1;
  sparks=[];rings=[];mode='play';clean();snd.play('start',0,600,level);ui();cv.focus({preventScroll:true});cue();
}
function tell(str,sec=1.5){notice=str;noticeFor=sec}
function atLip(){
  const d=ds[lead];
  return phase==='sink'&&abs(ventX-d.x)<48&&yLow()-d.y<=50
}
function cue(){
  const d=ds[lead],above=ds[1-lead];
  const done=level+(phase==='finish'?1:0);
  const depth=round(8+max(0,level-1)*14+(level?14*clamp((d.y-yTop()+STEP)/(2*STEP)):0)+(phase==='finish'?12*clamp(complete/3.1):0));
  label('depth',String(depth));[...$('route').children].forEach((b,i)=>b.classList.toggle('on',i<done));
  const compare=!retries&&bestSplits.length&&level>0&&stageTime<1.75&&phase!=='finish';
  const record=!retries&&fresh&&previousBest>0;
  show('pace',!!(record||compare));
  if(record||compare){
    const diff=compare?bestSplits[level-1]-splits[level-1]:null;
    label('pace',text.pace(diff,previousBest));
    $('pace').classList.toggle('ahead',diff>0)
  }
  let hint='',sub='',ready=phase==='ready'&&recover<=BUFFER||atLip();
  if(phase==='sink'&&!ready){
    hint=text.vent+(abs(ventX-d.x)<54?'':ventX<d.x?'  ←':'  →');
    if(level===1)sub=duo?text.diveDuo:text.diveSolo;
    if(level===2)sub=text.faster;
    if(level===3)sub=text.jelly;
    if(path[level].other)hint=text.fork;
    if(level===5)sub=text.last;
  }else if(phase==='ready'||ready){
    if(!level){hint=abs(d.x-above.x)<50?text.aligned:duo?text.below:text.firstPass;sub=keyInfo()}
    else if(level<3)hint=path[level].flow>0?text.right:text.left;
    else hint=text.gap;
    if(duo&&!touch&&level>0)sub=keyInfo();
  }else if(phase==='flight'){
    hint=!level&&!duo?text.meet:text.catchHint(1-lead,duo);
    sub=!level&& !duo ? (touch?text.drag:text.swapped):'';
  }
  if(noticeFor>0&&phase!=='flight'){hint=notice;sub=''}
  show('send',ready);
  const k=$('send').firstElementChild;
  k.hidden=touch;
  const sendKey=duo&&lead?text.enter:text.space;
  if(k.textContent!==sendKey)k.textContent=sendKey;
  label('hint',hint);label('extra',sub);
  show('extra',!!sub);show('cue',phase!=='finish')
}
function ripple(x,y,r=85,bad=false){
  rings.push({x,y,r,age:0,bad});
}
function burst(x,y,n,danger=false){
  for(let i=0;i<n;i++){
    const a=Math.random()*PI*2,s=40+Math.random()*134,life=.38+Math.random()*.59;
    sparks.push({x,y,vx:cos(a)*s,vy:sin(a)*s-27,r:.9+Math.random()*2.5,age:0,life,col:danger?'#ffadbd':i%3?'#ffe580':'#fffedd'})
  }
}
function send(id){
  if(mode!=='play'||(duo&&lead!==id))return;
  if(atLip()||phase==='ready'&&recover>0&&recover<=BUFFER){
    queuedUntil=stageTime+BUFFER;return
  }
  if(phase!=='ready'||recover>0)return;
  queuedUntil=-1;
  fresh=false;warm=0;noticeFor=0;
  const d=ds[lead];
  bubble={x:d.x,y:d.y-33,age:0,from:ds[1-lead].x,side:d.dir};
  phase='flight';snd.play('send',lead,d.x);
  burst(d.x,d.y-25,9);
  handOver();
  cue()
}
function failBubble(why){
  snd.play(why===text.popped?'pop':'miss',lead,bubble.x);
  burst(bubble.x,bubble.y,21,true);ripple(bubble.x,bubble.y,63,true);
  bubble=null;phase='ready';recover=.57;stageMiss++;air-=1.55;
  // After an unexpected pop, don't steer the sender with the previous catch input.
  if(!duo)held.clear();
  tell(why,1.8);
  handOver();
}
function caught(){
  const d=ds[1-lead];burst(bubble.x,bubble.y,32);ripple(d.x,d.y,116);
  splits[level]=round(session*10);
  // Measure the gap the receiver closed, relative to the actual point of contact.
  // A current carrying a bubble to a stationary diver never counts as a swim.
  const met=abs(bubble.from-bubble.x)-abs(d.x-bubble.x)>=66;
  snd.play('catch',d.id,d.x,met);bubble=null;
  if(!stageMiss)perfect++;
  if(level===LAST){
    phase='finish';arrival=ds.map(({x,y})=>[x,y]);snd.play('rescue');clean();complete=0;return
  }
  level++;
  checkpoint=ds.map(({id,x,y})=>({id,x,y}));
  const momentum=ds.map(p=>p.vx);
  surge=met;
  resetLevel();
  for(const p of ds)p.vx=momentum[p.id]
}
function approachSpring(){
  const d=ds[lead],diff=ventX-d.x,down=yLow()-d.y;
  if(abs(diff)>=48)queuedUntil=-1;
  const a=smooth((d.y-yTop()+STEP)/(2*STEP));
  pan=(level-1+a)*SKY;
  if(down<=13&&abs(diff)<48){
    d.y=yLow();d.vy=0;pan=level*SKY;phase='ready';warm=.95;
    ripple(d.x,d.y,95);burst(d.x,d.y,24);snd.play('charge',d.id,d.x);
    if(stageTime<=queuedUntil)send(lead);
  }
}
// Make room for the partner's fins during a pass. The offset is gone before a throw.
function makeRoom(h){
  const waiting=ds[1-lead],swimmer=ds[lead],gap=abs(swimmer.y-waiting.y);
  const dx=waiting.x-swimmer.x;
  if(!waiting.side||gap>195){
    waiting.side=waiting.x<230?1:waiting.x>970?-1:abs(dx)>24?sign(dx):sign(ventX-swimmer.x)||1;
  }
  const amount=smooth((201-gap)/123)*smooth((165-abs(dx))/86);
  const dest=swimmer.x+waiting.side*(amount*116);
  const offset=amount>0?clamp((dest-waiting.x)*waiting.side,0,129)*waiting.side:0;
  waiting.shift=mix(waiting.shift,offset,1-exp(-h*11));
  if(gap>245)waiting.shift=0;
}
function flowAt(at){
  const spec=path[level];
  return spec.flow*(level===5?(.78+.52*sin(at*1.87+spec.pulse)):1)
}
function offset(y){return clamp((72-abs(y-(yLow()-STEP*.5)))/19)}
function caps(at){
  const shift=path[level].shift||0;
  return (path[level].cap||[]).map(([x,a,f,p],i)=>({x:x+a*sin(f*at+p+shift),y:yLow()-STEP/2+sin(at*2.24+i*1.5+shift)*17+(i?22:-10),r:level===5?38:42}))
}
function hazard(b,at){
  return caps(at).some(j=>((b.x-j.x)/(j.r+12))**2+((b.y-j.y+5)/(j.r*.65+13))**2<1)
}
function up(b,h,at){b.x+=flowAt(at)*offset(b.y)*h;b.y-=151*h}
function fly(h){
  const b=bubble,d=ds[1-lead];b.age+=h;
  up(b,h,stageTime);
  if(hazard(b,stageTime)){failBubble(text.popped);return}
  if(!b.drift&&path[level].flow&&offset(b.y)>.1){
    b.drift=true;snd.play('drift',lead,b.x,flowAt(stageTime))
  }
  if(hypot(d.x-b.x,d.y-b.y)<51){caught();return}
  if(b.y<d.y-53||b.x<67||b.x>1133)failBubble(text.missed)
}
function finished(h){
  complete+=h;
  const u=smooth(complete/3.1);
  pan=SKY*LAST+u*(1050-SKY*LAST);
  const top=yTop()-TOP;
  for(const d of ds){
    const [x,y]=arrival[d.id],tx=612+(d.id?18:-18),ty=top+629;
    const amount=smooth((complete-.12*d.id)/2.92);
    const px=d.x,py=d.y;
    d.x=mix(x,tx,amount)+sin(amount*PI)*(d.id?80:-80);
    d.y=mix(y,ty,amount)-sin(PI*amount)*22;
    d.vx=(d.x-px)/h;d.vy=(d.y-py)/h;d.dir=sign(tx-d.x)||1;
    d.scale=mix(1.12,.49,amount);d.reach=.18;d.panic=0;
    if(amount>.84){
      d.dir=d.id?-1:1;d.aimX=d.dir;d.aimY=.28;
      d.reach=.18+.65*smooth((complete-2.7)/.61);
      d.happy=complete>3.17+d.id*.14;
    }
  }
  if(complete-h<3.05&&complete>=3.05){snd.play('home');burst(612,top+654,19);ripple(612,top+654,52)}
  if(complete>=3.56){
    mode='won';snd.play('win');
    const key=duo?'pair':'solo';
    const saved=Number(store.read(key))||0;
    if(!retries&&(!saved||splits[LAST]<=round(saved*10))){
      store.write(key,(splits[LAST]/10).toFixed(1));
      store.write(key+'.splits',splits.join(','))
    }
    ui()
  }
}
function move(d,h){
  const use=duo||d.id===active();
  let dir=0;
  if(use){
    if(!duo||!d.id)dir+=+held.has('KeyD')-held.has('KeyA');
    if(!duo||d.id)dir+=+held.has('ArrowRight')-held.has('ArrowLeft');
    for(const point of pointers.values())if(!duo||d.id===point.id)dir=clamp((point.goal-d.x-d.vx*.058)/24,-1,1);
    if(dir)fresh=false
  }
  dir=clamp(dir,-1,1);
  d.vx=mix(d.vx,dir*252,1-exp(-h*(abs(dir)>.05?11.8:15.8)));
  d.x=clamp(d.x+d.vx*h,EDGE,1200-EDGE);
  if(d.x===EDGE||d.x===1200-EDGE)d.vx=0;
  d.vy=0;
  if(phase==='sink'&&d.id===lead&&waitFor<=0){
    const dy=yLow()-d.y;
    const other=path[level].other;
    if(other)ventX=abs(d.x-other)<abs(d.x-path[level].x)?other:path[level].x;
    const pull=smooth((134-abs(ventX-d.x))/104);
    const speed=surge?237+192*pull:169+123*pull;
    d.vy=min(speed*(.37+.63*smooth((stageTime-(surge?.1:.23))/.37)),dy*9.8);
    d.y+=d.vy*h;if(dy<.15)d.y=yLow()
  }
  const other=ds[1-d.id],focus=bubble||(phase==='sink'&&lead===d.id?{x:ventX,y:yLow()}:other);
  const dx=focus.x-d.x,dy=focus.y-d.y,dist=max(1,hypot(dx,dy));
  d.aimX=dx/dist;d.aimY=dy/dist;
  if(abs(d.vx)>35)d.dir=sign(d.vx);
  else if(abs(dx)>16)d.dir=sign(dx);
  d.panic=d.id===lead?0:pressure();
  const reserve=d.id!==lead?.36*clamp(air/path[level].seconds):
    phase==='flight'?.36:phase==='sink'?1-.54*clamp((d.y-yTop()+STEP)/(2*STEP)):recover>0?.36+.64*(1-recover/.57):1;
  d.reserve=mix(d.reserve,reserve,1-exp(-12*h));
  d.reach=bubble?(d.id===lead?1-clamp((bubble.age-.35)*2.1):.23+.77*clamp(1.5-dist/188)):(phase==='ready'&&d.id===lead?.62:phase==='sink'&&lead===d.id?.45:0)
}
function particles(h){
  for(const x of sparks){x.age+=h;x.x+=x.vx*h;x.y+=x.vy*h;x.vx*=exp(-h*2.3);x.vy-=(x.vy+41)*h*2.3}
  for(const r of rings)r.age+=h;
  sparks=sparks.filter(x=>x.age<x.life);rings=rings.filter(r=>r.age<.87);
}
function tick(h){
  particles(h);
  if(phase==='finish'){finished(h);return}
  waitFor-=h;recover-=h;warm-=h;noticeFor-=h;
  stageTime+=h;drift+=flowAt(stageTime)*h;
  if(phase==='ready'&&recover<=0&&stageTime<=queuedUntil)send(lead);
  for(const d of ds)move(d,h);
  if(!fresh){air-=h;session+=h}
  if(phase==='sink'){
    makeRoom(h);
    approachSpring()
  }
  else if(phase==='flight')fly(h);
  if(phase==='finish')return;
  beatIn-=h;beatAge+=h;
  const risk=pressure();
  if(air>0&&risk>.18&&beatIn<=0){
    beatIn=1.34-.72*risk;beatAge=0;
    snd.play('pulse',1-lead,ds[1-lead].x,risk)
  }
  if(air<=0){
    snd.play('lose');clean();mode='lost';ui()
  }
}
function poster(){
  sea(t,48,true);
  const v=sin(t*1.7),w=sin(t*1.45+1),orbX=828+v*4,orbY=360+w*11;
  fade(886,324,306,'#1fdbc337');
  jelly(1077+14*sin(t*.72),464+24*sin(t*.9),t,24);
  drawDiver(c,{...person(1,921+sin(t*1.33)*8,227+v*10),scale:2.89,vx:-157,vy:74,reach:.99,aimX:-.67,aimY:.73},t);
  drawDiver(c,{...person(0,703+v*7,416+w*12),scale:2.94,vx:47,vy:-56,reach:.99,aimX:.68,aimY:-.73},t);
  for(let i=0;i<10;i++){
    const p=(i*.1+t*.32)%1,xx=orbX+sin(7.5*p+i*.4)*16+42*(p-.55);
    c.save();c.globalAlpha=.55*sin(p*PI);
    oval(xx,orbY+80-p*173,1.7+i%4*1.3,1.7+i%4*1.3,'#fff5925d','#fff5ad',1.15);c.restore()
  }
  orb(orbX,orbY,30,t);
}
function drawWake(){
  if(!wake.length||stageTime-wake[0].at>.52)return;
  c.save();
  for(const drop of wake){
    const age=stageTime-drop.at;
    if(age>.52)break;
    const w=1-age/.52;
    const x=drop.x+age*drop.vx,y=drop.y-age*61;
    c.globalAlpha=w*.93;
    const r=drop.size*(.53+.56*w);
    oval(x,y,r,r,'#ffd85b80','#ffec97',1.35);
    oval(x-.27*r,y-.39*r,r*.39,r*.31,'#fffde6');
    oval(x+5+age*14,y+4,1.25*w,1.25*w,'#ffeb94')
  }
  c.restore()
}
function draw(){
  if(mode==='title'){poster();return}
  const u=phase==='sink'?clamp(level-1+(pan-(level-1)*SKY)/SKY,0,level):level;
  const off=u*STEP,over=phase==='finish';
  c.save();
  if(over&&!reduce){
    const zoom=1+.74*smooth((complete-.86)/2.63);
    c.translate(600,624);c.scale(zoom,zoom);c.translate(-600,-624)
  }
  sea(t,pan);
  c.save();c.translate(0,-off);
  if(!over){
    if(path[level].flow)stream(yLow()-STEP*.5,flowAt(stageTime),drift);
    if(phase==='sink'){
      const y=off+min(550,yLow()-off);
      vent(path[level].x,y,t);
      if(path[level].other)vent(path[level].other,y,t);
    }
    for(const j of caps(stageTime)){
      // Let the next shoal emerge above the captions as the camera follows the dive.
      c.save();c.globalAlpha=1-smooth((j.y-off-472)/122);
      jelly(j.x,j.y,t+j.x*.015,j.r);c.restore()
    }
    if(phase==='ready'&&recover<=0){
      const d=ds[lead];
      const forecast={x:d.x,y:d.y-33};
      for(let i=1;i<163;i++){
        up(forecast,1/120,stageTime+i/120);
        if(forecast.x<67||forecast.x>1133)break;
        if(hazard(forecast,stageTime+i/120)){
          c.save();c.globalAlpha=.94;
          const {x,y}=forecast;
          fade(x,y,33,'#ff76b566');
          for(let j=0;j<3;j++)arc(x,y,9,j*2.094,j*2.094+1.31,'#ffb1c8',2.4);
          for(let j=-1;j<=1;j+=2){
            c.beginPath();c.moveTo(x-3.3,y+j*3.3);c.lineTo(x+3.3,y-j*3.3);
            c.strokeStyle='#ffe5e7';c.lineWidth=2.4;c.stroke()
          }
          c.restore();break
        }
        if(i>20&&i%15===0){
          const k=(i/15)%2?2.9:1.85;
          c.globalAlpha=.86*(1-i/254);oval(forecast.x,forecast.y,k,k,'#fff2a4','#ffdf79',.7)
        }
      }
      c.globalAlpha=1;
      fade(d.x,d.y,87,'#ffd46c38');
    }
    drawWake();
  }else{
    const light=smooth((complete-2.37)/.73);
    c.save();c.globalAlpha=.6+.28*light;
    fade(610,off+1700-pan,127+26*light,'#ffbe506a');
    for(const [x,y] of [[546,1613],[611,1602],[662,1612]]){
      fade(x,off+y-pan,33+32*light,'#ffcd5fab')
    }
    c.restore();
  }
  const order=over?[0,1]:[1-active(),active()];
  for(const i of order){
    const d=ds[i];c.save();
    c.translate(d.shift,0);
    const sway=sin(t*2.55+2.45*i)*(over?.6:2);
    if(!over){
      for(let j=0;j<3;j++){
        const n=(t*.62+j/3+i*.25)%1;
        const x=d.x-d.dir*22+sin(n*5+j)*11,y=d.y+9-n*107;
        c.save();c.globalAlpha*=.52*sin(n*PI);
        oval(x,y,1.6+j,1.6+j,'#c2fff325','#c5fffd',.87);c.restore()
      }
    }
    if(d.vy>205&&!over&&!surge&&!reduce){
      c.save();c.globalAlpha=clamp((d.vy-204)/98)*.51;
      c.lineWidth=1.3;c.strokeStyle='#b7fcff';
      for(let j=-2;j<=2;j++){
        const f=(t*1.9+4+j*.37)%1;
        const x=d.x+sin(t*6+j)*3+j*16,y=d.y-22-f*122;
        c.beginPath();c.moveTo(x,y);c.lineTo(x-d.vx*.06,y-13);c.stroke()
      }c.restore()
    }
    c.translate(0,sway);
    // Capture the pose actually drawn. The wake is visual only, with its own clock.
    const spray=!over&&!reduce&&i===lead&&surge&&d.vy>115&&(!wake.length||stageTime-wake[0].at>=.032);
    if(spray)d.tips=[];
    drawDiver(c,d,t);c.restore();
    if(spray){
      for(const tip of d.tips){
        wake.unshift({x:d.x+d.scale*tip.x,y:d.y+sway+d.scale*tip.y,at:stageTime,
          vx:34*sin(tip.x*.34)+tip.x*.21,size:3.3+1.44*cos(tip.y*7+t*3)});
      }
      d.tips=null;
      if(wake.length>34)wake.length=34;
    }
  }
  if(!over){
    for(const i of order){
      const d=ds[i],charged=i===lead;
      const cover=phase==='sink'&&abs(d.y-ds[1-i].y)<126&&abs(d.x+d.shift-ds[1-i].x)<86;
      if(cover&&!charged)continue;
      const high=clamp(d.vy/200,0,1);
      c.save();
      if(charged&&bubble)c.globalAlpha=smooth((bubble.age-.32)/.2);
      gauge(d.x+d.shift,d.y-52-high*19,max(.012,d.reserve),i===active(),charged&&phase!=='flight',d.panic,t);
      c.restore();
    }
    if(phase==='ready'&&recover<=0){
      const a=ds[lead];
      orb(a.x+a.dir*33,a.y-26,10+max(warm,0)*4,t);
    }
    if(bubble){
      const b=bubble,release=1-smooth(b.age/.14);
      orb(b.x+b.side*33*release,b.y+7*release,16.8-5*release,t);
      for(let j=1;j<4;j++){
        c.save();c.globalAlpha=(4-j)*.18;oval(b.x+sin(j+t*5)*8,b.y+16+j*8,4-j,4-j,'#ffe779');c.restore()
      }
    }
  }
  for(const a of sparks){
    c.globalAlpha=1-a.age/a.life;oval(a.x,a.y,a.r,a.r,a.col)
  }
  for(const a of rings){
    const f=a.age/.87;
    c.globalAlpha=.74*(1-f);arc(a.x,a.y,14+a.r*(1-(1-f)**3),0,2*PI,a.bad?'#ffafbe':'#ffefaa',1.8)
  }
  c.restore();c.restore();
  if(!over&&pressure()>.06){
    const g=c.createRadialGradient(600,356,240,600,356,710);
    g.addColorStop(0,'#e95e3000');g.addColorStop(1,'#ff3a21aa');
    const beat=exp(-beatAge*12)+.68*exp(-abs(beatAge-.171)*19);
    c.save();c.globalAlpha=pressure()*(reduce?.55:.36+.52*beat);c.fillStyle=g;c.fillRect(0,0,1200,750);c.restore()
  }
}
function loop(ms){
  let dt=last?clamp((ms-last)/1000,0,.09):0;last=ms;
  if(mode!=='paused'&&mode!=='lost'){
    t+=dt;
    if(mode==='won'&&(sparks.length||rings.length))particles(dt);
    if(mode==='play'){
      while(dt>1e-6&&mode==='play'){
        const h=min(dt,1/120);tick(h);dt-=h
      }
      if(mode==='play'&&phase!=='finish'){
        snd.water(pressure(),flowAt(stageTime)*(phase==='sink'?smooth(1-(yLow()-ds[lead].y)/STEP):1));
        for(const d of ds)if(duo||d.id===active())snd.stroke(d.id,d.x,hypot(d.vx,d.vy))
      }
      cue()
    }
    draw()
  }
  requestAnimationFrame(loop)
}
const act=()=>{unlock();send(lead);cv.focus({preventScroll:true})};
$('one').onclick=()=>begin(false);$('two').onclick=()=>begin(true);
$('send').addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch')return;
  e.preventDefault();act()
});
$('send').onclick=e=>{if(e.pointerType!=='touch')act()};
$('pause').onclick=pause;
$('again').onclick=resume;$('other').onclick=()=>mode==='won'?home():begin(duo);
$('goHome').onclick=home;
$('sound').onclick=()=>{
  quiet=!quiet;store.write('silent',quiet?'1':'0');soundUI();unlock();
  if(!quiet)snd.play('click');if(mode==='play')cv.focus({preventScroll:true})
};
const moveKeys=['ArrowLeft','ArrowRight','KeyA','KeyD'];
window.addEventListener('keydown',e=>{
  const k=e.code;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  const enter=k==='Enter'||k==='NumpadEnter',action=enter||k==='Space';
  if(!action&&!moveKeys.includes(k)&&!['Escape','KeyP','KeyR','KeyM'].includes(k))return;
  if(action&&document.activeElement?.tagName==='BUTTON'&&!document.activeElement.hidden&&document.activeElement.offsetParent&&document.activeElement!==$('send'))return;
  e.preventDefault();if(e.repeat)return;
  if(k==='KeyM'){if(snd.available)$('sound').click();return}
  if(mode==='title'){if(action)begin(menuInfo);return}
  if(k==='Escape'||k==='KeyP'){pause();return}
  if(mode!=='play'){if(action||k==='KeyR')resume();return}
  if(phase==='finish')return;
  if(moveKeys.includes(k))held.add(k);
  if(action)send(enter?1:0);
});
window.addEventListener('keyup',e=>held.delete(e.code));
function point(e){
  const b=cv.getBoundingClientRect();return {x:(e.clientX-b.left)*1200/b.width,y:(e.clientY-b.top)*750/b.height}
}
cv.addEventListener('pointerdown',e=>{
  if(mode!=='play'||phase==='finish'||e.button!==0)return;
  unlock();cv.focus({preventScroll:true});
  const p=point(e),near=ds.map(d=>hypot(d.x+d.shift-p.x,d.y-pan/SKY*STEP-p.y));
  let id=duo?(near[0]<=near[1]?0:1):active();
  if(duo&&pointers.size===1)id=1-pointers.values().next().value.id;
  if(pointers.size>=(duo?2:1))return;
  const drag=e.pointerType==='touch'||near[id]<88;
  cv.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{id,start:p.x,last:p.x,orig:ds[id].x,goal:drag?ds[id].x:p.x,drag,touch:e.pointerType==='touch'})
});
cv.addEventListener('pointermove',e=>{
  const control=pointers.get(e.pointerId);if(!control)return;
  const x=point(e).x;control.last=x;
  if(stageTime<control.brake){control.start=x;return}
  control.goal=control.drag?control.orig+(x-control.start)*(control.touch?1.48:1):x
});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(evt,e=>pointers.delete(e.pointerId));
function interrupt(){clean();last=0;if(mode==='play')pause()}
window.addEventListener('blur',interrupt);
window.addEventListener('resize',()=>requestAnimationFrame(()=>{if(mode==='paused'||mode==='lost')draw()}));
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
ui();requestAnimationFrame(loop);
})();
