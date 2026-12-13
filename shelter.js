const shelterDemo = ['localhost', '127.0.0.1', ''].includes(location.hostname)
  && new URLSearchParams(location.search).has('preview');
const previewStarPhrases = [];
let starPhraseRequest = 0;

function previewStarPhrase() {
  const key = 'star_deck_v1';
  const state = JSON.parse(uGet(key) || '{"seen":[],"last":null}');
  let available = previewStarPhrases.map((_, index) => index).filter(index => !state.seen.includes(index));
  if (!available.length) {
    state.seen = [];
    available = previewStarPhrases.map((_, index) => index).filter(index => index !== state.last);
  }
  if (!available.length) return '';
  state.last = available[Math.floor(Math.random() * available.length)];
  state.seen.push(state.last);
  uSet(key,JSON.stringify(state));
  return previewStarPhrases[state.last] || '';
}

function resetTouchPhrase() {
  starPhraseRequest++;
  document.getElementById('constellation-core').disabled = false;
  document.getElementById('star-button-label').textContent = 'Прикоснись к звезде';
  document.getElementById('touch-text').textContent = '';
}

async function touchConstellation() {
  const owner = currentUser?.id;
  const button = document.getElementById('constellation-core');
  if (!owner || currentRole !== 'user' || button.disabled) return;
  const request = ++starPhraseRequest;
  button.disabled = true;
  try {
    let phrase;
    if (shelterDemo) phrase = previewStarPhrase();
    else {
      const {data,error} = await sb.rpc('shelter_star_for_liza',{p_advance:true});
      if (error) throw error;
      phrase = data;
    }
    if (request !== starPhraseRequest || currentUser?.id !== owner) return;
    if (!phrase) throw new Error('Star phrase unavailable');
    document.getElementById('touch-text').textContent = phrase;
    document.getElementById('star-button-label').textContent = 'Ещё от Созвездия';
    if (!skyReducedMotion.matches) button.animate([{filter:'brightness(1.45)'},{filter:'brightness(1)'}],
      {duration:420,easing:'ease-out'});
  } catch {
    if (request === starPhraseRequest && currentUser?.id === owner) {
      showLizaToast('Звезда пока не ответила. Попробуй ещё раз.');
    }
  } finally {
    if (request === starPhraseRequest) button.disabled = false;
  }
}

function renderPreviewPresence() {
  const online = currentRole === 'user';
  counterpartProfile = {online,last_seen:new Date(Date.now()-(online ? 0 : 24 * 60000)).toISOString()};
  updateLastVisitText();
}
const shelterDemoCiphers = new Map([
  ['demo-cipher', {code:'160426',title:'Звезда у окна',hint:'Код для демо: 160426',body:'У каждой звезды здесь есть имя. Эта — твоя.'}]
]);

function shelterDemoCipher(id, code) {
  const item = shelterDemoCiphers.get(id);
  const entry = cipherBook.find(cipher => cipher.id === id);
  if (!item || !entry) return {status:'missing'};
  if (!entry.mine && !entry.unlocked && item.code !== code) return {status:'wrong'};
  const {code:_,...letter} = item;
  return {status:'open',letter};
}

function shelterStudio() {
  const section = document.getElementById('tab-share');
  if (section.querySelector('form')) {
    shelterStudioAlbums(section.querySelector('form'));
    return;
  }
  section.innerHTML = `<div class="card shelter-panel">
    <button class="back-btn" onclick="switchTab('tab-home')">Твой уголок</button>
    <h1>Добавить в Убежище</h1>
    <form class="shelter-admin-form" id="studio-form">
      <label>Что добавить<select name="kind">
        <option value="cipher">Шифр</option><option value="song">Песня</option>
        <option value="memory">Фото или видео</option><option value="album">Создать альбом</option>
        <option value="poem">Стихотворение</option>
      </select></label>
      <label data-studio="cipher song album poem">Название<input name="title" maxlength="120"></label>
      <label data-studio="cipher">Шестизначный код<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off"></label>
      <label data-studio="cipher">Подсказка<input name="hint" maxlength="200"></label>
      <label data-studio="cipher poem">Текст<textarea name="body" rows="5" maxlength="8000"></textarea></label>
      <label data-studio="song">Аудиофайл<input name="audio" type="file" accept="audio/*"></label>
      <label data-studio="song">Обложка (необязательно)<input name="cover" type="file" accept="image/*"></label>
      <label data-studio="memory">Альбом<select name="album"></select></label>
      <label id="studio-new-album" hidden>Название нового альбома<input name="albumTitle" maxlength="120" disabled></label>
      <label data-studio="memory">Фото и видео<input name="memory" type="file" accept="image/*,video/*" multiple></label>
      <button class="edition-primary" type="submit">Добавить</button>
      <p role="status" id="studio-status"></p>
    </form>
  </div>`;
  const form = section.querySelector('form');
  const showFields = () => {
    const kind = form.elements.kind.value;
    form.querySelectorAll('[data-studio]').forEach(label => {
      const enabled = label.dataset.studio.split(' ').includes(kind);
      label.hidden = !enabled;
      const field = label.querySelector('input, textarea, select');
      field.disabled = !enabled;
      field.required = enabled && !['hint','cover'].includes(field.name);
    });
    shelterStudioAlbumTitle(form);
  };
  form.elements.kind.addEventListener('change', showFields);
  form.elements.album.addEventListener('change', () => {
    shelterStudioAlbumTitle(form);
    if (form.elements.album.value === 'new') form.elements.albumTitle.focus();
  });
  form.addEventListener('submit', shelterStudioSave);
  shelterStudioAlbums(form);
  showFields();
}

function shelterStudioAlbumTitle(form) {
  const field = form.elements.albumTitle;
  const createsAlbum = form.elements.kind.value === 'memory' && form.elements.album.value === 'new';
  field.closest('label').hidden = !createsAlbum;
  field.disabled = !createsAlbum;
  field.required = createsAlbum;
}

function shelterStudioAlbums(form, selection = form.elements.album.value) {
  const select = form.elements.album;
  select.innerHTML = '<option value="">Выбери альбом</option><option value="new">＋ Создать альбом</option>' +
    galleryAlbums.map(album => `<option value="${escapeHtml(String(album.id))}">${escapeHtml(album.title)}</option>`).join('');
  select.value = selection === 'new' || galleryAlbums.some(album => String(album.id) === selection)
    ? selection : galleryAlbums.length ? '' : 'new';
  shelterStudioAlbumTitle(form);
}

async function shelterCreateAlbum(title, author) {
  let album;
  if (shelterDemo) {
    album = {id:crypto.randomUUID(),title,description:'',created_by:author};
  } else {
    const {data,error} = await sb.from('gallery_albums')
      .insert({title,description:'',created_by:author}).select('id,title,description,created_by').single();
    if (error) throw error;
    album = data;
  }
  if (!galleryAlbums.some(current => current.id === album.id)) galleryAlbums.unshift(album);
  return album;
}

