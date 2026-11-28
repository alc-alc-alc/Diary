/* offline-prefetch.js — фоновое скачивание страниц групп, чтобы они открывались оффлайн.
   Перехватывает ответ со списком групп и по очереди запрашивает view для каждой. */
(function () {
  'use strict';
  var origFetch = window.fetch;
  if (!origFetch) return;

  // Фоновый запрос: offline-api.js перехватит его и сохранит в localStorage.
  function prefetchGroup(id) {
    if (!id) return;
    var url = '/api/groups?a=view&id=' + encodeURIComponent(id);
    origFetch.call(window, url).catch(function () {});
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var method = ((init && init.method) || 'GET').toUpperCase();

    return origFetch.call(this, input, init).then(function (r) {
      // Если загрузили список групп (на главной или в "Мои группы"),
      // запускаем фоновое сохранение каждой группы.
      if (method === 'GET' && url.indexOf('/api/groups?a=') >= 0 && url.indexOf('&id=') === -1 && r.ok) {
        r.clone().json().then(function (j) {
          if (j && j.ok && j.groups) {
            j.groups.forEach(function (g) { prefetchGroup(g.id); });
          }
        }).catch(function () {});
      }
      return r;
    });
  };
})();