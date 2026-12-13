//v-8
/*(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var THRESHOLD = 90;                // порог для штатного прогресса Lampa, %
    var KEY = 'watched_mark_launched'; // своя память: какие серии вы запускали
    var BACKFILL = false;               // запустил серию N: все предыдущие серии сезона тоже считаются просмотренными
    var EVENT_DEBUG = false;           // показывать названия событий на экране (для отладки)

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

    function cardOf(el) {
        return el && el.card && (el.card.id || el.card);
    }

    // Ключ не зависит от раздачи: сериал + сезон + серия
    function keyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null || el.episode == null) return null;
        return card + ':S' + el.season + 'E' + el.episode;
    }

    // Ключ «до какой серии сезона дошли»
    function maxKeyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null) return null;
        return 'max:' + card + ':S' + el.season;
    }

    function markLaunched(el) {
        var k = keyOf(el);
        if (!k) return false;

        var data = load();
        data[k] = Date.now();

        var mk = maxKeyOf(el);
        var ep = Number(el.episode);
        if (mk && !isNaN(ep) && (!data[mk] || ep > data[mk])) data[mk] = ep;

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

        var data = load();

        // 2) серию запускали
        var k = keyOf(el);
        if (k && data[k]) return true;

        // 3) запускали более позднюю серию этого сезона
        if (BACKFILL) {
            var mk = maxKeyOf(el);
            var ep = Number(el.episode);
            if (mk && data[mk] && !isNaN(ep) && ep <= data[mk]) return true;
        }

        return false;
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

            if (EVENT_DEBUG && e.type !== 'list-close') {
                noty('событие: ' + e.type + (e.element ? ' (есть element)' : ''));
            }

            // Запуск серии
            if (e.type === 'onenter' && e.element) markLaunched(e.element);
        });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();*/

//v-9
/*(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var THRESHOLD = 90;               // с какого процента серия считается просмотренной
    var LAUNCH_FALLBACK = false;      // true: если Lampa не получает прогресс от плеера, ставить ✓ за сам запуск серии
    var BACKFILL = true;              // только при LAUNCH_FALLBACK: предыдущие серии сезона тоже считаются просмотренными
    var KEY = 'watched_mark_launched';
    var EVENT_DEBUG = false;

    var last_noty = 0;

    // ---------- своя память (нужна только для LAUNCH_FALLBACK) ----------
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

    function cardOf(el) {
        return el && el.card && (el.card.id || el.card);
    }

    function keyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null || el.episode == null) return null;
        return card + ':S' + el.season + 'E' + el.episode;
    }

    function maxKeyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null) return null;
        return 'max:' + card + ':S' + el.season;
    }

    function markLaunched(el) {
        var k = keyOf(el);
        if (!k) return;
        var data = load();
        data[k] = Date.now();
        var mk = maxKeyOf(el);
        var ep = Number(el.episode);
        if (mk && !isNaN(ep) && (!data[mk] || ep > data[mk])) data[mk] = ep;
        save(data);
    }

    // ---------- прогресс ----------
    function fmt(sec) {
        sec = Math.floor(Number(sec) || 0);
        var h = Math.floor(sec / 3600);
        var m = Math.floor((sec % 3600) / 60);
        var s = sec % 60;
        var mm = (h ? ('0' + m).slice(-2) : String(m));
        return (h ? h + ':' : '') + mm + ':' + ('0' + s).slice(-2);
    }

    function percentOf(tl) {
        if (!tl) return 0;
        var p = Number(tl.percent);
        if (!isNaN(p) && p > 0) return p;
        if (tl.time > 0 && tl.duration > 0) return tl.time / tl.duration * 100;
        return 0;
    }

    // Что показать: 'done' | {stop: 'мм:сс'} | null
    function stateOf(el) {
        if (!el) return null;
        var tl = el.timeline;
        var p = percentOf(tl);

        if (p >= THRESHOLD) return 'done';
        if (tl && tl.time > 0) return { stop: fmt(tl.time) };

        if (LAUNCH_FALLBACK) {
            var data = load();
            var k = keyOf(el);
            if (k && data[k]) return 'done';
            if (BACKFILL) {
                var mk = maxKeyOf(el);
                var ep = Number(el.episode);
                if (mk && data[mk] && !isNaN(ep) && ep <= data[mk]) return 'done';
            }
        }
        return null;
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
                if (node.find('.watched-mark').length) return;

                var st = stateOf(e.element);
                if (!st) return;

                var html;
                if (st === 'done') {
                    html = '<span class="watched-mark" style="color:#4caf50;font-weight:bold;margin-right:.5em">&#10003;</span>';
                } else {
                    html = '<span class="watched-mark" style="color:#ffb300;margin-right:.5em">&#9208; ' + st.stop + '</span>';
                }
                node.prepend(html);
                return;
            }

            if (EVENT_DEBUG && e.type !== 'list-close') {
                noty('событие: ' + e.type + (e.element ? ' (есть element)' : ''));
            }

            if (e.type === 'onenter' && e.element) markLaunched(e.element);
        });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();*/