async function shelterStudioSave(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  if (!currentUser || button.disabled) return;
  const fields = form.elements, kind = fields.kind.value;
  const title = fields.title.value.trim(), body = fields.body.value.trim(), code = fields.code.value.trim();
  const status = form.querySelector('#studio-status');
  const newAlbum = kind === 'memory' && fields.album.value === 'new';
  const albumTitle = fields.albumTitle.value.trim();
  const files = kind === 'memory' ? Array.from(fields.memory.files) : [];
  if (kind === 'memory' && (!fields.album.value || !files.length ||
      files.some(file => !/^(image|video)\//.test(file.type)) || (newAlbum && !albumTitle))) {
    status.textContent = 'Выбери альбом или введи название нового, затем выбери фото или видео.';
    return;
  }
  if ((kind !== 'memory' && !title) || (['cipher','poem'].includes(kind) && !body) ||
      (kind === 'cipher' && !/^\d{6}$/.test(code))) {
    status.textContent = 'Заполни название, текст и код в полях, которые показаны.';
    return;
  }
  button.disabled = true;
  const uploaded = [];
  let saved = 0;
  let createdAlbum = null;
  try {
    const author = currentUser.id;
    if (newAlbum || kind === 'album') {
      status.textContent = 'Создаю альбом…';
      createdAlbum = await shelterCreateAlbum(newAlbum ? albumTitle : title, author);
      shelterStudioAlbums(form, String(createdAlbum.id));
      fields.albumTitle.value = '';
      if (kind === 'album') {
        fields.title.value = '';
        status.textContent = 'Альбом создан.';
        if (!shelterDemo) loadGallery().catch(console.warn);
        return;
      }
    }
    const albumId = createdAlbum?.id || fields.album.value;
    if (shelterDemo) {
      if (kind === 'cipher') {
        if (Array.from(shelterDemoCiphers.values()).some(item => item.mine && item.code === code)) {
          status.textContent = 'Этот код уже есть среди твоих шифров.';
          return;
        }
        const id = crypto.randomUUID();
        cipherBook.unshift({id,title,hint:fields.hint.value.trim(),mine:true});
        shelterDemoCiphers.set(id,{title,body,code,mine:true});
      } else if (kind === 'memory') {
        for (const file of files) {
          const path = URL.createObjectURL(file);
          previewGalleryFiles.add(path);
          galleryItems.unshift({id:crypto.randomUUID(),album_id:albumId,file_path:path,
            media_type:file.type.split('/')[0],original_name:file.name,created_at:new Date().toISOString(),created_by:author});
        }
        fields.memory.value = '';
      }
      status.textContent = kind === 'memory' ? `Добавлено в предпросмотр файлов: ${files.length}.` :
        kind === 'cipher' ? 'Добавлено в демоверсию.' : 'Форма проверена. Для загрузки нужна рабочая база.';
      return;
    }
    const store = async (file, folder, onProgress) => {
      const path = await uploadMediaFile(file, `${folder}/${author}`, onProgress);
      if (path) uploaded.push(path);
      return path;
    };
    if (kind === 'memory') {
      for (const file of files) {
        const type = file.type.split('/')[0];
        const path = await store(file,'gallery',(percent) => { status.textContent = `Файл ${saved + 1} из ${files.length} · ${Math.round(percent)}%`; });
        const {error} = await sb.from('gallery_items').insert({
          album_id:albumId, file_path:path, media_type:type, original_name:file.name, created_by:author
        });
        if (error) throw error;
        saved++;
        uploaded.length = 0;
      }
    } else {
      let table, data;
      if (kind === 'cipher') {
        table = 'shared_ciphers';
        data = {title,header:title,body,code,hint:fields.hint.value.trim(),signature:currentProfile?.display_name || '',published:true};
      } else if (kind === 'poem') {
        table = 'poems'; data = {title,subtitle:'',body,published:true};
      } else {
        const file = fields.audio.files[0];
        const cover = fields.cover.files[0];
        if (!file?.type.startsWith('audio/') || (cover && !cover.type.startsWith('image/'))) throw new Error('Выбери аудио и обложку в формате изображения.');
        status.textContent = 'Загружаю песню…';
        table = 'songs'; data = {title,subtitle:'',audio_path:await store(file,'audio'),cover_path:cover?await store(cover,'covers'):null,published:true};
      }
      const {error} = await sb.from(table).insert({...data,created_by:author});
      if (error) throw error;
      uploaded.length = 0;
    }
    const refresh = {cipher:loadCiphers, song:loadSongs, poem:loadRemotePoems, memory:loadGallery};
    fields.title.value = fields.body.value = fields.code.value = fields.hint.value = '';
    fields.audio.value = fields.cover.value = fields.memory.value = '';
    status.textContent = kind === 'memory' ? `Добавлено файлов: ${saved}.` : 'Добавлено.';
    refresh[kind]().catch(console.warn);
  } catch (error) {
    if (uploaded.length) await sb.storage.from('constellation-media').remove(uploaded);
    if (saved) fields.memory.value = '';
    status.textContent = saved ? `Загружено файлов: ${saved}. Выбери оставшиеся файлы ещё раз.` :
      createdAlbum ? 'Альбом создан. Загрузить файлы не удалось. Попробуй ещё раз.' :
      error.code === '23505' && kind === 'cipher' ? 'Этот код уже есть среди твоих шифров.' : 'Не удалось добавить. Проверь файл или попробуй позже.';
  } finally {
    button.disabled = false;
  }
}

function shelterSetLayout(tabId) {
  document.body.dataset.edition = tabId === 'tab-calendar' ? 'calendar' : 'section';
  document.body.dataset.tab = tabId;
}

const previewGiftsKey = 'shelter-preview-gifts';
let giftDraft = null;
let giftSending = null;

let telegramPollTimer;

function closeTelegramSettings() {
  clearInterval(telegramPollTimer);
  const link = document.getElementById('telegram-bot-link');
  link.removeAttribute('href');
  link.hidden = true;
}

async function openTelegramSettings() {
  const dialog = document.getElementById('telegram-settings');
  if (!currentUser || dialog.open) return;
  if (document.getElementById('sidebar').classList.contains('active')) toggleSidebar();
  dialog.showModal();
  document.getElementById('telegram-start').hidden = true;
  document.getElementById('telegram-stop').hidden = true;
  document.getElementById('telegram-status').textContent = shelterDemo
    ? 'Подключить Telegram можно в рабочем Убежище.' : 'Проверяю подключение…';
  if (shelterDemo) return;
  await loadTelegramStatus(true);
  if (dialog.open) telegramPollTimer = setInterval(loadTelegramStatus,8000);
}

async function loadTelegramStatus(reportError = false) {
  const owner = currentUser?.id;
  const dialog = document.getElementById('telegram-settings');
  if (!owner || !dialog.open) return;
  const {data,error} = await sb.rpc('shelter_telegram_status');
  if (currentUser?.id !== owner || !dialog.open) return;
  const status = document.getElementById('telegram-status');
  if (error) {
    if (reportError) status.textContent = 'Статус недоступен. Закрой окно и попробуй ещё раз.';
    return;
  }
  const link = document.getElementById('telegram-bot-link');
  if (data?.connected) {
    link.removeAttribute('href');
    link.hidden = true;
  }
  document.getElementById('telegram-stop').hidden = !data?.connected;
  document.getElementById('telegram-start').hidden = !data?.ready || data.connected;
  status.textContent = data?.connected ? 'Telegram подключён.' : !link.hidden
    ? 'Открой бота и нажми «Старт». Ссылка действует 10 минут.'
    : data?.ready ? 'Подключи личный чат с ботом.' : 'Бот пока недоступен.';
}

async function startTelegramLink() {
  const owner = currentUser?.id;
  const button = document.getElementById('telegram-start');
  if (!owner || button.disabled || shelterDemo) return;
  button.disabled = true;
  try {
    const {data,error} = await sb.rpc('shelter_telegram_start');
    if (currentUser?.id !== owner || !document.getElementById('telegram-settings').open) return;
    const status = document.getElementById('telegram-status');
    if (error || !/^https:\/\/t\.me\/[A-Za-z0-9_]{5,32}\?start=[a-f0-9]{64}$/.test(data||'')) {
      status.textContent = 'Ссылка не готова. Попробуй ещё раз.';
      return;
    }
    const link = document.getElementById('telegram-bot-link');
    link.href = data;
    link.hidden = false;
    status.textContent = 'Открой бота и нажми «Старт». Ссылка действует 10 минут.';
    link.focus();
  } finally {
    button.disabled = false;
  }
}

async function stopTelegramLink() {
  const owner = currentUser?.id;
  const button = document.getElementById('telegram-stop');
  if (!owner || button.disabled || shelterDemo) return;
  button.disabled = true;
  try {
    const {error} = await sb.rpc('shelter_telegram_stop');
    if (currentUser?.id !== owner || !document.getElementById('telegram-settings').open) return;
    if (error) document.getElementById('telegram-status').textContent = 'Не удалось отключить Telegram. Попробуй ещё раз.';
    else await loadTelegramStatus(true);
  } finally {
    button.disabled = false;
  }
}

function followTelegramLink() {
  const url = new URL(location.href);
  const destination = url.searchParams.get('telegram');
  const routes = new Map([
    ['story','tab-story'],['games','tab-games'],['room','tab-attic'],
    ['home','tab-home'],['letters','tab-letters'],['calendar','tab-calendar'],['coupons','tab-coupons'],
    ['songs','tab-songs'],['gallery','tab-gallery'],['poems','tab-poems'],['cipher','tab-cipher'],
  ]);
  const tab = routes.get(destination);
  if (!tab) return;
  const message = url.searchParams.get('message');
  if (destination === 'letters' && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(message || '')) {
    chatLinkTarget = message.toLowerCase();
  }
  url.searchParams.delete('telegram');
  if(destination==='story'){
    const id=url.searchParams.get('room');
    if(/^[0-9a-f-]{36}$/i.test(id||''))uSet('story-room',id);
    url.searchParams.delete('room');
    orbitNavigate('tab-games');
  }
  if (destination === 'letters') url.searchParams.delete('message');
  history.replaceState(history.state,'',url);
  if (tab === 'tab-songs' || tab === 'tab-gallery') orbitNavigate('tab-media');
  orbitNavigate(tab);
  if (destination === 'home') requestAnimationFrame(() => document.getElementById('home-activity-card').scrollIntoView());
}

function openGiftNotice() {
  const dialog = document.getElementById('gift-notice');
  if (!currentUser || giftSending || dialog.open) return;
  document.getElementById('gift-status').textContent = '';
  document.getElementById('gift-feedback').textContent = '';
  document.getElementById('gift-recipient').textContent = currentRole === 'admin'
    ? 'Лиза увидит уведомление в «Сегодня для тебя».'
    : 'Диас увидит уведомление в «Сегодня для тебя».';
  dialog.showModal();
}

function closeGiftNotice() {
  if (!giftSending) document.getElementById('gift-notice').close();
}

function resetGiftNotice() {
  giftDraft = giftSending = null;
  const form = document.getElementById('gift-form');
  form.reset();
  document.getElementById('gift-notice').close();
  document.getElementById('gift-hint').readOnly = false;
  document.getElementById('gift-send').disabled = false;
  document.getElementById('gift-status').textContent = '';
  document.getElementById('gift-feedback').textContent = '';
}

function readPreviewGifts() {
  const data = JSON.parse(localStorage.getItem(previewGiftsKey) || '[]');
  return Array.isArray(data) ? data : [];
}

function savePreviewNotice(type,target,text,id=crypto.randomUUID()) {
  const notices = readPreviewGifts();
  const role = currentRole === 'admin' ? 'user' : 'admin';
  notices.unshift({id,recipient_role:role,type,target_id:target,text});
  localStorage.setItem(previewGiftsKey,JSON.stringify(notices));
}

function bindGiftNotice() {
  document.getElementById('gift-form').addEventListener('submit',sendGiftNotice);
  document.getElementById('gift-notice').addEventListener('cancel',event => {
    if (giftSending) event.preventDefault();
  });
  window.addEventListener('storage',event => {
    if (shelterDemo && currentUser && event.key === previewGiftsKey) shelterDemoActivity();
  });
}

async function sendGiftNotice(event) {
  event.preventDefault();
  const sender = currentUser?.id;
  if (!sender || giftSending) return;
  const hintInput = document.getElementById('gift-hint');
  const send = document.getElementById('gift-send');
  const status = document.getElementById('gift-status');
  const hint = hintInput.value.trim();
  if (!giftDraft || giftDraft.hint !== hint) giftDraft = {id:crypto.randomUUID(),hint};
  const {id} = giftDraft;
  const recipient = currentRole === 'admin' ? 'user' : 'admin';
  const headline = currentRole === 'admin' ? 'Диас приготовил тебе подарок' : 'Лиза приготовила тебе подарок';
  const text = hint ? headline + '. Намёк: ' + hint : headline + '.';
  const attempt = {};
  giftSending = attempt;
  send.disabled = hintInput.readOnly = true;
  status.textContent = 'Отправляю…';
  try {
    if (shelterDemo) {
      savePreviewNotice('gift',id,text,id);
    } else {
      const {error} = await createNotification(recipient,'gift',id,text,id);
      if (error?.code === '23505') {
        const existing = await sb.from('notifications').select('id').eq('id',id).eq('created_by',sender)
          .eq('recipient_role',recipient).eq('type','gift').eq('target_id',id).eq('text',text).maybeSingle();
        if (existing.error || !existing.data) throw error;
      } else if (error) throw error;
    }
    if (giftSending !== attempt || currentUser?.id !== sender) return;
    resetGiftNotice();
    document.getElementById('gift-feedback').textContent = 'Уведомление отправлено.';
  } catch {
    if (giftSending === attempt && currentUser?.id === sender) {
      status.textContent = 'Не удалось отправить. Попробуй ещё раз.';
    }
  } finally {
    if (giftSending === attempt) {
      giftSending = null;
      send.disabled = hintInput.readOnly = false;
    }
  }
}

function shelterDemoActivity() {
  resetActivityNotifications();
  const read = readActivityIds('demo_activity_read');
  const samples = currentRole === 'admin' ? [] : [
    {id:'demo-activity-cipher', type:'cipher', target_id:'demo-cipher', text:'Новый шифр: «Звезда у окна»'},
    {id:'demo-activity-poem', type:'poem', target_id:'demo-stars', text:'Новый стих: «Две звезды»'},
    {id:'demo-activity-song', type:'song', target_id:'demo-audio', text:'Новая песня: «Вечерний сигнал»'}
  ];
  const gifts = readPreviewGifts().filter(item => item.recipient_role === currentRole);
  notifications = [...gifts,...samples].map(item => ({...item,is_read:read.includes(item.id)}));
  renderNotificationBadges();
  renderHomeActivity();
  observeActivityRows();
}

function renderPreviewCoupons() {
  const isAdmin = currentRole === 'admin';
  couponCatalog = [
    {id:'demo-verdict',title:isAdmin ? 'Безоговорочно прав' : 'Безоговорочно права',
      description:'Один несерьёзный спор решается в твою пользу.',icon:'👑',cooldown_hours:72},
    {id:'demo-wish',title:'Мини-желание',description:'Одно небольшое выполнимое желание на твой выбор.',icon:'✨',cooldown_hours:72},
    {id:'demo-model',title:'Фотомодель',description:'Фото, видео, кружок или голосовое в формате, на который вы оба согласны.',icon:'📸',cooldown_hours:72},
    {id:'demo-talk',title:'Поговорим начистоту',description:'Выделить время и спокойно обсудить неприятную тему или недопонимание.',icon:'🤝',cooldown_hours:72}
  ];
  couponRedemptions = JSON.parse(uGet('demo_coupon_redemptions') || '{}');
  renderCoupons();
}

function shelterDemoWeather() {
  const control = document.createElement('label');
  control.className = 'shelter-preview-weather';
  control.innerHTML = `Дедовск · демопогода
    <select id="shelter-weather-select">
      <option value="0">Ясное небо</option>
      <option value="73" selected>Снег</option>
      <option value="63">Дождь</option>
      <option value="45">Туман</option>
      <option value="95">Гроза</option>
    </select>`;
  document.querySelector('.edition-header').after(control);
  const select = control.querySelector('select');
  const temperatures = {0:-4, 73:-5, 63:4, 45:1, 95:9};
  const apply = () => {
    const code = Number(select.value);
    renderCityWeather('dedovsk',temperatures[code],code,22);
    setWeatherTheme(code);
    spawnMeteor(false);
  };
  select.addEventListener('change', apply);
  apply();
}

const previewCalendarKey = 'shelter-preview-calendar';

function savePreviewCalendarReminders() {
  localStorage.setItem(previewCalendarKey, JSON.stringify(calendarReminders));
}

let shelterDemoAudio;
const previewGalleryFiles = new Set();
function shelterDemoMedia(file) {
  if (previewGalleryFiles.has(file)) return file;
  if (file === './shelter-window.jpg') {
    return getComputedStyle(document.documentElement).getPropertyValue('--shelter-demo-cover').trim().slice(5,-2);
  }
  if (file !== 'demo-audio') return null;
  if (shelterDemoAudio) return shelterDemoAudio;
  const sampleRate=8000, samples=sampleRate*8;
  const wave=new DataView(new ArrayBuffer(44+samples*2));
  const tag=(offset,text)=>Array.from(text).forEach((letter,index)=>wave.setUint8(offset+index,letter.charCodeAt(0)));
  tag(0,'RIFF'); wave.setUint32(4,36+samples*2,true); tag(8,'WAVEfmt ');
  wave.setUint32(16,16,true); wave.setUint16(20,1,true); wave.setUint16(22,1,true);
  wave.setUint32(24,sampleRate,true); wave.setUint32(28,sampleRate*2,true);
  wave.setUint16(32,2,true); wave.setUint16(34,16,true); tag(36,'data'); wave.setUint32(40,samples*2,true);
  const notes=[261.63,329.63,392,329.63,293.66,349.23,440,392];
  for(let i=0;i<samples;i++){
    const second=Math.floor(i/sampleRate),t=(i%sampleRate)/sampleRate;
    const envelope=Math.min(1,t*25,(1-t)*18)*Math.exp(-2.5*t);
    wave.setInt16(44+i*2,Math.sin(2*Math.PI*notes[second]*t)*envelope*2800,true);
  }
  shelterDemoAudio=URL.createObjectURL(new Blob([wave.buffer],{type:'audio/wav'}));
  return shelterDemoAudio;
}

function shelterStartDemo() {
  const returning = document.body.dataset.preview === 'true';
  currentRole = new URLSearchParams(location.search).get('preview') === 'dias' ? 'admin' : 'user';
  const isAdmin = currentRole === 'admin';
  currentUser = {id:isAdmin ? 'preview-dias' : 'preview-liza'};
  currentProfile = {display_name:isAdmin ? 'Диас' : 'Лиза', role:currentRole};
  document.body.classList.toggle('role-admin', isAdmin);
  document.body.dataset.preview = 'true';
  document.body.classList.remove('auth-pending');
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('boot-screen')?.classList.add('hidden');
  if (returning) {
    setAuthError('');
    switchTab('tab-home');
    shelterDemoActivity();
    renderPreviewCoupons();
    renderPreviewPresence();
    resetTouchPhrase();
    return;
  }
  document.getElementById('account-name').textContent = currentProfile.display_name;
  document.getElementById('account-role').textContent = '• Предпросмотр';
  document.getElementById('admin-nav-btn').style.display = isAdmin ? '' : 'none';
  const previewSwitch = document.createElement('nav');
  previewSwitch.className = 'shelter-preview-accounts';
  previewSwitch.setAttribute('aria-label', 'Аккаунты предпросмотра');
  previewSwitch.innerHTML = `<a href="?preview=liza" ${!isAdmin?'aria-current="page"':''}>Лиза</a>
    <a href="?preview=dias" ${isAdmin?'aria-current="page"':''}>Диас</a>`;
  document.querySelector('.edition-header').after(previewSwitch);
  document.getElementById('shared-score-line').textContent = 'Демо-рекорды · Диас — 810 · Лиза — 730';
  loadPreviewChat();
  renderPreviewCoupons();
  poemsDatabase = [
    {id:'demo-stars',title:'Две звезды',date:'Пример стихотворения',text:'Между нами города,\nно небо у нас одно.'},
    {id:'demo-night',title:'Тихая ночь',date:'Пример стихотворения',text:'Давно погасли окна,\nа у нас ещё горит свет.'}
  ];
  songsDatabase=[{id:'demo-audio',title:'Вечерний сигнал',subtitle:'Демонстрационный фрагмент',audio_path:'demo-audio',cover_path:'./shelter-window.jpg'}];
  galleryAlbums=[{id:'demo-window',title:'Вечер у окна'}];
  galleryItems=[{id:'demo-window-image',album_id:'demo-window',media_type:'image',file_path:'./shelter-window.jpg',created_at:new Date().toISOString(),original_name:'Вечер у окна'}];
  const today = moscowParts().iso;
  const sampleReminders = [
    {id:'preview-reminder-past',reminder_date:moscowParts(new Date(Date.now()-86400000)).iso,title:'Выбрать фильм',created_by:'preview-liza'},
    {id:'preview-reminder-now',reminder_date:today,title:'Созвон вечером',note:'После ужина',created_by:'preview-dias'},
    {id:'preview-reminder-next',reminder_date:moscowParts(new Date(Date.now()+86400000)).iso,title:'Послушать новый плейлист',created_by:'preview-liza'}
  ];
  try {
    calendarReminders = JSON.parse(localStorage.getItem(previewCalendarKey)) ?? sampleReminders;
  } catch {
    calendarReminders = sampleReminders;
  }
  calendarRemindersStatus = 'ready';
  calendarReminderProfiles = {'preview-dias':{display_name:'Диас'},'preview-liza':{display_name:'Лиза'}};


  cipherBook = [{id:'demo-cipher',title:'Звезда у окна',hint:'Код для демо: 160426',mine:false,unlocked:false}];
  renderCityWeather('almaty',8,3,22);
  renderPreviewPresence();
  resetTouchPhrase();
  updateDedovskTime();
  updateAlmatyTime();
  applyTimeOfDay();
  uRemove(LAST_TAB_KEY);
  uRemove('place_state');
  initAppHistory();
  renderCalendarReminderPanel();
  shelterDemoWeather();
  setInterval(updateMeetingCountdown, 1000);
  shelterDemoActivity();
}

const chatDay = new Intl.DateTimeFormat('ru-RU', {timeZone:'Europe/Moscow', dateStyle:'long'});
const chatTime = new Intl.DateTimeFormat('ru-RU', {timeZone:'Europe/Moscow', hour:'2-digit', minute:'2-digit'});
const previewChatKey = 'shelter-preview-chat';
const chatReactions = new Map([
  ['❤️','Сердце'], ['🥰','Нежность'], ['👅','Язык'], ['💅','Ногти'],
  ['😂','Смешно'], ['👍','Нравится'], ['🔥','Огонь'], ['✨','Искры'],
  ['🫂','Обнимаю'], ['😘','Целую'], ['😍','Восхищение'], ['🤭','Смущаюсь'], ['😢','Грустно'],
  ['😮','Удивление'], ['💋','Поцелуй'], ['🥺','Трогательно']
]);
const pendingChatReactions = new Map();
let chatMessages = [];
let chatLinkTarget = null;
let chatLoaded = false;
let chatRequest = 0;
let chatReplyId = null;
let chatDraftId = null;
let chatDraftOwner = null;
const chatPendingReads = new Set();
const chatConfirmedReads = new Set();
let chatActionId = null;
let chatEditing = null;
let chatSending = false;

function chatAuthor(message) {
  return message.sender_role === 'admin' ? 'Диас' : 'Лиза';
}

function chatSnippet(message) {
  const text = message.body.replace(/\s+/g, ' ').trim();
  return text.length > 105 ? text.slice(0, 104) + '…' : text;
}

function chatIsOpen() {
  return document.getElementById('tab-letters').classList.contains('active') || Boolean(document.getElementById('bal-dialog')?.open);
}

function chatNearBottom(history) {
  return history.scrollHeight - history.clientHeight - history.scrollTop < 50;
}

function bindChat() {
  const form = document.getElementById('chat-compose');
  const input = document.getElementById('chat-text');
  form.addEventListener('submit', sendChatMessage);
  document.getElementById('chat-send').addEventListener('pointerdown', event => {
    if (document.activeElement === input) event.preventDefault();
  });
  input.addEventListener('input', changeChatDraft);
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });
  const history = document.getElementById('chat-history');
  history.addEventListener('scroll', markVisibleChatRead, {passive:true});
  history.addEventListener('click', event => {
    const bubble = event.target.closest('[data-chat-message]');
    const reaction = event.target.closest('button[data-chat-reaction]');
    if (bubble && reaction) {
      void setChatReaction(bubble.dataset.chatMessage,reaction.dataset.chatReaction);
      return;
    }
    if (!bubble || (event.target.closest('button') && !event.target.closest('.chat-more')) ||
        !window.getSelection()?.isCollapsed) return;
    openChatActions(bubble.dataset.chatMessage);
  });
  history.addEventListener('contextmenu', event => {
    const bubble = event.target.closest('[data-chat-message]');
    if (!bubble || !window.getSelection()?.isCollapsed) return;
    event.preventDefault();
    openChatActions(bubble.dataset.chatMessage);
  });
  const actions = document.getElementById('chat-message-actions');
  actions.addEventListener('click', event => {
    if (event.target === actions) closeChatActions();
    const reaction = event.target.closest('button[data-chat-reaction]');
    if (reaction) {
      const id = chatActionId;
      closeChatActions();
      void setChatReaction(id,reaction.dataset.chatReaction);
      return;
    }
    const action = event.target.closest('[data-chat-action]')?.dataset.chatAction;
    if (action) void runChatAction(action);
  });
  window.addEventListener('scroll', markVisibleChatRead, {passive:true});
  window.addEventListener('resize', markVisibleChatRead, {passive:true});
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && chatIsOpen()) loadMessages();
  });
  window.addEventListener('storage', event => {
    if (shelterDemo && event.key === previewChatKey) loadPreviewChat();
  });
  setInterval(() => {
    if (!document.hidden && chatIsOpen() && !shelterDemo) loadMessages();
  }, 20000);
}

