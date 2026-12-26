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
const path=[
  {x:477,seconds:23,flow:0},
  {x:307,seconds:19,flow:126},
  {x:849,seconds:17,flow:-228},
  {x:358,other:806,seconds:16,flow:0,cap:[[595,228,1.45,0]]},
  {x:885,seconds:16,flow:-222,cap:[[692,185,1.72,1.62]]},
  {x:342,seconds:17,flow:212,cap:[[461,146,1.71,1],[795,134,1.95,4]]}
];
// Phase offsets for the fork, crossing and last pulse. A checkpoint keeps the same tide.
const tides=[[0,0,0],[2.85,3.14,2.45],[1.42,-1.68,-1.95]];
let tide=-1,queuedUntil=-1,carryKeys=false,previousBest=0;
let mode='title',duo=false,quiet=store.read('silent')==='1',t=0,last=0,session=0;
let ds,level,lead,air,phase,stageTime,pan,bubble,ventX,drift,fresh,warm,recover,notice='',noticeFor=0,waitFor=0,complete=0,retries=0,stageMiss=0,perfect=0,checkpoint,arrival,mirror=1;
let sparks=[],rings=[],held=new Set(),pointers=new Map(),menuInfo=false;
const yTop=()=>TOP+STEP*level;
const yLow=()=>BASE+STEP*level;
const bearing=()=>level>=4&&tide===1?-mirror:mirror;
const project=x=>bearing()>0?x:1200-x;
const active=()=>phase==='flight'?1-lead:lead;
const pressure=()=>clamp(1-air/5.8);
const keyInfo=()=>duo?'红  A D 移动 · 空格送气　　蓝  ← → 移动 · 回车送气':touch?'左右拖动游泳，点「送气」后换人':'A D 或 ← → 游泳　·　空格送气　·　自动换人';
if(touch)$('bay').classList.add('touch');
function introInfo(two=false){
  menuInfo=two;
  label('keys',two?(touch?'双人同屏需外接键盘':'红  A D ＋ 空格　　 蓝  ← → ＋ 回车'):(touch?'左右拖动游泳　·　送气后自动换人':'← → 游泳　·　空格送气　·　自动换人'))
}
introInfo();
for(const id of ['one','two']){
  for(const ev of ['pointerenter','focus'])$(id).addEventListener(ev,()=>introInfo(id==='two'));
  $('two').onpointerleave=()=>introInfo();
}
function soundUI(){
  snd.mute(quiet);$('sound').classList.toggle('off',quiet);
  const str=quiet?'打开声音':'关闭声音';
  $('sound').title=str;$('sound').setAttribute('aria-label',str);
}
soundUI();
function unlock(){snd.unlock()}
function clean(){held.clear();pointers.clear();queuedUntil=-1;carryKeys=false}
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
  queuedUntil=-1;carryKeys=false;
  ds=checkpoint.map(d=>person(d.id,d.x,d.y));
  lead=level%2;
  phase=level?'sink':'ready';
  bubble=null;stageTime=0;warm=0;recover=0;noticeFor=0;notice='';stageMiss=0;
  pan=max(0,level-1)*SKY;drift=0;
  air=path[level].seconds;ventX=project(path[level].x);
  fresh=level===0;waitFor=level?.28:0;
  if(level)ds[lead].dir=sign(ventX-ds[lead].x)||-1;
  ds[1-lead].dir=sign(ds[lead].x-ds[1-lead].x)||1;
  ds[lead].reserve=level?.36:1;ds[1-lead].reserve=.36;
}
function ui(){
  show('title',mode==='title');
  show('dive',mode==='play');show('pause',mode==='play');
  const overlay=['paused','lost','won'].includes(mode);
  show('sheet',overlay);$('sheet').classList.toggle('won',mode==='won');
  if(!overlay)return;
  const won=mode==='won',pause=mode==='paused';
  label('status',won?'两个人，都到了。':pause?'暂停下潜':'差一口气');
  label('again',won?'再潜一次':pause?'继续下潜':'从这段再试');
  label('other',won?'回到海面':'从头开始');
  show('resumeNote',!won);
  const result=duo?'双人':'单人';
  const diff=round(previousBest*10)-round(session*10);
  const comparison=previousBest&&!retries?'　·　'+(diff>0?'刷新纪录，快了 '+(diff/10).toFixed(1)+' 秒':diff===0?'追平纪录':'距纪录 '+(-diff/10).toFixed(1)+' 秒'):'';
  label('result',won?(result+' '+session.toFixed(1)+' 秒　·　'+(perfect===6?'六次交接，一气呵成':perfect+' / 6 次一发接住')+comparison):pause?keyInfo():((1-lead?'蓝':'红')+'潜水员耗尽了氧气　·　已完成 '+level+' / 6 次交接'));
}
function begin(pair){
  unlock();snd.pause(false);snd.play('start');
  previousBest=Number(store.read(pair?'pair':'solo'))||0;
  if(mode==='title'||mode==='won'){
    mirror=Math.random()<.5?-1:1;
    tide=tide<0?0:(tide+1+Math.floor(Math.random()*2))%3
  }
  mode='play';duo=pair;session=0;level=0;complete=0;retries=0;perfect=0;
  checkpoint=[person(0,488,BASE),person(1,674,TOP)];
  sparks=[];rings=[];clean();resetLevel();ui();cv.focus({preventScroll:true});cue()
}
function home(){
  clean();snd.danger(0);snd.pause(false);snd.play('click');mode='title';introInfo();ui()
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
  sparks=[];rings=[];mode='play';clean();snd.play('start');ui();cv.focus({preventScroll:true});cue();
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
  let hint='',sub='',ready=phase==='ready'&&recover<=0||atLip();
  if(phase==='sink'&&!ready){
    hint='游向金色气泉'+(abs(ventX-d.x)<54?'':ventX<d.x?'  ←':'  →');
    if(level===1)sub=duo?'蓝潜水员向下接力，红潜水员在上方接气':'会自动下潜，左右游向气泉';
    if(level===2)sub='水流更急了';
    if(level===3){hint='任选一处气泉';sub='水母的伞盖会碰破气泡'}
    if(level===5)sub='最后一次交接';
  }else if(phase==='ready'||ready){
    if(!level){hint=abs(d.x-above.x)<50?'已经对准了':'游到同伴下方';sub=keyInfo()}
    else if(level<3)hint='水流会把气泡推向'+(path[level].flow*mirror>0?'右边':'左边');
    else hint='看准空隙';
    if(duo&&level>0)sub=keyInfo();
  }else if(phase==='flight'){
    hint=(duo?(lead?'红':'蓝')+'潜水员，':'')+'接住气泡';
    sub=!level&& !duo ? (touch?'拖动上方的潜水员':'已换人，左右移动接气'):'';
  }
  if(noticeFor>0&&phase!=='flight'){hint=notice;sub=''}
  show('send',ready);
  const k=$('send').firstElementChild;
  k.hidden=touch&&!duo;
  const sendKey=duo&&lead?'回车':'空格';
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
  if(atLip()){queuedUntil=stageTime+.16;return}
  if(phase!=='ready'||recover>0)return;
  queuedUntil=-1;
  fresh=false;warm=0;noticeFor=0;
  const d=ds[lead];
  bubble={x:d.x,y:d.y-33,age:0};
  phase='flight';snd.play('send',lead);
  burst(d.x,d.y-25,9);
  handOver();
  cue()
}
function failBubble(why){
  burst(bubble.x,bubble.y,21,true);ripple(bubble.x,bubble.y,63,true);
  bubble=null;phase='ready';recover=.57;stageMiss++;air-=1.55;
  // After an unexpected pop, don't steer the sender with the previous catch input.
  carryKeys=!duo&&held.size>0;
  snd.play('miss',lead);tell(why,1.8);
  handOver();
}
function caught(){
  const d=ds[1-lead];burst(bubble.x,bubble.y,32);ripple(d.x,d.y,116);
  snd.play('catch',d.id);bubble=null;
  if(!stageMiss)perfect++;
  if(level===LAST){
    phase='finish';arrival=ds.map(({x,y})=>[x,y]);snd.danger(0);clean();complete=0;return
  }
  level++;
  checkpoint=ds.map(({id,x,y})=>({id,x,y}));
  const momentum=ds.map(p=>p.vx);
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
    ripple(d.x,d.y,95);burst(d.x,d.y,24);snd.play('charge',d.id);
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
  return spec.flow*bearing()*(level===5?(.78+.52*sin(at*1.87+tides[tide][2])):1)
}
function offset(y){return clamp((72-abs(y-(yLow()-STEP*.5)))/19)}
function caps(at){
  const shift=tides[tide][level-3]||0;
  return (path[level].cap||[]).map(([x,a,f,p],i)=>({x:project(x+a*sin(f*at+p+shift)),y:yLow()-STEP/2+sin(at*2.24+i*1.5+shift)*17+(i?22:-10),r:level===5?38:42}))
}
function hazard(b,at){
  return caps(at).some(j=>((b.x-j.x)/(j.r+12))**2+((b.y-j.y+5)/(j.r*.65+13))**2<1)
}
function up(b,h,at){b.x+=flowAt(at)*offset(b.y)*h;b.y-=151*h}
function fly(h){
  const b=bubble,d=ds[1-lead];b.age+=h;
  up(b,h,stageTime);
  if(hazard(b,stageTime)){failBubble('被水母碰破了，等它游开');return}
  if(hypot(d.x-b.x,d.y-b.y)<51){caught();return}
  if(b.y<d.y-53||b.x<67||b.x>1133)failBubble('错过了，再送一口气')
}
function finished(h){
  complete+=h;
  const u=smooth(complete/3.38);
  pan=SKY*LAST+u*(1050-SKY*LAST);
  const top=yTop()-TOP;
  for(const d of ds){
    const [x,y]=arrival[d.id],tx=610+(d.id?17:-17),ty=top+605;
    const amount=smooth((complete-.12*d.id)/3.1);
    const px=d.x,py=d.y;
    d.x=mix(x,tx,amount)+sin(amount*PI)*(d.id?80:-80);
    d.y=mix(y,ty,amount)-sin(PI*amount)*22;
    d.vx=(d.x-px)/h;d.vy=(d.y-py)/h;d.dir=sign(tx-d.x)||1;
    d.scale=mix(1.12,.31,amount);d.reach=.18;d.panic=0
  }
  if(complete-h<2.74&&complete>=2.74){snd.play('home');burst(609,top+615,38);ripple(609,top+615,88)}
  if(complete>=3.56){
    mode='won';snd.play('win');
    const key=duo?'pair':'solo';
    if(!retries&&(!store.read(key)||session<Number(store.read(key))))store.write(key,session.toFixed(1));
    ui()
  }
}
function move(d,h){
  const use=duo||d.id===active();
  let dir=0;
  if(use){
    if(!duo||!d.id)dir+=+held.has('KeyD')-held.has('KeyA');
    if(!duo||d.id)dir+=+held.has('ArrowRight')-held.has('ArrowLeft');
    if(carryKeys&&recover>0)dir=0;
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
    if(other)ventX=project(d.x)<(other+path[level].x)/2?project(path[level].x):project(other);
    const pull=smooth((134-abs(ventX-d.x))/104);
    d.vy=min((169+123*pull)*(.37+.63*smooth((stageTime-.23)/.37)),dy*9.8);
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
function tick(h){
  for(const x of sparks){x.age+=h;x.x+=x.vx*h;x.y+=x.vy*h;x.vx*=exp(-h*2.3);x.vy-=(x.vy+41)*h*2.3}
  for(const r of rings)r.age+=h;
  sparks=sparks.filter(x=>x.age<x.life);rings=rings.filter(r=>r.age<.87);
  if(phase==='finish'){finished(h);return}
  waitFor-=h;recover-=h;warm-=h;noticeFor-=h;
  stageTime+=h;drift+=flowAt(stageTime)*h;
  for(const d of ds)move(d,h);
  if(!fresh){air-=h;session+=h}
  if(phase==='sink'){makeRoom(h);approachSpring()}
  else if(phase==='flight')fly(h);
  if(phase==='finish')return;
  snd.danger(pressure());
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
function draw(){
  if(mode==='title'){poster();return}
  const u=phase==='sink'?clamp(level-1+(pan-(level-1)*SKY)/SKY,0,level):level;
  const off=u*STEP,over=phase==='finish';
  sea(t,pan);
  c.save();c.translate(0,-off);
  if(!over){
    if(path[level].flow)stream(yLow()-STEP*.5,flowAt(stageTime),drift);
    if(phase==='sink'){
      const y=off+min(658,yLow()-off);
      vent(project(path[level].x),y,t);
      if(path[level].other)vent(project(path[level].other),y,t);
    }
    for(const j of caps(stageTime))jelly(j.x,j.y,t+j.x*.015,j.r);
    if(phase==='ready'&&recover<=0){
      const d=ds[lead];
      const forecast={x:d.x,y:d.y-33};
      for(let i=1;i<163;i++){
        up(forecast,1/120,stageTime+i/120);
        if(forecast.x<67||forecast.x>1133||hazard(forecast,stageTime+i/120))break;
        if(i>20&&i%15===0){
          const k=(i/15)%2?2.9:1.85;
          c.globalAlpha=.86*(1-i/254);oval(forecast.x,forecast.y,k,k,'#fff2a4','#ffdf79',.7)
        }
      }
      c.globalAlpha=1;
      fade(d.x,d.y,87,'#ffd46c38');
    }
  }else{
    fade(610,off+1700-pan,129+34*sin(complete*2),'#ffbe506a');
  }
  const order=over?[0,1]:[1-active(),active()];
  for(const i of order){
    const d=ds[i];c.save();
    if(over)c.globalAlpha=1-smooth((complete-2.84)/.45);
    c.translate(d.shift,0);
    const sway=sin(t*2.55+2.45*i)*2;
    if(!over){
      for(let j=0;j<3;j++){
        const n=(t*.62+j/3+i*.25)%1;
        const x=d.x-d.dir*22+sin(n*5+j)*11,y=d.y+9-n*107;
        c.save();c.globalAlpha*=.52*sin(n*PI);
        oval(x,y,1.6+j,1.6+j,'#c2fff325','#c5fffd',.87);c.restore()
      }
    }
    if(d.vy>205&&!over){
      c.save();c.globalAlpha=clamp((d.vy-204)/98)*.51;
      c.lineWidth=1.3;c.strokeStyle='#b7fcff';
      for(let j=-2;j<=2;j++){
        const f=(t*1.9+4+j*.37)%1;
        const x=d.x+sin(t*6+j)*3+j*16,y=d.y-22-f*122;
        c.beginPath();c.moveTo(x,y);c.lineTo(x-d.vx*.06,y-13);c.stroke()
      }c.restore()
    }
    c.translate(0,sway);
    drawDiver(c,d,t);c.restore()
  }
  if(!over){
    for(const i of order){
      const d=ds[i],charged=i===lead;
      const cover=phase==='sink'&&abs(d.y-ds[1-i].y)<126&&abs(d.x+d.shift-ds[1-i].x)<86;
      if(cover&&!charged)continue;
      const high=clamp(d.vy/200,0,1);
      gauge(d.x+d.shift,d.y-52-high*19,max(.012,d.reserve),i===active(),charged&&phase!=='flight',d.panic,t);
    }
    if(phase==='ready'&&recover<=0){
      const a=ds[lead];
      orb(a.x+a.dir*33,a.y-26,10+max(warm,0)*4,t);
    }
    if(bubble){
      const b=bubble;orb(b.x,b.y,16.8,t);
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
  c.restore();
  if(!over&&pressure()>.06){
    const g=c.createRadialGradient(600,356,240,600,356,710);
    g.addColorStop(0,'#e95e3000');g.addColorStop(1,'#ff3a21aa');
    c.save();c.globalAlpha=pressure()*(.58+.26*sin(t*6.3));c.fillStyle=g;c.fillRect(0,0,1200,750);c.restore()
  }
}
function loop(ms){
  let dt=last?clamp((ms-last)/1000,0,.09):0;last=ms;
  if(mode!=='paused'&&mode!=='lost'){
    t+=dt;
    if(mode==='play'){
      while(dt>1e-6&&mode==='play'){
        const h=min(dt,1/120);tick(h);dt-=h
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
  if(k==='KeyM'){$('sound').click();return}
  if(mode==='title'){if(action)begin(menuInfo);return}
  if(k==='Escape'||k==='KeyP'){pause();return}
  if(mode!=='play'){if(action||k==='KeyR')resume();return}
  if(phase==='finish')return;
  if(moveKeys.includes(k)){carryKeys=false;held.add(k)}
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
  const id=duo?(near[0]<=near[1]?0:1):active();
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
