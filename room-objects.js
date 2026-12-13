function makeRoomObjects({$,layer,active,feedback,showPanel,reduced,toggle}){
 const spots=$('spots'),controls=$('controls');
 let state={},ctx,wind,token=0,mode='',index=0,pages=[],sound=false;
 const song=document.getElementById('song-audio');
 $('sky').insertAdjacentHTML('afterend','<div class="glass"></div><div class="fabric left"></div><div class="fabric right"></div>');
 spots.insertAdjacentHTML('beforebegin','<div class="flame"></div><div class="lid"></div><div class="treasure">26 мая ♥</div>');
 const right=spots.querySelector('[aria-label="Шторы"]').cloneNode(false);
 right.style.left='70%';right.style.height='22%';right.style.top='23%';right.className='secret';
 right.tabIndex=-1;right.setAttribute('aria-label','Правая штора');right.onclick=()=>interact('curtains');spots.append(right);
 $('cat').querySelector('.attic-row').insertAdjacentHTML('beforeend','<button id="attic-call">Позвать</button>');
 $('call').onclick=()=>interact('called');
 $('tilt').before(Object.assign(document.createElement('button'),{id:'attic-sound',textContent:'Звук'}));
 $('sound').setAttribute('aria-pressed','false');
 function hush(){if(wind){wind.stop();wind.disconnect();wind=null}}
 function noise(long=false){
   if(!sound||!active()||!ctx)return;
   const n=ctx.createBuffer(1,Math.floor(ctx.sampleRate*(long?2:.28)),ctx.sampleRate);
   const data=n.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(long?1:Math.sin(Math.PI*i/data.length));
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   src.buffer=n;filter.frequency.value=long?(/дожд|ливен/i.test(document.getElementById('dedovsk-condition').textContent)?2400:360):1250;
   gain.gain.value=long?.065:.15;
   src.connect(filter).connect(gain).connect(ctx.destination);src.loop=long;src.start();if(long)wind=src;
 }
 $('sound').onclick=async()=>{
   try{
    if(!sound){ctx??=new AudioContext();await ctx.resume()}
    sound=!sound;$('sound').setAttribute('aria-pressed',sound);
    hush();if(sound)noise(!!state.window);
    feedback(sound?'Звуки комнаты включены.':'Звуки комнаты выключены.');
   }catch{feedback('Браузер не разрешил звук.')}
 };
 const modal=document.createElement('dialog');modal.id='room-object';
 modal.innerHTML='<header><strong></strong><button aria-label="Закрыть">×</button></header><article></article><footer><button aria-label="Назад">‹</button><span></span><button aria-label="Вперёд">›</button></footer>';
 document.body.append(modal);
 const main=modal.querySelector('article'),title=modal.querySelector('strong'),count=modal.querySelector('footer span');
 const [close,prev,next]=modal.querySelectorAll('button');
 close.onclick=()=>modal.close();
 modal.onclose=()=>{token++;main.replaceChildren();pages=[];mode=''};
 const titles={poems:'Книга стихов',gallery:'Наши фотографии',songs:'Граммофон',scope:'Звёздное небо',calendar:'Календарь'};
 function describe(v){
   const labels={curtains:['Шторы раздвинуты.','Шторы закрыты.'],window:['Окно закрыто.','Окно открыто.'],unlit:['Свеча горит.','Свеча погасла.'],chest:['Шкатулка закрыта.','На дне шкатулки ваша дата знакомства — 26 мая.'],called:['Кот вернулся на ковёр.','Кот запрыгнул на диван.']};
   return labels[v]?.[Number(!!state[v])]||(state[v]?'Ты встаёшь с дивана.':'Ты садишься у окна.');
 }
 function applyScene(s){
  state=s;
  for(const k of ['curtains','window','unlit','chest','called','seat_admin','seat_user'])layer.classList.toggle('is-'+k,!!s[k]);
  spots.querySelector('[aria-label="Желание"]').hidden=!!s.curtains;
  spots.querySelector('[aria-label="Окно"]').hidden=!!s.curtains;
  $('call').textContent=s.called?'На ковёр':'Позвать';
  if(!s.window)hush();else if(!wind)noise(true);
 }
 function stopRoom(reset){
  hush();token++;if(modal.open)modal.close();
  if(reset){applyScene({});sound=false;$('sound').setAttribute('aria-pressed','false')}
 }
 async function interact(key){
   noise();
   if(!titles[key])return toggle(key==='seat'?'seat_'+currentRole:key);
   const request=++token;
   mode=key;index=0;pages=[];modal.dataset.mode=mode;title.textContent=titles[key];
   main.textContent='Открываю…';count.textContent='';prev.disabled=next.disabled=true;modal.showModal();
   try{
    if(!shelterDemo){
      if(mode==='poems'&&!poemsDatabase.length)await loadRemotePoems();
      if(mode==='gallery'&&!galleryItems.length)await loadGallery();
      if(mode==='songs'&&!songsDatabase.length)await loadSongs();
    }
    if(request!==token||!active())return;
    if(mode==='poems')pages=poemsDatabase.flatMap(p=>String(p.text).match(/[\s\S]{1,330}(?:\s+|$)|[\s\S]{1,330}/g)?.map(text=>({title:p.title,text}))||[]);
    if(mode==='gallery')pages=galleryItems.filter(i=>i.media_type==='image');
    if(mode==='songs')pages=songsDatabase;
    if(mode==='calendar')pages=Array.from({length:25},(_,i)=>new Date(new Date().getFullYear(),new Date().getMonth()+i-12,1));
    if(mode==='scope')pages=['Кассиопея','Большая Медведица','Лебедь'];
    if(!pages.length){main.textContent='Здесь пока пусто.';return}
    index=mode==='calendar'?12:Math.min(pages.length-1,Math.max(0,Number(uGet('room-page-'+mode))||0));
    render();
   }catch{if(request===token)main.textContent='Не удалось открыть. Попробуй ещё раз.'}
 }
 function turn(delta){
   if(!pages.length)return;
   const dest=index+delta;if(dest<0||dest>=pages.length)return;
   index=dest;noise();render();
   if(!reduced.matches)main.animate([{transform:'perspective(600px) rotateY('+(-delta*32)+'deg)',opacity:.5},{transform:'none',opacity:1}],{duration:370});
 }
 prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);
 modal.onkeydown=e=>{if(e.key==='ArrowRight')turn(1);if(e.key==='ArrowLeft')turn(-1)};
 let start;
 main.ontouchstart=e=>{start=e.touches[0]};
 main.ontouchend=e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.clientX;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY))turn(dx<0?1:-1);start=null};
 async function render(){
  const rev=++token,item=pages[index];
  main.replaceChildren();main.scrollTop=0;title.textContent=titles[mode];
  count.textContent=(index+1)+' / '+pages.length;prev.disabled=index===0;next.disabled=index===pages.length-1;
  uSet('room-page-'+mode,index);
  if(mode==='poems'){
   const h=document.createElement('h2'),p=document.createElement('p');h.textContent=item.title;p.textContent=item.text;main.append(h,p);
  }else if(mode==='gallery'){
   try{
    const src=await signedMedia(item.file_path);if(rev!==token)return;if(!src)throw Error();
    const img=new Image();img.alt='Фото из вашей галереи';img.onerror=()=>{if(token===rev)main.textContent='Фото не загрузилось.'};img.src=src;main.append(img);
   }catch{if(rev===token)main.textContent='Фото недоступно.'}
  }else if(mode==='songs'){
   main.innerHTML='<div class="disc"></div><p></p><button></button>';
   main.querySelector('p').textContent=item.title;
   const btn=main.querySelector('button');updateDisc();
   btn.onclick=async()=>{
    btn.disabled=true;
    try{
     if(song.dataset.songId!==item.id){if(!await prepareSong(item.id))throw Error()}
     if(rev!==token)return;
     if(song.paused)await song.play();else song.pause();
    }catch{btn.textContent='Повторить воспроизведение'}finally{btn.disabled=false}
   };
  }else if(mode==='calendar'){
   title.textContent=item.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
   const grid=document.createElement('div');grid.className='paper-month';
   for(const day of 'Пн Вт Ср Чт Пт Сб Вс'.split(' '))grid.append(Object.assign(document.createElement('b'),{textContent:day}));
   for(let d=1;d<=new Date(item.getFullYear(),item.getMonth()+1,0).getDate();d++){
     const cell=document.createElement('span');cell.textContent=d;
     if(d===1)cell.style.gridColumnStart=(item.getDay()+6)%7+1;
     if(new Date(item.getFullYear(),item.getMonth(),d).toDateString()===new Date().toDateString())cell.className='today';
     grid.append(cell);
   }main.append(grid);
  }else{
   const coords=['13,64 31,28 46,54 67,23 86,45','9,27 23,24 36,34 47,46 70,37 83,60 58,71 47,46','20,81 50,48 71,16 50,48 18,25 50,48 84,69'][index];
   title.textContent=item;
   main.innerHTML=`<svg viewBox="0 0 100 100"><polyline points="${coords}" fill="none" stroke="#ffd9a7" stroke-width=".4"/>${coords.split(' ').map(p=>{const [x,y]=p.split(',');return '<circle cx="'+x+'" cy="'+y+'" r="1.3" fill="#fff"/>'}).join('')}</svg>`;
  }
 }
 function updateDisc(){
   if(mode!=='songs'||!main.querySelector('button'))return;
   const playing=!song.paused&&song.dataset.songId===pages[index]?.id;
   main.querySelector('.disc').classList.toggle('spinning',playing);
   main.querySelector('button').textContent=playing?'Пауза':'Поставить пластинку';
 }
 song.addEventListener('play',updateDisc);song.addEventListener('pause',updateDisc);
 return {interact,applyScene,describe,stopRoom};
}
