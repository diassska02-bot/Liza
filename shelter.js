const shelterDemo = ['localhost', '127.0.0.1', ''].includes(location.hostname)
  && new URLSearchParams(location.search).has('preview');
const shelterMoods = { tired:'Устала', miss:'Скучаю', smile:'Хочу улыбнуться', sleep:'Перед сном' };
const shelterBucket = 'shelter-messages';
const shelterDate = new Intl.DateTimeFormat('ru-RU', { timeZone:'Europe/Moscow', dateStyle:'medium', timeStyle:'short' });
let shelterScheduled = [];
let shelterMood = null;
let shelterMessage = null;
let shelterBusy = false;
let shelterOwner = null;
let shelterWeatherHome = null;
let shelterWeatherParent = null;
const shelterSamples = [
  ['tired','Можно выдохнуть','Кисонька, на сегодня уже достаточно. Устройся поудобнее, выпей чего-нибудь тёплого и побудь немного в тишине. Я мысленно рядом.'],
  ['tired','Пять минут для тебя','Отложи всё на пять минут. Представь, что я укрыл тебя пледом и поставил чай рядом. Вот и вся задача на сейчас.'],
  ['miss','Если бы я был рядом','Мы бы вышли за чем-нибудь вкусным и по дороге придумали бы совершенно бесполезный, но очень смешной план на вечер.'],
  ['smile','Один важный вопрос','Если звезда упала, потому что устала висеть, ей полагается выходной? Я голосую за два.'],
  ['sleep','Тихой ночи','Пускай сегодня всё уже будет сделано. Спокойной ночи, моя звёздочка.'],
  [null,'Маленький сюрприз','Это пример послания, которое появится на главной в назначенное время.']
].map(([mood,title,body],id)=>({id:String(id),mood,title,body}));
const shelterDemoSeen = new Set();
const shelterDemoFavorites = new Set();

async function shelterRequest(action, value = null) {
  if (shelterDemo) {
    if (action === 'scheduled') return shelterSamples.filter(m => !m.mood && !shelterDemoSeen.has(m.id));
    if (action === 'saved') return shelterSamples.filter(m => shelterDemoFavorites.has(m.id));
    if (action === 'history') return shelterSamples.filter(m => shelterDemoSeen.has(m.id));
    if (action === 'favorite') {
      if (shelterDemoFavorites.has(value)) shelterDemoFavorites.delete(value);
      else shelterDemoFavorites.add(value);
      return shelterDemoFavorites.has(value);
    }
    const pool = shelterSamples.filter(m => m.mood === value);
    const message = action === 'open' ? shelterSamples.find(m => m.id === value)
      : pool.find(m => !shelterDemoSeen.has(m.id)) || pool.find(m => shelterDemoFavorites.has(m.id));
    if (!message) return null;
    const repeat = shelterDemoSeen.has(message.id);
    shelterDemoSeen.add(message.id);
    return {...message, repeat, favorite:shelterDemoFavorites.has(message.id)};
  }
  const {data,error} = await sb.rpc('shelter_read', {operation:action, arg:value});
  if (error) throw error;
  return data;
}

function shelterActivity() {
  shelterUpdateHero();
  if (shelterOwner !== currentUser?.id || currentRole === 'admin') return [];
  return shelterScheduled.map(m => `<button class="activity-row actionable" onclick="shelterOpenScheduled('${escapeHtml(m.id)}')"><span aria-hidden="true">✦</span><span>Для тебя открылось послание · ${escapeHtml(m.title)}</span><span class="activity-time">Новое</span></button>`);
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
        <option value="memory">Фото или видео</option><option value="album">Альбом</option>
        <option value="poem">Стихотворение</option>
      </select></label>
      <label data-studio="cipher song album poem">Название<input name="title" maxlength="120"></label>
      <label data-studio="cipher">Шестизначный код<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off"></label>
      <label data-studio="cipher">Подсказка<input name="hint" maxlength="200"></label>
      <label data-studio="cipher poem">Текст<textarea name="body" rows="5" maxlength="8000"></textarea></label>
      <label data-studio="song">Аудиофайл<input name="audio" type="file" accept="audio/*"></label>
      <label data-studio="song">Обложка (необязательно)<input name="cover" type="file" accept="image/*"></label>
      <label data-studio="memory">Альбом<select name="album"></select></label>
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
  };
  form.elements.kind.addEventListener('change', showFields);
  form.addEventListener('submit', shelterStudioSave);
  shelterStudioAlbums(form);
  showFields();
}