function saveChatDraft() {
  if (!currentUser || chatEditing) return;
  const text = document.getElementById('chat-text').value;
  if (text || chatReplyId) uSet('chat_draft', JSON.stringify({text, replyTo:chatReplyId, id:chatDraftId}));
  else uRemove('chat_draft');
}

function changeChatDraft() {
  if (chatEditing) return;
  chatDraftId = null;
  saveChatDraft();
}

function resetChat() {
  chatRequest++;
  chatMessages = [];
  chatLinkTarget = null;
  chatLoaded = false;
  chatDraftOwner = chatReplyId = chatDraftId = null;
  chatEditing = null;
  chatSending = false;
  document.getElementById('chat-send').disabled = false;
  closeChatActions();
  chatPendingReads.clear();
  chatConfirmedReads.clear();
  pendingChatReactions.clear();
  document.getElementById('chat-text').value = '';
  document.getElementById('chat-send-status').textContent = '';
  document.getElementById('chat-load-status').textContent = '';
  document.getElementById('chat-history').replaceChildren();
  renderChatReply();
}

function openChat() {
  if (!currentUser) return;
  if (chatDraftOwner !== currentUser.id) {
    let draft;
    try { draft = JSON.parse(uGet('chat_draft')); } catch {}
    document.getElementById('chat-text').value = draft?.text || '';
    chatReplyId = draft?.replyTo || null;
    chatDraftId = draft?.id || null;
    chatDraftOwner = currentUser.id;
  }
  renderChat(true);
  loadMessages();
}

