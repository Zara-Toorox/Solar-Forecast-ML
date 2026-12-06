// Copyright (c) 2025 Zara-Toorox. See ../../LICENSE for license terms.
const PremiumDashboardLogic = {
    relevantFreshness(dashboard, heatPump, wallbox, weather) {
        const values = [dashboard.freshness?.energy || null];
        if (heatPump.configured || wallbox.configured) {
            values.push(dashboard.freshness?.eai || null);
        }
        if (weather.configured) {
            values.push(dashboard.freshness?.weather || null);
        }
        return values;
    },
    oldestFreshness(values) {
        const timestamps = values
            .map((value) => Date.parse(value))
            .filter(Number.isFinite);
        return timestamps.length === values.length
            ? Math.min(...timestamps)
            : null;
    },
    dataState(dashboard, values, now = Date.now()) {
        if (dashboard.is_demo) return "mock";
        if (!dashboard.freshness?.energy) return "unavailable";
        const oldest = PremiumDashboardLogic.oldestFreshness(values);
        if (!Number.isFinite(oldest)) return "stale";
        return now - oldest > 5 * 60 * 1000 ? "stale" : "live";
    },
};

const PremiumDashboardPage = ((Vue) => {
    const { ref, reactive, computed, onMounted, onUnmounted } = Vue;

    const COPY = {
        de: {
            demoTitle: "Premium-Demo · Beispieldaten",
            demoText: "Nach Eingabe einer gültigen Premium-Lizenz zeigt diese Ansicht ausschließlich deine realen Anlagenwerte.",
            energyNow: "Energie jetzt",
            weather: "Wetter & Warnungen",
            forecast: "Tagesprognose vs. IST",
            today: "Heute",
            solar: "Solar",
            home: "Haus",
            battery: "Akku",
            grid: "Netz",
            heatPump: "Wärmepumpe",
            wallbox: "Wallbox",
            notConfigured: "Nicht eingerichtet",
            details: "Details ansehen",
            updated: "Aktualisiert",
            accuracy: "Prognosegüte",
            forecastError: "Forecast-Fehler",
            actualSoFar: "Ist bisher",
            dayForecast: "Tagesprognose",
            learningBasis: "Lernbasis",
            discarded: "Heute verworfen",
            conservative: "P10 Tagesprognose",
            deviation: "Stand zur Prognose",
            pvToBattery: "PV lädt Akku",
            gridCharging: "Netzladung",
            charging: "Lädt",
            discharging: "Entlädt",
            standby: "Standby",
            import: "Bezug",
            export: "Einspeisung",
            noWarnings: "Keine aktiven Wetterwarnungen",
            retry: "Erneut laden",
            unavailable: "Dashboard-Daten sind vorübergehend nicht verfügbar.",
            gridImportUnknown: "Netzbezug unbekannt",
            price: "Strompreis",
            autarky: "Autarkie heute",
            solarToday: "Solar heute",
            premiumDemo: "Premium-Demo",
            homeFlow: "Zuhause im Energiefluss",
            energy: "Energie",
            currentFlow: "Aktueller Energiefluss",
            activeFlows: "Aktive Energieflüsse",
            dayProfile: "TAGESVERLAUF",
            todaySuffix: "heute",
            flows: {
                solarToHome: "PV zu Haus",
                solarToBattery: "PV zu Akku",
                gridToBattery: "Netz zu Akku",
                batteryToHome: "Akku zu Haus",
                solarToGrid: "PV zu Netz",
                gridToHome: "Netz zu Haus",
            },
            weatherNow: "WETTER JETZT",
            wind: "Wind",
            radiation: "Strahlung",
            solarForecast: "SOLARPROGNOSE",
            ofDayForecast: "von {value} Tagesprognose",
            autarkyShort: "Autarkie",
            horizonKicker: "HEUTE · SFML-STUNDENPROFIL",
            horizonTitle: "Solarverlauf, Forecast und konservativer Tagesplan",
            openForecast: "Forecast öffnen →",
            p10Short: "P10 konservativ",
            progressShort: "Stand",
            chartLabel: "Stündlicher Solar-Istwert, Forecast, Modellkorridor und proportional abgeleiteter konservativer Planverlauf",
            kwhPerHour: "kWh je Stunde",
            noHourlyValues: "Noch keine Stundenwerte für heute vorhanden.",
            legendActual: "Ist",
            legendForecast: "Forecast",
            legendCorridor: "Modellkorridor",
            legendP10: "Konservativer Planverlauf",
            detailsArrow: "Details →",
            sampleData: "Beispieldaten",
            learningPhase: "Lernphase",
            systemLearning: "SYSTEM & LERNEN",
            cleanLearningHours: "{value} saubere Lernstunden heute",
            dataStates: { mock: "MOCK", live: "LIVE", stale: "VERALTET", unavailable: "KEINE DATEN" },
            temperatureSources: { sensor: "Außensensor", weather_entity: "Wetter-App", mock: "Demo" },
            temperature: "Temperatur",
            weatherWarningActive: "Wetterwarnung aktiv",
            demoWeatherSummary: "Gute Solarbedingungen, später zunehmende Bewölkung",
            currentWeather: "Wetter aktuell",
            conditions: {
                "clear-night": "Klare Nacht",
                sunny: "Sonnig",
                partlycloudy: "Teilweise bewölkt",
                cloudy: "Bewölkt",
                rainy: "Regen",
                pouring: "Starkregen",
                snowy: "Schnee",
                fog: "Nebel",
                lightning: "Gewitter",
                "lightning-rainy": "Gewitterregen",
                windy: "Windig",
                hail: "Hagel",
            },
            heatPumpModes: { heating: "Heizen", dhw: "Warmwasser", defrost: "Abtauen" },
            vehicleConnected: "Fahrzeug verbunden",
            progressPending: "Tagesfortschritt wird ermittelt.",
            progressRemaining: "Noch {value} kWh bis zur Tagesprognose.",
            progressAbove: "{value} kWh über der Tagesprognose.",
            progressReached: "Tagesprognose erreicht.",
            accuracyYesterday: "Gestern {value}",
            accuracyPrevious: "Am {date}: {value}",
            reasons: {
                demand_limited_zero_export: "Nullexport/Basislast",
                suspected_battery_curtailment: "Vermutete Akku-Abregelung",
                mppt_throttled: "MPPT",
                inverter_clipped: "Clipping",
                full_battery_zero_export: "Akku voll, Nullexport",
                zero_export_limited: "Nullexport-Begrenzung",
                full_battery_export_limit: "Akku voll, Einspeiselimit",
                transition_curtailment: "Übergang Abregelung",
                unplausible_daily_yield_spike: "Unplausibler Ertragssprung",
                reconstructed_gap_interpolation: "Datenlücke ergänzt",
                emergency_outage_backfill_blocked: "Anlagenausfall",
                plant_outage: "Anlagenausfall",
                snow_covered_panels: "Schnee auf den Modulen",
                unexpected_snow: "Unerwarteter Schnee",
                unexpected_rain: "Unerwarteter Regen",
                unexpected_clouds: "Unerwartete Bewölkung",
                unexpected_sun: "Unerwartete Sonne",
                manual_pause: "Lernpause",
                weather_alert: "Wetteralarm",
                excluded: "Ausgeschlossen",
            },
            warnings: {
                high_precipitation_probability: "Hohe Regenwahrscheinlichkeit",
                heavy_precipitation: "Starkregen",
                heat_stress: "Hitzebelastung",
                freeze_risk: "Frostgefahr",
                strong_wind: "Starker Wind",
                storm_wind: "Sturmböen",
                thunderstorm: "Gewitter erwartet",
                hail: "Hagel erwartet",
                snow_or_ice: "Schnee oder Glätte erwartet",
                dense_fog: "Dichter Nebel erwartet",
                severe_weather: "Unwetter erwartet",
                forecast_stale: "Wetterprognose veraltet",
            },
            weatherNotice: "Wetterhinweis",
            officialWarning: "Amtliche Warnung",
            modelWarning: "Modellprognose · nicht amtlich",
            moreWarnings: "+{count} weitere",
        },
        en: {
            demoTitle: "Premium demo · Sample data",
            demoText: "After a valid premium licence is entered, this view shows only real installation data.",
            energyNow: "Energy now",
            weather: "Weather & warnings",
            forecast: "Daily forecast vs. actual",
            today: "Today",
            solar: "Solar",
            home: "Home",
            battery: "Battery",
            grid: "Grid",
            heatPump: "Heat pump",
            wallbox: "Wallbox",
            notConfigured: "Not configured",
            details: "View details",
            updated: "Updated",
            accuracy: "Forecast accuracy",
            forecastError: "Forecast error",
            actualSoFar: "Actual so far",
            dayForecast: "Daily forecast",
            learningBasis: "Learning basis",
            discarded: "Discarded today",
            conservative: "P10 daily forecast",
            deviation: "Progress to forecast",
            pvToBattery: "PV charges battery",
            gridCharging: "Grid charging",
            charging: "Charging",
            discharging: "Discharging",
            standby: "Standby",
            import: "Import",
            export: "Export",
            noWarnings: "No active weather warnings",
            retry: "Retry",
            unavailable: "Dashboard data is temporarily unavailable.",
            gridImportUnknown: "Grid import unknown",
            price: "Electricity price",
            autarky: "Autarky today",
            solarToday: "Solar today",
            premiumDemo: "Premium demo",
            homeFlow: "Home energy flow",
            energy: "Energy",
            currentFlow: "Current energy flow",
            activeFlows: "Active energy flows",
            dayProfile: "DAILY PROFILE",
            todaySuffix: "today",
            flows: {
                solarToHome: "PV to home",
                solarToBattery: "PV to battery",
                gridToBattery: "Grid to battery",
                batteryToHome: "Battery to home",
                solarToGrid: "PV to grid",
                gridToHome: "Grid to home",
            },
            weatherNow: "WEATHER NOW",
            wind: "Wind",
            radiation: "Radiation",
            solarForecast: "SOLAR FORECAST",
            ofDayForecast: "of {value} daily forecast",
            autarkyShort: "Autarky",
            horizonKicker: "TODAY · SFML HOURLY PROFILE",
            horizonTitle: "Solar profile, forecast and conservative daily plan",
            openForecast: "Open forecast →",
            p10Short: "P10 conservative",
            progressShort: "Progress",
            chartLabel: "Hourly solar actuals, forecast, model range and proportionally derived conservative plan",
            kwhPerHour: "kWh per hour",
            noHourlyValues: "No hourly values are available for today yet.",
            legendActual: "Actual",
            legendForecast: "Forecast",
            legendCorridor: "Model range",
            legendP10: "Conservative plan",
            detailsArrow: "Details →",
            sampleData: "Sample data",
            learningPhase: "Learning phase",
            systemLearning: "SYSTEM & LEARNING",
            cleanLearningHours: "{value} clean learning hours today",
            dataStates: { mock: "MOCK", live: "LIVE", stale: "STALE", unavailable: "NO DATA" },
            temperatureSources: { sensor: "Outdoor sensor", weather_entity: "Weather app", mock: "Demo" },
            temperature: "Temperature",
            weatherWarningActive: "Weather warning active",
            demoWeatherSummary: "Good solar conditions, clouds increasing later",
            currentWeather: "Current weather",
            conditions: {
                "clear-night": "Clear night",
                sunny: "Sunny",
                partlycloudy: "Partly cloudy",
                cloudy: "Cloudy",
                rainy: "Rain",
                pouring: "Heavy rain",
                snowy: "Snow",
                fog: "Fog",
                lightning: "Thunderstorm",
                "lightning-rainy": "Thunderstorm with rain",
                windy: "Windy",
                hail: "Hail",
            },
            heatPumpModes: { heating: "Heating", dhw: "Hot water", defrost: "Defrosting" },
            vehicleConnected: "Vehicle connected",
            progressPending: "Determining daily progress.",
            progressRemaining: "{value} kWh remaining to the daily forecast.",
            progressAbove: "{value} kWh above the daily forecast.",
            progressReached: "Daily forecast reached.",
            accuracyYesterday: "Yesterday {value}",
            accuracyPrevious: "On {date}: {value}",
            reasons: {
                demand_limited_zero_export: "Zero export/base load",
                suspected_battery_curtailment: "Suspected battery curtailment",
                mppt_throttled: "MPPT",
                inverter_clipped: "Clipping",
                full_battery_zero_export: "Battery full, zero export",
                zero_export_limited: "Zero export limit",
                full_battery_export_limit: "Battery full, export limit",
                transition_curtailment: "Curtailment transition",
                unplausible_daily_yield_spike: "Implausible yield spike",
                reconstructed_gap_interpolation: "Data gap filled",
                emergency_outage_backfill_blocked: "Plant outage",
                plant_outage: "Plant outage",
                snow_covered_panels: "Snow on panels",
                unexpected_snow: "Unexpected snow",
                unexpected_rain: "Unexpected rain",
                unexpected_clouds: "Unexpected clouds",
                unexpected_sun: "Unexpected sun",
                manual_pause: "Learning paused",
                weather_alert: "Weather alert",
                excluded: "Excluded",
            },
            warnings: {
                high_precipitation_probability: "High chance of rain",
                heavy_precipitation: "Heavy rain",
                heat_stress: "Heat stress",
                freeze_risk: "Frost risk",
                strong_wind: "Strong wind",
                storm_wind: "Storm gusts",
                thunderstorm: "Thunderstorms expected",
                hail: "Hail expected",
                snow_or_ice: "Snow or ice expected",
                dense_fog: "Dense fog expected",
                severe_weather: "Severe weather expected",
                forecast_stale: "Weather forecast outdated",
            },
            weatherNotice: "Weather notice",
            officialWarning: "Official warning",
            modelWarning: "Model forecast · not official",
            moreWarnings: "+{count} more",
        },
        pl: {
            demoTitle: "Demo Premium · Dane przykładowe",
            demoText: "Po wprowadzeniu ważnej licencji Premium ten widok pokazuje wyłącznie rzeczywiste dane instalacji.",
            energyNow: "Energia teraz",
            weather: "Pogoda i ostrzeżenia",
            forecast: "Prognoza dzienna a wynik",
            today: "Dzisiaj",
            solar: "Solar",
            home: "Dom",
            battery: "Akumulator",
            grid: "Sieć",
            heatPump: "Pompa ciepła",
            wallbox: "Wallbox",
            notConfigured: "Nie skonfigurowano",
            details: "Pokaż szczegóły",
            updated: "Aktualizacja",
            accuracy: "Jakość prognozy",
            forecastError: "Błąd prognozy",
            actualSoFar: "Wynik dotychczas",
            dayForecast: "Prognoza dzienna",
            learningBasis: "Podstawa uczenia",
            discarded: "Odrzucono dzisiaj",
            conservative: "Prognoza dzienna P10",
            deviation: "Stan do prognozy",
            pvToBattery: "PV ładuje akumulator",
            gridCharging: "Ładowanie z sieci",
            charging: "Ładowanie",
            discharging: "Rozładowanie",
            standby: "Gotowość",
            import: "Pobór",
            export: "Oddawanie",
            noWarnings: "Brak aktywnych ostrzeżeń",
            retry: "Ponów",
            unavailable: "Dane pulpitu są tymczasowo niedostępne.",
            gridImportUnknown: "Pobór z sieci nieznany",
            price: "Cena energii",
            autarky: "Autarkia dzisiaj",
            solarToday: "Solar dzisiaj",
            premiumDemo: "Demo Premium",
            homeFlow: "Przepływ energii w domu",
            energy: "Energia",
            currentFlow: "Bieżący przepływ energii",
            activeFlows: "Aktywne przepływy energii",
            dayProfile: "PRZEBIEG DNIA",
            todaySuffix: "dzisiaj",
            flows: {
                solarToHome: "PV do domu",
                solarToBattery: "PV do akumulatora",
                gridToBattery: "Sieć do akumulatora",
                batteryToHome: "Akumulator do domu",
                solarToGrid: "PV do sieci",
                gridToHome: "Sieć do domu",
            },
            weatherNow: "POGODA TERAZ",
            wind: "Wiatr",
            radiation: "Promieniowanie",
            solarForecast: "PROGNOZA SOLARNA",
            ofDayForecast: "z {value} prognozy dziennej",
            autarkyShort: "Autarkia",
            horizonKicker: "DZISIAJ · PROFIL GODZINOWY SFML",
            horizonTitle: "Przebieg PV, prognoza i konserwatywny plan dnia",
            openForecast: "Otwórz prognozę →",
            p10Short: "P10 konserwatywnie",
            progressShort: "Stan",
            chartLabel: "Godzinowa produkcja PV, prognoza, korytarz modelu i proporcjonalnie wyznaczony plan konserwatywny",
            kwhPerHour: "kWh na godzinę",
            noHourlyValues: "Brak jeszcze wartości godzinowych na dzisiaj.",
            legendActual: "Wynik",
            legendForecast: "Prognoza",
            legendCorridor: "Korytarz modelu",
            legendP10: "Plan konserwatywny",
            detailsArrow: "Szczegóły →",
            sampleData: "Dane przykładowe",
            learningPhase: "Faza uczenia",
            systemLearning: "SYSTEM I UCZENIE",
            cleanLearningHours: "{value} czystych godzin uczenia dzisiaj",
            dataStates: { mock: "MOCK", live: "LIVE", stale: "NIEAKTUALNE", unavailable: "BRAK DANYCH" },
            temperatureSources: { sensor: "Czujnik zewnętrzny", weather_entity: "Aplikacja pogodowa", mock: "Demo" },
            temperature: "Temperatura",
            weatherWarningActive: "Aktywne ostrzeżenie pogodowe",
            demoWeatherSummary: "Dobre warunki solarne, później rosnące zachmurzenie",
            currentWeather: "Bieżąca pogoda",
            conditions: {
                "clear-night": "Bezchmurna noc",
                sunny: "Słonecznie",
                partlycloudy: "Częściowe zachmurzenie",
                cloudy: "Pochmurno",
                rainy: "Deszcz",
                pouring: "Ulewa",
                snowy: "Śnieg",
                fog: "Mgła",
                lightning: "Burza",
                "lightning-rainy": "Burza z deszczem",
                windy: "Wietrznie",
                hail: "Grad",
            },
            heatPumpModes: { heating: "Grzanie", dhw: "Ciepła woda", defrost: "Odszranianie" },
            vehicleConnected: "Pojazd podłączony",
            progressPending: "Trwa ustalanie postępu dnia.",
            progressRemaining: "Jeszcze {value} kWh do prognozy dziennej.",
            progressAbove: "{value} kWh powyżej prognozy dziennej.",
            progressReached: "Prognoza dzienna osiągnięta.",
            accuracyYesterday: "Wczoraj {value}",
            accuracyPrevious: "{date}: {value}",
            reasons: {
                demand_limited_zero_export: "Zerowy eksport/obciążenie bazowe",
                suspected_battery_curtailment: "Podejrzenie ograniczenia przez akumulator",
                mppt_throttled: "MPPT",
                inverter_clipped: "Clipping",
                full_battery_zero_export: "Pełny akumulator, zerowy eksport",
                zero_export_limited: "Limit zerowego eksportu",
                full_battery_export_limit: "Pełny akumulator, limit eksportu",
                transition_curtailment: "Przejście ograniczenia mocy",
                unplausible_daily_yield_spike: "Nieprawdopodobny skok uzysku",
                reconstructed_gap_interpolation: "Uzupełniona luka danych",
                emergency_outage_backfill_blocked: "Awaria instalacji",
                plant_outage: "Awaria instalacji",
                snow_covered_panels: "Śnieg na panelach",
                unexpected_snow: "Nieoczekiwany śnieg",
                unexpected_rain: "Nieoczekiwany deszcz",
                unexpected_clouds: "Nieoczekiwane zachmurzenie",
                unexpected_sun: "Nieoczekiwane słońce",
                manual_pause: "Pauza nauki",
                weather_alert: "Alert pogodowy",
                excluded: "Wykluczone",
            },
            warnings: {
                high_precipitation_probability: "Wysokie prawdopodobieństwo opadów",
                heavy_precipitation: "Intensywne opady",
                heat_stress: "Obciążenie upałem",
                freeze_risk: "Ryzyko przymrozku",
                strong_wind: "Silny wiatr",
                storm_wind: "Porywy sztormowe",
                thunderstorm: "Spodziewane burze",
                hail: "Spodziewany grad",
                snow_or_ice: "Spodziewany śnieg lub gołoledź",
                dense_fog: "Spodziewana gęsta mgła",
                severe_weather: "Spodziewane gwałtowne zjawiska",
                forecast_stale: "Prognoza pogody nieaktualna",
            },
            weatherNotice: "Komunikat pogodowy",
            officialWarning: "Oficjalne ostrzeżenie",
            modelWarning: "Prognoza modelu · nieoficjalna",
            moreWarnings: "+{count} kolejne",
        },
    };

    const _PremiumDashboardPage = {
        emits: ["navigate", "mode-change"],
        template: `
            <section class="premium-dashboard" aria-labelledby="premium-dashboard-title">
                <h2 id="premium-dashboard-title" class="sr-only">{{ copy.energyNow }}</h2>

                <div v-if="pageReason === 'no_license'" class="premium-demo-banner demo-banner" role="status">
                    <div><strong>{{ copy.demoTitle }}</strong><span>{{ copy.demoText }}</span></div>
                    <span class="premium-demo-chip demo-chip">MOCK</span>
                </div>

                <div v-if="error" class="premium-dashboard-error" role="alert">
                    <span>{{ copy.unavailable }}</span>
                    <button type="button" @click="load(true)">{{ copy.retry }}</button>
                </div>

                <div v-if="!loaded" class="premium-dashboard-loading" role="status">
                    <span class="loading-indicator" aria-hidden="true"></span>
                    <strong>Übersicht</strong>
                </div>

                <template v-else>
                    <div class="orbit-cockpit">
                        <header class="orbit-status-rail">
                            <div class="orbit-status-copy">
                                <span class="orbit-kicker">SFML · HOME ENERGY</span>
                                <strong>{{ dashboard.is_demo ? copy.premiumDemo : copy.homeFlow }}</strong>
                            </div>
                            <div class="orbit-status-meta">
                                <span :class="['premium-mode-chip', dataState]">
                                    <i aria-hidden="true"></i>{{ dataStateLabel }}
                                </span>
                                <span>{{ copy.energy }} {{ updatedTime }}</span>
                                <span>{{ weatherSymbol }} {{ temperature(weather.temperature_c) }}</span>
                            </div>
                        </header>

                        <div class="orbit-main-grid">
                            <article class="orbit-stage" :aria-label="copy.currentFlow">
                                <div class="orbit-ambient" aria-hidden="true"></div>
                                <div class="orbit-landscape" aria-hidden="true"></div>
                                <div class="orbit-hubble-watch" aria-hidden="true">
                                    <img class="orbit-hubble-head" src="/api/sfml_stats/static/modern/assets/hubble-orbit-head.png" alt="" loading="lazy" decoding="async">
                                </div>
                                <div class="orbit-flow-scene">
                                <svg class="orbit-day-dial" viewBox="0 0 1000 480"
                                     preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                                    <path class="orbit-day-track" pathLength="100"
                                          d="M60 430 C170 55 830 55 940 430"></path>
                                    <path class="orbit-day-progress" pathLength="100"
                                          :style="{ strokeDasharray: dayArc.progress + ' 100' }"
                                          d="M60 430 C170 55 830 55 940 430"></path>
                                    <g class="orbit-day-sun"
                                       :transform="'translate(' + dayArc.x + ' ' + dayArc.y + ')'">
                                        <circle r="19"></circle>
                                        <circle r="7"></circle>
                                    </g>
                                    <text x="60" y="462">06:00</text>
                                    <text class="orbit-day-title" x="500" y="72">{{ copy.dayProfile }}</text>
                                    <text x="940" y="462">21:00</text>
                                </svg>

                                <svg class="orbit-flow-canvas" viewBox="0 0 1000 620"
                                     preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                                    <defs>
                                        <marker id="orbit-flow-arrow" viewBox="0 0 8 8" refX="7" refY="4"
                                                markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                                            <path d="M0 0 L8 4 L0 8 Z" fill="context-stroke"></path>
                                        </marker>
                                    </defs>
                                    <path class="orbit-flow base solar-path" d="M435 390 C320 340 235 175 110 124"></path>
                                    <path class="orbit-flow energy solar-path source-solar reverse"
                                          :class="{ active: positive(energy.solar_to_house_w) }"
                                          marker-start="url(#orbit-flow-arrow)"
                                          :style="flowStyle(energy.solar_to_house_w)" d="M435 390 C320 340 235 175 110 124"></path>
                                    <path class="orbit-flow pulse solar-path source-solar reverse"
                                          :class="{ active: positive(energy.solar_to_house_w) }"
                                          :style="flowStyle(energy.solar_to_house_w)"
                                          d="M435 390 C320 340 235 175 110 124"></path>
                                    <path class="orbit-flow base battery-path" d="M565 415 C690 430 770 500 890 512"></path>
                                    <path class="orbit-flow energy battery-path"
                                          :class="{
                                              active: batteryChargeW || positive(energy.battery_to_house_w),
                                              reverse: !batteryChargeW && positive(energy.battery_to_house_w),
                                              'source-solar': positive(energy.solar_to_battery_w) && !positive(energy.grid_to_battery_w),
                                              'source-grid': positive(energy.grid_to_battery_w),
                                              'source-battery': !batteryChargeW && positive(energy.battery_to_house_w),
                                          }"
                                          :marker-start="!batteryChargeW && positive(energy.battery_to_house_w) ? 'url(#orbit-flow-arrow)' : null"
                                          :marker-end="batteryChargeW ? 'url(#orbit-flow-arrow)' : null"
                                          :style="flowStyle(batteryChargeW ? batteryChargeW : energy.battery_to_house_w)"
                                          d="M565 415 C690 430 770 500 890 512"></path>
                                    <path class="orbit-flow pulse battery-path"
                                          :class="{
                                              active: batteryChargeW || positive(energy.battery_to_house_w),
                                              reverse: !batteryChargeW && positive(energy.battery_to_house_w),
                                              'source-solar': positive(energy.solar_to_battery_w) && !positive(energy.grid_to_battery_w),
                                              'source-grid': positive(energy.grid_to_battery_w),
                                              'source-battery': !batteryChargeW && positive(energy.battery_to_house_w),
                                          }"
                                          :style="flowStyle(batteryChargeW ? batteryChargeW : energy.battery_to_house_w)"
                                          d="M565 415 C690 430 770 500 890 512"></path>
                                    <path class="orbit-flow base grid-path" d="M435 425 C310 448 230 500 110 512"></path>
                                    <path class="orbit-flow energy grid-path"
                                          :class="{
                                              active: positive(energy.grid_export_w) || positive(energy.grid_import_w),
                                              reverse: !positive(energy.grid_export_w) && positive(energy.grid_import_w),
                                              'source-solar': positive(energy.grid_export_w),
                                              'source-grid': !positive(energy.grid_export_w) && positive(energy.grid_import_w),
                                          }"
                                          :marker-start="!positive(energy.grid_export_w) && positive(energy.grid_import_w) ? 'url(#orbit-flow-arrow)' : null"
                                          :marker-end="positive(energy.grid_export_w) ? 'url(#orbit-flow-arrow)' : null"
                                          :style="flowStyle(positive(energy.grid_export_w) ? energy.grid_export_w : energy.grid_import_w)"
                                          d="M435 425 C310 448 230 500 110 512"></path>
                                    <path class="orbit-flow pulse grid-path"
                                          :class="{
                                              active: positive(energy.grid_export_w) || positive(energy.grid_import_w),
                                              reverse: !positive(energy.grid_export_w) && positive(energy.grid_import_w),
                                              'source-solar': positive(energy.grid_export_w),
                                              'source-grid': !positive(energy.grid_export_w) && positive(energy.grid_import_w),
                                          }"
                                          :style="flowStyle(positive(energy.grid_export_w) ? energy.grid_export_w : energy.grid_import_w)"
                                          d="M435 425 C310 448 230 500 110 512"></path>
                                </svg>

                                <p class="sr-only">
                                    <span v-if="positive(energy.solar_to_house_w)">{{ copy.flows.solarToHome }}: {{ power(energy.solar_to_house_w) }}. </span>
                                    <span v-if="positive(energy.solar_to_battery_w)">{{ copy.flows.solarToBattery }}: {{ power(energy.solar_to_battery_w) }}. </span>
                                    <span v-if="positive(energy.grid_to_battery_w)">{{ copy.flows.gridToBattery }}: {{ power(energy.grid_to_battery_w) }}. </span>
                                    <span v-else-if="positive(energy.battery_to_house_w)">{{ copy.flows.batteryToHome }}: {{ power(energy.battery_to_house_w) }}. </span>
                                    <span v-if="positive(energy.grid_export_w)">{{ copy.flows.solarToGrid }}: {{ power(energy.grid_export_w) }}. </span>
                                    <span v-else-if="positive(energy.grid_to_house_w)">{{ copy.flows.gridToHome }}: {{ power(energy.grid_to_house_w) }}. </span>
                                </p>

                                <button type="button" class="orbit-anchor solar" @click="navigate('solar')">
                                    <span class="orbit-anchor-icon" aria-hidden="true">☀</span>
                                    <small>{{ copy.solar }}</small>
                                    <strong>{{ power(energy.solar_power_w) }}</strong>
                                    <span>{{ energyValue(energy.solar_yield_today_kwh) }} {{ copy.todaySuffix }}</span>
                                </button>

                                <button type="button" class="orbit-anchor battery" @click="navigate('energy')">
                                    <span class="orbit-anchor-icon" aria-hidden="true">▰</span>
                                    <small>{{ copy.battery }}</small>
                                    <strong>{{ percent(energy.battery_soc_percent) }}</strong>
                                    <span>{{ batteryState }}</span>
                                </button>

                                <button type="button" class="orbit-anchor grid" @click="navigate('energy')">
                                    <span class="orbit-anchor-icon" aria-hidden="true">⌁</span>
                                    <small>{{ copy.grid }}</small>
                                    <strong>{{ gridPower }}</strong>
                                    <span>{{ gridState }}</span>
                                </button>

                                <button type="button" class="orbit-core" @click="navigate('energy')">
                                    <span class="orbit-core-label">{{ copy.home }}</span>
                                    <strong>{{ power(energy.home_consumption_w) }}</strong>
                                    <span>{{ energyValue(energy.home_consumption_today_kwh) }} {{ copy.todaySuffix }}</span>
                                </button>

                                <div class="orbit-mobile-flows" :aria-label="copy.activeFlows">
                                    <span v-if="positive(energy.solar_to_house_w)">PV → {{ copy.home }} {{ power(energy.solar_to_house_w) }}</span>
                                    <span v-if="positive(energy.solar_to_battery_w)">PV → {{ copy.battery }} {{ power(energy.solar_to_battery_w) }}</span>
                                    <span v-if="positive(energy.grid_to_battery_w)">{{ copy.grid }} → {{ copy.battery }} {{ power(energy.grid_to_battery_w) }}</span>
                                    <span v-else-if="positive(energy.battery_to_house_w)">{{ copy.battery }} → {{ copy.home }} {{ power(energy.battery_to_house_w) }}</span>
                                    <span v-if="positive(energy.grid_export_w)">PV → {{ copy.grid }} {{ power(energy.grid_export_w) }}</span>
                                    <span v-else-if="positive(energy.grid_to_house_w)">{{ copy.grid }} → {{ copy.home }} {{ power(energy.grid_to_house_w) }}</span>
                                </div>
                                </div>

                                <div class="orbit-stage-caption">
                                    <strong>{{ progressText }}</strong>
                                </div>
                            </article>

                            <aside class="orbit-decision-rail">
                                <button type="button" class="orbit-decision weather" @click="navigate(weatherTarget)">
                                    <div class="orbit-decision-heading">
                                        <small>{{ copy.weatherNow }}</small>
                                        <span>{{ temperatureSourceLabel }}</span>
                                    </div>
                                    <div class="orbit-weather-main">
                                        <span class="orbit-weather-current" aria-hidden="true">
                                            <b>{{ weatherSymbol }}</b>
                                            <strong>{{ temperature(weather.temperature_c) }}</strong>
                                        </span>
                                        <div>
                                            <strong>{{ weatherConditionText }}</strong>
                                            <span>{{ weatherText }}</span>
                                        </div>
                                    </div>
                                    <div class="orbit-decision-metrics">
                                        <span><small>{{ copy.wind }}</small><strong>{{ speed(weather.wind_speed_kmh) }}</strong></span>
                                        <span><small>{{ copy.radiation }}</small><strong>{{ radiation(weather.solar_radiation_wm2) }}</strong></span>
                                    </div>
                                    <div v-if="primaryWarning" class="orbit-weather-warning">
                                        <b aria-hidden="true">{{ warningIcon(primaryWarning) }}</b>
                                        <span><strong>{{ warningLabel(primaryWarning) }}</strong><small>{{ warningPeriod(primaryWarning) }}{{ additionalWarningText }}</small><small>{{ warningSourceLabel(primaryWarning) }}</small></span>
                                    </div>
                                    <i aria-hidden="true">→</i>
                                </button>

                                <button type="button" class="orbit-decision solar-overview" @click="navigate('solar')">
                                    <div class="orbit-decision-heading">
                                        <small>{{ copy.solarForecast }}</small>
                                        <span>{{ updatedTime }}</span>
                                    </div>
                                    <div class="orbit-solar-overview-main">
                                        <div class="orbit-solar-yield">
                                            <strong>{{ energyValue(forecast.actual_kwh) }}</strong>
                                            <span>{{ fill(copy.ofDayForecast, { value: energyValue(forecast.forecast_kwh) }) }}</span>
                                        </div>
                                        <div class="orbit-forecast-quality">
                                            <strong>{{ percent(forecast.accuracy_percent, 1) }}</strong>
                                            <small>{{ copy.accuracy }}</small>
                                            <span v-if="previousAccuracyText">{{ previousAccuracyText }}</span>
                                        </div>
                                    </div>
                                    <div v-if="hasForecastProgress" class="orbit-solar-progress" aria-hidden="true">
                                        <i :style="{ width: progressPercent + '%' }"></i>
                                    </div>
                                    <span class="orbit-solar-progress-text">{{ progressText }}</span>
                                    <div class="orbit-decision-metrics">
                                        <span><small>{{ copy.autarkyShort }}</small><strong>{{ percent(energy.autarky_percent) }}</strong></span>
                                        <span><small>{{ copy.price }}</small><strong>{{ priceValue(price.current_ct_per_kwh) }}</strong></span>
                                    </div>
                                    <i aria-hidden="true">→</i>
                                </button>
                            </aside>
                        </div>

                        <div class="orbit-lower-grid">
                            <article class="orbit-horizon">
                                <header>
                                    <div>
                                        <span class="orbit-kicker">{{ copy.horizonKicker }}</span>
                                        <h3>{{ copy.horizonTitle }}</h3>
                                    </div>
                                    <button type="button" @click="navigate('solar')">{{ copy.openForecast }}</button>
                                </header>

                                <div class="orbit-horizon-body">
                                    <div class="orbit-horizon-values">
                                        <button type="button" @click="navigate('solar')"><small>{{ copy.actualSoFar }}</small><strong>{{ energyValue(forecast.actual_kwh) }}</strong></button>
                                        <button type="button" @click="navigate('solar')"><small>{{ copy.dayForecast }}</small><strong>{{ energyValue(forecast.forecast_kwh) }}</strong></button>
                                        <button type="button" @click="navigate('solar')"><small>{{ copy.p10Short }}</small><strong>{{ energyValue(forecast.conservative_kwh) }}</strong></button>
                                        <button type="button" @click="navigate('solar')"><small>{{ copy.progressShort }}</small><strong>{{ signed(forecast.deviation_kwh, " kWh") }}</strong></button>
                                    </div>

                                    <div class="orbit-chart-wrap">
                                        <svg v-if="chartModel.hasData" class="orbit-forecast-chart"
                                             viewBox="0 0 1000 280" role="img"
                                             :aria-label="copy.chartLabel">
                                            <g class="orbit-chart-grid">
                                                <text class="orbit-chart-unit" x="64" y="18">{{ copy.kwhPerHour }}</text>
                                                <line v-for="tick in chartModel.yTicks" :key="'y-' + tick.label"
                                                      x1="64" x2="980" :y1="tick.y" :y2="tick.y"></line>
                                                <text v-for="(tick, index) in chartModel.yTicks" :key="'yl-' + tick.label"
                                                      :class="['orbit-chart-y-label', { 'mobile-skip': index % 2 === 1 }]"
                                                      x="52" :y="tick.y + 4">{{ tick.label }}</text>
                                                <text v-for="(tick, index) in chartModel.xTicks" :key="'x-' + tick.label"
                                                      :class="['orbit-chart-x-label', { 'mobile-skip': index % 2 === 1 }]"
                                                      :x="tick.x" y="268">{{ tick.label }}</text>
                                            </g>
                                            <path class="orbit-chart-band" :d="chartModel.bandPath"></path>
                                            <path class="orbit-chart-p10" :d="chartModel.p10Path"></path>
                                            <path class="orbit-chart-forecast" :d="chartModel.forecastPath"></path>
                                            <path class="orbit-chart-actual" :d="chartModel.actualPath"></path>
                                            <line v-if="chartModel.currentX !== null" class="orbit-chart-now"
                                                  :x1="chartModel.currentX" :x2="chartModel.currentX"
                                                  y1="24" y2="240"></line>
                                            <circle v-if="chartModel.actualPoint" class="orbit-chart-point"
                                                    :cx="chartModel.actualPoint.x" :cy="chartModel.actualPoint.y" r="6"></circle>
                                        </svg>
                                        <div v-else class="orbit-chart-empty">{{ copy.noHourlyValues }}</div>
                                        <div class="orbit-chart-legend">
                                            <span class="actual">{{ copy.legendActual }}</span>
                                            <span class="forecast">{{ copy.legendForecast }}</span>
                                            <span v-if="chartModel.hasCorridor" class="corridor">{{ copy.legendCorridor }}</span>
                                            <span class="p10">{{ copy.legendP10 }}</span>
                                        </div>
                                    </div>
                                </div>

                                <button type="button" class="orbit-quality-strip" @click="navigate('quality')">
                                    <span><small>{{ copy.accuracy }}</small><strong>{{ percent(forecast.accuracy_percent, 1) }}</strong></span>
                                    <span><small>{{ copy.forecastError }}</small><strong>{{ signed(forecast.forecast_error_percent, " %") }}</strong></span>
                                    <span><small>{{ copy.learningBasis }}</small><strong>{{ forecast.learning_hours ?? "—" }}/{{ forecast.learning_candidates ?? "—" }} h</strong></span>
                                    <span><small>{{ copy.discarded }}</small><strong>{{ forecast.discarded_hours ?? 0 }} h · {{ reasonLabel(forecast.discarded_reason) }}</strong></span>
                                    <i>{{ copy.detailsArrow }}</i>
                                </button>
                            </article>

                            <div class="orbit-device-showcase">
                                <button type="button" class="orbit-device heatpump" @click="navigate('eai')">
                                    <img class="orbit-device-product"
                                         src="/api/sfml_stats/static/modern/assets/heat-pump-v3.webp"
                                         alt="" loading="lazy" decoding="async">
                                    <div>
                                        <small>ENERGY AI</small>
                                        <strong>{{ copy.heatPump }}</strong>
                                        <span>{{ tileReason(heatPump) === "feature_off" ? copy.sampleData : tileReason(heatPump) === "learning" ? copy.learningPhase : tileReason(heatPump) === "no_license" ? copy.premiumDemo : (heatPump.configured ? (heatPump.recommendation || heatPumpMode) : copy.notConfigured) }}</span>
                                    </div>
                                    <b>{{ (heatPump.configured || heatPump.is_demo) ? powerKw(heatPump.power_kw) : "→" }}</b>
                                </button>

                                <button type="button" class="orbit-device wallbox" @click="navigate('mobility')">
                                    <img class="orbit-device-product"
                                         src="/api/sfml_stats/static/modern/assets/wallbox-v3.webp"
                                         alt="" loading="lazy" decoding="async">
                                    <div>
                                        <small>ENERGY AI</small>
                                        <strong>{{ copy.wallbox }}</strong>
                                        <span>{{ tileReason(wallbox) === "feature_off" ? copy.sampleData : tileReason(wallbox) === "learning" ? copy.learningPhase : tileReason(wallbox) === "no_license" ? copy.premiumDemo : (wallbox.configured ? (wallbox.recommendation || wallboxState) : copy.notConfigured) }}</span>
                                    </div>
                                    <b>{{ (wallbox.configured || wallbox.is_demo) ? powerKw(wallbox.power_kw) : "→" }}</b>
                                </button>

                                <button type="button" class="orbit-device quality" @click="navigate('weather_energy')">
                                    <span class="orbit-device-icon" aria-hidden="true">◎</span>
                                    <div>
                                        <small>{{ copy.systemLearning }}</small>
                                        <strong>{{ percent(forecast.accuracy_percent, 1) }} {{ copy.accuracy }}</strong>
                                        <span>{{ fill(copy.cleanLearningHours, { value: forecast.learning_hours ?? "—" }) }}</span>
                                    </div>
                                    <b>→</b>
                                </button>
                            </div>
                        </div>

                        <footer class="premium-attribution">Powered by Solar Forecast ML by Zara-Toorox</footer>
                    </div>
                </template>
            </section>
        `,
        setup(_props, { emit }) {
            const locale = window.SFMLI18n?.current || "en";
            const copy = COPY[locale] || COPY.en;
            const fill = (text, params) => text.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? "");
            const loaded = ref(false);
            const error = ref(null);
            const dashboard = reactive({
                mode: "loading",
                is_demo: false,
                generated_at: null,
            });
            const energy = reactive({});
            const forecast = reactive({});
            const price = reactive({});
            const heatPump = reactive({});
            const wallbox = reactive({});
            const weather = reactive({ warnings: [] });
            const hasSnapshot = ref(false);
            let timer = null;
            let requestPending = false;

            const assign = (target, source) => {
                Object.keys(target).forEach((key) => delete target[key]);
                Object.assign(target, source || {});
            };

            async function load(forceRefresh = false) {
                if (requestPending) return;
                requestPending = true;
                try {
                    const response = await SFMLApi.fetch(
                        "/api/sfml_stats/modern/premium-dashboard",
                        { forceRefresh, ttl: 0 },
                    );
                    const data = response?.data || response;
                    Object.assign(dashboard, data || {});
                    assign(energy, data?.energy);
                    assign(forecast, data?.forecast);
                    assign(price, data?.price);
                    assign(heatPump, data?.heat_pump);
                    assign(wallbox, data?.wallbox);
                    assign(weather, data?.weather);
                    hasSnapshot.value = true;
                    error.value = null;
                    loaded.value = true;
                    emit("mode-change", dashboard.mode);
                } catch (err) {
                    if (!hasSnapshot.value) {
                        Object.assign(dashboard, {
                            mode: "unavailable",
                            is_demo: false,
                            generated_at: null,
                        });
                        assign(energy);
                        assign(forecast);
                        assign(price);
                        assign(heatPump);
                        assign(wallbox);
                        assign(weather, { warnings: [] });
                    }
                    error.value = err?.message || copy.unavailable;
                    loaded.value = true;
                    emit("mode-change", "unavailable");
                } finally {
                    requestPending = false;
                }
            }

            function schedule() {
                window.clearInterval(timer);
                if (!document.hidden) timer = window.setInterval(() => load(true), 15000);
            }

            function handleVisibility() {
                if (document.hidden) {
                    window.clearInterval(timer);
                } else {
                    load(true);
                    schedule();
                }
            }

            function navigate(page) {
                emit("navigate", page);
            }

            const numeric = (value) => {
                if (value === null || value === undefined || value === "") return null;
                const number = Number(value);
                return Number.isFinite(number) ? number : null;
            };
            const formatNumber = (value, digits = 1) => {
                const number = numeric(value);
                if (number === null) return "—";
                return new Intl.NumberFormat(locale, {
                    minimumFractionDigits: digits,
                    maximumFractionDigits: digits,
                }).format(number);
            };
            const power = (value) => {
                const watts = numeric(value);
                if (watts === null) return "—";
                return Math.abs(watts) >= 1000
                    ? `${formatNumber(watts / 1000)} kW`
                    : `${formatNumber(watts, 0)} W`;
            };
            const powerKw = (value) => numeric(value) !== null
                ? `${formatNumber(value)} kW`
                : "—";
            const energyValue = (value) => numeric(value) !== null
                ? `${formatNumber(value)} kWh`
                : "—";
            const percent = (value, digits = 0) => numeric(value) !== null
                ? `${formatNumber(value, digits)} %`
                : "—";
            const temperature = (value) => numeric(value) !== null
                ? `${formatNumber(value)} °C`
                : "—";
            const speed = (value) => numeric(value) !== null
                ? `${formatNumber(value, 0)} km/h`
                : "—";
            const radiation = (value) => numeric(value) !== null
                ? `${formatNumber(value, 0)} W/m²`
                : "—";
            const priceValue = (value) => numeric(value) !== null
                ? `${formatNumber(value, 2)} ct/kWh`
                : "—";
            const signed = (value, unit) => {
                const number = numeric(value);
                if (number === null) return "—";
                return `${number > 0 ? "+" : ""}${formatNumber(number)}${unit}`;
            };
            const positive = (value) => {
                const number = numeric(value);
                return number !== null && number > 10;
            };
            const haTimeZone = computed(() => {
                const candidate = dashboard.time_context?.timezone;
                try {
                    new Intl.DateTimeFormat("en-US", { timeZone: candidate || "UTC" });
                    return candidate || "UTC";
                } catch {
                    return "UTC";
                }
            });
            const haDateParts = (value) => {
                const date = value instanceof Date ? value : new Date(value);
                if (Number.isNaN(date.getTime())) return {};
                return Object.fromEntries(
                    new Intl.DateTimeFormat("en-US", {
                        timeZone: haTimeZone.value,
                        hour: "2-digit",
                        minute: "2-digit",
                        hourCycle: "h23",
                    }).formatToParts(date).map((part) => [part.type, part.value]),
                );
            };

            const relevantFreshness = computed(() => PremiumDashboardLogic.relevantFreshness(
                dashboard,
                heatPump,
                wallbox,
                weather,
            ));
            const oldestRelevantFreshness = computed(
                () => PremiumDashboardLogic.oldestFreshness(relevantFreshness.value),
            );
            const updatedTime = computed(() => {
                return Number.isFinite(oldestRelevantFreshness.value)
                    ? new Intl.DateTimeFormat(locale, {
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: haTimeZone.value,
                    }).format(new Date(oldestRelevantFreshness.value))
                    : "—";
            });
            const dataState = computed(
                () => PremiumDashboardLogic.dataState(dashboard, relevantFreshness.value),
            );
            const dataStateLabel = computed(() => copy.dataStates[dataState.value]);
            const batteryChargeW = computed(() => {
                const solar = positive(energy.solar_to_battery_w) ? numeric(energy.solar_to_battery_w) : 0;
                const grid = positive(energy.grid_to_battery_w) ? numeric(energy.grid_to_battery_w) : 0;
                return (solar || 0) + (grid || 0);
            });
            const batteryState = computed(() => {
                if (positive(energy.grid_to_battery_w)) {
                    return `${copy.gridCharging} · ${power(energy.grid_to_battery_w)}`;
                }
                if (positive(energy.solar_to_battery_w)) return `${copy.charging} · ${power(energy.solar_to_battery_w)}`;
                if (positive(energy.battery_to_house_w)) return `${copy.discharging} · ${power(energy.battery_to_house_w)}`;
                if (numeric(energy.battery_soc_percent) === null) return copy.unavailable;
                return copy.standby;
            });
            const gridState = computed(() => {
                if (positive(energy.grid_import_w)) return copy.import;
                if (positive(energy.grid_export_w)) return copy.export;
                if (numeric(energy.grid_import_w) === null && numeric(energy.grid_export_w) === null) return copy.unavailable;
                // A withheld import leaves only the export; that 0 does not say how much is imported.
                if (energy.grid_import_w === null) return copy.gridImportUnknown;
                return copy.standby;
            });
            const gridPower = computed(() => {
                if (energy.grid_import_w === null && !positive(energy.grid_export_w)) return power(null);
                return power(positive(energy.grid_import_w) ? energy.grid_import_w : energy.grid_export_w);
            });
            const warnings = computed(() => Array.isArray(weather.warnings) ? weather.warnings : []);
            const weatherTarget = computed(() => warnings.value.length ? "eai_weather" : "weather");
            const weatherSymbol = computed(() => {
                if (warnings.value.length) return warningIcon(warnings.value[0]);
                const condition = String(weather.condition || "").toLowerCase();
                if (condition.includes("lightning") || condition.includes("storm")) return "⛈";
                if (condition.includes("snow") || condition.includes("hail")) return "🌨";
                if (condition.includes("rain") || condition.includes("pour")) return "🌧";
                if (condition.includes("fog")) return "🌫";
                if (condition.includes("partly")) return "🌤";
                if (condition.includes("cloud")) return "☁️";
                return "☀️";
            });
            const temperatureSourceLabel = computed(
                () => copy.temperatureSources[weather.temperature_source] || copy.temperature,
            );
            const weatherText = computed(() => {
                // The demo payload carries a fixed German summary; show the localized sample instead.
                if (weather.is_demo) return copy.demoWeatherSummary;
                return weather.summary && weather.summary !== "ready"
                    ? weather.summary
                    : (warnings.value.length ? copy.weatherWarningActive : copy.noWarnings);
            });
            const weatherConditionText = computed(() => {
                const condition = String(weather.condition || "").toLowerCase();
                return copy.conditions[condition]
                    || weather.condition
                    || (weather.available ? copy.currentWeather : copy.unavailable);
            });
            const heatPumpMode = computed(() => ({
                ...copy.heatPumpModes,
                idle: copy.standby,
            }[heatPump.mode] || heatPump.mode || (heatPump.configured ? copy.unavailable : copy.standby)));
            const wallboxState = computed(() => ({
                connected: copy.vehicleConnected,
                charging: copy.charging,
                idle: copy.standby,
            }[wallbox.state] || wallbox.state || (wallbox.configured ? copy.unavailable : copy.standby)));
            const progressPercent = computed(() => {
                const actual = numeric(forecast.actual_kwh);
                const target = numeric(forecast.forecast_kwh);
                return target !== null && target > 0 && actual !== null
                    ? Math.max(0, Math.min(100, (actual / target) * 100))
                    : 0;
            });
            const progressText = computed(() => {
                const value = numeric(forecast.deviation_kwh);
                if (value === null) return copy.progressPending;
                if (Math.abs(value) < 0.05) return copy.progressReached;
                return value < 0
                    ? fill(copy.progressRemaining, { value: formatNumber(Math.abs(value)) })
                    : fill(copy.progressAbove, { value: formatNumber(value) });
            });
            const dayArc = computed(() => {
                const parsed = Date.parse(dashboard.generated_at);
                const date = Number.isFinite(parsed) ? new Date(parsed) : new Date();
                const parts = haDateParts(date);
                const hour = Number(parts.hour || 0) + Number(parts.minute || 0) / 60;
                const progress = Math.max(0, Math.min(100, ((hour - 6) / 15) * 100));
                const t = progress / 100;
                const inverse = 1 - t;
                return {
                    progress: progress.toFixed(1),
                    x: (
                        inverse ** 3 * 60
                        + 3 * inverse ** 2 * t * 170
                        + 3 * inverse * t ** 2 * 830
                        + t ** 3 * 940
                    ).toFixed(1),
                    y: (
                        inverse ** 3 * 430
                        + 3 * inverse ** 2 * t * 55
                        + 3 * inverse * t ** 2 * 55
                        + t ** 3 * 430
                    ).toFixed(1),
                };
            });
            const reasonLabel = (reason) => {
                if (!reason) return "—";
                if (copy.reasons[reason]) return copy.reasons[reason];
                if (String(reason).startsWith("plant_outage_")) return copy.reasons.plant_outage;
                return reason;
            };

            const warningLabel = (warning) => warning?.title
                || copy.warnings[warning?.code]
                || warning?.label
                || copy.weatherNotice;
            const warningIcon = (warning) => ({
                frost: "❄️", heat: "🌡️", heavy_rain: "🌧️", rain_likely: "🌦️",
                strong_wind: "💨", storm: "⛈️", thunderstorm: "⛈️", hail: "🧊",
                snow_or_ice: "🌨️", fog: "🌫️", severe_weather: "🚨",
                forecast_quality: "ℹ️", data_quality: "🔄",
            }[warning?.icon_key] || ({
                freeze_risk: "❄️", heat_stress: "🌡️", heavy_precipitation: "🌧️",
                high_precipitation_probability: "🌦️", strong_wind: "💨", storm_wind: "⛈️",
                thunderstorm: "⛈️", hail: "🧊", snow_or_ice: "🌨️", dense_fog: "🌫️",
                severe_weather: "🚨", forecast_stale: "🕒",
            }[warning?.code] || "ℹ️"));
            const warningPeriod = (warning) => warning?.start
                ? new Intl.DateTimeFormat(locale, {
                    weekday: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: haTimeZone.value,
                }).format(new Date(warning.start))
                : "";
            const warningSourceLabel = (warning) => warning?.official_alert === true
                ? copy.officialWarning
                : copy.modelWarning;
            const warningKey = (warning) => `${warning?.code || "warning"}-${warning?.start || ""}`;
            const primaryWarning = computed(() => warnings.value[0] || null);
            const additionalWarningText = computed(() => warnings.value.length > 1
                ? ` · ${fill(copy.moreWarnings, { count: warnings.value.length - 1 })}`
                : "");
            const previousAccuracyText = computed(() => {
                const value = numeric(forecast.last_completed_accuracy_percent);
                if (value === null) return "";
                const shown = percent(value, 1);
                if (forecast.last_completed_is_yesterday) return fill(copy.accuracyYesterday, { value: shown });
                const parsed = Date.parse(`${forecast.last_completed_date}T12:00:00Z`);
                const date = Number.isFinite(parsed)
                    ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(new Date(parsed))
                    : "";
                return date ? fill(copy.accuracyPrevious, { date, value: shown }) : "";
            });
            const hasForecastProgress = computed(() => {
                const actual = numeric(forecast.actual_kwh);
                const target = numeric(forecast.forecast_kwh);
                return actual !== null && target !== null && target > 0;
            });
            const flowStyle = (value) => {
                const watts = Math.abs(numeric(value) || 0);
                return {
                    "--flow-strength": String(Math.max(1, Math.min(7, Math.log10(Math.max(10, watts)) * 2))),
                };
            };
            const chartModel = computed(() => {
                const rows = Array.isArray(forecast.timeline) ? forecast.timeline : [];
                const points = rows
                    .map((row) => ({
                        hour: numeric(row?.hour),
                        forecast: numeric(row?.forecast_kwh),
                        p10: numeric(row?.p10_kwh),
                        actual: numeric(row?.actual_kwh),
                        corridorLow: numeric(row?.corridor_low_kwh),
                        corridorHigh: numeric(row?.corridor_high_kwh),
                    }))
                    .filter((point) => point.hour !== null)
                    .sort((left, right) => left.hour - right.hour);
                if (!points.length) {
                    return {
                        hasData: false,
                        actualPath: "",
                        forecastPath: "",
                        p10Path: "",
                        bandPath: "",
                        actualPoint: null,
                        currentX: null,
                        xTicks: [],
                        yTicks: [],
                    };
                }

                const minHour = Math.min(...points.map((point) => point.hour));
                const maxHour = Math.max(...points.map((point) => point.hour));
                const hourSpan = Math.max(1, maxHour - minHour);
                const values = points.flatMap((point) => [
                    point.actual,
                    point.forecast,
                    point.p10,
                    point.corridorLow,
                    point.corridorHigh,
                ])
                    .filter((value) => value !== null);
                const rawMaximum = Math.max(0.5, ...values);
                const maximum = Math.ceil(rawMaximum * 2) / 2;
                const x = (hour) => 64 + ((hour - minHour) / hourSpan) * 916;
                const y = (value) => 240 - (value / maximum) * 205;
                const linePath = (key) => {
                    let open = false;
                    return points.reduce((path, point) => {
                        const value = point[key];
                        if (value === null) {
                            open = false;
                            return path;
                        }
                        const command = open ? "L" : "M";
                        open = true;
                        return `${path}${command}${x(point.hour).toFixed(1)},${y(value).toFixed(1)} `;
                    }, "").trim();
                };
                const bandPoints = points.filter((point) => (
                    point.corridorLow !== null && point.corridorHigh !== null
                ));
                const bandPath = bandPoints.length > 1
                    ? [
                        `M${bandPoints.map((point) => `${x(point.hour).toFixed(1)},${y(point.corridorHigh).toFixed(1)}`).join(" L")}`,
                        `L${[...bandPoints].reverse().map((point) => `${x(point.hour).toFixed(1)},${y(point.corridorLow).toFixed(1)}`).join(" L")}`,
                        "Z",
                    ].join(" ")
                    : "";
                const actualPoints = points.filter((point) => point.actual !== null);
                const lastActual = actualPoints[actualPoints.length - 1];
                const generatedAt = Date.parse(dashboard.generated_at);
                const generated = Number.isFinite(generatedAt) ? new Date(generatedAt) : null;
                const generatedParts = generated ? haDateParts(generated) : {};
                const generatedHour = generated
                    ? Number(generatedParts.hour || 0) + Number(generatedParts.minute || 0) / 60
                    : null;
                return {
                    hasData: values.length > 0,
                    actualPath: linePath("actual"),
                    forecastPath: linePath("forecast"),
                    p10Path: linePath("p10"),
                    bandPath,
                    hasCorridor: bandPoints.length > 1,
                    actualPoint: lastActual
                        ? { x: x(lastActual.hour), y: y(lastActual.actual) }
                        : null,
                    currentX: generatedHour !== null && generatedHour >= minHour && generatedHour <= maxHour
                        ? x(generatedHour)
                        : null,
                    xTicks: [6, 9, 12, 15, 18, 21]
                        .filter((hour) => hour >= minHour && hour <= maxHour)
                        .map((hour) => ({ label: `${String(hour).padStart(2, "0")}:00`, x: x(hour) })),
                    yTicks: [0, 0.25, 0.5, 0.75, 1].map((share) => ({
                        label: formatNumber(maximum * share, 1),
                        y: y(maximum * share),
                    })),
                };
            });

            function tileReason(tile) {
                const value = tile?.sample_reason;
                if (value === "no_license" || value === "feature_off" || value === "learning" || value === "live") return value;
                return tile?.is_demo ? "no_license" : "live";
            }
            const pageReason = computed(() => tileReason(dashboard));

            onMounted(() => {
                load(true);
                schedule();
                document.addEventListener("visibilitychange", handleVisibility);
            });
            onUnmounted(() => {
                window.clearInterval(timer);
                document.removeEventListener("visibilitychange", handleVisibility);
            });

            return {
                copy, fill, loaded, error, dashboard, pageReason, tileReason, energy, forecast, price, heatPump, wallbox,
                weather, warnings, weatherTarget, updatedTime, batteryChargeW, batteryState, gridState, gridPower,
                weatherSymbol, weatherText, weatherConditionText, temperatureSourceLabel, heatPumpMode, wallboxState,
                progressPercent, progressText, dayArc,
                dataState, dataStateLabel,
                chartModel, primaryWarning, additionalWarningText, previousAccuracyText, hasForecastProgress,
                load, navigate, power, powerKw,
                energyValue, percent, temperature, speed, radiation, priceValue, signed, positive,
                reasonLabel, warningLabel, warningIcon, warningPeriod, warningSourceLabel, warningKey, flowStyle,
            };
        },
    };

    return _PremiumDashboardPage;
})(Vue);

if (typeof window !== "undefined") window.PremiumDashboardPage = PremiumDashboardPage;
if (typeof module !== "undefined") module.exports = PremiumDashboardLogic;
