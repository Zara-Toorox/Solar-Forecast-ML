const {
    createApp,
    ref,
    reactive,
    computed,
    onMounted,
    onUnmounted,
    watch,
    nextTick,
} = Vue;

window.sfmlDevState = reactive({
    active: false,
    expires_at: null,
    install_hash: "",
    loaded: false,
});

const SPOCK_QUOTES = [
    "Insufficient facts always invite danger.",
    "Highly illogical.",
    "Fascinating.",
    "Logic is the beginning of wisdom, not the end.",
];

function spockQuote(now = new Date()) {
    const start = Date.UTC(now.getFullYear(), 0, 0);
    const day = Math.floor((now.getTime() - start) / 86400000);
    const index = ((day % SPOCK_QUOTES.length) + SPOCK_QUOTES.length) % SPOCK_QUOTES.length;
    return SPOCK_QUOTES[index];
}

const ICON_PATHS = {
    report: "M5 3h10l4 4v14H5zM14 3v5h5M8 16l3-4 2 2 3-4M8 18h8",
    home: "M3 11.5 12 4l9 7.5M5.5 10v10h13V10M9.5 20v-6h5v6",
    solar: "M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
    weather: "M17.5 19H7a5 5 0 1 1 1.8-9.67A6 6 0 0 1 20 12a3.5 3.5 0 0 1-2.5 7ZM8 5l1-2M4.5 7.5 2-1M3 12H1",
    energy: "M13 2 4.5 13H11l-1 9 8.5-11H12l1-9Z",
    inverter: "M3 7h18v12H3zM7 7V4h10v3M8 13h3M13 13h3M12 13v3",
    heatpump: "M4 7h10v10H4zM14 10h4l2 2v5h-6M7 10h4M7 13h4M6 20h2M16 20h2",
    heating: "M6 3v18M10 3v18M14 3v18M18 3v18M4 7h16M4 17h16",
    mobility: "M5 15h14l-1.5-5h-11L5 15Zm2-5 2-4h6l2 4M7 15v3M17 15v3M8 18h.01M16 18h.01M20 9h2v5M22 9V6",
    charge: "M7 7V3M17 7V3M5 7h14v4a7 7 0 0 1-7 7v3M8 21h8",
    settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.38.2.73.32 1.1.4h.5v4h-.09A1.7 1.7 0 0 0 19.4 15Z",
    help: "M9.1 9a3 3 0 1 1 5.8 1.05c-.42 1.08-1.35 1.45-2.05 2.05-.5.43-.85.92-.85 1.9M12 18h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z",
    bug: "M9 3l1.5 2.2M15 3l-1.5 2.2M12 6.5a4.5 4.5 0 0 1 4.5 4.5v4a4.5 4.5 0 0 1-9 0v-4A4.5 4.5 0 0 1 12 6.5ZM12 8v11M7.5 12H4M20 12h-3.5M7.8 16.5 4.5 18.5M16.2 16.5l3.3 2M8 9 5 7.5M16 9l3-1.5",
    license: "M5 6h14v14H5zM8 6V4h8v2M8 11h8M8 15h5",
    menu: "M4 6h16M4 12h16M4 18h16",
    close: "m6 6 12 12M18 6 6 18",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    sun: "M12 3v2M12 19v2M3 12h2M19 12h2M5.64 5.64l1.42 1.42M16.94 16.94l1.42 1.42M5.64 18.36l1.42-1.42M16.94 7.06l1.42-1.42M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
    moon: "M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5a8.5 8.5 0 1 0 12 12Z",
    monitor: "M4 4h16v12H4zM8 20h8M12 16v4",
    refresh: "M20 11a8 8 0 1 0-2.34 5.66M20 4v7h-7",
    quality: "M4 19V9M10 19V5M16 19v-7M22 19V3M2 19h22",
    play: "m8 5 11 7-11 7V5Z",
    pause: "M9 5v14M15 5v14",
    restart: "M4 4v6h6M5.5 15a7 7 0 1 0 1-7.5L4 10",
    target: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-6a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-4h.01",
    mark: "M12 3.25v3.15M12 17.6v3.15M3.25 12h3.15M17.6 12h3.15M12 8.15a3.85 3.85 0 1 0 .01 0M12 4.7a7.3 7.3 0 1 0 .01 0",
    calendar: "M6 2v4M18 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z",
    trophy: "M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4ZM7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4",
    trend: "m3 17 6-6 4 4 8-9M17 6h4v4",
    layers: "m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16.5l9 5 9-5",
    pylon: "M12 2 6.5 22M12 2l5.5 20M4 7h16M6 12h12M9.2 7l5.6 5M14.8 7l-5.6 5M8 17h8M4 22h16",
};

const UiIcon = {
    props: {
        name: { type: String, required: true },
        size: { type: Number, default: 20 },
    },
    computed: {
        path() {
            return ICON_PATHS[this.name] || ICON_PATHS.more;
        },
    },
    template: `
        <svg class="ui-icon" :width="size" :height="size" viewBox="0 0 24 24"
             fill="none" stroke="currentColor" stroke-width="1.8"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="path"></path>
        </svg>
    `,
};

