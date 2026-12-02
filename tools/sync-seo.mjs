/*
 * Regenerates the SEO bits that cannot be built at runtime:
 *   - JSON-LD ItemList in index.html
 *   - sitemap.xml
 *   - <noscript> fallback list in index.html
 *
 * Usage (no dependencies): node tools/sync-seo.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const indexPath = new URL("index.html", root);
const dataPath = new URL("js/data.js", root);
const sitemapPath = new URL("sitemap.xml", root);

const sandbox = { window: {} };
vm.runInNewContext(readFileSync(dataPath, "utf8"), sandbox);

const services = (sandbox.window.SITE_DATA || {}).services || [];
if (!services.length) {
    throw new Error("SITE_DATA.services is empty or js/data.js failed to load");
}

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (ch) => {
        switch (ch) {
            case "&":
                return "&amp;";
            case "<":
                return "&lt;";
            case ">":
                return "&gt;";
            case '"':
                return "&quot;";
            default:
                return "&#39;";
        }
    });

// --- JSON-LD ---------------------------------------------------------------
const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Guilliman's Lab — веб-инструменты и проекты",
    url: "https://guilliman.ru/",
    description:
        "Каталог бесплатных браузерных онлайн-инструментов и сервисов Herman Guilliman.",
    inLanguage: "ru",
    mainEntity: {
        "@type": "ItemList",
        itemListElement: services.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: s.seoName || s.title,
            url: `https://${s.host}/`,
        })),
    },
};

const jsonld = [
    '  <script type="application/ld+json">',
    ...JSON.stringify(ld, null, 2)
        .split("\n")
        .map((line) => `  ${line}`),
    "  </script>",
].join("\n");

// --- noscript --------------------------------------------------------------
const listItems = services
    .map(
        (s) =>
            `              <li><a href="https://${s.host}">${escapeHtml(s.title)}</a></li>`,
    )
    .join("\n");

const noscript = [
    "        <noscript>",
    '          <div class="noscript-list">',
    "            <strong>Быстрые ссылки</strong>",
    "            <ul>",
    listItems,
    "            </ul>",
    "          </div>",
    "        </noscript>",
].join("\n");

// --- index.html ------------------------------------------------------------
let html = readFileSync(indexPath, "utf8");
const before = html;

html = replaceBetween(html, "JSONLD", jsonld, "  ");
html = replaceBetween(html, "NOSCRIPT", noscript, "        ");

if (html !== before) writeFileSync(indexPath, html);

// --- sitemap.xml -----------------------------------------------------------
const urls = [
    {
        loc: "https://guilliman.ru/",
        changefreq: "weekly",
        priority: "1.0",
    },
    ...services.map((s, i) => ({
        loc: `https://${s.host}/`,
        changefreq: i === 0 ? "weekly" : "monthly",
        priority: i === 0 ? "0.9" : "0.8",
    })),
];

const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.flatMap((u) => [
        "  <url>",
        `    <loc>${u.loc}</loc>`,
        `    <changefreq>${u.changefreq}</changefreq>`,
        `    <priority>${u.priority}</priority>`,
        "  </url>",
    ]),
    "</urlset>",
    "",
].join("\n");

if (readFileSync(sitemapPath, "utf8") !== sitemap) {
    writeFileSync(sitemapPath, sitemap);
}

console.log(
    `sync-seo: ${services.length} services → index.html and sitemap.xml`,
);

function replaceBetween(source, name, block, indent) {
    const start = `<!-- ${name}:START -->`;
    const end = `<!-- ${name}:END -->`;
    const from = source.indexOf(start);
    const to = source.indexOf(end);
    if (from < 0 || to < from) {
        throw new Error(`Markers ${start} / ${end} not found in index.html`);
    }
    return `${source.slice(0, from + start.length)}\n${block}\n${indent}${end}${source.slice(to + end.length)}`;
}