//v-1.0
/*
 * watched-mark
 * Версия: 1.0
 * Плагин для Lampa: отмечает просмотренные серии (✓) и показывает время остановки (⏸) в списке файлов торрента.
 */
/*(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var VERSION = '1.0';
    var THRESHOLD = 90;               // с какого процента серия считается просмотренной
    var LAUNCH_FALLBACK = false;      // true: если Lampa не получает прогресс от плеера, ставить ✓ за сам запуск серии
    var BACKFILL = true;              // только при LAUNCH_FALLBACK: предыдущие серии сезона тоже считаются просмотренными
    var KEY = 'watched_mark_launched';
    var EVENT_DEBUG = false;

    var last_noty = 0;

    // Общая рамка для ✓ и для времени: одинаковая ширина, чтобы кадр сдвигался одинаково
    var BOX = 'display:inline-block;min-width:4.2em;flex-shrink:0;margin-right:.5em;';

    // ---------- своя память (нужна только для LAUNCH_FALLBACK) ----------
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

    function cardOf(el) {
        return el && el.card && (el.card.id || el.card);
    }

    function keyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null || el.episode == null) return null;
        return card + ':S' + el.season + 'E' + el.episode;
    }

    function maxKeyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null) return null;
        return 'max:' + card + ':S' + el.season;
    }

    function markLaunched(el) {
        var k = keyOf(el);
        if (!k) return;
        var data = load();
        data[k] = Date.now();
        var mk = maxKeyOf(el);
        var ep = Number(el.episode);
        if (mk && !isNaN(ep) && (!data[mk] || ep > data[mk])) data[mk] = ep;
        save(data);
    }

    // ---------- прогресс ----------
    function fmt(sec) {
        sec = Math.floor(Number(sec) || 0);
        var h = Math.floor(sec / 3600);
        var m = Math.floor((sec % 3600) / 60);
        var s = sec % 60;
        var mm = (h ? ('0' + m).slice(-2) : String(m));
        return (h ? h + ':' : '') + mm + ':' + ('0' + s).slice(-2);
    }

    function percentOf(tl) {
        if (!tl) return 0;
        var p = Number(tl.percent);
        if (!isNaN(p) && p > 0) return p;
        if (tl.time > 0 && tl.duration > 0) return tl.time / tl.duration * 100;
        return 0;
    }

    // Что показать: 'done' | {stop: 'мм:сс'} | null
    function stateOf(el) {
        if (!el) return null;
        var tl = el.timeline;
        var p = percentOf(tl);

        if (p >= THRESHOLD) return 'done';
        if (tl && tl.time > 0) return { stop: fmt(tl.time) };

        if (LAUNCH_FALLBACK) {
            var data = load();
            var k = keyOf(el);
            if (k && data[k]) return 'done';
            if (BACKFILL) {
                var mk = maxKeyOf(el);
                var ep = Number(el.episode);
                if (mk && data[mk] && !isNaN(ep) && ep <= data[mk]) return 'done';
            }
        }
        return null;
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
        console.log('[watched-mark] версия ' + VERSION);
        Lampa.Listener.follow('torrent_file', function (e) {

            if (e.type === 'render') {
                var node = findNode(e);
                if (!node || !node.length) return;
                if (node.find('.watched-mark').length) return;

                var st = stateOf(e.element);
                if (!st) return;

                var html;
                if (st === 'done') {
                    html = '<span class="watched-mark" style="' + BOX + 'color:#4caf50;font-weight:bold;">&#10003;</span>';
                } else {
                    html = '<span class="watched-mark" style="' + BOX + 'color:#ffb300;">&#9208; ' + st.stop + '</span>';
                }
                node.prepend(html);
                return;
            }

            if (EVENT_DEBUG && e.type !== 'list-close') {
                noty('событие: ' + e.type + (e.element ? ' (есть element)' : ''));
            }

            if (e.type === 'onenter' && e.element) markLaunched(e.element);
        });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();*/

