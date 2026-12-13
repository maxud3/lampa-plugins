(function () {
    'use strict';

    // Защита от двойной загрузки плагина
    if (window.plugin_watched_mark) return;
    window.plugin_watched_mark = true;

    // Шаг 1 (разведка): смотрим, какие события приходят из списка файлов торрента
    // и что лежит внутри. Имя события 'torrent_file' я не проверял, это гипотеза.
    function start() {
        Lampa.Listener.follow('torrent_file', function (e) {
            // Показываем на экране ТВ (консоли там нет)
            Lampa.Noty.show('watched-mark: ' + e.type);
            console.log('[watched-mark]', e.type, e);

            // Шаг 2 (после разведки): для каждого элемента списка смотрим,
            // есть ли у серии запись в Timeline, и дописываем отметку в карточку:
            //
            // var view = Lampa.Timeline.view(hash);   // hash надо выяснить
            // if (view && view.percent > 90) { /* добавить галочку к элементу */ }
        });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();
