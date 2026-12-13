(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    var shown = false; // показываем дамп только один раз за открытие списка

    function keys(o) {
        try { return Object.keys(o || {}).join(', '); } catch (err) { return '?'; }
    }

    function dump(o) {
        try { return JSON.stringify(o).slice(0, 220); } catch (err) { return 'не сериализуется'; }
    }

    function start() {
        Lampa.Listener.follow('torrent_file', function (e) {
            if (e.type === 'list-close') { shown = false; return; }
            if (e.type !== 'render' || shown) return;
            shown = true;

            console.log('[watched-mark] render', e);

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



