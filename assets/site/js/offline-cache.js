/* offline-cache.js — офлайн-кеш API и отключение затемнения при переходах.
   Только для приложения: подключается в assets/site/homework.html ДО app.js. */
(function () {
  'use strict';
  var API_CACHE = 'api_cache:';
  var SKIP = /[?&]a=(poll|pow_challenge)\b/;

  function isApi(url) { return typeof url === 'string' && url.indexOf('/api/') >= 0; }
  function shouldCache(url, method) {
    return method === 'GET' && isApi(url) && !SKIP.test(url);
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, v); }
    catch (e) {
      try {
        var keys = [];
        for (var i = 0; i < localStorage.length; i++) {
          var key = localStorage.key(i);
          if (key && key.indexOf(API_CACHE) === 0) keys.push(key);
        }
        keys.forEach(function (k2) { localStorage.removeItem(k2); });
        localStorage.setItem(k, v);
      } catch (e2) {}
    }
  }

  var origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      var cacheKey = API_CACHE + url;
      var cacheable = shouldCache(url, method);

      return origFetch.call(this, input, init).then(function (r) {
        if (cacheable && r && r.ok) {
          try {
            r.clone().text().then(function (t) { safeSet(cacheKey, t); }).catch(function () {});
          } catch (e) {}
        }
        return r;
      }).catch(function (err) {
        if (cacheable && err && err.name === 'TypeError') {
          var cached = null;
          try { cached = localStorage.getItem(cacheKey); } catch (e) {}
          if (cached != null) {
            return new Response(cached, {
              status: 200,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }
        throw err;
      });
    };
  }

  var st = document.createElement('style');
  st.textContent = '#app.swapping{opacity:1!important}';
  (document.head || document.documentElement).appendChild(st);
})();