function renderChatReply() {
  const note = document.getElementById('chat-reply');
  const send = document.getElementById('chat-send');
  const input = document.getElementById('chat-text');
  const target = chatMessages.find(message => message.id === chatReplyId);
  note.hidden = !chatReplyId && !chatEditing;
  document.getElementById('chat-reply-author').textContent = chatEditing ? 'Редактирование сообщения' : target ? chatAuthor(target) : 'Ответ';
  document.getElementById('chat-reply-text').textContent = chatEditing ? chatSnippet(chatEditing.message) : target ? chatSnippet(target) : 'Сообщение недоступно';
  send.setAttribute('aria-label',chatEditing ? 'Сохранить правку' : 'Отправить сообщение');
  send.querySelector('use').setAttribute('href',chatEditing ? '#orbit-icon-check' : '#orbit-icon-send');
  input.placeholder = chatEditing ? 'Измени сообщение…' : 'Напиши сообщение…';
}

function chooseChatReply(id) {
  if (chatSending) return;
  if (chatEditing) cancelChatAction(false);
  chatReplyId = id;
  changeChatDraft();
  renderChatReply();
  document.getElementById('chat-text').focus();
}

function goToChatQuote(id) {
  const row = document.getElementById('chat-message-' + id);
  if (!row) return;
  row.scrollIntoView({block:'nearest'});
  row.focus({preventScroll:true});
}