function shelterStudioAlbums(form) {
  form.elements.album.innerHTML = '<option value="">Выбери альбом</option>' + galleryAlbums.map(album =>
    `<option value="${escapeHtml(String(album.id))}">${escapeHtml(album.title)}</option>`).join('');
}

async function shelterStudioSave(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  if (!currentUser || button.disabled) return;
  const fields = form.elements, kind = fields.kind.value;
  const title = fields.title.value.trim(), body = fields.body.value.trim(), code = fields.code.value.trim();
  const status = form.querySelector('#studio-status');
  if ((kind !== 'memory' && !title) || (['cipher','poem'].includes(kind) && !body) ||
      (kind === 'cipher' && !/^\d{6}$/.test(code))) {
    status.textContent = 'Заполни название, текст и код в полях, которые показаны.';
    return;
  }
  button.disabled = true;
  const uploaded = [];
  let saved = 0;
  try {
    if (shelterDemo) {
      if (kind === 'cipher') {
        if (Array.from(shelterDemoCiphers.values()).some(item => item.mine && item.code === code)) {
          status.textContent = 'Ты уже использовала этот код для другого послания.';
          return;
        }
        const id = crypto.randomUUID();
        cipherBook.unshift({id,title,hint:fields.hint.value.trim(),mine:true});
        shelterDemoCiphers.set(id,{title,body,code,mine:true});
      } else if (kind === 'album') {
        galleryAlbums.push({id:crypto.randomUUID(),title});
        shelterStudioAlbums(form);
      }
      status.textContent = kind === 'cipher' || kind === 'album' ? 'Добавлено в демоверсию.' : 'Форма проверена. Для загрузки нужна рабочая база.';
      return;
    }
    const author = currentUser.id;
    const store = async (file, folder, onProgress) => {
      const path = await uploadMediaFile(file, `${folder}/${author}`, onProgress);
      if (path) uploaded.push(path);
      return path;
    };
    if (kind === 'memory') {
      const files = Array.from(fields.memory.files);
      for (const file of files) {
        const type = file.type.split('/')[0];
        if (!['image','video'].includes(type)) throw new Error('Выбери фото или видео.');
        const path = await store(file,'gallery',(percent) => { status.textContent = `Файл ${saved + 1} из ${files.length} · ${Math.round(percent)}%`; });
        const {error} = await sb.from('gallery_items').insert({
          album_id:fields.album.value, file_path:path, media_type:type, original_name:file.name, created_by:author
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
      } else if (kind === 'album') {
        table = 'gallery_albums'; data = {title,description:''};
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
    const refresh = {cipher:loadCiphers, song:loadSongs, poem:loadRemotePoems, album:loadGallery, memory:loadGallery};
    fields.title.value = fields.body.value = fields.code.value = fields.hint.value = '';
    fields.audio.value = fields.cover.value = fields.memory.value = '';
    status.textContent = kind === 'memory' ? `Добавлено файлов: ${saved}.` : 'Добавлено.';
    Promise.resolve(refresh[kind]()).then(() => shelterStudioAlbums(form)).catch(console.warn);
  } catch (error) {
    if (uploaded.length) await sb.storage.from('constellation-media').remove(uploaded);
    status.textContent = saved ? `Загружено файлов: ${saved}. Остальные не удалось добавить.` :
      error.code === '23505' && kind === 'cipher' ? 'Этот код уже есть среди твоих шифров.' : 'Не удалось добавить. Проверь файл или попробуй позже.';
  } finally {
    button.disabled = false;
  }
}

function shelterSetLayout(tabId) {
  const home = tabId === 'tab-home' && currentRole !== 'admin';
  document.body.dataset.edition = home ? 'home' : tabId === 'tab-comfort' ? 'comfort'
    : tabId === 'tab-calendar' ? 'calendar' : 'section';
  const weather = document.querySelector('.dual-weather-grid');
  shelterWeatherHome ??= document.querySelector('.edition-weather-summary');
  shelterWeatherParent ??= document.querySelector('.top-nav');
  const destination = home ? shelterWeatherHome : shelterWeatherParent;
  if (weather && destination && weather.parentElement !== destination) destination.append(weather);
  if (home) shelterUpdateHero();
}

function shelterUnreadReply() {
  return Object.values(rawRepliesData || {}).some(reply => !reply.is_read);
}

function shelterUpdateHero() {
  const hasLetter = (shelterOwner === currentUser?.id && shelterScheduled.length > 0) || shelterUnreadReply();
  document.getElementById('edition-hero-caption').hidden = !hasLetter;
  document.querySelector('#edition-hero-action span').textContent = hasLetter ? 'Открыть послание' : 'Открыть, когда…';
}

function shelterHeroOpen() {
  if (shelterOwner === currentUser?.id && shelterScheduled.length) return shelterOpenScheduled(shelterScheduled[0].id);
  if (shelterUnreadReply()) return switchTab('tab-letters');
  return switchTab('tab-comfort');
}

async function shelterRefresh() {
  if (!currentUser || currentRole === 'admin' || shelterDemo) return;
  const owner = currentUser.id;
  try {
    const messages = await shelterRequest('scheduled');
    if (currentUser?.id !== owner) return;
    shelterOwner = owner;
    shelterScheduled = messages || [];
    renderHomeActivity();
    const list = document.getElementById('shelter-scheduled');
    if (list) shelterRenderScheduled(list);
  } catch (error) {
    console.warn('Не удалось обновить послания', error);
  }
}

function shelterRenderScheduled(list) {
  list.innerHTML = shelterScheduled.map(m => `<button class="shelter-action" onclick="shelterChoose('open','${escapeHtml(m.id)}')">✦ ${escapeHtml(m.title)}</button>`).join('');
}

function shelterOpen() {
  if (!currentUser || currentRole === 'admin') return;
  const panel = document.getElementById('tab-comfort');
  if (panel.dataset.owner !== currentUser.id) {
    panel.dataset.owner = currentUser.id;
    shelterMood = null;
    shelterMessage = null;
    panel.innerHTML = `<div class="card shelter-panel">
      <aside class="edition-comfort-aside">
      <h1>Открыть, когда…</h1>
      <div class="shelter-moods" aria-label="По настроению">${Object.entries(shelterMoods).map(([key,label]) =>
        `<button aria-pressed="false" data-mood="${key}" onclick="shelterChoose('next','${key}')">${label}</button>`).join('')}</div>
      <div class="shelter-actions edition-comfort-links">
        <button class="shelter-action" onclick="shelterChoose('saved')">Избранное</button>
        <button class="shelter-action" onclick="shelterChoose('history')">Открытые послания</button>
      </div>
      </aside>
      <div class="edition-comfort-content">
        <div id="shelter-scheduled" class="shelter-actions"></div>
        <p id="shelter-status" class="shelter-meta" role="status"></p>
        <div id="shelter-content"><p class="edition-comfort-empty">Выбери, что тебе сейчас нужно.</p></div>
      </div>
    </div>`;
    const saved = uGet('shelter-current');
    if (saved) shelterChoose('open', saved);
  }
  shelterRenderScheduled(document.getElementById('shelter-scheduled'));
}

async function shelterOpenScheduled(id) {
  switchTab('tab-comfort');
  if (shelterBusy) {
    // The first visit may be restoring the previously opened card.
    await shelterPending;
  }
  return shelterChoose('open', id);
}

let shelterPending;
function shelterChoose(action, value = null) {
  if (shelterBusy) return shelterPending;
  shelterPending = shelterShow(action, value);
  return shelterPending;
}

async function shelterShow(action, value) {
  const status = document.getElementById('shelter-status');
  const content = document.getElementById('shelter-content');
  if (!status || !currentUser || currentRole === 'admin') return;
  const owner = currentUser.id;
  shelterBusy = true;
  status.textContent = 'Открываю…';
  try {
    const result = await shelterRequest(action, value);
    if (currentUser?.id !== owner) return;
    status.textContent = '';
    if (action === 'saved' || action === 'history') {
      content.innerHTML = result.length ? `<div class="shelter-actions">${result.map(m =>
        `<button class="shelter-action" onclick="shelterChoose('open','${escapeHtml(m.id)}')">${escapeHtml(m.title)}</button>`).join('')}</div>`
        : '<p class="shelter-meta">Здесь пока нет посланий.</p>';
      return;
    }
    shelterMessage = result;
    shelterMood = result?.mood || (action === 'next' ? value : null);
    document.querySelectorAll('.shelter-moods button').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.mood === shelterMood)));
    if (!result) {
      content.innerHTML = '<p class="shelter-meta">Новых посланий здесь пока нет. Можно вернуться к уже открытым.</p>';
      return;
    }
    uSet('shelter-current', result.id);
    content.innerHTML = shelterCard(result, true);
    await shelterAttachMedia(content, result);
    if (shelterDemo) {
      shelterScheduled = await shelterRequest('scheduled');
      shelterRenderScheduled(document.getElementById('shelter-scheduled'));
      shelterDemoActivity();
    } else shelterRefresh();
  } catch (error) {
    console.warn('Не удалось открыть послание', error);
    status.textContent = 'Не удалось загрузить послание. Попробуй ещё раз.';
  } finally {
    shelterBusy = false;
  }
}

function shelterCard(item, interactive = false) {
  return `<article class="shelter-message">
    ${item.repeat ? '<small class="shelter-meta">Из любимых</small>' : ''}
    <span class="shelter-letter-star" aria-hidden="true">✦</span>
    <h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.body || '')}</p>
    <div data-shelter-media></div>
    ${interactive ? `<div class="shelter-actions">
      <button class="shelter-action" id="shelter-favorite" aria-pressed="${Boolean(item.favorite)}" onclick="shelterFavorite()">${item.favorite ? 'В избранном' : 'Сохранить'}</button>
      ${item.mood ? `<button class="shelter-action" onclick="shelterChoose('next','${escapeHtml(item.mood)}')">Открыть ещё</button>` : ''}
    </div>` : ''}
  </article>`;
}

async function shelterAttachMedia(container, item, localUrl = null) {
  if (!item.media_type) return;
  const holder = container.querySelector('[data-shelter-media]');
  if (!holder) return;
  const result = localUrl ? {data:{signedUrl:localUrl}} : await sb.storage.from(shelterBucket).createSignedUrl(item.media_path, 3600);
  if (result.error || !result.data?.signedUrl) {
    holder.textContent = 'Не удалось открыть вложение.';
    return;
  }
  const media = document.createElement(item.media_type === 'image' ? 'img' : item.media_type);
  media.src = result.data.signedUrl;
  if (media.tagName === 'IMG') media.alt = 'Фото к посланию';
  else {
    media.controls = true;
    media.preload = 'metadata';
    media.playsInline = true;
  }
  holder.replaceChildren(media);
}

async function shelterFavorite() {
  const button = document.getElementById('shelter-favorite');
  const message = shelterMessage;
  if (!message || !button) return;
  button.disabled = true;
  try {
    message.favorite = await shelterRequest('favorite', message.id);
    button.setAttribute('aria-pressed', String(message.favorite));
    button.textContent = message.favorite ? 'В избранном' : 'Сохранить';
  } catch (error) {
    document.getElementById('shelter-status').textContent = 'Не удалось обновить избранное.';
  } finally {
    button.disabled = false;
  }
}

const shelterAdminState = { previewUrl:null };
async function shelterAdminLoad() {
  if (currentRole !== 'admin') return;
  const panel = document.getElementById('admin-sec-comfort');
  if (!panel.querySelector('form')) {
    panel.innerHTML = `<h2>Послания для Лизы</h2>
      <form class="shelter-admin-form" id="shelter-admin-form">
        <label>Заголовок<input name="title" required maxlength="120"></label>
        <label>Текст<textarea name="body" rows="4" maxlength="8000"></textarea></label>
        <label>Фото, голосовое, видео или песня<input name="media" type="file" accept="image/*,audio/*,video/*"></label>
        <label>Когда открыть<select name="channel"><option value="mood">По настроению</option><option value="scheduled">По расписанию</option></select></label>
        <label id="shelter-admin-mood">Настроение<select name="mood">${Object.entries(shelterMoods).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>
        <label id="shelter-admin-time" hidden>Дата и время по Дедовску<input name="release" type="datetime-local"></label>
        <div class="shelter-actions"><button type="button" class="shelter-action" id="shelter-preview-button">Предпросмотр</button>
          <button type="submit" class="shelter-action" value="draft">Сохранить черновик</button>
          <button type="submit" class="shelter-action" value="publish">Добавить послание</button></div>
      </form><p id="shelter-admin-status" role="status"></p><div id="shelter-admin-preview"></div><div id="shelter-admin-list"></div>`;
    const form = panel.querySelector('form');
    const update = () => {
      const scheduled = form.elements.channel.value === 'scheduled';
      panel.querySelector('#shelter-admin-mood').hidden = scheduled;
      panel.querySelector('#shelter-admin-time').hidden = !scheduled;
    };
    form.elements.channel.addEventListener('change', update);
    form.addEventListener('submit', shelterAdminSave);
    panel.querySelector('#shelter-preview-button').addEventListener('click', () => {
      const file = form.elements.media.files[0];
      const preview = panel.querySelector('#shelter-admin-preview');
      if (shelterAdminState.previewUrl) URL.revokeObjectURL(shelterAdminState.previewUrl);
      shelterAdminState.previewUrl = file ? URL.createObjectURL(file) : null;
      preview.innerHTML = shelterCard({title:form.elements.title.value,body:form.elements.body.value,media_type:file?.type.split('/')[0]});
      if (file) shelterAttachMedia(preview, {media_type:file.type.split('/')[0]}, shelterAdminState.previewUrl);
    });
  }
  const {data,error} = await sb.rpc('shelter_admin_list');
  const list = panel.querySelector('#shelter-admin-list');
  if (error) {
    list.textContent = 'Список посланий недоступен.';
    return;
  }
  const queue = data.queue || {};
  list.innerHTML = `<h3>Непрочитанные по настроению</h3><ul>${Object.entries(shelterMoods).map(([key,label]) =>
    `<li>${label} · ${queue[key] || 0}${key === 'tired' && (queue[key] || 0) <= 2 ? ' · пора пополнить' : ''}</li>`).join('')}</ul>
    <h3>Черновики и публикации</h3>${(data.messages || []).map(m => `<article class="shelter-message"><b>${escapeHtml(m.title)}</b>
      <p>${m.is_draft ? 'Черновик' : m.release_at ? shelterDate.format(new Date(m.release_at)) : shelterMoods[m.mood]}</p>
      ${m.is_draft ? `<button class="shelter-action" onclick="shelterPublishDraft('${escapeHtml(m.id)}',this)">Добавить послание</button>` : ''}</article>`).join('')}`;
}

async function shelterPublishDraft(id, button) {
  const status = document.getElementById('shelter-admin-status');
  button.disabled = true;
  const {error} = await sb.from('shelter_messages').update({is_draft:false}).eq('id',id);
  status.textContent = error ? 'Не удалось добавить черновик. Для расписания нужна будущая дата.' : 'Послание добавлено.';
  if (!error) shelterAdminLoad();
  else button.disabled = false;
}

async function shelterAdminSave(event) {
  event.preventDefault();
  if (currentRole !== 'admin') return;
  const form = event.currentTarget;
  const fields = form.elements;
  const status = document.getElementById('shelter-admin-status');
  const file = fields.media.files[0];
  const scheduled = fields.channel.value === 'scheduled';
  const release = scheduled && fields.release.value ? new Date(fields.release.value + ':00+03:00') : null;
  const draft = event.submitter?.value === 'draft';
  const title = fields.title.value.trim();
  const body = fields.body.value.trim();
  const mediaType = file?.type.split('/')[0];
  if (!title || (!body && !file) || (scheduled && (!release || !Number.isFinite(+release) || (!draft && +release <= Date.now())))
    || (file && (!['audio','video','image'].includes(mediaType) || file.size > 25 * 1024 * 1024))) {
    status.textContent = 'Укажи заголовок, добавь текст или медиа до 25 МБ и проверь дату публикации.';
    return;
  }
  [...form.querySelectorAll('button')].forEach(b => b.disabled = true);
  status.textContent = 'Сохраняю…';
  let path = null;
  let uploaded = false;
  try {
    const id = crypto.randomUUID();
    if (file) {
      path = id + '/' + (file.name.replace(/[^a-zA-Z0-9._-]/g,'_') || 'media');
      const {error} = await sb.storage.from(shelterBucket).upload(path,file);
      if (error) throw error;
      uploaded = true;
    }
    const {error} = await sb.from('shelter_messages').insert({id,title,body,
      mood:scheduled ? null : fields.mood.value, release_at:release?.toISOString() || null,
      is_draft:draft, media_path:path, media_type:mediaType || null});
    if (error) throw error;
    form.reset();
    fields.channel.dispatchEvent(new Event('change'));
    status.textContent = draft ? 'Черновик сохранён.' : 'Послание добавлено.';
    shelterAdminLoad();
  } catch (error) {
    if (uploaded) await sb.storage.from(shelterBucket).remove([path]);
    status.textContent = 'Не удалось сохранить послание.';
  } finally {
    [...form.querySelectorAll('button')].forEach(b => b.disabled = false);
  }
}

function shelterDemoActivity() {
  document.getElementById('home-activity-list').innerHTML = shelterActivity().join('') +
    '<button class="activity-row actionable" onclick="switchTab(\'tab-cipher\');selectCipher(\'demo-cipher\')">Новый шифр · Звезда у окна</button>';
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
  const temperatures = {0:'−4', 73:'−5', 63:'+4', 45:'+1', 95:'+9'};
  const apply = () => {
    const code = Number(select.value);
    document.getElementById('dedovsk-icon').textContent = weatherVisual(code, 22);
    document.getElementById('dedovsk-temp').textContent = `${temperatures[code]} °C · ${weatherText(code)}`;
    setWeatherTheme(code);
    spawnMeteor(false);
  };
  select.addEventListener('change', apply);
  apply();
}

let shelterDemoAudio;
function shelterDemoMedia(file) {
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
  currentUser = {id:'shelter-preview'};
  shelterOwner = currentUser.id;
  document.body.dataset.preview = 'true';
  document.body.classList.remove('auth-pending');
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('boot-screen')?.classList.add('hidden');
  if (returning) {
    setAuthError('');
    switchTab('tab-home');
    shelterDemoActivity();
    return;
  }
  document.getElementById('account-name').textContent = 'Лиза';
  document.getElementById('account-role').textContent = '• Предпросмотр';
  document.getElementById('shared-score-line').textContent = 'Демо-рекорды · Диас — 810 · Лиза — 730';
  rawRepliesData = {
    demo1:{text:'Лиза, оставил тебе маленький сюрприз у окна.',date:formatDbDate(new Date()),timestamp:Date.now(),is_read:false},
    demo2:{text:'Как прошёл твой день?',date:formatDbDate(new Date(Date.now()-86400000)),timestamp:Date.now()-86400000,is_read:false}
  };
  couponCatalog = [
    {id:'demo-movie', title:'Выбор фильма', description:'Ты выбираешь фильм для общего вечера.', icon:'🎬',cooldown_hours:24},
    {id:'demo-letter',title:'Письмо на ночь',description:'Один тёплый текст перед сном.',icon:'✦',cooldown_hours:48},
    {id:'demo-song',title:'Песня под настроение',description:'Выбери настроение, а Диас подберёт песню.',icon:'♪',cooldown_hours:72}
  ];
  couponRedemptions = {'demo-movie':{used_at:new Date().toISOString()}};
  renderCoupons();
  poemsDatabase = [
    {id:'demo-stars',title:'Две звезды',date:'Пример стихотворения',text:'Между нами города,\nно небо у нас одно.'},
    {id:'demo-night',title:'Тихая ночь',date:'Пример стихотворения',text:'Давно погасли окна,\nа у нас ещё горит свет.'}
  ];
  songsDatabase=[{id:'demo-audio',title:'Вечерний сигнал',subtitle:'Демонстрационный фрагмент',audio_path:'demo-audio',cover_path:'./shelter-window.jpg'}];
  galleryAlbums=[{id:'demo-window',title:'Вечер у окна'}];
  galleryItems=[{id:'demo-window-image',album_id:'demo-window',media_type:'image',file_path:'./shelter-window.jpg',created_at:new Date().toISOString(),original_name:'Вечер у окна'}];
  renderRecentGalleryMemory();
  renderCityForecast('dedovsk',{temperature_2m_min:[-5,-7],temperature_2m_max:[-3,-3],weather_code:[73,73]});
  renderCityForecast('almaty',{temperature_2m_min:[2,1],temperature_2m_max:[8,9],weather_code:[3,2]});
  cipherBook = [{id:'demo-cipher',title:'Звезда у окна',hint:'Код для демо: 160426',mine:false,unlocked:false}];
  document.getElementById('almaty-temp').textContent = '+8 °C · облачно';
  document.getElementById('last-visit-text').textContent = 'рядом ✦';
  updateDedovskTime();
  updateAlmatyTime();
  uRemove('shelter-current');
  uRemove(LAST_TAB_KEY);
  uRemove('place_state');
  initAppHistory();
  shelterDemoWeather();
  setInterval(updateMeetingCountdown, 1000);
  shelterRequest('scheduled').then(messages => { shelterScheduled = messages; shelterDemoActivity(); });
}

setInterval(() => { if (!document.hidden) shelterRefresh(); }, 30000);
