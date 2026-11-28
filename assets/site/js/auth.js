// homework/js/auth.js
// SEC: purgeApiCache() при logout/logoutFull — устраняет утечку кэша между пользователями.

// SEC: очистка api_cache:* и прочих per-user ключей
function purgeApiCache(){
  const kill = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && (k.startsWith('api_cache:') || k.startsWith('hw_cache:') ||
              k.startsWith('hw_view:') || k.startsWith('hw_blocks:') ||
              k === 'hw_reactions_recent')) {
      kill.push(k);
    }
  }
  kill.forEach(k => localStorage.removeItem(k));
}

function idPayload(raw){
  const v = raw.trim(), p = {nick: v};
  return p;
}

async function onLogin(e){
  e.preventDefault();
  try{
    const r = await API.post('auth?a=login', {
      ...idPayload($('#lg-id').value),
      password: $('#lg-pw').value
    });
    S.ses = {uid:r.user.id, prv:JSON.parse(r.user.prv)};
    S.me = r.user;
    localStorage.setItem('hw_session', JSON.stringify({
      uid:r.user.id, nick:r.user.nick,
      role:r.user.role, ts:r.user.ts, pub:r.user.pub,
      slug:r.user.slug || null,
      prv:JSON.parse(r.user.prv)
    }));
    render();
    toast('Добро пожаловать, ' + r.user.nick + '!', 'ok');
  }catch(err){ toast(err.message, 'err'); }
  return false;
}

async function onReg(e){
  e.preventDefault();
  try{
    const r = await API.post('auth?a=register', {
      nick: $('#rg-nick').value.trim(),
      password: $('#rg-pw').value,
      cap: $('#capInput').value,
      pow: S.pow
    });
    S.ses = {uid:r.user.id, prv:JSON.parse(r.user.prv)};
    S.me = r.user;
    localStorage.setItem('hw_session', JSON.stringify({
      uid:r.user.id, nick:r.user.nick,
      role:r.user.role, ts:r.user.ts, pub:r.user.pub,
      prv:JSON.parse(r.user.prv)
    }));
    render();
    toast('Аккаунт создан. Вы — ' + (r.user.role==='owner'?'Владелец 👑':'ученик'), 'ok');
  }catch(err){ toast(err.message, 'err'); }
  return false;
}

async function unlock(e){
  e.preventDefault();
  const pw = $('#ul-pw').value;
  try{
    const r = await API.post('auth?a=login', {
      ...idPayload(S.me.nick),
      password: pw
    });
    S.ses.prv = JSON.parse(r.user.prv);
    S.me = r.user;
    const saved = JSON.parse(localStorage.getItem('hw_session') || '{}');
    saved.prv = JSON.parse(r.user.prv);
    localStorage.setItem('hw_session', JSON.stringify(saved));
    render();
    toast('Добро пожаловать, ' + r.user.nick + '!', 'ok');
  }catch(err){ toast(err.message, 'err'); }
  return false;
}

function logout(){
  // SEC: чистим кэш перед удалением сессии
  purgeApiCache();
  localStorage.removeItem('hw_session');
  S.ses = null; S.me = null;
  if(typeof stopLivePoll === 'function') stopLivePoll();
  API.post('auth?a=logout').catch(()=>{});
  render();
}

function logoutFull(){
  purgeApiCache();
  localStorage.removeItem('hw_session');
  S.ses = null; S.me = null;
  if(typeof stopLivePoll === 'function') stopLivePoll();
  API.post('auth?a=logout').catch(()=>{});
  location.reload();
}