function renderChat(toBottom = false) {
  if (!currentUser || !chatIsOpen()) return;
  const history = document.getElementById('chat-history');
  const pinned = toBottom || chatNearBottom(history);
  const previousScroll = history.scrollTop;
  const byId = new Map(chatMessages.map(message => [message.id, message]));
  let previousDay = '';
  history.innerHTML = chatMessages.map(message => {
    const isMine = message.sender_id === currentUser.id;
    const id = escapeHtml(message.id);
    const date = new Date(message.created_at);
    const day = chatDay.format(date);
    const separator = day !== previousDay ? `<div class="chat-day">${escapeHtml(day)}</div>` : '';
    previousDay = day;
    const quoted = byId.get(message.reply_to_id);
    const quote = quoted ? `<button class="chat-quote" type="button" data-quote="${escapeHtml(quoted.id)}" onclick="goToChatQuote(this.dataset.quote)"><strong>${chatAuthor(quoted)}</strong><span>${escapeHtml(chatSnippet(quoted))}</span></button>` : '';
    return `${separator}<article class="chat-bubble${isMine ? ' chat-bubble-own' : ''}" id="chat-message-${id}" data-chat-message="${id}" tabindex="-1">
      <strong class="chat-author">${chatAuthor(message)}</strong>
      ${quote}
      <p class="chat-text">${escapeHtml(message.body)}</p>
      ${renderChatReactions(message)}
      <div class="chat-bubble-footer">
        ${message.edited_at ? '<span class="chat-edited">изменено</span>' : ''}
        <time datetime="${escapeHtml(message.created_at)}">${chatTime.format(date)}</time>
        <button type="button" class="chat-more chat-icon-button" aria-label="Действия с сообщением" aria-haspopup="dialog">⋯</button>
      </div>
    </article>`;
  }).join('');
  if (chatLoaded && !chatMessages.length) history.innerHTML = '<p class="chat-empty">Здесь появится ваша переписка.</p>';
  history.scrollTop = pinned ? history.scrollHeight : previousScroll;
  if (chatLinkTarget && chatLoaded) {
    const row = document.getElementById('chat-message-' + chatLinkTarget);
    chatLinkTarget = null;
    if (row) {
      row.scrollIntoView({block:'center',behavior:'instant'});
      row.focus({preventScroll:true});
    } else if (!shelterDemo) showLizaToast('Сообщение недоступно. Переписка открыта.');
  }
  renderChatReply();
  requestAnimationFrame(markVisibleChatRead);
}

