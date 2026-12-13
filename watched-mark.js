//v-5
(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var THRESHOLD = 90;   // с какого процента серия считается просмотренной
    var DEBUG = true;     // показывать на экране данные о прогрессе (потом поставить false)

    var last_first = 0;   // когда последний раз показывали первую серию
    var last_seen = 0;    // когда последний раз показывали серию с прогрессом

    function dump(o) {
        try { return JSON.stringify(o).slice(0, 200); } catch (err) { return 'не сериализуется'; }
    }

    // Есть ли вообще какой-то прогресс у серии
    function hasProgress(el) {
        var tl = el && el.timeline;
        if (el && el.viewed) return true;
        if (!tl) return false;
        return !!(tl.percent > 0 || tl.time > 0 || tl.duration > 0);
    }

    // Просмотрена ли серия
    function isWatched(el) {
        if (!el) return false;
        var tl = el.timeline;
        if (tl) {
            var p = Number(tl.percent);
            if (!isNaN(p) && p >= THRESHOLD) return true;
            if (tl.time > 0 && tl.duration > 0 && tl.time / tl.duration * 100 >= THRESHOLD) return true;
        }
        if (el.viewed === true) return true;
        if (el.viewed && Number(el.viewed.percent) >= THRESHOLD) return true;
        return false;
    }

    function findNode(e) {
        var node = e.item || e.html || e.render || e.node;
        return node ? $(node) : null;
    }

    // Показать на экране ТВ данные серии двумя сообщениями
    function show(label, el, node, delay) {
        setTimeout(function () {
            Lampa.Noty.show(label + ' timeline: ' + dump(el.timeline));
        }, delay);
        setTimeout(function () {
            Lampa.Noty.show(label + ' viewed: ' + dump(el.viewed) + ' | строка найдена: ' + !!(node && node.length));
        }, delay + 3500);
    }

    function start() {
        Lampa.Listener.follow('torrent_file', function (e) {
            if (e.type !== 'render') return;

            var el = e.element;
            var node = findNode(e);
            var now = Date.now();

            if (DEBUG && el) {
                if (now - last_first > 15000) {
                    last_first = now;
                    show('[1-я серия]', el, node, 0);
                } else if (hasProgress(el) && now - last_seen > 15000) {
                    last_seen = now;
                    show('[с прогрессом]', el, node, 7000);
                }
            }

            if (!node || !node.length) return;
            if (!isWatched(el)) return;
            if (node.find('.watched-mark').length) return;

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




