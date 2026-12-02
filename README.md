# Guilliman's Lab

Статический хаб сервисов guilliman.ru: HTML + CSS + ванильный JS, без сборки.

## Добавить сервис

1. Откройте `js/data.js` и добавьте объект в `SITE_DATA.services`:

```js
{
    id: "newtool",
    host: "newtool.guilliman.ru",
    title: "Новый инструмент",
    seoName: "Новый инструмент — короткое описание", // необязательно
    desc: "Что делает инструмент",
    category: "Утилиты",        // «Все» собирается автоматически
    accent: "#38bdf8",          // цвет карточки
    icon: "link",               // book, radio, keyboard, grid, sparkles, box, shield, tag, code, link
    hotkey: 10,                 // необязательно, 1–9
}
```

2. Запустите синхронизацию SEO-блоков:

```sh
node tools/sync-seo.mjs
```

Скрипт обновляет JSON-LD, `sitemap.xml` и `<noscript>`-список в `index.html`.
Больше ничего править не нужно — карточки, поиск и счётчики строятся из данных.

## Добавить репозиторий GitHub

В `js/data.js` заполните `SITE_DATA.github`:

```js
github: {
    username: "your-login",
    repos: [
        { repo: "your-login/project", desc: "Описание", lang: "JavaScript" },
    ],
}
```

- `desc`/`lang` необязательны: описание подставится из GitHub API.
- Оставьте `repos: []` при заданном `username` — последние публичные
  репозитории загрузятся автоматически (без форков и архивных).
- Данные кэшируются в `localStorage` на 6 часов по каждому репозиторию;
  при лимите API или офлайне карточки остаются на статичном фолбэке.

## Проверка

```sh
node --check js/main.js
node --check js/data.js
```
