/* offline-api.js — кеш GET /api/ + stale-while-revalidate.
   Плашка «Нет связи» создаётся в JS и позиционируется СРАЗУ ПОСЛЕ .topbar
   (то есть после поиска и шапки). render() пересоздаёт #app вместе с .topbar,
   поэтому MutationObserver на body возвращает плашку на место. */
(function () {
  'use strict';

  var TIMEOUT_MS = 5000;
  var PREFIX = 'api_cache:';
  var NO_CACHE = ['poll', 'pow_challenge'];
  var BAR_ID = 'amore-netbar';
  var wantBar = false;
  var positioning = false;

  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function isApi(url) { return typeof url === 'string' && url.indexOf('/api/') !== -1; }
  function isExcluded(url) {
    for (var i = 0; i < NO_CACHE.length; i++) if (url.indexOf(NO_CACHE[i]) !== -1) return true;
    return false;
  }
  function offlineError(cause) {
    var t = new TypeError('Нет интернета');
    t.offline = true;
    if (cause) t.cause = cause;
    return t;
  }
  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(offlineError()); }, ms);
      promise.then(
        function (v) { clearTimeout(t); resolve(v); },
        function (e) { clearTimeout(t); reject(e); }
      );
    });
  }

  /* ── плашка ── */
  function ensureBar() {
    var b = document.getElementById(BAR_ID);
    if (b) return b;
    b = document.createElement('div');
    b.id = BAR_ID;
    b.setAttribute('role', 'status');
    b.setAttribute('aria-live', 'polite');
    b.style.cssText =
      'display:none;background:#d62828;color:#fff;' +
      'font:600 11.5px/1.2 system-ui,-apple-system,sans-serif;' +
      'padding:6px 10px;text-align:center;letter-spacing:.2px;' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' +
      'border-bottom:1px solid rgba(0,0,0,.15);';
    b.textContent = '⚠ Нет связи с сервером · данные могут быть неактуальны';
    b.addEventListener('click', function () { try { location.reload(); } catch (e) {} });
    // Временное место (пока .topbar нет) — в body прямо перед #app.
    var app = document.getElementById('app');
    if (app && app.parentNode) app.parentNode.insertBefore(b, app);
    else document.body.appendChild(b);
    return b;
  }

  function positionBar() {
    if (!wantBar || positioning) return;
    var b = document.getElementById(BAR_ID);
    if (!b) return;
    var tb = document.querySelector('.topbar');
    if (!tb || !tb.parentNode) return;    // .topbar ещё нет — оставляем как есть
    if (b.previousSibling === tb) return; // уже сразу после .topbar — ок
    positioning = true;
    try { tb.parentNode.insertBefore(b, tb.nextSibling); }
    finally { positioning = false; }
  }

  function showBar() {
    wantBar = true;
    var b = ensureBar();
    positionBar();
    b.style.display = 'block';
  }
  function hideBar() {
    wantBar = false;
    var b = document.getElementById(BAR_ID);
    if (b) b.style.display = 'none';
  }
  function notifyOnline(online) {
    if (online) hideBar(); else showBar();
    try { window.dispatchEvent(new Event(online ? 'online' : 'offline')); } catch (e) {}
    if (typeof window.setOffline === 'function') {
      try { window.setOffline(!online); } catch (e) {}
    }
    console.log('[net] online=' + online);
  }

  /* render() пересоздаёт .topbar внутри #app. Наблюдаем за body (а не за #app —
     тот пересоздаётся целиком, observer отвалился бы) и возвращаем плашку
     сразу после .topbar. */
  function watchDom() {
    if (typeof MutationObserver !== 'function' || !document.body) return;
    new MutationObserver(function () {
      if (wantBar) positionBar();
    }).observe(document.body, { childList: true, subtree: true });
  }

  function maybeRefresh() {
    if (typeof window.render !== 'function') return;
    if (document.hidden) return;
    if (document.querySelector('#modal-root .mcard')) return;
    var a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return;
    try { window.render(null, true); } catch (e) {}
  }

  /* ── fetch ── */
  var orig = window.fetch;
  if (typeof orig !== 'function' || orig.__swr) return;

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var method = ((init && init.method) || 'GET').toUpperCase();
    var cacheable = isApi(url) && method === 'GET' && !isExcluded(url);
    var key = PREFIX + url;

    if (!cacheable) {
      var p = (navigator.onLine === false) ? Promise.reject(offlineError()) : orig.call(this, input, init);
      return withTimeout(p, TIMEOUT_MS).then(
        function (r) { if (r && r.ok) notifyOnline(true); return r; },
        function (e) {
          if (e && (e.name === 'TypeError' || e.offline)) { notifyOnline(false); throw offlineError(e); }
          throw e;
        }
      );
    }

    var snapshot = safeGet(key);
    var realPromise = withTimeout(orig.call(this, input, init), TIMEOUT_MS).then(
      function (r) {
        if (!r) return r;
        if (r.ok) {
          notifyOnline(true);
          try {
            r.clone().text().then(function (txt) {
              if (!txt) return;
              var changed = (txt !== snapshot);
              safeSet(key, txt);
              if (snapshot && changed) maybeRefresh();
            }).catch(function () {});
          } catch (e) {}
        } else if (r.status === 401 || r.status === 403 || r.status === 500) {
          notifyOnline(true);
        }
        return r;
      },
      function (e) {
          if (e && (e.name === 'TypeError' || e.offline || e.name === 'AbortError')) {
              notifyOnline(false);
              throw offlineError(e);
          }
          throw e;
      }
    );

    if (snapshot) {
      realPromise.catch(function () {});
      return Promise.resolve(new Response(snapshot, {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }));
    }
    return realPromise;
  };
  window.fetch.__swr = true;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', watchDom);
  } else {
    watchDom();
  }
})();