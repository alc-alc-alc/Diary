/* offline-ui.js — заменяет технические ошибки на понятные пользователю. */
(function () {
  'use strict';
  var origRoute = window.route;
  if (!origRoute) return;

  window.route = async function () {
    var res = await origRoute();
    if (res && res.html) {
      var isOffline = false;
      var bar = document.getElementById('offlinebar');
      if (bar && bar.style.display !== 'none') isOffline = true;

      if (isOffline) {
        // 1. Ошибка загрузки главной / фида
        if (res.html.indexOf('Ошибка загрузки') >= 0) {
          res.html = res.html.replace(
            'Ошибка загрузки',
            'Нет сохранённых данных<br><span style="font-size:12px;opacity:.7">Подключитесь к интернету</span>'
          );
        }
        // 2. Общая ошибка на страницах (например, #/groups)
        else if (res.html.indexOf('<div class="empty">Ошибка</div>') >= 0) {
          res.html = res.html.replace(
            '<div class="empty">Ошибка</div>',
            '<div class="empty">Нет сохранённых данных<br><span style="font-size:12px;opacity:.7">Подключитесь к интернету</span></div>'
          );
        }
        // 3. Ошибка при заходе в конкретную группу
        else if (res.html.indexOf('Группа не найдена') >= 0) {
          res.html = res.html.replace(
            'Группа не найдена',
            'Нет сохранённых данных<br><span style="font-size:12px;opacity:.7">Подключитесь к интернету</span>'
          );
        }
      }
    }
    return res;
  };
})();