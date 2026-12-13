//v-3
(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var last_dump = 0; // время последнего показа дампа

    function keys(o) {
        try { return Object.keys(o || {}).join(', '); } catch (err) { return '?'; }
    }

    function dump(o) {
        try { return JSON.stringify(o).slice(0, 220); } catch (err) { return 'не сериализуется'; }
    }

    function start() {
        Lampa.Listener.follow('torrent_file', function (e) {
            console.log('[watched-mark]', e.type, e);

            if (e.type !== 'render') return;

            // render может приходить много раз за один список,
            // поэтому показываем дамп не чаще раза в 12 секунд
            var now = Date.now();
            if (now - last_dump < 12000) return;
            last_dump = now;

            // Консоли на ТВ нет, поэтому выводим на экран тремя сообщениями подряд
            Lampa.Noty.show('1) поля события: ' + keys(e));
            setTimeout(function () {
                Lampa.Noty.show('2) поля element: ' + keys(e.element));
            }, 3500);
            setTimeout(function () {
                Lampa.Noty.show('3) element: ' + dump(e.element));
            }, 7000);
        });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();




