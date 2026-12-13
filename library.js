(() => {
  const home=document.querySelector('#home-activity-card');
  const css=document.createElement('style');
  css.textContent=`
#shelfEntry{display:flex!important;align-items:center;justify-content:space-between;gap:10px;width:100%;margin:12px 0;padding:14px 17px;border:1px solid #afb7f440;border-radius:17px;background:linear-gradient(110deg,#222c4cbb,#31233dcc);color:#ffeddb;font:600 17px Georgia,serif}
#shelfEntry small{font:13px system-ui;color:#d8d9ef}
#shelf{background:linear-gradient(150deg,#202a47,#151726 48%,#251c30);color:#f6eee8;border:1px solid #ffffff27;border-radius:22px;padding:0;width:min(94vw,700px);height:min(85dvh,810px);max-height:92dvh;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;font:15px/1.45 system-ui}
#shelf::backdrop{background:#050816bf}
#shelf header{position:sticky;top:0;z-index:2;padding:15px;background:#1b2239;border-bottom:1px solid #ffffff22}
#shelf :is(nav,section,article,header div){display:flex;align-items:center;gap:7px}
#shelf nav{overflow:auto;padding:8px 0 2px}
#shelf :is(button,input,select){font:inherit;min-width:0;min-height:43px;padding:8px 11px;border:1px solid #ffffff29;border-radius:13px;background:#ffffff0a;color:#fff;cursor:pointer}
#shelf nav button{white-space:nowrap;flex:none;font-size:14px}
#shelf button[aria-pressed=true],#shelf button:hover{background:#465375;color:#ffe2bf}
#shelf input{font-size:16px;flex:1}
#shelf option{background:#24283f}
#shelf main{padding:0 15px 22px;overflow-wrap:anywhere}
#shelf article{border-bottom:1px solid #ffffff18;padding:7px 0}
#shelf article button:first-child{background:none;text-align:left;flex:1;border:none;padding-left:2px;white-space:normal}
#shelf small{display:block;color:#bdc5df;font-size:13px;margin-top:3px}
#shelf h3{color:#ffdbb7;font:21px Georgia,serif;margin:20px 0 5px}
#shelf img{width:100%;border-radius:14px}
#shelf p{white-space:pre-line;margin:12px 0}
`;
  document.head.append(css);
  function el(parent,tag,label,fn){
    const e=document.createElement(tag);
    if(label)e.textContent=label;
    if(fn)e.onclick=fn;
    parent.append(e);
    return e;
  }
  const entry=el(home.parentNode,'button','Наш архив',open);
  entry.id='shelfEntry';home.before(entry);el(entry,'small','Поиск и подборки');
  const dlg=el(document.body,'dialog');dlg.id='shelf';dlg.setAttribute('aria-label','Наш архив');
  const head=el(dlg,'header'),line=el(head,'div'),input=el(line,'input'),author=el(line,'select');
  input.placeholder='Найти в архиве';author.setAttribute('aria-label','Автор');
  for(const a of ['Все','Диас','Лиза'])el(author,'option',a);
  el(line,'button','×',()=>dlg.close()).setAttribute('aria-label','Закрыть');
  const nav=el(head,'nav'),main=el(dlg,'main');
  let mode,stars,games,owner,revision=0,limit=35,error;
  const tabs=['Лента','Фото и видео','Музыка','Стихи','Игры','Избранное','Очередь'];
  tabs.forEach(x=>el(nav,'button',x,()=>{mode=x;limit=35;render()}));
  input.oninput=author.onchange=()=>{limit=35;render()};
  dlg.onclose=()=>{revision++;main.replaceChildren();games=[];stars=[]};
  function list(key){try{return JSON.parse(uGet(key)||'[]')}catch{return []}}
  function queue(){return list('shelfQueue').filter(id=>songsDatabase.some(s=>s.id===id))}
  function store(ids){uSet('shelfQueue',JSON.stringify(ids))}
  window.shelfNext=async dir=>{
    const q=queue(),i=q.indexOf(currentlyOpenSongId);
    if(i<0||uGet('shelfPlay')!=='1')return false;
    await prepareSong(q[(i+dir+q.length)%q.length],{autoplay:true});return true;
  };
  document.getElementById('song-audio').addEventListener('ended',()=>{
    if(currentUser&&queue().indexOf(currentlyOpenSongId)<queue().length-1)window.shelfNext(1);
  });
  function entries(){
    const add=(arr,kind)=>arr.map(x=>({...x,kind,by:x.created_by?(x.created_by===currentUser.id)===(currentRole==='admin')?'Диас':'Лиза':'',d:new Date(x.created_at||x.date),title:x.title||x.caption||x.original_name||kind}));
    return [...add(songsDatabase,'Музыка'),...add(poemsDatabase,'Стихи'),...add(galleryAlbums,'Альбом'),...add(galleryItems,'Кадр'),...add(games,'Игры')].sort((a,b)=>(+b.d||0)-(+a.d||0));
  }
  async function open(){
    owner=currentUser.id;mode=tabs[0];stars=list('shelfStars');games=[];error='';input.value='';author.selectedIndex=0;limit=35;
    dlg.showModal();render();
    if(shelterDemo)return;
    const rev=owner;
    const [a,b]=await Promise.all([sb.rpc('shelter_library'),sb.rpc('shelter_stars')]);
    if(!dlg.open||rev!==currentUser?.id)return;
    games=a.data||[];stars=b.data||stars;
    if(a.error||b.error)error='Часть архива пока недоступна.';
    render();
  }
  async function view(x){
    if(x.kind==='Игры'){
      const rev=++revision;
      main.textContent='Открываю историю…';
      const {data}=await sb.rpc('shelter_library',{p_id:x.id});
      if(revision!==rev||owner!==currentUser?.id)return;
      main.replaceChildren();el(main,'button','Все истории',render);el(main,'h3',x.title);
      if(!data)el(main,'p','Пока не удалось открыть историю.');
      for(const turn of data||[]){
        el(main,'p',turn.actor+' · '+turn.move);el(main,'small',turn.text);
        if(turn.image){const img=el(main,'img');img.loading='lazy';img.alt='Сцена игры';signedMedia(turn.image).then(url=>{if(url&&img.isConnected)img.src=url})}
      }
      dlg.scrollTop=0;return;
    }
    if(dlg.open)dlg.close();
    const music=x.kind==='Музыка',poem=x.kind==='Стихи';
    if(!poem)orbitNavigate('tab-media');
    orbitNavigate(poem?'tab-poems':music?'tab-songs':'tab-gallery');
    if(music){uSet('shelfPlay',mode==='Очередь'?'1':'0');return openSongPlayer(x.id)}
    if(poem)return openPoemScroll(x.id);
    await openGalleryAlbum(x.album_id||x.id);if(x.album_id)await openGalleryItem(x.id);
  }
  window.shelfRoute=()=>{
    const url=new URL(location.href),id=url.searchParams.get('item');
    if(!id)return;
    url.searchParams.delete('item');history.replaceState(history.state,'',url);
    const item=entries().find(x=>x.id===id);if(item)view(item);
  };
  function render(){
    revision++;main.replaceChildren();dlg.scrollTop=0;
    for(const b of nav.children)b.setAttribute('aria-pressed',String(mode===b.textContent));
    if(error)el(main,'small',error);
    const q=queue(),today=new Date(),needle=input.value.toLowerCase().trim();
    const items=entries().filter(x=>(!author.selectedIndex||x.by===author.value)&&[x.title,x.text,x.subtitle,x.description,x.by].join(' ').toLowerCase().includes(needle)&&
      (mode===tabs[0]||mode===x.kind||mode===tabs[1]&&['Кадр','Альбом'].includes(x.kind)||mode==='Избранное'&&stars.includes(x.kind+x.id)||mode==='Очередь'&&q.includes(x.id)));
    if(mode==='Очередь'){
      items.sort((a,b)=>q.indexOf(a.id)-q.indexOf(b.id));
      const bar=el(main,'nav');
      if(q.length){
        el(bar,'button','▶ Слушать',()=>{uSet('shelfPlay','1');dlg.close();prepareSong(q[0],{autoplay:true})});
        el(bar,'button','Сохранить подборку',()=>{
          const name=prompt('Название подборки')?.trim();if(!name)return;
          uSet('shelfMix',JSON.stringify([...list('shelfMix').filter(m=>m.name!==name),{name,ids:q}]));render();
        });
      }
      for(const m of list('shelfMix'))el(bar,'button',m.name,()=>{store(m.ids);render()});
      el(main,'small','Очередь и подборки сохраняются на этом устройстве.');
    }
    let last='';
    function row(x){
      const r=el(main,'article'),key=x.kind+x.id,fav=stars.includes(key);
      const b=el(r,'button',x.title,()=>view(x));el(b,'small',[x.kind,x.by,x.kind==='Игры'?(x.done?'Финал':'В процессе')+' · '+x.count+' ход.':''].filter(Boolean).join(' · '));
      if(x.kind==='Музыка')el(r,'button',q.includes(x.id)?'−':'+',()=>{store(q.includes(x.id)?q.filter(i=>i!==x.id):q.concat(x.id));render()}).setAttribute('aria-label',q.includes(x.id)?'Убрать из очереди':'В очередь');
      if(['Музыка','Стихи','Альбом'].includes(x.kind))el(r,'button',fav?'★':'☆',async e=>{
        e.currentTarget.disabled=true;
        const res=shelterDemo?{}:await sb.rpc('shelter_stars',{entry:key,flag:!fav});
        if(owner!==currentUser?.id)return;
        if(res.error)error='Не удалось сохранить избранное.';
        else{stars=res.data||(fav?stars.filter(i=>i!==key):stars.concat(key));uSet('shelfStars',JSON.stringify(stars))}
        render();
      }).setAttribute('aria-label','Избранное');
    }
    if(mode===tabs[0])for(const months of [1,12]){
      const date=new Date(today);date.setMonth(date.getMonth()-months);
      const flash=items.filter(x=>x.d.toDateString()===date.toDateString());
      if(flash.length){el(main,'h3',months===1?'Месяц назад':'Год назад');flash.forEach(row)}
    }
    for(const x of items.slice(0,limit)){
      const day=isNaN(+x.d)?'Без даты':x.d.toLocaleDateString('ru',{day:'numeric',month:'long',year:'numeric'});
      if(day!==last&&mode!=='Очередь'){el(main,'h3',day);last=day}
      row(x);
    }
    if(items.length>limit)el(main,'button','Показать ещё',()=>{limit+=35;render()});
    if(!items.length)el(main,'p',mode==='Очередь'?'Добавь песни кнопкой «+» в разделе «Музыка».':'Здесь пока пусто.');
  }
})();