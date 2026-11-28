/* app.js — кэш-первый рендер, прогрев всех экранов, слайд между вкладками */
const S = {
  ses:null, me:null, tab:'login', pow:false, formOpened:Date.now(),
  groups:[], lessons:[], users:[], feed:[], stats:{}, groupMap:new Map(),
  sched:[], weekRows:[], cancels:new Set(), pubs:[], audit:[], schedData:null,
  gtab:'hw', weekOff:0, notifs:[], linkReqs:[], reports:[],
  viewUser:null, wizard:null, userSort:null,
  navGroups:null, navOpen:true, navLoaded:false,
  homeLimit:3, auditLimit:15
};

const API_BASE = '/api/';
const AUTH_URL = '/auth/auth.html';
const APP_PATH = '/';
const VIEW_PREFIX = 'hw_view:';
const IS_MOBILE = matchMedia('(max-width: 760px)').matches;
function sig(d){
  if(!d) return '';
  if(!Array.isArray(d.lessons)) return Object.keys(d).length + ':' + (d.rev || '');
  return d.lessons.map(l => l.id + l.ts + (l.doneBy || []).length).join(',')
       + '|' + JSON.stringify(d.stats || {});
}

function withTimeout(promise, ms){
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Нет связи с сервером')), ms);
    promise.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}
const API = {
  async get(url){
    return await withTimeout(fetch(API_BASE + url).then(async r => {
      const j = await r.json();
      if(!j.ok) throw new Error(j.error);
      return j;
    }), 4000);
  },
  async post(url, data){
    return await withTimeout(fetch(API_BASE + url, {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
    }).then(async r => {
      const j = await r.json();
      if(!j.ok) throw new Error(j.error);
      return j;
    }), 4000);
  }
};

function go(h){ location.hash = h; }
function qp(name){
  const i = location.hash.indexOf('?');
  if(i < 0) return null;
  return new URLSearchParams(location.hash.slice(i + 1)).get(name);
}
function getCookie(n){
  const m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}
function delCookie(n){ document.cookie = n + '=;path=/;max-age=0;SameSite=Lax'; }

/* ─────────── кэш экранов ─────────── */
function viewHash(){ return location.hash || '#/'; }
function viewKey(h){ return VIEW_PREFIX + h; }
function readView(h){
  try { const raw = localStorage.getItem(viewKey(h)); return raw ? JSON.parse(raw) : null; }
  catch(e){ return null; }
}
function purgeViews(){
  const kill = [];
  for(let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if(k && k.indexOf(VIEW_PREFIX) === 0) kill.push(k);
  }
  kill.forEach(k => localStorage.removeItem(k));
}
function writeView(h, d){
  try { localStorage.setItem(viewKey(h), JSON.stringify(d)); }
  catch(e){
    purgeViews();
    try { localStorage.setItem(viewKey(h), JSON.stringify(d)); } catch(e2){}
  }
}
/* Профиль питается тем же feed, что и главная. Группы — из списка главной. */
function readViewSmart(h){
  const own = readView(h);
  if(own) return own;
  const base = h.split('?')[0];
  if(base === '#/profile') return readView('#/');
  if(base === '#/groups'){
    const home = readView('#/');
    if(home && Array.isArray(home.groups)){
      return {
        groups: home.groups.map(g => ({
          id:g.id, name:g.name, school:g.school || '', desc:g.desc || '',
          memberCount:(g.memberCount != null ? g.memberCount : '—'),
          lessonCount:(g.lessonCount != null ? g.lessonCount : '—')
        })),
        notifs: home.notifs
      };
    }
  }
  return null;
}

/* ─────────── короткие ссылки ─────────── */
function pathSlug(){
  const p = decodeURIComponent(location.pathname);
  let m = p.match(/\/g\/([a-z0-9_-]{1,40})\/?$/i);
  if(!m) m = p.match(/\/@([a-z0-9_-]{3,24})\/?$/i);
  return m ? m[1].toLowerCase() : null;
}
async function consumeSlug(){
  const slug = pathSlug();
  if(!slug) return;
  let target = null;
  try{
    const r = await API.get('auth?a=resolve&slug=' + encodeURIComponent(slug));
    target = (r.kind === 'user' ? '#/user?id=' : '#/group?id=') + encodeURIComponent(r.id);
  }catch(e){}
  try { history.replaceState(null, '', APP_PATH + (target || '')); }
  catch(e){ if(target) location.hash = target; }
}