const COPY = {
    de: {
        product: "Hubble",
        brand: "SFML Stats",
        brandHint: "Hubble · lokal",
        devUntil: "gültig bis {date}",
        devSubline: "DEV-Mode: alle Fakten, ungefiltert. Deuten nur mit Sachkenntnis.",
        sections: { overview: "Übersicht", solar: "Solar", forecast: "Prognose & Wetter", costs: "Energie & Kosten", control: "Steuerung", system: "System" },
        mobile: { dashboard: "Start", home: "Übersicht", solar: "Solar", energy: "Energie" },
        pages: {
            dashboard: ["Tagesübersicht", "Heute auf einen Blick: Ertrag, Prognose, Verbrauch"],
            tablet: ["Tablet-Modus", "Vollbild-Anzeigen für ein Wand-Tablet"],
            tomorrow: ["Solar-Tag", "Abgeschlossene Tage und dein Eigenanteil"],
            shadow_year: ["Solar-Anlage", "Verschattung, Reif und Schnee je Modulgruppe übers Jahr"],
            foresight: ["Attention AI", "Transformer-Layer in deiner SFML-Prognose"],
            home: ["Energiefluss live", "PV, Haus, Akku und Netz in Echtzeit"],
            solar: ["PV-Ertrag", "Ertrag, Modelle, Abweichungen und Schatten"],
            weather: ["Solar-Wetter", "Aktuelle Wetterlage und ihr Einfluss auf den Ertrag"],
            energy: ["Finanzen", "Bezug, Einspeisung, Verbraucher, Amortisation"],
            sinv: ["Wechselrichter", "Live: MPPT, Netz, Akku"],
            gpm: ["Strompreise", "Tarif und Preisverlauf"],
            smart_charging: ["Smart Charging", "Ladeentscheidung, Preise und Batterieziel"],
            hybrid_forecast: ["Prognose-Modus", "Welche Prognose gilt und wie sie eingestellt ist"],
            ems: ["Energiemanager", "Akku laden, Verbraucher schalten, Empfehlungen"],
            settings: ["Systemstatus", "Konfiguration, Sensoren und Datenqualität"],
            corrections: ["Korrektur-Manager", "Tageswerte prüfen und berichtigen"],
            statistics: ["Auswertungen", "Kennzahlen für frei wählbare Zeiträume"],
            energy_report: ["Energie-Report", "Jahre vergleichen, Monate auswerten und Messwerte prüfen"],
            grid_live: ["Stromnetz live", "Netzampel, CO₂, Strommix, Import und Export"],
            quality: ["Prognosegenauigkeit", "Wie gut die Prognose trifft, im Verlauf"],
            weather_energy: ["Wetter & Energie", "Bedingungen, Prognose und Ertrag gemeinsam analysieren"],
            eai: ["Wärmepumpe", "Verbrauch, Betrieb, Effizienz und Gebäudeverhalten"],
            heating: ["Raumklima", "Räume, Thermostate, Abwesenheit"],
            mobility: ["E-Auto & Wallbox", "Laden nach PV, Preis und Abfahrtszeit"],
            eai_weather: ["Wetter / Klima", "Vorhersage für deinen Standort, Historie, Rekorde, Warnungen"],
            support: ["Fehler melden", "Direkter Kanal zum Entwickler – mit Log-Auszug, ohne persönliche Daten"],
        },
        status: { live: "Aktuell", stale: "Veraltet", offline: "Nicht erreichbar", loading: "Verbinden" },
        theme: { label: "Darstellung", auto: "Automatisch", light: "Hell", dark: "Dunkel" },
        updated: "Aktualisiert",
        navigation: "Navigation",
        skip: "Zum Inhalt springen",
        retry: "Erneut laden",
        unavailableTitle: "Datenverbindung unterbrochen",
        unavailableText: "Die zuletzt geladenen Werte bleiben sichtbar. Neue Daten werden automatisch abgerufen, sobald das Backend wieder erreichbar ist.",
        more: "Mehr",
        help: "Hilfe",
        licenseLabel: "Lizenz",
        license: { demo: "Demo", locked: "🔒 Premium", partial: "Teils Premium" },
    },
    en: {
        product: "Hubble",
        brand: "SFML Stats",
        brandHint: "Hubble · local",
        devUntil: "valid until {date}",
        devSubline: "DEV mode: every fact, unfiltered. Interpret only with expertise.",
        sections: { overview: "Overview", solar: "Solar", forecast: "Forecast & weather", costs: "Energy & costs", control: "Control", system: "System" },
        mobile: { dashboard: "Start", home: "Overview", solar: "Solar", energy: "Energy" },
        pages: {
            dashboard: ["Daily overview", "Today at a glance: yield, forecast, consumption"],
            tablet: ["Tablet mode", "Full-screen displays for a wall tablet"],
            tomorrow: ["Solar day", "Completed days and your own share"],
            shadow_year: ["Solar system", "Shade, frost and snow per panel group over the year"],
            foresight: ["Attention AI", "Transformer layer inside your SFML forecast"],
            home: ["Live energy flow", "PV, home, battery and grid in real time"],
            solar: ["PV yield", "Yield, models, deviations and shading"],
            weather: ["Solar weather", "Current weather and its effect on yield"],
            energy: ["Finances", "Import, feed-in, consumers, payback"],
            sinv: ["Inverter", "Live: MPPT, grid, battery"],
            gpm: ["Electricity prices", "Tariff and price curve"],
            smart_charging: ["Smart Charging", "Charge decision, prices and battery target"],
            hybrid_forecast: ["Forecast mode", "Which forecast applies and how it is set"],
            ems: ["Energy manager", "Charge battery, switch loads, recommendations"],
            settings: ["System Status", "Configuration, sensors and data quality"],
            corrections: ["Correction manager", "Check and correct daily values"],
            statistics: ["Reports", "Key figures for any period you choose"],
            energy_report: ["Energy report", "Compare years, explore monthly totals and review readings"],
            grid_live: ["Grid live", "Traffic light, CO₂, power mix, imports and exports"],
            quality: ["Forecast accuracy", "How well the forecast hits, over time"],
            weather_energy: ["Weather & Energy", "Analyse conditions, forecast and yield together"],
            eai: ["Heat Pump", "Consumption, operation, efficiency and building response"],
            heating: ["Room climate", "Rooms, thermostats, absence"],
            mobility: ["EV & wallbox", "Charging by PV, price and departure time"],
            eai_weather: ["Weather / climate", "Forecast for your location, history, records, warnings"],
            support: ["Report a defect", "Direct channel to the developer – with log excerpt, without personal data"],
        },
        status: { live: "Current", stale: "Stale", offline: "Unavailable", loading: "Connecting" },
        theme: { label: "Appearance", auto: "Automatic", light: "Light", dark: "Dark" },
        updated: "Updated",
        navigation: "Navigation",
        skip: "Skip to content",
        retry: "Retry",
        unavailableTitle: "Data connection interrupted",
        unavailableText: "The last loaded values remain visible. New data will be fetched automatically when the backend is available again.",
        more: "More",
        help: "Help",
        licenseLabel: "License",
        license: { demo: "Demo", locked: "🔒 Premium", partial: "Partly premium" },
    },
    pl: {
        product: "Hubble",
        brand: "SFML Stats",
        brandHint: "Hubble · lokalnie",
        devUntil: "ważny do {date}",
        devSubline: "Tryb DEV: wszystkie fakty, bez filtra. Interpretuj tylko ze znajomością rzeczy.",
        sections: { overview: "Przegląd", solar: "Fotowoltaika", forecast: "Prognoza i pogoda", costs: "Energia i koszty", control: "Sterowanie", system: "System" },
        mobile: { dashboard: "Start", home: "Przegląd", solar: "Solar", energy: "Energia" },
        pages: {
            dashboard: ["Przegląd dnia", "Dziś w skrócie: uzysk, prognoza, zużycie"],
            tablet: ["Tryb tabletu", "Widoki pełnoekranowe dla tabletu ściennego"],
            tomorrow: ["Dzień solarny", "Zakończone dni i własny udział"],
            shadow_year: ["Instalacja PV", "Cień, szron i śnieg dla grup modułów w ciągu roku"],
            foresight: ["Attention AI", "Warstwa transformera w twojej prognozie SFML"],
            home: ["Przepływ energii na żywo", "PV, dom, akumulator i sieć w czasie rzeczywistym"],
            solar: ["Uzysk PV", "Produkcja, modele, odchylenia i cień"],
            weather: ["Pogoda solarna", "Aktualna pogoda i jej wpływ na uzysk"],
            energy: ["Finanse", "Pobór, oddawanie, odbiorniki, amortyzacja"],
            sinv: ["Falownik", "Na żywo: MPPT, sieć, akumulator"],
            gpm: ["Ceny energii", "Taryfa i przebieg cen"],
            smart_charging: ["Smart Charging", "Decyzja ładowania, ceny i cel baterii"],
            hybrid_forecast: ["Tryb prognozy", "Która prognoza obowiązuje i jak jest ustawiona"],
            ems: ["Menedżer energii", "Ładowanie akumulatora, przełączanie odbiorników, zalecenia"],
            settings: ["Stan systemu", "Konfiguracja, czujniki i jakość danych"],
            corrections: ["Menedżer korekt", "Sprawdzanie i korekta wartości dziennych"],
            statistics: ["Raporty", "Wskaźniki dla dowolnie wybranego okresu"],
            energy_report: ["Raport energii", "Porównaj lata, podsumuj miesiące i sprawdź odczyty"],
            grid_live: ["Sieć na żywo", "Sygnał, CO₂, miks energii, import i eksport"],
            quality: ["Dokładność prognozy", "Jak trafna jest prognoza w czasie"],
            weather_energy: ["Pogoda i energia", "Wspólna analiza warunków, prognozy i uzysku"],
            eai: ["Pompa ciepła", "Zużycie, praca, efektywność i reakcja budynku"],
            heating: ["Klimat w pomieszczeniach", "Pomieszczenia, termostaty, nieobecność"],
            mobility: ["Auto elektryczne i wallbox", "Ładowanie wg PV, ceny i godziny wyjazdu"],
            eai_weather: ["Pogoda / klimat", "Prognoza dla twojej lokalizacji, historia, rekordy, ostrzeżenia"],
            support: ["Zgłoś błąd", "Bezpośredni kanał do dewelopera – z fragmentem logu, bez danych osobowych"],
        },
        status: { live: "Aktualne", stale: "Nieaktualne", offline: "Niedostępne", loading: "Łączenie" },
        theme: { label: "Wygląd", auto: "Automatyczny", light: "Jasny", dark: "Ciemny" },
        updated: "Aktualizacja",
        navigation: "Nawigacja",
        skip: "Przejdź do treści",
        retry: "Ponów",
        unavailableTitle: "Przerwane połączenie z danymi",
        unavailableText: "Ostatnie wartości pozostają widoczne. Nowe dane zostaną pobrane automatycznie po przywróceniu backendu.",
        more: "Więcej",
        help: "Pomoc",
        licenseLabel: "Licencja",
        license: { demo: "Demo", locked: "🔒 Premium", partial: "Częściowo premium" },
    },
};

