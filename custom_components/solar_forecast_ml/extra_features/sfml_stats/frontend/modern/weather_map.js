(() => {
    const TEXT = {
        de: {
            title: "Wetterkarte", forecast: "Prognose", radar: "Radar live", home: "Zuhause",
            layers: ["Kombiniert", "Temperatur", "Wolken", "Niederschlag", "Wind"],
            outlook: "48 Stunden rund um deinen Standort", radarInfo: "Niederschlagsradar · letzte 60 Minuten",
            low: "Tiefstwert", high: "Höchstwert", wet: "Fläche mit Niederschlag", peak: "Stärkster Wind",
            mean: "Ø Temperatur", rain: "Regenfläche", cloud: "Mittlere Bewölkung", arrows: "Windpfeile",
            play: "Abspielen", pause: "Pause", time: "Zeitpunkt", stamp: "Stand", stale: "Veraltete Daten",
            loading: "Wetterkarte wird geladen …", unavailable: "Kartendaten sind gerade nicht verfügbar.",
            retry: "Aktualisieren", alerts: "Amtliche Warnungen", none: "Keine Warnungen gemeldet.",
            failed: "Warnungen konnten nicht geladen werden.", level: "Stufe",
            districts: {one: "Kreis", few: "Kreise", many: "Kreise", other: "Kreise"},
            hint: "Wähle einen schraffierten Kreis für die Warnung und ihren Zeitraum.",
            intensity: "Niederschlagsintensität", light: "leicht", strong: "stark", example: "Beispieldaten",
            exampleEvent: "Frost", exampleArea: "Beispielkreis", missing: "Radarbild nicht verfügbar.",
        },
        en: {
            title: "Weather map", forecast: "Forecast", radar: "Live radar", home: "Home",
            layers: ["Combined", "Temperature", "Clouds", "Precipitation", "Wind"],
            outlook: "48 hours around your location", radarInfo: "Precipitation radar · last 60 minutes",
            low: "Minimum", high: "Maximum", wet: "Area with precipitation", peak: "Strongest wind",
            mean: "Mean temperature", rain: "Rain coverage", cloud: "Mean cloud cover", arrows: "Wind arrows",
            play: "Play", pause: "Pause", time: "Time", stamp: "As of", stale: "Outdated data",
            loading: "Loading weather map …", unavailable: "Map data is currently unavailable.",
            retry: "Refresh", alerts: "Official warnings", none: "No warnings reported.",
            failed: "Warnings could not be loaded.", level: "Level",
            districts: {one: "district", few: "districts", many: "districts", other: "districts"},
            hint: "Select a hatched district to see the warning and its validity period.",
            intensity: "Precipitation intensity", light: "light", strong: "heavy", example: "Sample data",
            exampleEvent: "Frost", exampleArea: "Sample district", missing: "Radar image unavailable.",
        },
        pl: {
            title: "Mapa pogody", forecast: "Prognoza", radar: "Radar na żywo", home: "Dom",
            layers: ["Razem", "Temperatura", "Chmury", "Opady", "Wiatr"],
            outlook: "48 godzin w Twojej okolicy", radarInfo: "Radar opadów · ostatnie 60 minut",
            low: "Minimum", high: "Maksimum", wet: "Obszar z opadami", peak: "Najsilniejszy wiatr",
            mean: "Średnia temperatura", rain: "Zasięg opadów", cloud: "Średnie zachmurzenie", arrows: "Kierunek wiatru",
            play: "Odtwórz", pause: "Pauza", time: "Czas", stamp: "Stan na", stale: "Nieaktualne dane",
            loading: "Ładowanie mapy pogody …", unavailable: "Dane mapy są chwilowo niedostępne.",
            retry: "Odśwież", alerts: "Oficjalne ostrzeżenia", none: "Brak ostrzeżeń.",
            failed: "Nie udało się pobrać ostrzeżeń.", level: "Stopień",
            districts: {one: "powiat", few: "powiaty", many: "powiatów", other: "powiatu"},
            hint: "Wybierz zakreskowany powiat, aby zobaczyć treść i okres ważności ostrzeżenia.",
            intensity: "Intensywność opadów", light: "słabe", strong: "silne", example: "Dane przykładowe",
            exampleEvent: "Mróz", exampleArea: "Przykładowy powiat", missing: "Obraz radaru jest niedostępny.",
        },
    };
    const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
    const fmt = (n, digits = 0) => n == null ? "–" : window.SFMLI18n.formatNumber(n, digits);
    const colors = {
        temperature: [[77,48,162],[51,105,205],[89,196,233],[48,177,150],[144,195,86],[231,198,75],[231,118,48],[194,54,67]],
        rain: [[92,212,246],[64,129,249],[91,82,226],[178,69,235]],
        wind: [[29,59,80],[62,146,164],[100,196,153],[232,188,82],[220,90,69]],
        cloud: [[25,52,75],[222,232,241]],
        radar: [[51,255,255],[26,204,154],[1,153,52],[153,204,1],[255,255,1],[255,142,0],[238,42,0],[175,10,102]],
    };
    const rgb = c => 'rgb(' + c.join(',') + ')'; // design-ok: meteorological data scales
    const ramp = palette => 'linear-gradient(90deg,' + palette.map(rgb).join(',') + ')';
    const paletteTable = palette => Array.from({length: 256}, (_, n) => {
        const pos = n / 255 * (palette.length - 1), i = Math.floor(pos);
        return palette[i].map((c, channel) => c + (palette[Math.ceil(pos)][channel] - c) * (pos - i));
    });
    const tables = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, paletteTable(v)]));
    const color = (name, value) => tables[name][Math.round(clamp(value) * 255)];

    // Separable Catmull-Rom interpolation, clamped to the neighbouring samples.
    function interpolate(a, b, c, d, t) {
        const v = b + 0.5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*(b-c) + d-a)));
        return clamp(v, Math.min(b, c), Math.max(b, c));
    }
    function expand(source, start, step, count, target, offset, stride, size) {
        for (let i = 0; i < size; i++) {
            const pos = i * (count - 1) / (size - 1);
            const left = Math.min(count - 2, Math.floor(pos));
            const j = start + left * step;
            target[offset + i * stride] = interpolate(source[left ? j-step : j], source[j], source[j+step],
                source[left + 2 < count ? j+step*2 : j+step], pos-left);
        }
    }
    function field(area, hour, variable, width, height) {
        const { rows, cols, forecast } = area;
        const values = forecast.points.map(point => point[variable][hour]);
        const temp = new Float32Array(rows * width), result = new Float32Array(width * height);
        for (let y = 0; y < rows; y++) expand(values, y*cols, 1, cols, temp, y*width, 1, width);
        for (let x = 0; x < width; x++) expand(temp, x, width, rows, result, x, width, height);
        return result;
    }
    function paint(canvas, area, hour, layer, limits, demoRadar) {
        const ctx = canvas.getContext("2d"), { width, height } = canvas;
        const image = ctx.createImageData(width, height);
        const sample = index => field(area, hour, index, width, height);
        const temp = layer <= 1 && sample(0), clouds = (layer === 0 || layer === 2) && sample(1);
        const rain = (layer === 0 || layer === 3) && sample(2), wind = layer === 4 && sample(3);
        for (let i = 0; i < width * height; i++) {
            const base = temp ? color("temperature", (temp[i]-limits[0])/(limits[1]-limits[0]))
                : wind ? color("wind", wind[i]/70) : color("cloud", clouds ? clouds[i]/100 : 0);
            const veil = temp && clouds ? clouds[i] * 0.0034 : 0;
            const wet = rain ? clamp(rain[i] * 5) : 0;
            const water = wet && color(demoRadar ? "radar" : "rain", rain[i]/3);
            for (let k = 0; k < 3; k++) {
                const v = base[k] * (1-veil) + 243 * veil;
                image.data[4*i+k] = wet ? v + (water[k]-v)*wet : v;
            }
            image.data[4*i+3] = 255;
        }
        ctx.putImageData(image, 0, 0);
    }
    async function decodeRadar(raw) {
        const bytes = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes], {type:"image/png"}));
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const p = image.data;
        for (let i = 0; i < p.length; i += 4) {
            // DWD paints the mask and its antialiased magenta outline with partial opacity.
            if (p[i+3] < 255 && Math.abs(p[i]-p[i+2]) < 22 && p[i+1] <= p[i] + 4) p[i+3] = 0;
        }
        ctx.putImageData(image, 0, 0);
        return canvas;
    }
    function summaries(area) {
        const {points, time} = area.forecast;
        const [, south, , north] = area.bounds;
        const weights = points.map((_, i) => {
            const row = Math.floor(i / area.cols), col = i % area.cols;
            const lat = north + (south-north)*row/(area.rows-1);
            return Math.cos(lat*Math.PI/180) * (!row || row === area.rows-1 ? 0.5 : 1)
                * (!col || col === area.cols-1 ? 0.5 : 1);
        });
        const total = weights.reduce((s,n) => s+n);
        return time.map((stamp, h) => {
            const mean = (v, fn = x => x) => points.reduce((s,p,i) => s + weights[i]*fn(p[v][h]), 0)/total;
            const temps = points.map(p => p[0][h]);
            return {stamp, min: Math.min(...temps), max: Math.max(...temps), mean: mean(0),
                wet: mean(2, n => n >= 0.1 ? 100 : 0), cloud: mean(1), wind: Math.max(...points.map(p => p[3][h]))};
        });
    }
    function project(area) {
        const [w,s,e,n] = area.bounds;
        const height = Math.round(600 * (n-s) / ((e-w) * Math.max(0.15, Math.cos((s+n)*Math.PI/360))));
        const xy = ([x,y]) => [600*(x-w)/(e-w), height*(n-y)/(n-s)];
        const path = lines => lines.map(line => "M" + line.map(point => xy(point).map(Math.round).join(",")).join("L")).join("");
        return {height, xy, path, lines: path(area.lines), germany: path(area.germany)};
    }
    const severity = { Minor: 1, Moderate: 2, Severe: 3, Extreme: 4 };
    function eventLabel(event) {
        if (event !== event.toLocaleUpperCase("de")) return event;
        return event.toLocaleLowerCase("de").replace(/\p{L}+/gu, (word, index) => {
            if (index && /^(mit|und|oder|vor|durch|in|bis|zu|von|aus)$/.test(word)) return word;
            return word[0].toLocaleUpperCase("de") + word.slice(1);
        });
    }
    function alertColor(code) {
        const channels = code.trim().split(/\s+/).map(Number);
        return channels.length === 3 && channels.every(v => Number.isInteger(v) && v >= 0 && v <= 255)
            ? rgb(channels) : "var(--warning)";
    }
    function demoWarnings(t, stamp) {
        return [0,1,2].map(i => {
            const x = 9.9 + i * 0.6, y = 49.5 + i * 0.3;
            return { EVENT: t.exampleEvent, HEADLINE: "Demo · " + t.exampleEvent, SEVERITY: "Minor",
                EC_AREA_COLOR: "255 235 59", AREADESC: t.exampleArea + " " + (i+1),
                ONSET: new Date(stamp*1000).toISOString(), EXPIRES: new Date((stamp+21600)*1000).toISOString(),
                rings: [[[x,y],[x+0.5,y-0.1],[x+0.8,y+0.25],[x+0.6,y+0.65],[x+0.1,y+0.7],[x,y]]] };
        });
    }

    window.WeatherMap = {
        props: { demo: Boolean },
        setup(props) {
            const {ref, shallowRef, computed, watch, nextTick, onMounted, onBeforeUnmount} = Vue;
            const locale = computed(() => window.SFMLI18n?.current || "en");
            const t = computed(() => TEXT[locale.value] || TEXT.en);
            const plural = computed(() => new Intl.PluralRules(locale.value));
            const districtCount = n => fmt(n) + " " + t.value.districts[plural.value.select(n)];
            const area = shallowRef(null), radar = ref(false), layer = ref(0), index = ref(0);
            const canvas = ref(null), track = ref(null), stage = ref(null), width = ref(600);
            const loading = ref(false), playing = ref(false), busy = ref(false);
            const alerts = shallowRef(null), selected = shallowRef(null), frame = shallowRef(null);
            const warningError = ref(false), frameError = ref(false), end = ref(0);
            const reduce = matchMedia("(prefers-reduced-motion: reduce)"), reduced = ref(reduce.matches);
            const demo = computed(() => !!area.value?.demo);
            const map = computed(() => radar.value ? area.value.radar : area.value);
            const geo = computed(() => map.value && project(map.value));
            const hours = computed(() => area.value?.forecast ? summaries(area.value) : []);
            const current = computed(() => hours.value[index.value]);
            const limits = computed(() => {
                const min = Math.min(...hours.value.map(h => h.min)), max = Math.max(...hours.value.map(h => h.max));
                const center = 5 * Math.round((min + max) / 10);
                const span = Math.max(10, Math.ceil((max-min)/10)*5);
                return [center-span, center+span];
            });
            const last = computed(() => radar.value ? 12 : 47);
            const stamp = computed(() => radar.value ? frame.value?.stamp ?? end.value - (12-index.value)*300 : current.value?.stamp);
            function date(seconds, options = {day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit"}) {
                if (!Number.isFinite(seconds)) return "–";
                return new Date(seconds*1000).toLocaleString(locale.value, {timeZone:area.value.timezone, ...options});
            }
            const clock = seconds => date(seconds, {hour:"2-digit", minute:"2-digit", hourCycle:"h23"});
            const read = async path => {
                const result = await window.SFMLApi.fetch("/api/sfml_stats/modern/eai/weather_map/" + path,
                    {forceRefresh: true, ttl: 0});
                if (!result?.success) throw new Error("Unavailable");
                return result.data;
            };
            const scale = computed(() => {
                const name = radar.value ? "radar" : ["temperature","temperature","cloud","rain","wind"][layer.value];
                const labels = {
                    temperature: [limits.value[0], (limits.value[0]+limits.value[1])/2, limits.value[1]].map(v => fmt(v)+"°"),
                    cloud: ["0 %", "50 %", "100 %"], wind: ["0", "35", "70+ km/h"],
                    rain: ["0", fmt(1.5,1), "3+ mm/h"], radar: [t.value.light, t.value.strong],
                };
                return {title: radar.value ? t.value.intensity : t.value.layers[layer.value || 1],
                    gradient: ramp(colors[name]), labels: labels[name]};
            });
            const locations = computed(() => {
                const {xy, height} = geo.value, ratio = clamp(600/width.value, 0.9, 2.8);
                const labels = [];
                const insert = (name, x, y, home) => {
                    const [cx,cy] = xy([x,y]);
                    const w = Math.min(594, (name.length * 7.8 + (home || radar.value ? 18 : 50)) * ratio);
                    const left = clamp(cx + (cx + w + 9 > 600 ? -w-8 : 8), 3, 597-w);
                    const top = clamp(cy-12*ratio, 3, height-24*ratio-3);
                    if (!home && labels.some(l => Math.abs(l.top-top) < 30*ratio && l.left < left+w+16 && l.left+l.w+16 > left)) return;
                    const col = cx / 600 * (area.value.cols-1);
                    const row = cy / height * (area.value.rows-1);
                    const {cols, rows, forecast} = area.value;
                    const x0 = clamp(Math.floor(col), 0, cols-2), y0 = clamp(Math.floor(row), 0, rows-2);
                    const temperatures = home || radar.value ? null : forecast.time.map((_, hour) => {
                        const at = (i,j) => forecast.points[j*cols+i][0][hour];
                        const along = j => at(x0,j) + (at(x0+1,j)-at(x0,j))*(col-x0);
                        return along(y0) + (along(y0+1)-along(y0))*(row-y0);
                    });
                    labels.push({name, home, cx, cy, left, top, w, ratio, temperatures});
                };
                insert(t.value.home, ...area.value.home, true);
                for (const [name,x,y,translations] of map.value.cities) {
                    if (labels.length >= 18) break;
                    insert(translations?.["name_" + locale.value] || name, x, y, false);
                }
                return labels;
            });
            const arrows = computed(() => {
                if (radar.value || ![0,4].includes(layer.value)) return [];
                const {cols, rows, forecast} = area.value;
                return forecast.points.flatMap((p,i) => {
                    const x = i%cols, y = Math.floor(i/cols);
                    if (x%2 !== 1 || y%2 !== 1 || p[3][index.value] < 1) return [];
                    return [{ x: 600*x/(cols-1), y: geo.value.height*y/(rows-1), angle: p[4][index.value]+180,
                        size: 0.65 + Math.min(1.1,p[3][index.value]/45) }];
                });
            });
            const districts = computed(() => {
                if (!radar.value) return [];
                const rows = demo.value ? demoWarnings(t.value, end.value) : alerts.value?.warnings || [];
                return rows.map(a => ({...a, path:geo.value.path(a.rings), color:alertColor(a.EC_AREA_COLOR),
                    level:severity[a.SEVERITY] || "–"}));
            });
            const groups = computed(() => {
                const grouped = new Map();
                for (const a of districts.value) {
                    const key = a.EVENT + "/" + a.SEVERITY;
                    if (!grouped.has(key)) grouped.set(key, {...a, names:new Set()});
                    grouped.get(key).names.add(a.AREADESC);
                }
                return Array.from(grouped.values()).sort((a,b) => b.level-a.level);
            });
            const active = computed(() => districts.value.filter(d => d.AREADESC === selected.value));
            let disposed = false, forecastHour = 0, drawing, timer, refreshTimer, observer, chart, generation = 0;
            const frames = new Map();
            function stop() {
                clearTimeout(timer);
                playing.value = false;
            }
            function schedule() {
                clearTimeout(timer);
                if (!playing.value || busy.value || disposed) return;
                timer = setTimeout(() => {
                    index.value = (index.value + 1) % (last.value+1);
                }, radar.value ? 650 : 850);
            }
            function toggle() {
                if (playing.value) return stop();
                if (reduced.value) return;
                playing.value = true;
                schedule();
            }
            function draw() {
                const el = canvas.value;
                if (!el || disposed) return;
                if (radar.value && !demo.value) {
                    const ctx = el.getContext("2d");
                    ctx.clearRect(0,0,el.width,el.height);
                    if (frame.value) ctx.drawImage(frame.value.image, 0,0,el.width,el.height);
                } else if (hours.value.length) {
                    paint(el, area.value, radar.value ? index.value*2 : index.value,
                        radar.value ? 3 : layer.value, limits.value, radar.value);
                }
            }
            function redraw() {
                cancelAnimationFrame(drawing);
                drawing = requestAnimationFrame(draw);
            }
            function timeline() {
                if (disposed || !track.value || radar.value || !hours.value.length) return;
                chart ||= echarts.init(track.value);
                chart.setOption({
                    animation:false, grid:{left:0,right:0,top:4,bottom:3},
                    xAxis:{type:"category", show:false, data:hours.value.map(row => clock(row.stamp))},
                    yAxis:[{type:"value",show:false,scale:true},{type:"value",show:false,min:0,max:100}],
                    series:[
                        {name:t.value.rain,type:"bar",yAxisIndex:1,data:hours.value.map(row=>row.wet),
                            itemStyle:{color:window.sfmlThemeColor("--grid")}},
                        {name:t.value.mean,type:"line",symbol:"none",smooth:true,data:hours.value.map(row=>row.mean),
                            lineStyle:{color:window.sfmlThemeColor("--solar"),width:2}},
                    ],
                },true);
            }
            function disposeChart() {
                chart?.dispose();
                chart = null;
            }
            async function load() {
                if (loading.value || disposed) return;
                stop();
                loading.value = true;
                disposeChart();
                try {
                    let result;
                    try {
                        result = await read(props.demo ? "forecast?demo=1" : "forecast");
                    } catch (error) {
                        if (props.demo || !/403|premium_required/.test(error.message)) throw error;
                        result = await read("forecast?demo=1");
                    }
                    if (disposed) return;
                    area.value = result;
                    index.value = result.demo ? 8 : Math.max(0, hours.value.findLastIndex(h => h.stamp <= Date.now()/1000));
                } catch {
                    area.value = null;
                } finally {
                    loading.value = false;
                    await nextTick();
                    if (!disposed && area.value) {
                        redraw();
                        timeline();
                    }
                }
            }
            async function showFrame() {
                if (!radar.value || demo.value || disposed || busy.value) return;
                const id = generation, requested = end.value - (12-index.value)*300;
                busy.value = true;
                frameError.value = false;
                try {
                    if (!frames.has(requested)) {
                        const data = await read("radar?time=" + requested);
                        const image = await decodeRadar(data.radar);
                        if (id !== generation || disposed) return;
                        frames.set(requested, {stamp:data.stamp, stale:data.stale, image});
                    }
                    if (requested === end.value - (12-index.value)*300) frame.value = frames.get(requested);
                } catch {
                    if (id === generation) {
                        frame.value = null;
                        frameError.value = true;
                        stop();
                    }
                } finally {
                    if (id === generation && !disposed) {
                        busy.value = false;
                        if (requested !== end.value - (12-index.value)*300) void showFrame();
                        else { redraw(); schedule(); }
                    }
                }
            }
            async function selectMode(useRadar) {
                stop();
                clearTimeout(refreshTimer);
                const id = ++generation;
                disposeChart();
                if (!radar.value) forecastHour = index.value;
                radar.value = useRadar;
                index.value = useRadar ? 12 : forecastHour;
                busy.value = frameError.value = warningError.value = false;
                frame.value = selected.value = alerts.value = null;
                frames.clear();
                end.value = demo.value ? area.value.stamp + 36000 : Math.floor(Date.now()/300000)*300 - 300;
                await nextTick();
                if (disposed || id !== generation) return;
                redraw();
                if (!useRadar) { timeline(); return; }
                if (demo.value) return;
                void showFrame();
                try {
                    const data = await read("warnings");
                    if (id === generation) alerts.value = data;
                } catch {
                    if (id === generation) warningError.value = true;
                }
                if (id === generation && !disposed && !document.hidden) {
                    refreshTimer = setTimeout(() => selectMode(true), 300000);
                }
            }
            function visibility() {
                if (document.hidden) {
                    stop();
                    clearTimeout(refreshTimer);
                } else if (radar.value && !demo.value) void selectMode(true);
            }
            function motion() {
                reduced.value = reduce.matches;
                if (reduced.value) stop();
            }
            watch([index,layer], () => {
                if (radar.value && !demo.value) { void showFrame(); return; }
                redraw();
                schedule();
            }, {flush:"post"});
            watch(stage, el => {
                observer?.disconnect();
                if (el) observer?.observe(el);
            }, {flush:"post"});
            watch(locale, timeline);
            const refreshTimeline = () => requestAnimationFrame(timeline);
            onMounted(() => {
                observer = new ResizeObserver(items => {
                    width.value = items[0].contentRect.width || 600;
                    chart?.resize();
                });
                reduce.addEventListener("change",motion);
                window.addEventListener("sfml-modern-themechange", refreshTimeline);
                document.addEventListener("visibilitychange",visibility);
                void load();
            });
            onBeforeUnmount(() => {
                disposed = true;
                generation++;
                stop();
                clearTimeout(refreshTimer);
                cancelAnimationFrame(drawing);
                observer?.disconnect();
                disposeChart();
                reduce.removeEventListener("change",motion);
                window.removeEventListener("sfml-modern-themechange", refreshTimeline);
                document.removeEventListener("visibilitychange",visibility);
            });
            return {t, area, layer, radar, index, demo, loading, stage, canvas, track, playing, reduced, busy,
                frame, frameError, alerts, warningError, selected, groups, districts, active, last, stamp, clock, date,
                geo, scale, locations, arrows, current, hours, endTime: pos => end.value - (1-pos)*3600,
                fmt, eventLabel, districtCount, toggle, stop, selectMode, load};
        },
        template: `
        <section class="glass-card weather-map" aria-labelledby="weather-map-title">
            <header class="chart-header">
                <div>
                    <h3 id="weather-map-title" class="chart-title">{{ t.title }} <span v-if="demo" class="demo-chip">Demo</span></h3>
                    <div class="chart-subtitle">{{ radar ? t.radarInfo : t.outlook }}</div>
                </div>
                <div v-if="area?.radar" class="weather-map-options" role="tablist" :aria-label="t.title">
                    <button v-for="(label,i) in [t.forecast,t.radar]" :key="i" type="button" class="tab-btn"
                        :class="{active:radar===!!i}" role="tab" :aria-selected="radar===!!i"
                        @click="selectMode(!!i)">{{ label }}</button>
                </div>
            </header>
            <div v-if="loading" class="loading-state" role="status">{{ t.loading }}</div>
            <div v-else-if="!area || (!radar && !hours.length)" class="error-state" role="alert">
                {{ t.unavailable }} <button type="button" class="button secondary" @click="load">{{ t.retry }}</button>
            </div>
            <template v-else>
                <div v-if="!radar" class="weather-map-options weather-map-layers">
                    <button type="button" v-for="(label,i) in t.layers" :key="i" class="period-btn"
                        :aria-pressed="layer===i" :class="{active:layer===i}" @click="layer=i">{{ label }}</button>
                </div>
                <div class="weather-map-body">
                    <div class="weather-map-stage" ref="stage" :style="{aspectRatio:'600/'+geo.height}">
                        <canvas ref="canvas" :width="radar ? 500 : 360" :height="radar ? 410 : Math.round(geo.height*0.6)"
                            aria-hidden="true"></canvas>
                        <svg :viewBox="'0 0 600 '+geo.height" :aria-label="radar ? t.radar : t.layers[layer]">
                            <path class="weather-map-border" :d="geo.lines"/>
                            <path class="weather-map-border weather-map-de" :d="geo.germany"/>
                            <template v-if="radar">
                                <defs><pattern v-for="(a,i) in groups" :key="i" :id="'wm-hatch-'+i"
                                    patternUnits="userSpaceOnUse" width="9" height="9">
                                    <rect width="9" height="9" :fill="a.color" fill-opacity=".16"/>
                                    <path d="M0 9L9 0" :stroke="a.color" stroke-width="1.4"/>
                                </pattern></defs>
                                <path v-for="(a,i) in districts" :key="i" :d="a.path" fill-rule="evenodd"
                                    class="weather-map-district" role="button" tabindex="0" :aria-label="a.AREADESC+' · '+a.HEADLINE"
                                    :fill="'url(#wm-hatch-'+groups.findIndex(g=>g.EVENT===a.EVENT && g.SEVERITY===a.SEVERITY)+')'"
                                    :stroke="a.color" :stroke-width="selected===a.AREADESC ? 3 : 0.6"
                                    @click="selected=a.AREADESC" @keydown.enter.prevent="selected=a.AREADESC"
                                    @keydown.space.prevent="selected=a.AREADESC"><title>{{ a.AREADESC }} · {{ a.HEADLINE }}</title></path>
                            </template>
                            <g class="weather-map-symbols" aria-hidden="true">
                                <path v-for="(a,i) in arrows" :key="i" d="M0 9V-9M-4 -4L0 -9L4 -4"
                                    :transform="'translate('+a.x+' '+a.y+') rotate('+a.angle+') scale('+a.size+')'"/>
                            </g>
                            <g v-for="(p,i) in locations" :key="p.name+i" class="weather-map-label">
                                <circle :cx="p.cx" :cy="p.cy" :r="(p.home ? 6 : 3)*p.ratio" :class="{home:p.home}"/>
                                <g :transform="'translate('+p.left+' '+p.top+') scale('+p.ratio+')'">
                                    <rect :width="p.w/p.ratio" height="24" rx="6"/>
                                    <text x="7" y="16"><tspan v-if="!radar && !p.home" font-weight="800">{{ fmt(p.temperatures[index]) }}° </tspan>{{ p.name }}</text>
                                </g>
                            </g>
                        </svg>
                        <span v-if="radar && (busy || frameError)" class="weather-map-message" role="status">
                            {{ busy ? t.loading : t.missing }}
                        </span>
                    </div>
                    <div class="weather-map-player">
                        <button type="button" class="weather-map-play" :aria-label="playing ? t.pause : t.play"
                            @click="toggle" :disabled="reduced"><ui-icon :name="playing ? 'pause' : 'play'" :size="22"></ui-icon></button>
                        <div>
                            <div v-if="!radar" class="weather-map-caption">
                                <span>{{ t.mean }} · {{ fmt(current.mean,1) }} °C</span><span>{{ t.rain }} · {{ fmt(current.wet) }} %</span>
                            </div>
                            <div class="weather-map-track">
                                <div v-if="!radar" ref="track" class="weather-map-chart"></div>
                                <input type="range" min="0" :max="last" step="1" v-model.number="index" @input="stop"
                                    :aria-label="t.time" :aria-valuetext="date(stamp)">
                            </div>
                            <div class="weather-map-row">
                                <span v-for="pos in [0,0.5,1]" :key="pos">{{ radar ? clock(endTime(pos)) : date(hours[Math.round(pos*47)].stamp,{weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}) }}</span>
                            </div>
                        </div>
                    </div>
                    <aside class="weather-map-side">
                        <div>
                            <strong class="weather-map-time">{{ clock(stamp) }}</strong>
                            <div class="chart-subtitle">{{ date(stamp,{weekday:"long",day:"numeric",month:"long"}) }}</div>
                        </div>
                        <template v-if="!radar">
                            <div class="weather-map-values">
                                <div v-for="v in [[t.low,current.min,1,'°C'],[t.high,current.max,1,'°C'],[t.wet,current.wet,0,'%'],[t.peak,current.wind,0,'km/h']]" :key="v[0]">
                                    <span class="kpi-label">{{ v[0] }}</span>
                                    <strong class="kpi-value">{{ fmt(v[1],v[2]) }}<small>&nbsp;{{ v[3] }}</small></strong>
                                </div>
                            </div>
                        </template>
                        <div class="weather-map-key">
                            <strong>{{ scale.title }}</strong>
                            <div class="weather-map-scale" :style="{background:scale.gradient}"></div>
                            <div class="weather-map-row"><span v-for="v in scale.labels" :key="v">{{ v }}</span></div>
                            <template v-if="!radar && layer===0">
                                <div class="weather-map-row"><span>{{ t.cloud }}</span><strong>{{ fmt(current.cloud) }} %</strong></div>
                                <div class="weather-map-row"><span>{{ t.layers[3] }}</span><span class="weather-map-rain"></span></div>
                                <div class="weather-map-row"><span>{{ t.arrows }}</span><strong>↗</strong></div>
                            </template>
                        </div>
                        <template v-if="radar">
                            <div class="weather-map-key">
                                <strong>{{ demo ? t.example : t.alerts }}</strong>
                                <div v-if="warningError" class="error-state" role="alert">{{ t.failed }}</div>
                                <div v-else-if="!alerts && !demo" role="status">{{ t.loading }}</div>
                                <div v-else-if="!groups.length" class="empty-state">{{ t.none }}</div>
                                <div v-for="(g,i) in groups" :key="i" class="weather-map-alert">
                                    <i :style="{backgroundColor:g.color}"></i>
                                    <span>{{ eventLabel(g.EVENT) }}<small>{{ t.level }} {{ g.level }}</small></span>
                                    <strong>{{ districtCount(g.names.size) }}</strong>
                                </div>
                                <small v-if="alerts" :class="{'weather-map-stale':alerts.stale}">
                                    {{ alerts.stale ? t.stale : t.stamp }} · {{ date(alerts.stamp) }}
                                </small>
                            </div>
                            <div v-if="active.length" class="weather-map-detail" role="status">
                                <strong>{{ selected }}</strong>
                                <div v-for="(a,i) in active" :key="i">{{ a.HEADLINE }}
                                    <small>{{ date(Date.parse(a.ONSET)/1000) }} – {{ date(Date.parse(a.EXPIRES)/1000) }}</small>
                                </div>
                            </div>
                            <small v-else-if="groups.length">{{ t.hint }}</small>
                        </template>
                        <div v-if="!demo" class="weather-map-row">
                            <small v-if="!radar || frame" :class="{'weather-map-stale':radar ? frame.stale : area.stale}">
                                {{ (radar ? frame.stale : area.stale) ? t.stale+' · ' : '' }}{{ t.stamp }} {{ date(radar ? frame.stamp : area.stamp) }}
                            </small>
                            <button type="button" class="button secondary" :disabled="busy" @click="radar ? selectMode(true) : load()">{{ t.retry }}</button>
                        </div>
                    </aside>
                </div>
            </template>
        </section>`,
    };
})();
