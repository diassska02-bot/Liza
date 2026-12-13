(()=>{
const panel=document.createElement('details');
panel.id='days';
panel.innerHTML=`<summary>✦　Наш день <small>Поиск · Избранное · Капсулы</small></summary>
<section><p id="brief"></p><div id="mission"></div><details style="margin:12px 0"><summary>Вести с чердака</summary><p id="serial"></p></details>
<div class="row" id="vibe"></div><div id="daylist"></div>
<form class="row"><select aria-label="Тип"></select><input aria-label="Дата по Москве" type="date" required>
<input aria-label="Текст" placeholder="Напомнить о…" required maxlength="100"><button>Сохранить</button></form>
<small>По Москве · повторения проверяются с прогнозами, начиная с 07:00</small><p id="daystatus" role="status"></p>
<div class="row"><input type="search" placeholder="Найти стих, песню, альбом" aria-label="Поиск"><button id="stars" aria-pressed="false">☆ Избранное</button></div>
<div class="row"><select id="dayorder" aria-label="Упорядочить"><option value="base">По разделам</option><option value="alpha">По алфавиту</option><option value="new">Сначала новые</option></select></div><small id="arrange"></small><div id="results"></div></section>`;
document.querySelector('.bal-tools').after(panel);
const get=s=>panel.querySelector(s),status=get('#daystatus'),form=get('form'),[type,date,title,save]=form.elements;
const labels={daily:'Каждый день',weekly:'Каждую неделю',rainD:'Дождь · Дедовск',snowD:'Снег · Дедовск',rainA:'Дождь · Алматы',snowA:'Снег · Алматы',capsule:'Капсула времени',mood:'Сегодня'};
for(const k in labels)if(k!=='mood')type.add(new Option(labels[k],k));
type.onchange=()=>{title.maxLength=type.value==='capsule'?800:100;title.placeholder=title.maxLength===800?'Для нас в будущем…':'Напомнить о…'};
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'});
const add=(p,t,fn)=>{const e=document.createElement(fn?'button':'div');e.textContent=t;if(fn)e.onclick=fn;p.append(e);return e};
let busy=false;
async function sync(op='read',val='',start_day=null){
 if(busy||!currentUser)return;
 const user=currentUser.id;busy=save.disabled=true;status.textContent='';
 try{
 if(shelterDemo){status.textContent='В предпросмотре запись отключена.';return}
 const {data,error}=await sb.rpc('shelter_days',{op,val,start_day});
 if(!panel.open||currentUser?.id!==user)return;
 if(error)throw error;
 if(op!=='read'){status.textContent='Готово';if(start_day)title.value=''}
 const list=get('#daylist');list.replaceChildren();
 for(const item of data){
 const who=item.mine?'Ты':currentRole==='admin'?'Лиза':'Диас';
 const row=add(list,who+' · '+labels[item.kind]+(item.kind==='mood'?'':' · '+item.date.split('-').reverse().join('.'))+'\n'+(item.title??'Запечатано до указанной даты'));
 if(item.mine&&!['capsule','mood'].includes(item.kind))add(row,'Остановить',()=>sync('stop',item.id));
 }
 }catch{status.textContent='Не удалось обновить. Проверь дату и подключение.'}finally{busy=save.disabled=false}
}
form.onsubmit=e=>{e.preventDefault();if(title.value.trim())sync(type.value,title.value.trim(),date.value)};
for(const v of ['☀ В ресурсе','☾ Усталость','♡ Хочу обнять','☂ Грустно'])add(get('#vibe'),v,()=>sync('mood',v));
let only=false,loadingStars=false;
async function stars(entry=null,flag=null){
 if(loadingStars||!currentUser||shelterDemo)return;
 const uid=currentUser.id;
 loadingStars=true;
 try{
  const {data,error}=await sb.rpc('shelter_stars',{entry,flag});
  if(currentUser?.id!==uid)return;
  if(error)throw error;
  uSet('dayFavorites',JSON.stringify(data));
  if(panel.open)search();
 }catch{status.textContent='Не удалось синхронизировать избранное. Открой раздел ещё раз.'}
 finally{loadingStars=false}
}
function search(){
 const result=get('#results'),q=get('[type=search]').value.trim().toLowerCase(),f=new Set(JSON.parse(uGet('dayFavorites')||'[]'));
 result.replaceChildren();
 const all=[['Стихи',poemsDatabase,'tab-poems',id=>openPoemScroll(id)],['Музыка',songsDatabase,'tab-songs',id=>prepareSong(id,{showFull:true,autoplay:true})],['Альбом',galleryAlbums,'tab-gallery',id=>openGalleryAlbum(id)]]
 .flatMap(([group,items,tab,fn])=>items.map(item=>({item,tab,group,fn,key:group+item.id})));
 const matches=all.filter(x=>(!only||f.has(x.key))&&[x.item.title,x.item.subtitle,x.item.body].join(' ').toLowerCase().includes(q));
 if(!matches.length)add(result,only?'Добавляй в избранное звёздочкой.':'Ничего не найдено');
 const order=get('#dayorder').value;
 if(order==='alpha')matches.sort((a,b)=>a.item.title.localeCompare(b.item.title,'ru'));
 if(order==='new')matches.sort((a,b)=>String(b.item.created_at||'').localeCompare(String(a.item.created_at||'')));
 const counts=new Map();
 for(const x of matches){const word=x.item.title.trim().split(/\s+/)[0].toLowerCase();if(word.length>3)counts.set(word,(counts.get(word)||0)+1)}
 const repeated=[...counts].find(([,count])=>count>1);
 get('#arrange').textContent=repeated?'В названиях повторяется «'+repeated[0]+'». Можно собрать их вместе через поиск.':'';
 if(order==='base'&&!q&&!only&&all.length){
 const pick=all[Math.floor(Date.parse(day())/86400000)%all.length];
 matches.splice(matches.indexOf(pick),1);matches.unshift(pick);
 add(result,'Воспоминание дня');
 }
 matches.forEach(({item,tab,group,fn,key})=>{
 const row=add(result,'');row.className='row';
 add(row,group+' · '+item.title,()=>{orbitNavigate(tab);fn(item.id)});
 const star=add(row,f.has(key)?'★':'☆',()=>{if(!shelterDemo)return stars(key,!f.has(key));if(f.has(key))f.delete(key);else f.add(key);uSet('dayFavorites',JSON.stringify([...f]));search()});
 star.setAttribute('aria-label','Избранное · '+item.title);star.setAttribute('aria-pressed',String(f.has(key)));
 });
}
get('#dayorder').onchange=search;get('[type=search]').oninput=search;
get('#stars').onclick=e=>{only=!only;e.target.setAttribute('aria-pressed',String(only));search()};
panel.ontoggle=()=>{
 get('#daylist').replaceChildren();get('#results').replaceChildren();
 if(!panel.open||!currentUser)return;
 date.min=date.value=day();
 const n=Math.floor(Date.parse(day())/86400000)+(currentRole==='admin'?1:0);
 const tasks=['Спрячь в комнате записку с вашей шуткой.','Подбери песню под сегодняшний вечер.','Пришли фото детали, которая напомнила о вас.','Придумай название фильма про ваш день.','Вспомни первое сообщение, над которым вы смеялись.','Поделись самым забавным моментом дня.','Оставь комплимент без слова «люблю».'];
 const diary=['Пётр выдал коту ключи от обсерватории. Велел сторожить Большую Медведицу. Кот уточнил, какого она размера.','К утру Медведица исчезла. На стекле остался мокрый нос и записка «Ушла за малиной».','Пётр созвал ангелов на поиски. Кот тем временем продавал билеты на пустой участок неба.','Кассу конфисковали. В ней оказалось три пуговицы и обещание погладить кота в четверг.','Под ковром нашлись семь ярких точек. Стоило соединить их ниткой, как с кухни донеслось рычание.','Медведица вернулась с вареньем. Оказывается, она просто хотела посмотреть на звёзды снизу.','Теперь по воскресеньям Пётр сам водит созвездия гулять. Коту поручили выбрать следующего дежурного.'];
 const chapter=Math.floor(Date.parse(day())/86400000)%diary.length;
 get('#serial').textContent='Глава '+(chapter+1)+' · '+diary[chapter];
 get('#mission').textContent='Тайное задание · '+tasks[n%tasks.length];
 get('#brief').textContent=document.querySelector('#home-activity-list')?.innerText.trim().slice(0,360)||'Новых событий нет';
 search();sync();stars();
};
new MutationObserver(()=>{if(document.body.dataset.tab!=='tab-home'){panel.open=false;title.value='';get('[type=search]').value=''}}).observe(document.body,{attributes:true,attributeFilter:['data-tab']});
})();