/////////////////////////
/*
 * watched-mark
 * Версия: 1.1
 * Плагин для Lampa: отмечает просмотренные серии (✓) и показывает время остановки (⏸) в списке файлов торрента.
 */
/*(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var VERSION = '1.1';
    var THRESHOLD = 90;               // с какого процента серия считается просмотренной
    var LAUNCH_FALLBACK = false;      // true: если Lampa не получает прогресс от плеера, ставить ✓ за сам запуск серии
    var BACKFILL = true;              // только при LAUNCH_FALLBACK: предыдущие серии сезона тоже считаются просмотренными
    var KEY = 'watched_mark_launched';
    var EVENT_DEBUG = false;

    var last_noty = 0;

    // Общая рамка для ✓ и для времени: одинаковая ширина, чтобы кадр сдвигался одинаково
    var BOX = 'display:inline-block;min-width:4.2em;flex-shrink:0;margin-right:.5em;text-align:center;';

    // ---------- своя память (нужна только для LAUNCH_FALLBACK) ----------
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

    function cardOf(el) {
        return el && el.card && (el.card.id || el.card);
    }

    function keyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null || el.episode == null) return null;
        return card + ':S' + el.season + 'E' + el.episode;
    }

    function maxKeyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null) return null;
        return 'max:' + card + ':S' + el.season;
    }

    function markLaunched(el) {
        var k = keyOf(el);
        if (!k) return;
        var data = load();
        data[k] = Date.now();
        var mk = maxKeyOf(el);
        var ep = Number(el.episode);
        if (mk && !isNaN(ep) && (!data[mk] || ep > data[mk])) data[mk] = ep;
        save(data);
    }

    // ---------- прогресс ----------
    function fmt(sec) {
        sec = Math.floor(Number(sec) || 0);
        var h = Math.floor(sec / 3600);
        var m = Math.floor((sec % 3600) / 60);
        var s = sec % 60;
        var mm = (h ? ('0' + m).slice(-2) : String(m));
        return (h ? h + ':' : '') + mm + ':' + ('0' + s).slice(-2);
    }

    function percentOf(tl) {
        if (!tl) return 0;
        var p = Number(tl.percent);
        if (!isNaN(p) && p > 0) return p;
        if (tl.time > 0 && tl.duration > 0) return tl.time / tl.duration * 100;
        return 0;
    }

    // Что показать: 'done' | {stop: 'мм:сс'} | null
    function stateOf(el) {
        if (!el) return null;
        var tl = el.timeline;
        var p = percentOf(tl);

        if (p >= THRESHOLD) return 'done';
        if (tl && tl.time > 0) return { stop: fmt(tl.time) };

        if (LAUNCH_FALLBACK) {
            var data = load();
            var k = keyOf(el);
            if (k && data[k]) return 'done';
            if (BACKFILL) {
                var mk = maxKeyOf(el);
                var ep = Number(el.episode);
                if (mk && data[mk] && !isNaN(ep) && ep <= data[mk]) return 'done';
            }
        }
        return null;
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
        console.log('[watched-mark] версия ' + VERSION);
        Lampa.Listener.follow('torrent_file', function (e) {

            if (e.type === 'render') {
                var node = findNode(e);
                if (!node || !node.length) return;
                if (node.find('.watched-mark').length) return;

                var st = stateOf(e.element);
                if (!st) return;

                var html;
                if (st === 'done') {
                    html = '<span class="watched-mark" style="' + BOX + 'color:#4caf50;font-weight:bold;font-size:1.5em;line-height:1;">&#10003;</span>';
                } else {
                    html = '<span class="watched-mark" style="' + BOX + 'color:#ffb300;">&#9208; ' + st.stop + '</span>';
                }
                node.prepend(html);
                return;
            }

            if (EVENT_DEBUG && e.type !== 'list-close') {
                noty('событие: ' + e.type + (e.element ? ' (есть element)' : ''));
            }

            if (e.type === 'onenter' && e.element) markLaunched(e.element);
        });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();*/

