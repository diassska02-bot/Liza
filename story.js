(() => {
'use strict';
const scenes = [
 ['Свет в окне','Последний фуникулёр ушёл без вас. Над обрывом стоит дом смотрителя. В окне кто-то пишет пальцем по стеклу «Не отвечайте, если услышите свой голос». Как попасть внутрь?',
 ['Через парадную','По лестнице на балкон','Через оранжерею'],
 ['Из-за парадной двери тебя зовут твоим же голосом.','Верхняя ступенька висит в воздухе.','В оранжерее за каждым листом прячется чей-то рот.'],
 'Латунный ключ','В прихожей на гвозде остался ключ, тёплый от чужой руки.','Дом повторяет ваши имена. Кожу на руках обжигает иней.'],
 ['Чужие шаги','Где-то наверху играет вальс. Смотритель оставил в журнале одну строчку «До башни не доберётся тот, кто пойдёт за музыкой». Где искать проход?',
 ['В библиотеке','В кухне','В зимнем саду'],
 ['На книжных полках дрожат в такт корешки.','В кухне ложечка отбивает ритм о край чашки.','В зимнем саду тени танцуют вальс.'],
 'План башни','Под половицей нашёлся план со стрелкой на крышу.','Пока длился вальс, за окнами прошла ещё одна зима.'],
 ['Слепая башня','Телескоп сам поворачивается к городу. На стене три диска. Смотритель выцарапал у окуляра «Покажи мне то, что светит своим светом». Какой диск вставить?',
 ['Медный','Стеклянный','Костяной'],
 ['На меди проступает отражение луны.','В стекле отражаются огни города.','Костяной диск гаснет, если прикрыть свечу.'],
 'Осколок звезды','В ладонь из окуляра падает крошечная звезда.','Вместо города в линзе видна ваша комната. Изнутри кто-то стучит.'],
 ['Минута тишины','Часы остановились за минуту до рассвета. На столе три колокольчика и записка «Разбуди меня голосом, у которого нет эха».',
 ['Позвонить в левый','В средний','В правый'],
 ['Слева на каждый звон отвечает подвал.','Среднему вторит колокол за рекой.','Правый звенит дважды от одного касания.'],
 'Язык колокола','Стрелка вздрагивает. Под колоколом блестит серебро.','Эхо возвращается с криком. На циферблате появляется лишняя стрелка.'],
 ['Обратный путь','Внизу ждут три кабины фуникулёра. В каждой сидит один и тот же смотритель. «Только живые оставляют следы», — шепчет рация. В какую сесть?',
 ['В синюю','В красную','В белую'],
 ['У синей кабины снег лежит ровным слоем.','К красной ведут следы, которые обрываются за метр до двери.','У белой кабины нет следов даже под ногами смотрителя.'],
 'Билет домой','Кондуктор пробивает билет. На нём стоит сегодняшняя дата.','Двери захлопнулись. В зеркале кабины осталось ещё одно лицо.']
];
const post=[
 ['Посылка для двоих','На балкон приземлился почтовый спутник. Из люка высунулся рыжий кот в фуражке. «Срочная доставка с Земли на Землю. Придётся лететь через Луну. В какой бак я залил топливо?»',
 ['Полосатый','Круглый','Синий'],['Из полосатого пахнет сгущёнкой.','В круглом плавает золотая рыбка.','На синем написано «Квас».'],
 'Значок пилота','Спутник легко оторвался от перил. Кот торжественно произвёл вас в пилоты.','Пришлось толкать спутник с балкона. Кот вычел это из премии.'],
 ['Пробка у Луны','На подлёте к Луне встали семь тысяч курьеров. Диспетчер разрешил воспользоваться служебным тоннелем. Ищите тот, где нет очереди.',
 ['Через кратер','Под кольцом','Вдоль маяка'],['У кратера таксист уже успел вырастить бороду.','Под кольцом идёт турнир по домино среди ожидающих.','У маяка раздают талончики с шестизначными номерами.'],
 'Пропуск','Шлагбаум поднялся. Кот заурчал марш победы.','Очередь двигалась со скоростью одной улитки в четверг.'],
 ['Как звучит дом','Радио ловит три канала. На нужном передают сердцебиение двух людей. Кот честно признался, что различает только звук открывающейся банки.',
 ['Канал 7','Канал 14','Канал 18'],['На седьмом стучит дятел и иногда ругается.','На четырнадцатом щёлкает одинокий метроном.','На восемнадцатом барабанное соло. С аплодисментами.'],
 'Запись пульса','Два ритма совпали. На карте вспыхнула тонкая линия от Алматы до Дедовска.','Радио выдало рекламу лунного творога. Теперь её невозможно забыть.'],
 ['Таможня','«Везёте что-нибудь хрупкое?» — спросил таможенник. Найдите коробку, где спрятано первое свидание. Оно почти ничего не весит.',
 ['С бантом','С печатью','С сердцем'],['Под бантом звенят гири.','Печать вдавилась в чугунную крышку.','Сердце нарисовано на ящике с кирпичами.'],
 'Штамп о ввозе','Инспектор прошептал «Удачи» и поставил штамп в форме сердечка.','Досмотр затянулся. Кот сдал в декларацию все девять жизней.'],
 ['Два адреса','У посылки два получателя. На сортировочной ленте есть особая кнопка, чтобы доставить подарок сразу обоим. Какую нажать?',
 ['С луной','С кометой','Со звездой'],['Луна отправляет всё обратно на склад.','Комета включает режим «оставить у соседа».','Звезда вызывает начальника почты. Кот уже здесь.'],
 'Открытка','Из принтера выползают две квитанции с одинаковым временем.','Кот вздохнул, закатал рукава и взял доставку на себя.']
];
const title=g=>g.story==='post'?'Почта на орбите':'До первого утра';
let book='dawn';
const byId=id=>document.getElementById(id);
const library=byId('story-library'),room=byId('story-room'),catcher=byId('bal-catcher');
const demoKey='balcony.demo.dawn.1';
let rooms=[], owner='', revision=0, pending=false, loaded=false, last='', timer;
const home=document.createElement('button');
home.id='story-resume'; home.className='bal-game'; home.hidden=true;
function demo(action,id,turn,value,hard,actor){
 const games=JSON.parse(localStorage.getItem(demoKey)||'[]');
 const random=()=>({target:Math.floor(Math.random()*3),hint:1+Math.floor(Math.random()*2),a:null,b:null});
 if(['pair','solo'].includes(action)){
   const pair=action==='pair';
   if(!games.some(g=>!g.finished&&g.pair===pair&&(pair||g.creator===actor)))
     games.unshift({creator:actor,story:book,id:crypto.randomUUID(),pair,joined:!pair,chapters:value,hard,turns:[],finished:false,...random()});
 }else if(action!=='list'){
   const g=games.find(x=>x.id===id&&!x.finished&&(x.pair||x.creator===actor));
   if(!g)throw Error();
   const key=g.creator===actor?'a':'b';
   if(action==='join'&&!g.joined&&key==='b')g.joined=true;
   else if(action==='decline'&&!g.joined)g.finished=true;
   else if(action==='choose'&&g.joined&&g.turns.length===turn&&g[key]==null){
     g[key]=value;
     if(g.a!=null&&(!g.pair||g.b!=null)){
       g.turns.push([g.a,g.b,g.target]);Object.assign(g,random());
       g.finished=g.turns.length===g.chapters;
     }
   }else throw Error();
 }
 if(action!=='list')localStorage.setItem(demoKey,JSON.stringify(games));
 return games.filter(g=>(g.pair||g.creator===actor)&&(!g.finished||g.joined)).map(g=>{
   const host=g.creator===actor;
   return {id:g.id,story:g.story,pair:g.pair,host,joined:g.joined,hard:g.hard,chapters:g.chapters,turns:g.turns,finished:g.finished,
    mine:host?g.a:g.b,waiting:(host?g.b:g.a)!=null,clue:(g.target+(host?g.hint:3-g.hint))%3,extra:g.pair?null:(g.target+3-g.hint)%3};
 });
}
const other=()=>currentRole==='admin'?'Лиза':'Диас';
const scene=(g,i)=>(g.story==='post'?post:scenes)[g.chapters===3?2*i:i];
const label=g=>g.pair?'Вдвоём':'Соло';
const stage=g=>g.finished?'Финал':!g.joined?(g.host?'Ждём ответа':'Приглашение'):`Глава ${g.turns.length+1} из ${g.chapters}`;
const button=(action,title,g,value='')=>`<button type="button" data-act="${action}" data-room="${g?.id||''}" data-turn="${g?.turns.length||0}" data-value="${value}">${title}</button>`;
function view(g){
 const n=g.turns.length;
 if(!g.joined)return `<div class="st-banner ${g.story==='post'?'st-scope':''}"><small>${g.chapters===3?'3 главы':'5 глав'} · ${g.hard?'Сложный':'Обычный'} режим</small><h2>${title(g)}</h2></div>
 <p>${g.host?'Приглашение создано. Можно вернуться на главную.':other()+' зовёт тебя играть. У каждого будет своя подсказка. Обсуждайте их в чате и выбирайте путь вместе.'}</p>
 <div class="st-actions">${g.host?'':button('join','Присоединиться',g)}${button('decline',g.host?'Отозвать приглашение':'Отклонить',g)}</div>`;
 const items=[];
 const history=g.turns.map(([a,b,t],i)=>{
   const s=scene(g,i),win=g.pair&&g.hard?a===t&&b===t:a===t||b===t;
   if(win)items.push(s[4]);
   return `<p><strong>${i+1}. ${s[0]}</strong><br>Ты · ${s[2][g.host?a:b]}${g.pair?'<br>'+other()+' · '+s[2][g.host?b:a]:''}<br>Верный путь · ${s[2][t]}<br>${s[win?5:6]}</p>`;
 });
 const hp=100-Math.round(100*(n-items.length)/g.chapters);
 const end=hp===100?['Первое утро','Дом гасит окна одно за другим. На станции пахнет кофе. В кармане лежит записка «Спасибо, что не оставили меня там». Впервые за сто лет смотритель встретил рассвет.']:
 hp>=50?['Лишний пассажир','Фуникулёр добрался до станции. За спиной раздаётся знакомый голос. «А теперь покажи мне, где ты живёшь». В снегу остаётся лишняя цепочка следов.']:
 ['Петля','Двери открываются на вершине. Последний фуникулёр ушёл. В окне дома смотрителя твоя рука выводит на стекле предупреждение.'];
 const mailEnd=hp===100?['В одну секунду','В Алматы и Дедовске одновременно звонят в дверь. В каждой коробке — половина одного звёздного неба. Стоит поднять глаза, и половинки сходятся.']:hp>=50?['Заказ с мурчанием','По адресам доставлены два тёплых шарфа. Оба в рыжей шерсти. На открытке отпечаток лапы и приписка «Лично проверил на мягкость».']:['Самовывоз','Кот перепутал посылки. Теперь в двух городах по билету до одной и той же станции. Кажется, он сделал это нарочно.'];
 const s=g.finished?(g.story==='post'?mailEnd:end):scene(g,n);
 return `<div class="st-banner ${g.finished&&hp>=50?'st-sun':s===scenes[2]||g.story==='post'?'st-scope':''}"><small>${label(g)} · ${stage(g)}</small><h2>${s[0]}</h2></div>
 <details class="st-pack"><summary>Здоровье ${hp}%　·　Рюкзак ${items.length}</summary>${items.join(' · ')||'Пока пусто'}</details>
 ${history.length?'<details class="st-log" '+(g.finished?'':'open')+'><summary>Итог хода</summary>'+history.at(-1)+'</details>':''}
 <p>${s[1]}</p>
 ${g.finished?button('library','Вернуться к играм'):`<aside><strong>${g.pair?'Твоя подсказка':'Подсказки'}</strong>${s[3][g.clue]}${g.extra==null?'':' '+s[3][g.extra]}</aside>
 ${g.mine!=null?'<p>Твой выбор · '+s[2][g.mine]+'. Ждём второй ход…</p>':
 `<small>${g.pair?(g.waiting?other()+' уже сделал'+(currentRole==='admin'?'а':'')+' ход. ':'')+(g.hard?'Оба должны угадать.':'Достаточно одного верного ответа.'):'Выбери один путь.'}</small><div class="st-actions">${s[2].map((v,i)=>button('choose',v,g,i)).join('')}</div>`}`}
 ${history.length>1?'<details><summary>Дневник экспедиции</summary>'+history.join('')+'</details>':''}`;
}
function render(){
 const selected=uGet('story-room'), stamp=JSON.stringify([owner,rooms,selected]);
 if(stamp===last)return;
 last=stamp;
 const live=rooms.filter(g=>!g.finished),past=rooms.filter(g=>g.finished),featured=live.find(g=>g.pair)||live[0];
 home.hidden=!featured;catcher.hidden=!!featured;
 if(!featured)home.remove();
 if(featured){
   if(!home.isConnected)catcher.after(home);
   home.classList.toggle('st-post',featured.story==='post');
   home.innerHTML=`<small>${label(featured)} · ${stage(featured)}</small><strong>${title(featured)}</strong><span>${featured.joined?'Продолжить':'Открыть'}</span>`;
   home.onclick=()=>open(featured.id);
 }
 const links=list=>list.map(g=>button('open',title(g)+' · '+label(g)+' · '+stage(g)+(g.finished?' · '+g.chapters+' гл.':''),g)).join('');
 const short=byId('st-length')?.value==='3', hard=byId('st-hard')?.checked;
 library.innerHTML=`<div class="st-banner ${book==='post'?'st-scope':''}"><small>Сюжетная игра · 1–2 игрока</small><h2>${title({story:book})}</h2></div>
 ${live.length<2?`<div class="st-actions">${button('book','Мистика',null,'dawn')}${button('book','Комедия',null,'post')}</div>`:''}
 <p>${book==='post'?'Доставьте посылку в два города. Капитан корабля — рыжий кот.':'В горах погасли огни. Найдите дорогу домой до рассвета.'} Вдвоём у каждого своя часть загадки.</p>
 <div class="st-actions">${links(live)}</div>
 ${live.length<2?`<div class="st-options"><select id="st-length" aria-label="Длина игры"><option value="5">5 глав</option><option value="3" ${short?'selected':''}>3 главы</option></select>
 ${live.some(g=>g.pair)?'':`<label><input type="checkbox" id="st-hard" ${hard?'checked':''}> Оба должны угадать</label>`}</div>
 <div class="st-actions">${live.some(g=>g.pair)?'':button('pair',currentRole==='admin'?'Пригласить Лизу':'Пригласить Диаса')}${live.some(g=>!g.pair)?'':button('solo','Играть соло')}</div>`:''}
 ${past.length?'<details><summary>Завершённые игры</summary>'+links(past)+'</details>':''}`;
 for(const b of library.querySelectorAll('[data-act=book]'))b.setAttribute('aria-pressed',String(b.dataset.value===book));
 const g=rooms.find(g=>g.id===selected);
 const expanded=room.querySelector('.st-pack')?.open;
 room.innerHTML=g?view(g):'Приглашение уже закрыто или недоступно.';
 if(expanded&&room.querySelector('.st-pack'))room.querySelector('.st-pack').open=true;
}
function open(id){uSet('story-room',id);render();orbitNavigate('tab-story')}
function schedule(){
 clearTimeout(timer);
 if(document.hidden||!currentUser)return;
 const tab=document.body.dataset.tab;
 if(['tab-home','tab-games','tab-story'].includes(tab))
 timer=setTimeout(()=>sync(),rooms.some(g=>g.pair&&!g.finished)&&tab==='tab-story'?4000:30000);
}
async function sync(action='list',id=null,turn=null,value=null,hard=false){
 if(!currentUser||pending&&(action==='list'||pending!=='list'))return;
 const uid=currentUser.id,seq=++revision;
 pending=action;
 try{
   const read=()=>demo(action,id,turn,value,hard,uid);
   const result=shelterDemo?{data:await (navigator.locks?navigator.locks.request(demoKey,read):read)}:
     await sb.rpc('shelter_story',{p_action:action,p_id:id,p_turn:turn,p_value:value,p_hard:hard,p_story:book});
   if(seq!==revision||uid!==currentUser?.id)return;
   if(result.error)throw result.error;
   rooms=result.data;loaded=true;
   byId('story-status').textContent='';
   library.querySelector('.st-error')?.remove();
   if(action==='solo'||action==='pair')open(rooms.find(g=>!g.finished&&g.pair===(action==='pair')).id);
   else if(action==='decline')orbitNavigate('tab-games');
   render();
   if(['join','choose'].includes(action)&&document.body.dataset.tab==='tab-story')window.scrollTo(0,0);
 }catch(e){
   if(seq!==revision||uid!==currentUser?.id)return;
   const retry='Не удалось обновить игру. '+button('list','Обновить');
   byId('story-status').innerHTML=retry;
   if(!library.querySelector('.st-error'))library.insertAdjacentHTML('beforeend','<div class="st-error">'+retry+'</div>');
 }finally{if(seq===revision){pending=false;schedule()}}
}
for(const el of [library,room,byId('story-status')])el.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,room:id,turn,value}=b.dataset;
 if(act==='book'){book=value;last='';render();library.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});return}
 if(act==='open')return open(id);
 if(act==='library')return orbitNavigate('tab-games');
 if(act==='pair'||act==='solo')return sync(act,null,null,+byId('st-length').value,act==='pair'&&!!byId('st-hard')?.checked);
 sync(act,id||null,+turn,value===''?null:+value);
});
let tab='';
function refresh(){
 const uid=currentUser?.id||'';
 if(owner!==uid){
   owner=uid;revision++;pending=false;loaded=false;last='';rooms=[];
   home.hidden=true;home.onclick=null;catcher.hidden=false;
   library.textContent=room.textContent=byId('story-status').textContent='';
   tab='';
 }
 const next=document.body.dataset.tab;
 if(!uid||document.hidden||next===tab)return;
 tab=next;
 if(['tab-home','tab-games','tab-story'].includes(next)){
   if(loaded)render();
   if(!pending)sync();
 }else clearTimeout(timer);
}
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['data-tab','class']});
document.addEventListener('visibilitychange',()=>{tab='';refresh()});
window.addEventListener('storage',e=>{if(shelterDemo&&e.key===demoKey)sync()});
refresh();
})();