/* ─────────── лендинг ─────────── */
function landingScreen(){
  return `
  <header class="topbar" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:10px 18px;position:relative;">
    <a class="brand" href="#/" style="position:static;">📗 Дневник</a>
    <a class="btn sun" style="text-decoration:none;white-space:nowrap;" href="${AUTH_URL}?next=h">Войти&nbsp;→</a>
  </header>
  <div class="netbar" id="netbar" hidden>⚠ Нет интернета · показаны сохранённые данные</div>
  <div class="auth">
    <div class="board">
      <span class="over">электронный дневник</span>
      <h1>Журнал <span class="hl">уроков</span> и домашних заданий</h1>
      <div class="hand">частные группы · без чата · расписание и аудит ✋</div>
      <ul class="chalklist">
        <li><span class="ic">🔒</span><span><b>Частные группы.</b> ДЗ видны только участникам.</span></li>
        <li><span class="ic">🗓</span><span><b>Расписание Пн–Сб.</b> Отмена урока переносит ДЗ на следующий.</span></li>
        <li><span class="ic">👥</span><span><b>Автономия групп.</b> Куратор назначает, кто выкладывает ДЗ.</span></li>
      </ul>
      <div class="tray"><i></i><i></i><i></i></div>
    </div>
    <div class="card-auth paper holes" style="padding:34px 32px;">
      <h2 style="font-size:22px;margin:0 0 10px;">О проекте</h2>
      <p class="dim" style="font-size:14px;line-height:1.65;margin:0 0 18px;">
        «Дневник» — электронный журнал уроков и домашних заданий: частные группы,
        расписание с отменами уроков, аудит действий и шифрование данных.
      </p>
      <div class="prow"><span>Компания</span><b>Amore Studio</b></div>
      <div class="prow"><span>CEO</span><b>ALC</b></div>
      <div class="prow"><span>Вход</span><b><a href="${AUTH_URL}?next=h" style="color:inherit">auth.alc1.ru</a></b></div>
    </div>
  </div>`;
}

/* ─────────── сеть ─────────── */
async function fetchNotifs(){
  try { const n = await API.get('auth?a=notifications'); return n.items || []; }
  catch(e){ return null; }
}
async function fetchData(h){
  const np = fetchNotifs();
  let d = null;
  try{
    const base = h.split('?')[0];
    if(base === '#/' || base === '#' || base === '#/profile'){
      const r = await API.get('lessons?a=feed');
      d = { lessons:r.lessons, stats:r.stats, groups:r.groups };
    } else if(base === '#/groups'){
      const r = await API.get('groups?a=');
      d = { groups:r.groups };
    } else if(base === '#/group'){
      const id = qp('id'); if(!id) return null;
      const r = await API.get('groups?a=view&id=' + encodeURIComponent(id));
      d = { group:r.group, lessons:r.lessons, schedule:r.schedule || [],
            cancels:r.cancels || [], weekRows:r.weekRows || [], audit:r.audit || [] };
    } else if(base === '#/user'){
      const id = qp('id'); if(!id) return null;
      const r = await API.get('auth?a=user&id=' + encodeURIComponent(id));
      d = { user:r.user };
    } else if(base === '#/admin'){
      const r = await API.get('admin?a=');
      const [lr, rp] = await Promise.all([
        API.get('customlink?a=pending').catch(() => ({ requests:[] })),
        API.get('reports?a=list').catch(() => ({ rows:[] }))
      ]);
      d = { users:r.users, stats:r.stats, linkReqs:lr.requests || [], reports:rp.rows || [] };
    } else return null;
  }catch(e){ return null; }
  const n = await np;
  if(n) d.notifs = n;
  return d;
}

