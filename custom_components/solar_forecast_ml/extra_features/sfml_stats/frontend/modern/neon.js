/* Neon: optional fourth appearance next to automatic, light and dark.
   Contributed by Gartenhuhn (https://github.com/Gartenhuhn), written with AI assistance.

   Colours and layout live in neon.css, scoped to html[data-theme-mode="neon"].
   This file only covers what CSS cannot do: marking empty tiles, collapsing long
   forms, unifying number and unit spacing, and adapting ECharts options.

   app.js calls SfmlNeon.start() when the user has chosen Neon. Until then
   nothing in here runs: no observer, no timer, no DOM access. Leaving Neon
   reloads the page, so no clean-up is needed. */
(() => {
    const DETAILS_KEY = "sfml-stats-neon-details";
    const PHONE_WIDTH = 760;
    const SCAN_DELAY_MS = 150;
    const SCAN_INTERVAL_MS = 3000;
    const MAX_STEP_ERRORS = 5;

    const TEXT = {
        de: {
            details: "Details", less: "Weniger", showDetails: "Zusatzwerte einblenden", hideDetails: "Zusatzwerte ausblenden",
            addConsumer: "Verbraucher hinzufügen", addInvoice: "Rechnung erfassen", incomplete: "unvollständig",
        },
        en: {
            details: "Details", less: "Less", showDetails: "Show additional values", hideDetails: "Hide additional values",
            addConsumer: "Add consumer", addInvoice: "Add invoice", incomplete: "incomplete",
        },
        pl: {
            details: "Szczegóły", less: "Mniej", showDetails: "Pokaż dodatkowe wartości", hideDetails: "Ukryj dodatkowe wartości",
            addConsumer: "Dodaj odbiornik", addInvoice: "Dodaj fakturę", incomplete: "niekompletne",
        },
    };
    const locale = window.SFMLI18n?.current || "en";
    const numberLocale = window.SFMLI18n?.numberLocale || "en-GB";
    const text = TEXT[locale] || TEXT.en;
    const dateSeparator = locale === "en" ? "/" : ".";
    const root = document.documentElement;

    const formatNumber = (value, digits) => Number(value).toLocaleString(numberLocale, { maximumFractionDigits: digits });

    function toggleAttribute(element, name, on) {
        if (element.hasAttribute(name) !== Boolean(on)) element.toggleAttribute(name, Boolean(on));
    }

    function setAttribute(element, name, value) {
        if (element.getAttribute(name) !== value) element.setAttribute(name, value);
    }

    /* ---------- Tiles ---------- */

    // [tile, value inside the tile, optional label inside the tile]
    const TILES = [
        [".live-flow-kpi", "b"],
        [".eb-item", ".eb-value, .energy-autarky-value"],
        [".consumer-atlas-kpi", "strong"],
        [".amortization-kpi", "strong"],
        [".cd-stat", ".cd-stat-value"],
        [".metric-badge-card", ".metric-badge-value"],
        [".annual-kpi", ".annual-kpi-value"],
        [".kpi-card", ".kpi-value"],
        [".weather-stat", ".weather-stat-value"],
        [".history-kpi", ".history-kpi-value"],
        [".astro-item", ".astro-value"],
        [".statistics-kpis > .statistics-card", "strong"],
        [".sinv-tile", ".sinv-tile-value"],
        [".tomorrow-kpi", "strong"],
        [".tomorrow-live-hour > span", "b", "small"],
        [".orbit-anchor", "strong", "small"],
        [".orbit-decision-metrics > span", "strong", "small"],
        [".orbit-horizon-values > button", "strong", "small"],
        [".orbit-quality-strip > span", "strong", "small"],
        [".iq-definition-grid > article", "strong", "span"],
        [".eai-weather-now-grid > article", "strong", "span"],
        [".eai-weather-metrics > article", "strong", "span"],
        [".tomorrow-hero-hour-stats > article", "strong", "span"],
    ];
    const WIDE_TILES = ".eb-item, .live-flow-kpi, .consumer-atlas-kpi, .amortization-kpi, .annual-kpi, .kpi-card";
    const NO_VALUE = /^(n\/a|[-–—](\s?[-–—])*\s?(k?Wh?|MWh?|GWh?|kWp|%|€|ct|ct\/kWh|°C?|h|V|A|km|km\/h|lx|hPa|mm|W\/m²|g\/kWh)?)$/i;
    const ZERO_ENERGY = /^0([.,]0+)?(\s?kWh)?$/;

    // A battery that reports exactly zero is treated like a missing battery.
    function isBatteryTile(tile) {
        if (tile.matches(".tomorrow-battery-hour > span")) return /akku|batter|akumulator/i.test(tile.textContent);
        const heading = tile.matches(".eb-item") && tile.parentElement.previousElementSibling;
        return Boolean(heading) && heading.matches(".eb-block-title") && heading.textContent.includes("🔋");
    }

    function markTile(tile, valueSelector, labelSelector) {
        const value = tile.querySelector(valueSelector);
        if (!value) return false;
        const content = value.textContent.replace(/\s+/g, " ").trim();
        const empty = NO_VALUE.test(content) || (ZERO_ENERGY.test(content) && isBatteryTile(tile));
        const children = [...tile.children];
        const valueBox = children.find((child) => child === value || child.contains(value));
        const others = children.filter((child) => child !== valueBox);
        const label = (labelSelector && others.find((child) => child.matches(labelSelector)))
            || others.find((child) => /label/.test(child.className))
            || others.find((child) => /^(SPAN|P|H\d)$/.test(child.tagName) && !/icon/.test(child.className));
        toggleAttribute(tile, "data-neon-empty", empty);
        if (valueBox) toggleAttribute(valueBox, "data-neon-value", empty);
        if (label) toggleAttribute(label, "data-neon-label", empty);
        return true;
    }

    // With an odd number of tiles the last one spans both columns.
    function markWideTile(tiles, isCandidate = () => true) {
        const filled = tiles.filter((tile) => !tile.hasAttribute("data-neon-empty"));
        const odd = filled.length % 2 === 1 && filled.length === tiles.length;
        for (const tile of tiles) {
            toggleAttribute(tile, "data-neon-wide", odd && tile === filled[filled.length - 1] && isCandidate(tile));
        }
    }

    function markTiles() {
        const groups = new Set();
        for (const [tileSelector, valueSelector, labelSelector] of TILES) {
            for (const tile of document.querySelectorAll(tileSelector)) {
                if (markTile(tile, valueSelector, labelSelector)) groups.add(tile.parentElement);
            }
        }
        for (const wrapper of document.querySelectorAll(".forecast-metrics-wrapper")) {
            markWideTile([...wrapper.querySelectorAll(".metric-badge-card")]);
        }
        for (const group of groups) {
            if (!group.matches(".forecast-metrics-column")) markWideTile([...group.children], (tile) => tile.matches(WIDE_TILES));
        }
    }

    function markDetails() {
        for (const label of document.querySelectorAll(".weather-map-label text")) {
            const background = label.previousElementSibling;
            const width = background ? Math.ceil(label.getBBox().width) + 14 : 0;
            if (width > 14 && Math.abs(Number(background.getAttribute("width")) - width) > 1) background.setAttribute("width", width);
        }
        for (const warning of document.querySelectorAll(".orbit-weather-warning > span")) {
            const title = warning.querySelector("strong");
            const note = warning.querySelector("small:last-child");
            if (title && note) {
                toggleAttribute(note, "data-neon-duplicate", [title, note].every((part) => /^amtliche/i.test(part.textContent.trim())));
            }
        }
        for (const stat of document.querySelectorAll(".page-home .pg-stats > span")) {
            toggleAttribute(stat, "data-neon-clock", /^●\s*\d{1,2}:\d{2}/.test(stat.textContent.trim()));
        }
        for (const anchor of document.querySelectorAll(".orbit-anchor.grid")) {
            toggleAttribute(anchor, "data-neon-export", /einspeis|feed|export|oddaw|wprowadz/i.test(anchor.textContent));
        }
        for (const icon of document.querySelectorAll(".page-energy .eb-item > .eb-icon")) {
            const symbol = icon.textContent.replace(/[\uFE0F\s]/g, "");
            const kind = { "🏠": "house", "⚡↗": "export" }[symbol];
            if (kind) setAttribute(icon.parentElement, "data-neon-kind", kind);
        }
        for (const row of document.querySelectorAll(".consumer-grid > .consumer-row")) markIncompleteConsumer(row);
    }

    // Moves the "incomplete" note from the cost column below the consumer name.
    function markIncompleteConsumer(row) {
        const cost = row.querySelector(".consumer-cost");
        const nodes = cost ? [...cost.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE) : [];
        for (const node of nodes) {
            const shortened = node.data.replace(/\s*(unvollständig|incomplete|niekompletne)\s*/, "");
            if (shortened !== node.data) {
                node.neonIncomplete = true;
                node.data = shortened;
            }
        }
        const incomplete = row.querySelector(".consumer-kwh > small") || nodes.some((node) => node.neonIncomplete);
        const name = row.querySelector(".consumer-name");
        if (name && incomplete) setAttribute(name, "data-neon-partial", text.incomplete);
        else name?.removeAttribute("data-neon-partial");
    }

    /* ---------- Buttons that collapse long sections ---------- */

    function addDetailsToggle() {
        const title = document.querySelector(".page-home .energy-flow-container > .chart-header .chart-title");
        if (!title || title.parentElement.querySelector(".neon-details-toggle")) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "neon-details-toggle";
        const render = () => {
            const open = root.getAttribute("data-neon-details") !== "off";
            button.textContent = open ? text.less : text.details;
            button.setAttribute("aria-expanded", String(open));
            button.setAttribute("aria-label", open ? text.hideDetails : text.showDetails);
        };
        button.addEventListener("click", () => {
            const next = root.getAttribute("data-neon-details") === "off" ? "on" : "off";
            root.setAttribute("data-neon-details", next);
            localStorage.setItem(DETAILS_KEY, next);
            render();
        });
        render();
        title.after(button);
    }

    function addFormToggles() {
        const forms = [
            { selector: ".consumer-atlas-form", label: text.addConsumer },
            // Editing an existing invoice has to open the form as well.
            { selector: ".gpm-yearly-form", label: text.addInvoice, opener: ".gpm-yearly-invoices button" },
        ];
        for (const { selector, label, opener } of forms) {
            const form = document.querySelector(selector);
            if (!form || form.previousElementSibling?.matches(".neon-form-toggle")) continue;
            const button = document.createElement("button");
            button.type = "button";
            button.className = "neon-form-toggle";
            const setOpen = (open) => {
                button.setAttribute("aria-expanded", String(open));
                button.textContent = `${open ? "−" : "+"} ${label}`;
            };
            button.addEventListener("click", () => setOpen(button.getAttribute("aria-expanded") !== "true"));
            setOpen(false);
            form.before(button);
            if (opener) {
                form.parentElement.addEventListener("click", (event) => {
                    if (event.target.closest(opener)) setOpen(true);
                });
            }
        }
    }

    function makeGuidesCollapsible() {
        for (const guide of document.querySelectorAll(".iq-guide")) {
            const heading = guide.querySelector("h2");
            if (!heading || heading.dataset.neonToggle) continue;
            const toggle = () => {
                guide.toggleAttribute("data-neon-open");
                heading.setAttribute("aria-expanded", String(guide.hasAttribute("data-neon-open")));
            };
            heading.dataset.neonToggle = "1";
            heading.tabIndex = 0;
            heading.setAttribute("role", "button");
            heading.setAttribute("aria-expanded", "false");
            heading.addEventListener("click", toggle);
            heading.addEventListener("keydown", (event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                toggle();
            });
        }
    }

    /* ---------- Wording, units and spacing ---------- */

    const SKIP_TEXT = "script, style, textarea, pre, code";
    const LEADING_EMOJI = /^\s*(?:(?:\p{Extended_Pictographic}|[\u2600-\u27bf])[\ufe0f\u200d]*)+\s*/u;
    const GREETING = /^(guten (?:morgen|tag|abend))\s*[—–.,!-]\s*/i;
    const WEATHER_ICONS = {
        "Sonnig": "☀️", "Sonnig und heiß": "☀️", "Klare Nacht": "🌙", "Bewölkt": "☁️", "Teilweise bewölkt": "⛅",
        "Nebelig": "🌫️", "Hagel": "🧊", "Gewitter": "🌩️", "Gewitter mit Regen": "⛈️", "Starker Regen": "🌧️",
        "Regnerisch": "🌧️", "Regen wahrscheinlich": "🌧️", "Schauer möglich": "🌦️", "Schneefall": "❄️",
        "Schneeregen": "🌨️", "Windig": "💨", "Windig und bewölkt": "💨", "Ungewöhnliche Wetterlage": "⚠️",
    };
    const SHORT_LABELS = { "Ladestand bekannt": "Ladestand", "Ladeenergie angeben": "Ladeenergie" };

    // "12°C" and "12 kWh" become "12 °C" and "12 kWh" with a no-break space.
    function normalizeUnits(node) {
        const value = node.nodeValue;
        if (!/[\d–—](?: ?(?:°C|%)| (?:€|k?Wh?|ct))/.test(value) || !node.parentElement || node.parentElement.closest(SKIP_TEXT)) return;
        const spaced = value
            .replace(/([\d–—]) ?(?=(?:°C|%)(?![\w%]))/g, "$1\u00a0")
            .replace(/([\d–—]) (?=(?:€|k?Wh?|ct)(?![\wäöüß]))/g, "$1\u00a0");
        if (spaced !== value) node.nodeValue = spaced;
    }

    // ISO dates are written out, and short brackets no longer break at a hyphen.
    function normalizeText() {
        const walker = document.createTreeWalker(document.querySelector("main") || document.body, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            normalizeUnits(node);
            const value = node.nodeValue;
            if (!/[(]|20\d\d-\d\d-\d\d/.test(value) || node.parentElement.closest(SKIP_TEXT)) continue;
            const readable = value
                .replace(/\b(20\d\d)-(\d\d)-(\d\d)\b(?!T)/g, ["$3", "$2", "$1"].join(dateSeparator))
                .replace(/\([^()\n]{2,26}\)/g, (bracket) => bracket
                    .trim()
                    .replace(/[ \t]+/g, "\u00a0")
                    .replace(/-/g, "\u2011")
                    .replace(/\u2060?([–—])\u2060?/g, "\u2060$1\u2060"));
            if (readable !== value) node.nodeValue = readable;
        }
    }

    function removeHeadingEmoji() {
        for (const heading of document.querySelectorAll("main :is(.chart-title, summary), .page-energy :is(.chart-header > span, h3)")) {
            const node = [...heading.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.nodeValue.trim());
            const plain = node && node.nodeValue.replace(LEADING_EMOJI, "");
            if (plain && plain !== node.nodeValue) node.nodeValue = plain;
        }
    }

    function removeRepeatedGreeting() {
        for (const card of document.querySelectorAll(".page-home .hubble-card")) {
            const greeting = card.querySelector(".hubble-heading .chart-title")?.textContent.trim().match(GREETING);
            if (!greeting) continue;
            for (const paragraph of card.querySelectorAll(".hubble-lead, .hubble-answer p")) {
                const content = paragraph.textContent.trim();
                const repeated = content.match(GREETING);
                if (repeated?.[1].toLowerCase() !== greeting[1].toLowerCase()) continue;
                const rest = content.slice(repeated[0].length);
                if (rest) paragraph.textContent = rest[0].toUpperCase() + rest.slice(1);
            }
        }
    }

    // The finance tiles carry the unit in the label ("kWh Bezug"); Neon shows it behind the value.
    function moveUnitsBehindValues() {
        for (const value of document.querySelectorAll(".page-energy .eb-item > .eb-value")) {
            const label = value.parentElement.querySelector(".eb-label");
            const content = value.textContent.trim();
            const labelled = label && /^(kWh|€)\s+(.+)$/.exec(label.textContent.trim());
            const hasUnit = /[a-z€%]$/i.test(content);
            if (/\d/.test(content) && !hasUnit) {
                setAttribute(value, "data-neon-unit", labelled ? labelled[1] : value.getAttribute("data-neon-unit") || "kWh");
            } else if (!labelled && hasUnit) {
                value.removeAttribute("data-neon-unit");
            }
            if (!label) continue;
            const name = (labelled ? labelled[2] : label.textContent.trim()).replace("Verbrauch im Zeitraum", "Verbrauch");
            const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
            if (capitalized !== label.textContent.trim()) label.textContent = capitalized;
        }
        for (const value of document.querySelectorAll(".chart-card .annual-kpi-value")) {
            const title = value.closest(".chart-card").querySelector(".chart-title");
            const plainNumber = /^[\d.,]+$/.test(value.textContent.trim());
            if (plainNumber && title && /\(kWh\)/.test(title.textContent)) setAttribute(value, "data-neon-unit", "kWh");
            else value.removeAttribute("data-neon-unit");
        }
    }

    // Consistent icons, and the weekday where the hourly list reaches the next day.
    function labelWeatherHours() {
        let previousHour = null;
        let day = new Date();
        for (const entry of document.querySelectorAll(".eai-weather-hour")) {
            const icon = entry.querySelector("i");
            const time = entry.querySelector("time");
            const hour = time ? parseInt(time.textContent, 10) : NaN;
            const condition = icon ? icon.parentElement.textContent.replace(icon.textContent, "").trim() : "";
            if (WEATHER_ICONS[condition] && icon.textContent !== WEATHER_ICONS[condition]) icon.textContent = WEATHER_ICONS[condition];
            if (condition) setAttribute(icon.parentElement, "title", condition);
            if (Number.isNaN(hour)) continue;
            const nextDay = previousHour === null ? hour < day.getHours() - 2 : hour < previousHour;
            if (nextDay) {
                day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
                setAttribute(time, "data-neon-day", day.toLocaleDateString(numberLocale, { weekday: "short" }));
            } else {
                time.removeAttribute("data-neon-day");
            }
            previousHour = hour;
        }
    }

    function shortenLabels() {
        for (const button of document.querySelectorAll(".mobility-demand-modes button")) {
            const label = button.textContent.trim();
            if (!SHORT_LABELS[label]) continue;
            button.title = label;
            button.setAttribute("aria-label", label);
            button.textContent = SHORT_LABELS[label];
        }
        for (const button of document.querySelectorAll(".statistics-downloads > .button")) {
            const label = button.textContent.trim();
            const short = label.replace(/ als (?=CSV|ZIP)/, " ");
            if (short === label) continue;
            button.title = `${label} herunterladen`;
            button.setAttribute("aria-label", button.title);
            button.textContent = short;
        }
        for (const note of document.querySelectorAll(".energy-autarky > .eb-sub:last-child")) {
            if (/^deines Stroms kam/.test(note.textContent.trim())) note.textContent = "aus eigener Solaranlage";
        }
        for (const value of document.querySelectorAll(".foresight-learn-kpis .foresight-kpi-text")) {
            const match = !value.firstElementChild && /^(\d+) (Restfehler)$/.exec(value.textContent.trim());
            if (!match) continue;
            const unit = document.createElement("small");
            unit.textContent = `\u00a0${match[2]}`;
            value.replaceChildren(match[1], unit);
        }
    }

    /* ---------- Charts ---------- */

    const YEAR_COLORS = ["#a9b8cf", "#29d8ff", "#b78cff", "#ff9d47"];
    const SERIES_COLORS = [
        [/^(niederschlag|regen|precipitation|rain|opady)/i, "#29d8ff"],
        [/einspeisung|feed-in|grid export/i, "#3dffa2"],
        [/netzbezug|zählerbezug|^netz\b|^(aus (dem )?netz)|grid import/i, "#ff5c8a"],
        [/^(hausverbrauch|bedarf|verbrauch|consumption|house consumption)/i, "#29d8ff"],
        [/^(pv-ertrag|solarertrag|pv yield|solar yield)/i, "#ffc933"],
        [/^(konservativ|conservative|p10)/i, "#ff9d47"],
        [/^(prognose|forecast|sfml)$/i, "#29d8ff"],
        [/^(ist(wert)?|actual)$/i, "#ffc933"],
    ];
    const chartState = new WeakMap(); // chart -> { setOption, original, phone }
    const isPhone = () => window.innerWidth <= PHONE_WIDTH;
    const asList = (value) => [].concat(value || []);
    const mapAxis = (axis, change) => (Array.isArray(axis) ? axis.map(change) : axis && change(axis, 0));

    function parseColor(color) {
        if (typeof color !== "string") return null;
        if (/^#[0-9a-f]{6}$/i.test(color)) return [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16)).concat(1);
        const match = color.match(/^rgba?\(([^)]+)\)$/i);
        return match ? match[1].split(",").map(Number).concat(1).slice(0, 4) : null;
    }

    const sameColor = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

    function isBright(color) {
        const rgb = parseColor(color);
        return Boolean(rgb) && 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] > 140;
    }

    // Replaces one colour everywhere in a style object, keeping transparency and gradients.
    function replaceColor(style, from, to) {
        if (typeof style === "string") {
            const rgb = parseColor(style);
            if (!rgb || !sameColor(rgb, from)) return style;
            return rgb[3] === 1 ? to : `rgba(${parseColor(to).slice(0, 3).join(",")},${rgb[3]})`;
        }
        if (Array.isArray(style)) return style.map((entry) => replaceColor(entry, from, to));
        if (!style || typeof style !== "object") return style;
        return Object.fromEntries(Object.entries(style).map(([key, value]) => [key, replaceColor(value, from, to)]));
    }

    function treemapLabels(series) {
        const data = (series.data || []).map((entry) => ({
            ...entry,
            label: { ...entry.label, color: isBright(entry.itemStyle?.color) ? "#07090f" : "#ffffff" },
        }));
        return { data };
    }

    // Returns one patch (or null) per series.
    function seriesPatches(seriesList) {
        const years = seriesList.map((series) => series?.name).filter((name) => /^20\d\d$/.test(name)).sort().reverse();
        return seriesList.map((series) => {
            if (!series) return null;
            if (series.type === "treemap") return treemapLabels(series);
            const name = String(series.name || "");
            const age = years.indexOf(name);
            const target = age === 0 ? "#ffc933"
                : age > 0 ? YEAR_COLORS[(age - 1) % YEAR_COLORS.length]
                    : SERIES_COLORS.find(([pattern]) => pattern.test(name))?.[1];
            const current = target && parseColor(series.itemStyle?.color || series.lineStyle?.color);
            if (!current || sameColor(current, parseColor(target))) return null;
            const patch = {};
            for (const key of ["itemStyle", "lineStyle", "areaStyle"]) {
                if (series[key]) patch[key] = replaceColor(series[key], current, target);
            }
            if ((series.data || []).some((entry) => entry?.itemStyle)) {
                patch.data = series.data.map((entry) => (entry?.itemStyle
                    ? { ...entry, itemStyle: replaceColor(entry.itemStyle, current, target) }
                    : entry));
            }
            return patch;
        });
    }

    function shortDate(value) {
        return String(value)
            .replace(/^\d{4}-(\d\d)-(\d\d)$/, locale === "en" ? "$2/$1" : "$2.$1.")
            .replace(/^(\d{4})-(\d\d)$/, `$2${dateSeparator}$1`);
    }

    function axisLabelPatches(chart, option) {
        const dom = chart.getDom();
        const x = { hideOverlap: true };
        let y = null;
        if (dom.matches(".comparison-chart-target")) {
            y = { formatter: (value) => formatNumber(value, 1) };
        } else if (dom.matches(".statistics-chart")) {
            x.formatter = shortDate;
        } else if (option.yAxis && asList(option.yAxis).every((axis) => axis?.type === "value" && !axis.axisLabel?.formatter)) {
            y = { formatter: (value) => formatNumber(value, 3) };
        }
        return { x, y };
    }

    function applyNeonStyle(chart, option) {
        if (!option || !Array.isArray(option.series)) return option;
        const { x, y } = axisLabelPatches(chart, option);
        const withLabels = (patch) => (axis) => (axis ? { ...axis, axisLabel: { ...axis.axisLabel, ...patch } } : axis);
        const styled = { ...option };
        if (option.xAxis) styled.xAxis = mapAxis(option.xAxis, withLabels(x));
        if (option.yAxis && y) styled.yAxis = mapAxis(option.yAxis, withLabels(y));
        const patches = seriesPatches(option.series);
        if (patches.some(Boolean)) styled.series = option.series.map((series, index) => ({ ...series, ...patches[index] }));
        return styled;
    }

    // On phones the plot uses the full width and the legend gets as many rows as it needs.
    function applyPhoneLayout(chart, state, option) {
        if (!option?.grid || Array.isArray(option.grid) || Array.isArray(option.legend)) return option;
        const legend = option.legend && option.legend.show !== false && option.legend.orient !== "vertical" ? option.legend : null;
        state.original = { grid: { ...option.grid } };
        if (legend) {
            state.original.legend = {
                left: legend.left ?? null, right: legend.right ?? null,
                itemWidth: legend.itemWidth ?? 25, itemGap: legend.itemGap ?? 10,
            };
        }
        if (!isPhone()) return option;

        const legendBelow = Boolean(legend) && legend.bottom != null && legend.top == null;
        const hasControls = [...asList(option.dataZoom), ...asList(option.visualMap)]
            .some((control) => control && control.show !== false && control.type !== "inside");
        const edgeToEdge = asList(option.xAxis).some((axis) => axis?.boundaryGap === false);
        const grid = { ...option.grid, left: 4, right: edgeToEdge ? 20 : 10 };
        const result = { ...option, grid };
        if (option.yAxis) {
            result.yAxis = mapAxis(option.yAxis, (axis, index) => (axis?.name
                ? { ...axis, nameTextStyle: { ...axis.nameTextStyle, align: axis.position || (index ? "right" : "left") } }
                : axis));
        }
        if (!legendBelow && !hasControls) grid.bottom = 4;
        if (!legend) return result;

        const names = legend.data || asList(option.series).map((series) => series?.name).filter(Boolean);
        const formatName = typeof legend.formatter === "function" ? legend.formatter : (name) => name;
        const context = document.createElement("canvas").getContext("2d");
        context.font = `${legend.textStyle?.fontSize || 12}px sans-serif`;
        const width = names.reduce((sum, entry) => sum + context.measureText(String(formatName(entry.name || entry))).width + 31, -10);
        const rows = Math.max(1, Math.ceil(width / Math.max(200, chart.getWidth())));
        if (legendBelow) {
            if (!hasControls) grid.bottom = 10 + rows * 22;
            result.legend = { ...legend, left: 0, right: null, itemWidth: 16, itemGap: 10 };
        } else {
            const namedAxis = asList(option.yAxis).some((axis) => axis?.name);
            grid.top = 12 + rows * 22 + (rows > 1 || namedAxis ? 18 : 0);
            result.legend = { ...legend, left: 0, right: 0, itemWidth: 16, itemGap: 10 };
        }
        return result;
    }

    function adoptChart(chart) {
        const state = { setOption: chart.setOption, original: null, phone: null };
        chartState.set(chart, state);
        chart.setOption = function (option, ...rest) {
            return state.setOption.call(this, applyPhoneLayout(chart, state, applyNeonStyle(chart, option)), ...rest);
        };
        // The chart may have been drawn before Neon saw it.
        const drawn = chart.getOption();
        if (drawn?.series) {
            const styled = applyNeonStyle(chart, drawn);
            const patches = seriesPatches(drawn.series).map((patch) => patch || {});
            const labels = (axes) => asList(axes).map((axis) => ({ axisLabel: axis.axisLabel }));
            state.setOption.call(chart, { series: patches, xAxis: labels(styled.xAxis), yAxis: labels(styled.yAxis) });
        }
        return state;
    }

    // Switches a drawn chart between phone and wide layout, for example after rotating the device.
    function relayoutChart(chart, state, option) {
        const phone = isPhone();
        if (state.phone === phone) return;
        if (option.grid?.length !== 1) {
            state.phone = phone;
            return;
        }
        if (phone) {
            const layout = applyPhoneLayout(chart, state, { ...option, grid: option.grid[0], legend: option.legend?.[0] });
            const patch = { grid: layout.grid };
            if (layout.legend) patch.legend = layout.legend;
            if (Array.isArray(layout.yAxis)) patch.yAxis = layout.yAxis.map((axis) => ({ nameTextStyle: axis.nameTextStyle }));
            state.setOption.call(chart, patch);
        } else if (state.phone && state.original) {
            state.setOption.call(chart, state.original);
        }
        state.phone = phone;
    }

    function styleCharts() {
        if (!window.echarts?.getInstanceByDom) return;
        for (const element of document.querySelectorAll("main [_echarts_instance_]")) {
            const chart = window.echarts.getInstanceByDom(element);
            if (!chart) continue;
            if (element.clientHeight > 20 && Math.abs(chart.getHeight() - element.clientHeight) > 2) chart.resize();
            const state = chartState.get(chart) || adoptChart(chart);
            const option = chart.getOption();
            if (!option) continue;
            // Charts that only show a "no data" text do not need their full height.
            const hasMessage = asList(option.graphic)
                .some((graphic) => asList(graphic.elements || graphic).some((entry) => entry?.type === "text"));
            const hasData = (option.series || []).some((series) => (series.data || []).length);
            toggleAttribute(element, "data-neon-empty-chart", hasMessage && !hasData);
            relayoutChart(chart, state, option);
        }
    }

    /* ---------- Start ---------- */

    const STEPS = [
        addDetailsToggle, removeRepeatedGreeting, normalizeText, removeHeadingEmoji, shortenLabels, makeGuidesCollapsible,
        addFormToggles, moveUnitsBehindValues, labelWeatherHours, markTiles, markDetails, styleCharts,
    ];
    const errors = new Map();
    let started = false;
    let scanPending = false;

    // Every step is independent. One that keeps failing is switched off, the page itself keeps working.
    function scan() {
        scanPending = false;
        for (const step of STEPS) {
            const count = errors.get(step) || 0;
            if (count >= MAX_STEP_ERRORS) continue;
            try {
                step();
                errors.set(step, 0);
            } catch (error) {
                errors.set(step, count + 1);
                if (count + 1 === MAX_STEP_ERRORS) console.warn(`[SFML] Neon step ${step.name} disabled`, error);
            }
        }
    }

    function handleMutations(mutations) {
        for (const mutation of mutations) {
            if (mutation.type === "characterData") normalizeUnits(mutation.target);
            for (const node of mutation.addedNodes) {
                if (node.nodeType === Node.TEXT_NODE) normalizeUnits(node);
            }
        }
        if (scanPending) return;
        scanPending = true;
        setTimeout(scan, SCAN_DELAY_MS);
    }

    function start() {
        if (started) return;
        started = true;
        if (localStorage.getItem(DETAILS_KEY) === "off") root.setAttribute("data-neon-details", "off");
        new MutationObserver(handleMutations).observe(document.body, { childList: true, characterData: true, subtree: true });
        // Catches chart changes, which do not alter the DOM.
        setInterval(() => {
            if (!document.hidden) scan();
        }, SCAN_INTERVAL_MS);
        scan();
        window.SfmlNeonLandscape?.start();
    }

    window.SfmlNeon = { start };
})();