const PUBLIC_PAGE_SUBTITLES = {
    de: {
        solar: "Ertrag, Abweichungen und Schatten",
    },
    en: {
        solar: "Yield, deviations and shading",
    },
    pl: {
        solar: "Produkcja, odchylenia i cień",
    },
};

function installModernChartDefaults() {
    if (!window.echarts || window.echarts.__sfmlModernDefaults) return;

    const originalInit = window.echarts.init.bind(window.echarts);
    const chartRefreshers = new Set();
    const semanticSeries = [
        {
            terms: ["actual", "ist", "gemessen", "ertrag"],
            colorToken: "--chart-actual",
            fallback: "#ffca7a",
            lineType: "solid",
            symbol: "circle",
        },
        {
            terms: ["final", "finale prognose", "prediction"],
            colorToken: "--chart-forecast",
            fallback: "#8cb9dc",
            lineType: "solid",
            symbol: "roundRect",
        },
        {
            terms: ["physics", "physik", "rule based", "regelbasiert"],
            colorToken: "--chart-hybrid",
            fallback: "#c88e66",
            lineType: "dashed",
            symbol: "triangle",
        },
        {
            terms: ["hubble", "ki", " ai", "lstm", "ridge"],
            colorToken: "--chart-series-ai",
            fallback: "#8cb9dc",
            lineType: "dotted",
            symbol: "diamond",
        },
        {
            terms: ["p10", "konservativ", "conservative"],
            colorToken: "--chart-series-conservative",
            fallback: "#c88e66",
            lineType: "dashed",
            symbol: "emptyCircle",
        },
        {
            terms: ["reforecast", "neu-prognose"],
            colorToken: "--danger",
            fallback: "#e58a76",
            lineType: "dotted",
            symbol: "pin",
        },
    ];

    function token(name, fallback) {
        const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        return value || fallback;
    }

    function findSemanticStyle(name) {
        const normalized = ` ${String(name || "").toLowerCase()} `;
        const entry = semanticSeries.find((candidate) => (
            candidate.terms.some((term) => normalized.includes(term))
        ));
        return entry ? { ...entry, color: token(entry.colorToken, entry.fallback) } : undefined;
    }

    function normalizeChartOption(option) {
        if (!option || typeof option !== "object") return option;

        const textPrimary = token("--text-primary", "#f5eee3");
        const textSecondary = token("--text-secondary", "#b5c4ce");
        const border = token("--border-default", "rgba(145, 169, 187, 0.19)");
        const grid = token("--chart-grid", "rgba(145, 169, 187, 0.13)");
        const surface = token("--bg-card", "#0f1c29");

        option.animationDuration = 280;
        option.animationDurationUpdate = 180;
        option.color = [
            token("--solar", "#ffca7a"),
            token("--steel", "#8cb9dc"),
            token("--copper", "#c88e66"),
            token("--success", "#8fcaa6"),
            token("--accent", "#64bdf5"),
            token("--warning", "#e9a94b"),
            token("--danger", "#e58a76"),
        ];
        option.textStyle = { ...option.textStyle, color: textSecondary };
        option.aria = { ...option.aria, enabled: true };

        const grids = Array.isArray(option.grid) ? option.grid : option.grid ? [option.grid] : [];
        grids.forEach((grid) => {
            grid.containLabel = true;
        });

        if (option.legend) {
            option.legend = {
                ...option.legend,
                textStyle: { ...option.legend.textStyle, color: textSecondary },
            };
        }

        if (option.tooltip) {
            option.tooltip = {
                ...option.tooltip,
                backgroundColor: surface,
                borderColor: border,
                textStyle: { ...option.tooltip.textStyle, color: textPrimary },
                extraCssText: "border-radius:12px;box-shadow:0 14px 34px rgba(0,0,0,.22);",
            };
        }

        ["xAxis", "yAxis"].forEach((axisName) => {
            const axes = Array.isArray(option[axisName])
                ? option[axisName]
                : option[axisName]
                    ? [option[axisName]]
                    : [];
            axes.forEach((axis) => {
                axis.axisLabel = { ...axis.axisLabel, color: textSecondary };
                axis.nameTextStyle = { ...axis.nameTextStyle, color: textSecondary };
                axis.axisLine = {
                    ...axis.axisLine,
                    lineStyle: { ...axis.axisLine?.lineStyle, color: border },
                };
                axis.splitLine = {
                    ...axis.splitLine,
                    lineStyle: { ...axis.splitLine?.lineStyle, color: grid },
                };
            });
        });

        if (Array.isArray(option.series)) {
            option.series.forEach((series) => {
                const semantic = findSemanticStyle(series.name);
                if (!semantic) return;
                const explicitItemColor = series.itemStyle?.color;
                const explicitLineColor = series.lineStyle?.color;
                series.itemStyle = {
                    ...series.itemStyle,
                    color: explicitItemColor ?? semantic.color,
                };
                series.lineStyle = {
                    ...series.lineStyle,
                    color: explicitLineColor ?? semantic.color,
                    type: semantic.lineType,
                };
                series.symbol = semantic.symbol;
                series.symbolSize = Math.max(Number(series.symbolSize) || 0, 6);
            });
        }

        return option;
    }

    window.echarts.init = function modernChartInit(...args) {
        const chart = originalInit(...args);
        const originalSetOption = chart.setOption.bind(chart);
        chart.setOption = (option, ...setOptionArgs) => (
            originalSetOption(normalizeChartOption(option), ...setOptionArgs)
        );
        const refreshTheme = () => {
            if (chart.isDisposed?.()) {
                chartRefreshers.delete(refreshTheme);
                return;
            }
            // A chart still waiting for its data has no option yet; only resize it.
            let current = null;
            try {
                current = chart.getOption();
            } catch (_error) {
                current = null;
            }
            if (current) {
                originalSetOption(
                    normalizeChartOption(current),
                    { notMerge: false, lazyUpdate: true, silent: true }
                );
            }
            chart.resize();
        };
        chartRefreshers.add(refreshTheme);
        if (typeof chart.dispose === "function") {
            const dispose = chart.dispose.bind(chart);
            chart.dispose = () => {
                chartRefreshers.delete(refreshTheme);
                dispose();
            };
        }
        return chart;
    };
    window.addEventListener("sfml-modern-themechange", () => {
        requestAnimationFrame(() => chartRefreshers.forEach((refresh) => {
            // One failing chart must not stop the others from being refreshed.
            try {
                refresh();
            } catch (error) {
                console.warn("[SFML] chart theme refresh failed", error);
            }
        }));
    });
    window.echarts.__sfmlModernDefaults = true;
}