/* ─────────── прогрев: качаем ВСЕ экраны в фон ─────────── */
let WARMING = false, WARM_AT = 0;
async function warmCache(force){
  if(!S.ses || WARMING) return;
  if(!force && Date.now() - WARM_AT < 60000) return;
  if(window.Net && !Net.isOnline()) return;
  WARMING = true; WARM_AT = Date.now();
  try{
    const notifs = await fetchNotifs();
    const feed = await API.get('lessons?a=feed').catch(() => null);
    if(feed){
      const d = { lessons:feed.lessons, stats:feed.stats, groups:feed.groups };
      if(notifs) d.notifs = notifs;
      writeView('#/', d);
      writeView('#/profile', d);
    }
    const gl = await API.get('groups?a=').catch(() => null);
    if(gl){
      const d = { groups:gl.groups || [] };
      if(notifs) d.notifs = notifs;
      writeView('#/groups', d);
      for(const g of (gl.groups || [])){
        const v = await API.get('groups?a=view&id=' + encodeURIComponent(g.id)).catch(() => null);
        if(!v) continue;
        const gd = { group:v.group, lessons:v.lessons, schedule:v.schedule || [],
                     cancels:v.cancels || [], weekRows:v.weekRows || [], audit:v.audit || [] };
        if(notifs) gd.notifs = notifs;
        writeView('#/group?id=' + g.id, gd);
      }
    }
    if(S.me && S.me.role === 'owner'){
      const a = await API.get('admin?a=').catch(() => null);
      if(a){
        const [lr, rp] = await Promise.all([
          API.get('customlink?a=pending').catch(() => ({ requests:[] })),
          API.get('reports?a=list').catch(() => ({ rows:[] }))
        ]);
        const d = { users:a.users, stats:a.stats, linkReqs:lr.requests || [], reports:rp.rows || [] };
        if(notifs) d.notifs = notifs;
        writeView('#/admin', d);
      }
    }
  }catch(e){}
  WARMING = false;
}
window.addEventListener('online', () => setTimeout(() => warmCache(true), 400));

/* ─────────── данные → S ─────────── */
function keepBodies(oldList, newList){
  if(!Array.isArray(oldList) || !Array.isArray(newList)) return newList || [];
  const m = new Map(oldList.filter(x => x && x._body != null).map(x => [x.id, x._body]));
  newList.forEach(x => { if(m.has(x.id)) x._body = m.get(x.id); });
  return newList;
}
function applyData(h, d){
  if(!d) return;
  const base = h.split('?')[0];
  if(Array.isArray(d.notifs)) S.notifs = d.notifs;

  if(base === '#/' || base === '#' || base === '#/profile'){
    S.feed = keepBodies(S.feed, d.lessons);
    S.stats = d.stats || {};
    S.groups = d.groups || [];
    S.groupMap = new Map(S.groups.map(g => [g.id, g]));
    S.navGroups = S.groups.map(g => ({ id:g.id, name:g.name }));
    S.navLoaded = true;
  }
  if(base === '#/groups'){
    S.groups = d.groups || [];
    S.navGroups = S.groups.map(g => ({ id:g.id, name:g.name }));
    S.navLoaded = true; S.navOpen = true;
  }
  if(base === '#/group' && d.group){
    S.lessons = keepBodies(S.lessons, d.lessons);
    S.groups = [d.group];
    const ng = S.navGroups || [];
    const ex = ng.find(x => x.id === d.group.id);
    if(ex) ex.name = d.group.name; else ng.unshift({ id:d.group.id, name:d.group.name });
    S.navGroups = ng; S.navLoaded = true;
    S.sched = d.schedule || [];
    S.weekRows = d.weekRows || [];
    S.cancels = new Set((d.cancels || []).map(c => c.date + '|' + c.slot_id));
    S.pubs = d.group.publishers || [];
    if(Array.isArray(d.audit) && d.audit.length) S.audit = d.audit;
  }
  if(base === '#/user' && d.user) S.viewUser = d.user;
  if(base === '#/admin'){
    S.users = d.users || []; S.stats = d.stats || {};
    S.linkReqs = d.linkReqs || []; S.reports = d.reports || [];
  }
}

