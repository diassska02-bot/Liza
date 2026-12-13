(()=>{
const $=id=>document.getElementById('attic-'+id), scene=$('scene'), layer=$('layer'), spots=$('spots');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const active=()=>!!currentUser&&document.body.dataset.tab==='tab-attic'&&!document.hidden;
const name=()=>currentRole==='admin'?'Лиза':'Диас';
const feedback=text=>$('feedback').textContent=text;
let owner='',epoch=0,timer,seq=0,busy=false,lastAct='',lastPet='',weather='',shown=false;
const key='attic-demo-v1';
function sparkle(text='♥',x=46,y=31){
 const el=$('spark');el.textContent=text;el.style.left=x+'%';el.style.top=y+'%';
 el.getAnimations().forEach(a=>a.cancel());
 el.animate([{opacity:1},{transform:reduced.matches?'none':'translateY(-36px)',opacity:0}],{duration:1400,fill:'forwards'});
}
function animate(kind){
 const css=kind==='pet'?'purr':'together';
 layer.classList.add(css);
 setTimeout(()=>layer.classList.remove(css),1000);
 if(kind==='pet')sparkle('♥',70,53);
 else sparkle(kind==='kiss'?'♡ ♥':kind==='hug'?'♥':'✧');
}
function showPanel(id){
 const was=$(id).hidden;
 for(const p of ['cat','paper'])$(p).hidden=p!==id||!was;
 if(was)$(id).scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
}
const wish=()=>{sparkle('✦',50,24);feedback('Загадай желание и коснись звезды. Пусть оно останется твоим секретом.');};
let wished=false;
for(const [title,x,y,w,h,action] of [
 ['Календарь',15,22,20,16,'calendar'],['Рамка',86,19,19,13,'gallery'],
 ['Пластинки',15,41,19,19,'songs'],['Телескоп',83,34,20,15,'scope'],
 ['Книга',22,77,29,15,'poems'],['Записка',54,77,22,14,()=>showPanel('paper')],['Шкатулка',86,74,22,18,'chest'],
 ['Шторы',30,30,12,30,'curtains'],['Окно',50,30,21,11,'window'],
 ['Кот',71,63,14,14,() =>showPanel('cat')],
 ['Желание',50,15,22,12,()=>{if(!wished)wish();else{sparkle('✧',50,20);feedback('Звезда унесла твоё желание.')}wished=!wished}],
 ['Свеча',6,63,10,12,'unlit'],
 ['Диван',50,46,27,17,'seat']
]){
 const b=document.createElement('button'); b.type='button';b.setAttribute('aria-label',title);
 b.innerHTML='<span>'+title+'</span>';
 b.style.cssText=`--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%`;
 if(typeof action==='function')b.className='secret';
 b.onclick=()=>typeof action==='function'?action():interact(action);
 spots.append(b);
}
$('labels').onclick=()=>$('labels').setAttribute('aria-pressed',spots.classList.toggle('labels'));
function sky(){
 const condition=document.getElementById('dedovsk-condition').textContent;
 const mode=/снег|снеж|метел/i.test(condition)?'snow':/дожд|ливен|морос|гроз/i.test(condition)?'drop':'stars';
 const d=new Date(),festival=d.getMonth()===11||d.getMonth()===0&&d.getDate()<9;
 if(weather===mode)return;
 weather=mode;
 const sky=$('sky');sky.replaceChildren();
 for(let i=0;i<30;i++){
   const star=document.createElement('i');
   star.className=i===0?'shoot':i<10?'stars':mode;
   star.style.cssText=`left:${i?Math.random()*98:0}%;top:${i?Math.random()*97:38}%;animation-delay:-${Math.random()*8}s;font-size:${6+Math.random()*6}px`;
   if(star.className==='stars')star.textContent=festival&&i%4===0?'❄':'✦';
   sky.append(star);
 }
}
function presence(){
 const online=partnerPresence().online;
 layer.querySelector('.dias').hidden=currentRole!=='admin'&&!online;
 layer.querySelector('.liza').hidden=currentRole==='admin'&&!online;
}
const actions={kiss:['поцеловал','поцеловала'],hug:['обнял','обняла'],stroke:['погладил','погладила']};
const dates=[
 'Поставьте одну песню одновременно и пришлите друг другу по строчке, которая больше всего зацепила.',
 'По фотографии из окна и по кружке чего-нибудь горячего. Покажите друг другу свой вечер.',
 'Выберите в галерее по одному снимку и расскажите, что осталось за кадром.',
 'Один выбирает три слова, второй начинает с них историю. Дальше пишите по предложению по очереди.',
 'Найдите рядом по вещи одного цвета. У кого с ней связана самая странная история?',
 'Соберите воображаемый ужин. Один выбирает место и музыку, второй — еду и вид из окна.'
];
let mode='film',ours={},theirs={};
const proposal=$('choice').querySelector('input');
function evening(){
 const date=mode==='date',result=ours[mode+'_result'];
 $('choice').hidden=date;
 $('rule').textContent=mode==='film'?'Предложите по фильму. Один выбор на двоих.':'Напишите по одному варианту, а дальше решит случай.';
 proposal.placeholder=mode==='film'?'Название фильма':'Мой вариант';
 $('options').textContent=date?'':'Ты · '+(ours[mode]||'—')+'\n'+name()+' · '+(theirs[mode]||'—');
 $('draw').hidden=!date&&(!ours[mode]||!theirs[mode]||!!result);
 $('draw').textContent=date?(result==null?'Придумать свидание':'Ещё идея'):'Выбрать из двух';
 $('result').textContent=result==null?'':date?dates[Number(result)]:'Выпало «'+result+'»';
 for(const btn of $('evening').querySelectorAll('[data-mode]'))btn.setAttribute('aria-pressed',btn.dataset.mode===mode);
}
for(const btn of $('evening').querySelectorAll('[data-mode]'))btn.onclick=()=>{mode=btn.dataset.mode;evening()};
$('choice').onsubmit=e=>{e.preventDefault();if(proposal.value.trim())sync('offer_'+mode,proposal.value.trim())};
$('draw').onclick=()=>sync('draw_'+mode);
const stamp=when=>new Date(when).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function paint(rows){
 const peer=rows.find(r=>!r.mine)||{},mine=rows.find(r=>r.mine)||{};
 applyScene(mine.scene||{});
 ours=mine.offers||{};theirs=peer.offers||{};evening();
 $('inbox').textContent=peer.note?name()+' · '+stamp(peer.written)+'\n'+peer.note:'Здесь появится записка от '+(currentRole==='admin'?'Лизы':'Диаса')+'.';
 $('note').textContent=peer.note?'Записки ✦':'Записки';
 if(!shown&&!$('paper').querySelector('textarea').value)$('paper').querySelector('textarea').value=mine.note||'';
 shown=true;
 $('news').textContent=peer.gesture?name()+' '+actions[peer.gesture][currentRole==='admin'?1:0]+' тебя ♥ · '+stamp(peer.acted):'Коснись предмета в комнате или нажми «?» для подсказок.';
 if(peer.acted&&peer.acted!==lastAct&&Date.now()-Date.parse(peer.acted)<20000)animate(peer.gesture);
 lastAct=peer.acted;
 const care=rows.filter(x=>x.cared).sort((a,b)=>Date.parse(b.cared)-Date.parse(a.cared))[0];
 $('care').textContent=care?(care.pet==='feed'?'Кот поел':'Кот мурлычет')+' · '+(care.mine?'ты':name())+' · '+stamp(care.cared):'Кот ждёт, когда его погладят.';
 if(care&&!care.mine&&care.cared!==lastPet&&Date.now()-Date.parse(care.cared)<15000)animate('pet');
 lastPet=care?.cared;
}
function local(action,value){
 const rows=JSON.parse(localStorage.getItem(key)||'{}'), role=currentRole;
 const me=rows[role]??={},now=new Date().toISOString();
 if(action==='toggle'){
   const peer=rows[role==='admin'?'user':'admin']??={};
   peer.scene=me.scene={...me.scene,[value]:!me.scene?.[value]};
 }
 if(action==='note')Object.assign(me,{note:value,written:now});
 if(action==='gesture')Object.assign(me,{gesture:value,acted:now});
 if(action==='pet')Object.assign(me,{pet:value,cared:now});
 if(/^(offer|draw)_/.test(action)){
   const [verb,m]=action.split('_'),other=rows[role==='admin'?'user':'admin']??={};
   const self=me.offers??={},peer=other.offers??={},field=m+'_result';
   if(verb==='offer'){
     self[m]=value;self[field]=peer[field]=null;
   }else if(m==='date')self[field]=peer[field]=String(Math.floor(Math.random()*dates.length));
   else if(self[m]&&peer[m]&&!self[field])self[field]=peer[field]=Math.random()<.5?self[m]:peer[m];
   else throw Error();
 }
 if(action!=='read')localStorage.setItem(key,JSON.stringify(rows));
 return Object.entries(rows).map(([k,v])=>({...v,mine:k===role}));
}
async function sync(action='read',value=''){
 if(!active()||busy)return;
 const token=++seq,actor=owner,writing=action!=='read';
 busy=writing;
 if(writing)feedback('Сохраняю…');
 clearTimeout(timer);
 try{
   const read=()=>local(action,value);
   const {data,error}=shelterDemo?{data:await (navigator.locks?navigator.locks.request(key,read):read)}:
    await sb.rpc('shelter_room',{p_action:action,p_value:value});
   if(token!==seq||actor!==currentUser?.id)return;
   if(error)throw error;
   paint(data);
   if(writing){
     if(action==='toggle'){feedback(describe(value));return}
     if(action.startsWith('offer_')||action.startsWith('draw_')){
       if(action.startsWith('offer_')&&proposal.value.trim()===value)proposal.value='';
       feedback('');return;
     }
     if(action!=='note')animate(action==='pet'?'pet':value);
     feedback(action==='note'?'Записка оставлена на столе.':action==='pet'?'Мур-р-р…':'В комнате осталось немного твоего тепла ♥');
   }else if($('feedback').textContent==='Не удалось обновить комнату.')feedback('');
 }catch{
   if(token===seq)feedback(writing?'Не удалось сохранить. Попробуй ещё раз.':'Не удалось обновить комнату.');
 }finally{
   if(token===seq){busy=false;if(active())timer=setTimeout(()=>sync(),6000)}
 }
}
$('note').onclick=()=>showPanel('paper');
$('pet').onclick=()=>showPanel('cat');
$('paper').onsubmit=e=>{e.preventDefault();const note=e.target.querySelector('textarea').value.trim();if(note)sync('note',note);else feedback('Сначала напиши пару слов.')};
for(const b of $('controls').querySelectorAll('[data-gesture],[data-pet]'))
 b.onclick=()=>b.dataset.pet?sync('pet',b.dataset.pet):sync('gesture',b.dataset.gesture);
function shift(x,y){
 if(!active()||reduced.matches)return;
 const clamp=n=>Math.max(-.9,Math.min(.9,n))+'%';
 layer.style.setProperty('--ax',clamp(x));layer.style.setProperty('--ay',clamp(y));
}
scene.onpointermove=e=>{if(e.pointerType==='mouse'){const r=scene.getBoundingClientRect();shift(.5-(e.clientX-r.x)/r.width,.5-(e.clientY-r.y)/r.height)}};
scene.onpointerleave=()=>shift(0,0);
let tilt=false,base=null;
function orient(e){
 if(e.gamma==null||e.beta==null)return;
 base??=e.beta;shift(e.gamma/30,(e.beta-base)/30);
}
$('tilt').hidden=!window.DeviceOrientationEvent||reduced.matches||!isSecureContext;
$('tilt').onclick=async()=>{
 const turn=epoch;
 try{
   if(!tilt&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
   if(!active()||turn!==epoch)return;
   tilt=!tilt;base=null;
   if(tilt)window.addEventListener('deviceorientation',orient);
   else{window.removeEventListener('deviceorientation',orient);shift(0,0)}
   $('tilt').setAttribute('aria-pressed',tilt);
 }catch{feedback('Наклон недоступен. Все предметы работают и без него.')}
};
const {interact,applyScene,describe,stopRoom}=makeRoomObjects({$,layer,active,feedback,showPanel,reduced,toggle:value=>busy?feedback('Секунду, сохраняю…'):sync('toggle',value)});
let running=false;
function refresh(){
 const id=currentUser?.id||'';
 if(owner!==id||!active())stopRoom(owner!==id);
 if(owner!==id){
  clearTimeout(timer);seq++;epoch++;busy=false;
  window.removeEventListener('deviceorientation',orient);tilt=false;$('tilt').setAttribute('aria-pressed','false');
  owner=id;shown=false;running=false;wished=false;lastPet=lastAct='';
  proposal.value='';mode='film';ours={};theirs={};evening();$('evening').open=false;
  $('paper').hidden=$('cat').hidden=true;
  $('paper').querySelector('textarea').value='';
  $('inbox').textContent=$('news').textContent=$('care').textContent=$('feedback').textContent='';
  $('note').textContent='Записки';
 }
 if(active()===running)return;
 running=active();clearTimeout(timer);seq++;epoch++;busy=false;
 if(!running){window.removeEventListener('deviceorientation',orient);tilt=false;$('tilt').setAttribute('aria-pressed','false');return}
 presence();sky();sync();
}
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class','data-tab']});
new MutationObserver(presence).observe($('controls').firstElementChild,{attributes:true,childList:true});
new MutationObserver(sky).observe(document.getElementById('dedovsk-condition'),{childList:true,characterData:true,subtree:true});
document.addEventListener('visibilitychange',refresh);
window.addEventListener('storage',e=>{if(e.key===key&&shelterDemo)sync()});
if(shelterDemo&&window.BroadcastChannel){
 const channel=new BroadcastChannel('attic-presence-demo');
 const send=state=>{if(currentUser)channel.postMessage({role:currentRole,state})};
 channel.onmessage=({data})=>{
   if(!currentUser||data.role===currentRole)return;
   counterpartProfile={online:data.state!=='bye',last_seen:new Date().toISOString()};
   updateLastVisitText();
   if(data.state==='hello')send('here');
 };
 window.addEventListener('pagehide',()=>send('bye'));
 window.addEventListener('pageshow',()=>send('hello'));
 setInterval(()=>send('here'),30000);
}
refresh();
})();
