(() => {
  const $ = id => document.getElementById(id);
  const weather = $('pan-weather');
  const paths = {
    sun:'M12 6a6 6 0 1 0 .1 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1',
    moon:'M21 14A9 9 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z',
    cloud:'M5 17a4 4 0 0 1 0-8 6.6 6.6 0 0 1 13 0 4 4 0 1 1 0 8Z',
    snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1',
    fog:'M4 6h16M1 10h16M7 14h16M4 18h14'
  };
  for (const [city,name] of [['dedovsk','Дедовск'],['almaty','Алматы']]){
    const block=document.createElement('div');
    block.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path/></svg><span>'+name+'</span><b></b><small></small>';
    weather.append(block);
    const read=id=>$(city+'-'+id).textContent;
    function update(){
      const icon=read('icon');
      const shape={'☀️':'sun','🌙':'moon','🌫️':'fog','❄️':'snow'}[icon]||'cloud';
      const rain=['🌧️','🌦️','⛈️'].includes(icon);
      block.querySelector('path').setAttribute('d',paths[shape]+(rain?'M7 19l-1 2m6-2-1 2m6-2-1 2':''));
      block.querySelector('b').textContent=read('temp').replace('°C','°');
      const details=read('time')+' · '+read('condition');
      block.querySelector('small').textContent=details;
      block.title=details;
    }
    new MutationObserver(update).observe($(city+'-weather-bar'),{childList:true,subtree:true,characterData:true});
    update();
  }
  const banner=$('calendar-due-banner'), due=$('bal-due');
  const activity=$('home-activity-list'), more=$('bal-more');
  function updateCount(){
    const remaining=activity.childElementCount-2;
    more.hidden=remaining<=0;
    if(more.hidden)activity.classList.remove('expanded');
    const expanded=activity.classList.contains('expanded');
    more.setAttribute('aria-expanded',String(expanded));
    more.textContent=expanded?'Свернуть':'Показать ещё · '+remaining;
  }
  more.onclick=()=>{activity.classList.toggle('expanded');updateCount()};
  new MutationObserver(updateCount).observe(activity,{childList:true});
  updateCount();
  function showDue(){
    due.replaceChildren();
    if(banner.hidden || !currentUser)return;
    const date=moscowParts().iso;
    for(const r of remindersForDate(date).filter(r=>!r.completed_at)){
      const row=document.createElement('button');
      row.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#orbit-icon-cal"/></svg>';
      row.append(document.createTextNode(r.title));
      row.onclick=()=>openCalendarReminderDate(date);
      due.append(row);
    }
  }
  new MutationObserver(showDue).observe(banner,{attributes:true,childList:true});
  if(shelterDemo && currentUser)showDue();
  function sync(){
    const tab=document.body.dataset.tab;
    document.querySelectorAll('.edition-nav button').forEach(b=>{
      if(b.getAttribute('onclick').includes("'"+tab+"'"))b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    });
  }
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-tab']});
  sync();
  if(shelterDemo){
    const menu=$('sidebar');
    document.querySelectorAll('.shelter-preview-accounts,.shelter-preview-weather').forEach(el=>menu.append(el));
  }
})();
document.body.append(document.querySelector('.bal-dock'));

function refreshBalconyGame(){
  const saved=currentUser&&readSavedStarGame();
  document.getElementById('bal-score').textContent=saved?
    'На паузе · '+Math.ceil(saved.remainingMs/1000)+' с':gameHighScore?'Рекорд · '+gameHighScore:'Мини-игра';
  document.querySelector('.bal-game span').lastChild.textContent=saved?'Продолжить':'Играть';
}
function openGameChat(){
  const dialog=document.getElementById('bal-dialog');
  const letters=document.getElementById('tab-letters');
  if(!currentUser||dialog.open||!['tab-catcher','tab-story'].includes(document.body.dataset.tab))return;
  pauseStarGame();
  const marker=document.createComment('chat');
  letters.before(marker);
  dialog.append(letters);
  const back=letters.querySelector('.chat-header .back-btn');
  const oldAction=back.onclick;
  back.textContent='К игре';
  back.onclick=()=>dialog.close();
  dialog.onclose=()=>{
    back.textContent='Главная';
    back.onclick=oldAction;
    marker.replaceWith(letters);
    if(document.body.dataset.tab==='tab-letters')openChat();
  };
  dialog.showModal();
  openChat();
}

// Morph the line and its stars together. An open outline connects the two lobes.
(() => {
  const heart=document.querySelector('.sky-heart');
  const points=[...heart.querySelectorAll('circle')];
  const origin=points.map(el=>[+el.getAttribute('cx'),+el.getAttribute('cy')]);
  const second=[[58,58],[34,51],[9,36],[21,20],[43,25],[56,43],[72,31],[95,14],[111,38],[85,51]];
  const ns='http://www.w3.org/2000/svg';
  function animate(el,attributeName,a,b){
    const motion=document.createElementNS(ns,'animate');
    for(const [k,v] of Object.entries({attributeName,values:[a,a,b,b,a].join(';'),dur:'24s',repeatCount:'indefinite',
      keyTimes:'0;.35;.55;.8;1',calcMode:'spline',keySplines:Array(4).fill('.42 0 .58 1').join(';')}))motion.setAttribute(k,v);
    el.append(motion);
  }
  const line=coords=>'M'+coords.map(pair=>pair.join(' ')).join(' L')+'Z';
  const pref=matchMedia('(prefers-reduced-motion: reduce)');
  function toggle(){
    heart.querySelectorAll('animate').forEach(el=>el.remove());
    if(pref.matches)return;
    animate(heart.querySelector('path'),'d',line(origin),line(second));
    points.forEach((el,i)=>['cx','cy'].forEach((attr,j)=>animate(el,attr,origin[i][j],second[i][j])));
  }
  toggle();
  pref.addEventListener('change',toggle);
})();
if(shelterDemo){
  previewStarPhrases.push('Рыжая моя, я бы сейчас подвинулся и отдал тебе тёплую половину пледа.',
    'Умничка моя, я видел, сколько ты сегодня сделала. Давай теперь выдохнем вместе.',
    'Родная, я люблю тебя даже в те дни, когда ты сама себе не очень нравишься.');
  const scene=new URLSearchParams(location.search).get('scene');
  if(['day','night'].includes(scene)){
    const restore=()=>{
      if(document.body.classList.contains('time-'+scene))return;
      document.body.classList.remove('time-day','time-night','time-morning','time-evening');
      document.body.classList.add('time-'+scene);
    };
    restore();
    new MutationObserver(restore).observe(document.body,{attributeFilter:['class']});
  }
}