/* ─────────── S → HTML ─────────── */
function buildPage(h){
  const base = h.split('?')[0];
  if(!S.ses) return { title:'Дневник', html:landingScreen() };
  if(base === '#/' || base === '#') return { title:'Главная', html:shell(pageHome()) };
  if(base === '#/groups') return { title:'Группы', html:shell(pageGroups()) };
  if(base === '#/group'){
    const id = qp('id');
    const g = (S.groups || []).find(x => x.id === id);
    if(!g) return { title:'Группа', html:shell('<div class="empty">Нет сохранённых данных</div>') };
    return { title:g.name, html:shell(pageGroup(id)) };
  }
  if(base === '#/user') return { title:(S.viewUser && S.viewUser.nick) || 'Профиль', html:shell(pageUser()) };
  if(base === '#/admin') return { title:'Админ', html:shell(pageAdmin()) };
  if(base === '#/profile') return { title:'Профиль', html:shell(pageProfile()) };
  return { title:'404', html:shell('<div class="empty">Страница не найдена</div>') };
}

/* ─────────── слайд между вкладками ─────────── */
const TAB_RANK = { '#/':0, '#/groups':1, '#/admin':2, '#/profile':3 };
let LAST_RANK = null;
function rankOf(h){
  const b = h.split('?')[0] || '#/';
  if(b === '#') return 0;
  if(b === '#/group') return 1.5;
  if(b === '#/user') return 3.5;
  return TAB_RANK[b] != null ? TAB_RANK[b] : 0;
}
function dirOf(h){
  const r = rankOf(h), prev = LAST_RANK;
  LAST_RANK = r;
  if(prev == null || prev === r) return 0;
  return r > prev ? 1 : -1;
}
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function makeGhost(){
  const sh = document.querySelector('#app .shell');
  const sc = sh && sh.querySelector('.screen');
  if(!sh || !sc) return null;
  const a = sh.getBoundingClientRect(), b = sc.getBoundingClientRect();
  if(!b.width) return null;
  const g = sc.cloneNode(true);
  g.classList.add('screen-ghost');
  g.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  g.style.top = (b.top - a.top) + 'px';
  g.style.left = (b.left - a.left) + 'px';
  g.style.width = b.width + 'px';
  g.style.height = Math.min(b.height, window.innerHeight) + 'px';
  return g;
}

function afterPaint(){
  document.body.classList.add('ready');
  const sp = document.getElementById('splash');
  if(sp){
    sp.style.setProperty('opacity', '0', 'important');
    sp.style.setProperty('visibility', 'hidden', 'important');
    setTimeout(() => { try { sp.remove(); } catch(e){} }, 400);
  }
  const app = $('#app');
  document.documentElement.classList.toggle('has-tabs', !!(app && app.querySelector('.sidebar')));
  if(window.Net) Net.apply();
  if(typeof hydrate === 'function') hydrate();
  if(typeof startLivePoll === 'function') startLivePoll();
  setTimeout(warmCache, IS_MOBILE ? 2500 : 500);
}
function paintFrom(h, d, dir){
  const app = $('#app'); if(!app) return;
  if(typeof _resetOccCache === 'function') _resetOccCache();
  applyData(h, d);
  const p = buildPage(h);
  const ghost = (dir && !reduceMotion() && !IS_MOBILE) ? makeGhost() : null;
  document.title = p.title + ' — Дневник';
  app.innerHTML = p.html;
  if(ghost){
    const sh = app.querySelector('.shell');
    const sc = sh && sh.querySelector('.screen');
    if(sh && sc){
      sh.classList.add('swiping');
      sc.classList.add(dir > 0 ? 'sw-in-r' : 'sw-in-l');
      ghost.classList.add(dir > 0 ? 'sw-out-l' : 'sw-out-r');
      sh.appendChild(ghost);
      setTimeout(() => {
        ghost.remove();
        sh.classList.remove('swiping');
        sc.classList.remove('sw-in-r', 'sw-in-l');
      }, 260);
    }
  }
  afterPaint();
}