function updateChatViews(toBottom = false) {
  if (currentRole === 'admin') {
    const sent = chatMessages.filter(message => message.sender_id === currentUser.id).length;
    document.getElementById('adm-count-inbox').textContent = chatMessages.length - sent;
    document.getElementById('adm-count-replies').textContent = sent;
  }
  renderHomeActivity();
  renderChat(toBottom);
}

function loadPreviewChat() {
  try { chatMessages = JSON.parse(localStorage.getItem(previewChatKey)); } catch {}
  if (!Array.isArray(chatMessages)) {
    chatMessages = [
      {id:'preview-letter-1', sender_id:'preview-dias', sender_role:'admin', body:'Как прошёл твой день?', created_at:new Date(Date.now()-600000).toISOString(), is_read:false},
      {id:'preview-letter-2', sender_id:'preview-liza', sender_role:'user', body:'Хорошо! Вечером можем созвониться.', created_at:new Date(Date.now()-480000).toISOString(), is_read:true, reply_to_id:'preview-letter-1'}
    ];
    localStorage.setItem(previewChatKey, JSON.stringify(chatMessages));
  }
  chatLoaded = true;
  if (currentUser) updateChatViews();
}

async function loadMessages() {
  if (!currentUser) return;
  if (shelterDemo) return loadPreviewChat();
  const account = currentUser.id;
  const request = ++chatRequest;
  const status = document.getElementById('chat-load-status');
  if (!chatLoaded) status.textContent = 'Загружаю переписку…';
  const messages = [];
  const pageSize = 250;
  let columns = '*,shelter_chat_reactions(user_id,emoji)';
  for (let offset = 0; ; offset += pageSize) {
    const page = () => sb.from('messages').select(columns).order('created_at').order('id')
      .range(offset, offset + pageSize - 1);
    let {data,error} = await page();
    if (error?.code === 'PGRST200' && columns !== '*') {
      columns = '*';
      ({data,error} = await page());
    }
    if (currentUser?.id !== account || request !== chatRequest) return;
    if (error) {
      status.textContent = 'Не удалось обновить переписку. Проверю подключение ещё раз.';
      return;
    }
    messages.push(...data);
    if (data.length < pageSize) break;
  }
  status.textContent = '';
  const updatedMessages = messages.map(message => chatConfirmedReads.has(message.id) ? {...message,is_read:true} : message);
  if (!chatLoaded || JSON.stringify(chatMessages) !== JSON.stringify(updatedMessages)) {
    chatMessages = updatedMessages;
    chatLoaded = true;
    updateChatViews();
  } else markVisibleChatRead();
}