const ModernApp = {
    components: { UiIcon },
    template: `
        <div class="modern-app" :class="{
            'drawer-open': drawerOpen,
            'nav-collapsed': navCollapsed && currentPage !== 'dashboard',
            'orbit-mode': currentPage === 'dashboard',
            'premium-mode': currentPage === 'eai',
            'dev-mode': devActive,
        }">
            <a class="skip-link" href="#main-content">{{ copy.skip }}</a>

            <div v-if="drawerOpen" class="drawer-backdrop" @click="closeDrawer" aria-hidden="true"></div>

            <aside class="sidebar" :class="{ open: drawerOpen }" :aria-label="copy.navigation">
                <div class="brand-row">
                    <div class="brand-mark" aria-hidden="true"><img class="brand-logo" src="/api/sfml_stats/static/modern/assets/brand-logo-stats.png" alt="" width="36" height="36"></div>
                    <div class="brand-copy">
                        <strong>{{ copy.brand }}</strong>
                        <span>{{ copy.brandHint }}</span>
                    </div>
                    <button class="icon-button drawer-close" type="button" :aria-label="copy.navigation"
                            @click="closeDrawer">
                        <ui-icon name="close"></ui-icon>
                    </button>
                </div>

                <nav class="primary-nav">
                    <div v-for="section in navigation" :key="section.id" class="nav-section">
                        <div class="nav-section-label">{{ copy.sections[section.id] }}</div>
                        <template v-for="item in section.items" :key="item.id">
                            <button type="button"
                                    class="nav-item" :class="{ active: currentPage === item.id, 'premium-item': item.license, disabled: item.admin && !isAdmin }"
                                    :aria-current="currentPage === item.id ? 'page' : null"
                                    :title="item.admin && !isAdmin ? 'Nur Administrator' : undefined"
                                    @click="navigate(item.id)">
                                <ui-icon :name="item.icon"></ui-icon>
                                <span>{{ pageCopy(item.id)[0] }}</span>
                                <small v-if="item.admin && !isAdmin">Nur Admin</small>
                                <small v-else-if="item.license && !premiumCorrections">{{ copy.license[item.license] }}</small>
                            </button>
                        </template>
                    </div>
                </nav>

                <div class="sidebar-footer">
                    <div v-if="devActive" class="dev-tag" role="status" :title="devHint">
                        <strong>🖖 DEV</strong>
                        <span v-if="devUntilLabel">{{ devUntilLabel }}</span>
                        <span class="sr-only">{{ devHint }}</span>
                    </div>
                    <a class="nav-item sidebar-help-link" :href="handbookUrl"
                       target="_blank" rel="noopener noreferrer">
                        <ui-icon name="help"></ui-icon>
                        <span>{{ copy.help }}</span>
                    </a>
                    <button type="button" class="nav-item sidebar-help-link"
                            :class="{ active: currentPage === 'support' }"
                            :aria-current="currentPage === 'support' ? 'page' : null"
                            @click="navigate('support')">
                        <ui-icon name="bug"></ui-icon>
                        <span>{{ pageCopy('support')[0] }}</span>
                    </button>
                    <a class="nav-item sidebar-help-link" href="https://ko-fi.com/s/8bc3808d22"
                       target="_blank" rel="noopener noreferrer">
                        <ui-icon name="license"></ui-icon>
                        <span>{{ copy.licenseLabel }}</span>
                    </a>
                    <div class="connection-card" :class="connectionState">
                        <span class="connection-dot" aria-hidden="true"></span>
                        <div>
                            <strong>{{ copy.status[connectionState] }}</strong>
                            <span v-if="lastUpdated">{{ copy.updated }} {{ updatedTime }}</span>
                        </div>
                    </div>
                </div>
            </aside>

            <div class="app-column">
                <header class="topbar">
                    <div class="topbar-title">
                        <button class="icon-button menu-button" type="button" :aria-label="copy.navigation"
                                :aria-expanded="String(drawerOpen || (!navCollapsed && currentPage !== 'dashboard'))"
                                @click="toggleNavigation">
                            <ui-icon name="menu"></ui-icon>
                        </button>
                        <div>
                            <div class="eyebrow">{{ copy.product }}</div>
                            <h1>{{ currentPageCopy[0] }}</h1>
                            <p>{{ currentPageCopy[1] }}</p>
                        </div>
                    </div>

                    <div class="topbar-actions">
                        <div v-if="currentPage !== 'dashboard'"
                             class="live-metrics" aria-label="Live status">
                            <div v-if="liveData.solar_power != null" class="live-metric">
                                <span>PV</span><strong>{{ formatPower(liveData.solar_power) }}</strong>
                            </div>
                            <div v-if="liveData.battery_soc != null" class="live-metric">
                                <span>SoC</span><strong>{{ $n(liveData.battery_soc, 0) }}%</strong>
                            </div>
                            <div v-if="liveData.total_price != null" class="live-metric">
                                <span>Preis</span><strong>{{ formatPrice(liveData.total_price) }}</strong>
                            </div>
                        </div>

                        <div class="theme-control" :aria-label="copy.theme.label">
                            <button v-for="option in themeOptions" :key="option.id" type="button"
                                    :class="{ active: themeMode === option.id }"
                                    :aria-label="copy.theme[option.id]"
                                    :title="copy.theme[option.id]"
                                    @click="setThemeMode(option.id)">
                                <ui-icon :name="option.icon" :size="17"></ui-icon>
                            </button>
                        </div>
                    </div>
                </header>

                <div v-if="connectionState === 'offline' && hasLoaded" class="system-banner error-banner" role="alert">
                    <div>
                        <strong>{{ copy.unavailableTitle }}</strong>
                        <span>{{ copy.unavailableText }}</span>
                    </div>
                    <button type="button" class="button secondary" @click="fetchData(true)">
                        <ui-icon name="refresh" :size="17"></ui-icon>
                        {{ copy.retry }}
                    </button>
                </div>

                <main id="main-content" class="modern-content" tabindex="-1">
                    <div v-if="currentPage !== 'dashboard' && !hasLoaded"
                         class="sr-only" role="status" aria-live="polite">
                        <span class="loading-indicator" aria-hidden="true"></span>
                        <strong>{{ copy.status.loading }}</strong>
                    </div>
                    <transition name="modern-page" mode="out-in">
                        <div :key="currentPage" class="modern-page-frame">
                            <component :is="currentPageComponent"
                                       :live-data="liveData"
                                       :config="appConfig"
                                       :initial-section="currentDetail"
                                       @navigate="navigate"
                                       @mode-change="handleDashboardMode"
                                       @change-theme="handlePageTheme" />
                            <modern-intelligence-overview
                                v-if="currentPage === 'home' && devActive"
                                @navigate="navigate" />
                            <modern-forecast-guide
                                v-if="currentPage === 'home' && !devActive" />
                        </div>
                    </transition>
                </main>
            </div>

            <nav class="mobile-nav-modern" :aria-label="copy.navigation">
                <button v-for="item in mobileNavigation" :key="item.id" type="button"
                        :class="{ active: currentPage === item.id }"
                        :aria-current="currentPage === item.id ? 'page' : null"
                        @click="item.id === 'more' ? drawerOpen = true : navigate(item.id)">
                    <ui-icon :name="item.icon"></ui-icon>
                    <span>{{ item.id === 'more' ? copy.more : copy.mobile[item.id] }}</span>
                </button>
            </nav>

            <div class="sr-only" aria-live="polite">
                {{ copy.status[connectionState] }}
            </div>
        </div>
    `,
    setup() {
        const locale = window.SFMLI18n?.current || "en";
        const copy = COPY[locale] || COPY.en;
        const handbookUrl = locale === "de"
            ? "https://www.solarforecastml.com/de/"
            : "https://www.solarforecastml.com/en/";
        const currentPage = ref("home");
        const currentDetail = ref("");
        const dashboardMode = ref("loading");
        const premiumCorrections = ref(false);
        const drawerOpen = ref(false);
        const navCollapsed = ref(readNavCollapsed());
        const hasLoaded = ref(false);
        const requestPending = ref(false);
        const connectionState = ref("loading");
        const lastUpdated = ref(null);
        const themeMode = ref(localStorage.getItem("sfml-stats-modern-theme") || "auto");
        const systemDark = ref(window.matchMedia("(prefers-color-scheme: dark)").matches);

        const liveData = reactive({
            total_price: null,
            battery_soc: null,
            solar_power: null,
            home_consumption: null,
            solar_to_house: 0,
            solar_to_battery: 0,
            battery_to_house: 0,
            grid_to_house: 0,
            grid_export: 0,
        });

        const appConfig = reactive({
            theme: "dark",
            themeMode: themeMode.value,
            country: "DE",
        });

        const navigationDefinition = [
            {
                id: "overview",
                items: [
                    { id: "home", icon: "home" },
                    { id: "dashboard", icon: "solar", license: "demo" },
                    { id: "tablet", icon: "monitor" },
                ],
            },
            {
                id: "solar",
                items: [
                    { id: "solar", icon: "solar" },
                    { id: "tomorrow", icon: "play", license: "demo" },
                    { id: "shadow_year", icon: "calendar", license: "demo" },
                    { id: "sinv", icon: "inverter", license: "partial" },
                ],
            },
            {
                id: "forecast",
                items: [
                    { id: "quality", icon: "quality" },
                    { id: "hybrid_forecast", icon: "trend" },
                    { id: "foresight", icon: "layers", license: "demo" },
                    { id: "weather", icon: "weather" },
                    { id: "eai_weather", icon: "weather", license: "demo" },
                ],
            },
            {
                id: "costs",
                items: [
                    { id: "energy", icon: "energy" },
                    { id: "gpm", icon: "energy" },
                    { id: "grid_live", icon: "pylon", license: "locked" },
                    { id: "statistics", icon: "quality", license: "locked" },
                    { id: "energy_report", icon: "report", license: "demo" },
                ],
            },
            {
                id: "control",
                items: [
                    { id: "ems", icon: "energy", license: "demo", admin: true },
                    { id: "eai", icon: "heatpump", license: "demo", feature: "heat_pump" },
                    { id: "heating", icon: "heating", license: "locked", admin: true, feature: "heating" },
                    { id: "mobility", icon: "mobility", license: "demo", feature: "wallbox" },
                ],
            },
            {
                id: "system",
                items: [
                    { id: "corrections", icon: "settings", license: "locked" },
                    { id: "settings", icon: "settings" },
                ],
            },
        ];
        const heatingFeatureEnabled = ref(false);
        const sinvFeatureEnabled = ref(false);
        const foresightFeatureEnabled = ref(false);
        const navigation = computed(() => navigationDefinition.map((section) => ({
            ...section,
            items: section.items.filter((item) => {
                if (item.id === "heating") return heatingFeatureEnabled.value;
                if (item.id === "sinv") return sinvFeatureEnabled.value;
                if (item.id === "foresight") return foresightFeatureEnabled.value;
                return true;
            }),
        })));
        const isAdmin = computed(() => {
            try {
                if (window.parent === window || window.top !== window.parent) return true;
                const user = window.parent.document.querySelector("home-assistant")?.hass?.user;
                if (!user) return true;
                return user.is_admin === true;
            } catch (_error) {
                return true;
            }
        });

        const mobileNavigation = [
            { id: "home", icon: "home" },
            { id: "solar", icon: "solar" },
            { id: "energy", icon: "energy" },
            { id: "more", icon: "more" },
        ];

        const themeOptions = [
            { id: "auto", icon: "monitor" },
            { id: "light", icon: "sun" },
            { id: "dark", icon: "moon" },
        ];

        const pages = {
            dashboard: window.PremiumDashboardPage,
            home: window.HomePage,
            solar: window.SolarPage,
            quality: window.ModernQualityPage,
            weather: window.ModernWeatherPage,
            energy: window.EnergyPage,
            sinv: window.SinvPage,
            gpm: window.GPMPage,
            tomorrow: window.TomorrowPage,
            shadow_year: window.ShadowYearPage,
            foresight: window.ForesightPage,
            eai: window.ModernEAIPage,
            heating: window.HeatingPage,
            mobility: window.ModernMobilityPage,
            eai_weather: window.ModernEAIWeatherPage,
            smart_charging: window.SmartChargingPage,
            hybrid_forecast: window.HybridForecastPage,
            ems: window.ModernEMSPage,
            corrections: window.ModernCorrectionsPage,
            statistics: window.ModernStatisticsPage,
            energy_report: window.EnergyReportPage,
            grid_live: window.GridLivePage,
            settings: window.SettingsPage,
            tablet: window.TabletModesPage,
            support: window.ModernSupportPage,
        };

        const currentPageComponent = computed(() => pages[currentPage.value] || pages.home);
        const currentPageCopy = computed(() => pageCopy(currentPage.value));
        const updatedTime = computed(() => {
            if (!lastUpdated.value) return "";
            return new Intl.DateTimeFormat(locale, {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
            }).format(lastUpdated.value);
        });

        function pageCopy(page) {
            const pair = copy.pages[page] || copy.pages.home;
            if (window.sfmlDevState.active === true) return pair;
            const subtitle = PUBLIC_PAGE_SUBTITLES[locale]?.[page];
            return subtitle ? [pair[0], subtitle] : pair;
        }

        function formatPower(value) {
            const watts = Number(value);
            if (!Number.isFinite(watts)) return "–";
            return Math.abs(watts) >= 1000
                ? `${window.SFMLI18n.formatNumber(watts / 1000, 1)} kW`
                : `${window.SFMLI18n.formatNumber(watts, 0)} W`;
        }

        function formatPrice(value) {
            const price = Number(value);
            if (!Number.isFinite(price)) return "–";
            return `${window.SFMLI18n.formatNumber(price, 2)} ct`;
        }

        function resolveTheme() {
            return themeMode.value === "auto"
                ? (systemDark.value ? "dark" : "light")
                : themeMode.value;
        }

        function applyTheme() {
            const resolved = resolveTheme();
            appConfig.theme = resolved;
            appConfig.themeMode = themeMode.value;
            document.documentElement.setAttribute("data-theme", resolved);
            document.documentElement.setAttribute("data-theme-mode", themeMode.value);
            requestAnimationFrame(() => {
                window.dispatchEvent(new Event("sfml-modern-themechange"));
                window.dispatchEvent(new Event("resize"));
            });
        }

        function setThemeMode(mode) {
            if (!["auto", "light", "dark"].includes(mode)) return;
            themeMode.value = mode;
            localStorage.setItem("sfml-stats-modern-theme", mode);
            applyTheme();
        }

        function handlePageTheme(theme) {
            setThemeMode(theme === "light" ? "light" : "dark");
        }

        function handleDashboardMode(mode) {
            dashboardMode.value = [
                "loading",
                "live",
                "mock",
                "degraded",
                "unavailable",
            ].includes(mode)
                ? mode
                : "unavailable";
            syncShellPolling();
        }

        const weatherTabs = ["now", "overview", "story", "impact", "compare"];
        const weatherEnergyTabs = ["overview", "story", "impact", "compare"];

        function weatherHash(tab) {
            return tab === "now" ? "weather" : `weather/${tab}`;
        }

        function canonicalWeatherTab(page, detail) {
            if (page === "weather_energy") {
                if (!detail) return "overview";
                return weatherEnergyTabs.includes(detail) ? detail : "now";
            }
            if (page === "weather") {
                if (!detail || detail === "now") return "now";
                return weatherTabs.includes(detail) ? detail : "now";
            }
            return null;
        }

        function navigate(page, detail = "") {
            if (page === "energy_report" && !detail) detail = "comparison";
            if (page === "smart_charging") {
                page = "ems";
                detail = "akku";
            }
            const weatherTab = canonicalWeatherTab(page, detail);
            if (weatherTab) {
                page = "weather";
                detail = weatherTab === "now" ? "" : weatherTab;
            }
            if (!pages[page]) return;
            if (page === "dashboard") dashboardMode.value = "loading";
            currentPage.value = page;
            currentDetail.value = page === "weather" ? (detail || "now") : (detail || "");
            window.location.hash = detail ? `${page}/${detail}` : page;
            drawerOpen.value = false;
            document.title = `${pageCopy(page)[0]} · ${copy.product}`;
            nextTick(() => document.getElementById("main-content")?.focus({ preventScroll: true }));
        }

        function handleHashChange() {
            const [hashPage, hashDetail = ""] = window.location.hash.slice(1).split("/");
            const weatherTab = canonicalWeatherTab(hashPage, hashDetail);
            if (weatherTab) {
                const next = weatherHash(weatherTab);
                const current = hashDetail ? `${hashPage}/${hashDetail}` : hashPage;
                if (current !== next) {
                    window.location.hash = next;
                    return;
                }
            }
            if (hashPage === "loads" || hashPage === "smart_charging") {
                // Smart loads and Smart Charging live in tabs of the EMS page
                window.location.hash = hashPage === "loads" ? "ems/loads" : "ems/akku";
                return;
            }
            const page = pages[hashPage] ? hashPage : "home";
            if (page === "dashboard" && currentPage.value !== "dashboard") {
                dashboardMode.value = "loading";
            }
            currentPage.value = page;
            if (page === "weather") {
                currentDetail.value = weatherTab || "now";
            } else if (page === "corrections") {
                currentDetail.value = window.location.hash.slice("#corrections/".length);
            } else if (page === "energy_report") {
                currentDetail.value = hashDetail || "comparison";
            } else {
                currentDetail.value = ["quality", "tomorrow"].includes(page) ? hashDetail : "";
            }
            document.title = `${pageCopy(page)[0]} · ${copy.product}`;
        }

        function closeDrawer() {
            drawerOpen.value = false;
        }

        function readNavCollapsed() {
            try {
                return localStorage.getItem("sfml-stats-modern-nav-collapsed") === "1";
            } catch (_error) {
                return false;
            }
        }

        // Desktop pages pin or unpin the sidebar; the cockpit and narrow screens keep the overlay drawer.
        function toggleNavigation() {
            const docked = window.matchMedia("(min-width: 961px)").matches;
            if (!docked || currentPage.value === "dashboard") {
                drawerOpen.value = true;
                return;
            }
            navCollapsed.value = !navCollapsed.value;
            try {
                localStorage.setItem("sfml-stats-modern-nav-collapsed", navCollapsed.value ? "1" : "0");
            } catch (_error) {
                // Storage can be blocked; the toggle still works for this session.
            }
        }

        function handleKeydown(event) {
            if (event.key === "Escape") closeDrawer();
        }

        async function loadPremiumCapabilities() {
            try {
                const dashboardResponse = await SFMLApi.fetch(
                    "/api/sfml_stats/modern/premium-dashboard",
                    { forceRefresh: true, ttl: 0 }
                );
                premiumCorrections.value = dashboardResponse?.data?.premium?.licensed === true;
                handleHashChange();
            } catch (_error) {
                premiumCorrections.value = false;
            }
        }

        async function fetchData(forceRefresh = false) {
            if (currentPage.value === "dashboard") {
                return;
            }
            if (requestPending.value) return;
            requestPending.value = true;
            try {
                const options = forceRefresh ? { forceRefresh: true } : {};
                const [prices, energyFlow] = await Promise.all([
                    SFMLApi.fetch("/api/sfml_stats/gpm_prices", options),
                    SFMLApi.fetch("/api/sfml_stats/energy_flow", options),
                ]);
                if (currentPage.value === "dashboard") {
                    return;
                }

                const flows = energyFlow?.flows || {};
                const battery = energyFlow?.battery || {};
                const home = energyFlow?.home || {};
                liveData.total_price = prices?.total_price ?? null;
                liveData.battery_soc = battery.soc ?? null;
                liveData.solar_power = flows.solar_power ?? 0;
                liveData.home_consumption = home.consumption ?? 0;
                liveData.solar_to_house = flows.solar_to_house ?? 0;
                liveData.solar_to_battery = flows.solar_to_battery ?? 0;
                liveData.battery_to_house = flows.battery_to_house ?? 0;
                const withheldFlows = Array.isArray(flows.withheld) ? flows.withheld : [];
                liveData.grid_to_house = withheldFlows.includes("grid_to_house") ? null : flows.grid_to_house ?? 0;
                liveData.grid_export = withheldFlows.includes("house_to_grid") ? flows.house_to_grid ?? null : flows.house_to_grid ?? 0;
                lastUpdated.value = new Date();
                connectionState.value = "live";
            } catch (error) {
                console.error("[SFML Stats] Dashboard data request failed", error);
                connectionState.value = "offline";
            } finally {
                if (currentPage.value !== "dashboard") {
                    hasLoaded.value = true;
                }
                requestPending.value = false;
            }
        }

        let pollTimer = null;
        let freshnessTimer = null;
        function clearShellData() {
            Object.assign(liveData, {
                total_price: null,
                battery_soc: null,
                solar_power: null,
                home_consumption: null,
                solar_to_house: null,
                solar_to_battery: null,
                battery_to_house: null,
                grid_to_house: null,
                grid_export: null,
            });
            lastUpdated.value = null;
            connectionState.value = "loading";
            hasLoaded.value = false;
        }

        function stopShellPolling(clearData = false) {
            window.clearInterval(pollTimer);
            window.clearInterval(freshnessTimer);
            pollTimer = null;
            freshnessTimer = null;
            if (clearData) clearShellData();
        }

        function startShellPolling() {
            if (pollTimer !== null) return;
            fetchData();
            pollTimer = window.setInterval(() => { if (!document.hidden) fetchData(); }, 10000);
            freshnessTimer = window.setInterval(() => {
                if (
                    !document.hidden
                    && connectionState.value === "live"
                    && lastUpdated.value
                    && Date.now() - lastUpdated.value.getTime() > 30000
                ) {
                    connectionState.value = "stale";
                }
            }, 5000);
        }

        function syncShellPolling() {
            if (currentPage.value === "dashboard") {
                stopShellPolling(true);
            } else {
                startShellPolling();
            }
        }

        document.addEventListener("visibilitychange", () => {
            if (!document.hidden && pollTimer !== null) fetchData();
        });

        const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");
        const handleColorScheme = (event) => {
            systemDark.value = event.matches;
            if (themeMode.value === "auto") applyTheme();
        };

        async function loadHeatingFeature() {
            try {
                const payload = await SFMLApi.fetch("/api/sfml_stats/heating/status", { authenticated: true });
                const body = payload && payload.data ? payload.data : payload;
                heatingFeatureEnabled.value = body?.feature_enabled === true;
            } catch (_error) {
                heatingFeatureEnabled.value = false;
            }
        }

        async function loadSinvFeature() {
            try {
                const payload = await SFMLApi.fetch("/api/sfml_stats/sinv/status", { authenticated: true });
                const body = payload && payload.data ? payload.data : payload;
                sinvFeatureEnabled.value = body?.feature_enabled === true;
            } catch (_error) {
                sinvFeatureEnabled.value = false;
            }
        }

        async function loadForesightFeature() {
            try {
                const payload = await SFMLApi.fetch("/api/sfml_stats/foresight/status", { authenticated: true });
                const body = payload && payload.data ? payload.data : payload;
                foresightFeatureEnabled.value = body?.feature_enabled === true;
            } catch (_error) {
                foresightFeatureEnabled.value = false;
            }
        }

        const devActive = computed(() => window.sfmlDevState.active === true);
        const devHint = computed(() => `${spockQuote()} — ${copy.devSubline}`);
        const devUntilLabel = computed(() => {
            const raw = window.sfmlDevState.expires_at;
            if (!raw) return "";
            const parsed = new Date(raw);
            if (Number.isNaN(parsed.getTime())) return "";
            const formatted = new Intl.DateTimeFormat(locale, {
                dateStyle: "medium",
                timeStyle: "short",
            }).format(parsed);
            return copy.devUntil.replace("{date}", formatted);
        });

        async function loadDevMode() {
            await SFMLApi.ensureDevMode(true);
        }

        onMounted(() => {
            applyTheme();
            loadDevMode();
            loadHeatingFeature();
            loadSinvFeature();
            loadForesightFeature();
            handleHashChange();
            window.addEventListener("hashchange", handleHashChange);
            window.addEventListener("keydown", handleKeydown);
            colorScheme.addEventListener("change", handleColorScheme);
            syncShellPolling();
            loadPremiumCapabilities();
        });

        onUnmounted(() => {
            window.removeEventListener("hashchange", handleHashChange);
            window.removeEventListener("keydown", handleKeydown);
            colorScheme.removeEventListener("change", handleColorScheme);
            stopShellPolling();
        });

        watch(currentPage, () => {
            window.scrollTo({ top: 0, behavior: "auto" });
            syncShellPolling();
        });

        return {
            copy,
            handbookUrl,
            currentPage,
            currentDetail,
            dashboardMode,
            currentPageCopy,
            currentPageComponent,
            navigation,
            isAdmin,
            premiumCorrections,
            mobileNavigation,
            themeOptions,
            themeMode,
            drawerOpen,
            navCollapsed,
            hasLoaded,
            connectionState,
            lastUpdated,
            updatedTime,
            liveData,
            appConfig,
            pageCopy,
            formatPower,
            formatPrice,
            navigate,
            closeDrawer,
            toggleNavigation,
            setThemeMode,
            handlePageTheme,
            handleDashboardMode,
            fetchData,
            devActive,
            devHint,
            devUntilLabel,
        };
    },
};

