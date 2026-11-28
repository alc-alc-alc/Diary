(function () {
  'use strict';
  var T = window.__TAURI__ || window.TAURI;
  if (!T) return;
  var core = T.core || {};
  var invoke = core.invoke;
  var tauriFetch = (T.http && T.http.fetch) || null;

  document.documentElement.classList.add('is-app');

  var SAFE_T = 'var(--safe-area-inset-top, env(safe-area-inset-top, 0px))';
  var SAFE_B = 'var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px))';
  var st = document.createElement('style');
  st.textContent =
    'html.is-app .topbar{padding-top:calc(12px + ' + SAFE_T + ')}' +
    'html.is-app .nav{padding-top:calc(18px + ' + SAFE_T + ')}' +
    'html.is-app .userchip{background:transparent;padding:0;gap:0;border-radius:0}' +
    'html.is-app #modal-root .ovl{padding-top:calc(20px + ' + SAFE_T + ');padding-bottom:calc(20px + ' + SAFE_B + ')}' +
    'html.is-app .calfocus{padding-top:calc(20px + ' + SAFE_T + ');padding-bottom:calc(20px + ' + SAFE_B + ')}' +
    'html.is-app #toasts{bottom:calc(18px + ' + SAFE_B + ')}' +
    '@media (max-width:760px){' +
      'html.is-app .topbar{padding-top:calc(8px + ' + SAFE_T + ')}' +
      'html.is-app .sidebar{padding-bottom:calc(6px + ' + SAFE_B + ')}' +
    '}';
  (document.head || document.documentElement).appendChild(st);

  var bottomInset = 0;
  function setVar(n, px){ document.documentElement.style.setProperty(n, Math.max(0, Math.round(px)) + 'px'); }
  function num(r){ return (r && typeof r.inset === 'number') ? r.inset : 0; }
  function readInsets(){
    if (!invoke) return Promise.resolve(false);
    return Promise.all([
      invoke('plugin:safe-area-insets-css|get_top_inset').catch(function(){ return null; }),
      invoke('plugin:safe-area-insets-css|get_bottom_inset').catch(function(){ return null; })
    ]).then(function(r){
      var top = num(r[0]); bottomInset = num(r[1]);
      if (top > 0) setVar('--safe-area-inset-top', top);
      setVar('--safe-area-inset-bottom', bottomInset);
      return top > 0;
    });
  }
  var DELAYS = [0,120,300,600,1000,1600,2500,4000,6000], attempt = 0;
  function tick(){
    readInsets().then(function(ok){
      if (ok) return;
      attempt++;
      if (attempt < DELAYS.length) setTimeout(tick, DELAYS[attempt]);
    });
  }
  tick();
  var reT = null;
  function scheduleRead(){ clearTimeout(reT); reT = setTimeout(readInsets, 150); }
  window.addEventListener('resize', scheduleRead);
  window.addEventListener('orientationchange', scheduleRead);
  window.addEventListener('pageshow', scheduleRead);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) scheduleRead(); });
  if (invoke && core.Channel) {
    [['keyboard_shown', function(){ setVar('--safe-area-inset-bottom', 0); }],
     ['keyboard_hidden', function(){ setVar('--safe-area-inset-bottom', bottomInset); }]
    ].forEach(function(p){
      try {
        var ch = new core.Channel(p[1]);
        invoke('plugin:safe-area-insets-css|registerListener', { event:p[0], handler:ch }).catch(function(){});
      } catch(e){}
    });
  }

  window.AmoreApp = {
    saveTextFile: function (filename, text) {
      if (!invoke) return;
      invoke('save_text_file', { filename: filename, content: text })
        .catch(function(e){ console.error('save_text_file error:', e); });
    }
  };

  var API_ORIGIN = 'https://h.alc1.ru';
  function toApiUrl(url){
    if (typeof url !== 'string') return null;
    if (url.indexOf('/api/') === 0) return API_ORIGIN + url;
    if (url.indexOf(location.origin + '/api/') === 0) return API_ORIGIN + url.slice(location.origin.length);
    if (url.indexOf('h.alc1.ru/api/') !== -1) return url;
    return null;
  }
  var originalFetch = window.fetch;
  if (tauriFetch) {
    window.fetch = function (input, init) {
      var raw = typeof input === 'string' ? input : (input && input.url) || '';
      var url = toApiUrl(raw);
      if (url) {
        return tauriFetch(url, {
          method: (init && init.method) || 'GET',
          body: init && init.body,
          headers: (init && init.headers) || {},
          connectTimeout: 4000
        }).catch(function(err){ throw new Error('Rust: ' + ((err && err.message) || String(err))); });
      }
      return originalFetch(input, init);
    };
  }

  var originalOpen = window.open;
  window.open = function (url) {
    if (url && (url.indexOf('auth.alc1.ru') !== -1 || url.indexOf('h.alc1.ru') !== -1)) {
      window.location.href = url.indexOf('auth') !== -1 ? '/auth/auth.html' : '/homework.html';
      return null;
    }
    return originalOpen.apply(window, arguments);
  };

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a');
    if (!link || !link.href) return;
    var url = link.href;
    if (url.indexOf('https://auth.alc1.ru/') === 0) {
      e.preventDefault();
      window.location.href = '/auth/auth.html' + (url.indexOf('next=account') !== -1 ? '?next=account' : '?next=h');
    } else if (url.indexOf('https://h.alc1.ru/') === 0 && url.indexOf('/api/') === -1) {
      e.preventDefault();
      var p = url.replace('https://h.alc1.ru/', '/');
      if (p === '/' || p === '') p = '/homework.html';
      if (p.slice(-1) === '/') p = p.slice(0, -1);
      window.location.href = p;
    } else if (url.indexOf('https://my.alc1.ru/') === 0) {
      e.preventDefault();
    } else if (url.indexOf('https://alc1.ru/') === 0) {
      e.preventDefault();
      window.location.href = '/homework.html';
    }
  }, true);
})();