async function markVisibleChatRead() {
  if (!currentUser || !chatIsOpen() || document.hidden) return;
  const history = document.getElementById('chat-history');
  const box = history.getBoundingClientRect();
  const top = Math.max(0, box.top);
  const bottom = Math.min(innerHeight, box.bottom);
  if (top >= bottom) return;
  const account = currentUser.id;
  const role = currentRole;
  const unread = chatMessages.filter(message => {
    if (message.sender_id === account || message.is_read || chatPendingReads.has(message.id)) return false;
    const row = document.getElementById('chat-message-' + message.id)?.getBoundingClientRect();
    const visible = row ? Math.min(row.bottom, bottom) - Math.max(row.top, top) : 0;
    return row?.height > 0 && visible >= Math.min(40, row.height / 2);
  });
  if (!unread.length) return;
  const ids = unread.map(message => message.id);
  ids.forEach(id => chatPendingReads.add(id));
  try {
    if (!shelterDemo) {
      const {error} = await sb.from('messages').update({is_read:true}).eq('recipient_role',role)
        .neq('sender_id',account).in('id',ids).eq('is_read',false);
      if (error) return;
    }
    if (currentUser?.id !== account) return;
    ids.forEach(id => chatConfirmedReads.add(id));
    chatMessages = chatMessages.map(message => chatConfirmedReads.has(message.id) ? {...message,is_read:true} : message);
    if (shelterDemo) localStorage.setItem(previewChatKey, JSON.stringify(chatMessages));
    renderHomeActivity();
  } finally {
    if (currentUser?.id === account) ids.forEach(id => chatPendingReads.delete(id));
  }
}

function openChatActions(id) {
  const message = chatMessages.find(row => row.id === id);
  const dialog = document.getElementById('chat-message-actions');
  if (!message || !currentUser || dialog.open) return;
  chatActionId = id;
  dialog.querySelector('#chat-actions-preview').textContent = chatSnippet(message);
  const selected = ownChatReactions(message);
  dialog.querySelector('.chat-reaction-picker').innerHTML = Array.from(chatReactions, ([emoji,label]) =>
    `<button type="button" data-chat-reaction="${emoji}" aria-label="${label}" aria-pressed="${selected.includes(emoji)}">${emoji}</button>`
  ).join('');
  const own = message.sender_id === currentUser.id;
  dialog.querySelector('[data-chat-action="edit"]').hidden = !own;
  dialog.querySelector('[data-chat-action="delete"]').hidden = !own && (shelterDemo || currentRole !== 'admin');
  dialog.showModal();
}

function closeChatActions() {
  document.getElementById('chat-message-actions').close();
  chatActionId = null;
}

function ownChatReactions(message) {
  return (message.shelter_chat_reactions || []).filter(row => row.user_id === currentUser?.id).map(row => row.emoji);
}

function renderChatReactions(message) {
  const reactions = message.shelter_chat_reactions || [];
  if (!reactions.length) return '';
  const buttons = Array.from(chatReactions, ([emoji,label]) => {
    const users = reactions.filter(row => row.emoji === emoji);
    if (!users.length) return '';
    const mine = users.some(row => row.user_id === currentUser.id);
    const names = users.map(row => row.user_id === currentUser.id ? 'Ты' : currentRole === 'admin' ? 'Лиза' : 'Диас').join(', ');
    return `<button type="button" data-chat-reaction="${emoji}" aria-label="${label}, ${names}" title="${names}" aria-pressed="${mine}">${emoji}<span>${users.length}</span></button>`;
  }).join('');
  return `<div class="chat-reactions" aria-label="Реакции">${buttons}</div>`;
}

async function setChatReaction(id, emoji) {
  const owner = currentUser?.id;
  const message = chatMessages.find(row => row.id === id);
  if (!owner || !message || !chatReactions.has(emoji) || pendingChatReactions.has(id)) return;
  const selected = ownChatReactions(message);
  const remove = selected.includes(emoji);
  if (selected.length >= 2 && !remove) return showLizaToast('Можно поставить две реакции. Сними одну, чтобы выбрать другую.');
  const attempt = {};
  pendingChatReactions.set(id,attempt);
  try {
    if (shelterDemo) {
      loadPreviewChat();
      const fresh = chatMessages.find(row => row.id === id);
      if (!fresh) return;
      if (!remove && ownChatReactions(fresh).length >= 2) throw new Error('reaction_limit');
      fresh.shelter_chat_reactions = (fresh.shelter_chat_reactions || []).filter(row => !(row.user_id === owner && row.emoji === emoji));
      if (!remove) fresh.shelter_chat_reactions.push({user_id:owner,emoji});
      localStorage.setItem(previewChatKey,JSON.stringify(chatMessages));
      renderChat();
    } else {
      const {data,error} = await sb.rpc('shelter_set_chat_reaction',{p_message:id,p_emoji:emoji,p_add:!remove});
      if (error) throw error;
      if (currentUser?.id === owner) await loadMessages();
      if (data === 'limit') throw new Error('reaction_limit');
    }
  } catch(error) {
    if (currentUser?.id === owner) showLizaToast(error.message === 'reaction_limit' ?
      'Можно поставить две реакции. Сними одну, чтобы выбрать другую.' : 'Реакция не сохранилась. Попробуй ещё раз.');
  } finally {
    if (pendingChatReactions.get(id) === attempt) pendingChatReactions.delete(id);
  }
}

