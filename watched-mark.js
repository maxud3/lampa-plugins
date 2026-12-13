//v-4
(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var THRESHOLD = 90;       // с какого процента серия считается просмотренной
    var last_warn = 0;        // чтобы предупреждение не спамило

    function keys(o) {
        try { return Object.keys(o || {}).join(', '); } catch (err) { return '?'; }
    }

    // Просмотрена ли серия: смотрим и на timeline, и на viewed
    function isWatched(el) {
        if (!el) return false;
        var tl = el.timeline;
        if (tl && typeof tl.percent === 'number' && tl.percent >= THRESHOLD) return true;
        if (el.viewed === true) return true;
        if (el.viewed && typeof el.viewed.percent === 'number' && el.viewed.percent >= THRESHOLD) return true;
        return false;
    }

    // Ищем DOM-узел строки: точное имя поля в событии мне неизвестно
    function findNode(e) {
        var node = e.item || e.html || e.render || e.node;
        if (!node) return null;
        return $(node);
    }

    function start() {
        Lampa.Listener.follow('torrent_file', function (e) {
            if (e.type !== 'render') return;

            var node = findNode(e);

            if (!node || !node.length) {
                // Не нашли строку: один раз в 12 секунд показываем, какие поля есть в событии
                var now = Date.now();
                if (now - last_warn > 12000) {
                    last_warn = now;
                    Lampa.Noty.show('watched-mark: нет строки, поля: ' + keys(e));
                }
                return;
            }

            if (!isWatched(e.element)) return;
            if (node.find('.watched-mark').length) return; // не дублировать отметку

            node.prepend('<span class="watched-mark" style="color:#4caf50;font-weight:bold;margin-right:.5em">&#10003;</span>');
        });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();



