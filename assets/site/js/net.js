(function () {
    'use strict';
    var online = navigator.onLine !== false;

    function apply() {
        var bar = document.getElementById('netbar');
        if (bar) bar.hidden = online;
        document.documentElement.classList.toggle('is-offline', !online);
    }
    function set(v) {
        v = !!v;
        var changed = v !== online;
        online = v;
        apply();
        if (changed) { try { window.dispatchEvent(new Event(v ? 'online' : 'offline')); } catch (e) {} }
    }

    window.Net = { set: Set, apply: apply, isOnline: function () { return online; } };

    var prev = window.fetch;
    if (typeof prev === 'function' && !prev.__net) {
        var wrapped = function () {
            return prev.apply(this, arguments).then(
                function (r) { set(true); return r; },
                function (e) { set(false); throw e; }
            );
        };
        wrapped.__net = true;
        window.fetch = wrapped;
    }

    window.addEventListener('online', function () { set(true); });
    window.addEventListener('offline', function () { set(false); });
    apply();
})();