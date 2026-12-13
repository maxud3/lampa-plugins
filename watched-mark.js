//v-7
(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var THRESHOLD = 90;               // порог для штатного прогресса Lampa, %
    var KEY = 'watched_mark_launched'; // своя память: какие серии вы запускали
    var EVENT_DEBUG = true;           // показывать названия событий на экране (потом false)

    var last_noty = 0;

    // ---------- своя память ----------
    function load() {
        try {
            var v = Lampa.Storage.get(KEY, '{}');
            if (typeof v === 'string') v = JSON.parse(v);
            return v && typeof v === 'object' ? v : {};
        } catch (err) { return {}; }
    }

    function save(data) {
        try { Lampa.Storage.set(KEY, data); } catch (err) {}
    }

    // Ключ не зависит от раздачи: сериал + сезон + серия
    function keyOf(el) {
        if (!el) return null;
        var card = el.card && (el.card.id || el.card);
        if (!card || el.season == null || el.episode == null) return null;
        return card + ':S' + el.season + 'E' + el.episode;
    }

    function markLaunched(el) {
        var k = keyOf(el);
        if (!k) return false;
        var data = load();
        data[k] = Date.now();
        save(data);
        return true;
    }

    // ---------- проверка «просмотрено» ----------
    function isWatched(el) {
        if (!el) return false;

        // 1) штатный прогресс Lampa (если плеер его сообщает)
        var tl = el.timeline;
        if (tl) {
            var p = Number(tl.percent);
            if (!isNaN(p) && p >= THRESHOLD) return true;
            if (tl.time > 0 && tl.duration > 0 && tl.time / tl.duration * 100 >= THRESHOLD) return true;
        }

        // 2) своя память: серию запускали
        var k = keyOf(el);
        return !!(k && load()[k]);
    }

    function findNode(e) {
        var node = e.item || e.html || e.render || e.node;
        return node ? $(node) : null;
    }

    function noty(text) {
        var now = Date.now();
        if (now - last_noty < 800) return;
        last_noty = now;
        Lampa.Noty.show(text);
    }

    // ---------- подписки ----------
    function start() {
        Lampa.Listener.follow('torrent_file', function (e) {

            if (e.type === 'render') {
                var node = findNode(e);
                if (!node || !node.length) return;
                if (!isWatched(e.element)) return;
                if (node.find('.watched-mark').length) return;

                node.prepend('<span class="watched-mark" style="color:#4caf50;font-weight:bold;margin-right:.5em">&#10003;</span>');
                return;
            }

            if (e.type === 'list-close') return;

            // Любое другое событие: показываем название, чтобы найти момент запуска серии
            if (EVENT_DEBUG) noty('событие: ' + e.type + (e.element ? ' (есть element)' : ''));

            // Предположение: запуск серии приходит как onenter
            if (e.type === 'onenter' && e.element) markLaunched(e.element);
        });

        // Запасной вариант: события плеера Lampa (может не сработать с внешним плеером)
        try {
            Lampa.Player.listener.follow('start', function () {
                if (EVENT_DEBUG) noty('плеер: start');
            });
        } catch (err) {}
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();





