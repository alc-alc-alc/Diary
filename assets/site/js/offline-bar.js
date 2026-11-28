/* offline-bar.js — плашка «Нет связи» строкой под шапкой.
   Умещается в одну строку, не перекрывает контент. */
(function () {
  'use strict';
  var bar = null;
  var visible = false;

  function ensureMounted() {
    if (!visible) return;
    var topbar = document.querySelector('.topbar');
    if (!topbar) return; // страница ещё не отрисована

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'offlinebar';
      // Уменьшен шрифт, добавлены nowrap и ellipsis для строго одной строки
      bar.style.cssText = 'background:#c0392b;color:#fff;'
        + 'padding:6px 12px;font:500 11.5px system-ui,-apple-system,sans-serif;'
        + 'display:flex;align-items:center;justify-content:center;'
        + 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'
        + 'cursor:pointer;-webkit-tap-highlight-color:transparent;'
        + 'letter-spacing:0.2px;';
      bar.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'
        + '⚠ Нет связи с сервером · данные могут быть неактуальны'
        + '</span>';
      bar.onclick = function () {
        try { location.reload(); } catch (e) {}
      };
    }

    // Если плашка уже стоит сразу после текущего .topbar — ничего не делаем.
    if (bar.previousElementSibling === topbar) return;

    // Вставляем строго после шапки в поток документа.
    topbar.after(bar);
  }

  // render() пересоздаёт #app (вместе с .topbar). Следим и возвращаем плашку на место.
  var mo = new MutationObserver(function () {
    if (!visible) return;
    ensureMounted();
  });

  function init() {
    mo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.OfflineBar = {
    onOffline: function () {
      visible = true;
      ensureMounted();
    },
    onOnline: function () {
      visible = false;
      if (bar && bar.parentNode) bar.remove();
    }
  };
})();