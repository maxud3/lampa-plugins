/*
 * watched-mark
 * Версия: 1.3
 * Плагин для Lampa: отмечает просмотренные серии (✓) и показывает время остановки (⏸) в списке файлов торрента.
 */
(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var VERSION = '1.3';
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

//кнопка перезагрузки
(function () {
  function addButton() {
    var btn = $(
      '<li class="menu__item selector">' +
        '<div class="menu__ico">' +
          '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">' +
            '<path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5"/>' +
          '</svg>' +
        '</div>' +
        '<div class="menu__text">Перезагрузка</div>' +
      '</li>'
    );

    btn.on('hover:enter', function () {
      location.reload();
    });

    $('.menu .menu__list').eq(0).append(btn);
  }

  if (window.appready) addButton();
  else Lampa.Listener.follow('app', function (e) {
    if (e.type === 'ready') addButton();
  });
})();











