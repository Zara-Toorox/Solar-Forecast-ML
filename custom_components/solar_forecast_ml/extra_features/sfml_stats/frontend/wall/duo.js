(function () {
    "use strict";
    var DATA_URL = "/api/sfml_stats/wall/data";
    var WEATHER_URL = "/api/sfml_stats/modern/eai/weather";
    var THEME = "duo";
    var POLL_MS = 10000;
    var WEATHER_POLL_MS = 300000;
    var NS = "http://www.w3.org/2000/svg";
    var BOARD_W = 1600;
    var BOARD_H = 1000;
    var RING = 1100;
    var TEXT = {
        de: {
            pvTitle: "PV & Haus",
            wxTitle: "Wetter",
            byline: "by Dietmar",
            solarTag: "PV JETZT",
            ofForecast: "{pct} % · Prognose {kw} kW",
            forecastOnly: "Prognose {kw} kW",
            home: "Haus",
            battery: "Batterie",
            grid: "Netz",
            homeSolar: "PV:",
            homeBattery: "Akku:",
            homeGrid: "Netz:",
            batteryDischarge: "Entlädt:",
            batterySolar: "Lädt PV:",
            batteryGrid: "Lädt Netz:",
            gridImport: "Bezug:",
            gridExport: "Export:",
            yieldLabel: "Ertrag heute",
            forecastToday: "Prognose: ",
            priceNow: "Aktueller Preis",
            cheapestHour: "Günstigste Stunde",
            cheapestHourTomorrow: "Günstigste Stunde morgen",
            cheapestValue: "{hour} Uhr · {price} ct/kWh",
            consumptionToday: "Hausverbrauch",
            batteryChargedToday: "Zum Akku",
            pvChartTitle: "Dein Energietag",
            legendActual: "Ertrag",
            legendForecast: "Prognose",
            noForecast: "Keine Prognosewerte für heute",
            daysTitle: "Die nächsten Tage",
            tomorrow: "Morgen",
            dayAfter: "Übermorgen",
            sky: { sun: "Sonnig", partly: "Wolkig", cloud: "Bedeckt", rain: "Regen", snow: "Schnee", thunder: "Gewitter", fog: "Nebel", moon: "Klar", moon_partly: "Wolkig", dry: "Trocken" },
            outsideTag: "AUSSEN JETZT",
            feels: "gefühlt {t} °C",
            wind: "Wind",
            windMax: "Max. 24 h:",
            windDir: "Richtung ≈:",
            rain: "Niederschlag",
            rainToday: "Heute:",
            rain24: "Letzte 24 h:",
            rainMonth: "Monat:",
            air: "Luft & Sonne",
            pressure: "Luftdruck:",
            dewPoint: "Taupunkt:",
            radiation: "Strahlung:",
            highToday: "Höchstwert heute",
            lowToday: "Tiefstwert: ",
            sunrise: "Aufgang",
            sunset: "Untergang",
            dayLength: "Tageslänge",
            wxChartTitle: "Dein Wettertag",
            legendMeasured: "Gemessen",
            legendWxForecast: "Vorhersage",
            legendRain: "Regen",
            compass: ["N", "NO", "O", "SO", "S", "SW", "W", "NW"],
            live: "Live",
            stale: "Daten veraltet",
            offline: "Keine Verbindung",
            fsTap: "Zum Vollbild tippen",
            fsInstall: "Für Vollbild: Zum Startbildschirm hinzufügen"
        },
        en: {
            pvTitle: "PV & Home",
            wxTitle: "Weather",
            byline: "by Dietmar",
            solarTag: "PV NOW",
            ofForecast: "{pct} % · forecast {kw} kW",
            forecastOnly: "Forecast {kw} kW",
            home: "Home",
            battery: "Battery",
            grid: "Grid",
            homeSolar: "PV:",
            homeBattery: "Battery:",
            homeGrid: "Grid:",
            batteryDischarge: "Discharging:",
            batterySolar: "Charging PV:",
            batteryGrid: "Charging grid:",
            gridImport: "Import:",
            gridExport: "Export:",
            yieldLabel: "Yield today",
            forecastToday: "Forecast: ",
            priceNow: "Current price",
            cheapestHour: "Cheapest hour",
            cheapestHourTomorrow: "Cheapest hour tomorrow",
            cheapestValue: "{hour}:00 · {price} ct/kWh",
            consumptionToday: "Home consumption",
            batteryChargedToday: "Into battery",
            pvChartTitle: "Your energy day",
            legendActual: "Yield",
            legendForecast: "Forecast",
            noForecast: "No forecast values for today",
            daysTitle: "The next days",
            tomorrow: "Tomorrow",
            dayAfter: "Day after",
            sky: { sun: "Sunny", partly: "Cloudy", cloud: "Overcast", rain: "Rain", snow: "Snow", thunder: "Thunderstorm", fog: "Fog", moon: "Clear", moon_partly: "Cloudy", dry: "Dry" },
            outsideTag: "OUTSIDE NOW",
            feels: "feels like {t} °C",
            wind: "Wind",
            windMax: "Max. 24 h:",
            windDir: "Direction ≈:",
            rain: "Precipitation",
            rainToday: "Today:",
            rain24: "Last 24 h:",
            rainMonth: "Month:",
            air: "Air & sun",
            pressure: "Pressure:",
            dewPoint: "Dew point:",
            radiation: "Radiation:",
            highToday: "High today",
            lowToday: "Low: ",
            sunrise: "Sunrise",
            sunset: "Sunset",
            dayLength: "Day length",
            wxChartTitle: "Your weather day",
            legendMeasured: "Measured",
            legendWxForecast: "Forecast",
            legendRain: "Rain",
            compass: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
            live: "Live",
            stale: "Data outdated",
            offline: "No connection",
            fsTap: "Tap for full screen",
            fsInstall: "For full screen: add to home screen"
        },
        pl: {
            pvTitle: "PV i dom",
            wxTitle: "Pogoda",
            byline: "by Dietmar",
            solarTag: "PV TERAZ",
            ofForecast: "{pct} % · prognoza {kw} kW",
            forecastOnly: "Prognoza {kw} kW",
            home: "Dom",
            battery: "Bateria",
            grid: "Sieć",
            homeSolar: "PV:",
            homeBattery: "Akumulator:",
            homeGrid: "Sieć:",
            batteryDischarge: "Rozładowanie:",
            batterySolar: "Ładowanie PV:",
            batteryGrid: "Ładowanie z sieci:",
            gridImport: "Pobór:",
            gridExport: "Oddawanie:",
            yieldLabel: "Uzysk dzisiaj",
            forecastToday: "Prognoza: ",
            priceNow: "Aktualna cena",
            cheapestHour: "Najtańsza godzina",
            cheapestHourTomorrow: "Najtańsza godzina jutro",
            cheapestValue: "{hour}:00 · {price} ct/kWh",
            consumptionToday: "Zużycie domu",
            batteryChargedToday: "Do baterii",
            pvChartTitle: "Twój dzień energii",
            legendActual: "Uzysk",
            legendForecast: "Prognoza",
            noForecast: "Brak wartości prognozy na dziś",
            daysTitle: "Najbliższe dni",
            tomorrow: "Jutro",
            dayAfter: "Pojutrze",
            sky: { sun: "Słonecznie", partly: "Pochmurno", cloud: "Zachmurzenie", rain: "Deszcz", snow: "Śnieg", thunder: "Burza", fog: "Mgła", moon: "Bezchmurnie", moon_partly: "Pochmurno", dry: "Sucho" },
            outsideTag: "NA ZEWNĄTRZ",
            feels: "odczuwalna {t} °C",
            wind: "Wiatr",
            windMax: "Maks. 24 h:",
            windDir: "Kierunek ≈:",
            rain: "Opady",
            rainToday: "Dziś:",
            rain24: "Ostatnie 24 h:",
            rainMonth: "Miesiąc:",
            air: "Powietrze i słońce",
            pressure: "Ciśnienie:",
            dewPoint: "Punkt rosy:",
            radiation: "Promieniowanie:",
            highToday: "Maksimum dziś",
            lowToday: "Minimum: ",
            sunrise: "Wschód",
            sunset: "Zachód",
            dayLength: "Długość dnia",
            wxChartTitle: "Twój dzień pogody",
            legendMeasured: "Zmierzone",
            legendWxForecast: "Prognoza",
            legendRain: "Deszcz",
            compass: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
            live: "Na żywo",
            stale: "Dane nieaktualne",
            offline: "Brak połączenia",
            fsTap: "Dotknij, aby włączyć pełny ekran",
            fsInstall: "Pełny ekran: dodaj do ekranu głównego"
        }
    };
    var SKY_ICONS = {
        sun: "M24 14a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM24 3v5M24 40v5M3 24h5M40 24h5M9 9l3.5 3.5M35.5 35.5 39 39M39 9l-3.5 3.5M12.5 35.5 9 39",
        partly: "M18 3v4M3 18h4M7 7l3 3M29 7l-3 3M40 36H18a8 8 0 1 1 3-15 10 10 0 0 1 18 7 4 4 0 0 1 1 8ZM18 10a8 8 0 0 0-8 8",
        cloud: "M38 36H13a10 10 0 1 1 3-19 12 12 0 0 1 23 8 6 6 0 0 1-1 11Z",
        rain: "M38 31H13a10 10 0 1 1 3-19 12 12 0 0 1 23 8 6 6 0 0 1-1 11ZM16 37l-2 5M25 37l-2 5M34 37l-2 5",
        snow: "M38 31H13a10 10 0 1 1 3-19 12 12 0 0 1 23 8 6 6 0 0 1-1 11ZM15 37v6M12 40h6M24 37v6M21 40h6M33 37v6M30 40h6",
        thunder: "M38 31H13a10 10 0 1 1 3-19 12 12 0 0 1 23 8 6 6 0 0 1-1 11ZM26 33l-5 7h7l-4 6",
        fog: "M8 16h32M4 24h40M8 32h32M12 40h24",
        moon: "M30 7a16 16 0 1 0 11 27A14 14 0 0 1 30 7Z",
        moon_partly: "M7 20A10 10 0 0 1 20 7A12 12 0 0 0 7 20ZM40 36H18a8 8 0 1 1 3-15 10 10 0 0 1 18 7 4 4 0 0 1 1 8Z"
    };
    var DROP_ICON = "M24 8c-5 7-8 12-8 17a8 8 0 0 0 16 0c0-5-3-10-8-17Z";
    var CONDITION_SKY = {
        sunny: "sun", "clear-night": "moon", partlycloudy: "partly", cloudy: "cloud", rainy: "rain", pouring: "rain",
        "lightning-rainy": "thunder", lightning: "thunder", snowy: "snow", "snowy-rainy": "snow", hail: "snow", fog: "fog",
        windy: "cloud", "windy-variant": "cloud", exceptional: "cloud"
    };
    var MODES = ["grid", "consumption"];
    var locale = pickLocale();
    var mode = pickMode();
    var copy = TEXT[locale];
    var state = { data: null, weather: null, page: "pv", failures: 0 };
    var timeFormat = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
    var weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: "long" });
    var dateFormat = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
    var shortWeekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
    var shortDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
    var one = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    var whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
    var tickFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    var plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 0, useGrouping: false });

    function queryValue(name) {
        try {
            return new URLSearchParams(window.location.search).get(name);
        } catch (e) {
            return null;
        }
    }

    function pickLocale() {
        var candidates = [queryValue("lang"), navigator.language];
        for (var i = 0; i < candidates.length; i += 1) {
            var code = candidates[i] ? String(candidates[i]).toLowerCase().slice(0, 2) : "";
            if (TEXT[code]) return code;
        }
        return "de";
    }

    function pickMode() {
        var wanted = queryValue("mode");
        return MODES.indexOf(wanted) >= 0 ? wanted : "grid";
    }

    function byId(id) {
        return document.getElementById(id);
    }

    function fill(template, params) {
        return String(template).replace(/\{(\w+)\}/g, function (_, name) {
            return Object.prototype.hasOwnProperty.call(params || {}, name) ? params[name] : "{" + name + "}";
        });
    }

    function num(value) {
        var n = Number(value);
        return value === null || value === undefined || value === "" || !isFinite(n) ? null : n;
    }

    function svg(tag, attrs, parent) {
        var node = document.createElementNS(NS, tag);
        Object.keys(attrs || {}).forEach(function (key) {
            node.setAttribute(key, attrs[key]);
        });
        if (parent) parent.appendChild(node);
        return node;
    }

    function html(tag, className, text, parent) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        if (parent) parent.appendChild(node);
        return node;
    }

    function clear(node) {
        while (node.firstChild) node.removeChild(node.firstChild);
    }

    // Writes "value <small>unit</small>" without parsing markup.
    function setWithUnit(node, value, unit) {
        clear(node);
        node.appendChild(document.createTextNode(value + " "));
        html("small", null, unit, node);
    }

    function powerParts(watts) {
        if (watts === null || watts === undefined) return ["–", "W"];
        return Math.abs(watts) > 1000 ? [one.format(watts / 1000), "kW"] : [whole.format(watts), "W"];
    }

    function setPower(node, watts) {
        var parts = powerParts(watts);
        setWithUnit(node, parts[0], parts[1]);
    }

    function setRows(id, rows) {
        var host = byId(id);
        clear(host);
        rows.forEach(function (row) {
            html("dt", null, row[0], host);
            var value = html("dd", null, null, host);
            if (row[2]) setWithUnit(value, row[1], row[2]);
            else value.textContent = row[1];
        });
    }

    function powerRow(label, watts) {
        // null is a withheld flow; an idle or absent flow reads 0 W.
        var parts = powerParts(watts === null ? null : watts || 0);
        return [label, parts[0], parts[1]];
    }

    function fitBoard() {
        var scale = Math.min(window.innerWidth / BOARD_W, window.innerHeight / BOARD_H);
        document.documentElement.style.setProperty("--scale", String(scale));
        drawTree("pvTree", "pvLines");
        drawTree("wxTree", "wxLines");
    }

    function tickClock() {
        var now = new Date();
        byId("duClock").textContent = timeFormat.format(now);
        byId("duWeekday").textContent = weekdayFormat.format(now);
        byId("duDate").textContent = dateFormat.format(now);
    }

    function staticText() {
        document.documentElement.setAttribute("lang", locale);
        byId("duSub").textContent = copy.byline;
        byId("pvTag").textContent = copy.solarTag;
        byId("homeTitle").textContent = copy.home;
        byId("batteryTitle").textContent = copy.battery;
        byId("gridTitle").textContent = copy.grid;
        byId("yieldLabel").textContent = copy.yieldLabel;
        byId("priceNowLabel").textContent = copy.priceNow;
        byId("consumptionLabel").textContent = copy.consumptionToday;
        byId("chargedLabel").textContent = copy.batteryChargedToday;
        byId("pvChartTitle").textContent = copy.pvChartTitle;
        byId("pvLegendActual").textContent = copy.legendActual;
        byId("pvLegendForecast").textContent = copy.legendForecast;
        byId("pvDaysTitle").textContent = copy.daysTitle;
        byId("wxTag").textContent = copy.outsideTag;
        byId("windTitle").textContent = copy.wind;
        byId("rainTitle").textContent = copy.rain;
        byId("airTitle").textContent = copy.air;
        byId("highLabel").textContent = copy.highToday;
        byId("sunriseLabel").textContent = copy.sunrise;
        byId("sunsetLabel").textContent = copy.sunset;
        byId("dayLengthLabel").textContent = copy.dayLength;
        byId("wxChartTitle").textContent = copy.wxChartTitle;
        byId("wxLegendMeasured").textContent = copy.legendMeasured;
        byId("wxLegendForecast").textContent = copy.legendWxForecast;
        byId("wxLegendRain").textContent = copy.legendRain;
        byId("wxDaysTitle").textContent = copy.daysTitle;
        if (mode !== "grid") {
            var manifest = document.querySelector('link[rel="manifest"]');
            if (manifest) manifest.setAttribute("href", manifest.getAttribute("href") + "&mode=" + mode);
        }
    }

    // ---------- tree wires ----------

    function drawTree(treeId, linesId) {
        var tree = byId(treeId);
        var lines = byId(linesId);
        clear(lines);
        if (!tree.offsetWidth || tree.closest("[hidden]")) return;
        var box = lines.getBoundingClientRect();
        var ratio = box.height ? tree.offsetHeight / box.height : 1;
        var origin = tree.offsetHeight / 2;
        var junction = 46;
        var wire = "M-10 " + origin + " H" + junction;
        Array.prototype.forEach.call(tree.querySelectorAll(".du-node"), function (node) {
            if (node.hidden) return;
            var icon = node.querySelector(".du-ic").getBoundingClientRect();
            var y = (icon.top + icon.height / 2 - box.top) * ratio;
            wire += " M" + junction + " " + origin + " V" + y + " H88";
        });
        svg("path", { "class": "du-wire", d: wire }, lines);
        svg("path", { "class": "du-pulse", d: wire }, lines);
        svg("circle", { "class": "du-junction", cx: junction, cy: origin, r: 7 }, lines);
    }

    // ---------- PV page ----------

    // Mean forecast power of the running hour from the cumulative forecast curve.
    function forecastNowKw(chart, now) {
        var points = (chart && chart.forecast) || [];
        var hour = now.getHours() + now.getMinutes() / 60;
        for (var i = 1; i < points.length; i += 1) {
            var from = points[i - 1];
            var to = points[i];
            if (hour >= from[0] && hour < to[0] && to[0] > from[0]) {
                return Math.max(to[1] - from[1], 0) / (to[0] - from[0]);
            }
        }
        return null;
    }

    function renderSolar(data) {
        var solar = num(data.power.solar_w);
        byId("pvValue").textContent = solar === null ? "–" : one.format(solar / 1000);
        var forecastKw = forecastNowKw(data.chart, new Date());
        var meta = byId("pvMeta");
        var share = null;
        if (forecastKw === null) {
            meta.textContent = "";
        } else if (forecastKw < 0.05 || solar === null) {
            meta.textContent = fill(copy.forecastOnly, { kw: one.format(forecastKw) });
        } else {
            share = solar / 1000 / forecastKw;
            meta.textContent = fill(copy.ofForecast, { pct: whole.format(share * 100), kw: one.format(forecastKw) });
        }
        var filled = share === null ? 0 : Math.min(1, share) * RING;
        byId("pvArc").setAttribute("stroke-dasharray", Math.round(filled) + " " + RING);
    }

    // A withheld grid charge (null) hides the charging power; a larger discharge is still measured.
    function batteryWatts(power) {
        var charge = (power.solar_to_battery_w || 0) + (power.grid_to_battery_w || 0);
        var discharge = power.battery_to_house_w || 0;
        if (power.grid_to_battery_w === null && discharge <= charge) return null;
        return Math.max(charge, discharge);
    }

    function renderFlow(power) {
        setPower(byId("homeValue"), power.home_w);
        setRows("homeRows", [
            powerRow(copy.homeSolar, power.solar_to_house_w),
            powerRow(copy.homeBattery, power.battery_to_house_w),
            powerRow(copy.homeGrid, power.grid_to_house_w)
        ]);
        var soc = num(power.battery_soc_percent);
        byId("nodeBattery").hidden = soc === null;
        if (soc !== null) {
            byId("batterySoc").textContent = "(" + whole.format(soc) + " %)";
            setPower(byId("batteryValue"), batteryWatts(power));
            var rows = [
                powerRow(copy.batteryDischarge, power.battery_to_house_w),
                powerRow(copy.batterySolar, power.solar_to_battery_w)
            ];
            if (power.grid_to_battery_w === null || (power.grid_to_battery_w || 0) >= 10) rows.push(powerRow(copy.batteryGrid, power.grid_to_battery_w));
            setRows("batteryRows", rows);
        }
        var exportW = power.solar_to_grid_w === null ? null : power.solar_to_grid_w || 0;
        var importW = power.grid_to_house_w === null && power.grid_to_battery_w === null
            ? null
            : (power.grid_to_house_w || 0) + (power.grid_to_battery_w || 0);
        setPower(byId("gridValue"), exportW >= 50 ? exportW : importW);
        setRows("gridRows", [powerRow(copy.gridImport, importW), powerRow(copy.gridExport, exportW)]);
    }

    function renderDay(data) {
        var today = data.today || {};
        byId("yieldValue").textContent = today.yield_kwh == null ? "–" : one.format(today.yield_kwh);
        var forecast = byId("yieldForecast");
        clear(forecast);
        if (today.forecast_kwh != null) {
            forecast.appendChild(document.createTextNode(copy.forecastToday));
            html("strong", null, one.format(today.forecast_kwh) + " kWh", forecast);
        }
        if (mode === "consumption") {
            byId("prices").hidden = true;
            var consumption = today.home_consumption_kwh;
            var charged = (data.power || {}).battery_soc_percent == null ? null : today.battery_charged_kwh;
            byId("consumptionRow").hidden = consumption == null;
            if (consumption != null) byId("consumptionValue").textContent = one.format(consumption);
            byId("chargedRow").hidden = charged == null;
            if (charged != null) byId("chargedValue").textContent = one.format(charged);
            byId("usage").hidden = consumption == null && charged == null;
            return;
        }
        byId("usage").hidden = true;
        var priceNow = data.price_now_ct_kwh;
        byId("priceNowRow").hidden = priceNow == null;
        if (priceNow != null) byId("priceNowValue").textContent = one.format(priceNow);
        var cheapest = data.cheapest_hour;
        var hasCheapest = !!(cheapest && cheapest.price_ct_kwh != null);
        byId("cheapestRow").hidden = !hasCheapest;
        if (hasCheapest) {
            byId("cheapestLabel").textContent = cheapest.is_tomorrow ? copy.cheapestHourTomorrow : copy.cheapestHour;
            byId("cheapestValue").textContent = fill(copy.cheapestValue, {
                hour: (cheapest.hour < 10 ? "0" : "") + cheapest.hour,
                price: one.format(cheapest.price_ct_kwh)
            });
        }
        byId("prices").hidden = priceNow == null && !hasCheapest;
    }

    function niceMax(value) {
        var steps = [0.2, 0.4, 0.6, 1, 2, 4, 6, 10, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400, 600, 1000];
        for (var i = 0; i < steps.length; i += 1) {
            if (value <= steps[i]) return steps[i];
        }
        return Math.ceil(value / 100) * 100;
    }

    // Cumulative [hour, kWh] points become per-hour energy at the middle of each segment.
    function hourlyPoints(cumulative) {
        var points = [];
        for (var i = 1; i < cumulative.length; i += 1) {
            var from = cumulative[i - 1];
            var to = cumulative[i];
            var hours = to[0] - from[0];
            if (hours < 0.5) continue;
            points.push([(from[0] + to[0]) / 2, Math.max(to[1] - from[1], 0) / hours]);
        }
        return points;
    }

    function axisText(parent, x, y, text, anchor) {
        var node = svg("text", { x: x, y: y, "class": "du-axis", "text-anchor": anchor || "start" }, parent);
        node.textContent = text;
        return node;
    }

    function linePath(points, x, y) {
        return points.map(function (point, index) {
            return (index ? "L" : "M") + x(point[0]).toFixed(1) + "," + y(point[1]).toFixed(1);
        }).join(" ");
    }

    function renderPvChart(chart) {
        var host = byId("pvChart");
        clear(host);
        if (!chart || !chart.forecast || !chart.forecast.length) {
            var empty = svg("text", { x: 480, y: 120, "class": "du-empty", "text-anchor": "middle" }, host);
            empty.textContent = copy.noForecast;
            return;
        }
        var left = 70;
        var right = 940;
        var top = 20;
        var bottom = 190;
        var start = chart.start_hour - 0.5;
        var end = chart.end_hour + 0.5;
        var span = Math.max(end - start, 1);
        var forecast = [[chart.start_hour, 0]].concat(hourlyPoints(chart.forecast), [[chart.end_hour, 0]]);
        var actual = chart.actual && chart.actual.length > 1 ? [[chart.start_hour, 0]].concat(hourlyPoints(chart.actual)) : [];
        var peak = 0.1;
        forecast.concat(actual).forEach(function (point) { peak = Math.max(peak, point[1]); });
        var max = niceMax(peak);
        var x = function (hour) { return left + (hour - start) / span * (right - left); };
        var y = function (kwh) { return bottom - kwh / max * (bottom - top); };
        var defs = svg("defs", {}, host);
        var gradient = svg("linearGradient", { id: "duYieldFill", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        svg("stop", { offset: 0, "class": "du-fill-top" }, gradient);
        svg("stop", { offset: 1, "class": "du-fill-bottom" }, gradient);
        [0, max / 2, max].forEach(function (tick) {
            svg("line", { x1: left, x2: right, y1: y(tick), y2: y(tick), "class": "du-gridline" }, host);
            axisText(host, left - 20, y(tick) + 8, tickFormat.format(tick), "end");
        });
        axisText(host, 4, -2, "kWh");
        for (var hour = Math.ceil(start / 2) * 2; hour <= end; hour += 2) {
            axisText(host, x(hour), 226, (hour < 10 ? "0" : "") + hour, "middle");
        }
        if (actual.length > 1) {
            var last = actual[actual.length - 1];
            svg("path", { d: linePath(actual, x, y) + " L" + x(last[0]).toFixed(1) + "," + bottom + " L" + x(actual[0][0]).toFixed(1) + "," + bottom + " Z", fill: "url(#duYieldFill)" }, host);
        }
        svg("path", { d: linePath(forecast, x, y), "class": "du-forecast" }, host);
        if (actual.length > 1) {
            var nowHour = chart.actual[chart.actual.length - 1][0];
            var tail = actual[actual.length - 1];
            svg("line", { x1: x(nowHour), x2: x(nowHour), y1: top, y2: bottom, "class": "du-now-mark" }, host);
            svg("path", { d: linePath(actual, x, y), "class": "du-actual" }, host);
            svg("circle", { cx: x(tail[0]), cy: y(tail[1]), r: 7, "class": "du-now-dot" }, host);
        }
    }

    function skyIcon(sky, parent) {
        var icon = svg("svg", { "class": "du-d-icon du-sky-" + sky, viewBox: "0 0 48 48", "aria-hidden": "true" }, parent);
        svg("path", { d: SKY_ICONS[sky] || SKY_ICONS.cloud }, icon);
        return icon;
    }

    function renderPvDays(days) {
        var host = byId("pvDays");
        clear(host);
        (days || []).forEach(function (day, index) {
            var cell = html("div", null, null, host);
            var date = new Date(day.date + "T12:00:00");
            html("div", "du-d-name", index === 0 ? copy.tomorrow : copy.dayAfter, cell);
            html("div", "du-d-date", shortWeekday.format(date) + " · " + shortDate.format(date), cell);
            var sky = html("div", "du-d-sky", null, cell);
            skyIcon(SKY_ICONS[day.sky] ? day.sky : "cloud", sky);
            html("span", null, copy.sky[day.sky] || "", sky);
            var value = html("div", "du-d-kwh", null, cell);
            setWithUnit(value, day.forecast_kwh == null ? "–" : one.format(day.forecast_kwh), "kWh");
        });
    }

    function renderHeaderNow() {
        var host = byId("duNow");
        var icon = byId("duNowIcon");
        var text = byId("duNowText");
        clear(icon);
        if (state.page === "weather" && state.weather) {
            var sky = state.weather.sky;
            host.hidden = !sky;
            if (sky) {
                svg("path", { d: SKY_ICONS[sky] }, icon);
                text.textContent = copy.sky[sky] || "";
            }
            return;
        }
        var weather = state.data ? state.data.weather_now : null;
        var temperature = weather ? num(weather.temperature_c) : null;
        host.hidden = temperature === null;
        if (temperature === null) return;
        text.textContent = weather.temperature_source === "sensor"
            ? one.format(temperature) + " °C"
            : "≈ " + whole.format(temperature) + " °C";
        if (weather.sky && SKY_ICONS[weather.sky]) svg("path", { d: SKY_ICONS[weather.sky] }, icon);
    }

    // ---------- weather page ----------

    function zoneParts(timeZone) {
        var format = new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || undefined, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
        return function (stamp) {
            var parts = {};
            format.formatToParts(new Date(stamp)).forEach(function (part) { parts[part.type] = part.value; });
            var hour = Number(parts.hour) % 24;
            return { day: parts.year + "-" + parts.month + "-" + parts.day, month: parts.year + "-" + parts.month, hour: hour + Number(parts.minute) / 60 };
        };
    }

    function dewPoint(temperature, humidity) {
        if (temperature === null || humidity === null || humidity <= 0) return null;
        var gamma = Math.log(humidity / 100) + 17.62 * temperature / (243.12 + temperature);
        return 243.12 * gamma / (17.62 - gamma);
    }

    // Wind chill (DWD/JAG-TI) below 10 °C with wind, heat index above 27 °C, otherwise the air temperature.
    function feelsLike(temperature, humidity, windKmh) {
        if (temperature === null) return null;
        if (temperature <= 10 && windKmh !== null && windKmh > 4.8) {
            var v = Math.pow(windKmh, 0.16);
            return 13.12 + 0.6215 * temperature - 11.37 * v + 0.3965 * temperature * v;
        }
        if (temperature >= 27 && humidity !== null && humidity >= 40) {
            var f = temperature * 9 / 5 + 32;
            var hi = -42.379 + 2.04901523 * f + 10.14333127 * humidity - 0.22475541 * f * humidity
                - 0.00683783 * f * f - 0.05481717 * humidity * humidity + 0.00122874 * f * f * humidity
                + 0.00085282 * f * humidity * humidity - 0.00000199 * f * f * humidity * humidity;
            return (hi - 32) * 5 / 9;
        }
        return temperature;
    }

    function skyFromCondition(condition) {
        return CONDITION_SKY[condition] || null;
    }

    function majoritySky(entries) {
        var counts = {};
        var best = null;
        entries.forEach(function (entry) {
            var sky = skyFromCondition(entry.condition);
            if (!sky) return;
            counts[sky] = (counts[sky] || 0) + 1;
            if (!best || counts[sky] > counts[best]) best = sky;
        });
        return best;
    }

    function buildWeather(payload) {
        var history = payload.actual_history || {};
        var current = history.current || {};
        var recent = (history.recent_timeline || []).filter(function (row) { return row && row.observed_at; });
        var outlook = payload.outlook || {};
        var hourly = (outlook.hourly || []).filter(function (row) { return row && row.valid_at; });
        var at = zoneParts((payload.time_context || {}).timezone);
        var nowStamp = Date.now();
        var now = at(nowStamp);
        var lastRecent = recent.length ? recent[recent.length - 1] : {};
        var temperature = num(current.temperature_c);
        if (temperature === null) temperature = num(lastRecent.temperature_c);
        if (temperature === null) return null;
        var humidity = num(current.humidity);
        if (humidity === null) humidity = num(lastRecent.humidity);
        var pressure = num(current.pressure);
        if (pressure === null) pressure = num(lastRecent.pressure);
        var wind = num(current.wind_speed);
        if (wind === null) wind = num(lastRecent.wind_speed);
        var radiation = num(current.solar_radiation_wm2);

        var today = recent.filter(function (row) { return at(row.observed_at).day === now.day; });
        var temps = today.map(function (row) { return num(row.temperature_c); }).filter(function (v) { return v !== null; });
        temps.push(temperature);
        var last24 = recent.slice(-24);
        var windMax = null;
        last24.concat([{ wind_speed: wind }]).forEach(function (row) {
            var v = num(row.wind_speed);
            if (v !== null) windMax = windMax === null ? v : Math.max(windMax, v);
        });

        var nearest = null;
        hourly.forEach(function (row) {
            var distance = Math.abs(new Date(row.valid_at).getTime() - nowStamp);
            if (!nearest || distance < nearest.distance) nearest = { row: row, distance: distance };
        });
        var bearing = nearest ? num(nearest.row.wind_bearing) : null;
        var sky = nearest ? skyFromCondition(nearest.row.condition) : null;

        var precipitation = history.precipitation || {};
        var rateSemantics = precipitation.semantics !== "counter";
        var rainNow = rateSemantics ? num(current.precipitation) : null;
        if (rainNow !== null && rainNow > 0 && sky && ["sun", "moon", "partly", "moon_partly", "cloud"].indexOf(sky) >= 0) sky = "rain";
        var sumRate = function (rows) {
            var total = 0;
            var seen = 0;
            rows.forEach(function (row) {
                var v = num(row.precipitation);
                if (v !== null) { total += v; seen += 1; }
            });
            return seen ? total : null;
        };
        var daily = (precipitation.daily || []).filter(function (row) { return row && row.date; });
        var dayAmount = function (row) {
            var total = num(row.total_mm);
            if (total !== null) return total;
            var avg = num(row.avg_mm_per_h);
            return avg === null ? null : avg * 24;
        };
        var rainToday = null;
        var rain24 = null;
        if (rateSemantics) {
            rainToday = sumRate(today);
            rain24 = sumRate(last24);
        } else {
            daily.forEach(function (row) { if (row.date === now.day) rainToday = dayAmount(row); });
        }
        var rainMonth = null;
        daily.forEach(function (row) {
            if (row.date.slice(0, 7) !== now.month) return;
            var amount = rateSemantics && row.date === now.day && rainToday !== null ? rainToday : dayAmount(row);
            if (amount !== null) rainMonth = (rainMonth || 0) + amount;
        });

        var trend = 0;
        if (pressure !== null && recent.length >= 4) {
            var before = num(recent[recent.length - 4].pressure);
            if (before !== null) trend = pressure - before > 1 ? 1 : pressure - before < -1 ? -1 : 0;
        }

        var measured = today.map(function (row) { return [at(row.observed_at).hour, num(row.temperature_c), num(row.precipitation)]; })
            .filter(function (point) { return point[1] !== null; });
        measured.push([now.hour, temperature, null]);
        var forecast = [[now.hour, temperature, null]];
        hourly.forEach(function (row) {
            var stamp = new Date(row.valid_at).getTime();
            if (stamp <= nowStamp) return;
            var local = at(row.valid_at);
            var hour = local.day === now.day ? local.hour : (local.hour === 0 && stamp - nowStamp < 86400000 ? 24 : null);
            if (hour === null) return;
            forecast.push([hour, num(row.temperature_c), num(row.precipitation)]);
        });

        var days = (outlook.daily || []).filter(function (day) { return day && day.date > now.day; }).slice(0, 4).map(function (day) {
            var daytime = hourly.filter(function (row) {
                var local = at(row.valid_at);
                return local.day === day.date && local.hour >= 9 && local.hour <= 17;
            });
            var daySky = daytime.length >= 4 ? majoritySky(daytime) : null;
            var probability = num(day.precipitation_probability_max);
            var high = num(day.temperature_max_c);
            if (!daySky) daySky = probability !== null && probability >= 50 ? (high !== null && high <= 0 ? "snow" : "rain") : "dry";
            return { date: day.date, sky: daySky, high: high, low: num(day.temperature_min_c), probability: probability };
        });

        return {
            temperature: temperature,
            feels: feelsLike(temperature, humidity, wind),
            low: Math.min.apply(null, temps),
            high: Math.max.apply(null, temps),
            wind: wind,
            windMax: windMax,
            bearing: bearing,
            sky: sky,
            rainNow: rainNow,
            rainToday: rainToday,
            rain24: rain24,
            rainMonth: rainMonth,
            humidity: humidity,
            pressure: pressure,
            trend: trend,
            dewPoint: dewPoint(temperature, humidity),
            radiation: radiation,
            measured: measured,
            forecast: forecast,
            nowHour: now.hour,
            days: days
        };
    }

    // Rounds first so that values just below zero never read "-0".
    function wholeText(value) {
        return whole.format(Math.round(value) + 0);
    }

    function tickText(value) {
        return tickFormat.format(Math.round(value * 10) / 10 + 0);
    }

    function oneOrDash(value) {
        return value === null || value === undefined ? "–" : one.format(value);
    }

    function compass(bearing) {
        if (bearing === null) return "–";
        var arrows = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
        var index = Math.round(((bearing % 360) + 360) % 360 / 45) % 8;
        return arrows[index] + " " + copy.compass[index] + " · " + whole.format(bearing) + "°";
    }

    function clockText(stamp) {
        if (!stamp) return "–";
        var date = new Date(stamp);
        return isNaN(date.getTime()) ? "–" : timeFormat.format(date);
    }

    function renderWeather(weather) {
        byId("wxTemp").textContent = one.format(weather.temperature);
        byId("wxFeels").textContent = weather.feels === null ? "" : fill(copy.feels, { t: one.format(weather.feels) });
        byId("wxRange").textContent = one.format(weather.low) + "° … " + one.format(weather.high) + "°";
        setWithUnit(byId("windValue"), oneOrDash(weather.wind), "km/h");
        setRows("windRows", [
            [copy.windMax, oneOrDash(weather.windMax), "km/h"],
            [copy.windDir, compass(weather.bearing)]
        ]);
        setWithUnit(byId("rainValue"), oneOrDash(weather.rainNow), "mm/h");
        setRows("rainRows", [
            [copy.rainToday, oneOrDash(weather.rainToday), "mm"],
            [copy.rain24, oneOrDash(weather.rain24), "mm"],
            [copy.rainMonth, oneOrDash(weather.rainMonth), "mm"]
        ]);
        setWithUnit(byId("airValue"), weather.humidity === null ? "–" : whole.format(weather.humidity), "%");
        var trendArrow = weather.trend > 0 ? "↗ " : weather.trend < 0 ? "↘ " : "→ ";
        setRows("airRows", [
            [copy.pressure, weather.pressure === null ? "–" : trendArrow + plain.format(weather.pressure), "hPa"],
            [copy.dewPoint, oneOrDash(weather.dewPoint), "°C"],
            [copy.radiation, weather.radiation === null ? "–" : whole.format(weather.radiation), "W/m²"]
        ]);
        byId("highValue").textContent = one.format(weather.high);
        var low = byId("lowText");
        clear(low);
        low.appendChild(document.createTextNode(copy.lowToday));
        html("strong", null, one.format(weather.low) + " °C", low);
        var sun = state.data ? state.data.sun || {} : {};
        byId("sunriseValue").textContent = clockText(sun.sunrise);
        byId("sunsetValue").textContent = clockText(sun.sunset);
        var length = sun.sunrise && sun.sunset ? (new Date(sun.sunset) - new Date(sun.sunrise)) / 3600000 : null;
        byId("dayLengthValue").textContent = length === null || !isFinite(length) || length <= 0 ? "–" : one.format(length) + " h";
        renderWeatherChart(weather);
        renderWeatherDays(weather.days);
    }

    function renderWeatherChart(weather) {
        var host = byId("wxChart");
        clear(host);
        var left = 70;
        var right = 880;
        var top = 20;
        var bottom = 190;
        var temps = weather.measured.concat(weather.forecast).map(function (p) { return p[1]; }).filter(function (v) { return v !== null; });
        var lo = Math.floor((Math.min.apply(null, temps) - 1) / 5) * 5;
        var hi = Math.ceil((Math.max.apply(null, temps) + 1) / 5) * 5;
        if (hi - lo < 10) hi = lo + 10;
        var rainPeak = 0;
        weather.measured.concat(weather.forecast).forEach(function (p) { if (p[2] !== null && p[2] > rainPeak) rainPeak = p[2]; });
        var rainMax = niceMax(Math.max(rainPeak, 1));
        var x = function (hour) { return left + hour / 24 * (right - left); };
        var y = function (t) { return bottom - (t - lo) / (hi - lo) * (bottom - top); };
        var yr = function (mm) { return bottom - mm / rainMax * (bottom - top); };
        [lo, (lo + hi) / 2, hi].forEach(function (tick) {
            svg("line", { x1: left, x2: right, y1: y(tick), y2: y(tick), "class": "du-gridline" }, host);
            axisText(host, left - 16, y(tick) + 8, tickText(tick) + "°", "end");
        });
        axisText(host, 4, -2, "°C");
        [0, rainMax / 2, rainMax].forEach(function (tick) {
            axisText(host, right + 16, yr(tick) + 8, tickFormat.format(tick));
        });
        axisText(host, right + 10, -2, "mm");
        for (var hour = 0; hour <= 24; hour += 3) axisText(host, x(hour), 226, (hour % 24 < 10 ? "0" : "") + (hour % 24), "middle");
        weather.measured.slice(0, -1).concat(weather.forecast.slice(1)).forEach(function (p) {
            if (p[2] === null || p[2] < 0.05 || p[0] > 23.5) return;
            svg("rect", { x: x(p[0] + 0.5) - 9, y: yr(p[2]), width: 18, height: bottom - yr(p[2]), rx: 2, "class": "du-rain-bar" }, host);
        });
        var line = function (points) { return points.filter(function (p) { return p[1] !== null; }).map(function (p) { return [p[0], p[1]]; }); };
        var forecast = line(weather.forecast);
        var measured = line(weather.measured);
        if (forecast.length > 1) svg("path", { d: linePath(forecast, x, y), "class": "du-forecast" }, host);
        if (measured.length > 1) svg("path", { d: linePath(measured, x, y), "class": "du-actual" }, host);
        svg("line", { x1: x(weather.nowHour), x2: x(weather.nowHour), y1: top, y2: bottom, "class": "du-now-mark" }, host);
        svg("circle", { cx: x(weather.nowHour), cy: y(weather.temperature), r: 7, "class": "du-now-dot" }, host);
    }

    function renderWeatherDays(days) {
        var host = byId("wxDays");
        clear(host);
        days.forEach(function (day, index) {
            var cell = html("div", "du-d4", null, host);
            var date = new Date(day.date + "T12:00:00");
            html("div", "du-d-name", index === 0 ? copy.tomorrow : shortWeekday.format(date) + " " + date.getDate() + ".", cell);
            skyIcon(day.sky === "dry" ? "partly" : day.sky, cell);
            html("div", "du-d-cond", copy.sky[day.sky] || "", cell);
            var temps = html("div", "du-d-t", (day.high === null ? "–" : wholeText(day.high)) + "°", cell);
            html("span", null, (day.low === null ? "–" : wholeText(day.low)) + "°", temps);
            var rain = html("div", "du-d-p", null, cell);
            var drop = svg("svg", { "class": "du-d-drop", viewBox: "0 0 48 48", "aria-hidden": "true", width: 18, height: 18 }, rain);
            svg("path", { d: DROP_ICON, "class": "du-rain-bar" }, drop);
            rain.appendChild(document.createTextNode(" " + (day.probability === null ? "–" : whole.format(day.probability)) + " %"));
        });
    }

    // ---------- pages, status and loading ----------

    function weatherAvailable() {
        return !!state.weather;
    }

    function showPage(page) {
        state.page = page === "weather" && weatherAvailable() ? "weather" : "pv";
        var weather = state.page === "weather";
        byId("pagePv").hidden = weather;
        byId("pageWeather").hidden = !weather;
        byId("duTitle").textContent = weather ? copy.wxTitle : copy.pvTitle;
        byId("pagerPv").className = weather ? "" : "on";
        byId("pagerWeather").className = weather ? "on" : "";
        byId("pager").hidden = !weatherAvailable();
        renderHeaderNow();
        if (weather) renderWeather(state.weather);
        requestAnimationFrame(function () {
            drawTree(weather ? "wxTree" : "pvTree", weather ? "wxLines" : "pvLines");
        });
    }

    function togglePage() {
        if (!weatherAvailable()) return;
        showPage(state.page === "pv" ? "weather" : "pv");
    }

    function renderFooter(offline) {
        var stale = offline || !state.data || state.data.stale;
        byId("statusDot").className = stale ? "du-dot stale" : "du-dot";
        byId("statusText").textContent = offline ? copy.offline : (stale ? copy.stale : copy.live);
    }

    function render(data) {
        state.data = data;
        renderSolar(data);
        renderFlow(data.power);
        renderDay(data);
        renderPvChart(data.chart);
        renderPvDays(data.days);
        renderHeaderNow();
        renderFooter(false);
        if (state.page === "pv") drawTree("pvTree", "pvLines");
    }

    function load() {
        fetch(DATA_URL, { cache: "no-store", credentials: "same-origin" })
            .then(function (response) {
                if (!response.ok) throw new Error("http_" + response.status);
                return response.json();
            })
            .then(function (body) {
                if (!body || !body.success) throw new Error("payload");
                state.failures = 0;
                render(body.data);
            })
            .catch(function () {
                state.failures += 1;
                if (state.failures >= 2) renderFooter(true);
            });
    }

    // The weather page needs licensed live data; demo or unavailable data keeps the PV page alone.
    function loadWeather() {
        fetch(WEATHER_URL, { cache: "no-store", credentials: "same-origin" })
            .then(function (response) {
                if (!response.ok) throw new Error("http_" + response.status);
                return response.json();
            })
            .then(function (body) {
                var data = body && body.success ? body.data : null;
                var licensed = !!data && data.is_demo === false && (data.data_mode === "live" || data.data_mode === "degraded");
                var payload = licensed ? data.data : null;
                state.weather = payload && payload.actual_history && payload.actual_history.available !== false ? buildWeather(payload) : null;
            })
            .catch(function () {
                state.weather = null;
            })
            .then(function () {
                showPage(state.page);
            });
    }

    function isStandalone() {
        if (navigator.standalone === true) return true;
        if (!window.matchMedia) return false;
        return window.matchMedia("(display-mode: standalone)").matches
            || window.matchMedia("(display-mode: fullscreen)").matches;
    }

    function fullscreenActive() {
        return !!(document.fullscreenElement || document.webkitFullscreenElement);
    }

    function fullscreenSupported() {
        var root = document.documentElement;
        return !!(root.requestFullscreen || root.webkitRequestFullscreen);
    }

    function enterFullscreen() {
        var root = document.documentElement;
        try {
            var request = (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
            if (request && request.catch) request.catch(function () {});
        } catch (e) {}
    }

    // A tap first asks for full screen where the browser offers it; after that a tap switches the page.
    function onTap(event) {
        if (event.target && event.target.id === "fsHint") {
            enterFullscreen();
            return;
        }
        if (!isStandalone() && !fullscreenActive() && fullscreenSupported()) {
            enterFullscreen();
            return;
        }
        togglePage();
    }

    function updateFullscreenHint() {
        var hint = byId("fsHint");
        hint.hidden = isStandalone() || fullscreenActive();
        hint.textContent = fullscreenSupported() ? copy.fsTap : copy.fsInstall;
        fitBoard();
    }

    function keepAwake() {
        if (!navigator.wakeLock) return;
        navigator.wakeLock.request("screen").catch(function () {});
    }

    function startRotation() {
        var seconds = Number(queryValue("rotate"));
        if (!isFinite(seconds) || seconds < 10) return;
        setInterval(togglePage, Math.min(seconds, 3600) * 1000);
    }

    staticText();
    showPage("pv");
    fitBoard();
    tickClock();
    window.addEventListener("resize", fitBoard, { passive: true });
    document.addEventListener("fullscreenchange", updateFullscreenHint);
    document.addEventListener("webkitfullscreenchange", updateFullscreenHint);
    byId("board").addEventListener("pointerup", onTap);
    updateFullscreenHint();
    document.addEventListener("visibilitychange", function () {
        if (!document.hidden) {
            keepAwake();
            load();
            loadWeather();
        }
    });
    setInterval(tickClock, 1000);
    setInterval(load, POLL_MS);
    setInterval(loadWeather, WEATHER_POLL_MS);
    startRotation();
    keepAwake();
    load();
    loadWeather();
})();
