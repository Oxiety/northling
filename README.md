# 🌌 Northling

Личный сайт [northling.space](https://northling.space): арты, фотографии, Oasis, проекты, «рабочий стол» с игрушками и Bytebeat-студией. Стилистика Frutiger Aero / Y2K, три скина, светлая и тёмная тема.

**Версия:** v2.7.5 · **Старт разработки:** 29 октября 2026 · **Автор:** northlinng (GitHub: [northlinng](https://github.com/northlinng))

## Стек и решения

- Чистые HTML, CSS и JavaScript, без сборки и зависимостей. Переезд на фреймворк запланирован на 3.0.
- Тексты и списки лежат в `data/*.json`, страницы подтягивают их на лету.
- Своя админка (`admin/`): правит JSON и картинки и сохраняет их в репозиторий одним коммитом через GitHub API. Подробности в [CMS-README.md](CMS-README.md).
- `js/router.js` подменяет только `main`, поэтому плеер не прерывается при переходах.
- Скины и темы на CSS-переменных (`data-skin`, `data-theme`); лёгкий режим для слабых устройств, поддержка `prefers-reduced-motion`.
- Bytebeat считается в Web Worker (`js/bytebeat-worker.js`).
- Хостинг: свой VPS с nginx.

## Структура

```
index.html, about.html, arts.html, photos.html,
oasis.html, webdev.html, interactive.html, anime.html   страницы
css/        base → theme → player → interactive → toys-about → tiles → skins-auto (генерируется) → skins → pages (порядок важен)
js/         логика страниц, плеер, роутер, терминал, Bytebeat
data/       контент в JSON
admin/      админка
CHANGELOG.md, CONTENT-GUIDE.md, CMS-README.md   документация
```

## Запуск локально

```
python3 -m http.server 8000
```

и открыть `http://localhost:8000`. Сборка не нужна.

## Лицензия

Все права защищены. Исходный код проприетарный: копирование, распространение и коммерческое использование без согласия автора запрещены. Разработка и поддержка ведутся одним человеком.

## Общие куски страниц

Шапка, подвал, иконки, стили и скрипты лежат в `partials/`. После правки запусти `python3 tools/build_common.py`. Версию `?v=` меняй там же.