async function runChatAction(action) {
  const message = chatMessages.find(row => row.id === chatActionId);
  closeChatActions();
  if (!message) return;
  if (action === 'reply') chooseChatReply(message.id);
  if (action === 'edit') beginChatEdit(message);
  if (action === 'delete') await deleteChatMessage(message.id);
  if (action === 'copy') {
    try {
      await navigator.clipboard.writeText(message.body);
      showLizaToast('Текст скопирован.');
    } catch {
      showLizaToast('Копирование недоступно. Выдели текст сообщения вручную.');
    }
  }
}

function beginChatEdit(message) {
  if (chatSending || message.sender_id !== currentUser?.id) return;
  if (chatEditing) cancelChatAction(false);
  const input = document.getElementById('chat-text');
  chatEditing = {message, draft:{text:input.value, replyTo:chatReplyId, id:chatDraftId}};
  chatReplyId = null;
  input.value = message.body;
  document.getElementById('chat-send-status').textContent = '';
  renderChatReply();
  input.focus({preventScroll:true});
  input.setSelectionRange(input.value.length,input.value.length);
}

function cancelChatAction(focus = true) {
  if (chatSending) return;
  const input = document.getElementById('chat-text');
  if (chatEditing) {
    const {draft} = chatEditing;
    chatEditing = null;
    input.value = draft.text;
    chatReplyId = draft.replyTo;
    chatDraftId = draft.id;
  } else {
    chatReplyId = chatDraftId = null;
  }
  document.getElementById('chat-send-status').textContent = '';
  saveChatDraft();
  renderChatReply();
  if (focus) input.focus({preventScroll:true});
}

async function saveChatEdit(editing, text) {
  const original = editing.message;
  if (shelterDemo) {
    loadPreviewChat();
    const current = chatMessages.find(message => message.id === original.id);
    if (!current || (current.edited_at || null) !== (original.edited_at || null)) return null;
    current.body = text;
    current.edited_at = new Date().toISOString();
    localStorage.setItem(previewChatKey,JSON.stringify(chatMessages));
    return current.edited_at;
  }

  const {data,error} = await sb.rpc('shelter_edit_message',{
    message_id:original.id, new_body:text, previous_edit:original.edited_at || null
  });
  if (error) throw error;
  return data;
}

async function sendChatMessage(event) {
  event.preventDefault();
  const input = document.getElementById('chat-text');
  const button = document.getElementById('chat-send');
  const status = document.getElementById('chat-send-status');
  const text = input.value.trim();
  if (!currentUser || !text || chatSending) return;
  const owner = currentUser.id;
  const attempt = {};
  const editing = chatEditing;
  const reply = chatReplyId;
  const snapshot = input.value;
  let payload;
  if (!editing) {
    chatDraftId ||= crypto.randomUUID();
    saveChatDraft();
    payload = {id:chatDraftId,sender_id:owner,sender_role:currentRole,
      recipient_role:currentRole === 'admin' ? 'user' : 'admin',body:text};
    if (reply) payload.reply_to_id = reply;
  }
  chatSending = attempt;
  button.disabled = true;
  status.textContent = '';
  try {
    if (editing) {
      const editedAt = await saveChatEdit(editing,text);
      if (chatSending !== attempt || currentUser?.id !== owner) return;
      if (!editedAt) {
        status.textContent = 'Сообщение уже изменилось или было удалено. Открой его заново.';
        return;
      }
      if (input.value === snapshot) {
        const {draft} = editing;
        chatEditing = null;
        chatDraftId = draft.id;
        chatReplyId = draft.replyTo;
        input.value = draft.text;
      } else {
        editing.message = {...editing.message,body:text,edited_at:editedAt};
      }
    } else {
      if (shelterDemo) {
        loadPreviewChat();
        chatMessages.push({...payload,created_at:new Date().toISOString(),is_read:false});
        localStorage.setItem(previewChatKey,JSON.stringify(chatMessages));
      } else {
        const {error} = await sb.from('messages').insert(payload);
        if (error?.code === '23505') {
          const {data,error:readError} = await sb.from('messages').select('id').eq('id',payload.id).eq('sender_id',owner).maybeSingle();
          if (readError || !data) throw error;
        } else if (error) throw error;
      }
      if (chatSending !== attempt || currentUser?.id !== owner) return;
      if (chatDraftId === payload.id && input.value === snapshot) {
        input.value = '';
        chatReplyId = chatDraftId = null;
      }
    }
    saveChatDraft();
    renderChatReply();
    if (!shelterDemo) await loadMessages();
    if (chatSending === attempt && currentUser?.id === owner) updateChatViews(!editing);
  } catch (error) {
    if (chatSending === attempt && currentUser?.id === owner) {
      status.textContent = editing ? 'Не удалось сохранить правку. Текст остался в поле ввода.' :
        error?.code === '23503' && reply ? 'Сообщение для ответа недоступно. Убери цитату, чтобы отправить текст.' :
        ['PGRST204','42703'].includes(error?.code) && reply ? 'Ответы с цитатой пока недоступны. Текст сохранён в черновике.' :
        'Не удалось отправить. Текст остался в поле ввода.';
    }
  } finally {
    if (chatSending === attempt) {
      chatSending = false;
      button.disabled = false;
    }
  }
}

async function deleteChatMessage(id) {
  const message = chatMessages.find(row => row.id === id);
  const owner = currentUser?.id;
  const own = message?.sender_id === owner;
  if (!owner || !message || (!own && (shelterDemo || currentRole !== 'admin')) ||
      !confirm('Удалить это сообщение у вас обоих?')) return;
  try {
    if (shelterDemo) {
      loadPreviewChat();
      chatMessages = chatMessages.filter(row => row.id !== id).map(row =>
        row.reply_to_id === id ? {...row,reply_to_id:null} : row);
      localStorage.setItem(previewChatKey,JSON.stringify(chatMessages));
    } else {
      const {error} = own ? await sb.rpc('shelter_delete_message',{message_id:id}) :
        await sb.from('messages').delete().eq('id',id);
      if (error) throw error;
      await loadMessages();
    }
    if (currentUser?.id !== owner) return;
    if (!chatSending && (chatEditing?.message.id === id || chatReplyId === id)) cancelChatAction(false);
    updateChatViews();
  } catch {
    showLizaToast('Не удалось удалить сообщение.');
  }
}

function orbitNavigate(tab) {
  const current = document.getElementById(tab);
  if (!current) return;
  if (current.classList.contains('active')) {
    if (document.getElementById('sidebar').classList.contains('active')) toggleSidebar();
    return;
  }
  switchTab(tab);
  window.scrollTo(0, 0);
}