////////////////////

/*
 * watched-mark
 * Версия: 1.2
 * Плагин для Lampa: отмечает просмотренные серии (✓) и показывает время остановки (⏸) в списке файлов торрента.
 */
(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var VERSION = '1.2';
    var THRESHOLD = 90;               // с какого процента серия считается просмотренной
    var LAUNCH_FALLBACK = false;      // true: если Lampa не получает прогресс от плеера, ставить ✓ за сам запуск серии
    var BACKFILL = true;              // только при LAUNCH_FALLBACK: предыдущие серии сезона тоже считаются просмотренными
    var KEY = 'watched_mark_launched';
    var EVENT_DEBUG = false;

    var last_noty = 0;

    // Общая рамка для ✓ и для времени: одинаковая ширина, чтобы кадр сдвигался одинаково
    var BOX = 'display:inline-block;min-width:4.2em;flex-shrink:0;margin-right:.5em;text-align:center;';

    // ---------- своя память (нужна только для LAUNCH_FALLBACK) ----------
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

    function cardOf(el) {
        return el && el.card && (el.card.id || el.card);
    }

    function keyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null || el.episode == null) return null;
        return card + ':S' + el.season + 'E' + el.episode;
    }

    function maxKeyOf(el) {
        var card = cardOf(el);
        if (!card || el.season == null) return null;
        return 'max:' + card + ':S' + el.season;
    }

    function markLaunched(el) {
        var k = keyOf(el);
        if (!k) return;
        var data = load();
        data[k] = Date.now();
        var mk = maxKeyOf(el);
        var ep = Number(el.episode);
        if (mk && !isNaN(ep) && (!data[mk] || ep > data[mk])) data[mk] = ep;
        save(data);
    }

    // ---------- прогресс ----------
    function fmt(sec) {
        sec = Math.floor(Number(sec) || 0);
        var h = Math.floor(sec / 3600);
        var m = Math.floor((sec % 3600) / 60);
        var s = sec % 60;
        var mm = (h ? ('0' + m).slice(-2) : String(m));
        return (h ? h + ':' : '') + mm + ':' + ('0' + s).slice(-2);
    }

    function percentOf(tl) {
        if (!tl) return 0;
        var p = Number(tl.percent);
        if (!isNaN(p) && p > 0) return p;
        if (tl.time > 0 && tl.duration > 0) return tl.time / tl.duration * 100;
        return 0;
    }

    // Что показать: 'done' | {stop: 'мм:сс'} | null
    function stateOf(el) {
        if (!el) return null;
        var tl = el.timeline;
        var p = percentOf(tl);

        if (p >= THRESHOLD) return 'done';
        if (tl && tl.time > 0) return { stop: fmt(tl.time) };

        if (LAUNCH_FALLBACK) {
            var data = load();
            var k = keyOf(el);
            if (k && data[k]) return 'done';
            if (BACKFILL) {
                var mk = maxKeyOf(el);
                var ep = Number(el.episode);
                if (mk && data[mk] && !isNaN(ep) && ep <= data[mk]) return 'done';
            }
        }
        return null;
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
        console.log('[watched-mark] версия ' + VERSION);
        Lampa.Listener.follow('torrent_file', function (e) {

            if (e.type === 'render') {
                var node = findNode(e);
                if (!node || !node.length) return;
                if (node.find('.watched-mark').length) return;

                var st = stateOf(e.element);
                if (!st) return;

                var html;
                if (st === 'done') {
                    html = '<span class="watched-mark" style="' + BOX + 'color:#4caf50;"><span style="font-size:1.5em;font-weight:bold;line-height:1;">&#10003;</span></span>';
                } else {
                    html = '<span class="watched-mark" style="' + BOX + 'color:#ffb300;">&#9208; ' + st.stop + '</span>';
                }
                node.prepend(html);
                return;
            }

            if (EVENT_DEBUG && e.type !== 'list-close') {
                noty('событие: ' + e.type + (e.element ? ' (есть element)' : ''));
            }

            if (e.type === 'onenter' && e.element) markLaunched(e.element);
        });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();










