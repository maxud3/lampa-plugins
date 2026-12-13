//v-6
(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var THRESHOLD = 90;   // с какого процента серия считается просмотренной
    var DEBUG = true;     // показывать сводку на экране (потом поставить false)

    var batch = [];       // серии, пришедшие с текущим открытием списка
    var timer = null;

    function isWatched(el) {
        if (!el) return false;
        var tl = el.timeline;
        if (tl) {
            var p = Number(tl.percent);
            if (!isNaN(p) && p >= THRESHOLD) return true;
            if (tl.time > 0 && tl.duration > 0 && tl.time / tl.duration * 100 >= THRESHOLD) return true;
        }
        return false;
    }

    function findNode(e) {
        var node = e.item || e.html || e.render || e.node;
        return node ? $(node) : null;
    }

    function safeKeys(o) {
        try { return Object.keys(o).slice(0, 15).join(','); } catch (err) { return '?'; }
    }

    // Сводка по всему списку: одним сообщением процент по каждой серии
    function showSummary() {
        var items = batch.slice();
        batch = [];
        if (!items.length) return;

        var line = items.map(function (el) {
            var tl = el.timeline || {};
            return 'S' + el.season + 'E' + el.episode + '=' + (tl.percent || 0) + '%';
        }).join(' ');
        Lampa.Noty.show('Серий: ' + items.length + '. ' + line);

        // что такое поле viewed
        var withViewed = items.filter(function (el) { return el.viewed; })[0];
        setTimeout(function () {
            if (!withViewed) { Lampa.Noty.show('viewed: ни у одной серии'); return; }
            var v = withViewed.viewed;
            var cname = '';
            try { cname = v.constructor && v.constructor.name; } catch (err) {}
            Lampa.Noty.show('viewed: тип ' + typeof v + ', класс ' + cname + ', поля: ' + safeKeys(v));
        }, 4000);

        // сколько записей о просмотре вообще есть у Lampa и сколько из них совпало с этим списком
        setTimeout(function () {
            try {
                var fv = Lampa.Storage.get('file_view', '{}');
                if (typeof fv === 'string') fv = JSON.parse(fv);
                var total = Object.keys(fv).length;
                var match = items.filter(function (el) {
                    return el.timeline && fv[el.timeline.hash];
                }).length;
                Lampa.Noty.show('file_view: записей ' + total + ', совпало с этим списком: ' + match);
            } catch (err) {
                Lampa.Noty.show('file_view: недоступно');
            }
        }, 8000);
    }

    function start() {
        Lampa.Listener.follow('torrent_file', function (e) {
            if (e.type !== 'render') return;

            var el = e.element;
            var node = findNode(e);

            if (DEBUG && el) {
                batch.push(el);
                clearTimeout(timer);
                timer = setTimeout(showSummary, 1500); // ждём, пока отрисуется весь список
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




