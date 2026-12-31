(() => {
    "use strict";

    const copy = {
        battery_even: ["Dein Akku hat viel gearbeitet und fast nichts gespart.", "Your battery worked hard and saved next to nothing.",
            "Akumulator dużo pracował i prawie nic nie zaoszczędził."],
        battery_loss: ["Dein Akku hat mehr gekostet als gespart.", "Your battery cost more than it saved.",
            "Akumulator kosztował więcej, niż zaoszczędził."],
        battery_gain: ["Dein Akku hat dir {value} € gespart.", "Your battery saved you €{value}.", "Akumulator zaoszczędził Ci {value} €."],
        self_sufficient: ["Dein Haus lief fast ganz mit eigenem Strom.", "Your home ran almost entirely on its own electricity.",
            "Dom działał prawie w całości na własnym prądzie."],
        import_up: ["Du hast {value} kWh mehr aus dem Netz geholt als ein Jahr zuvor.", "You drew {value} kWh more from the grid than a year earlier.",
            "Z sieci pobrano o {value} kWh więcej niż rok wcześniej."],
        import_down: ["Du hast {value} kWh weniger aus dem Netz geholt als ein Jahr zuvor.", "You drew {value} kWh less from the grid than a year earlier.",
            "Z sieci pobrano o {value} kWh mniej niż rok wcześniej."],
        own_share: ["Deine Anlage hat {value} deines Stroms geliefert.", "Your system supplied {value} of your electricity.",
            "Instalacja dostarczyła {value} zużytego prądu."],
        best_day: ["Dein bester Sonnentag war der {value}.", "Your best solar day was {value}.", "Najlepszy dzień słoneczny: {value}."],
        plain: ["Für diesen Monat fehlen noch Messwerte.", "Readings for this month are still missing.", "Brakuje jeszcze odczytów za ten miesiąc."],
        cycle: ["Er hat Netzstrom für {paid} ct/kWh geladen und dein Haus versorgt, als Strom {used} ct/kWh kostete.",
            "It charged from the grid at {paid} ct/kWh and supplied your home when electricity cost {used} ct/kWh.",
            "Ładował się z sieci po {paid} ct/kWh i zasilał dom, gdy prąd kosztował {used} ct/kWh."],
        through: ["Insgesamt nahm er {charged} kWh auf und gab {discharged} kWh wieder ab.", "In total it took in {charged} kWh and gave back {discharged} kWh.",
            "Łącznie pobrał {charged} kWh i oddał {discharged} kWh."],
        evenEnd: ["So blieb vom Preisvorteil kaum etwas übrig.", "That left hardly anything of the price advantage.", "Z różnicy cen prawie nic nie zostało."],
        lossEnd: ["Unterm Strich fehlen {value} €.", "The bottom line is a loss of €{value}.", "Ostatecznie strata wynosi {value} €."],
        gainDetail: ["Er hat {discharged} kWh in dein Haus geliefert, das sind {share} % deines Verbrauchs.",
            "It supplied {discharged} kWh to your home, {share}% of your consumption.",
            "Dostarczył do domu {discharged} kWh, czyli {share}% zużycia."],
        gainPlain: ["Er hat {discharged} kWh in dein Haus geliefert.", "It supplied {discharged} kWh to your home.", "Dostarczył do domu {discharged} kWh."],
        selfDetail: ["Die Autarkie lag bei {autarky}. Aus dem Netz kamen {grid} kWh.", "Self-sufficiency was {autarky}. The grid supplied {grid} kWh.",
            "Autarkia wyniosła {autarky}. Z sieci pobrano {grid} kWh."],
        between: ["zwischen {low} und {high} %", "between {low}% and {high}%", "od {low}% do {high}%"],
        shareDetail: ["Dein Haus verbrauchte {home} kWh. Aus dem Netz kamen {grid} kWh.", "Your home used {home} kWh. The grid supplied {grid} kWh.",
            "Dom zużył {home} kWh. Z sieci pobrano {grid} kWh."],
        dayDetail: ["An diesem Tag lieferte die Anlage {value} kWh.", "The system produced {value} kWh that day.", "Tego dnia instalacja wytworzyła {value} kWh."],
        homeMore: ["Dein Haus brauchte {value} kWh mehr.", "Your home needed {value} kWh more.", "Dom zużył o {value} kWh więcej."],
        homeOnly: ["Dein Haus brauchte aber nur {value} kWh mehr.", "Yet your home needed only {value} kWh more.", "Dom zużył jednak tylko o {value} kWh więcej."],
        homeLess: ["Dein Haus brauchte {value} kWh weniger.", "Your home needed {value} kWh less.", "Dom zużył o {value} kWh mniej."],
        solarMore: ["Die Anlage lieferte {value} kWh mehr.", "The system produced {value} kWh more.", "Instalacja wytworzyła o {value} kWh więcej."],
        solarLess: ["Die Anlage lieferte {value} kWh weniger.", "The system produced {value} kWh less.", "Instalacja wytworzyła o {value} kWh mniej."],

        gridCost: ["Netzstrom", "Grid electricity", "Prąd z sieci"],
        batteryValue: ["Vorteil durch den Akku", "Battery benefit", "Korzyść z akumulatora"],
        bestMonth: ["Bester Monat zuletzt · {month}", "Best recent month · {month}", "Najlepszy ostatnio · {month}"],

        bridgeUp: ["{value} kWh mehr aus dem Netz als ein Jahr zuvor.", "{value} kWh more from the grid than a year earlier.", "O {value} kWh więcej z sieci niż rok wcześniej."],
        bridgeDown: ["{value} kWh weniger aus dem Netz als ein Jahr zuvor.", "{value} kWh less from the grid than a year earlier.", "O {value} kWh mniej z sieci niż rok wcześniej."],
        bridgeEven: ["Netzbezug fast wie ein Jahr zuvor.", "Grid import almost the same as a year earlier.", "Pobór z sieci prawie taki sam jak rok wcześniej."],
        bridgeHint: ["{before} → {now} kWh. Der Balken zeigt, woraus der Unterschied besteht.", "{before} → {now} kWh. The bar shows what makes up the difference.",
            "{before} → {now} kWh. Pasek pokazuje, z czego wynika różnica."],
        bridgeDays: ["{days} von {total} Tagen sind vergleichbar.", "{days} of {total} days are comparable.", "Porównywalne dni: {days} z {total}."],
        pushUp: ["Mehr Netzbezug durch", "More grid import from", "Większy pobór przez"],
        pushDown: ["Weniger Netzbezug durch", "Less grid import from", "Mniejszy pobór przez"],
        part_home: [["Mehr verbraucht", "Weniger verbraucht"], ["Higher consumption", "Lower consumption"], ["Większe zużycie", "Mniejsze zużycie"]],
        part_solar: [["Weniger PV-Ertrag", "Mehr PV-Ertrag"], ["Lower PV yield", "Higher PV yield"], ["Mniejszy uzysk PV", "Większy uzysk PV"]],
        part_export: [["Mehr eingespeist", "Weniger eingespeist"], ["More feed-in", "Less feed-in"], ["Więcej oddano do sieci", "Mniej oddano do sieci"]],
        part_battery: [["Akku: mehr geladen als entladen", "Akku: kleinerer Abstand"], ["Battery: more charged than discharged", "Battery: smaller gap"],
            ["Akumulator: więcej ładowania niż oddawania", "Akumulator: mniejsza różnica"]],
        part_rest: [["Ungeklärt", "Ungeklärt"], ["Unexplained", "Unexplained"], ["Niewyjaśnione", "Niewyjaśnione"]],
        batteryNote: ["Schraffiert: Um so viel hat sich der Abstand zwischen Ladung und Entladung verändert. Ob das Speicherverlust ist oder an der Messung liegt, zeigen die Daten nicht.",
            "Hatched: this is how much the gap between charging and discharging has changed. The data does not show whether this is storage loss or a matter of measurement.",
            "Kreskowanie: o tyle zmieniła się różnica między ładowaniem a oddawaniem. Dane nie pokazują, czy to strata magazynowania, czy kwestia pomiaru."],
        checkBalance: ["Bilanz prüfen", "Check the balance", "Sprawdź bilans"],
        hideBalance: ["Bilanz ausblenden", "Hide the balance", "Ukryj bilans"],
        charged: ["Akku geladen", "Battery charged", "Ładowanie akumulatora"],
        discharged: ["Akku entladen", "Battery discharged", "Oddawanie z akumulatora"],

        hoursTitle: ["Dein {month} in {count} Stunden", "Your {month} in {count} hours", "Twój miesiąc w {count} godzinach"],
        lens_source: ["Wer hat versorgt?", "What supplied you?", "Co zasilało dom?"],
        lens_battery: ["Was tat der Akku?", "What did the battery do?", "Co robił akumulator?"],
        lens_price: ["Was kostete Strom?", "What did electricity cost?", "Ile kosztował prąd?"],
        hint_source: ["Jede Spalte ist ein Tag, jede Zeile eine Stunde. Die Farbe zeigt deine wichtigste Quelle. Je kräftiger, desto mehr Strom hast du gebraucht.",
            "Each column is a day, each row an hour. The colour shows your main source. The stronger it is, the more electricity you used.",
            "Każda kolumna to dzień, każdy wiersz to godzina. Kolor wskazuje główne źródło. Im mocniejszy, tym większe zużycie."],
        hint_battery: ["Hier siehst du, wann der Akku geladen wurde und wann er dein Haus versorgt hat. Je kräftiger, desto mehr Energie.",
            "This shows when the battery charged and when it supplied your home. The stronger the colour, the more energy.",
            "Tu widać, kiedy akumulator się ładował, a kiedy zasilał dom. Im mocniejszy kolor, tym więcej energii."],
        hint_price: ["Je kräftiger, desto teurer war die Stunde.", "The stronger the colour, the more expensive the hour.", "Im mocniejszy kolor, tym droższa godzina."],
        sun: ["Sonne direkt", "Solar direct", "Bezpośrednio ze słońca"],
        battery: ["Akku", "Battery", "Akumulator"],
        grid: ["Netz direkt", "Grid direct", "Bezpośrednio z sieci"],
        ofHome: ["Anteil am Hausverbrauch, gerundet", "Share of home consumption, rounded", "Udział w zużyciu domu, zaokrąglony"],
        fromSun: ["Mit Sonne geladen", "Charged from solar", "Ładowanie ze słońca"],
        fromGrid: ["Aus dem Netz geladen", "Charged from the grid", "Ładowanie z sieci"],
        toHome: ["Haus versorgt", "Supplied the home", "Zasilanie domu"],
        cheap: ["Günstigste Stunde", "Cheapest hour", "Najtańsza godzina"],
        dear: ["Teuerste Stunde", "Most expensive hour", "Najdroższa godzina"],
        noHours: ["Für diesen Monat liegen keine Stundenwerte vor. Die Tageswerte findest du unten.", "No hourly readings are available for this month. The daily values are below.",
            "Brak odczytów godzinowych za ten miesiąc. Wartości dzienne są poniżej."],
        costRow: ["Netzstrom je Tag in €", "Grid electricity per day in €", "Prąd z sieci dziennie w €"],
        pick: ["Zeige auf eine Stunde oder wähle oben einen Tag. Mit den Pfeiltasten wechselst du Tag und Stunde.",
            "Point at an hour or select a day above. Use the arrow keys to change the day and hour.",
            "Wskaż godzinę lub wybierz dzień u góry. Strzałkami zmienisz dzień i godzinę."],
        clock: ["{from} bis {to} Uhr", "{from}:00 to {to}:00", "{from}:00–{to}:00"],
        axis: ["{hour} Uhr", "{hour}:00", "{hour}:00"],
        home: ["Haus", "Home", "Dom"],
        price: ["Preis", "Price", "Cena"],
        level: ["Ladestand", "State of charge", "Poziom naładowania"],

        night_grid: ["Nachts trug dich meist das Netz", "At night you mostly ran on the grid", "Nocą dom zasilała głównie sieć"],
        night_gridText: ["Von 0 bis 6 Uhr kamen {share_percent} % deines Stroms direkt aus dem Netz.", "From midnight to 6:00, {share_percent}% of your electricity came straight from the grid.",
            "Od 0:00 do 6:00 {share_percent}% prądu pochodziło bezpośrednio z sieci."],
        nightCharge: ["In diesen Stunden lud auch der Akku, {night_charge_kwh} von {charge_kwh} kWh.", "The battery also charged during these hours, {night_charge_kwh} of {charge_kwh} kWh.",
            "W tych godzinach ładował się też akumulator, {night_charge_kwh} z {charge_kwh} kWh."],
        sunny_run: ["Deine sonnigste Strecke: {days}", "Your sunniest stretch: {days}", "Najbardziej słoneczne dni: {days}"],
        sunny_runText: ["In {sun_hours} Stunden war die Sonne deine wichtigste Quelle, im ganzen Monat in {month_hours} von {total_hours}.",
            "Solar was your main source for {sun_hours} hours, and for {month_hours} of {total_hours} in the whole month.",
            "Słońce było głównym źródłem przez {sun_hours} godz., a w całym miesiącu przez {month_hours} z {total_hours}."],
        battery_empty: ["Leerer Akku am {days}", "Empty battery on {days}", "Pusty akumulator: {days}"],
        battery_emptyText: ["Von {clock} stand er bei {soc_percent} %. Dein Haus lief fast nur am Netz.", "{clock}: it was down to {soc_percent}%. Your home ran almost only on the grid.",
            "{clock}: poziom wynosił {soc_percent}%. Dom działał prawie wyłącznie na prądzie z sieci."],
        emptyPrice: ["Im Schnitt kostete Strom dann {price_ct} ct/kWh.", "Electricity averaged {price_ct} ct/kWh then.", "Prąd kosztował wtedy średnio {price_ct} ct/kWh."],
        topCost: ["Mit {cost_eur} € war es der teuerste Tag.", "At €{cost_eur} it was the most expensive day.", "Był to najdroższy dzień: {cost_eur} €."],
        price_peak: ["Teuerste Stunde am {days}", "Most expensive hour on {days}", "Najdroższa godzina: {days}"],
        price_peakText: ["Von {clock} kostete Strom {price_ct} ct/kWh, im Monatsschnitt waren es {mean_ct}.", "{clock}: electricity cost {price_ct} ct/kWh, against a monthly average of {mean_ct}.",
            "{clock}: prąd kosztował {price_ct} ct/kWh, średnio w miesiącu {mean_ct}."],
        peak_battery: ["Dein Haus lief über den Akku.", "Your home ran on the battery.", "Dom działał na akumulatorze."],
        peak_sun: ["Dein Haus lief mit Sonnenstrom.", "Your home ran on solar.", "Dom działał na energii słonecznej."],
        peak_grid: ["Dein Haus lief über das Netz.", "Your home ran on the grid.", "Dom działał na prądzie z sieci."],
        top_day: ["Höchster Verbrauch am {days}", "Highest consumption on {days}", "Największe zużycie: {days}"],
        top_dayText: ["Dein Haus brauchte {kwh} kWh. Üblich waren {usual_kwh} kWh am Tag.", "Your home used {kwh} kWh. {usual_kwh} kWh a day was typical.",
            "Dom zużył {kwh} kWh. Typowo było to {usual_kwh} kWh dziennie."],

        historyTitle: ["Was dir der Akku gebracht hat", "What the battery brought you", "Co dał Ci akumulator"],
        historyHint: ["Wert des entladenen Stroms abzüglich der Ladekosten, in Euro", "Value of the discharged electricity less charging costs, in euros",
            "Wartość oddanego prądu po odjęciu kosztów ładowania, w euro"],
        historyNote: ["Gerechnet mit denselben Preisen und Speicherverlusten wie auf der Finanzseite.", "Uses the same prices and storage losses as the Finances page.",
            "Obliczono z tymi samymi cenami i stratami co na stronie finansów."],
        ruleTitle: ["Wann sich Netzladen für dich rechnet", "When grid charging pays off for you", "Kiedy opłaca się ładowanie z sieci"],
        ruleHint: ["Preisabstand zwischen Laden und Verbrauchen", "Price gap between charging and using", "Różnica cen między ładowaniem a zużyciem"],
        needed: ["nötig", "needed", "potrzeba"],
        reached: ["erreicht", "reached", "osiągnięto"],
        ruleText: ["Vom geladenen Strom kommen rund {efficiency} % zurück. Er muss später also mindestens {needed} % mehr wert sein als beim Laden.",
            "About {efficiency}% of the charged electricity comes back. Later on it must be worth at least {needed}% more than when charging.",
            "Wraca około {efficiency}% naładowanej energii. Później musi być warta co najmniej {needed}% więcej niż przy ładowaniu."],
        ruleYes: ["Im Schnitt waren es {gap} %. Das hat sich gelohnt.", "On average it was {gap}%. That paid off.", "Średnio było to {gap}%. To się opłaciło."],
        ruleNo: ["Im Schnitt waren es {gap} %. Das hat nicht gereicht.", "On average it was {gap}%. That was not enough.", "Średnio było to {gap}%. To nie wystarczyło."],
        ruleEven: ["Im Schnitt waren es {gap} %. Das ging ungefähr auf.", "On average it was {gap}%. That roughly broke even.", "Średnio było to {gap}%. Wyszło mniej więcej na zero."],
        ruleNote: ["Monatsdurchschnitt, nur für Netzstrom im Akku.", "Monthly average, for grid electricity in the battery only.",
            "Średnia miesięczna, tylko dla prądu z sieci w akumulatorze."],
        netGain: ["Unterm Strich brachte das Netzladen {net} €.", "Overall, grid charging saved €{net}.", "Ostatecznie ładowanie z sieci dało {net} €."],
        netLoss: ["Unterm Strich kostete das Netzladen {net} €.", "Overall, grid charging cost €{net}.", "Ostatecznie ładowanie z sieci kosztowało {net} €."],

        figures: ["Alle Zahlen des Monats", "All figures for the month", "Wszystkie dane miesiąca"],
        dayTable: ["Tageswerte", "Daily values", "Wartości dzienne"],
        showDays: ["Tageswerte anzeigen", "Show daily values", "Pokaż wartości dzienne"],
        hideDays: ["Tageswerte ausblenden", "Hide daily values", "Ukryj wartości dzienne"],
    };
    const lang = { de: 0, en: 1, pl: 2 }[window.SFMLI18n?.current] ?? 1;
    const words = Object.fromEntries(Object.entries(copy).map(([key, values]) => [key, values[lang]]));
    const dayRange = new Intl.DateTimeFormat(window.SFMLI18n?.numberLocale || "en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
    const fill = (text, values) => text.replace(/\} (kWh|ct\/kWh|%|€)/g, "}\u00a0$1").replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "–");
    const mix = (token, share) => "color-mix(in srgb, var(" + token + ") " + Math.round(share) + "%, var(--bg-card))";
    const TOKENS = { sun: "--solar", battery: "--battery", grid: "--grid" };
    // Grid stays below the battery in strength: the two hues are too close for a colour-only difference.
    const STRENGTH = { sun: [70, 100], battery: [46, 100], grid: [30, 66] };
    const PARTS = { home: "--house", solar: "--solar", export: "--grid", battery: "--battery", rest: "--text-muted" };

    const HourMap = {
        props: ["hours", "days", "lens", "moments", "selected", "tools"],
        emits: ["select", "point"],
        setup(props, { emit }) {
            const { computed } = Vue;
            const limits = computed(() => {
                const top = (...names) => Math.max(0.001, ...props.hours.flatMap(row => names.map(name => row[name] || 0)));
                const prices = props.hours.map(row => row.price_ct).filter(Number.isFinite);
                return { home: top("home"), charge: top("grid_charge", "solar_charge"), use: top("battery"),
                    low: Math.min(...prices), high: Math.max(...prices) };
            });
            const strength = (name, share) => mix(TOKENS[name], STRENGTH[name][0]
                + (STRENGTH[name][1] - STRENGTH[name][0]) * Math.sqrt(Math.min(1, Math.max(0, share))));
            function paint(row) {
                const top = limits.value;
                if (props.lens === "price") {
                    return Number.isFinite(row.price_ct)
                        ? mix("--price-expensive", 10 + 90 * (row.price_ct - top.low) / Math.max(0.1, top.high - top.low)) : null;
                }
                if (props.lens === "battery") {
                    const flows = [["grid", row.grid_charge, top.charge], ["sun", row.solar_charge, top.charge], ["battery", row.battery, top.use]]
                        .filter(item => item[1] > 0.02).sort((a, b) => b[1] - a[1])[0];
                    return flows ? strength(flows[0], flows[1] / flows[2]) : null;
                }
                return row.source ? strength(row.source, row.home / top.home) : null;
            }
            const cells = computed(() => props.hours.map(row => ({
                key: row.day + "-" + row.hour, fill: paint(row),
                place: { gridColumn: row.day + 1, gridRow: row.hour + 2 }, day: row.day, hour: row.hour,
            })));
            const boxes = computed(() => props.moments.map((item, i) => ({
                number: i + 1, place: { gridColumn: (item.day_from + 1) + " / " + (item.day_to + 2),
                    gridRow: (item.hour_from + 2) + " / " + (item.hour_to + 2) },
            })));
            const costs = computed(() => {
                const known = props.days.map(day => day.cost_eur).filter(Number.isFinite);
                const top = Math.max(0, ...known.map(Math.abs));
                return known.length ? props.days.map((day, i) => ({
                    key: day.date, place: { gridColumn: i + 2, gridRow: 26 }, top: top > 0 && Math.abs(day.cost_eur) === top,
                    known: Number.isFinite(day.cost_eur), credit: day.cost_eur < 0,
                    height: Number.isFinite(day.cost_eur) ? Math.abs(day.cost_eur) / (top || 1) * 100 + "%" : null,
                    text: props.tools.fmt(day.cost_eur, 2),
                })) : [];
            });
            const weekend = iso => [0, 6].includes(new Date(iso + "T12:00Z").getUTCDay());
            function at(event, name) {
                const { day, hour } = event.target.dataset;
                if (day) emit(name, { day: Number(day), hour: Number(hour) });
            }
            function key(event, index) {
                const buttons = event.currentTarget.parentElement.querySelectorAll("button");
                const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: buttons.length - 1 }[event.key];
                if (next != null) {
                    event.preventDefault();
                    if (!buttons[next]) return;
                    buttons[next].focus();
                    emit("select", { day: next + 1, hour: props.selected?.hour ?? null });
                } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    const step = event.key === "ArrowDown" ? 1 : -1, now = props.selected?.hour;
                    emit("select", { day: index + 1, hour: now == null ? (step > 0 ? 0 : 23) : Math.min(23, Math.max(0, now + step)) });
                }
            }
            const dayLabel = day => props.tools.formatDate(day.date) + " · " + props.tools.t.home_consumption_kwh + " "
                + props.tools.unit(day.home_consumption_kwh, "kWh");
            return { words, fill, cells, boxes, costs, weekend, at, key, dayLabel };
        },
        template: `
        <div class="energy-month-map" :style="{'--energy-month-days': days.length}"
            @mouseover="at($event, 'point')" @mouseleave="$emit('point', null)" @click="at($event, 'select')">
            <button v-for="(day, i) in days" :key="day.date" type="button" class="energy-month-day" :data-date="day.date"
                :class="{ weekend: weekend(day.date), sparse: i % 5 !== 4 && i !== 0 }" :style="{gridColumn: i + 2, gridRow: 1}"
                :aria-label="dayLabel(day)" :aria-pressed="selected?.day === i + 1"
                :tabindex="(selected ? selected.day === i + 1 : i === 0) ? 0 : -1"
                @keydown="key($event, i)" @click.stop="$emit('select', { day: i + 1, hour: null })">{{ i + 1 }}</button>
            <span v-for="hour in [0,3,6,9,12,15,18,21]" :key="'h' + hour" class="energy-month-axis"
                :style="{gridColumn: 1, gridRow: hour + 2}" aria-hidden="true">{{ fill(words.axis, { hour }) }}</span>
            <i v-for="cell in cells" :key="cell.key" class="energy-month-cell" aria-hidden="true" :data-day="cell.day" :data-hour="cell.hour"
                :style="[cell.place, { background: cell.fill }]"></i>
            <span v-if="selected" class="energy-month-pick" aria-hidden="true"
                :style="{gridColumn: selected.day + 1, gridRow: selected.hour == null ? '2 / 26' : selected.hour + 2}"></span>
            <span v-for="box in boxes" :key="box.number" class="energy-month-box" :style="box.place" aria-hidden="true"><b>{{ box.number }}</b></span>
            <template v-if="costs.length">
                <span v-for="cost in costs" :key="cost.key" class="energy-month-cost" :class="{ top: cost.top, credit: cost.credit }" :style="cost.place" aria-hidden="true">
                    <i v-if="cost.known" :style="{height: cost.height}"></i><small v-else>–</small></span>
                <span v-for="cost in costs.filter(item => item.top).slice(0, 1)" :key="'t' + cost.key" class="energy-month-costtext"
                    :style="{gridColumn: cost.place.gridColumn, gridRow: 27}" aria-hidden="true">{{ cost.text }}</span>
                <span class="energy-month-axis energy-month-costname" :style="{gridColumn: '1 / 12', gridRow: 28}">{{ words.costRow }}</span>
            </template>
        </div>`,
    };

    const EnergyMonthSheet = {
        props: ["data", "demo", "tools"],
        components: { HourMap },
        setup(props) {
            const { computed, ref, watch } = Vue;
            const { fmt, unit, signed, autarky, formatDate, t } = props.tools;
            const data = computed(() => props.data);
            const story = computed(() => data.value.story);
            const bridge = computed(() => story.value.bridge);
            const battery = computed(() => story.value.battery);
            const totals = computed(() => data.value.totals);
            const euro = value => value == null ? "–" : fmt(Math.round(value) || 0, 0);
            const size = (value, digits = 0) => fmt(Math.abs(value ?? NaN), digits);
            const monthOnly = iso => formatDate(iso + "-01", { month: "long" });

            function changes(limit = 1) {
                const now = bridge.value.current, before = bridge.value.previous;
                const home = now.home_kwh - before.home_kwh, solar = now.solar_kwh - before.solar_kwh;
                const small = bridge.value.delta_kwh > 0 && home > 0 && home < bridge.value.delta_kwh / 2;
                const text = [];
                if (Math.abs(home) >= limit) text.push(fill(home < 0 ? words.homeLess : small ? words.homeOnly : words.homeMore, { value: size(home) }));
                if (Math.abs(solar) >= limit) text.push(fill(solar < 0 ? words.solarLess : words.solarMore, { value: size(solar) }));
                return text;
            }
            const opening = computed(() => {
                const id = story.value.headline, sums = totals.value, cell = battery.value, charging = cell?.grid_charging;
                const title = values => fill(words[id], values);
                if (id.startsWith("battery_")) {
                    if (id === "battery_gain") {
                        return { tone: "ok", title: title({ value: euro(cell.benefit_eur) }), detail: fill(
                            story.value.shares?.complete ? words.gainDetail : words.gainPlain,
                            { discharged: fmt(cell.discharged_kwh, 0), share: fmt(story.value.shares?.battery, 0) }) };
                    }
                    const parts = [];
                    if (charging) parts.push(fill(words.cycle, { paid: fmt(charging.charge_ct, 0), used: fmt(charging.use_ct, 0) }));
                    if (cell.charged_kwh != null) {
                        parts.push(fill(words.through, { charged: fmt(cell.charged_kwh, 0), discharged: fmt(cell.discharged_kwh, 0) }));
                    }
                    parts.push(id === "battery_even" ? words.evenEnd : fill(words.lossEnd, { value: size(cell.benefit_eur) }));
                    return { tone: "normal", title: title({}), detail: parts.join(" ") };
                }
                if (id === "import_up" || id === "import_down") {
                    return { tone: id === "import_up" ? "normal" : "ok", title: title({ value: size(bridge.value.delta_kwh) }), detail: changes().join(" ") };
                }
                if (id === "self_sufficient") {
                    return { tone: "ok", title: title({}), detail: fill(words.selfDetail, { autarky: autarky(sums), grid: fmt(sums.grid_import_kwh, 0) }) };
                }
                if (id === "own_share") {
                    return { tone: "ok", title: title({ value: sums.autarky_percent != null ? unit(sums.autarky_percent, "%", 0)
                        : fill(words.between, { low: fmt(sums.autarky_min, 0), high: fmt(sums.autarky_max, 0) }) }), detail: fill(words.shareDetail, {
                        home: fmt(sums.home_consumption_kwh, 0), grid: fmt(sums.grid_import_kwh, 0) }) };
                }
                if (id === "best_day") {
                    const best = data.value.days.find(day => day.date === data.value.best_day);
                    return { tone: "ok", title: title({ value: formatDate(data.value.best_day, { day: "numeric", month: "long" }) }),
                        detail: fill(words.dayDetail, { value: fmt(best?.solar_yield_kwh) }) };
                }
                return { tone: "idle", title: title({}), detail: "" };
            });
            const best = computed(() => {
                const others = (battery.value?.history || []).filter(item => item.month !== data.value.month);
                return others.sort((a, b) => b.benefit_eur - a.benefit_eur)[0];
            });

            const bridgeText = computed(() => {
                const change = bridge.value, delta = change.delta_kwh;
                const title = Math.abs(delta) < 1 ? words.bridgeEven : fill(delta > 0 ? words.bridgeUp : words.bridgeDown, { value: size(delta) });
                const hint = fill(words.bridgeHint, { before: fmt(change.previous.import_kwh), now: fmt(change.current.import_kwh) });
                const covered = change.days < change.expected_days
                    ? " " + fill(words.bridgeDays, { days: fmt(change.days, 0), total: fmt(change.expected_days, 0) }) : "";
                const home = changes().find((_, i) => i === 0 && Math.abs(change.current.home_kwh - change.previous.home_kwh) >= 1);
                return { title: [title, home].filter(Boolean).join(" "), hint: hint + covered };
            });
            const bars = computed(() => {
                const parts = bridge.value.parts;
                const sides = [1, -1].map(sign => parts.filter(part => Math.sign(part.kwh) === sign));
                const sums = sides.map(side => side.reduce((sum, part) => sum + Math.abs(part.kwh), 0));
                const scale = Math.max(...sums) || 1;
                return sides.map((side, i) => ({
                    id: i ? "down" : "up", name: i ? words.pushDown : words.pushUp, width: sums[i] / scale * 100 + "%",
                    parts: side.map(part => ({
                        id: part.id, label: words["part_" + part.id][i], value: signed(part.kwh), grow: Math.abs(part.kwh),
                        wide: Math.abs(part.kwh) / scale >= 0.17, color: "var(" + PARTS[part.id] + ")",
                    })),
                })).filter(side => side.parts.length);
            });
            const showBalance = ref(false), showDays = ref(false);
            const balanceRows = computed(() => [["home_kwh", t.home_consumption_kwh], ["solar_kwh", t.solar_yield_kwh], ["export_kwh", t.grid_export_kwh],
                ["charged_kwh", words.charged], ["discharged_kwh", words.discharged], ["import_kwh", t.grid_import_kwh]]
                .map(([key, name]) => ({ key, name, now: bridge.value.current[key], before: bridge.value.previous[key] }))
                .filter(row => row.now != null && row.before != null));

            const hours = computed(() => story.value.hours.map(row =>
                Object.fromEntries(story.value.hour_fields.map((name, i) => [name, row[i]]))));
            const priceRange = computed(() => {
                const known = hours.value.map(row => row.price_ct).filter(Number.isFinite);
                return known.length ? [Math.min(...known), Math.max(...known)] : null;
            });
            const lenses = computed(() => ["source", ...(battery.value ? ["battery"] : []),
                ...(priceRange.value && priceRange.value[1] - priceRange.value[0] > 0.5 ? ["price"] : [])]);
            const lens = ref("source"), selected = ref(null), pointed = ref(null);
            watch(() => data.value.month, () => { selected.value = pointed.value = null; lens.value = "source"; });
            const legend = computed(() => {
                const sums = totals.value, shares = story.value.shares;
                if (lens.value === "price") {
                    return [[words.cheap, 10, 0], [words.dear, 100, 1]].map(([name, share, i]) => ({
                        name: name + " · " + unit(priceRange.value[i], "ct/kWh"), color: mix("--price-expensive", share) }));
                }
                const items = lens.value === "battery"
                    ? [["sun", words.fromSun, sums.solar_to_battery_kwh], ["grid", words.fromGrid, sums.grid_to_battery_kwh], ["battery", words.toHome, sums.battery_to_house_kwh]]
                    : [["sun", words.sun, sums.solar_to_house_kwh], ["battery", words.battery, sums.battery_to_house_kwh], ["grid", words.grid, sums.grid_to_house_kwh]];
                return items.filter(item => item[2] > 0).map(([name, label, kwh]) => ({
                    color: mix(TOKENS[name], STRENGTH[name][1]),
                    name: label + " · " + (lens.value !== "battery" && shares ? unit(shares[name], "%", 0) : unit(kwh, "kWh", 0)),
                }));
            });
            const byHour = computed(() => new Map(hours.value.map(row => [row.day + "-" + row.hour, row])));
            const clock = (from, to) => fill(words.clock, { from, to });
            const readout = computed(() => {
                const spot = pointed.value || selected.value;
                if (!spot) return null;
                const day = data.value.days[spot.day - 1];
                const title = formatDate(day.date, { day: "numeric", month: "long" });
                if (spot.hour == null) {
                    return { title: title + (day.corrected ? " · " + t.corrected : ""), items: [
                        ...["solar_yield_kwh", "home_consumption_kwh", "grid_import_kwh", "grid_export_kwh"].map(key => [t[key], unit(day[key], "kWh")]),
                        [t.autarky_percent, autarky(day)], [t.import_cost_eur, unit(day.cost_eur, "€", 2)]] };
                }
                const row = byHour.value.get(spot.day + "-" + spot.hour) || {};
                return { title: title + ", " + clock(spot.hour, spot.hour + 1), items: [
                    [words.home, unit(row.home, "kWh", 2)], [words.sun, unit(row.sun, "kWh", 2)],
                    ...(battery.value ? [[words.battery, unit(row.battery, "kWh", 2)]] : []), [words.grid, unit(row.grid, "kWh", 2)],
                    ...(row.solar_charge > 0 ? [[words.fromSun, unit(row.solar_charge, "kWh", 2)]] : []),
                    ...(row.grid_charge > 0 ? [[words.fromGrid, unit(row.grid_charge, "kWh", 2)]] : []),
                    ...(row.price_ct != null ? [[words.price, unit(row.price_ct, "ct/kWh")]] : []),
                    ...(row.soc_percent != null ? [[words.level, unit(row.soc_percent, "%", 0)]] : [])] };
            });
            const findings = computed(() => story.value.moments.map(item => {
                const v = item.values, day = number => data.value.days[number - 1].date;
                const days = dayRange.formatRange(new Date(day(item.day_from) + "T12:00Z"), new Date(day(item.day_to) + "T12:00Z"));
                const digits = { cost_eur: 2, kwh: 1, usual_kwh: 1 };
                const values = { days, clock: clock(item.hour_from, item.hour_to),
                    ...Object.fromEntries(Object.entries(v).map(([key, value]) => [key, typeof value === "number" ? fmt(value, digits[key] || 0) : value])) };
                const text = [words[item.id + "Text"]];
                if (item.id === "night_grid" && v.night_charge_kwh >= 1) text.push(words.nightCharge);
                if (item.id === "battery_empty") {
                    if (v.price_ct != null) text.push(words.emptyPrice);
                    if (v.top_cost && v.cost_eur != null) text.push(words.topCost);
                }
                if (item.id === "price_peak" && v.source) text.push(words["peak_" + v.source]);
                return { id: item.id, title: fill(words[item.id], values), text: text.map(line => fill(line, values)).join(" ") };
            }));

            const columns = computed(() => {
                const items = battery.value?.history || [];
                const top = Math.max(1, ...items.map(item => Math.abs(item.benefit_eur)));
                return items.map(item => ({
                    month: item.month, name: formatDate(item.month + "-01", { month: "short" }), value: euro(item.benefit_eur) + " €",
                    now: item.month === data.value.month, negative: item.benefit_eur < 0,
                    height: Math.max(1.5, Math.abs(item.benefit_eur) / top * 80) + "%",
                }));
            });
            const rule = computed(() => {
                const item = battery.value?.grid_charging;
                if (!item) return null;
                const scale = Math.max(item.needed_percent, item.gap_percent, 1) * 1.3;
                const values = { efficiency: fmt(item.efficiency_percent, 0), needed: fmt(item.needed_percent, 0), gap: fmt(Math.round(item.gap_percent) || 0, 0), net: size(item.net_eur) };
                const net = Math.round(item.net_eur);
                return { ...values, ok: item.paid_off, width: Math.max(0, item.gap_percent) / scale * 100 + "%",
                    mark: item.needed_percent / scale * 100 + "%",
                    text: fill(words.ruleText, values), note: [words.ruleNote, net ? fill(net > 0 ? words.netGain : words.netLoss, values) : ""].join(" "), end: fill(!net ? words.ruleEven : item.paid_off ? words.ruleYes : words.ruleNo, values) };
            });
            const flowKeys = ["solar_yield_kwh", "home_consumption_kwh", "grid_import_kwh", "grid_export_kwh"];
            const hoursTitle = computed(() => fill(words.hoursTitle, { month: monthOnly(data.value.month), count: fmt(hours.value.length, 0) }));
            return { words, fill, fmt, unit, signed, autarky, formatDate, t, story, bridge, battery, totals, opening, best, euro, monthOnly, bridgeText, bars,
                showBalance, balanceRows, hours, lenses, lens, legend, selected, pointed, readout, findings, columns, rule, flowKeys, showDays, hoursTitle };
        },
        template: `
        <div class="energy-month">
            <section class="energy-month-opening">
                <hubble-say :headline="opening.title" :detail="opening.detail" :tone="opening.tone"></hubble-say>
                <div class="energy-month-lead">
                    <span class="kpi-label">{{ data.finance.import_cost_eur == null ? t.grid_import_kwh : words.gridCost }} · {{ tools.monthName(data.month) }}</span>
                    <strong v-if="data.finance.import_cost_eur != null" class="energy-report-hero">{{ fmt(data.finance.import_cost_eur, 2) }}<small>&nbsp;€</small></strong>
                    <strong v-else class="energy-report-hero">{{ fmt(totals.grid_import_kwh, 0) }}<small v-if="totals.grid_import_kwh != null">&nbsp;kWh</small></strong>
                    <div v-if="data.finance.import_cost_eur != null" class="energy-report-lineitem"><span>{{ t.grid_import_kwh }}</span><strong>{{ unit(totals.grid_import_kwh, 'kWh', 0) }}</strong></div>
                    <div v-if="battery && battery.benefit_eur != null" class="energy-report-lineitem"><span>{{ words.batteryValue }}</span><strong>{{ euro(battery.benefit_eur) }}&nbsp;€</strong></div>
                    <div v-if="battery && battery.benefit_eur != null && best" class="energy-report-lineitem"><span>{{ fill(words.bestMonth, { month: monthOnly(best.month) }) }}</span><strong>{{ euro(best.benefit_eur) }}&nbsp;€</strong></div>
                    <div v-if="!battery || battery.benefit_eur == null" class="energy-report-lineitem"><span>{{ t.autarky_percent }}</span><strong>{{ autarky(totals) }}</strong></div>
                    <span v-if="demo" class="demo-chip">Demo · {{ t.demo }}</span>
                </div>
            </section>

            <section v-if="bridge" class="glass-card energy-month-bridge">
                <header class="chart-header">
                    <div><h3 class="chart-title">{{ bridgeText.title }}</h3><p class="chart-subtitle">{{ bridgeText.hint }}</p></div>
                    <button type="button" class="button secondary energy-report-interactive" :aria-expanded="showBalance"
                        @click="showBalance = !showBalance">{{ showBalance ? words.hideBalance : words.checkBalance }}</button>
                </header>
                <div v-for="side in bars" :key="side.id" class="energy-month-side">
                    <span v-if="bars.length > 1" class="kpi-label">{{ side.name }}</span>
                    <div class="energy-month-bar" :style="{width: side.width}" aria-hidden="true">
                        <div v-for="part in side.parts" :key="part.id" :style="{flexGrow: part.grow}">
                            <span class="energy-month-partname">{{ part.wide ? part.label : '' }} <strong v-if="part.wide">{{ part.value }}</strong></span>
                            <i :class="part.id" :style="{'--energy-month-part': part.color}"></i>
                        </div>
                    </div>
                    <div class="energy-month-parts">
                        <span v-for="part in side.parts" :key="part.id" :class="{ wide: part.wide }">
                            <i :class="part.id" :style="{'--energy-month-part': part.color}" aria-hidden="true"></i>{{ part.label }} <strong>{{ part.value }}&nbsp;kWh</strong></span>
                    </div>
                </div>
                <p v-if="bridge.parts.some(part => part.id === 'battery' && Math.abs(part.kwh) >= 5)" class="chart-subtitle energy-month-note">{{ words.batteryNote }}</p>
                <div v-if="showBalance" class="table-wrapper energy-month-gap">
                    <table>
                        <thead><tr><th><span class="energy-month-unit">kWh</span></th><th class="num">{{ data.month.slice(0, 4) }}</th><th class="num">{{ bridge.previous_month.slice(0, 4) }}</th><th class="num">{{ t.change }}</th></tr></thead>
                        <tbody><tr v-for="row in balanceRows" :key="row.key"><td>{{ row.name }}</td><td class="num">{{ fmt(row.now) }}</td>
                            <td class="num">{{ fmt(row.before) }}</td><td class="num">{{ signed(row.now - row.before) }}</td></tr></tbody>
                    </table>
                </div>
            </section>

            <section class="glass-card energy-month-hours">
                <header class="chart-header">
                    <div><h3 class="chart-title">{{ hours.length ? hoursTitle : tools.monthName(data.month) }}</h3>
                        <p class="chart-subtitle">{{ hours.length ? words['hint_' + lens] : words.noHours }}</p></div>
                    <div v-if="hours.length && lenses.length > 1" class="energy-report-row energy-report-interactive">
                        <button v-for="id in lenses" :key="id" type="button" class="period-btn" :class="{active: lens === id}"
                            :aria-pressed="lens === id" @click="lens = id">{{ words['lens_' + id] }}</button>
                    </div>
                </header>
                <template v-if="hours.length">
                    <hour-map :hours="hours" :days="data.days" :lens="lens" :moments="story.moments" :selected="selected" :tools="tools"
                        @select="selected = $event; pointed = null" @point="pointed = $event"></hour-map>
                    <div class="energy-month-legend">
                        <span v-for="item in legend" :key="item.name"><i :style="{background: item.color}" aria-hidden="true"></i>{{ item.name }}</span>
                        <span v-if="lens === 'source' && story.shares" class="energy-month-muted">{{ words.ofHome }}</span>
                    </div>
                    <div class="data-coverage-bar energy-month-readout energy-report-interactive" :aria-live="pointed ? 'off' : 'polite'">
                        <template v-if="readout"><strong>{{ readout.title }}</strong>
                            <span v-for="item in readout.items" :key="item[0]">{{ item[0] }} · {{ item[1] }}</span></template>
                        <span v-else>{{ words.pick }}</span>
                    </div>
                    <ol v-if="findings.length" class="energy-month-findings">
                        <li v-for="(item, i) in findings" :key="item.id"><b aria-hidden="true">{{ i + 1 }}</b>
                            <div><h4>{{ item.title }}</h4><p>{{ item.text }}</p></div></li>
                    </ol>
                </template>
            </section>

            <div v-if="columns.length > 1 || rule" class="energy-month-pair">
                <section v-if="columns.length > 1" class="glass-card">
                    <header class="chart-header"><div><h3 class="chart-title">{{ words.historyTitle }}</h3><p class="chart-subtitle">{{ words.historyHint }}</p></div></header>
                    <div class="energy-month-columns">
                        <div v-for="item in columns" :key="item.month" :class="{ now: item.now, negative: item.negative }">
                            <div class="energy-month-column">
                                <strong>{{ item.value }}</strong><i :style="{height: item.height}" aria-hidden="true"></i>
                            </div>
                            <span>{{ item.name }}</span>
                        </div>
                    </div>
                    <p class="chart-subtitle energy-month-note">{{ words.historyNote }}</p>
                </section>
                <section v-if="rule" class="glass-card">
                    <header class="chart-header"><div><h3 class="chart-title">{{ words.ruleTitle }}</h3><p class="chart-subtitle">{{ words.ruleHint }}</p></div></header>
                    <div class="energy-month-rulevalues">
                        <div><span class="kpi-label">{{ words.reached }}</span><strong>{{ rule.gap }}&nbsp;%</strong></div>
                        <div><span class="kpi-label">{{ words.needed }}</span><strong>{{ rule.needed }}&nbsp;%</strong></div>
                    </div>
                    <div class="energy-month-track" aria-hidden="true"><i :class="{ ok: rule.ok }" :style="{width: rule.width}"></i><b :style="{left: rule.mark}"></b></div>
                    <p>{{ rule.text }} <strong>{{ rule.end }}</strong></p>
                    <p class="chart-subtitle energy-month-note">{{ rule.note }}</p>
                </section>
            </div>

            <section class="glass-card">
                <header class="chart-header"><h3 class="chart-title">{{ words.figures }}</h3>
                    <span class="chip">{{ t.days }} · {{ fmt(data.days_known, 0) }} / {{ fmt(data.days_total, 0) }}
                        <template v-if="!data.complete || data.days_known < data.days_total"> · {{ t.incomplete }}</template></span>
                </header>
                <div class="kpi-grid">
                    <div class="kpi-card" v-for="key in flowKeys" :key="key">
                        <span class="kpi-label">{{ t[key] }}</span>
                        <strong class="kpi-value">{{ fmt(totals[key]) }}<small v-if="totals[key] != null">&nbsp;kWh</small></strong>
                        <span v-if="data.previous_year" class="chart-subtitle">{{ t.prior }} · {{ unit(data.previous_year[key], 'kWh') }}</span>
                    </div>
                </div>
                <slot></slot>
                <div class="energy-report-block">
                    <button type="button" class="button secondary energy-report-interactive" :aria-expanded="showDays"
                        @click="showDays = !showDays">{{ showDays ? words.hideDays : words.showDays }}</button>
                    <div class="energy-month-days" :class="{ 'energy-report-print': !showDays }">
                        <h4 class="chart-title">{{ words.dayTable }}</h4>
                        <div class="table-wrapper"><table>
                            <thead><tr><th>{{ t.date }}</th><th v-for="key in flowKeys" :key="key" class="num">{{ t[key] }} · <span class="energy-month-unit">kWh</span></th>
                                <th class="num">{{ t.autarky_percent }}</th><th class="num">{{ t.import_cost_eur }} · €</th></tr></thead>
                            <tbody><tr v-for="day in data.days" :key="day.date">
                                <td>{{ formatDate(day.date, { dateStyle: 'short' }) }}<small v-if="day.corrected"> · {{ t.corrected }}</small></td>
                                <td v-for="key in flowKeys" :key="key" class="num">{{ fmt(day[key]) }}</td>
                                <td class="num">{{ autarky(day) }}</td><td class="num">{{ fmt(day.cost_eur, 2) }}</td>
                            </tr></tbody>
                        </table></div>
                    </div>
                </div>
            </section>
        </div>`,
    };
    window.EnergyMonthSheet = EnergyMonthSheet;
})();