/* ─────────── рендер ─────────── */
let RENDER_SEQ = 0, LAST_HASH = null;
async function render(html, silent){
  const app = $('#app');
  if(!app){ setTimeout(() => render(html, silent), 100); return; }
  if(html){ app.innerHTML = html; afterPaint(); return; }

  const h = viewHash();
  const seq = ++RENDER_SEQ;
  const isNav = h !== LAST_HASH;
  const dir = isNav ? dirOf(h) : 0;
  LAST_HASH = h;

  const cached = readViewSmart(h);
  if(cached && !silent){
    paintFrom(h, cached, dir);
    if(isNav) window.scrollTo(0, 0);
  }

  const fresh = await fetchData(h);
  if(seq !== RENDER_SEQ) return;

  if(fresh){
    writeView(h, fresh);
    if(h.split('?')[0] === '#/profile') writeView('#/', fresh);
    if(!cached || sig(fresh) !== sig(cached)){
      const y = window.scrollY;
      paintFrom(h, fresh, cached ? 0 : dir);
      window.scrollTo(0, cached ? y : 0);
    }
  } else if(!cached){
    if(!S.ses){ paintFrom(h, null, 0); }
    else {
      app.innerHTML = shell('<div class="empty">Нет сохранённых данных<br>' +
        '<span style="font-size:12px;opacity:.7">Подключитесь к интернету один раз</span></div>');
      afterPaint();
    }
  }
}

/* ─────────── старт ─────────── */
let BOOT_STARTED = false;
function dropSession(){
  localStorage.removeItem('hw_session');
  purgeViews();
  S.ses = null; S.me = null;
  if(typeof stopLivePoll === 'function') stopLivePoll();
  render();
}
async function validateSession(){
  try{
    const r = await API.get('auth?a=me');
    if(r && r.user && S.ses && r.user.id !== S.ses.uid) dropSession();
  }catch(e){
    if(String((e && e.message) || '').indexOf('Требуется вход') >= 0) dropSession();
  }
}
async function refreshTicket(){
  const tk = getCookie('hw_ticket');
  if(!tk) return;
  try{
    const r = await API.post('auth?a=sso_exchange', { ticket:tk });
    delCookie('hw_ticket');
    localStorage.setItem('hw_session', JSON.stringify(r.session));
    S.ses = { uid:r.session.uid, prv:r.session.prv || null };
    S.me = r.session;
    purgeViews();
    render();
    warmCache(true);
  }catch(e){ delCookie('hw_ticket'); }
}
async function boot(){
  if(BOOT_STARTED) return;
  const app = $('#app');
  if(!app || typeof shell !== 'function'){ setTimeout(boot, 120); return; }
  BOOT_STARTED = true;

  fetch(API_BASE + 'admin?a=track', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ source:'app' })
  }).catch(() => {});

  await consumeSlug();

  const saved = localStorage.getItem('hw_session');
  if(saved){
    try{
      const sess = JSON.parse(saved);
      if(sess && sess.uid && sess.prv){
        S.ses = { uid:sess.uid, prv:sess.prv };
        S.me = { ...sess, slug:sess.slug || null };
        render();
        validateSession();
        refreshTicket();
        return;
      }
    }catch(e){}
    localStorage.removeItem('hw_session');
  }

  const tk = getCookie('hw_ticket');
  if(tk){
    try{
      const r = await API.post('auth?a=sso_exchange', { ticket:tk });
      delCookie('hw_ticket');
      localStorage.setItem('hw_session', JSON.stringify(r.session));
      S.ses = { uid:r.session.uid, prv:r.session.prv || null };
      S.me = r.session;
      render();
      warmCache(true);
      return;
    }catch(e){ delCookie('hw_ticket'); }
  }
  render();
}

window.addEventListener('hashchange', () => render());
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
setTimeout(() => { if(!document.body.classList.contains('ready')){ BOOT_STARTED = false; boot(); } }, 7000);