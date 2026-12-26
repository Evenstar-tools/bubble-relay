(() => {
'use strict';
const el=document.getElementById('water'), seabed=document.getElementById('seabed');
const c=el.getContext('2d',{alpha:false});
const {min,max,abs,sin,cos,PI,floor}=Math, tau=2*PI;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed=5793;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
const dust=Array.from({length:142},()=>[rnd()*1250,rnd()*870,rnd()*1.7+.34,rnd()*20]);
const tide=Array.from({length:58},()=>[rnd()*1430,rnd()-.5,rnd()*62+18,rnd()*6.28]);
function oval(x,y,r,s,fill,edge,lw=1){
  c.beginPath();c.ellipse(x,y,r,s,0,0,tau);
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke()}
}
function arc(x,y,r,a,b,col,lw){
  c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.arc(x,y,r,a,b);c.stroke()
}
function fade(x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function gradient(x,y,a,b,stops){
  const g=c.createLinearGradient(x,y,a,b);
  for (const [at,col] of stops)g.addColorStop(at,col);
  return g
}
function resize(){
  const density=min(1.85,max(.85,(el.getBoundingClientRect().width/1200)*devicePixelRatio));
  const w=Math.round(1200*density/8)*8;
  if(el.width!==w){el.width=w;el.height=w*5/8}
  c.setTransform(w/1200,0,0,w/1200,0,0);
  c.lineCap='round';c.lineJoin='round';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
}
resize();new ResizeObserver(resize).observe(el);
const wrap=(x,m)=>(x%m+m)%m;
function sea(t,pan,menu=false){
  if(!seabed.naturalWidth){c.fillStyle='#0b4056';c.fillRect(0,0,1200,750);return}
  c.drawImage(seabed,0,-pan,1200,1800);
  c.save();
  for(let group=0;group<3;group++){
    const dir=group===1?-1:1;
    const sy=[235,795,1280][group]-pan*1.12;
    if (sy< -125||sy>880)continue;
    const sx=wrap([180,650,228][group]+(reduce?0:t*dir*23),1690)-185;
    c.fillStyle='#0012285e';
    for(let i=0;i<7;i++){
      const x=sx+dir*(i*32+10*sin(i*3.4+t*.65)), y=sy+20*sin(i*5.3+group*5)+13*cos(i*3.21+t*.69);
      c.save();c.translate(x,y);c.scale(dir*(.6+.3*sin(i*25)),.65);
      c.beginPath();c.moveTo(15,0);c.quadraticCurveTo(7,-10,-11,0);c.lineTo(-21,-6);c.lineTo(-21,6);c.lineTo(-11,1);c.quadraticCurveTo(4,8,15,0);c.fill();c.restore()
    }
  }
  c.fillStyle=gradient(0,0,0,750,[[0,'#00112155'],[.21,'#00112100'],[.63,'#00102200'],[1,menu?'#0214277e':'#00102099']]);c.fillRect(0,0,1200,750);
  for (let i=0;i<dust.length;i++){
    const [a,b,r,h]=dust[i],v=reduce?0:t;
    const x=wrap(a+sin(v*.46+h)*21+v*(h-8)*.32,1250)-25, y=wrap(b-pan*(.74+r*.32)-(10+r*6)*v,870)-60;
    c.globalAlpha=.17+.32*(.5+.5*sin(v*1.7+h));
    if(i%13===0){
      oval(x,y,r*2.25,r*2.3,null,'#c1fffe',.8);arc(x,y,r*1.6,3.7,4.5,'#ffffff',1.2);
    }else{oval(x,y,r,r,i%9===0?'#ffe6a9':'#b2faff')}
  }
  c.restore()
}
function orb(x,y,r,t=0,power=1) {
  c.save();c.translate(x,y);
  const p=1+sin(5.3*t)*.026;c.scale(p,1/p);
  c.globalAlpha*=power;
  fade(0,0,r*3.9,'#ffc44165');
  const g=c.createRadialGradient(-r*.1,-r*.1,0,0,0,r);
  for(const [s,k] of [[0,'#ffdc6cff'],[.36,'#f8b22bbf'],[.69,'#e8861eb5'],[.87,'#ffcd46df'],[.96,'#fffeabfa'],[1,'#fff9e5ff']])g.addColorStop(s,k);
  oval(0,0,r,r,g,'#ffe68c',r*.065);
  c.save();c.rotate(-.74);oval(-.045*r,-.7*r,.26*r,.109*r,'#ffffec');c.restore();
  arc(0,0,r*.78,.22,1.83,'#fff2a2',r*.069);
  oval(.48*r,-.53*r,.073*r,.073*r,'#fffada');
  for(let i=0;i<9;i++){
    const phase=i*2.4+t*.72;
    const d=r*(.23+i*.125);
    oval(sin(phase)*d,cos(phase)*d,max(.62,r*.039),max(.62,r*.039),'#ffffcc')
  }
  c.restore()
}
function vent(x,y,t){
  c.save();c.translate(x,y+6);
  fade(0,0,104,'#ffc75e45');
  for(let i=0;i<14;i++){
    const u=wrap(t*.55+i/14,1),rx=sin(i*16.7+u*3.3)*(33-24*u);
    c.globalAlpha=.78*sin(u*PI);
    oval(rx,62-121*u,1.1+i%5,1.1+i%5,i%4?'#ffea91':'#fff7c04f','#fff5c6',1);
  }
  c.globalAlpha=1;
  for(let i=0;i<2;i++){
    const u=wrap(t*.64+i/2,1);c.globalAlpha=.81*(1-u);
    oval(0,0,34+u*28,34+u*28,null,'#ffef91',1.5)
  }
  c.globalAlpha=1;
  for(let i=0;i<4;i++){
    const a=t*.31+i*PI/2, r=39+2*sin(t*4);
    arc(0,0,r,a-.35,a+.35,'#fff2ad',2);
    oval(cos(a)*r,sin(a)*r,2.5,2.5,'#fff9c2');
  }
  orb(0,sin(t*2.6)*4,20,t);
  c.restore()
}
function stream(y,dx,phase){
  const dir=dx<0?-1:1;
  c.save();c.translate(0,y);
  c.fillStyle=gradient(0,-65,0,65,[[0,'#48dbc900'],[.5,'#45dac223'],[1,'#48dbc900']]);c.fillRect(0,-65,1200,130);
  for(let i=0;i<tide.length;i++){
    const [x0,h,len,s]=tide[i],x=wrap(x0+phase*(.9+len*.002),1430)-112;
    const yy=h*109+sin(s+x*.025)*3.7;
    c.globalAlpha=(.2+.3*len/80)*(1-abs(h)*1.35)*min(1,abs(dx)/65)*max(0,min(1,(x-36)/132,(1150-x)/132));
    c.strokeStyle='#b2ffef';c.lineWidth=i%4===0?2.6:1.6;
    c.beginPath();c.moveTo(x-dir*len,yy+4*cos(s));c.quadraticCurveTo(x-dir*len*.42,yy+6*sin(s),x,yy);c.stroke();
    if(i%5===0){c.beginPath();c.moveTo(x-dir*7,yy-4);c.lineTo(x,yy);c.lineTo(x-dir*7,yy+4);c.stroke()}
    else if(i%3===0)oval(x,yy,2.6,2.6,null,'#cefff9',1);
  }
  c.restore()
}
function jelly(x,y,t,r) {
  c.save();c.translate(x,y);
  const w=sin(t*3.9);
  c.scale(r/40,r/40);fade(0,-3,89,'#e56fc843');
  for(let i=-3;i<=3;i++){
    const off=i*10.3;
    c.strokeStyle=i%2?'#ffabde80':'#eeabebbf';c.lineWidth=i%2?1.3:2.3;
    c.beginPath();c.moveTo(off,8);
    for(let f=0;f<6;f++)c.lineTo(off+f*2.3*sin(t*3+i*.74-f*1.26),9+f*(9.2+.8*cos(i*2.2))+.9*w*f);
    c.stroke()
  }
  c.scale(1+.07*w,1-.09*w);
  c.fillStyle=gradient(0,-29,0,17,[[0,'#ffedfded'],[.32,'#ffb6e5ca'],[.86,'#bc54bfbd'],[1,'#ffabe0aa']]);c.strokeStyle='#ffe2fc';c.lineWidth=1.8;
  c.beginPath();c.moveTo(-40,11);c.bezierCurveTo(-39,-43,39,-43,40,11);
  for(let i=40;i> -40;i-=16)c.quadraticCurveTo(i-8,21,i-16,11);c.closePath();c.fill();c.stroke();
  for(let i=-2;i<=2;i++){c.strokeStyle='#ffe1f589';c.lineWidth=1.5;c.beginPath();c.moveTo(i*3,-28);c.quadraticCurveTo(i*17,-19,i*15.6,12);c.stroke()}
  for(let i=0;i<8;i++)oval(-32+9.3*i,6+1.5*cos(i*2),2.15,2.15,'#fff1ff');
  oval(-12,-14,5,2.65,'#fffdfcba');oval(-4,-18,2,1.6,'#fffdfcda');
  c.restore()
}
function gauge(x,y,f,active,gold,panic,t){
  c.save();c.translate(x,y);
  if(panic>.02){c.globalAlpha=.28+sin(t*7)*.12;fade(0,2,64,'#ec603dff');c.globalAlpha=1}
  c.fillStyle='#02223cf2';c.strokeStyle=active?'#fff1ba':'#cbebe7ea';c.lineWidth=2;
  c.beginPath();c.roundRect(-36,-6,72,12,7);c.fill();c.stroke();
  c.fillStyle=gold?'#ffd154':panic>.04?'#ff7051':'#5cddd9';
  c.beginPath();c.roundRect(-33,-3.2,max(.1,66*f),6.4,4);c.fill();
  if(active){
    c.fillStyle='#ffeaab';c.beginPath();c.moveTo(-7,-21);c.lineTo(0,-13);c.lineTo(7,-21);c.closePath();c.fill()
  }
  c.restore()
}
window.deepArt={c,sea,orb,stream,vent,jelly,gauge,oval,arc,fade};
})();
