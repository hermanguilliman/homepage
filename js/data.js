/*
 * Single source of truth for the hub.
 * To add a service or a repository, append one object below — after that run
 * `node tools/sync-seo.mjs` so the JSON-LD block, sitemap.xml and the
 * <noscript> list stay in sync.
 *
 * `seoName` is optional: it is the long name used in structured data
 * (falls back to `title`).
 */
window.SITE_DATA = {
    services: [
        {
            id: "blog",
            host: "blog.guilliman.ru",
            title: "Блог",
            seoName: "Блог Herman Guilliman",
            desc: "Блог об IT, разработке, архитектуре и личные технические заметки",
            category: "Контент",
            accent: "#f59e0b",
            icon: "book",
            hotkey: 1,
        },
        {
            id: "radio",
            host: "radio.guilliman.ru",
            title: "Радио",
            seoName: "Guilliman's Radio — онлайн-радио и генератор M3U8",
            desc: "Онлайн-радио и генератор плейлистов SomaFM и радиостанций мира (M3U8)",
            category: "Медиа",
            accent: "#c9f24b",
            icon: "radio",
            hotkey: 2,
        },
        {
            id: "input",
            host: "input.guilliman.ru",
            title: "Тест ввода",
            seoName: "Тест и диагностика клавиатуры, мыши и геймпада онлайн",
            desc: "Онлайн-тест и диагностика клавиатуры, мыши, скролла и геймпадов",
            category: "Утилиты",
            accent: "#38bdf8",
            icon: "keyboard",
            hotkey: 3,
        },
        {
            id: "tartan",
            host: "tartan.guilliman.ru",
            title: "Тартан",
            seoName: "Генератор шотландских клетчатых узоров (Тартан)",
            desc: "Генератор бесшовных шотландских клетчатых узоров и текстур (тартан)",
            category: "Графика",
            accent: "#f43f5e",
            icon: "grid",
            hotkey: 4,
        },
        {
            id: "walgen",
            host: "walgen.guilliman.ru",
            title: "Обои",
            seoName: "Генератор математических обоев по формулам",
            desc: "Алгоритмический генератор абстрактных обоев и фонов по формулам",
            category: "Графика",
            accent: "#a855f7",
            icon: "sparkles",
            hotkey: 5,
        },
        {
            id: "stl",
            host: "stl.guilliman.ru",
            title: "STL Viewer",
            seoName: "Онлайн-просмотр 3D-моделей STL для 3D-печати",
            desc: "Онлайн 3D-просмотрщик и анализ STL-моделей для 3D-печати",
            category: "3D и печать",
            accent: "#06b6d4",
            icon: "box",
            hotkey: 6,
        },
        {
            id: "password",
            host: "password.guilliman.ru",
            title: "Пароли",
            seoName: "Генератор криптостойких паролей онлайн",
            desc: "Генератор надежных криптостойких паролей и фраз локально в браузере",
            category: "Утилиты",
            accent: "#10b981",
            icon: "shield",
            hotkey: 7,
        },
        {
            id: "keytag",
            host: "keytag.guilliman.ru",
            title: "Бирки",
            seoName: "Редактор и печать бирок для ключей",
            desc: "Конструктор и подготовка к печати сетки вкладышей-бирок для ключей",
            category: "3D и печать",
            accent: "#eab308",
            icon: "tag",
            hotkey: 8,
        },
        {
            id: "md",
            host: "md.guilliman.ru",
            title: "Markdown",
            seoName: "Онлайн-конвертер HTML в Markdown",
            desc: "Быстрый двусторонний онлайн-конвертер HTML-разметки в чистый Markdown",
            category: "Утилиты",
            accent: "#6366f1",
            icon: "code",
            hotkey: 9,
        },
    ],

    github: {
        // Leave `repos` empty to auto-load your latest public repositories.
        username: "hermanguilliman",
        repos: [
            {
                repo: "hermanguilliman/SonyaServer",
                desc: "Лёгкий HTTP-сервер для удалённого управления компьютером",
                lang: "Go",
                accent: "#06b6d4",
            },
            {
                repo: "hermanguilliman/kwork-helper",
                desc: "Юзерскрипт для фриланс-биржи Kwork",
                lang: "JavaScript",
                accent: "#c9f24b",
            },
            {
                repo: "hermanguilliman/win98-newtab",
                desc: "Chrome-расширение: новая вкладка в стиле рабочего стола Windows 98 с закладками",
                lang: "JavaScript",
                accent: "#a855f7",
            },
            {
                repo: "hermanguilliman/banana_clock",
                desc: "Автономные часы с веб-интерфейсом на Wemos D1 Mini v4, TM1637 и DS3231",
                lang: "C++",
                accent: "#f59e0b",
            },
        ],
    },
};
