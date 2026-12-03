(function () {
    "use strict";

    const FORESIGHT_COPY = {
        de: {
            sayHead: "ForeSight ist eine Schicht in deiner SFML-Prognose – keine eigene Prognose.",
            say: (p50, lo, hi, sfml) => `Der Transformer gibt SFML für heute ${p50} kWh als zusätzliches Signal mit (Band ${lo}–${hi} kWh). SFML gewichtet es zusammen mit seinen eigenen Methoden. Maßgeblich bleibt die SFML-Prognose${sfml ? ` von ${sfml} kWh` : ""}.`,
            sayIdle: "SFML gewichtet das Signal des Transformers zusammen mit seinen eigenen Methoden. Maßgeblich bleibt immer die SFML-Prognose.",
            coldHead: "ForeSight lernt deine Anlage gerade kennen.",
            cold: "Bis der Transformer-Layer einmal aus deiner SFML-Historie gelernt hat, rechnet SFML ohne ihn. Nach dem Start dauert das einige Minuten.",
            offHead: "ForeSight antwortet gerade nicht.",
            off: "SFML rechnet in dieser Zeit ohne den Transformer-Layer weiter. Prüfe, ob das Add-on Toorox ForeSight läuft.",
            loading: "ForeSight wird geladen …",
            loadError: "ForeSight konnte nicht geladen werden.",
            retry: "Erneut laden",
            demoTitle: "Interaktive Demo",
            demoText: "Alle Werte sind Beispieldaten einer Anlage mit zwei Modulgruppen. Mit Lizenz siehst du hier die Werte deiner Anlage.",
            license: "Lizenz",
            days: ["Heute", "Morgen", "Übermorgen"],
            daysAria: "Tag auswählen",
            heroTitle: "Signal des Transformer-Layers",
            heroSub: "Stunde für Stunde mit Unsicherheitsband – fließt in die SFML-Prognose ein",
            p50: "Signal (P50)",
            band: "Band P10 – P90",
            sfml: "SFML-Prognose (maßgeblich)",
            active: "Aktiv · lernt jede Nacht",
            coldBadge: "Lernt noch",
            sourceMorning: (t) => `Morgenstand ${t}, den SFML übernommen hat`,
            sourceRemaining: "Nur die restlichen Stunden des Tages",
            sourceCurrent: (t) => `Stand ${t}`,
            chartIst: "Ist",
            chartP50: "ForeSight KI (P50)",
            chartP10: "P10 vorsichtig",
            chartBand: "Band",
            kwh: "kWh",
            noDay: "Für diesen Tag liegt noch kein Signal vor.",
            groupsTitle: "Modulgruppen",
            groupsSub: "Signal je Gruppe",
            accTitle: "Treffsicherheit des Signals",
            accSub: "Letzte 30 Tage, saubere Stunden, von SFML berechnet",
            accFs: "Genauigkeit ForeSight",
            accSfml: "Genauigkeit SFML",
            accHit: "Tage im Band",
            accChartIst: "Ist",
            accChartFs: "ForeSight KI",
            accEmpty: "Noch keine abgeschlossenen Tage mit ForeSight-Signal. SFML wertet jeden Tag um 23:30 aus.",
            learnTitle: "Lernstand",
            learnSub: "Was ForeSight über deine Anlage weiß",
            learnDays: "Eigene Tage",
            learnNights: "Lernnächte",
            learnLast: "Letztes Lernen",
            learnNext: "Nächstes Lernen",
            learnBand: "Band kalibriert",
            learnExcl: "Nicht gelernt",
            bandYes: (h) => `${h} Restfehler`,
            bandNo: (h, min) => `noch nicht (${h} von ${min} Std.)`,
            hoursShort: "Std.",
            chipLocal: "Läuft lokal",
            chipOffline: "Keine Internetverbindung",
            chipBaseOn: "Basismodell an",
            chipBaseOff: "Basismodell aus",
            techTitle: "Technik",
            runsTitle: "Trainingsläufe",
            runsSub: (t) => (t ? `Jede Nacht um ${t} und beim ersten Start` : "Beim ersten Start; nächtliches Lernen ist aus"),
            runsCols: ["Datum", "Start", "Dauer", "CPU", "Tage", "Neue Restfehler", "Status"],
            runKinds: { night: "Nacht", first: "Erststart" },
            runStatus: { ok: "erfolgreich", failed: "fehlgeschlagen" },
            runsEmpty: "Noch kein Trainingslauf aufgezeichnet.",
            exclTitle: "Ausgeschlossene Stunden",
            exclSub: (d) => `Letzte ${d} Tage, Stunden mit Ertrag`,
            exclTotal: (n, all) => `${n} von ${all} Stunden nicht gelernt`,
            exclReasons: {
                zero_export: "Nulleinspeisung / Einspeisegrenze",
                battery_full: "Batterie voll, abgeregelt",
                mppt: "MPPT-Drosselung",
                clipping: "Clipping am Wechselrichter",
                quarantine: "Messdaten unplausibel",
                other: "Von SFML ausgeschlossen",
            },
            exclLearned: "Trotzdem gelernt",
            learnedReasons: { snow: "Schnee auf den Modulen", frost: "Reif / Frost" },
            modelTitle: "Modell & Betrieb",
            modelSub: "Stand des laufenden Add-ons",
            m: {
                arch: "Architektur",
                archV: (l, h) => `Transformer · ${l} Schichten · ${h} Köpfe`,
                params: "Parameter",
                features: "Merkmale je Stunde",
                lastRun: "Letzte Prognose",
                schedule: "Prognosezeiten",
                sunrise: (m) => `Sonnenaufgang − ${m} min`,
                memory: "Arbeitsspeicher",
                peak: (v) => `Spitze ${v} MB`,
                band: "Band-Quelle",
                bandOwn: (d) => `Eigene Restfehler, ${d} Tage`,
                bandSpread: "Modellstreuung, bis genug Restfehler da sind",
                base: "Basismodell",
                on: "an",
                off: "aus",
                weather: "Wetter",
                version: "Version",
            },
            howTitle: "So liest du ForeSight",
            how: [
                "ForeSight ist keine eigene Prognose. Es ist eine Schicht in SFML: Der Transformer liefert ein zusätzliches Signal, SFML entscheidet, wie stark es zählt. Für Planung und Automationen gilt immer die SFML-Prognose.",
                "P50 ist der erwartete Wert des Signals: Die Hälfte der Tage liegt darüber, die Hälfte darunter.",
                "Das Band reicht von P10 bis P90. In acht von zehn Fällen liegt der Ertrag darin. Es stammt aus den eigenen Fehlern der letzten Wochen.",
                "Stunden mit Abregelung, voller Batterie, MPPT-Drosselung oder Clipping lernt ForeSight nicht. Schnee und Frost lernt es mit.",
            ],
        },
        en: {
            sayHead: "ForeSight is a layer inside your SFML forecast – not a forecast of its own.",
            say: (p50, lo, hi, sfml) => `The transformer gives SFML ${p50} kWh for today as an additional signal (band ${lo}–${hi} kWh). SFML weighs it together with its own methods. The SFML forecast${sfml ? ` of ${sfml} kWh` : ""} remains what counts.`,
            sayIdle: "SFML weighs the transformer's signal together with its own methods. The SFML forecast always remains what counts.",
            coldHead: "ForeSight is getting to know your system.",
            cold: "Until the transformer layer has learned once from your SFML history, SFML works without it. After a start this takes a few minutes.",
            offHead: "ForeSight is not answering right now.",
            off: "Meanwhile SFML keeps working without the transformer layer. Check that the Toorox ForeSight add-on is running.",
            loading: "Loading ForeSight …",
            loadError: "ForeSight could not be loaded.",
            retry: "Load again",
            demoTitle: "Interactive demo",
            demoText: "All values are example data of a system with two panel groups. With a license you see your own system here.",
            license: "License",
            days: ["Today", "Tomorrow", "Day after"],
            daysAria: "Select day",
            heroTitle: "Signal of the transformer layer",
            heroSub: "Hour by hour with uncertainty band – feeds into the SFML forecast",
            p50: "Signal (P50)",
            band: "Band P10 – P90",
            sfml: "SFML forecast (what counts)",
            active: "Active · learns every night",
            coldBadge: "Still learning",
            sourceMorning: (t) => `Morning stand ${t}, taken over by SFML`,
            sourceRemaining: "Only the remaining hours of the day",
            sourceCurrent: (t) => `As of ${t}`,
            chartIst: "Actual",
            chartP50: "ForeSight AI (P50)",
            chartP10: "P10 conservative",
            chartBand: "Band",
            kwh: "kWh",
            noDay: "There is no signal for this day yet.",
            groupsTitle: "Panel groups",
            groupsSub: "Signal per group",
            accTitle: "Accuracy of the signal",
            accSub: "Last 30 days, clean hours, calculated by SFML",
            accFs: "Accuracy ForeSight",
            accSfml: "Accuracy SFML",
            accHit: "Days inside band",
            accChartIst: "Actual",
            accChartFs: "ForeSight AI",
            accEmpty: "No finished days with a ForeSight signal yet. SFML evaluates every day at 23:30.",
            learnTitle: "Learning state",
            learnSub: "What ForeSight knows about your system",
            learnDays: "Own days",
            learnNights: "Learning nights",
            learnLast: "Last learning",
            learnNext: "Next learning",
            learnBand: "Band calibrated",
            learnExcl: "Not learned",
            bandYes: (h) => `${h} residuals`,
            bandNo: (h, min) => `not yet (${h} of ${min} h)`,
            hoursShort: "h",
            chipLocal: "Runs locally",
            chipOffline: "No internet connection",
            chipBaseOn: "Base model on",
            chipBaseOff: "Base model off",
            techTitle: "Technical",
            runsTitle: "Training runs",
            runsSub: (t) => (t ? `Every night at ${t} and on first start` : "On first start; nightly learning is off"),
            runsCols: ["Date", "Start", "Duration", "CPU", "Days", "New residuals", "Status"],
            runKinds: { night: "Night", first: "First start" },
            runStatus: { ok: "successful", failed: "failed" },
            runsEmpty: "No training run recorded yet.",
            exclTitle: "Excluded hours",
            exclSub: (d) => `Last ${d} days, hours with yield`,
            exclTotal: (n, all) => `${n} of ${all} hours not learned`,
            exclReasons: {
                zero_export: "Zero export / export limit",
                battery_full: "Battery full, curtailed",
                mppt: "MPPT throttling",
                clipping: "Inverter clipping",
                quarantine: "Implausible measurement",
                other: "Excluded by SFML",
            },
            exclLearned: "Learned anyway",
            learnedReasons: { snow: "Snow on the panels", frost: "Frost" },
            modelTitle: "Model & runtime",
            modelSub: "State of the running add-on",
            m: {
                arch: "Architecture",
                archV: (l, h) => `Transformer · ${l} layers · ${h} heads`,
                params: "Parameters",
                features: "Features per hour",
                lastRun: "Last forecast",
                schedule: "Forecast times",
                sunrise: (m) => `sunrise − ${m} min`,
                memory: "Memory",
                peak: (v) => `peak ${v} MB`,
                band: "Band source",
                bandOwn: (d) => `own residuals, ${d} days`,
                bandSpread: "model spread until enough residuals exist",
                base: "Base model",
                on: "on",
                off: "off",
                weather: "Weather",
                version: "Version",
            },
            howTitle: "How to read ForeSight",
            how: [
                "ForeSight is not a forecast of its own. It is a layer inside SFML: the transformer adds a signal and SFML decides how much it counts. Planning and automations always use the SFML forecast.",
                "P50 is the expected value of the signal: half of the days end above, half below.",
                "The band reaches from P10 to P90. Eight out of ten times the yield lands inside. It comes from ForeSight's own errors of the last weeks.",
                "Hours with curtailment, full battery, MPPT throttling or clipping are not learned. Snow and frost are.",
            ],
        },
        pl: {
            sayHead: "ForeSight to warstwa w twojej prognozie SFML – nie osobna prognoza.",
            say: (p50, lo, hi, sfml) => `Transformer przekazuje SFML na dziś ${p50} kWh jako dodatkowy sygnał (pasmo ${lo}–${hi} kWh). SFML waży go razem z własnymi metodami. Decydująca pozostaje prognoza SFML${sfml ? ` (${sfml} kWh)` : ""}.`,
            sayIdle: "SFML waży sygnał transformera razem z własnymi metodami. Decydująca zawsze pozostaje prognoza SFML.",
            coldHead: "ForeSight właśnie poznaje twoją instalację.",
            cold: "Dopóki warstwa transformera raz nie nauczy się z historii SFML, SFML liczy bez niej. Po starcie trwa to kilka minut.",
            offHead: "ForeSight teraz nie odpowiada.",
            off: "W tym czasie SFML liczy dalej bez warstwy transformera. Sprawdź, czy dodatek Toorox ForeSight działa.",
            loading: "Wczytywanie ForeSight …",
            loadError: "Nie udało się wczytać ForeSight.",
            retry: "Wczytaj ponownie",
            demoTitle: "Interaktywne demo",
            demoText: "Wszystkie wartości to dane przykładowej instalacji z dwiema grupami modułów. Z licencją zobaczysz tu dane swojej instalacji.",
            license: "Licencja",
            days: ["Dziś", "Jutro", "Pojutrze"],
            daysAria: "Wybierz dzień",
            heroTitle: "Sygnał warstwy transformera",
            heroSub: "Godzina po godzinie z pasmem niepewności – trafia do prognozy SFML",
            p50: "Sygnał (P50)",
            band: "Pasmo P10 – P90",
            sfml: "Prognoza SFML (decydująca)",
            active: "Aktywny · uczy się co noc",
            coldBadge: "Jeszcze się uczy",
            sourceMorning: (t) => `Stan poranny ${t}, przejęty przez SFML`,
            sourceRemaining: "Tylko pozostałe godziny dnia",
            sourceCurrent: (t) => `Stan ${t}`,
            chartIst: "Rzeczywisty",
            chartP50: "ForeSight KI (P50)",
            chartP10: "P10 ostrożnie",
            chartBand: "Pasmo",
            kwh: "kWh",
            noDay: "Dla tego dnia nie ma jeszcze sygnału.",
            groupsTitle: "Grupy modułów",
            groupsSub: "Sygnał dla każdej grupy",
            accTitle: "Trafność sygnału",
            accSub: "Ostatnie 30 dni, czyste godziny, obliczone przez SFML",
            accFs: "Trafność ForeSight",
            accSfml: "Trafność SFML",
            accHit: "Dni w paśmie",
            accChartIst: "Rzeczywisty",
            accChartFs: "ForeSight KI",
            accEmpty: "Brak jeszcze zakończonych dni z sygnałem ForeSight. SFML ocenia każdy dzień o 23:30.",
            learnTitle: "Stan nauki",
            learnSub: "Co ForeSight wie o twojej instalacji",
            learnDays: "Własne dni",
            learnNights: "Noce nauki",
            learnLast: "Ostatnia nauka",
            learnNext: "Następna nauka",
            learnBand: "Pasmo skalibrowane",
            learnExcl: "Nie nauczone",
            bandYes: (h) => `${h} błędów resztowych`,
            bandNo: (h, min) => `jeszcze nie (${h} z ${min} godz.)`,
            hoursShort: "godz.",
            chipLocal: "Działa lokalnie",
            chipOffline: "Bez połączenia z internetem",
            chipBaseOn: "Model bazowy wł.",
            chipBaseOff: "Model bazowy wył.",
            techTitle: "Technika",
            runsTitle: "Przebiegi treningu",
            runsSub: (t) => (t ? `Co noc o ${t} i przy pierwszym starcie` : "Przy pierwszym starcie; nocna nauka jest wyłączona"),
            runsCols: ["Data", "Start", "Czas", "CPU", "Dni", "Nowe błędy", "Status"],
            runKinds: { night: "Noc", first: "Pierwszy start" },
            runStatus: { ok: "udany", failed: "nieudany" },
            runsEmpty: "Nie zapisano jeszcze żadnego treningu.",
            exclTitle: "Wykluczone godziny",
            exclSub: (d) => `Ostatnie ${d} dni, godziny z uzyskiem`,
            exclTotal: (n, all) => `${n} z ${all} godzin nie nauczonych`,
            exclReasons: {
                zero_export: "Zerowy eksport / limit eksportu",
                battery_full: "Bateria pełna, ograniczenie",
                mppt: "Dławienie MPPT",
                clipping: "Clipping falownika",
                quarantine: "Nieprawdopodobny pomiar",
                other: "Wykluczone przez SFML",
            },
            exclLearned: "Mimo to nauczone",
            learnedReasons: { snow: "Śnieg na modułach", frost: "Szron / mróz" },
            modelTitle: "Model i praca",
            modelSub: "Stan działającego dodatku",
            m: {
                arch: "Architektura",
                archV: (l, h) => `Transformer · ${l} warstwy · ${h} głowice`,
                params: "Parametry",
                features: "Cechy na godzinę",
                lastRun: "Ostatnia prognoza",
                schedule: "Godziny prognoz",
                sunrise: (m) => `wschód słońca − ${m} min`,
                memory: "Pamięć",
                peak: (v) => `szczyt ${v} MB`,
                band: "Źródło pasma",
                bandOwn: (d) => `własne błędy, ${d} dni`,
                bandSpread: "rozrzut modelu, dopóki brak błędów",
                base: "Model bazowy",
                on: "wł.",
                off: "wył.",
                weather: "Pogoda",
                version: "Wersja",
            },
            howTitle: "Jak czytać ForeSight",
            how: [
                "ForeSight nie jest osobną prognozą. To warstwa w SFML: transformer dodaje sygnał, a SFML decyduje, ile on znaczy. Do planowania i automatyzacji zawsze służy prognoza SFML.",
                "P50 to oczekiwana wartość sygnału: połowa dni kończy się powyżej, połowa poniżej.",
                "Pasmo sięga od P10 do P90. W ośmiu na dziesięć przypadków uzysk mieści się w nim. Pochodzi z własnych błędów z ostatnich tygodni.",
                "Godzin z ograniczeniem, pełną baterią, dławieniem MPPT lub clippingiem ForeSight się nie uczy. Śniegu i mrozu tak.",
            ],
        },
    };

    const WEATHER_SOURCE = "Solar Forecast Weather AI";
    const REASON_KEYS = ["zero_export", "battery_full", "mppt", "clipping", "quarantine", "other"];
    const LOCALES = { de: "de-DE", en: "en-GB", pl: "pl-PL" };

    function foresightCopy() {
        return FORESIGHT_COPY[window.SFMLI18n?.current] || FORESIGHT_COPY.en;
    }

    function fmt(value, digits = 1) {
        if (value === null || value === undefined || !Number.isFinite(Number(value))) return "–";
        return window.SFMLI18n?.formatNumber ? window.SFMLI18n.formatNumber(Number(value), digits) : String(value);
    }

    function parseTime(value) {
        if (!value) return null;
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    function formatTime(value, withDate = false) {
        const parsed = parseTime(value);
        if (!parsed) return "–";
        const locale = LOCALES[window.SFMLI18n?.current] || "en-GB";
        const options = withDate
            ? { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }
            : { hour: "2-digit", minute: "2-digit" };
        return new Intl.DateTimeFormat(locale, options).format(parsed);
    }

    function formatDay(value) {
        const parsed = parseTime(value);
        if (!parsed) return "–";
        const locale = LOCALES[window.SFMLI18n?.current] || "en-GB";
        return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit" }).format(parsed);
    }

    function formatDuration(seconds) {
        if (seconds === null || seconds === undefined) return "–";
        const total = Math.round(Number(seconds));
        return total >= 60 ? `${Math.floor(total / 60)} min ${total % 60} s` : `${total} s`;
    }

    window.ForesightPage = {
        props: ["liveData", "config", "initialSection"],
        emits: ["navigate"],
        template: `
            <section class="foresight-page" aria-labelledby="foresight-heading">
                <h2 id="foresight-heading" class="foresight-sr">{{ copy.heroTitle }}</h2>
                <hubble-say :tone="hubble.tone" :headline="hubble.headline" :detail="hubble.detail"></hubble-say>

                <div v-if="loading" class="glass-card loading-state" role="status">{{ copy.loading }}</div>

                <div v-else-if="error" class="glass-card error-state foresight-error" role="alert">
                    <strong>{{ copy.loadError }}</strong>
                    <button type="button" class="button secondary" @click="load">{{ copy.retry }}</button>
                </div>

                <template v-else>
                    <div v-if="payload.is_demo" class="demo-banner" role="note">
                        <div><strong>{{ copy.demoTitle }}</strong><span>{{ copy.demoText }}</span></div>
                        <a class="demo-cta" href="https://ko-fi.com/s/8bc3808d22" target="_blank" rel="noopener noreferrer">{{ copy.license }}</a>
                    </div>

                    <div v-if="!payload.available" class="glass-card unavailable-state" role="status">{{ copy.off }}</div>

                    <template v-else>
                        <article class="chart-card foresight-hero">
                            <header class="chart-header">
                                <div>
                                    <h3 class="chart-title">{{ copy.heroTitle }}</h3>
                                    <p class="chart-subtitle">{{ copy.heroSub }}</p>
                                </div>
                                <div class="foresight-head-tools">
                                    <span v-if="payload.is_demo" class="demo-chip">Demo</span>
                                    <div class="foresight-days" role="tablist" :aria-label="copy.daysAria">
                                        <button v-for="(label, index) in copy.days" :key="label" type="button" role="tab"
                                            class="period-btn" :class="{ active: day === index }"
                                            :aria-selected="day === index ? 'true' : 'false'"
                                            :disabled="!dayAt(index)"
                                            @click="day = index">{{ label }}</button>
                                    </div>
                                </div>
                            </header>
                            <div v-if="!current" class="empty-state">{{ copy.noDay }}</div>
                            <div v-else class="foresight-hero-body">
                                <div class="foresight-lead">
                                    <span class="kpi-label">{{ copy.p50 }}</span>
                                    <strong class="foresight-hero-value">{{ fmt(current.p50) }}<small>&nbsp;kWh</small></strong>
                                    <span class="status-badge">
                                        <span class="foresight-dot" :class="payload.status === 'ok' ? 'ok' : 'warn'" aria-hidden="true"></span>
                                        {{ payload.status === 'ok' ? copy.active : copy.coldBadge }}
                                    </span>
                                    <div class="kpi-grid foresight-lead-kpis">
                                        <div class="kpi-card">
                                            <span class="kpi-label">{{ copy.band }}</span>
                                            <strong class="kpi-value">{{ fmt(current.p10) }} – {{ fmt(current.p90) }}<small>&nbsp;kWh</small></strong>
                                        </div>
                                        <div class="kpi-card">
                                            <span class="kpi-label">{{ copy.sfml }}</span>
                                            <strong class="kpi-value">{{ fmt(current.sfml_kwh) }}<small>&nbsp;kWh</small></strong>
                                        </div>
                                    </div>
                                    <p v-if="sourceLine" class="foresight-note">{{ sourceLine }}</p>
                                </div>
                                <div ref="mainChart" class="chart-container tall foresight-main-chart" role="img" :aria-label="copy.heroTitle"></div>
                            </div>
                        </article>

                        <div class="foresight-grid">
                            <article class="chart-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ copy.groupsTitle }}</h3><p class="chart-subtitle">{{ copy.groupsSub }} · {{ copy.days[day] }}</p></div>
                                    <span v-if="payload.is_demo" class="demo-chip">Demo</span>
                                </header>
                                <div v-if="!current || !current.groups.length" class="empty-state">{{ copy.noDay }}</div>
                                <template v-else>
                                    <div ref="groupChart" class="chart-container foresight-group-chart" role="img" :aria-label="copy.groupsTitle"></div>
                                    <div class="kpi-grid foresight-group-kpis">
                                        <div v-for="group in current.groups" :key="group.name" class="kpi-card">
                                            <span class="kpi-label">{{ group.label }}<template v-if="group.kwp"> · {{ fmt(group.kwp) }} kWp</template></span>
                                            <strong class="kpi-value">{{ fmt(group.p50) }}<small>&nbsp;kWh</small></strong>
                                        </div>
                                    </div>
                                </template>
                            </article>

                            <article class="chart-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ copy.accTitle }}</h3><p class="chart-subtitle">{{ copy.accSub }}</p></div>
                                    <span v-if="payload.is_demo" class="demo-chip">Demo</span>
                                </header>
                                <div class="kpi-grid foresight-acc-kpis">
                                    <div class="kpi-card">
                                        <span class="kpi-label">{{ copy.accFs }}</span>
                                        <strong class="kpi-value">{{ fmt(accuracy.tfs_mean) }}<small>&nbsp;%</small></strong>
                                    </div>
                                    <div class="kpi-card">
                                        <span class="kpi-label">{{ copy.accSfml }}</span>
                                        <strong class="kpi-value">{{ fmt(accuracy.sfml_mean) }}<small>&nbsp;%</small></strong>
                                    </div>
                                    <div class="kpi-card">
                                        <span class="kpi-label">{{ copy.accHit }}</span>
                                        <strong class="kpi-value">{{ accuracy.band_hits ?? "–" }}<small v-if="accuracy.band_days">&nbsp;/ {{ accuracy.band_days }}</small></strong>
                                    </div>
                                </div>
                                <div v-if="!accuracy.days.length" class="empty-state">{{ copy.accEmpty }}</div>
                                <div v-else ref="accChart" class="chart-container foresight-acc-chart" role="img" :aria-label="copy.accTitle"></div>
                            </article>
                        </div>

                        <article class="glass-card">
                            <header class="chart-header">
                                <div><h3 class="chart-title">{{ copy.learnTitle }}</h3><p class="chart-subtitle">{{ copy.learnSub }}</p></div>
                                <span v-if="payload.is_demo" class="demo-chip">Demo</span>
                            </header>
                            <div class="kpi-grid foresight-learn-kpis">
                                <div class="kpi-card"><span class="kpi-label">{{ copy.learnDays }}</span><strong class="kpi-value">{{ lastRun?.days ?? "–" }}</strong></div>
                                <div class="kpi-card"><span class="kpi-label">{{ copy.learnNights }}</span><strong class="kpi-value">{{ lastRun?.nights ?? "–" }}</strong></div>
                                <div class="kpi-card"><span class="kpi-label">{{ copy.learnLast }}</span><strong class="kpi-value">{{ formatTime(lastRun?.started_at) }}<small v-if="lastRun">&nbsp;{{ formatDay(lastRun.started_at) }} · {{ formatDuration(lastRun.duration_s) }}</small></strong></div>
                                <div class="kpi-card"><span class="kpi-label">{{ copy.learnNext }}</span><strong class="kpi-value">{{ formatTime(tech.schedule?.next_learning) }}<small v-if="tech.schedule?.next_learning">&nbsp;{{ formatDay(tech.schedule.next_learning) }}</small></strong></div>
                                <div class="kpi-card"><span class="kpi-label">{{ copy.learnBand }}</span><strong class="kpi-value foresight-kpi-text">{{ bandLine }}</strong></div>
                                <div class="kpi-card"><span class="kpi-label">{{ copy.learnExcl }}</span><strong class="kpi-value">{{ tech.excluded?.not_learned ?? "–" }}<small v-if="tech.excluded">&nbsp;{{ copy.hoursShort }}</small></strong></div>
                            </div>
                            <div class="foresight-chips">
                                <span class="chip"><span class="foresight-dot ok" aria-hidden="true"></span>{{ copy.chipLocal }}</span>
                                <span class="chip"><span class="foresight-dot ok" aria-hidden="true"></span>{{ copy.chipOffline }}</span>
                                <span class="chip">{{ tech.base_model?.active ? copy.chipBaseOn : copy.chipBaseOff }}</span>
                                <span v-if="tech.version" class="chip">{{ tech.codename }} · {{ tech.version }}</span>
                            </div>
                        </article>

                        <h3 class="section-title foresight-section">{{ copy.techTitle }}</h3>

                        <div class="foresight-grid">
                            <article class="glass-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ copy.exclTitle }}</h3><p class="chart-subtitle">{{ copy.exclSub(tech.excluded?.days ?? 30) }}</p></div>
                                    <span v-if="payload.is_demo" class="demo-chip">Demo</span>
                                </header>
                                <div v-if="!tech.excluded" class="empty-state">–</div>
                                <template v-else>
                                    <p class="foresight-note">{{ copy.exclTotal(tech.excluded.not_learned, tech.excluded.hours) }}</p>
                                    <ul class="foresight-bars">
                                        <li v-for="key in reasonKeys" :key="key">
                                            <span class="foresight-bar-label">{{ copy.exclReasons[key] }}</span>
                                            <span class="foresight-bar-track" aria-hidden="true"><span class="foresight-bar-fill excl" :style="{ width: barWidth(tech.excluded.reasons[key]) }"></span></span>
                                            <strong class="foresight-bar-value">{{ tech.excluded.reasons[key] || "–" }}<small>&nbsp;{{ copy.hoursShort }}</small></strong>
                                        </li>
                                    </ul>
                                    <p class="kpi-label foresight-subhead">{{ copy.exclLearned }}</p>
                                    <ul class="foresight-bars">
                                        <li v-for="key in ['snow', 'frost']" :key="key">
                                            <span class="foresight-bar-label">{{ copy.learnedReasons[key] }}</span>
                                            <span class="foresight-bar-track" aria-hidden="true"><span class="foresight-bar-fill learned" :style="{ width: barWidth(tech.excluded.learned[key]) }"></span></span>
                                            <strong class="foresight-bar-value">{{ tech.excluded.learned[key] || "–" }}<small>&nbsp;{{ copy.hoursShort }}</small></strong>
                                        </li>
                                    </ul>
                                </template>
                            </article>

                            <article class="glass-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ copy.modelTitle }}</h3><p class="chart-subtitle">{{ copy.modelSub }}</p></div>
                                    <span v-if="payload.is_demo" class="demo-chip">Demo</span>
                                </header>
                                <dl class="foresight-facts">
                                    <div><dt>{{ copy.m.arch }}</dt><dd>{{ tech.model?.layers ? copy.m.archV(tech.model.layers, tech.model.heads) : "–" }}</dd></div>
                                    <div><dt>{{ copy.m.params }}</dt><dd>{{ fmt(tech.model?.parameters, 0) }}</dd></div>
                                    <div><dt>{{ copy.m.features }}</dt><dd>{{ tech.model?.features ?? "–" }}</dd></div>
                                    <div><dt>{{ copy.m.lastRun }}</dt><dd>{{ formatTime(tech.last_forecast?.at, true) }}<template v-if="tech.last_forecast?.duration_s != null"> · {{ fmt(tech.last_forecast.duration_s) }} s</template></dd></div>
                                    <div><dt>{{ copy.m.schedule }}</dt><dd>{{ scheduleLine }}</dd></div>
                                    <div><dt>{{ copy.m.memory }}</dt><dd>{{ fmt(tech.memory?.rss_mb, 0) }} MB<template v-if="tech.memory?.peak_mb"> · {{ copy.m.peak(fmt(tech.memory.peak_mb, 0)) }}</template></dd></div>
                                    <div><dt>{{ copy.m.band }}</dt><dd>{{ tech.band?.calibrated ? copy.m.bandOwn(tech.band.days) : copy.m.bandSpread }}</dd></div>
                                    <div><dt>{{ copy.m.base }}</dt><dd>{{ tech.base_model?.active ? copy.m.on : copy.m.off }}<template v-if="tech.base_model?.id"> · {{ tech.base_model.id }}</template></dd></div>
                                    <div><dt>{{ copy.m.weather }}</dt><dd>{{ weatherSource }}</dd></div>
                                    <div><dt>{{ copy.m.version }}</dt><dd>{{ tech.codename || "–" }} · {{ tech.version || "–" }}</dd></div>
                                </dl>
                            </article>
                        </div>

                        <article class="glass-card">
                            <header class="chart-header">
                                <div><h3 class="chart-title">{{ copy.runsTitle }}</h3><p class="chart-subtitle">{{ copy.runsSub(tech.schedule?.learning_time) }}</p></div>
                                <span v-if="payload.is_demo" class="demo-chip">Demo</span>
                            </header>
                            <div v-if="!runs.length" class="empty-state">{{ copy.runsEmpty }}</div>
                            <div v-else class="table-wrapper">
                                <table>
                                    <thead><tr>
                                        <th>{{ copy.runsCols[0] }}</th><th>{{ copy.runsCols[1] }}</th>
                                        <th class="num">{{ copy.runsCols[2] }}</th><th class="num">{{ copy.runsCols[3] }}</th>
                                        <th class="num">{{ copy.runsCols[4] }}</th><th class="num">{{ copy.runsCols[5] }}</th>
                                        <th>{{ copy.runsCols[6] }}</th>
                                    </tr></thead>
                                    <tbody>
                                        <tr v-for="run in runs" :key="run.started_at">
                                            <td>{{ formatDay(run.started_at) }} <span class="chip foresight-kind">{{ copy.runKinds[run.kind] }}</span></td>
                                            <td>{{ formatTime(run.started_at) }}</td>
                                            <td class="num">{{ formatDuration(run.duration_s) }}</td>
                                            <td class="num">{{ run.cpu_s != null ? fmt(run.cpu_s, 0) + " s" : "–" }}</td>
                                            <td class="num">{{ run.days ?? "–" }}</td>
                                            <td class="num">{{ run.residuals ?? "–" }}</td>
                                            <td><span class="status-badge"><span class="foresight-dot" :class="run.status === 'ok' ? 'ok' : 'error'" aria-hidden="true"></span>{{ copy.runStatus[run.status] }}</span></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </article>
                    </template>

                    <article class="glass-card">
                        <header class="chart-header"><div><h3 class="chart-title">{{ copy.howTitle }}</h3></div></header>
                        <ul class="foresight-how">
                            <li v-for="line in copy.how" :key="line">{{ line }}</li>
                        </ul>
                    </article>
                </template>
            </section>
        `,
        setup() {
            const copy = Vue.computed(() => foresightCopy());
            const loading = Vue.ref(true);
            const error = Vue.ref(false);
            const payload = Vue.reactive({ is_demo: false, available: true, status: "ok", days: [], actual_today: [],
                accuracy: { days: [], tfs_mean: null, sfml_mean: null, band_hits: null, band_days: 0 }, tech: {} });
            const day = Vue.ref(0);
            const mainChart = Vue.ref(null);
            const groupChart = Vue.ref(null);
            const accChart = Vue.ref(null);
            const charts = new Map();
            let observer = null;

            const dayAt = (index) => {
                const target = new Date(`${payload.today}T12:00:00`);
                target.setDate(target.getDate() + index);
                const key = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(target.getDate()).padStart(2, "0")}`;
                return payload.days.find((entry) => entry.date === key) || null;
            };
            const current = Vue.computed(() => (payload.today ? dayAt(day.value) : null));
            const accuracy = Vue.computed(() => payload.accuracy || { days: [] });
            const tech = Vue.computed(() => payload.tech || {});
            const runs = Vue.computed(() => tech.value.runs || []);
            const lastRun = Vue.computed(() => runs.value.find((run) => run.status === "ok") || null);
            const reasonKeys = REASON_KEYS;

            const hubble = Vue.computed(() => {
                const c = copy.value;
                if (loading.value || error.value) return { tone: "idle", headline: c.sayHead, detail: c.sayIdle };
                if (!payload.available) return { tone: "warn", headline: c.offHead, detail: c.off };
                if (payload.status !== "ok") return { tone: "normal", headline: c.coldHead, detail: c.cold };
                const today = dayAt(0);
                const tone = payload.is_demo ? "demo" : "ok";
                if (!today) return { tone, headline: c.sayHead, detail: c.sayIdle };
                const sfml = today.sfml_kwh != null ? fmt(today.sfml_kwh) : "";
                return { tone, headline: c.sayHead, detail: c.say(fmt(today.p50), fmt(today.p10), fmt(today.p90), sfml) };
            });

            const sourceLine = Vue.computed(() => {
                const entry = current.value;
                if (!entry || payload.is_demo) return "";
                if (entry.source === "morning") return copy.value.sourceMorning(formatTime(entry.generated_at));
                if (entry.source === "remaining") return copy.value.sourceRemaining;
                return entry.generated_at ? copy.value.sourceCurrent(formatTime(entry.generated_at, true)) : "";
            });

            const bandLine = Vue.computed(() => {
                const band = tech.value.band;
                if (!band) return "–";
                return band.calibrated ? copy.value.bandYes(band.hours) : copy.value.bandNo(band.hours, band.min_hours);
            });

            const scheduleLine = Vue.computed(() => {
                const times = tech.value.schedule?.forecast_times || [];
                if (!times.length) return "–";
                return times.map((spec) => {
                    const match = /^sunrise-(\d+)$/.exec(String(spec));
                    return match ? copy.value.m.sunrise(match[1]) : spec;
                }).join(" · ");
            });

            const weatherSource = WEATHER_SOURCE;

            const barMax = Vue.computed(() => {
                const excluded = tech.value.excluded;
                if (!excluded) return 1;
                return Math.max(1, ...Object.values(excluded.reasons || {}), ...Object.values(excluded.learned || {}));
            });
            const barWidth = (hours) => `${Math.round(((Number(hours) || 0) / barMax.value) * 100)}%`;

            const color = (name, alpha) => window.sfmlThemeColor(name, alpha);
            const hourLabel = (hour) => `${String(hour).padStart(2, "0")}:00`;

            function mainOption(entry) {
                const c = copy.value;
                const hours = entry.hours.map((row) => row.hour);
                const actual = new Map((day.value === 0 ? payload.actual_today : []).map((row) => [row.hour, row.kwh]));
                const lo = entry.hours.map((row) => row.p10);
                const hi = entry.hours.map((row) => row.p90);
                const showNow = day.value === 0 && hours.includes(payload.now_hour);
                return {
                    grid: { left: 8, right: 16, top: 36, bottom: 8 },
                    legend: { top: 0, data: [c.chartIst, c.chartP50, c.chartP10] },
                    tooltip: { trigger: "axis", valueFormatter: (v) => (v == null ? "–" : `${fmt(v, 2)} kWh`) },
                    xAxis: { type: "category", data: hours.map(hourLabel), boundaryGap: false },
                    yAxis: { type: "value", name: c.kwh },
                    series: [
                        { name: "base", type: "line", data: lo, stack: "band", symbol: "none", showSymbol: false,
                          lineStyle: { opacity: 0 }, tooltip: { show: false }, silent: true },
                        { name: c.chartBand, type: "line", data: hi.map((v, i) => (v == null || lo[i] == null ? null : v - lo[i])),
                          stack: "band", symbol: "none", showSymbol: false, lineStyle: { opacity: 0 },
                          areaStyle: { color: color("--chart-band") }, tooltip: { show: false }, silent: true },
                        { name: c.chartP10, type: "line", data: lo, symbol: "none", showSymbol: false, lineStyle: { width: 1.5 } },
                        { name: c.chartP50, type: "line", data: entry.hours.map((row) => row.p50), symbol: "none",
                          showSymbol: false, smooth: 0.3, lineStyle: { width: 2 } },
                        { name: c.chartIst, type: "line", data: hours.map((h) => (actual.has(h) ? actual.get(h) : null)),
                          symbol: "none", showSymbol: false, connectNulls: false, lineStyle: { width: 2.5 },
                          areaStyle: { color: color("--chart-actual-fill") },
                          markLine: showNow ? { silent: true, symbol: "none", label: { show: false },
                              lineStyle: { color: color("--chart-now"), type: "solid", width: 1 },
                              data: [{ xAxis: hourLabel(payload.now_hour) }] } : undefined },
                    ],
                };
            }

            function groupOption(entry) {
                const c = copy.value;
                return {
                    grid: { left: 8, right: 24, top: 8, bottom: 8 },
                    tooltip: { trigger: "axis", valueFormatter: (v) => `${fmt(v)} kWh` },
                    xAxis: { type: "value", name: c.kwh },
                    yAxis: { type: "category", data: entry.groups.map((g) => g.label), inverse: true },
                    series: [
                        { name: c.chartP50, type: "bar", barWidth: 22, data: entry.groups.map((g) => g.p50),
                          itemStyle: { color: color("--chart-series-ai"), borderRadius: [0, 4, 4, 0] } },
                        { name: c.band, type: "custom", z: 3, tooltip: { show: false },
                          encode: { x: [1, 2], y: 0 }, data: entry.groups.map((g, i) => [i, g.p10, g.p90]),
                          renderItem: (_params, api) => {
                              const y = api.coord([0, api.value(0)])[1];
                              const x1 = api.coord([api.value(1), 0])[0];
                              const x2 = api.coord([api.value(2), 0])[0];
                              const style = { stroke: color("--text-secondary"), lineWidth: 1.5 };
                              return { type: "group", children: [
                                  { type: "line", shape: { x1, y1: y, x2, y2: y }, style },
                                  { type: "line", shape: { x1, y1: y - 7, x2: x1, y2: y + 7 }, style },
                                  { type: "line", shape: { x1: x2, y1: y - 7, x2, y2: y + 7 }, style },
                              ] };
                          } },
                    ],
                };
            }

            function accOption() {
                const c = copy.value;
                const rows = accuracy.value.days;
                return {
                    grid: { left: 8, right: 16, top: 36, bottom: 8 },
                    legend: { top: 0, data: [c.accChartIst, c.accChartFs] },
                    tooltip: { trigger: "axis", valueFormatter: (v) => (v == null ? "–" : `${fmt(v)} kWh`) },
                    xAxis: { type: "category", data: rows.map((row) => formatDay(`${row.date}T12:00:00`)) },
                    yAxis: { type: "value", name: c.kwh },
                    series: [
                        { name: c.accChartIst, type: "bar", barWidth: "55%", data: rows.map((row) => row.actual),
                          itemStyle: { color: color("--chart-actual", 0.55), borderRadius: [4, 4, 0, 0] } },
                        { name: c.accChartFs, type: "line", data: rows.map((row) => row.tfs), symbol: "none",
                          showSymbol: false, lineStyle: { width: 2 } },
                    ],
                };
            }

            function chartFor(key, el) {
                const existing = charts.get(key);
                if (existing && existing.el === el && !existing.chart.isDisposed?.()) return existing.chart;
                if (existing) existing.chart.dispose();
                if (!el) {
                    charts.delete(key);
                    return null;
                }
                const chart = window.echarts.init(el);
                charts.set(key, { el, chart });
                observer?.observe(el);
                return chart;
            }

            function render() {
                const entry = current.value;
                const main = chartFor("main", entry ? mainChart.value : null);
                if (main && entry) main.setOption(mainOption(entry), true);
                const groups = chartFor("groups", entry && entry.groups.length ? groupChart.value : null);
                if (groups) groups.setOption(groupOption(entry), true);
                const acc = chartFor("acc", accuracy.value.days.length ? accChart.value : null);
                if (acc) acc.setOption(accOption(), true);
            }

            async function load() {
                loading.value = true;
                error.value = false;
                try {
                    const response = await SFMLApi.fetch("/api/sfml_stats/modern/foresight",
                        { forceRefresh: true, ttl: 0, authenticated: true });
                    const data = response?.data || response || {};
                    Object.assign(payload, data);
                    if (!dayAt(day.value)) day.value = 0;
                } catch (_err) {
                    error.value = true;
                } finally {
                    loading.value = false;
                }
                await Vue.nextTick();
                render();
            }

            Vue.onMounted(() => {
                observer = new ResizeObserver(() => charts.forEach(({ chart }) => chart.resize()));
                load();
            });
            Vue.watch([day, copy], async () => {
                await Vue.nextTick();
                render();
            });
            Vue.onUnmounted(() => {
                observer?.disconnect();
                charts.forEach(({ chart }) => chart.dispose());
                charts.clear();
            });

            return {
                copy, loading, error, payload, day, current, accuracy, tech, runs, lastRun, reasonKeys, hubble,
                sourceLine, bandLine, scheduleLine, weatherSource, barWidth, dayAt, load, fmt, formatTime, formatDay,
                formatDuration, mainChart, groupChart, accChart,
            };
        },
    };
})();
