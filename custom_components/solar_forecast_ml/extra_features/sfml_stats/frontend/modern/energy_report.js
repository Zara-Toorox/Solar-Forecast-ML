(() => {
    "use strict";

    const sections = ["comparison", "month", "charging", "plant", "review"];
    const copy = {
        comparison: ["Jahresvergleich", "Year comparison", "Porównanie lat"],
        month: ["Monatsbericht", "Monthly report", "Raport miesięczny"],
        charging: ["Ladebericht", "Charging report", "Raport ładowania"],
        plant: ["Anlagen-Check", "System check", "Kontrola instalacji"],
        review: ["Zu prüfen", "To review", "Do sprawdzenia"],
        report: ["Energie-Report", "Energy report", "Raport energii"],
        intro: ["Wie läuft dein Energiejahr?", "How is your energy year going?", "Jak wygląda Twój rok energetyczny?"],
        detail: ["Vergleiche zwei Jahre, sieh dir einzelne Tage an oder prüfe auffällige Messwerte.",
            "Compare two years, explore individual days or review unusual readings.",
            "Porównaj dwa lata, zobacz bilans dnia lub sprawdź nietypowe odczyty."],
        demo: ["Beispieldaten", "Sample data", "Dane przykładowe"],
        demoText: ["Mit einer Lizenz siehst du deine eigenen Messwerte.", "A licence lets you see your own readings.",
            "Z licencją zobaczysz własne odczyty."],
        licence: ["Zur Lizenz", "View licence", "Zobacz licencję"],
        loading: ["Bericht wird geladen …", "Loading report …", "Wczytywanie raportu …"],
        failed: ["Der Bericht konnte nicht geladen werden.", "Could not load the report.", "Nie udało się wczytać raportu."],
        retry: ["Erneut versuchen", "Try again", "Spróbuj ponownie"],
        missing: ["Für diesen Zeitraum fehlen Messwerte.", "No readings are available for this period.", "Brak odczytów za ten okres."],
        incomplete: ["Unvollständig", "Incomplete", "Niepełne dane"],
        days: ["Tage", "Days", "Dni"],
        date: ["Datum", "Date", "Data"],
        period: ["Zeitraum", "Period", "Okres"],
        year: ["Jahr", "Year", "Rok"],
        earlier: ["Vorheriger Monat", "Previous month", "Poprzedni miesiąc"],
        later: ["Nächster Monat", "Next month", "Następny miesiąc"],
        compare: ["Vergleichsjahr", "Comparison year", "Rok porównawczy"],
        prior: ["Vorjahresmonat", "Same month last year", "Ten sam miesiąc rok wcześniej"],
        selectMonth: ["Monat", "Month", "Miesiąc"],
        source: ["Quelle", "Source", "Źródło"],
        change: ["Differenz", "Difference", "Różnica"],
        metric: ["Kennzahl", "Metric", "Wskaźnik"],
        solar_yield_kwh: ["PV-Ertrag", "PV yield", "Uzysk PV"],
        home_consumption_kwh: ["Hausverbrauch", "Home consumption", "Zużycie w domu"],
        grid_import_kwh: ["Netzbezug", "Grid import", "Pobór z sieci"],
        grid_export_kwh: ["Einspeisung", "Feed-in", "Oddawanie do sieci"],
        solar_to_house_kwh: ["PV ins Haus", "PV to home", "Z PV do domu"],
        solar_to_battery_kwh: ["PV in den Akku", "PV to battery", "Z PV do akumulatora"],
        battery_to_house_kwh: ["Akku ins Haus", "Battery to home", "Z akumulatora do domu"],
        grid_to_battery_kwh: ["Netz in den Akku", "Grid to battery", "Z sieci do akumulatora"],
        battery_to_grid_kwh: ["Akku ins Netz", "Battery to grid", "Z akumulatora do sieci"],
        grid_to_house_kwh: ["Netz ins Haus", "Grid to home", "Z sieci do domu"],
        consumer_heatpump_kwh: ["Wärmepumpe", "Heat pump", "Pompa ciepła"],
        consumer_heatingrod_kwh: ["Heizstab", "Heating rod", "Grzałka"],
        consumer_wallbox_kwh: ["Wallbox", "Wallbox", "Wallbox"],
        demo_dishwasher: ["Geschirrspüler", "Dishwasher", "Zmywarka"],
        demo_dryer: ["Trockner", "Tumble dryer", "Suszarka"],
        demo_server: ["Heimserver", "Home server", "Serwer domowy"],
        demo_fridge: ["Kühlschrank", "Fridge", "Lodówka"],
        autarky_percent: ["Autarkie", "Self-sufficiency", "Autarkia"],
        self_consumption_percent: ["Eigenverbrauch", "Self-consumption", "Autokonsumpcja"],
        import_cost_eur: ["Netzbezugskosten", "Grid import costs", "Koszt poboru z sieci"],
        base_fee_eur: ["Grundpreis", "Standing charge", "Opłata stała"],
        feed_in_revenue_eur: ["Einspeisevergütung", "Feed-in revenue", "Przychód z oddawania do sieci"],
        savings_eur: ["Ersparnis", "Savings", "Oszczędności"],
        net_benefit_eur: ["Nettonutzen", "Net benefit", "Korzyść netto"],
        partial_import_cost_eur: ["Bekannte Bezugskosten", "Known import costs", "Znany koszt poboru"],
        unpriced_import_kwh: ["Bezug ohne Preis", "Unpriced import", "Pobór bez ceny"],
        avg_price_ct: ["Ø Netzpreis", "Avg. grid price", "Śr. cena sieciowa"],
        race: ["Jahresrennen", "Year-to-date race", "Wyścig lat"],
        replay: ["Noch einmal abspielen", "Play again", "Odtwórz ponownie"],
        paired: ["Gemeinsame Tage", "Matched days", "Wspólne dni"],
        cutoff: ["Stichtag", "Cut-off", "Data porównania"],
        ahead: ["Bis zum {date} lag der Wert für „{metric}“ um {value} höher als im gleichen Zeitraum {other}.",
            "By {date}, {metric} was {value} higher than in the same period in {other}.",
            "Do {date} wynik w kategorii „{metric}” był o {value} wyższy niż w tym samym okresie w roku {other}."],
        behind: ["Bis zum {date} lag der Wert für „{metric}“ um {value} niedriger als im gleichen Zeitraum {other}.",
            "By {date}, {metric} was {value} lower than in the same period in {other}.",
            "Do {date} wynik w kategorii „{metric}” był o {value} niższy niż w tym samym okresie w roku {other}."],
        tied: ["Am {date} liegen beide Jahre bei „{metric}“ gleichauf.", "Both years are level for {metric} on {date}.",
            "W dniu {date} oba lata mają ten sam wynik w kategorii „{metric}”."],
        basisHint: ["Die Summen zählen nur gemeinsame Tage. Nach dem Stichtag läuft das Vergleichsjahr weiter.",
            "Totals include matched days only. The comparison year continues beyond the cut-off.",
            "Sumy obejmują tylko wspólne dni. Linia roku porównawczego biegnie dalej po dacie porównania."],
        changes: ["Was hat sich am stärksten verändert?", "What changed the most?", "Co zmieniło się najbardziej?"],
        previous_year: ["Verglichen werden die gleichen Kalendertage in {year} und {other}.",
            "This compares the same calendar days in {year} and {other}.", "Porównujemy te same dni kalendarzowe w latach {year} i {other}."],
        previous_30_days: ["Für den Jahresvergleich fehlen gemeinsame Tage. Hier siehst du die letzten 30 Tage im Vergleich zu den 30 davor.",
            "Too few days match across years. Here are the last 30 days compared with the previous 30.",
            "Za mało wspólnych dni do porównania lat. Tu widać ostatnie 30 dni w porównaniu z poprzednimi 30."],
        noPairs: ["Für einen Vergleich fehlen gemeinsame Messtage.", "There are no matching days to compare.",
            "Brak wspólnych dni pomiarowych do porównania."],
        now: ["Letzte 30 Tage", "Last 30 days", "Ostatnie 30 dni"],
        before: ["30 Tage davor", "Previous 30 days", "Poprzednie 30 dni"],
        consumers: ["Verbraucher", "Appliances", "Odbiorniki"],
        unassigned: ["Nicht zugeordnet", "Unassigned", "Nieprzypisane"],
        print: ["Drucken / als PDF", "Print / save as PDF", "Drukuj / zapisz jako PDF"],
        balance: ["Energiebilanz", "Energy balance", "Bilans energii"],
        money: ["Kosten und Erträge", "Costs and revenue", "Koszty i przychody"],
        best_day: ["Höchster Ertrag", "Highest yield", "Największy uzysk"],
        weakest_day: ["Niedrigster Ertrag", "Lowest yield", "Najmniejszy uzysk"],
        highest_consumption_day: ["Höchster Verbrauch", "Highest consumption", "Największe zużycie"],
        corrected: ["Korrigiert", "Corrected", "Skorygowano"],
        from: ["Abgegeben von", "Supplied by", "Energię przekazał(a)"],
        to: ["Geladen von", "Charged by", "Ładował(a)"],
        agreed: ["Vereinbarter Preis", "Agreed price", "Uzgodniona cena"],
        optional: ["Optional", "Optional", "Opcjonalnie"],
        priceInvalid: ["Gib eine Zahl in ct/kWh ein.", "Enter a number in ct/kWh.", "Wpisz liczbę w ct/kWh."],
        amount: ["Vereinbarter Betrag", "Agreed amount", "Uzgodniona kwota"],
        total: ["Summe", "Total", "Suma"],
        charged: ["Geladen", "Charged", "Naładowano"],
        chargeDays: ["Ladetage", "Charging days", "Dni ładowania"],
        gaps: ["Fehlende Tage", "Missing days", "Brakujące dni"],
        noCharger: ["Es ist keine Ladequelle eingerichtet.", "No charging source is configured.", "Nie skonfigurowano źródła ładowania."],
        noCharge: ["Für diesen Monat ist keine Ladung erfasst.", "No charging was recorded this month.", "W tym miesiącu nie zarejestrowano ładowania."],
        gridCost: ["Vergleichskosten zum Netzpreis", "Comparison cost at grid prices", "Koszt porównawczy według ceny sieciowej"],
        valuation: ["Der Netzpreis gilt hier für die gesamte Lademenge.", "The grid price is applied to all energy charged.",
            "Cenę sieciową zastosowano do całej energii ładowania."],
        noPrice: ["Für diese Quelle liegt kein Netzpreis vor.", "No grid price is available for this source.", "Dla tego źródła brak ceny sieciowej."],
        notice: ["PV-Anteile sind nicht enthalten. Dieser Bericht ist keine eichrechtskonforme Abrechnung.",
            "PV shares are not included. This report is not a bill compliant with metering regulations.",
            "Raport nie zawiera udziału PV i nie stanowi rozliczenia zgodnego z przepisami metrologicznymi."],
        irradiation: ["Einstrahlung", "Irradiation", "Napromienienie"],
        ratio: ["Ertrag je Einstrahlung", "Yield per unit of irradiation", "Uzysk na jednostkę napromienienia"],
        comparable: ["Vergleichbar", "Comparable", "Porównywalne"],
        excluded: ["Nicht vergleichbar", "Not comparable", "Nieporównywalne"],
        sfml: ["SFML-Stundenwerte", "SFML hourly readings", "Dane godzinowe SFML"],
        station: ["EAI-Stationshistorie", "EAI station history", "Historia stacji EAI"],
        stable: ["Der Ertrag je Einstrahlung ist stabil.", "Yield per unit of irradiation is stable.", "Uzysk na jednostkę napromienienia jest stabilny."],
        lower: ["Bei gleicher Einstrahlung fällt der Ertrag niedriger aus.", "Yield is lower for the same irradiation.",
            "Przy takim samym napromienieniu uzysk jest niższy."],
        higher: ["Bei gleicher Einstrahlung fällt der Ertrag höher aus.", "Yield is higher for the same irradiation.",
            "Przy takim samym napromienieniu uzysk jest wyższy."],
        insufficient: ["Für ein Urteil fehlen vergleichbare Monate.", "Too few months are comparable to draw a conclusion.",
            "Za mało porównywalnych miesięcy do oceny."],
        plant_changed: ["Die Anlage oder die Messung hat sich vermutlich geändert, etwa durch zusätzliche Module. Deshalb lässt sich die Leistung nicht zuverlässig beurteilen.",
            "The system or the way it is measured has probably changed, for example after adding panels. Performance cannot be assessed reliably.",
            "Prawdopodobnie zmieniła się instalacja lub sposób pomiaru, np. po dodaniu modułów. Nie można wiarygodnie ocenić wydajności."],
        median: ["Der letzte vergleichbare Monat wird mit dem Median desselben Monats früherer Jahre verglichen.",
            "The latest comparable month is measured against the median for that month in earlier years.",
            "Ostatni porównywalny miesiąc zestawiono z medianą tego samego miesiąca z wcześniejszych lat."],
        caution: ["Verschattung, Schnee und Änderungen an der Anlage können den Wert beeinflussen.",
            "Shade, snow and changes to the system can affect the result.", "Zacienienie, śnieg i zmiany w instalacji mogą wpływać na wynik."],
        trend: ["Verlauf der vergleichbaren Monate", "Trend across comparable months", "Przebieg dla porównywalnych miesięcy"],
        season: ["Saisonindex", "Seasonal index", "Wskaźnik sezonowy"],
        normal: ["100 entspricht dem üblichen Monatsniveau.", "100 represents a typical month.", "100 oznacza typowy poziom dla miesiąca."],
        months: ["Monate", "Months", "Miesiące"],
        open: ["Offen", "Open", "Otwarte"],
        confirmed: ["Bestätigt", "Confirmed", "Potwierdzone"],
        bad: ["Unplausibel", "Implausible", "Niewiarygodny odczyt"],
        ask: ["Auffällig", "Unusual", "Nietypowy odczyt"],
        clean: ["Alles im Blick. Für diesen Zeitraum ist nichts mehr offen.", "All caught up. There is nothing left to review for this period.",
            "Wszystko sprawdzone. W tym okresie nie ma już otwartych zdarzeń."],
        confirm: ["Werte sind echt", "Readings are genuine", "Odczyty są prawidłowe"],
        undo: ["Bestätigung rückgängig machen", "Undo confirmation", "Cofnij potwierdzenie"],
        correct: ["Im Korrekturassistenten öffnen", "Open in correction wizard", "Otwórz w kreatorze korekt"],
        changed: ["Die Messwerte haben sich geändert. Lade die Ereignisse neu.", "Readings have changed. Reload the events.",
            "Odczyty się zmieniły. Wczytaj zdarzenia ponownie."],
        saveFailed: ["Die Bestätigung konnte nicht gespeichert werden.", "Could not save confirmation.", "Nie udało się zapisać potwierdzenia."],
        readonly: ["Änderungen sind nur für Administratoren im Home-Assistant-Panel möglich.",
            "Only administrators in the Home Assistant panel can make changes.", "Zmiany może wprowadzać tylko administrator w panelu Home Assistant."],
        value_kwh: ["Messwert", "Reading", "Odczyt"],
        expected_kwh: ["Erwartet", "Expected", "Oczekiwano"],
        expected_max_kwh: ["Obergrenze", "Upper limit", "Górna granica"],
        suggestion_kwh: ["Vorschlag", "Suggestion", "Propozycja"],
        hours: ["Betroffene Stunden", "Affected hours", "Godziny objęte zdarzeniem"],
        implausible_hours: ["Einzelne Stundenwerte sind unplausibel und fehlen deshalb in der Auswertung.",
            "Some hourly readings are implausible and were excluded.", "Pominięto niewiarygodne odczyty godzinowe."],
        unit_wh_suspected: ["Der Wert könnte in Wh statt in kWh erfasst worden sein. Prüfe die Sensoreinheit.",
            "This may be Wh recorded as kWh. Check the sensor unit.", "Wartość mogła zostać zapisana w Wh zamiast kWh. Sprawdź jednostkę czujnika."],
        pv_above_peak: ["Der Tagesertrag überschreitet die aus der Anlagenleistung abgeleitete Grenze.",
            "Daily yield exceeds the limit based on system capacity.", "Dzienny uzysk przekracza limit wynikający z mocy instalacji."],
        grid_above_limit: ["Die Energiemenge überschreitet die konfigurierte Netzgrenze für diesen Tag.",
            "Energy exceeds the configured grid limit for this day.", "Ilość energii przekracza ustawiony limit sieci dla tego dnia."],
        outlier: ["Der Wert weicht stark von den bisherigen Messwerten ab.", "The reading differs markedly from previous readings.",
            "Odczyt znacznie odbiega od wcześniejszych wartości."],
        balance_gap: ["Die gemessenen Energieflüsse ergeben keine stimmige Bilanz.", "The measured energy flows do not balance.",
            "Zmierzone przepływy energii nie bilansują się."],
        missing_day: ["Für diesen Tag fehlt ein Tageswert. Prüfe die Aufzeichnung.", "A daily reading is missing. Check the recorded data.",
            "Brakuje odczytu dziennego. Sprawdź zapis danych."],
        flat_zero: ["Der Zähler zeigt null, obwohl andere Messwerte auf einen Energiefluss hinweisen.",
            "The meter reads zero although other readings indicate energy flow.", "Licznik wskazuje zero, choć inne odczyty świadczą o przepływie energii."],
    };

    const lang = { de: 0, en: 1, pl: 2 }[window.SFMLI18n?.current] ?? 1;
    const t = Object.fromEntries(Object.entries(copy).map(([key, values]) => [key, values[lang]]));
    const locale = window.SFMLI18n?.numberLocale || "en-GB";
    const fmt = (n, digits = 1) => Number.isFinite(n) ? window.SFMLI18n.formatNumber(n, digits) : "–";
    const signed = (n, digits) => (n > 0 ? "+" : "") + fmt(n, digits);
    const unit = (n, suffix, digits) => n == null ? "–" : fmt(n, digits) + " " + suffix;
    const autarky = row => row?.autarky_percent != null || row?.autarky_min == null ? unit(row?.autarky_percent, "%")
        : fmt(row.autarky_min) + " – " + unit(row.autarky_max, "%");
    const metricName = id => t[id?.replace("_day_", "_")] || t.metric;
    const dateFormats = new Map();
    function formatDate(iso, options = { dateStyle: "medium" }) {
        if (!iso) return "–";
        const key = JSON.stringify(options);
        if (!dateFormats.has(key)) dateFormats.set(key, new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }));
        return dateFormats.get(key).format(new Date(iso + "T12:00:00Z"));
    }
    const monthName = month => formatDate(month + "-01", { month: "long", year: "numeric" });
    const calendarMonths = Array.from({ length: 12 }, (_, i) =>
        formatDate("2024-" + String(i + 1).padStart(2, "0") + "-01", { month: "long" }));
    const balanceKeys = ["solar_to_house_kwh", "solar_to_battery_kwh", "battery_to_house_kwh", "grid_to_battery_kwh"];
    const financeKeys = ["import_cost_eur", "base_fee_eur", "feed_in_revenue_eur", "savings_eur", "net_benefit_eur", "avg_price_ct"];
    const ratioUnit = "kWh / (kWh/m²)";
    const priceKey = "sfml-stats-energy-report-price";
    const priceNumber = text => /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text.trim())
        && Number.isFinite(Number(text.replace(",", "."))) ? Number(text.replace(",", ".")) : null;

    async function read(section, params) {
        const query = new URLSearchParams(params).toString();
        const response = await SFMLApi.fetch("/api/sfml_stats/modern/energy_report/" + section + (query ? "?" + query : ""),
            { authenticated: true, ttl: 0, forceRefresh: true });
        if (!response?.success || !response.data) throw new Error("Report unavailable");
        return response.data;
    }

    function panelHass() {
        try {
            const hass = window.parent.document.querySelector("home-assistant")?.hass;
            return typeof hass?.fetchWithAuth === "function" ? hass : null;
        } catch { return null; }
    }

    const ReportPlot = {
        props: ["build", "animate", "small"],
        setup(props) {
            const host = Vue.ref(null);
            const failed = Vue.ref(false);
            let chart, observer;
            function draw(play = false) {
                try {
                    const option = props.build(host.value);
                    option.animation = play && !!props.animate;
                    chart.setOption(option, true);
                } catch { failed.value = true; }
            }
            const refresh = () => draw(false);
            let theme = document.documentElement.dataset.theme;
            function themeChanged() {
                if (theme === document.documentElement.dataset.theme) return;
                theme = document.documentElement.dataset.theme;
                refresh();
            }
            Vue.onMounted(() => {
                if (!window.echarts) { failed.value = true; return; }
                chart = window.echarts.init(host.value);
                observer = new ResizeObserver(() => {
                    // Resizing an unchanged plot would finish its initial line animation immediately.
                    if (chart.getWidth() !== host.value.clientWidth || chart.getHeight() !== host.value.clientHeight) chart.resize();
                });
                observer.observe(host.value);
                window.addEventListener("sfml-modern-themechange", themeChanged);
                draw(true);
            });
            Vue.watch(() => props.animate, refresh);
            Vue.onBeforeUnmount(() => {
                window.removeEventListener("sfml-modern-themechange", themeChanged);
                observer?.disconnect();
                chart?.dispose();
            });
            return { host, failed, t };
        },
        template: `<div v-if="failed" class="error-state" role="alert">{{ t.failed }}</div>
            <div v-else ref="host" :class="small ? 'energy-report-spark' : 'chart-container'"></div>`,
    };

    function timeline(labels, suffix, series, small = false) {
        return {
            legend: { show: false },
            tooltip: { trigger: "axis", confine: true, valueFormatter: v => unit(v, suffix, 2) },
            grid: { left: 4, right: small ? 32 : 12, top: 36, bottom: 10 },
            xAxis: { type: "category", boundaryGap: false, data: labels, axisLabel: { hideOverlap: true } },
            yAxis: { type: "value", name: suffix, nameLocation: "end", nameTextStyle: { align: "left" },
                splitNumber: small ? 2 : 5, axisLabel: { formatter: n => fmt(n, Number.isInteger(n) ? 0 : 1) } },
            series: series.map(line => ({ type: "line", connectNulls: false, showSymbol: false, ...line })),
        };
    }

    function eventPlot(event) {
        const color = window.sfmlThemeColor("--chart-actual");
        return timeline(event.series.map(day => formatDate(day.date, { day: "numeric", month: "short" })), "kWh", [{
            name: metricName(event.metric), lineStyle: { width: 2.5, color }, itemStyle: { color },
            showSymbol: true, showAllSymbol: true, symbolSize: 3,
            data: event.series.map(day => day.flagged && day.value_kwh != null
                ? { value: day.value_kwh, symbol: "diamond", symbolSize: 12, itemStyle: { color: window.sfmlThemeColor("--warning") } }
                : day.value_kwh),
        }], true);
    }

    const Reading = {
        props: ["value", "suffix", "digits", "sign"],
        setup: () => ({ fmt, signed }),
        template: `<strong>{{ (sign ? signed : fmt)(value, digits) }}<small v-if="value != null && suffix">&nbsp;{{ suffix }}</small></strong>`,
    };

    const tools = { t, fmt, signed, unit, autarky, formatDate, monthName };

    const EnergyReportPage = {
        props: ["liveData", "config", "initialSection"],
        emits: ["navigate"],
        components: { ReportPlot, Reading, EnergyMonthSheet: window.EnergyMonthSheet },
        setup(props, { emit }) {
            const { ref, computed, watch } = Vue;
            const active = computed(() => sections.includes(props.initialSection) ? props.initialSection : "comparison");
            const tabs = ref(null);
            let tabObserver;
            function revealTab() {
                const bar = tabs.value, tab = bar?.querySelector('[aria-selected="true"]');
                if (!tab) return;
                const left = tab.getBoundingClientRect().left - bar.getBoundingClientRect().left;
                if (left < 0) bar.scrollLeft += left;
                else if (left + tab.offsetWidth > bar.clientWidth) bar.scrollLeft += left + tab.offsetWidth - bar.clientWidth;
            }
            Vue.onMounted(() => {
                tabObserver = new ResizeObserver(revealTab);
                tabObserver.observe(tabs.value);
            });
            watch(active, revealTab, { flush: "post" });
            const data = ref(null), loading = ref(false), error = ref(false);
            const demo = ref(false), count = ref(null), reviewDays = ref(90);
            const measure = ref(""), replay = ref(0);
            const price = ref(""), supplier = ref(""), driver = ref("");
            const saving = ref(false), saveError = ref("");
            const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
            const printMedia = window.matchMedia("print");
            const sheet = ref(null);
            function lightSheet() { if (sheet.value) sheet.value.dataset.theme = "light"; }
            function restoreSheet() { if (sheet.value) delete sheet.value.dataset.theme; }
            const switchPrint = () => printMedia.matches ? lightSheet() : restoreSheet();
            const reduced = ref(motion.matches);
            const onMotion = () => { reduced.value = motion.matches; };
            let generation = 0, countGeneration = 0, lastParams;
            const canEdit = computed(() => !demo.value && data.value?.licensed && data.value.can_edit && !!panelHass());
            const consumerName = item => {
                if (!item) return "–";
                if (demo.value && item.id?.startsWith("demo_")) return t[item.id] || item.name;
                return item.name === item.id ? t["consumer_" + item.id + "_kwh"] || item.name : item.name;
            };

            async function load(params = {}) {
                const section = active.value, ticket = ++generation;
                if (saving.value) count.value = null;
                if (section === "review") {
                    countGeneration++;
                    count.value = null;
                    params = { days: reviewDays.value };
                }
                lastParams = params;
                loading.value = true;
                error.value = saving.value = false;
                saveError.value = "";
                data.value = null;
                try {
                    const result = await read(section, params);
                    if (ticket !== generation) return;
                    if (demo.value !== result.is_demo) {
                        supplier.value = driver.value = price.value = "";
                        count.value = null;
                    }
                    demo.value = result.is_demo;
                    data.value = result;
                    if (section === "review") count.value = result.counts.open;
                    else if (count.value == null) loadCount();
                    if (section === "charging" && !demo.value) {
                        try { price.value = localStorage.getItem(priceKey) || ""; } catch { /* Session only. */ }
                    }
                } catch {
                    if (ticket === generation) error.value = true;
                } finally {
                    if (ticket === generation) loading.value = false;
                }
            }

            async function loadCount() {
                const ticket = ++countGeneration;
                try {
                    const result = await read("review", { days: reviewDays.value });
                    if (ticket === countGeneration && demo.value === result.is_demo) count.value = result.counts.open;
                } catch { /* The review tab has its own retry action. */ }
            }

            function navigate(section) {
                if (active.value !== section) window.location.hash = "energy_report/" + section;
            }
            function tabKey(event, index) {
                const next = { ArrowRight: (index + 1) % sections.length, ArrowLeft: (index + sections.length - 1) % sections.length,
                    Home: 0, End: sections.length - 1 }[event.key];
                if (next == null) return;
                event.preventDefault();
                event.currentTarget.parentElement.children[next].focus();
                navigate(sections[next]);
            }
            watch(active, () => load(), { immediate: true });
            motion.addEventListener("change", onMotion);
            printMedia.addEventListener("change", switchPrint);
            window.addEventListener("beforeprint", lightSheet);
            window.addEventListener("afterprint", restoreSheet);
            Vue.onBeforeUnmount(() => {
                generation++;
                countGeneration++;
                tabObserver?.disconnect();
                motion.removeEventListener("change", onMotion);
                printMedia.removeEventListener("change", switchPrint);
                window.removeEventListener("beforeprint", lightSheet);
                window.removeEventListener("afterprint", restoreSheet);
            });

            const racing = computed(() => (data.value?.metrics || []).filter(m => {
                const series = data.value.race?.series[m.id];
                return series?.current.some(Number.isFinite) || series?.previous.some(Number.isFinite);
            }));
            const chosen = computed(() => racing.value.find(m => m.id === measure.value) || racing.value[0]);
            const years = computed(() => [...new Set([...(data.value.available_years || []), data.value.year, data.value.compare_year])]);
            function changeYear(year, compare) {
                if (year === compare) compare = data.value.year;
                load({ year, compare });
            }
            const sentence = computed(() => {
                const m = chosen.value, d = data.value;
                if (m?.delta == null) return t.noPairs;
                const line = m.delta === 0 ? t.tied : m.delta > 0 ? t.ahead : t.behind;
                const difference = m.delta_percent == null ? unit(Math.abs(m.delta), "kWh") : unit(Math.abs(m.delta_percent), "%");
                return line.replace("{date}", formatDate(d.cutoff)).replace("{other}", d.compare_year)
                    .replace("{metric}", metricName(m.id)).replace("{value}", difference);
            });
            const largest = computed(() => data.value.consumers?.items.find(i => i.id === data.value.consumers.largest_change));
            function racePlot(host) {
                const d = data.value, values = d.race.series[chosen.value.id];
                const labels = d.race.days.map(day => formatDate(d.year + "-" + day, { day: "numeric", month: "short" }));
                const option = timeline(labels, "kWh", ["current", "previous"].map((key, index) => {
                    const color = window.sfmlThemeColor(index ? "--grid" : "--chart-actual");
                    const line = {
                        name: String(index ? d.compare_year : d.year), data: values[key], itemStyle: { color },
                        lineStyle: { color, type: index ? "dashed" : "solid", width: index ? 2 : 2.5 },
                        animationDuration: 1600, animationEasing: "linear", z: index ? 2 : 3,
                    };
                    if (!index) {
                        line.areaStyle = { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                            { offset: 0, color: window.sfmlThemeColor("--chart-actual", 0.26) },
                            { offset: 1, color: window.sfmlThemeColor("--chart-actual", 0.01) },
                        ]) };
                        const point = d.race.days.indexOf(d.cutoff.slice(5));
                        if (point >= 0 && values.current[point] != null) {
                            line.markLine = { silent: true, symbol: "none", label: { show: false },
                                lineStyle: { color: window.sfmlThemeColor("--chart-now"), width: 1, type: "solid" },
                                data: [{ xAxis: point }] };
                            line.markPoint = { symbol: "circle", symbolSize: 10, label: { show: false },
                                data: [{ coord: [point, values.current[point]] }] };
                        }
                    }
                    return line;
                }));
                option.xAxis.axisLabel = {
                    interval: i => {
                        const step = Math.ceil(12 * 54 / Math.max(1, host.clientWidth - 60));
                        return d.race.days[i].endsWith("-01") && (Number(d.race.days[i].slice(0, 2)) - 1) % step === 0;
                    },
                    hideOverlap: true,
                    formatter: (_, i) => formatDate(d.year + "-" + d.race.days[i], { month: "short" }),
                };
                return option;
            }

            const agreed = computed(() => priceNumber(price.value));
            function setPrice(value) {
                price.value = value;
                if (demo.value || (value && agreed.value == null)) return;
                try {
                    if (value) localStorage.setItem(priceKey, value);
                    else localStorage.removeItem(priceKey);
                } catch { /* Keep the editable value in memory. */ }
            }
            const amount = kwh => kwh == null || agreed.value == null ? null : kwh * agreed.value / 100;
            const gridPrice = computed(() => data.value?.cost_basis === "grid_price");
            const monthlyOptions = computed(() => [...new Set([data.value.month, ...data.value.available_months].filter(Boolean))].sort().reverse());
            function changeMonth(month) {
                load(active.value === "charging" && data.value.source ? { month, source: data.value.source } : { month });
            }
            // The list runs from the newest month to the oldest.
            const stepMonth = step => monthlyOptions.value[monthlyOptions.value.indexOf(data.value.month) - step];
            function plantPlot() {
                const byMonth = new Map(data.value.all_months.map(row => [row.month, row.comparable ? row.ratio : null]));
                const months = [...byMonth.keys()].sort();
                const cursor = new Date(months[0] + "-01T12:00Z");
                const axis = [];
                while (cursor.toISOString().slice(0, 7) <= months.at(-1)) {
                    axis.push(cursor.toISOString().slice(0, 7));
                    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
                }
                const color = window.sfmlThemeColor("--chart-actual");
                const option = timeline(axis.map(monthName), ratioUnit, [{
                    name: t.ratio, data: axis.map(month => byMonth.get(month) ?? null),
                    lineStyle: { color, width: 2.5 }, itemStyle: { color }, showSymbol: true,
                }]);
                option.xAxis.axisLabel = { hideOverlap: true, showMaxLabel: false,
                    formatter: (_, i) => formatDate(axis[i] + "-01", { month: "short", year: "2-digit" }) };
                return option;
            }

            function correct(event) {
                if (canEdit.value && event.correction) emit("navigate", "corrections", event.correction.metric + "/" + event.correction.date);
            }
            async function confirm(event) {
                if (!canEdit.value || saving.value) return;
                const ticket = generation, confirmed = event.status !== "confirmed";
                saving.value = true;
                saveError.value = "";
                try {
                    const response = await panelHass().fetchWithAuth("/api/sfml_stats/energy_report/review/confirm", {
                        method: "POST", headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: event.id, fingerprint: event.fingerprint, confirmed }),
                    });
                    const result = await response.json();
                    if (ticket !== generation) return;
                    if (response.status === 409 || result.error?.code === "event_changed") {
                        saveError.value = t.changed;
                        return;
                    }
                    if (!response.ok || !result.success || result.data.status !== (confirmed ? "confirmed" : "open")) throw new Error();
                    event.status = result.data.status;
                    data.value.counts.open += confirmed ? -1 : 1;
                    data.value.counts.confirmed += confirmed ? 1 : -1;
                    count.value = data.value.counts.open;
                } catch {
                    if (ticket === generation) saveError.value = t.saveFailed;
                } finally {
                    if (ticket === generation) saving.value = false;
                }
            }
            return {
                t, tabs, sections, active, data, demo, loading, error, count, navigate, tabKey, load, retry: () => load(lastParams),
                fmt, signed, unit, autarky, metricName, consumerName, formatDate, monthName, calendarMonths,
                years, changeYear, measure, racing, chosen, sentence, largest, racePlot, reduced, replay,
                monthlyOptions, changeMonth, stepMonth, balanceKeys, financeKeys, tools,
                sheet, supplier, driver, price, setPrice, agreed, amount, gridPrice, printSheet: () => window.print(),
                ratioUnit, plantPlot, reviewDays, eventPlot, canEdit, correct, confirm, saving, saveError,
            };
        },
        template: `
        <div class="energy-report-page">
            <div ref="tabs" class="energy-report-tabs" role="tablist" :aria-label="t.report">
                <button v-for="(id, i) in sections" :key="id" type="button" class="tab-btn" role="tab"
                    :id="'energy-report-' + id" :class="{active: active === id}" :aria-selected="active === id"
                    aria-controls="energy-report-panel" :tabindex="active === id ? 0 : -1"
                    @keydown="tabKey($event, i)" @click="navigate(id)">
                    <ui-icon :name="['trophy','calendar','charge','solar','target'][i]" :size="18" aria-hidden="true"></ui-icon>
                    {{ t[id] }} <span v-if="id === 'review'" class="chip">{{ fmt(count, 0) }}</span>
                </button>
            </div>
            <hubble-say v-if="active !== 'month'" :headline="t.intro" :detail="t.detail" tone="ok"></hubble-say>
            <div v-if="demo" class="demo-banner" role="note">
                <div><strong>{{ t.demo }}</strong><span>{{ t.demoText }}</span></div>
                <a class="demo-cta" href="#support">{{ t.licence }}</a>
            </div>
            <div class="energy-report-panel" id="energy-report-panel" role="tabpanel"
                :aria-labelledby="'energy-report-' + active" :aria-busy="loading">
                <div v-if="loading" class="loading-state" role="status">{{ t.loading }}</div>
                <div v-else-if="error" class="error-state" role="alert">
                    {{ t.failed }} <button type="button" class="button secondary" @click="retry">{{ t.retry }}</button>
                </div>
                <template v-else-if="data && active === 'comparison'">
                    <section class="chart-card">
                        <header class="chart-header">
                            <div class="energy-report-row">
                                <h3 class="chart-title">{{ t.race }}</h3>
                                <span v-if="demo" class="demo-chip">Demo</span>
                            </div>
                            <div class="energy-report-row">
                                <label>{{ t.year }}
                                    <select :value="data.year" @change="changeYear(+$event.target.value, data.compare_year)">
                                        <option v-for="year in years" :key="year" :value="year">{{ year }}</option>
                                    </select>
                                </label>
                                <label>{{ t.compare }}
                                    <select :value="data.compare_year" @change="changeYear(data.year, +$event.target.value)">
                                        <option v-for="year in years" :key="year" :value="year" :disabled="year === data.year">{{ year }}</option>
                                    </select>
                                </label>
                            </div>
                        </header>
                        <template v-if="chosen">
                            <div class="energy-report-row">
                                <button v-for="m in racing" type="button" :key="m.id" class="period-btn"
                                    :class="{ active: chosen.id === m.id }" :aria-pressed="chosen.id === m.id"
                                    @click="measure = m.id">{{ metricName(m.id) }}</button>
                            </div>
                            <div class="energy-report-lead" aria-live="polite">
                                <div>
                                    <reading class="energy-report-hero" :value="chosen.delta" sign="true" suffix="kWh"></reading>
                                    <p>{{ sentence }}</p>
                                </div>
                                <div class="energy-report-row">
                                    <div class="kpi-card" v-for="(side, i) in ['current','previous']" :key="side">
                                        <span class="kpi-label"><i class="energy-report-line" :class="{previous:i}" aria-hidden="true"></i>{{ i ? data.compare_year : data.year }}</span>
                                        <reading class="kpi-value" :value="chosen[side]" suffix="kWh"></reading>
                                    </div>
                                </div>
                            </div>
                            <report-plot :key="chosen.id + replay" :build="racePlot" :animate="!reduced"></report-plot>
                            <div class="energy-report-between">
                                <div>
                                    <strong>{{ t.paired }} · {{ fmt(chosen.paired_days, 0) }} / {{ fmt(data.expected_days, 0) }}</strong>
                                    <p class="chart-subtitle">{{ t.basisHint }}</p>
                                </div>
                                <button v-if="!reduced" type="button" class="button secondary" @click="replay++">
                                    <ui-icon name="restart" :size="18" aria-hidden="true"></ui-icon>{{ t.replay }}
                                </button>
                            </div>
                        </template>
                        <div v-else class="empty-state">{{ t.noPairs }}</div>
                    </section>
                    <section v-if="data.metrics.length" class="glass-card">
                        <header class="chart-header"><h3 class="chart-title">{{ t.balance }}</h3>
                            <span class="chip">{{ t.cutoff }} · {{ formatDate(data.cutoff) }}</span></header>
                        <div class="kpi-grid">
                            <div v-for="item in data.metrics" :key="item.id" class="kpi-card">
                                <span class="kpi-label">{{ metricName(item.id) }}</span>
                                <reading class="kpi-value" :value="item.current" suffix="kWh"></reading>
                                <span class="chart-subtitle">{{ data.compare_year }} · {{ unit(item.previous, 'kWh') }}</span>
                                <span><reading :value="item.delta" sign="true" suffix="kWh"></reading>
                                    <small v-if="item.delta_percent != null"> · {{ signed(item.delta_percent) }}&nbsp;%</small></span>
                                <span class="chart-subtitle">{{ t.paired }} · {{ fmt(item.paired_days, 0) }}</span>
                            </div>
                        </div>
                        <div class="kpi-grid energy-report-block">
                            <div v-for="side in ['current','previous']" :key="side" class="kpi-card">
                                <span class="kpi-label">{{ t.autarky_percent }} · {{ side === 'current' ? data.year : data.compare_year }}</span>
                                <strong class="kpi-value">{{ autarky(data.autarky?.[side]) }}</strong>
                                <span class="chart-subtitle">{{ t.paired }} · {{ fmt(data.autarky?.paired_days, 0) }}</span>
                                <span class="chart-subtitle">{{ t.import_cost_eur }}</span>
                                <reading :value="data.cost[side+'_eur']" suffix="€" :digits="2"></reading>
                                <span v-if="!data.cost[side+'_complete']" class="chart-subtitle">{{ t.incomplete }}</span>
                            </div>
                        </div>
                    </section>
                    <section class="glass-card">
                        <header class="chart-header">
                            <div><h3 class="chart-title">{{ t.changes }}</h3>
                                <p v-if="data.consumers.basis" class="chart-subtitle">{{ t[data.consumers.basis].replace('{year}', data.year).replace('{other}', data.compare_year) }}</p>
                            </div>
                            <span v-if="largest" class="chip">{{ consumerName(largest) }} · {{ signed(largest.delta_kwh) }} kWh</span>
                        </header>
                        <div v-if="data.consumers.items.length" class="table-wrapper">
                            <table>
                                <thead><tr><th>{{ t.consumers }}</th>
                                    <th class="num">{{ data.consumers.basis === 'previous_year' ? data.year : t.now }}</th>
                                    <th class="num">{{ data.consumers.basis === 'previous_year' ? data.compare_year : t.before }}</th>
                                    <th class="num">{{ t.change }}</th><th class="num">{{ t.paired }}</th>
                                </tr></thead>
                                <tbody><tr v-for="row in data.consumers.items" :key="row.id">
                                    <td>{{ consumerName(row) }}</td>
                                    <td class="num">{{ unit(row.current_kwh, 'kWh') }}</td>
                                    <td class="num">{{ unit(row.previous_kwh, 'kWh') }}</td>
                                    <td class="num"><reading :value="row.delta_kwh" suffix="kWh" sign="true"></reading>
                                        <small v-if="row.delta_percent != null"> ({{ signed(row.delta_percent) }} %)</small></td>
                                    <td class="num">{{ fmt(row.paired_days, 0) }}</td>
                                </tr></tbody>
                            </table>
                        </div>
                        <div v-else class="empty-state">{{ t.noPairs }}</div>
                    </section>
                </template>

                <template v-else-if="data && (active === 'month' || active === 'charging')">
                    <div class="energy-report-between energy-report-tools" :class="{ wide: active === 'month' }">
                        <div class="energy-report-row">
                            <label v-if="active === 'charging' && data.sources.length">{{ t.source }}
                                <select :value="data.source" @change="load({month:data.month, source:$event.target.value})">
                                    <option v-for="s in data.sources" :key="s.id" :value="s.id">{{ consumerName(s) }}</option>
                                </select>
                            </label>
                            <label v-if="monthlyOptions.length">{{ t.selectMonth }}
                                <select :value="data.month" @change="changeMonth($event.target.value)">
                                    <option v-for="m in monthlyOptions" :value="m" :key="m">{{ monthName(m) }}</option>
                                </select>
                            </label>
                            <button v-for="step in [-1, 1]" :key="step" type="button" class="button secondary energy-report-step"
                                :aria-label="step < 0 ? t.earlier : t.later" :disabled="!stepMonth(step)"
                                @click="changeMonth(stepMonth(step))"><span aria-hidden="true">{{ step < 0 ? '‹' : '›' }}</span></button>
                        </div>
                        <button type="button" class="button secondary" @click="printSheet"
                            :disabled="!data.days?.length || (active === 'month' && !data.days_known)">
                            <ui-icon name="report" :size="18" aria-hidden="true"></ui-icon>{{ t.print }}
                        </button>
                    </div>
                    <div v-if="active === 'charging' && !data.sources.length" class="unavailable-state">{{ t.noCharger }}</div>
                    <div v-else-if="!data.days?.length || (active === 'month' && !data.days_known)" class="empty-state">
                        {{ active === 'month' || data.totals.kwh == null ? t.missing : t.noCharge }}
                    </div>
                    <article v-else ref="sheet" class="energy-report-sheet" :class="active === 'month' ? 'wide' : 'glass-card'">
                        <header v-if="active === 'charging'" class="chart-header">
                            <div><span class="kpi-label">Solar Forecast STATS · {{ t[active] }}</span>
                                <h3 class="section-title">{{ monthName(data.month) }}</h3>
                                <strong>{{ consumerName(data.sources.find(s => s.id === data.source)) }}</strong>
                            </div>
                            <span v-if="demo" class="demo-chip">Demo · {{ t.demo }}</span>
                        </header>
                        <header v-if="active === 'month'" class="energy-report-print">
                            <span class="kpi-label">Solar Forecast STATS · {{ t.month }}</span>
                            <h3 class="section-title">{{ monthName(data.month) }}</h3>
                        </header>
                        <energy-month-sheet v-if="active === 'month'" :data="data" :demo="demo" :tools="tools">
                            <div class="energy-report-between">
                                <span v-for="key in ['best_day','weakest_day','highest_consumption_day']" :key="key" class="chart-subtitle">
                                    {{ t[key] }} · <strong>{{ formatDate(data[key]) }}</strong>
                                </span>
                            </div>
                            <div class="energy-report-columns energy-report-block">
                                <div>
                                    <h4 class="chart-title">{{ t.balance }}</h4>
                                    <div class="energy-report-lineitem"><span>{{ t.autarky_percent }}</span><strong>{{ autarky(data.totals) }}</strong></div>
                                    <div class="energy-report-lineitem" v-for="key in [...balanceKeys,'self_consumption_percent']" :key="key">
                                        <span>{{ t[key] }}</span><reading :value="data.totals[key]" :suffix="key.endsWith('percent') ? '%' : 'kWh'"></reading>
                                    </div>
                                </div>
                                <div>
                                    <h4 class="chart-title">{{ t.money }} <small v-if="!data.finance.complete">· {{ t.incomplete }}</small></h4>
                                    <div class="energy-report-lineitem" v-for="key in data.finance.complete ? financeKeys : [...financeKeys,'partial_import_cost_eur','unpriced_import_kwh']" :key="key">
                                        <span>{{ t[key] }}</span>
                                        <reading :value="data.finance[key]" :digits="2" :suffix="key.endsWith('ct') ? 'ct/kWh' : key.endsWith('kwh') ? 'kWh' : '€'"></reading>
                                    </div>
                                </div>
                            </div>
                            <div v-if="data.consumers.length" class="energy-report-block energy-month-consumers">
                                <h4 class="chart-title">{{ t.consumers }}</h4>
                                <div class="energy-report-lineitem" v-for="row in data.consumers" :key="row.id">
                                    <span>{{ consumerName(row) }} · {{ unit(row.share_percent, '%') }}</span>
                                    <reading :value="row.kwh" suffix="kWh"></reading>
                                </div>
                                <div v-if="data.unassigned_kwh != null" class="energy-report-lineitem">
                                    <span>{{ t.unassigned }}</span><reading :value="data.unassigned_kwh" suffix="kWh"></reading>
                                </div>
                            </div>
                        </energy-month-sheet>
                        <template v-else>
                            <div class="energy-report-fields">
                                <label>{{ t.from }}<input v-model="supplier" type="text" maxlength="120">
                                    <strong class="energy-report-print">{{ supplier || '–' }}</strong></label>
                                <label>{{ t.to }}<input v-model="driver" type="text" maxlength="120">
                                    <strong class="energy-report-print">{{ driver || '–' }}</strong></label>
                                <label>{{ t.agreed }} · ct/kWh
                                    <input type="text" inputmode="decimal" :value="price" :placeholder="t.optional"
                                        :aria-invalid="!!price && agreed == null" @input="setPrice($event.target.value)">
                                    <strong class="energy-report-print">{{ fmt(agreed, 3) }}</strong>
                                </label>
                            </div>
                            <div v-if="price && agreed == null" role="alert" class="error-state">{{ t.priceInvalid }}</div>
                            <div class="kpi-grid energy-report-block">
                                <div class="kpi-card"><span class="kpi-label">{{ t.charged }}</span>
                                    <reading class="kpi-value" :value="data.totals.kwh" suffix="kWh" :digits="2"></reading>
                                    <span class="chart-subtitle">{{ t.chargeDays }} · {{ fmt(data.totals.days, 0) }}</span>
                                </div>
                                <div v-if="gridPrice" class="kpi-card"><span class="kpi-label">{{ t.gridCost }}</span>
                                    <reading class="kpi-value" :value="data.totals.cost_eur" suffix="€" :digits="2"></reading>
                                    <span v-if="!data.totals.cost_complete" class="chart-subtitle">{{ t.incomplete }}</span>
                                </div>
                                <div v-if="agreed != null" class="kpi-card"><span class="kpi-label">{{ t.amount }}</span>
                                    <reading class="kpi-value" :value="amount(data.totals.kwh)" suffix="€" :digits="2"></reading>
                                </div>
                            </div>
                            <div class="data-coverage-bar">{{ gridPrice ? t.valuation : t.noPrice }} {{ t.notice }}
                                <strong v-if="data.missing_days"> · {{ t.gaps }} · {{ fmt(data.missing_days, 0) }}</strong>
                            </div>
                            <div class="table-wrapper">
                                <table>
                                    <thead><tr><th>{{ t.date }}<span v-if="demo" class="energy-report-print demo-chip">Demo</span></th><th class="num">kWh</th>
                                        <th v-if="gridPrice" class="num">{{ t.avg_price_ct }} · ct/kWh</th>
                                        <th v-if="gridPrice" class="num">{{ t.gridCost }} · €</th>
                                        <th v-if="agreed != null" class="num">{{ t.amount }} · €</th>
                                    </tr></thead>
                                    <tbody>
                                        <tr v-for="row in data.days" :key="row.date">
                                            <td>{{ formatDate(row.date, {dateStyle:'short'}) }}</td><td class="num">{{ fmt(row.kwh, 3) }}</td>
                                            <td v-if="gridPrice" class="num">{{ fmt(row.avg_price_ct, 2) }}</td>
                                            <td v-if="gridPrice" class="num">{{ fmt(row.cost_eur, 2) }}</td>
                                            <td v-if="agreed != null" class="num">{{ fmt(amount(row.kwh), 2) }}</td>
                                        </tr>
                                    </tbody>
                                    <tfoot><tr><td><strong>{{ t.total }}</strong></td><td class="num">{{ fmt(data.totals.kwh, 3) }}</td>
                                        <td v-if="gridPrice" class="num">{{ fmt(data.totals.avg_price_ct, 2) }}</td>
                                        <td v-if="gridPrice" class="num">{{ fmt(data.totals.cost_eur, 2) }}</td>
                                        <td v-if="agreed != null" class="num">{{ fmt(amount(data.totals.kwh), 2) }}</td>
                                    </tr></tfoot>
                                </table>
                            </div>
                        </template>
                    </article>
                </template>

                <template v-else-if="data && active === 'plant'">
                    <section class="glass-card">
                        <header class="chart-header">
                            <div>
                                <h3 class="chart-title">{{ t.ratio }}</h3>
                                <p class="chart-subtitle">{{ t.source }} · {{ t[data.source] || '–' }} · {{ unit(data.kwp, 'kWp', 2) }}</p>
                            </div>
                            <label>{{ t.selectMonth }}
                                <select :value="data.month" @change="load({month:$event.target.value})">
                                    <option v-for="(month,i) in calendarMonths" :key="month" :value="i+1">{{ month }}</option>
                                </select>
                            </label>
                        </header>
                        <div class="energy-report-lead">
                            <div>
                                <reading v-if="data.change_percent != null" class="energy-report-hero" :value="data.change_percent" sign="true" suffix="%"></reading>
                                <p>{{ t[data.verdict] }}</p>
                                <p class="chart-subtitle">{{ t.median }} {{ t.caution }}</p>
                            </div>
                        </div>
                        <div v-if="data.years.length" class="table-wrapper">
                            <table>
                                <thead><tr><th>{{ t.year }}</th><th class="num">{{ t.solar_yield_kwh }} · kWh</th>
                                    <th class="num">{{ t.irradiation }} · kWh/m²</th><th class="num">{{ ratioUnit }}</th>
                                    <th class="num">{{ t.paired }}</th><th>{{ t.comparable }}</th></tr></thead>
                                <tbody><tr v-for="row in data.years" :key="row.year">
                                    <td>{{ row.year }}</td><td class="num">{{ fmt(row.yield_kwh) }}</td>
                                    <td class="num">{{ fmt(row.irradiation_kwh_m2) }}</td><td class="num"><strong>{{ fmt(row.ratio, 2) }}</strong></td>
                                    <td class="num">{{ fmt(row.paired_days, 0) }} / {{ fmt(row.days_in_month, 0) }}</td>
                                    <td>{{ row.comparable ? t.comparable : t.excluded }}</td>
                                </tr></tbody>
                            </table>
                        </div>
                        <div v-else class="empty-state">{{ t.missing }}</div>
                    </section>
                    <section class="chart-card">
                        <header class="chart-header"><h3 class="chart-title">{{ t.trend }}</h3><span v-if="demo" class="demo-chip">Demo</span></header>
                        <report-plot v-if="data.all_months.some(m => m.comparable && m.ratio != null)" :build="plantPlot"></report-plot>
                        <div v-else class="empty-state">{{ t.insufficient }}</div>
                    </section>
                    <section v-if="data.season_index.length" class="glass-card">
                        <header class="chart-header"><div><h3 class="chart-title">{{ t.season }}</h3>
                            <p class="chart-subtitle">{{ t.normal }}</p></div></header>
                        <div class="kpi-grid">
                            <div class="kpi-card" v-for="row in data.season_index" :key="row.year">
                                <span class="kpi-label">{{ row.year }} · {{ t.months }} {{ fmt(row.months, 0) }}</span>
                                <reading class="kpi-value" :value="row.index"></reading>
                            </div>
                        </div>
                    </section>
                </template>

                <template v-else-if="data && active === 'review'">
                    <div class="energy-report-between">
                        <div class="energy-report-row">
                            <button v-for="days in [30,90,365]" :key="days" type="button" class="period-btn"
                                :aria-pressed="reviewDays === days" :class="{active: reviewDays === days}"
                                @click="reviewDays = days; load()">{{ fmt(days, 0) }} {{ t.days }}</button>
                        </div>
                        <span class="chip">{{ t.open }} · {{ fmt(data.counts.open, 0) }} / {{ t.confirmed }} · {{ fmt(data.counts.confirmed, 0) }}</span>
                    </div>
                    <div v-if="saveError" class="error-state" role="alert">
                        {{ saveError }} <button type="button" class="button secondary" @click="retry">{{ t.retry }}</button>
                    </div>
                    <div v-if="!data.counts.open" class="empty-state" role="status">{{ t.clean }}</div>
                    <div v-if="!demo && !canEdit && data.events.length" class="data-coverage-bar">{{ t.readonly }}</div>
                    <section v-for="event in data.events" :key="event.id" class="glass-card">
                        <header class="chart-header">
                            <div class="energy-report-row">
                                <h3 class="chart-title">{{ metricName(event.metric) }}</h3>
                                <span class="status-badge">{{ event.status === 'confirmed' ? t.confirmed : t[event.severity] }}</span>
                                <span v-if="demo" class="demo-chip">Demo</span>
                            </div>
                            <span class="chip">{{ formatDate(event.start) }}<template v-if="event.start !== event.end"> – {{ formatDate(event.end) }}</template></span>
                        </header>
                        <div class="energy-report-columns">
                            <div>
                                <p>{{ t[event.rule] }}</p>
                                <p v-if="event.hours?.length" class="chart-subtitle">{{ t.hours }} · {{ event.hours.map(h => fmt(h,0) + ':00').join(', ') }}</p>
                                <div class="kpi-grid">
                                    <template v-for="key in ['value_kwh','expected_kwh','expected_max_kwh','suggestion_kwh']" :key="key">
                                        <div class="kpi-card" v-if="key === 'value_kwh' || event[key] != null">
                                            <span class="kpi-label">{{ t[key] }}</span>
                                            <reading class="kpi-value" :value="event[key]" suffix="kWh"></reading>
                                        </div>
                                    </template>
                                </div>
                            </div>
                            <report-plot v-if="event.series.some(day => day.value_kwh != null)" :build="() => eventPlot(event)" small="true"></report-plot>
                            <div v-else class="empty-state">{{ t.missing }}</div>
                        </div>
                        <div class="energy-report-row energy-report-block">
                            <button v-if="event.correction" type="button" class="button secondary" :disabled="!canEdit || saving" @click="correct(event)">{{ t.correct }}</button>
                            <button type="button" class="button secondary" :disabled="!canEdit || saving" @click="confirm(event)">
                                {{ event.status === 'confirmed' ? t.undo : t.confirm }}
                            </button>
                        </div>
                    </section>
                </template>
            </div>
        </div>`,
    };
    window.EnergyReportPage = EnergyReportPage;
})();
