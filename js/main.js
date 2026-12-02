(() => {
    "use strict";

    // ---------------------------------------------------------------- helpers
    const esc = (value) =>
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

    const plural = (n, [one, few, many]) => {
        const m10 = n % 10;
        const m100 = n % 100;
        if (m10 === 1 && m100 !== 11) return one;
        if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
        return many;
    };

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
    ).matches;
    const finePointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)",
    ).matches;

    let cards = [];
    let currentFocusIndex = -1;

    // Year & Time
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    const timeDisplay = document.getElementById("timeDisplay");
    function updateTime() {
        if (!timeDisplay) return;
        const now = new Date();
        const options = { weekday: "short", day: "numeric", month: "short" };
        const dateStr = now
            .toLocaleDateString("ru-RU", options)
            .replace(/\./g, "");
        const formatted = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
        timeDisplay.textContent = formatted;
    }
    updateTime();
    setInterval(updateTime, 60000);

    // Spotlight follower & interactive cursor position
    const spotlight = document.getElementById("spotlight");
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let currentX = mouseX;
    let currentY = mouseY;
    let isMouseActive = false;

    window.addEventListener("mousemove", (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        isMouseActive = true;
        if (spotlight) spotlight.style.opacity = "1";
    });

    document.documentElement.addEventListener("mouseleave", () => {
        isMouseActive = false;
        if (spotlight) spotlight.style.opacity = "0";
    });

    function renderSpotlight() {
        if (document.hidden) {
            requestAnimationFrame(renderSpotlight);
            return;
        }
        currentX += (mouseX - currentX) * 0.1;
        currentY += (mouseY - currentY) * 0.1;
        if (spotlight) {
            spotlight.style.left = `${currentX}px`;
            spotlight.style.top = `${currentY}px`;
        }
        requestAnimationFrame(renderSpotlight);
    }
    requestAnimationFrame(renderSpotlight);

    // ============================================================================
    // DATA, ICONS & CARD RENDERING
    // ============================================================================
    const DATA = window.SITE_DATA || {
        services: [],
        github: { username: "", repos: [] },
    };
    const SERVICES = Array.isArray(DATA.services) ? DATA.services : [];
    const GH = DATA.github || { username: "", repos: [] };
    const GH_REPOS = Array.isArray(GH.repos) ? GH.repos : [];
    const GH_PLACEHOLDER =
        /ВСТАВЬ_НИК/i.test(GH.username || "") ||
        GH_REPOS.some((r) => /ВСТАВЬ_НИК/i.test(r.repo || ""));

    const ICONS = {
        book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h6"/><path d="M8 11h8"/>',
        radio:
            '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
        keyboard:
            '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.001"/><path d="M10 8h.001"/><path d="M14 8h.001"/><path d="M18 8h.001"/><path d="M8 12h.001"/><path d="M12 12h.001"/><path d="M16 12h.001"/><path d="M7 16h10"/>',
        grid: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
        sparkles:
            '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
        box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" x2="12" y1="22" y2="12"/>',
        shield:
            '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
        tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
        code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
        github:
            '<path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.25 5.69.41.36.78 1.07.78 2.16v3.2c0 .31.21.68.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5z"/>',
    };

    function icon(name, size = 16) {
        const paths = ICONS[name] || ICONS.link;
        const paint =
            name === "github"
                ? 'fill="currentColor"'
                : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${paint} aria-hidden="true" focusable="false">${paths}</svg>`;
    }

    const COPY_ICON =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';

    const LANG_COLORS = {
        javascript: "#f1e05a",
        typescript: "#3178c6",
        python: "#3572A5",
        go: "#00ADD8",
        rust: "#dea584",
        "c#": "#178600",
        "c++": "#f34b7d",
        c: "#555555",
        java: "#b07219",
        html: "#e34c26",
        css: "#563d7c",
        scss: "#c6538c",
        shell: "#89e051",
        bash: "#89e051",
        lua: "#000080",
        php: "#4F5D95",
        ruby: "#701516",
        swift: "#F05138",
        kotlin: "#A97BFF",
        vue: "#41b883",
        dart: "#00B4AB",
    };

    const langColor = (lang) =>
        LANG_COLORS[String(lang).toLowerCase()] || "var(--muted)";

    const servicesGrid = document.getElementById("servicesGrid");
    const githubGrid = document.getElementById("githubGrid");
    const filterChips = document.getElementById("filterChips");
    const controlsEl = document.getElementById("controls");
    const searchInput = document.getElementById("searchInput");
    const servicesSection = document.getElementById("servicesSection");
    const servicesHead = document.getElementById("servicesHead");
    const servicesCountEl = document.getElementById("servicesCount");
    const githubSection = document.getElementById("githubSection");
    const githubCountEl = document.getElementById("githubCount");
    const filterStatus = document.getElementById("filterStatus");
    const emptyState = document.getElementById("emptyState");
    const resetBtn = document.getElementById("resetFilters");
    const hubCount = document.getElementById("hubCount");
    const githubAllLink = document.getElementById("githubAllLink");

    let serviceItems = [];
    let ghItems = [];
    let ghCards = new Map();
    let activeCat = "Все";
    let query = "";

    function serviceCardHTML(s, i) {
        const host = esc(s.host);
        const dot = String(s.host).indexOf(".");
        const name = dot > 0 ? String(s.host).slice(0, dot) : String(s.host);
        const tld = dot > 0 ? String(s.host).slice(dot) : "";
        return `
        <div class="card-wrap" style="--accent:${esc(s.accent)};--i:${i}" data-host="${host}">
          <a class="tilt-card svc-card" href="https://${host}" target="_blank" rel="noopener"
             data-host="${host}" data-accent="${esc(s.accent)}"
             ${s.hotkey ? `aria-keyshortcuts="${esc(s.hotkey)}"` : ""}>
            <div class="card-glass"></div>
            <div class="card-inner">
              <span class="card-icon" aria-hidden="true">${icon(s.icon)}</span>
              <span class="svc-text">
                <span class="svc-line">
                  <span class="card-host" title="${host}">${esc(name)}<span class="tld">${esc(tld)}</span></span>
                  ${s.hotkey ? `<kbd class="hotkey-badge" aria-hidden="true">${esc(s.hotkey)}</kbd>` : ""}
                </span>
                <span class="card-desc" title="${esc(s.desc)}">${esc(s.desc)}</span>
              </span>
              <span class="card-arrow" aria-hidden="true">↗</span>
            </div>
          </a>
          <button type="button" class="copy-btn" title="Скопировать ссылку"
            aria-label="Скопировать ссылку ${host}">${COPY_ICON}</button>
        </div>`;
    }

    function githubCardHTML(r, i) {
        const full = String(r.repo || "");
        const slash = full.indexOf("/");
        const nameHTML =
            slash > 0
                ? `<span class="gh-owner">${esc(full.slice(0, slash))}/</span>${esc(full.slice(slash + 1))}`
                : esc(full);
        const lang = r.lang
            ? `<i class="lang-dot" style="background:${langColor(r.lang)}"></i>${esc(r.lang)}`
            : "";
        const open = GH_PLACEHOLDER
            ? `<div class="tilt-card gh-card is-example" aria-disabled="true" tabindex="-1" data-repo="${esc(full)}">`
            : `<a class="tilt-card gh-card" href="https://github.com/${esc(full)}" target="_blank"
             rel="noopener noreferrer" data-repo="${esc(full)}">`;
        const close = GH_PLACEHOLDER ? "</div>" : "</a>";
        return `
        <div class="card-wrap" style="--accent:${esc(r.accent || "#a855f7")};--i:${i}" data-repo="${esc(full)}">
          ${open}
            <div class="card-glass"></div>
            <div class="card-inner gh-inner">
              <span class="card-icon gh-icon" aria-hidden="true">${icon("github")}</span>
              <span class="gh-text">
                <span class="gh-name">${nameHTML}</span>
                ${GH_PLACEHOLDER ? `<span class="gh-example">пример</span>` : ""}
                <span class="gh-desc">${esc(r.desc || "")}</span>
                <span class="gh-meta">
                  <span class="gh-lang">${lang}</span>
                  <span class="gh-stars"></span>
                  <span class="gh-forks"></span>
                  <span class="gh-updated"></span>
                </span>
              </span>
            </div>
          ${close}
        </div>`;
    }

    function buildChips() {
        if (!filterChips) return;
        const counts = {};
        SERVICES.forEach((s) => {
            if (s.category) counts[s.category] = (counts[s.category] || 0) + 1;
        });
        const cats = ["Все", ...Object.keys(counts)];
        // A row of single-item categories is noise: need a few real groups.
        const rich = Object.keys(counts).filter((c) => counts[c] >= 2);
        const show = rich.length >= 2;
        if (show && GH_REPOS.length) cats.push("GitHub");
        filterChips.hidden = !show;
        filterChips.innerHTML = cats
            .map(
                (c) =>
                    `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${c === activeCat}">${esc(c)}</button>`,
            )
            .join("");
    }

    // ---------------------------------------------------------------- filters
    function applyFilters() {
        const q = query.trim().toLowerCase();
        const svcMode = activeCat !== "GitHub";
        const ghMode = activeCat === "Все" || activeCat === "GitHub";
        let svcShown = 0;
        let ghShown = 0;

        serviceItems.forEach(({ el, cat, hay }) => {
            const show =
                svcMode &&
                (activeCat === "Все" || cat === activeCat) &&
                (!q || hay.includes(q));
            el.hidden = !show;
            if (show) svcShown++;
        });

        ghItems.forEach(({ el, hay }) => {
            const show = ghMode && (!q || hay.includes(q));
            el.hidden = !show;
            if (show) ghShown++;
        });

        const svcTotal = SERVICES.length;
        const ghTotal = GH_REPOS.length;

        // A section with nothing left after filtering disappears completely.
        if (servicesSection) servicesSection.hidden = svcShown === 0;
        if (githubSection) githubSection.hidden = ghShown === 0;

        if (servicesCountEl) {
            servicesCountEl.textContent =
                svcShown === svcTotal
                    ? String(svcTotal)
                    : `${svcShown} / ${svcTotal}`;
        }
        if (githubCountEl) {
            githubCountEl.textContent =
                ghShown === ghTotal
                    ? String(ghTotal)
                    : `${ghShown} / ${ghTotal}`;
        }
        if (emptyState) emptyState.hidden = svcShown + ghShown > 0;
        if (filterStatus) {
            filterStatus.textContent =
                svcShown + ghShown > 0
                    ? `Найдено: ${svcShown + ghShown}`
                    : "Ничего не найдено";
        }

        layoutGrids();
        refreshCards();
    }

    // Centre an incomplete last row: 12 tracks, each card spans 4/6/12
    // depending on how many 300px cards fit, so 1 or 2 leftovers sit in the middle.
    function layoutGrids() {
        const CARD_MIN = 300; // same minimum the old minmax(300px) grid used
        [servicesGrid, githubGrid].forEach((grid) => {
            if (!grid) return;
            const items = Array.from(grid.children).filter((el) => !el.hidden);
            if (!items.length) return;

            const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
            const width = grid.clientWidth;
            const perRow =
                width >= 3 * CARD_MIN + 2 * gap
                    ? 3
                    : width >= 2 * CARD_MIN + gap
                      ? 2
                      : 1;
            const span = 12 / perRow;

            const rest = items.length % perRow;
            const first = items.length - rest;
            const centred = rest ? (12 - rest * span) / 2 + 1 : 1;

            items.forEach((el, i) => {
                const col =
                    i < first
                        ? (i % perRow) * span + 1
                        : centred + (i - first) * span;
                el.style.gridColumn = `${col} / span ${span}`;
            });
        });
    }

    function refreshCards() {
        cards = Array.from(document.querySelectorAll(".tilt-card")).filter(
            (el) => el.offsetParent !== null,
        );
        if (currentFocusIndex >= cards.length) currentFocusIndex = -1;
    }

    function setCategory(cat) {
        activeCat = cat;
        if (filterChips) {
            filterChips.querySelectorAll(".chip").forEach((chip) => {
                chip.setAttribute(
                    "aria-pressed",
                    String(chip.dataset.cat === cat),
                );
            });
        }
        applyFilters();
    }

    function resetFilters(blurInput) {
        query = "";
        if (searchInput) {
            searchInput.value = "";
            if (blurInput) searchInput.blur();
        }
        setCategory("Все");
    }

    function updateHubCount() {
        if (!hubCount) return;
        const n = SERVICES.length;
        const g = GH_REPOS.length;
        let text = `${n} ${plural(n, ["сервис", "сервиса", "сервисов"])}`;
        if (g > 0) {
            text += ` · ${g} ${plural(g, ["проект", "проекта", "проектов"])}`;
        }
        hubCount.textContent = text;
    }

    // ---------------------------------------------------------------- cards
    function bindCards() {
        document.querySelectorAll(".card-wrap").forEach((wrap) => {
            if (wrap.dataset.bound) return;
            wrap.dataset.bound = "1";

            const card = wrap.querySelector(".tilt-card");
            const copyBtn = wrap.querySelector(".copy-btn");
            if (card && copyBtn) {
                copyBtn.addEventListener("click", () => {
                    copyCardUrl(card, Math.max(0, cards.indexOf(card)));
                });
            }

            if (!card || reducedMotion || !finePointer) return;

            card.addEventListener("mousemove", (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const dx = (x - rect.width / 2) / (rect.width / 2);
                const dy = (y - rect.height / 2) / (rect.height / 2);

                card.style.setProperty("--mouse-x", `${x}px`);
                card.style.setProperty("--mouse-y", `${y}px`);
                card.style.transform = `perspective(1000px) rotateY(${dx * 2.5}deg) rotateX(${-dy * 2.5}deg) translateY(-2px)`;
            });

            card.addEventListener("mouseenter", () => {
                card.style.transition = "none";
            });

            card.addEventListener("mouseleave", () => {
                card.style.transform =
                    "perspective(1000px) rotateY(0deg) rotateX(0deg) translateY(0px)";
                card.style.transition =
                    "transform 400ms cubic-bezier(0.16, 1, 0.3, 1)";
            });
        });
    }

    function renderGithub() {
        if (!githubGrid) return;
        githubGrid.innerHTML = GH_REPOS.map(githubCardHTML).join("");
        ghItems = Array.from(githubGrid.children).map((el, i) => ({
            el,
            hay: [GH_REPOS[i].repo, GH_REPOS[i].desc, GH_REPOS[i].lang]
                .join(" ")
                .toLowerCase(),
        }));
        ghCards = new Map(
            Array.from(githubGrid.querySelectorAll(".gh-card")).map((card) => [
                card.dataset.repo,
                card,
            ]),
        );
        githubGrid.classList.toggle("is-long", GH_REPOS.length > 8);
    }

    function renderAll() {
        if (servicesGrid) {
            servicesGrid.innerHTML = SERVICES.map(serviceCardHTML).join("");
            serviceItems = Array.from(servicesGrid.children).map((el, i) => ({
                el,
                cat: SERVICES[i].category,
                hay: [
                    SERVICES[i].host,
                    SERVICES[i].title,
                    SERVICES[i].desc,
                    SERVICES[i].category,
                ]
                    .join(" ")
                    .toLowerCase(),
            }));
            servicesGrid.hidden = false;
        }
        if (servicesHead) servicesHead.hidden = false;
        renderGithub();
        if (controlsEl) controlsEl.hidden = false;

        buildChips();
        bindCards();
        updateHubCount();
        applyFilters();
    }

    // ============================================================================
    // POLYPHONIC WEB AUDIO SYNTHESIZER + FX + OSCILLOSCOPE + LOOPER
    // ============================================================================
    const BASE_FREQS = [
        523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51,
        1567.98,
    ];
    const NOTE_NAMES = [
        ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5", "G5"],
        ["C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6", "G6"],
        ["C6", "D6", "E6", "G6", "A6", "C7", "D7", "E7", "G7"],
    ];

    const PRESETS = [
        {
            name: "Crystal",
            type1: "sine",
            type2: "triangle",
            detune: 4,
            subGain: 0.25,
            cutoff: 3800,
            attack: 0.015,
            release: 0.35,
        },
        {
            name: "Cyber Saw",
            type1: "sawtooth",
            type2: "sawtooth",
            detune: 10,
            subGain: 0.5,
            cutoff: 2200,
            attack: 0.01,
            release: 0.25,
        },
        {
            name: "8-Bit",
            type1: "square",
            type2: "square",
            detune: 0,
            subGain: 0.0,
            cutoff: 4500,
            attack: 0.005,
            release: 0.12,
        },
        {
            name: "Warm Pad",
            type1: "triangle",
            type2: "sawtooth",
            detune: 14,
            subGain: 0.45,
            cutoff: 1400,
            attack: 0.06,
            release: 0.65,
        },
    ];

    let audioCtx = null;
    let masterGain = null;
    let analyser = null;
    let delaySend = null;

    let presetIndex = 0;
    let octaveShift = 0; // -1, 0, +1
    let delayEnabled = true;

    const activeVoices = new Map();
    const bgRipples = [];

    function initAudioEngine() {
        if (audioCtx) {
            if (audioCtx.state === "suspended") audioCtx.resume();
            return;
        }
        const Ctx = window.AudioContext || window.webkitAudioContext;
        audioCtx = new Ctx();

        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.3;

        const compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.ratio.value = 4;

        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;

        delaySend = audioCtx.createGain();
        delaySend.gain.value = delayEnabled ? 0.32 : 0;

        const delayNode = audioCtx.createDelay(1.0);
        delayNode.delayTime.value = 0.26;

        const delayFeedback = audioCtx.createGain();
        delayFeedback.gain.value = 0.38;

        const delayFilter = audioCtx.createBiquadFilter();
        delayFilter.type = "lowpass";
        delayFilter.frequency.value = 1800;

        masterGain.connect(compressor);
        masterGain.connect(delaySend);

        delaySend.connect(delayNode);
        delayNode.connect(delayFilter);
        delayFilter.connect(delayFeedback);
        delayFeedback.connect(delayNode);
        delayFilter.connect(compressor);

        compressor.connect(analyser);
        analyser.connect(audioCtx.destination);

        startOscilloscope();
    }

    function triggerVisualFeedback(pitchIndex) {
        const visibleServices = cards.filter(
            (card) =>
                card.classList.contains("svc-card") &&
                card.offsetParent !== null,
        );
        if (!visibleServices.length) return;

        const card = visibleServices[pitchIndex % visibleServices.length];
        card.classList.add("synth-pulse");
        setTimeout(() => card.classList.remove("synth-pulse"), 240);

        if (reducedMotion) return;

        const rect = card.getBoundingClientRect();
        const onScreen =
            rect.bottom > 0 &&
            rect.top < window.innerHeight &&
            rect.right > 0 &&
            rect.left < window.innerWidth;

        bgRipples.push({
            x: onScreen ? rect.left + rect.width / 2 : window.innerWidth / 2,
            y: onScreen
                ? rect.top + rect.height / 2
                : window.innerHeight - 40,
            r: 10,
            alpha: 0.55,
            color: card.dataset.accent || "#b69aff",
        });
    }

    function startNote(
        pitchIndex,
        voiceId = `key-${pitchIndex}`,
        fromLooper = false,
    ) {
        try {
            initAudioEngine();
            if (activeVoices.has(voiceId)) return;

            const preset = PRESETS[presetIndex];
            const baseFreq = BASE_FREQS[pitchIndex % BASE_FREQS.length];
            const freq = baseFreq * Math.pow(2, octaveShift);
            const now = audioCtx.currentTime;

            const voiceGain = audioCtx.createGain();
            voiceGain.gain.setValueAtTime(0.0001, now);
            voiceGain.gain.linearRampToValueAtTime(0.28, now + preset.attack);
            voiceGain.gain.exponentialRampToValueAtTime(
                0.18,
                now + preset.attack + 0.15,
            );

            const filter = audioCtx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.setValueAtTime(
                preset.cutoff * Math.pow(1.25, octaveShift),
                now,
            );
            filter.Q.value = 2.2;

            const osc1 = audioCtx.createOscillator();
            osc1.type = preset.type1;
            osc1.frequency.setValueAtTime(freq, now);

            const osc2 = audioCtx.createOscillator();
            osc2.type = preset.type2;
            osc2.frequency.setValueAtTime(freq, now);
            osc2.detune.setValueAtTime(preset.detune, now);

            const osc2Gain = audioCtx.createGain();
            osc2Gain.gain.value = preset.subGain;

            osc1.connect(filter);
            osc2.connect(osc2Gain);
            osc2Gain.connect(filter);

            filter.connect(voiceGain);
            voiceGain.connect(masterGain);

            osc1.start(now);
            osc2.start(now);

            activeVoices.set(voiceId, {
                pitchIndex,
                stop() {
                    const t = audioCtx.currentTime;
                    voiceGain.gain.cancelScheduledValues(t);
                    voiceGain.gain.setValueAtTime(
                        Math.max(voiceGain.gain.value, 0.0001),
                        t,
                    );
                    voiceGain.gain.exponentialRampToValueAtTime(
                        0.0001,
                        t + preset.release,
                    );
                    osc1.stop(t + preset.release + 0.02);
                    osc2.stop(t + preset.release + 0.02);
                },
            });

            const btn = document.querySelector(
                `.pkey[data-idx="${pitchIndex}"]`,
            );
            if (btn) btn.classList.add("active");

            triggerVisualFeedback(pitchIndex);

            if (looperState === "recording" && !fromLooper) {
                recordedEvents.push({
                    type: "on",
                    idx: pitchIndex,
                    time: performance.now() - recordStartTime,
                });
            }
        } catch (_) {}
    }

    function stopNote(
        pitchIndex,
        voiceId = `key-${pitchIndex}`,
        fromLooper = false,
    ) {
        const voice = activeVoices.get(voiceId);
        if (!voice) return;
        voice.stop();
        activeVoices.delete(voiceId);

        const btn = document.querySelector(`.pkey[data-idx="${pitchIndex}"]`);
        if (btn) btn.classList.remove("active");

        if (looperState === "recording" && !fromLooper) {
            recordedEvents.push({
                type: "off",
                idx: pitchIndex,
                time: performance.now() - recordStartTime,
            });
        }
    }

    function playCardSound(pitchIndex) {
        const id = `oneshot-${pitchIndex}-${performance.now()}`;
        startNote(pitchIndex, id, true);
        setTimeout(() => stopNote(pitchIndex, id, true), 120);
    }

    // Oscilloscope Renderer
    const scopeCanvas = document.getElementById("synthScope");
    function startOscilloscope() {
        if (!scopeCanvas || !analyser) return;
        const sCtx = scopeCanvas.getContext("2d");
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        function renderScope() {
            requestAnimationFrame(renderScope);
            if (!pianoDrawer || pianoDrawer.hidden || document.hidden) return;

            analyser.getByteTimeDomainData(dataArray);
            const w = scopeCanvas.width;
            const h = scopeCanvas.height;

            sCtx.clearRect(0, 0, w, h);
            sCtx.lineWidth = 1.5;
            sCtx.strokeStyle = "#b69aff";
            sCtx.beginPath();

            const sliceWidth = w / bufferLength;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                const v = dataArray[i] / 128.0;
                const y = (v * h) / 2;
                if (i === 0) sCtx.moveTo(x, y);
                else sCtx.lineTo(x, y);
                x += sliceWidth;
            }
            sCtx.lineTo(w, h / 2);
            sCtx.stroke();
        }
        renderScope();
    }

    // ============================================================================
    // TOAST & CLIPBOARD
    // ============================================================================
    const toast = document.getElementById("toast");
    let toastTimer = null;

    function showToast(message) {
        if (!toast) return;
        const span = toast.querySelector("span");
        if (span && message) span.textContent = message;
        toast.classList.add("show");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            toast.classList.remove("show");
        }, 2200);
    }

    function copyCardUrl(card, idx = 0) {
        if (!card) return;
        const host = card.dataset.host;
        const url = host ? `https://${host}` : card.href;
        if (!url || !navigator.clipboard) return;

        navigator.clipboard
            .writeText(url)
            .then(() => {
                playCardSound(Math.max(0, idx));
                showToast(`✓ Скопировано: ${host || url}`);
            })
            .catch(() => {});
    }

    // ============================================================================
    // INTERACTIVE CANVAS PARTICLE NETWORK + SOUND RIPPLES
    // ============================================================================
    const canvas = document.getElementById("bgCanvas");
    if (canvas) {
        const ctx = canvas.getContext("2d");
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        window.addEventListener("resize", () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
            // Reduced motion paints on demand instead of running a loop.
            if (reducedMotion) paint();
        });

        const particles = [];
        const count = Math.min(Math.floor((width * height) / 17000), 65);

        for (let i = 0; i < count; i++) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.38,
                vy: (Math.random() - 0.5) * 0.38,
                radius: Math.random() * 1.4 + 0.5,
            });
        }

        function paint() {
            ctx.clearRect(0, 0, width, height);

            // Draw Sound Ripples from Synth
            for (let r = bgRipples.length - 1; r >= 0; r--) {
                const rip = bgRipples[r];
                rip.r += 4.5;
                rip.alpha *= 0.95;

                ctx.save();
                ctx.beginPath();
                ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2);
                ctx.strokeStyle = rip.color;
                ctx.globalAlpha = rip.alpha;
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();

                if (rip.alpha < 0.02) bgRipples.splice(r, 1);
            }

            ctx.fillStyle = "rgba(182, 154, 255, 0.26)";
            ctx.lineWidth = 1;

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                if (!reducedMotion) {
                    p.x += p.vx;
                    p.y += p.vy;

                    if (p.x < 0) p.x = width;
                    if (p.x > width) p.x = 0;
                    if (p.y < 0) p.y = height;
                    if (p.y > height) p.y = 0;
                }

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fill();

                // Connect particles to each other
                for (let j = i + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
                    if (dist < 120) {
                        const alpha = (1 - dist / 120) * 0.055;
                        ctx.strokeStyle = `rgba(182, 154, 255, ${alpha})`;
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }

                // Connect particles softly to user cursor
                if (isMouseActive && !reducedMotion) {
                    const mDist = Math.hypot(p.x - currentX, p.y - currentY);
                    if (mDist < 160) {
                        const mAlpha = (1 - mDist / 160) * 0.14;
                        ctx.strokeStyle = `rgba(182, 154, 255, ${mAlpha})`;
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(currentX, currentY);
                        ctx.stroke();
                    }
                }
            }
        }

        function draw() {
            if (document.hidden) {
                requestAnimationFrame(draw);
                return;
            }
            paint();
            requestAnimationFrame(draw);
        }

        // Static backdrop for users who prefer reduced motion.
        if (reducedMotion) paint();
        else draw();
    }

    // ============================================================================
    // SYNTH CONTROLS, POINTER GLISSANDO & LOOPER
    // ============================================================================
    const copyrightTrigger = document.getElementById("copyrightTrigger");
    const pianoDrawer = document.getElementById("pianoDrawer");
    const pianoClose = document.getElementById("pianoClose");
    const pianoKeys = document.querySelectorAll(".pkey");

    const synthWaveBtn = document.getElementById("synthWaveBtn");
    const synthWaveLbl = document.getElementById("synthWaveLbl");
    const synthOctBtn = document.getElementById("synthOctBtn");
    const synthOctLbl = document.getElementById("synthOctLbl");
    const synthDelayBtn = document.getElementById("synthDelayBtn");
    const synthRecBtn = document.getElementById("synthRecBtn");
    const synthRecLbl = document.getElementById("synthRecLbl");
    const synthDot = document.getElementById("synthDot");

    function cyclePreset() {
        presetIndex = (presetIndex + 1) % PRESETS.length;
        if (synthWaveLbl) synthWaveLbl.textContent = PRESETS[presetIndex].name;
    }

    function setOctave(newOct) {
        octaveShift = Math.max(-1, Math.min(1, newOct));
        if (synthOctLbl)
            synthOctLbl.textContent =
                octaveShift > 0 ? `+${octaveShift}` : String(octaveShift);
        const names = NOTE_NAMES[octaveShift + 1];
        pianoKeys.forEach((btn, idx) => {
            const lbl = btn.querySelector(".note-lbl");
            if (lbl && names[idx]) lbl.textContent = names[idx];
        });
    }

    function toggleDelay() {
        delayEnabled = !delayEnabled;
        if (delaySend && audioCtx) {
            delaySend.gain.setTargetAtTime(
                delayEnabled ? 0.32 : 0,
                audioCtx.currentTime,
                0.04,
            );
        }
        if (synthDelayBtn)
            synthDelayBtn.classList.toggle("active", delayEnabled);
    }

    if (synthWaveBtn) synthWaveBtn.addEventListener("click", cyclePreset);
    if (synthOctBtn) {
        synthOctBtn.addEventListener("click", () => {
            setOctave(octaveShift >= 1 ? -1 : octaveShift + 1);
        });
    }
    if (synthDelayBtn) synthDelayBtn.addEventListener("click", toggleDelay);

    let looperState = "idle";
    let recordedEvents = [];
    let recordStartTime = 0;
    let loopDuration = 0;
    let loopTimeouts = [];
    let loopInterval = null;

    function clearLoopPlayback() {
        loopTimeouts.forEach((t) => clearTimeout(t));
        loopTimeouts = [];
        if (loopInterval) {
            clearInterval(loopInterval);
            loopInterval = null;
        }
        for (const [key] of activeVoices) {
            if (key.startsWith("loop-"))
                stopNote(activeVoices.get(key).pitchIndex, key, true);
        }
    }

    function playLoopIteration() {
        recordedEvents.forEach((ev) => {
            const t = setTimeout(() => {
                if (looperState !== "playing") return;
                const vId = `loop-${ev.idx}`;
                if (ev.type === "on") startNote(ev.idx, vId, true);
                else stopNote(ev.idx, vId, true);
            }, ev.time);
            loopTimeouts.push(t);
        });
    }

    if (synthRecBtn) {
        synthRecBtn.addEventListener("click", () => {
            if (looperState === "idle") {
                recordedEvents = [];
                recordStartTime = performance.now();
                looperState = "recording";
                synthRecBtn.classList.add("recording");
                if (synthDot) synthDot.classList.add("rec");
                if (synthRecLbl) synthRecLbl.textContent = "■ Stop";
            } else if (looperState === "recording") {
                loopDuration = Math.max(
                    400,
                    performance.now() - recordStartTime,
                );
                if (recordedEvents.length === 0) {
                    looperState = "idle";
                    synthRecBtn.classList.remove("recording");
                    if (synthDot) synthDot.classList.remove("rec");
                    if (synthRecLbl) synthRecLbl.textContent = "● Rec";
                    return;
                }
                looperState = "playing";
                synthRecBtn.classList.remove("recording");
                synthRecBtn.classList.add("playing");
                if (synthDot) synthDot.classList.remove("rec");
                if (synthRecLbl) synthRecLbl.textContent = "▶ Loop";

                playLoopIteration();
                loopInterval = setInterval(playLoopIteration, loopDuration);
            } else {
                clearLoopPlayback();
                looperState = "idle";
                synthRecBtn.classList.remove("playing", "recording");
                if (synthRecLbl) synthRecLbl.textContent = "● Rec";
            }
        });
    }

    let isPointerDown = false;
    let currentPointerIdx = null;

    pianoKeys.forEach((btn) => {
        const idx = Number(btn.dataset.idx);

        btn.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            isPointerDown = true;
            currentPointerIdx = idx;
            startNote(idx, `ptr-${idx}`);
        });

        btn.addEventListener("pointerenter", () => {
            if (isPointerDown && currentPointerIdx !== idx) {
                if (currentPointerIdx !== null) {
                    stopNote(currentPointerIdx, `ptr-${currentPointerIdx}`);
                }
                currentPointerIdx = idx;
                startNote(idx, `ptr-${idx}`);
            }
        });
    });

    window.addEventListener("pointerup", () => {
        if (isPointerDown) {
            isPointerDown = false;
            if (currentPointerIdx !== null) {
                stopNote(currentPointerIdx, `ptr-${currentPointerIdx}`);
                currentPointerIdx = null;
            }
        }
    });

    let clickCount = 0;
    let clickTimer = null;

    if (copyrightTrigger && pianoDrawer) {
        copyrightTrigger.addEventListener("click", () => {
            clickCount++;
            window.clearTimeout(clickTimer);
            if (clickCount >= 3) {
                pianoDrawer.hidden = false;
                initAudioEngine();
                clickCount = 0;
            } else {
                clickTimer = window.setTimeout(() => {
                    clickCount = 0;
                }, 500);
            }
        });
    }

    function closePiano() {
        if (!pianoDrawer) return;
        pianoDrawer.hidden = true;
        clearLoopPlayback();
        looperState = "idle";
        if (synthRecBtn) synthRecBtn.classList.remove("playing", "recording");
        if (synthDot) synthDot.classList.remove("rec");
        if (synthRecLbl) synthRecLbl.textContent = "● Rec";
        for (const [key, voice] of activeVoices) {
            stopNote(voice.pitchIndex, key, true);
        }
    }

    if (pianoClose) {
        pianoClose.addEventListener("click", closePiano);
    }

    // ============================================================================
    // KEYBOARD NAVIGATION & POLYPHONIC SYNTH KEYBOARD INPUT
    // ============================================================================
    function focusCard(index) {
        if (index < 0 || index >= cards.length) return;
        currentFocusIndex = index;
        cards[index].focus();
        playCardSound(index);
    }

    // Spatial navigation: works across both grids and with filtered cards.
    function moveFocus(dir) {
        const active = document.activeElement;
        const current =
            active && active.closest ? active.closest(".tilt-card") : null;
        const idx = current ? cards.indexOf(current) : -1;
        if (idx < 0) return;

        if (dir === "left" || dir === "right") {
            focusCard(idx + (dir === "right" ? 1 : -1));
            return;
        }

        const down = dir === "down";
        const from = current.getBoundingClientRect();
        const cx = from.left + from.width / 2;

        // Nearest row in the requested direction.
        let rowTop = null;
        cards.forEach((card) => {
            if (card === current) return;
            const top = card.getBoundingClientRect().top;
            if (down ? top <= from.top + 1 : top >= from.top - 1) return;
            if (rowTop === null || (down ? top < rowTop : top > rowTop)) {
                rowTop = top;
            }
        });
        if (rowTop === null) return;

        // Closest centre horizontally inside that row.
        let best = null;
        let bestDx = Infinity;
        cards.forEach((card) => {
            const rect = card.getBoundingClientRect();
            if (Math.abs(rect.top - rowTop) > 4) return;
            const dx = Math.abs(rect.left + rect.width / 2 - cx);
            if (dx < bestDx) {
                bestDx = dx;
                best = card;
            }
        });
        if (best) focusCard(cards.indexOf(best));
    }

    const HOTKEYS = new Map(
        SERVICES.filter((s) => s.hotkey).map((s) => [String(s.hotkey), s]),
    );

    const PIANO_CODES = {
        KeyZ: 0,
        KeyX: 1,
        KeyC: 2,
        KeyV: 3,
        KeyB: 4,
        KeyN: 5,
        KeyM: 6,
        Comma: 7,
        Period: 8,
    };

    const isTyping = (el) =>
        el instanceof Element &&
        (el.matches("input, textarea, select") || el.isContentEditable);

    document.addEventListener("focusin", (e) => {
        const card = e.target.closest && e.target.closest(".tilt-card");
        if (!card) return;
        const idx = cards.indexOf(card);
        if (idx >= 0) currentFocusIndex = idx;
    });

    document.addEventListener("keydown", (e) => {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;

        const isPianoOpen = pianoDrawer && !pianoDrawer.hidden;

        if (isPianoOpen) {
            // While typing in the search field the keys belong to the input.
            if (isTyping(e.target)) {
                if (e.code === "Escape") {
                    e.preventDefault();
                    closePiano();
                }
                return;
            }
            if (e.code === "Escape") {
                e.preventDefault();
                closePiano();
                return;
            }
            if (e.code === "BracketLeft") {
                e.preventDefault();
                setOctave(octaveShift - 1);
                return;
            }
            if (e.code === "BracketRight") {
                e.preventDefault();
                setOctave(octaveShift + 1);
                return;
            }
            const idx = PIANO_CODES[e.code];
            if (typeof idx === "number") {
                e.preventDefault();
                if (!e.repeat) {
                    startNote(idx, `kbd-${idx}`);
                }
                return;
            }
            // Synthesizer takes priority while it is open: "/" must not
            // steal focus into the search field.
            return;
        }

        if (isTyping(e.target)) {
            if (e.key === "Escape") {
                e.preventDefault();
                resetFilters(true);
            } else if (e.key === "ArrowDown" && e.target === searchInput) {
                // The only arrow that leaves the field: jump to the cards.
                e.preventDefault();
                focusCard(0);
            }
            return;
        }

        // e.code keeps "/" working on the Russian keyboard layout.
        if (!isPianoOpen && e.code === "Slash" && !e.shiftKey) {
            e.preventDefault();
            if (searchInput) searchInput.focus();
            return;
        }

        if (e.key === "Escape") {
            resetFilters(false);
            return;
        }

        if (/^[1-9]$/.test(e.key)) {
            const svc = HOTKEYS.get(e.key);
            if (!svc) return;
            e.preventDefault();
            window.open(`https://${svc.host}`, "_blank", "noopener,noreferrer");
            return;
        }

        if (
            e.code === "KeyC" &&
            currentFocusIndex >= 0 &&
            cards[currentFocusIndex] === document.activeElement
        ) {
            e.preventDefault();
            copyCardUrl(cards[currentFocusIndex], currentFocusIndex);
            return;
        }

        // Arrows move focus only inside cards; otherwise the page scrolls.
        const active = document.activeElement;
        if (
            !active ||
            !active.closest ||
            !active.closest(".card-wrap")
        ) {
            return;
        }
        const dirs = {
            ArrowLeft: "left",
            ArrowRight: "right",
            ArrowUp: "up",
            ArrowDown: "down",
        };
        const dir = dirs[e.key];
        if (!dir) return;
        e.preventDefault();
        moveFocus(dir);
    });

    document.addEventListener("keyup", (e) => {
        if (!pianoDrawer || pianoDrawer.hidden) return;
        if (isTyping(e.target)) return;
        const idx = PIANO_CODES[e.code];
        if (typeof idx === "number") {
            stopNote(idx, `kbd-${idx}`);
        }
    });

    // ============================================================================
    // GITHUB REST API ENRICHMENT (fallback first, per-repo cache, silent failures)
    // ============================================================================
    const GH_CACHE_KEY = "gl_gh_cache_v2";
    const GH_CACHE_TTL = 6 * 60 * 60 * 1000;
    const GH_TIMEOUT = 7000;

    const fmtCount = (n) =>
        n >= 1000
            ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".0", "")}k`
            : String(n);

    function relDay(iso) {
        const days = Math.max(
            0,
            Math.floor((Date.now() - new Date(iso).getTime()) / 86400000),
        );
        if (days === 0) return "сегодня";
        if (days === 1) return "вчера";
        return `${days} ${plural(days, ["день", "дня", "дней"])} назад`;
    }

    function readGhCache() {
        try {
            const raw = JSON.parse(
                localStorage.getItem(GH_CACHE_KEY) || "{}",
            );
            return raw && typeof raw === "object" ? raw : {};
        } catch (_) {
            return {};
        }
    }

    function saveGhCache(cache) {
        try {
            localStorage.setItem(GH_CACHE_KEY, JSON.stringify(cache));
        } catch (_) {}
    }

    // Per-repo entry; expired entries are dropped on read.
    function cachedRepo(cache, full) {
        const key = String(full).toLowerCase();
        const entry = cache[key];
        if (!entry || !entry.d) return null;
        if (Date.now() - entry.t >= GH_CACHE_TTL) {
            delete cache[key];
            return null;
        }
        return entry.d;
    }

    function rememberRepo(cache, full, data) {
        cache[String(full).toLowerCase()] = { t: Date.now(), d: data };
    }

    async function ghFetch(url) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), GH_TIMEOUT);
        try {
            const res = await fetch(url, {
                signal: ctrl.signal,
                headers: { Accept: "application/vnd.github+json" },
            });
            if (!res.ok) return null;
            return await res.json();
        } catch (_) {
            return null;
        } finally {
            clearTimeout(timer);
        }
    }

    function applyRepoData(full, d) {
        const card = ghCards.get(full);
        if (!card || !d) return;

        const lang = card.querySelector(".gh-lang");
        if (d.language && lang) {
            lang.innerHTML = `<i class="lang-dot" style="background:${langColor(d.language)}"></i>${esc(d.language)}`;
        }
        const stars = card.querySelector(".gh-stars");
        if (stars && typeof d.stargazers_count === "number") {
            stars.textContent = `★ ${fmtCount(d.stargazers_count)}`;
        }
        const forks = card.querySelector(".gh-forks");
        if (forks && typeof d.forks_count === "number") {
            forks.textContent = `⑂ ${fmtCount(d.forks_count)}`;
        }
        const updated = card.querySelector(".gh-updated");
        if (updated && d.pushed_at) {
            updated.textContent = `обновлён ${relDay(d.pushed_at)}`;
        }

        // data.js may leave the description out; fill it from the API.
        const desc = card.querySelector(".gh-desc");
        if (desc && !desc.textContent.trim() && d.description) {
            desc.textContent = d.description;
            const wrap = card.closest(".card-wrap");
            const item = ghItems.find((entry) => entry.el === wrap);
            if (item) item.hay += ` ${d.description.toLowerCase()}`;
        }
    }

    async function loadUserRepos(cache) {
        if (!GH.username || !githubGrid) return;
        const listKey = `@user:${GH.username.toLowerCase()}`;

        githubGrid.classList.add("is-loading");
        try {
            let list = cachedRepo(cache, listKey);
            if (!Array.isArray(list)) {
                list = await ghFetch(
                    `https://api.github.com/users/${encodeURIComponent(GH.username)}/repos?sort=pushed&per_page=12`,
                );
                // Never cache a failed or empty response.
                if (!Array.isArray(list) || !list.length) return;
                cache[listKey] = { t: Date.now(), d: list };
                saveGhCache(cache);
            }

            const picked = list
                .filter((r) => r && !r.fork && !r.archived)
                .slice(0, 12);
            if (!picked.length) return;

            GH_REPOS.length = 0;
            picked.forEach((r) => {
                GH_REPOS.push({
                    repo: r.full_name,
                    desc: r.description || "",
                    lang: r.language || "",
                });
            });

            renderGithub();
            buildChips();
            bindCards();
            updateHubCount();
            applyFilters();

            picked.forEach((r) => {
                rememberRepo(cache, r.full_name, r);
                applyRepoData(r.full_name, r);
            });
            saveGhCache(cache);
        } catch (_) {
            // Offline or rate limited — the section simply stays hidden.
        } finally {
            githubGrid.classList.remove("is-loading");
        }
    }

    async function enrichGithub() {
        if (!githubGrid || GH_PLACEHOLDER) return;

        const cache = readGhCache();

        if (!GH_REPOS.length) {
            await loadUserRepos(cache);
            return;
        }

        let applied = 0;
        const pending = [];
        GH_REPOS.forEach((r) => {
            const full = String(r.repo || "");
            if (!full) return;
            const d = cachedRepo(cache, full);
            if (d) {
                applyRepoData(full, d);
                applied++;
            } else {
                pending.push(full);
            }
        });
        if (!pending.length) return;

        if (!applied) githubGrid.classList.add("is-loading");
        try {
            // One request covers all repos owned by the user; point requests
            // are only for entries missing from that list (e.g. organizations).
            const found = new Map();
            if (GH.username) {
                const list = await ghFetch(
                    `https://api.github.com/users/${encodeURIComponent(GH.username)}/repos?per_page=100&sort=pushed`,
                );
                // A failed list means rate limit / offline: stay on fallback.
                if (!Array.isArray(list)) return;
                list.forEach((d) => {
                    if (d && d.full_name) {
                        found.set(String(d.full_name).toLowerCase(), d);
                    }
                });
            }

            const missing = [];
            pending.forEach((full) => {
                const d = found.get(full.toLowerCase());
                if (d) {
                    applyRepoData(full, d);
                    rememberRepo(cache, full, d);
                } else {
                    missing.push(full);
                }
            });

            if (missing.length) {
                const results = await Promise.allSettled(
                    missing.map((full) =>
                        ghFetch(`https://api.github.com/repos/${full}`),
                    ),
                );
                results.forEach((res, i) => {
                    const d = res.status === "fulfilled" ? res.value : null;
                    if (d && d.full_name) {
                        applyRepoData(missing[i], d);
                        rememberRepo(cache, missing[i], d);
                    }
                });
            }
            saveGhCache(cache);
        } catch (_) {
            // Offline or rate limited — keep the static fallback.
        } finally {
            githubGrid.classList.remove("is-loading");
        }
    }

    // ============================================================================
    // INIT
    // ============================================================================
    renderAll();

    if (filterChips) {
        filterChips.addEventListener("click", (e) => {
            const chip = e.target.closest(".chip");
            if (chip) setCategory(chip.dataset.cat);
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            query = searchInput.value;
            applyFilters();
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener("click", () => resetFilters(true));
    }

    // Column count depends on width, so re-centre after a resize.
    let layoutRaf = 0;
    window.addEventListener("resize", () => {
        if (layoutRaf) return;
        layoutRaf = requestAnimationFrame(() => {
            layoutRaf = 0;
            layoutGrids();
        });
    });

    if (githubAllLink) {
        if (GH_PLACEHOLDER || !GH.username) {
            githubAllLink.hidden = true;
        } else {
            githubAllLink.href = `https://github.com/${encodeURIComponent(GH.username)}`;
        }
    }

    if (GH_PLACEHOLDER && githubGrid) {
        const note = document.createElement("p");
        note.className = "gh-note";
        note.textContent =
            "Демонстрационные данные: укажите ник и репозитории в js/data.js (SITE_DATA.github).";
        githubGrid.after(note);
    }

    // The ad loader injects untitled iframes; label them for screen readers,
    // then stop watching once the block has settled.
    const adSlot = document.getElementById("yandex_rtb_R-A-20314222-1");
    if (adSlot) {
        // The loader puts its frame inside the slot, or straight into <body>.
        const adFrames =
            "#yandex_rtb_R-A-20314222-1 iframe:not([title]), body > iframe:not([title])";
        const labelAdFrames = () => {
            document.querySelectorAll(adFrames).forEach((frame) => {
                frame.title = "Рекламный блок";
            });
        };
        labelAdFrames();
        const adObserver = new MutationObserver(labelAdFrames);
        adObserver.observe(document.body, { childList: true, subtree: true });
        window.setTimeout(() => adObserver.disconnect(), 15000);
    }

    enrichGithub();
})();
