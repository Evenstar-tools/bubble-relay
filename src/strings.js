// The URL selects the language even when this page is opened as a local file.
const diveCopy=(()=>{
  'use strict';
  const url=new URL(location.href);
  const en=url.searchParams.get('lang')==='en';
  const byId=id=>document.getElementById(id);
  const language=byId('language');
  language.onclick=()=>{
    url.searchParams.set('lang',en?'zh':'en');
    location.href=url.href
  };
  if(en){
    const title='A Breath Between Us';
    const desc='Two divers, six passes, one shelter on the seafloor. Share air on the way down, solo or with a friend on one keyboard.';
    document.documentElement.lang='en';
    document.title=title;
    document.querySelector('meta[name="description"]').content=desc;
    const og=name=>document.querySelector('meta[property="og:'+name+'"]');
    og('title').content=title;
    og('description').content=desc;
    og('url').content+='?lang=en';
    og('image').content=og('image').content.replace('cover.png','cover-en.png');
    document.querySelector('h1').textContent='A Breath\nBetween Us';
    document.querySelector('.tagline').textContent='We dive. Bubbles rise.';
    byId('one').lastChild.textContent='Solo';
    byId('two').lastChild.textContent='Local Co-op';
    byId('water').setAttribute('aria-label','Swim left or right. Pass air to the diver above, catch the bubble and dive to the next air vent.');
    byId('pause').title='Pause · Esc';
    byId('pause').setAttribute('aria-label','Pause');
    byId('send').firstElementChild.textContent='Space';
    byId('send').lastElementChild.textContent='Pass air';
    byId('goHome').textContent='Back to the surface';
    byId('vertical').textContent='Rotate your device for a wider view.';
    language.lang='zh-CN';
    language.textContent='中文';
    language.title='切换到中文';
    language.setAttribute('aria-label',language.title)
  }

  const pick=(zh,english)=>en?english:zh;
  const diver=id=>id?pick('蓝','Blue'):pick('红','Red');
  return {
    soloHelp:pick('A D 或 ← → 游泳　·　空格送气　·　自动换人','A/D or ← → to swim  ·  Space to pass air and switch divers'),
    touchHelp:pick('左右拖动游泳　·　送气后自动换人','Drag to swim  ·  Passing switches divers'),
    duoHelp:pick('红  A D 移动 · 空格送气　　蓝  ← → 移动 · 回车送气','Red  A/D to swim, Space to pass   ·   Blue  ← → to swim, Enter to pass'),
    soloKeys:pick('← → 游泳　·　空格送气　·　自动换人','← → to swim  ·  Space to pass air and switch divers'),
    duoKeys:pick('红  A D ＋ 空格　　 蓝  ← → ＋ 回车','Red  A/D + Space   ·   Blue  ← → + Enter'),
    touchKeys:pick('左右拖动游泳　·　送气后自动换人','Drag to swim  ·  Pass air to switch divers'),
    touchDuo:pick('一人拖一个潜水员，下方的人点「送气」','Drag one diver each. The lower diver taps “Pass air”.'),
    unmute:pick('打开声音','Unmute'),
    mute:pick('关闭声音','Mute'),
    won:pick('两个人，都到了。','We both made it.'),
    paused:pick('暂停下潜','Dive paused'),
    lost:pick('差一口气','One breath short'),
    again:pick('再潜一次','Dive again'),
    resume:pick('继续下潜','Resume'),
    retry:pick('从这段再试','Retry this leg'),
    surface:pick('回到海面','Back to the surface'),
    restart:pick('从头开始','Start over'),
    vent:pick('游向金色气泉','Swim to the golden vent'),
    diveDuo:pick('蓝潜水员向下接力，红潜水员在上方接气','Blue dives. Red catches the next bubble.'),
    diveSolo:pick('会自动下潜，左右游向气泉','You dive automatically. Steer left or right.'),
    faster:pick('水流更急了','The current is stronger here.'),
    fork:pick('任选一处气泉','Choose either vent'),
    jelly:pick('水母的伞盖会碰破气泡','Jellyfish bells pop bubbles.'),
    last:pick('最后一次交接','One last pass'),
    aligned:pick('已经对准了','Lined up!'),
    below:pick('游到同伴下方','Swim below your partner'),
    firstPass:pick('把气泡送给同伴','Send a bubble to your partner'),
    meet:pick('迎上去接，借力下潜','Swim to the bubble for a faster dive'),
    right:pick('水流会把气泡推向右边','The current pushes right'),
    left:pick('水流会把气泡推向左边','The current pushes left'),
    gap:pick('看准空隙','Wait for an opening'),
    drag:pick('拖动上方的潜水员','Drag the upper diver'),
    swapped:pick('已换人，左右移动接气','You’re the upper diver now. Swim left or right.'),
    enter:pick('回车','Enter'),
    space:pick('空格','Space'),
    popped:pick('被水母碰破了，等它游开','Pop! Let the jellyfish pass.'),
    missed:pick('错过了，再送一口气','Missed it! Pass air again.'),
    catchHint(id,duo){
      if(!duo)return pick('接住气泡','Catch the bubble');
      return diver(id)+pick('潜水员，接住气泡',', catch the bubble!')
    },
    outOfAir(id,level){
      return diver(id)+pick('潜水员耗尽了氧气　·　已完成 '+level+' / 6 次交接',' ran out of air  ·  '+level+'/6 passes complete')
    },
    pace(diff,best){
      if(diff===null)return pick('纪录 '+best.toFixed(1)+' 秒','Best '+best.toFixed(1)+' s');
      if(!diff)return pick('与纪录持平','On pace');
      const delta=(Math.abs(diff)/10).toFixed(1);
      return diff>0?pick('快 '+delta+' 秒',delta+' s ahead'):pick('慢 '+delta+' 秒',delta+' s behind')
    },
    score(duo,time,perfect,diff){
      const parts=[(duo?pick('双人','Co-op'):pick('单人','Solo'))+' '+time.toFixed(1)+pick(' 秒',' s')];
      parts.push(perfect===6?pick('六次交接，一气呵成','Six perfect passes'):pick(perfect+' / 6 次一发接住',perfect+'/6 caught on the first try'));
      if(diff!==null){
        const delta=(Math.abs(diff)/10).toFixed(1);
        if(diff>0)parts.push(pick('刷新纪录，快了 '+delta+' 秒','New best by '+delta+' s'));
        else if(!diff)parts.push(pick('追平纪录','Matched your best'));
        else parts.push(pick('距纪录 '+delta+' 秒',delta+' s off your best'))
      }
      return parts.join(pick('　·　','  ·  '))
    }
  }
})();
