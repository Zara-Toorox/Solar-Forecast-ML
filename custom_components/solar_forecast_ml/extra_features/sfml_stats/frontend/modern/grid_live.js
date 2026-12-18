(() => {
    const GRID_LIVE_LICENSE_URL = "https://ko-fi.com/s/8bc3808d22";
    const GRID_LIVE_TEXT = {
        de: {
            tabs: ["Jetzt", "Heute & Prognose", "Import & Export", "Dein Haus", "Ausbau"],
            loading: "Netzdaten werden geladen …",
            failed: "Die Netzdaten konnten nicht geladen werden. Bitte später erneut versuchen.",
            lockedTitle: "Premium-Funktion",
            locked: "Stromnetz live zeigt Ampel, CO₂, Strommix, Import und Export Deutschlands und vergleicht sie mit deinem Haus. Dafür ist eine gültige Premium-Lizenz nötig.",
            lockedCta: "Lizenz ansehen",
            sayLoading: "Ich hole die aktuellen Netzdaten.",
            say: (sig, share, trade) => `Netz gerade ${sig}: ${share} % Ökostrom${trade ? `, ${trade}` : ""}`,
            sayGreen: (time) => time ? `Grün wird es wieder ab ${time} Uhr. Wer Verbraucher verschieben kann, nutzt dann saubereren und meist günstigeren Strom.` : "Heute wird die Ampel nicht mehr grün.",
            exports: (gw) => `Deutschland exportiert ${gw} GW`,
            imports: (gw) => `Deutschland importiert ${gw} GW`,
            signal: { 2: ["Grün", "viel Ökostrom im Netz"], 1: ["Gelb", "mittlerer Ökostromanteil"], 0: ["Rot", "wenig Ökostrom"], "-1": ["Rot", "Netzengpass"] },
            gridNow: "Netz jetzt", gridNowSub: (t) => `Deutschland, Strommix Stand ${t} Uhr`,
            share: "Ökostrom", co2: "CO₂ Netzstrom", price: "Börsenpreis", load: "Last DE",
            cleanest: "Sauberster Zeitpunkt bisher heute", exchange: "Stromaustausch mit Nachbarn",
            export: "Export", import: "Import", at: "Uhr",
            regional: "Dein Strompreis vor Ort", regionalSub: (plz, ort, land) => `PLZ ${plz} · ${ort}, ${land}`,
            regionalOff: "Regionale Werte (Haushaltspreis zur PLZ, günstigstes Fenster, Kraftwerksausfälle) kommen von stromnetz-live.de. Der Abruf ist ausgeschaltet.",
            regionalNoData: "stromnetz-live.de ist gerade nicht erreichbar.",
            perKwh: "ct/kWh brutto, Richtwert", cheapest: "Günstigstes Fenster heute", gridFee: (land) => `Netzentgelt ${land}`, fixed: "Festpreis-Schnitt DE",
            optional: "optional", toggle: "Regionale Daten von stromnetz-live.de abrufen", postal: "Postleitzahl", save: "Speichern", saved: "Gespeichert.",
            adminOnly: "Nur Administratoren können das ändern.", invalidPostal: "Bitte eine fünfstellige Postleitzahl eingeben.", saveFailed: (code) => code ? `Speichern fehlgeschlagen (${code}).` : "Speichern fehlgeschlagen.",
            trafficTitle: "Netzampel und CO₂ heute", trafficSub: "Ampel je Viertelstunde, CO₂ aus dem Strommix berechnet",
            legendGreen: "Grün: viel Ökostrom", legendYellow: "Gelb: mittel", legendRed: "Rot: wenig Ökostrom oder Engpass",
            seriesCo2: "CO₂ berechnet", seriesPrice: "Börsenpreis",
            tradeShort: "Import & Export", tradeShortSub: (t) => `Physikalisch, Stand ${t} Uhr`,
            outages: "Kraftwerksausfälle", outagesSub: "Gemeldete Nichtverfügbarkeiten ab 100 MW",
            outagesActive: "Meldungen aktiv", outagesMissing: "Leistung fehlt",
            outagesText: (pct) => `Das entspricht etwa ${pct} % der aktuellen Last. Fehlt viel Leistung, steigt oft der Börsenpreis.`,
            outagesOff: "Kommt von stromnetz-live.de. Schalte die regionalen Daten ein, um die Ausfälle zu sehen.",
            gridState: "Netzzustand vor Ort", gridStateSub: (plz) => `StromGedacht · PLZ ${plz}`,
            gridStateNone: "Nur für Postleitzahlen in Baden-Württemberg verfügbar. Trage oben deine Postleitzahl ein.",
            gridStates: { "-1": "superGrün", 1: "Grün", 3: "Orange", 4: "Rot" },
            gridStateText: "Bei Orange oder Rot bittet der Netzbetreiber, Verbrauch zu verschieben.",
            gridStateWarn: (time, name) => `Ab ${time} Uhr: ${name}`,
            fcTitle: "Wind und Sonne heute", fcSub: "Day-Ahead-Prognose Deutschland in GW",
            fcWind: "Wind (Prognose)", fcSolar: "Solar (Prognose)", fcLoad: "Verbrauch (Prognose)",
            solarPeak: "Solar-Spitze DE", windAvg: "Wind im Schnitt", ownPeak: "Deine PV-Spitze", ownTotal: "Deine Prognose heute",
            mixTitle: "Strommix heute", mixSub: "Öffentliche Nettoerzeugung Deutschland in GW",
            mixWind: "Wind", mixSolar: "Solar", mixBio: "Biomasse & Wasser", mixFossil: "Fossil & Sonstige", mixLoad: "Verbrauch",
            flowsTitle: "Austausch je Nachbarland", flowsSub: (t) => `Physikalische Flüsse, Stand ${t} Uhr · + Import, − Export`,
            explainTitle: "Was heißt das?", explainSub: "Handel und Physik sind zweierlei",
            biggestBuyer: "Größter Abnehmer", biggestSupplier: "Größter Lieferant", planned: "Heute gehandelt (Plan)",
            explain: "Der Handel ist am Vortag geplant und steht für den ganzen Tag fest. Die physikalischen Flüsse sind gemessen und kommen mit rund einer Stunde Verzug.",
            tradeTitle: "Import und Export heute", tradeSub: "Summe aller Grenzen in GW · über null Import, unter null Export",
            tradePlan: "Handel (Plan)", tradePhysical: "Physikalisch (gemessen)", now: "jetzt",
            houseTitle: "Dein Haus gegen Deutschland", houseSub: (y) => `7-Tage-Schnitt: deine Autarkie und der Ökostrom-Anteil im Netz, ${y}`,
            houseSeries: "Deine Autarkie", gridSeries: "Ökostrom im Netz DE",
            betterDays: "Tage grüner als das Netz", of: (n) => `von ${n}`, houseAvg: "Deine Autarkie Ø", gridAvg: "Ökostrom DE Ø",
            avoidedTitle: "CO₂ vermieden", avoidedSub: "Dein PV-Strom mal CO₂ des Netzes zur selben Stunde",
            avoidedMonth: "Dieser Monat", avoidedYear: (y) => `Seit 1.1.${y}`,
            avoidedText: "Berechnet aus dem Strommix mit Lebenszyklus-Faktoren nach IPCC.",
            historyLoading: "Die CO₂-Werte der Vormonate werden im Hintergrund geladen. Die Summe wächst beim nächsten Aufruf.",
            importTitle: "Dein Netzbezug heute", importSub: "Mit dem CO₂ des Netzstroms je Stunde",
            importKwh: "Netzbezug", importCo2: "CO₂ dafür",
            importText: "Eigener PV-Strom zählt mit 0 g. So siehst du, was Speicher und verschobene Verbraucher einsparen.",
            buildTitle: "Ausbau in Deutschland", buildSub: (y) => `Installierte Leistung ${y}`,
            buildSolar: "Solar (AC)", buildWindOn: "Wind an Land", buildWindOff: "Wind auf See", buildBattery: "Batteriespeicher", buildBio: "Biomasse",
            since: (y) => `seit ${y}`, capacity: (v, y, p) => `Speicherkapazität: ${v} GWh (${y}: ${p} GWh).`,
            pending: (source, names) => `${source} hat für diesen Zeitraum noch keine Daten veröffentlicht (${names}). Die Anzeige wird automatisch nachgeladen.`,
            unavailable: (source, names) => `Der Abruf bei ${source} ist gerade fehlgeschlagen (${names}). Er wird später erneut versucht.`,
            mixDelay: "Der Strommix erscheint mit Verzögerung.",
            parts: { mix: "Strommix", signal: "Netzampel", price: "Börsenpreis", physical: "gemessene Flüsse", commercial: "geplanter Handel", solar: "Solarprognose", wind_onshore: "Windprognose an Land", wind_offshore: "Windprognose auf See", load: "Verbrauchsprognose", installed: "installierte Leistung", ren_daily: "Ökostromanteil", current: "Strommix dieses Monats", history: "Strommix der Vormonate" },
            houseEmpty: "Für dein Haus liegen in diesem Zeitraum noch keine Tageswerte vor.",
            countries: { austria: "Österreich", belgium: "Belgien", czech_republic: "Tschechien", denmark: "Dänemark", france: "Frankreich", luxembourg: "Luxemburg", netherlands: "Niederlande", norway: "Norwegen", poland: "Polen", sweden: "Schweden", switzerland: "Schweiz" },
        },
        en: {
            tabs: ["Now", "Today & forecast", "Imports & exports", "Your home", "Expansion"],
            loading: "Loading grid data …",
            failed: "The grid data could not be loaded. Please try again later.",
            lockedTitle: "Premium feature",
            locked: "Grid live shows Germany's traffic light, CO₂, power mix, imports and exports and compares them with your home. A valid Premium licence is required.",
            lockedCta: "View licence",
            sayLoading: "Fetching the current grid data.",
            say: (sig, share, trade) => `Grid is ${sig}: ${share} % renewable${trade ? `, ${trade}` : ""}`,
            sayGreen: (time) => time ? `It turns green again from ${time}. Shift flexible loads there for cleaner and usually cheaper power.` : "The light will not turn green again today.",
            exports: (gw) => `Germany exports ${gw} GW`,
            imports: (gw) => `Germany imports ${gw} GW`,
            signal: { 2: ["green", "high renewable share"], 1: ["yellow", "average renewable share"], 0: ["red", "low renewable share"], "-1": ["red", "grid congestion"] },
            gridNow: "Grid now", gridNowSub: (t) => `Germany, power mix as of ${t}`,
            share: "Renewables", co2: "CO₂ grid power", price: "Spot price", load: "Load DE",
            cleanest: "Cleanest time so far today", exchange: "Exchange with neighbours",
            export: "export", import: "import", at: "",
            regional: "Your local electricity price", regionalSub: (plz, ort, land) => `Postcode ${plz} · ${ort}, ${land}`,
            regionalOff: "Regional values (household price by postcode, cheapest window, plant outages) come from stromnetz-live.de. Fetching is switched off.",
            regionalNoData: "stromnetz-live.de cannot be reached right now.",
            perKwh: "ct/kWh gross, guide value", cheapest: "Cheapest window today", gridFee: (land) => `Grid fee ${land}`, fixed: "Fixed-price average DE",
            optional: "optional", toggle: "Fetch regional data from stromnetz-live.de", postal: "Postcode", save: "Save", saved: "Saved.",
            adminOnly: "Only administrators can change this.", invalidPostal: "Please enter a five-digit postcode.", saveFailed: (code) => code ? `Saving failed (${code}).` : "Saving failed.",
            trafficTitle: "Traffic light and CO₂ today", trafficSub: "Light per quarter hour, CO₂ calculated from the power mix",
            legendGreen: "Green: high renewables", legendYellow: "Yellow: average", legendRed: "Red: low renewables or congestion",
            seriesCo2: "CO₂ calculated", seriesPrice: "Spot price",
            tradeShort: "Imports & exports", tradeShortSub: (t) => `Physical, as of ${t}`,
            outages: "Plant outages", outagesSub: "Reported unavailabilities from 100 MW",
            outagesActive: "Active reports", outagesMissing: "Capacity missing",
            outagesText: (pct) => `That is about ${pct} % of the current load. When much capacity is missing, the spot price often rises.`,
            outagesOff: "Comes from stromnetz-live.de. Switch on regional data to see outages.",
            gridState: "Local grid state", gridStateSub: (plz) => `StromGedacht · postcode ${plz}`,
            gridStateNone: "Only available for postcodes in Baden-Württemberg. Enter your postcode above.",
            gridStates: { "-1": "super green", 1: "green", 3: "orange", 4: "red" },
            gridStateText: "On orange or red the grid operator asks to shift consumption.",
            gridStateWarn: (time, name) => `From ${time}: ${name}`,
            fcTitle: "Wind and sun today", fcSub: "Day-ahead forecast Germany in GW",
            fcWind: "Wind (forecast)", fcSolar: "Solar (forecast)", fcLoad: "Load (forecast)",
            solarPeak: "Solar peak DE", windAvg: "Wind average", ownPeak: "Your PV peak", ownTotal: "Your forecast today",
            mixTitle: "Power mix today", mixSub: "Public net generation Germany in GW",
            mixWind: "Wind", mixSolar: "Solar", mixBio: "Biomass & hydro", mixFossil: "Fossil & other", mixLoad: "Load",
            flowsTitle: "Exchange per neighbour", flowsSub: (t) => `Physical flows, as of ${t} · + import, − export`,
            explainTitle: "What does it mean?", explainSub: "Trading and physics differ",
            biggestBuyer: "Largest buyer", biggestSupplier: "Largest supplier", planned: "Traded today (schedule)",
            explain: "Trading is scheduled the day before and fixed for the whole day. Physical flows are measured and arrive about one hour late.",
            tradeTitle: "Imports and exports today", tradeSub: "Sum of all borders in GW · above zero import, below zero export",
            tradePlan: "Trading (schedule)", tradePhysical: "Physical (measured)", now: "now",
            houseTitle: "Your home versus Germany", houseSub: (y) => `7-day average: your self-sufficiency and the renewable share of the grid, ${y}`,
            houseSeries: "Your self-sufficiency", gridSeries: "Renewables in the DE grid",
            betterDays: "Days greener than the grid", of: (n) => `of ${n}`, houseAvg: "Your self-sufficiency Ø", gridAvg: "Renewables DE Ø",
            avoidedTitle: "CO₂ avoided", avoidedSub: "Your PV energy times grid CO₂ of the same hour",
            avoidedMonth: "This month", avoidedYear: (y) => `Since 1 Jan ${y}`,
            avoidedText: "Calculated from the power mix with IPCC life-cycle factors.",
            historyLoading: "CO₂ values of earlier months are loading in the background. The total grows on the next visit.",
            importTitle: "Your grid import today", importSub: "With grid CO₂ per hour",
            importKwh: "Grid import", importCo2: "CO₂ for it",
            importText: "Your own PV counts as 0 g. This shows what storage and shifted loads save.",
            buildTitle: "Expansion in Germany", buildSub: (y) => `Installed capacity ${y}`,
            buildSolar: "Solar (AC)", buildWindOn: "Wind onshore", buildWindOff: "Wind offshore", buildBattery: "Battery storage", buildBio: "Biomass",
            since: (y) => `since ${y}`, capacity: (v, y, p) => `Storage capacity: ${v} GWh (${y}: ${p} GWh).`,
            pending: (source, names) => `${source} has yet to publish data for this period (${names}). The display will update automatically.`,
            unavailable: (source, names) => `Data from ${source} could not be retrieved (${names}). The request will be retried later.`,
            mixDelay: "Power mix figures are published with a delay.",
            parts: { mix: "power mix", signal: "grid traffic light", price: "spot price", physical: "measured flows", commercial: "scheduled trade", solar: "solar forecast", wind_onshore: "onshore wind forecast", wind_offshore: "offshore wind forecast", load: "load forecast", installed: "installed capacity", ren_daily: "renewable share", current: "this month's power mix", history: "power mix for previous months" },
            houseEmpty: "Your home has no daily readings for this period yet.",
            countries: { austria: "Austria", belgium: "Belgium", czech_republic: "Czechia", denmark: "Denmark", france: "France", luxembourg: "Luxembourg", netherlands: "Netherlands", norway: "Norway", poland: "Poland", sweden: "Sweden", switzerland: "Switzerland" },
        },
        pl: {
            tabs: ["Teraz", "Dziś i prognoza", "Import i eksport", "Twój dom", "Rozbudowa"],
            loading: "Ładowanie danych sieci …",
            failed: "Nie udało się załadować danych sieci. Spróbuj ponownie później.",
            lockedTitle: "Funkcja Premium",
            locked: "Sieć na żywo pokazuje sygnał, CO₂, miks energii, import i eksport Niemiec oraz porównuje je z Twoim domem. Wymagana jest ważna licencja Premium.",
            lockedCta: "Zobacz licencję",
            sayLoading: "Pobieram aktualne dane sieci.",
            say: (sig, share, trade) => `Sieć teraz: ${sig}, ${share} % OZE${trade ? `, ${trade}` : ""}`,
            sayGreen: (time) => time ? `Zielono będzie znowu od ${time}. Przesuń elastyczne odbiorniki na ten czas.` : "Dziś sygnał nie będzie już zielony.",
            exports: (gw) => `Niemcy eksportują ${gw} GW`,
            imports: (gw) => `Niemcy importują ${gw} GW`,
            signal: { 2: ["zielony", "dużo OZE w sieci"], 1: ["żółty", "średni udział OZE"], 0: ["czerwony", "mało OZE"], "-1": ["czerwony", "przeciążenie sieci"] },
            gridNow: "Sieć teraz", gridNowSub: (t) => `Niemcy, miks energii z ${t}`,
            share: "OZE", co2: "CO₂ w sieci", price: "Cena giełdowa", load: "Obciążenie DE",
            cleanest: "Najczystszy moment dziś", exchange: "Wymiana z sąsiadami",
            export: "eksport", import: "import", at: "",
            regional: "Twoja lokalna cena prądu", regionalSub: (plz, ort, land) => `Kod ${plz} · ${ort}, ${land}`,
            regionalOff: "Wartości regionalne (cena dla kodu pocztowego, najtańsze okno, awarie elektrowni) pochodzą z stromnetz-live.de. Pobieranie jest wyłączone.",
            regionalNoData: "stromnetz-live.de jest teraz niedostępne.",
            perKwh: "ct/kWh brutto, orientacyjnie", cheapest: "Najtańsze okno dziś", gridFee: (land) => `Opłata sieciowa ${land}`, fixed: "Średnia cena stała DE",
            optional: "opcjonalnie", toggle: "Pobieraj dane regionalne z stromnetz-live.de", postal: "Kod pocztowy", save: "Zapisz", saved: "Zapisano.",
            adminOnly: "Tylko administratorzy mogą to zmienić.", invalidPostal: "Podaj pięciocyfrowy kod pocztowy.", saveFailed: (code) => code ? `Zapis nie powiódł się (${code}).` : "Zapis nie powiódł się.",
            trafficTitle: "Sygnał i CO₂ dziś", trafficSub: "Sygnał co kwadrans, CO₂ obliczone z miksu energii",
            legendGreen: "Zielony: dużo OZE", legendYellow: "Żółty: średnio", legendRed: "Czerwony: mało OZE lub przeciążenie",
            seriesCo2: "CO₂ obliczone", seriesPrice: "Cena giełdowa",
            tradeShort: "Import i eksport", tradeShortSub: (t) => `Fizycznie, stan ${t}`,
            outages: "Awarie elektrowni", outagesSub: "Zgłoszone niedostępności od 100 MW",
            outagesActive: "Aktywne zgłoszenia", outagesMissing: "Brakująca moc",
            outagesText: (pct) => `To około ${pct} % bieżącego obciążenia. Gdy brakuje dużo mocy, cena giełdowa często rośnie.`,
            outagesOff: "Pochodzi z stromnetz-live.de. Włącz dane regionalne, aby zobaczyć awarie.",
            gridState: "Stan sieci lokalnie", gridStateSub: (plz) => `StromGedacht · kod ${plz}`,
            gridStateNone: "Dostępne tylko dla kodów pocztowych w Badenii-Wirtembergii. Wpisz swój kod powyżej.",
            gridStates: { "-1": "super zielony", 1: "zielony", 3: "pomarańczowy", 4: "czerwony" },
            gridStateText: "Przy pomarańczowym lub czerwonym operator prosi o przesunięcie zużycia.",
            gridStateWarn: (time, name) => `Od ${time}: ${name}`,
            fcTitle: "Wiatr i słońce dziś", fcSub: "Prognoza day-ahead Niemcy w GW",
            fcWind: "Wiatr (prognoza)", fcSolar: "Słońce (prognoza)", fcLoad: "Zużycie (prognoza)",
            solarPeak: "Szczyt PV DE", windAvg: "Wiatr średnio", ownPeak: "Twój szczyt PV", ownTotal: "Twoja prognoza dziś",
            mixTitle: "Miks energii dziś", mixSub: "Publiczna produkcja netto Niemcy w GW",
            mixWind: "Wiatr", mixSolar: "Słońce", mixBio: "Biomasa i woda", mixFossil: "Paliwa kopalne i inne", mixLoad: "Zużycie",
            flowsTitle: "Wymiana z każdym sąsiadem", flowsSub: (t) => `Przepływy fizyczne, stan ${t} · + import, − eksport`,
            explainTitle: "Co to znaczy?", explainSub: "Handel i fizyka to dwie różne rzeczy",
            biggestBuyer: "Największy odbiorca", biggestSupplier: "Największy dostawca", planned: "Handel dziś (plan)",
            explain: "Handel jest planowany dzień wcześniej i ustalony na cały dzień. Przepływy fizyczne są mierzone i docierają z około godzinnym opóźnieniem.",
            tradeTitle: "Import i eksport dziś", tradeSub: "Suma wszystkich granic w GW · powyżej zera import, poniżej eksport",
            tradePlan: "Handel (plan)", tradePhysical: "Fizycznie (zmierzone)", now: "teraz",
            houseTitle: "Twój dom a Niemcy", houseSub: (y) => `Średnia 7-dniowa: Twoja autarkia i udział OZE w sieci, ${y}`,
            houseSeries: "Twoja autarkia", gridSeries: "OZE w sieci DE",
            betterDays: "Dni bardziej zielone niż sieć", of: (n) => `z ${n}`, houseAvg: "Twoja autarkia Ø", gridAvg: "OZE DE Ø",
            avoidedTitle: "Uniknięte CO₂", avoidedSub: "Twoja energia PV razy CO₂ sieci w tej samej godzinie",
            avoidedMonth: "Ten miesiąc", avoidedYear: (y) => `Od 1.1.${y}`,
            avoidedText: "Obliczone z miksu energii ze współczynnikami cyklu życia IPCC.",
            historyLoading: "Wartości CO₂ z poprzednich miesięcy ładują się w tle. Suma wzrośnie przy następnym otwarciu.",
            importTitle: "Twój pobór z sieci dziś", importSub: "Z CO₂ sieci w każdej godzinie",
            importKwh: "Pobór z sieci", importCo2: "CO₂",
            importText: "Własna energia PV liczy się jako 0 g. Widać, ile oszczędza magazyn i przesunięte odbiorniki.",
            buildTitle: "Rozbudowa w Niemczech", buildSub: (y) => `Moc zainstalowana ${y}`,
            buildSolar: "PV (AC)", buildWindOn: "Wiatr na lądzie", buildWindOff: "Wiatr na morzu", buildBattery: "Magazyny bateryjne", buildBio: "Biomasa",
            since: (y) => `od ${y}`, capacity: (v, y, p) => `Pojemność magazynów: ${v} GWh (${y}: ${p} GWh).`,
            pending: (source, names) => `${source} nie opublikował jeszcze danych za ten okres (${names}). Widok zostanie zaktualizowany automatycznie.`,
            unavailable: (source, names) => `Nie udało się pobrać danych z ${source} (${names}). Próba zostanie ponowiona później.`,
            mixDelay: "Dane o miksie energii pojawiają się z opóźnieniem.",
            parts: { mix: "miks energii", signal: "sygnał sieci", price: "cena giełdowa", physical: "zmierzone przepływy", commercial: "plan handlu", solar: "prognoza słoneczna", wind_onshore: "prognoza wiatrowa na lądzie", wind_offshore: "prognoza wiatrowa na morzu", load: "prognoza zużycia", installed: "moc zainstalowana", ren_daily: "udział OZE", current: "miks energii w tym miesiącu", history: "miks energii z poprzednich miesięcy" },
            houseEmpty: "Brak dziennych odczytów dla Twojego domu za ten okres.",
            countries: { austria: "Austria", belgium: "Belgia", czech_republic: "Czechy", denmark: "Dania", france: "Francja", luxembourg: "Luksemburg", netherlands: "Holandia", norway: "Norwegia", poland: "Polska", sweden: "Szwecja", switzerland: "Szwajcaria" },
        },
    };

    const gridLiveColor = (token, alpha) => window.sfmlThemeColor?.(token, alpha);
    const gridLiveRolling = (values) => values.map((_value, index) => {
        const window7 = values.slice(Math.max(0, index - 6), index + 1).filter((v) => v != null);
        return window7.length ? Math.round(window7.reduce((a, b) => a + b, 0) / window7.length * 10) / 10 : null;
    });

    const GridLivePage = {
        components: {
            GridLiveNotice: {
                props: ["area", "only", "texts"],
                computed: {
                    messages() {
                        if (!this.area) return [];
                        const groups = { pending: [], unavailable: [] };
                        for (const [key, part] of Object.entries(this.area.parts || {})) {
                            if (this.only && !this.only.includes(key)) continue;
                            const reason = part.reason || part.status;
                            if (groups[reason]) groups[reason].push(key);
                        }
                        return Object.entries(groups).filter(([, keys]) => keys.length).map(([reason, keys]) => {
                            const names = keys.map((key) => this.texts.parts[key]).join(", ");
                            const message = this.texts[reason](this.area.source, names);
                            return reason === "pending" && keys.includes("mix") ? message + " " + this.texts.mixDelay : message;
                        });
                    },
                },
                template: `<p v-for="message in messages" :key="message" class="grid-live-text" role="status">{{ message }}</p>`,
            },
        },
        props: ["liveData", "config", "initialSection"],
        emits: ["navigate"],
        setup() {
            const { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } = Vue;
            const t = computed(() => GRID_LIVE_TEXT[window.SFMLI18n?.current] || GRID_LIVE_TEXT.en);
            const fmt = (value, digits = 1) => (value == null || Number.isNaN(Number(value)) ? "–" : window.SFMLI18n.formatNumber(Number(value), digits));
            const tab = ref(0);
            const state = ref("loading");
            const data = ref(null);
            const form = ref({ regional: false, postal: "" });
            const formMessage = ref("");
            const saving = ref(false);
            const isAdmin = ref(true);
            const charts = new Map();
            let observer = null;
            let timer = null;
            let disposed = false;

            const today = computed(() => data.value?.today || null);
            const trade = computed(() => data.value?.trade || null);
            const regional = computed(() => data.value?.regional || null);
            const house = computed(() => data.value?.house || null);
            const installed = computed(() => data.value?.installed || null);
            const forecast = computed(() => data.value?.forecast || null);
            const gridState = computed(() => data.value?.grid_state || null);
            const settings = computed(() => data.value?.settings || { regional_enabled: false, postal_code: null });

            const slots = computed(() => data.value?.slots || today.value?.slots || []);
            const hasValues = (series) => series?.some((value) => value != null);
            const mixStamp = computed(() => {
                const stamp = today.value?.mix_as_of;
                if (stamp == null) return today.value?.latest_time || "";
                const options = { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
                const when = new Date(stamp * 1000);
                const now = new Date(data.value.generated_at);
                const day = new Intl.DateTimeFormat("en-CA", { timeZone: options.timeZone });
                if (day.format(when) !== day.format(now)) Object.assign(options, { day: "2-digit", month: "2-digit", year: "numeric" });
                return new Intl.DateTimeFormat(window.SFMLI18n?.current || "en", options).format(when);
            });
            const mixGroups = { wind: "mixWind", solar: "mixSolar", bio_hydro: "mixBio", fossil: "mixFossil" };
            const hasMixCurve = computed(() => Object.values(today.value?.mix || {}).some(hasValues));
            const signalNow = computed(() => today.value?.now?.signal ?? null);
            const signalInfo = computed(() => t.value.signal[signalNow.value] || ["–", ""]);
            const flowWord = (gw) => (gw < 0 ? t.value.export : t.value.import);
            const tradeSentence = computed(() => {
                const gw = trade.value?.sum_gw;
                if (gw == null) return "";
                return gw < 0 ? t.value.exports(fmt(Math.abs(gw), 1)) : t.value.imports(fmt(gw, 1));
            });
            const sayHeadline = computed(() => (signalNow.value != null && today.value?.now?.share != null
                ? t.value.say(signalInfo.value[0], fmt(today.value.now.share, 0), tradeSentence.value)
                : state.value === "loading" ? t.value.sayLoading : t.value.gridNow));
            const sayDetail = computed(() => (signalNow.value != null ? t.value.sayGreen(today.value.next_green) : ""));
            const sayTone = computed(() => (signalNow.value === 2 ? "ok" : signalNow.value === 1 ? "normal" : signalNow.value == null ? "idle" : "warn"));

            const cleanest = computed(() => {
                const co2 = today.value?.co2 || [];
                let best = null;
                co2.forEach((value, index) => {
                    if (value != null && (best == null || value < co2[best])) best = index;
                });
                return best == null ? null : { time: today.value.slots[best], value: co2[best] };
            });
            const countryName = (id) => t.value.countries[id] || id;
            const topFlows = computed(() => (trade.value?.countries || []).slice(0, 3));
            const biggestSupplier = computed(() => {
                const list = trade.value?.countries || [];
                const last = list[list.length - 1];
                return last && last.gw > 0 ? last : null;
            });
            const plannedGwh = computed(() => {
                const values = (trade.value?.commercial || []).filter((v) => v != null);
                return values.length ? values.reduce((a, b) => a + b, 0) / 4 : null;
            });
            const outagePct = computed(() => {
                const mw = regional.value?.remit_unavailable_mw;
                const load = today.value?.now?.load_gw;
                return mw != null && load ? (mw / 1000 / load) * 100 : null;
            });
            const solarPeak = computed(() => {
                const values = forecast.value?.solar || [];
                let best = null;
                values.forEach((value, index) => {
                    if (value != null && (best == null || value > values[best])) best = index;
                });
                return best == null ? null : { gw: values[best], time: slots.value[best] || "" };
            });
            const windAvg = computed(() => {
                const values = (forecast.value?.wind || []).filter((v) => v != null);
                return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
            });
            const buildRows = computed(() => {
                const values = installed.value?.values || {};
                const max = Math.max(values.solar_ac?.[1] || 0, values.wind_onshore?.[1] || 0, 1);
                return [
                    ["buildSolar", "solar_ac"], ["buildWindOn", "wind_onshore"], ["buildWindOff", "wind_offshore"],
                    ["buildBattery", "battery_storage_power"], ["buildBio", "biomass"],
                ].filter(([, key]) => values[key]?.[1] != null).map(([label, key]) => ({
                    label: t.value[label],
                    now: values[key][1],
                    delta: values[key][0] != null ? values[key][1] - values[key][0] : null,
                    width: Math.min(100, (values[key][1] / max) * 100),
                }));
            });
            const capacity = computed(() => installed.value?.values?.battery_storage_capacity || null);

            const load = async () => {
                const wantHouse = tab.value === 3 ? "1" : "0";
                try {
                    const path = `/api/sfml_stats/modern/grid_live?house=${wantHouse}`;
                    const body = await window.SFMLApi.fetch(path, { forceRefresh: true });
                    if (disposed) return;
                    if (body?.error?.code === "premium_required") {
                        state.value = "locked";
                        return;
                    }
                    if (!body?.success) {
                        state.value = data.value ? "ready" : "error";
                        return;
                    }
                    data.value = body.data;
                    form.value = { regional: !!body.data.settings?.regional_enabled, postal: body.data.settings?.postal_code || "" };
                    state.value = "ready";
                    await nextTick();
                    renderCharts();
                } catch (error) {
                    if (disposed) return;
                    if (error?.code === "premium_required" || error?.body?.error?.code === "premium_required"
                        || error?.status_code === 403 || error?.status === 403 || /^HTTP 403\b/.test(error?.message)) {
                        state.value = "locked";
                        return;
                    }
                    state.value = data.value ? "ready" : "error";
                }
            };

            const save = async () => {
                formMessage.value = "";
                const postal = form.value.postal.trim();
                if (postal && !/^\d{5}$/.test(postal)) {
                    formMessage.value = t.value.invalidPostal;
                    return;
                }
                saving.value = true;
                try {
                    const body = await window.SFMLApi.postAuthenticated("/api/sfml_stats/grid_live/settings", {
                        regional_enabled: form.value.regional,
                        postal_code: postal || null,
                    });
                    if (!body?.success) throw body?.error || new Error();
                    formMessage.value = t.value.saved;
                    await load();
                } catch (error) {
                    const code = error?.code;
                    if (code === "admin_required") isAdmin.value = false;
                    const message = t.value.saveFailed(code);
                    formMessage.value = code === "invalid_postal_code" ? `${message} ${t.value.invalidPostal}` : message;
                } finally {
                    saving.value = false;
                }
            };

            const chartRefs = {};
            const setChart = (name) => (el) => { chartRefs[name] = el; };
            const chartFor = (name) => {
                const el = chartRefs[name];
                if (!el || !window.echarts) return null;
                let chart = charts.get(name);
                if (chart && chart.getDom() !== el) {
                    chart.dispose();
                    chart = null;
                }
                if (!chart) {
                    chart = window.echarts.init(el);
                    charts.set(name, chart);
                    observer?.observe(el);
                }
                return chart;
            };
            const baseOption = (labels, unit, interval = 15) => ({
                animation: false,
                grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
                legend: { top: 0, right: 0 },
                tooltip: { trigger: "axis", valueFormatter: (value) => (value == null ? "–" : `${fmt(value, 1)} ${unit}`) },
                xAxis: { type: "category", boundaryGap: false, data: labels, axisLabel: { interval } },
                yAxis: { type: "value", name: unit },
            });
            const nowLine = (label) => ({
                symbol: "none",
                label: { show: true, formatter: t.value.now, fontSize: 12 },
                lineStyle: { type: "solid", width: 1, color: gridLiveColor("--chart-now") },
                data: [{ xAxis: label }],
            });
            const areaSeries = (name, values, token, stack) => ({
                name, type: "line", stack, data: values, showSymbol: false, connectNulls: false,
                lineStyle: { width: 1, color: gridLiveColor(token) }, itemStyle: { color: gridLiveColor(token) },
                areaStyle: { color: gridLiveColor(token, 0.55) },
            });
            const dashedSeries = (name, values, token) => ({
                name, type: "line", data: values, showSymbol: false, connectNulls: false,
                lineStyle: { width: 2, type: "dashed", color: gridLiveColor(token) }, itemStyle: { color: gridLiveColor(token) },
            });

            const renderCharts = () => {
                if (disposed || state.value !== "ready") return;
                const nowLabel = slots.value[data.value?.now_index ?? today.value?.now_index];
                if (tab.value === 0 && today.value) {
                    const chart = chartFor("co2");
                    if (chart) {
                        const option = baseOption(slots.value, "g/kWh");
                        option.yAxis = [
                            { type: "value", name: "g/kWh", scale: true },
                            { type: "value", name: "ct/kWh", scale: true, splitLine: { show: false } },
                        ];
                        option.series = [
                            { name: t.value.seriesCo2, type: "line", data: today.value.co2, showSymbol: false, connectNulls: false,
                              lineStyle: { width: 2.5, color: gridLiveColor("--chart-actual") }, itemStyle: { color: gridLiveColor("--chart-actual") },
                              areaStyle: { color: gridLiveColor("--chart-actual-fill") }, markLine: nowLine(nowLabel),
                              tooltip: { valueFormatter: (v) => (v == null ? "–" : `${fmt(v, 0)} g/kWh`) } },
                            { name: t.value.seriesPrice, type: "line", yAxisIndex: 1, data: today.value.price_ct, showSymbol: false,
                              lineStyle: { width: 2, type: "dashed", color: gridLiveColor("--chart-price-normal") }, itemStyle: { color: gridLiveColor("--chart-price-normal") },
                              tooltip: { valueFormatter: (v) => (v == null ? "–" : `${fmt(v, 1)} ct/kWh`) } },
                        ];
                        chart.setOption(option, true);
                    }
                }
                if (tab.value === 1) {
                    const fc = chartFor("forecast");
                    if (fc && forecast.value) {
                        const option = baseOption(slots.value, "GW");
                        option.series = [
                            { ...areaSeries(t.value.fcWind, forecast.value.wind, "--steel", "fc"), markLine: nowLine(nowLabel) },
                            areaSeries(t.value.fcSolar, forecast.value.solar, "--solar", "fc"),
                            dashedSeries(t.value.fcLoad, forecast.value.load, "--house"),
                        ];
                        fc.setOption(option, true);
                    }
                    const mix = chartFor("mix");
                    if (mix && today.value) {
                        const option = baseOption(slots.value, "GW");
                        option.series = [
                            areaSeries(t.value.mixWind, today.value.mix.wind, "--steel", "mix"),
                            areaSeries(t.value.mixSolar, today.value.mix.solar, "--solar", "mix"),
                            areaSeries(t.value.mixBio, today.value.mix.bio_hydro, "--tone-sage", "mix"),
                            areaSeries(t.value.mixFossil, today.value.mix.fossil, "--text-muted", "mix"),
                            dashedSeries(t.value.mixLoad, today.value.mix.load, "--house"),
                        ];
                        mix.setOption(option, true);
                    }
                }
                if (tab.value === 2 && trade.value) {
                    const flows = chartFor("flows");
                    if (flows) {
                        const list = [...trade.value.countries].reverse();
                        flows.setOption({
                            animation: false,
                            grid: { left: 8, right: 40, top: 8, bottom: 8, containLabel: true },
                            tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v) => `${fmt(v, 2)} GW` },
                            xAxis: { type: "value", name: "GW" },
                            yAxis: { type: "category", data: list.map((item) => countryName(item.id)), axisTick: { show: false } },
                            series: [{
                                type: "bar", barWidth: 14,
                                data: list.map((item) => ({ value: item.gw, itemStyle: { color: gridLiveColor(item.gw < 0 ? "--tone-sage" : "--steel"), borderRadius: 2 } })),
                                label: { show: true, position: "right", fontSize: 12, formatter: (p) => fmt(p.value, 1) },
                            }],
                        }, true);
                    }
                    const line = chartFor("trade");
                    if (line) {
                        const option = baseOption(slots.value, "GW");
                        option.series = [
                            { name: t.value.tradePlan, type: "line", data: trade.value.commercial, showSymbol: false,
                              lineStyle: { width: 2.5, color: gridLiveColor("--steel") }, itemStyle: { color: gridLiveColor("--steel") },
                              markLine: nowLine(nowLabel) },
                            dashedSeries(t.value.tradePhysical, trade.value.physical, "--tone-sage"),
                        ];
                        line.setOption(option, true);
                    }
                }
                if (tab.value === 3 && house.value?.days?.length) {
                    const chart = chartFor("house");
                    if (chart) {
                        const labels = house.value.days.map((day) => `${day.slice(8, 10)}.${day.slice(5, 7)}.`);
                        const option = baseOption(labels, "%", 30);
                        option.series = [
                            { name: t.value.gridSeries, type: "line", data: gridLiveRolling(house.value.grid), showSymbol: false,
                              lineStyle: { width: 1.5, type: "dashed", color: gridLiveColor("--chart-forecast") }, itemStyle: { color: gridLiveColor("--chart-forecast") } },
                            { name: t.value.houseSeries, type: "line", data: gridLiveRolling(house.value.house), showSymbol: false,
                              lineStyle: { width: 2.5, color: gridLiveColor("--chart-actual") }, itemStyle: { color: gridLiveColor("--chart-actual") },
                              areaStyle: { color: gridLiveColor("--chart-actual-fill") } },
                        ];
                        chart.setOption(option, true);
                    }
                }
            };

            const disposeCharts = () => {
                charts.forEach((chart) => chart.dispose());
                charts.clear();
            };
            const selectTab = async (index) => {
                tab.value = index;
                disposeCharts();
                await nextTick();
                if (index === 3 && !house.value) await load();
                else renderCharts();
            };
            const onTheme = () => requestAnimationFrame(() => {
                disposeCharts();
                renderCharts();
            });

            watch(() => window.SFMLI18n?.current, () => renderCharts());

            onMounted(() => {
                disposed = false;
                try {
                    const user = window.parent.document.querySelector("home-assistant")?.hass?.user;
                    if (user) isAdmin.value = user.is_admin === true;
                } catch (_error) {
                    isAdmin.value = true;
                }
                if (window.ResizeObserver) observer = new ResizeObserver(() => charts.forEach((chart) => chart.resize()));
                window.addEventListener("sfml-modern-themechange", onTheme);
                load();
                timer = window.setInterval(load, 5 * 60 * 1000);
            });
            onBeforeUnmount(() => {
                disposed = true;
                window.clearInterval(timer);
                window.removeEventListener("sfml-modern-themechange", onTheme);
                observer?.disconnect();
                observer = null;
                disposeCharts();
            });

            return {
                t, fmt, tab, state, data, today, trade, regional, house, installed, forecast, gridState, settings,
                mixStamp, mixGroups, hasMixCurve, hasValues, signalNow, signalInfo, sayHeadline, sayDetail, sayTone, cleanest, countryName, topFlows, biggestSupplier,
                plannedGwh, outagePct, solarPeak, windAvg, buildRows, capacity, flowWord,
                form, formMessage, saving, isAdmin, save, selectTab, setChart, licenseUrl: GRID_LIVE_LICENSE_URL,
            };
        },
        template: `
            <div class="grid-live-page">
                <hubble-say :headline="state === 'locked' ? t.lockedTitle : sayHeadline" :detail="state === 'locked' ? '' : sayDetail" :tone="state === 'locked' ? 'idle' : sayTone"></hubble-say>

                <div v-if="state === 'locked'" class="unavailable-state" role="status">
                    <strong>{{ t.lockedTitle }}</strong>
                    <span>{{ t.locked }}</span>
                    <a :href="licenseUrl" target="_blank" rel="noopener noreferrer">{{ t.lockedCta }}</a>
                </div>
                <div v-else-if="state === 'loading'" class="loading-state" role="status">{{ t.loading }}</div>
                <div v-else-if="state === 'error'" class="error-state" role="alert">{{ t.failed }}</div>

                <template v-else>
                    <div class="grid-live-tabs" role="tablist">
                        <button v-for="(label, index) in t.tabs" :key="label" type="button" role="tab" class="tab-btn"
                                :class="{ active: tab === index }" :aria-selected="tab === index" @click="selectTab(index)">{{ label }}</button>
                    </div>

                    <template v-if="tab === 0">
                        <div class="grid-live-top">
                            <section class="glass-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ t.gridNow }}</h3><p v-if="mixStamp" class="chart-subtitle">{{ t.gridNowSub(mixStamp) }}</p></div>
                                    <span v-if="signalNow != null" class="status-badge"><span class="grid-live-dot" :class="'s' + signalNow" aria-hidden="true"></span>{{ signalInfo[0] }} · {{ signalInfo[1] }}</span>
                                </header>
                                <grid-live-notice :area="data?.status?.today" :texts="t"></grid-live-notice>
                                <template v-if="today">
                                    <div class="kpi-grid grid-live-kpis">
                                        <div class="kpi-card"><span class="kpi-label">{{ t.share }}</span><strong class="kpi-value">{{ fmt(today.now.share, 0) }}<small> %</small></strong></div>
                                        <div class="kpi-card"><span class="kpi-label">{{ t.co2 }}</span><strong class="kpi-value">{{ fmt(today.now.co2, 0) }}<small> g/kWh</small></strong></div>
                                        <div class="kpi-card"><span class="kpi-label">{{ t.price }}</span><strong class="kpi-value">{{ fmt(today.now.price_ct, 1) }}<small> ct/kWh</small></strong></div>
                                        <div class="kpi-card"><span class="kpi-label">{{ t.load }}</span><strong class="kpi-value">{{ fmt(today.now.load_gw, 1) }}<small> GW</small></strong></div>
                                    </div>
                                    <div class="grid-live-rows" style="margin-top: 14px">
                                        <template v-for="(label, group) in mixGroups" :key="group">
                                            <div v-if="today.now.mix?.[group] != null" class="grid-live-row"><span>{{ t[label] }}</span><strong>{{ fmt(today.now.mix[group], 1) }} GW</strong></div>
                                        </template>
                                        <div v-if="cleanest" class="grid-live-row"><span>{{ t.cleanest }}</span><strong>{{ cleanest.time }} {{ t.at }} · {{ fmt(cleanest.value, 0) }} g/kWh</strong></div>
                                        <div v-if="trade?.sum_gw != null" class="grid-live-row"><span>{{ t.exchange }}</span><strong>{{ fmt(Math.abs(trade.sum_gw), 1) }} GW {{ flowWord(trade.sum_gw) }}</strong></div>
                                    </div>
                                </template>
                            </section>

                            <section class="glass-card">
                                <header class="chart-header">
                                    <div>
                                        <h3 class="chart-title">{{ t.regional }}</h3>
                                        <p v-if="regional?.plz" class="chart-subtitle">{{ t.regionalSub(regional.plz, regional.ort, regional.bundesland) }}</p>
                                    </div>
                                    <span class="chip">{{ t.optional }}</span>
                                </header>
                                <template v-if="regional && regional.plz_brutto_ct != null">
                                    <div class="grid-live-big"><strong>{{ fmt(regional.plz_brutto_ct, 1) }}</strong><small>{{ t.perKwh }}</small></div>
                                    <div class="grid-live-rows">
                                        <div class="grid-live-row"><span>{{ t.cheapest }}</span><strong class="good">{{ regional.plz_min_window }} · {{ fmt(regional.plz_min_today_ct, 1) }} ct</strong></div>
                                        <div class="grid-live-row"><span>{{ t.gridFee(regional.bundesland) }}</span><strong>{{ fmt(regional.plz_netzentgelt_ct, 1) }} ct/kWh</strong></div>
                                        <div class="grid-live-row"><span>{{ t.fixed }}</span><strong>{{ fmt(regional.festpreis_de_ct, 1) }} ct/kWh</strong></div>
                                    </div>
                                </template>
                                <p v-else class="grid-live-text">{{ settings.regional_enabled ? t.regionalNoData : t.regionalOff }}</p>
                                <form class="grid-live-form" @submit.prevent="save">
                                    <label><span>{{ t.toggle }}</span><input type="checkbox" v-model="form.regional" :disabled="!isAdmin || saving"></label>
                                    <label><span>{{ t.postal }}</span><input type="text" inputmode="numeric" maxlength="5" autocomplete="postal-code" v-model="form.postal" :disabled="!isAdmin || saving"></label>
                                    <p v-if="!isAdmin" class="grid-live-note">{{ t.adminOnly }}</p>
                                    <p v-if="formMessage" class="grid-live-note" role="status">{{ formMessage }}</p>
                                    <button type="submit" class="grid-live-primary" :disabled="!isAdmin || saving">{{ t.save }}</button>
                                </form>
                            </section>
                        </div>

                        <section class="chart-card">
                            <header class="chart-header">
                                <div><h3 class="chart-title">{{ t.trafficTitle }}</h3><p class="chart-subtitle">{{ t.trafficSub }}</p></div>
                                <span class="chip">Energy-Charts</span>
                            </header>
                            <grid-live-notice :area="data?.status?.today" :texts="t"></grid-live-notice>
                            <template v-if="today">
                                <div v-if="hasValues(today.signal)" class="grid-live-strip" aria-hidden="true">
                                    <span v-for="(signal, index) in today.signal" :key="index"
                                          :class="['s' + signal, { past: index < today.now_index, now: index === today.now_index }]" :title="today.slots[index]"></span>
                                </div>
                                <div v-if="hasValues(today.signal)" class="grid-live-axis"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>
                                <div v-if="hasValues(today.co2) || hasValues(today.price_ct)" class="grid-live-chart" :ref="setChart('co2')"></div>
                                <div v-if="hasValues(today.signal)" class="grid-live-legend">
                                    <span><span class="grid-live-dot s2" aria-hidden="true"></span>{{ t.legendGreen }}</span>
                                    <span><span class="grid-live-dot s1" aria-hidden="true"></span>{{ t.legendYellow }}</span>
                                    <span><span class="grid-live-dot s0" aria-hidden="true"></span>{{ t.legendRed }}</span>
                                </div>
                            </template>
                        </section>

                        <div class="grid-live-grid">
                            <section class="glass-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ t.tradeShort }}</h3><p v-if="trade?.time" class="chart-subtitle">{{ t.tradeShortSub(trade.time) }}</p></div>
                                    <span class="chip">Energy-Charts</span>
                                </header>
                                <grid-live-notice :area="data?.status?.trade" :only="['physical']" :texts="t"></grid-live-notice>
                                <template v-if="trade?.sum_gw != null">
                                    <div class="grid-live-big"><strong>{{ fmt(Math.abs(trade.sum_gw), 1) }}</strong><small>GW {{ flowWord(trade.sum_gw) }}</small></div>
                                    <div class="grid-live-rows">
                                        <div v-for="item in topFlows" :key="item.id" class="grid-live-row"><span>{{ countryName(item.id) }}</span><strong>{{ fmt(Math.abs(item.gw), 1) }} GW {{ flowWord(item.gw) }}</strong></div>
                                    </div>
                                </template>
                            </section>

                            <section class="glass-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ t.outages }}</h3><p class="chart-subtitle">{{ t.outagesSub }}</p></div>
                                    <span class="chip">stromnetz-live.de</span>
                                </header>
                                <template v-if="regional && regional.remit_active_count != null">
                                    <div class="kpi-grid">
                                        <div class="kpi-card"><span class="kpi-label">{{ t.outagesActive }}</span><strong class="kpi-value">{{ fmt(regional.remit_active_count, 0) }}</strong></div>
                                        <div class="kpi-card"><span class="kpi-label">{{ t.outagesMissing }}</span><strong class="kpi-value">{{ fmt(regional.remit_unavailable_mw / 1000, 1) }}<small> GW</small></strong></div>
                                    </div>
                                    <p v-if="outagePct != null" class="grid-live-text">{{ t.outagesText(fmt(outagePct, 0)) }}</p>
                                </template>
                                <p v-else class="grid-live-text">{{ settings.regional_enabled ? t.regionalNoData : t.outagesOff }}</p>
                            </section>

                            <section class="glass-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ t.gridState }}</h3><p v-if="settings.postal_code" class="chart-subtitle">{{ t.gridStateSub(settings.postal_code) }}</p></div>
                                    <span class="chip">StromGedacht</span>
                                </header>
                                <template v-if="gridState && gridState.state != null && t.gridStates[gridState.state]">
                                    <div class="grid-live-big"><strong>{{ t.gridStates[gridState.state] }}</strong></div>
                                    <div class="grid-live-sg">
                                        <span v-for="key in ['-1', '1', '3', '4']" :key="key" :class="{ on: String(gridState.state) === key }">{{ t.gridStates[key] }}</span>
                                    </div>
                                    <div v-if="gridState.warnings.length" class="grid-live-rows" style="margin-top: 12px">
                                        <div v-for="item in gridState.warnings" :key="item.from" class="grid-live-row"><span>{{ t.gridStateWarn(item.from, t.gridStates[item.state]) }}</span></div>
                                    </div>
                                    <p class="grid-live-text">{{ t.gridStateText }}</p>
                                </template>
                                <p v-else class="grid-live-text">{{ t.gridStateNone }}</p>
                            </section>
                        </div>
                    </template>

                    <template v-if="tab === 1">
                        <section class="chart-card">
                            <header class="chart-header">
                                <div><h3 class="chart-title">{{ t.fcTitle }}</h3><p class="chart-subtitle">{{ t.fcSub }}</p></div>
                                <span class="chip">Energy-Charts</span>
                            </header>
                            <grid-live-notice :area="data?.status?.forecast" :texts="t"></grid-live-notice>
                            <template v-if="forecast || data?.own_forecast?.total_kwh != null">
                                <div v-if="forecast" class="grid-live-chart tall" :ref="setChart('forecast')"></div>
                                <div class="kpi-grid grid-live-kpis" style="margin-top: 14px">
                                    <div class="kpi-card"><span class="kpi-label">{{ t.solarPeak }}</span><strong class="kpi-value">{{ fmt(solarPeak?.gw, 1) }}<small> GW · {{ solarPeak?.time || '–' }}</small></strong></div>
                                    <div class="kpi-card"><span class="kpi-label">{{ t.windAvg }}</span><strong class="kpi-value">{{ fmt(windAvg, 1) }}<small> GW</small></strong></div>
                                    <div class="kpi-card"><span class="kpi-label">{{ t.ownPeak }}</span><strong class="kpi-value">{{ fmt(data?.own_forecast?.peak_kwh, 2) }}<small> kWh{{ data?.own_forecast?.peak_hour != null ? ' · ' + String(data.own_forecast.peak_hour).padStart(2, '0') + ':00' : '' }}</small></strong></div>
                                    <div class="kpi-card"><span class="kpi-label">{{ t.ownTotal }}</span><strong class="kpi-value">{{ fmt(data?.own_forecast?.total_kwh, 1) }}<small> kWh</small></strong></div>
                                </div>
                            </template>
                        </section>
                        <section class="chart-card">
                            <header class="chart-header">
                                <div><h3 class="chart-title">{{ t.mixTitle }}</h3><p class="chart-subtitle">{{ t.mixSub }}</p></div>
                                <span class="chip">Energy-Charts</span>
                            </header>
                            <grid-live-notice :area="data?.status?.today" :only="['mix']" :texts="t"></grid-live-notice>
                            <div v-if="hasMixCurve" class="grid-live-chart" :ref="setChart('mix')"></div>
                        </section>
                    </template>

                    <template v-if="tab === 2">
                        <div class="grid-live-two">
                            <section class="chart-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ t.flowsTitle }}</h3><p v-if="trade?.time" class="chart-subtitle">{{ t.flowsSub(trade.time) }}</p></div>
                                    <span class="chip">Energy-Charts</span>
                                </header>
                                <grid-live-notice :area="data?.status?.trade" :only="['physical']" :texts="t"></grid-live-notice>
                                <div v-if="trade?.countries?.length" class="grid-live-chart tall" :ref="setChart('flows')"></div>
                            </section>
                            <section class="glass-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ t.explainTitle }}</h3><p class="chart-subtitle">{{ t.explainSub }}</p></div>
                                </header>
                                <grid-live-notice :area="data?.status?.trade" :texts="t"></grid-live-notice>
                                <div v-if="trade?.sum_gw != null" class="grid-live-big"><strong>{{ fmt(Math.abs(trade.sum_gw), 1) }}</strong><small>GW {{ flowWord(trade.sum_gw) }}</small></div>
                                <div class="grid-live-rows">
                                    <div v-if="trade?.countries?.[0]?.gw < 0" class="grid-live-row"><span>{{ t.biggestBuyer }}</span><strong>{{ countryName(trade.countries[0].id) }} · {{ fmt(Math.abs(trade.countries[0].gw), 1) }} GW</strong></div>
                                    <div v-if="biggestSupplier" class="grid-live-row"><span>{{ t.biggestSupplier }}</span><strong>{{ countryName(biggestSupplier.id) }} · {{ fmt(biggestSupplier.gw, 1) }} GW</strong></div>
                                    <div v-if="plannedGwh != null" class="grid-live-row"><span>{{ t.planned }}</span><strong>{{ fmt(Math.abs(plannedGwh), 0) }} GWh {{ flowWord(plannedGwh) }}</strong></div>
                                </div>
                                <p class="grid-live-text">{{ t.explain }}</p>
                            </section>
                        </div>
                        <section class="chart-card">
                            <header class="chart-header">
                                <div><h3 class="chart-title">{{ t.tradeTitle }}</h3><p class="chart-subtitle">{{ t.tradeSub }}</p></div>
                                <span class="chip">Energy-Charts</span>
                            </header>
                            <grid-live-notice :area="data?.status?.trade" :texts="t"></grid-live-notice>
                            <div v-if="trade" class="grid-live-chart" :ref="setChart('trade')"></div>
                        </section>
                    </template>

                    <template v-if="tab === 3">
                        <div v-if="!house" class="loading-state" role="status">{{ t.loading }}</div>
                        <template v-else>
                            <section class="chart-card">
                                <header class="chart-header">
                                    <div><h3 class="chart-title">{{ t.houseTitle }}</h3><p class="chart-subtitle">{{ t.houseSub((data.generated_at || '').slice(0, 4)) }}</p></div>
                                </header>
                                <grid-live-notice :area="data?.status?.slow" :only="['ren_daily']" :texts="t"></grid-live-notice>
                                <div v-if="!house.days.length" class="empty-state">{{ t.houseEmpty }}</div>
                                <template v-else>
                                    <div class="grid-live-chart tall" :ref="setChart('house')"></div>
                                    <div class="kpi-grid grid-live-kpis" style="margin-top: 14px">
                                        <div class="kpi-card"><span class="kpi-label">{{ t.betterDays }}</span><strong class="kpi-value">{{ fmt(house.better_days, 0) }}<small> {{ t.of(house.compared_days) }}</small></strong></div>
                                        <div class="kpi-card"><span class="kpi-label">{{ t.houseAvg }}</span><strong class="kpi-value">{{ fmt(house.house_avg, 0) }}<small> %</small></strong></div>
                                        <div class="kpi-card"><span class="kpi-label">{{ t.gridAvg }}</span><strong class="kpi-value">{{ fmt(house.grid_avg, 0) }}<small> %</small></strong></div>
                                    </div>
                                </template>
                            </section>
                            <div class="grid-live-grid">
                                <section class="glass-card">
                                    <header class="chart-header">
                                        <div><h3 class="chart-title">{{ t.avoidedTitle }}</h3><p class="chart-subtitle">{{ t.avoidedSub }}</p></div>
                                    </header>
                                    <div class="kpi-grid">
                                        <div class="kpi-card"><span class="kpi-label">{{ t.avoidedMonth }}</span><strong class="kpi-value">{{ fmt(house.avoided_month_kg, 0) }}<small> kg</small></strong></div>
                                        <div class="kpi-card"><span class="kpi-label">{{ t.avoidedYear((data.generated_at || '').slice(0, 4)) }}</span><strong class="kpi-value">{{ fmt(house.avoided_year_kg == null ? null : house.avoided_year_kg / 1000, 2) }}<small> t</small></strong></div>
                                    </div>
                                    <p class="grid-live-text">{{ t.avoidedText }}</p>
                                    <grid-live-notice :area="data?.status?.month" :texts="t"></grid-live-notice>
                                    <p v-if="house.history_loading" class="grid-live-note" style="margin-top: 8px">{{ t.historyLoading }}</p>
                                </section>
                                <section class="glass-card">
                                    <header class="chart-header">
                                        <div><h3 class="chart-title">{{ t.importTitle }}</h3><p class="chart-subtitle">{{ t.importSub }}</p></div>
                                    </header>
                                    <div class="kpi-grid">
                                        <div class="kpi-card"><span class="kpi-label">{{ t.importKwh }}</span><strong class="kpi-value">{{ fmt(house.today.grid_import_kwh, 1) }}<small> kWh</small></strong></div>
                                        <div class="kpi-card"><span class="kpi-label">{{ t.importCo2 }}</span><strong class="kpi-value">{{ fmt(house.today.co2_kg, 2) }}<small> kg</small></strong></div>
                                    </div>
                                    <p class="grid-live-text">{{ t.importText }}</p>
                                    <grid-live-notice :area="data?.status?.month" :only="['current']" :texts="t"></grid-live-notice>
                                </section>
                            </div>
                        </template>
                    </template>

                    <template v-if="tab === 4">
                        <section class="glass-card">
                            <header class="chart-header">
                                <div><h3 class="chart-title">{{ t.buildTitle }}</h3><p class="chart-subtitle">{{ t.buildSub(installed?.year || '') }}</p></div>
                                <span class="chip">Energy-Charts</span>
                            </header>
                            <grid-live-notice :area="data?.status?.slow" :only="['installed']" :texts="t"></grid-live-notice>
                            <template v-if="buildRows.length">
                                <div class="grid-live-rows" style="gap: 14px">
                                    <div v-for="row in buildRows" :key="row.label">
                                        <div class="grid-live-row" style="padding-top: 0; border-top: 0">
                                            <span>{{ row.label }}</span>
                                            <strong>{{ fmt(row.now, 1) }} GW<template v-if="row.delta != null"> · +{{ fmt(row.delta, 1) }} {{ t.since(installed.year - 1) }}</template></strong>
                                        </div>
                                        <div class="grid-live-bar"><i :style="{ width: row.width + '%' }"></i></div>
                                    </div>
                                </div>
                                <p v-if="capacity && capacity[1] != null" class="grid-live-text">{{ t.capacity(fmt(capacity[1], 1), installed.year - 1, fmt(capacity[0], 1)) }}</p>
                            </template>
                        </section>
                    </template>

                </template>
            </div>`,
    };

    window.GridLivePage = GridLivePage;
})();