installModernChartDefaults();
const sfmlStatsModernApp = createApp(ModernApp);
sfmlStatsModernApp.component("ui-icon", UiIcon);
sfmlStatsModernApp.component("hubble-say", {
    props: { tone: { type: String, default: "idle" }, headline: { type: String, default: "" }, detail: { type: String, default: "" } },
    template: `
        <div class="hubble-say-row">
            <div class="hubble-say-avatar" aria-hidden="true">
                <img class="hubble-say-persona" src="/api/sfml_stats/static/modern/assets/hubble-persona-portrait.jpg" alt="" width="108" height="108" loading="lazy" decoding="async">
            </div>
            <div class="hubble-say-bubble" role="status" aria-live="polite">
                <div class="hubble-say-headline"><span class="hubble-say-dot" :class="tone"></span>{{ headline }}</div>
                <div v-if="detail" class="hubble-say-text">{{ detail }}</div>
            </div>
        </div>`,
});
sfmlStatsModernApp.component("modern-page-guide", window.ModernPageGuide);
sfmlStatsModernApp.component("loads-panel", window.LoadsPage);
sfmlStatsModernApp.component("sfml-tab-intro", window.SfmlTabIntro);
sfmlStatsModernApp.component("smart-charging-panel", window.SmartChargingPage);
sfmlStatsModernApp.component("modern-forecast-guide", window.ModernForecastGuide);
sfmlStatsModernApp.component("modern-intelligence-overview", window.ModernIntelligenceOverview);
sfmlStatsModernApp.config.globalProperties.$t = window.SFMLI18n?.t || ((key) => key);
sfmlStatsModernApp.config.globalProperties.$n = window.SFMLI18n?.formatNumber || ((value) => String(value ?? "–"));
sfmlStatsModernApp.mount("#app");
