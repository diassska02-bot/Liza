// Keep Telegram and browser sessions separate even inside a shared WebView.
const miniLaunch = new URLSearchParams(location.hash.slice(1)).get('tgWebAppData');
const miniMode = Boolean(miniLaunch) || new URLSearchParams(location.search).has('mini');
async function startMini(){
  const sdk=document.createElement('script');
  sdk.src='https://telegram.org/js/telegram-web-app.js?65';
  sdk.onload=()=>{
    const app=window.Telegram?.WebApp;
    if(!app)return;
    app.ready();
    app.expand();
    if(app.isVersionAtLeast('6.1')){
      const back=app.BackButton;
      back.onClick(()=>{
        if(document.getElementById('chat-message-actions').open)closeChatActions();
        else if(document.getElementById('bal-dialog').open)document.getElementById('bal-dialog').close();
        else if(document.getElementById('sidebar').classList.contains('active'))toggleSidebar();
        else if(document.body.dataset.tab!=='tab-home')history.back();
      });
      const sync=()=>document.body.dataset.tab && document.body.dataset.tab!=='tab-home'?back.show():back.hide();
      new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-tab']});
      sync();
    }
    document.getElementById('bal-god').onclick=e=>{
      e.preventDefault();
      if(app.isVersionAtLeast('6.1'))app.openTelegramLink(e.currentTarget.href);
      else app.close();
    };
  };
  document.head.append(sdk);
  try {
    if(!miniLaunch)throw Error();
    const {data,error}=await sb.functions.invoke('shelter-telegram/mini',{body:{initData:miniLaunch}});
    if(error||!data?.hash)throw Error();
    const verified=await sb.auth.verifyOtp({token_hash:data.hash,type:'email'});
    if(verified.error||!verified.data.session)throw Error();
  }catch{
    await showAuthScreen();
    setAuthError('Не удалось подтвердить вход через Telegram. Открой Убежище заново из бота или войди вручную.');
  }
}

